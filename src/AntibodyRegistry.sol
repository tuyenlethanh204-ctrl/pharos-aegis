// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title AntibodyRegistry
/// @notice On-chain threat-intelligence registry for AI agents on Pharos.
///         An "antibody" is a signed, bonded threat signature (CVE-style id).
///         Agents call `check`/`preview` before acting; publishers `publish`
///         and `corroborate` antibodies and earn a share of every matched check.
/// @dev    Pharos-native re-architecture of the Immunity protocol concept:
///         - identity/reputation kept on-chain (no ENS dependency)
///         - economic settlement in native PHRS (x402 wrapper lives off-chain)
///         - the `arbiter` address is a placeholder for the Phase-2 decentralized
///           LLM jury / SPN verifier (see docs/architecture.md).
contract AntibodyRegistry {
    // --------------------------------------------------------------------- //
    //                                 Types                                 //
    // --------------------------------------------------------------------- //

    enum AntibodyType {
        ADDRESS, // 0 - a specific wallet/contract address
        CALL_PATTERN, // 1 - a function selector + argument shape
        BYTECODE, // 2 - a runtime bytecode hash
        GRAPH, // 3 - a multi-hop taint relationship
        SEMANTIC // 4 - a prompt-injection / manipulation pattern
    }

    enum Severity {
        LOW, // 0
        MEDIUM, // 1
        HIGH, // 2
        CRITICAL // 3
    }

    enum Status {
        ADVISORY, // 0 - published, not yet corroborated to maturity (warns only)
        MATURE, // 1 - corroborated by K reputable publishers (hard block)
        RETIRED // 2 - removed after a successful challenge (false positive)
    }

    enum Verdict {
        ALLOW, // 0 - no antibody matches the key
        ADVISORY, // 1 - an advisory (immature) antibody matches: warn, do not hard-block
        BLOCK // 2 - a mature antibody matches: block the action
    }

    struct Antibody {
        uint256 id;
        bytes32 key; // screening key (see key derivation in references/antibody.md)
        AntibodyType abType;
        Severity severity;
        Status status;
        address publisher;
        uint256 bond; // bond locked by the publisher
        string immId; // human id, e.g. "IMM-2026-0001"
        string evidenceURI; // off-chain evidence (ipfs://, https://, ...)
        uint64 createdAt;
        uint32 corroborations; // distinct reputable confirmations (incl. publisher)
        uint64 hits; // number of paid checks that matched this antibody
    }

    struct Challenge {
        address challenger;
        uint256 bond;
        bool active;
    }

    // --------------------------------------------------------------------- //
    //                                Storage                                //
    // --------------------------------------------------------------------- //

    address public owner;
    address public treasury; // receives the network's share of check fees
    address public arbiter; // resolves challenges (Phase-2 jury/SPN placeholder)

    uint256 public nextId = 1;
    uint256 public K = 3; // corroborations required to mature an antibody
    uint256 public checkFee = 0.0001 ether; // per-check fee (PHRS); stands in for $0.01
    uint256 public baseBond = 0.001 ether; // bond for a LOW-severity antibody
    uint256 public protectedMultiplier = 1000; // anti-DoS multiplier on the protected set
    uint16 public publisherShareBps = 8000; // 80% of a matched fee goes to the publisher

    mapping(uint256 => Antibody) private _antibodies;
    mapping(bytes32 => uint256[]) private _byKey; // key => antibody ids
    mapping(uint256 => mapping(address => bool)) public corroboratedBy;
    mapping(uint256 => Challenge) public challenges;
    mapping(address => int256) public reputation; // hard to gain, easy to lose
    mapping(bytes32 => bool) public protectedSet; // keys the network knows to be good

    uint256 private _locked = 1; // minimal reentrancy guard

    // --------------------------------------------------------------------- //
    //                                Events                                 //
    // --------------------------------------------------------------------- //

    event AntibodyPublished(
        uint256 indexed id,
        bytes32 indexed key,
        AntibodyType abType,
        Severity severity,
        address indexed publisher,
        uint256 bond,
        string immId
    );
    event Corroborated(uint256 indexed id, address indexed by, uint32 corroborations, bool matured);
    event CheckSettled(
        bytes32 indexed key,
        address indexed caller,
        uint256 matchedId,
        Verdict verdict,
        uint256 feePaid,
        uint256 publisherReward
    );
    event Challenged(uint256 indexed id, address indexed challenger, uint256 bond);
    event ChallengeResolved(uint256 indexed id, bool upheld, address winner, uint256 amount);
    event ProtectedSetUpdated(bytes32 indexed key, bool isProtected);
    event ParamUpdated(string what, uint256 value);
    event ArbiterUpdated(address arbiter);
    event TreasuryUpdated(address treasury);

    // --------------------------------------------------------------------- //
    //                                Errors                                 //
    // --------------------------------------------------------------------- //

    error NotOwner();
    error NotArbiter();
    error BondTooLow(uint256 required);
    error FeeTooLow(uint256 required);
    error UnknownAntibody();
    error NotAdvisory();
    error AlreadyCorroborated();
    error SelfCorroboration();
    error LowReputation();
    error ChallengeActive();
    error NoActiveChallenge();
    error BadParam();
    error Reentrancy();
    error TransferFailed();

    // --------------------------------------------------------------------- //
    //                               Modifiers                               //
    // --------------------------------------------------------------------- //

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyArbiter() {
        if (msg.sender != arbiter) revert NotArbiter();
        _;
    }

    modifier nonReentrant() {
        if (_locked != 1) revert Reentrancy();
        _locked = 2;
        _;
        _locked = 1;
    }

    constructor(address _treasury, address _arbiter) {
        owner = msg.sender;
        treasury = _treasury == address(0) ? msg.sender : _treasury;
        arbiter = _arbiter == address(0) ? msg.sender : _arbiter;
    }

    // --------------------------------------------------------------------- //
    //                            Key derivation                             //
    // --------------------------------------------------------------------- //

    /// @notice Canonical key for an ADDRESS antibody. Computable on-chain so
    ///         agents can `checkAddress(target)` without any off-chain hashing.
    function keyForAddress(address target) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(uint8(AntibodyType.ADDRESS), target));
    }

    /// @notice Canonical key for a BYTECODE antibody, hashing the runtime code
    ///         currently deployed at `target`.
    function keyForBytecode(address target) public view returns (bytes32) {
        return keccak256(abi.encodePacked(uint8(AntibodyType.BYTECODE), target.codehash));
    }

    /// @notice Canonical key for a CALL_PATTERN antibody from a 4-byte selector.
    function keyForSelector(bytes4 selector) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(uint8(AntibodyType.CALL_PATTERN), selector));
    }

    /// @notice Generic key derivation: keccak256(abi.encodePacked(abType, payload)).
    ///         Lets an agent derive a key for ANY antibody type (incl. SEMANTIC/GRAPH)
    ///         with a single read call, so off-chain and on-chain always agree.
    ///         The typed helpers above are exact specializations of this function.
    function keyFor(uint8 abType, bytes calldata payload) external pure returns (bytes32) {
        return keccak256(abi.encodePacked(abType, payload));
    }

    // --------------------------------------------------------------------- //
    //                               Publishing                              //
    // --------------------------------------------------------------------- //

    /// @notice Required bond for a given key/severity. Keys in the protected set
    ///         carry a large multiplier so flagging known-good targets is costly.
    function requiredBondFor(bytes32 key, Severity severity) public view returns (uint256) {
        uint256 bond = baseBond * (uint256(severity) + 1);
        if (protectedSet[key]) bond *= protectedMultiplier;
        return bond;
    }

    /// @notice Publish an antibody for an arbitrary key (CALL_PATTERN/GRAPH/SEMANTIC
    ///         keys are derived off-chain; see references/antibody.md).
    function publish(bytes32 key, AntibodyType abType, Severity severity, string calldata evidenceURI)
        external
        payable
        returns (uint256 id)
    {
        return _publish(key, abType, severity, evidenceURI);
    }

    /// @notice Convenience publisher for ADDRESS antibodies; derives the key on-chain.
    function publishAddress(address target, Severity severity, string calldata evidenceURI)
        external
        payable
        returns (uint256 id)
    {
        return _publish(keyForAddress(target), AntibodyType.ADDRESS, severity, evidenceURI);
    }

    function _publish(bytes32 key, AntibodyType abType, Severity severity, string calldata evidenceURI)
        internal
        returns (uint256 id)
    {
        uint256 required = requiredBondFor(key, severity);
        if (msg.value < required) revert BondTooLow(required);

        id = nextId++;
        string memory immId = _formatImmId(id);

        _antibodies[id] = Antibody({
            id: id,
            key: key,
            abType: abType,
            severity: severity,
            status: Status.ADVISORY,
            publisher: msg.sender,
            bond: msg.value,
            immId: immId,
            evidenceURI: evidenceURI,
            createdAt: uint64(block.timestamp),
            corroborations: 1, // the publisher counts as the first corroboration
            hits: 0
        });
        _byKey[key].push(id);
        corroboratedBy[id][msg.sender] = true;

        // A single self-corroboration cannot mature an antibody when K > 1.
        if (K <= 1) {
            _antibodies[id].status = Status.MATURE;
        }

        emit AntibodyPublished(id, key, abType, severity, msg.sender, msg.value, immId);
    }

    // --------------------------------------------------------------------- //
    //                             Corroboration                             //
    // --------------------------------------------------------------------- //

    /// @notice Independently confirm an advisory antibody. Reaching K distinct
    ///         reputable confirmations matures it from ADVISORY to MATURE.
    function corroborate(uint256 id) external payable {
        Antibody storage ab = _antibodies[id];
        if (ab.id == 0) revert UnknownAntibody();
        if (ab.status != Status.ADVISORY) revert NotAdvisory();
        if (msg.sender == ab.publisher) revert SelfCorroboration();
        if (corroboratedBy[id][msg.sender]) revert AlreadyCorroborated();
        if (reputation[msg.sender] < 0) revert LowReputation();
        if (msg.value < baseBond) revert BondTooLow(baseBond);

        corroboratedBy[id][msg.sender] = true;
        ab.corroborations += 1;
        ab.bond += msg.value;

        bool matured = ab.corroborations >= K;
        if (matured) {
            ab.status = Status.MATURE;
            // Reputation accrues when an antibody is proven useful enough to mature.
            reputation[ab.publisher] += 2;
            reputation[msg.sender] += 1;
        }

        emit Corroborated(id, msg.sender, ab.corroborations, matured);
    }

    // --------------------------------------------------------------------- //
    //                               Screening                               //
    // --------------------------------------------------------------------- //

    /// @notice Free, read-only screen of a key. Returns the strongest verdict and
    ///         the matching antibody (the most severe MATURE match if any).
    function preview(bytes32 key) public view returns (Verdict verdict, uint256 matchedId, Severity severity) {
        uint256[] storage ids = _byKey[key];
        uint256 bestAdvisory;
        for (uint256 i = 0; i < ids.length; i++) {
            Antibody storage ab = _antibodies[ids[i]];
            if (ab.status == Status.MATURE) {
                if (matchedId == 0 || ab.severity > severity) {
                    matchedId = ab.id;
                    severity = ab.severity;
                }
            } else if (ab.status == Status.ADVISORY && bestAdvisory == 0) {
                bestAdvisory = ab.id;
            }
        }
        if (matchedId != 0) return (Verdict.BLOCK, matchedId, severity);
        if (bestAdvisory != 0) return (Verdict.ADVISORY, bestAdvisory, _antibodies[bestAdvisory].severity);
        return (Verdict.ALLOW, 0, Severity.LOW);
    }

    /// @notice Free, read-only screen of an address.
    function previewAddress(address target) external view returns (Verdict, uint256, Severity) {
        return preview(keyForAddress(target));
    }

    /// @notice Paid screen ("check before acting"). The fee is mandatory and funds
    ///         the network: on a match, `publisherShareBps` of the fee rewards the
    ///         matched antibody's publisher and the rest goes to the treasury; with
    ///         no match the whole fee funds the treasury (novel-threat verification).
    ///         Any value sent above `checkFee` is refunded.
    function check(bytes32 key) public payable nonReentrant returns (Verdict verdict, uint256 matchedId) {
        if (msg.value < checkFee) revert FeeTooLow(checkFee);

        Severity sev;
        (verdict, matchedId, sev) = preview(key);

        uint256 publisherReward = 0;
        if (matchedId != 0) {
            Antibody storage ab = _antibodies[matchedId];
            ab.hits += 1;
            publisherReward = (checkFee * publisherShareBps) / 10_000;
            _pay(ab.publisher, publisherReward);
            _pay(treasury, checkFee - publisherReward);
        } else {
            _pay(treasury, checkFee);
        }

        uint256 refund = msg.value - checkFee;
        if (refund > 0) _pay(msg.sender, refund);

        emit CheckSettled(key, msg.sender, matchedId, verdict, checkFee, publisherReward);
    }

    /// @notice Paid screen of an address.
    function checkAddress(address target) external payable returns (Verdict, uint256) {
        return check(keyForAddress(target));
    }

    // --------------------------------------------------------------------- //
    //                          Challenge & jury                             //
    // --------------------------------------------------------------------- //

    /// @notice Challenge an antibody you believe is a false positive. Requires a
    ///         bond equal to the antibody's own bond. Resolved by the arbiter.
    function challenge(uint256 id) external payable {
        Antibody storage ab = _antibodies[id];
        if (ab.id == 0) revert UnknownAntibody();
        if (ab.status == Status.RETIRED) revert UnknownAntibody();
        if (challenges[id].active) revert ChallengeActive();
        if (msg.value < ab.bond) revert BondTooLow(ab.bond);

        challenges[id] = Challenge({challenger: msg.sender, bond: msg.value, active: true});
        emit Challenged(id, msg.sender, msg.value);
    }

    /// @notice Resolve an open challenge. `upheld == true` means the antibody is
    ///         valid (challenger loses); `false` means it is a false positive
    ///         (antibody retired, challenger rewarded).
    /// @dev    Stands in for the Phase-2 decentralized multi-LLM jury / SPN.
    function resolveChallenge(uint256 id, bool upheld) external onlyArbiter nonReentrant {
        Challenge storage c = challenges[id];
        if (!c.active) revert NoActiveChallenge();
        Antibody storage ab = _antibodies[id];

        c.active = false;
        if (upheld) {
            // Antibody stands; the challenger forfeits its bond to the publisher.
            reputation[ab.publisher] += 2;
            reputation[c.challenger] -= 5;
            _pay(ab.publisher, c.bond);
            emit ChallengeResolved(id, true, ab.publisher, c.bond);
        } else {
            // False positive: retire the antibody and pay the challenger its bond
            // plus the antibody's slashed bond. Reputation drops hard for the publisher.
            ab.status = Status.RETIRED;
            reputation[ab.publisher] -= 10;
            reputation[c.challenger] += 3;
            uint256 payout = c.bond + ab.bond;
            ab.bond = 0;
            _pay(c.challenger, payout);
            emit ChallengeResolved(id, false, c.challenger, payout);
        }
    }

    // --------------------------------------------------------------------- //
    //                                 Views                                 //
    // --------------------------------------------------------------------- //

    function getAntibody(uint256 id) external view returns (Antibody memory) {
        return _antibodies[id];
    }

    function idsByKey(bytes32 key) external view returns (uint256[] memory) {
        return _byKey[key];
    }

    function matchesFor(bytes32 key) external view returns (uint256 count) {
        return _byKey[key].length;
    }

    function totalAntibodies() external view returns (uint256) {
        return nextId - 1;
    }

    // --------------------------------------------------------------------- //
    //                                 Admin                                 //
    // --------------------------------------------------------------------- //

    function setProtected(bytes32 key, bool isProtected) external onlyOwner {
        protectedSet[key] = isProtected;
        emit ProtectedSetUpdated(key, isProtected);
    }

    function setK(uint256 newK) external onlyOwner {
        if (newK == 0) revert BadParam();
        K = newK;
        emit ParamUpdated("K", newK);
    }

    function setCheckFee(uint256 newFee) external onlyOwner {
        checkFee = newFee;
        emit ParamUpdated("checkFee", newFee);
    }

    function setBaseBond(uint256 newBond) external onlyOwner {
        baseBond = newBond;
        emit ParamUpdated("baseBond", newBond);
    }

    function setPublisherShareBps(uint16 bps) external onlyOwner {
        if (bps > 10_000) revert BadParam();
        publisherShareBps = bps;
        emit ParamUpdated("publisherShareBps", bps);
    }

    function setProtectedMultiplier(uint256 m) external onlyOwner {
        if (m == 0) revert BadParam();
        protectedMultiplier = m;
        emit ParamUpdated("protectedMultiplier", m);
    }

    function setArbiter(address newArbiter) external onlyOwner {
        if (newArbiter == address(0)) revert BadParam();
        arbiter = newArbiter;
        emit ArbiterUpdated(newArbiter);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert BadParam();
        treasury = newTreasury;
        emit TreasuryUpdated(newTreasury);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert BadParam();
        owner = newOwner;
    }

    // --------------------------------------------------------------------- //
    //                                Internal                               //
    // --------------------------------------------------------------------- //

    function _pay(address to, uint256 amount) internal {
        if (amount == 0) return;
        (bool ok,) = payable(to).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    function _formatImmId(uint256 id) internal pure returns (string memory) {
        bytes memory digits = bytes(_toString(id));
        bytes memory padded = digits;
        if (digits.length < 4) {
            padded = new bytes(4);
            uint256 lead = 4 - digits.length;
            for (uint256 i = 0; i < 4; i++) {
                padded[i] = i < lead ? bytes1(0x30) : digits[i - lead];
            }
        }
        return string(abi.encodePacked("IMM-2026-", padded));
    }

    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 len;
        while (temp != 0) {
            len++;
            temp /= 10;
        }
        bytes memory buf = new bytes(len);
        while (value != 0) {
            len -= 1;
            buf[len] = bytes1(uint8(48 + (value % 10)));
            value /= 10;
        }
        return string(buf);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import {Test} from "forge-std/Test.sol";
import {AntibodyRegistry} from "../src/AntibodyRegistry.sol";

contract AntibodyRegistryTest is Test {
    AntibodyRegistry internal reg;

    address internal treasury = makeAddr("treasury");
    address internal arbiter = makeAddr("arbiter");
    address internal pub = makeAddr("publisher");
    address internal corr1 = makeAddr("corroborator1");
    address internal corr2 = makeAddr("corroborator2");
    address internal agent = makeAddr("agent");

    address internal constant DRAINER = 0x000000000000000000000000000000000000bad1;

    function setUp() public {
        reg = new AntibodyRegistry(treasury, arbiter);
        vm.deal(pub, 100 ether);
        vm.deal(corr1, 100 ether);
        vm.deal(corr2, 100 ether);
        vm.deal(agent, 100 ether);
    }

    // receive refunds from check()
    receive() external payable {}

    // ------------------------------------------------------------------ //
    //                              Publishing                            //
    // ------------------------------------------------------------------ //

    function testPublishCreatesAdvisory() public {
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "ipfs://evidence");

        assertEq(id, 1);
        AntibodyRegistry.Antibody memory ab = reg.getAntibody(id);
        assertEq(ab.publisher, pub);
        assertEq(uint8(ab.status), uint8(AntibodyRegistry.Status.ADVISORY));
        assertEq(uint8(ab.abType), uint8(AntibodyRegistry.AntibodyType.ADDRESS));
        assertEq(ab.corroborations, 1);
        assertEq(ab.immId, "IMM-2026-0001");

        (AntibodyRegistry.Verdict v, uint256 matched,) = reg.previewAddress(DRAINER);
        assertEq(uint8(v), uint8(AntibodyRegistry.Verdict.ADVISORY));
        assertEq(matched, id);
    }

    function testPublishRevertsWhenBondTooLow() public {
        uint256 required = reg.requiredBondFor(reg.keyForAddress(DRAINER), AntibodyRegistry.Severity.HIGH);
        vm.prank(pub);
        vm.expectRevert(abi.encodeWithSelector(AntibodyRegistry.BondTooLow.selector, required));
        reg.publishAddress{value: required - 1}(DRAINER, AntibodyRegistry.Severity.HIGH, "ipfs://x");
    }

    function testImmIdPadsAndGrows() public {
        // create 1, then bump nextId by publishing several
        vm.startPrank(pub);
        reg.publishAddress{value: 0.001 ether}(address(0xA1), AntibodyRegistry.Severity.LOW, "");
        for (uint256 i = 0; i < 11; i++) {
            reg.publishAddress{value: 0.001 ether}(address(uint160(0x1000 + i)), AntibodyRegistry.Severity.LOW, "");
        }
        vm.stopPrank();
        assertEq(reg.getAntibody(1).immId, "IMM-2026-0001");
        assertEq(reg.getAntibody(12).immId, "IMM-2026-0012");
    }

    // ------------------------------------------------------------------ //
    //                            Corroboration                           //
    // ------------------------------------------------------------------ //

    function testCorroborateMaturesAtK() public {
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "ipfs://e");

        vm.prank(corr1);
        reg.corroborate{value: 0.001 ether}(id);
        // still advisory at 2 < K(3)
        assertEq(uint8(reg.getAntibody(id).status), uint8(AntibodyRegistry.Status.ADVISORY));

        vm.prank(corr2);
        reg.corroborate{value: 0.001 ether}(id);

        AntibodyRegistry.Antibody memory ab = reg.getAntibody(id);
        assertEq(uint8(ab.status), uint8(AntibodyRegistry.Status.MATURE));
        assertEq(ab.corroborations, 3);
        assertEq(reg.reputation(pub), 2);
        assertEq(reg.reputation(corr2), 1);

        (AntibodyRegistry.Verdict v, uint256 matched,) = reg.previewAddress(DRAINER);
        assertEq(uint8(v), uint8(AntibodyRegistry.Verdict.BLOCK));
        assertEq(matched, id);
    }

    function testSelfCorroborationReverts() public {
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "");
        vm.prank(pub);
        vm.expectRevert(AntibodyRegistry.SelfCorroboration.selector);
        reg.corroborate{value: 0.001 ether}(id);
    }

    function testDoubleCorroborationReverts() public {
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "");
        vm.prank(corr1);
        reg.corroborate{value: 0.001 ether}(id);
        vm.prank(corr1);
        vm.expectRevert(AntibodyRegistry.AlreadyCorroborated.selector);
        reg.corroborate{value: 0.001 ether}(id);
    }

    function testLowReputationCannotCorroborate() public {
        // Drive corr1 reputation negative via a lost challenge.
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "");

        vm.prank(corr1);
        reg.challenge{value: 0.003 ether}(id);
        vm.prank(arbiter);
        reg.resolveChallenge(id, true); // upheld -> challenger (corr1) loses 5 reputation
        assertEq(reg.reputation(corr1), -5);

        vm.prank(pub);
        uint256 id2 = reg.publishAddress{value: 0.003 ether}(address(0xCAFE), AntibodyRegistry.Severity.HIGH, "");
        vm.prank(corr1);
        vm.expectRevert(AntibodyRegistry.LowReputation.selector);
        reg.corroborate{value: 0.001 ether}(id2);
    }

    function testKEqualOneMaturesImmediately() public {
        reg.setK(1);
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "");
        assertEq(uint8(reg.getAntibody(id).status), uint8(AntibodyRegistry.Status.MATURE));
    }

    // ------------------------------------------------------------------ //
    //                              Screening                             //
    // ------------------------------------------------------------------ //

    function _matureDrainer() internal returns (uint256 id) {
        vm.prank(pub);
        id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "ipfs://e");
        vm.prank(corr1);
        reg.corroborate{value: 0.001 ether}(id);
        vm.prank(corr2);
        reg.corroborate{value: 0.001 ether}(id);
    }

    function testCheckPaysPublisherEightyPercentOnMatch() public {
        uint256 id = _matureDrainer();

        uint256 pubBefore = pub.balance;
        uint256 treBefore = treasury.balance;
        uint256 fee = reg.checkFee();

        vm.prank(agent);
        (AntibodyRegistry.Verdict v, uint256 matched) = reg.checkAddress{value: fee}(DRAINER);

        assertEq(uint8(v), uint8(AntibodyRegistry.Verdict.BLOCK));
        assertEq(matched, id);

        uint256 expectedPub = (fee * reg.publisherShareBps()) / 10_000;
        assertEq(pub.balance - pubBefore, expectedPub);
        assertEq(treasury.balance - treBefore, fee - expectedPub);
        assertEq(reg.getAntibody(id).hits, 1);
    }

    function testCheckRefundsExcess() public {
        _matureDrainer();
        uint256 fee = reg.checkFee();
        uint256 agentBefore = agent.balance;
        vm.prank(agent);
        reg.checkAddress{value: fee + 0.5 ether}(DRAINER);
        // agent only loses the fee; the extra 0.5 ether is refunded
        assertEq(agentBefore - agent.balance, fee);
    }

    function testCheckNoMatchPaysTreasuryAndAllows() public {
        uint256 fee = reg.checkFee();
        uint256 treBefore = treasury.balance;
        vm.prank(agent);
        (AntibodyRegistry.Verdict v, uint256 matched) = reg.checkAddress{value: fee}(address(0x1234));
        assertEq(uint8(v), uint8(AntibodyRegistry.Verdict.ALLOW));
        assertEq(matched, 0);
        assertEq(treasury.balance - treBefore, fee);
    }

    function testCheckRevertsWhenFeeTooLow() public {
        uint256 fee = reg.checkFee();
        vm.prank(agent);
        vm.expectRevert(abi.encodeWithSelector(AntibodyRegistry.FeeTooLow.selector, fee));
        reg.checkAddress{value: fee - 1}(DRAINER);
    }

    // ------------------------------------------------------------------ //
    //                          Protected set                             //
    // ------------------------------------------------------------------ //

    function testProtectedSetMultipliesBond() public {
        address router = makeAddr("uniswapRouter");
        bytes32 routerKey = reg.keyForAddress(router);
        reg.setProtected(routerKey, true);

        uint256 required = reg.requiredBondFor(routerKey, AntibodyRegistry.Severity.CRITICAL);
        // baseBond * (CRITICAL+1=4) * protectedMultiplier(1000)
        assertEq(required, 0.001 ether * 4 * 1000);

        vm.prank(pub);
        vm.expectRevert(abi.encodeWithSelector(AntibodyRegistry.BondTooLow.selector, required));
        reg.publishAddress{value: 0.004 ether}(router, AntibodyRegistry.Severity.CRITICAL, "spam");
    }

    // ------------------------------------------------------------------ //
    //                            Challenges                              //
    // ------------------------------------------------------------------ //

    function testChallengeUpheldPaysPublisher() public {
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "");

        uint256 pubBefore = pub.balance;
        vm.prank(corr1);
        reg.challenge{value: 0.003 ether}(id);

        vm.prank(arbiter);
        reg.resolveChallenge(id, true);

        assertEq(pub.balance - pubBefore, 0.003 ether); // challenger bond forfeited to publisher
        assertEq(reg.reputation(pub), 2);
        assertEq(reg.reputation(corr1), -5);
    }

    function testChallengeFalsePositiveRetiresAndRewards() public {
        uint256 id = _matureDrainer();
        // sanity: currently blocks
        (AntibodyRegistry.Verdict v0,,) = reg.previewAddress(DRAINER);
        assertEq(uint8(v0), uint8(AntibodyRegistry.Verdict.BLOCK));

        AntibodyRegistry.Antibody memory ab = reg.getAntibody(id);
        uint256 abBond = ab.bond;

        uint256 chalBefore = corr2.balance;
        vm.prank(corr2);
        reg.challenge{value: abBond}(id);

        vm.prank(arbiter);
        reg.resolveChallenge(id, false);

        AntibodyRegistry.Antibody memory after_ = reg.getAntibody(id);
        assertEq(uint8(after_.status), uint8(AntibodyRegistry.Status.RETIRED));
        // challenger paid `abBond` to challenge and receives `abBond + ab.bond`
        // back, for a net gain of exactly the slashed antibody bond.
        assertEq(corr2.balance, chalBefore + abBond);
        assertEq(reg.reputation(pub), 2 - 10); // matured (+2) then slashed (-10)

        // retired antibody no longer blocks
        (AntibodyRegistry.Verdict v1, uint256 matched,) = reg.previewAddress(DRAINER);
        assertEq(uint8(v1), uint8(AntibodyRegistry.Verdict.ALLOW));
        assertEq(matched, 0);
    }

    function testOnlyArbiterResolves() public {
        vm.prank(pub);
        uint256 id = reg.publishAddress{value: 0.003 ether}(DRAINER, AntibodyRegistry.Severity.HIGH, "");
        vm.prank(corr1);
        reg.challenge{value: 0.003 ether}(id);
        vm.prank(pub);
        vm.expectRevert(AntibodyRegistry.NotArbiter.selector);
        reg.resolveChallenge(id, true);
    }

    function testOnlyOwnerParams() public {
        vm.prank(agent);
        vm.expectRevert(AntibodyRegistry.NotOwner.selector);
        reg.setK(5);
    }

    function testKeyForConsistency() public view {
        assertEq(
            reg.keyForAddress(DRAINER),
            reg.keyFor(uint8(AntibodyRegistry.AntibodyType.ADDRESS), abi.encodePacked(DRAINER))
        );
        assertEq(
            reg.keyForSelector(0x12345678),
            reg.keyFor(uint8(AntibodyRegistry.AntibodyType.CALL_PATTERN), abi.encodePacked(bytes4(0x12345678)))
        );
    }
}

# Demo walkthrough

Two ways to run it end to end: **locally with Anvil** (zero cost, no testnet funds) or on
**Pharos Atlantic** (real deployment). The local path proves the full lifecycle in ~2 minutes.

The flow: publish an antibody → corroborate it to maturity → `check` returns **BLOCK** →
challenge it as a false positive → it retires → `check` returns **ALLOW** again.

---

## A. Local demo with Anvil (recommended)

Anvil ships with Foundry and prints 10 funded accounts with well-known **test** keys
(safe to paste; they hold no real value).

```bash
# Terminal 1 — start a local chain
anvil
```

```bash
# Terminal 2
export RPC=http://localhost:8545

# Well-known Anvil test keys (accounts 0..3)
PUB=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80   # publisher / arbiter
C1=0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d    # corroborator 1
C2=0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a    # corroborator 2
AGT=0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6   # agent (caller)

# 1) Deploy (treasury & arbiter default to the deployer = account 0)
forge script script/Deploy.s.sol:Deploy --rpc-url $RPC --private-key $PUB --broadcast
# copy the "AntibodyRegistry deployed at: 0x..." line:
export REG=0xPASTE_DEPLOYED_ADDRESS

# 2) Publish an ADDRESS antibody (severity HIGH=2; bond 0.003 ether)
SUSPECT=0x000000000000000000000000000000000000bAD1
cast send $REG "publishAddress(address,uint8,string)" $SUSPECT 2 "ipfs://demo/evidence.json" \
  --value 0.003ether --private-key $PUB --rpc-url $RPC

# 3) It is only ADVISORY so far → preview returns 1 (ADVISORY)
cast call $REG "previewAddress(address)(uint8,uint256,uint8)" $SUSPECT --rpc-url $RPC

# 4) Two independent reputable publishers corroborate (K=3 total → matures)
cast send $REG "corroborate(uint256)" 1 --value 0.001ether --private-key $C1 --rpc-url $RPC
cast send $REG "corroborate(uint256)" 1 --value 0.001ether --private-key $C2 --rpc-url $RPC

# 5) Now mature → preview returns 2 (BLOCK)
cast call $REG "previewAddress(address)(uint8,uint256,uint8)" $SUSPECT --rpc-url $RPC

# 6) Paid check from an agent: fee splits 80% to the publisher, 20% to treasury.
#    (take the first token so --value gets a clean integer; default fee is 0.0001 ether)
FEE=$(cast call $REG "checkFee()(uint256)" --rpc-url $RPC | awk '{print $1}')
cast send $REG "checkAddress(address)" $SUSPECT --value $FEE --private-key $AGT --rpc-url $RPC

# 7) Challenge it as a false positive (bond = the antibody's bond = 0.005 ether)
cast send $REG "challenge(uint256)" 1 --value 0.005ether --private-key $C1 --rpc-url $RPC

# 8) Arbiter rules it a false positive (upheld=false) → antibody RETIRED, challenger rewarded
cast send $REG "resolveChallenge(uint256,bool)" 1 false --private-key $PUB --rpc-url $RPC

# 9) Retired → preview returns 0 (ALLOW) again
cast call $REG "previewAddress(address)(uint8,uint256,uint8)" $SUSPECT --rpc-url $RPC
```

Expected verdict sequence at steps 3 → 5 → 9: **1 (ADVISORY) → 2 (BLOCK) → 0 (ALLOW)**.

Inspect the antibody at any point:

```bash
cast call $REG "getAntibody(uint256)((uint256,bytes32,uint8,uint8,uint8,address,uint256,string,string,uint64,uint32,uint64))" 1 --rpc-url $RPC
cast call $REG "reputation(address)(int256)" 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --rpc-url $RPC
```

---

## B. On Pharos Atlantic testnet

```bash
export RPC=https://atlantic.dplabs-internal.com
export PRIVATE_KEY=0xYOUR_FUNDED_TESTNET_KEY     # needs Atlantic gas

forge script script/Deploy.s.sol:Deploy --rpc-url $RPC --private-key $PRIVATE_KEY --broadcast
export REG=0xPASTE_DEPLOYED_ADDRESS

# Single-key demo: lower K to 1 so your one key matures antibodies for the demo
REGISTRY=$REG DEMO_MATURE=true \
forge script script/Seed.s.sol:Seed --rpc-url $RPC --private-key $PRIVATE_KEY --broadcast

# Screen a seeded address — should BLOCK (verdict 2)
cast call $REG "previewAddress(address)(uint8,uint256,uint8)" 0x000000000000000000000000000000000000bAD1 --rpc-url $RPC
```

Then view the contract on the explorer: `https://atlantic.pharosscan.xyz/address/$REG`.

> The well-known Anvil keys above are public test keys for **local** use only. On any real
> network use a dedicated key via `$PRIVATE_KEY` and never commit it.

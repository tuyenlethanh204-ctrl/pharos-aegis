# Pharos Aegis Handoff

## Executive summary

Pharos Aegis is a Pharos-native re-architecture of the Immunity Protocol idea: an
on-chain threat-intelligence registry for AI agents. Agents call a reusable Skill before
signing or executing an action. If the target matches a mature bonded "antibody", the Skill
returns `BLOCK`; if the threat is not yet fully corroborated, it returns `ADVISORY`; otherwise
it returns `ALLOW`.

The project is ready for DoraHacks Phase 1 submission as a Pharos Skill package. The Solidity
contract is implemented, tested, documented, and deployed on Pharos Atlantic testnet.

## Current deployment

| Item | Value |
|---|---|
| Network | Pharos Atlantic Testnet |
| Chain ID | `688689` |
| RPC | `https://atlantic.dplabs-internal.com` |
| Explorer | `https://atlantic.pharosscan.xyz` |
| Contract | `AntibodyRegistry` |
| Deployed address | `0x8B378080A8e72c9370033CB3a3319E05872Bf790` |
| Deploy transaction | `0x9b8e73ece4c675e28b30080d9ce6180a099d742e26936f302fdb5c0d2073c9ce` |
| Deployer / owner | `0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb` |
| Treasury | `0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb` |
| Arbiter | `0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb` |

The deployment artifact is stored at:

```text
broadcast/Deploy.s.sol/688689/run-latest.json
```

Sensitive broadcast/cache files may contain local signing metadata. Do not publish secrets.

## Contract parameters

| Parameter | Current value | Meaning |
|---|---:|---|
| `K` | `1` | Demo-mode corroborations required to mature an antibody into a hard `BLOCK` |
| `checkFee` | `100000000000000` wei (`0.0001 PHRS`) | Fee for paid `check` / `checkAddress` calls |
| `baseBond` | `0.001 PHRS` | Bond for LOW severity; scales by `severity + 1` |
| `publisherShareBps` | `8000` | 80% of a matched check fee goes to the antibody publisher |
| `protectedMultiplier` | `1000` | Bond multiplier for known-good protected keys |

## Implemented capabilities

| Capability | Contract functions | Status |
|---|---|---|
| Screen address before acting | `previewAddress`, `checkAddress` | Implemented |
| Screen arbitrary key | `preview`, `check` | Implemented |
| Publish address antibody | `publishAddress` | Implemented |
| Publish arbitrary antibody | `publish` | Implemented |
| Corroborate threat | `corroborate` | Implemented |
| Challenge false positive | `challenge`, `resolveChallenge` | Implemented |
| Derive keys | `keyForAddress`, `keyForSelector`, `keyForBytecode`, `keyFor` | Implemented |
| Inspect registry | `getAntibody`, `idsByKey`, `totalAntibodies`, `reputation` | Implemented |
| Admin settings | `setK`, `setCheckFee`, `setBaseBond`, `setProtected`, `setTreasury`, `setArbiter` | Implemented |

## Repository map

| Path | Purpose |
|---|---|
| `src/AntibodyRegistry.sol` | Main Solidity contract |
| `test/AntibodyRegistry.t.sol` | Foundry tests, 18 total |
| `script/Deploy.s.sol` | Deployment script |
| `script/Seed.s.sol` | Demo seeding script |
| `skill/SKILL.md` | Pharos Skill Engine entry point |
| `skill/references/antibody.md` | Command reference for agents |
| `skill/assets/networks.json` | Network metadata and deployed contract address |
| `skill/assets/abi/AntibodyRegistry.abi.json` | ABI used by agents/scripts |
| `docs/architecture.md` | Design and Immunity-to-Pharos mapping |
| `docs/demo.md` | Local and testnet walkthrough |
| `README.md` | Public project overview and quick start |
| `.env.example` | Safe environment template |

## Verification evidence

Fresh verification performed after deployment:

```text
forge test
```

Result:

```text
Ran 18 tests for test/AntibodyRegistry.t.sol:AntibodyRegistryTest
Suite result: ok. 18 passed; 0 failed; 0 skipped
Ran 1 test suite: 18 tests passed, 0 failed, 0 skipped
```

On-chain verification against Pharos Atlantic:

```text
chain_id 688689
code_bytes 19087
owner 0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb
treasury 0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb
arbiter 0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb
K 1
checkFee 100000000000000 [1e14]
previewAddress(0x000000000000000000000000000000000000bad1) 2 1 3
```

`skill/assets/networks.json` was updated with:

```json
"antibodyRegistry": "0x8B378080A8e72c9370033CB3a3319E05872Bf790"
```

## How to use the deployed contract

Set these environment variables:

```bash
export RPC=https://atlantic.dplabs-internal.com
export REG=0x8B378080A8e72c9370033CB3a3319E05872Bf790
```

Preview an address before signing:

```bash
cast call $REG "previewAddress(address)(uint8,uint256,uint8)" 0x000000000000000000000000000000000000bad1 --rpc-url $RPC
```

Verdict encoding:

```text
0 = ALLOW
1 = ADVISORY
2 = BLOCK
```

Publish a CRITICAL address antibody:

```bash
cast send $REG "publishAddress(address,uint8,string)" 0x000000000000000000000000000000000000bad1 3 "ipfs://evidence.json" \
  --value 0.004ether --private-key $PRIVATE_KEY --rpc-url $RPC
```

## Web demo seed status

The Atlantic deployment is configured for live hackathon demo mode:

- `K=1`
- Sample BLOCK address: `0x000000000000000000000000000000000000bad1`
- `previewAddress(sample)` returns `2, 1, 3` on Pharos Atlantic: verdict `2` (`BLOCK`), antibody id `1`, severity `3` (`CRITICAL`).

## Web demo

The web demo lives in `web/`.

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173`:

- `/` introduces the project.
- `/demo` loads live contract metadata and runs `previewAddress` against Pharos Atlantic.

Use `npm run build` before deploying the static site to Vercel, Netlify, or GitHub Pages.

## Security and secret handling

- A throwaway testnet deployer was created for this project.
- The private key is intentionally not recorded in this handoff.
- The local `.env` file contains deployment secrets and is ignored by `.gitignore`.
- Never commit `.env`, private keys, or cache files containing sensitive values.
- The current deployer is also `owner`, `treasury`, and `arbiter`. This is acceptable for a
  hackathon/testnet demo, but a production version should use separate operational addresses
  or a multisig.

## Known notes

- Foundry binaries are available locally at `C:\Users\XuanCanh\.foundry\bin\`.
- The shell PATH did not include Foundry during deployment, so commands were run with absolute
  paths.
- `forge build` emitted a lint warning in the test file for a safe `uint160` cast used to
  generate test addresses. It does not affect contract compilation or deployment.
- `forge script` warned about stale artifacts from the default Foundry `Counter` template.
  Running `forge clean && forge build` can remove this warning before publishing.
- `broadcast/` is currently present because deployment artifacts are useful for handoff. Review
  whether to include or ignore it before committing.

## Recommended next steps

1. Run a demo seed if desired:

   ```bash
   REGISTRY=0x8B378080A8e72c9370033CB3a3319E05872Bf790 DEMO_MATURE=true \
   forge script script/Seed.s.sol:Seed --rpc-url https://atlantic.dplabs-internal.com \
     --private-key $PRIVATE_KEY --broadcast
   ```

2. Perform a live `previewAddress` call against a seeded malicious address and capture the
   output for the DoraHacks submission.
3. Decide whether `DEMO_MATURE=true` should be used. It changes `K` from `3` to `1` for a
   simpler demo, but the normal trust model is `K=3`.
4. Commit the project files, excluding `.env` and any sensitive cache files.
5. Submit the deployed contract address, README, Skill package, and demo documentation to
   DoraHacks.

## Submission checklist

- [x] Contract implemented.
- [x] Foundry test suite passes: 18/18.
- [x] Pharos Skill package written.
- [x] README written in a professional style.
- [x] Architecture and demo docs written.
- [x] Deployed to Pharos Atlantic testnet.
- [x] `skill/assets/networks.json` updated with deployed address.
- [x] Seed demo antibodies (`K=1`, sample returns `BLOCK`).
- [x] Web demo implemented in `web/`.
- [ ] Commit and push to GitHub.
- [ ] Submit to DoraHacks.

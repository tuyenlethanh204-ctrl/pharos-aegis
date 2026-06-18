# Pharos Aegis

**A shared immune network for autonomous agents on Pharos.**

Pharos Aegis lets an AI agent screen a target before it signs or executes an action.
The agent calls `preview` or `check` against an on-chain registry of bonded threat
signatures called antibodies. A mature match returns `BLOCK`, an early warning returns
`ADVISORY`, and an unknown target returns `ALLOW`.

Anyone can publish an antibody, stake a bond behind it, corroborate other reports, and
earn a share of future paid checks. False positives can be challenged and slashed. The
result is a reusable trust layer where every detected threat becomes shared protection
for every agent.

This repository contains the Phase 1 deliverable for the
[Skill-to-Agent Dual Cascade Hackathon](https://dorahacks.io/hackathon/pharos-phase1/detail)
(Pharos x Anvita Flow): the `AntibodyRegistry` smart contract, tests, deployment
scripts, a Pharos Skill package, SDK, CLI, MCP server, and web demo.

Inspired by the [Immunity protocol](https://ethglobal.com/showcase/immunity-eg56a),
Pharos Aegis is an original Pharos-native re-architecture: on-chain identity and
reputation instead of ENS, native-token settlement with an x402-ready roadmap, and a
pluggable arbiter that can evolve into a decentralized LLM jury on Pharos SPN.

## Live Deployment

| Item | Value |
| --- | --- |
| Web demo | [https://pharos-aegis.vercel.app](https://pharos-aegis.vercel.app) |
| Demo route | [https://pharos-aegis.vercel.app/demo](https://pharos-aegis.vercel.app/demo) |
| Network | Pharos Atlantic Testnet |
| Chain ID | `688689` |
| RPC | `https://atlantic.dplabs-internal.com` |
| Explorer | `https://atlantic.pharosscan.xyz` |
| Contract | `0x8B378080A8e72c9370033CB3a3319E05872Bf790` |
| Sample BLOCK address | `0x000000000000000000000000000000000000bad1` |

The live deployment is seeded for demo mode with `K=1`, so the sample address returns
`BLOCK` immediately.

## How It Works

```mermaid
flowchart LR
  Agent["AI agent"] -->|"preview/check before signing"| Registry["AntibodyRegistry"]
  SDK["SDK / CLI / MCP / Skill"] --> Registry
  Publisher["Threat publisher"] -->|"publish + bond"| Registry
  Corroborator["Corroborator"] -->|"corroborate"| Registry
  Registry -->|"ALLOW / ADVISORY / BLOCK"| Agent
  Challenger["Challenger"] -->|"challenge false positive"| Registry
  Arbiter["Arbiter now<br/>Phase 2: SPN jury"] -->|"resolveChallenge"| Registry
  Registry -->|"80% matched check fee"| Publisher
  Registry -->|"20% or unmatched fee"| Treasury["Treasury"]
```

The registry stores antibodies keyed by address, call pattern, bytecode, graph, or
semantic payload. A new antibody starts as `ADVISORY`. It becomes a hard `BLOCK` only
after enough reputable independent corroborations. The protected set applies a large
bond multiplier to known-good targets, and challenges slash bad reports.

## Verdict Flow

```mermaid
flowchart TD
  Start["Agent wants to act"] --> Preview["previewAddress(target) or preview(key)"]
  Preview --> Known{"Registry match?"}
  Known -->|"No"| Allow["ALLOW<br/>Proceed"]
  Known -->|"Advisory only"| Warn["ADVISORY<br/>Warn or escalate"]
  Known -->|"Mature antibody"| Block["BLOCK<br/>Do not sign"]
  Warn --> OptionalPaid["Optional paid check<br/>settles fee"]
  Block --> OptionalPaid
  OptionalPaid --> Split["Matched fee splits<br/>80% publisher / 20% treasury"]
```

## Repository Map

| Path | Purpose |
| --- | --- |
| `src/AntibodyRegistry.sol` | Main Solidity trust layer |
| `test/AntibodyRegistry.t.sol` | Foundry test suite, 18 tests |
| `script/Deploy.s.sol` | Deploys the registry |
| `script/Seed.s.sol` | Seeds demo antibodies and optional `K=1` demo mode |
| `sdk/` | JavaScript SDK for agents and apps |
| `cli/pharos-aegis.js` | CLI wrapper for registry reads and writes |
| `mcp/server.js` | MCP stdio server exposing read-only safety tools |
| `skill/SKILL.md` | Agent-facing Skill entry point |
| `skill/references/antibody.md` | Exact Foundry command reference for agents |
| `skill/assets/networks.json` | Network metadata and deployed contract addresses |
| `skill/assets/abi/AntibodyRegistry.abi.json` | Contract ABI |
| `web/` | Vite + React demo app |
| `docs/architecture.md` | Deeper architecture and Immunity-to-Pharos mapping |
| `docs/demo.md` | Local Anvil and Pharos Atlantic walkthrough |
| `HANDOFF.md` | Deployment handoff and submission notes |

## Quick Start

### 1. Install dependencies

```bash
npm install
cd web && npm install
```

Install Foundry if you want to build, test, or deploy the Solidity contract:

```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

On this local Windows workspace, Foundry is available at:

```powershell
C:\Users\XuanCanh\.foundry\bin\forge.exe
```

### 2. Run contract tests

```bash
forge test
```

If `forge` is not in PATH on Windows:

```powershell
& C:\Users\XuanCanh\.foundry\bin\forge.exe test
```

### 3. Query the live registry

```bash
npm run cli -- status
npm run cli -- preview-address 0x000000000000000000000000000000000000bad1
```

Expected result for the sample address:

```text
BLOCK matchedId=1 severity=CRITICAL block=true
```

## Contract Usage

Set environment variables:

```bash
export PHAROS_RPC_URL=https://atlantic.dplabs-internal.com
export REG=0x8B378080A8e72c9370033CB3a3319E05872Bf790
export PRIVATE_KEY=0xYOUR_FUNDED_TESTNET_KEY
```

Preview an address for free:

```bash
cast call $REG "previewAddress(address)(uint8,uint256,uint8)" \
  0x000000000000000000000000000000000000bad1 \
  --rpc-url $PHAROS_RPC_URL
```

Publish a critical address antibody:

```bash
cast send $REG "publishAddress(address,uint8,string)" \
  0xDRAINER 3 "ipfs://evidence.json" \
  --value 0.004ether \
  --private-key $PRIVATE_KEY \
  --rpc-url $PHAROS_RPC_URL
```

Paid check that settles the fee:

```bash
FEE=$(cast call $REG "checkFee()(uint256)" --rpc-url $PHAROS_RPC_URL | awk '{print $1}')
cast send $REG "checkAddress(address)" 0xTARGET \
  --value $FEE \
  --private-key $PRIVATE_KEY \
  --rpc-url $PHAROS_RPC_URL
```

## SDK

The root package exports a small JavaScript SDK over the deployed registry.

```js
import { createAegisClient } from 'pharos-aegis';

const aegis = createAegisClient();
const verdict = await aegis.previewAddress('0x000000000000000000000000000000000000bad1');

if (verdict.shouldBlock) {
  throw new Error(`Blocked by antibody #${verdict.matchedId}`);
}
```

Available SDK methods:

| Method | Purpose |
| --- | --- |
| `status()` | Read chain id, registry address, `K`, fees, bonds, total antibodies |
| `previewAddress(address)` | Free address verdict |
| `preview(key)` | Free bytes32 key verdict |
| `keyForAddress(address)` | Derive canonical address key |
| `keyForSelector(selector)` | Derive call-pattern key |
| `keyFor(abType, payloadHex)` | Derive generic key |
| `requiredBondFor(key, severity)` | Compute required publish bond |
| `getAntibody(id)` | Inspect an antibody |
| `reputation(address)` | Read publisher reputation |
| `publishAddress(...)` | Write: publish an address antibody |
| `checkAddress(...)` | Write: paid address check |
| `corroborate(...)` | Write: corroborate an antibody |

Configuration falls back to `skill/assets/networks.json`, then supports overrides:

```bash
PHAROS_RPC_URL=https://atlantic.dplabs-internal.com
REG=0x8B378080A8e72c9370033CB3a3319E05872Bf790
PRIVATE_KEY=0x...
```

## CLI

Run through npm:

```bash
npm run cli -- status
npm run cli -- preview-address 0x000000000000000000000000000000000000bad1 --json
npm run cli -- key-for-address 0x000000000000000000000000000000000000bad1
npm run cli -- get-antibody 1 --json
```

If installed as a package, the binary is:

```bash
pharos-aegis status
pharos-aegis preview-address 0xTARGET
```

Write commands require a funded private key:

```bash
pharos-aegis publish-address 0xDRAINER \
  --severity 3 \
  --evidence ipfs://evidence.json \
  --value 4000000000000000 \
  --private-key 0x...
```

## MCP Server

The MCP server is a stdio server intended for agent runtimes.

```bash
npm run mcp
```

If installed as a package:

```bash
pharos-aegis-mcp
```

Example MCP client configuration:

```json
{
  "mcpServers": {
    "pharos-aegis": {
      "command": "node",
      "args": ["D:/pharos-future-ideas/pharos-master/mcp/server.js"],
      "env": {
        "PHAROS_RPC_URL": "https://atlantic.dplabs-internal.com",
        "REG": "0x8B378080A8e72c9370033CB3a3319E05872Bf790"
      }
    }
  }
}
```

Exposed tools:

| Tool | Purpose |
| --- | --- |
| `aegis_status` | Read registry status |
| `aegis_preview_address` | Screen an address |
| `aegis_preview_key` | Screen a bytes32 key |
| `aegis_key_for_address` | Derive an address key |
| `aegis_required_bond` | Read required bond |
| `aegis_get_antibody` | Inspect an antibody |

The MCP server is read-only by design so agents can safely use it for pre-signing checks.

## Skill Package

`skill/SKILL.md` is the entry point for another agent. It is not executable code; it is
the operating manual an agent reads before using Pharos Aegis.

```mermaid
flowchart LR
  User["User request"] --> Skill["skill/SKILL.md"]
  Skill --> Index["Capability Index"]
  Index --> Ref["skill/references/antibody.md"]
  Index --> Networks["skill/assets/networks.json"]
  Ref --> Foundry["cast / forge commands"]
  Networks --> Registry["AntibodyRegistry"]
  Foundry --> Registry
```

The Skill package includes:

| File | Role |
| --- | --- |
| `skill/SKILL.md` | Capability index, prerequisites, verdict policy |
| `skill/references/antibody.md` | Exact command templates and error handling |
| `skill/assets/networks.json` | Network config and deployed addresses |
| `skill/assets/abi/AntibodyRegistry.abi.json` | ABI for generated scripts and clients |

## Web Demo

Run locally:

```bash
cd web
npm install
npm run dev
```

Open:

```text
http://localhost:5173
http://localhost:5173/demo
```

Build for production:

```bash
cd web
npm run build
```

The deployed demo is available at:

```text
https://pharos-aegis.vercel.app
https://pharos-aegis.vercel.app/demo
```

## Contract Surface

| Function | Type | Role |
| --- | --- | --- |
| `publishAddress` / `publish` | write, payable | Mint a bonded antibody |
| `corroborate` | write, payable | Confirm an advisory antibody |
| `previewAddress` / `preview` | read | Free verdict |
| `checkAddress` / `check` | write, payable | Paid verdict and fee settlement |
| `challenge` | write, payable | Dispute a false positive |
| `resolveChallenge` | write, arbiter | Resolve challenge and slash loser |
| `keyForAddress` / `keyForSelector` / `keyForBytecode` / `keyFor` | read | Derive screening keys |
| `requiredBondFor` | read | Compute publish bond |
| `getAntibody` / `idsByKey` / `reputation` / `totalAntibodies` | read | Inspect registry state |

## Parameters

| Parameter | Default | Live demo value | Meaning |
| --- | ---: | ---: | --- |
| `K` | `3` | `1` | Corroborations required to mature an antibody |
| `checkFee` | `0.0001 ether` | `0.0001 PHRS` | Paid check fee |
| `baseBond` | `0.001 ether` | `0.001 PHRS` | LOW severity bond |
| `publisherShareBps` | `8000` | `8000` | Publisher share of matched check fee |
| `protectedMultiplier` | `1000` | `1000` | Bond multiplier for protected targets |

Enum encodings:

| Enum | Values |
| --- | --- |
| `Verdict` | `0=ALLOW`, `1=ADVISORY`, `2=BLOCK` |
| `AntibodyType` | `0=ADDRESS`, `1=CALL_PATTERN`, `2=BYTECODE`, `3=GRAPH`, `4=SEMANTIC` |
| `Severity` | `0=LOW`, `1=MEDIUM`, `2=HIGH`, `3=CRITICAL` |
| `Status` | `0=ADVISORY`, `1=MATURE`, `2=RETIRED` |

## Local End-to-End Demo

Use Anvil for a zero-cost local lifecycle:

```bash
anvil
```

In another terminal:

```bash
export RPC=http://localhost:8545
export PUB=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

forge script script/Deploy.s.sol:Deploy --rpc-url $RPC --private-key $PUB --broadcast
export REG=0xPASTE_DEPLOYED_ADDRESS

SUSPECT=0x000000000000000000000000000000000000bAD1
cast send $REG "publishAddress(address,uint8,string)" $SUSPECT 2 "ipfs://demo/evidence.json" \
  --value 0.003ether --private-key $PUB --rpc-url $RPC

cast call $REG "previewAddress(address)(uint8,uint256,uint8)" $SUSPECT --rpc-url $RPC
```

For the full publish, corroborate, check, challenge, and retire lifecycle, see
[`docs/demo.md`](docs/demo.md).

## Verification

Fresh verification commands used for this repository:

```bash
npm test
npm audit --json
npm run cli -- status --json
npm run cli -- preview-address 0x000000000000000000000000000000000000bad1 --json
cd web && npm test
cd web && npm run build
forge test
```

Expected results:

| Check | Expected |
| --- | --- |
| Root SDK tests | `3 passed` |
| npm audit | `0 vulnerabilities` |
| CLI status | Reads Pharos Atlantic registry |
| CLI preview sample | `BLOCK`, matched id `1`, `CRITICAL` |
| Web tests | `8 passed` |
| Web build | Vite production build succeeds |
| Foundry tests | `18 passed` |

## Security Notes

- Never commit `.env`, private keys, or funded wallet secrets.
- Use a dedicated testnet key for deployment and write operations.
- The current Atlantic deployment uses one address as owner, treasury, and arbiter for
  hackathon/demo simplicity.
- Production should split owner, treasury, and arbiter roles, preferably with multisig or
  a decentralized Phase 2 arbiter.
- `preview*` calls are free and safe for pre-signing gates; `check*`, `publish*`,
  `corroborate`, and `challenge` send transactions and spend native token.

## Roadmap

```mermaid
flowchart LR
  P1["Phase 1<br/>Registry + Skill + SDK + CLI + MCP"] --> P2["Phase 2<br/>Guardian Agent"]
  P2 --> X402["x402 pay-per-check wrapper"]
  P2 --> Jury["SPN multi-model jury"]
  P2 --> Detectors["Threat detectors<br/>address / bytecode / semantic"]
  P2 --> Integrations["Wallets, agents, and app hooks"]
```

Planned Phase 2 work:

- Guardian Agent that screens every action before signing.
- Off-chain detectors that publish and corroborate new threats.
- x402 pay-per-check wrapper for HTTP agent workflows.
- Decentralized multi-model jury on Pharos SPN.
- Optional wallet, DEX, and agent-framework integrations.

## License

MIT. See [`LICENSE`](LICENSE).

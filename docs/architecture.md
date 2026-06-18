# Architecture & Pharos mapping

## 1. The idea in one paragraph

An "antibody" is a signed, **bonded** threat signature with a CVE-style id
(`IMM-2026-0001`). Agents call `check` / `preview` **before acting**; a known threat
resolves instantly from the on-chain registry. Publishers stake a bond to post antibodies
and earn 80% of every check their antibody catches. Trust is gated: a lone flag only
*warns* (`ADVISORY`) — a hard `BLOCK` requires `K` independent reputable corroborations,
so a cheap actor cannot censor a legitimate target. Anyone can `challenge` a false
positive and slash it.

## 2. Components

```
                       ┌─────────────────────────────────────────┐
   AI agent  ──check──▶│            AntibodyRegistry              │
   (any SDK)           │  publish · corroborate · check · settle  │
                       │  challenge · reputation · protected-set  │
                       └───────────────┬─────────────────────────┘
                                       │ resolveChallenge (verdict)
                                       ▼
                         arbiter  ◀── Phase-2: decentralized
                         (stub)       multi-LLM jury / Pharos SPN
```

- **`AntibodyRegistry.sol`** — the entire Phase-1 trust layer in one contract: publishing
  with severity-priced bonds, corroboration → maturation at `K`, free `preview` and paid
  `check` with an 80/20 publisher/treasury split, on-chain reputation, a protected set with
  a 1000× bond multiplier, and a challenge → arbiter-resolution flow.
- **Skill package (`skill/`)** — the Pharos Skill Engine surface: `SKILL.md` (Capability
  Index), `references/antibody.md` (exact `cast`/`forge` specs), `assets/networks.json`,
  and the ABI. This is what makes the contract a *reusable Skill* any agent can call.

## 3. Immunity → Pharos mapping

The original [Immunity protocol](https://ethglobal.com/showcase/immunity-eg56a) runs on
Base with ENS, Chainlink CRE, Lighthouse and a Uniswap v4 hook. Pharos Aegis keeps the
*mechanism design* and re-homes it on Pharos-native primitives.

| Immunity (Base) | Pharos Aegis | Phase | Status |
| --- | --- | --- | --- |
| `contracts`: registry, bonds, escrow, corroboration | `AntibodyRegistry.sol` (Foundry, Atlantic 688689) | 1 | **done** |
| `check()` before acting | `preview*` (free) + `check*` (paid) | 1 | **done** |
| Per-check $0.01 USDC fee | native-token fee, 80/20 split; x402 wrapper for HTTP-402 pay-per-call | 1 / 2 | fee done; x402 wrapper = Phase 2 |
| ENS identity + reputation records | on-chain `reputation` mapping (no ENS dependency) | 1 | **done** |
| Chainlink CRE TEE + 3-LLM jury | `arbiter` address now; decentralized LLM jury / Pharos **SPN** later | 1 / 2 | stub done; jury = Phase 2 |
| `agent` template (publisher/hunter/corroborator) | **Guardian Agent** composing these skills | 2 | roadmap |
| Uniswap v4 hook | optional on-chain consumer if a v4-style DEX exists on Pharos | 2 | optional |
| Lighthouse/Filecoin evidence | `evidenceURI` (ipfs/https); hash anchored on-chain | 1 | **done** |

### Three deliberate re-architecture decisions

1. **No ENS.** Identity and reputation live directly in the contract. Simpler, cheaper, and
   removes a cross-chain CCIP-Read gateway. Sybil cost is preserved via bonds + reputation
   gating instead of a paid subname.
2. **Native-token settlement, x402-ready.** The per-check fee settles on-chain in the
   native token with an 80/20 split. A thin **x402** (HTTP 402) wrapper in Phase 2 lets a
   web agent pay-per-call over HTTP and have it settle here — Pharos's first-class payment rail.
3. **Pluggable arbiter.** Challenges resolve through an `arbiter` address today. In Phase 2
   this is replaced by a decentralized multi-LLM jury run on a Pharos **SPN** (heterogeneous
   compute for AI models), the analogue of Immunity's Chainlink CRE TEE.

## 4. Trust model (Immunity's "walls", on Pharos)

| Wall | Mechanism here |
| --- | --- |
| Entry cost | every publish posts a severity-priced **bond** |
| Corroboration | advisory → mature only at `K` distinct **reputable** confirmations |
| Anti-DoS on good targets | **protected set** applies a 1000× bond multiplier |
| Reputation | `+` on maturation, hard `−` on losing a challenge; negative reputation can't corroborate |
| Challenge & jury | bonded `challenge` → `arbiter` (Phase-2 SPN jury) → slash the loser |

## 5. Phase 2 — the Guardian Agent (roadmap)

A single agent that composes the Phase-1 skills:

- **screen** every action via `previewAddress` before signing (enforcement);
- **publish** new threats it detects off-chain (news, mempool, prompt-injection patterns);
- **corroborate** good antibodies to earn reputation and mature them;
- **challenge** false positives;
- **settle** check fees via the x402 wrapper, turning protection into revenue.

The jury/`arbiter` becomes a Pharos SPN running a diverse-model panel, and the agent ships
as a container (publisher / hunter / corroborator roles), mirroring Immunity's agent template.

## 6. Honest limitations

- The `arbiter` is centralized in Phase 1 (clearly labelled); decentralizing it is Phase-2 work.
- `GRAPH` and `SEMANTIC` detection are represented as keys; the *off-chain detectors* that
  produce those keys are out of scope for the Phase-1 skill (they live in the Phase-2 agent).
- Fees use the native token as a stand-in; wiring a canonical USDC + x402 is Phase-2.

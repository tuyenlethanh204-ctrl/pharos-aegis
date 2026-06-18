# Pharos Aegis — Threat-Intelligence Skill for AI Agents

> v0.1.0 · Pharos Atlantic Testnet (688689) & Pacific Mainnet (1672)
> Skill type: read + write (on-chain) · Toolchain: Foundry (`cast`, `forge`) + optional JS SDK/CLI/MCP

## What this skill does

`Antibody` is an on-chain **immune system for AI agents** on Pharos. Any agent can
**screen an action before signing it** (`check`) against a shared registry of bonded
threat signatures ("antibodies"), and any agent can **publish** new threats and earn a
share of every check its antibody catches.

This package bundles **two composable skills** over one `AntibodyRegistry` contract:

1. **Immunity Check** — screen a target address / calldata / pattern before acting and
   get an `ALLOW / ADVISORY / BLOCK` verdict. Free to read; a paid `check` settles the
   network fee on-chain.
2. **Publish Antibody** — mint + stake a new threat signature so the whole network is
   protected and you earn 80% of every matched check.

The repository also includes convenience agent surfaces:

- `sdk/` exports `createAegisClient` for JavaScript/TypeScript agents.
- `cli/pharos-aegis.js` exposes `pharos-aegis status`, `preview-address`,
  `preview-key`, `key-for-address`, `required-bond`, `get-antibody`, `reputation`,
  `publish-address`, `check-address`, and `corroborate`.
- `mcp/server.js` exposes read-only MCP tools: `aegis_status`, `aegis_preview_address`,
  `aegis_preview_key`, `aegis_key_for_address`, `aegis_required_bond`, and
  `aegis_get_antibody`.

> Inspired by the Immunity protocol (ETHGlobal NY 2026, MIT). This is an original,
> Pharos-native re-architecture: on-chain identity/reputation (no ENS), native-token
> settlement (x402 wrapper lives off-chain), and a pluggable arbiter that stands in for
> the Phase-2 decentralized LLM jury / SPN verifier.

---

## Prerequisites (the agent MUST satisfy these first)

1. **Foundry installed.** Check with `forge --version` and `cast --version`. If missing,
   install it before proceeding (there is no curl/JSON-RPC fallback — this skill is
   Foundry-native, like the Pharos Skill Engine).
2. **Private key configured** for any write. Pass it explicitly as `--private-key $PRIVATE_KEY`
   on every `cast send` / `forge script` command. **Foundry never auto-reads it.**
   Never hardcode or commit a key.
3. **Network selected.** Read `assets/networks.json` for the RPC URL, chain id, and the
   deployed `antibodyRegistry` address. Default network is `atlantic`.
4. **Registry address known.** Set `$REG` to the deployed `antibodyRegistry`. If empty,
   deploy first (see `references/antibody.md` → Deploy).

## Environment the reference commands assume

```bash
export PHAROS_RPC_URL="https://atlantic.dplabs-internal.com"   # Atlantic testnet
export REG="0x...";          # deployed AntibodyRegistry (see networks.json)
export PRIVATE_KEY="0x...";  # only needed for writes; never commit
```

---

## Capability Index

The agent matches a user's intent to a row, then opens the referenced section for the
exact command template, parameters, output parsing, and error handling.

| User need (how people actually ask) | Capability | Type | Reference |
| --- | --- | --- | --- |
| "Is this address safe?", "screen this contract before I interact", "should my agent touch X?" | `previewAddress` / `checkAddress` | read / paid | `references/antibody.md` → **Screen (check before acting)** |
| "Screen this calldata / bytecode / prompt", "check a non-address threat" | `preview` / `check` (bytes32 key) | read / paid | `references/antibody.md` → **Screen by key** |
| "Block the tx if it's flagged" (enforcement in agent code) | `checkAddress` + verdict gate | paid | `references/antibody.md` → **Enforce a verdict** |
| "Report a malicious address", "flag this drainer/phisher", "publish an antibody" | `publishAddress` | write | `references/antibody.md` → **Publish (address)** |
| "Publish a calldata/bytecode/semantic antibody" | `publish` (bytes32 key) | write | `references/antibody.md` → **Publish (by key)** |
| "Confirm / second / corroborate an antibody", "help mature it" | `corroborate` | write | `references/antibody.md` → **Corroborate** |
| "This antibody is wrong / a false positive — challenge it" | `challenge` | write | `references/antibody.md` → **Challenge** |
| "Resolve the dispute" (jury/arbiter only) | `resolveChallenge` | write (arbiter) | `references/antibody.md` → **Resolve a challenge** |
| "Deploy / set up the registry" | `script/Deploy.s.sol` | write | `references/antibody.md` → **Deploy** |
| "Show antibody IMM-2026-XXXX", "what's the evidence / publisher / status?" | `getAntibody` / `idsByKey` | read | `references/antibody.md` → **Inspect an antibody** |
| "What's my reputation?", "how many hits did my antibody get?" | `reputation` / `getAntibody.hits` | read | `references/antibody.md` → **Reputation & stats** |
| "How big a bond do I need?" | `requiredBondFor` | read | `references/antibody.md` → **Bond sizing** |
| "Use this from JS / Node", "give my agent an SDK call" | `createAegisClient` | read/write SDK | `README.md` → **Agent tooling** |
| "Run it from a terminal", "screen via CLI" | `pharos-aegis` | read/write CLI | `README.md` → **Agent tooling** |
| "Expose this to an MCP client" | `pharos-aegis-mcp` | read-only MCP | `README.md` → **Agent tooling** |

---

## Write-operation pre-check sequence (cannot be skipped)

Every command that sends a transaction (`publish*`, `corroborate`, `check` paid path,
`challenge`, `resolveChallenge`, deploy) MUST pass these four checks first:

1. **Private key present** — `$PRIVATE_KEY` is set and passed as `--private-key`.
2. **Recipient/registry valid** — `$REG` is a 20-byte address that has code
   (`cast code $REG --rpc-url $PHAROS_RPC_URL` returns non-empty).
3. **Network correct** — `cast chain-id --rpc-url $PHAROS_RPC_URL` matches the intended
   chain id from `networks.json` (688689 for atlantic).
4. **Balance sufficient** — `cast balance <addr> --rpc-url $PHAROS_RPC_URL` covers the
   bond/fee plus gas.

## How the agent resolves a request — step by step

1. User asks in natural language ("is 0xBad safe before I swap?").
2. Agent confirms Foundry is installed (`forge --version`).
3. Agent scans this Capability Index → matches "Screen (check before acting)".
4. Agent opens `references/antibody.md` for the exact `cast` template.
5. Agent reads `assets/networks.json` for RPC + `$REG`.
6. For a write, the agent runs the four pre-checks above.
7. Agent runs the `cast` / `forge` command.
8. Agent parses the output per the reference (decode the verdict enum, the IMM id, etc.).
9. Agent reports the result with the explorer link (`<explorer>/address/$REG`).

## Verdict & enum decoding (quick reference)

| Enum | 0 | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| `Verdict` | `ALLOW` | `ADVISORY` | `BLOCK` | — |
| `AntibodyType` | `ADDRESS` | `CALL_PATTERN` | `BYTECODE` | `GRAPH` (3), `SEMANTIC` (4) |
| `Severity` | `LOW` | `MEDIUM` | `HIGH` | `CRITICAL` |
| `Status` | `ADVISORY` | `MATURE` | `RETIRED` | — |

**Enforcement rule:** treat `BLOCK` as "do not sign"; treat `ADVISORY` as "warn /
escalate to the operator" (default deny on timeout); treat `ALLOW` as "safe to proceed".

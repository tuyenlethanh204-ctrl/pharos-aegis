# Pharos Antibody Web Demo Design

## Purpose

Build a browser demo that proves Pharos Antibody is deployed and usable on Pharos Atlantic
testnet. The demo must show real on-chain reads by default and support real wallet writes in
an advanced section. It will be optimized for hackathon judges: fast to understand, easy to
try, and visually clean.

## Chosen approach

Use a static Vite + React + TypeScript app in `web/`, with `viem` for both public RPC reads
and MetaMask wallet writes.

Reasons:

- Static output is easy to deploy to Vercel, Netlify, GitHub Pages, or any static host.
- No backend is required because the deployed contract is directly callable over JSON-RPC.
- `viem` gives typed, minimal EVM calls without adding a heavy wallet framework.
- The scope is small enough that Next.js would add unnecessary complexity.

## Scope

### In scope

- Public landing page at `/`.
- Live demo page at `/demo`.
- Public RPC reads against Pharos Atlantic.
- MetaMask wallet connect for write actions.
- Real `previewAddress`, `publishAddress`, and paid `checkAddress` flows.
- Live display of contract status (`owner`, `K`, `checkFee`, address, chain id).
- Clear explorer links for contract and submitted transactions.
- Clean, light hackathon-product visual style.

### Out of scope

- Backend API.
- User accounts.
- Indexed event history.
- Multi-network switching beyond Atlantic display.
- Contract verification on explorer.
- Production-grade multisig or custody flows.

## Deployment target

| Item | Value |
|---|---|
| Network | Pharos Atlantic Testnet |
| Chain ID | `688689` |
| RPC | `https://atlantic.dplabs-internal.com` |
| Explorer | `https://atlantic.pharosscan.xyz` |
| Contract | `0x8B378080A8e72c9370033CB3a3319E05872Bf790` |
| Demo seed mode | Use current deployed contract and set `K=1` before publishing demo antibodies |

The demo must use the deployed contract above. No mock verdicts are allowed for the main demo
flow. UI examples may explain expected states, but the visible call result must come from
Pharos Atlantic.

## Information architecture

### Home page

The home page explains the project in plain terms and guides judges to the demo.

Sections:

1. Hero: "An on-chain immune system for AI agents".
2. Live badge: "Deployed on Pharos Atlantic".
3. Problem: agents can sign malicious actions without shared threat memory.
4. Solution: agents call `previewAddress` or `checkAddress` before acting.
5. Capability cards:
   - Immunity Check.
   - Publish Antibody.
   - Corroboration.
   - Challenge Game.
6. Architecture strip: Agent -> AntibodyRegistry -> Verdict.
7. CTA: "Open Live Demo".

### Demo page

The demo page prioritizes a working on-chain proof in the first viewport.

Sections:

1. Network status card:
   - Chain id from public RPC.
   - Contract address.
   - Owner.
   - `K`.
   - `checkFee`.
2. Preview card:
   - Address input.
   - Sample address button for `0x000000000000000000000000000000000000bAD1`.
   - Read-only `previewAddress(address)` call.
   - Verdict display: `ALLOW`, `ADVISORY`, or `BLOCK`.
   - Matched antibody id and severity.
3. Advanced actions:
   - Connect MetaMask.
   - Show connected address and current wallet chain.
   - Add/switch to Pharos Atlantic if possible.
   - Publish antibody with severity selector and evidence URI.
   - Paid `checkAddress` button using `checkFee`.
4. Live evidence:
   - Last call summary.
   - Last transaction hash.
   - Explorer links.
   - Clear error messages.

## Data flow

### Read-only preview

1. User enters or selects an address.
2. App validates it with `isAddress`.
3. App calls `previewAddress(address)` through a `viem` public client pointed at Atlantic.
4. App maps the returned tuple to:
   - `verdict`: `0 = ALLOW`, `1 = ADVISORY`, `2 = BLOCK`.
   - `matchedId`: antibody id.
   - `severity`: `0 = LOW`, `1 = MEDIUM`, `2 = HIGH`, `3 = CRITICAL`.
5. UI shows the verdict card and raw call result.

### Wallet writes

1. User connects MetaMask.
2. App checks the wallet chain id.
3. If the wallet is not on `688689`, app asks MetaMask to switch/add Pharos Atlantic.
4. For `publishAddress`, app calculates the required value from severity:
   - LOW: `0.001 ether`.
   - MEDIUM: `0.002 ether`.
   - HIGH: `0.003 ether`.
   - CRITICAL: `0.004 ether`.
   This is valid for the demo because the sample address is not in the protected set.
5. App sends the transaction with `walletClient.writeContract`.
6. App waits for receipt and shows the explorer link.
7. For paid `checkAddress`, app sends `checkFee` as value and shows the transaction result.

## Contract API subset

The web app will define a minimal ABI for:

- `owner()(address)`
- `K()(uint256)`
- `checkFee()(uint256)`
- `previewAddress(address)(uint8,uint256,uint8)`
- `publishAddress(address,uint8,string)(uint256)`
- `checkAddress(address)(uint8,uint256,uint8)`

Optional if needed for nicer UX:

- `requiredBondFor(bytes32,uint8)(uint256)`
- `keyForAddress(address)(bytes32)`

## Demo seed requirement

Before final demo validation, run the existing seed script with `DEMO_MATURE=true` against the
deployed Atlantic contract:

```bash
REGISTRY=0x8B378080A8e72c9370033CB3a3319E05872Bf790 DEMO_MATURE=true \
forge script script/Seed.s.sol:Seed --rpc-url https://atlantic.dplabs-internal.com \
  --private-key $PRIVATE_KEY --broadcast
```

Expected effect:

- `K` becomes `1`.
- Demo addresses are published as real antibodies.
- `previewAddress(0x000000000000000000000000000000000000bAD1)` returns `BLOCK` on testnet.

The UI must label this as "demo mode: K=1" if `K` is read as `1`, so the judge understands
the contract is configured for a live hackathon walkthrough.

## Visual direction

Use a clean hackathon product style:

- Light background with subtle gradients and crisp cards.
- High-contrast typography.
- Teal/blue for safe network state.
- Amber for `ADVISORY`.
- Red for `BLOCK`.
- Minimal animation: page-load fade/slide and verdict state transition.
- Mobile responsive layout with stacked cards.

Avoid a dark cyberpunk interface. The goal is clarity and trust for judges, not visual noise.

## Error handling

Handle these cases explicitly:

- Invalid address.
- RPC unavailable.
- Contract call reverts or times out.
- MetaMask not installed.
- Wallet on the wrong chain.
- User rejects transaction.
- Insufficient PHRS for gas or bond/check fee.
- Transaction submitted but receipt pending.

Each error message should explain what happened and what the user can do next.

## Testing and verification

Local web checks:

- `npm install`
- `npm run build`
- `npm run lint` if linting is configured by the scaffold

Contract checks after seeding:

- `forge test`
- `cast call $REG "K()(uint256)" --rpc-url $RPC` returns `1`.
- `cast call $REG "previewAddress(address)(uint8,uint256,uint8)" 0x000000000000000000000000000000000000bAD1 --rpc-url $RPC` returns verdict `2`.

Manual browser checks:

- Home page loads.
- Demo page loads live contract metadata.
- Preview sample address returns `BLOCK`.
- Invalid address shows validation error.
- Wallet connect works with MetaMask.
- Wrong-chain state offers a switch/add network action.

## Acceptance criteria

- The repo contains a working `web/` Vite React TypeScript app.
- `/` introduces the project and links to `/demo`.
- `/demo` reads real data from Pharos Atlantic using the deployed contract.
- Sample address preview returns a real `BLOCK` after seeding.
- Advanced actions can connect MetaMask and submit real testnet transactions.
- Build succeeds without TypeScript errors.
- The README or handoff points users to the web demo commands.

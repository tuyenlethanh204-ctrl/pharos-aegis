# Pharos Antibody Web Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static Vite React web demo with a home page and a live Pharos Atlantic demo page for the deployed `AntibodyRegistry`.

**Architecture:** Create a self-contained `web/` app that uses React Router for `/` and `/demo`, `viem` for public RPC reads and MetaMask writes, and a small contract utility layer for ABI/config/verdict formatting. The demo page reads live testnet contract metadata and `previewAddress` results, while advanced actions submit real wallet transactions.

**Tech Stack:** Vite, React, TypeScript, React Router, viem, Vitest, CSS modules/global CSS, Pharos Atlantic RPC.

---

## File Structure

Create these files:

- `web/package.json` - npm scripts and dependencies.
- `web/index.html` - Vite HTML entry.
- `web/tsconfig.json` - TypeScript settings for app code.
- `web/tsconfig.node.json` - TypeScript settings for Vite config.
- `web/vite.config.ts` - Vite + React + Vitest config.
- `web/src/main.tsx` - React entry point and router mount.
- `web/src/App.tsx` - Top-level layout and route definitions.
- `web/src/styles.css` - Clean hackathon-product visual system.
- `web/src/lib/config.ts` - Pharos Atlantic and contract constants.
- `web/src/lib/abi.ts` - Minimal `AntibodyRegistry` ABI.
- `web/src/lib/verdict.ts` - Verdict/severity labels, colors, address validation helpers.
- `web/src/lib/verdict.test.ts` - Unit tests for verdict/severity/address helpers.
- `web/src/lib/pharos.ts` - Public client, wallet chain, explorer URL helpers.
- `web/src/lib/pharos.test.ts` - Unit tests for explorer URL and chain config.
- `web/src/lib/registry.ts` - Contract read/write helper functions.
- `web/src/components/Header.tsx` - Shared navigation header.
- `web/src/components/StatusPill.tsx` - Small reusable status indicator.
- `web/src/components/CopyButton.tsx` - Copy-to-clipboard helper.
- `web/src/pages/Home.tsx` - Landing page.
- `web/src/pages/Demo.tsx` - Live testnet demo page.

Modify these files:

- `README.md` - Add web demo commands.
- `HANDOFF.md` - Add web demo status and commands after implementation.

No backend files are needed.

---

### Task 1: Scaffold the Vite React App

**Files:**
- Create: `web/package.json`
- Create: `web/index.html`
- Create: `web/tsconfig.json`
- Create: `web/tsconfig.node.json`
- Create: `web/vite.config.ts`
- Create: `web/src/main.tsx`
- Create: `web/src/App.tsx`
- Create: `web/src/styles.css`

- [ ] **Step 1: Create package and Vite config**

Create `web/package.json`:

```json
{
  "name": "pharos-antibody-web",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.28.0",
    "viem": "^2.21.53"
  },
  "devDependencies": {
    "typescript": "^5.6.3",
    "vite": "^5.4.11",
    "vitest": "^2.1.4"
  }
}
```

Create `web/vite.config.ts`:

```ts
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    globals: true
  }
});
```

- [ ] **Step 2: Create TypeScript config**

Create `web/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Create `web/tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 3: Create app shell**

Create `web/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Pharos Antibody</title>
    <meta
      name="description"
      content="A live Pharos Atlantic demo for on-chain AI-agent threat intelligence."
    />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `web/src/main.tsx`:

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
```

Create `web/src/App.tsx`:

```tsx
import { Navigate, Route, Routes } from 'react-router-dom';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<main className="page-shell">Home page shell</main>} />
      <Route path="/demo" element={<main className="page-shell">Demo page shell</main>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
```

Create `web/src/styles.css`:

```css
:root {
  color: #123036;
  background: #f7fbf9;
  font-family: "Aptos", "Segoe UI", sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, rgba(21, 184, 166, 0.16), transparent 34rem),
    linear-gradient(180deg, #f7fbf9 0%, #edf7f3 100%);
}

a {
  color: inherit;
}

button,
input,
select {
  font: inherit;
}

.page-shell {
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
  padding: 28px 0 56px;
}
```

- [ ] **Step 4: Install dependencies**

Run:

```bash
cd web
npm install
```

Expected: `node_modules/` and `package-lock.json` are created; no install errors.

- [ ] **Step 5: Verify scaffold builds**

Run:

```bash
cd web
npm run build
```

Expected: TypeScript and Vite complete successfully and create `web/dist/`.

- [ ] **Step 6: Commit scaffold**

```bash
git add web/package.json web/package-lock.json web/index.html web/tsconfig.json web/tsconfig.node.json web/vite.config.ts web/src/main.tsx web/src/App.tsx web/src/styles.css
git commit -m "feat: scaffold web demo app"
```

---

### Task 2: Add Contract Config and Tested Formatting Helpers

**Files:**
- Create: `web/src/lib/config.ts`
- Create: `web/src/lib/abi.ts`
- Create: `web/src/lib/verdict.ts`
- Create: `web/src/lib/verdict.test.ts`
- Create: `web/src/lib/pharos.ts`
- Create: `web/src/lib/pharos.test.ts`

- [ ] **Step 1: Write failing verdict helper tests**

Create `web/src/lib/verdict.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  formatAddress,
  getSeverityMeta,
  getVerdictMeta,
  isValidAddressInput
} from './verdict';

describe('verdict helpers', () => {
  it('maps verdict codes to labels and tone classes', () => {
    expect(getVerdictMeta(0)).toEqual({ label: 'ALLOW', tone: 'safe', explanation: 'No antibody matched this address.' });
    expect(getVerdictMeta(1)).toEqual({ label: 'ADVISORY', tone: 'warn', explanation: 'A matching antibody exists but is not mature yet.' });
    expect(getVerdictMeta(2)).toEqual({ label: 'BLOCK', tone: 'danger', explanation: 'A mature antibody matched this address. The agent should refuse to sign.' });
  });

  it('maps severity codes to labels', () => {
    expect(getSeverityMeta(0)).toEqual({ label: 'LOW', tone: 'safe' });
    expect(getSeverityMeta(1)).toEqual({ label: 'MEDIUM', tone: 'warn' });
    expect(getSeverityMeta(2)).toEqual({ label: 'HIGH', tone: 'danger' });
    expect(getSeverityMeta(3)).toEqual({ label: 'CRITICAL', tone: 'danger' });
  });

  it('validates and shortens addresses', () => {
    const address = '0x000000000000000000000000000000000000bAD1';
    expect(isValidAddressInput(address)).toBe(true);
    expect(isValidAddressInput('0x123')).toBe(false);
    expect(formatAddress(address)).toBe('0x0000...bAD1');
  });
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run:

```bash
cd web
npm test -- verdict.test.ts
```

Expected: FAIL because `web/src/lib/verdict.ts` does not exist.

- [ ] **Step 3: Implement verdict helpers**

Create `web/src/lib/verdict.ts`:

```ts
import { isAddress } from 'viem';

export type Tone = 'safe' | 'warn' | 'danger' | 'neutral';

export type VerdictMeta = {
  label: 'ALLOW' | 'ADVISORY' | 'BLOCK' | 'UNKNOWN';
  tone: Tone;
  explanation: string;
};

export type SeverityMeta = {
  label: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'UNKNOWN';
  tone: Tone;
};

export function getVerdictMeta(code: number): VerdictMeta {
  if (code === 0) {
    return { label: 'ALLOW', tone: 'safe', explanation: 'No antibody matched this address.' };
  }
  if (code === 1) {
    return { label: 'ADVISORY', tone: 'warn', explanation: 'A matching antibody exists but is not mature yet.' };
  }
  if (code === 2) {
    return { label: 'BLOCK', tone: 'danger', explanation: 'A mature antibody matched this address. The agent should refuse to sign.' };
  }
  return { label: 'UNKNOWN', tone: 'neutral', explanation: 'The contract returned an unknown verdict code.' };
}

export function getSeverityMeta(code: number): SeverityMeta {
  if (code === 0) return { label: 'LOW', tone: 'safe' };
  if (code === 1) return { label: 'MEDIUM', tone: 'warn' };
  if (code === 2) return { label: 'HIGH', tone: 'danger' };
  if (code === 3) return { label: 'CRITICAL', tone: 'danger' };
  return { label: 'UNKNOWN', tone: 'neutral' };
}

export function isValidAddressInput(value: string): boolean {
  return isAddress(value.trim());
}

export function formatAddress(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 12) return trimmed;
  return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
}
```

- [ ] **Step 4: Write Pharos config tests**

Create `web/src/lib/pharos.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { ATLANTIC_CHAIN, contractExplorerUrl, txExplorerUrl } from './pharos';
import { ANTIBODY_REGISTRY_ADDRESS } from './config';

describe('Pharos helpers', () => {
  it('defines Pharos Atlantic chain metadata', () => {
    expect(ATLANTIC_CHAIN.id).toBe(688689);
    expect(ATLANTIC_CHAIN.nativeCurrency.symbol).toBe('PHRS');
    expect(ATLANTIC_CHAIN.rpcUrls.default.http[0]).toBe('https://atlantic.dplabs-internal.com');
  });

  it('builds explorer links', () => {
    expect(contractExplorerUrl(ANTIBODY_REGISTRY_ADDRESS)).toBe(
      `https://atlantic.pharosscan.xyz/address/${ANTIBODY_REGISTRY_ADDRESS}`
    );
    expect(txExplorerUrl('0xabc')).toBe('https://atlantic.pharosscan.xyz/tx/0xabc');
  });
});
```

- [ ] **Step 5: Run tests and verify Pharos tests fail**

Run:

```bash
cd web
npm test -- pharos.test.ts
```

Expected: FAIL because `pharos.ts` and `config.ts` do not exist.

- [ ] **Step 6: Implement config, ABI, and Pharos helpers**

Create `web/src/lib/config.ts`:

```ts
export const ANTIBODY_REGISTRY_ADDRESS = '0x8B378080A8e72c9370033CB3a3319E05872Bf790' as const;
export const PHAROS_ATLANTIC_RPC = 'https://atlantic.dplabs-internal.com';
export const PHAROS_ATLANTIC_EXPLORER = 'https://atlantic.pharosscan.xyz';
export const PHAROS_ATLANTIC_CHAIN_ID = 688689;
export const DEMO_SAMPLE_ADDRESS = '0x000000000000000000000000000000000000bAD1';
```

Create `web/src/lib/abi.ts`:

```ts
export const antibodyRegistryAbi = [
  {
    type: 'function',
    name: 'owner',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }]
  },
  {
    type: 'function',
    name: 'K',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'checkFee',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'previewAddress',
    stateMutability: 'view',
    inputs: [{ name: 'target', type: 'address' }],
    outputs: [
      { name: 'verdict', type: 'uint8' },
      { name: 'matchedId', type: 'uint256' },
      { name: 'severity', type: 'uint8' }
    ]
  },
  {
    type: 'function',
    name: 'publishAddress',
    stateMutability: 'payable',
    inputs: [
      { name: 'target', type: 'address' },
      { name: 'severity', type: 'uint8' },
      { name: 'evidenceURI', type: 'string' }
    ],
    outputs: [{ name: 'id', type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'checkAddress',
    stateMutability: 'payable',
    inputs: [{ name: 'target', type: 'address' }],
    outputs: [
      { name: 'verdict', type: 'uint8' },
      { name: 'matchedId', type: 'uint256' },
      { name: 'severity', type: 'uint8' }
    ]
  }
] as const;
```

Create `web/src/lib/pharos.ts`:

```ts
import { createPublicClient, defineChain, http } from 'viem';
import {
  PHAROS_ATLANTIC_CHAIN_ID,
  PHAROS_ATLANTIC_EXPLORER,
  PHAROS_ATLANTIC_RPC
} from './config';

export const ATLANTIC_CHAIN = defineChain({
  id: PHAROS_ATLANTIC_CHAIN_ID,
  name: 'Pharos Atlantic Testnet',
  nativeCurrency: { name: 'Pharos', symbol: 'PHRS', decimals: 18 },
  rpcUrls: {
    default: { http: [PHAROS_ATLANTIC_RPC] },
    public: { http: [PHAROS_ATLANTIC_RPC] }
  },
  blockExplorers: {
    default: { name: 'PharosScan', url: PHAROS_ATLANTIC_EXPLORER }
  },
  testnet: true
});

export const publicClient = createPublicClient({
  chain: ATLANTIC_CHAIN,
  transport: http(PHAROS_ATLANTIC_RPC)
});

export function contractExplorerUrl(address: string): string {
  return `${PHAROS_ATLANTIC_EXPLORER}/address/${address}`;
}

export function txExplorerUrl(hash: string): string {
  return `${PHAROS_ATLANTIC_EXPLORER}/tx/${hash}`;
}
```

- [ ] **Step 7: Run helper tests**

Run:

```bash
cd web
npm test
```

Expected: all helper tests pass.

- [ ] **Step 8: Commit helpers**

```bash
git add web/src/lib
git commit -m "feat: add Pharos contract helpers"
```

---

### Task 3: Add Contract Read/Write Service

**Files:**
- Create: `web/src/lib/registry.ts`
- Create: `web/src/lib/registry.test.ts`

- [ ] **Step 1: Write registry service tests**

Create `web/src/lib/registry.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { parseEther } from 'viem';
import { getBondForSeverity, readContractStatus, readPreviewAddress } from './registry';

describe('registry service', () => {
  it('calculates demo bonds by severity', () => {
    expect(getBondForSeverity(0)).toBe(parseEther('0.001'));
    expect(getBondForSeverity(1)).toBe(parseEther('0.002'));
    expect(getBondForSeverity(2)).toBe(parseEther('0.003'));
    expect(getBondForSeverity(3)).toBe(parseEther('0.004'));
  });

  it('reads contract status with a provided client', async () => {
    const client = {
      getChainId: vi.fn().mockResolvedValue(688689),
      readContract: vi
        .fn()
        .mockResolvedValueOnce('0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb')
        .mockResolvedValueOnce(1n)
        .mockResolvedValueOnce(100000000000000n)
    };

    await expect(readContractStatus(client as never)).resolves.toEqual({
      chainId: 688689,
      owner: '0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb',
      k: 1n,
      checkFee: 100000000000000n
    });
  });

  it('reads previewAddress with a provided client', async () => {
    const client = {
      readContract: vi.fn().mockResolvedValue([2, 1n, 3])
    };

    await expect(
      readPreviewAddress(client as never, '0x000000000000000000000000000000000000bAD1')
    ).resolves.toEqual({
      verdict: 2,
      matchedId: 1n,
      severity: 3
    });
  });
});
```

- [ ] **Step 2: Run tests and verify they fail**

Run:

```bash
cd web
npm test -- registry.test.ts
```

Expected: FAIL because `registry.ts` does not exist.

- [ ] **Step 3: Implement registry service**

Create `web/src/lib/registry.ts`:

```ts
import type { Address, PublicClient, WalletClient } from 'viem';
import { parseEther } from 'viem';
import { antibodyRegistryAbi } from './abi';
import { ANTIBODY_REGISTRY_ADDRESS } from './config';

export type ContractStatus = {
  chainId: number;
  owner: Address;
  k: bigint;
  checkFee: bigint;
};

export type PreviewResult = {
  verdict: number;
  matchedId: bigint;
  severity: number;
};

export function getBondForSeverity(severity: number): bigint {
  return parseEther((0.001 * (severity + 1)).toFixed(3));
}

export async function readContractStatus(client: Pick<PublicClient, 'getChainId' | 'readContract'>): Promise<ContractStatus> {
  const [chainId, owner, k, checkFee] = await Promise.all([
    client.getChainId(),
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'owner'
    }),
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'K'
    }),
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'checkFee'
    })
  ]);

  return { chainId, owner, k, checkFee };
}

export async function readPreviewAddress(
  client: Pick<PublicClient, 'readContract'>,
  target: Address
): Promise<PreviewResult> {
  const [verdict, matchedId, severity] = await client.readContract({
    address: ANTIBODY_REGISTRY_ADDRESS,
    abi: antibodyRegistryAbi,
    functionName: 'previewAddress',
    args: [target]
  });

  return {
    verdict,
    matchedId,
    severity
  };
}

export async function publishAddressAntibody(params: {
  walletClient: WalletClient;
  account: Address;
  target: Address;
  severity: number;
  evidenceURI: string;
}): Promise<`0x${string}`> {
  return params.walletClient.writeContract({
    account: params.account,
    address: ANTIBODY_REGISTRY_ADDRESS,
    abi: antibodyRegistryAbi,
    functionName: 'publishAddress',
    args: [params.target, params.severity, params.evidenceURI],
    value: getBondForSeverity(params.severity)
  });
}

export async function checkAddressPaid(params: {
  walletClient: WalletClient;
  account: Address;
  target: Address;
  checkFee: bigint;
}): Promise<`0x${string}`> {
  return params.walletClient.writeContract({
    account: params.account,
    address: ANTIBODY_REGISTRY_ADDRESS,
    abi: antibodyRegistryAbi,
    functionName: 'checkAddress',
    args: [params.target],
    value: params.checkFee
  });
}
```

- [ ] **Step 4: Run tests**

Run:

```bash
cd web
npm test
```

Expected: all tests pass.

- [ ] **Step 5: Commit registry service**

```bash
git add web/src/lib/registry.ts web/src/lib/registry.test.ts
git commit -m "feat: add registry service"
```

---

### Task 4: Build the Home Page and Shared UI

**Files:**
- Create: `web/src/components/Header.tsx`
- Create: `web/src/components/StatusPill.tsx`
- Create: `web/src/components/CopyButton.tsx`
- Create: `web/src/pages/Home.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/styles.css`

- [ ] **Step 1: Create shared components**

Create `web/src/components/Header.tsx`:

```tsx
import { Link, NavLink } from 'react-router-dom';

export function Header() {
  return (
    <header className="site-header">
      <Link to="/" className="brand">
        <span className="brand-mark">PA</span>
        <span>
          <strong>Pharos Antibody</strong>
          <small>AI-agent threat intelligence</small>
        </span>
      </Link>
      <nav className="nav-links">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/demo">Live Demo</NavLink>
      </nav>
    </header>
  );
}
```

Create `web/src/components/StatusPill.tsx`:

```tsx
import type { ReactNode } from 'react';
import type { Tone } from '../lib/verdict';

export function StatusPill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`status-pill ${tone}`}>{children}</span>;
}
```

Create `web/src/components/CopyButton.tsx`:

```tsx
import { useState } from 'react';

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button className="ghost-button small" type="button" onClick={copy}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
```

- [ ] **Step 2: Create home page**

Create `web/src/pages/Home.tsx`:

```tsx
import { Link } from 'react-router-dom';
import { CopyButton } from '../components/CopyButton';
import { StatusPill } from '../components/StatusPill';
import { ANTIBODY_REGISTRY_ADDRESS } from '../lib/config';
import { contractExplorerUrl } from '../lib/pharos';

const capabilities = [
  ['Immunity Check', 'Agents call previewAddress before signing and receive ALLOW, ADVISORY, or BLOCK.'],
  ['Publish Antibody', 'Publishers bond PHRS behind new threat signatures and earn from future checks.'],
  ['Corroboration', 'Threats mature only after enough independent confirmations; demo mode uses K=1.'],
  ['Challenge Game', 'False positives can be challenged and resolved by the arbiter address.']
];

export function Home() {
  return (
    <main className="page-shell">
      <section className="hero-grid">
        <div className="hero-copy">
          <StatusPill tone="safe">Live on Pharos Atlantic</StatusPill>
          <h1>An on-chain immune system for AI agents.</h1>
          <p>
            Pharos Antibody lets agents check a shared threat registry before they sign.
            A confirmed threat becomes a reusable vaccine for every other agent.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" to="/demo">Open Live Demo</Link>
            <a className="ghost-button" href={contractExplorerUrl(ANTIBODY_REGISTRY_ADDRESS)} target="_blank" rel="noreferrer">
              View Contract
            </a>
          </div>
        </div>
        <div className="contract-card">
          <span className="eyebrow">Deployed registry</span>
          <code>{ANTIBODY_REGISTRY_ADDRESS}</code>
          <CopyButton value={ANTIBODY_REGISTRY_ADDRESS} />
        </div>
      </section>

      <section className="section-heading">
        <span className="eyebrow">Why it matters</span>
        <h2>An attack on one agent becomes protection for all.</h2>
      </section>

      <section className="card-grid">
        {capabilities.map(([title, body]) => (
          <article className="info-card" key={title}>
            <h3>{title}</h3>
            <p>{body}</p>
          </article>
        ))}
      </section>

      <section className="flow-card">
        <div>AI Agent</div>
        <span>preview/check</span>
        <div>AntibodyRegistry</div>
        <span>verdict</span>
        <div>ALLOW · ADVISORY · BLOCK</div>
      </section>
    </main>
  );
}
```

- [ ] **Step 3: Wire routes and header**

Modify `web/src/App.tsx`:

```tsx
import { Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { Home } from './pages/Home';

function DemoShell() {
  return <main className="page-shell">Demo page coming next.</main>;
}

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/demo" element={<DemoShell />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
```

- [ ] **Step 4: Expand CSS**

Append to `web/src/styles.css`:

```css
.site-header {
  width: min(1180px, calc(100% - 32px));
  margin: 0 auto;
  padding: 18px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.brand,
.nav-links {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
}

.brand-mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  color: #ffffff;
  background: linear-gradient(135deg, #0f766e, #14b8a6);
  font-weight: 800;
}

.brand small,
.eyebrow {
  display: block;
  color: #5b7477;
  font-size: 0.82rem;
}

.nav-links a {
  padding: 10px 14px;
  border-radius: 999px;
  color: #38575c;
  text-decoration: none;
}

.nav-links a.active,
.nav-links a:hover {
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(22, 78, 99, 0.08);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(280px, 0.7fr);
  gap: 28px;
  align-items: stretch;
}

.hero-copy,
.contract-card,
.info-card,
.flow-card {
  border: 1px solid rgba(15, 118, 110, 0.12);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 24px 70px rgba(15, 76, 92, 0.1);
}

.hero-copy {
  padding: clamp(32px, 6vw, 72px);
}

.hero-copy h1 {
  margin: 22px 0;
  max-width: 760px;
  color: #0b2f35;
  font-size: clamp(2.7rem, 7vw, 6rem);
  line-height: 0.95;
  letter-spacing: -0.07em;
}

.hero-copy p {
  max-width: 720px;
  color: #45666b;
  font-size: 1.16rem;
  line-height: 1.7;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 30px;
}

.primary-button,
.ghost-button {
  border: 0;
  border-radius: 999px;
  padding: 13px 18px;
  cursor: pointer;
  font-weight: 750;
  text-decoration: none;
}

.primary-button {
  color: #ffffff;
  background: #0f766e;
  box-shadow: 0 14px 30px rgba(15, 118, 110, 0.25);
}

.ghost-button {
  color: #0f4c5c;
  background: #ffffff;
  border: 1px solid rgba(15, 118, 110, 0.14);
}

.ghost-button.small {
  padding: 8px 12px;
  font-size: 0.85rem;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  border-radius: 999px;
  padding: 7px 11px;
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.status-pill.safe { color: #0f766e; background: #dff7ef; }
.status-pill.warn { color: #a16207; background: #fef3c7; }
.status-pill.danger { color: #b91c1c; background: #fee2e2; }
.status-pill.neutral { color: #425b61; background: #eef4f3; }

.contract-card {
  padding: 26px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
}

.contract-card code {
  overflow-wrap: anywhere;
  color: #0b2f35;
  font-size: 1rem;
}

.section-heading {
  margin: 52px 0 20px;
}

.section-heading h2 {
  margin: 8px 0 0;
  max-width: 680px;
  font-size: clamp(2rem, 4vw, 3.6rem);
  line-height: 1;
  letter-spacing: -0.04em;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.info-card {
  padding: 24px;
}

.info-card h3 {
  margin: 0 0 10px;
}

.info-card p {
  margin: 0;
  color: #587276;
  line-height: 1.55;
}

.flow-card {
  margin-top: 18px;
  padding: 22px;
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  gap: 12px;
  align-items: center;
  text-align: center;
  color: #315158;
  font-weight: 750;
}

.flow-card div {
  padding: 18px;
  border-radius: 18px;
  background: #f2fbf7;
}

.flow-card span {
  color: #6b8589;
  font-size: 0.9rem;
}

@media (max-width: 900px) {
  .hero-grid,
  .card-grid,
  .flow-card {
    grid-template-columns: 1fr;
  }

  .flow-card span {
    transform: rotate(90deg);
  }
}

@media (max-width: 640px) {
  .site-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .nav-links {
    width: 100%;
  }
}
```

- [ ] **Step 5: Build and commit home page**

Run:

```bash
cd web
npm run build
```

Expected: build succeeds.

Commit:

```bash
git add web/src/App.tsx web/src/components web/src/pages/Home.tsx web/src/styles.css
git commit -m "feat: add web landing page"
```

---

### Task 5: Build the Live Demo Page

**Files:**
- Create: `web/src/pages/Demo.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/styles.css`

- [ ] **Step 1: Create demo page**

Create `web/src/pages/Demo.tsx`:

```tsx
import { useEffect, useMemo, useState } from 'react';
import type { Address } from 'viem';
import { createWalletClient, custom, formatEther } from 'viem';
import { CopyButton } from '../components/CopyButton';
import { StatusPill } from '../components/StatusPill';
import { ANTIBODY_REGISTRY_ADDRESS, DEMO_SAMPLE_ADDRESS, PHAROS_ATLANTIC_CHAIN_ID } from '../lib/config';
import { ATLANTIC_CHAIN, contractExplorerUrl, publicClient, txExplorerUrl } from '../lib/pharos';
import {
  checkAddressPaid,
  publishAddressAntibody,
  readContractStatus,
  readPreviewAddress,
  type ContractStatus,
  type PreviewResult
} from '../lib/registry';
import { formatAddress, getSeverityMeta, getVerdictMeta, isValidAddressInput } from '../lib/verdict';

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}

export function Demo() {
  const [status, setStatus] = useState<ContractStatus | null>(null);
  const [statusError, setStatusError] = useState('');
  const [target, setTarget] = useState(DEMO_SAMPLE_ADDRESS);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [account, setAccount] = useState<Address | null>(null);
  const [walletChain, setWalletChain] = useState<number | null>(null);
  const [severity, setSeverity] = useState(3);
  const [evidenceURI, setEvidenceURI] = useState('ipfs://demo/web-demo-evidence.json');
  const [lastTx, setLastTx] = useState<`0x${string}` | ''>('');
  const [actionError, setActionError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const verdictMeta = preview ? getVerdictMeta(preview.verdict) : null;
  const severityMeta = preview ? getSeverityMeta(preview.severity) : null;
  const canWrite = Boolean(account && walletChain === PHAROS_ATLANTIC_CHAIN_ID);
  const demoMode = status?.k === 1n;

  useEffect(() => {
    refreshStatus();
  }, []);

  async function refreshStatus() {
    setStatusError('');
    try {
      setStatus(await readContractStatus(publicClient));
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'Could not load contract status.');
    }
  }

  async function previewAddress() {
    setPreviewError('');
    setPreview(null);
    if (!isValidAddressInput(target)) {
      setPreviewError('Enter a valid EVM address.');
      return;
    }
    setIsPreviewing(true);
    try {
      setPreview(await readPreviewAddress(publicClient, target as Address));
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : 'Preview call failed.');
    } finally {
      setIsPreviewing(false);
    }
  }

  async function connectWallet() {
    setActionError('');
    if (!window.ethereum) {
      setActionError('MetaMask is not installed. Install it to submit write transactions.');
      return;
    }
    const accounts = (await window.ethereum.request({ method: 'eth_requestAccounts' })) as Address[];
    setAccount(accounts[0]);
    const chainIdHex = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
    setWalletChain(Number.parseInt(chainIdHex, 16));
  }

  async function switchToAtlantic() {
    setActionError('');
    if (!window.ethereum) {
      setActionError('MetaMask is not installed.');
      return;
    }
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${PHAROS_ATLANTIC_CHAIN_ID.toString(16)}` }]
      });
    } catch {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: `0x${PHAROS_ATLANTIC_CHAIN_ID.toString(16)}`,
          chainName: ATLANTIC_CHAIN.name,
          nativeCurrency: ATLANTIC_CHAIN.nativeCurrency,
          rpcUrls: ATLANTIC_CHAIN.rpcUrls.default.http,
          blockExplorerUrls: [ATLANTIC_CHAIN.blockExplorers.default.url]
        }]
      });
    }
    const chainIdHex = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
    setWalletChain(Number.parseInt(chainIdHex, 16));
  }

  const walletClient = useMemo(() => {
    if (!window.ethereum) return null;
    return createWalletClient({
      chain: ATLANTIC_CHAIN,
      transport: custom(window.ethereum)
    });
  }, [account]);

  async function submitPublish() {
    if (!walletClient || !account) {
      setActionError('Connect MetaMask first.');
      return;
    }
    if (!canWrite) {
      setActionError('Switch MetaMask to Pharos Atlantic before sending.');
      return;
    }
    if (!isValidAddressInput(target)) {
      setActionError('Enter a valid address to publish.');
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const hash = await publishAddressAntibody({
        walletClient,
        account,
        target: target as Address,
        severity,
        evidenceURI
      });
      setLastTx(hash);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Publish transaction failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function submitPaidCheck() {
    if (!walletClient || !account || !status) {
      setActionError('Connect MetaMask and wait for contract status first.');
      return;
    }
    if (!canWrite) {
      setActionError('Switch MetaMask to Pharos Atlantic before sending.');
      return;
    }
    if (!isValidAddressInput(target)) {
      setActionError('Enter a valid address to check.');
      return;
    }
    setIsSubmitting(true);
    setActionError('');
    try {
      const hash = await checkAddressPaid({
        walletClient,
        account,
        target: target as Address,
        checkFee: status.checkFee
      });
      setLastTx(hash);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Paid check transaction failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-shell demo-page">
      <section className="section-heading">
        <span className="eyebrow">Live testnet proof</span>
        <h1>Check an address against the deployed Pharos Antibody registry.</h1>
        <p>All verdicts on this page come from Pharos Atlantic, not mocked UI state.</p>
      </section>

      <section className="demo-grid">
        <article className="info-card wide">
          <div className="card-title-row">
            <h2>Network status</h2>
            <button className="ghost-button small" type="button" onClick={refreshStatus}>Refresh</button>
          </div>
          {status ? (
            <dl className="status-list">
              <div><dt>Chain</dt><dd>{status.chainId}</dd></div>
              <div><dt>Contract</dt><dd><a href={contractExplorerUrl(ANTIBODY_REGISTRY_ADDRESS)} target="_blank" rel="noreferrer">{formatAddress(ANTIBODY_REGISTRY_ADDRESS)}</a> <CopyButton value={ANTIBODY_REGISTRY_ADDRESS} /></dd></div>
              <div><dt>Owner</dt><dd>{formatAddress(status.owner)}</dd></div>
              <div><dt>K</dt><dd>{status.k.toString()} {demoMode && <StatusPill tone="warn">demo mode</StatusPill>}</dd></div>
              <div><dt>Check fee</dt><dd>{formatEther(status.checkFee)} PHRS</dd></div>
            </dl>
          ) : (
            <p>{statusError || 'Loading live contract metadata...'}</p>
          )}
        </article>

        <article className="info-card wide">
          <h2>Preview address</h2>
          <p>Run the same read-only gate an AI agent would call before signing.</p>
          <div className="input-row">
            <input value={target} onChange={(event) => setTarget(event.target.value)} aria-label="Target address" />
            <button className="ghost-button" type="button" onClick={() => setTarget(DEMO_SAMPLE_ADDRESS)}>Use sample</button>
            <button className="primary-button" type="button" onClick={previewAddress} disabled={isPreviewing}>
              {isPreviewing ? 'Checking...' : 'Preview'}
            </button>
          </div>
          {previewError && <p className="error-text">{previewError}</p>}
          {preview && verdictMeta && severityMeta && (
            <div className={`verdict-card ${verdictMeta.tone}`}>
              <StatusPill tone={verdictMeta.tone}>{verdictMeta.label}</StatusPill>
              <h3>{verdictMeta.explanation}</h3>
              <p>Matched antibody #{preview.matchedId.toString()} · Severity {severityMeta.label}</p>
            </div>
          )}
        </article>

        <article className="info-card wide">
          <h2>Advanced actions</h2>
          <p>Connect MetaMask to publish antibodies or run a paid check on Atlantic testnet.</p>
          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={connectWallet}>
              {account ? `Connected ${formatAddress(account)}` : 'Connect MetaMask'}
            </button>
            {walletChain !== null && walletChain !== PHAROS_ATLANTIC_CHAIN_ID && (
              <button className="ghost-button" type="button" onClick={switchToAtlantic}>Switch to Atlantic</button>
            )}
          </div>
          <div className="form-grid">
            <label>
              Severity
              <select value={severity} onChange={(event) => setSeverity(Number(event.target.value))}>
                <option value={0}>LOW · 0.001 PHRS</option>
                <option value={1}>MEDIUM · 0.002 PHRS</option>
                <option value={2}>HIGH · 0.003 PHRS</option>
                <option value={3}>CRITICAL · 0.004 PHRS</option>
              </select>
            </label>
            <label>
              Evidence URI
              <input value={evidenceURI} onChange={(event) => setEvidenceURI(event.target.value)} />
            </label>
          </div>
          <div className="hero-actions">
            <button className="ghost-button" type="button" onClick={submitPublish} disabled={isSubmitting}>Publish antibody</button>
            <button className="ghost-button" type="button" onClick={submitPaidCheck} disabled={isSubmitting}>Paid check</button>
          </div>
          {actionError && <p className="error-text">{actionError}</p>}
          {lastTx && (
            <p className="success-text">
              Last transaction: <a href={txExplorerUrl(lastTx)} target="_blank" rel="noreferrer">{formatAddress(lastTx)}</a>
            </p>
          )}
        </article>
      </section>
    </main>
  );
}
```

- [ ] **Step 2: Wire the demo route**

Modify `web/src/App.tsx`:

```tsx
import { Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { Home } from './pages/Home';
import { Demo } from './pages/Demo';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/demo" element={<Demo />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
```

- [ ] **Step 3: Add demo CSS**

Append to `web/src/styles.css`:

```css
.demo-page .section-heading p {
  max-width: 760px;
  color: #587276;
  font-size: 1.1rem;
}

.demo-grid {
  display: grid;
  gap: 18px;
}

.info-card.wide {
  padding: 26px;
}

.card-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.status-list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}

.status-list div {
  padding: 14px;
  border-radius: 16px;
  background: #f3faf7;
}

.status-list dt {
  color: #6b8589;
  font-size: 0.78rem;
}

.status-list dd {
  margin: 6px 0 0;
  overflow-wrap: anywhere;
  font-weight: 800;
}

.input-row {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 10px;
}

input,
select {
  width: 100%;
  border: 1px solid rgba(15, 118, 110, 0.16);
  border-radius: 16px;
  padding: 13px 14px;
  color: #123036;
  background: #ffffff;
}

.verdict-card {
  margin-top: 16px;
  padding: 20px;
  border-radius: 22px;
  border: 1px solid rgba(15, 118, 110, 0.12);
}

.verdict-card.safe { background: #ecfdf5; }
.verdict-card.warn { background: #fffbeb; }
.verdict-card.danger { background: #fef2f2; }

.form-grid {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 12px;
  margin-top: 18px;
}

label {
  display: grid;
  gap: 7px;
  color: #4f6b70;
  font-weight: 700;
}

.error-text {
  color: #b91c1c;
  font-weight: 700;
}

.success-text {
  color: #0f766e;
  font-weight: 700;
}

@media (max-width: 900px) {
  .status-list,
  .input-row,
  .form-grid {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 4: Build and commit demo page**

Run:

```bash
cd web
npm run build
```

Expected: build succeeds.

Commit:

```bash
git add web/src/App.tsx web/src/pages/Demo.tsx web/src/styles.css
git commit -m "feat: add live testnet demo page"
```

---

### Task 6: Seed the Testnet Demo Contract

**Files:**
- No source file changes required.

- [ ] **Step 1: Confirm deployer balance**

Run:

```bash
cast balance 0x24198b5De2B69Fd737c05813346e3bB0B80EEbfb --rpc-url https://atlantic.dplabs-internal.com --ether
```

Expected: balance is greater than `0.02`.

- [ ] **Step 2: Seed the deployed contract**

Run from repo root:

```bash
REGISTRY=0x8B378080A8e72c9370033CB3a3319E05872Bf790 DEMO_MATURE=true \
forge script script/Seed.s.sol:Seed --rpc-url https://atlantic.dplabs-internal.com \
  --private-key $PRIVATE_KEY --broadcast
```

On Windows PowerShell, use:

```powershell
$env:REGISTRY="0x8B378080A8e72c9370033CB3a3319E05872Bf790"
$env:DEMO_MATURE="true"
forge script script/Seed.s.sol:Seed --rpc-url https://atlantic.dplabs-internal.com --private-key $env:PRIVATE_KEY --broadcast
```

Expected: script logs `Seeded antibodies: 1 2 3` or the next available ids if antibodies already exist.

- [ ] **Step 3: Verify K and BLOCK verdict**

Run:

```bash
cast call 0x8B378080A8e72c9370033CB3a3319E05872Bf790 "K()(uint256)" --rpc-url https://atlantic.dplabs-internal.com
cast call 0x8B378080A8e72c9370033CB3a3319E05872Bf790 "previewAddress(address)(uint8,uint256,uint8)" 0x000000000000000000000000000000000000bAD1 --rpc-url https://atlantic.dplabs-internal.com
```

Expected:

```text
1
2
<matched antibody id>
3
```

- [ ] **Step 4: Record seed result in handoff**

Modify `HANDOFF.md` by adding this under "Current deployment":

```markdown
## Web demo seed status

The Atlantic deployment is configured for live hackathon demo mode:

- `K=1`
- Sample BLOCK address: `0x000000000000000000000000000000000000bAD1`
- `previewAddress(sample)` returns verdict `2` (`BLOCK`) on Pharos Atlantic.
```

- [ ] **Step 5: Commit handoff update**

```bash
git add HANDOFF.md
git commit -m "docs: record web demo seed status"
```

---

### Task 7: Add Documentation and Final Verification

**Files:**
- Modify: `README.md`
- Modify: `HANDOFF.md`

- [ ] **Step 1: Add README web demo commands**

Add this section to `README.md` after the Quick start block:

```markdown
## Web demo

The repository includes a static browser demo in `web/`.

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173`:

- `/` introduces the project.
- `/demo` reads the deployed Pharos Atlantic contract at `0x8B378080A8e72c9370033CB3a3319E05872Bf790`.
- The sample address `0x000000000000000000000000000000000000bAD1` returns a real on-chain `BLOCK` after demo seeding.

Build for deployment:

```bash
cd web
npm run build
```
```

- [ ] **Step 2: Add handoff web commands**

Add this section to `HANDOFF.md` before "Recommended next steps":

```markdown
## Web demo

The web demo lives in `web/`.

```bash
cd web
npm install
npm run dev
```

Use `/demo` to load live contract metadata and run `previewAddress` against Pharos Atlantic.
Use `npm run build` before deploying the static site to Vercel, Netlify, or GitHub Pages.
```

- [ ] **Step 3: Run full verification**

Run:

```bash
forge test
cd web
npm test
npm run build
```

Expected:

- Foundry: `18 passed; 0 failed; 0 skipped`.
- Vitest: all web unit tests pass.
- Vite: production build succeeds.

- [ ] **Step 4: Verify live chain demo state**

Run:

```bash
cast call 0x8B378080A8e72c9370033CB3a3319E05872Bf790 "K()(uint256)" --rpc-url https://atlantic.dplabs-internal.com
cast call 0x8B378080A8e72c9370033CB3a3319E05872Bf790 "previewAddress(address)(uint8,uint256,uint8)" 0x000000000000000000000000000000000000bAD1 --rpc-url https://atlantic.dplabs-internal.com
```

Expected:

- `K` is `1`.
- Preview verdict is `2`.

- [ ] **Step 5: Commit docs and final app state**

```bash
git add README.md HANDOFF.md web
git commit -m "docs: add web demo usage"
```

---

## Self-Review Notes

- Spec coverage: the plan covers the Vite app, `/` home page, `/demo` live testnet page, public RPC reads, MetaMask writes, demo seeding, error handling, and documentation updates.
- Scope: this is one self-contained web app plus one seed operation; no backend or indexer is included.
- Type consistency: helper names are stable across tasks: `readContractStatus`, `readPreviewAddress`, `publishAddressAntibody`, `checkAddressPaid`, `getVerdictMeta`, `getSeverityMeta`.
- No mock verdicts: tests use mocked clients only for unit tests; the visible demo flow reads Pharos Atlantic.

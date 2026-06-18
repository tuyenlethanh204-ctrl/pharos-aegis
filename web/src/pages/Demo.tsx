import { useEffect, useMemo, useState } from 'react';
import type { Address } from 'viem';
import { createWalletClient, custom, formatEther } from 'viem';
import { CopyButton } from '../components/CopyButton';
import { StatusPill } from '../components/StatusPill';
import {
  ANTIBODY_REGISTRY_ADDRESS,
  DEMO_SAMPLE_ADDRESS,
  PHAROS_ATLANTIC_CHAIN_ID
} from '../lib/config';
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
    void refreshStatus();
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
    if (isPreviewing) return;
    setPreviewError('');
    setPreview(null);
    if (!isValidAddressInput(target)) {
      setPreviewError('Enter a valid EVM address.');
      return;
    }
    setIsPreviewing(true);
    try {
      setPreview(await readPreviewAddress(publicClient, target.toLowerCase() as Address));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Preview call failed.';
      setPreviewError(
        /too fast|rate|limit/i.test(message)
          ? 'Pharos public RPC is rate-limiting requests. Wait 2 seconds, then click Preview again.'
          : message
      );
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
        params: [
          {
            chainId: `0x${PHAROS_ATLANTIC_CHAIN_ID.toString(16)}`,
            chainName: ATLANTIC_CHAIN.name,
            nativeCurrency: ATLANTIC_CHAIN.nativeCurrency,
            rpcUrls: ATLANTIC_CHAIN.rpcUrls.default.http,
            blockExplorerUrls: [ATLANTIC_CHAIN.blockExplorers.default.url]
          }
        ]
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
        target: target.toLowerCase() as Address,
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
        target: target.toLowerCase() as Address,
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
        <h1>Check an address against the deployed Pharos Aegis registry.</h1>
        <p>All Pharos Aegis verdicts on this page come from Pharos Atlantic, not mocked UI state.</p>
      </section>

      <section className="demo-grid">
        <article className="info-card wide">
          <div className="card-title-row">
            <h2>Network status</h2>
            <button className="ghost-button small" type="button" onClick={refreshStatus}>
              Refresh
            </button>
          </div>
          {status ? (
            <dl className="status-list">
              <div>
                <dt>Chain</dt>
                <dd>{status.chainId}</dd>
              </div>
              <div>
                <dt>Contract</dt>
                <dd>
                  <a href={contractExplorerUrl(ANTIBODY_REGISTRY_ADDRESS)} target="_blank" rel="noreferrer">
                    {formatAddress(ANTIBODY_REGISTRY_ADDRESS)}
                  </a>{' '}
                  <CopyButton value={ANTIBODY_REGISTRY_ADDRESS} />
                </dd>
              </div>
              <div>
                <dt>Owner</dt>
                <dd>{formatAddress(status.owner)}</dd>
              </div>
              <div>
                <dt>K</dt>
                <dd>
                  {status.k.toString()} {demoMode && <StatusPill tone="warn">demo mode</StatusPill>}
                </dd>
              </div>
              <div>
                <dt>Check fee</dt>
                <dd>{formatEther(status.checkFee)} PHRS</dd>
              </div>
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
            <button
              className="ghost-button"
              type="button"
              onClick={() => {
                setTarget(DEMO_SAMPLE_ADDRESS);
                setPreview(null);
                setPreviewError('');
              }}
            >
              Use sample
            </button>
            <button className="primary-button" type="button" onClick={previewAddress} disabled={isPreviewing}>
              {isPreviewing ? 'Checking...' : 'Preview'}
            </button>
          </div>
          {previewError && <p className="error-text">{previewError}</p>}
          {preview && verdictMeta && severityMeta && (
            <div className={`verdict-card ${verdictMeta.tone}`}>
              <StatusPill tone={verdictMeta.tone}>{verdictMeta.label}</StatusPill>
              <h3>{verdictMeta.explanation}</h3>
              <p>
                Matched antibody #{preview.matchedId.toString()} · Severity {severityMeta.label}
              </p>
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
              <button className="ghost-button" type="button" onClick={switchToAtlantic}>
                Switch to Atlantic
              </button>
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
            <button className="ghost-button" type="button" onClick={submitPublish} disabled={isSubmitting}>
              Publish antibody
            </button>
            <button className="ghost-button" type="button" onClick={submitPaidCheck} disabled={isSubmitting}>
              Paid check
            </button>
          </div>
          {actionError && <p className="error-text">{actionError}</p>}
          {lastTx && (
            <p className="success-text">
              Last transaction:{' '}
              <a href={txExplorerUrl(lastTx)} target="_blank" rel="noreferrer">
                {formatAddress(lastTx)}
              </a>
            </p>
          )}
        </article>
      </section>
    </main>
  );
}

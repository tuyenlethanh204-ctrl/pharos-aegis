import { Link } from 'react-router-dom';
import { CopyButton } from '../components/CopyButton';
import { StatusPill } from '../components/StatusPill';
import { ANTIBODY_REGISTRY_ADDRESS } from '../lib/config';
import { contractExplorerUrl } from '../lib/pharos';

const capabilities = [
  ['Immunity Check', 'Call previewAddress before an agent signs. Return ALLOW, ADVISORY, or BLOCK from testnet state.'],
  ['Publish Antibody', 'Stake PHRS behind a threat signature so other agents inherit the protection.'],
  ['Corroboration', 'Threats mature through confirmation. The live demo uses K=1 for a clear hackathon walkthrough.'],
  ['Challenge Game', 'Dispute false positives and resolve them through the configured arbiter path.']
] as const;

const stats = [
  ['688689', 'Atlantic chain id'],
  ['0.0001', 'PHRS check fee'],
  ['BLOCK', 'Sample verdict'],
  ['Live', 'On-chain registry']
] as const;

export function Home() {
  return (
    <main className="page-shell">
      <section className="hero-grid">
        <div className="hero-copy">
          <StatusPill tone="safe">Live on Pharos Atlantic</StatusPill>
          <h1>
            Ship safer <em>AI agents</em> on Pharos.
          </h1>
          <p>
            Pharos Aegis is a deployed threat-intelligence layer for agents. Check an action
            before signing, publish new antibodies, and turn one attack into shared protection.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" to="/demo">
              Open live demo
            </Link>
            <a
              className="ghost-button"
              href={contractExplorerUrl(ANTIBODY_REGISTRY_ADDRESS)}
              target="_blank"
              rel="noreferrer"
            >
              View contract
            </a>
          </div>
        </div>
        <div className="contract-card">
          <span className="eyebrow">Deployed registry</span>
          <code>{ANTIBODY_REGISTRY_ADDRESS}</code>
          <CopyButton value={ANTIBODY_REGISTRY_ADDRESS} />
        </div>
      </section>

      <section className="stats-grid section-heading">
        {stats.map(([value, label]) => (
          <article className="stat-card" key={label}>
            <strong>{value}</strong>
            <p>{label}</p>
          </article>
        ))}
      </section>

      <section className="section-heading">
        <span className="eyebrow">Aegis network workflow</span>
        <h2>
          Every detected threat becomes a <em>shared shield</em> for all.
        </h2>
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
        <div>AI agent</div>
        <span>preview/check</span>
        <div>AntibodyRegistry</div>
        <span>verdict</span>
        <div>ALLOW · ADVISORY · BLOCK</div>
      </section>
    </main>
  );
}

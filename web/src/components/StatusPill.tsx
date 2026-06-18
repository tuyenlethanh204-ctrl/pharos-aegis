import type { ReactNode } from 'react';
import type { Tone } from '../lib/verdict';

export function StatusPill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`status-pill ${tone}`}>{children}</span>;
}

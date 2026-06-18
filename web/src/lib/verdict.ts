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
    return {
      label: 'ADVISORY',
      tone: 'warn',
      explanation: 'A matching antibody exists but is not mature yet.'
    };
  }
  if (code === 2) {
    return {
      label: 'BLOCK',
      tone: 'danger',
      explanation: 'A mature antibody matched this address. The agent should refuse to sign.'
    };
  }
  return {
    label: 'UNKNOWN',
    tone: 'neutral',
    explanation: 'The contract returned an unknown verdict code.'
  };
}

export function getSeverityMeta(code: number): SeverityMeta {
  if (code === 0) return { label: 'LOW', tone: 'safe' };
  if (code === 1) return { label: 'MEDIUM', tone: 'warn' };
  if (code === 2) return { label: 'HIGH', tone: 'danger' };
  if (code === 3) return { label: 'CRITICAL', tone: 'danger' };
  return { label: 'UNKNOWN', tone: 'neutral' };
}

export function isValidAddressInput(value: string): boolean {
  return isAddress(value.trim(), { strict: false });
}

export function formatAddress(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 12) return trimmed;
  return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
}

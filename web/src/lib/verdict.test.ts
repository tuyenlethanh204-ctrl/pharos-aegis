import { describe, expect, it } from 'vitest';
import {
  formatAddress,
  getSeverityMeta,
  getVerdictMeta,
  isValidAddressInput
} from './verdict';

describe('verdict helpers', () => {
  it('maps verdict codes to labels and tone classes', () => {
    expect(getVerdictMeta(0)).toEqual({
      label: 'ALLOW',
      tone: 'safe',
      explanation: 'No antibody matched this address.'
    });
    expect(getVerdictMeta(1)).toEqual({
      label: 'ADVISORY',
      tone: 'warn',
      explanation: 'A matching antibody exists but is not mature yet.'
    });
    expect(getVerdictMeta(2)).toEqual({
      label: 'BLOCK',
      tone: 'danger',
      explanation: 'A mature antibody matched this address. The agent should refuse to sign.'
    });
  });

  it('maps severity codes to labels', () => {
    expect(getSeverityMeta(0)).toEqual({ label: 'LOW', tone: 'safe' });
    expect(getSeverityMeta(1)).toEqual({ label: 'MEDIUM', tone: 'warn' });
    expect(getSeverityMeta(2)).toEqual({ label: 'HIGH', tone: 'danger' });
    expect(getSeverityMeta(3)).toEqual({ label: 'CRITICAL', tone: 'danger' });
  });

  it('validates and shortens addresses', () => {
    const address = '0x000000000000000000000000000000000000bad1';
    expect(isValidAddressInput(address)).toBe(true);
    expect(isValidAddressInput('0x123')).toBe(false);
    expect(formatAddress(address)).toBe('0x0000...bad1');
  });
});

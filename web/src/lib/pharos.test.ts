import { describe, expect, it } from 'vitest';
import { ANTIBODY_REGISTRY_ADDRESS } from './config';
import { ATLANTIC_CHAIN, contractExplorerUrl, txExplorerUrl } from './pharos';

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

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
      readPreviewAddress(client as never, '0x000000000000000000000000000000000000bad1')
    ).resolves.toEqual({
      verdict: 2,
      matchedId: 1n,
      severity: 3
    });
  });
});

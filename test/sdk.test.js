import test from 'node:test';
import assert from 'node:assert/strict';
import { formatEther } from 'viem';
import { formatAntibody, parsePreviewResult, resolveConfig } from '../sdk/index.js';

test('parsePreviewResult labels and enforcement flags', () => {
  const result = parsePreviewResult([2, 7n, 3]);
  assert.equal(result.verdictLabel, 'BLOCK');
  assert.equal(result.matchedId, '7');
  assert.equal(result.severityLabel, 'CRITICAL');
  assert.equal(result.shouldBlock, true);
  assert.equal(result.shouldEscalate, false);
});

test('formatAntibody converts bigint fields to JSON-safe strings', () => {
  const result = formatAntibody({
    id: 1n,
    key: `0x${'11'.repeat(32)}`,
    abType: 0,
    severity: 2,
    status: 1,
    publisher: `0x${'22'.repeat(20)}`,
    bond: 1000000000000000n,
    immId: 'IMM-2026-0001',
    evidenceURI: 'ipfs://evidence',
    createdAt: 1780000000n,
    corroborations: 3,
    hits: 5n
  });

  assert.equal(result.id, '1');
  assert.equal(result.abTypeLabel, 'ADDRESS');
  assert.equal(result.statusLabel, 'MATURE');
  assert.equal(result.bondEther, formatEther(1000000000000000n));
  assert.equal(result.hits, '5');
});

test('resolveConfig reads the bundled Atlantic registry by default', () => {
  const config = resolveConfig({ network: 'atlantic' });
  assert.equal(config.network.chainId, 688689);
  assert.equal(config.registryAddress, '0x8B378080A8e72c9370033CB3a3319E05872Bf790');
});

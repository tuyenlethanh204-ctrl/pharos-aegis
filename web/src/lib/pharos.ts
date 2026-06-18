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

function browserRpcUrl(): string {
  if (typeof window !== 'undefined' && window.location.hostname === '127.0.0.1') {
    return '/rpc';
  }
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return '/rpc';
  }
  return PHAROS_ATLANTIC_RPC;
}

export const publicClient = createPublicClient({
  chain: ATLANTIC_CHAIN,
  transport: http(browserRpcUrl())
});

export function contractExplorerUrl(address: string): string {
  return `${PHAROS_ATLANTIC_EXPLORER}/address/${address}`;
}

export function txExplorerUrl(hash: string): string {
  return `${PHAROS_ATLANTIC_EXPLORER}/tx/${hash}`;
}

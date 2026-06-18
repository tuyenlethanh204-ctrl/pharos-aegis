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

function isRateLimitError(error: unknown): boolean {
  return error instanceof Error && /too fast|rate|limit/i.test(error.message);
}

async function retryOnceOnRateLimit<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isRateLimitError(error)) throw error;
    await new Promise((resolve) => window.setTimeout(resolve, 1600));
    return operation();
  }
}

export async function readContractStatus(
  client: Pick<PublicClient, 'getChainId' | 'readContract'>
): Promise<ContractStatus> {
  const chainId = await retryOnceOnRateLimit(() => client.getChainId());
  const owner = await retryOnceOnRateLimit(() =>
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'owner'
    })
  );
  const k = await retryOnceOnRateLimit(() =>
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'K'
    })
  );
  const checkFee = await retryOnceOnRateLimit(() =>
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'checkFee'
    })
  );

  return { chainId, owner, k, checkFee };
}

export async function readPreviewAddress(
  client: Pick<PublicClient, 'readContract'>,
  target: Address
): Promise<PreviewResult> {
  const [verdict, matchedId, severity] = await retryOnceOnRateLimit(() =>
    client.readContract({
      address: ANTIBODY_REGISTRY_ADDRESS,
      abi: antibodyRegistryAbi,
      functionName: 'previewAddress',
      args: [target]
    })
  );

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
    chain: null,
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
    chain: null,
    address: ANTIBODY_REGISTRY_ADDRESS,
    abi: antibodyRegistryAbi,
    functionName: 'checkAddress',
    args: [params.target],
    value: params.checkFee
  });
}

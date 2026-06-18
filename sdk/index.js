import { readFileSync } from 'node:fs';
import { createPublicClient, createWalletClient, defineChain, formatEther, getAddress, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { antibodyRegistryAbi } from './abi.js';

export { antibodyRegistryAbi };

export const Verdict = Object.freeze({ ALLOW: 0, ADVISORY: 1, BLOCK: 2 });
export const Severity = Object.freeze({ LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 });
export const Status = Object.freeze({ ADVISORY: 0, MATURE: 1, RETIRED: 2 });
export const AntibodyType = Object.freeze({
  ADDRESS: 0,
  CALL_PATTERN: 1,
  BYTECODE: 2,
  GRAPH: 3,
  SEMANTIC: 4
});

export const verdictLabels = ['ALLOW', 'ADVISORY', 'BLOCK'];
export const severityLabels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const statusLabels = ['ADVISORY', 'MATURE', 'RETIRED'];
export const antibodyTypeLabels = ['ADDRESS', 'CALL_PATTERN', 'BYTECODE', 'GRAPH', 'SEMANTIC'];

const networksUrl = new URL('../skill/assets/networks.json', import.meta.url);

export function loadNetworks() {
  return JSON.parse(readFileSync(networksUrl, 'utf8'));
}

export function getNetworkConfig(name = loadNetworks().default) {
  const config = loadNetworks();
  const network = config.networks[name];
  if (!network) {
    throw new Error(`Unknown network "${name}". Expected one of: ${Object.keys(config.networks).join(', ')}`);
  }
  return network;
}

export function makePharosChain(network) {
  return defineChain({
    id: network.chainId,
    name: network.name,
    nativeCurrency: network.nativeCurrency,
    rpcUrls: {
      default: { http: [network.rpcUrl], webSocket: network.wssUrl ? [network.wssUrl] : undefined }
    },
    blockExplorers: network.explorer ? { default: { name: 'PharosScan', url: network.explorer } } : undefined
  });
}

export function resolveConfig(options = {}) {
  const network = getNetworkConfig(options.network);
  const rpcUrl = options.rpcUrl || process.env.PHAROS_RPC_URL || network.rpcUrl;
  const registryAddress = options.registryAddress || process.env.REG || network.contracts?.antibodyRegistry;
  if (!registryAddress) {
    throw new Error('Missing registry address. Pass registryAddress or set REG.');
  }
  return {
    network,
    rpcUrl,
    registryAddress: getAddress(registryAddress),
    chain: makePharosChain({ ...network, rpcUrl })
  };
}

export function parsePreviewResult(result) {
  const [verdict, matchedId, severity] = result;
  return {
    verdict: Number(verdict),
    verdictLabel: verdictLabels[Number(verdict)] ?? `UNKNOWN_${verdict}`,
    matchedId: matchedId.toString(),
    severity: Number(severity),
    severityLabel: severityLabels[Number(severity)] ?? `UNKNOWN_${severity}`,
    shouldBlock: Number(verdict) === Verdict.BLOCK,
    shouldEscalate: Number(verdict) === Verdict.ADVISORY
  };
}

export function formatAntibody(antibody) {
  return {
    id: antibody.id.toString(),
    key: antibody.key,
    abType: Number(antibody.abType),
    abTypeLabel: antibodyTypeLabels[Number(antibody.abType)] ?? `UNKNOWN_${antibody.abType}`,
    severity: Number(antibody.severity),
    severityLabel: severityLabels[Number(antibody.severity)] ?? `UNKNOWN_${antibody.severity}`,
    status: Number(antibody.status),
    statusLabel: statusLabels[Number(antibody.status)] ?? `UNKNOWN_${antibody.status}`,
    publisher: antibody.publisher,
    bond: antibody.bond.toString(),
    bondEther: formatEther(antibody.bond),
    immId: antibody.immId,
    evidenceURI: antibody.evidenceURI,
    createdAt: antibody.createdAt.toString(),
    corroborations: Number(antibody.corroborations),
    hits: antibody.hits.toString()
  };
}

function isRateLimitError(error) {
  const message = `${error?.shortMessage ?? ''} ${error?.message ?? ''}`.toLowerCase();
  return message.includes('rate') || message.includes('request too fast') || message.includes('cu limit');
}

async function retryOnceOnRateLimit(operation) {
  try {
    return await operation();
  } catch (error) {
    if (!isRateLimitError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return operation();
  }
}

export function createAegisClient(options = {}) {
  const config = resolveConfig(options);
  const publicClient =
    options.publicClient ??
    createPublicClient({
      chain: config.chain,
      transport: http(config.rpcUrl)
    });

  const privateKey = options.privateKey || process.env.PRIVATE_KEY;
  const account = options.account ?? (privateKey ? privateKeyToAccount(privateKey) : undefined);
  const walletClient =
    options.walletClient ??
    (account
      ? createWalletClient({
          account,
          chain: config.chain,
          transport: http(config.rpcUrl)
        })
      : undefined);

  const readContract = (functionName, args = []) =>
    retryOnceOnRateLimit(() =>
      publicClient.readContract({
        address: config.registryAddress,
        abi: antibodyRegistryAbi,
        functionName,
        args
      })
    );

  const writeContract = async (functionName, args = [], value) => {
    if (!walletClient || !account) {
      throw new Error('Missing wallet. Pass privateKey/account for write operations.');
    }
    return walletClient.writeContract({
      address: config.registryAddress,
      abi: antibodyRegistryAbi,
      functionName,
      args,
      value,
      account
    });
  };

  return {
    ...config,
    publicClient,
    walletClient,
    account,
    readContract,
    async status() {
      const chainId = await retryOnceOnRateLimit(() => publicClient.getChainId());
      const K = await readContract('K');
      const checkFee = await readContract('checkFee');
      const baseBond = await readContract('baseBond');
      const totalAntibodies = await readContract('totalAntibodies');
      return {
        network: config.network.name,
        chainId,
        registryAddress: config.registryAddress,
        K: K.toString(),
        checkFee: checkFee.toString(),
        checkFeeEther: formatEther(checkFee),
        baseBond: baseBond.toString(),
        baseBondEther: formatEther(baseBond),
        totalAntibodies: totalAntibodies.toString()
      };
    },
    async keyForAddress(target) {
      return readContract('keyForAddress', [getAddress(target)]);
    },
    async keyForSelector(selector) {
      return readContract('keyForSelector', [selector]);
    },
    async keyFor(abType, payloadHex) {
      return readContract('keyFor', [Number(abType), payloadHex]);
    },
    async requiredBondFor(key, severity) {
      const bond = await readContract('requiredBondFor', [key, Number(severity)]);
      return { bond: bond.toString(), bondEther: formatEther(bond) };
    },
    async previewAddress(target) {
      return parsePreviewResult(await readContract('previewAddress', [getAddress(target)]));
    },
    async preview(key) {
      return parsePreviewResult(await readContract('preview', [key]));
    },
    async getAntibody(id) {
      return formatAntibody(await readContract('getAntibody', [BigInt(id)]));
    },
    async reputation(publisher) {
      const value = await readContract('reputation', [getAddress(publisher)]);
      return { publisher: getAddress(publisher), reputation: value.toString() };
    },
    async publishAddress({ target, severity, evidenceURI, value }) {
      return writeContract('publishAddress', [getAddress(target), Number(severity), evidenceURI], BigInt(value));
    },
    async checkAddress({ target, value }) {
      return writeContract('checkAddress', [getAddress(target)], BigInt(value));
    },
    async corroborate({ id, value }) {
      return writeContract('corroborate', [BigInt(id)], BigInt(value));
    }
  };
}

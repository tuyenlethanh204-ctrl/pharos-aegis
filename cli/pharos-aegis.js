#!/usr/bin/env node
import { createAegisClient, severityLabels } from '../sdk/index.js';

const usage = `Usage:
  pharos-aegis status [--network atlantic] [--registry 0x...] [--rpc-url URL] [--json]
  pharos-aegis preview-address <address> [--json]
  pharos-aegis preview-key <bytes32> [--json]
  pharos-aegis key-for-address <address> [--json]
  pharos-aegis required-bond <bytes32> <severity 0-3> [--json]
  pharos-aegis get-antibody <id> [--json]
  pharos-aegis reputation <address> [--json]
  pharos-aegis publish-address <address> --severity <0-3> --evidence <uri> --value <wei> --private-key <0x...>
  pharos-aegis check-address <address> --value <wei> --private-key <0x...>
  pharos-aegis corroborate <id> --value <wei> --private-key <0x...>

Environment:
  PHAROS_RPC_URL, REG, PRIVATE_KEY
`;

function parseArgs(argv) {
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      if (key === 'json') {
        flags.json = true;
      } else {
        flags[key] = argv[++i];
      }
    } else {
      args.push(token);
    }
  }
  return { args, flags };
}

function clientFromFlags(flags) {
  return createAegisClient({
    network: flags.network,
    rpcUrl: flags['rpc-url'],
    registryAddress: flags.registry,
    privateKey: flags['private-key']
  });
}

function print(result, flags, human) {
  if (flags.json || !human) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(human(result));
}

function requireFlag(flags, key) {
  if (!flags[key]) throw new Error(`Missing --${key}`);
  return flags[key];
}

async function main() {
  const { args, flags } = parseArgs(process.argv.slice(2));
  const [command, first, second] = args;
  if (!command || command === 'help' || flags.help) {
    console.log(usage);
    return;
  }

  const client = clientFromFlags(flags);

  if (command === 'status') {
    const result = await client.status();
    print(result, flags, (r) =>
      [
        `${r.network} (${r.chainId})`,
        `Registry: ${r.registryAddress}`,
        `K: ${r.K}`,
        `Check fee: ${r.checkFee} wei (${r.checkFeeEther})`,
        `Base bond: ${r.baseBond} wei (${r.baseBondEther})`,
        `Total antibodies: ${r.totalAntibodies}`
      ].join('\n')
    );
    return;
  }

  if (command === 'preview-address') {
    const result = await client.previewAddress(first);
    print(result, flags, (r) =>
      `${r.verdictLabel} matchedId=${r.matchedId} severity=${r.severityLabel} block=${r.shouldBlock}`
    );
    return;
  }

  if (command === 'preview-key') {
    const result = await client.preview(first);
    print(result, flags, (r) =>
      `${r.verdictLabel} matchedId=${r.matchedId} severity=${r.severityLabel} block=${r.shouldBlock}`
    );
    return;
  }

  if (command === 'key-for-address') {
    const result = { key: await client.keyForAddress(first) };
    print(result, flags, (r) => r.key);
    return;
  }

  if (command === 'required-bond') {
    const result = await client.requiredBondFor(first, second);
    print(result, flags, (r) => `${r.bond} wei (${r.bondEther}) for ${severityLabels[Number(second)] ?? second}`);
    return;
  }

  if (command === 'get-antibody') {
    print(await client.getAntibody(first), flags);
    return;
  }

  if (command === 'reputation') {
    print(await client.reputation(first), flags);
    return;
  }

  if (command === 'publish-address') {
    const hash = await client.publishAddress({
      target: first,
      severity: requireFlag(flags, 'severity'),
      evidenceURI: requireFlag(flags, 'evidence'),
      value: requireFlag(flags, 'value')
    });
    print({ hash }, flags, (r) => `tx ${r.hash}`);
    return;
  }

  if (command === 'check-address') {
    const hash = await client.checkAddress({ target: first, value: requireFlag(flags, 'value') });
    print({ hash }, flags, (r) => `tx ${r.hash}`);
    return;
  }

  if (command === 'corroborate') {
    const hash = await client.corroborate({ id: first, value: requireFlag(flags, 'value') });
    print({ hash }, flags, (r) => `tx ${r.hash}`);
    return;
  }

  throw new Error(`Unknown command "${command}".\n\n${usage}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

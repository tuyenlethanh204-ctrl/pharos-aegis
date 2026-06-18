#!/usr/bin/env node
import { createAegisClient } from '../sdk/index.js';

const tools = [
  {
    name: 'aegis_status',
    description: 'Read Pharos Aegis registry status and parameters.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'aegis_preview_address',
    description: 'Preview an address before an agent signs or sends a transaction.',
    inputSchema: {
      type: 'object',
      required: ['address'],
      properties: { address: { type: 'string', description: 'Target wallet or contract address.' } }
    }
  },
  {
    name: 'aegis_preview_key',
    description: 'Preview a precomputed AntibodyRegistry key.',
    inputSchema: {
      type: 'object',
      required: ['key'],
      properties: { key: { type: 'string', description: 'bytes32 screening key.' } }
    }
  },
  {
    name: 'aegis_key_for_address',
    description: 'Derive the canonical registry key for an address.',
    inputSchema: {
      type: 'object',
      required: ['address'],
      properties: { address: { type: 'string' } }
    }
  },
  {
    name: 'aegis_required_bond',
    description: 'Return the required publish bond for a key and severity.',
    inputSchema: {
      type: 'object',
      required: ['key', 'severity'],
      properties: {
        key: { type: 'string' },
        severity: { type: 'number', minimum: 0, maximum: 3 }
      }
    }
  },
  {
    name: 'aegis_get_antibody',
    description: 'Inspect one antibody by numeric id.',
    inputSchema: {
      type: 'object',
      required: ['id'],
      properties: { id: { type: 'string' } }
    }
  }
];

let input = Buffer.alloc(0);

function send(message) {
  const body = Buffer.from(JSON.stringify(message), 'utf8');
  process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
  process.stdout.write(body);
}

function textResult(value) {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(value, null, 2)
      }
    ]
  };
}

function errorResponse(id, code, message) {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

async function callTool(name, args = {}) {
  const client = createAegisClient();
  if (name === 'aegis_status') return client.status();
  if (name === 'aegis_preview_address') return client.previewAddress(args.address);
  if (name === 'aegis_preview_key') return client.preview(args.key);
  if (name === 'aegis_key_for_address') return { key: await client.keyForAddress(args.address) };
  if (name === 'aegis_required_bond') return client.requiredBondFor(args.key, args.severity);
  if (name === 'aegis_get_antibody') return client.getAntibody(args.id);
  throw new Error(`Unknown tool "${name}"`);
}

async function handle(message) {
  if (!message.id && !message.method) return;
  try {
    if (message.method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id: message.id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'pharos-aegis-mcp', version: '0.1.0' }
        }
      });
      return;
    }

    if (message.method === 'notifications/initialized') return;

    if (message.method === 'tools/list') {
      send({ jsonrpc: '2.0', id: message.id, result: { tools } });
      return;
    }

    if (message.method === 'tools/call') {
      const { name, arguments: args } = message.params ?? {};
      send({ jsonrpc: '2.0', id: message.id, result: textResult(await callTool(name, args)) });
      return;
    }

    errorResponse(message.id, -32601, `Method not found: ${message.method}`);
  } catch (error) {
    errorResponse(message.id, -32000, error.message);
  }
}

function drain() {
  while (true) {
    const separator = input.indexOf('\r\n\r\n');
    if (separator === -1) return;
    const headers = input.slice(0, separator).toString('utf8');
    const match = headers.match(/Content-Length:\s*(\d+)/i);
    if (!match) {
      input = input.slice(separator + 4);
      continue;
    }
    const length = Number(match[1]);
    const start = separator + 4;
    const end = start + length;
    if (input.length < end) return;
    const raw = input.slice(start, end).toString('utf8');
    input = input.slice(end);
    handle(JSON.parse(raw));
  }
}

process.stdin.on('data', (chunk) => {
  input = Buffer.concat([input, chunk]);
  drain();
});

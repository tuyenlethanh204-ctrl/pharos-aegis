export const antibodyRegistryAbi = [
  {
    type: 'function',
    name: 'K',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'baseBond',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'checkFee',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'totalAntibodies',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'keyForAddress',
    stateMutability: 'pure',
    inputs: [{ name: 'target', type: 'address' }],
    outputs: [{ type: 'bytes32' }]
  },
  {
    type: 'function',
    name: 'keyForSelector',
    stateMutability: 'pure',
    inputs: [{ name: 'selector', type: 'bytes4' }],
    outputs: [{ type: 'bytes32' }]
  },
  {
    type: 'function',
    name: 'keyFor',
    stateMutability: 'pure',
    inputs: [
      { name: 'abType', type: 'uint8' },
      { name: 'payload', type: 'bytes' }
    ],
    outputs: [{ type: 'bytes32' }]
  },
  {
    type: 'function',
    name: 'requiredBondFor',
    stateMutability: 'view',
    inputs: [
      { name: 'key', type: 'bytes32' },
      { name: 'severity', type: 'uint8' }
    ],
    outputs: [{ type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'previewAddress',
    stateMutability: 'view',
    inputs: [{ name: 'target', type: 'address' }],
    outputs: [
      { name: 'verdict', type: 'uint8' },
      { name: 'matchedId', type: 'uint256' },
      { name: 'severity', type: 'uint8' }
    ]
  },
  {
    type: 'function',
    name: 'preview',
    stateMutability: 'view',
    inputs: [{ name: 'key', type: 'bytes32' }],
    outputs: [
      { name: 'verdict', type: 'uint8' },
      { name: 'matchedId', type: 'uint256' },
      { name: 'severity', type: 'uint8' }
    ]
  },
  {
    type: 'function',
    name: 'getAntibody',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'id', type: 'uint256' },
          { name: 'key', type: 'bytes32' },
          { name: 'abType', type: 'uint8' },
          { name: 'severity', type: 'uint8' },
          { name: 'status', type: 'uint8' },
          { name: 'publisher', type: 'address' },
          { name: 'bond', type: 'uint256' },
          { name: 'immId', type: 'string' },
          { name: 'evidenceURI', type: 'string' },
          { name: 'createdAt', type: 'uint64' },
          { name: 'corroborations', type: 'uint32' },
          { name: 'hits', type: 'uint64' }
        ]
      }
    ]
  },
  {
    type: 'function',
    name: 'reputation',
    stateMutability: 'view',
    inputs: [{ name: 'publisher', type: 'address' }],
    outputs: [{ type: 'int256' }]
  },
  {
    type: 'function',
    name: 'publishAddress',
    stateMutability: 'payable',
    inputs: [
      { name: 'target', type: 'address' },
      { name: 'severity', type: 'uint8' },
      { name: 'evidenceURI', type: 'string' }
    ],
    outputs: [{ name: 'id', type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'checkAddress',
    stateMutability: 'payable',
    inputs: [{ name: 'target', type: 'address' }],
    outputs: [
      { name: 'verdict', type: 'uint8' },
      { name: 'matchedId', type: 'uint256' }
    ]
  },
  {
    type: 'function',
    name: 'corroborate',
    stateMutability: 'payable',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: []
  }
];

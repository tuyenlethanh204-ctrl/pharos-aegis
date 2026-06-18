export const antibodyRegistryAbi = [
  {
    type: 'function',
    name: 'owner',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'address' }]
  },
  {
    type: 'function',
    name: 'K',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    type: 'function',
    name: 'checkFee',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }]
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
      { name: 'matchedId', type: 'uint256' },
      { name: 'severity', type: 'uint8' }
    ]
  }
] as const;

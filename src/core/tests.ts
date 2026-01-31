import type { TestDefinition } from '../types/index.js';
import { TEST_ADDRESSES, encodeBalanceOf } from '../constants/chains.js';

// All available benchmark tests
export const TESTS: TestDefinition[] = [
  {
    name: 'eth_chainId',
    method: 'eth_chainId',
    params: [],
    description: 'Cold start / keepalive check',
  },
  {
    name: 'eth_blockNumber',
    method: 'eth_blockNumber',
    params: [],
    description: 'Basic latency - get current block',
  },
  {
    name: 'eth_getBalance',
    method: 'eth_getBalance',
    params: [TEST_ADDRESSES.VITALIK, 'latest'],
    description: 'Simple state read',
  },
  {
    name: 'eth_call (ERC20)',
    method: 'eth_call',
    params: [
      {
        to: TEST_ADDRESSES.USDC,
        data: encodeBalanceOf(TEST_ADDRESSES.VITALIK),
      },
      'latest',
    ],
    description: 'Contract interaction - USDC balanceOf',
  },
  {
    name: 'eth_getLogs',
    method: 'eth_getLogs',
    params: [
      {
        address: TEST_ADDRESSES.USDC,
        fromBlock: 'latest',
        toBlock: 'latest',
      },
    ],
    description: 'Log query - recent USDC events',
  },
  {
    name: 'eth_getTransactionReceipt',
    method: 'eth_getTransactionReceipt',
    params: [TEST_ADDRESSES.KNOWN_TX],
    description: 'Historical lookup - first DAO hack tx',
  },
  {
    name: 'eth_estimateGas',
    method: 'eth_estimateGas',
    params: [
      {
        from: TEST_ADDRESSES.VITALIK,
        to: TEST_ADDRESSES.USDC,
        data: encodeBalanceOf(TEST_ADDRESSES.VITALIK),
      },
    ],
    description: 'Simulation speed - estimate gas for call',
  },
];

// Get tests by name (for filtering)
export function getTestsByNames(names: string[]): TestDefinition[] {
  const lowerNames = names.map(n => n.toLowerCase());
  return TESTS.filter(t => lowerNames.includes(t.name.toLowerCase()));
}

// Get default tests (subset for quick benchmarks)
export function getDefaultTests(): TestDefinition[] {
  return TESTS.filter(t =>
    ['eth_blockNumber', 'eth_getBalance', 'eth_call (ERC20)'].includes(t.name)
  );
}

// Get all test names
export function getTestNames(): string[] {
  return TESTS.map(t => t.name);
}

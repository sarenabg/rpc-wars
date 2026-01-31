import type { ChainConfig } from '../types/index.js';

export const CHAINS: Record<string, ChainConfig> = {
  eth: { chainId: 1, name: 'Ethereum Mainnet', symbol: 'ETH' },
  arb: { chainId: 42161, name: 'Arbitrum One', symbol: 'ARB' },
  base: { chainId: 8453, name: 'Base', symbol: 'BASE' },
  op: { chainId: 10, name: 'Optimism', symbol: 'OP' },
  polygon: { chainId: 137, name: 'Polygon', symbol: 'MATIC' },
  bsc: { chainId: 56, name: 'BNB Smart Chain', symbol: 'BNB' },
  avalanche: { chainId: 43114, name: 'Avalanche C-Chain', symbol: 'AVAX' },
};

// Well-known addresses for testing
export const TEST_ADDRESSES = {
  // Vitalik's address - always has balance
  VITALIK: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
  // USDC contract on Ethereum mainnet
  USDC: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  // DAI contract on Ethereum mainnet
  DAI: '0x6B175474E89094C44Da98b954EescdeCB5BE3dEB',
  // A known transaction hash on Ethereum mainnet
  KNOWN_TX: '0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060',
};

// ERC20 balanceOf function selector
export const BALANCE_OF_SELECTOR = '0x70a08231';

// Encode balanceOf call for an address
export function encodeBalanceOf(address: string): string {
  // balanceOf(address) selector + padded address
  const paddedAddress = address.slice(2).toLowerCase().padStart(64, '0');
  return BALANCE_OF_SELECTOR + paddedAddress;
}

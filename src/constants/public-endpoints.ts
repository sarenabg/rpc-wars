import type { RpcEndpoint } from '../types/index.js';

// Free public RPC endpoints for testing
export const PUBLIC_ENDPOINTS: Record<string, RpcEndpoint[]> = {
  eth: [
    { name: 'LlamaRPC', url: 'https://eth.llamarpc.com' },
    { name: 'Ankr', url: 'https://rpc.ankr.com/eth' },
    { name: 'PublicNode', url: 'https://ethereum-rpc.publicnode.com' },
    { name: 'Cloudflare', url: 'https://cloudflare-eth.com' },
    { name: '1RPC', url: 'https://1rpc.io/eth' },
  ],
  arb: [
    { name: 'LlamaRPC', url: 'https://arbitrum.llamarpc.com' },
    { name: 'Ankr', url: 'https://rpc.ankr.com/arbitrum' },
    { name: 'PublicNode', url: 'https://arbitrum-one-rpc.publicnode.com' },
    { name: '1RPC', url: 'https://1rpc.io/arb' },
  ],
  base: [
    { name: 'LlamaRPC', url: 'https://base.llamarpc.com' },
    { name: 'Ankr', url: 'https://rpc.ankr.com/base' },
    { name: 'PublicNode', url: 'https://base-rpc.publicnode.com' },
    { name: '1RPC', url: 'https://1rpc.io/base' },
  ],
  op: [
    { name: 'LlamaRPC', url: 'https://optimism.llamarpc.com' },
    { name: 'Ankr', url: 'https://rpc.ankr.com/optimism' },
    { name: 'PublicNode', url: 'https://optimism-rpc.publicnode.com' },
    { name: '1RPC', url: 'https://1rpc.io/op' },
  ],
  polygon: [
    { name: 'LlamaRPC', url: 'https://polygon.llamarpc.com' },
    { name: 'Ankr', url: 'https://rpc.ankr.com/polygon' },
    { name: 'PublicNode', url: 'https://polygon-bor-rpc.publicnode.com' },
    { name: '1RPC', url: 'https://1rpc.io/matic' },
  ],
  bsc: [
    { name: 'Ankr', url: 'https://rpc.ankr.com/bsc' },
    { name: 'PublicNode', url: 'https://bsc-rpc.publicnode.com' },
    { name: '1RPC', url: 'https://1rpc.io/bnb' },
  ],
};

export function getPublicEndpoints(chain: string): RpcEndpoint[] {
  return PUBLIC_ENDPOINTS[chain.toLowerCase()] || [];
}

export function getSupportedChains(): string[] {
  return Object.keys(PUBLIC_ENDPOINTS);
}

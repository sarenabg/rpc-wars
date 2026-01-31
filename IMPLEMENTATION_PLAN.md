# RPC Wars - Implementation Plan

## Overview

A CLI tool to benchmark RPC providers head-to-head with competitive, shareable results.

## Decisions

- **Package name:** `rpc-wars`
- **Module format:** ESM (native fetch, modern Node.js)
- **Minimum Node:** 18+ (for native fetch)

## Tech Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Language | TypeScript | Fast iteration, good ecosystem for CLI |
| CLI Framework | Commander.js | Lightweight, well-documented, widely used |
| HTTP Client | Native fetch + performance.now() | Precise timing, no dependencies |
| TUI | chalk + cli-table3 | Simple, battle-tested, no React complexity |
| Storage | JSON files in ~/.rpcwars/ | Zero dependencies, portable |
| Build | tsup | Fast bundling, ESM support |
| Package Manager | npm | Universal compatibility |

## Project Structure

```
rpc-wars/
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── src/
│   ├── index.ts              # CLI entry point
│   ├── commands/
│   │   ├── config.ts         # config add/remove/list
│   │   ├── battle.ts         # main benchmark command
│   │   ├── history.ts        # view past results
│   │   └── watch.ts          # continuous monitoring
│   ├── core/
│   │   ├── benchmark.ts      # benchmark execution engine
│   │   ├── rpc-client.ts     # RPC request wrapper with timing
│   │   └── tests.ts          # test suite definitions
│   ├── storage/
│   │   ├── config.ts         # endpoint config management
│   │   └── history.ts        # results persistence
│   ├── ui/
│   │   ├── output.ts         # formatted console output
│   │   └── progress.ts       # live progress display
│   ├── types/
│   │   └── index.ts          # TypeScript interfaces
│   └── constants/
│       ├── chains.ts         # chain configs (chainId, name, etc.)
│       └── public-endpoints.ts # free RPC endpoints
└── bin/
    └── rpcwars               # executable entry
```

## Implementation Phases

### Phase 1: Project Scaffolding
**Files:** package.json, tsconfig.json, tsup.config.ts, src/index.ts

- Initialize npm project with TypeScript
- Configure tsup for CLI bundling
- Set up bin entry point
- Basic Commander.js structure with help

### Phase 2: Storage & Config Management
**Files:** src/storage/config.ts, src/commands/config.ts, src/types/index.ts

- Config file at `~/.rpcwars/config.json`
- Commands: `config add <name> <url>`, `config remove <name>`, `config list`
- Validate RPC URLs on add (quick eth_chainId check)

### Phase 3: RPC Client & Test Suite
**Files:** src/core/rpc-client.ts, src/core/tests.ts, src/constants/chains.ts

RPC Client features:
- Fetch wrapper with precise timing (performance.now())
- Timeout handling (default 10s)
- Error categorization (timeout, HTTP error, RPC error)

Test suite (7 tests as specified):
```typescript
const TESTS = [
  { name: 'eth_blockNumber', method: 'eth_blockNumber', params: [] },
  { name: 'eth_getBalance', method: 'eth_getBalance', params: [VITALIK_ADDRESS, 'latest'] },
  { name: 'eth_call (ERC20)', method: 'eth_call', params: [{ to: USDC, data: balanceOf(VITALIK) }, 'latest'] },
  { name: 'eth_getLogs', method: 'eth_getLogs', params: [{ fromBlock: 'latest-100', toBlock: 'latest' }] },
  { name: 'eth_getTransactionReceipt', method: 'eth_getTransactionReceipt', params: [KNOWN_TX_HASH] },
  { name: 'eth_estimateGas', method: 'eth_estimateGas', params: [SAMPLE_TX] },
  { name: 'eth_chainId', method: 'eth_chainId', params: [] },
];
```

### Phase 4: Benchmark Engine
**Files:** src/core/benchmark.ts

- Run tests against all configured endpoints
- Configurable rounds (default 10)
- Parallel vs sequential execution option
- Aggregate stats: avg, min, max, p95, error count
- Progress callback for live UI updates

### Phase 5: Battle Command & Output
**Files:** src/commands/battle.ts, src/ui/output.ts, src/ui/progress.ts

Battle command options:
```
--chains <chains>    Chains to test (default: eth)
--rounds <n>         Rounds per test (default: 10)
--tests <tests>      Specific tests to run (default: all)
--export <file>      Export results to JSON
--public             Use public endpoints (no config needed)
```

Output format:
```
⚔️  RPC WARS - Ethereum Mainnet (50 rounds)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

 🥇  QuickNode     43ms avg   (38-51ms)   0 errors
 🥈  Alchemy       47ms avg   (41-62ms)   0 errors
 🥉  DRPC          52ms avg   (44-71ms)   1 timeout
 💀  Infura        89ms avg   (52-340ms)  3 errors

Tests: eth_blockNumber, eth_getBalance, eth_call (ERC20)
Location: Vienna, Austria (via IP geolocation)
```

### Phase 6: History & Persistence
**Files:** src/storage/history.ts, src/commands/history.ts

- Store results in `~/.rpcwars/history.json`
- `rpcwars history` shows past benchmarks
- `rpcwars history --provider alchemy` filters by provider

### Phase 7: Public Endpoints
**Files:** src/constants/public-endpoints.ts

Pre-configured free endpoints:
- Ankr
- Cloudflare (eth only)
- LlamaNodes
- PublicNode
- 1RPC

### Phase 8: Watch Mode (Bonus)
**Files:** src/commands/watch.ts

- Continuous monitoring with configurable interval
- Alert on threshold breach
- Clean terminal updates

## Key Implementation Details

### Timing Accuracy
```typescript
async function timedRequest(url: string, body: object): Promise<{ result: any; latency: number }> {
  const start = performance.now();
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...body }),
  });
  const latency = performance.now() - start;
  const data = await response.json();
  return { result: data, latency };
}
```

### Stats Calculation
```typescript
interface BenchmarkStats {
  provider: string;
  avgLatency: number;
  minLatency: number;
  maxLatency: number;
  p95Latency: number;
  errorCount: number;
  timeouts: number;
}
```

### Chain Config
```typescript
const CHAINS = {
  eth: { chainId: 1, name: 'Ethereum Mainnet', symbol: 'ETH' },
  arb: { chainId: 42161, name: 'Arbitrum One', symbol: 'ARB' },
  base: { chainId: 8453, name: 'Base', symbol: 'BASE' },
  op: { chainId: 10, name: 'Optimism', symbol: 'OP' },
  polygon: { chainId: 137, name: 'Polygon', symbol: 'MATIC' },
};
```

## Verification Plan

1. **Build & Install**
   ```bash
   npm run build
   npm link
   rpcwars --help
   ```

2. **Config Management**
   ```bash
   rpcwars config add test https://eth.llamarpc.com
   rpcwars config list
   rpcwars config remove test
   ```

3. **Public Battle**
   ```bash
   rpcwars battle --public --rounds 5
   ```

4. **Full Battle**
   ```bash
   rpcwars config add llama https://eth.llamarpc.com
   rpcwars config add ankr https://rpc.ankr.com/eth
   rpcwars battle --rounds 10
   ```

5. **Export**
   ```bash
   rpcwars battle --public --export results.json
   cat results.json
   ```

## MVP Scope (First Iteration)

For the initial build, we'll implement:
- [ ] Phase 1: Project scaffolding
- [ ] Phase 2: Config management
- [ ] Phase 3: RPC client & test suite (7 tests)
- [ ] Phase 4: Benchmark engine
- [ ] Phase 5: Battle command & output
- [ ] Phase 7: Public endpoints (for easy testing)

Deferred to v2:
- [ ] Phase 6: History persistence
- [ ] Phase 8: Watch mode
- [ ] Multi-chain support
- [ ] Share to rpcwars.xyz

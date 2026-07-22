# RPC Wars

[![CI](https://github.com/sarenabg/rpc-wars/actions/workflows/ci.yml/badge.svg)](https://github.com/sarenabg/rpc-wars/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Benchmark your RPC providers head-to-head. Find out which one is actually fastest for your location.

![RPC Wars Dashboard](public/assets/dashboard.png)

## Quick Start

```bash
# Requires Node.js 22 or newer

# Install dependencies
npm install

# Build
npm run build

# Run with public endpoints (no API keys needed)
node bin/rpcwars.js battle --public --rounds 10

# Start web UI
node bin/rpcwars.js serve
```

Then open http://localhost:3000

## CLI Usage

### Add your RPC endpoints

```bash
rpcwars config add alchemy https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
rpcwars config add infura https://mainnet.infura.io/v3/YOUR_KEY
rpcwars config add quicknode https://your-endpoint.quiknode.pro/YOUR_KEY
```

### Run a battle

```bash
# Battle your configured endpoints
rpcwars battle --rounds 10

# Battle public endpoints (no config needed)
rpcwars battle --public --rounds 10

# Run all 7 tests instead of default 3
rpcwars battle --public --all-tests

# Export results to JSON
rpcwars battle --public --export results.json
```

### Example output

```
⚔️  RPC WARS - Ethereum Mainnet (10 rounds)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

 🥇  QuickNode     43ms avg   (38-51ms)   0 errors
 🥈  Alchemy       47ms avg   (41-62ms)   0 errors
 🥉  DRPC          52ms avg   (44-71ms)   1 timeout
 💀  Infura        89ms avg   (52-340ms)  3 errors

Tests: eth_blockNumber, eth_getBalance, eth_call (ERC20)
```

## Web UI

```bash
rpcwars serve
```

Features:
- Add private endpoints without returning credential-bearing URLs to the browser
- Quick-add presets for Alchemy, Infura, QuickNode, DRPC
- Real-time progress updates
- Results table with rankings
- Latency chart visualization

## Security and privacy

- The dashboard listens on `127.0.0.1` only and rejects foreign browser origins and non-local `Host` headers.
- Private endpoint URLs remain inside the local Node.js process; `/api/endpoints` returns provider names only.
- Configuration is stored locally at `~/.rpcwars/config.json`. On POSIX systems, RPC Wars enforces `0700` permissions on the directory and `0600` on the file.
- Endpoint URLs are stored as plaintext because the benchmark process must use them. Protect your local account and configuration file accordingly.
- Passing a private URL as a CLI argument may save it in shell history. Use the local dashboard when that is a concern.

## Development

```bash
npm ci
npm run ci
```

The CI command type-checks, builds, and runs the security regression suite.

## Test Suite

| Test | What it measures |
|------|------------------|
| `eth_blockNumber` | Basic latency |
| `eth_getBalance` | Simple state read |
| `eth_call` (ERC20) | Contract interaction |
| `eth_getLogs` | Log query performance |
| `eth_getTransactionReceipt` | Historical lookup |
| `eth_estimateGas` | Simulation speed |
| `eth_chainId` | Cold start / keepalive |

## Supported Chains

- Ethereum (`eth`)
- Arbitrum (`arb`)
- Base (`base`)
- Optimism (`op`)
- Polygon (`polygon`)
- BSC (`bsc`)

## Tech Stack

- TypeScript
- Commander.js (CLI)
- Native fetch with precise timing
- Chart.js (web UI)

## License

[MIT](LICENSE)

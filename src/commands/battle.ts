import { Command } from 'commander';
import chalk from 'chalk';
import { writeFileSync } from 'fs';
import { listEndpoints } from '../storage/config.js';
import { runBenchmark, rankProviders } from '../core/benchmark.js';
import { TESTS, getDefaultTests } from '../core/tests.js';
import { CHAINS } from '../constants/chains.js';
import { getPublicEndpoints, getSupportedChains } from '../constants/public-endpoints.js';
import { formatResults, formatDetailedTable, formatExportData } from '../ui/output.js';
import { createProgressBar } from '../ui/progress.js';
import type { RpcEndpoint, TestDefinition } from '../types/index.js';

export const battleCommand = new Command('battle')
  .description('Benchmark RPC providers head-to-head')
  .option('-r, --rounds <number>', 'Number of rounds per test', '10')
  .option('-c, --chain <chain>', 'Chain to test (eth, arb, base, op, polygon, bsc)', 'eth')
  .option('-p, --public', 'Use public endpoints (no config needed)')
  .option('-a, --all-tests', 'Run all 7 tests instead of default 3')
  .option('-t, --timeout <ms>', 'Request timeout in milliseconds', '10000')
  .option('-e, --export <file>', 'Export results to JSON file')
  .option('-d, --detailed', 'Show detailed table output')
  .action(async (options) => {
    const chain = options.chain.toLowerCase();
    const rounds = parseInt(options.rounds, 10);
    const timeout = parseInt(options.timeout, 10);

    // Validate chain
    if (!CHAINS[chain] && !getSupportedChains().includes(chain)) {
      console.log(chalk.red(`Unknown chain: ${chain}`));
      console.log(chalk.dim(`Supported: ${getSupportedChains().join(', ')}`));
      process.exit(1);
    }

    // Get endpoints
    let endpoints: RpcEndpoint[];

    if (options.public) {
      endpoints = getPublicEndpoints(chain);
      if (endpoints.length === 0) {
        console.log(chalk.red(`No public endpoints available for chain: ${chain}`));
        process.exit(1);
      }
      console.log(chalk.dim(`Using ${endpoints.length} public endpoints for ${chain}`));
    } else {
      endpoints = listEndpoints();
      if (endpoints.length === 0) {
        console.log(chalk.yellow('No endpoints configured.'));
        console.log(chalk.dim('Add endpoints with: rpcwars config add <name> <url>'));
        console.log(chalk.dim('Or use --public flag to test public endpoints'));
        process.exit(1);
      }
    }

    if (endpoints.length < 2) {
      console.log(chalk.yellow('Need at least 2 endpoints for a battle.'));
      console.log(chalk.dim('Add more with: rpcwars config add <name> <url>'));
      process.exit(1);
    }

    // Get tests
    const tests: TestDefinition[] = options.allTests ? TESTS : getDefaultTests();

    // Show what we're testing
    console.log('');
    console.log(chalk.bold(`⚔️  Starting RPC Wars`));
    console.log(chalk.dim(`Chain: ${CHAINS[chain]?.name || chain}`));
    console.log(chalk.dim(`Providers: ${endpoints.map(e => e.name).join(', ')}`));
    console.log(chalk.dim(`Tests: ${tests.map(t => t.name).join(', ')}`));
    console.log(chalk.dim(`Rounds: ${rounds}`));
    console.log('');

    // Progress bar
    const updateProgress = createProgressBar();

    // Run benchmark
    const results = await runBenchmark(endpoints, tests, {
      rounds,
      timeout,
      onProgress: (current, total, provider, test) => {
        updateProgress(current, total, `${provider} - ${test}`);
      },
    });

    // Calculate and rank
    const ranked = rankProviders(results);
    const chainName = CHAINS[chain]?.name || chain;

    // Output results
    console.log(formatResults(ranked, chainName, rounds, tests));

    if (options.detailed) {
      console.log(chalk.bold('\nDetailed Statistics:\n'));
      console.log(formatDetailedTable(ranked));
      console.log('');
    }

    // Export if requested
    if (options.export) {
      const exportData = formatExportData(ranked, chainName, rounds, tests);
      writeFileSync(options.export, JSON.stringify(exportData, null, 2));
      console.log(chalk.green(`✓ Results exported to ${options.export}`));
    }
  });

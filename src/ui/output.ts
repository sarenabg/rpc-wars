import chalk from 'chalk';
import Table from 'cli-table3';
import type { BenchmarkStats, TestDefinition } from '../types/index.js';

const MEDALS = ['🥇', '🥈', '🥉'];

export function formatResults(
  stats: BenchmarkStats[],
  chainName: string,
  rounds: number,
  tests: TestDefinition[]
): string {
  const lines: string[] = [];

  // Header
  lines.push('');
  lines.push(chalk.bold(`⚔️  RPC WARS - ${chainName} (${rounds} rounds)`));
  lines.push(chalk.dim('━'.repeat(50)));
  lines.push('');

  // Results table
  for (let i = 0; i < stats.length; i++) {
    const stat = stats[i];
    const medal = i < 3 ? MEDALS[i] : '  ';
    const skull = stat.errorCount + stat.timeoutCount > 0 ? '' : '';

    const providerName = stat.provider.padEnd(14);
    const avgMs = `${Math.round(stat.avgLatency)}ms avg`.padEnd(10);
    const range = `(${Math.round(stat.minLatency)}-${Math.round(stat.maxLatency)}ms)`.padEnd(14);

    let errorInfo = '';
    if (stat.timeoutCount > 0) {
      errorInfo = chalk.yellow(`${stat.timeoutCount} timeout${stat.timeoutCount > 1 ? 's' : ''}`);
    } else if (stat.errorCount > 0) {
      errorInfo = chalk.red(`${stat.errorCount} error${stat.errorCount > 1 ? 's' : ''}`);
    } else {
      errorInfo = chalk.green('0 errors');
    }

    // Color based on position
    let line: string;
    if (i === 0) {
      line = chalk.green(` ${medal}  ${providerName} ${avgMs} ${range}`) + ` ${errorInfo}`;
    } else if (i === 1) {
      line = chalk.cyan(` ${medal}  ${providerName} ${avgMs} ${range}`) + ` ${errorInfo}`;
    } else if (i === 2) {
      line = chalk.yellow(` ${medal}  ${providerName} ${avgMs} ${range}`) + ` ${errorInfo}`;
    } else {
      const icon = stat.errorCount + stat.timeoutCount > stats[0].errorCount + stats[0].timeoutCount ? '💀' : '  ';
      line = chalk.dim(` ${icon}  ${providerName} ${avgMs} ${range}`) + ` ${errorInfo}`;
    }

    lines.push(line);
  }

  lines.push('');
  lines.push(chalk.dim(`Tests: ${tests.map(t => t.name).join(', ')}`));
  lines.push('');

  return lines.join('\n');
}

export function formatDetailedTable(stats: BenchmarkStats[]): string {
  const table = new Table({
    head: [
      chalk.bold('Provider'),
      chalk.bold('Avg'),
      chalk.bold('Min'),
      chalk.bold('Max'),
      chalk.bold('P95'),
      chalk.bold('Success'),
      chalk.bold('Errors'),
      chalk.bold('Timeouts'),
    ],
    style: {
      head: [],
      border: [],
    },
  });

  for (const stat of stats) {
    table.push([
      stat.provider,
      `${Math.round(stat.avgLatency)}ms`,
      `${Math.round(stat.minLatency)}ms`,
      `${Math.round(stat.maxLatency)}ms`,
      `${Math.round(stat.p95Latency)}ms`,
      chalk.green(stat.successCount.toString()),
      stat.errorCount > 0 ? chalk.red(stat.errorCount.toString()) : '0',
      stat.timeoutCount > 0 ? chalk.yellow(stat.timeoutCount.toString()) : '0',
    ]);
  }

  return table.toString();
}

export function formatExportData(
  stats: BenchmarkStats[],
  chainName: string,
  rounds: number,
  tests: TestDefinition[]
): object {
  return {
    timestamp: new Date().toISOString(),
    chain: chainName,
    rounds,
    tests: tests.map(t => t.name),
    results: stats.map(s => ({
      provider: s.provider,
      avgLatency: Math.round(s.avgLatency * 100) / 100,
      minLatency: Math.round(s.minLatency * 100) / 100,
      maxLatency: Math.round(s.maxLatency * 100) / 100,
      p95Latency: Math.round(s.p95Latency * 100) / 100,
      successCount: s.successCount,
      errorCount: s.errorCount,
      timeoutCount: s.timeoutCount,
    })),
  };
}

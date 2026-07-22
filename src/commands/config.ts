import { Command } from 'commander';
import chalk from 'chalk';
import { addEndpoint, removeEndpoint, listEndpoints } from '../storage/config.js';

export const configCommand = new Command('config')
  .description('Manage RPC endpoints');

configCommand
  .command('add')
  .description('Add an RPC endpoint')
  .argument('<name>', 'Name for the endpoint (e.g., alchemy, infura)')
  .argument('<url>', 'RPC endpoint URL')
  .action((name: string, url: string) => {
    // Basic URL validation
    try {
      new URL(url);
    } catch {
      console.log(chalk.red('Invalid RPC endpoint URL.'));
      process.exit(1);
    }

    const result = addEndpoint(name, url);
    if (result.success) {
      console.log(chalk.green(`✓ ${result.message}`));
    } else {
      console.log(chalk.red(`✗ ${result.message}`));
      process.exit(1);
    }
  });

configCommand
  .command('remove')
  .description('Remove an RPC endpoint')
  .argument('<name>', 'Name of the endpoint to remove')
  .action((name: string) => {
    const result = removeEndpoint(name);
    if (result.success) {
      console.log(chalk.green(`✓ ${result.message}`));
    } else {
      console.log(chalk.red(`✗ ${result.message}`));
      process.exit(1);
    }
  });

configCommand
  .command('list')
  .description('List all configured endpoints')
  .action(() => {
    const endpoints = listEndpoints();

    if (endpoints.length === 0) {
      console.log(chalk.yellow('No endpoints configured.'));
      console.log(chalk.dim('Add one with: rpcwars config add <name> <url>'));
      return;
    }

    console.log(chalk.bold('\nConfigured Endpoints:\n'));
    for (const endpoint of endpoints) {
      console.log(`  ${chalk.cyan(endpoint.name.padEnd(15))} ${chalk.dim('credentials hidden')}`);
    }
    console.log();
  });

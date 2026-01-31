#!/usr/bin/env node
import { Command } from 'commander';
import { configCommand } from './commands/config.js';
import { battleCommand } from './commands/battle.js';
import { serveCommand } from './commands/serve.js';

const program = new Command();

program
  .name('rpcwars')
  .description('Benchmark your RPC providers head-to-head')
  .version('1.0.0');

program.addCommand(configCommand);
program.addCommand(battleCommand);
program.addCommand(serveCommand);

program.parse();

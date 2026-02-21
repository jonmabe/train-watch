#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { addCommand } from './commands/add.js';
import { listCommand } from './commands/list.js';
import { statusCommand } from './commands/status.js';
import { monitorCommand } from './commands/monitor.js';
import { logsCommand } from './commands/logs.js';
import { removeCommand } from './commands/remove.js';
import { checkCommand } from './commands/check.js';

const program = new Command();

program
  .name('train-watch')
  .description('Monitor ML training jobs across SSH hosts')
  .version('1.0.0');

program
  .command('add')
  .description('Register a new training job (interactive)')
  .action(addCommand);

program
  .command('list')
  .alias('ls')
  .description('List all registered jobs with status')
  .action(listCommand);

program
  .command('status <name>')
  .description('Show detailed status for a job')
  .action(statusCommand);

program
  .command('monitor <name>')
  .alias('mon')
  .description('Live monitoring with auto-refresh')
  .action(monitorCommand);

program
  .command('logs <name>')
  .description('Tail last 20 lines from the log file')
  .action(logsCommand);

program
  .command('remove <name>')
  .alias('rm')
  .description('Remove a job from the registry')
  .action(removeCommand);

program
  .command('check')
  .description('Quick check all jobs and update statuses')
  .action(checkCommand);

// Default: show help if no command
if (process.argv.length <= 2) {
  console.log();
  console.log(chalk.cyan.bold('  train-watch') + chalk.gray(' — ML training job monitor'));
  console.log();
  program.outputHelp();
  process.exit(0);
}

program.parse();

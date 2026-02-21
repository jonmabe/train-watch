import chalk from 'chalk';
import ora from 'ora';
import { findJob } from '../lib/jobs.js';
import { readLogTail } from '../lib/ssh.js';
import * as display from '../lib/display.js';

export async function logsCommand(name) {
  const job = findJob(name);
  if (!job) {
    display.error(`Job "${name}" not found.`);
    process.exit(1);
  }

  const spinner = ora({ text: `Fetching logs from ${job.host}...`, spinner: 'dots' }).start();

  const { lines, error: logError } = readLogTail(job, 20);

  if (logError) {
    spinner.fail('Failed to fetch logs');
    display.error(logError);
    process.exit(1);
  }

  spinner.stop();

  display.header(`Logs: ${name} (${job.host}:${job.logPath})`);
  console.log();

  for (const line of lines) {
    if (!line && lines.indexOf(line) === lines.length - 1) continue; // skip trailing empty line
    console.log(chalk.gray('  │ ') + line);
  }

  console.log();
}

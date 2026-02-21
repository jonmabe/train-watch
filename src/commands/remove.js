import chalk from 'chalk';
import { createInterface } from 'node:readline';
import { findJob, removeJob } from '../lib/jobs.js';
import * as display from '../lib/display.js';

export async function removeCommand(name) {
  const job = findJob(name);
  if (!job) {
    display.error(`Job "${name}" not found.`);
    process.exit(1);
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });

  const answer = await new Promise((resolve) => {
    rl.question(
      chalk.yellow(`  Remove job "${chalk.bold(name)}" (${job.host})? [y/N] `),
      resolve,
    );
  });
  rl.close();

  if (answer.toLowerCase() !== 'y') {
    display.info('Cancelled.');
    return;
  }

  removeJob(name);
  display.success(`Job "${chalk.bold(name)}" removed.`);
}

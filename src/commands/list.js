import chalk from 'chalk';
import Table from 'cli-table3';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import { loadJobs } from '../lib/jobs.js';
import { formatStatus } from '../lib/display.js';
import * as display from '../lib/display.js';

dayjs.extend(relativeTime);

export function listCommand() {
  const jobs = loadJobs();

  if (jobs.length === 0) {
    display.info('No jobs registered. Use ' + chalk.cyan('train-watch add') + ' to register a job.');
    return;
  }

  display.header(`Training Jobs (${jobs.length})`);

  const table = new Table({
    head: [
      chalk.gray('Name'),
      chalk.gray('Host'),
      chalk.gray('Status'),
      chalk.gray('Last Check'),
      chalk.gray('Description'),
    ],
    style: { head: [], border: ['gray'] },
    colWidths: [20, 14, 16, 18, 30],
    wordWrap: true,
  });

  for (const job of jobs) {
    const lastCheck = job.lastChecked
      ? dayjs(job.lastChecked).fromNow()
      : chalk.gray('never');

    table.push([
      chalk.bold(job.name),
      job.host,
      formatStatus(job.status),
      lastCheck,
      job.description || chalk.gray('—'),
    ]);
  }

  console.log(table.toString());
  console.log();
}

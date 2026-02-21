import chalk from 'chalk';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import ora from 'ora';
import Table from 'cli-table3';
import { loadJobs, updateJob } from '../lib/jobs.js';
import { readLogTail, checkProcessAlive, isHostReachable } from '../lib/ssh.js';
import { parseMetrics, detectStatus } from '../lib/parser.js';
import { formatStatus, progressBar } from '../lib/display.js';
import * as display from '../lib/display.js';

dayjs.extend(relativeTime);

export async function checkCommand() {
  const jobs = loadJobs();

  if (jobs.length === 0) {
    display.info('No jobs registered. Use ' + chalk.cyan('train-watch add') + ' to register a job.');
    return;
  }

  const spinner = ora({ text: `Checking ${jobs.length} job(s)...`, spinner: 'dots' }).start();

  const results = [];

  for (const job of jobs) {
    const { lines, error: logError } = readLogTail(job, 50);

    if (logError) {
      // Host unreachable — use cached status
      updateJob(job.name, {
        status: 'offline',
        lastChecked: dayjs().toISOString(),
      });
      results.push({
        name: job.name,
        host: job.host,
        status: 'offline',
        metrics: job.lastMetrics,
        error: logError,
      });
      continue;
    }

    const metrics = parseMetrics(lines);
    const isAlive = checkProcessAlive(job);
    let status = detectStatus(lines);
    if (!isAlive && status === 'running') status = 'done';

    updateJob(job.name, {
      status,
      lastChecked: dayjs().toISOString(),
      lastMetrics: metrics,
      cachedStatus: status,
    });

    results.push({ name: job.name, host: job.host, status, metrics, error: null });
  }

  spinner.succeed(`Checked ${jobs.length} job(s)`);
  console.log();

  const table = new Table({
    head: [
      chalk.gray('Name'),
      chalk.gray('Host'),
      chalk.gray('Status'),
      chalk.gray('Step'),
      chalk.gray('Loss'),
      chalk.gray('Progress'),
    ],
    style: { head: [], border: ['gray'] },
    colWidths: [18, 14, 16, 12, 12, 24],
  });

  for (const r of results) {
    const step = r.metrics?.step ?? chalk.gray('—');
    const loss = r.metrics?.loss ?? chalk.gray('—');
    let progress = chalk.gray('—');
    if (r.metrics?.step && r.metrics?.totalSteps) {
      progress = progressBar(r.metrics.step, r.metrics.totalSteps, 14);
    }

    table.push([
      chalk.bold(r.name),
      r.host,
      formatStatus(r.status),
      step,
      loss,
      progress,
    ]);
  }

  console.log(table.toString());
  console.log();
}

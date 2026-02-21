import chalk from 'chalk';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime.js';
import ora from 'ora';
import { findJob, updateJob } from '../lib/jobs.js';
import { readLogTail, checkProcessAlive } from '../lib/ssh.js';
import { parseMetrics, detectStatus, getMetricLines } from '../lib/parser.js';
import { formatStatus, progressBar, formatMetric } from '../lib/display.js';
import * as display from '../lib/display.js';

dayjs.extend(relativeTime);

export async function statusCommand(name) {
  const job = findJob(name);
  if (!job) {
    display.error(`Job "${name}" not found. Use ${chalk.cyan('train-watch list')} to see all jobs.`);
    process.exit(1);
  }

  const spinner = ora({ text: `Fetching status for ${chalk.bold(name)}...`, spinner: 'dots' }).start();

  const { lines, error: logError } = readLogTail(job, 100);

  if (logError) {
    spinner.fail('Could not read logs');
    display.error(logError);

    // Show cached data if available
    if (job.cachedStatus) {
      display.info('Showing last known status:');
      showJobStatus(job, job.lastMetrics, true);
    }

    updateJob(name, {
      status: 'offline',
      lastChecked: dayjs().toISOString(),
    });
    return;
  }

  spinner.stop();

  const metrics = parseMetrics(lines);
  const isAlive = checkProcessAlive(job);
  let status = detectStatus(lines);

  // If file isn't being updated, it's probably done or errored
  if (!isAlive && status === 'running') {
    status = 'done';
  }

  updateJob(name, {
    status,
    lastChecked: dayjs().toISOString(),
    lastMetrics: metrics,
    cachedStatus: status,
  });

  const updatedJob = { ...job, status };
  showJobStatus(updatedJob, metrics, false);

  // Show last metric lines
  const metricLines = getMetricLines(lines, 5);
  if (metricLines.length > 0) {
    display.header('Recent Metrics');
    for (const line of metricLines) {
      console.log(chalk.gray('    │ ') + line.trim());
    }
    console.log();
  }
}

function showJobStatus(job, metrics, cached) {
  const tag = cached ? chalk.yellow(' (cached)') : '';
  display.header(`${job.name}${tag}`);

  display.kvLine('Host', job.host);
  display.kvLine('Log path', job.logPath);
  display.kvLine('Status', formatStatus(job.status));
  if (job.description) display.kvLine('Description', job.description);
  if (job.addedAt) display.kvLine('Added', dayjs(job.addedAt).fromNow());
  if (job.lastChecked) display.kvLine('Last check', dayjs(job.lastChecked).fromNow());

  if (!metrics) {
    console.log();
    return;
  }

  console.log();
  const metricsDisplay = [
    formatMetric('Step', metrics.step, 'white'),
    formatMetric('Epoch', metrics.epoch, 'white'),
    formatMetric('Loss', metrics.loss, 'yellow'),
    formatMetric('LR', metrics.lr, 'cyan'),
    formatMetric('Speed', metrics.speed, 'magenta'),
    formatMetric('ETA', metrics.eta, 'green'),
    formatMetric('GPU Mem', metrics.gpuMem, 'red'),
    formatMetric('Accuracy', metrics.accuracy, 'green'),
  ].filter(Boolean);

  if (metricsDisplay.length > 0) {
    console.log('    ' + metricsDisplay.join('  '));
  }

  if (metrics.step && metrics.totalSteps) {
    console.log();
    console.log('    ' + progressBar(metrics.step, metrics.totalSteps));
  }

  console.log();
}

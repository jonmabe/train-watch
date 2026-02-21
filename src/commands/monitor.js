import chalk from 'chalk';
import dayjs from 'dayjs';
import { findJob, updateJob } from '../lib/jobs.js';
import { readLogTail, checkProcessAlive } from '../lib/ssh.js';
import { parseMetrics, detectStatus, getMetricLines } from '../lib/parser.js';
import { formatStatus, progressBar, formatMetric } from '../lib/display.js';
import { loadConfig } from '../lib/config.js';
import * as display from '../lib/display.js';

export async function monitorCommand(name) {
  const job = findJob(name);
  if (!job) {
    display.error(`Job "${name}" not found.`);
    process.exit(1);
  }

  const config = loadConfig();
  const interval = (config.defaultCheckInterval || 10) * 1000;

  console.log(chalk.cyan.bold(`\n  Monitoring: ${name}`));
  console.log(chalk.gray(`  Host: ${job.host}  |  Log: ${job.logPath}`));
  console.log(chalk.gray(`  Refreshing every ${interval / 1000}s  |  Press Ctrl+C to stop\n`));

  // Handle graceful exit
  process.on('SIGINT', () => {
    console.log(chalk.gray('\n  Stopped monitoring.\n'));
    process.exit(0);
  });

  async function refresh() {
    const { lines, error: logError } = readLogTail(job, 100);

    // Move cursor up to overwrite previous output
    if (refresh.hasPrinted) {
      process.stdout.write(`\x1b[${refresh.lineCount}A\x1b[0J`);
    }

    const outputLines = [];
    const push = (line) => outputLines.push(line);

    push(chalk.gray('  ─'.repeat(20)));
    push(`  ${chalk.gray('Updated:')} ${dayjs().format('HH:mm:ss')}`);

    if (logError) {
      push(`  ${chalk.red('Error:')} ${logError}`);
      push(`  ${chalk.yellow('Using cached data...')}`);
      push('');
    } else {
      const metrics = parseMetrics(lines);
      const isAlive = checkProcessAlive(job);
      let status = detectStatus(lines);
      if (!isAlive && status === 'running') status = 'done';

      updateJob(name, {
        status,
        lastChecked: dayjs().toISOString(),
        lastMetrics: metrics,
        cachedStatus: status,
      });

      push(`  ${chalk.gray('Status:')}  ${formatStatus(status)}`);

      const metricsLine = [
        formatMetric('Step', metrics.step, 'white'),
        formatMetric('Epoch', metrics.epoch, 'white'),
        formatMetric('Loss', metrics.loss, 'yellow'),
        formatMetric('LR', metrics.lr, 'cyan'),
        formatMetric('Speed', metrics.speed, 'magenta'),
        formatMetric('ETA', metrics.eta, 'green'),
      ].filter(Boolean);

      if (metricsLine.length > 0) {
        push(`  ${metricsLine.join('  ')}`);
      }

      if (metrics.step && metrics.totalSteps) {
        push(`  ${progressBar(metrics.step, metrics.totalSteps, 40)}`);
      }

      push('');

      const metricLines = getMetricLines(lines, 5);
      if (metricLines.length > 0) {
        push(chalk.gray('  Recent output:'));
        for (const ml of metricLines) {
          push(chalk.gray('  │ ') + ml.trim());
        }
      }

      push('');

      // If done or error, stop monitoring
      if (status === 'done') {
        push(chalk.blue.bold('  Training complete.'));
        push('');
        for (const l of outputLines) console.log(l);
        process.exit(0);
      }
      if (status === 'error') {
        push(chalk.red.bold('  Training encountered an error.'));
        // Show last few lines for debugging
        const lastLines = lines.slice(-5);
        for (const l of lastLines) {
          push(chalk.red('  │ ') + l.trim());
        }
        push('');
        for (const l of outputLines) console.log(l);
        process.exit(1);
      }
    }

    for (const l of outputLines) console.log(l);
    refresh.lineCount = outputLines.length;
    refresh.hasPrinted = true;
  }

  refresh.hasPrinted = false;
  refresh.lineCount = 0;

  // Initial fetch
  await refresh();

  // Periodic refresh
  setInterval(refresh, interval);
}

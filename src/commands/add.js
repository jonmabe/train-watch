import { createInterface } from 'node:readline';
import chalk from 'chalk';
import dayjs from 'dayjs';
import { addJob, findJob } from '../lib/jobs.js';
import { loadConfig } from '../lib/config.js';
import * as display from '../lib/display.js';

function prompt(rl, question, defaultVal) {
  const suffix = defaultVal ? ` ${chalk.gray(`(${defaultVal})`)}` : '';
  return new Promise((resolve) => {
    rl.question(chalk.cyan('  ? ') + question + suffix + ' ', (answer) => {
      resolve(answer.trim() || defaultVal || '');
    });
  });
}

export async function addCommand() {
  display.header('Register New Training Job');

  const config = loadConfig();
  const knownHosts = config.knownHosts || [];

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const name = await prompt(rl, 'Job name:');
    if (!name) {
      display.error('Job name is required');
      rl.close();
      return;
    }

    if (findJob(name)) {
      display.error(`Job "${name}" already exists. Use a different name.`);
      rl.close();
      return;
    }

    let hostHint = '';
    if (knownHosts.length > 0) {
      hostHint = ` [known: ${knownHosts.join(', ')}]`;
    }
    const host = await prompt(rl, `Host${hostHint}:`, 'local');

    const logPath = await prompt(rl, 'Log file path:');
    if (!logPath) {
      display.error('Log file path is required');
      rl.close();
      return;
    }

    const description = await prompt(rl, 'Description (optional):');

    const job = {
      name,
      host,
      logPath,
      description: description || '',
      status: 'unknown',
      addedAt: dayjs().toISOString(),
      lastChecked: null,
      lastMetrics: null,
      cachedStatus: null,
    };

    addJob(job);

    console.log();
    display.success(`Job "${chalk.bold(name)}" registered`);
    display.kvLine('Host', host);
    display.kvLine('Log path', logPath);
    if (description) display.kvLine('Description', description);
    console.log();
  } finally {
    rl.close();
  }
}

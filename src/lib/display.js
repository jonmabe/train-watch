import chalk from 'chalk';

/**
 * Format a status string with color.
 */
export function formatStatus(status) {
  switch (status) {
    case 'running':
      return chalk.green.bold('● running');
    case 'done':
      return chalk.blue.bold('✓ done');
    case 'error':
      return chalk.red.bold('✗ error');
    case 'offline':
      return chalk.yellow('◌ offline');
    case 'unknown':
      return chalk.gray('? unknown');
    default:
      return chalk.gray(status || 'unknown');
  }
}

/**
 * Render a simple progress bar.
 */
export function progressBar(current, total, width = 30) {
  if (!current || !total || total === 0) return '';
  const pct = Math.min(current / total, 1);
  const filled = Math.round(pct * width);
  const empty = width - filled;
  const bar = chalk.green('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
  return `${bar} ${(pct * 100).toFixed(1)}%`;
}

/**
 * Format a metric value with label.
 */
export function formatMetric(label, value, color = 'white') {
  if (value === null || value === undefined) return '';
  return `${chalk.gray(label + ':')} ${chalk[color](value)}`;
}

/**
 * Print a section header.
 */
export function header(text) {
  console.log();
  console.log(chalk.bold.cyan(`  ${text}`));
  console.log(chalk.gray('  ' + '─'.repeat(text.length + 4)));
}

/**
 * Print a key-value pair.
 */
export function kvLine(key, value, indent = 4) {
  console.log(' '.repeat(indent) + chalk.gray(key.padEnd(14)) + ' ' + value);
}

/**
 * Print an error message.
 */
export function error(msg) {
  console.error(chalk.red.bold('  Error: ') + chalk.red(msg));
}

/**
 * Print a success message.
 */
export function success(msg) {
  console.log(chalk.green.bold('  ✓ ') + msg);
}

/**
 * Print an info message.
 */
export function info(msg) {
  console.log(chalk.blue('  ℹ ') + msg);
}

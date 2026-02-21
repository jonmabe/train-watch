import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadConfig } from './config.js';

/**
 * Check if a host is reachable via SSH (fast check with short timeout).
 */
export function isHostReachable(host) {
  try {
    execSync(
      `ssh -o ConnectTimeout=3 -o BatchMode=yes ${host} echo ok 2>/dev/null`,
      { timeout: 5000, stdio: 'pipe' },
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Read the last N lines of a log file, either local or via SSH.
 * Returns { lines: string[], error: string|null }
 */
export function readLogTail(job, numLines = 50) {
  const { host, logPath } = job;

  try {
    let output;
    if (host === 'local' || host === 'localhost') {
      output = readFileSync(logPath, 'utf-8');
      const allLines = output.split('\n');
      return { lines: allLines.slice(-numLines), error: null };
    }

    const config = loadConfig();
    const target = config.sshUser ? `${config.sshUser}@${host}` : host;
    output = execSync(
      `ssh -o ConnectTimeout=5 -o BatchMode=yes ${target} "tail -n ${numLines} ${logPath}" 2>/dev/null`,
      { timeout: 15000, stdio: 'pipe' },
    ).toString();

    return { lines: output.split('\n'), error: null };
  } catch (err) {
    return { lines: [], error: `Failed to read logs from ${host}: ${err.message}` };
  }
}

/**
 * Check if a remote process is still running by looking for the log file
 * being recently modified.
 */
export function checkProcessAlive(job) {
  const { host, logPath } = job;
  try {
    if (host === 'local' || host === 'localhost') {
      // Check if file was modified in last 5 minutes
      execSync(`find "${logPath}" -mmin -5 2>/dev/null | grep -q .`, {
        timeout: 5000,
        stdio: 'pipe',
      });
      return true;
    }

    const config = loadConfig();
    const target = config.sshUser ? `${config.sshUser}@${host}` : host;
    execSync(
      `ssh -o ConnectTimeout=5 -o BatchMode=yes ${target} "find '${logPath}' -mmin -5 2>/dev/null | grep -q ."`,
      { timeout: 10000, stdio: 'pipe' },
    );
    return true;
  } catch {
    return false;
  }
}

import { homedir } from 'node:os';
import { join } from 'node:path';

export const DATA_DIR = join(homedir(), '.train-watch');
export const JOBS_FILE = join(DATA_DIR, 'jobs.json');
export const CONFIG_FILE = join(DATA_DIR, 'config.json');

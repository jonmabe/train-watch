import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { DATA_DIR, CONFIG_FILE } from './paths.js';

const DEFAULT_CONFIG = {
  sshUser: null,
  knownHosts: [],
  defaultCheckInterval: 10,
};

export function ensureDataDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadConfig() {
  ensureDataDir();
  if (!existsSync(CONFIG_FILE)) {
    writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
    return { ...DEFAULT_CONFIG };
  }
  const raw = readFileSync(CONFIG_FILE, 'utf-8');
  return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
}

export function saveConfig(config) {
  ensureDataDir();
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

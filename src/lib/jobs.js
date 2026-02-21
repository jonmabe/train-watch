import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { JOBS_FILE } from './paths.js';
import { ensureDataDir } from './config.js';

export function loadJobs() {
  ensureDataDir();
  if (!existsSync(JOBS_FILE)) {
    writeFileSync(JOBS_FILE, '[]');
    return [];
  }
  const raw = readFileSync(JOBS_FILE, 'utf-8');
  return JSON.parse(raw);
}

export function saveJobs(jobs) {
  ensureDataDir();
  writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2));
}

export function findJob(name) {
  const jobs = loadJobs();
  return jobs.find((j) => j.name === name);
}

export function addJob(job) {
  const jobs = loadJobs();
  if (jobs.find((j) => j.name === job.name)) {
    throw new Error(`Job "${job.name}" already exists`);
  }
  jobs.push(job);
  saveJobs(jobs);
  return job;
}

export function updateJob(name, updates) {
  const jobs = loadJobs();
  const idx = jobs.findIndex((j) => j.name === name);
  if (idx === -1) throw new Error(`Job "${name}" not found`);
  jobs[idx] = { ...jobs[idx], ...updates };
  saveJobs(jobs);
  return jobs[idx];
}

export function removeJob(name) {
  const jobs = loadJobs();
  const idx = jobs.findIndex((j) => j.name === name);
  if (idx === -1) throw new Error(`Job "${name}" not found`);
  const [removed] = jobs.splice(idx, 1);
  saveJobs(jobs);
  return removed;
}

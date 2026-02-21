/**
 * Parse training metrics from log lines.
 * Handles common formats: tqdm, PyTorch Lightning, HuggingFace Transformers,
 * and generic key=value patterns.
 */

const PATTERNS = {
  // step/iteration: "Step 1500", "step: 1500", "global_step=1500", "Iteration 500"
  step: [
    /(?:step|global_step|iteration)\s*[=:]\s*([\d,]+)/i,
    /(?:Step|Iteration)\s+([\d,]+)/,
    /(\d+)\/(\d+)\s*\[/,  // tqdm style: 1500/10000 [
  ],
  // epoch: "Epoch 3", "epoch: 3/10", "Epoch 3/10"
  epoch: [
    /[Ee]poch\s*[=:]\s*(\d+(?:\.\d+)?)/,
    /[Ee]poch\s+(\d+(?:\.\d+)?)/,
  ],
  // total steps (for progress calculation)
  totalSteps: [
    /(\d+)\/(\d+)\s*\[/,  // tqdm: current/total [
    /(?:total_steps|max_steps|num_steps)\s*[=:]\s*([\d,]+)/i,
  ],
  // loss: "loss: 0.234", "loss=0.234", "train_loss: 0.234"
  loss: [
    /(?:train_?)?loss\s*[=:]\s*([\d.]+(?:e[+-]?\d+)?)/i,
    /\bloss\b.*?([\d.]+(?:e[+-]?\d+)?)/i,
  ],
  // learning rate
  lr: [
    /(?:lr|learning_rate)\s*[=:]\s*([\d.]+(?:e[+-]?\d+)?)/i,
  ],
  // ETA: "ETA: 02:30:00", "eta 1h30m", "remaining: 5400s"
  eta: [
    /[Ee][Tt][Aa]\s*[=:]\s*([^\s,}]+)/,
    /(?:remaining|time_left)\s*[=:]\s*([^\s,}]+)/i,
    /(\d+:\d+:\d+)\s*$/,
  ],
  // speed: "3.5 it/s", "0.28 s/it", "3.5 samples/s"
  speed: [
    /([\d.]+)\s*(?:it|samples?)\/s/i,
    /([\d.]+)\s*s\/(?:it|step)/i,
  ],
  // GPU memory
  gpuMem: [
    /(?:gpu_?mem|vram|memory)\s*[=:]\s*([\d.]+\s*(?:GB|MB|GiB|MiB))/i,
  ],
  // accuracy / eval metrics
  accuracy: [
    /(?:accuracy|acc|eval_accuracy)\s*[=:]\s*([\d.]+)/i,
  ],
};

/**
 * Extract the first match from a line for a given pattern set.
 */
function extractFirst(line, patterns) {
  for (const pattern of patterns) {
    const match = line.match(pattern);
    if (match) return match;
  }
  return null;
}

/**
 * Parse metrics from an array of log lines.
 * Scans from the end (most recent) and returns the latest values found.
 */
export function parseMetrics(lines) {
  const metrics = {
    step: null,
    totalSteps: null,
    epoch: null,
    loss: null,
    lr: null,
    eta: null,
    speed: null,
    gpuMem: null,
    accuracy: null,
  };

  // Track which metrics we've found (scan from end for most recent)
  const found = new Set();

  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (found.size === Object.keys(metrics).length) break;

    // Step / total
    if (!found.has('step')) {
      const m = extractFirst(line, PATTERNS.step);
      if (m) {
        if (m[2]) {
          // tqdm style current/total
          metrics.step = parseInt(m[1].replace(/,/g, ''), 10);
          metrics.totalSteps = parseInt(m[2].replace(/,/g, ''), 10);
          found.add('step');
          found.add('totalSteps');
        } else {
          metrics.step = parseInt(m[1].replace(/,/g, ''), 10);
          found.add('step');
        }
      }
    }

    if (!found.has('totalSteps')) {
      const m = extractFirst(line, PATTERNS.totalSteps);
      if (m && m[2]) {
        metrics.totalSteps = parseInt(m[2].replace(/,/g, ''), 10);
        found.add('totalSteps');
      }
    }

    for (const key of ['epoch', 'loss', 'lr', 'eta', 'speed', 'gpuMem', 'accuracy']) {
      if (!found.has(key)) {
        const m = extractFirst(line, PATTERNS[key]);
        if (m) {
          metrics[key] = m[1];
          found.add(key);
        }
      }
    }
  }

  return metrics;
}

/**
 * Detect training status from log content.
 * Returns 'running' | 'done' | 'error' | 'unknown'
 */
export function detectStatus(lines) {
  // Check last ~10 lines for completion/error signals
  const tail = lines.slice(-10);
  const tailText = tail.join('\n').toLowerCase();

  if (/error|exception|traceback|failed|oom|killed|segfault/i.test(tailText)) {
    // Check if it's just a warning, not a fatal error
    if (/fatal|traceback|killed|oom|segmentation/i.test(tailText)) {
      return 'error';
    }
  }

  if (/training complete|training finished|done|saved model|best model|finished training/i.test(tailText)) {
    return 'done';
  }

  if (/saving checkpoint|step|epoch|loss|training/i.test(tailText)) {
    return 'running';
  }

  return 'unknown';
}

/**
 * Extract the last N lines that contain metric data.
 */
export function getMetricLines(lines, count = 5) {
  const metricPattern = /(?:step|epoch|loss|lr|accuracy|acc|eval)/i;
  const metricLines = lines.filter((l) => metricPattern.test(l) && l.trim());
  return metricLines.slice(-count);
}

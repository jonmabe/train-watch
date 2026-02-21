# train-watch

CLI tool for monitoring ML training jobs across multiple SSH hosts.

## Features

- 📊 Track training jobs on local or remote machines (SSH)
- 🔍 Smart log parsing for tqdm, PyTorch Lightning, Transformers
- 📈 Extract metrics: step, epoch, loss, learning rate, speed, ETA, GPU memory, accuracy
- 🎯 Live monitoring with auto-refresh
- 💾 Persistent job registry with status tracking
- 🎨 Beautiful CLI with colors, tables, and progress bars
- ⚡ Quick batch status checks across all jobs

## Install

```bash
npm install -g .
```

## Quick Start

```bash
# Register a new training job
train-watch add

# List all jobs
train-watch list

# Check detailed status
train-watch status my-model

# Live monitoring (refreshes every 10s)
train-watch monitor my-model

# Tail the log file
train-watch logs my-model

# Quick check all jobs
train-watch check

# Remove a job
train-watch remove my-model
```

## Commands

### `train-watch add`

Interactive prompts to register a new training job:
- Job name (unique identifier)
- Host (local or SSH hostname like `darktower`, `greytower`)
- Log file path (absolute path on the host)
- Optional description

### `train-watch list`

Shows all registered jobs in a table:
- Status (🟢 running, ✅ done, ❌ error, ⏸️ stopped, ⏳ pending)
- Host
- Last check time
- Description

### `train-watch status <name>`

Detailed status for a single job:
- Current step/epoch
- Loss value
- Learning rate
- Training speed (it/s, steps/s)
- ETA
- GPU memory usage
- Accuracy/metrics
- Progress bar (if total steps detected)

### `train-watch monitor <name>`

Live monitoring with auto-refresh every 10 seconds. Updates in-place showing current metrics and progress.

### `train-watch logs <name>`

Tail the last 20 lines from the training log file.

### `train-watch check`

Batch check all registered jobs, update their statuses, and show a summary table.

### `train-watch remove <name>`

Remove a job from the registry (with confirmation prompt).

## Configuration

Jobs are stored in `~/.train-watch/jobs.json`
Config (if needed) in `~/.train-watch/config.json`

## Log Parsing

The tool automatically parses common training log formats:

**tqdm format:**
```
1500/10000 [15%] loss: 2.34, lr: 0.0001, eta: 2:30:45
```

**Key=value format:**
```
step=1500 loss=2.34 lr=0.0001 speed=3.2it/s
```

**Colon format:**
```
Step: 1500, Loss: 2.34, LR: 0.0001
```

Metrics extracted:
- Step/iteration number
- Epoch number
- Loss value
- Learning rate
- Training speed (it/s, steps/s)
- ETA (estimated time remaining)
- GPU memory usage
- Accuracy/validation metrics

## SSH Support

For remote jobs, specify the hostname (must be configured in `~/.ssh/config`):

```bash
Host darktower
  HostName 192.168.1.75
  User marvin
```

The tool uses `ssh <host> tail -n N <path>` to read logs remotely.

## Examples

**Monitor a local job:**
```bash
train-watch add
# Name: llama-finetune
# Host: local
# Log path: /home/user/training/llama/train.log
# Description: LLaMA 7B finetuning on custom dataset
```

**Monitor a remote job:**
```bash
train-watch add
# Name: bert-large
# Host: darktower
# Log path: /opt/training/bert-large/train.log
# Description: BERT large on RTX 5090
```

**Check all jobs at once:**
```bash
train-watch check
```

## License

MIT

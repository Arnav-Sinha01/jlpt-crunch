// npm run build-listening-audio: script → audio (edge-tts, in pipeline/.venv) → merge timings into listening.json
// One-time setup: python -m venv pipeline/.venv && pipeline/.venv/Scripts/python -m pip install edge-tts (ffmpeg on PATH)
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const py = [path.join(root, 'pipeline/.venv/Scripts/python.exe'), path.join(root, 'pipeline/.venv/bin/python')].find((p) => fs.existsSync(p));
if (!py) { console.error('pipeline/.venv not found: python -m venv pipeline/.venv && <venv python> -m pip install edge-tts'); process.exit(1); }
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', cwd: root, shell: process.platform === 'win32' && cmd === 'npx' });
run('npx', ['tsx', 'pipeline/build-listening.ts']);
run(py, ['pipeline/build-listening-audio.py', ...process.argv.slice(2)]);
run('npx', ['tsx', 'pipeline/build-listening.ts']);

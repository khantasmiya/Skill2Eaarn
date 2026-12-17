import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const REQUIREMENTS_PATH = path.join(ROOT_DIR, 'requirements.txt');

function hasNumpy() {
  const probe = spawnSync('python3', ['-c', 'import numpy; print(numpy.__version__)'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
  if (probe.status === 0) {
    return probe.stdout.trim();
  }
  return null;
}

function main() {
  if (!fs.existsSync(REQUIREMENTS_PATH)) {
    throw new Error(`Missing requirements.txt at ${REQUIREMENTS_PATH}`);
  }

  const existing = hasNumpy();
  if (existing) {
    console.log(`[python-deps] NumPy ${existing} is already installed.`);
    return;
  }

  console.log('[python-deps] Installing Python dependencies from requirements.txt...');

  const attempts = [
    ['-m', 'pip', 'install', '--no-cache-dir', '--break-system-packages', '-r', REQUIREMENTS_PATH],
    ['-m', 'pip', 'install', '--no-cache-dir', '--user', '-r', REQUIREMENTS_PATH],
    ['-m', 'pip', 'install', '--no-cache-dir', '-r', REQUIREMENTS_PATH],
  ];

  let installed = false;
  let lastError = '';
  for (const args of attempts) {
    try {
      execFileSync('python3', args, { stdio: 'inherit' });
      installed = true;
      break;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  if (!installed) {
    console.warn(
      `[python-deps] Warning: could not install Python dependencies via pip (${lastError}). NumPy must be available in the runtime environment for /api/match.`
    );
    return;
  }

  const verified = hasNumpy();
  if (!verified) {
    throw new Error('pip finished but python3 still cannot import numpy.');
  }
  console.log(`[python-deps] Installed NumPy ${verified} from requirements.txt.`);
}

main();

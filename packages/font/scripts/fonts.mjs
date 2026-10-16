// Builds or checks the icon fonts (scripts/fonts/*.py) in a private Python venv.
//
//   node scripts/fonts.mjs build [--styles fill,outline] [--no-write-codepoints]   -> dist/
//   node scripts/fonts.mjs check
//
// Needs Python 3.10+ ("py" on Windows, "python3" elsewhere). The first run creates .venv-fonts and
// installs scripts/fonts/requirements.txt; it reinstalls when that file changes.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const pkgDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const iconsDir = path.resolve(pkgDir, '../../icons');
const scriptsDir = path.join(pkgDir, 'scripts/fonts');
const venv = path.join(pkgDir, '.venv-fonts');
const venvPython = path.join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' }, ...opts });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function findPython() {
  const candidates = process.platform === 'win32' ? [['py', ['-3']], ['python', []]] : [['python3', []], ['python', []]];
  for (const [cmd, pre] of candidates) {
    const r = spawnSync(cmd, [...pre, '-c', 'import sys; assert sys.version_info >= (3, 10)'], { stdio: 'ignore' });
    if (r.status === 0) return [cmd, pre];
  }
  console.error('✖ Python 3.10+ not found. Install it (winget install Python.Python.3.14) and run again.');
  process.exit(1);
}

function ensureVenv() {
  const requirements = readFileSync(path.join(scriptsDir, 'requirements.txt'), 'utf8');
  const stamp = path.join(venv, 'requirements.stamp');
  if (existsSync(stamp) && readFileSync(stamp, 'utf8') === requirements) return;
  if (!existsSync(venvPython)) {
    const [cmd, pre] = findPython();
    console.log('Creating .venv-fonts …');
    run(cmd, [...pre, '-m', 'venv', venv]);
  }
  run(venvPython, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '-r', path.join(scriptsDir, 'requirements.txt')]);
  writeFileSync(stamp, requirements);
}

const [command = 'build', ...rest] = process.argv.slice(2);
ensureVenv();
const fontsDir = path.join(pkgDir, 'dist');
if (command === 'build') {
  const { version } = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  run(venvPython, [path.join(scriptsDir, 'build_fonts.py'), iconsDir, fontsDir, '--version', version, ...rest]);
} else if (command === 'check') {
  run(venvPython, [path.join(scriptsDir, 'check_fonts.py'), iconsDir, fontsDir], { cwd: scriptsDir });
} else {
  console.error(`unknown command "${command}" (build | check)`);
  process.exit(1);
}

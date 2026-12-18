/*
MIT License

Copyright (c) 2026 kamalyoussef84-droid

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import { existsSync } from 'node:fs';
import { lstat, mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const mode = args[0];
if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error('Brief Review requires Node.js 22 or later.');
  process.exit(1);
}
if (process.env.BRIEF_REVIEW_ACTIVE === '1') {
  console.error('A reviewer cannot launch another Brief Review run.');
  process.exit(1);
}
process.env.BRIEF_REVIEW_ACTIVE = '1';

async function localOutput() {
  const path = resolve('.brief-review');
  await mkdir(path, { recursive: true, mode: 0o700 });
  const dir = await lstat(path);
  if (!dir.isDirectory() || dir.isSymbolicLink()) throw new Error('Use a regular review directory.');
  const ignore = join(path, '.gitignore');
  try {
    await writeFile(ignore, '*\n', { flag: 'wx', mode: 0o600 });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
  return path;
}

if (process.platform === 'win32') {
  const home = homedir();
  const portable = {
    RELAY_CODEX_BIN: join(home,'.codex','packages','standalone','current','bin','codex.exe'),
    RELAY_CLAUDE_BIN: join(home,'.local','bin','claude.exe')
  };
  for (const [key, file] of Object.entries(portable)) {
    if (!process.env[key] && existsSync(file)) process.env[key] = file;
  }
}
if (process.env.VIRTUAL_ENV && isAbsolute(process.env.VIRTUAL_ENV) && !process.env.RELAY_PYTHON) {
  const py = join(process.env.VIRTUAL_ENV, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  if (existsSync(py)) process.env.RELAY_PYTHON = py;
}

if (!process.env.RELAY_PYTHON) {
  const py = join(homedir(), '.claude-codex-review', '.venv',
    process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  if (existsSync(py)) process.env.RELAY_PYTHON = py;
}
if (process.platform === 'win32' && !process.env.RELAY_PYTHON
    && /[\\/]OpenAI\.CodexPrimaryRuntime\.[^\\/]+[\\/]dependencies[\\/]node[\\/]bin[\\/]node\.exe$/i.test(process.execPath)) {
  const py = resolve(process.execPath,'..','..','..','python','python.exe');
  if (existsSync(py)) process.env.RELAY_PYTHON = py;
}

if (mode === 'init') {
  if (args.length !== 1) {
    console.error('Use init without additional arguments.');
    process.exitCode = 1;
  } else {
    console.log('Local workspace: ' + await localOutput());
  }
} else {
  const explicitOut = args.some(a => a === '--out' || a.startsWith('--out='));
  const writes = ['review','showcase','demo'].includes(mode)
    || (['ask','discuss'].includes(mode) && args.includes('--live'));
  if (writes && !explicitOut && !args.includes('--help') && !args.includes('-h')) {
    process.argv.splice(3, 0, '--out', await localOutput());
  }
  if (mode === 'doctor' && args.length === 1) {
    console.log('Claude + Codex Review');
    const python = process.env.RELAY_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
    const status = spawnSync(python, ['-I','-c',
      'import pypdfium2 as pdf, PIL; print("pypdfium2",pdf.PYPDFIUM_INFO,"| Pillow",PIL.__version__)'],
      { encoding:'utf8', windowsHide:true, shell:false, timeout:12000 });
    if (status.status === 0) console.log('Renderer: ' + status.stdout.trim());
    else {
      console.error('Document renderer unavailable. Set RELAY_PYTHON to an absolute Python path with the packages in scripts/engine/requirements.txt.');
      process.exitCode = 1;
    }
  }
  await import('./engine/relay.mjs');
}

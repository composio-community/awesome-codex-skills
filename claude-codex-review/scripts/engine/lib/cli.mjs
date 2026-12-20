import { spawn, spawnSync } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { mkdtemp, readFile, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, delimiter, isAbsolute } from 'node:path';
const names = {codex:'Codex', claude:'Claude'};

const maxStream = 2 * 1024 * 1024;
const maxReply = 24 * 1024;

function executable(path) {
  try { accessSync(path, constants.X_OK); return true; } catch { return false; }
}

// Do not pass a shell command string or execute .cmd shims. Windows npm
// installs can be run directly through Node if the package entry exists.
export function locate(provider, env = process.env, platform = process.platform) {
  if (!Object.hasOwn(names, provider)) throw new Error('Unknown reviewer');
  const key = 'RELAY_' + provider.toUpperCase() + '_BIN';
  const pinned = env[key];
  const win = platform === 'win32';
  if (pinned) {
    if (!isAbsolute(pinned) || (win && !/\.exe$/i.test(pinned)) || !executable(pinned))
      throw new Error(key + ' must point to an executable using its absolute path.');
    return [pinned];
  }
  const directories = (env.PATH || env.Path || '').split(delimiter)
    .map(x => x.replace(/^"(.*)"$/, '$1')).filter(isAbsolute);
  for (const dir of directories) {
    const file = join(dir, provider + (win ? '.exe' : ''));
    if (executable(file)) return [file];
    if (win) {
      const entry = provider === 'codex' ? '@openai/codex/bin/codex.js' : '@anthropic-ai/claude-code/cli.js';
      const script = join(dir, 'node_modules', entry);
      if (executable(script)) return [process.execPath, script];
    }
  }
  throw new Error(names[provider] + ' CLI was not found. Check PATH or set ' + key + '.');
}

export function codexArguments(output) {
  return [
    '-a', 'never', 'exec', '--sandbox', 'read-only', '--ignore-user-config',
    '--ephemeral', '--skip-git-repo-check', '--disable', 'shell_tool',
    '--disable', 'unified_exec', '--disable', 'apps', '--disable', 'hooks',
    '--disable', 'multi_agent', '-c', 'web_search="disabled"', '-o', output, '-'
  ];
}

export function reason(message, provider='codex') {
  if (/rate.limit|usage limit|quota|out of credits|429|hit your limit/i.test(message))
    return 'Usage limit reached. Check quota and retry later.';
  if (/unauthoriz|not logged|sign in|login|authentication|api.key|401/i.test(message))
    return 'Authentication failed. Sign in through the reviewer CLI.';
  if (/unexpected argument|unknown (option|flag|feature)|unrecognized (option|flag|argument)/i.test(message))
    return provider === 'codex'
      ? 'Unsupported Codex CLI option. Run codex --version. Update Codex CLI (tested baseline 0.173.0) and restart the connector.'
      : 'Unsupported Claude Code option. Check claude --version and update Claude Code.';
  return 'Review failed. Check CLI setup, sign-in and connectivity.';
}

// A package launcher may have spawned a native worker. Target only this call.
function stopTree(child) {
  const pid = child.pid;
  if (!pid || child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32') {
    const file = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
    const result = spawnSync(file, ['/PID', String(pid), '/T', '/F'], {
      shell:false, windowsHide:true, stdio:'ignore', timeout:3000
    });
    if (result.status === 0) return;
  } else {
    try { process.kill(-pid, 'SIGKILL'); return; }
    catch { /* Fall back to the direct child if the process group is unavailable. */ }
  }
  child.kill('SIGKILL');
}

export function runProcess(command, args, input, cwd, timeoutMs, signal, provider='codex') {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('Interrupted.'));
    const [file, ...prefix] = command;
    const child = spawn(file, [...prefix, ...args], {
      shell: false, windowsHide: true, detached: process.platform !== 'win32', cwd, stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, BRIEF_REVIEW_ACTIVE: '1', NO_COLOR: '1',
        ...(provider === 'claude' ? { CLAUDE_CODE_SKIP_PROMPT_HISTORY: '1' } : {}) }
    });
    let size = 0, failure;
    const out = [], err = [];
    function stop(message) {
      if (!failure) {
        failure = message;
        stopTree(child);
        child.stdout.destroy();
        child.stderr.destroy();
        child.stdin.destroy();
      }
    }
    const abort = () => stop('Interrupted.');
    const timer = setTimeout(() => stop('Reviewer timed out.'), timeoutMs);
    signal?.addEventListener('abort', abort, { once: true });
    for (const [stream, chunks] of [[child.stdout, out], [child.stderr, err]]) {
      stream.on('data', chunk => {
        size += chunk.length;
        if (size > maxStream) stop('Reviewer output too large.');
        else chunks.push(chunk);
      });
      stream.on('error', () => stop('Could not read the reviewer output.'));
    }
    child.once('error', () => { failure ||= 'Could not start the CLI. Check its installation.'; });
    let inputFailed = false;
    child.stdin.on('error', () => { inputFailed = true; });
    child.once('close', code => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      if (failure) return reject(new Error(failure));
      const stdout = Buffer.concat(out).toString('utf8');
      if (code !== 0) return reject(new Error(reason(Buffer.concat(err).toString('utf8') + stdout, provider)));
      if (inputFailed) return reject(new Error('Reviewer closed its input early.'));
      resolve(stdout);
    });
    child.stdin.end(input, 'utf8');
  });
}

export function checkReply(answer) {
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty reviewer response.');
  if (Buffer.byteLength(answer) > maxReply) throw new Error('Response exceeds 24 KiB.');
  return answer;
}

// The desktop connector only needs the text path. The document engine can
// prepare additional verified inputs in the same temporary directory.
export async function runCodex(prompt, {command, signal, timeoutMs, prepare}) {
  const cwd = await mkdtemp(join(tmpdir(), 'review-relay-'));
  const output = join(cwd, 'reply.txt');
  const shape = join(cwd, 'response.json');
  try {
    const args = codexArguments(output);
    if (prepare) await prepare(args, shape);
    await runProcess(command, args, prompt, cwd, timeoutMs, signal);
    let answer;
    try { answer = await readFile(output, 'utf8'); }
    catch { throw new Error('Codex returned no final message.'); }
    return checkReply(answer);
  } finally {
    await unlink(output).catch(() => {});
    if (prepare) await unlink(shape).catch(() => {});
    await rmdir(cwd).catch(() => {});
  }
}

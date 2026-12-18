import { spawn } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { mkdtemp, readFile, writeFile, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, delimiter, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { names } from './review.mjs';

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

export function argumentsFor(provider, output) {
  if (provider === 'claude') return [
    '-p', '--safe-mode', '--tools', '', '--strict-mcp-config',
    '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json'
  ];
  if (provider !== 'codex') throw new Error('Unknown reviewer');
  return [
    '-a', 'never', 'exec', '--sandbox', 'read-only', '--ignore-user-config',
    '--ephemeral', '--skip-git-repo-check', '--disable', 'shell_tool',
    '--disable', 'unified_exec', '--disable', 'apps', '--disable', 'hooks',
    '--disable', 'multi_agent', '-c', 'web_search="disabled"', '-o', output, '-'
  ];
}

function reason(message) {
  if (/rate.limit|usage limit|quota|out of credits|429|hit your limit/i.test(message))
    return 'Usage limit reached. Check quota and retry later.';
  if (/unauthoriz|not logged|sign in|login|authentication|api.key|401/i.test(message))
    return 'Authentication failed. Sign in through the reviewer CLI.';
  if (/unexpected argument|unknown (option|flag|feature)|unrecognized option/i.test(message))
    return 'Unsupported option. Check the CLI version with doctor.';
  return 'Review failed. Check CLI setup, sign-in and connectivity.';
}

export function runProcess(command, args, input, cwd, timeoutMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('Interrupted.'));
    const [file, ...prefix] = command;
    const child = spawn(file, [...prefix, ...args], {
      shell: false, windowsHide: true, cwd, stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, CLAUDE_CODE_SKIP_PROMPT_HISTORY: '1', NO_COLOR: '1' }
    });
    let size = 0, failure;
    const out = [], err = [];
    function stop(message) {
      if (!failure) {
        failure = message;
        child.kill('SIGKILL');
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
      if (code !== 0) return reject(new Error(reason(Buffer.concat(err).toString('utf8') + stdout)));
      if (inputFailed) return reject(new Error('Reviewer closed its input early.'));
      resolve(stdout);
    });
    child.stdin.end(input, 'utf8');
  });
}

export function imageRequest(provider, args, prompt, images) {
  if (!images.length) return {args, input:prompt};
  if (provider === 'codex') {
    const flags=images.flatMap(img=>['--image',img.path]);
    return {args:[...args.slice(0,-1),...flags,'-'], input:prompt};
  }
  const content=[{type:'text',text:prompt}];
  for (const img of images) {
    content.push({type:'text',text:'View '+img.id});
    content.push({type:'image',source:{type:'base64',media_type:'image/png',data:img.data}});
  }
  return {
    args:[...args.map(x=>x==='json'?'stream-json':x),'--verbose','--input-format','stream-json'],
    input:JSON.stringify({type:'user',message:{role:'user',content}})+'\n'
  };
}

export async function invoke(provider, prompt, {
  command = locate(provider), timeoutMs = 180000, signal, version = false, images = [], schema
} = {}) {
  const cwd = await mkdtemp(join(tmpdir(), 'review-relay-'));
  const output = join(cwd, 'reply.txt');
  const shape = join(cwd, 'response.json');
  try {
    for(const img of images) {
      const digest=createHash('sha256').update(await readFile(img.path)).digest('hex');
      if (digest!==img.sha256) throw new Error('A generated view has changed. Start a new review.');
    }
    const {args,input}=version ? {args:['--version'],input:''}
      : imageRequest(provider,argumentsFor(provider,output),prompt,images);
    if (schema && provider==='codex' && !version) {
      await writeFile(shape,JSON.stringify(schema),{mode:0o600});
      args.splice(args.length-1,0,'--output-schema',shape);
    }
    const stdout = await runProcess(command, args, input, cwd, timeoutMs, signal);
    if (version) {
      const match = stdout.match(/\b\d+\.\d+\.\d+(?:-[\w.-]+)?\b/);
      if (!match) throw new Error('Unrecognized version.');
      return match[0];
    }
    let answer;
    if (provider === 'codex') {
      try { answer = await readFile(output, 'utf8'); }
      catch { throw new Error('Codex returned no final message.'); }
    } else {
      let envelope;
      try {
        envelope = images.length
          ? stdout.trim().split(/\r?\n/).map(x=>JSON.parse(x)).findLast(x=>x.type==='result')
          : JSON.parse(stdout);
        if (!envelope) throw new Error();
      }
      catch { throw new Error('Claude returned invalid JSON.'); }
      if (envelope.is_error || envelope.subtype !== 'success')
        throw new Error(reason(String(envelope.result || '')));
      answer = envelope.result;
    }
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty reviewer response.');
    if (Buffer.byteLength(answer) > maxReply) throw new Error('Response exceeds 24 KiB.');
    return answer;
  } finally {
    await unlink(output).catch(() => {});
    await unlink(shape).catch(() => {});
    await rmdir(cwd).catch(() => {});
  }
}

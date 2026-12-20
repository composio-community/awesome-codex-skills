import { mkdtemp, readFile, writeFile, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { checkReply, codexArguments, locate, reason, runCodex, runProcess } from './cli.mjs';

export { locate, runProcess };

export function argumentsFor(provider, output) {
  if (provider === 'claude') return [
    '-p', '--safe-mode', '--tools', '', '--strict-mcp-config',
    '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json'
  ];
  if (provider !== 'codex') throw new Error('Unknown reviewer');
  return codexArguments(output);
}

const imageFlags = images => images.flatMap(img=>['--image',img.path]);

export function imageRequest(provider, args, prompt, images) {
  if (!images.length) return {args, input:prompt};
  if (provider === 'codex') {
    const flags=imageFlags(images);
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
  for (const img of images) {
    const digest = createHash('sha256').update(await readFile(img.path)).digest('hex');
    if (digest !== img.sha256) throw new Error('A generated view has changed. Start a new review.');
  }
  if (provider === 'codex' && !version) {
    return runCodex(prompt, {command, timeoutMs, signal, prepare:async (args, shape) => {
      if (images.length) args.splice(-1,0,...imageFlags(images));
      if (schema) {
        await writeFile(shape,JSON.stringify(schema),{mode:0o600});
        args.splice(-1,0,'--output-schema',shape);
      }
    }});
  }
  const cwd = await mkdtemp(join(tmpdir(), 'review-relay-'));
  try {
    const {args,input} = version ? {args:['--version'],input:''}
      : imageRequest(provider,argumentsFor(provider),prompt,images);
    const stdout = await runProcess(command, args, input, cwd, timeoutMs, signal, provider);
    if (version) {
      const match = stdout.match(/\b\d+\.\d+\.\d+(?:-[\w.-]+)?\b/);
      if (!match) throw new Error('Unrecognized version.');
      return match[0];
    }
    let envelope;
    try {
      envelope = images.length
        ? stdout.trim().split(/\r?\n/).map(x=>JSON.parse(x)).findLast(x=>x.type==='result')
        : JSON.parse(stdout);
      if (!envelope) throw new Error();
    }
    catch { throw new Error('Claude returned invalid JSON.'); }
    if (envelope.is_error || envelope.subtype !== 'success')
      throw new Error(reason(String(envelope.result || ''), provider));
    return checkReply(envelope.result);
  } finally {
    await rmdir(cwd).catch(() => {});
  }
}

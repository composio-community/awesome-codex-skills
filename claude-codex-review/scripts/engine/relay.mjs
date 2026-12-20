#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { mkdir, mkdtemp, open, lstat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { names, review } from './lib/review.mjs';
import { invoke, locate } from './lib/providers.mjs';
import { demoReply } from './lib/demo.mjs';
import { save } from './lib/report.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const help = `Brief Review | Codex CLI + Claude Code

  node relay.mjs review FILE... [--checks FILE] [--tiles] [--live]
  node relay.mjs review --help
  node relay.mjs showcase

  node relay.mjs demo
  node relay.mjs doctor
  node relay.mjs ask claude|codex FILE [--live]
  node relay.mjs discuss FILE [--style debate|brainstorm] [--rounds 1..3] [--live]

  --timeout SECONDS  Per live call, 5..900 (default 180)
  --out DIR          Parent of a new local run directory (default runs/)
  --live             Send the selected inputs to the indicated provider(s).
                     Without it, review renders locally. Ask and discuss plan only.

For ask and discuss, use one UTF-8 .md or .txt file up to 32 KiB. A discussion sends
the brief to both providers, then both prior replies to both providers.
No background loop. Check private data and account usage before live runs.`;

function integer(raw, min, max, label) {
  if (!/^\d+$/.test(raw) || Number(raw)<min || Number(raw)>max)
    throw new Error(label+' must be an integer from '+min+' to '+max+'.');
  return Number(raw);
}
async function readBrief(path) {
  if (!/\.(md|txt)$/i.test(path)) throw new Error('Use a .md or .txt file.');
  const stats = await lstat(path);
  if (!stats.isFile()) throw new Error('Use a regular file, not a folder or symlink.');
  if (stats.size>32768) throw new Error('Brief exceeds 32 KiB.');
  const file=await open(path,'r');
  try {
    const bytes=Buffer.alloc(32769);
    let offset=0;
    while(offset<bytes.length) {
      const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,null);
      if (!bytesRead) break;
      offset+=bytesRead;
    }
    if(offset>32768) throw new Error('Brief exceeds 32 KiB.');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset)).trim();
    if(!text || text.includes('\0')) throw new Error('Use a non-empty UTF-8 text brief.');
    return text;
  } finally { await file.close(); }
}

async function main() {
  if (['review','showcase'].includes(process.argv[2])) {
    const { documents } = await import('./lib/documents.mjs');
    return documents(process.argv.slice(2), root);
  }
  const {positionals:args,values:opts}=parseArgs({allowPositionals:true,options:{
    live:{type:'boolean'}, style:{type:'string'}, rounds:{type:'string'},
    timeout:{type:'string'}, out:{type:'string'}, help:{type:'boolean',short:'h'}
  }});
  if (opts.help || !args.length) return console.log(help);
  const [mode]=args;
  if(mode==='doctor') {
    if(args.length!==1 || Object.keys(opts).length) throw new Error('Run doctor without options.');
    console.log('Node '+process.versions.node);
    for (const name of Object.keys(names)) {
      try { console.log(names[name]+' '+await invoke(name,'',{version:true,timeoutMs:10000})); }
      catch(e) { console.error(names[name]+': '+e.message); process.exitCode=1; }
    }
    console.log('Version check only. Authentication and quota were not tested.');
    return;
  }
  if(!['ask','discuss','demo'].includes(mode)) throw new Error('Unknown command. See --help.');
  const style=opts.style;
  if(style!==undefined && (mode!=='discuss' || !['debate','brainstorm'].includes(style)))
    throw new Error('Use --style debate or --style brainstorm with discuss only.');
  if(style) console.log('Discussion style: '+style);
  if(opts.rounds!==undefined && mode!=='discuss') throw new Error('--rounds applies only to discuss.');
  if(mode==='demo' && (args.length!==1 || opts.live || opts.timeout!==undefined))
    throw new Error('The offline demo uses its bundled example only.');
  if(mode==='ask' && (args.length!==3 || !Object.hasOwn(names,args[1])))
    throw new Error('Usage: node relay.mjs ask claude|codex FILE [--live]');
  if(mode==='discuss' && args.length!==2) throw new Error('Usage: node relay.mjs discuss FILE [--live]');
  const target=mode==='ask'?args[1]:undefined;
  const file=mode==='demo' ? join(root,'examples','badges.md') : resolve(args.at(-1));
  const rounds=mode==='ask'?0:integer(opts.rounds ?? '1',1,3,'Rounds');
  const timeoutMs=integer(opts.timeout ?? '180',5,900,'Timeout')*1000;
  const brief=await readBrief(file);
  const expected=mode==='ask'?1:2*(1+rounds);
  const team=target?[target]:['codex','claude'];
  if(mode!=='demo') {
    console.log('Brief: '+Buffer.byteLength(brief)+' bytes | '+team.map(n=>names[n]).join(' + ')+' | '+expected+' call(s)');
    if(rounds) console.log('Both providers will see the brief and each previous pair of replies.');
    if(!opts.live) return console.log('Preview only. No calls or files created. Use --live to proceed.');
  }
  const commands=mode==='demo'?{}:Object.fromEntries(team.map(n=>[n,locate(n)]));
  const parent=opts.out?resolve(opts.out):join(root,'runs');
  await mkdir(parent,{recursive:true,mode:0o700});
  const dir=await mkdtemp(join(parent,mode+'-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'));
  const state={version:1,mode,style,target,rounds,expected,status:'paused',brief,entries:[]};
  console.log('Output: '+dir);
  const control=new AbortController();
  const stop=()=>control.abort();
  process.on('SIGINT',stop);
  process.on('SIGTERM',stop);
  try {
    await review(state, async (name,prompt,pass)=>{
      const label=names[name]+' · '+(pass?'cross-review '+pass:'initial');
      console.log('['+(state.entries.length+1)+'/'+expected+'] '+label+(mode==='demo'?' (scripted)':''));
      if(mode==='demo') return demoReply(name,pass);
      return invoke(name,prompt,{command:commands[name],timeoutMs,signal:control.signal});
    },s=>save(dir,s));
  } catch(e) {
    state.status='incomplete';
    await save(dir,state);
    console.error('Stopped after '+state.entries.length+'/'+expected+' replies. Partial report saved.');
    throw e;
  } finally {
    process.off('SIGINT',stop);
    process.off('SIGTERM',stop);
  }
  console.log('Report: '+join(dir,'review.html'));
}

main().catch(e=>{
  const message = e.code==='ENOENT' ? 'File or executable not found.' :
    e.code==='ERR_ENCODING_INVALID_ENCODED_DATA' ? 'Brief must be UTF-8.' : e.message;
  console.error('Brief Review: '+message);
  process.exitCode=1;
});

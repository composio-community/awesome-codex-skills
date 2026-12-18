import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import { lstat, mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { invoke, locate } from './providers.mjs';
import { checkList, deliberate, matrix, responseSchema } from './evidence.mjs';
import { publish } from './matrix-report.mjs';

const worker=fileURLToPath(new URL('./render.py', import.meta.url));
const help=`Document review | PDF, PNG, JPEG, WebP, TXT, Markdown and CSV

  node relay.mjs review FILE... [options]
  node relay.mjs showcase [--out DIR]

  --checks FILE    One falsifiable statement per line (1-10). Otherwise
                   each reviewer proposes up to three checks in an extra pass.
  --pages 1:2,4-6  Physical pages of document 1. Repeat per file.
  --tiles          Add four overlapping detail views per visual page.
  --focus D2P1:60,45,29,16    Add a detail by left,top,width,height in %.
                   Use Select detail in the report to draw the box.
                   Full page included. Repeat for additional details.
  --rounds 0..3    Cross-reviews after independent answers (default 1).
  --timeout 5..900 Timeout in seconds per call (default 180).
  --out DIR        Parent of a new private run directory.
  --live           Send selected text and views to both providers.
                   Without it, prepare and inspect the local packet only.

Limit: 6 files, 12 selected pages, 20 images, 6 MiB of PNGs, 60k text characters.
Showcase uses a scripted example. Document mode requires Python dependencies.`;

export function options(files,values) {
  if(files.length<1 || files.length>6) throw new Error('Select 1 to 6 files. See review --help.');
  const selection={},focus={};
  for(const line of values.pages||[]) {
    const m=/^(?:([1-6]):)?([0-9,-]+)$/.exec(line);
    const doc=m?.[1]||'1';
    if(!m || Number(doc)>files.length || selection[doc]) throw new Error('Use one --pages 1:1-3,6 selection per file.');
    selection[doc]=m[2];
  }
  for(const line of values.focus||[]) {
    const m=/^(D[1-6]P[1-9]\d*):(\d{1,3},\d{1,3},\d{1,3},\d{1,3})$/.exec(line);
    if(!m) throw new Error('Use --focus D1P1:10,20,30,40.');
    (focus[m[1]]??=[]).push(m[2].split(',').map(Number));
  }
  return {paths:files.map(f=>resolve(f)),selection,focus,tiles:!!values.tiles};
}

export async function prepare(folder,config) {
  const pinned=process.env.RELAY_PYTHON;
  if (pinned && !isAbsolute(pinned)) throw new Error('RELAY_PYTHON must be an absolute path.');
  // Only JSON is passed to the worker over stdin.
  const python=pinned || (process.platform==='win32'?'python':'python3');
  const stdout=await new Promise((resolve,reject)=>{
    const sub=spawn(python,['-I',worker],{windowsHide:true,shell:false,stdio:['pipe','pipe','ignore']});
    let out='',problem;
    const stop=()=>{problem=true;sub.kill('SIGKILL');};
    const timer=setTimeout(stop,60000);
    sub.on('error',()=>{clearTimeout(timer);reject(new Error('Python is unavailable. Set RELAY_PYTHON to an absolute path.'));});
    sub.stdout.setEncoding('utf8');
    sub.stdout.on('data',s=>{out+=s;if(out.length>1536000)stop();});
    sub.stdin.on('error',()=>{problem=true;});
    sub.on('close',code=>{
      clearTimeout(timer);
      if(code!==0 || problem) reject(new Error('Renderer failed or timed out. Check Python and document limits.'));
      else resolve(out);
    });
    sub.stdin.end(JSON.stringify({...config,folder}));
  });
  const pack=JSON.parse(stdout);
  if(pack.error) throw new Error(pack.error);
  const images=await Promise.all(pack.views.map(async view=>{
    const path=join(folder,view.id+'.png');
    const bytes=await readFile(path);
    if(createHash('sha256').update(bytes).digest('hex')!==view.sha256)throw new Error('Unexpected image digest.');
    return {...view,path,data:bytes.toString('base64')};
  }));
  return {pack,images};
}

async function checklist(file) {
  const stat=await lstat(file);
  if(!stat.isFile() || stat.size>16384 || !/\.(txt|md)$/i.test(file)) throw new Error('Use a TXT or Markdown checklist under 16 KiB.');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await readFile(file));
  return checkList(text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean));
}

export async function documents(argv,root) {
  const {positionals:[mode,...files],values:v}=parseArgs({args:argv,allowPositionals:true,options:{
    checks:{type:'string'},pages:{type:'string',multiple:true},focus:{type:'string',multiple:true},
    tiles:{type:'boolean'},rounds:{type:'string'},timeout:{type:'string'},
    live:{type:'boolean'},out:{type:'string'},help:{type:'boolean',short:'h'}
  }});
  if(v.help) return console.log(help);
  const demo=mode==='showcase';
  if(demo){
    if(files.length || Object.keys(v).some(k=>k!=='out')) throw new Error('Showcase accepts --out only.');
    const base=join(root,'examples','stand');
    files.push(join(base,'brief.pdf'),join(base,'scan.pdf'));
    v.checks=join(base,'checks.txt');
    v.focus=['D2P1:60,45,29,16'];
  }
  const config=options(files,v);
  const rounds=Number(v.rounds??'1'),timeout=Number(v.timeout??'180');
  if(!/^[0-3]$/.test(v.rounds??'1') || !Number.isInteger(timeout) || timeout<5 || timeout>900)
    throw new Error('Choose 0-3 rounds and a timeout of 5-900 seconds.');
  const checks=v.checks!==undefined ? await checklist(v.checks) : [];
  const parent=v.out?resolve(v.out):join(root,'runs');
  await mkdir(parent,{recursive:true,mode:0o700});
  const folder=await mkdtemp(join(parent,mode+'-'));
  console.log('Output: '+folder);
  const {pack,images}=await prepare(folder,config);
  const planned=2*(rounds+1)+(checks.length?0:2);
  const state={version:2, mode, status:demo||v.live?'running':'preview', rounds,planned,
    checklist:checks.length?'supplied':'discovery',checks,pack,reviews:[],replies:[],rows:[]};
  if(checks.length)state.rows=matrix(state,0);
  for(const src of pack.sources){
    const pages=pack.pages.filter(p=>p.file===src.id);
    console.log(src.id+' | '+pages.length+'/'+src.total+' pages | '+pages.filter(p=>p.visualOnly).length+' visual only');
  }
  console.log(images.length+' views | '+pack.bytes+' PNG bytes | '+(demo?'offline example':planned+' live calls planned'));
  const snapshot=async s=>publish(folder,s,images);
  await snapshot(state);
  console.log('Report: '+join(folder,'review.html'));
  if(!demo&&!v.live) return console.log('Local preview. Inspect the text and views, including any hidden PDF text. Re-run with --live to send.');
  const control=new AbortController();
  const stop=()=>control.abort();
  process.on('SIGINT',stop);
  process.on('SIGTERM',stop);
  try {
    const fixture=demo?JSON.parse(await readFile(join(root,'examples','stand','responses.json'),'utf8')):null;
    const commands=demo?null:{codex:locate('codex'),claude:locate('claude')};
    await deliberate(state,async (name,prompt,stage,pass)=>{
      console.log('['+(state.replies.length+1)+'/'+planned+'] '+name+' '+stage+(pass>0?' '+pass:''));
      if(demo)return JSON.stringify(fixture[pass][name]);
      return invoke(name,prompt,{command:commands[name],images,signal:control.signal,timeoutMs:timeout*1000,
        schema:responseSchema(state.checks)});
    },snapshot);
    console.log('Completed '+state.rows.length+' review points. Inspect review.html before making decisions.');
  } catch(e) {
    state.status='incomplete';
    await snapshot(state);
    console.error('Stopped. Partial results retained. No automatic retries.');
    throw e;
  } finally {
    process.off('SIGINT',stop);
    process.off('SIGTERM',stop);
  }
}

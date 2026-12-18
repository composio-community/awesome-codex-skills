import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {matrix} from './evidence.mjs';
import {viewer} from './viewer.mjs';

const css=(await readFile(new URL('./viewer.css',import.meta.url),'utf8')).replaceAll('\r\n','\n');
const headers=['ID','Statement','Comparison','Evidence check','Changed reviewer','Codex',
  'Codex finding','Codex evidence','Claude','Claude finding','Claude evidence'];

function reference(e){
  const region=e.box?' ['+e.box.join(',')+']%':'';
  return e.status+' '+e.view+region+' · '+(e.quote??e.description);
}
function fields(f){
  return f?[f.verdict,f.finding,f.evidence.map(reference).join(' / ')]:['Pending','',''];
}
function cells(row){
  return [row.id,row.claim,row.position,row.trace,row.changed.join(', '),
    ...fields(row.codex),...fields(row.claude)];
}
export function csvCell(text){
  // Prevent model or document text from becoming a spreadsheet formula.
  const protect=/^[\t\r\n]|^[\s\u200b-\u200f\ufeff]*[=+\-@＝＋－＠]/u.test(text);
  return '"'+(protect?"'":'')+text.replaceAll('"','""')+'"';
}
function csv(state){
  const table=[['Mode','Status','Pass',...headers,'Source key']];
  const sources=state.pack.sources.map(s=>s.id+' = '+s.name).join(' / ');
  const pass=state.reviews.at(-1)?.pass??0;
  for(const r of state.rows) table.push([state.mode,state.status,String(pass),...cells(r),sources]);
  return '\ufeff'+table.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
function md(text){
  return text.replace(/\s+/gu,' ').replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replace(/[\\|\x60*_[\]~]/gu,'\\$&');
}
function markdown(state,history){
  const lines=['# Evidence review','',state.mode==='showcase'?'Scripted example':'Document review',
    '', 'Run status **'+state.status+'**', '',
    'Agreement describes the two verdicts. Matched quotes establish text presence only. Inspect visual citations manually.',
    '', '## Sources',''];
  for(const s of state.pack.sources){
    const pages=state.pack.pages.filter(p=>p.file===s.id).map(p=>p.page).join(', ');
    lines.push('- '+s.id+' · '+md(s.name)+' · pages '+pages+' of '+s.total+' · SHA-256 '+s.sha256);
  }
  for(let i=history.length-1;i>=0;i--){
    lines.push('',i?'## Cross-review '+i:'## Independent review','');
    if(!history[i].length){lines.push('No checklist available yet.');continue;}
    lines.push('| '+headers.join(' | ')+' |','|'+headers.map(()=>'---').join('|')+'|');
    for(const row of history[i])lines.push('| '+cells(row).map(md).join(' | ')+' |');
  }
  if(state.pack.views.length){
    lines.push('','## Image index','');
    for(const v of state.pack.views) lines.push('- ['+v.id+']('+v.id+'.png) · '+v.parent+
      ' · left, top, width, height in percent ['+v.rect.join(', ')+']');
  }
  return lines.join('\n')+'\n';
}

function html(state,history,images){
  const data={demo:state.mode==='showcase',status:state.status,planned:state.planned,checks:state.checks,
    ...state.pack,history,pictures:Object.fromEntries(images.map(v=>[v.id,v.data]))};
  const payload=JSON.stringify(data).replaceAll('<','\\u003c');
  const script='('+viewer.toString().replaceAll('\r\n','\n')+')('+payload+');';
  const hash=createHash('sha256').update(script).digest('base64');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; script-src 'sha256-${hash}'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Evidence review · Brief Review</title><style>${css}</style></head>
<body><header><div class="bar wrap">
<div class="brand"><svg viewBox="0 0 30 30" aria-hidden="true"><path fill="#9ce5cf" d="M1 3h22v15H9l-6 5v-5H1z"/><path fill="#6389ff" stroke="#12243b" stroke-width="2" d="M9 10h20v15h-2v4l-6-4H9z"/><path d="M14 17l3 3 6-6" fill="none" stroke="white" stroke-width="2"/></svg>
Brief Review<span id="mode"></span></div>
<div class="actions"><button id="source-btn">Source files</button><button id="print">Print / PDF</button></div></div></header>
<main class="wrap"><noscript>Enable JavaScript to inspect the evidence or read review.md instead.</noscript>
<div class="intro"><div><h1 id="heading">Evidence review</h1><p id="summary"></p></div>
<div class="rounds" id="rounds" role="group" aria-label="Review pass"></div></div>
<p id="notice" hidden></p>
<section id="matrix"><div class="sheet">
<div class="tools"><div class="tabs" id="filters" role="group" aria-label="Filter reviews"></div>
<input id="search" type="search" aria-label="Search checks and evidence" placeholder="Search evidence"></div>
<table aria-label="Review findings"><thead><tr><th scope="col">Statement</th>
<th scope="col"><i></i>Codex</th><th scope="col"><i></i>Claude</th><th scope="col">Outcome</th>
</tr></thead><tbody id="rows"></tbody></table><p id="empty" class="placeholder" hidden></p>
</div><aside id="details" aria-label="Evidence for selected check" aria-live="polite"></aside>
<div id="paper"></div></section>
<section id="sources" hidden><div id="source-list"></div><div id="source-page"></div></section>
<footer class="foot"><small>Agreement compares verdicts. A matched quote confirms text presence only.</small>
<small>Verify the source before acting.</small></footer></main>
<dialog id="inspector" aria-labelledby="modal-title"><div class="line"><h3 id="modal-title"></h3>
<button id="scale">Actual size</button><button id="close">Close</button></div><div id="zoom"></div></dialog>
<script>${script}</script></body></html>`;
}

export async function publish(folder,state,images){
  const history=Array.from({length:(state.reviews.at(-1)?.pass??0)+1},(_,i)=>matrix(state,i));
  const files={json:JSON.stringify(state,null,2)+'\n',md:markdown(state,history),
    csv:csv(state),html:html(state,history,images)};
  await Promise.all(Object.entries(files).map(([ext,text])=>
    writeFile(join(folder,'review.'+ext),text,{mode:0o600})));
}

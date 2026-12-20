import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { names } from './review.mjs';

const t = {
    title: 'Review transcript', example: 'Offline example · scripted replies', live: 'Live review',
    brief: 'Original question', opening: 'Independent reviews', round: 'Cross-review',
    single: 'Single review', incomplete: 'Partial record', complete: 'Complete record',
    warning: 'Check the evidence before acting. A matching verdict does not verify the result.',
    ACCEPT: 'Supported', REVISE: 'Revise', OPEN: 'Needs evidence', UNPARSED: 'No clear verdict',
    paused: 'In progress', decision: 'Your decision',
    check: 'What can you verify? Which assumptions remain open? Who will decide?'
};
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// Allow headings and emphasis only after escaping all untrusted markup.
const visual = text => escape(text)
  .replace(/^#{1,4} ([^\n]+)/gm, '<strong>$1</strong>')
  .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
const fence = text => String.fromCharCode(96).repeat(Math.max(3, ...Array.from(text.matchAll(/\x60+/g), x=>x[0].length+1)));
function literal(text) {
  const mark=fence(text);
  return mark+'text\n'+text+'\n'+mark;
}
function sections(state) {
  return Array.from({length:state.rounds+1},(_,pass)=>({
    name:pass ? t.round+' '+pass : (state.mode==='ask'?t.single:t.opening),
    entries:state.entries.filter(x=>x.pass===pass)
  })).filter(x=>x.entries.length);
}
export function markdown(s) {
  const lines=['# '+t.title, '**'+(s.mode==='demo'?t.example:t.live)+'** · '+t[s.status], '## '+t.brief, literal(s.brief)];
  for(const row of sections(s)) {
    lines.push('## '+row.name);
    for(const entry of row.entries)
      lines.push('### '+names[entry.reviewer]+' · '+t[entry.verdict],literal(entry.text));
  }
  return [...lines,'## '+t.decision,t.check,t.warning,''].join('\n\n');
}

export function html(s) {
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title} | Brief Review</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f5f0;color:#18292c;font:16px/1.65 system-ui,Tahoma,sans-serif}
main{max-width:1080px;margin:auto;padding:36px 28px}header,.line,.by{display:flex;gap:12px;justify-content:space-between;align-items:center;flex-wrap:wrap}
header{font-weight:650;padding-bottom:16px;border-bottom:1px solid #c2ccc7}header b{font:700 15px ui-monospace,monospace;letter-spacing:.12em}
header b span{color:#097866;font-size:20px;vertical-align:middle}header small{color:#466361}
h1{font-size:clamp(30px,4vw,45px);letter-spacing:-.02em;margin:16px 0 12px}h2{font-size:20px;display:flex;gap:10px;align-items:center;margin:25px 0 12px}
h2 i{color:#556c6c;font:500 14px ui-monospace,monospace;direction:ltr}
.line span{color:#51605c;font-weight:600;font-size:14px}.line .incomplete{color:#a63819}
.brief{background:#142f34;color:#fbfdfa;padding:20px 24px;border-radius:14px}
.brief summary{font-weight:700;cursor:pointer;color:#88e1cf}.brief div{margin-top:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(390px,100%),1fr));gap:18px}
article{background:white;border:1px solid #d9dfd9;padding:19px 22px;border-radius:14px}
.by{font-size:18px;font-weight:650}.by bdi::before{display:inline-block;content:"";margin-right:9px;background:#087669;width:11px;height:11px;border-radius:2px}
.claude .by bdi::before{background:#bd5528;border-radius:50%}
.tag{padding:3px 11px;font-size:13px;border-radius:24px;background:#edf0f4;color:#465168}
.REVISE{background:#fff1d6;color:#824713}.ACCEPT{background:#dcf5eb;color:#09634d}
.text{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:12px;unicode-bidi:plaintext}
footer{border-top:1px solid #c2ccc7;margin-top:28px;padding-top:17px}footer p{margin:6px 0}footer small{color:#435b57}
@media(max-width:600px){main{padding:18px 14px}header{gap:5px}.brief,article{padding:16px}}
@media print{body{background:white;font-size:11pt}main{padding:0}.brief,.brief summary{color:#18292c;background:white;padding:0}.grid{display:block}article{break-inside:avoid;margin:8px 0}h2{break-after:avoid}}
</style></head>
<body><main><header><b dir="ltr"><span>⇄</span> BRIEF REVIEW</b><small>${s.mode==='demo'?t.example:t.live}</small></header>
<div class="line"><h1>${t.title}</h1><span class="${s.status}">${t[s.status]} · <bdi>${s.entries.length} / ${s.expected}</bdi></span></div>
<details open class="brief"><summary>${t.brief}</summary><div dir="auto">${visual(s.brief)}</div></details>
${sections(s).map((row,i)=>`<section><h2><i>0${i+1}</i>${row.name}</h2><div class="grid">
${row.entries.map(entry=>`<article class="${entry.reviewer}"><div class="by"><bdi>${names[entry.reviewer]}</bdi><span class="tag ${entry.verdict}">${t[entry.verdict]}</span></div><div class="text" dir="auto">${visual(entry.text)}</div></article>`).join('\n')}
</div></section>`).join('\n')}
<footer><strong>${t.decision}</strong><p>${t.check}</p><small>${t.warning}</small></footer></main></body></html>`;
}

export async function save(folder, state) {
  for(const [name,content] of [
    ['review.json',JSON.stringify(state,null,2)+'\n'],
    ['review.md',markdown(state)],
    ['review.html',html(state)]
  ]) await writeFile(join(folder,name),content,{mode:0o600});
}

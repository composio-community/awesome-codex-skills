// Inlined in the standalone report. All dynamic content uses DOM text nodes.
export function viewer({ status, demo, sources, pages, views, pictures, history, planned, checks }) {
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const button = (text, cls, handler) => {
    const node = el('button', text, cls);
    node.type = 'button';
    node.onclick = handler;
    return node;
  };
  const get = id => document.getElementById(id);
  const label = (node,text) => node.setAttribute('aria-label',text);
  const pressed = (node,on) => node.setAttribute('aria-pressed', String(on));
  const source = id => sources.find(s => s.id === id);
  const page = id => pages.find(p => p.id === id);
  const view = id => views.find(v => v.id === id);
  const owner = id => page(view(id)?.parent || id);
  const origin = id => {
    const p = owner(id);
    return p ? source(p.file).name + ' · p. ' + p.page : 'Unknown page';
  };
  const reviewer = {codex:'Codex',claude:'Claude'};
  const verdict = {SUPPORT:'Supports',CONTRADICT:'Contradicts',UNCLEAR:'Unclear'};
  const outcomes = {'Agree for':'Both support','Agree against':'Both contradict',Disagree:'Disagree',Open:'Open',Incomplete:'Incomplete'};
  const preview = status === 'preview';
  const last = history.length-1;
  let pass = last, active = '', filter = 'All', selectedSource = pages[0].id;
  const filters = {
    All: () => true,
    Agree: row => row.position.startsWith('Agree'),
    Disagree: row => row.position === 'Disagree',
    Open: row => ['Open','Incomplete'].includes(row.position),
    Changed: row => row.changed.length > 0
  };
  get('mode').textContent = demo ? 'Scripted example' : preview ? 'Local preview' : 'Recorded review';
  get('heading').textContent = preview ? 'Source preview' : 'Evidence review';
  get('summary').textContent = [sources.length+' files', pages.length+' pages', views.length+' images']
    .map((s,i)=>[sources,pages,views][i].length===1?s.slice(0,-1):s).join('   /   ');
  if (status !== 'complete') {
    get('notice').hidden = false;
    get('notice').textContent = preview
      ? 'Nothing sent. Check each page, including extracted text. A live review plans '+planned+' provider calls.'
      : 'Review '+status+'. Missing reviews are shown as incomplete. Reopen the report after the run finishes.';
  }
  const figure = (id,box) => {
    const container=el('div',undefined,'frame');
    const img=el('img');
    img.alt=id+' from '+origin(id);
    img.src='data:image/png;base64,'+pictures[id];
    container.append(img);
    if (box) {
      const marker=el('div',undefined,'mark');
      ['left','top','width','height'].forEach((key,i)=>marker.style[key]=box[i]+'%');
      container.append(marker);
    }
    return container;
  };
  function inspect(id,box) {
    const modal=get('inspector');
    get('modal-title').textContent=origin(id)+'  /  '+id;
    const content=get('zoom');
    content.replaceChildren(figure(id,box));
    content.classList.remove('actual');
    get('scale').textContent='Actual size';
    if(!modal.open) modal.showModal();
    content.scrollTo(0,0);
  }
  get('scale').onclick=()=>{
    const zoom=get('zoom').classList.toggle('actual');
    get('scale').textContent=zoom?'Fit width':'Actual size';
  };
  get('close').onclick=()=>get('inspector').close();
  get('print').onclick=()=>window.print();
  function thumbnail(id,box) {
    const btn=button('', 'image',()=>inspect(id,box));
    label(btn,'Enlarge '+id);
    btn.append(figure(id,box),el('span','↗','expand'));
    return btn;
  }
  const citations = (row) => {
    const groups = new Map();
    for (const [who,name] of Object.entries(reviewer)) {
      for (const item of row[who]?.evidence||[]) {
        const key=JSON.stringify([item.kind,item.view,item.box,item.quote??item.description]);
        if(!groups.has(key)) groups.set(key,{item,by:new Set()});
        groups.get(key).by.add(name);
      }
    }
    return [...groups.values()];
  };
  function citation({item:e,by},paper=false) {
    const card=el('article',undefined,'citation');
    const head=el('div',undefined,'line');
    const badge=({MATCHED:'Quote matched',VISUAL:'Visual check',UNMATCHED:'Unmatched'})[e.status];
    head.append(el('span',badge,'badge '+e.status), el('small',[...by].join(' + ')));
    card.append(head);
    if(e.kind==='quote') card.append(el('blockquote','“'+e.quote+'”'));
    else {
      if(view(e.view)) card.append(paper ? figure(e.view,e.box) : thumbnail(e.view,e.box));
      card.append(el('p',e.description));
    }
    const caption=e.view+'   /   '+origin(e.view);
    if(!paper && owner(e.view)) card.append(button(caption+'  ↗','link',()=>openSources(e.view,e)));
    else card.append(el('small',caption));
    return card;
  }
  function details(row) {
    const panel=get('details');
    panel.replaceChildren();
    if (!row) {panel.append(el('p','Select a check to see its evidence.','placeholder'));return;}
    const head=el('div',undefined,'line panel-head');
    head.append(el('h2','Evidence'),el('code',row.id));
    panel.append(head);
    const items=citations(row);
    if(!items.length) panel.append(el('p','No citations supplied.','placeholder'));
    for (const item of items) panel.append(citation(item));
    if (items.some(a=>a.item.kind==='visual'))
      panel.append(el('p','Reviewers placed the boxes. Check the labels against the original.','hint'));
  }
  function cell(title) {
    const td=el('td');
    td.dataset.label=title;
    return td;
  }
  function draw(restore=false) {
    const rows=history[pass];
    const term=get('search').value.trim().toLowerCase();
    const subset=rows.filter(row=>!term || JSON.stringify(row).toLowerCase().includes(term));
    for(const btn of get('filters').children) {
      const key=btn.dataset.name;
      btn.lastChild.textContent=subset.filter(filters[key]).length;
      pressed(btn,key===filter);
    }
    for(const [index,b] of [...get('rounds').children].entries()) pressed(b,index===pass);
    const result=subset.filter(filters[filter]);
    if(!result.some(r=>r.id===active))
      active=(result.find(r=>r.position==='Disagree') || result.find(r=>r.trace==='Inspect image') || result[0])?.id;
    const body=get('rows');
    body.replaceChildren();
    get('empty').hidden=!!result.length;
    get('empty').textContent=rows.length?'No matching checks. Clear the search or select All.':'Waiting for a shared checklist.';
    for (const row of result) {
      const tr=el('tr');
      tr.className=row.id===active?'current':'';
      const first=cell('Statement');
      const btn=button(row.claim,'claim',()=>{
        active=row.id;
        draw(true);
        if(window.matchMedia('(max-width: 1050px)').matches) get('details').scrollIntoView({block:'start'});
      });
      btn.id='select-'+row.id;
      pressed(btn,row.id===active);
      first.append(el('code',row.id),btn);
      tr.append(first);
      for(const [key,name] of Object.entries(reviewer)){
        const td=cell(name), f=row[key];
        td.append(el('strong',f ? verdict[f.verdict] : 'Waiting',f?.verdict || ''));
        if(row.changed.includes(key)) td.append(el('span','↺ Changed','changed'));
        if(f) td.append(el('p',f.finding));
        tr.append(td);
      }
      const outcome=cell('Outcome');
      const agreement=row.position.startsWith('Agree');
      outcome.append(el('span',agreement?'Agree':row.position,'badge '+(agreement?'Agree':row.position)),
        el('small',row.trace,'trace'+(row.trace.startsWith('Missing')?' warn':'')));
      tr.append(outcome);
      tr.onclick=ev=>{if(!ev.target.closest('button') && !String(window.getSelection())) btn.click();};
      body.append(tr);
    }
    details(result.find(r=>r.id===active));
    if(restore) get('select-'+active)?.focus({preventScroll:true});
    const paper=get('paper');
    paper.replaceChildren(el('h2',pass?'Cross-review '+pass:'Independent review'));
    for (const row of result) {
      paper.append(el('h3',row.id+'   '+row.claim+'   /   '+outcomes[row.position]));
      for(const entry of citations(row)) paper.append(citation(entry,true));
    }
  }
  for(const key of Object.keys(filters)) {
    const b=button(key,'filter',()=>{filter=key;draw();});
    b.dataset.name=key;
    b.append(el('span'));
    get('filters').append(b);
  }
  history.forEach((_,index)=>{
    const title=index?'Cross-review'+(last>1?' '+index:''):'Independent';
    get('rounds').append(button(title,'round',()=>{pass=index;filter='All';draw();}));
  });
  get('search').oninput=()=>draw();
  // Generate only an option containing a known page ID and integer coordinates.
  // There is no command execution or clipboard access in the report.
  function cropPicker(detail,id){
    const tools=el('div',undefined,'crop-tools');
    const area=el('div',undefined,'drawing');
    const pic=thumbnail(id);
    const canvas=figure(id);
    const outline=el('div',undefined,'mark');
    canvas.append(outline);
    outline.hidden=true;
    area.hidden=true;
    area.append(canvas);
    const result=el('input');
    result.readOnly=true;
    label(result,'Focus option for the next preview');
    result.hidden=true;
    result.onfocus=()=>result.select();
    const note=el('p','Drag a rectangle. Copy the option into your next local preview. The full page stays included.','crop-note');
    note.hidden=true;
    const toggle=button('Select detail','pick',()=>{
      area.hidden=!area.hidden;
      pic.hidden=!area.hidden;
      note.hidden=area.hidden;
      result.hidden=area.hidden||!result.value;
      toggle.textContent=area.hidden?'Select detail':'Exit selection';
    });
    let start;
    const point=event=>{
      const r=canvas.getBoundingClientRect();
      const pct=n=>Math.min(100,Math.max(0,n*100));
      return [pct((event.clientX-r.left)/r.width),pct((event.clientY-r.top)/r.height)];
    };
    function update(event){
      if(!start)return;
      const end=point(event);
      const [x,y]=start.map((a,i)=>Math.floor(Math.min(a,end[i])));
      const [w,h]=start.map((a,i)=>Math.ceil(Math.max(a,end[i]))-[x,y][i]);
      if(!w || !h) return;
      const box=[x,y,w,h];
      ['left','top','width','height'].forEach((key,i)=>outline.style[key]=box[i]+'%');
      outline.hidden=false;
      result.value='--focus '+id+':'+box.join(',');
      result.hidden=false;
    }
    canvas.onpointerdown=event=>{
      if(!event.isPrimary||event.button!==0)return;
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      start=point(event);
      result.hidden=outline.hidden=true;
      result.value='';
    };
    canvas.onpointermove=event=>{if(event.isPrimary) update(event);};
    canvas.onpointerup=event=>{
      if(!event.isPrimary)return;
      update(event);
      start=null;
      if(result.value)result.select();
    };
    canvas.onpointercancel=()=>{start=null;};
    tools.append(toggle,result);
    detail.append(tools,note,pic,area);
  }
  function openSources(id,evidence) {
    selectedSource=id;
    get('sources').hidden=false;
    get('matrix').hidden=true;
    get('source-btn').textContent=preview?'Source files':'← Review';
    const list=get('source-list');
    list.replaceChildren();
    for(const s of sources) {
      const group=el('div',undefined,'file');
      group.append(el('h3',s.id+'   /   '+s.name));
      for(const p of pages.filter(x=>x.file===s.id)) {
        for(const vid of p.views.length?p.views:[p.id]){
          const v=view(vid);
          const title=vid+'   '+(vid===p.id ? 'Page '+p.page+' of '+s.total : 'Crop '+v.rect.join(', ')+' %');
          const btn=button(title,'file-btn',()=>openSources(vid));
          pressed(btn,id===vid);
          group.append(btn);
        }
      }
      group.append(el('small','SHA-256  '+s.sha256));
      list.append(group);
    }
    const checklist=el('div',undefined,'file');
    checklist.append(el('h3','Review checklist'));
    if(!checks.length)checklist.append(el('p','Each reviewer will propose checks in a discovery pass.'));
    for(const c of checks) checklist.append(el('p',c.id+'  '+c.claim));
    list.append(checklist);
    const p=owner(id), detail=get('source-page');
    detail.replaceChildren(el('h2',origin(id)+'   /   '+id));
    if(view(id)) {
      if(id===p.id) cropPicker(detail,id);
      else detail.append(thumbnail(id,evidence?.box));
    }
    const extracted=el('pre',p.text||'Image only. No extracted text.');
    detail.append(el('h3','Extracted text   /   '+p.id),extracted);
    let mark;
    if(evidence?.status==='MATCHED'){
      const pattern=evidence.quote.trim().split(/\s+/u)
        .map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+');
      const text=p.text.normalize('NFC');
      const match=new RegExp(pattern.normalize('NFC'),'u').exec(text);
      if(match){
        mark=el('mark',match[0]);
        extracted.replaceChildren(text.slice(0,match.index),mark,text.slice(match.index+match[0].length));
      }
    }
    if(mark) mark.scrollIntoView({block:'center'});
    else window.scrollTo(0,0);
  }
  get('source-btn').onclick=()=>{
    if(get('sources').hidden) openSources(selectedSource);
    else {
      get('sources').hidden=true;
      get('matrix').hidden=false;
      get('source-btn').textContent='Source files';
    }
  };
  if(preview) {get('source-btn').hidden=true; openSources(selectedSource);}
  else draw();
}

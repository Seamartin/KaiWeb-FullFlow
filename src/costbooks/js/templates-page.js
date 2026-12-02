/* ═══ Templates ═══════════════════════════════════════════════════════
   Foundational is the org's own copy of Kai's template, loaded with the
   account. Other templates are copies of it. Every one is the org's to edit.
   Cost books copy a template when they're created; later template edits
   only reach new cost books. */
/* Info tips: a small (i) beside a label explains what it does. */
const TIP={"tasks": "Each task is an action on this item, like Replace refrigerator. Leave one out and it isn’t offered when someone scopes this item.", "details": "Where this item sits and who does it by default. Changes reach new cost books built on this template, not ones already built.", "dept": "How products are grouped and shopped across the house, like Appliances. Cost books set the GL code and who picks and buys by Department.", "trade": "Who does the work by default, like Plumbing. Cost books assign contractors and set pricing by trade.", "unit": "How the item is counted and priced: EA each, SF square feet, LF linear feet, SY square yards, SQ roofing squares.", "ptype": "The kind of product this needs, like LVP or ceiling fan. Never a brand or SKU. Shop matches products to tasks by it.", "measure": "Where the quantity comes from on a scope’s Measurements tab. It follows the unit.", "rooms": "Groups where this item is offered when someone scopes. Solid groups are on; click one to remove it, or click a dashed group to add it. Its settings are the same in every group.", "budget": "Kai’s starting budget from market data, used until a cost book sets its own rate. Pick a market to compare.", "across": "How each cost book on this template prices the chosen task. Click a cost book to change its answer.", "name": "What people call it on site, like Mailbox. Tasks are named from it, like Replace mailbox.", "usedby": "Cost books built from this template. They copied it when they were created, so later edits here don’t change them.", "setup": "Fixed price: a set rate for labor and materials.\nFixed material budget: a set amount for materials; the contractor keeps their costs private.\nAllowance at cost: an amount to stay within, settled against receipts.\nBid: contractors send a price.\nDocument: captures photos and notes only. No price.", "bidreq": "Whether tasks in this trade require a bid prior to scope approval.", "cost": "How you view the cost.\nBlended: labor and material as one price.\nSplit: labor and material shown separately.", "perf": "Who does the work: your own crew (Org) or a contractor.", "dur": "Usual days on site. Scopes use it to set each task’s start and completion dates.", "ovr": "Tasks set differently in Pricing. They don’t follow these defaults.", "cos": "The default contractor for this trade. The list shows contractors assigned to this market. If none is picked, the General Contractor is used.", "gl": "The accounting code for purchases in this Department.", "sel": "Who picks the product: your org or the contractor.", "pur": "Who buys the product: your org or the contractor.", "roles": "Selected by: picks the product.\nPurchased by: buys it.\nPerformed by: does the work.\nEach is Org or Contractor.", "sees": "What shows on the Scope of Work and the bid request for this task.", "shelf": "The products and labor that make up this task. Picks here become the defaults for new scopes.", "timing": "Typical days on site. Each scope sets its own start and completion dates.", "thresh": "How far a job’s price can go below or above this before someone has to approve it.", "tpl": "The items, tasks and groups this cost book starts from. Kai suggests one that fits the property type, job type or market."};
const ti = t => `<span class="itip" tabindex="0" role="img" aria-label="${esc(t)}" data-tip="${esc(t)}"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5"/><path d="M8 7.2v4"/><circle cx="8" cy="4.9" r=".7" fill="currentColor" stroke="none"/></svg></span>`;
const TPL = {};
function tplData(id){
  if(TPL[id]) return TPL[id];
  const trades={}, depts={};
  TRADES2.forEach(t=>{ const d=TRADE_DEF[t]; trades[t]={setup:d[0], bidReq:d[1], cost:d[2]||'Split', perf:d[5], dur:d[6]}; });
  DEPTS.forEach(dp=>{ const d=DEPT_DEF[dp]; depts[dp]={gl:d[0], sel:d[1], pur:d[2]}; });
  const x={trades, depts, nouns:{}, added:[]};
  return (TPL[id]=x);
}
let ADD_I = 1000;
/* The template's items: Kai's list with this template's edits on top, plus anything added. */
function tplNouns(id){
  const x=tplData(id);
  return NOUNS.map(n=>({...n, ...(x.nouns[n.i]||{})})).concat(x.added).filter(n=>!n.removed);
}
const tplNoun = (id,i) => tplNouns(id).find(n=>n.i===i);
const tplTaskCount = id => tplNouns(id).reduce((k,n)=>k+n.verbs.length,0);
function touchTpl(){ const t=tplById(L.tpl.id); t.edited='Nov 24, 2026'; t.by='Q. Hoang'; t.time=nowTime(); }

function coverage(t){ return BOOKS.filter(b=>!isMatching(b) && bookData(b).tasks[t.key].answered); }
function nounCov(n, books){ const live=books.filter(b=>!isMatching(b)); if(n.added) return {c:0, tot:live.length};
  const c=live.filter(b=>n.verbs.every(v=>bookData(b).tasks[n.i+':'+v]&&bookData(b).tasks[n.i+':'+v].answered)).length; return {c, tot:live.length}; }

function openTpl(id){ L.view='library'; L.libTab='template'; L.tpl.id=id; L.tpl.noun=null; closeSide(); showView(); renderTemplate(); document.querySelector('.work-body').scrollTop=0; }
function renderTemplate(){ return L.tpl.id && tplById(L.tpl.id) ? renderTplDetail() : renderTplShelf(); }

function tplCard(t){
  const bs=tplBooks(t.id);
  return `<button class="book tpl-card" type="button" onclick="openTpl('${t.id}')">
    <div class="book-top">
      <div><div class="book-nm">${esc(t.name)}</div><div class="book-ver">${esc(t.use)}</div></div>
      ${t.def?'<span class="st is-def">Default</span>':''}
    </div>
    <div class="tpl-stats"><span><b>${tplTaskCount(t.id)}</b>Tasks</span><span><b>${ROOMS.length}</b>Groups</span><span><b>${TRADES2.length}</b>Trades</span></div>
    <div class="book-foot"><span><b>${bs.length}</b> ${bs.length===1?'cost book':'cost books'}</span><span>Edited ${esc(t.edited.replace(', 2026',''))}</span></div>
  </button>`;
}
function renderTplShelf(){
  $('vTemplate').innerHTML = `<div class="ov">
    <header class="art-sec-hdr"><div class="art-sec-hdr-l">
      <h2 class="art-sec-title">Templates</h2>
      <p class="art-sec-desc">What every new cost book starts from. Foundational is your default.</p>
    </div></header>
    <div class="shelf-row">${TEMPLATES.map(tplCard).join('')}</div>
  </div>`;
}

function renderTplDetail(){
  const T=L.tpl, tp=tplById(T.id), x=tplData(T.id), NS=tplNouns(T.id), q=T.q.trim().toLowerCase(), books=tplBooks(T.id);
  const match = n => (!T.dept||n.dept===T.dept) && (!T.trade||n.trade===T.trade) && (!q || (n.noun+' '+n.verbs.join(' ')+' '+n.ptype+' '+n.trade+' '+n.measure).toLowerCase().includes(q));
  const AX = T.axis==='trade' ? {list:TRADES2, of:n=>n.trade, name:'Trades', pick:T.trade} : {list:DEPTS, of:n=>n.dept, name:'Departments', pick:T.dept};
  const shown=NS.filter(match);
  let body, tools;
  // Templates hold structure only: items, tasks, rooms, default trade and Department. Setup, cost and roles live in cost books.
    tools = `<div class="pb-view" id="tplView" aria-label="View">
        <button class="${T.mode==='grid'?'active':''}" title="Grid" aria-label="Grid" onclick="tplSet('mode','grid')"><svg viewBox="0 0 14 14"><rect x="1.5" y="1.5" width="4.5" height="4.5"/><rect x="8" y="1.5" width="4.5" height="4.5"/><rect x="1.5" y="8" width="4.5" height="4.5"/><rect x="8" y="8" width="4.5" height="4.5"/></svg></button>
        <button class="${T.mode==='list'?'active':''}" title="List" aria-label="List" onclick="tplSet('mode','list')"><svg viewBox="0 0 14 14"><path d="M1.5 3.5h11M1.5 7h11M1.5 10.5h11"/></svg></button>
      </div>
      <div class="pb-seg" aria-label="Across the top"><button class="${T.axis==='dept'?'active':''}" onclick="tplSet('axis','dept')">Departments</button><button class="${T.axis==='trade'?'active':''}" onclick="tplSet('axis','trade')">Trades</button></div>
      <select class="pb-sel" aria-label="Department" onchange="tplSet('dept',this.value)"><option value="">All departments</option>${DEPTS.map(d=>`<option${d===T.dept?' selected':''}>${esc(d)}</option>`).join('')}</select>
      <select class="pb-sel" aria-label="Default trade" onchange="tplSet('trade',this.value)"><option value="">All trades</option>${TRADES2.map(d=>`<option${d===T.trade?' selected':''}>${esc(d)}</option>`).join('')}</select>
      <label class="pb-search is-coll${T.q?' has-q':''}" title="Search"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14" stroke-linecap="round"/></svg>
        <input type="text" id="tplQ" placeholder="Search an item, task or product type" value="${esc(T.q)}" oninput="L.tpl.q=this.value;renderTemplateKeep()"></label>
      <span class="pb-tools-sp"></span>
      <button class="btn-s is-ink" type="button" onclick="openAddItem()"><svg viewBox="0 0 12 12" width="10" height="10" style="margin-right:6px;stroke:currentColor;stroke-width:1.6;fill:none"><path d="M6 1.5v9M1.5 6h9"/></svg>Add item</button>`;
    if(T.mode==='grid'){
      const cols = AX.pick?[AX.pick]:AX.list.filter(c=>NS.some(n=>AX.of(n)===c));
      const other = n => T.axis==='trade' ? n.dept : n.trade;
      body = `<div class="tg-wrap"><table class="tg"><thead><tr><th></th>${cols.map(d=>`<th>${esc(d)}</th>`).join('')}</tr></thead><tbody>
      ${ROOMS.map(r=>`<tr><th>${esc(r)}</th>${cols.map(d=>{ const ns=NS.filter(n=>AX.of(n)===d && n.rooms.includes(r));
        return `<td>${ns.map(n=>`<button class="tg-n${match(n)?'':' is-dim'}${T.noun===n.i?' is-sel':''}" type="button" data-i="${n.i}" data-r="${esc(r)}" onclick="openNoun(${n.i})"><span>${esc(n.noun)}<em>${esc(other(n))}</em></span><i>${n.verbs.length}</i></button>`).join('')}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>`;
    } else {
      const ds=AX.list.filter(d=>shown.some(n=>AX.of(n)===d));
      body = shown.length ? `<div class="tl"><div class="tl-hd"><span>Item</span><span>Tasks</span><span>Unit</span><span>${T.axis==='trade'?'Department':'Default trade'}</span><span>Measured by</span><span>Product type</span><span>Priced in</span></div>
        ${ds.map(d=>{ const ns=shown.filter(n=>AX.of(n)===d); return `<div class="tl-grp">${esc(d)}<span>${(c=>c+(c===1?' task':' tasks'))(ns.reduce((k,n)=>k+n.verbs.length,0))}</span></div>`+ns.map(n=>{ const c=nounCov(n,books);
          return `<div class="tl-r${T.noun===n.i?' is-sel':''}" data-i="${n.i}" onclick="openNoun(${n.i})"><span class="tl-nm">${esc(n.noun)}${n.added?'<span class="tpl-new">Added</span>':''}</span>
            <span class="tl-vs">${n.verbs.map(v=>`<span class="vchip">${v}</span>`).join('')}</span><span>${n.unit}</span><span>${esc(T.axis==='trade'?n.dept:n.trade)}</span><span>${esc(n.measure)}</span><span class="muted">${esc(n.ptype)}</span>
            <span class="cov">${!c.tot?'No books yet':c.c===c.tot?'All '+c.tot+(c.tot===1?' book':' books'):c.c+' of '+c.tot+' books'}<span class="bar${c.tot&&c.c===c.tot?' is-done':''}"><i style="width:${c.tot?Math.round(c.c/c.tot*100):0}%"></i></span></span></div>`; }).join(''); }).join('')}</div>`
        : '<div class="shelf-none">No items match.</div>';
    }

  $('vTemplate').innerHTML = `<div class="ov">
    <div class="tpl-crumb"><button type="button" onclick="openTpl(null)">Templates</button><span>/</span><b>${esc(tp.name)}</b></div>
    <div class="card tpl-hero">
      <div class="tpl-hero-top">
        <div>
          <div class="tpl-hero-t">${esc(tp.name)}${tp.def?'<span class="st is-def">Default</span>':''}</div>
          <div class="tpl-hero-s">${esc(tp.use)} · ${tp.from==='Kai'?'Your copy of Kai’s template, loaded with your account':'Copied from '+esc(tp.from)}</div>
        </div>
        <div class="tpl-acts">
          ${tp.def?'':`<button class="btn-s" type="button" onclick="tplMakeDefault('${tp.id}')">Make default</button>`}
          <button class="btn-s" type="button" onclick="openNewTpl('${tp.id}')">Duplicate template</button>
        </div>
      </div>
      <div class="tpl-hero-f">
        <div><span class="k">Tasks</span><span class="v">${tplTaskCount(tp.id)}</span></div>
        <div><span class="k">Groups</span><span class="v">${ROOMS.length}</span></div>
        <div><span class="k">Departments</span><span class="v">${DEPTS.length}</span></div>
        <div><span class="k">Default trades</span><span class="v">${TRADES2.length}</span></div>
        <div><span class="k">Used by ${ti(TIP.usedby)}</span><span class="v">${books.length?`${books.length} ${books.length===1?'cost book':'cost books'}`:'None yet'}</span></div>
        <div><span class="k">Last updated</span><span class="v">${esc(tp.edited.replace(', 2026',''))}, ${esc(editTime(tp))} <span class="v-who"><i class="v-sep">•</i> ${esc(tp.by)}</span></span></div>
      </div>
    </div>
    <div class="tpl-tw"><div class="sec-tools tpl-tools">${tools}</div></div>
    <div id="tplBody">${body}</div>
  </div>`;
}
function renderTemplateKeep(){ const pos=$('tplQ').selectionStart; renderTemplate(); const i=$('tplQ'); i.focus(); i.setSelectionRange(pos,pos); }
function tplSet(k,v){ L.tpl[k]=v; renderTemplate(); }
function tplMakeDefault(id){ TEMPLATES.forEach(t=>t.def=t.id===id); renderTemplate(); toast(`${tplById(id).name} is now the default. New cost books start from it.`); }

/* ── Item panel: edit an item on this template ── */
function openNoun(i){
  const n=tplNoun(L.tpl.id,i); if(!n) return; L.tpl.noun=i; L.tpl.adding=false;
  L.tpl.verb = n.verbs.includes(L.tpl.verb) ? L.tpl.verb : (n.verbs.includes('Replace')?'Replace':n.verbs[0]);
  document.querySelectorAll('.tg-n.is-sel,.tl-r.is-sel').forEach(e=>e.classList.remove('is-sel'));
  renderNounPanel(); openPane();
}
function tplPatch(i, patch, msg){
  BOOKS.forEach(bookData);
  const x=tplData(L.tpl.id), a=x.added.find(n=>n.i===i);
  if(a) Object.assign(a,patch); else x.nouns[i]={...(x.nouns[i]||{}), ...patch};
  touchTpl(); renderTemplate(); if(!patch.removed) renderNounPanel();
  if(msg) toast(msg);
}
function tplRoom(i,r){ const n=tplNoun(L.tpl.id,i), on=n.rooms.includes(r);
  if(on && n.rooms.length===1) return toast('An item needs at least one group');
  tplPatch(i,{rooms: on?n.rooms.filter(x=>x!==r):ROOMS.filter(x=>x===r||n.rooms.includes(x))});
  if(!on) tplFlash(i,r); }
/* Show where a change landed: scroll the grid to the item in that room and flash it yellow. */
function tplFlash(i,r){ setTimeout(()=>{ const el = document.querySelector(`.tg-n[data-i="${i}"][data-r="${r}"]`) || document.querySelector(`.tg-n[data-i="${i}"]`) || document.querySelector(`.tl-r[data-i="${i}"]`);
  if(!el) return; el.scrollIntoView({block:'center',inline:'center',behavior:'smooth'}); el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash'); setTimeout(()=>el.classList.remove('is-flash'),1800); },60); }
function tplVerb(i,v){ const n=tplNoun(L.tpl.id,i), on=n.verbs.includes(v);
  if(on && n.verbs.length===1) return toast('An item needs at least one task');
  tplPatch(i,{verbs: on?n.verbs.filter(x=>x!==v):VERBS.filter(x=>x===v||n.verbs.includes(x))},
    on?`${v} ${n.noun.toLowerCase()} removed from the template`:`${v} ${n.noun.toLowerCase()} added to the template`); }
function tplRemove(i){ const n=tplNoun(L.tpl.id,i); tplPatch(i,{removed:true}); closeSide(); toast(`${n.noun} removed from ${tplName(tplById(L.tpl.id))}. Existing cost books keep it.`); }
const UNITS=['EA','SF','LF','SY','SQ'];
function renderNounPanel(){
  const id=L.tpl.id, tp=tplById(id), n=tplNoun(id,L.tpl.noun); if(!n) return closeSide();
  const v=n.verbs.includes(L.tpl.verb)?L.tpl.verb:n.verbs[0], t=TASKS.find(x=>x.key===n.i+':'+v);
  const pick=(k,opts)=>`<select class="mini-sel" onchange="tplPatch(${n.i},{${k}:this.value},'Saved to ${esc(tplName(tp))}')">${opts.map(o=>`<option${o===n[k]?' selected':''}>${esc(o)}</option>`).join('')}</select>`;
  const live=tplBooks(id).filter(b=>!isMatching(b));
  let across;
  if(n.added || !t) across=`<span class="inh">New cost books on this template get ${esc(n.noun.toLowerCase())}. Cost books already built don't change.</span>`;
  else { const rec=kaiRec(t,'');
    const rows=live.map(b=>{ const e=eff(b,t);
      if(!e.answered) return `<div class="cmp-r is-none"><span class="cmp-nm">${esc(b.market)} · ${esc(b.label||b.job)}</span><span><span class="setup is-kai">Kai budget</span></span><span class="cmp-v">${(()=>{ const k=kaiBudget(t,b.market); return k.labor==null?'—':fmt(round2(k.labor+k.mat))+' /'+n.unit; })()}</span></div>`;
      return `<div class="cmp-r">${bookRef(b, `${esc(b.market)} · ${esc(b.label||b.job)}`, `openBook('${b.id}','pricing');setTimeout(()=>prOpen('${t.key}'),50)`)}<span>${setupTag(e)}</span><span class="cmp-v">${rateText(e,n)}</span></div>`; }).join('');
    across = live.length ? `<div class="cmp"><div class="cmp-r is-hd"><span>Cost book</span><span>Price source</span><span>Rate</span></div>${rows}</div>
      <span class="inh">Click a book to change its answer. Books that haven't answered get Kai's recommendation.</span>` : (()=>{ const wait=tplBooks(id).filter(isMatching);
        return wait.length ? `<div class="cmp"><div class="cmp-r is-hd"><span>Cost book</span><span>Price source</span><span>Rate</span></div>${wait.map(b=>`<div class="cmp-r is-none">${bookRef(b, `${esc(b.market)} · ${esc(b.label||b.job)}`, `openBook('${b.id}')`)}<span><span class="setup is-kai">Matching</span></span><span class="cmp-v">—</span></div>`).join('')}</div>
          <span class="inh">${wait.length===1?'This cost book is':'These cost books are'} still matching ${wait.length===1?'its':'their'} files to the template, so there are no prices to compare yet.</span>`
        : `<span class="inh">No cost books use the ${esc(tplName(tp))} yet. Once one does, you'll see its setup, rate and days for each task here, side by side.</span>`; })(); }
  $('side').innerHTML = `<div class="side-hd"><div><div class="side-eb">${esc(tp.name)} · ${esc(n.dept)}</div><div class="side-t">${esc(n.noun)}</div>
      <div class="side-s">${n.verbs.length} ${n.verbs.length===1?'task':'tasks'} · ${esc(n.trade)} · ${n.unit}</div></div><button class="side-x" type="button" aria-label="Close" onclick="closeSide()">${XSV}</button></div>
    <div class="side-b">
      <div class="side-sec"><span class="side-h">Tasks ${ti(TIP.tasks)}</span>
        <div class="tk-chips">${VERBS.map(x=>`<button type="button" class="tk-chip${n.verbs.includes(x)?' on':''}" onclick="tplVerb(${n.i},'${x}')">${x} ${esc(n.noun.toLowerCase())}<i>${n.verbs.includes(x)?XSV:'<svg viewBox="0 0 12 12"><path d="M6 1.5v9M1.5 6h9"/></svg>'}</i></button>`).join('')}</div></div>
      <div class="side-sec"><span class="side-h">Details ${ti(TIP.details)}</span>
        <div class="kv is-edit">
          <span class="k">Department ${ti(TIP.dept)}</span><span>${pick('dept',DEPTS)}</span>
          <span class="k">Default trade ${ti(TIP.trade)}</span><span>${pick('trade',TRADES2)}</span>
          <span class="k">Unit ${ti(TIP.unit)}</span><span>${pick('unit',UNITS.includes(n.unit)?UNITS:[n.unit,...UNITS])}</span>
          <span class="k">Product Type ${ti(TIP.ptype)}</span><span><input class="mini-in" style="width:100%" value="${esc(n.ptype)}" onchange="tplPatch(${n.i},{ptype:this.value.trim()||'—'},'Saved to ${esc(tplName(tp))}')"></span>
          <span class="k">Measured by ${ti(TIP.measure)}</span><span>${esc(n.measure)}</span>
        </div></div>
      <div class="side-sec"><span class="side-h">Groups ${ti(TIP.rooms)}</span>
        <div class="tk-chips">${ROOMS.map(r=>`<button type="button" class="tk-chip${n.rooms.includes(r)?' on':''}" onclick="tplRoom(${n.i},'${r}')">${esc(r)}<i>${n.rooms.includes(r)?XSV:'<svg viewBox="0 0 12 12"><path d="M6 1.5v9M1.5 6h9"/></svg>'}</i></button>`).join('')}</div></div>
      ${n.added?'':`<div class="side-sec"><div class="pn-sec-h" style="display:flex;justify-content:space-between;align-items:center"><span class="side-h">Default budget by finish level ${ti(TIP.budget)}</span>
          <select class="mini-sel" onchange="L.tpl.mkt=this.value;renderNounPanel()">${Object.keys(MKT_DATA).map(m=>`<option${(L.tpl.mkt||'National')===m?' selected':''}>${m}</option>`).join('')}</select></div>
        <div class="fin">${FINISH.map(([l,k])=>`<div><span class="k">${l}</span><span class="v">${fmt(budget(n,L.tpl.mkt||'National',k))}<i>/${n.unit}</i></span></div>`).join('')}</div>
        <span class="inh">From ${L.tpl.mkt&&L.tpl.mkt!=='National'?esc(L.tpl.mkt)+' ':''}market data. Used as the starting budget until a cost book answers the task.</span></div>`}
      <div class="side-sec"><button class="tpl-rm" type="button" onclick="tplRemove(${n.i})">Remove ${esc(n.noun.toLowerCase())} from this template</button></div>
    </div>`;
}
/* ── Add an item ── */
const ADD = {};
function openAddItem(){
  Object.assign(ADD,{noun:'', dept:'', trade:'', unit:'', ptype:'', rooms:[], verbs:['Install new','Replace','Remove']});
  L.tpl.noun=null; document.querySelectorAll('.tg-n.is-sel,.tl-r.is-sel').forEach(e=>e.classList.remove('is-sel'));
  renderAddPanel(); openPane(); setTimeout(()=>$('addNm')&&$('addNm').focus(),60);
}
function addToggle(k,v){ ADD[k]=ADD[k].includes(v)?ADD[k].filter(x=>x!==v):(k==='rooms'?ROOMS:VERBS).filter(x=>x===v||ADD[k].includes(x)); renderAddPanel(); }
function renderAddPanel(){
  const tp=tplById(L.tpl.id), nm=ADD.noun.trim()||'item', ok=ADD.noun.trim()&&ADD.rooms.length&&ADD.verbs.length&&ADD.dept&&ADD.trade&&ADD.unit;
  const sel=(k,opts)=>`<select class="mini-sel${ADD[k]?'':' is-empty'}" onchange="ADD.${k}=this.value;renderAddPanel()"><option value="">Choose…</option>${opts.map(o=>`<option${o===ADD[k]?' selected':''}>${esc(o)}</option>`).join('')}</select>`;
  const chip=(k,v,lbl)=>`<button type="button" class="tk-chip${ADD[k].includes(v)?' on':''}" onclick="addToggle('${k}','${v}')">${esc(lbl)}<i>${ADD[k].includes(v)?XSV:'<svg viewBox="0 0 12 12"><path d="M6 1.5v9M1.5 6h9"/></svg>'}</i></button>`;
  $('side').innerHTML = `<div class="side-hd"><div><div class="side-eb">${esc(tp.name)}</div><div class="side-t">Add an item</div></div><button class="side-x" type="button" aria-label="Close" onclick="closeSide()">${XSV}</button></div>
    <div class="side-b">
      <div class="side-sec"><span class="side-h">Name ${ti(TIP.name)}</span>
        <input class="fld-in" id="addNm" placeholder="e.g. Mailbox" value="${esc(ADD.noun)}" oninput="ADD.noun=this.value" onchange="renderAddPanel()"></div>
      <div class="side-sec"><span class="side-h">Tasks ${ti(TIP.tasks)}</span><div class="tk-chips">${VERBS.map(v=>chip('verbs',v,v+' '+nm.toLowerCase())).join('')}</div></div>
      <div class="side-sec"><span class="side-h">Details ${ti(TIP.details)}</span>
        <div class="kv is-edit">
          <span class="k">Department ${ti(TIP.dept)}</span><span>${sel('dept',DEPTS)}</span>
          <span class="k">Default trade ${ti(TIP.trade)}</span><span>${sel('trade',TRADES2)}</span>
          <span class="k">Unit ${ti(TIP.unit)}</span><span>${sel('unit',UNITS)}</span>
          <span class="k">Product Type ${ti(TIP.ptype)}</span><span><input class="mini-in" style="width:100%" placeholder="Optional" value="${esc(ADD.ptype)}" oninput="ADD.ptype=this.value"></span>
        </div></div>
      <div class="side-sec"><span class="side-h">Groups ${ti(TIP.rooms)} <em>Pick at least one</em></span><div class="tk-chips">${ROOMS.map(r=>chip('rooms',r,r)).join('')}</div></div>
      <div class="side-sec"><button class="btn-s is-pri" type="button" ${ok?'':'disabled'} onclick="addItem()">Add to ${esc(tp.name)}</button>
        <span class="inh">${ok?'New cost books on this template get it. Cost books already built don’t change.':'Add a name, Department, default trade, unit and at least one group.'}</span></div>
    </div>`;
}
function addItem(){
  const x=tplData(L.tpl.id), i=ADD_I++;
  x.added.push({i, noun:ADD.noun.trim(), dept:ADD.dept, trade:ADD.trade, unit:ADD.unit, ptype:ADD.ptype.trim()||'—', measure:MEASURE[ADD.unit]||'Count', rooms:[...ADD.rooms], verbs:[...ADD.verbs], lab:null, mat:null, added:true});
  touchTpl(); toast(`${ADD.noun.trim()} added to ${tplName(tplById(L.tpl.id))}`);
  L.tpl.q=''; L.tpl.dept=''; L.tpl.trade=''; renderTemplate(); openNoun(i); tplFlash(i, ADD.rooms[0]);
}
/* ── New template ── */
function openNewTpl(src){
  const s=$('ntFrom'); s.innerHTML=TEMPLATES.map(t=>`<option value="${t.id}"${t.id===(src||tplDefault().id)?' selected':''}>${esc(t.name)}${t.def?' (default)':''}</option>`).join('');
  const jobs=[...new Set(BOOKS.map(b=>b.job))];
  $('ntUse').innerHTML=['Any job','Single-family','Multifamily'].map(o=>`<option>${o}</option>`).join('')
    +`<optgroup label="A market">${MARKETS.map(m=>`<option>Market · ${esc(m)}</option>`).join('')}</optgroup>`
    +`<optgroup label="A job type">${jobs.map(j=>`<option>Job type · ${esc(j)}</option>`).join('')}</optgroup>`;
  $('ntName').value = src ? tplById(src).name+' copy' : '';
  ntValidate(); document.body.classList.add('tm-open'); setTimeout(()=>$('ntName').focus(),200);
}
function closeNewTpl(){ document.body.classList.remove('tm-open'); }
function ntValidate(){ const n=$('ntName').value.trim(), dup=TEMPLATES.some(t=>t.name.toLowerCase()===n.toLowerCase());
  $('ntWarn').hidden=!dup; $('ntWarn').textContent=dup?`There's already a template called ${n}.`:''; $('ntGo').disabled=!n||dup; }
function createTpl(){
  const src=$('ntFrom').value, id='tp'+Date.now(), name=$('ntName').value.trim();
  TPL[id]=JSON.parse(JSON.stringify(tplData(src)));
  TEMPLATES.push({id, name, from:tplById(src).name, use:$('ntUse').value, edited:'Nov 24, 2026', by:'Q. Hoang'});
  closeNewTpl(); openTpl(id); toast(`${name} created from ${tplById(src).name}. Edit it as you need.`);
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && document.body.classList.contains('tm-open')) closeNewTpl(); });

/* Scopes using a book: click a status tile (or a count in the versions table) to list them in the side panel. */
const SC={st:null, v:null, on:false};
const STREETS=['Oak St','Peachtree Rd','Elm Ct','Juniper Ave','Lakeview Dr','Maple Way','Ponce Ave','Briarcliff Rd','Spring St','Highland Ave','Dekalb Ave','Moreland Ave','Cedar Ln','Glenwood Ave','Ridge Rd','Piedmont Ave'];
const PMS=['Q. Hoang','M. Abbott','R. Patel','J. Ortiz','S. Kim'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function scopesOf(b){
  if(b._scopes) return b._scopes;
  const SSTL=['Draft','In progress','Completed','Closed','Archived'], out=[];
  (b._vers||[]).forEach(x=>{ if(!x.c) return; x.c.forEach((n,i)=>{ for(let k=0;k<n;k++){ const h=hash(b.id+x.v+i+'-'+k);
    const open=i<2, m=open?10-(h%2):(x.st==='Archived'?2+(h%6):5+(h%5));
    out.push({addr:`${100+(h%9800)} ${STREETS[h%STREETS.length]}`, ver:x.v, st:SSTL[i], pm:PMS[(h>>>3)%PMS.length],
      date:`${MON[m]} ${1+(h>>>5)%28}`, tasks:18+(h>>>7)%60}); } }); });
  return b._scopes=out;
}
function openScopes(st,v){ SC.on=true; SC.st=st; SC.v=v||null; renderScopes(); openPane(); if(L.bookTab==='overview') renderBook(); }
function scSet(k,val){ SC[k]=val; renderScopes(); if(L.bookTab==='overview') renderBook(); }
function renderScopes(){
  const b=BOOKS.find(x=>x.id===L.book); if(!b) return;
  const all=scopesOf(b), SSTL=['Draft','In progress','Completed','Closed','Archived'];
  const inV=all.filter(x=>!SC.v||x.ver===SC.v), list=inV.filter(x=>!SC.st||x.st===SC.st);
  const vers=[...new Set(all.map(x=>x.ver))];
  const vstate=v=>(b._vers.find(x=>x.v===v)||{}).st;
  $('side').innerHTML=`<div class="side-hd"><div><div class="side-eb">${esc(b.market)} · ${esc(b.label||b.job)}</div><div class="side-t">${SC.st?esc(SC.st):'All'} scopes</div>
      <div class="side-s">${list.length} ${list.length===1?'scope':'scopes'}${SC.v?` on ${esc(SC.v)}`:''}</div></div><button class="side-x" type="button" aria-label="Close" onclick="closeSide()">${XSV}</button></div>
    <div class="side-b">
      <div class="side-sec">
        <div class="sc-f"><button type="button" class="${SC.st?'':'on'}" onclick="scSet('st',null)">All <b>${inV.length}</b></button>${SSTL.map(k=>{ const n=inV.filter(x=>x.st===k).length; return `<button type="button" class="${SC.st===k?'on':''}" onclick="scSet('st','${k}')"${n?'':' disabled'}>${k} <b>${n}</b></button>`; }).join('')}</div>
        ${vers.length>1?`<div class="sc-f"><button type="button" class="${SC.v?'':'on'}" onclick="scSet('v',null)">All versions</button>${vers.map(v=>`<button type="button" class="${SC.v===v?'on':''}" onclick="scSet('v','${v}')">${esc(v)}</button>`).join('')}</div>`:''}
      </div>
      <div class="sc-l">${list.length?list.map(x=>`<div class="sc-r"><b>${esc(x.addr)}</b>
          <span class="sc-s"><span>${esc(x.st)}</span><span class="sc-v">${esc(x.ver)}${vstate(x.ver)==='Archived'?' · archived':''}</span></span>
          <span class="sc-m">${esc(b.label||b.job)} · ${x.tasks} tasks · ${x.st==='Draft'?'Created':x.st==='In progress'?'Started':'Finished'} ${x.date} · ${esc(x.pm)}</span></div>`).join('')
        :'<div class="sc-none">No scopes here.</div>'}</div>
    </div>`;
}
function closeSide(){ SC.on=false; SC.st=null; SC.v=null; document.querySelectorAll('.sst-i.is-sel').forEach(e=>e.classList.remove('is-sel')); const s=$('side'); if(s) s.classList.remove('on'); L.tpl.noun=null; L.pr.key=null; document.querySelectorAll('.is-sel').forEach(e=>{ if(e.matches('.tg-n,.tl-r,.pr-r')) e.classList.remove('is-sel'); }); }

/* Detail pane: opens beside the page, below the tabs. The grip hides it to a tab on the edge; drag the divider to resize. */
function openPane(){ $('side').classList.add('on'); }


/* ═══ Demo stub: an approved scope (Flow H) ═══════════════════════════
   The scope screen isn't part of this prototype. This stands in for it so
   "Save as cost book" can be shown. */
const SCX={on:false, id:null};
function openScx(id){ SCX.on=true; SCX.id=id; renderScx(); }
function closeScx(){ SCX.on=false; const el=document.getElementById('scx'); el.classList.remove('on'); el.innerHTML=''; }
function scxRole(){ try{ return parent.KAI.role||'admin'; }catch(e){ return 'admin'; } }
function renderScx(){
  const sc=SCANS.find(x=>x.id===SCX.id), el=document.getElementById('scx');
  const book=BOOKS.find(b=>b.market===sc.market && b.job===sc.job);
  const ts=TASKS.filter(t=>t.verb==='Replace' && t.n.lab>20), off=hash(sc.id)%Math.max(1,ts.length-7);
  const qty=[2,1,140,3,1,6,80], ps=['Fixed price','Fixed price','Allowance at cost','Fixed price','Bid','Fixed material budget','Allowance at cost'];
  const rows=ts.slice(off,off+7).map((t,i)=>{ const k=kaiRec(t,sc.market); return `<tr><td>${esc(taskName(t))}</td><td>${esc(t.n.trade)}</td><td class="num">${qty[i]} ${esc(t.n.unit)}</td><td class="num">${fmt(round2((k.labor||40)*1.08))}</td><td class="num">${k.mat==null?'—':fmt(round2(k.mat))}</td><td>${ps[i]}</td></tr>`; }).join('');
  el.classList.add('on');
  el.innerHTML=`<div class="scx-in">
    <nav class="scx-crumb"><button class="link" type="button" onclick="closeScx()">Scopes</button> / ${esc(sc.addr)}</nav>
    <div class="scx-hd"><div><span class="scx-eb">${esc(sc.job)} · ${esc(sc.market)}, ${esc(sc.st)}</span><h2>${esc(sc.addr.split(',')[0])}</h2>
      <span class="scx-st">Approved · priced and shopped</span></div>
      <div class="scx-act"><button class="btn-s" type="button" onclick="toast('Handed off to the contractor')">Hand off to contractor</button><button class="pb-empty-go" type="button" onclick="scxSave()">Save as cost book</button></div></div>
    ${SCANS.length>1?`<div class="scx-oth">Other approved scopes: ${SCANS.filter(x=>x.id!==sc.id).map(x=>`<button class="link" type="button" onclick="openScx('${x.id}')">${esc(x.addr)}</button>`).join(' · ')}</div>`:''}
    <div class="scx-note" id="scxNote">${book?`${esc(book.market)} · ${esc(title(book))} (${esc(version(book))}) covers ${esc(sc.job)} jobs in ${esc(sc.market)}.`:`No cost book covers ${esc(sc.job)} jobs in ${esc(sc.market)} yet.`}</div>
    <table class="scx-t"><thead><tr><th>Task</th><th>Trade</th><th class="num">Qty</th><th class="num">Labor</th><th class="num">Material</th><th>Price source</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="scx-more">+ ${sc.tasks-7} more tasks</p></div>
    <div class="scx-dlg" id="scxDlg" hidden></div>`;
}
function scxSave(){
  const sc=SCANS.find(x=>x.id===SCX.id), book=BOOKS.find(b=>b.market===sc.market && b.job===sc.job);
  if(scxRole()!=='admin'){ document.getElementById('scxNote').innerHTML='<b style="font-weight:500">Sent to an admin.</b> Only admins save cost books. They’ll see this in Needs your attention.'; return toast('Sent to an admin to approve'); }
  if(!book){ closeScx(); return openNew({scope:sc.id}); }
  const d=document.getElementById('scxDlg'); d.hidden=false;
  d.innerHTML=`<div class="scx-card" role="dialog" aria-modal="true"><b>${esc(book.market)} · ${esc(title(book))} already covers ${esc(sc.job)} jobs in ${esc(sc.market)}</b>
    <p>Update it with this scope’s new tasks and prices, or save the scope as a separate cost book.</p>
    <div class="scx-btns"><button class="btn-s" type="button" onclick="document.getElementById('scxDlg').hidden=true">Cancel</button><button class="btn-s" type="button" onclick="scxNew()">Save as new</button><button class="pb-empty-go" type="button" onclick="scxUpdate('${book.id}')">Update ${esc(book.market)} · ${esc(title(book))}</button></div></div>`;
}
function scxNew(){ const id=SCX.id; closeScx(); openNew({scope:id, name:true}); }
function scxUpdate(bid){ const b=BOOKS.find(x=>x.id===bid), sc=SCANS.find(x=>x.id===SCX.id);
  if(!b.draft){ b.draft='v'+(parseInt((b.live||'v1').slice(1))+1); b.status='prog'; }
  b.dec=makeDec(b,'update',sc.addr.split(',')[0]); closeScx(); openBook(b.id,'decide');
  toast(`Started ${b.draft} from ${sc.addr.split(',')[0]}. ${decItems(b.dec).length} changes need you.`); }
/* What the demo guide in the shell reads to know which step you're on. */
function kaiSnap(){ const g=id=>document.getElementById(id), nbk=BOOKS.filter(b=>/^nb-/.test(b.id)).pop();
  const cur=L.view==='book'?BOOKS.find(b=>b.id===L.book):null, mv=g('nbMkt')?g('nbMkt').value:'';
  return { drawer:document.body.classList.contains('dw-open'), srcs:[...nb.srcs], scans:nb.scans.size, files:nb.files.length,
    mkt:!!(mv&&(mv!==NEW_MKT||g('nmName').value.trim())), job:!!(g('nbJob')&&g('nbJob').value), nb:!!nbk, tab:cur?L.bookTab:null,
    matching:!!(cur&&cur.match), decAll:!!(cur&&cur.dec&&!decOpen(cur.dec)), decDone:!!(cur&&cur.dec&&cur.dec.done),
    pub:!!(cur&&cur.status==='pub'&&(/^nb-/.test(cur.id)||(cur.dec&&cur.dec.kind==='update'))), upd:!!(cur&&cur.dec&&cur.dec.kind==='update'),
    pricing:!!(cur&&L.bookTab==='pricing'), scx:SCX.on, scxDlg:!!(g('scxDlg')&&!g('scxDlg').hidden) }; }
if(APP==='pricebooks' && FLOW==='H') setTimeout(()=>openScx(SCANS[0].id),0);


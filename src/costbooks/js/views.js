/* ═══ Views ═══════════════════════════════════════════════════════════ */
const L = { view:'library', libTab:'books', book:null, bookTab:'overview',
            tpl:{id:null, tab:'tasks', mode:'grid', axis:'dept', q:'', dept:'', trade:'', noun:null, verb:null},
            pr:{group:'dept', show:'all', q:'', key:null, finish:'Standard'} };
const $ = id => document.getElementById(id);
const XSV='<svg viewBox="0 0 14 14"><path d="M3 3l8 8M11 3l-8 8"/></svg>';
const LOCK='<svg viewBox="0 0 16 16"><rect x="3.5" y="7" width="9" height="6.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';

function tabsHtml(list, cur, fn){
  return list.map(([k,l,off])=>`<span class="wmode-wrap${k===cur?' active':''}"><button class="wmode${k===cur?' active':''}${off?' is-off':''}" type="button" ${off?'':`onclick="${fn}('${k}')"`}>${l}${off?`<span class="wmode-tag">${off}</span>`:''}</button></span>`).join('');
}
function showView(){
  const lib=L.view==='library', b=L.book&&BOOKS.find(x=>x.id===L.book);
  $('vBooks').hidden = !(lib && L.libTab==='books');
  $('vTemplate').hidden = !(lib && L.libTab==='template');
  $('vBook').hidden = lib;
  /* Cost books and Templates live in the black bar, so they're one click away from anywhere. */
  /* Inside a cost book, the cost book title is "you are here"; Cost books drops its underline and reads as the way back. */
  const navOn = lib ? L.libTab : (APP==='templates'?'template':'books');
  $('tbNav').innerHTML=(APP==='templates'?[['template','Templates']]:[['books','Cost books']]).map(([k,l])=>`<button type="button" class="tb-nav-i${k===navOn?' is-on':''}" onclick="navTo('${k}')"${!lib&&k==='books'?' title="Back to all cost books"':''}>${l}</button>`).join('');
  document.querySelector('.work-hdr').hidden = lib;
  $('bkCrumb').hidden = lib;
  if(!lib) $('bkCrumb').innerHTML = `<button type="button" onclick="goBack()">${L.fromTpl&&tplById(L.fromTpl)?esc(tplById(L.fromTpl).name):'Cost books'}</button><span class="bk-crumb-s">/</span><b>${esc(b.market)} · ${esc(b.label||b.job)}</b><span class="bk-crumb-v">${esc(version(b))}</span>`;
  document.body.classList.toggle('is-lib', lib);
  $('workTabs').innerHTML = lib ? ''
    : isMatching(b) ? tabsHtml([['review','Review'],['overview','Overview'],['trades','Trades & Departments','After review'],['pricing','Pricing','After review'],['shop','Shop','After review']], L.bookTab, 'bookTab')
    : tabsHtml([...(b.dec&&!b.dec.done?[['decide',`Review <i class="wmode-n">${decOpen(b.dec)}</i>`]]:[]),['overview','Overview'],['trades','Trades & Departments'],['pricing','Pricing'],['shop','Shop']], L.bookTab, 'bookTab');
  $('tbBack').hidden = true;
  $('tbBack').title = L.fromTpl&&tplById(L.fromTpl) ? 'Back to the '+tplName(tplById(L.fromTpl)) : 'Back to Cost books';
  $('tbT').textContent = lib ? (APP==='templates'?'Templates':'Cost books') : `Cost book · ${b.market} · ${b.label||b.job}`;
  $('tbS').textContent = lib ? '' : version(b);
  $('tbS').hidden = lib;
  const cta=$('tbCta');
  cta.classList.toggle('is-quiet', lib && L.libTab==='books' && !BOOKS.length);
  if(lib){ cta.hidden=false; const t=L.libTab==='template'; cta.innerHTML='<svg viewBox="0 0 12 12"><path d="M6 1.5v9M1.5 6h9"/></svg>'+(t?'New template':'New cost book'); cta.onclick=t?()=>openNewTpl(L.tpl.id):openNew; }
  else if(isMatching(b)){ cta.hidden=!!b.reading; cta.textContent='Finish review'; cta.onclick=()=>finishReview(b.id); }
  else if(b.dec&&!b.dec.done){ cta.hidden=false; cta.textContent='Finish review'; cta.onclick=()=>finishDecide(b.id); }
  else if(b.id==='kai-base'){ cta.hidden=false; cta.textContent='Upload files'; cta.onclick=()=>openKaiEdit(); }
  else if(b.status==='pub'){ cta.hidden=false; cta.textContent=`Start ${nextV(b.live)}`; cta.onclick=()=>startVersion(b); }
  else { cta.hidden=false; cta.textContent=`Publish ${b.draft}`; cta.onclick=()=>publish(b); }
  /* The blue info bar explains the library pages; inside a cost book it's gone. */
  const tpOn = lib && L.libTab==='template';
  $('pbStrip').hidden = !lib || (tpOn ? !!L.tplStripOff : !!L.stripOff);
  $('pbStripT').textContent = tpOn
    ? `Templates hold the items, tasks and groups new cost books start from. Cost books already built don’t change.`
    : `Each cost book holds the prices, setup and contractors for one market and job type. New scopes start with these; existing scopes don’t change.`;
  closeSide();
  document.querySelector('.work-body').scrollTop=0;
}
const nextV = v => 'v'+((parseInt((v||'v0').slice(1))||0)+1);
function libTab(k){ L.libTab=k; if(k==='template'){ L.tpl.id=null; closeSide(); } showView(); if(k==='template') renderTemplate(); else render(); }
function bookTab(k){ if(SC.on) closeSide(); L.bookTab=k; showView(); renderBook(); }
function openBook(id, tab){ if(SC.on) closeSide(); if(!tab||tab==='review'){ const bb=BOOKS.find(x=>x.id===id); if(bb&&isMatching(bb)){ if(bb.reading) tab='review'; else { toDecide(bb); tab='decide'; } } } L.fromTpl = L.view==='library' && L.libTab==='template' ? L.tpl.id : (L.view==='book' ? L.fromTpl : null); L.view='book'; L.book=id; L.bookTab=tab||'overview'; L.pr.key=null; showView(); renderBook(); }
function closeBook(){ L.view='library'; L.libTab='books'; L.fromTpl=null; showView(); render(); }
function backToTpl(id){ L.fromTpl=null; openTpl(id); }
function navTo(k){ L.fromTpl=null; if(k==='template') openTpl(null); else closeBook(); }
function goBack(){ const t=L.fromTpl&&tplById(L.fromTpl); if(t) backToTpl(t.id); else closeBook(); }
function startVersion(b){ logChange(b,`Started ${nextV(b.live)} from ${b.live}`); b.draft=nextV(b.live); b.status='prog'; b.edited='Nov 23, 2026'; toast(`${b.draft} started. Scopes keep using ${b.live} until you publish.`); showView(); renderBook(); }
function publish(b){
  const n=todo(b);
  if(n && !confirm2(b,n)) return;
  logChange(b,`Published ${b.draft}`); b.live=b.draft; b.draft=null; b.status='pub'; b.edited='Nov 23, 2026';
  toast(`${b.live} published. Open scopes keep their version until they choose to update.`); showView(); renderBook();
}
function confirm2(b,n){ return window.__forcePublish || (toast(`${n} setup items are still open. Click Publish again to publish anyway.`), (window.__forcePublish=true, setTimeout(()=>window.__forcePublish=false,4000), false)); }


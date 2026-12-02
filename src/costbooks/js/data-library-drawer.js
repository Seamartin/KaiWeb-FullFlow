/* ── Sample data ─────────────────────────────────────────────────────
   One book per market + job type. Numbers follow the wireframes where
   they give them (Atlanta · Turn: 212 tasks, v2 live 4 open / 34 closed,
   v1 12 closed, cloned to Tampa and Charlotte). */
const TEMPLATE_TASKS = 212;
const BOOKS = [
  { id:'atl-turn', tpl:'turn', market:'Atlanta', job:'Turn', status:'prog', live:'v2', draft:'v3',
    open:4, closed:46, edited:'Nov 20, 2026', by:'Q. Hoang',
    from:'First scan at 412 Oak St + partner input (2 historical scopes, 1 cost book)',
    clonedFrom:null, clonedTo:['Tampa · Turn','Charlotte · Turn'],
    chk:{trades:[13,14,'HVAC has no contractor'], pricing:[212,212], durations:[180,212], shop:11} },
  { id:'atl-reno', tpl:'atl', market:'Atlanta', job:'Renovation', status:'pub', live:'v1', draft:null,
    open:7, closed:19, edited:'Oct 02, 2026', by:'M. Abbott',
    from:'Partner input (cost book · Atlanta 2025)', clonedFrom:null, clonedTo:[],
    chk:{trades:[14,14], pricing:[212,212], durations:[212,212], shop:0} },
  { id:'tpa-turn', tpl:'turn', market:'Tampa', job:'Turn', status:'pub', live:'v2', draft:null,
    open:12, closed:40, edited:'Nov 11, 2026', by:'Q. Hoang',
    from:'Cloned from Atlanta · Turn v2', clonedFrom:'Atlanta · Turn', clonedTo:[],
    chk:{trades:[14,14], pricing:[212,212], durations:[212,212], shop:0} },
  { id:'tpa-unit', tpl:'mf', market:'Tampa', job:'Unit Turn', status:'draft', live:null, draft:'v1', multi:true,
    open:0, closed:0, edited:'Nov 21, 2026', by:'T. Oyelaran',
    from:'Saved from an approved scope · Unit type A2, 2BR/2BA', clonedFrom:null, clonedTo:[],
    chk:{trades:[12,14,'Countertops and HVAC have no contractor'], pricing:[164,212], durations:[120,212], shop:6} },
  { id:'clt-turn', tpl:'turn', market:'Charlotte', job:'Turn', status:'pub', live:'v1', draft:null,
    open:3, closed:8, edited:'Sep 28, 2026', by:'M. Abbott',
    from:'Cloned from Atlanta · Turn v2', clonedFrom:'Atlanta · Turn', clonedTo:[],
    chk:{trades:[14,14], pricing:[212,212], durations:[198,212], shop:0} },
  { id:'ilm-acq', tpl:'found', market:'Wilmington', job:'Acquisition', status:'draft', live:null, draft:'v1',
    open:0, closed:0, edited:'Nov 22, 2026', by:'Q. Hoang',
    from:'First scan at 3484 South Main St + 2 historical scopes + 1 cost book',
    clonedFrom:null, clonedTo:[], match:{ok:186, review:9, none:4} },
];
/* Templates: Foundational is the org's own copy of Kai's; the rest are copies of it. All editable. */
const TEMPLATES = [
  {id:'found', name:'Foundational', def:true, from:'Kai', use:'Any job', edited:'Nov 18, 2026', by:'Q. Hoang'},
  {id:'turn',  name:'Turn',         from:'Foundational', use:'Job type · Turn',  edited:'Oct 30, 2026', by:'Q. Hoang'},
  {id:'mf',    name:'Multifamily',  from:'Foundational', use:'Multifamily',      edited:'Nov 12, 2026', by:'T. Oyelaran'},
  {id:'atl',   name:'Atlanta',      from:'Foundational', use:'Market · Atlanta', edited:'Sep 09, 2026', by:'M. Abbott'},
];
/* ── Demo states, picked from the switcher in the shell ──
   new   : a brand-new org. Foundational template only, no cost books, no markets.
   first : one market (Atlanta) and its first cost book, just read from partner files and waiting on review.
   est   : an established org (all the sample data). */
/* Which prototype this page is running in: the Cost books mockup, or the separate Templates one. */
const APP = (()=>{ try{ return parent.KAI_APP || 'pricebooks'; }catch(e){ return 'pricebooks'; } })();
const DEMO = APP==='templates' ? {mode:'est', markets:[], books:[]} : (()=>{ try{ return parent.KAI || {mode:'est', markets:[], books:[]}; }catch(e){ return {mode:'est', markets:[], books:[]}; } })();
/* Price sources (match the Shop with Kai board). Document is ours; the board doesn't have it yet. */
const SRC_LBL={Fixed:'Fixed price', Budget:'Fixed material budget', Allowance:'Allowance at cost', Bid:'Bid', None:'Document'};
const SRC_SHORT={Fixed:'Fixed price', Budget:'Material budget', Allowance:'Allowance', Bid:'Bid', None:'Document'};
const isAllow = s => s==='Allowance' || s==='Budget';   /* both carry a material amount on top of labor */
/* Who's looking (demo): admin, manager or contractor. Only admins change cost books. */
const ROLE = APP==='templates' ? 'admin' : (()=>{ try{ return parent.KAI.role || 'admin'; }catch(e){ return 'admin'; } })();
if(ROLE!=='admin') document.body.classList.add('is-viewonly');
/* A template's name: a link in the Templates prototype, plain text in the Cost books one. */
const tplRef = (t,label) => APP==='templates' ? `<button class="link" type="button" onclick="openTpl('${t.id}')">${label}</button>` : `<span class="tpl-ref">${label}</span>`;
/* A cost book's name: a link in the Cost books prototype, plain text in the Templates one. */
const bookRef = (b,label,onclick) => APP==='pricebooks' ? `<button class="cmp-nm link" type="button" onclick="${onclick}">${label}</button>` : `<span class="cmp-nm">${label}</span>`;
if(DEMO.mode!=='est'){
  BOOKS.length=0; TEMPLATES.splice(1);
  if(DEMO.mode==='kai') BOOKS.push({ id:'kai-base', tpl:'found', market:'Nationwide', job:'Kai cost book', status:'pub', live:'v1', draft:null,
    open:0, closed:0, edited:'Dec 1, 2026', by:'Kai', from:'Foundational Template · tasks only, no prices', clonedTo:[], clonedFrom:null,
    chk:{trades:[0,14,'No contractors yet'], pricing:[0,TEMPLATE_TASKS], durations:[0,TEMPLATE_TASKS], shop:TEMPLATE_TASKS} });
  if(DEMO.mode==='first') BOOKS.push({ id:'demo-atl', tpl:'found', market:'Wilmington', job:'Acquisition', status:DEMO.atlLive?'pub':'draft', live:DEMO.atlLive?'v1':null, draft:DEMO.atlLive?null:'v1',
    open:0, closed:0, edited:'Dec 1, 2026', by:'Q. Hoang', from:'Kai cost book + partner files (Estimates_2025.xlsx, Cost book 2025.xlsx)',
    clonedFrom:null, clonedTo:[], match:DEMO.atlLive?null:{ok:188, review:9, none:4}, chk:{trades:[14,14], pricing:[212,212], durations:[212,212], shop:0},
    files:[{name:'Atlanta_scopes_2025.xlsx',kind:'Historical scope'},{name:'Turn_jobs_Q3.pdf',kind:'Historical scope'},{name:'Atlanta cost book 2025.xlsx',kind:'Cost book'}] });
}
/* Every market the org has, for the New cost book picker. In the full sample it's the Markets page's list. */
const EST_MARKETS = ['Atlanta','Savannah','Tampa','Orlando','Jacksonville','Broward','Charlotte','Raleigh','Wilmington','Carolina Beach','Nashville','Dallas','Houston','Austin','Phoenix','Colorado','Las Vegas','Madison','Chicago','Columbus','Upper Marlboro','Philadelphia'];
const US_STATES = [['AL','Alabama'],['AK','Alaska'],['AZ','Arizona'],['AR','Arkansas'],['CA','California'],['CO','Colorado'],['CT','Connecticut'],['DE','Delaware'],['DC','District of Columbia'],['FL','Florida'],['GA','Georgia'],['HI','Hawaii'],['ID','Idaho'],['IL','Illinois'],['IN','Indiana'],['IA','Iowa'],['KS','Kansas'],['KY','Kentucky'],['LA','Louisiana'],['ME','Maine'],['MD','Maryland'],['MA','Massachusetts'],['MI','Michigan'],['MN','Minnesota'],['MS','Mississippi'],['MO','Missouri'],['MT','Montana'],['NE','Nebraska'],['NV','Nevada'],['NH','New Hampshire'],['NJ','New Jersey'],['NM','New Mexico'],['NY','New York'],['NC','North Carolina'],['ND','North Dakota'],['OH','Ohio'],['OK','Oklahoma'],['OR','Oregon'],['PA','Pennsylvania'],['RI','Rhode Island'],['SC','South Carolina'],['SD','South Dakota'],['TN','Tennessee'],['TX','Texas'],['UT','Utah'],['VT','Vermont'],['VA','Virginia'],['WA','Washington'],['WV','West Virginia'],['WI','Wisconsin'],['WY','Wyoming']];
/* Tell the Markets page (if it's open) about a market or cost book made here. */
function kaiMarkets(fn,arg){ try{ const w=parent.document.getElementById('pg-markets').contentWindow; if(w && w[fn]) w[fn](arg); }catch(e){} }
/* Time of the last update: real when edited here, otherwise a fixed sample time. */
const nowTime = () => new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
const editTime = o => o.time || (()=>{ let h=0; for(const c of (o.id||o.name||'')) h=(h*31+c.charCodeAt(0))>>>0; const hr=8+h%10, mn=(h>>4)%60; return `${hr>12?hr-12:hr}:${String(mn).padStart(2,'0')} ${hr>=12?'PM':'AM'}`; })();
/* Where a book came from, in a few words. The full detail shows on hover. */
const fromShort = b => { const f=b.from||''; if(/^Saved from/.test(f)) return 'Saved from a scope'; const scan=/first scan/i.test(f), files=/partner|historical|cost book|price book|files/i.test(f);
  return scan&&files ? 'First scan + partner files' : files ? 'Partner files' : scan ? 'First scan' : f; };
const tplById  = id => TEMPLATES.find(t=>t.id===id);
const tplDefault = () => TEMPLATES.find(t=>t.def) || TEMPLATES[0];
const tplOf    = b => tplById(b.tpl) || tplDefault();
const tplName  = t => t.name+' template';
const tplBooks = id => BOOKS.filter(b=>tplOf(b).id===id);
const MARKETS = [...new Set(BOOKS.map(b=>b.market))];
/* Cost book words stay apart from scope words (Draft, In progress, Completed, Closed, Archived). */
/* One verb, publish. Published books may also have unpublished changes (a new version being edited). */
const ST_LABEL = {pub:'Published', prog:'Published', draft:'Not published'};
/* One tag set for version states everywhere: same as the cost book list. */
const verTag = st => `<span class="st ${st==='Published'?'is-pub':st==='Archived'?'is-arch':st==='Unpublished'?'is-unpub':'is-draft'}">${esc(st)}</span>`;
const inFilter = (b,f) => f==='all' || (f==='pub' ? b.status!=='draft' : b.status===f);
const ST_TIP = {
  pub:'Published: scopes can use this cost book. New scopes start from the published version.',
  draft:'Not published: this cost book is still being set up. No scopes can use it until you publish it.',
  prog:'Unpublished changes: someone is editing the next version. Scopes keep using the published version until you publish the changes.' };
const stTag = b => `<span class="st is-${b.status==='prog'?'pub':b.status}" data-tip="${ST_TIP[b.status==='prog'?'pub':b.status]}">${ST_LABEL[b.status]}</span>${b.status==='prog'?`<span class="st-flag" data-tip="${ST_TIP.prog}">Unpublished changes</span>`:''}`;
/* A draft that's still matching its sources to the Foundational Template. */
const isMatching = b => !!b.match;

const state = { filter:'all', view:'grid', open:new Set() };

/* What's left to set up, as one count for the row and a list for the detail. */
function todo(b){
  if(isMatching(b)) return b.match.review + b.match.none;
  if(b.dec && !b.dec.done) return decOpen(b.dec);
  /* Unpriced tasks don't block publishing: scopes ask for those prices. Missing contractors do. */
  const c=b.chk; return c.trades[1]-c.trades[0];
}
function version(b){
  if(isMatching(b)) return 'v1 · building · matching';
  if(b.live && b.draft) return b.live+' published · editing '+b.draft;
  return b.live ? b.live+' published' : b.draft;
}
const esc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function visible(){
  const q=(document.getElementById('sbQ').value||'').trim().toLowerCase();
  return BOOKS.filter(b=>inFilter(b,state.filter)
    && (!q || (b.market+' '+b.job).toLowerCase().includes(q)));
}

/* ── Overview ── */
const CHECK='<svg viewBox="0 0 12 12"><path d="M2.5 6.2 5 8.6l4.5-5"/></svg>';
function chkLine(done, html){ return `<div class="chk-i${done?' is-done':''}"><span class="m">${done?CHECK:'<i></i>'}</span><span>${html}</span></div>`; }
function detail(b){
  const left = `<div class="rec-dt-col">
      <span class="rec-dt-lbl">About this book</span>
      <div><span class="ov-k">Started from</span><span class="ov-v">${esc(b.from)}</span></div>
      <div><span class="ov-k">Last edited</span><span class="ov-v">${esc(b.edited)}<i>${esc(b.by)}</i></span></div>
      ${b.clonedTo.length?`<div><span class="ov-k">Cloned to</span><span class="ov-v">${b.clonedTo.map(esc).join(', ')}</span></div>`:''}
    </div>`;
  let right;
  if(isMatching(b)){
    const m=b.match;
    right = `<div class="rec-dt-col">
      <span class="rec-dt-lbl">Matching to Kai tasks</span>
      <div class="chk">
        ${chkLine(true, `<b>${m.ok}</b> lines matched`)}
        ${chkLine(false, `<b>${m.review}</b> lines need review`)}
        ${chkLine(false, `<b>${m.none}</b> lines had no match and are flagged`)}
      </div>
      <button class="dt-open" type="button" onclick="event.stopPropagation();openBook('${b.id}','review')">Review matches</button>
    </div>`;
  } else {
    const c=b.chk;
    right = `<div class="rec-dt-col">
      <span class="rec-dt-lbl">Setup checklist</span>
      <div class="chk">
        ${chkLine(c.trades[0]===c.trades[1], `Trades: <b>${c.trades[0]} of ${c.trades[1]}</b> assigned${c.trades[2]?' · '+esc(c.trades[2]):''}`)}
        ${chkLine(!(c.notPriced), `Pricing: <b>${c.inBook!=null?c.inBook:c.pricing[0]} tasks</b> in this book${c.notPriced?` · ${c.notPriced} use Kai’s budget`:''}`)}
        ${chkLine(true, `Shop: every task has a product · ${c.shop?c.shop+' are Kai picks':'all picked by you'}`)}
      </div>
    </div>`;
  }
  return left+right;
}
/* How far along setup is, 0–1, for the card's bar. */
function progress(b){
  if(isMatching(b)){ const m=b.match, t=m.ok+m.review+m.none; return t? m.ok/t : 0; }
  if(b.dec && !b.dec.done){ const n=decItems(b.dec).length; return n?(n-decOpen(b.dec))/n:1; }
  const c=b.chk;
  return c.trades[0]/c.trades[1];
}

/* The few things that most need someone, across every book. */
function needs(){
  const out=[];
  BOOKS.filter(b=>isMatching(b) && (b.match.review+b.match.none)).forEach(b=>out.push({cls:'is-build', book:b.market+' · '+b.job,
    t:`${b.match.review+b.match.none} lines to review`,
    d:`${b.match.ok} lines matched Kai tasks. ${b.match.review} need a decision and ${b.match.none} had no match.`,
    go:'Review matches', fn:`openBook('${b.id}','review')`}));
  BOOKS.filter(b=>b.dec && !b.dec.done).forEach(b=>out.push({cls:'is-build', book:b.market+' · '+(b.label||b.job),
    t:`${decOpen(b.dec)} decisions to make`, d:'Kai set up every task. It needs you for contractors and products it wasn’t sure about.',
    go:'Review', fn:`openBook('${b.id}','decide')`}));
  BOOKS.filter(b=>b.status==='prog' && todo(b)).forEach(b=>out.push({cls:'', book:b.market+' · '+b.job,
    t:`${todo(b)} ${todo(b)===1?'trade needs':'trades need'} a contractor`,
    d:`${b.chk.trades[2]||'Some trades have no contractor'}. Scopes fall back to the General Contractor until you pick one.`,
    go:'Finish setup', fn:`pickBook('${b.id}')`}));
  const noCo=BOOKS.filter(b=>b.chk && b.chk.trades[0]<b.chk.trades[1] && /HVAC/.test(b.chk.trades[2]||''));
  if(noCo.length) out.push({cls:'is-quiet', book:'Trades', t:`HVAC has no contractor in ${noCo.length} books`,
    d:noCo.map(b=>b.market+' · '+b.job).join(' and ')+'. Scopes using these books can’t assign HVAC tasks.',
    go:'Assign contractor', fn:`openBook('${noCo[0].id}','trades')`});
  return out.slice(0,3);
}

const PIN='<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><path d="M12 6.6l3 1.9v3.5l-3 1.9-3-1.9V8.5l3-1.9Z"/></svg>';
function mktSummary(m){
  const bs=BOOKS.filter(b=>b.market===m), open=bs.reduce((n,b)=>n+b.open,0);
  return `<b>${bs.length} ${bs.length===1?'book':'books'}</b> · ${open?open+' open scopes':'no scopes yet'}`;
}
const CLONE='<svg viewBox="0 0 14 14"><rect x="4.5" y="4.5" width="7.5" height="7.5"/><path d="M9.5 4.5V2H2v7.5h2.5"/></svg>';
const ARROW='<svg viewBox="0 0 10 10"><path d="M2 5h6M5.5 2.5 8 5 5.5 7.5"/></svg>';
const PLUS='<svg viewBox="0 0 14 14"><path d="M7 2v10M2 7h10"/></svg>';
function bookCard(b){
  const n=todo(b), p=Math.round(progress(b)*100);
  const barCls = isMatching(b) ? 'is-build' : (n?'':'is-done');
  const fresh = isMatching(b) && !!b.reading;
  const lbl = fresh ? `<b>Matching</b><span>Reading your files</span>` : isMatching(b) ? `<b>Matching</b><span>${n} to review</span>`
            : (n ? `<b>Setup ${p}%</b><span>${n} to finish</span>` : `<b>Ready</b><span>Setup complete</span>`);
  const scopes = b.open||b.closed ? `<span><b>${b.open} open</b> · ${b.closed} closed</span>` : `<span>No scopes yet</span>`;
  return `<button class="book" type="button" onclick="pickBook('${b.id}')">
    <div class="book-top">
      <div><div class="book-nm">${esc(b.label||b.job)}</div>
        <div class="book-ver">${esc(version(b))}${b.multi?' · Multifamily':''}${b.clonedFrom?' · From '+esc(b.clonedFrom.split(' · ')[0]):''}</div></div>
      <span class="st-wrap">${stTag(b)}</span>
    </div>
    <div class="book-prog">
      <div class="book-prog-l">${lbl}</div>
      <div class="bar ${barCls}"><i style="width:${p}%"></i></div>
    </div>
    <div class="book-foot">${scopes}<span>Edited ${esc(b.edited.replace(', 2026',''))}</span></div>
  </button>`;
}

function renderOv(list){
  /* A new org: no cost books yet. One clear way in. */
  const empty=!BOOKS.length;
  document.querySelector('.pb-tools').style.display=empty?'none':'';
  document.getElementById('tbCta').classList.toggle('is-quiet', empty && (typeof L==='undefined' || (L.view==='library' && L.libTab==='books'))); document.querySelector('.pb-hdr').style.display=empty?'none':'';
  if(ROLE==='contractor'){
    document.querySelector('.pb-tools').style.display='none'; document.querySelector('.pb-hdr').style.display='none'; document.getElementById('needs').innerHTML='';
    document.getElementById('books').innerHTML=`<div class="pb-empty"><span class="pb-empty-eb">Cost books</span><h2 class="pb-empty-t">Cost books are run by your company’s admins</h2>
      <p class="pb-empty-d">Your scopes still get their prices, products and contractors from them. Ask an admin if something looks wrong.</p></div>`;
    return;
  }
  document.getElementById('tbCta').style.display = empty ? 'none' : '';
  if(empty && ROLE!=='admin'){
    document.getElementById('needs').innerHTML='';
    document.getElementById('books').innerHTML=`<div class="pb-empty"><span class="pb-empty-eb">Cost books</span><h2 class="pb-empty-t">No cost books yet</h2>
      <p class="pb-empty-d">Only admins set up cost books. Until there’s one for a market and job type, scopes there use Kai’s budget for the job’s finish level.</p></div>`;
    return;
  }
  if(empty){
    const sc=SCANS[0];
    document.getElementById('needs').innerHTML='';
    document.getElementById('books').innerHTML=`<div class="pb-empty">
      <span class="pb-empty-eb">Cost books</span>
      <h2 class="pb-empty-t">Set up your first cost book</h2>
      <p class="pb-empty-d">Your prices and contractors for one market and job type. New scopes there start with them filled in.</p>
      <ol class="pe-steps">
        <li class="pe-step is-on"><span class="pe-n">1</span><div class="pe-b"><b>Start from what you have</b>
          <div class="pe-opts">
            ${sc?`<button class="pe-opt is-rec" type="button" data-go="scope" onclick="openNew({scope:'${sc.id}'})"><span class="pe-ot"><b>Your scope at ${esc(sc.addr.split(',')[0])}</b><em>Recommended</em></span>
              <span class="pe-od">${sc.tasks} tasks you priced on ${sc.date}. They become your ${esc(sc.market)} · ${esc(sc.job)} prices.</span><span class="pe-go">Use this scope</span></button>`:''}
            <button class="pe-opt${sc?'':' is-rec'}" type="button" data-go="files" onclick="openNew({files:1})"><span class="pe-ot"><b>Upload files</b></span>
              <span class="pe-od">Old estimates, cost books or spreadsheets. Kai matches each line to its tasks.</span><span class="pe-go">Upload files</span></button>
          </div>
          <button class="link pe-scratch" type="button" data-go="scratch" onclick="openNew({scratch:1})">Or start empty and add tasks as you go</button></div></li>
        <li class="pe-step"><span class="pe-n">2</span><div class="pe-b"><b>Confirm the market and job type</b><span>${sc?'Filled in from your scope.':'New market? Add its city, state and zips.'}</span></div></li>
        <li class="pe-step"><span class="pe-n">3</span><div class="pe-b"><b>Review, then publish</b><span>Pick the default contractors and confirm a few products.</span></div></li>
      </ol>
    </div>`;
    return;
  }
  /* Needs you */
  const nd=ROLE==='admin'?needs():[];
  const needHtml = nd.length ? `
    <header class="art-sec-hdr">
      <div class="art-sec-hdr-l">
        <h2 class="art-sec-title">Needs your attention</h2>
        <p class="art-sec-desc">What's left before these books are ready for scopes.</p>
      </div>
    </header>
    <div class="need-grid">${nd.map(x=>`<div class="need ${x.cls}">
      <span class="need-book">${esc(x.book)}</span>
      <span class="need-t">${esc(x.t)}</span>
      <span class="need-d">${esc(x.d)}</span>
      <button class="need-go" type="button" onclick="${x.fn}">${esc(x.go)}${ARROW}</button>
    </div>`).join('')}</div>` : '';

  /* Cost books: grid (bookshelf) or list (table) */
  let body;
  if(state.view==='grid'){
    const ms=[...new Set(list.map(b=>b.market))];
    body = ms.length ? `<div class="shelf">${ms.map(m=>{
      const bs=list.filter(b=>b.market===m);
      return `<div class="shelf-mkt" data-mkt="${esc(m)}">
        <div class="shelf-hd"><span class="shelf-nm">${esc(m)}</span><span class="shelf-ct">${mktSummary(m)}</span></div>
        <div class="shelf-row">${bs.map(bookCard).join('')}</div>
      </div>`;}).join('')}</div>` : '<div class="shelf-none">No cost books match these filters.</div>';
  } else {
    const rows = list.length ? list.map(b=>{
      const n=todo(b), isOpen=state.open.has(b.id);
      const setup = isMatching(b)
        ? `<span class="rec-v is-todo">${n} to review</span>`
        : (n ? `<span class="rec-v is-todo">${n} to finish</span>` : `<span class="rec-v is-done">Complete</span>`);
      return `<div class="rec-item${isOpen?' is-open':''}">
        <div class="rec-row${isOpen?' is-open':''}" onclick="toggleRow('${b.id}')">
          <button class="rec-caret" type="button" aria-label="Details"><svg viewBox="0 0 12 12"><path d="M3 4.5l3 3 3-3"/></svg></button>
          <span data-lbl="Cost book"><button type="button" class="rec-nm" data-tip="Open cost book" onclick="event.stopPropagation();openBook('${b.id}')">${esc(b.market)} · ${esc(b.label||b.job)}</button><span class="rec-sub">${b.multi?'Multifamily · ':''}Edited ${esc(b.edited)}</span></span>
          <span data-lbl="Status"><span class="st-wrap">${stTag(b)}</span></span>
          <span data-lbl="Version"><span class="rec-v${isMatching(b)?' is-muted':''}">${esc(version(b))}</span></span>
          <span data-lbl="Scopes"><span class="rec-v${b.open||b.closed?'':' is-muted'}">${b.open||b.closed?`${b.open} open<small>${b.closed} closed</small>`:'None yet'}</span></span>
          <span data-lbl="Setup">${setup}</span>
          <span data-lbl="Cloned" class="rec-c-r"><span class="rec-v${b.clonedFrom||b.clonedTo.length?'':' is-muted'}">${b.clonedFrom?'From '+esc(b.clonedFrom.split(' · ')[0]):(b.clonedTo.length?'To '+b.clonedTo.length+' markets':'—')}</span></span>
        </div>
        <div class="rec-dt">${detail(b)}</div>
      </div>`;
    }).join('') : '<div class="rec-none">No cost books match these filters.</div>';
    body = `<div class="rec-table">${rows}</div>`;
  }
  const mk=new Set(BOOKS.map(b=>b.market)).size;
  document.getElementById('needs').innerHTML = needHtml;
  document.getElementById('books').innerHTML = body;
  (document.getElementById('pbDesc')||{}).textContent = `${BOOKS.length} books in ${mk} markets.`;
  const q=(document.getElementById('sbQ').value||'').trim().toLowerCase();
  const qm=BOOKS.filter(b=>!q||(b.market+' '+b.job).toLowerCase().includes(q));
  document.querySelectorAll('#seg i[data-c]').forEach(el=>{const k=el.dataset.c; el.textContent=k==='all'?qm.length:qm.filter(b=>inFilter(b,k)).length;});
}

function render(){ renderOv(visible()); if(BOOKS.length && BOOKS.every(b=>b.id==='kai-base')){ const n=document.getElementById('needs'); if(n) n.innerHTML=''; } }
/* A new org's Kai cost book has Kai's tasks and no prices. Uploading the
   org's cost data into it is how it becomes theirs. */
function kaiNeeds(){
  if(DEMO.mode!=='kai' || ROLE!=='admin' || !BOOKS.some(b=>b.id==='kai-base')) return;
  const n=document.getElementById('needs'); if(!n) return;
  n.innerHTML=`<div class="pb-empty" style="margin-bottom:22px">
    <span class="pb-empty-eb">Kai cost book</span>
    <h2 class="pb-empty-t">Make the Kai cost book yours</h2>
    <p class="pb-empty-d">It has every Kai task and no prices. Upload your estimates and cost books: Kai matches each line to its task and fills in the prices, labor and products. Then give it a market, a job type and a name.</p>
    <div class="pe-opts"><button class="pe-opt is-rec" type="button" data-go="files" onclick="openKaiEdit()"><span class="pe-ot"><b>Upload files</b></span>
      <span class="pe-od">Old estimates, cost books or spreadsheets.</span><span class="pe-go">Upload files</span></button></div></div>`;
}
let MKT_EDIT=null;
/* The market can be set or changed on the book itself. */
function mktEdit(id){ MKT_EDIT=id; renderBook(); setTimeout(()=>{ const i=document.getElementById('mktEd'); if(i) i.focus(); },0); }
/* Nationwide, a region, a state, or one of the org's city markets. */
function mktSelect(b){
  const cur=b.market, o=v=>`<option${v===cur?' selected':''}>${esc(v)}</option>`, cities=citiesAll().filter(m=>!US_STATES.some(([,n])=>n===m));
  return `<select id="mktEd" class="fld-sel mkt-sel" aria-label="Market">${o('Nationwide')}
    <optgroup label="Regions">${REGIONS.filter(r=>r!=='Nationwide').map(o).join('')}</optgroup>
    <optgroup label="States">${US_STATES.map(([,n])=>o(n)).join('')}</optgroup>
    ${cities.length||(!REGIONS.includes(cur)&&!US_STATES.some(([,n])=>n===cur)&&cur!=='No market yet')?`<optgroup label="Cities">${[...new Set([...cities, ...(REGIONS.includes(cur)||US_STATES.some(([,n])=>n===cur)||cur==='No market yet'?[]:[cur])])].map(o).join('')}</optgroup>`:''}</select>`;
}
function mktSave(id){ const b=BOOKS.find(x=>x.id===id), i=document.getElementById('mktEd');
  const v=((i&&i.value)||'').trim();
  MKT_EDIT=null; if(b && v){ b.market=v; try{ markEditedQuiet(b); }catch(e){} toast('Market set to '+v); } renderBook(); }
function openKaiEdit(){
  openNew({files:1}); nb.kaiEdit=true;
  { const kb=BOOKS.find(x=>x.id==='kai-base'); if(kb && kb.market!=='No market yet' && kb.market!=='Nationwide'){ const sel=document.getElementById('nbMkt'); if(marketsAll().includes(kb.market)){ sel.value=kb.market; nbChange(); nbValidate(); } else { sel.value=NEW_MKT; nbChange(); document.getElementById('nmName').value=kb.market; nmAutoFill(); nbAutoName(); nbValidate(); } } }
  const t=document.getElementById('dwTitle'); if(t) t.textContent='Make the Kai cost book yours';
}
function pickBook(id){
  const b=BOOKS.find(x=>x.id===id);
  toast('Opening '+b.market+' · '+b.job+' — the cost book view comes next');
}
function toggleRow(id){ state.open.has(id)?state.open.delete(id):state.open.add(id); render(); }
document.getElementById('seg').addEventListener('click', e=>{
  const btn=e.target.closest('button'); if(!btn) return;
  state.filter=btn.dataset.f;
  [...e.currentTarget.children].forEach(x=>x.classList.toggle('active', x===btn));
  render();
});

/* ── New cost book flow ── */
/* Scopes the org has done with Kai's defaults. Their edits can seed a cost book. */
const SCANS=[
  {id:'s1', addr:'412 Oak St, Atlanta', market:'Atlanta', st:'GA', zip:'30318', job:'Renovation', date:'Sep 14', tasks:24, changed:6},
  {id:'s2', addr:'3484 South Main St, Wilmington', market:'Wilmington', st:'NC', zip:'28401', job:'Acquisition', date:'Oct 2', tasks:31, changed:9},
  {id:'s3', addr:'18 Elm Ct, Tampa', market:'Tampa', st:'FL', zip:'33602', job:'Turn', date:'Nov 3', tasks:19, changed:4},
];
/* Demo flows (A–H, picked in the shell): the scopes each one starts with. */
const FLOW = DEMO.flow || '';
if(FLOW==='A'||FLOW==='C') SCANS.length=0;
if(FLOW==='B'||FLOW==='D') SCANS.splice(0,SCANS.length,SCANS[1]);
if(FLOW==='F') SCANS.push({id:'s4', addr:'9 River St, Savannah', market:'Savannah', st:'GA', zip:'31401', job:'Turn', date:'Nov 10', tasks:27, changed:5});
const ORL=[{id:'o1', addr:'77 Pine Rd, Orlando', market:'Orlando', st:'FL', zip:'32801', job:'Turn', date:'Nov 18', tasks:26, changed:5},
  {id:'o2', addr:'1402 Lake Ave, Orlando', market:'Orlando', st:'FL', zip:'32803', job:'Turn', date:'Oct 29', tasks:22, changed:3},
  {id:'o3', addr:'230 Palm Dr, Orlando', market:'Orlando', st:'FL', zip:'32806', job:'Turn', date:'Oct 6', tasks:29, changed:7},
  {id:'o4', addr:'58 Citrus Ct, Orlando', market:'Orlando', st:'FL', zip:'32804', job:'Turn', date:'Sep 15', tasks:24, changed:4}];
if(FLOW==='G') SCANS.splice(0,SCANS.length,...ORL);
if(FLOW==='H') SCANS.splice(0,SCANS.length,...(DEMO.mode==='first'?[SCANS[1]]:[SCANS[2],ORL[0]]));
const SUPPLIERS=[['Home Depot',1],['Lowe’s',0],['Ferguson',0]];   /* from the org's company setup; 1 = preferred */
const COPY=[
  ['rates',    ()=>'Rates: labor and material per unit',        ()=>'Rates'],
  ['setup',    ()=>'Price source: fixed price, material budget, allowance or bid',  ()=>'Price source'],
  ['roles',    ()=>'Selected by, Purchased by, Performed by',   ()=>'Selected · Purchased · Performed by'],
  ['products', ()=>'Products chosen',                            ()=>'Products'],
  ['crew',     ()=>'Contractors by trade',   ()=>'Contractors'],
];
const nb = { srcs:new Set(), scans:new Set(), prop:'sf', zips:[], files:[], nameTouched:false };
const nbScan = () => SCANS.find(x=>nb.scans.has(x.id));
const NEW_MKT='__new__';
const title = b => b.label || b.job;
const REGIONS=['Nationwide','Northeast','Southeast','Midwest','Southwest','Northwest'];
const citiesAll=()=>marketsAll().filter(m=>!REGIONS.includes(m));
function marketsAll(){ return [...REGIONS, ...[...new Set([...(DEMO.mode==='est'?EST_MARKETS:[]), ...DEMO.markets.map(m=>m.name), ...BOOKS.filter(b=>b.id!=='kai-base').map(b=>b.market)])].filter(m=>!REGIONS.includes(m)).sort()]; }
function openNew(o={}){
  if(ROLE!=='admin') return toast('Only admins can create cost books');
  const sel=document.getElementById('nbMkt');
  sel.innerHTML='<option value="">Choose a market</option><optgroup label="Nationwide and regions">'+REGIONS.map(m=>`<option>${esc(m)}</option>`).join('')+'</optgroup><optgroup label="States">'+US_STATES.map(([,n])=>`<option>${esc(n)}</option>`).join('')+'</optgroup>'+(citiesAll().length?'<optgroup label="Cities">'+citiesAll().map(m=>`<option>${esc(m)}</option>`).join('')+'</optgroup>':'')+`<option value="${NEW_MKT}">+ New market</option>`;
  document.getElementById('nbClone').innerHTML=BOOKS.filter(b=>!isMatching(b)).map(b=>`<option value="${b.id}">${esc(b.market)} · ${esc(title(b))} (${esc(version(b))})</option>`).join('');
  document.getElementById('nmSt').innerHTML='<option value="">Choose a state</option>'+US_STATES.map(([a,n])=>`<option value="${a}">${n}</option>`).join('');
  ['nbJob','nmName','nbName','nmSt'].forEach(i=>document.getElementById(i).value='');
  sel.value='Nationwide';   /* a new book covers the whole country until you pick a region or a city */
  nb.sup=new Set(SUPPLIERS.filter(([n,p])=>DEMO.mode==='new'||p).map(x=>x[0])); drawSup();
  Object.assign(nb,{srcs:new Set(o.files?['files']:o.scratch?['tpl']:o.scope?['scan']:[]), scans:new Set(o.scope?[o.scope]:[]), scansTouched:!!o.scope, prop:'sf', zips:[], files:[], nameTouched:false, copy:null});
  document.getElementById('nbDemoFiles').hidden=!DEMO.flow;
  nb.tplTouched=false;
  document.getElementById('nbTpl').innerHTML=TEMPLATES.map(t=>`<option value="${t.id}">${esc(t.name)}${t.def?' (default)':''}</option>`).join('');
  if(o.scope){ const sc=SCANS.find(x=>x.id===o.scope);
    if(marketsAll().includes(sc.market)) sel.value=sc.market;
    else { sel.value=NEW_MKT; document.getElementById('nmName').value=sc.market; document.getElementById('nmSt').value=sc.st; nb.zips=[sc.zip]; }
    document.getElementById('nbJob').value=sc.job; }
  drawZips(); drawFiles(); drawCopy(); syncOpts(); nbChange();
  if(o.name){ const sc=SCANS.find(x=>x.id===o.scope); document.getElementById('nbName').value=`${sc.market} · ${sc.job} · ${sc.addr.split(',')[0].replace(/^\d+\s*/,'')}`; nb.nameTouched=true; nbValidate(); }
  document.body.classList.add('dw-open');
  setTimeout(()=>sel.focus(),200);
}
function closeNew(){ document.body.classList.remove('dw-open'); }
function nbMarketName(){
  const v=document.getElementById('nbMkt').value;
  if(v!==NEW_MKT) return v;
  return (document.getElementById('nmName').value||'').trim().replace(/\s+/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
}
function nbAutoName(){
  if(nb.nameTouched) return;
  const m=nbMarketName(), j=document.getElementById('nbJob').value;
  document.getElementById('nbName').value = m && j ? `${m} · ${j}` : '';
}
function nbScopesFor(){
  const m=nbMarketName(), job=document.getElementById('nbJob').value;
  const here=SCANS.filter(x=>x.market===m && (!job||x.job===job));
  if(!nb.scansTouched) nb.scans=new Set(here.map(x=>x.id));
  document.getElementById('nbSug').hidden=!here.length;
  drawScans(); drawCopy();
}
function nbChange(){
  const isNew=document.getElementById('nbMkt').value===NEW_MKT;
  document.getElementById('newMkt').hidden=!isNew;
  if(isNew) setTimeout(()=>document.getElementById('nmName').focus(),0);
  /* Default the scan to one in this market, when there is one. */
  nbScopesFor();
  nbAutoName(); suggestTpl(); nbValidate();
}
/* Pick the template that fits what's being built, until someone chooses one themselves. */
function suggestTpl(){
  if(!nb.tplTouched){
    const m=nbMarketName(), job=document.getElementById('nbJob').value;
    const t=(nb.prop==='mf' && TEMPLATES.find(t=>t.use==='Multifamily'))
      || (job && TEMPLATES.find(t=>t.use==='Job type · '+job))
      || (m && TEMPLATES.find(t=>t.use==='Market · '+m)) || tplDefault();
    document.getElementById('nbTpl').value=t.id;
  }
  syncTpl();
}
function syncTpl(){
  const t=tplById(document.getElementById('nbTpl').value)||tplDefault(), n=tplTaskCount(t.id), u=tplBooks(t.id).length;
  document.getElementById('nbTplNote').textContent = `${n} tasks. ${t.def?'Your default template.':t.use==='Any job'?'':'Made for '+(t.use.includes(' · ')?t.use.split(' · ')[1]:t.use.toLowerCase())+' jobs.'}${!nb.tplTouched&&!t.def?' Suggested.':''}`;
  document.getElementById('nbTplOnly').textContent = `The book starts with no tasks. Add the ones you use in Pricing, or save them from scopes as jobs come in.`;
}
function nbValidate(){
  const m=nbMarketName(), job=document.getElementById('nbJob').value, name=document.getElementById('nbName').value.trim();
  const isNew=document.getElementById('nbMkt').value===NEW_MKT;
  let warn='', info='';
  if(isNew && m && marketsAll().some(x=>x.toLowerCase()===m.toLowerCase()))
    warn=`${esc(m)} is already a market. <button type="button" onclick="pickExisting('${esc(m)}')">Use it</button>`;
  const full=b=>(b.market+' · '+title(b)).toLowerCase();
  const d = !warn && name && BOOKS.find(b=>full(b)===name.toLowerCase());
  if(d) warn=`There's already a cost book called ${esc(name)}. Rename this one, or <button type="button" onclick="closeNew();pickBook('${d.id}')">open that one</button> to start a new version.`;
  const same = m && job && BOOKS.find(b=>b.market.toLowerCase()===m.toLowerCase() && b.job===job);
  if(!warn && same) info=`${esc(same.market)} already has a ${esc(job)} cost book (${esc(same.market)} · ${esc(title(same))}). New ${esc(job)} jobs there will pick between them.`;
  const w=document.getElementById('nbWarn'), i=document.getElementById('nbInfo');
  w.innerHTML=warn; w.hidden=!warn; i.innerHTML=info; i.hidden=!info;
  const st=document.getElementById('nmSt').value;
  let ok = !!(m && job && name && !warn && (!isNew || st));
  const S=nb.srcs, noFiles=S.has('files')&&!nb.files.length, noScan=S.has('scan')&&!nb.scans.size, noSup=!(nb.sup&&nb.sup.size);
  if(!S.size || noFiles || noScan || noSup) ok=false;
  document.getElementById('nbGo').disabled=!ok;
  const need=[!m&&'a market', isNew&&!st&&'the market’s state', !job&&'a job type', !name&&'a name', !S.size&&'where to start from', noSup&&'a supplier', noScan&&'a scope', noFiles&&'at least one file'].filter(Boolean);
  document.getElementById('nbNeed').textContent = !ok && need.length ? 'Add '+need.join(', ').replace(/, ([^,]*)$/,' and $1')+' to continue' : '';
}
function pickExisting(m){ document.getElementById('nbMkt').value=marketsAll().find(x=>x.toLowerCase()===m.toLowerCase()); nbChange(); }
function zipKey(e){
  if(e.key!=='Enter' && e.key!==',') return;
  e.preventDefault(); const v=e.target.value.trim();
  if(/^\d{5}$/.test(v) && !nb.zips.includes(v)){ nb.zips.push(v); drawZips(); }
  else if(v) toast('Zip codes are 5 digits');
  e.target.value='';
}
const XS='<svg viewBox="0 0 10 10"><path d="M2 2l6 6M8 2 2 8"/></svg>';
/* Demo: a known city fills in its state and a few zip codes. */
const CITY_GEO = {atlanta:['GA',['30303','30308','30318']], wilmington:['NC',['28401','28403','28405']], tampa:['FL',['33602','33606','33611']],
  orlando:['FL',['32801','32803','32806']], savannah:['GA',['31401','31405']], charlotte:['NC',['28202','28203','28205']],
  raleigh:['NC',['27601','27603','27605']], jacksonville:['FL',['32202','32204','32207']], nashville:['TN',['37203','37206','37208']],
  dallas:['TX',['75201','75204','75206']], houston:['TX',['77002','77006','77007']], austin:['TX',['78701','78702','78704']], phoenix:['AZ',['85003','85004','85006']]};
function nmAutoFill(){
  const g = CITY_GEO[(document.getElementById('nmName').value || '').trim().toLowerCase()]; if(!g) return;
  const st = document.getElementById('nmSt');
  if(!st.value){ st.value = g[0]; st.dispatchEvent(new Event('change', {bubbles:true})); }
  if(!nb.zips.length){ nb.zips = g[1].slice(); drawZips(); }
}
function drawZips(){ document.getElementById('nmZips').innerHTML=nb.zips.map(z=>`<span class="chip">${z}<button type="button" aria-label="Remove ${z}" onclick="event.stopPropagation();nb.zips=nb.zips.filter(x=>x!=='${z}');drawZips()">${XS}</button></span>`).join(''); }
function drawCopy(){
  const scs=SCANS.filter(x=>nb.scans.has(x.id)), sc=scs[0];
  const on=nb.copy||(nb.copy=new Set(COPY.map(c=>c[0])));
  document.getElementById('nbScopeNote').textContent= !sc ? '' : `The tasks on ${scs.length>1?'these '+scs.length+' scopes':sc.addr.split(',')[0]} become the book, with their prices. Tasks you didn’t use stay out; add them anytime. Never copied: quantities, photos, dates or the property.`;
  document.getElementById('nbCopy').innerHTML=COPY.map(([k,,short])=>{
    const lock=false, isOn=on.has(k);
    return `<button type="button" class="cchip${isOn?' on':''}${lock?' is-lock':''}" data-k="${k}" aria-pressed="${isOn}" title="${lock?'Always copied':isOn?'Leave out':'Copy this too'}" onclick="toggleCopy('${k}')">${esc(short())}${lock?'':isOn?CX:CP}</button>`;
  }).join('');
}
const CX='<svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3 3 9"/></svg>';
const CP='<svg viewBox="0 0 12 12"><path d="M6 2.5v7M2.5 6h7"/></svg>';
/* Suppliers: no preferred ones until the org sets them in org settings, so a new org starts with all of them. */
function drawSup(){
  const pref=DEMO.mode!=='new', CKS='<svg viewBox="0 0 12 12"><path d="M2.5 6.5 5 9l4.5-6"/></svg>';
  const on=SUPPLIERS.map(x=>x[0]).filter(n=>nb.sup.has(n));
  document.getElementById('nbSupLbl').textContent = on.length ? on.join(', ') : 'Choose suppliers';
  document.getElementById('nbSupMenu').innerHTML = SUPPLIERS.map(([n,p])=>`<button type="button" role="option" aria-selected="${nb.sup.has(n)}" class="msel-opt${nb.sup.has(n)?' on':''}" onclick="event.stopPropagation();nbTogSup('${esc(n)}')"><span class="ck">${CKS}</span>${esc(n)}${pref&&p?'<em>Preferred</em>':''}</button>`).join('');
}
function nbTogSup(n){ nb.sup.has(n)?nb.sup.delete(n):nb.sup.add(n); drawSup(); nbValidate(); }
document.addEventListener('click',e=>{ const m=document.getElementById('nbSup'); if(m && !e.target.closest('#nbSup')) m.classList.remove('open'); });
function drawScans(){
  const m=nbMarketName(), job=document.getElementById('nbJob').value;
  const same=x=>!!m && x.market===m && (!job||x.job===job);
  const list=[...SCANS].sort((a,b)=>same(b)-same(a));
  document.getElementById('nbScans').innerHTML = list.length ? list.map(x=>`<label><input type="checkbox"${nb.scans.has(x.id)?' checked':''} onchange="nbTogScan('${x.id}',this.checked)"><span>${esc(x.addr)}<i> · ${esc(x.job)} · approved ${x.date} · ${x.tasks} tasks</i></span>${same(x)?'<span class="scl-tag">Same market + job type</span>':'<span></span>'}</label>`).join('') : '<span class="fld-note" style="padding:10px 12px">No approved scopes yet.</span>';
  const n=nb.scans.size;
  document.getElementById('nbScansNote').textContent = n>1 ? `Kai collects each task’s price across these ${n} jobs. Where they differ, you pick in Review, most recent first.` : '';
}
function nbTogScan(id,on){ on?nb.scans.add(id):nb.scans.delete(id); nb.scansTouched=true; drawScans(); drawCopy(); nbValidate(); }
function demoFiles(){ addFiles([{name:'Estimates_2025.xlsx',size:184000},{name:'Cost book 2025.xlsx',size:96000},{name:'Past_jobs_Q3.pdf',size:1320000}]); }
function toggleCopy(k){ if(k==='tasks') return; nb.copy.has(k)?nb.copy.delete(k):nb.copy.add(k); drawCopy(); }
/* Partner files — a real upload. Each file gets a kind. */
function guessKind(n){ n=n.toLowerCase(); return /cost|price/.test(n)?'Cost book':/bid|estimate|quote/.test(n)?'Contractor estimate':'Historical scope'; }
function addFiles(list){
  [...list].forEach(f=>{ if(!nb.files.some(x=>x.name===f.name)) nb.files.push({name:f.name, size:f.size, kind:guessKind(f.name)}); });
  drawFiles(); nbValidate();
}
function fmtSize(b){ return b>1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB'; }
function drawFiles(){
  document.getElementById('nbFiles').innerHTML=nb.files.map((f,i)=>`<div class="file">
    <svg viewBox="0 0 16 16"><path d="M4 1.5h5.5L13 5v9.5H4z"/><path d="M9.5 1.5V5H13"/></svg>
    <span class="file-nm">${esc(f.name)}<i>${fmtSize(f.size)}</i></span>
    <select class="fld-sel" aria-label="What is this file?" onchange="nb.files[${i}].kind=this.value">${['Historical scope','Cost book','Contractor estimate'].map(k=>`<option${k===f.kind?' selected':''}>${k}</option>`).join('')}</select>
    <button class="file-x" type="button" aria-label="Remove ${esc(f.name)}" onclick="nb.files.splice(${i},1);drawFiles();nbValidate()">${XS}</button>
  </div>`).join('');
}
(function(){
  const d=document.getElementById('nbDrop');
  ['dragenter','dragover'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.add('is-over');}));
  ['dragleave','drop'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.remove('is-over');}));
  d.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
})();
function syncOpts(){
  document.querySelectorAll('#nbFrom .opt').forEach(o=>o.classList.toggle('on',nb.srcs.has(o.dataset.s)));
  document.querySelectorAll('.from-panel').forEach(p=>p.hidden = !nb.srcs.has(p.dataset.p));
  document.querySelectorAll('#nbProp button').forEach(b=>b.classList.toggle('on',b.dataset.p===nb.prop));
  { const pn=document.getElementById('nbPropNote'); pn.textContent = nb.prop==='mf' ? 'Build one reference unit per unit type, then multiply it across the building.' : ''; pn.hidden = nb.prop!=='mf'; }
}
document.getElementById('nbFrom').addEventListener('click',e=>{ const o=e.target.closest('.opt'); if(!o) return; const k=o.dataset.s;
  if(k==='tpl') nb.srcs = nb.srcs.has('tpl') ? new Set() : new Set(['tpl']);
  else { nb.srcs.delete('tpl'); nb.srcs.has(k) ? nb.srcs.delete(k) : nb.srcs.add(k); }
  syncOpts(); nbValidate(); });
document.getElementById('nbProp').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; nb.prop=b.dataset.p; syncOpts(); suggestTpl(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && document.body.classList.contains('dw-open')) closeNew(); });

function createBook(){
  const m=nbMarketName(), job=document.getElementById('nbJob').value;
  const name=document.getElementById('nbName').value.trim();
  const label=name.toLowerCase().startsWith(m.toLowerCase()+' · ') ? name.slice(m.length+3) : name;
  const isNewMkt=document.getElementById('nbMkt').value===NEW_MKT;
  const id='nb-'+Date.now(), today='Nov 22, 2026', T=TEMPLATE_TASKS;
  const tplId=tplDefault().id, sup=SUPPLIERS.map(x=>x[0]).filter(n=>nb.sup.has(n)).join(', ');
  const base={ id, tpl:tplId, market:m, job, label: label!==job?label:null, open:0, closed:0, edited:today, by:'Q. Hoang', clonedTo:[], clonedFrom:null, multi:nb.prop==='mf', live:null, draft:null };
  let b; const S=nb.srcs, scs=SCANS.filter(x=>nb.scans.has(x.id)), src=S.has('clone')?BOOKS.find(x=>x.id===document.getElementById('nbClone').value):null;
  if(S.has('tpl')){
    b={...base, status:'draft', draft:'v1', sup, from:`Scratch`, chk:{trades:[0,14,'No contractors assigned yet'], pricing:[0,T], durations:[0,T], shop:T}};
  } else {
    const parts=[], mix=[];
    if(src){ parts.push(`Cloned from ${src.market} · ${title(src)} ${src.live||src.draft}`); mix.push({lbl:`${src.market} · ${title(src)}`, note:'Cloned book'}); }
    if(S.has('scan')&&scs.length){ parts.push(scs.length>1?`${scs.length} past scopes (${scs.map(x=>x.addr.split(',')[0]).join(', ')})`:`Your scope at ${scs[0].addr.split(',')[0]}`); scs.forEach(x=>mix.push({lbl:x.addr.split(',')[0], note:'Approved '+x.date})); }
    if(S.has('files')){ parts.push(`Partner files (${nb.files.map(f=>f.name).join(', ')})`); mix.push({lbl:'Your files', note:nb.files.length+' files'}); }
    const n=Math.min(T, scs.reduce((a,x)=>a+x.tasks,0));
    const chk = src ? JSON.parse(JSON.stringify(src.chk)) : scs.length ? {trades:[8,14,'6 trades have no contractor'], pricing:[n,T], durations:[n,T], shop:T-n} : undefined;
    b={...base, status:'draft', draft:'v1', sup, from:parts.join(' + '), chk, mix:{srcs:mix, scopes:scs.length>1&&mix.length===scs.length}};
    if(src){ b.clonedFrom=`${src.market} · ${title(src)}`; const tag=m+' · '+(base.label||job); if(!src.clonedTo.includes(tag)) src.clonedTo.push(tag); }
    if(S.has('files')){ b.match={ok:0,review:0,none:0}; b.files=nb.files.map(f=>({name:f.name, kind:f.kind})); }
  }
  if(nb.kaiEdit){ const ki=BOOKS.findIndex(x=>x.id==='kai-base'); if(ki>=0) BOOKS.splice(ki,1); b.from='Kai cost book + '+b.from; nb.kaiEdit=false; }
  BOOKS.push(b);
  { const zi=document.getElementById('nmZip'), zv=zi.value.trim(); if(/^\d{5}$/.test(zv) && !nb.zips.includes(zv)) nb.zips.push(zv); zi.value=''; }
  if(isNewMkt){ const mk={name:m, st:document.getElementById('nmSt').value, zips:[...nb.zips]}; DEMO.markets.push(mk); kaiMarkets('kaiAddMarket',mk); }
  const bk={name:`${m} · ${base.label||job}`, mktName:m, job, status:'draft'}; DEMO.books=DEMO.books||[]; DEMO.books.push(bk); kaiMarkets('kaiAddBook',bk);
  closeNew(); state.filter='all';
  document.querySelectorAll('#seg button').forEach(x=>x.classList.toggle('active',x.dataset.f==='all'));
  document.getElementById('sbQ').value='';
  render();
  const el=document.querySelector('.shelf-mkt[data-mkt="'+m.replace(/"/g,'')+'"]');
  if(el){ el.scrollIntoView({block:'center',behavior:'smooth'}); el.classList.add('is-flash'); setTimeout(()=>el.classList.remove('is-flash'),1600); }
  if(!isMatching(b)){ const scs=SCANS.filter(x=>nb.scans.has(x.id)), ms=(b.mix&&b.mix.srcs.length)||0; b.dec=makeDec(b, nb.srcs.has('scan')?'scope':nb.srcs.has('clone')?'clone':'kai', ms>1?(b.mix.scopes?`${scs.length} past scopes`:'your sources'):nb.srcs.has('scan')&&scs[0]?scs[0].addr.split(',')[0]:nb.srcs.has('clone')?b.clonedFrom:''); openBook(b.id,'decide'); toast(`${isNewMkt?m+' added to Markets. ':''}${name} created. ${decItems(b.dec).length} decisions need you.`); return; }
  if(isMatching(b)){ startReading(b); openBook(b.id,'review'); toast(`${isNewMkt?m+' added to Markets. ':''}${name} created. Kai is reading your files.`); return; }
  toast(`${isNewMkt?m+' added to Markets. ':''}${name} created`);
}
let tT; function toast(msg){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(tT); tT=setTimeout(()=>t.classList.remove('show'),2200); }
document.getElementById('viewSeg').addEventListener('click', e=>{
  const btn=e.target.closest('button'); if(!btn) return;
  state.view=btn.dataset.v;
  [...e.currentTarget.children].forEach(x=>x.classList.toggle('active', x===btn));
  render();
});
render();

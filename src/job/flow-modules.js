/* ════════════ FULL-FLOW DEMO · what each step adds to the job ════════════
   The shell holds the flow state (window.parent.KF) and decides which step
   is on. This adds that step's modules to the job after every render:
   the scope review list, the cost book line, Cost setup on a task, the
   bid on a Bid task, and the Shop card. Changes go back through kfAct. */
(function(){
  const K = () => { try{ return window.parent.KF || null; }catch(e){ return null; } };
  const act = function(){ try{ window.parent.kfAct.apply(null, arguments); }catch(e){} };
  window.kfA = act;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const CSS = `
.kf-bids-r{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid var(--stroke);background:var(--white,#fff)}
.kf-file-ic{font-family:var(--mono);font-size:9.5px;font-weight:700;padding:3px 6px;background:#C0443A;color:#fff}
.kf-bids-m{flex:1;display:flex;flex-direction:column;gap:2px;font-size:13px;color:var(--t2)}
.kf-bids-m b{font-weight:500;color:var(--ink);font-size:14px}
.kf-bids-amt{font-weight:500;font-size:15px}
.kf-ok.is-no{color:var(--error,#C0443A)}
.kf-bid-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.kf-att{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;color:var(--ink);text-decoration:underline;text-underline-offset:2px;cursor:pointer;background:none;border:0;padding:0;font-family:inherit;align-self:flex-start}
.kf-att i{font-style:normal;font-family:var(--mono);font-size:9px;font-weight:700;padding:1px 4px;background:#C0443A;color:#fff}

#workHdr{display:none!important}
/* The page title row reads like JOB at the top of the left panel. */
.work-nav .pgd-crumb{font-family:var(--display);font-size:13px;font-weight:700;letter-spacing:0;text-transform:uppercase}
.work-nav .pgd-crumb-sep{width:11px;height:11px}
.kf-mod{display:flex;flex-direction:column;gap:14px}
.kf-card{background:var(--white,#fff);border:1px solid var(--stroke,#DDD6C8);padding:16px 18px}
.kf-card.is-quiet{padding:11px 16px;display:flex;align-items:center;gap:12px}
.kf-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.kf-t{font-family:var(--body);font-size:16px;font-weight:500;color:var(--ink,#1A1A1A)}
.kf-k{font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--t3,#8A8470)}
.kf-sub{font-size:13px;color:var(--t2,#5C5750);line-height:1.45}
.kf-rows{display:flex;flex-direction:column;gap:8px}
.kf-row{display:flex;align-items:center;gap:14px;padding:12px 14px;border:1px solid var(--stroke,#DDD6C8);background:var(--white,#fff)}
.kf-row.is-done{background:var(--sunken,#F4F0E6);color:var(--t3,#8A8470)}
.kf-row.is-miss{border-style:dashed}
.kf-tag{flex:0 0 116px;font-family:var(--mono);font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;
  padding:3px 7px;border:1px solid var(--ink,#1A1A1A);text-align:center;color:var(--ink,#1A1A1A);background:var(--white,#fff)}
.kf-row.is-done .kf-tag{border-color:var(--stroke,#DDD6C8);color:var(--t3,#8A8470);background:none}
.kf-main{flex:1;min-width:0}
.kf-main b{display:block;font-weight:500;font-size:14px;color:var(--ink,#1A1A1A)}
.kf-row.is-done .kf-main b{color:var(--t2,#5C5750)}
.kf-main span{display:block;font-size:12.5px;color:var(--t2,#5C5750);margin-top:2px}
.kf-acts{display:flex;gap:8px;flex:none}
.kf-btn{height:32px;padding:0 12px;border:1px solid var(--ink,#1A1A1A);background:var(--white,#fff);color:var(--ink,#1A1A1A);
  font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
.kf-btn:hover{background:var(--sunken,#F4F0E6)}
.kf-btn-primary{background:var(--ink,#1A1A1A);color:var(--white,#fff)}
.kf-btn-primary:hover{background:#333}
.kf-done{font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--success,#2E9048)}
.kf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px 18px}
.kf-f{display:flex;flex-direction:column;gap:5px;min-width:0}
.kf-f select,.kf-f input{height:34px;border:1px solid var(--stroke,#DDD6C8);background:var(--white,#fff);padding:0 9px;
  font-family:var(--body);font-size:13px;color:var(--ink,#1A1A1A);border-radius:0;min-width:0}
.kf-f select:disabled,.kf-f input:disabled{background:var(--sunken,#F4F0E6);color:var(--t2,#5C5750)}
.kf-f .v{font-size:13.5px;color:var(--ink,#1A1A1A);padding:7px 0}
.kf-span2{grid-column:span 2}
.kf-note{margin-top:12px;font-size:12.5px;color:var(--t2,#5C5750)}
.kf-bid{margin-top:14px;padding-top:14px;border-top:1px solid var(--stroke,#DDD6C8);display:flex;align-items:center;gap:14px}
.kf-bid .kf-main b{font-size:13.5px}
.kf-shop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;
  min-height:360px;margin:24px;border:1px dashed var(--t3,#8A8470);background:var(--white,#fff);padding:32px}
.kf-shop .kf-t{font-size:22px}
.kf-shop .kf-sub{max-width:460px}
/* Narrow panes: the buttons drop below the text rather than crushing it. */
.kf-row{flex-wrap:wrap}
.kf-main{flex:1 1 240px}
.kf-acts{flex-wrap:wrap}
.work-nav-pane{position:relative}
.work-nav-pane .work-nav-step{margin-left:auto}
.kf-tools-wrap{margin-left:12px;display:flex;align-items:center}
.kf-tools-btn{width:32px;height:32px;padding:0;border:1px solid transparent;background:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;color:var(--t2,#5C5750)}
.kf-tools-btn:hover,.kf-tools-btn.on{border-color:var(--stroke,#DDD6C8);background:var(--white,#fff);color:var(--ink,#1A1A1A)}
.kf-tools-btn svg{width:18px;height:18px;fill:var(--white,#fff);stroke:currentColor;stroke-width:1.4}
.kf-sheet{position:absolute;top:100%;right:0;width:min(300px,100%);height:calc(100vh - 45px);z-index:60;background:var(--white,#fff);border-left:1px solid var(--stroke,#DDD6C8);box-shadow:-12px 0 28px rgba(26,26,26,.10);overflow:auto;animation:kfSheet .16s ease-out}
@keyframes kfSheet{from{transform:translateX(16px);opacity:0}to{transform:none;opacity:1}}
.kf-sheet-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--stroke,#DDD6C8);font-family:var(--display);font-size:13px;font-weight:700;text-transform:uppercase}
.kf-sheet-hd button{width:28px;height:28px;border:0;background:none;cursor:pointer}
.kf-sheet-hd svg{width:12px;height:12px;stroke:var(--ink,#1A1A1A);stroke-width:1.5;fill:none}
.kf-sheet-g{padding:14px 16px;border-bottom:1px solid var(--stroke,#DDD6C8)}
.kf-sheet-k{font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--t3,#8A8470);margin-bottom:8px}
.kf-sheet-opts{display:flex;flex-wrap:wrap;border:1px solid var(--stroke,#DDD6C8)}
.kf-sheet-o{flex:1 1 auto;height:32px;padding:0 12px;border:0;border-right:1px solid var(--stroke,#DDD6C8);background:var(--white,#fff);font-family:var(--body);font-size:13px;color:var(--t2,#5C5750);cursor:pointer}
.kf-sheet-o:last-child{border-right:0}
.kf-sheet-o:hover{background:var(--sunken,#F4F0E6)}
.kf-sheet-o.on{background:var(--ink,#1A1A1A);color:var(--white,#fff)}
.kf-sheet-a{display:block;width:100%;text-align:left;padding:8px 0;border:0;background:none;font-family:var(--body);font-size:13px;color:var(--ink,#1A1A1A);cursor:pointer}
`;
  function style(){
    if(document.getElementById('kfCss')) return;
    const s = document.createElement('style'); s.id = 'kfCss'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ── Step 3 · review the scope ───────────────────────────────────── */
  const REVIEW = [
    {k:'jt', tag:'Job type', t:'Acquisition', s:'Read from the address and the walk. Kai asks because a cost book is matched by market and job type.',
      acts:[['Confirm Acquisition', 1]]},
    {k:'nm', tag:'No match', miss:1, t:'Primary Bath · “swap out the thingy by the door”', s:'Spoken at 00:04:12 · 1 photo. Kai couldn’t match it to a task.',
      acts:[['Flag non-standard', 0], ['Map to Replace · Door hardware', 1]]},
    {k:'rm', tag:'Room', t:'Selected Living Room · the camera saw Family Room', s:'3 tasks affected.',
      acts:[['Relabel to Family Room', 0], ['Keep Living Room', 1]]},
    {k:'qt', tag:'Quantity', t:'Bedroom 2 · Replace · Flooring', s:'LiDAR measured 142 sqft. With an 8% waste factor that’s 154 sqft.',
      acts:[['Confirm 154 sqft', 1]]},
  ];
  function reviewHtml(k){
    const R = k.review || {}, left = REVIEW.filter(r => !R[r.k]).length;
    return `
<div class="kf-card kf-review">
      <div class="kf-hd"><span class="kf-t">Needs review · ${left}</span>${left ? '<span class="kf-k">Before you send it</span>' : '<span class="kf-done">Review done</span>'}</div>
      <div class="kf-rows">${REVIEW.map(r => {
        const done = R[r.k];
        return `<div class="kf-row${done ? ' is-done' : ''}${r.miss ? ' is-miss' : ''}" data-rv="${r.k}">
          <span class="kf-tag">${E(r.tag)}</span>
          <span class="kf-main"><b>${E(r.t)}</b><span>${E(done ? done : r.s)}</span></span>
          <span class="kf-acts">${done ? '<span class="kf-done">Done</span>' : r.acts.map(([l, p]) =>
            `<button class="kf-btn${p ? ' kf-btn-primary' : ''}" onclick="kfA('review','${r.k}',${JSON.stringify(l).replace(/"/g, '&quot;')})">${E(l)}</button>`).join('')}</span>
        </div>`; }).join('')}</div>
    </div>`;
  }
  /* ── The cost book this job is priced from (confirmed when the walkthrough came in) ── */
  function bookHtml(k){
    if(k.book === 'Kai cost book') return `<div class="kf-card is-quiet kf-bookline"><span class="kf-k">Cost book</span>
      <span class="kf-sub" style="flex:1"><b style="color:var(--ink);font-weight:500">Kai cost book</b>. No prices: enter them on each task.</span></div>`;
    if(k.book) return `<div class="kf-card is-quiet kf-bookline"><span class="kf-k">Cost book</span>
      <span class="kf-sub" style="flex:1"><b style="color:var(--ink);font-weight:500">${E(k.book)}</b> · v1. Each task’s price, labor, contractor and default products come from it. Change any of them on the task.</span></div>`;
    return `<div class="kf-card kf-book">
      <div class="kf-hd"><span class="kf-t">Cost book</span><span class="kf-k">Matches this job</span></div>
      <div class="kf-sub"><b style="color:var(--ink);font-weight:500">Wilmington · Acquisition</b> · v1 · your cost book for this market and job type. Applying it fills in costs and products; anything it doesn’t cover you enter on the task.</div>
      <div style="margin-top:14px;display:flex;gap:8px"><button class="kf-btn kf-btn-primary" onclick="kfA('applybook')">Apply cost book</button></div>
    </div>`;
  }
  /* ── Cost setup and the bid ──────────────────────── */
  const SRC = ['Fixed price', 'Fixed material budget', 'Allowance at cost', 'Bid', 'Document'];
  const CREW = ['Apex Carpentry', 'FloorWorks', 'Stone Bros', 'BrightElectric'];
  function costHtml(k, t){
    const c = (k.cost && k.cost[t.code]) || {};
    const edit = k.costEdit;
    const sel = (id, f, opts, blank) => edit
      ? `<select id="${id}" onchange="kfA('cost','${t.code}','${f}',this.value)">${blank ? `<option value="">${blank}</option>` : ''}${opts.map(o => `<option${c[f] === o ? ' selected' : ''}>${E(o)}</option>`).join('')}</select>`
      : `<span class="v">${E(c[f] || '—')}</span>`;
    const amtLbl = c.src === 'Allowance at cost' ? 'Allowance' : c.src === 'Fixed material budget' ? 'Material budget' : c.src === 'Fixed price' ? 'Price' : '';
    const bid = c.src === 'Bid' ? bidHtml(k, t, c) : '';
    return `<div class="kf-card kf-cost">
      <div class="kf-hd"><span class="kf-t">Cost setup</span><span class="kf-k">${k.ovr && k.ovr[t.code] ? 'Changed from the book' : k.book ? 'From ' + E(k.book) : 'This job'}</span></div>
      <div class="kf-grid">
        <label class="kf-f kf-span2"><span class="kf-k">Price source</span>${sel('kfSrc', 'src', SRC, 'Not set')}</label>
        <label class="kf-f"><span class="kf-k">${amtLbl || 'Amount'}</span>${amtLbl && edit
          ? `<input value="${E(c.amt || '')}" placeholder="$0" onchange="kfA('cost','${t.code}','amt',this.value)">`
          : `<span class="v">${E(c.src === 'Bid' ? (c.amt || 'From the award') : c.amt || (c.src ? '—' : 'Enter a price'))}</span>`}</label>
        <label class="kf-f"><span class="kf-k">Contractor</span>${sel('kfGc', 'gc', CREW, 'Choose')}</label>
        <label class="kf-f"><span class="kf-k">Selected by</span>${sel('kfSel', 'sel', ['Org', 'Contractor'])}</label>
        <label class="kf-f"><span class="kf-k">Purchased by</span>${sel('kfBuy', 'buy', ['Org', 'Contractor'])}</label>
        <label class="kf-f"><span class="kf-k">Performed by</span>${sel('kfPerf', 'perf', ['Contractor', 'Org'])}</label>
        <label class="kf-f"><span class="kf-k">Start · Completion</span><span class="v">${E(c.start && c.end ? c.start + ' – ' + c.end : c.src === 'Bid' ? 'From the award' : '—')}</span></label>
      </div>
      ${c.src ? '' : '<div class="kf-note">Not in the cost book yet: set a price source and enter the price.</div>'}
      ${bid}
    </div>`;
  }
  function bidHtml(k, t, c){
    if(!c.gc) return `<div class="kf-bid"><span class="kf-main"><b>Bid</b><span>Choose a contractor to send the bid to.</span></span></div>`;
    const b = k.bid;
    if(b === 'none') return `<div class="kf-bid"><span class="kf-main"><b>Not sent</b><span>${E(c.gc)} prices it from photos, measurements and notes. No site visit.</span></span>
      ${k.canBid ? `<button class="kf-btn kf-btn-primary" onclick="kfA('modal','bidsend')">Send for bid</button>` : ''}</div>`;
    if(b === 'sent') return `<div class="kf-bid"><span class="kf-main"><b>Bid sent to ${E(c.gc)}</b><span>Respond by Nov 24. Waiting on their price.</span></span></div>`;
    const att = `<button class="kf-att" onclick="kfDocs()"><i>PDF</i>StoneBros_Bid_3484SMain.pdf</button>`;
    if(b === 'received') return `<div class="kf-bid"><span class="kf-main"><b>${E(c.gc)} bid $3,950.00</b><span>Labor $1,450.00 · material $2,500.00 · 2 days on site · earliest start Dec 16</span>${att}</span>
      <span class="kf-bid-acts">${k.canAward ? `<button class="kf-btn" onclick="kfA('bidno')">Decline</button><button class="kf-btn" onclick="kfA('counter')">Counter</button><button class="kf-btn kf-btn-primary" onclick="kfA('award')">Award</button>` : ''}</span></div>`;
    if(b === 'countered') return `<div class="kf-bid"><span class="kf-main"><b>Counter sent to ${E(c.gc)} · $3,600.00</b><span>You asked for $3,600.00 against their $3,950.00. Waiting on their answer.</span>${att}</span>
      <span class="kf-bid-acts"><button class="kf-btn" onclick="kfA('uncounter')">Withdraw</button></span></div>`;
    if(b === 'declined') return `<div class="kf-bid"><span class="kf-main"><b>You declined ${E(c.gc)}’s bid</b><span>Send the request to another countertop contractor, or price the task yourself.</span>${att}</span>
      <span class="kf-bid-acts"><button class="kf-btn kf-btn-primary" onclick="kfA('rebid')">Send to Coastal Stone Works</button></span></div>`;
    return `<div class="kf-bid"><span class="kf-main"><b>Awarded to ${E(c.gc)} · $3,950.00</b><span>Price and dates filled from the bid: Dec 16 – Dec 17.</span>${att}</span><span class="kf-done">Awarded</span></div>`;
  }
  /* ── Shop ───────────────────────────────────────────────── */
  function shopHtml(k){
    return `<div class="kf-shop">
      <span class="kf-k">Shop</span>
      <span class="kf-t">Quinn’s file</span>
      <span class="kf-sub">Shop lives in Quinn’s file. Products start from the cost book’s defaults; the manager can swap them, or shop from a mood board instead.</span>
    </div>`;
  }

  function decorate(){
    style();
    const k = K(); const body = document.getElementById('workBody');
    if(!k || !body) return;
    body.querySelectorAll('.kf-mod').forEach(n => n.remove());
    if(typeof workMode === 'undefined') return;
    if(workMode === 'store'){ if(k.show.shop) body.innerHTML = shopHtml(k); return; }
    if(workMode !== 'shop') return;
    const onScope = !selId && !selGroupKey;
    /* The scope page and the task page have different roots. */
    const pgd = onScope ? body.querySelector('.pgd') : body.querySelector('.shop') || body.querySelector('.pgd');
    if(!pgd) return;
    let html = '';
    if(onScope){
      if(k.show.review) html += reviewHtml(k);
      if(k.show.book) html += bookHtml(k);
    } else if(selId && k.show.cost){
      const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === selId) : null;
      /* The task's own Contractor field follows Cost setup. */
      const c = t && k.cost && k.cost[t.code];
      if(c && c.gc && t.gc !== c.gc){ t.gc = c.gc; if(typeof renderAll === 'function'){ renderAll(); return; } }
      /* Costs come from the cost book and live on the task itself. The only
         thing this adds is the bid, on a task the book prices by bid. */
      if(t && c && c.src === 'Bid') html += `<div class="kf-card"><div class="kf-hd"><span class="kf-t">Bid</span><span class="kf-k">${E(c.gc)} · from ${E(k.book || 'the cost book')}</span></div>${bidHtml(k, t, c)}</div>`;
    }
    if(!html) return;
    const d = document.createElement('div'); d.className = 'kf-mod'; d.innerHTML = html;
    const after = onScope ? pgd.querySelector(':scope > .pgd-hdr-box') : (pgd.querySelector(':scope > .sec-taskhdr') || pgd.querySelector(':scope > .pgd-hdr-box'));
    if(after) after.after(d); else pgd.prepend(d);
  }
  /* Bids land in Documents, under their own heading. */
  window.kfBidsSection = function(){
    const k = K(); if(!k || ['none','sent'].includes(k.bid)) return '';
    const st = {received:['Received','is-wait'], countered:['Countered','is-wait'], declined:['Declined','is-no'], awarded:['Awarded','']}[k.bid] || ['',''];
    return `<section class="art-sec kf-bids"><header class="art-sec-hdr"><div class="art-sec-hdr-l"><h2 class="art-sec-title">Bids</h2>
      <p class="art-sec-desc">What contractors sent back on bid requests, with their files.</p></div></header>
      <div class="kf-bids-r"><span class="kf-file-ic">PDF</span><span class="kf-bids-m"><b>StoneBros_Bid_3484SMain.pdf</b><span>Stone Bros · Kitchen · Replace countertop · received Nov 23</span></span>
        <span class="kf-ok ${st[1]}">${st[0]}</span><b class="kf-bids-amt">$3,950.00</b></div></section>`;
  };
  window.kfDocs = function(){ if(typeof pickWorkMode === 'function') pickWorkMode('artifact'); setTimeout(() => { const el = document.querySelector('.kf-bids'); if(el) el.scrollIntoView({block:'start', behavior:'smooth'}); }, 300); };
  const _rw = renderWork;
  renderWork = function(){ const r = _rw.apply(this, arguments); try{ decorate(); }catch(e){} return r; };
  window.kfDecorate = decorate;

  /* ── Each pane's title row: the tab's name, and its tools ───────────
     A pane names its tab (Media, Models, Shop, Documents); Scope keeps its
     trail. The sliders icon at the right opens that tab's tools in a side
     panel from the right edge of the pane. */
  const TITLED = {pano:1, floorplan:1, store:1};
  let TOOLS = null;
  const SLIDERS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 14h14"/><rect x="6" y="3.6" width="4" height="4.8"/><rect x="11" y="11.6" width="4" height="4.8"/></svg>';
  const XS = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg>';
  const tabLabel = m => ((typeof WORK_MODES !== 'undefined' ? WORK_MODES : []).find(x => x.id === m) || {}).label || '';
  function toolsSpec(mode){
    let v = null, a = [];
    try{ v = _tabViewSpec(mode); }catch(e){}
    try{ a = _tabActionSpec(mode) || []; }catch(e){}
    return (v && v.groups && v.groups.length) || a.length ? {v, a} : null;
  }
  function toolsHtml(mode){
    const sp = toolsSpec(mode); if(!sp) return '';
    const open = TOOLS === mode;
    const sheet = !open ? '' : `<div class="kf-sheet" onclick="event.stopPropagation()">
      <div class="kf-sheet-hd"><span>${E(tabLabel(mode))} tools</span><button type="button" onclick="kfTools(null)" aria-label="Close">${XS}</button></div>
      ${(sp.v && sp.v.groups || []).map(g => `<div class="kf-sheet-g"><div class="kf-sheet-k">${E(g.k)}</div>
        <div class="kf-sheet-opts">${g.opts.map(o => `<button type="button" class="kf-sheet-o${o.on ? ' on' : ''}" onclick="kfToolGo(${JSON.stringify(o.go).replace(/"/g, '&quot;')})">${E(o.label)}</button>`).join('')}</div></div>`).join('')}
      ${sp.a.length ? `<div class="kf-sheet-g"><div class="kf-sheet-k">Actions</div>${sp.a.map(x => `<button type="button" class="kf-sheet-a" onclick="kfToolGo(${JSON.stringify(x.go || x.action || '').replace(/"/g, '&quot;')})">${E(x.label)}</button>`).join('')}</div>` : ''}
    </div>`;
    return `<div class="kf-tools-wrap"><button type="button" class="kf-tools-btn${open ? ' on' : ''}" title="${E(tabLabel(mode))} tools" aria-label="${E(tabLabel(mode))} tools" onclick="event.stopPropagation();kfTools('${mode}')">${SLIDERS}</button>${sheet}</div>`;
  }
  const _nfp = _navForPane;
  _navForPane = function(mode){
    let html = '';
    if(TITLED[mode]) html = `<div class="work-nav-l"><nav class="pgd-crumbs" aria-label="Breadcrumb"><span class="pgd-crumb is-here" aria-current="page">${E(tabLabel(mode))}</span></nav></div>`;
    else {
      html = _nfp.apply(this, arguments) || '';
      if(!html && mode === 'artifact') html = `<div class="work-nav-l"><nav class="pgd-crumbs" aria-label="Breadcrumb"><span class="pgd-crumb is-here" aria-current="page">${E(tabLabel(mode))}</span></nav></div>`;
    }
    if(!html) return '';
    return html + toolsHtml(mode);
  };
  window.kfTools = m => { TOOLS = TOOLS === m ? null : m; try{ renderWork(); }catch(e){} };
  window.kfToolGo = code => { try{ if(code) eval(code); }catch(e){} try{ renderWork(); }catch(e){} };
  document.addEventListener('click', e => { if(TOOLS && !e.target.closest('.kf-tools-wrap')){ TOOLS = null; try{ renderWork(); }catch(err){} } });
  window.kfOpenTask = code => { const t = TASKS.find(x => x.code === code); if(!t) return;
    if(workMode !== 'shop') setWorkMode('shop'); selectTask(t.id); };
  window.kfOpenScope = () => { if(workMode !== 'shop') setWorkMode('shop'); if(selId || selGroupKey) selectScope(); else renderWork(); };
  window.kfTab = m => { setWorkMode(m); };
  window.__kfReady = true;
  try{ decorate(); }catch(e){}
})();


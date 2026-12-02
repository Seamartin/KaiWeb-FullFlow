/* ════════════ FULL-FLOW DEMO · steps, roles, flow state, ring ════════════
   The Shop with Kai journey, end to end. Picking a step sets the job's
   state and who's acting; Viewing as keeps the moment and changes who is
   looking. A pulsing yellow ring marks the next thing to click. The steps
   live in the Demo menu only, never on the page. */
(function(){
const $ = id => document.getElementById(id);
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ── Roles: no Field agent or Renter in this flow ─────────────────── */
ROLES.splice(0, ROLES.length,
  {id:'admin',      name:'Admin',      desc:'Sets up the org: settings, cost data, invites.'},
  {id:'manager',    name:'Manager',    desc:'Runs the job from review through closeout.'},
  {id:'contractor', name:'Contractor', desc:'Invited. Sees only their own tasks.'});
ROLE_ACCESS.manager = ['edit','submitted','reviewing','review-done','awaiting-pub','published','closeout','closeout-approved'];

/* ── The steps ────────────────────────────────────────────────────── */
const S = (n, id, who, role, name, o) => Object.assign({n, id, who, role, name}, o || {});
const STEPS = [
  S(1,  'setup',    'Admin',      'admin',      'Make the Kai cost book yours', {pb:{mode:'kai', flow:'C'}}),
  S(2,  'capture',  'Manager',    'manager',    'Walkthrough comes in', {preset:'walkthrough-upload'}),
  S(3,  'review',   'Manager',    'manager',    'Review & edit the scope', {preset:'populated-draft'}),
  S(4,  'shop',     'Manager',    'manager',    'Shop', {preset:'populated-draft'}),
  S(5,  'bidsend',  'Manager',    'manager',    'Send bid request', {preset:'populated-draft'}),
  S(6,  'bid',      'Contractor', 'contractor', 'Respond to the bid', {preset:'populated-draft'}),
  S(7,  'award',    'Manager',    'manager',    'Approve the bid', {preset:'populated-draft'}),
  S(8,  'approve',  'Manager',    'manager',    'Approve the scope', {preset:'awaiting-publish'}),
  S(9,  'savebook', 'Manager',    'manager',    'Update the cost book', {preset:'construction-labor'}),
  S(10, 'checkout', 'Manager',    'manager',    'Check out', {preset:'construction-labor'}),
  S(11, 'send',     'Manager',    'manager',    'Send to contractors', {preset:'construction-labor'}),
  S(12, 'accept',   'Contractor', 'contractor', 'Accept the terms', {preset:'construction-labor'}),
  S(13, 'cshop',    'Contractor', 'contractor', 'Shop the allowance', {preset:'construction-labor'}),
  S(14, 'overage',  'Contractor → Manager', 'contractor', 'Approve the overage', {preset:'construction-labor'}),
  S(15, 'work',     'Contractor · Manager', 'manager', 'Do the work', {preset:'construction-labor'}),
  S(16, 'closeout', 'Manager',    'manager',    'Close out', {preset:'closeout'}),
];
/* Step numbers by id, so the flow reads by name: N.award is "Approve the bid". */
const N = Object.fromEntries(STEPS.map(s => [s.id, s.n]));
window.KN = N;
window.KF_STEPS = STEPS;
/* Update the cost book opens the org's cost book with this job's scope, ready to update or duplicate. */
const BOOK11 = {mode:'first', flow:'H', atlLive:true, scx:'s2', managerCan:true};

/* ── Flow state. Each step starts from what every earlier step left. ─ */
const COST0 = {
  'KIT-79B1': {src:'Fixed material budget', amt:'$6,500', sel:'Org', buy:'Org', perf:'Contractor', gc:'Apex Carpentry', start:'Dec 10', end:'Dec 11'},
  'KIT-F362': {src:'Bid', sel:'Org', buy:'Contractor', perf:'Contractor', gc:'Stone Bros'},
  'LIV-6075': {src:'Fixed price', amt:'$5,504', sel:'Org', buy:'Contractor', perf:'Contractor', gc:'FloorWorks', start:'Dec 12', end:'Dec 13'},
  'MBA-CD88': {src:'Allowance at cost', amt:'$900', sel:'Contractor', buy:'Contractor', perf:'Contractor', gc:'Stone Bros', start:'Dec 11', end:'Dec 11'},
  'KIT-FL21': {src:'Fixed price', amt:'$1,588', sel:'Org', buy:'Org', perf:'Contractor', gc:'Apex Carpentry', start:'Dec 15', end:'Dec 15'},
};
const SUPPLIERS = [
  {k:'hd', n:'The Home Depot', lines:[['Arcadia White Shaker Stock Cabinet', '14 LF', '$4,816.00'], ['Soft-Close Hinge Set, Concealed', '28', '$263.20'], ['Lifeproof Sterling Oak 8.7 in.', '186 sqft', '$1,041.60']]},
  {k:'lw', n:'Lowe’s', lines:[['Shaw Paragon Mix Plus LVP', '320 sqft', '$2,752.00'], ['SW Agreeable Gray 7029 Satin', '3 gal', '$234.00']]},
];
const UNSPEC = [['Kitchen · Appliances', 'No product chosen'], ['Living Room · Ceiling fan', 'No product chosen']];
const SENDS = [
  {n:'Apex Carpentry', tasks:['Kitchen · Cabinets', 'Kitchen · Flooring', 'Kitchen · Backsplash tile'], amt:'$12,281.60'},
  {n:'FloorWorks', tasks:['Living Room · Flooring', 'Living Room · Paint'], amt:'$6,562.00'},
  {n:'Stone Bros', tasks:['Kitchen · Countertops', 'Primary Bath · Double vanity'], amt:'$6,330.00'},
];
/* Costs come from the cost book: confirmed when the walkthrough comes in. */
const BOOK = 'Wilmington · Acquisition';
function base(i){
  const cost = JSON.parse(JSON.stringify(COST0));
  if(i > N.award) Object.assign(cost['KIT-F362'], {amt:'$3,950', start:'Dec 16', end:'Dec 17'});
  const all = o => Object.fromEntries(o.map(x => [x.k || x.n, 1]));
  return {
    review: i > N.review ? {jt:'Confirmed', nm:'Mapped to Replace · Door hardware', rm:'Kept Living Room', qt:'Confirmed 154 sqft'} : {},
    book: i > N.capture ? BOOK : '', cost, ovr: {},
    shopped: i >= N.shop, bid: i < N.bid ? 'none' : i === N.bid ? 'sent' : i === N.award ? 'received' : 'awarded',
    bidFile: i > N.bid, approved: i > N.approve, pbOpen: false, savedBook: i > N.savebook,
    checkout: i > N.checkout ? all(SUPPLIERS) : {}, sent: i > N.send ? all(SENDS) : {},
    accepted: i > N.accept, cshop: i > N.cshop, overage: i > N.overage ? 'approved' : i === N.overage ? 'over' : 'none', modal: ''};
}
let KF = loadKF();
function loadKF(){
  try{ const r = JSON.parse(localStorage.getItem('kai_flow2') || 'null'); if(r && r.step) return r; }catch(e){}
  return Object.assign({step:1}, base(1));
}
function saveKF(){ try{ localStorage.setItem('kai_flow2', JSON.stringify(KF)); }catch(e){} }
const step = () => STEPS[KF.step - 1];
/* What the job shows at this moment; read by the panel on every render. */
function publish(){
  const n = KF.step, r = state.role;
  window.KF = Object.assign({}, KF, {
    show: {review: false, book: n >= N.review && n <= N.approve, cost: n >= N.review, shop: n >= N.shop},
    costEdit: n >= N.review && n <= N.award && r !== 'contractor', canBid: n === N.bidsend && r !== 'contractor', canAward: n === N.award && r !== 'contractor'});
}

/* ── Applying a step ──────────────────────────────────────────────── */
function panel(){ const f = $('iframe'); try{ return f && f.contentWindow && f.contentWindow.__kfReady ? f.contentWindow : null; }catch(e){ return null; } }
/* Runs once the panel has settled: a freshly loaded panel picks its own
   landing tab a moment after it is ready, so the step's setup waits for
   that and runs once more to be sure it stuck. */
function whenPanel(fn, tries, fresh){
  tries = tries || 0;
  const w = panel();
  if(w){
    const run = () => { try{ const x = panel(); if(x) fn(x); }catch(e){} };
    if(fresh || tries > 0){ setTimeout(run, 900); setTimeout(run, 1800); } else run();
    return;
  }
  if(tries < 80) setTimeout(() => whenPanel(fn, tries + 1, fresh), 150);
}
function applyStep(n, opts){
  opts = opts || {};
  const s = STEPS[n - 1]; if(!s) return;
  const keep = opts.keep;
  KF = Object.assign({step:n}, keep ? KF : base(n), {step:n, modal:''});
  if(n === N.capture && !keep) KF.modal = 'usebook';
  if(n === N.savebook && !keep) KF.modal = 'savebook';
  if(n === N.overage && !keep) KF.overage = 'over';
  saveKF();
  const role = opts.role || s.role, prevRole = state.role;
  const P = PRESETS.find(p => p.id === s.preset);
  const needLoad = P && (state.preset !== P.id || state.scopeSeed !== P.state.scopeSeed || state.projectStage !== P.state.projectStage || opts.reload);
  if(needLoad){
    Object.assign(state, P.state, {preset:P.id, role}); state.coDraft = false; saveState();
    viewStage = P.state.viewStage || null;
    const ifr = $('iframe'); if(ifr) ifr.setAttribute('src', '');
  } else { state.role = role; saveState(); viewStage = null; }
  const fresh = needLoad || prevRole !== role;
  publish();
  render();
  $('tbSet').classList.remove('open');
  enter(n, fresh);
}
window.kfStep = applyStep;
/* Where each step opens on the job. */
function enter(n, fresh){
  const s = STEPS[n - 1];
  kaiFrames();
  if(s.pb){ openBooks(s.pb); return; }
  whenPanel(w => {
    w.kfDecorate && w.kfDecorate();
    if(n === N.capture || n === N.review || n === N.approve || (n >= N.savebook && n <= N.overage)) w.kfOpenScope();
    if(n >= N.bidsend && n <= N.award) w.kfOpenTask('KIT-F362');
    if(n === N.shop) w.kfTab('store');
  }, 0, fresh);
}
/* The Pricebooks page reads its demo setup when it loads. */
function openBooks(pb){
  KAI.mode = pb.mode; KAI.flow = pb.flow; KAI.atlLive = !!pb.atlLive; KAI.markets = []; KAI.books = [];
  KAI.role = state.role === 'contractor' ? 'contractor' : (state.role === 'admin' || pb.managerCan) ? 'admin' : 'manager';
  kfSub = -1;
  kaiResetPages(); kaiShow('pricebooks', true);
  if(pb.scope) whenBooks(w => w.openNew({scope:pb.scope}));
  if(pb.scx) whenBooks(w => { try{ w.openScx(pb.scx); w.scxSave(); }catch(e){} });
}
function whenBooks(fn, tries){
  tries = tries || 0;
  try{ const w = $('pg-pricebooks').contentWindow; if(w && w.openNew && w.kaiSnap){ setTimeout(() => fn(w), 300); return; } }catch(e){}
  if(tries < 60) setTimeout(() => whenBooks(fn, tries + 1), 150);
}
window.kfFramesTick = 0;
function kaiFrames(){
  const s = step();
  const onBooks = !!s.pb || (KF.step === N.savebook && KF.pbOpen);
  if(!onBooks && typeof kaiPage === 'function' && kaiPage() !== 'project') kaiShow('project');
  paintPage(); paintModal();
}

/* ── Actions from the job and from the pages ──────────────────────── */
window.kfAct = function(kind, a, b, c){
  if(kind === 'review'){ KF.review = Object.assign({}, KF.review, {[a]: b}); }
  else if(kind === 'modal'){ KF.modal = a; }
  else if(kind === 'cost'){ KF.cost[a] = Object.assign({}, KF.cost[a], {[b]: c}); KF.ovr = Object.assign({}, KF.ovr, {[a]: 1}); }
  else if(kind === 'shopped'){ KF.shopped = true; toast('Products picked for the job'); }
  else if(kind === 'bidno'){ KF.bid = 'declined'; toast('Bid declined'); }
  else if(kind === 'rebid'){ KF.cost['KIT-F362'] = Object.assign({}, KF.cost['KIT-F362'], {gc:'Coastal Stone Works'}); KF.bid = 'sent'; toast('Bid request sent to Coastal Stone Works'); }
  else if(kind === 'award'){ KF.bid = 'awarded'; Object.assign(KF.cost['KIT-F362'], {amt:'$3,950', start:'Dec 16', end:'Dec 17'}); toast('Bid approved · Stone Bros · price and dates filled'); }
  saveKF(); publish(); paintModal();
  const w = panel(); if(w && w.kfDecorate) w.kfDecorate();
};

/* ── Modals ──────────────────────────────────────────────────────── */
function modalHtml(m){
  const x = `<button class="kf-x" onclick="kfAct('modal','')" aria-label="Close"><svg viewBox="0 0 14 14"><path d="M3 3l8 8M11 3l-8 8"/></svg></button>`;
  if(m === 'usebook') return `<div class="kf-m">${x}
    <div class="kf-m-eb">Walkthrough in · 3484 South Main Street</div><h2>Price this scope with ${BOOK}?</h2>
    <p>Kai matched the cost book by the job’s market and job type. Every task Kai suggests takes its price, labor, contractor and default products from the book. You can change any of them on the task.</p>
    <div class="kf-m-k">Cost book</div>
    ${[[BOOK, 'v1 · matches this job’s market and job type'], ['Kai cost book', 'No market · no prices; you enter them on each task']].map(([b, d], i) =>
      `<button class="kf-opt kf-pick${(KF._pick || BOOK) === b ? ' on' : ''}" onclick="kfPick(${i})"><span class="kf-opt-m"><b>${b}</b><span>${d}</span></span></button>`).join('')}
    <div class="kf-m-ft"><button class="kf-primary kf-b" onclick="kfBookUse()">Use ${E(KF._pick || BOOK)}</button></div></div>`;
  if(m === 'bidsend') return `<div class="kf-m is-wide">${x}
    <div class="kf-m-eb">Send for bid</div><h2>Stone Bros</h2>
    <table class="kf-tb"><tr><th>Task</th><th>Qty</th><th>Bid on</th><th>Photos</th></tr>
      <tr><td><b>Kitchen · Replace · Quartz countertop</b></td><td>42 sqft</td><td>Blended</td><td>6</td></tr></table>
    <div class="kf-m-k">Include</div>
    <div class="kf-cks">${['Task and notes for the contractor', 'Photos and video clips', 'Measurements and floor plan', 'Selected product: color and finish'].map(l => `<label><input type="checkbox" checked> ${l}</label>`).join('')}
      <label><input type="checkbox"> Target price ($3,780)</label></div>
    <div class="kf-m-k">Roles on this task</div><p class="kf-m-p">Selected by Org · Purchased by Contractor · Performed by Contractor</p>
    <div class="kf-m-k">Ask for</div><p class="kf-m-p">Price · Days on site · Lead time · Earliest start</p>
    <div class="kf-m-k">Respond by</div><p class="kf-m-p">Nov 24 · sent by text and email, no login needed</p>
    <div class="kf-m-ft"><button class="kf-b" onclick="kfAct('modal','')">Cancel</button><button class="kf-b kf-primary" onclick="kfBidSend()">Send</button></div></div>`;
  if(m === 'approve') return `<div class="kf-m">${x}
    <div class="kf-m-eb">Approve the scope</div><h2>Main St Renovation Scope</h2>
    <p>Whoever purchases approves. The org is purchasing on this job, so you approve it as the manager.</p>
    <div class="kf-m-sum"><span>11 tasks · 7 groups</span><b>$42,035.00</b></div>
    <div class="kf-m-ft"><button class="kf-b" onclick="kfAct('modal','')">Cancel</button><button class="kf-b kf-primary" onclick="kfApprove()">Approve scope</button></div></div>`;
  if(m === 'savebook') return `<div class="kf-m">${x}
    <div class="kf-m-eb">Scope approved</div><h2>Save this job’s prices to a cost book?</h2>
    <p>This job changed some prices: the countertop went to bid and Stone Bros’ $3,950.00 was approved. Update Wilmington · Acquisition with them, or duplicate them into a new cost book.</p>
    <div class="kf-m-note">Not copied: quantities, photos, dates and this property. A cost book holds rates, not amounts.</div>
    <div class="kf-m-ft"><button class="kf-b" onclick="kfAct('modal','')">Not now</button><button class="kf-b kf-primary" onclick="kfMakeBook()">Continue</button></div></div>`;
  if(m === 'checkout') return `<div class="kf-m is-wide">${x}
    <div class="kf-m-eb">Check out in Kai</div><h2>Main St Renovation</h2>
    <p>One order per supplier, paid on the supplier’s own account.</p>
    ${SUPPLIERS.map(s => `<div class="kf-sup${KF.checkout[s.k] ? ' is-done' : ''}">
      <div class="kf-sup-hd"><b>${s.n}</b>${KF.checkout[s.k] ? '<span class="kf-ok">Ordered</span>' : `<button class="kf-b kf-primary" onclick="kfCheckout('${s.k}')">Check out</button>`}</div>
      ${s.lines.map(l => `<div class="kf-ln"><span>${l[0]}</span><span>${l[1]}</span><span>${l[2]}</span></div>`).join('')}</div>`).join('')}
    <div class="kf-flag"><b>Unspecified spend · 2 tasks</b>${UNSPEC.map(u => `<div class="kf-ln"><span>${u[0]}</span><span>${u[1]}</span><span>Not on an order</span></div>`).join('')}</div>
    <div class="kf-m-ft"><button class="kf-b" onclick="kfAct('modal','')">Done</button></div></div>`;
  if(m === 'send') return `<div class="kf-m is-wide">${x}
    <div class="kf-m-eb">Send the scope</div><h2>Each contractor gets only their tasks</h2>
    <p>They see the terms before they accept: price source, who buys, and what the org will see.</p>
    ${SENDS.map(s => `<div class="kf-sup${KF.sent[s.n] ? ' is-done' : ''}"><div class="kf-sup-hd"><b>${s.n}</b><span class="kf-sub2">${s.tasks.length} tasks · ${s.amt}</span>${KF.sent[s.n] ? '<span class="kf-ok">Sent</span>' : ''}</div>
      <div class="kf-ln1">${s.tasks.join(' · ')}</div></div>`).join('')}
    <div class="kf-m-ft"><button class="kf-b" onclick="kfAct('modal','')">Cancel</button><button class="kf-b kf-primary" onclick="kfSendAll()">Send to 3 contractors</button></div></div>`;
  if(m === 'overage') return `<div class="kf-m">${x}
    <div class="kf-m-eb">Overage · Stone Bros</div><h2>Primary Bath · Double vanity</h2>
    <p>Stone Bros chose a vanity over the allowance. The task is Allowance at cost, so the org pays the cost difference, settled against receipts.</p>
    <div class="kf-m-sum"><span>Allowance</span><b>$900.00</b></div>
    <div class="kf-m-sum"><span>Cart · Signature Hardware Quen 48"</span><b>$1,140.00</b></div>
    <div class="kf-m-sum is-over"><span>Over by</span><b>$240.00</b></div>
    <div class="kf-m-ft"><button class="kf-b" onclick="kfOverage(false)">Decline</button><button class="kf-b kf-primary" onclick="kfOverage(true)">Approve overage</button></div></div>`;
  return '';
}
function paintModal(){
  const host = $('kfModal'); if(!host) return;
  const m = KF.modal && !(KF.modal === 'overage' && state.role !== 'manager') ? modalHtml(KF.modal) : '';
  host.innerHTML = m; host.hidden = !m;
}
window.kfPick = i => { KF._pick = [BOOK, 'Kai cost book'][i]; paintModal(); };
window.kfBookUse = () => { KF.book = KF._pick || BOOK; delete KF._pick; KF.modal = ''; saveKF(); publish(); paintModal();
  const w = panel(); if(w) w.kfDecorate(); toast('Kai’s suggestions will be priced from ' + KF.book); };
window.kfBidSend = () => { KF.bid = 'sent'; KF.modal = ''; saveKF(); publish(); paintModal(); const w = panel(); if(w) w.kfDecorate(); toast('Bid request sent to Stone Bros'); };
window.kfApprove = () => { KF.approved = true; KF.modal = ''; saveKF(); toast('Scope approved'); setTimeout(() => applyStep(N.savebook), 400); };
window.kfMakeBook = () => { KF.modal = ''; KF.pbOpen = true; saveKF(); paintModal();
  openBooks(BOOK11); };
window.kfCheckout = k => { KF.checkout[k] = 1; saveKF(); paintModal(); toast('Order placed with ' + SUPPLIERS.find(s => s.k === k).n); };
window.kfSendAll = () => { SENDS.forEach(s => KF.sent[s.n] = 1); KF.modal = ''; saveKF(); paintModal(); toast('Sent · each contractor sees only their tasks'); };
window.kfOverage = ok => { KF.overage = ok ? 'approved' : 'declined'; KF.modal = ''; saveKF(); paintModal(); paintPage();
  toast(ok ? 'Overage approved · +$240.00' : 'Overage declined'); };

/* ── Pages outside the job: the contractor's bid link, their own view ─ */
const KAI_MARK = '<span class="kf-logo">kai</span>';
function pageHtml(){
  const n = KF.step, r = state.role;
  if(r !== 'contractor') return '';
  if(n === N.bid) return bidPageHtml();
  if(n >= N.accept && n <= N.overage) return portalHtml(n);
  if(n >= N.capture && n <= N.send) return `<div class="kf-pg is-empty"><div class="kf-empty">
    <span class="kf-m-eb">Stone Bros</span><h2>Nothing shared with you yet</h2>
    <p>${n >= N.savebook ? 'The scope is approved. You’ll see your tasks and their terms once Main St Renovation sends them.' : 'Contractors see a job once tasks are sent to them, or when a bid request comes in.'}</p></div></div>`;
  return '';
}
/* Who asked, what it is, the walk's media, and labor + material: the org
   doesn't pick the product on a bid, the contractor prices what they'd use. */
const BID_FILE = 'StoneBros_Bid_3484SMain.pdf';
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const PLAN = '<svg viewBox="0 0 48 48"><path d="M6 8h36v32H6zM6 24h16M22 8v20M30 24h12M30 24v16"/></svg>';
function bidPageHtml(){
  const done = KF.bid !== 'sent';
  return `<div class="kf-pg is-web"><div class="kf-web">
    <div class="kf-web-hd">${KAI_MARK}<span>Bid request</span></div>
    <div class="kf-web-b">
      <h1>Kitchen · Replace · Countertop</h1>
      <div class="kf-web-sub">3484 South Main Street, Wilmington, NC · 42 sqft · respond by Nov 24</div>
      <div class="kf-req"><span class="kf-av">JE</span><span><b>Jordan Ellis</b> · Project manager, Main St Renovation · jordan@mainstreno.com · (910) 555-0142</span></div>
      <div class="kf-ph"><span class="is-vid">${PLAY}<i>Walkthrough · 0:42</i></span><span></span><span class="is-plan">${PLAN}</span></div>
      <div class="kf-web-note">Remove the existing laminate tops and install new countertops, about 42 sqft with one sink cutout. You choose the material and price it in your bid; you purchase and install it.</div>
      ${done ? `<div class="kf-web-done"><b>Bid sent</b><span>Labor $1,450.00 · material $2,500.00 · 2 days on site · earliest start Dec 16. ${BID_FILE} attached. Jordan will let you know.</span></div>`
      : `<div class="kf-m-k">Your bid</div>
      <div class="kf-form">
        <label><span>Labor</span><input value="$1,450.00"></label>
        <label><span>Material</span><input value="$2,500.00"></label>
        <label><span>Days on site</span><input value="2"></label>
        <label><span>Earliest start</span><input value="Dec 16"></label>
        <label><span>Lead time</span><input value="5 business days"></label>
      </div>
      <div class="kf-up${KF.bidFile ? ' is-on' : ''}">${KF.bidFile
        ? `<span class="kf-file"><i>PDF</i>${BID_FILE}</span><button class="kf-b" onclick="kfBidFile(false)">Remove</button>`
        : `<span>Attach your bid · PDF, Word or a photo</span><button class="kf-b" onclick="kfBidFile(true)">Upload bid</button>`}</div>
      <div class="kf-m-ft"><button class="kf-b">Decline</button><button class="kf-b kf-primary" onclick="kfBidSubmit()">Submit bid</button></div>`}
    </div></div></div>`;
}
window.kfBidFile = on => { KF.bidFile = on; saveKF(); paintPage(); };
window.kfBidSubmit = () => { KF.bid = 'received'; KF.bidFile = true; saveKF(); publish(); paintPage(); toast('Bid submitted'); };
function portalHtml(n){
  const tabs = `<div class="kf-pt-tabs"><span class="${n === N.accept ? 'on' : ''}">Tasks &amp; terms</span><span class="${n >= N.cshop ? 'on' : ''}">Shop</span></div>`;
  const hd = `<div class="kf-pt-hd"><div><span class="kf-m-eb">Stone Bros · invited by Main St Renovation</span><h2>3484 South Main Street</h2><span class="kf-web-sub">Wilmington, NC 28401</span></div>${tabs}</div>`;
  if(n === N.accept){
    return `<div class="kf-pg"><div class="kf-pt">${hd}
      <table class="kf-tb"><tr><th>Your task</th><th>Price source</th><th>Selected · Purchased · Performed</th><th>Amount</th><th>Dates</th></tr>
        <tr><td><b>Kitchen · Countertops</b></td><td>Bid · approved</td><td>Org · You · You</td><td>$3,950.00</td><td>${KF.accepted ? 'Dec 16 – Dec 17' : '<input class="kf-in" value="Dec 16 – Dec 17">'}</td></tr>
        <tr><td><b>Primary Bath · Double vanity</b></td><td>Allowance at cost</td><td>You · You · You</td><td>$900.00 allowance</td><td>${KF.accepted ? 'Dec 11' : '<input class="kf-in" value="Dec 11">'}</td></tr></table>
      <div class="kf-terms"><b>Terms · both sides see these before you accept</b>
        <ul><li>Who pays decides who sees. On the countertop bid, your costs stay private: the org sees the price it pays.</li>
        <li>The vanity is Allowance at cost: settled against your receipts.</li>
        <li>The org always sees the product installed, photos, warranty and the price it pays.</li>
        <li>Never shown: what you browsed, or anything from your other jobs and orgs.</li></ul></div>
      <div class="kf-m-ft">${KF.accepted ? '<span class="kf-ok">Accepted · dates confirmed</span>' : '<button class="kf-b">Ask a question</button><button class="kf-b kf-primary" onclick="kfAccept()">Accept and confirm dates</button>'}</div>
    </div></div>`;
  }
  if(n === N.cshop){
    return `<div class="kf-pg"><div class="kf-pt">${hd}
      <div class="kf-allow"><span><b>Primary Bath · Double vanity</b> · Allowance at cost</span><span>$900.00 allowance</span></div>
      <div class="kf-shopcard"><span class="kf-m-eb">Shop</span><b>Quinn’s file</b><span>Shopping within the allowance lives in Quinn’s file. Kai recommends vanities that fit the $900.00 allowance.</span></div>
      <div class="kf-m-ft">${KF.cshop ? '<span class="kf-ok">Checked out</span>' : '<button class="kf-b kf-primary" onclick="kfCShop()">Continue to checkout</button>'}</div>
    </div></div>`;
  }
  const st = KF.overage;
  return `<div class="kf-pg"><div class="kf-pt">${hd}
    <div class="kf-m-eb" style="margin-top:6px">Checkout · The Home Depot</div>
    <div class="kf-sup"><div class="kf-ln"><span>Signature Hardware Quen 48" vanity</span><span>1</span><span>$1,140.00</span></div></div>
    <div class="kf-m-sum"><span>Allowance</span><b>$900.00</b></div>
    <div class="kf-m-sum is-over"><span>Over by</span><b>$240.00</b></div>
    <div class="kf-m-ft">${st === 'over' ? '<button class="kf-b">Pick something else</button><button class="kf-b kf-primary" onclick="kfAskOverage()">Ask the org to approve $240.00</button>'
      : st === 'requested' ? '<span class="kf-ok is-wait">Waiting on Main St Renovation</span>'
      : st === 'approved' ? '<span class="kf-ok">Approved · checked out</span>' : '<span class="kf-ok is-wait">Declined · pick something else</span>'}</div>
  </div></div>`;
}
window.kfAccept = () => { KF.accepted = true; saveKF(); paintPage(); toast('Accepted · dates confirmed'); };
window.kfCShop = () => { KF.cshop = true; saveKF(); paintPage(); toast('On to checkout'); };
/* The request goes to the manager: the view switches to who acts next. */
window.kfAskOverage = () => { KF.overage = 'requested'; KF.modal = 'overage'; saveKF(); paintPage();
  toast('Sent to Main St Renovation'); setTimeout(() => { setRole('manager'); }, 700); };
function paintPage(){
  const host = $('kfPage'); if(!host) return;
  const h = pageHtml(); host.innerHTML = h; host.hidden = !h;
}

/* ── The toolbar's primary button, per step ───────────────────────── */
const _sync = syncAppApproveBtn;
syncAppApproveBtn = function(){
  _sync.apply(this, arguments);
  const btn = $('appApproveBtn'); if(!btn) return;
  const n = KF.step, tip = $('appApproveTip');
  const set = (label, fn) => { btn.hidden = false; btn.disabled = false; btn.textContent = label; btn.onclick = fn; if(tip) tip.hidden = true; };
  if(n >= N.capture && n <= N.award) { btn.hidden = true; return; }
  /* The index's pattern: approve tasks in the navigator (or Approve all), then Approve scope. */
  if(n === N.approve){
    if(KF.approved) return set('Approved', () => {});
    const d = window.__KAI_DECISION || {};
    if(d.total && !d.ready){ set(`${d.done} of ${d.total} approved`, () => {}); btn.disabled = true; return; }
    return set('Approve scope', () => kfAct('modal', 'approve'));
  }
  if(n === N.savebook) { btn.hidden = true; return; }
  if(n === N.checkout) return set('Check out', () => kfAct('modal', 'checkout'));
  if(n === N.send) return set('Send', () => kfAct('modal', 'send'));
  if(n >= N.accept && n <= N.overage) { btn.hidden = true; return; }
};

/* ── The Demo menu: steps, and Viewing as ─────────────────────────── */
renderPresets = function(){
  const wrap = $('tbPresets'); if(!wrap) return;
  wrap.innerHTML = STEPS.map(s => `<button class="tb-preset${KF.step === s.n ? ' on' : ''}" data-step="${s.n}" onclick="kfStep(${s.n})">
      <span class="tb-preset-num">${s.n}</span>
      <span class="tb-preset-l"><div class="tb-preset-n">${E(s.name)}</div><div class="tb-preset-d">${E(s.who)}</div></span>
    </button>`).join('');
  const btn = document.querySelector('#tbSet .tb-set-btn');
  if(btn) btn.innerHTML = `<span class="kf-stepn">${KF.step}</span><span class="kf-stepl">${E(step().name)}</span><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5l3 3 3-3"/></svg>`;
  const h = document.querySelector('#setMenu .tb-set-h'); if(h) h.textContent = 'Step · who’s acting';
  const ft = document.querySelector('#setMenu .tb-set-foot'); if(ft) ft.innerHTML = `<button class="reset" onclick="kfStep(${KF.step},{reload:1})">Restart this step</button><button class="reset" onclick="kfStep(1,{reload:1})">Start over</button>`;
};
const _role = renderRoleMenu;
renderRoleMenu = function(){
  _role.apply(this, arguments);
  const b = document.querySelector('#tbRole .tb-role-btn');
  if(b && b.firstChild && b.firstChild.nodeType === 3) b.firstChild.textContent = 'Viewing as · ';
  const f = document.querySelector('#roleMenu .tb-role-foot .lbl'); if(f) f.textContent = 'Same moment, another person’s view';
};
const _setRole = setRole;
setRole = function(r){
  _setRole.apply(this, arguments);
  publish();
  const s = step();
  if(s.pb || (KF.step === N.savebook && KF.pbOpen)) openBooks(s.pb || BOOK11);
  paintPage(); paintModal();
  /* Same moment, another view: the panel may reload, so put it back on the step's screen. */
  if(!s.pb && !(KF.step === N.savebook && KF.pbOpen)) enter(KF.step, true);
};
const _render = render;
render = function(){ const r = _render.apply(this, arguments); publish(); paintPage(); paintModal(); return r; };


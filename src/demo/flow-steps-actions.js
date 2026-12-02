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
  S(3,  'review',   'Manager',    'manager',    'Review the scope', {preset:'populated-draft'}),
  S(4,  'book',     'Manager',    'manager',    'Apply the cost book', {preset:'populated-draft'}),
  S(5,  'cost',     'Manager',    'manager',    'Set costs per task', {preset:'populated-draft'}),
  S(6,  'shop',     'Manager',    'manager',    'Shop', {preset:'populated-draft'}),
  S(7,  'bidsend',  'Manager',    'manager',    'Send bid request', {preset:'populated-draft'}),
  S(8,  'bid',      'Contractor', 'contractor', 'Respond to the bid', {preset:'populated-draft'}),
  S(9,  'award',    'Manager',    'manager',    'Award the bid', {preset:'populated-draft'}),
  S(10, 'approve',  'Manager',    'manager',    'Approve the scope', {preset:'populated-draft'}),
  S(11, 'savebook', 'Manager',    'manager',    'Update the cost book', {preset:'construction-labor'}),
  S(12, 'checkout', 'Manager',    'manager',    'Check out', {preset:'construction-labor'}),
  S(13, 'send',     'Manager',    'manager',    'Send to contractors', {preset:'construction-labor'}),
  S(14, 'accept',   'Contractor', 'contractor', 'Accept the terms', {preset:'construction-labor'}),
  S(15, 'cshop',    'Contractor', 'contractor', 'Shop the allowance', {preset:'construction-labor'}),
  S(16, 'overage',  'Contractor → Manager', 'contractor', 'Approve the overage', {preset:'construction-labor'}),
  S(17, 'work',     'Contractor · Manager', 'manager', 'Do the work', {preset:'construction-labor'}),
  S(18, 'closeout', 'Manager',    'manager',    'Close out', {preset:'closeout'}),
];
window.KF_STEPS = STEPS;
/* Step 11 opens the org's cost book with this job's scope, ready to update or duplicate. */
const BOOK11 = {mode:'first', flow:'H', atlLive:true, scx:'s2', managerCan:true};

/* ── Flow state. Each step starts from what every earlier step left. ─ */
const COST0 = {
  'KIT-79B1': {src:'Fixed material budget', amt:'$6,500', sel:'Org', buy:'Org', perf:'Contractor', gc:'Apex Carpentry', start:'Dec 10', end:'Dec 11'},
  'KIT-F362': {src:'', sel:'Org', buy:'Contractor', perf:'Contractor', gc:''},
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
function base(i){
  const cost = JSON.parse(JSON.stringify(COST0));
  if(i > 5) Object.assign(cost['KIT-F362'], {src:'Bid', gc:'Stone Bros'});
  if(i > 9) Object.assign(cost['KIT-F362'], {amt:'$3,950', start:'Dec 16', end:'Dec 17'});
  const all = o => Object.fromEntries(o.map(x => [x.k || x.n, 1]));
  return {
    review: i > 3 ? {jt:'Confirmed', nm:'Mapped to Replace · Door hardware', rm:'Kept Living Room', qt:'Confirmed 154 sqft'} : {},
    book: i > 4 ? 'Wilmington · Acquisition' : '', cost,
    shopped: i > 6, bid: i < 8 ? 'none' : i === 8 ? 'sent' : i === 9 ? 'received' : 'awarded',
    approved: i > 10, pbOpen: false, savedBook: i > 11,
    checkout: i > 12 ? all(SUPPLIERS) : {}, sent: i > 13 ? all(SENDS) : {},
    accepted: i > 14, cshop: i > 15, overage: i > 16 ? 'approved' : i === 16 ? 'over' : 'none', modal: ''};
}
let KF = loadKF();
function loadKF(){
  try{ const r = JSON.parse(localStorage.getItem('kai_flow') || 'null'); if(r && r.step) return r; }catch(e){}
  return Object.assign({step:1}, base(1));
}
function saveKF(){ try{ localStorage.setItem('kai_flow', JSON.stringify(KF)); }catch(e){} }
const step = () => STEPS[KF.step - 1];
/* What the job shows at this moment; read by the panel on every render. */
function publish(){
  const n = KF.step, r = state.role;
  window.KF = Object.assign({}, KF, {
    show: {review: n === 3, book: n >= 4 && n <= 10, cost: n >= 5, shop: n >= 6},
    costEdit: n >= 5 && n <= 9 && r !== 'contractor', canBid: n === 7 && r !== 'contractor'});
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
  if(n === 11 && !keep) KF.modal = 'savebook';
  if(n === 16 && !keep) KF.overage = 'over';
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
    if(n === 2 || n === 3 || n === 4 || n === 10 || (n >= 11 && n <= 16)) w.kfOpenScope();
    if(n === 5 || n === 7 || n === 8 || n === 9) w.kfOpenTask('KIT-F362');
    if(n === 6) w.kfTab('store');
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
  const onBooks = !!s.pb || (KF.step === 11 && KF.pbOpen);
  if(!onBooks && typeof kaiPage === 'function' && kaiPage() !== 'project') kaiShow('project');
  paintPage(); paintModal();
}

/* ── Actions from the job and from the pages ──────────────────────── */
window.kfAct = function(kind, a, b, c){
  if(kind === 'review'){ KF.review = Object.assign({}, KF.review, {[a]: b}); }
  else if(kind === 'modal'){ KF.modal = a; }
  else if(kind === 'cost'){ KF.cost[a] = Object.assign({}, KF.cost[a], {[b]: c}); }
  else if(kind === 'applybook'){ KF.book = 'Wilmington · Acquisition'; toast('Costs and products filled from Wilmington · Acquisition'); }
  else if(kind === 'shopped'){ KF.shopped = true; toast('Products picked for the job'); }
  else if(kind === 'award'){ KF.bid = 'awarded'; Object.assign(KF.cost['KIT-F362'], {amt:'$3,950', start:'Dec 16', end:'Dec 17'}); toast('Awarded to Stone Bros · price and dates filled'); }
  saveKF(); publish(); paintModal();
  const w = panel(); if(w && w.kfDecorate) w.kfDecorate();
};

/* ── Modals ──────────────────────────────────────────────────────── */
function modalHtml(m){
  const x = `<button class="kf-x" onclick="kfAct('modal','')" aria-label="Close"><svg viewBox="0 0 14 14"><path d="M3 3l8 8M11 3l-8 8"/></svg></button>`;
  if(m === 'book') return `<div class="kf-m">${x}
    <div class="kf-m-eb">Cost book for this job</div><h2>Wilmington · Acquisition</h2>
    <p>Kai matches a cost book by the job’s market and job type. The org has one book, and it’s for a different market.</p>
    <div class="kf-m-k">Cost books</div>
    <div class="kf-opt is-off"><span class="kf-opt-m"><b>Atlanta · Turn</b><span>v1 · Different market and job type</span></span><button class="kf-b" onclick="kfAct('modal','');toast('Atlanta · Turn applied')">Use anyway</button></div>
    <div class="kf-m-k">Or products only</div>
    ${['Standard rental package', 'Premium rental package', 'Mood board · Coastal neutral'].map((p, i) =>
      `<button class="kf-opt kf-pick${KF._pick === p ? ' on' : ''}" onclick="kfPick(${i})"><span class="kf-opt-m"><b>${p}</b><span>${i === 2 ? 'Finishes and colors. Kai recommends products to match.' : 'Products at Wilmington prices.'}</span></span></button>`).join('')}
    <div class="kf-m-note">Products only. You set costs on each task, and can save this scope as a cost book at the end.</div>
    <div class="kf-m-ft"><button class="kf-b" onclick="kfAct('modal','')">Cancel</button><button class="kf-b kf-primary"${KF._pick ? '' : ' disabled'} onclick="kfBookUse()">Use products</button></div></div>`;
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
    <p>This job changed some prices: the countertop went to bid and was awarded at $3,950.00. Update Wilmington · Acquisition with them, or duplicate them into a new cost book.</p>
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
window.kfPick = i => { KF._pick = ['Standard rental package', 'Premium rental package', 'Mood board · Coastal neutral'][i]; paintModal(); };
window.kfBookUse = () => { KF.book = KF._pick; delete KF._pick; KF.modal = ''; saveKF(); publish(); paintModal();
  const w = panel(); if(w) w.kfDecorate(); toast('Products filled from ' + KF.book); };
window.kfBidSend = () => { KF.bid = 'sent'; KF.modal = ''; saveKF(); publish(); paintModal(); const w = panel(); if(w) w.kfDecorate(); toast('Bid request sent to Stone Bros'); };
window.kfApprove = () => { KF.approved = true; KF.modal = ''; saveKF(); toast('Scope approved'); setTimeout(() => applyStep(11), 400); };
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
  if(n === 8) return bidPageHtml();
  if(n >= 14 && n <= 16) return portalHtml(n);
  if(n >= 2 && n <= 13) return `<div class="kf-pg is-empty"><div class="kf-empty">
    <span class="kf-m-eb">Stone Bros</span><h2>Nothing shared with you yet</h2>
    <p>${n === 11 || n === 12 || n === 13 ? 'The scope is approved. You’ll see your tasks and their terms once Main St Renovation sends them.' : 'Contractors see a job once tasks are sent to them, or when a bid request comes in.'}</p></div></div>`;
  return '';
}
function bidPageHtml(){
  const done = KF.bid !== 'sent';
  return `<div class="kf-pg is-web"><div class="kf-web">
    <div class="kf-web-hd">${KAI_MARK}<span>Bid request</span></div>
    <div class="kf-web-b">
      <h1>Kitchen · Replace · Quartz countertop</h1>
      <div class="kf-web-sub">3484 South Main Street, Wilmington · 42 sqft · respond by Nov 24 · from Main St Renovation</div>
      <div class="kf-ph"><span>Photo</span><span>Photo</span><span>Floor plan</span></div>
      <div class="kf-web-note">Selected by Org: Silestone Ethereal Haze, polished, 3 cm. Purchased and performed by you.</div>
      ${done ? `<div class="kf-web-done"><b>Bid sent</b><span>$3,950.00 blended · 2 days on site · earliest start Dec 16. Main St Renovation will let you know.</span></div>`
      : `<div class="kf-m-k">Your bid</div>
      <div class="kf-form">
        <label><span>Blended price</span><input value="$3,950.00"></label>
        <label><span>Days on site</span><input value="2"></label>
        <label><span>Lead time</span><input value="5 business days"></label>
        <label><span>Earliest start</span><input value="Dec 16"></label>
      </div>
      <div class="kf-m-ft"><button class="kf-b">Decline</button><button class="kf-b kf-primary" onclick="kfBidSubmit()">Submit bid</button></div>`}
    </div></div></div>`;
}
window.kfBidSubmit = () => { KF.bid = 'received'; saveKF(); publish(); paintPage(); toast('Bid submitted'); };
function portalHtml(n){
  const tabs = `<div class="kf-pt-tabs"><span class="${n === 14 ? 'on' : ''}">Tasks &amp; terms</span><span class="${n >= 15 ? 'on' : ''}">Shop</span></div>`;
  const hd = `<div class="kf-pt-hd"><div><span class="kf-m-eb">Stone Bros · invited by Main St Renovation</span><h2>3484 South Main Street</h2><span class="kf-web-sub">Wilmington, NC 28401</span></div>${tabs}</div>`;
  if(n === 14){
    return `<div class="kf-pg"><div class="kf-pt">${hd}
      <table class="kf-tb"><tr><th>Your task</th><th>Price source</th><th>Selected · Purchased · Performed</th><th>Amount</th><th>Dates</th></tr>
        <tr><td><b>Kitchen · Countertops</b></td><td>Bid · awarded</td><td>Org · You · You</td><td>$3,950.00</td><td>${KF.accepted ? 'Dec 16 – Dec 17' : '<input class="kf-in" value="Dec 16 – Dec 17">'}</td></tr>
        <tr><td><b>Primary Bath · Double vanity</b></td><td>Allowance at cost</td><td>You · You · You</td><td>$900.00 allowance</td><td>${KF.accepted ? 'Dec 11' : '<input class="kf-in" value="Dec 11">'}</td></tr></table>
      <div class="kf-terms"><b>Terms · both sides see these before you accept</b>
        <ul><li>Who pays decides who sees. On the countertop bid, your costs stay private: the org sees the price it pays.</li>
        <li>The vanity is Allowance at cost: settled against your receipts.</li>
        <li>The org always sees the product installed, photos, warranty and the price it pays.</li>
        <li>Never shown: what you browsed, or anything from your other jobs and orgs.</li></ul></div>
      <div class="kf-m-ft">${KF.accepted ? '<span class="kf-ok">Accepted · dates confirmed</span>' : '<button class="kf-b">Ask a question</button><button class="kf-b kf-primary" onclick="kfAccept()">Accept and confirm dates</button>'}</div>
    </div></div>`;
  }
  if(n === 15){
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
  if(n >= 2 && n <= 9) { btn.hidden = true; return; }
  if(n === 10) return set(KF.approved ? 'Approved' : 'Approve scope', () => { if(!KF.approved) kfAct('modal', 'approve'); });
  if(n === 11) { btn.hidden = true; return; }
  if(n === 12) return set('Check out', () => kfAct('modal', 'checkout'));
  if(n === 13) return set('Send', () => kfAct('modal', 'send'));
  if(n >= 14 && n <= 16) { btn.hidden = true; return; }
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
  if(s.pb || (KF.step === 11 && KF.pbOpen)) openBooks(s.pb || BOOK11);
  paintPage(); paintModal();
  /* Same moment, another view: the panel may reload, so put it back on the step's screen. */
  if(!s.pb && !(KF.step === 11 && KF.pbOpen)) enter(KF.step, true);
};
const _render = render;
render = function(){ const r = _render.apply(this, arguments); publish(); paintPage(); paintModal(); return r; };


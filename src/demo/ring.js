/* ── The ring ──────────────────────────────────────────────────────── */
const RING_CSS = '.kf-ring{z-index:3;animation:kfRing 1.4s ease-in-out infinite!important}.kf-ring-rel{position:relative}@keyframes kfRing{0%,100%{box-shadow:0 0 0 3px #FDFF86,0 0 0 4px #1A1A1A}50%{box-shadow:0 0 0 7px #FDFF86,0 0 0 8px #1A1A1A}}';
function ringCss(d){ if(d && d.head && !d.getElementById('kfRingCss')){ const s = d.createElement('style'); s.id = 'kfRingCss'; s.textContent = RING_CSS; d.head.appendChild(s); } }
const docOf = id => { try{ return $(id).contentDocument; }catch(e){ return null; } };
/* Sub-steps of the Pricebooks page's own flows (from the Pricebooks prototype). */
let kfSub = -1;
const PBF = {
  C:[s => s.drawer && s.srcs.includes('files'), s => s.drawer && s.files > 0, s => s.matching, s => s.nb && s.tab === 'decide', s => s.decAll, s => s.decDone, s => s.pub],
  B:[s => s.drawer && s.srcs.includes('scan'), s => s.drawer && s.mkt && s.job, s => s.nb, s => s.tab === 'decide', s => s.decAll, s => s.decDone, s => s.pub],
  H:[s => s.upd || s.nb || s.drawer, s => s.tab === 'decide', s => s.decAll, s => s.decDone, s => s.pub]};
const HX = {
  create:() => '#nbGo', cta:() => '#tbCta',
  decide:(d, s) => {
    if(s.decAll) return '#tbCta';
    /* A budget row: type the amount first, then set it. */
    const r = d.querySelector('.rx-body .dc-r:not(.is-done)'), amt = r && r.querySelector('.dc-amt input');
    if(amt && !amt.value) return '#' + amt.id;
    if(d.querySelector('.rx-body .dc-r:not(.is-done) :is(.dc-a,.dc-opts) button')) return '.rx-body .dc-r:not(.is-done) :is(.dc-a,.dc-opts) button';
    if(r) return '.rx-body .dc-r:not(.is-done)';
    return '.rx-row:not(.is-done):not(.is-info) .rx-go'; },
  match:d => { if(d.querySelector('.rv-all')) return '.rv-all';
    const row = d.querySelector('.rv-r:not(.is-done)'); if(!row) return '#tbCta';
    const sel = row.querySelector('.rv-sel');
    /* Pick the task first, then confirm it. */
    if(sel && !sel.value) return '#' + row.id + ' .rv-sel';
    return row.querySelector('.rv-acts .is-ink') ? '#' + row.id + ' .rv-acts .is-ink' : '#' + row.id; },
  files:d => d.querySelector('#nbFiles .file') ? '#nbGo' : '#nbDemoFiles',
  fields:d => { if(!d.getElementById('nmName').value.trim()) return '#nmName';
    return d.getElementById('nbJob').value ? HX.files(d) : '#nbJob'; }
};
const PBH = {
  C:[d => /^Cost book ·/.test((d.getElementById('tbT') || {}).textContent || '') ? '#tbCta' : 'button.book[onclick*="kai-base"]', d => HX.fields(d), HX.create, HX.decide, HX.decide, HX.cta, HX.cta],
  B:[() => '[data-go=scope]', HX.create, HX.create, HX.decide, HX.decide, HX.cta, HX.cta],
  H:[(d, s) => s.scxDlg ? '#scxDlg .pb-empty-go' : '#scx .pb-empty-go', (d, s) => s.drawer ? '#nbGo' : HX.decide(d, s), HX.decide, HX.cta, HX.cta]};
function pbState(){ try{ const w = $('pg-pricebooks').contentWindow; return w && w.kaiSnap ? w.kaiSnap() : null; }catch(e){ return null; } }
/* Is this step's action finished? */
function stepDone(){
  const n = KF.step, onBook = n === N.setup || n === N.savebook;
  if(onBook){
    if(n === N.savebook && !KF.pbOpen) return false;
    const st = pbState(), F = PBF[n === N.setup ? 'C' : 'H']; if(!st) return false;
    F.forEach((f, i) => { if(i > kfSub && f(st)) kfSub = i; });
    if(n === N.savebook && kfSub >= F.length - 1 && !KF.savedBook){ KF.savedBook = true; saveKF(); }
    return kfSub >= F.length - 1;
  }
  if(n === N.capture){ if(!KF.book) return false; const w = panel(); try{ return w && w.eval('CRAWL.synced.size') >= 7; }catch(e){ return false; } }
  /* Review & edit: the scope review now happens in step 2's suggestions; here the manager edits freely. */
  if(n === N.review) return true;
  /* Shop is Quinn's file: shown as a step, nothing to do here. */
  if(n === N.shop) return true;
  if(n === N.bidsend) return KF.bid !== 'none';
  if(n === N.bid) return KF.bid !== 'sent';
  if(n === N.award) return KF.bid === 'awarded';
  if(n === N.approve) return KF.approved;
  if(n === N.checkout) return SUPPLIERS.every(s => KF.checkout[s.k]);
  if(n === N.send) return SENDS.every(s => KF.sent[s.n]);
  if(n === N.accept) return KF.accepted;
  if(n === N.cshop) return KF.cshop;
  if(n === N.overage) return KF.overage === 'approved' || KF.overage === 'declined';
  return false;
}
/* What to click next, as [document, selector]. */
function nextTarget(){
  const n = KF.step, r = state.role, s = step();
  const P = document, pd = (() => { const w = panel(); return w ? w.document : null; })();
  const menuOpen = $('tbSet').classList.contains('open');
  if(stepDone()){
    if(n >= STEPS.length) return null;
    return menuOpen ? [P, `.tb-preset[data-step="${n + 1}"]`] : [P, '#tbSet .tb-set-btn'];
  }
  /* Someone else's move: point at the person who acts. */
  const acting = n === N.overage ? (KF.overage === 'requested' ? 'manager' : 'contractor') : s.role;
  if(r !== acting && !(acting === 'manager' && r === 'admin' && n !== N.savebook)){
    return $('tbRole').classList.contains('open') ? [P, `#roleMenu .tb-role-opt:nth-child(${['admin','manager','contractor'].indexOf(acting) + 1})`] : [P, '#tbRole .tb-role-btn'];
  }
  if(KF.modal) return [P, '#kfModal ' + ({checkout:'.kf-sup:not(.is-done) .kf-primary'}[KF.modal] || '.kf-primary')];
  if(n === N.setup || (n === N.savebook && KF.pbOpen)){
    const d = docOf('pg-pricebooks'), st = pbState(); if(!d || !st) return null;
    const H = PBH[n === N.setup ? 'C' : 'H'][kfSub + 1]; if(!H) return null;
    try{ return [d, H(d, st)]; }catch(e){ return null; }
  }
  if(n === N.bid && !KF.bidFile) return [P, '#kfPage .kf-up .kf-b'];
  if(n === N.bid || (n >= N.accept && n <= N.overage)) return [P, '#kfPage .kf-primary'];
  if(!pd) return null;
  if(n === N.capture){ return [pd, '.grp-new-row.has-ai > :last-child']; }
  if(n === N.bidsend || n === N.award) return [pd, '.kf-bid .kf-btn-primary'];
  /* Approve the scope the index's way: Approve on the JOB row (every task), then the toolbar's Approve scope. */
  if(n === N.approve && !KF.approved && !(window.__KAI_DECISION || {}).ready) return [pd, '.sb-hdr.is-selscope .ap-ctrl.is-approve, .ap-confirm .is-approve, [class*="ap-"][class*="confirm"] button'];
  if(n === N.approve || n === N.checkout || n === N.send) return [P, '#appApproveBtn'];
  return null;
}
let ringEl = null;
function ringTick(){
  let el = null;
  try{
    const t = nextTarget();
    if(t && t[0] && t[1]){ ringCss(t[0]); el = t[0].querySelector(t[1]); }
    if(el && (el.closest('[hidden]') || (el.offsetParent === null && getComputedStyle(el).position !== 'fixed'))) el = null;
  }catch(e){ el = null; }
  if(el !== ringEl){
    if(ringEl){ ringEl.classList.remove('kf-ring', 'kf-ring-rel'); }
    if(el){ el.classList.add('kf-ring'); try{ if(el.ownerDocument.defaultView.getComputedStyle(el).position === 'static') el.classList.add('kf-ring-rel'); }catch(e){} }
    ringEl = el;
  } else if(el && !el.classList.contains('kf-ring')) el.classList.add('kf-ring');
}
setInterval(ringTick, 400);

/* ── Start ─────────────────────────────────────────────────────────── */
publish();
renderPresets(); renderRoleMenu();
if(!localStorage.getItem('kai_flow2')) applyStep(1);
else { enter(KF.step); }
})();


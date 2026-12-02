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
  decide:(d, s) => s.decAll ? '#tbCta'
    : d.querySelector('.rx-body .dc-r:not(.is-done) :is(.dc-a,.dc-opts) button') ? '.rx-body .dc-r:not(.is-done) :is(.dc-a,.dc-opts) button'
    : d.querySelector('.rx-body .dc-r:not(.is-done)') ? '.rx-body .dc-r:not(.is-done)' : '.rx-row:not(.is-done):not(.is-info) .rx-go',
  match:d => { if(d.querySelector('.rv-all')) return '.rv-all';
    const row = d.querySelector('.rv-r:not(.is-done)'); if(!row) return '#tbCta';
    const sel = row.querySelector('.rv-sel');
    /* Pick the task first, then confirm it. */
    if(sel && !sel.value) return '#' + row.id + ' .rv-sel';
    return row.querySelector('.rv-acts .is-ink') ? '#' + row.id + ' .rv-acts .is-ink' : '#' + row.id; },
  files:d => d.querySelector('#nbFiles .file') ? '#nbGo' : '#nbDemoFiles',
  fields:d => { const v = d.getElementById('nbMkt').value; if(!v) return '#nbMkt';
    if(v === '__new__'){ if(!d.getElementById('nmName').value.trim()) return '#nmName'; if(!d.getElementById('nmSt').value) return '#nmSt'; }
    return d.getElementById('nbJob').value ? HX.files(d) : '#nbJob'; }
};
const PBH = {
  C:[d => /^Cost book ·/.test((d.getElementById('tbT') || {}).textContent || '') ? '#tbCta' : 'button.book[onclick*="kai-base"]', d => HX.fields(d), HX.create, HX.decide, HX.decide, HX.cta, HX.cta],
  B:[() => '[data-go=scope]', HX.create, HX.create, HX.decide, HX.decide, HX.cta, HX.cta],
  H:[(d, s) => s.scxDlg ? '#scxDlg .pb-empty-go' : '#scx .pb-empty-go', (d, s) => s.drawer ? '#nbGo' : HX.decide(d, s), HX.decide, HX.cta, HX.cta]};
function pbState(){ try{ const w = $('pg-pricebooks').contentWindow; return w && w.kaiSnap ? w.kaiSnap() : null; }catch(e){ return null; } }
/* Is this step's action finished? */
function stepDone(){
  const n = KF.step;
  if(n === 1 || n === 11){
    if(n === 11 && !KF.pbOpen) return false;
    const st = pbState(), F = PBF[n === 1 ? 'C' : 'H']; if(!st) return false;
    F.forEach((f, i) => { if(i > kfSub && f(st)) kfSub = i; });
    if(n === 11 && kfSub >= F.length - 1 && !KF.savedBook){ KF.savedBook = true; saveKF(); }
    return kfSub >= F.length - 1;
  }
  if(n === 2){ const w = panel(); try{ return w && w.eval('CRAWL.synced.size') >= 7; }catch(e){ return false; } }
  if(n === 3) return ['jt','nm','rm','qt'].every(k => KF.review[k]);
  if(n === 4) return !!KF.book;
  /* (Step 4 applies the cost book from its card on the Scope tab.) */
  if(n === 5){ const c = KF.cost['KIT-F362']; return c.src === 'Bid' && !!c.gc; }
  if(n === 6) return KF.shopped;
  if(n === 7) return KF.bid !== 'none';
  if(n === 8) return KF.bid !== 'sent';
  if(n === 9) return KF.bid === 'awarded';
  if(n === 10) return KF.approved;
  if(n === 12) return SUPPLIERS.every(s => KF.checkout[s.k]);
  if(n === 13) return SENDS.every(s => KF.sent[s.n]);
  if(n === 14) return KF.accepted;
  if(n === 15) return KF.cshop;
  if(n === 16) return KF.overage === 'approved' || KF.overage === 'declined';
  return false;
}
/* What to click next, as [document, selector]. */
function nextTarget(){
  const n = KF.step, r = state.role, s = step();
  const P = document, pd = (() => { const w = panel(); return w ? w.document : null; })();
  const menuOpen = $('tbSet').classList.contains('open');
  if(stepDone()){
    if(n >= 18) return null;
    return menuOpen ? [P, `.tb-preset[data-step="${n + 1}"]`] : [P, '#tbSet .tb-set-btn'];
  }
  /* Someone else's move: point at the person who acts. */
  const acting = n === 16 ? (KF.overage === 'requested' ? 'manager' : 'contractor') : s.role;
  if(r !== acting && !(acting === 'manager' && r === 'admin' && n !== 11)){
    return $('tbRole').classList.contains('open') ? [P, `#roleMenu .tb-role-opt:nth-child(${['admin','manager','contractor'].indexOf(acting) + 1})`] : [P, '#tbRole .tb-role-btn'];
  }
  if(KF.modal) return [P, '#kfModal ' + ({book: KF._pick ? '.kf-primary' : '.kf-pick', checkout:'.kf-sup:not(.is-done) .kf-primary'}[KF.modal] || '.kf-primary')];
  if(n === 1 || (n === 11 && KF.pbOpen)){
    const d = docOf('pg-pricebooks'), st = pbState(); if(!d || !st) return null;
    const H = PBH[n === 1 ? 'C' : 'H'][kfSub + 1]; if(!H) return null;
    try{ return [d, H(d, st)]; }catch(e){ return null; }
  }
  if(n === 8 || (n >= 14 && n <= 16)) return [P, '#kfPage .kf-primary'];
  if(!pd) return null;
  if(n === 2){ return [pd, '.grp-new-row.has-ai > :last-child']; }
  if(n === 3) return [pd, '.kf-review .kf-row:not(.is-done) .kf-btn-primary'];
  if(n === 4) return [pd, '.kf-book .kf-btn-primary'];
  if(n === 5){ const c = KF.cost['KIT-F362']; return [pd, c.src !== 'Bid' ? '#kfSrc' : '#kfGc']; }
  if(n === 6) return [pd, '.kf-shop .kf-btn-primary'];
  if(n === 7 || n === 9) return [pd, '.kf-bid .kf-btn-primary'];
  if(n === 10 || n === 12 || n === 13) return [P, '#appApproveBtn'];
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
if(!localStorage.getItem('kai_flow')) applyStep(1);
else { enter(KF.step); }
})();


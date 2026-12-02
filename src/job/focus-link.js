/* ── Focus + link ────────────────────────────────────────────────────
   Focus is one group the whole surface lines up on: the rail, the Scope
   tab, Media and Models each scroll it to the top, and a tab opened later
   lands on it too. Opening a group through its name focuses it as well. */
let FOCUS_GRP = null;
function _fgrpMark(){
  document.querySelectorAll('[data-fgrp]').forEach(el =>
    el.classList.toggle('is-fgrp', FOCUS_GRP !== null && el.dataset.fgrp === FOCUS_GRP));
}
function _scroller(el, stop){
  for(let p = el.parentElement; p && p !== stop.parentElement; p = p.parentElement){
    const oy = getComputedStyle(p).overflowY;
    if((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}
function _scrollTo(el, box, smooth){
  const sc = _scroller(el, box); if(!sc) return;
  const top = sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8;
  sc.scrollTo({top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto'});
}
function _fgrpScroll(smooth, panesOnly){
  if(FOCUS_GRP === null) return;
  const sel = '[data-fgrp="' + CSS.escape(FOCUS_GRP) + '"]';
  if(!panesOnly){
    const box = document.getElementById('sbScroll');
    const el = box && box.querySelector(sel);
    if(el) _scrollTo(el.closest('.grp') || el, box, smooth);
  }
  ['workBody', 'workBodyB'].forEach(id => {
    const box = document.getElementById(id);
    if(!box || box.hidden) return;
    const el = box.querySelector(sel);
    if(el) _scrollTo(el.closest('.pgd-details-sec, .pm-sec') || el, box, smooth);
  });
}
function kaiFocusGroup(key){
  FOCUS_GRP = String(key);
  /* Make sure it is open in the rail. Others stay as they are. */
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps && collapsedGrps.has(key)){
    collapsedGrps.delete(key);
    const g = document.querySelector('.grp[data-grp="' + CSS.escape(key) + '"]');
    if(g) g.classList.remove('collapsed');
  }
  /* A view filtered to one group or task can't show the others in place,
     so focusing goes back to the whole scope and scrolls there. */
  if(((typeof selGroupKey !== 'undefined' && selGroupKey) || (typeof selId !== 'undefined' && selId))
     && typeof selectScope === 'function') selectScope();
  _fgrpMark();
  setTimeout(() => _fgrpScroll(true), 40);
}
/* The name is the link: it opens only that group, and that group becomes
   the focus too. */
(function(){
  const _sel = selectGroup;
  selectGroup = function(key){ FOCUS_GRP = String(key); const r = _sel.apply(this, arguments); _fgrpMark(); return r; };
})();
/* A tab opened after focusing lands on the focused group. */
(function(){
  if(typeof _applyWorkMode !== 'function') return;
  const _apply = _applyWorkMode;
  _applyWorkMode = function(){ const r = _apply.apply(this, arguments);
    setTimeout(() => { _fgrpMark(); _fgrpScroll(false, true); }, 60); return r; };
})();
/* Every render redraws the bars, so the marker is put back after each one. */
let _fgrpQ = 0;
new MutationObserver(() => { if(_fgrpQ) return; _fgrpQ = requestAnimationFrame(() => { _fgrpQ = 0; _fgrpMark(); }); })
  .observe(document.body, {childList: true, subtree: true});

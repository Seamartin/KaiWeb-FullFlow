/* ════════════ RENDER ALL ════════════ */
function renderAll(){
  if(typeof _kaiKitchenLines === 'function') _kaiKitchenLines();
  if(typeof _reelPinWatch === 'function') requestAnimationFrame(_reelPinWatch);
  /* Every take action already ends in renderAll, so hooking the video
     panel's repaint here catches record, stop, switch, delete and run in
     one place rather than editing each of them and missing one later. */
  if(typeof v2gRepaintVideoPanel === 'function') setTimeout(v2gRepaintVideoPanel, 0);
  // Keeps the attention note in step with the data it reports on.
  if(typeof refreshAttnNote === 'function') setTimeout(refreshAttnNote, 0);
  // renderSidebar() calls renderStateBar() which rebuilds the state-bar
  // innerHTML — that includes #afMenu. So renderFilter() must run AFTER the
  // sidebar re-render, otherwise the freshly-populated menu content gets
  // wiped by the state-bar rebuild and the dropdown opens empty.
  renderSidebar();
  renderFilter();
  syncApproveBtn();
  renderWork();
  // Ping shell with aggregate task-completion state (used to gate the
  // top-bar Submit Closeout CTA). Idempotent — only actually posts when
  // the value changes.
  if(typeof _reportAllTasksComplete === 'function') _reportAllTasksComplete();
  /* The status menu is fixed-position, so it has to be placed against the
     pill it belongs to after every render — anything that rebuilds the rail
     otherwise leaves it parked where the old pill used to be. */
  if(typeof _tsPlace === 'function') _tsPlace();
  if(typeof _reelApplyWalk === 'function') _reelApplyWalk();
  if(typeof renderPhotoCol === 'function') renderPhotoCol();
}

/* ════════════ TOAST ════════════ */
let toastT;
/* An optional action, for the cases where the honest answer to "that went to
   the wrong place" is one click rather than a confirm dialog beforehand.
   Holds longer when there's a button — 2s is enough to read a sentence and
   not enough to decide to undo something. */
function toast(msg, act){
  const el=document.getElementById('toast');
  if(!el) return;
  if(act && act.label){
    el.innerHTML = `<span class="toast-msg"></span><button type="button" class="toast-act" onclick="${act.onClick}">${act.label}</button>`;
    el.querySelector('.toast-msg').textContent = msg;
  } else {
    el.textContent = msg;
  }
  el.classList.add('show');
  clearTimeout(toastT);
  toastT=setTimeout(()=>el.classList.remove('show'), act && act.label ? 6000 : 2000);
}

/* ════════════ RESIZE / COLLAPSE ════════════
   One control, not two. The divider resizes as before, and dragging it past
   the left edge snaps the sidebar shut — but a collapsed rail has to leave
   something behind you can grab, or the gesture is one-way. So the handle
   itself becomes the affordance: collapsed, it widens into a tab with a
   chevron, and a click reopens. Same element, two gestures that both belong
   to it, and no second button competing with it.

   Reopening restores the width you had, not the default — someone who set
   50% gets 50% back. */
(function(){
  const handle  = document.getElementById('handle');
  const body    = document.querySelector('.body');
  const sidebar = document.querySelector('.sidebar');
  const DEFAULT = 38, MIN = 24, MAX = 60;
  /* A floor in pixels as well as in percent. 24% of a narrow window is a
     column too thin to read a task name in, and the panel is a list of
     names with prices on the other end — below this it stops being a
     list and becomes a stack of truncations. Whichever floor is higher
     at the current width is the one that holds. */
  const MIN_PX = 420;
  function minPct(){
    const w = (body.getBoundingClientRect().width || 1);
    return Math.min(MAX, Math.max(MIN, (MIN_PX / w) * 100));
  }
  const SNAP    = 15;    // drag below this % of the body and it closes
  const REOPEN  = 8;     // drag out past this % from collapsed and it opens

  let dragging = false, moved = 0, startX = 0, preDragPct = DEFAULT;
  let openPct = DEFAULT;          // width to come back to
  let collapsed = false;

  /* Survives the demo's step changes, which reload the panel — "collapsed
     until reopened" has to mean across steps, not just within one. The panel
     runs in a srcdoc iframe where storage can throw, so every access is
     guarded and falls back to in-memory. */
  const KEY = 'kai_sb_collapsed', KEY_W = 'kai_sb_pct';
  function save(){
    try{
      localStorage.setItem(KEY, collapsed ? '1' : '0');
      localStorage.setItem(KEY_W, String(openPct));
    }catch(e){}
  }
  function load(){
    try{
      const w = parseFloat(localStorage.getItem(KEY_W));
      if(!isNaN(w)) openPct = Math.min(MAX, Math.max(MIN, w));
      collapsed = localStorage.getItem(KEY) === '1';
    }catch(e){}
  }

  function apply(){
    document.body.classList.toggle('sb-collapsed', collapsed);
    sidebar.style.flexBasis = collapsed ? '0%' : openPct + '%';
    /* Collapsed, the tab carries Kai's own tip instead of the browser's.
       Docked it is a divider, where the native hint is still the right
       amount of help. */
    if(collapsed) handle.removeAttribute('title');
    else handle.setAttribute('title', 'Drag to resize \u00b7 drag left to hide');
    handle.setAttribute('aria-label', collapsed ? 'Show scope panel' : 'Resize scope panel');
    handle.setAttribute('aria-expanded', String(!collapsed));
  }
  function setPct(p){
    openPct = Math.min(MAX, Math.max(minPct(), p));
    sidebar.style.flexBasis = openPct + '%';
  }
  /* ── Peeking ────────────────────────────────────────────────────
     Collapsed, the panel answers to the left edge the way the nav rail
     answers to the Kai mark: put the pointer there and it comes back,
     take it away and it goes. Driven from the pointer rather than from
     :hover because the dock tab sits on that same edge, on top of the
     panel — hovering it has to peek as well as offer the click, and a
     sibling selector cannot see backwards to the panel. */
  const PEEK_EDGE = 22;
  /* Two thirds of a second on the edge before it opens, and a beat
     before it closes again. Long enough that crossing the edge on the
     way somewhere else does not open it, short enough that asking for
     it does not feel like waiting — the jumpiness it was first set
     against turned out to be a stray hover rule, not the timing. The
     grace on the way out means a wobble at the boundary is not an
     answer. */
  const PEEK_DWELL = 650;
  const PEEK_GRACE = 220;
  let peekT = null, peekCloseT = null;
  function _peekTitle(on){
    /* Two words on the tab itself, the sentence left to the label a
       screen reader gets. The native title is gone — it arrived late,
       in the system's grey, and said more than the moment needed. */
    const tip = on ? 'Keep open' : 'Show panel';
    const lbl = on ? 'Keep the scope panel open' : 'Show scope panel';
    const el = document.getElementById('sbTip');
    if(el) el.textContent = tip;
    handle.removeAttribute('title');
    handle.setAttribute('aria-label', lbl);
  }
  function _peekOff(){
    if(peekT){ clearTimeout(peekT); peekT = null; }
    if(peekCloseT){ clearTimeout(peekCloseT); peekCloseT = null; }
    if(document.body.classList.contains('sb-peeking')){
      document.body.classList.remove('sb-peeking');
      _peekTitle(false);
    }
  }
  /* Left the panel — but give the pointer a moment to come back before
     the page moves under it. */
  function _peekLeaving(){
    if(peekT){ clearTimeout(peekT); peekT = null; }
    if(peekCloseT) return;
    if(!document.body.classList.contains('sb-peeking')) return;
    peekCloseT = setTimeout(() => { peekCloseT = null; _peekOff(); }, PEEK_GRACE);
  }
  function _peekTick(e){
    const b = document.body;
    if(!collapsed){ _peekOff(); return; }
    const r = body.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    /* Collapsing leaves the pointer exactly where the edge is, so the
       panel would spring straight back. Deaf until it has moved off. */
    if(b.classList.contains('sb-nopeek')){
      if(x > PEEK_EDGE + 8) b.classList.remove('sb-nopeek');
      return;
    }
    if(y < 0 || y > r.height || x < 0){ _peekLeaving(); return; }
    const open = b.classList.contains('sb-peeking');
    const sw = sidebar.getBoundingClientRect().width || 420;
    /* The tab sits just PAST the panel's right edge, so reaching for it
       crossed the boundary and the panel shut under the pointer on its
       way there — the one thing on screen you cannot catch. Whatever the
       tab occupies counts as inside. */
    let bound = sw;
    const grip = handle.querySelector('.grip');
    if(grip){
      const g = grip.getBoundingClientRect();
      if(g.width) bound = Math.max(bound, (g.right - r.left) + 10);
    }
    const want = x <= (open ? bound : PEEK_EDGE);
    if(!want){ _peekLeaving(); return; }
    if(peekCloseT){ clearTimeout(peekCloseT); peekCloseT = null; }
    if(open || peekT) return;
    peekT = setTimeout(() => {
      peekT = null;
      if(!collapsed || document.body.classList.contains('sb-nopeek')) return;
      /* The width it comes back at is the width it was docked at. */
      document.body.style.setProperty('--sb-peek-pct', openPct + '%');
      document.body.classList.add('sb-peeking');
      _peekTitle(true);
    }, PEEK_DWELL);
  }
  document.addEventListener('mousemove', _peekTick, true);
  /* The edge is a control as well as a hot zone: clicking it docks the
     panel without waiting out the dwell or finding the tab. */
  const peekStrip = document.querySelector('.sb-peek');
  if(peekStrip){
    peekStrip.setAttribute('role', 'button');
    peekStrip.setAttribute('tabindex', '-1');
    peekStrip.setAttribute('aria-label', 'Show scope panel');
    peekStrip.removeAttribute('aria-hidden');
    peekStrip.addEventListener('click', (ev) => {
      if(!collapsed) return;
      ev.preventDefault(); ev.stopPropagation();
      _peekOff();
      expand();
    });
  }
  function collapse(){ if(collapsed) return; collapsed = true; apply(); save();
    document.body.classList.add('sb-nopeek');
    _peekOff(); }
  function expand(){ if(!collapsed) return; collapsed = false; apply(); save();
    _peekOff(); }
  // Exposed so anything else that needs the rail back can ask for it.
  window.kaiExpandSidebar = expand;
  window.kaiCollapseSidebar = collapse;

  function onMove(e){
    if(!dragging) return;
    const r = body.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    moved = Math.max(moved, Math.abs(cx - startX));
    const pct = ((cx - r.left) / r.width) * 100;
    if(collapsed){
      // Dragging out of the collapsed state: only reopen once the pointer has
      // travelled far enough that it reads as a pull rather than a stray move.
      // Only the collapsed flag is cleared here — apply() would set the width
      // to the remembered value and setPct would then clamp it to MIN, so the
      // panel flashed two wrong widths before catching up with the pointer.
      // Clearing the flag and falling through lets the same width handling
      // below take it from the first frame.
      if(pct <= REOPEN) return;
      collapsed = false;
      document.body.classList.remove('sb-collapsed');
      handle.setAttribute('aria-expanded', 'true');
    }
    if(pct < minPct()){
      /* Below the narrowest dockable width the panel still tracks the
         pointer all the way to zero, so closing is one continuous movement.
         Two thresholds, not one: under MIN it keeps moving but the width
         isn't remembered, and under SNAP the divider goes solid to say it
         will close on release. Clamping at MIN instead left a dead band
         between the two where the panel stalled and then jumped. */
      handle.classList.toggle('will-close', pct < SNAP);
      sidebar.style.flexBasis = Math.max(0, pct) + '%';
      return;
    }
    handle.classList.remove('will-close');
    setPct(pct);
  }
  function stop(){
    if(!dragging) return;
    dragging = false;
    handle.classList.remove('dragging');
    document.body.classList.remove('col-resizing');
    if(handle.classList.contains('will-close')){
      handle.classList.remove('will-close');
      // Release usually lands a few percent shy of the edge, so the last
      // stretch is eased rather than snapped.
      document.body.classList.add('sb-closing');
      setTimeout(() => document.body.classList.remove('sb-closing'), 220);
      // The drag swept through narrower widths on its way to the edge and
      // each step overwrote openPct. A gesture that ends in a collapse
      // shouldn't also resize, so the width from before the drag is what
      // comes back.
      openPct = preDragPct;
      collapse();
      return;
    }
    /* A press with no travel is a tap, and a tap is the toggle: shut it
       when it is open, open it when it is shut. Dragging still resizes —
       the two never collide, because a drag always travels. */
    if(moved < 4){ collapsed ? expand() : collapse(); return; }
    // Let go between the snap line and the minimum and it settles back to the
    // narrowest width it can dock at, rather than staying somewhere it isn't
    // allowed to rest.
    if(parseFloat(sidebar.style.flexBasis) < minPct()){
      document.body.classList.add('sb-closing');
      setTimeout(() => document.body.classList.remove('sb-closing'), 220);
      sidebar.style.flexBasis = openPct + '%';
    }
    save();
  }
  function start(e){
    dragging = true; moved = 0;
    preDragPct = openPct;
    startX = e.touches ? e.touches[0].clientX : e.clientX;
    handle.classList.add('dragging');
    document.body.classList.add('col-resizing');
    e.preventDefault();
  }
  handle.addEventListener('mousedown', start);
  handle.addEventListener('touchstart', start, {passive:false});
  /* ── The photo panel's divider ──────────────────────────────────────
     Narrower than the task rail's and sized in pixels rather than a
     percentage, because what it holds is a grid of fixed-ish tiles: the
     width the reader picks decides how many fit across, and auto-fill
     does the rest. Tap toggles, drag resizes — the same gesture pair. */
  /* ── The pane divider ────────────────────────────────────────────
     Defaults to half the space the two panes actually have, not half the
     window — the rails are outside this row, so the split is of what is
     left after them. Double-click returns to the middle. */
  (function(){
    const dv = document.getElementById('wsplitDiv');
    const row = document.getElementById('workSplit');
    if(!dv || !row) return;
    const MINP = 260;
    let dragging = false, sx = 0, sw = 0, moved = 0;
    function reset(){ document.documentElement.style.setProperty('--wsplit-a', '50%'); }
    reset();
    function start(e){
      dragging = true; moved = 0;
      sx = e.touches ? e.touches[0].clientX : e.clientX;
      sw = document.getElementById('workBody').getBoundingClientRect().width;
      dv.classList.add('dragging');
      document.body.classList.add('wsplit-resizing');
      e.preventDefault();
    }
    function move(e){
      if(!dragging) return;
      const x = e.touches ? e.touches[0].clientX : e.clientX;
      moved = Math.max(moved, Math.abs(x - sx));
      const total = row.getBoundingClientRect().width - dv.getBoundingClientRect().width;
      const w = Math.min(total - MINP, Math.max(MINP, sw + (x - sx)));
      document.documentElement.style.setProperty('--wsplit-a', (w / total * 100) + '%');
      e.preventDefault();
    }
    function stop(){
      if(!dragging) return;
      dragging = false;
      dv.classList.remove('dragging');
      document.body.classList.remove('wsplit-resizing');
      if(moved < 4 && splitMode) splitToggle(splitMode);
    }
    dv.addEventListener('mousedown', start);
    dv.addEventListener('touchstart', start, {passive:false});
    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move, {passive:false});
    window.addEventListener('mouseup', stop);
    window.addEventListener('touchend', stop);
    dv.addEventListener('dblclick', reset);
  })();
  (function(){
    const ph = document.getElementById('phHandle');
    if(!ph) return;
    /* 180 fits one small tile and its padding; 300 fits one large tile at
       its declared 260 without squeezing it. Half the window is the
       ceiling in both sizes. */
    const MIN_SM = 180, MIN_BIG = 300;
    const minW = () => document.body.classList.contains('ph-big') ? MIN_BIG : MIN_SM;
    const maxW = () => Math.max(MIN_BIG, Math.round(window.innerWidth * 0.5));
    let w = 340, dragging = false, sx = 0, sw = 0, moved = 0;
    const TILE = 150, GAP = 6;
    /* Width of everything that isn't grid track: the column's border, the
       list's padding and whatever the scrollbar is taking. Measured
       rather than assumed, since the scrollbar differs by platform. */
    function chromeW(){
      const col = document.getElementById('photoCol');
      const g = col && col.querySelector('.art-rail-list');
      if(!col || !g || !g.clientWidth) return 27;
      const gs = getComputedStyle(g);
      const pad = (parseFloat(gs.paddingLeft) || 0) + (parseFloat(gs.paddingRight) || 0);
      return Math.round(col.getBoundingClientRect().width - g.clientWidth + pad);
    }
    function snap(px){
      if(document.body.classList.contains('ph-big')) return px;
      const c = chromeW();
      let n = Math.max(1, Math.round((px - c + GAP) / (TILE + GAP)));
      /* Whole columns all the way to the ceiling: if the rounded count
         would overshoot the half-window cap, take one fewer rather than
         leaving a column's worth of empty track. */
      while(n > 1 && c + n * TILE + (n - 1) * GAP > maxW()) n--;
      return c + n * TILE + (n - 1) * GAP;
    }
    const apply = (settle) => {
      w = Math.min(maxW(), Math.max(minW(), w));
      if(settle) w = Math.min(maxW(), Math.max(minW(), snap(w)));
      const r = document.documentElement.style;
      r.setProperty('--phw', w + 'px');
      r.setProperty('--phmin', minW() + 'px');
    };
    /* Switching to large thumbnails from a narrow column has to widen it,
       or the new floor would only take effect on the next drag. */
    window.__phClamp = () => apply(true);
    window.addEventListener('resize', () => apply(true));
    apply(true);
    function pstart(e){
      if(document.body.classList.contains('ph-collapsed')) { moved = 0; dragging = true;
        sx = e.touches ? e.touches[0].clientX : e.clientX; e.preventDefault(); return; }
      dragging = true; moved = 0;
      sx = e.touches ? e.touches[0].clientX : e.clientX;
      sw = w;
      ph.classList.add('dragging');
      document.body.classList.add('ph-resizing');
      e.preventDefault();
    }
    function pmove(e){
      if(!dragging) return;
      const x = e.touches ? e.touches[0].clientX : e.clientX;
      moved = Math.max(moved, Math.abs(x - sx));
      if(document.body.classList.contains('ph-collapsed')) return;
      w = sw - (x - sx);
      apply();
      e.preventDefault();
    }
    function pstop(){
      if(!dragging) return;
      dragging = false;
      ph.classList.remove('dragging');
      document.body.classList.remove('ph-resizing');
      apply(true);
      if(moved < 4 && typeof artRailToggle === 'function') artRailToggle();
    }
    ph.addEventListener('mousedown', pstart);
    ph.addEventListener('touchstart', pstart, {passive:false});
    window.addEventListener('mousemove', pmove);
    window.addEventListener('touchmove', pmove, {passive:false});
    window.addEventListener('mouseup', pstop);
    window.addEventListener('touchend', pstop);
  })();
  window.addEventListener('mousemove', onMove);
  window.addEventListener('touchmove', onMove, {passive:false});
  window.addEventListener('mouseup', stop);
  window.addEventListener('touchend', stop);
  handle.addEventListener('keydown', e => {
    if(e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    collapsed ? expand() : collapse();
  });
  // Double-click resets to the default width, and opens first if it's shut.
  handle.addEventListener('dblclick', () => {
    collapsed = false; openPct = DEFAULT; apply(); save();
  });
  // Keyboard: the handle is focusable, so it needs a non-pointer way in.
  handle.setAttribute('tabindex','0');
  handle.setAttribute('role','separator');
  handle.addEventListener('keydown', e => {
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); collapsed ? expand() : collapse(); }
    else if(e.key === 'ArrowRight'){ e.preventDefault(); collapsed ? expand() : setPct(openPct + 2); save(); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault();
      if(!collapsed && openPct <= MIN) collapse(); else if(!collapsed){ setPct(openPct - 2); save(); } }
  });

  load();
  apply();
})();


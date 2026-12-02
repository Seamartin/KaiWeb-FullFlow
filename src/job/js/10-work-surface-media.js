/* ════════════ WORK SURFACE ════════════ */
const _urlTab = new URLSearchParams(window.__KAI_QS || window.location.search).get('tab');
/* Opens on Overview. The editor is where the work is done, but it is not
   where a job is picked up: the first question on opening a property is
   what it is and where it has got to, and that is this tab. */
let workMode = ['gallery','floorplan','shop','store','artifact','progress','pano','overview'].includes(_urlTab)
  ? _urlTab : 'overview';   // 'overview' | 'shop' | 'artifact' | 'pano' | 'floorplan' | 'progress' | 'gallery'
// Tab ids intentionally kept as 'pano' / 'progress' (URL routing, body
// classes, and postMessage payloads all key off them). Only the display
// labels changed: Pano → "Progress" (compare-walks timeline is what the
// user cares about), Progress → "Activity" (task/group activity feed).
// Editor (shop) tab drops out in the terminal closeout-approved state —
// the project is complete, nothing left to edit. Everything else stays
// so the archived scope + activity + progress remain browsable.
/* Editor leads: it's the surface the panel exists for. The ids predate
   the labels — `pano` is the tab called Progress, and `progress` was the
   one called Activity, which is gone along with Gallery. Their render
   branches stay in place but are no longer reachable from the tab bar;
   photo tiles open the overlay directly rather than a gallery tab. */
const _WORK_MODES_ALL = [
  {id:'overview', label:'Overview'},
  /* Scope, not Editor. "Editor" named the tool; the tab is where the
     scope itself lives, and every other tab is named for what is in it.
     The id stays `shop` — it is the URL param and the dispatch key. */
  {id:'shop',     label:'Scope'},
  /* Media is the old Progress tab grown up: the timeline it already had,
     plus the photo manager that used to take over the screen. The id
     stays `pano` — it is the URL param and the dispatch key, and the
     ids in this list have never matched the labels. */
  {id:'pano',     label:'Media'},
  /* Models. The tab holds the captured model of the property — the plan,
     the 3D view, the rooms read off them — and "Floorplan" named only the
     flattest of the three. The id stays: it is the URL param and the
     dispatch key, and the ids here have never matched the labels. */
  /* Shop sits between the media and the models because that is the order
     the work runs in: you look at what is there, you look at the model of
     it, and you buy against both. Its id is `store` — `shop` has been the
     Scope tab's dispatch key since before this tab existed, and two tabs
     answering to one key would route both to the same renderer. */
  {id:'store',    label:'Shop'},
  {id:'floorplan',label:'Models'},
  /* Documents, not Record. The record of where the job stands moved to
     Overview; this tab is the filing cabinet — scopes, change orders,
     shared copies, purchase orders. */
  {id:'artifact', label:'Documents'},   // id stays: URL param and dispatch key
];
const _projModeParam = new URLSearchParams(window.__KAI_QS || window.location.search).get('projMode');
const WORK_MODES = _projModeParam === 'closeout-approved'
  ? _WORK_MODES_ALL.filter(m => m.id !== 'shop')
  : _WORK_MODES_ALL;
// If the URL asked for the shop tab but the mode strips it out, fall
// back to Artifact (the natural "read the finished doc" surface).
if(_projModeParam === 'closeout-approved' && workMode === 'shop') workMode = 'artifact';
/* ── Two panes ────────────────────────────────────────────────────────
   Editor, Measurements and Progress can be viewed one at a time or two
   side by side. Panes always render in tab order, so there is no swap
   control and no ordering state: workMode is the left pane, splitMode
   the right, and pairing normalises them before anything renders.

   Every tab pairs. Overview is the facts about the property, Record is
   what the job total has done and the documents that did it — both are
   things you want beside the work rather than instead of it. */
const SPLITTABLE = ['overview', 'shop', 'pano', 'store', 'floorplan', 'artifact'];
/* ── Media tab ────────────────────────────────────────────────────────
   Two readings of one set of media. Gallery groups by where a photo
   belongs — scope, group, task — and is where everything is managed:
   add, move, delete, select. Timeline groups by when it was taken and
   is read-only; it answers a different question and nothing is edited
   from it. */
let MEDIA_VIEW = 'gallery';      // 'gallery' | 'timeline'
let MEDIA_TYPE = 'all';          // 'all' | 'photos' | 'videos'
let MEDIA_BIG = false;           // thumbnail size, same two states as the
                                 // artifact photo column
/* Three steps, not two. 145px and 380px were the only widths on offer, so
   the control was "contact sheet" or "one photo per row" with nothing in
   between — and the in-between is where most browsing happens. */
let MEDIA_SIZE = 'sm';          // 'sm' | 'md' | 'lg'
function setMediaSize(sz){
  MEDIA_SIZE = (sz === 'lg' || sz === 'md') ? sz : 'sm';
  MEDIA_BIG = MEDIA_SIZE === 'lg';
  document.body.classList.toggle('media-md', MEDIA_SIZE === 'md');
  document.body.classList.toggle('media-big', MEDIA_SIZE === 'lg');
  /* The timeline sizes its cells off TASK_MEDIA_SIZE, not off a class, so
     one control has to set both or Size only worked in the gallery. It has
     two steps of its own; the middle one rounds down to the tighter grid. */
  if(typeof TASK_MEDIA_SIZE !== 'undefined') TASK_MEDIA_SIZE = MEDIA_BIG ? 'lg' : 'sm';
  _mediaApply();
}
/* The old two-state entry point, still called by the gallery's own toolbar. */
function setMediaBig(big){ setMediaSize(big ? 'lg' : 'sm'); }
/* A rectangle that grows with the step it stands for — the one icon whose
   meaning is its own size, so it needs no label beside it. */
function _mediaSizeIco(w, h){
  return `<svg viewBox="0 0 20 14" aria-hidden="true"><rect x="${(20 - w) / 2}" y="${
    (14 - h) / 2}" width="${w}" height="${h}"/></svg>`;
}
function setMediaView(v){
  MEDIA_VIEW = (v === 'timeline') ? 'timeline' : 'gallery';
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  if(typeof renderWork === 'function') renderWork();
}
/* ── Gallery: the second axis ──────────────────────────────────────────
   The gallery has always answered WHERE a photo belongs. These three give
   it WHEN as well, inside each cluster — so a group reads as a run of
   dated bands rather than one undifferentiated pile.

   MEDIA_ZOOM is the gallery's own grain. It deliberately does not share
   TLG_ZOOM: the two views band different things (the gallery bands a
   section's media, the timeline bands its rows), and binding them meant
   a grain chosen for a 3-column matrix decided how a 40-photo group read. */
let MEDIA_ZOOM    = 'month';     // 'day' | 'week' | 'month'
let MEDIA_CLUSTER = 'groups';    // 'groups' | 'tasks'
let MEDIA_MANAGE  = 'view';      // 'view' | 'edit'  — edit opens selection
function setMediaZoom(z){
  MEDIA_ZOOM = (z === 'day' || z === 'week') ? z : 'month';
  if(typeof PM_BAND_SHUT !== 'undefined') PM_BAND_SHUT = {};
  _mediaApply();
}
function setMediaCluster(c){
  MEDIA_CLUSTER = (c === 'tasks') ? 'tasks' : 'groups';
  /* The sections are about to be rebuilt under different keys, so a
     selection made against the old ones has nothing to point at. */
  if(typeof pmSel !== 'undefined') pmSel = new Set();
  if(typeof pmVidSel !== 'undefined') pmVidSel = new Set();
  _mediaApply();
}
/* Leaving Edit drops the selection with it. A selection you can no longer
   see is a selection you can still delete from the overlay — the mode has
   to take its state with it, not just its checkboxes. */
function setMediaManage(m){
  const next = (m === 'edit') ? 'edit' : 'view';
  if(MEDIA_MANAGE === next) return;
  MEDIA_MANAGE = next;
  /* Edit IS the select mode the gallery already had — the one that used to
     be a lone action in the caret. Driving the same flag rather than a
     parallel one keeps every rule written against body.media-select, and
     stops the tab offering the same switch twice under two names. */
  if(typeof MEDIA_SELECT !== 'undefined') MEDIA_SELECT = (next === 'edit');
  document.body.classList.toggle('media-select', next === 'edit');
  if(next === 'view'){
    if(typeof pmSel !== 'undefined') pmSel = new Set();
    if(typeof pmVidSel !== 'undefined') pmVidSel = new Set();
    if(typeof pmDeleteConfirm !== 'undefined') pmDeleteConfirm = false;
  }
  _mediaApply();
}
function pmEditing(){ return MEDIA_MANAGE === 'edit'; }
/* Keyed by section AND band, so shutting March in the kitchen doesn't shut
   March everywhere. Cleared when the grain changes, because the keys the
   old grain made name bands that no longer exist. */
let PM_BAND_SHUT = {};
function pmBandToggle(k){
  PM_BAND_SHUT[k] = !PM_BAND_SHUT[k];
  if(typeof renderPhotoManager === 'function') renderPhotoManager();
}
/* All three of these settings belong to the Media tab, so all three have
   to redraw whatever the tab is currently showing. They each reached for
   one surface — renderPhotoManager, or nothing but the header — so in the
   timeline the menu changed a flag and the view sat there unchanged. */
function _mediaApply(){
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  if(typeof renderWork === 'function') renderWork();
}
function setMediaType(t){
  MEDIA_TYPE = ['photos','videos'].includes(t) ? t : 'all';
  _mediaApply();
}
let splitMode = null;
let LAST_SPLIT = null;   // restored when returning from Overview / Artifact
function _modeIdx(id){ return WORK_MODES.findIndex(m => m.id === id); }
function isSplittable(id){ return SPLITTABLE.includes(id) && _modeIdx(id) >= 0; }
function inSplit(id){ return !!splitMode && (workMode === id || splitMode === id); }
/* Which pane a tab takes: the order it sits in the tab bar, and nothing
   else. The panes used to be ranked by how much each tab is worked in
   rather than glanced at, which put the Editor and the document on the
   inside and everything else outboard — so the same two tabs could land
   either way round depending on what they were opened with, and the row
   of panes stopped agreeing with the row of tabs above it. Overview is
   first in the bar so it is always the leftmost pane; the document is
   last in the bar so it is always the rightmost. Read off the tab list
   itself, so the two cannot drift apart again. */
const PANE_ORDER = _WORK_MODES_ALL.map(m => m.id);
function _paneIdx(id){
  const i = PANE_ORDER.indexOf(id);
  return i === -1 ? 90 + _modeIdx(id) : i;
}
/* Called before every render so the two can never land out of order
   however they were chosen. */
function _setPair(a, b){
  const pair = [a, b].filter(isSplittable);
  if(pair.length < 2 || pair[0] === pair[1]){
    workMode = pair[0] || a; splitMode = null; return;
  }
  pair.sort((x, y) => _paneIdx(x) - _paneIdx(y));
  workMode = pair[0]; splitMode = pair[1];
  LAST_SPLIT = [workMode, splitMode];
}
/* The glyph. Adds the tab beside what you are looking at; pressing an
   open pane's own glyph closes that pane and the other goes full width.
   A third tab replaces the right pane, never the left — the one you
   opened deliberately stays put. */
function splitToggle(id){
  if(!isSplittable(id)) return;
  if(splitMode){
    if(id === splitMode){ splitMode = null; }
    else if(id === workMode){ workMode = splitMode; splitMode = null; }
    else { _setPair(workMode, id); }
  } else {
    const base = isSplittable(workMode) ? workMode
      : (LAST_SPLIT && LAST_SPLIT[0]) || 'shop';
    _setPair(base, id);
  }
  _applyWorkMode();
}
function _applyWorkMode(){
  document.body.classList.toggle('shop-mode', workMode === 'shop' || splitMode === 'shop');
  document.body.classList.toggle('is-split', !!splitMode);
  const wb = document.getElementById('workBody');
  const wbb = document.getElementById('workBodyB');
  const dv = document.getElementById('wsplitDiv');
  if(wb) wb.innerHTML = '';
  if(wbb){ wbb.innerHTML = ''; wbb.hidden = !splitMode; }
  if(dv) dv.hidden = !splitMode;
  if(typeof closeFly === 'function' && typeof flyState !== 'undefined' && flyState) closeFly();
  document.body.classList.remove('art-lb-open');
  if(typeof _syncSidebarAuto === 'function') _syncSidebarAuto();
  renderWorkHdr();
  try { renderWork(); }
  catch(err){
    console.error('setWorkMode · renderWork failed', err);
    if(wb) wb.innerHTML = '<div class="shop-empty"><span class="shop-empty-title">'+workMode+'</span><span class="shop-empty-desc">Something went wrong rendering this view.</span></div>';
  }
  if(workMode === 'shop' || splitMode === 'shop') renderSidebar();
  if(typeof renderPhotoCol === 'function') renderPhotoCol();
  /* The copy overlay outlives any one pane, so it is cleared here too —
     leaving the Record tab must not leave the layer behind. */
  if(typeof _syncCopyOverlay === 'function') _syncCopyOverlay();
}
function setWorkMode(m){
  // Clicking the Artifact tab always lands on the two-section index —
  // even if the user was drilled into a doc view for a specific copy
  // or historical version. Reset the drill-in state before rendering.
  if(m === 'artifact'){
    openCopyId = null;
    openHistoricalId = null;
  }
  workMode = m;
  splitMode = null;
  _applyWorkMode();
}
/* The tab bar's own label handler. Pressing a label is always "show me
   this one" — except on the way back from Overview or Artifact, where a
   remembered pair that includes this tab comes back with it, the way
   returning to a view restores it everywhere else in the app. */
function pickWorkMode(m){
  const returning = !splitMode && !isSplittable(workMode)
    && LAST_SPLIT && LAST_SPLIT.includes(m);
  if(returning){ _setPair(LAST_SPLIT[0], LAST_SPLIT[1]); }
  else { workMode = m; splitMode = null; }
  if(m === 'artifact'){ openCopyId = null; openHistoricalId = null; openPoId = null; }
  _applyWorkMode();
}

/* ── Scope copies model ─────────────────────────────────────────────────
   Replaces the old audience-preset system. A "copy" is a frozen snapshot
   of a scope version plus a view/filter recipe. Copies are not editable —
   only filterable (dollar visibility, contractor slice, renter-only). Each
   copy carries its own shareable link. Not persisted; resets on reload,
   matching the rest of the prototype. */
// Nothing to share yet pre-approval (projMode=review) — copies get made
// from a stable, reviewed scope, not a submission still awaiting its
// first pass. Sample copies only seed once the scope is past that stage.
let SCOPE_COPIES = PROJ_MODE === 'review' ? [] : [
  {id:'sc_ap1', name:'Apex Carpentry',
   description:'For Apex to price cabinet + counter scope only.',
   basedOnVersionId:'v3', createdAt:'2026-07-14', shareToken:'sc_ap1_ax9k2',
   expiresAt:'2026-08-14',
   filters:{showAmounts:true, contractor:'Apex Carpentry', renterOnly:false}},
  {id:'sc_own', name:'Owner walkthrough packet',
   description:'Full scope + pricing for owner review.',
   basedOnVersionId:'v3', createdAt:'2026-07-10', shareToken:'sc_own_m7q4b',
   expiresAt:'2026-09-01',
   filters:{showAmounts:true, contractor:null, renterOnly:false}},
  {id:'sc_ren', name:'Resident responsibilities',
   description:'Line items charged to the resident. Prices hidden.',
   basedOnVersionId:'v2', createdAt:'2026-06-28', shareToken:'sc_ren_p2w8j',
   expiresAt:'2026-07-15',   // expired vs "today" of 2026-07-16
   filters:{showAmounts:false, contractor:null, renterOnly:true}},
];
// Two coexisting drill-in states for the Artifact tab:
//   openHistoricalId → viewing a frozen historical version (v1/v2/v3 doc, no
//                       filters, no share — audit trail).
//   openCopyId       → viewing a user-created shareable copy (filters + share).
// Both null → the two-section index (historical artifacts + shareable copies).
let openCopyId = null;
let openHistoricalId = null;
function openCopy(id){ openHistoricalId = null; openCopyId = id; renderArtifact(); }
function closeCopy(){ openCopyId = null; renderArtifact(); }
/* The tab is named after what it is showing, so opening or closing a
   document has to redraw the tab bar as well as the pane. */
function openHistorical(id){
  openCopyId = null; openHistoricalId = id;
  renderArtifact();
  if(!splitMode && typeof renderWorkHdr === 'function') renderWorkHdr();
}
function closeHistorical(){
  openHistoricalId = null;
  renderArtifact();
  if(!splitMode && typeof renderWorkHdr === 'function') renderWorkHdr();
}
function copyById(id){ return SCOPE_COPIES.find(c => c.id === id); }
function copyIsExpired(c){
  if(!c || !c.expiresAt) return false;
  return Date.parse(c.expiresAt) < Date.parse('2026-07-16');
}
function _copyToken(){ return 'sc_' + Math.random().toString(36).slice(2,8); }
function _copyId(){ return 'cp_' + Math.random().toString(36).slice(2,7); }
function _addDays(iso, days){
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);
}
function _todayIso(){ return '2026-07-16'; }
function setCopyFilter(id, key, value){
  const c = copyById(id); if(!c) return;
  c.filters[key] = value;
  renderArtifact();
}

/* The holder follows the stage, which is where the seeded handoffs put it:
   the author drafts, the reviewer reviews, the field manager runs the work.
   A turn can come back to someone — two chapters under the same name is
   expected, and the date span is what tells them apart. */
function renderHolder(){
  const el = document.getElementById('tbHolderName');
  if(!el) return;
  const m = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  el.textContent = (m === 'review') ? 'S. Patel'
    : (m === 'work' || m === 'closeout' || m === 'closeout-approved') ? 'M. Abbott'
    : 'T. Oyelaran';
}

/* ── Maximize the right panel ─────────────────────────────────────────
   One click hides the scope navigator so the panel runs full width; the
   same button, now a shrink icon, brings it back. The black bars, the
   global rail and this tab bar all stay. Separate from the divider's own
   collapse: that one is remembered across steps, this one always starts
   normal, and while maxed the divider's tab is gone so the button is the
   only way back. */
let PANEL_MAX = false;
/* Diagonal arrows rather than corner brackets: out for expand, in for
   shrink says grow and shrink without needing to be learned, and two
   strokes stay legible at 14px where four corners read as clutter. */
const PANEL_MAX_ICO = {
  expand: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 12L12 2M8 2h4v4M6 12H2V8"/></svg>',
  shrink: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M12 2L8 6M8 2v4h4M2 12l4-4M6 12V8H2"/></svg>',
};
function panelMaxBtnHtml(){
  const word = PANEL_MAX ? 'Collapse' : 'Expand';
  const label = word + ' panel';
  return `<button type="button" class="wmode-max${PANEL_MAX ? ' on' : ''}" onclick="togglePanelMax()"
    title="${label}" aria-label="${label}" aria-pressed="${PANEL_MAX}">${
    PANEL_MAX ? PANEL_MAX_ICO.shrink : PANEL_MAX_ICO.expand}<span class="wmode-max-l">${word}</span></button>`;
}
function togglePanelMax(force){
  PANEL_MAX = (typeof force === 'boolean') ? force : !PANEL_MAX;
  document.body.classList.toggle('panel-max', PANEL_MAX);
  const b = document.querySelector('.wmode-max');
  if(b) b.outerHTML = panelMaxBtnHtml();
  /* The Progress grid lays out differently maximized — the date column's
     job moves into a band per row — so it is rebuilt rather than reflowed. */
  if(typeof workMode !== 'undefined' && workMode === 'pano' && typeof renderProgressTimeline === 'function'){
    renderProgressTimeline();
  }
}
/* ── Room for the reel to reach the top ────────────────────────────────
   A sticky reel only pins once the page scrolls far enough to bring it up
   to the tab bar. Short group and scope pages — and any page on a tall
   screen or with the panel maxed — ended before that, so the reel stopped
   partway and read as not sticking. The page content gets a minimum height
   of exactly one screen past the reel's own top, so it can always scroll
   the reel up to the tabs. Pages already long enough are untouched. */
function kaiStickyRoom(){
  const wb = document.getElementById('workBody');
  if(!wb) return;
  const c = wb.firstElementChild;
  if(!c) return;
  const m = c.querySelector(':scope > .pgd-mediasec.is-sticky');
  if(!m){ if(c.style.minHeight) c.style.minHeight = ''; return; }
  const wr = wb.getBoundingClientRect();
  const cTop = c.getBoundingClientRect().top - wr.top + wb.scrollTop;
  /* The reel's resting place, not where it is while stuck — offsetTop is
     unaffected by sticky positioning. */
  let reelTop = m.offsetTop;
  if(m.offsetParent !== c) reelTop = reelTop - c.offsetTop;
  /* Exactly one screen past the reel's own top lets the page be scrolled to
     the precise pixel where the bar pins and no further. A long task page
     has a thousand pixels of travel after that point and the bar plainly
     sticks; a three-task group had fifty, so the same bar read as not
     sticking at all. Half a screen of travel past the pin, so every level
     holds it for long enough to be seen holding. */
  const need = Math.ceil(reelTop + wb.clientHeight * 1.5) + 'px';
  if(c.style.minHeight !== need) c.style.minHeight = need;
}
(function(){
  const start = () => {
    const wb = document.getElementById('workBody');
    if(!wb){ setTimeout(start, 50); return; }
    let raf = 0;
    const kick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(kaiStickyRoom); };
    new MutationObserver(kick).observe(wb, {childList:true});
    const ro = new ResizeObserver(kick);
    ro.observe(wb);
    new MutationObserver(() => { if(wb.firstElementChild) ro.observe(wb.firstElementChild); kick(); })
      .observe(wb, {childList:true});
    window.addEventListener('resize', kick);
    kick();
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
function renderWorkHdr(){
  if(typeof renderHolder === 'function') renderHolder();
  const tabs = WORK_MODES.map(m => {
    const on = (m.id === workMode) || (m.id === splitMode);
    const pairable = isSplittable(m.id);
    /* Opening a document takes the tab over. The index is how you got to
       the document, not its subject, so once you are reading a scope the
       tab is that scope — "Documents" there would name a list you are no
       longer looking at, and the Back button in the document is what
       returns you to it. */
    const label = (m.id === 'artifact' && typeof openHistoricalId !== 'undefined' && openHistoricalId)
      ? 'Document' : m.label;
    const lastOne = on && !splitMode;        // nothing to fall back to
    const lbl = lastOne ? 'Showing — pick another tab to view beside it'
      : on ? 'Close this pane' : 'View beside the current tab';
    /* A checkbox: is this tab one of the ones on screen. The glyph here
       used to be a pair of panes with the half this tab occupies filled,
       which said whether it was open AND which side it held — two
       answers in one small mark, and the side is the thing nobody needs
       to be told because they can see it. Ticked means showing. */
    const glyph = pairable
      ? `<button class="wmode-split${on ? ' is-on' : ''}${lastOne ? ' is-locked' : ''}"
          tabindex="-1" role="checkbox" aria-checked="${on}"
          ${lastOne ? '' : `onclick="event.stopPropagation();splitToggle('${m.id}')"`}
          title="${lbl}" aria-label="${lbl}"><i class="wmode-box" aria-hidden="true"
          ><svg viewBox="0 0 12 12"><path d="M2.6 6.3 4.9 8.6 9.4 3.6"/></svg></i>
        </button>` : '';
    /* The pane glyph leads, the tools follow. The tools used to sit in a
       cluster at the right of this row, each group labelled with the tab
       it belonged to — so with two panes open MEDIA and MEASUREMENTS
       each appeared twice in one strip. On the tab, the tab name IS the
       label and the repeat goes away. */
    const spec = _tabViewSpec(m.id);
    const acts = _tabActionSpec(m.id);
    const hasTools = on && (spec || acts.length);
    const menuOpen = VIEW_MENU_OPEN === m.id;
    const caret = hasTools
      ? `<button class="wmode-tools${menuOpen ? ' is-open' : ''}" tabindex="-1"
          aria-haspopup="menu" aria-expanded="${menuOpen}"
          onclick="event.stopPropagation();viewMenuToggle('${m.id}')"
          title="${esc(label)} options" aria-label="${esc(label)} options">
          <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>
        </button>` : '';
    const menu = (hasTools && menuOpen) ? _tabMenuHtml(m.id, spec, acts) : '';
    return `<span class="wmode-wrap${on ? ' active' : ''}${inSplit(m.id) ? ' in-split' : ''}">
      <button class="wmode${on ? ' active' : ''}" onclick="pickWorkMode('${m.id}')">${label}</button>${glyph}${caret}${menu}
    </span>`;
  }).join('');
  // Group by + Filter icon moved into the sidebar's compact utility row
  // (below sb-hdr). Progress (pano) tab gets its own tool here instead —
  // the photo filter lives in the tabs row rather than a standalone bar.
  const scopeTools = (false && workMode === 'pano' && MEDIA_VIEW === 'timeline' && TASKS.length !== 0)
    ? `<label class="copy-filter-chk wmode-tool">
        <span class="box-halo"><input type="checkbox" ${panoOnlyWithPhotos?'checked':''} onchange="setPanoOnlyWithPhotos(this.checked)"></span>
        <span class="copy-filter-chk-lbl">Only show tasks with photos</span>
      </label>`
    : '';
  // Copies model owns its own Share affordances (per-copy Share button in the
  // doc-view crumb + per-card Share in the index), so the work-hdr is bare.
  // Video upload lives here rather than on the media rows: it acts on the
  // whole scope, not on the row it happened to sit next to. The tab bar is
  // the panel's own header, so a scope-level action belongs in it.
  const videoBtn = (typeof videoUploadBtnHtml === 'function') ? videoUploadBtnHtml() : '';
  /* No Expand button. Tapping the divider now hides the rail and gives the
   panel the full width, which is the same job — two controls for one
   outcome, and the divider is the one that sits where the edge is. */
/* One view control per tab on screen; named only when there are two,
   since with one the tab bar already says which tab it belongs to. */
/* Every tool now hangs off its own tab, so this strip carries none. */
const viewCluster = '';
document.getElementById('workHdr').innerHTML = `<div class="wmode-tabs">${tabs}</div>${scopeTools}${viewCluster}${videoBtn}`;
  // Rebuild the af menu contents now that the button is back in the DOM.
  if(typeof renderFilter === 'function') renderFilter();
}


/* ── PANO view: two-row photo strips (task + group) per room ─────────
   Compact visual summary. Per room: task-photos strip on top, group-photos
   strip below with an accent outline so the two scopes read distinctly.
   When a task is selected in the sidebar, the view zooms in on that task
   with its own strip + group context strip. */
function _panoTile(p, i){
  const cap = p.kind === 'group' ? `Group · ${i+1}`
    : p.kind === 'scope' ? `Property · ${i+1}`
    : p.kind === 'unsorted' ? `Unassigned · ${i+1}` : `Task · ${i+1}`;
  const groupCls = p.kind === 'group' ? ' pano-group' : '';
  const bg = _photoBg(p, i);
  const outlineColor = roomColor(p.room);
  const walk = p.walk ? walkFor(p.walk) : null;   // walkFor(null) => WALKS[0]
  const walkDot = walk ? `<span class="pano-tile-walk" style="background:${walk.color}" title="${walk.label} · ${walk.date}"></span>` : '';
  return `<div class="pano-tile${groupCls}" style="background:${bg};outline-color:${outlineColor}" data-pid="${p.id}" onclick="openGalleryPhoto(${p.id||0})" title="${p.room} · ${walk.label}">
    ${walkDot}
    <span class="pano-tile-cap">${cap}</span>
  </div>`;
}
function _panoStrip(lbl, photos){
  if(!photos.length) return `<div class="pano-strip"><span class="pano-strip-lbl">${lbl}</span><div class="pano-empty">No photos${selectedWalk!=='all'?' from this walk':''} yet</div></div>`;
  return `<div class="pano-strip">
    <span class="pano-strip-lbl">${lbl}<span class="ct">· ${photos.length}</span></span>
    <div class="pano-strip-scroll">${photos.map(_panoTile).join('')}</div>
  </div>`;
}
function _panoControls(rooms){
  const walkOptions = [
    `<option value="all"${selectedWalk==='all'?' selected':''}>All walks</option>`,
    ...WALKS.map(w => `<option value="${w.id}"${selectedWalk===w.id?' selected':''}>${w.label} · ${w.short === 'Change order' ? w.date : w.date}</option>`)
  ].join('');
  const legendItems = rooms.map(r => `<span class="pano-legend-item" style="color:${roomColor(r)}"><span class="pano-legend-swatch"></span><span style="color:var(--t2)">${r}</span></span>`).join('');
  return `<div class="pano-controls">
    <span class="pano-walk-lbl">Walk</span>
    <label class="pano-walk-sel">
      <span class="pano-walk-dot" style="background:${selectedWalk==='all'?'var(--t3)':walkFor(selectedWalk).color}"></span>
      <select onchange="setSelectedWalk(this.value)">${walkOptions}</select>
    </label>
    <span class="pano-legend">${legendItems}</span>
  </div>`;
}
/* ── PANO · closeout timeline-grid ────────────────────────────────────
   When PROJ_MODE === 'closeout' (Closeout submitted or Approved), the Pano
   tab switches to a compare-style timeline grid that mirrors the right
   panel of ProjectReview_Compare.html. Layout:

     [Walk dates] [prev task]  [current task]  [next task]  ← head
     [Walk A picker] [cell]    [cell (current)] [cell]      ← band A
     [Walk B picker] [cell]    [cell (current)] [cell]      ← band B
     [Scrub through groups and tasks ─────────────────────────]
     [Kitchen (12 tasks)][Living Room (15 tasks)][...]        ← group tabs

   Each row = a walk; each column = a task (or group overview). Cells with
   no photo render a diagonal-stripe placeholder tinted by the task's room
   color. Room color also paints a 6px top stripe on every real-photo cell.

   State lives in `__pcState` at module scope so scrubber position + walk
   picks persist across re-renders. */
let __pcState = null;
// "Only show tasks with photos" filter — checked by default. Hides task
// slots (not group-overview slots) with no photo on every currently
// visible walk date, so scrubbing through a mostly-unphotographed scope
// doesn't hit a wall of "No photo" cells.
let panoOnlyWithPhotos = true;
function setPanoOnlyWithPhotos(checked){
  panoOnlyWithPhotos = true;   // the off state's view is gone
  const slots = _pcBuildSlots();
  if(__pcState) __pcState.currentIdx = Math.max(0, Math.min(__pcState.currentIdx, Math.max(0, slots.length - 1)));
  renderPanoCloseout();
}
// True when the seeded photo set includes any walk beyond the initial one.
// Used to decide whether the Pano defaults to two date rows (Band A + Band B)
// or just one — a project with only initial-walk photos has nothing to
// compare yet, so a second row would be empty and confusing.
function _pcHasPostInitialPhotos(){
  if(typeof PHOTOS === 'undefined' || !PHOTOS.length) return false;
  return PHOTOS.some(p => p.walk && p.walk !== 'initial');
}
// Which walks are pickable at the current project stage. The Progress
// (formerly Pano) tab is a real-time view of what has actually happened
// on site — the closeout walk doesn't exist until construction is done,
// and during scope review nothing has happened yet beyond the initial
// site walk.
//   review    → Initial only (single row, no "+ Add date")
//   work      → Initial, Progress 1/2, Change order (no Closeout yet)
//   closeout  → all five walks
function _pcAllowedWalks(){
  if(PROJ_MODE === 'review')  return WALKS.filter(w => w.id === 'initial');
  if(PROJ_MODE === 'work')    return WALKS.filter(w => w.id !== 'close_out');
  return WALKS;
}
function _pcInitState(){
  if(__pcState) return;
  // Scope-submitted stage — only the initial site walk has happened,
  // so pin the timeline to a single row on Initial.
  if(PROJ_MODE === 'review'){
    __pcState = { currentIdx: 0, walkA: 'initial', walkB: 'initial', bandBVisible: false };
    return;
  }
  const allowed = _pcAllowedWalks();
  const allowedIds = new Set(allowed.map(w => w.id));
  const hasProgress = _pcHasPostInitialPhotos() && allowed.length > 1;
  // Default compare = latest-vs-earlier when we can (Progress 1 vs the
  // latest allowed walk — Closeout in closeout stage, Progress 2 in
  // work stage). Fallback to a single Initial row when there's nothing
  // to compare yet.
  const defaultWalkA = hasProgress && allowedIds.has('progress_1') ? 'progress_1' : 'initial';
  const defaultWalkB = allowedIds.has('close_out')
    ? 'close_out'
    : allowed[allowed.length - 1].id;
  __pcState = {
    currentIdx: 0,
    walkA: defaultWalkA,
    walkB: defaultWalkB,
    bandBVisible: hasProgress,
  };
}
// Build the flat slot list: interleave a group slot before each room's
// tasks. Slot index is what the scrubber navigates through.
function _pcBuildSlots(){
  const slots = [];
  const rooms = (typeof ROOMS !== 'undefined' && ROOMS.length) ? ROOMS : [...new Set(TASKS.map(t => t.room))];
  // Active walk date(s) for the photo filter — both bands when a second
  // date row is showing, so a task only drops out when it has no photo
  // on EITHER visible date, not just the first one.
  const walkIds = __pcState
    ? (__pcState.bandBVisible ? [__pcState.walkA, __pcState.walkB] : [__pcState.walkA])
    : null;
  const hasPhotoOnActiveWalks = (task) => {
    if(!walkIds || !PHOTOS || !PHOTOS.length) return true;
    return walkIds.some(wid => PHOTOS.some(p => p.kind === 'task' && p.task === task.code && p.walk === wid));
  };
  rooms.forEach(room => {
    const allRoomTasks = TASKS.filter(t => t.room === room);
    if(!allRoomTasks.length) return;
    // The group-overview slot always stays — it's the room, not a task,
    // and may carry its own group-level photos regardless of this filter.
    // Only individual task slots underneath it get filtered.
    const visibleTasks = panoOnlyWithPhotos ? allRoomTasks.filter(hasPhotoOnActiveWalks) : allRoomTasks;
    slots.push({type:'group', room, roomName: room});
    visibleTasks.forEach(task => {
      slots.push({type:'task', task, room, roomName: room, isExtra:false});
    });
  });
  return slots;
}
function _pcPhotoFor(slot, walkId){
  if(!slot || !PHOTOS || !PHOTOS.length) return null;
  if(slot.type === 'task'){
    return PHOTOS.find(p => p.kind === 'task' && p.task === slot.task.code && p.walk === walkId) || null;
  }
  return PHOTOS.find(p => p.kind === 'group' && p.room === slot.room && p.walk === walkId) || null;
}
function _pcNav(delta){
  const slots = _pcBuildSlots();
  const n = __pcState.currentIdx + delta;
  if(n < 0 || n >= slots.length) return;
  __pcState.currentIdx = n;
  renderPanoCloseout();
}
function _pcSetWalk(band, walkId){
  if(band === 'A') __pcState.walkA = walkId;
  else __pcState.walkB = walkId;
  renderPanoCloseout();
}
function _pcSetIdx(idx){
  const slots = _pcBuildSlots();
  __pcState.currentIdx = Math.max(0, Math.min(slots.length - 1, idx));
  renderPanoCloseout();
}
function _pcScrubClick(ev, wrap){
  const slots = _pcBuildSlots();
  const rect = wrap.getBoundingClientRect();
  const pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
  _pcSetIdx(Math.round(pct * (slots.length - 1)));
}
function _pcRemoveBand(){
  __pcState.bandBVisible = false;
  renderPanoCloseout();
}
function _pcAddBand(){
  __pcState.bandBVisible = true;
  // Pick a default walkB that's actually allowed at this stage. Closeout
  // preferred (that's usually what people want to compare against), else
  // the latest allowed walk.
  const allowed = _pcAllowedWalks();
  const allowedIds = new Set(allowed.map(w => w.id));
  if(!allowedIds.has(__pcState.walkB)){
    __pcState.walkB = allowedIds.has('close_out') ? 'close_out' : allowed[allowed.length - 1].id;
  }
  renderPanoCloseout();
}
function _pcActiveGroupIdx(slots){
  for(let i = __pcState.currentIdx; i >= 0; i--){
    if(slots[i] && slots[i].type === 'group') return i;
  }
  return -1;
}

function _pcHeadColHtml(slot, isCurrent, arrowPos, idx, slotsLen){
  // Whole prev / next card is clickable — arrow glyphs stay as visual
  // affordances but the click target spans the entire cell so users can
  // hit the task/group name to navigate too.
  const canNavLeft  = arrowPos === 'left'  && idx > 0;
  const canNavRight = arrowPos === 'right' && idx < slotsLen - 1;
  const isClickable = canNavLeft || canNavRight;
  const isDisabled  = arrowPos && !isClickable;
  const arrowLeft  = arrowPos === 'left'  ? `<span class="tl-col-nav" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M7.5 2L3.5 6l4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` : '';
  const arrowRight = arrowPos === 'right' ? `<span class="tl-col-nav" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M4.5 2l4 4-4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>` : '';
  let title = '', meta = '';
  if(!slot){
    title = '';
  } else if(slot.type === 'group'){
    title = slot.roomName;
    meta = 'Group overview';
  } else {
    title = slot.task.name;
    meta = slot.roomName;
  }
  const label = title
    ? `<span class="tl-col-title">${esc(title)}</span>${meta?`<span class="tl-col-meta">${esc(meta)}</span>`:''}`
    : `<span class="tl-col-empty">—</span>`;
  const clickAttr = canNavLeft  ? ' onclick="_pcNav(-1)" role="button" tabindex="0"'
                  : canNavRight ? ' onclick="_pcNav(1)" role="button" tabindex="0"'
                  : '';
  const cls = ['tl-col-head'];
  if(isCurrent) cls.push('current');
  if(isClickable) cls.push('is-clickable');
  if(isDisabled)  cls.push('is-disabled');
  return `<div class="${cls.join(' ')}"${clickAttr} title="${canNavLeft?'Previous':canNavRight?'Next':''}">
    ${arrowLeft}
    <div class="tl-col-label">${label}</div>
    ${arrowRight}
  </div>`;
}

function _pcCellHtml(slot, walkId, isCurrent){
  const walk = walkFor(walkId);
  if(!slot){
    return `<div class="tl-cell${isCurrent?' current':''}"><span class="tl-cell-empty">No slot</span></div>`;
  }
  const tint = roomColor(slot.room);
  const photo = _pcPhotoFor(slot, walkId);
  if(!photo){
    // Empty-cell path — diagonal stripe over room tint, no top stripe applied
    // (the empty background rule already carries the room color heavily).
    return `<div class="tl-cell${isCurrent?' current':''}" data-room-id="${slot.room}" style="--room-tint:${tint}">
      <span class="tl-cell-empty">No photo</span>
    </div>`;
  }
  const bg = _photoBg(photo, 0);
  const taskLabel = slot.type === 'task' ? slot.task.name : slot.roomName;
  const isExtra = slot.type === 'task' && !!slot.isExtra;
  const walkTag = walk ? `<span class="tl-cell-walk">${esc(walk.short)}${isExtra?' · 2nd photo':''}</span>` : '';
  // Only show the approved-hexagon badge on cells whose task has been
  // approved by the admin. Group-level cells don't carry a task id, so
  // they never render the badge.
  const isApprovedCell = slot.type === 'task' && slot.task && (typeof approved !== 'undefined') && approved.has(slot.task.id);
  const statusBadge = isApprovedCell ? `<span class="tl-cell-status" title="Approved">
    <svg viewBox="0 0 24 24" fill="#2E9048" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"><path d="M21.5 18L11.5 23.5L1.5 18V7L11.5 1.5L21.5 7V18Z"/><path d="M6 12.5L10.5 16.5L17 8.5" fill="none" stroke-linecap="round"/></svg>
  </span>` : '';
  return `<div class="tl-cell${isCurrent?' current':''}" data-room-id="${slot.room}" style="--room-tint:${tint}" onclick="openGalleryPhoto(${photo.id||0})">
    <div class="tl-cell-img" style="background:${bg}"></div>
    ${statusBadge}
    <span class="tl-cell-label">
      <span class="tl-cell-task">${esc(taskLabel)}${isExtra?' · 2nd photo':''}</span>
      ${walkTag}
    </span>
  </div>`;
}

// Calendar popover state — which band (A/B) has the calendar dropdown
// open, and which month the calendar is currently viewing. Only one
// popover is open at a time; opening B closes A and vice versa.
let __pcCalOpen = null;   // null | 'A' | 'B'
let __pcCalMonth = null;  // Date pointing at the 1st of the month in view
function _pcOpenCal(bandKey){
  if(__pcCalOpen === bandKey){ _pcCloseCal(); return; }
  __pcCalOpen = bandKey;
  // Default the calendar to the month of the currently-selected walk so
  // the walk dot is immediately visible when the dropdown opens.
  const walkId = bandKey === 'A' ? __pcState.walkA : __pcState.walkB;
  const w = walkFor(walkId);
  const d = new Date(w.date + ' 00:00:00');
  __pcCalMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  renderPanoCloseout();
}
function _pcCloseCal(){ __pcCalOpen = null; renderPanoCloseout(); }
function _pcCalNavMonth(delta){
  const m = __pcCalMonth || new Date();
  __pcCalMonth = new Date(m.getFullYear(), m.getMonth() + delta, 1);
  renderPanoCloseout();
}
function _pcCalPickWalk(bandKey, walkId){
  _pcSetWalk(bandKey, walkId);   // triggers a re-render
  _pcCloseCal();
}
// Global click-outside handler to dismiss the calendar. Only installs once.
if(!window.__pcCalClickHandlerInstalled){
  window.__pcCalClickHandlerInstalled = true;
  document.addEventListener('click', e => {
    if(!__pcCalOpen) return;
    // Ignore clicks inside the picker itself or on its trigger button.
    if(e.target.closest('.tl-walk-picker')) return;
    _pcCloseCal();
  });
}
function _pcCalendarHtml(bandKey){
  const m = __pcCalMonth || new Date();
  const year = m.getFullYear();
  const month = m.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentWalk = bandKey === 'A' ? __pcState.walkA : __pcState.walkB;
  // Index the allowed walks by YYYY-MM-DD so the calendar cells can
  // dot-mark and enable only those dates.
  const walkByDate = {};
  _pcAllowedWalks().forEach(w => {
    const d = new Date(w.date + ' 00:00:00');
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    walkByDate[key] = w;
  });
  const cells = [];
  for(let i = 0; i < firstDow; i++) cells.push('<div class="tl-cal-day is-blank"></div>');
  for(let day = 1; day <= daysInMonth; day++){
    const key = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const w = walkByDate[key];
    if(w){
      const isSelected = w.id === currentWalk;
      cells.push(`<button class="tl-cal-day is-walk${isSelected?' is-selected':''}" onclick="event.stopPropagation();_pcCalPickWalk('${bandKey}','${w.id}')" title="${esc(w.label)} · ${esc(w.date)}">
        <span class="tl-cal-day-num">${day}</span>
        <span class="tl-cal-day-dot" style="background:${w.color}"></span>
      </button>`);
    } else {
      cells.push(`<div class="tl-cal-day is-empty"><span class="tl-cal-day-num">${day}</span></div>`);
    }
  }
  const monthLabel = m.toLocaleString('en-US', {month:'long', year:'numeric'});
  return `<div class="tl-cal-popover" onclick="event.stopPropagation()">
    <div class="tl-cal-hdr">
      <button class="tl-cal-nav" onclick="event.stopPropagation();_pcCalNavMonth(-1)" aria-label="Previous month">
        <svg viewBox="0 0 12 12" fill="none"><path d="M7.5 3l-3 3 3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <span class="tl-cal-month">${esc(monthLabel)}</span>
      <button class="tl-cal-nav" onclick="event.stopPropagation();_pcCalNavMonth(1)" aria-label="Next month">
        <svg viewBox="0 0 12 12" fill="none"><path d="M4.5 3l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
    <div class="tl-cal-dow"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
    <div class="tl-cal-grid">${cells.join('')}</div>
  </div>`;
}
function _pcWalksRowHtml(bandKey){
  const currentWalk = bandKey === 'A' ? __pcState.walkA : __pcState.walkB;
  const w = walkFor(currentWalk);
  const isOpen = __pcCalOpen === bandKey;
  const closeBtn = bandKey === 'B' ? `<button class="tl-walks-remove" onclick="event.stopPropagation();_pcRemoveBand()" aria-label="Remove date row" title="Remove date row"><svg viewBox="0 0 10 10" fill="none"><line x1="2" y1="2" x2="8" y2="8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="8" y1="2" x2="2" y2="8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>` : '';
  return `<div class="tl-walks tl-walks-row" data-band="${bandKey}">
    <span class="tl-walks-title">Walk ${bandKey}</span>
    <div class="tl-walk-picker">
      <button class="tl-walk-picker-btn${isOpen?' is-open':''}" onclick="event.stopPropagation();_pcOpenCal('${bandKey}')" aria-haspopup="true" aria-expanded="${isOpen}">
        <span class="tl-walk-dot" style="background:${w.color}"></span>
        <span class="tl-walk-picker-name">${esc(w.short)}</span>
        <span class="tl-walk-picker-date">${esc(w.date)}</span>
        <svg class="tl-walk-picker-caret" viewBox="0 0 12 12" fill="none"><path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      ${isOpen ? _pcCalendarHtml(bandKey) : ''}
    </div>
    ${closeBtn}
  </div>`;
}

function _pcBandHtml(bandKey, slots){
  const walkId = bandKey === 'A' ? __pcState.walkA : __pcState.walkB;
  const idx = __pcState.currentIdx;
  return `<div class="tl-band" data-band="${bandKey}">
    ${_pcWalksRowHtml(bandKey)}
    <div class="tl-cells">
      ${_pcCellHtml(slots[idx-1] || null, walkId, false)}
      ${_pcCellHtml(slots[idx]   || null, walkId, true)}
      ${_pcCellHtml(slots[idx+1] || null, walkId, false)}
    </div>
  </div>`;
}

function _pcSliderHtml(slots){
  const idx = __pcState.currentIdx;
  const denom = Math.max(1, slots.length - 1);
  const pct = (idx / denom) * 100;
  const cur = slots[idx];
  const curLabel = cur
    ? (cur.type === 'group' ? `${esc(cur.roomName)} (group)` : `${esc(cur.task.name)} · ${esc(cur.roomName)}`)
    : '';
  const ticks = slots.map((s, i) => {
    if(s.type !== 'group') return '';
    const p = (i / denom) * 100;
    return `<div class="tl-nav-tick" style="left:${p}%" data-slot-idx="${i}" title="${esc(s.roomName)}"></div>`;
  }).join('');
  const groupIdxs = slots.map((s,i) => s.type==='group' ? i : -1).filter(i => i >= 0);
  const activeGroupIdx = _pcActiveGroupIdx(slots);
  // Named apart from the global `groupLabels` map (the user-typed group
  // labels), which this used to shadow.
  const groupNavHtml = groupIdxs.map((gi, gArrIdx) => {
    const nextGi = (gArrIdx + 1 < groupIdxs.length) ? groupIdxs[gArrIdx + 1] : slots.length;
    const leftPct = (gi / denom) * 100;
    const rightPct = (gArrIdx + 1 < groupIdxs.length) ? (nextGi / denom) * 100 : 100;
    const widthPct = Math.max(0, rightPct - leftPct);
    const taskCount = Math.max(0, nextGi - gi - 1);
    const countStr = taskCount + (taskCount === 1 ? ' task' : ' tasks');
    const labelText = slots[gi].roomName + ' (' + countStr + ')';
    const isCur = activeGroupIdx === gi;
    return `<div class="tl-nav-group-label${isCur?' is-current':''}" data-slot-idx="${gi}" style="left:${leftPct}%;width:${widthPct}%" title="${esc(labelText)}" onclick="_pcSetIdx(${gi})">${esc(labelText)}</div>`;
  }).join('');
  return `<div class="tl-nav-slider">
    <div class="tl-nav-slider-hdr">
      <span class="tl-nav-slider-title">Scrub through groups and tasks</span>
      <span class="tl-nav-current-label">${curLabel}<span class="tl-nav-idx">${idx+1} / ${slots.length}</span></span>
    </div>
    <div class="tl-nav-range-wrap" onclick="_pcScrubClick(event, this)">
      <div class="tl-nav-track">
        <div class="tl-nav-track-fill" style="width:${pct}%"></div>
        ${ticks}
        <div class="tl-nav-thumb" style="left:${pct}%"></div>
      </div>
    </div>
    <div class="tl-nav-groups">${groupNavHtml}</div>
  </div>`;
}

function renderPanoCloseout(){
  _pcInitState();
  const body = document.getElementById('workBody');
  if(typeof seedPhotos === 'function' && (!PHOTOS || !PHOTOS.length)) seedPhotos();
  const slots = _pcBuildSlots();
  const idx = __pcState.currentIdx;
  const slotsLen = slots.length;
  const head = `<div class="tl-head">
    ${_pcHeadColHtml(slots[idx-1] || null, false, 'left',  idx, slotsLen)}
    ${_pcHeadColHtml(slots[idx]   || null, true,  null,    idx, slotsLen)}
    ${_pcHeadColHtml(slots[idx+1] || null, false, 'right', idx, slotsLen)}
  </div>`;
  const bandA = _pcBandHtml('A', slots);
  // Scope-review stage has nothing to compare against — only the initial
  // walk exists, so we hide the "+ Add date" affordance entirely.
  const bandB = __pcState.bandBVisible
    ? _pcBandHtml('B', slots)
    : (PROJ_MODE === 'review' ? '' :
      `<button class="tl-add-band" onclick="_pcAddBand()"><span style="font-size:14px;line-height:1">+</span> Add date</button>`);
  // "Only show tasks with photos" now lives in the tabs row (see
  // renderWorkHdr's scopeTools), not as a standalone bar here.
  body.innerHTML = `<div class="tl-root">
    ${head}
    <div class="tl-body">${bandA}${bandB}</div>
    ${_pcSliderHtml(slots)}
  </div>`;
}

/* ── Reel height ─────────────────────────────────────────────────────
   The two-cell size toggle is gone. A row that can be any height between
   its ends doesn't need to be told which of two sizes it is — you drag the
   bar and stop where you want it, and the tiles follow, because their
   height is this value and their width comes from the 4:3 they already had.

   REEL_MIN is a tile small enough to still scan; REEL_MAX is the Progress
   tab's large tile, so the biggest a photo gets here is the biggest it gets
   anywhere. Held for the session, like the toggle it replaces. */
/* ── Which walk the reel is showing ──────────────────────────────────
   Reviewing a group means looking at the space, and the question is always
   "what does it look like now" — now being whichever walk is being worked.
   So the reel is one walk's photos for this level, newest first, rather
   than every photo ever taken here. The tiles already carry their task tag,
   so what a photo is of needs no second treatment.

   The types come from the walks themselves, so a project that adds a walk
   kind gets a chip for it without this list being edited. */
function reelWalkTypes(){
  const seen = [], out = [];
  (typeof WALKS !== 'undefined' ? WALKS : []).forEach(w => {
    if(seen.indexOf(w.short) !== -1) return;
    seen.push(w.short);
    out.push({short: w.short, ids: WALKS.filter(x => x.short === w.short).map(x => x.id)});
  });
  return out;
}
let REEL_WALK = '';            // '' = every walk
function reelSetWalk(k){
  REEL_WALK = k || '';
  _reelCloseWalkMenus();
  _reelApplyWalk();
  _reelSyncWalkBtns();
  /* The bar's height can change when tiles leave, and the notes module is
     parked against that height — so re-measure rather than leaving it
     floating a few pixels off. Nothing re-renders. */
  if(typeof _reelPinSync === 'function') _reelPinSync();
}
/* Show the tiles that belong to the chosen walk and hide the rest. A tile
   with no walk (an upload, a video, the drop target) is never hidden —
   it isn't part of any walk, so no walk excludes it. */
function _reelApplyWalk(){
  const t = REEL_WALK ? reelWalkTypes().find(x => x.short === REEL_WALK) : null;
  const ids = t ? t.ids : null;
  document.querySelectorAll('.pgd-reel .pgd-photo-fig[data-walk]').forEach(fig => {
    const w = fig.getAttribute('data-walk');
    fig.hidden = !!(ids && w && ids.indexOf(w) === -1);
  });
}
function _reelSyncWalkBtns(){
  document.querySelectorAll('.reel-wkbtn').forEach(b => {
    b.classList.toggle('on', !!REEL_WALK);
    b.setAttribute('aria-expanded', 'false');
    const lbl = b.querySelector('.reel-wklbl');
    if(lbl) lbl.textContent = REEL_WALK || 'All walks';
  });
}
let REEL_WALK_OPEN = false;
function reelWalkCount(short){
  const t = reelWalkTypes().find(x => x.short === short);
  const ids = t ? t.ids : [];
  return (PHOTOS || []).filter(p => p.walk && ids.indexOf(p.walk) !== -1).length;
}
function reelWalkToggleMenu(e){
  if(e) e.stopPropagation();
  const btn = e && e.currentTarget;
  const open = !REEL_WALK_OPEN;
  _reelCloseWalkMenus();
  REEL_WALK_OPEN = open;
  document.body.classList.toggle('wk-open', open);
  if(!open || !btn) return;
  /* Inserted beside the button that was pressed rather than re-rendered
     into place. A render here rebuilt the media section, which lost its
     pinned class and dropped the bar out of its sticky position while
     the reader was mid-click. */
  const wrap = btn.closest('.reel-wkwrap');
  if(!wrap) return;
  wrap.insertAdjacentHTML('beforeend', _reelWalkMenuHtml());
  btn.setAttribute('aria-expanded', 'true');
}
function _reelCloseWalkMenus(){
  REEL_WALK_OPEN = false;
  document.body.classList.remove('wk-open');
  document.querySelectorAll('.reel-wkmenu').forEach(m => m.remove());
  document.querySelectorAll('.reel-wkbtn').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
function _reelWalkMenuHtml(){
  const opts = [{short:'', label:'All walks', n:(PHOTOS || []).length}]
    .concat(reelWalkTypes().map(t => ({short:t.short, label:t.short, n:reelWalkCount(t.short)})));
  return `<div class="mod-pop reel-wkmenu" onclick="event.stopPropagation()">
    <div class="mod-pop-head">Showing photos from</div>
    ${opts.map(o => `<button type="button" class="mod-pop-opt${(REEL_WALK || '') === o.short ? ' on' : ''}"
       onclick="event.stopPropagation();reelSetWalk('${esc(o.short)}')">
       <span>${esc(o.label)}</span><span class="mk">${o.n}</span></button>`).join('')}
  </div>`;
}
function reelWalkBarHtml(){
  const cur = REEL_WALK || 'All walks';
  return `<div class="reel-wkwrap">
    <button type="button" class="reel-wkbtn${REEL_WALK ? ' on' : ''}"
      onclick="reelWalkToggleMenu(event)" aria-expanded="false"
      title="Choose which walk's photos the reel shows"><span class="reel-wklbl">${esc(cur)}</span>
      <svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1.5 5 5 9 1.5"/></svg>
    </button>
  </div>`;
}

const REEL_MIN = 96, REEL_MAX = 255;
/* The pinned bar opens at its floor. It is taking space off the page the
   moment it arrives, so it should ask for as little as it can and let
   anyone who wants to look at the pictures drag it open. The resting strip
   keeps its own height — it costs nothing there. */
let REEL_H = REEL_MIN;
/* Whether the bar is actually stuck. CSS has no selector for it, and the
   two obvious ways to find out both failed:

   A sentinel above the section, watched with an IntersectionObserver, was
   exact on the task page and silent on scope and group — those pages re-render
   through a different path, so the observer was attaching to elements that
   had already been replaced, and the bar sat stuck wearing its resting layout.

   Measuring the section with getBoundingClientRect fed back on itself:
   pinning changes the bar's own height and padding, so the test moved the
   thing it was measuring.

   offsetTop is neither. Sticky positioning does not alter an element's
   layout position, so its resting offset inside the scroller stays put
   whether it is stuck or not — compare that against scrollTop and the
   answer is exact, with nothing to attach and nothing to go stale. */
function _reelPinSync(){
  const wb = document.getElementById('workBody');
  if(!wb) return;
  const _absTop = el => { let top = 0, n = el;
    while(n && n !== wb && n.offsetParent){ top += n.offsetTop; n = n.offsetParent; } return top; };
  let barH = 0;
  document.querySelectorAll('.pgd-mediasec.is-sticky').forEach(sec => {
    const pin = wb.scrollTop >= _absTop(sec) - 0.5;
    sec.classList.toggle('is-pinned', pin);
    if(pin) barH = Math.max(barH, sec.getBoundingClientRect().height);
  });
  /* The notes module stacks under the bar rather than beside it, so it needs
     to know how tall the bar is right now — the bar is drag-resizable, so a
     fixed offset would either overlap it or float below it. */
  wb.style.setProperty('--pin-top', barH + 'px');
}
let _reelPinRaf = 0;
function _reelPinKick(){
  cancelAnimationFrame(_reelPinRaf);
  _reelPinRaf = requestAnimationFrame(_reelPinSync);
}
function _reelPinWatch(){
  const wb = document.getElementById('workBody');
  if(!wb) return;
  if(!wb.__pinWatch){
    wb.__pinWatch = true;
    wb.addEventListener('scroll', _reelPinKick, {passive:true});
    window.addEventListener('resize', _reelPinKick);
    /* Any repaint of the panel can move the reel, and not every repaint
       comes through renderAll. */
    new MutationObserver(_reelPinKick).observe(wb, {childList:true, subtree:false});
  }
  _reelPinSync();
}

function _reelGripHtml(){
  return `<div class="pgd-media-grip" role="separator" aria-orientation="horizontal"
      aria-label="Drag to resize media" tabindex="0"
      onpointerdown="reelDragStart(event)"
      onkeydown="reelGripKey(event)"><span></span></div>`;
}
function _reelApply(h){
  REEL_H = Math.max(REEL_MIN, Math.min(REEL_MAX, Math.round(h)));
  /* Set on the sections directly rather than re-rendering: a drag that
     repainted the page on every pointer move would fight the pointer. */
  document.querySelectorAll('.pgd-mediasec').forEach(el => {
    el.style.setProperty('--reel-pin-h', REEL_H + 'px');
  });
}
function reelDragStart(e){
  e.preventDefault(); e.stopPropagation();
  const grip = e.currentTarget;
  const sec = grip.closest('.pgd-mediasec'); if(!sec) return;
  const reel = sec.querySelector('.pgd-media-reel');
  const startY = e.clientY, startH = reel ? reel.getBoundingClientRect().height : REEL_H;
  grip.classList.add('is-drag');
  document.body.classList.add('is-reel-drag');
  const move = ev => _reelApply(startH + (ev.clientY - startY));
  const up = () => {
    grip.classList.remove('is-drag');
    document.body.classList.remove('is-reel-drag');
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    /* The Progress grid reads the same figure for its tiles. */
    if(typeof workMode !== 'undefined' && workMode === 'pano'
       && typeof renderProgressTimeline === 'function') renderProgressTimeline();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}
/* Reachable without a pointer. */
function reelGripKey(e){
  const d = e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0;
  if(!d) return;
  e.preventDefault();
  _reelApply(REEL_H + d);
}

let TASK_MEDIA_SIZE = 'sm';
function tmSizeToggleHtml(){
  const b = (id, label, icon) => `<button type="button" class="tm-size-btn${TASK_MEDIA_SIZE === id ? ' on' : ''}"
      aria-pressed="${TASK_MEDIA_SIZE === id}" aria-label="${label}" title="${label}"
      onclick="event.stopPropagation();setTaskMediaSize('${id}', this)">${icon}</button>`;
  return `<div class="tm-size" role="group" aria-label="Photo size">${
    b('sm', 'Small photos', '<svg viewBox="0 0 20 14" aria-hidden="true"><rect x="5.5" y="4" width="9" height="6"/></svg>')
  }${
    b('lg', 'Large photos', '<svg viewBox="0 0 20 14" aria-hidden="true"><rect x="2.5" y="1.5" width="15" height="11"/></svg>')
  }</div>`;
}
function setTaskMediaSize(size, btn){
  TASK_MEDIA_SIZE = size === 'lg' ? 'lg' : 'sm';
  /* The Progress grid reads the same setting for its tiles, and it is
     rebuilt rather than restyled because the column width changes with it. */
  if(typeof workMode !== 'undefined' && workMode === 'pano' && typeof renderProgressTimeline === 'function'){
    renderProgressTimeline();
    return;
  }
  document.querySelectorAll('.pgd-mediasec').forEach(sec => {
    if(!sec.querySelector('.tm-size')) return;
    sec.classList.toggle('is-lg', TASK_MEDIA_SIZE === 'lg');
    sec.querySelectorAll('.tm-size-btn').forEach(x => {
      const on = x.getAttribute('onclick').includes(`'${TASK_MEDIA_SIZE}'`);
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', on);
    });
  });
}

let TLG_ZOOM = 'day';          // day | week | month
let TLG_POSTS = [];            // updates written from this tab: {taskId, status, note, photos, at}
let TLG_DRAFT = null;          // open dialog: {taskId, status, note, photos}
let TLG_SHUT = {};             // row key -> true when that date is collapsed
let TLG_SHUT_SET = {};         // zoom -> the default collapse has been applied

const _TLG_MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const _TLG_MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
/* 'Jan 8, 2026' by hand rather than through Date(): the string forms these
   walks use parse inconsistently across browsers, and a row that lands on
   the wrong day is worse than one that doesn't render. */
function _tlgParse(str){
  const m = /^([A-Za-z]{3,})\s+(\d{1,2}),\s*(\d{4})$/.exec(String(str || '').trim());
  if(!m) return null;
  const mi = _TLG_MON.indexOf(m[1].slice(0,3));
  if(mi < 0) return null;
  return new Date(+m[3], mi, +m[2]);
}
function _tlgFmt(d){ return `${_TLG_MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; }
function _tlgHash(x){ let h = 0; x = String(x); for(let i = 0; i < x.length; i++) h = ((h << 5) - h + x.charCodeAt(i)) | 0; return Math.abs(h); }
function _tlgMonday(d){ const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }

/* The walks, newest first, each with its parsed date. */
function _tlgWalks(){
  const ws = (typeof WALKS !== 'undefined' ? WALKS : [])
    .map(w => ({id: w.id, date: _tlgParse(w.date)}))
    .filter(w => w.date);
  ws.sort((a, b) => b.date - a.date);
  return ws;
}
/* Rows under the current zoom. Day is one walk each; week and month fold
   several walks into one row, and the cell then shows that bucket's photos
   with the newest status in it. */
function _tlgRows(){
  const ws = _tlgWalks();
  if(!ws.length) return [];
  /* Both views number their bands off _mediaBand, so "Month #3" means the
     same month in the gallery and the matrix. They used to format their
     own labels — "Week of Feb 23" here against "Week #8, Feb 23 – Mar 1"
     there — which made the same bucket look like two different things. */
  const _p = d => {
    const b = (typeof _mediaBand === 'function') ? _mediaBand(d.getTime(), TLG_ZOOM) : null;
    return (typeof _bandParts === 'function') ? _bandParts(b, TLG_ZOOM) : {ord:'', date:''};
  };
  if(TLG_ZOOM === 'day') return ws.map(w => {
    const p = _p(w.date);
    return {key: w.id, label: p.date, ord: p.ord, walks: [w.id]};
  });
  const buckets = [];
  ws.forEach(w => {
    const k = TLG_ZOOM === 'week'
      ? _tlgFmt(_tlgMonday(w.date))
      : `${w.date.getFullYear()}-${w.date.getMonth()}`;
    let b = buckets.find(x => x.key === k);
    if(!b){
      const p = _p(w.date);
      buckets.push(b = {key: k, walks: [], label: p.date, ord: p.ord});
    }
    b.walks.push(w.id);
  });
  return buckets;
}

/* Columns: every scoped task, in the order the rail lists them — narrowed
   to whatever the rail has selected. The rail is this view's filter: pick a
   group and the grid is that group's tasks, pick a task and it is that one
   task's history down the page. Clicking SCOPE puts them all back. */
function _tlgTasks(){
  if(typeof TASKS === 'undefined' || !TASKS.length) return [];
  const rooms = (typeof ROOMS !== 'undefined' && ROOMS.length) ? ROOMS : [...new Set(TASKS.map(t => t.room))];
  const all = [];
  rooms.forEach(r => TASKS.filter(t => t.room === r).forEach(t => all.push(t)));
  TASKS.forEach(t => { if(all.indexOf(t) === -1) all.push(t); });
  const sel = _tlgScope();
  let out = all;
  if(sel.kind === 'task') out = all.filter(t => t.id === sel.id);
  else if(sel.kind === 'group') out = all.filter(t => sel.ids.has(t.id));
  /* "With media only" is a property of the Media tab, not of the gallery,
     so the timeline honours it too — it had been listing every task in
     the scope, including the ones with nothing to show, which is a column
     of empty cells all the way down. A task picked in the rail always
     stays, or choosing it would empty the view you chose it from. */
  if(typeof pmShowAll !== 'undefined' && !pmShowAll && sel.kind !== 'task'){
    const hasMedia = t => (typeof PHOTOS !== 'undefined')
      && PHOTOS.some(p => p.kind === 'task' && p.task === t.code);
    const kept = out.filter(hasMedia);
    if(kept.length) out = kept;
  }
  return out;
}
/* What the rail is pointing at. Groups are resolved through groupTasks so a
   contractor grouping filters by contractor the same way a room grouping
   filters by room — the key means whatever the rail currently groups by. */
function _tlgScope(){
  if(typeof selId !== 'undefined' && selId){
    const t = TASKS.find(x => x.id === selId);
    if(t) return {kind: 'task', id: t.id, label: t.name};
  }
  if(typeof selGroupKey !== 'undefined' && selGroupKey){
    const gs = (typeof groupTasks === 'function') ? groupTasks(TASKS) : [];
    const g = gs.find(x => x.key === selGroupKey);
    if(g) return {kind: 'group', ids: new Set(g.items.map(t => t.id)), label: g.name || selGroupKey};
    return {kind: 'group', ids: new Set(TASKS.filter(t => t.room === selGroupKey).map(t => t.id)), label: selGroupKey};
  }
  return {kind: 'scope', label: 'All scoped tasks'};
}

/* Where a task stands now, in work vocabulary. The row helper answers a
   different question per stage (it reads closeout as a review), and this
   view is always about the work itself. */
function _tlgNow(t){
  if(t.editRequested || t.status === 'in_review') return 'needs_rework';
  if(t.status === 'complete' || t.status === 'in_progress' || t.status === 'needs_rework' || t.status === 'not_started') return t.status;
  return (typeof _pgdRowCompleteness === 'function' && _pgdRowCompleteness(t) === 'ready') ? 'in_progress' : 'not_started';
}
/* What each walk recorded for this task, ending at where it stands now.
   Derived rather than stored: the seed has no status history, and inventing
   one per render would make the grid tell a different story every paint.
   Hashing the task code keeps it fixed across reloads, the same rule the
   seeded photo counts follow. */
function _tlgHistory(t){
  const ids = _tlgWalks().map(w => w.id).reverse();   // oldest first
  const h = {};
  const now = _tlgNow(t);
  if(!ids.length || now === 'not_started') return h;
  const seed = _tlgHash(t.code || ('t' + t.id));
  const start = seed % Math.max(1, ids.length - 1);   // when work first showed up
  const rework = (seed % 5 === 0) ? Math.min(ids.length - 1, start + 1) : -1;
  for(let i = start; i < ids.length; i++){
    h[ids[i]] = (i === ids.length - 1) ? now : (i === rework ? 'needs_rework' : 'in_progress');
  }
  return h;
}
const _TLG_STCLS = {not_started:'s-notstarted', in_progress:'s-inprogress', needs_rework:'s-rework', complete:'s-complete'};
function _tlgStLabel(k){ return (typeof STATUS !== 'undefined' && STATUS[k]) ? STATUS[k].label : k; }
function _tlgStHtml(k, cls){
  if(!k) return '';
  return `<span class="${cls || 'tlg-st'} ${_TLG_STCLS[k] || ''}">${esc(_tlgStLabel(k))}</span>`;
}

function _tlgPhotos(t, walkIds){
  if(typeof PHOTOS === 'undefined') return [];
  return PHOTOS.filter(p => p.kind === 'task' && p.task === t.code && walkIds.indexOf(p.walk) !== -1);
}
function _tlgPostsFor(t){ return TLG_POSTS.filter(u => u.taskId === t.id); }

/* A tan frame from the photo's own seed, the same placeholder the reels
   use, so a picture in the grid and the same picture in a reel match. */
function _tlgShot(seed){
  const h = _tlgHash('tlg' + seed), hh = 30 + (h % 12), sa = 8 + (h % 8), l = 62 + (h % 18);
  return `linear-gradient(155deg,hsl(${hh} ${sa + 4}% ${l + 8}%) 0%,hsl(${hh + 3} ${sa}% ${l}%) 58%,hsl(${hh + 6} ${Math.max(4, sa - 2)}% ${Math.max(38, l - 12)}%) 100%)`;
}

const _TLG_NOPHOTO_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5.5h17v13h-17z"/><path d="M3.5 18.5 9 12l4 4.5"/><path d="m3 3 18 18"/></svg>';
const _TLG_PLUS_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

/* The header row is the scope's own hierarchy, not a flat list of tasks:
   the whole scan first, then each group, then that group's tasks. A group
   carries its own photos — room shots that belong to no single task — so
   it earns a column rather than only a heading. */
let TLG_SHUT_GRP = {};
function tlgToggleGrp(key){
  if(TLG_SHUT_GRP[key]) delete TLG_SHUT_GRP[key]; else TLG_SHUT_GRP[key] = true;
  renderProgressTimeline();
}
function _tlgCols(){
  const tasks = _tlgTasks();
  const cols = [{kind:'scope', key:'scope', name:'Scope', eyebrow:'Whole scan'}];
  const rooms = [];
  tasks.forEach(t => { if(rooms.indexOf(t.room) === -1) rooms.push(t.room); });
  rooms.forEach(r => {
    const key = 'g:' + r;
    const shut = !!TLG_SHUT_GRP[key];
    const kids = tasks.filter(t => t.room === r);
    cols.push({kind:'group', key, name:r, eyebrow:'Group', room:r, shut, n:kids.length});
    if(!shut) kids.forEach(t => cols.push({kind:'task', key:'t:' + t.id, name:t.name, eyebrow:r, t}));
  });
  return cols;
}
/* One cell, whatever the column is. A scope column reads the property's
   own photos, a group column the room's, a task column the task's — the
   three live side by side in PHOTOS under different `kind`s. */
function _tlgColPhotos(col, walkIds){
  if(typeof PHOTOS === 'undefined') return [];
  const inWalk = p => walkIds.indexOf(p.walk) !== -1;
  if(col.kind === 'scope')  return PHOTOS.filter(p => (p.kind === 'scope' || p.kind === 'curbside') && inWalk(p));
  if(col.kind === 'group')  return PHOTOS.filter(p => p.kind === 'group' && p.room === col.room && inWalk(p));
  return _tlgPhotos(col.t, walkIds);
}
function _tlgColCellHtml(col, row){
  if(col.kind === 'task') return _tlgCellHtml(col.t, row);
  const photos = _tlgColPhotos(col, row.walks);
  /* Scope and group columns take no update — an update is posted against a
     task — so today's cell says what it has, not what it is missing. */
  if(row.key === '__today'){
    return `<div class="tlg-cell"><div class="tlg-none">—</div></div>`;
  }
  if(photos.length){
    return `<div class="tlg-cell">
      <button type="button" class="tlg-tile" style="background:${_tlgShot(photos[0].seed)}"
        onclick="${col.kind === 'group'
          ? `openPhotoManager('group','${esc(col.room)}')`
          : `openPhotoManager('scope')`}" title="${esc(col.name)} · ${esc(row.label)}">
        ${photos.length > 1 ? `<span class="tlg-tile-n">${photos.length} photos</span>` : ''}</button></div>`;
  }
  return `<div class="tlg-cell"><div class="tlg-none">No photos</div></div>`;
}
function _tlgCellHtml(t, row){
  if(row.key === '__today'){
    const posts = _tlgPostsFor(t);
    if(!posts.length){
      return `<div class="tlg-cell"><button type="button" class="tlg-add" onclick="tlgOpenUpdate(${t.id})"
        title="Add an update to ${esc(t.name)}">${_TLG_PLUS_ICO}Add update</button></div>`;
    }
    const n = posts.reduce((s, u) => s + (u.photos || 0), 0);
    const st = posts[0].status;
    const body = n
      ? `<button type="button" class="tlg-tile" style="background:${_tlgShot(t.id * 7 + 3)}"
           onclick="tlgOpenPhotos(${t.id})" title="${esc(t.name)} · today">
           ${n > 1 ? `<span class="tlg-tile-n">${n} photos</span>` : ''}</button>`
      : `<div class="tlg-nophoto">${_TLG_NOPHOTO_ICO}No photos added</div>`;
    return `<div class="tlg-cell">${body}${_tlgStHtml(st)}</div>`;
  }
  const photos = _tlgPhotos(t, row.walks);
  const hist = _tlgHistory(t);
  let st = '';
  for(let i = 0; i < row.walks.length; i++){ if(hist[row.walks[i]]){ st = hist[row.walks[i]]; break; } }
  if(photos.length){
    return `<div class="tlg-cell">
      <button type="button" class="tlg-tile" style="background:${_tlgShot(photos[0].seed)}"
        onclick="tlgOpenPhotos(${t.id})" title="${esc(t.name)} · ${esc(row.label)}">
        ${photos.length > 1 ? `<span class="tlg-tile-n">${photos.length} photos</span>` : ''}</button>
      ${_tlgStHtml(st)}</div>`;
  }
  if(st){
    return `<div class="tlg-cell"><div class="tlg-nophoto">${_TLG_NOPHOTO_ICO}No photos added</div>${_tlgStHtml(st)}</div>`;
  }
  return `<div class="tlg-cell"><div class="tlg-none">No update added</div></div>`;
}

function _tlgRowColCount(row, cols){
  if(row.key === '__today') return TLG_POSTS.reduce((s, u) => s + (u.photos || 0), 0);
  return cols.reduce((n, c) => n + _tlgColPhotos(c, row.walks).length, 0);
}
function _tlgRowPhotoCount(row, tasks){
  if(row.key === '__today') return TLG_POSTS.reduce((s, u) => s + (u.photos || 0), 0);
  return tasks.reduce((s, t) => s + _tlgPhotos(t, row.walks).length, 0);
}

function renderProgressTimeline(){
  const body = document.getElementById('workBody');
  if(!body) return;
  if(typeof seedPhotos === 'function' && typeof PHOTOS !== 'undefined' && !PHOTOS.length) seedPhotos();
  const cols = _tlgCols();
  const tasks = _tlgTasks();
  const sel = _tlgScope();
  const hdr = `<div class="tlg-hdr">
    <div class="tlg-hdr-l"><b>${esc(sel.label)}</b><span class="tlg-hdr-n">${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}</span></div>
  </div>`;
  if(!tasks.length){
    body.innerHTML = `<div class="tlg-root">${hdr}<div class="tlg-scroll"><div class="tlg-grid is-empty">Nothing is scoped yet, so there is no progress to show.</div></div></div>`;
    return;
  }
  const rows = [{key: '__today', label: 'Today', walks: []}].concat(_tlgRows());
  if(!TLG_SHUT_SET[TLG_ZOOM]){
    TLG_SHUT_SET[TLG_ZOOM] = true;
    rows.slice(3).forEach(r => { TLG_SHUT[r.key] = true; });
  }
  const rh = (typeof MEDIA_BIG !== 'undefined' && MEDIA_BIG) ? 208 : 112;
  const rowH = Math.round(rh) + 25, tile = Math.round(rh * 4 / 3);
  const grpCar = '<svg class="tlg-th-car" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>';
  const heads = cols.map(c => {
    if(c.kind === 'task'){
      const meta = _tlgNow(c.t);
      return `<div class="tlg-th"><div class="tlg-th-card">
        <span class="tlg-th-grp">${esc(c.eyebrow)}</span>
        <span class="tlg-th-name">${esc(c.name)}</span>
        <span class="tlg-th-sub">${esc(c.t.gc || 'Unassigned')}</span>
        <span class="tlg-th-st">${_tlgStHtml(meta, 'tlg-st tlg-st-bare')}</span>
      </div></div>`;
    }
    /* Scope and group columns are headings you can act on, not task cards:
       the group's chevron folds its tasks away so a scan of ten rooms is
       ten columns instead of sixty. */
    const act = c.kind === 'group'
      ? ` onclick="tlgToggleGrp('${esc(c.key)}')" title="${c.shut ? 'Show' : 'Hide'} the ${esc(c.name)} tasks"`
      : '';
    return `<div class="tlg-th"><${c.kind === 'group' ? 'button type="button"' : 'div'}
        class="tlg-th-card tlg-th-${esc(c.kind)}${c.shut ? ' is-shut' : ''}"${act}>
        <span class="tlg-th-grp">${esc(c.eyebrow)}</span>
        <span class="tlg-th-name">${esc(c.name)}</span>
        ${c.kind === 'group' ? `<span class="tlg-th-sub">${c.n} ${c.n === 1 ? 'task' : 'tasks'}</span>${grpCar}` : ''}
      </${c.kind === 'group' ? 'button' : 'div'}></div>`;
  }).join('');
  const car = '<svg class="tlg-date-car" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>';
  /* The date is a band across the whole grid, not a column down its left
     edge. A fixed first column cost 168px on every screen and repeated
     the one fact the band states once. */
  const bodyRows = rows.map(row => {
    const n = _tlgRowColCount(row, cols);
    const shut = !!TLG_SHUT[row.key];
    const count = n ? n + (n === 1 ? ' photo' : ' photos') : 'No photos';
    const band = `<button type="button" class="tlg-band${row.key === '__today' ? ' is-today' : ''}${shut ? ' is-shut' : ''}"
      aria-expanded="${!shut}" onclick="tlgToggleRow('${String(row.key).replace(/'/g, "\\'")}')"
      title="${shut ? 'Show' : 'Hide'} ${esc(row.label)}"><span class="tlg-band-in">${car}
      ${row.ord ? `<span class="tlg-band-ord">${esc(row.ord)}</span>` : ''}
      <span class="tlg-band-d">${esc(row.label)}</span><span class="tlg-band-n">${esc(count)}</span></span></button>`;
    return band + (shut ? '' : cols.map(c => _tlgColCellHtml(c, row)).join(''));
  }).join('');
  body.innerHTML = `<div class="tlg-root">${hdr}
    <div class="tlg-scroll">
      <div class="tlg-grid is-banded" style="--tlg-n:${cols.length};--tlg-colw:${tile + 24}px;--tlg-rowh:${rowH}px">
        ${heads}${bodyRows}
      </div>
    </div>
  </div>`;
}
function tlgSetZoom(z){ TLG_ZOOM = z; renderProgressTimeline(); }
/* Collapsing is per row and per zoom: the keys are the row's own, so
   switching to Month and back doesn't inherit a week's state. */
function tlgToggleRow(key){ if(TLG_SHUT[key]) delete TLG_SHUT[key]; else TLG_SHUT[key] = true; renderProgressTimeline(); }
/* The grid shows one photo per cell; everything that day is in the gallery. */
function tlgOpenPhotos(tid){
  if(typeof openPhotoManager === 'function') openPhotoManager('task', tid);
}

/* ── Add update ───────────────────────────────────────────────────────
   Today's row takes input: a status, a note, and photos. It writes the
   same USER_EVENTS record the task's own composer writes, so an update
   posted here shows up in that task's activity too. */
function tlgOpenUpdate(tid){
  const t = TASKS.find(x => x.id === tid); if(!t) return;
  TLG_DRAFT = {taskId: tid, status: _tlgNow(t), note: '', photos: 0};
  _tlgPaintModal();
}
function tlgCloseUpdate(){
  TLG_DRAFT = null;
  const el = document.getElementById('tlgScrim'); if(el) el.remove();
}
function tlgDraftStatus(k){ if(TLG_DRAFT){ TLG_DRAFT.status = k; _tlgPaintModal(); } }
function tlgDraftNote(v){ if(TLG_DRAFT) TLG_DRAFT.note = v; }
function tlgDraftPhotos(){
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.onchange = () => {
    const n = (inp.files || []).length;
    inp.remove();
    if(!n || !TLG_DRAFT) return;
    TLG_DRAFT.photos += n;
    _tlgPaintModal();
  };
  inp.click();
}
function _tlgPaintModal(){
  const d = TLG_DRAFT; if(!d) return;
  const t = TASKS.find(x => x.id === d.taskId); if(!t) return;
  let el = document.getElementById('tlgScrim');
  if(!el){
    el = document.createElement('div');
    el.id = 'tlgScrim'; el.className = 'tlg-scrim';
    el.onclick = ev => { if(ev.target === el) tlgCloseUpdate(); };
    document.body.appendChild(el);
  }
  const btns = ['not_started','in_progress','needs_rework','complete'].map(k =>
    `<button type="button" class="${d.status === k ? 'on' : ''}" onclick="tlgDraftStatus('${k}')">
      ${_tlgStHtml(k, 'tlg-st tlg-st-bare')}</button>`).join('');
  el.innerHTML = `<div class="tlg-modal" role="dialog" aria-label="Add update">
    <div class="tlg-modal-hd"><b>${esc(t.name)}</b><span>${esc(t.room || '')} · today</span></div>
    <div class="tlg-modal-bd">
      <div><span class="tlg-lbl">Status</span><div class="tlg-sts">${btns}</div></div>
      <div><span class="tlg-lbl">Note</span>
        <textarea placeholder="What happened on this task today?" oninput="tlgDraftNote(this.value)">${esc(d.note)}</textarea></div>
    </div>
    <div class="tlg-modal-ft">
      <button class="sec-mod-add" onclick="tlgDraftPhotos()">Add photos</button>
      <span class="tlg-count">${d.photos ? d.photos + (d.photos === 1 ? ' photo' : ' photos') : 'No photos'}</span>
      <span class="tlg-right">
        <button class="sec-mod-add" onclick="tlgCloseUpdate()">Cancel</button>
        <button class="btn-primary" onclick="tlgPostUpdate()">Post update</button>
      </span>
    </div>
  </div>`;
}
function tlgPostUpdate(){
  const d = TLG_DRAFT; if(!d) return;
  const t = TASKS.find(x => x.id === d.taskId); if(!t) return;
  const note = (d.note || '').trim();
  const changed = d.status && d.status !== _tlgNow(t);
  if(!note && !d.photos && !changed){
    if(typeof toast === 'function') toast('Set a status, add a note, or attach a photo first');
    return;
  }
  const was = t.status;
  if(changed){
    t.status = d.status;
    if(d.status !== 'not_started' && Array.isArray(t.flags)) t.flags = t.flags.filter(f => f !== 'missing');
  }
  TLG_POSTS.unshift({taskId: t.id, status: d.status, note, photos: d.photos, at: Date.now()});
  /* Same shape the task composer writes, so the task's own activity feed
     carries it without knowing where it came from. */
  if(typeof USER_EVENTS !== 'undefined'){
    if(!USER_EVENTS[t.id]) USER_EVENTS[t.id] = [];
    USER_EVENTS[t.id].unshift({
      id: `tlg-${Date.now()}`, daysAgo: 0, kind: 'progress', ev: changed ? 'status' : 'note',
      person: {who: 'You', role: 'Admin'}, note, photoCount: d.photos,
      status: d.status, statusFrom: changed ? was : undefined,
    });
  }
  tlgCloseUpdate();
  if(typeof renderAll === 'function') renderAll(); else renderProgressTimeline();
  if(typeof toast === 'function') toast(`Update posted to ${t.name}`);
}
/* The ported block's only outside helper. */
function plusSVG(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M6 2v8M2 6h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`; }

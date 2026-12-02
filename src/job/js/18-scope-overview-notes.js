/* ── Whole-scope overview ────────────────────────────────────────────
   Every task in the scope on one page, still organised by group. Each
   group gets its own name as the section header — the group page's
   generic "Tasks in this group" caption only makes sense when you're
   already inside one group; here it would repeat down the page and tell
   you nothing. Rows reuse _pgdTaskRowHtml so they're identical to the
   group page's, and group headers drill into that group.

   Tasks come from visibleTasks() rather than TASKS so the page always
   agrees with the sidebar the user is reading it next to (an active
   filter hides the same rows in both). */
/* ── Scope-level sources ──────────────────────────────────────────────
   Every note in the project, newest first, however it was filed: the user's
   own, each room's, and each task's. */
/* Stamps each note with where it came from as it collects. The pools know
   the room and the task at the moment they're read and were throwing that
   away — so from the scope drawer every seeded note arrived anonymous, and
   "General notes about the space" gave no clue which space. */
function _stampSrc(notes, src){
  return (notes || []).map(n => Object.assign({}, n, {src: n.src || src}));
}

/* Notes written about the job itself — access, scheduling, the owner's
   standing instructions. Seeded, because the prototype has no other way
   for one to exist and an empty module teaches nothing. */
function jobNotes(){
  return [
    {who:'T. Oyelaran', role:'Project manager', hidden:true, when:'Apr 20 \u00b7 8:05a',
     body:'Owner wants every room photographed before and after, not just the ones with work. Added to the capture list.'},
    {who:'A. Novak', role:'Project manager', hidden:false, when:'Apr 18 \u00b7 4:10p',
     body:'Lockbox code is on the property record \u2014 do not post it in a task note. Crews can call the office if it fails.'},
    {who:'M. Abbott', role:'Field manager', hidden:false, when:'Apr 16 \u00b7 11:20a',
     body:'Resident is on site weekdays until noon. Schedule anything loud for the afternoon.'},
  ];
}
/* The job level, and only the job level. This used to sweep up every note
   in the project — every room's and every task's — so the scope module was
   a feed of the whole job rather than the scope's own notes, and the same
   note appeared here and again on the task it belonged to. Each level
   carries its own now; the drawer is still where you read all of them. */
function scopeNotesPool(){
  const mine = (typeof USER_NOTES !== 'undefined' && USER_NOTES['scope'])
    ? USER_NOTES['scope'] : [];
  return [...mine, ...jobNotes()];
}
/* The drawer, opened against the whole project. dwCtx gains a third type;
   everything that branches on it already treats non-task as group-shaped,
   which is the right default for scope too. */
function openScopeDrawer(tab){
  dwCtx = {type:'scope'};
  dwSetAnchor(dwCtx);
  // Only one level is on offer here, so the composer starts on it rather
  // than carrying 'task' in from whatever drawer was open last.
  if(typeof dwNoteLevel !== 'undefined') dwNoteLevel = 'scope';
  dwNoteLevel = 'scope';   // opened from the scope — default the note to it
  dwNoteResetEditState();
  dwNoteHidden = true;
  dwActiveTab = tab || 'notes';
  /* Counted by where the notes live, not how many tasks exist — this is a
     note list, so "11 tasks" was describing the wrong thing. */
  const _pool = (typeof scopeNotesPool === 'function') ? scopeNotesPool() : [];
  const _grpN = _pool.filter(x => x.src && x.src.kind === 'group').length;
  const _tskN = _pool.filter(x => x.src && x.src.kind === 'task').length;
  document.getElementById('dwTask').textContent = 'Scope';
  document.getElementById('dwTitle').textContent = 'All scope notes';
  /* No count line. It tallied how many groups and tasks had notes, which
     is a fact about the list you are about to read rather than something
     you act on — and it sat where the crumb trail sits on every other
     drawer, so the scope one looked like it had a different header. */
  const _sub = document.getElementById('dwSub');
  if(_sub) _sub.textContent = '';
  document.getElementById('drawer').classList.add('open');
  dwTab(dwActiveTab);
}
/* Activity across the whole project, rolled up by group. A scope entry that
   listed all sixteen task names wouldn't be a summary of anything. */
function _pgdScopeActivity(){
  const byKey = new Map();
  const out = [];
  const rooms = [...new Set(TASKS.map(t => t.room))];
  rooms.forEach(room => {
    const items = TASKS.filter(t => t.room === room);
    (typeof _pgdGroupActivity === 'function' ? _pgdGroupActivity({key:room, items}) : [])
      .forEach(e => {
        const key = `${e.type}|${e.label}|${e.when}`;
        const seen = byKey.get(key);
        if(seen){ if(!seen.groups.includes(room)) seen.groups.push(room); return; }
        const entry = {...e, groups: e.tasks && e.tasks.length ? [room] : []};
        byKey.set(key, entry);
        out.push(entry);
      });
  });
  return out
    .map((r, i) => ({r, i, t: Date.parse(r.when)}))
    .sort((a, b) => {
      if(isNaN(a.t) && isNaN(b.t)) return a.i - b.i;
      if(isNaN(a.t)) return -1;
      if(isNaN(b.t)) return 1;
      return a.t - b.t || a.i - b.i;
    })
    .map(x => x.r);
}
function _pgdScopeActivityHtml(){
  /* Off for now. Every event it showed belongs to a task, and the scope page
     already lists the groups those tasks sit in — this was a third copy of
     the same history, one level further from where anything is done. */
  return '';
}
function _pgdScopeActivityHtmlUnused(){
  const rows = _pgdScopeActivity().slice().reverse();
  if(!rows.length){
    return `<div class="pgd-details-sec sec-taskact">
      <div class="pgd-sec-hd"><div class="pgd-details-title">Scope activity</div></div>
      <div class="pgd-photos-empty">No activity yet</div>
    </div>`;
  }
  const cap = 8;
  const shown = pgdActAllOpen ? rows : rows.slice(0, cap);
  const card = r => {
    const g = r.groups || [];
    const names = g.length
      ? `<div class="sec-taskact-tasks">${g.length > 1 ? `<span class="sec-taskact-n">${g.length} groups</span>` : ''}${esc(g.join(', '))}</div>`
      : '';
    return `<li class="sec-taskact-row${r.tone ? ' is-' + r.tone : ''} ${actRowCls(r)}">
      ${actMarkHtml(r)}
      <div class="sec-taskact-card">
        <div class="sec-taskact-main">
          <div class="sec-taskact-label">${r.label}</div>
          ${names}
        </div>
        <div class="sec-taskact-meta">
          <div class="sec-taskact-when">${esc(r.when)}</div>
          <div class="sec-taskact-who">${esc(r.who)}</div>
        </div>
      </div>
    </li>`;
  };
  const more = rows.length > cap
    ? `<button class="sec-mod-add pgd-act-more" onclick="event.stopPropagation();pgdActToggleAll()">${
        pgdActAllOpen ? 'Show less' : `Show all ${rows.length}`}</button>`
    : '';
  return `<div class="pgd-details-sec sec-taskact">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Scope activity</div>
      <div class="pgd-sec-hd-r">${more}</div>
    </div>
    <ol class="sec-taskact-list">${shown.map(card).join('')}</ol>
  </div>`;
}
/* The notes module, scope-scoped. Same shape as the group's — a preview of
   the latest, a count that opens the drawer. */

/* ── Notes, sticky ───────────────────────────────────────────────────
   Notes are the one module people read while doing something else, so it
   travels with the page: parked under the media bar, collapsed to a single
   line, with a stepper so the rest of the pile is reachable without the
   drawer. At rest it looks exactly as it did.

   Whose notes, at group and scope level: the newest note anywhere at this
   level by default, and the clicked task's newest note once a row is
   picked — because once you're reading a row, that's the note you want. */
let PGD_NOTE_TASK = null;    // task id whose notes the module is showing
let NOTE_IDX = 0;            // position in the pool the stepper is on
function _taskNotePool(t){
  if(!t) return [];
  const mine = (typeof USER_NOTES !== 'undefined' && USER_NOTES['task:' + t.id])
    ? USER_NOTES['task:' + t.id] : [];
  const seeded = (typeof taskNotes === 'function') ? (taskNotes(t) || []).slice().reverse() : [];
  return [...mine, ...seeded];
}
function _noteTaskObj(){
  if(PGD_NOTE_TASK == null) return null;
  return (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === PGD_NOTE_TASK) : null;
}
function noteSetTask(id){
  PGD_NOTE_TASK = (PGD_NOTE_TASK === id) ? null : id;
  NOTE_IDX = 0;
  _notesRepaint();
}
function noteStep(d){
  NOTE_IDX = NOTE_IDX + d;
  _notesRepaint();
}
/* Repaint the notes module alone. A full renderAll would rebuild the task
   table under the cursor and throw away the scroll position, which is the
   one thing a module you read while scrolling must not do. */
function _notesRepaint(){
  const box = document.querySelector('.sec-tasknotes.pgd-groupnotes');
  if(!box || typeof _notesLast !== 'object' || !_notesLast) return;
  const fresh = notesModuleHtml(_notesLast);
  const tmp = document.createElement('div');
  tmp.innerHTML = fresh;
  box.replaceWith(tmp.firstElementChild);
  if(typeof _reelPinKick === 'function') _reelPinKick();
}
let _notesLast = null;

function _notePopHtml(nte){
  return `<span class="note-pop" role="tooltip">
    <span class="note-pop-hd">${esc(nte.who || 'Someone')}${nte.when ? ' &middot; ' + esc(nte.when) : ''}</span>
    <span class="note-pop-body">${esc(nte.body || '')}</span>
  </span>`;
}
/* One note has one shape. The module used to build its own card — a
   different border, a different byline order, the visibility spelled as a
   word in the middle of the name line — so the same note read two ways
   depending on where you met it. This is the drawer's note, minus the
   controls that only make sense inside the drawer. */
function noteRowHtml(n, clickable){
  if(!n) return '';
  const visKnown = Object.prototype.hasOwnProperty.call(n, 'hidden');
  const visCls = visKnown ? (n.hidden ? ' is-internal' : ' is-external') : '';
  /* No role chip. The drawer does not carry one, and matching it is the
     whole point of this renderer. */
  const go = clickable
    ? ` class="dw-note${visCls} is-open" role="button" tabindex="0" title="Open in notes"
        onclick="event.stopPropagation();noteOpenInDrawer()"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}"`
    : ` class="dw-note${visCls}"`;
  return `<div${go}>
    <div class="dw-note-meta">
      <span class="dw-note-who">${esc(n.who || 'Someone')}</span>
      <span class="dw-note-when">${esc(n.when || '')}</span>
    </div>
    <div class="dw-note-body">${esc(n.body || '')}</div>${
      (typeof _noteTagsHtml === 'function') ? _noteTagsHtml(n) : ''}</div>`;
}
/* The row's own note: one line that wraps, not a card. A card inside an
   open row cost four lines of vertical space per note in a table whose
   whole point is density — and the row below it is already a tan band, so
   a bordered box on top of one read as a second table rather than another
   row of this one. Byline, time and visibility run inline ahead of the
   note and the note flows past them. */
function noteLineHtml(n, taskId){
  if(!n) return '';
  const visKnown = Object.prototype.hasOwnProperty.call(n, 'hidden');
  const cls = visKnown ? (n.hidden ? ' is-internal' : ' is-external') : '';
  const tag = visKnown
    ? `<span class="dw-note-vis-tag ${n.hidden ? 'is-internal' : 'is-external'}">${n.hidden ? 'Internal' : 'External'}</span>`
    : '';
  /* The row shows the note; the drawer is where you reply to it, edit it
     or read the rest of the thread. A note you can read but not act on is
     a dead end, and the row has no space to be anything else. */
  const go = (taskId != null)
    ? ` role="button" tabindex="0" title="Open in notes"
        onclick="event.stopPropagation();openDrawer(${taskId},'notes')"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}"` : '';
  return `<div class="pgd-tk-note${cls}"${go}>`
    + `<span class="pgd-tk-note-by">${esc(n.who || 'Someone')}</span>`
    + `<span class="pgd-tk-note-when">${esc(n.when || '')}</span>${tag}`
    + `<span class="pgd-tk-note-txt">${esc(n.body || '')}</span></div>`;
}
function _noteCardHtml(nte, lead){
  void lead;
  return noteRowHtml(nte, true);
}
/* ── The module's note opens in the drawer ───────────────────────────
   The module shows one note at a time out of a pile; the drawer is the
   pile. Clicking the one you are reading should land you on it there,
   not at the top of a list you then have to search for it in. */
let _noteSeek = null;
function noteOpenInDrawer(){
  const cfg = (typeof _notesLast !== 'undefined') ? _notesLast : null;
  if(!cfg) return;
  const pool = cfg.pool || [];
  const n = pool[NOTE_IDX];
  /* Matched on what it says rather than an id, because the seeded notes
     have none — the drawer rebuilds its rows from the same pools, so the
     body is a reliable handle within one list. */
  if(n) _noteSeek = String(n.body || '').slice(0, 60);
  if(cfg.openAction){
    try { (new Function(cfg.openAction))(); } catch(e){ return; }
  }
  _noteSeekApply();
}
function _noteSeekApply(){
  if(!_noteSeek) return;
  let tries = 0;
  const go = () => {
    const rows = [...document.querySelectorAll('.dw-notes-list .dw-note')];
    const hit = rows.find(r => {
      const b = r.querySelector('.dw-note-body');
      return b && b.textContent.trim().slice(0, 60) === _noteSeek;
    });
    if(!hit){ if(++tries < 16){ requestAnimationFrame(go); return; } _noteSeek = null; return; }
    const sc = _scrollParentOf(hit);
    if(sc){
      const r = hit.getBoundingClientRect(), sr = sc.getBoundingClientRect();
      sc.scrollTop += (r.top - sr.top) - 12;
    }else{
      hit.scrollIntoView({block:'center'});
    }
    hit.classList.add('is-sought');
    setTimeout(() => hit.classList.remove('is-sought'), 1600);
    _noteSeek = null;
  };
  requestAnimationFrame(go);
}

/* cfg: {level, pool, openAction, emptyText} */
function notesModuleHtml(cfg){
  _notesLast = cfg;
  /* Scope notes and group notes. A task's notes live on the task now —
     inside its expanded row, next to the work they are about — so the
     module no longer re-points itself at whichever row you clicked. */
  const selTask = null;
  const pool = cfg.pool || [];
  const n = pool.length;
  if(NOTE_IDX > n - 1) NOTE_IDX = 0;
  if(NOTE_IDX < 0) NOTE_IDX = Math.max(0, n - 1);
  const nte = pool[NOTE_IDX];
  const lead = selTask ? (selTask.name || '') : '';
  const countSuffix = n ? ` <span class="sec-mod-count is-static">${n}</span>` : '';
  /* The module is the same control at three levels, and the only thing
     that says which one you are looking at is its title. "Notes" on a
     group page and "Notes" on the scope page are the same word over two
     different piles. */
  const title = cfg.title || ({scope:'Scope notes', group:'Group notes', task:'Task notes'}[cfg.level]) || 'Notes';
  const scopeTag = selTask
    ? `<button class="note-scope" onclick="event.stopPropagation();noteSetTask(null)"
         data-tip="${esc(selTask.name)}"
         ><span class="note-scope-nm">${esc(selTask.name)}</span><span class="x">&times;</span></button>`
    : '';
  const stepper = n > 1
    ? `<div class="note-step">
        <button onclick="event.stopPropagation();noteStep(-1)" title="Previous note" aria-label="Previous note"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M6.5 1.5 3 5l3.5 3.5"/></svg></button>
        <span>${NOTE_IDX + 1}<i>/</i>${n}</span>
        <button onclick="event.stopPropagation();noteStep(1)" title="Next note" aria-label="Next note"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 1.5 7 5l-3.5 3.5"/></svg></button>
      </div>`
    : '';
  const addBtn = `<button class="sec-mod-add is-plus" onclick="event.stopPropagation();${cfg.openAction}"
    title="${n ? 'Open every note and add one' : 'Add the first note'}" aria-label="Add a note"
    ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`;
  /* The pinned line: who, the note itself on one line, the stepper. Enough
     to read the note and move through the pile; the rest is the drawer. */
  /* Parked, the note keeps the ground its card has — the tan says which
     kind of note you are looking at before you read the byline. */
  /* The module used to stick to the top of the pane and collapse into a
     one-line bar as you scrolled past it. Two presentations of one thing,
     a scroll listener to decide between them, and a module that moved
     while you were reading the table under it — it is an ordinary block
     in the stack now, and scrolls away like everything else. */
  return `<div class="pgd-hdr-box sec-tasknotes pgd-groupnotes">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">${esc(title)}${countSuffix}</div>
      <div class="pgd-sec-hd-r">${scopeTag}${stepper}${addBtn}</div>
    </div>
    ${nte ? _noteCardHtml(nte, lead) : `<div class="shop-notes-empty">${esc(cfg.emptyText || 'No notes yet.')}</div>`}
  </div>`;
}

function _scopeNotesHtml(){
  return notesModuleHtml({
    level: 'scope',
    pool: scopeNotesPool(),
    openAction: "openScopeDrawer('notes')",
    emptyText: 'No notes on this scope yet.',
  });
}

function _renderScopePageHtml(opts){
  opts = opts || {};
  const taskOnClick = opts.taskOnClick || 'selectTask';
  if(typeof seedPhotos === 'function' && (!PHOTOS || !PHOTOS.length)) seedPhotos();
  const tasks  = (typeof visibleTasks === 'function') ? visibleTasks() : TASKS;
  const groups = (typeof groupTasks === 'function') ? groupTasks(tasks) : [];
  if(!groups.length){
    return `<div class="pgd"><div class="pgd-tk-empty">
      ${TASKS.length ? 'No tasks match the current filter.' : 'Nothing in this scope yet.'}
    </div></div>`;
  }
  const byContractor = groupBy === 'contractor';
  const total       = tasks.reduce((s,t) => s + dollars(t.cost), 0);
  const contractors = new Set(tasks.map(t => t.gc).filter(Boolean));
  const rooms       = new Set(tasks.map(t => t.room).filter(Boolean));
  /* Counts what the current step is actually deciding. The set is the same
     one either way — _decisionSet is the reviewed set at Step 3 and the
     approved set at Step 4 — so counting `approved` directly reported
     approvals at a step where approving isn't on offer. */
  const nDecided    = (typeof _decisionSet === 'function')
    ? tasks.filter(t => _decisionSet().has(t.id)).length
    : tasks.filter(t => approved.has(t.id)).length;
  const decidedWord = (typeof _decisionWords === 'function')
    ? _decisionWords().past : 'approved';
  // Same override the sidebar rollup honours, so the scope total reads the
  // same in both places when the shell has pushed a version-specific number.
  const totalDisplay = (typeof __KAI_SCOPE_TOTAL_OVERRIDE !== 'undefined' && __KAI_SCOPE_TOTAL_OVERRIDE)
    ? __KAI_SCOPE_TOTAL_OVERRIDE : money(total);

  /* Photo strip — same tiles the group page uses (_pgdPhotoFigHtml), just
     widened to the whole scope: every group shot from the rooms currently
     in view, in sidebar order, then the project-level shots that aren't
     pinned to any one room. Rooms come from the visible tasks, so a filter
     that hides a room hides its photos too and the strip keeps agreeing
     with the sections below it. */
  const _roomOrder = (typeof ROOMS !== 'undefined' ? ROOMS : []).filter(r => rooms.has(r));
  // Anything the canonical ROOMS list doesn't know about still gets shown,
  // appended after the known rooms rather than dropped on the floor.
  const _extraRooms = [...rooms].filter(r => !_roomOrder.includes(r));
  const scopePhotos = _pmSortNewest([
    ..._roomOrder.concat(_extraRooms)
        .flatMap(r => (PHOTOS || []).filter(p => p.kind === 'group' && p.room === r)),
    ...(PHOTOS || []).filter(p => p.kind === 'scope'),
  ]);
  /* The walkthrough leads the scope reel, the same way each group's clip
     leads its own. */
  const _scopeVid = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(v => v.scope) : null;
  const _scopeVidTile = (_scopeVid && typeof _pgdVideoFigHtml === 'function')
    ? _pgdVideoFigHtml(_scopeVid, null) : '';
  const photoStripHtml = (scopePhotos.length || _scopeVidTile)
    /* The populated scope reel had no end tile and no drop target at all —
       task and group reels got both, this one was missed. */
    ? `<div class="pgd-photos" data-tdrop="scope">${tdropTileLeadHtml('scope')}${_scopeVidTile}${scopePhotos.map((p,i) => _pgdPhotoFigHtml(p, i, p.room || 'Property')).join('')}</div>`
    : `<div class="pgd-reel"><div class="pgd-photos" data-tdrop="scope">${tdropTileHtml('scope')}</div></div>`;

  /* Only groups that hold something. An empty group is a row that says
     "0 tasks · $0" and takes a click to confirm it is empty — the rail
     already lists every group, scoped or not. */
  const sections = groups.filter(g => g.items.length).map(g => {
    const n = g.items.length;
    const gCost = g.items.reduce((s,t) => s + dollars(t.cost), 0);
    const key = String(g.key).replace(/'/g, "\\'");
    const rows = g.items.map(t => _pgdTaskRowHtml(t, taskOnClick)).join('');
    return `<div class="pgd-details-sec">
      <div class="pgd-sec-hd fgrp-bar" data-fgrp="${esc(String(g.key))}" onclick="if(!event.target.closest('button,a,input'))kaiFocusGroup(this.dataset.fgrp)">
        <button class="pgd-scope-grp fgrp-link" onclick="event.stopPropagation();selectGroup(this.closest('[data-fgrp]').dataset.fgrp)" title="Open only ${esc(g.name)}">
          <span class="pgd-scope-grp-name">${groupDisplayName(key, g.name)}</span>
          <span class="pgd-scope-grp-go" aria-hidden="true">&rsaquo;</span>
        </button>
        ${(() => {
          /* The same census the rail gives a group, on the page where you
             are actually reading its rows. Tasks and money were the whole
             line; what has been gathered about the group was only in the
             rail, which is folded away as often as not. Zeroes are left
             out: a line reading "0 photos · 0 notes" spends two counts
             saying nothing happened. */
          const _ph = (typeof PHOTOS !== 'undefined')
            ? PHOTOS.filter(p => p.room === g.name && (p.kind === 'group' || p.kind === 'task')).length : 0;
          const _nt = (typeof groupNotesForRoom === 'function') ? groupNotesForRoom(g.name).length : 0;
          const dot = '<span class="pgd-scope-dot">&middot;</span>';
          const bits = [`${n} ${n === 1 ? 'task' : 'tasks'}`];
          /* Both counts open what they count, in the place built for
             reading it: photos in the media tab, notes in the drawer. */
          if(_ph) bits.push(`<button type="button" class="pgd-scope-grp-notes"
            onclick="event.stopPropagation();scopeGroupToMedia('${key}')"
            title="Open ${esc(g.name)} photos in Media"
            >${_ph} ${_ph === 1 ? 'photo' : 'photos'}</button>`);
          /* The one that opens something: a note count you cannot read is
             a tally rather than a way in. */
          if(_nt) bits.push(`<button type="button" class="pgd-scope-grp-notes"
            onclick="event.stopPropagation();openGroupDrawer('${key}','notes')"
            title="Read ${_nt} note${_nt === 1 ? '' : 's'} on ${esc(g.name)}"
            >${_nt} ${_nt === 1 ? 'note' : 'notes'}</button>`);
          /* Ink. The counts describe the group; the total is what the
             group costs, which is the one figure on the line anyone is
             looking for, and in the counts' grey it was the quietest
             thing on a row it should end. */
          { const _sq = (typeof grpSqftLabel === 'function') ? grpSqftLabel(g.name) : ''; if(_sq) bits.push(_sq); }
          bits.push(`<b class="pgd-scope-grp-amt">${money(gCost)}</b>`);
          return `<span class="pgd-scope-grp-meta">${bits.join(dot)}</span>`;
        })()}
      </div>
      <!-- Column headings only when there are rows to label. On an empty
           group they labelled nothing, so four headerless words sat under a
           group name for no reason. -->
      <div class="pgd-tk-list">${rows ? _pgdTaskHeadHtml() : ''}${rows}</div>
    </div>`;
  }).join('');

  return `<div class="pgd">
    <div class="pgd-hdr-box">
      <div class="sec-taskcard-hdr">
        <div class="sec-taskcard-hdr-l">
          <!-- Project name leads the title and the ID leads the meta line,
               matching the rail's scope bar so the two read as the same
               object seen twice. Both in ink: they identify the thing, where
               the counts beside them merely describe it. -->
          <div class="pgd-title"><span class="pgd-title-proj">${esc(PROJECT.name)}</span> Scope</div>
        </div>
        <div class="sec-taskcard-hdr-r">
          <span class="sec-taskcard-amt-line"><span class="sec-taskcard-amt">${totalDisplay}</span></span>
        </div>
      </div>
    </div>
    <div class="pgd-details-sec pgd-mediasec is-sticky"" style="--reel-pin-h:${REEL_H}px">
      <div class="pgd-sec-hd">
        <div class="pgd-details-title">Scope Media${mediaCountsHtml(scopePhotos.length, (typeof VIDEOS !== 'undefined' ? VIDEOS.filter(v => v.scope).length : 0))}</div>
        <div class="pgd-sec-hd-r">${reelWalkBarHtml()}<button class="sec-mod-add" onclick="event.stopPropagation();openPhotoManager('scope')" title="Open the media manager for this scope">Gallery</button></div>
      </div>
      <div class="pgd-media-row">
        <div class="pgd-media-side">
          <div class="pgd-media-ttl">${esc(PROJECT.name)} Scope</div>
          <div class="pgd-media-meta"><span class="amt">${esc(totalDisplay || '$0')}</span></div>
          <div class="pgd-media-act"><button class="sec-mod-add" onclick="event.stopPropagation();openPhotoManager('scope')" title="Open the media manager for this scope">Gallery</button>${reelWalkBarHtml()}</div>
        </div>
        <div class="pgd-media-reel">${photoStripHtml}</div>
      </div>
      ${_reelGripHtml()}
    </div>
    ${_scopeNotesHtml()}
    ${refModuleHtml('scope', null, _scopeRefVideos())}
    ${sections}
    ${_pgdScopeActivityHtml()}
  </div>`;
}

/* ── Group notes ─────────────────────────────────────────────────────
   Everything written anywhere in this group: the room's own notes, plus the
   notes on each of its tasks — seeded and user-added alike. One preview and
   a count, same as the task module; the drawer holds the rest.

   Ordering is best-effort. USER_NOTES is unshifted on save so it's genuinely
   newest-first, but the seeded pools carry display dates rather than
   sortable ones, so those are reversed (they're authored oldest-first) and
   appended. Good enough to put a real "most recent" at the top. */
/* opts.own: the group's own notes and nothing else. The module asks for
   that now — a task's notes belong to the task, and they are in its row
   two inches below. The drawer still asks for everything, which is the
   difference between a module that says "this group" and a drawer that
   says "this group and all its work". */
function _groupNotesPool(room, tasks, opts){
  const mine = [], seeded = [];
  /* Once the walkthrough is driving the scope, every note comes from a task
     Kai wrote. The seeded room pool would otherwise put a note on a group
     nothing has been read in yet. */
  const _v2gLive = (typeof V2G_LIVE !== 'undefined') && V2G_LIVE;
  /* roomNotes generates a note for any room it's asked about rather than
     reading a store, so deleting the data didn't stop one appearing — the
     rooms held empty for the demo have to be excluded at the source. */
  if(room && typeof ROOMS_EMPTY_AT_DRAFT !== 'undefined'
     && (typeof PROJ_MODE === 'undefined' || PROJ_MODE === 'draft')
     && ROOMS_EMPTY_AT_DRAFT.indexOf(room) !== -1) return [];
  /* Stamped here, where the task is in hand. Matching notes back to a task
     by body text afterwards attributed every copy of a shared seeded note to
     whichever task matched first — three tasks carrying the same line all
     came back labelled Cabinets. */
  /* The room's own notes get stamped too. They were coming through with no
     source at all, so once the group drawer started showing chips they were
     the only rows without one. */
  /* The walkthrough suppression was there because, with Kai writing the
     scope, every note in this pool came from a task — a seeded room note
     would have appeared on a group nothing had been read into yet. The
     module asks for the group's OWN notes now, and those are the room's
     notes by definition, so for that ask the suppression would leave the
     module permanently empty rather than merely quiet. */
  const _wantRoom = !!room && ((opts && opts.own) ? true : !_v2gLive);
  if(_wantRoom && typeof roomNotes === 'function'){
    seeded.push(...(roomNotes(room) || []).slice().reverse()
      .map(n => Object.assign({}, n, {src: n.src || {kind:'group', label:room}})));
  }
  if(opts && opts.own) return [...mine, ...seeded];
  (tasks || []).forEach(t => {
    const src = {kind:'task', id:t.id, label:t.name, group:t.room};
    if(typeof USER_NOTES !== 'undefined' && USER_NOTES['task:' + t.id]) mine.push(...USER_NOTES['task:' + t.id]);
    if(!(_v2gLive && t._v2g) && typeof taskNotes === 'function'){
      seeded.push(...(taskNotes(t) || []).slice().reverse()
        .map(n => Object.assign({}, n, {src: n.src || src})));
    }
  });
  return [...mine, ...seeded];
}
function _groupNotesAll(g){
  const room = (typeof groupBy !== 'undefined' && groupBy === 'contractor') ? null : (g && g.key);
  return _groupNotesPool(room, (g && g.items) ? g.items : [], {own:true});
}
/* The drawer opens on a room rather than a group object, so it rebuilds the
   same pool from the room. Tasks come from visibleTasks() — the same set the
   module counts — so the drawer can't list fewer notes than the count that
   sent you there. */
function groupNotesForRoom(room){
  const tasks = (typeof visibleTasks === 'function' ? visibleTasks() : (typeof TASKS !== 'undefined' ? TASKS : []))
    .filter(t => t.room === room);
  return _groupNotesPool(room, tasks);
}
/* A later walkthrough disagreed with something already on this task. It
   never overwrites — a human settled these values once. The banner states
   the disagreement in a line and holds the detail behind "more". */
/* ── One set of answers per kind of update ──────────────────────────────
   The bar at the top of a task and the row in the chat are two views of the
   same decision, so they offer the same buttons, with the same words, in the
   same order. They had drifted into three disagreements: the duplicate had
   two ways out in one place and three in the other, "Delete task" against
   "Delete", and the primary sat on the left in the chat and on the right in
   the bar. Reading the pair from here is what stops it happening again. */
function v2gCtaSet(kind){
  if(kind === 'dupe') return [{l:'Add', v:'keepdupe'}, {l:'Merge', v:'merge'}, {l:'Delete', v:'delete'}];
  if(kind === 'upd')  return [{l:'Got it', v:'seen'}];
  /* The button says what pressing it does. A task is added, so the word is
     Add — the same word the row's own question uses ("Add this task?") and
     the same one the duplicate offers, so one verb covers every row that
     puts a line into the scope. Apply is kept for a change to a line that
     already exists, where nothing is being added and a suggestion is being
     taken. Both verdicts are unchanged underneath; this is the label. */
  if(kind === 'new')  return [{l:'Add', v:'apply'}, {l:'Dismiss', v:'dismiss'}];
  return [{l:'Apply', v:'apply'}, {l:'Dismiss', v:'dismiss'}];
}
/* The bar's side of those verdicts. Every one hands off to the handler the
   chat already calls, so answering on either surface does the same thing. */
function v2gRecAct(id, verdict){
  const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === id) : null;
  if(!t) return;
  if(verdict === 'seen'      && typeof v2gNoteSeen    === 'function') return v2gNoteSeen(id);
  if(verdict === 'merge'     && typeof v2gDupeMerge   === 'function') return v2gDupeMerge(id);
  if(verdict === 'delete'    && typeof v2gDupeDelete  === 'function') return v2gDupeDelete(id);
  if(verdict === 'keepdupe'){
    if(t._v2gDupe) t._v2gDupe.done = 'kept';
    t._v2gTag = null;
    if(typeof v2gLogOutcome === 'function') v2gLogOutcome(id, 'Kept as its own task');
    if(typeof renderAll === 'function') renderAll();
    return;
  }
  if(t._v2gRec && !t._v2gRec.done){
    if(verdict === 'apply'   && typeof v2gRecApply   === 'function') return v2gRecApply(id);
    if(verdict === 'dismiss' && typeof v2gRecDismiss === 'function') return v2gRecDismiss(id);
  }
  /* A new task Kai wrote: applying is keeping it, dismissing takes it back
     off the scope — the same pair the chat row offers, and the same
     consequence, so the two cannot disagree about what is in the scope. */
  if(verdict === 'apply') return v2gNoteSeen(id);
  if(verdict === 'dismiss'){
    if(typeof PHOTOS !== 'undefined' && t.code){
      PHOTOS.filter(ph => ph.task === t.code).forEach(ph => { ph.kind = 'group'; ph.task = null; });
    }
    const i = TASKS.indexOf(t);
    if(i > -1) TASKS.splice(i, 1);
    if(typeof selId !== 'undefined' && selId === id){ selId = null; if(typeof openIds !== 'undefined') openIds = new Set(); }
    if(typeof selectGroup === 'function' && t.room){ if(typeof selGroupKey !== 'undefined') selGroupKey = null; selectGroup(t.room); }
    if(typeof renderAll === 'function') renderAll();
    if(typeof toast === 'function') toast('Task dismissed');
  }
}
function _v2gRecBtns(t, kind){
  return v2gCtaSet(kind).map((b, i) =>
    `<button class="v2g-rec-btn${i === 0 ? '' : ' ghost'}" onclick="v2gRecAct(${t.id},'${b.v}')">${esc(b.l)}</button>`
  ).join('');
}
function v2gRecBannerHtml(t){
  /* New and Updated need no decision, but they do need saying — the row is
     marked in the rail and this is what the mark means when you open it. */
  const tag = t && t._v2gTag;
  const ICO = `<svg class="v2g-rec-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-miterlimit="10" stroke-linecap="round" stroke-width="1.4" aria-hidden="true"><path d="M11.499 17.5002L9.99928 19L11.499 20.4998L12.9988 19L11.499 17.5002Z"/><path d="M12 15.5H11L10 9.5H13L12 15.5Z"/><path d="M0.5 23.5H22.5L11.47 1.5L0.5 23.5Z"/></svg>`;
  if((tag === 'new' || tag === 'updated') && !(t._v2gNote && t._v2gNote.done)){
    const walk = (t._v2g && t._v2g.walk) || 'new';
    const line = tag === 'new'
      ? 'Kai created this task from the ' + esc(walk) + ' video'
      : 'Kai added photos and a note to this task from the ' + esc(walk) + ' video';
    return `<div class="v2g-rec">
      <div class="v2g-rec-top">
        ${ICO}
        <span class="v2g-rec-line"><b>${tag === 'new' ? 'New task' : 'Updated'}</b><span class="v2g-rec-txt">${line}</span></span>
        <span class="v2g-rec-acts">${_v2gRecBtns(t, tag === 'new' ? 'new' : 'upd')}</span>
      </div>
    </div>`;
  }
  const d = t && t._v2gDupe;
  if(d && !d.done){
    const open = V2G_REC_OPEN === t.id;
    return `<div class="v2g-rec">
      <div class="v2g-rec-top">
        ${ICO}
        <span class="v2g-rec-line"><b>Possible duplicate</b><span class="v2g-rec-txt">of ${esc(d.of)} in this group</span>
          <button class="v2g-rec-more" onclick="v2gRecMore(${t.id})">${open ? 'less' : '…more'}</button></span>
        <span class="v2g-rec-acts">${_v2gRecBtns(t, 'dupe')}</span>
      </div>
      ${open ? `<div class="v2g-rec-detail">
        <span class="v2g-rec-heard">Heard on ${esc(_v2gVidName(t))}: \u201C${esc(d.say)}\u201D</span>
        <span class="v2g-rec-why">${_v2gCap(d.why)}. Merging moves this task's photos and notes onto it and removes this one.</span>
      </div>` : ''}
    </div>`;
  }
  const r = t && t._v2gRec;
  if(r && r.done === 'applied' && r.before && !_v2gHandedOff()){
    return `<div class="v2g-rec">
      <div class="v2g-rec-top">
        ${ICO}
        <span class="v2g-rec-line"><b>Applied</b><span class="v2g-rec-txt">Kai's suggestion is now what this task is priced on</span></span>
        <span class="v2g-rec-acts">
          <button class="v2g-rec-btn" onclick="v2gRecUndo(${t.id})">Undo</button>
        </span>
      </div>
    </div>`;
  }
  if(!r || r.done) return '';
  const open = V2G_REC_OPEN === t.id;
  return `<div class="v2g-rec">
    <div class="v2g-rec-top">
      ${ICO}
      <!-- Headline only. The reason ("the one specced will not clear the
           beam") is the proof, so it belongs under more with the rest. -->
      <span class="v2g-rec-line"><b>Kai suggests</b><span class="v2g-rec-txt">${esc(_v2gShortHead(r.short))}</span>
        <button class="v2g-rec-more" onclick="v2gRecMore(${t.id})">${open ? 'less' : '…more'}</button></span>
      <span class="v2g-rec-acts">${_v2gRecBtns(t, 'rec')}
      </span>
    </div>
    ${open ? `<div class="v2g-rec-detail">
      <span class="v2g-rec-heard">Heard on ${esc(_v2gVidName(t))}: \u201C${esc(r.say)}\u201D</span>
      ${_v2gShortWhy(r.short) ? `<span class="v2g-rec-why">${_v2gCap(_v2gShortWhy(r.short))}</span>` : ''}
      <span class="v2g-rec-diff">${r.changes.map(c => `<span class="v2g-rec-row">
        <em>${esc(c.field)}</em><s>${esc(c.from)}</s><i>${esc(c.to)}</i></span>`).join('')}</span>
    </div>` : ''}
  </div>`;
}
/* What the last pass did to this task. Three outcomes, three words: a task
   that did not exist, one that gained media, and one where the new video
   disagrees and somebody has to decide. */
function v2gTagHtml(t){
  const tag = t && t._v2gTag;
  if(!tag) return '';
  if(tag === 'review' && (!t._v2gRec || t._v2gRec.done)) return '';
  if(tag === 'duplicate' && !t._v2gDupe) return '';
  const label = tag === 'new' ? 'New' : tag === 'updated' ? 'Updated'
              : tag === 'duplicate' ? 'Duplicate' : 'Review';
  /* No pill. The flag in the rail already says the row was touched, and the
     banner on the task says which kind — a black chip repeating it in the
     middle made three marks for one event. */
  return '';
}
/* Once the scope leaves this desk the undo goes with it. */
function _v2gHandedOff(){
  const m = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  return m !== 'draft';
}
/* ── What a video did ──────────────────────────────────────────────────
   Kept per video, not per task, and never cleared. The scope moves on —
   tasks get re-priced, re-assigned, deleted — but this is what this clip
   changed at the moment it was read, and what was decided about it. That
   is the record a change order eventually has to justify itself against.

   Outcomes are written back as the person acts, so a row reads "Kai
   suggested X · dismissed" rather than disappearing. A list that empties
   as you work is a queue; the flags already do that job. */
let V2G_LEDGER = {};
function v2gLog(vidId, task, reason, was, now){
  if(!vidId || !task) return;
  (V2G_LEDGER[vidId] = V2G_LEDGER[vidId] || []).push({
    taskId: task.id, code: task.code, name: task.name,
    reason, was: was || '', now: now || '', outcome: ''
  });
}
/* Stamps the decision on whichever entry is still open for this task. */
function v2gLogOutcome(taskId, outcome){
  Object.keys(V2G_LEDGER).forEach(k => {
    for(let i = V2G_LEDGER[k].length - 1; i >= 0; i--){
      const e = V2G_LEDGER[k][i];
      if(e.taskId === taskId && !e.outcome){ e.outcome = outcome; return; }
    }
  });
}

let V2G_REC_OPEN = null;
/* Kai's one-liners are written as "<what> — <why>". The summary row wants
   only the what; the why is proof and belongs under more. Split on the dash
   so neither has to be authored twice. */
function _v2gShortHead(str){ return String(str || '').split(/\s+[—–-]\s+/)[0].trim(); }
function _v2gShortWhy(str){
  const parts = String(str || '').split(/\s+[—–-]\s+/);
  return parts.length > 1 ? parts.slice(1).join(' — ').trim() : '';
}
function _v2gCap(str){ const v = String(str || ''); return v.charAt(0).toUpperCase() + v.slice(1); }
/* Which video a line came from, named by the file. Walks are tagged by
   phase — initial, progress, closeout — and are not numbered, so "Initial
   walk 2" was inventing an ordinal the product does not have. The filename
   is the thing that actually identifies one clip from another, and it is
   what the media panel already shows. */
function _v2gVidName(t){
  const g = (t && t.room && typeof v2gFor === 'function') ? v2gFor(t.room) : null;
  if(g && g.vidId && typeof VIDEOS !== 'undefined'){
    const v = VIDEOS.find(x => x.id === g.vidId);
    if(v && v.name) return v.name;
  }
  if(typeof VIDEOS !== 'undefined' && t && t.room){
    const v = VIDEOS.find(x => x.room === t.room);
    if(v && v.name) return v.name;
  }
  return 'the walkthrough';
}
function v2gRecMore(id){ V2G_REC_OPEN = (V2G_REC_OPEN === id) ? null : id; if(typeof renderAll === 'function') renderAll(); }
function v2gRecApply(id){
  if(typeof v2gLogOutcome === 'function') v2gLogOutcome(id, 'Applied');
  const t = TASKS.find(x => x.id === id);
  if(!t || !t._v2gRec) return;
  /* Keep what it was, so this can be put back. */
  const before = {opt:t.opt, product:t.product, cost:t.cost, rate:t.rate, qty:t.qty};
  const o = t.options && t.options[0];
  const prevPicked = o && (o.products || []).find(p => p.qty && String(p.qty).trim() !== '');
  before.pickedId = prevPicked ? prevPicked.id : null;
  before.pickedQty = prevPicked ? prevPicked.qty : '';
  before.opt0 = o ? {name:o.name, description:o.description, cost:o.cost, rate:o.rate} : null;

  t._v2gRec.changes.forEach(c => { if(c.key) t[c.key] = c.to; });
  if(o){
    t._v2gRec.changes.forEach(c => {
      if(c.key === 'opt'){ o.name = c.to; o.description = String(c.to).toUpperCase(); }
      if(c.key === 'cost') o.cost = c.to;
      if(c.key === 'rate') o.rate = c.to;
    });
    /* The quantity is what marks a product as the one being priced, so
       applying moves it rather than overwriting the old row's name. */
    const swap = (t._v2gRec.changes.find(c => c.key === 'product') || {}).to;
    if(swap){
      const dest = (o.products || []).find(p => p._v2gSuggested)
                || (o.products || []).find(p => String(p.product || '').indexOf(swap) === 0);
      if(dest){
        (o.products || []).forEach(p => { if(p !== dest) p.qty = ''; });
        dest.qty = before.pickedQty || o.qty || '1';
        dest._v2gSuggested = false;
        dest._v2gApplied = true;
      }
    }
  }
  t._v2gRec.done = 'applied';
  t._v2gRec.before = before;
  t._v2gTag = null;
  V2G_REC_OPEN = null;
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Applied Kai\u2019s recommendation');
}
/* Putting it back. Stays available until the scope leaves this desk. */
function v2gRecUndo(id){
  const t = TASKS.find(x => x.id === id);
  const r = t && t._v2gRec;
  if(!r || !r.before) return;
  const b = r.before;
  t.opt = b.opt; t.product = b.product; t.cost = b.cost; t.rate = b.rate; t.qty = b.qty;
  const o = t.options && t.options[0];
  if(o){
    if(b.opt0){ o.name = b.opt0.name; o.description = b.opt0.description; o.cost = b.opt0.cost; o.rate = b.opt0.rate; }
    (o.products || []).forEach(p => {
      if(p._v2gApplied){ p.qty = ''; p._v2gApplied = false; p._v2gSuggested = true; }
      if(b.pickedId && p.id === b.pickedId) p.qty = b.pickedQty;
    });
  }
  r.done = null; r.before = null;
  t._v2gTag = 'review';
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Recommendation undone');
}
/* Merge folds this task into the one it repeats — its photos and notes move
   across and the duplicate goes. Nothing is lost; there is just one task. */
/* A small ink dialog in the module's own language, rather than the browser's
   confirm — which cannot say what is about to be lost. */
let V2G_CONFIRM = null;
function v2gConfirm(cfg){ V2G_CONFIRM = cfg; v2gConfirmRender(); }
function v2gConfirmClose(){ V2G_CONFIRM = null; v2gConfirmRender(); }
function v2gConfirmOk(){
  const fn = V2G_CONFIRM && V2G_CONFIRM.onOk;
  V2G_CONFIRM = null; v2gConfirmRender();
  if(fn) fn();
}
function v2gConfirmRender(){
  let el = document.getElementById('v2gConfirm');
  if(!V2G_CONFIRM){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.id = 'v2gConfirm'; document.body.appendChild(el); }
  const c = V2G_CONFIRM;
  el.innerHTML = `<div class="v2gc-scrim" onclick="v2gConfirmClose()"></div>
    <div class="v2gc-box" role="dialog" aria-modal="true">
      <div class="v2gc-t">${esc(c.title)}</div>
      ${c.body ? `<p class="v2gc-b">${esc(c.body)}</p>` : ''}
      <div class="v2gc-acts">
        <button class="v2gc-btn" onclick="v2gConfirmClose()">Cancel</button>
        <button class="v2gc-btn is-danger" onclick="v2gConfirmOk()">${esc(c.confirm || 'Delete')}</button>
      </div>
    </div>`;
}

function v2gNoteSeen(id){
  if(typeof v2gLogOutcome === 'function') v2gLogOutcome(id, 'Acknowledged');
  const t = TASKS.find(x => x.id === id);
  if(t){ t._v2gNote = {done:true}; t._v2gTag = null; }
  if(typeof renderAll === 'function') renderAll();
}
function v2gDupeMerge(id){
  if(typeof v2gLogOutcome === 'function') v2gLogOutcome(id, 'Merged');
  const t = TASKS.find(x => x.id === id);
  const keep = t && t._v2gDupe && TASKS.find(x => x.id === t._v2gDupe.ofId);
  if(!t || !keep){ return; }
  if(typeof PHOTOS !== 'undefined'){
    let moved = 0;
    PHOTOS.forEach(p => { if(p.task === t.code){ p.task = keep.code; moved++; } });
    keep.photos = (keep.photos || 0) + moved;
  }
  if(typeof USER_NOTES !== 'undefined'){
    const mine = USER_NOTES['task:' + t.id] || [];
    if(mine.length){
      const merged = [...mine, ...(USER_NOTES['task:' + keep.id] || [])];
      USER_NOTES['task:' + keep.id] = merged;
      USER_NOTES[keep.id] = merged;
      delete USER_NOTES['task:' + t.id];
      delete USER_NOTES[t.id];
    }
  }
  /* A merge is a new event on the surviving task — it has just gained the
     duplicate's photos and notes — so it flags as updated. Clearing the
     acknowledgement with it: `done` is what suppresses the flag, so a task
     somebody had already said "Got it" to would have been re-tagged and
     stayed silent, and the photos would have arrived with no mark anywhere. */
  keep._v2gTag = 'updated';
  keep._v2gNote = null;
  const _i = TASKS.indexOf(t);
  if(_i >= 0) TASKS.splice(_i, 1);
  V2G_REC_OPEN = null;
  if(typeof selectTask === 'function') selectTask(keep.id);
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Merged into ' + keep.name);
}
function v2gDupeDelete(id, opts){
  if(typeof v2gLogOutcome === 'function') v2gLogOutcome(id, 'Deleted');
  const t = TASKS.find(x => x.id === id);
  if(!t) return;
  /* The photos and notes on this task go with it. Merging keeps them by
     moving them across, which is why that is offered alongside. */
  const nPhotos = (typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.task === t.code).length : 0;
  const nNotes = (typeof USER_NOTES !== 'undefined' && USER_NOTES['task:' + t.id]) ? USER_NOTES['task:' + t.id].length : 0;
  const bits = [];
  if(nPhotos) bits.push(nPhotos + (nPhotos === 1 ? ' photo' : ' photos'));
  if(nNotes) bits.push(nNotes + (nNotes === 1 ? ' note' : ' notes'));
  const what = bits.length ? bits.join(' and ') + ' on it will be deleted too.' : '';
  if(typeof v2gConfirm === 'function'){
    v2gConfirm({
      title: 'Delete ' + t.name + '?',
      body: what + ' This cannot be undone.',
      confirm: 'Delete task',
      /* The caller hears about it only once the person has said yes. A chat
         row that flipped to Deleted the moment the button was pressed would
         have been wrong for as long as the dialog was open, and wrong for
         good if they cancelled. */
      onOk: () => { _v2gDoDelete(id); if(opts && opts.onDone) opts.onDone(); },
    });
    return;
  }
  _v2gDoDelete(id);
  if(opts && opts.onDone) opts.onDone();
}
function _v2gDoDelete(id){
  const t = TASKS.find(x => x.id === id);
  if(!t) return;
  const room = t.room;
  if(typeof PHOTOS !== 'undefined'){
    for(let i = PHOTOS.length - 1; i >= 0; i--) if(PHOTOS[i].task === t.code) PHOTOS.splice(i, 1);
  }
  const _i = TASKS.indexOf(t);
  if(_i >= 0) TASKS.splice(_i, 1);
  V2G_REC_OPEN = null;
  if(typeof selGroupKey !== 'undefined') selGroupKey = null;
  if(typeof selectGroup === 'function') selectGroup(room);
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Task deleted');
}
function v2gRecDismiss(id){
  if(typeof v2gLogOutcome === 'function') v2gLogOutcome(id, 'Dismissed');
  const t = TASKS.find(x => x.id === id);
  if(t && t._v2gRec){ t._v2gRec.done = 'dismissed'; t._v2gTag = null; }
  V2G_REC_OPEN = null;
  if(typeof renderAll === 'function') renderAll();
}

/* The visibility and location chips a note carries, in the same shapes the
   drawer uses, so a note reads the same wherever it appears. */
function _noteTagsHtml(n){
  if(!n) return '';
  const bits = [];
  if(Object.prototype.hasOwnProperty.call(n, 'hidden')){
    bits.push(`<span class="dw-note-vis-tag ${n.hidden ? 'is-internal' : 'is-external'}">${n.hidden ? 'Internal' : 'External'}</span>`);
  }
  if(n.src && n.src.kind === 'task' && n.src.group){
    bits.push(`<span class="dw-note-src-grp">${esc(n.src.group)}</span>`);
    bits.push('<span class="dw-note-src-sep">\u203a</span>');
    bits.push(`<span class="dw-note-src-task">${esc(n.src.label || '')}</span>`);
  } else if(n.src && n.src.label){
    bits.push(`<span class="dw-note-src-grp">${esc(n.src.label)}</span>`);
  }
  return bits.length ? `<div class="dw-note-src is-${(n.src && n.src.kind) || 'group'}">${bits.join('')}</div>` : '';
}

function _groupNotesHtml(g){
  if(!g) return '';
  const canOpen = (typeof groupBy === 'undefined' || groupBy !== 'contractor');
  return notesModuleHtml({
    level: 'group',
    pool: _groupNotesAll(g),
    openAction: canOpen
      ? `openGroupDrawer('${String(g.key).replace(/'/g, "\\'")}','notes')`
      : `toast('Group notes open from a room group')`,
    emptyText: 'No notes on this group yet.',
  });
}

/* Which columns a stage shows. Every entry names a status label the row pills
   use, so a rollup and the column beneath it can never disagree. */
function _pgdRollupCols(){
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  const stage = (typeof STAGE_ID !== 'undefined') ? STAGE_ID : '';
  /* Matches the pills again: Started is gone and the empty state is called
     Empty, not New. These lists name the labels the rows use, so a stale
     entry here silently tallies zero. */
  if(mode === 'draft')  return ['Empty','Draft'];
  // Reviewed belongs at step 3 too: marking tasks reviewed is what that step
  // is for, and without the column those tasks drop out of the tally and the
  // numbers stop summing to the group's task count.
  if(mode === 'review') return stage === 'awaiting-pub'
    ? ['Empty','Draft','Pending','Reviewed','Approved']
    : ['Empty','Draft','Pending','Reviewed'];
  if(mode === 'closeout' || mode === 'closeout-approved')
    return ['New','Not started','In progress','Rework','Completed','Approved'];
  return ['New','Not started','In progress','Rework','Completed'];
}
/* Tally by the label the row itself would show, so the numbers add up to what
   you can see. Counts every task in the group. */
function _pgdRollupHtml(items){
  const cols = _pgdRollupCols();
  const tally = {};
  (items || []).forEach(t => {
    const meta = _pgdRowStatusMeta(t) || {};
    const k = meta.label || '';
    tally[k] = (tally[k] || 0) + 1;
  });
  const cells = cols.map(c =>
    `<div class="pgd-grp-roll"><span class="sec-taskcard-lbl">${esc(c)}</span>
      <span class="pgd-grp-roll-n${tally[c] ? '' : ' is-zero'}">${tally[c] || 0}</span></div>`).join('');
  return `<div class="pgd-grp-rolls">${cells}</div>`;
}

/* Merged group feed. Each entry keeps the task it came from so the card can
   name it; entries that are the same thing on the same day across several
   tasks become one row carrying all their names. */
function _pgdGroupActivity(g){
  if(!g || !g.items) return [];
  /* A scope built from a walkthrough has one event per group so far: Kai
     read it and drafted tasks. Notes are already their own module above,
     and the seeded feed describes a construction history that has not
     happened yet. */
  if(typeof V2G_LIVE !== 'undefined' && V2G_LIVE){
    const made = g.items.filter(t => t._v2g);
    if(!made.length) return [];
    return [{
      type: 'Kai AI',
      /* The count is the control — clicking it names the tasks. A separate
         "which tasks" line underneath was a second thing to read for the
         same question. */
      label: `${made.length === 1 ? 'Task' : 'Tasks'} created<span class="sec-taskact-src">from video</span>`,
      when: 'just now',
      who: (typeof ME !== 'undefined' && ME && ME.name) ? ME.name : 'T. Oyelaran',
      tone: '',
      tasks: made.map(t => t.name),
      _seq: 0,
    }];
  }
  const rows = [];
  g.items.forEach(t => {
    (typeof taskActivityFeed === 'function' ? taskActivityFeed(t) : []).forEach((e, i) => {
      rows.push({...e, task: t.name, _seq: i});
    });
  });
  /* Notes are not activity. They have their own module on every level, and
     repeating them here meant the same note was read twice on one page. */
  // Collapse by what happened + when. Task identity is deliberately not part
  // of the key — that's the whole point.
  const byKey = new Map();
  const out = [];
  rows.forEach(r => {
    if(!r.task){ out.push({...r, tasks: []}); return; }
    const key = `${r.type}|${r.label}|${r.when}`;
    const seen = byKey.get(key);
    if(seen){ seen.tasks.push(r.task); return; }
    const entry = {...r, tasks: [r.task]};
    byKey.set(key, entry);
    out.push(entry);
  });
  // Sort by date. The per-task feeds are each built chronologically, but
   // merging several plus the room's notes doesn't preserve that — a group
   // note landed after everything regardless of when it was written.
  // Unparseable dates keep their build order rather than jumping to the top.
  return out
    .map((r, i) => ({r, i, t: Date.parse(r.when)}))
    .sort((a, b) => {
      if(isNaN(a.t) && isNaN(b.t)) return a.i - b.i;
      if(isNaN(a.t)) return -1;
      if(isNaN(b.t)) return 1;
      return a.t - b.t || a.i - b.i;
    })
    .map(x => x.r);
}
/* Cards mirror the task feed's, plus a line naming the task — or, on a
   collapsed row, every task it covers. */
function _pgdGroupActivityHtml(g){
  const rows = _pgdGroupActivity(g).slice().reverse();
  if(!rows.length){
    return `<div class="pgd-details-sec sec-taskact">
      <div class="pgd-sec-hd"><div class="pgd-details-title">Group activity</div></div>
      <div class="pgd-photos-empty">No activity yet</div>
    </div>`;
  }
  const cap = 8;
  /* Creation always shows. It is the oldest event, so the cap cut it off
     first — and a history whose beginning is hidden behind "Show all"
     reads as though the tasks appeared from nowhere. Everything else
     truncates as before. */
  const _isCreate = r => /^tasks? created/i.test(String(r.label).replace(/<[^>]+>/g, '').trim());
  let shown;
  if(pgdActAllOpen){ shown = rows; }
  else {
    shown = rows.slice(0, cap);
    if(!shown.some(_isCreate)){
      const made = rows.filter(_isCreate);
      if(made.length) shown = shown.slice(0, Math.max(0, cap - made.length)).concat(made);
    }
  }
  /* Same three columns as the task feed, from the same splitter, plus the
     tasks a row covers. A group row is the task row with a wider subject —
     it should not read as a different kind of record. */
  const parts = actSplitRows(shown);
  const card = (r, i) => {
    const n = (r.tasks || []).length;
    /* A row covering several tasks says so in the verb as well as the
       count — "Created · 6 tasks" reads as one task and a stray number. */
    const nm = (n > 1 && parts[i].name === 'Created') ? 'Tasks created'
             : (n > 1 && parts[i].name === 'Reviewed') ? 'Tasks reviewed'
             : (n > 1 && parts[i].name === 'Approved') ? 'Tasks approved'
             : parts[i].name;
    /* One task names itself; several hide behind their count. Task names
       run to seventy characters, so a row covering six of them was two
       wrapped lines of comma-separated text repeated down the feed. */
    const names = !n ? ''
      : n === 1
        ? `<div class="sec-act-tasks">${esc(r.tasks[0])}</div>`
        : `<button class="sec-taskact-n is-btn" onclick="event.stopPropagation();v2gActToggle(this)">${n} tasks</button>
           <div class="sec-taskact-tasks is-fold">${r.tasks.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
    return `<li class="sec-taskact-row${r.tone ? ' is-' + r.tone : ''} ${actRowCls(r)}">
      ${actMarkHtml(r)}
      <div class="sec-act-when">${actDateHtml(r.when)}</div>
      <div class="sec-act-main">
        <div class="sec-act-name">${esc(nm)}</div>
        ${parts[i].detail ? `<div class="sec-act-detail">${esc(parts[i].detail)}</div>` : ''}
        ${names}
      </div>
      <div class="sec-act-who">${esc(r.who)}</div>
    </li>`;
  };
  const more = rows.length > cap
    ? `<button class="sec-mod-add pgd-act-more" onclick="event.stopPropagation();pgdActToggleAll()">${
        pgdActAllOpen ? 'Show less' : `Show all ${rows.length}`}</button>`
    : '';
  return `<div class="pgd-details-sec sec-taskact">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Group activity</div>
      <div class="pgd-sec-hd-r">${more}</div>
    </div>
    <ol class="sec-taskact-list">${shown.map(card).join('')}</ol>
  </div>`;
}
let pgdActAllOpen = false;
/* Expand the task list under Kai's rollup. */
function v2gActToggle(btn){
  const card = btn.closest('.sec-taskact-card') || btn.parentElement.parentElement;
  const fold = card ? card.querySelector('.sec-taskact-tasks') : null;
  if(!fold) return;
  const open = fold.classList.toggle('is-open');
  btn.classList.toggle('is-open', open);
}
function pgdActToggleAll(){
  pgdActAllOpen = !pgdActAllOpen;
  if(typeof renderAll === 'function') renderAll();
}

/* The float is fixed, so it has no layout parent to centre on — it is
   measured against the scroller it was rendered into, which is the
   editor pane at whatever width the panel leaves it. */
function _navFloatFit(){
  document.querySelectorAll('.shop-nav-float').forEach(el => {
    let p = el.parentElement, box = null;
    while(p && p !== document.body){
      const c = getComputedStyle(p);
      if(p.id === 'workBody' || /auto|scroll/.test(c.overflowY)){ box = p; break; }
      p = p.parentElement;
    }
    const r = (box || el.parentElement || el).getBoundingClientRect();
    if(r.width > 0) el.style.left = Math.round(r.left + r.width / 2) + 'px';
  });
}
function _navFloatWatch(){
  requestAnimationFrame(_navFloatFit);
  /* The pane resizes without the window doing anything — the rail folds
     away, a split opens — so the pane itself is what to watch. */
  const host = document.getElementById('workBody');
  if(host && window.ResizeObserver && window._navFloatHost !== host){
    if(window._navFloatRO) window._navFloatRO.disconnect();
    window._navFloatRO = new ResizeObserver(() => _navFloatFit());
    window._navFloatRO.observe(host);
    window._navFloatHost = host;
  }
  if(!window._navFloatWin){
    window._navFloatWin = true;
    window.addEventListener('resize', _navFloatFit);
    /* The rail animates shut, so the box is only final at the end. */
    document.addEventListener('transitionend', _navFloatFit, true);
  }
}
function _renderGroupPageHtml(opts){
  opts = opts || {};
  const includeActivity = !!opts.includeActivity;
  const taskOnClick = opts.taskOnClick || 'selectTask';
  if(typeof seedPhotos === 'function' && (!PHOTOS || !PHOTOS.length)) seedPhotos();
  const groups = (typeof groupTasks === 'function')
    ? groupTasks(TASKS)
    : ROOMS.map(r => ({key:r, name:r, items: TASKS.filter(t => t.room === r)}));
  const gIdx = groups.findIndex(g => g.key === selGroupKey);
  const g = groups[gIdx];
  if(!g) return `<div class="pgd"><div class="pgd-muted" style="padding:24px 0">Group not found. Pick another from the sidebar.</div></div>`;
  const prevG = groups[gIdx - 1] || null;
  const nextG = groups[gIdx + 1] || null;
  // Photos: group photos for the room + first task photo from each task.
  const groupPhotos = (groupBy === 'room')
    ? (PHOTOS || []).filter(p => p.kind === 'group' && p.room === g.key)
    : [];
  const firstTaskPhotos = g.items.slice(0, 6).flatMap(t => (PHOTOS || []).filter(p => p.kind === 'task' && p.task === t.code).slice(0, 1));
  /* Every photo in the group, its own and its tasks', through the walk
     filter — reviewing a group means seeing the space, not one task's
     corner of it. */
  const _groupAll = [...groupPhotos, ...g.items.flatMap(t =>
    (PHOTOS || []).filter(p => p.kind === 'task' && p.task === t.code))];
  const allGroupPhotos = (typeof _pmSortNewest === 'function') ? _pmSortNewest(_groupAll) : _groupAll;
  // Tile markup lives in _pgdPhotoFigHtml, shared with the scope page.
  /* The walkthrough leads its group's reel. Newest-first is the strip's
     rule and the footage is what everything else in here came out of, so it
     reads as the source rather than as one more tile in the run. */
  const _grpVids = (typeof videosForGroup === 'function' && g.name) ? videosForGroup(g.name) : [];
  const _grpVidTiles = _grpVids.map(v => _pgdVideoFigHtml(v, g.name)).join('');
  const photoStripHtml = (allGroupPhotos.length || _grpVidTiles)
    ? `<div class="pgd-reel"><div class="pgd-photos" data-tdrop="g:${esc(g.key)}">${tdropTileLeadHtml('g:' + g.key)}${_upStripHtml('g:' + g.key)}${_grpVidTiles}${allGroupPhotos.map((p,i) => _pgdPhotoFigHtml(p, i, g.name)).join('')}</div>${_reelDropHintHtml(g.name)}</div>`
    /* The real drop bar, same as an empty task reel. Plain text on a tan
       ground looked droppable without being droppable — this one takes a
       drop and opens the picker. */
    : `<div class="pgd-reel"><div class="pgd-photos" data-tdrop="g:${esc(g.key)}">${_grpVidTiles}${tdropTileHtml('g:' + g.key)}</div></div>`;
  // Aggregate details (Modifiers intentionally excluded from the overview).
  const gCost = g.items.reduce((s,t)=>s+dollars(t.cost), 0);
  const nApproved = g.items.filter(t => approved.has(t.id)).length;
  const contractorsSet = new Set(g.items.map(t => t.gc).filter(Boolean));
  // Task rows — mini cards that route into the task drill-in on click.
  // Row markup lives in _pgdTaskRowHtml, shared with the scope page.
  const taskRowsHtml = _pgdSortTasksForGroup(g.items)
    .map(t => _pgdTaskRowHtml(t, taskOnClick)).join('');
  // Activity below the tasks. The Activity tab has its own feed with the
  // filter bar; this was the Editor's, merged and rolled up — off for now.
  // _pgdGroupActivityHtml still builds it, so putting it back is one line.
  const groupActHtml = '';
  // Activity feed — Activity tab only.
  let activitySectionHtml = '';
  let ctrlBarHtml = '';
  if(includeActivity){
    const gFeedAll = (typeof activitiesForGroup === 'function') ? activitiesForGroup(g.key) : [];
    const gFeed = gFeedAll.filter(actPasses).slice(0, 14);
    const activityCardsHtml = gFeed.map((a,i) =>
      tlxRowHtml(a, i, gFeed.length, g.key.length)).join('');
    ctrlBarHtml = actCtrlBarHtml(gFeed.length);
    activitySectionHtml = `<div class="pgd-details-sec">
      <div class="pgd-details-title">Group activity</div>
      <div class="tlx">${activityCardsHtml || `<div class="pgd-muted" style="padding:16px 0">${actFilter==='all' ? 'No activity yet' : `No “${esc(ACT_FILTER_LABEL(actFilter))}” activity in this group.`}</div>`}</div>
    </div>`;
  }
  return `<div class="pgd">
    ${ctrlBarHtml}
    ${(() => {
      const _gi = grpInfo(g.name), _gs = grpStatusMeta(g.items);
      return `<div class="pgd-hdr-box grp-topcard">
      <div class="sec-taskcard-hdr">
        <div class="sec-taskcard-hdr-l">
          <div class="grp-top-title">
            <span class="pgd-title">${groupDisplayName(g.key, g.name)}</span>
            <span class="grp-top-tag" title="Group type" aria-label="Group type"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8.6 2.2H13.8V7.4L7.6 13.6L2.4 8.4Z"/><circle cx="11" cy="5" r="1"/></svg></span>
          </div>
          <div class="grp-top-chips">
            <span class="task-status ${_gs.cls}">${esc(_gs.label)}</span>
            <span class="grp-top-code">${esc(_gi.code)}</span>
          </div>
        </div>
        <div class="sec-taskcard-hdr-r">
          <span class="sec-taskcard-amt-line">
            <span class="sec-taskcard-amt">${money(gCost)}</span>
          </span>
        </div>
      </div>
      ${_gi.desc ? `<div class="grp-top-desc"><span class="grp-top-k">Description</span><span class="grp-top-v">${esc(_gi.desc)}</span></div>` : ''}
    </div>`;
    })()}
    <div class="pgd-details-sec pgd-mediasec is-sticky"" style="--reel-pin-h:${REEL_H}px">
      <div class="pgd-sec-hd">
        <div class="pgd-details-title">Group &amp; Task Media${mediaCountsHtml(allGroupPhotos.length, _v2gVidCount(g.name, (typeof videosForGroup === 'function' ? videosForGroup(g.name).length : 0)))}</div>
        <div class="pgd-sec-hd-r">${reelWalkBarHtml()}${true ? `<button class="sec-mod-add" onclick="event.stopPropagation();${(typeof groupBy === 'undefined' || groupBy !== 'contractor') ? `openPhotoManager('group','${String(g.key).replace(/'/g, "\\\\'")}')` : `toast('Group photos open from a room group')`}" title="Open the media manager for this group">Gallery</button>` : ''}</div>
      </div>
      <div class="pgd-media-row">
        <div class="pgd-media-side">
          <div class="pgd-media-ttl">${esc(g.name || 'Group')}</div>
          <div class="pgd-media-meta"><span class="amt">${money(gCost)}</span></div>
          <div class="pgd-media-act">${true ? `<button class="sec-mod-add" onclick="event.stopPropagation();${(typeof groupBy === 'undefined' || groupBy !== 'contractor') ? `openPhotoManager('group','${String(g.key).replace(/'/g, "\\\\'")}')` : `toast('Group photos open from a room group')`}" title="Open the media manager for this group">Gallery</button>` : ''}${reelWalkBarHtml()}</div>
        </div>
        <div class="pgd-media-reel">${photoStripHtml}</div>
      </div>
      ${_reelGripHtml()}
    </div>
    ${_groupNotesHtml(g)}
    ${refModuleHtml('group', g.name, (typeof videosForGroup === 'function' ? videosForGroup(g.name) : []))}
    <div class="pgd-details-sec">
      <div class="pgd-grp-hdrow">
          <div class="pgd-details-title is-grouphd">${esc(groupDisplayName(g.key, g.name))} tasks</div>
          ${pgdGroupRollupHtml(g.name, g.items.length, money(gCost))}
        </div>
      <div class="pgd-tk-list">${taskRowsHtml
        ? _pgdTaskHeadHtml() + taskRowsHtml
        : '<div class="pgd-tk-empty">No tasks yet</div>'}</div>
    </div>
    ${activitySectionHtml}
    ${groupActHtml}
  </div>`;
}
function renderProgress(){
  const body = document.getElementById('workBody');
  const sel = selId ? TASKS.find(t=>t.id===selId) : null;
  // Roll-up "Recent updates across the project" now only shows when NOTHING
  // is selected (no task AND no group). If a group is selected the tab
  // renders a group-focused drill-in below; if a task is selected the
  // task drill-in further down.
  if(!sel && !selGroupKey){
    // Grab up to 8 most-recent activities across all tasks (rough: take
    // first from each task, take newest by daysAgo).
    const all = [];
    TASKS.forEach(t=>{
      activitiesFor(t).slice(0,1).forEach(a => all.push({...a, task:t}));
    });
    all.sort((x,y)=>x.daysAgo - y.daysAgo);
    const items = all.slice(0, 8);
    // Per-group sections. Uses the sidebar's current groupBy so users see
    // progress organized the same way they've organized the sidebar.
    const groups = (typeof groupTasks === 'function')
      ? groupTasks(TASKS)
      : ROOMS.map(r => ({key:r, name:r, items: TASKS.filter(t => t.room === r)}));
    // ── Scope-wide aggregates for the overview box ──
    const sCost   = TASKS.reduce((s,t)=>s+dollars(t.cost), 0);
    const sTotal  = (typeof __KAI_SCOPE_TOTAL_OVERRIDE !== 'undefined' && __KAI_SCOPE_TOTAL_OVERRIDE)
                    ? __KAI_SCOPE_TOTAL_OVERRIDE : money(sCost);
    const sGcs    = new Set(TASKS.map(t=>t.gc).filter(Boolean));
    const sMods   = TASKS.reduce((s,t)=>s+(t.mods||[]).length, 0);
    const sGroups = groups.filter(g=>g.items.length).length;
    const sDone   = TASKS.filter(t=>t.status === 'complete').length;
    const scopeHdr = `<div class="pgd-hdr-box">
      <div class="pgd-title-sec">
        <div class="pgd-title-top">
          <div class="pgd-title-l">
            <div class="pgd-subtitle">Scope <span class="pgd-subtitle-sep">·</span> ${TASKS.length} ${TASKS.length===1?'task':'tasks'} across ${sGroups} ${sGroups===1?'group':'groups'}</div>
            <div class="pgd-title-row">
              <div class="pgd-title">${esc(PROPERTY.address)}</div>
              <span class="pgd-code">${esc(currentVersionId || 'v3')}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="pgd-details-sec">
        <div class="pgd-details-grid pgd-details-row pgd-details-row5">
          <div class="pgd-detail-item">
            <span class="pgd-detail-lbl">Tasks</span>
            <span class="pgd-detail-val">${TASKS.length} <span class="pgd-muted" style="font-weight:400">(${sDone} complete)</span></span>
          </div>
          <div class="pgd-detail-item">
            <span class="pgd-detail-lbl">Groups</span>
            <span class="pgd-detail-val">${sGroups}</span>
          </div>
          <div class="pgd-detail-item">
            <span class="pgd-detail-lbl">Contractors</span>
            <span class="pgd-detail-val">${sGcs.size ? sGcs.size : '<span class="pgd-muted">None assigned</span>'}</span>
          </div>
          <div class="pgd-detail-item">
            <span class="pgd-detail-lbl">Modifiers</span>
            <span class="pgd-detail-val">${sMods
              ? `${sMods} <span class="pgd-muted" style="font-weight:400">${sMods===1?'modifier':'modifiers'}</span>`
              : '<span class="pgd-muted">None</span>'}</span>
          </div>
          <div class="pgd-detail-item">
            <span class="pgd-detail-lbl">Total</span>
            <span class="pgd-detail-val pgd-accent">${sTotal}</span>
          </div>
        </div>
      </div>
    </div>`;
    // Default: only the first group expanded to keep the initial view scannable.
    if(progExpanded === null){
      progExpanded = new Set(groups.slice(0,1).map(g=>g.key));
    }
    const groupSectionsHtml = groups.map(g => {
      if(!g.items.length) return '';
      const isExpanded = progExpanded.has(g.key);
      const groupActivities = activitiesForGroup(g.key);
      const gPhotos = photosForGroupInProgress(g.key);
      return `<div class="prog-group-sec ${isExpanded?'is-open':''}">
        <button class="prog-group-head" onclick="toggleProgGroup('${g.key}')">
          <svg class="prog-group-caret" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5l3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span class="prog-group-name">${g.name}</span>
          <span class="prog-group-meta">${g.items.length} ${g.items.length===1?'task':'tasks'} · ${groupActivities.length} ${groupActivities.length===1?'update':'updates'}${gPhotos.length?` · ${gPhotos.length} ${gPhotos.length===1?'photo':'photos'}`:''}</span>
        </button>
        ${isExpanded?`
          ${gPhotos.length?`<div class="prog-group-photos">${gPhotos.slice(0,10).map((p,i)=>`<div class="prog-card-photo" style="background:${_progPhotoBg(p.seed||i)}" title="${p.kind==='group'?g.name:'task photo'}"></div>`).join('')}</div>`:''}
          <div class="prog-list">${groupActivities.slice(0,6).map((a,i)=>progCardHtml(a, (g.key.length+i)*3)).join('')}</div>
        `:''}
      </div>`;
    }).join('');
    // ── Scope timeline: lifecycle milestones as the spine, with the task-level
    // work between them folded into collapsible rollups. Keeps the project
    // readable as a narrative instead of ~80 interleaved entries.
    let rows = scopeTimeline();
    if(actFilter === 'sc:ms'){
      rows = rows.filter(r => r.type === 'ms');                     // pure phase view
    } else if(actFilter === 'ev:note' || actFilter === 'ev:photos'){
      // Update filters drop the milestones and flatten the rollups so only the
      // matching entries show.
      const flat = rows.filter(r=>r.type==='roll').flatMap(r=>r.items)
        .filter(actPasses).sort((a,b)=>a.daysAgo-b.daysAgo);
      rows = flat.map(e => ({type:'flat', e}));
    }
    if(actSearch.trim()){
      rows = rows.filter(r => {
        if(r.type === 'ms')   return [r.label, r.sub, r.who].join(' ').toLowerCase().includes(actSearch.trim().toLowerCase());
        if(r.type === 'flat') return actMatchesText(r.e);
        if(r.type === 'roll') return r.items.some(actMatchesText);  // keep gaps with a hit
        return true;
      });
    }
    const msCount = rows.filter(r=>r.type==='ms').length;
    const timelineHtml = rows.map(r =>
      r.type === 'ms'   ? scopeMsHtml(r)
    : r.type === 'roll' ? scopeRollHtml(r)
    :                     tlxRowHtml(r.e, 0, rows.length, (r.e._task?.id||1))
    ).join('');
    // User-posted project updates (from the composer) — render at the top of
    // the timeline as tlx-rows so they slot into the same visual language as
    // the fixture rows below them. Newest-first (unshifted on post).
    const userUpdatesHtml = PROJECT_UPDATES.map(u => _projUpdateRowHtml(u)).join('');
    body.innerHTML = `<div class="pgd">
      ${actCtrlBarHtml(rows.length)}
      ${scopeHdr}
      <div class="pgd-details-sec">
        <div class="pgd-details-title">Project activity</div>
        ${_projComposerHtml()}
        <div class="tlx">${userUpdatesHtml}${timelineHtml || (userUpdatesHtml ? '' : `<div class="pgd-muted" style="padding:16px 0">No activity matches the current filter.</div>`)}</div>
      </div>
    </div>`;
    return;
  }
  // ── Group-focused drill-in ───────────────────────────────────────────
  // Selected via clicking the group name in the sidebar. Mirrors the task
  // drill-in shape (photo strip on top, actions, details, activities) but
  // is scoped to a whole room / contractor group.
  if(!sel && selGroupKey){
    body.innerHTML = _renderGroupPageHtml({includeActivity: true, taskOnClick: 'pgdGoto'});
    return;
  }
  // Task-focused view — ported from scope-review.html's task-detail modal
  // and adapted for the tab layout: photo strip on top, actions + details
  // in the middle, activity feed below.
  const feed = activitiesFor(sel);
  // ── Prev / next task navigation within the sidebar's current group ──
  const grpTasksArr = TASKS.filter(t => (groupBy === 'contractor')
    ? (t.gc || 'unassigned') === (sel.gc || 'unassigned')
    : t.room === sel.room);
  const idxInGrp = grpTasksArr.findIndex(t => t.id === sel.id);
  const prevTask = grpTasksArr[idxInGrp - 1] || null;
  const nextTask = grpTasksArr[idxInGrp + 1] || null;
  const groupLabel = (groupBy === 'contractor') ? (sel.gc || 'Unassigned') : sel.room;
  // ── Photo strip — task photos + first group photos, horizontal scroll ──
  if(typeof seedPhotos === 'function' && (!PHOTOS || !PHOTOS.length)) seedPhotos();
  const taskPhotos = (PHOTOS || []).filter(p => p.kind === 'task' && p.task === sel.code);
  const grpPhotos  = (PHOTOS || []).filter(p => p.kind === 'group' && p.room === sel.room).slice(0, 4);
  const allPhotos = [...taskPhotos, ...grpPhotos];
  const photoStripHtml = allPhotos.length
    ? `<div class="pgd-photos">${allPhotos.map((p,i) => {
        const bg = _photoBg(p, i);
        const kindCls = p.kind === 'group' ? ' pgd-photo-group' : '';
        const walk = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
        const walkTag = walk ? `<span class="pgd-photo-walk">${esc(walk.short)}</span>` : '';
        // A photo has no date of its own — its date IS its walk's date.
        const dateLbl = walk && walk.date ? `<span class="pgd-photo-date">${esc(walk.date)}</span>` : '';
        return `<figure class="pgd-photo-fig">
          <button class="pgd-photo${kindCls}" style="background:${bg}" onclick="openGalleryPhoto(${p.id||0})" title="${esc(p.kind === 'group' ? sel.room + ' · group' : sel.name + ' · task photo')}${walk ? ' · ' + esc(walk.label) : ''}">
            ${walkTag}
          </button>
          ${dateLbl}
        </figure>`;
      }).join('')}</div>`
    /* Drop bar, like the group and scope reels. This was the last photo
       empty still rendering as text on a tan ground — droppable-looking
       without being droppable. */
    : `<div class="pgd-reel"><div class="pgd-photos" data-tdrop="${sel.id}">${tdropTileHtml(sel.id)}</div></div>`;
  // ── Details fields (derive from task shape) ──
  const total   = sel.cost || '$0';
  const qtyStr  = sel.qty || '—';
  const unitPr  = sel.rate || '—';
  // Highlighted fields. Contractor / product / modifiers only count as "set"
  // when they actually carry a value — an unassigned contractor or an
  // unselected product reads as a gap, not a value.
  const hasGc      = !!sel.gc;
  const hasProduct = !!sel.product && !/not selected/i.test(sel.product);
  const modsArr    = sel.mods || [];
  const modChips = modsArr.map(a => {
    const info = (typeof tagInfo === 'function') ? tagInfo(a) : {label:a};
    return `<span class="pgd-mod-chip">${esc(info.label || a)}</span>`;
  }).join('');
  // ── Action button state ──
  const isApproved = approved.has(sel.id);
  const isEditReq  = !!sel.editRequested;
  // ── Activity: same timeline as the group level, scoped to THIS task ──
  // Milestone: this task reached complete. System-detected, not a user action.
  const feedAll = [...feed];
  if(sel.status === 'complete'){
    feedAll.unshift({
      daysAgo:0, kind:'complete', ev:'milestone', status:'complete',
      _isMilestone:true, task:sel,
      title:`${sel.name} complete`,
      sub:`All work on this task is finished and signed off. Ready for closeout.`
    });
  }
  const tFeed = feedAll.filter(actPasses).filter(actMatchesText).slice(0, 14);
  const activityCards = tFeed.map((a,i) => tlxRowHtml(a, i, tFeed.length, sel.id)).join('');
  body.innerHTML = `<div class="pgd">
    <!-- Search bar, overview details card, and photo strip removed —
         task-focused Activity view now goes straight from prev/next
         nav → update composer → activity feed for a cleaner reading. -->

    ${(PROJ_MODE === 'work' || PROJ_MODE === 'closeout') ? (() => {
      // Task-scoped update composer — post a note + photos + optional
      // status change to this task's activity. Only surfaces in work
      // and closeout modes where progress updates are the whole point.
      const statusOptions = [
        {key:'', label:'Change status…'},
        {key:'not_started', label:'Mark as Not started'},
        {key:'in_progress', label:'Mark as In progress'},
        {key:'needs_rework', label:'Mark as Rework'},
        {key:'complete', label:'Mark as Completed'},
      ];
      const optHtml = statusOptions.map(o =>
        `<option value="${o.key}"${o.key===taskComposerStatus?' selected':''}>${o.label}</option>`
      ).join('');
      const photoTiles = taskComposerPhotos.map((p,i) => `<div class="tk-comp-photo" style="background:${_progPhotoBg(p.seed||i)}">
        <button class="tk-comp-photo-x" onclick="event.stopPropagation();taskComposerRemovePhoto(${i})" aria-label="Remove photo">×</button>
      </div>`).join('');
      const canPost = taskComposerNote.trim().length > 0 || taskComposerPhotos.length > 0 || (taskComposerStatus && taskComposerStatus !== sel.status);
      // Current status shown as a plain-text pill outside the dropdown;
      // the dropdown is the "change to…" control next to it.
      const curStatus = STATUS[sel.status] || STATUS.not_started;
      return `<div class="pgd-details-sec">
        <div class="pgd-details-title">Add an update</div>
        <div class="tk-composer">
          <textarea class="tk-comp-note" placeholder="Add an update" oninput="taskComposerSetNote(this.value)">${esc(taskComposerNote||'')}</textarea>
          <div class="tk-comp-controls">
            <label class="tk-comp-status">
              <span class="tk-comp-status-lbl">Status</span>
              <span class="tk-comp-status-current ${curStatus.cls||''}">${esc(curStatus.label)}</span>
              <span class="tk-comp-status-sel">
                <select onchange="taskComposerSetStatus(this.value)" aria-label="Change task status">${optHtml}</select>
                <svg class="tk-comp-status-caret" viewBox="0 0 12 12" fill="none"><path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </span>
            </label>
            <button class="tk-comp-photobtn" onclick="event.stopPropagation();taskComposerAddPhoto()" title="Attach a photo">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="10"/><circle cx="6" cy="7" r="1.2"/><path d="M2 11l4-4 3 3 2-2 5 4"/></svg>
              Add photo
            </button>
            ${photoTiles ? `<div class="tk-comp-photos">${photoTiles}</div>` : ''}
            <button class="tk-comp-post${canPost?' is-active':''}" onclick="event.stopPropagation();postTaskUpdate(${sel.id})">Post update</button>
          </div>
        </div>
      </div>` ;
    })() : ''}
    <div class="pgd-details-sec">
      <div class="pgd-details-title">Task activity</div>
      <div class="tlx">${activityCards || `<div class="pgd-muted" style="padding:16px 0">${(actFilter==='all' && !actSearch) ? 'No activity yet' : 'No activity matches the current filter.'}</div>`}</div>
    </div>
  </div>`;
}
/* Jump to the Pano tab, keeping the current selection. renderPano() already
   reads selId / sel.room, so a task lands on that task's photo stack and a
   group lands on the room — no extra plumbing needed. */
/* Prev/next nav handler for the Progress tab task drill-in view. */
function pgdGoto(id){
  selId = id;
  openIds.clear(); openIds.add(id);
  if(typeof renderSidebar === 'function') renderSidebar();
  if(typeof renderProgress === 'function') renderProgress();
}
// Sidebar "Update progress" button (work/closeout stages) — selects the task
// AND switches the right panel to the Progress tab so the user lands directly
// on the task's progress drill-in with its photo strip, action buttons, and
// activity feed.
/* Captions for the document's photo strip. The gallery stores no caption
   of its own yet, so the strip names each shot by the role it plays in a
   walk — which is what a contractor reading the document needs from it.
   Referenced by both the strip and the lightbox; it had been used by both
   and declared by neither, which only stayed quiet while every demo copy
   had photos switched off. */
const ART_PHOTO_CAPS = ['Existing condition', 'Detail', 'Wide shot', 'Adjacent area',
  'Access', 'Measurement reference'];
/* What a tile says about itself. One task's worth of shots sit side by
   side, so the tag naming the task would repeat down the whole strip —
   the walk is the thing that differs between them. */
function _artThumbCap(p){
  const walk = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
  if(p.source === 'video' || p._v2gAt != null) return 'Video still';
  if(p.source === 'uploaded') return 'Uploaded';
  return walk ? (walk.short || walk.label) : 'Captured';
}
/* No video mark here. Nothing in the document plays — a frame pulled out
   of the walkthrough is a photograph of the condition by the time it
   reaches a contractor, and a camera glyph on it only promises footage
   the page cannot show. Where the frame came from still matters when you
   are filing it, so the gallery keeps its mark; this is the read-only
   end of the same photo. */
function _artThumbHtml(p, code, i){
  const bg = (typeof _photoBg === 'function') ? _photoBg(p, p.id || i) : 'var(--sunken)';
  const walk = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
  const tip = [_artThumbCap(p), walk ? (walk.label || walk.short) : '', p.by || '']
    .filter(Boolean).join(' \u00b7 ');
  return `<button class="art-thumb" style="background:${bg}"
    title="${esc(tip)}" aria-label="Open photo ${i + 1} full size"
    onclick="event.stopPropagation();artOpenPhoto('${esc(code)}',${i})"></button>`;
}
/* A tile in the photos-only copy's gallery. The strip's tiles address a
   photo by its task's code and an index into that task's own set, which
   is exactly what a gallery pooled across a whole group cannot give. So
   this one carries the photo's own id and skips the lookup. */
function artOpenPhotoId(id){
  if(typeof openGalleryPhotoModal === 'function') openGalleryPhotoModal(id);
  else if(typeof openGalleryPhoto === 'function') openGalleryPhoto(id);
}
function _artGalThumbHtml(p, i){
  const bg = (typeof _photoBg === 'function') ? _photoBg(p, p.id || i) : 'var(--sunken)';
  const walk = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
  const tip = [_artThumbCap(p), walk ? (walk.label || walk.short) : '', p.by || '']
    .filter(Boolean).join(' · ');
  const arg = (typeof p.id === 'number') ? p.id : `'${esc(String(p.id))}'`;
  return `<button class="art-thumb" style="background:${bg}"
    title="${esc(tip)}" aria-label="Open photo ${i + 1} full size"
    onclick="event.stopPropagation();artOpenPhotoId(${arg})"></button>`;
}
/* The lightbox steps the task's real photo records rather than a count,
   so the "3 of 7" and the image agree with the strip you clicked. The
   element's own id used to shadow this name on window; it has its own. */
let ART_LB = {code:null, idx:0};
function _artLbList(code){
  const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.code === code) : null;
  return t ? _artPhotosFor([t], {task: t.code}) : [];
}
/* The document hands its photos to the gallery's overlay rather than a
   second viewer of its own. One full-size layout in the app, and it is
   the one that already knows how to close. */
function artOpenPhoto(code, idx){
  const list = _artLbList(code);
  const p = list[idx || 0];
  if(!p) return;
  if(typeof openGalleryPhotoModal === 'function') openGalleryPhotoModal(p.id);
  else if(typeof openGalleryPhoto === 'function') openGalleryPhoto(p.id);
}
function artCloseLightbox(){
  document.body.classList.remove('art-lb-open');
  ART_LB = {code:null, idx:0};
  const box = document.getElementById('artLightbox');
  if(box) box.innerHTML = '';
}
function artStepPhoto(delta){
  const n = _artLbList(ART_LB.code).length;
  if(!n) return;
  ART_LB.idx = (ART_LB.idx + delta + n) % n;
  artRenderLightbox();
}
/* Retired with the second viewer. It is left as a clear so any stale
   markup goes with the close rather than sitting on screen with its
   pointer events switched off, which is how the old one stuck. */
function artRenderLightbox(){
  const box = document.getElementById('artLightbox');
  if(box) box.innerHTML = '';
}
document.addEventListener('keydown', e => {
  if(!document.body.classList.contains('art-lb-open')) return;
  if(e.key==='Escape') artCloseLightbox();
  if(e.key==='ArrowLeft') artStepPhoto(-1);
  if(e.key==='ArrowRight') artStepPhoto(1);
});

function isDeferredTask(t){
  return !!(t.mods && t.mods.includes('deferred'));
}
function isTenantTask(t){
  if(t.mods && t.mods.includes('tenant')) return true;
  // Regex fallback for demo tasks that carry "Resident install / supplied"
  // in their opt/product strings but weren't tagged with the mod.
  return /resident|tenant/i.test(t.opt||'') || /resident|tenant/i.test(t.product||'');
}


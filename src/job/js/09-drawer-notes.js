/* ════════════ SIDE DRAWER (photos / notes / history) ════════════ */
let dwActiveTab='notes';
let dwCtx=null; // {type:'task', id} | {type:'room', room}
function openDrawer(id,tab){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  dwCtx={type:'task', id};
  dwSetAnchor(dwCtx);
  dwNoteLevel = 'task';   // opened from a task — default the note to it
  dwNoteResetEditState();
  dwNoteHidden = true;
  dwActiveTab=tab||'notes';
  /* The eyebrow keeps room and code — that's this task's address, not a
     count, and it's the one thing the title doesn't say. The sub-line counts
     the notes, which is what the drawer holds. */
  document.getElementById('dwTask').textContent = `${t.room} · ${t.code}`;
  document.getElementById('dwTitle').textContent = t.name;
  /* No count here. At scope and group the split tells you how the notes are
     distributed; on a single task every note is a task note, so the number
     only restated the length of the list directly beneath it. */
  { const _s = document.getElementById('dwSub'); if(_s) _s.textContent = ''; }
  document.getElementById('drawer').classList.add('open');
  /* The scrim stays down. The drawer is a panel, not a modal: it reads the
     notes at whatever level you are on, and it has to be possible to move
     around the rail while it is open. Escape and the X still close it. */
  dwTab(dwActiveTab);
}
function openGroupDrawer(room,tab){
  const items=TASKS.filter(t=>t.room===room);
  dwCtx={type:'room', room};
  dwSetAnchor(dwCtx);
  // Group drawers offer Scope and Group only, so a task-level choice
  // carried over from a task drawer has to be dropped here.
  dwNoteLevel = 'group';  // opened from a group — default the note to it
  dwNoteResetEditState();
  dwNoteHidden = true;
  dwActiveTab=tab||'notes';
  /* Same shape as the scope header: eyebrow names the level, counts sit
     under the title and describe the notes rather than the tasks. A group
     list holds the room's own notes plus its tasks'. */
  document.getElementById('dwTask').textContent = 'Group';
  document.getElementById('dwTitle').textContent = room;
  {
    const _pool = (typeof groupNotesForRoom === 'function') ? groupNotesForRoom(room) : [];
    const _tskN = _pool.filter(x => x.src && x.src.kind === 'task').length;
    const _grpN = _pool.length - _tskN;
    const _s = document.getElementById('dwSub');
    if(_s) _s.textContent =
      `${_grpN} ${_grpN === 1 ? 'group' : 'groups'} · ${_tskN} ${_tskN === 1 ? 'task' : 'tasks'}`;
  }
  document.getElementById('drawer').classList.add('open');
  dwTab(dwActiveTab);
}
/* ── The drawer follows the rail ──────────────────────────────────────
   Notes are read against a level, and the level is whatever is selected —
   so selecting a group while the drawer is open shows that group's notes
   rather than leaving yesterday's task on screen or closing on you. An
   unsaved note is written for the level it was started on, so drafts are
   held per level and handed back when you return, never carried across.
   They are dropped when the drawer closes, which is the point at which the
   user has said they are done. */
let DW_DRAFTS = {};
function _dwCtxKey(c){
  if(!c) return '';
  return c.type === 'task' ? 't' + c.id
       : c.type === 'room' ? 'g' + String(c.room)
       : 's';
}
function dwIsOpen(){
  const el = document.getElementById('drawer');
  return !!el && el.classList.contains('open');
}
function dwFollowSelection(){
  if(!dwIsOpen() || !dwCtx) return;
  /* Where the rail now is, in the drawer's own terms. */
  const next = (typeof scopeView !== 'undefined' && scopeView) ? {type:'scope'}
             : (typeof selId !== 'undefined' && selId != null) ? {type:'task', id:selId}
             : (typeof selGroupKey !== 'undefined' && selGroupKey) ? {type:'room', room:selGroupKey}
             : null;
  if(!next) return;
  const from = _dwCtxKey(dwCtx), to = _dwCtxKey(next);
  if(from === to) return;
  if((dwNoteDraft || '').trim()) DW_DRAFTS[from] = dwNoteDraft; else delete DW_DRAFTS[from];
  /* Set before the opener runs — it renders the composer on its way. */
  dwNoteDraft = DW_DRAFTS[to] || '';
  const tab = dwActiveTab;
  if(next.type === 'scope') openScopeDrawer(tab);
  else if(next.type === 'task') openDrawer(next.id, tab);
  else openGroupDrawer(next.room, tab);
}
function closeDrawer(){
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawer-scrim').classList.remove('open');
  dwCtx=null;
  DW_DRAFTS = {};
  // Walking away from the composer walks away from the approval it was
  // going to carry — nothing is approved until the note is written.
  if(typeof apClearPendingApproval === 'function') apClearPendingApproval();
}
/* Notes only. The photo tab and everything behind it moved to the photo
   manager overlay, which owns viewing and adding at every level — so the
   drawer no longer has two things to switch between and the tab bar is gone
   with it. The `tab` argument is kept because a dozen call sites pass 'notes'
   and the state is still worth tracking if a second tab ever returns. */
function dwTab(tab){
  dwActiveTab = tab || 'notes';
  if(!dwCtx) return;
  const body = document.getElementById('dwBody');
  if(dwCtx.type === 'task'){
    const t = TASKS.find(x => x.id === dwCtx.id); if(!t) return;
    body.innerHTML = dwNotes(taskNotes(t));
  } else if(dwCtx.type === 'scope'){
    body.innerHTML = dwNotes(scopeNotesPool());
  } else {
    body.innerHTML = dwNotes(groupNotesForRoom(dwCtx.room));
  }
}

/* ── notes (shared, by list) ─────────────────────────────────────
   Also renders a composer at the bottom (textarea + Save note button)
   so users can drop a new note without leaving the drawer. */
let dwNoteDraft = '';
/* Composer state for the notes tab. Both reset on every drawer open so the
   note type always matches the surface you opened from, and visibility never
   silently inherits a choice made about a different note. */
let dwNoteLevel = 'task';   // 'scope' | 'group' | 'task' | 'approval'
let dwNoteHidden = true;    // true = internal, hidden from the contractor
/* Scope, group, task. Option was offered but a note has nowhere to live at
   that level — the drawer opens on a scope, a group or a task, never on a
   single option, so filing one there put it out of reach of every surface
   that reads notes back. */
const DW_NOTE_LEVELS = [
  {id:'scope',    label:'Scope'},
  {id:'group',    label:'Group'},
  {id:'task',     label:'Task'},
  /* No Approval level. Every entry here answers one question — what does
     this note belong to — and approval was a different kind of answer
     sharing the list. An internal note covers writing something down
     alongside a decision. */
];
/* Which photo kinds the picker offers. From a group drawer an upload has no
   task to attach to, so Task isn't a choice it can honour — Group is the only
   one, and it's already the default. The control stays rather than
   disappearing: it says what will happen to the upload. */
/* Which levels the picker offers. A group drawer has no single task in
   context, so Task and Option aren't choices it can honour — offering them
   would let you file a note against nothing. */
/* Crumbs name the thing, not the tier: "Kitchen" rather than "Group",
   because that is what the header above says and what the note will read
   as once filed. */
function dwNoteCrumbLabel(l){
  if(l.id === 'scope') return 'Scope';
  /* Named off the anchor, so a crumb keeps its label after the view has
     moved away from it — "Kitchen" still says Kitchen while you are
     reading the scope. */
  const t = (DW_ANCHOR.taskId != null && typeof TASKS !== 'undefined')
    ? TASKS.find(x => x.id === DW_ANCHOR.taskId) : null;
  if(l.id === 'group') return DW_ANCHOR.room || (t && t.room) || 'Group';
  /* The code, not the name — the full task name is the title below. */
  return (t && t.code) || 'Task';
}

/* ── Where the tray was opened from ────────────────────────────────────
   The crumbs used to be built from the level the tray was currently on,
   which was fine while they only chose where a new note would be filed. As
   navigation they cannot be: stepping up to Scope would rebuild them as a
   single crumb and strand you there with no way back down to the room you
   came from. So the trail is anchored to the deepest level the tray was
   opened on, and the crumb you press moves the view within that trail.

   The anchor is set by the rail — selecting a task or a group — and left
   alone when a crumb is what moved the tray. */
let DW_ANCHOR = {room:null, taskId:null};
let _dwKeepAnchor = false;
function dwSetAnchor(ctx){
  if(_dwKeepAnchor) return;
  if(!ctx || ctx.type === 'scope'){ DW_ANCHOR = {room:null, taskId:null}; return; }
  if(ctx.type === 'task'){
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === ctx.id) : null;
    DW_ANCHOR = {room: t ? t.room : null, taskId: ctx.id};
    return;
  }
  DW_ANCHOR = {room: ctx.room, taskId: null};
}
function dwNoteLevelsFor(){
  /* Scope is always reachable. The room and the task appear when the tray
     was opened on one — not when it happens to be showing one, which is
     what kept the trail from surviving a step upward. */
  const out = [DW_NOTE_LEVELS[0]];
  if(DW_ANCHOR.room)   out.push(DW_NOTE_LEVELS[1]);
  if(DW_ANCHOR.taskId != null) out.push(DW_NOTE_LEVELS[2]);
  return out;
}

function dwNoteLevelLabel(){
  // Index 2 is Task, still the last entry now that Option is gone.
  return (DW_NOTE_LEVELS.find(l => l.id === dwNoteLevel) || DW_NOTE_LEVELS[2]).label;
}

/* ── Note edit / delete ──────────────────────────────────────────────
   Scoped to USER_NOTES — the notes written in this session. Seeded notes
   are attributed to other people, so they carry no controls; editing
   someone else's note isn't a thing this surface should allow.
   Only one pending action at a time: opening an editor clears a pending
   delete and vice versa, so the list never shows two half-finished
   states at once. */
let dwNoteEditIdx = null;
let dwNoteEditDraft = '';
let dwNoteEditHidden = true;
let dwNoteDeleteIdx = null;
/* Reads through dwNoteKey like everything else. This still looked notes up
   under a bare task id — the shape they were stored in before scope and
   group notes needed their own keys — so it returned null for every context
   and Edit and Delete silently did nothing. */
/* One definition, used by both the tag builder and the card class. They sit
   either side of each other in the render and were drifting apart. */
function _isApprovalNote(n){
  return !!n && (n.kind === 'approval' || n.kind === 'review' || n.level === 'approval');
}

function _dwMyNotes(){
  const k = (typeof dwNoteKey === 'function') ? dwNoteKey() : null;
  return (k && USER_NOTES[k]) ? USER_NOTES[k] : null;
}
// The drawer isn't the only place these notes show — the task view's notes
// module previews the newest one. Repaint it after any change, or a deleted
// note lingers there until something else forces a render.
function _dwNotesChanged(){
  if(typeof dwTab === 'function') dwTab('notes');
  if(typeof renderWork === 'function') renderWork();
}
function dwNoteResetEditState(){
  dwNoteEditIdx = null; dwNoteEditDraft = ''; dwNoteDeleteIdx = null;
}
function dwNoteEdit(i){
  const mine = _dwMyNotes();
  if(!mine || !mine[i]) return;
  dwNoteEditIdx = i;
  dwNoteEditDraft = mine[i].body || '';
  dwNoteEditHidden = !!mine[i].hidden;
  dwNoteDeleteIdx = null;
  if(typeof dwTab === 'function') dwTab('notes');
}
function dwNoteEditSetDraft(v){ dwNoteEditDraft = v; }
function dwNoteEditSetHidden(v){
  dwNoteEditHidden = !!v;
  document.querySelectorAll('.dw-note-evis').forEach(b => {
    b.classList.toggle('on', (b.dataset.evis === 'internal') === dwNoteEditHidden);
  });
}
function dwNoteEditCancel(){
  dwNoteEditIdx = null; dwNoteEditDraft = '';
  if(typeof dwTab === 'function') dwTab('notes');
}
function dwNoteEditSave(){
  const mine = _dwMyNotes();
  if(!mine || dwNoteEditIdx === null || !mine[dwNoteEditIdx]) return;
  const body = (dwNoteEditDraft || '').trim();
  // Emptying the box is a delete in disguise; say so rather than silently
  // storing a blank note.
  if(!body){ if(typeof toast === 'function') toast('A note can\'t be empty — delete it instead'); return; }
  const entry = mine[dwNoteEditIdx];
  entry.body = body;
  entry.hidden = dwNoteEditHidden;
  entry.edited = true;
  dwNoteEditIdx = null; dwNoteEditDraft = '';
  _dwNotesChanged();
  if(typeof toast === 'function') toast('Note updated');
}
function dwNoteDeleteAsk(i){
  dwNoteDeleteIdx = i; dwNoteEditIdx = null;
  if(typeof dwTab === 'function') dwTab('notes');
}
function dwNoteDeleteCancel(){
  dwNoteDeleteIdx = null;
  if(typeof dwTab === 'function') dwTab('notes');
}
function dwNoteDelete(i){
  const mine = _dwMyNotes();
  if(!mine || !mine[i]) return;
  mine.splice(i, 1);
  // Drop the empty array so the count logic elsewhere sees no key at all.
  const _k = (typeof dwNoteKey === 'function') ? dwNoteKey() : null;
  if(!mine.length && _k) delete USER_NOTES[_k];
  dwNoteResetEditState();
  _dwNotesChanged();
  if(typeof toast === 'function') toast('Note deleted');
}
/* Overflow menu open/close. Follows the .pgd-filter pattern — an .open class
   on the wrapper reveals the menu — with one addition: the notes list scrolls
   and clips its overflow, so a menu on one of the last rows would be cut off.
   Measure the room below the trigger and flip upward when there isn't any. */
function toggleDwNoteMenu(i){
  const el = document.getElementById('dwNoteMenu-' + i);
  if(!el) return;
  const wasOpen = el.classList.contains('open');
  document.querySelectorAll('.dw-note-menu.open').forEach(m => m.classList.remove('open'));
  if(wasOpen) return;   // second click on the same trigger closes it
  const list = el.closest('.dw-notes-list');
  if(list){
    const room = list.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom;
    el.classList.toggle('up', room < 84);
  }
  el.classList.add('open');
}
/* Header dropdowns. Same .open-class pattern as the other custom menus.
   Picking an option calls the field's existing setter, which re-renders the
   header — so unlike the note composer there's nothing to patch in place;
   the menu comes back closed on its own. */
function toggleHdrDd(id){
  const el = document.getElementById(id);
  if(!el) return;
  const wasOpen = el.classList.contains('open');
  document.querySelectorAll('.sec-hdr-dd.open').forEach(d => d.classList.remove('open'));
  if(!wasOpen) el.classList.add('open');
}
/* Builds one. `cur` is the value in effect, `opts` is [{value,label}], and
   `onPick` is a call template with __V__ standing in for the chosen value. */
function hdrDdHtml(id, cur, opts, onPick, extraCls){
  const sel = opts.find(o => o.value === cur) || opts[0];
  const items = opts.map(o =>
    `<button class="pgd-filter-item${o.value === cur ? ' on' : ''}" role="option" data-v="${esc(o.value)}"
       aria-selected="${o.value === cur}"
       onclick="event.stopPropagation();${onPick.replace('__V__', "'" + String(o.value).replace(/'/g, "\\'") + "'")}">
       <span class="pgd-filter-tick">&#10003;</span><span>${esc(o.label)}</span>
     </button>`).join('');
  return `<span class="pgd-filter sec-hdr-dd${extraCls ? ' ' + extraCls : ''}" id="${id}">
    <button type="button" class="pgd-filter-btn" aria-haspopup="listbox"
      onclick="event.stopPropagation();toggleHdrDd('${id}')">
      <span>${esc(sel ? sel.label : '')}</span>
      <svg viewBox="0 0 12 12"><path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
    </button>
    <div class="pgd-filter-menu" role="listbox" onclick="event.stopPropagation()">${items}</div>
  </span>`;
}
function toggleDwNoteLevel(){
  const d = document.getElementById('dwNoteLvlDd');
  if(d) d.classList.toggle('open');
}
/* The eyebrow above the title is already the trail — Scope, the room, the
   task code. Linking it is all that was needed; a second row of crumbs
   under the title repeated what this line was already saying.

   Called from every place that can change the level, because the eyebrow
   lives in the drawer header and nothing re-renders it on its own. */
function dwSyncCrumbs(){
  const eyebrow = document.getElementById('dwTask');
  if(!eyebrow) return;
  /* The trail is drawn from the anchor, not from where the tray happens to
     be, so stepping up to the scope keeps the room and task you came from
     on screen and reachable. It is suppressed only when there is genuinely
     nowhere else to go — the tray opened on the scope itself, where the
     eyebrow reads "Scope" on its own. */
  const lv = (typeof dwNoteLevelsFor === 'function') ? dwNoteLevelsFor() : [];
  if(lv.length < 2){
    /* Clear the class too — the eyebrow is shared, and a drawer opened on
       a task and then on the scope would keep the crumb layout with plain
       text sitting in it. */
    eyebrow.classList.remove('is-crumbs');
    return;
  }
  eyebrow.classList.add('is-crumbs');
  eyebrow.innerHTML = lv.map((l, i) => `${i ? '<span class="dw-nc-sep">\u203a</span>' : ''}<button type="button"
      class="dw-nc${dwNoteLevel === l.id ? ' on' : ''}"
      onclick="event.stopPropagation();dwGoNoteLevel('${l.id}')">${esc(dwNoteCrumbLabel(l))}</button>`).join('');
}

/* A crumb re-levels the tray: it lists that level's notes and files a new
   one there. It does not move the rail — the page behind stays where it
   was, which is what makes this a way of reading around a task rather than
   a second navigation. Selecting something in the rail still re-levels the
   tray to match, as it always did. */
function dwGoNoteLevel(v){
  if(v === dwNoteLevel) return;
  const tab = (typeof dwActiveTab !== 'undefined') ? dwActiveTab : 'notes';
  _dwKeepAnchor = true;
  try{
    if(v === 'scope' && typeof openScopeDrawer === 'function') openScopeDrawer(tab);
    else if(v === 'group' && DW_ANCHOR.room && typeof openGroupDrawer === 'function')
      openGroupDrawer(DW_ANCHOR.room, tab);
    else if(v === 'task' && DW_ANCHOR.taskId != null && typeof openDrawer === 'function')
      openDrawer(DW_ANCHOR.taskId, tab);
  } finally { _dwKeepAnchor = false; }
}
function pickDwNoteLevel(v){
  dwNoteLevel = v;
  dwSyncCrumbs();
  /* The placeholder names the level too, so it has to follow this picker as
     well as the visibility toggle — set before the early return below, which
     bails when the dropdown isn't in the DOM. */
  const _ta = document.getElementById('dwNoteInput');
  if(_ta && typeof dwNotePlaceholder === 'function') _ta.placeholder = dwNotePlaceholder();
  const d = document.getElementById('dwNoteLvlDd');
  if(!d) return;
  d.classList.remove('open');
  // Patch the button label and ticks in place instead of re-rendering the
  // tab — same reason as the visibility toggle: a re-render would rebuild
  // the textarea and drop whatever's half-written in it.
  const lbl = d.querySelector('.pgd-filter-btn .dw-note-lvl-cur');
  if(lbl) lbl.textContent = dwNoteLevelLabel();
  d.querySelectorAll('.pgd-filter-item').forEach(b => {
    const on = b.dataset.lvl === v;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', String(on));
  });
}
/* "task" / "group" / "scope" — whichever level the note is being filed at,
   so the sentence stays true when the level picker changes. */
function dwNoteLevelNoun(){
  const l = (typeof dwNoteLevel !== 'undefined') ? dwNoteLevel : 'task';
  return l === 'scope' ? 'scope' : l === 'group' ? 'group' : 'task';
}

function dwNotePlaceholder(){
  return dwNoteHidden
    ? `Add an internal comment about this ${dwNoteLevelNoun()}…`
    : `Add external instructions about this ${dwNoteLevelNoun()}…`;
}

function dwNoteSetHidden(v){
  dwNoteHidden = !!v;
  const _ta = document.getElementById('dwNoteInput');
  if(_ta) _ta.placeholder = dwNotePlaceholder();
  // Toggled in place rather than re-rendering the tab — a full re-render
  // would rebuild the textarea and drop the caret mid-sentence.
  document.querySelectorAll('.dw-note-vis-btn').forEach(b => {
    b.classList.toggle('on', (b.dataset.vis === 'internal') === dwNoteHidden);
    b.setAttribute('aria-pressed', String((b.dataset.vis === 'internal') === dwNoteHidden));
  });
  dwSyncCrumbs();
  const hint = document.getElementById('dwNoteHint');
  if(hint){
    /* Says where the note ends up, not just who can read it. A note that
       prints on the artifact is a different commitment from one that stays
       in the app, and that's the part someone needs before typing rather
       than after. */
    /* Both descriptions at once, separated by a rule, with the selected
       one lit. Swapping the text on toggle meant you could only read one
       at a time — and the question people actually have is what the
       difference is, which a single line can never answer. */
    /* Reads the org chip so the tooltip names the actual organisation
       rather than "the project team", which told you nothing about who
       that is. */
    const _chip = document.getElementById('orgChip');
    const _org = (_chip ? _chip.textContent.trim() : '') || 'Kaiizen';
    hint.innerHTML =
      `<span class="dw-hint-row${dwNoteHidden ? ' on' : ''}">`
      + `<b>Internal comment.</b> Visible to ${esc(_org)}. Never appears on artifacts.</span>`
      + `<span class="dw-hint-row${!dwNoteHidden ? ' on' : ''}">`
      + `<b>External instruction.</b> Visible to the assigned contractor. Appears on artifacts.</span>`;
    hint.classList.toggle('is-external', !dwNoteHidden);
  }
}

let USER_NOTES = {}; // { taskId: [{who, role, when, body}, ...] }
/* Toggles Save with the draft. Patched in place rather than re-rendering —
   a re-render would rebuild the textarea and drop the caret mid-sentence,
   the same reason the level and visibility controls patch themselves. */
function _dwSyncSaveEnabled(){
  const b = document.getElementById('dwNoteSave');
  if(b) b.disabled = !((dwNoteDraft || '').trim());
}

function dwNoteSetDraft(v){ dwNoteDraft = v; _dwSyncSaveEnabled(); }

/* Keyboard save. Named dwNoteSubmitKey, not dwNoteKey — that name already
   belongs to the storage-key resolver, and declaring it twice meant one
   silently replaced the other. Guarded on the same emptiness check the
   button uses, so the shortcut can't do what the disabled button wouldn't. */
function dwNoteSubmitKey(e){
  if(!e) return;
  if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)){
    e.preventDefault();
    if((dwNoteDraft || '').trim()) dwSaveNote();
  }
}
/* One key per drawer context. Notes were only ever stored under a task id,
   so anything written from the scope or group drawer was built, toasted as
   saved, and dropped on the floor — the list re-rendered from seed data and
   the note was gone. */
function dwNoteKey(ctx){
  const c = ctx || dwCtx;
  if(!c) return null;
  if(c.type === 'task') return 'task:' + c.id;
  if(c.type === 'room') return 'room:' + c.room;
  return 'scope';
}

function dwSaveNote(){
  const body = (dwNoteDraft||'').trim();
  if(!body){ if(typeof toast==='function') toast('Write something first'); return; }
  if(!dwCtx){ return; }
  // A note written to carry an approval is the record of a decision, not a
  // remark about one. Stamped here so the card can show it as such — read
  // before the entry is built, since the approval fires after the save.
  const _decisionNote = (typeof apPendingApproval !== 'undefined' && apPendingApproval)
    ? ((typeof _decisionVerb === 'function' && _decisionVerb() === 'approve') ? 'approval' : 'review')
    : null;
  const now = new Date();
  const when = now.toLocaleDateString('en-US',{month:'short',day:'numeric'}) + ' · ' +
               now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(' ','').toLowerCase();
  const entry = { who:'You', role:'Admin', when, _t: now.getTime(), body,
                  level: dwNoteLevel, hidden: dwNoteHidden,
                  kind: _decisionNote || undefined };
  /* Where the note was written, so a scope or group list can say which task
     or room it came from. The level picker says where it's filed; this says
     where it was made. */
  entry.src = (dwCtx.type === 'task')
    ? (() => { const _t = TASKS.find(t => t.id === dwCtx.id) || {};
        return {kind:'task', id:dwCtx.id, label:_t.name || '', group:_t.room || ''}; })()
    : (dwCtx.type === 'room') ? {kind:'group', label:dwCtx.room} : {kind:'scope', label:'Scope'};
  const _k = dwNoteKey();
  if(_k){
    if(!USER_NOTES[_k]) USER_NOTES[_k] = [];
    USER_NOTES[_k].unshift(entry);
  }
  dwNoteDraft = '';
  // Type and visibility deliberately persist after saving — consecutive
  // notes on the same surface are usually the same kind.
  _dwNotesChanged(); // re-render with the new note + clear draft
  if(typeof toast === 'function') toast('Note saved');
  // "Approve with note" parks the approval here so the note is what commits
  // it. Cleared first, so a failure below can't leave it primed to fire on
  // the next unrelated note.
  if(typeof apPendingApproval === 'function' || apPendingApproval){
    const run = apPendingApproval;
    apPendingApproval = null;
    if(typeof closeDrawer === 'function') closeDrawer();
    try{ run(); }catch(e){ console.error('approve-with-note failed', e); }
  }
}
function dwNotes(notes){
  // Prepend any user-saved notes so freshly-added entries surface first.
  let all = notes || [];
  // The user's own notes are prepended, so any merged-list index below
  // mineCount maps straight onto USER_NOTES — no second lookup, and no
  // chance of offering Edit on someone else's note.
  const _k = (typeof dwNoteKey === 'function') ? dwNoteKey() : null;
  const _mine = (_k && USER_NOTES[_k]) ? USER_NOTES[_k] : [];
  /* A scope list also shows what was written in its groups and tasks —
     otherwise a note filed from the Kitchen drawer is invisible from the
     scope, which is the level someone reviews from. */
  let _inherited = [];
  if(dwCtx && dwCtx.type === 'scope'){
    _inherited = Object.keys(USER_NOTES)
      .filter(k => k !== 'scope')
      .flatMap(k => USER_NOTES[k]);
  } else if(dwCtx && dwCtx.type === 'room'){
    _inherited = Object.keys(USER_NOTES)
      .filter(k => k.startsWith('task:'))
      .flatMap(k => USER_NOTES[k])
      .filter(n => {
        const t = TASKS.find(x => x.id === (n.src && n.src.id));
        return t && t.room === dwCtx.room;
      });
  }
  /* Newest first across the whole set, own notes and inherited alike —
     grouping by source would bury a note written a minute ago under a room
     that happens to sort earlier. */
  const _own = [..._mine, ..._inherited].sort((a, b) => (b._t || 0) - (a._t || 0));
  const mineCount = _own.length;
  /* Dedupe by identity before merging. The scope list's own source already
     walks the task notes, so anything inherited here was arriving twice —
     same object, rendered once from each path. */
  if(_own.length) all = [..._own, ...all.filter(n => !_own.includes(n))];
  const listHtml = all.length ? all.map((n,i)=>{
    const isMine = i < mineCount;
    const isSelf = IS_CONTRACTOR && n.who === MY_CONTRACTOR;
    /* "External · Request" is gone. It labelled every note the contractor
       didn't write themselves, which is most of them, so it marked the
       normal case rather than the exception — and it named a visibility
       model that was pulled out of the composer earlier. */
    const badge = '';
    /* No role pill. It repeated on every card in a list where the author's
       name already identifies them, and it was the widest thing in the meta
       row — squeezing the time and, with a long role, wrapping the line. */
    const role = '';
    /* How the note was drafted, in the same place and treatment the editor's
       preview uses. Provenance, not authorship — the note is still the
       manager's, and they will edit it. */
    const byTag = n.by ? `<span class="dw-note-by">${esc(n.by)}</span>` : '';
    /* Where the note came from. Only shown when it isn't obvious: reading a
       task's own drawer, every note is that task's, so a tag on each would
       be noise. From the scope or a group the list is mixed, and without it
       "General notes about the space" gives no clue which space. */
    /* Below the body, on its own line. A task name can run to seventy
       characters; on the meta row it either clipped to uselessness or shoved
       the timestamp off the end. Full width it can say the whole thing —
       and it has room for the group as well, which a task name alone
       doesn't give you: "Cabinets" could be any room. */
    const _visKnown = Object.prototype.hasOwnProperty.call(n, 'hidden');
    const visCls = _visKnown ? (n.hidden ? ' is-internal' : ' is-external') : '';
    /* The word as well as the colour — an edge stripe alone asks people to
       remember which tone means which, and this is the one property with a
       consequence outside the app. Declared above srcTag because the tag row
       renders it first, ahead of the location. */
    /* No visibility tag on an approval note. Every approval is internal, so
       the pair said the same thing twice — and the green edge with its tick
       already marks the card as a decision rather than a remark. */
    const visTag = (_visKnown && !_isApprovalNote(n))
      ? `<span class="dw-note-vis-tag ${n.hidden ? 'is-internal' : 'is-external'}">${n.hidden ? 'Internal' : 'External'}</span>`
      : '';
    /* The group's own notes keep their chip in the group drawer. Suppressing
       it was logical — the drawer is that room — but it left half the rows
       with a location chip and half without, so the column of chips broke up
       and the list read as two kinds of thing. Every row carries one now:
       KITCHEN for the room's own, KITCHEN › CABINETS for a task's. */
    const srcTag = (n.src && dwCtx && dwCtx.type !== 'task')
      ? `<div class="dw-note-src is-${n.src.kind}">${visTag}${
          n.src.kind === 'task' && n.src.group
            ? `<span class="dw-note-src-grp">${esc(n.src.group)}</span><span class="dw-note-src-sep">›</span><span class="dw-note-src-task">${esc(n.src.label || '')}</span>`
            /* Wrapped too. Group-only and scope-only sources were emitted as
               bare text, so the `.dw-note-src > span` rule had nothing to
               style — task sources got pills and these didn't. */
            : `<span class="dw-note-src-grp">${esc(n.src.label || '')}</span>`}</div>`
      : (visTag ? `<div class="dw-note-src">${visTag}</div>` : '');
    /* A note filed with a progress update wears that status and takes its
       colour on the left edge — the same pill vocabulary the rows use, so a
       Rework note is red in the drawer exactly as the task is in the rail. */
    const st = n.status && typeof STATUS !== 'undefined' && STATUS[n.status] ? STATUS[n.status] : null;
    const stTag = st
      ? `<span class="dw-note-status ${st.cls}">${esc((typeof TUP_STATUSES !== 'undefined'
          ? (TUP_STATUSES.find(o => o.key === n.status) || {}).label : '') || st.label)}</span>`
      : '';
    const _srcTag = srcTag;
    // Level and visibility only exist on notes written through this
    // composer; seeded notes predate them and stay unchipped rather
    // than being labelled with a guess.
    /* The level pill only earns its place when it differs from the source —
       a note written on Cabinets and filed at task level doesn't need CABINETS
       and TASK side by side. It stays visible for the case it exists for: a
       note written on a task but filed up at group or scope. */
    const _lvlRedundant = n.src && (
      (n.src.kind === 'task'  && n.level === 'task')  ||
      (n.src.kind === 'group' && n.level === 'group') ||
      (n.src.kind === 'scope' && n.level === 'scope'));
    const lvl = (n.level && !_lvlRedundant)
      ? `<span class="dw-note-lvl">${esc((DW_NOTE_LEVELS.find(l=>l.id===n.level)||{}).label || n.level)}</span>`
      : '';
    /* The Internal badge went with the visibility control. It was still
       rendering off n.hidden, which defaults true — so every note written
       after the toggle was removed came back labelled Internal by a feature
       that no longer exists. */
    const intBadge = '';
    const edited = n.edited ? `<span class="dw-note-edited">&middot; edited</span>` : '';
    /* An approval note gets the stripe the card already uses to say what kind
       of note something is, plus a tick on the author line. The tick echoes
       the APPROVED control the note was written from, so the two read as the
       same event rather than a note that happens to be green. */
    /* Filing a note at the Approval level makes it an approval note. Only
       n.kind was checked, which the approve button sets — a note written
       through the level picker stored level:'approval' and came back grey. */
    const isApproval = _isApprovalNote(n);
    const apTick = isApproval
      ? `<span class="dw-note-aptick" title="Written to ${n.kind === 'review' ? 'review' : 'approve'}"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg></span>`
      : '';
    // Editing happens in place: the note keeps its position and its meta row,
    // so you can still see who wrote it and when while rewriting the body.
    /* Visibility only exists on notes written through the composer. Testing
       n.hidden alone marked every seeded note internal, since undefined is
       falsy but the flag was never set — so the class keys off the property
       being present, not its value. */
    if(isMine && dwNoteEditIdx === i){
      return `<div class="dw-note is-editing${visCls}${isApproval?' is-approval':''}${st?' has-status '+st.cls:''}">
        <div class="dw-note-meta">
          ${apTick}<span class="dw-note-who">${n.who}</span>${byTag}${stTag}${role}${lvl}
          <span class="dw-note-when">${n.when}</span>${edited}
        </div>
        <textarea class="dw-note-edit-input" oninput="dwNoteEditSetDraft(this.value)"
          aria-label="Edit note">${esc(dwNoteEditDraft)}</textarea>
        <div class="dw-note-edit-row">
          <span class="dw-note-evis-seg" role="group" aria-label="Who can see this note">
            <button type="button" class="dw-note-evis${dwNoteEditHidden ? ' on' : ''}" data-evis="internal"
              aria-pressed="${dwNoteEditHidden}" title="Only the team sees this note"
              onclick="event.stopPropagation();dwNoteEditSetHidden(true)">Internal</button>
            <button type="button" class="dw-note-evis${dwNoteEditHidden ? '' : ' on'}" data-evis="external"
              aria-pressed="${!dwNoteEditHidden}" title="Goes out on the scope of work"
              onclick="event.stopPropagation();dwNoteEditSetHidden(false)">External</button>
          </span>
          <div class="dw-note-edit-acts">
            <button type="button" class="dw-note-act" onclick="event.stopPropagation();dwNoteEditCancel()">Cancel</button>
            <button type="button" class="dw-note-act is-primary" onclick="event.stopPropagation();dwNoteEditSave()">Save</button>
          </div>
        </div>
      </div>`;
    }
    // Actions live in the overflow menu; deleting from it drops through to
    // the inline confirm below rather than firing straight from the menu.
    const acts = isMine ? `<span class="pgd-filter dw-note-menu" id="dwNoteMenu-${i}">
      <!-- No title attribute: it drew a native tooltip on hover that said
           nothing the menu doesn't say the moment you open it. aria-label
           stays, so screen readers still name the control. -->
      <button type="button" class="dw-note-menu-btn" aria-haspopup="menu" aria-label="Note actions"
        onclick="event.stopPropagation();toggleDwNoteMenu(${i})">
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="3.4" r="1.35"/><circle cx="8" cy="8" r="1.35"/><circle cx="8" cy="12.6" r="1.35"/></svg>
      </button>
      <div class="pgd-filter-menu" role="menu" onclick="event.stopPropagation()">
        <button type="button" class="pgd-filter-item" role="menuitem" onclick="event.stopPropagation();dwNoteEdit(${i})">Edit</button>
        <button type="button" class="pgd-filter-item is-danger" role="menuitem" onclick="event.stopPropagation();dwNoteDeleteAsk(${i})">Delete</button>
      </div>
    </span>` : '';
    /* Overlaid on the note rather than appended under it. Appended, the row
       pushed everything below it down and read as two more chips in a card
       that already has chips — easy to skim past for a step that destroys
       something. Over the card at button size, it's the only thing you can
       act on until you answer it. */
    /* No question line. "Confirm delete" carries the question in the verb,
       and the overlay covering the note already says which one is at stake —
       the sentence was restating both. */
    const confirmRow = (isMine && dwNoteDeleteIdx === i) ? `<div class="dw-note-confirm">
      <span class="dw-note-confirm-btns">
        <button type="button" class="dw-note-cbtn is-danger" onclick="event.stopPropagation();dwNoteDelete(${i})">Confirm delete</button>
        <button type="button" class="dw-note-cbtn" onclick="event.stopPropagation();dwNoteDeleteCancel()">Keep</button>
      </span>
    </div>` : '';
    return `<div class="dw-note${IS_CONTRACTOR && !isSelf?' external':''}${visCls}${isApproval?' is-approval':''}${st?' has-status '+st.cls:''}${isMine?' has-menu':''}">
      <div class="dw-note-meta">
        ${apTick}<span class="dw-note-who">${n.who}</span>${byTag}${stTag}${role}${lvl}${intBadge}
        <span class="dw-note-when">${n.when}</span>${edited}
        ${badge}
      </div>
      <div class="dw-note-body">${n.body}</div>${srcTag}${confirmRow}${acts}</div>`;
  }).join('') : `<div class="dw-empty">No notes yet.</div>`;
  // Composer sits pinned at the bottom of the drawer body.
  const levelOpts = dwNoteLevelsFor().map(l =>
    `<button class="pgd-filter-item${l.id === dwNoteLevel ? ' on' : ''}" role="option" data-lvl="${l.id}"
       aria-selected="${l.id === dwNoteLevel}" onclick="event.stopPropagation();pickDwNoteLevel('${l.id}')">
       <span class="pgd-filter-tick">&#10003;</span><span>${l.label}</span>
     </button>`).join('');
  const composerHtml = `<div class="dw-note-composer">
    <!-- Field first. The level picker and the visibility toggle used to sit
         above it, directly under the last note, where nothing marked the end
         of the list — so two controls in that position read as filters over
         the notes rather than settings for the one being written.

         They sit on the action row now, beside the button they modify. The
         description travels with them, since it explains the toggle. -->
    <!-- Cmd/Ctrl+Enter saves. Plain Enter stays a line break: this field is
         150px tall and holds instructions a contractor works from, so
         submitting on Enter would make a two-paragraph note impossible to
         write. -->
    <textarea class="dw-note-input" id="dwNoteInput"
      placeholder="${esc(dwNotePlaceholder())}"
      onkeydown="dwNoteSubmitKey(event)"
      oninput="dwNoteSetDraft(this.value)">${esc(dwNoteDraft||'')}</textarea>
    <div class="dw-note-composer-actions">
      <div class="dw-note-opts">
        <!-- The trail lives in the drawer header now, not down here. Above
             the Internal/External toggle it sat between the note and the
             button, so the composer read: type, then choose where, then
             choose who, then save. Where a note is filed is context for
             writing it, which is what a header is for. -->
        <span class="dw-note-vis" role="group" aria-label="Note visibility">
          <button type="button" class="dw-note-vis-btn" data-vis="internal" aria-pressed="false"
            onclick="event.stopPropagation();dwNoteSetHidden(true)">Internal</button>
          <button type="button" class="dw-note-vis-btn" data-vis="external" aria-pressed="false"
            onclick="event.stopPropagation();dwNoteSetHidden(false)">External</button>
        </span>
        <!-- The explanation moved in here. As a line of copy it had nowhere
             good to sit: above the toggle it preceded the thing it described,
             below the button it orphaned the action. Attached to the control
             it explains, it costs no layout and is available on demand. -->
        <span class="dw-note-info" id="dwNoteInfo" tabindex="0" role="note" aria-label="">
          <!-- Hexagon, not a circle — matches the supplied Streamline Cyber
               mark. Drawn on the same 24 grid it was authored on so the
               proportions hold at 15px. -->
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.7 21 6.85v10.3L12 22.3 3 17.15V6.85Z"/><path d="M12 10.9v6.2"/><path d="M12 7.1v.9"/></svg>
          <span class="dw-note-info-tip" id="dwNoteHint"></span>
        </span>
      </div>
      <!-- Disabled until there's something to save. Nothing previously said
           the button wouldn't work on an empty field; it just toasted at you
           after the click. -->
      <button class="dw-note-save" id="dwNoteSave" ${(dwNoteDraft||'').trim() ? '' : 'disabled'}
        title="Save note (⌘↵)"
        onclick="event.stopPropagation();dwSaveNote()">Save note</button>
    </div>

    ${(() => {
      /* Painted on the next frame: dwNoteSetHidden only ever ran on a click,
         so a freshly-opened composer showed two unselected buttons and an
         empty description. */
      setTimeout(() => { if(typeof dwNoteSetHidden === 'function') dwNoteSetHidden(dwNoteHidden); }, 0);
      return '';
    })()}
  </div>`;
  return `<div class="dw-notes-wrap"><div class="dw-notes-list">${listHtml}</div>${composerHtml}</div>`;
}
/* task notes : sized to t.notes count */
function taskNotes(t){
  /* Seeded notes carry a visibility too. Without one the whole demo list
     rendered unmarked, so the internal/external treatment only ever showed
     on notes typed during the session — which is to say, almost never.

     Assigned by who the note is addressing: anything written *to* the
     contractor is external, anything the team says about the job is
     internal. */
  const pool=[
    {who:'G. Han', role:'Field agent', hidden:false, when:'Apr 18 · 9:42a', body:'Captured during initial scan. Existing condition worse than listing photos suggested — see the wide shot for context. Please confirm you can work around the plumbing stub on the east wall.'},
    {who:'A. Novak', role:'Project manager', hidden:false, when:'Apr 21 · 2:15p', body:'Flagged this line for you to confirm before we lock scope. Send back any concerns or a revised estimate and we\'ll adjust before publish.'},
    {who:'O. Weiss', role:'Project manager', hidden:true, when:'Apr 22 · 8:30a', body:'Homeowner has approved the allowance shown. You\'re clear to proceed once the product SKU is picked. Ping me if the pricing runs long.'},
    {who:'Apex Carpentry', role:'Contractor · you', hidden:false, when:'Apr 24 · 1:12p', body:'Measured on site. Will need an extra day for the return panel.'},
  ];
  return pool.slice(0, t.notes||0);
}
function roomPhotoCount(room){ return TASKS.filter(t=>t.room===room).reduce((s,t)=>s+(t.photos||0),0) ? Math.min(6, 2+TASKS.filter(t=>t.room===room).length) : 0; }
function roomNotes(room){
  // room-level notes are about the space as a whole
  const base=[
    {who:'G. Han', role:'Field agent', hidden:false, when:'Apr 18 · 9:40a', body:`Whole-room scan of the ${room.toLowerCase()}. Walkthrough video shows access, plumbing, and existing conditions — please review before you start on any line items in here.`},
    {who:'A. Novak', role:'Project manager', hidden:true, when:'Apr 21 · 2:05p', body:'General notes about the space: nothing structural to flag, but please protect adjacent surfaces during work. Let us know if you need a dumpster staged.'},
  ];
  return base;
}
function dwHistory(t){
  const evt=[
    {when:'Apr 18 · 9:42a', what:'<b>Captured</b> by Field Agent during 1st scan'},
    {when:'Apr 19 · 11:03a', what:'<b>Added to scope</b> by Scope Builder'},
    {when:'Apr 21 · 2:15p', what:'<b>Status</b> set to ' + (STATUS[t.status]||STATUS.not_started).label},
  ];
  if(t.gc) evt.push({when:'Apr 21 · 2:20p', what:`<b>Contractor</b> assigned : ${t.gc}`});
  return `<div class="dw-hist">`+evt.map(e=>`<div class="dw-evt"><div class="dw-evt-when">${e.when}</div><div class="dw-evt-what">${e.what}</div></div>`).join('')+`</div>`;
}
function dwRoomHistory(room){
  const items=TASKS.filter(t=>t.room===room);
  const evt=[
    {when:'Apr 18 · 9:40a', what:`<b>Room captured</b> : ${items.length} ${items.length===1?'task':'tasks'} scoped`},
    {when:'Apr 19 · 11:00a', what:'<b>Added to scope</b> by Scope Builder'},
    {when:'Apr 21 · 2:05p', what:'<b>Entered review</b>'},
  ];
  return `<div class="dw-hist">`+evt.map(e=>`<div class="dw-evt"><div class="dw-evt-when">${e.when}</div><div class="dw-evt-what">${e.what}</div></div>`).join('')+`</div>`;
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeDrawer(); });


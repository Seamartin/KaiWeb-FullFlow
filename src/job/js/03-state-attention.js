/* ════════════ STATE ════════════ */
let groupBy = 'room';
let variant = 'gallery';
let activeFilters = new Set();
let selId = null;
// Selected group (mutually exclusive with selId). Set via clicking the group
// name in the sidebar; drives the Progress tab's group-focused view. When
// both selId and selGroupKey are null, the Progress tab shows the roll-up.
let selGroupKey = null;
// Scope-level selection — the level above groups. True when the user has
// clicked the white Scope bar and neither a task nor a group is selected.
let scopeView = false;
let collapsedGrps = null;
let groupLabels = {};           // { groupKey: user-typed label string }, e.g. "Kitchen (including Pantry)"
let editingGroupLabelFor = null; // group key currently showing the inline label input
// Group-row tools (duplicate icon) are hidden by default and revealed via
// the Settings icon next to the Group/Contractor toggle.


// SHOP-EDIT VARIANT: expand the first task in the sidebar on load, so the
// row pattern is visible without an empty first paint. Deferred to
// DOMContentLoaded so TASKS is fully seeded (draft-stage truncates it).
//
// This used to also set `selId = TASKS[0].id`, on the assumption that a
// later renderAll would paint it. Nothing did — every step loaded showing
// the group page while the state said a task was selected. The two only
// reconciled on the next renderWork(), so any action that repainted the
// work pane — opening the group label editor was the obvious one — jumped
// you to a task page you never asked for. The selection is left alone now,
// so what's on screen and what's in state agree from the first paint.
document.addEventListener('DOMContentLoaded', () => {
  if(TASKS.length) openIds.add(TASKS[0].id);
});
let approved = new Set();   // task-level approvals
// Group-level approvals — tracks which groups the user has explicitly
// hit the "Approve group" button on. Kept separate from per-task approval
// state so the group CTA doesn't auto-flip to "Approved" just because
// every task inside happened to be individually checked.
let approvedGroupsExplicit = new Set();
let openIds = new Set();    // expanded task rows
let editId = null;          // task currently in edit mode
let editDraft = null;       // working copy of fields while editing

/* ════════════ DERIVED ════════════ */
function dollars(c){ return parseFloat(String(c).replace(/[$,]/g,''))||0; }
function money(n){
  return '$' + n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
}

/* unified lookup: a key may be a flag or a project modifier */
function tagInfo(k){
  // `menu` is the long form for dropdowns ("Resident Responsible"); `label`
  // is the short tag ("Resident"). It has to be carried through here or the
  // filter dropdown, which reads tagInfo rather than PROJECT_MODS directly,
  // silently falls back to the short one.
  if(k === MEDIA_FILTER_KEY) return {label:'Media added', menu:'Media added', cls:'c-media', kind:'media'};
  if(FLAGS[k]) return {label:FLAGS[k].label, menu:FLAGS[k].menu, cls:FLAGS[k].cls, kind:'flag'};
  const m=PROJECT_MODS.find(x=>x.id===k);
  if(m) return {label:m.label, menu:m.menu, cls:'c-'+m.id, kind:'mod', modKind:m.kind};
  return {label:k, cls:'c-fin', kind:'mod'};
}
/* Tasks whose change order has been submitted and is waiting on the admin.
   Everything user-facing — the pill, the row flag, the filter, the approve
   action — keys off this rather than off the raw diff. */
let __CO_SUBMITTED = new Set();
/* Tasks added or staged for removal after the scope was published. A new task
   has no snapshot to diff against, and a removed one would otherwise just
   disappear, so both are recorded outright. */
let __CO_ADDED = new Set();
let __CO_REMOVED = new Set();

/* Changed, but nobody has been asked to look at it yet. */
function taskHasDraftChangeOrder(t){
  if(!t) return false;
  if(__CO_SUBMITTED.has(t.id)) return false;   // already handed over
  if(__CO_ADDED.has(t.id) || __CO_REMOVED.has(t.id)) return true;
  if(typeof taskHasSnapshotChanges === 'function' && taskHasSnapshotChanges(t)) return true;
  if(typeof coHasChange === 'function' && coHasChange(t.id)) return true;
  return false;
}
/* Submitted and awaiting a decision. */
function taskHasOpenChangeOrder(t){
  return !!t && __CO_SUBMITTED.has(t.id);
}
/* Anything in flight, either side of the handoff — used where the question is
   "has this task been touched since approval" rather than "who owes what". */
function taskHasAnyChangeOrder(t){
  return taskHasDraftChangeOrder(t) || taskHasOpenChangeOrder(t);
}
function _coDraftTasks(){
  return (typeof TASKS !== 'undefined' ? TASKS : []).filter(taskHasDraftChangeOrder);
}
/* ── Change-order diff ────────────────────────────────────────────────
   A line item is labour or a product, and Christine's rule is that
   anything moving the scope's price after approval needs a change order.
   So the snapshot has to reach line level: task fields alone can't tell
   you that one product was swapped for a dearer one when the task's own
   fields never moved.

   The key is option + sku (or name) + kind. Two lines on one task can
   share a name — a product and the labour billed against it — so the
   kind is part of the identity or a swap reads as an edit. */
function _coLineKey(l){
  /* Labour carries no sku and is often just "Labor", so what distinguishes
     two labour lines on one task is the product they are billed against. */
  return (l.oid || '') + '|' + (l.lab ? 'L:' : 'P:')
    + (l.sku || l.name || '') + (l.lab ? '@' + (l.forProd || '') : '');
}
function _coSnapLines(t){
  if(typeof _pgdTaskLines !== 'function') return [];
  try {
    /* A task can carry several labour lines with no sku and the same
       name, so the key alone is not unique and the Map kept only the
       last of each. Every earlier duplicate was then compared against
       the wrong line, and a task nobody had touched reported its
       quantity, unit price and modifier all changed. The occurrence
       number makes the nth duplicate match the nth duplicate; the line
       order is deterministic, so it is stable across snapshots. */
    const seen = {};
    return _pgdTaskLines(t).map(l => {
      let k = _coLineKey(l);
      seen[k] = (seen[k] || 0) + 1;
      if(seen[k] > 1) k += '#' + seen[k];
      return {k, name:l.name, sku:l.sku, lab:!!l.lab, forProd:l.forProd || '',
        mod:l.mod || '', qty:l.qty || 0, up:l.up || 0, amt:l.amt || 0};
    });
  } catch(e){ return []; }
}
/* Only the fields a reader would call a change. `status` is deliberately
   absent: a task moving to In progress is work happening, not a change to
   what was agreed, and counting it would flood every change order with
   rows nobody proposed. */
const _CO_FIELDS = [['gc','Contractor'], ['name','Task name'], ['opt','Option'], ['desc','Description']];
/* The task's own total against its approved one. `cost` is what the UI
   shows as the task total, so it is also what a delta has to be measured
   against — computeCostDelta rebuilds the figure from pcost/qty/rate and
   misses anything that moved at line level. Kept as the fallback for
   tasks snapshotted before lines were recorded. */
function coTaskDelta(t){
  if(!t) return 0;
  /* An added task is its whole cost arriving and a removal is its whole
     cost leaving — neither has a before and an after to subtract, so
     comparing snapshots would report nothing for the two changes that
     move the scope total the most. */
  if(typeof __CO_ADDED   !== 'undefined' && __CO_ADDED.has(t.id))   return  dollars(t.cost);
  if(typeof __CO_REMOVED !== 'undefined' && __CO_REMOVED.has(t.id)) return -dollars(t.cost);
  const o = __TASK_ORIGINALS[t.id]; if(!o) return 0;
  const byCost = dollars(t.cost) - dollars(o.cost || 0);
  if(byCost) return byCost;
  return (typeof computeCostDelta === 'function') ? computeCostDelta(t) : 0;
}
function coTaskDiff(t){
  const out = {isNew:false, isRemoved:false, fields:[], added:[], removed:[], changed:[], delta:0, any:false};
  if(!t) return out;
  out.isNew     = (typeof __CO_ADDED   !== 'undefined') && __CO_ADDED.has(t.id);
  out.isRemoved = (typeof __CO_REMOVED !== 'undefined') && __CO_REMOVED.has(t.id);
  const o = __TASK_ORIGINALS[t.id];
  if(!o){ out.any = out.isNew || out.isRemoved; return out; }
  _CO_FIELDS.forEach(([f, label]) => {
    const a = String(o[f] ?? ''), b = String(t[f] ?? '');
    if(a !== b) out.fields.push({f, label, before:a, after:b});
  });
  const was = Array.isArray(o.lines) ? o.lines : null;
  if(was){
    const now = _coSnapLines(t);
    const wm = new Map(was.map(l => [l.k, l]));
    const nm = new Map(now.map(l => [l.k, l]));
    now.forEach(l => { if(!wm.has(l.k)) out.added.push(l); });
    was.forEach(l => { if(!nm.has(l.k)) out.removed.push(l); });
    now.forEach(l => {
      const w = wm.get(l.k); if(!w) return;
      const what = [];
      if(w.qty !== l.qty) what.push('Quantity');
      if(w.up  !== l.up)  what.push('Unit price');
      if(w.amt !== l.amt && !what.length) what.push('Amount');
      if((w.mod || '') !== (l.mod || '')) what.push('Modifier');
      if(what.length) out.changed.push({k:l.k, before:w, after:l, what});
    });
  }
  out.delta = coTaskDelta(t);
  out.any = out.isNew || out.isRemoved || !!out.fields.length
    || !!out.added.length || !!out.removed.length || !!out.changed.length;
  return out;
}
/* Why a task is in a change order, for the pill's tooltip and the removal
   copy — "changed" is thin when the answer is "it's being deleted". */
function coReasonFor(t){
  if(!t) return '';
  if(__CO_REMOVED.has(t.id)) return 'Removal';
  if(__CO_ADDED.has(t.id)) return 'New task';
  return 'Changed';
}

/* Which task is mid-confirmation on its change order. One value, shared by
   the card and the row menu — two states would let the same task sit
   confirming on one surface and not the other. */
let coApproveConfirmId = null;
function askCoApprove(id){
  coApproveConfirmId = id;
  if(typeof renderAll === 'function') renderAll();
}
function cancelCoApprove(){
  coApproveConfirmId = null;
  if(typeof renderAll === 'function') renderAll();
}
function confirmCoApprove(id){
  coApproveConfirmId = null;
  approveChangeOrder(id);
}

function approveChangeOrder(id){
  const t = TASKS.find(x => x.id === id);
  if(!t) return;
  // An approved removal is the point at which the task actually goes.
  if(__CO_REMOVED.has(id)){
    const i = TASKS.findIndex(x => x.id === id);
    if(i >= 0) TASKS.splice(i, 1);
    __CO_REMOVED.delete(id); __CO_SUBMITTED.delete(id);
    approved.delete(id);
    if(typeof openIds !== 'undefined') openIds.delete(id);
    if(typeof selId !== 'undefined' && selId === id) selId = null;
    if(typeof toast === 'function') toast(`Removal approved · ${t.name}`);
    if(typeof renderAll === 'function') renderAll();
    return;
  }
  if(typeof __TASK_ORIGINALS !== 'undefined'){
    __TASK_ORIGINALS[t.id] = {
      name:t.name, opt:t.opt, desc:t.desc, product:t.product,
      pcost:t.pcost, qty:t.qty, rate:t.rate, cost:t.cost,
      lines:(typeof _coSnapLines === 'function') ? _coSnapLines(t) : [],
      gc:t.gc, status:t.status,
    };
  }
  __CO_SUBMITTED.delete(id); __CO_ADDED.delete(id);
  if(typeof pendingChanges !== 'undefined'){
    pendingChanges = pendingChanges.filter(c => c.taskId !== id);
    if(typeof renderChangeOrderBar === 'function') renderChangeOrderBar();
  }
  if(typeof toast === 'function') toast(`Change order approved · ${t.name}`);
  if(typeof renderAll === 'function') renderAll();
}
/* The pill. Only once submitted — before that the change is the contractor's
   draft and the bar is where it lives. */
function _coPillHtml(t){
  /* Both sides of the handoff, told apart by weight rather than by wording.
     The tag used to appear only once a change order had been submitted,
     which meant applying one — changing a product on an approved scope —
     left no mark anywhere until somebody remembered to send it. The moment
     a task changes after approval it is in a change order, so it says so;
     solid once it has gone for signature, outlined while it is still
     staged here. */
  const open = taskHasOpenChangeOrder(t);
  const draft = !open && (typeof taskHasDraftChangeOrder === 'function') && taskHasDraftChangeOrder(t);
  if(!open && !draft) return '';
  const why = coReasonFor(t);
  const label = (why === 'Changed') ? 'Change order' : why;
  const tip = open ? esc(why) + ' after approval \u2014 waiting on approval'
                   : esc(why) + ' after approval \u2014 goes out with the next change order';
  return `<span class="co-pill${draft ? ' is-staged' : ''}" title="${tip}">${esc(label)}</span>`;
}

/* The filter's key. Kept out of FLAGS deliberately: everything in FLAGS is
   a problem, and the flag machinery paints a red mark from it. Media
   arriving isn't a problem, so it gets its own branch in tagInfo instead of
   borrowing one that would mark the row twice and in the wrong colour. */
const MEDIA_FILTER_KEY = 'media_new';

/* Status and the marks are different questions, so they combine with AND:
   "in progress AND flagged" is the useful query. Within status it's OR — a
   task can only hold one, so several selected means any of them. */
function _taskMatchesStatusFilter(t){
  const picked = [...activeFilters].filter(k => String(k).indexOf(STATUS_FILTER_PREFIX) === 0);
  if(!picked.length) return true;
  const k = taskStatusFilterKey(t);
  return k !== null && picked.includes(STATUS_FILTER_PREFIX + k);
}

function taskKeys(t){
  // Synth keys drive filter matching even when the underlying flag isn't
  // stored on the task explicitly.
  //   no_gc   → task has no contractor assigned
  //   edit_req→ task has an admin-requested edit outstanding
  //   co_open → task has snapshot-tracked change-order edits not yet submitted
  const synth = [];
  if(!t.gc) synth.push('no_gc');
  /* No separate "Media added" key. Photos arriving from a run is one of the
     things AI updates covers, and two filters for one event split the count
     someone is scanning for. */
  /* A run's output, until someone has dealt with it. The three `done` checks
     are the three ways a task stops being unreviewed — a recommendation
     applied or dismissed, a duplicate resolved, a new/updated row
     acknowledged — and they are the same predicate v2gGroupHasUnread
     already uses, so the flag and the group's unread state never disagree. */
  if(t._v2gTag
     && !(t._v2gRec  && t._v2gRec.done)
     && !(t._v2gDupe && t._v2gDupe.done)
     && !(t._v2gNote && t._v2gNote.done)) { /* AI updates no longer flag a task */ }
  if(t.editRequested) synth.push('edit_req');
  // Either half: a diverged field, or a staged change (contractor swap,
  // delete). This only asked the first, so a staged change flagged nothing.
  if(typeof taskHasOpenChangeOrder === 'function' && taskHasOpenChangeOrder(t)) synth.push('co_open');
  // Modifiers live on products now, so they're gathered from there rather
  // than read off the task. t.mods stays in the list for seeded data.
  const pm = (typeof taskProductMods === 'function') ? taskProductMods(t) : [];
  const mods = [...new Set([...(t.mods||[]), ...pm])];
  return [...(t.flags||[]).filter(f => f !== 'missing'), ...mods, ...synth];
}
function hasAttention(t){ return taskKeys(t).length>0; }

let RAIL_KIND = 'all';
let RAIL_Q = '';
function _railProducts(t){
  const out = [];
  (t.options || []).forEach(o => (o.products || []).forEach(p => out.push(p)));
  (t.extraProducts || []).forEach(p => out.push(p));
  return out;
}
function _money(v){ return parseFloat(String(v == null ? '' : v).replace(/[^0-9.]/g, '')) || 0; }
function _railHasKind(t, kind){
  if(kind === 'all') return true;
  const ps = _railProducts(t);
  if(kind === 'materials') return ps.some(p => _money(p.parts) > 0) || _money(t.pcost) > 0;
  /* Labor is the part of the task that isn't parts: an explicit labor
     price on a line, or a task total above what its parts come to. */
  return ps.some(p => _money(p.labor) > 0) || (_money(t.cost) - _money(t.pcost)) > 0;
}
function _railMatchesQ(t){
  if(!RAIL_Q) return true;
  const q = RAIL_Q.toLowerCase();
  return String(t.name || '').toLowerCase().includes(q)
      || String(t.code || '').toLowerCase().includes(q)
      || String(t.opt  || '').toLowerCase().includes(q)
      || String(t.room || '').toLowerCase().includes(q);
}
function setRailKind(k){
  RAIL_KIND = k || 'all';
  if(typeof renderAll === 'function') renderAll();
}
function railSearch(v){
  RAIL_Q = String(v || '').trim();
  if(typeof renderSidebar === 'function') renderSidebar();
}
function railSearchToggle(){
  const box = document.getElementById('sbSearch');
  if(!box) return;
  const on = box.classList.toggle('is-open');
  const inp = box.querySelector('input');
  if(on){ inp.focus(); }
  else if(RAIL_Q){ inp.value = ''; railSearch(''); }
}
function _railNarrow(list){
  return list.filter(t => _railHasKind(t, RAIL_KIND) && _railMatchesQ(t));
}
/* Show only the tasks carrying a pending change order. Lives on the change
   order DOCUMENT, not the rail or the editor — the diff is something you
   read in the document that proposes it. */
/* Which version is being read as a change order rather than as a scope.
   A change order's document is the change: the tasks it touched and what
   it did to them, not the whole scope reprinted with a few rows marked.
   Set when the document is opened from the Change orders pile, cleared
   when the same document is opened as a scope. */
let DOC_AS_CO = null;
function docsOpenChange(id){
  DOC_AS_CO = String(id);
  if(typeof docsOpen === 'function') docsOpen(id);
  DOC_AS_CO = String(id);
  if(typeof renderArtifact === 'function') renderArtifact();
}
/* The tasks a given version moved, as ids, from the same derivation the
   register's ledger reads. */
function _docCoTaskIds(v){
  if(!v || typeof _recChanges !== 'function') return null;
  let rows = [];
  try { rows = _recChanges(v) || []; } catch(e){ rows = []; }
  if(!rows.length) return null;
  const set = {};
  rows.forEach(r => { if(r && r.t) set[String(r.t.id)] = 1; });
  return Object.keys(set).length ? set : null;
}
/* A change order is the changes. There is no whole-scope reading of one
   to switch back to, so what was a lens the reader held over the
   document is simply what the document is. */
function _coOnlyPass(t){
  return (typeof taskHasAnyChangeOrder === 'function') && taskHasAnyChangeOrder(t);
}
/* True when there is a change order to filter down to. The control only
   earns its place in the menu while one is open. */
function coHasDraft(){
  return (typeof TASKS !== 'undefined') && TASKS.some(t =>
    (typeof taskHasAnyChangeOrder === 'function') && taskHasAnyChangeOrder(t));
}
function visibleTasks(){
  if(activeFilters.size===0) return _railNarrow(TASKS.slice());
  /* Two dimensions. Marks are OR within themselves, status is OR within
     itself, and the two sides AND together — so picking "Rework" and
     "Out of stock" asks for rework tasks that are also flagged, not
     everything that is either. With no mark picked the mark half passes,
     and vice versa, so a status-only filter still works. */
  const marks = [...activeFilters].filter(k => String(k).indexOf(STATUS_FILTER_PREFIX) !== 0);
  return TASKS.filter(t => {
    if(!_taskMatchesStatusFilter(t)) return false;
    if(!marks.length) return true;
    return taskKeys(t).some(a => marks.includes(a));
  }).filter(t => _railHasKind(t, RAIL_KIND) && _railMatchesQ(t));
}
/* ── Status filter ───────────────────────────────────────────────────
   Every task has exactly one status, and which statuses exist at all depends
   on the phase — a task can't be In progress during scoping or Scoped during
   construction. Listing the whole vocabulary everywhere would offer filters
   for states the step can't reach.

   Zero counts still list: a status that exists in this phase but nothing
   currently holds is information, and options that appear as work progresses
   are more disorienting than ones showing 0.
   ─────────────────────────────────────────────────────────────────── */
const STATUS_FILTER_PREFIX = 'st:';

/* The six states from the status chart, split by the phase they belong to.
   One list, used both for the filter menu and for counting, so the two can
   never name different things. */
const SCOPING_STATES = [
  {key:'empty',    label:'Empty',    cls:'s-empty'},
  {key:'ready',    label:'Draft',    cls:'s-ready'},
  {key:'approved', label:'Approved', cls:'s-complete'},
];
const CONSTRUCTION_STATES = [
  {key:'not_started', label:'Not started', cls:'s-notstarted'},
  {key:'in_progress', label:'In progress', cls:'s-inprogress'},
  {key:'needs_rework',label:'Rework',      cls:'s-rework'},
  {key:'complete',    label:'Complete',    cls:'s-complete'},
];
/* Which phase group is expanded. Opens on the one the project is in and
   stays wherever the person puts it after that. */
let AF_PHASE_OPEN = {draft:true, work:false};
/* Once someone opens or closes a group by hand, stop re-deciding for them. */
let AF_PHASE_TOUCHED = false;
function afSyncPhaseOpen(){
  const m = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  const inWork = (m === 'work' || m === 'closeout-approved');
  AF_PHASE_OPEN = {draft: !inWork, work: inWork};
}
function afTogglePhase(id){
  AF_PHASE_OPEN[id] = !AF_PHASE_OPEN[id];
  AF_PHASE_TOUCHED = true;
  /* Toggled in place rather than by re-rendering. renderFilter rebuilds the
     whole menu and leaves it shut — right when a filter is applied, wrong
     here, since opening a phase group is a move inside a menu you are still
     reading. */
  const grp = document.querySelector('.af-subgroup[data-phase="' + id + '"]');
  if(!grp) return;
  grp.classList.toggle('is-open', AF_PHASE_OPEN[id]);
  const lbl = grp.previousElementSibling;
  if(lbl){
    lbl.setAttribute('aria-expanded', AF_PHASE_OPEN[id]);
    const c = lbl.querySelector('.af-sub-caret');
    if(c) c.classList.toggle('is-open', AF_PHASE_OPEN[id]);
  }
}

function statusFilterOptions(){
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  const twoStep = (typeof STAGE_ID !== 'undefined') && STAGE_ID === 'awaiting-pub';
  if(mode === 'closeout-approved') return [];        // project's over, nothing to sift
  if(mode === 'work') return [
    {key:'not_started', label:'Not started', cls:'s-notstarted'},
    {key:'in_progress', label:'In progress', cls:'s-inprogress'},
    {key:'needs_rework',label:'Rework',      cls:'s-rework'},
    {key:'complete',    label:'Complete',    cls:'s-complete'},
  ];
  /* Construction keeps its own four. Everything before it — scoping, change
     orders, closeout prep — shares one set of three: Empty, Draft,
     Approved. Pending and Reviewed were rungs of a review ladder that the
     chart collapses into Approved. */
  if(mode === 'closeout') return [
    {key:'empty',    label:'Empty',    cls:'s-empty'},
    {key:'ready',    label:'Draft',    cls:'s-ready'},
    {key:'approved', label:'Approved', cls:'s-complete'},
  ];
  if(mode === 'review') return [
    {key:'empty',    label:'Empty',    cls:'s-empty'},
    {key:'ready',    label:'Draft',    cls:'s-ready'},
    {key:'approved', label:'Approved', cls:'s-complete'},
  ];
  return [
    {key:'empty',    label:'Empty',    cls:'s-empty'},
    {key:'ready',    label:'Draft',    cls:'s-ready'},
    {key:'approved', label:'Approved', cls:'s-complete'},
  ];
}

/* The status a row is actually showing, as a filter key. Read off the same
   function that paints the pill, so the filter can't disagree with what's on
   screen — matching on t.status would miss every state the pill derives. */
function taskStatusFilterKey(t){
  const meta = (typeof _pgdRowStatusMeta === 'function') ? _pgdRowStatusMeta(t) : null;
  if(!meta) return null;
  const opt = statusFilterOptions().find(o => o.cls === meta.cls);
  return opt ? opt.key : null;
}

/* One label lookup for both kinds of key, so the button can name a single
   applied filter whichever column it came from. */
function _afOptLabel(k){
  const key = String(k);
  if(key.indexOf(STATUS_FILTER_PREFIX) === 0){
    const o = statusFilterOptions().find(x => STATUS_FILTER_PREFIX + x.key === key);
    return o ? o.label : key;
  }
  return (typeof tagInfo === 'function') ? tagInfo(key).label : key;
}

/* ── Attention note ──────────────────────────────────────────────────
   A line beside Filters saying the scope holds something worth opening it
   for. Deliberately not a control: it carries no count and doesn't filter,
   because a second clickable thing next to the filter button would be a
   duplicate of what's inside it. Its only job is to make someone press
   Filters — the numbers are one click away, in the place that already
   reports them.

   Change orders outrank flags when both exist. A CO is a change to an
   approved scope and to the money; a flag is a problem inside a task. The
   orange also has to win, or the more consequential state would be the one
   that's hidden.

   Visibility keys off what the scope contains, not off what's selected or
   filtered — so opening a task doesn't make it disappear.
   ─────────────────────────────────────────────────────────────────── */
/* Repaints just the note in place. The bar it lives in is drawn by
   renderStateBar, which renderAll doesn't call — so the note held whatever
   was true when the stage loaded and never noticed a change order appearing.
   Cheaper than re-rendering the whole bar, and it can't disturb the filter
   menu's open state the way a full rebuild would. */
function refreshAttnNote(){
  if(typeof document === 'undefined') return;
  document.querySelectorAll('.af-attn').forEach(el => el.remove());   // the old sibling note
  /* No slot any more — the badge came off the Filters button. The call
     stays because it still clears the old sibling note and the button's
     attention state below. */
  /* The filter button no longer changes for attention. Its fill means "a
     filter is applied" and nothing else — mixing the two put two unrelated
     states on one surface, and someone seeing it lit couldn't tell which. */
  const btn = document.querySelector('#af .af-btn');
  if(btn) btn.classList.remove('has-attn');
}

/* The mark alone, for the slot inside the Filters button. Same source of
   truth as the note it replaces — change orders outrank flags, and it keys
   off what the scope holds rather than what's selected, so opening a task
   doesn't clear it. */
/* Every type present, side by side — not the highest-ranked one.

   Picking a winner meant two problems: `△` alone could be read as "I have a
   change order" rather than "I have several things", and every attention
   type added later ("your turn", and whatever follows) adds a rung to a
   precedence order that has to be agreed, encoded and remembered. Listing
   them removes the ranking entirely: nothing is hidden, the count is
   legible because you can see the marks, and a new type is a new entry here
   rather than a renegotiation.

   ATTENTION_TYPES is the whole contract. Order is display order, fixed, so
   the row doesn't shuffle as states come and go — it is not precedence,
   because nothing outranks anything now. */
/* One type now that change orders are flags. The list shape stays: it's
   what makes adding another kind of attention a new entry rather than a
   renegotiation of which mark wins. */
const ATTENTION_TYPES = [
  {
    id: 'flag',
    label: 'Needs attention',
    cls:  '',
    test: () => (typeof _pgdTaskIsFlagged === 'function') && TASKS.some(_pgdTaskIsFlagged),
    svg:  () => (typeof _flagIconSvg === 'function') ? _flagIconSvg() : '',
  },
];

function _attnMarkHtml(){
  if(typeof TASKS === 'undefined' || !TASKS.length) return '';
  const on = ATTENTION_TYPES.filter(a => { try { return a.test(); } catch(e){ return false; } });
  if(!on.length) return '';
  /* The label rides along, revealed on hover rather than left to the native
     tooltip — a browser tooltip takes about a second to appear and renders
     as an OS box, which is a poor way to explain a glyph someone is already
     looking at. These sit at the end of the bar, so expanding to the right
     pushes nothing. */
  /* No glyph inside — the badge is the signal. The label rides on it as a
     tooltip so the mark can still say what it means on hover. */
  const why = on.map(a => a.label).join(' · ');
  return `<span class="af-attn-mk" title="${esc(why)}" aria-label="${esc(why)}" role="img"></span>`;
}

/* Whether the button should stand out at all — deliberately type-neutral.
   The marks say what; this says whether. Colouring it per type would put the
   hierarchy back in the border. */
function _attnAny(){
  return typeof TASKS !== 'undefined' && TASKS.length
    && ATTENTION_TYPES.some(a => { try { return a.test(); } catch(e){ return false; } });
}

function _attnNoteHtml(){
  if(typeof TASKS === 'undefined' || !TASKS.length) return '';
  const keys = t => (typeof taskKeys === 'function') ? taskKeys(t) : [];
  const hasCo = TASKS.some(t => keys(t).includes('co_open'));
  const flagged = (typeof _pgdTaskIsFlagged === 'function')
    ? TASKS.some(_pgdTaskIsFlagged) : false;
  if(!hasCo && !flagged) return '';
  const co = hasCo;
  const mark = co
    ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 21 20H3l9-15.5Z"/></svg>`
    : ((typeof _flagIconSvg === 'function') ? _flagIconSvg() : '');
  const text = co ? 'Change orders' : 'Flagged tasks';
  return `<span class="af-attn${co ? ' is-co' : ''}" title="${esc(text)} in this scope — open Filters to see them">
    <span class="af-attn-mk">${mark}</span>${esc(text)}
  </span>`;
}

function attCounts(){
  const c={};
  // Seed every project modifier at zero so the dropdown can show a real
  // count rather than omitting the option.
  if(typeof PROJECT_MODS !== 'undefined') PROJECT_MODS.forEach(md => { c[md.id] = 0; });
  // Seed the phase's statuses at zero for the same reason.
  statusFilterOptions().forEach(o => { c[STATUS_FILTER_PREFIX + o.key] = 0; });
  TASKS.forEach(t=>taskKeys(t).forEach(a=>{c[a]=(c[a]||0)+1;}));
  TASKS.forEach(t => {
    const k = taskStatusFilterKey(t);
    if(k) c[STATUS_FILTER_PREFIX + k] = (c[STATUS_FILTER_PREFIX + k] || 0) + 1;
  });
  return c;
}
function groupTasks(tasks){
  // The sidebar used to take these in whatever order they arrived, while
  // the right panel banded them by state — so the same task sat in two
  // different places depending on which side you looked at.
  return _groupTasksRaw(tasks).map(g => ({...g, items: _pgdSortTasksForGroup(g.items)}));
}
function _groupTasksRaw(tasks){
  if(groupBy==='room'){
    const _all = ROOMS.map(r=>({key:r,name:r,pinned:false,items:tasks.filter(t=>t.room===r)}));
    // A draft is a scope being built, so every room stays on the board
    // before it has anything in it — an empty room is where you'd add the
    // first task, not noise. Past draft the scope is settled and a room
    // with nothing in it is just an empty header, so it drops out.
    /* Draft keeps every room on the board even when empty — that's where you
       add the first task. But with a filter on, an empty room is a room that
       didn't match, and seven empty headers would bury the two rows that
       did. So the draft exception is suspended while filtering. */
    const _filtering = (typeof activeFilters !== 'undefined') && activeFilters.size > 0;
    if(typeof PROJ_MODE !== 'undefined' && PROJ_MODE === 'draft' && !_filtering) return _all;
    return _all.filter(g=>g.items.length);
  }
  const un=tasks.filter(t=>!t.gc);
  const gcs=[...new Set(tasks.filter(t=>t.gc).map(t=>t.gc))].sort();
  const groups=[];
  if(un.length) groups.push({key:'__un',name:'Unassigned',pinned:true,items:un});
  gcs.forEach(g=>groups.push({key:g,name:g,pinned:false,items:tasks.filter(t=>t.gc===g)}));
  return groups;
}

/* ════════════ ATTENTION FILTER ════════════ */
function renderFilter(){
  if(typeof afSyncPhaseOpen === 'function' && !AF_PHASE_TOUCHED) afSyncPhaseOpen();
  const menu=_afMenuEl();
  // The af element is rendered inside the work-hdr now; if that container
  // hasn't been painted yet (first render pass), just skip — renderWorkHdr
  // will call us again once #afMenu exists.
  if(!menu) return;
  const counts=attCounts();
  // Flags are system-detected problems on a task — something is wrong and
  // wants resolving. Change orders aren't a problem, they're a step in the
  // process, so they sit in their own Workflow band between the flags and
  // the user-created modifiers.
  const flagOrder=['no_gc','oos'];
  const flowOrder=['co_open'];
  // These filters are meaningful even at count=0 (they're the "state"
  // filters an admin scans for regularly), so always surface them in the
  // dropdown even when nothing currently matches.
  /* Out of stock lists at every step, whether or not anything is currently
     out. A flag that appears and disappears between steps reads as the
     filter ignoring the step rather than reporting it — and someone scanning
     for supply problems needs to see the answer is none, not be left
     wondering whether the filter exists. It still shows 0 and greys out. */
  /* AI updates lists whether or not anything carries it, like the other
     three — a flag that appears only once it has a count makes the menu
     change shape between steps, which reads as the filter forgetting it. */
  const alwaysShow = new Set(['no_gc','co_open','oos']);
  const modOrder=PROJECT_MODS.map(m=>m.id);
  function optHTML(k){
    const on=activeFilters.has(k); const info=tagInfo(k);
    const c = counts[k] || 0;
    // Media added carries the video glyph rather than a colour dot — the
    // same mark it wears on the rows it matches, so the dropdown and the
    // rail agree at a glance.
    /* Each kind wears the mark it wears on the rows it matches, so the menu
       and the scope agree at a glance rather than the menu using a dot for
       everything. Flags take the flag; a change order takes an outlined
       triangle, filled orange once any exist — the shape says "revision",
       the colour says whether there is one. */
    const isFlag = k === 'no_gc' || k === 'unassigned' || k === 'oos' || k === 'edit_req' || k === 'co_open';
    const isFlow = false;   // change orders are flags now; the triangle is retired
    const mark = (k === MEDIA_FILTER_KEY)
      ? `<span class="dot af-dot-media"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12"/><path d="M15.5 10l6-3v10l-6-3"/></svg></span>`
      : isFlag
      /* Solid for the two that stop work — a change order awaiting a
         decision, a task with nobody assigned. Outline for the rest, which
         are worth seeing but block nothing. */
      /* Red and filled while the section has live ones, hollow grey at
         zero — the pennant answers "is there anything here" before the
         count is read. AI updates keep their blue, which is what tells
         them apart from a problem. */
      ? `<span class="af-mk af-mk-flag${c > 0 ? ' is-solid' : ' is-hollow'}">${(typeof _flagIconSvg === 'function') ? _flagIconSvg() : ''}</span>`
      : isFlow
      ? `<span class="af-mk af-mk-co${c > 0 ? ' is-live' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 21 20H3l9-15.5Z"/></svg></span>`
      : `<span class="dot ${info.cls}"></span>`;
    return `<button class="af-opt${on?' on':''}${c===0?' is-empty':''}" onclick="toggleFilter('${k}')">
      ${mark}<span class="lbl">${info.menu || info.label}</span>
      <span class="n">${c}</span>
      <svg class="ck" viewBox="0 0 14 14" fill="none"><path d="M2.5 7.5l3 3 6-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>`;
  }
  const flagOpts=flagOrder.filter(k=>counts[k]>0 || alwaysShow.has(k)).map(optHTML).join('');
  const flowOpts=flowOrder.filter(k=>counts[k]>0 || alwaysShow.has(k)).map(optHTML).join('');
  // Every project modifier is listed whether or not anything carries it.
  // Dropping the empty ones made the list change shape between steps,
  // which reads as the filter ignoring the step rather than reporting
  // it — a modifier nothing uses should say 0, like the flags do.
  const modOpts=modOrder.map(k => optHTML(k).replace('class="af-opt', 'class="af-opt af-opt-mod')).join('');
  // Only listed when something matches: unlike a flag or a modifier, this
  // isn't a state an admin scans for regularly — it's the residue of an
  // upload, and offering it on a scope no video has touched says nothing.
  const mediaOpts=(counts[MEDIA_FILTER_KEY] > 0) ? optHTML(MEDIA_FILTER_KEY) : '';
  /* Status gets its own column rather than another band. It's a different
     kind of filter — every task has exactly one, where flags and modifiers
     are marks a task may carry none or several of — and a flat list implied
     they behave alike. Two columns also stop the menu growing a scrollbar
     every time a stage gains a state. */
  /* Both phases are always listed. A state that vanishes between steps
     reads as the filter forgetting it — and someone at step 3 still wants
     to know Rework exists and currently has nothing. The phase you are in
     is open; the other collapses to its label. */
  const _rowFor = o => {
    const k = STATUS_FILTER_PREFIX + o.key;
    const on = activeFilters.has(k);
    const c = counts[k] || 0;
    return `<button class="af-opt af-opt-status${on?' on':''}${c===0?' is-empty':''}" onclick="toggleFilter('${k}')">
      <span class="af-sdot ${o.cls}"></span><span class="lbl">${esc(o.label)}</span>
      <span class="n">${c}</span>
    </button>`;
  };
  const _caret = open => `<svg class="af-sub-caret${open ? ' is-open' : ''}" viewBox="0 0 12 12" fill="none"
      stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5L6 7.5l3-3"/></svg>`;
  const _group = (id, label, opts) => {
    const open = AF_PHASE_OPEN[id];
    return `<button class="af-sublabel" onclick="afTogglePhase('${id}')" aria-expanded="${open}">
        <span>${label}</span>${_caret(open)}
      </button>
      <div class="af-subgroup${open ? ' is-open' : ''}" data-phase="${id}">${opts.map(_rowFor).join('')}</div>`;
  };
  const statusOpts = _group('draft', 'In Draft', SCOPING_STATES)
                   + _group('work', 'In Construction', CONSTRUCTION_STATES);

  /* Change orders are a flag now, so they sit at the top of Flags rather
     than in a Workflow section of their own. One kind of mark, one list —
     which also removes the precedence question, since there's nothing left
     to rank against anything else. */
  const flowInStatus = '';

  /* Nothing before approval: a change order is a revision to an approved
     scope, so offering the filter at draft or review is a filter for a state
     the project can't be in yet. */
  let marks='';
  if(flagOpts || flowOpts) marks+=`<div class="af-grouplabel">Flags</div>` + flowOpts + flagOpts;
  if(mediaOpts) marks+=`<div class="af-grouplabel">Media</div>`+mediaOpts;
  /* Modifiers are a different kind of thing from flags — a property of the
     task rather than something wrong with it — so they read as their own
     column instead of a third heading down the same one. */
  const modCol = modOpts ? `<div class="af-grouplabel">Modifiers</div>` + modOpts : '';
  if(!marks && !modCol) marks=`<div class="af-grouplabel" style="padding:10px">No attention items in scope</div>`;

  /* Closeout-approved has no status column — the project is over and every
     task holds the same state, so the menu falls back to one column and
     looks like it did before rather than showing an empty half. */
  /* The heading only when there are statuses under it. Closeout-approved has
     none — the project is over — so the column carries Workflow alone rather
     than a "Task status" label with nothing beneath it. */
  /* The stage the states belong to, named. Which states exist already
     depends on the step; this says which stage you are filtering within. */
  const statusCol = (statusOpts
      ? `<div class="af-grouplabel">Task status</div>${statusOpts}` : '')
    + (flowInStatus
        ? `<div class="af-grouplabel${statusOpts ? ' af-sub' : ''}">Workflow</div>` + flowInStatus
        : '');
  /* One column, not three. The two-column split was solving a height problem
     the new row height no longer has, and reading down a single list is how
     you scan a filter — across columns you check the same thing twice. */
  const body = `<div class="af-title">Filters</div>`
    + [marks, statusCol, modCol].filter(Boolean).join('');
  menu.innerHTML=body+`<div class="af-foot">
    <button class="af-clear" onclick="clearFilter()" ${activeFilters.size?'':'disabled'}>Clear</button></div>`;
  const af=document.getElementById('af');
  const total=[...activeFilters].reduce((s,k)=>s+(counts[k]||0),0);
  if(af) af.classList.toggle('active',activeFilters.size>0);
  /* The badge counts filters applied, not tasks matched. With two dimensions
     the matched total is already on the footer line, and a number that meant
     "rows" beside a control called Filters read as the wrong thing. */
  /* Single-select, so there is only ever one name to show. */
  const applied = activeFilters.size ? _afOptLabel([...activeFilters][0]) : '';
  const label = applied || 'Filters';
  const countStr = activeFilters.size ? activeFilters.size : '';
  // Legacy in-iframe label/count are hidden stubs now; keep updating them so
  // any code that reads back still works.
  const lbl=document.getElementById('afLabel'); if(lbl) lbl.textContent = label;
  const lblEl = document.getElementById('afLabel');
  if(lblEl) lblEl.textContent = label;
  const afEl = document.getElementById('af');
  if(afEl) afEl.classList.toggle('is-applied', !!applied);
  _afReopenIfPending();   // populated now, safe to show
}
/* A filter is a search, so its results have to be visible. The sidebar
   collapses all but the first group by default, which would hide the matches
   inside closed headers and make the result look emptier than it is.
   Deliberately does nothing when the last filter is cleared: re-collapsing
   would throw away whatever the user had opened while filtering. */
function _sbExpandForFilter(){
  if(typeof activeFilters === 'undefined' || !activeFilters.size) return;
  if(collapsedGrps) collapsedGrps.clear();
  else collapsedGrps = new Set();   // empty, so renderSidebar doesn't seed it collapsed
}

/* Single-select. Picking a filter replaces whatever was applied rather than
   adding to it; picking the applied one clears it. That reverses the
   multi-select behaviour this had — the trade is that "in progress AND out
   of stock" is no longer expressible, and in exchange the control can say
   which filter is on rather than how many are. */
function toggleFilter(k){
  const wasOn = activeFilters.has(k);
  activeFilters.clear();
  if(!wasOn) activeFilters.add(k);
  _sbExpandForFilter();
  renderAll();
}
function clearFilter(){ activeFilters.clear(); renderAll(); }


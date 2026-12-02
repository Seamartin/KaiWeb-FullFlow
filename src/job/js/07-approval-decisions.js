/* ════════════ APPROVAL (task / group / whole) ════════════ */
/* Review-stage wording. Two different acts share PROJ_MODE 'review': the
   admin read-through at Step 3, where the reviewer confirms they have seen
   the scope, and the manager's sign-off at Step 4, which is what actually
   publishes it. Only the stepper node tells them apart, hence STAGE_ID.
   Anything else — closeout — keeps the plain approval wording.

   Helpers rather than inline ternaries so the header, the sidebar detail and
   the status pill can't drift apart. An unknown STAGE_ID (the panel opened
   standalone) falls to the review wording, since that's the common case. */
function _isApprovalStage(){ return PROJ_MODE !== 'review' || STAGE_ID === 'awaiting-pub'; }
function approveActionLabel(){
  if(PROJ_MODE !== 'review') return 'Approve';
  return STAGE_ID === 'awaiting-pub' ? 'Approve Task' : 'Mark Reviewed';
}
function approveConfirmLabel(){ return _isApprovalStage() ? 'Confirm Approve' : 'Confirm Review'; }
function approveDoneLabel(){ return _isApprovalStage() ? 'Approved' : 'Reviewed'; }
/* The sidebar pill reads STATUS.approved, which taskStatusFor only ever
   returns in review — so it follows whichever act this stage performs. */
if(typeof STATUS !== 'undefined' && STATUS.approved) STATUS.approved.label = approveDoneLabel();
/* ── Review and approval ──────────────────────────────────────────────
   Two decisions, two sets. `approved` already existed and doubled as both,
   which is why step 4 used to infer "reviewed" from completeness rather than
   from anyone having reviewed anything. */
let reviewed = new Set();

/* Which decision the current stage is collecting. */
function _decisionSet(){
  // Step 4 and closeout both write approvals; step 3 writes reviews. Closeout
  // used to fall through to `reviewed`, which the closeout row doesn't read —
  // so ticking a task there changed nothing you could see.
  const st = (typeof STAGE_ID !== 'undefined') ? STAGE_ID : '';
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : '';
  return (st === 'awaiting-pub' || mode === 'closeout') ? approved : reviewed;
}
function _isDecisionStage(){
  return (typeof PROJ_MODE !== 'undefined' && PROJ_MODE === 'review')
      || (typeof PROJ_MODE !== 'undefined' && PROJ_MODE === 'closeout');
}
function _decisionVerb(){
  const st = (typeof STAGE_ID !== 'undefined') ? STAGE_ID : '';
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : '';
  return (st === 'awaiting-pub' || mode === 'closeout') ? 'approve' : 'review';
}
/* Re-render after a decision. renderAll covers the task rows and group
   headers, but the scope-level control sits in the sidebar header, which
   only renderStateBar fills — without it the scope box or button keeps
   whatever state it had before the click. */
function _decisionRerender(){
  if(typeof renderAll === 'function') renderAll();
  if(typeof renderStateBar === 'function') renderStateBar();
}
/* toggleDecision / toggleGroupDecision / toggleScopeDecision and the
   _decisionBoxHtml checkbox they drew are gone: every decision stage uses
   the one-way control now, and a handler whose whole job is to un-decide
   has nothing left to do. */
/* Every task in scope for the decision — used by the group and scope boxes
   and by the gate on the stage CTA. */
function _decisionTasks(){
  return (typeof visibleTasks === 'function') ? visibleTasks() : (TASKS || []);
}
function _decisionCount(items){
  const set = _decisionSet();
  const list = items || _decisionTasks();
  return {done: list.filter(t => set.has(t.id)).length, total: list.length};
}
/* Empty, part-way, or done. The group and scope controls only distinguish
   'all' from the rest — with nothing reversible, a part-way group is simply
   not decided yet — but the three-way answer is what the count reads from. */
function _decisionState(items){
  const {done, total} = _decisionCount(items);
  if(!total) return 'none';
  if(done === 0) return 'none';
  return done === total ? 'all' : 'some';
}
/* ── Decision control ─────────────────────────────────────────────
   A decision is a signature, not a tick, so it gets a button with a menu and
   a solid done state it never leaves. Every decision stage uses it: step 3
   reviews, steps 4 and 7 approve. Only the wording changes — the shape, the
   cascade and the one-way behaviour are the same at all of them.

   One-way is the point, so nothing here removes. The old checkbox and its
   toggle* handlers are gone with it; they were the only way back out. */
/* Wording for the current stage. `done` is the state the control never
   leaves, so it reads as a fact rather than an action. */
/* confirm/note dropped with the dropdown they labelled — the control is a
   toggle now, so action and done are the whole vocabulary. */
function _decisionWords(){
  return _decisionVerb() === 'approve'
    ? {action:'Approve', done:'Approved', past:'approved'}
    : {action:'Review',  done:'Reviewed', past:'reviewed'};
}
/* Which approve menu is open, keyed so task/group/scope can't collide:
   'task:12', 'group:Kitchen', 'scope'. */
let apMenuKey = null;
function apToggleMenu(key){
  apMenuKey = (apMenuKey === key) ? null : key;
  _decisionRerender();
}
function apCloseMenu(){
  if(apMenuKey === null) return;
  apMenuKey = null;
  _decisionRerender();
}
/* Approving is add-only. Group and scope cascade to their tasks — the
   levels aren't separate records, a group is approved exactly when its
   tasks are. */
function apApproveTask(id){
  apMenuKey = null;
  _decisionSet().add(id);
  if(typeof toast === 'function') toast('Task ' + _decisionWords().past);
  _decisionRerender();
}
function apApproveGroup(key){
  apMenuKey = null;
  const g = (typeof groupTasks === 'function')
    ? groupTasks(_decisionTasks()).find(x => x.key === key) : null;
  if(!g) return;
  const set = _decisionSet();
  const n = g.items.filter(t => !set.has(t.id)).length;
  g.items.forEach(t => set.add(t.id));
  if(typeof toast === 'function') toast(`${key} ${_decisionWords().past} · ${n} task${n === 1 ? '' : 's'}`);
  _decisionRerender();
}
function apApproveScope(){
  apMenuKey = null;
  const list = _decisionTasks();
  const set = _decisionSet();
  const n = list.filter(t => !set.has(t.id)).length;
  list.forEach(t => set.add(t.id));
  if(typeof toast === 'function') toast(`Scope ${_decisionWords().past} · ${n} task${n === 1 ? '' : 's'}`);
  _decisionRerender();
}
/* Taking a decision back. Group and scope clear every task they cover, the
   mirror of how setting them cascades — a group is decided exactly when its
   tasks are, so it can't be undone while its tasks stay decided. That does
   clear tasks someone had ticked individually first; the group control acts
   on the whole group in both directions, which is what it says it does. */
function apUnapproveTask(id){
  apMenuKey = null;
  _decisionSet().delete(id);
  if(typeof toast === 'function') toast('Task moved back to ' + _decisionWords().action.toLowerCase());
  _decisionRerender();
}
function apUnapproveGroup(key){
  apMenuKey = null;
  const g = (typeof groupTasks === 'function')
    ? groupTasks(_decisionTasks()).find(x => x.key === key) : null;
  if(!g) return;
  const set = _decisionSet();
  const n = g.items.filter(t => set.has(t.id)).length;
  g.items.forEach(t => set.delete(t.id));
  if(typeof toast === 'function') toast(`${key} moved back · ${n} task${n === 1 ? '' : 's'}`);
  _decisionRerender();
}
function apUnapproveScope(){
  apMenuKey = null;
  const list = _decisionTasks();
  const set = _decisionSet();
  const n = list.filter(t => set.has(t.id)).length;
  list.forEach(t => set.delete(t.id));
  if(typeof toast === 'function') toast(`Scope moved back · ${n} task${n === 1 ? '' : 's'}`);
  _decisionRerender();
}

/* "Approve with note" opens the notes drawer and hands it the approval to
   run on save, so the note is the record of why. Cancelling the composer
   leaves the task unapproved — the note IS the approval here, which is why
   it can't commit first. */
let apPendingApproval = null;   // () => void, run by dwSaveNote
function apApproveWithNote(kind, key){
  apMenuKey = null;
  if(kind === 'task'){
    apPendingApproval = () => apApproveTask(Number(key));
    if(typeof openDrawer === 'function') openDrawer(Number(key), 'notes');
  } else if(kind === 'group'){
    apPendingApproval = () => apApproveGroup(key);
    if(typeof openGroupDrawer === 'function') openGroupDrawer(key, 'notes');
  } else {
    apPendingApproval = () => apApproveScope();
    if(typeof openScopeDrawer === 'function') openScopeDrawer('notes');
  }
  /* A decision note is the reason the contractor is being told yes, so it
     goes out external. The composer still defaults to internal for ordinary
     notes; this overrides it, and it has to run after the open* helpers
     because each of them resets dwNoteHidden to true. The user can still
     flip it back before saving. */
  dwNoteHidden = false;
  if(typeof dwTab === 'function') dwTab('notes');   // repaint with the new default
  if(typeof toast === 'function') toast('Write a note to ' + _decisionWords().action.toLowerCase());
}
/* Abandoning the drawer abandons the approval with it. */
function apClearPendingApproval(){ apPendingApproval = null; }

/* A toggle, not a menu. It used to open a dropdown offering "Confirm review"
   and "Review with note" — two items for what is one decision, and the
   second was really a note that happened to approve. Notes are written in
   the drawer, where an Approval type now lives, so the button does the one
   thing it names: sets the decision, and takes it back.

   Blue while the verb is Review, green while it's Approve. Reviewing is a
   pass someone makes on the way to approval; approval is the commitment. */
function _approveCtrlHtml(done, menuKey, onConfirm, onNote, doneTitle, onUndo){
  const w = _decisionWords();
  const tone = _decisionVerb() === 'approve' ? ' is-approve' : ' is-review';
  if(done){
    return `<button type="button" class="ap-ctrl is-done${tone}" title="${esc(doneTitle)} — click to undo"
      aria-pressed="true" onclick="event.stopPropagation();${onUndo || ''}">
      <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>${w.done}
    </button>`;
  }
  return `<button type="button" class="ap-ctrl${tone}" aria-pressed="false"
    onclick="event.stopPropagation();${onConfirm}">${w.action}</button>`;
}

function taskDecisionHtml(t){
  if(!_isDecisionStage()) return '';
  return _approveCtrlHtml(_decisionSet().has(t.id), 'task:' + t.id,
    `apApproveTask(${t.id})`, `apApproveWithNote('task','${t.id}')`, _decisionWords().done,
    `apUnapproveTask(${t.id})`);
}
function groupDecisionHtml(g){
  if(!_isDecisionStage() || !g.items.length) return '';
  const total = g.items.length;
  const key = String(g.key).replace(/'/g, "\\'");
  // A group is decided exactly when its tasks are, so "some" isn't a state it
  // can rest in — the button stays live until the last one lands.
  return _approveCtrlHtml(_decisionState(g.items) === 'all', 'group:' + g.key,
    `apApproveGroup('${key}')`, `apApproveWithNote('group','${key}')`,
    `${total} task${total === 1 ? '' : 's'} ${_decisionWords().past}`,
    `apUnapproveGroup('${key}')`);
}
function scopeDecisionHtml(){
  if(!_isDecisionStage()) return '';
  const list = _decisionTasks();
  if(!list.length) return '';
  return _approveCtrlHtml(_decisionState(list) === 'all', 'scope',
    'apApproveScope()', `apApproveWithNote('scope','')`,
    `${list.length} task${list.length === 1 ? '' : 's'} ${_decisionWords().past}`,
    'apUnapproveScope()');
}
/* The stage CTA is a gate now, not the action: it can't fire until every task
   carries the decision, and it says how far along you are until then. */
function _reportDecisionProgress(){
  if(!_isDecisionStage()) return;
  const {done, total} = _decisionCount();
  try{
    parent.postMessage({type:'kai-decision-progress',
      verb: _decisionVerb(), done, total, ready: total > 0 && done === total}, '*');
  }catch(_){}
}

function toggleApprove(id){
  approved.has(id)?approved.delete(id):approved.add(id);
  renderAll();
}
// Approve confirmation flow (Editor tab task card). Clicking Approve
// swaps the row for Confirm Approve / Approve with Note / Cancel. Only
// one task can be in the confirmation state at a time.
let taskApproveConfirmId = null;
function showApproveConfirm(id){
  if(pgdBlockIfFlagged(id)) return;   // flags come first
  taskApproveConfirmId = id;
  renderAll();
}
function cancelApproveConfirm(){ taskApproveConfirmId = null; renderAll(); }
function confirmApprove(id){
  approved.add(id);
  taskApproveConfirmId = null;
  renderAll();
  const t = TASKS.find(x => x.id === id);
  if(typeof toast === 'function' && t) toast(`Approved · ${t.name}`);
}
function approveWithNote(id){
  approved.add(id);
  taskApproveConfirmId = null;
  const t = TASKS.find(x => x.id === id);
  if(typeof toast === 'function' && t) toast(`Approved · ${t.name}. Add a note below.`);
  // Re-render first so the actions row reverts, then open the notes drawer.
  renderAll();
  if(typeof openDrawer === 'function') openDrawer(id, 'notes');
}
// Bulk-approve every task in a group. Called from the Editor tab's
// group overview card in review-stage. Skips tasks already approved.
/* Which group is mid-confirm. Keyed rather than boolean so navigating to
   another group doesn't inherit a half-finished confirmation. */
let groupApproveConfirmKey = null;
/* Every one of these pins the view to the group before re-rendering.
   renderShop picks its branch from selId / selGroupKey / scopeView, so
   restating them here means a group action can only ever repaint the group
   page — it can't fall through to a task, whatever else has touched that
   state. The bulk action updates statuses; it is not navigation. */
function _stayOnGroup(key){
  selId = null;
  selGroupKey = key;
  scopeView = false;
  if(typeof openIds !== 'undefined' && openIds && openIds.clear) openIds.clear();
}
function askGroupApprove(key){
  if(pgdBlockGroupIfFlagged(key)) return;   // flags come first
  groupApproveConfirmKey = key;
  _stayOnGroup(key);
  renderAll();
}
function cancelGroupApprove(){
  groupApproveConfirmKey = null;
  if(selGroupKey) _stayOnGroup(selGroupKey);
  renderAll();
}
function confirmGroupApprove(key){
  groupApproveConfirmKey = null;
  _stayOnGroup(key);
  approveAllInGroup(key);   // marks every task in the group, then renders
}

function approveAllInGroup(key){
  const groups = groupTasks(typeof visibleTasks === 'function' ? visibleTasks() : TASKS);
  const g = groups.find(x => x.key === key); if(!g) return;
  const before = approved.size;
  g.items.forEach(t => approved.add(t.id));
  const n = approved.size - before;
  renderAll();
  if(typeof toast === 'function') toast(n ? `Approved ${n} task${n===1?'':'s'} in ${g.name}` : `All tasks in ${g.name} already approved`);
}
/* placeholder handlers for Request edit + Delete actions */
function deleteTask(id){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  // Change-order mode: stage a removal request instead of deleting the task.
  if(IS_CHANGE_ORDER){
    if(!confirm(`Propose removing "${t.name}"? This is staged as a change order — admin has to approve before the task actually goes away.`)) return;
    coAddChange({
      type: 'delete',
      taskId: t.id,
      taskCode: t.code,
      before: t.name,
      after: '(removed)',
      label: `Remove ${t.name}`,
    });
    toast(`Removal proposed · ${t.name}`);
    return;
  }
  // Past publish a delete is a change order: the task stays, struck
  // through, until the removal is approved.
  if(typeof PROJ_MODE !== 'undefined' && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout')){
    __CO_REMOVED.add(id);
    if(typeof toast === 'function') toast(`Removal staged · ${t.name}`);
    if(typeof renderAll === 'function') renderAll();
    return;
  }
  const i=TASKS.findIndex(x=>x.id===id);
  if(i>=0) TASKS.splice(i,1);
  approved.delete(id); openIds.delete(id); if(selId===id) selId=null;
  toast(`${t.name} deleted`);
  renderAll();
}
/* ── Adding and removing groups ──────────────────────────────────────
   A scope being drafted is a list of places, and the list the job starts
   from is a guess: a room the walk never reached, a garage that is not
   part of the job, a second kitchenette nobody listed. So the rail has
   to be able to gain and lose a group, not only the tasks inside one.

   Both live behind the gear, which is what puts the rail into an editing
   posture: handles on every row, and the dashed row at the foot. With it
   off the rail is a place to find your way around, and nothing on it can
   be destroyed by a stray click. */
let SB_NEWGRP = false;
function sbCanEditGroups(){
  return (typeof groupBy === 'undefined' || groupBy === 'room')
    && (typeof PROJ_MODE === 'undefined' || PROJ_MODE === 'draft');
}
function sbNewGroupStart(){
  SB_NEWGRP = true;
  if(typeof renderSidebar === 'function') renderSidebar();
  requestAnimationFrame(() => {
    const el = document.getElementById('sbNewGrpIn');
    if(el){ el.focus(); el.select(); }
  });
}
function sbNewGroupCancel(){
  if(!SB_NEWGRP) return;
  SB_NEWGRP = false;
  if(typeof renderSidebar === 'function') renderSidebar();
}
function sbNewGroupKey(e){
  if(e.key === 'Enter'){ e.preventDefault(); sbNewGroupSave(e.target.value); }
  else if(e.key === 'Escape'){ e.preventDefault(); sbNewGroupCancel(); }
}
function sbNewGroupSave(raw){
  const name = String(raw == null ? '' : raw).trim().replace(/\s+/g, ' ');
  if(!name){ sbNewGroupCancel(); return; }
  if(typeof ROOMS !== 'undefined'
     && ROOMS.some(r => String(r).toLowerCase() === name.toLowerCase())){
    if(typeof toast === 'function') toast(`There is already a ${name} group`);
    return;
  }
  ROOMS.push(name);
  SB_NEWGRP = false;
  /* Added closed, and nothing else on the rail moves. Opening it threw
     away whatever the rail was showing — the group being worked in shut,
     a task list replaced by an empty one — to make room for a group with
     nothing in it yet. Making a place and going to it are two decisions,
     and the second one is the reader's. */
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps) collapsedGrps.add(name);
  if(typeof toast === 'function') toast(`${name} added`);
  renderAll();
  /* A long rail puts the new row below the fold. Only as far as it has to
     go: already on screen and nothing moves, which is the usual case,
     since the dashed row you just used sits right under it. */
  requestAnimationFrame(() => {
    const row = document.querySelector('.grp[data-grp="' + (typeof _esc1 === 'function'
      ? _esc1(name) : name.replace(/"/g, '\\"')) + '"]');
    if(row && row.scrollIntoView) row.scrollIntoView({block:'nearest'});
  });
}
function deleteGroup(key){
  const groups=groupTasks(TASKS);
  const g=groups.find(x=>x.key===key); if(!g) return;
  /* An empty group takes nothing with it, and saying "0 tasks will be
     removed" made deleting one sound like it had a cost it does not. */
  const q = g.items.length
    ? `Delete the ${g.name} group? ${g.items.length} ${g.items.length===1?'task':'tasks'} will be removed.`
    : `Delete the ${g.name} group?`;
  if(!confirm(q)) return;
  const ids=new Set(g.items.map(t=>t.id));
  for(let i=TASKS.length-1;i>=0;i--){ if(ids.has(TASKS[i].id)) TASKS.splice(i,1); }
  ids.forEach(id=>{ approved.delete(id); openIds.delete(id); if(selId===id) selId=null; });
  /* The group is the room, so the room goes too. Deleting its tasks alone
     left an empty group standing at draft — where every room shows whether
     or not it holds anything — and the row came straight back. */
  if(typeof groupBy === 'undefined' || groupBy === 'room'){
    if(typeof ROOMS !== 'undefined'){
      const i = ROOMS.indexOf(key);
      if(i !== -1) ROOMS.splice(i, 1);
    }
    if(typeof selGroupKey !== 'undefined' && selGroupKey === key) selGroupKey = null;
    if(typeof collapsedGrps !== 'undefined' && collapsedGrps) collapsedGrps.delete(key);
  }
  toast(`${g.name} deleted`);
  renderAll();
}
// Name the duplicate of group `g` — increments a numeric suffix so
// "Kitchen" → "Kitchen 2" → "Kitchen 3", rather than "Kitchen 2 2".
function nextDuplicateGroupName(g){
  const groups = groupTasks(TASKS);
  const isRoom = groupBy === 'room';
  const baseName = g.name.replace(/ \d+$/, '');
  const taken = new Set(isRoom ? ROOMS : groups.map(x => x.name));
  let n = 2, newName = `${baseName} ${n}`;
  while(taken.has(newName)){ n++; newName = `${baseName} ${n}`; }
  return newName;
}
// Clone a whole group — every task in it, with fresh ids/codes — into a
// new sibling group. Lets a field agent split e.g. "Kitchen" into two
// distinct kitchen groups without re-entering every task by hand. Room
// mode creates a new room (pushed into ROOMS so it renders as its own
// group); contractor mode creates a new contractor bucket via t.gc since
// contractor groups have no backing array of their own.
/* ── Sidebar row menu ─────────────────────────────────────────────
   A ⋮ that appears on hover at the right edge of a group header or a task
   row. Group: Duplicate + Delete. Task: Delete. All three actions already
   existed — this is a way to reach them, not new behaviour.

   Keyed 'grp:<key>' / 'task:<id>' so a group and a task can't both think
   they're open. */
let sbMenuFor = null;
function toggleSbMenu(key){
  sbMenuFor = (sbMenuFor === key) ? null : key;
  if(typeof renderSidebar === 'function') renderSidebar();
}
function closeSbMenu(){
  if(sbMenuFor === null) return;
  sbMenuFor = null;
  if(typeof renderSidebar === 'function') renderSidebar();
}
/* Close before acting: every one of these re-renders, and deleteGroup /
   deleteTask raise a confirm() first — leaving the menu open behind a
   native dialog looks broken, and a cancelled confirm would leave it
   hanging open over a row that never changed. */
function sbMenuDo(fn){
  sbMenuFor = null;
  if(typeof renderSidebar === 'function') renderSidebar();
  fn();
}

/* The button plus its menu. `items` is [{label, onclick, danger}]. */
function _sbDotsHtml(menuKey, items){
  if(!items.length) return '';
  const open = sbMenuFor === menuKey;
  return `<span class="sb-dots-wrap${open ? ' is-open' : ''}" onclick="event.stopPropagation()">
    <button type="button" class="sb-dots" aria-haspopup="menu" aria-expanded="${open}" aria-label="More actions"
      onclick="event.stopPropagation();toggleSbMenu('${escText(menuKey)}')">
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="3" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="8" cy="13" r="1.4"/></svg>
    </button>
    ${open ? `<div class="sb-menu" role="menu">
      ${items.map(it => `<button type="button" class="sb-menu-item${it.danger ? ' is-danger' : ''}" role="menuitem"
        onclick="event.stopPropagation();sbMenuDo(() => { ${it.onclick} })">${escText(it.label)}</button>`).join('')}
    </div>` : ''}
  </span>`;
}
/* Duplicate at every stage. It used to be draft-only on the reasoning that
   cloning tasks isn't something you do to a published scope — but a second
   bathroom turning up mid-job is exactly when copying a finished group saves
   the most work, and the alternative is retyping every line.

   A pinned group still refuses it, so it's left off rather than shown
   disabled. Delete is always offered: once published, deleteTask stages a
   change-order removal instead of deleting, which is correct behaviour at
   that stage rather than a reason to hide it. */
function sbGroupMenuHtml(g){
  const key = String(g.key).replace(/'/g, "\\'");
  const items = [];
  /* Named, not bare verbs. The kebab sits on a group row and a task row
     alike, and the menus look identical once open — "Delete" alone leaves
     the reader to infer scale from a row they may not still be looking at.
     Deleting a group takes its tasks with it, which is exactly the case
     worth being unambiguous about. */
  if(!g.pinned) items.push({label:'Duplicate group', onclick:`duplicateGroup('${key}')`});
  if(!g.pinned) items.push({label:'Delete group', onclick:`deleteGroup('${key}')`, danger:true});
  return _sbDotsHtml('grp:' + g.key, items);
}
function sbTaskMenuHtml(t){
  return _sbDotsHtml('task:' + t.id, [{label:'Delete task', onclick:`deleteTask(${t.id})`, danger:true}]);
}

function duplicateGroup(key){
  const groups=groupTasks(TASKS);
  const g=groups.find(x=>x.key===key); if(!g || g.pinned) return;
  const isRoom = groupBy === 'room';
  const newName = nextDuplicateGroupName(g);
  let nextId = TASKS.reduce((max,t) => Math.max(max, t.id), 0);
  const codePrefix = String(newName).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() || 'NEW';
  const clones = g.items.map(t => {
    nextId += 1;
    // Deep-clone so nested structures (t.options, t.extraProducts, etc.)
    // don't stay shared with the original task — editing one copy would
    // otherwise silently edit the other.
    const clone = (typeof structuredClone === 'function') ? structuredClone(t) : JSON.parse(JSON.stringify(t));
    clone.id = nextId;
    clone.code = `${codePrefix}-${Math.random().toString(16).slice(2,6).toUpperCase()}`;
    if(isRoom) clone.room = newName; else clone.gc = newName;
    return clone;
  });
  TASKS.push(...clones);
  if(isRoom){
    const idx = ROOMS.indexOf(g.key);
    ROOMS.splice(idx >= 0 ? idx + 1 : ROOMS.length, 0, newName);
  }
  selGroupKey = newName;
  if(collapsedGrps) collapsedGrps.delete(newName);
  renderAll();
  toast(`Duplicated ${g.name} → ${newName} · ${clones.length} ${clones.length===1?'task':'tasks'}`);
}
// User-attached group label (e.g. "Kitchen (including Pantry)") — shown
// on the group overview card in the Editor / Activity tabs. Purely a
// display annotation; doesn't touch the group's actual name/key.
/* esc() only escapes double quotes — it's an attribute escaper, which is all
   the rest of the file needs it for. The group label is free-form text the
   user types, rendered into HTML text, so it needs the real thing: typing
   "<b>" into a label otherwise emits markup rather than the characters. */
function escText(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/* A group's name as it should read anywhere it's shown, with the user's
   label in parentheses. Three surfaces render a group name — the sidebar
   row, the group page title, and the scope page's group list — and the
   label has to appear on all of them or the same group reads as two
   different things depending on where you're looking. Returns escaped
   HTML, so call sites don't wrap it again. */
function groupDisplayName(key, name){
  const lbl = groupLabels[key];
  return escText(name) + (lbl ? ` (${escText(lbl)})` : '');
}
function openGroupLabelEdit(key){
  editingGroupLabelFor = key;
  if(typeof renderWork === 'function') renderWork();
  requestAnimationFrame(() => {
    const inp = document.querySelector('.pgd-label-input');
    if(inp){ inp.focus(); inp.select(); }
  });
}
function closeGroupLabelEdit(){
  editingGroupLabelFor = null;
  if(typeof renderWork === 'function') renderWork();
}
function commitGroupLabel(key, value, defer){
  const v = String(value||'').trim().slice(0, 40);
  if(v) groupLabels[key] = v; else delete groupLabels[key];
  editingGroupLabelFor = null;
  // The sidebar carries the label as well as the group page, so both repaint.
  const paint = () => {
    if(typeof renderSidebar === 'function') renderSidebar();
    if(typeof renderWork === 'function') renderWork();
  };
  // `defer` is set by the blur handler. Blur fires during the mousedown of
  // whatever you clicked next, so re-rendering here destroys the element that
  // click was aimed at and the click is swallowed — you'd click a task row,
  // nothing would happen, and your second click would land somewhere else.
  // Enter and Escape commit synchronously; only blur waits a frame.
  if(defer) requestAnimationFrame(paint); else paint();
}
function requestGroupEdit(key){
  const groups=groupTasks(TASKS);
  const g=groups.find(x=>x.key===key); if(!g) return;
  toast(`Edit requested for ${g.name}`);
}
function approveGroup(key){
  const groups=groupTasks(TASKS);
  const g=groups.find(x=>x.key===key); if(!g) return;
  const alreadyExplicit = approvedGroupsExplicit.has(key);
  if(alreadyExplicit){
    // Toggle off — un-approve the group explicitly + clear per-task approvals
    approvedGroupsExplicit.delete(key);
    g.items.forEach(t => approved.delete(t.id));
    toast(`${g.name} approvals cleared`);
  } else {
    // Approve — mark the group explicitly + roll approvals up to every task
    approvedGroupsExplicit.add(key);
    g.items.forEach(t => approved.add(t.id));
    toast(`${g.name} approved`);
  }
  renderAll();
}
function approveAll(){
  const all=TASKS.every(t=>approved.has(t.id));
  if(all){ approved.clear(); toast('Approvals cleared'); }
  else { TASKS.forEach(t=>approved.add(t.id)); toast('Whole scope approved'); }
  renderAll();
}
function syncApproveBtn(){
  const btn=document.getElementById('approveBtn');
  const n=approved.size, total=TASKS.length;
  // Draft stages: the shell's state bar (#verNotice) now owns the
  // Submit-for-review CTA, so hide the toolbar duplicate entirely.
  if(IS_DRAFT_STAGE){
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  // At Construction stage, the CTA is "Submit closeout" — the button is
  // always enabled and doesn't gate on task-level approvals.
  if(window.__KAI_CONTEXT === 'construction'){
    btn.textContent = 'Submit closeout';
    return;
  }
  const _done = _isApprovalStage() ? 'Scope approved' : 'Review complete';
  const _verb = _isApprovalStage() ? 'Approve scope'  : 'Review complete';
  if(n===total){ btn.textContent = _done + ' ✓'; }
  else if(n>0){ btn.textContent = `${_verb} · ${n}/${total}`; }
  else { btn.textContent = _verb; }
}


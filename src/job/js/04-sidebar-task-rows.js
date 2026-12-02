/* ════════════ SCOPE VERSION CHIP (sidebar header) ════════════ */
function toggleVersion(e){
  e.stopPropagation();
  const chip = document.getElementById('verChip');
  chip.classList.toggle('open');
  if(chip.classList.contains('open')){
    renderVersionMenu();
    // Fixed position so the dropdown escapes the sidebar's overflow:hidden.
    // Compute from the chip's rect on every open so scroll / resize stays fresh.
    const btn = chip.querySelector('.ver-chip-btn');
    const menu = document.getElementById('verMenu');
    if(btn && menu){
      const r = btn.getBoundingClientRect();
      menu.style.left = r.left + 'px';
      menu.style.top  = (r.bottom + 6) + 'px';
    }
  }
}
function renderVersionChip(){
  const v = VERSIONS.find(x => x.id === currentVersionId) || VERSIONS[0];
  const labelEl = document.getElementById('verChipLabel');
  const tagEl = document.getElementById('verChipTag');
  if(labelEl) labelEl.textContent = 'v' + v.num;
  if(tagEl){
    const {tag, tagCls} = versionTag(v);
    tagEl.textContent = tag;
    tagEl.className = 'ver-chip-tag ' + (tagCls || '');
  }
}
function renderVersionMenu(){
  const menu = document.getElementById('verMenu');
  if(!menu) return;
  menu.innerHTML = `<div class="ver-menu-h">Scope versions</div>` +
    VERSIONS.map(v => {
      const isCur = v.id === currentVersionId;
      const isLive = v.id === 'v3';
      const {tag, tagCls} = versionTag(v);
      const tagChip = tag ? `<span class="ver-item-badge ${tagCls}">${tag}</span>` : '';
      return `<button class="ver-item${isCur?' on':''}${isLive?' current':''}" onclick="switchVersion('${v.id}')">
        <div class="ver-item-node"><span class="ver-item-dot"></span></div>
        <div class="ver-item-l">
          <div class="ver-item-title">
            <span class="ver-item-num">${versionLabel(v)}</span>
            ${tagChip}
          </div>
          <div class="ver-item-meta">${versionMeta(v)}</div>
        </div>
        <div class="ver-item-r">${v.budget||''}</div>
      </button>`;
    }).join('');
}
function switchVersion(id){
  const changing = (id !== currentVersionId);
  currentVersionId = id;
  const verChipEl = document.getElementById('verChip');
  if(verChipEl) verChipEl.classList.remove('open');
  renderVersionChip();
  applyArchivedState();
  // Notify the shell about the Artifact tab's currently-viewed version.
  // Under the new mental model the sidebar is always v3, so we always
  // report `isArchived:false` — the shell must NOT treat an Artifact-side
  // version pick as an outdated scope. Budget echoes v3's live number.
  const liveV = VERSIONS.find(x => x.id === 'v3');
  try{
    parent.postMessage({
      type:'kai-version-changed',
      versionId:'v3',                       // sidebar's canonical version
      artifactVersionId:id,                 // Artifact's viewer version (new)
      budget:liveV ? liveV.budget : null,   // live budget, not archived one
      at:liveV ? liveV.at : null,
      isArchived:false,                     // sidebar is never archived now
      changing
    }, '*');
  }catch(_){}
}
// Applies visual muting / read-only treatment when viewing v1 or v2, and
// swaps the sidebar total to the archived version's budget. Uses the same
// __KAI_SCOPE_TOTAL_OVERRIDE hook the sidebar renderer already respects so
// the number sticks across re-renders.
function applyArchivedState(){
  // New mental model: the sidebar is always locked to v3. `currentVersionId`
  // now represents which version the Artifact tab is showing. We DON'T flip
  // the body's `viewing-archived` class anymore — that would dim the sidebar
  // and hide task actions, which is the opposite of what we want.
  //
  // Archived-view treatment used to live inside the Artifact area but the
  // copies model owns version routing directly (each copy pins its own
  // basedOnVersionId), so the artifact renderer no longer dims archived docs.
  //
  // Keep the budget override + shell notification wired so downstream code
  // that reads the currently-viewed version stays consistent.
  const v = VERSIONS.find(x => x.id === currentVersionId);
  __KAI_SCOPE_TOTAL_OVERRIDE = null; // sidebar always shows live budget
  // Re-render the artifact if it's the active tab so the version swap is
  // visible immediately; sidebar re-render is intentionally skipped.
  if(workMode === 'artifact' && typeof renderArtifact === 'function') renderArtifact();
  /* Which version is being read is stated on Overview now that the button
     moved there, so Overview has to hear about the switch — otherwise the
     notice appeared only when something else happened to repaint, and
     Return to current left its own notice standing. */
  if((workMode === 'overview' || splitMode === 'overview')
     && typeof renderWork === 'function') renderWork();
  if(typeof renderStateBar === 'function') renderStateBar();
}
/* ── STATE BAR (in the sidebar) ─────────────────────────────────────────
   Sits directly under the sidebar header. Shows: current mode + copy +
   primary action for whatever stage the project is in. Version identifier
   is omitted — the version chip in the header already shows v3 · CURRENT.
   State priority: outdated > draft > edit-mode (change-order) > in-review >
   approved-view. */
/* ── Filter menu portal ──────────────────────────────────────────────
   The menu lives under <body> while open: the sidebar clips overflow, and
   the state bar it belongs to is rebuilt on every render. Both would
   otherwise snip the popover. */
function _afMenuEl(){
  // A copy under <body> is the portaled one; the in-sidebar copy is a fresh
  // shell from the last state-bar rebuild and is the one that gets clipped.
  return document.querySelector('body > .af-menu') || document.getElementById('afMenu');
}
function _openAfMenu(){
  const af = document.getElementById('af');
  const menu = _afMenuEl();
  if(!af || !menu) return;
  af.classList.add('open');
  if(menu.parentElement !== document.body) document.body.appendChild(menu);
  menu.classList.add('af-menu-portal');
  const btn = af.querySelector('.af-btn');
  if(btn){
    const r = btn.getBoundingClientRect();
    // Right edge under the button, so it drops down and to the left.
    menu.style.top  = (r.bottom + 6) + 'px';
    menu.style.left = Math.max(8, r.right - 280) + 'px';
  }
}
function _closeAfMenu(){
  document.querySelectorAll('.af.open').forEach(n => n.classList.remove('open'));
  // Strip the portal class wherever it is: it carries display:block !important,
  // so a copy left flagged would sit in the sidebar as an empty white box.
  document.querySelectorAll('.af-menu.af-menu-portal').forEach(n => n.classList.remove('af-menu-portal'));
  // Park the node back inside #af rather than deleting it. It holds the
  // rendered options, and renderFilter isn't guaranteed to run before the
  // next open — switchVersion rebuilds the state bar
  // on their own. Deleting it left the next open with nothing to show.
  const af = document.getElementById('af');
  document.querySelectorAll('body > .af-menu').forEach(n => {
    if(af && af !== n.parentElement) af.appendChild(n);
    else if(!af) n.remove();
  });
}
/* Called either side of the state bar's innerHTML rewrite. The rebuild
   recreates #afMenu, so the portaled copy has to go first or the id stops
   being unique — but the menu shouldn't shut just because the user picked a
   filter, so it reopens against the newly rendered button. */
function _afMenuWasOpen(){
  const open = !!document.querySelector('.af.open');
  _closeAfMenu();
  return open;
}
/* Set by renderStateBar, consumed by renderFilter once the options are in.
   Showing the menu before it's populated is what put an empty white box
   under the Filters button. */
let _afReopenPending = false;
function _afReopenIfPending(){
  if(!_afReopenPending) return;
  _afReopenPending = false;
  _openAfMenu();
}
function renderStateBar(){
  // The scope-level box lives in the sidebar header, which this function
  // doesn't own — fill it here so it tracks every decision.
  const _sd = document.getElementById('sbScopeDec');
  if(_sd) _sd.innerHTML = scopeDecisionHtml();
  _reportDecisionProgress();
  const bar = document.getElementById('sbStateBar');
  if(!bar) return;
  const _afOpen = _afMenuWasOpen();   // see above
  bar.className = 'sb-state-bar';
  bar.hidden = false;
  // Group by toggle + Filter icon are always present — they're the scoping
  // controls for the sidebar and belong at the top of every state.
  const groupBySeg = `<div class="sb-tools-seg" role="tablist" aria-label="Show">
    <button class="${RAIL_KIND==='all'?'active':''}" onclick="setRailKind('all')">All</button>
    <button class="${RAIL_KIND==='labor'?'active':''}" onclick="setRailKind('labor')">Labor</button>
    <button class="${RAIL_KIND==='materials'?'active':''}" onclick="setRailKind('materials')">Materials</button>
  </div>`;
  /* Search sits beside Filters because it is the same kind of control —
     both narrow the list — and it holds its field open only while it has
     something to say. */
  const searchBtn = `<div class="sb-search${RAIL_Q ? ' is-open' : ''}" id="sbSearch">
    <button class="sb-search-btn" onclick="railSearchToggle()" title="Search tasks" aria-label="Search tasks">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="1.6"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
      <span class="sb-search-lbl">Search</span>
    </button>
    <input type="text" value="${esc(RAIL_Q)}" placeholder="Task or ID"
      oninput="railSearch(this.value)" aria-label="Search tasks">
  </div>`;
  // Was a gear that revealed a per-group duplicate icon at draft. Duplicate
  // lives in each group's row menu now, so the gear had nothing left to
  // toggle. The slot stays so the state bar's layout is unchanged.
  const settingsIcon = `<div class="sb-more" id="sbMore">
    <button class="sb-more-btn${SB_ROWMENUS ? ' is-on' : ''}" onclick="event.stopPropagation();sbRowMenusToggle()"
      aria-pressed="${SB_ROWMENUS}"
      title="${SB_ROWMENUS ? 'Done editing groups' : 'Edit groups — add, duplicate and delete'}"
      aria-label="Edit groups">
      <!-- A gear. The old mark was a circle with eight rays, which at 16px
           is a sun — it read as brightness, not settings. -->
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.3"/><path d="M12.8 9.5a1.1 1.1 0 00.22 1.21l.04.04a1.33 1.33 0 11-1.89 1.89l-.04-.04a1.1 1.1 0 00-1.21-.22 1.1 1.1 0 00-.67 1v.11a1.33 1.33 0 11-2.66 0v-.06a1.1 1.1 0 00-.72-1 1.1 1.1 0 00-1.21.22l-.04.04A1.33 1.33 0 112.73 10.8l.04-.04a1.1 1.1 0 00.22-1.21 1.1 1.1 0 00-1-.67h-.11a1.33 1.33 0 110-2.66h.06a1.1 1.1 0 001-.72 1.1 1.1 0 00-.22-1.21l-.04-.04A1.33 1.33 0 115.2 2.73l.04.04a1.1 1.1 0 001.21.22h.05a1.1 1.1 0 00.67-1v-.11a1.33 1.33 0 112.66 0v.06a1.1 1.1 0 00.67 1 1.1 1.1 0 001.21-.22l.04-.04a1.33 1.33 0 111.89 1.89l-.04.04a1.1 1.1 0 00-.22 1.21v.05a1.1 1.1 0 001 .67h.11a1.33 1.33 0 110 2.66h-.06a1.1 1.1 0 00-1 .67z"/></svg>
    </button>
  </div>`;
  /* Add-video entry point. Step 1 has the CTA in its empty state; every
     other stage needs a way in, and the top right of this bar is the only
     slot in the rail that isn't already spoken for.

     Gated on draft-with-tasks, which is exactly Step 2. Steps 5-7 get it
     next by widening this condition; Step 1 is excluded because the scope
     is empty and its empty state already offers the same action, and
     Steps 3-4 because the scope is out for review. */

  const filterIcon = `<div class="af sb-tools-af" id="af">
    <button class="af-btn" onclick="toggleAf(event)" title="Filters" aria-label="Filters">
      <!-- The funnel comes back on the left. It was removed when the button
           also held attention marks and read as three competing glyphs;
           those have since moved to the corner badge, so the slot is free.
           It earns its place once the label starts naming the applied filter
           — "Rework" alone doesn't say it's a filter, and the icon is what
           keeps the control identifiable when its word changes. -->
      <svg class="af-funnel" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19.5 3.5L11.5 13V23.5L8.5 21.5V13L0.5 3.5V1.5H19.5V3.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>
      <!-- The label names the applied filter rather than saying "Filters"
           with a count beside it. That's the filter-select-chip pattern: one
           control that reports its current selection and opens the menu —
           only possible because this went single-select, and it tells you
           more than a badge reading "1" ever did. -->
      <span class="af-btn-lbl" id="afLabel">Filters</span>
      <svg class="af-caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg>
      <!-- The attention badge is gone. A red dot on the corner of Filters
           said the scope holds something flagged, which is not a fact
           about this control: the button filters, and whether anything
           needs attention is answered by the rows themselves and by the
           flag filter inside the menu. Two meanings on one surface, and
           the one the dot carried was the one it could not explain. -->
    </button>
    <!-- No clear button here. Clear all sits in the menu's footer. -->
    <div class="af-menu" id="afMenu"></div>
  </div>`;
  /* Filled on the next frame: the slot is inside the string being built
     here, so it doesn't exist in the DOM until this bar is written. Without
     this the mark only appeared after some later render happened to call
     refreshAttnNote. */
  if(typeof refreshAttnNote === 'function') setTimeout(refreshAttnNote, 0);
  // The sidebar is always view-only in this variant, so we no longer
  // surface an "Editing" / "View only" chip or the yellow draft-state
  // background — the strip is the Room/Contractor toggle, the filter and
  // the search, and nothing else.
  /* "Return to current" used to sit here. Which version you are reading
     is a fact about the job, not about the navigator, and a button that
     changes the whole screen had no business in a strip whose other
     controls only filter the list beneath it. It is on Overview now,
     beside the statement of what you are looking at. */
  const actions = '';
  // Gear sits at the far right, aligned with the per-group duplicate icon
  // column it toggles (those sit flush with the sidebar's right edge too).
  bar.innerHTML = `${groupBySeg}${filterIcon}${searchBtn}<span class="sb-state-bar-sp"></span>${settingsIcon}${actions}`;
  // Remember for renderFilter, which fills the menu; reopening here
  // would show it before it has any options in it.
  _afReopenPending = _afOpen;
  // The rewrite above replaced #afMenu with an empty shell. Fill it now
  // rather than relying on the caller: switchVersion
  // call renderStateBar without a renderFilter after it.
  if(typeof renderFilter === 'function') renderFilter();
}
// State-bar button handlers.
function stateBarSubmitForReview(){
  // In change-order editing, submitting also ends the edit session — the
  // user is telling us "I'm done, send it". In draft, editing IS the mode,
  // so we just fire the same approveAll demo toast as before.
  const wasEditing = scopeEditMode;
  if(typeof approveAll === 'function') approveAll();
  if(wasEditing && !IS_DRAFT_STAGE && typeof enterEditMode === 'function'){
    enterEditMode(false);
    if(typeof toast === 'function') toast('Change order submitted for admin review');
  }
}
function stateBarDuplicateAndEdit(){
  if(typeof confirmEditFromApproved === 'function') confirmEditFromApproved();
}
function stateBarSendBackToDraft(){
  // Shell owns the projectStage — ask it to run its own sendBackToDraft flow
  // (opens confirm modal + setProjectStage('edit')).
  try{ parent.postMessage({type:'kai-send-back-to-draft'}, '*'); }catch(_){}
}
function stateBarCancelEdit(){
  if(typeof enterEditMode === 'function') enterEditMode(false);
  if(typeof toast === 'function') toast('Edit cancelled');
}
// Close the version menu when clicking outside.
document.addEventListener('click', e => {
  const chip = document.getElementById('verChip');
  if(chip && chip.classList.contains('open') && !chip.contains(e.target)){
    chip.classList.remove('open');
  }
});
// Initial paint after the DOM is ready. Fires applyArchivedState too so the
// sidebar total lands on v3's canonical budget from the start (matches the
// pre-refactor behavior when the shell used to push the total on load).
document.addEventListener('DOMContentLoaded', ()=>{
  renderVersionChip();
  applyArchivedState();
});
function toggleAf(e){
  e.stopPropagation();
  const af = document.getElementById('af');
  if(!af) return;
  if(af.classList.contains('open')) _closeAfMenu(); else _openAfMenu();
}
document.addEventListener('click',e=>{
  const af = document.getElementById('af');
  const menu = document.getElementById('afMenu');
  // With the menu portaled to <body> it's outside `af`, so a click on a
  // filter option would otherwise be treated as "outside". Guard against
  // that by also excluding the menu itself.
  if(af && !af.contains(e.target) && (!menu || !menu.contains(e.target))){
    _closeAfMenu();
  }
});

/* ════════════ SIDEBAR ════════════ */
function setGroupBy(g){
  groupBy=g; collapsedGrps=null;
  const rBtn=document.getElementById('grpRoom'); if(rBtn) rBtn.classList.toggle('active',g==='room');
  const cBtn=document.getElementById('grpContractor'); if(cBtn) cBtn.classList.toggle('active',g==='contractor');
  renderAll();
}

/* ── SCOPE EDIT MODE ────────────────────────────────────────────────
   User can flip the whole sidebar into an editable scope. This is a UI mock:
   the class toggle exposes all editable affordances that already exist inside
   task rows (contractor dropdown, expanded edit form, delete X), and shows an
   Add-task hint on group headers + a Submit-for-review footer. */
// SHOP-EDIT VARIANT: the sidebar is permanently READ-ONLY. Task editing
// happens in the Shop tab's editable task-detail card, not in the sidebar.
// scopeEditMode is locked to false — even the Edit toggle and draft-stage
// auto-enter are inert here.
let scopeEditMode = false;
// SHOP-EDIT VARIANT: in work AND closeout modes the scope has ALREADY been
// approved, so any field edits create a change order. Snapshot every task's
// current values at load so hasChanged() / wasIndicator() can render "Was
// $X" chips next to fields the user has since modified.
if(PROJ_MODE === 'work' || PROJ_MODE === 'closeout'){
  // Deferred to DOMContentLoaded so TASKS is fully seeded (per any preset
  // fixup that runs above) before we capture the snapshot.
  document.addEventListener('DOMContentLoaded', () => {
   /* After every other load handler, not merely after TASKS is seeded.
      _seedCatalogDrift runs on DOMContentLoaded too, and whichever of the
      two registered first won — so a supplier's price moving in the
      catalog landed AFTER the baseline and read as somebody proposing a
      change order. Catalog drift is the world changing; a change order is
      a person changing something. The baseline has to be taken once
      everything the load does is done. */
   setTimeout(() => {
    TASKS.forEach(t => {
      __TASK_ORIGINALS[t.id] = {
        name:t.name, opt:t.opt, desc:t.desc, product:t.product,
        pcost:t.pcost, qty:t.qty, rate:t.rate, cost:t.cost,
        lines:(typeof _coSnapLines === 'function') ? _coSnapLines(t) : [],
        gc:t.gc, status:t.status,
      };
    });
    // Add co-mode body class so the "CHANGE ORDER" pill CSS lights up on
    // any task whose fields diverge from its snapshot. Existing logic added
    // this class only for context=construction URL param; broadening here
    // so closeout mode gets the same treatment.
    document.body.classList.add('co-mode');
    if(typeof _coSeedDrift === 'function') _coSeedDrift();
    if(typeof renderAll === 'function') renderAll();
   }, 0);
  });
}
/* ── Step 8's change order, as data ───────────────────────────────────
   The snapshot is taken at load, so nothing has diverged from it and the
   preset called "Change order in draft" opened with an empty change
   order. This moves four tasks AFTER the baseline is captured, which is
   what a real change order is: the scope as approved, and the scope as
   it now stands.

   One of each kind the users named — a contractor reassigned, a product
   swapped for a dearer one, a new task, and a removal. */
function _coSeedDrift(){
  if(typeof SCOPE_DIRTY === 'undefined' || !SCOPE_DIRTY) return;
  const byName = n => TASKS.find(t => new RegExp(n, 'i').test(t.name || ''));
  const _bump = (t, d) => { t.cost = _moneyStr(dollars(t.cost) + d); };

  /* 1 · Reassigned. No money moves — the point is that a change order is
     not only ever about price. */
  const a = byName('countertop');
  if(a){
    /* Named on both sides. An unassigned task picking up a contractor is
       a real change order, but it demonstrates half the pattern — the
       reader never sees what is being moved away from. */
    if(!a.gc) a.gc = 'Apex Carpentry';
    __TASK_ORIGINALS[a.id] && (__TASK_ORIGINALS[a.id].gc = a.gc);
    a.gc = (a.gc === 'Stonecraft Surfaces') ? 'Apex Carpentry' : 'Stonecraft Surfaces';
  }

  /* 2 · A product swapped on the line, which is the case task fields alone
     could never show: the task's own figures sit still while its total
     moves underneath them. */
  const b = byName('backsplash|tile');
  if(b){
    const line = (taskOptions(b)[0] || {products:[]}).products
      .find(p => p && p.sku && p.parts != null);
    if(line){
      /* The unit price only. Renaming the product here looked like a
         richer change but broke the labour lines' `for` reference, which
         pairs labour to its product BY NAME — the pairing then re-ordered
         the task's lines and every one of them read as edited. A swap is
         a new sku, not a rename, and that is a separate seed. */
      const was = _num(line.parts);
      line.parts = Math.round(was * 1.4 * 100) / 100;
      _bump(b, (_num(line.parts) - was) * (_parseQtyNum(line.qty) || 1));
    } else { _bump(b, 486); }
  }

  /* 3 · Added, and 4 · removed. Both are change orders with no before and
     no after respectively, which is why they get their own marks. */
  const c = byName('interior door');
  if(c) __CO_REMOVED.add(c.id);
  const d = byName('kitchen flooring|flooring');
  if(d && !__CO_REMOVED.has(d.id)){
    __CO_ADDED.add(d.id);
    /* A task being proposed cannot already be finished. The seed picked a
       completed one and the document read "New task · Complete". */
    d.status = 'not_started';
    if(typeof approved !== 'undefined') approved.delete(d.id);
  }
}
// Which task descriptions are currently expanded (unfolded) in the Task
// tab card. Long descriptions collapse by default so the card stays
// compact — user clicks "Show more" to see the full text.
let __expandedDescTasks = new Set();
/* The details section — contractor and description — opens by default while
   the scope is being built and reviewed, and closes once work starts. By then
   the contractor is settled and the description is reference. A task the user
   has toggled keeps whatever they chose. */
function _taskDetailsOpen(t){
  if(__expandedDescTasks.has(t.id))  return true;
  if(__collapsedDescTasks.has(t.id)) return false;
  /* An unassigned task opens its details whatever the stage. The thing that
     needs fixing is the contractor field, and leaving it folded away meant
     the rail flagged the task and the editor showed nothing — you had to
     know to expand a closed section to find out why. Still collapsible: an
     explicit close is remembered. */
  const _t = (t && typeof t.id !== 'undefined' && TASKS) ? (TASKS.find(x => x.id === t.id) || t) : t;
  if(_t && !_t.gc) return true;
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  return mode === 'draft' || mode === 'review';
}
let __collapsedDescTasks = new Set();

/* Separate from __expandedDescTasks, which opens the whole Task details
   section. This tracks only whether the description text is unfolded, so
   collapsing the section doesn't silently reset how much of it you'd read. */
let __expandedDescBodies = new Set();
function toggleDescBody(id){
  if(__expandedDescBodies.has(id)) __expandedDescBodies.delete(id);
  else __expandedDescBodies.add(id);
  if(typeof requestSecTaskcardRerender === 'function') requestSecTaskcardRerender();
}

function toggleDescExpanded(id){
  // Two sets, because the default depends on the stage: remembering only
  // "opened" couldn't express "closed at a stage that opens by default".
  const wasOpen = _taskDetailsOpen({id});
  __expandedDescTasks.delete(id);
  __collapsedDescTasks.delete(id);
  (wasOpen ? __collapsedDescTasks : __expandedDescTasks).add(id);
  if(typeof renderShop === 'function') renderShop();
}
// True when the task has any snapshot-tracked field differing from its
// original. Drives the .co-pending class on the task row → red accent bar
// + "CHANGE ORDER" pseudo-element.
function taskHasSnapshotChanges(t){
  const o = __TASK_ORIGINALS[t.id]; if(!o) return false;
  /* The price is the rule: anything that moves a task's total after
     approval is a change order, whoever moved it and at whatever level.
     A line swapped for a dearer product leaves every field below
     untouched, so without this the change order simply missed it.
     Compared as a number because these are formatted strings. */
  if(dollars(t.cost) !== dollars(o.cost || 0)) return true;
  return ['desc','product','pcost','qty','rate','gc','name','opt'].some(f =>
    String(o[f] ?? '') !== String(t[f] ?? '')
  );
}
// True if ANY task in the scope has snapshot diffs. Drives the shell's
// top-bar CTA swap: when the user has staged change-order edits, the
// primary CTA becomes "Submit Change Order" (with a Cancel Change Order
// button next to it) instead of the stage's normal Submit/Approve.
function anyTaskHasSnapshotChanges(){
  return TASKS.some(t => taskHasSnapshotChanges(t));
}
// Debounced postMessage that mirrors the "change-order in progress" bit
// to the shell. Only fires when the state actually flips so we don't
// spam the shell listener on every keystroke.
let __coEditModeReported = false;
function _reportCoEditMode(){
  if(!IS_CHANGE_ORDER) return;
  const on = anyTaskHasSnapshotChanges();
  if(on === __coEditModeReported) return;
  __coEditModeReported = on;
  try{ parent.postMessage({type:'kai-edit-mode', on}, '*'); }catch(_){}
}
// Aggregate task-completion state for the shell. Gates the "Submit closeout"
// CTA in the top bar — the shell disables it (with an explaining tooltip)
// until every task in the scope is marked Completed.
let __allTasksCompleteReported = null;
function _reportAllTasksComplete(){
  const tasks = Array.isArray(TASKS) ? TASKS : [];
  const allComplete = tasks.length > 0 && tasks.every(t => {
    // A task counts as "complete" if it's approved OR its status is
    // explicitly the terminal `complete` value. Anything else (pending,
    // in_progress, in_review, needs_rework) is not-yet-done.
    if(approved && typeof approved.has === 'function' && approved.has(t.id)) return true;
    return t.status === 'complete';
  });
  if(allComplete === __allTasksCompleteReported) return;
  __allTasksCompleteReported = allComplete;
  try{ parent.postMessage({type:'kai-tasks-complete', allComplete}, '*'); }catch(_){}
}
// Revert every task's snapshot-tracked fields — the "Cancel Change
// Order" nuclear option. Called from the shell's Cancel button.
function cancelAllChangeOrders(){
  const ids = TASKS.filter(t => taskHasSnapshotChanges(t)).map(t => t.id);
  if(!ids.length) return;
  ids.forEach(id => {
    const o = __TASK_ORIGINALS[id];
    const t = TASKS.find(x => x.id === id);
    if(!o || !t) return;
    ['desc','product','pcost','qty','rate','gc','name','opt','cost','status'].forEach(f => {
      if(o[f] !== undefined) t[f] = o[f];
    });
  });
  _reportCoEditMode();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(`Change order cancelled · ${ids.length} task${ids.length===1?'':'s'} reverted`);
}
// Listen for shell → iframe Cancel-Change-Order request. Shell posts this
// when the user clicks the "Cancel change order" button in the top bar.
window.addEventListener('message', e => {
  if(!e || !e.data || typeof e.data !== 'object') return;
  if(e.data.type === 'kai-cancel-change-order') cancelAllChangeOrders();
});
// Revert every snapshot-tracked field on a task back to its captured
// original. Used by the "Undo changes" button on the task-detail card in
// the Task tab. Also recomputes t.cost (which the commit path had been
// live-updating from the delta) so it lines up with the reverted originals.
function undoTaskChanges(id){
  const o = __TASK_ORIGINALS[id];
  const t = TASKS.find(x => x.id === id);
  if(!o || !t) return;
  ['desc','product','pcost','qty','rate','gc','name','opt','cost','status'].forEach(f => {
    if(o[f] !== undefined) t[f] = o[f];
  });
  if(typeof _reportCoEditMode === 'function') _reportCoEditMode();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(`${t.name}: changes reverted`);
}
function toggleScopeEdit(){
  // When the scope has already been approved (Construction stage), the user
  // must confirm via a modal — editing forks a draft copy instead of mutating
  // the live version. In every other stage (draft / review), Edit toggles freely.
  if(!scopeEditMode && IS_CHANGE_ORDER){
    openEditConfirm();
    return;
  }
  enterEditMode(!scopeEditMode);
  if(typeof toast === 'function') toast(scopeEditMode ? 'Scope edit mode on' : 'Edit cancelled');
}
// Actually flip the edit-mode state + button label. Split out so the confirm
// modal can call it without re-running the gating logic in toggleScopeEdit.
function enterEditMode(on){
  scopeEditMode = !!on;
  document.body.classList.toggle('scope-edit-mode', scopeEditMode);
  const btn = document.getElementById('sbEditToggle');
  if(btn){
    btn.setAttribute('aria-pressed', String(scopeEditMode));
    const label = btn.querySelector('span');
    if(label) label.textContent = scopeEditMode ? 'Editing' : 'Edit';
  }
  // Track-changes snapshot: only for scopes that have ALREADY been approved
  // (i.e., not in draft). Snapshotting on edit-mode entry lets the UI show
  // "was $4,820" style indicators next to changed fields. Reset on exit.
  if(scopeEditMode && !IS_DRAFT_STAGE){
    __TASK_ORIGINALS = {};
    TASKS.forEach(t => {
      __TASK_ORIGINALS[t.id] = {
        name:t.name, opt:t.opt, desc:t.desc, product:t.product,
        pcost:t.pcost, qty:t.qty, rate:t.rate, cost:t.cost,
        lines:(typeof _coSnapLines === 'function') ? _coSnapLines(t) : [],
        gc:t.gc, status:t.status,
      };
    });
  } else if(!scopeEditMode){
    __TASK_ORIGINALS = {};
  }
  // Refresh our sidebar state bar (mode label + copy + button depend on this).
  if(typeof renderStateBar === 'function') renderStateBar();
  // Re-render the sidebar so every expanded task detail switches between
  // its view-mode and edit-mode HTML (detailView reads scopeEditMode when
  // it builds the field markup — without a re-render, the currently-open
  // task keeps its stale view-mode UI even after the toggle flips).
  if(typeof renderSidebar === 'function') renderSidebar();
  // Also let the shell know — it still uses this for lock-modal context.
  try{ parent.postMessage({type:'kai-edit-mode', on:scopeEditMode}, '*'); }catch(_){}
}
// Snapshot of task values captured when scope-edit-mode is entered on an
// already-approved scope. Populated in enterEditMode(true), cleared on exit.
let __TASK_ORIGINALS = {};
function origVal(id, field){
  return __TASK_ORIGINALS[id] ? __TASK_ORIGINALS[id][field] : null;
}
function hasChanged(id, field, current){
  if(!__TASK_ORIGINALS[id]) return false;
  return String(__TASK_ORIGINALS[id][field] ?? '') !== String(current ?? '');
}
// "was $X" indicator rendered next to a changed field. Returns empty string
// when tracking is off (draft mode) or the field hasn't been touched.
function wasIndicator(id, field, current){
  if(!__TASK_ORIGINALS[id]) return '';
  if(!hasChanged(id, field, current)) return '';
  const was = __TASK_ORIGINALS[id][field];
  if(was == null || was === '') return `<span class="td-was td-was-new">Was empty</span>`;
  return `<span class="td-was">Was <span class="td-was-v">${esc(was)}</span></span>`;
}
function openEditConfirm(){
  document.getElementById('seModalScrim')?.classList.add('open');
  document.getElementById('seModal')?.classList.add('open');
}
function closeEditConfirm(){
  document.getElementById('seModalScrim')?.classList.remove('open');
  document.getElementById('seModal')?.classList.remove('open');
}
function confirmEditFromApproved(){
  closeEditConfirm();
  enterEditMode(true);
  if(typeof toast === 'function') toast('Draft copy created · edit and submit when ready');
}
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && document.getElementById('seModal')?.classList.contains('open')){
    closeEditConfirm();
  }
});
// The shell's state bar owns the Submit-for-review CTA now. When the user
// clicks it there, this listener fires the same handler the iframe's own
// approveBtn used to run so the resulting behavior is identical.
window.addEventListener('message', e => {
  if(!e.data || typeof e.data !== 'object') return;
  if(e.data.type === 'kai-submit-scope'){
    if(typeof approveAll === 'function') approveAll();
  }
  // Approved-scope "Duplicate & edit" from the shell's state bar. The bar
  // copy explains the fork, so we skip the confirm modal and enter edit mode
  // directly. Same downstream behavior as clicking Create draft & edit in the
  // (now-bypassed) modal — enterEditMode(true) also posts kai-edit-mode back
  // to the shell so the bar swaps to the Editing state automatically.
  if(e.data.type === 'kai-duplicate-edit'){
    if(typeof confirmEditFromApproved === 'function') confirmEditFromApproved();
  }
  // Shell-triggered version switch (Return to current button, outdated-lock
  // modal). Route through switchVersion so all the local state updates + the
  // 'kai-version-changed' postMessage back to the shell all still fire.
  if(e.data.type === 'kai-set-version'){
    if(typeof switchVersion === 'function' && e.data.versionId){
      switchVersion(e.data.versionId);
    }
  }
  /* kai-set-group-by / kai-toggle-filters / kai-close-filters retired —
     those controls live inline in the iframe's work-hdr now. */
});
function submitScopeChanges(){
  scopeEditMode = false;
  document.body.classList.remove('scope-edit-mode');
  const btn = document.getElementById('sbEditToggle');
  if(btn){
    btn.setAttribute('aria-pressed','false');
    const label = btn.querySelector('span');
    if(label) label.textContent = 'Edit';
  }
  if(typeof toast === 'function') toast('Scope changes submitted for review');
}
function attDots(t){
  const keys=taskKeys(t);
  if(!keys.length) return '';
  return `<div class="task-att">`+keys.map(a=>{const i=tagInfo(a);return `<span class="att-dot ${i.cls}" title="${i.label}"></span>`;}).join('')+`</div>`;
}
/* Return the display-appropriate status for a task, based on the current
   project mode. Language table:
     draft   → "Missing details" (only when task lacks contractor/product)
     review  → "Approved" if approved.has(id), else "Edit Requested"
     work    → the underlying task.status label
     closeout→ "Approved" if task.status==='complete', else "Edit Requested"
*/
function taskStatusFor(t){
  // Edit requested overrides everything — if a user has explicitly asked
  // for admin review of this task, that state trumps any mode-driven pill.
  if(t.editRequested) return STATUS.edit_req;
  if(PROJ_MODE === 'draft'){
    const missing = !t.gc || !t.product || /not selected/i.test(t.product);
    return missing ? STATUS.missing : null;
  }
  if(PROJ_MODE === 'review'){
    // Draw variety from the task's underlying status so the sidebar mixes
    // Approved / Edit Requested / no pill instead of showing the same label on
    // every row: 'complete' or 'in_review' → Approved, 'pending' → Edit
    // Requested, everything else (in_progress, not_started) → no pill (still
    // being looked at by the reviewer).
    if(approved.has(t.id) || t.status === 'complete' || t.status === 'in_review') return STATUS.approved;
    if(t.status === 'pending') return STATUS.edit_req;
    return null;
  }
  // Work and Closeout modes: keep the underlying task status but map
  // 'in_review' → 'needs_rework' and 'pending' → 'not_started' so the
  // vocab matches the language table. Chip always renders — the sidebar
  // uses color as its progress signal.
  if(PROJ_MODE === 'work' || PROJ_MODE === 'closeout'){
    if(t.status === 'in_review') return STATUS.needs_rework;
    if(t.status === 'pending') return STATUS.not_started;
  }
  return STATUS[t.status] || STATUS.not_started;
}
function taskStatus(t){
  // The sidebar reads the same ladder as the task rows and the task
  // header: Pending until reviewed, Reviewed until approved, then the
  // work status once the scope is in construction. taskStatusFor is a
  // different question — it answered "what is this task missing", which
  // is where the Missing details chip came from.
  const s = (typeof _pgdRowStatusMeta === 'function')
    ? _pgdRowStatusMeta(t)
    : taskStatusFor(t);
  if(!s) return '';
  // SHOP-EDIT VARIANT: the sidebar is completely view-only. Every mode
  // renders the status as a static chip — no dropdown, no click handler.
  // In work / closeout mode we normalise the label to the work-mode
  // vocabulary (Not started / In progress / Rework / Completed) so
  // the pill still reads with the right label based on the underlying task
  // state (previously the dropdown handled this remap live).
  /* The remap that used to sit here was a second copy of the ladder above,
     and the two had drifted — _pgdRowStatusMeta reads closeout as a review
     and returns Pending, while this said Complete, so the rail and the group
     table disagreed about the same task. One resolver, used by both. */
  /* Work and closeout are the stages where status is a thing somebody sets
     rather than a thing the scope derives, so in those the pill is the
     control: open it on the rail and move the task without leaving the list.
     Everywhere else it stays a read-out, because "Missing details" is not a
     state anyone can choose. */
  if(PROJ_MODE === 'work' || PROJ_MODE === 'closeout'){
    return tsPillHtml(t, s);
  }
  // Draft / review modes render the pill straight from taskStatusFor()'s
  // output (Missing details, Approved, Edit Requested, or nothing).
  return `<span class="task-status ${s.cls}">${s.label}</span>`;
}
// Update a task's status from the sidebar dropdown. Clears the derived
// overrides that used to lock the pill (edit-requested flag, missing flag),
// so the user's chosen status becomes the truth and the pill re-renders in
// that state immediately.

/* ── Status, set from the rail ───────────────────────────────────────
   Updating a task used to mean opening it, changing it and coming back —
   three moves to say one thing. The pill carries its own menu instead, so
   a pass down the list is a pass down the list. */
let TS_OPEN = null;               // task id whose status menu is open
/* The menu hangs outside the rail, which scrolls, so it is positioned in
   viewport space. The rect is taken from the pill at click time rather than
   after the re-render: renderAll replaces the element, and measuring the
   replacement means guessing when it has landed. */
function tsToggle(e, id){
  if(e){ e.stopPropagation(); e.preventDefault(); }
  const open = TS_OPEN !== id;
  TS_OPEN = open ? id : null;
  if(typeof renderAll === 'function') renderAll();
}
/* Below the pill, or above it when there isn't room — a status menu that
   opens off the bottom of a long rail is a menu you can't use. */
function _tsPlace(){
  const wrap = document.querySelector('.ts-wrap.is-open');
  const menu = wrap && wrap.querySelector('.ts-menu');
  if(!menu) return;
  const r = wrap.getBoundingClientRect();
  if(!r.width && !r.height) return;
  const h = menu.offsetHeight || 184;
  const below = window.innerHeight - r.bottom;
  menu.style.top = Math.round(below > h + 10 ? r.bottom + 4 : Math.max(8, r.top - h - 4)) + 'px';
  menu.style.left = Math.round(Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8))) + 'px';
}
function tsClose(){
  if(TS_OPEN === null) return;
  TS_OPEN = null;
  if(typeof renderAll === 'function') renderAll();
}
function tsPick(e, id, key){
  if(e){ e.stopPropagation(); e.preventDefault(); }
  TS_OPEN = null;
  setTaskStatus(id, key);
}
/* One diamond, filled by how far the work has got: none, half, all. The
   half is the triangle left of the diamond's vertical axis, which is how
   the design system's sheet draws In progress. */
const _TS_DIAMOND = 'M5 .7 9.3 5 5 9.3.7 5Z';
function _tsDot(cls){
  const k = String(cls || '');
  const half = /s-inprogress/.test(k);
  const full = /s-complete/.test(k);
  return `<svg class="ts-dot ${k}" viewBox="0 0 10 10" aria-hidden="true">`
    + (full ? `<path class="fill" d="${_TS_DIAMOND}"/>` : '')
    + (half ? `<path class="fill" d="M5 .7 5 9.3.7 5Z"/>` : '')
    + `<path class="out" d="${_TS_DIAMOND}"/></svg>`;
}
function tsOptions(){
  const list = (typeof statusFilterOptions === 'function') ? statusFilterOptions() : [];
  return list.length ? list : (typeof CONSTRUCTION_STATES !== 'undefined' ? CONSTRUCTION_STATES : []);
}
function tsPillHtml(t, s){
  const opts = tsOptions();
  if(!opts.length) return `<span class="task-status ${s.cls}">${s.label}</span>`;
  const open = TS_OPEN === t.id;
  const menu = !open ? '' : `<div class="mod-pop ts-menu" style="left:-9999px;top:-9999px" onclick="event.stopPropagation()">
    <div class="mod-pop-head">Set status</div>
    ${opts.map(o => `<button type="button" class="mod-pop-opt${o.label === s.label ? ' on' : ''}"
       onclick="tsPick(event,${t.id},'${o.key}')">
       ${_tsDot(o.cls)}<span class="ts-lbl">${esc(o.label)}</span>
       ${o.label === s.label ? '<span class="mk">now</span>' : ''}</button>`).join('')}
  </div>`;
  return `<span class="ts-wrap${open ? ' is-open' : ''}" data-tsid="${t.id}">
    <button type="button" class="task-status is-set ${s.cls}" aria-expanded="${open}"
      onclick="tsToggle(event,${t.id})" title="Change status">${s.label}
      <svg class="ts-car" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1.5 5 5 9 1.5"/></svg>
    </button>${menu}
  </span>`;
}

function setTaskStatus(id, newStatus){
  const t = TASKS.find(x => x.id === id);
  if(!t || !STATUS[newStatus]) return;
  t.status = newStatus;
  // Setting a status directly resolves any pending edit request — the user
  // is taking action rather than waiting on admin.
  if(t.editRequested){ t.editRequested = false; t.editRequestNote = ''; }
  // If they moved past "not started", any missing-details flag has been
  // implicitly addressed (they've decided the task can proceed).
  if(newStatus !== 'not_started' && Array.isArray(t.flags)){
    t.flags = t.flags.filter(f => f !== 'missing');
  }
  // Mirror the change-order-active bit to the shell too — status changes
  // during work/closeout stages count as staged edits.
  if(typeof _reportCoEditMode === 'function') _reportCoEditMode();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(`${t.name} → ${STATUS[newStatus].label}`);
}
function esc(s){ return String(s==null?'':s).replace(/"/g,'&quot;'); }

/* ── expanded detail: VIEW mode ── */
// LEGACY: rendered into the sidebar's expanded .task-detail before the flat row redesign. Unreachable from the ShopEdit variant now — the Editor tab card owns task detail.
function detailView(t){
  const st=STATUS[t.status]||STATUS.not_started;
  const productMuted=/not selected|pending/i.test(t.product||'');
  const thumb=`<div class="td-thumb${t.photos?'':' empty'}"><svg viewBox="0 0 24 24" fill="none"><path d="M22.4286 1.4H1.4286V22.4H22.4286V1.4Z" stroke="currentColor" stroke-miterlimit="10"/><path d="M10.2707 9.4132L8.0602 10.7947L5.8497 9.4132V7.2026L8.0602 5.821L10.2707 7.2026V9.4132Z" stroke="currentColor" stroke-miterlimit="10"/><path d="M15.2444 9.1368L11.9286 14.6632L9.1654 13.5579L6.9549 16.8737H18.0075L15.2444 9.1368Z" stroke="currentColor" stroke-miterlimit="10"/></svg></div>`;
  let att='';
  // Flags row removed : the two flags relevant here (missing / out of stock)
  // are both product-related and surface inline on the Product row below.
  // Modifiers zone now lives in a fixed row just above the Photos/Notes/History
  // links (see below), so it doesn't drift depending on whether any exist yet.
  const flagSet = new Set(t.flags||[]);
  const productBadge = flagSet.has('missing')
    ? `<span class="td-inline-flag missing"><span class="dot"></span>Missing product<button class="resolve" onclick="event.stopPropagation()">Select</button></span>`
    : flagSet.has('oos')
    ? `<span class="td-inline-flag oos"><span class="dot"></span>Out of stock<button class="resolve" onclick="event.stopPropagation()">Resolve</button></span>`
    : '';
  const isApproved=approved.has(t.id);
  // Modifier row : always renders in the same spot (above Photos/Notes/History)
  const modChips = (t.mods||[]).map(a=>{
    const i=tagInfo(a);
    return `<span class="td-mod ${i.modKind==='financial'?'fin':'disp'}">${i.label}
      <button class="td-mod-x" onclick="event.stopPropagation();removeMod(${t.id},'${a}')" title="Remove">×</button></span>`;
  }).join('');
  // SHOP-EDIT VARIANT: sidebar is view-only. Modifiers still surface as
  // read-only chips (with their remove × handlers stripped) so the user can
  // see what's on the task, but adding/removing happens in the Task tab.
  const modChipsRO = (t.mods || []).map(a => {
    const i = tagInfo(a);
    return `<span class="td-mod ${i.modKind==='financial'?'fin':'disp'}">${i.label}</span>`;
  }).join('');
  const modRowHtml = `<div class="td-zone td-mod-row${modChipsRO?'':' is-empty'}">
    <div class="td-zone-head" style="align-items:center">
      <span class="td-label">Modifiers${modChipsRO?'':' <span class="td-inline-none">· None</span>'}</span>
    </div>
    ${modChipsRO?`<div class="td-mods">${modChipsRO}</div>`:''}
  </div>`;
  // Notes pill sits inline next to the Contractor field (right side of the
  // same row). The Photos pill beside it went with the photo drawer — photos
  // are reached from the photo row's "View all" and its gear now.
  const attachPills = `<button class="td-pill" onclick="event.stopPropagation();openDrawer(${t.id},'notes')" title="Notes">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M15.5 23.5H0.5V1.5H22.5V16.5L15.5 23.5Z"/><path d="M15.5 23.5V16.5H22.5"/></svg>
    Notes${t.notes?`<span class="td-pill-n">${t.notes}</span>`:''}
  </button>`;
  // When the whole scope is in edit mode, render every field as a live
  // input so users can click to edit directly. Fields commit on blur via
  // commitTaskField — the top state bar's Cancel/Submit is the batch save.
  const editMode = !!scopeEditMode;
  // Track-changes: only fires when a snapshot exists (approved scope only).
  const isTracking = editMode && !!__TASK_ORIGINALS[t.id];
  const wDesc  = isTracking ? wasIndicator(t.id,'desc',   t.desc)    : '';
  const wProd  = isTracking ? wasIndicator(t.id,'product',t.product) : '';
  const wCost  = isTracking ? wasIndicator(t.id,'pcost',  t.pcost)   : '';
  const wQty   = isTracking ? wasIndicator(t.id,'qty',    t.qty)     : '';
  const wRate  = isTracking ? wasIndicator(t.id,'rate',   t.rate)    : '';
  const wGc    = isTracking ? wasIndicator(t.id,'gc',     t.gc)      : '';
  const descHtml = editMode
    ? `<textarea class="td-edit-field td-edit-desc${hasChanged(t.id,'desc',t.desc)?' is-changed':''}" onclick="event.stopPropagation()" oninput="commitTaskField(${t.id},'desc',this.value);requestRerenderDetail(${t.id})" placeholder="Add a description…">${esc(t.desc||'')}</textarea>${wDesc}`
    : `<p class="td-desc">${t.desc||':'}</p>`;
  // Product isn't a free-text field — even in edit mode, users pick from the
  // Shop tab so pricing/SKU stay consistent. Edit mode swaps in a "Browse"
  // button next to the current product name that opens the Shop for this task.
  const productChangedCls = hasChanged(t.id,'product',t.product) ? ' is-changed' : '';
  const productHtml = editMode
    ? `<div class="td-product-edit${productChangedCls}">
        <span class="td-product-current${productMuted?' muted':''}">${productMuted||!t.product?'No product selected yet':esc(t.product)}</span>
        <button class="td-product-browse" onclick="event.stopPropagation();browseProductForTask(${t.id})" title="${t.product?'Open Shop to change the selected product':'Open Shop to pick a product'}">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 7h4M7 5v4" stroke-linecap="round"/><circle cx="7" cy="7" r="5.5"/></svg>
          ${t.product?'Change':'Browse'}
        </button>
      </div>${wProd}`
    : (productBadge || `<span class="td-value${productMuted?' muted':''}" style="min-height:0">${t.product||':'}</span>`);
  const qtyParts = parseQty(t.qty);
  const costLineHtml = editMode
    ? `<div class="td-costline is-editable">
        <div class="td-cost"><span class="td-label">Product cost</span>
          <input class="td-edit-field td-edit-cost${hasChanged(t.id,'pcost',t.pcost)?' is-changed':''}" value="${esc(t.pcost||'')}" placeholder="$0" onclick="event.stopPropagation()" oninput="commitTaskField(${t.id},'pcost',this.value);requestRerenderDetail(${t.id})">
          ${wCost}</div>
        <div class="td-cost"><span class="td-label">Quantity</span>
          <div class="td-edit-qty-wrap">
            <input class="td-edit-field td-edit-cost td-edit-qty-num${hasChanged(t.id,'qty',t.qty)?' is-changed':''}" type="number" step="any" value="${esc(qtyParts.num)}" placeholder="0" onclick="event.stopPropagation()" oninput="commitTaskQtyNum(${t.id},this.value);requestRerenderDetail(${t.id})">
            ${qtyParts.unit?`<span class="td-edit-qty-unit" title="Unit is locked in edit mode">${qtyParts.unit}</span>`:''}
          </div>
          ${wQty}</div>
        <div class="td-cost"><span class="td-label">Labor rate</span>
          <input class="td-edit-field td-edit-cost${hasChanged(t.id,'rate',t.rate)?' is-changed':''}" value="${esc(t.rate||'')}" placeholder="$0" onclick="event.stopPropagation()" oninput="commitTaskField(${t.id},'rate',this.value);requestRerenderDetail(${t.id})">
          ${wRate}</div>
      </div>`
    : `<div class="td-costline">
        <div class="td-cost"><span class="td-label">Product cost</span><span class="td-cost-v">${t.pcost||':'}</span></div>
        <div class="td-cost"><span class="td-label">Quantity</span><span class="td-cost-v">${t.qty||':'}</span></div>
        <div class="td-cost"><span class="td-label">Labor rate</span><span class="td-cost-v">${t.rate||':'}</span></div>
      </div>`;
  return `<div class="td-inner${editMode?' is-editable':''}">
    <div class="td-section">
      <div class="td-section-head">
        <span class="td-label">Description</span>
        <span class="td-code-inline">${t.code}</span>
      </div>
      ${descHtml}
    </div>

    <div class="td-section">
      <span class="td-label">Product</span>
      <div class="td-product-val">${thumb}<div style="display:flex;flex-direction:column;gap:6px;min-width:0;flex:1">${productHtml}</div></div>
    </div>

    <div class="td-row2 td-row-gc">
      <div class="td-field"><span class="td-label">Contractor</span>
        <div class="td-gc-picker">
          ${editMode
            ? `<select class="td-gc-select${t.gc?'':' un'} is-editable${hasChanged(t.id,'gc',t.gc)?' is-changed':''}" onclick="event.stopPropagation()" onchange="setTaskContractor(${t.id}, this.value);requestRerenderDetail(${t.id})">
                <option value=""${!t.gc?' selected':''}>Unassigned</option>
                ${CONTRACTORS.map(c=>`<option${c===t.gc?' selected':''}>${c}</option>`).join('')}
              </select>${wGc}`
            : `<span class="td-value${t.gc?'':' muted'}" style="min-height:0">${t.gc || 'Unassigned'}</span>`
          }
        </div>
      </div>
      <div class="td-attach-cell">${attachPills}</div>
    </div>

    ${costLineHtml}

    ${att}

    ${modRowHtml}

    ${PROJ_MODE === 'work'
      // SHOP-EDIT VARIANT: sidebar is view-only in work mode. No "Update
      // progress" CTA here — progress updates get logged from the Task tab
      // or the Progress tab's composer.
      ? ''
      : PROJ_MODE === 'closeout'
      // Closeout mode — admin is reviewing before sign-off. Approve + Request
      // edit stay in the sidebar because those are the meaningful "sign off"
      // actions during the closeout review — not scope edits.
      ? `<div class="actrow task-actrow">
        <button class="act approve${isApproved?' done':''}" onclick="event.stopPropagation();toggleApprove(${t.id})">
          <svg viewBox="0 0 24 24"><path d="M5 12l4 4 10-11"/></svg>
          ${isApproved ? approveDoneLabel() : approveActionLabel()}
        </button>
        <button class="act edit${t.editRequested?' done':''}" onclick="event.stopPropagation();openEditRequest(${t.id})">
          <svg viewBox="0 0 25 25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2.246 18.707L20.246 0.707L23.746 4.207L5.746 22.207L0.746 23.707L2.246 18.707Z"/><path d="M5.746 22.207L2.246 18.707"/></svg>
          ${t.editRequested?'Edit requested':'Request edit'}
        </button>
      </div>`
      : `<div class="actrow task-actrow">
        <button class="act approve${isApproved?' done':''}" onclick="event.stopPropagation();toggleApprove(${t.id})">
          <svg viewBox="0 0 24 24"><path d="M5 12l4 4 10-11"/></svg>
          ${isApproved ? approveDoneLabel() : approveActionLabel()}
        </button>
        <button class="act edit${t.editRequested?' done':''}" onclick="event.stopPropagation();openEditRequest(${t.id})">
          <svg viewBox="0 0 25 25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2.246 18.707L20.246 0.707L23.746 4.207L5.746 22.207L0.746 23.707L2.246 18.707Z"/><path d="M5.746 22.207L2.246 18.707"/></svg>
          ${t.editRequested?'Edit requested':'Request edit'}
        </button>
      </div>`
    }
    ${editRequestFor===t.id?`<div class="ereq-popover ereq-popover-compact" onclick="event.stopPropagation()">
      <textarea class="ereq-input" id="ereqText_${t.id}" placeholder="Add a note (optional)" rows="1" oninput="ereqDraft=this.value;ereqAutoGrow(this)" autofocus></textarea>
      <div class="ereq-actions">
        <button class="ereq-btn ereq-btn-ghost" onclick="closeEditRequest()">Cancel</button>
        <button class="ereq-btn ereq-btn-primary" onclick="sendEditRequest(${t.id})">Send request</button>
      </div>
    </div>`:''}
    ${t.editRequested && t.editRequestNote ? `<div class="ereq-existing">
      <span class="ereq-existing-lbl">Your request</span>
      <span class="ereq-existing-body">${esc(t.editRequestNote)}</span>
    </div>` : ''}
  </div>`;
}

/* ── expanded detail: EDIT mode ── */
function detailEdit(t){
  const d=editDraft;
  const optOpts=[...new Set([...OPTIONS, t.opt])].filter(Boolean)
    .map(o=>`<option ${o===d.opt?'selected':''}>${o}</option>`).join('');
  const gcOpts=`<option value="" ${!d.gc?'selected':''}>Unassigned</option>`+
    CONTRACTORS.map(c=>`<option ${c===d.gc?'selected':''}>${c}</option>`).join('');
  return `<div class="td-inner">
    <div class="td-head td-head-compact">
      <select class="td-select td-status-select" onchange="editField('status',this.value)">${
        Object.keys(STATUS).map(k=>`<option value="${k}" ${k===d.status?'selected':''}>${STATUS[k].label}</option>`).join('')
      }</select>
      <div class="td-actions">
        <button class="td-btn ghost" onclick="event.stopPropagation();cancelEdit(${t.id})">Cancel</button>
        <button class="td-btn primary" onclick="event.stopPropagation();saveEdit(${t.id})">Save</button>
      </div>
    </div>

    <div class="td-row2">
      <div class="td-field"><span class="td-label">Task name</span>
        <input class="td-input" value="${esc(d.name)}" oninput="editField('name',this.value)"></div>
      <div class="td-field"><span class="td-label">Option</span>
        <select class="td-select" onchange="editField('opt',this.value)">${optOpts}</select></div>
    </div>

    <div class="td-section">
      <div class="td-section-head">
        <span class="td-label">Description</span>
        <span class="td-code-inline">${t.code}</span>
      </div>
      <textarea class="td-input td-textarea" oninput="editField('desc',this.value)">${esc(d.desc)}</textarea>
    </div>

    <div class="td-section">
      <span class="td-label">Product</span>
      <input class="td-input" value="${esc(d.product)}" oninput="editField('product',this.value)">
    </div>

    <div class="td-row2">
      <div class="td-field"><span class="td-label">Contractor</span>
        <select class="td-select" onchange="editField('gc',this.value)">${gcOpts}</select></div>
    </div>

    <div class="td-costline">
      <div class="td-cost"><span class="td-label">Product cost</span>
        <input class="td-input" value="${esc(d.pcost)}" oninput="editField('pcost',this.value)"></div>
      <div class="td-cost"><span class="td-label">Quantity</span>
        <input class="td-input" value="${esc(d.qty)}" oninput="editField('qty',this.value)"></div>
      <div class="td-cost"><span class="td-label">Labor rate</span>
        <input class="td-input" value="${esc(d.rate)}" oninput="editField('rate',this.value)"></div>
    </div>

    <div class="td-section">
      <span class="td-label">Modifiers</span>
      <div class="td-mod-manage">${
        PROJECT_MODS.map(m=>{
          const on=(d.mods||[]).includes(m.id);
          return `<button class="td-mod-toggle${on?' on':''}" onclick="event.stopPropagation();toggleDraftMod('${m.id}')">
            <span class="tk">${on?'✓':'+'}</span>${m.label}<span class="mk">${m.kind==='financial'?'$':''}</span></button>`;
        }).join('')
      }</div>
    </div>
  </div>`;
}

function taskRow(t){
  const isApproved=approved.has(t.id);
  const needs = (typeof needsProduct==='function') && needsProduct(t);
  // "Change order" indicator on a task row lights up when either the legacy
  // co-mode staged-change path OR the SHOP-EDIT variant's snapshot diff has
  // any pending changes on this task.
  // Either side of the handoff: the row is red while a change is in
  // flight, and the pill only appears once it's been submitted.
  const hasCo = (typeof taskHasAnyChangeOrder === 'function') && taskHasAnyChangeOrder(t);
  // A $0 task hasn't been scoped yet (no option/product carries a real
  // cost) — read as "Missing details" instead of a literal $0, and dim the
  // whole row so it reads as not-yet-actionable.
  const isMissing = dollars(t.cost) === 0;
  // Modifier chips (abbreviated, mono) inline next to the contractor on the
  // flat row. Uses tagInfo(a).label so labels stay in sync with the mod defs.
  // Modifiers are set on products now, so this gathers them from the task's
  // picked products as well as t.mods. Same chip it always rendered — the
  // only change is where the list comes from.
  const _rowMods = (typeof taskProductMods === 'function')
    ? [...new Set([...(t.mods || []), ...taskProductMods(t)])]
    : (t.mods || []);
  /* One chip and a count, not a chip per modifier. "Resident Responsible"
     is wide enough that two of them wrapped the row onto a second line, and
     a rail row is a scanning surface — the first one plus "+1" says there
     is more without costing the height. Same shape the table rows use. */
  const _modExtra = Math.max(0, _rowMods.length - 1);
  const modChipsHtml = _rowMods.slice(0, 1).map(a => {
    const i = tagInfo(a);
    return `<span class="task-mod" title="${esc(_rowMods.map(x => tagInfo(x).label).join(', '))}">${esc(i.label)}</span>`;
  }).join('') + (_modExtra ? `<span class="task-modmore" title="${esc(_rowMods.slice(1).map(x => tagInfo(x).label).join(', '))}">+${_modExtra}</span>` : '');
  // The contractor is no longer shown here — the task card and the group
  // table's Contractor column both still carry it.
  const amtHtml = (isMissing || t._v2gBuild)
    ? `<span class="task-amt">$--</span>`
    /* No change-order delta here. The navigator's job is to say where
       things are and let you move between them; what a change order
       proposes is read in the change order document, which shows the
       before, the after and the reason beside each other. A chip in the
       rail could only ever carry the number without any of that. */
    : `<span class="task-amt">${esc(_moneyStr(t.cost))}</span>`;
  return `<div class="task${selId===t.id?' sel':''}${isApproved?' approved':''}${needs?' needs-product':''}${isMissing?' is-missing':''}" data-tid="${t.id}">
    <div class="task-row" onclick="selectTask(${t.id})"
      ondragover="v2gOver(event,this,'task',${t.id})" ondragleave="v2gOut(this)" ondrop="v2gDrop(event,'task',${t.id})">
      <div class="task-mid">
        <div class="task-mid-top">
          ${typeof flagMarkHtml === 'function' ? flagMarkHtml(t, 'task-flag') : ''}${typeof mediaMarkHtml === 'function' ? mediaMarkHtml(t, 'task-media-mark') : ''}<span class="task-name">${t.name}</span>
        </div>
        <!-- A mark, not a sentence: the ticker says what Kai is doing, and
             what the row has to answer is only whether it is done yet. The
             row being filled in blinks; the ones still waiting show a
             quiet dot. -->
        <div class="task-mid-status">${(t._v2gBuild === 'now')
            ? '<span class="task-build is-now" title="Kai is filling this in"><svg class="grp-vico" viewBox="0 0 16 12" aria-hidden="true"><rect x="0.5" y="0.5" width="10" height="11" rx="1.5"/><path d="M11 4.2l4.2-2.4v8.4L11 7.8z"/></svg></span>'
            : (t._v2gBuild === 'queued')
              ? '<span class="task-build is-queued" title="Waiting for Kai"><i></i></span>'
              : taskStatus(t)}${(typeof v2gTagHtml === 'function') ? v2gTagHtml(t) : ''}${modChipsHtml}</div>
        ${/* The CHANGE ORDER / REMOVAL pill lives on the document, not
              in the navigator. */ ''}
      </div>
      <div class="task-right">
        ${taskDecisionHtml(t)}
        <span class="task-amt-line">${amtHtml}</span>
      </div>
      ${sbTaskMenuHtml(t)}
    </div>
  </div>`;
}
/* The dashed row at the foot of the rail, and the field it becomes. Same
   language as "New task" inside a group, so the two add-affordances read
   as one system — one makes a place, the other makes work in it. */
function _sbNewGroupHtml(){
  if(typeof SB_ROWMENUS === 'undefined' || !SB_ROWMENUS) return '';
  if(typeof sbCanEditGroups === 'function' && !sbCanEditGroups()) return '';
  if(typeof SB_NEWGRP !== 'undefined' && SB_NEWGRP){
    return `<div class="sb-new-group is-editing" onclick="event.stopPropagation()">
      <input type="text" id="sbNewGrpIn" placeholder="Group name" aria-label="New group name"
        onkeydown="sbNewGroupKey(event)" onblur="sbNewGroupSave(this.value)">
    </div>`;
  }
  return `<button type="button" class="sb-new-group" onclick="event.stopPropagation();sbNewGroupStart()"
      title="Add a group to the scope">
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round"><path d="M7 3v8M3 7h8"/></svg>
    <span>New group</span>
  </button>`;
}
function renderSidebar(){
  // The white Scope bar is the scope-level nav target. Availability is
  // a body class (so CSS can drop the affordance entirely at the Edit
  // stage) and selection mirrors the group rows' is-selgrp treatment.
  const _sbHdr = document.getElementById('sbHdr');
  if(_sbHdr){
    document.body.classList.toggle('scope-nav', SCOPE_VIEW_ENABLED);
    _sbHdr.classList.toggle('is-selscope', SCOPE_VIEW_ENABLED && scopeView && !selId && !selGroupKey);
    _sbHdr.setAttribute('tabindex', SCOPE_VIEW_ENABLED ? '0' : '-1');
  }
  const tasks=visibleTasks();
  const scroll=document.getElementById('sbScroll');
  const groups=groupTasks(tasks);
  const ruCount=tasks.length;
  const ruCost=tasks.reduce((s,t)=>s+dollars(t.cost),0);
  // If the shell has pushed a version-specific scope total (via postMessage), show
  // that number instead of the summed task total — so versions read consistently
  // between the version dropdown and the sidebar rollup.
  const totalDisplay = (typeof __KAI_SCOPE_TOTAL_OVERRIDE !== 'undefined' && __KAI_SCOPE_TOTAL_OVERRIDE) ? __KAI_SCOPE_TOTAL_OVERRIDE : money(ruCost);
  const scopeDeltaChip = '';
  /* The project ID sits here, not the task count. The count is derivable by
     looking at the list directly beneath it; the ID is the thing people
     quote to each other and can't get anywhere else on this screen. */
  const _hc = document.getElementById('sbHdrCount');
  if(_hc) _hc.textContent = PROJECT.id;
  document.getElementById('sbRollup').innerHTML=
    `<span class="total${(typeof dollars === 'function' && dollars(totalDisplay)) ? '' : ' is-zero'}">${totalDisplay}</span>${scopeDeltaChip}`;
  if(!groups.length){
    // Distinguish "the whole scope is empty" (Step 1 · Empty draft — offer
    // an add-your-first-group CTA) from "you filtered everything out"
    // (offer a clear-filters CTA instead).
    if(TASKS.length === 0){
      /* Every group can be deleted now, so this state is reachable with
         nothing left on the board. It has to carry the way back in. */
      const _back = (typeof SB_ROWMENUS !== 'undefined' && SB_ROWMENUS)
        ? 'Add a group to get started, then add tasks to it.'
        : 'Open the gear above to add a group, then add tasks to it.';
      scroll.innerHTML = `<div class="ph" style="height:auto;padding:40px 20px 8px;text-align:center">
        <div class="ph-title" style="font-size:15px;margin-bottom:6px">Empty scope</div>
        <div class="ph-desc">${_back}</div>
      </div>` + _sbNewGroupHtml();
    } else {
      scroll.innerHTML=`<div class="ph" style="height:200px"><div class="ph-title" style="font-size:15px">No tasks match</div><div class="ph-desc">Clear the filter to see the full scope.</div></div>`;
    }
    return;
  }
  if(collapsedGrps===null) collapsedGrps=new Set(groups.slice(1).map(g=>g.key));
  scroll.innerHTML=groups.map(g=>{
    const cost=g.items.reduce((s,t)=>s+dollars(t.cost),0);
    const isCollapsed=collapsedGrps.has(g.key);
    const allApproved=g.items.every(t=>approved.has(t.id));
    // In draft mode we surface an "Add task" affordance INSIDE each group
    // (see draftAddTaskRow below) rather than a "+" button in the header —
    // the block-level dashed row matches the "+ New group" pattern at the
    // bottom of the sidebar so the two add-affordances read as one system.
    // Every stage but the last can take a new task: drafting, reviewing,
    // and during the work itself, where it lands as a change order. Only
    // closeout-approved is closed to it — that scope is signed off.
    const _canAddTask = PROJ_MODE !== 'closeout-approved';
    const _aiSq = (typeof vsAiSqHtml === 'function') ? vsAiSqHtml(g.key) : '';
    const draftAddTaskRow = _canAddTask ? `<div class="grp-new-row${_aiSq ? ' has-ai' : ''}"><button class="grp-new-task" onclick="event.stopPropagation();addTaskToGroup('${g.key}')" title="Add a task to ${g.name}"
      ondragover="v2gOver(event,this,'new','${g.key}')" ondragleave="v2gOut(this)" ondrop="v2gDrop(event,'new','${g.key}')">
      <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 3v8M3 7h8"/></svg>
      <span>New task</span>
    </button>${_aiSq}</div>` : '';
    // SHOP-EDIT VARIANT: sidebar is view-only. No "+ Update" affordance on
    // group headers — updates get posted from the Task / Progress tabs.
    const progressAdd = '';
    return `<div class="grp${g.pinned?' pinned':''}${isCollapsed?' collapsed':''}${approvedGroupsExplicit.has(g.key)?' allapproved':''}${selGroupKey===g.key?' is-selgrp':''}${g.items.length?'':' is-empty'}" data-grp="${g.key}">
      <div class="grp-hdr fgrp-bar" data-fgrp="${esc(String(g.key))}" onclick="kaiFocusGroup(this.dataset.fgrp)"
        ondragover="v2gOver(event,this,'group','${g.key}')" ondragleave="v2gOut(this)" ondrop="v2gDrop(event,'group','${g.key}')">
        <button class="grp-caret-btn" onclick="event.stopPropagation();toggleGrp(this)" aria-label="Toggle group" title="Expand / collapse">
          <svg class="grp-caret" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5l3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <span class="grp-name fgrp-link" onclick="event.stopPropagation();(typeof grpHdrClick==='function'?grpHdrClick:selectGroup)(this.closest('[data-fgrp]').dataset.fgrp)" title="Open only ${esc(String(g.name))}">${groupDisplayName(g.key, g.name)}</span>
        ${(()=>{
          /* Kai runs in the background, so the rail has to say which group
             is busy — otherwise leaving a group to work in another one
             looks like the run was abandoned. */
          if(typeof v2gFor !== 'function') return '';
          const _v = v2gFor(g.name);
          if(!_v) return '';
          /* No separate Analyzing marker. The counts already say Building
             with its blinking glyph, and two indicators on one row for
             one run read as two things happening. */
          return '';
        })()}
        ${(()=>{
          // Plain task-count caption next to the group name. No more
          // "N / M tasks approved" — just the total, so the row reads
          // uniformly across every project stage.
          // A zero count is omitted, the same way photos and videos are. On
          // Step 1 that leaves the row with just its name, which is the
          // honest read of a group nothing has happened to yet — printing
          // "0 tasks" there only invites "0 photos" and "0 videos" beside it.
          return (typeof grpCountsHtml === 'function') ? grpCountsHtml(g) : '';
        })()}

        ${/* The row says a new video is in: video icon and a yellow New tag. The AI square lives only beside New task. */ (typeof grpNewTagHtml === 'function') ? grpNewTagHtml(g.key, _aiSq) : ''}
        <span class="grp-right">
          <span class="grp-total${(typeof dollars === 'function' ? dollars(money(cost)) : cost) ? '' : ' is-zero'}">${money(cost)}</span>
          ${groupDecisionHtml(g)}
        </span>
        ${sbGroupMenuHtml(g)}
        ${progressAdd}
      </div>
      <div class="grp-body">
        ${addingTaskFor === g.key ? `<div class="ntp" onclick="event.stopPropagation()">
          <div class="ntp-search">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="1.4"/><path d="M11 11l3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
            <input type="text" id="ntpSearchInput" placeholder="Search tasks to add…" value="${esc(addTaskSearch)}" oninput="setAddTaskSearch(this.value)">
            <button class="ntp-close" onclick="event.stopPropagation();closeTaskPicker()" aria-label="Close">
              <svg viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
            </button>
          </div>
          <div class="ntp-list" id="ntpList">${_ntpListRowsHtml()}</div>
        </div>` : draftAddTaskRow}
        ${g.items.map(taskRow).join('')}
      </div>
    </div>`;
  }).join('') + _sbNewGroupHtml();
}
// Placeholder handlers for the draft-mode add affordances. They toast for now
// and can be wired to real task/group creation UIs when we build that flow out.
/* ── New Task picker ─────────────────────────────────────────────────
   Panel that opens INSIDE a group body when the user clicks "+ New task".
   Replaces the group's task list with a search input + a scrollable list of
   template tasks tagged by trade category. Picking a template appends a new
   task to the group and closes the picker. Only one picker can be open at a
   time (tracked via `addingTaskFor`). */
let addingTaskFor = null;    // group key of the currently-open picker
let addTaskSearch = '';      // live search query
// Curated catalog of common construction/renovation task templates. Categories
// mirror trades so the right-column tag reads as a scope label at a glance.
const NEW_TASK_TEMPLATES = [
  {name:'Kitchen and Dining Lighting',   cat:'Lighting'},
  {name:'Recessed Can Lighting',         cat:'Lighting'},
  {name:'Pendant Fixture',               cat:'Lighting'},
  {name:'Smoke and CO Detectors',        cat:'Safety'},
  {name:'GFCI Outlets',                  cat:'Electrical'},
  {name:'Switches and Outlets',          cat:'Electrical'},
  {name:'Electrical Panel Upgrade',      cat:'Electrical'},
  {name:'Ceiling Fan Installation',      cat:'Electrical'},
  {name:'Drywall Repair',                cat:'Drywall'},
  {name:'Full Drywall Replacement',      cat:'Drywall'},
  {name:'Wallpaper Removal',             cat:'Painting'},
  {name:'Interior Painting',             cat:'Painting'},
  {name:'Exterior Painting',             cat:'Painting'},
  {name:'Mouldings and Trim',            cat:'Interior Trim'},
  {name:'Baseboards',                    cat:'Interior Trim'},
  {name:'Crown Moulding',                cat:'Interior Trim'},
  {name:'Door Hardware',                 cat:'Hardware'},
  {name:'Cabinet Installation',          cat:'Cabinets'},
  {name:'Cabinet Refinishing',           cat:'Cabinets'},
  {name:'Vanity Installation',           cat:'Cabinets'},
  {name:'Countertop Installation',       cat:'Countertops'},
  {name:'Backsplash Installation',       cat:'Tile'},
  {name:'Tile Flooring',                 cat:'Tile'},
  {name:'Hardwood Flooring',             cat:'Flooring'},
  {name:'LVP Flooring',                  cat:'Flooring'},
  {name:'Carpet Installation',           cat:'Flooring'},
  {name:'Appliance Installation',        cat:'Appliances'},
  {name:'Bathroom Fixtures',             cat:'Plumbing'},
  {name:'Toilet Installation',           cat:'Plumbing'},
  {name:'Shower Installation',           cat:'Plumbing'},
  {name:'Tub Replacement',               cat:'Plumbing'},
  {name:'Water Heater Replacement',      cat:'Plumbing'},
  {name:'HVAC Service',                  cat:'HVAC'},
  {name:'Duct Cleaning',                 cat:'HVAC'},
  {name:'Attic Insulation',              cat:'Insulation'},
  {name:'Window Replacement',            cat:'Windows'},
  {name:'Door Replacement',              cat:'Doors'},
  {name:'Roof Repair',                   cat:'Roofing'},
  {name:'Gutter Cleaning',               cat:'Exterior'},
  {name:'Landscaping',                   cat:'Exterior'},
  {name:'Deck Repair',                   cat:'Exterior'},
];
function addTaskToGroup(key){
  addingTaskFor = key;
  addTaskSearch = '';
  // Make sure the group is expanded so the picker is visible.
  if(collapsedGrps) collapsedGrps.delete(key);
  if(typeof renderSidebar === 'function') renderSidebar();
  // Focus the search input on next paint.
  requestAnimationFrame(() => {
    const inp = document.getElementById('ntpSearchInput');
    if(inp) inp.focus();
  });
}
function closeTaskPicker(){
  addingTaskFor = null;
  addTaskSearch = '';
  if(typeof renderSidebar === 'function') renderSidebar();
}
function setAddTaskSearch(v){
  addTaskSearch = v;
  // Re-render just the list rows (not the whole sidebar) to preserve caret
  // position + focus in the input. The Manual-add row now lives inside
  // _ntpListRowsHtml() at the bottom, so its live "Add \"…\" as a custom
  // task" label is rebuilt automatically with the templates on each keystroke.
  const list = document.getElementById('ntpList');
  if(!list){
    if(typeof renderSidebar === 'function') renderSidebar();
    return;
  }
  list.innerHTML = _ntpListRowsHtml();
}
// Fallback for when no template matches (or the user has a task not in the
// catalog). Uses the current search value as the task name; if empty, drops
// in an "Untitled task" placeholder they can rename in the expanded detail.
function addCustomTask(){
  if(!addingTaskFor) return;
  const q = (addTaskSearch || '').trim();
  const name = q || 'Untitled task';
  pickTaskTemplate(addingTaskFor, name, 'Custom');
}
function _ntpListRowsHtml(){
  const q = (addTaskSearch || '').toLowerCase().trim();
  const items = NEW_TASK_TEMPLATES.filter(t =>
    !q || t.name.toLowerCase().includes(q) || t.cat.toLowerCase().includes(q)
  );
  const rows = items.length
    ? items.map(t => `<button class="ntp-row" onclick="event.stopPropagation();pickTaskTemplate('${addingTaskFor?String(addingTaskFor).replace(/'/g,'&#39;'):''}', ${JSON.stringify(t.name).replace(/"/g,'&quot;')}, ${JSON.stringify(t.cat).replace(/"/g,'&quot;')})">
      <span class="ntp-name">${t.name}</span>
      <span class="ntp-cat">${t.cat.toUpperCase()}</span>
    </button>`).join('')
    : `<div class="ntp-empty">No matching tasks</div>`;
  // Manual-add row now lives at the BOTTOM of the list rather than sticky at
  // the top. It always renders — even when nothing matches the search — so
  // the fallback affordance is always one scroll-down away, and the live label
  // still echoes whatever the user has typed.
  const customLbl = q ? `Add "${q}" as a custom task` : 'Manually add a non-standard task';
  const customBtn = `<button class="ntp-custom" onclick="event.stopPropagation();addCustomTask()">
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M7 3v8M3 7h8"/></svg>
    <span class="ntp-custom-l"><span class="ntp-custom-lbl">${esc(customLbl)}</span><span class="ntp-custom-sub">Use what you've typed, or add a blank task to name later</span></span>
    <span class="ntp-custom-cat">CUSTOM</span>
  </button>`;
  return rows + customBtn;
}
/* A task created after the scope was published has no snapshot to diff
   against, so it's recorded outright. */
function _coMarkAdded(id){
  if(typeof PROJ_MODE === 'undefined') return;
  if(PROJ_MODE === 'work' || PROJ_MODE === 'closeout') __CO_ADDED.add(id);
}
/* ── Custom tasks ────────────────────────────────────────────────────
   A template task's name and description are the template's, not this
   project's — they're edited on the template page, so they're read-only
   here. A custom task has no template behind it, so its name and description
   are the only place that wording exists and have to be editable.

   Marked by _tag on creation rather than inferred from an empty description:
   a template task with no description written yet is still a template task.
   ─────────────────────────────────────────────────────────────────── */
/* ── Custom task line items ──────────────────────────────────────────
   A custom task has no template behind it, so everything on it is typed
   rather than chosen: the option's name, each item's name, its quantity and
   its price. Items carry no product — there's no catalogue entry to point at
   — which is the difference between this and a template option, where the
   product is the thing and the name comes with it.

   Labour is a line of its own, matching how the rest of the scope prices
   work: an item row carries Parts, a labour row carries Labor, and neither
   carries both.
   ─────────────────────────────────────────────────────────────────── */
let __customSeq = 0;

function addCustomOption(taskId){
  const t = TASKS.find(x => x.id === taskId);
  if(!t) return;
  if(!Array.isArray(t.options)) t.options = [];
  t.options.push({
    id: 'copt' + (++__customSeq),
    name: 'Untitled option',
    added: true,
    custom: true,
    products: [],
  });
  if(typeof renderAll === 'function') renderAll();
}

function addCustomLine(taskId, optId, kind){
  const t = TASKS.find(x => x.id === taskId);
  const o = t && (t.options || []).find(x => String(x.id) === String(optId));
  if(!o) return;
  if(!Array.isArray(o.products)) o.products = [];
  const isLabor = kind === 'labor';
  o.products.push({
    id: 'cln' + (++__customSeq),
    product: isLabor ? 'Labor' : 'Untitled item',
    qty: '1',
    parts: isLabor ? '' : '',
    labor: '',
    isLabor,
    custom: true,
  });
  _syncCustomTaskCost(t);
  if(typeof renderAll === 'function') renderAll();
}

function removeCustomLine(taskId, optId, lineId){
  const t = TASKS.find(x => x.id === taskId);
  const o = t && (t.options || []).find(x => String(x.id) === String(optId));
  if(!o) return;
  o.products = (o.products || []).filter(p => String(p.id) !== String(lineId));
  _syncCustomTaskCost(t);
  if(typeof renderAll === 'function') renderAll();
}

/* Inline commits. Same shape as commitTaskField — blur and Enter land here,
   Escape is handled inline so a field never keeps a value that was backed
   out of. */
function commitCustomOption(taskId, optId, el){
  const t = TASKS.find(x => x.id === taskId);
  const o = t && (t.options || []).find(x => String(x.id) === String(optId));
  if(!o || !el) return;
  const v = (el.textContent || '').replace(/\s+/g, ' ').trim();
  o.name = v || o.name || 'Untitled option';
  if(typeof renderAll === 'function') renderAll();
}

/* Writes the computed total back onto the task, so the rail row, the group
   subtotal and the scope total all read the same number as the card. */
function _syncCustomTaskCost(t){
  if(!t || !isCustomTask(t)) return;
  t.cost = (typeof _fmtDollars === 'function') ? _fmtDollars(customTaskTotal(t)) : t.cost;
}

function commitCustomLine(taskId, optId, lineId, field, el){
  const t = TASKS.find(x => x.id === taskId);
  const o = t && (t.options || []).find(x => String(x.id) === String(optId));
  const p = o && (o.products || []).find(x => String(x.id) === String(lineId));
  if(!p || !el) return;
  const v = (el.textContent !== undefined && el.tagName !== 'INPUT')
    ? (el.textContent || '').replace(/\s+/g, ' ').trim()
    : (el.value || '').trim();
  if(field === 'product') p.product = v || p.product || 'Untitled item';
  else p[field] = v;
  _syncCustomTaskCost(t);
  if(typeof renderAll === 'function') renderAll();
}

/* Custom lines are typed, so their money has to be summed rather than read
   from a seeded string. A template task carries t.cost and o.cost from the
   catalogue; a custom one has no such source, so both were reading $0 no
   matter what was entered. */
function customOptionTotal(o){
  return (o && Array.isArray(o.products) ? o.products : [])
    .reduce((n, p) => n + (typeof productLineTotal === 'function' ? productLineTotal(p) : 0), 0);
}
function customTaskTotal(t){
  return (t && Array.isArray(t.options) ? t.options : [])
    .filter(o => o.added !== false)
    .reduce((n, o) => n + customOptionTotal(o), 0);
}

/* ── Task category ───────────────────────────────────────────────────
   The trade a task belongs to, sitting between the room and the task ID:
   KITCHEN · CABINETS · KIT-79B1.

   The vocabulary already existed in NEW_TASK_TEMPLATES, which is where a
   task picked from the catalogue gets its cat. The seeded tasks predate that
   list and carry none, so they're matched by name here rather than having
   cat hand-written onto each seed — one list to maintain instead of two that
   can disagree.
   ─────────────────────────────────────────────────────────────────── */
const TASK_CAT_MATCH = [
  [/cabinet/i,                      'Cabinets'],
  [/countertop/i,                   'Countertops'],
  [/backsplash|tile|shower wall/i,  'Tile'],
  [/appliance/i,                    'Appliances'],
  [/floor/i,                        'Flooring'],
  [/paint|powerwash/i,              'Painting'],
  [/fan|outlet|switch|light/i,      'Electrical'],
  [/vanity|toilet|sink|faucet|plumb/i, 'Plumbing'],
  [/door|closet/i,                  'Doors'],
  [/drywall|baseboard|trim/i,       'Interior Trim'],
  [/window/i,                       'Windows'],
  [/roof/i,                         'Roofing'],
  [/hvac|duct|exhaust/i,            'HVAC'],
];

function taskCategory(t){
  if(!t) return '';
  if(t.cat) return t.cat;
  // A task added from the picker carries the template's own category.
  if(typeof NEW_TASK_TEMPLATES !== 'undefined'){
    const hit = NEW_TASK_TEMPLATES.find(x => x.name.toLowerCase() === String(t.name || '').toLowerCase());
    if(hit) return hit.cat;
  }
  const m = TASK_CAT_MATCH.find(([re]) => re.test(String(t.name || '')));
  return m ? m[1] : '';
}

/* ── Breadcrumbs ─────────────────────────────────────────────────────
   Where you are and how to get back up, above the header card. The rail
   already shows the hierarchy, but it scrolls and it collapses — and on a
   task page the group you came from is only implied by the eyebrow.

   Everything to the left of the current level is a link; the current level
   is plain text, because a crumb that navigates to the page you're already
   on is a dead control.
   ─────────────────────────────────────────────────────────────────── */
function _crumbSep(){
  return `<svg class="pgd-crumb-sep" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5l3.5 3.5-3.5 3.5"/></svg>`;
}



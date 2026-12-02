/* ── The work surface's navigation band ──────────────────────────────
   Where you are, and where you can step next. One band for the whole
   surface rather than one per pane: with a split open, both panes share
   a selection and a trail, so two trails would be the same sentence
   printed twice. Flat tan, full bleed — it is a bar across the top of
   the work, not a card floating on the grid. */
function _navCrumbsHtml(forMode){
  const link = (label, go) =>
    `<button type="button" class="pgd-crumb" onclick="${go}">${esc(label)}</button>`;
  const here = label => `<span class="pgd-crumb is-here" aria-current="page">${esc(label)}</span>`;
  const parts = [];
  const mode = forMode || ((typeof workMode !== 'undefined') ? workMode : 'shop');
  /* Overview and Documents answer questions about the job, not about a
     task — a group or task name in their trail would describe a selection
     they are not showing. They name themselves instead. */
  /* Shop shows nothing of the scope, so a group or task in its trail
     would describe a selection it is not showing — the same reason
     Overview and Documents name themselves. */
  const tabOnly = (mode === 'overview') || (mode === 'store')
    || (mode === 'artifact' && !(typeof selId !== 'undefined' && selId)
        && !(typeof selGroupKey !== 'undefined' && selGroupKey));
  const tab = ((typeof _WORK_MODES_ALL !== 'undefined' ? _WORK_MODES_ALL : [])
    .find(m => m.id === mode) || {}).label || '';
  if(tabOnly){
    parts.push(link('Scope', "setWorkMode('shop')"));
    parts.push(here(tab));
    return `<nav class="pgd-crumbs" aria-label="Breadcrumb">${parts.join(_crumbSep())}</nav>`;
  }
  const sel = (typeof selId !== 'undefined' && selId && typeof TASKS !== 'undefined')
    ? TASKS.find(t => t.id === selId) : null;
  const gKey = sel ? sel.room : ((typeof selGroupKey !== 'undefined') ? selGroupKey : null);
  if(!gKey && !sel){ parts.push(here('Scope')); }
  else {
    parts.push(link('Scope', 'selectScope()'));
    if(gKey){
      const gName = (typeof groupDisplayName === 'function')
        ? groupDisplayName(gKey, gKey) : String(gKey);
      if(sel) parts.push(link(gName, `selectGroup('${esc(String(gKey)).replace(/'/g, "\\'")}')`));
      else parts.push(here(gName));
    }
    if(sel) parts.push(here(sel.name || 'Task'));
  }
  return `<nav class="pgd-crumbs" aria-label="Breadcrumb">${parts.join(_crumbSep())}</nav>`;
}
/* One pencil and one tick for the whole surface. A button whose only job
   is "change this" does not need the word — the word was as wide as the
   section title it sat beside. */
function _icoPencil(){
  return `<svg class="ico" viewBox="0 0 14 14" aria-hidden="true"><path
    d="M9.5 2.5l2 2-7 7H2.5v-2l7-7z"/></svg>`;
}
function _icoCheck(){
  return `<svg class="ico" viewBox="0 0 14 14" aria-hidden="true"><path
    d="M2.5 7.5l3 3 6-7"/></svg>`;
}
/* A document open in the Documents tab hands its own bar to the band
   rather than drawing a second one under it. The renderer calls this
   while it builds its markup and returns nothing into the page; the
   band is painted after the panes, so whatever the last pass set is
   what it shows. */
let _DOC_BAR = null;
/* Only the document the pane is actually showing hands up a bar. The
   same renderers also draw thumbnails and the compose preview, and those
   were setting the band from a document nobody had opened. */
let _DOC_BAR_OK = false;
function _docBarSet(close, name, right){
  if(!_DOC_BAR_OK) return '';
  _DOC_BAR = {close:close || '', name:name || '', right:right || ''};
  return '';
}
function _docMain(fn){
  _DOC_BAR_OK = true;
  try { return fn(); } finally { _DOC_BAR_OK = false; }
}
/* What one pane has to say in the band above it: where it is, and the
   step to the next thing of that kind. Called once per open pane, so a
   split pair gets one trail each rather than sharing whichever pane's
   trail happened to win. */
function _navForPane(mode){
  if(!mode) return '';
  /* An open document owns its half: the trail ends in the document's
     name, and the step back to the index is the Documents crumb rather
     than a Back button saying the same thing beside it. */
  if(mode === 'artifact'){
    /* The recipient view carries nothing of the product on the page, but
       the way back out still belongs in the band rather than floating
       over the sheet. So the band stays and holds one control. */
    if(typeof COPY_PREVIEW !== 'undefined' && COPY_PREVIEW){
      return `<div class="work-nav-l">
        <button type="button" class="pgd-crumb cprev-back" onclick="cpPreviewClose()"
          title="Leave the recipient view"
          >${svgChevL()}Exit preview</button>
      </div><div class="work-nav-step work-nav-doc"></div>`;
    }
    if(typeof _DOC_BAR === 'undefined' || !_DOC_BAR) return '';
    const d = _DOC_BAR;
    return `<div class="work-nav-l">
      <nav class="pgd-crumbs" aria-label="Breadcrumb">
        <button type="button" class="pgd-crumb" onclick="${d.close}">Documents</button>
        ${_crumbSep()}
        <span class="pgd-crumb is-here" aria-current="page">${esc(d.name)}</span>
      </nav>
    </div><div class="work-nav-step work-nav-doc">${d.right}</div>`;
  }
  /* Overview is about the job rather than about a place in the scope, so
     its trail only named the tab the tab bar had just named. */
  if(mode === 'overview') return '';
  /* Prev / Next step through whatever the surface is showing — the next
     task when a task is open, the next group when a group is. Every tab
     that follows the selection gets it: on Media and Floorplan the next
     task is the next set of pictures. Documents is left out, since its
     rows are documents rather than tasks. */
  const FOLLOWS = {shop:1, pano:1, floorplan:1};
  const hasTask = (typeof selId !== 'undefined') && !!selId;
  let step = '';
  if(FOLLOWS[mode] && hasTask && typeof shopNavHasPrev === 'function'){
    step = `<div class="work-nav-step">
      <button class="shop-nav-btn" onclick="shopNav(-1)" ${shopNavHasPrev() ? '' : 'disabled'}
        title="Previous task">${svgChevL()} Previous task</button>
      <button class="shop-nav-btn" onclick="shopNav(1)" ${shopNavHasNext() ? '' : 'disabled'}
        title="Next task">Next task ${svgChevR()}</button>
    </div>`;
  } else if(FOLLOWS[mode] && typeof selGroupKey !== 'undefined' && selGroupKey){
    const gs = (typeof groupTasks === 'function') ? groupTasks(TASKS)
      : (typeof ROOMS !== 'undefined' ? ROOMS.map(r => ({key:r, name:r})) : []);
    const i = gs.findIndex(x => x.key === selGroupKey);
    const pv = (i > 0) ? gs[i - 1] : null, nx = (i >= 0) ? gs[i + 1] : null;
    const q = k => String(k).replace(/'/g, "\\'");
    step = `<div class="work-nav-step">
      <button class="shop-nav-btn" ${pv ? '' : 'disabled'}
        onclick="${pv ? `selectGroup('${esc(q(pv.key))}')` : ''}"
        title="${pv ? esc(pv.name) : 'No previous group'}">${svgChevL()} Previous group</button>
      <button class="shop-nav-btn" ${nx ? '' : 'disabled'}
        onclick="${nx ? `selectGroup('${esc(q(nx.key))}')` : ''}"
        title="${nx ? esc(nx.name) : 'No next group'}">Next group ${svgChevR()}</button>
    </div>`;
  }
  const crumbs = _navCrumbsHtml(mode);
  if(!crumbs && !step) return '';
  return `<div class="work-nav-l">${crumbs}</div>${step}`;
}
function renderWorkNav(){
  const bar = document.getElementById('workNav');
  if(!bar) return;
  const a = (typeof workMode !== 'undefined') ? workMode : 'shop';
  const b = (typeof splitMode !== 'undefined') ? splitMode : null;
  const ha = _navForPane(a);
  const hb = b ? _navForPane(b) : '';
  /* The band goes when neither pane has anything for it, rather than
     standing there as an empty strip of paper. */
  if(!ha && !hb){ bar.innerHTML = ''; return; }
  bar.innerHTML = `<div class="work-nav-pane" data-pane="a">${ha}</div>`
    + `<div class="work-nav-pane" data-pane="b">${hb}</div>`;
}
function pgdCrumbsHtml(level, opts){
  /* Nothing above the scope, so a one-item trail reading "Scope" only
     repeated the title under it. The trail starts once there is somewhere
     to go back to. */
  if(level === 'scope') return '';
  const o = opts || {};
  const parts = [];
  const link = (label, onclick) =>
    `<button type="button" class="pgd-crumb" onclick="${onclick}">${esc(label)}</button>`;
  const here = label => `<span class="pgd-crumb is-here" aria-current="page">${esc(label)}</span>`;

  if(level === 'scope'){
    parts.push(here('Scope'));
  } else if(level === 'group'){
    parts.push(link('Scope', 'selectScope()'));
    parts.push(here(o.groupName || 'Group'));
  } else {
    parts.push(link('Scope', 'selectScope()'));
    /* A task always sits in a group, so the middle crumb is never skipped —
       it's the one piece the rail can hide when a group is collapsed. */
    if(o.groupKey) parts.push(link(o.groupName || 'Group', `selectGroup('${esc(String(o.groupKey).replace(/'/g, "\\'"))}')`));
    parts.push(here(o.taskName || 'Task'));
  }
  return `<nav class="pgd-crumbs" aria-label="Breadcrumb">${parts.join(_crumbSep())}</nav>`;
}

function isCustomTask(t){
  return !!t && t._tag === 'Custom';
}

/* Commits an inline edit. Blur and Enter both land here; Escape restores,
   handled inline so the field never keeps a value the user backed out of. */
function commitTaskField(id, field, el){
  const t = TASKS.find(x => x.id === id);
  if(!t || !el) return;
  const val = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if(field === 'name'){
    // A task with no name can't be found in a list, so an empty one reverts.
    t.name = val || t.name || 'Untitled task';
  } else {
    t[field] = val;
  }
  if(typeof renderAll === 'function') renderAll();
}

/* event.currentTarget, not `this`. Inside a template literal `this` resolves
   against the enclosing scope rather than the element, so the handler was
   handed the wrong object and stored "[object HTMLDivElement]" as the name. */
function _editableAttrs(id, field){
  return `contenteditable="plaintext-only" spellcheck="false" data-ed="${field}"
    onclick="event.stopPropagation()"
    onfocus="event.currentTarget.dataset.was=event.currentTarget.textContent"
    onblur="commitTaskField(${id},'${field}',event.currentTarget)"
    onkeydown="if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}
               else if(event.key==='Escape'){event.currentTarget.textContent=event.currentTarget.dataset.was||'';event.currentTarget.blur();}"`;
}

function pickTaskTemplate(groupKey, name, cat){
  // Derive room + code for the new task. In room-grouping mode the group key
  // IS the room name; in contractor mode we don't have a room, so fall back
  // to the first available room. Task code uses first 3 letters of the room
  // for readability.
  const room = (groupBy === 'room') ? groupKey : (ROOMS[0] || 'General');
  const codePrefix = String(room).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() || 'NEW';
  const rand = Math.random().toString(16).slice(2,6).toUpperCase();
  const code = `${codePrefix}-${rand}`;
  const nextId = TASKS.reduce((max,t) => Math.max(max, t.id), 0) + 1;
  const newTask = {
    id: nextId, code, room, name,
    opt: 'To be scoped',
    gc: (groupBy === 'contractor' ? groupKey : null),
    product: '(not selected)',
    qty: '—', rate: '—', cost: '$0',
    photos: 0, flags: [], mods: [], status: 'not_started',
    desc: '', pcost: '$0', notes: 0, _tag: cat,
    /* No options. A template task arrives with the options the template
       defines; a custom one has none until someone adds it, and an empty
       Options section with an Add is a truer starting point than a
       placeholder option nobody chose. */
    options: (cat === 'Custom') ? [] : undefined,
  };
  /* The trade's default contractor comes with the task. Assignment is
     settled once, at scoping, for the trade — not task by task — so a
     new task in a trade somebody already holds arrives holding it. The
     contractor field on the task is still a field: naming a different
     one there is the override, and the task carries it from then on. */
  if(!newTask.gc && typeof _ovTaskTrade === 'function' && typeof _ovTradeDefaults === 'function'){
    const tr  = _ovTaskTrade(newTask);
    const def = tr ? _ovTradeDefaults()[tr] : '';
    if(tr) newTask.trade = tr;
    if(def && def !== 'Unassigned') newTask.gc = def;
  }
  TASKS.push(newTask);
  _coMarkAdded(newTask.id);   // past publish, a new task is a change order
  addingTaskFor = null;
  addTaskSearch = '';
  if(typeof renderAll === 'function') renderAll();
  /* The toast names the contractor, because an assignment made for you is
     one you have to be told about to be able to change. */
  if(typeof toast === 'function'){
    toast(newTask.gc ? `Added ${name} \u00b7 ${newTask.gc}` : `Added ${name}`);
  }
}
// Progress-stage placeholder handlers: attach a photo/note update to the
// group's or task's construction progress. Real flow (upload photo, add note,
// optionally tag contractors) can plug into these entry points later.
function addGroupUpdate(key){
  if(typeof toast === 'function') toast('Add progress update to ' + key + ' — upload photo & notes');
}
function addTaskUpdate(taskId){
  const t = TASKS.find(x => x.id === taskId);
  const name = t ? t.name : ('task #' + taskId);
  if(typeof toast === 'function') toast('Add progress update for ' + name + ' — upload photo & notes');
}
/* One group open at a time. The navigator is a place to find your way to
   a task, and with every group open it is a single long list of tasks
   with headings in it — which is the thing the groups were there to
   avoid. Expanding one shuts the rest, here and wherever else a group is
   opened. */
function _soloGroup(key){
  if(typeof collapsedGrps === 'undefined' || !collapsedGrps) return;
  document.querySelectorAll('.grp[data-grp]').forEach(g => {
    const k = g.dataset.grp;
    if(k === key) return;
    g.classList.add('collapsed');
    collapsedGrps.add(k);
  });
  collapsedGrps.delete(key);
}
function toggleGrp(el){
  const grp=el.closest('.grp'); const key=grp.dataset.grp;
  grp.classList.toggle('collapsed');
  if(grp.classList.contains('collapsed')){ collapsedGrps.add(key); }
  else { collapsedGrps.delete(key); _soloGroup(key); }
}
// Select a group as the current focus for the Progress tab. Toggling the
// currently-selected group's name clears the selection. Selecting a group
// also clears any task selection so the two states remain mutually exclusive.
/* ── Scope selection ─────────────────────────────────────────────────
   Sits above selectGroup in the same hierarchy: scope → group → task.
   Clears any task or group selection and routes to the Editor tab, which
   is where the scope overview renders. */
function selectScope(){
  if(typeof pmUnpin === 'function') pmUnpin();
  if(typeof v2gCue === 'function') v2gCue('scope');
  if(!SCOPE_VIEW_ENABLED) return;
  // Clicking the already-selected scope is a no-op — no deselect toggle,
  // same rule selectGroup follows.
  if(scopeView && !selId && !selGroupKey) return;
  scopeView = true;
  selId = null;
  selGroupKey = null;
  openIds.clear();
  /* Overview counts as scope-aware: it IS the scope, at the level above
     any one group. Leaving it out meant a selection made during load —
     which two presets do — threw the user onto the Editor before they
     had seen the page they asked for. */
  const scopeAware = ['shop', 'pano', 'floorplan', 'overview'];
  const canShow = scopeAware.includes(workMode)
    || (typeof splitMode !== 'undefined' && splitMode && scopeAware.includes(splitMode));
  if(!canShow){
    workMode = 'shop';
    document.body.classList.toggle('shop-mode', true);
  }
  if(typeof renderSidebar === 'function') renderSidebar();
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  if(typeof renderWork === 'function') renderWork();
  if(typeof dwFollowSelection === 'function') dwFollowSelection();
}
/* The whole white bar is the click target, so its own controls — version
   chip, Edit toggle — have to opt out or they'd both fire. */
/* Stand-in for whatever the platform passes in. Name and address are
   separate fields — a project can be "Wedgewood — Maple St Reno" at 3484
   South Main Street. */
const PROJECT = {name:'Main St Renovation', id:'WG-244171'};
/* The job and the property behind the scope. Everything the Overview tab
   reads lives here rather than being written into its markup, so the one
   place that owns an address is the record, not a template. */
const PROPERTY = {
  address:   '3484 South Main Street',
  locality:  'Wilmington, NC 28401',
  budget:    '$74,500.00',
  scopeDue:  '03-14-26',
  jobEnd:    '04-28-26',
  with:      'T. Oyelaran',
  /* Same date format as Scope due and Job end beside it. The four-digit
     year was the one value on the card that could not hold a line. */
  lastUpdated:'03-02-26 1:13pm',
  jobName:   'Main St Renovation',
  projectType:'Acquisition',
  jobManager:'M. Abbott',
  /* Turn-based: a role is whoever has taken it, which can be more than
     one person over a job's life. */
  fieldAgent:['T. Oyelaran', 'G. Han'],
  /* The team is a list of people, not a set of role-shaped fields. One
     role can be held by two people and one person can hold two roles,
     and both of those broke a layout that gave every role a field. */
  team: [
    {n:'M. Abbott',   r:'Project manager'},
    {n:'T. Oyelaran', r:'Field user'},
    {n:'G. Han',      r:'Field user'},
    {n:'D. Whitfield',r:'Field user'},
  ],
  template:  'Default Flow',
  templateUpdated: 'Mar 28, 2026',
  sqft:      '2,140',
  beds:      '4',
  baths:     '2.5',
  /* The strip still reads "2.5 ba" — that is how a property is described
     in one breath — while the record carries the two counts it is made
     of, which is what somebody scoping the job needs. */
  bathsFull: '2',
  bathsHalf: '1',
  yearBuilt: '1978',
  acreage:   '0.41',
  garage:    'Yes',
  market:    'Wilmington',
  propertyId:'418207',
  /* Whose turn it is. Turn-based work means the job always sits with
     somebody, and that is the one fact on the strip that changes daily. */
  waitingOn: 'M. Abbott',
  access:    'Lockbox 4412 · side door',
  contactPhone:'(910) 555-0148',
};

/* This block is static markup, not a template literal, so it's filled on
   load rather than interpolated. */
function paintProjectIdentity(){
  /* Nothing to paint. The rail's header reads "Job" and the ID beside it
     is written by the rollup; the job's name lives on Overview, which has
     the width to carry a long one. */
}
document.addEventListener('DOMContentLoaded', paintProjectIdentity);
setTimeout(paintProjectIdentity, 0);

function onScopeBarClick(e){
  if(!SCOPE_VIEW_ENABLED) return;
  if(e.target.closest('button, input, select, a, label, .ver-chip')) return;
  selectScope();
}
function onScopeBarKey(e){
  if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); selectScope(); }
}

function selectGroup(key){
  if(typeof pmUnpin === 'function') pmUnpin();
  if(typeof v2gCue === 'function') v2gCue('group', key);
  /* The editor keeps its scroll between selections, so picking a group
     while the previous page was scrolled to its activity feed dropped you
     at the bottom of the new one. A new page starts at its top. */
  setTimeout(() => { const b = document.getElementById('workBody'); if(b) b.scrollTop = 0; }, 0);
  /* In recording mode the panel follows you to the next group's clip. */
  if(typeof v2gSyncRecPanel === 'function') setTimeout(v2gSyncRecPanel, 60);
  groupApproveConfirmKey = null;   // don't carry a confirm across groups
  // Clicking the already-selected group is a no-op — no deselect toggle.
  // The group stays highlighted and its group page stays open on the
  // right. To move away, the user picks a different group or a task.
  if(selGroupKey === key && !selId){
    /* Already here: the header doubles as the open/close toggle, so a
       group can be folded away without hunting for the caret. */
    if(collapsedGrps){
      collapsedGrps.has(key) ? collapsedGrps.delete(key) : collapsedGrps.add(key);
      const el = document.querySelector('.grp[data-grp="' + key + '"]');
      if(el) el.classList.toggle('collapsed', collapsedGrps.has(key));
    }
    return;
  }
  scopeView = false;   // drilling into a group leaves the scope view
  selGroupKey = key;
  selId = null;
  openIds.clear();
  // Make sure the group is expanded so the user sees its tasks under the
  // now-selected header — and that it is the only one open.
  if(collapsedGrps){ collapsedGrps.delete(key); if(typeof _soloGroup === 'function') _soloGroup(key); }
  // Editor renders a group page, so picking a group from any other tab
  // lands there. This used to route to Activity, which was the "browse
  // groups" surface until it was removed from the tab bar.
  /* Overview belongs here too. It is a page about the whole job, so a
     group being selected does not make it the wrong page — and the
     video preset selects one during load, which is how landing on
     Overview turned into landing on the Editor. */
  const groupAwareTabs = ['shop', 'pano', 'floorplan', 'overview'];
  /* With a document open, Documents is group-aware too: picking a group
     in the navigator scrolls the document to it. Without one you are on
     the index, where a group means nothing, so the old behaviour stands
     and the pick takes you to the editor. */
  const _docOpen = workMode === 'artifact'
    && ((typeof openHistoricalId !== 'undefined' && openHistoricalId)
      || (typeof openCopyId !== 'undefined' && openCopyId)
      || (typeof openPoId !== 'undefined' && openPoId));
  const groupAware = _docOpen || groupAwareTabs.includes(workMode)
    || (typeof splitMode !== 'undefined' && splitMode && groupAwareTabs.includes(splitMode));
  if(!groupAware){
    workMode = 'shop';
    document.body.classList.toggle('shop-mode', true);
  } else if(workMode === 'shop'){
    // Ensure the shop-mode body class is on so any tab-specific styling holds.
    document.body.classList.toggle('shop-mode', true);
  }
  if(typeof renderSidebar === 'function') renderSidebar();
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  if(typeof renderWork === 'function') renderWork();
  if(typeof dwFollowSelection === 'function') dwFollowSelection();
  if(typeof artFollowSelection === 'function') artFollowSelection();
}


/* ════════════ EXPAND / EDIT ════════════ */
// SHOP-EDIT VARIANT: the sidebar is now a flat list — no accordion, no
// expanded detail. Clicking a task row just selects it (the Editor card
// on the right owns task detail). openIds is kept in sync as a Set-of-one
// so downstream code that reads openIds still resolves to the active task.
function selectTask(id){
  if(typeof pmUnpin === 'function') pmUnpin();
  if(typeof v2gCue === 'function') v2gCue('task', id);
  if(selId === id) return;
  scopeView = false;   // drilling into a task leaves the scope view
  // Any pending approve-confirm state belongs to the previously selected
  // task — clear it so switching tasks doesn't carry a stale confirm.
  taskApproveConfirmId = null;
  selId = id;
  // Keep openIds in sync for downstream code that still reads it as
  // "which task is currently active in the right panel".
  openIds = new Set([id]);
  selGroupKey = null;
  if(typeof renderAll === 'function') renderAll();
  if(typeof artFollowSelection === 'function') artFollowSelection();
  /* The media pane follows the selection to that task's photos. */
  if(typeof syncMediaToTask === 'function') syncMediaToTask(id);
  // Open at the top of the module stack. There's nothing to scroll *to*
  // when the pane renders a single task, and the old target (.sec-taskcard)
  // is the options module now, so aligning it to the top skipped the three
  // modules above it. rAF so it lands after renderAll has painted.
  /* Whichever pane the editor is in — it was only ever reset when the
     editor was the left pane, so opening a task from a split left the
     new one scrolled to wherever the last one ended. */
  if(workMode === 'shop' || splitMode === 'shop'){
    if(typeof _editorToTop === 'function') _editorToTop();
    else requestAnimationFrame(() => {
      const wb = document.getElementById('workBody');
      if(wb) wb.scrollTop = 0;
    });
  }
  if(typeof dwFollowSelection === 'function') dwFollowSelection();
}
function toggleOpen(id){
  let didOpen = false;
  if(openIds.has(id)){
    openIds.delete(id);
    if(editId===id){ editId=null; editDraft=null; }   // closing cancels edit
    if(selId===id) selId=null;
  } else {
    // Single-open behavior: close any other task before opening this one
    openIds.clear();
    if(editId && editId!==id){ editId=null; editDraft=null; }
    openIds.add(id);
    selId=id;   // opening a task selects it for the work surface
    selGroupKey = null;   // task selection wins over any active group selection
    didOpen = true;
    // SHOP-EDIT VARIANT: clicking a task in the sidebar routes editing to
    // the Shop tab's task-detail card. Switch the right panel there so the
    // user lands in the editing surface immediately — unless the reader
    // is on Overview, which is a page about the whole job and does not
    // stop being true because a task got selected. Two presets select
    // one during load, which is how Overview kept losing its own tab.
    if(workMode !== 'overview'){
      workMode = 'shop';
      document.body.classList.toggle('shop-mode', true);
    }
  }
  renderSidebar();
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  renderWork();
  // Sidebar-initiated selection: bring the same task into view on the right.
  if(didOpen){
    // The Editor renders the one selected task, so there's nothing to
    // scroll *to* — syncScrollToTask would hunt the task's anchor and
    // leave you partway down, level with the photo strip. Start at the
    // top of the module stack instead. Other tabs list every task, so
    // there the sync still does the right thing.
    if(workMode === 'shop'){
      const wb = document.getElementById('workBody');
      if(wb) wb.scrollTop = 0;
    } else {
      syncScrollToTask(id, 'right');
    }
  }
}

/* Bidirectional scroll sync between the sidebar (left) and the artifact / work
   surface (right). Called with a source hint so we only scroll the target side. */
function syncScrollToTask(id, target){
  const t = TASKS.find(x=>x.id===id); if(!t) return;
  if(target === 'right' && workMode === 'artifact'){
    requestAnimationFrame(()=>{
      const row = document.querySelector(`.art-item-main[data-row-tid="${t.code}"]`);
      if(row) row.scrollIntoView({block:'center', behavior:'smooth'});
    });
  }
  if(target === 'left'){
    // Expand the task's group if it was collapsed so the row is actually visible
    const gkey = groupBy === 'contractor' ? (t.gc || 'unassigned') : t.room;
    if(collapsedGrps && collapsedGrps.has(gkey)){
      collapsedGrps.delete(gkey);
      renderSidebar();
    }
    requestAnimationFrame(()=>{
      const el = document.querySelector(`#sbScroll [data-tid="${id}"]`);
      if(el) el.scrollIntoView({block:'center', behavior:'smooth'});
    });
  }
}

/* Artifact-initiated selection: click a row → open + select the task on the
   left, expand its group if needed, and scroll the sidebar into view. */
function artClickRow(code){
  const t = TASKS.find(x=>x.code===code); if(!t) return;
  openIds.clear();
  openIds.add(t.id);
  if(editId && editId!==t.id){ editId=null; editDraft=null; }
  selId = t.id;
  renderSidebar();
  syncScrollToTask(t.id, 'left');
  renderArtifact();   // re-render for the selection highlight on the row
}
function startEdit(id){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  editId=id;
  editDraft={status:t.status, name:t.name, desc:t.desc||'', opt:t.opt, gc:t.gc||'', product:t.product, pcost:t.pcost, qty:t.qty, rate:t.rate, cost:t.cost, mods:[...(t.mods||[])]};
  renderSidebar();
}
function editField(k,v){ if(editDraft) editDraft[k]=v; }
/* Direct-commit field edit for the inline "always editable" mode used when
   body.scope-edit-mode is on. Bypasses the editDraft flow — the top state
   bar's Cancel/Submit handles rollback vs submission at the scope level. */
/* Re-render the sidebar so the "Was X" indicators + is-changed accents
   appear/disappear as the user types. Debounced with rAF so typing stays
   snappy — one render per animation frame max. */
let __rerenderPending = false;
function requestRerenderDetail(id){
  if(__rerenderPending) return;
  __rerenderPending = true;
  requestAnimationFrame(()=>{
    __rerenderPending = false;
    // Preserve focus + caret in the field the user is typing in.
    const active = document.activeElement;
    const activeSel = (active && active.tagName === 'TEXTAREA' || active && active.tagName === 'INPUT')
      ? {tag: active.tagName, name: active.name || '', value: active.value, start: active.selectionStart, end: active.selectionEnd, ph: active.placeholder}
      : null;
    if(typeof renderSidebar === 'function') renderSidebar();
    // Restore focus by matching input value + placeholder + tag inside the
    // currently-open task's detail. Not perfect, but good enough for the demo.
    if(activeSel){
      const detail = document.querySelector(`.task[data-tid="${id}"] .task-detail`);
      if(detail){
        const inputs = detail.querySelectorAll(activeSel.tag.toLowerCase());
        for(const el of inputs){
          if(el.placeholder === activeSel.ph){
            el.focus();
            try{ el.setSelectionRange(activeSel.start, activeSel.end); }catch(_){}
            break;
          }
        }
      }
    }
  });
}
// Browse / Change product: select the task + switch the right panel to the
// Shop tab. Bulletproofed to fix a bug where the workBody kept Artifact
// content after being switched. Now explicitly clears the workBody FIRST,
// then paints Shop content, so stale HTML can't survive the transition.
function browseProductForTask(id){
  selId = id;
  openIds.clear(); openIds.add(id);   // keep the task open in the sidebar
  workMode = 'shop';
  document.body.classList.add('shop-mode');
  document.body.classList.remove('art-lb-open');
  // Force-close any modal/flyout that might be sitting over the work area.
  if(typeof closeFly === 'function' && typeof flyState !== 'undefined' && flyState) closeFly();
  if(typeof closeCart === 'function' && typeof cartOpen !== 'undefined' && cartOpen) closeCart();
  // CRITICAL: clear the workBody BEFORE the tab bar re-render + renderShop.
  // This wipes out any lingering Artifact HTML from the previous tab. If
  // renderShop throws downstream, we at least land on a blank surface
  // instead of showing the previous tab's content.
  const wb = document.getElementById('workBody');
  if(wb) wb.innerHTML = '';
  // Rebuild the tab bar so the Shop tab reads as active.
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
  // Call renderShop directly so we can't be intercepted by any workMode
  // routing bug. Wrapped in try/catch so a downstream error leaves the
  // empty workBody in place rather than reverting somehow.
  try {
    if(typeof renderShop === 'function'){
      renderShop();
    } else if(typeof renderWork === 'function'){
      renderWork();
    }
  } catch(err){
    console.error('browseProductForTask · renderShop failed', err);
    if(wb) wb.innerHTML = '<div class="shop-empty"><span class="shop-empty-title">Shop</span><span class="shop-empty-desc">Something went wrong loading products. Try re-selecting the task.</span></div>';
  }
  if(typeof renderSidebar === 'function') renderSidebar();
  // After Shop renders, scroll the "Currently selected on this task" row
  // into view. rAF twice to make sure layout has settled.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const sel = document.querySelector('.shop-product.is-selected');
      if(sel && typeof sel.scrollIntoView === 'function'){
        sel.scrollIntoView({behavior:'smooth', block:'center'});
      }
    });
  });
}
/* ── Edit request flow ─────────────────────────────────────────────
   Clicking "Request edit" on a task no longer toggles inline edit mode.
   Instead it opens a small popover under the task actions row where the
   user can type a note explaining what needs to change. Sending fires a
   toast and marks the task as "Edit requested". */
let editRequestFor = null;   // task id whose popover is open (null = closed)
let ereqDraft = '';           // note-in-progress
function openEditRequest(id){
  // Mark the task as edit-requested (so the sidebar chip + card button
  // reflect the state) and open the Notes drawer so the user can drop
  // context on what needs to change. The old inline ereq popover is
  // superseded by the drawer's built-in composer.
  const t = TASKS.find(x => x.id === id);
  if(t) t.editRequested = true;
  editRequestFor = null;
  ereqDraft = '';
  if(typeof toast === 'function' && t) toast(`Edit requested · ${t.name}. Add a note below.`);
  if(typeof renderAll === 'function') renderAll();
  if(typeof openDrawer === 'function') openDrawer(id, 'notes');
}
// Grow-with-content helper for the note textarea. Resets height to auto so
// scrollHeight reflects the actual content, then locks it back on. Capped at
// 6 lines' worth so a runaway note doesn't push the whole popover off-screen
// — beyond that the textarea scrolls internally.
function ereqAutoGrow(el){
  if(!el) return;
  const max = 132; // ~6 lines at line-height:1.4 + padding
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, max) + 'px';
  el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
}
function closeEditRequest(){
  editRequestFor = null;
  ereqDraft = '';
  if(typeof renderSidebar === 'function') renderSidebar();
}
function sendEditRequest(id){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  const ta = document.getElementById('ereqText_' + id);
  const note = (ta && ta.value ? ta.value : ereqDraft || '').trim();
  t.editRequested = true;
  t.editRequestNote = note;
  t.editRequestAt = new Date().toISOString();
  editRequestFor = null;
  ereqDraft = '';
  if(typeof renderSidebar === 'function') renderSidebar();
  if(typeof toast === 'function'){
    toast(`Edit request sent · ${t.name}${note ? ' — note attached' : ''}`);
  }
}
function commitTaskField(id, field, value){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  const v = (typeof value === 'string') ? value.trim() : value;
  if(field === 'desc'){ t.desc = v; }
  else if(field === 'pcost'){ t.pcost = v; }
  else if(field === 'qty'){ t.qty = v; }
  else if(field === 'rate'){ t.rate = v; }
  else if(field === 'name'){ t.name = v; }
  else if(field === 'opt'){ t.opt = v; }
  else if(field === 'product'){ t.product = v; t.flags = (t.flags||[]).filter(f => f !== 'missing'); }
  // If pcost / qty / rate changed AND we're tracking against an original,
  // roll the recomputed delta into t.cost so the sidebar rollup and group
  // totals stay live with what the user is doing.
  if(['pcost','qty','rate'].includes(field) && __TASK_ORIGINALS[id]){
    t.cost = _fmtDollars(originalTaskCost(id) + computeCostDelta(t));
  }
  // Mirror change-order-active state up to the shell — drives the CTA swap
  // (Submit closeout → Submit Change Order + Cancel button).
  if(typeof _reportCoEditMode === 'function') _reportCoEditMode();
}
// ── Multi-product accessor (backwards-compatible) ────────────────────
// Return the task's products as a normalized array. Backwards-compatible
// with the single-product data model — the primary product is always
// index 0, and t.extraProducts (if present) is appended.
function taskProducts(t){
  const primary = {
    product: t.product || '',
    pcost:   t.pcost   || '',
    qty:     t.qty     || '',
    rate:    t.rate    || '',
    _primary: true,
  };
  return [primary, ...(t.extraProducts || [])];
}
function addProductToTask(id){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  if(!t.extraProducts) t.extraProducts = [];
  t.extraProducts.push({product:'', pcost:'', qty:'', rate:''});
  if(typeof renderAll === 'function') renderAll();
}
function removeExtraProduct(id, idx){
  const t = TASKS.find(x => x.id === id); if(!t || !t.extraProducts) return;
  t.extraProducts.splice(idx, 1);
  if(typeof renderAll === 'function') renderAll();
}
function commitExtraProduct(id, idx, field, value){
  const t = TASKS.find(x => x.id === id); if(!t || !t.extraProducts || !t.extraProducts[idx]) return;
  const v = (typeof value === 'string') ? value.trim() : value;
  t.extraProducts[idx][field] = v;
  // Don't re-render on keystroke; the card's requestSecTaskcardRerender()
  // is fine to trigger from the onchange/oninput site.
}
// ── Multi-option accessors ───────────────────────────────────────────
// Every task always has t.options after the seedTaskOptions migration.
// The primary option (index 0) mirrors its qty/rate/cost back into the
// task-level fields so snapshot tracking + delta chips keep working.
function taskOptions(t){ return Array.isArray(t.options) ? t.options : []; }
// A product's own line total — qty × (parts rate + labor rate). Either
// rate can be blank (a product can carry Parts, Labor, or both).
/* Seed data predates the one-rate-per-row model: catalogue products carried
   their install labour on the same row. Rather than drop that money — which
   would leave every line total short of its task header — it moves to a
   labour line of its own under the same option, which is where the scope
   would have put it. Totals hold, the model is right, and nothing invisible
   contributes to a number. Runs once. */
function _splitProductLabor(){
  if(typeof TASKS === 'undefined' || window.__kaiLaborSplit) return;
  window.__kaiLaborSplit = true;
  const num = v => (typeof _parseDollars === 'function') ? _parseDollars(v)
    : (parseFloat(String(v || '0').replace(/[^0-9.-]/g,'')) || 0);
  let seq = 0;
  TASKS.forEach(t => (t.options || []).forEach(o => {
    const prods = Array.isArray(o.products) ? o.products : [];
    const extra = [];
    prods.forEach(p => {
      if(!p.sku || !num(p.labor)) return;
      /* Labour is a lump, not a unit rate. Copying the product's own
         quantity onto its labour line put "320 × $8.60" under "320 ×
         $8.60" — the same two figures twice — which reads as flooring
         charged per square foot and fitting charged per square foot at
         exactly the same rate, and leaves the collapsed row showing one
         quantity and one price as though the task agreed with itself.
         One, at what the work comes to. Every total is unchanged. */
      const q = (typeof _parseQtyNum === 'function') ? _parseQtyNum(p.qty)
        : (parseFloat(String(p.qty || '0').replace(/[^0-9.-]/g, '')) || 0);
      const rate = num(p.labor);
      const lump = Math.round((q > 1 ? q * rate : rate) * 100) / 100;
      extra.push({id: 'lab' + (++seq), product: 'Labor', qty: '1', parts: '',
        labor: '$' + lump.toFixed(2)});
      p.labor = '';
    });
    if(extra.length) o.products = prods.concat(extra);
  }));
}

/* A row carries one rate, not two. A catalogue product is priced on Parts
   and its labour is a separate line under the same option; a labour line is
   priced on Labor. Summing both meant a product row showing Parts $3,950
   totalled $7,900 from a labour figure the row no longer displays — money on
   screen that nothing on screen accounted for. */
function productLineTotal(p){
  /* A measurement line prices off the measurement, not a typed quantity:
     material by the derived unit count, labour by the area itself. */
  if(typeof isMeasureLine === 'function' && isMeasureLine(p)){
    const isLab = p.isLabor === true || p.product === 'Labor';
    /* Labour bills the area at its rate; materials bill the unit count at
       the unit price. Both take an overridden quantity if there is one. */
    return isLab
      ? effectiveQty(p) * _num(p.labor)
      : effectiveQty(p) * _num(p.parts);
  }
  const q = (typeof _parseQtyNum === 'function') ? _parseQtyNum(p.qty) : (parseFloat(String(p.qty || '0').replace(/[^0-9.-]/g,'')) || 0);
  const num = v => (typeof _parseDollars === 'function') ? _parseDollars(v) : (parseFloat(String(v || '0').replace(/[^0-9.-]/g,'')) || 0);
  /* A custom line has no SKU but is still priced on Parts, so "has a SKU"
     stopped being the right question the moment tasks could carry items that
     never came from the catalogue. Labour marks itself instead. */
  const isLabor = p.isLabor === true || (!p.sku && p.isLabor !== false && p.product === 'Labor');
  const rate = isLabor ? num(p.labor) : num(p.parts);
  return q * rate;
}
// Recompute one option's cost from the sum of its products' line totals,
// then roll every option's cost back up into the task total — same
// change-order / snapshot-delta plumbing commitTaskOption used to own.
function recomputeOptionFromProducts(t, opt){
  const total = (Array.isArray(opt.products) ? opt.products : []).reduce((sum, p) => sum + productLineTotal(p), 0);
  opt.cost = (typeof _fmtDollars === 'function') ? _fmtDollars(total) : '$' + total;
  const tTotal = (t.options||[]).reduce((sum, o) => {
    // Un-added options are candidates, not scope — their money doesn't
    // count until someone adds them.
    if(typeof optionIsAdded === 'function' && !optionIsAdded(o)) return sum;
    const c = (typeof _parseDollars === 'function') ? _parseDollars(o.cost) : (parseFloat(String(o.cost || '0').replace(/[^0-9.-]/g,'')) || 0);
    return sum + c;
  }, 0);
  t.cost = (typeof _fmtDollars === 'function') ? _fmtDollars(tTotal) : '$' + tTotal;
  if(typeof _reportCoEditMode === 'function') _reportCoEditMode();
}
/* ── Line defaults ───────────────────────────────────────────────────
   What a field should read if nobody had touched it, so an edited value can
   say where it came from.

   The baseline moves once, at approval. Before that it's the template — the
   catalogue's own number, and deliberately not "whatever the last person
   set". Two people editing in sequence both see the same reference, which is
   what makes it a standard rather than a running total of other people's
   opinions. After approval the approved figure becomes the baseline, because
   that's the number the job was signed off against and the one a change
   order is measured from.

   Captured lazily on first edit: a line nobody has touched needs no record,
   and snapshotting every line up front would bake in whatever the seed
   happened to hold.
   ─────────────────────────────────────────────────────────────────── */
const LINE_DEFAULTS = {};        // `${taskId}:${optId}:${lineId}` -> {qty, labor, at}

function _lineKey(tid, oid, pid){ return tid + ':' + oid + ':' + pid; }

/* Which baseline is in force. Draft and review compare against the template;
   once the scope is approved the approved values take over. */
function _baselineIsApproved(){
  return typeof PROJ_MODE !== 'undefined'
    && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout' || PROJ_MODE === 'closeout-approved');
}

function _captureLineDefault(tid, oid, p){
  const k = _lineKey(tid, oid, p.id);
  if(LINE_DEFAULTS[k]) return;
  LINE_DEFAULTS[k] = {qty: p.qty, labor: p.labor, approved: _baselineIsApproved()};
}

/* The default for a field, or null when there's nothing to report — either
   it was never edited, or the baseline was captured under a different regime
   than the one in force now. */
function lineDefault(tid, oid, p, field){
  const d = LINE_DEFAULTS[_lineKey(tid, oid, p.id)];
  if(!d) return null;
  if(d.approved !== _baselineIsApproved()) return null;
  const was = d[field];
  if(was === undefined || was === null || was === '') return null;
  /* Zero is not a prior value. A line that was never priced or never given a
     quantity has nothing to restore, so filling it in for the first time is
     not a change from $0 — striking one would claim the line used to say
     something it never said. */
  if(_num(was) === 0) return null;
  return String(was) === String(p[field] || '') ? null : String(was);
}

/* The superseded value, struck, under the field it replaced — and it is the
   reset control.

   Two reasons it moved out of the label. Horizontally, "(14)" beside a label
   inside a 66px column pushed the widest label in the row wider still.
   Semantically, it matches what a struck figure already means everywhere
   else in this build: the catalogue drift rows show the new price with the
   old struck beneath it, so an edited field now reads the same way.

   Making it the control solves the discoverability problem the row menu had
   without adding a second element: it's already only present when there's
   something to undo, it already names what it would restore, and it sits
   against the thing it restores.

   Bound to mousedown, not click. A control that only exists because a field
   was edited gets replaced by the re-render that edit schedules — mousedown
   fires before that happens, where click never lands. */
function fieldWasHtml(tid, oid, pid, val){
  if(val === null || val === undefined || val === '') return '';
  const arg = `${tid},'${String(oid).replace(/'/g, "\\'")}','${String(pid).replace(/'/g, "\\'")}'`;
  /* Named, not just struck. Under the field the bare number needed saying
     what it was — "Reset 14" is the same width and says both what it would
     restore and that clicking does the restoring. */
  return `<button class="fld-was" title="Reset this field to ${esc(String(val))}"
    onmousedown="event.preventDefault();event.stopPropagation();resetLine(${arg})"
    onclick="event.stopPropagation()">Reset ${esc(String(val))}</button>`;
}

function lineIsChanged(tid, oid, p){
  /* A measurement line's default quantity is derived rather than stored, so
     the captured-default test can't see it — the snapshot holds an empty
     string, which reads as "nothing to compare". Compare against the
     derivation instead, and count a measurement override too. */
  if(typeof isMeasureLine === 'function' && isMeasureLine(p)){
    /* Same rule: a derived quantity of zero means the measurement is still
       blank, so there's no default to fall back to. */
    const qtyOverridden = _num(p.qty) > 0 && measureQty(p) > 0 && _num(p.qty) !== measureQty(p);
    return qtyOverridden || !!(p.measure && p.measure.was);
  }
  return ['qty','labor'].some(f => lineDefault(tid, oid, p, f) !== null);
}

/* Row-level, not field-level: with more fields arriving, one reset per field
   would be a column of tiny controls, and someone who fixed one and left
   another would still be off-template. */
function resetLine(tid, oid, pid){
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  if(!p) return;
  /* Measurement lines reset to their derivation: clear the quantity override
     and put the measurement back to whatever the plan said. */
  if(typeof isMeasureLine === 'function' && isMeasureLine(p)){
    p.qty = '';
    if(p.measure && p.measure.was){
      p.measure.value = p.measure.was;
      delete p.measure.was;
      p.measure.source = 'plan';
    }
    delete LINE_DEFAULTS[_lineKey(tid, oid, pid)];
    if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
    if(typeof renderAll === 'function') renderAll();
    if(typeof toast === 'function') toast('Line reset to default');
    return;
  }
  const d = LINE_DEFAULTS[_lineKey(tid, oid, pid)];
  if(!d) return;
  ['qty','labor'].forEach(f => { if(d[f] !== undefined) p[f] = d[f]; });
  delete LINE_DEFAULTS[_lineKey(tid, oid, pid)];
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Line reset to default');
}

/* ── Catalogue drift ─────────────────────────────────────────────────
   The catalogue moved after this line was added, so the price on the line
   and the price in the catalogue disagree. Distinct from a user edit: that's
   an outbound change someone made, this is an inbound one that happened to
   them — so it reads differently and it's the only thing that can move a
   Parts figure, which is otherwise locked.

   Seeded here for the demo. In production this is whatever the catalogue
   sync reports.
   ─────────────────────────────────────────────────────────────────── */
const CATALOG_DRIFT = {};        // `${taskId}:${optId}:${lineId}` -> new price string

function catalogDrift(tid, oid, p){
  const v = CATALOG_DRIFT[_lineKey(tid, oid, p.id)];
  if(!v) return null;
  return String(v) === String(p.parts || '') ? null : String(v);
}

/* Demo seed: one product line and one labour line, so both row types show
   the treatment without needing a catalogue feed. */
function _seedCatalogDrift(){
  if(typeof TASKS === 'undefined' || Object.keys(CATALOG_DRIFT).length) return;
  /* Countertops: the butcher block is the picked line and the one on screen
     in the walkthrough, so the mark is where it'll actually be looked for.
     Picked rather than first — an unpicked alternate showing a catalogue
     update is a decision about a product nobody chose. */
  const t = TASKS.find(x => /Countertops/.test(x.name));
  if(!t || !t.options || !t.options[0]) return;
  const o = t.options[0], ps = o.products || [];
  const prod = ps.find(x => x.sku && (typeof productIsPicked !== 'function' || productIsPicked(x)))
            || ps.find(x => x.sku);
  const lab  = ps.find(x => x.product === 'Labor' || x.isLabor);
  /* Derived from the line's own price, not a fixed figure — hardcoding one
     meant moving the seed to a different product produced a nonsense drop
     ($480 to $332). A few percent off reads as a real catalogue revision. */
  if(prod){
    const n = parseFloat(String(prod.parts || '0').replace(/[^0-9.-]/g,'')) || 0;
    if(n) CATALOG_DRIFT[_lineKey(t.id, o.id, prod.id)] = '$' + Math.round(n * 0.965);
  }
  /* Derived from the line's own rate rather than a fixed number — the
     labour line inherits the product's rate when the two were split, so a
     hardcoded figure produced an implausible drop in the demo. */
  if(lab){
    const n = parseFloat(String(lab.labor || '0').replace(/[^0-9.-]/g,'')) || 0;
    if(n) CATALOG_DRIFT[_lineKey(t.id, o.id, lab.id)] = '$' + Math.round(n * 1.06);
  }
}

let CD_TARGET = null;   // {tid, oid, pid} while the modal is open

/* Write the new figure onto the catalogue record too. Accepting means the
   line now matches the catalogue — if only the line moved, the drawer would
   go back to quoting the old price the moment the banner cleared, which is
   the state the whole feature exists to resolve. */
/* Accepted catalogue prices, by SKU.

   Kept as an override rather than written onto the product record, because
   productPool builds its array fresh on every call — mutating what it
   returns changes a copy that's thrown away, so the drawer reverted to the
   old figure the moment the banner cleared. Everything that displays a
   catalogue price reads through catalogPrice() instead. */
const CATALOG_ACCEPTED = {};

function _syncCatalogRecordPrice(sku, next){
  const n = _num(next);
  if(!sku || !n) return;
  CATALOG_ACCEPTED[sku] = n;
}

/* What the catalogue says this product costs now: an accepted update if
   there's been one, a pending one if it's still open, otherwise the seed. */
function catalogPrice(p){
  if(!p) return 0;
  if(p.sku && CATALOG_ACCEPTED[p.sku] != null) return CATALOG_ACCEPTED[p.sku];
  const d = (typeof _flyDriftTarget === 'function') ? _flyDriftTarget(p) : null;
  return d ? _num(d.next) : p.price;
}

/* The drawer knows a SKU, not a task/option/line — so find the drifted line
   that carries this product. */
function _flyDriftTarget(prod){
  if(!prod || typeof TASKS === 'undefined') return null;
  for(const t of TASKS){
    for(const o of (t.options || [])){
      for(const p of (o.products || [])){
        if(prod.sku && p.sku !== prod.sku) continue;
        if(!prod.sku) continue;
        const next = catalogDrift(t.id, o.id, p);
        if(next) return {tid:t.id, oid:o.id, pid:p.id, cur:(p.parts || '$0'), next};
      }
    }
  }
  return null;
}

/* Accept from the drawer. Same write as the modal's, addressed directly
   rather than through the modal's open-target. */
function acceptCatalogUpdateFor(tid, oid, pid){
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  const next = p && CATALOG_DRIFT[_lineKey(tid, oid, pid)];
  if(!p || !next) return;
  const isLab = p.isLabor === true || p.product === 'Labor';
  if(isLab) p.labor = next; else { p.parts = next; _syncCatalogRecordPrice(p.sku, next); }
  delete CATALOG_DRIFT[_lineKey(tid, oid, pid)];
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  if(typeof renderFly === 'function') renderFly();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Price updated from catalog');
}

function openCatalogUpdate(tid, oid, pid){
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  if(!p) return;
  CD_TARGET = {tid, oid, pid};
  const isLab = p.isLabor === true || p.product === 'Labor';
  const cur = (isLab ? p.labor : p.parts) || '$0';
  const next = catalogDrift(tid, oid, p) || cur;
  _cdEnsureDom();
  const noun = isLab ? 'rate' : 'price';
  document.getElementById('cdWhat').textContent = isLab ? 'labor on this line' : p.product || 'this product';
  document.getElementById('cdTitle').textContent = (isLab ? 'Rate' : 'Price') + ' changed in the catalog';
  document.querySelectorAll('#cdOv .cd-noun, #cdNoun').forEach(el => { el.textContent = noun; });
  document.getElementById('cdGo').textContent = 'Update ' + noun;
  document.getElementById('cdCur').textContent = cur;
  document.getElementById('cdNew').textContent = next;
  const d = _cdDeltaText(cur, next);
  const dEl = document.getElementById('cdDelta');
  dEl.textContent = d.text; dEl.className = 'cd-delta ' + d.cls;
  document.getElementById('cdOv').classList.add('is-open');
}

function _cdDeltaText(cur, next){
  const n = v => parseFloat(String(v).replace(/[^0-9.-]/g, '')) || 0;
  const diff = n(next) - n(cur);
  if(!diff) return {text:'', cls:''};
  const amt = '$' + Math.abs(diff).toLocaleString(undefined, {minimumFractionDigits: (Math.abs(diff) % 1 ? 2 : 0), maximumFractionDigits: 2});
  return diff > 0 ? {text:'+' + amt, cls:'is-up'} : {text:'−' + amt, cls:'is-down'};
}

function closeCatalogUpdate(){
  const ov = document.getElementById('cdOv');
  if(ov) ov.classList.remove('is-open');
  CD_TARGET = null;
}

/* Taking the update writes the catalogue's figure onto the line and clears
   the drift — the two now agree, so there's nothing left to report. */
function acceptCatalogUpdate(){
  if(!CD_TARGET) return;
  const {tid, oid, pid} = CD_TARGET;
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  const next = p && CATALOG_DRIFT[_lineKey(tid, oid, pid)];
  if(!p || !next) return closeCatalogUpdate();
  const isLab = p.isLabor === true || p.product === 'Labor';
  if(isLab) p.labor = next; else { p.parts = next; _syncCatalogRecordPrice(p.sku, next); }
  delete CATALOG_DRIFT[_lineKey(tid, oid, pid)];
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  closeCatalogUpdate();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Rate updated from catalog');
}

/* Declining keeps the line as it is but doesn't pretend the catalogue
   agrees — the mark stays, so the line can be revisited. */
function dismissCatalogUpdate(){
  closeCatalogUpdate();
}

function _cdEnsureDom(){
  if(document.getElementById('cdOv')) return;
  const w = document.createElement('div');
  w.innerHTML = `
  <div class="cd-ov" id="cdOv">
    <div class="cd-scrim" onclick="closeCatalogUpdate()"></div>
    <div class="cd-modal" role="dialog" aria-modal="true" aria-labelledby="cdTitle">
      <div class="cd-eyebrow">Catalog update</div>
      <!-- Title and body take the row's own word — a labour line carries a
           rate, a product carries a price, and calling both "price" made the
           labour case read like it was about a purchase. -->
      <h2 class="cd-title" id="cdTitle">Price changed in the catalog</h2>
      <p class="cd-body">The catalog <span id="cdNoun">price</span> for <b id="cdWhat"></b> has changed since it was added to this scope.</p>
      <div class="cd-compare">
        <div class="cd-row"><span class="cd-lbl"><span class="cd-lbl-orig">Original</span> <span class="cd-noun">price</span></span><span class="cd-val" id="cdCur"></span></div>
        <div class="cd-row is-new"><span class="cd-lbl">Updated catalog <span class="cd-noun">price</span></span><span class="cd-val" id="cdNew"></span><span class="cd-delta" id="cdDelta"></span></div>
      </div>
      <div class="cd-foot">
        <button class="cd-btn ghost" onclick="dismissCatalogUpdate()">Keep current</button>
        <button class="cd-btn primary" id="cdGo" onclick="acceptCatalogUpdate()">Update price</button>
      </div>
    </div>
  </div>`;
  while(w.firstElementChild) document.body.appendChild(w.firstElementChild);
}

/* ── Measurement lines ───────────────────────────────────────────────
   Some work is priced off an area rather than a count: 234 sq ft of floor,
   not "3 boxes". For those, quantity stops being something anyone types and
   becomes an output —

       qty = ceil( measurement × (1 + overage) ÷ coverage )

   — where overage is the waste factor and coverage is how much one unit of
   the SKU covers. Both are presentation: they explain how the number was
   reached, and neither is edited here.

   The measurement itself IS editable, and looks it. The alternative
   considered was rendering it as plain text that turns into a field on tap,
   which was rejected: this build already promises that plain text means
   locked, and a field that quietly breaks that teaches people to distrust
   the locked ones too. It carries a provenance mark instead — normal field,
   with a note saying where the number came from and a way back to the plan.

   Labour on a measurement line is priced per unit of measurement, not per
   quantity: painting is quoted per square foot, not per bucket. Materials
   stay per quantity, because you buy buckets.
   ─────────────────────────────────────────────────────────────────── */
function isMeasureLine(p){ return !!(p && p.measure); }

function _num(v){ return parseFloat(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')) || 0; }

/* The derived quantity. Overage and coverage are optional — without them
   the measurement is the quantity. */
/* The quantity a measurement line actually uses. Derived unless someone has
   typed over it — the derivation is the default, not a cage. Overriding
   follows the same rules as any other edited field: the derived figure shows
   as the default in the label, and Reset to default puts it back. */
function effectiveQty(p){
  const typed = _num(p && p.qty);
  return typed > 0 ? typed : measureQty(p);
}

function measureQty(p){
  const m = p && p.measure;
  if(!m) return 0;
  /* Labour is quoted per unit of measurement, so its quantity IS the area —
     no coverage divides it, because there's no product being bought. */
  if(p.isLabor === true || p.product === 'Labor') return _num(m.value);
  const base = _num(m.value) * (1 + (_num(m.overage) / 100));
  const cov = _num(m.coverage);
  return cov ? Math.ceil(base / cov) : Math.ceil(base);
}

/* How the number was reached, for the tooltip — the derivation belongs where
   the derived value is, not as two more columns. */
function measureQtyExplain(p){
  const m = p && p.measure;
  if(!m) return '';
  const unit = m.unit || '';
  const parts = [`${m.value} ${unit}`.trim()];
  if(_num(m.overage)) parts.push(`+${m.overage}% overage`);
  if(_num(m.coverage)) parts.push(`÷ ${m.coverage} ${unit} per unit`.trim());
  return parts.join('  ') + `  =  ${measureQty(p)}`;
}

function commitMeasureQty(tid, oid, pid, el){
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  if(!p) return;
  _captureLineDefault(tid, oid, p);
  const v = _num(el && el.value);
  /* Typing the derived figure back in clears the override rather than
     recording it — the line is on the default again, so it shouldn't claim
     to have been changed. */
  p.qty = (v > 0 && v !== measureQty(p)) ? String(v) : '';
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  if(typeof renderAll === 'function') renderAll();
}

function commitMeasure(tid, oid, pid, el){
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  if(!p || !p.measure) return;
  const v = (el && el.value !== undefined) ? el.value : '';
  if(!p.measure.was) p.measure.was = p.measure.value;   // for the reset
  p.measure.value = String(v).replace(/[^0-9.]/g, '') || p.measure.value;
  p.measure.source = 'manual';
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  if(typeof renderAll === 'function') renderAll();
}

function resetMeasure(tid, oid, pid){
  const t = TASKS.find(x => x.id === tid);
  const o = t && (t.options || []).find(x => String(x.id) === String(oid));
  const p = o && (o.products || []).find(x => String(x.id) === String(pid));
  if(!p || !p.measure || !p.measure.was) return;
  p.measure.value = p.measure.was;
  delete p.measure.was;
  p.measure.source = 'plan';
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast('Measurement restored from floor plan');
}

function openFloorPlan(){
  if(typeof toast === 'function') toast('Floor plan editor — not built in this prototype');
}

/* One measurement task, so the row type is on screen in a normal
   walkthrough. Kitchen, alongside the count-based tasks, which is the
   comparison worth being able to see. */
function _seedMeasureTask(){
  if(typeof TASKS === 'undefined') return;
  if(TASKS.some(t => /kitchen flooring/i.test(t.name))) return;
  const kit = TASKS.find(t => t.room === 'Kitchen');
  if(!kit) return;
  const newId = Math.max(0, ...TASKS.map(t => t.id)) + 1;
  const oid = (typeof genOptId === 'function') ? genOptId() : 'optmeas1';
  const oid2 = (typeof genOptId === 'function') ? genOptId() : 'optmeas2';
  TASKS.push({
    id:newId, code:'KIT-FL21', room:'Kitchen', name:'Kitchen Flooring',
    opt:'Replace : luxury vinyl plank', gc:'Apex Carpentry',
    product:'Lifeproof Sterling Oak 8.7 in. x 47.6 in. Luxury Vinyl Plank',
    qty:'', rate:'$65.98', cost:'$0',
    photos:0, flags:[], mods:[], status:'pending',
    desc:'Demo existing flooring, level subfloor as needed, install luxury vinyl plank with transitions at doorways.',
    notes:0,
    options:[{
      id:oid2, name:'Replace : ceramic tile', added:false,
      products:[
        /* No plan measurement behind this one — the area was never taken, so
           the field is typed here. Shows the other half of the rule: the tab
           owns the number when the tab has one, and only then. */
        {id:'meas_tile', sku:'DT-CARR-1224', brand:'Daltile',
         product:'Carrara 12 in. x 24 in. Glazed Porcelain Tile',
         parts:'$3.48', labor:'', qty:'',
         measure:{label:'Flooring area', value:'', unit:'sqft', overage:'10', coverage:'15.6', source:'manual'}},
        {id:'meas_tile_lab', product:'Labor', isLabor:true, labor:'$4.80', parts:'', qty:'',
         measure:{label:'Flooring area', value:'', unit:'sqft', overage:'0', coverage:'', source:'manual'}},
      ],
    },{
      id:oid, name:'Replace : luxury vinyl plank', added:true,
      products:[
        {id:'meas_lvp', sku:'LF-STOAK-876', brand:'Lifeproof',
         product:'Sterling Oak 8.7 in. x 47.6 in. Luxury Vinyl Plank',
         /* Per box, not per square foot — you buy the unit the coverage
            describes, and the coverage is what turns area into units. */
         parts:'$65.98', labor:'', qty:'',
         measure:{label:'Flooring area', value:'234', unit:'sqft', overage:'10', coverage:'20.06', source:'plan'}},
        {id:'meas_lab', product:'Labor', isLabor:true, labor:'$2.15', parts:'', qty:'',
         measure:{label:'Flooring area', value:'234', unit:'sqft', overage:'0', coverage:'', source:'plan'}},
      ],
    }],
  });
}

function commitOptionProduct(id, oid, pid, field, value){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  const opt = (t.options||[]).find(o => o.id === oid); if(!opt) return;
  const p = (opt.products||[]).find(x => x.id === pid); if(!p) return;
  _captureLineDefault(id, oid, p);
  p[field] = (typeof value === 'string') ? value.trim() : value;
  recomputeOptionFromProducts(t, opt);
}
function bumpProductQty(id, oid, pid, dir){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  const opt = (t.options||[]).find(o => o.id === oid); if(!opt) return;
  const p = (opt.products||[]).find(x => x.id === pid); if(!p) return;
  _captureLineDefault(id, oid, p);
  const cur = parseFloat(String(p.qty || '0').replace(/[^0-9.-]/g,'')) || 0;
  p.qty = String(Math.max(0, cur + dir));
  recomputeOptionFromProducts(t, opt);
  if(typeof renderAll === 'function') renderAll();
}
/* ── Option add / remove ─────────────────────────────────────────────
   `added` defaults to on: undefined counts as added, so seeded options and
   the single option taskOptions() synthesizes for a task without an explicit
   set both behave as they always did, with no migration. Only an explicit
   false means un-added.

   The flag is honoured at every stage. Only the draft seed ever writes
   `added: false`, and the shell reloads the panel per stage, so options
   arrive at review and later with the flag unset — which reads as added.
   Past draft, un-adding one is a scope change, and the change-order banner
   at the top of the task already says so. */
function optionIsAdded(o){
  return !o || o.added !== false;
}
/* A product is in the scope once it has a quantity — that's the act of
   choosing it, so it's what the row's treatment keys off, at every stage.
   Not every product carries one: options seeded with a bare
   {product, pcost} pair have no quantity until someone sets one, so the
   contrast holds past draft rather than darkening the whole strip. */
/* ── Product modifiers ────────────────────────────────────────────
   Modifiers moved from the task to the product: a task can hold several
   products and only some of them are the resident's, so the task was the wrong
   place to say it. Only a picked product (qty > 0) can carry one — an
   unselected option line isn't part of the job yet.

   Same PROJECT_MODS list and the same single-item-array shape t.mods used,
   so tagInfo, the filter dropdown and the sidebar dots all read it unchanged. */
let prodModFor = null;          // 'taskId:optId:prodId' of the open menu
function toggleProdMod(key){
  prodModFor = (prodModFor === key) ? null : key;
  if(typeof renderAll === 'function') renderAll();
}
function closeProdMod(){
  if(prodModFor === null) return;
  prodModFor = null;
  if(typeof renderAll === 'function') renderAll();
}
function setProdMod(taskId, optId, prodId, mid){
  prodModFor = null;
  const t = TASKS.find(x => x.id === taskId); if(!t) return;
  const o = (t.options || []).find(x => x.id === optId); if(!o) return;
  const p = (o.products || []).find(x => x.id === prodId); if(!p) return;
  p.mods = mid ? [mid] : [];
  if(typeof toast === 'function'){
    toast(mid ? `${tagInfo(mid).label} added` : 'Modifier removed');
  }
  if(typeof renderAll === 'function') renderAll();
}
/* Every modifier on a task's picked products. The sidebar dots, the filters
   and the group table's Modifier column all read the task, so they go
   through here rather than each walking the option tree themselves. */
function taskProductMods(t){
  /* Same rule as the seeded modifiers: nothing with no money on it
     carries one. A product can be marked resident-responsible before
     the task it sits in has a price, and the task was showing that tag
     over a dash. */
  if(t && typeof dollars === 'function' && !(dollars(t.cost) > 0)) return [];
  const out = [];
  (t && t.options || []).forEach(o => {
    if(o.added === false) return;
    (o.products || []).forEach(p => {
      if(!productIsPicked(p)) return;
      (p.mods || []).forEach(m => { if(out.indexOf(m) === -1) out.push(m); });
    });
  });
  return out;
}
/* State and control split apart.

   These used to be one element: a dashed "+ Modifier" chip on every picked
   product that filled in with the modifier's name once set. That put a
   permanent prompt on every row for something most rows never use, and it
   read as a field waiting to be completed rather than an optional tag.

   Now the tag renders only when a modifier is actually set, and setting one
   moves to a hover menu — same pattern as the sidebar rows, where the dots
   appear on hover and the content slides left to make room. Nothing on the
   row until there's something to say. */
function _prodModTagHtml(t, o, p){
  if(!productIsPicked(p)) return '';
  const cur = (p.mods || [])[0] || '';
  if(!cur) return '';
  return `<span class="prod-mod-tag">${esc(tagInfo(cur).label)}</span>`;
}

function _prodModDotsHtml(t, o, p){
  if(!productIsPicked(p)) return '';
  const key = `${t.id}:${o.id}:${p.id}`;
  const cur = (p.mods || [])[0] || '';
  const open = prodModFor === key;
  const opts = [{id:'', label:'None'}].concat(
    (typeof PROJECT_MODS !== 'undefined' ? PROJECT_MODS : []).map(m => ({id:m.id, label:m.menu || m.label})));
  return `<span class="prod-dots-wrap prod-mod${open ? ' is-open' : ''}" onclick="event.stopPropagation()">
    <button type="button" class="prod-dots" aria-haspopup="menu" aria-expanded="${open}"
      title="Set a modifier on this product" aria-label="Product options"
      onclick="event.stopPropagation();toggleProdMod('${key}')">
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="3.2" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="8" cy="12.8" r="1.3"/></svg>
    </button>
    ${open ? `<div class="prod-mod-menu" role="menu" aria-label="Modifiers">
      <div class="prod-mod-menu-hd">Modifiers</div>
      ${opts.map(m => `<button type="button" class="prod-mod-item${m.id === cur ? ' on' : ''}" role="menuitemradio"
        aria-checked="${m.id === cur}"
        onclick="event.stopPropagation();setProdMod(${t.id},'${esc(o.id)}','${esc(p.id)}','${esc(m.id)}')">
        <span class="tick">&#10003;</span>${esc(m.label)}</button>`).join('')}
      <!-- No reset here. The struck value in the field does it, sitting
           against the number it restores instead of two clicks into a menu. -->
    </div>` : ''}
  </span>`;
}

function productIsPicked(p){
  /* A measurement line has no typed quantity — its quantity is derived — so
     the qty test alone read every one of them as unpicked, which meant they
     never took the selected background the count-based rows get. */
  if(typeof isMeasureLine === 'function' && isMeasureLine(p)){
    return _num(p.measure && p.measure.value) > 0;
  }
  const q = (typeof _parseQtyNum === 'function')
    ? _parseQtyNum(p && p.qty)
    : (parseFloat(String((p && p.qty) || '0').replace(/[^0-9.-]/g,'')) || 0);
  return (q || 0) > 0;
}
function toggleOptionAdded(taskId, optId){
  const t = TASKS.find(x => x.id === taskId); if(!t) return;
  const o = (t.options || []).find(x => x.id === optId); if(!o) return;
  o.added = (o.added === false);
  // Recompute so the task total drops by exactly this option's amount — the
  // flag governs the money, not just what's on screen.
  if(typeof recomputeOptionFromProducts === 'function') recomputeOptionFromProducts(t, o);
  if(typeof renderAll === 'function') renderAll();
}
function addOptionToTask(id){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  if(!t.options) t.options = [];
  t.options.push({
    id: 'opt_' + Math.random().toString(36).slice(2,7),
    name: 'New option',
    description: 'NEW OPTION',
    cost: '$0',
    products: [],
  });
  if(typeof renderAll === 'function') renderAll();
}
function removeOption(id, oid){
  const t = TASKS.find(x => x.id === id); if(!t || !t.options) return;
  // Primary option can't be removed (index 0). Guard.
  const idx = t.options.findIndex(o => o.id === oid);
  if(idx <= 0) return;
  t.options.splice(idx, 1);
  if(typeof renderAll === 'function') renderAll();
}
// ── Cost delta helpers (approved-scope editing only) ─────────────────
// Original values were captured in enterEditMode(true) when the scope was
// already approved. From there, every commit computes the running delta —
// task-level shows as a chip next to the amount, group- and scope-level
// aggregations sum those deltas so the user can see "you're currently
// spending $X more/less than the approved total" live as they type.
function _parseDollars(str){
  if(str == null) return 0;
  const m = String(str).replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}
function _parseQtyNum(str){
  if(str == null) return 0;
  const m = String(str).replace(/,/g,'').match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
}
/* Money carries its cents. Rounding to the dollar was fine while the
   figures were round seeds, but the register, the orders and the line
   maths all compute now — and a column of totals that each lost up to
   fifty cents did not add up to the total under it. */
function _fmtDollars(n){
  const abs = Math.abs(n).toLocaleString('en-US',
    {minimumFractionDigits:2, maximumFractionDigits:2});
  return (n < 0 ? '-' : '') + '$' + abs;
}
/* Any money, from either side: a computed number or a seeded string that
   predates the two-place rule. Used wherever a figure reaches the page, so
   a column can't hold a mix of "$354" and "$1,588.00". */
function _moneyStr(v){
  if(v === null || v === undefined || v === '') return '$0.00';
  return _fmtDollars(typeof v === 'number' ? v : dollars(v));
}
function _fmtDelta(d){
  if(!d) return '';
  const sign = d > 0 ? '+' : '\u2212';
  return sign + '$' + Math.abs(d).toLocaleString('en-US',
    {minimumFractionDigits:2, maximumFractionDigits:2});
}
function originalTaskCost(id){
  const o = __TASK_ORIGINALS[id]; if(!o) return 0;
  return _parseDollars(o.cost);
}
function computeCostDelta(t){
  const o = __TASK_ORIGINALS[t.id]; if(!o) return 0;
  const pDelta = _parseDollars(t.pcost) - _parseDollars(o.pcost);
  const qOld   = _parseQtyNum(o.qty), rOld = _parseDollars(o.rate);
  const qNew   = _parseQtyNum(t.qty), rNew = _parseDollars(t.rate);
  const laborDelta = (qNew * rNew) - (qOld * rOld);
  return pDelta + laborDelta;
}
// SHOP-EDIT VARIANT: gate delta rendering on snapshot presence (which is
// populated at load in work/closeout modes) instead of scopeEditMode — the
// latter is locked to false here since the sidebar is view-only. If a
// snapshot exists for the task, we're in change-order territory and the
// delta chip should surface.
function taskDelta(t){
  if(!__TASK_ORIGINALS[t.id]) return 0;
  /* A delta belongs to a change order under review — draft or submitted.
     Once it's approved the new figure IS the scope, so there is nothing
     left to be over or under and the chip goes. (Approval re-snapshots
     the task, which is what makes that true rather than merely hidden.) */
  if(typeof taskHasAnyChangeOrder === 'function' && !taskHasAnyChangeOrder(t)) return 0;
  return coTaskDelta(t);
}
function groupDelta(items){
  if(!items || !items.length) return 0;
  return items.reduce((s, t) => s + taskDelta(t), 0);
}
function scopeDelta(){
  return TASKS.reduce((s, t) => s + taskDelta(t), 0);
}
/* The chip leads and the total follows, so the figure that matters sits
   on the right edge with the working tucked inside it. In plain ink: a
   change order's difference is the size of the change, not a verdict on
   it, and green for a saving against red for a rise had the document
   arguing with what it was reporting. */
function deltaChipHtml(d){
  if(!d) return '';
  return `<span class="cost-delta is-flat is-lead" title="${
    d > 0 ? 'Over' : 'Under'} approved by ${_fmtDelta(Math.abs(d))}">${_fmtDelta(d)}</span>`;
}
/* Quantity is split into number + unit — the number is editable but the
   unit stays locked (unit changes are a bigger structural decision that
   the sidebar's edit-mode doesn't grant). This helper re-assembles the
   qty string from a new number while preserving the existing unit. */
function parseQty(str){
  const m = String(str||'').match(/^\s*(-?\d+(?:\.\d+)?)\s*(.*)$/);
  if(m) return {num: m[1], unit: m[2].trim()};
  return {num: '', unit: String(str||'').trim()};
}
function commitTaskQtyNum(id, newNum){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  const {unit} = parseQty(t.qty);
  const cleanNum = String(newNum||'').trim();
  t.qty = cleanNum + (unit ? ' ' + unit : '');
}
function cancelEdit(id){ editId=null; editDraft=null; renderSidebar(); }
/* Inline contractor reassignment from the expanded task detail. In normal
   modes this commits directly to TASKS. In change-order mode (Construction
   stage) the edit is staged into a pending change order for admin review —
   TASKS stays untouched until the admin approves. */
function setTaskContractor(id, gc){
  const t = TASKS.find(x=>x.id===id); if(!t) return;
  const prev = t.gc || 'Unassigned';
  const next = gc ? gc : null;
  const nextLabel = next || 'Unassigned';
  if(prev === nextLabel) return;

  if(IS_CHANGE_ORDER){
    // Stage the change instead of applying it. Sidebar re-renders show the pending marker.
    coAddChange({
      type: 'contractor',
      taskId: t.id,
      taskCode: t.code,
      before: prev,
      after: nextLabel,
      label: `Reassign ${t.name} from ${prev} to ${nextLabel}`,
    });
    toast(`Change staged · ${t.name} → ${nextLabel}`);
    return;
  }

  t.gc = next;
  t.flags = t.flags || [];
  if(t.gc) t.flags = t.flags.filter(a => a !== 'unassigned');
  else if(!t.flags.includes('unassigned')) t.flags.push('unassigned');
  toast(`${t.name} · reassigned to ${nextLabel}`);
  renderSidebar();
  if(workMode==='shop' || workMode==='artifact') renderWork();
}
function saveEdit(id){
  const t=TASKS.find(x=>x.id===id); if(!t||!editDraft) return;
  t.status=editDraft.status;
  t.name=editDraft.name;
  t.desc=editDraft.desc;
  t.opt=editDraft.opt;
  t.gc=editDraft.gc?editDraft.gc:null;
  t.product=editDraft.product;
  t.pcost=editDraft.pcost;
  t.qty=editDraft.qty;
  t.rate=editDraft.rate;
  t.cost=editDraft.cost;
  t.mods=[...(editDraft.mods||[])];
  // auto-resolve flags the edit fixes
  if(t.gc) t.flags=(t.flags||[]).filter(a=>a!=='unassigned');
  if(t.product && !/not selected/i.test(t.product)) t.flags=(t.flags||[]).filter(a=>a!=='missing');
  editId=null; editDraft=null;
  toast(`${t.name} updated`);
  renderAll();
}
/* resolve a system flag */
function resolveFlag(id,a){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  t.flags=(t.flags||[]).filter(x=>x!==a);
  toast(`${tagInfo(a).label} resolved`);
  renderAll();
}
/* toggle a modifier in the edit draft */
/* Task modifiers. PROJECT_MODS is a short list of financial treatments
   ('Resident', 'Deferred') and t.mods is an array, so this keeps
   the array shape — writing [] or [id] — rather than swapping the model for a
   scalar. That leaves the chips, filters and taskKeys() reading it exactly as
   they did; a task simply never carries more than one from this control. */
function setTaskMod(id, mid){
  const t = TASKS.find(x => x.id === id); if(!t) return;
  t.mods = mid ? [mid] : [];
  if(typeof renderAll === 'function') renderAll();
}
function toggleDraftMod(mid){
  if(!editDraft) return;
  editDraft.mods=editDraft.mods||[];
  const i=editDraft.mods.indexOf(mid);
  if(i>=0) editDraft.mods.splice(i,1); else editDraft.mods.push(mid);
  renderSidebar();
}
/* remove a modifier directly (view mode) */
function removeMod(id,mid){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  t.mods=(t.mods||[]).filter(x=>x!==mid);
  toast(`${tagInfo(mid).label} removed`);
  renderAll();
}
/* quick-add modifier popover (view mode) */
let modAddFor=null;
function openModAdd(id,btn){
  modAddFor=id;
  closeModAdd();
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  const avail=PROJECT_MODS.filter(m=>!(t.mods||[]).includes(m.id));
  const pop=document.createElement('div');
  pop.className='mod-pop'; pop.id='modPop';
  pop.onclick=e=>e.stopPropagation();
  pop.innerHTML=`<div class="mod-pop-head">Add modifier</div>`+
    (avail.length?avail.map(m=>`<button class="mod-pop-opt" onclick="addMod(${id},'${m.id}')">
        ${m.label}<span class="mk">${m.kind==='financial'?'Financial':'Display'}</span></button>`).join('')
      :`<div class="mod-pop-empty">All project modifiers applied</div>`)+
    `<div class="mod-pop-foot">${(PROJECT_MODS.length)}/5 project modifiers</div>`;
  document.body.appendChild(pop);
  const r=btn.getBoundingClientRect();
  pop.style.top=(r.bottom+6)+'px';
  pop.style.left=Math.min(r.left, window.innerWidth-pop.offsetWidth-12)+'px';
}
function addMod(id,mid){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  t.mods=t.mods||[];
  if(!t.mods.includes(mid)) t.mods.push(mid);
  closeModAdd();
  toast(`${tagInfo(mid).label} added`);
  renderAll();
}
function closeModAdd(){ const p=document.getElementById('modPop'); if(p) p.remove(); }
document.addEventListener('click',()=>closeModAdd());
document.addEventListener('click',()=>{ if(typeof tsClose === 'function') tsClose(); });
/* Scrolling the rail would leave the menu floating beside nothing. */
window.addEventListener('scroll',()=>{ if(typeof tsClose === 'function') tsClose(); }, true);
window.addEventListener('resize',()=>{ if(typeof tsClose === 'function') tsClose(); });
document.addEventListener('click',()=>{
  if(typeof REEL_WALK_OPEN !== 'undefined' && REEL_WALK_OPEN) _reelCloseWalkMenus();
});
// Outside click closes the product-modifier menu, like every other menu here.
document.addEventListener('click',()=>{ if(typeof closeProdMod==='function') closeProdMod(); });
document.addEventListener('click',()=>{ if(typeof closeSbMenu==='function') closeSbMenu(); });

/* ── Per-product modifier checklist (kebab menu on each option's product
   row) ── Unlike the single-pick task-level popover above, this one is a
   checklist: every click toggles a modifier and re-renders the popover in
   place so the user can apply more than one without reopening it. Closes
   on the next outside click, same as the task-level popover. */
let modAddForProduct=null; // {taskId, optId, prodId} of the currently-open popover
function _findProduct(taskId, optId, prodId){
  const t=TASKS.find(x=>x.id===taskId); if(!t) return {};
  const opt=(t.options||[]).find(o=>o.id===optId); if(!opt) return {t};
  const p=(opt.products||[]).find(x=>x.id===prodId); if(!p) return {t, opt};
  return {t, opt, p};
}
function _productModPopHtml(p){
  const applied = new Set(p.mods||[]);
  const rows = PROJECT_MODS.map(m => {
    const on = applied.has(m.id);
    return `<button class="mod-pop-opt${on?' is-on':''}" onclick="event.stopPropagation();toggleProductMod(${modAddForProduct.taskId},'${modAddForProduct.optId}','${modAddForProduct.prodId}','${m.id}')">
      <span class="mod-pop-opt-l"><span class="mod-pop-ck">${on?'<svg viewBox="0 0 12 12" fill="none"><path d="M2.5 6.5l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>':''}</span>${esc(m.label)}</span>
      <span class="mk">${m.kind==='financial'?'Financial':'Display'}</span>
    </button>`;
  }).join('');
  return `<div class="mod-pop-head">Modifiers</div>${rows}<div class="mod-pop-foot">Select any that apply</div>`;
}
function openProductModAdd(taskId, optId, prodId, btn){
  closeModAdd(); closeProductModAdd();
  modAddForProduct={taskId, optId, prodId};
  const {p}=_findProduct(taskId, optId, prodId); if(!p) return;
  const pop=document.createElement('div');
  pop.className='mod-pop'; pop.id='prodModPop';
  pop.onclick=e=>e.stopPropagation();
  pop.innerHTML=_productModPopHtml(p);
  document.body.appendChild(pop);
  const r=btn.getBoundingClientRect();
  pop.style.top=(r.bottom+6)+'px';
  pop.style.left=Math.min(r.left, window.innerWidth-pop.offsetWidth-12)+'px';
}
function toggleProductMod(taskId, optId, prodId, modId){
  const {t, p}=_findProduct(taskId, optId, prodId); if(!t || !p) return;
  if(!Array.isArray(p.mods)) p.mods=[];
  const i=p.mods.indexOf(modId);
  if(i>=0) p.mods.splice(i,1); else p.mods.push(modId);
  renderAll();
  const pop=document.getElementById('prodModPop');
  if(pop) pop.innerHTML=_productModPopHtml(p);
}
function closeProductModAdd(){ modAddForProduct=null; const p=document.getElementById('prodModPop'); if(p) p.remove(); }
document.addEventListener('click',()=>closeProductModAdd());


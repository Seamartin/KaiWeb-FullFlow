/* ── Row actions ─────────────────────────────────────────────────────
   One menu open at a time, keyed by task. Delete asks a second time inside
   the menu rather than in a browser dialog — same two-step the task card and
   the group action use, and it keeps a destructive choice on the surface
   that raised it. */
/* The row opens the task, but it now contains real controls — the files count
   and the actions menu. Those call stopPropagation, and this guard backs it
   up: any click that started inside a control is the control's, not the
   row's. Same closest() shape as onScopeBarClick, and it holds even if a
   handler somewhere re-dispatches or a child forgets to stop the event. */
function pgdRowOpen(e, id, fn){
  if(!e) return;
  // First pass: the click started inside a control.
  if(e.target && e.target.closest &&
     e.target.closest('.pgd-tk-files, .se-modal, .se-modal-scrim')) return;
  // The cell is a sibling of the row now, so look in the wrapper.
  const row = e.currentTarget;
  const wrap = row && row.parentElement ? row.parentElement : null;
  const go = (typeof window !== 'undefined') ? window[fn] : null;
  if(typeof go === 'function') go(id);
}
/* ── Flagged tasks can't be signed off ────────────────────────────────
   Same flag set the gutter marker and the sort use: something wrong with an
   otherwise specified task. A missing contractor isn't one of these — it's
   incompleteness, not a problem, and it blocks nothing. Edit requests used to
   be in this set; that feature is gone. */
function _pgdFlagLabels(t){
  const keys = (typeof taskKeys === 'function') ? taskKeys(t) : [];
  const list = ['oos','co_open'].filter(k => keys.includes(k));
  return list.map(k => (typeof tagInfo === 'function' ? (tagInfo(k).label || k) : k));
}
function pgdCloseFlagBlock(){
  document.querySelectorAll('.pgd-flagblock').forEach(n => n.remove());
}
/* Built and appended rather than rendered: three different surfaces raise it,
   none of them owns it, and it survives the re-render each of them triggers. */
function pgdShowFlagBlock(tasks){
  pgdCloseFlagBlock();
  if(!tasks || !tasks.length) return;
  const verb = (typeof approveDoneLabel === 'function') ? approveDoneLabel().toLowerCase() : 'approved';
  const many = tasks.length > 1;
  const rows = tasks.map(t =>
    `<li><span class="pgd-fb-task">${esc(t.name)}</span>
       <span class="pgd-fb-flags">${esc(_pgdFlagLabels(t).join(', ') || 'Needs attention')}</span></li>`).join('');
  const wrap = document.createElement('div');
  wrap.className = 'pgd-flagblock';
  wrap.innerHTML = `<div class="se-modal-scrim open" onclick="pgdCloseFlagBlock()"></div>
    <div class="se-modal open pgd-fb-modal" role="dialog" aria-modal="true" aria-label="Cannot approve">
      <div class="se-modal-cap">Action blocked</div>
      <div class="se-modal-title">${many ? `${tasks.length} tasks have open flags` : 'This task has an open flag'}</div>
      <div class="se-modal-body">
        Nothing can be marked ${verb} while there's an unresolved flag on it.
        Clear ${many ? 'these' : 'this'} first, then try again.
        <ul class="pgd-fb-list">${rows}</ul>
      </div>
      <div class="se-modal-actions">
        <button class="se-btn se-btn-primary" onclick="pgdCloseFlagBlock()">Got it</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);
}
/* The three entry points. Each returns true when it has blocked, so the
   caller can bail. */
function pgdBlockIfFlagged(id){
  const t = TASKS.find(x => x.id === id);
  if(!t || !_pgdTaskIsFlagged(t)) return false;
  pgdShowFlagBlock([t]);
  return true;
}
function pgdBlockGroupIfFlagged(key){
  const groups = groupTasks(typeof visibleTasks === 'function' ? visibleTasks() : TASKS);
  const g = groups.find(x => x.key === key);
  if(!g) return false;
  // Only the ones that would actually be swept up — already-approved tasks
  // aren't being decided again.
  const blocked = g.items.filter(t => !approved.has(t.id) && _pgdTaskIsFlagged(t));
  if(!blocked.length) return false;
  pgdShowFlagBlock(blocked);
  return true;
}

/* The row's ⋮ menu is gone. It held task approval, closeout sign-off,
   change-order approval and delete; approval now lives in the decision
   control on the sidebar row, and the change-order approve is still on the
   task header. Its state, its handlers and the delete modal it opened went
   with it — nothing else could reach them. */
/* Photo and note counts for the row. Opens the notes drawer — the drawer is
   notes-only now, and the photo half of the count is reached from the photo
   row's "View all" or its gear instead. */
/* Photos only. The note count moved into the row itself — the notes are
   written out under the line items now — so a second number counting the
   same things was the row telling you twice. */
/* Two counts, one column. A task's photos and its notes are the same kind
   of fact — what has been gathered about this row — and each was too thin
   to earn a column of its own. The header carries both glyphs above them
   so the pair reads as photos over notes without a word of label. */
/* Two counts, two destinations. They sat in one button that opened the
   notes drawer, so clicking the photo figure took you to the notes — the
   number you pressed and the thing you got were different. Each half now
   opens what it counts: photos in the Media pane beside the table, notes
   in the drawer. */
function _pgdRowFilesHtml(t){
  const {photos} = _pgdRowCounts(t);
  const notes = (typeof _taskNotePool === 'function') ? _taskNotePool(t).length : 0;
  const nm = esc(t.name || 'this task');
  return `<span class="pgd-tk-files"
    ><button type="button" class="pgd-tk-ct${photos ? '' : ' is-none'}"
      data-tiptxt="${photos} photo${photos === 1 ? '' : 's'} \u00b7 open in Media"
      onclick="event.stopPropagation();taskToMedia(${t.id})"
      aria-label="${photos} photo${photos === 1 ? '' : 's'} on ${nm}">${photos}</button
    ><i>/</i><button type="button" class="pgd-tk-ct${notes ? '' : ' is-none'}"
      data-tiptxt="${notes} note${notes === 1 ? '' : 's'} \u00b7 open in notes"
      onclick="event.stopPropagation();openDrawer(${t.id},'notes')"
      aria-label="${notes} note${notes === 1 ? '' : 's'} on ${nm}">${notes}</button></span>`;
}

/* ── Line items on a scope / group row ───────────────────────────────
   A task carries several products now, each with its own modifier, and
   every line is either material or labor. One product per task was the
   shape this table was built on, so the Product column retires: the line
   item IS the product, and it takes the wide column with the task name
   as its parent.

   Read off the same place the editor reads — the added options' picked
   products — so the row and the card can't disagree. */
/* The suppliers' own marks, supplied by the team and inlined so the file
   stays self-contained. Each is already in the app's midtone, so nothing
   here recolours them — they drop into the square at whatever size it is.
   Add a supplier by putting its mark here under the name the data uses. */
const PGD_SUP_LOGOS = {
  'The Home Depot': 'data:image/png;base64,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',
  "Lowe's":         'data:image/png;base64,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',
};
/* One resolver for the whole app, so the editor and the document never
   name different suppliers for the same line. A product can declare its
   own; the demo products don't, so the fallback is derived from the SKU
   - stable across renders, and mixed enough that the column shows what
   it is for rather than the same mark fourteen times. */
const PGD_SUP_FALLBACK = ['The Home Depot'];
function _pgdSupOf(l){
  const p = l && l.p;
  const named = p && (p.sup || p.supplier);
  if(named) return named;
  const key = String((p && (p.sku || p.product)) || '');
  let h = 0;
  for(let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return PGD_SUP_FALLBACK[h % PGD_SUP_FALLBACK.length];
}
function _pgdSupHtml(l){
  const sup = _pgdSupOf(l);
  const logo = PGD_SUP_LOGOS[sup];
  const ini = String(sup).replace(/^the\s+/i, '').split(/\s+/)
    .map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  return `<span class="sup-sq" title="${esc(sup)}">${logo
    ? `<img src="${esc(logo)}" alt="${esc(sup)}">`
    : esc(ini)}</span>`;
}
function _pgdTaskLines(t){
  const opts = (typeof taskOptions === 'function') ? taskOptions(t) : (t.options || []);
  const out = [];
  opts.forEach(o => {
    if(typeof optionIsAdded === 'function' && !optionIsAdded(o)) return;
    (o.products || []).forEach(p => {
      if(typeof productIsPicked === 'function' && !productIsPicked(p)) return;
      const lab = p.isLabor === true || (!p.sku && p.isLabor !== false && p.product === 'Labor');
      const qn = (typeof effectiveQty === 'function') ? effectiveQty(p)
        : ((typeof _parseQtyNum === 'function') ? _parseQtyNum(p.qty) : 0);
      out.push({
        p, oid: o.id, lab,
        forProd: p.for || '',
        name: p.product || (lab ? 'Labor' : 'Untitled item'),
        sku:  p.sku || '',
        mod:  (p.mods || [])[0] || '',
        qty:  qn,
        up:   _num(lab ? p.labor : p.parts),
        amt:  (typeof productLineTotal === 'function') ? productLineTotal(p) : 0,
      });
    });
  });
  return _pgdOrderLines(out);
}
/* Each product, then the labour billed against it. The products used to
   run first and the labour after, which put the fitting three rows below
   the thing being fitted and left the reader pairing them up by name —
   on a task with six lines that is six names to match across a gap.
   Labour that names no product keeps to the end, where it reads as the
   task's own rather than any one line's. */
function _pgdOrderLines(lines){
  const labour = lines.filter(l => l.lab);
  const taken = new Set();
  const out = [];
  lines.filter(l => !l.lab).forEach(l => {
    out.push(l);
    labour.forEach((x, i) => {
      if(!taken.has(i) && x.forProd && x.forProd === l.name){ taken.add(i); out.push(x); }
    });
  });
  labour.forEach((x, i) => { if(!taken.has(i)) out.push(x); });
  return out;
}
/* One figure when every line agrees, a range when they don't — a collapsed
   row must never quietly report one line's number as the whole task's. */
/* One figure when the task has one, and an em-dash when it has several.
   "14-28" invited the reader to treat two numbers as the ends of one
   measurement, when they are the quantity of a cabinet and the quantity
   of a hinge set — different things, in different units, that do not
   span anything. The dash is the same placeholder this table already
   uses for a value it does not have, the count of products is stated
   beside the name, and the figures themselves are one click away. The
   Amount column keeps its number: that one genuinely sums. */
function _pgdLineRange(lines, key, fmt){
  const v = lines.map(l => l[key]).filter(x => x > 0);
  if(!v.length) return '';
  const lo = Math.min(...v), hi = Math.max(...v);
  if(lo !== hi) return '\u2014';
  const cents = v.some(x => x % 1);
  return fmt(lo, cents);
}
function _pgdFmtQty(n){
  return (Math.round(n * 100) / 100).toLocaleString('en-US');
}
/* `cents` is kept for callers that still pass it — every figure shows two
   places now, so a unit price and the range it sits in can no longer
   disagree about precision. */
function _pgdFmtUnit(n, cents){
  void cents;
  return '$' + n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
}
/* Parts and Labor lead the line's own name rather than holding a column of
   their own. It was a column that repeated one of two words down the page
   and said nothing on a closed row — as a prefix it sits where it is read,
   with the thing it describes, and costs the table no width at all.

   A labour line is already named "Labor", so the prefix would say it twice;
   there the prefix is the whole name. */
/* An elbow in the supplier's slot. A labour line is labour ON the product
   directly above it, and in a column where every other row opens with a
   supplier mark the labour rows were the ones with nothing there — which
   read as missing rather than as attached. The turn says where the line
   belongs, in the place the eye is already going. */
function _pgdLabTie(){
  return `<span class="pgd-lab-tie" aria-hidden="true"><svg viewBox="0 0 12 12"
    fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"
    stroke-linejoin="round"><path d="M3 1.5v5.2a1.3 1.3 0 0 0 1.3 1.3H9"/><path d="M7.2 6.2 9 8l-1.8 1.8"/></svg></span>`;
}
function _pgdLineName(l){
  const nm = esc(l.name);
  if(l.lab && /^labou?r$/i.test((l.name || '').trim()))
    return `<span class="pgd-ty is-lab">${_pgdLabTie()}Labor</span>`;
  return `<span class="pgd-ty${l.lab ? ' is-lab' : ''}">${
    l.lab ? _pgdLabTie() + 'Labor' : _pgdSupHtml(l)}</span>${nm}`;
}
/* The products a closed row holds, read the same way the modifiers are:
   the first one, then a count of the rest. Labour lines aren't products and
   are named "Labor" to a one, so the Type column speaks for them. */
function _pgdProdRoll(lines){
  const ps = lines.filter(l => !l.lab).map(l => l.name);
  if(!ps.length) return '';
  /* No character budget — the cell ellipsises to whatever width the column
     actually has, and the count stays pinned beside it rather than being
     the first thing cut off. */
  return `<span class="pgd-tk-prodroll" data-tiptxt="${esc(ps.join(', '))}"><span class="nm">${
    esc(ps[0])}</span>${ps.length > 1 ? `<b>+${ps.length - 1}</b>` : ''}</span>`;
}
/* Modifiers roll up to the distinct set — first as a tag, the rest as a
   count, so the cell says there is also something else on this task. */
function _pgdModRoll(lines){
  const seen = [];
  lines.forEach(l => { if(l.mod && seen.indexOf(l.mod) === -1) seen.push(l.mod); });
  /* Nothing, not a dash. The dash means "several different values" in the
     Qty and Price columns two cells over; spending it on "empty" as well
     makes the reader decode which of the two they are looking at. An
     empty cell already says empty. */
  if(!seen.length) return '';
  /* The full name, not the short tag: "Resident" on its own doesn't say
     responsible, and the filter menu this is scanned against spells it out.
     The cell ellipsises and the tooltip carries the rest. */
  const inf = (typeof tagInfo === 'function') ? tagInfo(seen[0]) : null;
  const lbl = inf ? (inf.menu || inf.label) : seen[0];
  return `<span class="pgd-modtag" data-tiptxt="${esc(seen.map(m => {
    const i = (typeof tagInfo === 'function') ? tagInfo(m) : null;
    return i ? (i.menu || i.label) : m; }).join(', '))}">${esc(lbl)}</span>`
    + (seen.length > 1 ? `<span class="pgd-modmore">+${seen.length - 1}</span>` : '');
}

/* One line item, as a row under its task. Clicking the product name opens
   the same product drawer the task card opens; a labour line has no SKU
   and nothing to inspect, so it stays plain. */
/* Field changes — contractor, name, option, description — lead the task's
   lines, because they are changes to the task itself rather than to
   anything in the table below. Same shape as a changed line: what was
   agreed, struck, then what is proposed. */
function _coFieldRowsHtml(d){
  if(!d) return '';
  const rows = [];
  /* No row for "this whole task is new" or "this whole task goes". The
     bar at the head of the task already names which of the two it is,
     and the page says the rest: a new task has no struck original under
     any of its lines, and a removal is struck from top to bottom. */
  /* An empty before is a real state, not a missing value — the task had
     no contractor. Saying so beats an em dash the reader has to decode. */
  const _wasWord = (f) => f.before || (f.f === 'gc' ? 'Unassigned' : 'Empty');
  d.fields.forEach(f => rows.push(`<div class="co-fld">
    <span class="co-tag">${esc(f.label)}</span>
    <span class="co-fld-v"><s>${esc(_wasWord(f))}</s>
      <i class="co-arrow" aria-hidden="true">→</i>
      <b>${esc(f.after || '—')}</b></span></div>`));
  return rows.join('');
}
/* tone: 'was' strikes the row through as the approved original, 'now'
   marks it as what is proposed in its place. tag names the change. The
   pair reads top-to-bottom — what was agreed, then what is being asked
   for — rather than side by side, because the line table is already
   eight columns wide and a before/after split would halve every one. */
function _pgdLineRowHtml(t, l, tone, tag){
  const nm = esc(l.name);
  const body = _pgdLineName(l);
  const nav = (!l.lab && l.sku && !tone)
    ? `<span class="pgd-ln-nav" onclick="event.stopPropagation();openFly(${t.id},'${esc(l.sku)}',event)"
        title="View product details">${body}</span>`
    : `<span class="pgd-ln-flat">${body}</span>`;
  /* The product name sits in the Task column now, indented under the task
     it belongs to — which is the relationship, and the reason the Product
     column could go. The change-order tag rides with it rather than
     claiming a cell of its own. */
  /* A task staged for removal takes its lines with it, so they are struck
     with it rather than sitting live underneath a struck name. */
  const _gone = (tone === 'gone')
    || (typeof __CO_REMOVED !== 'undefined' && t && __CO_REMOVED.has(t.id));
  return `<div class="pgd-tk-line${_gone ? ' is-gone' : ''}${
    tone && tone !== 'gone' ? ' co-' + tone : ''}">
    ${/* The mark goes on the line only when the line is what is being
          removed. On a task that is going whole, the task row carries it
          and repeating it down every line says nothing further. */ ''}
    <span class="pgd-ln-nm">${tone === 'gone' ? _icoGone() : ''}${
      tag ? `<span class="co-tag${tone === 'was' ? ' is-was' : ''}">${esc(tag)}</span>` : ''}${nav}</span>
    <span class="pgd-tk-mod">${l.mod
      ? (() => { const i = (typeof tagInfo === 'function') ? tagInfo(l.mod) : null;
                 const x = i ? (i.menu || i.label) : l.mod;
                 return `<span class="pgd-modtag" title="${esc(x)}">${esc(x)}</span>`; })()
      : ''}</span>
    <span></span>
    <span></span>
    <span class="pgd-tk-qty">${l.qty ? esc(_pgdFmtQty(l.qty)) : ''}</span>
    <span class="pgd-tk-rate">${l.up ? esc(_pgdFmtUnit(l.up)) : ''}</span>
    <span class="pgd-tk-cost">${esc(_fmtDollars(l.amt || 0))}</span>
  </div>`;
}

function _pgdTaskHeadHtml(){
  /* No Status column. The pill sits inside the Task cell now, left of the
     name and right of any flag, so the row reads state → what it is rather
     than jumping a column to find out. */
  /* No Product column either. A task carries several products now, so the
     cell could only ever show the first one and a count — and the moment
     you open the row, every one of them is written out underneath the task
     name in full. The column was a worse copy of what is one click away,
     and it was taking a third of the table's width to be it. Closed, the
     Task column gets that width back. */
  return `<div class="pgd-tk-head">
    <span>Task</span>
    <span>Modifier</span>
    <span>Contractor</span>
    <span class="num"><span class="files-lgd"
      ><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5h2.4l1-1.6h5.2l1 1.6H14v8H2z"/><circle cx="8" cy="8.4" r="2.2"/></svg
      ><i>/</i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5h7.5L13 5v8.5H3z"/><path d="M5.2 6.6h5.6M5.2 9.2h5.6M5.2 11.8h3.4"/></svg
      ></span></span>
    <span class="num">Qty</span>
    <span class="num">Unit price</span>
    <span class="num">Amount</span>
  </div>`;
}

/* Row status. Approval comes first — a task is Pending until someone reviews
   it, Reviewed until it's approved, Approved after that. Once the scope is in
   construction approval is settled, so the column switches to the work status
   instead. Deliberately not _pgdTaskStatusMeta: that one answers "what does
   this task's pill say at this stage", which mixes the two ladders together,
   and it surfaced "Missing details" — a draft concern that doesn't belong in
   a row this detailed. */
/* How far along a task is, independent of whether anyone has decided on it.
   Commercial detail (contractor, modifier, product, cost) is what makes a
   task ready to price; photos and notes alone mean someone has started. */
function _pgdRowCounts(t){
  const photos = (typeof PHOTOS !== 'undefined' && PHOTOS)
    ? PHOTOS.filter(p => p.kind === 'task' && p.task === t.code).length
    : (t.photos || 0);
  const seeded = (typeof taskNotes === 'function') ? (taskNotes(t) || []).length : (t.notes || 0);
  const mine = (typeof USER_NOTES !== 'undefined' && USER_NOTES[t.id]) ? USER_NOTES[t.id].length : 0;
  return {photos, notes: seeded + mine};
}
/* A product wrapped in parentheses is a note about the absence of one —
   "(not selected)", "(selection at walkthrough)", "(design pending : …)".
   One test rather than a list, so a new placeholder phrasing can't slip
   through and read as a real product. */
function _pgdHasProduct(t){
  return !!(t && t.product && !/^\s*\(/.test(t.product));
}
function _pgdRowCompleteness(t){
  // Ready means the task can be priced: it names a product or carries a cost.
  // A contractor on its own isn't enough — Interior Doors has one and nothing
  // else, and reading that as ready let it show up as Reviewed at step 4.
  const hasCost = (typeof dollars === 'function') ? dollars(t.cost) > 0 : false;
  if(_pgdHasProduct(t) || hasCost) return 'ready';
  const {photos, notes} = _pgdRowCounts(t);
  /* Anything touched — a photo, a note, a contractor, a modifier — is a
     draft. "Started" used to sit between empty and priced, but it read as a
     third state where there are really two: nothing in it, or something in
     it. Draft covers both halves of "something", priced or not. */
  if(photos || notes || t.gc || (t.mods || []).length) return 'ready';
  return 'empty';
}
const _PGD_COMPLETENESS = {
  /* "Empty" over "New": it describes the task's contents rather than its age,
     which is what the row is reporting — a task can sit here for weeks. */
  empty:   {label:'Empty',   cls:'s-empty'},
  // Step 2. A fully specified task that hasn't been submitted yet: it is a
  // draft. Class stays s-ready — distinct fill from the approval s-pending.
  ready:   {label:'Draft',   cls:'s-ready'},
};

/* The review ladder. "Scoped" is the resting state a task arrives in and
   holds until someone acts on it, so it names the task rather than naming
   the reviewer's queue. Steps 3 and 4 both read from this map: the state is
   identical in both, only the person looking at it changes. */
const _PGD_APPROVAL = {
  /* The chart has one state before approval, not three. A task in front of
     a reviewer is still a draft — "has some information but not yet
     approved" — so pending and reviewed both resolve to Draft and the only
     thing that changes is whether it has been approved. */
  pending:  {label:'Draft',    cls:'s-ready'},
  reviewed: {label:'Draft',    cls:'s-ready'},
  approved: {label:'Approved', cls:'s-complete'},
};
function _pgdRowStatusMeta(t){
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  if(mode === 'work' || mode === 'closeout' || mode === 'closeout-approved'){
    /* Closeout is a review: it signs off task by task. An un-signed-off task
       there is waiting on a decision, so it reads Pending rather than
       Completed — Completed is a claim about the work, and at closeout the
       open question is whether anyone accepts it. Complete belongs to
       closeout-approved, where the sign-off has happened and every task is
       marked complete at once. */
    if(mode === 'closeout'){
      return approved.has(t.id) ? _PGD_APPROVAL.approved : _PGD_APPROVAL.pending;
    }
    let key;
    if(t.editRequested)                              key = 'needs_rework';
    else if(approved.has(t.id))                      key = 'complete';
    else if(t.status === 'in_review')                key = 'needs_rework';
    else if(STATUS[t.status] && t.status !== 'pending') key = t.status;
    // 'pending' is a review-era status — it says nothing about the work. A
    // task carrying it into construction is under way if it has a contractor,
    // product and price, and hasn't started if it doesn't. The old mapping
    // sent all of them to Not started, so Countertops and Backsplash read as
    // untouched despite being fully specified. The 'missing' flag used to
    // force the same thing and is gone with it: completeness is computed now,
    // not flagged.
    else key = (_pgdRowCompleteness(t) === 'ready') ? 'in_progress' : 'not_started';
    return STATUS[key];
  }
  const atApproval = mode === 'review'
    && typeof STAGE_ID !== 'undefined' && STAGE_ID === 'awaiting-pub';
  if(atApproval){
    if(approved.has(t.id)) return _PGD_APPROVAL.approved;
    // What step 3 actually decided. This used to infer it from whether the
    // task had a product and a price, so a task nobody had looked at still
    // read Reviewed — and there was nothing left for step 4 to do.
    return reviewed.has(t.id) ? _PGD_APPROVAL.reviewed : _PGD_APPROVAL.pending;
  }
  if(mode === 'review') return reviewed.has(t.id) ? _PGD_APPROVAL.reviewed : _PGD_APPROVAL.pending;
  // Draft: nothing has been decided yet, so the column reports how far
  // along the task is instead of printing PENDING on every row.
  return _PGD_COMPLETENESS[_pgdRowCompleteness(t)];
}
/* Where a task sits in the group page's running order. Lower ranks first.

   Status is the primary key: every task of one status sits with the others,
   in an unbroken band. Flags order rows *within* a band rather than forming
   one of their own — a flagged In progress task belongs at the top of the In
   progress rows, not above the Not started ones. Rank is band*10 + 0|1, so
   the two keys can't interleave. */
/* Something wrong with an otherwise specified task: a product out of stock, or
   unsubmitted change-order edits. Deliberately not the missing-contractor key,
   which every unfinished task carries. */
/* The one list of what counts as a flag. It was written out twice — here and
   in _taskFlagKeys — so adding no_gc to one left the other disagreeing, and
   the marker asked "is this flagged?" of a function that said no. */
const FLAG_KEYS = ['no_gc','oos','co_open'];
function _pgdTaskIsFlagged(t){
  /* An empty task never flags. Nothing has been filled in yet, so "no
     contractor" is a description of a blank line rather than a problem with
     it — the Empty pill already says exactly that, and a flag beside it
     spent the row's loudest mark restating it. A flag should mean something
     went wrong, not that work hasn't started. */
  const meta = (typeof _pgdRowStatusMeta === 'function') ? _pgdRowStatusMeta(t) : null;
  if(meta && meta.cls === 's-empty') return false;
  const keys = (typeof taskKeys === 'function') ? taskKeys(t) : [];
  return FLAG_KEYS.some(k => keys.includes(k));
}
/* One definition of the flag mark and of what earns it. The sidebar row and
   the group table's gutter both draw the same marker, so the artwork and the
   flag set live here rather than being pasted at each call site — they were
   already drifting once. */
/* An outlined triangle: the sign a task on the live scope is carrying a
   change order somebody has not decided on yet. Outlined rather than
   filled because it marks a question, not a fault, and the scope is
   still the document the job runs on while that question is open. */
/* Removal, as a mark. The triangle above says "a change order is open on
   this"; this says the change order is taking the thing away, which is
   the one kind of change the row cannot show by printing a new value —
   there is no new value. Circle and slash, the same glyph every interface
   has used for "not this" since road signs. */
function _icoGone(){
  return `<span class="ico-gone" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none"
    stroke="currentColor" stroke-width="1.4" stroke-linecap="round"
    ><circle cx="8" cy="8" r="5.9"/><path d="M3.8 12.2 12.2 3.8"/></svg></span>`;
}
function _icoCoPending(){
  /* Solid. An outlined triangle at 12px reads as a shape; filled, it
     reads as a warning at a glance, which is the whole job of the mark. */
  return `<svg viewBox="0 0 14 14" fill="currentColor" stroke="none"
    aria-hidden="true"><path d="M7 1.4 13.4 12.6H.6L7 1.4Z"/></svg>`;
}
function _coPendingHtml(t){
  /* Not inside the change order itself. There every task is a changed
     task and the document already prints the diff, so a mark on every
     row would say the one thing the reader already knows. This is for
     the SCOPE — the document the job runs on while the question is
     open — where the changed tasks are the minority and finding them is
     the point. */
  if(typeof _CO_DOC !== 'undefined' && _CO_DOC) return '';
  const open = (typeof taskHasAnyChangeOrder === 'function') && taskHasAnyChangeOrder(t);
  if(!open) return '';
  return `<span class="co-pend" title="A change order on this task is waiting on a decision"
    >${_icoCoPending()}<i>Pending change order</i></span>`;
}
function _flagIconSvg(){
  return '<svg viewBox="-1.6 -1.6 25.2 29.2" aria-hidden="true">'
    + '<path d="M0.5 0V26"/><path d="M20.5 9.63135L0.5 17V1L20.5 9.63135Z"/></svg>';
}
function _taskFlagKeys(t){
  if(!t || !_pgdTaskIsFlagged(t)) return [];
  return (typeof taskKeys === 'function' ? taskKeys(t) : [])
    .filter(k => FLAG_KEYS.includes(k));
}
/* Named rather than "needs attention": the label is the whole point of the
   marker, and tagInfo already holds the wording the filter dropdown uses. */
function _taskFlagTitle(t){
  const keys = _taskFlagKeys(t)
    .map(k => (typeof tagInfo === 'function' ? tagInfo(k).label : k));
  /* Nobody is going to build it until it has a contractor, so an unassigned
     task is flagged whatever else is or is not true about it. */
  if(t && !t.gc) keys.unshift('Unassigned');
  return keys.join(', ');
}
/* `cls` lets each surface size the mark to its own type without a second
   copy of the SVG. Returns '' for a clean task, so it drops out inline. */
/* "Media added": this task has frames on it that came out of a video.
   Sits in the same gutter as the flag, left of the name, because it answers
   the same kind of question — something about this row wants your eye —
   and the two are read in one pass rather than two.

   Task level only. Nothing at the group level carries this now that frames
   file to tasks; a group bar shows it only by containing a task that does.

   Permanent until submit, then cleared. It marks the media rather than the
   task, so it can't ride on the status pill — a task with frames and a
   price is Scoped exactly like one a person wrote. */
function mediaAddedTasks(){
  if(typeof PHOTOS === 'undefined') return new Set();
  /* addedAt is the test, not source. Every task in the scope carries stills
     from the Step 1 walkthrough, so "has video-sourced media" would match
     everything and mark nothing. What the filter is for is media that
     arrived in this cycle — which is also why it can clear on submit. */
  return new Set(PHOTOS.filter(p => p.source === 'video' && p.kind === 'task' && p.task && p.addedAt)
                       .map(p => p.task));
}
function taskHasMediaAdded(t){
  return !!(t && t.code && mediaAddedTasks().has(t.code));
}
function mediaMarkHtml(t, cls){
  /* Off. The flag beside it already says the row was touched by a run, and
     a video glyph next to it made two marks for one event — the banner on
     the task is where the difference between them is explained. */
  return '';
}


/* Blue when every reason this row is flagged is an AI update, red the moment
   one of them is a real problem. Unassigned counts as a problem even though it
   is not in FLAG_KEYS — _taskFlagTitle already pushes it onto the front. */
function _taskFlagIsInfo(t){
  if(t && !t.gc) return false;
  const keys = _taskFlagKeys(t);
  return false;   // AI updates no longer flag a task, so nothing is info-toned
}
function flagMarkHtml(t, cls){
  const label = _taskFlagTitle(t);
  if(!label) return '';
  const tone = _taskFlagIsInfo(t) ? ' is-info' : '';
  return `<span class="${cls || 'pgd-tk-flag'}${tone}" data-tiptxt="${esc(label)}">${_flagIconSvg()}</span>`;
}
/* ── The navigator holds still ──────────────────────────────────────────
   Tasks sit in the order the scope was authored in, and nothing about their
   state moves them. This used to band them — flagged first, then by status,
   with a just-added empty task leading its group — which meant the list
   re-sorted itself every time anything happened to a row. Deciding on an AI
   update at Step 7 was the worst of it: answering one row moved it out from
   under the cursor and dragged everything below it along, so the next row
   you wanted was no longer where you had just been looking.

   Review mode had already been exempted for exactly this reason, with a
   comment saying the list has to hold still while you read down it. That is
   true of every pass down this list, not just the review one — you navigate
   by position and remember where things are, and a list that rearranges
   itself as you work destroys both. What is urgent is said by the marks: a
   flag in the gutter, a status pill, an accent band. Those are readable
   without the row having to move to prove it.

   Order is shared by the sidebar, the group table and the scope page, so
   a task is in the same place wherever you are looking at it. */
function _pgdSortTasksForGroup(items){
  return (items || []).slice();
}

/* ── Task hover card ──────────────────────────────────────────────────
   One node, moved and refilled, rather than a hidden card per row: the
   table repaints on every filter, keystroke and status change, so sixty
   subtrees would be rebuilt to show at most one.

   Held by element, not by id — the anchor is re-created on every repaint,
   so an id would point at a node that no longer exists and the card would
   sit over an empty row. */
let PGD_TIP_EL = null, PGD_TIP_TIMER = null, PGD_TIP_FOR = null;

function _pgdTipNode(){
  if(PGD_TIP_EL && PGD_TIP_EL.isConnected) return PGD_TIP_EL;
  PGD_TIP_EL = document.createElement('div');
  PGD_TIP_EL.className = 'pgd-tip';
  PGD_TIP_EL.setAttribute('role', 'tooltip');
  document.body.appendChild(PGD_TIP_EL);
  return PGD_TIP_EL;
}

/* What the row had to abbreviate, said in full. Status is the pill rather
   than the diamond, the name isn't cut at 20 characters, and the flag is
   named instead of being a mark in the gutter. */
function _pgdTipHtml(t){
  const st = (typeof _pgdRowStatusMeta === 'function') ? _pgdRowStatusMeta(t) : null;
  const kv = [];
  if(st) kv.push({k:'Status', v:`<span class="task-status ${esc(st.cls || '')}">${esc(st.label)}</span>`});
  /* Only when it's assigned. An unassigned task says so in the flag block
     below in red, and saying it twice in one card makes the quiet copy
     compete with the loud one. */
  if(t.gc) kv.push({k:'Contractor', v:esc(t.gc)});
  if(t.code) kv.push({k:'Task ID', v:esc(t.code), cls:' is-mono'});
  /* No total here. The figure has a card of its own, hung off the figure
     itself, which shows the arithmetic behind it and — inside a change
     order — what moved it. Stating it here as well put the same number
     in two places with two different amounts of explanation behind it. */

  const keys = (typeof _taskFlagKeys === 'function') ? _taskFlagKeys(t).slice() : [];
  if(!t.gc && typeof _pgdTaskIsFlagged === 'function' && _pgdTaskIsFlagged(t)
     && keys.indexOf('no_gc') === -1) keys.unshift('no_gc');
  const seen = {};
  const flags = keys
    .map(k => (typeof tagInfo === 'function' ? tagInfo(k).label : k))
    .filter(l => l && !seen[l] && (seen[l] = 1));
  const infoTone = (typeof _taskFlagIsInfo === 'function' && _taskFlagIsInfo(t)) ? ' is-info' : '';
  const ico = (typeof _flagIconSvg === 'function') ? _flagIconSvg() : '';

  /* What the task actually buys. The table had a Product column until the
     products outgrew it — a task carries several now, and a cell that can
     only ever show the first one and a count is a worse answer than none.
     The column went to the open row; this card is the other half of that,
     for a reader who wants to know without opening anything. Names only:
     the figures have a card of their own on the Amount. */
  const _lns = (typeof _pgdTaskLines === 'function') ? (_pgdTaskLines(t) || []) : [];
  const _MAXP = 7;
  const _prodHtml = _lns.length
    ? `<div class="pgd-tip-sec">${_lns.length} ${_lns.length === 1 ? 'line' : 'lines'}</div>`
      + `<div class="pgd-tip-prods">${_lns.slice(0, _MAXP).map(l => {
          const mod = l.mod && typeof tagInfo === 'function'
            ? (tagInfo(l.mod).menu || tagInfo(l.mod).label || l.mod) : (l.mod || '');
          return `<div class="pgd-tip-pr${l.lab ? ' is-lab' : ''}">${l.lab
            ? `<span class="pgd-tip-lab">${
                (typeof _pgdLabTie === 'function') ? _pgdLabTie() : ''}Labor</span>`
            : `<span class="pgd-tip-prod">${
                (typeof _pgdSupHtml === 'function') ? _pgdSupHtml(l) : ''}${esc(l.name || 'Item')}</span>`
          }${mod ? `<i>${esc(mod)}</i>` : ''}</div>`;
        }).join('')}${_lns.length > _MAXP
          ? `<div class="pgd-tip-pr is-more">+${_lns.length - _MAXP} more</div>` : ''}</div>`
    : '';

  return `<div class="pgd-tip-nm">${esc(t.name || '')}</div>`
    + (t.desc ? `<div class="pgd-tip-desc">${esc(t.desc)}</div>` : '')
    + `<div class="pgd-tip-kv">${kv.map(r =>
        `<span class="pgd-tip-k">${esc(r.k)}</span><span class="pgd-tip-v${r.cls || ''}">${r.v}</span>`
      ).join('')}</div>`
    + _prodHtml
    + (flags.length
        ? `<div class="pgd-tip-flags">${flags.map(l =>
            `<span class="pgd-tip-flag${infoTone}">${ico}${esc(l)}</span>`).join('')}</div>`
        : '');
}

/* The amount is the one number in the row nobody can check. Every other
   cell shows its own value; this one is the result of an arithmetic nobody
   can see — the row's Qty and Unit price are ranges when the lines disagree
   ("1–42", "$12–$480"), which say the task has several lines but not what
   any of them cost. The card does the sum in the open: a row per line, its
   own qty × its own unit price, and the total they add to. */
/* The breakdown behind a dash. Same three-column math grid the Amount card
   uses, so a row's two hover cards read as one family: what the line is,
   and the one figure the column is about. */
function _pgdRangeTipHtml(t, key){
  const lines = (typeof _pgdTaskLines === 'function') ? _pgdTaskLines(t) : [];
  const isUp = key === 'up';
  /* One precision for the set, the same rule the Amount card follows: a
     bare "$9" over "$8.60" reads as two kinds of number. */
  const cents = lines.some(l => (l[key] || 0) % 1);
  const fmt = v => isUp ? _pgdFmtUnit(v, cents) : _pgdFmtQty(v);
  /* Labour doesn't repeat the product's name — it steps in under it and
     takes the same tie mark the table uses, so the pairing is read off
     the shape rather than off two long strings that have to be matched
     word by word. A product is flush left with a supplier mark; its
     labour is the indented line beneath it. */
  const rows = lines.map(l => {
    const nm = l.lab
      ? `<span class="pgd-tip-lab">${
          (typeof _pgdLabTie === 'function') ? _pgdLabTie() : ''}Labor</span>`
      : `<span class="pgd-tip-prod">${
          (typeof _pgdSupHtml === 'function') ? _pgdSupHtml(l) : ''}${esc(l.name)}</span>`;
    const v = l[key] || 0;
    return `<span class="pgd-tip-mn${l.lab ? ' is-lab' : ''}">${nm}</span>`
      + `<span class="pgd-tip-mx"></span>`
      /* A line with no quantity or no rate is a real state — labour billed
         as a lump, a product priced as a whole — so it says so rather than
         borrowing the dash that brought the reader here. */
      + `<span class="pgd-tip-ma">${v ? esc(fmt(v)) : '<i>none</i>'}</span>`;
  }).join('');
  if(!rows) return '';
  /* The column's name rides with the task's, so the card says what these
     figures are without a caption line under them. */
  return `<div class="pgd-tip-nm">${esc(t.name || '')}<i class="pgd-tip-col">${
      isUp ? 'Unit price' : 'Qty'}</i></div>`
    + `<div class="pgd-tip-math">${rows}</div>`;
}

function _pgdAmtTipHtml(t){
  const lines = (typeof _pgdTaskLines === 'function') ? _pgdTaskLines(t) : [];
  const co = ((typeof taskKeys === 'function') ? taskKeys(t) : []).includes('co_open');
  /* A labour line is called "Labor" on every task, so on its own it names
     nothing. It takes the product it's billed against, which is the same
     pairing the record sheet prints. */
  /* One precision for the whole column. "$212" above "$6.50" reads as two
     different kinds of number; they are one set of figures being compared,
     so if any line carries cents they all show them — the same rule the
     collapsed row's range already follows. */
  const cents = lines.some(l => (l.up || 0) % 1);
  /* The task's own move, as the register states it. Read first, because
     when it exists it governs the figures below: a card that showed the
     task's own line amounts beside the register's before-and-after put
     two unrelated derivations on one small surface, and they disagreed
     by an order of magnitude. */
  const chg = (typeof _REC_CHG !== 'undefined' && _REC_CHG)
    ? _REC_CHG[String(t.id)] : null;
  const _raw = lines.reduce((a, l) => a + (l.amt || 0), 0) || 1;
  /* Lines scaled to the figure the row states, the same way a purchase
     order's lines are scaled to the order's total — demo scaffolding, and
     said so where it is done. A real change order owns its lines, and
     these three figures come off them rather than the other way round. */
  const _fNow = chg ? ((chg.verb === 'Removed' ? (chg.was || 0) : (chg.now || 0)) / _raw) : 1;
  const _fWas = (chg && chg.verb === 'Edited') ? ((chg.was || 0) / _raw) : 0;
  const _amtOf = l => (l.amt || 0) * _fNow;
  const _upOf  = l => (l.up  || 0) * _fNow;
  /* What each line looked like before the open change order touched it.
     Where the task carries a real snapshot and the register is not in
     play, that snapshot is the truth and is used as it stands. */
  let _was = null;
  try {
    if(!chg && typeof coTaskDiff === 'function' && typeof taskHasAnyChangeOrder === 'function'
      && taskHasAnyChangeOrder(t)){
      const d = coTaskDiff(t);
      if(d && d.changed && d.changed.length){
        _was = {};
        d.changed.forEach(c => { if(c && c.k) _was[c.k] = c; });
      }
    }
  } catch(e){ _was = null; }
  const _seen = {};
  const rows = lines.map(l => {
    const nm = (l.lab && l.forProd) ? 'Labor — ' + l.forProd : l.name;
    const math = (l.qty && l.up)
      ? _pgdFmtQty(l.qty) + ' × ' + _pgdFmtUnit(_upOf(l), cents)
      : (l.qty ? _pgdFmtQty(l.qty) + ' × —' : '—');
    let k = '';
    if(_was && typeof _coLineKey === 'function'){
      k = _coLineKey(l);
      _seen[k] = (_seen[k] || 0) + 1;
      if(_seen[k] > 1) k += '#' + _seen[k];
    }
    const c = (_was && k) ? _was[k] : null;
    const w = c && c.before;
    const wMath = w ? ((w.qty && w.up)
      ? _pgdFmtQty(w.qty) + ' × ' + _pgdFmtUnit(w.up, cents)
      : (w.qty ? _pgdFmtQty(w.qty) + ' × —' : '—')) : '';
    return `<span class="pgd-tip-mn">${esc(nm)}</span>`
      + `<span class="pgd-tip-mx">${esc(math)}</span>`
      + `<span class="pgd-tip-ma">${esc(_fmtDollars(_amtOf(l)))}</span>`
      + (w ? `<span class="pgd-tip-mn is-was">was</span>`
           + `<span class="pgd-tip-mx is-was">${esc(wMath)}</span>`
           + `<span class="pgd-tip-ma is-was">${esc(_fmtDollars(w.amt || 0))}</span>`
         : (_fWas ? `<span class="pgd-tip-mn is-was">was</span>`
           + `<span class="pgd-tip-mx is-was">${esc((l.qty && l.up)
               ? _pgdFmtQty(l.qty) + ' × ' + _pgdFmtUnit((l.up || 0) * _fWas, cents) : '—')}</span>`
           + `<span class="pgd-tip-ma is-was">${esc(_fmtDollars((l.amt || 0) * _fWas))}</span>` : ''));
  }).join('');
  const sum = lines.reduce((a, l) => a + _amtOf(l), 0);
  /* Hovering a figure inside a change order and being shown only what it
     adds up to today answered a question nobody was asking: the one on
     the screen is what it was and what moved it. */
  const _verb = chg ? ({Added:'Added to the scope', Removed:'Removed from the scope',
    Edited:'Edited'}[chg.verb] || chg.verb) : '';
  const chgRows = chg
    ? `<span class="pgd-tip-mrule"></span>`
      + `<span class="pgd-tip-mn is-chg">Original</span>`
      + `<span class="pgd-tip-mx is-chg"></span>`
      + `<span class="pgd-tip-ma is-chg">${chg.was ? esc(_fmtDollars(chg.was)) : '—'}</span>`
      + `<span class="pgd-tip-mn is-chg">Adjustment</span>`
      + `<span class="pgd-tip-mx is-chg"></span>`
      + `<span class="pgd-tip-ma is-chg${(chg.amt || 0) < 0 ? ' is-neg' : ''}">${
          esc(((chg.amt || 0) < 0 ? '\u2212' : '+') + _fmtDollars(Math.abs(chg.amt || 0)))}</span>`
      + `<span class="pgd-tip-mn is-tot">Revised</span>`
      + `<span class="pgd-tip-mx is-tot"></span>`
      + `<span class="pgd-tip-ma is-tot">${esc(_fmtDollars(chg.now || 0))}</span>`
    : `<span class="pgd-tip-mrule"></span>`
      + `<span class="pgd-tip-mn is-tot">Total</span>`
      + `<span class="pgd-tip-mx is-tot"></span>`
      + `<span class="pgd-tip-ma is-tot">${esc(_fmtDollars(sum))}</span>`;
  const body = lines.length
    ? `<div class="pgd-tip-math">${rows}${chgRows}</div>`
      + (chg && _verb ? `<div class="pgd-tip-verb">${esc(_verb)}${
          (chg.verb === 'Edited' && chg.what && chg.what.length)
            ? ` \u00b7 ${esc(chg.what.join(' \u00b7 '))}` : ''}</div>` : '')
    : `<div class="pgd-tip-desc">Nothing priced on this task yet.</div>`;
  return `<div class="pgd-tip-nm">${esc(t.name || '')}</div>${body}`
    + (co ? `<div class="pgd-tip-flags"><span class="pgd-tip-flag">${
        (typeof _flagIconSvg === 'function') ? _flagIconSvg() : ''
      }Change orders</span></div>` : '');
}

/* Below the name, left edge aligned to it, and flipped above when the row
   is near the bottom of the pane. Clamped into the viewport either way —
   the last column of a wide table is otherwise far enough right that a
   330px card hangs off the edge. */
function pgdTipShow(anchor){
  if(!anchor || !anchor.isConnected) return;
  const isAmt = anchor.hasAttribute('data-tipamt');
  /* The plain variant: one line of text, in place of a native title. Every
     cell in this table used to carry a `title`, so hovering the Task or the
     Amount gave an ink card and hovering the Product beside it gave the
     browser's grey box — two tooltip languages in one row. */
  const txt = anchor.getAttribute('data-tiptxt');
  const rec = anchor.getAttribute('data-rechov');
  const brk = anchor.getAttribute('data-tipbrk');
  const el = _pgdTipNode();
  if(brk){
    const [id, key] = brk.split('|');
    const t = (typeof TASKS !== 'undefined')
      ? TASKS.find(x => String(x.id) === String(id)) : null;
    const html = t ? _pgdRangeTipHtml(t, key) : '';
    if(!html) return;
    el.className = 'pgd-tip is-amt';
    el.innerHTML = html;
  }else if(rec){
    const html = (typeof _recHovHtml === 'function') ? _recHovHtml(rec) : '';
    if(!html) return;
    el.className = 'pgd-tip is-card';
    el.innerHTML = html;
  }else if(txt){
    el.className = 'pgd-tip is-txt';
    el.innerHTML = `<div class="pgd-tip-txt">${esc(txt)}</div>`;
  }else{
    const id = anchor.getAttribute(isAmt ? 'data-tipamt' : 'data-tipid');
    const t = (typeof TASKS !== 'undefined')
      ? TASKS.find(x => String(x.id) === String(id)) : null;
    if(!t) return;
    el.className = 'pgd-tip' + (isAmt ? ' is-amt' : '');
    el.innerHTML = isAmt ? _pgdAmtTipHtml(t) : _pgdTipHtml(t);
  }
  const r = anchor.getBoundingClientRect();
  const pad = 10, gap = 8;
  const w = el.offsetWidth, h = el.offsetHeight;
  /* A right-aligned cell gets a right-aligned card. The amount is the last
     column in the table, so a card hung off its left edge would start
     outside the pane; the cell's own text-align says which way to go. */
  let endAligned = isAmt;
  try{ endAligned = endAligned || getComputedStyle(anchor).textAlign === 'right'; }catch(e){}
  const want = endAligned ? r.right - w : r.left;
  const left = Math.max(pad, Math.min(want, window.innerWidth - w - pad));
  let top = r.bottom + gap;
  if(top + h > window.innerHeight - pad) top = Math.max(pad, r.top - h - gap);
  el.style.left = left + 'px';
  el.style.top = top + 'px';
  PGD_TIP_FOR = anchor;
  requestAnimationFrame(() => { if(PGD_TIP_FOR === anchor) el.classList.add('is-on'); });
}

function pgdTipHide(){
  if(PGD_TIP_TIMER){ clearTimeout(PGD_TIP_TIMER); PGD_TIP_TIMER = null; }
  PGD_TIP_FOR = null;
  if(PGD_TIP_EL) PGD_TIP_EL.classList.remove('is-on');
}

/* Delegated, and bound once. Every row in the table is thrown away and
   rebuilt on each render, so per-element listeners would have to be
   re-attached each time and would leak the ones they replaced.

   The delay is what keeps it out of the way: reading down a column of
   names drags the cursor across a dozen of them, and a card that appears
   on contact would strobe the whole way down. */
if(typeof window !== 'undefined' && !window.__pgdTipBound){
  window.__pgdTipBound = true;
  document.addEventListener('mouseover', e => {
    const a = e.target && e.target.closest
      ? e.target.closest('[data-tipid],[data-tipamt],[data-tiptxt],[data-tipbrk],[data-rechov]') : null;
    if(!a){ if(PGD_TIP_FOR || PGD_TIP_TIMER) pgdTipHide(); return; }
    if(a === PGD_TIP_FOR) return;
    if(PGD_TIP_TIMER) clearTimeout(PGD_TIP_TIMER);
    PGD_TIP_TIMER = setTimeout(() => pgdTipShow(a), 380);
  }, true);
  /* Clicking the name navigates, and scrolling moves the row out from
     under a card pinned to the viewport. Both end it immediately. */
  document.addEventListener('mousedown', pgdTipHide, true);
  document.addEventListener('scroll', pgdTipHide, true);
  document.addEventListener('keydown', e => { if(e.key === 'Escape') pgdTipHide(); }, true);
  window.addEventListener('blur', pgdTipHide);
  /* Tabbing to the name gets the same card — it is the only place the
     full name and the flag are written out. */
  document.addEventListener('focusin', e => {
    const a = e.target && e.target.closest
      ? e.target.closest('[data-tipid],[data-tipamt],[data-tiptxt],[data-tipbrk],[data-rechov]') : null;
    if(a) pgdTipShow(a); else pgdTipHide();
  }, true);
}

function _pgdTaskRowHtml(t, taskOnClick){
    const _st = _pgdRowStatusMeta(t);
    /* Icon and colour only. In the table the status repeats down a column of
       identical short words, so the text was doing less work than the colour
       already does — and the diamond carries the same three-step reading
       (outline, half, solid) at a glance. The name is still there on hover
       and to a screen reader, so nothing is lost, it's just not spelled out
       fifteen times. The rail keeps its labelled pills; that's one task at a
       time, where the word is the thing being read. */
    const statusPill = _st
      ? `<span class="pgd-tk-status task-status is-iconly ${_st.cls||''}" data-tiptxt="${esc(_st.label)}" aria-label="${esc(_st.label)}" role="img"></span>`
      : '<span></span>';
    // Gutter marks, left of the name.
    //   flag  — something's wrong with this task. The funnel matches the
    //           Filters control that surfaces exactly these rows.
    //   tick  — approved. Solid from step 5 on, where the status column
    //           has moved to the work ladder and nothing else records it.
    //           Not at step 4: the column says APPROVED there already.
    //   light tick — reviewed, part-way to approved.
    const _mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
    // Steps 5-6: the scope was approved at publish, so every task carries
    // the tick. Step 8: signed off, same. Step 7 is the sign-off itself —
    // the tick is earned per task, not granted by the stage.
    const _atWork = _mode === 'work' || _mode === 'closeout-approved';
    const _signedOff = _mode === 'closeout' && approved.has(t.id);
    const _coDirty = typeof taskHasSnapshotChanges === 'function' && taskHasSnapshotChanges(t);
    // Name the flags rather than saying 'needs attention': the label is
    // the whole point of the marker, and tagInfo already holds the same
    // wording the filter dropdown uses.
    const flg = (typeof flagMarkHtml === 'function') ? flagMarkHtml(t, 'pgd-tk-flag') : '';
    const med = (typeof mediaMarkHtml === 'function') ? mediaMarkHtml(t, 'pgd-tk-media') : '';
    // A flagged task hasn't been approved — the flag has to be cleared
    // first — so the two markers are mutually exclusive rather than
    // stacking in the gutter.
    // The tick means approved and nothing else. Reviewed doesn't earn one
    // — the status column already says so, and a second mark for a
    // half-way state just competes with the real one.
    /* The tick means "someone has decided this", so it belongs to the review
       and closeout stages and nowhere else. At construction it was showing on
       every task that wasn't flagged — which is most of them — so it marked
       the absence of a problem rather than the presence of a decision, and
       sat beside a status pill already saying more than it did.

       It takes the decision's own colour: blue while the verb is Review,
       green once it's Approve. */
    const _decided = (typeof _isDecisionStage === 'function') && _isDecisionStage()
      && (typeof _decisionSet === 'function') && _decisionSet().has(t.id);
    const _tickTone = (typeof _decisionVerb === 'function' && _decisionVerb() === 'approve')
      ? 'is-approve' : 'is-review';
    const chk = _decided
      ? `<span class="pgd-tk-chk ${_tickTone}" data-tiptxt="${esc(_decisionWords().done)}">
           <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>
         </span>` : '';
    // Character budgets, tightened to match the responsive column widths: at
    // the narrow end a 50-character name had nowhere to go and the CSS
    // ellipsis did all the work, which made the cut point vary by pane width.
    // Fixed budgets cut in the same place every time; the tooltip carries the
    // rest either way.
    /* 20 characters was the budget while Product took half the row. With
       that column gone the Task cell is more than twice as wide, so the
       name runs to 44 and the CSS ellipsis takes it from there. */
    const fullName = t.name || '';
    const displayName = fullName.length > 44 ? fullName.slice(0, 44).trimEnd() + '…' : fullName;
    // Same test as the completeness resolver: a parenthesised product is a
    // note about not having one, so the cell shows a dash instead.
    const fullProd = (typeof _pgdHasProduct === 'function' ? _pgdHasProduct(t)
      : (t.product && !/not selected/i.test(t.product))) ? t.product : '';
    const prodName = fullProd.length > 12 ? fullProd.slice(0, 12).trimEnd() + '…' : fullProd;
    // Quantity is a count; the unit belongs to the product. "14 LF" reads as
    // two facts in a 26px column, and the units vary by trade (LF, SF, ea,
    // Suite) so they never line up down the column either. Leading figure only.
    const qtyNum = (String(t.qty || '').match(/[\d.,]+/) || [''])[0];
    // Plain text, read from the task's picked products — the column used to
    // read t.mods, which nothing sets any more.
    const _modIds = (typeof taskProductMods === 'function')
      ? [...new Set([...(t.mods || []), ...taskProductMods(t)])]
      : (t.mods || []);
    const modFull = _modIds.map(m => tagInfo(m).label).join(', ');
    // 64px holds one word, so a multi-word label is cut to its first.
    // The cell's tooltip and the actions menu carry the full label.
    const modLbl = modFull ? modFull.split(' ')[0] : '';
    // Titles sit on the cells rather than the row: a child's tooltip wins over
    // its parent's, so with only a row-level one the contractor and product
    // cells reported the task's name instead of their own. The row keeps one
    // for the cells that don't carry a value worth expanding.
    const _coRemoved = (typeof __CO_REMOVED !== 'undefined' && __CO_REMOVED.has(t.id))
      ? ' is-co-removed' : '';
    const _draft = (typeof PROJ_MODE !== 'undefined' && PROJ_MODE === 'draft');
    const _fill = _draft ? _pgdRowCompleteness(t) : 'ready';
    const _unready = (_fill !== 'ready' ? ' is-unready' : '')
      + (_fill === 'empty' ? ' is-new' : '') + _coRemoved;
    // A div, not a button. The row carries real controls now — the files
    // count and the actions menu — and a <button> may not contain another:
    // the parser closes the outer one at the inner tag, which threw the
    // last three cells out of the grid and onto their own lines. role +
    // tabindex + Enter/Space keep it operable from the keyboard.
    /* The row is the expand control — no caret. A chevron is a 14px target
       for something the whole row can do, and it put a column of arrows down
       a table that already has plenty to read. The open row keeps the sunken
       fill and takes an inked left edge; that is what says it is open.

       Two things inside opt out: the name navigates to the task, and a
       product name on a line row opens the product drawer. Both stop the
       click so the row underneath doesn't also toggle. */
    const _lines = _pgdTaskLines(t);
    /* Under the products and labour, because that is what they are about.
       One row per note, in the same shape and the same internal/external
       colours the drawer uses — a note does not change meaning because of
       where you are reading it. */
    const _notes = (typeof _taskNotePool === 'function') ? _taskNotePool(t) : [];
    /* Open rows are the default state until the reader picks one. The
       set is the authority once it holds a task that is actually on this
       scope — picking a row opens that row and closes the rest — and
       before then, or after a preset swaps the tasks out from under it,
       the view mode decides. */
    const _anyOpen = (typeof TASKS !== 'undefined')
      && TASKS.some(x => PGD_OPEN_ROWS.has(x.id));
    const _wantOpen = _anyOpen ? PGD_OPEN_ROWS.has(t.id) : !!PGD_ROWS_ALL;
    const _open = _wantOpen && (_lines.length > 0 || _notes.length > 0);
    /* The open row's left bar is a marker, so it should say the same thing
       the gutter flag does rather than staying neutral ink beside it. */
    const _flagged = (typeof _pgdTaskIsFlagged === 'function') && _pgdTaskIsFlagged(t);
    const _flagTone = _flagged
      ? ((typeof _taskFlagIsInfo === 'function' && _taskFlagIsInfo(t)) ? ' is-flagbar-info' : ' is-flagbar')
      : '';
    /* No notes in here. They were repeating the sticky note above the
       table, which already carries the selected task's notes with their
       byline and a way to step through them — two copies of one note on
       one screen, and the row's copy was the one you could not act on. */
    const _notesHtml = _notes.length
      ? `<div class="pgd-tk-notes">${_notes.map(x => noteLineHtml(x, t.id)).join('')}</div>` : '';
    /* Lines this change order takes OFF a task that is itself staying.
       They are not in the task any more — they come off the snapshot —
       so without this the open row simply showed one fewer product than
       it did yesterday, with nothing to say one had gone. */
    let _goneLines = [];
    try {
      if(!(typeof _CO_DOC !== 'undefined' && _CO_DOC)
        && typeof __CO_REMOVED !== 'undefined' && !__CO_REMOVED.has(t.id)
        && typeof coTaskDiff === 'function'){
        const _d = coTaskDiff(t);
        if(_d && _d.removed && _d.removed.length) _goneLines = _d.removed;
      }
    } catch(e){ _goneLines = []; }
    const _goneHtml = _goneLines.map(l => _pgdLineRowHtml(t, l, 'gone')).join('');
    const _linesHtml = (_lines.length || _goneLines.length || _notes.length)
      ? `<div class="pgd-tk-lines"${_open ? '' : ' hidden'}>${
          _lines.map(l => _pgdLineRowHtml(t, l)).join('')}${_goneHtml}${_notesHtml}</div>` : '';
    return `<div class="pgd-tk-rowwrap"><div class="pgd-tk-row${_unready}${_flagTone}${_open ? ' is-open' : ''}" data-tid="${t.id}" role="button" tabindex="0" aria-expanded="${_open}" onclick="pgdRowToggle(event,${t.id},this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}">
      <span class="pgd-tk-name">${/* A removal outranks a flag in the gutter:
          what is wrong with a task stops mattering once the task is going. */ ''}${
        _coRemoved ? _icoGone()
          : (flg || '<span class="pgd-tk-flagpad" aria-hidden="true"></span>')}${med}${chk}${statusPill}<span class="pgd-tk-nav" onclick="event.stopPropagation();pgdRowOpen(event,${t.id},'${esc(taskOnClick)}')" data-tipid="${t.id}" title="">${esc(displayName)}</span></span>
      <span class="pgd-tk-mod"${modFull ? ` data-tiptxt="${esc(modFull)}"` : ''}>${_pgdModRoll(_lines)}</span>
      ${(() => {
        /* The table said "Unassigned" in the same muted grey it uses for any
           blank, so a flagged row and an ordinary one looked identical
           across ten columns — the flag in the gutter was the only tell, and
           it doesn't say which field is wrong. Red plus a labelled tooltip
           names the problem in the column it belongs to. */
        /* Only red when the task is actually flagged. An empty task has no
           contractor because nothing has been filled in yet — same reason it
           carries no flag marker — so calling that out as a flag here would
           contradict the gutter two columns to the left. */
        const un = !t.gc && _pgdTaskIsFlagged(t);
        return `<span class="pgd-tk-gc${t.gc ? '' : ' is-none'}${un ? ' is-flagged' : ''}"
          data-tiptxt="${un ? 'Flag — Unassigned contractor' : esc(t.gc || 'Unassigned')}">${esc(t.gc || 'Unassigned')}</span>`;
      })()}
      ${_pgdRowFilesHtml(t)}
      ${(() => {
        /* The dash says "these lines don't agree" and stops there, which is
           the one cell in the row you'd want to open. Hovering it writes
           out the figures it stands for, line by line — the same card the
           Amount gets, narrower. Only on the dash: a cell showing a real
           number has nothing to expand. */
        const q = _pgdLineRange(_lines, 'qty', _pgdFmtQty);
        const u = _pgdLineRange(_lines, 'up', _pgdFmtUnit);
        const brk = (v, k) => v === '—' ? ` data-tipbrk="${t.id}|${k}"` : '';
        return `<span class="pgd-tk-qty"${brk(q,'qty')}>${esc(q)}</span>
      <span class="pgd-tk-rate"${brk(u,'up')}>${esc(u)}</span>`;
      })()}
      ${(() => {
        /* A change order is a revision to the price, so the price is what
           carries it — the same rule the other two flags follow: out of
           stock marks the product, unassigned marks the contractor, and a
           change order marks the money. Each flag colours the field it's
           actually about rather than the whole row. */
        const co = ((typeof taskKeys === 'function') ? taskKeys(t) : []).includes('co_open');
        /* The change-order flag used to be a native title here. It moved
           into the hover card, which is the one tooltip this cell gets —
           two of them over the same figure meant the browser's grey box
           covering the card that explains the number. */
        return `<span class="pgd-tk-cost${co ? ' is-flagged' : ''}"
          data-tipamt="${t.id}" title="">${esc(_moneyStr(t.cost))}</span>`;
      })()}
    </div>${_linesHtml}</div>`;
}

/* Which rows are open, by task id. Held outside the render so a repaint —
   a filter, a status change, anything that calls renderAll — doesn't shut
   every row the user opened. */

/* ── Reference module: video + measurements ──────────────────────────
   Neither is the work. They are what you check the work against, so they
   share one band rather than each claiming a header, a fold and a strip
   of page. Open by default — reference nobody can see is reference nobody
   uses — but one row tall, and foldable for anyone who knows the room.

   Measurements are per room. There is no measurement feed behind this yet,
   so the figures are derived from the room name and stay put between
   renders; the Measurements tab is where they will come from. */
function roomMeas(room){
  if(!room) return null;
  const h = v2gHash('m:' + room);
  const area = 90 + (h % 260);
  const w = Math.max(8, Math.round(Math.sqrt(area) * (0.8 + ((h >> 3) % 40) / 100)));
  const d = Math.max(8, Math.round(area / w));
  return {
    area, w, d,
    ceiling: [8, 9, 10][(h >> 5) % 3],
    openings: 1 + ((h >> 7) % 4),
  };
}
/* Which rooms have been measured. In a real project this comes from the
   Measurements tab; here one room is left unmeasured on purpose so the
   empty state is something you can actually look at. */
const MEAS_SKIP = ['Garage'];
function roomMeasured(room){
  if(!room) return false;
  if(typeof PROJ_MODE !== 'undefined' && PROJ_MODE === 'draft-empty') return false;
  return MEAS_SKIP.indexOf(room) === -1;
}
function _measRooms(){
  const seen = [];
  ((typeof visibleTasks === 'function') ? visibleTasks() : (TASKS || [])).forEach(t => {
    if(t.room && seen.indexOf(t.room) === -1) seen.push(t.room);
  });
  return seen.filter(roomMeasured);
}
/* ── The plan ─────────────────────────────────────────────────────────
   A measurement people can read is a shape, not four labelled numbers:
   you check a plan against the room you remember standing in. Openings
   are drawn as breaks in the wall, which is also the only honest way to
   show "3 openings" — where they are is the part that matters.

   Schematic, not survey-accurate: proportions come from the measured
   dimensions, placement does not. */
function _planRectSvg(m, label, w, h){
  const padL = 26, padR = 14, padV = 16;
  const ratio = m.w / m.d;
  let bw = w - padL - padR, bh = bw / ratio;
  if(bh > h - padV * 2){ bh = h - padV * 2; bw = bh * ratio; }
  const x = padL, y = (h - bh) / 2;
  /* Openings spaced along the walls, clockwise from the top-left. */
  const gaps = [];
  const per = [
    (f) => [x + bw * f, y, x + bw * (f + .16), y],
    (f) => [x + bw, y + bh * f, x + bw, y + bh * (f + .22)],
    (f) => [x + bw * (1 - f), y + bh, x + bw * (1 - f - .16), y + bh],
    (f) => [x, y + bh * (1 - f), x, y + bh * (1 - f - .22)],
  ];
  for(let i = 0; i < m.openings; i++){
    const [x1, y1, x2, y2] = per[i % 4](0.3 + (i > 3 ? .25 : 0));
    gaps.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="pl-gap"/>`);
  }
  return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" class="pl-wall"/>
    ${gaps.join('')}
    <text x="${(x + bw / 2).toFixed(1)}" y="${(y + bh / 2 - 3).toFixed(1)}" class="pl-nm">${esc(label)}</text>
    <text x="${(x + bw / 2).toFixed(1)}" y="${(y + bh / 2 + 9).toFixed(1)}" class="pl-ar">${m.area} sqft</text>
    <text x="${(x + bw / 2).toFixed(1)}" y="${(y + bh + 10).toFixed(1)}" class="pl-dim">${m.w}'</text>
    <text x="${(x - 5).toFixed(1)}" y="${(y + bh / 2).toFixed(1)}" class="pl-dim pl-dim-v">${m.d}'</text>`;
}
function roomPlanSvg(room){
  const m = roomMeas(room);
  if(!m) return '';
  const W = 300, H = 132;
  return `<svg class="ref-plan" viewBox="0 0 ${W} ${H}" role="img"
    aria-label="${esc(room)} — ${m.area} sqft, ${m.w} by ${m.d} feet, ${m.openings} openings">
    ${_planRectSvg(m, room, W, H)}
  </svg>`;
}
/* The whole home: every measured room at its true relative size, packed
   into rows. Not the building's real footprint — nobody has that here —
   but a plan of what has been measured, which is the question this module
   answers at scope level. */
function homePlanSvg(){
  const rooms = _measRooms().map(r => ({name:r, m:roomMeas(r)})).filter(x => x.m);
  if(!rooms.length) return '';
  const W = 560, H = 132, pad = 8, gap = 4;
  const total = rooms.reduce((a, r) => a + r.m.area, 0);
  const rows = [[], []];
  let acc = 0;
  rooms.forEach(r => { rows[acc > total / 2 ? 1 : 0].push(r); acc += r.m.area; });
  if(!rows[1].length){ rows[1] = [rows[0].pop()].filter(Boolean); }
  const rowH = (H - pad * 2 - gap) / 2;
  let out = '';
  rows.forEach((row, ri) => {
    const sum = row.reduce((a, r) => a + r.m.area, 0) || 1;
    const avail = W - pad * 2 - gap * (row.length - 1);
    let x = pad;
    const y = pad + ri * (rowH + gap);
    row.forEach(r => {
      const w = Math.max(44, avail * (r.m.area / sum));
      out += `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${rowH.toFixed(1)}" class="pl-wall"/>
        <text x="${(x + w / 2).toFixed(1)}" y="${(y + rowH / 2 - 2).toFixed(1)}" class="pl-nm pl-nm-sm">${esc(r.name)}</text>
        <text x="${(x + w / 2).toFixed(1)}" y="${(y + rowH / 2 + 9).toFixed(1)}" class="pl-ar">${r.m.area} sqft</text></g>`;
      x += w + gap;
    });
  });
  return `<svg class="ref-plan" viewBox="0 0 ${W} ${H}" role="img"
    aria-label="Measured rooms, ${rooms.length} in all">${out}</svg>`;
}
function _measBodyHtml(level, key){
  /* The drawn plan was a guess dressed as a survey — proportions from the
     measurements, placement invented. Until the Measurements tab has a
     real plan to hand over, this says what will be here and nothing more. */
  const has = (level === 'scope') ? !!_measRooms().length : roomMeasured(key);
  if(has) return `<div class="ref-map" role="img" aria-label="Floor plan placeholder"><span>Map</span></div>`;
  return `<div class="ref-nomeas">
    <span>No measurements yet</span>
    <button type="button" onclick="event.stopPropagation();openFloorPlan()">Upload</button>
  </div>`;
}
function _measArea(level, key){
  if(level === 'scope'){
    const n = _measRooms().reduce((a, r) => a + (roomMeas(r) || {area:0}).area, 0);
    return n ? n.toLocaleString() + ' sqft' : '';
  }
  const m = roomMeasured(key) ? roomMeas(key) : null;
  return m ? m.area + ' sqft' : '';
}
let REF_OPEN = true;
function refToggle(){
  REF_OPEN = !REF_OPEN;
  document.body.classList.toggle('ref-closed', !REF_OPEN);
  document.querySelectorAll('.ref-fold').forEach(b => {
    b.setAttribute('aria-expanded', String(REF_OPEN));
    b.setAttribute('title', REF_OPEN ? 'Hide reference' : 'Show reference');
  });
}
function _refVidTileHtml(v, room){
  if(!v) return `<div class="ref-novid">No walkthrough yet</div>`;
  const stills = (typeof stillsForVideo === 'function') ? stillsForVideo(v.id) : [];
  const poster = stills.length && typeof _photoBg === 'function'
    ? _photoBg(stills[0], 0)
    : (typeof v2gShot === 'function' ? v2gShot(String(room || 'scope') + v.id) : '#2A2620');
  const w = (typeof walkFor === 'function') ? walkFor(v.walk) : null;
  /* Name, walk and date ride the tile the way a photo's do, rather than
     taking a column of their own beside it — the frame is the thing worth
     the space here. */
  const meta = [v.name, w ? w.short + ' walk' : '', w ? w.date : ''].filter(Boolean).join(' · ');
  return `<button class="ref-vid" style="background:${poster}"
      onclick="event.stopPropagation();openVideoModal(${v.id}, {})"
      title="${esc(meta)}">
      <span class="pgd-vid-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2l11 6.8-11 6.8z"/></svg></span>
      <span class="ref-vid-hov">${esc(meta)}</span>
    </button>`;
}

/* level: 'scope' | 'group' | 'task'. key: room name for group/task. */
/* At scope the reference clip is the property walkthrough when one exists,
   and otherwise every room's, newest first — at this level all of it is
   reference for the same building. */
function _scopeRefVideos(){
  if(typeof VIDEOS === 'undefined') return [];
  const wide = VIDEOS.filter(v => v.scope);
  const rest = VIDEOS.filter(v => !v.scope).sort((a, b) => (b.at || 0) - (a.at || 0));
  return [...wide, ...rest];
}
function refModuleHtml(level, key, vids){
  /* Reference lives in the Media tab now. Returning early rather than
     unpicking three call sites, so it is one line to bring back. */
  return '';
  const v = (vids && vids.length) ? vids[0] : null;
  const nMore = Math.max(0, (vids || []).length - 1);
  const area = _measArea(level, key);
  /* On a task the footage and the measurements are the room's, not the
     line's, so the module says whose they are rather than leaving the
     reader to assume they belong to the task they opened. */
  const who = (level === 'scope') ? 'Scope' : (key || 'Group');
  const vidOpen = "toast('Opens the video scoping in the left panel')";
  return `<div class="pgd-hdr-box sec-refmod">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">${esc(who)} reference <span class="sec-mod-count is-static">&bull; ${(vids || []).length} ${((vids || []).length === 1) ? 'video' : 'videos'}${area ? ' &bull; ' + area : ''}</span></div>
    </div>
    <button class="mod-fold ref-fold" onclick="event.stopPropagation();refToggle()"
      aria-expanded="${REF_OPEN}" title="${REF_OPEN ? 'Hide reference' : 'Show reference'}">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>
    </button>
    <div class="ref-body">
      <div class="ref-col ref-col-vid">
        <button type="button" class="ref-colhd" onclick="event.stopPropagation();${vidOpen}"
          title="Video scoping">Video${nMore ? ` <span class="ref-more">+${nMore}</span>` : ''}</button>
        <div class="ref-vidrow">${_refVidTileHtml(v, key)}</div>
      </div>
      <div class="ref-col ref-col-meas">
        <button type="button" class="ref-colhd is-link" onclick="event.stopPropagation();openFloorPlan()"
          title="Open the measurements tab">Measurements</button>
        ${_measBodyHtml(level, key)}
      </div>
    </div>
  </div>`;
}

const PGD_OPEN_ROWS = new Set();
/* Which options are showing their line items. Empty by default, so every
   option opens shut — the task reads as its choices first. */
const OPT_OPEN = new Set();
function toggleOption(id){
  const k = String(id);
  if(OPT_OPEN.has(k)) OPT_OPEN.delete(k); else OPT_OPEN.add(k);
  if(typeof renderWork === 'function') renderWork();
}
function _pgdCloseRows(except){
  document.querySelectorAll('.pgd-tk-row.is-open').forEach(r => {
    if(r === except) return;
    const b = r.parentElement && r.parentElement.querySelector(':scope > .pgd-tk-lines');
    if(b) b.hidden = true;
    r.classList.remove('is-open');
    r.setAttribute('aria-expanded', 'false');
  });
}
function pgdRowToggle(e, id, row){
  /* The controls inside the row do their own thing; don't also toggle. */
  if(e && e.target && e.target.closest &&
     e.target.closest('.pgd-tk-files, .pgd-tk-nav, .pgd-ln-nav, .se-modal, .se-modal-scrim')) return;
  /* Picking a row also points the notes module at it — the note you want
     while reading a row is that row's. Clicking it again lets go. */
  if(typeof noteSetTask === 'function'){
    document.querySelectorAll('.pgd-tk-row.is-noted').forEach(r => r.classList.remove('is-noted'));
    noteSetTask(id);
    if(PGD_NOTE_TASK === id && row) row.classList.add('is-noted');
  }
  const wrap = row && row.parentElement;
  const box = wrap && wrap.querySelector(':scope > .pgd-tk-lines');
  /* A task with no lines has nothing to open, but picking it is still
     picking it — so the row that was open closes, the same as it would
     for any other. */
  if(!box){ _pgdCloseRows(row); PGD_OPEN_ROWS.clear(); return; }
  const open = box.hidden;
  /* One row at a time. Several open at once pushed the row you were
     reading off the screen as you opened the next, and the lines of two
     tasks sitting under one another on the same grid read as one list. */
  if(open){ _pgdCloseRows(row); PGD_OPEN_ROWS.clear(); }
  box.hidden = !open;
  row.classList.toggle('is-open', open);
  row.setAttribute('aria-expanded', open);
  if(open) PGD_OPEN_ROWS.add(id); else PGD_OPEN_ROWS.delete(id);
}

/* One photo tile — 170px, GROUP chip on group-scope shots, date and
   milestone walk underneath. Shared by the group page and the scope
   page so the two strips stay identical. `labelName` is what the
   tooltip names the tile's context: the group on the group page, the
   photo's own room in the scope-wide strip. */
/* ── Photo manager ───────────────────────────────────────────────────
   A modal over the page rather than a route: closing puts you back exactly
   where you were, with nothing to restore. */
/* Which photo is open, or null for the grid. */
/* Move and Copy share a target list; this is which verb is armed. */
let pmVidSel = new Set();
function pmToggleVidSel(id){
  if(pmVidSel.has(id)) pmVidSel.delete(id); else pmVidSel.add(id);
  renderPhotoManager();
}
/* A video belongs to a room — it is the footage of that room, not of a
   line item — so with one in the selection the task targets and Copy
   both go quiet rather than offering something that cannot be done. */
function pmSelHasVideo(){ return pmVidSel.size > 0; }
let pmMoveMode = 'move';
let pmMenuOpen = false;
let pmDeleteConfirm = false;

function pmToggleMenu(){
  pmMenuOpen = !pmMenuOpen;
  pmDeleteConfirm = false;
  renderPhotoManager();
}
function pmSetMoveMode(mode){
  pmMoveMode = mode;
  /* Same two surfaces: the segmented Move / Copy switch lives in a menu
     that the overlay owns when the overlay is what is open. */
  if(typeof _poFooterRefresh === 'function' && _poFooterRefresh(__poCurrentPid)) return;
  renderPhotoManager();
}
function pmAskDelete(){
  pmDeleteConfirm = true;
  pmMenuOpen = false;
  renderPhotoManager();
}
function pmCancelDelete(){
  pmDeleteConfirm = false;
  renderPhotoManager();
}
/* The per-task count the Files column and the completeness states read is
   held on the task, not derived from PHOTOS — so it has to be brought back
   into line after anything that moves photos around. */
function pmSyncTaskCounts(){
  if(typeof TASKS === 'undefined') return;
  TASKS.forEach(t => {
    t.photos = (typeof PHOTOS !== 'undefined' ? PHOTOS : [])
      .filter(p => p.kind === 'task' && p.task === t.code).length;
  });
}
/* Deleting media is two steps, not one. The first takes it off the scope
   and parks it in Unassigned — a photo removed from a task is nearly
   always still a photo of the house, and the mistake people actually make
   is binning something they needed. Unassigned is the last stop: delete
   from there and it is gone.

   A mixed selection takes the gentler reading — if anything in it is
   still filed somewhere, the whole lot is unfiled rather than destroyed. */
function pmSelIsAllUnassigned(){
  const sel = PHOTOS.filter(p => pmSel.has(p.id));
  if(pmVidSel.size) return false;        // a video lives in a room, never here
  return sel.length > 0 && sel.every(p => p.kind === 'unsorted');
}
function pmDeleteSelected(){
  const ids = new Set(pmSel), vids = new Set(pmVidSel);
  const n = ids.size + vids.size;
  if(!n) return;
  const forGood = pmSelIsAllUnassigned();
  if(forGood){
    PHOTOS = PHOTOS.filter(p => !ids.has(p.id));
  } else {
    if(ids.size) PHOTOS.forEach(p => {
      if(!ids.has(p.id)) return;
      p.kind = 'unsorted'; p.room = 'Property'; p.task = null;
    });
    if(vids.size && typeof VIDEOS !== 'undefined') VIDEOS = VIDEOS.filter(v => !vids.has(v.id));
  }
  pmSel = new Set(); pmVidSel = new Set();
  pmDeleteConfirm = false;
  pmSyncTaskCounts();
  if(typeof toast === 'function')
    toast(forGood ? `${n} photo${n === 1 ? '' : 's'} deleted`
                  : `${n} item${n === 1 ? '' : 's'} moved to Unassigned`);
  if(typeof renderAll === 'function') renderAll();
  renderPhotoManager();
}
/* One entry point for both verbs. target is {kind:'unsorted'},
   {kind:'group', room} or {kind:'task', room, task}. */
function pmApplySelectionTo(target){
  const chosen = PHOTOS.filter(p => pmSel.has(p.id));
  const vids = (typeof VIDEOS !== 'undefined') ? VIDEOS.filter(v => pmVidSel.has(v.id)) : [];
  if(!chosen.length && !vids.length) return;
  /* A video only ever lands in a room. A task target moves the photos
     and puts the footage in that task's room. */
  if(vids.length && target.kind !== 'unsorted'){
    const room = target.room || null;
    if(room) vids.forEach(v => { v.room = room; });
  }
  const stamp = p => {
    p.kind = target.kind;
    p.room = target.kind === 'unsorted' ? 'Property' : (target.kind === 'scope' ? null : target.room);
    p.task = target.kind === 'task' ? target.task : null;
  };
  if(pmMoveMode === 'copy'){
    // A copy keeps the seed so it renders as the same picture, and takes a
    // fresh id so the two can be selected and deleted independently.
    let nextId = PHOTOS.reduce((n, p) => Math.max(n, p.id || 0), 0);
    chosen.forEach(p => {
      const c = {...p, id: ++nextId};
      stamp(c);
      PHOTOS.push(c);
    });
  } else {
    chosen.forEach(stamp);
  }
  const n = chosen.length + vids.length;
  pmSel = new Set(); pmVidSel = new Set();
  pmMenuOpen = false;
  pmSyncTaskCounts();
  if(typeof toast === 'function')
    toast(`${n} item${n === 1 ? '' : 's'} ${pmMoveMode === 'copy' ? 'copied' : 'moved'}`);
  if(typeof renderAll === 'function') renderAll();
  renderPhotoManager();
}
/* Every place a photo can live, in the order the sidebar lists them. */
function _pmTargetsHtml(){
  const rooms = [...new Set((typeof TASKS !== 'undefined' ? TASKS : []).map(t => t.room))];
  /* A task row used to go dead whenever the selection held footage, which
     took half the list away and said why only in a native tooltip nobody
     reads on a disabled control. The row works now: the photos land on the
     task and the video files to its room, and the sub-label says so. */
  const hasVid = (typeof pmSelHasVideo === 'function') && pmSelHasVideo();
  const row = (target, label, sub, cls) =>
    `<button type="button" class="pm-tg${cls ? ' ' + cls : ''}"
       onclick="pmApplySelectionTo(${esc(JSON.stringify(target))})">
       <span class="pm-tg-l">${esc(label)}</span>
       ${sub ? `<span class="pm-tg-sub">${esc(sub)}</span>` : ''}
     </button>`;
  const unsorted = row({kind:'unsorted'}, 'Unassigned',
    pmMoveMode === 'copy' ? 'add a copy' : 'remove from task', 'is-unsorted');
  const body = rooms.map(r => {
    const tasks = TASKS.filter(t => t.room === r);
    return row({kind:'group', room:r}, r, 'group photos', 'is-group')
      + tasks.map(t => row({kind:'task', room:r, task:t.code}, t.name,
          hasVid ? 'video to ' + r : '', 'is-task')).join('');
  }).join('');
  return unsorted + body;
}

let pmPhoto = null;

/* Everything on screen, flattened in display order — prev/next run through
   the lot rather than dead-ending at each section. */
function _pmFlat(){
  const out = [];
  _pmSections().forEach(s => s.photos.forEach(p => out.push({photo:p, section:s.title})));
  return out;
}
function pmOpenPhoto(id){
  pmPhoto = id;
  pmVideo = null;   // a still from the strip replaces the video, not stacks on it
  renderPhotoManager();
}
/* "All photos" means all of them. It used to drop back into whichever
   context the item was opened from — a single task's grid, say — which is
   the same few tiles you just came out of and reads as a dead end.

   It goes to the scope gallery instead, scrolled to the section the item
   belongs to. You get the whole project, positioned where you were, so the
   photos either side of your task are one scroll away rather than behind a
   close and two clicks. */
function pmBackToGrid(){
  const fromPhoto = pmPhoto;
  const fromVideo = pmVideo;
  /* Which section to land on. A photo's section is its task when it has one
     and its room otherwise; a video always belongs to its room. Worked out
     before the context changes, because the answer comes from the item. */
  let anchor = null;
  if(fromPhoto !== null){
    const p = (PHOTOS || []).find(x => x.id === fromPhoto);
    if(p){
      if(p.kind === 'task' && p.task){
        const t = (TASKS || []).find(x => x.code === p.task);
        anchor = t ? 't' + t.id : null;
      } else if(p.kind === 'group' && p.room){
        anchor = 'g' + p.room;
      } else if(p.kind === 'curbside'){
        anchor = 'curb';
      } else {
        anchor = 'unsorted';
      }
    }
  } else if(fromVideo !== null){
    const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === fromVideo) : null;
    if(v && v.room) anchor = 'g' + v.room;
  }

  pmPhoto = null;
  pmVideo = null;
  pmCtx = {scope:'scope'};
  renderPhotoManager();

  /* Prefer the tile itself so the eye lands on the exact photo; fall back to
     the section header when the tile isn't in the scope list — a task photo
     whose section is collapsed out, for instance. */
  const tile = (fromPhoto !== null && document.querySelector)
    ? document.querySelector(`.pm-tile[data-pm-id="${fromPhoto}"]`) : null;
  const sec = (!tile && anchor && document.querySelector)
    ? document.querySelector(`.pm-sec[data-k="${anchor}"]`) : null;
  const target = tile || sec;
  if(target && target.scrollIntoView) target.scrollIntoView({block: tile ? 'center' : 'start'});
}
function pmStep(delta){
  const flat = _pmFlat();
  const i = flat.findIndex(x => x.photo.id === pmPhoto);
  if(i < 0) return;
  const next = flat[(i + delta + flat.length) % flat.length];
  pmPhoto = next.photo.id;
  renderPhotoManager();
}
/* The detail pane, built from the lightbox's own renderers. They write into
   #poLeft / #poDetail / #poFooter, so those ids have to exist before the
   calls — hence the two-step: markup in, then fill. */
let pmVideo = null;   // video open in the manager's stage

/* Which sections the manager lists. Defaults to the ones holding something,
   because that's what you came to look at — but "all" has to stay reachable,
   since an empty section is the only place to drop files onto a task that
   has none. Reset on close: a filter that survives the modal would have you
   reopening to a view you set for a different question. */
let pmShowAll = false;

function _pmSecHasMedia(sec){
  if(sec.photos && sec.photos.length) return true;
  // A group section counts its videos too — a room can hold footage before
  // anyone has pulled a still out of it.
  if(sec.kind === 'group' && sec.dest && sec.dest.room && typeof videosForGroup === 'function'){
    return videosForGroup(sec.dest.room).length > 0;
  }
  return false;
}

function pmSetShowAll(on){
  if(pmShowAll === !!on) return;
  pmShowAll = !!on;
  if(typeof _mediaApply === 'function') _mediaApply();
  else renderPhotoManager();
}

/* Opening a video from the grid used to raise the standalone lightbox on top
   of the manager — a second full-screen takeover over the first, with its own
   scrim and its own close button. A video is one more piece of media in this
   gallery, so it opens the way a photo does: in the manager's own stage, same
   dark ground, same back button. */
function pmOpenVideo(id){
  pmVideo = id;
  pmPhoto = null;
  renderPhotoManager();
  /* Full size builds its own panel rather than going through the tray's
     render, so it needs its own nudge to the end of the thread — otherwise
     expanding a conversation drops you back at its first line. */
  if(typeof _v2gThreadToEnd === 'function') _v2gThreadToEnd();
}

function _pmPhotoModeHtml(){
  if(pmVideo !== null){
    /* is-vid so the chat can be laid out here the way it is in the tray —
       this is the same panel at a different size, and it was getting none of
       the tray's column rules, so .v2g-chat had no height and the thread
       rendered at zero. is-light because the conversation is the panel's
       content now: the dark treatment was designed when this pane held a
       photo's metadata, and white text rules were never written for it. */
    return `<div class="pm-photo-stage">
      <div class="pm-photo-panes po-card-body is-vid is-light">
        <div class="po-left" id="poLeft"></div>
        <div class="po-right" id="poRight">
          <div class="po-detail" id="poDetail"></div>
          <div class="po-footer" id="poFooter"></div>
        </div>
      </div>
    </div>`;
  }
  const flat = _pmFlat();
  const i = flat.findIndex(x => x.photo.id === pmPhoto);
  if(i < 0) return '';
  const cur = flat[i];
  // No bar of its own: back sits in the header, the hero counts the set, and
  // the section name was repeating the title beside it.
  return `<div class="pm-photo-stage">
      <div class="pm-photo-panes po-card-body is-light">
        <div class="po-left" id="poLeft"></div>
        <div class="po-right" id="poRight">
          <div class="po-detail" id="poDetail"></div>
          <div class="po-footer" id="poFooter"></div>
        </div>
      </div>
    </div>`;
}
/* The lightbox derives its nav, its "N of M" and its filmstrip from
   _poSiblingsFor. Pointing that at the takeover's flat list while the manager
   is open makes all three agree with the sections on screen — otherwise the
   hero pages through one task while the header counts eighteen. */
if(typeof _poSiblingsFor === 'function' && !window.__kaiPoSibsWrapped){
  window.__kaiPoSibsWrapped = true;
  const _poSibsOrig = _poSiblingsFor;
  _poSiblingsFor = function(photo){
    if(pmCtx && pmPhoto !== null) return _pmFlat().map(x => x.photo);
    return _poSibsOrig(photo);
  };
}
/* Its arrows call openGalleryPhoto, which would raise the popup on top of the
   takeover. Inside the manager they move the manager instead. */
if(typeof openGalleryPhoto === 'function' && !window.__kaiPoOpenWrapped){
  window.__kaiPoOpenWrapped = true;
  const _poOpenOrig = openGalleryPhoto;
  openGalleryPhoto = function(pid){
    if(pmCtx){ pmOpenPhoto(pid); return; }
    return _poOpenOrig(pid);
  };
}
function _pmFillPhotoPanes(){
  /* Moving the open photo to another room takes it out of this context, so
     the stage stops rendering — and the fill ran anyway, writing into panes
     that were no longer there. Fall back to the grid instead of throwing:
     the photo still exists, it just lives somewhere else now. */
  if((pmPhoto !== null || pmVideo !== null) && !document.querySelector('.pm-photo-stage')){
    if(pmPhoto !== null){ pmPhoto = null; renderPhotoManager(); }
    return;
  }
  if(pmVideo !== null){
    const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === pmVideo) : null;
    if(!v) return;
    if(typeof _poRenderVideoLeft === 'function')  _poRenderVideoLeft(v);
    if(typeof _poRenderVideoRight === 'function') _poRenderVideoRight(v);
    return;
  }
  if(pmPhoto === null) return;
  const photo = (typeof PHOTOS !== 'undefined' ? PHOTOS : []).find(p => p.id === pmPhoto);
  if(!photo) return;
  /* A group photo belongs to the room, not to a task. This used to hand it
     the room's first task, so the pane showed that task's id, contractor,
     labour and materials beside a photo with no relationship to it. */
  const task = photo.kind === 'task' ? TASKS.find(t => t.code === photo.task) : null;
  if(typeof _poRenderLeft === 'function') _poRenderLeft(photo, task);
  if(typeof _poRenderRight === 'function') _poRenderRight(photo, task);
}

let pmCtx = null;              // {scope:'group'|'task', room, taskId}
let pmSel = new Set();

function openPhotoManager(scope, key){
  _pmSetCtx((scope === 'task') ? {scope:'task', taskId: key}
    : (scope === 'scope') ? {scope:'scope'}
    : {scope:'group', room: key});
  MEDIA_VIEW = 'gallery';
  /* Follow the context on the rail too, so the left and the right agree
     about what is being looked at. */
  if(scope === 'task' && typeof selectTask === 'function') selectTask(key);
  else if(scope === 'group' && typeof selectGroup === 'function') selectGroup(key);
  if(workMode !== 'pano' && splitMode !== 'pano'){
    workMode = 'pano'; splitMode = null; _applyWorkMode();
  } else {
    renderWork();
  }
}
/* Nothing to close any more — the gallery is a tab, not a takeover. The
   name survives because a dozen call sites use it to mean "done here":
   drop the stage and repaint the grid. */
function closePhotoManager(){
  pmShowAll = false;
  pmSel = new Set();
  pmPhoto = null;
  pmMenuOpen = false;
  pmDeleteConfirm = false;
  if(typeof renderWork === 'function') renderWork();
}
/* The tile is the photo, so clicking it opens the photo. Selecting is
   the checkbox's job — a mode you opt into from the corner, not one the
   whole grid is silently in. Holding a modifier still gathers, because
   that is how a grid is expected to behave. */
function pmTileOpen(id, e){
  const ev = e || (typeof window !== 'undefined' ? window.event : null);
  if(ev && (ev.shiftKey || ev.metaKey || ev.ctrlKey)){
    if(ev.preventDefault) ev.preventDefault();
    pmToggleSel(id);
    return;
  }
  if(pmSel.size || (typeof MEDIA_SELECT !== 'undefined' && MEDIA_SELECT)){
    /* Already picking things out — a click keeps picking. */
    pmToggleSel(id);
    return;
  }
  if(typeof openGalleryPhotoModal === 'function') openGalleryPhotoModal(id);
  else if(typeof openGalleryPhoto === 'function') openGalleryPhoto(id);
}
function pmToggleSel(id){
  if(pmSel.has(id)) pmSel.delete(id); else pmSel.add(id);
  renderPhotoManager();
}
function pmClearSel(){
  pmVidSel = new Set();
  pmSel = new Set();
  pmMenuOpen = false;
  pmDeleteConfirm = false;
  renderPhotoManager();
}
/* Newest first. A photo's date is its walk's date, so this sorts by walk and
   the batches stack in the order they were taken. Photos with no resolvable
   walk keep their seed order at the end rather than jumping to the top. */
function _pmSortNewest(list){
  return (list || []).map((p, i) => {
    /* Guard on p.walk before asking: walkFor falls back to WALKS[0] for any
       id it doesn't know, null included, so an unguarded call hands a
       walk-less photo the first walk's date and sorts it as three months
       old the moment it's added. */
    const w = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
    /* Walk date when there is a walk; otherwise the moment it was added.
       Without the fallback an upload sorts as undated and sinks to the end
       of its section, which is where you least want the thing you just put
       there. */
    /* addedAt wins over the walk date when both exist. A video still is
       tagged to the initial walk because that's its provenance, but the
       walk is dated January and the frame landed a minute ago — sorting on
       the walk buried the thing the user just created at the bottom of the
       section. Arrival time is what "newest first" means here. */
    const t = p.addedAt ? p.addedAt : (w && w.date ? Date.parse(w.date) : NaN);
    return {p, i, t};
  }).sort((a, b) => {
    if(isNaN(a.t) && isNaN(b.t)) return a.i - b.i;
    if(isNaN(a.t)) return 1;
    if(isNaN(b.t)) return -1;
    return b.t - a.t || a.i - b.i;
  }).map(x => x.p);
}
/* What's on screen, in order. The group's own photos lead — they're the
   room-level record — then a section per task that has any. From a task it's
   that task first and the room's below, as context. */
/* Sections carry `dest` — the photo fields an upload landing here would take.
   That's what lets a drop or an add-tile skip a destination picker entirely:
   the section you dropped into IS the answer. */
/* ── Date bands ───────────────────────────────────────────────────────
   A band's number is counted from the start of the RECORD, not from the
   calendar: month #1 is the month of the earliest walk — the first time
   Kai saw the property — so "month #6" means six months into the job and
   survives a job that starts in October. The calendar date rides along
   beside it because the ordinal alone can't be checked against anything.

   Empty periods are skipped rather than drawn. That follows the design as
   drawn, and it is the one thing here I'd still argue about: on a
   renovation a three-month gap in a group is a finding, and skipping the
   bands both hides it and makes the counter look broken (#2 → #6). */
function _mediaTimeOf(p){
  if(!p) return NaN;
  if(p.addedAt) return p.addedAt;
  if(p.at && !p.walk) return p.at;
  const w = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
  if(w && w.date) return Date.parse(w.date);
  return p.at || NaN;
}
let _MEDIA_EPOCH = null;
function _mediaEpoch(){
  if(_MEDIA_EPOCH) return _MEDIA_EPOCH;
  let best = NaN;
  const ws = (typeof WALKS !== 'undefined') ? WALKS : [];
  ws.forEach(w => { const t = Date.parse(w.date); if(!isNaN(t) && (isNaN(best) || t < best)) best = t; });
  if(isNaN(best)) best = Date.now();
  _MEDIA_EPOCH = new Date(best);
  return _MEDIA_EPOCH;
}
const _MON3 = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/* Monday-anchored, so a week band never splits a working week. */
function _weekStart(d){
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
const _DAY_MS = 86400000;
/* key sorts, n counts from the epoch, label is what the band says. */
function _mediaBand(t, zoom){
  if(isNaN(t)) return {key:'~undated', n:0, label:'Undated', sort:Infinity};
  const d = new Date(t), e = _mediaEpoch();
  if(zoom === 'day'){
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const b = new Date(e.getFullYear(), e.getMonth(), e.getDate());
    const n = Math.round((a - b) / _DAY_MS) + 1;
    return {key:'d' + a.getTime(), n,
      label:`${_MON3[a.getMonth()]} ${a.getDate()}, ${a.getFullYear()}`, sort:a.getTime()};
  }
  if(zoom === 'week'){
    const a = _weekStart(d), b = _weekStart(e);
    const n = Math.round((a - b) / (_DAY_MS * 7)) + 1;
    const end = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6);
    const span = (a.getMonth() === end.getMonth())
      ? `${_MON3[a.getMonth()]} ${a.getDate()}–${end.getDate()}, ${a.getFullYear()}`
      : `${_MON3[a.getMonth()]} ${a.getDate()} – ${_MON3[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
    return {key:'w' + a.getTime(), n, label:span, sort:a.getTime()};
  }
  const n = (d.getFullYear() - e.getFullYear()) * 12 + (d.getMonth() - e.getMonth()) + 1;
  const a = new Date(d.getFullYear(), d.getMonth(), 1);
  return {key:'m' + a.getTime(), n,
    label:`${_MON3[a.getMonth()]} ${a.getFullYear()}`, sort:a.getTime()};
}
const _ZOOM_WORD = {day:'Day', week:'Week', month:'Month'};
/* The band label in two voices. The ordinal is scaffolding — it tells you
   where in the job you are, and it repeats down the whole column — so it
   stays tan. The date is the fact you came for, so it's ink. Both views
   build their bands from this, which is also what keeps the numbering
   identical between them: one epoch, one counter. */
function _bandParts(b, zoom){
  if(!b || b.n <= 0) return {ord:'', date:'Undated'};
  return {ord:`${_ZOOM_WORD[zoom] || 'Month'} #${b.n},`, date:b.label};
}
/* Caret shared by both bands, so the two can't drift apart. */
const _BAND_CAR = '<svg class="tlg-date-car" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>';
/* Newest band first, to match the newest-first order inside each one. */
function _mediaBands(items, zoom){
  const map = new Map();
  (items || []).forEach(it => {
    /* Callers hand in either a bare record or a {p} / {v} wrapper, since the
       gallery bands stills and footage in one pass. Reading the wrapper
       dated everything NaN and put the whole gallery in one Undated band. */
    const rec = (it && (it.p || it.v)) || it;
    const b = _mediaBand(_mediaTimeOf(rec), zoom);
    if(!map.has(b.key)) map.set(b.key, {...b, items:[]});
    map.get(b.key).items.push(it);
  });
  return [...map.values()].sort((a, b) => b.sort - a.sort);
}
function _mediaBandLabel(b, zoom){
  if(b.n <= 0) return 'Undated';
  return `${_ZOOM_WORD[zoom] || 'Month'} #${b.n}, ${b.label}`;
}
function _pmSections(){
  if(!pmCtx) return [];
  const all = (typeof PHOTOS !== 'undefined') ? PHOTOS : [];
  /* Curbside belongs to the property rather than to any room, and there's no
     "add a curbside photo" action, so it stays hidden when it's empty and
     accepts nothing. Unsorted used to work the same way; it's a real
     destination now — see below. */
  const bucket = s => (s.photos.length ? [s] : []);
  if(pmCtx.scope === 'task'){
    const t = TASKS.find(x => x.id === pmCtx.taskId);
    if(!t) return [];
    /* The room's own photos lead. They are the context this task sits in,
       and reading them first matches the trail above — scope, group, task. */
    return [
      {key:'group', title: t.room, kind:'group', dest:{kind:'group', room:t.room, task:null},
       photos: _pmSortNewest(all.filter(p => p.kind === 'group' && p.room === t.room))},
      {key:'task', title: t.name, kind:'task', dest:{kind:'task', room:t.room, task:t.code},
       photos: _pmSortNewest(all.filter(p => p.kind === 'task' && p.task === t.code))},
    ];
  }
  // Scope: the whole project. Curbside leads — it's the property rather
  // than any room — then every group with its tasks, Unsorted last.
  if(pmCtx.scope === 'scope'){
    /* Property first: it is the widest scope in the gallery, and the rooms
       below it are inside it. Curbside is a property shot too, so the two
       sit together at the top. */
    const secs = [...bucket({key:'scope', title:'Property', kind:'group', isGroup:false,
                   dest:{kind:'scope', room:null, task:null},
                   photos: _pmSortNewest(all.filter(p => p.kind === 'scope'))}),
                  ...bucket({key:'curb', title:'Curbside', kind:'group', dest:null, isGroup:false,
                   photos: _pmSortNewest(all.filter(p => p.kind === 'curbside'))})];
    /* Rooms with tasks, plus any room that holds media on its own. Before
       Kai runs there are no tasks, so keying the sections off TASKS alone
       meant a scope full of freshly uploaded video showed none of it. */
    const _rooms = [];
    const _seen = new Set();
    const _push = r => { if(r && !_seen.has(r)){ _seen.add(r); _rooms.push(r); } };
    if(typeof ROOMS !== 'undefined') ROOMS.forEach(r => {
      const hasTask  = TASKS.some(t => t.room === r);
      const hasPhoto = all.some(p => p.room === r && (p.kind === 'group' || p.kind === 'task'));
      const hasVid   = (typeof VIDEOS !== 'undefined') && VIDEOS.some(v => v.room === r);
      if(hasTask || hasPhoto || hasVid) _push(r);
    });
    TASKS.forEach(t => _push(t.room));
    /* CLUSTER BY. Groups rolls a room's task photos up into the room's own
       section — otherwise choosing Groups would hide most of the media,
       since nearly every shot is tagged to a task. Tasks keeps the
       interleave: the room's own section first (its untagged shots have
       nowhere else to go) and a section per task under it. */
    const _byGroup = MEDIA_CLUSTER === 'groups';
    _rooms.forEach(r => {
      const _codes = new Set(TASKS.filter(t => t.room === r).map(t => t.code));
      const _own = all.filter(p => p.kind === 'group' && p.room === r);
      const _theirs = all.filter(p => p.kind === 'task' && _codes.has(p.task));
      secs.push({key:'g' + r, title: r, kind:'group', dest:{kind:'group', room:r, task:null},
                 photos: _pmSortNewest(_byGroup ? _own.concat(_theirs) : _own)});
      if(_byGroup) return;
      TASKS.filter(t => t.room === r).forEach(t => {
        secs.push({key:'t' + t.id, title: t.name, kind:'task', dest:{kind:'task', room:r, task:t.code},
                   photos: _pmSortNewest(all.filter(p => p.kind === 'task' && p.task === t.code))});
      });
    });
    /* Unsorted always renders, last, and takes photos. It's the one place to
       put something that isn't a room's or a task's yet — without it there
       was nowhere to file a photo you can't place, which is what the photo
       drawer used to be for. It exists only inside this overlay: the scope
       has no Unsorted group and the left panel never shows one.
       room:'Project' matches what pmMovePhotos writes when you move a photo
       here, so the two paths produce identical records. */
    /* Property sits above Unsorted and is a real destination, not a
       holding pen: these are shots of the job as a whole — the elevation,
       the meter, the address plate — that belong to no one room. */
    secs.push({key:'unsorted', title:'Unassigned', kind:'group', isGroup:false,
               dest:{kind:'unsorted', room:'Property', task:null},
               photos: _pmSortNewest(all.filter(p => p.kind === 'unsorted'))});
    return secs;
  }
  const room = pmCtx.room;
  const out = [{key:'group', title: room, kind:'group', dest:{kind:'group', room, task:null},
                photos: _pmSortNewest(all.filter(p => p.kind === 'group' && p.room === room))}];
  TASKS.filter(t => t.room === room).forEach(t => {
    out.push({key:'t' + t.id, title: t.name, kind:'task', dest:{kind:'task', room, task:t.code},
              photos: _pmSortNewest(all.filter(p => p.kind === 'task' && p.task === t.code))});
  });
  // Unsorted is a scope-level section only: a photo nobody has assigned
  // isn't this room's, and listing it here would say it was.
  return out;
}
/* Sections keyed for lookup, so a drop or an add-tile can resolve its
   destination from the key alone without threading it through the DOM. */
function _pmSecByKey(k){ return _pmSections().find(s => s.key === k) || null; }

/* View all used to route to the Progress tab while a gear beside it opened
   the media manager — two buttons, and the one that named itself "View all"
   was the one that didn't show you everything. The gear is gone and View all
   inherits its job, so the label and the destination agree. Nothing routes
   to Progress from these rows now, so goToProgressPhotos() is retired. */

/* ── adding photos ────────────────────────────────────────────────
   The overlay owns the whole add path now. Two ways in, one code path:
   an add tile at the end of every section (B), and dropping files onto a
   section (C). Both resolve their destination from the section itself, so
   there is no "which task is this for?" picker anywhere — the answer is
   where you dropped it.

   A photo is an event, not a loose file: every one written here carries a
   person, a source and a timestamp, the same shape the seeded uploads have.
   Nothing lands without a destination. */

/* Whoever is adding. The demo has no session, so this reads the role off the
   shell's stored state and picks a matching person out of PHOTO_PEOPLE — the
   roster the activity feed already attributes to. Reusing it means an upload
   is credited to someone who appears elsewhere in the product rather than to
   a name invented for this one surface. */
function _pmMe(){
  let r = 'admin';
  try{
    const st = JSON.parse(localStorage.getItem('kai_comp_state') || '{}');
    if(st && st.role) r = String(st.role).toLowerCase();
  }catch(e){}
  const want = (r === 'contractor' || r === 'field') ? 'Field Agent'
             : (r === 'ops') ? 'Ops' : 'Manager';
  const pool = (typeof PHOTO_PEOPLE !== 'undefined')
    ? PHOTO_PEOPLE.filter(x => x.role === want) : [];
  if(pool.length) return pool[0].who;
  return (typeof PHOTO_PEOPLE !== 'undefined' && PHOTO_PEOPLE[0]) ? PHOTO_PEOPLE[0].who : 'Field agent';
}

/* The plus that closes every grid (B). Sized by the same track as the tiles
   around it, so a group section's add tile is small and a task's is large —
   it reads as one more slot in that section rather than a control bolted on. */
/* The add affordance lives in the section header, not the grid.
   It used to be a photo-sized dashed tile closing every grid, which meant
   scope view carried ~25 identical "Drop or browse" boxes — in a section
   with one or two photos the tile was a third of what you were looking at,
   and videos are about to double the section count. In the header it costs
   no grid space and the grid holds only real content.

   Still per-section, so the destination is still unambiguous — that's the
   thing worth keeping from the tile. Dragging onto the section works
   exactly as before, and the whole-section outline on dragover says where
   a file will land better than a tile ever did. */
/* A video in the grid. Reads as a video before it's read as anything else:
   a play badge over the frame and its length in the corner. Not clickable
   yet — the fullsize player with its own metadata is the next piece, and a
   tile that opens nothing is worse than a tile that doesn't offer to. */
function _pmVideoTileHtml(v){
  const len = (typeof _vidFmtDur === 'function' && v.dur) ? _vidFmtDur(v.dur) : '';
  /* Bottom right is when it was uploaded, matching the dates the photos
     carry under their tiles — it's the field you scan a section by. The
     running length is a property of the file rather than of the record, so
     it sits with the filename in the caption instead of competing for the
     same corner. */
  const stamp = v.at
    ? new Date(v.at).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})
    : '';
  /* Built like a photo tile, because in this grid it is one: tag at the top,
     provenance drawn in on hover, date in a caption underneath. It used to
     carry the date inside the frame and the filename permanently below —
     two conventions in a grid that already had one. */
  const meta = [v.name || 'Walkthrough video', len].filter(Boolean).join(' · ');
  const on = (typeof pmVidSel !== 'undefined') && pmVidSel.has(v.id);
  return `<div class="pm-tile pm-tile-video${on ? ' is-sel' : ''}" data-vid="${v.id}"
    ${on ? 'draggable="true" ondragstart="mdDragStart(event)" ondragend="mdDragEnd()"' : ''}>
    <button type="button" class="pm-check" role="checkbox" aria-checked="${on}"
      aria-label="Select video" onclick="event.stopPropagation();pmToggleVidSel(${v.id})">
      <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>
    </button>
    <div class="pm-vid-frame" role="button" tabindex="0"
         aria-label="${esc(meta)}${v.by ? ' — uploaded by ' + esc(v.by) : ''}"
         onclick="openVideoAny(${v.id})"
         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openVideoAny(${v.id});}">
      <span class="pm-vid-play" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M9 6.5l9 5.5-9 5.5z"/></svg>
      </span>
      <span class="pm-vid-tag">${esc(v.room || 'Property')}</span>
      <span class="pgd-photo-meta pm-vid-meta">
        <span class="pgd-photo-meta-walk">${esc(meta)}</span>
        <span class="pgd-photo-meta-row">
          <span class="pgd-photo-meta-by">${v.by ? esc(v.by) : ''}</span>
          <svg class="pgd-photo-src is-video" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.4" y="4" width="9" height="8"/><path d="M10.4 6.8l4.2-2v6.4l-4.2-2"/></svg>
        </span>
      </span>
    </div>
    <figcaption class="pgd-photo-cap">${stamp ? `<span class="pgd-photo-date">${esc(stamp)}</span>` : ''}</figcaption>
  </div>`;
}

/* Sized by the grid's own track, so it reads as the next slot in the
   section rather than as a control bolted to it. */
function _pmDropTileHtml(s){
  if(!s.dest) return '';
  return `<div class="pm-tile pm-drop-wrap">
    <div class="pm-drop-tile" id="pmdrop-${esc(s.key)}" tabindex="0" role="button"
    title="Drag photos here, or click to browse"
    onclick="pmBrowse('${esc(s.key)}')"
    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();pmBrowse('${esc(s.key)}');}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M12 4l-5 5M12 4l5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
    <span class="pm-drop-t">Drag here</span>
    <span class="pm-drop-s">or <b>browse</b></span>
  </div>
  <span class="pm-drop-cap" aria-hidden="true">&nbsp;</span>
  </div>`;   /* the wrapper was never closed — harmless while this tile came
                last, but leading the grid it swallowed every tile after it */
}

/* An empty section is a line, not a tile. The section itself still takes
   a drop — that is what lights up when you drag over it. */
function _pmEmptyHintHtml(s){
  return `<button type="button" class="pm-empty-hint" onclick="pmBrowse('${esc(s.key)}')"
    title="Drag media onto this section, or click to browse">Drop media here or <b>browse</b></button>`;
}
function _pmAddBtnHtml(s){
  if(!s.dest) return '';
  return `<button type="button" class="pm-sec-add" onclick="pmBrowse('${esc(s.key)}')"
            title="Add photos to ${esc(s.title)} — drag them onto this section, or click to browse"
            aria-label="Add photos to ${esc(s.title)}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          </button>`;
}

/* _pmAddStripHtml is retired. Empty sections use the same drop tile the
   populated ones close their grid with, so the affordance is one object
   that never changes shape.
*/


let pmDropKey = null;      // section currently under a drag
let pmJustAdded = [];      // ids to flash, so you can see what landed

/* The hidden input that fronts the OS file dialog. One element reused for
   every section — the destination rides in the onchange closure, not in the
   input — so the DOM doesn't collect one of these per section. */
function _pmFileInput(){
  let el = document.getElementById('pmFile');
  if(!el){
    el = document.createElement('input');
    el.type = 'file'; el.id = 'pmFile'; el.multiple = true; el.accept = 'image/*';
    el.style.display = 'none';
    document.body.appendChild(el);
  }
  return el;
}

/* Browsing opens the real file dialog. Nothing is written until files come
   back, so cancelling out adds nothing — which is the point: the click is the
   start of a choice, not the choice itself. */
function pmBrowse(key){
  const sec = _pmSecByKey(key);
  if(!sec || !sec.dest) return;
  const inp = _pmFileInput();
  inp.value = '';
  /* Copy the list out before resetting the input. inp.files is live, so
     clearing value first empties the very FileList we're about to read — the
     reset has to come after, and it has to come at all, or picking the same
     file twice in a row fires no change event. */
  inp.onchange = () => {
    const fs = Array.prototype.slice.call(inp.files || []);
    inp.value = '';
    pmIngest(key, fs);
  };
  inp.click();
}

/* Reads a File into a data URL, downscaled. Two reasons not to use
   URL.createObjectURL: the panel runs in a srcdoc iframe, so its origin is
   null and CSS refuses to fetch blob:null/... (the <img> hero resolves it,
   the tile's background-image silently doesn't) — and a phone photo dropped
   straight in is several megabytes held per tile. Longest edge is capped so
   the grid stays responsive with a real camera roll in it. */
function _pmReadImage(file, maxEdge){
  return new Promise(resolve => {
    const fr = new FileReader();
    fr.onerror = () => resolve(null);
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(fr.result);      // unreadable: keep the original
      img.onload = () => {
        const cap = maxEdge || 1400;
        const long = Math.max(img.width, img.height);
        if(long <= cap) return resolve(fr.result);
        const k = cap / long;
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        try{
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.82));
        }catch(e){ resolve(fr.result); }
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* Takes real File objects — from the dialog or from a drop — and writes one
   photo per image. The file itself is rendered, so what you dropped is what
   you see rather than a placeholder standing in for it. Non-images are
   skipped and counted rather than silently swallowed. */
function pmIngest(key, fileList){
  const sec = _pmSecByKey(key);
  if(!sec || !sec.dest) return 0;
  if(typeof PHOTOS === 'undefined') return 0;
  const files = Array.prototype.slice.call(fileList || []);
  if(!files.length) return 0;
  const imgs = files.filter(f => /^image\//.test(f.type || ''));
  const skipped = files.length - imgs.length;
  if(!imgs.length){
    if(typeof toast === 'function') toast('Only image files can be added');
    return 0;
  }
  const me = _pmMe();
  const now = Date.now();
  // Reading is async, so the writes are held until every file is in hand —
  // otherwise photos appear one at a time in whatever order decoding finishes.
  Promise.all(imgs.map(f => _pmReadImage(f))).then(srcs => {
    const ids = [];
    imgs.forEach((f, i) => {
      if(!srcs[i]) return;
      const id = PHOTOS.reduce((m, p) => Math.max(m, p.id || 0), 0) + 1;
      PHOTOS.unshift({
        id, seed: 1400 + id, room: sec.dest.room, kind: sec.dest.kind,
        task: sec.dest.task, walk: null, source: 'uploaded', by: me,
        addedAt: now + i,                  // newest-first sort has something to bite on
        src: srcs[i],
        fileName: f.name || ''
      });
      ids.push(id);
    });
    if(!ids.length){
      if(typeof toast === 'function') toast('Could not read those files');
      return;
    }
    pmJustAdded = ids;
    setTimeout(() => { pmJustAdded = []; if(pmCtx) renderPhotoManager(); }, 1600);
    if(typeof renderAll === 'function') renderAll();   // strips outside the overlay follow
    if(pmCtx) renderPhotoManager();
    if(typeof toast === 'function'){
      toast(ids.length + ' photo' + (ids.length === 1 ? '' : 's') + ' added to ' + sec.title
        + (skipped ? ' \u00b7 ' + skipped + ' non-image file' + (skipped === 1 ? '' : 's') + ' skipped' : ''));
    }
  });
  return imgs.length;
}

/* ── drop (C) ── every section is a target; the one under the cursor lights.
   dragenter/leave fire per descendant, so this tracks by key rather than
   counting enters, which is what makes the highlight stable across children. */
/* ── Dragging a selection somewhere ───────────────────────────────────
   Select, tick, drag. The destination is wherever you let go: a scope,
   group or task row in the rail, or a section of the gallery. Dropping
   asks move or copy, because the gesture says where but not which, and
   guessing wrong silently duplicates or empties a task.

   MEDIA_DRAG is a snapshot of the selection taken at dragstart, not a
   live read of pmSel — a render during the drag can clear the sets, and
   the drop has to still know what it is carrying. */
let MEDIA_DRAG = null;      // {ids:[photoId], vids:[videoId]}
let MD_ASK = null;          // {dest, label, x, y}
function mdDragStart(e){
  const ids = [...pmSel], vids = [...pmVidSel];
  if(!ids.length && !vids.length){ try{ e.preventDefault(); }catch(x){} return; }
  MEDIA_DRAG = {ids, vids};
  mdCloseAsk();
  document.body.classList.add('md-dragging');
  try{
    e.dataTransfer.setData('text/plain', 'kai-media');
    e.dataTransfer.effectAllowed = 'copyMove';
  }catch(x){}
}
function mdDragEnd(){
  MEDIA_DRAG = null;
  document.body.classList.remove('md-dragging', 'md-over-bin');
  document.querySelectorAll('.v2g-drop').forEach(el => el.classList.remove('v2g-drop'));
  if(typeof pmDropKey !== 'undefined'){ pmDropKey = null; _pmPaintDrop(); }
}
/* The rail speaks in rows; the gallery speaks in sections. Both resolve to
   the one shape pmApplySelectionTo already takes. */
function _mdDestFor(kind, id){
  if(kind === 'scope') return {kind:'scope', room:null, task:null};
  if(kind === 'group'){
    const g = String(id);
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.room === g || x.group === g) : null;
    return {kind:'group', room: (t ? t.room : g), task:null};
  }
  if(kind === 'task'){
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === id) : null;
    if(!t) return null;
    /* Footage used to refuse a task row outright, which made a selection of
       one video and three photos undraggable onto half the rail — and the
       row gave no reason, it simply never lit. A task still can't hold
       footage, so the video files to that task's room and the drop says so
       before it happens; the photos land on the task as asked. */
    return {kind:'task', room:t.room, task:t.code};
  }
  return null;   // 'new' — a task that does not exist yet takes no media
}
function _mdDestLabel(kind, id){
  if(kind === 'scope') return 'Property';
  if(kind === 'task'){
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === id) : null;
    if(!t) return 'this task';
    /* Say where the footage actually lands. A task holds photos; a video
       belongs to the room, so dropping a mixed selection on a task splits
       it — and the prompt names both halves rather than letting the toast
       be the first time you hear about it. */
    if(MEDIA_DRAG && MEDIA_DRAG.vids.length){
      return MEDIA_DRAG.ids.length
        ? `${t.name} · video to ${t.room}`
        : t.room;
    }
    return t.name;
  }
  return String(id);
}
/* Where the selection already lives. If every item is there, the row is
   not a destination and never lights up. */
function _mdSameDest(d){
  if(!MEDIA_DRAG || !d) return false;
  if(MEDIA_DRAG.vids.length) return false;
  const sel = PHOTOS.filter(p => MEDIA_DRAG.ids.indexOf(p.id) !== -1);
  if(!sel.length) return false;
  return sel.every(p => p.kind === d.kind
    && (p.room || null) === (d.kind === 'scope' ? null : d.room)
    && (p.task || null) === (d.task || null));
}
/* ── The prompt ───────────────────────────────────────────────────────
   At the pointer, not in a corner: the question is about the thing you
   just dropped, so it opens where you dropped it. */
/* "2 items" made the reader translate. Photos and videos have names, so
   the count uses them, and only falls back to "media" when the selection
   is a mix of both. */
function _mdCount(nP, nV){
  if(nP && nV) return (nP + nV) + ' media';
  if(nV) return nV + (nV === 1 ? ' video' : ' videos');
  return nP + (nP === 1 ? ' photo' : ' photos');
}
function mdAsk(e, dest, label){
  const drag = MEDIA_DRAG;
  if(!drag) return;
  /* Restore the selection the render may have cleared, so the buttons act
     on what was carried. */
  pmSel = new Set(drag.ids);
  pmVidSel = new Set(drag.vids);
  MD_ASK = {kind:'move', dest, label: label || '', x: e.clientX, y: e.clientY,
            drag, count: _mdCount(drag.ids.length, drag.vids.length),
            vid: drag.vids.length > 0};
  mdDragEnd();
  _mdPaintAsk();
}
/* The bin asks the same way the destinations do, in the same card at the
   same place — a delete is a drop like any other, and the one that cannot
   be undone is the one that should not change shape. */
function mdAskDelete(e){
  const drag = MEDIA_DRAG;
  if(!drag) return;
  pmSel = new Set(drag.ids);
  pmVidSel = new Set(drag.vids);
  MD_ASK = {kind:'delete', x: e.clientX, y: e.clientY, drag,
            forGood: pmSelIsAllUnassigned(),
            one: (drag.ids.length + drag.vids.length) === 1,
            count: _mdCount(drag.ids.length, drag.vids.length)};
  mdDragEnd();
  _mdPaintAsk();
}
function mdCloseAsk(){
  MD_ASK = null;
  const el = document.getElementById('mdAsk');
  if(el) el.remove();
}
function mdDo(mode){
  const a = MD_ASK;
  if(!a) return;
  mdCloseAsk();
  pmSel = new Set(a.drag.ids);
  pmVidSel = new Set(a.drag.vids);
  if(mode === 'delete'){ pmDeleteConfirm = false; pmDeleteSelected(); return; }
  pmMoveMode = mode;
  pmApplySelectionTo(a.dest);
}
/* Cancel puts the selection back rather than dropping it: the drag was
   the mistake, not the choosing. */
function mdCancel(){
  const a = MD_ASK;
  mdCloseAsk();
  if(a && a.drag){
    pmSel = new Set(a.drag.ids);
    pmVidSel = new Set(a.drag.vids);
    if(typeof renderPhotoManager === 'function') renderPhotoManager();
  }
}
function _mdPaintAsk(){
  const old = document.getElementById('mdAsk');
  if(old) old.remove();
  const a = MD_ASK;
  if(!a) return;
  const el = document.createElement('div');
  el.id = 'mdAsk';
  el.className = 'md-ask';
  el.innerHTML = a.kind === 'delete'
    ? `<div class="md-ask-hd">${a.forGood
          ? `Delete <b>${esc(a.count)}</b> for good?`
          : `Delete <b>${esc(a.count)}</b>? ${a.one ? 'It moves' : 'They move'} to Unassigned.`}</div>
       <div class="md-ask-acts">
         <button type="button" class="md-ask-btn is-danger" onclick="mdDo('delete')"
           >${a.forGood ? 'Delete for good' : 'Delete'}</button>
         <button type="button" class="md-ask-btn is-cancel" onclick="mdCancel()">Cancel</button>
       </div>`
    : `<div class="md-ask-hd">${esc(a.count)} to <b>${esc(a.label)}</b></div>
       <div class="md-ask-acts">
         <button type="button" class="md-ask-btn is-primary" onclick="mdDo('move')">Move here</button>
         <button type="button" class="md-ask-btn"${a.vid ? ' disabled title="A video can be moved, not copied"' : ''}
           onclick="mdDo('copy')">Copy here</button>
         <button type="button" class="md-ask-btn is-cancel" onclick="mdCancel()">Cancel</button>
       </div>`;
  document.body.appendChild(el);
  /* Keep it on screen: near the pointer, but nudged back inside the
     window when the drop happened against an edge. */
  const r = el.getBoundingClientRect();
  const x = Math.max(8, Math.min(a.x - r.width / 2, window.innerWidth - r.width - 8));
  const y = Math.max(8, Math.min(a.y + 12, window.innerHeight - r.height - 8));
  el.style.left = x + 'px';
  el.style.top = y + 'px';
}
/* ── The bin ──────────────────────────────────────────────────────────
   Only while something is in the air. A delete control that is always on
   screen is a control you can hit by accident; this one you have to carry
   something to. */
function mdBinOver(e){
  if(!MEDIA_DRAG) return;
  e.preventDefault();
  try{ e.dataTransfer.dropEffect = 'move'; }catch(x){}
  document.body.classList.add('md-over-bin');
}
function mdBinLeave(){ document.body.classList.remove('md-over-bin'); }
function mdBinDrop(e){
  e.preventDefault();
  mdAskDelete(e);
}
if(typeof window !== 'undefined' && !window.__kaiMdBound){
  window.__kaiMdBound = true;
  document.addEventListener('mousedown', e => {
    if(MD_ASK && !e.target.closest('#mdAsk')) mdCancel();
  });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && MD_ASK){ e.stopPropagation(); mdCancel(); }
  }, true);
  /* A drag that ends anywhere else — off the window, on a dead area —
     still has to put the page back. */
  document.addEventListener('dragend', () => { if(MEDIA_DRAG) mdDragEnd(); });
  document.addEventListener('drop', e => {
    if(MEDIA_DRAG && !e.target.closest('.pm-sec, .task-row, .grp-hdr, #sbHdr, #mdBin')) mdDragEnd();
  });
}
function pmDragOver(e, key){
  const sec = _pmSecByKey(key);
  if(!sec || !sec.dest) return;                      // no destination, no drop
  /* A section can't take the selection that is already sitting in it —
     dropping Cabinets photos on Cabinets is a no-op dressed as an action. */
  if(MEDIA_DRAG && _mdSameDest(sec.dest)) return;
  e.preventDefault();
  if(e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  if(pmDropKey !== key){
    pmDropKey = key;
    _pmPaintDrop();
  }
}
function pmDragLeave(e, key){
  // Only clear when the pointer has actually left the section, not merely
  // crossed onto one of its tiles.
  if(e.currentTarget.contains(e.relatedTarget)) return;
  if(pmDropKey === key){ pmDropKey = null; _pmPaintDrop(); }
}
function pmDrop(e, key){
  e.preventDefault();
  pmDropKey = null;
  _pmPaintDrop();
  /* Media dragged from inside the gallery: the section names its own
     destination, so the drop already knows where it landed and only has to
     ask which of the two things to do. */
  if(MEDIA_DRAG){
    const sec = _pmSecByKey(key);
    if(sec && sec.dest) mdAsk(e, sec.dest, sec.title);
    return;
  }
  // Only a drag carrying files does anything. Dragging something from inside
  // the page lands here too, and should be a no-op rather than an add.
  const files = (e.dataTransfer && e.dataTransfer.files) ? e.dataTransfer.files : null;
  if(files && files.length) pmIngest(key, files);
}
/* Repaint the highlight directly rather than re-rendering: a full render
   during a drag tears down the element the drag is over and the drop is lost. */
function _pmPaintDrop(){
  document.querySelectorAll('.pm-sec').forEach(el => {
    el.classList.toggle('is-drop', el.dataset.k === pmDropKey);
  });
}
/* The gallery opens at whichever level you were on, but the media above it
   is still there — a task's photos sit inside its group, and that group
   inside the scope. Without a way up, the only route back to the group's
   media was closing the gallery and reopening it from another header. */
function _pmCrumbsHtml(){
  if(!pmCtx) return '';
  const bits = [];
  const at = (label, fn) => fn
    ? `<button type="button" class="pm-crumb" onclick="${fn}">${esc(label)}</button>`
    : `<span class="pm-crumb is-here">${esc(label)}</span>`;
  const sep = '<span class="pm-crumb-sep">\u203a</span>';

  if(pmCtx.scope === 'scope'){
    bits.push(at('Scope', null));
  } else if(pmCtx.scope === 'group'){
    bits.push(at('Scope', "openPhotoManager('scope')"), sep, at(pmCtx.room || 'Group', null));
  } else {
    const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === pmCtx.taskId) : null;
    const room = t ? t.room : null;
    bits.push(at('Scope', "openPhotoManager('scope')"));
    if(room){
      bits.push(sep, at(room, `openPhotoManager('group','${String(room).replace(/'/g, "\\'")}')`));
    }
    bits.push(sep, at(t ? t.name : 'Task', null));
  }
  return `<nav class="pm-crumbs" aria-label="Gallery level">${bits.join('')}</nav>`;
}

function _pmTitle(){
  if(!pmCtx) return '';
  if(pmCtx.scope === 'scope') return 'Scope';
  if(pmCtx.scope === 'task'){
    const t = TASKS.find(x => x.id === pmCtx.taskId);
    return t ? t.name : 'Photos';
  }
  return pmCtx.room || 'Photos';
}
function renderPhotoManager(host){
  /* Called with a host by the Media tab; called bare by the dozens of
     existing actions (move, delete, select) that just want a repaint. */
  const el = host || document.getElementById('pmInline');
  if(!el) return;
  if(!pmCtx) pmCtx = {scope:'scope'};
  const allSecs = _pmSections();
  const withMedia = allSecs.filter(_pmSecHasMedia);
  /* The toggle is only a choice when the two views differ. All-empty or
     all-full and one side is a no-op, so that side is disabled rather than
     hidden — a control that comes and goes between contexts is harder to
     follow than one that greys out. */
  const canSplit = withMedia.length > 0 && withMedia.length < allSecs.length;
  const secs = (pmShowAll || !canSplit) ? allSecs : withMedia;
  // Count stays the whole context's total; it reports what's here, not what
  // the filter is currently showing.
  const total = allSecs.reduce((n, s) => n + s.photos.length, 0);
  // hideTag: every section header already names what its photos belong to,
  // so the tile's own corner tag would repeat it — "Cabinets" under a heading
  // that reads Cabinets.
  /* MANAGEMENT. In View the tick boxes aren't there at all, rather than
     hidden by opacity — browsing is the common case and a checkbox on
     every tile is a permanent invitation to a verb most viewers of this
     tab don't have. Edit puts them back, and with them the drag that
     moves a selection between sections. */
  /* The box is on every tile, always. Moving and deleting photos is most
     of what this surface is for, and putting the box behind an Edit tool
     made both of them a two-step job. Selecting is what arms the drag, so
     the tile still opens the photo until you tick it. */
  const tile = (p, i) => {
    const on = pmSel.has(p.id);
    const fresh = (typeof pmJustAdded !== 'undefined') && pmJustAdded.indexOf(p.id) !== -1;
    return `<div class="pm-tile${on ? ' is-sel' : ''}${fresh ? ' is-new' : ''}" data-pm-id="${p.id}"
      ${on ? 'draggable="true" ondragstart="mdDragStart(event)" ondragend="mdDragEnd()"' : ''}>
      <div class="pm-tile-open" onclick="pmTileOpen(${p.id},event)">${_pgdPhotoFigHtml(p, i, '', true)}</div>
      <button type="button" class="pm-check" role="checkbox" aria-checked="${on}"
        aria-label="Select photo" onclick="event.stopPropagation();pmToggleSel(${p.id})">
        <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>
      </button>
    </div>`;
  };
  /* Filtered to what will actually draw something: in Videos the photo
     sections have nothing to show, and in Photos the video-only ones
     don't either. */
  const _secDraws = s => {
    if(MEDIA_TYPE === 'videos'){
      return s.kind === 'group' && s.dest && s.dest.room
        && typeof videosForGroup === 'function' && videosForGroup(s.dest.room).length > 0;
    }
    if(s.photos.length) return true;
    return MEDIA_TYPE !== 'photos' && s.kind === 'group' && s.dest && s.dest.room
      && typeof videosForGroup === 'function' && videosForGroup(s.dest.room).length > 0;
  };
  /* "Every section" asks to see the empty ones — that is the whole point
     of the choice. The draw filter removed them again straight after the
     list had been widened to include them, so the toggle changed a flag
     and nothing else. Default still hides them. */
  const drawn = pmShowAll ? secs : secs.filter(_secDraws);
  const body = drawn.length
    ? drawn.map(s => `<section class="pm-sec is-${s.kind === 'task' ? 'task' : 'group'}" data-k="${esc(s.key)}"${s.dest
        ? ` ondragover="pmDragOver(event,'${esc(s.key)}')" ondragleave="pmDragLeave(event,'${esc(s.key)}')" ondrop="pmDrop(event,'${esc(s.key)}')"`
        : ''}>
        <div class="pm-sec-hd${s.kind === 'group' && s.dest && s.dest.room ? ' fgrp-bar' : ''}"${s.kind === 'group' && s.dest && s.dest.room
          ? ` data-fgrp="${esc(String(s.dest.room))}" onclick="if(!event.target.closest('button,a,input'))kaiFocusGroup(this.dataset.fgrp)"` : ''}>
          ${s.kind === 'group'
            ? `<span class="pm-sec-grouplbl"><span class="pm-sec-name is-group${s.dest && s.dest.room ? ' fgrp-link' : ''}"${s.dest && s.dest.room
                ? ` onclick="event.stopPropagation();selectGroup(this.closest('[data-fgrp]').dataset.fgrp)" title="Open only ${esc(s.title)}"` : ''}>${esc(s.title)}</span>${s.isGroup !== false ? ` <span class="pm-sec-kind">group</span>` : ''}</span>`
            : `<span class="pm-sec-name is-task"><i class="pm-sec-room">${esc((s.dest && s.dest.room) || '')}</i><span class="pm-sec-t" title="${esc(s.title)}">${esc(s.title)}</span></span>`}
          <span class="pm-sec-n">${s.photos.length} ${s.photos.length === 1 ? 'photo' : 'photos'}</span>
          ${_pmAddBtnHtml(s)}
        </div>
        ${(() => {
            /* Video tiles lead the group's grid. Group level only: footage is
               shot per room and belongs to the room, so listing it under a
               task would claim a scope it doesn't have — the frames pulled
               out of it are what belong to the task, and those are already
               here as photos. */
            const vids = (MEDIA_TYPE !== 'photos' && s.kind === 'group' && s.dest && s.dest.room && typeof videosForGroup === 'function')
              ? videosForGroup(s.dest.room) : [];
            /* Empty sections get the same tile, not a full-width strip. The
               strip was a different object doing the same job, so a section
               changed shape the moment its first photo landed — and the
               affordance moved from spanning the panel to closing a row. */
            const shots = (MEDIA_TYPE === 'videos') ? [] : s.photos;
            /* The add affordance closes the grid as a tile rather than
               sitting in the header as a plus. It's the same size as the
               thing it's asking for, and it's a real drop target — the
               header plus could only ever open a picker. */
            /* Leading the grid for the same reason it leads the reel — the
               way in holds one spot instead of drifting to the end of a
               long section. It keeps the grid's own track width here; a
               narrow tile would break the column rhythm. */
            /* ── Date bands inside the cluster ──────────────────────────
               Footage bands with the stills rather than leading the whole
               section: once the section is a run of dated bands, a video
               floating above the first label belongs to no band, which
               reads as a bug. Walk date or upload time puts it in one. */
            const items = vids.map(v => ({v})).concat(shots.map(p => ({p})));
            if(!items.length) return `<div class="pm-grid"></div>`;
            /* One running index across the bands so the lightbox keeps the
               section's order — a per-band index restarted the sequence at
               every label. */
            let _i = 0;
            const cell = it => it.v ? _pmVideoTileHtml(it.v) : tile(it.p, _i++);
            const bands = (typeof _mediaBands === 'function') ? _mediaBands(items, MEDIA_ZOOM) : [];
            if(bands.length < 2 && !(bands[0] && bands[0].n > 0)){
              return `<div class="pm-grid">${items.map(cell).join('')}</div>`;
            }
            /* Same component as the timeline's band: caret, ordinal, date,
               count — and collapsible, which is what the gallery has been
               missing. A scope's worth of media ran to thousands of pixels
               with no way to shut a month you'd already looked at. */
            return bands.map(b => {
              const k = s.key + '|' + b.key;
              const shut = !!PM_BAND_SHUT[k];
              const p = _bandParts(b, MEDIA_ZOOM);
              /* Counted the way the section header counts, with footage
                 named separately rather than folded into "photos" — a band
                 of two walkthroughs reading "2 photos" is just wrong. */
              const nv = b.items.filter(x => x.v).length, np = b.items.length - nv;
              const cnt = [np ? np + (np === 1 ? ' photo' : ' photos') : '',
                           nv ? nv + (nv === 1 ? ' video' : ' videos') : '']
                          .filter(Boolean).join(' · ') || 'No photos';
              return `<button type="button" class="pm-band${shut ? ' is-shut' : ''}"
                aria-expanded="${!shut}" onclick="pmBandToggle('${esc(k).replace(/'/g, "\\'")}')"
                title="${shut ? 'Show' : 'Hide'} ${esc(p.date)}">${_BAND_CAR}
                ${p.ord ? `<span class="pm-band-ord">${esc(p.ord)}</span>` : ''}
                <span class="pm-band-d">${esc(p.date)}</span>
                <span class="pm-band-n">${esc(cnt)}</span>
              </button>${shut ? '' : `<div class="pm-grid">${b.items.map(cell).join('')}</div>`}`;
            }).join('');
          })()}
      </section>`).join('')
    : `<div class="pm-empty">${MEDIA_TYPE === 'videos' ? 'No videos here.'
        : MEDIA_TYPE === 'photos' ? 'No photos here.' : 'No media here yet.'}</div>`;
  const _n = pmSel.size + pmVidSel.size;
  /* The bar is gone. What it offered — move, copy, delete — are all answers
     to "where does this belong", and the places that answer it are already
     on screen: the rail's scope, group and task rows, and the gallery's own
     sections. So the selection is dragged to them instead of naming them
     again in a menu, and the bin only exists while something is in the air.
     _unusedBarActs stays for the full-size overlay, which still shows the
     same two verbs for the one item it has open. */
  const _unusedBarActs = pmDeleteConfirm
    ? `<div class="pm-bar-confirm">
         <span class="pm-bar-warn">Delete ${_n} item${_n === 1 ? '' : 's'}?</span>
         <button type="button" class="pm-bar-btn" onclick="pmCancelDelete()">Cancel</button>
         <button type="button" class="pm-bar-btn is-danger" onclick="pmDeleteSelected()">Delete</button>
       </div>`
    : `<div class="pm-bar-acts">
         <button type="button" class="pm-bar-btn is-danger" onclick="pmAskDelete()">Delete</button>
         <span class="pm-menu-wrap">
           <button type="button" class="pm-bar-btn is-primary" onclick="pmToggleMenu()">Move or copy</button>
           ${pmMenuOpen ? `<div class="pm-menu" onclick="event.stopPropagation()">
             <div class="pm-menu-hd">
               <span class="pm-seg">
                 <button type="button" class="${pmMoveMode === 'move' ? 'on' : ''}" onclick="pmSetMoveMode('move')">Move</button>
                 <button type="button" class="${pmMoveMode === 'copy' ? 'on' : ''}" ${pmSelHasVideo() ? 'disabled title="A video can be moved, not copied"' : ''} onclick="pmSetMoveMode('copy')">Copy</button>
               </span>
               <div class="pm-menu-lbl">${_n} item${_n === 1 ? '' : 's'} to${pmSelHasVideo() ? ' &mdash; videos belong to a room' : ''}</div>
             </div>
             ${_pmTargetsHtml()}
           </div>` : ''}
         </span>
         <span class="pm-bar-div"></span>
         <button type="button" class="pm-bar-btn is-x" onclick="pmClearSel()"
           title="Close the selection" aria-label="Close the selection"
           ><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16"/></svg></button>
       </div>`;
  /* Grid only. Full-size seeds pmSel with the one open item so Delete and
     Move or copy can reuse the bulk actions — but that made the bulk bar
     appear underneath the stage's own footer, two rows of buttons for the
     same two verbs. The selection is machinery there, not a thing to
     report. */
  void _unusedBarActs;
  const bar = '';
  el.id = 'pmInline';
  el.innerHTML = `<div class="pm-panel is-inline" aria-label="Photos">
      <header class="pm-hd is-off" hidden>
        <div class="pm-hd-l">
          <div class="pm-title-row">
            <!-- No "All photos" button. The crumbs directly beside it already
                 lead back, and the first crumb is a wider target with a name
                 on it — two controls doing the same job, one of them
                 duplicating the trail it sat next to. -->
            <div class="pm-title-stack">
              ${_pmCrumbsHtml()}
              <div class="pm-title-line">
                <div class="pm-title">${esc(_pmTitle())}</div>
                <div class="pm-count">${total} photo${total === 1 ? '' : 's'}</div>
              </div>
            </div>
          </div>
        </div>
        <!-- Progress, then shrink, then close. All three are about the
             window rather than the media in it, so they read left to right
             as: what is happening, make it smaller, put it away. -->
        ${pmVideo !== null && typeof V2G_WALK !== 'undefined' && V2G_WALK
          ? '' : ''}
        ${pmVideo !== null
          ? `<button type="button" class="pm-shrink" onclick="poShrinkToTray(${pmVideo})" title="Shrink back to the panel" aria-label="Shrink back to the panel">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M13.5 6.5h-4v-4M9.5 6.5L14 2"/><path d="M2.5 9.5h4v4M6.5 9.5L2 14"/></svg>
            </button>` : ''}
        <button type="button" class="pm-close" onclick="closePhotoManager()" aria-label="Close">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>
        </button>
      </header>
      <div class="pm-body${(pmPhoto !== null || pmVideo !== null) ? ' is-photo' : ''}">${(pmPhoto !== null || pmVideo !== null) ? _pmPhotoModeHtml() : body}</div>
      ${bar}
    </div>`;
  _pmFillPhotoPanes();
}
/* Escape closes it, ahead of anything else listening. */
if(typeof window !== 'undefined' && !window.__kaiPmBound){
  window.__kaiPmBound = true;
  document.addEventListener('keydown', e => {
    if(!pmCtx) return;
    // Escape unwinds one level at a time: photo → grid → closed.
    if(e.key === 'Escape'){ e.stopPropagation(); pmPhoto !== null ? pmBackToGrid() : closePhotoManager(); }
    else if(pmPhoto !== null && e.key === 'ArrowLeft'){ e.stopPropagation(); pmStep(-1); }
    else if(pmPhoto !== null && e.key === 'ArrowRight'){ e.stopPropagation(); pmStep(1); }
  }, true);
}

function _pgdPhotoFigHtml(p, i, labelName, hideTag){
  const bg = _photoBg(p, i);
  const kindCls = p.kind === 'group' ? ' pgd-photo-group' : '';
  // Guarded on p.walk: walkFor(null) returns WALKS[0], which would caption an
  // uploaded photo with a walk it was never part of.
  const walk = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
  /* Corner tag names what the shot belongs to. A task shot is tagged with the
     task's name rather than its code — the code means nothing at a glance —
     capped at 18 characters so it can't push past the source badge. hideTag
     suppresses a tag that would only repeat the page you're already on. */
  const taskName = (p.kind === 'task' && p.task && typeof TASKS !== 'undefined')
    ? ((TASKS.find(x => x.code === p.task) || {}).name || p.task)
    : null;
  const clip = (str) => String(str).length > 18 ? String(str).slice(0, 17) + '…' : String(str);
  /* Anything that is not a room's or a task's belongs to the property —
     scope drops, curbside shots, unfiled ones. "Project" named the record
     they sit in rather than what they are of. */
  const tag = p.kind === 'group' ? (p.room || 'Group')
            : p.kind === 'task'  ? clip(taskName || 'Task')
            : 'Property';
  const tagChip = (hideTag && (tag === hideTag || taskName === hideTag))
    ? ''
    : `<span class="pgd-photo-groupbadge">${esc(tag)}</span>`;
  /* Source glyph: camera for captured on site, up-arrow for uploaded after,
     video for a still Kai pulled out of a walkthrough. It lives in the hover
     overlay rather than on the image, so it appears with the rest of the
     provenance instead of competing with the tag.

     "Video still" rather than a verb: captured and uploaded both name a
     person's action, and nobody performed this one — crediting a person with
     it would be false. Naming the artifact sidesteps that, and it's the same
     word in the fullsize caption, which the other two manage to spell two
     different ways (Captured/Camera, Uploaded/Upload). */
  const isUploaded = p.source === 'uploaded';
  const isVideo    = p.source === 'video';
  const srcVerb    = (isVideo || p._v2gAt != null) ? 'Video image still' : isUploaded ? 'Uploaded' : 'Captured';
  /* The verb used to lead this row, with the glyph on the right saying the
     same thing a second time — camera next to "Captured", up-arrow next to
     "Uploaded". The glyph is the compact form, so the words came out and
     the one fact the overlay didn't carry went in: when. */
  const whenLbl = _photoWhenLbl(p, walk);
  const _isVid = isVideo || p._v2gAt != null;
  const srcIcon = (p.source || _isVid)
    ? `<svg class="pgd-photo-src${_isVid ? ' is-video' : ''}" viewBox="0 0 16 16" aria-hidden="true">${
        _isVid     ? `<rect x="1.4" y="4" width="9" height="8"/><path d="M10.4 6.8l4.2-2v6.4l-4.2-2"/>`
      : isUploaded ? `<path d="M8 10.5V2.8M5.2 5.6L8 2.8l2.8 2.8"/><path d="M2.6 9.8v3.4h10.8V9.8"/>`
      :              `<path d="M2.4 5.4h2.4l1-1.6h4.4l1 1.6h2.4v7.4H2.4z"/><circle cx="8" cy="8.9" r="2.1"/>`}</svg>`
    : '';
  /* Date is the only thing under the tile. The walk name used to sit inline
     with it; it's in the tooltip now along with the author. A photo added in
     the manager has no walk to date it, so it falls back to when it landed —
     otherwise its caption is blank and the tile sits shorter than its
     neighbours. */
  /* Something added a moment ago is captioned "Now" rather than today's
     date — the date is what tells the older tiles apart, and on the newest
     tile it just repeats what the position already says. */
  const _added = p.addedAt
    ? ((Date.now() - p.addedAt < 6 * 60 * 60 * 1000)
        ? 'Now'
        : new Date(p.addedAt).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}))
    : '';
  /* Arrival time wins over the walk date, matching _pmSortNewest. A video
     still belongs to the initial walk by provenance but landed today, and
     captioning it January while sorting it first made a newest-first grid
     read as mis-sorted: three January tiles above a February one. The date
     under a tile has to be the date it was ordered by. */
  const dateLbl = _added
    ? `<span class="pgd-photo-date">${esc(_added)}</span>`
    : (walk && walk.date ? `<span class="pgd-photo-date">${esc(walk.date)}</span>` : '');
  /* Drawn into the tile on hover rather than left to the browser's title
     tooltip, which lags a second and looks like nothing else in the product.
     The same string still rides along as aria-label so it reaches screen
     readers — but not as title, or the OS tooltip would fire on top of this. */
  /* A still pulled from footage carries a timecode; that is more use in
     the corner than a camera glyph repeating what the still already is.
     Hovering shows the moment above it, and the always-on stamp stands
     down so the two are never on screen together. */
  /* Two rows, two right-hand values: the walk with the moment it came from,
     and the origin with its mark. Each label lines up with its own value. */
  const metaOverlay = (walk || p.by || srcIcon) ? `<span class="pgd-photo-meta">
            ${walk ? `<span class="pgd-photo-meta-row">
              <span class="pgd-photo-meta-walk">${esc(walk.short || walk.label)}</span>
              ${p._v2gAt != null ? `<span class="pgd-photo-meta-at">${_v2gStamp(p._v2gAt)}</span>` : ''}
            </span>` : ''}
            <span class="pgd-photo-meta-row">
              <span class="pgd-photo-meta-by">${
                [whenLbl ? esc(whenLbl) : '', p.by ? esc(p.by) : ''].filter(Boolean).join(' &middot; ')
              }</span>
              ${srcIcon}
            </span>
          </span>` : '';
  const tip = [
    esc(labelName),
    walk ? esc(walk.label) : '',
    p.by ? (isVideo ? `Video image still from a walkthrough uploaded by ${esc(p.by)}`
                    : `${isUploaded ? 'Uploaded' : 'Captured on site'} by ${esc(p.by)}`) : '',
  ].filter(Boolean).join(' · ');
  /* Stills pulled from the walkthrough carry the second they were taken
     from, so the reel can follow the video as it plays. */
  const atAttr = (p._v2gAt != null) ? ` data-at="${Math.round(p._v2gAt)}"` : '';
  /* The moment a still came from lives in the hover overlay. It used to be
     stamped on the tile as well, which put the same timecode on screen
     twice the moment you pointed at it. */
  const fromVid = '';
  const _sel = (typeof V2G_PSEL !== 'undefined' && V2G_PSEL.has(p.id));
  return `<figure class="pgd-photo-fig${_sel ? ' v2g-psel' : ''}"${atAttr} data-walk="${esc(p.walk || '')}" data-pid="${p.id||0}"
            ${_sel ? `draggable="true" ondragstart="v2gPhotoDrag(event)" ondragend="v2gDragEnd()"` : ''}>
          <button class="pgd-photo${kindCls}" data-task="${esc(p.task || '')}" data-pid="${p.id||0}" style="background:${bg}" onclick="v2gPhotoClick(event,${p.id||0})" aria-label="${tip}">${tagChip}${fromVid}${metaOverlay}<span class="v2g-pck"><svg viewBox="0 0 14 14"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>
          ${dateLbl}
        </figure>`;
}

/* The walkthrough as a tile in the group's reel, beside the stills it
   produced. It is media, so it lives where media lives — the module that
   used to carry it sat in the document flow and pushed the scope down the
   page, which is the whole reason it is gone.

   The tile carries one thing a photo tile doesn't: whether this group's
   audio has been recorded. That is the state someone is actually scanning
   for before a run, and putting it here is what lets the reel replace the
   module rather than merely hide it. */
function _pgdVideoFigHtml(v, room){
  /* The whole walkthrough. No audio state on it — audio is recorded per
     group and only there — so it reports how far the pass has got instead. */
  if(v && v.scope){
    v2gInit();
    const n = V2G ? V2G.groups.length : 0;
    const read = V2G ? V2G.groups.filter(x => x.state === 'done').length : 0;
    /* Named for the walk it is, matching the tag on the footage itself —
       "Walkthrough" said only what every video here already is. */
    const _w = (typeof walkFor === 'function') ? walkFor(v.walk || 'initial') : null;
    const _wk = (_w && (_w.short || _w.label)) || 'Initial';
    return `<figure class="pgd-photo-fig pgd-vid-fig">
      <button class="pgd-photo pgd-vid" style="background:${v2gShot('__scope')}"
              onclick="openVideoModal(${v.id})" aria-label="Full walkthrough · ${read} of ${n} groups read">
        <span class="pgd-photo-groupbadge">${esc(_wk)}</span>
        <span class="pgd-vid-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2l11 6.8-11 6.8z"/></svg></span>
        <span class="pgd-vid-aud${read === n ? ' is-ready' : ' is-todo'}">${read} of ${n} read</span>
      </button>
      <span class="pgd-photo-date">${n} groups</span>
    </figure>`;
  }
  const g = (typeof v2gFor === 'function') ? v2gFor(v.room || room) : null;
  const stills = (typeof stillsForVideo === 'function') ? stillsForVideo(v.id) : [];
  const poster = stills.length && typeof _photoBg === 'function'
    ? _photoBg(stills[0], 0)
    : (typeof v2gShot === 'function' ? v2gShot(String(v.room) + v.id) : '#2A2620');
  const len = (typeof _vidFmtDur === 'function' && v.dur) ? _vidFmtDur(v.dur) : '';
  const walk = (v.walk && typeof walkFor === 'function') ? walkFor(v.walk) : null;
  /* What has happened to this footage, not what it requires. "Needs audio"
     asserted a rule that is only true today — the broker's narration might
     carry a group, and the model that documents media regardless is already
     coming — so a chip built on that would have to be unlearned. Reporting
     state instead stays true through both eras: it says whether a take was
     added and whether Kai has read it, and never that anything is owed. */
  const take = g && g.takes ? g.takes.find(t => t.id === g.active) : null;
  const hasOwn = !!(take && take.own);
  /* The state belongs to the clip the group is working on, not to every
     clip it has ever held. A group with footage from an earlier walk and a
     new video on top was labelling all of them Not run, so one unread clip
     read as three. Older records are history and wear nothing. */
  const _current = !!(g && (!g.vidId || g.vidId === v.id));
  const ran = !!(g && g.state === 'done') || !_current;
  const running = _current && !!(g && g.state === 'running');
  const audioLbl = running ? 'Reading' : hasOwn ? 'Audio added' : 'Not read';
  const audioCls = running ? ' is-running' : hasOwn ? ' is-ready' : ' is-todo';
  const when = v.at
    ? ((Date.now() - v.at < 6 * 60 * 60 * 1000) ? 'Now'
       : new Date(v.at).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}))
    : (walk && walk.date ? walk.date : '');
  const tip = [esc(v.name || 'Walkthrough video'), walk ? esc(walk.label) : '', audioLbl]
              .filter(Boolean).join(' · ');
  return `<figure class="pgd-photo-fig pgd-vid-fig">
      <button class="pgd-photo pgd-vid" style="background:${poster}"
              onclick="openVideoModal(${v.id})" aria-label="${tip}">
        <span class="pgd-photo-groupbadge">${esc(v.room || room || 'Group')}</span>
        <span class="pgd-vid-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2l11 6.8-11 6.8z"/></svg></span>
        ${ran ? '' : `<span class="pgd-vid-aud${audioCls}">${esc(audioLbl)}</span>`}
      </button>
      ${when ? `<span class="pgd-photo-date">${esc(when)}</span>` : ''}
    </figure>`;
}

/* The group's clip on a task, entered at that task's moment. Distinct from
   the group tile only in where it starts and what it says — same video, same
   record, so nothing is duplicated in the gallery. */
function _pgdTaskVideoFigHtml(v, t){
  const g = (typeof v2gFor === 'function') ? v2gFor(t.room) : null;
  const at = (t._v2g && t._v2g.at) != null ? t._v2g.at : (g ? g.start : 0);
  const stills = (typeof stillsForVideo === 'function') ? stillsForVideo(v.id) : [];
  const poster = stills.length && typeof _photoBg === 'function'
    ? _photoBg(stills[0], 0)
    : (typeof v2gShot === 'function' ? v2gShot(String(v.room) + v.id) : '#2A2620');
  const stamp = (typeof v2gT === 'function') ? v2gT(at) : '';
  return `<figure class="pgd-photo-fig pgd-vid-fig">
      <button class="pgd-photo pgd-vid" style="background:${poster}"
              onclick="openVideoModal(${v.id}, {task:'${esc(t.code || '')}', at:${at}})"
              aria-label="${esc(t.room || '')} walkthrough from ${esc(stamp)}">
        <span class="pgd-photo-groupbadge">${esc(t.room || 'Group')}</span>
        <span class="pgd-vid-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2l11 6.8-11 6.8z"/></svg></span>
        <span class="pgd-vid-aud is-ready">From ${esc(stamp)}</span>
      </button>
      <span class="pgd-photo-date">Walkthrough</span>
    </figure>`;
}


/* ── Task header module ──────────────────────────────────────────────
   Level 3 of the same header pattern: scope opens with the scope box, a
   group with the group box, a task with this. Three bands separated by
   hairlines — identity (group · ID over the title, total right), the
   contractor field, then the description. The inner rows are the card's
   original markup, so spacing and widths match what was there before the
   modules were split out; status still joins the contractor row on its own
   at work / closeout. */
function _shopTaskHeaderHtml(t){
  if(!t) return '';
  // Change-tracking is recomputed here rather than passed in, so the module
  // stands alone; all three inputs are globals.
  const isTracking = !!__TASK_ORIGINALS[t.id];
  const wDesc = isTracking ? wasIndicator(t.id,'desc', t.desc) : '';
  const wGc   = isTracking ? wasIndicator(t.id,'gc',   t.gc)   : '';
  const ch = (field, cur) => isTracking && hasChanged(t.id, field, cur) ? ' is-changed' : '';
  // Delete stays discreet up here only when the card's action row isn't
  // already showing one — same rule the original card header used.
  const isApprovedTask = approved.has(t.id);
  // The eyebrow names the group the user actually navigated through, so it
  // follows the sidebar's grouping rather than always reading the room.
  const grpLbl = (typeof groupBy !== 'undefined' && groupBy === 'contractor')
    ? (t.gc || 'Unassigned') : (t.room || '—');
  const descSection = (() => {
    /* Collapsed by default: the description is reference material, not the
       thing you came to this card to do, so it costs a click rather than
       vertical space. The expanded flag and its toggle are the pair that
       already backed the old character-count fold. */
    const descText = t.desc || '';
    const isExpanded = _taskDetailsOpen(t);
    /* Custom tasks get an editable body with a prompt in place of the flat
       "No description" — the empty state has to be the thing you click. A
       template task keeps the read-only line: its wording belongs to the
       template, and this page can't be where it diverges. */
    const custom = isCustomTask(t);
    /* The custom branch emits its own .sec-taskcard-desc, so the wrapper
       below is skipped for it — nesting the editable div inside a second one
       left contenteditable on the inner element and the click target on the
       outer, so the field looked editable and wasn't. */
    /* Folded at 295 characters with a "more" link. A scoped description can
       run to several paragraphs, and at full length it pushed the products
       below it off the first screen — so the section that describes the work
       buried the work.

       Cut on the last space before the limit rather than mid-word, and only
       when there's enough beyond it to be worth hiding: folding a 300
       character string to save five is churn. The custom branch is
       contenteditable and never folds, since you can't type into a
       truncation. */
    /* The cut is CSS now — one line, clipped to whatever width the row
       leaves. Cutting the string at 295 characters as well meant the copy
       was truncated twice, at a length that had nothing to do with where
       the line actually ran out. 90 is roughly a line at this width: long
       enough to need the control, short enough that it never hides a
       description that was going to fit anyway. */
    /* Full prototype: the description always shows in full, no See all. */
    const _descOpen = true;
    const _descLong = descText.length > 90;
    const _descCut = descText;
    /* "See all" rather than "…more": the line is clipped by the column, not
       by a character count, so there is no ellipsis for the word to follow
       and nothing to read it as a continuation of. */
    const _descMore = false && _descLong
      ? `<button type="button" class="sec-desc-more"
          onclick="event.stopPropagation();toggleDescBody(${t.id})">${_descOpen ? 'See less' : 'See all'}</button>`
      : '';
    /* The control has to live OUTSIDE the clipped line, or the thing that
       reveals the hidden text is the first thing the clip hides. */
    const body = custom
      ? `<div class="sec-taskcard-desc is-editable${descText ? '' : ' is-blank'}"
           data-ph="Add a description" ${_editableAttrs(t.id, 'desc')}>${esc(descText)}</div>`
      : (descText
          ? esc(_descCut)
          : `<span class="sec-taskcard-desc-empty">No description</span>`);
    /* No fold. Two facts — who is doing it and what it is — are the two
       things you open a task to find, and hiding them behind a caret made
       the first act on every task a click that revealed what the module is
       for. Contractor leads, on its own line; the description follows as a
       single line that clips to the column with See all beside it. */
    void isExpanded;
    return `<div class="sec-taskcard-section sec-taskdesc is-open">
      <div class="sec-taskdesc-body">
        <div class="sec-taskdesc-gc">
        <span class="sec-taskcard-lbl">Contractor</span>
        ${hdrDdHtml('ddGc-' + t.id, t.gc || '', [{value:'', label:'Unassigned'}].concat(CONTRACTORS.map(c => ({value:c, label:c}))), 'setTaskContractor(' + t.id + ', __V__);requestSecTaskcardRerender()', (t.gc ? '' : 'is-un') + ch('gc', t.gc))}
        </div>
        <div class="sec-taskdesc-copy${_descOpen ? ' is-open' : ''}"><span class="sec-taskcard-lbl">Description</span>${custom ? body : `<div class="sec-taskcard-desc">${body}</div>`}${custom ? '' : _descMore}</div>
      </div>
    </div>`;
  })();
  /* Actions share the contractor's line. Delete sits here in every mode —
     draft included — so the icon has one home instead of moving between this
     line and the chips row above the price depending on stage and state.
     Approve only joins it where there's something to sign off: review and
     closeout, on a task that's actually scoped (a $0 task reads as "Missing
     details" in the sidebar and has nothing to approve yet). */
  // Review and approval both live in the sidebar now. The closeout sign-off
  // was the last one holding a spot in this header — a black Approve button
  // that appeared only at step 7 — and it's gone too, so the header reads and
  // never decides. Change-order approval below is a different decision on a
  // different object and stays.
  const _ckSvg = `<svg viewBox="0 0 24 24"><path d="M5 12l4 4 10-11"/></svg>`;
  // Delete lives in the group row's menu now — it's an odd thing to keep
  // beside a title, and the menu is where you act on a task anyway.
  const _trashBtn = '';
  let _actCls = '', _actBtns = '';
  // Two steps, and the same ink treatment as the task approval beside it.
  const _coOpen = (typeof taskHasOpenChangeOrder === 'function') && taskHasOpenChangeOrder(t);
  const _coConfirming = typeof coApproveConfirmId !== 'undefined' && coApproveConfirmId === t.id;
  const _coBtn = !_coOpen ? ''
    : _coConfirming
      ? `<button class="act cancel" onclick="event.stopPropagation();cancelCoApprove()">Cancel</button>`
        + `<button class="act approve" onclick="event.stopPropagation();confirmCoApprove(${t.id})">${_ckSvg} Confirm approve</button>`
      : `<button class="act approve" onclick="event.stopPropagation();askCoApprove(${t.id})">${_ckSvg} Approve change</button>`;
  const headerActions = `<div class="sec-taskhdr-acts${_actCls}">${_trashBtn}${_coBtn}${_actBtns}</div>`;
  /* Change-order warning, at the very top of the task. It's a statement
     about editing this task, so it leads the first module rather than
     sitting above the options list — which is now the last of four, and
     read as though only option edits carried the consequence.

     One string across every stage that shows it: work (steps 5 and 6) and
     closeout (step 7). The copy used to name a different trigger per mode —
     "the scope has been approved" vs "the closeout has been submitted" —
     but the consequence is identical either way, and naming the fields that
     carry it is more use than naming which gate you passed through. */
  const coApplies = PROJ_MODE === 'work' || PROJ_MODE === 'closeout';
  /* One banner in this slot. When Kai has something to say about this task
     the AI update takes it: the change-order line is a standing condition of
     editing at this stage and is true on every task on the page, while the
     update is about this one and carries the buttons. Two stacked read as
     one two-storey banner and the eye takes the top one, which was the
     generic half. The change-order line comes back once the update is
     cleared. */
  const _v2gBanner = (typeof v2gRecBannerHtml === 'function') ? v2gRecBannerHtml(t) : '';
  /* The standing "edits will create a change order" notice is gone. It said
     the same sentence on every approved task whether or not anyone was
     editing anything, so it was a permanent condition of the stage dressed
     as a warning — and it sat above the one module people came to read. The
     change order itself still announces itself when one is actually raised. */
  const coBannerInner = '';
  /* Status chip beside the task name. Every stage shows one, resolved by the
     same function the task rows and the sidebar use — Pending, Reviewed,
     Approved while the scope is being settled, then the work status once it
     is. Previously this was an approved-only chip that appeared at the
     construction stages and nowhere else. */
  const _hdrSt = (typeof _pgdRowStatusMeta === 'function') ? _pgdRowStatusMeta(t) : null;
  const approvedChip = '';
  /* The task's own group, resolved from the task rather than from whatever
     the rail last had selected — opening a task from search or from a photo
     shouldn't credit it to the group you were browsing. */
  /* The trail moved to the work surface's own navigation band, where it
     is on every tab rather than only on the ones that drew it. */
  return `<div class="pgd-hdr-box sec-taskhdr">
    ${coBannerInner}
    ${_v2gBanner}
    <div class="sec-taskcard-hdr">
      <div class="sec-taskcard-hdr-l">
        <span class="sec-taskhdr-eyerow">
          ${(()=>{
            /* Shares the eyebrow's line, ahead of the group and code. It
               keeps the left edge the title sits on while folding what used
               to be a row of its own into a line that was already there. */
            if(PROJ_MODE !== 'work' && PROJ_MODE !== 'closeout') return '';
            const k = (typeof taskCurrentStatusKey === 'function') ? taskCurrentStatusKey(t) : 'not_started';
            const meta = (typeof STATUS !== 'undefined' && STATUS[k]) ? STATUS[k] : null;
            const lbl = (typeof TUP_STATUSES !== 'undefined')
              ? ((TUP_STATUSES.find(o => o.key === k) || {}).label || '') : (meta ? meta.label : '');
            /* Same control as the rail — one way to move a task, wherever
               you happen to be looking at it. */
            return tsPillHtml(t, {cls: meta ? meta.cls : 's-notstarted', label: lbl});
          })()}
          ${(() => {
            /* Room · Category · ID. The category is dropped rather than
               shown empty when a task has none — a custom task typed from
               scratch has no trade until someone gives it one, and an empty
               segment between two separators reads as a missing value. */
            /* Group and category were the breadcrumb a second time, one line
               lower. The code is the part the crumbs don't carry, so it is
               the part that stays. */
            return `<span class="sec-taskcard-eyebrow">${esc(t.code)}</span>`;
          })()}
        </span>
        <div class="sec-taskhdr-title-row">
          ${(() => {
            /* Same mark on the task's own header, so opening a task you
               already decided says so without a trip back to the list. */
            const dec = (typeof _isDecisionStage === 'function') && _isDecisionStage()
              && (typeof _decisionSet === 'function') && _decisionSet().has(t.id);
            if(!dec) return '';
            const tone = (typeof _decisionVerb === 'function' && _decisionVerb() === 'approve')
              ? 'is-approve' : 'is-review';
            return `<span class="sec-taskhdr-chk ${tone}" title="${esc(_decisionWords().done)}">
              <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>
            </span>`;
          })()}
          ${(() => {
            /* The flag the rail and the group table already show, on the card
               you land on from them. Without it, following a flagged row into
               the editor lost the one mark that said why you came — the
               field it points at is red, but nothing named it as a flag.
               Same predicate and same artwork as the other two surfaces. */
            if(typeof _pgdTaskIsFlagged !== 'function' || !_pgdTaskIsFlagged(t)) return '';
            const why = (typeof _taskFlagTitle === 'function') ? _taskFlagTitle(t) : '';
            const _tone = (typeof _taskFlagIsInfo === 'function' && _taskFlagIsInfo(t)) ? ' is-info' : '';
            return `<span class="sec-taskcard-flag${_tone}" title="${esc(why)}" aria-label="${esc(why)}" role="img">${
              (typeof _flagIconSvg === 'function') ? _flagIconSvg() : ''}</span>`;
          })()}
          ${/* One mark for a pending change order, beside the name, the same
                filled triangle the document's bar carries. */
            (typeof taskHasAnyChangeOrder === 'function' && taskHasAnyChangeOrder(t))
              ? `<span class="sec-taskcard-co" title="A change order on this task is waiting on a decision"
                  aria-label="Pending change order" role="img">${
                  (typeof _icoCoPending === 'function') ? _icoCoPending() : ''}</span>` : ''}
          <div class="sec-taskcard-title${isCustomTask(t) ? ' is-editable' : ''}"${isCustomTask(t) ? ' ' + _editableAttrs(t.id, 'name') : ''}>${esc(t.name)}</div>
      ${(()=>{
        // Task status shares this row (work/closeout only). Same
        // vocabulary + color mapping the sidebar chip uses.
        if(PROJ_MODE !== 'work' && PROJ_MODE !== 'closeout') return '';
        const opts = [
          {key:'not_started', label:'Not started'},
          {key:'in_progress', label:'In progress'},
          {key:'needs_rework', label:'Rework'},
          {key:'complete',    label:'Complete'},
        ];
        let curKey;
        if(t.editRequested)                          curKey = 'needs_rework';
        else if(approved.has(t.id))                  curKey = 'complete';
        else if((t.flags||[]).includes('missing'))   curKey = 'not_started';
        else if(t.status === 'in_review')            curKey = 'needs_rework';
        else if(t.status === 'pending')              curKey = 'not_started';
        else if(STATUS[t.status])                    curKey = t.status;
        else                                         curKey = 'not_started';
        const curCls = STATUS[curKey]?.cls || 's-notstarted';
        /* Both construction stages. Status is a tag and the control beside it
           opens the composer: one post carrying the status, a note and media
           together, rather than three separate errands.

           Closeout keeps the dropdown. Its work is already Completed, so the
           composer would offer a status set that's mostly behind you — a
           different problem worth solving on its own terms. */
        /* Update progress moved to Task activity — it composes a post, and a
           compose action belongs on the feed it posts to. Status itself is
           set from the pill, on the rail or in this header. */
        if(PROJ_MODE === 'work') return '';
        return `<div class="sec-taskhdr-status-inline">
            ${hdrDdHtml('ddStatus-' + t.id, curKey, opts.map(o => ({value:o.key, label:o.label})), 'setTaskStatus(' + t.id + ', __V__)', 'is-status ' + curCls)}
        </div>`;
      })()}
        ${/* No Undo changes, no CHANGE ORDER pill, no "was" markers on the
              fields. A pending change order is stated by the document now —
              one bar at the head of the task — and this header was saying
              the same thing a fourth time in three different shapes. The
              triangle beside the name is all that is left of it here. */ ''}
        <span class="sec-taskcard-amt-line">
          ${deltaChipHtml(taskDelta(t))}
          <span class="sec-taskcard-amt">${esc(isCustomTask(t) ? _fmtDollars(customTaskTotal(t)) : (t.cost || '$0'))}</span>
        </span>
          ${approvedChip}
        </div>
      </div>
    </div>
    ${headerActions}
    ${descSection}
  </div>
`;
}

/* ── Task activity ───────────────────────────────────────────────────
   The timeline a task has actually been through by this stage. There's no
   event log in the data, so it's derived: each stage adds the entries that
   stage implies, which is why the feed grows as you step through the demo.

   Ranked rather than switched, so an entry is written once with the stage it
   first appears at. Steps 3 and 4 are both PROJ_MODE 'review' and only
   STAGE_ID separates them — same split the approve wording uses. */
function _taskActStageRank(){
  if(typeof PROJ_MODE === 'undefined') return 0;
  if(PROJ_MODE === 'draft') return 0;
  if(PROJ_MODE === 'review') return (typeof STAGE_ID !== 'undefined' && STAGE_ID === 'awaiting-pub') ? 2 : 1;
  if(PROJ_MODE === 'work') return 3;
  if(PROJ_MODE === 'closeout') return 4;
  return 5;
}
/* ── Shared by the group and scope feeds ──────────────────────────────
   The task feed was rewritten around status and no longer needs these,
   but the group and scope feeds still render merged task rows the old
   way — the rewrite took the helpers with it and broke both pages. They
   live here until those two are rebuilt to match. */
const ACT_STATUS_CLS = {'not started':'s-notstarted', 'in progress':'s-inprogress', 'rework':'s-rework',
  'completed':'s-complete', 'complete':'s-complete', 'approved':'s-complete',
  'draft':'s-ready', 'empty':'s-empty'};
function actStatusCls(r){
  const txt = String(r.label || '').replace(/<[^>]+>/g, '').trim();
  const m = txt.match(/status\s*(?:\u2192|->)\s*(.+)$/i);
  if(m) return ACT_STATUS_CLS[m[1].trim().toLowerCase()] || '';
  if(/^(task |closeout )?approved$/i.test(txt)) return 's-complete';
  return '';
}
function actRowCls(r){
  return r.kind === 'edit' ? 'is-edit'
    : r.kind === 'handoff' ? 'is-hand'
    : r.kind === 'co' ? 'is-co'
    : actStatusCls(r) ? 'is-status' : 'is-life';
}
function actMarkHtml(r){
  const st = actStatusCls(r);
  if(st) return `<span class="sec-taskact-mark is-sdot"><span class="af-sdot ${st}"></span></span>`;
  if(r.kind === 'co') return `<span class="sec-taskact-mark is-flag">${(typeof _flagIconSvg === 'function') ? _flagIconSvg() : ''}</span>`;
  return '<span class="sec-taskact-mark"></span>';
}
function actSplitRows(rows){
  const plain = h => String(h || '').replace(/<[^>]+>/g, '').trim();
  let last = '';
  return rows.map(r => {
    const txt = plain(r.label);
    if(r.kind === 'handoff'){
      const m = txt.match(/^(.*?) handed off to (.*)$/);
      return {name:'Handed off', detail: m ? m[1] + ' \u2192 ' + m[2] : txt};
    }
    if(r.kind === 'edit') return {name:'Edited', detail: r.field + ' ' + r.from + ' \u2192 ' + r.to};
    const st = txt.match(/^status\s*(?:\u2192|->)\s*(.+)$/i);
    if(st){
      const now = st[1].trim();
      const detail = last ? last + ' \u2192 ' + now : '';
      last = now;
      return {name:'Marked ' + now, detail};
    }
    if(/^tasks? created/i.test(txt)){
      const src = (String(r.label).match(/sec-taskact-src">(.*?)</) || [])[1];
      return {name:'Created', detail: src ? src.replace(/^from /, 'From ') : ''};
    }
    if(/^task approved$/i.test(txt)) return {name:'Approved', detail:'Scope of work'};
    if(/^task reviewed$/i.test(txt)) return {name:'Reviewed', detail:''};
    return {name: txt, detail:''};
  });
}
function actDateHtml(w){
  const m = String(w).match(/^(.*?),\s*(\d{4})$/);
  return m ? esc(m[1]) + ',<br>' + esc(m[2]) : esc(w);
}
function actToggleTurn(btn){
  const w = btn.closest('.sec-turn');
  if(!w) return;
  const open = !w.classList.contains('is-open');
  w.classList.toggle('is-open', open);
  btn.setAttribute('aria-expanded', open);
}

function taskActivityFeed(t){
  if(!t) return [];
  const rank = _taskActStageRank();
  /* Activity is attributed to a person, never a company: status changes
     used to credit the task's contractor and read as "Unassigned" on any
     task that had none. */
  const _agents = (typeof PHOTO_PEOPLE !== 'undefined'
    ? PHOTO_PEOPLE.filter(x => x.role === 'Field Agent').map(x => x.who) : []);
  const agent = _agents.length ? _agents[(t.id || 0) % _agents.length] : 'J. Cho';
  const owner = 'T. Oyelaran';

  /* One shape per row: when it happened, what happened, the values under
     it, and an artifact chip when the event produced a document. No
     handoffs, no "edited", no "reviewed" — the feed follows the task's
     status, which is the thing anyone is actually tracing. */
  const rows = [];
  const at = (minRank, o) => { if(rank >= minRank) rows.push(o); };

  /* Read from the task's work status, not from the row pill. The pill
     answers "where is this in the approval ladder", which at closeout
     still says Draft — so a task that was built, reworked and completed
     showed none of it. */
  const _sv = String(t.status || '').toLowerCase();
  const _isDone = /complete|done/.test(_sv);
  const _isRework = /rework/.test(_sv);
  const _isProg = /progress|started/.test(_sv) || _isDone || _isRework;

  at(0, {date:'Feb 19, 2026', time:'10:07am', who:agent, kind:'life',
         name:'Created', detail: t._v2g ? 'From video' : 'Scan 1'});
  /* Two rows the feed used to leave out. They are not status changes, but
     they are what a task is argued about afterwards: who it was given to,
     and who is paying for it. */
  at(1, {date:'Feb 19, 2026', time:'3:40pm',  who:owner, kind:'status', st:'s-ready',
         name:'Marked in Draft'});
  /* The edits a scope actually collects before anyone approves it. They
     group into one row in the feed — a reader wants to know the scope was
     worked on and then signed off, not to scroll six lines of field names
     to find out. Open the row for the list. */
  at(1, {date:'Feb 19, 2026', time:'5:10pm', who:owner, kind:'edit',
         name:'Contractor added', detail: t.gc || 'Apex Carpentry'});
  at(1, {date:'Feb 19, 2026', time:'5:14pm', who:owner, kind:'edit',
         name:'Quantity set', detail: t.qty || '14 LF'});
  at(2, {date:'Feb 20, 2026', time:'9:15am', who:owner, kind:'edit',
         name:'Modifier added', detail:'Resident responsible'});
  at(2, {date:'Feb 20, 2026', time:'9:22am', who:owner, kind:'edit',
         name:'Product selected', detail: t.product || 'Catalogue item'});
  at(2, {date:'Feb 20, 2026', time:'9:31am', who:owner, kind:'edit',
         name:'Labor rate set', detail:'Per unit'});
  at(2, {date:'Feb 20, 2026', time:'9:48am', who:owner, kind:'edit',
         name:'Description edited', detail:'Scope wording'});
  at(2, {date:'Feb 20, 2026', time:'1:55pm',  who:owner, kind:'status', st:'s-complete',
         name:'Marked Approved'});
  at(2, {date:'Feb 20, 2026', time:'1:56pm', who:owner, kind:'artifact', st:'s-complete',
         name:'Scope of Work v1', amount:_taAmt(t, 1)});
  if(_isProg)
    at(3, {date:'Feb 24, 2026', time:'8:30am', who:agent, kind:'status', st:'s-inprogress',
           name:'Marked In Progress', from:'not_started', to:'in_progress'});
  /* The change order is two events, not one: what happened on site, and
     the document it produced. They were one row carrying both, which put
     the values in the name column and the reason nowhere. */
  at(4, {date:'Feb 25, 2026', time:'10:30am', who:agent, kind:'co',
         name:'Out of stock \u2014 product swap',
         detail:'Moen Align faucet \u2192 Delta Trinsic faucet'});
  at(4, {date:'Feb 25, 2026', time:'11:40am', who:owner, kind:'artifact', st:'s-complete',
         name:'Change Order 1', amount:_taAmt(t, 2)});
  at(4, {date:'Feb 25, 2026', time:'2:10pm',  who:owner, kind:'status', st:'s-complete',
         name:'Marked Approved'});
  at(4, {date:'Feb 25, 2026', time:'2:11pm', who:owner, kind:'artifact', st:'s-complete',
         name:'Scope of Work v2', amount:_taAmt(t, 3)});
  /* Rank 4 is closeout, which is exactly where completion is reviewed —
     gating these at 5 meant the closeout page, the one page built to read
     them, was the page they were missing from. */
  /* One completion per cycle. A task that was completed once was getting
     two identical Marked Complete rows, because the first was emitted for
     "done or reworked" and the second for "done" — they only differ when
     a rework sits between them. */
  if(_isRework){
    at(4, {date:'Mar 2, 2026', time:'11:12am', who:agent, kind:'status', st:'s-complete',
           name:'Marked Complete', from:'in_progress', to:'complete'});
    at(4, {date:'Mar 4, 2026', time:'4:40pm', who:'J. Rivera', kind:'status', st:'s-rework',
           name:'Marked Needs Rework', from:'complete', to:'needs_rework', detail:'Debris left in garage', tone:'rework'});
    if(_isDone)
      at(4, {date:'Mar 6, 2026', time:'9:05am', who:agent, kind:'status', st:'s-complete',
             name:'Marked Complete', from:'needs_rework', to:'complete'});
  } else if(_isDone){
    at(4, {date:'Mar 6, 2026', time:'9:05am', who:agent, kind:'status', st:'s-complete',
           name:'Marked Complete', from:'in_progress', to:'complete'});
  }
  return rows;
}

/* What an artifact was worth when it was issued. Read off the task's own
   cost rather than made up, so the feed and the row above it agree: the
   first scope is the task, the change order is the revision, the second
   scope is the two together. Cents because these are issued documents. */
function _taAmt(t, which){
  const base = (typeof _parseDollars === 'function') ? _parseDollars(t.cost)
    : (parseFloat(String(t.cost || '0').replace(/[^0-9.]/g, '')) || 0);
  const co = Math.round(base * 0.118 * 100) / 100;
  const v = which === 1 ? base : which === 2 ? co : base + co;
  return '$' + v.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
}

/* Open or shut one run of edits. The children sit in the list already, so
   nothing re-renders and the scroll position holds. */
function taToggleEdits(id, row){
  const rows = (row.closest('.ta-list') || document)
    .querySelectorAll(`[data-taesub="${id}"]`);
  if(!rows.length) return;
  const open = rows[0].hasAttribute('hidden');
  rows.forEach(x => { if(open) x.removeAttribute('hidden'); else x.setAttribute('hidden', ''); });
  row.classList.toggle('is-open', open);
  row.setAttribute('aria-expanded', open);
}

function _shopTaskActivityHtml(t){
  if(!t) return '';
  /* Grouped by month, newest first. A twelve-row list of bare dates makes
     you read every one to find March; a month rule lets you jump. */
  /* Sorted by the clock, newest first — not by the order the rows happen
     to be declared in. Two events on one day were coming out in whichever
     order the builder emitted them, so 5:10pm sat above 3:40pm. */
  const _ts = r => {
    const d = new Date(r.date);
    const m = /^(\d+):(\d+)\s*(am|pm)$/i.exec(String(r.time || '').trim());
    if(m){
      let h = parseInt(m[1], 10) % 12;
      if(/pm/i.test(m[3])) h += 12;
      d.setHours(h, parseInt(m[2], 10), 0, 0);
    }
    return d.getTime();
  };
  const all = taskActivityFeed(t).slice().sort((a, b) => _ts(b) - _ts(a));
  if(!all.length) return `<div class="pgd-hdr-box sec-taskact">
      <div class="pgd-sec-hd"><div class="pgd-details-title">Task activity</div>
        <div class="pgd-sec-hd-r">${PROJ_MODE === 'work'
          ? `<button class="tup-open" onclick="event.stopPropagation();openTaskUpdate(${t.id})">Update progress</button>`
          : ''}</div></div>
      <div class="pgd-photos-empty">No activity yet</div>
    </div>`;

  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const ORD = n => { const v = n % 100;
    if(v >= 11 && v <= 13) return 'th';
    return ({1:'st',2:'nd',3:'rd'})[n % 10] || 'th'; };

  const CARET = '<svg class="ta-car" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5L6 7.5l3-3"/></svg>';
  /* A transition read as two grey words with an arrow between them, which
     is the same weight as every other line of detail in the feed. The pills
     are the vocabulary the rest of the app already uses for status, so the
     state a task moved between is recognised rather than read. */
  const pill = k => {
    const meta = (typeof STATUS !== 'undefined' && STATUS[k]) ? STATUS[k] : null;
    return `<span class="task-status ta-pill ${meta ? meta.cls : ''}">${esc(meta ? meta.label : k)}</span>`;
  };
  const trans = r => r.from && r.to
    ? `<div class="ta-trans">${pill(r.from)}<span class="ta-arrow">\u2192</span>${pill(r.to)}</div>`
    : '';
  const mark = r => r.kind === 'co'
    ? `<span class="ta-mark is-flag">${(typeof _flagIconSvg === 'function') ? _flagIconSvg() : ''}</span>`
    : r.st
      ? `<span class="ta-mark is-sdot"><span class="af-sdot ${r.st}"></span></span>`
      : r.kind === 'edit'
        ? '<span class="ta-mark is-edit"></span>'
        : '<span class="ta-mark is-life"></span>';

  /* One cell per column, in the order the header names them. An event with
     nothing to put in a column says so with a dash rather than leaving the
     cell empty, which in a ruled table reads as a bug. */
  const DASH = '<span class="ta-none">\u2014</span>';
  const when = (r, dateOnly) => { const d = new Date(r.date), day = d.getDate();
    return `<div class="ta-when"><span class="ta-day"><em>${MON[d.getMonth()].toUpperCase()}</em> ${day}<sup>${ORD(day)}</sup></span>${
      dateOnly ? '' : `<span class="ta-time">${esc(r.time || '')}</span>`}</div>`; };

  /* An artifact is what the task produced and what it was worth, so it gets
     a row of its own rather than a chip in a column beside whichever status
     change happened to land at the same minute. Filled, named and priced —
     it reads as a milestone in the run, which is what it is. */
  /* No time, and no connector through its mark. A document is not a moment
     in the run of work — it is what the run produced — so it sits across the
     timeline rather than on it, and reads shallower than the events it
     punctuates. */
  const artRow = (r, i) => `<li class="ta-row is-artifact${i === 0 ? ' is-latest' : ''}">
      ${when(r, true)}
      <div class="ta-markc">${mark(r)}</div>
      <div class="ta-who">${esc(r.who || '')}</div>
      ${/* No label. The mark in the gutter and the document's own name
            already say what this row is, and the word sat in front of a
            title that reads as a title. */ ''}
      <div class="ta-main"><a class="ta-doc" href="#" onclick="event.preventDefault()">${esc(r.name)}</a></div>
      <div class="ta-amt">${esc(r.amount || '')}</div>
    </li>`;

  const evRow = (r, i, cls, attrs) => `<li class="ta-row${r.tone ? ' is-' + r.tone : ''}${cls || ''}${i === 0 ? ' is-latest' : ''}"${attrs || ''}>
      ${when(r)}
      <div class="ta-markc">${mark(r)}</div>
      <div class="ta-who">${esc(r.who || '')}</div>
      <div class="ta-main"><div class="ta-name">${esc(r.name || '')}</div>${trans(r)}${
        r.detail ? `<div class="ta-detail">${esc(r.detail)}</div>` : ''}</div>
      <div class="ta-amt"></div>
    </li>`;

  /* A run of edits is one event to a reader: the task was worked on. Six
     rows of field names between a draft and its approval buries the two
     things they came to read. The run collapses to its count and opens on
     click — same information, in the order it is wanted. */
  let gid = 0;
  const editGroup = (run, i) => {
    const id = `tae-${t.id}-${gid++}`;
    const head = run[0];
    return `<li class="ta-row is-group${i === 0 ? ' is-latest' : ''}" data-tae="${id}"
        onclick="taToggleEdits('${id}', this)" role="button" tabindex="0"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}">
      ${when(head)}
      <div class="ta-markc">${mark(head)}</div>
      <div class="ta-who">${esc(head.who || '')}</div>
      <div class="ta-main"><div class="ta-name">${run.length} edit${run.length === 1 ? '' : 's'}<span
        class="ta-view">View ${CARET}</span></div></div>
      <div class="ta-amt"></div>
    </li>` + run.map(r => evRow(r, -1, ' is-sub', ` data-taesub="${id}" hidden`)).join('');
  };

  /* The band exists to separate years. With one year there is nothing to
     separate, so it is a rule drawn for its own sake — and the rows carry
     their own month, so nothing is lost by dropping it. */
  let out = '<ol class="ta-list">', n = 0;
  for(let i = 0; i < all.length; i++){
    const r = all[i];
    if(r.kind === 'edit'){
      /* Consecutive only — an edit with a status change between it and the
         next one is a separate episode of work, not the same run. */
      let j = i;
      while(j + 1 < all.length && all[j + 1].kind === 'edit') j++;
      out += editGroup(all.slice(i, j + 1), n++);
      i = j;
      continue;
    }
    out += (r.kind === 'artifact') ? artRow(r, n++) : evRow(r, n++);
  }
  out += '</ol>';

  /* The strip names the columns once, at the top, so a row can be read
     across without a legend in every cell. Blank over the date and the
     mark: the date needs no label and the mark is the timeline. */
  const head = `<div class="ta-head"><span></span><span></span><span>Who</span><span>What</span><span></span></div>`;
  return `<div class="pgd-hdr-box sec-taskact is-table">
    ${/* No control here. The count was being pushed off the right edge by
          the button beside it and landing in the middle of the header,
          where it read as neither a title nor a figure. The count holds
          the right edge now, which is where every other count on this
          page sits. */ ''}
    <div class="pgd-sec-hd"><div class="pgd-details-title">Task activity</div>
      <span class="ta-count">${all.length} event${all.length === 1 ? '' : 's'}</span></div>
    ${head}
    ${out}
  </div>`;
}

// Photo strip for a task's detail card — same visual language as the
// group-page strip (pgd-photos / pgd-photo / pgd-photo-fig): 170px tiles,
// no outline, "Group" corner chip on scope photos, date + milestone walk
// label below. Sits at the top of the card, title row carries "Add photos".
function _shopPhotoSectionHtml(t){
  if(!t) return '';
  const taskPhotos = (PHOTOS || []).filter(p => p.kind === 'task' && p.task === t.code);
  const roomGroupPhotos = (PHOTOS || []).filter(p => p.kind === 'group' && p.room === t.room);
  /* One list, newest first. These used to be concatenated — every task shot,
     then every room shot — which meant the reel restarted its chronology
     halfway along and a still that landed a minute ago could sit behind a
     photo from January. Each tile names its own context, so the split was
     carrying no information the tiles didn't already. */
  const _newest = l => (typeof _pmSortNewest === 'function') ? _pmSortNewest(l) : l;
  /* The task's own shots, and nothing else. Mixing the room's group photos in
     here made a module titled Task Media show six pictures of the kitchen on
     a task that had none of its own. Group shots belong at group level; they
     are still one click away under Gallery. */
  const stripPhotos = _newest([...taskPhotos]);
  // Same tile as the group and scope strips (_pgdPhotoFigHtml) — the
  // label names the photo's own context: the room for a group shot,
  // the task for a task shot.
  /* Empty means the task has none of its own, not that the room has none.
     Appliances and Backsplash both had zero task shots and still showed a
     full reel — six photos of the kitchen — so a module titled Task Media
     looked populated while the task had nothing, and the empty state could
     never appear. The room's photos are still one click away under View
     all, and at group level where they belong. */
  const isEmpty = !taskPhotos.length;
  /* No hideTag. It used to pass the task's own name, which suppressed the
     chip on every task photo here — so a reel that mixes this task's shots
     with the room's showed a tag on some tiles and nothing on others, and
     the untagged ones read as uncategorised rather than as "this task".
     Now the reel is one sorted run, the tag is the only thing saying which
     tile belongs to what, so every tile carries one. */
  /* The drop tile is the empty state only. Appended to a populated reel it
     sat past the last photo — off-screen on anything with more than four or
     five — so it cost a row of scrolling to reach an affordance the header's
     own control already covers. */
  /* Pending tiles lead the strip: newest-first is the reel's rule, and a
     file still uploading is the newest thing in it. */
  /* Wrapped so the drop overlay has something to position against. It can't
     live inside .pgd-photos — that scrolls horizontally, and the panel would
     slide off with the tiles the moment the reel was scrolled. */
  /* The group's clip, opening at the second this task was mentioned. A task
     has no footage of its own — it has a moment inside its group's — so this
     is the same video the group shows, entered at the point that produced
     this row. It leads the reel because it is what the stills came from. */
  const _tVid = (typeof V2G_LIVE !== 'undefined' && V2G_LIVE && t._v2g && typeof v2gFor === 'function')
    ? (() => { const g = v2gFor(t.room);
               return (g && g.vidId && typeof VIDEOS !== 'undefined')
                 ? VIDEOS.find(v => v.id === g.vidId) : null; })()
    : null;
  const _tVidTile = _tVid ? _pgdTaskVideoFigHtml(_tVid, t) : '';
  const photoStrip = `<div class="pgd-reel">
    <div class="pgd-photos" data-tdrop="${t.id}">${
      (isEmpty && !_upFor(t.id).length && !_tVidTile) ? tdropTileHtml(t.id)
              /* The way in leads the reel — it is the one thing in the row
                 that is always there, so it holds the same spot whether the
                 reel is empty or full instead of sliding along behind the
                 photos as they accumulate. */
              : tdropTileLeadHtml(t.id) + _upStripHtml(t.id) + _tVidTile
                + stripPhotos.map((p,i) => _pgdPhotoFigHtml(p, i, p.kind === 'group' ? (t.room || 'Property') : t.name)).join('')
    }</div>${(isEmpty && !_upFor(t.id).length) ? '' : _reelDropHintHtml(t.name)}</div>`;
  return `<div class="pgd-details-sec pgd-mediasec is-sticky"" style="--reel-pin-h:${REEL_H}px">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Task Media${mediaCountsHtml(isEmpty ? 0 : stripPhotos.length, _v2gVidCount(t.room, (typeof videosForTask === 'function' ? videosForTask(t).length : 0)))}</div>
      <div class="pgd-sec-hd-r">${reelWalkBarHtml()}<button class="sec-mod-add" onclick="event.stopPropagation();openPhotoManager('task',${t.id})" title="Open the media manager for this task">Gallery</button></div>
    </div>
    <div class="pgd-media-row">
      <div class="pgd-media-side">
        <div class="pgd-media-ttl">${esc(t.name || 'Task')}</div>
        <div class="pgd-media-meta"><span class="amt">${esc(t.cost || '$0')}</span></div>
        <div class="pgd-media-act"><button class="sec-mod-add" onclick="event.stopPropagation();openPhotoManager('task',${t.id})" title="Open the media manager for this task">Gallery</button>${reelWalkBarHtml()}</div>
      </div>
      <div class="pgd-media-reel">${photoStrip}</div>
    </div>
    ${_reelGripHtml()}
  </div>`;
}

/* Browse from the task's empty media state. Routes into the media manager
   on this task rather than opening a second picker, so a file added here
   lands the same way one added there does. */
/* The drop target as a tile, sized by the same 170px 4:3 track the photos
   use, so it sits in the reel as the next slot rather than as a banner
   above or below it. Empty, it's the only thing in the row; populated, it
   closes the row — either way it's the same object in the same place. */
/* Full-width bar, not a tile. As a 170px thumbnail it read as "one photo
   goes here", when the whole reel is the target — and it sat in a row of
   real thumbnails looking like a peer of them. A bar spans what it accepts,
   and matches the shape of the drop overlay a populated reel shows. */
/* Tile form, leading a reel that already holds photos. Same control and
   same words as the empty state, sized as a slot in the strip rather than a
   full-width bar — so the way to add a photo sits where the photos are, not
   only where they aren't. It sits first and narrow: last, it moved further
   out of reach with every photo added, and at a photo's width it read as
   one of them. */
function tdropTileLeadHtml(id){
  /* data-tdrop, not an id — the drop handler reads the target from either,
     but "tdrop-end-<id>" would have been parsed as the id itself and the
     drop would have gone nowhere. */
  return `<div class="pgd-photos-drop pgd-drop-tile" data-tdrop="${id}" tabindex="0" role="button"
      title="Drag photos and video here, or click to browse"
      onclick="tdropOrVideo('${id}')"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();tdropOrVideo('${id}');}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M12 4l-5 5M12 4l5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
      <span class="pgd-drop-t">Drag here<span class="pgd-drop-s">or <b>browse</b></span></span>
    </div>`;
}

/* Video and photos share one dropzone, so the zone asks which it is being
   handed. In the prototype there are no real files to inspect, so the
   chooser stands in for the drop itself — pick a path and it plays out. */
function tdropOrVideo(id){
  /* Remembers where it was dropped so the chooser can scope itself after
     the files land. */
  V2G_INTENT_TARGET = id;
  if(typeof openVideoUpload === 'function') openVideoUpload();
  else if(typeof tdropBrowse === 'function') tdropBrowse(id);
}

function tdropTileHtml(id, label){
  return `<div class="pgd-photos-drop pgd-drop-bar" id="tdrop-${id}" tabindex="0" role="button"
      title="Drag photos and video here, or click to browse"
      onclick="tdropOrVideo('${id}')"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();tdropOrVideo('${id}');}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M12 4l-5 5M12 4l5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
      <span class="pgd-drop-t">Drag here<span class="pgd-drop-s">or <b>browse</b></span></span>
    </div>`;
}


/* Ids arrive as a task id or as 'g:<groupKey>' — one tile serves both reels,
   so it carries which one it belongs to rather than needing two functions. */
function _tdropTarget(id){
  const raw = String(id);
  if(raw.indexOf('g:') === 0) return {kind:'group', key: raw.slice(2)};
  /* Scope-level drops. Without this 'scope' fell through to parseInt and
     became NaN, so the tile rendered and lit up on dragover but the file
     landed nowhere — the silent kind of broken. */
  if(raw === 'scope') return {kind:'scope'};
  return {kind:'task', id: parseInt(raw, 10)};
}
/* Straight to the file picker, not the manager. Renaming the other button to
   "manage" was honest about what it opens, but it left a populated reel with
   no visible way to add — only the drag gesture, which one of the platforms
   this runs on can't perform at all. A tablet needs a tap that reaches the
   same place.

   Files land in this reel and upload exactly as a drop does, so the two
   routes produce the same thing rather than two shapes of the same feature. */
/* Adding to a media section: footage or photos, from the header of the
   section they land in. */
/* One door: the upload dialog takes both, so choosing a kind first was a
   step that decided nothing. */
function v2gAddNewHtml(){
  return `<button class="sec-mod-add" onclick="event.stopPropagation();openVideoUpload('add')">Add</button>`;
}

function reelAdd(id){
  const inp = document.getElementById('reelPicker') || (() => {
    const el = document.createElement('input');
    el.type = 'file'; el.accept = 'image/*'; el.multiple = true;
    el.id = 'reelPicker'; el.style.display = 'none';
    document.body.appendChild(el);
    return el;
  })();
  inp.value = '';
  inp.onchange = () => {
    const fs = Array.prototype.slice.call(inp.files || []);
    inp.value = '';
    if(!fs.length) return;
    // Hand it the same shape the drop handler reads its target from.
    tdropAcceptFiles({dataset:{tdrop:String(id)}}, fs);
  };
  inp.click();
}

function tdropBrowse(id){
  /* The tile says browse, so it opens the file picker. It used to open the
     media manager, which is where you go to sort what is already there. */
  if(typeof reelAdd === 'function'){ reelAdd(id); return; }
  const t = _tdropTarget(id);
  if(typeof openPhotoManager !== 'function') return;
  if(t.kind === 'scope') openPhotoManager('scope');
  else if(t.kind === 'group') openPhotoManager('group', t.key);
  else openPhotoManager('task', t.id);
}

/* Drag and drop can't advertise itself, so it answers the moment someone
   tries: the strip lights on dragover and takes the drop. Delegated on the
   document because the strip is re-rendered on every paint — binding per
   element would leak listeners and miss the ones drawn after.

   Two shapes of target, one behaviour. An empty reel shows a drop tile and
   the tile is the target; a populated reel has no tile, and used to have no
   target either — so the gesture worked on a task with no photos and failed
   on the one beside it with three, which reads as a bug rather than a rule.
   The whole strip takes the drop now, and the tile is just what an empty one
   looks like. */
/* Populated reels only. An empty one already shows the drop tile, which says
   the same thing in the same place — running both meant a file hovering over
   an empty task got two invitations stacked on each other.

   What the reel says while a file is over it. The dashed outline alone told
   you something would happen but not what or where — and on a reel that
   already holds nine photos, an outline is easy to miss against nine other
   rectangles. Naming the target matters here more than in most apps: task
   and group file to different places, so "somewhere in this panel" isn't a
   useful answer. */
function _reelDropHintHtml(name){
  return `<div class="pgd-drop-hint" aria-hidden="true">
    <svg viewBox="0 0 24 24"><path d="M12 16V4M7.5 8.5L12 4l4.5 4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 15v4.5h16V15" stroke-linecap="round"/></svg>
    <span>Drop to add to <b>${esc(name)}</b></span>
  </div>`;
}

function _tdropId(el){
  if(!el) return null;
  if(el.dataset && el.dataset.tdrop) return el.dataset.tdrop;
  return String(el.id || '').replace('tdrop-', '') || null;
}

/* ── Photo upload ────────────────────────────────────────────────────
   Dropped files used to land instantly — three photos appearing the frame
   after you let go, which reads as fake and doesn't match what a real upload
   does on a site connection.

   They now arrive as pending tiles in the reel, in position, and resolve one
   by one. No confirmation dialog: you dragged onto a named reel, so the
   target isn't in doubt, and asking whether you meant it turns one gesture
   into three. The toast carries Undo instead, which covers the wrong-reel
   mistake a confirm would have caught and the ones it wouldn't.

   Files that fail validation fail in place, on their own tile, with the
   reason — rather than in a dialog that has to be dismissed before you can
   see which file it was talking about.
   ─────────────────────────────────────────────────────────────────── */
const PHOTO_MAX_BYTES = 25 * 1024 * 1024;   // 25 MB per image
const PHOTO_TYPES = ['image/jpeg','image/png','image/heic','image/webp','image/gif'];
const PHOTO_EXTS  = ['jpg','jpeg','png','heic','webp','gif'];
const PHOTO_UPLOAD_MS = 8000;               // whole batch, staggered across the tiles

let PENDING_UPLOADS = [];   // {id, key, name, pct, state, why}
let __upSeq = 0;
let __upTimers = [];
let __lastUpload = null;    // for Undo

function _photoFileError(f){
  const ext = String(f.name || '').split('.').pop().toLowerCase();
  const okType = (f.type && PHOTO_TYPES.indexOf(f.type) !== -1) || PHOTO_EXTS.indexOf(ext) !== -1;
  if(!okType) return 'Not an image';
  if(f.size > PHOTO_MAX_BYTES) return 'Over 25 MB';
  return null;
}

function _upFor(key){ return PENDING_UPLOADS.filter(u => u.key === String(key)); }

/* Pending tiles render at the reel's own tile size so the strip doesn't
   change shape when they resolve into real photos. */
function _upTileHtml(u){
  if(u.state === 'error'){
    return `<figure class="pgd-photo-fig pgd-up-fig is-error" data-up="${u.id}" title="${esc(u.name)} — ${esc(u.why)}">
      <div class="pgd-photo pgd-up-tile"><span class="pgd-up-why">${esc(u.why)}</span></div>
      <figcaption class="pgd-photo-cap"><span class="pgd-photo-date">${esc(u.name)}</span></figcaption>
    </figure>`;
  }
  return `<figure class="pgd-photo-fig pgd-up-fig" data-up="${u.id}" title="${esc(u.name)}">
    <div class="pgd-photo pgd-up-tile">
      <span class="pgd-up-bar"><span class="pgd-up-fill" style="width:${u.pct}%"></span></span>
    </div>
    <figcaption class="pgd-photo-cap"><span class="pgd-photo-date">Uploading…</span></figcaption>
  </figure>`;
}

function _upStripHtml(key){
  return _upFor(key).map(_upTileHtml).join('');
}

function tdropAcceptFiles(el, files){
  const list = Array.prototype.slice.call(files || []);
  if(!list.length) return;
  const raw = _tdropId(el);
  if(raw === null) return;
  const key = String(raw);

  /* Video dropped on a reel is not a photo upload — it is footage, and the
     question is what Kai should do with it. The photo path rejected these
     silently as an unsupported type, so dropping a walkthrough onto a group
     appeared to do nothing at all. */
  const vids = list.filter(f =>
    /^video\//.test(f.type || '') || /\.(mp4|mov|webm|m4v)$/i.test(f.name || ''));
  if(vids.length){
    V2G_INTENT_TARGET = key;
    if(typeof v2gAskIntent === 'function') v2gAskIntent(key);
    /* Anything else in the same drop still goes through as photos. */
    const rest = list.filter(f => vids.indexOf(f) === -1);
    if(!rest.length) return;
    files = rest;
    return tdropAcceptFiles(el, rest);
  }
  const good = [], bad = [];
  list.forEach(f => { const why = _photoFileError(f); (why ? bad : good).push({f, why}); });

  /* A rejected file sits long enough to read, then clears itself. Left
     permanently it would be a piece of the reel you can't remove; dismissed
     immediately you'd never see which file failed or why. */
  bad.forEach(b => {
    const u = {id: ++__upSeq, key, name: b.f.name, pct: 0, state:'error', why: b.why};
    PENDING_UPLOADS.push(u);
    __upTimers.push(setTimeout(() => {
      PENDING_UPLOADS = PENDING_UPLOADS.filter(x => x.id !== u.id);
      if(typeof renderAll === 'function') renderAll();
    }, 6000));
  });
  const rows = good.map(g => {
    const u = {id: ++__upSeq, key, name: g.f.name, pct: 0, state:'up'};
    PENDING_UPLOADS.push(u);
    return u;
  });
  if(typeof renderAll === 'function') renderAll();
  if(!rows.length){
    if(typeof toast === 'function') toast(bad.length === 1 ? bad[0].why : bad.length + ' files rejected');
    return;
  }

  /* Staggered rather than simultaneous: a row of bars all filling in lockstep
     looks like one animation, where finishing one at a time reads as files
     going up a connection. */
  const per = PHOTO_UPLOAD_MS / rows.length;
  rows.forEach((u, i) => {
    const start = i * (per * 0.45);
    const dur = PHOTO_UPLOAD_MS - start;
    const steps = 22;
    for(let k = 1; k <= steps; k++){
      __upTimers.push(setTimeout(() => {
        u.pct = Math.round((k / steps) * 100);
        _upRepaint();
      }, start + (dur / steps) * k));
    }
    __upTimers.push(setTimeout(() => _upFinish(u, key), start + dur + 40));
  });
}

/* Repaint the strips only. A full renderAll on every tick would rebuild the
   whole panel twenty times a second and fight any scroll position. */
function _upRepaint(){
  document.querySelectorAll('.pgd-photos[data-tdrop], .pgd-photos-drop').forEach(el => {
    const key = _tdropId(el);
    if(key === null) return;
    el.querySelectorAll('.pgd-up-fig').forEach(fig => {
      const id = +fig.dataset.up;
      const u = PENDING_UPLOADS.find(x => x.id === id);
      const fill = fig.querySelector('.pgd-up-fill');
      if(u && fill) fill.style.width = u.pct + '%';
    });
  });
}

function _upFinish(u, key){
  const tgt = _tdropTarget(key);
  /* A scope drop has no room to file under, so it lands unsorted — the same
     bucket the scope reel already shows alongside every room's photos. */
  const t = tgt.kind === 'task'
    ? TASKS.find(x => x.id === tgt.id)
    : tgt.kind === 'scope'
      ? {room: null, __scope:true}
      : {room: (groupTasks(TASKS).find(g => g.key === tgt.key) || {}).name, __group:true};
  PENDING_UPLOADS = PENDING_UPLOADS.filter(x => x.id !== u.id);
  if(t && (t.room || t.__scope)){
    let nextPid = (typeof PHOTOS !== 'undefined') ? PHOTOS.reduce((a,p) => Math.max(a, p.id||0), 0) : 0;
    const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
    const walk = (typeof _vidWalkForStage === 'function') ? _vidWalkForStage() : 'initial';
    const pid = ++nextPid;
    PHOTOS.push({id: pid, seed: 700 + pid, room: t.room || null,
                 /* 'scope', not 'unsorted'. Unsorted means nobody has said
                    where a photo goes; dropping on the scope reel says
                    exactly where it goes — the property as a whole. */
                 kind: t.__scope ? 'scope' : (t.__group ? 'group' : 'task'),
                 task: (t.__group || t.__scope) ? null : t.code,
                 walk, source:'uploaded', by: who, addedAt: Date.now()});
    if(!t.__group && !t.__scope) t.photos = (t.photos || 0) + 1;
    __lastUpload = __lastUpload && __lastUpload.key === key
      ? {key, ids: __lastUpload.ids.concat(pid), name: __lastUpload.name}
      : {key, ids:[pid], name: t.__scope ? 'Scope' : (t.__group ? t.room : t.name)};
  }
  if(typeof renderAll === 'function') renderAll();
  // Only announce once the batch is done, or three files means three toasts.
  if(!_upFor(key).filter(x => x.state === 'up').length && __lastUpload){
    const n = __lastUpload.ids.length;
    if(typeof toast === 'function'){
      toast(`${n} photo${n === 1 ? '' : 's'} added to ${__lastUpload.name}`, {
        label:'Undo', onClick:'undoUpload()',
      });
    }
  }
}

/* The wrong-reel escape hatch. Removes exactly what the last batch added,
   by id, so it can't take a photo that was already there. */
function undoUpload(){
  if(!__lastUpload) return;
  const ids = new Set(__lastUpload.ids);
  const tgt = _tdropTarget(__lastUpload.key);
  if(tgt.kind === 'task'){
    const t = TASKS.find(x => x.id === tgt.id);
    if(t) t.photos = Math.max(0, (t.photos || 0) - ids.size);
  }
  for(let i = PHOTOS.length - 1; i >= 0; i--) if(ids.has(PHOTOS[i].id)) PHOTOS.splice(i, 1);
  const n = ids.size;
  __lastUpload = null;
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(`${n} photo${n === 1 ? '' : 's'} removed`);
}

function _tdropApplyLegacy(el, files){
  const n = (files || []).length;
  if(!n) return;
  const raw = _tdropId(el);
  if(raw === null) return;
  const tgt = _tdropTarget(raw);
    /* A group reel's drop files to the group, a task reel's to the task —
       the tile knows which reel it closed. */
    const t = tgt.kind === 'task'
      ? TASKS.find(x => x.id === tgt.id)
      : {room: (groupTasks(TASKS).find(g => g.key === tgt.key) || {}).name, __group:true};
  if(!t || !t.room) return;
  let nextPid = (typeof PHOTOS !== 'undefined') ? PHOTOS.reduce((a,p) => Math.max(a, p.id||0), 0) : 0;
  const who = (typeof _pmMe === 'function') ? _pmMe() : 'Field agent';
  const walk = (typeof _vidWalkForStage === 'function') ? _vidWalkForStage() : 'initial';
  for(let i = 0; i < n; i++){
    PHOTOS.push({id: ++nextPid, seed: 700 + nextPid, room: t.room,
                 kind: t.__group ? 'group' : 'task', task: t.__group ? null : t.code,
                 walk, source:'uploaded', by: who, addedAt: Date.now() + i});
  }
  if(!t.__group) t.photos = (t.photos || 0) + n;
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(n + (n === 1 ? ' photo added to ' : ' photos added to ') + (t.__group ? t.room : t.name));
}

(function(){
  if(typeof document === 'undefined') return;
  /* The tile when there is one, the strip otherwise. Checked in that order so
     an empty reel still lights its tile rather than the strip around it. */
  const zone = e => e.target && e.target.closest
    && (e.target.closest('.pgd-photos-drop') || e.target.closest('.pgd-photos[data-tdrop]'));
  /* Only file drags. Without this the strip would light up for a photo being
     dragged out of it, which is the next feature and a different gesture. */
  const isFiles = e => {
    const dt = e.dataTransfer;
    if(!dt) return false;
    const types = dt.types ? Array.from(dt.types) : [];
    return types.indexOf('Files') !== -1;
  };
  /* Marked on the wrapper as well as the strip: the tiles dim from one and
     the panel shows from the other, and they have to move together. */
  const lit = (el, on) => {
    el.classList.toggle('is-drag', on);
    const wrap = el.closest && el.closest('.pgd-reel');
    if(wrap) wrap.classList.toggle('is-drag', on);
  };
  document.addEventListener('dragover', e => {
    const el = zone(e);
    if(!el || !isFiles(e)) return;
    e.preventDefault();
    lit(el, true);
  });
  /* dragleave fires every time the cursor crosses from the strip onto a tile
     inside it, so moving across a reel full of photos toggled the lit state
     dozens of times a second — which is what the flashing was. Only clear
     when the pointer has actually left the zone, not when it has entered a
     child of it. */
  document.addEventListener('dragleave', e => {
    const el = zone(e);
    if(!el) return;
    const to = e.relatedTarget;
    if(to && el.contains(to)) return;
    lit(el, false);
  });
  /* A drag that ends anywhere clears every reel. Without this, dropping
     outside a target — or hitting Escape — left the last-hovered reel lit
     with nothing coming. */
  ['drop','dragend'].forEach(ev => document.addEventListener(ev, () => {
    document.querySelectorAll('.is-drag').forEach(x => x.classList.remove('is-drag'));
  }, true));
  document.addEventListener('drop', e => {
    const el = zone(e);
    if(!el || !isFiles(e)) return;
    e.preventDefault();
    lit(el, false);
    tdropAcceptFiles(el, e.dataTransfer && e.dataTransfer.files);
  });
})();

/* ── Task notes module ───────────────────────────────────────────────
   Preview, not a surface: the newest note only. Full history and the
   composer live in the drawer, one highlight link away — the drawer
   already pins a composer to the bottom of its notes tab, so "view" and
   "add" are the same destination.

   Reads the drawer's own data (seeded taskNotes + user-added USER_NOTES)
   rather than the activity feed this module used to pull from. The feed
   was never the place notes were written to, so anything added in the
   drawer never showed up here.

   Sort: USER_NOTES is unshifted on save so it's already newest-first, but
   the seeded pool is chronological ascending and gets sliced from the
   front — hence the reverse, or "most recent" would surface the oldest. */
function _shopEditNotesHtml(t){
  if(!t) return '';
  /* A task Kai wrote carries its own note. The seeded pool would put a
     template note on top of it. */
  const _v2gTask = (typeof V2G_LIVE !== 'undefined') && V2G_LIVE && t._v2g;
  const seeded = (!_v2gTask && typeof taskNotes === 'function') ? (taskNotes(t) || []) : [];
  const mine = (typeof USER_NOTES !== 'undefined' && USER_NOTES[t.id]) ? USER_NOTES[t.id] : [];
  const all = [...mine, ...seeded.slice().reverse()];
  const n = all.length;
  const latest = all[0];
  // Link picks up the section title's mono/caps treatment on top of pgd-up's
  // accent highlight, so the two ends of the header row read as a pair.
  // With nothing on file, "view all" promises a drawer that's empty — the
  // only thing to do here is write the first note.
  /* Same module as group and scope, so the pinned line, the stepper and
     the empty state behave identically wherever notes are read. */
  return notesModuleHtml({
    level: 'task',
    pool: all,
    openAction: `openDrawer(${t.id},'notes')`,
    emptyText: 'No notes on this task yet.',
  });
}

// Debounced re-render of the task-detail card — pipes through renderShop
// so the "Was $X" chips + is-changed accents update as the user types.
// rAF-throttled so fast keystrokes don't thrash.
let __secTaskcardRAF = 0;
function requestSecTaskcardRerender(){
  if(__secTaskcardRAF) return;
  __secTaskcardRAF = requestAnimationFrame(() => {
    __secTaskcardRAF = 0;
    // Preserve which field was focused so re-render doesn't yank the caret.
    const active = document.activeElement;
    const isCardField = active && active.closest && active.closest('.sec-taskcard');
    const fieldSel = isCardField ? (active.tagName + (active.className ? '.' + String(active.className).split(/\s+/).filter(c => c.startsWith('sec-taskcard-')).join('.') : '')) : null;
    const selStart = isCardField && 'selectionStart' in active ? active.selectionStart : null;
    const selEnd   = isCardField && 'selectionEnd' in active ? active.selectionEnd : null;
    if(typeof renderShop === 'function') renderShop();
    if(fieldSel){
      const next = document.querySelector('.sec-taskcard ' + fieldSel);
      if(next){
        try{ next.focus(); }catch(_){}
        if(selStart != null && 'setSelectionRange' in next){
          try{ next.setSelectionRange(selStart, selEnd); }catch(_){}
        }
      }
    }
  });
}

/* ── SHOP-EDIT VARIANT: editable task-detail card ─────────────────────
   Sits above the Shop's photo strip and product tiers. All the fields
   that used to be editable in the sidebar's expanded task detail — desc,
   product (Browse), contractor, product cost, quantity, labor rate,
   modifiers — live here now. The sidebar is read-only in this variant;
   this card is the single editing surface. */
function _shopEditCardHtml(t){
  if(!t) return '';
  const productMuted = /not selected|pending/i.test(t.product||'');
  const qtyParts = parseQty(t.qty);
  // Track-changes: only fires when a snapshot exists — populated at load
  // time when PROJ_MODE === 'closeout' (see the snapshot block above the
  // taskStatus function). Renders a "Was $X" chip next to every field
  // whose current value differs from its snapshot.
  const isTracking = !!__TASK_ORIGINALS[t.id];
  const wDesc  = isTracking ? wasIndicator(t.id,'desc',   t.desc)    : '';
  const wProd  = isTracking ? wasIndicator(t.id,'product',t.product) : '';
  const wGc    = isTracking ? wasIndicator(t.id,'gc',     t.gc)      : '';
  const wCost  = isTracking ? wasIndicator(t.id,'pcost',  t.pcost)   : '';
  const wQty   = isTracking ? wasIndicator(t.id,'qty',    t.qty)     : '';
  const wRate  = isTracking ? wasIndicator(t.id,'rate',   t.rate)    : '';
  const ch = (field, cur) => isTracking && hasChanged(t.id, field, cur) ? ' is-changed' : '';
  return `<div class="sec-taskcard">
    <div class="sec-taskcard-section">
      <div class="sec-taskcard-options-hdr">
        <span class="sec-taskcard-lbl">Options</span>
        ${isCustomTask(t) ? `<button class="sec-mod-plus copt-add" title="Add an option"
          onclick="event.stopPropagation();addCustomOption(${t.id})"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2.5v9M2.5 7h9"/></svg><span>Add</span></button>` : ''}
      </div>
      <div class="sec-taskcard-options">
        ${taskOptions(t).map((o, i) => {
          const isPrimary = i === 0;
          const eyebrow = o.description || (o.name || '').toUpperCase();
          // Delta indicator: green when this option's cost has changed from
          // the snapshot (primary only — non-primary options have no
          // snapshot yet, so treat as baseline).
          const primaryChanged = isPrimary && isTracking && hasChanged(t.id, 'cost', t.cost);
          const changedCls = primaryChanged ? ' is-changed' : '';
          const totalCls   = primaryChanged ? '' : ' is-baseline';
          const products = Array.isArray(o.products) ? o.products : [];
          // Every stage offers the toggle: the scope gets built in draft and
          // amended afterwards, and an amendment is exactly what the change-
          // order banner at the top of the task is warning about.
          const optAdded = optionIsAdded(o);
          /* Options collapse. A task with three options and four products
             in each was twelve product rows deep before you had read what
             the three choices were — the option is the unit of decision,
             the products are how it is made up. Shut by default; the head
             carries enough to choose by. */
          const optOpen = OPT_OPEN.has(o.id);
          const _picked = products.filter(x => (typeof productIsPicked !== 'function') || productIsPicked(x));
          const _ps = _picked.length ? _picked : products;
          const _lead = _ps[0];
          /* Same test the line builder uses: a labour line is flagged, or
             it is the one with no SKU called "Labor". Reading isLabor alone
             left the seeded labour options looking like products, so they
             drew a thumbnail and a summary reading "Labor \u00b7 0". */
          const _leadLab = !!_lead && (_lead.isLabor === true
            || (!_lead.sku && _lead.isLabor !== false && _lead.product === 'Labor'));
          /* The lead product, its measure, and a count of whatever else is
             in there — the shape of the option without the whole list. */
          const _sum = !_lead ? ''
            : (_leadLab ? 'Labor'
                : [[_lead.brand, _lead.product].filter(Boolean).join(' '),
                   _lead.qty ? String(_lead.qty) + (_lead.unit ? ' ' + _lead.unit : '') : '']
                  .filter(Boolean).join(' \u00b7 '))
              + (_ps.length > 1 ? ` +${_ps.length - 1}` : '');
          const _thumb = (_lead && !_leadLab)
            ? `<span class="opt-card-thumb">${_lead.image
                ? `<img src="${esc(_lead.image)}" alt="" loading="lazy">` : svgNoPhoto()}</span>`
            : `<span class="opt-card-thumb is-labor"></span>`;
          const _caret = `<button type="button" class="opt-card-caret${optOpen ? ' is-open' : ''}"
            onclick="event.stopPropagation();toggleOption('${esc(String(o.id))}')"
            aria-expanded="${optOpen}"
            title="${optOpen ? 'Hide line items' : 'Show line items'}"
            ><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>`;
          const optToggle = `<button class="opt-card-toggle${optAdded ? ' is-on' : ''}" onclick="event.stopPropagation();toggleOptionAdded(${t.id},'${o.id}')" title="${optAdded ? 'Remove this option from the project' : 'Add this option to the project'}">${optAdded ? 'Remove' : '+ Add'}</button>`;
          return `<div class="opt-card${changedCls}${isPrimary?'':' is-extra'}${optAdded ? '' : ' is-unadded'}${optOpen ? ' is-open' : ''}">
            <div class="opt-card-body">
              <div class="opt-card-name-row">
                ${optAdded ? _caret : ''}${optAdded ? _thumb : ''}
                ${/* Name over summary, not name beside summary. The stock
                      behind the option is a caption on the decision, and
                      sitting it out on the right at the far end of a long
                      option name made one row read as four columns of
                      unrelated text. */ ''}
                <div class="opt-card-id">
                ${(isCustomTask(t) && o.custom)
                  ? `<div class="opt-card-name is-editable" contenteditable="true" spellcheck="false"
                      data-ph="Name this option"
                      onclick="event.stopPropagation()"
                      onblur="commitCustomOption(${t.id},'${esc(String(o.id))}',this)"
                      onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}if(event.key==='Escape'){this.textContent=${JSON.stringify(o.name || 'Untitled option')};this.blur();}"
                    >${esc(o.name || '')}</div>`
                  : `<div class="opt-card-name">${esc(o.name || 'Untitled option')}</div>`}
                ${(optAdded && _sum) ? `<div class="opt-card-sum">${esc(_sum)}</div>` : ''}
                </div>

                <!-- An option with nothing chosen into it has no cost yet.
                     The figure used to appear the moment the option did,
                     which said the line was priced before anything had been
                     picked — and during a Kai run it sat next to a task
                     reading Building. Order is: option, then product, then
                     the number. -->
                <!-- No tag on the option total. The modifier belongs to a
                     product, and repeating it up here made the option look
                     as though the whole line were resident-paid when only
                     one item in it is. It stays on the product row. -->
                ${optAdded && products.length ? `<div class="opt-card-total${totalCls}">${esc((isCustomTask(t) && o.custom) ? _fmtDollars(customOptionTotal(o)) : (o.cost || '$0'))}</div>` : ''}
                <div class="opt-card-menu">
                  ${optToggle}
                </div>
              </div>
              ${optAdded ? `<div class="sec-taskcard-products"${optOpen ? '' : ' hidden'}>
                <!-- No "no products" line here. An option waiting on a product
                     is a normal step in building one, not an empty state to be
                     reported — and while Kai is filling it in, saying so was
                     simply wrong. -->
                ${products.map(p => {
                  const hasSku = !!p.sku;
                  const thumb = p.image
                    ? `<img src="${esc(p.image)}" alt="${esc(p.product||'')}" loading="lazy">`
                    : svgNoPhoto();
                  // The chip is the control now — see _prodModHtml. It only
                  // renders on a picked product, so an unselected option line
                  // has nothing to set.
                  /* Says what the task's flag is actually about. The rail
                     shows a red flag on Appliances and the editor gave no
                     clue which of its four rows caused it — you had to know.
                     The flag lives on the task, so it lands on the picked
                     product: an unpicked alternate isn't what's blocking the
                     job, and a labour line has no stock to be out of. */
                  const oosChip = (typeof _oosProdId === 'function'
                    ? _oosProdId(t) === String(p.id)
                    : ((t.flags || []).includes('oos') && productIsPicked(p) && p.sku))
                    ? `<span class="prod-flag" title="This product is out of stock">
                        <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11M3 2.2h8l-1.6 2.6L11 7.4H3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
                        Out of stock
                      </span>` : '';
                  const isFlagged = !!oosChip;
                  const prodModsHtml = _prodModTagHtml(t, o, p);
                  const prodDotsHtml = _prodModDotsHtml(t, o, p);
                  if(p.custom){
                    /* Typed rather than chosen: no thumbnail, no brand, no
                       SKU — the name is the whole identity, so it's the field
                       rather than a label above one. */
                    const _lab = p.isLabor === true;
                    return `<div class="sec-taskcard-product-row is-custom" data-prod="${p.id}">
                      <div class="sec-taskcard-product-thumb is-custom">${_lab
                        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 4.2 19.8 10.5l-2.6 2.6-6.3-6.3 2.6-2.6Z"/><path d="m11.6 8.6-7 7a1.6 1.6 0 0 0 0 2.3l1.5 1.5a1.6 1.6 0 0 0 2.3 0l7-7"/></svg>`
                        : svgNoPhoto()}</div>
                      <div class="sec-taskcard-product-name-block">
                        ${_lab
                          ? `<span class="sec-taskcard-product-name">Labor</span>`
                          : `<span class="sec-taskcard-product-name is-editable" contenteditable="true" spellcheck="false"
                              data-ph="Name this item" onclick="event.stopPropagation()"
                              onblur="commitCustomLine(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}','product',this)"
                              onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}if(event.key==='Escape'){this.textContent=${JSON.stringify(p.product || '')};this.blur();}"
                            >${esc(p.product === 'Untitled item' ? '' : (p.product || ''))}</span>`}
                      </div>
                      <div class="sec-taskcard-product-cell" onclick="event.stopPropagation()">
                        <span class="sec-taskcard-lbl">Qty${(() => {
                        const was = lineDefault(t.id, o.id, p, 'qty');
                        return was ? ` <span class="lbl-was" title="Default ${esc(was)}">(${esc(was)})</span>` : '';
                      })()}</span>
                        <input class="sec-taskcard-field no-spin" value="${esc(p.qty || '')}" placeholder="0"
                          oninput="commitCustomLine(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}','qty',this)">
                      </div>
                      <div class="sec-taskcard-product-cell" onclick="event.stopPropagation()">
                        <span class="sec-taskcard-lbl">${_lab ? 'Labor' : 'Parts'}</span>
                        <input class="sec-taskcard-field" value="${esc((_lab ? p.labor : p.parts) || '')}" placeholder="$0.00"
                          oninput="commitCustomLine(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}','${_lab ? 'labor' : 'parts'}',this)">
                      </div>
                      <div class="sec-taskcard-product-total">
                        <span class="sec-taskcard-product-amt${productLineTotal(p) ? '' : ' is-zero'}">${esc(_fmtDollars(productLineTotal(p)))}</span>
                      </div>
                      <button class="copt-line-x" title="Remove this line" onclick="event.stopPropagation();removeCustomLine(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}')">
                        <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg>
                      </button>
                    </div>`;
                  }
                  /* Measurement lines carry a second row of columns rather
                     than squeezing three more cells onto the first — the row
                     was already at its limit, and measurement / overage /
                     coverage are a different kind of information from the
                     price fields above them. */
                  // Measurement fits alongside Qty and the rate, so there's
                  // no second row: the name column gives up ~90px, which it
                  // can afford, and the line reads left to right as area →
                  // units → unit price → total. Coverage is gone from the
                  // face of the row; it still drives the derived quantity,
                  // which the Qty tooltip explains.
                  const _meas = '';

                  return `<div class="sec-taskcard-product-wrap${isMeasureLine(p) ? ' has-meas' : ''}">${
                    catalogDrift(t.id,o.id,p) ? `<span class="cd-tag">Price change</span>` : ''
                  }<div class="sec-taskcard-product-row${isMeasureLine(p)?' is-meas':''}${hasSku?' is-catalog':''}${productIsPicked(p)?' is-picked':''}${p._v2gSuggested?' is-suggested':''}${isFlagged?' is-flagged':''}${catalogDrift(t.id,o.id,p)?' is-drift':''}" data-prod="${p.id}" ${hasSku
                      ? `onclick="openFly(${t.id},'${esc(p.sku)}',event)" title="View product details"`
                      : (catalogDrift(t.id,o.id,p)
                        /* A labour line has no product drawer to open — no SKU,
                           nothing to inspect — so a drifted one had no route to
                           its own decision. The modal takes that case: same
                           comparison, same accept, without inventing a drawer
                           for a row that has nothing else to show. */
                        ? `onclick="event.stopPropagation();openCatalogUpdate(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}')" title="Catalog rate changed — review"`
                        : '')}>
                    <div class="sec-taskcard-product-thumb">${thumb}</div>
                    <div class="sec-taskcard-product-name-block">
                      ${oosChip || p.brand
                        ? `<span class="sec-taskcard-product-eyerow">${oosChip}${p.brand ? `<span class="sec-taskcard-product-brand">${esc(p.brand)}</span>` : ''}</span>`
                        : ''}
                      <span class="sec-taskcard-product-name">${esc(p.product || 'Untitled product')}</span>
                      ${p.sku ? `<span class="sec-taskcard-product-sku">SKU ${esc(p.sku)}</span>` : ''}${
                        /* Provenance sits with the SKU — the metadata line is
                           already where "what is this and where's it from"
                           lives, and it keeps the row to one line. */
                        isMeasureLine(p)
                          ? (p.measure.source === 'plan'
                            /* Names the action, not the origin. "From measurements" described
                               where the number came from and left you to infer that
                               tapping it was how to change it. */
                            ? `<button class="meas-from-btn" onclick="event.stopPropagation();openFloorPlan()" title="Open the measurements tab to change this">Edit in measurements <span class="meas-go">&rsaquo;</span></button>`
                            : `<span class="meas-from-btn is-manual" title="No measurement on file for this area — enter it here">Not measured</span>`)
                          : ''}
                    </div>
                    ${isMeasureLine(p) ? `<div class="sec-taskcard-product-cell" onclick="event.stopPropagation()">
                      <span class="sec-taskcard-lbl">Qty</span>
                      ${(() => {
                        const derived = measureQty(p);
                        const changed = _num(p.qty) > 0 && derived > 0 && _num(p.qty) !== derived;
                        const fld = `<input class="sec-taskcard-field meas-input" value="${esc(String(effectiveQty(p) || ''))}" placeholder="0"
                          title="${esc(measureQtyExplain(p))}"
                          onclick="event.stopPropagation()"
                          onchange="commitMeasureQty(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}',this)">`;
                        return changed ? `<span class="fld-stack">${fld}${fieldWasHtml(t.id, o.id, p.id, derived)}</span>` : fld;
                      })()}
                    </div>
                    <div class="sec-taskcard-product-cell${p.measure.source === 'plan' ? ' is-locked' : ''}" onclick="event.stopPropagation()">
                      <!-- The label comes from the measurement, not from
                           this row: what was measured is the useful thing to
                           say, and it differs by task — flooring area, carpet
                           area, room dimension. Falls back to "Measure" when
                           the record doesn't name itself. -->
                      <span class="sec-taskcard-lbl is-meas-lbl">${esc((p.measure.label || 'Measure'))}</span>
                      <span class="meas-ro-wrap">
                        ${p.measure.source === 'plan'
                          ? `<span class="meas-ro">${esc(p.measure.value)}</span>`
                          : `<input class="sec-taskcard-field meas-input" value="${esc(p.measure.value)}" placeholder="0"
                              onclick="event.stopPropagation()"
                              onchange="commitMeasure(${t.id},'${esc(String(o.id))}','${esc(String(p.id))}',this)">`}
                        <span class="meas-unit">${esc(p.measure.unit || '')}</span>
                      </span>
                    </div>` : `<div class="sec-taskcard-product-cell">
                      <span class="sec-taskcard-lbl">Qty</span>
                      <!-- Buttons stacked in one column beside the field
                           rather than flanking it. Saves ~28px per row, and
                           puts + above − in the order they're read. -->
                      ${(() => {
                        /* A plain field, like every other one in the row. The
                           +/− stepper was the only control of its kind here
                           and nobody nudges a cabinet count one at a time —
                           they type it. Losing it returns ~28px, which is
                           what the struck default needed. */
                        const wasQ = lineDefault(t.id, o.id, p, 'qty');
                        const fld = `<input class="sec-taskcard-field" value="${esc(p.qty || '')}" placeholder="0"
                          onclick="event.stopPropagation()" oninput="commitOptionProduct(${t.id},'${o.id}','${p.id}','qty',this.value);requestSecTaskcardRerender()">`;
                        return wasQ ? `<span class="fld-stack">${fld}${fieldWasHtml(t.id, o.id, p.id, wasQ)}</span>` : fld;
                      })()}
                    </div>`}
                    ${(() => {
                      /* One money field per row, not both. A catalogue product
                         is a thing being bought, so it carries Parts; the
                         labour to install it is its own line under the same
                         option — that's how these scopes are actually written,
                         and showing both on every row invited the same money
                         to be entered twice.

                         hasSku is the split: a row with a SKU came from the
                         catalogue, a row without is the labour line. */
                      const _isLabor = p.isLabor === true || (!hasSku && p.isLabor !== false && p.product === 'Labor');
                      const money = _isLabor
                        ? {key:'labor', label:'Labor', val:p.labor}
                        : {key:'parts', label:'Parts', val:p.parts};
                      /* A catalogue product's Parts price comes from the
                         catalogue — it's the price of the thing, not a number
                         to type. Quantity is the decision on this row, and
                         labour is quoted per job, so both of those stay open.

                         Locked rather than hidden: the number still has to be
                         readable, it just can't be edited here. Shown as a
                         disabled field so it reads as "not yours to change"
                         rather than as an input that silently ignores you. */
                      /* On a measurement line the labour rate comes from the
                         template the same way a product price comes from the
                         catalogue — it's a published rate per unit of area,
                         not a number quoted per job. So it locks too, and
                         quantity is the thing that varies. */
                      const locked = (!_isLabor && hasSku) || (_isLabor && isMeasureLine(p));
                      /* Catalogue drift shows both numbers in the cell — the
                         old struck through, the new in blue. A 12px icon was
                         not something anyone was going to notice, and the two
                         figures side by side say what changed without needing
                         to be opened at all.

                         Not a click target: the row opens the product drawer,
                         so a button here fights it. The drawer carries the
                         explanation and the accept. */
                      const drift = catalogDrift(t.id, o.id, p);
                      if(drift) return `<div class="sec-taskcard-product-cell is-drift" onclick="event.stopPropagation()">
                        <span class="sec-taskcard-lbl">${money.label}</span>
                        <!-- New above old. The new figure is what the line
                             will be if accepted, so it leads; the struck one
                             is context under it. -->
                        <span class="cd-vals"><b class="cd-new">${esc(drift)}</b><s class="cd-old">${esc(money.val || '')}</s></span>
                      </div>`;
                      return `<div class="sec-taskcard-product-cell${locked ? ' is-locked' : ''}" onclick="event.stopPropagation()">
                        <span class="sec-taskcard-lbl">${money.label}${(() => {
                        /* Parts never drifts — a change order can move the
                           quantity but not the catalogue price — so only the
                           labour side can carry one. */
                        return '';
                      })()}</span>
                        ${(() => {
                          const wasV = money.key === 'labor' ? lineDefault(t.id, o.id, p, 'labor') : null;
                          const fld = `<input class="sec-taskcard-field${locked ? ' is-locked' : ''}" value="${esc(money.val || '')}" placeholder="$0.00"
                            ${locked ? `disabled title="Set by the catalogue"` : ''}
                            onclick="event.stopPropagation()" oninput="commitOptionProduct(${t.id},'${o.id}','${p.id}','${money.key}',this.value);requestSecTaskcardRerender()">`;
                          // Only wrap when there's a second figure to hold.
                          return wasV ? `<span class="fld-stack">${fld}${fieldWasHtml(t.id, o.id, p.id, wasV)}</span>` : fld;
                        })()}
                      </div>`;
                    })()}
                    <div class="sec-taskcard-product-total">
                      <span class="sec-taskcard-product-amt${productLineTotal(p) ? '' : ' is-zero'}">${esc(_fmtDollars(productLineTotal(p)))}</span>
                      ${prodModsHtml}
                    </div>
                    ${prodDotsHtml}
                  </div>${_meas}</div>`;
                }).join('')}
                ${(isCustomTask(t) && o.custom) ? `<div class="copt-adds">
                  <button class="copt-line-add" onclick="event.stopPropagation();addCustomLine(${t.id},'${esc(String(o.id))}','item')">+ Add item</button>
                  <button class="copt-line-add" onclick="event.stopPropagation();addCustomLine(${t.id},'${esc(String(o.id))}','labor')">+ Add labor</button>
                </div>` : ''}
              </div>` : ''}
            </div>
          </div>`;
        }).join('') || (isCustomTask(t)
          ? `<div class="copt-empty">No options yet. Add one to price this task.</div>` : '')}
      </div>
    </div>
  </div>`;
}

/* ── Synthesize rich detail content from a product (placeholder copy,
   shaped like a real Home Depot listing). In production this comes from
   the supplier feed. ── */
function productDetail(p, t){
  const cat=categoryOf(t);
  const unitWord=p.unit==='ea'?'unit':p.unit==='LF'?'linear foot':p.unit==='SF'?'square foot':p.unit==='gal'?'gallon':p.unit==='SY'?'square yard':p.unit;
  const aboutBy={
    cabinet:`The ${p.brand} ${p.name} is a soft-close stock cabinet line designed for fast lead times and predictable install. Frame is plywood, doors are solid maple with a ${p.name.toLowerCase().includes('shaker')?'shaker':'flat'} profile. Sized per ${p.unit}; price is per ${unitWord} installed.`,
    counter:`${p.name} is a quartz slab engineered for high-traffic kitchens. Non-porous surface resists stains and bacteria; templated to your space and fabricated with a standard 1.25" edge profile. Includes one undermount cutout per slab.`,
    tile:`${p.brand} ${p.name} is a glazed wall tile suitable for kitchen backsplashes and dry-area wall installations. Rectified edges allow tight grout joints. Sold per ${unitWord}; coverage assumes 10% waste factor.`,
    appliance:`${p.brand} ${p.name} is a coordinated appliance suite in a stainless finish. Standard counter-depth dimensions. Includes manufacturer warranty and white-glove delivery on most metros.`,
    floor:`${p.brand} ${p.name} is a luxury vinyl plank with a wear layer rated for residential and light commercial use. Click-lock install over an approved underlayment.`,
    paint:`${p.brand} ${p.name} is a self-priming interior latex paint. Low-VOC formula. One gallon covers approximately 350-400 SF on smooth walls; two coats recommended over previously painted surfaces.`,
    vanity:`${p.brand} ${p.name} is a freestanding bathroom vanity with a pre-cut top and pre-drilled holes for a standard 8" widespread faucet. Soft-close drawers and doors. Faucet sold separately.`,
    shower:`${p.brand} ${p.name} is a porcelain tile for shower walls and floors. Mosaic floor tiles are sheet-mounted for slope-friendly installation; large-format wall tiles require a notched trowel and back-buttering for full coverage.`,
    toilet:`${p.brand} ${p.name} is a comfort-height elongated toilet with a 1.28 GPF flush. Includes tank, bowl, hardware, and wax ring. Seat sold separately.`,
    mech:`${p.brand} ${p.name} is a smart, app-enabled garage door opener with battery backup and motion-activated lighting. Compatible with standard 7' single and double doors.`,
    storage:`${p.brand} ${p.name} is a wire shelving kit that adjusts to most reach-in closets. Includes tracks, brackets, shelves, and a hanging rod.`,
    generic:`${p.brand} ${p.name} is the supplier's standard SKU for this scope item. Detail copy loads from the catalog feed when wired.`,
  };
  const highlightsBy={
    cabinet:[
      'Plywood box, solid maple door',
      'Soft-close hinges and drawer glides included',
      'Toe-kick and matching filler strips sized to job',
      'Lead time 2-3 weeks from order confirmation',
      'Includes manufacturer 5-year limited warranty',
    ],
    counter:[
      'Non-porous quartz, no sealing required',
      'Standard 1.25" eased edge profile',
      'Templated and fabricated to job site dimensions',
      'Includes one undermount sink cutout per slab',
      'Stain and scratch resistant',
    ],
    tile:[
      'Glazed ceramic, rectified edges',
      'Suitable for residential walls in wet areas',
      'Sold per square foot with 10% waste factored',
      'Color-matched grout and silicone available',
      'Made in USA',
    ],
    appliance:[
      'ENERGY STAR rated where applicable',
      'Counter-depth fit for most kitchens',
      'Stainless steel finish with fingerprint-resistant coating',
      'Includes white-glove delivery on most metros',
      'Manufacturer 1-year limited warranty',
    ],
    floor:[
      'Luxury vinyl plank with attached underlayment',
      'Waterproof core, suitable for kitchens and baths',
      'Click-lock installation, no glue required',
      'Low-VOC, FloorScore certified',
      'Residential lifetime / light commercial 10-year warranty',
    ],
    paint:[
      'Self-priming on most previously painted surfaces',
      'Low-VOC, low-odor formula',
      'Satin sheen, scrubbable',
      'Coverage 350-400 SF per gallon',
      'Two coats recommended',
    ],
    vanity:[
      'Soft-close drawers and doors',
      'Pre-installed quartz or marble-look top',
      'Pre-drilled for 8" widespread faucet (sold separately)',
      'Hardware included',
      'Standard plumbing rough-in dimensions',
    ],
    shower:[
      'Porcelain, suitable for wet-area floors and walls',
      'Slip-rated for shower floors',
      'Trim and Schluter edge profiles sold separately',
      'Compatible with standard liquid waterproofing membranes',
      'Made in USA / Italy depending on series',
    ],
    toilet:[
      'Comfort-height elongated bowl',
      '1.28 GPF WaterSense certified',
      'Includes tank, bowl, wax ring, hardware',
      'Seat sold separately',
      'Manufacturer 5-year limited warranty on porcelain',
    ],
    mech:[
      'App-enabled with iOS and Android support',
      'Battery backup for power outages',
      'Motion-activated LED lighting on motor head',
      'Compatible with 7\' single and double doors',
      'Compatible with most existing rails',
    ],
    storage:[
      'Adjustable wire shelving with tracks',
      'Closet rod for hanging clothes',
      'Sized for closets 5-8 ft wide',
      'White vinyl-coated steel',
      'Hardware included',
    ],
    generic:[
      'Supplier-spec catalog item',
      'Sold per ' + p.unit,
      'Lead time per supplier feed',
    ],
  };
  const includesBy={
    cabinet:'(1) cabinet box per LF, (2) doors per LF (where applicable), soft-close hardware, toe-kick strip, mounting screws',
    counter:'Templated and fabricated quartz slab(s), one undermount sink cutout, standard 1.25" edge, install hardware',
    tile:'Tile boxes sized to project SF (10% waste factored), separately sold grout and edge trim',
    appliance:'(1) Range, (1) Over-the-range microwave, (1) Dishwasher, (1) Counter-depth refrigerator',
    floor:'Planks sized to project SF, attached underlayment, transition strips ordered separately',
    paint:'(1) Gallon per ' + p.unit + ', tinted to color, two-coat coverage',
    vanity:'(1) Vanity cabinet, (1) Pre-cut top with backsplash, hardware, mounting brackets',
    shower:'Tile sized to project SF (10% waste factored), no trim or membrane',
    toilet:'(1) Tank, (1) Bowl, (1) Wax ring, (1) Set of hardware. Seat sold separately',
    mech:'(1) Motor, (1) Rail kit, (1) Remote, (1) Keypad, (1) Wall control, (1) Smart hub',
    storage:'(1) Track set, brackets, wire shelves, closet rod, mounting hardware',
    generic:'(1) Unit per ' + p.unit,
  };
  const specsBy={
    cabinet:{Material:'Plywood box / maple door',Finish:p.name.includes('White')?'White satin':'See catalog',Hinges:'Concealed, soft-close',Box:'Plywood, 3/4"',Door:'Solid maple',Warranty:'5-year limited'},
    counter:{Material:'Quartz composite',Thickness:'2cm slab + buildup edge',Edge:'1.25" eased',Finish:'Polished',Origin:'Imported',Warranty:'15-year limited'},
    tile:{Material:'Glazed ceramic',Size:'3" × 6"',Finish:p.name.includes('Matte')?'Matte':'Glossy',Edge:'Rectified',Color:p.name.split(' ').find(w=>/white|black|grey|gray/i.test(w))||'Per catalog',Coverage:'~12 SF per box'},
    appliance:{Finish:'Stainless steel',Style:'Counter-depth',Depth:'25"',Energy:'ENERGY STAR',Warranty:'1 year / 5 year sealed system',Delivery:'White-glove included'},
    floor:{Material:'Luxury vinyl plank',Wear:'20 mil',Width:'7" - 9"',Length:'48" - 60"',Install:'Click-lock floating',Warranty:'Lifetime residential'},
    paint:{Sheen:'Satin',Coverage:'350-400 SF / gal',Coats:'2 recommended',VOC:'<50 g/L',Cleanup:'Water',Container:'1 gallon'},
    vanity:{Material:'Solid wood frame, MDF panels',Finish:p.name.split(' ').slice(-2).join(' '),Top:'Pre-cut quartz',Drawers:'Soft-close',Faucet:'Sold separately',Plumbing:'Standard rough-in'},
    shower:{Material:'Porcelain',Size:'Per catalog',Finish:p.name.includes('Honed')?'Honed':'Polished',Slip:'Suitable for shower floors',Edge:'Rectified',Origin:'Imported'},
    toilet:{Style:'Elongated',Height:'Comfort (17")',Flush:'1.28 GPF',Color:'White',Includes:'Tank, bowl, hardware',Seat:'Sold separately'},
    mech:{Drive:'Belt drive',Power:'¾ HP',Connectivity:'Wi-Fi + Bluetooth',Battery:'Backup included',Compatibility:'Standard 7\' doors',Warranty:'Motor lifetime'},
    storage:{Material:'Vinyl-coated steel wire',Color:'White',Size:'5-8 ft adjustable',Includes:'Tracks, brackets, rod',Install:'Wall-mount, no track required at floor'},
    generic:{Unit:p.unit,'Brand':p.brand,'SKU':p.sku},
  };
  // Per-SKU override: real product records can carry their own detail copy.
  return {
    about: p.about || aboutBy[cat] || aboutBy.generic,
    highlights: p.highlights || highlightsBy[cat] || highlightsBy.generic,
    includes: p.includes || includesBy[cat] || includesBy.generic,
    specs: p.specs || specsBy[cat] || specsBy.generic,
  };
}

/* ── Product detail flyaway ── */
let flyState=null; // { taskId, sku }
// Swap the hero image when a thumbnail in the fly-thumbs strip is clicked.
function setFlyPhoto(btn, url){
  const img = document.getElementById('flyHeroImg');
  if(img){ img.src = url; img.style.opacity = 1; }
  const strip = btn.parentElement;
  if(strip){ strip.querySelectorAll('.fly-thumb').forEach(b => b.classList.toggle('active', b === btn)); }
}
// Build the thumbnail strip HTML — pulled out of the flyout template so nested
// backtick literals don't collide with each other during string interpolation.
// Uses plain concatenation (no template literals) so the html is always well-formed.
function flyThumbStrip(p){
  if(!p.photos || p.photos.length < 2) return '';
  const rest = p.photos.filter(function(u){ return u !== p.image; });
  if(!rest.length) return '';
  var out = '<div class="fly-thumbs">';
  for(var i = 0; i < rest.length; i++){
    var u = rest[i];
    out += '<button class="fly-thumb" onclick="setFlyPhoto(this,\'' + u + '\')" title="' + u + '"><img src="' + u + '" loading="lazy" onerror="flyThumbFail(this)"></button>';
  }
  out += '</div>';
  return out;
}
function openFly(taskId, sku, ev){
  if(ev) ev.stopPropagation();
  flyState={taskId, sku};
  renderFly();
  document.getElementById('fly-scrim').classList.add('open');
  document.getElementById('fly').classList.add('open');
}
function closeFly(){
  flyState=null;
  document.getElementById('fly-scrim').classList.remove('open');
  document.getElementById('fly').classList.remove('open');
}

/* ── Cart drawer ── */
let cartOpen=false;
function openCart(){
  cartOpen=true;
  renderCart();
  document.getElementById('cart-scrim').classList.add('open');
  document.getElementById('cart').classList.add('open');
}
function closeCart(){
  cartOpen=false;
  document.getElementById('cart-scrim').classList.remove('open');
  document.getElementById('cart').classList.remove('open');
}
function gotoTaskFromCart(taskId){
  const t=TASKS.find(x=>x.id===taskId); if(!t) return;
  selId=t.id;
  openIds.add(t.id);
  closeCart();
  renderSidebar(); renderWork();
  const row=document.querySelector(`[data-tid="${t.id}"]`);
  if(row) row.scrollIntoView({block:'center', behavior:'smooth'});
}
function renderCart(){
  if(!cartOpen) return;
  const entries=Object.entries(cart).map(([id,c])=>{
    const t=TASKS.find(x=>x.id===+id);
    return t?{id:+id, t, c}:null;
  }).filter(Boolean);
  // group by room
  const byRoom={};
  entries.forEach(e=>{ (byRoom[e.t.room]=byRoom[e.t.room]||[]).push(e); });
  const grandTotal=entries.reduce((s,e)=>s+e.c.product.price*e.c.qty,0);
  const grandBudget=entries.reduce((s,e)=>s+dollars(e.t.cost||0),0);
  const overCount=entries.filter(e=>isOverBudget(e.t,e.c.product,e.c.qty)).length;
  const cartEl=document.getElementById('cart');
  if(!entries.length){
    cartEl.innerHTML=`
      <div class="cart-head">
        <div><div class="cart-eyebrow">Purchase order</div><div class="cart-title">Empty</div></div>
        <button class="fly-close" onclick="closeCart()" aria-label="Close"><svg viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-linecap="round"/></svg></button>
      </div>
      <div class="cart-empty">
        <svg viewBox="0 0 24 24"><path d="M5 7h14l-1 11H6L5 7z"/><path d="M9 7V5a3 3 0 016 0v2"/></svg>
        <div>Add products from the shop to start building the PO.</div>
      </div>`;
    return;
  }
  cartEl.innerHTML=`
    <div class="cart-head">
      <div>
        <div class="cart-eyebrow">Purchase order</div>
        <div class="cart-title">${entries.length} ${entries.length===1?'product':'products'}</div>
        <div class="cart-summary">
          <span class="pill">${Object.keys(byRoom).length} ${Object.keys(byRoom).length===1?'room':'rooms'}</span>
          <span class="pill">${money(Math.round(grandTotal))} total</span>
          ${overCount?`<span class="pill over">${overCount} over budget</span>`:''}
        </div>
      </div>
      <button class="fly-close" onclick="closeCart()" aria-label="Close"><svg viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-linecap="round"/></svg></button>
    </div>
    <div class="cart-body">
      ${Object.entries(byRoom).map(([room,items])=>{
        const roomBudget=items.reduce((s,e)=>s+dollars(e.t.cost||0),0);
        const roomTotal=items.reduce((s,e)=>s+e.c.product.price*e.c.qty,0);
        const roomOver=roomTotal>roomBudget;
        return `<div class="cart-group">
          <div class="cart-group-hdr">
            <span class="cart-group-name">${room}</span>
            <span class="cart-group-meta${roomOver?' over':''}">${money(Math.round(roomTotal))} of ${money(roomBudget)}</span>
          </div>
          ${items.map(e=>cartItem(e)).join('')}
        </div>`;
      }).join('')}
    </div>
    <div class="cart-foot">
      <div class="cart-foot-row${grandTotal>grandBudget?' over':''}">
        <span class="gl">Grand total</span>
        <span class="gv">${money(Math.round(grandTotal))}</span>
      </div>
      <div class="cart-foot-row" style="font-size:10px;color:var(--t3)">
        <span class="gl">Scope budget</span>
        <span style="font-family:var(--mono)">${money(grandBudget)}</span>
      </div>
      <div class="cart-foot-actions">
        <button class="btn" onclick="closeCart()">Continue shopping</button>
        <button class="btn primary" onclick="toast('Submitted for review (placeholder)');closeCart()">Submit for review</button>
      </div>
    </div>`;
}
function cartItem(e){
  const {id, t, c}=e;
  const p=c.product;
  const lineTotal=p.price*c.qty;
  const over=isOverBudget(t,p,c.qty);
  return `<div class="cart-item${over?' is-over':''}">
    <div class="cart-item-thumb">${svgPhoto()}</div>
    <div class="cart-item-mid">
      <span class="cart-item-brand">${p.brand}</span>
      <span class="cart-item-name">${p.name}</span>
      <div class="cart-item-meta">SKU ${p.sku} · $${p.price.toLocaleString()} / ${p.unit}</div>
      <div class="cart-item-actions">
        <button class="cart-item-task" onclick="gotoTaskFromCart(${id})" title="Open this task in the scope panel">${t.room} · ${t.name}</button>
        <button class="cart-item-remove" onclick="removeFromCart(${id})">Remove</button>
      </div>
    </div>
    <div class="cart-item-right">
      <div class="shop-qty-grp">
        <div class="shop-qty" style="border:0">
          <button onclick="bumpCartQty(${id},-1)" aria-label="Decrease">−</button>
          <input type="number" min="0.1" step="1" value="${c.qty}" onchange="setCartQty(${id}, this.value)">
          <button onclick="bumpCartQty(${id},1)" aria-label="Increase">+</button>
        </div>
        <input class="shop-unit-input" list="unitSuggestions" value="${cartUnit(id)}" onchange="setCartUnit(${id}, this.value)" title="Change unit">
      </div>
      <span class="shop-qty-unit">${p.unit}</span>
      <span class="cart-item-total">$${Math.round(lineTotal).toLocaleString()}</span>
      ${over?`<span class="shop-product-over" title="Line total exceeds task budget of ${t.cost}">Over budget</span>`:''}
    </div>
  </div>`;
}
function flyResolveProduct(taskId, sku){
  const t=TASKS.find(x=>x.id===taskId); if(!t) return null;
  let p=productPool(t).find(x=>x.sku===sku);
  if(p) return p;
  /* Lines seeded straight onto an option carry SKUs the category pool has
     never heard of, so the lookup returned null and the drawer kept whatever
     product it last rendered — clicking the vinyl plank opened the cabinet.
     Fall back to the line itself and build a record from it. */
  for(const o of (t.options || [])){
    const line = (o.products || []).find(x => x.sku === sku);
    if(!line) continue;
    return {
      tier: 'mid',
      brand: line.brand || '',
      name: line.product || '',
      sku: line.sku,
      unit: line.unit || (line.measure ? line.measure.unit : 'ea'),
      price: (typeof _parseDollars === 'function') ? _parseDollars(line.parts) : parseFloat(String(line.parts||'0').replace(/[^0-9.]/g,'')) || 0,
      listPrice: 0,
      stock: 'in',
      measure: line.measure || null,
    };
  }
  // siblings
  for(const otherId in selectedProduct){
    if(selectedProduct[otherId] && selectedProduct[otherId].sku===sku) return selectedProduct[otherId];
  }
  return null;
}
function renderFly(){
  if(!flyState) return;
  const {taskId, sku}=flyState;
  const t=TASKS.find(x=>x.id===taskId); if(!t) return;
  const p=flyResolveProduct(taskId, sku); if(!p) return;
  const c=cart[taskId];
  const cartedHere = c && c.product.sku===p.sku;
  const qty = cartedHere ? c.qty : defaultQty(t, p);
  /* Price the footer off the catalogue's current figure, so the subtotal
     agrees with the headline above it rather than quoting the superseded
     one. */
  const total = catalogPrice(p) * qty;
  const stockLabel=p.stock==='low'?'Low stock':p.stock==='out'?'Out of stock':'In stock';
  const over = isOverBudget(t, p, qty);
  const d = productDetail(p, t);
  // related : same task pool minus this one — "Related for this task" is
  // hidden for now (see below); keep this computed in case it comes back.
  const related=[]; // was: productPool(t).filter(x=>x.sku!==p.sku).slice(0,4);
  const fly=document.getElementById('fly');
  fly.innerHTML=`
    <div class="fly-head">
      <div style="min-width:0">
        <div class="fly-eyebrow">${p.brand} · SKU ${p.sku}</div>
        <div class="fly-title">${p.name}</div>
      </div>
      <button class="fly-close" onclick="closeFly()" aria-label="Close"><svg viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-linecap="round"/></svg></button>
    </div>
    <div class="fly-body">
      ${(() => {
        /* The drawer is where this decision belongs: opening the row is
           already how you inspect a product, and it's the one surface with
           room to say what changed and why. */
        const loc = _flyDriftTarget(p);
        if(!loc) return '';
        const d = _cdDeltaText(loc.cur, loc.next);
        return `<div class="fly-drift">
          <div class="fly-drift-hd">Catalog price changed</div>
          <div class="fly-drift-rows">
            <span class="fly-drift-r"><span>Original price</span><s>${esc(loc.cur)}</s></span>
            <!-- No delta chip. Both figures are already on screen a line
                 apart, so the difference is legible without a third number
                 restating it. -->
            <span class="fly-drift-r is-new"><span>Updated catalog price</span><b>${esc(loc.next)}</b></span>
          </div>
        </div>`;
      })()}
      <div class="fly-hero" id="flyHero" style="${p.image?'padding:0;overflow:hidden':''}">${p.image?`<img id="flyHeroImg" src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;background:#fff" onerror="flyImgFail(this)">`:flyNoImageHtml()}</div>
      ${flyThumbStrip(p)}
      ${p.source?`<div style="margin-top:6px;font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--t3);display:flex;align-items:center;gap:6px"><span>Source</span><a href="${p.sourceUrl||'#'}" target="_blank" rel="noopener" style="color:var(--ink);text-decoration:none;border-bottom:1px solid var(--stroke)">${p.source}</a></div>`:''}
      ${(() => {
        /* Savings are measured against whatever the price actually is now,
           so a drifted SKU recalculates rather than quoting a saving off a
           figure no longer on offer. */
        const now = catalogPrice(p);
        if(!(p.listPrice && p.listPrice > now)) return '';
        return `<div style="margin-top:4px;font-family:var(--body);font-size:12px;color:var(--t3)"><span style="text-decoration:line-through">$${p.listPrice.toLocaleString()}</span> <span style="color:var(--success);font-weight:700;margin-left:4px">Save $${(p.listPrice-now).toLocaleString()}</span></div>`;
      })()}

      <div>
        <div class="fly-price">
          <!-- The catalogue's current price, which is the updated one when
               this SKU has drifted. The drawer describes the product in the
               catalogue, so showing the line's older figure here contradicted
               the banner directly above it. -->
          <span class="fly-price-amt">$${catalogPrice(p).toLocaleString()}</span>
          <span class="fly-price-unit">/ ${esc(unitFullName(p.unit))}</span>
          ${(() => {
          /* Coverage and overage explain how an area becomes a quantity, so
             they belong with the price they're multiplied against — not as
             two more columns on a row that had no space for them. */
          const m = p.measure;
          if(!m || (!_num(m.coverage) && !_num(m.overage))) return '';
          const bits = [];
          /* "per sqft" was nonsense — a plank covers 20.06 sqft, it isn't
             priced per sqft of coverage. The unit here is what you buy. */
          if(_num(m.coverage)) bits.push(`<span class="fly-cov-i"><b>${esc(m.coverage)} ${esc(m.unit||'')}</b>covered per unit</span>`);
          if(_num(m.overage)) bits.push(`<span class="fly-cov-i"><b>${esc(m.overage)}%</b>waste allowance</span>`);
          return `<span class="fly-cov">${bits.join('')}</span>`;
          })()}
        </div>
        <div class="fly-tags" style="margin-top:8px">
          <span class="shop-product-tag" style="background:${p.stock==='in'?'rgba(46,144,72,.10)':p.stock==='low'?'rgba(196,150,15,.10)':'rgba(192,68,58,.08)'};color:${p.stock==='in'?'var(--success)':p.stock==='low'?'#9E6B2F':'var(--error)'};border-color:${p.stock==='in'?'#CFE3D3':p.stock==='low'?'#F0E0BB':'#E3B7B3'}">${stockLabel}</span>
          ${''/* Template pick / Approved finish and the rest are gone from
                 the drawer. Stock stays — it changes what you can do — but
                 those were provenance labels about how the product got into
                 the catalogue, which isn't the question being asked at the
                 moment someone is deciding to add it. They still show on the
                 shop grid cards, where you're comparing options. */}
          ${over?`<span class="shop-product-over">Over budget for this task</span>`:''}
        </div>
      </div>

      <div class="fly-section">
        <span class="fly-section-h">About this product</span>
        <p class="fly-desc">${d.about}</p>
      </div>

      <div class="fly-section">
        <span class="fly-section-h">Highlights</span>
        <ul style="padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--t2);line-height:1.55;margin:0">
          ${d.highlights.map(h=>`<li>${h}</li>`).join('')}
        </ul>
      </div>

      <div class="fly-section">
        <span class="fly-section-h">What's included</span>
        <p class="fly-desc">${d.includes}</p>
      </div>

      <div class="fly-section">
        <span class="fly-section-h">Specifications</span>
        <div class="fly-specs">
          ${Object.entries(d.specs).map(([k,v])=>`<div><span class="fly-spec-k">${k}</span><span class="fly-spec-v">${v}</span></div>`).join('')}
        </div>
      </div>

      <div class="fly-section">
        <span class="fly-section-h">Product information</span>
        <div class="fly-specs">
          <div><span class="fly-spec-k">Brand</span><span class="fly-spec-v">${p.brand}</span></div>
          <div><span class="fly-spec-k">Catalog #</span><span class="fly-spec-v">${100000000 + (p.sku.replace(/\D/g,'')|0)}</span></div>
          <div><span class="fly-spec-k">Model #</span><span class="fly-spec-v">${p.sku}</span></div>
          <div><span class="fly-spec-k">Store SKU</span><span class="fly-spec-v">${10000000 + (p.sku.replace(/\D/g,'')|0)%9999999}</span></div>
          <div><span class="fly-spec-k">Sold by</span><span class="fly-spec-v">${p.unit}</span></div>
          <div><span class="fly-spec-k">Unit price</span><span class="fly-spec-v">$${p.price.toLocaleString()}</span></div>
        </div>
      </div>

      ${related.length?`<div class="fly-section">
        <span class="fly-section-h">Related for this task</span>
        <div class="fly-related">
          ${related.map(r=>`<div class="fly-related-card" onclick="openFly(${taskId},'${r.sku}')">
            <div class="fly-related-thumb">${svgPhoto()}</div>
            <div class="fly-related-brand">${r.brand}</div>
            <div class="fly-related-name">${r.name}</div>
            <div class="fly-related-price">$${r.price.toLocaleString()} / ${r.unit}</div>
          </div>`).join('')}
        </div>
      </div>`:''}
    </div>
    <div class="fly-foot">
      <div class="fly-task">
        Adding to<b>${t.room} · ${t.name}</b>
        <span style="display:block;font-family:var(--mono);font-size:9.5px;letter-spacing:.04em;color:${over?'var(--error)':'var(--t3)'};margin-top:3px">${qty} ${cartedHere?cartUnit(taskId):p.unit} · $${Math.round(total).toLocaleString()} ${over?'(over budget of '+t.cost+')':''}</span>
      </div>
      ${cartedHere
        ? `<div class="shop-qty-grp">
            <div class="shop-qty" style="border:0"><button onclick="bumpCartQty(${taskId},-1)">−</button><input type="number" min="0.1" step="1" value="${qty}" onchange="setCartQty(${taskId},this.value)"><button onclick="bumpCartQty(${taskId},1)">+</button></div>
            <input class="shop-unit-input" list="unitSuggestions" value="${cartUnit(taskId)}" onchange="setCartUnit(${taskId}, this.value)" title="Change unit">
          </div>`
        : `<div class="shop-qty-grp" title="Set the quantity before adding">
            <div class="shop-qty" style="border:0">
              <button onclick="adjPending(-1)">−</button>
              <input id="flyPendingQty" class="no-spin" type="number" min="0.1" step="1" value="${defaultQty(t, p)}">
              <button onclick="adjPending(1)">+</button>
            </div>
            ${''/* The unit field is gone from the footer. It sat as a second
                  input beside the number with no label, and the unit is
                  already named in full under the price — where it reads as
                  information rather than as one more thing to fill in.
                  Still submitted, just not editable here. */}
            <input type="hidden" id="flyPendingUnit" value="${esc(p.unit)}">
          </div>`
      }
      ${(() => {
        /* When this product is already on the task and its catalogue price
           has moved, the footer's job changes: "Add to task" offers something
           that's already done, while the decision actually waiting is whether
           to take the new price. The banner above states the case; this is
           where the action belongs, in the slot the eye already goes to. */
        /* No cartedHere test: a drift target only exists for a line already
           in the scope, so its presence is the proof. cartedHere tracks the
           cart, which seeded lines never went through — the check was
           excluding exactly the products this is for. */
        const _d = _flyDriftTarget(p);
        if(_d){
          return `<button class="fly-cta is-drift" onclick="acceptCatalogUpdateFor(${_d.tid},'${esc(String(_d.oid))}','${esc(String(_d.pid))}')">
            Accept price change
          </button>`;
        }
        return `<button class="fly-cta${cartedHere?' is-selected':''}" onclick="selectProduct(${taskId},'${p.sku}')">
          ${cartedHere?'Added ✓':'Add to task'}
        </button>`;
      })()}
    </div>`;
}

// Shared empty-state block for each of the 6 tabs when the scope has no
// tasks (Step 1 · Empty draft). Icons + copy are per-tab so users understand
// where they are and what action would fill the surface.
/* The origination fork (Step 1 · Empty draft).
   Two ways to fill an empty scope. Upload leads because it's the faster
   path and the one this feature exists to sell; manual is a text link so
   it reads as a choice rather than a fallback for something broken. The
   rules sit under the CTA rather than inside the modal so nobody hunts
   for a file that was never going to be accepted.

   The CTA is ink on white. Lemon is reserved for selected states, so a
   primary action on a light ground takes black. */
function _shopEmptyHtml(){
  return `<div class="tab-empty is-origin">
    <div class="tab-empty-icon">
      <svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12"/><path d="M15.5 10l6-3v10l-6-3"/></svg>
    </div>
    <div class="tab-empty-title">Jumpstart your scope with video</div>
    <div class="tab-empty-desc">Upload videos of the property. Kai pulls the stills and drafts the tasks for you to review.</div>
    <button class="tab-empty-cta" onclick="V2G_INTENT_TARGET='scope';openVideoUpload()">
      <svg viewBox="0 0 14 14" fill="none"><path d="M7 2.5v6M4.2 5.3L7 2.5l2.8 2.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 9.5v1.5a.5.5 0 0 0 .5.5h8a.5.5 0 0 0 .5-.5V9.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      Upload Videos
    </button>
    <div class="vid-reqs">
      <div class="vid-reqs-hd"><span>Video requirements</span></div>
      <ul>
        <li>30 minutes and 8GB per video max</li>
        <li>MP4, MOV &amp; WEBM accepted</li>
      </ul>
    </div>
  </div>`;
}

function _tabEmptyHtml(mode){
  const specs = {
    floorplan: {
      icon: '<path d="M3 3h18v18H3z"/><path d="M3 12h9M12 3v18M12 16h6"/><circle cx="7.5" cy="7.5" r="1"/>',
      title: 'No measurements yet',
      desc: 'Upload measurements so field agents can pin photos to specific rooms during walks.',
      cta: {label:'Upload measurements', action:"toast('Upload flow — not wired')"},
    },
    gallery: {
      icon: '<rect x="3" y="5" width="18" height="14"/><circle cx="9" cy="10" r="1.5"/><path d="M4 17l5-5 4 4 2-2 4 4"/>',
      title: 'No photos yet',
      desc: 'Photos captured during walks will land here, grouped by room and organized by walk date.',
      cta: {label:'Upload photos', action:"toast('Upload flow — not wired')"},
    },
    shop: {
      // Handled by _shopEmptyHtml() — the origination fork. Kept here so the
      // specs map stays complete if the branch below is ever removed.
      icon: '<path d="M4 4h16v16H4z"/><path d="M4 10h16M9 4v16"/>',
      title: 'Start building your scope',
      desc: 'Add tasks to the sidebar to define the work. Each task can hold a contractor, product picks, and cost.',
    },
    pano: {
      icon: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>',
      title: 'No progress captured yet',
      desc: 'Once field agents complete a walk, progress photos will surface here — organized by room and walk date.',
    },
    progress: {
      icon: '<path d="M4 6h16M4 12h16M4 18h10"/>',
      title: 'No activity yet',
      desc: 'Task updates, contractor assignments, photo drops, and approvals will appear here as they happen.',
      hint: 'Activity appears once tasks are added and work begins',
    },
    artifact: {
      icon: '<path d="M5 3h11l4 4v14H5z"/><path d="M15 3v5h5M9 13h7M9 17h7"/>',
      title: 'No scope submitted yet',
      desc: 'Finish building the scope and submit it for review. The approved artifact with line items, prices, and totals will live here.',
      hint: 'Submit the scope for review from the top-right button',
    },
  };
  // Step 1 · Empty draft. The Shop tab's empty state is the scope's front
  // door, so it forks instead of instructing: upload footage and let Kai
  // draft the tasks, or build them by hand. Every other tab keeps the
  // generic spec-driven block below.
  if(mode === 'shop') return _shopEmptyHtml();
  const s = specs[mode] || specs.shop;
  const cta = s.cta ? `<button class="tab-empty-cta" onclick="${s.cta.action}"><svg viewBox="0 0 14 14" fill="none"><path d="M7 3v8M3 7h8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>${s.cta.label}</button>` : '';
  const hint = s.hint ? `<div class="tab-empty-hint">${s.hint}</div>` : '';
  return `<div class="tab-empty">
    <div class="tab-empty-icon"><svg viewBox="0 0 24 24">${s.icon}</svg></div>
    <div class="tab-empty-title">${s.title}</div>
    <div class="tab-empty-desc">${s.desc}</div>
    ${cta}
    ${hint}
  </div>`;
}
function _renderTabEmptyIfNeeded(mode){
  if((TASKS || []).length !== 0) return false;
  /* Full-flow demo, step 2: on the crawl job nothing has been captured
     until the field agent uploads the walkthrough, so the Scope tab is the
     upload card. Once the first group lands it is the editor. */
  if(mode === 'shop' && typeof IS_CRAWL !== 'undefined' && IS_CRAWL && typeof CRAWL !== 'undefined'
     && CRAWL.on && !CRAWL.synced.size && !(typeof _shellCrawl === 'function' && _shellCrawl())){
    const body = document.getElementById('workBody');
    if(body){ body.innerHTML = _shopEmptyHtml(); return true; }
  }
  /* Step 2: the walkthrough is attached and split across the groups, so
     the editor is the surface even with nothing scoped yet. The empty
     state is the front door for a scope with no footage. */
  if(mode === 'shop' && typeof V2G_LIVE !== 'undefined' && V2G_LIVE) return false;
  /* Media is where uploaded video and its stills live, so it has something to show before any task does. */
  if(mode === 'pano' && ((typeof VIDEOS !== 'undefined' && VIDEOS.length) || (typeof PHOTOS !== 'undefined' && PHOTOS.length))) return false;
  const body = document.getElementById('workBody');
  if(!body) return false;
  body.innerHTML = _tabEmptyHtml(mode);
  return true;
}
function renderWork(){
  /* The band is painted last: a pane can hand it a bar while it renders
     (an open document does), and a band drawn first would show the one
     from the pass before. */
  _DOC_BAR = null;
  if(splitMode){
    const a = workMode, bm = splitMode;
    _renderPaneInto(document.getElementById('workBody'), a);
    _renderPaneInto(document.getElementById('workBodyB'), bm);
    renderWorkNav();
    return;
  }
  _renderWorkOne();
  renderWorkNav();
}
function _renderPaneInto(pane, mode){
  if(!pane) return;
  const real = document.getElementById('workBody');
  const swap = real && real !== pane;
  const paneId = pane.id;          // put back afterwards, or the pane
  const savedMode = workMode, savedSplit = splitMode;   // loses its name
  if(swap) real.removeAttribute('id');
  pane.id = 'workBody';
  workMode = mode; splitMode = null;
  /* Renderers that reach for #workBody are correct while this is true,
     because the pane they should write to is wearing that id. Called from
     anywhere else during a split they would write into the left pane
     whichever side they belong to. */
  const _wasInPane = _INPANE; _INPANE = true;
  try { _renderWorkOne(); }
  catch(err){
    console.error('split pane render failed', mode, err);
    pane.innerHTML = '<div class="shop-empty"><span class="shop-empty-title">'+mode+'</span><span class="shop-empty-desc">Something went wrong rendering this view.</span></div>';
  }
  finally {
    _INPANE = _wasInPane;
    workMode = savedMode; splitMode = savedSplit;
    if(swap){ pane.id = paneId; real.id = 'workBody'; }
  }
}
let _INPANE = false;
function _renderWorkOne(){
  // Gallery, Floor plan, and Activity (internal id 'progress' — see the
  // WORK_MODES note above on label/id mismatches) are stubbed pending
  // Christine's files; wiped down to plain placeholder text unconditionally
  // — checked before the empty-scope branch below so it wins regardless of
  // task count, and before the real renderers so they never even run.
  if(workMode==='gallery'){ document.getElementById('workBody').innerHTML = `<div class="ph"><span class="ph-desc">Check Christine's files for Gallery tab</span></div>`; return; }
  if(workMode==='store'){ document.getElementById('workBody').innerHTML = `<div class="ph"><span class="ph-desc">See Quinn's file</span></div>`; return; }
  if(workMode==='floorplan'){ renderMeasurements(); return; }
  if(workMode==='progress'){ document.getElementById('workBody').innerHTML = `<div class="ph"><span class="ph-desc">Check Christine's files for Activity tab</span></div>`; return; }
  // Empty scope (Step 1 · Empty draft) — every remaining tab shows its own
  // empty state instead of an empty grid / strip. Sidebar handles its own
  // empty state separately.
  /* Overview is about the property and the job, not the scope, so it reads
     the same whether anything has been scoped yet or not. */
  if(TASKS.length === 0 && workMode !== 'overview'){
    if(_renderTabEmptyIfNeeded(workMode)) return;
  }
  if(workMode==='overview'){ renderOverview(); return; }
  if(workMode==='shop'){ renderShop(); return; }
  if(workMode==='artifact'){ renderArtifact(); return; }
  if(workMode==='pano'){ renderPano(); return; }
  const sel=selId?TASKS.find(t=>t.id===selId):null;
  const modeLabel=WORK_MODES.find(m=>m.id===workMode).label;
  document.getElementById('workBody').innerHTML=`
    <div class="ph">
      <span class="ph-tag">${modeLabel}</span>
      <span class="ph-title">Placeholder</span>
      <span class="ph-desc">The ${modeLabel.toLowerCase()} view renders here.</span>
      ${sel?`<span class="ph-note">Selected · ${sel.name} (${sel.code})</span>`:''}
    </div>`;
}


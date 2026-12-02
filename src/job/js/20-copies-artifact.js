/* ── Shareable copies ────────────────────────────────────────────────
   A table, not a grid of cards. Every copy carries the same five facts
   and they are read across each other — which version, which filters,
   how recent — and in cards those five facts sat in five different
   places on each tile, so comparing two of them meant reading both in
   full. An expired copy keeps its row and goes quiet rather than
   vanishing: it is still the thing somebody was sent. */
function _renderCopiesSection(){
  const rows = SCOPE_COPIES.map(c => {
    const expired = copyIsExpired(c);
    const v = VERSIONS.find(x => x.id === c.basedOnVersionId) || {num:1};
    const filters = _copyFilterSummary(c);
    const nTasks = (typeof _copyTaskCount === 'function') ? _copyTaskCount(c) : null;
    const cTotal = _copyTotal(c);
    return `<div class="cp-row${expired ? ' is-expired' : ''}" role="button" tabindex="0"
      onclick="cpOpen('${esc(c.id)}')" onkeydown="_rowKey(event,this)"
      ${/* aria-label, not title. A native title on the row and the app's
            own card on the Filters cell inside it came up together — the
            browser's grey box over the top of the card that was actually
            answering the question. The row keeps its accessible name. */ ''}
      aria-label="Open ${esc(c.name)}">
      <span class="cp-c-nm">
        <span class="cp-nm-l"><b>${esc(c.name)}</b></span>
        <span class="doc-id">${esc(_sowIdFor(c.shareToken || c.id))}</span></span>
      <span class="cp-c-st"><span class="rec-tag is-${expired ? 'expired' : 'outdated'}">${
        expired ? 'Expired' : 'Sent'}</span></span>
      <span class="rec-x">
      <span class="cp-c-at">${esc(_fmtDate(c.createdAt))}${
        expired ? `<i>Expired ${esc(_fmtDate(c.expiresAt))}</i>` : ''}${
        (!expired && c.relinkedAt) ? `<i class="is-relink">New link ${
          esc(_fmtDate(c.relinkedAt))}</i>` : ''}</span>
      <span class="cp-c-on">${v.id
        ? `<button type="button" class="rec-ord"
            onclick="event.stopPropagation();docsOpen('${esc(v.id)}')"
            title="Open ${esc(versionLabel(v))}">${esc(versionLabel(v))}</button>`
        : esc(versionLabel(v))}</span>
      ${/* The filters, written out. A count told you a copy had been
            narrowed and not what it had been narrowed TO — which is the
            only thing anybody opens this table to compare. The cell holds
            one line and the card carries the rest. */ ''}
      <span class="cp-c-fl" data-tiptxt="${esc(filters.join(' \u00b7 '))}">${
        filters.map(x => `<i>${esc(x)}</i>`).join('<b>\u00b7</b>')}</span>
      </span>
      <span class="cp-c-amt">${cTotal == null
        ? `<i>No pricing</i>` : esc(_recMoney(cTotal))}</span>
      ${/* Two things, and one of them goes when the link does. The copy
            itself is read by opening the row — the page is the view. */ ''}
      <span class="po-c-dl" data-lbl="Download">${
        _dlRowHtml('cp:' + c.id, 0, c.name,
          expired ? '' : `cpCopyLink('${esc(c.id)}')`,
          [_cpPreviewItem(c, expired)], true)}</span>
    </div>`;
  }).join('');
  const empty = SCOPE_COPIES.length ? '' : `<div class="copy-empty">
    <div class="copy-empty-title">No copies yet</div>
    <div class="copy-empty-desc">Create a filtered copy to share with anyone who needs a look. You can keep editing it after it goes out.</div>
  </div>`;
  const cards = `<div class="doc-grid">${SCOPE_COPIES.map(c => {
    const exp = copyIsExpired(c);
    const v = VERSIONS.find(x => x.id === c.basedOnVersionId) || {num:1};
    const cTot = (typeof _copyTotal === 'function') ? _copyTotal(c) : null;
    return `<div class="doc-card${exp ? ' is-expired' : ''}" role="button" tabindex="0"
        onkeydown="_rowKey(event,this)"
        onclick="cpOpen('${esc(c.id)}')" title="Open ${esc(c.name)}">
      ${/* The same things the copy's row offers, in the corner of the
            sheet. A copy is settled the moment it is made, so there is
            no data to pull out of it: paper, and the link — until the
            link expires, when paper is all that is left. */ ''}
      <span class="doc-card-dl" onclick="event.stopPropagation()">${
        _dlRowHtml('card-cp:' + c.id, 0, c.name,
          exp ? '' : `cpCopyLink('${esc(c.id)}')`,
          [_cpPreviewItem(c, exp)], true)}</span>
      ${_docThumbHtml('copy', exp ? 'EXPIRED' : '', _docPreview(_renderCopyDoc, c))}
      <span class="doc-card-b">
        <span class="doc-card-nm">${esc(c.name)}</span>
        <span class="doc-id">${esc(_sowIdFor(c.shareToken || c.id))}</span>
        <span class="doc-card-meta">${esc(_fmtDate(c.createdAt))}</span>
        <span class="doc-card-r">
          ${exp ? `<span class="rec-tag is-expired">Expired</span>`
                : `<span class="rec-tag is-outdated">Sent</span>`}
          <b class="doc-card-amt">${cTot == null ? '<i>No pricing</i>' : esc(_recMoney(cTot))}</b>
        </span>
      </span>
    </div>`;
  }).join('')}</div>`;
  return `<section class="art-sec">
    <header class="art-sec-hdr">
      <div class="art-sec-hdr-l">
        <h2 class="art-sec-title">Shared copies</h2>
        <p class="art-sec-desc">Filtered copies to share outside the organization. Edits on a copy never reach the scope.</p>
      </div>
      <button class="art-sec-cta" onclick="openNewCopy()">Create a new copy</button>
    </header>
    ${!SCOPE_COPIES.length ? empty : (DOCS_VIEW === 'cards' ? cards : `<div class="cp-table">
      <div class="cp-row cp-head">
        <span class="cp-c-nm">Copy</span><span class="cp-c-at">Created</span>
        <span class="cp-c-st">Status</span><span class="cp-c-on">Parent</span>
        <span class="cp-c-fl">Filters</span>
        <span class="cp-c-amt">Copy total</span><span class="po-c-dl"></span>
      </div>
      ${rows}
    </div>`)}
  </section>`;
}
/* How many tasks the copy actually carries, by the same filter recipe the
   paper projects with. The row says what the recipient will see, not what
   the scope holds. */
/* The tasks a copy actually carries, by its own filter recipe — the one
   list both the count and the total are read off, so they can never
   disagree about what is in the copy. */
function _copyTasks(c){
  const f = (c && c.filters) || {};
  let ts = (typeof TASKS !== 'undefined') ? TASKS.slice() : [];
  if(f.contractor) ts = ts.filter(t => t.gc === f.contractor);
  if(f.renterOnly && typeof isTenantTask === 'function') ts = ts.filter(isTenantTask);
  if(f.includeRenter === false && typeof isTenantTask === 'function') ts = ts.filter(t => !isTenantTask(t));
  if(f.includeDeferred === false && typeof isDeferredTask === 'function') ts = ts.filter(t => !isDeferredTask(t));
  return ts;
}
/* What the recipient sees at the bottom of their copy. Recalculated from
   the included tasks, which is the whole point of a filtered copy: a
   contractor's bid does not total the job. */
function _copyTotal(c){
  const f = (c && c.filters) || {};
  if(f.pricing === 'none' || f.showAmounts === false) return null;
  return _copyTasks(c).reduce((a, t) => a + dollars(t.cost || '$0'), 0);
}
function _copyTaskCount(c){
  const f = (c && c.filters) || {};
  let ts = (typeof TASKS !== 'undefined') ? TASKS.slice() : [];
  if(f.contractor) ts = ts.filter(t => t.gc === f.contractor);
  if(f.renterOnly && typeof isTenantTask === 'function') ts = ts.filter(isTenantTask);
  if(f.includeRenter === false && typeof isTenantTask === 'function') ts = ts.filter(t => !isTenantTask(t));
  if(f.includeDeferred === false && typeof isDeferredTask === 'function') ts = ts.filter(t => !isDeferredTask(t));
  return ts.length;
}
/* The photos a copy carries — the same task filter as the count above,
   and nothing at all when the copy was made without photos. A copy's
   menu offered no photo download because the count was hard-coded to
   zero, so a copy made to carry pictures could not hand them over. */
function _copyPhotoCount(c){
  const f = (c && c.filters) || {};
  if(f.includePhotos === false && !f.onlyPhotos) return 0;
  let ts = (typeof TASKS !== 'undefined') ? TASKS.slice() : [];
  if(f.contractor) ts = ts.filter(t => t.gc === f.contractor);
  if(f.renterOnly && typeof isTenantTask === 'function') ts = ts.filter(isTenantTask);
  if(f.includeRenter === false && typeof isTenantTask === 'function') ts = ts.filter(t => !isTenantTask(t));
  if(f.includeDeferred === false && typeof isDeferredTask === 'function') ts = ts.filter(t => !isDeferredTask(t));
  return ts.reduce((a, t) => a + (+t.photos || 0), 0);
}
/* ── What the person with the link sees ───────────────────────────────
   It is black, not the app's warm tan. This is not a screen inside Kai:
   it is a page somebody opens from an email, with no nav, no tabs and no
   way back into the product. The change of ground is what says so before
   a word is read.

   Copying the link used to open this page as a side effect, so checking
   what a copy looks like meant copying a link you had not decided to
   send, and sending a link meant being thrown into a document. They are
   two things somebody wants at two different moments, so the menu now
   offers them as two. */
let COPY_PREVIEW = null;
function cpCopyLink(id){
  const c = copyById(id); if(!c) return;
  if(typeof toast === 'function')
    toast(copyIsExpired(c)
      ? 'Link copied — it has expired, so nobody can open it yet'
      : 'Link copied — not a real URL in this prototype');
}
/* The one thing you want before you send a copy, and the one thing you
   want after it lapses: what the person on the other end of the link
   actually opens. It was reachable only from inside the copy and from
   the share modal — not from the index, where you are looking at the
   copies side by side and deciding which to send. An expired copy
   previews as expired, because that is what its link now opens. */
function _cpPreviewItem(c, expired){
  return expired
    ? ['eye', 'Preview as expired', `cpPreviewOpen('${esc(c.id)}',true)`]
    : ['eye', 'Preview as recipient', `cpPreviewOpen('${esc(c.id)}')`];
}
function cpPreviewOpen(id, asExpired){
  const c = copyById(id); if(!c) return;
  if(typeof closeCopyModals === 'function') closeCopyModals();
  COPY_PREVIEW = {id:String(id), expired:!!asExpired};
  if(typeof renderArtifact === 'function') renderArtifact();
  if(typeof _artToTop === 'function') _artToTop();
}
function cpPreviewClose(){
  COPY_PREVIEW = null;
  if(typeof renderArtifact === 'function') renderArtifact();
}
/* ── A copy, once made, is a copy ─────────────────────────────────────
   It is not a draft that keeps moving: somebody has the link, and the
   document behind that link is settled. So there is nothing to edit
   here — this is the page itself, on the ground it arrives on, and the
   two things you can still do to it are put it on paper and hand over
   the link. An expired one keeps the first and loses the second.

   The recipe that made it — contractor, statuses, pricing, photos —
   sits beside the page rather than on it: it is why this copy says what
   it says, and it is the thing you check before sending it again. */
function _renderCopyPreview(c){
  const expired = (COPY_PREVIEW && COPY_PREVIEW.expired) || copyIsExpired(c);
  const _P = (typeof PROPERTY !== 'undefined' && PROPERTY) || {};
  const addr = _P.address || '';
  const loc = _P.locality || '';
  const _flt = (typeof _copyFilterSummary === 'function') ? _copyFilterSummary(c) : [];
  /* The recipe and the expiry are the creator's, not the reader's. They
     used to sit in a band across the top of the preview, which put a
     piece of the product inside the one view whose whole point is that
     the product is not there. They belong in the bar instead — the same
     chip the copy's own page carries, on the same side as the actions,
     outside the page. The reader's copy of the expiry is already printed
     on the sheet, where they can act on it. */
  void _flt;
  /* Nothing of the product is on this screen. No trail, no actions, no
     settings band — the whole point of the recipient view is that it is
     a page arriving from outside Kai, and a bar above it saying
     DOCUMENTS > APEX CARPENTRY is the product standing in the room. The
     only mark left is the way back out, on the ground beside the page,
     which is the one thing a real recipient would not have. */
  return `<div class="cprev-wrap">
    ${_docBarSet('cpPreviewClose()', (c && c.name) || 'Shared copy', '')}
    <div class="cprev-stage">
      <div class="cprev-sheet">
        <header class="cprev-hd">
          <span class="cprev-brand">Kai</span>
          <h1 class="cprev-ttl">Scope of work</h1>
          <p class="cprev-addr">${esc(addr)}${loc ? ', ' + esc(loc) : ''}</p>
          <p class="cprev-meta">Scope ID <b>${esc(_sowIdFor(c.shareToken || c.id))}</b>
            <i>&middot;</i> Shared ${esc(_fmtDate(c.createdAt))}
            ${/* The date this page stops existing is the one fact on it the
                  reader has to act before, so it is the one thing here that
                  carries a colour. */ ''}
            <i>&middot;</i> <b class="cprev-exp">${expired ? 'Expired' : 'Expires'} ${
              esc(_fmtDate(c.expiresAt))}</b></p>
        </header>
        ${/* Expired, the page still reads here: it is your copy, and what
              it said is the thing you came back to check. The band above
              it carries the state, so the paper stays paper. */ ''}
        <div class="cprev-paper">${_renderCopyPaper(c)}</div>
      </div>
    </div>
  </div>`;
}

/* ── Download, per document and per section ──────────────────────────
   A document is a thing somebody wants a copy of, and until now the only
   way to get one was to open it and use the toolbar, or to start a pick
   flow and export the lot as a spreadsheet. Every row carries its own
   Download now, and the section's button offers the same menu for all of
   them at once.

   Which formats a document offers depends on what it is. A scope, a
   change order and a shared copy are documents with pictures in them, so
   they can come as paper, as data, or as the photographs on their own. A
   purchase order has no photographs — it is a list of materials and a
   price — so it offers two. Picking which ones to export is still here,
   at the foot of the menu, for the case neither "this one" nor "all of
   them" covers. */
let DOC_DL = null;
function docDlToggle(key){
  DOC_DL = (DOC_DL === key) ? null : key;
  if(typeof renderArtifact === 'function') renderArtifact();
  if(DOC_DL) setTimeout(() => document.addEventListener('click', _docDlClose, {once:true}), 0);
}
function _docDlClose(){ if(DOC_DL){ DOC_DL = null;
  if(typeof renderArtifact === 'function') renderArtifact(); } }
function docDlPick(kind, what){
  DOC_DL = null;
  if(typeof renderArtifact === 'function') renderArtifact();
  if(typeof toast === 'function') toast(_DL_SAID[kind] ? _DL_SAID[kind](what) : 'Downloading…');
}
const _DL_SAID = {
  print:  w => (w ? w + ' — sending to print' : 'Sending to print'),
  pdf:    w => (w ? w + ' downloading as PDF' : 'Downloading as PDF'),
  csv:    w => (w ? w + ' downloading as Excel' : 'Downloading as Excel'),
  photos: w => (w ? w + ' — photos downloading as ZIP' : 'Photos downloading as ZIP'),
};
/* `photos` is the count, or 0 for a document that has none. */
function _dlItems(photos, all){
  /* Print leads the single-document menu — it is the thing every document
     can do, and a settled one gaining an export should not cost it the
     action a draft has. It is not in the section menu: you print one
     document at a time, so "print all" promises something that cannot
     happen. */
  /* The words the toolbar uses. Shortened to "PDF" and "Excel" they
     read as formats to pick between rather than things that happen, and
     the row menu is now the only place some documents offer them. */
  const out = all ? [] : [['print', 'Print']];
  out.push(['pdf', all ? 'Download all as PDFs' : 'Download PDF'],
           ['csv', all ? 'Download all as Excel files' : 'Export (Excel)']);
  if(photos > 0) out.push(['photos', all
    ? `Download all ${photos} photos (ZIP)`
    : `Download ${photos} photo${photos === 1 ? '' : 's'} (ZIP)`]);
  return out;
}
const _EXP_LINK_ICON = '<path d="M9.9 14.1a4.2 4.2 0 0 0 6 0l3.3-3.3a4.2 4.2 0 1 0-6-6l-1.5 1.5"/>'
  + '<path d="M14.1 9.9a4.2 4.2 0 0 0-6 0l-3.3 3.3a4.2 4.2 0 1 0 6 6l1.5-1.5"/>';
/* The row's control: a link, because it sits in a row of data and a
   filled button there would read as the row's purpose.

   Copy link lives in here rather than as a chain beside the document's
   name. At 14px against a 14px bold name it was the smallest mark on the
   row and the easiest to miss, and it put an action in the middle of the
   row's facts — everything you can do to a document now hangs off the
   same end of the row, in one list. */
/* `printOnly` is the expired copy: the data behind it is not coming out
   of a document nobody can open. Paper and the link survive — the link
   because renewing it is the whole point of still having the row. */
function _dlRowHtml(key, photos, what, shareJs, extra, printOnly){
  const open = DOC_DL === key;
  const safe = esc(String(what || '')).replace(/'/g, "\\'");
  const items = (printOnly ? [['print', 'Print']] : _dlItems(photos, false)).map(([k, label]) =>
    `<button class="art-exp-it" role="menuitem"
      onclick="event.stopPropagation();docDlPick('${k}','${safe}')"
      >${_expIcon(k)}<span>${esc(label)}</span></button>`).join('')
    + (shareJs ? `<button class="art-exp-it" role="menuitem"
      onclick="event.stopPropagation();DOC_DL=null;${shareJs}"
      >${_expIcon('link')}<span>Copy link</span></button>` : '')
    /* Whatever else this particular row can do — for a shared copy, the
       way to see what the link opens without sending it. */
    + (extra || []).map(([k, label, js]) => `<button class="art-exp-it" role="menuitem"
      onclick="event.stopPropagation();DOC_DL=null;${js}"
      >${_expIcon(k)}<span>${esc(label)}</span></button>`).join('');
  return `<span class="doc-dl${open ? ' is-open' : ''}">
    <button type="button" class="doc-dl-b is-dots" aria-haspopup="menu" aria-expanded="${open}"
      title="What you can do with this document"
      aria-label="Actions for ${esc(what || 'this document')}"
      onclick="event.stopPropagation();docDlToggle('${esc(key)}')"
      ><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="2.6" r="1.5"/><circle
        cx="8" cy="8" r="1.5"/><circle cx="8" cy="13.4" r="1.5"/></svg></button>
    ${open ? `<div class="view-menu doc-dl-menu" role="menu" onclick="event.stopPropagation()">
      ${items}
    </div>` : ''}
  </span>`;
}
/* One action, so no menu: the word itself is the control. */
function _dlPrintHtml(what){
  return `<button type="button" class="doc-dl-b is-one"
    title="Print this document" aria-label="Print ${esc(what || 'this document')}"
    onclick="event.stopPropagation();docDlPrint('${esc(String(what || '')).replace(/'/g, "\\'")}')"
    ><i>Print</i></button>`;
}
function docDlPrint(what){
  if(typeof toast === 'function') toast((what ? what + ' — ' : '') + 'sending to print');
}
/* The section's control: the same menu for everything in the section,
   plus the way into picking. */
/* The section's menu offers the formats and nothing else. Picking rows
   by hand was a second way to do what Download all already does, and it
   turned a two-click action into a mode you had to leave. */
function _dlAllHtml(key, photos){
  const open = DOC_DL === key;
  return `<span class="doc-dl is-all${open ? ' is-open' : ''}">
    <button type="button" class="hist-print-btn art-sec-act" aria-haspopup="menu"
      aria-expanded="${open}" title="Download every document in this section"
      onclick="event.stopPropagation();docDlToggle('${esc(key)}')"
      >${_expIcon('pdf')}Download all<svg viewBox="0 0 12 12" aria-hidden="true"
        ><path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.5"
          stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg></button>
    ${open ? `<div class="view-menu doc-dl-menu is-all" role="menu" onclick="event.stopPropagation()">
      ${_dlItems(photos, true).map(([k, label]) => `<button class="art-exp-it" role="menuitem"
        onclick="event.stopPropagation();docDlPick('${k}','')"
        >${_expIcon(k)}<span>${esc(label)}</span></button>`).join('')}
    </div>` : ''}
  </span>`;
}
/* A copy is settled the moment it is made — somebody has the link, and
   what is behind it does not move under them. So opening one opens the
   page, not an editor. */
function cpOpen(id){ return openCopy(id); }
// Deterministic 8-char hex "document ID" derived from any seed string.
// Not crypto — just a stable-looking identifier for the paper header
// (matches the visual language of internal doc numbers).
function _sowIdFor(seed){
  let h = 0; const s = String(seed || '');
  for(let i = 0; i < s.length; i++){ h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
  return 'SOW-' + Math.abs(h).toString(16).toUpperCase().padStart(8, '0').slice(0, 8);
}
// _renderHistoricalDoc — read-only view of a frozen version. Reuses
// _renderCopyPaper with a synthetic "no filters" copy so we don't
// duplicate the paper render logic. No filter strip, no Share button —
// only a back link, meta chip, and Print.
/* The document the job is running on, draft or approved. Everything
   else in the list is a record of something that was. */
function _docIsLive(v){
  const cur = (typeof _docCurrentVersion === 'function') ? _docCurrentVersion() : null;
  return !!(cur && v && cur.id === v.id);
}
/* The stamp across a document that is no longer in force. Outdated and
   Draft had it; Cancelled and Expired were only on the thumbnails, so
   the document itself gave nothing away until you read the pill. */
function _docWmHtml(mark){
  if(!mark) return '';
  return `<div class="doc-wm" aria-hidden="true">
    <svg viewBox="0 0 620 150" preserveAspectRatio="xMidYMid meet">
      <text x="310" y="104" text-anchor="middle" transform="rotate(-8 310 86)">${esc(mark)}</text>
    </svg>
  </div>`;
}
function _renderHistoricalDoc(v){
  const readOnlyCopy = {
    id:'hist_'+v.id,
    name: versionLabel(v),
    description:'',
    basedOnVersionId: v.id,
    createdAt: v.at,
    filters:{showAmounts:true, contractor:null, renterOnly:false},
    _isHistorical: true,
    /* A draft change order is the one document that shows a diff. Every
       other version is settled: its numbers ARE the scope as of that
       date, and there is nothing being proposed to strike against. */
    _coDraft: _docIsDraft(v),
    /* Opened from the Change orders pile: the page is the change, so it
       is cut to the tasks that change moved. Opened from Current or
       Outdated, the same version is a scope and prints whole. */
    _coIds: (DOC_AS_CO === String(v.id)) ? _docCoTaskIds(v) : null,
  };
  const _mark = _docMark(v, DOC_AS_CO === String(v.id));
  const _draft = _docIsDraft(v);
  return `<div class="copy-doc-wrap hist-doc-wrap is-${
    _docGround(v, DOC_AS_CO === String(v.id))}${_mark ? ' is-marked' : ''}">
    ${_docBarSet('closeHistorical()', (DOC_AS_CO === String(v.id)
      && typeof changeOrderLabel === 'function' && changeOrderLabel(v))
      || versionLabel(v), `
      ${/* The open document carries the same actions its row in the
            cabinet does, and by the same rule: a settled document prints
            and exports, a draft only prints. Neither shares — a link is
            a shared copy's own thing, made on purpose and with a date it
            stops working. */ ''}
      ${_artToolsHtml((typeof visibleTasks === 'function') ? visibleTasks() : TASKS)}
      ${_artPrintHtml()}
      ${_draft ? '' : _artExportHtml()}`)}
    <div class="copy-paper hist-paper">${_renderCopyPaper(readOnlyCopy)}</div>
    ${_docWmHtml(_mark)}
  </div>`;
}
function _renderCopyIndex(){
  // Legacy alias — used to be the sole index; now delegates to the
  // two-section artifact index so anything that still calls it works.
  return _renderArtifactIndex();
}

const COPY_PRICE_LABEL = {itemized:'Itemized pricing', blended:'Blended rate',
  total:'Total only', none:'No pricing'};
/* The unfiltered state reads as what it is — every contractor on the
   job — not as an audience the copy does not have. */
const COPY_SEND_LABEL = {internal:'All contractors', owner:'Owner', resident:'Resident'};
function _copySendLabel(f){
  /* "All contractors" — the same words the composer's own contractor
     filter uses for the same state. "Internal · all trades" named an
     audience the copy does not have (a shared copy is the one document
     that goes outside) and a dimension it is not filtered on. */
  if(!f.sendTo) return f.contractor ? f.contractor : 'All contractors';
  return COPY_SEND_LABEL[f.sendTo] || f.sendTo.replace(/^gc:/, '');
}
/* Who it is for and which contractor it is filtered to were two chips
   saying the same thing — "Apex Carpentry" followed by "Only Apex
   Carpentry". One fact, one chip. Status, flags and modifiers were not
   reported at all, so a copy cut down to one status looked unfiltered. */
function _cfLabels(list, map){
  return (list || []).map(k => ((map && map[k]) || {}).label || k);
}
function _cfJoin(list, many){
  if(!list.length) return '';
  return list.length > 2 ? list.length + ' ' + many : list.join(' \u00b7 ');
}
function _copyFilterSummary(copy){
  const f = copy.filters || {};
  const parts = [];
  const gcs = (f.gcs && f.gcs.length) ? f.gcs : (f.contractor ? [f.contractor] : []);
  parts.push(gcs.length ? _cfJoin(gcs, 'contractors') : _copySendLabel(f));
  const _ATT = (typeof ATT !== 'undefined') ? ATT : {};
  const sts = _cfLabels(f.statuses, (typeof STATUS !== 'undefined') ? STATUS : {});
  if(sts.length) parts.push(_cfJoin(sts, 'statuses'));
  const fls = _cfLabels(f.flags, Object.assign({}, _ATT,
    (typeof FLAGS !== 'undefined') ? FLAGS : {}));
  if(fls.length) parts.push(_cfJoin(fls, 'flags'));
  const _mm = {};
  if(typeof PROJECT_MODS !== 'undefined') PROJECT_MODS.forEach(m => { _mm[m.id] = m; });
  const mds = _cfLabels(f.mods, Object.assign({}, _ATT, _mm));
  if(mds.length) parts.push(_cfJoin(mds, 'modifiers'));
  parts.push(COPY_PRICE_LABEL[f.pricing]
    || (f.showAmounts === false ? 'No pricing' : 'Itemized pricing'));
  /* Only worth saying when a modifier filter is not already saying it. */
  if(!mds.length){
    if(f.renterOnly) parts.push('Resident-responsible only');
    if(f.includeRenter === false) parts.push('Resident-responsible hidden');
    if(f.includeDeferred === false) parts.push('Deferred hidden');
  }
  parts.push(f.onlyPhotos ? 'Photos only'
    : (f.includePhotos !== false ? 'Photos included' : 'Photos hidden'));
  return parts.filter(Boolean);
}

/* ── Kai's own date picker ────────────────────────────────────────────
   The field was a native <input type="date">, so the calendar that opened
   from it was the platform's: a grey macOS panel with a blue today, blue
   links and a blue selection — the one surface in this product nobody
   here has drawn, appearing at the moment somebody is setting the single
   date that decides whether a link works.

   This is the same month grid in Kai's own terms. The chosen day takes
   the accent, because it is the thing you picked; Today is white, the
   quietest way to say where you are; Clear is red, since it is the one
   action here that takes something away. Hover is white, like every
   other row you can point at on an ink surface. */
let KDATE_OPEN = null, KDATE_MON = null, _KD_SHARE_ID = null;
const _KD_DOW = ['S','M','T','W','T','F','S'];
function _kdParts(iso){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? {y:+m[1], m:+m[2] - 1, d:+m[3]} : null;
}
function _kdIso(y, m, d){
  return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
function _kdMonthLabel(y, m){
  return new Date(y, m, 1).toLocaleDateString('en-US', {month:'long', year:'numeric'});
}
function kdOpen(id, iso){
  if(KDATE_OPEN === id){ return kdClose(); }
  KDATE_OPEN = id;
  const p = _kdParts(iso) || _kdParts(_todayIso());
  KDATE_MON = {y:p.y, m:p.m};
  _kdRepaint();
  setTimeout(() => document.addEventListener('click', _kdAway, {once:true}), 0);
}
function kdClose(){ KDATE_OPEN = null; _kdRepaint(); }
function _kdAway(){ if(KDATE_OPEN) kdClose(); }
function kdStep(n){
  if(!KDATE_MON) return;
  const d = new Date(KDATE_MON.y, KDATE_MON.m + n, 1);
  KDATE_MON = {y:d.getFullYear(), m:d.getMonth()};
  _kdRepaint();
}
/* Every picker on the page redraws itself through whatever owns it. The
   composer and the share modal each repaint their own panel, so the
   picker asks them rather than writing into the DOM behind their backs. */
function _kdRepaint(){
  if(typeof _cfRender === 'function' && typeof COPY_COMPOSE !== 'undefined' && COPY_COMPOSE) _cfRender();
  /* The share modal rebuilds itself through the function that opened it,
     and that function is the only thing that knows which copy it is on. */
  const sh = document.getElementById('copyShareModal');
  if(sh && sh.classList.contains('open') && _KD_SHARE_ID
     && typeof openCopyShare === 'function') openCopyShare(_KD_SHARE_ID);
}
function _kdHtml(id, iso, onPick, cls){
  const open = KDATE_OPEN === id;
  const sel = _kdParts(iso);
  const today = _kdParts(_todayIso());
  let grid = '';
  if(open && KDATE_MON){
    const {y, m} = KDATE_MON;
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for(let i = 0; i < first; i++) cells.push('<span class="kd-d is-pad"></span>');
    for(let d = 1; d <= days; d++){
      const v = _kdIso(y, m, d);
      const isSel = sel && sel.y === y && sel.m === m && sel.d === d;
      const isTod = today.y === y && today.m === m && today.d === d;
      cells.push(`<button type="button" class="kd-d${isSel ? ' is-sel' : ''}${
        isTod ? ' is-today' : ''}" onclick="event.stopPropagation();${
        onPick.replace('__V__', "'" + v + "'")};kdClose()">${d}</button>`);
    }
    grid = `<div class="kd-pop" onclick="event.stopPropagation()">
      <div class="kd-hd">
        <span class="kd-mon">${esc(_kdMonthLabel(y, m))}</span>
        <span class="kd-nav">
          <button type="button" class="kd-arw" aria-label="Previous month"
            onclick="event.stopPropagation();kdStep(-1)"
            ><svg viewBox="0 0 12 12"><path d="M7.5 2L3.5 6l4 4"/></svg></button>
          <button type="button" class="kd-arw" aria-label="Next month"
            onclick="event.stopPropagation();kdStep(1)"
            ><svg viewBox="0 0 12 12"><path d="M4.5 2l4 4-4 4"/></svg></button>
        </span>
      </div>
      <div class="kd-dow">${_KD_DOW.map(x => `<span>${x}</span>`).join('')}</div>
      <div class="kd-grid">${cells.join('')}</div>
      <div class="kd-foot">
        <button type="button" class="kd-clear" onclick="event.stopPropagation();${
          onPick.replace('__V__', "''")};kdClose()">Clear</button>
        <button type="button" class="kd-today" onclick="event.stopPropagation();${
          onPick.replace('__V__', "'" + _todayIso() + "'")};kdClose()">Today</button>
      </div>
    </div>`;
  }
  return `<span class="kd${open ? ' is-open' : ''}${cls ? ' ' + cls : ''}">
    <button type="button" class="kd-btn" aria-haspopup="dialog" aria-expanded="${open}"
      onclick="event.stopPropagation();kdOpen('${esc(id)}','${esc(iso || '')}')"
      ><span class="kd-val">${iso ? esc(_fmtDate(iso)) : 'Pick a date'}</span
      ><svg class="kd-ico" viewBox="0 0 16 16" aria-hidden="true"
        ><rect x="2" y="3.2" width="12" height="10.3"/><path d="M2 6.4h12M5.3 1.8v2.6M10.7 1.8v2.6"/></svg></button>
    ${grid}
  </span>`;
}
function _fmtDate(iso){
  if(!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
}

function _renderCopyDoc(copy){
  const expired = copyIsExpired(copy);
  const ver = VERSIONS.find(v => v.id === copy.basedOnVersionId) || VERSIONS[0];
  // Filter strip — read-only summary of what the sender selected when
  // creating the copy. To change filters, the sender clicks the pencil
  // (Edit copy) which opens the create/edit modal. Rendering as plain
  // text (no checkboxes / no dropdown) makes it obvious the doc below
  // reflects a decision that's already been made.
  const filterItems = _copyFilterSummary(copy);
  /* A row of chips and a line of provenance, stacked over the page they
     describe, was a second document above the document. The recipe is
     one mark in the bar now — a count you can read at a glance and a
     list you can ask for — and clicking it goes where you would go to
     change it. Parent and expiry live in Share, which is where somebody
     goes when either one matters. */
  /* The chip this built now lives as the band under the bar. */
  const expiredBanner = expired ? `<div class="copy-expired-banner">
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="5"/><path d="M7 4v3.5l2 1.2"/></svg>
    <span><b>This share link expired</b> on ${_fmtDate(copy.expiresAt)}. Recipients can no longer view this copy — edit it to set a new date.</span>
  </div>` : '';
  const paper = _renderCopyPaper(copy);
  const _F = copy.filters || {};
  const _photoCls = (_F.onlyPhotos ? ' is-onlyphotos'
    : (_F.includePhotos === false ? ' is-nophotos' : ''));
  return `<div class="copy-doc-wrap is-ink${_photoCls}${expired ? ' is-marked' : ''}">
    ${_docWmHtml(expired ? 'EXPIRED' : '')}
    ${expiredBanner}
    ${_docBarSet('closeCopy()', (copy && copy.name) || 'Shared copy', `
      ${/* The same four actions the copy's row offers, in the same words.
            A document and its row disagreeing about what can be done to
            it makes one of them look like the real one. */ ''}
      ${_artToolsHtml((typeof visibleTasks === 'function') ? visibleTasks() : TASKS)}
      ${/* The recipe was a chip in the bar AND a band under it, which is
            one fact stated twice. The band says it in full and is itself
            the way to change it, so the chip goes. */ ''}
      ${_artPrintHtml()}
      ${/* The copy's own photo count, not the scope's: this document
            carries the pictures its filters kept, and offering 35 from a
            copy that holds 15 is a different document's number. */ ''}
      ${expired ? '' : _artExportHtml(_dlItems(
        (typeof _copyPhotoCount === 'function') ? _copyPhotoCount(copy) : 0, false).slice(1))}
      ${/* An expired link copies to nothing, and the copy's row already
            drops it. The two have to agree, or one of them looks like
            the real one. */ ''}
      ${expired ? '' : `<button class="copy-share-btn" onclick="cpCopyLink('${copy.id}')"
        title="Copy the link to this copy">
        ${_expIcon('link')}Copy link
      </button>`}
      <button class="copy-share-btn" onclick="cpPreviewOpen('${copy.id}')"
        title="See what the person with the link sees">
        ${_expIcon('eye')}Preview as recipient
      </button>`)}
    ${/* The creator's side of the glass: what this copy was cut down to,
          what was edited for it, and when its link stops working. None
          of it travels with the copy. */ ''}
    <div class="cprev-set${expired ? ' is-gone' : ''}">
      <button type="button" class="cprev-set-l" onclick="openEditCopy('${esc(copy.id)}')"
        title="Change what this copy shows">
        <span class="cprev-set-k">What this copy includes</span>
        <span class="cprev-set-v">${filterItems.map(x => `<i>${esc(x)}</i>`).join('<b>\u00b7</b>')}</span>
      </button>
      ${(() => {
        const n = Object.keys((copy && copy.lineAmt) || {}).length;
        return n ? `<div class="cprev-set-m">
          <span class="cprev-set-k">Edited for this copy</span>
          <span class="cprev-set-v">${n} line item${n === 1 ? '' : 's'}</span>
        </div>` : '';
      })()}
      <div class="cprev-set-r">
        <span class="cprev-set-k">${expired ? 'Expired' : 'Link expires'}</span>
        <span class="cprev-set-d">${esc(_fmtDate(copy.expiresAt))}</span>
      </div>
    </div>
    <div class="copy-paper">${paper}</div>
  </div>`;
}

/* ── The artifact, as a document ──────────────────────────────────────
   Two jobs that used to fight each other. It has to read as a record
   somebody can print and send — so the header states who, what and how
   much, and every task carries the id, status, description, products and
   photos that a contractor needs to work from. And it has to be a way
   back into the work — so every group and every task on it opens the
   thing it names in the Editor. A document you can only read is a dead
   end at exactly the moment somebody spots the line they want to fix.

   The line items come from _pgdTaskLines, the same resolver the editor's
   task tables use, so the document and the page it was printed from can
   never disagree about what is in the scope. */
/* Which tasks are showing their line items. Collapsed by default: the
   document's job on first read is to say what the scope is and what it
   costs, and that is the task band. The lines are what you open when a
   number needs checking. */
const ART_OPEN = new Set();
function artToggle(code){
  ART_OPEN.has(code) ? ART_OPEN.delete(code) : ART_OPEN.add(code);
  if(typeof renderArtifact === 'function') renderArtifact();
}
/* What the photo rail is showing. Clicking a band selects it and filters
   the rail; it no longer teleports you out of the document, because a row
   that leaves on any click is a row you can't point at. The arrow on the
   name is what leaves. */
let ART_SEL = {kind:'all', key:null};
let ART_RAIL = true;
/* Two thumb sizes, and a column the reader sets the width of. The grid
   is auto-fill, so the number of columns falls out of the width rather
   than being chosen for them: a wider panel simply fits more. */
let ART_PH_BIG = false;
function artPhSize(big){
  ART_PH_BIG = !!big;
  document.body.classList.toggle('ph-big', ART_PH_BIG);
  if(typeof window.__phClamp === 'function') window.__phClamp();
  document.querySelectorAll('.art-ph-size button').forEach(b =>
    b.setAttribute('aria-pressed', String((b.dataset.sz === 'big') === ART_PH_BIG)));
}
function artSelect(kind, key){
  ART_SEL = (ART_SEL.kind === kind && ART_SEL.key === key) ? {kind:'all', key:null} : {kind, key};
  /* The flag the dimming hangs off. Only a task selection steps the rest
     of the document back — a group selection is already a whole band of
     the page and dimming around it would dim most of it. */
  document.body.classList.toggle('art-has-sel', ART_SEL.kind === 'task');
  if(typeof renderArtifact === 'function') renderArtifact();
  renderPhotoCol();
}
function artRailToggle(){
  ART_RAIL = !ART_RAIL;
  renderPhotoCol();
}
/* The rail reads the real photo records, not a count — so a tile can say
   which walk it came from, who took it and how, which is what the editor's
   reel says and what a reader asks of a photograph. */
function _artRoomsOf(tasks){
  const out = [];
  (tasks || []).forEach(t => { if(t.room && out.indexOf(t.room) === -1) out.push(t.room); });
  return out;
}
/* When a shot landed, for the hover overlay. More precise than the caption
   under the tile — that one answers "which day am I looking at" across a
   grid, this one is about the single photo under the cursor, so it carries
   the time as well. Falls back to the walk's date for anything that came in
   with a walk rather than through the manager. */
function _photoWhenLbl(p, walk){
  if(p && p.addedAt){
    const d = new Date(p.addedAt);
    const t = d.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'})
      .replace(/\s?([AP])M$/i, (m, a) => a.toLowerCase());
    return d.toLocaleDateString('en-US', {month:'short', day:'numeric'}) + ' · ' + t;
  }
  return (walk && walk.date) ? walk.date : '';
}
function _artPhotosFor(tasks, opts){
  const o = opts || {};
  const codes = (tasks || []).map(t => t.code);
  let list = (typeof PHOTOS !== 'undefined' ? PHOTOS : []).filter(p =>
    (p.kind === 'task' && codes.indexOf(p.task) !== -1) ||
    (p.kind !== 'task' && _artRoomsOf(tasks).indexOf(p.room) !== -1));
  if(o.task) list = list.filter(p => p.kind === 'task' && p.task === o.task);
  if(o.room) list = list.filter(p => p.room === o.room);
  if(o.notTask) list = list.filter(p => !(p.kind === 'task' && p.task === o.notTask));
  return (typeof _pmSortNewest === 'function') ? _pmSortNewest(list) : list;
}
/* A tile in the rail. Same information the reel's tiles carry — the tag
   that says what it is of, and on hover the walk, who captured it and the
   mark for how. */
function _artTileHtml(p){
  const bg = (typeof _photoBg === 'function') ? _photoBg(p, p.id || 0) : 'var(--sunken)';
  const walk = (p.walk && typeof walkFor === 'function') ? walkFor(p.walk) : null;
  const taskName = (p.kind === 'task' && p.task && typeof TASKS !== 'undefined')
    ? ((TASKS.find(x => x.code === p.task) || {}).name || p.task) : null;
  const clip = v => String(v).length > 18 ? String(v).slice(0, 17) + '…' : String(v);
  const tag = p.kind === 'group' ? (p.room || 'Group')
            : p.kind === 'task'  ? clip(taskName || 'Task') : 'Property';
  const isVideo = p.source === 'video' || p._v2gAt != null;
  const isUp = p.source === 'uploaded';
  const verb = isVideo ? 'Video image still' : isUp ? 'Uploaded' : 'Captured';
  void verb;   // the glyph says it; the row carries the date instead
  const whenLbl = _photoWhenLbl(p, walk);
  const srcIcon = `<svg class="pgd-photo-src${isVideo ? ' is-video' : ''}" viewBox="0 0 16 16" aria-hidden="true">${
      isVideo ? `<rect x="1.4" y="4" width="9" height="8"/><path d="M10.4 6.8l4.2-2v6.4l-4.2-2"/>`
    : isUp    ? `<path d="M8 10.5V2.8M5.2 5.6L8 2.8l2.8 2.8"/><path d="M2.6 9.8v3.4h10.8V9.8"/>`
    :           `<path d="M2.4 5.4h2.4l1-1.6h4.4l1 1.6h2.4v7.4H2.4z"/><circle cx="8" cy="8.9" r="2.1"/>`}</svg>`;
  return `<figure class="art-railfig" tabindex="0">
    <span class="art-railph" style="background:${bg}">
      <span class="pgd-photo-groupbadge">${esc(tag)}</span>
      <span class="pgd-photo-meta">
        ${walk ? `<span class="pgd-photo-meta-row"><span class="pgd-photo-meta-walk">${esc(walk.short || walk.label)}</span></span>` : ''}
        <span class="pgd-photo-meta-row">
          <span class="pgd-photo-meta-by">${
            [whenLbl ? esc(whenLbl) : '', p.by ? esc(p.by) : ''].filter(Boolean).join(' &middot; ')
          }</span>
          ${srcIcon}
        </span>
      </span>
    </span>
  </figure>`;
}
function _artModRoll(lines){
  const seen = [];
  lines.forEach(l => (l.p.mods || []).forEach(k => { if(seen.indexOf(k) === -1) seen.push(k); }));
  if(!seen.length) return '<span class="art-muted">\u2014</span>';
  const lbl = k => {
    const m = (typeof PROJECT_MODS !== 'undefined') ? PROJECT_MODS.find(x => x.id === k) : null;
    return m ? m.label : k;
  };
  return `<span class="art-mod">${esc(lbl(seen[0]))}</span>${
    seen.length > 1 ? `<span class="art-mod is-more">+${seen.length - 1}</span>` : ''}`;
}
/* Which trade each company works. In the product this comes off the
   contractor record; here it is a map so the document can group by it. */
const GC_TRADE = {
  'Apex Carpentry':'Carpentry', 'FloorWorks':'Flooring', 'BrightElectric':'Electrical',
  'ProPlumb':'Plumbing', 'Stone Bros':'Stone & tile',
};
function artTradeOf(gc){ return GC_TRADE[gc] || 'General'; }
let ART_TRADE = '';
function artSetTrade(v){
  ART_TRADE = v || '';
  if(typeof renderArtifact === 'function') renderArtifact();
  renderPhotoCol();
}
/* Scrolls rather than filters: the group is still in the document, you
   just want to be looking at it. */
/* Measured against the container rather than walked up offsetParent: the
   bands are table rows, whose offsetParent chain stops at the table, so
   the walk returned a top that was short by the whole document above it. */
function _artScrollTo(el, pad){
  const wb = document.getElementById('workBody');
  if(!wb || !el) return false;
  const r = el.getBoundingClientRect(), w = wb.getBoundingClientRect();
  wb.scrollTo({top: Math.max(0, wb.scrollTop + (r.top - w.top) - (pad || 8)), behavior:'smooth'});
  return true;
}
function artJumpTo(room){
  if(!room) return;
  const band = [...document.querySelectorAll('tr.art-grp')]
    .find(r => (r.querySelector('.art-grp-room') || {}).textContent === room);
  _artScrollTo(band, 8);
  const sel = document.getElementById('artJump');
  if(sel) sel.value = '';
}
/* ── The rail navigates the document ──────────────────────────────────
   The scope navigator lists every group and task already, so picking one
   should move the document the way it moves the editor. Scrolling the
   document by hand still works; this adds a way to aim it. Deferred a
   frame so it runs after the render the selection triggered — the block
   does not exist yet at the moment the click is handled. */
function artFollowSelection(){
  if(typeof workMode === 'undefined' || workMode !== 'artifact') return;
  /* Two frames: the first lets the re-render paint, the second lets the
     document lay out, and only then do the rows have a position to
     measure. One frame landed while the paper was still empty. */
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if(typeof selId !== 'undefined' && selId){
      const el = document.querySelector('[data-doc-task="' + selId + '"]');
      /* Up to the task's own row rather than its detail block, so the
         name and status land under the top edge, not above it. */
      if(el && _artScrollTo(el.closest('tr') || el, 56)) return;
    }
    if(typeof selGroupKey !== 'undefined' && selGroupKey){
      const band = [...document.querySelectorAll('tr.art-grp')]
        .find(r => (r.querySelector('.art-grp-room') || {}).textContent === selGroupKey);
      if(band) _artScrollTo(band, 8);
    }
  }));
}
/* The row menus are hover-only by default — one per task and group, and
   showing them all at once is a column of dots down the rail. The gear
   pins them open for anyone who would rather see the handles. */
let SB_ROWMENUS = false;
function sbRowMenusToggle(){
  SB_ROWMENUS = !SB_ROWMENUS;
  document.body.classList.toggle('sb-rowmenus', SB_ROWMENUS);
  if(typeof renderSidebar === 'function') renderSidebar();
  if(typeof renderStateBar === 'function') renderStateBar();
}
function artGoGroup(room){
  openCopyId = null; openHistoricalId = null;
  workMode = 'shop';
  if(typeof selectGroup === 'function') selectGroup(room);
  setWorkMode('shop');
}
/* Opening a task from the document is the same journey as opening one of
   its lines, minus the line — so it takes the same route: the editor comes
   up beside the document rather than replacing it, and lands at the top of
   the task rather than wherever the pane was last scrolled to. It used to
   close the document to make room, which meant acting on what you were
   reading cost you the thing you were reading. */
function artGoTask(id){
  docToEditor(id, null);
}
/* A band is a group, so it opens the group page — the same split, the same
   landing at the top. The photo rail still follows the band as it always
   did: selecting it is what the document does with a group, and opening it
   in the editor is what you wanted to do next. */
/* The photo count opens the pictures beside the rows rather than instead
   of them: Media comes up as the other pane, scoped to this group. The
   gallery's scope follows the rail selection like every other panel, so
   pointing it at a group means selecting that group — which also moves
   the editor from the scope page to the group's own. That is where you
   were heading anyway: you clicked this group's photos. */
/* The group's census: what it holds and what has been gathered about it.
   Written once and used on the scope page's band and on the group's own
   header — two places that describe the same group, which is exactly how
   two descriptions of one thing drift apart. The money is left to each
   caller, because the band carries it inline and the page gives it a
   figure of its own on the right. */
/* A group's floor area, from the room's measurements. Unmeasured rooms
   return nothing rather than a stub figure, the same rule the Models
   rollups follow. */
function grpSqft(room){
  try { const d = (typeof ROOM_DIMS !== 'undefined') ? ROOM_DIMS[room] : null; return d ? d.w * d.l : 0; }
  catch(e){ return 0; }
}
function grpSqftLabel(room){ const n = grpSqft(room); return n ? n.toLocaleString() + ' sqft' : ''; }
/* The group's own record: its Kai ID and the definition it carries from
   the group library. Placeholder copy for the demo. */
const GROUP_INFO = {
  'Kitchen':      {code:'A7E41C02', desc:'Cooking and food prep area, including the pantry'},
  'Living Room':  {code:'D3B07936', desc:'Area other than Family Room'},
  'Primary Bath': {code:'B91E5D20', desc:'Full bath attached to the primary bedroom'},
  'Bathroom':     {code:'C2C8F417', desc:'Full or half bath not attached to the primary bedroom'},
  'Primary Bed':  {code:'E5D2A903', desc:'Largest bedroom, usually with its own bath'},
  'Bedroom 2':    {code:'F6F19C84', desc:'Secondary bedroom'},
  'Garage':       {code:'04A0E71B', desc:'Attached or detached vehicle storage'},
};
function grpInfo(room){
  if(GROUP_INFO[room]) return GROUP_INFO[room];
  let h = 2166136261; for(const c of String(room)){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return {code: h.toString(16).toUpperCase().padStart(8, '0').slice(0, 8), desc:''};
}
/* One status for the group, read from its tasks: Draft until the scope is
   approved, then how far the work has got. */
function grpStatusMeta(items){
  const mode = (typeof PROJ_MODE !== 'undefined') ? PROJ_MODE : 'draft';
  const S = (typeof STATUS !== 'undefined') ? STATUS : {};
  if(mode !== 'work' && mode !== 'closeout' && mode !== 'closeout-approved') return {label:'Draft', cls:'s-ready'};
  const metas = (items || []).map(t => (typeof _pgdRowStatusMeta === 'function') ? _pgdRowStatusMeta(t) : null).filter(Boolean);
  if(metas.length && S.complete && metas.every(m => m === S.complete)) return S.complete;
  if(S.in_progress && metas.some(m => m !== S.not_started)) return S.in_progress;
  return S.not_started || {label:'Not started', cls:'s-notstarted'};
}
function pgdGroupRollupHtml(room, nTasks, amount){
  const key = String(room).replace(/'/g, "\\'");
  const ph = (typeof PHOTOS !== 'undefined')
    ? PHOTOS.filter(p => p.room === room && (p.kind === 'group' || p.kind === 'task')).length : 0;
  const nt = (typeof groupNotesForRoom === 'function') ? groupNotesForRoom(room).length : 0;
  const bits = [`<span>${nTasks} ${nTasks === 1 ? 'task' : 'tasks'}</span>`];
  if(ph) bits.push(`<button type="button" class="pgd-scope-grp-notes"
    onclick="event.stopPropagation();scopeGroupToMedia('${key}')"
    title="Open ${esc(room)} photos in Media">${ph} ${ph === 1 ? 'photo' : 'photos'}</button>`);
  if(nt) bits.push(`<button type="button" class="pgd-scope-grp-notes"
    onclick="event.stopPropagation();openGroupDrawer('${key}','notes')"
    title="Read ${nt} note${nt === 1 ? '' : 's'} on ${esc(room)}">${nt} ${nt === 1 ? 'note' : 'notes'}</button>`);
  /* The amount closes the line, in ink, as it does on the scope page's
     bands — the counts describe the group, the total is what it costs. */
  const _sq = grpSqftLabel(room); if(_sq) bits.push(`<span>${_sq}</span>`);
  if(amount) bits.push(`<b class="pgd-scope-grp-amt">${amount}</b>`);
  return `<div class="pgd-grp-rollup">${bits.join('<span class="sep">&middot;</span>')}</div>`;
}
/* A task's photos, beside the table rather than instead of it. Selecting
   the task is what points the gallery at it — the gallery's scope follows
   the rail like every other panel — and the editor lands on that task's
   own page, which is where you were going if you were counting its
   pictures. */
function taskToMedia(id){
  pmPin({scope:'task', taskId:id});
  const other = (workMode === 'pano') ? (splitMode || 'shop') : workMode;
  _setPair('pano', other);
  _applyWorkMode();
}
function scopeGroupToMedia(room){
  pmPin({scope:'group', room:room});
  const other = (workMode === 'pano') ? (splitMode || 'shop') : workMode;
  _setPair('pano', other);
  _applyWorkMode();
}
function docToEditorGroup(room){
  if(typeof artSelect === 'function') artSelect('group', room);
  _docJumpPid = null;
  const doc = (splitMode === 'artifact' || workMode === 'artifact') ? 'artifact' : (splitMode || workMode);
  if(typeof selectGroup === 'function') selectGroup(room);
  else { selGroupKey = room; selId = null; scopeView = false; }
  _setPair('shop', doc);
  _applyWorkMode();
  _docJumpApply();
}
/* ── A line in the document → that line in the editor ────────────────
   Reading the document is where you notice something is wrong, and the
   fix is three navigations away: find the tab, find the task, find the
   line. The row you are already pointing at knows all three.

   The editor opens BESIDE the document rather than replacing it — you
   were reading something, and taking it off screen to act on it means
   losing your place. _setPair sorts by pane order, which puts the editor
   on the inner side and leaves the document where it was. The pair stays
   until the editor's own pane control closes it. */
/* Open a task at its top, wherever the editor happens to be. Three things
   made this unreliable: the editor is not always #workBody (in a split it
   is whichever pane it landed in), the pane that actually scrolls is not
   always the pane element (the card stack can carry its own scroller),
   and the pane is rebuilt and then scrolled again by its own render — so
   setting the top once on the next frame lost the race and the task
   opened part-way down itself, or at the foot of the last one. Every
   vertical scroller inside the editor is taken to the top, and held
   there until the render settles. */
function _editorToTop(){
  let n = 0;
  const top = () => {
    const pane = (typeof _syncPaneOf === 'function' ? _syncPaneOf('shop') : null)
      || document.getElementById('workBody');
    if(pane){
      if(pane.scrollTop) pane.scrollTop = 0;
      pane.querySelectorAll('*').forEach(el => {
        if(!el.scrollTop) return;
        const cs = getComputedStyle(el);
        if(/auto|scroll/.test(cs.overflowY)) el.scrollTop = 0;
      });
    }
    if(++n < 12) requestAnimationFrame(top);
  };
  requestAnimationFrame(top);
}
let _docJumpPid = null;
function docToEditor(taskId, pid){
  _docJumpPid = pid || null;
  const doc = (splitMode === 'artifact' || workMode === 'artifact') ? 'artifact' : (splitMode || workMode);
  if(typeof selectTask === 'function') selectTask(taskId);
  else { selId = taskId; scopeView = false; selGroupKey = null; }
  _setPair('shop', doc);
  _applyWorkMode();
  _docJumpApply();
}
/* The row has to exist before it can be scrolled to, and the pane it
   lives in is rebuilt by the render above — so this waits for it rather
   than assuming one frame is enough. If it never turns up (a historical
   document naming a product the live scope no longer has) the task
   selection still happened, which is most of the journey. */
function _docJumpApply(){
  /* No line named, so the whole task is the target: the pane goes to its
     own top. A pane that keeps the scroll offset of the last task opens
     the new one halfway down itself. */
  if(!_docJumpPid){
    /* The editor is not always #workBody — in a split it is whichever
       pane it landed in — and that pane is rebuilt and then scrolled by
       its own render, so setting the top once on the next frame lost:
       the task opened part-way down itself. Held at the top until the
       render has settled. */
    _editorToTop();
    return;
  }
  let tries = 0;
  const go = () => {
    const sel = '[data-prod="' + (window.CSS && CSS.escape ? CSS.escape(String(_docJumpPid)) : _docJumpPid) + '"]';
    const el = document.querySelector(sel);
    if(!el){ if(++tries < 14){ requestAnimationFrame(go); return; } _docJumpPid = null; return; }
    const sc = _scrollParentOf(el);
    if(sc){
      const r = el.getBoundingClientRect(), sr = sc.getBoundingClientRect();
      /* To the top of the pane, not merely into view — she should not have
         to hunt for the row she just clicked. 14px of air above it so it
         doesn't read as cut off. */
      sc.scrollTop += (r.top - sr.top) - 14;
      /* The top of the pane is not always empty: the task's sticky note
         parks over it. Rather than hard-code what might be up there, ask
         the pane what is pinned to its own top edge and clear that much
         as well — a row delivered underneath a sticky header has not been
         delivered. Measured a frame later, because the pane was rebuilt
         by the render above and its sticky children have not settled. */
      requestAnimationFrame(() => {
        const sr2 = sc.getBoundingClientRect();
        let inset = 0;
        sc.querySelectorAll('*').forEach(n => {
          const cs = getComputedStyle(n);
          if(cs.position !== 'sticky' && cs.position !== 'fixed') return;
          const bb = n.getBoundingClientRect();
          if(bb.height > 8 && bb.top - sr2.top < 60 && bb.bottom > sr2.top + 2)
            inset = Math.max(inset, bb.bottom - sr2.top);
        });
        if(inset > 0) sc.scrollTop -= inset;
      });
    }else{
      el.scrollIntoView({block:'start'});
    }
    el.classList.add('is-jumped');
    setTimeout(() => el.classList.remove('is-jumped'), 1500);
    _docJumpPid = null;
  };
  requestAnimationFrame(go);
}
/* ── Panes in step ───────────────────────────────────────────────────
   The document drives. Scrolling it moves the rail, the media gallery and
   the editor to the same place, so a split is one view of one thing rather
   than two views that happen to be side by side.

   What travels between the panes is a POINTER — a group, and inside it a
   task — not a scroll offset. The document is a forty-task sheet, media has
   a section only where there are photos, the rail is an index: "60% down"
   means something different in each, and locking them by offset would drift
   immediately. Each pane is told WHICH THING, and renders that its own way.

   One direction, for now. The document is the thing being read, so it is
   the only thing that sets the pointer; nothing it moves can move it back,
   which is what makes this safe without an arbitration scheme. */
let SYNC_PANES = true;
let _syncLast = {room:null, code:null};
let _syncRaf = 0;

function _syncDocScroller(){
  /* Only the live scope drives the other panes. An outdated document
     describes a job that has since changed — a task it lists may have
     been revised, or removed, or may never have existed outside that
     version — so scrolling it must not walk the navigator, the editor
     and the media pane onto rows that no longer answer to it. An
     audience doc is a copy and opens on a layer of its own, so it does
     not drive anything either. */
  if(typeof openHistoricalId === 'undefined' || !openHistoricalId) return null;
  if(openHistoricalId !== currentVersionId) return null;
  /* A change order is read on the same version id as the scope it will
     change, so the version test alone let it through — and a change
     order lists only the tasks it touches, under figures the scope does
     not carry yet. Walking the navigator and the editor through it
     pointed them at a reading of the job that has not been agreed. */
  if(typeof DOC_AS_CO !== 'undefined' && DOC_AS_CO) return null;
  /* A shared copy opens on a layer of its own and is cut down by its own
     filters, so the rows it shows are a subset under amounts that may
     have been retyped for one reader. */
  if(typeof openCopyId !== 'undefined' && openCopyId) return null;
  if(typeof COPY_PREVIEW !== 'undefined' && COPY_PREVIEW) return null;
  const wrap = document.querySelector('.hist-doc-wrap');
  return wrap ? _scrollParentOf(wrap) : null;
}
/* The last band or row to have crossed a line a quarter of the way down
   the pane. Not the top edge — whatever is touching the top is the thing
   you have just finished reading, not the thing you are reading. */
function _syncReadDoc(sc){
  const sr = sc.getBoundingClientRect();
  const line = sr.top + Math.min(180, sr.height * 0.25);
  let room = null, code = null;
  /* The task's anchor is its expanded panel, not a row: the document's
     `tr.art-task` rows are the collapsed form and are hidden here, so
     spying on them found the groups and never a single task. */
  const nodes = sc.querySelectorAll('tr.art-grp, .atd');
  for(let i = 0; i < nodes.length; i++){
    const r = nodes[i];
    if(r.hidden) continue;
    if(r.getBoundingClientRect().top > line) break;
    if(r.classList.contains('art-grp')){
      const n = r.querySelector('.art-grp-room');
      if(n) room = n.textContent.trim();
      code = null;                   // a new band starts before its tasks
    }else{
      const id = r.querySelector('.atd-hd-id');
      if(id) code = id.textContent.trim();
    }
  }
  return {room, code};
}
/* Instant, never smooth: two smooth scrolls chasing each other is how a
   synced split starts to feel like seasickness. Clamped, so a follower
   that cannot reach the target sits at its own end rather than fighting. */
function _syncScrollTo(sc, el, pad){
  if(!sc || !el) return;
  const r = el.getBoundingClientRect(), sr = sc.getBoundingClientRect();
  const max = Math.max(0, sc.scrollHeight - sc.clientHeight);
  const to = Math.max(0, Math.min(sc.scrollTop + (r.top - sr.top) - (pad || 12), max));
  if(Math.abs(to - sc.scrollTop) > 1) sc.scrollTop = to;
}
function _syncPaneOf(mode){
  if(workMode === mode) return document.getElementById('workBody');
  if(splitMode === mode) return document.getElementById('workBodyB');
  return null;             // that tab is not on screen
}
function _esc1(v){ return (window.CSS && CSS.escape) ? CSS.escape(String(v)) : String(v); }

/* Group level only, and only when the editor is actually on screen. The
   editor is the one pane that REPLACES its content rather than scrolling,
   so following task by task would swap the card out from under someone
   mid-edit. Reading past a group is a context change; reading past a task
   is not. Opening a single task stays a click on the task in the document. */
/* The navigator is always there — it is not a pane — so where the reader
   is in the document has to move it whether or not anything else is
   open. This used to live inside the pane updater, which bails when none
   of the editor, the gallery or the floorplan is on screen: reading a
   document on its own left every group shut but the first, with the
   highlight landing on rows nobody could see. */
function _syncRailGroup(room){
  if(!room) return;
  /* The gallery's scope follows the rail selection, the same as every
     other panel — so moving to a group IS moving the selection, not a
     separate thing to do to it. One state change, and each open pane
     repaints itself from it. */
  selId = null; scopeView = false; selGroupKey = room;
  /* One group open at a time while reading. The navigator was leaving
     every group you had passed through expanded, so by the foot of the
     document it was a flat list of every task on the job and the group
     you were actually in had scrolled out of reach. */
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps && typeof groupTasks === 'function'){
    try {
      groupTasks(TASKS).forEach(g => {
        if(g.key === room) collapsedGrps.delete(g.key);
        else collapsedGrps.add(g.key);
      });
    } catch(e){ collapsedGrps.delete(room); }
  }
  if(typeof renderSidebar === 'function') renderSidebar();
  /* The band says where each pane is, and the group it names has just
     changed — without this the trail still read the group you started in. */
  if(typeof renderWorkNav === 'function') renderWorkNav();
}
/* The panes, where any of them are open. The selection has already moved
   — see _syncRailGroup — so this only repaints. */
function _syncGroupTo(room){
  const ed = _syncPaneOf('shop'), md = _syncPaneOf('pano'), fp = _syncPaneOf('floorplan');
  /* Where the floorplan was left. At scope level it is a grid of every
     room; opened into one, it is that room's plan. Reading past a group
     should move it along the level the reader chose rather than drop
     them out of the overview into a single room they never asked for —
     so the grid highlights the room's box and the room view opens the
     next room. The cards are the tell: only the overview draws them. */
  const fpGrid = !!fp && !!fp.querySelector('.fps-card');
  if((!ed && !md && !fp) || !room) return;        // nothing on screen to move
  if(ed) _renderPaneInto(ed, 'shop');
  if(md) _renderPaneInto(md, 'pano');
  if(fp){
    if(fpGrid) _syncFloorGrid(fp, room);
    else _renderPaneInto(fp, 'floorplan');
  }
}
/* The overview plan, holding its level: the room being read takes the
   same wash every other follower uses, and the grid scrolls to it. */
function _syncFloorGrid(pane, room){
  pane.querySelectorAll('.fps-card.is-reading').forEach(n => n.classList.remove('is-reading'));
  if(!room) return;
  const card = [...pane.querySelectorAll('.fps-card')].find(n =>
    ((n.querySelector('.fps-name') || {}).textContent || '').trim() === room);
  if(!card) return;
  card.classList.add('is-reading');
  _syncScrollTo(_scrollParentOf(card) || pane, card, 20);
}
/* The rail is an index, so it follows whether or not the editor is open —
   pointing at where you are is the whole of its job. */
function _syncRailTo(room, t){
  /* The editor's group page lists the same tasks, so the row you are
     reading is marked there too — the navigator said where you were and
     the pane between them said nothing. */
  _syncEditorTo(t);
  const sc = document.getElementById('sbScroll');
  if(!sc) return;
  let el = t ? sc.querySelector('.task[data-tid="' + _esc1(t.id) + '"]') : null;
  if(!el && room) el = sc.querySelector('.grp[data-grp="' + _esc1(room) + '"]');
  if(!el) return;
  sc.querySelectorAll('.is-reading').forEach(n => n.classList.remove('is-reading'));
  el.classList.add('is-reading');
  /* Clear of the group header, which is pinned to the top of the rail —
     delivering a task underneath it is not delivering it. Measured
     rather than assumed, because the header grows a line when the rail
     is narrow. */
  let pin = 0;
  sc.querySelectorAll('.grp-hdr').forEach(n => {
    if(getComputedStyle(n).position !== 'sticky') return;
    pin = Math.max(pin, n.getBoundingClientRect().height);
  });
  _syncScrollTo(sc, el, pin + 14);
}
/* The same mark, on the editor's own row for that task. Nothing is
   selected and nothing opens: this says where the reader is, which is
   what the navigator's highlight says one pane over. */
function _syncEditorTo(t){
  const pane = _syncPaneOf('shop');
  if(!pane) return;
  pane.querySelectorAll('.pgd-tk-row.is-reading')
    .forEach(n => n.classList.remove('is-reading'));
  if(!t) return;
  const row = pane.querySelector('.pgd-tk-row[data-tid="' + _esc1(t.id) + '"]');
  if(!row) return;
  row.classList.add('is-reading');
  const sc = _scrollParentOf(row) || pane;
  _syncScrollTo(sc, row, 60);
}
/* Media has a section only where there are photos, so the task may simply
   not be there. Fall back to its group; if that is missing too, hold
   position — a follower that jumps to the top because it could not find
   the target is worse than one that sits still. */
function _syncMediaTo(room, t){
  const pane = _syncPaneOf('pano');
  if(!pane) return;
  /* The gallery keys its sections by what it is scoped to: in the scope
     and group views a task is `t<id>`, but in a task view it is simply
     `task`, with that task's own group above it as `group`. Both spellings
     mean the same section, so both are tried. */
  const pick = keys => {
    for(const k of keys){
      const el = k && pane.querySelector('.pm-sec[data-k="' + _esc1(k) + '"]');
      if(el) return el;
    }
    return null;
  };
  const inTask = (typeof pmCtx !== 'undefined') && pmCtx && pmCtx.scope === 'task';
  const inGroup = (typeof pmCtx !== 'undefined') && pmCtx && pmCtx.scope === 'group';
  let el = t ? pick(['t' + t.id, (inTask && pmCtx.taskId === t.id) ? 'task' : null]) : null;
  if(!el && room) el = pick(['g' + room, (inGroup && pmCtx.room === room) ? 'group' : null]);
  /* The same mark the navigator and the editor carry for the same task,
     on the gallery's own section head. Scrolling the pane into place
     said which section was yours by position alone, which the moment you
     scrolled again was no longer true. */
  pane.querySelectorAll('.pm-sec.is-reading').forEach(n => n.classList.remove('is-reading'));
  if(!el) return;
  el.classList.add('is-reading');
  _syncScrollTo(_scrollParentOf(el) || pane, el, 14);
}
/* Picking a task anywhere — the rail, the document, a jump — brings its
   photos to the top of the media pane rather than filtering the gallery
   down to them. The group's own shots stay where they were, just above,
   so scrolling up is how you widen the view: the gallery keeps its shape
   and you keep your bearings inside it. */
function syncMediaToTask(id){
  if(!SYNC_PANES) return;
  const t = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.id === id) : null;
  if(!t) return;
  requestAnimationFrame(() => _syncMediaTo(t.room, t));
}
function _syncFromDoc(){
  const sc = _syncDocScroller();
  if(!sc) return;
  const f = _syncReadDoc(sc);
  if(f.room === _syncLast.room && f.code === _syncLast.code) return;   // move on change only
  const groupChanged = f.room !== _syncLast.room;
  _syncLast = f;
  const t = (f.code && typeof TASKS !== 'undefined')
    ? TASKS.find(x => x.code === f.code) : null;
  const room = f.room || (t ? t.room : null);
  if(!room) return;
  if(groupChanged){ _syncRailGroup(room); _syncGroupTo(room); }
  _syncRailTo(room, t);
  /* After a group change the media pane has just been rebuilt, so its
     sections have no layout yet — scroll it on the next frame. */
  if(groupChanged) requestAnimationFrame(() => _syncMediaTo(room, t));
  else _syncMediaTo(room, t);
}
/* Capture, because scroll does not bubble, and delegated because the
   document's pane is rebuilt on every render — a listener bound to the
   element would be thrown away with it. */
document.addEventListener('scroll', e => {
  if(!SYNC_PANES || _syncRaf) return;
  const sc = _syncDocScroller();
  if(!sc || e.target !== sc) return;
  _syncRaf = requestAnimationFrame(() => { _syncRaf = 0; _syncFromDoc(); });
}, true);

function _scrollParentOf(el){
  let n = el.parentElement;
  while(n && n !== document.body){
    const o = getComputedStyle(n).overflowY;
    if((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 4) return n;
    n = n.parentElement;
  }
  return null;
}
function artGoGroupClose(room){
  openCopyId = null; openHistoricalId = null;
  if(typeof selectGroup === 'function') selectGroup(room);
}

/* ── The expanded task, in full ───────────────────────────────────────
   A line-item table says what a task costs. It does not say what the
   crew is being asked to do, what the walk found, what is included, or
   who set the rate — and those are the questions a contractor opens a
   task to answer. This is that view.

   Fitted to one task first (KIT-79B1) so the shape can be settled before
   the rest follow. Everything the task record already knows comes from
   the record; the rest is written here per task until the capture and
   catalogue carry it. Nothing inside scrolls: a parts list you have to
   drag sideways is a parts list nobody reads. */
const ART_DETAIL = {
  'KIT-79B1': {
    trade: 'Carpentry',
    verb: 'Replace',
    todo: 'Demo existing upper and base cabinets and haul them away. Install new shaker fronts, soft-close hardware, and toe-kick. Verify the wall is plumb before hanging.',
    includes: 'haul away, hardware install, toe-kick',
    requires: 'install per manufacturer instructions; do not modify the countertop run without a Change Order.',
    found: 'Existing 14 LF of melamine uppers and bases, doors delaminating at the sink base. Wall is out of plumb 3/8 in. over 8 ft at the east run. No blocking behind the microwave cabinet.',
    shots: ['Condition', 'Condition'],
    rateSource: 'Apex Carpentry rate',
    laborUnit: 'per task',
    allowance: '$13,000.00',
    allowanceNote: 'in allowance',
    note: 'Blocking not included: none found behind the microwave cabinet (from capture).',
    mats: {
      /* No st: here any more. Ordered and Pending are where a purchase
         order has got to, which the scope of work does not report; the
         column they sat in is Modifier now. */
      'Arcadia White Shaker Stock Cabinet': {specs:'14 LF · white shaker · soft-close', by:'ABC Construction', sup:'The Home Depot'},
      'Soft-Close Hinge Set, Concealed':   {specs:'28 ct · concealed · 110°',          by:'ABC Construction', sup:'The Home Depot'},
      'Bar Pull, Matte Black 5 in.':       {specs:'24 ct · 5 in. · matte black',       by:'Owner',            sup:'The Home Depot'},
    },
  },
};
/* Only KIT-79B1 had an entry in ART_DETAIL, so only KIT-79B1 got the rich
   panel and every other task fell back to a strip of table rows — two
   layouts in one document for no reason the reader could see. The panel
   is the layout; this derives its content from the task itself, and the
   hand-written entry stays as an override for the one task that has a
   fuller story to tell. */
function _artModLabel(k){
  const m = (typeof PROJECT_MODS !== 'undefined') ? PROJECT_MODS.find(x => x.id === k) : null;
  return m ? m.label : k;
}
function _artDetailFor(t, lines){
  const hand = ART_DETAIL[t.code] || {};
  const mats = {};
  lines.filter(l => !l.lab).forEach(l => {
    const mods = (l.p && l.p.mods) || [];
    /* Brand only. The mods were landing here as well as in Purchased by
       and Status, so a resident-responsible item said so three times
       across one row. */
    const specs = (l.p && l.p.brand) ? String(l.p.brand) : '';
    mats[l.name] = Object.assign({
      specs: specs || '',
      /* Who buys it is the one procurement fact the line actually
         carries — a resident-responsible item is bought by the resident. */
      by: mods.indexOf('tenant') !== -1 ? 'Resident' : (t.gc || ''),
      sup: '',
    }, (hand.mats && hand.mats[l.name]) || {});
    /* Set after the merge, so the hand-written entry cannot put an order
       state back. Deferred and Resident Responsible are modifiers — what
       the line IS — not where a purchase order has got to. */
    mats[l.name].mods = mods.map(_artModLabel);
  });
  /* "Replace : quartz" is a verb and a choice; the verb belongs beside
     the name the way the hand-written one does. */
  const verb = hand.verb || (t.opt ? String(t.opt).split(':')[0].trim() : '');
  return Object.assign({
    trade: (typeof artTradeOf === 'function') ? artTradeOf(t.gc) : '',
    verb,
    todo: t.desc || t.opt || '',
    rateSource: t.gc ? t.gc + ' rate' : 'Scope rate',
    laborUnit: 'per task',
    allowance: '',
  }, hand, {mats});
}
/* What the recipient has typed into a copy, by task code. It lives
   beside the scope rather than in it: a bid is the other party's number,
   and nothing they type changes the task the job runs on. */
const COPY_BIDS = {};
function _cpCost(t){ return COPY_BIDS[t.code] || t.cost; }
/* ── Composing a shared copy ─────────────────────────────────────────
   While a copy is being made, its line amounts can be retyped and the
   Qty and Unit price columns can be dropped: what somebody is building
   here is a document for an outside reader, and the figures that reader
   should see are not always the ones the job runs on. Once the copy
   exists it is a record — nothing on it is editable, so all of this is
   live only inside the composer and is written onto the copy when it
   is created. The task total is never typed: it is the sum of its
   lines, so it follows whatever was entered above it. */
function _cpxLineKey(t, i){ return String((t && t.code) || '?') + '#' + i; }
function _cpxAmt(copy, t, i, fallback){
  const m = copy && copy.lineAmt;
  const v = m && m[_cpxLineKey(t, i)];
  return (v == null) ? fallback : v;
}
function _cpxEditing(copy){ return !!(copy && copy._preview && COPY_COMPOSE); }
/* Repainting after an edit, not after a filter change: the reader is
   somewhere in the middle of a long document and typing an amount must
   not throw them back to the masthead, and the panel beside the page has
   to redraw too so a dropped column's way back appears. */
function _cpxRefresh(){
  const host = document.getElementById('cfPreview');
  if(host){
    /* The pane scrolls, not the page inside it: keeping the position on
       the wrong element put every edit back at the top of the copy. */
    const sc = host.closest('.cmp-doc') || host;
    const y = sc.scrollTop;
    try { host.innerHTML = _renderCopyDoc(_cfDraftCopy()); } catch(e){ host.innerHTML = ''; }
    sc.scrollTop = y;
  }
  if(typeof _cfRender === 'function') _cfRender();
  _cpxRenderNotes();
}
/* What a task costs ON THIS COPY. Without this the group subtotals and
   the grand total went on reading the job's own figures while the task
   footers above them showed what was typed, and the document argued
   with itself. */
function _cpxTaskCost(copy, t){
  const m = copy && copy.lineAmt;
  const base = (typeof _cpCost === 'function') ? dollars(_cpCost(t)) : 0;
  if(!m || !Object.keys(m).length) return base;
  const lines = (typeof _pgdTaskLines === 'function') ? _pgdTaskLines(t) : [];
  if(!lines.length) return base;
  return lines.reduce((a, l, i) => {
    const v = m[_cpxLineKey(t, i)];
    return a + ((v == null) ? (l.amt || 0) : v);
  }, 0);
}
/* ── What you changed, and the way back ───────────────────────────────
   Typing over a figure on the page changed it silently: the number moved,
   the totals moved with it, and ten rows later there was no record of
   which figures you had touched or what they used to say. Each edit now
   posts a note beside the document — the line, the old figure, the new
   one — and the notes stay until they are dealt with. Two ways to deal
   with one: Cancel change puts the original figure back, the × keeps the
   change and clears the note off the page. */
function cpxSetLine(key, el){
  if(!_CF) return;
  const raw = String((el && el.value) || '').trim();
  const n = dollars(raw);
  _CF.lineAmt = _CF.lineAmt || {};
  _CF.notes = _CF.notes || [];
  const was = (el && el.getAttribute('data-cpx-was')) || '';
  const nm = (el && el.getAttribute('data-cpx-nm')) || 'This line';
  const i = _CF.notes.findIndex(x => x.key === key);
  if(!raw){
    /* Emptied: the line is back to the job's own figure, so the note
       that said otherwise goes with it. */
    if(i >= 0) _CF.notes.splice(i, 1);
  }else if(i >= 0){
    /* Edited again: one note per line, carrying the figure it started
       from rather than the one it passed through. */
    _CF.notes[i].to = _pgdFmtUnit(n);
  }else{
    _CF.notes.push({key, nm, from:was, to:_pgdFmtUnit(n)});
  }
  if(!raw) delete _CF.lineAmt[key]; else _CF.lineAmt[key] = n;
  const had = document.activeElement === el;
  /* Same shape as cpBid: the totals under this field have to move with
     it, and tearing the element out mid-event throws inside the
     browser's own handler, so the repaint waits for the cycle. */
  setTimeout(() => {
    _cpxRefresh();
    if(!had) return;
    const next = document.querySelector('[data-cpx="' + key + '"]');
    if(next){ next.focus(); try { next.setSelectionRange(next.value.length, next.value.length); } catch(e){} }
  }, 0);
}
function cpxUndoNote(key){
  if(!_CF) return;
  if(_CF.lineAmt) delete _CF.lineAmt[key];
  _CF.notes = (_CF.notes || []).filter(x => x.key !== key);
  _cpxRefresh();
  if(typeof toast === 'function') toast('Change cancelled');
}
let CPX_NOTE_OPEN = null;
function cpxNoteToggle(key){
  CPX_NOTE_OPEN = (CPX_NOTE_OPEN === key) ? null : key;
  _cpxRenderNotes();
}
function _cpxNotesHtml(){
  const list = (_CF && _CF.notes) || [];
  /* Taking a column out is an edit to the copy like any other, so it
     keeps its record in the same margin — and the way back is on the
     card, beside the page it changed, rather than in a row at the foot
     of the panel where the change cannot be seen. */
  const c = (_CF && _CF.cols) || {qty:true, up:true};
  const gone = [c.qty === false ? 'Qty' : '', c.up === false ? 'Unit price' : '']
    .filter(Boolean);
  const colCard = gone.length ? `<div class="cpx-note is-col">
    <span class="cpx-note-k">Column removed</span>
    <span class="cpx-note-row">
      <span class="cpx-note-nm">${esc(gone.join(' and '))}</span>
    </span>
    <div class="cpx-note-more is-shown">
      <button type="button" class="cpx-note-b" onclick="cpxRestoreCols()"
        >Put back</button>
    </div>
  </div>` : '';
  if(!list.length) return colCard;
  return colCard + list.map(nt => {
    const open = CPX_NOTE_OPEN === nt.key;
    return `<div class="cpx-note${open ? ' is-open' : ''}" data-key="${esc(nt.key)}"
    onmouseenter="cpxNoteHi('${esc(nt.key)}',true)"
    onmouseleave="cpxNoteHi('${esc(nt.key)}',false)">
    ${/* The whole card opens it. The chevron was a mark beside a button
          rather than part of one, so the one thing on the card that
          looks like a control was the one thing that did nothing. */ ''}
    <button type="button" class="cpx-note-hd" aria-expanded="${open}"
      onclick="cpxNoteToggle('${esc(nt.key)}');cpxNoteGo('${esc(nt.key)}')">
      <span class="cpx-note-k">Line item edit</span>
      <span class="cpx-note-row">
        <span class="cpx-note-nm">${esc(nt.nm)}</span>
        <span class="cpx-note-now">${esc(nt.to)}</span>
        <svg class="cpx-note-car" viewBox="0 0 12 12" aria-hidden="true"
          ><path d="M3 4.5l3 3 3-3"/></svg>
      </span>
    </button>
    <div class="cpx-note-more">
      <span class="cpx-note-fig"><s>${esc(nt.from)}</s> <i>&rarr;</i> <b>${esc(nt.to)}</b></span>
      <button type="button" class="cpx-note-b" onclick="cpxUndoNote('${esc(nt.key)}')"
        >Cancel change</button>
    </div>
  </div>`;
  }).join('');
}
function _cpxRenderNotes(){
  const host = document.getElementById('cfNotes');
  if(!host) return;
  host.innerHTML = _cpxNotesHtml();
  _cpxPlaceNotes();
}
/* Each card beside the line it is about. Pinned to the top of the pane
   they were a column of their own — the same cards, the same grid, in
   the same place however far down the page you had read — and nothing
   said which line any of them belonged to. Placed against their own
   row they scroll with the document, and position answers the
   question. */
function _cpxPlaceNotes(){
  const host = document.getElementById('cfNotes');
  const row  = host && host.closest('.cmp-doc-row');
  if(!host || !row) return;
  row.classList.toggle('has-notes', !!host.children.length);
  const top = row.getBoundingClientRect().top;
  const cards = [...host.children].map(card => {
    const key = card.getAttribute('data-key');
    const el  = key ? row.querySelector('[data-cpx="' + key.replace(/"/g, '') + '"]') : null;
    return {card, y: el ? (el.getBoundingClientRect().top - top - 8) : 0};
  }).sort((a, b) => a.y - b.y);
  /* Never above the page's top edge, and never on top of each other.
     The cards for lines the filters have taken off the page have no row
     to sit beside, so they fall to the top of the stack and queue there
     — which is also what happens when the filters leave no page at all.
     No floor clamp: pushing a card back up to fit inside a short
     document is what made them pile on one another. */
  const PAD = 18;
  let floor = PAD;
  cards.forEach(({card, y}) => {
    const at = Math.max(y, floor, PAD);
    card.style.top = at + 'px';
    floor = at + card.offsetHeight + 10;
  });
}
/* Which row a card is about, said by lighting it. */
function cpxNoteHi(key, on){
  const row = document.querySelector('.cmp-doc-row');
  if(!row) return;
  const el = row.querySelector('[data-cpx="' + String(key).replace(/"/g, '') + '"]');
  const tr = el && el.closest('tr');
  if(tr) tr.classList.toggle('is-linked', !!on);
}
/* Opening a card takes you to the line, so the figure on the card and
   the figure on the page are in front of you at once. */
function cpxNoteGo(key){
  const row = document.querySelector('.cmp-doc-row');
  if(!row) return;
  const el = row.querySelector('[data-cpx="' + String(key).replace(/"/g, '') + '"]');
  const tr = el && el.closest('tr');
  if(!tr) return;
  try { tr.scrollIntoView({block:'center', behavior:'smooth'}); } catch(e){ tr.scrollIntoView(); }
  tr.classList.add('is-linked');
  setTimeout(() => { if(!document.querySelector('.cpx-note:hover')) tr.classList.remove('is-linked'); }, 1400);
}
function cpxDropCol(which){
  if(!_CF) return;
  _CF.cols = _CF.cols || {qty:true, up:true};
  _CF.cols[which] = false;
  _cpxRefresh();
  if(typeof toast === 'function')
    toast((which === 'qty' ? 'Quantity' : 'Unit price') + ' column removed');
}
function cpxRestoreCols(){
  if(!_CF) return;
  _CF.cols = {qty:true, up:true};
  _cpxRefresh();
}
function _icoTrash(){
  return `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
    ><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.1a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L12 4M6.6 6.8v4.4M9.4 6.8v4.4"/></svg>`;
}
function cpBid(code, el){
  const raw = String((el && el.value) || '').trim();
  const n = dollars(raw);
  if(!raw || !n) delete COPY_BIDS[code];
  else COPY_BIDS[code] = _moneyStr(n);
  const had = document.activeElement === el;
  /* The totals above and below this field have to move with it, so the
     document repaints — and the cursor goes back where it was. The
     repaint waits for the change/blur cycle to finish: tearing out the
     element that is mid-event throws inside the browser's own handler. */
  setTimeout(() => {
    if(typeof renderArtifact === 'function') renderArtifact();
    if(!had) return;
    const next = document.querySelector('[data-bid="' + code + '"]');
    if(next){ next.focus(); try { next.setSelectionRange(next.value.length, next.value.length); } catch(e){} }
  }, 0);
}
function _artTaskDetailHtml(t, lines, showPricing, bid){
  const d = _artDetailFor(t, lines);
  const st = _artStatusFor(t);
  /* A line's amount as the copy states it: whatever was typed while the
     copy was being made, else the figure the job carries. Every total
     below reads through this, so retyping one line moves Materials,
     Labor and the task total with it and nothing on the sheet
     disagrees with anything else on it. */
  const _ed  = (bid && bid.edit) || null;
  const _amts = (bid && bid.amts) || null;
  const _cols = (bid && bid.cols) || {qty:true, up:true};
  const _key = i => String(t.code || '?') + '#' + i;
  const _amt = l => {
    const i = lines.indexOf(l);
    const v = _amts ? _amts[_key(i)] : null;
    return (v == null) ? (l.amt || 0) : v;
  };
  const parts = lines.filter(l => !l.lab);
  const labor = lines.filter(l => l.lab);
  const matTotal = parts.reduce((a, l) => a + _amt(l), 0);
  const labTotal = labor.reduce((a, l) => a + _amt(l), 0);
  /* One table, in the editor's order, so a line reads the same in the
     document as it does in the tool: who supplies it, what it is, how it
     is qualified, then the arithmetic.

     Labour is a line in it rather than a row of its own underneath. A
     product can carry its own labour, so splitting the two meant a task's
     install cost was reported away from the thing being installed — and
     the single summary line could only ever describe the first of them.

     Key specs and Purchased by are gone as columns: the brand now sits
     under the product name with the SKU, and who buys it was the modifier
     said a second time. */
  /* ── The proposal, against what was approved ──────────────────────
     Only inside a draft change order. Each changed line is two rows:
     the approved original struck through, then what is being asked for
     directly beneath it, tagged with what moved. A reader compares two
     adjacent rows instead of holding the old document in their head. */
  /* On the change order, and on the scope while the change is still
     pending: the scope is the document the job runs on, and a reader who
     cannot see what is being asked for has to go and find the change
     order to know what the line will say tomorrow. Struck above, asked
     for below, on both. */
  /* Never on an outdated version. Its numbers ARE the scope as of that
     date and whatever was pending then has since been decided, so a
     struck row or a pending bar on it describes a question that is no
     longer open. */
  const _old = (typeof _OLD_DOC !== 'undefined') && _OLD_DOC;
  /* Outdated kills the links; outdated OR approved kills the pending. */
  const _nop = (typeof _NO_PEND !== 'undefined') && _NO_PEND;
  const _cd = (!_nop && typeof coTaskDiff === 'function'
    && typeof taskHasAnyChangeOrder === 'function' && taskHasAnyChangeOrder(t))
    ? coTaskDiff(t) : null;
  const _ncol = 2 + (_cols.qty ? 1 : 0) + (_cols.up ? 1 : 0) + (showPricing ? 1 : 0);
  const _coSeen = {};
  /* Only the cell that moved is struck. A change order is almost never
     "this whole line is wrong" — it is a quantity, a unit price or the
     product itself — and striking the row end to end made the reader
     compare eight figures to find the one that changed. A line being
     removed outright has no counterpart, so there everything goes. */
  const _wasRow = (w, now, tag, src) => {
    const x = (a, b) => (!now || String(a == null ? '' : a) !== String(b == null ? '' : b))
      ? ' is-x' : '';
    /* The struck row carries the supplier's mark too. Without it the pair
       read as a line from somewhere else and the line it is being
       compared to, rather than one line before and after. */
    const mk = (src && !src.lab)
      ? _artSupHtml(src, (d.mats && d.mats[src.name]) || {})
      : '<span class="atd-ty is-gap" aria-hidden="true"></span>';
    return `<tr class="atd-was">
      <td class="m-prod${x(w.name, now && now.name)}"><span class="m-prod-in"
        >${mk}
        <span class="m-prod-nm"><b>${esc(w.name || '')}</b>${
          tag ? `<span class="m-sku co-tag is-was">${esc(tag)}</span>` : ''}</span></span></td>
      <td class="m-st"></td>
      ${_cols.qty ? `<td class="m-qty${x(w.qty, now && now.qty)}">${
        w.qty ? _pgdFmtQty(w.qty) : '—'}</td>` : ''}
      ${_cols.up ? `<td class="m-rate${x(w.up, now && now.up)}">${
        w.up ? _pgdFmtUnit(w.up) : '—'}</td>` : ''}
      ${showPricing ? `<td class="m-amt${x(w.amt, now && now.amt)}">${
        _pgdFmtUnit(w.amt || 0)}</td>` : ''}
    </tr>`;
  };
  const lineRows = lines.map(l => {
    const m = d.mats[l.name] || {};
    /* A labour line's sub-line is what it is labour ON — the one thing a
       row called "Labor" cannot say for itself. */
    const sub = l.lab
      ? (l.forProd ? 'for ' + l.forProd : '')
      : [m.specs, l.sku ? 'SKU ' + l.sku : ''].filter(Boolean).join(' · ');
    /* The supplier mark rides inside the Product cell, exactly as it does
       in the editor, so the document's columns are the editor's minus the
       two that belong to the task rather than the line: Contractor, which
       the panel header above already names, and the photo count, which a
       line does not have. */
    const _pid = (l.p && l.p.id) ? String(l.p.id) : '';
    /* The same occurrence numbering the snapshot used, so the nth
       duplicate labour line matches the nth, not the first. */
    let _ck = '', _c = null, _isAdd = false;
    if(_cd){
      _ck = _coLineKey(l);
      _coSeen[_ck] = (_coSeen[_ck] || 0) + 1;
      if(_coSeen[_ck] > 1) _ck += '#' + _coSeen[_ck];
      _c = _cd.changed.find(x => x.k === _ck) || null;
      _isAdd = _cd.added.some(x => x.k === _ck);
    }
    const _pre = _c ? _wasRow(_c.before, _c.after || l, '', l) : '';
    const _coCls = _c ? ' atd-now' : (_isAdd ? ' atd-now is-add' : '');
    const _coTag = _c ? _c.what.join(' · ') : (_isAdd ? 'Added' : '');
    const _go = _pid && !_old;
    return _pre + `<tr class="${_go ? 'atd-line' : ''}${_coCls}"${_go
      ? ` onclick="event.stopPropagation();docToEditor(${t.id},'${esc(_pid)}')"`
        + ` title="Open this line in the editor"` : ''}>
      <td class="m-prod"><span class="m-prod-in">${l.lab
          /* No LABOR tag. The row is named Labor; the tag beside it said
             the same word twice. An empty slot keeps every product name
             on one left edge. */
          ? '<span class="atd-ty is-gap" aria-hidden="true"></span>'
          : _artSupHtml(l, m)}<span class="m-prod-nm"><b>${esc(l.name)}</b>${
          _oosLineHtml(t, l)}${
          _coTag ? `<span class="m-sku co-tag">${esc(_coTag)}</span>` : ''}${
          sub ? `<span class="m-sku">${esc(sub)}</span>` : ''}</span></span></td>
      <td class="m-st">${(m.mods || []).map(x => `<span class="task-mod art-m-mod">${esc(x)}</span>`).join('')}</td>
      ${_cols.qty ? `<td class="m-qty">${l.qty ? _pgdFmtQty(l.qty) : '—'}</td>` : ''}
      ${_cols.up ? `<td class="m-rate">${l.up ? _pgdFmtUnit(l.up) : '—'}</td>` : ''}
      ${showPricing ? `<td class="m-amt">${_ed
        ? `<input class="atd-bid atd-lin${
            (_amts && _amts[_key(lines.indexOf(l))] != null) ? ' is-edited' : ''
            }" type="text" inputmode="decimal"
            data-cpx="${esc(_key(lines.indexOf(l)))}"
            data-cpx-nm="${esc(l.name)}"
            data-cpx-was="${esc(_pgdFmtUnit(l.amt || 0))}"
            value="${esc(_pgdFmtUnit(_amt(l)))}"
            aria-label="Amount for ${esc(l.name)}"
            onclick="event.stopPropagation()"
            onchange="cpxSetLine('${esc(_key(lines.indexOf(l)))}',this)">`
        : _pgdFmtUnit(_amt(l))}</td>` : ''}
    </tr>`;
  }).join('')
  /* A removed line has no current row to sit beside, so it goes last. */
  + (_cd ? _cd.removed.map(w => _wasRow(w, null, 'Removed')).join('') : '');
  /* Changes to the task itself — contractor, name, option — are not
     changes to anything in the table, so they sit above it as their own
     statements rather than being forced into product columns. */
  const _coFields = _cd ? _coFieldRowsHtml(_cd) : '';
  /* What it was, what it moves by, what it becomes — the figure that
     matters last and hard against the right edge, where every other
     total on this document sits. The difference carries no colour: it
     is the size of the change, not a verdict on it. */
  const _coDelta = (_cd && _cd.delta) ? `<div class="atd-codelta">
      <span class="co-tag">Task cost</span>
      <span class="co-fld-v"><s>${esc(_moneyStr(dollars(t.cost) - _cd.delta))}</s>
        <span class="cost-delta is-flat">${_fmtDelta(_cd.delta)}</span>
        <i class="co-arrow" aria-hidden="true">→</i>
        <b>${esc(_moneyStr(dollars(t.cost)))}</b></span></div>` : '';
  /* A bar across the top of the task, above its id — the same place the
     change order document says what it is. Beside the name it read as
     another status pill on a line that already carries one, and it sat
     between the name and the description, which is where the task says
     what the work is. */
  /* On the change order's own page too. It says what the reader is
     looking at and why, and it is the one place the reason for the
     change gets stated — the cost row underneath said what moved
     without ever saying what it was for. */
  const _pendBar = (!_nop && typeof taskHasAnyChangeOrder === 'function'
    && taskHasAnyChangeOrder(t))
    ? (() => {
        /* The reason, said as what actually moved. "Changed" is the one
           word the bar already says, so where the diff knows better —
           a rate, a quantity, a contractor, lines coming or going — it
           says that instead. */
        const why = (typeof coReasonFor === 'function') ? coReasonFor(t) : '';
        let say = (!why || /^changed$/i.test(why)) ? '' : why;
        if(!say && _cd){
          const bits = [];
          (_cd.fields || []).forEach(f => { if(f && f.label) bits.push(String(f.label)); });
          (_cd.changed || []).forEach(c => (c.what || []).forEach(w => bits.push(String(w))));
          if((_cd.added || []).length)   bits.push((_cd.added.length === 1 ? 'Line' : 'Lines') + ' added');
          if((_cd.removed || []).length) bits.push((_cd.removed.length === 1 ? 'Line' : 'Lines') + ' removed');
          const seen = {}, uniq = [];
          bits.forEach(x => { const k = x.toLowerCase();
            if(!seen[k]){ seen[k] = 1; uniq.push(x); } });
          say = uniq.slice(0, 3).join(', ');
          if(say) say = say.charAt(0).toUpperCase() + say.slice(1).toLowerCase();
        }
        /* What the change does to the task's cost is the whole point of
           the bar, so it rides in it. It used to restate itself in a
           second red row directly underneath — two bars saying one
           thing, with the task's own id wedged between them. */
        /* What it was, what it moves by, what it becomes — and the
           figure that matters last, on the right edge, where every
           other total on this document sits. The difference is not a
           verdict: green for a saving and red for a rise made the bar
           argue with the change, so it reads in plain ink. */
        /* A change to the task itself — contractor, name, option — states
           itself here too. It used to get a red bar of its own directly
           under this one, so a task with a reassigned contractor carried
           two bars that between them said one thing. */
        const _wasWord = f => f.before || (f.f === 'gc' ? 'Unassigned' : 'Empty');
        const flds = ((_cd && _cd.fields) || []).map(f => `<span class="atd-pend-d">
            <s>${esc(_wasWord(f))}</s>
            <span class="co-arrow" aria-hidden="true">&rarr;</span>
            <span class="now">${esc(f.after || '—')}</span></span>`).join('');
        /* A new task has nothing to compare against: its cost IS the
           change, so a struck $0.00 and the same figure twice were three
           ways of saying one number. */
        const fig = !(_cd && _cd.delta) ? ''
          : _cd.isNew
            ? `<span class="atd-pend-fig"><span class="k">Task cost</span>
                <span class="now">${_fmtDelta(_cd.delta)}</span></span>`
            /* No difference figure. Was, arrow, is — the reader can do the
               subtraction, and the third number was the one pushing the
               bar into its own reason text at narrow widths. */
            : `<span class="atd-pend-fig"><span class="k">Task cost</span>
                <s>${esc(_moneyStr(dollars(t.cost) - _cd.delta))}</s>
                <span class="co-arrow" aria-hidden="true">&rarr;</span>
                <span class="now">${esc(_moneyStr(dollars(t.cost)))}</span></span>`;
        const right = (flds || fig) ? `<span class="atd-pend-r">${flds}${fig}</span>` : '';
        return `<div class="atd-pend">${_icoCoPending()}<b>Pending change order${
          say ? ':' : ''}</b>${say ? `<i>${esc(say)}</i>` : ''}${right}</div>`;
      })()
    : '';
  return `<div class="atd${_cd ? ' is-co' : ''}${
    (_cd && _cd.isRemoved) ? ' is-coremoved' : ''}" data-doc-task="${t.id}">
    ${_pendBar}
    <div class="atd-hd">
      <span class="atd-id atd-hd-id">${esc(t.code)}</span>
      <span class="atd-k atd-hd-k">Assigned to &middot; Trade</span>
      <span class="atd-hd-l">${_old
        /* No way through to the editor. The task this row names may have
           been revised since, or removed, or may never have existed
           outside this version — so the row reports what was true that
           day and does not offer to open something it cannot vouch for. */
        ? `<span class="atd-ttl">${esc(t.name)}${d.verb ? ', ' + esc(d.verb) : ''}</span>`
        : `<button type="button" class="atd-ttl atd-ttl-link"
        onclick="event.stopPropagation();artGoTask(${t.id})"
        title="Open ${esc(t.name)} in the editor">${esc(t.name)}${d.verb ? ', ' + esc(d.verb) : ''}</button>`}
        <span class="task-status atd-hd-st ${st.cls}">${esc(st.label)}</span></span>
      <span class="atd-hd-v"><b>${t.gc ? esc(t.gc) : 'Unassigned'}</b> &middot; ${esc(d.trade)}</span>
    </div>
    ${/* One bar, at the top. The cost and the task's own field changes
          both ride in it now — they used to get red rows of their own
          here, which put two and sometimes three red bands on one task
          with the task's id wedged between them. */
      _pendBar ? '' : (_coFields || _coDelta)
        ? `<div class="atd-co">${_coFields}${_coDelta}</div>` : ''}
    <div class="atd-rows">
      <section class="atd-col">
        <div class="atd-k">Description</div>
        <p>${esc(d.todo || t.desc || '')}</p>
      </section>

    </div>
    <table class="atd-mat${_ed ? ' has-drop' : ''}">
      <thead><tr>
        <th class="m-prod">Product</th>
        <th class="m-st">Modifier</th>
        ${_cols.qty ? `<th class="m-qty">${_ed ? `<button type="button" class="atd-drop"
            onclick="event.stopPropagation();cpxDropCol('qty')"
            title="Remove the Qty column from this copy">${_icoTrash()}</button>` : ''}Qty</th>` : ''}
        ${_cols.up ? `<th class="m-rate">${_ed ? `<button type="button" class="atd-drop"
            onclick="event.stopPropagation();cpxDropCol('up')"
            title="Remove the Unit price column from this copy">${_icoTrash()}</button>` : ''}Unit price</th>` : ''}
        ${showPricing ? '<th class="m-amt">Amount</th>' : ''}
      </tr></thead>
      <tbody>${lineRows}</tbody>
    </table>
    ${/* No allowance line. It is a figure from before the lines were
          priced — what the task was budgeted at, not what it came to —
          and sitting in the same row as Labor, Materials and Task it
          read as a fourth part of the same sum. The three that do add
          up are the ones that stay. */ ''}
    ${/* The tan line under a task is the sum of the columns above it, so
          it goes when they do: with quantity and unit price both taken
          out, a Labor / Materials split states a working that is no
          longer on the page. */ ''}
    ${(showPricing && (_cols.qty !== false || _cols.up !== false)) ? `<div class="atd-foot">
      <span><i>Labor</i> ${_pgdFmtUnit(labTotal)}</span>
      <span><i>Materials</i> ${_pgdFmtUnit(matTotal)}</span>
      ${/* Never a field of its own: the total is what the lines above add
            up to, so it moves when one of them is retyped rather than
            sitting there contradicting them. */ ''}
      <span class="is-total"><i>Task</i> ${(_ed || _amts)
        ? esc(_pgdFmtUnit(matTotal + labTotal))
        : esc((bid && bid.cost) || t.cost || '$0')}</span>
    </div>` : ''}
  </div>`;
}

/* A square, not a wordmark. The supplier's own logo drops in through
   PGD_SUP_LOGOS; until it does this is a neutral placeholder carrying the
   initials, not any retailer's actual mark. */
/* Which line the task's out-of-stock flag is about. The flag lives on the
   task, so a task with four products announced "Out of stock" and left the
   reader to guess which of them was holding the job up. It lands on the
   first picked product with a SKU — the thing the task is named for.
   Labour has no stock to be out of, and an alternate nobody chose isn't
   what's blocking anything. The editor and the document both read this,
   so they mark the same row. */
function _oosProdId(t){
  if(!t || (t.flags || []).indexOf('oos') === -1) return '';
  let found = '';
  (t.options || []).forEach(o => {
    if(found) return;
    if(typeof optionIsAdded === 'function' && !optionIsAdded(o)) return;
    (o.products || []).forEach(p => {
      if(found) return;
      if(p.isLabor === true || p.product === 'Labor') return;
      if(typeof productIsPicked === 'function' && !productIsPicked(p)) return;
      if(!p.sku) return;
      found = String(p.id);
    });
  });
  return found;
}
function _oosLineHtml(t, l){
  const pid = (l && l.p && l.p.id) ? String(l.p.id) : '';
  if(!pid || pid !== _oosProdId(t)) return '';
  return `<span class="atd-oos" title="This product is out of stock"
    ><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11M3 2.2h8l-1.6 2.6L11 7.4H3"
      fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg
    >Out of stock</span>`;
}
function _artSupHtml(l, m){
  /* The same resolver the editor uses - reading a hand-written sup here
     meant one line could be Home Depot in the table and something else
     in the document. */
  void m;
  const sup = (typeof _pgdSupOf === 'function') ? _pgdSupOf(l) : 'Supplier';
  const logo = (typeof PGD_SUP_LOGOS !== 'undefined') ? PGD_SUP_LOGOS[sup] : null;
  const ini = String(sup).replace(/^the\s+/i, '').split(/\s+/)
    .map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  return `<span class="sup-sq" title="${esc(sup)}">${logo
    ? `<img src="${esc(logo)}" alt="${esc(sup)}">`
    : esc(ini)}</span>`;
}
function _artStatusFor(t){
  const k = (typeof taskCurrentStatusKey === 'function') ? taskCurrentStatusKey(t) : (t.status || 'not_started');
  const meta = (typeof STATUS !== 'undefined' && STATUS[k]) ? STATUS[k] : {label:'Not started', cls:'s-notstarted'};
  return meta;
}
/* What needs somebody's attention, counted off the same task set the
   document lists — a summary that disagrees with the table below it is
   worse than no summary. */
function _artAttention(tasks){
  const has = (t, f) => Array.isArray(t.flags) && t.flags.indexOf(f) !== -1;
  return [
    ['Edit request',        tasks.filter(t => t.editRequested).length],
    ['Change order',        tasks.filter(t => typeof taskHasSnapshotChanges === 'function' && taskHasSnapshotChanges(t)).length],
    ['Unassigned',          tasks.filter(t => !t.gc).length],
    ['Missing details',     tasks.filter(t => has(t, 'missing')).length],
    ['Deferred',            tasks.filter(t => (t.mods || []).indexOf('deferred') !== -1).length],
    ['Resident responsible',tasks.filter(t => typeof isTenantTask === 'function' && isTenantTask(t)).length],
    ['Out of stock',        tasks.filter(t => has(t, 'oos')).length],
  ];
}
/* Photos and notes as one pair of numbers under one pair of glyphs —
   the same column the editor's task tables carry, so a row reads the
   same way on the document as it does on the page it came from. */
function _artFilesLegend(){
  return `<span class="files-lgd"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5h2.4l1-1.6h5.2l1 1.6H14v8H2z"/><circle cx="8" cy="8.4" r="2.2"/></svg></span>`;
}
/* The notes tally goes. Every note a contractor may read is printed in
   full a few rows below, so the count sat directly above the thing it
   was counting. The photo count stays — one number, beside its camera. */
function _artFilesCell(ph, nt){
  void nt;
  return `<span class="art-files"><span class="${ph ? '' : 'is-none'}">${ph || 0}</span></span>`;
}
function _artFact(k, v){
  if(v == null || v === '') return '';
  return `<div class="art-fact"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
}

/* ── The photo rail ───────────────────────────────────────────────────
   Photos were a tile per task, repeated down the page, each too small to
   tell you anything. One column instead: every photo in the scope, large
   enough to read, narrowing to whatever band you select. It closes, for
   when the numbers are the job. */
let _ART_PHOTO_TASKS = null;
/* Painted after the document, because it reports which tasks the document
   is actually showing — a copy filtered to one contractor must not offer
   photos of work that isn't in it. */
/* The artifact is a document, and a document wants the page. Entering the
   tab tucks the task rail away and leaving brings back whatever state it
   was in — so the choice is made for you where it is obvious, and not
   remembered against you anywhere else. */
let _SB_WAS_OPEN = null;
/* One owner for the automatic rail collapse. The Artifact tab and a
   two-pane split both want it, and two callers fighting over the same
   memo was how the collapse used to come straight back. */
/* The navigator indexes the live scope. An outdated version describes a
   job that has since changed and a shared copy is a cut-down record of
   one — neither answers to the rows in the rail, which is why neither
   drives them either. So the rail gets out of the way while one of those
   is open, and comes back when it closes. Only if it was open to begin
   with: somebody who had already tucked it away does not want it
   reappearing. */
let _SB_DOC_SHUT = false;
function _syncSidebarForDoc(){
  const away = !!((typeof openCopyId !== 'undefined' && openCopyId)
    || (typeof COPY_PREVIEW !== 'undefined' && COPY_PREVIEW)
    /* A change order lists only the tasks it touches, under figures the
       scope has not taken on yet — the same reason it does not drive the
       other panes. */
    || (typeof DOC_AS_CO !== 'undefined' && DOC_AS_CO)
    || (typeof openHistoricalId !== 'undefined' && openHistoricalId
        && typeof currentVersionId !== 'undefined'
        && openHistoricalId !== currentVersionId));
  if(away){
    if(!_SB_DOC_SHUT && !document.body.classList.contains('sb-collapsed')){
      _SB_DOC_SHUT = true;
      if(typeof window.kaiCollapseSidebar === 'function') window.kaiCollapseSidebar();
    }
  } else if(_SB_DOC_SHUT){
    _SB_DOC_SHUT = false;
    if(typeof window.kaiExpandSidebar === 'function') window.kaiExpandSidebar();
  }
}
function _syncSidebarAuto(artOn){
  const art = (artOn === undefined)
    ? (typeof workMode !== 'undefined' && workMode === 'artifact' && !!_ART_PHOTO_TASKS)
    : !!artOn;
  _artSyncSidebar(art);
}
function _artSyncSidebar(on){
  const body = document.body;
  if(on){
    if(_SB_WAS_OPEN === null) _SB_WAS_OPEN = !body.classList.contains('sb-collapsed');
    body.classList.add('sb-collapsed');
  } else if(_SB_WAS_OPEN !== null){
    body.classList.toggle('sb-collapsed', !_SB_WAS_OPEN);
    _SB_WAS_OPEN = null;
  }
}
function renderPhotoCol(){
  const col = document.getElementById('photoCol');
  const hdl = document.getElementById('phHandle');
  if(!col) return;
  /* The rail is retired: the photos now ride each task as a thumbnail
     strip inside the document, so the column's job moved into the page.
     One flag, so it can come back whole if it's ever wanted. */
  const on = false;
  _syncSidebarAuto(on);
  document.body.classList.toggle('has-photocol', on);
  document.body.classList.toggle('ph-collapsed', !ART_RAIL);
  if(hdl) hdl.setAttribute('title', ART_RAIL ? 'Hide photos' : 'Show photos');
  col.innerHTML = on ? _artRailHtml(_ART_PHOTO_TASKS) : '';
}
function _artRailHtml(tasks){
  /* Picking a task puts its own photos at the top and the rest of the
     room underneath — because the question a task raises is "what does
     this look like", and the answer is usually half in the task's shots
     and half in the room around them. */
  let secs = [];
  if(ART_SEL.kind === 'task'){
    const t = (tasks || []).find(x => x.code === ART_SEL.key);
    const room = t ? t.room : null;
    secs = [
      {k: t ? t.name : 'Task', ph: _artPhotosFor(tasks, {task: ART_SEL.key})},
      {k: room ? 'Rest of ' + room : 'Rest of scope',
       ph: _artPhotosFor(tasks, {room: room, notTask: ART_SEL.key})},
    ];
  } else if(ART_SEL.kind === 'group'){
    secs = [{k: ART_SEL.key, ph: _artPhotosFor(tasks, {room: ART_SEL.key})}];
  } else {
    secs = [{k: 'All photos', ph: _artPhotosFor(tasks)}];
  }
  secs = secs.filter(x => x.ph.length);
  const total = secs.reduce((a, x) => a + x.ph.length, 0);
  const what = ART_SEL.kind === 'all' ? 'All photos'
    : (ART_SEL.kind === 'group' ? ART_SEL.key
      : ((tasks.find(t => t.code === ART_SEL.key) || {}).name || ART_SEL.key));
  if(!ART_RAIL) return '';
  return `<div class="art-rail-in">
    <div class="art-rail-hd">
      <span class="art-rail-what">${esc(what)}<b>${total}</b></span>
      <span class="art-rail-r">
        ${ART_SEL.kind !== 'all' ? `<button class="art-rail-clear" onclick="artSelect('all',null)" title="Show every photo">Clear</button>` : ''}
        <span class="art-ph-size" role="group" aria-label="Thumbnail size">
          <button data-sz="sm" aria-pressed="${!ART_PH_BIG}" onclick="artPhSize(false)" title="Small thumbnails">
            <svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="1" width="4" height="4"/><rect x="7" y="1" width="4" height="4"/><rect x="1" y="7" width="4" height="4"/><rect x="7" y="7" width="4" height="4"/></svg>
          </button>
          <button data-sz="big" aria-pressed="${ART_PH_BIG}" onclick="artPhSize(true)" title="Large thumbnails">
            <svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="1" width="10" height="10"/></svg>
          </button>
        </span>
      </span>
    </div>
    <div class="art-rail-scroll">
      ${total ? secs.map(sec => `<div class="art-rail-sec">
        ${secs.length > 1 ? `<div class="art-rail-seck">${esc(sec.k)}<b>${sec.ph.length}</b></div>` : ''}
        <div class="art-rail-list">${sec.ph.map(_artTileHtml).join('')}</div>
      </div>`).join('') : `<div class="art-rail-empty">No photos here</div>`}
    </div>
  </div>`;
}

/* The two toolbar pickers. Groups with no tasks never reach the list,
   which is the same rule the document follows, so the menu can't offer a
   room that isn't there. */
function _artToolsHtml(tasks){
  const rooms = [];
  (tasks || []).forEach(t => {
    let g = rooms.find(x => x.room === t.room);
    if(!g){ g = {room:t.room, n:0}; rooms.push(g); }
    g.n++;
  });
  /* One control, and it moves the document. It used to list trades with
     their contractor beside them, which made the toolbar's only menu a
     filter that quietly changed what the paper said — in the one place a
     reader expects the paper to be whole. Groups are what a scope is
     divided into and what anyone is looking for in a long one, so the
     menu names those and scrolls to them. */
  return `<span class="art-tools">
    ${/* Kai's own menu, not the OS one. A native select hands the
          platform the open list — dark on a Mac, grey on Windows — which
          is the one piece of this product nobody here has drawn. */ ''}
    ${/* "Jump to", not "Jump to group": the toolbar slot is 113px and the
          longer label crushed the chevron out of the button. What it
          jumps to is the list itself, which is nothing but groups. */ ''}
    ${hdrDdHtml('artJumpDd', '',
      [{value:'', label:'Jump to'}].concat(
        rooms.map(r => ({value:r.room, label:r.room}))),
      'artJumpGroup(__V__)', 'art-tool-dd')}
  </span>`;
}
/* The menu is an action, not a state: nothing re-renders after a jump, so
   it has to shut itself. */
function artJumpGroup(room){
  const dd = document.getElementById('artJumpDd');
  if(dd) dd.classList.remove('open');
  if(room && typeof artJumpTo === 'function') artJumpTo(room);
}
/* Set for the length of one paper render, read by the task detail so the
   diff only appears inside a draft change order and never in a settled
   version, a shared copy or a purchase order. */
let _CO_DOC = false;
/* A version that is no longer the one the job runs on. It is a settled
   record of a day that has passed: nothing is pending on it, because
   whatever was pending then has since been decided, and its rows do not
   lead anywhere — the task they name may have been revised, or removed,
   or may never have existed outside that version. */
let _OLD_DOC = false;
/* Whether anything on this document can still be waiting on a decision. */
let _NO_PEND = false;
/* Which scope a document is a reading of decides whether anything on it
   can still be pending. A change order is pending against the LIVE,
   unsettled scope and nothing else: an approved scope is a scope whose
   changes were all decided the day it was approved, so a document drawn
   from one — a historical view, a shared copy, the composer's preview —
   carries no pending anything, whichever version it names. Only the
   current version, and only while it is still a draft, can. */
function _docCarriesCo(verId){
  if(!verId) return true;                     // no parent named: the live scope itself
  if(typeof currentVersionId !== 'undefined' && verId !== currentVersionId) return false;
  const v = (typeof VERSIONS !== 'undefined') ? VERSIONS.find(x => x.id === verId) : null;
  if(!v) return false;
  const tg = ((typeof versionTag === 'function' ? versionTag(v) : null) || {}).tag || '';
  return tg === 'Draft';
}
function _renderCopyPaper(copy){
  /* Outdated is about WHICH version: a document naming a superseded
     scope is a settled record, so its rows lead nowhere. That it was
     opened from the history, from a share or from the composer's preview
     makes no difference to the fact. */
  _OLD_DOC = !!(copy && typeof currentVersionId !== 'undefined'
    && copy.basedOnVersionId && copy.basedOnVersionId !== currentVersionId);
  /* Pending is about the version's STATE as well, so an approved current
     scope carries no pending bars either. */
  _NO_PEND = !!(copy && !_docCarriesCo(copy.basedOnVersionId));
  // Filter TASKS per copy's filter recipe. No editing — pure projection.
  /* The diff belongs to the change order, not to the scope. Now that a
     change order is a document of its own, the live scope printing
     struck rows and deltas was the same content in two places — and it
     left the scope unable to answer the question it is actually asked
     while one is open: WHICH tasks are waiting on a decision. So the
     scope marks them and the change order shows the move. A shared copy
     of a draft still carries the diff: its reader has no change-order
     document to go to. */
  _CO_DOC = !!(copy && (copy._coIds || (copy._coDraft && !copy._isHistorical)));
  let scopeTasks = TASKS.slice();
  /* A change order holds the tasks it proposes to touch and nothing
     else — a group with none of them drops out with its tasks, so the
     page is the change order rather than the scope with a few rows
     highlighted in it. */
  /* Only the draft, which has no list of its own: an approved change
     order carries `_coIds`, the tasks it actually touched, and filtering
     that by "has a change order pending now" emptied the document — the
     change it records was agreed, so nothing on it is pending any
     more. */
  if(_CO_DOC && !(copy && copy._coIds)) scopeTasks = scopeTasks.filter(_coOnlyPass);
  /* Read as a change order: only what it touched. A group with none of
     those tasks goes with them, so the page is the change rather than
     the scope with a few rows highlighted inside it. */
  if(copy && copy._coIds) scopeTasks = scopeTasks.filter(t => copy._coIds[String(t.id)]);
  /* The composer can narrow by contractor, status, flag and modifier,
     and only the first of those was ever applied here — so a copy cut
     down to one status came out whole, and the count in the composer
     disagreed with the page beside it. */
  const _F = copy.filters || {};
  const _has = (set, v) => !set || !set.length || set.indexOf(v) !== -1;
  if(_F.gcs && _F.gcs.length) scopeTasks = scopeTasks.filter(t => _has(_F.gcs, t.gc || ''));
  else if(_F.contractor) scopeTasks = scopeTasks.filter(t => t.gc === _F.contractor);
  /* The status the page prints, the same one the composer counted — see
     _cfStatusOf. Filtering on the stored key let a copy cut to one status
     come back full of rows labelled something else. */
  if(_F.statuses && _F.statuses.length)
    scopeTasks = scopeTasks.filter(t => _has(_F.statuses,
      (typeof taskCurrentStatusKey === 'function')
        ? taskCurrentStatusKey(t) : t.status));
  if(_F.flags && _F.flags.length)
    scopeTasks = scopeTasks.filter(t => (t.flags || []).some(k => _F.flags.indexOf(k) !== -1));
  if(_F.mods && _F.mods.length)
    scopeTasks = scopeTasks.filter(t => (t.mods || []).some(k => _F.mods.indexOf(k) !== -1));
  /* Line amounts and dropped columns are decided while the copy is being
     made and are fixed once it exists — a copy somebody is holding is a
     record, not a form. The figures travel with it either way. */
  const _cpxEd = _cpxEditing(copy);
  const _cpxAmts = copy.lineAmt || null;
  const _cpxCols = copy.cols || {qty:true, up:true};
  if(copy.filters.renterOnly) scopeTasks = scopeTasks.filter(isTenantTask);
  /* Include toggles, not an "only" filter: each says whether that kind of
     task travels with the document. Unset means included. */
  if(copy.filters.includeRenter === false) scopeTasks = scopeTasks.filter(t => !isTenantTask(t));
  if(copy.filters.includeDeferred === false) scopeTasks = scopeTasks.filter(t => !isDeferredTask(t));
  if(ART_TRADE) scopeTasks = scopeTasks.filter(t => artTradeOf(t.gc) === ART_TRADE);
  /* Nothing priced is nothing scoped. A task at $0 has no line items yet,
     so in the document it was a row saying "No line items yet" and a $0 —
     a placeholder from the editor, where it belongs, reaching a contractor
     who can only read it as work with no money against it. */
  scopeTasks = scopeTasks.filter(t => dollars(t.cost) > 0);
  /* itemized — every number. blended — one rate per task, so the unit
     rate column goes and the lines carry no money of their own. total —
     the task's number and the rollups, nothing below it. none — no money
     anywhere. */
  const priceMode = copy.filters.pricing || (copy.filters.showAmounts === false ? 'none' : 'itemized');
  const showPricing = priceMode !== 'none';
  const showRate    = priceMode === 'itemized';
  const showLineAmt = priceMode === 'itemized' || priceMode === 'blended';
  const showPhotos  = copy.filters.includePhotos !== false;
  /* Photos only is a gallery, not a scope with everything but the
     pictures switched off. The group band stays — it is what divides one
     set of photos from the next — and under each band every photo in
     that group runs as one grid, rather than one small block per task
     with its own label and its own rule. */
  const onlyPhotos  = !!copy.filters.onlyPhotos;

  if(!scopeTasks.length){
    /* A sheet, not a band across the pane. The empty state used to be a
       bare block, so it lost the mat and the page and ran edge to edge
       while every other state of this document sits on paper. Same
       wrapper, same sheet, same even margin on all four sides. */
    return `<div class="art-docgrid is-paper">
      <div class="art-doc-main">
        <div class="cpx-none">
          <div class="art-eyebrow">Scope of work</div>
          <div class="art-title">No tasks match this filter</div>
          <div class="art-sub-info">Adjust the filters to include line items.</div>
        </div>
      </div>
    </div>`;
  }

  // Group tasks by room, preserving TASKS order.
  const groups = [];
  const seen = {};
  scopeTasks.forEach(t => {
    if(seen[t.room] === undefined){ seen[t.room] = groups.length; groups.push({room:t.room, items:[]}); }
    groups[seen[t.room]].items.push(t);
  });
  const grandTotal = scopeTasks.reduce((s,t)=>s+_cpxTaskCost(copy, t), 0);
  const ver = VERSIONS.find(v => v.id === copy.basedOnVersionId) || VERSIONS[0] || {num:1};

  /* ── Groups ──────────────────────────────────────────────────────── */
  const sections = groups.map(g => {
    const gTotal = g.items.reduce((s,t)=>s+_cpxTaskCost(copy, t), 0);
    const m = (typeof roomMeasured === 'function' && roomMeasured(g.room) && typeof roomMeas === 'function')
      ? roomMeas(g.room) : null;
    const taskBlocks = g.items.map(t => {
      const st = _artStatusFor(t);
      const lines = (typeof _pgdTaskLines === 'function') ? _pgdTaskLines(t) : [];
      /* The document reads straight through now — nothing to click open. */
      const open = true;
      const contractor = t.gc ? esc(t.gc) : '<span class="art-unassigned">Unassigned</span>';
      const mods = _artModRoll(lines);
      /* One thumbnail, not a row of them. The strip was a band of grey
         boxes repeating the same icon down the page; the count says how
         many there are and the click opens them. */
      /* External notes only. An internal note is the team talking to
         itself, and this document goes to the contractor. */
      const notes = (typeof _taskNotePool === 'function')
        ? _taskNotePool(t).filter(n => !n.hidden) : [];
      /* Photos ride the thumbnail's own badge, so the only thing left to
         mark is that somebody wrote something — a small glyph and a count,
         not a sentence in the middle of the row. */

      /* A copy set to "no pricing" was still printing a unit price on
         every line inside the task detail: the detail's columns came
         straight off the copy's own column toggles, which know nothing
         about the pricing mode. So the table said No pricing and the
         document, one click away, quoted rates. Blended had the same
         leak — its whole point is that there is no per-unit rate. */
      const _dCols = Object.assign({}, _cpxCols, showRate ? {} : {up:false});
      const detail = open
        ? _artTaskDetailHtml(t, lines, showPricing,
            {on:false, cost:_cpCost(t), edit:_cpxEd, amts:_cpxAmts, cols:_dCols}) : null;
      const detailRow = detail ? `<tr class="art-detailrow"><td colspan="${7 + (showRate ? 1 : 0) + (showPricing ? 1 : 0)}">${detail}</td></tr>` : '';
      const lineRows = (!open || detail) ? '' : (lines.length ? lines.map(l => {
        const lmods = (l.p.mods || []).map(k => {
          const mm = (typeof PROJECT_MODS !== 'undefined') ? PROJECT_MODS.find(x => x.id === k) : null;
          return `<span class="art-mod">${esc(mm ? mm.label : k)}</span>`;
        }).join('');
        const sub = [l.sku ? 'SKU ' + l.sku : '', l.p.brand || ''].filter(Boolean).join(' · ');
        return `<tr class="art-line">
          <td class="art-c-dis"><span class="art-kind">${l.lab ? 'Labor' : 'Parts'}</span></td>
          <td class="art-c-item">
            <span class="art-line-nm">${esc(l.name)}</span>${sub ? `<span class="art-line-sub">${esc(sub)}</span>` : ''}
            ${lmods ? `<span class="art-inline-mods">${lmods}</span>` : ''}
          </td>
          <td class="art-c-tag">${lmods}</td>
          <td class="art-c-kind"></td>
          <td class="art-c-gc"></td>
          <td class="art-c-qty">${l.qty ? _pgdFmtQty(l.qty) : '—'}</td>
          ${showRate ? `<td class="art-c-rate">${l.up ? _pgdFmtUnit(l.up) : '—'}</td>` : ''}
          <td class="art-c-files"></td>
          ${showPricing ? `<td class="art-c-amt">${showLineAmt ? _pgdFmtUnit(l.amt || 0) : ''}</td>` : ''}
        </tr>`;
      }).join('') : `<tr class="art-line art-line-none">
          <td class="art-c-dis"></td>
          <td class="art-c-item" colspan="${6 + (showRate ? 1 : 0) + (showPricing ? 1 : 0)}"><span class="art-muted">No line items yet</span></td>
        </tr>`);

      /* Full width, and the byline after the note. Who said it is how you
         follow up; what they said is why you stopped to read. */
      const noteRows = (!open || !notes.length) ? '' : `<tr class="art-noterow">
        <td colspan="${7 + (showRate ? 1 : 0) + (showPricing ? 1 : 0)}">
          <span class="art-kind art-note-k">Notes</span>
          ${notes.map(n => `<div class="art-note">
            <span class="art-note-body">${esc(n.body || '')}</span>
            <span class="art-note-who">${esc(n.who || 'Team')}${n.role ? ' · ' + esc(n.role) : ''}${n.when ? ' · ' + esc(n.when) : ''}</span>
          </div>`).join('')}
        </td>
      </tr>`;

      /* The task's own shots, in a row at the foot of its block. The
         column could show one task at a time; the strip shows every task
         at once, which is what reading a document straight through wants. */
      const tph = onlyPhotos ? [] : _artPhotosFor([t], {task: t.code});
      const photoRow = !tph.length ? '' : `<tr class="art-photorow">
        <td colspan="${7 + (showRate ? 1 : 0) + (showPricing ? 1 : 0)}">
          <span class="art-kind art-note-k">Photos ${tph.length}</span>
          <div class="art-photos">${tph.map((ph, i) => _artThumbHtml(ph, t.code, i)).join('')}</div>
        </td>
      </tr>`;

      /* Which of the three rows the task ends on — the box closes there. */
      const _taskRows = [detailRow, noteRows, photoRow];
      const _lastIdx = _taskRows.map((r, i) => r ? i : -1).filter(i => i >= 0).pop();
      if(_lastIdx != null){
        _taskRows[_lastIdx] = _taskRows[_lastIdx].replace(/^<tr class="/, '<tr class="is-tasklast ');
      }
      const [detailRowB, noteRowsB, photoRowB] = _taskRows;
      const nQty = _pgdLineRange(lines, 'qty', _pgdFmtQty);
      const nRate = _pgdLineRange(lines, 'up', _pgdFmtUnit);
      /* The task band carries the task's whole story at a glance — what it
         is, what it buys, who does it, what it costs — and opens for the
         line-by-line. Clicking the name still leaves for the editor; the
         caret is the one thing on the row that doesn't. */
      const sel = ART_SEL.kind === 'task' && ART_SEL.key === t.code;
      /* The band is gone. It was a one-line summary of a task sitting
         directly on top of the task, from when tasks were collapsed and
         it was the only thing you saw. Everything it carried — the code,
         the name, the status, the total — is in the panel's own header
         and foot. */
      const _band = `<tr class="art-task is-gone" hidden data-select-code="${esc(t.code)}" tabindex="-1"
          onclick="artSelect('task','${esc(t.code)}')"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}"
          title="Show ${esc(t.name)} photos">
          <td class="art-c-dis"><span class="art-task-id">${esc(t.code)}</span></td>
          <td class="art-c-item art-task-cell">
            <div class="art-task-nm">
              <button class="art-tasklink" onclick="event.stopPropagation();artGoTask(${t.id})"
                title="Open ${esc(t.name)} in the editor">${esc(t.name)}</button>
              <span class="art-roll-gc">${contractor}</span>
              ${t.desc || t.opt ? `<span class="art-task-desc">${esc(t.desc || t.opt)}</span>` : ''}
            </div>
          </td>
          <td class="art-c-tag">${mods}</td>
          <td class="art-c-kind">
            <span class="task-status art-st ${st.cls}">${esc(st.label)}</span>
          </td>
          <td class="art-c-gc">${contractor}</td>
          <td class="art-c-qty"></td>
          ${showRate ? `<td class="art-c-rate"></td>` : ''}
          <td class="art-c-files">${_artFilesCell(t.photos || 0, notes.length)}</td>
          ${showPricing ? `<td class="art-c-amt art-task-amt">${esc(_pgdFmtUnit(_cpxTaskCost(copy, t)))}</td>` : ''}
        </tr>`;
      /* The band stays in the DOM, hidden: selection, the jump-to-task
         scroll and the photo rail all address a task by its row. Nothing
         reads it. */
      const rows = `${_band}${detailRowB}${lineRows}${noteRowsB}${photoRowB}`;
      /* A task waiting on a change order answers the pointer in red: the
         box is the same box, in the colour the question is in. */
      /* On the change order's own page too. The bar, the struck lines and
         the whole diff already read the same on both documents; this one
         flag still carried the old "scope only" rule, so a task selected
         on a change order got the ordinary black box — on the one
         document where every task IS a pending change. */
      const _pend = !_NO_PEND && (typeof taskHasAnyChangeOrder === 'function')
        && taskHasAnyChangeOrder(t);
      return `<tbody class="art-tb${sel ? ' is-sel' : ''}${_pend ? ' is-copend' : ''}"
        data-code="${esc(t.code)}">${rows}</tbody>`;
    }).join('');
    const headRow = `<tr class="art-ghead">
      <th class="art-c-dis"></th><th class="art-c-item">Item</th><th class="art-c-tag">Modifier</th>
      <th class="art-c-kind">Status</th><th class="art-c-gc">Contractor</th><th class="art-c-qty">Qty</th>
      ${showRate ? '<th class="art-c-rate">Rate</th>' : ''}
      <th class="art-c-files">${_artFilesLegend()}</th>
      ${showPricing ? '<th class="art-c-amt">Amount</th>' : ''}
    </tr>`;
    const _gcol = 7 + (showRate ? 1 : 0) + (showPricing ? 1 : 0);
    /* One grid for the whole group, in the group's own order. */
    const _gal = !onlyPhotos ? '' : (() => {
      const gph = _artPhotosFor(g.items, {room: g.room});
      if(!gph.length) return '';
      return `<tbody class="art-tb"><tr class="art-photorow is-gal is-tasklast">
        <td colspan="${_gcol}">
          <div class="art-photos">${gph.map((ph, i) => _artGalThumbHtml(ph, i)).join('')}</div>
        </td></tr></tbody>`;
    })();
    return `<tbody class="art-gsec">
      <tr class="art-grp${ART_SEL.kind === 'group' && ART_SEL.key === g.room ? ' is-sel' : ''}"
        tabindex="0" role="button"
        onclick="docToEditorGroup('${esc(String(g.room).replace(/'/g, "\\'"))}')"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}"
        title="Open ${esc(g.room)} in the editor">
        <td class="art-grp-name" colspan="${7 + (showRate ? 1 : 0) + (showPricing ? 1 : 0)}">
          <div class="art-grp-row">
            <span class="art-grp-l">
              <span class="art-grp-room">${esc(g.room)}</span>
              ${m ? `<span class="art-grp-sq">${m.area} sqft</span>` : ''}
              <span class="art-grp-count-inline">${g.items.length} ${g.items.length===1?'task':'tasks'}</span>
              ${_OLD_DOC ? '' : `<button class="art-go" title="Open ${esc(g.room)} in the editor" aria-label="Open in editor"
                onclick="event.stopPropagation();artGoGroup('${esc(String(g.room).replace(/'/g, "\\'"))}')">›</button>`}
            </span>
            ${showPricing ? `<span class="art-grp-amt">${
              (_CO_DOC && typeof groupDelta === 'function')
                ? deltaChipHtml(groupDelta(g.items)) : ''}${money(gTotal)}</span>` : ''}
          </div>
        </td>
      </tr>
    </tbody>
    ${onlyPhotos ? _gal : taskBlocks}`;
  }).join('');

  /* ── Header ──────────────────────────────────────────────────────── */
  const P = (typeof PROPERTY !== 'undefined') ? PROPERTY : {};
  const measured = (typeof _measRooms === 'function')
    ? _measRooms().reduce((a, r) => a + ((roomMeas(r) || {area:0}).area), 0) : 0;
  /* Two kinds of fact, and they are not read the same way. What the
     property is gets scanned once; what it costs is the reason the
     document exists, so budget and total sit together on their own, at
     the weight of an answer rather than a label. */
  /* Two tiers. What this document is — who it's for, when it was drawn —
     leads; what the building is follows underneath at a smaller size.
     Listed and measured sit together because the gap between them is the
     thing worth noticing. */
  const facts = [
    _artFact('Property ID', esc(P.propertyId || '—')),
    _artFact('Job name', esc(P.jobName || '—')),
    _artFact('Market', esc(P.market || '—')),
    _artFact('Type', esc(P.projectType || '—')),
    _artFact('Listed', esc(P.sqft || '—') + ' sqft'),
    _artFact('Measured', measured ? measured.toLocaleString() + ' sqft' : '—'),
    _artFact('Beds / baths', esc((P.beds || '—') + ' / ' + (P.baths || '—'))),
    _artFact('Built', esc(P.yearBuilt || '—')),
  ].join('');
  /* The total is the answer the document exists to give, so it sits at
     the top beside the address at the weight of an answer — not in a
     strip under the property facts at the size of a caption. The approved
     budget stays with it as the figure it is measured against. */
  /* A scope with an unapproved change order against it. Only a scope —
     the change order's own page is the thing being waited on, not the
     thing waiting — and only while it is still a draft, since approving
     it is exactly what clears this.

     And only on the internal document. A shared copy goes to somebody
     outside the organisation, who is not owed a running commentary on
     work that has not been agreed yet: a pending change order is an
     internal state, and a copy that announces one is sharing it. */
  const _coPending = !!copy._isHistorical && !_CO_DOC && ver.num > 1
    && typeof SCOPE_DIRTY !== 'undefined' && SCOPE_DIRTY
    && typeof _docIsDraft === 'function' && _docIsDraft(ver);
  const moneyBlock = !showPricing ? '' : `<div class="art-headtotal">
    <span class="k">${ART_TRADE ? esc(ART_TRADE) + ' total' : 'Scope total'}</span>
    <span class="v">${
      (_CO_DOC && typeof scopeDelta === 'function') ? deltaChipHtml(scopeDelta()) : ''
      }${money(grandTotal)}</span>
    <span class="s">Approved budget <b>${esc(ver.budget ? _moneyStr(ver.budget) : '—')}</b></span>
  </div>`;

  _ART_PHOTO_TASKS = showPhotos ? scopeTasks : null;
  return `<div class="art-docgrid is-paper">
    <div class="art-doc-main">
    <div class="art-head">
      <div class="art-head-top">
        <div class="art-head-l">
          <div class="art-eyerow">
            ${(()=>{
              const tg = (typeof versionTag === 'function' && copy._isHistorical) ? versionTag(ver) : null;
              return (tg && tg.tag && String(tg.tag).toLowerCase() !== 'original')
                ? `<div class="art-state hist-tag-${esc(tg.tagCls || '')}">${esc(tg.tag)}</div>` : '';
            })()}
            ${/* The document's own name, then its number, then — only on a
                  scope with an unapproved change order against it — what is
                  waiting on it, in red. The id used to come last, behind a
                  change order's name, which read as though the change order
                  were the document: on a scope it is not, it is the thing
                  about to alter it. On the change order's own page the name
                  leads, because there it IS the document. */ ''}
            ${/* A change order's page names the change order, full stop.
                  Leading with "Scope of work" put the wrong noun first on
                  the one document that is not one. */ ''}
            ${/* The closeout is not a scope of work. It is the record of
                  the job as finished, and it says so — the id stays, since
                  it is the same job and people quote that number. */ ''}
            <div class="art-eyebrow">${_CO_DOC
              /* No SOW number here. That id belongs to the scope, and on a
                 change order it read as this document's own — naming the
                 thing being changed where the name of the document goes.
                 The change order's number is its name. */
              ? `Change order ${ver.num - 1}`
              : `${ver && ver.kind === 'closeout' ? 'Close out' : 'Scope of work'} &middot; <span class="art-eye-id">${
                  esc(_sowIdFor(copy._isHistorical ? copy.basedOnVersionId : (copy.shareToken || copy.id)))}</span>${
                  _coPending ? ` &middot; <span class="art-eye-co">Change order ${ver.num - 1} pending</span>` : ''}`}</div>
          </div>
          <div class="art-title">${esc(P.address || '3484 South Main Street')}</div>
          <!-- Job name moved into the facts, where it sits beside the
               property ID it belongs with. Leaving it here as well put
               the same name twice in one block. -->
          <div class="art-sub-info">${esc(P.locality || '')}${copy._isHistorical ? '' : ` &middot; Prepared for ${esc(copy.name)}`}</div>
        </div>
        <div class="art-head-r">
          ${moneyBlock}
        </div>
      </div>
      <!-- Who to ask and how to get in. Label over value in even columns:
           right-aligned labels beside left-aligned values left a ragged
           gutter down the middle of the three most practical facts here. -->
      <div class="art-head-meta">
        ${_artFact('Approved', esc(copy._isHistorical ? (ver.at || '—') : (_fmtDate(copy.createdAt) || '—')))}
        ${_artFact('Access', esc(P.access || '—'))}
        ${_artFact('Questions', esc((P.jobManager || '—') + (P.contactPhone ? ' · ' + P.contactPhone : '')))}
      </div>
      <div class="art-facts">${facts}</div>
    </div>
    <table class="art-table art-table-v2">
      <colgroup>
        <col class="art-c-dis"><col class="art-c-item"><col class="art-c-tag"><col class="art-c-kind">
        <col class="art-c-gc"><col class="art-c-qty">
        ${showRate ? '<col class="art-c-rate">' : ''}
        <col class="art-c-files">
        ${showPricing ? '<col class="art-c-amt">' : ''}
      </colgroup>
      ${sections}
    </table>
    </div>
    </div>`;
}

/* ── Share / New / Edit copy modals ─────────────────────────────────── */
/* The create/edit form used to be a modal here as well as the composer
   panel, and both carried id="copyFormBody" and id="copyFormSave".
   getElementById returns the first in document order, so once anything
   had opened a Share sheet — which is what builds these — the form
   rendered into the dead modal and the composer panel came up empty.
   The modal is gone; the composer is the only form. */
function _ensureCopyModals(){
  if(document.getElementById('copyShareModal')) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="se-modal-scrim" id="copyModalScrim" onclick="closeCopyModals()"></div>
    <div class="se-modal copy-modal" id="copyShareModal">
      <div class="se-modal-cap">Share scope copy</div>
      <div class="se-modal-title" id="copyShareTitle">Copy name</div>
      <div class="copy-share-body" id="copyShareBody"></div>
      <div class="se-modal-actions">
        <button class="se-btn se-btn-secondary" onclick="closeCopyModals()">Close</button>
      </div>
    </div>
`;
  document.body.appendChild(wrap);
}
function closeCopyModals(){
  const s = document.getElementById('copyModalScrim');
  const sh = document.getElementById('copyShareModal');
  const fm = document.getElementById('copyFormModal');
  if(s) s.classList.remove('open');
  if(sh) sh.classList.remove('open');
  if(fm) fm.classList.remove('open');
  _copyFormEditingId = null;
}
function openCopyShare(id){
  const c = copyById(id); if(!c) return;
  _ensureCopyModals();
  const link = `https://kaiizen.app/scope/${c.shareToken}`;
  const expired = copyIsExpired(c);
  /* The same chips the document wears above its masthead. The modal was
     telling the recipient's story in a different shape from the page it
     is about — an em-dash list in a tan box — so the two read as two
     different facts. */
  const summary = _copyFilterSummary(c)
    .map(x => `<li>${esc(x)}</li>`).join('');
  /* No +7/+14/+30 shortcuts. Five chips wrapping onto two rows to save
     one trip to a calendar is a lot of panel for a little convenience,
     and the date somebody actually has in mind — the day the tenant moves
     in — was never one of the five. The calendar is one press away. */
  const _expIso = /^\d{4}-\d{2}-\d{2}$/.test(c.expiresAt || '') ? c.expiresAt : '';
  _KD_SHARE_ID = c.id;
  const _cap = document.querySelector('#copyShareModal .se-modal-cap');
  if(_cap) _cap.textContent = 'Share scope copy';
  document.getElementById('copyShareTitle').textContent = c.name;
  document.getElementById('copyShareBody').innerHTML = `
    <div class="cs-link">
      <span class="cf-lbl">Shareable link</span>
      <input class="cf-input" id="copyShareLink" value="${esc(link)}" readonly onclick="this.select()">
      <button class="cs-copy" onclick="copyLinkToClipboard()">Copy link</button>
    </div>
    <p class="cs-note">Anyone with this link can view the copy. No login required.</p>
    <div class="cf-field">
      <span class="cf-lbl">Expires</span>
      ${_kdHtml('shareExp', _expIso, `cpSetExpiryDate('${c.id}',__V__)`,
        expired ? 'is-expired' : '')}
    </div>
    ${expired ? `<p class="cs-note is-warn">This link expired on ${
      _fmtDate(c.expiresAt)}. Pick a new date to renew it.</p>` : ''}
    <div class="cs-sec">
      <span class="cs-sec-t">Recipient will see</span>
      <ul class="cs-list">${summary}</ul>
    </div>
    <div class="cs-sec">
      <span class="cs-sec-t">Preview the recipient view</span>
      <div class="cs-prev">
        ${/* Was an anchor to a file this bundle does not carry, so both
              links went nowhere. The view is rendered here now. */ ''}
        <button type="button" class="hist-print-btn" onclick="cpPreviewOpen('${c.id}')"
          ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>Open preview</button>
        <button type="button" class="hist-print-btn" onclick="cpPreviewOpen('${c.id}',true)"
          ><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.4l3.4 2"/></svg>As expired</button>
      </div>
    </div>`;
  document.getElementById('copyModalScrim').classList.add('open');
  document.getElementById('copyShareModal').classList.add('open');
}
/* The expiry was a sentence. It is the one thing in here somebody comes
   back to change — a copy that lapsed is a copy that has to be re-sent. */
function cpSetExpiry(id, days){
  const c = copyById(id);
  if(!c || !days) return;
  cpSetExpiryDate(id, _addDays(_todayIso(), +days));
}
/* Takes the date as given — including one already past, which is how
   somebody closes a link early rather than waiting for it to lapse. */
function cpSetExpiryDate(id, iso){
  const c = copyById(id);
  if(!c || !/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return;
  c.expiresAt = iso;
  openCopyShare(id);
  if(typeof renderArtifact === 'function') renderArtifact();
  if(typeof toast === 'function') toast(copyIsExpired(c)
    ? 'Link now shows as expired ' + _fmtDate(iso)
    : 'Link now expires ' + _fmtDate(iso));
}
function copyLinkToClipboard(){
  const input = document.getElementById('copyShareLink'); if(!input) return;
  const val = input.value;
  const done = ()=>toast('Link copied');
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(val).then(done, ()=>{
      input.select(); try{ document.execCommand('copy'); }catch(_){} done();
    });
  } else {
    input.select(); try{ document.execCommand('copy'); }catch(_){} done();
  }
}
function extendCopyExpiration(id, val){
  if(!val) return;
  const c = copyById(id); if(!c) return;
  if(val === 'none'){ c.expiresAt = '2099-12-31'; toast('Expiration removed'); }
  else { c.expiresAt = _addDays(_todayIso(), parseInt(val,10)); toast(`Expiration extended by ${val} days`); }
  openCopyShare(id);   // re-render modal
  renderArtifact();
}

/* ── New / Edit form ── */
let _copyFormEditingId = null;
function openNewCopy(){ _openCopyForm(null); }
function openEditCopy(id){ _openCopyForm(id); }
let _copyFormVerLabel = '', _copyFormIsEdit = false;
/* A send is a link, always. PDF and print are things the recipient does
   with the document once they have it — they live in Export, not here. */
function _copySyncSendBtn(){
  const btn = document.getElementById('copyFormSave');
  if(!btn) return;
  btn.textContent = _copyFormIsEdit ? 'Save changes' : 'Send ' + _copyFormVerLabel;
}
/* The send opens on the scope, not on whatever version happens to be
   newest: a change order is a separate document with its own send. */
function _scopeVersionId(){
  const v = (typeof VERSIONS !== 'undefined')
    ? VERSIONS.find(x => x.kind !== 'closeout' && x.num <= 1) : null;
  return v ? v.id : currentVersionId;
}
/* ── Create a copy ───────────────────────────────────────────────────
   Two questions in order: which document you are copying, and what the
   person opening it gets to see. The filters are what makes a copy a
   copy — four of them, each a list of the values that actually occur in
   this scope — and the count over them says what the recipient will
   receive before anybody sends anything. */
let _CF = null, _CF_MENU = null;
/* Only tasks that can actually appear in a copy. A task with no line
   items yet is dropped by the paper, so counting it here made the panel
   promise 19 and the page beside it show 18. */
function _cfTasks(){
  const all = (typeof TASKS !== 'undefined' && TASKS) ? TASKS : [];
  return (typeof dollars === 'function') ? all.filter(t => dollars(t.cost) > 0) : all;
}
function _cfVals(pick){
  const out = [];
  _cfTasks().forEach(t => [].concat(pick(t) || []).forEach(v => {
    if(v !== '' && v != null && out.indexOf(v) === -1) out.push(v); }));
  return out;
}
/* The whole domain for each filter, in a fixed order, whatever this
   particular scope happens to contain. */
/* The status the document prints, not the one stored on the task. They
   are not the same word: a task saved as "Pending review" reads as "Not
   started" everywhere a person sees it. Filtering on the stored one gave
   a copy cut to one status whose every row said something else. */
function _cfStatusOf(t){
  return (typeof taskCurrentStatusKey === 'function')
    ? taskCurrentStatusKey(t) : (t.status || 'not_started');
}
function _cfDomain(k){
  const seen = _cfVals(t => k === 'gc' ? t.gc : k === 'status' ? _cfStatusOf(t) : t[k]);
  const add = (base) => base.concat(seen.filter(v => base.indexOf(v) === -1));
  if(k === 'gc') return add(typeof CONTRACTORS !== 'undefined' ? CONTRACTORS.slice() : []);
  /* Only states a task in this scope can actually be in. The whole STATUS
     table listed five rows that can never match anything. */
  if(k === 'status') return (typeof STATUS !== 'undefined' ? Object.keys(STATUS) : [])
    .filter(v => seen.indexOf(v) !== -1).concat(seen.filter(v =>
      typeof STATUS === 'undefined' || STATUS[v] === undefined));
  if(k === 'flags') return add(typeof FLAGS !== 'undefined' ? Object.keys(FLAGS) : []);
  if(k === 'mods') return add(typeof PROJECT_MODS !== 'undefined'
    ? PROJECT_MODS.map(m => m.id) : []);
  return seen;
}
/* An empty set is "everything", not "nothing" — a filter nobody has
   touched should not empty the document. */
function _cfMatch(t){
  const c = _CF;
  if(c.gc.size && !c.gc.has(t.gc || '')) return false;
  if(c.status.size && !c.status.has(_cfStatusOf(t))) return false;
  if(c.flags.size && !(t.flags || []).some(f => c.flags.has(f))) return false;
  if(c.mods.size && !(t.mods || []).some(m => c.mods.has(m))) return false;
  return true;
}
function _cfCount(){ return _cfTasks().filter(_cfMatch).length; }
function cfToggleMenu(k){ _CF_MENU = (_CF_MENU === k) ? null : k; _cfRender(); }
function cfPick(k, v){
  const set = _CF[k];
  if(set.has(v)) set.delete(v); else set.add(v);
  _cfRender(); _cfRefreshPreview();
}
function cfClear(k){ _CF[k].clear(); _cfRender(); _cfRefreshPreview(); }
function _cfSetExp(iso){
  if(!_CF) return;
  _CF.exp = iso || '';
  if(typeof _cfRender === 'function') _cfRender();
}
function cfSet(k, on){
  _CF[k] = !!on;
  if(k === 'onlyPhotos' && on) _CF.photos = true;
  _cfRender(); _cfRefreshPreview();
}
/* The name and the parent live in real inputs, so they are read back out
   before any re-render rather than being rebuilt from stale state. */
function _cfSync(){
  const n = document.getElementById('copyFormName');
  const v = document.getElementById('copyFormVer');
  if(n) _CF.name = n.value;
  if(v) _CF.ver = v.value;
}
function _cfCountOf(k, v){
  return _cfTasks().filter(t => k === 'gc' ? (t.gc || '') === v
    : k === 'status' ? _cfStatusOf(t) === v
    : (t[k === 'mods' ? 'mods' : 'flags'] || []).indexOf(v) !== -1).length;
}
/* The flag is filled while the value has something and hollow at zero —
   the same pennant it wears on the rows it matches, so the menu and the
   scope agree at a glance. */
function _cfMark(k, v, c){
  if(k === 'status') return `<span class="af-sdot ${esc((STATUS[v] || {}).cls || '')}"></span>`;
  if(k === 'flags') return `<span class="af-mk af-mk-flag ${c > 0 ? 'is-solid' : 'is-hollow'}">${
    (typeof _flagIconSvg === 'function') ? _flagIconSvg() : ''}</span>`;
  return '';
}
/* "No filter" is a choice you can see and click, not the absence of
   one — so it is the first row of every list, ticked while nothing
   narrower is. */
const _CF_ALL = {gc:'All contractors', flags:'Any flag', status:'Any status',
  mods:'Any modifier'};
/* Status is the one filter with two phases in it. The same split the
   scope filter draws, by the stage each state belongs to. */
const _CF_PHASES = {
  draft: ['missing','pending','in_review','approved','edit_req'],
  work:  ['not_started','in_progress','needs_rework','complete'],
};
function _cfOptHtml(k, v, l){
  const c = _cfCountOf(k, v), on = _CF[k].has(v);
  return `<button type="button" class="cf-opt${on ? ' on' : ''}${c === 0 ? ' is-empty' : ''}"
    role="menuitemcheckbox" aria-checked="${on}"
    onclick="event.stopPropagation();cfPick('${k}','${esc(String(v))}')"
    ><span class="cf-box"></span>${_cfMark(k, v, c)}<span class="lbl">${esc(l)}</span
    ><span class="n">${c}</span></button>`;
}
function _cfRowsHtml(k, items){
  if(k !== 'status') return items.map(([v, l]) => _cfOptHtml(k, v, l)).join('');
  const by = {}; items.forEach(([v, l]) => { by[v] = l; });
  const grp = (id, title) => {
    const rows = _CF_PHASES[id].filter(v => by[v] !== undefined);
    return rows.length ? `<div class="cf-dd-grp">${title}</div>`
      + rows.map(v => _cfOptHtml(k, v, by[v])).join('') : '';
  };
  const placed = _CF_PHASES.draft.concat(_CF_PHASES.work);
  const rest = items.filter(([v]) => placed.indexOf(v) === -1);
  return grp('draft', 'In draft') + grp('work', 'In construction')
    + rest.map(([v, l]) => _cfOptHtml(k, v, l)).join('');
}
function _cfMenuHtml(k, label, items){
  const set = _CF[k], open = _CF_MENU === k;
  const n = set.size;
  return `<div class="cf-dd${open ? ' is-open' : ''}">
    <button type="button" class="cf-dd-btn${n ? ' is-on' : ''}"
      onclick="event.stopPropagation();cfToggleMenu('${k}')" aria-expanded="${open}"
      >${esc(label)}${n ? `<i>${n}</i>` : ''}<svg viewBox="0 0 12 12" aria-hidden="true"
        ><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>
    ${open ? `<div class="cf-dd-menu" role="menu">
      <button type="button" class="cf-opt is-all${n ? '' : ' on'}"
        role="menuitemcheckbox" aria-checked="${!n}"
        onclick="event.stopPropagation();cfClear('${k}')"
        ><span class="cf-box"></span><span class="lbl">${esc(_CF_ALL[k] || 'All')}</span></button>
      <div class="cf-dd-rule"></div>
      ${items.length ? _cfRowsHtml(k, items)
        : `<div class="cf-dd-empty">Nothing in this scope</div>`}
    </div>` : ''}
  </div>`;
}
function _cfNameEcho(){
  const n = (_CF.name || '').trim() || 'Untitled copy';
  document.querySelectorAll('#cfPreview .copy-paper-for b, #cfPreview .copy-for-name')
    .forEach(e => { e.textContent = n; });
}
/* The preview is rebuilt from scratch on every option, and it used to
   come back at the top. Toggling Show photos while reading the photos —
   the one moment the option matters — scrolled the answer off screen and
   made you find your way back to it. The scroller keeps its position
   instead; the browser clamps it when the document gets shorter, which is
   the right behaviour for a page that just lost a section. */
function _cfRefreshPreview(){
  const host = document.getElementById('cfPreview');
  if(!host) return;
  const scroller = host.scrollHeight > host.clientHeight ? host
    : (host.closest('.cmp-doc') || host);
  const keep = scroller.scrollTop;
  try { host.innerHTML = _renderCopyDoc(_cfDraftCopy()); } catch(e){ host.innerHTML = ''; }
  if(keep) scroller.scrollTop = keep;
  /* The page just moved under them, so the cards go back beside their
     own lines. */
  if(typeof _cpxPlaceNotes === 'function') _cpxPlaceNotes();
}
function _cfRender(){
  const body = document.getElementById('copyFormBody');
  if(!body || !_CF) return;
  const total = _cfTasks().length, n = _cfCount();
  /* Newest at the top — the list reads the way the document stack does,
     and the one you almost always want is the one you land on. The
     second half is the document's own status word, the same one stamped
     on the sheet: "Started" was a third name for a state the document
     already calls Draft. */
  const _verDdOpts = VERSIONS.map(v => {
    const tg = ((typeof versionTag === 'function' ? versionTag(v) : null) || {}).tag || '';
    return {value:v.id, label:versionLabel(v) + ' · ' + (tg ? tg + ' ' : '') + v.at};
  });
  const _cfExpired = !!(_CF.exp && typeof _todayIso === 'function'
    && String(_CF.exp) < _todayIso());
  const gcs = _cfDomain('gc').map(g => [g, g]);
  const sts = _cfDomain('status').map(k => [k, (STATUS[k] || {label:k}).label]);
  const seenFl = {};
  const fls = _cfDomain('flags')
    .map(k => [k, (FLAGS[k] || ATT[k] || {label:k}).label])
    .filter(([, l]) => (seenFl[l] ? false : (seenFl[l] = true)));
  const mds = _cfDomain('mods').map(k => [k, ((typeof PROJECT_MODS !== 'undefined'
    ? PROJECT_MODS.filter(m => m.id === k)[0] : null) || ATT[k] || {label:k}).label]);
  const chk = (key, label, desc, off) => `<label class="cf-chk${off ? ' is-off' : ''}">
    <input type="checkbox"${_CF[key] ? ' checked' : ''}${off ? ' disabled' : ''}
      onchange="cfSet('${key}',this.checked)">
    <span class="cf-chk-b"><b>${esc(label)}</b><i>${esc(desc)}</i></span>
  </label>`;
  body.innerHTML = `
    <div class="cf-field">
      <span class="cf-lbl">Document name</span>
      <input class="cf-input" id="copyFormName" autocomplete="off"
        placeholder="e.g. Apex Carpentry"
        oninput="_CF.name=this.value;_cfNameEcho()" value="${esc(_CF.name)}">
    </div>
    <div class="cf-field">
      <span class="cf-lbl">Parent</span>
      ${hdrDdHtml('copyFormVerDd', _CF.ver, _verDdOpts, '_cfSetVer(__V__)', 'cf-dd')}
    </div>
    ${/* The expiry is set where the copy is made, not only where it is
          shared: a link with no end date is the one somebody forgets
          about. Same control as the share panel — a date you can type or
          pick, with the old fixed menu surviving as shortcuts beside
          it. */ ''}
    ${/* The date governs the link this copy carries now. An edit mints a
          new link and the new one starts from this same date, so an
          expiry already in the past stops the edit reaching anybody. Said
          here, where the date is, rather than after the save. */ ''}
    <div class="cf-field${_cfExpired ? ' is-expired' : ''}">
      <span class="cf-lbl">Expires</span>
      ${_kdHtml('cfExp', _CF.exp || '', '_cfSetExp(__V__)',
        _cfExpired ? 'is-expired' : '')}
      ${_cfExpired ? `<p class="cf-warn">This link expired on ${
        esc(_fmtDate(_CF.exp))}. Edits save, but nobody can open it until
        the date moves.</p>` : ''}
    </div>
    <div class="cf-sec">
      <span class="cf-sec-t">What to include</span>
      <span class="cf-count"><b>${n}</b> of ${total} task${total === 1 ? '' : 's'}</span>
    </div>
    <div class="cf-filters">
      ${_cfMenuHtml('gc', 'Contractor', gcs)}
      ${_cfMenuHtml('flags', 'Flags', fls)}
      ${_cfMenuHtml('status', 'Task status', sts)}
      ${_cfMenuHtml('mods', 'Modifiers', mds)}
    </div>
    <div class="cf-rule"></div>
    ${/* The two that add something to the document first, then the one
          that replaces it. "Only show photos" disables both of the others,
          so sitting between them it reached back up to switch off the box
          above it — last, it reads as what it is: the end of the list and
          the end of the document. */ ''}
    ${chk('photos', 'Show photos', 'Include task photos with each scope item.', _CF.onlyPhotos)}
    ${chk('price', 'Show price', 'Include rates, line-item amounts and document totals.', _CF.onlyPhotos)}
    ${chk('onlyPhotos', 'Only show photos', 'Share a gallery of task photos instead of the scope document.')}`;
}
/* Kept, unused: the undo moved to a card in the document's margin,
   where the change it undoes can be seen. */
function _cfColsHtml(){
  const c = (_CF && _CF.cols) || {qty:true, up:true};
  const gone = [!c.qty ? 'Qty' : '', !c.up ? 'Unit price' : ''].filter(Boolean);
  if(!gone.length) return '';
  return `<div class="cf-gone">
    <span class="cf-gone-t">${esc(gone.join(' and '))} removed from this copy</span>
    <button type="button" class="cf-gone-b" onclick="cpxRestoreCols()">Put back</button>
  </div>`;
}
let COPY_COMPOSE = false;
function _cfRenderCompose(){
  let host = document.getElementById('cfCompose');
  if(!COPY_COMPOSE){ if(host) host.remove(); document.body.classList.remove('has-cmp'); return; }
  if(!host){
    host = document.createElement('div');
    host.id = 'cfCompose';
    host.className = 'cmp-ovl';
    host.addEventListener('mousedown', e => { if(e.target === host) cfCancel(); });
    document.body.appendChild(host);
  }
  document.body.classList.add('has-cmp');
  let doc = '';
  try { doc = _renderCopyDoc(_cfDraftCopy()); } catch(e){ doc = ''; }
  /* If the form ever comes up empty, draw it again on the next frame
     rather than leaving somebody looking at a blank panel. */
  if(!window._cfHeal){
    window._cfHeal = true;
    setInterval(() => {
      if(!COPY_COMPOSE || !_CF) return;
      const h = document.getElementById('cfCompose');
      const b = h && h.querySelector('.cmp-body');
      if(b && !b.children.length) _cfRender();
    }, 400);
  }
  host.innerHTML = `<div class="cmp" role="dialog" aria-modal="true"
      aria-label="Create a new copy">
    ${/* Beside the page, on the page's own ground: the notes were a
          column of their own, with their own scrollbar and their own
          edge, which put them closer to the panel on the right than to
          the document they are about. They sit in the margin of the
          document pane now and scroll with it. */ ''}
    <div class="cmp-doc">
      <div class="cmp-doc-row">
        <div class="cmp-paper" id="cfPreview">${doc}</div>
        <div class="cmp-notes" id="cfNotes"></div>
      </div>
    </div>
    <aside class="cmp-side">
      <div class="cmp-hd">
        <h2 class="cmp-ttl">${_copyFormEditingId ? 'Edit this copy' : 'Create a new copy'}</h2>
        ${/* Creating and editing are two different questions. Making one,
              you need to know what this panel is for; editing one that is
              already out there, the only thing worth saying is what the
              save does to the link somebody is holding. */ ''}
        <p class="cf-desc">${_copyFormEditingId
          ? 'Saving makes a new link. The one already sent won\'t change.'
          : 'Cut it down for one reader. Nothing here touches the scope.'}</p>
      </div>
      <div class="cmp-body" id="copyFormBody"></div>
      <div class="cmp-foot">
        <button class="se-btn se-btn-secondary" onclick="cfCancel()">Cancel</button>
        <button class="se-btn se-btn-primary" id="copyFormSave" onclick="saveCopyForm()"
          >${_copyFormEditingId ? 'Save changes' : 'Create copy'}</button>
      </div>
    </aside>
  </div>`;
  _cfRender();
}
if(!window._cfEsc){
  window._cfEsc = true;
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && COPY_COMPOSE){ e.preventDefault(); cfCancel(); }
  });
}
/* Everything that is a control on a real copy is hidden in the preview —
   you are looking at the page, not operating it. */
function cfCancel(){
  COPY_COMPOSE = false; _CF = null; _CF_MENU = null; _copyFormEditingId = null;
  _cfRenderCompose();
  renderArtifact();
}
function _openCopyForm(id){
  _copyFormEditingId = id;
  const existing = id ? copyById(id) : null;
  const F = (existing && existing.filters) || {};
  _CF = {
    name: existing ? existing.name : '',
    /* A new copy starts from the live document — that is what somebody
       asking for a copy almost always means. */
    ver: (existing && existing.basedOnVersionId)
      || (typeof currentVersionId !== 'undefined' && currentVersionId)
      || _scopeVersionId(),
    gc: new Set(F.gcs || (F.contractor ? [F.contractor] : [])),
    flags: new Set(F.flags || []),
    status: new Set(F.statuses || []),
    mods: new Set(F.mods || []),
    photos: F.includePhotos !== false,
    onlyPhotos: !!F.onlyPhotos,
    price: F.showAmounts !== false && F.pricing !== 'none',
    /* Retyped line amounts and the two droppable columns. Editing an
       existing copy reads back what it was made with. */
    lineAmt: Object.assign({}, (existing && existing.lineAmt) || {}),
    cols: Object.assign({qty:true, up:true}, (existing && existing.cols) || {}),
    /* Thirty days unless the copy already has a date of its own. */
    exp: (existing && /^\d{4}-\d{2}-\d{2}$/.test(existing.expiresAt || ''))
      ? existing.expiresAt : _addDays(_todayIso(), 30),
  };
  _CF_MENU = null;
  _copyFormVerLabel = versionLabel(VERSIONS.filter(v => v.id === _CF.ver)[0] || VERSIONS[0] || {num:1});
  _copyFormIsEdit = !!existing;
  COPY_COMPOSE = true;
  openHistoricalId = null; openCopyId = null; openPoId = null;
  if(workMode !== 'artifact' && splitMode !== 'artifact') pickWorkMode('artifact');
  else renderArtifact();
  _cfRenderCompose();
  setTimeout(() => { const el = document.getElementById('copyFormName'); if(el) el.focus(); }, 30);
}
/* A click anywhere else shuts an open filter list. */
if(!window._cfDocClick){
  window._cfDocClick = true;
  document.addEventListener('click', e => {
    if(_CF_MENU && !e.target.closest('.cf-dd')){ _CF_MENU = null; _cfSync(); _cfRender(); }
  });
}
/* One source for what the filters mean, so the document you are looking
   at and the document that gets saved cannot drift apart. */
function _cfFilters(){
  const gcs = [..._CF.gc];
  return {
    showAmounts: _CF.price,
    pricing: _CF.price ? 'itemized' : 'none',
    contractor: gcs.length === 1 ? gcs[0] : null,
    gcs, flags:[..._CF.flags], statuses:[..._CF.status], mods:[..._CF.mods],
    includePhotos: _CF.photos, onlyPhotos: _CF.onlyPhotos,
    /* The modifier filter above already says which modifiers travel.
       These two said it again and disagreed: a task carrying both
       Resident Responsible and Deferred was dropped from a copy cut to
       Resident Responsible, because the deferred half excluded it. */
    includeRenter: true,
    includeDeferred: true,
    sendTo: gcs.length === 1 ? 'gc:' + gcs[0] : 'internal',
    deliver:'link',
  };
}
/* The copy as it would exist if you pressed the button now. */
function _cfDraftCopy(){
  return {
    id:'__cfpreview', name:(_CF.name || '').trim() || 'Untitled copy',
    description:'', basedOnVersionId:_CF.ver,
    createdAt:_todayIso(), shareToken:'preview',
    expiresAt:_addDays(_todayIso(), 30),
    filters:_cfFilters(), _preview:true,
    lineAmt:(_CF && _CF.lineAmt) || {},
    cols:(_CF && _CF.cols) || {qty:true, up:true},
  };
}
/* The parent and the expiry, off the composer's own controls. */
function _cfSetVer(v){ if(!_CF) return; _CF.ver = v;
  const d = document.getElementById('copyFormVerDd'); if(d) d.classList.remove('open');
  _cfRenderCompose(); _cfRefreshPreview(); }
function _cfSetExpDays(days){ if(!_CF || !days) return;
  _CF.exp = _addDays(_todayIso(), days);
  const el = document.getElementById('copyFormExp'); if(el) el.value = _CF.exp; }
function saveCopyForm(){
  _cfSync();
  const name = (_CF.name || '').trim() || 'Untitled copy';
  const ver  = _CF.ver;
  const F = _cfFilters();
  const lineAmt = Object.assign({}, _CF.lineAmt || {});
  const cols = Object.assign({qty:true, up:true}, _CF.cols || {});
  /* Saving ends on the page that is about to be sent, not back in the
     cabinet. Making a copy is the first half of sending one, and the
     recipient view is where the link and the paper both are. */
  if(_copyFormEditingId){
    const _editedId = _copyFormEditingId;
    const c = copyById(_copyFormEditingId);
    if(c){ c.name = name; c.basedOnVersionId = ver; c.filters = F;
           c.lineAmt = lineAmt; c.cols = cols;
           if(_CF.exp) c.expiresAt = _CF.exp;
           /* A saved edit is published as a new share, not over the old
              one: a new token, which is what the row's id is read off,
              and the date it happened so the row can say so. */
           c.shareToken = _copyToken();
           c.relinkedAt = _todayIso(); }
    COPY_COMPOSE = false; _CF = null; _copyFormEditingId = null;
    _cfRenderCompose();
    cpPreviewOpen(_editedId);
    toast('Copy updated — new link created');
  } else {
    const newId = _copyId();
    /* Newest first, like every other pile on this tab: the copy you just
       made is the one you are about to send. */
    SCOPE_COPIES.unshift({
      id:newId, name, description:'', basedOnVersionId:ver,
      createdAt:_todayIso(), shareToken:_copyToken(),
      expiresAt:_CF.exp || _addDays(_todayIso(), 30),
      filters:F, lineAmt, cols,
    });
    COPY_COMPOSE = false; _CF = null; _copyFormEditingId = null;
    _cfRenderCompose();
    cpPreviewOpen(newId);
    toast('Copy created');
  }
}


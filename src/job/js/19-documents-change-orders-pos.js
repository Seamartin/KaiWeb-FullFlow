/* ── Artifact tab = Scope copies ────────────────────────────────────────
   No editing here anymore — copies are filterable snapshots that share a
   link with a recipient. The dispatcher branches on openCopyId: null
   renders the index of copies; anything else renders the doc view for
   that copy (breadcrumb + filter strip + paper). */
/* This tab repaints its own pane for everything it does — opening a
   document, closing one, picking a trade — without going through
   renderWork, so the wrapper clears and repaints the navigation band
   around it. Otherwise the band kept the bar of the document you just
   closed. */
function renderArtifact(){
  const own = !_INPANE;
  if(own) _DOC_BAR = null;
  _renderArtifactPane();
  if(own && typeof renderWorkNav === 'function') renderWorkNav();
  if(own && typeof _syncSidebarForDoc === 'function') _syncSidebarForDoc();
}
function _renderArtifactPane(){
  /* Opening a document, closing it, picking a trade — every one of these
     repainted #workBody directly, which is the LEFT pane. In a split where
     the Record sat on the right that painted the document over whatever
     was on the left and left the register standing on the right: Editor and
     Record lit in the tab bar, a document and a register on screen, and
     neither pane showing the tab it belonged to.

     A split repaints through renderWork, which puts each tab in its own
     pane; _INPANE says we are already inside that pass, so the branch
     can't recurse. */
  if(splitMode && !_INPANE){
    renderWork();
    if(typeof renderWorkHdr === 'function') renderWorkHdr();
    return;
  }
  const body = document.getElementById('workBody');
  if(!body) return;
  // Priority: historical > copy > index. Guard both drill-in states so a
  // stale id (e.g. a copy that was renamed/removed elsewhere) falls back
  // to the index instead of blanking the tab.
  if(openPoId){
    const o = _poOrderById(openPoId);
    if(!o){ openPoId = null; }
    else { body.innerHTML = _docMain(() => _renderPoDoc(o)); _syncCopyOverlay(); return; }
  }
  /* Ahead of everything else: the recipient view is a page from outside
     the product, so nothing of the product's own is showing under it. */
  if(COPY_PREVIEW){
    const c = copyById(COPY_PREVIEW.id);
    if(!c){ COPY_PREVIEW = null; }
    else { body.innerHTML = _docMain(() => _renderCopyPreview(c)); return; }
  }
  if(openHistoricalId){
    const v = VERSIONS.find(x => x.id === openHistoricalId);
    if(!v){ openHistoricalId = null; body.innerHTML = _renderArtifactIndex(); return; }
    body.innerHTML = _docMain(() => _renderHistoricalDoc(v));
    renderPhotoCol();
    return;
  }
  if(openCopyId){
    const c = copyById(openCopyId);
    if(!c){ openCopyId = null; }
    else if(!COPY_AS_OVERLAY){
      _ART_PHOTO_TASKS = null;
      body.innerHTML = _docMain(() => _renderCopyDoc(c));
      renderPhotoCol();
      return;
    }
  }
  _ART_PHOTO_TASKS = null;
  body.innerHTML = _renderArtifactIndex();
  _docFitPreviews();
  _cfRenderCompose();
  _syncCopyOverlay();
  renderPhotoCol();
}
/* Reserved for the create-a-copy flow, where a full-screen layer over
   the scope is the right shape. Reading an existing copy goes through
   the ordinary document view. */
const COPY_AS_OVERLAY = false;
function _syncCopyOverlay(){
  const have = document.getElementById('copyOvl');
  const copy = (COPY_AS_OVERLAY && typeof openCopyId !== 'undefined' && openCopyId)
    ? copyById(openCopyId) : null;
  if(!copy){
    if(have) have.remove();
    document.body.classList.remove('has-copy-ovl');
    return;
  }
  let el = have;
  if(!el){
    el = document.createElement('div');
    el.id = 'copyOvl';
    el.className = 'copy-ovl';
    el.addEventListener('mousedown', e => { if(e.target === el) closeCopy(); });
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="copy-ovl-panel" role="dialog" aria-modal="true"
      aria-label="${esc(copy.name)}">
    <div class="copy-ovl-hd">
      <span class="copy-ovl-k">Shared copy</span>
      <span class="copy-ovl-nm">${esc(copy.name)}</span>
      <span class="copy-ovl-note">Edits here do not change the scope</span>
      <button type="button" class="copy-ovl-x" onclick="closeCopy()" title="Close"
        ><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg></button>
    </div>
    <div class="copy-ovl-body">${_renderCopyDoc(copy)}</div>
  </div>`;
  document.body.classList.add('has-copy-ovl');
}
if(!window._copyOvlKeys){
  window._copyOvlKeys = true;
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && document.getElementById('copyOvl')) closeCopy();
  });
}
function _renderArtifactIndex(){
  /* Outdated last. It is the only pile nobody opens the tab for — the
     record of what was agreed, kept because it has to be kept — and
     sitting second it pushed the orders and the copies, which are live
     work, below the fold. */
  return `<div class="art-index is-rec">
    ${_renderDocsCurrent()}
    ${_renderDocsChangeOrders()}
    ${typeof kfBidsSection === 'function' ? kfBidsSection() : ''}
    ${_renderHistoricalSection()}
    ${_renderCopiesSection()}
    ${_renderDocsGroups()}
  </div>`;
}
/* ── Documents ───────────────────────────────────────────────────────
   The filing cabinet. The live document is first and foremost — not the
   top row of a table but a card of its own, because "what are we building
   against right now" is the question this tab is opened with nine times
   out of ten. Everything else sits below it in typed groups.

   Type is the grouping; status is a mark on the row. A change order that
   has been superseded is still a change order — filing it under
   "Outdated" would scatter the change orders across two places and make
   the set impossible to read in order. */
function _docKind(v){
  if(v.kind === 'closeout') return 'closeout';
  return _recIsChangeOrder(v) ? 'co' : 'scope';
}
/* Colour is a signal, not a taxonomy. Red means a document is still
   waiting on a decision — a change order nobody has approved yet. The
   moment it is approved the alarm stops, because the thing it was warning
   about has happened. Everything settled sits on the same quiet ground;
   the name and the stamp say which kind of settled it is. */
function _docIsDraft(v){
  return _recIsChangeOrder(v) && !_recIsApproved(v);
}
/* Red is the change order's colour, and it belongs to every change
   order — the document that moves the money is red whether or not it has
   been signed yet. A scope never is: a scope in draft is not asking for
   anything, it is simply unfinished, so it takes the quiet ground, and a
   superseded one takes the dark tan. */
function _docGround(v, asCo){
  if(asCo) return 'draft';
  return (v.id !== currentVersionId) ? 'old' : 'doc';
}
/* One mark per document, and draft outranks outdated — an unapproved
   change order is not superseded, it has not landed yet. */
function _docMark(v, asCo){
  if(_docIsDraft(v)) return 'DRAFT';
  /* An approved change order is not outdated — it is a settled record of
     a change that happened, and nothing has superseded it. OUTDATED
     belongs to scopes, where a later version has taken over. The change
     order carries no stamp at all once it is signed. */
  if(asCo) return '';
  return (v.id !== currentVersionId) ? 'OUTDATED' : '';
}
const DOC_KIND_LABEL = {scope:'Scope', co:'Change order', closeout:'Closeout'};
/* The eyebrow on the live document says what it IS to the job, not what
   kind of paper it is — the title already says that, and "Change order"
   over "Change Order 2" was the same words twice. What a reader needs
   from this card is that the thing they are looking at is the scope the
   job is running on. */
/* A sheet on its ground, at icon size — the same two colours the document
   itself is drawn with, so the list and the documents read as one system
   rather than a table that happens to link to them. */
function _docChip(kind){
  return `<span class="doc-chip is-${esc(kind)}" aria-hidden="true"><i></i></span>`;
}
/* Live = the document the job runs on, or one that is waiting on
   somebody. Everything else is a fact about the past. */
/* Status colour is decided by what the status SAYS, not by which table
   the row is in. The two sides had drifted: a purchase order's draft came
   through as is-draft and a document's as is-codraft or is-archived, so
   the same word was drawn three ways on one screen. The label is the one
   thing both sides agree on, so it picks the class and the class picks
   the colour:

     Approved   green    it has landed
     Draft      ink      not settled yet, and nothing is wrong
     Cancelled  tan      it stopped being anything
     Expired    red      it needs attention to be any use again

   Anything else falls through to the old class-based route. */
function _tagClass(label, cls){
  const L = String(label || '').trim().toLowerCase();
  if(L === 'approved')  return 'rec-tag is-approved';
  if(L === 'draft')     return 'rec-tag is-draft';
  if(L === 'cancelled') return 'rec-tag is-cancelled';
  if(L === 'expired')   return 'rec-tag is-expired';
  return 'rec-tag is-' + (cls || 'current');
}
/* The hero carries the pill and the meta line side by side, so a meta
   line that opens with the same word the pill is already showing says
   it twice. Drop the duplicate and keep the date. Elsewhere — the
   version dropdown, a copy's crumb — there is no pill, so the word is
   doing real work and stays. */
function _heroMeta(v, tag){
  const m = String(versionMeta(v) || '');
  const t = String((tag && tag.tag) || '').trim();
  if(t && m.toLowerCase().indexOf(t.toLowerCase() + ' ') === 0) return m.slice(t.length + 1);
  return m;
}
const _ST_ORDER = ['Draft','Approved','Current','Sent','Outdated','Expired','Cancelled'];
function _statusCount(labels){
  const seen = {};
  labels.forEach(l => { const k = String(l || '').trim(); if(!k) return;
    seen[k] = (seen[k] || 0) + 1; });
  return Object.keys(seen)
    .sort((a, b) => {
      const ia = _ST_ORDER.indexOf(a), ib = _ST_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    })
    .map(k => seen[k] + ' ' + k).join(' \u00b7 ');
}
/* Lights the legend line that names the hovered segment. Straight DOM —
   a re-render would rebuild the element under the cursor and the hover
   would fight itself. */
function regLegHi(key){
  document.querySelectorAll('[data-leg].is-hi').forEach(e => e.classList.remove('is-hi'));
  if(!key) return;
  document.querySelectorAll('[data-leg="' + key + '"]').forEach(e => e.classList.add('is-hi'));
}
function _rowKey(e, el){
  if(e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
  e.preventDefault(); if(el && el.click) el.click();
}
/* The products a document carries: every non-labour line on every task
   in it. It was a seeded number on the version, which could say
   anything. There are still no per-version line records — the count is
   of the scope as it stands — so all three documents report the same
   figure until an engineer gives a version its own lines. */
function _docProductCount(){
  const ts = (typeof TASKS !== 'undefined' && TASKS) ? TASKS : [];
  let n = 0;
  ts.forEach(t => {
    const lines = (typeof _pgdTaskLines === 'function') ? _pgdTaskLines(t) : [];
    lines.forEach(l => { if(!l.lab) n++; });
  });
  return n;
}
function _docCurrentVersion(){
  const vs = _recVersions();
  return vs.filter(x => x.id === currentVersionId)[0] || vs[vs.length - 1] || null;
}
/* The live document used to get a hero — a full-width band with the
   sheet on one side and the name and total on the other. It made the
   one document you open most often the one that looked least like a
   document, and the section heading already says which pile it is in.
   Same card, same row, same column spine as everything else. */
function _renderDocsCurrent(){
  const v = _docCurrentVersion();
  if(!v) return '';
  /* Sentence case, like every other section on this tab: change orders,
     outdated scopes, purchase orders, shared copies. "Scope" is not a
     proper noun here. */
  return _docGroupHtml('Current scope', _docIsDraft(v)
    ? 'The live document. Changes on it are not approved yet.'
    : 'What the job is being built and billed against today.',
    /* No count: there is only ever one live document, and the pill on
       the card already says which state it is in. The date on a live
       document is the day it was drawn up, not the day it was
       superseded — which is what the date means in the piles below. */
    /* "Updated", not "Last updated date": the column is 96px on the
       shared spine, and the long form was the one heading on the tab
       that wrapped — which made this head row taller than the three
       under it. */
    [v], true, 'Updated');
}
function _docRowHtml(v, asCo, picking, exportable){
  const nm = asCo ? (changeOrderLabel(v) || versionLabel(v)) : versionLabel(v);
  const open = asCo ? `docsOpenChange('${esc(v.id)}')` : `docsOpen('${esc(v.id)}')`;
  const kind = _docGround(v, asCo);
  const tag = versionTag(v);
  const ords = _recOrdersFor(v);
  /* No caret here. A row in the cabinet opens the document — that is the
     only thing it does, and a disclosure arrow beside it offered a second
     answer to the same click. What a change order did is read on
     Overview, where the figures it moved are. */
  /* "None", not a blank. A cell with nothing in it reads as a cell that
     failed to load — or, at a narrow width, as a heading over air. Zero
     orders is a fact about the document, and the word for zero of
     something countable is none. Not a dash: that one is spoken for, and
     not N/A either — the column applies perfectly well, there just are
     not any yet. */
  const _ordTxt = ords.length + ' P.O.' + (ords.length === 1 ? '' : "'s");
  const ordLink = !ords.length ? `<i class="rec-none">None</i>`
    : (!SHOW_PURCHASE_ORDERS
      ? `<span class="rec-ord is-flat">${_ordTxt}</span>`
      : `<button type="button" class="rec-ord" onclick="event.stopPropagation();recGoOrders('${esc(v.id)}')"
          title="Show the purchase orders this document produced"
          >${_ordTxt}</button>`);
  /* The sheet comes first — it is what the eye lands on and it says what
     kind of document this is before any word does. The caret sits at the
     far right, past Open — a disclosure arrow anywhere inside the row
     read as a tree, and at the very edge it reads as the end of it. */
  /* What a document lets you do follows from whether it is settled, not
     from which pile it is filed in. Approved — a live scope that has been
     signed off, an approved change order, any outdated scope — can be
     printed, exported and shared. A draft can only be printed: its
     numbers are still moving, so there is nothing to pull out of it and
     nothing anyone outside should be handed. */
  const _appr = !_docIsDraft(v);
  /* No checkbox. A row in the cabinet opens its document, and that is the
     only thing a click on it has ever needed to mean. */
  void picking;
  const _pk = false;
  return `<div class="rec-row" role="button" tabindex="0"
    onclick="${open}" onkeydown="_rowKey(event,this)"
    aria-label="Open ${esc(nm)}">
    ${/* A change order's row names the change order and says which scope
          it produced; a scope's row names the scope. One document, one
          name, in whichever pile it belongs to. */ ''}
    ${/* No chain on the name. Copying the link is something you do to the
          document, so it sits with the other things you do to it, at the
          end of the row. */ ''}
    <span class="rec-c-doc"><b class="rec-nm">${esc(nm)}</b>
      <span class="doc-id">${asCo ? esc('\u2192 ' + versionLabel(v)) : esc(_sowIdFor(v.id))}</span></span>
    <span class="rec-c-st">${tag.tag
      ? `<span class="${_tagClass(tag.tag, tag.tagCls)}">${esc(tag.tag)}</span>` : ''}</span>
    <span class="rec-x">
      <span class="rec-c-date">${esc(v.at)}</span>
      ${/* The orders a document produced go with the purchase orders
            themselves: while those are parked, the column is a count
            pointing at a section that is not there. The track stays, so
            the tables keep their shared spine and the column comes back
            with the orders. */ ''}
      <span class="rec-c-po">${SHOW_PURCHASE_ORDERS ? ordLink : ''}</span>
    </span>
    <span class="rec-c-sp" aria-hidden="true"></span>
    <span class="rec-c-amt">${esc(_recMoney(dollars(v.budget)))}</span>
    ${/* A live scope and a change order offer one thing: paper. They are
          records that are still moving, so pulling their data out is not
          on the table — which means no menu either, because a menu with
          one item in it is a button wearing a hat. Outdated scopes and
          purchase orders are settled, so those carry the full list.

          The key carries the list as well as the id: a change order and
          the scope it produced are the same version object, so keying on
          the id alone opened two menus at once. */ ''}
    ${/* No link. A scope, a change order and an outdated scope live
          inside the organisation: the only document in Kai with a link on
          the other end of it is a shared copy, which is made for that
          purpose and carries its own expiry. Sending a scope out means
          making a copy of it, not handing over the record. */ ''}
    <span class="rec-c-dl" data-lbl="Download">${_pk ? ''
      : (_appr
        ? _dlRowHtml((asCo ? 'co:' : 'doc:') + v.id, _artPhotoCount(), nm)
        : _dlPrintHtml(nm))}</span>
  </div>`;
}
/* ── Thumbnails ──────────────────────────────────────────────────────
   The same documents, shown as paper. A list answers "which one" by
   reading; a wall of sheets answers it by looking — and these documents
   already differ by colour and carry a stamp, so there is something real
   to see at thumbnail size rather than a row of identical file icons.
   The grouping does not change: type still decides the pile. */
let DOCS_VIEW = 'list';
function docsSetView(v){
  DOCS_VIEW = (v === 'cards') ? 'cards' : 'list';
  if(typeof renderArtifact === 'function') renderArtifact();
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
}
/* A sheet at thumbnail size: the ground it sits on, the paper, a few
   ruled lines standing in for the text, and the stamp if it carries one.
   Drawn rather than captured, because a real preview of a forty-task
   scope is unreadable at this size anyway. */
/* The thumbnail shows the document, not a drawing of one: the real
   renderer's output, scaled down and clipped to the top of the sheet —
   which is what a file thumbnail has always been. `inert` + no pointer
   events so nothing inside it is focusable or clickable. The drawn bars
   stay as the fallback for anything with no document behind it. */
function _docThumbHtml(ground, mark, doc){
  const bars = [92, 64, 100, 100, 78, 100, 100, 86];
  const inner = doc
    ? `<span class="doc-th-live"><span class="doc-th-scaler" inert>${doc}</span></span>`
    : `<span class="doc-th-paper">
      <span class="doc-th-ttl"></span>
      ${bars.map(w => `<span class="doc-th-bar" style="width:${w}%"></span>`).join('')}
    </span>`;
  return `<span class="doc-th is-${esc(ground)}${doc ? ' has-live' : ''}" aria-hidden="true">
    ${inner}${mark ? `<span class="doc-th-stamp">${esc(mark)}</span>` : ''}
  </span>`;
}
/* Built once per render and handed to the thumbnail. Wrapped so a
   renderer that throws costs a thumbnail, not the tab. */
function _docPreview(fn, arg){
  try { return fn(arg); } catch(e){ return ''; }
}
/* A change order's thumbnail has to be a picture of the change order, not
   of the scope. The renderer reads which document is being read as a
   change order off a global, which a preview never sets — so the card in
   the Change orders pile was showing a sheet of the whole scope, and
   worse, showing the RIGHT thing only when the reader happened to have
   just opened a change order and left the global behind. Set and restored
   around the render, so the preview answers for itself. */
function _docPreviewAsCo(v){
  const keep = (typeof DOC_AS_CO !== 'undefined') ? DOC_AS_CO : null;
  try {
    DOC_AS_CO = String(v.id);
    return _renderHistoricalDoc(v);
  } catch(e){ return ''; }
  finally { DOC_AS_CO = keep; }
}
/* One ratio per tile, recomputed when the grid reflows. */
function _docFitPreviews(){
  document.querySelectorAll('.doc-th.has-live').forEach(th => {
    const sc = th.querySelector('.doc-th-scaler');
    if(!sc) return;
    const w = th.clientWidth;
    if(w > 0) sc.style.setProperty('--ds', (w / 860).toFixed(4));
  });
  if(!window._docFitRO && window.ResizeObserver){
    window._docFitRO = new ResizeObserver(() => _docFitPreviews());
    const host = document.getElementById('workBody');
    if(host) window._docFitRO.observe(host);
  }
}
function _docCardHtml(v, asCo){
  const nm = asCo ? (changeOrderLabel(v) || versionLabel(v)) : versionLabel(v);
  const ground = _docGround(v, asCo);
  const tag = versionTag(v);
  const ords = _recOrdersFor(v);
  /* Settled or still moving — the same test the list makes, because the
     two views have to offer the same document the same things. */
  const _appr = (typeof _docIsDraft === 'function') ? !_docIsDraft(v) : true;
  return `<div class="doc-card" role="button" tabindex="0" onclick="${
      asCo ? `docsOpenChange('${esc(v.id)}')` : `docsOpen('${esc(v.id)}')`}"
      onkeydown="_rowKey(event,this)" aria-label="Open ${esc(nm)}">
    ${/* What this document lets you do, in the corner of the sheet. The
          list view has carried it from the start and the wall of
          thumbnails never did, so choosing to look at the documents as
          paper cost you every action on them. Same menu, same rule: a
          settled document offers the full list, one still moving offers
          paper and nothing else, because its figures are not final. */ ''}
    <span class="doc-card-dl" onclick="event.stopPropagation()">${_appr
      ? _dlRowHtml((asCo ? 'card-co:' : 'card:') + v.id, _artPhotoCount(), nm)
      : _dlPrintHtml(nm)}</span>
    ${_docThumbHtml(ground, _docMark(v, asCo), asCo
      ? _docPreviewAsCo(v) : _docPreview(_renderHistoricalDoc, v))}
    <span class="doc-card-b">
      <span class="doc-card-nm">${esc(nm)}</span>
      <span class="doc-id">${asCo ? esc('\u2192 ' + versionLabel(v)) : esc(_sowIdFor(v.id))}</span>
      <span class="doc-card-meta">${esc(v.at)}</span>
      <span class="doc-card-r">
        ${tag.tag ? `<span class="${_tagClass(tag.tag, tag.tagCls)}">${esc(tag.tag)}</span>` : ''}
        <b class="doc-card-amt">${esc(_recMoney(dollars(v.budget)))}</b>
      </span>
    </span>
  </div>`;
}
function _docGroupHtml(title, desc, list, noCount, dateLbl, asCo, pickable){
  if(!list.length) return '';
  /* Only settled documents can be pulled out, so they are the ones the
     section's export offers and counts — a pile of three change orders
     with one still in draft offers two. */
  const expN = list.filter(v => !_docIsDraft(v)).length;
  pickable = !!pickable && expN > 0;
  /* Row-by-row picking is gone — no checkbox column, no selection bar.
     The section downloads what is in it. */
  const picking = false;
  const body = (DOCS_VIEW === 'cards')
    ? `<div class="doc-grid">${list.map(v => _docCardHtml(v, asCo)).join('')}</div>`
    /* The section's own date label has to reach the card layout too.
       Narrow, the header row is gone and each value states what it is
       from a ::before — which was a flat 'Date' on every table, so
       Current Scope, Change orders and Outdated all said the same word
       under three different headings. Carried down as a custom property
       so one rule serves every section. */
    : `<div class="rec-table is-docs${picking ? ' is-picking' : ''}" style="--doc-datelbl:'${
        esc(String(dateLbl || 'Date')).replace(/'/g, '')}'">
      <div class="rec-row rec-head">
        ${picking ? '<span class="po-c-pick"></span>' : ''}
        <span class="rec-c-doc">Document</span><span class="rec-c-date">${esc(dateLbl || 'Date')}</span>
        ${/* "Orders", not "Purchase orders": on the shared spine the column is
      the width of a copy's Parent, and the longer heading wrapped to two
      lines — which made this head row taller than the one under it and
      undid the alignment the spine is for. */ ''}
        <span class="rec-c-st">Status</span><span class="rec-c-po">${
          SHOW_PURCHASE_ORDERS ? 'Orders' : ''}</span>
        <span class="rec-c-sp"></span>
        <span class="rec-c-amt">Job total</span><span class="rec-c-dl"></span>
      </div>
      ${list.map(v => _docRowHtml(v, asCo, picking, !!pickable)).join('')}
    </div>`;
  return `<section class="art-sec">
    <header class="art-sec-hdr"><div class="art-sec-hdr-l">
      ${/* No count beside the title. Every row in the section carries its
             own status, so "2 approved · 1 draft" was the same information
             summed a second time — and it sat in the heading, where the eye
             lands first, saying the least. */ ''}
      <h2 class="art-sec-title">${esc(title)}</h2>
      <p class="art-sec-desc">${esc(desc)}</p>
    </div>
    ${/* No "download all" where the only action is Print: you print one
          document at a time, so a control offering to print five of them
          is promising something that cannot happen. */ ''}
    ${(() => {
      if(!pickable) return '';
      return _dlAllHtml('sec:' + title, _artPhotoCount());
    })()}</header>
    ${body}
  </section>`;
}
/* ── Change orders ───────────────────────────────────────────────────
   A change order is not a scope; it is the document that asks for a
   change to one, and approving it raises the scope's version number.
   They had been the same row wearing two names, which is why a reader
   had to work out from a chip whether "Change Order 2" was a proposal
   or the document the job now runs on. Here they are their own pile,
   and each one opens on the tasks it touched rather than on the whole
   scope reprinted around them. */
function _renderDocsChangeOrders(){
  const list = _recVersions().slice().reverse().filter(_recIsChangeOrder);
  if(!list.length) return '';
  return _docGroupHtml('Change orders',
    'What was changed, and how it affects the job total.',
    list, false, 'Created date', true, true);
}
function _renderDocsGroups(){
  const cur = _docCurrentVersion();
  /* Every superseded SCOPE, change-order-born or not: Scope V2 is an old
     version of the scope and belongs here under that name, while the
     Change Order 1 that produced it is a different document and sits in
     the pile above under its own. One event, two documents — which is
     what they are. */
  const rest = _recVersions().slice().reverse()
    .filter(v => !cur || v.id !== cur.id);
  /* Approved, not created. A superseded scope is read for one reason —
     what was agreed, and from when — and the day somebody started
     drafting it answers neither. */
  return _docGroupHtml('Outdated scopes',
    'Earlier versions, kept for your records.',
    rest, false, 'Approved date', false, true);
}
/* ── Register ────────────────────────────────────────────────────────
   One question: how did the job total get to where it is. The cards say
   it in three figures, the classification says which of them is binding
   today, and the ledger shows every document that moved it. */
function _recVersions(){
  return VERSIONS.slice().sort((a, b) => a.num - b.num);
}
/* A version counts as settled once it is no longer being worked on or
   waiting for an answer — those two are the only tags that mean the
   number is not yet part of the job. */
function _recIsApproved(v){
  const t = (versionTag(v) || {}).tag || '';
  return t !== 'Draft';
}
/* ── Change-order contents ───────────────────────────────────────────
   A change order IS a list of the lines it touched, so its row opens to
   that list. The original scope has no caret: it is not a change, it is
   the document, and View is how you read it.

   Derived, not recorded. Nothing in this prototype stores what a change
   order did, so the lines are picked deterministically from the real
   tasks and their amounts are made to add up to the figure in the
   Change column — tell engineering this is a data-model gap, same as
   the purchase orders. */
function _recHash(x){
  let h = 0; const str = String(x);
  for(let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}
function _recDelta(v){
  const vs = _recVersions(); const i = vs.indexOf(v);
  if(i <= 0) return null;
  return dollars(v.budget) - dollars(vs[i-1].budget);
}
function _recIsChangeOrder(v){
  return v.kind !== 'closeout' && (v.num || 1) > 1;
}
/* How a version is named in the register. The ledger is a record of what
   moved the total, so every row past the first is named for the change
   order that moved it; the first is the scope everything else is
   measured from. */
function _recRowLabel(v){
  return (_recIsChangeOrder(v) && typeof changeOrderLabel === 'function'
    && changeOrderLabel(v)) || versionLabel(v);
}
/* ── What a line actually changed ─────────────────────────────────────
   "Revised" says a task moved; it does not say whether somebody swapped
   the product, re-measured it, renegotiated the rate or handed it to a
   different contractor — and those are four different conversations.
   Where a real before-snapshot exists the answer is read off it; the
   rest of the register is derived demo data, so the detail is derived
   with it, deterministically, from the same hash that picked the row. */
const _REC_WHAT = ['Product', 'Unit price', 'Quantity', 'Labor', 'Contractor'];
function _recWhat(t, verb, seed){
  if(verb === 'Added')   return ['New task'];
  if(verb === 'Removed') return ['Removed'];
  /* Real diff first, when the task carries one. */
  if(typeof coTaskDiff === 'function' && typeof taskHasAnyChangeOrder === 'function'
    && taskHasAnyChangeOrder(t)){
    const d = coTaskDiff(t);
    const got = [];
    d.fields.forEach(f => got.push(f.label === 'Task name' ? 'Name' : f.label));
    d.changed.forEach(c => c.what.forEach(w => { if(got.indexOf(w) === -1) got.push(w); }));
    if(d.added.length)   got.push('Product added');
    if(d.removed.length) got.push('Product removed');
    if(got.length) return got.slice(0, 3);
  }
  const a = _REC_WHAT[Math.abs(seed) % _REC_WHAT.length];
  /* Two about a third of the time — real revisions often move a price
     and the quantity behind it together. */
  if(Math.abs(seed) % 3 === 0){
    const b = _REC_WHAT[Math.abs(seed * 7 + 2) % _REC_WHAT.length];
    if(b !== a) return [a, b];
  }
  return [a];
}
function _recChanges(v){
  const delta = _recDelta(v);
  if(delta === null || !_recIsChangeOrder(v)) return [];
  const pool = (typeof TASKS !== 'undefined' && TASKS.length) ? TASKS : [];
  if(!pool.length) return [];
  const h = _recHash(v.id);
  const out = [];
  let sumW = 0;
  /* The OPEN change order has real staged changes sitting on real tasks,
     and three places read them: this ledger, the change order's own
     document, and the pending mark on the live scope. Deriving this list
     from a hash gave the ledger a different set of tasks from the ones
     the scope marks and the document prints — three answers to one
     question. Settled change orders have no snapshot to read, so those
     stay derived. */
  const real = [];
  if(typeof _docIsDraft === 'function' && _docIsDraft(v)
    && typeof taskHasAnyChangeOrder === 'function'){
    pool.forEach(t => { if(taskHasAnyChangeOrder(t)) real.push(t); });
  }
  if(real.length){
    real.forEach((t, k) => {
      let verb = 'Edited';
      try {
        if(typeof coTaskDiff === 'function'){
          const d = coTaskDiff(t);
          if(d && d.isNew) verb = 'Added';
          else if(d && d.isRemoved) verb = 'Removed';
        }
      } catch(e){}
      const w = ((h >> (k % 9)) % 9) + 1;
      out.push({t:t, verb:verb, w:w, what:_recWhat(t, verb, h + k)});
      sumW += w;
    });
  } else {
  const n = Math.max(1, Math.min(v.lines || 1, pool.length));
  const start = h % pool.length;
  const verbs = ['Added', 'Edited', 'Removed'];
  for(let k = 0; k < n; k++){
    const t = pool[(start + k * 3) % pool.length];
    const verb = verbs[(h + k * 5) % 3];
    const w = ((h >> (k % 9)) % 9) + 1;
    out.push({t:t, verb:verb, w:w, what:_recWhat(t, verb, h + k)});
    sumW += w;
  }
  }
  /* The listed lines take about half the move between them; the last one
     carries the rest, so the column ties to the Change figure exactly. */
  /* The remainder used to be dumped on the LAST row whatever its verb,
     which is how a row reading "Removed" came to carry +$799.12 and a
     revised figure larger than the original. Every row now takes the sign
     its verb promises, and the remainder goes to a row that can carry it:
     a removal only ever takes money off. */
  const _sign = r => (r.verb === 'Removed' ? -1 : 1);
  let acc = 0;
  out.forEach(r => {
    const mag = Math.abs(delta) * 0.8 * (r.w / sumW);
    r.amt = Math.round(_sign(r) * mag * 100) / 100;
    acc = Math.round((acc + r.amt) * 100) / 100;
  });
  const rest = Math.round((delta - acc) * 100) / 100;
  if(rest){
    const want = rest < 0 ? -1 : 1;
    const carriers = out.filter(r => _sign(r) === want);
    const tgt = carriers.length ? carriers[carriers.length - 1] : out[out.length - 1];
    if(tgt) tgt.amt = Math.round((tgt.amt + rest) * 100) / 100;
  }
  return out;
}
/* Which purchase orders came out of this document. Cancellations are not
   counted: a cancellation is the undoing of an order, not another one. */
function _recOrdersFor(v){
  let all = [];
  try { all = (_poOrders() || {}).orders || []; } catch(e){ all = []; }
  const label = versionLabel(v);
  return all.filter(o => o.src === label && !o.cancel);
}
const REC_OPEN = new Set();
function recToggleDoc(id){
  const k = String(id);
  if(REC_OPEN.has(k)) REC_OPEN.delete(k); else REC_OPEN.add(k);
  /* The register lives on two tabs now. Calling renderArtifact outright
     painted the Documents tab into whichever pane was open, so opening a
     row in Overview's Record replaced the page with the document index.
     Redraw whatever tab is actually showing. */
  if(typeof renderWork === 'function') renderWork();
  else if(typeof renderArtifact === 'function') renderArtifact();
}
/* The count opens what it counts. */
/* The orders a document produced, in the Purchase orders section of
   Documents. It used to look for the rows where it stood and give up
   when they were not there — which is every time it is pressed from
   the register, because Documents is a different tab and its rows are
   not in the page yet. It opens the tab first now, the same way the
   card's own Purchase orders link does, and then goes to the rows and
   flashes them. */
function recGoOrders(id){
  const v = VERSIONS.filter(x => x.id === id)[0];
  if(!v) return;
  REG_POP = null;
  const label = versionLabel(v);
  const flash = () => {
    /* The same set the link counted: `_recOrdersFor` drops cancelled
       orders, so a flash that took every row on this scope lit three
       rows under a link that said two. */
    const rows = [...document.querySelectorAll('.po-row')]
      .filter(r => r.getAttribute('data-src') === label
        && !r.classList.contains('is-cancel') && !r.classList.contains('po-head'));
    if(!rows.length) return false;
    rows[0].scrollIntoView({block:'center'});
    rows.forEach(r => {
      r.classList.remove('is-sought');
      void r.offsetWidth;
      r.classList.add('is-sought');
      setTimeout(() => r.classList.remove('is-sought'), 1600);
    });
    return true;
  };
  /* Already looking at Documents: just re-render it with nothing open
     on top, so the rows are reachable. */
  if(workMode === 'artifact' || splitMode === 'artifact'){
    openHistoricalId = null; openCopyId = null; openPoId = null;
    if(typeof renderArtifact === 'function') renderArtifact();
  } else if(splitMode){
    /* Keep whatever the person had beside the register. */
    const keep = (workMode === 'overview') ? splitMode : workMode;
    _setPair('artifact', keep);
    _applyWorkMode();
  } else {
    pickWorkMode('artifact');
  }
  /* The section renders on the next frame at the earliest, and the row
     set is rebuilt from scratch, so give it two before giving up. */
  let tries = 0;
  const go = () => { if(flash()) return;
    if(++tries < 8) requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
function _recMoney(n){
  const s = Math.abs(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  return (n < 0 ? '-$' : '$') + s;
}
/* What the approved total is made of. Read off the task lines rather than
   the version records, because only the lines know which money is labour
   and which is material, and which of it the resident is carrying or has
   been deferred.

   The parts are then scaled to the approved total the ledger reports. The
   seeded version budgets and the seeded task lines are two separate fixtures
   in this prototype and they do not add to the same figure; a card whose
   halves disagree with its own headline is worse than one whose proportions
   come from real lines and whose total comes from the record. */
function _recByType(){
  const o = {mat:0, lab:0, matRes:0, matDef:0, labRes:0, labDef:0};
  const tasks = (typeof TASKS !== 'undefined') ? TASKS : [];
  tasks.forEach(t => {
    const tMods = (typeof taskProductMods === 'function')
      ? [...new Set([...(t.mods || []), ...taskProductMods(t)])] : (t.mods || []);
    (typeof _pgdTaskLines === 'function' ? _pgdTaskLines(t) : []).forEach(l => {
      const amt = l.amt || 0;
      if(!amt) return;
      const mods = new Set([...tMods, ...((l.p && l.p.mods) || [])]);
      const k = l.lab ? 'lab' : 'mat';
      o[k] += amt;
      /* One bucket per line, not one per tag. A line can carry both marks,
         and counting it twice made the two "includes" figures add to more
         than the type they sit under — and the bar, which is a partition,
         ran past its own end. Who pays wins over when: resident-responsible
         money is somebody else's whether or not it has also been put off. */
      if(mods.has('tenant'))        o[k + 'Res'] += amt;
      else if(mods.has('deferred')) o[k + 'Def'] += amt;
    });
  });
  const sum = o.mat + o.lab;
  return {o, sum};
}
function _recScaleTo(total){
  const {o, sum} = _recByType();
  if(!sum) return {mat:total, lab:0, matRes:0, matDef:0, labRes:0, labDef:0};
  const f = total / sum;
  const out = {};
  Object.keys(o).forEach(k => { out[k] = o[k] * f; });
  return out;
}
/* The budget the job is being run against. One seeded figure — nothing in
   the prototype sets it, so Edit says as much rather than opening a field
   that would not persist. */
let JOB_BUDGET = 30000;

/* ── The job total, by trade ──────────────────────────────────────────
   Materials and labour answer what KIND of money it is. This answers
   what WORK it is — which is the question the register's documents are
   about, and the one the two-slice bar could never reach. Same object
   as the contractors module so the page teaches the pattern once; the
   ramp and textures are shared outright. */
function _recTradeRollup(total){
  const by = {};
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => {
    if(typeof __CO_REMOVED !== 'undefined' && __CO_REMOVED.has(t.id)) return;
    const tr = (t.gc && typeof _ovTradeOfGc === 'function') ? _ovTradeOfGc(t.gc) : 'Unassigned';
    const r = by[tr] || (by[tr] = {tr, amt:0, n:0});
    r.amt += dollars(t.cost || '$0');
    r.n++;
  });
  /* Every trade the scope touches, including the ones carrying no money
     yet. A trade with tasks and $0 against it is a real state — work
     scoped but not priced — and dropping it made the breakdown disagree
     with the contractors table two modules down. */
  const list = Object.keys(by).map(k => by[k])
    .sort((a, b) => b.amt - a.amt || a.tr.localeCompare(b.tr));
  /* Scaled to the approved total, so the bar and the figure above it are
     the same money — the task costs drift from the document's number. */
  const raw = list.reduce((s, x) => s + x.amt, 0);
  if(raw && total) list.forEach(x => { x.amt = x.amt / raw * total; });
  return list;
}
/* Shut by default. The breakdown answers a question you go looking for;
   the figures above it answer the one you arrived with. */
let REG_TR_OPEN = false;
function regToggleTrades(){
  REG_TR_OPEN = !REG_TR_OPEN;
  if(typeof renderWork === 'function') renderWork();
}
function _recTradeBarHtml(total){
  const list = _recTradeRollup(total);
  if(!list.length) return '';
  const sum = list.reduce((s, x) => s + x.amt, 0) || 1;
  const un = x => x.tr === 'Unassigned';
  return `<div class="reg-tr${REG_TR_OPEN ? '' : ' is-shut'}">
    <div class="reg-tr-hd">
      <span class="reg-k reg-k-bar">Trade breakdown</span>
      <button type="button" class="ov-link" onclick="regToggleTrades()"
        aria-expanded="${REG_TR_OPEN}">${REG_TR_OPEN ? 'Hide' : 'Show'}</button>
    </div>
    ${!REG_TR_OPEN ? '' : `
    <div class="reg-tr-bar" role="img" aria-label="Job total by trade">
      ${list.map((x, i) => {
        const w = x.amt / sum * 100;
        if(w < 0.3) return '';
        return `<span class="ov-gc-seg${un(x) ? ' is-un' : ' ' + _ovGcTx(i)}" data-gc="${esc(x.tr)}"
          style="width:${w.toFixed(3)}%;${un(x) ? '' : `background-color:${_ovGcInk(i)}`}"
          onmouseenter="ovGcHi('${esc(x.tr).replace(/'/g, "\\'")}')" onmouseleave="ovGcHi('')"
          title="${esc(x.tr)} · ${esc(_recMoney(x.amt))}"></span>`;
      }).join('')}
    </div>
    <div class="reg-tr-legs">
      ${list.map((x, i) => `<div class="reg-tr-leg" data-gc="${esc(x.tr)}"
        onmouseenter="ovGcHi('${esc(x.tr).replace(/'/g, "\\'")}')" onmouseleave="ovGcHi('')">
        <span class="reg-tr-nm"><span class="ov-gc-sw${un(x) ? ' is-un' : ' ' + _ovGcTx(i)}"${
          un(x) ? '' : ` style="background-color:${_ovGcInk(i)}"`}></span>${esc(x.tr)}</span>
        <span class="reg-tr-n">${x.n}<i> task${x.n === 1 ? '' : 's'}</i></span>
        <span class="reg-tr-amt">${esc(_recMoney(x.amt))}</span>
      </div>`).join('')}
    </div>`}
  </div>`;
}
function _renderRegisterSection(opts){
  const slim = !!(opts && opts.slim);
  const vs = _recVersions();
  const base = vs[0] || {budget:'$0', at:'', lines:0};
  const approvedVs = vs.filter(_recIsApproved);
  const latest = approvedVs.length ? approvedVs[approvedVs.length - 1] : base;
  const latestAmt = dollars(latest.budget);
  const working = vs[vs.length - 1] || base;
  const workingAmt = dollars(working.budget);
  const t = _recScaleTo(latestAmt);

  const pct = n => latestAmt ? (n / latestAmt * 100) : 0;
  /* Each type's bar runs plain, then the resident-responsible share, then
     the deferred share — the two qualified slices sit at the end of their
     own type so the eye reads "this much of the labour", not "this much of
     the job". The plain head is what is left after both. */
  const seg = (cls, n, key) => n > 0.004 * latestAmt
    ? `<span class="reg-bar-s ${cls}" style="width:${pct(n).toFixed(3)}%"
        data-leg="${key}" onmouseenter="regLegHi('${key}')"
        onmouseleave="regLegHi('')"></span>` : '';
  const bar = `<div class="reg-bar" role="img"
      aria-label="Materials ${_recMoney(t.mat)}, labor ${_recMoney(t.lab)}">
    ${seg('is-mat', t.mat - t.matRes - t.matDef, 'mat')}${
      seg('is-mat is-res', t.matRes, 'mat-res')}${seg('is-mat is-def', t.matDef, 'mat-def')}
    ${seg('is-lab', t.lab - t.labRes - t.labDef, 'lab')}${
      seg('is-lab is-res', t.labRes, 'lab-res')}${seg('is-lab is-def', t.labDef, 'lab-def')}
  </div>`;

  /* Each half of the money opens the place that half is actually settled.
     Materials are bought, so they open the purchase orders; labour is
     owed to people, so it opens who it is owed to. The old behaviour sent
     both to the same filtered editor, which answered neither question. */
  const leg = (cls, name, kind, amt, res, def) => { const k = cls.replace('is-', '');
    return `<div class="reg-leg">
      <button type="button" class="reg-leg-nm" data-leg="${k}" onclick="${kind === 'labor'
        ? 'recLaborPop(event)' : 'recGoPurchaseOrders()'}"
        title="${kind === 'labor' ? 'Labor by contractor' : 'Go to the purchase orders'}">
        <span class="reg-sw ${cls}"></span>${esc(name)}<span class="reg-leg-go">&rsaquo;</span>
      </button>
      ${kind === 'labor' && REG_POP === 'labor' ? _regLaborPopHtml(amt) : ''}
      <span class="reg-leg-v" data-leg="${k}">${esc(_recMoney(amt))}</span>
      ${res > 0 ? `<span class="reg-leg-in" data-leg="${k}-res"><span class="reg-sw ${cls} is-res"></span>${esc(_recMoney(res))} resident responsible</span>` : ''}
      ${def > 0 ? `<span class="reg-leg-in" data-leg="${k}-def"><span class="reg-sw ${cls} is-def"></span>${esc(_recMoney(def))} deferred</span>` : ''}
    </div>`; };

  /* Newest first. The ledger answers "where is the total now and what moved
     it there", so the document that set today's figure is the one to read
     first; the original scope is the floor of the stack, not its headline. */
  const ordered = vs.slice().reverse();
  const rows = ordered.map(v => {
    const i = vs.indexOf(v);
    const amt = dollars(v.budget);
    const delta = i === 0 ? null : amt - dollars(vs[i-1].budget);
    const tag = versionTag(v);
    /* The baseline has no Original and no Adjustment because there is
       nothing before it — not because the figures vary. The em dash is
       spoken for: on a task row it means the lines under it disagree,
       and using it here for "no such thing" makes one mark say two
       opposite things. N/A says the column does not apply to this row. */
    const change = i === 0 ? 'N/A'
      : (delta === 0 ? 'No change'
         : (delta > 0 ? '+' : '−') + _recMoney(Math.abs(delta)).replace('-',''));
    const isCO = _recIsChangeOrder(v);
    /* The slim table opens its rows too. It was a list of totals with no
       way to ask where any of them came from — which is the one question
       a summary invites — so the figures above and the documents below
       sat on the same card with nothing joining them. */
    const open = REC_OPEN.has(String(v.id));
    const caret = isCO
      ? `<button type="button" class="rec-caret${open ? ' is-open' : ''}"
          onclick="recToggleDoc('${esc(v.id)}')" aria-expanded="${open}"
          title="${open ? 'Hide what this change order did' : 'Show what this change order did'}"
          ><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>`
      : `<span class="rec-caret is-blank" aria-hidden="true"></span>`;
    const ords = _recOrdersFor(v);
    const _oTxt = ords.length + ' P.O.' + (ords.length === 1 ? '' : "'s");
    const ordLink = !ords.length ? `<i class="rec-none">None</i>`
      : (!SHOW_PURCHASE_ORDERS ? `<span class="rec-ord is-flat">${_oTxt}</span>`
      : `<button type="button" class="rec-ord" onclick="recGoOrders('${esc(v.id)}')"
          title="Show the purchase orders this document produced"
          >${_oTxt}</button>`);
    return `<div class="rec-row${open ? ' is-open' : ''}">
      ${/* The caret gets the row's first cell rather than riding in front
            of the document name — between the date and the name it read
            as punctuation, not as the control that opens the row. */ ''}
      <span class="rec-c-car">${caret}</span>
      ${/* What this ledger lists is what MOVED the job total, and a row
            that moved it is a change order — which is why it opens onto
            the items it changed rather than onto a whole scope. Naming it
            for the scope version it produced made the row promise a
            document it does not show. The first row is the baseline the
            rest are measured from, so it keeps the scope's own name. */ ''}
      ${/* The date rides with the name rather than holding a column of
            its own: it is part of naming the document — which Change
            Order 2, the one from April 30 — and as a column it put a
            112px track between the name and everything the row is
            actually compared on. The orders it produced drop underneath,
            where a second link stops competing with the name. */ ''}
      <span class="rec-c-doc" data-lbl="Document">
        <span class="rec-doc-l"><button type="button" class="rec-nm rec-nm-go"
          onclick="event.stopPropagation();${isCO
            ? `docsOpenChange('${esc(v.id)}')` : `docsOpen('${esc(v.id)}')`}"
          title="Click to view document"
          >${esc(_recRowLabel(v))}</button><span class="rec-doc-at">${esc(v.at)}</span></span>
</span>
      ${/* Its own column where there is room for one. The orders a
            document produced are a fact about it like the status and the
            figures, not a footnote to its name — and under the name they
            made a two-line cell beside four one-line ones. */ ''}
      ${/* No purchase-order column on Overview. This ledger is about what
            moved the job total; which orders a document produced is a
            fact about the document, and the cabinet's own table is
            where it is read. */ ''}
      <span class="rec-c-st" data-lbl="Status">${tag.tag
        ? `<span class="${_tagClass(tag.tag, tag.tagCls)}">${esc(tag.tag)}</span>` : ''}</span>
      ${slim ? '' : `<span class="rec-c-ln" data-lbl="Products">${esc(String(_docProductCount() || '—'))}</span>`}
      ${/* Where the job stood before this document, so the row reads the
            same way its detail does: original, adjustment, revised. */ ''}
      <span class="rec-c-og" data-lbl="Original">${delta === null ? 'N/A' : esc(_recMoney(amt - delta))}</span>
      ${/* A change order still in draft has not moved the job total yet —
            it is a figure waiting on somebody's decision, which is the
            one thing this system paints red. The same red the card above
            puts on the pending line, on the row that produced it, so the
            two read as one fact rather than two. Approved, it goes back
            to ink: the decision has been made and the figure is just
            what happened. */ ''}
      ${/* Gated on SCOPE_DIRTY, not on the document being a draft on its
            own: the fixture carries the same change order into step 3,
            where it would have painted red in a preset that has no
            pending change to report. SCOPE_DIRTY is the panel's own name
            for step 8 — it is set by that preset's coDraft flag and by
            nothing else. */ ''}
      <span class="rec-c-ch${(isCO && SCOPE_DIRTY
        && typeof _docIsDraft === 'function' && _docIsDraft(v))
        ? ' is-pending' : ''}" data-lbl="Adjustment">${esc(change)}</span>
      <span class="rec-c-amt" data-lbl="Job total">${esc(_recMoney(amt))}</span>
    </div>${open ? _recDetailHtml(v) : ''}`;
  }).join('');

  return `<section class="art-sec">
    <header class="art-sec-hdr">
      <div class="art-sec-hdr-l">
        <h2 class="art-sec-title">Register</h2>
        <p class="art-sec-desc">What the job costs today, and every document that changed it.</p>
      </div>
    </header>
    <div class="reg-card">
      ${/* One row, four figures, all at reading size. They were a 38px
            headline, an 18px budget and two more 38px numbers stacked
            down the card — four different weights for four facts of the
            same kind, taking a screen's height to say what a single row
            says. What the job is worth, what it may cost, and the two
            halves it is made of: one row, read left to right. */ ''}
      ${/* Both totals, always, even when they agree. Collapsing to one
            removed a duplicate figure but also removed the fact that
            there ARE two — and the day they diverge is the day someone
            needs to have known that. Approved is what the job is billed
            against; current is what it would be if the open change order
            lands. Equal numbers under two labels say "nothing pending"
            as clearly as different ones say the opposite. */ ''}
      ${/* Three groups, in the order they get asked about: what the job
            stands at today, what that is made of, and what it is being
            measured against. The rules are the grouping — without them
            five cells read as one undifferentiated row and the eye has
            to work out which figures belong together. */ ''}
      ${/* One figure leads and four support it. Five cells in a row said
            these were five peers to be read left to right, and they are
            not: one is the job's cost, two are the halves it is made of,
            one is the same measure before the pending change, and one is
            not a cost at all but the target it is judged against. The
            lead carries the weight; the rest sit together in a quiet
            block beside it, which also ends the question of what they
            should line up with — nothing is pretending to be a column
            any more. */ ''}
      ${/* One control, in the corner every other module on this page puts
            it — and it opens the one field on the card that is anybody's
            to set. Everything else here is the record describing itself:
            what the job costs, what it is made of, what was approved.
            The budget is the only number somebody decides. */ ''}
      <div class="reg-row">
        ${_ovEditBtn(REG_BUDGET_EDIT, 'recEditBudget()', 'the job budget')}
        <div class="reg-lead">
          <span class="reg-k">Current job total</span>
          <span class="reg-v is-lead">${esc(_recMoney(workingAmt))}</span>
          ${/* The difference belongs to this figure, under it, not on a
                line of its own below the row — floating there it read as
                a footnote to whichever cell happened to sit above it. */ ''}
          ${/* What is pending is a CHANGE ORDER, not a scope version: the
                scope it would produce does not exist until somebody
                approves it, so naming it here promised a document that
                cannot be read yet, and the link opened the whole scope
                instead of the change being asked for. Red, because this
                is the one figure on the card that is a change order
                waiting on a decision — the colour the system reserves
                for exactly that — rather than a number over budget. */ ''}
          ${/* Named, not linked. The ledger directly below lists that same
                change order with a row that opens it, and two routes to
                one document from one card made the card look like a
                navigation bar. This line's job is to say what the figure
                above it is waiting on. */ ''}
          ${/* Nothing when nothing is pending. "Nothing pending" was a line
                of type under the headline figure reporting the absence of
                news — and it sat there on every job that has none, which
                is most of them, teaching the eye to skip the one place
                this card says something urgent. */ ''}
          ${(workingAmt !== latestAmt && working && _docIsDraft(working))
            ? `<span class="reg-sub"><span class="cost-delta is-flat">${
                _fmtDelta(workingAmt - latestAmt)}</span> pending
                <span class="reg-sub-doc">${esc(_recRowLabel(working))}</span></span>`
            : ''}
        </div>
        ${/* The breakdown on the first line, the two comparisons on the
              second: what the figure is made of, then what it is being
              measured against. */ ''}
        <div class="reg-aux">
        <div class="reg-fig">
          <span class="reg-k">Materials</span>
          <span class="reg-v"><button type="button" class="reg-v-go"
            onclick="recGoPurchaseOrders()" title="Go to the purchase orders"
            >${esc(_recMoney(t.mat))}</button></span>
        </div>
        <div class="reg-fig">
          <span class="reg-k">Labor</span>
          ${/* Labour is owed to contractors, and the contractors module
                further down this page already says who holds what and what
                it is worth to them. A popover repeating a cut of that was
                a second, smaller answer to a question the page answers in
                full below. */ ''}
          <span class="reg-v"><button type="button" class="reg-v-go"
            onclick="recGoContractors()" title="Go to the contractors"
            >${esc(_recMoney(t.lab))}</button></span>
        </div>
        <div class="reg-fig">
          <span class="reg-k">Approved job total</span>
          <span class="reg-v">${esc(_recMoney(latestAmt))}</span>
        </div>
        <div class="reg-fig">
          <span class="reg-k">Job budget</span>
          <span class="reg-v">${REG_BUDGET_EDIT
            ? `<span class="reg-budget-in"><b>$</b><input type="text" id="regBudgetIn"
                value="${JOB_BUDGET.toFixed(2)}" inputmode="decimal"
                onblur="recSaveBudget(this)"
                onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}
                  if(event.key==='Escape'){REG_BUDGET_EDIT=false;renderWork();}"></span>`
            : esc(_recMoney(JOB_BUDGET))}</span>
        </div>
        </div>
      </div>
      ${/* No trade breakdown. The Contractors module below answers the
            same question with the same bar, and a second copy of it
            inside the register made the card about the split rather than
            about where the total stands. */ ''}
    </div>
    ${/* No header row. A row here opens onto a table of its own, and two
          header bands — one for the ledger, one for the detail inside it —
          read as two tables nested rather than one with its rows unpacked.
          The ledger's labels moved onto the rows themselves, above each
          figure, which is where a row that can grow a table underneath it
          needs them anyway. */ ''}
    <div class="rec-table is-reg${slim ? ' is-slim' : ''}">
      ${rows}
      ${/* No total row. The approved figure is the first thing on the
            card above, and a ledger that restates its own headline at
            the bottom invites the reader to check one against the other
            — which is work, for an answer they already had. */ ''}
    </div>
  </section>`;
}
function recJumpKind(kind){
  if(typeof setRailKind === 'function') setRailKind(kind);
  if(typeof pickWorkMode === 'function') pickWorkMode('shop');
}
/* ── Materials → the orders they were bought on ───────────────────── */
function recGoPurchaseOrders(){
  REG_POP = null;
  if(workMode !== 'artifact' && splitMode !== 'artifact'){
    if(splitMode){
      const keep = (workMode === 'overview') ? splitMode : workMode;
      _setPair('artifact', keep);
      _applyWorkMode();
    } else {
      pickWorkMode('artifact');
    }
  } else {
    openHistoricalId = null; openCopyId = null; openPoId = null;
    if(typeof renderArtifact === 'function') renderArtifact();
  }
  const go = () => {
    const el = document.querySelector('.po-table, .po-cards');
    if(!el) return false;
    el.scrollIntoView({block:'start'});
    return true;
  };
  requestAnimationFrame(() => { if(!go()) requestAnimationFrame(go); });
}
/* The contractors module, on this same page. */
function recGoContractors(){
  REG_POP = null;
  const land = () => {
    const el = document.querySelector('.ov-gc-card');
    if(!el) return false;
    el.scrollIntoView({block:'start', behavior:'smooth'});
    return true;
  };
  if(workMode !== 'overview' && splitMode !== 'overview'){
    if(typeof pickWorkMode === 'function') pickWorkMode('overview');
  }
  requestAnimationFrame(() => { if(!land()) requestAnimationFrame(land); });
}
/* ── Labour → who it is owed to ───────────────────────────────────── */
let REG_POP = null;
function recLaborPop(e){
  if(e) e.stopPropagation();
  REG_POP = (REG_POP === 'labor') ? null : 'labor';
  if(typeof renderWork === 'function') renderWork();
}
function recClosePop(e){
  if(e) e.stopPropagation();
  REG_POP = null;
  if(typeof renderWork === 'function') renderWork();
}
/* Labour by the company that will invoice for it, scaled to the same
   figure the bar shows so the two can never disagree. */
function _regLaborByGc(total){
  const by = {};
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => {
    const gc = t.gc || 'Unassigned';
    let amt = 0;
    (typeof _pgdTaskLines === 'function' ? _pgdTaskLines(t) : []).forEach(l => {
      if(l.lab && l.amt > 0) amt += l.amt;
    });
    if(!by[gc]) by[gc] = {gc:gc, amt:0, n:0};
    by[gc].n++;
    by[gc].amt += amt;
  });
  const list = Object.keys(by).map(k => by[k]).filter(x => x.amt > 0);
  const raw = list.reduce((a, x) => a + x.amt, 0) || 1;
  const f = total / raw;
  list.forEach(x => { x.amt *= f; });
  return list.sort((a, b) => b.amt - a.amt);
}
function _regLaborPopHtml(total){
  const list = _regLaborByGc(total);
  return `<div class="reg-pop" onclick="event.stopPropagation()">
    <div class="reg-pop-hd">
      <span class="reg-pop-k">Labor by contractor</span>
      <button type="button" class="reg-pop-x" onclick="recClosePop(event)"
        aria-label="Close">&times;</button>
    </div>
    ${list.map(x => `<div class="reg-pop-row">
      <span class="reg-pop-nm">${esc(x.gc)}</span>
      <span class="reg-pop-n">${x.n} task${x.n === 1 ? '' : 's'}</span>
      <span class="reg-pop-v">${esc(_recMoney(x.amt))}</span>
    </div>`).join('')}
    <div class="reg-pop-row is-total">
      <span class="reg-pop-nm">Labor</span><span class="reg-pop-n"></span>
      <span class="reg-pop-v">${esc(_recMoney(total))}</span>
    </div>
    <p class="reg-pop-note">Rates from the Cost Book, copied at approval.</p>
  </div>`;
}
if(!window._regPopKeys){
  window._regPopKeys = true;
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && REG_POP) recClosePop();
  });
  document.addEventListener('mousedown', () => { if(REG_POP) recClosePop(); }, true);
}
/* The budget is the one figure on this card a person sets rather than the
   job earning it, so it is the one that opens for typing in place. */
let REG_BUDGET_EDIT = false;
function recEditBudget(){
  REG_BUDGET_EDIT = true;
  if(typeof renderWork === 'function') renderWork();
  requestAnimationFrame(() => {
    const el = document.getElementById('regBudgetIn');
    if(el){ el.focus(); el.select(); }
  });
}
function recSaveBudget(el){
  const n = parseFloat(String(el && el.value || '').replace(/[^0-9.\-]/g, ''));
  if(isFinite(n) && n >= 0) JOB_BUDGET = Math.round(n * 100) / 100;
  REG_BUDGET_EDIT = false;
  if(typeof renderWork === 'function') renderWork();
}
/* Only the scope opens. The change orders are listed because the register
   has to account for them, not because this prototype has documents
   behind them — so they carry no link rather than a dead one. */
/* Every row opens. Only the first one used to, on the grounds that the
   change orders had no document behind them — but a register whose rows
   mostly do nothing teaches you not to click any of them, and the document
   renderer takes any version it is handed. */
/* What the change order did, in the change order's own terms: the line,
   what happened to it, and what it moved. */
/* ── Hover cards for the register's changes ───────────────────────────
   A group row and a line row both abbreviate heavily — a group is a name
   and a total, a line is a task name and a SKU. The card is where the
   thing itself is: a picture of it, what it is, and the three figures
   that were cut to make the row fit. Served through the table's existing
   tooltip, so there is one hover language on the page rather than two.

   Key is "<kind>:<id>", kept in the attribute because the rows are
   rebuilt on every render and a closure would not survive. */
function _recHovHtml(key){
  const i = String(key).indexOf(':');
  const kind = key.slice(0, i), id = key.slice(i + 1);
  const shot = `<span class="rh-shot" aria-hidden="true"></span>`;
  if(kind === 't'){
    const t = (typeof TASKS !== 'undefined')
      ? TASKS.find(x => String(x.id) === String(id)) : null;
    if(!t) return '';
    const ls = (typeof _pgdTaskLines === 'function') ? _pgdTaskLines(t) : [];
    const l = ls.find(x => !x.lab) || ls[0] || null;
    /* Over a row in the register, the card answers the register's
       question: what this document did to this task. Over anything else
       it describes the task, which is what the row there is about. */
    const c = _REC_CHG && _REC_CHG[String(t.id)];
    if(c){
      const said = {Added:'Added to the scope', Removed:'Removed from the scope',
        Edited:'Edited'}[c.verb] || c.verb;
      const kv = [
        ['Original', c.was ? _moneyStr(c.was) : '—'],
        ['Adjustment', (c.amt < 0 ? '−' : '+') + _moneyStr(Math.abs(c.amt))],
        ['Revised', _moneyStr(c.now)],
      ];
      return shot + `<div class="rh-body">
        <span class="rh-eyebrow">Task${t.room ? ' · ' + esc(t.room) : ''}</span>
        <span class="rh-nm">${esc(t.name || '')}</span>
        <span class="rh-verb is-${esc(String(c.verb).toLowerCase())}">${esc(said)}</span>
        ${/* On an edit, which fields moved — the whole reason a reader
              stops on the row at all. */ ''}
        ${(c.verb === 'Edited' && c.what && c.what.length)
          ? `<p class="rh-desc">${esc(c.what.join(' \u00b7 '))}</p>`
          : (l && l.name ? `<p class="rh-desc">${esc(l.name)}</p>` : '')}
        <div class="rh-kv">${kv.map(([k, v]) =>
          `<span class="rh-k">${esc(k)}</span><span class="rh-v">${esc(String(v))}</span>`).join('')}</div>
      </div>`;
    }
    const kv = [];
    if(l && l.qty) kv.push(['Quantity', _pgdFmtQty(l.qty)]);
    kv.push(['Contractor', t.gc || 'Unassigned']);
    kv.push(['Amount', _moneyStr(dollars(t.cost || '$0'))]);
    return shot + `<div class="rh-body">
      <span class="rh-eyebrow">Product${t.room ? ' · ' + esc(t.room) : ''}</span>
      <span class="rh-nm">${esc((l && l.name) || t.name || '')}</span>
      ${t.desc ? `<p class="rh-desc">${esc(t.desc)}</p>` : ''}
      <div class="rh-kv">${kv.map(([k, v]) =>
        `<span class="rh-k">${esc(k)}</span><span class="rh-v">${esc(String(v))}</span>`).join('')}</div>
    </div>`;
  }
  /* A group: what it is worth and which tasks are in it, which is the one
     thing the collapsed row cannot say. */
  const room = id;
  const items = (typeof TASKS !== 'undefined')
    ? TASKS.filter(t => t.room === room) : [];
  if(!items.length) return '';
  const sum = items.reduce((s, t) => s + dollars(t.cost || '$0'), 0);
  return shot + `<div class="rh-body">
    <span class="rh-eyebrow">Group</span>
    <span class="rh-nm">${esc(room)}</span>
    <span class="rh-meta">${items.length} task${items.length === 1 ? '' : 's'}
      <i>·</i> ${esc(_moneyStr(sum))}</span>
    <p class="rh-desc">${esc(items.map(t => t.name).join(' · '))}</p>
  </div>`;
}
/* \u2500\u2500 What a document did \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
   Grouped, because a change order is read a room at a time \u2014 "what
   happened in the kitchen" is the question, and a flat list of seven
   lines from five rooms makes the reader sort them. The summary line
   says the shape of it before any of it is opened, so a reader can
   decide whether to go in at all. */
/* A changed product in the record → that product in the editor. The
   record tells you something moved; the next thing anybody wants is the
   line it moved on, and docToEditor already knows how to open the editor
   beside whatever you were reading and scroll to it. */
function recGoProduct(taskId, pid){
  const t = (typeof TASKS !== 'undefined' ? TASKS : []).find(x => String(x.id) === String(taskId));
  if(!t) return;
  if(typeof docToEditor === 'function') docToEditor(t.id, pid);
  else if(typeof selectTask === 'function') selectTask(t.id);
}
/* What a changed task stood at before the change. Added tasks had no
   before; a removed one was worth whatever the change took away. For
   everything else it is today's cost less the move. */
/* What each changed task did, keyed by task, for the hover card. */
let _REC_CHG = {};
function _recWasOf(r){
  if(!r) return null;
  if(r.verb === 'Added')   return null;
  if(r.verb === 'Removed') return Math.abs(r.amt || 0);
  const now = (typeof dollars === 'function') ? dollars(r.t.cost) : (r.t.cost || 0);
  return Math.max(0, Math.round((now - (r.amt || 0)) * 100) / 100);
}
function _recDetailHtml(v){
  const rows = _recChanges(v);
  if(!rows.length) return '';
  /* One flat list of the tasks that moved, in group order. The groups
     used to be a level you opened first, which put a click and a count
     between the reader and the only question this block answers: which
     tasks changed, and by how much. The group is still named — it leads
     the task, where it is context rather than a door. */
  /* The hover card speaks from the row it is over, so the row's change
     is kept where the card can find it. Rebuilt each render, because a
     task can be in one document's changes and not another's. */
  _REC_CHG = {};
  rows.forEach(r => {
    const was = _recWasOf(r);
    _REC_CHG[String(r.t.id)] = {verb:r.verb, what:(r.what || []).slice(),
      was:was, amt:r.amt || 0,
      now:Math.max(0, Math.round(((was || 0) + (r.amt || 0)) * 100) / 100)};
  });
  /* Contractor first, then group, then task. A change order is read by
     the person who has to go and tell somebody — and that somebody is a
     contractor, so their rows belong together. Unassigned work sorts to
     the end, where it reads as the part of this change nobody has been
     told about yet. */
  const ordered = rows.slice().sort((a, b) => {
    const ga = (a.t && a.t.gc) || '', gb = (b.t && b.t.gc) || '';
    if(!ga !== !gb) return ga ? -1 : 1;
    if(ga !== gb) return ga < gb ? -1 : 1;
    const ra = (a.t && a.t.room) || '', rb = (b.t && b.t.room) || '';
    if(ra !== rb) return ra < rb ? -1 : 1;
    return String((a.t && a.t.name) || '') < String((b.t && b.t.name) || '') ? -1 : 1;
  });
  /* No heading band. The ledger above already labels these columns, and a
     second row of labels inside an open row read as a second table nested
     in the first — two sets of headings, neither of them lining up with
     the other. The detail runs on the ledger's own spine instead: the
     task sits under DOCUMENT, its line count under PRODUCTS, and the
     three figures under ORIGINAL / ADJUSTMENT / JOB TOTAL, which is where
     they were always measured from. What the change order DID has no
     column of its own — it is a tag on the task, where the reader is
     already looking. */
  /* Is this the change order still being decided, or one that landed?
     Everything that reads as a proposal — the removal mark, the struck
     row, the lines a task is losing — belongs to the first kind only. */
  const _liveDoc = (typeof _docIsDraft === 'function') ? _docIsDraft(v) : false;
  return `<div class="rec-detail">
    ${/* The detail's own header. It can be here now that the ledger has
          no band of its own: this is the only set of column labels on
          screen, and it names what the rows under it actually are — the
          tasks this document moved, not the documents. */ ''}
    <div class="rec-dt-sum">
      <span class="rec-dt-sum-nm">Task</span>
      <span class="rec-dt-sum-gc">Contractor</span>
      <span class="rec-dt-sum-st">Status</span>
      <span class="rec-dt-sum-ln">Lines</span>
      <span class="rec-dt-sum-og">Original</span>
      <span class="rec-dt-sum-ch">Adjustment</span>
      <span class="rec-dt-sum-now">Revised</span>
    </div>
    ${ordered.map(r => {
      const was = _recWasOf(r);
      const now = Math.max(0, Math.round(((was || 0) + (r.amt || 0)) * 100) / 100);
      const room = (r.t && r.t.room) || '';
      const t = r.t;
      /* Which part of the row the change is IN. A row that says a
         contractor changed should put the reader's eye on the
         contractor, so that one is stated in ink and the rest stay
         quiet. */
      const _w = (r.what || []).join(' ').toLowerCase();
      const _all = r.verb !== 'Edited';
      const hot = k => _all || (
        k === 'gc' ? /contractor/.test(_w) : /name|task/.test(_w));
      /* Every line the task carries, not the first one — a change order
         is the one place you cannot afford to see part of a task. Scaled
         to the revised figure above them the same way the Amount card
         scales its lines — demo scaffolding, said so where it is done —
         so the stack adds up to the number it hangs under. */
      let _lines = (typeof _pgdTaskLines === 'function') ? (_pgdTaskLines(t) || []) : [];
      const _raw = _lines.reduce((a, l) => a + (l.amt || 0), 0) || 1;
      /* Two scales, not one: the lines are spread across what the task
         was AND across what it is now, so each line can state its own
         before, its own move and its own after — and the three columns
         add up, down the block, to the three figures on the task row
         above them. With only the "now" scale the lines could report
         where they landed and nothing about how they got there, which
         left Original and Adjustment blank on every line of a settled
         change order. */
      const _fNow = ((r.verb === 'Removed' ? 0 : now) || 0) / _raw;
      const _fWas = (was || 0) / _raw;
      /* Only on a document still waiting on a decision. A settled change
         order's removal already happened — the task is gone and the money
         came off — so striking a row through there reports a proposal
         that is years old as if it were pending, on a surface where the
         same mark means "this is about to go". Approved history is a
         record: the negative adjustment is what says the work came off.
         The hash-derived rows settled documents use pick their verbs at
         random, too, so a struck row there pointed at a task that is
         demonstrably still in the scope. */
      const _taskGone = r.verb === 'Removed' && _liveDoc;
      /* Lines this change order takes off a task that is itself staying.
         They are already out of the task, so without them an edited row
         shows one fewer product than it did and never says one went.
         Read off live staged state, so likewise only for the open one. */
      let _gone = [];
      try {
        if(_liveDoc && !_taskGone && typeof coTaskDiff === 'function'){
          const _d = coTaskDiff(t);
          if(_d && _d.removed && _d.removed.length) _gone = _d.removed;
        }
      } catch(e){ _gone = []; }
      /* What each line was, what moved it, and what it is now — in the
         three columns the row above already uses for exactly that. It
         was all in the card hung off the figure, which meant the one
         question this block exists to answer could only be read one task
         at a time, by hovering. The columns were already there. */
      let _wasMap = null;
      try {
        if(_liveDoc && typeof coTaskDiff === 'function'){
          const _d = coTaskDiff(t);
          if(_d && _d.changed && _d.changed.length){
            _wasMap = {};
            _d.changed.forEach(c => { if(c && c.k) _wasMap[c.k] = c; });
          }
        }
      } catch(e){ _wasMap = null; }
      /* ── Only the lines the change order moved ───────────────────
         The block printed every line the task holds, changed or not, so
         a change order that moved one unit price on a six-line task
         printed six rows and left the reader to find the one. On a task
         reassigned to another contractor it printed five rows where
         nothing had moved at all. A change order IS the list of what it
         changed, and a long one is rare; this one ran longer than the
         scope it was changing.

         A task the order ADDS is all new, so every line belongs to it,
         and a task it removes whole is carried by its own row. Settled
         change orders have no snapshot to filter against, so they are
         untouched — Change Order 1 and the original scope read exactly
         as before. */
      let _coNew = false;
      try {
        if(_liveDoc && typeof coTaskDiff === 'function'){
          const _d = coTaskDiff(t); _coNew = !!(_d && _d.isNew);
        }
      } catch(e){ _coNew = false; }
      if(_liveDoc && !_taskGone && !_coNew && typeof _coLineKey === 'function'){
        const moved = _lines.filter(l => _wasMap && _wasMap[_coLineKey(l)]);
        /* A product and the labour billed against it are one line item
           in two rows — showing the part without its fitting reads as a
           line that got cheaper for no reason. */
        const names = {};
        moved.forEach(l => { if(!l.lab) names[l.name] = 1; });
        _lines = _lines.filter(l =>
          moved.indexOf(l) !== -1 || (l.lab && names[l.forProd]));
      }
      const _lnSeen = {};
      /* The mark goes on the line only when the LINE is what is being
         removed. On a task that is going whole, the task row carries it
         and repeating it down every line says nothing further. */
      const _lnHtml = (l, isGone, ownMark) => {
        /* A line being taken off was worth what it was worth; what it is
           now is nothing. Everything else reads off the two scales. */
        let end = isGone ? 0 : Math.round((l.amt || 0) * _fNow * 100) / 100;
        let was = isGone ? (l.amt || 0) : Math.round((l.amt || 0) * _fWas * 100) / 100;
        /* Where the change order is still open the task carries a real
           snapshot, and a real figure beats a distributed one. */
        if(!isGone && _wasMap && typeof _coLineKey === 'function'){
          let k = _coLineKey(l);
          _lnSeen[k] = (_lnSeen[k] || 0) + 1;
          if(_lnSeen[k] > 1) k += '#' + _lnSeen[k];
          const c = _wasMap[k];
          if(c && c.before) was = c.before.amt || 0;
        }
        const d = Math.round((end - was) * 100) / 100;
        return `<div class="rec-dll${isGone ? ' is-gone' : ''}">
        <span class="rec-dll-nm">${ownMark ? _icoGone() : ''}${l.lab
          ? `<span class="rec-dll-lab">${
              (typeof _pgdLabTie === 'function') ? _pgdLabTie() : ''}Labor</span>`
          : `${(typeof _pgdSupHtml === 'function') ? _pgdSupHtml(l) : ''}<b>${
              esc(l.name || 'Item')}</b>`}</span>
        ${/* Nothing where there is nothing to say: a line this change
              order added was worth nothing before, and printing $0.00
              struck through says that less clearly than a blank. */ ''}
        <span class="rec-dll-og" data-dlbl="Original">${was
          ? esc(_recMoney(was)) : '<i class="rec-none">None</i>'}</span>
        <span class="rec-dll-q${d < 0 ? ' is-neg' : ''}" data-dlbl="Adjustment">${!d
          ? '<i class="rec-none">None</i>'
          : esc((d < 0 ? '\u2212' : '+') + _recMoney(Math.abs(d)))}</span>
        <span class="rec-dll-amt" data-dlbl="Revised">${esc(_recMoney(end))}</span>
      </div>`;
      };
      const linesHtml = _lines.map(l => _lnHtml(l, _taskGone, false)).join('')
        + _gone.map(l => _lnHtml(l, true, true)).join('');
      /* The same two cards the scope rows carry, off the same shared
         tooltip: the task card from anywhere on the row — which is where
         the task's status is read now that the column has gone — and the
         line-by-line breakdown from the figure. */
      return `<div class="rec-dl-wrap${_taskGone ? ' is-gone' : ''}"><div class="rec-dl${
        _taskGone ? ' is-gone' : ''}" data-tipid="${esc(String(t.id))}">
        ${/* No verb on the row. "Edited" down a column of rows inside a
              change order says the one thing the reader already knows —
              they opened a change order — and it was taking width off the
              task name to do it. What the change order did to this task
              is on the card hung off its figure, with the arithmetic that
              shows it. A removal keeps its mark, because that one cannot
              be read off the numbers. */ ''}
        <span class="rec-dl-nm${hot('nm') ? ' is-hot' : ''}"
          >${_taskGone ? _icoGone() : ''}${room
          ? `<i>${esc(room)}</i><span class="rec-dl-sep">/</span>` : ''}<button
          type="button" class="rec-dl-go"
          onclick="event.stopPropagation();recGoProduct('${esc(String(t.id)).replace(/'/g, "\\'")}','')"
          title="Open this task in the editor"><b>${esc(t.name || 'Task')}</b></button></span>
        <span class="rec-dl-gc${hot('gc') ? ' is-hot' : ''}" data-dlbl="Contractor" title="${esc(t.gc || 'Unassigned')}">${
          t.gc ? esc(t.gc) : '<i class="art-unassigned">Unassigned</i>'}</span>
        ${/* The same resolver the task's hover card uses, so the column and
              the card never disagree about one task. */ ''}
        <span class="rec-dl-st" data-dlbl="Status">${(() => {
          const _s = (typeof _pgdRowStatusMeta === 'function') ? _pgdRowStatusMeta(t) : null;
          return _s ? `<span class="task-status ${esc(_s.cls || '')}">${esc(_s.label)}</span>` : '';
        })()}</span>
        <span class="rec-dl-ln">${_lines.length || ''}</span>
        ${/* Nothing before it, because this change order is what added
              it — which is a fact, not a blank. */ ''}
        <span class="rec-dl-og" data-dlbl="Original">${was
          ? esc(_recMoney(was)) : '<i class="rec-none">None</i>'}</span>
        <span class="rec-dl-q${r.amt < 0 ? ' is-neg' : ''}" data-dlbl="Adjustment">${
          esc((r.amt < 0 ? '−' : '+') + _recMoney(Math.abs(r.amt)))}</span>
        <span class="rec-dl-amt" data-dlbl="Revised" data-tipamt="${esc(String(t.id))}">${esc(_recMoney(now))}</span>
      </div>${linesHtml}</div>`;
    }).join('')}
  </div>`;
}
function _recViewHtml(v, toDocs){
  const go = toDocs ? `docsOpen('${esc(v.id)}')` : `openHistorical('${esc(v.id)}')`;
  return `<button type="button" class="rec-view" onclick="${go}"
    title="Open ${esc(versionLabel(v))}${toDocs ? ' in Documents' : ''}">View</button>`;
}
/* One home for documents. Opening one from Overview hands you to the
   Documents tab rather than drawing a sheet inside a tab that is about
   where the job stands — so you always land in the same place, and can
   see what else is in the cabinet. */
function docsOpen(id){
  DOC_AS_CO = null;
  if(workMode !== 'artifact' && splitMode !== 'artifact'){
    if(splitMode){
      const keep = (workMode === 'overview') ? splitMode : workMode;
      _setPair('artifact', keep);
      _applyWorkMode();
    } else {
      /* Beside what you were reading, not instead of it. Opening a
         document from the Overview's ledger replaced the ledger, so the
         figures you clicked from were gone by the time the document
         arrived — and getting back to them was a tab away. */
      if(typeof isSplittable === 'function' && isSplittable(workMode)){
        _setPair('artifact', workMode);
        _applyWorkMode();
      } else {
        pickWorkMode('artifact');
      }
    }
  }
  openHistorical(id);
  _artToTop();
}
/* ── Purchase orders ─────────────────────────────────────────────────
   What was actually bought, against which version of the scope. This
   replaces the Historical artifacts list, which restated the register's
   own ledger one row at a time — the register already says what each
   version was worth and opens each document, so a second table of the
   same three rows was the same audit trail printed twice.

   The orders are derived from the material lines rather than seeded, so
   they agree with the bar above them: every supplier's non-deferred
   materials become that supplier's orders, and the deferred ones are
   named at the bottom as still waiting for a change order. */
/* ── The market, as a drawer ──────────────────────────────────────────
   A market is not a field on this job: it is a record of its own, with
   zip codes, defaults for new jobs and the people who work in it. Typing
   over it in the job's identity strip the way you would a bed count said
   the opposite — that one job could rename the market it belongs to. So
   the name is a way in, and what opens is the market itself. */
let MARKET = null;
function _mktSeed(){
  if(MARKET) return MARKET;
  const P = (typeof PROPERTY !== 'undefined') ? PROPERTY : {};
  MARKET = {
    name: P.market || 'Wilmington',
    zips: [String(P.zip || '28401')],
    template: 'Kai Base Template 1_2_26',
    managers: ['C. Martin'],
    contractors: (typeof CONTRACTORS !== 'undefined') ? CONTRACTORS.slice(0, 6) : [],
    users: ['T. Oyelaran', 'A. Novak', 'G. Han', 'M. Abbott'],
  };
  return MARKET;
}
let _MKT_DRAFT = null;
function openMarketDrawer(){
  const m = _mktSeed();
  _MKT_DRAFT = JSON.parse(JSON.stringify(m));
  _mktEnsureDom();
  _mktRender();
  document.body.classList.add('mkt-open');
  const el = document.getElementById('mktDw');
  if(el) el.hidden = false;
  requestAnimationFrame(() => { const n = document.getElementById('mktName'); if(n) n.focus(); });
}
function closeMarketDrawer(){
  _MKT_DRAFT = null;
  document.body.classList.remove('mkt-open');
  const el = document.getElementById('mktDw');
  if(el) el.hidden = true;
}
function mktSave(){
  if(_MKT_DRAFT){
    MARKET = JSON.parse(JSON.stringify(_MKT_DRAFT));
    if(typeof PROPERTY !== 'undefined') PROPERTY.market = MARKET.name;
  }
  closeMarketDrawer();
  if(typeof renderWork === 'function') renderWork();
  if(typeof toast === 'function') toast('Market updated');
}
function _mktEnsureDom(){
  if(document.getElementById('mktDw')) return;
  const w = document.createElement('div');
  w.id = 'mktDw'; w.className = 'mkt-dw'; w.hidden = true;
  w.innerHTML = '<div class="mkt-dw-scrim" onclick="closeMarketDrawer()"></div>'
    + '<aside class="mkt-dw-panel" role="dialog" aria-modal="true" aria-labelledby="mktDwTtl">'
    + '<header class="mkt-dw-hd"><span class="mkt-dw-l">'
    + '<span class="mkt-dw-eye">Market</span>'
    + '<span class="mkt-dw-ttl" id="mktDwTtl"></span></span>'
    + '<button type="button" class="mkt-dw-x" onclick="closeMarketDrawer()" aria-label="Close">'
    + '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg></button></header>'
    + '<div class="mkt-dw-body" id="mktDwBody"></div>'
    + '<footer class="mkt-dw-ft"><button type="button" class="mkt-btn" onclick="closeMarketDrawer()">Cancel</button>'
    + '<button type="button" class="mkt-btn is-go" onclick="mktSave()">Update market</button></footer>'
    + '</aside>';
  document.body.appendChild(w);
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && document.body.classList.contains('mkt-open')) closeMarketDrawer();
  });
}
function mktAdd(key, input){
  const v = String(input.value || '').trim();
  if(!v || !_MKT_DRAFT) return;
  if(_MKT_DRAFT[key].indexOf(v) === -1) _MKT_DRAFT[key].push(v);
  input.value = '';
  _mktRender();
}
function mktKey(e, key, input){
  if(e.key === 'Enter'){ e.preventDefault(); mktAdd(key, input); }
  else if(e.key === 'Backspace' && !input.value && _MKT_DRAFT && _MKT_DRAFT[key].length){
    _MKT_DRAFT[key].pop(); _mktRender();
  }
}
function mktDrop(key, i){
  if(!_MKT_DRAFT) return;
  _MKT_DRAFT[key].splice(i, 1);
  _mktRender();
}
function mktSet(key, v){ if(_MKT_DRAFT) _MKT_DRAFT[key] = v; }
/* A field of chips with a line to type on. The chips come first on
   narrow rows and wrap; the input keeps the last line to itself so it is
   always somewhere to click. */
function _mktTokens(key, ph, items){
  return `<div class="mkt-tok" onclick="this.querySelector('input').focus()">
    <input type="text" class="mkt-tok-in" placeholder="${esc(ph)}"
      onkeydown="mktKey(event,'${key}',this)" onblur="mktAdd('${key}',this)">
    ${items.length ? `<div class="mkt-chips">${items.map((v, i) => `<span class="mkt-chip">${esc(v)}
      <button type="button" onclick="event.stopPropagation();mktDrop('${key}',${i})"
        aria-label="Remove ${esc(v)}"><svg viewBox="0 0 12 12" aria-hidden="true"
        ><path d="M3 3l6 6M9 3l-6 6"/></svg></button></span>`).join('')}</div>` : ''}
  </div>`;
}
function _mktRender(){
  const d = _MKT_DRAFT; if(!d) return;
  const t = document.getElementById('mktDwTtl');
  if(t) t.textContent = d.name || 'Market';
  const b = document.getElementById('mktDwBody'); if(!b) return;
  const tplOpts = ['Kai Base Template 1_2_26', 'Kai Base Template 11_4_25', 'Turn — light', 'Turn — full gut']
    .map(v => ({value: v, label: v}));
  b.innerHTML = `
    <label class="mkt-lbl" for="mktName">Name</label>
    <input id="mktName" type="text" class="mkt-in" value="${esc(d.name || '')}"
      oninput="mktSet('name',this.value);(document.getElementById('mktDwTtl')||{}).textContent=this.value">
    <span class="mkt-lbl">Zip codes</span>
    ${_mktTokens('zips', 'Type a zip code, then Enter', d.zips)}
    <hr class="mkt-rule">
    <div class="mkt-sec">Defaults for new jobs</div>
    <span class="mkt-lbl">Job template <i>Optional</i></span>
    ${(typeof hdrDdHtml === 'function')
      ? hdrDdHtml('mktTpl', d.template, tplOpts, "mktSet('template',__V__)", 'mkt-dd')
      : `<input type="text" class="mkt-in" value="${esc(d.template)}">`}
    <span class="mkt-lbl">Job managers <i>Optional</i></span>
    ${_mktTokens('managers', 'Add a manager…', d.managers)}
    <hr class="mkt-rule">
    <div class="mkt-sec">Who works here</div>
    <span class="mkt-lbl">Contractors <i>Optional</i></span>
    ${_mktTokens('contractors', 'Add a contractor…', d.contractors)}
    <span class="mkt-lbl">Users <i>Optional</i></span>
    ${_mktTokens('users', 'Add a user…', d.users)}`;
}

const PO_COST_FACTOR = 0.875;   // at cost — order amounts never carry markup
/* An order is placed BY a contractor, not with a vendor: the contractor
   is who the job owes and who answers for what turns up on site, and one
   of them may well be buying from three yards at once. The vendor is a
   fact about each line, and the document groups by it inside. */
function _poGcOf(t){
  if(t && t.gc) return t.gc;
  const tr = (typeof _ovTaskTrade === 'function') ? _ovTaskTrade(t) : '';
  const def = (tr && typeof _ovTradeDefaults === 'function')
    ? _ovTradeDefaults()[tr] : '';
  return def || 'Unassigned';
}
function _poMaterials(){
  const bySup = {};
  let defAmt = 0, defN = 0;
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => {
    const tMods = (typeof taskProductMods === 'function')
      ? [...new Set([...(t.mods || []), ...taskProductMods(t)])] : (t.mods || []);
    (typeof _pgdTaskLines === 'function' ? _pgdTaskLines(t) : []).forEach(l => {
      if(l.lab || !(l.amt > 0)) return;
      const mods = new Set([...tMods, ...((l.p && l.p.mods) || [])]);
      /* Same precedence as the bar: resident-responsible wins. Somebody is
         still buying that material, so it has an order against it — only
         the lines that are purely deferred are waiting on a change order.
         Testing deferred first put every resident-responsible line in the
         waiting pile and left the orders covering a quarter of the job. */
      if(!mods.has('tenant') && mods.has('deferred')){ defAmt += l.amt; defN++; return; }
      const gc = _poGcOf(t);
      const b = bySup[gc] || (bySup[gc] = {amt:0, n:0});
      b.amt += l.amt; b.n++;
    });
  });
  /* The same scale the register's bar uses. Without it these read the raw
     seeded line amounts while the card above reads them scaled to the
     approved total, and the orders claimed to cover "the materials on the
     bar above" with a number from a different fixture. */
  const {sum} = _recByType();
  const approvedV = _recVersions().filter(_recIsApproved).pop();
  const approvedAmt = dollars((approvedV || {budget:'$0'}).budget);
  const f = (sum ? approvedAmt / sum : 1) * PO_COST_FACTOR;
  Object.keys(bySup).forEach(k => { bySup[k].amt *= f; });
  return {bySup, defAmt: defAmt * f, defN};
}
/* Four shapes of order, in the order a job produces them: the first one
   placed against the original scope, a top-up against a change order, a
   cancellation when something sent has to come back off, and a draft
   nobody has sent yet. The first contractor carries all four because it
   is the one with enough lines to split; the rest get their one order. */
function _poOrders(){
  const {bySup, defAmt, defN} = _poMaterials();
  const sups = Object.keys(bySup);
  const out = [];
  const id = seed => {
    let h = 0; const str = String(seed);
    for(let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return 'PO-' + Math.abs(h).toString(16).toUpperCase().padStart(8, '0').slice(0, 8);
  };
  /* The date a purchase order was prepared is the date of the document it
     came out of — an order cannot predate the scope that authorised it.
     Addressed by position rather than by a literal label: the labels are
     display strings and have been renamed once already, which silently
     emptied every date on this page. */
  /* Orders exist because a document was APPROVED. Nothing is bought
     against a change order somebody is still deciding on, so a draft
     raises no orders at all — the ones it will raise do not exist until
     it lands. Only approved documents are sources here. */
  const _vs = _recVersions().filter(v => (typeof _recIsApproved === 'function')
    ? _recIsApproved(v) : !((typeof _docIsDraft === 'function') && _docIsDraft(v)));
  const vOf = i => _vs[i] || null;
  const vLbl = i => { const v = vOf(i); return v ? versionLabel(v) : ''; };
  const vAt  = i => { const v = vOf(i); return v ? v.at : ''; };
  if(!_vs.length) return {orders: out, defAmt, defN};
  /* The second approved document, when there is one: a change order that
     has landed. With only the original scope approved, everything hangs
     off that. */
  const nCo = _vs.length - 1;          // approved change orders
  const last = _vs.length - 1;
  sups.forEach((gc, si) => {
    const b = bySup[gc];
    const sup = gc;
    const cost = b.amt;
    if(si > 0 || sups.length === 1 || !nCo){
      out.push({gc, sup, src:vLbl(0), first:true, st:'approved', sub:'',
        n:b.n, amt:cost, id:id(gc + 'orig'), at:vAt(0)});
      return;
    }
    /* The lead contractor carries the shapes an approved change order
       produces: a top-up for each one that landed, a cancellation when
       something sent has to come back off, and one still sitting in
       draft \u2014 a PO is raised on approval but is not sent until somebody
       sends it. The slices are proportions of its own total, so the
       orders still add to it. */
    const each   = cost * 0.034;
    const cancel = -cost * 0.031;
    const draft  = cost * 0.042;
    const base   = cost - (each * nCo) - cancel - draft;
    out.push({gc, sup, src:vLbl(0), first:true, st:'approved', sub:'', n:b.n, amt:base, id:id(gc+'orig'), at:vAt(0)});
    for(let k = 1; k <= nCo; k++){
      out.push({gc, sup, src:vLbl(k), st:'approved', sub:'', n:1, amt:each,
        id:id(gc + 'co' + k), at:vAt(k)});
    }
    out.push({gc, sup, src:vLbl(last), st:'approved', sub:'', n:1, amt:cancel,
      id:id(gc+'cxl'), cancel:true, at:vAt(last)});
    out.push({gc, sup, src:vLbl(last), st:'draft', sub:'not sent', n:2, amt:draft,
      id:id(gc+'dft'), at:vAt(last)});
  });
  /* Orders are derived from the material lines on every render, so a
     cancellation cannot live on the object — it is kept beside them and
     applied on the way out. */
  out.forEach(o => { if(PO_CANCELLED.has(o.id)) o.cancel = true; });
  return {orders: out, defAmt, defN};
}
/* Ids of orders somebody has cancelled in this session. */
const PO_CANCELLED = new Set();
/* Which order is asking "are you sure". Cancelling voids a document a
   supplier may already be holding, so the button opens a dialogue that
   says what that does rather than acting on one click. */
let PO_CANCEL_ARM = null;
function poCancelArm(id){
  PO_CANCEL_ARM = id || null;
  _poCxlRender();
}
function poCancelDo(id){
  PO_CANCELLED.add(id); PO_CANCEL_ARM = null;
  _poCxlRender();
  if(typeof renderArtifact === 'function') renderArtifact();
  if(typeof toast === 'function') toast('Order cancelled');
}
/* Lives on the body, outside the pane that repaints under it. */
function _poCxlRender(){
  let host = document.getElementById('poCxlModal');
  const o = PO_CANCEL_ARM ? _poOrderById(PO_CANCEL_ARM) : null;
  if(!o){ if(host) host.remove(); return; }
  if(!host){
    host = document.createElement('div');
    host.id = 'poCxlModal';
    document.body.appendChild(host);
  }
  host.innerHTML = `<div class="se-modal-scrim open" onclick="poCancelArm(null)"></div>
    <div class="se-modal copy-modal open" role="dialog" aria-modal="true"
      aria-labelledby="poCxlTtl">
      <div class="se-modal-cap">Cancel purchase order</div>
      <div class="se-modal-title" id="poCxlTtl">${esc(o.gc || o.sup)} \u00b7 ${esc(o.id)}</div>
      <p class="cs-note cs-note-lead">This voids the order. It stays in the list as a
        record, marked <b>Cancelled</b>, and stops counting toward what is on order with
        ${esc(o.gc || o.sup)}. The document it came from is not changed, and nothing is
        sent to the contractor from here \u2014 tell them yourself.</p>
      <p class="cs-note">You can reinstate it afterwards.</p>
      <div class="se-modal-actions">
        <button class="se-btn se-btn-secondary" onclick="poCancelArm(null)">Keep order</button>
        <button class="se-btn se-btn-danger" onclick="poCancelDo('${esc(o.id)}')"
          >Cancel order</button>
      </div>
    </div>`;
}
if(!window._poCxlEsc){
  window._poCxlEsc = true;
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && PO_CANCEL_ARM) poCancelArm(null);
  });
}
function poUncancel(id){
  PO_CANCELLED.delete(id); PO_CANCEL_ARM = null;
  if(typeof renderArtifact === 'function') renderArtifact();
  if(typeof toast === 'function') toast('Order reinstated');
}
/* The one action a purchase order has of its own. Reinstating is only
   offered for a cancellation made here — the seeded ones are history. */
function _poCancelCta(o){
  if(!o) return '';
  if(o.cancel){
    return PO_CANCELLED.has(o.id)
      ? `<button class="hist-print-btn" onclick="poUncancel('${esc(o.id)}')"
          title="Put this order back"><svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4h4"/></svg>Reinstate</button>`
      : '';
  }
  return `<button class="hist-print-btn is-danger" onclick="poCancelArm('${esc(o.id)}')"
    title="Void this order"><svg viewBox="0 0 24 24" aria-hidden="true"
    ><circle cx="12" cy="12" r="8.5"/><path d="M6.5 6.5l11 11"/></svg>Cancel order</button>`;
}
/* An order is always produced by a document — the original scope or a
   change order — and that document is the answer to "why did we buy
   this". Source used to be a dead chip; it is the same link shared
   copies use for their parent. */
function _poSrcVersion(src){
  if(typeof VERSIONS === 'undefined') return null;
  return VERSIONS.filter(v => versionLabel(v) === String(src))[0] || null;
}
/* Confirmed and Delivered described what the supplier had done with an
   order, which nothing in Kai reports back — they were decoration. A
   purchase order has the same two states a scope does, plus the one end
   state that is its own: cancelled. That used to be a flag riding on top
   of a status, so a cancellation claimed the status of the order it
   voided. */
const PO_STATUS = {
  approved: {label:'Approved',  cls:'is-approved'},
  draft:    {label:'Draft',     cls:'is-draft'},
  cancelled:{label:'Cancelled', cls:'is-cancelled'},
};
function _poStatus(o){
  if(o && o.cancel) return PO_STATUS.cancelled;
  return PO_STATUS[(o && o.st) === 'draft' ? 'draft' : 'approved'];
}
/* ── Purchase orders, parked ──────────────────────────────────────────
   Hidden, not removed: the orders, their documents, the totals they feed
   and every renderer behind them are untouched, and one `true` here puts
   the section and its links back exactly as they were. While it is off,
   the counts a document carries stay on the page as plain text rather
   than as links — a link to a section that is not there is worse than
   no link. */
const SHOW_PURCHASE_ORDERS = false;
function _renderHistoricalSection(){
  if(!SHOW_PURCHASE_ORDERS) return '';
  const {orders, defAmt, defN} = _poOrders();
  const count = _statusCount(orders.map(o => _poStatus(o).label));

  /* Newest at the top, the same way every other list of documents on
     this tab reads. The orders are built oldest-first because each one
     is derived from the version that authorised it, so the display order
     is reversed here rather than in the data: within a supplier, newest
     first; and the supplier bands themselves are ordered by their most
     recent order, so the newest thing on the page is still the first
     thing you see. Equal dates keep the later-built one on top, which
     puts a cancellation above the order it cancels. */
  const _poTime = o => { const t = Date.parse(o.at || ''); return isFinite(t) ? t : 0; };
  const _poSort = list => list.slice().reverse()
    .map((o, i) => ({o, i})).sort((a, b) => (_poTime(b.o) - _poTime(a.o)) || (a.i - b.i))
    .map(x => x.o);
  const sups = [];
  const _poGc = o => o.gc || o.sup;
  orders.forEach(o => { if(sups.indexOf(_poGc(o)) === -1) sups.push(_poGc(o)); });
  sups.sort((a, b) => Math.max.apply(null, orders.filter(o => _poGc(o) === b).map(_poTime))
                    - Math.max.apply(null, orders.filter(o => _poGc(o) === a).map(_poTime)));
  const body = sups.map(sup => {
    const mine = _poSort(orders.filter(o => _poGc(o) === sup));
    const rows = mine.map(o => {
      const st = _poStatus(o);
      const _pk = !!PO_PICK, _on = _pk && PO_PICK.has(String(o.id));
      return `<div class="po-row${o.cancel ? ' is-cancel' : ''}${
        _on ? ' is-picked' : ''}" data-src="${esc(o.src)}"
        role="button" tabindex="0" onclick="${_pk
          ? `poPickToggle('${esc(o.id)}')` : `poOpen('${esc(o.id)}')`}"
        onkeydown="_rowKey(event,this)" aria-label="${_pk
          ? (_on ? 'Remove from the export' : 'Add to the export') : 'Open ' + esc(o.id)}">
        ${/* The whole row is the target while picking — a 16px box is a
              small thing to ask somebody to hit eight times in a row. */ ''}
        ${_pk ? `<span class="po-c-pick"><input type="checkbox" tabindex="-1"${
          _on ? ' checked' : ''} aria-label="Select ${esc(o.id)}"
          onclick="event.stopPropagation();poPickToggle('${esc(o.id)}')"></span>` : ''}
        ${/* The contractor, and nothing else. The source left this cell
              for a column of its own and the order number went with it,
              so the name is one fact instead of three stacked in a
              corner. */ ''}
        ${/* The source sits under the contractor, the way a document's own
              id sits under its name two tables up. It was a column of its
              own, which cost the card a third line for one short link —
              and as a sub-line it reads as what it is: which scope this
              order was raised against. */ ''}
        <span class="po-c-ord">
          <span class="po-nm">${esc(_poGc(o))}${o.cancel ? ' · Cancellation' : ''}</span>
          <span class="po-c-src">${(function(sv){ return sv
            ? `<button type="button" class="rec-ord" onclick="event.stopPropagation();docsOpen('${esc(sv.id)}')"
                title="Open ${esc(o.src)}">${esc(o.src)}</button>`
            : `<span class="po-srcchip">${esc(o.src)}</span>`; })(_poSrcVersion(o.src))}</span>
        </span>
        <span class="po-c-st">
          <span class="${_tagClass(st.label, st.cls.slice(3))} po-tag">${esc(st.label)}</span>
          <span class="po-sub">${esc(o.sub)}</span>
        </span>
        <span class="rec-x">
        <span class="po-c-at">${esc(o.at || '')}</span>
        <span class="po-c-po"><span class="po-id">${esc(o.id)}</span></span>
        </span>
        <span class="po-c-amt"><b${o.amt < 0 ? ' class="is-neg"' : ''}>${
          esc((o.amt < 0 ? '−' : '') + _recMoney(Math.abs(o.amt)))}</b></span>
        <span class="po-c-dl" data-lbl="Download">${_pk ? ''
          : _dlRowHtml('po:' + o.id, 0, _poGc(o))}</span>
      </div>`;
    }).join('');
    /* No count beside the supplier. The orders are listed directly
       underneath, where anyone who needs the number can count them —
       and a band saying "5 orders" over five rows is the same fact
       twice, in the place the eye lands first. */
    return `<div class="po-grp"><span class="po-grp-nm">${esc(sup)}</span></div>${rows}`;
  }).join('');

  /* One grid, not a band per contractor. A sheet already carries its
     contractor's name on its face, so banding the thumbnails was
     repeating it in a heading above three cards and breaking the wall of
     sheets into stripes. Newest first across the whole set. */
  const cards = `<div class="doc-grid">${_poSort(orders).map(o => {
    const st = _poStatus(o);
    const mark = o.cancel ? 'CANCELLED' : (o.st === 'draft' ? 'DRAFT' : '');
    return `<div class="doc-card${o.cancel ? ' is-cancel' : ''}" role="button" tabindex="0"
        onkeydown="_rowKey(event,this)"
        onclick="poOpen('${esc(o.id)}')" aria-label="Open ${esc(o.id)}">
      ${_docThumbHtml(o.cancel ? 'po-cancel' : 'po', mark, _docPreview(_renderPoDoc, o))}
      <span class="doc-card-b">
        ${/* The contractor is who the order is placed by, so it is the
             card's name; the document it came out of reads underneath
             with the date, the way every other card on this tab does. */ ''}
        <span class="doc-card-nm">${esc(_poGc(o))}</span>
        <span class="doc-id">${esc(o.id)}</span>
        ${/* No "Cancellation" here: the pill beside the figure already
             says Cancelled and the sheet above carries the stamp, and a
             third saying of it was the one thing long enough to clip. */ ''}
        <span class="doc-card-meta">${esc(o.src)}${o.at ? ' \u00b7 ' + esc(o.at) : ''}</span>
        <span class="doc-card-r">
          <span class="${_tagClass(st.label, st.cls.slice(3))} po-tag">${esc(st.label)}</span>
          <b class="doc-card-amt${o.amt < 0 ? ' is-neg' : ''}">${
            esc((o.amt < 0 ? '\u2212' : '') + _recMoney(Math.abs(o.amt)))}</b>
        </span>
      </span>
    </div>`;
  }).join('')}</div>`;

  return `<section class="art-sec">
    <header class="art-sec-hdr">
      <div class="art-sec-hdr-l">
        <h2 class="art-sec-title">Purchase orders</h2>
        <p class="art-sec-desc">Materials ordered against the scope. Does not include labor costs.</p>
      </div>
      ${/* The whole pile at once. A per-order export exists on each
            document, but the question this section is opened with is
            about all of them together. */ ''}
      ${(() => {
        const picking = !!PO_PICK;
        return _dlAllHtml('sec:po', 0);
        const n = PO_PICK.size, total = orders.length;
        return `<span class="po-pickbar">
          <span class="po-pick-n">${n} of ${total} selected</span>
          <button type="button" class="po-pick-lnk is-cancel" onclick="poPickCancel()">Cancel</button>
          <button type="button" class="hist-print-btn art-sec-act is-go"${n ? '' : ' disabled'}
            onclick="poExportPicked()"
            title="${n ? 'Download the selected orders as one spreadsheet' : 'Pick at least one order'}"
            >${_expIcon('csv')}Export ${n || ''}</button>
        </span>`;
      })()}
    </header>
    ${DOCS_VIEW === 'cards' ? `<div class="po-cards">${cards}</div>`
      : `<div class="po-table${PO_PICK ? ' is-picking' : ''}">
      <div class="po-row po-head">
        ${PO_PICK ? '<span class="po-c-pick"></span>' : ''}
        <span class="po-c-ord">Contractor</span><span class="po-c-at">Created date</span>
        <span class="po-c-st">Status</span><span class="po-c-po">Purchase orders</span>
        <span class="po-c-amt">Order amount</span><span class="po-c-dl"></span>
      </div>
      ${body}
    </div>`}
  </section>`;
}
/* ── Purchase order : the document ──────────────────────────────────
   What actually goes to the supplier. Materials only — the labour for
   these tasks is paid to the contractor, not ordered — grouped by trade
   rather than by task, because that is how a yard picks an order. Every
   line says which task it is for, so a delivery that arrives short can be
   traced back to the work it was bought for. */
let openPoId = null;
/* Opening a document swaps what the pane holds but leaves the pane
   scrolled where the list left it, so a document opened from halfway
   down a list started halfway down its own first page. Every open lands
   at the top of the sheet. */
function _artToTop(){
  requestAnimationFrame(() => {
    const root = document.querySelector('.art-sec, .art-index, .copy-doc-wrap');
    let el = root;
    while(el && el !== document.documentElement){
      const c = getComputedStyle(el);
      if(/auto|scroll/.test(c.overflowY) && el.scrollHeight > el.clientHeight){ el.scrollTop = 0; return; }
      el = el.parentElement;
    }
  });
}
function poOpen(id){
  openHistoricalId = null; openCopyId = null; openPoId = id;
  if(typeof renderArtifact === 'function') renderArtifact();
  _artToTop();
}
function poClose(){ openPoId = null; if(typeof renderArtifact === 'function') renderArtifact(); }
/* An order goes to a yard, and nothing in Kai sends it there — so Share
   hands over the link, in the same sheet a shared copy uses, and the
   person sends it. Worth settling with engineering whether this should
   be a real send. */
function poShare(id){
  const o = _poOrderById(id);
  if(!o) return;
  _ensureCopyModals();
  const link = 'https://kaiizen.app/order/' + o.id;
  const st = _poStatus(o);
  const seen = [st.label, 'Materials only', 'At cost \u00b7 no markup',
    o.n + ' product' + (o.n === 1 ? '' : 's'), 'From ' + o.src];
  const cap = document.querySelector('#copyShareModal .se-modal-cap');
  if(cap) cap.textContent = 'Share purchase order';
  document.getElementById('copyShareTitle').textContent = (o.gc || o.sup) + ' \u00b7 ' + o.id;
  document.getElementById('copyShareBody').innerHTML = `
    <div class="cs-link">
      <span class="cf-lbl">Shareable link</span>
      <input class="cf-input" id="copyShareLink" value="${esc(link)}" readonly onclick="this.select()">
      <button class="cs-copy" onclick="copyLinkToClipboard()">Copy link</button>
    </div>
    <p class="cs-note">Anyone with this link can view the order. No login required.</p>
    <div class="cs-sec">
      <span class="cs-sec-t">Recipient will see</span>
      <ul class="cs-list">${seen.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    </div>
    `;
  document.getElementById('copyModalScrim').classList.add('open');
  document.getElementById('copyShareModal').classList.add('open');
}
function _poOrderById(id){
  let all = [];
  try { all = (_poOrders() || {}).orders || []; } catch(e){ all = []; }
  return all.filter(o => o.id === id)[0] || null;
}
/* Trade, derived from the task the line was bought for. The data has no
   category of its own — tell engineering this is the second derived field
   on this page, alongside the orders themselves. */
const PO_CATS = [
  [/appliance/i,                      'Appliances'],
  [/cabinet|countertop|backsplash/i,  'Cabinets & countertops'],
  [/floor/i,                          'Flooring'],
  [/paint|drywall/i,                  'Paint & wall'],
  [/light|ceiling fan/i,              'Lighting'],
  [/smoke|outlet|electric|panel/i,    'Electrical'],
  [/vanity|toilet|faucet|shower|tub|plumb/i, 'Plumbing'],
  [/door|trim|blind|window/i,         'Doors, trim & windows'],
];
function _poCatOf(t){
  const nm = String((t && t.name) || '');
  for(const [re, label] of PO_CATS) if(re.test(nm)) return label;
  return 'General';
}
/* Every orderable line a contractor is buying, in task order. Each one
   carries the vendor it comes from, which is what the document bands by. */
function _poLinesBySup(){
  const bySup = {};
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => {
    const tMods = (typeof taskProductMods === 'function')
      ? [...new Set([...(t.mods || []), ...taskProductMods(t)])] : (t.mods || []);
    (typeof _pgdTaskLines === 'function' ? _pgdTaskLines(t) : []).forEach(l => {
      if(l.lab || !(l.amt > 0)) return;
      const mods = new Set([...tMods, ...((l.p && l.p.mods) || [])]);
      if(!mods.has('tenant') && mods.has('deferred')) return;
      const gc = _poGcOf(t);
      (bySup[gc] || (bySup[gc] = [])).push({
        name: l.name || (l.p && l.p.product) || 'Item',
        sku: (l.p && l.p.sku) || '',
        img: (l.p && l.p.image) || '',
        qty: l.qty != null ? l.qty : '',
        unit: l.unit || '',
        amt: l.amt,
        sup: _pgdSupOf(l),
        cat: _poCatOf(t),
        code: t.code || '',
      });
    });
  });
  return bySup;
}
/* Which of a supplier's lines this particular order carries, scaled so the
   document adds to the figure the list showed. The slicing is demo
   scaffolding: a real order owns its lines outright. */
function _poDocLines(o){
  const all = (_poLinesBySup()[o.gc || o.sup] || []).slice();
  if(!all.length) return [];
  const n = Math.max(1, Math.min(o.n || 1, all.length));
  const take = o.first ? all.slice(0, Math.max(1, all.length - 4)) :
    (o.cancel ? all.slice(-3, -2) :
     (o.st === 'draft' ? all.slice(-2) : all.slice(-4, -3)));
  const list = (take.length ? take : all.slice(0, n));
  const sum = list.reduce((a, x) => a + x.amt, 0) || 1;
  const f = o.amt / sum;
  return list.map(x => {
    const amt = x.amt * f;
    const q = parseFloat(x.qty);
    return Object.assign({}, x, {amt: amt, unitPrice: (q > 0 ? amt / q : amt)});
  });
}
function _renderPoDoc(o){
  const st = _poStatus(o);
  const lines = _poDocLines(o);
  /* Banded by vendor: one contractor's order can span three yards, and
     the band is what the receiving end checks a delivery against. */
  const cats = [];
  lines.forEach(l => { const k = l.sup || 'Supplier';
    if(cats.indexOf(k) === -1) cats.push(k); });
  const P = (typeof PROPERTY !== 'undefined') ? PROPERTY : {};
  const addr = [P.address, P.locality].filter(Boolean).join(', ');
  const total = lines.reduce((a, l) => a + l.amt, 0);
  const fact = (k, v) => `<div class="po-doc-f"><span class="po-doc-fk">${k}</span>
    <span class="po-doc-fv">${v}</span></div>`;
  const body = cats.map(cat => {
    const mine = lines.filter(l => (l.sup || 'Supplier') === cat);
    const sub = mine.reduce((a, l) => a + l.amt, 0);
    return `<div class="po-doc-band"><span>${esc(cat)}</span><b>${esc(_recMoney(sub))}</b></div>`
      + mine.map(l => `<div class="po-doc-line">
        <span class="po-doc-th">${l.img
          ? `<img src="${esc(l.img)}" alt="" loading="lazy">` : svgNoPhoto()}</span>
        <span class="po-doc-nm"><b>${esc(l.name)}</b>
          <i>${l.sku ? `SKU ${esc(l.sku)}` : 'No SKU'}${l.code
            ? ` &middot; For <u>${esc(l.code)}</u>` : ''}</i></span>
        <span class="po-doc-q">${esc(String(l.qty || ''))}${l.unit ? ' ' + esc(l.unit) : ''}</span>
        <span class="po-doc-u">${esc(_recMoney(l.unitPrice))}${
          l.unit ? ` <i>/ ${esc(l.unit)}</i>` : ''}</span>
        <span class="po-doc-a">${esc(_recMoney(l.amt))}</span>
      </div>`).join('');
  }).join('');
  /* A draft order carries the stamp a draft scope carries. It was the
     one unsettled document in the product that did not say so across
     the page. */
  const _poMark = o.cancel ? 'CANCELLED'
    : (/^draft$/i.test(String(st.label || '')) ? 'DRAFT' : '');
  return `<div class="copy-doc-wrap po-doc-wrap${o.cancel ? ' is-cancel' : ''}${
    _poMark ? ' is-marked' : ''}${_poMark === 'DRAFT' ? ' is-podraft' : ''}">
    ${_docWmHtml(_poMark)}
    ${_docBarSet('poClose()', 'Purchase order \u00b7 ' + (o.gc || o.sup || ''), `
      ${_poCancelCta(o)}
      ${_artPrintHtml()}
      ${_artExportHtml([['pdf','Download PDF'],['csv-po','Export (Excel)']])}`)}
    <div class="art-docgrid is-paper">
      <div class="art-doc-main">
        ${/* The scope of work's header, on a purchase order. The two are
              the same kind of thing — a document with a state, a subject
              and a figure it exists to state — and they were laid out as
              two unrelated blocks: the scope led with its state pill and
              put its total opposite, while the order buried its status as
              the first of four facts and its total at the foot of the
              table, where you had to scroll to find what the order came
              to. Same bones now: state top left, what it is beside it,
              the figure holding the right edge, the rest underneath. */ ''}
        <header class="art-head po-doc-hd">
          <div class="art-head-top">
            <div class="art-head-l">
              <div class="art-eyerow">
                <div class="art-state po-doc-state ${_tagClass(st.label, st.cls.slice(3))}"
                  >${esc(st.label)}</div>
                <div class="art-eyebrow">Purchase order &middot; <span class="art-eye-id">${
                  esc(o.id)}</span></div>
              </div>
              <div class="art-title">${esc(o.gc || o.sup)}</div>
              <div class="art-sub-info">${esc(o.sup && o.sup !== o.gc ? 'Supplier: ' + o.sup : 'Materials for ' + (P.address || ''))}</div>
            </div>
            <div class="art-head-r">
              <div class="art-headtotal">
                <span class="k">Order total${o.cancel ? ' &middot; cancellation' : ''}</span>
                <span class="v">${esc((total < 0 ? '\u2212' : '') + _recMoney(Math.abs(total)))}</span>
                ${o.sub ? `<span class="s">${esc(o.sub)}</span>` : ''}
              </div>
            </div>
          </div>
          <div class="art-head-meta">
            ${/* The id is in the eyebrow now, the way the scope's is, and
                  the delivery address went with it: every order on a job
                  ships to the job, so repeating the property address on
                  each one said nothing the document did not already. */ ''}
            ${_artFact('Source', 'From ' + esc(o.src))}
            ${_artFact('Created', esc((_recVersions()[0] || {at:''}).at))}
          </div>
        </header>
        <div class="po-doc-note">
          <p><b>Materials only.</b> Labor for these tasks is paid to the contractor.</p>
          <button type="button" class="po-doc-link" onclick="poClose()"
            >Part of the job at ${esc(P.address || '')} &rsaquo;</button>
        </div>
        <div class="po-doc-tbl">
          <div class="po-doc-line po-doc-hdr">
            <span class="po-doc-th"></span><span class="po-doc-nm">Item</span>
            <span class="po-doc-q">Qty</span><span class="po-doc-u">Unit price</span>
            <span class="po-doc-a">Amount</span>
          </div>
          ${body}
          <div class="po-doc-line po-doc-foot">
            <span class="po-doc-th"></span>
            <span class="po-doc-nm"><b>Order total${o.cancel ? ' · cancellation' : ''}</b></span>
            <span class="po-doc-q"></span><span class="po-doc-u"></span>
            <span class="po-doc-a">${esc((total < 0 ? '−' : '') + _recMoney(Math.abs(total)))}</span>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

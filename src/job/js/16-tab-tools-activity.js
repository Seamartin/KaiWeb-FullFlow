/* ── One view control per tab ─────────────────────────────────────────
   Every tab was growing its own row of segmented switches — a view
   pair, a type triple, a sections pair, a size pair — in a different
   shape each time. They are all the same question: what am I looking
   at. One dropdown holds the answer, named by what is currently on
   screen, and the tab supplies the groups.

   Measurements has no content in this prototype yet; its spec is here
   so the control is wired the moment that content lands. */
/* Every row open, or every row shut. The rows have always been openable
   one at a time; what was missing was a way to say "show me all the line
   items" without clicking down the table. It belongs in the tab's caret
   with the rest of each tab's views rather than as another control in the
   table's header. */
/* Expanded is the default. The table's job is the line items — what a
   task buys and what each piece costs — and a page of closed rows makes
   the reader open nineteen of them to start reading. Collapsed is still
   one press away, for scanning names and totals. */
let PGD_ROWS_ALL = true;
function pgdSetRowsOpen(v){
  PGD_ROWS_ALL = !!v;
  PGD_OPEN_ROWS.clear();
  if(PGD_ROWS_ALL && typeof TASKS !== 'undefined') TASKS.forEach(t => PGD_OPEN_ROWS.add(t.id));
  if(typeof renderWork === 'function') renderWork();
}
function _tabViewSpec(mode){
  if(mode === 'shop'){
    /* Only where there are rows to open: a single task's page is already
       the expanded view of itself.

       Tested by what is NOT selected rather than by what is. The pane shows
       the scope table whenever no task and no group are chosen, including
       on first paint — and on first paint nothing has been selected yet, so
       asking for scopeView or selGroupKey said "no table" about the table
       that was on screen, and the control only turned up once you had
       clicked something. */
    if(typeof selId !== 'undefined' && selId) return null;
    return {name:'Scope', now: PGD_ROWS_ALL ? 'Expanded' : 'Collapsed', groups:[
      {k:'Task rows', opts:[
        {id:'collapsed', label:'Collapsed', on: !PGD_ROWS_ALL, go:'pgdSetRowsOpen(false)'},
        {id:'expanded',  label:'Expanded',  on: PGD_ROWS_ALL,  go:'pgdSetRowsOpen(true)'},
      ]},
    ]};
  }
  if(mode === 'artifact'){
    /* Only on the index. Inside a document there is nothing to lay out —
       the document is the view. */
    if((typeof openHistoricalId !== 'undefined' && openHistoricalId)
      || (typeof openPoId !== 'undefined' && openPoId)) return null;
    /* Two words that are hard to tell apart at a glance in a segmented
       bar. The mark says the shape of the thing — lines of text against
       a wall of sheets — before the word is read. */
    const _icoList = `<svg viewBox="0 0 16 16" aria-hidden="true"
      ><path d="M2.5 4h11M2.5 8h11M2.5 12h11"/></svg>`;
    const _icoGrid = `<svg viewBox="0 0 16 16" aria-hidden="true"
      ><rect x="2.5" y="2.5" width="5" height="5"/><rect x="8.5" y="2.5" width="5" height="5"
      /><rect x="2.5" y="8.5" width="5" height="5"/><rect x="8.5" y="8.5" width="5" height="5"/></svg>`;
    return {name:'Documents', now: DOCS_VIEW === 'cards' ? 'Thumbnails' : 'List', groups:[
      {k:'Layout', opts:[
        {id:'list',  label:'List',       ico:_icoList, on: DOCS_VIEW !== 'cards', go:"docsSetView('list')"},
        {id:'cards', label:'Thumbnails', ico:_icoGrid, on: DOCS_VIEW === 'cards', go:"docsSetView('cards')"},
      ]},
    ]};
  }
  if(mode === 'pano'){
    const groups = [
      {k:'View', opts:[
        {id:'gallery', label:'Gallery', on: MEDIA_VIEW === 'gallery', go:"setMediaView('gallery')"},
        {id:'timeline', label:'Timeline', on: MEDIA_VIEW === 'timeline', go:"setMediaView('timeline')"},
      ]},
      {k:'Show', opts:[
        {id:'all', label:'All', on: MEDIA_TYPE === 'all', go:"setMediaType('all')"},
        {id:'photos', label:'Photos', on: MEDIA_TYPE === 'photos', go:"setMediaType('photos')"},
        {id:'videos', label:'Videos', on: MEDIA_TYPE === 'videos', go:"setMediaType('videos')"},
      ]},
    ];
    /* Thumbnail size belongs to the grid, so it stays out of the matrix. */
    if(MEDIA_VIEW !== 'timeline'){
      const _sz = (typeof MEDIA_SIZE !== 'undefined') ? MEDIA_SIZE : (MEDIA_BIG ? 'lg' : 'sm');
      groups.push({k:'Thumbnails', opts:[
        {id:'sm', label:'Small',  icon:_mediaSizeIco(7, 5),   on: _sz === 'sm', go:"setMediaSize('sm')"},
        {id:'md', label:'Medium', icon:_mediaSizeIco(12, 8),  on: _sz === 'md', go:"setMediaSize('md')"},
        {id:'lg', label:'Large',  icon:_mediaSizeIco(17, 11), on: _sz === 'lg', go:"setMediaSize('lg')"},
      ]});
    }
    /* Date grain now belongs to BOTH views — the gallery bands a section's
       media, the timeline bands its rows. Each keeps its own state; the
       row is shared because the question is. */
    {
      const _tl = MEDIA_VIEW === 'timeline';
      const _now = _tl ? ((typeof TLG_ZOOM !== 'undefined') ? TLG_ZOOM : 'month') : MEDIA_ZOOM;
      groups.push({k:'Group media by', opts:['day','week','month'].map(z => ({
        id:z, label:z[0].toUpperCase() + z.slice(1), on: _now === z,
        go: _tl ? `tlgSetZoom('${z}')` : `setMediaZoom('${z}')`,
      }))});
    }
    /* What a section IS. Groups rolls a room's task shots up under the
       room; Tasks lists them per task with the room's own above. The
       timeline's columns already answer this, so it asks only here. */
    if(MEDIA_VIEW !== 'timeline'){
      groups.push({k:'Cluster by', opts:[
        {id:'groups', label:'Groups', on: MEDIA_CLUSTER === 'groups', go:"setMediaCluster('groups')"},
        {id:'tasks',  label:'Tasks',  on: MEDIA_CLUSTER === 'tasks',  go:"setMediaCluster('tasks')"},
      ]});
    }
    /* Which sections are listed is a question about the scope rather than
       about either view, so it stays in both. Named for what it does to
       the empty ones — "Tasks" collided with Cluster by's own Tasks. */
    const all = (typeof _pmSections === 'function') ? _pmSections() : [];
    const withMedia = all.filter(_pmSecHasMedia);
    if(withMedia.length > 0 && withMedia.length < all.length){
      groups.push({k:'Empty sections', opts:[
        {id:'wm', label:'Hide', on: !pmShowAll, go:'pmSetShowAll(false)'},
        {id:'allsec', label:'Show', on: pmShowAll, go:'pmSetShowAll(true)'},
      ]});
    }
    /* Edit opens the selection the gallery already has. It sits last
       because it is the only row here that changes the data rather than
       the view — everything above it is a personal display preference. */
    if(MEDIA_VIEW !== 'timeline'){
      groups.push({k:'Management', opts:[
        {id:'edit', label:'Edit', on: MEDIA_MANAGE === 'edit', go:"setMediaManage('edit')"},
        {id:'view', label:'View', on: MEDIA_MANAGE !== 'edit', go:"setMediaManage('view')"},
      ]});
    }
    return {name:'Media', now: MEDIA_VIEW === 'timeline' ? 'Timeline' : 'Gallery', groups};
  }
  if(mode === 'floorplan'){
    const room = (typeof fpRoom === 'function') ? fpRoom() : null;
    const groups = [
      {k:'View', opts:[
        {id:'rooms', label:'Rooms', on: MEAS_VIEW === 'rooms', go:"setMeasView('rooms')"},
        {id:'plan', label:'Floor plan', on: MEAS_VIEW === 'plan', go:"setMeasView('plan')"},
      ]},
    ];
    if(MEAS_VIEW === 'plan' && room){
      groups.push({k:'Plan', opts:[
        {id:'2d', label:'2D plan', on: fpView === '2d', go:"setFpView('2d')"},
        {id:'3d', label:'3D view', on: fpView === '3d', go:"setFpView('3d')"},
      ]});
    }
    const now = MEAS_VIEW === 'rooms' ? 'Rooms'
      : (room ? (fpView === '3d' ? 'Floor plan · 3D' : 'Floor plan') : 'Floor plan');
    return {name:'Models', now, groups};
  }
  return null;
}
let EXPORT_MENU_OPEN = false;
function exportMenuToggle(){
  EXPORT_MENU_OPEN = !EXPORT_MENU_OPEN;
  if(typeof renderWork === 'function') renderWork();
}
document.addEventListener('click', e => {
  if(EXPORT_MENU_OPEN && !e.target.closest('.art-export')){
    EXPORT_MENU_OPEN = false;
    if(typeof renderWork === 'function') renderWork();
  }
});
/* A cell is quoted only when it has to be. */
function _csvCell(v){
  const t = String(v == null ? '' : v);
  return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
}
/* The prototype runs inside an iframe, so the host's bridge is on a
   parent window rather than this one. */
function _claudeApi(){
  try {
    if(window.claude && window.claude.use) return window.claude;
    if(window.parent && window.parent !== window
      && window.parent.claude && window.parent.claude.use) return window.parent.claude;
    if(window.top && window.top !== window
      && window.top.claude && window.top.claude.use) return window.top.claude;
  } catch(e){}
  return null;
}
function _fileAnchor(name, text){
  const url = URL.createObjectURL(new Blob([text], {type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.style.display = 'none';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}
/* A hosted page cannot hand somebody a file on its own — the save goes
   through the viewer's own confirmation, and they can say no. Opened as
   a plain file there is no host, and the anchor is the only route. */
function _csvDownload(name, rows, after){
  /* The BOM is what makes Excel open a UTF-8 CSV without mangling it. */
  const text = '\ufeff' + rows.map(r => r.map(_csvCell).join(',')).join('\r\n');
  const ok = () => { if(typeof after === 'function') after(); };
  const fallback = () => { _fileAnchor(name, text); ok(); };
  const api = _claudeApi();
  if(!api) return fallback();
  let done = false;
  try {
    Promise.resolve(api.use('downloads')).then(d => {
      if(done) return;
      done = true;
      if(!d) return fallback();
      d.save({filename:name, data:new Blob([text], {type:'text/csv'})})
        .then(ok)
        .catch(() => {});   /* declined is an answer, not a failure */
    }).catch(() => { if(!done){ done = true; fallback(); } });
  } catch(e){ fallback(); }
}
function _scopeCsvRows(){
  const ts = (typeof visibleTasks === 'function') ? visibleTasks() : TASKS;
  const rows = [['Group','Code','Task','Status','Contractor','Modifiers',
    'Qty','Rate','Amount']];
  ts.forEach(t => rows.push([t.room, t.code,
    [t.name, t.opt].filter(Boolean).join(' \u2014 '),
    ((typeof STATUS !== 'undefined' && STATUS[t.status]) || {label:t.status}).label,
    t.gc || 'Unassigned', (t.mods || []).join(' / '),
    t.qty || '', t.rate || '', t.cost || '']));
  return rows;
}
/* Every purchase order on the job in one sheet, so the office can price
   or reconcile the whole lot at once rather than opening nine files.
   Contractor and Order lead each row, which is what a reader sorts by. */
function _allOrdersCsvRows(ids){
  const rows = [['Contractor','Order','Status','Source','Created','Vendor','Item','SKU',
                 'For task','Qty','Unit price','Amount']];
  let all = [];
  try { all = (_poOrders() || {}).orders || []; } catch(e){ all = []; }
  if(ids && ids.size) all = all.filter(o => ids.has(String(o.id)));
  all.forEach(o => {
    const st = (typeof _poStatus === 'function') ? (_poStatus(o) || {}).label : '';
    (_poDocLines(o) || []).forEach(l => rows.push([
      o.gc || o.sup || '', o.id, st, o.src || '', o.at || '', l.sup || '',
      l.name, l.sku || '', l.code || '',
      l.qty || '', _pgdFmtUnit(l.unitPrice || 0), _pgdFmtUnit(l.amt || 0)]));
  });
  return rows;
}
/* ── Choosing what to export ─────────────────────────────────────────
   "Export all" was one button and one outcome, and the outcome was
   almost never the one wanted: a reader opens this section with a
   contractor or a document in mind. So Export now opens a pick: a box
   against every order, a count in the header, and a second press to
   write the file. Null means the table is not picking — the mode is
   deliberately entered and deliberately left. */
let PO_PICK = null;
function _poRepaint(){
  if(typeof renderWork === 'function') renderWork();
  else if(typeof renderArtifact === 'function') renderArtifact();
}
function _poAllOrders(){
  try { return (_poOrders() || {}).orders || []; } catch(e){ return []; }
}
function poPickStart(){ PO_PICK = new Set(); _poRepaint(); }
function poPickCancel(){ PO_PICK = null; _poRepaint(); }
function poPickToggle(id){
  if(!PO_PICK) return;
  const k = String(id);
  if(PO_PICK.has(k)) PO_PICK.delete(k); else PO_PICK.add(k);
  _poRepaint();
}
function poPickAll(){
  if(!PO_PICK) return;
  const all = _poAllOrders();
  /* One control, both ways: when everything is picked it clears, which is
     what a reader reaches for after picking all of them by mistake. */
  if(PO_PICK.size >= all.length) PO_PICK = new Set();
  else PO_PICK = new Set(all.map(o => String(o.id)));
  _poRepaint();
}
function poExportPicked(){
  if(!PO_PICK || !PO_PICK.size){
    if(typeof toast === 'function') toast('Pick at least one order to export');
    return;
  }
  const ids = PO_PICK;
  const rows = _allOrdersCsvRows(ids);
  const n = ids.size;
  if(rows.length < 2){ if(typeof toast === 'function') toast('Nothing to export'); return; }
  _csvDownload('purchase-orders-' + (_sowIdFor(_scopeVersionId()) || 'job') + '.csv', rows,
    () => { if(typeof toast === 'function')
      toast(n + ' purchase order' + (n === 1 ? '' : 's') + ' exported as Excel'); });
  PO_PICK = null;
  _poRepaint();
}
/* ── Picking documents by hand: removed ──────────────────────────────
   A box against each row, a count in the header and a second press to
   write the file — a mode you entered, worked in and had to leave, to do
   what the section's own Download all does in two clicks. The flag stays
   declared and permanently null so the `.is-picking` rules and the
   guards that read it keep their meaning; everything that could set it
   is gone. The CSV writer below is still what Download all uses. */
const DOC_PICK = null;
/* One row per task per document, which is what a scope IS — the list
   somebody is going to read it against. */
function _docsCsvRows(ids){
  const rows = [['Document', 'Status', 'Date', 'Group', 'Task', 'Contractor', 'Amount']];
  let vs = [];
  try { vs = _recVersions().filter(v => ids.has(String(v.id))); } catch(e){ vs = []; }
  vs.forEach(v => {
    const tag = ((typeof versionTag === 'function' ? versionTag(v) : null) || {}).tag || '';
    const lbl = (typeof _recRowLabel === 'function') ? _recRowLabel(v) : versionLabel(v);
    (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => rows.push([
      lbl, tag, v.at || '', t.room || '', t.name || '',
      t.gc || 'Unassigned',
      (typeof _moneyStr === 'function') ? _moneyStr(t.cost) : (t.cost || '')]));
  });
  return rows;
}
function poExportAll(){
  const rows = _allOrdersCsvRows();
  const n = Math.max(0, rows.length - 1);
  if(!n){ if(typeof toast === 'function') toast('No orders to export'); return; }
  _csvDownload('purchase-orders-' + (_sowIdFor(_scopeVersionId()) || 'job') + '.csv', rows,
    () => { if(typeof toast === 'function') toast('Purchase orders exported as Excel'); });
}
function _orderCsvRows(o){
  const rows = [['Contractor','Order','Vendor','Item','SKU','For task','Qty','Unit price','Amount']];
  (_poDocLines(o) || []).forEach(l => rows.push([o.gc || o.sup, o.id, l.sup || '', l.name, l.sku || '',
    l.code || '', l.qty || '', _pgdFmtUnit(l.unitPrice || 0), _pgdFmtUnit(l.amt || 0)]));
  return rows;
}
/* Print and PDF both go through the print stylesheet — that is how a PDF
   of this document is actually made. The spreadsheet export writes a real
   file: the menu says Excel, and what it writes today is a UTF-8 CSV with
   a BOM, which Excel opens cleanly. Shipping it as a true .xlsx is a
   change for engineering, not a label in here. */
function artPrint(){
  EXPORT_MENU_OPEN = false;
  if(typeof renderWork === 'function') renderWork();
  setTimeout(() => { try{ window.print(); }catch(e){} }, 60);
}
function artExport(kind){
  EXPORT_MENU_OPEN = false;
  if(typeof renderWork === 'function') renderWork();
  if(kind === 'pdf' || kind === 'print'){
    setTimeout(() => { try{ window.print(); }catch(e){} }, 60);
    return;
  }
  if(kind === 'csv'){
    _csvDownload('scope-' + _sowIdFor(openHistoricalId || _scopeVersionId()) + '.csv',
      _scopeCsvRows(), () => { if(typeof toast === 'function') toast('Scope exported as Excel'); });
    return;
  }
  if(kind === 'csv-po'){
    const o = _poOrderById(openPoId);
    if(o) _csvDownload(o.id + '.csv', _orderCsvRows(o),
      () => { if(typeof toast === 'function') toast('Order exported as Excel'); });
    return;
  }
  if(typeof toast === 'function'){
    toast('Downloading ' + _artPhotoCount() + ' photos as a ZIP');
  }
}
/* One line per row, verb first, format in brackets — a list of things
   you can walk away with, not a matrix of what crossed with which file
   type. The photo count is on the row because "download the photos" is
   a decision you make differently for 3 than for 300. */
function _artPhotoCount(){
  try {
    const t = (typeof visibleTasks === 'function') ? visibleTasks() : (TASKS || []);
    return t.reduce((a, x) => a + (+x.photos || 0), 0);
  } catch(e){ return 0; }
}
/* One glyph per kind of leaving — paper, a file, a sheet, pictures —
   so the list is read by shape before it is read by word. */
const _EXP_ICON = {
  link:   '<path d="M9.9 14.1a4.2 4.2 0 0 0 6 0l3.3-3.3a4.2 4.2 0 1 0-6-6l-1.5 1.5"/>'
        + '<path d="M14.1 9.9a4.2 4.2 0 0 0-6 0l-3.3 3.3a4.2 4.2 0 1 0 6 6l1.5-1.5"/>',
  print:  '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="7" rx="1"/>'
        + '<path d="M7 14.5h10v6H7z"/>',
  pdf:    '<path d="M12 3.5v11"/><path d="M7.5 10 12 14.5 16.5 10"/><path d="M4 20h16"/>',
  csv:    '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="M3.5 9.5h17M9.5 9.5v10"/>',
  photos: '<rect x="3.5" y="5" width="17" height="14" rx="1"/>'
        + '<path d="m5.5 17 4.5-5 3.5 3.5L16 13l4.5 4"/><circle cx="8.8" cy="9.6" r="1.3"/>',
  eye:    '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/>'
        + '<circle cx="12" cy="12" r="3"/>',
};
function _expIcon(k){
  const d = _EXP_ICON[k];
  return d ? `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>` : '';
}
/* Three separate things, and which of them a document gets depends on
   what the document is:

     Current / live / draft   print
     Outdated                 print, export
     Audience copy            print, share
     Purchase order           print, export, share

   Printing is never a disclosure — any document can go on paper.
   Exporting the data out of a live scope is, because the live scope is
   still moving; exporting an outdated one is pulling a record. Sharing
   belongs to the documents that have somebody on the other end. */
function _artPrintHtml(){
  return `<button class="hist-print-btn" onclick="artPrint()" title="Print this document"
    >${_expIcon('print')}Print</button>`;
}
function _artExportHtml(items){
  const n = _artPhotoCount();
  /* The same words the row's menu uses. An open document and its row in
     the cabinet offer the same things, so they say them the same way —
     "Export scope (Excel)" against the row's "Export (Excel)" read as
     two different actions. */
  const list = items || [
    ['pdf',    'Download PDF'],
    ['csv',    'Export (Excel)'],
    ['photos', `Download ${n} photo${n === 1 ? '' : 's'} (ZIP)`],
  ];
  return `<span class="art-export${EXPORT_MENU_OPEN ? ' is-open' : ''}">
    <button class="hist-print-btn" onclick="event.stopPropagation();exportMenuToggle()"
      aria-haspopup="menu" aria-expanded="${EXPORT_MENU_OPEN}" title="Print or download"
      >${_expIcon('pdf')}Export</button>
    ${EXPORT_MENU_OPEN ? `<div class="view-menu art-export-menu" role="menu" onclick="event.stopPropagation()">
      ${list.map(([k, label]) => `<button class="art-exp-it" role="menuitem"
        onclick="artExport('${k}')">${_expIcon(k)}<span>${esc(label)}</span></button>`).join('')}
    </div>` : ''}
  </span>`;
}
/* Still the flag every select-mode CSS rule is written against; the switch
   that sets it is Management: Edit now. Kept as a function so anything
   reaching for the old toggle lands on the one owner instead of flipping
   the flag out from under MEDIA_MANAGE. */
let MEDIA_SELECT = false;
function mediaSelectToggle(){
  setMediaManage(MEDIA_SELECT ? 'view' : 'edit');
}
let VIEW_MENU_OPEN = null;
function viewMenuToggle(mode){
  VIEW_MENU_OPEN = (VIEW_MENU_OPEN === mode) ? null : mode;
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
}
function viewMenuPick(js){
  VIEW_MENU_OPEN = null;
  try { (new Function(js))(); } catch(e){ console.error('view pick', e); }
  /* Redraw the tab strip after the action, not before: the menu lives in
     the strip and its segments report state the action has just changed.
     Media's setters happened to repaint the header themselves, so the
     omission only showed on a tab whose action repaints the pane alone —
     the row opened, the menu stayed open on the old choice, and the tab's
     own view chip never appeared. */
  if(typeof renderWorkHdr === 'function') renderWorkHdr();
}
document.addEventListener('click', e => {
  if(VIEW_MENU_OPEN && !e.target.closest('.view-sel, .wmode-wrap')){
    VIEW_MENU_OPEN = null;
    if(typeof renderWorkHdr === 'function') renderWorkHdr();
  }
});
/* The verbs a tab offers, as data rather than markup, so they can live
   in the tab's menu beside its choices. A choice sets a value; a verb
   flips a mode — they read differently, so the verbs sit under a rule at
   the foot of the menu rather than in a labelled group. */
function _tabActionSpec(mode){
  const out = [];
  if(mode === 'floorplan' && typeof MEAS_VIEW !== 'undefined' && MEAS_VIEW === 'plan'
     && typeof fpRoom === 'function' && fpRoom()){
    out.push({label:'Measurement tools', on: !!fpPanelOpen, go:'toggleFpPanel()'});
  }
  /* "Select media" lived here as a lone action. It is Management: Edit now,
     in the same menu as everything else that changes the tab — one switch,
     one place. */
  return out;
}
/* Each group is a segmented bar rather than a stack of rows. A radio group
   written as rows says "pick one of these" only by going bold when you do;
   as a bar the options are visibly one choice, the chosen one is filled,
   and five groups fit in the height three used to take. */
function _tabMenuHtml(mode, spec, acts){
  const groups = spec ? spec.groups.map(g => `<div class="view-menu-k">${esc(g.k)}</div>
    <div class="view-seg" role="group" aria-label="${esc(g.k)}">${g.opts.map(o =>
      `<button role="menuitemradio" aria-checked="${o.on}"
        class="view-seg-b${o.icon ? ' is-ico' : ''}${o.ico ? ' has-ico' : ''}${o.on ? ' is-on' : ''}"
        ${o.icon ? `aria-label="${esc(o.label)}" data-tiptxt="${esc(o.label)}"` : ''}
        onclick="viewMenuPick(${JSON.stringify(o.go).replace(/"/g, '&quot;')})">${
          o.icon || (o.ico ? o.ico + `<span>${esc(o.label)}</span>` : esc(o.label))
        }</button>`).join('')}</div>`).join('') : '';
  /* A box in front of the label. These are modes you turn on and leave on,
     and as bare words under four segmented bars they read as headings for a
     group that never came — nothing said they could be clicked, or that one
     of them was already running. */
  const verbs = acts.length ? `<div class="view-menu-sep"></div>` + acts.map(a =>
    `<button role="menuitemcheckbox" aria-checked="${a.on}"
      class="view-menu-it is-chk${a.on ? ' is-on' : ''}"
      onclick="viewMenuPick(${JSON.stringify(a.go).replace(/"/g, '&quot;')})"
      ><span class="view-chk" aria-hidden="true"><svg viewBox="0 0 14 14"><path d="M2.8 7.4l2.9 2.9 5.6-6.4"/></svg></span>${esc(a.label)}</button>`).join('') : '';
  return `<div class="view-menu is-tabmenu" role="menu" onclick="event.stopPropagation()">${groups}${verbs}</div>`;
}
/* Which sections the gallery lists. Lifted out of the gallery's own
   header so every control that acts on this tab sits in one strip. */
function _pmFilterHtml(){
  const all = (typeof _pmSections === 'function') ? _pmSections() : [];
  const withMedia = all.filter(_pmSecHasMedia);
  const canSplit = withMedia.length > 0 && withMedia.length < all.length;
  if(!canSplit) return '';
  const on = pmShowAll;
  return `<div class="pm-filter" role="group" aria-label="Which sections to show">
    <button type="button" class="pm-filter-b${!on ? ' on' : ''}"
      ${canSplit ? '' : 'disabled'} onclick="pmSetShowAll(false)">With media</button>
    <button type="button" class="pm-filter-b${on ? ' on' : ''}"
      ${canSplit ? '' : 'disabled'} onclick="pmSetShowAll(true)">All</button>
  </div>`;
}
let MEDIA_TOOLS_OPEN = false;
function mediaToolsToggle(){
  MEDIA_TOOLS_OPEN = !MEDIA_TOOLS_OPEN;
  const m = document.getElementById('mediaTools');
  if(m) m.hidden = !MEDIA_TOOLS_OPEN;
}
document.addEventListener('click', e => {
  const m = document.getElementById('mediaTools');
  if(m && !m.hidden && !e.target.closest('.media-tools-wrap')){ m.hidden = true; MEDIA_TOOLS_OPEN = false; }
});
function _mediaToolbarHtml(){
  const seg = (id, lab) => `<button class="${MEDIA_VIEW === id ? 'active' : ''}" onclick="setMediaView('${id}')">${lab}</button>`;
  const typ = (id, lab) => `<button class="${MEDIA_TYPE === id ? 'active' : ''}" onclick="setMediaType('${id}')">${lab}</button>`;
  /* The view switch is what this strip is for, so it leads. Everything
     that narrows what the view shows is a tool, and tools group on the
     right — one place to look, and one thing to fold away when the pane
     gets tight. */
  const size = MEDIA_VIEW !== 'gallery' ? '' : `<span class="art-ph-size" role="group" aria-label="Thumbnail size">
      <button aria-pressed="${!MEDIA_BIG}" onclick="setMediaBig(false)" title="Small thumbnails">
        <svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="1" width="4" height="4"/><rect x="7" y="1" width="4" height="4"/><rect x="1" y="7" width="4" height="4"/><rect x="7" y="7" width="4" height="4"/></svg>
      </button>
      <button aria-pressed="${MEDIA_BIG}" onclick="setMediaBig(true)" title="Large thumbnails">
        <svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="1" width="10" height="10"/></svg>
      </button>
    </span>`;
  const tools = `<div class="sb-tools-seg media-seg" role="tablist" aria-label="Media type">
      ${typ('all', 'All')}${typ('photos', 'Photos')}${typ('videos', 'Videos')}
    </div>${MEDIA_VIEW === 'gallery' ? _pmFilterHtml() : ''}${size}`;
  return `<div class="media-bar">
    <div class="sb-tools-seg media-seg" role="tablist" aria-label="View media by">
      ${seg('gallery', 'Gallery')}${seg('timeline', 'Timeline')}
    </div>
    <div class="media-tools-inline">${tools}</div>
    <span class="media-tools-wrap">
      <button class="media-tools-btn" onclick="event.stopPropagation();mediaToolsToggle()"
        aria-haspopup="true" title="Tools">Tools
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>
      </button>
      <div class="media-tools-pop" id="mediaTools" hidden>${tools}</div>
    </span>
  </div>`;
}
function _renderMediaTimeline(){
  // Pano now uses the compare-walks timeline grid across every project
  // stage — same layout in draft, review, work, and closeout. When the
  // scope hasn't left the initial walk yet (no progress / change-order /
  // close-out photos seeded), _pcInitState() opens with just Band A on
  // the initial walk so the tab reads as "one walk so far" instead of a
  // half-empty compare view.
  //
  // Note: since auto-select-first-task, `selId` is effectively always
  // set — the old task-scoped strips layout below is unreachable and
  // kept only as a fallback reference. Always route to the timeline.
  /* The date-by-task grid is the Progress tab now. renderPanoCloseout and
     its _pc* helpers are left defined — nothing calls them. */
  renderProgressTimeline();
  return;
  const body = document.getElementById('workBody');
  const sel = selId ? TASKS.find(t => t.id === selId) : null;
  if(typeof seedPhotos === 'function' && typeof PHOTOS !== 'undefined' && !PHOTOS.length) seedPhotos();
  const allRooms = (typeof ROOMS !== 'undefined' && ROOMS.length) ? ROOMS : [...new Set(TASKS.map(t => t.room))];
  const controlsHtml = _panoControls(allRooms);
  if(sel){
    const taskPhotos_  = filterByWalk((typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.kind==='task'  && p.task === sel.code) : []);
    const groupPhotos_ = filterByWalk((typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.kind==='group' && p.room === sel.room) : []);
    body.innerHTML = `<div class="pano">
      ${controlsHtml}
      <div class="pano-taskhead" style="border-color:${roomColor(sel.room)}">
        <div class="pano-taskhead-l">
          <div class="eyebrow" style="color:${roomColor(sel.room)}">${sel.room} · ${sel.code}</div>
          <div class="name">${sel.name}</div>
        </div>
        <div class="pano-taskhead-r">
          ${taskPhotos_.length} task photos<br>
          ${groupPhotos_.length} group photos
        </div>
      </div>
      <div class="pano-sec">
        ${_panoStrip('Task photos · ' + sel.name, taskPhotos_)}
        ${_panoStrip('Group photos · ' + sel.room, groupPhotos_)}
      </div>
    </div>`;
    return;
  }
  const sectionsHtml = allRooms.map(room => {
    const roomTasks = TASKS.filter(t => t.room === room);
    if(!roomTasks.length) return '';
    const taskCodes = new Set(roomTasks.map(t => t.code));
    const taskPhotos_  = filterByWalk((typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.kind==='task'  && taskCodes.has(p.task)) : []);
    const groupPhotos_ = filterByWalk((typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.kind==='group' && p.room === room)      : []);
    const total = taskPhotos_.length + groupPhotos_.length;
    const color = roomColor(room);
    return `<div class="pano-sec" style="border-left:3px solid ${color}">
      <div class="pano-sec-hdr">
        <span class="pano-sec-name" style="color:${color}">${room}</span>
        <span class="pano-sec-meta">${roomTasks.length} ${roomTasks.length===1?'task':'tasks'} · ${total} ${total===1?'photo':'photos'}</span>
        <span class="pano-sec-rule"></span>
      </div>
      ${_panoStrip('Task photos', taskPhotos_)}
      ${_panoStrip('Group photos', groupPhotos_)}
    </div>`;
  }).join('');
  body.innerHTML = `<div class="pano">${controlsHtml}${sectionsHtml}</div>`;
}

/* ── PROGRESS view: task activity feed ─────────────────────────────
   Chronological cards of "progress walks" per task — notes + status +
   photos, timestamped. Real data would come from field-agent uploads;
   here we synthesize a plausible feed from each task's shape (photos,
   status, gc) so every task has something to show. */
const PROGRESS_PEOPLE = [
  {who:'S. Doyle',   role:'Contractor'},
  {who:'R. Guerrero',  role:'Contractor'},
  {who:'M. Abbott', role:'Field agent'},
  {who:'E. Lawson',    role:'Field agent'},
  {who:'T. Oyelaran',  role:'Project manager'},
];
// User-posted updates land at the top of the appropriate feed. Empty by
// default — the Progress tab's activitiesFor / activitiesForGroup guard on
// `typeof USER_EVENTS !== 'undefined'`, so it's safe to keep them declared
// here even if no update-panel wiring is present.
let USER_EVENTS = {};        // taskId  → [events]
let USER_GROUP_EVENTS = {};  // groupKey → [events]
let PROJECT_UPDATES = [];    // scope-level user updates (from the composer)
// Project-activity composer state — text + photo queue + attach target,
// cleared on Save. Target values: 'scope' | `grp:${key}` | `task:${id}`.
let projComposerNote = '';
let projComposerPhotos = [];
let projComposerTarget = 'scope';
function projComposerSetNote(v){ projComposerNote = v; }
function projComposerSetTarget(v){ projComposerTarget = v || 'scope'; }
function projComposerAddPhoto(){
  projComposerPhotos.push({ seed:(projComposerPhotos.length+1)*11 + (Date.now()%37) });
  if(typeof renderProgress === 'function') renderProgress();
}
function projComposerRemovePhoto(i){
  projComposerPhotos.splice(i,1);
  if(typeof renderProgress === 'function') renderProgress();
}
function projComposerClear(){ projComposerNote = ''; projComposerPhotos = []; projComposerTarget = 'scope'; }
// ── Task-scoped update composer (Activity tab, work/closeout only) ──
// Lives on top of the Task Activity list in a task drill-in. Lets a user
// post a new note + photo(s) and optionally advance the task status.
let taskComposerNote = '';
let taskComposerPhotos = [];
let taskComposerStatus = ''; // '' = no change; otherwise a STATUS key
function taskComposerSetNote(v){ taskComposerNote = v; }
function taskComposerSetStatus(v){ taskComposerStatus = v; }
function taskComposerAddPhoto(){
  taskComposerPhotos.push({ seed: (taskComposerPhotos.length + 1) * 17 + (Date.now() % 41) });
  if(typeof renderProgress === 'function') renderProgress();
}
function taskComposerRemovePhoto(i){
  taskComposerPhotos.splice(i, 1);
  if(typeof renderProgress === 'function') renderProgress();
}
function taskComposerClear(){ taskComposerNote = ''; taskComposerPhotos = []; taskComposerStatus = ''; }
function postTaskUpdate(tid){
  const t = TASKS.find(x => x.id === tid); if(!t) return;
  const note = (taskComposerNote||'').trim();
  const statusChange = taskComposerStatus && taskComposerStatus !== t.status ? taskComposerStatus : '';
  if(!note && !taskComposerPhotos.length && !statusChange){
    if(typeof toast === 'function') toast('Add a note, photo, or status change first');
    return;
  }
  // Capture the OLD status before applying the change, then update the
  // task so the sidebar chip + card dropdown reflect the new state.
  const oldStatus = t.status;
  if(statusChange){
    t.status = statusChange;
    if(statusChange !== 'not_started' && Array.isArray(t.flags)){
      t.flags = t.flags.filter(f => f !== 'missing');
    }
  }
  if(!USER_EVENTS[t.id]) USER_EVENTS[t.id] = [];
  USER_EVENTS[t.id].unshift({
    id: `usr-${Date.now()}`,
    daysAgo: 0,
    kind: 'progress',
    ev: statusChange ? 'status' : 'note',
    person: { who: 'You', role: 'Admin' },
    note,
    photoCount: taskComposerPhotos.length,
    status: statusChange || t.status,
    statusFrom: statusChange ? oldStatus : undefined,
  });
  taskComposerClear();
  if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(`Update posted to ${t.name}`);
}
function postProjectUpdate(){
  const note = (projComposerNote||'').trim();
  if(!note && !projComposerPhotos.length){
    if(typeof toast === 'function') toast('Add a note or a photo first');
    return;
  }
  const target = projComposerTarget || 'scope';
  const photoCount = projComposerPhotos.length;
  const commonEvt = {
    id: `usr-${Date.now()}`,
    daysAgo: 0,
    kind: 'progress',
    ev: 'note',
    person: { who:'You', role:'Admin' },
    note,
    photoCount,
    status: 'in_progress',
  };
  let targetLabel = 'the project';
  if(target === 'scope'){
    // Scope-level → stack at the top of the Project activity timeline
    PROJECT_UPDATES.unshift({
      id: `proj-${Date.now()}`,
      when: 'Just now',
      who:  'You',
      role: 'Admin',
      note,
      photos: [...projComposerPhotos],
    });
    targetLabel = 'the scope';
  } else if(target.startsWith('grp:')){
    const key = target.slice(4);
    if(!USER_GROUP_EVENTS[key]) USER_GROUP_EVENTS[key] = [];
    USER_GROUP_EVENTS[key].unshift({ ...commonEvt, _isGroup:true, group:key });
    targetLabel = key;
  } else if(target.startsWith('task:')){
    const tid = parseInt(target.slice(5), 10);
    const t = TASKS.find(x => x.id === tid);
    if(t){
      if(!USER_EVENTS[t.id]) USER_EVENTS[t.id] = [];
      USER_EVENTS[t.id].unshift({ ...commonEvt });
      targetLabel = t.name;
    }
  }
  projComposerClear();
  if(typeof renderProgress === 'function') renderProgress();
  if(typeof toast === 'function') toast(`Update saved to ${targetLabel}`);
}
// Build the nested "attach to" options list — Scope first, then each group
// with its tasks nested under it (via <optgroup>) so the picker reads as a
// scope → group → task hierarchy.
function _projComposerTargetOptions(){
  const groups = (typeof groupTasks === 'function')
    ? groupTasks(TASKS)
    : ROOMS.map(r => ({key:r, name:r, items: TASKS.filter(t => t.room === r)}));
  const scopeOpt = `<option value="scope"${projComposerTarget==='scope'?' selected':''}>Scope</option>`;
  const grpOpts = groups.filter(g => g.items.length).map(g => {
    const gVal = `grp:${g.key}`;
    const gSel = projComposerTarget === gVal ? ' selected' : '';
    const tasks = g.items.map(t => {
      const tVal = `task:${t.id}`;
      const tSel = projComposerTarget === tVal ? ' selected' : '';
      return `<option value="${tVal}"${tSel}>&nbsp;&nbsp;&nbsp;&nbsp;${esc(t.name)}</option>`;
    }).join('');
    return `<optgroup label="${esc(g.name)}">
      <option value="${gVal}"${gSel}>${esc(g.name)} group</option>
      ${tasks}
    </optgroup>`;
  }).join('');
  return scopeOpt + grpOpts;
}
// HTML for a single posted project update — reuses the tlx-row visual language
// so it slots naturally at the top of the timeline as if it were another entry.
function _projUpdateRowHtml(u){
  const photos = u.photos && u.photos.length
    ? `<div class="tlx-photos">${u.photos.map(p =>
        `<div class="tlx-photo" style="background:${_progPhotoBg(p.seed||0)}" title="Attached photo"></div>`
      ).join('')}</div>`
    : '';
  const noteHtml = u.note ? `<div class="tlx-note"><span class="tlx-note-lbl">Note</span>&ldquo;${esc(u.note)}&rdquo;</div>` : '';
  const bodyBox  = noteHtml ? `<div class="tlx-body">${noteHtml}</div>` : '';
  return `<div class="tlx-row is-user">
    <div class="tlx-rail">
      <div class="tlx-line top"></div>
      <div class="tlx-node is-user"></div>
      <div class="tlx-line bot"></div>
    </div>
    <div class="tlx-card">
      <div class="tlx-hd">
        <div class="tlx-hd-l">
          <span class="tlx-task">Project</span>
          <span class="tlx-who"><b>${esc(u.who)}</b><span class="tlx-verb">posted an update</span></span>
        </div>
        <div class="tlx-hd-r">
          <span class="tlx-time">${esc(u.when)}</span>
        </div>
      </div>
      ${bodyBox}
      ${photos}
    </div>
  </div>`;
}
// Composer card at the top of the Project activity list. Free-form note +
// optional photo attachments + a nested "attach to" picker + Save button.
function _projComposerHtml(){
  const photosPrev = projComposerPhotos.length
    ? `<div class="proj-comp-photos">${projComposerPhotos.map((p,i)=>`<div class="proj-comp-photo" style="background:${_progPhotoBg(p.seed||i)}"><button class="proj-comp-photo-x" onclick="event.stopPropagation();projComposerRemovePhoto(${i})" aria-label="Remove photo">×</button></div>`).join('')}</div>`
    : '';
  return `<div class="proj-composer" onclick="event.stopPropagation()">
    <textarea class="proj-comp-note" placeholder="Add an update" oninput="projComposerSetNote(this.value)">${esc(projComposerNote)}</textarea>
    ${photosPrev}
    <div class="proj-comp-actions">
      <button class="proj-comp-attach" onclick="event.stopPropagation();projComposerAddPhoto()">
        <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="10" height="8" rx="1"/><circle cx="5" cy="6" r="1"/><path d="M2 9l3-3 3 3 2-2 2 2"/></svg>
        Add photo
      </button>
      <label class="proj-comp-target">
        <span class="proj-comp-target-lbl">Attach to</span>
        <span class="proj-comp-target-sel">
          <select onchange="projComposerSetTarget(this.value)" aria-label="Attach update to">
            ${_projComposerTargetOptions()}
          </select>
          <svg class="proj-comp-target-caret" viewBox="0 0 12 12" fill="none"><path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </label>
      <span class="proj-comp-spacer"></span>
      <button class="proj-comp-post" onclick="event.stopPropagation();postProjectUpdate()">Save update</button>
    </div>
  </div>`;
}
function _progPerson(seed){ return PROGRESS_PEOPLE[seed % PROGRESS_PEOPLE.length]; }
function _progDate(daysAgo){
  const d = new Date(2026, 6, 4);
  d.setDate(d.getDate() - daysAgo);
  const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const h=String((10+daysAgo*3)%24).padStart(2,'0');
  const m=String((15+daysAgo*7)%60).padStart(2,'0');
  return `${M[d.getMonth()]} ${d.getDate()} · ${h}:${m}`;
}
// Build a plausible activity feed for a task based on its underlying shape.
// Cards are returned newest → oldest.
/* ── ACTIVITY : change events ──────────────────────────────────────────
   Each entry is ONE event = one thing that changed. An event may carry
   attachments (photos and/or a note), but it never bundles two changes.

   Shape:
     {daysAgo, kind, ev, task, person, field, from, to, status,
      note, photoCount}
     ev    : 'status' | 'contractor' | 'photos' | 'note' | 'product' | 'cost'
     from/to : the delta. Rendered as  from → to.
     status  : resulting task status AFTER this event (drives the node pill).
   The old generator wrote finished prose ("Materials arrived on site…")
   and mixed changes with current-values ("Contractor: Apex Carpentry" —
   which is a state, not a change). This emits deltas only. */
function activitiesFor(t){
  const feed = [];
  const seed  = t.id;
  const gc    = t.gc || 'Unassigned';
  const photos = t.photos || 0;
  const cost  = t.cost || '$0';
  // Era offset: spread each task's history across the project's real span so
  // events fall into plausible phases (between the lifecycle milestones).
  const ERA = [0, 12, 26, 41, 58, 74, 96, 118, 131][t.id % 9];
  const push = (o) => feed.push({task:t, ...o, daysAgo:(o.daysAgo||0) + ERA});
  // Updates the user posted this session land at the top of the feed.
  const mine = (typeof USER_EVENTS !== 'undefined' && USER_EVENTS[t.id]) || [];
  mine.forEach(e => feed.push({task:t, ...e}));

  // Task statuses are ONLY: not_started · in_progress · needs_rework · complete
  if(t.status === 'complete'){
    push({daysAgo:1, kind:'complete', ev:'status', person:_progPerson(seed),
      field:'Status', from:STATUS.in_progress.label, to:STATUS.complete.label, status:'complete',
      note:'Finished ahead of schedule. Signed off at walkthrough.',
      photoCount:Math.min(4, photos||2)});
    push({daysAgo:5, kind:'progress', ev:'photos', person:_progPerson(seed+2),
      status:'in_progress', photoCount:Math.min(3, Math.max(1, photos-1))});
    push({daysAgo:6, kind:'progress', ev:'note', person:_progPerson(seed+4),
      status:'in_progress',
      note:'Punch list walked with the GC. Two minor touch-ups noted, nothing blocking.'});
    push({daysAgo:8, kind:'progress', ev:'status', person:_progPerson(seed+1),
      field:'Status', from:STATUS.not_started.label, to:STATUS.in_progress.label, status:'in_progress'});

  } else if(t.status === 'in_progress'){
    // Photo-only: mid-work shots. Status does NOT change.
    push({daysAgo:1, kind:'progress', ev:'photos', person:_progPerson(seed),
      status:'in_progress', photoCount:Math.min(3, photos||2)});
    push({daysAgo:2, kind:'progress', ev:'note', person:_progPerson(seed+3),
      status:'in_progress',
      note:'Homeowner asked to keep the existing hardware. Confirmed with designer — no cost impact.'});
    push({daysAgo:3, kind:'progress', ev:'status', person:_progPerson(seed+1),
      field:'Status', from:STATUS.not_started.label, to:STATUS.in_progress.label, status:'in_progress'});
    push({daysAgo:4, kind:'delivered', ev:'contractor', person:_progPerson(seed+2),
      field:'Contractor', from:'Unassigned', to:gc, status:'not_started'});

  } else if(t.status === 'needs_rework'){
    push({daysAgo:1, kind:'flagged', ev:'status', person:_progPerson(seed),
      field:'Status', from:STATUS.in_progress.label, to:STATUS.needs_rework.label, status:'needs_rework',
      note:'Failed inspection. Reverse-panel gaps need to be re-cut.',
      photoCount:Math.min(3, photos||2)});
    push({daysAgo:2, kind:'progress', ev:'photos', person:_progPerson(seed+5),
      status:'needs_rework', photoCount:3});
    push({daysAgo:5, kind:'progress', ev:'note', person:_progPerson(seed+3),
      status:'in_progress',
      note:'Measured twice before the re-cut. Template is off by about an eighth on the left run.'});
    push({daysAgo:7, kind:'progress', ev:'status', person:_progPerson(seed+1),
      field:'Status', from:STATUS.not_started.label, to:STATUS.in_progress.label, status:'in_progress'});

  } else {
    push({daysAgo:2, kind:'delivered', ev:'contractor', person:_progPerson(seed),
      field:'Contractor', from:'Unassigned', to:gc, status:'not_started',
      note:`Kickoff scheduled next week.`});
    push({daysAgo:5, kind:'progress', ev:'note', person:_progPerson(seed+2),
      status:'not_started',
      note:'Owner still deciding on the finish. Waiting on a call back before we start.'});
    push({daysAgo:7, kind:'progress', ev:'cost', person:_progPerson(seed+1),
      field:'Cost', from:'—', to:cost, status:'not_started'});
  }
  return feed;
}

/* A photo's fill. Uploads made through the manager carry the actual file as
   an object URL, so they render as themselves; everything seeded falls back
   to the colour-blocked placeholder. The surfaces that draw a photo at any
   size go through here so the two kinds can't diverge. */
function _photoBg(p, i){
  // Single quotes: this lands inside style="..." in a template string, and
  // double quotes here close the HTML attribute early — the browser then
  // parses the fill as url("") and the tile renders blank.
  if(p && p.src) return `url('${p.src}') center/cover no-repeat`;
  const seed = (p && p.seed) || i || 0;
  return (typeof _progPhotoBg === 'function') ? _progPhotoBg(seed) : 'var(--stroke)';
}
/* A seeded photo as a file: one flat rectangle at a photograph's
   proportions, so anything that fits an image can fit this one. Both
   quote kinds are encoded — it rides in a src attribute. */
function _flatPhotoSrc(hex){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200">`
    + `<rect width="300" height="200" fill="${hex}"/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/'/g, '%27');
}
function _progPhotoBg(seed){
  // Colour-blocked SVG placeholders so the surrounding chrome (light tan
  // strip, white detail panel, dark hero backdrop) can be judged against
  // realistic photo content. Palettes are muted renovation tones — wood,
  // stone, sage, dusty blue, terracotta, plaster — with a "floor band" +
  // "cabinet edge" + accent shape so each thumbnail reads as an interior.
  /* All tan. The palette used to run wood, sage, dusty blue, terracotta,
     plaster and lilac so the chrome could be judged against varied photo
     content — but a reel of six different hues reads as the placeholders
     being the subject. Six values of one warm neutral keeps them legible
     as separate shots while letting the page's real colour (flags, status,
     the accent) stay the thing that means something. */
  const palettes = [
    {bg:'#CFC3AB', floor:'#95866A', wall:'#E6DCC7', acc:'#5E5342'}, // tan
    {bg:'#C4B69C', floor:'#8B7C60', wall:'#DFD3BC', acc:'#564B3B'}, // deeper tan
    {bg:'#D8CFBA', floor:'#A0917A', wall:'#EDE5D6', acc:'#6A5F4E'}, // pale tan
    {bg:'#C9BCA2', floor:'#8F8066', wall:'#E3D8C2', acc:'#5A4F3E'}, // mid tan
    {bg:'#D2C8B1', floor:'#998A70', wall:'#E9E0CD', acc:'#645846'}, // light tan
    {bg:'#BFB194', floor:'#847558', wall:'#DACEB4', acc:'#514735'}, // warm tan
  ];
  const p = palettes[Math.abs(seed) % palettes.length];
  // Vary composition a bit per seed (band height, accent x-position, size).
  const bandY = 62 + ((seed*13) % 12);      // 62-73
  const accX = 20 + ((seed*7) % 60);         // 20-79
  const accW = 14 + ((seed*5) % 18);         // 14-31
  const accH = 22 + ((seed*11) % 24);        // 22-45
  const edgeX = 30 + ((seed*17) % 40);       // 30-69
  /* Flat. The floor band, cabinet block and edge line were there so the
     chrome could be judged against something photo-shaped, but once they
     actually rendered they read as a drawing of a room — a repeated one,
     down a gallery of forty tiles. A field of colour says "photo here"
     without asking to be looked at. The six tans still differ per seed,
     so tiles stay legible as separate shots. */
  void bandY; void accX; void accW; void accH; void edgeX;
  return p.wall;
}
// Aggregate activities for every task in a group + synthesize a couple of
// group-level activities (walkthrough, materials arriving, punch list, etc.)
// so the group view has group-scoped context alongside its task-scoped feed.
/* ── ACTIVITY tab · filter + search state ─────────────────────────────
   actFilter narrows the activity feed by kind (progress/complete/
   delivered/flagged). actSearch is a typeahead over the TASKS in the
   current level — picking a result drills into that task. */
let actFilter = 'all';
let actSearch = '';
/* Filter has two axes, so values are prefixed:
     st:<key>  → entries whose RESULTING status is <key>
     ev:<kind> → entries that are ONLY a note, or ONLY photos
   Status filters answer "where did things land"; update-type filters answer
   "show me just the notes / just the photo drops". */
const ACT_FILTERS = [
  {v:'all', label:'All activity'},
  {group:'Status', items:[
    // Only the four statuses a TASK can hold. "In review" / "Pending review"
    // are scope-level statuses — filtering tasks by them would always be empty.
    {v:'st:not_started', label:'Not started'},
    {v:'st:in_progress', label:'In progress'},
    {v:'st:needs_rework',label:'Rework'},
    {v:'st:complete',    label:'Complete'},
  ]},
  {group:'Updates', items:[
    {v:'ev:note',   label:'Notes only'},
    {v:'ev:photos', label:'Photos only'},
  ]},
];
// Task level has ONE status, so a Status section would be meaningless there.
// It filters by update type only.
const ACT_FILTERS_TASK = [
  {v:'all', label:'All activity'},
  {group:'Updates', items:[
    {v:'ev:note',   label:'Notes only'},
    {v:'ev:photos', label:'Photos only'},
  ]},
];
// Scope level is a lifecycle narrative — its filter is about phase, not task
// status. "Milestones only" collapses every rollup for a pure phase view.
const ACT_FILTERS_SCOPE = [
  {v:'all', label:'All activity'},
  {group:'View', items:[
    {v:'sc:ms', label:'Milestones only'},
  ]},
  {group:'Updates', items:[
    {v:'ev:note',   label:'Notes only'},
    {v:'ev:photos', label:'Photos only'},
  ]},
];
// Which filter list applies at the current level?
function actFilterList(){
  if(selId) return ACT_FILTERS_TASK;
  if(selGroupKey) return ACT_FILTERS;
  return ACT_FILTERS_SCOPE;
}
// Flat lookup for labels (used by the empty state + trigger button).
const ACT_FILTER_LABEL = (v) => {
  if(v === 'all') return 'All activity';
  for(const list of [ACT_FILTERS, ACT_FILTERS_SCOPE]){
    for(const f of list){
      if(f.items){ const hit = f.items.find(i => i.v === v); if(hit) return hit.label; }
    }
  }
  return '';
};
// Does an entry pass the current filter?
//  st:  match on resulting status.
//  ev:  entry must be ONLY that thing — a note with no change and no photos,
//       or photos with no change and no note.
function actPasses(a){
  if(actFilter === 'all') return true;
  // Milestones are system markers, not updates. They stay visible under status
  // filters that match, but are never "notes only" or "photos only".
  if(a.ev === 'milestone') return actFilter.startsWith('st:') && a.status === actFilter.slice(3);
  if(actFilter.startsWith('st:')) return a.status === actFilter.slice(3);
  if(actFilter === 'ev:note')   return !!a.note && !a.photoCount && a.from === undefined;
  if(actFilter === 'ev:photos') return !!a.photoCount && !a.note && a.from === undefined;
  return true;
}
function setActFilter(v){ actFilter = v; renderWork(); }
// Custom dropdown open/close. Follows the .ver-chip pattern: an .open class
// on the wrapper reveals the menu.
function toggleActFilter(){
  const f = document.getElementById('pgdFilter');
  if(f) f.classList.toggle('open');
}
function pickActFilter(v){
  actFilter = v;
  const f = document.getElementById('pgdFilter');
  if(f) f.classList.remove('open');
  renderWork();
}
// Typeahead: matches tasks in the given group by name / contractor / code.
function actSearchMatches(groupKey){
  const q = (actSearch||'').trim().toLowerCase();
  if(!q) return [];
  // At scope level there is no group — search every task in the project.
  const pool = !groupKey
    ? TASKS
    : (groupKey === '__un'
        ? TASKS.filter(t => !t.gc)
        : (groupBy === 'contractor' ? TASKS.filter(t => t.gc === groupKey) : TASKS.filter(t => t.room === groupKey)));
  return pool.filter(t =>
    (t.name||'').toLowerCase().includes(q) ||
    (t.gc||'').toLowerCase().includes(q) ||
    (t.code||'').toLowerCase().includes(q)
  ).slice(0, 8);
}
function _actHl(text, q){
  if(!q) return esc(text);
  const i = (text||'').toLowerCase().indexOf(q.toLowerCase());
  if(i < 0) return esc(text);
  return esc(text.slice(0,i)) + '<mark>' + esc(text.slice(i, i+q.length)) + '</mark>' + esc(text.slice(i+q.length));
}
// Live typeahead — repaints only the dropdown so the input keeps focus.
function onActSearch(val){
  actSearch = val;
  // At SCOPE level the search also narrows the timeline itself, so we need a
  // full re-render (then restore focus + caret). At group level the timeline
  // isn't search-filtered, so we repaint only the dropdown and keep focus.
  if(!selGroupKey && !selId){
    renderWork();
    const i2 = document.getElementById('pgdSearchInput');
    if(i2){ i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); }
  }
  const wrap = document.getElementById('pgdSearchWrap');
  const ta   = document.getElementById('pgdTa');
  if(wrap) wrap.classList.toggle('has-val', !!val);
  if(!ta) return;
  const q = (val||'').trim();
  if(!q){ ta.classList.remove('open'); ta.innerHTML=''; return; }
  const hits = actSearchMatches(selGroupKey);
  ta.innerHTML = hits.length
    ? hits.map(t => `<button class="pgd-ta-item" onclick="actPickTask(${t.id})">
        <span class="pgd-ta-name">${_actHl(t.name, q)}</span>
        <span class="pgd-ta-gc">${esc(t.gc || 'Unassigned')}</span>
        <span class="pgd-ta-cost">${esc(t.cost || '$0')}</span>
      </button>`).join('')
    : `<div class="pgd-ta-empty">No tasks match "${esc(q)}"</div>`;
  ta.classList.add('open');
}
function actClearSearch(){
  actSearch = '';
  const inp = document.getElementById('pgdSearchInput');
  if(inp){ inp.value = ''; }
  if(selId){ renderWork(); const i2=document.getElementById('pgdSearchInput'); if(i2) i2.focus(); }
  else { if(inp) inp.focus(); onActSearch(''); }
}
// Selection changed level → a filter from the other level may not apply
// (e.g. a st:* status filter is meaningless on a single task). Reset both
// filter and search so each level opens clean.
function actResetControls(){ actFilter = 'all'; actSearch = ''; }
// Picking a typeahead result drills into that task (task level).
function actPickTask(id){
  actResetControls();
  selId = id; selGroupKey = null;
  if(openIds){ openIds.clear(); openIds.add(id); }
  if(typeof renderSidebar === 'function') renderSidebar();
  if(typeof renderWork === 'function') renderWork();
}
// The tan control bar. Shared primitive — scope + task levels will reuse it.
function actCtrlBarHtml(matchCount){
  const isTask = !!selId;
  const menu = actFilterList().map(f => {
    if(f.items){
      return `<div class="pgd-filter-h">${esc(f.group)}</div>` + f.items.map(i =>
        `<button class="pgd-filter-item${actFilter===i.v?' on':''}" onclick="event.stopPropagation();pickActFilter('${i.v}')">
          <span class="pgd-filter-tick">✓</span><span>${esc(i.label)}</span>
        </button>`).join('');
    }
    return `<button class="pgd-filter-item${actFilter===f.v?' on':''}" onclick="event.stopPropagation();pickActFilter('${f.v}')">
      <span class="pgd-filter-tick">✓</span><span>${esc(f.label)}</span>
    </button>`;
  }).join('');
  // Search means different things per level. At group level it's a typeahead
  // that finds TASKS. At task level there's only one task, so it filters this
  // task's activity text instead — no dropdown, just a live narrow.
  const searchLbl = isTask ? 'Search activity' : 'Search tasks';
  const searchPh  = isTask ? 'Find a note or update…'
                   : (selGroupKey ? 'Find a task in this group…' : 'Find a task or milestone…');
  return `<div class="pgd-ctrl-bar">
    <div class="pgd-ctrl-cell grow">
      <span class="pgd-ctrl-lbl">${searchLbl}</span>
      <span class="pgd-search${actSearch?' has-val':''}" id="pgdSearchWrap">
        <svg viewBox="0 0 14 14" stroke-width="1.6" stroke-linecap="round"><circle cx="6" cy="6" r="4.2"/><path d="M9.2 9.2L12.5 12.5"/></svg>
        <input id="pgdSearchInput" type="text" placeholder="${esc(searchPh)}"
               value="${esc(actSearch)}" autocomplete="off"
               oninput="${isTask ? 'onActSearchTask(this.value)' : 'onActSearch(this.value)'}" onclick="event.stopPropagation()"/>
        <button class="pgd-search-clear" onclick="event.stopPropagation();actClearSearch()" aria-label="Clear search">×</button>
        ${isTask ? '' : '<div class="pgd-ta" id="pgdTa"></div>'}
      </span>
    </div>
    <div class="pgd-ctrl-cell">
      <span class="pgd-ctrl-lbl">Activity type</span>
      <span class="pgd-filter" id="pgdFilter">
        <button class="pgd-filter-btn" onclick="event.stopPropagation();toggleActFilter()" aria-haspopup="listbox">
          <span>${esc(ACT_FILTER_LABEL(actFilter))}</span>
          <svg viewBox="0 0 12 12" fill="none"><path d="M3 4.5l3 3 3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="pgd-filter-menu" role="listbox" onclick="event.stopPropagation()">${menu}</div>
      </span>
    </div>
    <span class="pgd-ctrl-count">${matchCount} ${matchCount===1?'update':'updates'}</span>
  </div>`;
}
// Task-level search: narrows this task's activity by note text / person / verb.
// Re-renders the whole panel (no dropdown to preserve focus for), so we restore
// the caret afterwards.
function onActSearchTask(val){
  actSearch = val;
  renderWork();
  const inp = document.getElementById('pgdSearchInput');
  if(inp){ inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
}
// Does an entry match the task-level search text?
function actMatchesText(a){
  const q = (actSearch||'').trim().toLowerCase();
  if(!q) return true;
  const hay = [
    a.note || '',
    a.person?.who || '',
    TLX_VERB[a.ev] || '',
    a.field || '', a.from || '', a.to || '',
    a.title || '', a.sub || ''
  ].join(' ').toLowerCase();
  return hay.includes(q);
}
// Close the typeahead + filter menu + status dropdown on any outside click.
document.addEventListener('click', () => {
  if(typeof apMenuKey !== 'undefined' && apMenuKey !== null) apCloseMenu();
  const ta = document.getElementById('pgdTa');
  if(ta) ta.classList.remove('open');
  const f = document.getElementById('pgdFilter');
  if(f) f.classList.remove('open');
  const d = document.getElementById('updDd');
  if(d) d.classList.remove('open');
  const dn = document.getElementById('dwNoteLvlDd');
  if(dn) dn.classList.remove('open');
  document.querySelectorAll('.dw-note-menu.open').forEach(m => m.classList.remove('open'));
  document.querySelectorAll('.sec-hdr-dd.open').forEach(d => d.classList.remove('open'));
});

/* ── SCOPE LIFECYCLE MILESTONES ───────────────────────────────────────
   The scope timeline is a NARRATIVE, not a firehose. Its spine is the set of
   lifecycle milestones below — phase transitions the system records. All the
   task-level churn that happened BETWEEN two milestones is folded into a
   single collapsed rollup, so the page reads as the project's story with the
   detail available on demand rather than dumped inline.
   ms  : milestone kind → drives the tag copy
   who : the person who triggered it (lifecycle events are user-driven;
         completion thresholds are system-detected — see _sys) */
const SCOPE_MILESTONES = [
  {daysAgo:186, ms:'created',    label:'Project created',        who:'O. Ben-David', role:'Admin',
   sub:'Single-family renovation · 3484 South Main Street. Origination from Invitation Homes.'},
  {daysAgo:180, ms:'scope',      label:'Scope created',          who:'S. Martin', role:'Field agent',
   sub:'Initial walk completed. 14 tasks captured across 6 groups.'},
  {daysAgo:171, ms:'pending',    label:'Scope pending review',   who:'S. Martin', role:'Field agent',
   sub:'Submitted to admin for pricing and approval.'},
  {daysAgo:164, ms:'approved',   label:'Scope approved',         who:'O. Ben-David', role:'Admin',
   sub:'v1 approved at $24,180. Distributed to 4 contractors.'},
  {daysAgo:146, ms:'co',         label:'Change order created',   who:'D. Reyes', role:'Field agent',
   sub:'Change-order walk found rot behind the master bath vanity. 2 tasks added.'},
  {daysAgo:143, ms:'co_pending', label:'Change order pending review', who:'D. Reyes', role:'Field agent',
   sub:'Submitted for approval. Adds $3,490 to the scope.'},
  {daysAgo:139, ms:'co_approved',label:'Change order approved',  who:'O. Ben-David', role:'Admin',
   sub:'v3 approved at $27,670. Contractors notified of the revised scope.'},
  {daysAgo:112, ms:'started',    label:'Construction started',   who:'Kai', role:'System', _sys:true,
   sub:'First task moved to In progress. 4 contractors mobilized on site.'},
  {daysAgo:64,  ms:'half',       label:'Halfway — 50% of tasks complete', who:'Kai', role:'System', _sys:true,
   sub:'8 of 16 tasks marked complete. Project tracking on schedule.'},
  {daysAgo:22,  ms:'walk',       label:'Closeout walk completed', who:'S. Martin', role:'Field agent',
   sub:'All groups walked. Punch list captured for the remaining items.'},
  {daysAgo:9,   ms:'close',      label:'Closeout created',       who:'S. Martin', role:'Field agent',
   sub:'Closeout walk completed. Punch list captured for remaining items.'},
  {daysAgo:4,   ms:'close_pending', label:'Closeout pending review', who:'S. Martin', role:'Field agent',
   sub:'Submitted to admin for final sign-off.'},
];
// Milestone tag copy per kind.
const MS_TAG = {
  created:'Project', scope:'Scope', pending:'Review', approved:'Approved',
  co:'Change order', co_pending:'Review', co_approved:'Approved',
  close:'Closeout', close_pending:'Review', close_approved:'Approved',
  started:'Construction', half:'Progress', walk:'Walkthrough',
  complete:'Milestone',
};
/* Build the scope timeline: milestones in chronological order (newest first),
   with every task-level event that fell BETWEEN two milestones folded into a
   rollup entry. Returns a flat list of {type:'ms'|'roll'} rows. */
function scopeTimeline(){
  // All task events across the project.
  const events = [];
  TASKS.forEach(t => activitiesFor(t).forEach(a => events.push({...a, _task:t})));
  // Milestones newest-first.
  const ms = [...SCOPE_MILESTONES].sort((a,b) => a.daysAgo - b.daysAgo);
  const rows = [];
  ms.forEach((m, i) => {
    rows.push({type:'ms', ...m});
    // Events strictly between this milestone and the NEXT-older one belong in
    // the gap beneath it.
    const older = ms[i+1];
    const lo = m.daysAgo;
    const hi = older ? older.daysAgo : Infinity;
    const inGap = events.filter(e => e.daysAgo >= lo && e.daysAgo < hi);
    if(inGap.length){
      rows.push({type:'roll', key:`gap${i}`, items:inGap,
                 after:m.label, before:older ? older.label : null});
    }
  });
  return rows;
}
// Which rollups are expanded.
let scopeRollOpen = new Set();
function toggleScopeRoll(key){
  scopeRollOpen.has(key) ? scopeRollOpen.delete(key) : scopeRollOpen.add(key);
  renderWork();
}
/* A collapsed rollup: the task-level work that happened between two
   milestones. Just a dropdown — click to reveal the individual timeline rows,
   which use the same renderer as group / task level. */
function scopeRollHtml(r){
  const open = scopeRollOpen.has(r.key);
  const groups = new Set(r.items.map(e => e._task?.room).filter(Boolean));
  const sorted = [...r.items].sort((a,b)=>a.daysAgo-b.daysAgo);
  return `<div class="tlx-row is-roll">
    <div class="tlx-rail">
      <div class="tlx-line top"></div>
      <div class="tlx-node is-roll"></div>
      <div class="tlx-line bot"></div>
    </div>
    <div class="tlx-roll${open?' open':''}">
      <button class="tlx-roll-hd" onclick="toggleScopeRoll('${r.key}')">
        <svg class="tlx-roll-caret" viewBox="0 0 12 12" fill="none"><path d="M4.5 3l3 3-3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="tlx-roll-n">${open ? 'Hide' : 'Show'} ${r.items.length} ${r.items.length===1?'update':'updates'} across ${groups.size} ${groups.size===1?'group':'groups'}</span>
      </button>
      ${open ? `<div class="tlx-roll-body"><div class="tlx">${
        sorted.map((a,i)=>tlxRowHtml(a, i, sorted.length, (a._task?.id||1))).join('')
      }</div></div>` : ''}
    </div>
  </div>`;
}
/* Milestone row for the scope timeline. Lifecycle milestones are user-driven,
   so unlike the completion milestones they name a person. */
function scopeMsHtml(m){
  const when = _progDate(m.daysAgo);
  return `<div class="tlx-row is-ms">
    <div class="tlx-rail">
      <div class="tlx-line top"></div>
      <div class="tlx-node is-ms"></div>
      <div class="tlx-line bot"></div>
    </div>
    <div class="tlx-ms">
      <div class="tlx-ms-hd">
        <span class="tlx-ms-tag">
          <svg viewBox="0 0 12 12" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5l2.5 2.5 4.5-5.5"/></svg>
          ${esc(MS_TAG[m.ms] || 'Milestone')}
        </span>
        <span class="tlx-ms-time">${esc(when)}</span>
      </div>
      <div class="tlx-ms-title">${esc(m.label)}</div>
      ${m.sub ? `<div class="tlx-ms-sub">${esc(m.sub)}</div>` : ''}
      ${m._sys
        ? `<div class="tlx-ms-sys">Detected automatically by Kai</div>`
        : `<div class="tlx-ms-who"><b>${esc(m.who)}</b><span class="tlx-verb">${esc(m.role)}</span></div>`}
    </div>
  </div>`;
}

/* ── ACTIVITY TIMELINE renderer ───────────────────────────────────────
   Renders ONE change event as a timeline row: [rail | card].
   The card leads with the resulting status (the scannable thing), then the
   task, then who/when, then the change module (from → to), then any
   attachments (note and/or photos). Shared — scope + task levels reuse it. */
const TLX_VERB = {
  status:     'changed status',
  contractor: 'changed contractor',
  product:    'changed product',
  cost:       'changed cost',
  photos:     'added photos',
  note:       'added a note',
};
function tlxRowHtml(a, i, total, seedBase){
  const st  = STATUS[a.status] || STATUS.not_started;
  const p   = a.person || {};
  const when = (typeof _progDate === 'function') ? _progDate(a.daysAgo || 0) : '';
  // ── Milestone: system-generated. No person, no change module. ──
  if(a.ev === 'milestone'){
    return `<div class="tlx-row is-ms">
      <div class="tlx-rail">
        <div class="tlx-line top"></div>
        <div class="tlx-node is-ms"></div>
        <div class="tlx-line bot"></div>
      </div>
      <div class="tlx-ms">
        <div class="tlx-ms-hd">
          <span class="tlx-ms-tag">
            <svg viewBox="0 0 12 12" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5l2.5 2.5 4.5-5.5"/></svg>
            Milestone
          </span>
          <span class="tlx-ms-time">${esc(when)}</span>
        </div>
        <div class="tlx-ms-title">${esc(a.title || '')}</div>
        ${a.sub ? `<div class="tlx-ms-sub">${esc(a.sub)}</div>` : ''}
        <div class="tlx-ms-sys">Detected automatically by Kai</div>
      </div>
    </div>`;
  }
  const label = a._isGroup ? (a.group || 'Group') : (a.task ? a.task.name : (a._task ? a._task.name : ''));
  const verb  = TLX_VERB[a.ev] || 'updated';
  // Change, written as a sentence rather than a keyed chip.
  const chg = (a.from !== undefined && a.to !== undefined) ? `<div class="tlx-chg">
      <span class="f">${esc(a.field || '')}</span> changed from
      <span class="from">${esc(a.from)}</span><span class="arw">→</span><span class="to">${esc(a.to)}</span>
    </div>` : '';
  // Note reads as someone's words: quoted + italic on a rule.
  const note = a.note ? `<div class="tlx-note">
      <span class="tlx-note-lbl">Note</span>&ldquo;${esc(a.note)}&rdquo;
    </div>` : '';
  // Tan box only renders if there's something to say.
  const bodyBox = (chg || note) ? `<div class="tlx-body">${chg}${note}</div>` : '';
  const photos = a.photoCount ? `<div class="tlx-photos">${Array.from({length:a.photoCount}).map((_,k)=>
      `<div class="tlx-photo" style="background:${_progPhotoBg((seedBase + (a.daysAgo||0) + k) * 3)}" title="Photo ${k+1}"></div>`
    ).join('')}</div>` : '';
  const photoCt = a.photoCount
    ? `<div class="tlx-att">+${a.photoCount} ${a.photoCount===1?'photo':'photos'}</div>` : '';
  return `<div class="tlx-row">
    <div class="tlx-rail">
      <div class="tlx-line top"></div>
      <div class="tlx-node ${st.cls}"></div>
      <div class="tlx-line bot"></div>
    </div>
    <div class="tlx-card">
      <div class="tlx-hd">
        <div class="tlx-hd-l">
          <span class="tlx-task">${esc(label)}</span>
          <span class="tlx-who"><b>${esc(p.who || 'Someone')}</b><span class="tlx-verb">${esc(verb)}</span></span>
        </div>
        <div class="tlx-hd-r">
          <span class="tlx-status ${st.cls}">${esc(st.label)}</span>
          <span class="tlx-time">${esc(when)}</span>
        </div>
      </div>
      ${bodyBox}
      ${photoCt}
      ${photos}
    </div>
  </div>`;
}
// Aggregate activities for every task in a group + synthesize a couple of
// group-level activities (walkthrough, materials arriving, punch list, etc.)
// so the group view has group-scoped context alongside its task-scoped feed.
function activitiesForGroup(groupKey){
  const tasks = groupKey === '__un'
    ? TASKS.filter(t => !t.gc)
    : (groupBy === 'contractor' ? TASKS.filter(t => t.gc === groupKey) : TASKS.filter(t => t.room === groupKey));
  const groupSeed = groupKey.length + (tasks[0]?.id || 1);
  // Updates the user posted to this group land at the top of its feed.
  const mine = (typeof USER_GROUP_EVENTS !== 'undefined' && USER_GROUP_EVENTS[groupKey]) || [];
  // Group-scoped events. Also change events — a walkthrough is a note event
  // against the group, materials staging is a note event. They carry no task.
  const groupLevel = [
    {daysAgo:0, kind:'complete', ev:'note', person:_progPerson(groupSeed), status:'complete',
     group:groupKey, _isGroup:true, photoCount:3,
     note:`Walkthrough completed. ${tasks.length} ${tasks.length===1?'task':'tasks'} reviewed, notes captured per line item.`},
    {daysAgo:6, kind:'delivered', ev:'note', person:_progPerson(groupSeed+2), status:'in_progress',
     group:groupKey, _isGroup:true, photoCount:2,
     note:`Bulk materials staged for ${groupKey.toLowerCase()}. Contractor confirmed receipt.`},
  ];
  // ── Milestone: every task in the group is complete. System-generated —
  // Kai detects the threshold, no user action produced it. Only emitted when
  // the condition actually holds, so it isn't decorative.
  const allDone = tasks.length > 0 && tasks.every(t => t.status === 'complete');
  if(allDone){
    groupLevel.unshift({
      daysAgo:0, kind:'complete', ev:'milestone', status:'complete',
      _isGroup:true, _isMilestone:true, group:groupKey,
      title:`All tasks complete in ${groupKey}`,
      sub:`${tasks.length} of ${tasks.length} tasks marked complete. This group is ready for closeout review.`
    });
  }
  // Task events flow up unchanged — the timeline renderer reads a.task for the
  // title, so no string-mangling of the title is needed any more.
  const taskActivities = [];
  tasks.forEach(t => {
    activitiesFor(t).forEach(a => taskActivities.push({...a, _task: t}));
  });
  // Combine + sort newest first (smaller daysAgo). Milestones sort to the top
  // of their day so the threshold reads as the culmination of that day's work.
  return [...mine, ...groupLevel, ...taskActivities].sort((x,y)=>
    (x.daysAgo - y.daysAgo) || ((y._isMilestone?1:0) - (x._isMilestone?1:0)));
}
// Photos for a group: pulls from the flat PHOTOS store (group photos + any
// task photos in the group's tasks). Falls back to synthesized swatches if
// PHOTOS hasn't been seeded.
function photosForGroupInProgress(groupKey){
  if(typeof PHOTOS === 'undefined' || !PHOTOS.length) return [];
  const tasks = groupKey === '__un'
    ? TASKS.filter(t => !t.gc)
    : (groupBy === 'contractor' ? TASKS.filter(t => t.gc === groupKey) : TASKS.filter(t => t.room === groupKey));
  const taskCodes = new Set(tasks.map(t=>t.code));
  // Group photos for that room (only when grouping by room), plus any task
  // photos whose task code lands in this group.
  const rooms = groupBy === 'room' ? [groupKey] : [];
  return PHOTOS.filter(p =>
    (p.kind === 'group' && rooms.includes(p.room)) ||
    (p.kind === 'task' && taskCodes.has(p.task))
  );
}
// Track which per-group sections in the project view are expanded. First one
// opens by default; the rest collapse to keep the page scannable.
let progExpanded = null;
function toggleProgGroup(key){
  if(!progExpanded) progExpanded = new Set();
  progExpanded.has(key) ? progExpanded.delete(key) : progExpanded.add(key);
  renderProgress();
}
function progCardHtml(a, seedBase){
  const detailsHtml = (a.details||[]).map(([k,v,cls]) => `<div class="prog-card-detail"><span>${k}</span><span class="val ${cls||''}">${v}</span></div>`).join('');
  const photosHtml = a.photoCount ? `<div class="prog-card-photos">${Array.from({length:a.photoCount}).map((_,i)=>`<div class="prog-card-photo" style="background:${_progPhotoBg(seedBase+i)}" title="Progress photo ${i+1}"></div>`).join('')}</div>` : '';
  return `<div class="prog-card">
    <div class="prog-card-head">
      <div class="prog-card-title">${a.title}</div>
      <div class="prog-card-time">${_progDate(a.daysAgo)}</div>
    </div>
    <div class="prog-card-author">${a.person.who} <span class="role">· ${a.person.role}</span></div>
    ${a.notes?`<div class="prog-card-notes">${a.notes}</div>`:''}
    ${detailsHtml?`<div class="prog-card-details">${detailsHtml}</div>`:''}
    ${photosHtml}
  </div>`;
}
// Shared group-page renderer used by both the Activity tab (renderProgress)
// and the Editor tab (renderShop) when a group is selected in the sidebar.
// Returns the HTML string; the caller assigns it to workBody.
//   opts.includeActivity — true (Activity tab) renders the group activity
//     feed at the bottom + the activity control bar at the top. Editor
//     omits both — it just shows the overview card + photos + tasks list.
//   opts.taskOnClick — name of the global function to invoke when a task
//     row in the list is clicked. Activity uses 'pgdGoto'; Editor uses
//     'selectTask' so the click lands in the Editor task detail card.

/* Task row for the group page and the scope page. Extracted so the two
   render identical rows — same status vocabulary, same truncation, same
   click routing. */
/* Column labels above the task rows. */

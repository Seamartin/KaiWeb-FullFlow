/* ── Overview ────────────────────────────────────────────────────────
   What the job is and where it is, before anything about the scope. It
   answers the questions you ask on arrival — whose job, which property,
   what is it worth, when is it due — so it sits ahead of the Editor rather
   than being reached through it. */
let OV_ACCESS = false, OV_CRA = false;
/* The header card's second line — ids, counts, photo and video tallies —
   is reference, not identity. It was costing a band of height at the top of
   every page to say things nothing downstream depends on. Name and money
   stay; the rest is one click away. Held for the session so a reader who
   wants it keeps it. */
let HDR_OPEN = false;
function hdrToggle(){
  HDR_OPEN = !HDR_OPEN;
  document.body.classList.toggle('hdr-open', HDR_OPEN);
  document.querySelectorAll('.pgd-hdr-more').forEach(b => {
    b.setAttribute('aria-expanded', String(HDR_OPEN));
    b.setAttribute('title', HDR_OPEN ? 'Hide details' : 'Show details');
  });
}
function _hdrMoreHtml(){
  return `<button class="pgd-hdr-more" onclick="event.stopPropagation();hdrToggle()"
    aria-expanded="${HDR_OPEN}" title="${HDR_OPEN ? 'Hide details' : 'Show details'}"
    aria-label="Toggle details"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5L6 7.5l3-3"/></svg></button>`;
}
function ovToggleAccess(){ OV_ACCESS = !OV_ACCESS; renderOverview(); }
function ovToggleCra(){ OV_CRA = !OV_CRA; renderOverview(); }

/* ── The identity strip ───────────────────────────────────────────────
   Not a card of fields — a label for the job. Everything on it is
   something you'd read out to identify this property to someone else:
   what it looks like, where it is, where it has got to, and the three
   numbers people quote. Nothing here is looked up; it is all recognised
   at a glance, which is why it is one thin band rather than a grid. */
const _OV_STAGE = {
  draft:               {t:'Scoping',         c:'s-notstarted'},
  review:              {t:'In review',       c:'s-inreview'},
  work:                {t:'In construction', c:'s-inprogress'},
  closeout:            {t:'Closeout',        c:'s-pending'},
  'closeout-approved': {t:'Closed',          c:'s-complete'},
};
function _ovProjStatus(){
  return _OV_STAGE[typeof PROJ_MODE !== 'undefined' ? PROJ_MODE : 'work']
    || _OV_STAGE.work;
}
/* A role is held by whoever has taken it. Turn-based work means that can
   be more than one person, so every role renders as a list even when it
   is a list of one — a field that changes shape when a second name
   arrives is a field people stop trusting. */
function _ovPeople(k, v){
  const list = (Array.isArray(v) ? v : [v]).filter(Boolean);
  if(!list.length) return _ovField(k, '—');
  return _ovField(k, `<span class="ov-who">${list.map(n =>
    `<span class="ov-who-n">${esc(n)}</span>`
  ).join('')}</span>`);
}
/* Job details edits in place. The card has one control, so it lives on
   the section header beside the title rather than on a sub-header inside
   the card — a card with one section does not need to name itself, and
   "Team, schedule & property information" was a title under a title. */
let OV_DETAILS_EDIT = false;
function ovEditDetails(){
  OV_DETAILS_EDIT = !OV_DETAILS_EDIT;
  if(typeof renderWork === 'function') renderWork();
}
/* ── The organisation's own name and reference ───────────────────────
   What the customer calls this job inside their own company. Nothing
   else on the page knows it, so it is typed here with the rest of the
   strip's editable facts. */
let ORG = {name:'Kaiizen', id:(typeof PROJECT !== 'undefined' ? PROJECT.id : '')};
/* One switch for the whole strip, not a pencil per field. Hung off a
   single label it said that one number was the editable thing up here,
   which was never true: what kind of job this is, which market it is in
   and when the scope is due are all somebody's to change. Last updated
   and With are the two the record keeps for itself — a field you can
   type into is a field somebody can be wrong about. */
let OV_ID_EDIT = false;
function ovEditId(){
  OV_ID_EDIT = !OV_ID_EDIT;
  if(typeof renderWork === 'function') renderWork();
  /* Nothing takes the caret. When one pencil opened one field, putting
     the text under selection was finishing the gesture; with four
     fields open it picks one of them for the person and offers to
     overwrite it on the next keystroke. */
}
function ovSetOrg(k, v){
  ORG[k] = v;
  /* The id is quoted all over the prototype off PROJECT, so the two stay
     one value rather than drifting apart the moment somebody types. */
  if(k === 'id' && typeof PROJECT !== 'undefined') PROJECT.id = v;
}
function ovSetProp(k, v){ if(typeof PROPERTY !== 'undefined') PROPERTY[k] = v; }
/* ── The edit control ────────────────────────────────────────────────
   A pencil in a square says "edit" to anybody who has met one before,
   and nothing at all to anybody who has not — and the way OUT of a mode
   is worth spelling out, because a tick on its own is the one mark
   people read as "saved" when it means "stop". So both carry the word. */
/* Leaving the mode is a button, because it is the one thing in the
   module that commits: a tick and a word in tan sat at the same volume
   as the pencil that opened it, and a way out that looks like the way
   in is a way out people do not take. Cancel keeps the label voice —
   it is the quiet half of the pair, and the one you do not want anybody
   hitting by reflex. */
let _OV_SNAP = null;
function _ovSnapTake(){
  try{
    _OV_SNAP = JSON.stringify({
      p: (typeof PROPERTY !== 'undefined') ? PROPERTY : null,
      o: (typeof ORG !== 'undefined') ? ORG : null,
      b: (typeof JOB_BUDGET !== 'undefined') ? JOB_BUDGET : null,
    });
  } catch(e){ _OV_SNAP = null; }
}
/* The fields write straight into the job as you type, so Cancel is a
   restore rather than a discard: everything these modules can touch
   goes back to what it was when the pencil was pressed. */
function ovEditCancel(){
  if(_OV_SNAP){
    try{
      const s = JSON.parse(_OV_SNAP);
      if(s.p && typeof PROPERTY !== 'undefined'){
        Object.keys(PROPERTY).forEach(k => { if(!(k in s.p)) delete PROPERTY[k]; });
        Object.assign(PROPERTY, s.p);
      }
      if(s.o && typeof ORG !== 'undefined'){
        Object.keys(ORG).forEach(k => { if(!(k in s.o)) delete ORG[k]; });
        Object.assign(ORG, s.o);
        if(typeof PROJECT !== 'undefined' && s.o.id != null) PROJECT.id = s.o.id;
      }
      if(s.b != null && typeof JOB_BUDGET !== 'undefined') JOB_BUDGET = s.b;
    } catch(e){}
  }
  _OV_SNAP = null;
}
function ovEditDone(){ _OV_SNAP = null; }
function _ovEditBtn(on, go, what){
  if(on && !_OV_SNAP) _ovSnapTake();
  if(!on){
    return `<button class="ov-edit" onclick="event.stopPropagation();${go}"
      title="Edit ${what}">${_icoPencil()}<i>Edit</i></button>`;
  }
  return `<span class="ov-edit-set">
    <button class="ov-cancel" onclick="event.stopPropagation();ovEditCancel();${go}"
      title="Discard these changes"><i>Cancel</i></button>
    ${/* No tooltip: the button says what it does. */ ''}
    <button class="ov-edit is-on" onclick="event.stopPropagation();ovEditDone();${go}"
      >${_icoCheck()}<i>Done</i></button>
  </span>`;
}
/* The roles a person can hold on a job. A fixed set, so adding somebody
   is a choice rather than a free-text field two people spell differently. */
const TEAM_ROLES = ['Field user', 'Project manager'];
function _ovTeamArr(){
  if(typeof PROPERTY === 'undefined') return [];
  if(!Array.isArray(PROPERTY.team)) PROPERTY.team = [];
  return PROPERTY.team;
}
function ovTeamSet(i, f, v){ const t = _ovTeamArr(); if(t[i]) t[i][f] = v; }
/* Taking somebody off a job is not a typo to undo — they lose the job
   from their list and they are told why — so it asks first, in the
   module's own dialog, and says what else happens. A row that was only
   just added and has no name yet is nothing to confirm: it goes. */
function ovTeamRemove(i){
  const t = _ovTeamArr();
  const m = t[i];
  if(!m || !m.n) return _ovTeamDrop(i);
  const hasJob = PROPERTY.with === m.n;
  if(typeof v2gConfirm === 'function'){
    v2gConfirm({
      title: `Remove ${m.n} from this job?`,
      body: `${m.n} loses access to ${PROPERTY.address} and is notified that they `
        + `have been taken off it. Any tasks assigned to them stay on the job and come `
        + `back unassigned.${hasJob ? ' The job is currently with them, so it returns to no one.' : ''}`,
      confirm: 'Remove',
      onOk: () => _ovTeamDrop(i)
    });
    return;
  }
  _ovTeamDrop(i);
}
function _ovTeamDrop(i){
  const t = _ovTeamArr();
  if(t[i] && PROPERTY.with === t[i].n) PROPERTY.with = '';
  t.splice(i, 1);
  if(typeof renderWork === 'function') renderWork();
}
/* ── Who can be added ────────────────────────────────────────────────
   Everyone in this market, which is the set a job can draw from. A blank
   row to type a name into was the old way, and it invited two spellings
   of the same person: these are people who already exist. */
const MARKET_PEOPLE = [
  {n:'A. Mosny',     r:'Project manager'},
  {n:'C. Markworth', r:'Field user'},
  {n:'C. Martin',    r:'Field user'},
  {n:'D. Whitfield', r:'Field user'},
  {n:'G. Fieldo',    r:'Field user'},
  {n:'G. Han',       r:'Field user'},
  {n:'G. Lowe',      r:'Field user'},
  {n:'J. Moore',     r:'Project manager'},
  {n:'M. Abbott',    r:'Project manager'},
  {n:'P. Nkemelu',   r:'Field user'},
  {n:'S. Delamore',  r:'Project manager'},
  {n:'T. Oyelaran',  r:'Field user'},
];
let OV_TEAM_PICK = false;
let OV_TEAM_PICKED = new Set();
function ovTeamPickOpen(){
  OV_TEAM_PICK = !OV_TEAM_PICK;
  OV_TEAM_PICKED = new Set();
  if(typeof renderWork === 'function') renderWork();
}
function ovTeamPickToggle(n){
  const k = String(n);
  if(OV_TEAM_PICKED.has(k)) OV_TEAM_PICKED.delete(k); else OV_TEAM_PICKED.add(k);
  /* No repaint. Rebuilding the page on every tick threw away the list
     the person is halfway down — scroll position, focus and all — so the
     second box they reached for was on an element that no longer
     existed. The boxes keep their own state; only the count moves. */
  const go = document.querySelector('.ov-pick-go');
  if(go){
    const c = OV_TEAM_PICKED.size;
    go.disabled = !c;
    go.textContent = 'Add' + (c ? ' ' + c : '');
  }
}
function ovTeamPickAdd(){
  const t = _ovTeamArr();
  MARKET_PEOPLE.forEach(p => { if(OV_TEAM_PICKED.has(p.n)) t.push({n:p.n, r:p.r}); });
  const n = OV_TEAM_PICKED.size;
  OV_TEAM_PICK = false; OV_TEAM_PICKED = new Set();
  if(n && typeof toast === 'function')
    toast(n + (n === 1 ? ' person' : ' people') + ' added to the team');
  if(typeof renderWork === 'function') renderWork();
}
function ovTeamAdd(){
  _ovTeamArr().push({n:'', r:'', _new:true});
  if(typeof renderWork === 'function') renderWork();
  requestAnimationFrame(() => {
    const ins = document.querySelectorAll('.ov-team-row.is-ed .ov-team-in-n');
    const last = ins[ins.length - 1];
    if(last) last.focus();
  });
}
/* A field that edits itself. The label stays put and the value becomes
   the input, so nothing moves when the mode flips. */
function _ovFieldEd(k, key, cls){
  const v = (typeof PROPERTY !== 'undefined' && PROPERTY[key] != null) ? PROPERTY[key] : '';
  return `<div class="ov-f${cls ? ' ' + cls : ''}"><span class="ov-k">${esc(k)}</span>
    <input class="ov-in" value="${esc(String(v))}" aria-label="${esc(k)}"
      oninput="ovSetProp('${esc(key)}',this.value)"></div>`;
}
/* The team block. Reading down it is the people on the job and what
   each one is here to do — and the person the job is sitting with says
   so in words rather than as a mark you have to have been told about. */
function _ovTeamHtml(P, hideLabel){
  const team = Array.isArray(P.team) ? P.team : [];
  const active = P.with || '';
  const ed = (typeof OV_DETAILS_EDIT !== 'undefined') && OV_DETAILS_EDIT;
  if(!team.length && !ed) return '';
  /* Editing, the row keeps its shape — name, then role, then who has it
     — so the block does not rearrange itself the moment you touch it.
     The tag becomes the control that hands the job over. */
  /* Editing this block is about who is ON the job, not about their names
     or whose turn it is: people are added and removed here, and a row
     that already names somebody stays as it reads. A row just added is
     the exception — it has nothing to read yet, so it takes its name and
     role from fields until it does. */
  const x = (i, n) => `<button type="button" class="ov-team-x" onclick="ovTeamRemove(${i})"
      title="Remove from the team" aria-label="Remove ${esc(n || 'this person')}">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg>
    </button>`;
  const rows = team.map((m, i) => {
    if(ed && (m._new || !m.n)) return `<div class="ov-team-row is-ed">
      <input class="ov-in ov-team-in-n" value="${esc(m.n || '')}" aria-label="Name"
        placeholder="Name" oninput="ovTeamSet(${i},'n',this.value)">
      ${/* Two roles exist, so this is a choice, not a field to type a
            typo into. */ ''}
      <select class="ov-in ov-team-in-r ov-sel" aria-label="Role"
        onchange="ovTeamSet(${i},'r',this.value)">
        <option value=""${m.r ? '' : ' selected'} disabled>Role</option>
        ${TEAM_ROLES.map(rl => `<option value="${esc(rl)}"${
          m.r === rl ? ' selected' : ''}>${esc(rl)}</option>`).join('')}
      </select>
      ${x(i, m.n)}
    </div>`;
    /* Role over name, the way every other field on this card is set:
       the label says what the thing is and the value says which one. Side
       by side the two ran together into "M. Abbott Project manager", one
       phrase in two weights, and the roles stopped being a column you
       could read down. */
    return `<div class="ov-team-row${ed ? ' is-ed is-set' : ''}">
      <span class="ov-team-rl">${esc(m.r || '')}</span>
      <span class="ov-team-nm">${esc(m.n)}</span>
      ${/* Who has the job is on the strip at the top of the page; here
            the list is the team, and a tag on one row made the block
            about a state rather than about who is on it. */ ''}
      ${ed ? x(i, m.n) : ''}
    </div>`;
  }).join('');
  /* The label moves out when the card's own header is carrying it — see
     the Job details card, where Team leads the header and the edit
     control sits opposite it. */
  return `<div class="ov-f ov-team${hideLabel ? ' is-hdless' : ''}">
    ${hideLabel ? '' : '<span class="ov-k">Team</span>'}
    <div class="ov-team-list${ed ? ' is-ed' : ''}">
      ${rows}
      ${!ed ? '' : (() => {
        const onJob = {};
        team.forEach(m => { if(m.n) onJob[m.n] = 1; });
        const pool = MARKET_PEOPLE.filter(p => !onJob[p.n]);
        const n = OV_TEAM_PICKED.size;
        /* The list drops below the control and spans the block, so it
           opens into empty page rather than over the names it is adding
           to — and it is the last row, which is where a reader who has
           just read the team is already looking. */
        return `<div class="ov-team-addwrap">
          <button type="button" class="ov-team-add${OV_TEAM_PICK ? ' is-on' : ''}"
            onclick="ovTeamPickOpen()" aria-expanded="${OV_TEAM_PICK}"
            >+ Add team member</button>
          ${!OV_TEAM_PICK ? '' : `<div class="ov-pick">
            <div class="ov-pick-hd">Everyone in ${esc((P && P.market) || 'this market')}</div>
            <div class="ov-pick-list">${pool.length
              ? pool.map(p => `<label class="ov-pick-row">
                  <input type="checkbox"${OV_TEAM_PICKED.has(p.n) ? ' checked' : ''}
                    onchange="ovTeamPickToggle('${esc(p.n).replace(/'/g, "\\'")}')">
                  <span class="ov-pick-nm">${esc(p.n)}</span>
                  <span class="ov-pick-rl">${esc(p.r)}</span></label>`).join('')
              : `<div class="ov-pick-none">Everyone in this market is already on the job.</div>`}</div>
            <div class="ov-pick-ft">
              <button type="button" class="ov-pick-cancel" onclick="ovTeamPickOpen()">Cancel</button>
              <button type="button" class="ov-pick-go"${n ? '' : ' disabled'}
                onclick="ovTeamPickAdd()">Add${n ? ' ' + n : ''}</button>
            </div>
          </div>`}
        </div>`;
      })()}
    </div>
  </div>`;
}
/* The photo is the only thing on this page that is a picture of the
   property, so it opens the place the rest of them live. */
function ovOpenMedia(){
  if(typeof MEDIA_VIEW !== 'undefined') MEDIA_VIEW = 'gallery';
  if(typeof selId !== 'undefined') selId = null;
  if(typeof selGroupKey !== 'undefined') selGroupKey = null;
  if(typeof scopeView !== 'undefined') scopeView = true;
  /* Pinned to the whole scope so the gallery opens on every photo rather
     than inheriting whatever the rail last had selected. */
  if(typeof pmPin === 'function') pmPin({scope:'scope'});
  /* Beside Overview, not instead of it. The photo is a way into the
     pictures while you are reading the job — swapping the whole pane out
     makes it a navigation step and costs you the page you were on. */
  if(typeof _setPair === 'function' && typeof isSplittable === 'function'
    && isSplittable('overview') && isSplittable('pano')){
    _setPair('overview', 'pano');
    if(typeof _applyWorkMode === 'function') _applyWorkMode();
  } else if(typeof setWorkMode === 'function') setWorkMode('pano');
  requestAnimationFrame(() => {
    ['workBody', 'workBodyB'].forEach(id => {
      const b = document.getElementById(id); if(b) b.scrollTop = 0;
    });
  });
}
/* A person as they are written across this page: the name carrying the
   weight, their role beside it in tan. */
function _ovRoleOf(name){
  if(!name || typeof PROPERTY === 'undefined' || !Array.isArray(PROPERTY.team)) return '';
  const m = PROPERTY.team.find(x => x.n === name);
  return m ? (m.r || '') : '';
}
function _ovWhoHtml(name){
  if(!name) return '\u2014';
  const r = _ovRoleOf(name);
  return `<span class="ov-who-n"><b>${esc(name)}</b>${
    r ? `<i>${esc(r)}</i>` : ''}</span>`;
}
/* ── Reading an outdated scope ───────────────────────────────────────
   Which version is on screen is a fact about the job, so Overview is
   where it is stated — above the property, because it qualifies
   everything under it, and carrying the way back to the live document.
   It says nothing at all while you are on the current scope. */
function _ovOutdatedHtml(){
  if(typeof currentVersionId === 'undefined' || currentVersionId === 'v3') return '';
  const v = (typeof VERSIONS !== 'undefined')
    ? VERSIONS.find(x => x.id === currentVersionId) : null;
  if(!v) return '';
  const lbl = (typeof versionLabel === 'function') ? versionLabel(v) : ('Scope V' + (v.num || 1));
  /* Two things wear this band and they are not the same fact. A closed
     job is finished — the way out of it is to open it again. An older
     scope is simply not the one the job runs on, and the way out is to
     go back to the one that does. */
  const closed = v.kind === 'closeout';
  /* The state first, in one short sentence you cannot miss, and the
     detail under it. One sentence carrying both made the fact that the
     job is closed something you had to read to the end of. */
  const lead = closed ? 'This job is closed.' : `You are reading ${lbl}.`;
  const rest = closed
    ? `The closeout was approved on ${esc(v.at || '')}. All data is read-only.`
    : `Approved ${esc(v.at || '')}. The job runs on the current scope \u2014 all data is read-only.`;
  return `<div class="ov-outdated">
    <span class="ov-outdated-b"><b>${esc(lead)}</b><i>${rest}</i></span>
    <button type="button" class="ov-outdated-btn" onclick="${
      closed ? 'reactivateJob()' : "switchVersion('v3')"}"
      >${closed ? 'Reactivate job' : 'Return to current'}</button>
  </div>`;
}
/* Reopening a closed job puts you back on the live scope — the closeout
   stays where it is, as the record of what the job was when it closed. */
function reactivateJob(){
  if(typeof switchVersion === 'function') switchVersion('v3');
  if(typeof toast === 'function') toast('Job reactivated \u00b7 back on the current scope');
}
function _ovIdentityHtml(P){
  const st = _ovProjStatus();
  /* Beds, baths and square feet travel together — they are how a
     property is described in one breath, so they are one line under the
     address rather than three fields in a row of codes. */
  const size = [
    P.beds  ? `${esc(P.beds)}<i> bd</i>`   : '',
    P.baths ? `${esc(P.baths)}<i> ba</i>`  : '',
    P.sqft  ? `${esc(P.sqft)}<i> sqft</i>` : '',
  ].filter(Boolean).join('<span class="ov-id-dot">·</span>');
  return `<div class="ov-id">
    ${/* The tag says what the photo opens onto rather than what it is —
          "street view" was a caption, and the count is the reason to
          click. */ ''}
    <button type="button" class="ov-id-shot" onclick="ovOpenMedia()"
      title="Open the gallery beside this page"><span class="ov-shot-tag">${
        (typeof PHOTOS !== 'undefined' && PHOTOS) ? PHOTOS.length : 0} photos</span></button>
    ${/* The photo is one column and everything else is the other, so the
          photo runs the full height of the strip however the text inside
          it wraps. Three siblings in one wrapping flex row left it
          stranded at the top of a two-row band. */ ''}
    ${/* The whole address on one line — street, city, state, zip — because
          that is the thing being recognised, and splitting it across two
          lines made the reader assemble it. What the job is called and
          what the property is follow underneath, in the lighter voice. */ ''}
    <div class="ov-id-body">
      ${/* The control belongs to the strip, so it sits in the strip's top
            right corner — level with the address, opposite the thing it
            names — rather than against whichever label happened to be
            editable first. */ ''}
      <div class="ov-id-main">
        <div class="ov-id-main-l">
          <div class="ov-id-addr">${esc([P.address, P.locality].filter(Boolean).join(', '))}</div>
          <div class="ov-id-sub">${P.jobName ? `<i>${esc(P.jobName)}</i>` : ''}${
            (P.jobName && size) ? `<span class="ov-id-dot">\u00b7</span>` : ''}${
            size ? `<span class="ov-id-size">${size}</span>` : ''}</div>
        </div>
        ${_ovEditBtn(OV_ID_EDIT, 'ovEditId()', 'the job identity')}
      </div>
      ${/* Six facts, three to a row: what the job is, where, and what it
            is called; then when it is due, when it last moved, and whose
            hands it is in. */ ''}
      <div class="ov-id-facts">
        ${/* What kind of job, as a fact like every other fact on this
              strip. It was a chip beside a status pill — two pieces of
              chrome answering a one-word question, and the status among
              them claiming a stage that the documents below already
              state, row by row, with dates on them. */ ''}
        ${OV_ID_EDIT ? _ovFieldEd('Job', 'projectType', 'ov-id-f')
          : _ovField('Job', esc(P.projectType || '\u2014'), 'ov-id-f')}
        ${/* Not a field on this job. A market is a record of its own —
              zip codes, defaults for new jobs, the people who work in it —
              so typing over it here said that one job could rename it.
              The name is the way in; what opens is the market. */ ''}
        ${_ovField('Market', `<button type="button" class="ov-link"
          onclick="event.stopPropagation();openMarketDrawer()"
          title="Open this market">${esc(P.market || '\u2014')}</button>`, 'ov-id-f')}
        ${/* The organisation's own name and reference for the job, not
              ours — what people quote to each other inside the company,
              and the only thing on this strip anybody types. */ ''}
        ${(() => {
          /* "Kai ID" — the reference this job is known by in Kai, which
             is what somebody quoting it says out loud. The legal name of
             the company on a field label made the strip read as though
             the number belonged to a third party. The pencil that used
             to sit against this label is gone: the strip has one control
             now, in its top right, and this is one of the fields it
             opens. */
          const lbl = 'Kai ID';
          return `<div class="ov-f ov-id-f ov-id-orgf"><span class="ov-k">${esc(lbl)}</span>
            <span class="ov-v">${OV_ID_EDIT
              ? `<input class="ov-in ov-in-org" id="ovOrgIdIn" value="${esc(ORG.id || '')}"
                  aria-label="${esc(lbl)}" inputmode="numeric"
                  oninput="ovSetOrg('id',this.value)">`
              : `<span class="ov-id-code">${esc(ORG.id || '\u2014')}</span>`}</span></div>`;
        })()}
        ${OV_ID_EDIT ? _ovFieldEd('Scope Due', 'scopeDue', 'ov-id-f')
          : _ovField('Scope Due', esc(P.scopeDue || '\u2014'), 'ov-id-f')}
        ${_ovField('Last updated', esc(P.lastUpdated || '\u2014'), 'ov-id-f')}
        ${/* With, not Waiting on: the job is in somebody's hands, and
              naming the hands is the useful half. The role comes with
              the name — "M. Abbott" alone assumes you know who that is. */ ''}
        ${_ovField('With', _ovWhoHtml(P.with || P.waitingOn), 'ov-id-f')}
        ${/* The cost book this job is priced from: picked by market and job
              type, confirmed when the walkthrough came in. */ ''}
        ${_ovField('Cost book', (() => { let b = ''; try{ b = (window.parent.KF && window.parent.KF.book) || ''; }catch(e){}
          return b ? esc(b) + ' <span class="ov-id-ver">v1</span>' : '\u2014'; })(), 'ov-id-f ov-id-wide')}
      </div>
    </div>
  </div>`;
}
function _ovField(k, v, cls){
  return `<div class="ov-f${cls ? ' ' + cls : ''}"><span class="ov-k">${esc(k)}</span>
    <span class="ov-v">${v}</span></div>`;
}
/* Money on the tasks is what makes a record exist — not approval. A draft
   scope with figures on it is already something the job is being judged
   against. */
function _ovHasRecord(){
  try {
    if(typeof TASKS === 'undefined') return false;
    return TASKS.some(t => dollars(t.cost || '$0') > 0);
  } catch(e){ return true; }
}
/* ── Contractor assignments ──────────────────────────────────────────
   Who is doing the work, by trade. Each trade has a default contractor —
   the one who gets every task in that trade unless somebody says
   otherwise — and that default is the only thing Edit changes. A task
   given to somebody else shows as an override under its trade, because
   the thing a reader needs to see is the exception, not a flat list of
   names that hides which of them was a deliberate choice.

   Trades with no contractor of their own fall to the general contractor;
   the band at the top is what that costs. */
const JOB_GC = 'Harbor Line Builders';
const OV_TRADE_KEYS = [
  [/floor/i, 'Flooring'], [/electric/i, 'Electrical'],
  [/plumb|drain/i, 'Plumbing'], [/paint/i, 'Paint'],
  [/stone|surface|tile|masonry/i, 'Stone & tile'],
  [/carpent|wood|trim|cabinet/i, 'Carpentry'],
  [/hvac|heat|air|breeze/i, 'HVAC'], [/roof/i, 'Roofing'],
  [/appliance/i, 'Appliances'], [/landscap|lawn|grass/i, 'Landscaping'],
];
function _ovTradeOfGc(gc){
  if(!gc) return 'General';
  const known = (typeof GC_TRADE !== 'undefined') ? GC_TRADE[gc] : null;
  if(known) return known;
  for(const [re, name] of OV_TRADE_KEYS) if(re.test(gc)) return name;
  return 'General';
}
/* The default for a trade is the known contractor who works it. Seeded on
   first read rather than at load: GC_TRADE is declared further down the
   file, and reaching for it up here threw before anything else ran. */
/* One task in two trades given to somebody other than the trade's default
   contractor. A job being built almost always has a couple of these, and
   the override is the thing this list exists to surface — with none
   seeded it was just the contractor roster. Applied on first read, since
   TASKS is declared further up the file than this runs. */
let _OVR_SEEDED = false;
function _ovSeedOverrides(){
  if(_OVR_SEEDED || typeof TASKS === 'undefined') return;
  _OVR_SEEDED = true;
  if(typeof PROJ_MODE === 'undefined' || PROJ_MODE !== 'work') return;
  const ovr = {'FloorWorks':'Fairview Flooring', 'Stone Bros':'Stonewright Surfaces'};
  Object.keys(ovr).forEach(def => {
    const mine = TASKS.filter(x => x.gc === def);
    /* An override has to leave the trade's own contractor something. Taking
       the only task a trade had left a default with no work and no money
       and an exception hanging off it. */
    if(mine.length < 2) return;
    mine[mine.length - 1].gc = ovr[def];
  });
}
/* Every trade the job could call on, not just the ones that happen to
   have a contractor on this job. A defaults list that only shows the
   five trades already covered cannot be used to set the sixth — and a
   trade with nobody against it is exactly the row a manager is looking
   for. Most of these will read "Not set", which is the point. */
const JOB_TRADES = ['Appliances','Carpentry','Cleaning','Demolition','Drywall',
  'Electrical','Flooring','General','HVAC','Insulation','Landscaping','Masonry',
  'Painting','Plumbing','Roofing','Stone & tile','Windows & doors'];
let TRADE_DEFAULT = null;
function _ovTradeDefaults(){
  if(!TRADE_DEFAULT){
    TRADE_DEFAULT = {};
    /* Every trade gets a key so it lists; only the ones with a known
       contractor get a value. */
    JOB_TRADES.forEach(tr => { TRADE_DEFAULT[tr] = null; });
    if(typeof GC_TRADE !== 'undefined')
      Object.keys(GC_TRADE).forEach(gc => {
        if(!TRADE_DEFAULT[GC_TRADE[gc]]) TRADE_DEFAULT[GC_TRADE[gc]] = gc;
      });
  }
  return TRADE_DEFAULT;
}
/* A task's trade, which is a fact about the WORK and so survives having
   no contractor. Unassigned work still belongs to a trade — that is how
   you know which default is missing. */
const OV_TASK_TRADE = [
  [/cabinet|trim|door|carpent|framing|shelv/i, 'Carpentry'],
  [/floor|lvp|carpet|subfloor/i, 'Flooring'],
  [/counter|backsplash|tile|stone|grout|surface/i, 'Stone & tile'],
  [/paint|prime|caulk/i, 'Painting'],
  [/electric|outlet|fixture|light|fan|panel/i, 'Electrical'],
  [/plumb|sink|toilet|faucet|drain|vanity|shower|tub/i, 'Plumbing'],
  [/hvac|furnace|duct|thermostat|air/i, 'HVAC'],
  [/roof|gutter|shingle|soffit/i, 'Roofing'],
  [/appliance|range|fridge|dishwash|microwav/i, 'Appliances'],
  [/landscap|lawn|yard|grass|mulch/i, 'Landscaping'],
  [/drywall|sheetrock|patch/i, 'Drywall'],
  [/insulat/i, 'Insulation'],
  [/window/i, 'Windows & doors'],
  [/demo|tear ?out|remov/i, 'Demolition'],
  [/clean|powerwash|haul/i, 'Cleaning'],
];
function _ovTaskTrade(t){
  if(!t) return 'General';
  if(t.trade) return t.trade;
  if(t.gc && typeof _ovTradeOfGc === 'function') return _ovTradeOfGc(t.gc);
  const s = String(t.name || '') + ' ' + String(t.opt || '');
  for(const [re, name] of OV_TASK_TRADE) if(re.test(s)) return name;
  return 'General';
}
function _ovLabourOf(t){
  let amt = 0;
  (typeof _pgdTaskLines === 'function' ? _pgdTaskLines(t) : []).forEach(l => {
    if(l.lab && l.amt > 0) amt += l.amt;
  });
  return amt || dollars(t.cost || '$0');
}
function _ovAssign(){
  _ovSeedOverrides();
  const DEF = _ovTradeDefaults();
  const trades = {};
  let gcAmt = 0, gcN = 0, gcTrades = 0;
  const get = (name) => trades[name] || (trades[name] = {
    trade:name, def:DEF[name] || null, amt:0, n:0, ovr:{},
  });
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => {
    const gc = t.gc || '';
    const amt = _ovLabourOf(t);
    if(!gc){ gcAmt += amt; gcN++; return; }
    const tr = get(_ovTradeOfGc(gc));
    if(!tr.def) tr.def = gc;
    if(gc === tr.def){ tr.amt += amt; tr.n++; }
    else {
      const o = tr.ovr[gc] || (tr.ovr[gc] = {gc:gc, amt:0, n:0});
      o.amt += amt; o.n++;
    }
  });
  /* A trade the general contractor is carrying: it exists in the job but
     has nobody of its own. */
  Object.keys(DEF).forEach(name => {
    if(!trades[name]) { get(name); gcTrades++; }
  });
  const list = Object.keys(trades).map(k => trades[k])
    .map(x => Object.assign(x, {ovr: Object.keys(x.ovr).map(k => x.ovr[k])}))
    .sort((a, b) => (b.amt + b.ovr.reduce((s, o) => s + o.amt, 0))
                  - (a.amt + a.ovr.reduce((s, o) => s + o.amt, 0)));
  return {list, gcAmt, gcN, gcTrades};
}
/* An override is an exception, so it is announced on the trade it belongs
   to and opened from there — a list where every trade also showed its
   exceptions read as twice as many trades as the job has. */
const OV_OVR_OPEN = new Set();
function ovToggleOvr(trade){
  const k = String(trade);
  if(OV_OVR_OPEN.has(k)) OV_OVR_OPEN.delete(k); else OV_OVR_OPEN.add(k);
  if(typeof renderWork === 'function') renderWork();
}
let OV_ASSIGN_EDIT = false;
let OV_ASSIGN_OPEN = false;
/* Whether somebody has opened or shut this themselves. Until they have,
   the defaults open on their own while nothing is assigned: at the start
   of a job they are the whole of what this module has to say, and folded
   away they left the reader a heading and nothing under it. Once the
   person touches the control their choice stands, assigned or not. */
let OV_ASSIGN_TOUCHED = false;
function _ovDefOpen(){
  if(OV_ASSIGN_TOUCHED) return OV_ASSIGN_OPEN;
  if(OV_ASSIGN_OPEN) return true;
  try { return !(_ovGcRollup() || []).length; } catch(e){ return false; }
}
function ovToggleAssign(){
  OV_ASSIGN_OPEN = !_ovDefOpen();
  OV_ASSIGN_TOUCHED = true;
  if(!OV_ASSIGN_OPEN) OV_ASSIGN_EDIT = false;
  if(typeof renderWork === 'function') renderWork();
}
function ovEditAssign(){
  OV_ASSIGN_EDIT = !OV_ASSIGN_EDIT;
  if(OV_ASSIGN_EDIT) OV_ASSIGN_OPEN = true;
  if(typeof renderWork === 'function') renderWork();
}
function ovSetTradeDefault(trade, gc){
  _ovTradeDefaults()[trade] = gc;
  if(typeof renderWork === 'function') renderWork();
}
/* ── Contractors, as people rather than as trades ─────────────────────
   The assignments list answers "who holds this trade". It could not
   answer the two questions a job manager actually asks about a
   contractor: how much of the job is theirs, and are they finished. Both
   are per-contractor rollups, and a trade is the wrong axis for either —
   a contractor can hold two trades and a trade can be split across two
   contractors, so "Carpentry: 60%" tells you about neither. */
function _ovGcRollup(){
  /* The demo's override assignments were seeded by _ovAssign, which this
     module replaced — so removing the old section took the overrides
     with it and the table lost the two contractors it most needed to
     show. The seed belongs with the rollup that reads it. */
  if(typeof _ovSeedOverrides === 'function') _ovSeedOverrides();
  const by = {};
  const DONE = {complete:1, approved:1};
  const DEF = (typeof _ovTradeDefaults === 'function') ? _ovTradeDefaults() : {};
  (typeof TASKS !== 'undefined' ? TASKS : []).forEach(t => {
    if(typeof __CO_REMOVED !== 'undefined' && __CO_REMOVED.has(t.id)) return;
    const gc = t.gc || 'Unassigned';
    const r = by[gc] || (by[gc] = {gc, amt:0, n:0, done:0, trades:{}, ovr:false});
    /* The whole task, not its labour. A contractor assigned a task owns
       delivering it, materials included — and the purchasing ID below
       only makes sense against a figure that has materials in it. */
    r.amt += dollars(t.cost || '$0');
    r.n++;
    if(DONE[t.status]) r.done++;
    /* Unassigned work still has a trade — it is the trade that has no
       default set, which is precisely what the row is reporting. */
    const tr = (typeof _ovTaskTrade === 'function') ? _ovTaskTrade(t) : '';
    if(tr) r.trades[tr] = 1;
    /* An override is a contractor holding work in a trade somebody else
       is the default for. Unassigned can never be one: nobody was
       chosen, so nobody was overridden — the trade simply has no
       default yet, and that is a gap rather than a decision. */
    if(tr && gc !== 'Unassigned' && DEF[tr] && DEF[tr] !== gc) r.ovr = true;
  });
  return Object.keys(by).map(k => Object.assign(by[k], {trades:Object.keys(by[k].trades)}))
    .filter(x => x.n > 0)
    .sort((a, b) => b.amt - a.amt);
}
/* A neutral ramp, not a palette. Contractors are not categories with
   meanings of their own, so hues would be six arbitrary claims; stepping
   ink down to bone keeps the bar readable and leaves colour free to mean
   what it means everywhere else here. Unassigned is the hatch, because
   it is the one segment that is a gap rather than a party. */
/* Interleaved rather than stepped down: a monotonic ramp puts its two
   closest values side by side in the bar, which is exactly where they
   need to differ most. Dark, light, dark, light — so every neighbour is
   a jump. */
const _OV_GC_RAMP = ['#1A1A1A','#9C927F','#413B34','#C4BBA8','#5C5750','#B0A694','#7D7469'];
function _ovGcInk(i){ return _OV_GC_RAMP[i % _OV_GC_RAMP.length]; }
/* Value alone was not enough separation — three midtones a few percent
   apart read as one grey smear across the bar. A texture rides on top of
   each colour, so neighbours differ in pattern as well as weight and the
   swatch in the list is matchable at 11px. */
function _ovGcTx(i){ return 'tx-' + (i % 4); }
/* The contractor's own reference for purchasing — their vendor account,
   their cost code, whatever the office files POs under. Kai does not
   generate it; it is typed in and carried onto the orders. */
let GC_PO_ID = {};
function ovSetGcId(gc, v){
  const s = String(v || '').trim();
  if(s) GC_PO_ID[gc] = s; else delete GC_PO_ID[gc];
}
function _ovGcModuleHtml(){
  const list = _ovGcRollup();
  /* Nothing assigned yet is not nothing to say: the trade defaults are
     what decide who picks up each task as the scope is built, and they
     are set before any of it exists. So the module stands either way —
     the report above gives way to a line saying there is nothing in it
     yet, and the defaults carry the module until there is. */
  if(!list.length) return `<header class="art-sec-hdr ov-hd"><div class="art-sec-hdr-l">
      <h2 class="art-sec-title">Contractors</h2>
      <p class="art-sec-desc">Who is assigned to what, and how much of it is done.</p>
    </div></header>
    <div class="ov-card ov-gc-card">
      <div class="ov-sec">
        <div class="ov-sec-hd">
          <div class="ov-sec-lbl">Assigned contractors</div>
        </div>
        <p class="ov-gc-empty">Nothing is assigned yet.</p>
      </div>
      ${_ovDefaultsHtml()}
    </div>`;
  const allDone = list.length && list.every(x => x.n && x.done === x.n);
  const row = (x, i) => {
    const un = x.gc === 'Unassigned';
    const done = x.n && x.done === x.n;
    const id = GC_PO_ID[x.gc] || '';
    return `<div class="ov-gc-row" data-gc="${esc(x.gc)}"
      onmouseenter="ovGcHi('${esc(x.gc).replace(/'/g, "\\'")}')" onmouseleave="ovGcHi('')">
      ${/* The swatch was the key to the bar above; with the bar gone it
            keyed nothing. Unassigned used to be told apart by its hatch,
            so without it the word has to carry that itself — it is a gap
            in the plan, not a company. */ ''}
      <span class="ov-gc-nm${un ? ' is-un' : ''}">${esc(x.gc)}</span>
      <span class="ov-gc-id">${OV_ASSIGN_EDIT
        ? `<input class="ov-gc-in" type="text" value="${esc(id)}" maxlength="24"
            placeholder="Add ID" aria-label="Purchasing ID for ${esc(x.gc)}"
            onchange="ovSetGcId('${esc(x.gc).replace(/'/g, "\\'")}',this.value);renderOverview()">`
        : (id ? `<span class="ov-gc-idv">${esc(id)}</span>`
              : `<span class="ov-gc-idv is-none">Not set</span>`)}</span>
      <span class="ov-gc-tr">${x.trades.length ? esc(x.trades.join(' · ')) : '—'}${
        x.ovr ? `<span class="ov-gc-ovr" title="Holding work in a trade another contractor is the default for">Override</span>` : ''}</span>
      <span class="ov-gc-done${done ? ' is-done' : ''}">${x.done} / ${x.n}<i> complete</i></span>
      <span class="ov-gc-amt">${esc(_recMoney(x.amt))}</span>
    </div>`;
  };
  return `<header class="art-sec-hdr ov-hd"><div class="art-sec-hdr-l">
      <h2 class="art-sec-title">Contractors</h2>
      <p class="art-sec-desc">Who is assigned to what, and how much of it is done.</p>
    </div></header>
    <div class="ov-card ov-gc-card">
      <div class="ov-sec">
        <div class="ov-sec-hd">
          <div class="ov-sec-lbl">Assigned contractors<span class="ov-gc-sum${
            allDone ? ' is-done' : ''}">${
              list.reduce((s, x) => s + x.done, 0)} / ${
              list.reduce((s, x) => s + x.n, 0)} tasks complete</span></div>
          <div class="ov-sec-ctl">
            ${_ovEditBtn(OV_ASSIGN_EDIT, 'ovEditAssign()', 'the assignments')}
          </div>
        </div>
        ${/* No bar. Six segments of stepped bone, none of which is a
              quantity anybody reads off it, over a table that states
              every one of those figures exactly. */ ''}
        <div class="ov-gc-rows">
          <div class="ov-gc-row is-head">
            <span class="ov-gc-nm">Contractor</span>
            <span class="ov-gc-id">Purchasing ID</span>
            <span class="ov-gc-tr">Trade</span>
            <span class="ov-gc-done">Tasks</span>
            <span class="ov-gc-amt">Assigned</span>
          </div>
          ${list.map(row).join('')}
        </div>
      </div>
      ${_ovDefaultsHtml()}
    </div>`;
}
/* ── Trade defaults ───────────────────────────────────────────────────
   One job: who picks up a trade's work unless a task says otherwise.
   The old section tried to be this AND the assignment report AND the
   override list, which is why it needed five columns and a fold. The
   report is the table above now, so this is a list of trades and the
   contractor each one falls to — nothing else. */
function _ovDefaultsHtml(){
  const DEF = (typeof _ovTradeDefaults === 'function') ? _ovTradeDefaults() : {};
  const trades = Object.keys(DEF).sort();
  if(!trades.length) return '';
  const opts = sel => (typeof CONTRACTORS !== 'undefined' ? CONTRACTORS : [])
    .map(c => `<option value="${esc(c)}"${c === sel ? ' selected' : ''}>${esc(c)}</option>`).join('');
  /* Folded by default: these are settled at scoping and rarely touched,
     and the table above already reports what every contractor is
     carrying. Edit opens it on the way in — there is nothing to edit
     while it is shut. No task counts here; they are the column above,
     and repeating them made this read as a second report. */
  const _open = _ovDefOpen();
  return `<div class="ov-sec ov-def${_open ? '' : ' is-shut'}">
    <div class="ov-sec-hd">
      ${/* The note says what this section is, so it belongs beside the
            name of it. Out on the right it sat with the control and read
            as a caption on the Show link. */ ''}
      <div class="ov-sec-hd-l">
        <div class="ov-sec-lbl">Trade defaults</div>
        <span class="ov-def-note">Auto-assigned during scoping unless a task overrides it</span>
      </div>
      <div class="ov-sec-ctl">
        <button class="ov-link" onclick="event.stopPropagation();ovToggleAssign()"
          aria-expanded="${_open}">${_open ? 'Hide' : 'Show'}</button>
      </div>
    </div>
    ${!_open ? '' : `<div class="ov-def-rows">
      ${/* Label over value, tight — the same shape every other field on
            this page uses. Side by side in two columns the name floated
            a long way from the trade it belonged to, and the trade was
            set in the body face as though it were data rather than the
            label it is. */ ''}
      ${trades.map(tr => `<div class="ov-def-row${DEF[tr] ? '' : ' is-unset'}">
        <span class="ov-def-tr">${esc(tr)}</span>
        <span class="ov-def-gc">${OV_ASSIGN_EDIT
          ? `<select class="ov-as-sel${DEF[tr] ? '' : ' is-unset'}" onchange="ovSetTradeDefault('${esc(tr).replace(/'/g, "\\'")}',this.value)"
              aria-label="Default contractor for ${esc(tr)}"><option value=""${
                DEF[tr] ? '' : ' selected'}>Not set</option>${opts(DEF[tr])}</select>`
          : `<span class="ov-def-gcn">${DEF[tr] ? esc(DEF[tr]) : 'Not set'}</span>`}</span>
      </div>`).join('')}
    </div>`}
  </div>`;
}
/* Hover ties the bar to the list without a re-render — the row and its
   segment light together, which is the only way to read a stacked bar
   with seven slices in it. */
function ovGcHi(gc){
  document.querySelectorAll('.ov-gc-seg,.ov-gc-row,.reg-tr-leg').forEach(el => {
    el.classList.toggle('is-hi', !!gc && el.getAttribute('data-gc') === gc);
  });
}
function _ovAssignHtml(){
  const {list, gcAmt, gcN, gcTrades} = _ovAssign();
  const opts = (sel) => (typeof CONTRACTORS !== 'undefined' ? CONTRACTORS : [])
    .map(c => `<option value="${esc(c)}"${c === sel ? ' selected' : ''}>${esc(c)}</option>`).join('');
  /* Two lines to a row: what the trade is and what it costs, then who
     holds it and over how many tasks. The label belongs over the name it
     qualifies, not out in a column of its own. */
  const row = (x) => `<div class="ov-as-row">
      <span class="ov-as-tr">${esc(x.trade)}</span>
      <span class="ov-as-k">${x.def ? 'Trade default' : 'From general'}</span>
      <span class="ov-as-gc${x.def ? '' : ' is-gc'}">${
        OV_ASSIGN_EDIT && x.def
          ? `<select class="ov-as-sel" onchange="ovSetTradeDefault('${esc(x.trade)}',this.value)"
              aria-label="Default contractor for ${esc(x.trade)}">${opts(x.def)}</select>`
          : `<span class="ov-as-gcn">${esc(x.def || JOB_GC)}</span>`}${
        x.ovr.length ? `<button type="button" class="ov-as-ovr${
            OV_OVR_OPEN.has(x.trade) ? ' is-open' : ''}"
            onclick="ovToggleOvr('${esc(x.trade)}')"
            aria-expanded="${OV_OVR_OPEN.has(x.trade)}"
          >${x.ovr.length} override${x.ovr.length === 1 ? '' : 's'}<svg viewBox="0 0 12 12"
            aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>` : ''}</span>
      <span class="ov-as-amt">${x.n ? esc(_recMoney(x.amt)) : '—'}</span>
      <span class="ov-as-n">${x.n}<i> task${x.n === 1 ? '' : 's'}</i></span>
    </div>`
    + (OV_OVR_OPEN.has(x.trade) ? x.ovr : []).map(o => `<div class="ov-as-row is-ovr">
      <span class="ov-as-tr">${esc(x.trade)}</span>
      <span class="ov-as-k is-ovr">Task override</span>
      <span class="ov-as-gc">${esc(o.gc)}</span>
      <span class="ov-as-amt">${esc(_recMoney(o.amt))}</span>
      <span class="ov-as-n">${o.n}<i> task${o.n === 1 ? '' : 's'}</i></span>
    </div>`).join('');
  void gcTrades;
  /* Label and control on their own line, the list the full width of the
     card beneath them: at a field grid's indent these rows had a third of
     the width to fit five things into. */
  /* Folded away by default, the same way access info is. Six trades of
     settled assignments is reference, not news — it belongs one click
     down, under the dates and the property. Edit opens it on the way in,
     because there is nothing to edit while it is shut. */
  /* Now the second half of the contractors module rather than a section
     of Job details: the list above says who the contractors are, this
     says which trade each one holds by default and where a task breaks
     that default. Edit is the module's, so this header keeps only the
     fold. */
  return `<div class="ov-sec ov-as${OV_ASSIGN_OPEN ? '' : ' is-shut'}">
    <div class="ov-sec-hd">
      <div class="ov-sec-lbl">By trade</div>
      <div class="ov-sec-ctl">
        <button class="ov-link" onclick="event.stopPropagation();ovToggleAssign()"
          aria-expanded="${OV_ASSIGN_OPEN}">${OV_ASSIGN_OPEN ? 'Hide' : 'Show'}</button>
      </div>
    </div>
    ${!OV_ASSIGN_OPEN ? '' : `<div class="ov-as-rows">
      <div class="ov-as-row">
        <span class="ov-as-tr">General contractor</span>
        <span class="ov-as-k">Trade default</span>
        <span class="ov-as-gc"><span class="ov-as-gcn">${esc(JOB_GC)}</span></span>
        <span class="ov-as-amt">${gcN ? esc(_recMoney(gcAmt)) : '—'}</span>
        <span class="ov-as-n">${gcN}<i> task${gcN === 1 ? '' : 's'}</i></span>
      </div>
      ${list.map(row).join('')}
    </div>`}
  </div>`;
}
/* ── Project activity ────────────────────────────────────────────────
   What has happened to this job, at the level of a working session rather
   than a keystroke: who had it, over what days, what they changed, which
   document it landed in, and what it did to the total. The row is the
   summary; opening it shows the lines behind the figure. */
const OV_ACT = [
  {id:'e1', from:'Apr 29', to:'Apr 30', yr:'2026', who:'T. Oyelaran', mark:'done',
   what:'Edited 5 tasks, 3 groups · approved', art:'Change Order 2', artSt:'Approved',
   note:'Walked the kitchen with Apex before signing. Cabinet labour went up on the plumb-wall fix; appliances moved to the GE suite the resident picked.',
   diff:3640, total:26434,
   groups:[
     {room:'Kitchen', rows:[
       {code:'KIT-79B1', name:'Cabinets',    txt:'Labor $3,000.00 → $3,180.00 · Amount $4,580.00 → $4,820.00'},
       {code:'KIT-F362', name:'Countertops', txt:'Contractor Apex Carpentry → Stone Bros'},
       {code:'KIT-E6C4', name:'Appliances',  txt:'Amount $3,410.00 → $3,950.00'},
     ]},
     {room:'Living Room', rows:[
       {code:'LIV-53D7', name:'Ceiling fan', txt:'Removed task'},
     ]},
     {room:'Primary Bath', rows:[
       {code:'MBA-77E1', name:'Shower surround', txt:'Added task · $2,860.00'},
     ]},
   ]},
  {id:'e2', from:'Apr 28', to:'Apr 29', yr:'2026', who:'S. Patel', mark:'open',
   what:'Edited 1 task', art:'Change Order 2', artSt:'Approved',
   note:'Backsplash tile came in under the allowance once the edge trim was priced from stock.',
   diff:-180, total:22794,
   groups:[{room:'Kitchen', rows:[
     {code:'KIT-6D13', name:'Backsplash', txt:'Amount $1,020.00 → $840.00'},
   ]}]},
  {id:'e3', from:'Apr 27', to:'Apr 28', yr:'2026', who:'M. Abbott', mark:'ink',
   what:'Created draft and edited 1 task', art:'Change Order 2', artSt:'Approved',
   hand:'S. Patel',
   note:'Opened the change order after the resident asked for the pull-out inserts.',
   diff:460, total:22974,
   groups:[{room:'Kitchen', rows:[
     {code:'KIT-79B1', name:'Cabinets', txt:'Added option · Install pull-out drawer inserts · $460.00'},
   ]}]},
  {id:'e4', from:'Apr 22', to:'Apr 22', yr:'2026', who:'T. Oyelaran', mark:'done',
   what:'Approved Change Order 1', art:'Change Order 1', artSt:'Approved',
   note:'Signed off with the owner on the call.', diff:240, total:25130, groups:[]},
  {id:'e5', from:'Apr 19', to:'Apr 21', yr:'2026', who:'J. Cho', mark:'ink',
   what:'Edited 3 tasks', art:'Change Order 1', artSt:'Approved',
   note:'Measured the living room again after the subfloor came up; flooring quantity was short.',
   diff:240, total:25130, groups:[{room:'Living Room', rows:[
     {code:'LIV-6075', name:'Flooring', txt:'Qty 296 SF → 320 SF · Amount $2,520.00 → $2,760.00'},
   ]}]},
  {id:'e6', from:'Apr 12', to:'Apr 12', yr:'2026', who:'T. Oyelaran', mark:'done',
   what:'Approved the original scope', art:'Original scope', artSt:'Approved',
   note:'Scope locked and sent to the trades.', diff:null, total:24890, groups:[]},
];
let OV_ACT_OPEN = null;
let OV_ACT_ALL = false;
function ovActToggle(id){
  OV_ACT_OPEN = (OV_ACT_OPEN === id) ? null : id;
  if(typeof renderWork === 'function') renderWork();
}
function ovActAll(){
  OV_ACT_ALL = !OV_ACT_ALL;
  if(typeof renderWork === 'function') renderWork();
}
/* A span inside one month names the month once: "Apr 29 – 30", not
   "Apr 29 – Apr 30". A single day drops the range altogether. */
function _oaDate(e){
  if(!e.to || e.to === e.from) return e.from;
  const a = String(e.from).split(' '), b = String(e.to).split(' ');
  return a[0] + ' ' + a[1] + ' \u2013 ' + ((a[0] === b[0]) ? b[1] : e.to);
}
function _ovActHtml(){
  /* Nothing has happened to a scope nobody has worked on yet. */
  const live = (typeof PROJ_MODE !== 'undefined')
    && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout' || PROJ_MODE === 'closeout-approved');
  const hdr = `<header class="art-sec-hdr ov-hd"><div class="art-sec-hdr-l">
    <h2 class="art-sec-title">Activity</h2>
    <p class="art-sec-desc">Who worked on the job, what they did, and how that affected the scope.</p>
  </div></header>`;
  if(!live) return hdr + `<div class="ov-card"><div class="ov-empty">No activity yet</div></div>`;
  const shown = OV_ACT_ALL ? OV_ACT : OV_ACT.slice(0, 3);
  const rest = OV_ACT.length - 3;
  const rows = shown.map(e => {
    const open = OV_ACT_OPEN === e.id;
    const canOpen = e.groups && e.groups.length;
    return `<div class="oa-row${open ? ' is-open' : ''}">
      <span class="oa-c-date"><b>${esc(_oaDate(e))}</b><i>${esc(e.yr)}</i></span>
      <span class="oa-c-mark"><span class="oa-dot is-${esc(e.mark)}"></span></span>
      <span class="oa-c-who">${esc(e.who)}</span>
      <span class="oa-c-what">
        <span class="oa-what">${esc(e.what)}${canOpen
          ? `<button type="button" class="oa-car${open ? ' is-open' : ''}"
              onclick="ovActToggle('${esc(e.id)}')" aria-expanded="${open}"
              aria-label="${open ? 'Hide the lines behind this' : 'Show the lines behind this'}"
              ><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>`
          : ''}</span>
        ${e.hand ? `<span class="oa-hand">Handed off to <b>${esc(e.hand)}</b></span>` : ''}
      </span>
      <span class="oa-c-art"><b>${esc(e.art)}</b><i>${esc(e.artSt)}</i></span>
      <span class="oa-c-note">${esc(e.note)}</span>
      <span class="oa-c-diff${e.diff == null ? '' : (e.diff < 0 ? ' is-down' : ' is-up')}">${
        e.diff == null ? '—'
          : (e.diff < 0 ? '−' : '+') + _recMoney(Math.abs(e.diff))}</span>
      <span class="oa-c-tot"><i>&rarr;</i> ${esc(_recMoney(e.total))}</span>
    </div>${open ? `<div class="oa-detail">${e.groups.map(g => `
      <div class="oa-grp">${esc(g.room)}</div>
      ${g.rows.map(r => `<div class="oa-line">
        <span class="oa-line-id">${esc(r.code)}</span>
        <span class="oa-line-nm">${esc(r.name)}</span>
        <span class="oa-line-tx">${esc(r.txt)}</span>
      </div>`).join('')}`).join('')}</div>` : ''}`;
  }).join('');
  /* A section of the page, not a card inside one: with its own white box
     the table sat in a second frame drawn just inside the first. */
  return hdr + `<div class="oa-wrap">
    <div class="oa-table">
      <div class="oa-row oa-head">
        <span class="oa-c-date"></span><span class="oa-c-mark"></span>
        <span class="oa-c-who">Who</span><span class="oa-c-what">What</span>
        <span class="oa-c-art">Document</span><span class="oa-c-note">Note</span>
        <span class="oa-c-diff">Difference</span><span class="oa-c-tot">Total</span>
      </div>
      ${rows}
      ${rest > 0 ? `<button type="button" class="oa-more" onclick="ovActAll()">${OV_ACT_ALL
        ? 'Show less' : `View all history (${rest} earlier entries)`}</button>` : ''}
    </div>
  </div>`;
}
/* Access details are the one thing on this page somebody reads standing
   on the doorstep, so the codes are set large and the instruction runs as
   a sentence rather than a field. Kept behind Show because it is also the
   one thing on the page nobody else should see over a shoulder. */
function _ovAccessHtml(P){
  /* The seeded access field is a one-line fragment written for a narrow
     cell; this block has room for the instruction somebody actually needs
     at the door. */
  const terse = (P && P.access) || '';
  const note = terse.length > 40 ? terse
    : 'Lockbox is on the side gate, not the front door. Resident works nights — no entry before 10am.';
  /* Codes change — a lockbox is reset between trades more often than a
     property gains a bedroom — so they edit here with everything else on
     the card rather than being the one thing you have to go elsewhere
     to fix. */
  if(typeof OV_DETAILS_EDIT !== 'undefined' && OV_DETAILS_EDIT){
    if(P && P.gateCode == null) P.gateCode = '4321';
    if(P && P.doorCode == null) P.doorCode = '1234';
    if(P && !P.arrival) P.arrival = note;
    return `<div class="ov-access">
      ${_ovFieldEd('Gate code', 'gateCode')}
      ${_ovFieldEd('Door code', 'doorCode')}
      <div class="ov-f ov-ac-f is-wide"><span class="ov-k">On arrival</span>
        <textarea class="ov-in ov-in-area" rows="2" aria-label="On arrival"
          oninput="ovSetProp('arrival',this.value)">${esc(P.arrival)}</textarea></div>
    </div>`;
  }
  return `<div class="ov-access">
    <div class="ov-ac-f">
      <span class="ov-ac-k">Gate code</span>
      <span class="ov-ac-v">${esc((P && P.gateCode) || '4321')}</span>
    </div>
    <div class="ov-ac-f">
      <span class="ov-ac-k">Door code</span>
      <span class="ov-ac-v">${esc((P && P.doorCode) || '1234')}</span>
    </div>
    <div class="ov-ac-f is-wide">
      <span class="ov-ac-k">On arrival</span>
      <span class="ov-ac-txt">${esc((P && P.arrival) || note)}</span>
    </div>
  </div>`;
}
function renderOverview(){
  const body = document.getElementById('workBody');
  if(!body) return;
  const P = (typeof PROPERTY !== 'undefined') ? PROPERTY : {};
  const notes = (typeof NOTES !== 'undefined' && NOTES) ? NOTES.length
    : TASKS.reduce((n, t) => n + (t.notes || 0), 0);
  const photos = (typeof PHOTOS !== 'undefined' && PHOTOS) ? PHOTOS.length : 0;
  const link = (txt, title) => `<button class="ov-link" title="${esc(title || txt)}"
    onclick="event.stopPropagation()">${esc(txt)}</button>`;
  const edit = `<button class="ov-edit" onclick="event.stopPropagation()"
    title="Edit this section" aria-label="Edit this section">${_icoPencil()}</button>`;

  /* The record is not there on day one, and no empty state stands in for
     it: a $0.00 card with "no documents yet" at the top of the page on day
     one teaches people the top of the page is ignorable, and they stop
     looking there on day ninety. It appears the moment the tasks carry
     money, and grows down the page from there. */
  /* The strip leads the page with no heading over it. It names the job,
     so a title above it would be a label on a label — and the first
     thing anyone opening this tab needs is confirmation they are on the
     right property, before any money. */
  body.innerHTML = `<div class="ov">
    ${_ovOutdatedHtml()}
    ${_ovIdentityHtml(P)}
    ${_ovHasRecord() ? _renderRegisterSection({slim:true}) : ''}

    <header class="art-sec-hdr ov-hd"><div class="art-sec-hdr-l">
      <h2 class="art-sec-title">Job details</h2>
      <p class="art-sec-desc">The property, the team, and the dates this job runs to.</p>
    </div>
    ${/* The control used to sit out here beside the title, on the tan,
          which left it floating alone outside the thing it edits while
          every other section on this page keeps its pencil inside the
          card. It moved in — top right, opposite the first label. */ ''}
    </header>
    <div class="ov-card">
      <div class="ov-sec">
        <div class="ov-sec-hd">
          <div class="ov-sec-lbl">Team</div>
          <div class="ov-sec-ctl">
            ${_ovEditBtn(OV_DETAILS_EDIT, 'ovEditDetails()', 'the job details')}
          </div>
        </div>
        ${/* People first, then the dates. Who is on a job is the thing
             anyone opening this section is checking, and the dates read
             better as a consequence of the team than as a preamble to
             it. Budget is gone: the register card at the top of the page
             carries it beside the totals it is being measured against,
             which is the only place it means anything. */ ''}
        ${_ovTeamHtml(P, true)}
        <div class="ov-grid ov-grid-rule">
          ${/* The three dates first — they are the same kind of fact and
                they answer the same question — then what the job is and
                what it was built from. Narrow, that lands the dates on
                one row and the other two on the next. */ ''}
          ${/* Scope due is on the strip at the top of the page, beside the
                status it qualifies. Project type went with it — the strip
                names the kind of job in the same breath as its state. */ ''}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Job end', 'jobEnd')
            : _ovField('Job end', esc(P.jobEnd || '—'))}
          ${/* Last updated is the record's own note of itself, so it is
                read-only in both modes — a field you can type into is a
                field somebody can be wrong about. */ ''}
          ${_ovField('Last updated', esc(P.lastUpdated || '—'), 'ov-f-2up')}
          ${_ovField('Template', link(P.template || '', 'Open this template'))}
          ${/* A template is a living thing somebody else maintains, so the
                useful fact beside its name is when it last moved — a job
                built from a template that changed last week is a job
                worth re-reading. */ ''}
          ${_ovField('Template updated', esc(P.templateUpdated || '—'))}
        </div>
      </div>

      <div class="ov-sec">
        ${/* Beds, baths and square feet repeat from the strip on purpose:
             the strip is for recognising the place, this is the record of
             it, and a property section missing its three defining numbers
             reads as incomplete however recently they were shown above. */ ''}
        <div class="ov-grid">
          ${/* Property ID moved off the strip with the rest of the codes;
                it belongs with the property's own facts rather than
                beside the job's. */ ''}
          ${/* One identifier per place. The organisation's own name and
                reference live on the strip at the top of the page, where
                they are edited; this is the job's number in the system,
                and carrying either of them twice asked the reader which
                copy to believe. */ ''}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Project ID', 'propertyId')
            : _ovField('Project ID', esc(P.propertyId || '—'))}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Beds', 'beds') : _ovField('Beds', esc(P.beds || ''))}
          ${/* Full and half are two different things to a scope — a half
                bath has no tub, no shower and a fraction of the fixtures —
                and "2.5" made the reader do the division. */ ''}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Full baths', 'bathsFull')
            : _ovField('Full baths', esc(P.bathsFull != null ? P.bathsFull : '—'))}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Half baths', 'bathsHalf')
            : _ovField('Half baths', esc(P.bathsHalf != null ? P.bathsHalf : '—'))}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Square feet', 'sqft') : _ovField('Square feet', esc(P.sqft || ''))}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Year built', 'yearBuilt') : _ovField('Year built', esc(P.yearBuilt || ''))}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Acreage', 'acreage') : _ovField('Acreage', esc(P.acreage || ''))}
          ${OV_DETAILS_EDIT ? _ovFieldEd('Garage', 'garage') : _ovField('Garage', esc(P.garage || ''))}
          ${_ovField('Market', `<button type="button" class="ov-link"
            onclick="event.stopPropagation();openMarketDrawer()"
            title="Open this market">${esc(P.market || '\u2014')}</button>`)}
          ${_ovField('Access info', OV_DETAILS_EDIT ? 'Below' : `<button class="ov-link"
            onclick="event.stopPropagation();ovToggleAccess()">${OV_ACCESS ? 'Hide' : 'Show'}</button>`)}
        </div>
        ${/* Open while editing: a code you cannot see is a code you
              cannot correct. */ ''}
        ${(OV_ACCESS || OV_DETAILS_EDIT) ? _ovAccessHtml(P) : ''}
      </div>
    </div>

    ${_ovGcModuleHtml()}

    ${_ovActHtml()}
  </div>`;
}

function renderShop(){
  const body=document.getElementById('workBody');
  const sel=selId?TASKS.find(t=>t.id===selId):null;
  const need=tasksNeedingProduct();
  // No task, no group — auto-select the first group so the tab lands on
  // the group view by default rather than an empty "pick a task" state.
  // Because renderAll runs renderSidebar BEFORE renderWork, we need to
  // re-render the sidebar here so the newly-selected group picks up
  // its ink accent bar (otherwise it looks unselected on first paint).
  // Scope level wins over the auto-select below: the user asked for the
  // whole scope, so don't quietly drop them into the first group.
  if(!sel && scopeView){
    body.innerHTML = _renderScopePageHtml({taskOnClick: 'selectTask'});
    return;
  }
  /* Nothing selected means the scope, not the first group. Dropping into
     Kitchen on open made an arbitrary room look like the subject of the
     project — and it skipped the one view that shows the whole thing, which
     is where someone opening a scope actually starts. */
  if(!sel && !selGroupKey){
    scopeView = true;
    if(typeof renderSidebar === 'function') renderSidebar();
    body.innerHTML = _renderScopePageHtml({taskOnClick: 'selectTask'});
    return;
  }
  // Group is selected but no task is — show the shared group page. Task
  // rows route through selectTask so the click lands in this same
  // Editor tab's task-detail card, not the Activity tab.
  if(!sel && selGroupKey){
    body.innerHTML = _renderGroupPageHtml({includeActivity: false, taskOnClick: 'selectTask'});
    return;
  }
  if(!sel){
    // SHOP-EDIT VARIANT empty state — the tab is the primary editing surface
    // now, so the empty copy tells the user how to get INTO it (pick a task
    // from the sidebar) rather than talking about "shopping for products".
    // The old "Select manually / Let Kai prefill" affordances are kept but
    // tucked under a hairline so the primary message stays clean when there's
    // work to do, and disappear entirely when the scope is fully speced.
    const totalCount = TASKS.length;
    const needCount = need.length;
    const needsWorkHtml = needCount ? `
      <div class="shop-empty-aux">
        <div class="shop-empty-aux-lbl">${needCount} of ${totalCount} ${needCount===1?'task still needs':'tasks still need'} a product</div>
        <div class="shop-empty-aux-actions">
          <button class="shop-nav-btn" onclick="shopNav(1)">Jump to first unspec'd task <svg viewBox="0 0 12 12" fill="none"><path d="M4.5 3l3 3-3 3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <button class="shop-cart-btn" onclick="kaiPrefillAll()" style="border-color:var(--ink)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2 5 5 .5-3.8 3.4 1.2 5.1-4.4-2.6-4.4 2.6 1.2-5.1L5 8.5l5-.5z"/></svg> Let Kai prefill all</button>
        </div>
      </div>` : `
      <div class="shop-empty-aux shop-empty-aux-done">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4 10-11"/></svg>
        Every task has a product selected.
      </div>`;
    body.innerHTML=`
      <div class="shop-empty">
        <span class="shop-empty-icon">
          <svg viewBox="0 0 24 24"><path d="M4 5.5h13l-1 4H5z"/><path d="M4 12h13v6H4z"/><path d="M8 8v4"/></svg>
        </span>
        <span class="shop-empty-title">Pick a task to edit</span>
        <span class="shop-empty-desc">Click any task in the sidebar to see its details here — edit the contractor, cost, quantity, or pick a product from the suggested list.</span>
        ${needsWorkHtml}
      </div>`;
    return;
  }
  // Task-position caption for the shop-nav. Leads with the task name so
  // the primary identifier is what you scan first, then room context,
  // then the "N of M" position (tertiary — you know where you are, but
  // you might want to know how far through the group you've gotten).
  const grpArr = TASKS.filter(t => (groupBy === 'contractor')
    ? (t.gc || 'unassigned') === (sel.gc || 'unassigned')
    : t.room === sel.room);
  const grpIdx = grpArr.findIndex(t => t.id === sel.id);
  const grpLbl = (groupBy === 'contractor') ? (sel.gc || 'Unassigned') : sel.room;
  const progress = `<span class="shop-nav-progress"><b>${esc(sel.name)}</b><span class="shop-nav-sep">·</span>${esc(grpLbl)}<span class="shop-nav-sep">·</span>Task <b>${grpIdx + 1}</b> of <b>${grpArr.length}</b></span>`;

  body.innerHTML=`
    <!-- Four peer modules: header, photos, notes, options. They used to
         be one card with photos and description nested inside it. -->
    <div class="shop">
      ${_shopTaskHeaderHtml(sel)}
      ${_shopPhotoSectionHtml(sel)}
      ${_shopEditNotesHtml(sel)}
      ${refModuleHtml('task', sel.room, (typeof videosForGroup === 'function' ? videosForGroup(sel.room) : []))}
      ${_shopEditCardHtml(sel)}
      ${_shopTaskActivityHtml(sel)}
    </div>`;
}

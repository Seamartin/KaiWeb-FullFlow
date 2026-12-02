/* ════════════ DATA ════════════ */
const ATT = {
  unassigned:{label:'Unassigned contractor', cls:'c-unassigned'},
  missing:   {label:'Missing product',        cls:'c-missing'},
  oos:       {label:'Out of stock',           cls:'c-oos'},
  deferred:  {label:'Deferred',               cls:'c-deferred'},
  tenant:    {label:'Resident',               cls:'c-tenant', menu:'Resident Responsible'},
  fin:       {label:'Financial modifier',     cls:'c-fin'},
};
/* resolvable system-detected problems */
const FLAGS = {
  unassigned:{label:'Unassigned contractor', cls:'c-unassigned'},
  no_gc:     {label:'Unassigned contractor', cls:'c-unassigned'},
  oos:       {label:'Out of stock',          cls:'c-oos'},
  edit_req:  {label:'Edit requests',         cls:'c-editreq'},
  co_open:   {label:'Change orders',         cls:'c-coopen'},
  /* What a Kai run wrote or altered and nobody has looked at yet. It reads
     as a flag rather than a note because it is the same question a change
     order asks — something moved, go and agree with it — and once the scope
     is approved this is literally the change-order path under another name.
     One mark, one filter, both eras. */
};
/* user-created modifier tags (up to 5 per project). kind: financial | display */
let PROJECT_MODS = [
  {id:'tenant',   label:'Resident Responsible', kind:'financial', menu:'Resident Responsible'},
  {id:'deferred', label:'Deferred',           kind:'financial'},
];
const STATUS = {
  not_started: {label:'Not started',    cls:'s-notstarted'},
  in_progress: {label:'In progress',    cls:'s-inprogress'},
  pending:     {label:'Pending review', cls:'s-pending'},
  in_review:   {label:'In review',      cls:'s-inreview'},
  complete:    {label:'Complete',       cls:'s-complete'},
  needs_rework:{label:'Rework',         cls:'s-rework'},
  missing:     {label:'Missing details',cls:'s-missing'},
  approved:    {label:'Approved',       cls:'s-complete'},   // relabelled per stage — see approveDoneLabel
  edit_req:    {label:'Edit Requested', cls:'s-inreview'},
};

/* Project mode passed from the shell. Determines which task-status vocabulary
   shows in the sidebar (per the language table): draft = "Missing details";
   review / closeout = "Approved" / "Edit Requested"; work = the full set. */
const PROJ_MODE = new URLSearchParams(window.__KAI_QS || window.location.search).get('projMode') || 'work';
// ── Scope versioning ─────────────────────────────────────────────────
// Owned by the iframe now (was previously in the shell's stepper). The chip
// lives in the sidebar header since switching versions only affects the
// sidebar's scope contents, not the page's overall stage/workflow position.
// Shell mirrors currentVersionId via postMessage so it can render the
// state bar's "outdated scope" messaging.
// Change-order history only exists once the original scope has been
// approved at least once — the versioning system covers CO1, CO2, etc.
// during construction. Pre-approval (projMode=review), there's nothing to
// look back on yet: the "historical artifacts" list is just the one scope
// submission, awaiting its first review.
/* `lines` is the count the document carried when it was issued. The
   register reports what each version said at the time, so it cannot read
   the live scope — that only describes the newest one. */
const VERSIONS = PROJ_MODE === 'review'
  ? [{id:'v3', num:1, at:'Apr 30, 2026', budget:'$26,370', lines:35}]
  : [
      /* lines is what the DOCUMENT holds, not what the scope holds: a
         scope lists every line, a change order lists only the lines it
         touches. The original's 35 is the whole scope; 10 and 7 are the
         size of each change. */
      {id:'v3', num:3, at:'Apr 30, 2026', budget:'$26,370', lines:7},
      {id:'v2', num:2, at:'Apr 22, 2026', budget:'$25,130', tag:'Approved', tagCls:'', lines:10},
      /* Outdated, not "Original". There is one live scope and everything
         else has been superseded — being the first document is not a
         status of its own. */
      {id:'v1', num:1, at:'Apr 12, 2026', budget:'$24,890', tag:'Approved', tagCls:'', lines:35},
    ];
// Terminal state: append the final signed-off Closeout document to the
// front of the version list, and promote it to the "current" version.
// The Closeout doc is treated as a semantically-distinct kind so its
// label + eyebrow read as "Closeout" rather than "Change Order N".
if(PROJ_MODE === 'closeout-approved'){
  VERSIONS.unshift({id:'v4', num:4, at:'Jul 16, 2026', budget:'$26,370', kind:'closeout', lines:35});
}
/* A change order that has been written and is waiting on somebody. It is
   NOT the current version — the job is still being built against the last
   approved document — which is the whole point: the live scope and the
   pending change to it exist at the same time. */
/* There is one working document, and it can be dirty. Changing tasks does
   not mint a second change order sitting beside the live one — it puts the
   live one into draft until somebody approves it. That is what the editor
   actually does: it writes to the scope, and approval is what snapshots
   it. One flag, so the demo can show either state. */
/* Off by default: a job being built normally runs on an approved scope,
   and with this on in every construction preset the headline figure never
   matched the document above it. Step 8 turns it on, which is the whole
   point of that preset. */
let SCOPE_DIRTY = (PROJ_MODE === 'work')
  && new URLSearchParams(window.__KAI_QS || window.location.search).get('coDraft') === '1';

let currentVersionId = (PROJ_MODE === 'closeout-approved') ? 'v4' : 'v3';
// v3's tag pill mirrors the current project stage. In the iframe we use
// PROJ_MODE + IS_DRAFT_STAGE (both are URL-param derived) as the source.
function v3StatusTag(){
  /* Unapproved changes on the live document. It is still the current
     document — the job has nothing else to run on — it just is not
     settled, which is why the approved total below it is the one from the
     change order before. */
  if(typeof SCOPE_DIRTY !== 'undefined' && SCOPE_DIRTY
     && (PROJ_MODE === 'work' || PROJ_MODE === 'closeout')) return {tag:'Draft', tagCls:'codraft'};
  if(IS_DRAFT_STAGE)                                    return {tag:'Draft',    tagCls:'archived'};
  if(PROJ_MODE === 'review')                            return {tag:'Draft',    tagCls:'archived'};
  if(PROJ_MODE === 'work' || PROJ_MODE === 'closeout')  return {tag:'Approved', tagCls:''};
  return {tag:'Draft', tagCls:'archived'};
}
function versionTag(v){
  // Terminal closeout-approved state — every historical doc is finalised
  // and Approved. The tag colour reads as the "current" neutral so no
  // one document dims relative to the others.
  if(PROJ_MODE === 'closeout-approved') return {tag:'Approved', tagCls:''};
  if(v.id === 'v3') return v3StatusTag();
  return {tag:v.tag||'', tagCls:v.tagCls||''};
}
function versionMeta(v){
  if(v.id === 'v3'){
    /* Three labels used to disagree on one screen: a pill reading IN
       DRAFT, a stamp reading DRAFT, and this line claiming the document
       was approved. A document that is not settled has a start date, not
       an approval date. */
    if(typeof _docIsDraft === 'function' && _docIsDraft(v)) return `Started ${v.at}`;
    if(PROJ_MODE === 'work' || PROJ_MODE === 'closeout' || PROJ_MODE === 'closeout-approved') return `Approved ${v.at}`;
    if(PROJ_MODE === 'review') return `Submitted ${v.at}`;
    return `Working copy · started ${v.at}`;
  }
  return `Approved ${v.at}`;
}
// Semantic version label: v1 is the base "Scope"; every version after is a
// numbered "Change Order" (so v2 → Change Order 1, v3 → Change Order 2).
// A version carrying kind:'closeout' is the terminal signed-off doc.
/* A document is a scope of work at a version. Approving a change order
   does not rename the scope — it raises its number, which is what the
   people on site and in the office are actually tracking. So the
   document is "Scope V3" and the change order that produced it is a
   document of its own, named below. */
function versionLabel(v){
  if(v.kind === 'closeout') return 'Closeout';
  return `Scope V${v.num || 1}`;
}
/* The change order that produced a given scope version. V2 came out of
   Change Order 1, V3 out of Change Order 2, and the original scope came
   out of none. */
function changeOrderLabel(v){
  if(!v || v.kind === 'closeout' || (v.num || 1) <= 1) return '';
  return `Change Order ${v.num - 1}`;
}
const ROOMS = ['Kitchen','Living Room','Primary Bath','Bathroom','Primary Bed','Bedroom 2','Garage'];
// ── Gallery: photo data + view state ────────────────────────────────
// PHOTOS is a flat store — one record per photo with room / kind / task.
// All gallery views read filtered slices, so counts and layout stay live.
const PHOTO_PEOPLE = [
  {who:'J. Cho',    role:'Field Agent'},
  {who:'M. Abbott', role:'Field Agent'},
  {who:'T. Oyelaran',  role:'Manager'},
  {who:'S. Patel',   role:'Ops'},
  {who:'R. Bello',  role:'Field Agent'},
];
/* The synthesized half is demo scaffolding: seed picks a person and a date so
   the seeded gallery looks lived-in. The source is not synthesized when the
   record actually knows — a still Kai pulled out of a walkthrough wasn't
   captured or uploaded by anyone, and saying so would credit a person with
   something a machine did. Pass the photo and its own source wins. */
function photoMeta(seed, photo){
  const per=PHOTO_PEOPLE[seed%PHOTO_PEOPLE.length];
  let source=(seed%3===0)?'Uploaded':'Captured';
  if(photo && photo.source === 'video')    source='Video image still';
  else if(photo && photo.source === 'uploaded') source='Uploaded';
  const d=new Date(2026,4,1); d.setDate(d.getDate()+((seed*7)%54));
  const mm=String(d.getMonth()+1).padStart(2,'0');
  const dd=String(d.getDate()).padStart(2,'0');
  const yy=String(d.getFullYear()).slice(2);
  return {who:(photo && photo.by) || per.who, role:per.role, source,
          isVideo: !!(photo && photo.source === 'video'),
          date:`${mm}/${dd}/${yy}`};
}
let PHOTOS = [];
let _pid = 1;
// ── Walks (from the Compare prototype) ────────────────────────────
// Each photo belongs to a "walk" — a scheduled site visit that captured
// evidence. Users filter Pano/Gallery by walk to see how conditions
// evolved: Initial → Progress → Change order → Progress → Closeout.
const WALKS = [
  {id:'initial',    label:'Initial walk',      short:'Initial',     date:'Jan 8, 2026',  conductor:'S. Martin',   color:'#555555'},
  {id:'progress_1', label:'Progress walk',     short:'Progress',    date:'Feb 3, 2026',  conductor:'Marcus W.',  color:'#567DA3'},
  {id:'change_order',label:'Change order walk',short:'Change order',date:'Feb 17, 2026', conductor:'D. Reyes',   color:'#B3643E'},
  /* Two days after the change-order walk, so it falls in the SAME week.
     Without a pair like this, week and day grouping produce identical
     bands on this data — every walk sat in a week of its own, and a
     correct week bucket looked like a broken one. */
  {id:'progress_1b',label:'Progress walk',     short:'Progress',    date:'Feb 19, 2026', conductor:'Marcus W.',  color:'#7E9BB5'},
  {id:'progress_2', label:'Progress walk',     short:'Progress',    date:'Feb 24, 2026', conductor:'Marcus W.',  color:'#5BAED4'},
  {id:'close_out',  label:'Closeout walk',     short:'Closeout',    date:'Mar 15, 2026', conductor:'S. Martin',   color:'#60926C'},
];
// ── Room-color palette ────────────────────────────────────────────
// Each room gets a signature color that shows up as a 2px outline on
// its photos, so users can see which room a tile belongs to at a
// glance in the mixed strip. Muted, non-competitive hues.
const ROOM_COLORS = {
  'Kitchen':     '#B3643E',
  'Living Room': '#567DA3',
  'Primary Bath': '#60926C',
  'Bathroom':    '#8B5DD4',
  'Primary Bed':  '#C4783A',
  'Bedroom 2':   '#5BAED4',
  'Garage':      '#7a8c6e',
};
function roomColor(room){ return ROOM_COLORS[room] || '#888780'; }
function walkFor(id){ return WALKS.find(w => w.id === id) || WALKS[0]; }
// Round-robin walk assignment during seed. Real data would carry the walk
// id from the capture session; here we distribute so every walk shows up.
/* Where a seeded photo came from. Walk photos are captured on site by
   whoever ran that walk — WALKS carries the conductor — while every fourth
   is treated as an upload instead, a contractor or manager adding evidence
   between walks, so the strip shows both kinds. Real data would carry this
   per photo; the demo derives it so the tiles have something honest to show.

   Every name here is a person. A photo is taken or uploaded by someone with
   an account — the firm they work for is the task's contractor, which is a
   different field and shows separately. This list used to mix the two
   ("Apex Carpentry", "FloorWorks"), which read as a company holding a
   camera. S. Doyle and R. Guerrero are the contractor-side people the
   progress feed already uses. */
const PHOTO_UPLOADERS = ['S. Doyle','A. Novak','O. Weiss','R. Guerrero'];
function _seedPhotoProvenance(walkId, n){
  const w = (typeof walkFor === 'function') ? walkFor(walkId) : null;
  return (n % 4 === 3)
    ? { source:'uploaded', by: PHOTO_UPLOADERS[Math.floor(n / 4) % PHOTO_UPLOADERS.length] }
    : { source:'captured', by: (w && w.conductor) || 'Field agent' };
}
/* Curbside: the property from the street. Belongs to the scope rather than
   any room, so it has its own kind and its own section at the top. */
function _seedCurbsidePhotos(){
  if(typeof PHOTOS === 'undefined') return;
  if(PHOTOS.some(p => p.kind === 'curbside')) return;
  const walk = (typeof WALKS !== 'undefined' && WALKS[0]) ? WALKS[0].id : null;
  let id = PHOTOS.reduce((n, p) => Math.max(n, p.id || 0), 0);
  for(let i = 0; i < 3; i++){
    PHOTOS.unshift({id: ++id, seed: 900 + i, room: 'Curbside', kind: 'curbside',
                    task: null, walk, source: 'captured',
                    by: ((typeof walkFor === 'function' && walkFor(walk)) || {}).conductor || 'Field agent'});
  }
}

/* Two rooms deliberately hold nothing at Step 2, so the empty states are on
   screen in a normal walkthrough rather than something you have to construct.
   Applied after seeding rather than by skipping them there — the seeder fills
   from a room list, and a room absent from it drops out of other fixtures too. */
const ROOMS_EMPTY_AT_DRAFT = ['Bedroom 2', 'Garage'];
function _clearDemoEmptyRooms(){
  if(typeof PROJ_MODE !== 'undefined' && PROJ_MODE !== 'draft') return;
  ROOMS_EMPTY_AT_DRAFT.forEach(room => {
    if(typeof PHOTOS !== 'undefined')
      for(let i = PHOTOS.length - 1; i >= 0; i--) if(PHOTOS[i].room === room) PHOTOS.splice(i, 1);
    if(typeof VIDEOS !== 'undefined')
      for(let i = VIDEOS.length - 1; i >= 0; i--) if(VIDEOS[i].room === room) VIDEOS.splice(i, 1);
    if(typeof TASKS !== 'undefined')
      TASKS.filter(t => t.room === room).forEach(t => {
        t.photos = 0;
        t.notes  = 0;
        if(typeof USER_NOTES !== 'undefined') delete USER_NOTES[t.id];
      });
    /* Group-level notes too, or the room reads empty everywhere except the
       notes module — which is exactly the surface the empty state is meant
       to be demonstrating. */
    if(typeof USER_NOTES !== 'undefined' && typeof groupTasks === 'function'){
      const g = groupTasks(TASKS).find(x => x.name === room);
      if(g) delete USER_NOTES['grp:' + g.key];
    }
    if(typeof GROUP_NOTES !== 'undefined') delete GROUP_NOTES[room];
  });
  /* Repaint. The clear has to run after the seeders, which is after the rail
     has already drawn — so without this the counts stayed on screen until
     something else forced a render, and clicking the group was what did it. */
  if(typeof renderAll === 'function') renderAll();
}

function seedPhotos(){
  /* Step 1 is an empty scope: no tasks, and no media either. The rail was
     showing photo counts on groups nothing had happened to. */
  if(typeof IS_EMPTY_SEED !== 'undefined' && IS_EMPTY_SEED) return;
  /* Once the walkthrough is driving the scope, stills only come from a Kai
     run — a lazy re-seed would put template photos back on top of them. */
  if(typeof V2G_LIVE !== 'undefined' && V2G_LIVE) return;
  PHOTOS = []; _pid = 1;
  const gCounts=[6,3,4,2,3,2,2];
  const walkIds = WALKS.map(w => w.id);
  let walkIdx = 0;
  const pickWalk = () => walkIds[walkIdx++ % walkIds.length];
  ROOMS.forEach((room,ri)=>{
    const base=ri*13, gn=gCounts[ri]||2;
    for(let i=0;i<gn;i++) PHOTOS.push({id:_pid++, seed:base+i, room, kind:'group', task:null, walk:pickWalk()});
    let s=ri*13+50;
    TASKS.filter(t=>t.room===room).forEach(t=>{
      for(let k=0;k<(t.photos||0);k++) PHOTOS.push({id:_pid++, seed:s++, room, kind:'task', task:t.code, walk:pickWalk()});
    });
  });
  for(let i=0;i<9;i++) PHOTOS.push({id:_pid++, seed:900+i, room:'Property', kind:'unsorted', task:null, walk:pickWalk()});
  /* Step 1 is an empty scope: no tasks, and nothing captured either. Photo
     counts in the rail implied a walk that had not happened. */
  if(!TASKS.length) PHOTOS = PHOTOS.filter(p => p.kind === 'unsorted');
  // One pass at the end rather than threading it through each push.
  PHOTOS.forEach((ph, n) => Object.assign(ph, _seedPhotoProvenance(ph.walk, n)));
  _seedCurbsidePhotos();
}
// Pano's currently-selected walk filter. 'all' shows every walk.
let selectedWalk = 'all';
function setSelectedWalk(w){ selectedWalk = w; if(typeof renderPano === 'function') renderPano(); }
function filterByWalk(photos){
  if(selectedWalk === 'all') return photos;
  return photos.filter(p => p.walk === selectedWalk);
}
function groupPhotos(room){ return PHOTOS.filter(p=>p.room===room && p.kind==='group'); }
function photosForTask(t){ return PHOTOS.filter(p=>p.kind==='task' && p.task===t.code); }
function unsortedPhotos(){ return PHOTOS.filter(p=>p.kind==='unsorted'); }
// View state for the gallery.
let mediaScope = 'all';         // 'all' or a room key when drilled in
let mediaTask = null;
let mediaCollapsed = new Set(); // section keys collapsed (e.g. 'ds:Kitchen', 'ds:unsorted')
const CONTRACTORS = ['Apex Carpentry','Stone Bros','FloorWorks','BrightElectric','ProPlumb'];
const OPTIONS = ['Replace','Install','Reface','Repair','Remove','Full repaint','Resident install'];


/* ════════════ INIT ════════════ */
/* PHOTOS was seeded lazily by the Progress tab, so the sidebar's photo
   counts read zero on any stage the user hadn't opened that tab on yet.
   Same call renderPano makes, with its guard plus one: Step 1 is a fresh
   project, and seeding there put photo counts on a scope that is supposed
   to have nothing in it. Progress still seeds lazily if it's opened. */
if(typeof _splitProductLabor === 'function') _splitProductLabor();
/* The seed predates per-product modifiers: everything carried them at task
   level, so every line rendered "no modifier" and the column had nothing to
   show. This puts a few on the lines themselves — deliberately uneven, since
   the point is that two products on one task can differ. Keyed off the task
   code so it lands in the same place on every reload, and it never touches a
   line that already has one. Runs once. */
/* The seed gave every task one product and one labour line, which is the
   shape the table was built on before a task could hold several. A few
   Kitchen tasks get the companion items the trade would actually scope with
   them — the hinges that come with the cabinets, the membrane that goes
   behind the tile — so the multi-product case is on screen rather than
   described.

   Two things the data needed on the way:

   Kitchen Flooring is built after this file's top-level code runs, so a
   one-shot seed never saw it. This is a function, guarded per task, called
   from renderAll — late arrivals get caught on the first paint that
   includes them.

   Cabinets, Countertops and Appliances each carried alternative options
   that were counted as added while holding no picked product, and every one
   of them contributed a labour line. That read as three labour charges on a
   task with one crew, and the money was real in the totals. Labour on an
   option with nothing selected is unpicked here, which leaves one labour
   line per task — the way it is actually priced. */
const _KAI_KITCHEN_EXTRA = {
  'KIT-79B1': [                                                // Cabinets
    {product:'Soft-Close Hinge Set, Concealed',  sku:'DN-HNG-SC',  brand:'Diamond NOW', qty:'28',  parts:'$9.40'},
    {product:'Bar Pull, Matte Black 5 in.',      sku:'DN-PUL-MB5', brand:'Diamond NOW', qty:'24',  parts:'$4.20'},
  ],
  'KIT-F362': [                                                // Countertops
    {product:'Undermount Sink Cutout',           sku:'SB-CUT-01',  brand:'Stone Bros',  qty:'1',   parts:'$185'},
    {product:'Eased Edge Profile',               sku:'SB-EDG-EA',  brand:'Stone Bros',  qty:'42',  parts:'$12'},
  ],
  'KIT-6D13': [                                                // Backsplash tile
    {product:'Waterproof Membrane, Sheet',       sku:'SCH-MEM-WP', brand:'Schluter',    qty:'32',  parts:'$2.10'},
    {product:'Epoxy Grout, Dark Grey',           sku:'MAP-GRT-DG', brand:'Mapei',       qty:'2',   parts:'$46'},
    {product:'Schluter Edge Trim, Satin Nickel', sku:'SCH-TRM-SN', brand:'Schluter',    qty:'18',  parts:'$7.80'},
  ],
  'KIT-E6C4': [                                                // Appliances
    {product:'Range Hood Insert, 30 in.',        sku:'GE-HOOD-30', brand:'GE Profile',  qty:'1',   parts:'$640'},
    {product:'Anti-Tip Bracket & Gas Connector', sku:'GE-KIT-ATB', brand:'GE Profile',  qty:'1',   parts:'$78'},
  ],
  'KIT-FL21': [                                                // Kitchen Flooring
    {product:'Moisture Barrier Underlayment',    sku:'LF-UND-6M',  brand:'Lifeproof',   qty:'234', parts:'$0.74'},
    {product:'Oak Transition Strip, 36 in.',     sku:'LF-TRN-OK',  brand:'Lifeproof',   qty:'3',   parts:'$18'},
  ],
};
/* Labour, itemised against the product it covers. One lump labour line per
   task hid the fact that a task is several jobs priced separately \u2014 the
   cabinets go in at one rate and the hardware at another \u2014 so `for` names
   what each line is the labour on, and the document prints that under the
   line rather than leaving the reader to infer it. */
const _KAI_LABOR_EXTRA = {
  'KIT-79B1': [
    {for:'Arcadia White Shaker Stock Cabinet', qty:'14', labor:'$212'},
    {for:'Soft-Close Hinge Set, Concealed',    qty:'28', labor:'$6.50'},
    {for:'Bar Pull, Matte Black 5 in.',        qty:'24', labor:'$4.00'},
  ],
  'KIT-F362': [
    {for:'5 ft. Saman Butcher Block with Live Edge & Blue Epoxy River', qty:'42', labor:'$74'},
    {for:'Undermount Sink Cutout',             qty:'1',  labor:'$180'},
  ],
  'KIT-6D13': [
    {for:'Rittenhouse Arctic White 3x6 Matte', qty:'32', labor:'$26'},
    {for:'Waterproof Membrane, Sheet',         qty:'32', labor:'$9.50'},
  ],
};
let _kaiKxSeq = 0;
function _kaiKitchenLines(){
  if(typeof TASKS === 'undefined') return;
  TASKS.forEach(t => {
    if(t.__kxDone) return;
    const add = _KAI_KITCHEN_EXTRA[t.code];
    if(!add) return;
    const added = (t.options || []).filter(o =>
      typeof optionIsAdded !== 'function' || optionIsAdded(o));
    const opt = added[0];
    if(!opt || !Array.isArray(opt.products)) return;   // not built yet — try again next paint
    t.__kxDone = true;
    const isLab = x => x.isLabor === true || x.product === 'Labor';
    /* In front of the labour line, so a task reads parts then labour the
       way the editor lists it. */
    const at = opt.products.findIndex(isLab);
    const rows = add.map(x => ({
      id: 'kx' + (++_kaiKxSeq), product: x.product, sku: x.sku, brand: x.brand,
      qty: x.qty, parts: x.parts, labor: '', mods: [],
    }));
    if(at === -1) opt.products.push(...rows);
    else opt.products.splice(at, 0, ...rows);
    /* Itemised labour replaces the single lump line, which is retired by
       zeroing it rather than deleted \u2014 other code still counts on one
       Labor row existing per option. */
    const labAdd = _KAI_LABOR_EXTRA[t.code];
    if(labAdd && labAdd.length){
      (opt.products || []).forEach(x => { if(isLab(x)) x.qty = '0'; });
      opt.products.push(...labAdd.map(x => ({
        id: 'kl' + (++_kaiKxSeq), product: 'Labor', isLabor: true, for: x.for,
        sku: '', qty: x.qty, parts: '', labor: x.labor, mods: [],
      })));
    }
    /* One labour line per task. An option holding no chosen product isn't
       work anyone is doing, so its labour stops counting. */
    added.forEach(o => {
      const hasProduct = (o.products || []).some(x =>
        !isLab(x) && (typeof productIsPicked !== 'function' || productIsPicked(x)));
      if(hasProduct) return;
      (o.products || []).forEach(x => { if(isLab(x)) x.qty = '0'; });
    });
    /* Totals are rebuilt from the lines: money added to an option that its
       own total didn't count is money on screen nothing accounts for. */
    if(typeof recomputeOptionFromProducts === 'function'){
      (t.options || []).forEach(o => recomputeOptionFromProducts(t, o));
    }
  });
}
_kaiKitchenLines();
if(typeof TASKS !== 'undefined' && !window.__kaiLineMods){
  window.__kaiLineMods = true;
  /* A line's modifier has to be one its own task carries. These used to
     be dealt out at random, so the two never agreed: the filters read the
     task's modifiers and the document prints the line's, and a copy cut
     to Resident Responsible came back with a line tagged Deferred — or
     with nothing tagged at all, which read as the filter being broken.
     Now the task's modifiers are what its lines can wear, so every task
     a filter returns can be seen to carry what was asked for. */
  TASKS.forEach(t => {
    const mods = (t.mods || []).filter(Boolean);
    (t.options || []).forEach(o => {
      if(typeof optionIsAdded === 'function' && !optionIsAdded(o)) return;
      (o.products || []).forEach(pr => {
        const lab = pr.isLabor === true || pr.product === 'Labor';
        /* Labour has no treatment of its own — the modifier is about the
           thing being bought. An alternate nobody chose isn't in the job. */
        const picked = (typeof productIsPicked !== 'function') || productIsPicked(pr);
        pr.mods = (lab || !picked) ? [] : mods.slice();
      });
    });
  });
}
if(TASKS.length && typeof PHOTOS !== 'undefined' && !PHOTOS.length && typeof seedPhotos === 'function') seedPhotos();
if(typeof seedVideos === 'function' && TASKS.length) seedVideos();
document.body.classList.toggle('shop-mode', workMode==='shop');
renderWorkHdr();

/* ── Skip the upload, for review ───────────────────────────────────────
   Boots straight into the state right after footage has been attached and
   split: seven group clips in their reels, no audio recorded, nothing run.
   The upload empty state and its modals are untouched and still wired —
   they are simply never reached while this is true. Flip it to false to
   walk the flow from the beginning again.

   Nothing else keys off this. It sets exactly what the real upload path
   sets on completion, so every screen downstream behaves as it would have. */
/* Driven by the demo picker now rather than a constant — Step 2 turns it on,
   every other step leaves the upload flow exactly where it was. */
function _v2gSkipUpload(){
  if(typeof IS_VIDEO_SEED === 'undefined' || !IS_VIDEO_SEED) return;
  if(typeof v2gInit !== 'function') return;
  v2gInit();
  if(typeof v2gSyncVideos === 'function') v2gSyncVideos();
  V2G_LIVE = true;
  /* Land on the first group rather than the scope page. Audio is recorded per
     group and the run happens there, so the scope overview is one click of
     nothing before the work starts. */
  if(typeof selectGroup === 'function' && typeof ROOMS !== 'undefined' && ROOMS.length) selectGroup(ROOMS[0]);
  else if(typeof renderAll === 'function') renderAll();
}
/* After the seeds, not with them. Later boot steps rebuild VIDEOS, so a
   parse-time call had its last two group clips overwritten — Bedroom 2 and
   Garage came up with no footage. */
/* ── what has been said about this clip so far ────────────────────────
   Step 7 opens on a room somebody has already started walking, the way
   Step 2 does, so the panel shows the patterns rather than an empty box:
   a line said on site, and what Kai did to the scope because of it, once
   for each of the four things a progress video can do.

   Built by saying the lines rather than by writing the rows out: every
   message here comes back from the same matcher a person's typing goes
   through, so the transcript cannot drift from what the panel would
   actually do. The clip stays unread — this is part of a walk, not all of
   it, and there is more of it to talk through. */
function v2gSeedProgressChat(room){
  if(typeof V2G_CHAT === 'undefined' || typeof _v2gClipSaid !== 'function') return;
  const key = (typeof _chatKey === 'function') ? _chatKey(room) : ('g:' + room);
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  const spec = g && g.add;
  if(!spec) return;
  /* Seeds the opener first, so the thread reads from Kai's question down
     rather than starting mid-answer. */
  const thread = (typeof v2gChatFor === 'function') ? v2gChatFor(room) : (V2G_CHAT[key] = []);
  if(thread.length > 1) return;
  /* Their own words, in the order somebody would walk a room: what they
     finished, what they are still on, what they hit, what they want adding. */
  const lines = []
    .concat((spec.more  || []).map(e => e.say))
    .concat((spec.recs  || []).map(e => e.say))
    .concat((spec.tasks || []).map(e => e.say))
    .concat((spec.dupes || []).map(e => e.say));
  lines.forEach(say => {
    const out = _v2gClipSaid(room, say);
    if(!out) return;
    thread.push({who:'you', at:Date.now(), body:say});
    (out.multi || [out]).forEach(m => thread.push(Object.assign({at:Date.now()}, m)));
  });
  /* Read. The whole clip has been talked through — every line it contained
     is in the thread above — so leaving it marked unread put a "new video"
     chip on a room whose conversation is already finished, and asked the
     person to go through something that has been gone through. What is
     still outstanding here is the decisions, and those are marked on the
     tasks themselves. */
  g.state = 'done';
  g.add = null;
  g.dirty = false;
}

/* ── Step 7 · a video shot mid-job ────────────────────────────────────
   The opposite of Step 2. The scope is whole and approved, so nothing is
   emptied and no first pass is replayed: the groups get their clips, then
   the later footage lands on the groups V2G_ADD covers, unread. The run is
   left for the person to press — watching Kai read against an approved
   scope is the step. Built by calling what the real upload path calls
   rather than writing the end state by hand, so the screen is one a person
   could have reached themselves. */
function _v2gProgressVideo(){
  if(typeof IS_SECOND_SEED === 'undefined' || !IS_SECOND_SEED) return;
  if(typeof v2gInit !== 'function' || typeof V2G_ADD === 'undefined') return;
  v2gInit();
  const room = Object.keys(V2G_ADD)[0];
  const spec = V2G_ADD[room];
  const g = (typeof v2gFor === 'function') ? v2gFor(room) : null;
  if(!g || !spec) return;
  /* Deliberately NOT v2gAddFootage/v2gSyncVideos. Those are the first-upload
     path: they write the scope-level walkthrough record, a clip for every
     group and a reel of stills for each — the whole property arriving at
     once. None of that happened here. One person walked one room with a
     phone mid-job, so there is one record, on one group, and every other
     group's media is whatever the approved scope already had. */
  g.dur = spec.dur;
  g.takes = [{id:v2gId(), label:'Field recording', own:false, patches:[]}];
  g.active = g.takes[0].id;
  g.add = spec;
  g.state = 'todo';
  g.panel = 'audio';
  g.walk = 'Sep 30';
  g.dirty = false;
  /* Every group sits on one timeline and this clip has its own length, so
     re-lay them — the transport reads start + dur to know which room it is
     in, and a stale layout seeks to the wrong place. */
  let at = 0;
  V2G.groups.forEach(x => { x.start = at; at += x.dur; });
  V2G.total = at;
  V2G.pos = 0; V2G.playing = false; clearInterval(V2G.timer);
  if(typeof VIDEOS !== 'undefined'){
    /* The room holds one clip, and it is this one. The approved scope seeds
       Living Room with two older walkthrough records; beside a single unread
       progress clip they were three tiles reading as one event, and the room
       counted "3 videos" on a step whose whole subject is the one that just
       arrived. The photos they had claimed go back to being ordinary group
       media rather than stills from a record that no longer exists. */
    const _gone = new Set(VIDEOS.filter(v => v.room === room).map(v => v.id));
    if(_gone.size){
      for(let i = VIDEOS.length - 1; i >= 0; i--) if(_gone.has(VIDEOS[i].id)) VIDEOS.splice(i, 1);
      if(typeof PHOTOS !== 'undefined') PHOTOS.forEach(ph => {
        if(_gone.has(ph.videoId)){ delete ph.videoId; if(ph.source === 'video') delete ph.source; }
      });
    }
    const id = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : Date.now();
    VIDEOS.push({
      id, room, dur: g.dur, walk: 'progress',
      name: String(room).toLowerCase().replace(/[^a-z0-9]+/g,'_') + '_progress_1.mp4',
      by: (typeof _pmMe === 'function') ? _pmMe() : 'Field agent',
      at: Date.now(),
    });
    g.vidId = id;
  }
  /* Every other group is read. v2gInit opens them all at 'todo', which is
     right for a fresh upload and wrong here: their footage is whatever the
     approved scope already had, months old and long since dealt with, and
     leaving it unread put a "new video" mark on six rooms nothing happened
     in. The one unread thing on this screen is the clip just shot. */
  V2G.groups.forEach(x => { if(x.room !== room){ x.state = 'done'; x.add = null; x.dirty = false; } });
  V2G_LIVE = true;
  if(typeof v2gSeedProgressChat === 'function') v2gSeedProgressChat(room);
  /* Last, and after the rest of boot has had its turn: later boot steps
     select a task of their own, so landing synchronously here left the
     editor somewhere other than the group carrying the new footage. */
  setTimeout(() => {
    if(typeof selId !== 'undefined') selId = null;
    if(typeof openIds !== 'undefined') openIds = new Set();
    if(typeof selGroupKey !== 'undefined') selGroupKey = null;
    /* One room open, and it is the one carrying the clip. Kitchen is the
       first group and opens by default, so the rail landed with six scoped
       tasks above the room this step is about — the new video was below the
       fold on the screen built to show it. */
    if(typeof collapsedGrps !== 'undefined' && collapsedGrps){
      V2G.groups.forEach(x => { if(x.room !== room) collapsedGrps.add(String(x.room)); });
      collapsedGrps.delete(String(room));
    }
    if(typeof selectGroup === 'function') selectGroup(room);
    else if(typeof renderAll === 'function') renderAll();
  }, 0);
}

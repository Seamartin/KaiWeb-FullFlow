/* ── Room metadata (dimensions + walkthrough notes) : fake but consistent ── */
const ROOM_META = {
  'Kitchen':     {dims:'14′ × 16′ · 224 SF · 9′ ceiling', light:'East-facing windows, bright AM', notes:[
    {who:'Field agent',when:'Apr 18 · 9:42a',body:'Cabinet base near sink showing water damage. Counters scratched, laminate edges lifting. Walls in good condition.'},
    {who:'Designer',when:'Apr 22 · 11:00a',body:'Stick with white shaker direction. Quartz over granite. Use Daltile subway 3×6 matte for backsplash.'},
  ]},
  'Living Room': {dims:'15′ × 18′ · 270 SF · 9′ ceiling', light:'South-facing bay window, full sun midday', notes:[
    {who:'Field agent',when:'Apr 18 · 9:55a',body:'Carpet stained, edges peeling at transition strip. Walls have nail holes throughout.'},
  ]},
  'Primary Bath': {dims:'8′ × 10′ · 80 SF · 8′ ceiling', light:'North-facing small window', notes:[
    {who:'Field agent',when:'Apr 19 · 10:12a',body:'Shower grout failing, tile chipped near drain. Vanity dated, plumbing roughed for double sink.'},
    {who:'Designer',when:'Apr 22 · 11:15a',body:'Homeowner approved 48" double vanity allowance. Awaiting final selection from 3 shortlisted units.'},
  ]},
  'Bathroom':    {dims:'6′ × 9′ · 54 SF · 8′ ceiling', light:'No window (vent fan only)', notes:[
    {who:'Field agent',when:'Apr 19 · 10:30a',body:'Vanity in decent shape, refacing only. Floor tile worn but structurally sound.'},
  ]},
  'Primary Bed':  {dims:'13′ × 15′ · 195 SF · 9′ ceiling', light:'East-facing window + ceiling fan', notes:[
    {who:'Field agent',when:'Apr 18 · 10:15a',body:'Carpet in usable shape but homeowner wants LVP throughout. Closet has no shelving.'},
  ]},
  'Bedroom 2':   {dims:'11′ × 12′ · 132 SF · 9′ ceiling', light:'West-facing window', notes:[
    {who:'Field agent',when:'Apr 18 · 10:25a',body:'Repaint only. No other work needed.'},
  ]},
  'Garage':      {dims:'20′ × 20′ · 400 SF · 9′ ceiling', light:'No windows, fluorescent overhead', notes:[
    {who:'Field agent',when:'Apr 18 · 10:40a',body:'Door opener noisy, leaking oil. Sensors misaligned.'},
  ]},
};

// Drawing-variant gallery: full-scope photo overview. Unsorted section at top,
// then per-room sections with group photos + task subsections. Ported from the
// Kai Web Right-Panel prototype.
function galArrowUp(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M3 7.5L6 4.5l3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function galArrowDn(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5l3-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function galPlusSvg(){ return `<svg viewBox="0 0 12 12" fill="none"><path d="M6 2v8M2 6h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`; }
function galBcArrow(){ return `<svg viewBox="0 0 14 14" fill="none"><path d="M9 3L5 7l4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function galCheckSvg(){ return `<svg viewBox="0 0 14 14" fill="none"><path d="M3 7.5l2.5 2.5L11 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
function drawingPhotoBox(p){
  const m=photoMeta(p.seed||0, p);
  const scopeTag = p.kind==='task' ? 'Task'
    : p.kind==='scope' ? 'Property'
    : (p.kind==='unsorted' ? 'Unassigned' : 'Group');
  const isUnsorted = p.kind==='unsorted';
  return `<div class="ds-photo${isUnsorted?' ds-photo-unsorted':''}" data-pid="${p.id}" onclick="openGalleryPhoto(${p.id})">
    <button class="ds-check" onclick="event.stopPropagation();toggleGalleryPhotoSel(${p.id})" aria-label="Select photo">${galCheckSvg()}</button>
    <div class="ds-hover">
      <div class="ds-hover-top"><span class="ds-hover-tag">${scopeTag}</span></div>
      <div class="ds-hover-info">
        <div class="ds-hover-lines">
          <span class="ds-hover-who">${m.who}</span>
          <span class="ds-hover-sub">${m.source} · ${m.date}</span>
        </div>
        ${m.isVideo ? `<span class="ds-hover-vid" title="Still pulled from a walkthrough video" aria-label="From video">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12"/><path d="M15.5 10l6-3v10l-6-3"/></svg>
        </span>` : ''}
      </div>
    </div>
  </div>`;
}
// ── Photo Overlay Modal (poModal) ──────────────────────────────────
// Full-screen photo + task detail modal. Ported from Compare prototype.
// Opens from every photo click site (Gallery tiles, Pano cells,
// Progress timeline cells, activity-page thumbnails). Artifact-tab
// thumbnails use the separate artOpenPhoto() → #artLightbox path.
let __poCurrentPid = null;
function _poEnsureDom(){
  if(document.getElementById('poModal')) return;
  const el = document.createElement('div');
  el.id = 'poModal';
  el.innerHTML = `
    <div class="po-scrim" onclick="closePoModal()"></div>
    <div class="po-card pm-photo-panes is-light" id="poCard" role="dialog" aria-modal="true">
      <div class="po-left" id="poLeft"></div>
      <div class="po-right" id="poRight">
        <!-- A minus, not a cross. The X read as delete — people asked
             whether their audio would survive it — and since the panel
             keeps its state and reopens from the tile, minimise is what it
             actually does. -->
        <button class="po-close" onclick="closePoModal()" aria-label="Minimize" title="Minimize">
          <svg viewBox="0 0 20 20" id="poCloseGlyph"><path d="M4 4L16 16M16 4L4 16" stroke-linecap="round"/></svg>
        </button>
        <div class="po-detail" id="poDetail"></div>
        <div class="po-footer" id="poFooter"></div>
      </div>
    </div>`;
  document.body.appendChild(el);
}
function closePoModal(){
  /* Minimising is how you leave recording mode — otherwise the panel
     would reappear on the next group. */
  if(typeof V2G_RECMODE !== 'undefined') V2G_RECMODE = false;
  const el = document.getElementById('poModal');
  if(el){
    /* Put the cross back. The path has to match the 20-unit viewBox the
       button is drawn in; the short one left a cross a third of the size
       sitting in the corner of the next thing you opened. */
    const _x = el.querySelector('.po-close');
    if(_x){
      _x.setAttribute('aria-label', 'Close'); _x.setAttribute('title', 'Close');
      const _p = _x.querySelector('path');
      if(_p){ _p.setAttribute('d', 'M4 4L16 16M16 4L4 16'); _p.parentNode.setAttribute('viewBox', '0 0 20 20'); }
    }
    /* The light ground is the panel's, not the video view's. Stripping it
       on close meant the first photo you opened was light and every one
       after a clip was black. */
    el.classList.remove('is-open'); el.classList.remove('is-video'); el.classList.remove('is-tray');
  }
  document.body.style.overflow = '';
  __poCurrentPid = null;
  try{ window.parent && window.parent.postMessage({type:'kai-photo-overlay', open:false}, '*'); }catch(_){}
}
document.addEventListener('keydown', e => {
  const el = document.getElementById('poModal');
  if(!el || !el.classList.contains('is-open')) return;
  if(e.key === 'Escape'){ closePoModal(); return; }
  if(e.key === 'ArrowLeft'){ poStepPhoto(-1); return; }
  if(e.key === 'ArrowRight'){ poStepPhoto(1); return; }
});
// Given the current photo, find sibling photos on the same task so
// prev/next chevrons walk through them in order.
function _poSiblingsFor(photo){
  if(!photo) return [];
  if(photo.kind === 'task'){
    return (PHOTOS || []).filter(p => p.kind === 'task' && p.task === photo.task)
      .sort((a,b) => (a.id||0) - (b.id||0));
  }
  if(photo.kind === 'group'){
    return (PHOTOS || []).filter(p => p.kind === 'group' && p.room === photo.room)
      .sort((a,b) => (a.id||0) - (b.id||0));
  }
  return (PHOTOS || []).filter(p => p.kind === photo.kind).sort((a,b) => (a.id||0) - (b.id||0));
}
function poStepPhoto(dir){
  /* Two places track which photo is open: pmPhoto in the manager's stage and
     __poCurrentPid in the modal. Now that every route enters the stage, the
     stage's own arrows were reading a variable only the modal ever set — so
     they rendered and did nothing. Read whichever is live. */
  const id = (typeof pmPhoto !== 'undefined' && pmPhoto !== null) ? pmPhoto : __poCurrentPid;
  const cur = (PHOTOS || []).find(p => p.id === id);
  if(!cur) return;
  const sibs = _poSiblingsFor(cur);
  const idx = sibs.findIndex(p => p.id === cur.id);
  if(idx < 0) return;
  const next = sibs[(idx + dir + sibs.length) % sibs.length];
  if(next) openGalleryPhoto(next.id);
}
function _poCollapseToggle(){
  const wrap = document.querySelector('#poLeft .po-strip-wrap');
  if(!wrap) return;
  const btn = document.querySelector('#poLeft .po-cap-collapse');
  const collapsed = wrap.style.display === 'none';
  wrap.style.display = collapsed ? '' : 'none';
  if(btn) btn.innerHTML = collapsed
    ? '<svg viewBox="0 0 12 12" fill="none"><path d="M3 8l3-3 3 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Collapse'
    : '<svg viewBox="0 0 12 12" fill="none"><path d="M3 5l3 3 3-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Expand';
}
function _poRenderLeft(photo, task){
  const walk = (photo.walk && typeof walkFor === 'function') ? walkFor(photo.walk) : null;
  // Only surface milestone walk names on the hero — Progress walks are
  // context noise (their date carries enough meaning) so skip the chip.
  const isMilestoneWalk = walk && !/^Progress/i.test(walk.short || '');
  const walkTag = isMilestoneWalk ? `<span class="po-hero-walk"><span class="po-hero-walk-dot" style="background:${walk.color}"></span>${esc(walk.short)}</span>` : '';
  const bg = _photoBg(photo, 0);
  // Hero image: prefer a real URL when the demo has one, else fallback SVG placeholder.
  // photo.src first: a file added through the manager is the one case where
  // we hold the actual image, and the hero is where you'd most want to see it.
  const heroUrl = (photo.src || photo.url || (task && task.photoUrls && task.photoUrls[(task._poIdx||0)])) || null;
  /* A seeded photo has no file, only a colour. Painting that colour on the
     hero itself let the "photo" take whatever shape the pane had — tall and
     narrow when the panel got small. Handing it to an <img> at 3:2 instead
     means object-fit does the fitting in both axes and the picture keeps
     its proportions at every size, the way a real one would. */
  const heroInner = heroUrl
    ? `<img class="po-hero-img" src="${heroUrl}" alt="" onerror="this.replaceWith(Object.assign(document.createElementNS('http://www.w3.org/2000/svg','svg'),{}))">`
    : (/^#/.test(String(bg))
        ? `<img class="po-hero-img" src="${_flatPhotoSrc(String(bg))}" alt="">`
        : `<div class="po-hero-svg">${svgPhoto()}</div>`);
  // Task photo strip — every photo on this task, walk-tagged.
  const taskCode = task ? task.code : null;
  // Most-recent-first by the walk's date. WALKS is stored in chronological
  // order, so use the walk-index descending as a stable proxy for "newest
  // date first"; fall back to id for photos whose walk isn't in WALKS.
  const _walkIdx = wid => {
    const i = (WALKS || []).findIndex(w => w.id === wid);
    return i < 0 ? -1 : i;
  };
  const _photoRecency = (a,b) => {
    const wi = _walkIdx(b.walk) - _walkIdx(a.walk);
    if(wi !== 0) return wi;
    return (b.id||0) - (a.id||0);
  };
  const taskPhotos = taskCode ? (PHOTOS || []).filter(p => p.kind === 'task' && p.task === taskCode).sort(_photoRecency) : [];
  // Room off the task when there is one, off the photo when there isn't —
  // a group photo has no task but still belongs to a room.
  const _room = task ? task.room : photo.room;
  const groupPhotos = _room ? (PHOTOS || []).filter(p => p.kind === 'group' && p.room === _room).sort(_photoRecency) : [];
  const thumbBg = p => _photoBg(p, 0);
  const thumbHtml = p => {
    return `<button class="po-thumb${p.id === photo.id ? ' is-current' : ''}" style="background:${thumbBg(p)}" onclick="openGalleryPhoto(${p.id})"></button>`;
  };
  const taskStripHtml = taskPhotos.length
    ? `<div class="po-strip-group">
         <div class="po-strip-title">${task ? esc(task.name) : 'Photos'} · ${taskPhotos.length} ${taskPhotos.length===1?'photo':'photos'}</div>
         <div class="po-strip">${taskPhotos.map(thumbHtml).join('')}</div>
       </div>` : '';
  const groupStripHtml = groupPhotos.length
    ? `<div class="po-strip-group">
         <div class="po-strip-title">Group · ${groupPhotos.length} ${groupPhotos.length===1?'photo':'photos'}</div>
         <div class="po-strip">${groupPhotos.map(thumbHtml).join('')}</div>
       </div>` : '';
  const stripWrap = (taskStripHtml || groupStripHtml)
    ? `<div class="po-strip-wrap">${taskStripHtml}${groupStripHtml}</div>` : '';
  // Cap bar meta
  const idx = _poSiblingsFor(photo).findIndex(p => p.id === photo.id);
  const total = _poSiblingsFor(photo).length;
  /* Read the photo rather than the walk. The author is photo.by — an upload's
     author isn't whoever ran the nearest walk, and a photo added in the
     manager has no walk at all, which used to caption it "Field agent · ·
     Camera". Date falls back to when it landed, and the last field names how
     it got here instead of always claiming a camera. */
  const _capBy   = photo.by || (walk ? walk.conductor : 'Field agent');
  const _capDate = walk && walk.date
    ? walk.date
    : (photo.addedAt
        ? new Date(photo.addedAt).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})
        : '');
  const _capSrc  = photo.source === 'video' ? 'Video image still'
                 : photo.source === 'uploaded' ? 'Upload' : 'Camera';
  const capMeta = `<b>${esc(_capBy)}</b><span class="po-cap-sep">·</span>${esc(_capDate)}<span class="po-cap-sep">·</span>${idx+1} of ${total}<span class="po-cap-sep">·</span>${_capSrc}`;
  const left = _poEl('poLeft');
  left.innerHTML = `
    <div class="po-hero-col">
      <div class="po-hero">
        ${walkTag}
        ${heroInner}
        ${total > 1 ? `<button class="po-nav prev" onclick="poStepPhoto(-1)" aria-label="Previous"><svg viewBox="0 0 12 12"><path d="M7.5 2l-3 4 3 4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}
        ${total > 1 ? `<button class="po-nav next" onclick="poStepPhoto(1)" aria-label="Next"><svg viewBox="0 0 12 12"><path d="M4.5 2l3 4-3 4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}
      </div>
      <!-- No caption bar and no filmstrip. Every field the caption carried —
           who took it, when, which of how many, where it came from — is in
           the details panel beside it, and the strip repeated the reel that
           is already on the page behind this. The image gets the room. -->
    </div>`;
}
/* ── Fullsize video ───────────────────────────────────────────────
   Same shell as the photo modal — hero, caption bar, filmstrip, detail
   pane — because it's the same job: look at one piece of media and see
   what it belongs to. Only the contents differ.

   The strip holds the stills Kai pulled out of this video rather than the
   task's other photos, so it reads as "what came out of this" instead of
   "what else is nearby". Clicking one hands off to the photo modal. */
let poVideoId = null;

/* A video steps through its own group's videos, the way a photo steps
   through its task's or its group's — you move within the set you opened
   from rather than across the whole project. */
function poStepVideo(dir){
  /* Two places track which video is open: pmVideo in the manager's stage and
     poVideoId in the standalone modal. Reading only the latter meant the
     arrows rendered in the stage and did nothing. */
  const id = (typeof pmVideo !== 'undefined' && pmVideo !== null) ? pmVideo : poVideoId;
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === id) : null;
  if(!v) return;
  const sibs = (typeof videosForGroup === 'function') ? videosForGroup(v.room) : [];
  if(sibs.length < 2) return;
  const idx = sibs.findIndex(x => x.id === v.id);
  if(idx < 0) return;
  const next = sibs[(idx + dir + sibs.length) % sibs.length];
  if(!next) return;
  if(typeof pmVideo !== 'undefined' && pmVideo !== null) pmOpenVideo(next.id);
  else openVideoModal(next.id);
}

function stillsForVideo(id){
  if(typeof PHOTOS === 'undefined') return [];
  return PHOTOS.filter(p => p.videoId === id)
               .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
}

/* Inside the manager, open in its stage; anywhere else, the standalone
   modal. Same rule openGalleryPhoto follows for photos. */
/* Every route to a clip opens the same overlay a photo opens. Two
   branches used to divert it: inside the gallery it went to the manager's
   inline stage, which at narrow widths stacks into a full-bleed column
   with no close and no way back; outside it went to the Ask-Kai tray, a
   composer and a thread. Looking at a clip is neither of those. */
function openVideoAny(id){
  openVideoModal(id);
}

function openVideoModal(id, opts){
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === id) : null;
  if(!v) return;
  opts = opts || {};
  /* Opened from a task, the clip starts a few seconds ahead of the moment
     that produced it — dropping in exactly on the sentence gives no run-up,
     and what was said just before is usually what makes it make sense. */
  const LEAD = 5;
  const g = (!v.scope && v.room && typeof v2gFor === 'function') ? v2gFor(v.room) : null;
  const rel = (opts.at != null && g) ? Math.max(0, opts.at - g.start - LEAD)
            : (opts.at != null ? Math.max(0, opts.at - LEAD) : 0);
  if(typeof povLoad === 'function') povLoad(v, rel);
  /* Which section opens follows whether the clip has been read. Before a
     run, Ask Kai — telling it what to look for is the thing to do here, and
     the stills are already in the reel behind the tray. After, what it
     built. The rule used to key off whether any stills existed, which was
     the same answer until stills started arriving with the upload. */
  const _vg = (!v.scope && v.room && typeof v2gFor === 'function') ? v2gFor(v.room) : null;
  const _read = !!(_vg && _vg.state === 'done');
  POV_OPEN = {audio: !_read, stills: _read, details: false};
  poVideoId = id;
  if(typeof V2G !== 'undefined' && V2G) V2G._shownStills = null;
  if(typeof _poEnsureDom === 'function') _poEnsureDom();
  const scrim = document.getElementById('poModal');
  if(scrim){
    scrim.classList.add('is-open'); scrim.classList.add('is-video');
    scrim.classList.remove('is-tray');
    const _card = scrim.querySelector('.po-card');
    if(_card) _card.classList.add('is-light');
    /* It closes. The button had been relabelled Minimize and its glyph
       swapped for a minus, which left no way out that looked like one —
       the control that gets you out of a photo has to get you out of a
       clip, and look the same doing it. */
    const _x = scrim.querySelector('.po-close');
    if(_x){
      _x.setAttribute('aria-label', 'Close');
      _x.setAttribute('title', 'Close');
      const _p = _x.querySelector('path');
      if(_p){ _p.setAttribute('d', 'M4 4L16 16M16 4L4 16'); _p.parentNode.setAttribute('viewBox', '0 0 20 20'); }
    }
    scrim.classList.toggle('is-shrink', _poShrinkNext);
    if(_poShrinkNext){
      _poShrinkNext = false;
      /* Cleared once it has played, so a later open slides in as usual. */
      setTimeout(() => scrim.classList.remove('is-shrink'), 320);
    }
  }
  document.body.style.overflow = 'hidden';
  /* The rail stays. The lightbox masks it to read full-bleed, which is right
     for glancing at a photo — but this view is somewhere people work, and
     losing the nav while recording is exactly the lost feeling the whole
     arrangement is trying to avoid. Scoped to video so the photo lightbox
     keeps its behaviour. */
  try{ window.parent && window.parent.postMessage({type:'kai-photo-overlay', open:true, keepNav:true}, '*'); }catch(e){}
  _poRenderVideoLeft(v);
  _poRenderVideoRight(v);
  /* Land on this task's stills rather than at the top of a strip that may
     hold fifteen. Deferred a frame so the strip exists to be scrolled. */
  if(opts.task) setTimeout(() => poJumpToTaskStills(opts.task, {seek:false}), 0);
}

/* Two containers in this document carry #poLeft / #poDetail / #poFooter:
   the standalone lightbox and the media manager's own photo stage. Once the
   lightbox has been built, getElementById returns its copy — it comes first
   in the document — so every render while the manager was in photo mode
   filled a hidden modal and left the visible stage blank.

   It only bit after the lightbox had been opened at least once, which used
   to be rare. Opening a video builds that DOM, so it became the normal case.
   Resolve against the manager's stage while it's the thing on screen. */
function _poEl(id){
  const inStage = (typeof pmPhoto !== 'undefined' && pmPhoto !== null)
              || (typeof pmVideo !== 'undefined' && pmVideo !== null);
  const stage = inStage ? document.querySelector('.pm-photo-stage') : null;
  if(stage){
    const el = stage.querySelector('#' + id);
    if(el) return el;
  }
  return document.getElementById(id);
}

function _vidSiblingCount(v){
  return (typeof videosForGroup === 'function' && v && v.room) ? videosForGroup(v.room).length : 0;
}

/* ── The frame ─────────────────────────────────────────────────────────
   Its own function because the tray renders it inside the scrolling column,
   pinned under the title, rather than in a pane of its own. */
function _poHeroMarkup(v, stills){
  const walk = (v.walk && typeof walkFor === 'function') ? walkFor(v.walk) : null;
  const walkTag = walk ? esc(walk.short || walk.label) : '';
  /* Poster frame: the first still Kai pulled out of this video. It's an
     actual frame of the footage, so the hero fills the same way a photo's
     does rather than sitting as a black rectangle. Falls back to the panel
     ground when a video produced none. */
  /* A darker tan when there is no still to show yet. At --sunken the frame
     was barely a shade off the panel behind it, so the video area had no
     edge and the player bar looked like it was floating on the page. */
  const poster = stills.length ? _photoBg(stills[0], 0) : '#CFC7B4';
  /* No walk tag over the frame. Which walk the footage belongs to is a
     property of the record, not of the picture, and in the tray it sat on
     top of the one thing the panel is for. */
  return `<div class="po-hero po-hero-video" style="background:${poster}" onclick="povToggle()">
      ${_vidSiblingCount(v) > 1 ? `
        <button class="po-nav prev" onclick="event.stopPropagation();poStepVideo(-1)" aria-label="Previous video"><svg viewBox="0 0 12 12"><path d="M7.5 2l-3 4 3 4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="po-nav next" onclick="event.stopPropagation();poStepVideo(1)" aria-label="Next video"><svg viewBox="0 0 12 12"><path d="M4.5 2l3 4-3 4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}
      ${povBarHtml()}
    </div>`;
}

/* ── The stills ────────────────────────────────────────────────────────
   Group first, then task, each labelled and counted. In the tray these run
   across the column rather than down a narrow rail. */
function _poStripMarkup(v, stills){
  const _clip = str => String(str).length > 16 ? String(str).slice(0, 15) + '\u2026' : String(str);
  /* Same corner tag the reel tiles carry, so a still reads the same in both
     places: which task it landed on, or the group if it landed there. */
  const thumb = p => {
    const tName = (p.kind === 'task' && p.task && typeof TASKS !== 'undefined')
      ? ((TASKS.find(x => x.code === p.task) || {}).name || p.task) : null;
    const tag = p.kind === 'group' ? (p.room || 'Group') : (tName ? _clip(tName) : 'Property');
    /* openGalleryPhoto routes into the photo manager, which is its own
       takeover — opening it from here stacked a second overlay behind the
       video. openGalleryPhotoModal swaps this same modal into photo mode. */
    return `<button class="po-thumb" data-task="${esc(p.task || '')}" style="background:${_photoBg(p, 0)}"
      onclick="openGalleryPhotoModal(${p.id})" title="Still from this video">
      <span class="po-thumb-tag">${esc(tag)}</span></button>`;
  };
  /* A still on a task says "this is evidence for that line of work"; a still
     on the group says "this is the room". Mixed in one run they read as one
     undifferentiated pile. */
  const taskStills  = stills.filter(p => p.kind === 'task');
  const groupStills = stills.filter(p => p.kind !== 'task');
  const sec = (label, list) => list.length
    ? `<div class="po-strip-group">
         <div class="po-strip-title">${esc(label)} \u00b7 ${list.length}</div>
         <div class="po-strip">${list.map(thumb).join('')}</div>
       </div>` : '';
  return stills.length
    ? `<div class="po-strip-wrap">${sec('Group', groupStills)}${sec('Task', taskStills)}</div>`
    : '';
}

/* One collapsible section of the tray. */
function poAccHtml(id, label, count, body){
  const open = POV_OPEN[id] ? ' is-open' : '';
  return `<div class="po-acc${open}" data-acc="${id}">
    <button class="po-acc-hd" onclick="poAccToggle('${id}')" aria-expanded="${POV_OPEN[id] ? 'true' : 'false'}">
      <svg class="po-acc-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5l4 3.5-4 3.5"/></svg>
      <span>${esc(label)}</span>
      ${count ? `<span class="po-acc-n">${esc(count)}</span>` : ''}
    </button>
    <div class="po-acc-body">${body}</div>
  </div>`;
}
/* Toggled by class rather than by re-rendering: a rebuild would restart the
   audio waveform and lose the strip's scroll position. */
function poAccToggle(id){
  POV_OPEN[id] = !POV_OPEN[id];
  const el = document.querySelector('.po-acc[data-acc="' + id + '"]');
  if(el){
    el.classList.toggle('is-open', POV_OPEN[id]);
    const hd = el.querySelector('.po-acc-hd');
    if(hd) hd.setAttribute('aria-expanded', POV_OPEN[id] ? 'true' : 'false');
  }
}

/* The left pane is unused in the tray — the frame and the stills both live
   in the scrolling column now. Kept as the hook the repaint calls so the
   has-stills state stays in step. */
/* In the tray the frame lives in the scrolling column, so the left pane has
   nothing to draw. The photo manager has no tray — it keeps its own stage —
   so there the frame renders here as it always did. Without this split the
   manager showed a black stage beside a video playing in its side panel. */
function _poInManager(){
  /* The tray wins when it is open. Reading only pmVideo/pmPhoto meant a
     stale value left over from an earlier gallery session could send the
     frame to a pane the tray does not use, leaving the tray with no video
     at all. */
  const m = document.getElementById('poModal');
  if(m && m.classList.contains('is-open')) return false;
  return (typeof pmVideo !== 'undefined' && pmVideo !== null)
      || (typeof pmPhoto !== 'undefined' && pmPhoto !== null);
}
function _poRenderVideoLeft(v){
  const stills = stillsForVideo(v.id);
  const m = document.getElementById('poModal');
  if(m) m.classList.toggle('has-stills', stills.length > 0);
  /* The footage goes in the left pane, always. It only rendered there
     inside the manager because the standalone view was a right-hand tray
     with the player stacked above a chat thread; now both open as the
     same two-column panel a photo does, so the hero belongs on the left
     in both and the pane stopped being an empty black rectangle. */
  _poEl('poLeft').innerHTML = `<div class="po-hero-col">${_poHeroMarkup(v, stills)}</div>`;
}

/* The clip's own frames, and that is the whole panel. It used to carry
   the Ask-Kai thread, a composer, a Talk-to-Text button and three
   paragraphs telling you what to type — a working surface, wedged into a
   viewer. What someone opening a clip wants is the footage and what came
   out of it, so the stills are the content and clicking one leaves the
   clip for that frame. */
function _poRenderVideoRight(v){
  const stills = (typeof stillsForVideo === 'function') ? stillsForVideo(v.id) : [];
  const d = _poEl('poDetail');
  if(d){
    /* The gallery's own tile, not a second one. A bespoke square here
       was bigger than every other thumbnail in the app and carried none
       of the hover metadata — the walk, who shot it, how — that the real
       tile has been carrying all along. */
    const tiles = stills.map((p, i) => `<div class="pm-tile pm-tile-open"
        onclick="openGalleryPhotoModal(${p.id})">${_pgdPhotoFigHtml(p, i, '', false)}</div>`).join('');
    /* What the clip is, the same way a photo says what it is: where, when,
       who shot it and how long it runs. The stills follow. */
    const _walk = (v.walk && typeof walkFor === 'function') ? walkFor(v.walk) : null;
    /* Same reading as the photo panel, so a still and its clip never disagree. */
    const _t = v.addedAt || v.at || null;
    const _when = _walk && _walk.date ? _walk.date
                : _t ? new Date(_t).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}) : '—';
    const _by = (v.by && v.by !== 'Field agent') ? v.by : (_walk && _walk.conductor) || v.by || 'Field agent';
    const _walkName = /^progress/.test(v.walk || '') ? 'Progress walk' : v.walk === 'closeout' ? 'Closeout walk' : v.scope ? 'Walkthrough' : 'Initial walk';
    const _src = v.source === 'uploaded' || v.uploaded ? 'Upload from computer' : 'Capture app';
    const _len = (typeof _vidFmtDur === 'function' && v.dur) ? _vidFmtDur(v.dur) : '—';
    const _kaiN = stills.filter(p => p.source === 'video' || p._v2gAt != null || p._vsRel != null).length;
    d.innerHTML = `<div class="po-section po-vinfo-hd">
        <div class="po-header-title">${esc(v.room || 'Walkthrough')}</div>
        <div class="po-header-group">${v.room ? 'Group video' : 'Scope video'} · ${esc(_walkName)}</div>
      </div>
      <div class="po-section">
        <div class="po-section-title">Video info</div>
        <div class="po-grid">
          ${v.room ? `<span class="po-grid-lbl">Group</span><span class="po-grid-val">${esc(v.room)}</span>` : ''}
          <span class="po-grid-lbl">Walk</span><span class="po-grid-val">${esc(_walkName)}</span>
          <span class="po-grid-lbl">Walk date</span><span class="po-grid-val">${esc(_when)}</span>
          <span class="po-grid-lbl">Video by</span><span class="po-grid-val">${esc(_by)}</span>
          <span class="po-grid-lbl">Source</span><span class="po-grid-val">${esc(_src)}</span>
          <span class="po-grid-lbl">File</span><span class="po-grid-val">${esc(v.name || 'Walkthrough video')}</span>
          <span class="po-grid-lbl">Length</span><span class="po-grid-val mono">${esc(_len)}</span>
          <span class="po-grid-lbl">Stills</span><span class="po-grid-val">${stills.length}${_kaiN ? ` · <span class="po-grid-ai">chosen by Kai</span>` : ''}</span>
        </div>
      </div>
      ${typeof vidScopeHtml === 'function' ? vidScopeHtml(v) : ''}
      <div class="po-section po-vstills-sec">
        <div class="po-section-title">Stills ${stills.length}</div>
        ${stills.length
          ? `<div class="po-vstills">${tiles}</div>`
          : '<div class="po-note-none">No stills pulled from this clip yet.</div>'}
      </div>`;
  }
  const _ft = _poEl('poFooter');
  if(_ft){ _ft.innerHTML = ''; _ft.style.display = 'none'; }
}

/* "All photos" wherever a full-size item is open. The manager's own stage
   has this in its header; the standalone lightbox had only a close X, so
   opening a photo from a reel gave no route to the rest of them. Sits ahead
   of the title, which is the group or task name in every branch. */
/* ── One player for every video in the fullsize view ───────────────────
   Playback was wired only for the walkthrough, through v2gScopePlay, and a
   group's clip had a play button that did nothing. This is the same
   transport for all of them: position, duration, play state and mute in one
   place, with the scope case additionally writing V2G.pos so the group
   split's playhead follows.

   The bar stays on screen rather than appearing on hover — how far through
   you are is a thing you read while watching, not something you go looking
   for. */
/* Which tray sections are open. Stills only: they are what a run produced,
   and audio and details below them are reference. */
let POV_OPEN = {audio:false, stills:true, details:false};
let POV = {id:null, pos:0, dur:0, playing:false, muted:false, timer:null, base:0, scope:false};

function povFmt(n){ return Math.floor(n/60) + ':' + String(Math.floor(n%60)).padStart(2,'0'); }

function povLoad(v, startAt){
  clearInterval(POV.timer);
  const g = (!v.scope && v.room && typeof v2gFor === 'function') ? v2gFor(v.room) : null;
  /* One timeline for every clip. A group's footage is not a separate video
     — it is the stretch of the walkthrough that covers that room — so the
     player runs on the whole walkthrough and opening a group seeks to its
     chapter rather than loading a track that starts at zero. That makes
     the bar the same object everywhere: the same seven rooms, in the same
     places, whichever group you came in from.

     startAt arrives relative to the group's own stretch, so it is offset
     onto the shared timeline here. */
  const whole = (!v.scope && g && typeof V2G !== 'undefined' && V2G && V2G.total) ? V2G.total : 0;
  POV = {id:v.id,
         pos: whole ? g.start + Math.max(0, startAt || 0) : Math.max(0, startAt || 0),
         dur: whole || v.dur || (g ? g.dur : 0),
         playing:false, muted:POV.muted, timer:null,
         /* No offset any more: positions are absolute on the shared
            timeline, and base existed only to convert clip-relative ones. */
         base: 0, scope: !!v.scope,
         /* Which stretch belongs to the group this was opened from, so the
            bar can mark it without losing the rest of the walkthrough. */
         room: g ? v.room : null};
  if(typeof V2G !== 'undefined' && V2G) V2G.pos = POV.pos;
}

/* The stretches of a group's footage that produced each task. A clip is not
   one undifferentiated run — it is the reason each row exists, in order —
   so the track is broken where the subject changes, with the task named on
   hover. The walkthrough gets none: its divisions are the groups, and the
   strip under it already shows those. */
function povChapters(){
  if(!POV.dur) return [];
  /* Chaptered by room, at every level. The group player used to chapter a
     clip by the tasks inside it, which meant the bar changed meaning
     depending on where you opened it from. One scheme — the rooms of the
     walkthrough — makes it the same map wherever you are, with the room
     you came in from marked. */
  if(typeof V2G !== 'undefined' && V2G && V2G.groups && V2G.groups.length){
    return V2G.groups.map(g => ({
      a: g.start, b: Math.min(g.start + g.dur, POV.dur), name: g.room, room: g.room
    })).filter(c => c.b > c.a);
  }
  if(POV.scope) return [];
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === POV.id) : null;
  if(!v || !v.room || typeof v2gFor !== 'function') return [];
  const g = v2gFor(v.room);
  if(!g || typeof TASKS === 'undefined') return [];
  const list = TASKS.filter(t => t.room === v.room && t._v2g && t._v2g.at != null)
                    .sort((a,b) => a._v2g.at - b._v2g.at);
  if(!list.length) return [];
  const out = list.map(t => {
    const sp = (typeof v2gTaskSpan === 'function') ? v2gTaskSpan(g, t) : null;
    return sp ? {a: sp.a, b: Math.min(sp.b, POV.dur), name: t.name, code: t.code} : null;
  }).filter(c => c && c.b > c.a);
  if(!out.length) return out;
  /* The first task owns the run-up to it rather than the track opening with
     an unnamed stretch: every segment answers "which task is this", and the
     footage before the first mention is the approach to it. The last runs to
     the end for the same reason. */
  out[0].a = 0;
  out[out.length - 1].b = POV.dur;
  return out;
}

function povBarHtml(){
  const pct = POV.dur ? Math.min(100, POV.pos / POV.dur * 100) : 0;
  const chaps = povChapters();
  const track = chaps.length
    ? `<div class="pov-track is-chaptered${(POV.room && chaps.some(c => c.room === POV.room)) ? ' has-here' : ''}" onmousedown="povScrub(event)">
         ${chaps.map((c, i) => `<span class="pov-seg${(POV.room && c.room === POV.room) ? ' is-here' : ''}" style="left:${c.a / POV.dur * 100}%;width:calc(${(c.b - c.a) / POV.dur * 100}% - 5px)"
             data-a="${c.a}" data-b="${c.b}"
             onmouseenter="povChapIn(${i})" onmouseleave="povChapOut()">
             <!-- Filled at render, not only on the next paint. Opening from a
                  task starts partway in, and an unfilled chapter behind the
                  head said nothing had been played. -->
             <span class="pov-seg-fill" style="width:${Math.max(0, Math.min(1, (POV.pos - c.a) / (c.b - c.a))) * 100}%"></span></span>`).join('')}
         <span class="pov-knob" style="left:${pct}%"></span>
       </div>
       <span class="pov-chap" id="povChap"></span>`
    : `<div class="pov-track" onmousedown="povScrub(event)">
         <span class="pov-fill" style="width:${pct}%"></span>
         <span class="pov-knob" style="left:${pct}%"></span>
       </div>`;
  return `<div class="pov-bar" onclick="event.stopPropagation()">
    ${track}
    <div class="pov-row">
      <button class="pov-btn" id="povPlay" onclick="povToggle()" aria-label="Play or pause">${povPlayIcon()}</button>
      <span class="pov-time" id="povTime">${povFmt(POV.pos)} / ${povFmt(POV.dur)}</span>
      <span class="pov-sp"></span>
      <button class="pov-btn" id="povMute" onclick="povMute()" aria-label="Mute">${povMuteIcon()}</button>
    </div>
  </div>`;
}
function povPlayIcon(){
  return POV.playing
    ? '<svg viewBox="0 0 24 24"><rect x="6.5" y="4.5" width="4" height="15"/><rect x="13.5" y="4.5" width="4" height="15"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M7 4.5l13 7.5-13 7.5z"/></svg>';
}
function povMuteIcon(){
  return POV.muted
    ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.6a4.6 4.6 0 0 1 0 6.8M19 6.2a8 8 0 0 1 0 11.6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
}

function povPaint(){
  const pct = POV.dur ? Math.min(100, POV.pos / POV.dur * 100) : 0;
  const fill = document.querySelector('.pov-fill'); if(fill) fill.style.width = pct + '%';
  document.querySelectorAll('.pov-seg').forEach(seg => {
    const a = parseFloat(seg.dataset.a), b = parseFloat(seg.dataset.b);
    const f = seg.querySelector('.pov-seg-fill');
    if(f) f.style.width = Math.max(0, Math.min(1, (POV.pos - a) / (b - a))) * 100 + '%';
  });
  const knob = document.querySelector('.pov-knob'); if(knob) knob.style.left = pct + '%';
  const time = document.getElementById('povTime');
  if(time) time.textContent = povFmt(POV.pos) + ' / ' + povFmt(POV.dur);
  const btn = document.getElementById('povPlay'); if(btn) btn.innerHTML = povPlayIcon();
  const m = document.getElementById('povMute'); if(m) m.innerHTML = povMuteIcon();
  const hero = document.querySelector('.po-hero-video');
  if(hero) hero.style.background = (typeof v2gShot === 'function')
    ? v2gShot((POV.scope ? '__scope' : 'v' + POV.id) + Math.floor(POV.pos / 9)) : hero.style.background;
  /* The walkthrough drives the group split's head, and both views move the
     reel so the still you are passing lights up. */
  if(POV.scope && typeof V2G !== 'undefined' && V2G){
    V2G.pos = POV.pos;
    const ph = document.getElementById('v2gScopePh');
    if(ph) ph.style.left = (POV.dur ? POV.pos / POV.dur * 100 : 0) + '%';
  }
  /* The reel is no longer driven by the playhead. Lighting a still and
     scrolling to it on every frame fought whatever the person was looking
     at, and the reel is a record of what the run produced rather than a
     readout of where the video is. */
}

function povToggle(force){
  clearInterval(POV.timer);
  POV.playing = (force === true) ? true : (force === false ? false : !POV.playing);
  if(POV.playing && POV.pos >= POV.dur) POV.pos = 0;
  povPaint();
  if(!POV.playing) return;
  POV.timer = setInterval(() => {
    POV.pos += 0.14;
    if(POV.pos >= POV.dur){ POV.pos = POV.dur; povToggle(false); return; }
    povPaint();
  }, 70);
}
function povMute(){ POV.muted = !POV.muted; povPaint(); }

/* Names the stretch you are pointing at, above the track, the way a chapter
   title does. Positioned over the segment rather than following the cursor
   so it does not jitter while you sweep across. */
function povChapIn(i){
  const c = povChapters()[i];
  const el = document.getElementById('povChap');
  if(!c || !el || !c.name) return;
  el.textContent = povFmt(c.a) + '  ' + c.name;
  el.style.left = ((c.a + c.b) / 2 / POV.dur * 100) + '%';
  el.classList.add('on');
}
function povChapOut(){
  const el = document.getElementById('povChap');
  if(el) el.classList.remove('on');
}

function povScrub(e){
  const track = e.currentTarget;
  e.preventDefault(); e.stopPropagation();
  const was = POV.playing;
  if(was){ POV.playing = false; clearInterval(POV.timer); }
  const move = ev => {
    const r = track.getBoundingClientRect();
    POV.pos = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * POV.dur;
    povPaint();
  };
  move(e);
  const up = () => {
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    if(was) povToggle(true);
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
}

/* Scroll the strip to a task's first still and light all of them.
   Deliberately not a route into the task: you are in here to check the
   footage, and being thrown out to a task page loses the video you came to
   look at. Showing you where its stills are answers the question the row
   raises without leaving. */
/* Picking a task moves two things: the strip scrolls its first still to the
   top, and the playhead jumps to that task's chapter. No highlight — two
   things moving at once says which task far more clearly than a border, and
   the yellow border also collided with the accent the playhead-follow uses. */
/* Scroll the editor's reel so a task's first still sits at the left edge.
   The tray no longer holds thumbnails, so "show me these" means the reel
   behind it — which is horizontal, and which is where the stills are big
   enough to read. */
function poScrollReelToTask(code){
  const reels = [...document.querySelectorAll('.pgd-photos')];
  for(const reel of reels){
    const tile = reel.querySelector('.pgd-photo[data-task="' + code + '"]');
    if(!tile) continue;
    const fig = tile.closest('.pgd-photo-fig') || tile;
    const r = reel.getBoundingClientRect(), t = fig.getBoundingClientRect();
    reel.scrollTo({left: Math.max(0, reel.scrollLeft + (t.left - r.left)), behavior:'smooth'});
    return true;
  }
  return false;
}

/* Close the tray and open the same clip in the gallery, where it gets the
   whole left side. The gallery is scoped to where the video lives so its
   crumbs and its grid stay true — the group for a group clip, the scope for
   the walkthrough. */
function poOpenFullSize(id){
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === id) : null;
  if(!v) return;
  if(typeof closePoModal === 'function') closePoModal();
  if(typeof openPhotoManager === 'function'){
    /* The crumbs already open the group gallery by room name, so that is the
       key this takes too. */
    if(v.scope) openPhotoManager('scope');
    else openPhotoManager('group', v.room);
  }
  /* After the manager has built its stage. */
  setTimeout(() => { if(typeof pmOpenVideo === 'function') pmOpenVideo(id); }, 0);
}

/* Back from the gallery to the panel, on the same clip. The X closes; this
   only changes how much room the video is taking. */
let _poShrinkNext = false;
function poShrinkToTray(id){
  /* Coming back from full size should look like the panel shrinking, not
     like a new one sliding in from off-screen — nothing arrived, the same
     thing got smaller. The flag tells openVideoModal which entrance to use. */
  _poShrinkNext = true;
  if(typeof closePhotoManager === 'function') closePhotoManager();
  setTimeout(() => { if(typeof openVideoModal === 'function') openVideoModal(id); }, 0);
}

/* What this video did, task by task. Reads from the video's own ledger, so
   it survives everything that happens to the scope afterwards — this is
   what the clip changed at the time and what was decided about it, not a
   live view of the tasks. Falls back to the plain stills list for the first
   run, where every row is simply a task that now exists. */
function _poBuiltHtml(v, groupRow, rows){
  const log = (typeof V2G_LEDGER !== 'undefined' && V2G_LEDGER[v.id]) || [];
  if(!log.length){
    return (groupRow || '') + (rows ||
      (groupRow ? '' : '<div style="color:var(--t3);font-size:12px;font-style:italic">No tasks drafted from this video yet.</div>'));
  }
  return log.map(e => {
    /* Was → now, only where something was replaced. Created and Updated
       have no "was", so those rows just say what happened. */
    /* Struck-through only where something was actually replaced. A
       duplicate's "was" is the task it may repeat, not a value being
       superseded — striking it read as that task having been removed. */
    const swap = (e.was && e.now)
      ? `<span class="po-built-swap"><s>${esc(e.was)}</s><i>${esc(e.now)}</i></span>`
      : (e.was ? `<span class="po-built-swap"><span class="po-built-of">of ${esc(e.was)}</span></span>`
      : (e.now ? `<span class="po-built-swap"><i>${esc(e.now)}</i></span>` : ''));
    return `<button class="po-vid-task po-built" onclick="poOpenBuiltTask(${e.taskId})"
        title="Open ${esc(e.name)}">
      <span class="po-vid-task-l">
        <span class="po-vid-task-n">${esc(e.name)}</span>
        <span class="po-built-reason">${esc(e.reason)}</span>
        ${swap}
      </span>
      ${e.outcome ? `<span class="po-built-out">${esc(e.outcome)}</span>` : ''}
    </button>`;
  }).join('');
}
/* Selects the task behind the tray. The tray stays open — same behaviour as
   the stills rows, and the whole point is comparing the record against the
   task it describes. */
function poOpenBuiltTask(id){
  if(typeof v2gWalkStop === 'function') v2gWalkStop();
  if(typeof selectTask === 'function') selectTask(id);
}

function poJumpToTaskStills(code, opts){
  /* seek:false when this runs as part of opening the video from a task tile
     — that entry already positioned the head a few seconds ahead of the
     mention, and seeking to the chapter's start would throw it back to the
     top of the stretch. A row click inside the tray does seek. */
  const seek = !(opts && opts.seek === false);
  /* Picking a task by name is you deciding where to look, so it ends the
     tour — otherwise the walk moves you off it a second later and the click
     appears to have done nothing. */
  if(seek && typeof v2gWalkStop === 'function') v2gWalkStop();
  /* The bar carries room chapters now, not one segment per task, so the
     position comes from the task itself. _v2g.at is absolute on the shared
     walkthrough timeline — the same scale both the scope clip and a group
     clip run on — so it needs no conversion. */
  const hit = (typeof TASKS !== 'undefined') ? TASKS.find(x => x.code === code) : null;
  if(seek && POV && POV.dur && hit && hit._v2g && hit._v2g.at != null){
    POV.pos = Math.max(0, Math.min(hit._v2g.at, POV.dur));
    if(typeof povPaint === 'function') povPaint();
  }
  /* Open that task behind the tray, then bring its stills to the left of the
     reel. Selecting the task was the wrong move when this was a full-bleed
     modal — it threw you out of the video you came to look at. With a tray
     the video stays put, so the row can do the obvious thing: show the task
     and its evidence at a size worth looking at. The group reel carries one
     still per task; the task's own reel carries all of them. */
  if(hit && typeof selectTask === 'function') selectTask(hit.id);
  setTimeout(() => poScrollReelToTask(code), 0);
}

function _poBackHtml(scope, key){
  /* It opened the gallery underneath and left the overlay sitting on top
     of it, so from the front it did nothing at all. */
  const go = scope === 'task'  ? `openPhotoManager('task',${key})`
           : scope === 'group' ? `openPhotoManager('group','${String(key).replace(/'/g, "\\'")}')`
           :                      `openPhotoManager('scope')`;
  const call = `closePoModal();${go}`;
  return `<button class="po-back" onclick="${call}">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>All photos
  </button>`;
}

/* The gallery's two actions, acting on the one item you're looking at. The
   footer used to hold a lone trashcan, so deleting was the only thing you
   could do full-size and re-filing a photo meant closing out, finding it in
   the grid, selecting it and using the bar.

   Runs the same functions that bar does — pmAskDelete, pmApplySelectionTo —
   by seeding the selection with the open photo first, so there's one
   implementation of move and copy rather than a second one that drifts. */
function poSelectCurrent(pid){
  if(typeof pmSel === 'undefined') return;
  pmSel = new Set([pid]);
}
/* Both of these set a flag and then redrew the media manager — which is
   the right surface when the stage is inside it, and the wrong one when
   the standalone overlay is what you are looking at. From the overlay the
   state changed and nothing on screen did, so the buttons read as dead. */
function _poFooterRefresh(pid){
  const m = document.getElementById('poModal');
  if(!m || !m.classList.contains('is-open')) return false;
  const ft = m.querySelector('#poFooter');
  if(!ft) return false;
  ft.style.display = '';
  ft.innerHTML = poMediaActionsHtml(pid);
  return true;
}
function poAskDeleteOne(pid){
  poSelectCurrent(pid);
  pmDeleteConfirm = true; pmMenuOpen = false;
  if(_poFooterRefresh(pid)) return;
  if(typeof renderPhotoManager === 'function') renderPhotoManager();
}
function poToggleMoveOne(pid){
  poSelectCurrent(pid);
  pmMenuOpen = !pmMenuOpen; pmDeleteConfirm = false;
  if(_poFooterRefresh(pid)) return;
  if(typeof renderPhotoManager === 'function') renderPhotoManager();
}
function poCancelOne(){
  pmDeleteConfirm = false; pmMenuOpen = false;
  if(typeof pmSel !== 'undefined') pmSel = new Set();
  if(_poFooterRefresh(__poCurrentPid)) return;
  if(typeof renderPhotoManager === 'function') renderPhotoManager();
}

function poMediaActionsHtml(pid){
  if(pid === null || pid === undefined) return '';
  if(typeof pmDeleteConfirm !== 'undefined' && pmDeleteConfirm){
    return `<span class="po-act-warn">Delete this photo?</span>
      <button class="po-btn" onclick="poCancelOne()">Cancel</button>
      <button class="po-btn danger-solid" onclick="pmDeleteSelected();pmBackToGrid()">Delete</button>`;
  }
  const menu = (typeof pmMenuOpen !== 'undefined' && pmMenuOpen)
    ? `<div class="pm-menu po-act-menu" onclick="event.stopPropagation()">
         <div class="pm-menu-hd">
           <span class="pm-seg">
             <button type="button" class="${pmMoveMode === 'move' ? 'on' : ''}" onclick="pmSetMoveMode('move')">Move</button>
             <button type="button" class="${pmMoveMode === 'copy' ? 'on' : ''}" onclick="pmSetMoveMode('copy')">Copy</button>
           </span>
           <div class="pm-menu-lbl">1 photo to</div>
         </div>
         ${_pmTargetsHtml()}
       </div>` : '';
  /* No Move or copy here. Filing a photo is a drag now — onto a rail row
     or a gallery section — and a menu that names the same destinations is
     a second way to do one thing, reachable only from the one place you
     cannot see where you are moving it to. */
  void menu;
  return `<button class="po-btn danger" onclick="poAskDeleteOne(${pid})">Delete</button>`;
}

/* The task's real notes, carrying the same ground and the same internal /
   external mark they have in the editor — a note that reads one way in the
   drawer and another way here is two notes as far as anyone can tell. The
   task description is not a note, so it goes last and says so. */
function _poNotes(task){
  return (task && typeof _taskNotePool === 'function') ? _taskNotePool(task) : [];
}
function _poNotesHtml(task){
  const notes = _poNotes(task);
  const cards = notes.slice(0, 4).map(n => `<div class="po-note-box${n.hidden ? ' is-internal' : ' is-external'}">
      ${esc(n.body || n.text || '')}
      <div class="po-note-meta">${esc(n.who || 'Someone')}${n.role ? ' \u00b7 ' + esc(n.role) : ''} \u00b7 ${n.hidden ? 'Internal' : 'External'}${n.when ? ' \u00b7 ' + esc(n.when) : ''}</div>
    </div>`).join('');
  const desc = (task && task.desc)
    ? `<div class="po-note-box is-desc">${esc(task.desc)}<div class="po-note-meta">Task description</div></div>`
    : '';
  if(!cards && !desc) return '<div class="po-note-none">No notes yet.</div>';
  return cards + desc;
}
function _poRenderRight(photo, task){
  /* Group level. Photo info and the room's notes, and no Task info section:
     there's no task to report, and the fields it would carry (id,
     contractor, labour, materials) describe work this photo isn't attached
     to. Task info stays on task photos and task stills, where it's true. */
  if(!task && photo && photo.kind === 'group'){
    const walk = (photo.walk && typeof walkFor === 'function') ? walkFor(photo.walk) : null;
    const src = photo.source === 'video' ? 'Video image still'
              : photo.source === 'uploaded' ? 'Upload from Computer' : 'Captured on site';
    const when = walk && walk.date ? walk.date
      : (photo.addedAt ? new Date(photo.addedAt).toLocaleDateString('en-US',
          {month:'short', day:'numeric', year:'numeric'}) : '—');
    const vid = (photo.videoId && typeof VIDEOS !== 'undefined')
      ? VIDEOS.find(v => v.id === photo.videoId) : null;
    const notes = (typeof groupNotesForRoom === 'function')
      ? (groupNotesForRoom(photo.room) || []) : [];
    const noteHtml = notes.length
      ? notes.slice(0, 3).map(n => `<div class="po-note-box">${esc(n.body || n.text || '')}
          <div class="po-note-meta">${esc(n.who || '')}${n.when ? ' · ' + esc(n.when) : ''}</div>
        </div>`).join('')
      : '<div style="color:var(--t3);font-size:12px;font-style:italic">No notes yet.</div>';
    _poEl('poDetail').innerHTML = `
      <div class="po-section" style="padding-top:24px">
        ${(typeof pmPhoto === 'undefined' || pmPhoto === null) ? _poBackHtml('group', photo.room) : ''}
        <div class="po-header-title">${esc(photo.room || 'Group')}</div>
        <div class="po-header-group">Group photo</div>
      </div>
      <div class="po-section">
        <div class="po-section-title">Photo info</div>
        <div class="po-grid">
          <span class="po-grid-lbl">Group</span><span class="po-grid-val">${esc(photo.room || '—')}</span>
          <span class="po-grid-lbl">Walk date</span><span class="po-grid-val">${esc(when)}</span>
          <span class="po-grid-lbl">${photo.source === 'video' ? 'Video by' : 'Field user'}</span><span class="po-grid-val">${esc(photo.by || (walk ? walk.conductor : 'Field agent'))}</span>
          <span class="po-grid-lbl">Source</span><span class="po-grid-val">${esc(src)}</span>
          ${photo.source === 'video' ? `<span class="po-grid-lbl">Frame chosen by</span><span class="po-grid-val po-grid-ai">Kai</span>` : ''}
        </div>
      </div>
      ${vid ? `<div class="po-section">
        <div class="po-section-title">Video info</div>
        <div class="po-grid">
          <span class="po-grid-lbl">From</span><span class="po-grid-val">${esc(vid.name || 'Walkthrough video')}</span>
          <span class="po-grid-lbl">Length</span><span class="po-grid-val mono">${(typeof _vidFmtDur === 'function' && vid.dur) ? esc(_vidFmtDur(vid.dur)) : '—'}</span>
        </div>
      </div>` : ''}
      <div class="po-section">
        <div class="po-section-title">Notes</div>
        ${noteHtml}
      </div>`;
    /* A group photo is still a photo — it can be deleted and it can be
       re-filed to a task or another room, same as any other. This was
       passing null and rendering an empty footer. */
    _poEl('poFooter').innerHTML = `${poMediaActionsHtml(photo.id)}`;
    return;
  }
  if(!task){
    _poEl('poDetail').innerHTML = `
      <div class="po-section">
        <div class="po-header-title">Unassigned photo</div>
        <div class="po-grid">
          <span class="po-grid-lbl">Photo ID</span><span class="po-grid-val mono">#${photo.id}</span>
          <span class="po-grid-lbl">Kind</span><span class="po-grid-val">${esc(photo.kind || 'unsorted')}</span>
        </div>
      </div>`;
    _poEl('poFooter').innerHTML = '';
    return;
  }
  const walk = (photo.walk && typeof walkFor === 'function') ? walkFor(photo.walk) : null;
  const room = task.room;
  const roomColor = (typeof ROOM_COLORS !== 'undefined' && ROOM_COLORS[room]) ? ROOM_COLORS[room] : 'var(--midtone)';
  // Status pill — read from STATUS + approved set (same normalisation the sidebar uses).
  const isApproved = approved.has(task.id);
  let statusKey = 'not_started';
  if(task.editRequested) statusKey = 'needs_rework';
  else if(isApproved) statusKey = 'complete';
  else if(STATUS[task.status]) statusKey = task.status;
  const statusMeta = STATUS[statusKey] || STATUS.not_started;
  const statusColor = statusKey === 'complete' ? 'var(--success)'
    : statusKey === 'needs_rework' ? 'var(--error)'
    : statusKey === 'in_progress' ? 'var(--progress,#2E5A87)'
    : 'var(--t2)';
  // Financials
  const laborNum = _parseDollars(task.rate);
  const qtyNum = _parseQtyNum(task.qty);
  const laborTotal = laborNum * qtyNum;
  const matTotal = _parseDollars(task.pcost);
  const taskTotal = _parseDollars(task.cost);
  // Materials list — use taskOptions if available, else primary product only.
  let materials = [];
  if(typeof taskOptions === 'function'){
    const opts = taskOptions(task) || [];
    opts.forEach(o => (o.products || []).forEach(p => {
      if(p && p.product) materials.push({name:p.product, pcost:p.pcost || ''});
    }));
  }
  if(!materials.length && task.product){
    materials.push({name:task.product, pcost:task.pcost || ''});
  }
  const materialsHtml = materials.length
    ? materials.map(m => `
        <span class="po-grid-lbl">${esc(m.name)}</span>
        <span class="po-grid-val mono">${esc(m.pcost || '—')}</span>`).join('')
    : `<span class="po-grid-lbl" style="color:var(--t3);font-style:italic">No materials</span><span></span>`;
  // Synthesized activity feed
  const activity = [];
  if(walk) activity.push({dot:'green', who: walk.conductor || 'Field agent', action: ` captured photo on ${walk.label}`, time: walk.date});
  if(task.gc) activity.push({dot:'blue', who: task.gc, action: ' assigned to task', time: 'Apr 21, 2026'});
  if(isApproved) activity.push({dot:'green', who: 'Admin', action: ' approved the task', time: 'Recently'});
  if(task.editRequested) activity.push({dot:'red', who: 'Admin', action: ' requested edit', time: 'Recently'});
  const activityHtml = activity.map(a => `
    <div class="po-tl-item">
      <div class="po-tl-dot ${a.dot||''}"></div>
      <div class="po-tl-who">${esc(a.who)}<span class="po-tl-action">${esc(a.action)}</span></div>
      <div class="po-tl-time">${esc(a.time)}</div>
    </div>`).join('');
  _poEl('poDetail').innerHTML = `
    <div class="po-section" style="padding-top:24px">
        ${(typeof pmPhoto === 'undefined' || pmPhoto === null) ? _poBackHtml('task', task.id) : ''}
      <div class="po-header-title">${esc(task.name)}</div>
      <div class="po-header-group">${esc(room)}</div>
      <div class="po-header-totalrow">
        <span class="po-header-totalrow-total"><span class="po-header-totalrow-lbl">Task total</span><span class="po-header-totalrow-val">${esc(task.cost || _fmtDollars(taskTotal))}</span></span>
        <a class="po-header-totalrow-edit" href="#" onclick="event.preventDefault();closePoModal();if(typeof selectTask==='function')selectTask(${task.id});">Go to Editor →</a>
      </div>
    </div>
    <div class="po-section">
      <div class="po-section-title">Photo info</div>
      <div class="po-grid">
        <span class="po-grid-lbl">Status</span><span class="po-grid-val"><span class="task-status po-st ${statusMeta.cls}">${esc(statusMeta.label)}</span></span>
        <span class="po-grid-lbl">Walk date</span><span class="po-grid-val mono">${walk ? esc(walk.date) : '—'}</span>
        ${(() => {
          /* Source was synthesized off the photo id — an even id said "Taken
             by Phone" whatever the record actually held, so every video still
             opened at task level claimed a phone took it. Read the record. */
          const isVid = photo.source === 'video';
          const person = photo.by || (walk ? walk.conductor : '—');
          const src = isVid ? 'Video image still'
                    : photo.source === 'uploaded' ? 'Upload from Computer'
                    : (photo.id % 2 === 0) ? 'Taken by Phone' : 'Upload from Computer';
          /* Kai gets a row of its own rather than a chip on the tile. On the
             thumbnail it was a permanent badge on every still, repeated down
             a whole grid, to say something you only need when you're asking
             where one particular frame came from. */
          return `<span class="po-grid-lbl">${isVid ? 'Video by' : 'Field user'}</span><span class="po-grid-val">${esc(person)}</span>
        <span class="po-grid-lbl">Source</span><span class="po-grid-val">${esc(src)}</span>${
          isVid ? `<span class="po-grid-lbl">Frame chosen by</span><span class="po-grid-val po-grid-ai">Kai</span>` : ''}`;
        })()}
      </div>
    </div>
    <div class="po-section">
      <div class="po-section-title">Task info</div>
      <div class="po-grid">
        <span class="po-grid-lbl">Task ID</span><span class="po-grid-val mono">${esc(task.code)}</span>
        <span class="po-grid-lbl">Contractor</span><span class="po-grid-val">${esc(task.gc || 'Unassigned')}</span>
        <span class="po-grid-lbl">Labor <span style="color:var(--t3);font-size:10px">· ${esc(task.qty || '—')} × ${esc(task.rate || '—')}</span></span>
        <span class="po-grid-val mono">${_fmtDollars(laborTotal)}</span>
        ${materialsHtml}
      </div>
    </div>
    <div class="po-section">
      <div class="po-section-title">Notes${_poNotes(task).length ? ' ' + _poNotes(task).length : ''}</div>
      ${_poNotesHtml(task)}
    </div>`;
  /* Draft has nothing to approve. The scope hasn't been submitted, so there
     is no reviewer to send it back to and no decision to record — Approve
     and Request edit belong to the review stages. Delete is the only action
     that means anything on a photo in a scope you're still writing. */
  /* Delete and Move or copy only. Request edit and Approve were task
     decisions reached from a photo — approving the whole line item from one
     of its pictures, which is a bigger action than the surface suggests and
     already lives on the task itself. The footer now acts on the media in
     front of you and nothing else. */
  _poEl('poFooter').innerHTML = `${poMediaActionsHtml(photo.id)}`;
}
/* Everything full-size goes through the media manager's own stage.

   There used to be two: this standalone modal for anything opened from a
   reel or the gallery, and the manager's stage for anything opened inside
   it. They drew the same three panes but not the same page — the manager
   sits under a header carrying the title, count, back and close, and insets
   its panes below it; the standalone ran edge to edge with back and close
   bolted into the right pane. Same photo, two different rooms.

   Rather than rebuild that header a second time and keep the two in step by
   hand, opening from anywhere now enters the manager on the item's own
   context. One layout, because it's one surface. */
function openGalleryPhoto(pid){
  const photo = (PHOTOS || []).find(p => p.id === pid);
  if(!photo){ if(typeof toast === 'function') toast('Photo not found'); return; }
  if(typeof pmCtx !== 'undefined' && pmCtx){
    // Already inside the manager — just change what it's showing.
    pmOpenPhoto(pid);
    return;
  }
  if(photo.kind === 'task' && photo.task){
    const t = (TASKS || []).find(x => x.code === photo.task);
    if(t){ openPhotoManager('task', t.id); pmOpenPhoto(pid); return; }
  }
  if(photo.kind === 'group' && photo.room){
    openPhotoManager('group', photo.room); pmOpenPhoto(pid); return;
  }
  openPhotoManager('scope'); pmOpenPhoto(pid);
}

/* Kept for the strip inside the video view and any path that still wants the
   bare modal. Nothing routes here by default any more. */
function openGalleryPhotoModal(pid){
  poVideoId = null;   // leaving the video view
  { const _m = document.getElementById('poModal'); if(_m){ _m.classList.remove('is-video'); _m.classList.remove('is-tray'); } }
  _poEnsureDom();
  const photo = (PHOTOS || []).find(p => p.id === pid);
  if(!photo){ if(typeof toast === 'function') toast('Photo not found'); return; }
  __poCurrentPid = pid;
  /* Same rule the manager's photo mode follows: a group photo belongs to the
     room, not to a task. Handing it the room's first task showed that task's
     id, contractor, labour and materials beside a photo with no relationship
     to it. */
  const task = photo.kind === 'task' ? TASKS.find(t => t.code === photo.task) : null;
  _poRenderLeft(photo, task);
  _poRenderRight(photo, task);
  const el = document.getElementById('poModal');
  el.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  // Tell shell to dim its global nav so the scrim looks continuous across
  // the iframe boundary.
  try{ window.parent && window.parent.postMessage({type:'kai-photo-overlay', open:true}, '*'); }catch(_){}
}
function toggleGalleryPhotoSel(pid){ if(typeof toast==='function') toast('Selection UI coming next'); }
function openAddGalleryModal(target){
  const label = target.kind==='unsorted' ? 'Unassigned'
    : target.kind==='scope' ? 'Property'
    : (target.kind==='group' ? target.room + ' (group)' : target.room + ' · ' + target.task);
  if(typeof toast==='function') toast('Add photos to ' + label + ' — upload flow next');
}
function toggleGalSection(key){
  mediaCollapsed.has(key) ? mediaCollapsed.delete(key) : mediaCollapsed.add(key);
  renderGallery();
}
function openGroupFromGallery(room){ mediaScope=room; mediaTask=null; renderGallery(); }
function openTaskFromGallery(id){
  const t=TASKS.find(x=>x.id===id); if(!t) return;
  mediaScope=t.room; mediaTask=id; renderGallery();
}
function clearMediaScope(){ mediaScope='all'; mediaTask=null; renderGallery(); }
function renderGallery(){
  const body=document.getElementById('workBody');
  const rooms = mediaScope==='all' ? ROOMS : [mediaScope];
  const single = mediaScope!=='all';
  // Project-wide tallies for the info block at the bottom.
  let capTot=0, upTot=0;
  const allSeeds=[];
  ROOMS.forEach(room=>{
    groupPhotos(room).forEach(p=>allSeeds.push(p.seed));
    TASKS.filter(t=>t.room===room).forEach(t=>photosForTask(t).forEach(p=>allSeeds.push(p.seed)));
  });
  const uAll=unsortedPhotos();
  uAll.forEach(p=>allSeeds.push(p.seed));
  allSeeds.forEach(s=>{ (photoMeta(s).source==='Uploaded')?upTot++:capTot++; });
  const groupCount=ROOMS.length, taskCount=TASKS.length;

  let html='<div class="gal ds-set">';
  if(single){
    const drilledTask = mediaTask ? TASKS.find(t=>t.id===mediaTask) : null;
    const crumb = drilledTask ? `${mediaScope} <span class="bc-sep">/</span> ${drilledTask.name}` : mediaScope;
    html+=`<div class="ds-scopebar">
      <button class="bc-back" onclick="clearMediaScope()">${galBcArrow()} All scope</button>
      <span class="bc-sep">/</span>
      <span class="bc-here">${crumb}</span>
    </div>`;
  }
  // UNSORTED first (only at project-wide view when photos need a home).
  if(!single && uAll.length){
    const collapsed = mediaCollapsed.has('ds:unsorted');
    html+=`<div class="gal-sec">
      <div class="gal-grphead">
        <span class="gal-grpname">Unassigned</span>
        <span class="gal-grpmeta">${uAll.length} ${uAll.length===1?'photo':'photos'} · needs a task</span>
        <span class="gal-grphead-rule"></span>
        <button class="ds-add" onclick="openAddGalleryModal({kind:'unsorted'})">${galPlusSvg()} Add</button>
        <button class="gal-toggle" onclick="toggleGalSection('ds:unsorted')"><span>${collapsed?'See all '+uAll.length+' unassigned':'Collapse Unassigned'}</span> ${collapsed?galArrowDn():galArrowUp()}</button>
      </div>
      ${collapsed?'':`<div class="ds-frame ds-frame-tight"><div class="ds-grid">${uAll.map(drawingPhotoBox).join('')}</div></div>`}
    </div>`;
  }
  const renderSheet=(room)=>{
    const tasks=TASKS.filter(t=>t.room===room);
    if(!tasks.length && !single) return '';
    const gPhotos=groupPhotos(room);
    const total=gPhotos.length + tasks.reduce((n,t)=>n+photosForTask(t).length,0);
    const collapsed=mediaCollapsed.has('ds:'+room);
    let s=`<div class="gal-sec">
      <div class="gal-grphead">
        <span class="gal-grpname${!single?' gal-link':''}"${!single?` onclick="openGroupFromGallery('${room}')"`:''}>${room}</span>
        <span class="gal-grpmeta">${tasks.length} ${tasks.length===1?'task':'tasks'}<span class="sep">·</span>${total} ${total===1?'photo':'photos'}</span>
        <span class="gal-grphead-rule"></span>
        <button class="ds-add" onclick="openAddGalleryModal({kind:'group',room:'${room}'})">${galPlusSvg()} Add</button>
        <button class="gal-toggle" onclick="toggleGalSection('ds:${room}')"><span>${collapsed?'See all '+total+' in '+room:'Collapse '+room}</span> ${collapsed?galArrowDn():galArrowUp()}</button>
      </div>`;
    if(!collapsed){
      if(gPhotos.length){
        s+=`<div class="ds-grpsub">Group photos · ${gPhotos.length}</div>`;
        s+=`<div class="ds-frame ds-frame-tight"><div class="ds-grid">${gPhotos.map(drawingPhotoBox).join('')}</div></div>`;
      }
      tasks.forEach(t=>{
        const tp=photosForTask(t);
        s+=`<div class="ds-taskhead${tp.length?'':' ds-empty'}">
              <div class="ds-taskhead-top">
                <span class="ds-tasklabel gal-link" onclick="openTaskFromGallery(${t.id})">${t.name}</span>
                ${tp.length?`<span class="ds-taskmeta">${tp.length} ${tp.length===1?'photo':'photos'}</span>`:`<span class="ds-emptyflag">No photos</span>`}
                <span class="ds-taskrule"></span>
                <button class="ds-add ds-add-sm" onclick="openAddGalleryModal({kind:'task',room:'${room}',task:'${t.code}'})">${galPlusSvg()} Add</button>
              </div>
              ${t.opt?`<div class="ds-taskopt">${t.opt}</div>`:''}
            </div>`;
        if(tp.length){
          s+=`<div class="ds-frame ds-frame-tight"><div class="ds-grid">${tp.map(drawingPhotoBox).join('')}</div></div>`;
        }
      });
    }
    s+=`</div>`;
    return s;
  };
  rooms.forEach(room=>{ html+=renderSheet(room); });
  if(!single){
    html+=`<div class="ds-titleblock">
      <div class="ds-tb-row">
        <div class="ds-tb-project">
          <span class="ds-tb-label">Project</span>
          <span class="ds-tb-name">3484 South Main St</span>
        </div>
        <div class="ds-tb-cell"><span class="ds-tb-label">Group / Task</span><span class="ds-tb-val">${groupCount} / ${taskCount}</span></div>
        <div class="ds-tb-cell"><span class="ds-tb-label">Captured / Uploaded</span><span class="ds-tb-val">${capTot} / ${upTot}</span></div>
        <div class="ds-tb-cell"><span class="ds-tb-label">Updated</span><span class="ds-tb-val">07 / 01 / 26</span></div>
      </div>
    </div>`;
  }
  html+='</div>';
  body.innerHTML = html;
  return; // Old task-focused rendering below is superseded by the new full-scope view.
}
function _legacyRenderGallery(){
  const body=document.getElementById('workBody');
  const sel=selId?TASKS.find(t=>t.id===selId):null;

  // No task selected → show empty hint pointing to the sidebar
  if(!sel){
    body.innerHTML=`
      <div class="shop-empty">
        <span class="shop-empty-icon"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="0"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-5 4 4 3-3 6 5"/></svg></span>
        <span class="shop-empty-title">Select a task to see its visual context</span>
        <span class="shop-empty-desc">Gallery shows existing-condition photos, room dimensions, walkthrough notes, and what's been picked for sibling tasks : everything you need to make a confident product choice.</span>
      </div>`;
    return;
  }

  const meta = ROOM_META[sel.room] || {dims:':', light:':', notes:[]};
  const photoN = sel.photos||0;
  const roomPhotosN = (typeof roomPhotoCount==='function')?roomPhotoCount(sel.room):Math.min(6, 2+(sel.photos||0));
  const taskPhotos = Array.from({length:photoN}).map((_,i)=>
    `<div class="gal-photo is-static">
      <span class="tag task">Task</span>${svgPhoto()}<span class="cap">${sel.name} · ${i+1}</span>
    </div>`
  ).join('');
  const roomPhotos = Array.from({length:roomPhotosN}).map((_,i)=>
    `<div class="gal-photo is-static">
      <span class="tag">Room</span>${svgPhoto()}<span class="cap">${sel.room} scan ${i+1}</span>
    </div>`
  ).join('');
  // Inspo photos : fake 2-3 if the task has notes
  const inspoN = sel.notes>0 ? 3 : 0;
  const inspoPhotos = Array.from({length:inspoN}).map((_,i)=>
    `<div class="gal-photo" title="Reference attached by designer">
      <span class="tag inspo">Inspo</span>${svgPhoto()}<span class="cap">Reference ${i+1}</span>
    </div>`
  ).join('');

  // Coordinating items : other tasks in the same room
  const siblings = TASKS.filter(t=>t.room===sel.room).map(t=>{
    const isSelf = t.id===sel.id;
    const c = cart[t.id];
    let prod=null, status='pending', cls='pending';
    if(c){ prod=c.product; status='In PO'; cls=''; }
    else if(t.product){ prod={brand:'',name:t.product,unit:t.qty?String(t.qty).replace(/[\d.\s]/g,'').trim()||'ea':'ea'}; status='Pre-selected'; cls=''; }
    return {t, isSelf, prod, status, cls};
  });
  const coord = siblings.map(s=>`
    <div class="gal-coord-item ${s.isSelf?'self':''}" ${s.isSelf?'':`onclick="selId=${s.t.id};renderSidebar();renderWork()"`}>
      <div class="gal-coord-thumb">${svgPhoto()}</div>
      <div class="gal-coord-mid">
        <span class="gal-coord-task">${s.t.name}${s.t.opt?' · '+s.t.opt:''}</span>
        <span class="gal-coord-prod ${s.prod?'':'muted'}">${s.prod?(s.prod.brand?s.prod.brand+' ':'')+s.prod.name:'No product selected yet'}</span>
        <span class="gal-coord-meta">${s.t.cost||''} ${s.t.gc?'· '+s.t.gc:''}</span>
      </div>
      <span class="gal-coord-status ${s.isSelf?'self':s.cls}">${s.isSelf?'This task':s.status}</span>
    </div>
  `).join('');

  const budget = dollars(sel.cost||0);
  const c = cart[sel.id];
  const spent = c ? c.product.price * c.qty : 0;
  const over = budget && spent>budget;

  body.innerHTML = `<div class="gallery">

    <div class="gal-head">
      <div class="gal-head-l">
        <div class="gal-head-eyebrow">${sel.room} · ${sel.code}</div>
        <div class="gal-head-name">${sel.name}</div>
        <div class="gal-head-opt">${sel.opt||''}</div>
        <button class="gal-shop-btn" onclick="setWorkMode('shop')">Shop for this task <svg viewBox="0 0 12 12" fill="none"><path d="M4.5 3l3 3-3 3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <div class="gal-head-r">
        <div class="gal-head-stat"><span class="k">Qty</span><span class="v">${sel.qty||':'}</span></div>
        <div class="gal-head-stat"><span class="k">Budget</span><span class="v ${over?'over':''}">${sel.cost||':'}</span></div>
      </div>
    </div>

    <div class="gal-info">
      <div class="gal-info-cell"><span class="k">Room dims</span><span class="v">${meta.dims}</span></div>
      <div class="gal-info-cell"><span class="k">Light</span><span class="v">${meta.light}</span></div>
      <div class="gal-info-cell"><span class="k">Photos</span><span class="v">${photoN} task · ${roomPhotosN} room</span></div>
      <div class="gal-info-cell"><span class="k">Contractor</span><span class="v">${sel.gc||'Unassigned'}</span></div>
    </div>

    <div class="gal-sec">
      <div class="gal-sec-h">
        <span class="lbl">Existing conditions</span>
        <span class="sub">Photos from the field walkthrough</span>
        <span class="ct">${photoN+roomPhotosN} total</span>
      </div>
      <div class="gal-grid">${taskPhotos}${roomPhotos}</div>
    </div>

    <div class="gal-sec">
      <div class="gal-sec-h">
        <span class="lbl">Coordinating with</span>
        <span class="sub">Other tasks in ${sel.room} : pick products that work together</span>
        <span class="ct">${siblings.length-1} sibling ${siblings.length-1===1?'task':'tasks'}</span>
      </div>
      <div class="gal-coord">${coord}</div>
    </div>

    <div class="gal-sec">
      <div class="gal-sec-h">
        <span class="lbl">Notes & observations</span>
        <span class="sub">From the field walkthrough and designer review</span>
      </div>
      <div class="gal-notes">
        ${sel.desc?`<div class="gal-note"><div class="gal-note-meta"><span class="who">Task description</span></div><div class="gal-note-body">${sel.desc}</div></div>`:''}
        ${meta.notes.map(n=>`<div class="gal-note"><div class="gal-note-meta"><span class="who">${n.who}</span><span>${n.when}</span></div><div class="gal-note-body">${n.body}</div></div>`).join('')}
      </div>
    </div>

    ${inspoN?`<div class="gal-sec">
      <div class="gal-sec-h">
        <span class="lbl">Reference & inspiration</span>
        <span class="sub">Designer-attached visual reference</span>
        <span class="ct">${inspoN} reference${inspoN===1?'':'s'}</span>
      </div>
      <div class="gal-grid">${inspoPhotos}</div>
    </div>`:''}

  </div>`;
}


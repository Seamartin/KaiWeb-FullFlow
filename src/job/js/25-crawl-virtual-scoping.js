/* ══ Ported: AI Assisted Scoping + field-app demo (crawl) ══ */
/* ══ VIRTUAL SCOPING — Step 2 ══════════════════════════════════════════
   The walkthrough and the room map sit side by side above the group reel.
   Tap the video to save the frame on screen; each photo in the room shows
   on the map as a cone where it was taken. Only on the vscope seed. */
const VS = {pos:{}, vidSel:{}, vmenu:false, playing:false, playRoom:null, timer:null, minKey:null, lastRoom:null, cones:true, pop:null, newPid:null};
let VS_PLAN = [
  {room:'Garage',       x:0,  y:0,  w:20, h:22},
  {room:'Kitchen',      x:20, y:0,  w:16, h:16},
  {room:'Living Room',  x:36, y:0,  w:20, h:16},
  {room:null, label:'Hall',   x:20, y:16, w:36, h:5},
  {room:'Bedroom 2',    x:0,  y:22, w:13, h:14},
  {room:'Bathroom',     x:13, y:22, w:7,  h:9},
  {room:null, label:'',       x:13, y:31, w:7,  h:5},
  {room:'Primary Bath', x:20, y:21, w:10, h:15},
  {room:'Primary Bed',  x:30, y:21, w:16, h:15},
  {room:null, label:'Closet', x:46, y:21, w:10, h:15},
];
/* Field-app demo: the plan is built from LiDAR scans as rooms sync. */
const CRAWL_PLAN = [
  {room:'Garage',          x:0,  y:0,  w:20, h:22},
  {room:'Kitchen',         x:20, y:0,  w:13, h:11},
  {room:null, label:'Dining', x:20, y:11, w:13, h:4},
  {room:'Living Room',     x:33, y:0,  w:21, h:15},
  {room:null, label:'Hall',   x:20, y:15, w:34, h:5},
  {room:'Bath 1',          x:20, y:20, w:8,  h:9},
  {room:null, label:'',       x:20, y:29, w:8,  h:4},
  {room:'Bedroom 2',       x:28, y:20, w:12, h:13},
  {room:'Primary Bedroom', x:40, y:20, w:14, h:13},
];
const CRAWL = {on:false, synced:new Set(), missing:new Set(), parts:{}};
function crawlHas(room, kind){ const p = CRAWL.parts[room]; return !!(p && p[kind]); }
function vsBounds(){
  let W = 0, H = 0;
  VS_PLAN.forEach(r => { W = Math.max(W, r.x + r.w); H = Math.max(H, r.y + r.h); });
  return {W, H};
}
function crawlWaiting(room){ return CRAWL.on && !CRAWL.synced.has(room); }
function vsOn(){ return typeof IS_VS_SEED !== 'undefined' && IS_VS_SEED; }
function vsGrp(room){ return (typeof V2G !== 'undefined' && V2G) ? V2G.groups.find(g => g.room === room) : null; }
/* A group can hold several walks. Newest leads; older ones stay one pick
   away in the module header and in the Gallery. */
function vsVids(room){
  /* A group's later initial video that hasn't produced cards (IV) isn't the one the cards come from. */
  return (typeof VIDEOS === 'undefined') ? [] : VIDEOS.filter(v => v.room === room && !(v.thKey && /^iv-/.test(v.thKey))).sort((a, b) => (b.at || 0) - (a.at || 0));
}
function vsVid(room){
  const all = vsVids(room);
  return all.find(v => v.id === VS.vidSel[room]) || all[0] || null;
}
function vsDur(room){ const v = vsVid(room); return v ? (v.dur || 1) : 1; }
function vsPos(room){ const v = vsVid(room); return v ? (VS.pos[v.id] || 0) : 0; }
function vsSetPos(room, n){ const v = vsVid(room); if(v) VS.pos[v.id] = n; }
function vsFrameSeed(room, rel){ const v = vsVid(room); return 600 + (v2gHash(room + (v ? v.id : '') + 'f' + Math.floor(rel / 5)) % 260); }
/* Which clip a photo came from, and where in it. */
function vsPhotoRel(p, room){
  if(p._vsRel != null && p.videoId != null) return {vid: p.videoId, rel: p._vsRel};
  const g = vsGrp(room);
  if(g && p._v2gAt != null && p._v2gAt >= g.start && p._v2gAt <= g.start + g.dur) return {vid: g.vidId, rel: p._v2gAt - g.start};
  return null;
}
function vsDateLbl(v){ return v && v.at ? new Date(v.at).toLocaleDateString('en-US', {month:'short', day:'numeric'}) : ''; }
function vsRoomPhotos(room){ return (PHOTOS || []).filter(p => p.room === room); }

/* A point on the walk around a room: the inside of its walls, clockwise
   from the top-left, facing the wall it is beside. */
function vsWalkPt(r, f){
  const i = Math.min(2.4, r.w / 3, r.h / 3);
  const ix = r.x + i, iy = r.y + i, iw = r.w - 2*i, ih = r.h - 2*i;
  const P = 2 * (iw + ih);
  let d = (((f % 1) + 1) % 1) * P;
  if(d < iw) return {x: ix + d, y: iy, a: -90};
  d -= iw; if(d < ih) return {x: ix + iw, y: iy + d, a: 0};
  d -= ih; if(d < iw) return {x: ix + iw - d, y: iy + ih, a: 90};
  d -= iw; return {x: ix, y: iy + ih - d, a: 180};
}
function vsPhotoPt(p, r, g){
  const at = vsPhotoRel(p, r.room);
  const v = at && (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === at.vid) : null;
  if(at && v && v.dur){
    const pt = vsWalkPt(r, at.rel / v.dur);
    pt.a += ((v2gHash('a' + p.id) % 50) - 25);
    return pt;
  }
  const pt = vsWalkPt(r, (v2gHash('p' + p.id) % 1000) / 1000);
  pt.a += ((v2gHash('b' + p.id) % 70) - 35);
  return pt;
}
function vsConePath(pt, L, half){
  const r = Math.PI / 180;
  const a1 = (pt.a - half) * r, a2 = (pt.a + half) * r;
  const x1 = pt.x + L * Math.cos(a1), y1 = pt.y + L * Math.sin(a1);
  const x2 = pt.x + L * Math.cos(a2), y2 = pt.y + L * Math.sin(a2);
  const f = n => n.toFixed(2);
  return `M${f(pt.x)} ${f(pt.y)} L${f(x1)} ${f(y1)} A${L} ${L} 0 0 1 ${f(x2)} ${f(y2)} Z`;
}

/* ── module ── */
function vsModulesHtml(g){
  if(!vsOn() || (typeof groupBy !== 'undefined' && groupBy !== 'room')) return '';
  const room = g.key;
  if(crawlWaiting(room)) return '';
  const grp = vsGrp(room), vid = vsVid(room);
  if(!grp || (!vid && !CRAWL.on)) return '';
  if(VS.lastRoom !== room){ VS.lastRoom = room; VS.min = {video:false, map:false}; VS.pop = null; VS.vmenu = false; vsStop(); }
  const M = VS.min || (VS.min = {video:false, map:false});
  /* Two modules, side by side: the walkthrough, and the room as scanned. */
  const vidMeta = vid ? ` <span class="sec-mod-count is-static">&bull; ${esc(vid.name)} &bull; ${v2gT(vid.dur)}</span>` : '';
  const video = `<div class="pgd-details-sec vs-sec vs-mod${M.video ? ' is-min' : ''}">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Video${vidMeta}</div>
      <div class="pgd-sec-hd-r">${M.video ? '' : vsPickerHtml(room)}${vsToggleBtnHtml(room, 'video')}</div>
    </div>
    ${M.video ? '' : `<div class="vs-mod-b">
      <div id="vsVid">${vid ? vsVidInner(room) : `<div class="vs-stage vs-novid"><div class="vs-map-empty"><b>Video not synced yet</b><span>It's on the field agent's phone. It shows here when they finish the walk.</span></div></div>`}</div>
      <div id="vsPop">${vsPopHtml()}</div>
    </div>`}
  </div>`;
  const map = `<div class="pgd-details-sec vs-sec vs-mod${M.map ? ' is-min' : ''}">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Kai Scan</div>
      <div class="pgd-sec-hd-r">${vsToggleBtnHtml(room, 'map')}</div>
    </div>
    ${M.map ? '' : `<div class="vs-mod-b"><div class="vs-map" id="vsMap">${vsMapSvg(room)}</div></div>`}
  </div>`;
  return `<div class="vs-pair">${video}${map}</div>`;
}

/* Only when there is more than one walk to choose from. */
function vsPickerHtml(room){
  const all = vsVids(room);
  if(all.length < 2) return '';
  const cur = vsVid(room);
  const chron = all.slice().reverse();
  const n = chron.findIndex(v => v.id === cur.id) + 1;
  const chev = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg>';
  const ck = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5L5 9L9.5 3.5"/></svg>';
  return `<span class="vs-vsel">
    <button class="vs-vsel-btn${VS.vmenu ? ' on' : ''}" onclick="event.stopPropagation();vsMenu()">Video ${n} of ${all.length} &middot; ${esc(vsDateLbl(cur))}${chev}</button>
    ${VS.vmenu ? `<span class="vs-vsel-menu" onclick="event.stopPropagation()">${all.map((v, i) => `
      <button class="vs-vsel-opt${v.id === cur.id ? ' on' : ''}" onclick="vsPickVid('${esc(room)}',${v.id})">
        <span class="ck">${v.id === cur.id ? ck : ''}</span>
        <span class="n">${esc(v.name)}</span>
        <span class="d">${esc(vsDateLbl(v))}${i === 0 ? ' &middot; Latest' : ''}</span>
      </button>`).join('')}</span>` : ''}
  </span>`;
}
function vsMenu(){ VS.vmenu = !VS.vmenu; if(typeof renderAll === 'function') renderAll(); }
function vsPickVid(room, id){ VS.vidSel[room] = id; VS.vmenu = false; VS.pop = null; vsStop(); if(typeof renderAll === 'function') renderAll(); }
/* The module's own minimize arrow. */
function vsToggleBtnHtml(room, which){
  if(!vsOn()) return '';
  const min = !!(VS.min && VS.min[which]);
  const what = which === 'video' ? 'video' : 'Kai Scan';
  return `<button class="vs-min-btn${min ? ' is-min' : ''}" onclick="event.stopPropagation();vsToggleMin('${esc(room)}','${which}')" aria-label="${min ? 'Show' : 'Minimize'} ${what}" title="${min ? 'Show' : 'Minimize'} ${what}">
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5L6 4.5l3 3"/></svg></button>`;
}
function vsVidInner(room){
  const grp = vsGrp(room), vid = vsVid(room);
  if(!grp || !vid) return '';
  const pos = Math.min(vsPos(room), vid.dur);
  const playing = VS.playing && VS.playRoom === room;
  return `<div class="vs-stage${playing ? ' is-playing' : ''}" onclick="event.stopPropagation();vsCapture(event,'${esc(room)}')">
      <span class="vs-stage-i" style="background:${_progPhotoBg(vsFrameSeed(room, pos))}"></span>
      ${vsIsRead(room) ? '<span class="vs-read">Read</span>' : '<span class="vs-read is-busy"><i></i>Reading</span>'}
      <button class="vs-stage-play" onclick="event.stopPropagation();vsPlay('${esc(room)}')" aria-label="${playing ? 'Pause' : 'Play'}">${playing
        ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M8 4.5l12 7.5-12 7.5z"/></svg>'}</button>
      <span class="vs-stage-hint"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5h2.5L5.6 4h4.8l1.1 1.5H14v7H2z"/><circle cx="8" cy="9" r="2.4"/></svg>Tap to save this frame</span>
    </div>`;
}

/* The map frames the current room with a margin of its neighbours, so the
   cones read at a useful size. */
function vsViewBox(room){
  const r = VS_PLAN.find(x => x.room === room);
  if(!r){ const B = vsBounds(); return {x:-1.5, y:-1.5, w:B.W + 3, h:B.H + 3}; }
  const A = 1.55;
  let w = r.w + 12, h = r.h + 10;
  if(w / h < A) w = h * A; else h = w / A;
  let x = r.x + r.w / 2 - w / 2, y = r.y + r.h / 2 - h / 2;
  const clamp = (v, lo, hi) => hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
  const B = vsBounds();
  x = clamp(x, -2, B.W + 2 - w); y = clamp(y, -2, B.H + 2 - h);
  return {x, y, w, h};
}
/* The room as the scan drew it: walls, fixtures, door, dimensions — the
   same drawing the Capture app shows — with the photo cones on top. */
const VS_FIX = {'Kitchen': [
  {x:0, y:0, w:3, h:2.6, t:'Fridge'}, {x:3, y:0, w:4, h:2, t:'Cabinet'}, {x:7, y:0, w:2.6, h:2, t:'Range'}, {x:9.6, y:0, w:3.4, h:2, t:'Cabinet'},
  {x:11, y:2, w:2, h:3.2, t:'Sink'}, {x:11, y:5.2, w:2, h:2.4, t:'DW'}, {x:4.2, y:5, w:4.6, h:2.4, t:'Island'}]};
function vsRoomRect(room){
  const r = VS_PLAN.find(x => x.room === room);
  if(!r) return null;
  /* Kitchen's scan measured 13 x 11; the plan sketch is coarser. */
  const w = (CRAWL.on || room !== 'Kitchen') ? r.w : 13, h = (CRAWL.on || room !== 'Kitchen') ? r.h : 11;
  return {room, x:0, y:0, w, h};
}
function vsMapSvg(room){
  const grp = vsGrp(room);
  const cur = VS_PLAN.find(r => r.room === room);
  if(cur && CRAWL.on && !crawlHas(room, 'lidar')) return `<div class="vs-map-empty"><b>Kai Scan not synced yet</b><span>The floor plan shows here when the field agent finishes the walk.</span></div>`;
  if(!cur) return `<div class="vs-map-empty"><b>No floor plan for this group</b><span>${CRAWL.on ? 'Video only — no Kai Scan was taken here.' : 'No measurements on file.'}</span></div>`;
  const R = vsRoomRect(room), W = R.w, H = R.h;
  const pad = Math.max(1.8, Math.max(W, H) * .12), u = (Math.max(W, H) + pad * 2) / 40;
  let fx = '';
  (VS_FIX[room] || []).forEach(f => {
    fx += `<rect class="vm-fx" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}"/><text class="vm-fxt" x="${f.x + f.w / 2}" y="${f.y + f.h / 2}" font-size="${(1.25 * u).toFixed(2)}">${f.t.toUpperCase()}</text>`;
  });
  const dx = W * .35, dr = Math.min(2.6, W * .2);
  const door = `<path class="vm-door" d="M${dx} ${H} A${dr} ${dr} 0 0 1 ${dx + dr} ${H - dr}"/><line class="vm-door" x1="${dx}" y1="${H}" x2="${dx}" y2="${H - dr}"/>`;
  const dims = `<line class="vm-dim" x1="0" y1="${-pad * .45}" x2="${W}" y2="${-pad * .45}"/><text class="vm-dimt" x="${W / 2}" y="${-pad * .45 - .6 * u}" font-size="${(1.35 * u).toFixed(2)}">${W}′ 0″</text>
    <line class="vm-dim" x1="${W + pad * .45}" y1="0" x2="${W + pad * .45}" y2="${H}"/><text class="vm-dimt" transform="translate(${W + pad * .45 + .6 * u} ${H / 2}) rotate(90)" font-size="${(1.35 * u).toFixed(2)}">${H}′ 0″</text>`;
  let cones = '', head = '';
  /* Photo locations and the walk position come in a much later version. */
  if(false && grp && vsVid(room)){
    cones = vsRoomPhotos(room).map(p => {
      const pt = vsPhotoPt(p, R, grp);
      return `<g class="vs-cone${p.id === VS.newPid ? ' is-new' : ''}" data-pid="${p.id}" onmouseenter="vsHl(${p.id},true)" onmouseleave="vsHl(${p.id},false)" onclick="event.stopPropagation();vsConeClick(${p.id})">
        <path d="${vsConePath(pt, Math.min(W, H) * .16, 20)}"/><circle cx="${pt.x.toFixed(2)}" cy="${pt.y.toFixed(2)}" r="${(.45 * u).toFixed(2)}"/></g>`;
    }).join('');
    head = `<g id="vsHead">${vsHeadSvg(room)}</g>`;
  }
  return `<svg class="vs-plan" viewBox="${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}" preserveAspectRatio="xMidYMid meet" aria-label="${esc(room)} floor plan">
    <rect class="vm-room" x="0" y="0" width="${W}" height="${H}"/>${fx}${door}${dims}${cones}${head}</svg>
    <span class="vs-sqft">${W * H} sqft</span>`;
}
function vsHeadSvg(room){
  const grp = vsGrp(room), R = vsRoomRect(room);
  if(!grp || !R) return '';
  const pt = vsWalkPt(R, vsPos(room) / vsDur(room));
  const u = (Math.max(R.w, R.h) * 1.32) / 40;
  return `<path class="vs-head-cone" d="${vsConePath(pt, Math.min(R.w, R.h) * .3, 28)}"/>
    <circle class="vs-head-o" cx="${pt.x.toFixed(2)}" cy="${pt.y.toFixed(2)}" r="${(1.1 * u).toFixed(2)}"/>
    <circle class="vs-head-i" cx="${pt.x.toFixed(2)}" cy="${pt.y.toFixed(2)}" r="${(.45 * u).toFixed(2)}"/>`;
}

/* ── playback ── */
function vsPaint(room){
  const v = document.getElementById('vsVid');
  if(v) v.innerHTML = vsVidInner(room);
  const h = document.getElementById('vsHead');
  if(h) h.innerHTML = vsHeadSvg(room);
  return !!v;
}
function vsStop(){ VS.playing = false; clearInterval(VS.timer); VS.timer = null; }
function vsPlay(room){
  if(VS.playing && VS.playRoom === room){ vsStop(); vsPaint(room); return; }
  vsStop();
  const grp = vsGrp(room); if(!grp) return;
  const dur = vsDur(room);
  if(vsPos(room) >= dur - 0.5) vsSetPos(room, 0);
  VS.pop = null; vsPaintPop();
  VS.playing = true; VS.playRoom = room;
  VS.timer = setInterval(() => {
    vsSetPos(room, vsPos(room) + 0.25);
    if(vsPos(room) >= dur){ vsSetPos(room, dur); vsStop(); }
    if(!vsPaint(room)) vsStop();
  }, 250);
  vsPaint(room);
}
function vsSeek(e, room){
  const grp = vsGrp(room); if(!grp) return;
  const r = e.currentTarget.getBoundingClientRect();
  vsSetPos(room, Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * vsDur(room));
  vsPaint(room);
}

/* ── save a frame ── */
function vsCapture(e, room){
  const grp = vsGrp(room); if(!grp) return;
  vsStop();
  const stage = e.currentTarget;
  const cell = stage.closest('.vs-cell');
  const sr = stage.getBoundingClientRect(), cr = cell.getBoundingClientRect();
  const W = 248;
  const x = Math.max(12, Math.min(cr.width - W - 12, e.clientX - cr.left - W / 2));
  const y = Math.max(12, Math.min(sr.bottom - cr.top - 40, e.clientY - cr.top + 10));
  VS.pop = {room, rel: vsPos(room), x, y};
  vsPaint(room);
  const s = document.querySelector('.vs-stage');
  if(s){ s.classList.remove('is-flash'); void s.offsetWidth; s.classList.add('is-flash'); }
  vsPaintPop();
}
function vsPopHtml(){
  const p = VS.pop; if(!p) return '';
  const room = p.room;
  const tasks = (typeof TASKS !== 'undefined') ? TASKS.filter(t => t.room === room) : [];
  const vid = vsVid(room);
  return `<div class="vs-pop" style="left:${p.x}px;top:${p.y}px" onclick="event.stopPropagation()">
    <div class="vs-pop-hd">
      <span class="vs-pop-th" style="background:${_progPhotoBg(vsFrameSeed(room, p.rel))}"></span>
      <span class="vs-pop-ttl"><b>Save frame ${v2gT(p.rel)}</b><span>${esc(vid ? vid.name : '')}</span></span>
      <button class="vs-pop-x" onclick="vsPopClose()" aria-label="Cancel"><svg viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>
    </div>
    <div class="vs-pop-lbl">Add to</div>
    <button class="vs-pop-opt" onclick="vsSave(0)"><span class="n">${esc(room)}</span><span class="k">Group</span></button>
    ${tasks.map(t => `<button class="vs-pop-opt" onclick="vsSave(${t.id})"><span class="n">${esc(t.name)}</span><span class="k">Task</span></button>`).join('')}
    ${tasks.length ? '' : '<div class="vs-pop-empty">No tasks in this group yet</div>'}
  </div>`;
}
function vsPaintPop(){ const el = document.getElementById('vsPop'); if(el) el.innerHTML = vsPopHtml(); }
function vsPopClose(){ VS.pop = null; vsPaintPop(); }
function vsSave(taskId){
  const p = VS.pop; if(!p) return;
  const grp = vsGrp(p.room); if(!grp) return;
  const t = taskId ? TASKS.find(x => x.id === taskId) : null;
  const v = vsVid(p.room);
  const id = _pid++;
  PHOTOS.push(Object.assign(
    {id, seed: vsFrameSeed(p.room, p.rel), room: p.room, kind: t ? 'task' : 'group', task: t ? t.code : null,
     walk:'initial', addedAt: Date.now()},
    _v2gProv(grp.start + p.rel, p.room),
    v ? {videoId: v.id, _vsRel: p.rel, _v2gAt: (v.id === grp.vidId ? grp.start + p.rel : p.rel)} : {}));
  VS.pop = null;
  VS.newPid = id;
  if(typeof toast === 'function') toast('Frame saved to ' + (t ? t.name : p.room));
  if(typeof renderAll === 'function') renderAll();
  setTimeout(() => { vsFlashTile(id); }, 30);
  setTimeout(() => { if(VS.newPid === id){ VS.newPid = null; document.querySelectorAll('.vs-cone.is-new,.vs-tick.is-new').forEach(n => n.classList.remove('is-new')); } }, 2400);
}

/* ── map ↔ reel ── */
function vsHl(pid, on){
  document.querySelectorAll(`.pgd-mediasec.has-vs .pgd-photo-fig[data-pid="${pid}"]`).forEach(n => n.classList.toggle('vs-hl', on));
  document.querySelectorAll(`.vs-cone[data-pid="${pid}"]`).forEach(n => n.classList.toggle('is-hl', on));
}
function vsFlashTile(pid){
  const fig = document.querySelector(`.pgd-mediasec.has-vs .pgd-photo-fig[data-pid="${pid}"]`);
  if(!fig) return;
  const strip = fig.closest('.pgd-photos');
  if(strip) strip.scrollTo({left: Math.max(0, fig.offsetLeft - strip.clientWidth / 2 + fig.clientWidth / 2), behavior:'smooth'});
  fig.classList.remove('vs-flash'); void fig.offsetWidth; fig.classList.add('vs-flash');
  setTimeout(() => fig.classList.remove('vs-flash'), 1400);
}
function vsConeClick(pid){
  const p = (PHOTOS || []).find(x => x.id === pid); if(!p) return;
  const grp = vsGrp(p.room);
  const at = vsPhotoRel(p, p.room);
  if(at){
    vsStop();
    if(VS.vidSel[p.room] !== at.vid && vsVid(p.room) && vsVid(p.room).id !== at.vid){ VS.vidSel[p.room] = at.vid; VS.pos[at.vid] = at.rel; if(typeof renderAll === 'function') renderAll(); }
    else { VS.pos[at.vid] = at.rel; vsPaint(p.room); }
  }
  vsFlashTile(pid);
}
function vsToggleMin(room, which){ VS.min = VS.min || {}; VS.min[which] = !VS.min[which]; if(which === 'video'){ VS.pop = null; vsStop(); } if(typeof renderAll === 'function') renderAll(); }
function vsToggleCones(room){ VS.cones = !VS.cones; if(typeof renderAll === 'function') renderAll(); }
document.addEventListener('mouseover', e => {
  const fig = e.target.closest && e.target.closest('.pgd-mediasec.has-vs .pgd-photo-fig');
  if(fig) vsHl(fig.getAttribute('data-pid'), true);
});
document.addEventListener('mouseout', e => {
  const fig = e.target.closest && e.target.closest('.pgd-mediasec.has-vs .pgd-photo-fig');
  if(fig && !fig.contains(e.relatedTarget)) vsHl(fig.getAttribute('data-pid'), false);
});
document.addEventListener('keydown', e => { if(e.key === 'Escape' && VS.pop) vsPopClose(); if(e.key === 'Escape' && VS.vmenu) vsMenu(); });
document.addEventListener('click', e => { if(VS.vmenu && !e.target.closest('.vs-vsel')) vsMenu(); });
document.addEventListener('click', e => { if(VS.pop && !e.target.closest('.vs-pop') && !e.target.closest('.vs-stage')) vsPopClose(); });

/* Footage attached and split, nothing scoped yet. */
function crawlSync(room, quiet, kind, replace){
  if(!CRAWL.on) return;
  const g = vsGrp(room); if(!g) return;
  const kinds = kind ? [kind] : ['lidar', 'video'];
  const P = CRAWL.parts[room] || (CRAWL.parts[room] = {});
  /* A retake replaces: one video per room, so the old clip and its stills go. */
  if(replace && kind && P[kind]){
    P[kind] = false;
    if(kind === 'video'){
      const old = new Set(VIDEOS.filter(v => v.room === room).map(v => v.id));
      for(let i = VIDEOS.length - 1; i >= 0; i--) if(old.has(VIDEOS[i].id)) VIDEOS.splice(i, 1);
      for(let i = PHOTOS.length - 1; i >= 0; i--){ const ph = PHOTOS[i]; if(ph.room === room && ph.kind === 'group' && (old.has(ph.videoId) || ph._v2gAt != null)) PHOTOS.splice(i, 1); }
      g.vidId = null; g.stillsSeeded = false;
      delete VS.drafts[room]; delete VS.chat[room];
    }
  }
  const todo = kinds.filter(k => !P[k]);
  if(!todo.length) return;
  todo.forEach(k => { P[k] = true; });
  CRAWL.synced.add(room); CRAWL.missing.delete(room);
  if(todo.indexOf('video') >= 0){ _crawlVideo(room, g); vsMarkReading(room); }
  /* A sync is announced once it settles: new videos as one count, a scan-only sync as a scan. A retake still says so. */
  if(replace){ if(!quiet && typeof toast === 'function') toast(room + (kind === 'video' ? ' video replaced' : ' scan replaced') + ' from the Capture app'); }
  else todo.forEach(k => mediaToastBump(false, k));
  _crawlLand(room, quiet);
}
function _crawlVideo(room, g){
  const id = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : Date.now();
  VIDEOS.push({id, room, dur: g.dur, walk:'initial', addedAt: Date.now(),
    name: room.toLowerCase().replace(/[^a-z0-9]+/g,'_') + '_video.mp4',
    by: 'Field agent', at: Date.now()});
  g.vidId = id; g.state = 'done';
  if(typeof v2gSeedStills === 'function') v2gSeedStills();
  /* A frame at every moment something was said. */
  vsLines(room).forEach((l, k) => {
    PHOTOS.push(Object.assign(_v2gProv(g.start + l.at, room),
      {id:_pid++, seed: vsFrameSeed(room, l.at), room, kind:'group', task:null, walk:'initial', addedAt: Date.now(), videoId: id, _vsRel: l.at}));
  });
  /* Rooms without a template still get a handful of frames. */
  const have = PHOTOS.filter(p => p.room === room).length;
  for(let k = have; k < 6; k++){
    PHOTOS.push(Object.assign(_v2gProv(g.start + g.dur * (k + 1) / 7, room),
      {id:_pid++, seed: 300 + v2gHash(room + 'c' + k) % 260, room, kind:'group', task:null, walk:'initial', addedAt: Date.now()}));
  }
}
/* A closed group with suggestions opens straight into its AI column. */
function grpHdrClick(key){
  const shut = !!(typeof collapsedGrps !== 'undefined' && collapsedGrps && collapsedGrps.has(key));
  const ai = shut && typeof vsAiSqHtml === 'function' && vsAiSqHtml(key);
  selectGroup(key);
  if(ai && typeof vsChatOpen === 'function') vsChatOpen(key);
}
function _crawlLand(room, quiet){
  /* First room in lands on screen; later ones don't pull you away. */
  const viewingWaiting = (typeof selGroupKey !== 'undefined') && selGroupKey && crawlWaiting(selGroupKey);
  const nothing = (typeof selGroupKey === 'undefined' || !selGroupKey) && (typeof selId === 'undefined' || !selId);
  /* Open the group so its AI square shows, without selecting it: the row stays plain. */
  /* Groups stay closed as their capture lands; the AI square on the header says it's ready. */
  if(!quiet && !VS.aiFirst && vsVid(room)) VS.aiFirst = room;
  if(typeof renderAll === 'function') renderAll();
  _crawlFlash(room);
  /* Suggestions live in the AI column, so it opens with the first clip in. */
  if(VS.chatOpen) setTimeout(vsChatPaint, 0);
  /* The square beside "New task" shows the count; the chat opens when it's clicked. */
}
function _crawlFlash(room){
  return;   // the AI square beside "New task" carries this now; the row stays as it is
  setTimeout(() => {
    document.querySelectorAll('.grp-name').forEach(n => {
      if(n.textContent.trim() === room){ const row = n.closest('.grp-head, .grp-row, [class*="grp"]'); if(row){ row.classList.remove('crawl-flash'); void row.offsetWidth; row.classList.add('crawl-flash'); } }
    });
  }, 40);
}
function crawlState(d){
  (d.missing || []).forEach(r => CRAWL.missing.add(r));
  (d.synced || []).forEach(r => crawlSync(r, true));
  (d.items || []).forEach(it => crawlSync(it.room, true, it.kind));
  if(typeof renderAll === 'function') renderAll();
}
window.addEventListener('message', e => {
  const d = e.data; if(!d || typeof d !== 'object' || !CRAWL.on) return;
  if(d.type === 'crawl-sync') crawlSync(d.room, !!d.quiet, d.kind, !!d.replace);
  if(d.type === 'crawl-state') crawlState(d);
  if(d.type === 'crawl-missing'){ CRAWL.missing.add(d.room); if(typeof renderAll === 'function') renderAll(); }
  if(d.type === 'crawl-progress') crawlProgress(d);
  if(d.type === 'crawl-walk') crawlWalk(d);
  if(d.type === 'crawl-gnote' && typeof USER_NOTES !== 'undefined' && d.task != null){
    const tk = TASKS.find(t => t.id === d.task);
    if(tk) (USER_NOTES['task:' + tk.id] || (USER_NOTES['task:' + tk.id] = [])).unshift({who:'Field agent', role:'Progress capture', when:'just now', _t: Date.now(), body: d.body, hidden: d.hidden !== false, src:{kind:'task', id: tk.id, label: tk.name, group: tk.room}});
    if(typeof renderAll === 'function') renderAll();
  } else if(d.type === 'crawl-gnote' && typeof USER_NOTES !== 'undefined'){
    (USER_NOTES['grp:' + d.room] || (USER_NOTES['grp:' + d.room] = [])).unshift({who:'Field agent', role:'Progress capture', when:'just now', _t: Date.now(), body: d.body, hidden: d.hidden !== false, src:{kind:'group', label: d.room}});
    if(typeof renderAll === 'function') renderAll();
  }
});
/* A progress update from the phone: the task's status, the video and
   photos taken for it on this walk, and the note, if any. */
const CRAWL_ST = {in_progress:'In progress', needs_rework:'Rework', complete:'Complete'};
function crawlProgress(d){
  const t = TASKS.find(x => x.id === d.id); if(!t) return;
  if(CRAWL_ST[d.status]) t.status = d.status;
  const room = t.room, now = Date.now();
  const secs = d.video ? (parseInt(String(d.video).split(':')[0], 10) * 60 + parseInt(String(d.video).split(':')[1], 10)) || 20 : 0;
  if(secs){
    const vid = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : now;
    VIDEOS.push({id: vid, room, dur: secs, addedAt: now, walk:'progress_1', task: t.code, name: room.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + t.code.toLowerCase() + '_progress.mp4', by:'Field agent', at: now});
    [Math.round(secs * .3), Math.round(secs * .7)].forEach((rel, k) => PHOTOS.push({id:_pid++, seed: 300 + v2gHash(t.code + 'pv' + k + now) % 260, room, kind:'task', task: t.code, walk:'progress_1', addedAt: now, by:'Field agent', source:'video', videoId: vid, _vsRel: rel}));
  }
  for(let k = 0; k < (d.photos || 0); k++) PHOTOS.push({id:_pid++, seed: 300 + v2gHash(t.code + 'pp' + k + now) % 260, room, kind:'task', task: t.code, walk:'progress_1', addedAt: now, by:'Field agent'});
  if(typeof USER_NOTES !== 'undefined'){
    const media = [secs ? '1 video' : '', d.photos ? d.photos + (d.photos === 1 ? ' photo' : ' photos') : ''].filter(Boolean).join(' and ');
    (USER_NOTES['task:' + t.id] || (USER_NOTES['task:' + t.id] = [])).unshift({who:'Field agent', role:'Progress walk · ' + (CRAWL_ST[d.status] || ''), when:'just now', _t: now,
      body: d.note ? d.note : d.heard ? '“' + d.heard + '”' : 'Marked ' + (CRAWL_ST[d.status] || '').toLowerCase() + (media ? ' with ' + media : '') + '.', src:{kind:'task', id:t.id, label:t.name, group:room}});
  }
  if(typeof selectGroup === 'function' && (typeof selGroupKey === 'undefined' || selGroupKey !== room)) selectGroup(room);
  else if(typeof renderAll === 'function') renderAll();
  if(typeof toast === 'function') toast(t.name + ' · ' + (CRAWL_ST[d.status] || 'Updated') + ' from the Capture app');
  _crawlFlash(room);
}
/* Progress and closeout start from the approved scope: every room's walk
   synced and read, and every task Kai heard on it in the scope with its
   option, line items, price and photos. */

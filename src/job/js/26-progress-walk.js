/* ══ Progress walk: Kai reads each group's video ══════════════════════
   The crew records a group and talks through its tasks. Once the video is
   uploaded Kai reads it, and everything it finds comes back as a
   suggestion for the PM: routine updates (statuses, stills, notes) as one
   card to apply in a tap, and anything that could change the approved
   scope flagged as a possible change order. */
const PW_SAY = {
  'Kitchen': {dur:72, lines:[
    {at:9,  say:'Sink’s set and the faucet’s in. Supply lines go on tomorrow.', task:/^Sink and faucet/, status:'in_progress'},
    {at:21, say:'Countertops are in and the seams are sealed. Those are done.', task:/^Countertops/, status:'complete'},
    {at:27, say:'Stonewright can’t come back for the backsplash, so Apex is going to tile it.', task:/^Countertops/,
      co:{kind:'Contractor', field:'gc', to:'Apex Carpentry'}},
    {at:35, say:'Primer’s peeling on two of the lower cabinet doors. Those need to be redone.', task:/^Cabinet refinish/, status:'needs_rework'},
    {at:44, say:'Owner wants matte black pulls instead of the brushed nickel.', task:/^Cabinet refinish/,
      co:{kind:'Product', field:'product', to:'Rust-Oleum Cabinet Transformations Kit + 24 matte black pulls', delta:96, fromLbl:'Brushed nickel pulls', toLbl:'Matte black pulls (24)'}},
    {at:52, say:'Crown goes up next week, and it’s more like twenty-six feet, not twenty.', task:/^Install crown molding/,
      co:{kind:'Quantity', field:'qty', to:'26 LF', delta:84}},
    {at:61, say:'Pulled the old dishwasher to get at the sink, and the subfloor under it is soft. That needs patching.',
      unknown:{n:'Subfloor repair under dishwasher', opt:'Repair : cut out and replace subfloor, 3 x 4 ft', gc:'Apex Carpentry', qty:'12 sf', rate:'$32', cost:'$384', product:'3/4 in. plywood subfloor'}}
  ]},
  'Bath 1': {dur:46, lines:[
    {at:5,  say:'Bath one. New vanity’s in and the top is set. That one’s complete.', task:/^Vanity/, status:'complete'},
    {at:17, say:'Toilet’s still running. The fill valve is back-ordered until Monday.', task:/^Toilet fill valve/, status:'in_progress',
      delay:'Fill valve back-ordered until Monday'},
    {at:30, say:'Does the owner want the mirror replaced too? We need to know before we patch that wall.', question:true}
  ]}
};
const PW = {};   // room → {state:'reading'|'read', vid, items:[]}
let _pwItem = 1;
const PW_ST = {not_started:'Not started', in_progress:'In progress', needs_rework:'Rework', complete:'Complete'};
function pwT(n){ n = Math.max(0, Math.floor(n || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); }
function pwSeed(room, at, k){ return 300 + v2gHash(room + 'pw' + at + 'k' + k) % 260; }
function pwStills(room, at){ return [Math.max(1, at - 3), at, at + 3].map((t, k) => ({t, seed: pwSeed(room, at, k)})); }
function pwTask(room, re){ return TASKS.find(t => t.room === room && re.test(t.name)); }
function pwMoney(n){ return '$' + Math.round(n).toLocaleString('en-US'); }
function pwNum(v){ return parseFloat(String(v || '0').replace(/[^0-9.-]/g, '')) || 0; }

/* Videos from the phone live in the Media tab now. A sync drops several at
   once, so they're counted and announced in one toast after the last lands,
   rather than one toast per group. */
let _mtN = 0, _mtS = 0, _mtT = null, _mtProg = false;
function mediaToastBump(prog, kind){
  if(kind === 'lidar') _mtS++; else _mtN++;
  _mtProg = _mtProg || !!prog; clearTimeout(_mtT);
  _mtT = setTimeout(() => {
    const n = _mtN, s = _mtS;
    const msg = n ? n + (n === 1 ? ' video' : ' videos') + ' added to Media' + (_mtProg ? ' · Kai is reading ' + (n === 1 ? 'it' : 'them') : '')
                  : s + (s === 1 ? ' Kai Scan' : ' Kai Scans') + ' synced from the Capture app';
    if(typeof toast === 'function') toast(msg);
    _mtN = 0; _mtS = 0; _mtProg = false;
  }, 900);
}
/* The videos arrive: one per group. */
function crawlWalk(d){
  (d.groups || []).forEach(g => {
    const room = g.room, script = PW_SAY[room];
    const secs = script ? script.dur : (g.dur || 40), now = Date.now();
    const vid = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : now + room.length;
    if(typeof thSeed === 'function') thSeed();
    VIDEOS.push({id: vid, room, dur: secs, addedAt: now, walk:'progress_now', name: (typeof thImg === 'function' ? thImg(room, 2) : room + '.mp4'), by: (typeof TH_ME !== 'undefined' ? TH_ME : 'Field agent'), at: now});
    VS.vidSel[room] = vid;
    VS.readAt[vid] = now + 2600;
    PW[room] = {state:'reading', vid, dur: secs, items:[]};
    setTimeout(() => pwRead(room), 2800);
    mediaToastBump(true, 'video');
  });
  const first = (d.groups || [])[0];
  /* Groups don't open themselves when a video lands; the row's New tag says
     it's there. For the demo, the Kitchen is the one left open. */
  if(typeof collapsedGrps !== 'undefined' && collapsedGrps && (d.groups || []).some(g => g.room === 'Kitchen')){
    (typeof ROOMS !== 'undefined' ? ROOMS : []).forEach(r => collapsedGrps.add(String(r)));
    collapsedGrps.delete('Kitchen');
  }

  if(first && !VS.aiFirst) VS.aiFirst = first.room;

  if(typeof renderAll === 'function') renderAll();
  if(VS.chatOpen) vsChatPaint();
}
/* What Kai found, turned into suggestions — one per task, reviewed one at a
   time like the initial walk. Each task card bundles everything the crew
   said about it: a status change, the stills, a note, and anything that
   would change the approved scope (contractor, product, quantity), which is
   flagged as a change order. Work Kai can't match to a task, delays and
   questions from the field come through the same queue. */
const PW_GEN = [
  [/paint/i,            'in_progress',  'Walls and ceiling have their first coat. Trim and doors are next.'],
  [/fan/i,              'complete',     'Ceiling fan’s hung and running off the wall switch. That one’s done.'],
  [/smoke|detector/i,   'complete',     'Smoke and CO detectors are all in, and they all test fine.'],
  [/outlet|switch/i,    'in_progress',  'About half the outlet covers are swapped. The rest go on tomorrow.'],
  [/floor/i,            'in_progress',  'Flooring’s about half down. We finish the hallway side Thursday.'],
  [/light|fixture/i,    'complete',     'New light’s up and working.'],
  [/door/i,             'needs_rework', 'The door rubs at the top. It has to come off and get planed.'],
  [/window|blind|screen/i,'complete',   'Blinds and screens are in.'],
  [/hood/i,             'in_progress',  'Range hood’s mounted. Still need to run the duct out.'],
  [/tub|shower|caulk/i, 'needs_rework', 'The caulk around the tub already split. It needs to be redone.'],
  [/gutter|roof/i,      'in_progress',  'Gutter’s back up on the front. Back side is tomorrow.']
];
function pwShort(n){ return String(n || '').split(/,| including | with /)[0].trim().toLowerCase(); }
/* A room without a scripted walk still gets a full read: every task the crew
   would plausibly talk through, with what they'd say about it. */
function pwScript(room, dur){
  if(PW_SAY[room]) return PW_SAY[room];
  const ts = TASKS.filter(t => t.room === room);
  const said = ts.length >= 4 ? ts.slice(0, ts.length - 1) : ts;
  const lines = [];
  said.forEach((t, i) => {
    const g = PW_GEN.find(x => x[0].test(t.name));
    const at = Math.max(3, Math.round((dur || 40) * (i + 1) / (said.length + 1)));
    const re = new RegExp('^' + t.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    lines.push({at, task: re, status: g ? g[1] : 'in_progress', say: g ? g[2] : 'Started on the ' + pwShort(t.name) + '. Should wrap up this week.'});
    if(/paint/i.test(t.name)){
      lines.push({at: at + 6, task: re, say: 'Owner switched the walls to Urbane Bronze. A color that dark needs a third coat.',
        co:{kind:'Product', field:'product', to:'Sherwin-Williams Urbane Bronze, 3 coats', fromLbl: t.product || 'Original color, 2 coats', toLbl:'Urbane Bronze, 3 coats', delta: Math.max(60, Math.round(pwNum(t.cost) * .15 / 10) * 10)}});
    }
  });
  return {dur, lines};
}
/* Stills Kai pulled from the progress video, as frames of that video. */
function pwFrames(room, W, at){
  return pwStills(room, at).map(st => {
    const p = {id:_pid++, seed: st.seed, room, kind:'group', task:null, walk:'progress_1', addedAt: Date.now(), by:'Field agent', source:'video', videoId: W.vid, _vsRel: st.t};
    PHOTOS.push(p); return p.id;
  });
}
function pwRead(room){
  const W = PW[room]; if(!W) return;
  const script = pwScript(room, W.dur), byTask = {}, items = [];
  script.lines.forEach(l => {
    const t = l.task ? pwTask(room, l.task) : null;
    if(t){
      let it = byTask[t.id];
      if(!it){
        const ids = pwFrames(room, W, l.at), sel = {}; ids.forEach(id => { sel[id] = true; });
        it = byTask[t.id] = {id:_pwItem++, type:'task', taskId: t.id, at: l.at, quotes: [], ids, sel, rows: []};
      }
      it.quotes.push({at: l.at, say: l.say, on: true});
      if(l.status && l.status !== t.status) it.rows.unshift({k:'status', from: t.status || 'not_started', to: l.status, on: true});
      if(l.co){
        const c = l.co, from = c.field === 'gc' ? t.gc : c.field === 'qty' ? t.qty : (c.fromLbl || t.product);
        it.rows.push({k:'co', kind: c.kind, field: c.field, to: c.to, fromLbl: c.fromLbl || from || '—', toLbl: c.toLbl || c.to, delta: c.delta || 0, on: true});
      }
      if(l.delay) it.rows.push({k:'delay', text: l.delay, on: true});
    }
    if(l.unknown) items.push({id:_pwItem++, type:'unknown', at: l.at, say: l.say, sug: l.unknown, pick: null, stills: pwStills(room, l.at)});
    if(l.question) items.push({id:_pwItem++, type:'question', at: l.at, say: l.say, reply: null, open: false});
  });
  Object.values(byTask).forEach(it => items.push(it));
  items.sort((a, b) => a.at - b.at);
  const heard = new Set(Object.keys(byTask).map(Number));
  W.quiet = TASKS.filter(t => t.room === room && !heard.has(t.id)).map(t => t.id);
  W.items = items; W.state = 'read';
  if(typeof renderAll === 'function') renderAll();
  if(VS.chatOpen) vsChatPaint();
  pwTellPhone(room, []);
}
/* The number on the square: tasks Kai suggests updating (or adding). */
function pwOpen(room){ const W = PW[room]; return W ? W.items.filter(it => !it.done && (it.type === 'task' || it.type === 'unknown' || it.type === 'old')).length : 0; }
function pwOpenAll(room){ const W = PW[room]; return W ? W.items.filter(it => !it.done).length : 0; }
function pwTellPhone(room, updates){
  try{ window.parent.postMessage({type:'crawl-walk-result', room, updates, review: pwOpen(room)}, '*'); }catch(e){}
}
function pwFind(room, id){ const W = PW[room]; return W ? W.items.find(x => x.id === id) : null; }
function pwRefresh(){ if(typeof renderAll === 'function') renderAll(); if(VS.chatOpen) vsChatPaint(); }
function pwAttach(room, t, stills, vid){
  const now = Date.now();
  stills.forEach(s => PHOTOS.push({id:_pid++, seed: s.seed, room, kind:'task', task: t.code, walk:'progress_1', addedAt: now, by:'Field agent', source:'video', videoId: vid, _vsRel: s.t}));
}
function pwNote(t, body, at){
  if(typeof USER_NOTES === 'undefined') return;
  (USER_NOTES['task:' + t.id] || (USER_NOTES['task:' + t.id] = [])).unshift({who:'Field agent', role:'Progress walk · heard at ' + pwT(at), when:'just now', _t: Date.now(), body, src:{kind:'task', id:t.id, label:t.name, group:t.room}});
}

/* ── actions ── */
function pwRowToggle(room, id, k){ const it = pwFind(room, id); if(!it) return; it.rows[k].on = !it.rows[k].on; vsChatPaint(); }
function pwApply(room, id){
  const it = pwFind(room, id), W = PW[room]; if(!it) return;
  const t = TASKS.find(x => x.id === it.taskId); if(!t) return;
  fvDrop(); VS.zoom = null;
  const on = it.rows.filter(r => r.on), ups = [], did = [];
  const phs = it.ids.filter(id => it.sel[id]), qs = it.quotes.filter(q => q.on), now = Date.now();
  phs.forEach(id => { const ph = PHOTOS.find(x => x.id === id); if(ph) PHOTOS.push(Object.assign({}, ph, {id:_pid++, kind:'task', task: t.code, addedAt: now})); });
  qs.slice().reverse().forEach(q => pwNote(t, '“' + q.say + '”', q.at));
  on.forEach(r => {
    if(r.k === 'status'){ t.status = r.to; ups.push({id: t.id, status: r.to}); did.push(PW_ST[r.to]); }
    if(r.k === 'delay'){ pwNote(t, 'Delay: ' + r.text + '.', it.at); did.push('delay noted'); }
    if(r.k === 'co'){
      if(r.field === 'gc') t.gc = r.to;
      if(r.field === 'qty') t.qty = r.to;
      if(r.field === 'product') t.product = r.to;
      if(r.delta) t.cost = pwMoney(pwNum(t.cost) + r.delta);
      did.push(r.kind.toLowerCase() + ' change');
    }
  });
  if(phs.length) did.push(phs.length + (phs.length === 1 ? ' photo' : ' photos'));
  if(qs.length) did.push(qs.length + (qs.length === 1 ? ' note' : ' notes'));
  it.done = on.some(r => r.k === 'co') ? 'co' : 'updated'; it.summary = did.join(' · ');
  if(typeof toast === 'function') toast(t.name + (it.done === 'co' ? ' · updated and added to the change order' : ' · updated from the progress walk'));
  pwRefresh(); pwTellPhone(room, ups);
}
function pwNoteToggle(room, id, j){ const it = pwFind(room, id); if(!it || !it.quotes[j]) return; it.quotes[j].on = !it.quotes[j].on; vsChatPaint(); }
function pwTogglePh(room, id, pid){ const it = pwFind(room, id); if(!it || !it.sel) return; it.sel[pid] = !it.sel[pid]; vsChatPaint(); }
function pwFindOpen(room, id){ const it = pwFind(room, id); if(!it) return; fvOpen({kind:'pw', room, id, what: pwTitle(it)}, '', it.at); }
/* Larger view, same as the initial walk's. */
function pwZoom(room, id, pid){ VS.zoom = {room, id: pid, pw: id}; arZoomPaint(); }
function pwZoomStep(d){ const z = VS.zoom; if(!z) return; const it = pwFind(z.room, z.pw); if(!it || !it.ids.length) return arZoomClose(); const k = it.ids.indexOf(z.id); z.id = it.ids[(k + d + it.ids.length) % it.ids.length]; arZoomPaint(); }
function pwZoomKeep(){ const z = VS.zoom; if(!z) return; pwTogglePh(z.room, z.pw, z.id); arZoomPaint(); }
function pwZoomDel(){
  const z = VS.zoom; if(!z) return; const it = pwFind(z.room, z.pw); if(!it) return;
  const k = it.ids.indexOf(z.id); it.ids.splice(k, 1); delete it.sel[z.id];
  if(!it.ids.length) VS.zoom = null; else z.id = it.ids[Math.min(k, it.ids.length - 1)];
  if(typeof toast === 'function') toast('Photo removed');
  vsChatPaint();
}
function pwZoomPaint(){
  const a = document.getElementById('vsChat'); if(!a) return;
  let el = a.querySelector('.ar-zoom'); const z = VS.zoom;
  const it = z && pwFind(z.room, z.pw), p = z && PHOTOS.find(x => x.id === z.id);
  if(!it || !p){ VS.zoom = null; if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.className = 'ar-zoom'; a.appendChild(el); }
  const at = vsPhotoRel(p, z.room), on = !!it.sel[z.id], k = it.ids.indexOf(z.id);
  el.innerHTML = `<div class="ar-zoom-hd"><span>${esc(pwTitle(it))} · ${k + 1} of ${it.ids.length}</span><button class="vc-x" onclick="event.stopPropagation();arZoomClose()" aria-label="Close"><svg viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button></div>
    <div class="ar-zoom-img" style="background:${_photoBg(p, 0)}">${at ? `<span class="ar-th-at">${v2gT(at.rel)}</span>` : ''}
      <button class="ar-zoom-nav is-l" onclick="event.stopPropagation();pwZoomStep(-1)" aria-label="Previous photo"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M12 4l-6 6 6 6"/></svg></button>
      <button class="ar-zoom-nav is-r" onclick="event.stopPropagation();pwZoomStep(1)" aria-label="Next photo"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M8 4l6 6-6 6"/></svg></button></div>
    <div class="ar-zoom-acts"><button class="ar-li${on ? ' on' : ''} ar-zoom-sel" onclick="event.stopPropagation();pwZoomKeep()"><span class="ar-box">${on ? AR_CK : ''}</span><span class="ar-li-t"><b>Selected for this task</b></span></button><button class="ar-zoom-del" onclick="event.stopPropagation();pwZoomDel()">Remove photo</button></div>`;
}
function pwDismiss(room, id){ fvDrop(); VS.zoom = null; const it = pwFind(room, id); if(!it) return; it.done = 'skipped'; pwRefresh(); pwTellPhone(room, []); }
function pwReopen(room, id){ fvDrop(); VS.zoom = null; const it = pwFind(room, id); if(!it || it.done !== 'skipped') return; it.done = null; pwRefresh(); }
function pwPick(room, id, v){ const it = pwFind(room, id); if(!it) return; it.pick = v; vsChatPaint(); }
function pwNsSet(room, id, k, v){
  const it = pwFind(room, id); if(!it) return;
  if(k === 'name') it.nsName = v; else if(k === 'price') it.nsPrice = v; else it.nsOpt = v;
  const go = document.querySelector('#vsChat .pw-card .ar-go'); if(go) go.disabled = !(String(it.nsName != null ? it.nsName : it.sug.n).trim() && _arNum(it.nsPrice) > 0);
  if(k === 'price'){ const l = document.querySelector('#vsChat .pw-card .ar-pr-lg'); if(l) l.classList.toggle('is-need', !(_arNum(v) > 0)); }
}
function pwUnknownConfirm(room, id){
  const it = pwFind(room, id), W = PW[room]; if(!it || it.pick == null) return;
  if(it.pick === 'ns'){
    const name = String(it.nsName != null ? it.nsName : it.sug.n).trim(); if(!name) return;
    const opt = String(it.nsOpt || '').trim() || 'Non-standard', price = _arNum(it.nsPrice); if(!(price > 0)) return;
    const tid = vsMakeTask(room, {n: name, at: it.at, opt, say: it.say, quiet: true, photoIds: [], fromVid: W.vid, tpl: {gc:'', product:'Parts and labor', qty:'1 ea', rate: _arMoney(price), cost: _arMoney(price)}});
    const t = TASKS.find(x => x.id === tid);
    if(t){ t.status = 'not_started'; t.nonStandard = true; pwAttach(room, t, it.stills, W.vid); if(typeof __CO_ADDED !== 'undefined') __CO_ADDED.add(t.id); }
    it.done = 'new'; it.newId = tid; it.sug = Object.assign({}, it.sug, {n: name, cost: _arMoney(price)});
    if(typeof toast === 'function') toast(name + ' added as a non-standard task · change order');
    pwRefresh(); pwTellPhone(room, []); return;
  }
  if(it.pick === 'new'){
    const s = it.sug;
    const tid = vsMakeTask(room, {n: s.n, at: it.at, opt: s.opt, say: it.say, quiet: true, photoIds: [], fromVid: W.vid,
      tpl: {gc: s.gc, product: s.product, qty: s.qty, rate: s.rate, cost: s.cost}});
    const t = TASKS.find(x => x.id === tid);
    if(t){ t.status = 'not_started'; pwAttach(room, t, it.stills, W.vid); if(typeof __CO_ADDED !== 'undefined') __CO_ADDED.add(t.id); }
    it.done = 'new'; it.newId = tid;
    if(typeof toast === 'function') toast(s.n + ' added as a new task · change order');
  } else {
    const t = TASKS.find(x => x.id === +it.pick); if(!t) return;
    pwAttach(room, t, it.stills, W.vid); pwNote(t, '“' + it.say + '”', it.at);
    it.done = 'matched'; it.matchId = t.id;
    if(typeof toast === 'function') toast('Added to ' + t.name);
  }
  pwRefresh(); pwTellPhone(room, []);
}
function pwReplyOpen(room, id){ const it = pwFind(room, id); if(!it) return; it.open = true; vsChatPaint(); setTimeout(() => { const ta = document.getElementById('pwReply' + id); if(ta) ta.focus(); }, 30); }
function pwReplySend(room, id){
  const it = pwFind(room, id); if(!it) return;
  const ta = document.getElementById('pwReply' + id), v = ta ? ta.value.trim() : '';
  if(!v) return;
  it.reply = v; it.done = 'replied';
  if(typeof toast === 'function') toast('Reply sent to the crew in the Capture app');
  pwRefresh(); pwTellPhone(room, []);
}

/* ── the column ── */
function pwStillsHtml(stills){ return `<div class="pw-sts">${stills.map(s => `<span class="pw-st" style="background:${_progPhotoBg(s.seed)}"><i>${pwT(s.t)}</i></span>`).join('')}</div>`; }
function pwQuote(room, q){ return `<div class="ar-q"><span class="ar-q-hd">Kai heard at <button class="vs-ts" onclick="event.stopPropagation();vsSeekTo('${esc(room)}',${q.at})">${pwT(q.at)}</button></span><p>“${esc(q.say)}”</p></div>`; }
function pwChip(st){ const c = {not_started:'s-notstarted', in_progress:'s-inprogress', needs_rework:'s-rework', complete:'s-complete'}[st] || 's-notstarted'; return `<span class="task-status ${c}">${PW_ST[st] || st}</span>`; }
function pwTitle(it){
  if(it.type === 'task'){ const t = TASKS.find(x => x.id === it.taskId); return t ? t.name : 'Task'; }
  if(it.type === 'old') return it.sug.n;
  if(it.type === 'unknown') return it.done === 'matched' ? ((TASKS.find(x => x.id === it.matchId) || {}).name || it.sug.n) : it.sug.n;
  return 'Question from the field';
}
function pwIsCo(it){ return it.type === 'unknown' || it.type === 'old' || (it.type === 'task' && it.rows.some(r => r.k === 'co')); }
function pwRowHtml(room, it, r, k){
  let lbl = '', val = '';
  if(r.k === 'status'){ lbl = 'Status'; val = `${pwChip(r.from)}<i>→</i>${pwChip(r.to)}`; }
  if(r.k === 'delay'){ lbl = 'Delay'; val = esc(r.text); }
  if(r.k === 'co'){ lbl = esc(r.kind); val = `<span class="pw-ch-from">${esc(r.fromLbl)}</span><i>→</i><b>${esc(r.toLbl)}</b>${r.delta != null && (r.delta || r.on) ? (r.on
    ? `<label class="ar-pr pw-delta-in${r.priced ? ' is-edited' : ''}" onclick="event.stopPropagation()"><span>+$</span><input type="text" inputmode="decimal" aria-label="Change order amount" value="${r.delta ? Math.round(r.delta) : ''}" placeholder="0" oninput="pwCoDelta('${esc(room)}',${it.id},${k},this.value)" onclick="event.stopPropagation()"></label>`
    : `<span class="pw-delta">+${pwMoney(r.delta)}</span>`) : ''}`; }
  return `<div class="pw-up${r.on ? ' on' : ''}${r.k === 'co' ? ' is-co' : ''}" role="checkbox" tabindex="0" aria-checked="${r.on}" onclick="if(event.target.closest('.ar-pr'))return;event.stopPropagation();pwRowToggle('${esc(room)}',${it.id},${k})">
    <span class="pw-up-k">${lbl}</span>
    <span class="pw-up-v">${val}</span>
    <span class="ar-box">${r.on ? AR_CK : ''}</span>
  </div>`;
}
function pwSugPrice(room, id, v){ const it = pwFind(room, id); if(!it) return; it.sug = Object.assign({}, it.sug, {cost: _arMoney(_arNum(v))}); const p = document.querySelector('#vsChat .pw-opt-new .ar-opt-p'); if(p) p.textContent = it.sug.cost; }
function pwCoDelta(room, id, k, v){ const it = pwFind(room, id); if(!it || !it.rows[k]) return; it.rows[k].delta = _arNum(v); it.rows[k].priced = true; const l = document.querySelector('#vsChat .pw-delta-in'); if(l) l.classList.add('is-edited'); }
/* Photos: each still selectable, larger on click, more from the video. */
function pwPhotosHtml(room, it){
  const R = esc(room), sel = it.ids.filter(id => it.sel[id]).length;
  const fvOn = !!(VS.find && VS.find.ctx.kind === 'pw' && VS.find.ctx.id === it.id), pk = it.picked || [];
  const th = id => { const p = PHOTOS.find(x => x.id === id); if(!p) return '';
    const at = vsPhotoRel(p, room), on = !!it.sel[id];
    return `<div class="ar-th${on ? ' on' : ''}${id === VS.fvNew ? ' fv-new' : ''}">
      <button class="ar-th-img" style="background:${_photoBg(p, 0)}" onclick="event.stopPropagation();pwZoom('${R}',${it.id},${id})" aria-label="See larger">${at ? `<span class="ar-th-at">${v2gT(at.rel)}</span>` : ''}</button>
      <button class="ar-th-ck" onclick="event.stopPropagation();pwTogglePh('${R}',${it.id},${id})" aria-pressed="${on}" aria-label="${on ? 'Unselect photo' : 'Select photo'}">${on ? AR_CK : ''}</button></div>`; };
  const top = [...pk.filter(id => it.ids.indexOf(id) >= 0).reverse(), ...it.ids.filter(id => pk.indexOf(id) < 0)];
  return `<div class="pw-sub">
    <div class="pw-sub-hd"><span class="pw-up-k">Photos</span><em>${sel} of ${it.ids.length} selected</em></div>
    ${top.length ? `<div class="ar-ths">${top.map(th).join('')}</div>` : ''}
    ${fvOn ? fvInlineHtml()
      : `<button class="fv-link" onclick="event.stopPropagation();pwFindOpen('${R}',${it.id})">${FV_ICO}<span>${it.ids.length ? 'Not what you need?' : 'No stills.'}</span><u>Find in video</u></button>`}
  </div>`;
}
/* Notes: each thing the crew said, selectable on its own. */
function pwNotesHtml(room, it){
  const R = esc(room), n = it.quotes.filter(q => q.on).length;
  return `<div class="pw-sub">
    <div class="pw-sub-hd"><span class="pw-up-k">Notes</span><em>${n} of ${it.quotes.length} selected</em></div>
    ${it.quotes.map((q, j) => `<div class="pw-note${q.on ? ' on' : ''}" role="checkbox" aria-checked="${q.on}" tabindex="0" onclick="event.stopPropagation();pwNoteToggle('${R}',${it.id},${j})">${pwQuote(room, q)}<span class="ar-box">${q.on ? AR_CK : ''}</span></div>`).join('')}
  </div>`;
}
function pwCardHtml(room, it, k, n){
  if(it.type === 'old' && typeof thOldCardHtml === 'function') return thOldCardHtml(room, it, k, n);
  const R = esc(room), co = pwIsCo(it);
  let body = '', acts = '';
  if(it.type === 'task'){
    const nOn = it.rows.filter(r => r.on).length + it.ids.filter(id => it.sel[id]).length + it.quotes.filter(q => q.on).length, coOn = it.rows.some(r => r.k === 'co' && r.on);
    body = `<div class="ar-lbl">Suggested updates</div>
      ${it.rows.length ? `<div class="pw-ups">${it.rows.map((r, j) => pwRowHtml(room, it, r, j)).join('')}</div>` : ''}
      ${pwPhotosHtml(room, it)}
      ${pwNotesHtml(room, it)}`;
    acts = `<button class="ar-go" ${nOn ? '' : 'disabled'} onclick="event.stopPropagation();pwApply('${R}',${it.id})">${coOn ? 'Update + change order' : 'Update task'}</button><button class="ar-skip" onclick="event.stopPropagation();pwDismiss('${R}',${it.id})">Skip</button>`;
  } else if(it.type === 'unknown'){
    const ex = TASKS.filter(x => x.room === room);
    body = `${pwQuote(room, it)}${pwStillsHtml(it.stills)}
      <p class="ar-hint">Kai couldn’t match this to a task in the ${esc(room)}.</p>
      <div class="ar-lbl">Which task is this?</div>
      <div class="ar-opts">${ex.map(x => `<button class="ar-opt${String(it.pick) === String(x.id) ? ' on' : ''}" onclick="event.stopPropagation();pwPick('${R}',${it.id},${x.id})"><span class="ar-radio"></span><span class="ar-opt-t"><b>${esc(x.name)}</b><small>Add the stills and note to this task</small></span></button>`).join('')}
        <button class="ar-opt pw-opt-new${it.pick === 'new' ? ' on' : ''}" onclick="event.stopPropagation();pwPick('${R}',${it.id},'new')"><span class="ar-radio"></span><span class="ar-opt-t"><b>New task: ${esc(it.sug.n)}</b><small>${esc(it.sug.opt)} · ${esc(it.sug.gc)}</small></span><span class="ar-opt-p">${esc(it.sug.cost)}</span><span class="pw-co-tag">Change order</span></button>
        <button class="ar-opt vc-ns-opt${it.pick === 'ns' ? ' on' : ''}" onclick="event.stopPropagation();pwPick('${R}',${it.id},'ns')"><span class="ar-radio"></span><span class="ar-opt-t"><b>Non-standard task</b><small>None of these fit. Create custom task</small></span><span class="pw-co-tag">Change order</span></button></div>
      ${it.pick === 'new' ? `<div class="ar-lbl">Price</div>
        <label class="ar-pr ar-pr-lg is-edited" onclick="event.stopPropagation()"><span>$</span><input type="text" inputmode="decimal" aria-label="Price" value="${Math.round(_arNum(it.sug.cost))}" oninput="pwSugPrice('${R}',${it.id},this.value)" onclick="event.stopPropagation()"></label>` : ''}
      ${it.pick === 'ns' ? `<div class="ar-lbl">Task name</div>
        <input class="ar-name" id="pwNsName" type="text" value="${esc(it.nsName != null ? it.nsName : it.sug.n)}" oninput="pwNsSet('${R}',${it.id},'name',this.value)" onclick="event.stopPropagation()" aria-label="Task name">
        <div class="ar-lbl">Option</div>
        <input class="ar-name vc-ns-in" type="text" value="${esc(it.nsOpt || '')}" placeholder="Describe the work, like “Repair : re-latch door”" oninput="pwNsSet('${R}',${it.id},'opt',this.value)" onclick="event.stopPropagation()" aria-label="Option">
        <div class="ar-lbl">Price</div>
        <label class="ar-pr ar-pr-lg${_arNum(it.nsPrice) > 0 ? '' : ' is-need'}" onclick="event.stopPropagation()"><span>$</span><input type="text" inputmode="decimal" placeholder="Price for the work" value="${_arNum(it.nsPrice) > 0 ? Math.round(_arNum(it.nsPrice)) : ''}" oninput="pwNsSet('${R}',${it.id},'price',this.value)" onclick="event.stopPropagation()" aria-label="Price"></label>
        <p class="ar-hint">Enter the price for the work. It goes on the change order.</p>` : ''}`;
    acts = `<button class="ar-go" ${it.pick == null || (it.pick === 'ns' && !(String(it.nsName != null ? it.nsName : it.sug.n).trim() && _arNum(it.nsPrice) > 0)) ? 'disabled' : ''} onclick="event.stopPropagation();pwUnknownConfirm('${R}',${it.id})">${it.pick === 'new' || it.pick === 'ns' ? 'Add task + change order' : 'Update task'}</button><button class="ar-skip" onclick="event.stopPropagation();pwDismiss('${R}',${it.id})">Skip</button>`;
  } else {
    body = `${pwQuote(room, it)}${it.open ? `<textarea class="pw-reply" id="pwReply${it.id}" rows="2" placeholder="Answer the crew…" onclick="event.stopPropagation()"></textarea>` : ''}`;
    acts = it.open ? `<button class="ar-go" onclick="event.stopPropagation();pwReplySend('${R}',${it.id})">Send to the crew</button><button class="ar-skip" onclick="event.stopPropagation();pwDismiss('${R}',${it.id})">Skip</button>`
                   : `<button class="ar-go" onclick="event.stopPropagation();pwReplyOpen('${R}',${it.id})">Reply</button><button class="ar-skip" onclick="event.stopPropagation();pwDismiss('${R}',${it.id})">Skip</button>`;
  }
  const kind = it.type === 'unknown' ? 'New work · not in the scope' : it.type === 'question' ? '' : '';
  acts = pwBar(room, it, acts);
  return `<div class="ar-cur pw-card${co ? ' is-co' : ''}">
    <div class="ar-cur-hd"><b>${esc(pwTitle(it))}</b><span class="ar-of">${k + 1} of ${n}</span></div>
    ${co || kind || it.old ? `<div class="pw-card-hd">${it.old ? `<span class="pw-tag th-old-tag">${esc(it.old.from)}</span>` : ''}${kind ? `<span class="pw-tag">${kind}</span>` : ''}${co ? '<span class="pw-tag is-co">Possible change order</span>' : ''}</div>` : ''}
    <div class="ar-body pw-body">${body}</div>
    <div class="ar-acts ao-acts">${acts}</div>
  </div>`;
}
/* The initial walk's bar: thumbs down on the left, then Prev, the main action and Skip. */
function pwBar(room, it, acts){
  const R = esc(room), W = PW[room], idx = W ? W.items.indexOf(it) : -1;
  const hasPrev = !!(W && W.items.some((x, j) => j < idx && x.done === 'skipped' && !!x.old === !!it.old));
  const fb = `<span class="ao-fb-wrap"><button class="ao-fb${it.fb ? ' is-sent' : ''}" aria-label="Not a great suggestion" onclick="event.stopPropagation();pwFbOpen('${R}',${it.id})">${AO_THUMB}</button><span class="ao-tip" role="tooltip">${it.fb ? 'Thanks. Kai got your feedback on this suggestion.' : 'Not a great suggestion? Let Kai know so it can do better.'}</span></span>`;
  const prev = `<button class="ar-skip ao-prev" ${hasPrev ? '' : 'disabled'} onclick="event.stopPropagation();pwPrev('${R}',${it.id})">Prev</button>`;
  const m = acts.match(/^([\s\S]*?)(<button class="ar-skip"[\s\S]*)$/);
  return fb + prev + (m ? m[1] + m[2].replace('class="ar-skip"', 'class="ar-skip ao-next"') : acts);
}
/* Prev: back to the last one skipped before this card. */
function pwPrev(room, id){
  const W = PW[room]; if(!W) return; const it = pwFind(room, id), idx = W.items.indexOf(it);
  for(let j = idx - 1; j >= 0; j--){ const x = W.items[j]; if(x.done === 'skipped' && !!x.old === !!it.old){ x.done = null; pwRefresh(); return; } }
}
function pwFbOpen(room, id){
  const it = pwFind(room, id); if(!it) return; aoFbClose();
  const host = document.querySelector('#vsChat .pw-card .ao-acts'); if(!host) return;
  const el = document.createElement('div'); el.className = 'ao-fbp'; el.onclick = e => e.stopPropagation();
  el.innerHTML = `<div class="ao-fbp-in" role="dialog" aria-label="Feedback on this suggestion">
    <div class="ao-fbp-hd"><b>Not a great suggestion?</b><button type="button" class="ao-fbp-x" aria-label="Close" onclick="aoFbClose()">✕</button></div>
    <p>Tell us what was off about this suggestion. This is optional.</p>
    <textarea id="aoFbTxt" rows="3" placeholder="Ex: wrong task, Kai misheard, already done">${esc(it.fbText || '')}</textarea>
    <div class="ao-fbp-acts"><button type="button" class="ao-fbp-send" onclick="pwFbSend('${esc(room)}',${id})">Send</button></div></div>`;
  host.appendChild(el);
  const ta = el.querySelector('textarea'); ta.focus();
  ta.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); pwFbSend(room, id); } if(e.key === 'Escape') aoFbClose(); });
}
function pwFbSend(room, id){
  const it = pwFind(room, id), ta = document.getElementById('aoFbTxt');
  if(it){ it.fb = true; it.fbText = ta ? ta.value.trim() : ''; }
  aoFbClose(); if(typeof toast === 'function') toast('Thanks for the feedback', 'Kai uses it to improve suggestions');
  vsChatPaint();
}
function pwDoneHtml(room, it){
  const R = esc(room), title = esc(pwTitle(it));
  const ph0 = it.ids && PHOTOS.find(x => x.id === it.ids[1] || x.id === it.ids[0]);
  const th = ph0 ? `<i class="pw-done-th" style="background:${_photoBg(ph0, 0)}"></i>` : it.stills ? `<i class="pw-done-th" style="background:${_progPhotoBg(it.stills[1].seed)}"></i>` : '<i class="pw-done-th is-q"></i>';
  if(it.done === 'skipped') return `<button class="pw-done is-skipped" onclick="event.stopPropagation();pwReopen('${R}',${it.id})">${th}<b>${title}</b><span>Skipped · no changes</span><em class="ar-reopen">Open</em></button>`;
  let sub = '', tag = '', cls = 'is-ok';
  if(it.type === 'task'){ sub = it.summary || 'Updated'; tag = it.done === 'co' ? 'Change order' : 'Updated'; cls = it.done === 'co' ? 'is-co' : 'is-ok'; }
  else if(it.type === 'unknown' || it.type === 'old'){ sub = it.done === 'new' ? 'New task · ' + esc(it.sug.cost) : 'Stills and note added'; tag = it.done === 'new' ? 'Change order' : 'Updated'; cls = it.done === 'new' ? 'is-co' : 'is-ok'; }
  else { sub = 'You: ' + esc(it.reply || ''); tag = 'Replied'; }
  return `<div class="pw-done">${th}<b>${title}</b><span>${esc(sub)}</span><em class="${cls}">${tag}</em></div>`;
}
function pwHtml(room){
  const W = PW[room];
  const others = Object.keys(PW).filter(r => r !== room);
  const othersHtml = others.length ? `<div class="pw-sec">Other groups on this walk</div><div class="vc-rooms">${others.map(r => `<button class="vc-room" onclick="event.stopPropagation();selectGroup('${esc(r)}')">${esc(r)}${pwOpen(r) ? ' · ' + pwOpen(r) + ' to review' : ''}</button>`).join('')}</div>` : '';
  if(!W){
    return `<div class="vc-lead"><b>No progress video for the ${esc(room)} yet.</b><p>When the crew records this group on a progress walk, Kai reads it and suggests updates here.</p></div>${othersHtml}`;
  }
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === W.vid) : null;
  if(W.state === 'reading') return (typeof thKai === 'function' ? thKai(`<p>${thChip(v)} came in from today’s walk. I’m matching what the crew said to the tasks in the ${esc(room)}.</p>`) : '') + `<div class="vs-drafts-reading"><i></i>Kai is reading the video</div>`;
  const all = W.items, n = all.length;
  const k = all.findIndex(it => !it.done);
  const nTask = all.filter(it => it.type === 'task' || it.type === 'unknown').length;
  const nCo = all.filter(pwIsCo).length;
  const done = all.filter(it => it.done);
  const quiet = (W.quiet || []).map(id => TASKS.find(t => t.id === id)).filter(Boolean);
  const nNow = all.filter(it => !it.old).length;
  const lead = k < 0 || all.every(it => it.old || it.done)
    ? `You’ve reviewed all ${nNow}.`
    : `I’m suggesting updates to ${nTask} ${nTask === 1 ? 'task' : 'tasks'}${nCo ? ', ' + nCo + ' of them ' + (nCo === 1 ? 'a possible change order' : 'possible change orders') : ''}. Let’s go one at a time.`;
  const next = k < 0 ? [] : all.filter((it, j) => j > k && !it.done).map(pwTitle);
  const olds = all.filter(it => it.old), cur = k >= 0 ? all[k] : null;
  const nowD = done.filter(it => !it.old), oldD = done.filter(it => it.old);
  const kk = cur && cur.old ? olds.indexOf(cur) : cur ? all.filter(it => !it.old).indexOf(cur) : -1, nn = cur && cur.old ? olds.length : all.filter(it => !it.old).length;
  const oldLead = olds.length ? thKai(`<p>${TH.ask[room] === 'yes' ? `Here ${olds.length === 1 ? 'is the skipped suggestion' : 'are the ' + olds.length + ' skipped suggestions'} from earlier videos, one at a time.` : `Here’s ${olds.length === 1 ? 'the earlier suggestion' : 'the earlier suggestions'} you asked to look at again.`}</p>`) : '';
  return `${typeof thLead === 'function' ? thLead(room, v, lead) : ''}
    ${nowD.length ? `<div class="pw-dones">${nowD.map(it => pwDoneHtml(room, it)).join('')}</div>` : ''}
    ${cur && !cur.old ? pwCardHtml(room, cur, kk, nn) : ''}
    ${oldLead}
    ${oldD.length ? `<div class="pw-dones">${oldD.map(it => pwDoneHtml(room, it)).join('')}</div>` : ''}
    ${cur && cur.old ? pwCardHtml(room, cur, kk, nn) : ''}
    ${next.length ? `<div class="ar-next">Up next: ${next.map(esc).join(', ')}</div>` : ''}
`;
}
/* The rail says which groups have something to review. */
function pwChipHtml(room){
  const W = PW[room]; if(!W) return '';
  if(W.state === 'reading') return `<span><b class="grp-chip is-working" title="Kai is reading the progress walk">Reading</b></span>`;
  const n = pwOpen(room); if(!n) return '';
  return `<span><b class="grp-chip pw-rail" title="Suggestions from the progress walk">${n} to review</b></span>`;
}

/* An approved scope has a contractor on every task: pick one by trade. */
function crawlTrade(s){
  s = String(s || '').toLowerCase();
  if(/smoke|outlet|switch|light|fan|gfci|circuit|opener|electric/.test(s)) return 'Bright Path Electric';
  if(/paint/.test(s)) return 'Northline Painting';
  if(/carpet|floor|vinyl|lvp/.test(s)) return 'Fairview Flooring';
  if(/counter|quartz|tile|backsplash/.test(s)) return 'Stonewright Surfaces';
  if(/roof|shingle|flashing|gutter|fascia/.test(s)) return 'Summit Roofing';
  return 'Apex Carpentry';
}
/* What the phone needs to document a task: the approved line, who's doing it,
   where it was heard on the initial walk (to replay that moment), its photos
   from then, and every note on it. */
/* Each group's initial walk: its video, every still taken from it (with
   the task it belongs to, if any), and every note in the group. */
function crawlGroupsOut(){
  const out = {};
  (typeof ROOMS !== 'undefined' ? ROOMS : []).forEach(room => {
    const v = vsVid(room); if(!v) return;
    const seen = {}, stills = [];
    PHOTOS.filter(p => p.room === room).forEach(p => {
      const r = vsPhotoRel(p, room); if(r && r.vid !== v.id) return;
      const tk = p.kind === 'task' ? TASKS.find(t => t.code === p.task) : null;
      const key = (r ? Math.round(r.rel) : 'p' + p.id) + '|' + (tk ? tk.id : '');
      if(seen[key]) return; seen[key] = 1;
      stills.push({t: r ? r.rel : null, task: tk ? tk.name : ''});
    });
    stills.sort((a, b) => (a.t == null) - (b.t == null) || (a.t || 0) - (b.t || 0));
    const notes = [];
    Object.keys(typeof USER_NOTES !== 'undefined' ? USER_NOTES : {}).forEach(k => {
      (USER_NOTES[k] || []).forEach(n => {
        const tk = n.src && n.src.kind === 'task' ? TASKS.find(t => t.id === n.src.id) : null;
        if(k === 'room:' + room || k === 'grp:' + room || (tk && tk.room === room) || (n.src && n.src.group === room && !tk))
          notes.push({who: n.who, role: n.role, when: n.when === 'just now' ? 'Initial walk' : n.when, body: n.body, task: tk ? tk.name : ''});
      });
    });
    /* The same pool the group's Notes module on Kai Web reads. */
    if(typeof groupNotesForRoom === 'function'){
      notes.length = 0;
      groupNotesForRoom(room).forEach(n => { const o = {who: n.who, role: n.role, when: n.when, body: n.body, task: n.src && n.src.kind === 'task' ? n.src.label : '',
        src: n.src ? {kind: n.src.kind, group: n.src.group || room, label: n.src.label} : {kind:'group', label: room}};
        if(Object.prototype.hasOwnProperty.call(n, 'hidden')) o.hidden = !!n.hidden;
        notes.push(o); });
    }
    out[room] = {walk: {name: v.name, dur: v.dur}, stills, notes, photos: PHOTOS.filter(p => p.room === room).length, videos: vsVids(room).length};
  });
  return out;
}
function crawlTaskOut(t){
  const l = vsDraftLines(t.room).find(x => x.task === t.name), v = vsVid(t.room);
  /* Only this task's own media: stills from the video (with their moment) and photos taken outside it (no moment). */
  const stills = PHOTOS.filter(p => p.kind === 'task' && p.task === t.code).map(p => { const r = vsPhotoRel(p, t.room); return r ? r.rel : null; })
    .sort((a, b) => (a == null) - (b == null) || (a || 0) - (b || 0));
  /* The same pool the task's Notes module reads on Kai Web. */
  const _un = typeof USER_NOTES !== 'undefined' ? USER_NOTES : {};
  const _seed = (!t._vsAdded && !((typeof V2G_LIVE !== 'undefined') && V2G_LIVE && t._v2g) && typeof taskNotes === 'function') ? (taskNotes(t) || []).slice().reverse() : [];
  const notes = [...(_un['task:' + t.id] || []), ...(_un[t.id] || []), ..._seed].map(n => { const o = {who: n.who, role: n.role, when: n.when, body: n.body};
    if(Object.prototype.hasOwnProperty.call(n, 'hidden')) o.hidden = !!n.hidden; return o; });
  return {id:t.id, code:t.code, room:t.room, name:t.name, opt:t.opt, qty:t.qty, gc:t.gc, product:t.product, status:t.status,
    at: l ? l.at : null, say: l ? (l.say || l.note || '') : '', walk: v ? {name: v.name, dur: v.dur} : null, stills, notes};
}
function crawlSeedApproved(phase){
  (typeof ROOMS !== 'undefined' ? ROOMS : []).forEach(r => { if(vsGrp(r)) crawlSync(r, true); });
  (typeof VIDEOS !== 'undefined' ? VIDEOS : []).forEach(v => { VS.readAt[v.id] = 0; });
  (typeof ROOMS !== 'undefined' ? ROOMS : []).forEach(room => {
    vsDraftLines(room).forEach(l => {
      const it = {l};
      const opts = arOpts(room, it); if(!opts.length) return;
      const o = opts[Math.min(l.sayOpt != null ? l.sayOpt : 0, opts.length - 1)];
      const lines = arLines(o, ['p', 'l', 'h', 'c']);
      if(o.custom) lines.forEach(x => { x.each = 14; });   // priced when the scope was approved
      it.lines = lines;
      const tot = arTotal(it), pr = lines.find(x => x.k === 'p'), lab = lines.find(x => x.k === 'l');
      vsDraftState(room).added[l.task] = true;
      const id = vsMakeTask(room, {n: l.task, at: l.at, opt: o.t, photoIds: vsStillsAround(room, l.at), say: l.say || l.note, quiet: true,
        tpl: {gc: o.gc || crawlTrade(l.task + ' ' + o.t), product: pr ? pr.name : (o.custom ? 'Parts and labor' : ''), qty: o.qty + ' ' + o.unit,
              rate: lab ? _arMoney(lab.each) : (o.custom ? _arMoney(14) : ''), cost: _arMoney(tot)}});
      const t = TASKS.find(x => x.id === id);
      if(t) t.status = phase === 'closeout' ? 'complete' : 'not_started';
      /* The approved values, so any change after approval reads as a change order. */
      if(t && typeof __TASK_ORIGINALS !== 'undefined') __TASK_ORIGINALS[t.id] = {name:t.name, opt:t.opt, desc:t.desc, product:t.product, pcost:t.pcost, qty:t.qty, rate:t.rate, cost:t.cost, gc:t.gc, status:t.status};
    });
  });
  /* One task added by hand while scoping, not from the video: photos, no moment in the walk. */
  if(TASKS.some(t => t.room === 'Kitchen')){
    const id = vsMakeTask('Kitchen', {n:'Replace range hood', at:0, opt:'Replace : 30 in. under-cabinet hood, ducted', quiet:true, photoIds:[],
      tpl:{gc:'Bright Path Electric', product:'Broan 30 in. Under-Cabinet Hood', qty:'1 ea', rate:'$289', cost:'$289'}});
    const t = TASKS.find(x => x.id === id);
    if(t){
      t.status = phase === 'closeout' ? 'complete' : 'not_started';
      [0, 1].forEach(k => PHOTOS.push({id:_pid++, seed: 300 + v2gHash('hood' + k) % 260, room:'Kitchen', kind:'task', task:t.code, walk:'initial', addedAt: Date.now(), by:'Christine Martin'}));
      if(typeof USER_NOTES !== 'undefined') (USER_NOTES['task:' + t.id] || (USER_NOTES['task:' + t.id] = [])).unshift({who:'Christine Martin', role:'Added while scoping', when:'Oct 18', _t: Date.now(), body:'Hood fan is loud and the light is out. Not in the walk video, photos from my site visit.', src:{kind:'task', id:t.id, label:t.name, group:'Kitchen'}});
      if(typeof __TASK_ORIGINALS !== 'undefined') __TASK_ORIGINALS[t.id] = {name:t.name, opt:t.opt, desc:t.desc, product:t.product, pcost:t.pcost, qty:t.qty, rate:t.rate, cost:t.cost, gc:t.gc, status:t.status};
    }
  }
}
function _vsBoot(){
  if(!vsOn() || typeof v2gInit !== 'function') return;
  setTimeout(() => { if(typeof renderWorkHdr === 'function') renderWorkHdr(); }, 0);
  if(typeof IS_CRAWL !== 'undefined' && IS_CRAWL){
    CRAWL.on = true;
    document.querySelectorAll('.tb-address').forEach(n => { n.textContent = KAI_ADDR; });
    v2gInit();
    V2G.groups.forEach(g => { g.state = 'done'; });
    V2G_LIVE = true;
    if(CRAWL_PHASE) crawlSeedApproved(CRAWL_PHASE);
    if(typeof renderAll === 'function') renderAll();
    try{ window.parent.postMessage({type:'crawl-ready'}, '*'); }catch(e){}
    /* The phone documents progress against the approved tasks: hand it the list. */
    if(CRAWL_PHASE === 'progress') try{ window.parent.postMessage({type:'crawl-tasks', tasks: TASKS.map(crawlTaskOut), groups: crawlGroupsOut()}, '*'); }catch(e){}
    return;
  }
  v2gInit();
  if(typeof v2gSyncVideos === 'function') v2gSyncVideos();
  V2G.groups.forEach(g => { g.state = 'done'; });
  /* Two rooms were walked twice: an earlier walk sits behind the newest
     one, with a few stills of its own. */
  const _older = {'Kitchen': {date:'2026-09-12T15:10:00', dur:64}, 'Living Room': {date:'2026-09-12T15:16:00', dur:71}};
  Object.keys(_older).forEach(room => {
    const o = _older[room];
    const vid = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : Date.now() + room.length;
    VIDEOS.push({id: vid, room, dur: o.dur, walk:'initial',
      name: room.toLowerCase().replace(/[^a-z0-9]+/g,'_') + '_walk_0.mp4',
      by: (typeof _pmMe === 'function') ? _pmMe() : 'Field agent', at: new Date(o.date).getTime()});
    const nv = VIDEOS.find(v => v.room === room && v.id === (vsGrp(room) || {}).vidId);
    if(nv){ nv.name = nv.name.replace(/_walk_\d+\.mp4$/, '_walk_1.mp4'); }
    [9, 23, 41, 55].forEach((rel, k) => {
      PHOTOS.push(Object.assign(_v2gProv(rel, room),
        {id:_pid++, seed: 300 + v2gHash(room + 'old' + k) % 260, room, kind:'group', task:null,
         walk:'initial', addedAt: new Date(o.date).getTime(), videoId: vid, _vsRel: rel, _v2gAt: rel}));
    });
  });
  V2G_LIVE = true;
  setTimeout(() => {
    if(typeof selectGroup === 'function' && typeof ROOMS !== 'undefined' && ROOMS.length) selectGroup(ROOMS[0]);
    else if(typeof renderAll === 'function') renderAll();
  }, 0);
}


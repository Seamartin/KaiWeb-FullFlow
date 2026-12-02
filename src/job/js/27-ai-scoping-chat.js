/* ══ What the video said: notes, draft tasks, Kai chat ══════════════════
   Each line is something the field agent said at a moment in the clip.
   A line can carry a note, a task Kai heard in it, or both. Tasks under
   50% confidence stay internal and are never shown. */
const VS_SAY = {
  'Kitchen': [
    {at:8,  note:'Water shutoff under the sink works.'},
    {at:22, note:'Sink is rusted through; faucet goes too.', say:'sink is rusted through, needs the faucet too', task:'Sink and faucet', sayOpt:0, sayItems:['p'], conf:.92},
    {at:41, note:'Cabinet boxes are solid. Refinish, don’t replace.', say:'cabinets are solid, just refinish them', task:'Cabinet refinish, uppers and lowers with new hardware', tpl:['Kitchen','Cabinet refinish'], sayOpt:0, conf:.81},
    {at:56, say:'not sure about the hood', task:'Range hood', conf:.38},
    {at:63, note:'Laminate tops have to go.', say:'laminate tops have to go', task:'Countertops and backsplash replacement throughout the kitchen', tpl:['Kitchen','Countertops'], conf:.88},
    {at:71, note:'Range works. Keep it.'},
    {at:76, note:'No crown molding over the uppers.', say:'there’s no crown molding over the uppers, add about 20 linear feet', task:'Install crown molding', custom:{qty:20, unit:'LF'}, sayOpt:0, sayItems:['c'], conf:.8}
  ],
  'Bath 1': [
    {at:12, note:'Vanity base is water damaged.', say:'pull the vanity, the base is water damaged', task:'Vanity replacement', tpl:['Primary Bath','Vanity replacement'], conf:.9},
    {at:30, note:'Toilet runs constantly.', say:'toilet runs nonstop, needs a new fill valve', task:'Toilet fill valve', opt:'Repair : replace fill valve and flapper', conf:.74},
    {at:44, note:'Exhaust fan works.'}
  ],
  'Living Room': [
    {at:8,  note:'Paint walls and ceiling.', say:'whole room gets painted, ceiling included', task:'Interior paint, walls and ceiling including trim and doors', tpl:['Living Room','Interior paint'], sayOpt:0, conf:.9},
    {at:30, note:'Carpet is newer. Keep it.'},
    {at:47, note:'Ceiling fan wobbles.', say:'fan wobbles, swap it', task:'Ceiling fan', conf:.84}
  ],
  'Exterior General': [
    {at:10, note:'Gutter pulling off the fascia at the front.', say:'gutter is pulling off the fascia up front', task:'Gutter repair', opt:'Repair : re-hang 20 lf and reseal', conf:.86},
    {at:35, note:'Two window screens are torn.', say:'two of the screens are torn', task:'Window screens', opt:'Replace : 2 screens', conf:.7},
    {at:55, note:'Siding is in good shape.'}
  ],
  'Primary Bedroom': [
    {at:14, note:'Carpet and pad come out.', say:'carpet is shot in here, pull it and the pad', task:'Carpet replacement', tpl:['Primary Bed','Carpet replacement'], sayOpt:0, sayItems:['h'], conf:.9},
    {at:30, note:'Blinds broken on both windows.', say:'blinds are broken on both windows', task:'Window blinds', opt:'Replace : 2 cordless blinds', conf:.77},
    {at:44, note:'Closet shelving is fine.'}
  ],
  'Bedroom 2': [
    {at:12, note:'Carpet comes out.', say:'same carpet in here, it all comes out', task:'Carpet replacement', conf:.88},
    {at:38, note:'Bi-fold is off the track and cracked.', say:'bifold is off the track and cracked', task:'Closet doors', conf:.8}
  ],
  'Garage': [
    {at:19, note:'Opener is dead. New unit and two remotes.', say:'opener is dead, new unit and two remotes', task:'Garage door opener', conf:.9},
    {at:40, note:'Water heater is from 2019. Leave it.'}
  ],
  'Roof': [
    {at:15, note:'Shingles missing on the back slope.', say:'shingles are missing on the back slope', task:'Shingle repair', opt:'Repair : replace missing shingles, back slope', conf:.85},
    {at:40, note:'Flashing at the chimney is lifting.', say:'flashing at the chimney is lifting', task:'Chimney flashing', opt:'Repair : reseal and fasten flashing', conf:.72}
  ],
  'Interior General': [
    {at:10, note:'No smoke detectors in the hall.', say:'there are no smoke detectors in the hall', task:'Smoke detectors', opt:'Install : 3 hardwired detectors', conf:.83},
    {at:30, note:'Outlet covers cracked throughout.', say:'every room needs new outlet covers', task:'Outlet covers', opt:'Replace : all outlet and switch covers', conf:.66},
    {at:50, note:'HVAC filter was changed recently.'}
  ]
};
/* Step 2's rooms borrow the closest set. */
const VS_SAY_ALIAS = {'Primary Bath':'Bath 1', 'Bathroom':'Bath 1', 'Primary Bed':'Primary Bedroom'};
function vsLines(room){ return VS_SAY[room] || VS_SAY[VS_SAY_ALIAS[room]] || []; }
function vsDraftLines(room){ return vsLines(room).filter(l => l.task && (l.conf || 1) >= .5); }
function vsTpl(room, l){
  const key = l.tpl ? l.tpl[0] : room, name = l.tpl ? l.tpl[1] : l.task;
  const list = (typeof V2G_TPL !== 'undefined') ? (V2G_TPL[key] || V2G_TPL[VS_SAY_ALIAS[key]] || []) : [];
  return list.find(x => x.n === name) || null;
}
/* Video read state. Reading takes a moment after a sync; Step 2 opens read. */
VS.readAt = {};
function vsIsRead(room){
  const v = vsVid(room); if(!v) return false;
  const g = vsGrp(room); if(g && v.id !== g.vidId) return true;   // older walks were read long ago
  const t = VS.readAt[v.id];
  return t == null ? !CRAWL.on : Date.now() >= t;
}
function vsMarkReading(room){
  const v = vsVid(room); if(!v) return;
  VS.readAt[v.id] = Date.now() + 2600;
  setTimeout(() => { if(typeof renderAll === 'function') renderAll(); }, 2700);
}
VS.drafts = {};
function vsDraftState(room){ return VS.drafts[room] || (VS.drafts[room] = {added:{}, dismissed:{}}); }

function vsSeekTo(room, rel){
  vsStop();
  const g = vsGrp(room);
  if(g && g.vidId && VS.vidSel[room] && VS.vidSel[room] !== g.vidId){ VS.vidSel[room] = g.vidId; if(typeof renderAll === 'function') renderAll(); }
  vsSetPos(room, rel);
  if(VS.min && VS.min.video){ VS.min.video = false; if(typeof renderAll === 'function') renderAll(); }
  vsPaint(room);
  const sec = document.querySelector('.vs-sec'), wb = document.getElementById('workBody');
  if(sec && wb) wb.scrollTo({top: Math.max(0, sec.offsetTop - 12), behavior:'smooth'});
  const s = document.querySelector('.vs-stage'); if(s){ s.classList.remove('is-cue'); void s.offsetWidth; s.classList.add('is-cue'); }
}
function vsTs(room, at){ return `<button class="vs-ts" onclick="event.stopPropagation();vsSeekTo('${esc(room)}',${at})" title="Play from ${v2gT(at)}">${v2gT(at)}</button>`; }

/* Notes heard on the video, as short bullets. */
function vsNotesHtml(g){
  return '';   // Notes stay the ordinary module; a note lands only when a suggested task is added.
  if(!vsOn() || (typeof groupBy !== 'undefined' && groupBy !== 'room')) return '';
  const room = g.key;
  if(!vsVid(room) || !vsIsRead(room)) return '';
  const lines = vsLines(room).filter(l => l.note);
  if(!lines.length) return '';
  const v = vsVid(room);
  return `<div class="pgd-hdr-box sec-tasknotes pgd-groupnotes vs-notes">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Notes <span class="sec-mod-count is-static">&bull; ${lines.length} from the video</span></div>
      <div class="pgd-sec-hd-r"><button class="sec-mod-add" onclick="event.stopPropagation();openGroupDrawer('${esc(room)}','notes')" title="View every note and add one">View all &amp; add</button></div>
    </div>
    <ul class="vs-notelist">${lines.map(l => `<li>${vsTs(room, l.at)}<span>${esc(l.note)}</span></li>`).join('')}</ul>
    <div class="vs-notes-src">Heard on ${esc(v.name)}</div>
  </div>`;
}

/* Tasks Kai heard, waiting on a person: add or dismiss. */
function vsDraftsHtml(g){
  return '';   // Suggestions live in the Scope with AI column now: vsSuggHtml
  if(!vsOn() || (typeof groupBy !== 'undefined' && groupBy !== 'room')) return '';
  const room = g.key;
  if(!vsVid(room)) return '';
  if(!vsIsRead(room)){
    return `<div class="pgd-details-sec vs-drafts is-reading"><div class="pgd-sec-hd"><div class="pgd-details-title">Draft tasks</div></div>
      <div class="vs-drafts-reading"><i></i>Kai is reading the video for tasks…</div></div>`;
  }
  const st = vsDraftState(room);
  const open = vsDraftLines(room).filter(l => !st.added[l.task] && !st.dismissed[l.task]);
  if(!open.length) return '';   // every draft reviewed: the module goes
  const rows = open.map(l => `<div class="vs-draft">
      <div class="vs-draft-main">
        <div class="vs-draft-top"><b>${esc(l.task)}</b>${vsTs(room, l.at)}</div>
        <div class="vs-draft-say">“${esc(l.say || l.note || '')}”</div>
      </div>
      <div class="vs-draft-acts">
        <button class="vs-draft-add" onclick="event.stopPropagation();vsDraftAdd('${esc(room)}','${esc(l.task)}')">Add</button>
        <button class="vs-draft-x" onclick="event.stopPropagation();vsDraftDismiss('${esc(room)}','${esc(l.task)}')" aria-label="Dismiss ${esc(l.task)}" title="Dismiss"><svg viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>
      </div>
    </div>`).join('');
  return `<div class="pgd-details-sec vs-drafts">
    <div class="pgd-sec-hd">
      <div class="pgd-details-title">Draft tasks <span class="sec-mod-count is-static">&bull; ${open.length} from the video</span></div>
    </div>
    <div class="vs-draft-list">${rows}</div>
  </div>`;
}

/* Suggestions: what Kai heard in the clip, at the top of the AI column. */
function vsSuggOpen(room){ const st = vsDraftState(room); return vsDraftLines(room).filter(l => !st.added[l.task] && !st.dismissed[l.task]); }
function vsSuggHtml(room){
  if(!vsVid(room)) return '';
  if(!vsIsRead(room)) return `<div class="vc-sugg"><div class="vc-sugg-hd">Suggestions</div><div class="vs-drafts-reading"><i></i>Kai is reading the video for tasks…</div></div>`;
  const open = vsSuggOpen(room);
  if(!open.length) return '';
  return `<div class="vc-sugg">
    <div class="vc-sugg-hd">Suggestions <span>&bull; ${open.length} from the video</span></div>
    ${open.map(l => `<div class="vc-sg">
      <div class="vc-sg-top"><b>${esc(l.task)}</b>${vsTs(room, l.at)}</div>
      <div class="vc-sg-say">“${esc(l.say || l.note || '')}”</div>
      <div class="vc-sg-acts">
        <button class="vs-draft-add" onclick="event.stopPropagation();vsDraftAdd('${esc(room)}','${esc(l.task)}')">Add task</button>
        <button class="vc-sg-x" onclick="event.stopPropagation();vsDraftDismiss('${esc(room)}','${esc(l.task)}')">Dismiss</button>
      </div>
    </div>`).join('')}
  </div>`;
}
function vsMakeTask(room, spec){
  const ids = TASKS.map(t => t.id); const id = (ids.length ? Math.max.apply(null, ids) : 0) + 1;
  const code = room.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase() + '-' + (v2gHash(room + spec.n + id) % 65535).toString(16).toUpperCase().padStart(4,'0');
  const tpl = spec.tpl || {};
  const _fv = spec.fromVid != null ? spec.fromVid : ((typeof vsVid === 'function' && vsVid(room)) || {}).id;
  TASKS.push({fromVid: _fv, fromAt: spec.at, _vsAdded: true, id, code, room, name: spec.n, opt: spec.opt || tpl.opt || '', gc: tpl.gc || '', product: tpl.product || '', qty: tpl.qty || '', rate: tpl.rate || '', cost: tpl.cost || '$0', photos: (spec.photoIds || [1]).length, flags: [], mods: []});
  const v = vsVid(room), g = vsGrp(room);
  if(spec.photoIds){
    /* The confirmed frames become the task's own photos. */
    spec.photoIds.forEach(pid => { const ph = PHOTOS.find(x => x.id === pid); if(ph) PHOTOS.push(Object.assign({}, ph, {id:_pid++, kind:'task', task: code, addedAt: Date.now()})); });
  } else if(v && g){
    PHOTOS.push(Object.assign(_v2gProv(g.start + spec.at, room),
      {id:_pid++, seed: vsFrameSeed(room, spec.at), room, kind:'task', task: code, walk:'initial', addedAt: Date.now(), videoId: v.id, _vsRel: spec.at}));
  }
  /* What was said (or what Kai saw) becomes the task's first note. */
  if(spec.say && typeof USER_NOTES !== 'undefined'){
    const k = 'task:' + id, now = new Date();
    (USER_NOTES[k] || (USER_NOTES[k] = [])).unshift({
      who: spec.from === 'you' ? 'You' : 'Field agent',
      role: spec.from === 'you' ? 'AI Assisted Scoping' : 'Heard at ' + v2gT(spec.at) + (v ? ' · ' + v.name : ''),
      when: 'just now', _t: now.getTime(), body: spec.from === 'you' ? spec.say : '“' + spec.say + '”',
      src: {kind:'task', id, label: spec.n, group: room}});
  }
  if(spec.quiet) return id;
  /* Added by chat during a progress walk: new work, so it goes on the change order.
     (Quiet adds are the approved scope being seeded, not new work.) */
  if(typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress'){
    const nt = TASKS.find(x => x.id === id); if(nt) nt.status = 'not_started';
    if(typeof __CO_ADDED !== 'undefined') __CO_ADDED.add(id);
  }
  if(typeof toast === 'function') toast('Added ' + spec.n + ' to ' + room + (typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress' ? ' · change order' : ''));
  if(typeof renderAll === 'function') renderAll();
  if(VS.chatOpen) vsChatPaint();
  return id;
}
function vsDraftAdd(room, name){
  const l = vsDraftLines(room).find(x => x.task === name); if(!l) return;
  vsDraftState(room).added[name] = true;
  vsMakeTask(room, {n: name, at: l.at, opt: l.opt, tpl: vsTpl(room, l), say: l.say || l.note});
}
function vsDraftDismiss(room, name){
  vsDraftState(room).dismissed[name] = true;
  if(typeof toast === 'function') toast('Dismissed ' + name);
  if(typeof renderAll === 'function') renderAll();
  if(VS.chatOpen) vsChatPaint();
}

/* ── Scope with AI: one column for the whole project ─────────────────────
   Opens from the editor's tab bar and stays put while you move between
   groups. A request runs: say it → confirm the frames → pick the task. The
   task lands in the group with those frames and the request as its note. */
const VS_SPARK = '<svg class="vs-spark" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.5 3.4 1.6 5 6.5 6.5-4.9 1.5-6 3.1-6.5 6.5-.5-3.4-1.6-5-6.5-6.5C6.4 6.5 7.5 4.9 8 1.5z" fill="currentColor"/></svg>';
const VS_KAI_ICO = VS_SPARK;
/* AI Assisted Scoping: a checklist with a spark. */
const VS_AI_ICO = '<svg class="vs-ai-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.5 3.4 1.6 5 6.5 6.5-4.9 1.5-6 3.1-6.5 6.5-.5-3.4-1.6-5-6.5-6.5C6.4 6.5 7.5 4.9 8 1.5z" fill="currentColor"/></svg>';   // the spark
function vsAiCardHtml(g){
  return '';   // replaced by the button at the bottom right of the editor (vsFab)
  try{ if(!vsOn() || !VS) return ''; }catch(e){ return ''; }
  const room = g && g.key, v = room ? vsVid(room) : null;
  if(!v) return '';
  const open = VS.chatOpen;
  return `<button class="vs-ai-card${open ? ' on' : ''}" onclick="event.stopPropagation();${open ? 'vsChatClose()' : `vsChatOpen('${esc(room)}')`}">
    <span class="vs-ai-card-ic">${VS_SPARK}</span>
    <span class="vs-ai-card-t"><b>Scope with AI</b><small>${(() => { const n = vsIsRead(room) ? vsSuggOpen(room).length : 0; return open ? (n ? n + (n === 1 ? ' suggestion' : ' suggestions') + ' on the right. Add them or tell it what else needs doing.' : 'Open on the right. Tell it what needs doing.') : (n ? n + (n === 1 ? ' suggestion' : ' suggestions') + ' from the clip. Open to review them.' : 'Describe what needs doing. AI finds the photos and suggests the task.'); })()}</small></span>
    <span class="vs-ai-card-go">${open ? 'Close' : 'Start'}</span>
  </button>`;
}
function vsAiBtnHtml(){
  return '';   // moved beside the tasks
  /* The tab bar draws once before this module has loaded; skip that pass. */
  try{ if(!vsOn() || !VS) return ''; }catch(e){ return ''; }
  return `<button class="vs-ai-btn${VS.chatOpen ? ' on' : ''}" onclick="event.stopPropagation();VS.chatOpen ? vsChatClose() : vsChatOpen()"><span class="vs-ai-ic">${VS_SPARK}</span>Scope with AI</button>`;
}
/* What a request can turn into. Each idea has a few concrete options. */
const VS_IDEAS = [
  {k:['sink','faucet'], n:'Sink and faucet', rooms:['Kitchen','Bath 1','Primary Bath','Bathroom'], opts:[
    {t:'Replace sink and faucet', name:'Replace : undermount stainless with pull-down faucet'},
    {t:'Replace sink, keep faucet', name:'Replace : drop-in stainless, keep faucet'},
    {t:'Replace faucet', name:'Replace : faucet only, pull-down'}]},
  {k:['cabinet','cabinets','cupboard'], n:'Cabinets', opts:[
    {t:'Refinish cabinets', name:'Refinish : uppers and lowers, satin white'},
    {t:'Replace cabinet fronts', name:'Replace : shaker fronts on existing boxes'},
    {t:'Repair cabinet doors', name:'Repair : rehang doors, new hinges'}]},
  {k:['counter','countertop','countertops','tops','laminate'], n:'Countertops', opts:[
    {t:'Replace countertops with quartz', name:'Replace : quartz, eased edge'},
    {t:'Replace countertops with laminate', name:'Replace : laminate, postform'},
    {t:'Replace countertops with butcher block', name:'Replace : butcher block, oiled'}]},
  {k:['floor','flooring','vinyl','lvp','carpet'], n:'Flooring', opts:[
    {t:'Replace flooring with LVP', name:'Replace : LVP, click-lock'},
    {t:'Replace sheet vinyl flooring', name:'Replace : sheet vinyl'},
    {t:'Patch damaged flooring', name:'Repair : patch damaged area'}]},
  {k:['light','lighting','fixture','lamp'], n:'Light fixture', opts:[
    {t:'Replace light fixture', name:'Replace : flush-mount LED'},
    {t:'Install semi-flush light', name:'Replace : semi-flush, 3 light'},
    {t:'Repair light fixture', name:'Repair : new globe and socket'}]},
  {k:['paint','wall','walls','patch'], n:'Wall patch and paint', opts:[
    {t:'Paint walls', name:'Repaint : walls, eggshell'},
    {t:'Paint walls and ceiling', name:'Repaint : walls and ceiling'},
    {t:'Patch and touch up walls', name:'Repair : patch and spot paint'}]},
  {k:['outlet','outlets','switch','gfci'], n:'Outlets', opts:[
    {t:'Replace outlets with GFCI', name:'Replace : 2 GFCI outlets'},
    {t:'Replace outlet and switch covers', name:'Replace : all outlet and switch covers'},
    {t:'Add a new circuit', name:'Install : new circuit'}]},
  {k:['door','doors','knob','hinge'], n:'Door', opts:[
    {t:'Replace door hardware', name:'Replace : passage set and hinges'},
    {t:'Replace interior door', name:'Replace : interior slab door'},
    {t:'Rehang door', name:'Repair : plane and rehang'}]},
  {k:['dishwasher'], n:'Dishwasher', rooms:['Kitchen'], opts:[
    {t:'Replace dishwasher', name:'Replace : 24 in. stainless'},
    {t:'Repair dishwasher', name:'Repair : door latch and rack'}]},
  {k:['backsplash','tile'], n:'Backsplash', opts:[
    {t:'Install tile backsplash', name:'Install : 3x6 subway tile'},
    {t:'Install backsplash panel', name:'Install : peel-and-stick panel'}]},
  {k:['smoke','detector','detectors','carbon monoxide'], n:'Smoke detectors', opts:[
    {t:'Install smoke detectors', name:'Install : battery smoke detectors'},
    {t:'Install smoke and CO detectors', name:'Install : combination smoke and CO detectors'},
    {t:'Replace hardwired smoke detectors', name:'Replace : hardwired, interconnected'}]},
  {k:['hood','vent hood'], n:'Range hood', rooms:['Kitchen'], opts:[
    {t:'Replace range hood', name:'Replace : 30 in. under-cabinet, ducted'},
    {t:'Repair range hood', name:'Repair : new fan motor and light'},
    {t:'Install recirculating hood', name:'Install : 30 in. ductless'}]},
  {k:['crown','molding','moulding','trim'], n:'Crown molding', opts:[
    {t:'Install crown molding', name:'Install : 3-1/4 in. MDF crown, painted'},
    {t:'Replace baseboard trim', name:'Replace : 3-1/4 in. MDF base'},
    {t:'Repair and caulk trim', name:'Repair : re-nail, caulk and touch up'}]},
  {k:['fan'], n:'Ceiling fan', opts:[
    {t:'Replace ceiling fan', name:'Replace : 52 in. with light kit'},
    {t:'Replace with flush-mount fan', name:'Replace : 44 in. flush mount'}]},
  {k:['toilet'], n:'Toilet', opts:[
    {t:'Replace toilet', name:'Replace : elongated, comfort height'},
    {t:'Repair toilet fill valve', name:'Repair : fill valve and flapper'}]},
  {k:['vanity'], n:'Vanity', opts:[
    {t:'Replace vanity', name:'Replace : 36 in. vanity with top'},
    {t:'Replace with smaller vanity', name:'Replace : 30 in. vanity with top'}]},
  {k:['window','windows','screen','screens','blinds'], n:'Windows', opts:[
    {t:'Replace blinds', name:'Replace : 2 cordless blinds'},
    {t:'Replace window screens', name:'Replace : 2 screens'},
    {t:'Reseal windows', name:'Repair : reseal 2 windows'}]},
  {k:['gutter','gutters','fascia'], n:'Gutter repair', opts:[
    {t:'Re-hang gutter', name:'Repair : re-hang 20 lf and reseal'},
    {t:'Replace gutters', name:'Replace : 40 lf seamless'}]},
  {k:['roof','shingle','shingles','flashing'], n:'Roof repair', opts:[
    {t:'Replace missing shingles', name:'Repair : replace missing shingles'},
    {t:'Reseal chimney flashing', name:'Repair : reseal and fasten flashing'}]}
];
function vsIdeaAt(room, idea){
  /* The moment in the clip that best shows it: a draft line if one matches. */
  const l = vsLines(room).find(x => idea.k.some(k => ((x.task || '') + ' ' + (x.say || '') + ' ' + (x.note || '')).toLowerCase().indexOf(k) >= 0));
  if(l) return l.at;
  const v = vsVid(room), d = v ? v.dur : 80;
  return 6 + (v2gHash(room + idea.n) % Math.max(10, Math.floor(d - 12)));
}
/* Frames around that moment, from this video. Missing ones are pulled. */
function vsFramesAround(room, at){
  const v = vsVid(room), g = vsGrp(room); if(!v || !g) return [];
  const want = [Math.max(1, at - 5), at, at + 5];
  const out = [];
  want.forEach(t => {
    let p = PHOTOS.find(ph => ph.room === room && ph.kind === 'group' && (() => { const r = vsPhotoRel(ph, room); return r && r.vid === v.id && Math.abs(r.rel - t) <= 2; })());
    if(!p){
      p = Object.assign(_v2gProv(g.start + t, room), {id:_pid++, seed: vsFrameSeed(room, t), room, kind:'group', task:null, walk:'initial', addedAt: Date.now(), videoId: v.id, _vsRel: t});
      PHOTOS.push(p);
    }
    out.push(p.id);
  });
  return out;
}

VS.chatOpen = false; VS.chat = {};
function vsChatFor(room){
  const v = vsVid(room);
  /* Opened before the clip synced: start over now that it's here. */
  if(VS.chat[room] && !(v && VS.chat[room].noClip)) return VS.chat[room];
  const all = vsDraftLines(room), st = vsDraftState(room);
  const open = all.filter(l => !st.added[l.task] && !st.dismissed[l.task]).length;
  const msgs = [];
  if(v){
    msgs.push({who:'kai', kind:'lead', title:'I read ' + v.name + '.',
      text: !all.length ? 'I didn’t hear any tasks in it.'
          : open ? 'I heard ' + all.length + (all.length === 1 ? ' task, and it’s' : ' tasks, and they’re') + ' in Draft tasks.'
          : 'I heard ' + all.length + (all.length === 1 ? ' task' : ' tasks') + ', and you’ve reviewed ' + (all.length === 1 ? 'it' : 'all of them') + '.'});
    msgs.push({who:'kai', kind:'ask'});
  } else {
    msgs.push({who:'kai', kind:'lead', title:'No video here yet.', text:'Once this group’s video syncs from the Capture app, I can scope from it.'});
  }
  return (VS.chat[room] = {msgs, step:'ask', job:null, noClip: !v});
}
function vsChatOpen(room, noFocus){
  const was = VS.chatOpen;
  if(room && typeof selGroupKey !== 'undefined' && selGroupKey !== room && typeof selectGroup === 'function') selectGroup(room);
  VS.chatOpen = true;
  if(room && VS.chatRoom && VS.chatRoom !== room && typeof thLeave === 'function') thLeave(VS.chatRoom);
  if(room) VS.chatRoom = room;
  /* Reviewing a group's video means seeing it: the right side opens on Media,
     scoped to this group, where its videos and stills live. */
  if(typeof workMode !== 'undefined' && workMode !== 'pano' && typeof setWorkMode === 'function') setWorkMode('pano');
  document.body.classList.add('vs-chat-left');
  /* The chat takes the scope list's place at the list's own width. */
  vsChatMount(); vsChatPaint(); vsFabPaint();
  if(typeof renderAll === 'function') renderAll();
  if(!noFocus) setTimeout(() => { const i = document.getElementById('vsChatIn'); if(i) i.focus(); }, 220);
}
function vsChatClose(){
  VS._logRoom = null;
  if(typeof fvDrop === 'function') fvDrop();
  if(typeof thLeave === 'function') thLeave(VS.chatRoom);
  VS.chatOpen = false; VS.chatClosedByUser = true; VS.zoom = null; document.body.classList.remove('vs-chat-left');
  const a = document.getElementById('vsChat');
  if(a){ a.id = ''; a.classList.add('is-out'); const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; setTimeout(() => a.remove(), reduce ? 0 : 400); }
  if(typeof renderAll === 'function') renderAll();
}
function vsChatMount(){
  if(document.getElementById('vsChat')) return;
  const host = document.querySelector('.body > .sidebar') || document.querySelector('.sidebar');
  if(!host) return;
  const a = document.createElement('aside'); a.id = 'vsChat'; a.className = 'vs-chat vs-chat-left'; a.setAttribute('aria-label', 'AI Assisted Scoping');
  host.appendChild(a);
}
function vsChatRoom(){ return (typeof selGroupKey !== 'undefined' && selGroupKey) ? selGroupKey : null; }
function vsSyncedRooms(){ return (typeof ROOMS !== 'undefined' ? ROOMS : []).filter(r => !!vsVid(r)); }

function vsChatMsgHtml(room, m, i, last){
  const C = vsChatFor(room);
  if(m.who === 'you') return `<div class="vc-you"><p>${esc(m.text)}</p></div>`;
  if(m.kind === 'lead' && i === 0 && vsVid(room)){
    const all = vsDraftLines(room), n = vsSuggOpen(room).length;
    const tx = !vsIsRead(room) ? 'Looking for tasks in it now.'
      : !all.length ? 'I didn’t hear any tasks in it.'
      : n ? 'I heard ' + all.length + (all.length === 1 ? ' task' : ' tasks') + '. Add the ones you want.'
      : 'I heard ' + all.length + (all.length === 1 ? ' task' : ' tasks') + ', and you’ve reviewed ' + (all.length === 1 ? 'it' : 'all of them') + '.';
    const ttl = vsIsRead(room) ? m.title : 'Reading ' + vsVid(room).name + '…';
    const tx2 = vsIsRead(room) && all.length ? 'I found ' + all.length + (all.length === 1 ? ' task' : ' tasks') + '. We’ll review them one at a time.' : tx;
    if(typeof thInitLead === 'function') return thInitLead(room, all.length);
    return `<div class="vc-lead"><b>${esc(ttl)}</b><p>${esc(tx2)}</p></div>${vsIsRead(room) ? arHtml(room) : vsSuggHtml(room)}`;
  }
  if(m.kind === 'find' && typeof thFindHtml === 'function') return thFindHtml(room, m);
  if(m.kind === 'lead') return `<div class="vc-lead"><b>${esc(m.title)}</b><p>${esc(m.text)}</p></div>`;
  /* Chatting to add tasks lives on the progress walk; the initial review is suggestions only. */
  if(m.kind === 'ask' && typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress') return '';
  if(m.kind === 'ask' && !(typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress')) return '';
  if(m.kind === 'ask') return `<div class="vc-kai"><p>What task do you want to add to the ${esc(room)} next?</p><p class="vc-eg">Tip: Name the work and what it’s on, like “replace the dishwasher” or “refinish the cabinets.”</p></div>`;
  if(m.kind === 'text') return `<div class="vc-kai"><p>${esc(m.text)}</p></div>`;
  /* Your own task runs the same steps, in the same card, as a suggestion:
     task › photos › option › line items. Finished steps leave nothing behind;
     the added row is the record. */
  const J = C.job;
  if(['task', 'photos', 'opt', 'items'].indexOf(m.kind) >= 0){
    if(!(J && C.step === m.kind && i === last)) return '';
    let body = '', acts = '';
    if(m.kind === 'task'){
      body = `<div class="ar-q"><span class="ar-q-hd">You asked</span><p>“${esc(J.text)}”</p></div>
        <div class="ar-lbl">Which task is this?</div>
        <div class="ar-opts">${J.tasks.map((t, j) => `<button class="ar-opt${t.n === J.task ? ' on' : ''}" onclick="event.stopPropagation();vsChatTask(${j})"><span class="ar-radio"></span><span class="ar-opt-t"><b>${esc(t.n)}</b></span></button>`).join('')}
          <button class="ar-opt vc-ns-opt${J.task === VS_NS ? ' on' : ''}" onclick="event.stopPropagation();vsChatTaskNs()"><span class="ar-radio"></span><span class="ar-opt-t"><b>Non-standard task</b><small>${J.tasks.length ? 'None of these fit. Create custom task' : 'Nothing in your templates matches. Create custom task'}</small></span></button></div>
        ${J.task === VS_NS ? `<div class="ar-lbl">Task name</div>
          <input class="ar-name" id="vsNsName" type="text" value="${esc(J.nsName || '')}" oninput="vsChatNs('name',this.value)" onclick="event.stopPropagation()" aria-label="Task name">
          <div class="ar-lbl">Option</div>
          <input class="ar-name vc-ns-in" type="text" value="${esc(J.nsOpt || '')}" placeholder="Describe the work, like “Repair : re-latch door”" oninput="vsChatNs('opt',this.value)" onclick="event.stopPropagation()" aria-label="Option">
          <div class="ar-lbl">Price</div>
        <label class="ar-pr ar-pr-lg${_arNum(J.nsPrice) > 0 ? '' : ' is-need'}" onclick="event.stopPropagation()"><span>$</span><input type="text" inputmode="decimal" placeholder="Price for the work" value="${_arNum(J.nsPrice) > 0 ? Math.round(_arNum(J.nsPrice)) : ''}" oninput="vsChatNs('price',this.value)" onclick="event.stopPropagation()" aria-label="Price"></label>
          <p class="ar-hint">Non-standard tasks have no line items. Enter the price for the work.</p>` : ''}`;
      acts = `<button class="ar-go" ${J.task && (J.task !== VS_NS || (String(J.nsName || '').trim() && _arNum(J.nsPrice) > 0)) ? '' : 'disabled'} onclick="event.stopPropagation();vsChatStep('photos')">Next: photos</button><button class="ar-skip" onclick="event.stopPropagation();vsChatCancel()">Cancel</button>`;
    } else if(m.kind === 'photos'){
      const sel = J.photos, ids = m.ids || [], picked = m.picked || [], groups = m.groups || [];
      const open = !!(VS.find && VS.find.ctx.kind === 'chat' && VS.find.ctx.room === room);
      const shown = [...picked.filter(id => ids.indexOf(id) >= 0).reverse(), ...ids.filter(id => picked.indexOf(id) < 0)];
      const n = ids.filter(id => sel[id]).length;
      const tile = id => { const p = PHOTOS.find(x => x.id === id); if(!p) return '';
        const at = vsPhotoRel(p, room), on = !!sel[id];
        return `<div class="ar-th${on ? ' on' : ''}${id === VS.fvNew ? ' fv-new' : ''}">
          <button class="ar-th-img" style="background:${_photoBg(p, 0)}" onclick="event.stopPropagation();vsChatTogglePh(${id})" aria-label="${on ? 'Unselect photo' : 'Select photo'}">${at ? `<span class="ar-th-at">${(p._fvFrom ? fvEsc(p._fvFrom) + ' · ' : '') + fvT(at.rel)}</span>` : ''}</button>
          <button class="ar-th-ck" onclick="event.stopPropagation();vsChatTogglePh(${id})" aria-pressed="${on}" aria-label="${on ? 'Unselect photo' : 'Select photo'}">${on ? AR_CK : ''}</button></div>`; };
      const heard = groups.length ? `<div class="ar-q"><span class="ar-q-hd">Kai heard “${fvEsc(m.word)}” at ${groups.map(gp => `<button class="vs-ts" onclick="event.stopPropagation();fvOpenChat(${gp.at})" title="Look around ${fvT(gp.at)} in the video">${fvT(gp.at)}</button>`).join('')}</span><p>“${fvMark(groups[0].t, groups[0].word)}”</p></div>` : '';
      body = `${heard}<div class="ar-lbl">Photos <em>${n} of ${ids.length} selected</em></div>
        ${shown.length ? `<div class="ar-ths">${shown.map(tile).join('')}</div>` : ''}
        <p class="ar-hint">${ids.length ? 'Selected photos go with this task.' : 'Grab frames from the video to add photos to this task.'}</p>
        ${open ? fvInlineHtml() : ids.length ? `<button class="fv-link" onclick="event.stopPropagation();fvOpenChat()">${FV_ICO}<span>Not what you need?</span><u>Find in video</u></button>` : ''}`;
      /* A non-standard task has no options or line items: photos are the last step. */
      const ns = J.task === VS_NS, goFn = ns ? 'vsChatAdd()' : "vsChatStep('opt')", goLbl = ns ? 'Add to scope' : 'Next: options';
      acts = open
        ? (n ? `<button class="ar-go${ns ? ' is-add' : ''}" onclick="event.stopPropagation();${goFn}">${goLbl}</button>` : '')
        : !ids.length
        ? `<button class="ar-skip" onclick="event.stopPropagation();${goFn}">${ns ? 'Add without photos' : 'Continue without photos'}</button><button class="fv-findbtn" onclick="event.stopPropagation();fvOpenChat()">${FV_ICO}Find in video</button>`
        : `<button class="ar-go${ns ? ' is-add' : ''}" onclick="event.stopPropagation();${goFn}">${goLbl}</button><button class="ar-skip is-back" onclick="event.stopPropagation();vsChatBack()">Back</button>`;
    } else if(m.kind === 'opt'){
      body = `<div class="ar-lbl">Options</div>
        <div class="ar-opts">${J.opts.map((o, j) => `<button class="ar-opt${J.opt === j ? ' on' : ''}" onclick="event.stopPropagation();vsChatOpt(${j})">
          <span class="ar-radio"></span><span class="ar-opt-t"><b>${esc(o.t)}</b>${o.product ? `<small>${esc(o.product)}</small>` : ''}</span></button>`).join('')}</div>`;
      acts = `<button class="ar-go" ${J.opt == null ? 'disabled' : ''} onclick="event.stopPropagation();vsChatStep('items')">Next: line items</button><button class="ar-skip is-back" onclick="event.stopPropagation();vsChatBack()">Back</button>`;
    } else {
      body = `<div class="ar-lbl">Line items</div><p class="ar-hint">Check the items that apply.</p>
        ${arLinesHtml(J.lines, 'job', room)}`;
      acts = `<button class="ar-go is-add" ${_arNeedsPrice(J.lines) ? 'disabled' : ''} onclick="event.stopPropagation();vsChatAdd()">Add to scope</button><button class="ar-skip is-back" onclick="event.stopPropagation();vsChatBack()">Back</button>`;
    }
    return `<div class="ar"><div class="ar-cur vc-job">
      <div class="ar-cur-hd"><b>${esc(vsJobName(J))}</b><span class="ar-of">New task</span></div>${J.task === VS_NS ? '<span class="ar-ns">Non-standard task</span>' : ''}
      <div class="ar-body">${body}</div>
      ${acts ? `<div class="ar-acts">${acts}</div>` : ''}
    </div></div>`;
  }
  if(m.kind === 'added') return vsAddedRowHtml(m.n, [m.opt, m.total].filter(Boolean).join(' · '), m.ids || []);
  return '';
}
function vsChatPaint(){
  const a = document.getElementById('vsChat'); if(!a || !VS.chatOpen) return;
  const room = vsChatRoom();
  const v = room ? vsVid(room) : null;
  let log;
  if(!room){
    const rs = vsSyncedRooms();
    log = `<div class="vc-lead"><span class="vc-spark">${VS_SPARK}</span><b>Pick a room to scope.</b><p>I work from a room’s video. ${rs.length ? 'These rooms have one:' : 'No room has a video yet.'}</p></div>
      ${rs.length ? `<div class="vc-rooms">${rs.map(r => `<button class="vc-room" onclick="event.stopPropagation();selectGroup('${esc(r)}')">${esc(r)}</button>`).join('')}</div>` : ''}`;
  } else if(typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress'){
    /* The walk's suggestions, then the chat: name a task, and it runs the same steps. */
    const C = vsChatFor(room);
    log = thHtml(room) + `<div class="vc-chat">${C.msgs.map((m, i) => i === 0 ? '' : vsChatMsgHtml(room, m, i, C.msgs.length - 1)).join('')}</div>`;
  } else {
    const C = vsChatFor(room);
    log = C.msgs.map((m, i) => vsChatMsgHtml(room, m, i, C.msgs.length - 1)).join('');
  }
  const can = !!(room && v && vsChatFor(room).step === 'ask');
  /* With the video open in a step, repaints keep it where it sits on screen and keep the search box focused. */
  const lg0 = document.getElementById('vsChatLog'), pl0 = document.getElementById('fvInline');
  const anchor = VS.find && lg0 && pl0 ? {st: lg0.scrollTop, top: pl0.getBoundingClientRect().top} : null;
  const _c0 = lg0 && lg0.querySelector('.ar-cur[data-key]'), keep0 = _c0 ? {key: _c0.dataset.key, st: lg0.scrollTop} : null, st0 = lg0 ? lg0.scrollTop : 0;
  const act0 = document.activeElement, keepQ = !!(act0 && act0.id === 'fvQ'), qss = keepQ ? act0.selectionStart : 0;
  const _pw = typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress';
  a.innerHTML = `<div class="vc-in${_pw ? ' is-pw' : ''}">
    <div class="vc-hd">
      <button class="vc-back" onclick="event.stopPropagation();vsChatClose()" aria-label="Back to the scope" title="Back to the scope"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><path d="M13 8H3.5M7.5 4L3.5 8l4 4"/></svg></button>
      <div class="vc-hd-t"><span class="vc-hd-ic">${VS_AI_ICO}</span><b>${esc(room || 'Scope')}</b><small>${_pw ? 'Progress walk' : 'AI Assisted Scoping'}</small></div>
      ${room ? (() => { const ts = TASKS.filter(t => t.room === room); const tot = ts.reduce((s0, t) => s0 + (parseFloat(String(t.cost || '0').replace(/[^0-9.-]/g, '')) || 0), 0); return `<span class="vc-hd-sum">${ts.length} ${ts.length === 1 ? 'task' : 'tasks'} · $${Math.round(tot).toLocaleString('en-US')}</span>`; })() : ''}
    </div>
    <div class="vc-log" id="vsChatLog">${log}</div>
    <div class="vc-foot">
      ${_pw && typeof thCtaHtml === 'function' ? thCtaHtml(room) : ''}
    </div>
  </div>`;
  const lg = document.getElementById('vsChatLog'), pl = document.getElementById('fvInline');
  /* Keep the room under the newest section across repaints, so the view doesn't jump. */
  if(lg && VS._sp && VS._sp.room === room && VS._logRoom === room && VS._sp.h){ const sp = document.createElement('div'); sp.className = 'th-spacer'; sp.style.height = VS._sp.h + 'px'; lg.appendChild(sp); }
  if(lg && anchor && pl){ lg.scrollTop = anchor.st; lg.scrollTop += pl.getBoundingClientRect().top - anchor.top; }
  else if(lg){ const c = lg.querySelector('.ar-cur');
    if(c && keep0 && c.dataset.key === keep0.key) lg.scrollTop = keep0.st;
    else if(lg.querySelector('.th-day') && VS._logRoom === room) lg.scrollTop = st0; /* thread: keep the reader's place */
    else if(VS._logRoom !== room) thLandNewest(); /* first open: newest section at the top; older is above */
    else if(c && room && vsIsRead(room)) lg.scrollTop = Math.max(0, c.offsetTop - 80); else lg.scrollTop = lg.scrollHeight; }
  VS._logRoom = room;
  if(keepQ){ const q = document.getElementById('fvQ'); if(q){ q.focus(); try{ q.setSelectionRange(qss, qss); }catch(e){} } }
  if(pl) fvStripScroll();
  if(VS.zoom) arZoomPaint();
  arOneFit();
  if(typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress') thAfterPaint(room);
  vsChatTyping();
  /* The header lines up with the editor's tab bar. */
  const tb = document.getElementById('workHdr'), hd = a.querySelector('.vc-hd');
  if(tb && hd) hd.style.height = tb.offsetHeight + 'px';
}
/* "Suggestions" sits on the right under the bar: a nudge for what to type.
   Tapping one fills the box so they can edit before sending. */
function vcHintList(room){
  const have = TASKS.filter(t => t.room === room).map(t => (t.name || '').toLowerCase());
  return VS_IDEAS.filter(x => !x.rooms || x.rooms.indexOf(room) >= 0)
    .filter(x => !x.k.some(k => have.some(h => h.indexOf(k) >= 0)))
    .slice(0, 3).map(x => x.opts[0].t);
}
function vcHintsHtml(room, can){
  const hs = vcHintList(room); if(!hs.length) return '';
  return `<div class="vc-hints${VS.hints ? ' open' : ''}">
    ${VS.hints ? `<div class="vc-hint-list">${hs.map(h => `<button type="button" class="vc-hint-chip" ${can ? '' : 'disabled'} onclick="event.stopPropagation();vcHintUse(this.textContent)">${esc(h)}</button>`).join('')}</div>` : ''}
    <button type="button" class="vc-hint-tog" onclick="event.stopPropagation();VS.hints=!VS.hints;vsChatPaint()">Suggestions<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"><path d="${VS.hints ? 'M3 7.5l3-3 3 3' : 'M3 4.5l3 3 3-3'}"/></svg></button>
  </div>`;
}
function vcHintUse(t){
  const i = document.getElementById('vsChatIn'); if(!i || i.disabled) return;
  i.value = t; VS.hints = false; vsChatPaint();
  const j = document.getElementById('vsChatIn'); if(j){ j.value = t; j.focus(); j.setSelectionRange(t.length, t.length); vsChatTyping(); }
}
function vsChatTyping(){
  const f = document.getElementById('vsChatForm'), i = document.getElementById('vsChatIn');
  if(f && i) f.classList.toggle('has-text', !!i.value.trim());
}
/* Voice: a short listen, then the words land in the box to edit or send. */
const VS_SAMPLE_SAY = {'Kitchen':'The sink is rusted through and the faucet goes with it.', 'Bath 1':'The vanity is water damaged at the base, replace it.',
  'Living Room':'The ceiling fan wobbles, swap it out.', 'Garage':'The garage door opener is dead.'};
function vsChatListen(){
  VS.listening = true; vsChatPaint();
  clearTimeout(VS.listenT); VS.listenT = setTimeout(vsChatListenStop, 2200);
}
function vsChatListenStop(){
  if(!VS.listening) return;
  clearTimeout(VS.listenT); VS.listening = false;
  const room = vsChatRoom();
  vsChatPaint();
  const i = document.getElementById('vsChatIn');
  if(i){ i.value = VS_SAMPLE_SAY[room] || 'The light fixture is broken, replace it.'; i.focus(); vsChatTyping(); }
}
/* An added task, the same row whether it came from a suggestion or the chat:
   first photo (or an empty box when it has none), name, option, Added. */
function vsRowThumbHtml(ids){
  const ph = (ids || []).map(id => PHOTOS.find(x => x.id === id)).filter(Boolean);
  return ph.length
    ? `<span class="vs-added-th" style="background:${_photoBg(ph[0], 0)}" title="${ph.length} ${ph.length === 1 ? 'photo' : 'photos'}"><em>${ph.length}</em></span>`
    : `<span class="vs-added-th is-none" title="No photos"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"><rect x="2" y="3.5" width="12" height="9"/><path d="M2 14L14 2"/></svg></span>`;
}
function vsAddedRowHtml(n, sub, ids){
  return `<div class="vs-added">${vsRowThumbHtml(ids)}<span class="ar-row-t"><b>${esc(n)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="vc-card-chip">Added</span></div>`;
}
function vsChatSend(text, asTask){
  text = String(text || '').trim(); if(!text) return;
  const room = vsChatRoom(); if(!room || !vsVid(room)) return;
  const C = vsChatFor(room); if(C.step !== 'ask') return;
  /* Asking about earlier videos looks back through the thread instead of adding a task. */
  if(!asTask && typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress' && typeof thFind === 'function' && TH_ASK.test(text)){
    C.msgs.push({who:'you', text}); vsChatPaint();
    setTimeout(() => { C.msgs.push({who:'kai', kind:'find', text, res: thFind(room, text)}); vsChatPaint();
      const lg = document.getElementById('vsChatLog'); if(lg) lg.scrollTop = lg.scrollHeight; }, 350);
    return;
  }
  if(!asTask) C.msgs.push({who:'you', text});
  const q = text.toLowerCase();
  /* The thing named first wins: "dishwasher door latch" is about the dishwasher. */
  let idea = null, word = '', best = 1e9;
  VS_IDEAS.forEach(it => it.k.forEach(k => { const m = new RegExp('\\b' + k).exec(q); if(m && (m.index < best || (m.index === best && k.length > word.length))){ best = m.index; idea = it; word = k; } }));
  vsChatPaint();
  setTimeout(() => {
    /* Nothing in the templates matches: it can still go in as a non-standard task. */
    const tasks = idea ? vsMyTasks(room, idea) : [];
    if(!idea){ const ws = fvWords(q).filter(w => w.length > 3); word = ws[0] || ''; }
    /* If they said the work ("replace", "repair"…), the task that starts with it is picked for them. */
    const vm = /\b(replace|repair|refinish|install|repaint|paint|patch|rehang|reseal)\b/.exec(q);
    const pre = vm ? tasks.find(t => t.n.toLowerCase().indexOf(vm[1]) === 0) : null;
    const nsName = text.replace(/[.!?\s]+$/, ''), nsCap = nsName.charAt(0).toUpperCase() + nsName.slice(1);
    C.job = {text, idea, word, tasks, task: pre ? pre.n : (idea ? null : VS_NS), nsName: nsCap, nsOpt: '', at: 0, photos: {}, photosMsg: null, opts: null, opt: null, lines: null, linesFor: null};
    C.step = 'task';
    C.msgs.push({who:'kai', kind:'task'});
    vsChatPaint();
  }, 450);
}
/* A task outside the templates: named and described by hand, priced in the editor. */
const VS_NS = '__ns';
function vsJobName(J){ return J.task === VS_NS ? (J.nsName || 'Non-standard task') : (J.task || (J.idea ? J.idea.n : '')); }
function vsChatTaskNs(){ const x = _vsJob(); if(!x) return; if(x.J.task !== VS_NS){ x.J.task = VS_NS; x.J.opts = null; x.J.opt = null; x.J.lines = null; x.J.linesFor = null; } vsChatPaint(); setTimeout(() => { const i = document.getElementById('vsNsName'); if(i){ i.focus(); i.select(); } }, 30); }
function vsChatNs(k, v){
  const x = _vsJob(); if(!x) return;
  if(k === 'name') x.J.nsName = v; else if(k === 'price') x.J.nsPrice = v; else x.J.nsOpt = v;
  const go = document.querySelector('.vc-job .ar-go'); if(go) go.disabled = !(String(x.J.nsName || '').trim() && _arNum(x.J.nsPrice) > 0);
  if(k === 'price'){ const l = document.querySelector('.vc-job .ar-pr-lg'); if(l) l.classList.toggle('is-need', !(_arNum(v) > 0)); }
  const hd = document.querySelector('.vc-job .ar-cur-hd b'); if(hd && k === 'name') hd.textContent = v.trim() || 'Non-standard task';
}
/* Tasks a request could be: the room's templates for that thing first, then the general ones. */
function vsMyTasks(room, idea){
  const out = [];
  _arTplList(room).forEach(t => { const s = (t.n + ' ' + (t.say || '')).toLowerCase(); if(idea.k.some(k => s.indexOf(k) >= 0)) out.push({n: t.n}); });
  idea.opts.forEach(o => { if(!out.some(x => x.n === o.t)) out.push({n: o.t}); });
  return out.slice(0, 4);
}
/* Options for the chosen task, priced the same way as a suggestion's. */
function vsMyOpts(room, J){
  const all = arOpts(room, {l: {task: J.task, say: ''}});
  const verb = J.task.toLowerCase().split(' ')[0];
  const f = all.filter(o => o.t.toLowerCase().indexOf(verb) === 0);
  return f.length ? f : all;
}
function _vsJob(){ const room = vsChatRoom(); const C = room && vsChatFor(room); return C && C.job ? {room, C, J: C.job} : null; }
function vsChatTask(j){
  const x = _vsJob(); if(!x) return; const t = x.J.tasks[j]; if(!t) return;
  if(x.J.task !== t.n){ x.J.task = t.n; x.J.opts = null; x.J.opt = null; x.J.lines = null; x.J.linesFor = null; }
  vsChatPaint();
}
function vsChatStep(to){
  fvDrop();
  const x = _vsJob(); if(!x) return; const {room, C, J} = x;
  const m = C.msgs[C.msgs.length - 1];
  if(to === 'photos'){
    if(!J.task || (J.task === VS_NS && !String(J.nsName || '').trim())) return;
    m.chose = vsJobName(J);
    if(!J.photosMsg){
      /* Kai can't see the frames, so it searches what was said and pulls stills around each match. */
      const hits = vsAudioHits(room, [J.word].concat(J.idea ? J.idea.k.filter(k => k !== J.word) : []).filter(Boolean));
      const groups = [], ids = [];
      hits.forEach(h => { const g = vsStillsAround(room, h.at).filter(id => ids.indexOf(id) < 0); g.forEach(id => ids.push(id)); groups.push({word: h.word, at: h.at, t: h.t, ids: g}); });
      ids.forEach(id => { J.photos[id] = true; });
      J.at = hits[0] ? hits[0].at : 0;
      J.photosMsg = {who:'kai', kind:'photos', word: J.word, groups, ids, picked: []};
    }
    C.msgs.push(J.photosMsg);
  } else if(to === 'opt'){
    m.kept = Object.keys(J.photos).filter(k => J.photos[k]).map(Number);
    if(!J.opts) J.opts = vsMyOpts(room, J);
    C.msgs.push({who:'kai', kind:'opt'});
  } else if(to === 'items'){
    if(J.opt == null) return;
    const o = J.opts[J.opt];
    m.chose = o.t + ' · ' + (o.custom ? 'price in editor' : _arMoney(o.qty * (o.rate + o.parts)));
    if(!J.lines || J.linesFor !== J.opt){ J.lines = arLines(o, []); J.linesFor = J.opt; }
    C.msgs.push({who:'kai', kind:'items'});
  } else return;
  C.step = to;
  vsChatPaint();
}
function vsChatBack(){
  fvDrop();
  const x = _vsJob(); if(!x) return; const C = x.C;
  if(C.msgs.length < 2 || C.msgs[C.msgs.length - 2].who !== 'kai') return;
  C.msgs.pop();
  C.step = C.msgs[C.msgs.length - 1].kind;
  vsChatPaint();
}
/* Drop the request in progress. */
function vsChatCancel(){
  const x = _vsJob(); if(!x) return; const C = x.C;
  fvDrop();
  while(C.msgs.length && C.msgs[C.msgs.length - 1].who === 'kai') C.msgs.pop();
  C.msgs.push({who:'kai', kind:'text', text:'Okay, I didn’t add it. What task do you want to add next?'});
  C.step = 'ask'; C.job = null;
  vsChatPaint();
}
function vsChatTogglePh(id){
  const x = _vsJob(); if(!x) return;
  x.J.photos[id] = !x.J.photos[id]; vsChatPaint();
}
function vsChatPhotosOk(){ vsChatStep('opt'); }
function vsChatOpt(j){
  const x = _vsJob(); if(!x) return;
  x.J.opt = j; vsChatPaint();
}
function vsChatLine(j){
  const x = _vsJob(); if(!x || !x.J.lines || !x.J.lines[j]) return;
  x.J.lines[j].on = !x.J.lines[j].on; vsChatPaint();
}
function vsChatAdd(){
  fvDrop();
  const x = _vsJob(); if(!x) return; const {room, C, J} = x;
  if(J.task === VS_NS) return vsChatAddNs(x);
  if(J.opt == null || !J.lines || _arNeedsPrice(J.lines)) return;
  const o = J.opts[J.opt], kept = Object.keys(J.photos).filter(id => J.photos[id]).map(Number);
  const tot = arTotal(J), p = J.lines.find(l => l.k === 'p'), lab = J.lines.find(l => l.k === 'l');
  const on = J.lines.filter(l => l.on).length;
  const m = C.msgs[C.msgs.length - 1];
  m.chose = on + (on === 1 ? ' item' : ' items') + ' · ' + _arMoney(tot);
  /* A draft for the same thing is settled by this. */
  if(J.idea) vsDraftLines(room).forEach(l => { if(J.idea.k.some(kw => (l.task || '').toLowerCase().indexOf(kw) >= 0)) vsDraftState(room).added[l.task] = true; });
  vsMakeTask(room, {n: J.task, at: J.at, opt: o.t, photoIds: kept, say: J.text, from: 'you',
    tpl: o.custom ? {gc:'', product:'Parts and labor', qty: o.qty + ' ' + o.unit, rate: _arMoney(tot / (o.qty || 1)), cost: _arMoney(tot)}
                  : {gc: o.gc || '', product: p && p.on ? p.name : '', qty: o.qty + ' ' + o.unit, rate: lab && lab.on ? _arMoney(lab.each) : '', cost: _arMoney(tot)}});
  const ats = kept.map(id => { const ph = PHOTOS.find(z => z.id === id); const r = ph && vsPhotoRel(ph, room); return r ? r.rel : null; }).filter(z => z != null).sort((a, b) => a - b);
  C.msgs.push({who:'kai', kind:'added', n: J.task, opt: o.t, total: _arMoney(tot), ids: kept.slice(), photos: kept.length, thumb: kept[0],
    range: ats.length ? (ats.length > 1 ? fvT(ats[0]) + '–' + fvT(ats[ats.length - 1]) : fvT(ats[0])) : '', note: J.text});
  C.msgs.push({who:'kai', kind:'text', text:'Any other task to add to the ' + room + '?'});
  C.step = 'ask'; C.job = null;
  vsChatPaint();
}

function vsChatAddNs(x){
  const {room, C, J} = x;
  const name = String(J.nsName || '').trim(); if(!name) return;
  const opt = String(J.nsOpt || '').trim() || 'Non-standard', price = _arNum(J.nsPrice); if(!(price > 0)) return;
  const kept = Object.keys(J.photos).filter(id => J.photos[id]).map(Number);
  const m = C.msgs[C.msgs.length - 1]; m.kept = kept;
  const id = vsMakeTask(room, {n: name, at: J.at, opt, photoIds: kept, say: J.text, from: 'you',
    tpl: {gc:'', product:'Parts and labor', qty:'1 ea', rate: _arMoney(price), cost: _arMoney(price)}});
  const t = TASKS.find(z => z.id === id); if(t) t.nonStandard = true;
  C.msgs.push({who:'kai', kind:'added', n: name, opt: 'Non-standard · ' + opt, total: _arMoney(price), ids: kept.slice(), photos: kept.length, thumb: kept[0], note: J.text});
  C.msgs.push({who:'kai', kind:'text', text:'Any other task to add to the ' + room + '?'});
  C.step = 'ask'; C.job = null;
  vsChatPaint();
}

/* Keep the column on the group you're looking at. */
(function(){
  const _sg = (typeof selectGroup === 'function') ? selectGroup : null;
  if(!_sg) return;
  window.selectGroup = function(key){ const r = _sg.apply(this, arguments); if(VS.chatOpen) setTimeout(vsChatPaint, 0); return r; };
})();

/* Hover line for a still: which video, and when in it. */
function vsStillMeta(p){
  if(!vsOn() || !p) return null;
  const at = vsPhotoRel(p, p.room); if(!at) return null;
  const v = (typeof VIDEOS !== 'undefined') ? VIDEOS.find(x => x.id === at.vid) : null;
  return v ? {name: v.name, at: v2gT(at.rel)} : null;
}



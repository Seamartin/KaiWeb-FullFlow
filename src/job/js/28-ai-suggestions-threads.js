/* ══ AI Assisted Scoping: review suggestions one at a time ═════════════
   Each suggestion runs the same steps before the next one opens:
   1 Task and its photos (keep or drop each still; click to enlarge)
   2 Option   3 Line items   → Save, then on to the next. */
VS.rev = {}; VS.zoom = null;
function arState(room){
  if(VS.rev[room]) return VS.rev[room];
  const st = vsDraftState(room);
  const items = vsDraftLines(room).map(l => ({l, phase:'task', photos:null, ids:null, opt:null, lines:null,
    status: st.added[l.task] ? 'added' : st.dismissed[l.task] ? 'skipped' : 'open'}));
  const r = {items, i: Math.max(0, items.findIndex(x => x.status === 'open'))};
  return (VS.rev[room] = r);
}
function arIds(room, it){
  if(it.ids) return it.ids;
  const v = vsVid(room), g = vsGrp(room); it.photos = {}; it.ids = [];
  if(!v || !g) return it.ids;
  const n = 4 + v2gHash(room + it.l.task) % 5;             // 4 to 8 stills near the moment
  const offs = [0, -3, 3, -6, 6, -9, 9, -12].slice(0, n).sort((a, b) => a - b);
  offs.forEach(o => {
    const t = Math.max(1, it.l.at + o);
    let p = PHOTOS.find(ph => ph.room === room && ph.kind === 'group' && (() => { const r = vsPhotoRel(ph, room); return r && r.vid === v.id && Math.abs(r.rel - t) <= 1; })());
    if(!p){ p = Object.assign(_v2gProv(g.start + t, room), {id:_pid++, seed: vsFrameSeed(room, t), room, kind:'group', task:null, walk:'initial', addedAt: Date.now(), videoId: v.id, _vsRel: t}); PHOTOS.push(p); }
    it.ids.push(p.id); it.photos[p.id] = true;   // only clear stills come through; all start selected
  });
  return it.ids;
}
function _arNum(v){ return parseFloat(String(v || '0').replace(/[^0-9.-]/g, '')) || 0; }
function _arMoney(n){ return '$' + Math.round(n).toLocaleString('en-US'); }
/* Line items, with prices you can override. A pre-defined task arrives
   priced and the price is editable; a custom line arrives empty and needs a
   price before the task can be added. ctx is 'ar' (suggestion cards) or
   'job' (a task you asked for in the chat). */
function arLinesHtml(lines, ctx, room){
  const R = esc(room || '');
  const tog = j => ctx === 'job' ? `vsChatLine(${j})` : `arToggleLine('${R}',${j})`;
  const pr = j => ctx === 'job' ? `vsChatLinePrice(${j},this.value)` : `arLinePrice('${R}',${j},this.value)`;
  const tot = lines.filter(x => x.on).reduce((a, x) => a + x.qty * x.each, 0);
  const need = lines.some(x => x.on && x.custom && !(x.each > 0));
  return `<div class="ar-lines" data-ctx="${ctx}">${lines.map((x, j) => `<div class="ar-li${x.on ? ' on' : ''}" role="checkbox" aria-checked="${x.on}" tabindex="0" onclick="if(event.target.closest('.ar-pr'))return;event.stopPropagation();${tog(j)}">
      <span class="ar-box">${x.on ? AR_CK : ''}</span><span class="ar-li-t"><b>${esc(x.name)}</b><small>${esc(x.sub)} · ${x.qty} ${esc(x.unit)}</small></span>${x.heard ? '<span class="ar-sug">Heard</span>' : ''}
      ${x.on
        ? `<label class="ar-pr${x.custom && !(x.each > 0) ? ' is-need' : ''}${x.priced ? ' is-edited' : ''}" onclick="event.stopPropagation()"><span>$</span><input type="text" inputmode="decimal" aria-label="Price for ${esc(x.name)}" value="${x.each > 0 ? Math.round(x.qty * x.each) : ''}" placeholder="${x.custom ? 'Price' : '0'}" oninput="${pr(j)}" onclick="event.stopPropagation()"></label>`
        : `<span class="ar-li-p">${x.each > 0 ? _arMoney(x.qty * x.each) : '—'}</span>`}</div>`).join('')}
    <div class="ar-tot"><span>Task total</span><b class="ar-tot-v">${need ? '<em class="ar-pie">Add a price</em>' : _arMoney(tot)}</b></div></div>`;
}
/* Typing a price updates the total and the button in place, so the field keeps focus. */
function _arPricePaint(lines, scope){
  const tot = lines.filter(x => x.on).reduce((a, x) => a + x.qty * x.each, 0);
  const need = lines.some(x => x.on && x.custom && !(x.each > 0));
  const root = scope || document;
  const tv = root.querySelector('.ar-tot-v'); if(tv) tv.innerHTML = need ? '<em class="ar-pie">Add a price</em>' : _arMoney(tot);
  const go = root.querySelector('.ar-go.is-add'); if(go){ go.disabled = need || !lines.some(x => x.on); const m = go.querySelector('.ar-go-amt'); if(m) m.textContent = need ? '' : ' · ' + _arMoney(tot); }
  root.querySelectorAll('.ar-li').forEach((row, j) => { const x = lines[j]; if(!x) return; row.classList.toggle('on', !!x.on); const b = row.querySelector('.ar-box'); if(b) b.innerHTML = x.on ? AR_CK : ''; const l = row.querySelector('.ar-pr'); if(l){ l.classList.toggle('is-need', !!(x.custom && !(x.each > 0))); l.classList.toggle('is-edited', !!x.priced); } });
}
function _arSetPrice(x, v){ const n = _arNum(v); x.each = x.qty ? n / x.qty : n; x.priced = true; if(n > 0) x.on = true; }
function arLinePrice(room, j, v){ const it = _arCur(room); if(!it || !it.lines || !it.lines[j]) return; _arSetPrice(it.lines[j], v); _arPricePaint(it.lines, document.querySelector('#vsChat .ar-cur')); }
function vsChatLinePrice(j, v){ const x = _vsJob(); if(!x || !x.J.lines || !x.J.lines[j]) return; _arSetPrice(x.J.lines[j], v); _arPricePaint(x.J.lines, document.querySelector('#vsChat .vc-job') || document.querySelector('#vsChat')); }
function _arNeedsPrice(lines){ return (lines || []).some(x => x.on && x.custom && !(x.each > 0)); }
/* Tasks the suggestion could become: Kai's pick first, then the room's other templates. */
function _arTplList(room){ return (typeof V2G_TPL !== 'undefined') ? (V2G_TPL[room] || V2G_TPL[VS_SAY_ALIAS[room]] || []) : []; }
function arTasks(room, it){
  const l = it.l, out = [{n:l.task, tag:'Suggested'}];
  if(l.custom) return out;
  const q = (l.task + ' ' + (l.say || '')).toLowerCase();
  const idea = VS_IDEAS.find(x => x.k.some(k => q.indexOf(k) >= 0));
  if(idea){ idea.opts.forEach(o => { if(out.length < 4 && !out.some(x => x.n === o.t) && o.t.toLowerCase() !== l.task.toLowerCase()) out.push({n:o.t}); }); return out; }
  /* No idea matched: only templates that share a word with what was said.
     Never fill the list with unrelated tasks — a smoke detector offered as
     cabinets or flooring reads as Kai not listening. */
  const said = new Set(fvWords(l.task + ' ' + (l.say || '')).map(w => w.replace(/s$/, '')));
  const tl = l.tpl ? ((typeof V2G_TPL !== 'undefined' && V2G_TPL[l.tpl[0]]) || []) : _arTplList(room);
  tl.forEach(t => { if(out.length >= 4 || out.some(x => x.n === t.n)) return;
    if(fvWords(t.n).some(w => w.length > 3 && said.has(w.replace(/s$/, '')))) out.push({n:t.n}); });
  return out;
}
function _arTask(it){ if(it.ns) return String(it.nsName || '').trim() || 'Non-standard task'; return it.taskSel || (it.l.custom && it.nameEdit) || it.l.task; }
/* Every suggestion can become a non-standard task: none of the templates fit,
   so the reviewer names it and describes the work. No options or line items;
   it is priced in the editor. */
function arPickNs(room){
  const it = _arCur(room); if(!it) return;
  if(!it.ns){ it.ns = true; if(it.nsName == null) it.nsName = it.l.task; it.opt = null; it.lines = null; it.optSeen = false; it.optHeard = null; }
  vsChatPaint();
  setTimeout(() => { const i = document.getElementById('arNsName'); if(i){ i.focus(); i.select(); } }, 30);
}
function arNsSet(room, k, v){
  const it = _arCur(room); if(!it) return;
  if(k === 'name') it.nsName = v; else if(k === 'price') it.nsPrice = v; else it.nsOpt = v;
  const ok = !!(String(it.nsName || '').trim() && _arNum(it.nsPrice) > 0);
  const go = document.querySelector('#vsChat .ar-cur .ar-go'); if(go) go.disabled = !ok;
  const amt = document.querySelector('#vsChat .ar-cur .ar-go-amt'); if(amt) amt.textContent = ok ? ' · ' + _arMoney(_arNum(it.nsPrice)) : '';
  if(k === 'price'){ const l = document.querySelector('#vsChat .ar-cur .ar-pr-lg'); if(l) l.classList.toggle('is-need', !(_arNum(v) > 0)); }
  const hd = document.querySelector('#vsChat .ar-cur .ar-cur-hd b'); if(hd && k === 'name') hd.textContent = v.trim() || 'Non-standard task';
}
function arSaveNs(room){
  fvDrop();
  const it = _arCur(room); if(!it || !it.ns) return;
  const name = String(it.nsName || '').trim(); if(!name) return;
  const opt = String(it.nsOpt || '').trim() || 'Non-standard', price = _arNum(it.nsPrice); if(!(price > 0)) return;
  const kept = (it.ids || []).filter(id => it.photos && it.photos[id]);
  it.status = 'added'; vsDraftState(room).added[it.l.task] = true; it.keptIds = kept.slice();
  it.saved = 'Non-standard · ' + opt + ' · ' + _arMoney(price);
  _arNext(room);
  const id = vsMakeTask(room, {n: name, at: it.l.at, opt, photoIds: kept, say: it.l.say || it.l.note,
    tpl: {gc:'', product:'Parts and labor', qty:'1 ea', rate: _arMoney(price), cost: _arMoney(price)}});
  const t = TASKS.find(z => z.id === id); if(t) t.nonStandard = true;
}
function arName(room, v){ const it = _arCur(room); if(it) it.nameEdit = v.trim() || null; }
function arOpts(room, it){
  const l = it.l, name = _arTask(it);
  if(l.custom) return [{t:'Custom work', custom:true, gc:'', product:'', qty:l.custom.qty, unit:l.custom.unit, parts:0, rate:0}];
  let tpl = name === l.task ? vsTpl(room, l) : null;
  if(!tpl){ const tl = l.tpl ? ((typeof V2G_TPL !== 'undefined' && V2G_TPL[l.tpl[0]]) || []) : _arTplList(room); tpl = tl.find(x => x.n === name) || null; }
  if(tpl && tpl.opts && tpl.opts.length) return tpl.opts.map(o => ({t:o.name, gc:tpl.gc, product:[o.brand, o.product].filter(Boolean).join(' '), qty:_arNum(o.qty) || 1, unit:o.unit || 'ea', parts:_arNum(o.parts), rate:_arNum(o.rate)}));
  const q = (name + ' ' + (name === l.task ? (l.say || '') : '')).toLowerCase();
  const idea = VS_IDEAS.find(x => x.n === name) || VS_IDEAS.find(x => x.k.some(k => q.indexOf(k) >= 0));
  const base = idea ? idea.opts.map(o => o.name) : [l.opt || ('Replace : ' + name.toLowerCase())];
  if(name === l.task && l.opt && base.indexOf(l.opt) < 0) base.unshift(l.opt);
  return base.map((n, k) => { const h = v2gHash(room + n);
    return {t:n, gc:'', product:'', qty:1, unit:'ea', parts: 40 + h % 260, rate: 120 + (h >> 3) % 520 - k * 20}; });
}
function arLines(o, heard){
  heard = heard || [];
  const out = [];
  if(o.custom){ const x = {k:'c', name:'Parts and labor', sub:'Custom work', qty:o.qty, unit:o.unit, each:0, custom:true}; x.heard = heard.indexOf('c') >= 0; x.on = x.heard; return [x]; }
  if(o.product || o.parts) out.push({k:'p', name: o.product || 'Materials', sub:'Parts', qty:o.qty, unit:o.unit, each:o.parts});
  out.push({k:'l', name:'Labor', sub:'Install', qty:o.qty, unit:o.unit, each:o.rate});
  out.push({k:'h', name:'Haul away and disposal', sub:'Disposal', qty:1, unit:'ea', each:85});
  out.forEach(x => { x.heard = heard.indexOf(x.k) >= 0; x.on = x.heard; });
  return out;
}
/* Only what was said in the video comes preselected: the task, an option, line items. */
function _arSaidOpt(it){ const l = it.l; if(l.custom) return 0; if(_arTask(it) !== l.task) return null; if(l.sayOpt != null) return l.sayOpt; return l.opt && !l.tpl ? 0 : null; }
function arTotal(it){ return (it.lines || []).filter(x => x.on).reduce((a, x) => a + x.qty * x.each, 0); }
const AR_CK = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M2.5 6.5L5 9L9.5 3.5"/></svg>';
const AR_STEPS = [['task','Task'], ['photos','Photos'], ['opt','Options'], ['items','Line items']];
function arHtml(room){
  const R = arState(room), n = R.items.length;
  if(!n) return '';
  const done = R.items.filter(x => x.status !== 'open').length;
  const added = R.items.filter(x => x.status === 'added');
  if(done === n){
    return `<div class="ar">
      <div class="ar-hd"><span>Suggested tasks</span><em>All ${n} reviewed</em></div>
      <div class="ar-fin">${AR_CK}<span>${added.length} of ${n} added to the ${esc(room)} scope.</span></div>
      <div class="ar-list">${R.items.map((it, k) => it.status === 'added'
        ? vsAddedRowHtml(_arTask(it), it.saved, it.keptIds || [])
        : `<button class="vs-added is-skipped" onclick="event.stopPropagation();arReopen('${esc(room)}',${k})">${vsRowThumbHtml(it.ids ? it.ids.filter(id => it.photos && it.photos[id]) : [])}<span class="ar-row-t"><b>${esc(it.l.task)}</b><small>Skipped · not in the scope</small></span><span class="ar-tag ar-reopen">Open</span></button>`).join('')}</div>
      ${R.items.some(x => x.status === 'skipped') ? '<p class="ar-skipnote">Skipped tasks aren’t added to the scope. Open one to review it.</p>' : ''}
    </div>`;
  }
  const it = R.items[R.i], k = R.i;
  const next = R.items.filter((x, j) => j > k && x.status === 'open').map(x => x.l.task);
  return `<div class="ar">
    ${arOne(room) ? arOneHtml(room, it, k, n) : arCurHtml(room, it, k, n)}
    ${next.length ? `<div class="ar-next">Up next: ${next.map(esc).join(', ')}</div>` : ''}
  </div>`;
}
function arStepsHtml(room, it){
  const cur = AR_STEPS.findIndex(s => s[0] === it.phase);
  return `<div class="ar-steps">${AR_STEPS.map((s, j) => `<button class="ar-st${j === cur ? ' on' : ''}${j < cur ? ' done' : ''}" ${j < cur ? `onclick="event.stopPropagation();arStep('${esc(room)}','${s[0]}')"` : 'disabled'}><i>${j < cur ? AR_CK : j + 1}</i>${s[1]}</button>`).join('<span class="ar-sep">›</span>')}</div>`;
}
function arCurHtml(room, it, k, n){
  const l = it.l, R = esc(room);
  let body = '', acts = '', note = '';
  if(it.phase === 'task'){
    const ts = arTasks(room, it), sel = _arTask(it);
    if(l.custom) body = `<div class="ar-q"><span class="ar-q-hd">Kai heard at ${vsTs(room, l.at)}</span><p>“${esc(l.say || l.note || '')}”</p></div>
      <div class="ar-lbl">Task name</div>
      <input class="ar-name" type="text" value="${esc(sel)}" oninput="arName('${R}',this.value)" onclick="event.stopPropagation()" aria-label="Task name">
      <p class="ar-hint">Nothing in your templates matches this, so it will be added as a non-standard task. Edit the name if it’s off.</p>`;
    else body = `<div class="ar-q"><span class="ar-q-hd">Kai heard at ${vsTs(room, l.at)}</span><p>“${esc(l.say || l.note || '')}”</p></div>
      <div class="ar-lbl">Which task is this?</div>
      <div class="ar-opts">${ts.map((t, j) => `<button class="ar-opt${!it.ns && t.n === sel ? ' on' : ''}" onclick="event.stopPropagation();arPickTask('${R}',${j})"><span class="ar-radio"></span><span class="ar-opt-t"><b>${esc(t.n)}</b></span>${t.tag ? `<span class="ar-sug">${t.tag}</span>` : ''}</button>`).join('')}
        <button class="ar-opt vc-ns-opt${it.ns ? ' on' : ''}" onclick="event.stopPropagation();arPickNs('${R}')"><span class="ar-radio"></span><span class="ar-opt-t"><b>Non-standard task</b><small>None of these fit. Create custom task</small></span></button></div>
      ${it.ns ? `<div class="ar-lbl">Task name</div>
        <input class="ar-name" id="arNsName" type="text" value="${esc(it.nsName || '')}" oninput="arNsSet('${R}','name',this.value)" onclick="event.stopPropagation()" aria-label="Task name">
        <div class="ar-lbl">Option</div>
        <input class="ar-name vc-ns-in" type="text" value="${esc(it.nsOpt || '')}" placeholder="Describe the work, like “Repair : re-latch door”" oninput="arNsSet('${R}','opt',this.value)" onclick="event.stopPropagation()" aria-label="Option">
        <div class="ar-lbl">Price</div>
        <label class="ar-pr ar-pr-lg${_arNum(it.nsPrice) > 0 ? '' : ' is-need'}" onclick="event.stopPropagation()"><span>$</span><input type="text" inputmode="decimal" placeholder="Price for the work" value="${_arNum(it.nsPrice) > 0 ? Math.round(_arNum(it.nsPrice)) : ''}" oninput="arNsSet('${R}','price',this.value)" onclick="event.stopPropagation()" aria-label="Price"></label>
        <p class="ar-hint">Non-standard tasks have no line items. Enter the price for the work.</p>` : ''}`;
    acts = `<button class="ar-go" ${it.ns && !(String(it.nsName || '').trim() && _arNum(it.nsPrice) > 0) ? 'disabled' : ''} onclick="event.stopPropagation();arStep('${R}','photos')">Next: photos</button><button class="ar-skip" onclick="event.stopPropagation();arSkip('${R}')">Skip task</button>`;
    note = 'Skipped tasks won’t be added. You can reopen them at the end.';
  } else if(it.phase === 'photos'){
    const ids = arIds(room, it), sel = ids.filter(id => it.photos[id]).length;
    /* With the video open, frames taken from it collect under the player, next to "Use this frame". */
    const fvOn = !!(VS.find && VS.find.ctx.kind === 'ar' && VS.find.ctx.room === room), pk = it.picked || [];
    const thHtml = id => { const p = PHOTOS.find(x => x.id === id); if(!p) return '';
        const at = vsPhotoRel(p, room), on = !!it.photos[id];
        return `<div class="ar-th${on ? ' on' : ''}${id === VS.fvNew ? ' fv-new' : ''}">
          <button class="ar-th-img" style="background:${_photoBg(p, 0)}" onclick="event.stopPropagation();arZoom('${R}',${id})" aria-label="See larger">${at ? `<span class="ar-th-at">${v2gT(at.rel)}</span>` : ''}</button>
          <button class="ar-th-ck" onclick="event.stopPropagation();arTogglePh('${R}',${id})" aria-pressed="${on}" aria-label="${on ? 'Unselect photo' : 'Select photo'}">${on ? AR_CK : ''}</button></div>`; };
    const top = [...pk.filter(id => ids.indexOf(id) >= 0).reverse(), ...ids.filter(id => pk.indexOf(id) < 0)];
    body = `<div class="ar-lbl">Photos <em>${sel} of ${ids.length} selected</em></div>
      ${top.length ? `<div class="ar-ths">${top.map(thHtml).join('')}</div>` : ''}
      <p class="ar-hint">${ids.length ? 'Selected photos go with this task. Click a photo to see it larger.' : 'No photos. The task will be added without any.'}</p>
      ${fvOn ? fvInlineHtml()
        : ids.length ? `<button class="fv-link" onclick="event.stopPropagation();fvOpenAr('${R}')">${FV_ICO}<span>Not what you need?</span><u>Find in video</u></button>`
        : `<button class="fv-findbtn" onclick="event.stopPropagation();fvOpenAr('${R}')">${FV_ICO}Find in video</button>`}`;
    acts = it.ns
      ? `<button class="ar-go is-add" onclick="event.stopPropagation();arSaveNs('${R}')">Add to scope${R_isLast(room, k) ? '' : ' · next task'}</button><button class="ar-skip is-back" onclick="event.stopPropagation();arStep('${R}','task')">Back</button>`
      : `<button class="ar-go" onclick="event.stopPropagation();arStep('${R}','opt')">Next: options</button><button class="ar-skip is-back" onclick="event.stopPropagation();arStep('${R}','task')">Back</button>`;
  } else if(it.phase === 'opt'){
    const opts = arOpts(room, it);
    body = `<div class="ar-lbl">Options</div>${it.optHeard == null ? '<p class="ar-hint">No option was mentioned in the video. Pick one.</p>' : ''}
      <div class="ar-opts">${opts.map((o, j) => `<button class="ar-opt${it.opt === j ? ' on' : ''}" onclick="event.stopPropagation();arPickOpt('${R}',${j})">
        <span class="ar-radio"></span><span class="ar-opt-t"><b>${esc(o.t)}</b>${o.product ? `<small>${esc(o.product)}</small>` : ''}</span>${j === it.optHeard ? '<span class="ar-sug">Heard</span>' : ''}</button>`).join('')}</div>`;
    acts = `<button class="ar-go" ${it.opt == null ? 'disabled' : ''} onclick="event.stopPropagation();arStep('${R}','items')">Next: line items</button><button class="ar-skip is-back" onclick="event.stopPropagation();arStep('${R}','photos')">Back</button>`;
  } else {
    const last = R_isLast(room, k);
    body = `<div class="ar-lbl">Line items</div><p class="ar-hint">${(it.lines || []).some(x => x.heard) ? 'Items marked Heard came from the video. Check any others that apply.' : 'Check the items that apply.'}</p>
      ${arLinesHtml(it.lines, 'ar', room)}`;
    acts = `<button class="ar-go is-add" ${_arNeedsPrice(it.lines) ? 'disabled' : ''} onclick="event.stopPropagation();arSave('${R}')">Add to scope${last ? '' : ' · next task'}</button><button class="ar-skip is-back" onclick="event.stopPropagation();arStep('${R}','opt')">Back</button>`;
  }
  return `<div class="ar-cur" data-key="${esc(room)}|${k}|${it.phase}">
    <div class="ar-cur-hd"><b>${esc(_arTask(it))}</b><span class="ar-of">${arOf(room, it, k, n)}</span></div>${l.custom || it.ns ? '<span class="ar-ns">Non-standard task</span>' : ''}
    <div class="ar-body">${body}</div>
    <div class="ar-acts">${acts}</div>
    ${note ? `<p class="ar-skipnote">${note}</p>` : ''}
  </div>`;
}
/* ── One card: the whole suggestion at once ───────────────────────────
   Trying it on the Primary Bedroom. The task is Kai's suggestion or a
   custom one, so there's no list of near-matches to pick through; photos,
   the option and the line items sit below it, already filled in from what
   was heard. Add to scope is pinned to the bottom of the column. */
function arOne(room){ return true; }
/* One-card line items: each line carries its own qty, parts and labor (per unit). */
function arOneLines(o, heard){
  heard = heard || [];
  const mk = (k, name, qty, unit, parts, labor, on) => ({k, name, qty, unit, parts, labor, each: parts + labor, heard: on, on});
  if(o.custom) return [mk('c', 'New Line Item', o.qty || 1, o.unit || 'ea', 0, 0, true)];
  const main = heard.indexOf('p') >= 0 || heard.indexOf('l') >= 0;
  return [mk('m', o.product || o.t.replace(/^[A-Za-z]+ : /, '').replace(/^./, c => c.toUpperCase()), o.qty, o.unit, o.parts || 0, o.rate || 0, main),
          mk('h', 'Haul away and disposal', 1, 'ea', 0, 85, heard.indexOf('h') >= 0)];
}
function _aoNeed(lines){ return !(lines || []).some(x => x.on) || (lines || []).some(x => x.on && !(x.qty > 0 && x.each > 0)); }
function arOneLinesHtml(it, room){
  const R = esc(room), lines = it.lines || [];
  const f = (j, k, v, lab, money) => `<label class="ao-f${money ? ' is-money' : ''}" onclick="event.stopPropagation()"><span class="ao-fl">${lab}</span><span class="ao-in">${money ? '<i>$</i>' : ''}<input type="text" inputmode="decimal" value="${money ? Number(v || 0).toFixed(2) : v}" aria-label="${lab}" oninput="arOneSet('${R}',${j},'${k}',this.value)" onfocus="this.select()" onclick="event.stopPropagation()"></span></label>`;
  const ro = (k, v, lab, money) => `<span class="ao-f is-ro"><span class="ao-fl">${lab}</span><span class="ao-in">${money ? '$' + Number(v || 0).toFixed(2) : v}</span></span>`;
  return `<div class="ao-lines">${lines.map((x, j) => `<div class="ao-li${x.on ? ' on' : ''}">
      <button type="button" class="ao-li-hd" role="checkbox" aria-checked="${x.on}" onclick="event.stopPropagation();arToggleLine('${R}',${j})"><span class="ar-box">${x.on ? AR_CK : ''}</span><b>${esc(x.name)}</b><span class="ao-lt" data-lt="${j}">${_aoLt(x)}</span></button>
      <div class="ao-row">${x.on ? f(j, 'qty', x.qty, 'Qty') + f(j, 'parts', x.parts, 'Parts', 1) + f(j, 'labor', x.labor, 'Labor', 1)
                                 : ro('qty', x.qty, 'Qty') + ro('parts', x.parts, 'Parts', 1) + ro('labor', x.labor, 'Labor', 1)}</div>
    </div>`).join('')}</div>
    <div class="ar-tot ao-tot"><span>Task total</span><b class="ar-tot-v">${_aoTotHtml(lines)}</b></div>`;
}
function _aoLt(x){ const v = x.on ? (x.qty || 0) * ((x.parts || 0) + (x.labor || 0)) : 0; return '$' + v.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}); }
function _aoTotHtml(lines){ return _aoNeed(lines) ? '<em class="ao-need">Add quantity and prices to add to scope.</em>' : _arMoney(arTotal({lines})); }
/* Typing updates the total and the button in place, so the field keeps focus. */
function arOneSet(room, j, k, v){
  const it = _arCur(room); if(!it || !it.lines || !it.lines[j]) return; const x = it.lines[j];
  x[k] = _arNum(v); x.each = (x.parts || 0) + (x.labor || 0); x.priced = true;
  const root = document.querySelector('#vsChat .ar-cur'); if(!root) return;
  const tv = root.querySelector('.ar-tot-v'); if(tv) tv.innerHTML = _aoTotHtml(it.lines);
  const lt = root.querySelector('[data-lt="' + j + '"]'); if(lt) lt.textContent = _aoLt(x);
  const go = root.querySelector('.ar-go.is-add'); if(go){ const need = _aoNeed(it.lines); go.disabled = need; const m = go.querySelector('.ar-go-amt'); if(m) m.textContent = need ? '' : ' · ' + _arMoney(arTotal(it)); }
}
const AO_THUMB = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M6.5 3.5h7.2c.8 0 1.5.6 1.6 1.4l.9 6c.1 1-.6 1.8-1.6 1.8H11l.6 2.7c.2 1-.5 1.9-1.5 1.9h-.3L6.5 12V3.5z"/><path d="M3.5 3.5h3V12h-3z"/></svg>';
/* Thumbs down: optional written feedback. Enter or Send submits, empty is fine. */
function aoFbOpen(room){
  const it = _arCur(room); if(!it) return; aoFbClose();
  const host = document.querySelector('#vsChat .ao-acts'); if(!host) return;
  const el = document.createElement('div'); el.className = 'ao-fbp'; el.onclick = e => e.stopPropagation();
  el.innerHTML = `<div class="ao-fbp-in" role="dialog" aria-label="Feedback on this suggestion">
    <div class="ao-fbp-hd"><b>Not a great suggestion?</b><button type="button" class="ao-fbp-x" aria-label="Close" onclick="aoFbClose()">✕</button></div>
    <p>Tell us what was off about this task suggestion. This is optional.</p>
    <textarea id="aoFbTxt" rows="3" placeholder="Ex: wrong task, Kai misheard, already in the scope">${esc(it.fbText || '')}</textarea>
    <div class="ao-fbp-acts"><button type="button" class="ao-fbp-send" onclick="aoFbSend('${esc(room)}')">Send</button></div></div>`;
  host.appendChild(el);
  const ta = el.querySelector('textarea'); ta.focus();
  ta.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); aoFbSend(room); } if(e.key === 'Escape') aoFbClose(); });
}
function aoFbClose(){ document.querySelectorAll('.ao-fbp').forEach(x => x.remove()); }
function aoFbSend(room){
  const it = _arCur(room); const ta = document.getElementById('aoFbTxt');
  if(it){ it.fb = true; it.fbText = ta ? ta.value.trim() : ''; }
  aoFbClose(); if(typeof toast === 'function') toast('Thanks for the feedback', 'Kai uses it to improve suggestions');
  vsChatPaint();
}
/* Prev / Next walk the suggestions. Next moves on without adding (it can be
   reopened at the end); Prev steps back to the one before that isn't added. */
function arPrev(room){
  fvDrop(); const R = arState(room);
  for(let j = R.i - 1; j >= 0; j--){ const x = R.items[j]; if(x.status === 'added') continue;
    if(x.status === 'skipped'){ x.status = 'open'; delete vsDraftState(room).dismissed[x.l.task]; }
    R.i = j; if(typeof renderAll === 'function') renderAll(); vsChatPaint(); return; }
}
function _arHasPrev(room){ const R = arState(room); return R.items.some((x, j) => j < R.i && x.status !== 'added'); }
/* As many photos as fit on one row; "Show N more" only when some don't. */
function arOneFit(){
  _arFitWatch();
  const row = document.querySelector('#vsChat .ar-one-row'); if(!row) return;
  const kids = Array.from(row.children); if(!kids.length) return;
  const top = kids[0].offsetTop; let fit = 0;
  kids.forEach(k => { const vis = k.offsetTop === top && k.offsetLeft + k.offsetWidth <= row.clientWidth + 1; k.style.visibility = vis ? '' : 'hidden'; if(vis) fit++; });
  const more = kids.length - fit, btn = row.parentNode.querySelector('.ar-more');
  if(btn){ btn.hidden = more <= 0; btn.textContent = 'Show ' + more + ' more'; }
}
window.addEventListener('resize', () => { try{ arOneFit(); }catch(e){} });
/* The column resizes without the window: watch it directly. */
let _arFitRO = null;
function _arFitWatch(){
  if(_arFitRO || typeof ResizeObserver === 'undefined') return;
  const c = document.getElementById('vsChat'); if(!c) return;
  _arFitRO = new ResizeObserver(() => { try{ arOneFit(); }catch(e){} }); _arFitRO.observe(c);
}
function _arOneInit(room, it){
  arIds(room, it);
  if(!it.ns && it.opt == null && !it.optSeen){
    it.optSeen = true; it.taskSel = null;
    const j = _arSaidOpt(it);
    if(j != null){ const o = arOpts(room, it)[j]; if(o){ it.opt = j; it.optHeard = j; it.lines = arOneLines(o, it.l.sayItems); } }
  }
}
function arPickSug(room){ const it = _arCur(room); if(!it) return; if(it.ns || it.taskSel){ it.ns = false; it.taskSel = null; it.opt = null; it.lines = null; it.optSeen = false; it.optHeard = null; } vsChatPaint(); }
function arOneHtml(room, it, k, n){
  _arOneInit(room, it);
  const l = it.l, R = esc(room), ids = it.ids || [], sel = ids.filter(id => it.photos[id]).length;
  const fvOn = !!(VS.find && VS.find.ctx.kind === 'ar' && VS.find.ctx.room === room), pk = it.picked || [];
  const th = id => { const p = PHOTOS.find(x => x.id === id); if(!p) return '';
    const at = vsPhotoRel(p, room), on = !!it.photos[id];
    return `<div class="ar-th${on ? ' on' : ''}${id === VS.fvNew ? ' fv-new' : ''}">
      <button class="ar-th-img" style="background:${_photoBg(p, 0)}" onclick="event.stopPropagation();arZoom('${R}',${id})" aria-label="See larger">${at ? `<span class="ar-th-at">${v2gT(at.rel)}</span>` : ''}</button>
      <button class="ar-th-ck" onclick="event.stopPropagation();arTogglePh('${R}',${id})" aria-pressed="${on}" aria-label="${on ? 'Unselect photo' : 'Select photo'}">${on ? AR_CK : ''}</button></div>`; };
  const base = [...pk.filter(id => ids.indexOf(id) >= 0).reverse(), ...ids.filter(id => pk.indexOf(id) < 0)];
  const opts = arOpts(room, it);
  const tot = arTotal(it), can = !it.taskOff && it.opt != null && !!it.lines && !_aoNeed(it.lines);
  const body = `<div class="ar-q"><span class="ar-q-hd">Kai heard at ${vsTs(room, l.at)}</span><p>“${esc(l.say || l.note || '')}”</p></div>
    <div class="ar-one-sec">
      <div class="ar-lbl">Task</div>
      <button type="button" class="ar-opt ao-ck ao-task${it.taskOff ? '' : ' on'}" role="checkbox" aria-checked="${!it.taskOff}" onclick="event.stopPropagation();arTaskTog('${R}')"><span class="ar-box">${it.taskOff ? '' : AR_CK}</span><span class="ar-opt-t"><b>${esc(_arTask(it))}</b></span></button>
    </div>
    <div class="ar-one-sec">
      <div class="ar-lbl">Photos <em>${sel} of ${ids.length} selected</em></div>
      ${base.length ? `<div class="ar-ths${it.allPh ? '' : ' ar-one-row'}">${base.map(th).join('')}</div>` : ''}
      ${fvOn ? fvInlineHtml() : `<div class="ar-ph-links">${it.allPh ? '' : `<button class="ar-more" hidden onclick="event.stopPropagation();arAllPh('${R}')">Show more</button>`}<button class="fv-link" onclick="event.stopPropagation();fvOpenAr('${R}')">${FV_ICO}<span>${ids.length ? 'Not what you need?' : 'No photos.'}</span><u>Find in video</u></button></div>`}
    </div>
    <div class="ar-one-sec">
      <div class="ar-lbl">Options</div>
      <div class="ar-opts">${opts.map((o, j) => `<button class="ar-opt ao-ck${it.opt === j ? ' on' : ''}" role="checkbox" aria-checked="${it.opt === j}" onclick="event.stopPropagation();arPickOpt('${R}',${j})">
        <span class="ar-box">${it.opt === j ? AR_CK : ''}</span><span class="ar-opt-t"><b>${esc(o.t)}</b>${o.product ? `<small>${esc(o.product)}</small>` : ''}</span></button>`).join('')}</div>
    </div>
    ${it.opt != null && it.lines ? `<div class="ar-one-sec"><div class="ar-lbl">Line items</div>${arOneLinesHtml(it, room)}</div>`
      : `<div class="ar-one-sec"><div class="ar-tot ao-tot"><span>Task total</span><b class="ar-tot-v"><em class="ao-need">${it.taskOff ? 'Check the task to add it to scope.' : 'Pick an option to add to scope.'}</em></b></div></div>`}`;
  const acts = `<span class="ao-fb-wrap"><button class="ao-fb${it.fb ? ' is-sent' : ''}" aria-label="Not a great suggestion" onclick="event.stopPropagation();aoFbOpen('${R}')">${AO_THUMB}</button><span class="ao-tip" role="tooltip">${it.fb ? 'Thanks. Kai got your feedback on this suggestion.' : 'Not a great suggestion? Let Kai know so it can do better.'}</span></span>
    <button class="ar-skip ao-prev" ${_arHasPrev(room) ? '' : 'disabled'} onclick="event.stopPropagation();arPrev('${R}')">Prev</button>
    <button class="ar-go is-add" ${can ? '' : 'disabled'} onclick="event.stopPropagation();arSave('${R}')">Add to scope<span class="ar-go-amt">${can ? ' · ' + _arMoney(tot) : ''}</span></button>
    <button class="ar-skip ao-next" onclick="event.stopPropagation();arSkip('${R}')">Skip</button>`;
  return `<div class="ar-cur ar-one" data-key="${esc(room)}|${k}|one">
    <div class="ar-cur-hd"><b>${esc(_arTask(it))}</b><span class="ar-of">${arOf(room, it, k, n)}</span></div>
    <div class="ar-body">${body}</div>
    <div class="ar-acts ao-acts">${acts}</div>
  </div>`;
}
/* One segment per suggested task: yellow = current, black = added, hatched = skipped. */
function arSegs(R){
  return `<div class="ar-segs">${R.items.map((it, j) => `<i class="${it.status === 'added' ? 'is-added' : it.status === 'skipped' ? 'is-skipped' : j === R.i ? 'is-cur' : ''}" title="${esc(it.l.task)}"></i>`).join('')}</div>`;
}
function arOf(room, it, k, n){
  if(typeof IV === 'undefined' || !IV[room] || !IV[room].injected) return (k + 1) + ' of ' + n;
  const R = arState(room), set = R.items.filter(x => !!x.v2 === !!it.v2 && (it.v2 || x.status === 'open' || x === it));
  return (set.indexOf(it) + 1) + ' of ' + set.length;
}
function R_isLast(room, k){ const R = arState(room); return !R.items.some((x, j) => j !== k && x.status === 'open'); }
function _arCur(room){ const R = arState(room); return R.items[R.i]; }
function arGo(room, k){ fvDrop(); const R = arState(room); if(R.items[k] && R.items[k].status === 'open'){ R.i = k; vsChatPaint(); } }
function arAllPh(room){ const it = _arCur(room); if(it){ it.allPh = true; vsChatPaint(); } }
function arTogglePh(room, id){ const it = _arCur(room); if(!it || !it.photos) return; it.photos[id] = !it.photos[id]; vsChatPaint(); }
function arStep(room, ph){ fvDrop(); const it = _arCur(room); if(!it) return; if(ph === 'items' && it.opt == null) return;
  if(ph === 'opt' && it.opt == null && !it.optSeen){ it.optSeen = true; const j = _arSaidOpt(it); if(j != null){ const o = arOpts(room, it)[j]; if(o){ it.opt = j; it.optHeard = j; it.lines = arLines(o, it.l.sayItems); } } }
  it.phase = ph; vsChatPaint(); }
function arPickTask(room, j){ const it = _arCur(room); if(!it) return; const t = arTasks(room, it)[j]; if(!t) return; if(it.ns){ it.ns = false; it.taskSel = t.n; it.opt = null; it.lines = null; it.optSeen = false; it.optHeard = null; } else if(_arTask(it) !== t.n){ it.taskSel = t.n; it.opt = null; it.lines = null; it.optSeen = false; it.optHeard = null; } vsChatPaint(); }
/* Unchecking the task clears everything under it: the option and its line items. */
function arTaskTog(room){ const it = _arCur(room); if(!it) return; it.taskOff = !it.taskOff; if(it.taskOff){ it.opt = null; it.lines = null; } vsChatPaint(); }
function arPickOpt(room, j){ const it = _arCur(room); if(!it) return; it.taskOff = false; const o = arOpts(room, it)[j]; if(it.opt === j){ it.opt = null; it.lines = null; } else { it.opt = j; it.lines = arOneLines(o, []); } vsChatPaint(); }
function arToggleLine(room, j){ const it = _arCur(room); if(!it || !it.lines) return; it.lines[j].on = !it.lines[j].on; vsChatPaint(); }
function _arNext(room){ const R = arState(room); const nx = R.items.findIndex((x, j) => j > R.i && x.status === 'open'); R.i = nx >= 0 ? nx : Math.max(0, R.items.findIndex(x => x.status === 'open')); }
function arReopen(room, k){
  fvDrop();
  const R = arState(room), it = R.items[k]; if(!it) return;
  it.status = 'open'; it.phase = 'task'; delete vsDraftState(room).dismissed[it.l.task];
  R.i = k; if(typeof renderAll === 'function') renderAll(); vsChatPaint();
}
function arSkip(room){
  fvDrop();
  const it = _arCur(room); if(!it) return;
  it.status = 'skipped'; vsDraftState(room).dismissed[it.l.task] = true;
  _arNext(room); if(typeof renderAll === 'function') renderAll(); vsChatPaint();
}
function arSave(room){
  fvDrop();
  const it = _arCur(room); if(!it || it.opt == null) return;
  const o = arOpts(room, it)[it.opt], kept = it.ids.filter(id => it.photos[id]);
  if(_aoNeed(it.lines)) return;
  const tot = arTotal(it), m = it.lines.find(x => x.k === 'm' || x.k === 'c');
  const p = m && m.on && m.parts > 0 ? {on:true, name:m.name} : null, lab = m && m.on && m.labor > 0 ? {on:true, each:m.labor} : null;
  it.status = 'added'; vsDraftState(room).added[it.l.task] = true; it.keptIds = kept.slice();
  it.saved = o.t + ' · ' + _arMoney(tot);
  _arNext(room);
  vsMakeTask(room, {n: _arTask(it), at: it.l.at, opt: o.t, photoIds: kept, say: it.l.say || it.l.note,
    tpl: o.custom ? {gc:'', product:'Parts and labor', qty: o.qty + ' ' + o.unit, rate: _arMoney(tot / (o.qty || 1)), cost: _arMoney(tot)} : {gc: o.gc || '', product: p && p.on ? p.name : '', qty: o.qty + ' ' + o.unit, rate: lab && lab.on ? _arMoney(lab.each) : '', cost: _arMoney(tot)}});
}
/* Enlarged photo, over the column. */
function arZoom(room, id){ VS.zoom = {room, id}; arZoomPaint(); }
function arZoomClose(){ VS.zoom = null; arZoomPaint(); }
function arZoomStep(d){
  const z = VS.zoom; if(!z) return; const it = _arCur(z.room); if(!it || !it.ids || !it.ids.length) return arZoomClose();
  const k = it.ids.indexOf(z.id); z.id = it.ids[(k + d + it.ids.length) % it.ids.length]; arZoomPaint();
}
function arZoomKeep(){ const z = VS.zoom; if(!z) return; arTogglePh(z.room, z.id); arZoomPaint(); }
function arZoomDel(){
  const z = VS.zoom; if(!z) return; const it = _arCur(z.room); if(!it) return;
  const k = it.ids.indexOf(z.id); it.ids.splice(k, 1); delete it.photos[z.id];
  if(!it.ids.length){ VS.zoom = null; } else z.id = it.ids[Math.min(k, it.ids.length - 1)];
  if(typeof toast === 'function') toast('Photo deleted');
  vsChatPaint();
}
function arZoomPaint(){
  if(VS.zoom && VS.zoom.pw != null) return pwZoomPaint();
  const a = document.getElementById('vsChat'); if(!a) return;
  let el = a.querySelector('.ar-zoom'); const z = VS.zoom;
  if(!z){ if(el) el.remove(); return; }
  const it = _arCur(z.room), p = PHOTOS.find(x => x.id === z.id); if(!it || !p){ VS.zoom = null; if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.className = 'ar-zoom'; a.appendChild(el); }
  const at = vsPhotoRel(p, z.room), on = !!it.photos[z.id], k = it.ids.indexOf(z.id);
  el.innerHTML = `<div class="ar-zoom-hd"><span>${esc(it.l.task)} · ${k + 1} of ${it.ids.length}</span><button class="vc-x" onclick="event.stopPropagation();arZoomClose()" aria-label="Close"><svg viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button></div>
    <div class="ar-zoom-img" style="background:${_photoBg(p, 0)}">${at ? `<span class="ar-th-at">${v2gT(at.rel)}</span>` : ''}
      <button class="ar-zoom-nav is-l" onclick="event.stopPropagation();arZoomStep(-1)" aria-label="Previous photo"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M12 4l-6 6 6 6"/></svg></button>
      <button class="ar-zoom-nav is-r" onclick="event.stopPropagation();arZoomStep(1)" aria-label="Next photo"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M8 4l6 6-6 6"/></svg></button></div>
    <div class="ar-zoom-acts"><button class="ar-li${on ? ' on' : ''} ar-zoom-sel" onclick="event.stopPropagation();arZoomKeep()"><span class="ar-box">${on ? AR_CK : ''}</span><span class="ar-li-t"><b>Selected for this task</b></span></button><button class="ar-zoom-del" onclick="event.stopPropagation();arZoomDel()">Delete photo</button></div>`;
}
/* ══ Audio search + Find in video ══════════════════════════════════════
   Kai can't see the frames. It can search what was said, so a request
   first pulls stills from around each spoken match. When that misses, the
   reviewer finds the moment themselves in a view that opens over this
   column: search the audio again, scrub, step, pick frames from a strip,
   and bring them back to the task. The editor's own player never moves. */
const VS_HEARD = {
  'Kitchen': [
    {at:3,  t:'Okay, this is the kitchen.'},
    {at:8,  t:'Water shutoff under the sink works.'},
    {at:14, t:'Floor is sheet vinyl, it’s peeling up by the back door.'},
    {at:22, t:'Sink is rusted through, needs the faucet too.'},
    {at:30, t:'Outlet by the fridge isn’t GFCI.'},
    {at:41, t:'Cabinets are solid, just refinish them.'},
    {at:48, t:'Washer under the counter, the latch is busted. Door won’t stay shut.'},
    {at:56, t:'Not sure about the hood.'},
    {at:63, t:'Laminate tops have to go.'},
    {at:71, t:'Range works. Keep it.'},
    {at:76, t:'There’s no crown molding over the uppers, add about 20 linear feet.'}
  ]
};
/* Words people actually say instead, offered when a search comes up empty. */
const FV_ALT = {dishwasher:['washer','under the counter'], sink:['faucet','basin'], faucet:['sink','tap'], cabinet:['cabinets','doors','boxes'],
  counter:['tops','laminate'], countertop:['tops','laminate'], floor:['vinyl','peeling'], light:['fixture','bulb'], fan:['ceiling','wobble'],
  toilet:['running','fill valve'], vanity:['base','sink'], outlet:['gfci','plug'], hood:['vent','range'], molding:['crown','trim']};
const FV_STOP = new Set(['the','a','an','is','it','its','in','on','of','and','to','this','that','needs','need','be','are','i','my','by','with','for','up','out','has','have','go','new']);
const FV_ICO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><rect x="1.5" y="3" width="13" height="10"/><path d="M6.5 6v4l3.5-2z" fill="currentColor" stroke="none"/></svg>';
const FV_X = '<svg viewBox="0 0 12 12" fill="none"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
function fvT(n){ n = Math.max(0, Math.floor(n || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); }
function fvEsc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function fvWords(q){ return String(q || '').toLowerCase().split(/[^a-z0-9’']+/).filter(w => w && !FV_STOP.has(w)); }
/* The transcript: a fuller one where we have it, otherwise what the draft lines heard. */
function vsHeard(room){
  const h = VS_HEARD[room] || VS_HEARD[VS_SAY_ALIAS[room]];
  if(h) return h;
  return vsLines(room).map(l => { const s = l.say || l.note || ''; return {at:l.at, t: s.charAt(0).toUpperCase() + s.slice(1)}; }).filter(x => x.t);
}
/* A line matches the phrase as typed, or every word in it (word starts only, so "washer" is not "dishwasher"). */
function vsAudioFind(room, q){
  q = String(q || '').toLowerCase().trim(); if(!q) return [];
  const words = fvWords(q);
  return vsHeard(room).filter(l => { const s = l.t.toLowerCase(); return s.indexOf(q) >= 0 || (words.length && words.every(w => new RegExp('(^|[^a-z])' + w).test(s))); });
}
function vsAudioHits(room, words){
  const seen = {}, out = [];
  words.forEach(w => vsAudioFind(room, w).forEach(l => { if(!seen[l.at]){ seen[l.at] = 1; out.push({word:w, at:l.at, t:l.t}); } }));
  return out.sort((a, b) => a.at - b.at).slice(0, 3);
}
function fvMark(t, q){
  let s = fvEsc(t); q = String(q || '').toLowerCase().trim().replace(/[^a-z0-9’' ]/g, ''); if(!q) return s;
  const terms = t.toLowerCase().indexOf(q) >= 0 ? [q] : fvWords(q);
  terms.forEach(w => { s = s.replace(new RegExp('(' + w + ')', 'ig'), '<mark>$1</mark>'); });
  return s;
}
/* One still at a moment in a room's video: reuse one already pulled, or pull it. */
function vsStillAt(room, t){
  const v = vsVid(room), g = vsGrp(room); if(!v || !g) return null;
  let p = PHOTOS.find(ph => ph.room === room && ph.kind === 'group' && (() => { const r = vsPhotoRel(ph, room); return r && r.vid === v.id && Math.abs(r.rel - t) <= 1; })());
  if(!p){ p = Object.assign(_v2gProv(g.start + t, room), {id:_pid++, seed: vsFrameSeed(room, t), room, kind:'group', task:null, walk:'initial', addedAt: Date.now(), videoId: v.id, _vsRel: t}); PHOTOS.push(p); }
  return p.id;
}
function vsStillsAround(room, at){
  const v = vsVid(room), d = v ? v.dur : 80, out = [];
  [at - 4, at, at + 4].forEach(t => { t = Math.max(1, Math.min(d - 1, t)); const id = vsStillAt(room, t); if(id != null && out.indexOf(id) < 0) out.push(id); });
  return out;
}
/* The word a suggestion is about, to start the search with. */
function arWord(it){
  const s = ((it.l.say || '') + ' ' + (it.l.note || '')).toLowerCase();
  let word = '', best = 1e9;
  VS_IDEAS.forEach(x => x.k.forEach(k => { const m = new RegExp('(^|[^a-z])' + k).exec(s); if(m && (m.index < best || (m.index === best && k.length > word.length))){ best = m.index; word = k; } }));
  if(word) return word;
  const w = fvWords(_arTask(it)).filter(x => x.length > 3);
  return w.length ? w[w.length - 1] : '';
}

/* ── Find in video, inside the photos step ──
   Opens under the step's frames. "Use this frame" drops the frame straight
   into that step's photos, already selected, so there is no tray and no
   separate add or cancel: the step's own Next carries on. */
VS.find = null; VS.fvNew = null;
function fvOpen(ctx, q, at){
  if(!vsVid(ctx.room)) return;
  fvStop();
  const hits = vsAudioFind(ctx.room, q);
  VS.find = {ctx, src: ctx.room, q: q || '', pos: at != null ? at : (hits[0] ? hits[0].at : 0), playing:false, timer:null, menu:false, added:[], re:[]};
  vsChatPaint();
  /* Bring the whole player into view, without pushing the step's top off screen. */
  const lg = document.getElementById('vsChatLog'), pl = document.getElementById('fvInline');
  if(lg && pl){
    const r = pl.getBoundingClientRect(), lr = lg.getBoundingClientRect();
    const need = r.bottom - lr.bottom + 70;
    if(need > 0) lg.scrollTo({top: lg.scrollTop + Math.min(need, r.top - lr.top - 12), behavior:'smooth'});
  }
}
function fvOpenChat(at){
  const room = vsChatRoom(); const C = room && vsChatFor(room); if(!C || !C.job) return;
  /* A task added by hand wasn't heard in the audio, so there's nothing to search: open without a query. */
  fvOpen({kind:'chat', room, what: vsJobName(C.job)}, '', at);
}
function fvOpenAr(room){
  const it = _arCur(room); if(!it) return;
  /* Opens on the moment Kai heard it. No transcript search: just the video. */
  fvOpen({kind:'ar', room, what: _arTask(it)}, '', it.l.at);
}
function fvStop(){ const F = VS.find; if(F){ F.playing = false; clearInterval(F.timer); F.timer = null; } }
function fvDrop(){ if(VS.find){ fvStop(); VS.find = null; } }
function fvClose(){ fvDrop(); vsChatPaint(); }
/* Cancel: close the video and take back the frames used since it opened. */
function fvCancel(){
  const F = VS.find, X = fvCtx();
  if(F && X){
    const rm = (a, id) => { if(!a) return; const k = a.indexOf(id); if(k >= 0) a.splice(k, 1); };
    let picked = null;
    if(F.ctx.kind === 'chat'){ const J = vsChatFor(X.room).job; picked = J && J.photosMsg && J.photosMsg.picked; }
    else if(F.ctx.kind === 'pw'){ const pi = pwFind(X.room, F.ctx.id); picked = pi && pi.picked; }
    else { const it = _arCur(X.room); picked = it && it.picked; }
    F.added.forEach(id => { rm(X.ids, id); rm(picked, id); delete X.sel[id]; });
    F.re.forEach(id => { X.sel[id] = false; });
  }
  fvClose();
}
function fvPaint(){ vsChatPaint(); }
function fvDur(){ const F = VS.find, v = F && vsVid(F.src); return v ? (v.dur || 1) : 1; }

/* The step the player belongs to: its photo ids, which are selected, and how to add one. */
/* ── Upload photos from the AI column ─────────────────────────────────
   Same picker look as the gallery's upload. Photos go to the group, and
   when a step is choosing photos they land in it, selected. */
let VCU = [];
function vcUpOpen(){
  const room = vsChatRoom(); if(!room) return;
  VCU = [];
  let ov = document.getElementById('vcUpOv');
  if(!ov){ ov = document.createElement('div'); ov.id = 'vcUpOv'; ov.className = 'vid-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
    ov.addEventListener('click', e => { if(e.target === ov) vcUpClose(); }); }
  vcUpPaint(); ov.classList.add('is-open');
}
function vcUpClose(){ const ov = document.getElementById('vcUpOv'); if(ov) ov.classList.remove('is-open'); VCU = []; }
function vcUpWhere(){
  const room = vsChatRoom();
  if(typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress') return 'this task’s update';
  const C = vsChatFor(room), J = C && C.job;
  if(J && J.photosMsg) return 'this task';
  const it = _arCur(room); if(it && it.phase === 'photos') return it.ns ? 'this task' : 'this task';
  return 'the ' + room;
}
function vcUpPaint(){
  const ov = document.getElementById('vcUpOv'); if(!ov) return;
  const room = vsChatRoom() || '', n = VCU.length;
  ov.innerHTML = `<div class="vid-modal">
    <button class="vid-close" onclick="vcUpClose()" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <div class="vid-head">
      <span class="vid-eyebrow">AI Assisted Scoping &middot; ${esc(room)}</span>
      <h2>Upload photos</h2>
      <p>Add photos for ${esc(vcUpWhere())}. Kai uses them alongside the video.</p>
    </div>
    <div class="vid-body">
      <div class="vid-dz" id="vcUpDz" tabindex="0" role="button" aria-label="Choose photos" onclick="document.getElementById('vcUpPick').click()">
        <svg class="vid-dz-icon" viewBox="0 0 24 24"><path d="M12 16V4M12 4l-5 5M12 4l5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
        <div class="vid-dz-title">Drag and drop photos</div>
        <div class="vid-dz-sub">or <span class="vid-dz-browse">browse files</span> to upload</div>
      </div>
      <input type="file" id="vcUpPick" accept="image/jpeg,image/png,image/heic,.jpg,.jpeg,.png,.heic" multiple hidden onchange="vcUpFiles(this.files);this.value=''">
      ${n ? `<div class="vcu-grid">${VCU.map((f, k) => `<div class="vcu-th" style="background-image:url('${f.src}')"><button onclick="event.stopPropagation();vcUpDrop(${k})" aria-label="Remove ${esc(f.name)}">${FV_X}</button></div>`).join('')}</div>` : ''}
    </div>
    <div class="vid-foot">
      <span class="vid-hint">${n ? n + (n === 1 ? ' photo' : ' photos') + ' ready' : ''}</span>
      <div class="vid-btn-row">
        <button class="vid-btn ghost" onclick="vcUpClose()">Cancel</button>
        ${n ? `<button class="vid-btn" onclick="vcUpAdd()">Add ${n} ${n === 1 ? 'photo' : 'photos'}</button>` : ''}
      </div>
    </div>
  </div>`;
  const dz = document.getElementById('vcUpDz');
  if(dz){
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('is-over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-over'));
    dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('is-over'); vcUpFiles(e.dataTransfer.files); });
  }
}
function vcUpFiles(list){
  const fs = Array.from(list || []).filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic)$/i.test(f.name));
  let left = fs.length; if(!left) return;
  fs.forEach(f => { const r = new FileReader(); r.onload = () => { VCU.push({name: f.name, src: r.result}); if(--left === 0) vcUpPaint(); }; r.readAsDataURL(f); });
}
function vcUpDrop(k){ VCU.splice(k, 1); vcUpPaint(); }
function vcUpAdd(){
  const room = vsChatRoom(); if(!room || !VCU.length) return;
  const prog = typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE === 'progress';
  const ids = VCU.map((f, i) => { const p = {id:_pid++, src: f.src, room, kind:'group', task:null, walk: prog ? 'progress_1' : 'initial', source:'uploaded', by:'You', addedAt: Date.now() + i}; PHOTOS.push(p); return p.id; });
  let where = 'the ' + room + ' photos';
  if(prog){
    const W = PW[room], it = W && W.items.find(x => !x.done);
    if(it && it.ids){ ids.forEach(id => { it.ids.push(id); it.sel[id] = true; }); where = pwTitle(it); }
  } else {
    const C = vsChatFor(room), J = C && C.job, m = J && J.photosMsg;
    if(m){ ids.forEach(id => { m.ids.push(id); J.photos[id] = true; }); where = vsJobName(J); }
    else { const it = _arCur(room); if(it && it.phase === 'photos'){ arIds(room, it); ids.forEach(id => { it.ids.push(id); it.photos[id] = true; }); where = _arTask(it); } }
  }
  const n = ids.length;
  vcUpClose();
  if(typeof toast === 'function') toast(n + (n === 1 ? ' photo' : ' photos') + ' added to ' + where);
  if(typeof renderAll === 'function') renderAll();
  vsChatPaint();
}
function fvCtx(){
  const F = VS.find; if(!F) return null; const room = F.ctx.room;
  if(F.ctx.kind === 'chat'){
    const C = vsChatFor(room), J = C && C.job, m = J && J.photosMsg; if(!m) return null;
    return {room, ids: m.ids, sel: J.photos, add: id => { m.ids.push(id); (m.picked || (m.picked = [])).push(id); J.photos[id] = true; }};
  }
  if(F.ctx.kind === 'pw'){
    const pi = pwFind(room, F.ctx.id); if(!pi) return null;
    return {room, ids: pi.ids, sel: pi.sel, add: id => { pi.ids.push(id); (pi.picked || (pi.picked = [])).push(id); pi.sel[id] = true; }};
  }
  const it = _arCur(room); if(!it) return null; arIds(room, it);
  return {room, ids: it.ids, sel: it.photos, add: id => { it.ids.push(id); (it.picked || (it.picked = [])).push(id); it.photos[id] = true; }};
}
function fvFrameOf(p, room){ const r = vsPhotoRel(p, room); return r ? {room: p._fvFrom || room, t: r.rel} : null; }
/* Moments already selected for the step, to tick on the strip. */
function fvKept(){
  const X = fvCtx(); if(!X) return [];
  return X.ids.filter(id => X.sel[id]).map(id => { const p = PHOTOS.find(x => x.id === id); return p && fvFrameOf(p, X.room); }).filter(Boolean);
}

function fvInlineHtml(){
  const F = VS.find, rooms = vsSyncedRooms();
  return `<div class="fvi" id="fvInline">
    ${true ? '' : `    <label class="fv-q"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>
      <input id="fvQ" type="text" value="${fvEsc(F.q)}" placeholder="Search what was said" autocomplete="off" aria-label="Search the audio" oninput="fvQuery(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();fvFirstHit()}">
      ${F.q ? `<button class="fv-q-x" onclick="event.stopPropagation();fvSetQ('')" aria-label="Clear search">${FV_X}</button>` : ''}</label>
    <div class="fv-res" id="fvRes">${fvResHtml()}</div>`}
    ${fvV2() ? (() => { const v = vsVid(F.src); return `<div class="fvi-hd2"><span class="fvi-hd2-t">Video${v ? ' <em>&middot; ' + fvEsc(v.name) + '</em>' : ''}</span><button class="fvi-x2" onclick="event.stopPropagation();fvClose()" aria-label="Close video">${FV_X}</button></div>`; })() : ''}
    <div class="fv-player" id="fvPlayer">${fvPlayerHtml()}</div>
    ${fvV2() ? '' : (() => { const n = fvKept().length; return n ? `<div class="fv-used"><span>${n} ${n === 1 ? 'frame' : 'frames'} selected</span>${n > 1 ? `<button onclick="event.stopPropagation();fvNextPick()">Next selected ›</button>` : ''}</div>` : ''; })()}
    <div class="fv-strip" id="fvStrip">${fvStripHtml()}</div>
    ${fvV2()
      ? (F.ctx.kind === 'chat' && !fvKept().length ? `<div class="fvi-links"><button class="fvi-link" onclick="event.stopPropagation();vsChatStep('opt')">Continue without photos</button></div>` : '')
      : `<div class="fvi-links">${F.ctx.kind === 'chat' && !fvKept().length ? `<button class="fvi-link" onclick="event.stopPropagation();vsChatStep('opt')">Continue without photos</button>` : ''}<button class="fvi-link" onclick="event.stopPropagation();fvCancel()">Cancel</button></div>`}
  </div>`;
}
function fvResHtml(){
  const F = VS.find, q = F.q.trim();
  if(!q) return '';
  const hits = vsAudioFind(F.src, q);
  if(!hits.length){
    const alt = (FV_ALT[q.toLowerCase()] || []).filter(w => vsAudioFind(F.src, w).length);
    return `<p class="fv-res-empty">Kai didn’t hear “${fvEsc(q)}”.${alt.length ? ' Try:' : ' Try another word, or use the frames below.'}</p>
      ${alt.length ? `<div class="fv-alts">${alt.map(w => `<button class="fv-alt" onclick="event.stopPropagation();fvSetQ('${w}')">${fvEsc(w)}</button>`).join('')}</div>` : ''}`;
  }
  return `<div class="fv-rows">${hits.map(h => `<button class="fv-row${Math.abs(F.pos - h.at) < 2 ? ' on' : ''}" onclick="event.stopPropagation();fvJump(${h.at})"><span class="fv-row-at">${fvT(h.at)}</span><span class="fv-row-t">“${fvMark(h.t, q)}”</span></button>`).join('')}</div>`;
}
/* The simpler player, on the initial walk for now: one action under the
   video (Add frame), close in the header, no counts or cancel. */
function fvV2(){ return !!VS.find; }
function fvPlayerHtml(){
  const F = VS.find, d = fvDur(), pct = Math.min(100, F.pos / d * 100);
  if(fvV2()){
    const picks = fvKept().filter(x => x.room === F.src).map(x => `<button class="fv-pick2" style="left:${(x.t / d * 100).toFixed(2)}%" onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();fvJump(${x.t})" aria-label="Go to ${fvT(x.t)}"><i></i></button>`).join('');
    const used = fvUsedAt() != null;
    return `<div class="fv-frame${F.playing ? ' is-playing' : ''}" id="fvFrame" style="background:${_progPhotoBg(vsFrameSeed(F.src, F.pos))}">
        <span class="fv-frame-at">${fvT(F.pos)}</span>
        <button class="fv-frame-play" onclick="event.stopPropagation();fvPlay()" aria-label="${F.playing ? 'Pause' : 'Play'}">${F.playing
          ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>'
          : '<svg viewBox="0 0 24 24"><path d="M8 4.5l12 7.5-12 7.5z"/></svg>'}</button>
      </div>
      <div class="fv-bar fv-bar2" id="fvBar" onpointerdown="fvScrub(event)" role="slider" aria-label="Scrub" aria-valuemin="0" aria-valuemax="${Math.round(d)}" aria-valuenow="${Math.round(F.pos)}"><span class="fv-bar-rail"></span><span class="fv-bar-fill" style="width:${pct}%"></span>${picks}<span class="fv-bar-knob" style="left:${pct}%"></span></div>
      <div class="fv-act">
        <span class="fv-time">${fvT(F.pos)} / ${fvT(d)}</span>
        <button class="fv-add${used ? ' on' : ''}" onclick="event.stopPropagation();fvToggleUse()" aria-pressed="${used}">${used ? AR_CK + 'Added' : '+ Add frame'}</button>
      </div>`;
  }
  const ticks = vsAudioFind(F.src, F.q).map(h => `<i class="fv-tick" style="left:${(h.at / d * 100).toFixed(2)}%"></i>`).join('')
    + fvKept().filter(x => x.room === F.src).map(x => `<i class="fv-pick" style="left:${(x.t / d * 100).toFixed(2)}%"></i>`).join('');
  const used = fvUsedAt() != null;
  return `<div class="fv-frame${F.playing ? ' is-playing' : ''}${used ? ' is-used' : ''}" id="fvFrame" style="background:${_progPhotoBg(vsFrameSeed(F.src, F.pos))}">
      <span class="fv-frame-at">${fvT(F.pos)}</span>
      <button class="fv-use${used ? ' on' : ''}" onclick="event.stopPropagation();fvToggleUse()" aria-pressed="${used}"><span>${used ? 'Selected' : 'Use frame'}</span><i>${used ? AR_CK : ''}</i></button>
      <button class="fv-frame-play" onclick="event.stopPropagation();fvPlay()" aria-label="${F.playing ? 'Pause' : 'Play'}">${F.playing
        ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M8 4.5l12 7.5-12 7.5z"/></svg>'}</button>
    </div>
    <div class="fv-ctl">
      <div class="fv-bar" id="fvBar" onpointerdown="fvScrub(event)" role="slider" aria-label="Scrub" aria-valuemin="0" aria-valuemax="${Math.round(d)}" aria-valuenow="${Math.round(F.pos)}"><span class="fv-bar-rail"></span><span class="fv-bar-fill" style="width:${pct}%"></span>${ticks}<span class="fv-bar-knob" style="left:${pct}%"></span></div>
      <span class="fv-time">${fvT(F.pos)} / ${fvT(d)}</span>
    </div>`;
}
function fvStripHtml(){
  const F = VS.find, d = fvDur(), hits = vsAudioFind(F.src, F.q), kept = fvKept(), out = [];
  for(let t = 0; t < d; t += 5){
    const hit = hits.some(h => h.at >= t && h.at < t + 5), kx = kept.find(x => x.room === F.src && x.t >= t && x.t < t + 5), k = !!kx;
    out.push(`<button class="fv-th${Math.floor(F.pos / 5) === t / 5 ? ' on' : ''}${hit ? ' is-hit' : ''}${k ? ' is-kept' : ''}" data-t="${t}" style="background:${_progPhotoBg(vsFrameSeed(F.src, t))}" onclick="event.stopPropagation();fvJump(${k ? kx.t : t})" aria-label="Go to ${fvT(k ? kx.t : t)}"><span>${fvT(t)}</span>${k ? `<i>${AR_CK}</i>` : ''}</button>`);
  }
  return out.join('');
}
/* Repaint only what moves, so typing and the strip's scroll stay put. */
function fvPaintLive(scroll){
  const F = VS.find; if(!F) return;
  const p = document.getElementById('fvPlayer'); if(p) p.innerHTML = fvPlayerHtml();
  const cur = Math.floor(F.pos / 5);
  document.querySelectorAll('#fvStrip .fv-th').forEach(n => n.classList.toggle('on', Math.floor(+n.getAttribute('data-t') / 5) === cur));
  document.querySelectorAll('#fvRes .fv-row').forEach(n => { const m = /fvJump\((\d+(?:\.\d+)?)\)/.exec(n.getAttribute('onclick') || ''); n.classList.toggle('on', !!m && Math.abs(F.pos - +m[1]) < 2); });
  if(scroll) fvStripScroll(scroll === 'smooth');
}
function fvStripScroll(smooth){
  const s = document.getElementById('fvStrip'), th = s && s.querySelector('.fv-th.on'); if(!th) return;
  const left = Math.max(0, th.offsetLeft - s.clientWidth / 2 + th.clientWidth / 2);
  if(smooth) s.scrollTo({left, behavior:'smooth'}); else s.scrollLeft = left;
}
function fvSet(t, scroll){ const F = VS.find; if(!F) return; F.pos = Math.max(0, Math.min(fvDur(), t)); fvPaintLive(scroll); }
function fvJump(t){ fvStop(); fvSet(t, 'smooth'); }
function fvStep(d){ const F = VS.find; if(!F) return; fvStop(); fvSet(Math.round(F.pos) + d, 'smooth'); }
function fvPlay(){
  const F = VS.find; if(!F) return;
  if(F.playing){ fvStop(); fvPaintLive(); return; }
  if(F.pos >= fvDur() - .5) F.pos = 0;
  F.playing = true;
  F.timer = setInterval(() => {
    if(!VS.find || !document.getElementById('fvPlayer')) return fvStop();
    const was = Math.floor(F.pos / 5);
    F.pos = Math.min(fvDur(), F.pos + .25);
    if(F.pos >= fvDur()) fvStop();
    fvPaintLive(Math.floor(F.pos / 5) !== was ? 'smooth' : false);
  }, 250);
  fvPaintLive();
}
function fvScrub(e){
  const F = VS.find; if(!F) return; e.preventDefault(); fvStop();
  const r = e.currentTarget.getBoundingClientRect();
  const at = x => fvSet(Math.max(0, Math.min(1, (x - r.left) / r.width)) * fvDur(), true);
  at(e.clientX);
  const mv = ev => at(ev.clientX);
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
}
function fvQuery(v){
  const F = VS.find; if(!F) return; F.q = v;
  const r = document.getElementById('fvRes'); if(r) r.innerHTML = fvResHtml();
  const s = document.getElementById('fvStrip'); if(s){ const sl = s.scrollLeft; s.innerHTML = fvStripHtml(); s.scrollLeft = sl; }
  fvPaintLive();
}
function fvSetQ(w){ const F = VS.find; if(!F) return; F.q = w; vsChatPaint(); fvFirstHit(); }
function fvFirstHit(){ const F = VS.find; if(!F) return; const h = vsAudioFind(F.src, F.q)[0]; if(h) fvJump(h.at); }
function fvMenu(){ const F = VS.find; if(!F) return; F.menu = !F.menu; vsChatPaint(); }
function fvSrc(r){
  const F = VS.find; if(!F) return; fvStop();
  F.src = r; F.menu = false;
  const h = vsAudioFind(r, F.q)[0]; F.pos = h ? h.at : 0;
  vsChatPaint();
}
/* The frame goes straight into the step's photos, selected. */
/* The frame on screen, if it's one the step already uses. */
function fvUsedAt(){
  const F = VS.find, X = fvCtx(); if(!F || !X) return null;
  return X.ids.find(id => { if(!X.sel[id]) return false; const p = PHOTOS.find(x => x.id === id); const f = p && fvFrameOf(p, X.room); return f && f.room === F.src && Math.abs(f.t - F.pos) < 1; });
}
/* Tick the frame on screen into the step's photos, or take it back out. */
function fvToggleUse(){
  const F = VS.find, X = fvCtx(); if(!F || !X) return; fvStop();
  const room = X.room, used = fvUsedAt();
  if(used != null){
    const k = F.added.indexOf(used);
    if(k >= 0){
      /* Taken this time round: it goes entirely. */
      F.added.splice(k, 1);
      const rm = a => { if(!a) return; const n = a.indexOf(used); if(n >= 0) a.splice(n, 1); };
      rm(X.ids); delete X.sel[used];
      if(F.ctx.kind === 'chat'){ const J = vsChatFor(room).job; rm(J && J.photosMsg && J.photosMsg.picked); } else if(F.ctx.kind === 'pw'){ const pi = pwFind(room, F.ctx.id); rm(pi && pi.picked); } else { const it = _arCur(room); rm(it && it.picked); }
    } else X.sel[used] = false;
    vsChatPaint(); return;
  }
  const t = Math.round(F.pos * 4) / 4;
  const same = X.ids.find(id => { const p = PHOTOS.find(x => x.id === id); const f = p && fvFrameOf(p, room); return f && f.room === F.src && Math.abs(f.t - t) < 1; });
  if(same != null){ X.sel[same] = true; F.re.push(same); }
  else {
    const v = vsVid(F.src), g = vsGrp(F.src);
    const p = Object.assign(g ? _v2gProv(g.start + t, F.src) : {}, {id:_pid++, seed: vsFrameSeed(F.src, t), room, kind:'group', task:null, walk: F.ctx.kind === 'pw' ? 'progress_1' : 'initial', addedAt: Date.now(),
      videoId: v ? v.id : null, _vsRel: t, _fvFrom: F.src !== room ? F.src : null});
    PHOTOS.push(p); X.add(p.id); F.added.push(p.id);
  }
  vsChatPaint();
  const fr = document.getElementById('fvFrame'); if(fr){ fr.classList.remove('is-flash'); void fr.offsetWidth; fr.classList.add('is-flash'); }
}
/* Step through the frames already selected. */
function fvNextPick(){
  const F = VS.find; if(!F) return;
  const ts = fvKept().filter(x => x.room === F.src).map(x => x.t).sort((a, b) => a - b); if(!ts.length) return;
  const nx = ts.find(t => t > F.pos + .5);
  fvJump(nx != null ? nx : ts[0]);
}
document.addEventListener('click', e => { if(VS.find && VS.find.menu && !(e.target.closest && e.target.closest('.fv-sel'))){ VS.find.menu = false; vsChatPaint(); } }, true);
document.addEventListener('keydown', e => {
  if(!VS.find) return;
  if(e.key === 'Escape'){ if(VS.find.menu){ VS.find.menu = false; vsChatPaint(); } else fvClose(); return; }
  if(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if(e.key === 'ArrowLeft'){ e.preventDefault(); fvStep(-1); }
  if(e.key === 'ArrowRight'){ e.preventDefault(); fvStep(1); }
  if(e.key === ' '){ e.preventDefault(); fvPlay(); }
  if(e.key === 'u' || e.key === 'U'){ e.preventDefault(); fvToggleUse(); }
});

/* The way in: a square beside the group's "New task", since the AI builds
   tasks for one group from that group's video. It carries a count of what's
   waiting to be reviewed; nothing opens on its own. */
function vsAiSqFirst(){
  if(VS.aiFirst) return VS.aiFirst;
  const rs = (typeof ROOMS !== 'undefined' ? ROOMS : []);
  return rs.find(r => { try{ return vsVid(r) && (!CRAWL_PHASE || (CRAWL_PHASE === 'progress' && PW[r])); }catch(e){ return false; } }) || null;
}
function vsAiSqHtml(room){
  try{ if(!vsOn() || !CRAWL.on || !room || !vsVid(room)) return ''; }catch(e){ return ''; }
  const prog = CRAWL_PHASE === 'progress';
  if(CRAWL_PHASE && !(prog && PW[room])) return '';
  const _sv = !prog && typeof SV !== 'undefined' ? SV[room] : null, _svOff = _sv && _sv.state !== 'ok';
  const busy = prog ? PW[room].state === 'reading' : (!vsIsRead(room) || (_sv && _sv.state === 'reading'));
  const _ivx = !prog && typeof ivState === 'function' ? ivState(room) : null;
  const n = busy || _svOff ? 0 : prog ? pwOpen(room) : (_ivx && _ivx.injected ? arState(room).items.filter(x => x.status === 'open').length : vsSuggOpen(room).length);
  const on = VS.chatOpen && VS.chatRoom === room;
  const lbl = (prog ? 'Progress walk' : 'AI Assisted Scoping') + (n ? ': ' + n + ' to review' : busy ? ': reading the video' : '');
  /* The count is the signal now — no glow. */
  const _iv = !prog && typeof ivState === 'function' ? ivState(room) : null;
  const fail = (prog && PW[room] && PW[room].state === 'failed') || (_iv && _iv.state === 'failed') || (_sv && _sv.state === 'failed');
  return `<button class="vs-sq${on ? ' on' : ''}${busy || (_iv && _iv.state === 'reading') ? ' is-busy' : ''}${fail ? ' is-fail' : ''}" onclick="event.stopPropagation();VS.sqSeen = true;vsChatOpen('${esc(room)}')" title="${lbl}" aria-label="${lbl}">${VS_AI_ICO}${n ? `<b>${n}</b>` : ''}</button>`;
}
function vsFabPaint(){
  /* Replaced by the square beside "New task". */
  document.querySelectorAll('.vs-grp-ai').forEach(x => x.remove());
  return;
  document.querySelectorAll('#vsFab').forEach(x => x.remove());
  const hdr = document.querySelector('.work .sec-taskcard-hdr-l .pgd-title-l') || document.querySelector('.work .sec-taskcard-hdr-l'); if(!hdr) return;
  let b = hdr.querySelector('.vs-grp-ai');
  const room = (typeof selGroupKey !== 'undefined') ? selGroupKey : null;
  const _pwOn = CRAWL_PHASE === 'progress' && room && PW[room];
  const show = vsOn() && CRAWL.on && room && ((!CRAWL_PHASE && vsVid(room)) || _pwOn);
  if(!show){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement('button'); b.type = 'button'; b.className = 'vs-grp-ai'; hdr.appendChild(b); }
  b.onclick = e => { e.stopPropagation(); VS.chatOpen ? vsChatClose() : vsChatOpen(room); };
  b.classList.toggle('on', !!VS.chatOpen);
  const left = _pwOn ? pwOpen(room) : vsIsRead(room) ? vsSuggOpen(room).length : 0;
  b.innerHTML = `${VS_AI_ICO}<span>${_pwOn ? 'Progress walk' : 'AI Assisted Scoping'}</span>${left ? `<em>${left}</em>` : ''}`;
}
(function(){
  const _ra = (typeof renderAll === 'function') ? renderAll : null;
  if(_ra) window.renderAll = function(){ const r = _ra.apply(this, arguments); try{ vsFabPaint(); if(VS.chatOpen && !document.getElementById('vsChat')){ vsChatMount(); vsChatPaint(); } else if(VS.chatOpen) vsChatPaint(); if(VS.zoom) arZoomPaint(); }catch(e){} return r; };
})();


/* ══ Group thread (progress) ═══════════════════════════════════════════
   One running thread per group. Every video adds to it. A past video and
   what was decided about it are one block: the video on top, the decisions
   under it, open so they can be read. Today's video isn't a separate card;
   Kai names it in its own message, and the file name links to the tile in
   Media on the right. The chat box at the bottom adds tasks and looks back
   through earlier suggestions. */
const TH_TODAY = new Date().toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
const TH = {seeded:false, open:{}, fold:{}, land:null, seen:{}, reopened:{}};
const TH_ME = 'Marcus W.';
/* What happened before today, per group. `vid` is the walk the video
   belongs to; `key` picks out a second video on the same walk. */
const TH_HIST = {
  'Kitchen': [
    {day:'Jan 8, 2026'},
    {walk:{id:'k-i', vid:'initial', rows:[
      ['Sink and faucet', 'Added · $1,084'], ['Cabinet refinish, uppers and lowers', 'Added · $1,065'],
      ['Countertops and backsplash', 'Added · $5,209'], ['Install crown molding', 'Added · $280'], ['Replace range hood', 'Added · $289'],
      ['Replace light fixture', 'Thumbs down', 'down']]}},
    {day:'Jan 12, 2026'},
    {walk:{id:'k-i2', vid:'initial', key:'k-i2', note:'Added before scope approval', rows:[
      ['Cabinet refinish, uppers and lowers', 'Already in scope'],
      ['Under-cabinet lighting', 'Skipped', 'skip'], ['Dishwasher replacement', 'Skipped', 'skip']]}},
    {day:'Feb 3, 2026'},
    {walk:{id:'k-p1', vid:'progress_1', upd:true, rows:[
      ['Sink and faucet', 'Not started → In progress'], ['Countertops and backsplash', 'In progress → Complete'],
      ['Cabinet refinish, uppers and lowers', 'Skipped', 'skip']]}},
  ],
  'Bath 1': [
    {day:'Jan 8, 2026'},
    {walk:{id:'b-i', vid:'initial', rows:[
      ['Vanity replacement', 'Added · $1,579'], ['Toilet fill valve', 'Added · $790'], ['Re-grout tub surround', 'Thumbs down', 'down']]}},
    {day:'Feb 3, 2026'},
    {walk:{id:'b-p1', vid:'progress_1', note:'Failed once · retried Feb 3 · processed', upd:true, rows:[
      ['Vanity replacement', 'Not started → In progress'], ['Toilet fill valve', 'Not started → Complete']]}},
  ],
  'Living Room': [
    {day:'Jan 8, 2026'},
    {walk:{id:'l-i', vid:'initial', rows:[
      ['Interior paint, walls and ceiling', 'Added · $553'], ['Ceiling fan', 'Added · $472'], ['Replace baseboards', 'Skipped', 'skip']]}},
  ],
  'Primary Bedroom': [
    {day:'Jan 8, 2026'},
    {walk:{id:'p-i', vid:'initial', rows:[
      ['Carpet replacement', 'Added · $1,491'], ['Window blinds', 'Added · $575']]}},
  ],
  'Garage': [
    {day:'Jan 8, 2026'},
    {walk:{id:'g-i', vid:'initial', rows:[['Garage door opener', 'Added · $711']]}},
  ],
  'Interior General': [
    {day:'Jan 8, 2026'},
    {walk:{id:'i-i', vid:'initial', rows:[
      ['Smoke detectors', 'Added · $593'], ['Outlet covers', 'Added · $865']]}},
    {day:'Feb 3, 2026'},
    {walk:{id:'i-p1', vid:'progress_1', upd:true, rows:[
      ['Smoke detectors', 'Not started → In progress'], ['Outlet covers', 'Not started → Complete']]}},
  ],
};
function _thNewVid(o){ const id = (typeof _vidRecId !== 'undefined') ? ++_vidRecId : Date.now() + Math.random(); VIDEOS.push(Object.assign({id}, o)); return id; }
function thSeed(){
  if(TH.seeded || typeof CRAWL_PHASE === 'undefined' || CRAWL_PHASE !== 'progress') return; TH.seeded = true;
  if(typeof WALKS !== 'undefined' && !WALKS.some(w => w.id === 'progress_now'))
    WALKS.push({id:'progress_now', label:'Progress walk', short:'Progress', date: TH_TODAY, conductor: TH_ME, color:'#5BAED4'});
  const feb3 = Date.parse('Feb 3, 2026'), jan12 = Date.parse('Jan 12, 2026');
  Object.keys(TH_HIST).forEach(room => TH_HIST[room].forEach(x => {
    const w = x.walk; if(!w) return;
    if(w.key && !VIDEOS.some(v => v.thKey === w.key))
      _thNewVid({room, dur: 47, walk: w.vid, thKey: w.key, addedAt: jan12, at: jan12, by:'S. Martin', name:'IMG_2216.MOV'});
    if(w.vid === 'progress_1' && !VIDEOS.some(v => v.room === room && v.walk === 'progress_1'))
      _thNewVid({room, dur: 58 + room.length * 3, walk:'progress_1', addedAt: feb3, at: feb3, by:'Marcus W.', name: thImg(room, 1)});
  }));
  /* Groups not on today's walk still have a thread, in some state. */
  const stub = (room, state) => { if(PW[room]) return;
    if(state === 'caught'){ const v = VIDEOS.find(x => x.room === room && x.walk === 'initial'); PW[room] = {state:'read', vid: v ? v.id : null, items:[], stub:true, caught:true}; return; }
    const now = Date.now(), id = _thNewVid({room, dur: 64, walk:'progress_now', addedAt: now, at: now, by: TH_ME, name: thImg(room, 2)});
    PW[room] = {state, vid: id, dur: 64, items:[], stub:true}; };
  stub('Primary Bedroom', 'reading');
  stub('Garage', 'failed');
  stub('Interior General', 'caught');
  stub('Bedroom 2', 'failed'); if(PW['Bedroom 2']) PW['Bedroom 2'].startFail = true;
}
/* Phone uploads keep the phone's own file name. */
function thImg(room, k){ let h = 0; for(const c of room) h = (h * 37 + c.charCodeAt(0)) % 9973; return 'IMG_' + ((k === 1 ? 2400 : k === 3 ? 2200 : 4800) + h % 97) + '.MOV'; }
/* Group row: new video in, not yet looked at. */
function grpNewTagHtml(key, sq){
  if(!sq) return '';
  if(typeof TH !== 'undefined' && TH.seen[key]) return '';
  if(typeof PW !== 'undefined' && PW[key] && PW[key].caught) return '';
  return `<span class="grp-newvid" title="New video in this group"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><rect x="1.5" y="4" width="9" height="8"/><path d="M10.5 7l4-2.2v6.4l-4-2.2z"/></svg><b>New</b></span>`;
}
/* Divider label: the date and time a video came in. Today reads as Today. */
const TH_TIME = {'Jan 8, 2026':'10:12 AM', 'Jan 12, 2026':'2:40 PM', 'Feb 3, 2026':'9:05 AM'};
function thWhen(ms){
  const d = new Date(ms), t = d.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'});
  const same = d.toDateString() === new Date().toDateString();
  return (same ? 'Today' : d.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})) + ' · ' + t;
}
/* A video's state, said once, in one place: icon, Kai's words, then the action. */
function thState(kind, text, acts){
  const ic = kind === 'busy' ? '<i class="th-busy" aria-hidden="true"></i>' : kind === 'err' ? '<i class="th-bang" aria-hidden="true">!</i>' : '';
  return thKai(`<div class="th-st${kind ? ' is-' + kind : ''}">${ic}<div class="th-st-b"><p>${text}</p>${acts ? `<div class="th-acts">${acts}</div>` : ''}</div></div>`);
}
/* A video that failed never reached Media, so it's named, not linked. */
function thName(v){ return v ? `<b class="th-fname">${esc(v.name)}</b>` : 'the video'; }
/* Open on the newest section: its divider at the top of the view. Older sections are above. */
function thLandNewest(){
  const land = () => { const lg = document.getElementById('vsChatLog'); if(!lg) return;
    const ds = lg.querySelectorAll('.th-day'), d = ds[ds.length - 1];
    if(!d){ lg.scrollTop = 0; return; }
    /* A short newest section still lands at the top: room is added under it. */
    let sp = lg.querySelector('.th-spacer'); if(!sp){ sp = document.createElement('div'); sp.className = 'th-spacer'; lg.appendChild(sp); }
    sp.style.height = '0px';
    const top = lg.scrollTop + d.getBoundingClientRect().top - lg.getBoundingClientRect().top - 12;
    const kids = Array.from(lg.children).filter(x => !x.classList.contains('th-spacer')), last = kids[kids.length - 1];
    const bottom = last ? lg.scrollTop + last.getBoundingClientRect().bottom - lg.getBoundingClientRect().top + 20 : lg.scrollHeight;
    const below = bottom - top;
    const h = Math.max(0, lg.clientHeight - below); sp.style.height = h + 'px'; VS._sp = {room: VS._logRoom || (typeof vsChatRoom === 'function' ? vsChatRoom() : null), h};
    lg.scrollTop = Math.max(0, top); };
  land(); requestAnimationFrame(land); setTimeout(land, 250); setTimeout(land, 700);
}
function thDay(label){ return `<div class="th-day"><span>${esc(label)}</span></div>`; }
function thFmt(sec){ sec = Math.round(sec || 0); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function thVidOf(room, w){ return w.key ? VIDEOS.find(v => v.thKey === w.key) : VIDEOS.find(v => v.room === room && v.walk === w.vid && !v.thKey); }
function thStills(v){ return (typeof PHOTOS !== 'undefined') ? PHOTOS.filter(p => p.videoId === v.id).length : 0; }
function thWho(v){ const w = typeof walkFor === 'function' ? walkFor(v.walk) : null; return v.by && v.by !== 'Field agent' ? v.by : (w && w.conductor) || TH_ME; }
/* The file name, inline in Kai's words. It points at the tile in Media. */
function thChip(v){
  if(!v) return 'the video';
  return `<button type="button" class="th-chip" onclick="event.stopPropagation();thOpenVid(${v.id})" title="Show in Media"><svg viewBox="0 0 12 12" fill="currentColor"><path d="M3.5 2l6 4-6 4z"/></svg>${esc(v.name || 'video')}</button>`;
}
/* Media is already open on the right, so the thread points at the tile
   rather than opening the video over everything. The tile plays it. */
function thOpenVid(id){
  if(typeof setWorkMode === 'function' && typeof workMode !== 'undefined' && workMode !== 'pano') setWorkMode('pano');
  setTimeout(() => {
    const t = document.querySelector(`.pm-tile-video[data-vid="${id}"]`);
    if(!t){ if(typeof openVideoAny === 'function') openVideoAny(id); return; }
    t.scrollIntoView({block:'center', behavior:'smooth'});
    t.classList.remove('th-ping'); void t.offsetWidth; t.classList.add('th-ping');
    setTimeout(() => t.classList.remove('th-ping'), 2400);
  }, 80);
}
function thKai(html, cls){ return `<div class="th-kmsg${cls ? ' ' + cls : ''}"><span class="th-who">${typeof VS_AI_ICO !== 'undefined' ? VS_AI_ICO : ''}Kai</span>${html}</div>`; }
/* One block per past video: the video, then what was decided about it. */
function thWalkHtml(room, w, v){
  const open = TH.open[w.id] !== false;
  const vidRow = v ? `<button type="button" class="th-walk-vid" onclick="event.stopPropagation();thOpenVid(${v.id})" title="Show in Media">
      <span class="th-vid-th"><svg viewBox="0 0 12 12" fill="currentColor"><path d="M3.5 2l6 4-6 4z"/></svg></span>
      <span class="th-vid-t"><b>${esc(v.name || 'Video')}</b><small>${esc(thWho(v))} · ${thFmt(v.dur)}${thStills(v) ? ' · ' + thStills(v) + ' stills' : ''}${w.note ? ' · ' + esc(w.note) : ''}</small></span>
      <span class="th-vid-go">Media ›</span></button>` : '';
  return `<div class="th-walk${open ? ' open' : ''}" data-walk="${esc(w.id)}">${vidRow}
    <button type="button" class="th-fold-hd" aria-expanded="${open}" onclick="event.stopPropagation();thToggle('${esc(w.id)}')">
      <span class="th-fold-t"><b>${esc(thCount(w))}</b><small>${esc(thSum(w, room))}</small></span>
      <svg class="th-fold-car" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5l3 3 3-3"/></svg></button>
    ${open ? `<div class="th-fold-b">${w.rows.map((r, j) => {
      const key = w.id + ':' + j, S = w.live ? {k: r[2] ? 'skip' : 'upd', txt: r[1]} : thRowState(room, w, j);
      const act = S.k === 'skip' && !TH.scopeDone ? `<button type="button" class="th-reopen" onclick="event.stopPropagation();thReopen('${esc(room)}',${w.live ? `null,'${r[3]}'` : `'${esc(w.id)}',${j}`})">Review</button>`
        : S.k === 'review' ? `<button type="button" class="th-reopen" onclick="event.stopPropagation();thToCard()">Go to it ↓</button>` : '';
      const st = S.k === 'down' ? `${TH_DOWN}Thumbs down` : esc(S.txt);
      return `<div class="th-row is-${S.k}" data-row="${esc(key)}"${S.k === 'down' ? ' title="Marked as a bad suggestion. It doesn’t come back."' : ''}><span>${esc(r[0])}</span><em>${st}</em>${act}</div>`; }).join('')}</div>` : ''}
  </div>`;
}
const TH_DOWN = '<svg class="th-down" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M5 2.5h6.5l1.5 6H9.5l.7 3.2a1.3 1.3 0 0 1-2.4.9L5 9V2.5zM2.5 2.5H5V9H2.5z"/></svg>';
/* Header: how many were suggested, then what happened to them. */
function thCount(w){ const n = w.rows.length; return 'Reviewed · ' + n + ' suggested ' + (w.upd ? (n === 1 ? 'update' : 'updates') : (n === 1 ? 'task' : 'tasks')); }
/* Extra detail for suggestions that can come back as cards: what was said, and the task it would add. */
const TH_SAY = {
  'Under-cabinet lighting': {at:31, say:'Owner asked about lights under the uppers while we’re in there.', opt:'Install LED strip, 12 ft', cost:'$420.00'},
  'Dishwasher replacement': {at:38, say:'Dishwasher’s original. Door seal is shot and it leaks at the front.', opt:'Replace, standard 24 in.', cost:'$865.00'},
  'Replace baseboards': {at:44, say:'Baseboards are chipped all along the front wall.', opt:'Replace, paint-grade MDF', cost:'$610.00'},
  'Cabinet refinish, uppers and lowers': {at:22, say:'Cabinet doors are off and labeled. Sanding starts Monday.', from:'not_started', to:'in_progress'},
};
TH.q = {}; TH.ask = {};
/* What a past suggestion stands at now, including anything brought back for review. */
function thRowState(room, w, j){
  const r = w.rows[j], key = w.id + ':' + j, qid = TH.q[key];
  if(qid != null){ const it = pwFind(room, qid);
    if(it && !it.done) return {k:'review', txt:'In review'};
    if(it && it.done === 'skipped') return {k:'skip', txt:'Skipped again'};
    if(it) return w.upd ? {k:'upd', txt:'Updated today'} : {k:'add', txt:'Added · ' + ((it.sug && it.sug.cost) || '') + ' · change order'}; }
  if(r[2] === 'skip') return {k:'skip', txt:'Skipped'};
  if(r[2] === 'down') return {k:'down', txt:'Thumbs down'};
  if(/^Already/.test(r[1])) return {k:'scope', txt: r[1]};
  return {k: w.upd ? 'upd' : 'add', txt: r[1]};
}
function thSum(w, room){
  const c = {add:0, upd:0, scope:0, review:0, skip:0, down:0};
  w.rows.forEach((r, j) => { c[w.live ? (r[2] ? 'skip' : 'upd') : thRowState(room, w, j).k]++; });
  return [c.add && c.add + ' added', c.upd && c.upd + ' updated', c.scope && c.scope + ' already in scope', c.review && c.review + ' in review', c.skip && c.skip + ' skipped', c.down && c.down + ' thumbs down'].filter(Boolean).join(' · ');
}
function thToggle(id){ TH.open[id] = TH.open[id] === false; vsChatPaint(); }
/* Skipped suggestions from earlier videos that can still come back. */
function thEligible(room){
  if(TH.scopeDone) return [];
  const out = [];
  (TH_HIST[room] || []).forEach(x => { const w = x.walk; if(!w) return;
    w.rows.forEach((r, j) => { if(r[2] === 'skip' && TH.q[w.id + ':' + j] == null) out.push({w, j}); }); });
  return out;
}
/* A past suggestion comes back as a card in the suggestion area. */
function thQueue(room, w, j, front){
  const W = PW[room]; if(!W) return null;
  const key = w.id + ':' + j, r = w.rows[j], d = TH_SAY[r[0]] || {at:10, say:''};
  const v = thVidOf(room, w), day = (((TH_HIST[room] || []).slice(0, TH_HIST[room].findIndex(x => x.walk === w)).reverse().find(x => x.day) || {}).day || '').replace(/, \d{4}$/, '');
  const old = {key, vid: v ? v.id : null, from: 'Skipped ' + (day ? day + ' · ' : '') + (v ? v.name : '')};
  let it = TH.q[key] != null ? pwFind(room, TH.q[key]) : null;
  if(it){ it.done = null; }
  else if(w.upd){
    const t = TASKS.find(x => x.room === room && x.name.indexOf(r[0]) === 0); if(!t) return null;
    it = {id:_pwItem++, type:'task', taskId: t.id, at: d.at, quotes: d.say ? [{at: d.at, say: d.say, on: true}] : [], ids: [], sel: {}, rows: [{k:'status', from: d.from || t.status || 'not_started', to: d.to || 'in_progress', on: true}], old};
  } else {
    it = {id:_pwItem++, type:'old', at: d.at, say: d.say, sug: {n: r[0], opt: d.opt || '', cost: d.cost || '$0.00'}, old};
  }
  TH.q[key] = it.id;
  const items = W.items, at = items.indexOf(it); if(at >= 0) items.splice(at, 1);
  const first = items.findIndex(x => !x.done);
  if(front && first >= 0) items.splice(first, 0, it); else items.push(it);
  return it;
}
function thToCard(){ setTimeout(() => { const c = document.querySelector('#vsChatLog .ar-cur'); if(c){ c.scrollIntoView({block:'start', behavior:'smooth'}); c.classList.remove('th-flash'); void c.offsetWidth; c.classList.add('th-flash'); } }, 60); }
/* Review link on one old suggestion. */
function thReview(room, wid, j){
  const w = (TH_HIST[room] || []).map(x => x.walk).find(x => x && x.id === wid); if(!w) return;
  if(thQueue(room, w, j, true)){ TH.fold[room] = false; pwRefresh(); thToCard(); }
}
/* End of the batch: look at everything skipped earlier? */
function thReviewAll(room){
  thEligible(room).forEach(e => thQueue(room, e.w, e.j, false));
  TH.ask[room] = 'yes'; TH.fold[room] = false; pwRefresh(); thToCard();
}
/* The panel's footer: actions instead of a text field (no chat in this version). */
function thCtaHtml(room){
  return '';
  if(!room) return '';
  const el = thEligible(room).length, R = esc(room);
  return `<div class="th-ctas">
    <button type="button" class="th-cta" onclick="event.stopPropagation();vsChatClose();if(typeof addTaskToGroup==='function')addTaskToGroup('${R}')"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M7 3v8M3 7h8"/></svg>Add a task</button>

  </div>`;
}
function thNotNow(room){ TH.ask[room] = 'no'; vsChatPaint(); }
function thAskHtml(room){
  const W = PW[room]; if(!W || W.stub || W.state !== 'read' || pwOpenAll(room)) return '';
  const el = thEligible(room);
  if(TH.ask[room] === 'no') return el.length ? thKai(`<p>Okay. They stay in the thread above. Use Review on any of them when you want.</p>`) : '';
  if(!el.length) return '';
  const vids = new Set(el.map(e => e.w.id)).size;
  return thKai(`<p>That’s everything from today’s video. There ${el.length === 1 ? 'is 1 skipped suggestion' : 'are ' + el.length + ' skipped suggestions'} from ${vids === 1 ? 'an earlier video' : vids + ' earlier videos'} in the ${esc(room)}. Want to see ${el.length === 1 ? 'it' : 'them'}?</p>
    <div class="th-acts"><button type="button" class="th-btn" onclick="event.stopPropagation();thReviewAll('${esc(room)}')">Show me</button><button type="button" class="th-lnk" onclick="event.stopPropagation();thNotNow('${esc(room)}')">Not now</button></div>`, 'th-ask');
}
/* The card for a past task suggestion. Adding it during progress puts it on the change order. */
function thOldCardHtml(room, it, k, n){
  const R = esc(room);
  return `<div class="ar-cur pw-card is-co">
    <div class="ar-cur-hd"><b>${esc(it.sug.n)}</b><span class="ar-of">${k + 1} of ${n}</span></div>
    <div class="pw-card-hd"><span class="pw-tag th-old-tag">${esc(it.old.from)}</span><span class="pw-tag is-co">Change order if added</span></div>
    <div class="ar-body pw-body">
      <div class="ar-lbl">Suggested task</div>
      <div class="th-old-opt"><b>${esc(it.sug.opt)}</b><span>${esc(it.sug.cost)}</span></div>
      ${it.say ? `<div class="pw-sub"><div class="pw-sub-hd"><span class="pw-up-k">Kai heard</span></div>${pwQuote(room, it)}</div>` : ''}
    </div>
    <div class="ar-acts ao-acts">${pwBar(room, it, `<button class="ar-go" onclick="event.stopPropagation();thOldAdd('${R}',${it.id})">Add + change order</button><button class="ar-skip" onclick="event.stopPropagation();pwDismiss('${R}',${it.id})">Skip</button>`)}</div>
  </div>`;
}
function thOldAdd(room, id){
  const it = pwFind(room, id); if(!it) return; const s = it.sug;
  const tid = vsMakeTask(room, {n: s.n, at: it.at, opt: s.opt, say: it.say, quiet: true, photoIds: [], fromVid: it.old && it.old.vid, tpl: {gc:'', product: s.opt, qty:'1 ea', rate: s.cost, cost: s.cost}});
  const t = TASKS.find(x => x.id === tid);
  if(t){ t.status = 'not_started'; if(typeof __CO_ADDED !== 'undefined') __CO_ADDED.add(t.id); }
  it.done = 'new'; it.newId = tid;
  if(typeof toast === 'function') toast(s.n + ' added · change order');
  pwRefresh();
}
function thReopen(room, wid, j){
  if(wid) return thReview(room, wid, j);
  /* A skipped card from today's folded batch goes back into the queue. */
  const it = PW[room] && PW[room].items.find(x => String(x.id) === String(j)); if(it && typeof pwReopen === 'function'){ TH.fold[room] = false; pwReopen(room, it.id); thToCard(); }
}
/* Today's batch, as a past-style block once it's done and the user has left. */
function thLiveWalk(room){
  const W = PW[room]; if(!W || W.stub || !W.items.length || pwOpenAll(room) || !TH.fold[room]) return null;
  const done = W.items.filter(it => !it.old), sk = done.filter(it => it.done === 'skipped');
  return {id: 'live-' + room, live:true, upd:true,
    rows: done.map(it => [pwTitle(it), it.done === 'skipped' ? 'Skipped' : (it.summary || (it.done === 'co' || it.done === 'new' ? 'Change order' : 'Updated')), it.done === 'skipped' ? 'skip' : '', it.id])};
}
function thHistHtml(room){
  return (TH_HIST[room] || []).map(x => {
    if(x.day) return thDay(x.day + (TH_TIME[x.day] ? ' · ' + TH_TIME[x.day] : ''));
    if(x.walk) return thWalkHtml(room, x.walk, thVidOf(room, x.walk));
    if(x.you) return `<div class="th-you"><p>${esc(x.you)}</p></div>`;
    if(x.kai) return thKai(`<p>${esc(x.kai)}</p>`);
    return '';
  }).join('');
}
/* Kai's opening line for today's video, used by pwHtml. */
function thLead(room, v, lead){ return thKai(`<p>I watched ${thChip(v)} from today’s walk. ${esc(lead)}</p>`); }
function thLiveHtml(room, isNew){
  const W = PW[room]; if(!W) return pwHtml(room);
  const v = VIDEOS.find(x => x.id === W.vid);
  if(W.caught) return `<div class="th-caught">${AR_CK}<span>You’re caught up on the ${esc(room)}. Kai will add the next video here.</span></div>`;
  const when = thWhen(v && v.at ? v.at : Date.now());
  const div = isNew ? `<div class="th-day th-new"><span>New since your last visit · ${esc(when)}</span></div>` : thDay(when);
  let body = '';
  if(W.stub && W.state === 'reading') body = thState('busy', `I’m still watching ${thChip(v)}${W.retried ? ' again' : ''} from today’s walk. Suggestions will show up here.`);
  else if(W.stub && W.state === 'failed') body = thState('err', `I couldn’t process ${thName(v)} from today’s walk.${W.startErr ? '<span class="th-st-note">I couldn’t start it again. Check your connection and try again.</span>' : ''}`, `<button type="button" class="th-btn" onclick="event.stopPropagation();thRetry('${esc(room)}')">Try again</button>`);
  else if(W.stub && W.state === 'empty') body = thState('', `I watched ${thChip(v)}${W.retried ? ' on the second try' : ''} and didn’t find any tasks in it.`,
    `<button type="button" class="th-btn" onclick="event.stopPropagation();vsChatClose();if(typeof addTaskToGroup==='function')addTaskToGroup('${esc(room)}')">Add a task</button><button type="button" class="th-lnk" onclick="event.stopPropagation();thRetry('${esc(room)}')">Try again</button>`);
  else { const lw = thLiveWalk(room); body = (lw ? thWalkHtml(room, lw, v) : pwHtml(room)) + thAskHtml(room); }
  return div + body;
}
function thRetry(room){
  const W = PW[room]; if(!W) return;
  /* The click itself can fail (no connection): say so, keep the button, and let them click again. */
  if(W.startFail && !W.startTried){ W.startTried = true; W.startErr = true; vsChatPaint(); return; }
  W.startErr = false;
  W.state = 'reading'; W.retried = true; vsChatPaint(); if(typeof renderAll === 'function') renderAll();
  setTimeout(() => { W.state = 'empty'; vsChatPaint(); if(typeof renderAll === 'function') renderAll(); }, 2600);
}
function thHtml(room){
  thSeed();
  const W = PW[room], pending = W && !W.caught && (W.stub || pwOpenAll(room) > 0 || W.state === 'reading');
  const hist = thHistHtml(room);
  const unseen = pending && !TH.seen[room] && hist;
  return hist + thLiveHtml(room, !!unseen);
}
/* ── Looking back: the chat box finds earlier suggestions ── */
const TH_ASK = /\?|^(find|search|show|look|what|when|where|which|did|was|were|any|list)\b|\b(skipped|suggest(ed|ion|ions)?|past|previous|earlier|older)\b/i;
const TH_STOP = new Set('find search show look what when where which did was were any list skipped skip suggest suggested suggestion suggestions past previous earlier older about the for from with that this there they kai video videos walk walks anything something have has had all and are not get got old'.split(' '));
function thIndex(room){
  const out = []; let day = '';
  (TH_HIST[room] || []).forEach(x => {
    if(x.day) day = x.day.replace(/, \d{4}$/, '');
    if(!x.walk) return;
    const v = thVidOf(room, x.walk);
    x.walk.rows.forEach((r, j) => { const S = thRowState(room, x.walk, j); out.push({t: r[0], out: S.txt, skip: S.k === 'skip', down: S.k === 'down', upd: !!x.walk.upd, wid: x.walk.id, j, v, day}); });
  });
  const W = PW[room];
  if(W && !W.stub) W.items.forEach(it => { if(!it.done || it.old) return;
    out.push({t: pwTitle(it), out: it.done === 'skipped' ? 'Skipped' : 'Updated', skip: it.done === 'skipped', live: true, id: it.id, v: VIDEOS.find(x => x.id === W.vid), day:'Today'}); });
  return out;
}
function thFind(room, q){
  const words = String(q).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !TH_STOP.has(w));
  const onlySkip = /\bskip/i.test(q);
  let hits = thIndex(room).filter(h => (!onlySkip || h.skip) && (!words.length || words.some(w => h.t.toLowerCase().indexOf(w.slice(0, Math.max(4, w.length - 2))) >= 0)));
  /* Same task across several videos: newest first. */
  hits.reverse();
  return {words, onlySkip, hits: hits.slice(0, 8)};
}
function thFindHtml(room, m){
  const r = m.res, about = r.words.length ? '“' + esc(r.words.join(' ')) + '”' : '';
  if(!r.hits.length) return thKai(`<p>I didn’t find ${r.onlySkip ? 'a skipped suggestion' : 'a past suggestion'}${about ? ' for ' + about : ''} in the ${esc(room)}.</p>
    ${m.text && r.words.length ? `<div class="th-acts"><button type="button" class="th-btn" onclick="event.stopPropagation();vsChatSend(${esc(JSON.stringify(m.text))}, true)">Add it as a task</button></div>` : ''}`);
  const head = r.onlySkip && !about ? `Here’s what was skipped in the ${esc(room)}:` : `${r.hits.length} past ${r.hits.length === 1 ? 'suggestion' : 'suggestions'}${about ? ' for ' + about : ''}${r.onlySkip ? ', skipped' : ''}:`;
  return thKai(`<p>${head}</p><div class="th-find">${r.hits.map(h => `<div class="th-find-r${h.skip ? ' is-skip' : ''}">
      <div class="th-find-t"><b>${esc(h.t)}</b><small>${esc(h.out)} · ${h.v ? esc(h.v.name) + ' · ' : ''}${esc(h.day)}</small></div>
      <button type="button" class="th-lnk" onclick="event.stopPropagation();thShow(${h.live ? `'live-${esc(room)}',null` : `'${esc(h.wid)}',${h.j}`})">Show</button>
      ${h.skip && !TH.scopeDone ? `<button type="button" class="th-reopen" onclick="event.stopPropagation();thReopen('${esc(room)}',${h.live ? `null,'${h.id}'` : `'${esc(h.wid)}',${h.j}`})">Review</button>` : ''}
    </div>`).join('')}</div>`);
}
/* Scroll the thread to a decision and flash it. */
function thShow(wid, j){
  TH.open[wid] = true; vsChatPaint();
  setTimeout(() => {
    const el = document.querySelector(j == null ? `.th-walk[data-walk="${wid}"]` : `.th-row[data-row="${wid}:${j}"]`)
      || document.querySelector(`.th-walk[data-walk="${wid}"]`) || document.querySelector('.ar-cur');
    if(!el) return;
    el.scrollIntoView({block:'center', behavior:'smooth'});
    el.classList.remove('th-flash'); void el.offsetWidth; el.classList.add('th-flash');
  }, 40);
}
/* Land on the first new thing the first time a thread opens; offer a way back down. */
function thAfterPaint(room){
  const lg = document.getElementById('vsChatLog'); if(!lg || !room) return;
  if(TH.land !== room){
    TH.land = room;
    /* Measure against the log itself, after layout settles, and leave room
       so the red line sits inside the top of the view, not under its edge. */
    thLandNewest();
  }
  let pill = document.getElementById('thJump');
  if(!pill){ pill = document.createElement('button'); pill.id = 'thJump'; pill.type = 'button'; pill.className = 'th-jump';
    pill.innerHTML = 'Jump to latest<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5l3 3 3-3"/></svg>';
    pill.onclick = e => { e.stopPropagation(); const l = document.getElementById('vsChatLog'); if(l) l.scrollTo({top: l.scrollHeight, behavior:'smooth'}); };
    const host = document.getElementById('vsChat'); if(host) host.appendChild(pill); }
  const sync = () => { const far = lg.scrollHeight - lg.scrollTop - lg.clientHeight > 260; pill.classList.toggle('on', far); };
  lg.onscroll = sync; sync();
}
/* Leaving a group: what was new is now seen, and a finished batch folds. */
function thLeave(room){
  if(!room) return;
  TH.seen[room] = true;
  if(PW[room] && !PW[room].stub && PW[room].items.length && !pwOpenAll(room)) TH.fold[room] = true;
  if(TH.land === room) TH.land = null;
}


/* ══ Initial walk: more than one video in a group ═══════════════════════
   Before the scope is approved, a group can get a second video. The panel
   lists the group's videos above the cards, each with its state, and Kai
   says what's happening with the newest one. */
const IV = {};
const IV_PLAN = {
  'Living Room':     {state:'new', dur:52, lines:[
    {at:12, note:'Baseboards chipped along the front wall.', say:'baseboards are chipped all along the front wall', task:'Baseboards', opt:'Replace : paint-grade MDF, 48 lf', conf:.82},
    {at:31, note:'Outlet covers cracked.', say:'couple of outlet covers are cracked, swap them all', task:'Outlet and switch covers', opt:'Replace : 6 covers', conf:.76}]},
  'Bath 1':          {state:'failed', dur:41},
  'Primary Bedroom': {state:'same', dur:38, firstNote:'Failed once · retried · processed'},
  'Garage':          {state:'never', dur:29},
  /* Second video failed while the first video's suggestions are still waiting. */
  'Interior General':{state:'failed', dur:36, waiting:true},
};
/* One video in the group, in a state other than done. */
const SV = {
  'Bedroom 3':        {state:'reading'},
  'Bedroom 2':        {state:'failed', next:'ok'},
  'Roof':             {state:'never', next:'ok'},
  'Exterior General': {state:'empty', next:'empty'},
};
function svRetry(room){
  const S = SV[room]; if(!S) return;
  if(S.state === 'failed' || S.state === 'empty') S.retried = true;
  S.state = 'reading'; vsChatPaint(); if(typeof renderAll === 'function') renderAll();
  setTimeout(() => { S.state = S.next || 'ok'; vsChatPaint(); if(typeof renderAll === 'function') renderAll(); }, 2600);
}
function svHtml(room){
  const S = (typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE) ? null : SV[room]; if(!S || S.state === 'ok') return '';
  const v = vsVid(room), R = esc(room);
  if(S.state === 'reading') return thState('busy', `I’m watching ${thChip(v)}${S.retried ? ' again' : ''}. Suggestions will show up here when I’m done.`);
  if(S.state === 'failed') return thState('err', `I couldn’t process ${thName(v)}.`, `<button type="button" class="th-btn" onclick="event.stopPropagation();svRetry('${R}')">Try again</button>`);
  if(S.state === 'never') return thState('', `${thChip(v)} uploaded, but I haven’t started on it yet.`, `<button type="button" class="th-btn" onclick="event.stopPropagation();svRetry('${R}')">Start processing</button>`);
  if(S.state === 'empty') return thState('', `I watched ${thChip(v)}${S.retried ? ' again' : ''} and didn’t find any tasks in it.`,
    `<button type="button" class="th-btn" onclick="event.stopPropagation();vsChatClose();if(typeof addTaskToGroup==='function')addTaskToGroup('${R}')">Add a task</button><button type="button" class="th-lnk" onclick="event.stopPropagation();svRetry('${R}')">Try again</button>`);
  return '';
}
function ivSeed(room){
  if(IV[room] || !IV_PLAN[room] || (typeof CRAWL_PHASE !== 'undefined' && CRAWL_PHASE) || typeof VIDEOS === 'undefined') return;
  const v1 = VIDEOS.find(v => v.room === room && v.walk === 'initial' && !v.thKey); if(!v1) return;
  const pl = IV_PLAN[room], now = Date.now();
  const id = _thNewVid({room, dur: pl.dur, walk:'initial', thKey:'iv-' + room, addedAt: now, at: now, by:'S. Martin', name: thImg(room, 3)});
  IV[room] = {state: pl.state, vid: id, first: v1.id, firstNote: pl.firstNote || '', firstAt: now - (95 + room.length * 4) * 60000, waiting: !!pl.waiting};
}
/* What was decided on the first video, by task name prefix: added (with cost), skipped, or thumbs down. */
const IV_DONE = {
  'Living Room':     [['Interior paint', 'add', '$553.00'], ['Ceiling fan', 'skip']],
  'Bath 1':          [['Vanity replacement', 'add', '$1,579.00'], ['Toilet fill valve', 'down']],
  'Primary Bedroom': [['Carpet replacement', 'add', '$1,491.00'], ['Window blinds', 'add', '$575.00']],
  'Garage':          [['Garage door opener', 'skip']],
};
function ivDecide(room){
  const I = IV[room]; if(!I || I.decided || !vsIsRead(room) || (IV_PLAN[room] && IV_PLAN[room].waiting)) return;
  I.decided = true;
  const R = arState(room), plan = IV_DONE[room] || [];
  R.items.forEach(it => {
    const d = plan.find(x => it.l.task.indexOf(x[0]) === 0) || ['', 'skip'];
    if(d[1] === 'add'){
      const opt = 'From the first video';
      vsMakeTask(room, {n: it.l.task, at: it.l.at || 5, opt, quiet: true, photoIds: [], tpl: {product: opt, qty: '1 ea', rate: d[2], cost: d[2]}});
      it.status = 'added'; it.saved = opt + ' · ' + d[2]; vsDraftState(room).added[it.l.task] = true;
    } else {
      it.status = 'skipped'; vsDraftState(room).dismissed[it.l.task] = true;
      if(d[1] === 'down') it.fb = true;
    }
  });
  R.i = 0;
}
function ivInject(room){
  const I = IV[room], pl = IV_PLAN[room]; if(!I || I.injected || !I.decided || !pl || !pl.lines) return;
  I.injected = true;
  const R = arState(room);
  pl.lines.forEach(l => R.items.push({l, v2:true, phase:'task', photos:null, ids:null, opt:null, lines:null, status:'open'}));
  R.i = R.items.findIndex(x => x.status === 'open');
}
function ivState(room){ ivSeed(room); if(IV[room]){ ivDecide(room); ivInject(room); } return IV[room] || null; }
/* Initial walk: the first video as one block (video, then every task Kai
   suggested from it and where each stands), Kai's line naming it, then the cards. */
function thInitLead(room, nAll){
  const I = (typeof ivState === 'function') ? ivState(room) : null;
  const v = vsVid(room), R = arState(room), n = R.items.length;
  const read = vsIsRead(room), open = R.items.filter(x => x.status === 'open').length;
  if(I && I.injected){
    const v2 = VIDEOS.find(x => x.id === I.vid), its = R.items;
    const nNew = its.filter(x => x.v2).length, openNew = its.some(x => x.v2 && x.status === 'open'), openOld = its.some(x => !x.v2 && x.status === 'open');
    let out = `<div class="th-grp">${thDay(thWhen(I.firstAt))}${thInitBlock(room, v, I.firstNote)}</div>`;
    out += `<div class="th-grp">${thDay(thWhen(v2 && v2.at ? v2.at : Date.now()))}`;
    if(openNew) out += thKai(`<p>I watched ${thChip(v2)} and found ${nNew} new ${nNew === 1 ? 'task' : 'tasks'}. Let’s go one at a time.</p>`, 'th-lead') + arHtml(room);
    else out += thKai(`<p>I watched ${thChip(v2)}. You’ve reviewed all ${nNew} new ${nNew === 1 ? 'suggestion' : 'suggestions'} from it.</p>`, 'th-lead') + thInitBlock(room, v2, '', true);
    out += '</div>';
    if(!openNew){
      const sk = ivSkipped(room).length;
      if(openOld) out += `<div class="th-grp">${thKai(`<p>${I.ask === 'yes' ? 'Here are the skipped suggestions from the earlier video, one at a time.' : 'Here’s the earlier suggestion you asked to look at again.'}</p>`)}${arHtml(room)}</div>`;
      else if(I.ask === 'yes') out += `<div class="th-grp">${thKai(`<p>That’s everything from the earlier video too. You’re all caught up on the ${esc(room)}.</p>`)}</div>`;
      else if(sk && I.ask !== 'no') out += `<div class="th-grp">${thKai(`<p>That’s everything from the new video. There ${sk === 1 ? 'is 1 skipped suggestion' : 'are ' + sk + ' skipped suggestions'} from the earlier video. Want to see ${sk === 1 ? 'it' : 'them'}?</p><div class="th-acts"><button type="button" class="th-btn" onclick="event.stopPropagation();ivReviewAll('${esc(room)}')">Show me</button><button type="button" class="th-lnk" onclick="event.stopPropagation();IV['${esc(room)}'].ask='no';vsChatPaint()">Not now</button></div>`, 'th-ask')}</div>`;
      else if(sk && I.ask === 'no') out += `<div class="th-grp">${thKai(`<p>Okay. They stay in the earlier video above. Use Review on any of them when you want.</p>`)}</div>`;
    }
    return out;
  }
  if(I && I.waiting){
    /* The first video's suggestions are still waiting: its section stays live, the new video follows. */
    const say = open ? `I watched ${thChip(v)} and found ${nAll} ${nAll === 1 ? 'task' : 'tasks'}. Let’s go one at a time.` : `I watched ${thChip(v)}. You’ve reviewed all ${n} ${n === 1 ? 'suggestion' : 'suggestions'} from it.`;
    return `<div class="th-grp">${thDay(thWhen(I.firstAt))}${thKai(`<p>${say}</p>`, 'th-lead')}${open ? arHtml(room) : thInitBlock(room, v)}</div>` + ivHtml(room);
  }
  const sv = (typeof svHtml === 'function') ? svHtml(room) : '';
  if(sv) return `<div class="th-grp">${sv}</div>`;
  if(I){
    /* The earlier video is a summary. The new video's message comes after it, and any
       suggestion brought back with Review is reviewed below that. */
    const back = open ? thKai(`<p>Here’s the suggestion from ${thChip(v)} you asked to look at again.</p>`) + arHtml(room) : '';
    return `<div class="th-grp">${thDay(thWhen(I.firstAt))}${thInitBlock(room, v, I.firstNote)}</div>`
      + ivHtml(room) + (back ? `<div class="th-grp">${back}</div>` : '');
  }
  let say;
  if(!read) say = `I’m watching ${thChip(v)} now, looking for tasks.`;
  else if(!nAll) say = `I watched ${thChip(v)} and didn’t hear any tasks in it.`;
  else if(!open) say = `I watched ${thChip(v)}. You’ve reviewed all ${n} ${n === 1 ? 'suggestion' : 'suggestions'} from it.`;
  else say = `I watched ${thChip(v)} and found ${nAll} ${nAll === 1 ? 'task' : 'tasks'}. Let’s go one at a time.`;
  return `<div class="th-grp">${thKai(`<p>${say}</p>`, 'th-lead')}${read ? arHtml(room) : vsSuggHtml(room)}</div>`;
}
function thInitRow(room, it, k, cur){
  const t = _arTask(it), R = esc(room);
  if(it.fb) return `<div class="th-row is-down"><span>${esc(t)}</span><em>${TH_DOWN}Thumbs down</em></div>`;
  if(it.status === 'added'){ const c = String(it.saved || '').split(' · ').pop(); return `<div class="th-row is-add"><span>${esc(t)}</span><em>Added${c ? ' · ' + esc(c) : ''}</em></div>`; }
  if(it.status === 'skipped') return `<div class="th-row is-skip"><span>${esc(t)}</span><em>Skipped</em><button type="button" class="th-reopen" onclick="event.stopPropagation();arReopen('${R}',${k})">Review</button></div>`;
  return `<div class="th-row is-review"><span>${esc(t)}</span><em>In review</em><button type="button" class="th-reopen" onclick="event.stopPropagation();thToCard()">Go to it ↓</button></div>`;
}
function thInitBlock(room, v, note, v2){
  const R = arState(room), mine = R.items.map((it, k) => ({it, k})).filter(x => !!x.it.v2 === !!v2);
  const n = mine.length, id = 'init-' + room + (v2 ? '-2' : ''), open = TH.open[id] !== false;
  const c = {add:0, skip:0, down:0, open:0};
  mine.map(x => x.it).forEach(it => { c[it.fb ? 'down' : it.status === 'added' ? 'add' : it.status === 'skipped' ? 'skip' : 'open']++; });
  const sum = [c.add && c.add + ' added', c.skip && c.skip + ' skipped', c.down && c.down + ' thumbs down', c.open && c.open + ' to review'].filter(Boolean).join(' · ');
  const vidRow = v ? `<button type="button" class="th-walk-vid" onclick="event.stopPropagation();thOpenVid(${v.id})" title="Show in Media">
      <span class="th-vid-th"><svg viewBox="0 0 12 12" fill="currentColor"><path d="M3.5 2l6 4-6 4z"/></svg></span>
      <span class="th-vid-t"><b>${esc(v.name || 'Video')}</b><small>${esc(thWho(v))} · ${thFmt(v.dur)}${thStills(v) ? ' · ' + thStills(v) + ' stills' : ''}${note ? ' · ' + esc(note) : ''}</small></span>
      <span class="th-vid-go">Media ›</span></button>` : '';
  return `<div class="th-walk${open ? ' open' : ''}">${vidRow}
    <button type="button" class="th-fold-hd" aria-expanded="${open}" onclick="event.stopPropagation();thToggle('${esc(id)}')">
      <span class="th-fold-t"><b>${c.open ? '' : 'Reviewed · '}${n} suggested ${n === 1 ? 'task' : 'tasks'}</b><small>${sum}</small></span>
      <svg class="th-fold-car" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5l3 3 3-3"/></svg></button>
    ${open ? `<div class="th-fold-b">${mine.map(x => thInitRow(room, x.it, x.k, x.it.status === 'open' && x.k === R.i)).join('')}</div>` : ''}
  </div>`;
}
/* The second video: its own section, after the first video's cards. */
function ivHtml(room){
  const I = ivState(room); if(!I) return '';
  const v2 = VIDEOS.find(v => v.id === I.vid), R = esc(room);
  const tryBtn = lbl => `<button type="button" class="th-btn" onclick="event.stopPropagation();ivRetry('${R}')">${lbl}</button>`;
  let body = '';
  if(I.state === 'reading') body = thState('busy', `I’m still watching ${thChip(v2)}${I.retried ? ' again' : ''}. If I spot anything new, I’ll suggest it here.`);
  else if(I.state === 'failed') body = thState('err', `I couldn’t process ${thName(v2)}.`, tryBtn('Try again'));
  else if(I.state === 'never') body = thState('', `${thChip(v2)} uploaded, but I haven’t started on it yet.`, tryBtn('Start processing'));
  else if(I.state === 'same') body = thState('', `I watched ${thChip(v2)}. It shows the same work as the earlier video, so there’s nothing new to suggest.`);
  else if(I.state === 'empty') body = thState('', `I watched ${thChip(v2)}${I.retried ? ' on the second try' : ''} and didn’t find any tasks in it.`,
    `<button type="button" class="th-btn" onclick="event.stopPropagation();vsChatClose();if(typeof addTaskToGroup==='function')addTaskToGroup('${R}')">Add a task</button><button type="button" class="th-lnk" onclick="event.stopPropagation();ivRetry('${R}')">Try again</button>`);
  return `<div class="th-grp is-next">${thDay(thWhen(v2 && v2.at ? v2.at : Date.now()))}${body}</div>`;
}
/* Initial walk with an earlier video: bring back what was skipped on it (never thumbs-down). */
function ivSkipped(room){ const R = arState(room); return R.items.map((it, k) => ({it, k})).filter(x => x.it.status === 'skipped' && !x.it.fb && !x.it.v2); }
function ivCtaHtml(room){
  if(!room || !(typeof IV !== 'undefined' && IV[room])) return '';
  const n = ivSkipped(room).length; if(!n) return '';
  return `<div class="th-ctas"><button type="button" class="th-cta" onclick="event.stopPropagation();ivReviewAll('${esc(room)}')">Review skipped<b>${n}</b></button></div>`;
}
function ivReviewAll(room){
  const sk = ivSkipped(room); if(!sk.length) return;
  const R = arState(room), st = vsDraftState(room);
  sk.forEach(x => { x.it.status = 'open'; x.it.phase = 'task'; delete st.dismissed[x.it.l.task]; });
  R.i = sk[0].k; if(IV[room]) IV[room].ask = 'yes'; if(typeof renderAll === 'function') renderAll(); vsChatPaint(); thToCard();
}
function ivRetry(room){
  const I = IV[room]; if(!I) return;
  if(I.state === 'failed' || I.state === 'empty') I.retried = true;
  I.state = 'reading'; vsChatPaint(); if(typeof renderAll === 'function') renderAll();
  setTimeout(() => { I.state = 'empty'; vsChatPaint(); if(typeof renderAll === 'function') renderAll(); }, 2600);
}

/* Full-size video, info panel: the tasks this video put into the scope, each
   at the moment it came from. Only tasks added from this video; skipped and
   thumbs-down suggestions live in the AI panel. */
function vidScopeTasks(v){ return (typeof TASKS === 'undefined') ? [] : TASKS.filter(t => t.fromVid === v.id).sort((a, b) => (a.fromAt || 0) - (b.fromAt || 0)); }
function vidScopeHtml(v){
  if(!v || !v.room) return '';
  const ts = vidScopeTasks(v);
  const fmt = sec => Math.floor(sec / 60) + ':' + String(Math.round(sec % 60)).padStart(2, '0');
  return `<div class="po-section">
    <div class="po-section-title">Added to scope from this video${ts.length ? ' · ' + ts.length : ''}</div>
    ${ts.length ? `<div class="po-vtasks">${ts.map(t => `<div class="po-vtask">
        ${t.fromAt > 0 ? `<button type="button" class="po-vt-at" onclick="event.stopPropagation();vidScopeSeek(${v.id},${t.fromAt})" title="Jump to this moment">${fmt(t.fromAt)}</button>` : '<span class="po-vt-at is-none">—</span>'}
        ${(() => { const co = vidScopeCo(t); return `<button type="button" class="po-vt-n${co ? ' is-co' : ''}" onclick="event.stopPropagation();vidScopeOpen(${t.id})" title="${co ? 'Change order #' + co : 'Open in the scope'}">${esc(t.name)}</button>
        ${co ? `<span class="po-vt-co" title="Change order #${co}" aria-label="Change order #${co}">${VS_CO_TRI}</span>` : ''}`; })()}
        <span class="po-vt-c">${esc(t.cost || '')}</span></div>`).join('')}</div>`
      : '<div class="po-note-none">Nothing from this video has been added to the scope yet.</div>'}
  </div>`;
}
/* Change orders: a task on one is struck through and flagged with a red triangle.
   Numbered in the order they come up; Countertops went through one on the Feb 17 walk. */
const VS_CO_SEED = {'Countertops and backsplash': 2};
const VS_CO_NUM = {}; let _vsCoNext = 3;
function vidScopeCo(t){
  const seed = Object.keys(VS_CO_SEED).find(k => t.name.indexOf(k) === 0);
  const on = !!seed || (typeof taskHasDraftChangeOrder === 'function' && taskHasDraftChangeOrder(t)) || (typeof __CO_SUBMITTED !== 'undefined' && __CO_SUBMITTED.has(t.id));
  if(!on) return null;
  if(VS_CO_NUM[t.id] == null) VS_CO_NUM[t.id] = seed ? VS_CO_SEED[seed] : _vsCoNext++;
  return 'CO-' + String(VS_CO_NUM[t.id]).padStart(3, '0');
}
const VS_CO_TRI = '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M8 0.5L15.5 13.5H0.5z" fill="currentColor"/></svg>';
function vidScopeSeek(id, at){ const v = VIDEOS.find(x => x.id === id); if(v && typeof povLoad === 'function') povLoad(v, Math.max(0, at - 5)); }
function vidScopeOpen(id){
  if(typeof closePoModal === 'function') closePoModal();
  if(typeof vsChatClose === 'function' && typeof VS !== 'undefined' && VS.chatOpen) vsChatClose();
  if(typeof selectTask === 'function') selectTask(id);
}
function _v2gBootSeeds(){ _v2gSkipUpload(); _v2gProgressVideo(); if(typeof _vsBoot === "function") _vsBoot(); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(_v2gBootSeeds, 0));
else setTimeout(_v2gBootSeeds, 0);

renderAll();

/* ═══ Task picker ═════════════════════════════════════════════════════
   The web app's "Add a task" picker: type to search, filter by department,
   tasks listed under their department. Used wherever a line from a file
   is matched to one of Kai's tasks. */
const TP = {q:'', dept:'All', title:'', cb:null};
function openTaskPicker(title, cb){
  Object.assign(TP, {q:'', dept:'All', title, cb});
  let el = document.getElementById('tp');
  if(!el){ el = document.createElement('div'); el.id = 'tp'; el.className = 'tp-scrim';
    el.addEventListener('mousedown', e => { if(e.target === el) closeTaskPicker(); });
    document.body.appendChild(el); }
  el.hidden = false;
  el.innerHTML = `<div class="tp" role="dialog" aria-label="${esc(title)}">
    <h2 class="tp-t">${esc(title)}</h2>
    <label class="tp-s"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14" stroke-linecap="round"/></svg>
      <input id="tpQ" type="text" placeholder="Search tasks…" autocomplete="off" oninput="TP.q=this.value;tpDraw()"></label>
    <div class="tp-chips" id="tpChips"></div>
    <div class="tp-list" id="tpList"></div>
    <div class="tp-ft"><button class="btn-s" type="button" onclick="closeTaskPicker()">Cancel</button></div></div>`;
  tpDraw();
  setTimeout(() => { const q = document.getElementById('tpQ'); if(q) q.focus(); }, 0);
}
function closeTaskPicker(){ const el = document.getElementById('tp'); if(el){ el.hidden = true; el.innerHTML = ''; } TP.cb = null; }
function tpDraw(){
  const q = TP.q.trim().toLowerCase();
  const hits = TASKS.filter(t => !q || (taskName(t) + ' ' + t.n.dept + ' ' + t.n.trade).toLowerCase().includes(q));
  const depts = [...new Set(hits.map(t => t.n.dept))].sort();
  if(TP.dept !== 'All' && !depts.includes(TP.dept)) TP.dept = 'All';
  document.getElementById('tpChips').innerHTML =
    [['All', hits.length], ...depts.map(d => [d, hits.filter(t => t.n.dept === d).length])].map(([d, n]) =>
      `<button type="button" class="tp-chip${TP.dept === d ? ' on' : ''}" onclick="TP.dept='${esc(d)}';tpDraw()">${esc(d)} <i>${n}</i></button>`).join('');
  const show = TP.dept === 'All' ? depts : [TP.dept];
  document.getElementById('tpList').innerHTML = !hits.length
    ? `<div class="tp-none">No tasks match “${esc(TP.q)}”.</div>`
    : show.map(d => { const ts = hits.filter(t => t.n.dept === d);
        return `<div class="tp-g"><div class="tp-gh">${esc(d)} <i>${ts.length}</i></div>
          ${ts.map(t => `<button type="button" class="tp-r" onclick="tpPick('${t.key}')">${esc(taskName(t))}<i>${esc(t.n.unit)}</i></button>`).join('')}</div>`; }).join('');
}
function tpPick(key){ const cb = TP.cb; closeTaskPicker(); if(cb) cb(key); }
document.addEventListener('keydown', e => { if(e.key === 'Escape' && TP.cb) closeTaskPicker(); });

/* Where the picker is used. */
function pickFor(id, lid){ const l = revLine(id, lid);
  openTaskPicker(`Match “${l.raw}” to a task`, key => { l.pick = key; renderBook(); }); }
function pickMatchFor(id, lid){ const l = revLine(id, lid);
  openTaskPicker(`Match “${l.raw}” to a task`, key => { l.pick = key; revMatch(id, lid); }); }
function pickRematch(id, mid){ const R = revData(BOOKS.find(b => b.id === id)), x = R.ok.find(y => y.id === mid);
  openTaskPicker(`Match “${x.raw}” to a task`, key => revRematch(id, mid, key)); }

(function(){
  const s = document.createElement('style');
  s.textContent = `
.tp-scrim{position:fixed;inset:0;z-index:2000;background:rgba(26,26,26,.32);display:flex;align-items:center;justify-content:center;padding:24px}
.tp-scrim[hidden]{display:none}
.tp{width:min(720px,100%);height:min(820px,calc(100vh - 48px));display:flex;flex-direction:column;background:var(--white,#fff);padding:32px 34px 22px;box-shadow:0 18px 48px rgba(26,26,26,.22)}
.tp-t{font-family:var(--display);font-size:22px;font-weight:500;margin:0 0 18px;color:var(--ink)}
.tp-s{display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--ink);padding:0 0 10px}
.tp-s svg{width:18px;height:18px;color:var(--t3)}
.tp-s input{flex:1;border:0;outline:0;background:none;font-family:var(--body);font-size:17px;font-style:italic;color:var(--ink)}
.tp-s input:not(:placeholder-shown){font-style:normal}
.tp-chips{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 10px}
.tp-chip{height:34px;padding:0 13px;border:1px solid var(--stroke);background:var(--white,#fff);font-family:var(--body);font-size:14px;color:var(--t2);cursor:pointer}
.tp-chip i{font-style:normal;color:var(--t3);margin-left:4px;font-size:12px}
.tp-chip:hover{border-color:var(--ink)}
.tp-chip.on{background:var(--ink);border-color:var(--ink);color:var(--white,#fff)}
.tp-chip.on i{color:#BDB8AA}
.tp-list{flex:1;min-height:0;overflow:auto;margin:6px -8px 0 0;padding-right:8px}
.tp-g+.tp-g{margin-top:8px}
.tp-gh{font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--t3);padding:16px 0 10px;border-bottom:1px solid var(--stroke)}
.tp-gh i{font-style:normal;margin-left:6px}
.tp-r{display:flex;align-items:baseline;justify-content:space-between;width:100%;padding:14px 0;border:0;border-bottom:1px solid var(--stroke);background:none;text-align:left;font-family:var(--body);font-size:16px;color:var(--ink);cursor:pointer}
.tp-r i{font-style:normal;font-family:var(--mono);font-size:10px;color:var(--t3)}
.tp-r:hover{background:var(--accent,#FDFF86)}
.tp-none{padding:24px 0;color:var(--t3);font-size:14px}
.tp-ft{display:flex;justify-content:flex-end;padding-top:16px}`;
  document.head.appendChild(s);
})();

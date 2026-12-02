/* ════════════ NAV · tabs in the black bar ════════════
   The work tabs move up into the app toolbar, in the order Overview,
   Scope, Shop, Media, Models, Documents. The stepper and the bell come
   out; Your turn, Handoff and Review order sit on the right as shown in
   the design (not wired). The step's own action takes the yellow
   button when a step has one. The tabs still drive the panel: the label
   opens a tab, the box shows it beside the current one, the caret holds
   the tab's view options. */
(function(){
const $ = id => document.getElementById(id);
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ORDER = ['overview', 'shop', 'store', 'pano', 'floorplan', 'artifact'];
const bar = $('appToolbar');
const stages = $('stages');
const tabs = document.createElement('nav'); tabs.className = 'ktabs'; tabs.id = 'kTabs'; tabs.setAttribute('aria-label', 'Job tabs');
if(stages) stages.after(tabs); else bar.appendChild(tabs);
/* Your turn and Handoff, ahead of the yellow button. */
const wrap = $('appApproveWrap');
const extra = document.createElement('span'); extra.className = 'ktb-extra';
extra.innerHTML = '<button class="ktb-turn" type="button">Your turn</button><button class="ktb-hand" type="button">Handoff</button>';
if(wrap) wrap.before(extra);
const av = bar.querySelector('.app-avatar'); if(av) av.textContent = 'MA';

const panelW = () => { try{ const w = $('iframe').contentWindow; return w && w.__kfReady ? w : null; }catch(e){ return null; } };
let menuFor = null, last = '';
function read(w){
  try{ return JSON.parse(w.eval(`JSON.stringify({m:workMode, s:(typeof splitMode!=='undefined'?splitMode:null),
    modes:WORK_MODES.map(x=>[x.id, x.label, isSplittable(x.id)])})`)); }catch(e){ return null; }
}
function specs(w, id){
  try{ return JSON.parse(w.eval(`JSON.stringify({v:_tabViewSpec(${JSON.stringify(id)}), a:_tabActionSpec(${JSON.stringify(id)})})`)); }catch(e){ return {v:null, a:[]}; }
}
const CK = '<svg viewBox="0 0 12 12"><path d="M2.6 6.3 4.9 8.6 9.4 3.6"/></svg>';
const CARET = '<svg viewBox="0 0 12 12"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
function draw(force){
  const w = panelW(); if(!w){ tabs.innerHTML = ''; last = ''; return; }
  const st = read(w); if(!st) return;
  const key = JSON.stringify(st) + '|' + menuFor;
  if(key === last && !force) return; last = key;
  const modes = st.modes.slice().sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
  tabs.innerHTML = modes.map(([id, label, pair]) => {
    const on = id === st.m || id === st.s, lastOne = on && !st.s;
    /* A tab's tools open from the sliders icon on its pane, not from here. */
    const sp = null, tools = false;
    const menu = tools && menuFor === id ? menuHtml(id, sp) : '';
    return `<span class="ktab${on ? ' on' : ''}">
      <button class="ktab-l" type="button" onclick="kTab('${id}')">${E(label)}</button>
      ${pair ? `<button class="ktab-box${on ? ' on' : ''}${lastOne ? ' is-lock' : ''}" type="button" role="checkbox" aria-checked="${on}"
        aria-label="${lastOne ? 'Showing' : on ? 'Close this pane' : 'View beside the current tab'}" ${lastOne ? '' : `onclick="kSplit('${id}')"`}>${on ? CK : ''}</button>` : ''}
      ${tools ? `<button class="ktab-c${menuFor === id ? ' open' : ''}" type="button" aria-label="${E(label)} options" onclick="event.stopPropagation();kMenu('${id}')">${CARET}</button>` : ''}
      ${menu}</span>`;
  }).join('');
}
function menuHtml(id, sp){
  const grp = (sp.v && sp.v.groups || []).map(g => `<div class="ktab-mh">${E(g.k)}</div>` +
    g.opts.map(o => `<button class="ktab-mo${o.on ? ' on' : ''}" type="button" onclick="kGo(${JSON.stringify(o.go).replace(/"/g, '&quot;')})">${E(o.label)}</button>`).join('')).join('');
  const acts = (sp.a || []).map(a => `<button class="ktab-mo" type="button" onclick="kGo(${JSON.stringify(a.go || a.action || '').replace(/"/g, '&quot;')})">${E(a.label)}</button>`).join('');
  return `<div class="ktab-menu" onclick="event.stopPropagation()">${grp}${acts}</div>`;
}
window.kTab = id => { const w = panelW(); if(!w) return; menuFor = null; w.pickWorkMode(id); setTimeout(() => draw(true), 30); };
window.kSplit = id => { const w = panelW(); if(!w) return; w.splitToggle(id); setTimeout(() => draw(true), 30); };
window.kMenu = id => { menuFor = menuFor === id ? null : id; draw(true); };
window.kGo = code => { const w = panelW(); menuFor = null; if(w && code){ try{ w.eval(code); }catch(e){} } setTimeout(() => draw(true), 30); };
document.addEventListener('click', () => { if(menuFor){ menuFor = null; draw(true); } });
setInterval(() => draw(false), 300);
let lastShop = null;
setInterval(() => { const k = window.KF ? (window.KF.step + ':' + !!window.KF.shopped) : ''; if(k !== lastShop){ lastShop = k; try{ syncAppApproveBtn(); }catch(e){} } }, 400);

/* The yellow button: the step's action when there is one, Review order otherwise. */
const CART = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 2h2l1.6 8.2h7.4l1.5-5.7H4.3"/><circle cx="6.2" cy="13" r="1"/><circle cx="11.8" cy="13" r="1"/></svg>';
const _sync = syncAppApproveBtn;
syncAppApproveBtn = function(){
  _sync.apply(this, arguments);
  const btn = $('appApproveBtn'); if(!btn) return;
  const n = (window.KF && window.KF.step) || 0;
  const K = window.KN || {};
  const stepAction = n === K.approve || n === K.checkout || n === K.send || n === K.closeout;
  /* Review order exists once there's shopping on the job. */
  const shopped = !!(window.KF && (window.KF.shopped || (window.KN && n >= window.KN.shop)));
  if(!stepAction && !shopped){ btn.hidden = true; btn.classList.remove('is-order'); return; }
  if(!stepAction){
    btn.hidden = false; btn.disabled = false; btn.classList.add('is-order');
    btn.innerHTML = CART + '<span>Review order</span>'; btn.onclick = () => {};
    const tip = $('appApproveTip'); if(tip) tip.hidden = true;
  } else btn.classList.remove('is-order');
};
syncAppApproveBtn();
})();


/* ═══ Shop (doc §4, §6.2) ══════════════════════════════════════════════
   Pick the default product for each item. Picks become the defaults for
   every future scope on this cost book. Three panels: the list (Groups,
   Departments, Contractors), the product card, and Measurements or the
   mood board. Multifamily books shop one reference unit per unit type;
   single-family books have no floor plan. */
const SHOPS = {};
const UNIT_TYPES = { A2:{label:'A2 · 2BR/2BA', units:48}, B1:{label:'B1 · 1BR/1BA', units:24} };
/* Reference unit plans, in plan units (1 = 1 ft). */
const UNIT_PLANS = {
  A2:{w:40, h:34, rooms:[
    {n:'Living',x:0,y:0,w:18,h:14,door:'b'},{n:'Kitchen',x:18,y:0,w:11,h:10},{n:'Dining',x:29,y:0,w:11,h:10},
    {n:'Hallway',x:18,y:10,w:22,h:5},{n:'Bedroom 1',x:0,y:14,w:16,h:13},{n:'Bath 1',x:16,y:15,w:9,h:6},{n:'Bath 2',x:16,y:21,w:9,h:6},
    {n:'Bedroom 2',x:25,y:15,w:15,h:12},{n:'Patio',x:0,y:27,w:16,h:7},{n:'Laundry',x:16,y:27,w:9,h:7}]},
  B1:{w:30, h:30, rooms:[
    {n:'Living',x:0,y:0,w:16,h:14},{n:'Kitchen',x:16,y:0,w:14,h:10},{n:'Hallway',x:16,y:10,w:14,h:4},
    {n:'Bedroom 1',x:0,y:14,w:16,h:12},{n:'Bath 1',x:16,y:14,w:8,h:8},{n:'Laundry',x:24,y:14,w:6,h:8},{n:'Patio',x:0,y:26,w:16,h:4}]} };
/* Template rooms → rooms in a unit. */
const UNIT_ROOMS = {Kitchen:['Kitchen'], 'Primary bath':['Bath 1'], Bath:['Bath 2'], 'Primary bed':['Bedroom 1'], Bedroom:['Bedroom 2'], Living:['Living'], Dining:['Dining'], Hallway:['Hallway'], Entryway:['Hallway'], Laundry:['Laundry'], Exterior:['Patio'], 'Entire home':['Hallway']};
const EXTRA_ROOMS = {};
const BRANDS = {'Appliances':['GE','Frigidaire','Whirlpool','Samsung'],'Flooring & Tile':['LifeProof','Mohawk','Daltile','Shaw'],'Kitchen':['Hampton Bay','Moen','KraftMaid','Delta'],
  'Bath':['Glacier Bay','Delta','Kohler','Moen'],'Lighting & Fans':['Hunter','Hampton Bay','Harbor Breeze','Minka'],'Paint & Walls':['Behr','Sherwin-Williams','Valspar','PPG'],
  'Doors & Windows':['Masonite','Pella','Jeld-Wen','Andersen'],'Systems':['Carrier','Rheem','A.O. Smith','Goodman'],'Exterior':['Ply Gem','Trex','Hampton Bay','Pella'],'Cleaning':['Zep','Clorox Pro','Simple Green','Rubbermaid']};
const STORES = ['The Home Depot','Lowe’s','Ferguson','Floor & Decor'];
const MOOD = [
  {t:'Matte black fan, wood blades', nouns:['Ceiling fan'], sw:'linear-gradient(135deg,#2b2a28 0 45%,#a4774f 45% 70%,#e9e1d3 70%)'},
  {t:'Warm white light', nouns:['Ceiling light','Pendant','Vanity light'], sw:'radial-gradient(circle at 35% 35%,#fff7dd 0 30%,#efe0b8 55%,#d9c9a3)'},
  {t:'Greige LVP', nouns:['Flooring','Base cove'], sw:'repeating-linear-gradient(90deg,#b9ad9b 0 38px,#a89c89 38px 40px)'},
  {t:'White shaker vanity', nouns:['Vanity','Cabinets','Cabinet doors'], sw:'linear-gradient(#f4f1ea,#e5e0d5)'},
  {t:'Brushed nickel', nouns:['Cabinet hardware','Kitchen faucet','Bath faucet','Bath accessories'], sw:'linear-gradient(135deg,#d8d8d5,#9e9e9a 50%,#cfcfcb)'},
  {t:'Soft white walls', nouns:['Interior paint','Trim paint','Drywall'], sw:'linear-gradient(#f7f5ef,#ece8de)'},
  {t:'Quartz, light veining', nouns:['Countertop','Backsplash'], sw:'linear-gradient(160deg,#f1efea 0 40%,#d9d6cf 42%,#f1efea 44% 70%,#dedbd4 72%,#f3f1ec)'},
  {t:'Stainless appliances', nouns:['Refrigerator','Range','Dishwasher','Microwave','Range hood','Washer','Dryer'], sw:'linear-gradient(90deg,#c9c9c6,#eeeeec 40%,#bdbdb9)'},
];
const isMF = b => !!b.multi;
const shopNouns = () => NOUNS.filter(n=>n.ptype && n.verbs.some(v=>v==='Replace'||v==='Install new'));
const nounTask = n => TASKS.find(t=>t.n.i===n.i && t.verb==='Replace') || TASKS.find(t=>t.n.i===n.i && t.verb==='Install new');
function roomsFor(b,n,S){
  if(!isMF(b)) return n.rooms.slice();
  const plan=UNIT_PLANS[S.unit], have=new Set(plan.rooms.map(r=>r.n)), out=[];
  n.rooms.forEach(r=>(UNIT_ROOMS[r]||[]).forEach(x=>{ if(have.has(x) && !out.includes(x)) out.push(x); }));
  (EXTRA_ROOMS[n.noun]||[]).forEach(x=>{ if(have.has(x) && !out.includes(x)) out.push(x); });
  const order=plan.rooms.map(r=>r.n); return out.sort((a,c)=>order.indexOf(a)-order.indexOf(c));
}
function options(b,n){
  const br=BRANDS[n.dept]||['Builder','Standard','Select','Premium'], base=n.mat||100, f=[1,.78,.9,1.12];
  const sizeTag = n.noun==='Ceiling fan' ? [' 52 in.',' 44 in.',' 52 in.',' 52 in. Flush'] : ['','','',''];
  return br.map((brand,i)=>({ i, name:`${brand}${sizeTag[i]} ${i===0?n.ptype:i===3?n.ptype+' · Premium':n.ptype}`.replace(/\s+/g,' '), short:`${brand}${sizeTag[i]}`, price:Math.round(base*f[i]), store:STORES[(n.i+i)%STORES.length], kai:i===1, stock:i!==3 }));
}
/* A slot that won't take the chosen product, and why (from Measurements). */
function fitNote(n,room,opt){
  if(n.noun==='Ceiling fan' && room==='Hallway' && opt!==3) return 'Hallway: a 52 in. fan is too wide for the 7 ft 2 in. ceiling clearance. Pick a flush mount.';
  return null;
}
function shopState(b){
  if(SHOPS[b.id]) return SHOPS[b.id];
  const d=bookData(b), S={focus:null, view:'groups', right:'measure', unit:'A2', pick:{}, set:{}, showAll:false, otherOpen:false};
  shopNouns().forEach(n=>{ const t=nounTask(n), a=t&&d.tasks[t.key];
    const unsetSeed = isMF(b) && n.noun==='Ceiling fan';
    if(a && a.answered && a.product && !unsetSeed){ S.pick[n.i]=0; S.set[n.i]=new Set(roomsFor(b,n,S).filter(r=>!fitNote(n,r,0))); } });
  /* Nothing picked yet? Kai's pick is preselected; it still has to be applied to the groups. */
  shopNouns().forEach(n=>{ if(S.pick[n.i]==null) S.pick[n.i]=options(b,n).findIndex(o=>o.kai); });
  const first = shopNouns().find(n=>n.noun==='Ceiling fan') || shopNouns()[0];
  const open=shopNouns().filter(n=>!(S.set[n.i]&&S.set[n.i].size)).sort((x,y)=>y.rooms.length-x.rooms.length);
  S.focus = isMF(b) ? first.i : (open[0]||first).i;
  return (SHOPS[b.id]=S);
}
const nounById = i => NOUNS.find(n=>n.i===i);
function slotState(b,S,n,room){
  const p=S.pick[n.i];
  if(p!=null && fitNote(n,room,p)) return 'x';
  return S.set[n.i] && S.set[n.i].has(room) ? 'set' : 'need';
}
const SLOT = {
  /* Status marks, not checkboxes: a check when it's done, a dot while it needs a product, an ✕ when it won't fit. */
  need:'<svg class="slot is-need" viewBox="0 0 14 14" aria-label="Needs a product"><circle cx="7" cy="7" r="2.6"/></svg>',
  set:'<svg class="slot is-set" viewBox="0 0 14 14" aria-label="Product set"><path d="M2.2 7.4 5.6 10.6 11.8 3.6"/></svg>',
  x:'<svg class="slot is-x" viewBox="0 0 14 14" aria-label="Won’t fit"><path d="M3.5 3.5l7 7M10.5 3.5l-7 7"/></svg>' };
function shopCounts(b,S){ const ns=shopNouns().filter(n=>roomsFor(b,n,S).length); return {picks:ns.length, set:ns.filter(n=>{ const rs=roomsFor(b,n,S); return S.pick[n.i]!=null && rs.every(r=>slotState(b,S,n,r)!=='need'); }).length}; }

function renderShop(b,V){
  const S=shopState(b), n=nounById(S.focus), rooms=roomsFor(b,n,S), c=shopCounts(b,S), d=bookData(b);
  const mf=isMF(b), allRooms = mf ? UNIT_PLANS[S.unit].rooms.map(r=>r.n) : ROOMS;
  /* ── left: the list ── */
  /* One row per task, styled like the index's task rows: product picture, name, what's picked, status. */
  const rowStat=st=>SLOT[st];   /* checkbox: set, needs a product, or won't fit */
  const shRow=(nn,label,st,sub)=>{ const p=S.pick[nn.i], has=st==='set'&&p!=null, o=has?options(b,nn)[p]:null;
    return `<button type="button" class="sh-row${nn.i===S.focus?' is-focus':''}" onclick="shopFocus('${b.id}',${nn.i})">
      <span class="sh-th${has?'':' is-empty'}" style="${has?shopImg(nn,p):''}"></span>
      <span class="sh-row-m"><b>${label}</b><i>${sub||(has?esc(o.short)+' · '+esc(nn.ptype):esc(nn.ptype)+' · 1 '+nn.unit)}</i></span>${rowStat(st)}</button>`; };
  const row=(room,nn)=>{ const t=nounTask(nn); return shRow(nn, `${esc(t.verb)} ${esc(nn.noun.toLowerCase())}`, slotState(b,S,nn,room)); };
  let list;
  if(S.view==='groups'){
    if(!S.showAll){
      const other=allRooms.filter(r=>!rooms.includes(r));
      list = `<div class="sh-focus"><span>Focused · ${esc(n.noun)} · ${rooms.length} ${rooms.length===1?'task':'tasks'}</span><button class="link" type="button" onclick="shopSet('${b.id}','showAll',true)">Show all</button></div>`
        + rooms.map(r=>`<div class="sh-grp"><div class="sh-grp-h">${esc(r)}<i>1</i></div>${row(r,n)}</div>`).join('')
        + (other.length?`<button type="button" class="sh-other" onclick="shopSet('${b.id}','showAll',true)">Other groups (${other.length})<span>▾</span></button>`:'');
    } else {
      /* Recommend what to shop next; any row below also opens its item. */
      const left=x=>roomsFor(b,x,S).filter(r=>slotState(b,S,x,r)==='need').length;
      const nx=shopNouns().filter(x=>x.i!==n.i && left(x)).sort((x,y)=>left(y)-left(x))[0];
      list = `<div class="sh-focus is-next">${nx?`<span>Next up</span><button class="link" type="button" onclick="shopFocus('${b.id}',${nx.i})">${esc(nx.noun)} · ${left(nx)} ${left(nx)===1?'needs':'need'} a product</button>`:`<span>Everything has a product</span>`}</div>`
        + allRooms.map(r=>{ const ns=shopNouns().filter(x=>roomsFor(b,x,S).includes(r)); return ns.length?`<div class="sh-grp"><div class="sh-grp-h">${esc(r)}<i>${ns.length}</i></div>${ns.map(x=>row(r,x)).join('')}</div>`:''; }).join('');
    }
  } else {
    const keyOf = S.view==='depts' ? x=>x.dept : x=>{ const tr=d.trades[x.trade], who=tr.perf==='Org'?'Your crew':(tr.cos[0]||'No contractor'); return who; };
    const keys=[...new Set(shopNouns().filter(x=>roomsFor(b,x,S).length).map(keyOf))];
    list = keys.map(k=>{ const ns=shopNouns().filter(x=>roomsFor(b,x,S).length && keyOf(x)===k);
      const sub = S.view==='contractors' ? `<em>${esc(ns.map(x=>x.trade).filter((v,i,a)=>a.indexOf(v)===i).join(', '))}</em>` : '';
      return `<div class="sh-grp"><div class="sh-grp-h">${esc(k)}${sub}<i>${ns.length}</i></div>${ns.map(x=>{ const rs=roomsFor(b,x,S), sts=rs.map(r=>slotState(b,S,x,r)), done=sts.filter(s=>s!=='need').length;
        const st = done===rs.length ? (sts.includes('x')?'x':'set') : 'need';
        const p=S.pick[x.i], o=done&&p!=null?options(b,x)[p]:null;
        return shRow(x, esc(x.noun), st, `${o?esc(o.short)+' · ':''}${done} of ${rs.length} set`); }).join('')}</div>`; }).join('');
  }
  const left = `<aside class="sh-l">
    <div class="pb-seg sh-seg"><button class="${S.view==='groups'?'active':''}" onclick="shopSet('${b.id}','view','groups')">Groups</button><button class="${S.view==='depts'?'active':''}" onclick="shopSet('${b.id}','view','depts')">Departments</button><button class="${S.view==='contractors'?'active':''}" onclick="shopSet('${b.id}','view','contractors')">Contractors</button></div>
    <div class="sh-sum"><b>${mf?`Unit type ${S.unit} · ${UNIT_TYPES[S.unit].units} units`:'Whole home'}</b><span>${c.picks} picks · ${c.set} set</span></div>
    <div class="sh-list">${list}</div></aside>`;
  /* ── center: the product card ── */
  const t=nounTask(n), e=eff(b,t), opts=options(b,n), p=S.pick[n.i], allow=isAllow(e.setup)?e.allowance:null;
  const tr=d.trades[n.trade], perfBy = e.perf==='Org' ? 'Org' : (tr.cos[0]||'Contractor');
  const fits = rooms.filter(r=>p!=null && !fitNote(n,r,p)), notes=[...new Set(rooms.map(r=>p!=null?fitNote(n,r,p):null).filter(Boolean))];
  const unsetFit = fits.filter(r=>!(S.set[n.i]&&S.set[n.i].has(r)));
  const card = `<section class="sh-card">
    <div class="sh-card-h"><div><span class="sh-eb">${esc(n.dept)} · ${esc(n.noun)}</span>
      <h3>${esc(t.verb)} · ${esc(n.noun)} <i>${rooms.length} ${rooms.length===1?'task':'tasks'}${mf?' · unit type '+S.unit:''}</i></h3>
      <span class="sh-roles">Selected by <b>${esc(e.sel)}</b> · Purchased by <b>${esc(e.pur)}</b> · Performed by <b>${esc(perfBy)}</b></span></div>
      <div class="sh-rate">${setupTag(e)}<span>${isAllow(e.setup)?'Allowance':'Rate'} <b>${isAllow(e.setup)?fmt(allow):fmt(e.rate)}</b> /${n.unit}</span></div></div>
    <div class="sh-note">Picks made here become the <b>default</b> for every future scope that uses ${esc(b.market)} · ${esc(b.label||b.job)}. ${isAllow(e.setup)?'Showing products that fit the allowance.':e.setup==='Bid'?'Contractors bid on the product you pick.':'Your rate covers the product you pick.'}</div>
    <div class="sh-opts">${[...opts].sort((x,y)=>(y.kai?1:0)-(x.kai?1:0)).map(o=>{ const on=p===o.i, delta=allow!=null?o.price-allow:null;
      return `<div class="sh-opt${on?' is-on':''}">
        <div class="sh-img" style="${shopImg(n,o.i)}"></div>
        <div class="sh-opt-b">${o.kai?'<span class="sh-kai">Kai pick</span>':''}<b>${esc(o.short)}</b><span class="sh-pn">${esc(n.ptype)}</span>
          <span class="sh-pr">${fmt(o.price)} · ${delta!=null?`<i class="${delta>0?'is-over':''}">${fmt(Math.abs(round2(delta)))} ${delta>0?'over':'under'}</i>`:esc(o.store)}</span>
          <span class="sh-st">${o.stock?'In stock':'Ships in 1–2 weeks'}</span></div>
        ${on?`<span class="sh-def">${CHECK_SM} Default</span>`:`<button class="sh-setdef" type="button" onclick="shopPick('${b.id}',${n.i},${o.i})">Set as default</button>`}</div>`; }).join('')}</div>
    ${p!=null?`<div class="sh-fit"><div class="sh-fit-l"><b>Same product, ${fits.length} of ${rooms.length} ${rooms.length===1?'task fits':'tasks fit'}</b>
        <span class="sh-fit-gs">${rooms.map(r=>{ const st=slotState(b,S,n,r); return `<span class="sh-fit-g is-${st}" data-tip="${st==='set'?'Already set':st==='x'?'Won’t fit':'Will be set when you apply'}">${SLOT[st]}${esc(r)}</span>`; }).join('')}</span>
        ${notes.length?`<span class="sh-fit-x">${SLOT.x}${esc(notes[0])}</span>`:''}</div>
      ${unsetFit.length?`<button class="btn-s is-ink" type="button" onclick="shopApply('${b.id}',${n.i})">Apply to ${unsetFit.length}</button>`:`<span class="sh-done">${CHECK_SM} Set in ${fits.length} ${fits.length===1?'group':'groups'}</span>`}</div>`
      :`<div class="sh-fit is-empty">Set a default to fill ${rooms.length} ${rooms.length===1?'task':'tasks'}.</div>`}
  </section>`;
  const sib = shopNouns().filter(x=>x.dept===n.dept && x.i!==n.i && roomsFor(b,x,S).length);
  const sibs = sib.map(x=>{ const rs=roomsFor(b,x,S), set=rs.filter(r=>slotState(b,S,x,r)==='set').length, tx=nounTask(x), ex=eff(b,tx), px=S.pick[x.i], ox=set&&px!=null?options(b,x)[px]:null;
    return `<button type="button" class="sh-mini${ox?' is-picked':''}" onclick="shopFocus('${b.id}',${x.i})">
      <span class="sh-th${ox?'':' is-empty'}" style="${ox?shopImg(x,px):''}"></span>
      <span class="sh-mini-m"><span class="sh-eb">${esc(x.dept)} · ${esc(x.noun)}</span><b>${esc(tx.verb)} · ${esc(x.noun)}</b> <i>${rs.length} ${rs.length===1?'task':'tasks'}</i></span>
      <span class="sh-mini-r">${ox?`<span class="sh-picked">${CHECK_SM}${esc(ox.short)} · ${set} of ${rs.length} set</span>`:`<span class="sh-cnt">No product yet</span>`}<span>${fmt(ex.rate)} /${x.unit}</span></span></button>`; }).join('');
  const center = `<main class="sh-c">${card}${sibs?`<div class="sh-sibs">${sibs}</div>`:''}</main>`;
  /* ── right: Measurements or mood board ── */
  const right = `<aside class="sh-r">
    <div class="sh-r-h"><div class="pb-seg sh-seg"><button class="${S.right==='measure'?'active':''}" onclick="shopSet('${b.id}','right','measure')">Measurements</button><button class="${S.right==='mood'?'active':''}" onclick="shopSet('${b.id}','right','mood')">Mood board</button></div>
      ${mf?`<button class="btn-s" type="button" onclick="toast('Edit unit opens the reference unit’s scan')">Edit unit</button>`:''}</div>
    ${S.right==='measure' ? planHtml(b,S,n) : moodHtml(b,S,n)}</aside>`;
  V.innerHTML = `<div class="sh">
    ${mf?`<div class="sh-top"><label class="sh-unit">Unit type <select class="mini-sel" onchange="shopSet('${b.id}','unit',this.value)">${Object.entries(UNIT_TYPES).map(([k,u])=>`<option value="${k}"${k===S.unit?' selected':''}>${u.label} · ${u.units} units</option>`).join('')}</select></label>
      <span class="sh-top-n">Shop one reference unit per unit type. Kai multiplies it across the building.</span></div>`:''}
    <div class="sh-cols">${left}${center}${right}</div></div>`;
}
const CHECK_SM='<svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5 5 9l4.5-6"/></svg>';
/* A simple product picture: the item's mood colours, a little different per option. */
function shopImg(n,i){ const m=MOOD.find(x=>x.nouns.includes(n.noun)); const bg=m?m.sw:'linear-gradient(135deg,#ece6da,#d9d1c2)';
  return `background:${bg};filter:saturate(${[1,.8,1.1,.6][i]}) brightness(${[1,1.04,.97,1.06][i]})`; }
/* Single-family books have no property, so Shop places items on Kai's standard
   whole-home plan. Each plan room belongs to a template group (g). */
const SF_PLAN = {w:48, h:34, label:'Kai standard plan · 3 bed, 2 bath', rooms:[
  {n:'Garage',g:'Garage',x:0,y:0,w:12,h:11},{n:'Laundry',g:'Laundry',x:12,y:0,w:8,h:5},{n:'Entryway',g:'Entryway',x:12,y:5,w:8,h:6},
  {n:'Kitchen',g:'Kitchen',x:20,y:0,w:14,h:11},{n:'Dining',g:'Dining',x:34,y:0,w:14,h:11},
  {n:'Living',g:'Living',x:0,y:11,w:20,h:23},{n:'Hallway',g:'Hallway',x:20,y:11,w:28,h:4},
  {n:'Bath',g:'Bath',x:20,y:15,w:9,h:8},{n:'Bedroom',g:'Bedroom',x:29,y:15,w:19,h:9},
  {n:'Primary bath',g:'Primary bath',x:20,y:23,w:9,h:11},{n:'Primary bed',g:'Primary bed',x:29,y:24,w:19,h:10}],
  outside:[{n:'Exterior',g:'Exterior',x:0,y:34,w:48,h:5}]};
function planFor(b,S){
  if(isMF(b)){ const P=UNIT_PLANS[S.unit]; return {w:P.w,h:P.h,label:`Reference unit ${UNIT_TYPES[S.unit].label} · ${UNIT_TYPES[S.unit].units} units`,
    rooms:P.rooms.filter(r=>r.n!=='Patio').map(r=>({...r,g:r.n})), outside:P.rooms.filter(r=>r.n==='Patio').map(r=>({...r,g:r.n}))}; }
  return SF_PLAN;
}
/* Whole-home plan in the index's floor plan style: ink walls on the grid,
   blue windows with ink jambs, a door swing, corner ticks and boxed
   dimension tags. Every room the item shows up in is drawn on; the rest recede. */
function planHtml(b,S,n){
  const P=planFor(b,S), k=10, pad=40, rooms=roomsFor(b,n,S), whole=rooms.includes('Entire home')||(isMF(b)&&false), on=r=>rooms.includes(r.g)||(whole&&!(P.outside||[]).includes(r));
  const W=P.w*k, H=P.h*k, outH=(P.outside||[]).reduce((m,r)=>Math.max(m,(r.y+r.h)*k),H);
  const L=pad, T=pad, R=pad+W, B=pad+H, ink='var(--ink)', paper='#FFFDF8';
  const mk=(r,x,y,w,h)=>{ if(!on(r)) return ''; const g=rooms.includes(r.g)?r.g:(r.n==='Hallway'?'Entire home':null); if(!g) return ''; const st=slotState(b,S,n,g), mx=x+w-22, my=y+h-22;
    return `<g class="pl-mk" transform="translate(${mx},${my})">${st==='set'?`<path d="M2 7.6 5.6 11 12.6 3.4" stroke="var(--success)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      :st==='x'?`<path d="M3 3l8 8M11 3l-8 8" stroke="var(--error)" stroke-width="2" stroke-linecap="round"/>`
      :`<circle cx="7" cy="7" r="3" fill="#C9C0AE"/>`}</g>`; };
  const room=(r,isOut)=>{ const x=L+r.x*k, y=T+r.y*k, w=r.w*k, h=r.h*k, o=on(r);
    return `<g class="pl-room${o?' is-on':''}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${o?'#FFFFFF':'url(#pl-void)'}" stroke="${ink}" stroke-width="${isOut?1:1.4}"${isOut?' stroke-dasharray="5 4"':''}/>
      <text x="${x+8}" y="${y+16}" class="pl-lbl${o?'':' is-dim'}">${esc(r.n)}</text>${mk(r,x,y,w,h)}</g>`; };
  const ct=(x,y,sx,sy)=>`<path d="M${x},${y+sy*14} L${x},${y} L${x+sx*14},${y}" fill="none" stroke="${ink}" stroke-width="2"/>`;
  const win=(x1,y1,x2,y2,v)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#A9D3E8" stroke-width="6"/>${v?`<rect x="${x1-5}" y="${y1-4}" width="10" height="8" fill="${ink}"/><rect x="${x2-5}" y="${y2-4}" width="10" height="8" fill="${ink}"/>`:`<rect x="${x1-4}" y="${y1-5}" width="8" height="10" fill="${ink}"/><rect x="${x2-4}" y="${y2-5}" width="8" height="10" fill="${ink}"/>`}`;
  const dx=L+13*k, door=`<rect x="${dx}" y="${B-4}" width="${3.4*k}" height="8" fill="${paper}"/><line x1="${dx}" y1="${B}" x2="${dx}" y2="${B-3.4*k}" stroke="${ink}" stroke-width="2"/><path d="M${dx},${B-3.4*k} A${3.4*k},${3.4*k} 0 0,1 ${dx+3.4*k},${B}" fill="none" stroke="${ink}" stroke-width="1.4"/>`;
  const tag=(x,y,t)=>`<g transform="translate(${x},${y})"><rect x="-22" y="-10" width="44" height="20" fill="${paper}" stroke="var(--stroke)"/><text x="0" y="4" text-anchor="middle" class="pl-tag">${t}</text></g>`;
  const ty=T-22, lx=L-22;
  const dims=`<line x1="${L}" y1="${ty}" x2="${R}" y2="${ty}" stroke="${ink}"/><line x1="${L}" y1="${ty-6}" x2="${L}" y2="${ty+6}" stroke="${ink}"/><line x1="${R}" y1="${ty-6}" x2="${R}" y2="${ty+6}" stroke="${ink}"/>${tag((L+R)/2,ty,P.w+' ft')}
    <line x1="${lx}" y1="${T}" x2="${lx}" y2="${B}" stroke="${ink}"/><line x1="${lx-6}" y1="${T}" x2="${lx+6}" y2="${T}" stroke="${ink}"/><line x1="${lx-6}" y1="${B}" x2="${lx+6}" y2="${B}" stroke="${ink}"/>${tag(lx,(T+B)/2,P.h+' ft')}`;
  const onRooms=[...P.rooms,...(P.outside||[])].filter(on);
  return `<div class="pl"><div class="pl-meta">${esc(P.label)}${isMF(b)?'':` <span class="pl-note" data-tip="Single-family cost books aren’t tied to a property, so Shop shows where items go on Kai’s standard plan. Each scope uses its own property’s plan.">· standard plan</span>`}</div>
    <svg class="pl-svg" viewBox="0 0 ${W+pad*2} ${outH+pad+14}" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="pl-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#fff"/><line x1="0" y1="0" x2="0" y2="4" stroke="${ink}" stroke-width="1.3"/></pattern>
        <pattern id="pl-void" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#F4F0E6"/><path d="M12 0V12M0 12H12" stroke="rgba(26,26,26,.06)" stroke-width="1"/></pattern></defs>
      ${(P.outside||[]).map(r=>room(r,true)).join('')}
      ${P.rooms.map(r=>room(r,false)).join('')}
      <rect x="${L}" y="${T}" width="${W}" height="${H}" fill="none" stroke="${ink}" stroke-width="2.5"/>
      ${ct(L,T,1,1)}${ct(R,T,-1,1)}${ct(L,B,1,-1)}${ct(R,B,-1,-1)}
      ${win(L+22*k,T,L+31*k,T,false)}${win(L+36*k,T,L+45*k,T,false)}${win(R,T+18*k,R,T+30*k,true)}${win(L,T+16*k,L,T+28*k,true)}${door}
      ${dims}
    </svg>
    <div class="pl-where">${whole?`<b>${esc(n.noun)}</b> covers the entire home`:onRooms.length?`<b>${esc(n.noun)}</b> shows up in ${onRooms.map(r=>esc(r.n)).join(', ')}`:`No group in this plan has ${esc(n.noun.toLowerCase())}.`}</div>
    <div class="pl-key"><span>${SLOT.need}Needs a product</span><span>${SLOT.set}Set</span><span>${SLOT.x}Won’t fit</span></div></div>`;
}
function moodHtml(b,S,n){
  const rooms=roomsFor(b,n,S), p=S.pick[n.i], opt=p!=null?options(b,n)[p]:null;
  return `<div class="md"><div class="md-h"><b>Mood board · ${esc(b.market)} standard</b> <span>The org’s finish standard</span></div>
    <div class="md-grid">${MOOD.map(m=>{ const on=m.nouns.includes(n.noun), ns=shopNouns().filter(x=>m.nouns.includes(x.noun) && roomsFor(b,x,S).length), tasks=ns.reduce((k,x)=>k+roomsFor(b,x,S).length,0);
      return `<button type="button" class="md-t${on?' is-on':''}" onclick="${ns.length?`shopFocus('${b.id}',${ns[0].i})`:''}">
        <span class="md-img" style="background:${m.sw}"></span><b>${esc(m.t)}</b>
        ${on?`<span class="md-rooms">${rooms.map(r=>`<span class="md-room">${esc(r)}${SLOT[slotState(b,S,n,r)]}</span>`).join('')}</span>${opt?`<span class="md-match">${esc(opt.short)} matches</span>`:''}`
            :`<span class="md-sub">${ns.length?esc(ns.map(x=>x.noun).slice(0,2).join(', '))+' · '+tasks+' tasks':'Not in this book'}</span>`}</button>`; }).join('')}</div></div>`;
}
function shopFocus(id,i){ const b=BOOKS.find(x=>x.id===id); shopState(b).focus=i; renderBook(); }
function shopFocusRoom(id,room){ toast(room); }
function shopSet(id,k,v){ const b=BOOKS.find(x=>x.id===id); shopState(b)[k]=v; renderBook(); }
function shopSync(b,n){ const S=shopState(b), d=bookData(b), on=S.set[n.i]&&S.set[n.i].size;
  TASKS.filter(t=>t.n.i===n.i && (t.verb==='Replace'||t.verb==='Install new')).forEach(t=>{ d.tasks[t.key].product=!!on; });
  markEdited(b); syncChk(b); }
function shopPick(id,i,o){ const b=BOOKS.find(x=>x.id===id), S=shopState(b), n=nounById(i), opt=options(b,n)[o];
  S.pick[i]=o; if(S.set[i]) S.set[i]=new Set([...S.set[i]].filter(r=>!fitNote(n,r,o)));
  shopSync(b,n); logChange(b,`Set ${opt.short} as the default ${n.noun.toLowerCase()}`, `${roomsFor(b,n,S).length} tasks`, []);
  renderBook(); toast(`${opt.short} is the default ${n.noun.toLowerCase()}. Apply it to the groups it fits.`); }
function shopApply(id,i){ const b=BOOKS.find(x=>x.id===id), S=shopState(b), n=nounById(i), p=S.pick[i];
  const fits=roomsFor(b,n,S).filter(r=>!fitNote(n,r,p)); S.set[i]=new Set(fits);
  shopSync(b,n); renderBook(); toast(`${options(b,n)[p].short} set in ${fits.length} ${fits.length===1?'group':'groups'}`); }

function renderBook(){
  const b=BOOKS.find(x=>x.id===L.book), V=$('vBook');
  if(L.bookTab==='review') return renderReview(b,V);
  if(L.bookTab==='decide' && b.dec) return renderDecide(b,V);
  if(isMatching(b) && L.bookTab!=='overview'){ V.innerHTML=`<div class="ov"><div class="ph"><b>Still matching</b><span>${esc(b.market)} · ${esc(b.label||b.job)} is matching its sources to Kai’s tasks. ${b.match.review+b.match.none} lines need review before its trades and pricing can be set.</span><button class="btn-s is-ink" type="button" onclick="toast('Continue building — 5.1 comes next')">Continue building</button></div></div>`; return; }
  if(L.bookTab==='overview') return renderBookOverview(b,V);
  if(L.bookTab==='trades') return renderTrades(b,V);
  if(L.bookTab==='pricing') return renderPricing(b,V);
  if(L.bookTab==='shop') return renderShop(b,V);
}

/* ═══════════════════════════════════════════════════════════════════════
   LIBRARY — the Foundational Template (Kai's) and cost books (yours)
   ═══════════════════════════════════════════════════════════════════════ */

/* ── The Foundational Template ─────────────────────────────────────────
   Every task is a verb and a noun. Kai owns this list; orgs only answer it. */
const VERBS = ['Install new','Replace','Remove','Repair','Document'];
const DEPTS = ['Appliances','Flooring & Tile','Kitchen','Bath','Lighting & Fans','Paint & Walls','Doors & Windows','Systems','Exterior','Cleaning'];
const ROOMS = ['Bath','Bedroom','Dining','Entire home','Entryway','Exterior','Garage','Hallway','Kitchen','Laundry','Living','Primary bath','Primary bed'];   // alphabetical
const TRADES2 = ['Demo & Clean-out','Plumbing','Electrical','HVAC','Paint','Flooring','Cabinetry','Countertops','Appliances','Roofing','Drywall','Carpentry','Landscaping','Cleaning'];
const A4=['Install new','Replace','Remove','Repair'], A3=['Install new','Replace','Repair'], A2=['Install new','Replace'], RR=['Replace','Repair'];
//  noun,                dept,              trade,             unit, product type,       rooms,                                          labor, material, verbs
const NOUN_RAW = [
 ['Refrigerator','Appliances','Appliances','EA','Refrigerator',['Kitchen'],85,1150,A4],
 ['Range','Appliances','Appliances','EA','Range',['Kitchen'],95,780,A4],
 ['Dishwasher','Appliances','Appliances','EA','Dishwasher',['Kitchen'],120,520,A4],
 ['Microwave','Appliances','Appliances','EA','OTR microwave',['Kitchen'],90,310,A4],
 ['Range hood','Appliances','Appliances','EA','Range hood',['Kitchen'],110,190,A4],
 ['Washer','Appliances','Appliances','EA','Washer',['Laundry'],75,640,A4],
 ['Dryer','Appliances','Appliances','EA','Dryer',['Laundry'],75,590,A4],
 ['Flooring','Flooring & Tile','Flooring','SF','LVP',['Kitchen','Primary bath','Bath','Bedroom','Living','Laundry'],2.10,2.85,A4],
 ['Carpet','Flooring & Tile','Flooring','SY','Carpet',['Bedroom','Living'],6.5,18,A4],
 ['Tile floor','Flooring & Tile','Flooring','SF','Ceramic tile',['Primary bath','Bath','Kitchen'],5.5,3.2,A4],
 ['Base cove','Flooring & Tile','Flooring','LF','Base cove',['Kitchen','Bath','Laundry'],1.6,1.1,A3],
 ['Backsplash','Flooring & Tile','Flooring','SF','Subway tile',['Kitchen'],9,6,A4],
 ['Cabinets','Kitchen','Cabinetry','LF','Shaker cabinets',['Kitchen'],100,465,A4],
 ['Cabinet hardware','Kitchen','Cabinetry','EA','Pull',['Kitchen','Bath'],4,8,A2],
 ['Cabinet doors','Kitchen','Cabinetry','EA','Cabinet door',['Kitchen'],25,20,A3],
 ['Countertop','Kitchen','Countertops','SF','Quartz',['Kitchen','Bath'],18,62,A4],
 ['Kitchen sink','Kitchen','Plumbing','EA','Undermount sink',['Kitchen'],140,220,A4],
 ['Kitchen faucet','Kitchen','Plumbing','EA','Pull-down faucet',['Kitchen'],95,180,A4],
 ['Garbage disposal','Kitchen','Plumbing','EA','Disposal',['Kitchen'],85,140,A4],
 ['Vanity','Bath','Plumbing','EA','Vanity 36"',['Primary bath','Bath'],180,420,A4],
 ['Toilet','Bath','Plumbing','EA','Toilet',['Primary bath','Bath'],120,230,A4],
 ['Tub','Bath','Plumbing','EA','Alcove tub',['Primary bath','Bath'],450,520,A4],
 ['Shower surround','Bath','Plumbing','EA','Surround',['Primary bath','Bath'],380,460,A4],
 ['Bath faucet','Bath','Plumbing','EA','Faucet',['Primary bath','Bath'],85,120,A4],
 ['Mirror','Bath','Carpentry','EA','Mirror',['Primary bath','Bath'],35,90,A2],
 ['Bath accessories','Bath','Carpentry','EA','Towel bar set',['Primary bath','Bath'],30,45,A2],
 ['Ceiling light','Lighting & Fans','Electrical','EA','Flush mount',['Kitchen','Bedroom','Living','Laundry'],65,55,A4],
 ['Pendant','Lighting & Fans','Electrical','EA','Pendant',['Kitchen'],75,110,A4],
 ['Vanity light','Lighting & Fans','Electrical','EA','Vanity bar',['Primary bath','Bath'],65,85,A4],
 ['Ceiling fan','Lighting & Fans','Electrical','EA','Ceiling fan',['Bedroom','Living'],85,129,A4],
 ['Outlets & switches','Lighting & Fans','Electrical','EA','Device',['Whole house'],18,6,A3],
 ['Smoke detector','Lighting & Fans','Electrical','EA','Smoke/CO',['Whole house'],25,35,A2],
 ['Interior paint','Paint & Walls','Paint','SF','Eggshell',['Whole house'],0.85,0.6,['Install new','Repair']],
 ['Trim paint','Paint & Walls','Paint','LF','Semi-gloss',['Whole house'],1.2,0.3,['Install new','Repair']],
 ['Drywall','Paint & Walls','Drywall','SF','1/2" drywall',['Whole house'],2.4,0.9,A4],
 ['Ceiling texture','Paint & Walls','Drywall','SF','Knockdown',['Whole house'],1.1,0.25,['Install new','Remove','Repair']],
 ['Interior door','Doors & Windows','Carpentry','EA','Slab door',['Bedroom','Bath','Primary bath'],95,140,A4],
 ['Exterior door','Doors & Windows','Carpentry','EA','Steel entry door',['Exterior'],260,480,A4],
 ['Window','Doors & Windows','Carpentry','EA','Vinyl window',['Bedroom','Living','Kitchen'],210,340,A4],
 ['Blinds','Doors & Windows','Carpentry','EA','2" faux wood',['Bedroom','Living','Kitchen'],20,38,A4],
 ['Door hardware','Doors & Windows','Carpentry','EA','Passage set',['Whole house'],22,28,A2],
 ['HVAC system','Systems','HVAC','EA','Heat pump',['Whole house'],1800,4200,A4],
 ['Thermostat','Systems','HVAC','EA','Smart thermostat',['Whole house'],60,140,A2],
 ['Air filter','Systems','HVAC','EA','Filter',['Whole house'],8,12,['Replace']],
 ['Water heater','Systems','Plumbing','EA','Tank water heater',['Laundry'],420,780,A4],
 ['Electrical panel','Systems','Electrical','EA','200A panel',['Whole house'],900,1100,A3],
 ['Roof','Exterior','Roofing','SF','Architectural shingle',['Exterior'],1.9,1.6,A4],
 ['Gutters','Exterior','Roofing','LF','Seamless gutter',['Exterior'],4,5,A4],
 ['Exterior paint','Exterior','Paint','SF','Exterior satin',['Exterior'],1.1,0.55,['Install new','Repair']],
 ['Landscaping','Exterior','Landscaping','SF','Sod',['Exterior'],0.6,0.9,['Install new','Remove','Repair']],
 ['Fence','Exterior','Carpentry','LF','Wood privacy',['Exterior'],12,18,A4],
 ['Deck','Exterior','Carpentry','SF','Pressure-treated',['Exterior'],14,12,A4],
 ['Debris','Cleaning','Demo & Clean-out','EA','Haul-off load',['Whole house'],180,0,['Remove']],
 ['Deep clean','Cleaning','Cleaning','SF','Move-in clean',['Whole house'],0.18,0.02,['Install new']],
 ['Pressure wash','Cleaning','Cleaning','SF','Pressure wash',['Exterior'],0.25,0,['Install new']],
];
/* Document is added noun by noun until the Template holds exactly TEMPLATE_TASKS tasks. */
(function(){
  let total=NOUN_RAW.reduce((n,r)=>n+r[8].length,0);
  for(let i=0;i<NOUN_RAW.length && total<TEMPLATE_TASKS;i++){ if(!NOUN_RAW[i][8].includes('Document')){ NOUN_RAW[i][8]=[...NOUN_RAW[i][8],'Document']; total++; } }
})();
/* Where each item shows up. 'Whole house' is now Entire home; any bedroom item is also in the primary bedroom. */
const ROOM_ADD = {'Flooring':['Dining','Entryway','Hallway'],'Base cove':['Dining','Entryway','Hallway'],'Ceiling light':['Dining','Entryway','Hallway','Garage'],
  'Ceiling fan':['Dining','Hallway'],'Window':['Dining'],'Blinds':['Dining'],'Exterior door':['Entryway'],'Interior door':['Hallway'],'Water heater':['Garage'],'Electrical panel':['Garage']};
const fixRooms = (noun, rs) => { let out=rs.map(r=>r==='Whole house'?'Entire home':r); if(out.includes('Bedroom')) out.push('Primary bed');
  out=out.concat(ROOM_ADD[noun]||[]); if(noun==='Electrical panel') out=out.filter(r=>r!=='Entire home'); return [...new Set(out)].sort((a,b)=>ROOMS.indexOf(a)-ROOMS.indexOf(b)); };
const NOUNS = NOUN_RAW.map((r,i)=>({ i, noun:r[0], dept:r[1], trade:r[2], unit:r[3], ptype:r[4], rooms:fixRooms(r[0],r[5]), lab:r[6], mat:r[7], verbs:r[8] }));
/* The measure each noun's quantity comes from (Measurements tab on a scope). */
const MEASURE = {SF:'Floor area', SY:'Floor area', LF:'Perimeter', EA:'Count'};
const MEASURE_BY = {'Interior paint':'Wall area','Drywall':'Wall area','Ceiling texture':'Ceiling area','Trim paint':'Trim length','Cabinets':'Cabinet run',
  'Countertop':'Counter area','Backsplash':'Backsplash area','Roof':'Roof area','Gutters':'Eave length','Exterior paint':'Siding area','Landscaping':'Yard area',
  'Fence':'Fence length','Deck':'Deck area','Pressure wash':'Exterior hard surface','Deep clean':'Floor area','Base cove':'Perimeter'};
NOUNS.forEach(n=>n.measure = MEASURE_BY[n.noun] || MEASURE[n.unit]);
/* Default budget by finish level, from market data (per unit, Replace). */
const FINISH = [['Builder',.75],['Standard',1],['Premium',1.55]];
const MKT_DATA = {National:1, Atlanta:1, Tampa:1.08, Charlotte:.94, Wilmington:.97};
const budget = (n, mkt, lvl) => round2((n.lab+n.mat)*(MKT_DATA[mkt]||1)*lvl);
const TASKS = []; NOUNS.forEach(n=>n.verbs.forEach(v=>TASKS.push({ key:n.i+':'+v, n, verb:v })));

/* ── Cost book answers (sample, generated the same way every time) ── */
const hash = s => { let h=2166136261; for(const c of s) h=Math.imul(h^c.charCodeAt(0),16777619); return (h>>>0); };
const FACTOR = {Atlanta:1, Tampa:1.08, Charlotte:.94, Wilmington:.97};
const CONTRACTORS = {'Demo & Clean-out':['Peach State Haul'],Plumbing:['Delta Plumbing','AquaPro'],Electrical:['Volt Bros'],HVAC:['Cool Breeze HVAC'],Paint:['Coat Masters'],
  Flooring:['FloorCo','Summit'],Cabinetry:['Apex Carpentry'],Countertops:['Stone Bros'],Appliances:['Lowe’s Pro'],Roofing:['TopLine Roofing'],Drywall:['Smooth Wall'],
  Carpentry:['Oak Hill Carpentry'],Landscaping:['GreenScape'],Cleaning:['Sparkle Clean']};
//               setup        bidReq bidOn      selected   purchased    performed    days
const TRADE_DEF = {
 'Demo & Clean-out':['Fixed',false,null,'Org','Org','Contractor',1], Plumbing:['Bid',false,'Split','Org','Org','Contractor',1],
 Electrical:['Fixed',false,null,'Org','Contractor','Contractor',1], HVAC:['Bid',true,'Blended','Contractor','Contractor','Contractor',1],
 Paint:['Budget',false,null,'Org','Contractor','Contractor',2], Flooring:['Bid',false,'Split','Org','Org','Contractor',2],
 Cabinetry:['Allowance',false,null,'Org','Org','Contractor',2], Countertops:['Bid',true,'Blended','Org','Contractor','Contractor',9],
 Appliances:['Fixed',false,null,'Org','Org','Contractor',1], Roofing:['Bid',true,'Blended','Org','Contractor','Contractor',3],
 Drywall:['Fixed',false,null,'Org','Contractor','Contractor',2], Carpentry:['Fixed',false,null,'Org','Org','Contractor',1],
 Landscaping:['Fixed',false,null,'Org','Contractor','Contractor',1], Cleaning:['Fixed',false,null,'Org','Contractor','Contractor',1],
};
const round2 = v => Math.round(v*100)/100;
const fmt = v => v==null ? '—' : '$'+(v>=100 ? Math.round(v).toLocaleString() : v.toFixed(2).replace(/\.00$/,''));
const LIB = {};   // book id → { trades:{}, tasks:{key:{...}} }

/* Kai's recommendation for a task, before any org answers it. */
function kaiRec(t, market){
  const f=(FACTOR[market]||1), v=t.verb, n=t.n;
  if(v==='Document') return {labor:null, mat:null};
  const k = v==='Repair'?[.6,.25] : v==='Remove'?[.4,0] : [1,1];
  return {labor:round2(n.lab*k[0]*f), mat:round2(n.mat*k[1]*f)};
}
/* Kai's default budget for a task, by finish level, from market data. Used until the org sets its own rate. */
function kaiBudget(t, market, finish){ const r=kaiRec(t,market), m=((FINISH.find(x=>x[0]===(finish||'Standard'))||[0,1])[1]); return {labor:r.labor==null?null:round2(r.labor*m), mat:r.mat==null?null:round2(r.mat*m)}; }
/* Department defaults: how products are grouped and shopped, so they set who
   picks and who buys (and the GL code). Trades set who does the work. */
const DEPT_DEF = {
  'Appliances':['5100','Org','Org'], 'Flooring & Tile':['5200','Org','Org'], 'Kitchen':['5300','Org','Org'], 'Bath':['5400','Org','Contractor'],
  'Lighting & Fans':['5500','Org','Contractor'], 'Paint & Walls':['5600','Org','Contractor'], 'Doors & Windows':['5700','Org','Org'],
  'Systems':['5800','Contractor','Contractor'], 'Exterior':['5900','Org','Contractor'], 'Cleaning':['6000','Org','Contractor'] };
const ASK_FOR = ['Price','Lead time','Exclusions'];
const SEES = ['Rate','Allowance amount','Scope & specs','Photos','Product'];
/* Tasks a scope named that didn't match the Template — the escape hatch, flagged for review. */
const NONSTD = { 'atl-turn':[
  {key:'ns:0', noun:'Mailbox', verb:'Replace', dept:'Exterior', trade:'Carpentry', unit:'EA', labor:45, mat:60, from:'412 Oak St · Oct 30', said:'"swap out the mailbox post"', near:'Replace · Fence'},
  {key:'ns:1', noun:'Ceiling fan light kit', verb:'Install new', dept:'Lighting & Fans', trade:'Electrical', unit:'EA', labor:35, mat:42, from:'18 Elm Ct · Nov 4', said:'"add a light kit to the fan"', near:'Install new · Ceiling fan'},
]};

/* Sample books fill trades evenly: a 30-task book touches most trades, not just the first one in the list. */
let _rank=null;
function TASK_RANK(){ if(_rank) return _rank; const seen={}, order=TASKS.map((t,i)=>{ const p=seen[t.n.trade]=(seen[t.n.trade]||0)+1; return {i,p,tr:TRADES2.indexOf(t.n.trade)}; });
  order.sort((a,b)=>a.p-b.p||a.tr-b.tr); _rank=[]; order.forEach((o,r)=>_rank[o.i]=r); return _rank; }
function bookData(b){
  if(LIB[b.id]) return LIB[b.id];
  const gaps = TRADES2.filter(t=> b.chk && b.chk.trades[2] && (b.chk.trades[2].includes(t) || /No contractors/.test(b.chk.trades[2])));
  if(b.chk && /^(\d+) trades/.test(b.chk.trades[2]||'')){ const n=+RegExp.$1; TRADES2.slice(-n).forEach(t=>gaps.push(t)); }
  const trades={}, depts={}, nouns={};
  const td=tplData(tplOf(b).id);   // a book copies its template's defaults when it's created
  TRADES2.forEach(t=>{ trades[t]={...td.trades[t], cos: gaps.includes(t)?[]:[...CONTRACTORS[t]] }; });
  DEPTS.forEach(dp=>{ depts[dp]={...td.depts[dp]}; });
  NOUNS.forEach(n=>nouns[n.i]={gl:null, noteInt:'', noteCon:''});
  const answered = b.chk ? b.chk.pricing[0] : 0, durs = b.chk ? b.chk.durations[0] : 0, shop = b.chk ? b.chk.shop : 0;
  /* A book holds only the tasks the org added. A few added tasks may still be missing a price (or carry material only). */
  /* Sample books use most of Kai's tasks, never all of them. */
  const inBookN = b.chk && b.chk.inBook!=null ? b.chk.inBook : (b.from==='Scratch' ? 0 : Math.min(Math.round(TASKS.length*.78), answered + 4));
  const ansN = b.chk && b.chk.inBook!=null ? answered : Math.min(answered, inBookN - (b.status==='pub' ? 0 : 3));
  const partial = b.status!=='pub' && answered>6 ? 2 : 0;
  const f=(FACTOR[b.market]||1);
  const tasks={};
  TASKS.forEach((t,i0)=>{
    const i=TASK_RANK()[i0], ans = i<ansN, rec=kaiRec(t,b.market);
    const jitter = 1+((hash(b.id+t.n.dept)%19)-9)/100+((hash(b.id+t.key)%9)-4)/100;   // each Department leans a little high or low
    const o={ answered:ans, labor: rec.labor==null?null:round2(rec.labor/(FACTOR[b.market]||1)*f*jitter), mat: rec.mat==null?null:round2(rec.mat/(FACTOR[b.market]||1)*f*jitter),
              ov:{}, hasDur: i<durs, product: !(i>=ansN-shop && i<ansN), noteInt:'', noteCon:'', inBook: i<inBookN };
    if(ans && partial && i>=ansN-partial && t.verb!=='Document' && rec.labor!=null && rec.mat){ o.labor=null; o.missing='labor'; }
    if(ans){
      if(t.verb==='Document') o.ov.setup='None';
      else if((t.verb==='Repair'||t.verb==='Remove') && trades[t.n.trade].setup!=='Fixed') o.ov.setup='Fixed';
    }
    tasks[t.key]=o;
  });
  const nonstd=(NONSTD[b.id]||[]).map(x=>({...x}));
  return (LIB[b.id]={trades, depts, nouns, tasks, nonstd});
}
/* What applies to a task: its own answer, else its Department (product roles,
   GL) or its trade (setup, cost, performed by, duration). */
function eff(b, t){
  const d=bookData(b), a=d.tasks[t.key], tr=d.trades[t.n.trade], dp=d.depts[t.n.dept];
  const g=(k,src)=>a.ov[k]!==undefined?a.ov[k]:src[k];
  const setup=g('setup',tr), cost=g('cost',tr);
  const tgt = a.labor!=null ? round2((a.labor+(a.mat||0))*.95) : null;
  const sees = a.sees || (setup==='Bid' ? ['Scope & specs','Photos'] : isAllow(setup) ? [setup==='Budget'?'Material budget':'Allowance amount','Scope & specs','Photos','Product'] : ['Rate','Scope & specs','Photos','Product']);
  return { answered:a.answered, setup, cost, bidReq:g('bidReq',tr), sel:g('sel',dp), pur:g('pur',dp), perf:g('perf',tr), dur:a.hasDur?g('dur',tr):null,
           labor:a.labor, mat:a.mat, rate:round2((a.labor||0)+(a.mat||0)),
           allowance:a.allowance!=null?a.allowance:a.mat, lo:a.lo!=null?a.lo:-10, hi:a.hi!=null?a.hi:15,
           target:a.target!=null?a.target:tgt, ceiling:a.ceiling!=null?a.ceiling:(tgt!=null?round2(tgt*1.2):null),
           ask:a.ask||['Price'], sees,
           gl:d.nouns[t.n.i].gl||dp.gl, glOwn:!!d.nouns[t.n.i].gl,
           changed:isChanged(t,a), product:a.product, inBook:!!a.inBook, missing:a.missing||null, unpriced:!!a.inBook && (!a.answered || !!a.missing) };
}
/* Document takes no price by Kai's rule, so that alone isn't the org setting it differently. */
const isChanged = (t,a) => Object.keys(a.ov).some(k=>!(k==='setup' && a.ov[k]==='None' && t.verb==='Document'));
/* Keep the book's checklist (and so its card) in step with its answers. */
const usedTrades = b => { const d=bookData(b); return TRADES2.filter(t=>TASKS.some(x=>x.n.trade===t && d.tasks[x.key].inBook)); };
function syncChk(b){
  const d=bookData(b), vals=Object.values(d.tasks), used=usedTrades(b);
  const gaps=used.filter(t=>!d.trades[t].cos.length), inB=vals.filter(x=>x.inBook);
  b.chk={ trades:[used.length-gaps.length, used.length, gaps.length?gaps.join(', ')+(gaps.length===1?' has':' have')+' no contractor':''],
          pricing:[vals.filter(x=>x.answered).length, TASKS.length], inBook:inB.length, notPriced:inB.filter(x=>!x.answered||x.missing).length,
          durations:[vals.filter(x=>x.answered&&x.hasDur).length, TASKS.length],
          shop:inB.filter(x=>x.answered&&!x.product).length };
}


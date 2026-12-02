/* ═══ Cost book Overview — dashboard ══════════════════════════════════ */
const SETUP_COL = {Fixed:'#7D7469', Budget:'#C9BFA8', Allowance:'#FDFF86', Bid:'#1A1A1A', None:'#DDD6C8'};   // Kai brand: matches the setup tags in Pricing
const DIV = {below:'#2a78d6', above:'#e34948', mid:'#f0efec'};
const MONTHS = ['Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov'];
const SEED_LOG = {
  'atl-turn':[
    {from:'Nov 20', yr:'2026', who:'Q. Hoang', mark:'ink', what:'Changed Flooring to bid, split', ver:'v3', verSt:'Unpublished', n:24,
     note:'Two LVP jobs ran long on labor; bidding Replace lets the floor crew price it per house.',
     lines:[{dept:'Flooring & Tile', code:'FLR-RPL', name:'Replace flooring', txt:'Setup Fixed → Bid · Split'},{dept:'Flooring & Tile', code:'FLR-INS', name:'Install new flooring', txt:'Setup Fixed → Bid · Split'},{dept:'Flooring & Tile', code:'FLR-RPR', name:'Repair flooring', txt:'Stays Fixed (task override)'}]},
    {from:'Nov 18', yr:'2026', who:'M. Abbott', mark:'ink', what:'Edited 1 task', ver:'v3', verSt:'Unpublished', n:1,
     note:'Shaker line went up at the supplier; allowance follows it.',
     lines:[{dept:'Kitchen', code:'CAB-RPL', name:'Replace cabinets', txt:'Allowance $465 → $489 /LF'}]},
    {from:'Nov 14', to:'Nov 15', yr:'2026', who:'Q. Hoang', mark:'ink', what:'Set bid ceilings on Countertops', ver:'v3', verSt:'Unpublished', n:5,
     note:'Ceilings at 20% over target so Stone Bros’ fab quotes don’t need a call every time.',
     lines:[{dept:'Kitchen', code:'CTP-RPL', name:'Replace countertop', txt:'Ceiling — → $95.82 /SF'},{dept:'Kitchen', code:'CTP-INS', name:'Install new countertop', txt:'Ceiling — → $94.88 /SF'}]},
    {from:'Nov 12', yr:'2026', who:'Q. Hoang', mark:'open', what:'Started v3 from v2', ver:'v3', verSt:'Unpublished', n:null, note:'Spring rates and the flooring change.', lines:[]},
    {from:'Aug 03', yr:'2026', who:'M. Abbott', mark:'done', what:'Published v2', ver:'v2', verSt:'Published', n:212, note:'34 scopes have started from it since.', lines:[]},
  ],
  'tpa-turn':[
    {from:'Nov 11', yr:'2026', who:'Q. Hoang', mark:'ink', what:'Changed Paint labor rate to $2.15/SF', ver:'v2', verSt:'Published', n:6, note:'', lines:[{dept:'Paint & Walls', code:'PNT-INS', name:'Install new interior paint', txt:'Labor $1.90 → $2.15 /SF'}]},
    {from:'Oct 02', yr:'2026', who:'Q. Hoang', mark:'done', what:'Published v2', ver:'v2', verSt:'Published', n:212, note:'', lines:[]},
    {from:'Jul 21', yr:'2026', who:'Q. Hoang', mark:'open', what:'Cloned from Atlanta · Turn v2', ver:'v1', verSt:'Not published', n:212, note:'Same trades, Tampa rates.', lines:[]},
  ],
};
const MONTHS3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function bookLog(b){
  return b.log || (b.log = (SEED_LOG[b.id] || [{from:b.edited.replace(/, \d{4}/,''), yr:'2026', who:b.by, mark:'open', what:'Created this book', ver:b.draft||b.live||'v1', verSt:b.status==='pub'?'Published':b.status==='prog'?'Unpublished':'Not published', n:null, note:b.from, lines:[]}]).map(x=>({...x})));
}
/* A real edit made in the prototype. Detail like "6 tasks" gives the count. */
function logChange(b, what, detail, lines){
  const n = detail && /(\d+)/.test(detail) ? +RegExp.$1 : (lines&&lines.length)||null;
  bookLog(b).unshift({from:'Today', yr:'Nov 23', who:'Q. Hoang', mark:/^Published/.test(what)?'done':/^Started/.test(what)?'open':'ink',
    what, ver:b.draft||b.live, verSt:b.status==='pub'?'Published':b.status==='prog'?'Unpublished':'Not published', n, note:'', lines:lines||[], live:true});
}
const OA = {open:null, all:false};
const tcode = t => (t.n.noun.replace(/[^A-Za-z]/g,'').slice(0,3)+'-'+({'Install new':'INS',Replace:'RPL',Remove:'RMV',Repair:'RPR',Document:'DOC'}[t.verb])).toUpperCase();
function oaToggle(i){ OA.open = OA.open===i?null:i; renderBook(); }
function oaAll(){ OA.all=!OA.all; renderBook(); }
const oaDate = e => !e.to||e.to===e.from ? e.from : e.from+' – '+(e.from.split(' ')[0]===e.to.split(' ')[0]?e.to.split(' ')[1]:e.to);
function activityHtml(b){
  const log=bookLog(b), shown=OA.all?log:log.slice(0,4), rest=log.length-4;
  const rows=shown.map((e,i)=>{ const open=OA.open===i, can=e.lines&&e.lines.length;
    const groups=can?[...new Set(e.lines.map(l=>l.dept||'Tasks'))]:[];
    return `<div class="oa-row${open?' is-open':''}">
      <span class="oa-c-date"><b>${esc(oaDate(e))}</b><i>${esc(e.yr)}</i></span>
      <span class="oa-c-mark"><span class="oa-dot is-${e.mark}"></span></span>
      <span class="oa-c-who">${esc(e.who)}</span>
      <span class="oa-c-what"><span class="oa-what">${esc(e.what)}${can?`<button type="button" class="oa-car${open?' is-open':''}" onclick="oaToggle(${i})" aria-expanded="${open}" aria-label="${open?'Hide':'Show'} the tasks behind this"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>`:''}</span></span>
      <span class="oa-c-art"><b>${esc(e.ver||'—')}</b>${e.verSt?verTag(e.verSt):''}</span>
      <span class="oa-c-note">${esc(e.note||'')}</span>
      <span class="oa-c-diff">${e.n==null?'—':e.n+(e.n===1?' task':' tasks')}</span>
    </div>${open?`<div class="oa-detail">${groups.map(g=>`<div class="oa-grp">${esc(g)}</div>${e.lines.filter(l=>(l.dept||'Tasks')===g).map(l=>`<div class="oa-line"><span class="oa-line-id">${esc(l.code||'')}</span><span class="oa-line-nm">${esc(l.name)}</span><span class="oa-line-tx">${esc(l.txt)}</span></div>`).join('')}`).join('')}</div>`:''}`; }).join('');
  return `<header class="art-sec-hdr" style="margin-top:8px"><div class="art-sec-hdr-l"><h2 class="art-sec-title">Activity</h2>
      <p class="art-sec-desc">Who changed this book, what they changed, and which version it landed in.</p></div></header>
    <div class="oa-wrap"><div class="oa-table">
      <div class="oa-row oa-head"><span class="oa-c-date"></span><span class="oa-c-mark"></span><span class="oa-c-who">Who</span><span class="oa-c-what">What</span><span class="oa-c-art">Version</span><span class="oa-c-note">Note</span><span class="oa-c-diff">Tasks</span></div>
      ${rows}
      ${rest>0?`<button type="button" class="oa-more" onclick="oaAll()">${OA.all?'Show less':`View all history (${rest} earlier ${rest===1?'entry':'entries'})`}</button>`:''}
    </div></div>`;
}

function overviewStats(b){
  const d=bookData(b), all=TASKS.map(t=>({t,e:eff(b,t),a:d.tasks[t.key]}));
  const ans=all.filter(x=>x.e.answered);
  const mix={Fixed:0,Allowance:0,Bid:0,None:0}; ans.forEach(x=>mix[x.e.setup]++);
  const cmp=ans.filter(x=>x.e.setup==='Fixed'||isAllow(x.e.setup)).map(x=>{ const rec=kaiRec(x.t,b.market), std=(rec.labor||0)+(rec.mat||0);
    const tot=(x.e.labor||0)+(isAllow(x.e.setup)?x.e.allowance:(x.e.mat||0)); return std?{t:x.t, pct:(tot/std-1)*100}:null; }).filter(Boolean);
  const below=cmp.filter(c=>c.pct<-5).length, above=cmp.filter(c=>c.pct>5).length, near=cmp.length-below-above;
  const byDept=DEPTS.map(dp=>{ const xs=cmp.filter(c=>c.t.n.dept===dp); return {dp, n:xs.length, pct:xs.length?xs.reduce((s,c)=>s+c.pct,0)/xs.length:0}; }).filter(x=>x.n);
  const used=usedTrades(b), gaps=used.filter(t=>!d.trades[t].cos.length), inB=all.filter(x=>x.e.inBook), unp=inB.filter(x=>x.e.unpriced).length;
  return { d, all, ans, used, inB, unp, mix, cmp, below, near, above, byDept, gaps,
           prods:ans.filter(x=>x.e.product).length };
}
function usage(b){ const tot=b.open+b.closed; if(!tot) return MONTHS.map(()=>0);
  const w=MONTHS.map((m,i)=>1+((hash(b.id+m)%5))+i*.25), s=w.reduce((a,x)=>a+x,0), r=w.map(x=>Math.round(x/s*tot));
  const diff=tot-r.reduce((a,x)=>a+x,0); r[r.indexOf(Math.max(...r))]+=diff; return r; }   /* months add up to the book's scopes */

function tile(label, val, of, sub, done, go, tone){
  const pct=of?Math.round(val/of*100):0;
  return `<button class="rt${done?' is-done':''}${tone?' is-'+tone:''}" type="button" onclick="${go}">
    <span class="rt-l">${label}${done?`<span class="rt-ok">${CHECK}Ready</span>`:''}</span>
    <span class="rt-v">${val}${of!=null?`<i>/ ${of}</i>`:''}</span>
    ${of!=null?`<span class="rt-bar"><i style="width:${pct}%"></i></span>`:'<span class="rt-bar is-none"></span>'}
    <span class="rt-s">${sub}</span></button>`;
}
function renderBookOverview(b,V){
  if(isMatching(b)){ const m=b.match;
    V.innerHTML=`<div class="ov"><div class="card card-pad"><span class="k">Matching to Kai tasks</span>
      <div class="match-figs" style="margin-top:8px"><div><span class="k">Matched</span><span class="v">${m.ok}</span></div><div><span class="k">Needs review</span><span class="v">${m.review}</span></div><div><span class="k">No match</span><span class="v">${m.none}</span></div></div>
      <p class="art-sec-desc" style="margin-top:12px">Started from ${esc(b.from)}. Once every line is matched or resolved, set trades and pricing like any other book.</p>
      <button class="btn-s is-ink" style="margin-top:14px" type="button" onclick="bookTab('review')">Review matches</button></div></div>`; return; }
  syncChk(b); const S=overviewStats(b), T=TASKS.length, A=S.ans.length;
  /* 1 · identity — the index's property card, for a book */
  const relFull=[b.clonedFrom?`Cloned from ${b.clonedFrom}`:'', b.clonedTo.length?`Cloned to ${b.clonedTo.join(', ')}`:''].filter(Boolean).join('. ');
  const relShort=[b.clonedFrom?'Cloned from 1':'', b.clonedTo.length?`Cloned to ${b.clonedTo.length}`:''].filter(Boolean).join(' · ');
  const rel = relFull ? `<span class="v-tip" data-tip="${esc(relFull)}">${relShort} ${b.clonedTo.length+(b.clonedFrom?1:0)===1&&!b.clonedTo.length?'cost book':(b.clonedTo.length===1?'cost book':'cost books')}</span>` : '<span class="muted">None</span>';
  const band=`<div class="bk-hero">
    <div class="bk-ver"><span class="bk-ver-k${b.status==='prog'?' is-red':''}" data-tip="${ST_TIP[b.status]}">${b.status==='prog'?'Unpublished changes':ST_LABEL[b.status]}</span><span class="bk-ver-v">${esc(b.draft||b.live||'v1')}</span>
      <span class="bk-ver-s">${b.status==='prog'?esc(b.live)+' is published':b.status==='pub'?'In use by new scopes':'Not published yet'}</span></div>
    <div class="bk-hero-b">
      <div class="bk-hero-top"><div class="bk-hero-t">${esc(b.market)} · ${esc(b.label||b.job)}</div></div>
      <div class="bk-hero-s">${b.multi?'Multifamily':'Single-family'} · <i>${S.inB.length} tasks in this book</i></div>
      <div class="bk-hero-f">
        <div><span class="k">Started from</span><span class="v">${fromShort(b)===b.from?esc(b.from):`<span class="v-tip" data-tip="${esc(b.from)}">${esc(fromShort(b))}</span>`}</span></div>
        <div><span class="k">Related</span><span class="v">${rel}</span></div>
        <div><span class="k">Market</span><span class="v">${MKT_EDIT===b.id ? `<input id="mktEd" list="mktList" class="fld-in" style="height:32px;max-width:200px" value="${esc(b.market==='No market yet'?'':b.market)}" placeholder="Nationwide, a region or a city" onkeydown="if(event.key==='Enter')mktSave('${b.id}');if(event.key==='Escape'){MKT_EDIT=null;renderBook();}"> <datalist id="mktList">${marketsAll().map(m=>`<option value="${esc(m)}">`).join('')}</datalist> <button class="btn-s is-ink" type="button" onclick="mktSave('${b.id}')">Save</button>` : `${esc(b.market)} <button class="link" type="button" style="margin-left:6px" onclick="mktEdit('${b.id}')">Edit</button>`}</span></div>
        <div><span class="k">Last updated</span><span class="v">${esc(b.edited.replace(', 2026',''))}, ${esc(editTime(b))} <span class="v-who"><i class="v-sep">•</i> ${esc(b.by)}</span></span></div>
      </div>
    </div></div>`;
  /* 2 · readiness tiles */
  const ns=S.d.nonstd.length;
  const tiles=`<div class="rts">
    ${tile('Trades', T&&TRADES2.length-S.gaps.length, TRADES2.length, S.gaps.length?`${esc(S.gaps.join(', '))} ${S.gaps.length===1?'has':'have'} no contractor`:'Every trade has a contractor', !S.gaps.length, "bookTab('trades')")}
    ${tile('Pricing', A, T, A<T?`${T-A} tasks use Kai’s recommendation`:'Every task has your answer', A===T, "L.pr.show='open';bookTab('pricing')")}
    ${tile('Default products', S.prods, T, S.prods<T?`${T-S.prods} tasks need a product in Shop`:'Every task has a product', S.prods===T, "bookTab('shop')")}
    ${tile('Non-standard', ns, null, ns?'Not a Kai task yet · resolve':'Every task is a Kai task', !ns, "L.pr.show='ns';bookTab('pricing')", ns?'warn':'')}
  </div>`;
  /* 3a · setup mix */
  const segs=['Fixed','Budget','Allowance','Bid','None'].filter(k=>S.mix[k]).map(k=>({k, n:S.mix[k]})); if(T-A) segs.push({k:'Kai', n:T-A});
  const lbl=k=>k==='Kai'?'Kai budget':SRC_LBL[k]||k;
  const mixCard=`<div class="card card-pad vz">
    <div class="vz-h"><span class="vz-t">How this book prices</span><span class="vz-s">${T} tasks by setup</span></div>
    <div class="stack">${segs.map(s=>`<i class="${s.k==='Kai'?'is-kai':s.k==='Allowance'?'is-allow':''}" style="flex:${s.n};${s.k!=='Kai'?`background:${SETUP_COL[s.k]}`:''}" data-tip="${lbl(s.k)} · ${s.n} tasks · ${Math.round(s.n/T*100)}%"></i>`).join('')}</div>
    <div class="lg2">${segs.map(s=>`<span class="lg2-i" data-tip="${lbl(s.k)} · ${s.n} tasks"><i class="sw${s.k==='Kai'?' is-kai':s.k==='Allowance'?' is-allow':''}" style="${s.k!=='Kai'?`background:${SETUP_COL[s.k]}`:''}"></i>${lbl(s.k)}<b>${s.n}</b><em>${Math.round(s.n/T*100)}%</em></span>`).join('')}</div>
    <div class="bytr">
      <div class="bytr-h"><span>Trade</span><span>Default price source</span><span>Its tasks</span><span>Set differently</span><span style="text-align:right">Tasks</span></div>
      ${['Bid','Allowance','Budget','Fixed'].flatMap(k=>TRADES2.filter(t=>S.d.trades[t].setup===k)).map(t=>{
        const tr=S.d.trades[t], xs=S.ans.filter(x=>x.t.n.trade===t), c={Fixed:0,Allowance:0,Bid:0,None:0}; xs.forEach(x=>c[x.e.setup]++);
        const ov=xs.filter(x=>x.e.setup!==tr.setup && x.e.setup!=='None').length;
        return `<div class="bytr-r"><span class="bytr-n">${esc(t)}</span>
          <span>${setupTag({answered:true, setup:tr.setup, cost:tr.setup==='Bid'?tr.cost:null})}</span>
          <span class="bytr-bar" data-tip="${esc(t)} · ${['Fixed','Budget','Allowance','Bid','None'].filter(k=>c[k]).map(k=>c[k]+' '+SRC_LBL[k].toLowerCase()).join(' · ')}">${['Fixed','Allowance','Bid','None'].filter(k=>c[k]).map(k=>`<i class="${k==='Allowance'?'is-allow':''}" style="flex:${c[k]};background:${SETUP_COL[k]}"></i>`).join('')}</span>
          <span class="bytr-ov${ov?'':' is-zero'}" ${ov?`data-tip="${ov} of ${xs.length} ${esc(t)} tasks set differently from the trade default"`:''}>${ov?`<i class="chg"></i>${ov}`:'—'}</span>
          <span class="bytr-c">${xs.length}</span></div>`; }).join('')}
    </div>
  </div>`;
  /* 4 · scopes by status, per version */
  const u=usage(b), um=Math.max(1,...u), W=300, H=70;
  const pts=u.map((v,i)=>[i*(W/(u.length-1)), H-6-(v/um)*(H-14)]);
  const SST=['Draft','In progress','Completed','Closed','Archived'];
  /* open scopes are Draft or In progress; finished ones are Completed, Closed or Archived */
  const split=(open,done,seed)=>{ const dr=Math.round(open*.25), cp=Math.round(done*.15), ar=Math.round(done*.08)+(seed%2);
    return [dr, open-dr, cp, Math.max(0,done-cp-ar), Math.min(ar,done)]; };
  const vers=[];
  if(b.draft) vers.push({v:b.draft, st:b.status==='prog'?'Unpublished':'Not published', c:null});
  if(b.live){ const lv=parseInt(b.live.slice(1)), liveClosed=lv>1?Math.round(b.closed*.7):b.closed;
    vers.push({v:b.live, st:'Published', c:split(b.open, liveClosed, hash(b.id))});
    if(lv>1) vers.push({v:'v'+(lv-1), st:'Archived', c:split(0, b.closed-liveClosed, hash(b.id)+1)}); }
  const tot=SST.map((_,i)=>vers.reduce((n,x)=>n+(x.c?x.c[i]:0),0)), all=tot.reduce((a,x)=>a+x,0);
  b._vers=vers;
  const useCard=`<div class="card card-pad vz">
    <div class="vz-h"><span class="vz-t">Scopes using this book</span></div>
    <div class="sst">${SST.map((k,i)=>`<button type="button" class="sst-i is-${k.toLowerCase().replace(' ','-')}${SC.on&&SC.st===k?' is-sel':''}" onclick="openScopes('${k}')"${tot[i]?'':' disabled'}><span class="k">${k}</span><span class="hv">${tot[i]}</span></button>`).join('')}</div>
    ${vers.length?`<table class="vt vt-st"><thead><tr><th>Version</th>${SST.map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${vers.map(x=>`<tr><td><span class="vt-ver"><b>${esc(x.v)}</b>${verTag(x.st)}</span></td>${x.c?x.c.map((n,i)=>n?`<td><button type="button" class="vt-n" onclick="openScopes('${SST[i]}','${x.v}')">${n}</button></td>`:`<td class="muted">0</td>`).join(''):SST.map(()=>`<td class="muted">–</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="inh" style="margin-top:8px">Publishing doesn’t change existing scopes. Each one can choose to update.</p>`:''}
  </div>`;
  /* 3 · setup checklist (replaces the readiness tiles and the pricing mix) */
  const ring=(v,of)=>{ const done=!of||v>=of;
    return done?`<svg class="ck-ic is-done" viewBox="0 0 18 18"><path d="M3.5 9.5l3.5 3.5 7.5-8"/></svg>`
      :`<svg class="ck-ic" viewBox="0 0 18 18"><circle cx="9" cy="9" r="3"/></svg>`; };
  const items=[
    {k:'Trades', v:S.used.length-S.gaps.length, of:S.used.length, unit:'trades in this book have a contractor', note:S.gaps.length>3?`${S.gaps.length} trades still need one`:S.gaps.length?`${esc(S.gaps.join(', '))} ${S.gaps.length===1?'has':'have'} no contractor`:'', go:"bookTab('trades')", cta:'Assign'},
    {k:'Pricing', v:S.inB.length-S.unp, of:S.inB.length, unit:'tasks have your rate', note:S.unp?`${S.unp} still need a price`:'', go:"L.pr.show='open';bookTab('pricing')", cta:'Price'},
    {k:'Shop', v:b.id==='kai-base'?0:S.inB.length, of:S.inB.length, unit:'tasks have a product', note:b.id==='kai-base'?'No products picked yet':`${S.prods} picked by you · the rest are Kai picks`, go:"bookTab('shop')", cta:'Open Shop'},
    {k:'Non-standard', v:(ns||b.id==='kai-base')?0:1, of:1, unit:'', note:ns?`${ns} ${ns===1?'task isn’t':'tasks aren’t'} a Kai task yet`:b.id==='kai-base'?'Upload your files to check for tasks Kai doesn’t have':'Every task is a Kai task', go:b.id==='kai-base'?'openKaiEdit()':"L.pr.show='ns';bookTab('pricing')", cta:b.id==='kai-base'?'Upload files':'Resolve', warn:!!ns, count:ns},
  ];
  const ready=items.filter(x=>x.v>=x.of).length;
  const mixNote=segs.map(s=>`${s.n} ${lbl(s.k).replace(' (not answered)','').toLowerCase()}`).join(' · ');
  const checkCard=`<div class="card card-pad ck">
    <div class="vz-h"><span class="vz-t">Setup checklist</span><span class="vz-s">${ready} of ${items.length} ready</span></div>
    <div class="ck-list">${items.map(x=>{ const done=x.v>=x.of;
      return `<div class="ck-r${done?' is-done':''}${x.warn?' is-warn':''}">
        ${x.warn?`<svg class="ck-ic is-warn" viewBox="0 0 18 18"><text x="9" y="14" text-anchor="middle">${x.count}</text></svg>`:ring(x.v,x.of)}
        <div class="ck-b"><div class="ck-t"><b>${x.k}</b>${x.k==='Non-standard'?'':`<span>${x.v} of ${x.of} ${x.unit}</span>`}</div>
          ${x.mix&&A?`<span class="ck-n">${mixNote}</span>`:''}
          ${x.note?`<span class="ck-n">${x.note}</span>`:''}</div>
        ${done?'<span class="ck-ok">Ready</span>':`<button class="ck-go" type="button" onclick="${x.go}">${x.cta} →</button>`}</div>`; }).join('')}
    </div></div>`;
  V.innerHTML=`<div class="ov dash">${band}<div class="dash-2">${checkCard}${useCard}</div>${activityHtml(b)}</div>`;
}
/* hover tooltip for every chart mark */
(function(){
  const tip=document.createElement('div'); tip.className='vtip'; document.body.appendChild(tip);
  const showT=(el,x,y)=>{ const t=el.dataset.tip;
    /* Multi-line tips: one line per term, the term before the colon in bold. */
    if(t.includes('\n')) tip.innerHTML=t.split('\n').map(l=>{ const i=l.indexOf(':'); return `<div class="vtip-l">${i>0?`<b>${esc(l.slice(0,i))}</b>${esc(l.slice(i))}`:esc(l)}</div>`; }).join('');
    else tip.textContent=t; tip.classList.toggle('is-wrap',el.classList.contains('itip')||el.dataset.tip.length>48); tip.classList.add('on'); if(x!=null){ tip.style.left=x+'px'; tip.style.top=y+'px'; } };
  document.addEventListener('mouseover',e=>{ const el=e.target.closest('[data-tip]'); if(!el){ tip.classList.remove('on'); return; } showT(el); });
  document.addEventListener('focusin',e=>{ const el=e.target.closest('.itip'); if(!el) return; const r=el.getBoundingClientRect(); showT(el,r.left+r.width/2,r.top); });
  document.addEventListener('focusout',e=>{ if(e.target.closest('.itip')) tip.classList.remove('on'); });
  document.addEventListener('mousemove',e=>{ if(tip.classList.contains('on')){ const h=tip.offsetWidth/2+8; tip.style.left=Math.min(Math.max(e.clientX,h),innerWidth-h)+'px'; tip.style.top=e.clientY+'px'; } });
})();

/* Overrides: click a count to list the tasks that don't follow that trade's or Department's defaults. */
const OV_LBL={setup:'Price source',cost:'Cost',bidReq:'Bid required',perf:'Performed by',dur:'Duration',sel:'Selected by',pur:'Purchased by'};
const ovFmt=(k,v)=>k==='bidReq'?(v?'Yes':'No'):k==='dur'?`${v} ${v===1?'day':'days'}`:String(v);
function openOvr(scope,name){
  const b=BOOKS.find(x=>x.id===L.book), d=bookData(b), def=d[scope][name];
  const keys=scope==='trades'?['setup','cost','bidReq','perf','dur']:['sel','pur'];
  const list=TASKS.filter(x=>(scope==='trades'?x.n.trade:x.n.dept)===name && d.tasks[x.key].answered && keys.some(k=>d.tasks[x.key].ov[k]!==undefined && !(k==='setup'&&x.verb==='Document'&&d.tasks[x.key].ov[k]==='None')));
  $('side').innerHTML=`<div class="side-hd"><div><div class="side-eb">${scope==='trades'?'Trade':'Department'} · ${esc(name)}</div><div class="side-t">${list.length} ${list.length===1?'override':'overrides'}</div>
      <div class="side-s">Tasks set differently from ${esc(name)}’s defaults</div></div><button class="side-x" type="button" aria-label="Close" onclick="closeSide()">${XSV}</button></div>
    <div class="side-b">${list.map(x=>{ const ov=d.tasks[x.key].ov;
      const diffs=keys.filter(k=>ov[k]!==undefined && String(ovFmt(k,ov[k]))!==String(ovFmt(k,def[k]))).map(k=>`${OV_LBL[k]} <s>${esc(ovFmt(k,def[k]))}</s> <em>${esc(ovFmt(k,ov[k]))}</em>`);
      return `<button type="button" class="ov-r" onclick="bookTab('pricing');prOpen('${x.key}')"><b>${esc(x.verb)} ${esc(x.n.noun.toLowerCase())}</b><span>${diffs.join(' · ')||'Set differently'}</span></button>`; }).join('')}</div>
    <div class="side-ft"><span class="inh">Click a task to edit it in Pricing.</span></div>`;
  openPane();
}

/* ── Trades & Departments (bulk defaults) ── */
function renderTrades(b,V){
  const d=bookData(b), by=L.tr||'trade', used=usedTrades(b);
  const selSrc=(scope,name)=>`<select class="mini-sel" onchange="setDef('${scope}','${name}','setup',this.value)">${['Fixed','Budget','Allowance','Bid'].map(o=>`<option value="${o}"${d[scope][name].setup===o?' selected':''}>${SRC_LBL[o]}</option>`).join('')}</select>`;
  const sel=(scope,name,k,opts,dis)=>`<select class="mini-sel" ${dis?'disabled':''} onchange="setDef('${scope}','${name}','${k}',this.value)">${opts.map(o=>`<option${String(d[scope][name][k])===String(o)?' selected':''}>${o}</option>`).join('')}</select>`;
  const overrides=(filter,keys)=>TASKS.filter(x=>filter(x) && d.tasks[x.key].answered && keys.some(k=>d.tasks[x.key].ov[k]!==undefined && !(k==='setup'&&x.verb==='Document'&&d.tasks[x.key].ov[k]==='None'))).length;
  let table;
  if(by==='trade'){
    table=`<table class="tt"><thead><tr><th>Trade</th><th>Tasks in book</th><th>Contractors in ${esc(b.market)} ${ti(TIP.cos)}</th><th>Price source ${ti(TIP.setup)}</th><th>Bid required ${ti(TIP.bidreq)}</th><th>Cost ${ti(TIP.cost)}</th><th>Performed by ${ti(TIP.perf)}</th><th>Typical duration ${ti(TIP.dur)}</th><th>Overrides ${ti(TIP.ovr)}</th></tr></thead><tbody>
    ${TRADES2.map(t=>{ const tr=d.trades[t], n=TASKS.filter(x=>x.n.trade===t).length, ov=overrides(x=>x.n.trade===t,['setup','cost','bidReq','perf','dur']);
      const inUse=used.includes(t), nb=TASKS.filter(x=>x.n.trade===t&&d.tasks[x.key].inBook).length;
      return `<tr class="${inUse?'':'is-unused'}"><td class="nm">${esc(t)}${inUse?'':'<span class="tt-un">Not in this book</span>'}</td><td class="num">${nb}</td>
        <td><select class="mini-sel co-sel${tr.cos.length||!inUse?'':' is-gap'}" aria-label="Contractor for ${esc(t)}" onchange="setCo('${t}',this.value)"><option value="">None assigned</option>${[...new Set([...CONTRACTORS[t],...tr.cos])].map(c=>`<option${tr.cos[0]===c?' selected':''}>${esc(c)}</option>`).join('')}</select></td>
        <td>${selSrc('trades',t)}</td>
        <td>${tr.setup==='Bid'?`<select class="mini-sel" onchange="setDef('trades','${t}','bidReq',this.value==='Yes')"><option${tr.bidReq?' selected':''}>Yes</option><option${tr.bidReq?'':' selected'}>No</option></select>`:'<span class="muted">—</span>'}</td>
        <td>${sel('trades',t,'cost',['Blended','Split'])}</td>
        <td>${sel('trades',t,'perf',['Org','Contractor'])}</td>
        <td><select class="mini-sel" onchange="setDef('trades','${t}','dur',+this.value)">${[1,2,3,4,5,7,9,10,14].map(x=>`<option value="${x}"${tr.dur===x?' selected':''}>${x} ${x===1?'day':'days'}</option>`).join('')}</select></td>
        <td class="num ovr${ov?' has':''}">${ov?`<button type="button" class="ovr-n" onclick="openOvr('trades','${t}')">${ov}</button>`:ov}</td></tr>`; }).join('')}
    </tbody></table>`;
  } else {
    table=`<table class="tt"><thead><tr><th>Department</th><th>Tasks</th><th>GL code ${ti(TIP.gl)}</th><th>Selected by ${ti(TIP.sel)}</th><th>Purchased by ${ti(TIP.pur)}</th><th>Overrides ${ti(TIP.ovr)}</th></tr></thead><tbody>
    ${DEPTS.map(dp=>{ const x=d.depts[dp], n=TASKS.filter(t=>t.n.dept===dp).length, ov=overrides(t=>t.n.dept===dp,['sel','pur']);
      return `<tr><td class="nm">${esc(dp)}</td><td class="num">${n}</td>
        <td><input class="mini-in" value="${esc(x.gl)}" aria-label="GL code for ${esc(dp)}" onchange="setDef('depts','${dp}','gl',this.value.trim())"></td>
        <td>${sel('depts',dp,'sel',['Org','Contractor'])}</td><td>${sel('depts',dp,'pur',['Org','Contractor'])}</td>
        <td class="num ovr${ov?' has':''}">${ov?`<button type="button" class="ovr-n" onclick="openOvr('depts','${dp}')">${ov}</button>`:ov}</td></tr>`; }).join('')}
    </tbody></table>`;
  }
  V.innerHTML=`<div class="ov">
    <header class="art-sec-hdr"><div class="art-sec-hdr-l"><h2 class="art-sec-title">Trades & Departments</h2>
      <p class="art-sec-desc">${by==='trade'?'Set who does each trade’s work, how it’s priced and how long it takes.':'Set who picks and buys the products in each Department, and its GL code.'} Every task follows these unless you change it in Pricing.</p></div></header>
    <div class="sec-tools"><div class="pb-seg"><button class="${by==='trade'?'active':''}" onclick="L.tr='trade';renderBook()">By trade <i>${TRADES2.length}</i></button><button class="${by==='dept'?'active':''}" onclick="L.tr='dept';renderBook()">By Department <i>${DEPTS.length}</i></button></div>
</div>
    <div style="overflow:auto">${table}</div>
    ${by==='trade'?`<p class="tt-note">Pick each trade’s default contractor from the ones assigned to ${esc(b.market)}. Tasks with no trade fall back to General Contractor. Overrides counts the tasks set differently.</p>`:''}
  </div>`;
}
function setDef(scope,name,k,v){
  const b=BOOKS.find(x=>x.id===L.book), old=bookData(b)[scope][name][k]; bookData(b)[scope][name][k]=v; markEdited(b); renderTrades(b,$('vBook'));
  const fmtV=x=>x===true?'Yes':x===false?'No':k==='setup'?(SRC_LBL[x]||x):k==='dur'?x+(x===1?' day':' days'):x, lbl={setup:'Price source',dur:'Duration',cost:'Cost',bidReq:'Bid required',perf:'Performed by',sel:'Selected by',pur:'Purchased by',gl:'GL code'}[k];
  const inScope=TASKS.filter(t=>scope==='trades'?t.n.trade===name:t.n.dept===name);
  const lines=inScope.slice(0,4).map(t=>({dept:t.n.dept, code:tcode(t), name:`${t.verb} ${t.n.noun.toLowerCase()}`, txt:`${lbl} ${fmtV(old)} \u2192 ${fmtV(v)}`}));
  logChange(b, `Changed ${name} ${lbl.toLowerCase()} to ${fmtV(v)}`, `${inScope.length} tasks`, lines);
  const what={setup:'setup',dur:'typical duration',cost:'cost (blended or split)',bidReq:'bid required',perf:'performed by',sel:'selected by',pur:'purchased by',gl:'GL code'}[k];
  toast(`${name}: ${what} updated for every task that doesn't override it`);
}
function setCo(t,v){ const b=BOOKS.find(x=>x.id===L.book), tr=bookData(b).trades[t]; tr.cos=v?[v]:[]; markEdited(b); syncChk(b);
  logChange(b, v?`Set ${t} contractor to ${v}`:`Removed the ${t} contractor`, `${TASKS.filter(x=>x.n.trade===t).length} tasks`, []);
  renderTrades(b,$('vBook')); toast(v?`${v} now gets ${t} work from this cost book`:`${t} has no contractor in this cost book`); }
function setTrade(t,k,v){ setDef('trades',t,k,v); }
function markEdited(b){ b.edited='Nov 24, 2026'; b.by='Q. Hoang'; b.time=nowTime(); if(b.status==='pub'){ b.draft=nextV(b.live); b.status='prog'; showView(); toast(`Started ${b.draft}. Scopes keep using ${b.live} until you publish.`); } }

/* ── Pricing ── */
/* Money cells are editable right in the table. Clicking an input doesn't open the side panel. */
const pin=(key,k,v,pre)=>`<label class="pr-in" onclick="event.stopPropagation()">${pre?`<span class="muted">${pre}</span>`:''}<b>$</b><input type="text" inputmode="decimal" value="${v==null?'':Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}" aria-label="${k}" size="${Math.max(3,String(v==null?'':Number(v).toLocaleString('en-US',{minimumFractionDigits:2})).length)}" onkeydown="if(event.key==='Enter')this.blur()" onchange="prCell('${key}','${k}',this.value)"></label>`;
function cellsEdit(e,key){
  if(e.setup==='None') return ['—','—','—'];
  if(e.setup==='Bid') return [pin(key,'target',e.target,'target'), pin(key,'ceiling',e.ceiling,'ceiling'), '?'];
  if(isAllow(e.setup)) return [pin(key,'labor',e.labor), pin(key,'allowance',e.allowance,e.setup==='Budget'?'budget':'allow.'), fmt(round2((e.labor||0)+e.allowance))];
  if(e.cost==='Blended') return ['<span class="muted">blended</span>','', pin(key,'rate',e.rate)];
  return [pin(key,'labor',e.labor), pin(key,'mat',e.mat), fmt(e.rate)];
}
function prCell(key,k,v){ const b=BOOKS.find(x=>x.id===L.book), a=bookData(b).tasks[key], t=TASKS.find(x=>x.key===key), n=parseFloat(String(v).replace(/[^0-9.\-]/g,'')); if(isNaN(n)) return;
  if(k==='rate'){ const tot=(a.labor||0)+(a.mat||0)||1, r=n/tot; a.labor=round2((a.labor||0)*r); a.mat=round2((a.mat||0)*r); } else a[k]=round2(n);
  const l=bookLog(b), w=`Edited ${t.verb.toLowerCase()} ${t.n.noun.toLowerCase()}`; if(!(l[0]&&l[0].live&&l[0].what===w)) logChange(b,w,'1 task',[{dept:t.n.dept, code:tcode(t), name:`${t.verb} ${t.n.noun.toLowerCase()}`, txt:'Answer updated'}]);
  markEdited(b); syncChk(b); const sc=document.querySelector('.work-body').scrollTop; renderPricing(b,$('vBook')); document.querySelector('.work-body').scrollTop=sc; if(L.pr.key) prOpen(L.pr.key); }
function cells(e,open,rec){
  if(open) return ['—','—','—'];
  if(e.setup==='None') return ['—','—','—'];
  if(e.setup==='Bid') return [`<span class="muted">target</span> ${fmt(e.target)}`, `<span class="muted">ceiling</span> ${fmt(e.ceiling)}`, '?'];
  if(isAllow(e.setup)) return [fmt(e.labor), `${e.setup==='Budget'?'budget':'allow.'} ${fmt(e.allowance)}`, fmt(round2((e.labor||0)+e.allowance))];
  if(e.cost==='Blended') return ['<span class="muted">blended</span>','', fmt(e.rate)];
  return [fmt(e.labor), fmt(e.mat), fmt(e.rate)];
}
function renderPricing(b,V){
  const P=L.pr, d=bookData(b), q=P.q.trim().toLowerCase();
  const every=TASKS.map(t=>({t,e:eff(b,t)})), all=every.filter(x=>x.e.inBook), out=every.filter(x=>!x.e.inBook);
  const ns=d.nonstd;
  const counts={all:all.length, open:all.filter(x=>x.e.unpriced).length, changed:all.filter(x=>x.e.answered&&x.e.changed).length, ns:ns.length, add:out.length};
  const list=P.show==='ns'?[]:(P.show==='add'?out:all).filter(({t,e})=>(P.show==='all'||P.show==='add'||(P.show==='open'&&e.unpriced)||(P.show==='changed'&&e.answered&&e.changed))
    && (!q||(t.verb+' '+t.n.noun+' '+t.n.ptype).toLowerCase().includes(q)));
  const gk = P.group==='dept'?(x=>x.t.n.dept):P.group==='trade'?(x=>x.t.n.trade):(x=>x.t.n.rooms[0]==='Entire home'?'Entire home':x.t.n.rooms.length>1?'Several groups':x.t.n.rooms[0]);
  const order = P.group==='dept'?DEPTS:P.group==='trade'?TRADES2:[...ROOMS,'Several groups'];
  const groups=order.map(g=>[g,list.filter(x=>gk(x)===g)]).filter(g=>g[1].length);
  const row=({t,e})=>{ const n=t.n, add=!e.inBook, open=!e.answered||add, kb=kaiBudget(t,b.market,P.finish);
    const kbCells=()=>kb.labor==null?['—','—','—']:[`<i class="kb">${fmt(kb.labor)}</i>`,`<i class="kb">${fmt(kb.mat)}</i>`,`<i class="kb">${fmt(round2(kb.labor+kb.mat))}</i>`];
    const [lab,mat,tot]=add?['','','']:open?kbCells():e.missing?[`<i class="kb">${fmt(kb.labor)}</i>`,fmt(e.mat),fmt(round2((kb.labor||0)+(e.mat||0)))]:cellsEdit(e,t.key);
    if(add) return `<div class="pr-r is-open is-add" data-k="${t.key}"><span class="pr-n"><span>${esc(n.noun)}</span></span><span>${t.verb}</span><span class="muted">${n.unit}</span>
      <span><span class="setup is-out">Not in book</span></span><span class="pr-roles muted">${esc(n.trade)}</span><span></span><span></span><span></span><span class="m"><button class="btn-s pr-addb" type="button" onclick="prAdd('${t.key}')">Add</button></span></div>`;
    return `<div class="pr-r${open?' is-open':''}${P.key===t.key?' is-sel':''}" data-k="${t.key}" onclick="prOpen('${t.key}')">
      <span class="pr-n">${e.answered&&e.changed?'<i class="chg" title="Set differently from its trade or Department"></i>':''}<span>${esc(n.noun)}</span></span>
      <span>${t.verb}</span><span class="muted">${n.unit}</span><span>${open?'<span class="setup is-kai">Kai budget</span>':e.missing?'<span class="setup is-kai">Labor · Kai budget</span>':setupTag(e)}</span>
      <span class="pr-roles">${`${e.sel} · ${e.pur} · ${e.perf}`}</span><span class="num">${e.dur?e.dur+'d':'—'}</span>
      <span class="num m">${lab}</span><span class="num m">${mat}</span><span class="num m">${tot}</span></div>`; };
  const nsShown = (P.show==='all'||P.show==='ns') ? ns.filter(x=>!q||(x.verb+' '+x.noun).toLowerCase().includes(q)) : [];
  const nsRows = nsShown.length ? `${nsShown.map(x=>`
    <div class="pr-r is-ns${P.key===x.key?' is-sel':''}" data-k="${x.key}" onclick="prOpen('${x.key}')"><span class="pr-n"><span>${esc(x.noun)}</span></span><span>${x.verb}</span><span class="muted">${x.unit}</span>
      <span><span class="setup is-ns">Non-standard</span></span><span class="pr-roles">Flagged ${esc(x.from)}</span><span class="num">—</span>
      <span class="num m">${fmt(x.labor)}</span><span class="num m">${fmt(x.mat)}</span><span class="num m">${fmt(round2(x.labor+x.mat))}</span></div>`).join('')}` : '';
  V.innerHTML=`<div class="ov">
    <header class="art-sec-hdr"><div class="art-sec-hdr-l"><h2 class="art-sec-title">Pricing</h2>
      <p class="art-sec-desc">${P.show==='add'?'Kai tasks this book doesn’t use yet. Add one when your jobs need it.':'The tasks in this book and how they’re priced. Where you haven’t set a rate, scopes use Kai’s budget for the job’s finish level.'}</p></div>
      <button class="btn-s" type="button" onclick="prSet('show','${P.show==='add'?'all':'add'}')">${P.show==='add'?'Back to this book':'+ Add Kai tasks'}</button></header>
    <div class="sec-tools">
      <div class="pb-seg" role="tablist" aria-label="Show">
        <button class="${P.show==='all'?'active':''}" onclick="prSet('show','all')">In this book <i>${counts.all}</i></button>
        <button class="${P.show==='open'?'active':''}" onclick="prSet('show','open')">Kai budget <i>${counts.open}</i></button>
        <button class="${P.show==='changed'?'active':''}" onclick="prSet('show','changed')">Set differently <i>${counts.changed}</i></button>
        ${counts.ns?`<button class="${P.show==='ns'?'active':''}" onclick="prSet('show','ns')">Non-standard <i>${counts.ns}</i></button>`:''}
      </div>
      <select class="pb-sel" aria-label="Kai budget at finish level" onchange="prSet('finish',this.value)">${FINISH.map(([f])=>`<option value="${f}"${P.finish===f?' selected':''}>Kai budget · ${f}</option>`).join('')}</select>
      <select class="pb-sel" aria-label="Group by" onchange="prSet('group',this.value)">
        <option value="dept"${P.group==='dept'?' selected':''}>By Department</option><option value="trade"${P.group==='trade'?' selected':''}>By trade</option><option value="room"${P.group==='room'?' selected':''}>By group</option></select>
      <label class="pb-search"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14" stroke-linecap="round"/></svg>
        <input type="text" id="prQ" placeholder="Search a task" value="${esc(P.q)}" oninput="L.pr.q=this.value;prKeep()"></label>
      <span class="pb-tools-sp"></span><span class="pr-legend"><i></i>Set differently from its defaults</span>
    </div>
    <div class="pr"><div class="pr-hd"><span>Item</span><span>Task</span><span>Unit</span><span>Price source</span><span>Selected · Purchased · Performed</span><span>Days</span><span class="m">Labor</span><span class="m">Material</span><span class="m">Total</span></div>
      ${P.show==='add'?'':nsRows}
      ${groups.length?groups.map(([g,xs])=>`<div class="pr-g">${esc(g)}<span>${xs.length} tasks</span></div>${xs.map(row).join('')}`).join(''):(nsRows?'':'<div class="pr-more">No tasks match.</div>')}
    </div></div>`;
}
function prAdd(key){ const b=BOOKS.find(x=>x.id===L.book), a=bookData(b).tasks[key], t=TASKS.find(x=>x.key===key); a.inBook=true; a.answered=false; markEdited(b); syncChk(b); renderPricing(b,$('vBook')); toast(`${t.verb} ${t.n.noun.toLowerCase()} added. Set its price when you’re ready.`); }
function prSet(k,v){ L.pr[k]=v; renderPricing(BOOKS.find(x=>x.id===L.book),$('vBook')); }
function prKeep(){ const pos=$('prQ').selectionStart; prSet('q',L.pr.q); const i=$('prQ'); i.focus(); i.setSelectionRange(pos,pos); }
function prOpen(key){
  L.pr.key=key; document.querySelectorAll('.pr-r.is-sel').forEach(e=>e.classList.remove('is-sel'));
  const r=document.querySelector(`.pr-r[data-k="${key}"]`); if(r){ r.classList.add('is-sel'); r.scrollIntoView({block:'nearest'}); }
  renderPrPanel(); openPane();
}

/* ── The task panel: Task (shared) → Option (this verb) → line items ── */
function renderPrPanel(){
  const b=BOOKS.find(x=>x.id===L.book), d=bookData(b);
  if(L.pr.key.startsWith('ns:')) return renderNsPanel(b,d);
  const t=TASKS.find(x=>x.key===L.pr.key), n=t.n, a=d.tasks[t.key], tr=d.trades[n.trade], dp=d.depts[n.dept], nm=d.nouns[n.i], e=eff(b,t);
  const hd=`<div class="side-hd"><div><div class="side-eb">${esc(n.dept)} · ${esc(n.trade)}</div><div class="side-t">${esc(t.verb)} ${esc(n.noun.toLowerCase())}</div>
      <div class="side-s">${n.unit} · Measured by ${esc(n.measure)} · Product type: ${esc(n.ptype)}</div></div><button class="side-x" type="button" aria-label="Close" onclick="closeSide()">${XSV}</button></div>`;
  const taskSec=`<div class="side-sec is-task"><span class="side-h">Item · ${esc(n.noun)} <em>Shared by all ${n.verbs.length} of its tasks and every group</em></span>
      <div class="pf-row"><div class="pf"><span class="pf-l">GL code</span><input class="pf-in" value="${esc(e.gl)}" onchange="prNoun('gl',this.value.trim())"></div>
        <div class="pf"><span class="pf-l">Department · Trade</span><span class="v" style="font-size:13px;padding-top:9px">${esc(n.dept)} · ${esc(n.trade)}</span></div></div>
      ${e.glOwn?`<span class="inh">Set here · ${esc(n.dept)} default is <b>${esc(dp.gl)}</b> · <button class="link" type="button" onclick="prNoun('gl','')">Use default</button></span>`:''}</div>`;
  if(!a.answered){
    const kb=kaiBudget(t,b.market,L.pr.finish);
    $('side').innerHTML=hd+`<div class="side-b"><div class="side-sec"><div class="kai-box"><b style="font-weight:500">Using Kai’s budget</b>
      <span>${kb.labor==null?'No price needed.':`<b style="font-weight:500">${fmt(kb.labor)}</b> labor + <b style="font-weight:500">${fmt(kb.mat)}</b> material per ${n.unit}`} · ${esc(L.pr.finish)} finish, from ${esc(b.market)} market data. Scopes use the job’s own finish level.</span>
      <div><button class="btn-s is-ink" type="button" onclick="prAnswer()">Set your own rate</button></div></div></div>${taskSec}</div>`; return; }
  const inh=(k,src,label)=> a.ov[k]!==undefined?`<span class="inh">Set here · ${esc(label)} default is <b>${src[k]===true?'Yes':src[k]===false?'No':src[k]}</b> · <button class="link" type="button" onclick="prReset('${k}')">Use default</button></span>`:`<span class="inh">From ${esc(label)}</span>`;
  const seg=(k,opts,cur)=>`<div class="seg3" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.map(o=>`<button type="button" class="${cur===o?'on':''}" onclick="prOv('${k}','${o}')">${k==='setup'?SRC_SHORT[o]:o==='None'?'Document':o}</button>`).join('')}</div>`;
  const money=(k,v,suf)=>`<div class="pf-money"><b>$</b><input type="text" inputmode="decimal" value="${v==null?'':Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}" onchange="prNum('${k}',this.value)"><i>/${suf||n.unit}</i></div>`;
  const pct=(k,v)=>`<div class="pf-money"><input type="text" inputmode="decimal" value="${v}" style="padding-left:10px" onchange="prNum('${k}',this.value,true)"><i>%</i></div>`;
  const chips=(k,all,on)=>`<div class="copy-chips">${all.map(x=>{ const o=on.includes(x); return `<button type="button" class="cchip${o?' on':''}" onclick="prToggle('${k}','${x}')">${x}${o?CX:CP}</button>`; }).join('')}</div>`;
  let rates='';
  if(e.setup==='Fixed') rates = e.cost==='Blended'
    ? `<div class="pf"><span class="pf-l">Blended rate</span>${money('rate',e.rate)}</div>`
    : `<div class="pf-row"><div class="pf"><span class="pf-l">Labor</span>${money('labor',a.labor)}</div><div class="pf"><span class="pf-l">Material</span>${money('mat',a.mat)}</div></div>`;
  if(e.setup==='Budget') rates=`<div class="pf-row"><div class="pf"><span class="pf-l">Material budget (fixed)</span>${money('allowance',e.allowance)}</div><div class="pf"><span class="pf-l">Labor (fixed)</span>${money('labor',a.labor)}</div></div>
    <span class="inh">The contractor buys within this budget. It’s a fixed amount, so their actual costs stay private. In Shop, Kai recommends products that fit.</span>`;
  else if(isAllow(e.setup)) rates=`<div class="pf-row"><div class="pf"><span class="pf-l">Material allowance</span>${money('allowance',e.allowance)}</div><div class="pf"><span class="pf-l">Labor (fixed)</span>${money('labor',a.labor)}</div></div>
    <div class="pf"><span class="pf-l">Thresholds before approval ${ti(TIP.thresh)}</span><div class="pf-row">${pct('lo',e.lo)}${pct('hi',e.hi)}</div></div>
    <span class="inh">Within ${e.lo}% to +${e.hi}% of the allowance is fine; outside it needs approval. Settled against receipts. In Shop, Kai recommends products that fit.</span>`;
  if(e.setup==='Bid') rates=`<div class="pf"><span class="pf-l">Bid required</span>${seg('bidReq',['Yes','No'],e.bidReq?'Yes':'No').replace(/prOv\('bidReq','(Yes|No)'\)/g,(m,v)=>`prOv('bidReq',${v==='Yes'})`)}${inh('bidReq',tr,n.trade)}</div>
      <div class="pf-row"><div class="pf"><span class="pf-l">Target</span>${money('target',e.target)}</div><div class="pf"><span class="pf-l">Ceiling</span>${money('ceiling',e.ceiling)}</div></div>
    <div class="pf"><span class="pf-l">Ask the contractor for</span>${chips('ask',ASK_FOR,e.ask)}</div>
    <span class="inh">Results land on the scope task. The awarded price fills it${e.cost==='Split'?', labor and material separately':''}.</span>`;
  if(e.setup==='None') rates='';
  const rsel=(k)=>`<select class="mini-sel" onchange="prOv('${k}',this.value)">${['Org','Contractor'].map(o=>`<option${e[k]===o?' selected':''}>${o}</option>`).join('')}</select>`;
  const A=bookData(b).tasks[t.key], SUB_RULES=['Same product type, within 10% of price','Same brand, any size or finish','Any in-stock equivalent'];
  const lines=[
    {kind:'Product', prod:true, name:A.outside?'Bought outside Kai':e.product?n.ptype:'No product yet', pick:e.product&&!A.outside, cost:e.cost==='Split'||isAllow(e.setup)?(isAllow(e.setup)?'allowance':fmt(e.mat)):''},
    {kind:'Labor', name:`${t.verb} ${n.noun.toLowerCase()}`, pick:false, cost:e.cost==='Split'||isAllow(e.setup)?fmt(e.labor):''},
  ];
  if(t.verb==='Replace') lines.push({kind:'Labor', name:`Haul away old ${n.noun.toLowerCase()}`, pick:false, cost:''});
  $('side').innerHTML=hd+`<div class="side-b">
    ${taskSec}
    <div class="side-sec"><span class="side-h">${esc(t.verb)} · this option</span>
      <div class="pf"><span class="pf-l">Price source ${ti(TIP.setup)}</span>${seg('setup',['Fixed','Budget','Allowance','Bid','None'],e.setup)}${inh('setup',tr,n.trade)}${e.setup==='None'?'<span class="inh">Captures photos and notes only. No price.</span>':''}</div>
      ${e.setup!=='None'?`<div class="pf"><span class="pf-l">Cost</span>${seg('cost',['Blended','Split'],e.cost)}${inh('cost',tr,n.trade)}</div>`:''}
      ${rates}</div>
    <div class="side-sec"><span class="side-h">Roles ${ti(TIP.roles)}</span>
      <div class="pf-row" style="grid-template-columns:repeat(3,1fr)"><div class="pf"><span class="pf-l">Selected by</span>${rsel('sel')}</div><div class="pf"><span class="pf-l">Purchased by</span>${rsel('pur')}</div><div class="pf"><span class="pf-l">Performed by</span>${rsel('perf')}</div></div>
      <span class="inh">${['sel','pur','perf'].some(k=>a.ov[k]!==undefined)?`Set here · <button class="link" type="button" onclick="prReset('sel');prReset('pur');prReset('perf')">Use defaults</button>`:`Selected and purchased from ${esc(n.dept)} · performed from ${esc(n.trade)}`}</span></div>
    <div class="side-sec"><span class="side-h">What the contractor sees ${ti(TIP.sees)}</span>${chips('sees',e.setup==='Budget'?SEES.map(x=>x==='Allowance amount'?'Material budget':x):SEES,e.sees)}
      <span class="inh">Goes to the contractor in the Scope of Work${e.setup==='Bid'?' and the bid request':''}.</span></div>
    <div class="side-sec"><span class="side-h">Directions · this option</span>
      <div class="pf"><textarea class="pf-ta" placeholder="How to do this task" onchange="prNote('opt','directions',this.value)">${esc(a.directions||'')}</textarea><span class="inh">Shows on the Scope of Work.</span></div></div>
    <div class="side-sec"><span class="side-h">Timing ${ti(TIP.timing)}</span><div class="pf"><span class="pf-l">Typical duration</span>
      <select class="mini-sel" style="width:140px" onchange="prDur(this.value)"><option value="">Not set</option>${[1,2,3,4,5,7,9,10,14].map(x=>`<option value="${x}"${e.dur===x?' selected':''}>${x} ${x===1?'day':'days'}</option>`).join('')}</select></div>
      <span class="inh">Each scope sets this task’s start and completion dates from it.</span></div>
    <div class="side-sec"><span class="side-h">Product shelf · line items ${ti(TIP.shelf)}</span>
      <div class="li">${lines.map(l=>`<div class="li-r"><span class="li-k">${l.kind}</span><span class="li-n${l.prod&&!e.product&&!A.outside?' is-gap':''}">${esc(l.name)}${l.pick?'<span class="tpick">Kai pick</span>':''}</span><span class="li-c">${l.cost}</span>
        ${l.prod?`<div class="li-sub">${A.outside?'':`<label class="li-ck"><input type="checkbox"${A.subs?' checked':''} onchange="prLine('subs',this.checked)">Allow substitutes</label>
          ${A.subs?`<select class="mini-sel li-rule" aria-label="Substitute rule" onchange="prLine('subRule',this.value)">${SUB_RULES.map(r=>`<option${(A.subRule||SUB_RULES[0])===r?' selected':''}>${r}</option>`).join('')}</select>`:''}`}
          <label class="li-ck"><input type="checkbox"${A.outside?' checked':''} onchange="prLine('outside',this.checked)">Bought outside Kai</label></div>`:''}</div>`).join('')}</div>
      <span class="inh">${e.product||A.outside?'':'<button class="link" type="button" onclick="bookTab(\'shop\')">Pick a default product in Shop</button> · '}${A.subs&&!A.outside?'Substitutes follow the rule when the product is out of stock. ':''}${A.outside?'No product on the scope. The org buys it another way. ':''}${e.cost==='Split'?'Split: labor and material priced as separate line items.':'Blended: one price for the whole option.'}</span></div>

  </div>`;
}
function notes(scope, int, con, hint){
  return `<div class="pf-row"><div class="pf"><span class="pf-l">Internal note</span><textarea class="pf-ta" placeholder="Only your team sees this" onchange="prNote('${scope}','noteInt',this.value)">${esc(int||'')}</textarea></div>
    <div class="pf"><span class="pf-l">Contractor note</span><textarea class="pf-ta" placeholder="Shows on the Scope of Work" onchange="prNote('${scope}','noteCon',this.value)">${esc(con||'')}</textarea></div></div>${hint?`<span class="inh">${hint}</span>`:''}`;
}
function renderNsPanel(b,d){
  const x=d.nonstd.find(y=>y.key===L.pr.key);
  $('side').innerHTML=`<div class="side-hd"><div><div class="side-eb">Non-standard · ${esc(x.dept)} · ${esc(x.trade)}</div><div class="side-t">${esc(x.verb)} ${esc(x.noun.toLowerCase())}</div>
      <div class="side-s">Not a Kai task</div></div><button class="side-x" type="button" aria-label="Close" onclick="closeSide()">${XSV}</button></div>
    <div class="side-b"><div class="side-sec"><div class="kai-box" style="border-color:var(--error);background:#FBEDEB">
      <span>Flagged in review at <b style="font-weight:500">${esc(x.from)}</b>. Someone said ${esc(x.said)} and it didn't match a Kai task.</span>
      <span>Closest match: <b style="font-weight:500">${esc(x.near)}</b></span>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-s is-ink" type="button" onclick="nsResolve('match')">Match to ${esc(x.near)}</button><button class="btn-s" type="button" onclick="nsResolve('keep')">Keep as non-standard</button></div></div></div>
      <div class="side-sec"><span class="side-h">As captured</span><div class="kv"><span class="k">Unit</span><span>${x.unit}</span><span class="k">Labor</span><span>${fmt(x.labor)}</span><span class="k">Material</span><span>${fmt(x.mat)}</span></div></div></div>`;
}
function nsResolve(how){
  const b=BOOKS.find(x=>x.id===L.book), d=bookData(b), i=d.nonstd.findIndex(y=>y.key===L.pr.key), x=d.nonstd[i];
  if(how==='match'){ d.nonstd.splice(i,1); toast(`Matched to ${x.near}. Its rate now lives on that task.`); }
  else { x.kept=true; d.nonstd.splice(i,1); toast(`${x.verb} ${x.noun.toLowerCase()} kept as non-standard in this book`); }
  logChange(b, how==='match'?`${x.verb} ${x.noun.toLowerCase()} matched to ${x.near}`:`${x.verb} ${x.noun.toLowerCase()} kept as non-standard`); markEdited(b); closeSide(); renderPricing(b,$('vBook'));
}
function prLine(k,v){ const b=BOOKS.find(x=>x.id===L.book), a=bookData(b).tasks[L.pr.key]; a[k]=v; afterPr(); }
function afterPr(){ const b=BOOKS.find(x=>x.id===L.book); const t=TASKS.find(x=>x.key===L.pr.key); if(t){ const l=bookLog(b), w=`Edited ${t.verb.toLowerCase()} ${t.n.noun.toLowerCase()}`; if(!(l[0]&&l[0].live&&l[0].what===w)) logChange(b,w,'1 task',[{dept:t.n.dept, code:tcode(t), name:`${t.verb} ${t.n.noun.toLowerCase()}`, txt:'Answer updated'}]); } markEdited(b); syncChk(b); renderPricing(b,$('vBook')); prOpen(L.pr.key); }
function prOv(k,v){ const b=BOOKS.find(x=>x.id===L.book), t=TASKS.find(x=>x.key===L.pr.key), d=bookData(b), a=d.tasks[t.key];
  const src = (k==='sel'||k==='pur') ? d.depts[t.n.dept] : d.trades[t.n.trade];
  if(src[k]===v) delete a.ov[k]; else a.ov[k]=v; afterPr(); }
function prReset(k){ const b=BOOKS.find(x=>x.id===L.book); delete bookData(b).tasks[L.pr.key].ov[k]; afterPr(); }
function prNum(k,v,isPct){ const b=BOOKS.find(x=>x.id===L.book), a=bookData(b).tasks[L.pr.key], n=parseFloat(String(v).replace(/[^0-9.\-]/g,'')); if(isNaN(n)) return;
  if(k==='rate'){ const tot=(a.labor||0)+(a.mat||0)||1, r=n/tot; a.labor=round2((a.labor||0)*r); a.mat=round2((a.mat||0)*r); }
  else a[k]= isPct ? n : round2(n); afterPr(); }
function prToggle(k,x){ const b=BOOKS.find(y=>y.id===L.book), t=TASKS.find(y=>y.key===L.pr.key), a=bookData(b).tasks[t.key], cur=[...eff(b,t)[k]];
  a[k] = cur.includes(x) ? cur.filter(y=>y!==x) : [...cur,x]; afterPr(); }
function prNote(scope,k,v){ const b=BOOKS.find(x=>x.id===L.book), d=bookData(b), t=TASKS.find(x=>x.key===L.pr.key);
  (scope==='noun'?d.nouns[t.n.i]:d.tasks[t.key])[k]=v; markEdited(b); toast('Directions saved'); }
function prNoun(k,v){ const b=BOOKS.find(x=>x.id===L.book), d=bookData(b), t=TASKS.find(x=>x.key===L.pr.key); d.nouns[t.n.i][k]=v||null; afterPr(); }
function prDur(v){ const b=BOOKS.find(x=>x.id===L.book), a=bookData(b).tasks[L.pr.key]; a.hasDur=!!v; if(v) a.ov.dur=+v; else delete a.ov.dur; afterPr(); }
function prAnswer(){ const b=BOOKS.find(x=>x.id===L.book), a=bookData(b).tasks[L.pr.key]; const t=TASKS.find(x=>x.key===L.pr.key), kb=kaiBudget(t,b.market,L.pr.finish); a.answered=true; a.labor=kb.labor; a.mat=kb.mat; afterPr(); toast('Started from Kai’s budget. Change it to your rate.'); }


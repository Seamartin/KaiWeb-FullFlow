/* ═══ Review matches (5.1) ═════════════════════════════════════════════
   Partner files and first scans are read line by line and matched to the
   template. Kai auto-matches what it's sure of; people decide the rest. */
const REV = {};
const tk = (noun,verb) => TASKS.find(t=>t.n.noun===noun && t.verb===verb);
const taskName = t => `${t.verb} ${t.n.noun.toLowerCase()}`;
const SRC_FILES = { 'ilm-acq':[
  {name:'3484 South Main St · first scan', kind:'First scan'},
  {name:'Wilmington_scopes_2025.xlsx', kind:'Historical scope'},
  {name:'Coastal_Turn_Q3.pdf', kind:'Historical scope'},
  {name:'Wilmington cost book 2025.xlsx', kind:'Cost book'} ]};
/* The lines Kai wasn't sure about. f = index into the book's files. */
const REV_SEED = [
  {type:'look', f:1, raw:'R&R fridge, SS 25 cu ft', unit:'EA', price:1310, sug:['Refrigerator','Replace'], conf:78, alts:[['Refrigerator','Install new']], why:'“R&R” usually means remove and replace.'},
  {type:'look', f:2, raw:'LVP throughout – main level', unit:'SF', price:4.65, sug:['Flooring','Install new'], conf:71, alts:[['Flooring','Replace'],['Tile floor','Install new']], why:'No old flooring was mentioned, so Kai read it as new.'},
  {type:'look', f:1, raw:'Swap vanity top', unit:'EA', price:385, sug:['Countertop','Replace'], conf:64, alts:[['Vanity','Replace']], why:'“Vanity top” could be the countertop or the whole vanity.'},
  {type:'look', f:0, raw:'Fix running toilet', unit:'EA', price:145, sug:['Toilet','Repair'], conf:74, alts:[['Toilet','Replace']], why:'“Fix” reads as a repair.'},
  {type:'look', f:2, raw:'Kitchen lights', unit:'EA', price:145, sug:['Pendant','Replace'], conf:58, alts:[['Ceiling light','Replace']], why:'Kitchens have both pendants and ceiling lights.'},
  {type:'look', f:1, raw:'Patch & paint walls', unit:'SF', price:1.65, sug:['Interior paint','Repair'], conf:66, alts:[['Drywall','Repair']], why:'This could be drywall work, painting or both.'},
  {type:'conflict', sug:['Dishwasher','Replace'], unit:'EA', srcs:[{f:1, raw:'Replace dishwasher', price:640},{f:3, raw:'DW replacement – std', price:705}]},
  {type:'conflict', sug:['Ceiling fan','Replace'], unit:'EA', srcs:[{f:2, raw:'Replace ceiling fan w/ light', price:210},{f:3, raw:'Ceiling fan R&R', price:248}]},
  {type:'unit', f:3, raw:'Carpet – $2.10 / SF', unit:'SF', price:2.10, sug:['Carpet','Replace'], to:'SY', conv:18.90, why:'The template prices carpet by the square yard. 9 SF = 1 SY.'},
  {type:'none', f:1, raw:'Gutter cleaning', unit:'EA', price:175},
  {type:'none', f:2, raw:'Pressure wash driveway', unit:'SF', price:0.35},
  {type:'none', f:3, raw:'Dumpster – 20 yd', unit:'EA', price:485},
  {type:'none', f:0, raw:'Pest treatment – initial', unit:'EA', price:150},
];
const RAW_VARIANTS = [t=>taskName(t), t=>`${t.verb==='Replace'?'R&R':t.verb} ${t.n.noun.toLowerCase()}`, t=>`${t.n.noun} – ${t.verb.toLowerCase()}`];
function revData(b){
  if(REV[b.id]) return REV[b.id];
  const files = SRC_FILES[b.id] || (b.files||[]).map(f=>({name:f.name, kind:f.kind}));
  const nf = Math.max(1,files.length);
  const lines = REV_SEED.map((x,i)=>({...x, id:'r'+i, f:x.f!=null? x.f%nf : null, srcs:x.srcs?x.srcs.map(s=>({...s, f:s.f%nf})):null, res:null}));
  const okN = b.id==='ilm-acq' ? 186 : Math.min(196, 140+nf*16);
  const used = new Set(lines.filter(l=>l.sug).map(l=>tk(...l.sug)?.key));
  const pool = TASKS.filter(t=>!used.has(t.key));
  const ok = pool.slice(0,okN).map((t,i)=>{ const r=kaiRec(t,b.market)||{}; return {id:'m'+i, type:'ok', f:i%nf, raw:RAW_VARIANTS[i%3](t), unit:t.n.unit, price:round2((r.labor||0)+(r.mat||0)), key:t.key}; });
  return (REV[b.id]={files, lines, ok, tab:'look', q:''});
}
const revOpen = R => R.lines.filter(l=>!l.res);
function revCounts(R){ const o=revOpen(R); return { look:R.lines.filter(l=>l.type!=='none').length, lookOpen:o.filter(l=>l.type!=='none').length, none:R.lines.filter(l=>l.type==='none').length, noneOpen:o.filter(l=>l.type==='none').length, open:o.length, ok:R.ok.length }; }
function syncMatch(b){ const R=revData(b), c=revCounts(R); b.match={ok:c.ok+R.lines.filter(l=>l.res&&l.res.how!=='skip'&&l.res.how!=='ns').length, review:c.lookOpen, none:c.noneOpen}; }

function renderReview(b,V){
  if(b.reading) return renderReading(b,V);
  const R=revData(b), c=revCounts(R), tot=R.lines.length, done=tot-c.open, F=i=>R.files[i]||{name:'',kind:''};
  const src=(l)=>`<div class="rv-src"><span class="rv-raw">“${esc(l.raw)}”</span><span class="rv-meta">${fmt(l.price)} /${l.unit} · <span data-tip="${esc(F(l.f).name)}">${esc(F(l.f).kind)}</span></span></div>`;
  const taskOpt=(sel)=>TASKS.map(t=>`<option value="${t.key}"${t.key===sel?' selected':''}>${esc(taskName(t))} · ${esc(t.n.dept)}</option>`).join('');
  const resLine=l=>{ const r=l.res, t=r.key&&TASKS.find(x=>x.key===r.key);
    const txt = r.how==='match' ? `Matched to <b>${esc(taskName(t))}</b>${r.price!=null?` at ${fmt(r.price)} /${t.n.unit}`:''}`
              : r.how==='ns' ? 'Kept as a non-standard task' : 'Skipped. It won’t be in the cost book';
    return `<div class="rv-done"><svg viewBox="0 0 12 12"><path d="M2.5 6.5 5 9l4.5-6"/></svg><span>${txt}</span><button class="link" type="button" onclick="revUndo('${b.id}','${l.id}')">Undo</button></div>`; };
  const row=l=>{
    let body;
    if(l.type==='look'){ const t=tk(...l.sug);
      body=`${src(l)}<div class="rv-arrow">→</div>
        <div class="rv-kai"><span class="rv-k">Kai’s match</span>
          <select class="mini-sel rv-sel" id="sel-${l.id}" aria-label="Task">${taskOpt(t.key)}</select>
          <span class="rv-why">${esc(l.why)}${l.alts.length?` Could also be ${l.alts.map(a=>`<button class="link" type="button" onclick="$('sel-${l.id}').value='${tk(...a).key}'">${esc(taskName(tk(...a)))}</button>`).join(' or ')}.`:''}</span></div>
        <div class="rv-acts"><button class="btn-s is-ink" type="button" onclick="revMatch('${b.id}','${l.id}')">Use this match</button>
          <button class="btn-s rv-ns" type="button" onclick="revNS('${b.id}','${l.id}')">Add as non-standard task</button>
          <span class="rv-qs"><button class="rv-q" type="button" onclick="revSkip('${b.id}','${l.id}')">Skip</button></span></div>`;
    } else if(l.type==='conflict'){ const t=tk(...l.sug);
      body=`<div class="rv-src"><span class="rv-raw">${l.srcs.length} files price <b>${esc(taskName(t))}</b> differently</span><span class="rv-meta">Pick the rate this cost book should use.</span></div><div class="rv-arrow">→</div>
        <div class="rv-kai rv-pick">${l.srcs.map((s,i)=>`<label class="rv-opt"><input type="radio" name="pk-${l.id}" value="${i}"${i===0?' checked':''}><span><b>${fmt(s.price)} /${l.unit}</b><i>“${esc(s.raw)}” · ${esc(F(s.f).name)}</i></span></label>`).join('')}</div>
        <div class="rv-acts"><button class="btn-s is-ink" type="button" onclick="revPick('${b.id}','${l.id}')">Use this rate</button></div>`;
    } else if(l.type==='unit'){ const t=tk(...l.sug);
      body=`${src(l)}<div class="rv-arrow">→</div>
        <div class="rv-kai"><span class="rv-k">Kai’s match <span class="rv-conf is-unit">Different unit</span></span><span class="rv-task">${esc(taskName(t))}</span>
          <span class="rv-why">${esc(l.why)} <b>${fmt(l.price)} /${l.unit}</b> becomes <b>${fmt(l.conv)} /${l.to}</b>.</span></div>
        <div class="rv-acts"><button class="btn-s is-ink" type="button" onclick="revUnit('${b.id}','${l.id}')">Convert and use</button><span class="rv-qs"><button class="rv-q" type="button" onclick="revSkip('${b.id}','${l.id}')">Skip</button></span></div>`;
    } else {
      body=`${src(l)}<div class="rv-arrow">→</div>
        <div class="rv-kai"><span class="rv-k">No match on the template</span>
          <select class="mini-sel rv-sel" id="sel-${l.id}" aria-label="Match to a task"><option value="">Pick the task it should be…</option>${taskOpt('')}</select></div>
        <div class="rv-acts"><button class="btn-s is-ink" type="button" onclick="revMatch('${b.id}','${l.id}')">Match</button>
          <button class="btn-s rv-ns" type="button" onclick="revNS('${b.id}','${l.id}')">Add as non-standard task</button>
          <span class="rv-qs"><button class="rv-q" type="button" onclick="revSkip('${b.id}','${l.id}')">Skip</button></span></div>`;
    }
    return `<div class="rv-r${l.res?' is-done':''}" id="row-${l.id}">${l.res?`${l.type==='conflict'?`<div class="rv-src"><span class="rv-raw">${l.srcs.length} files priced this differently</span></div>`:src(l)}${resLine(l)}`:body}</div>`;
  };
  let list;
  if(R.tab==='ok'){
    const q=R.q.trim().toLowerCase(), shown=R.ok.filter(x=>!q||(x.raw+' '+taskName(TASKS.find(t=>t.key===x.key))).toLowerCase().includes(q));
    list=`<div class="rv-tools"><label class="pb-search"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14" stroke-linecap="round"/></svg>
      <input type="text" id="rvQ" placeholder="Search matched lines" value="${esc(R.q)}" oninput="REV['${b.id}'].q=this.value;renderReviewKeep()"></label><span class="tt-note" style="margin:0">Kai was sure about these. Spot-check any you like.</span></div>
      <div class="rv-ok"><div class="rv-ok-h"><span>What the file says</span><span>Matched to</span><span>Rate</span><span>From</span><span></span></div>
      ${shown.slice(0,60).map(x=>{ const t=TASKS.find(y=>y.key===x.key); return `<div class="rv-ok-r"><span>“${esc(x.raw)}”</span><span>${esc(taskName(t))}<i>${esc(t.n.dept)}</i></span><span>${fmt(x.price)} /${x.unit}</span><span class="muted">${esc(F(x.f).name)}</span>
        <span><select class="mini-sel" aria-label="Change match" onchange="revRematch('${b.id}','${x.id}',this.value)"><option value="">Change…</option>${taskOpt('')}</select></span></div>`; }).join('')}
      ${shown.length>60?`<div class="rv-more">Showing 60 of ${shown.length}. Search to find a line.</div>`:''}</div>`;
  } else {
    const ls=R.lines.filter(l=>R.tab==='none'?l.type==='none':l.type!=='none');
    list=`<div class="rv-list">${ls.map(row).join('')}</div>`;
  }
  V.innerHTML=`<div class="ov">
    <header class="art-sec-hdr"><div class="art-sec-hdr-l"><h2 class="art-sec-title">Review matches</h2>
      <p class="art-sec-desc">Kai matched ${c.ok} lines from your ${R.files.length===1?'file':R.files.length+' files'}. Check the ${tot} it wasn’t sure about.</p></div>
      <div class="rv-prog"><div class="rv-prog-l"><b>${done} of ${tot} decided</b></div><div class="bar${c.open?' is-build':' is-done'}"><i style="width:${Math.round(done/tot*100)}%"></i></div></div></header>
    <div class="sec-tools"><div class="pb-seg">
      <button class="${R.tab==='look'?'active':''}" onclick="revTab('${b.id}','look')">Needs a look <i>${c.lookOpen}</i></button>
      <button class="${R.tab==='none'?'active':''}" onclick="revTab('${b.id}','none')">No match <i>${c.noneOpen}</i></button>
      <button class="${R.tab==='ok'?'active':''}" onclick="revTab('${b.id}','ok')">Matched <i>${c.ok}</i></button></div>
      <span class="pb-tools-sp"></span>
      ${R.tab==='look'&&c.lookOpen>1?`<button class="rv-all" type="button" onclick="revAcceptAll('${b.id}')">Accept all ${c.lookOpen} suggestions</button>`:''}</div>
    ${list}
    <div class="rv-srcfiles"><span class="k">Source files</span>${R.files.map((f,i)=>`<span class="rv-sf">${esc(f.name)}<i>${esc(f.kind)} · ${R.ok.filter(x=>x.f===i).length+R.lines.filter(l=>l.f===i).length} lines</i></span>`).join('')}</div>
  </div>`;
}
function renderReviewKeep(){ const i=$('rvQ'), p=i.selectionStart; renderBook(); const j=$('rvQ'); j.focus(); j.setSelectionRange(p,p); }
function renderReading(b,V){
  const R=revData(b);
  V.innerHTML=`<div class="ov"><header class="art-sec-hdr"><div class="art-sec-hdr-l"><h2 class="art-sec-title">Reading your files</h2>
    <p class="art-sec-desc">Kai is pulling each line out of your files and matching it to one of Kai’s tasks. This usually takes a minute. You can leave and come back.</p></div></header>
    <div class="card rd">${R.files.map((f,i)=>`<div class="rd-r"><svg viewBox="0 0 16 16"><path d="M4 1.5h5.5L12.5 4.5V14.5H4z"/><path d="M9.5 1.5v3h3"/></svg><span class="rd-n"><b>${esc(f.name)}</b><i>${esc(f.kind)}</i></span><span class="rd-bar"><i style="animation-delay:${i*.35}s"></i></span></div>`).join('')}
      <div class="rd-steps"><span class="on">Reading files</span><span>Finding line items</span><span>Matching to the template</span></div></div></div>`;
  const st=[...V.querySelectorAll('.rd-steps span')]; [900,1800].forEach((ms,i)=>setTimeout(()=>st[i+1]&&st[i+1].classList.add('on'),ms));
}
function revTab(id,k){ revData(BOOKS.find(b=>b.id===id)).tab=k; renderBook(); }
function revAfter(id,msg){ const b=BOOKS.find(x=>x.id===id);
  if(b.dec&&b.dec.rev){ const D=b.dec; markEditedQuiet(b); if(D.open&&Array.isArray(D[D.open])&&!D[D.open].some(y=>!y.res)) D.open=null; renderBook(); if(msg) toast(msg);
    if(!decOpen(D)) toast('Every decision is made. Finish review to open the book.'); return; }
  syncMatch(b); markEditedQuiet(b); showView(); renderBook(); if(msg) toast(msg);
  const R=revData(b), c=revCounts(R); if(!c.open) toast('Every line is decided. Finish review to set up the book.'); }
function markEditedQuiet(b){ b.edited='Nov 24, 2026'; b.by='Q. Hoang'; b.time=nowTime(); }
function revLine(id,lid){ return revData(BOOKS.find(b=>b.id===id)).lines.find(l=>l.id===lid); }
function revMatch(id,lid){ const l=revLine(id,lid), v=l.pick || (l.sug&&(tk(...l.sug)||{}).key) || ($('sel-'+lid)||{}).value; if(!v) return toast('Pick the task it should be first');
  l.res={how:'match', key:v, price:l.price}; revAfter(id); }
function revPick(id,lid){ const l=revLine(id,lid), i=+(document.querySelector(`input[name="pk-${lid}"]:checked`)||{value:0}).value;
  l.res={how:'match', key:tk(...l.sug).key, price:l.srcs[i].price}; revAfter(id); }
function revUnit(id,lid){ const l=revLine(id,lid); l.res={how:'match', key:tk(...l.sug).key, price:l.conv}; revAfter(id); }
function revNS(id,lid){ revLine(id,lid).res={how:'ns'}; revAfter(id); }
function revSkip(id,lid){ revLine(id,lid).res={how:'skip'}; revAfter(id); }
function revUndo(id,lid){ revLine(id,lid).res=null; revAfter(id); }
function revAcceptAll(id){ const R=revData(BOOKS.find(b=>b.id===id)); let n=0;
  R.lines.filter(l=>!l.res&&l.type==='look').forEach(l=>{ l.res={how:'match', key:tk(...l.sug).key, price:l.price}; n++; });
  R.lines.filter(l=>!l.res&&l.type==='unit').forEach(l=>{ l.res={how:'match', key:tk(...l.sug).key, price:l.conv}; n++; });
  R.lines.filter(l=>!l.res&&l.type==='conflict').forEach(l=>{ l.res={how:'match', key:tk(...l.sug).key, price:l.srcs[0].price}; n++; });
  revAfter(id, `${n} suggestions accepted`); }
function revRematch(id,mid,key){ if(!key) return; const R=revData(BOOKS.find(b=>b.id===id)), x=R.ok.find(y=>y.id===mid); x.key=key; renderBook(); toast(`Now matched to ${taskName(TASKS.find(t=>t.key===key))}`); }
function finishReview(id){
  const b=BOOKS.find(x=>x.id===id), R=revData(b), c=revCounts(R);
  if(c.open){ R.tab=c.lookOpen?'look':'none'; renderBook(); return toast(`${c.open} ${c.open===1?'line still needs':'lines still need'} a decision`); }
  const matched=c.ok+R.lines.filter(l=>l.res.how==='match').length, ns=R.lines.filter(l=>l.res.how==='ns');
  NONSTD[b.id]=(NONSTD[b.id]||[]).concat(ns.map((l,i)=>{ const F=R.files[l.f]||{name:'Partner file'}; return {key:'ns:r'+i, noun:l.raw.replace(/[–-].*$/,'').trim(), verb:'Install new', dept:'Exterior', trade:'Demo & Clean-out', unit:l.unit, labor:round2(l.price*.6), mat:round2(l.price*.4), from:F.name, said:`“${l.raw}”`, near:'No close match'}; }));
  delete LIB[b.id];
  b.match=null; b.reading=false;
  b.chk={trades:[0,TRADES2.length,'No contractors assigned yet'], pricing:[Math.min(matched,TASKS.length),TASKS.length], durations:[0,TASKS.length], shop:Math.min(matched,TASKS.length)};
  logChange(b, `Finished matching ${R.files.length} ${R.files.length===1?'file':'files'}`, `${matched} tasks`, []);
  b.dec=makeDec(b,'files','your files');
  L.bookTab='decide'; showView(); renderBook();
  toast(`${matched} lines matched to Kai tasks${ns.length?`, ${ns.length} kept as non-standard`:''}. Next: a few decisions.`);
}


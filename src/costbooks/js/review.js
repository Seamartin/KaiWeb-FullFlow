/* ═══ Review: only the decisions Kai can't make ══════════════════════════
   Every new book starts from Kai's defaults. Review asks only about what
   needs a person: contractors, rates that differ from Kai's, products Kai
   wasn't sure about, and tasks that aren't Kai tasks. */
function makeDec(b, kind, srcName){
  const h=k=>hash(b.id+k);
  if(kind==='update') return updDec(b, srcName);
  const used=usedTrades(b);
  const co=used.filter(t=>CONTRACTORS[t].length>1).map(t=>({id:'c-'+t, t, opts:CONTRACTORS[t], res:null}));
  const auto=used.filter(t=>CONTRACTORS[t].length===1).length;
  const priced=TASKS.filter(t=>t.verb==='Replace' && t.n.lab>20);
  const pick=(arr,n,salt)=>{ const out=[]; let i=h(salt)%arr.length; while(out.length<n && out.length<arr.length){ const x=arr[i%arr.length]; if(!out.includes(x)) out.push(x); i+=7; } return out; };
  const deltas=[.18,-.14,.22,.09];
  const rates = [] && pick(priced, 0, 'r').map((t,i)=>{ const k=kaiRec(t,b.market); const kai=round2(k.labor); return {id:'r'+i, key:t.key, kai, yours:round2(kai*(1+deltas[i])), res:null}; });
  const prods = pick(shopNouns(), 3, 'p').map((n,i)=>{ const o=options(b,n); const rank=[o[1],o[0],o[2]].map((x,j)=>({...x, why:['Kai pick · best value','Most stocked nearby','Higher grade'][j]}));
    return {id:'p'+i, noun:n.noun, ptype:n.ptype, unit:n.unit, key:(nounTask(n)||{}).key, why:(kind==='scope'?['Two products fit equally well.','Your scope named a brand Kai couldn’t find.','Your scope used a pricier product than Kai would.']:['Two products fit equally well.','Close options vary a lot in price.','Kai has little price history for this in '+b.market+'.'])[i], opts:rank, res:null}; });
  const ns = kind==='scope' ? [{id:'n0', said:'swap out the mailbox post', near:'Replace fence', res:null}] : [];
  /* More than one source: the same task priced differently. One pick per task. */
  const mx=(b.mix&&b.mix.srcs)||[], dl=[0,.16,-.12,.09,.21,-.07];
  const cf = mx.length>1 ? pick(priced, mx.length>2?4:3, 'f').map((t,i)=>{ const k=round2(kaiRec(t,b.market).labor||40);
    return {id:'f'+i, key:t.key, multi:!!b.mix.scopes, opts:mx.map((s,j)=>({lbl:s.lbl, note:s.note, price:round2(k*(1+dl[(i+j)%dl.length]))})), res:null}; }) : [];
  const ct=tk('Countertop','Replace');
  const bd = kind==='files' && ct ? [{id:'b0', key:ct.key, said:'Quartz tops – bid per job', gc:'Stone Bros', res:null}] : [];
  return {kind, src:srcName||'', auto, co, rates, cf, nt:[], prods, bd, ns, done:false};
}
/* Saving an approved scope into a book that already covers its market + job type. */
function updDec(b, srcName){
  const d=bookData(b), h=k=>hash(b.id+srcName+k);
  const pick=(arr,n,salt)=>{ const out=[]; if(!arr.length) return out; let i=h(salt)%arr.length; while(out.length<n && out.length<arr.length){ const x=arr[i%arr.length]; if(!out.includes(x)) out.push(x); i+=7; } return out; };
  const out=TASKS.filter(t=>!d.tasks[t.key].inBook), inn=TASKS.filter(t=>d.tasks[t.key].inBook && t.n.lab>20);
  const nt=pick(out,3,'n').map((t,i)=>({id:'t'+i, key:t.key, price:round2((kaiRec(t,b.market).labor||40)*1.06), res:null}));
  const cf=pick(inn,3,'u').map((t,i)=>{ const a=d.tasks[t.key], bk=round2(a.labor!=null?a.labor:(kaiRec(t,b.market).labor||40));
    return {id:'f'+i, key:t.key, upd:true, opts:[{lbl:`The book (${b.live||'v1'})`, note:'Current price', price:bk},{lbl:srcName, note:'This scope', price:round2(bk*(1+[.12,-.08,.15][i]))}], res:null}; });
  return {kind:'update', src:srcName, auto:0, co:[], rates:[], cf, nt, prods:[], ns:[], done:false};
}
const decItems = D => [...D.co, ...D.rates, ...(D.cf||[]), ...(D.nt||[]), ...D.prods, ...(D.bd||[]), ...(D.bg||[]), ...(D.mt||[]), ...(D.rc||[]), ...D.ns];
const decOpen = D => decItems(D).filter(x=>x.res==null).length;
function renderDecide(b,V){
  const D=b.dec, all=decItems(D), open=decOpen(D), done=all.length-open, T=TASKS.length;
  const undo=id=>`<button class="link" type="button" onclick="decSet('${id}',null)">Change</button>`;
  const doneRow=(id,lbl,txt)=>`<div class="dc-r is-done"><span class="dc-n">${lbl}</span><span class="dc-res"><svg viewBox="0 0 12 12"><path d="M2.5 6.5 5 9l4.5-6"/></svg>${txt}</span><span class="dc-a">${undo(id)}</span></div>`;
  const sec=(title,desc,items,row)=>items.length?`<section class="dc-sec"><header class="dc-h"><b>${title}</b><span>${desc}</span><em>${items.filter(x=>x.res==null).length?items.filter(x=>x.res==null).length+' to decide':'Done'}</em></header>${items.map(row).join('')}</section>`:'';
  const coRow=x=>x.res?doneRow(x.id,esc(x.t),`${esc(x.res)} does ${esc(x.t.toLowerCase())} in ${esc(b.market)}`)
    :`<div class="dc-r"><span class="dc-n">${esc(x.t)}<i>${TASKS.filter(t=>t.n.trade===x.t && bookData(b).tasks[t.key].inBook).length} tasks in this book</i></span><span class="dc-q">${x.opts.length} contractors in ${esc(b.market)} do this trade. Who’s the default?</span>
      <span class="dc-a">${x.opts.map(o=>`<button class="btn-s" type="button" onclick="decSet('${x.id}','${esc(o)}')">${esc(o)}</button>`).join('')}</span></div>`;
  const rateRow=x=>{ const t=TASKS.find(y=>y.key===x.key), u=t.n.unit, pct=Math.round((x.yours/x.kai-1)*100);
    return x.res?doneRow(x.id,esc(taskName(t)),x.res==='yours'?`Your rate, ${fmt(x.yours)} /${u}`:`Kai’s rate, ${fmt(x.kai)} /${u}`)
    :`<div class="dc-r"><span class="dc-n">${esc(taskName(t))}<i>${esc(t.n.trade)} · labor</i></span>
      <span class="dc-q">${esc(D.src)} has <b>${fmt(x.yours)} /${u}</b>. Kai’s rate in ${esc(b.market)} is ${fmt(x.kai)}, so yours is <b class="${pct>0?'dc-up':'dc-dn'}">${pct>0?'+':''}${pct}%</b>.</span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="decSet('${x.id}','yours')">Keep ${fmt(x.yours)}</button><button class="btn-s" type="button" onclick="decSet('${x.id}','kai')">Use Kai’s ${fmt(x.kai)}</button></span></div>`; };
  const prodRow=x=>x.res!=null?doneRow(x.id,esc(x.noun),`${esc(x.opts[x.res].name)} · ${fmt(x.opts[x.res].price)}`)
    :`<div class="dc-r is-prod"><span class="dc-n">${esc(x.noun)}<i>${esc(x.ptype)}</i></span><span class="dc-q">${esc(x.why)} Pick the default. Prices from ${esc(b.sup||'Home Depot')}.</span>
      <div class="dc-opts">${x.opts.map((o,j)=>`<button type="button" class="dc-opt${j===0?' is-kai':''}" onclick="decSet('${x.id}',${j})"><span class="dc-rk">${j+1}</span><span class="dc-on"><b>${esc(o.name)}</b><i>${esc(o.why)}</i></span><span class="dc-op">${fmt(o.price)} <i>/${esc(x.unit)}</i></span></button>`).join('')}</div></div>`;
  const nsRow=x=>x.res?doneRow(x.id,`“${esc(x.said)}”`,x.res==='ns'?'Added as a non-standard task':x.res==='near'?`Matched to ${esc(x.near)}`:'Left out of the cost book')
    :`<div class="dc-r"><span class="dc-n">“${esc(x.said)}”<i>Said on ${esc(D.src)}</i></span><span class="dc-q">This isn’t a Kai task. The closest is <b>${esc(x.near)}</b>.</span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="decSet('${x.id}','near')">Use ${esc(x.near)}</button><button class="btn-s" type="button" onclick="decSet('${x.id}','ns')">Add as non-standard task</button><button class="rv-q" type="button" onclick="decSet('${x.id}','skip')">Leave out</button></span></div>`;
  const cfRow=x=>{ const t=TASKS.find(y=>y.key===x.key), u=t.n.unit, ps=x.opts.map(o=>o.price), lo=Math.min(...ps), hi=Math.max(...ps);
    return x.res!=null?doneRow(x.id,esc(taskName(t)),`${fmt(x.opts[x.res].price)} /${u} · from ${esc(x.opts[x.res].lbl)}`)
    :`<div class="dc-r is-prod"><span class="dc-n">${esc(taskName(t))}<i>${esc(t.n.trade)} · labor</i></span><span class="dc-q">${x.upd?'The scope’s price is different from the book’s.':x.multi?`Priced ${fmt(lo)}–${fmt(hi)} /${u} across ${x.opts.length} jobs. Most recent first.`:'Your sources don’t agree on this rate.'} Pick one.</span>
      <div class="dc-opts">${x.opts.map((o,j)=>`<button type="button" class="dc-opt" onclick="decSet('${x.id}',${j})"><span class="dc-rk">${j+1}</span><span class="dc-on"><b>${esc(o.lbl)}</b><i>${esc(o.note||'')}${x.multi&&j===0?' · Most recent':''}</i></span><span class="dc-op">${fmt(o.price)} <i>/${esc(u)}</i></span></button>`).join('')}</div></div>`; };
  const ntRow=x=>{ const t=TASKS.find(y=>y.key===x.key), u=t.n.unit;
    return x.res?doneRow(x.id,esc(taskName(t)),x.res==='add'?`Added at ${fmt(x.price)} /${u}`:'Left out of the book')
    :`<div class="dc-r"><span class="dc-n">${esc(taskName(t))}<i>${esc(t.n.trade)}</i></span><span class="dc-q">Used on ${esc(D.src)} at <b>${fmt(x.price)} /${u}</b>. It isn’t in the book yet.</span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="decSet('${x.id}','add')">Add to book</button><button class="rv-q" type="button" onclick="decSet('${x.id}','skip')">Leave out</button></span></div>`; };
  const upd=D.kind==='update', used=usedTrades(b).length, d=bookData(b);
  const inB=Object.values(d.tasks).filter(x=>x.inBook), kaiBud=inB.filter(x=>!x.answered||x.missing).length;
  const names=(arr,f)=>{ const n=arr.map(f); return n.length>3?n.slice(0,3).join(', ')+` and ${n.length-3} more`:n.join(', '); };
  const R = D.rev ? revData(b) : null, FL=i=>(R&&R.files[i])||{name:'',kind:''};
  const taskOpt2=sel=>TASKS.map(t=>`<option value="${t.key}"${t.key===sel?' selected':''}>${esc(taskName(t))} · ${esc(t.n.dept)}</option>`).join('');
  const lineN=l=>`“${esc(l.raw)}”<i>${fmt(l.price)} /${esc(l.unit)} · <span data-tip="${esc(FL(l.f).name)}">${esc(FL(l.f).kind)}</span></i>`;
  const revDone=(l,lbl,txt)=>`<div class="dc-r is-done"><span class="dc-n">${lbl}</span><span class="dc-res"><svg viewBox="0 0 12 12"><path d="M2.5 6.5 5 9l4.5-6"/></svg>${txt}</span><span class="dc-a"><button class="link" type="button" onclick="revUndo('${b.id}','${l.id}')">Change</button></span></div>`;
  const mtRow=l=>{
    if(l.res){ const t=l.res.key&&TASKS.find(x=>x.key===l.res.key);
      return revDone(l, `“${esc(l.raw)}”`, l.res.how==='match'?`Matched to ${esc(taskName(t))}${l.res.price!=null?` · ${fmt(l.res.price)} /${esc(t.n.unit)}`:''}`:l.res.how==='ns'?'Added as a non-standard task':'Left out of the cost book'); }
    if(l.type==='look'){ const t=tk(...l.sug);
      return `<div class="dc-r is-mt" id="row-${l.id}"><span class="dc-n">${lineN(l)}</span>
        <span class="dc-q"><span class="dc-guess">${l.pick&&l.pick!==t.key?'Your pick':'Kai’s guess'} <b>${esc(taskName(TASKS.find(x=>x.key===(l.pick||t.key))))}</b> <button class="link" type="button" onclick="pickFor('${b.id}','${l.id}')">Search tasks</button></span>${esc(l.why)}${l.alts.length?` Could also be ${l.alts.map(a=>`<button class="link" type="button" onclick="revLine('${b.id}','${l.id}').pick='${tk(...a).key}';renderBook()">${esc(taskName(tk(...a)))}</button>`).join(' or ')}.`:''}</span>
        <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="revMatch('${b.id}','${l.id}')">Use this match</button><button class="btn-s" type="button" onclick="revNS('${b.id}','${l.id}')">Non-standard</button><button class="rv-q" type="button" onclick="revSkip('${b.id}','${l.id}')">Leave out</button></span></div>`; }
    if(l.type==='unit'){ const t=tk(...l.sug);
      return `<div class="dc-r is-mt" id="row-${l.id}"><span class="dc-n">${lineN(l)}</span>
        <span class="dc-q">Matches <b>${esc(taskName(t))}</b>. ${esc(l.why)} <b>${fmt(l.price)} /${l.unit}</b> becomes <b>${fmt(l.conv)} /${l.to}</b>.</span>
        <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="revUnit('${b.id}','${l.id}')">Convert and use</button><button class="rv-q" type="button" onclick="revSkip('${b.id}','${l.id}')">Leave out</button></span></div>`; }
    return `<div class="dc-r is-mt" id="row-${l.id}"><span class="dc-n">${lineN(l)}</span>
      <span class="dc-q">Kai doesn’t have this task. Add it as a non-standard task, or match it to one of Kai’s.</span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="revNS('${b.id}','${l.id}')">Add as non-standard</button><button class="btn-s" type="button" onclick="pickMatchFor('${b.id}','${l.id}')">Match to a task</button><button class="rv-q" type="button" onclick="revSkip('${b.id}','${l.id}')">Leave out</button></span></div>`; };
  const rcRow=l=>{ const t=tk(...l.sug), u=l.unit;
    if(l.res) return revDone(l, esc(taskName(t)), `${fmt(l.res.price)} /${esc(u)} · from ${esc(FL(l.srcs[l.res.pick||0].f).name)}`);
    return `<div class="dc-r is-prod" id="row-${l.id}"><span class="dc-n">${esc(taskName(t))}<i>${esc(t.n.trade)}</i></span><span class="dc-q">${l.srcs.length} of your files price this differently. Pick the rate this book should use.</span>
      <div class="dc-opts">${l.srcs.map((x,j)=>`<button type="button" class="dc-opt" onclick="revPickI('${b.id}','${l.id}',${j})"><span class="dc-rk">${j+1}</span><span class="dc-on"><b>${esc(FL(x.f).name)}</b><i>“${esc(x.raw)}”</i></span><span class="dc-op">${fmt(x.price)} <i>/${esc(u)}</i></span></button>`).join('')}</div></div>`; };
  const bdRow=x=>{ const t=TASKS.find(y=>y.key===x.key);
    return x.res?doneRow(x.id,esc(taskName(t)),x.res==='bid'?`Bid · ${esc(x.gc)} gets the request on each job`:'Fixed price · set the rate in Pricing')
    :`<div class="dc-r"><span class="dc-n">${esc(taskName(t))}<i>${esc(t.n.trade)}</i></span><span class="dc-q">Your files say “${esc(x.said)}”. Bid sends each job’s task to ${esc(x.gc)} for a price before the scope is approved.</span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="decSet('${x.id}','bid')">Bid · ${esc(x.gc)}</button><button class="btn-s" type="button" onclick="decSet('${x.id}','fixed')">Fixed price</button></span></div>`; };
  const bgRow=x=>{ const t=TASKS.find(y=>y.key===x.key), u=t.n.unit;
    return x.res?doneRow(x.id,esc(taskName(t)),x.res==='allow'?`Allowance ${fmt(x.val)} /${esc(u)}`:'Priced on each job')
    :`<div class="dc-r" id="row-${x.id}"><span class="dc-n">${esc(taskName(t))}<i>${esc(t.n.trade)}${x.labor?' · labor only on your files':''}</i></span>
      <span class="dc-q">Set the allowance a scope starts from. <span class="dc-amt">$<input id="bg-${x.id}" inputmode="decimal" placeholder="0.00" value="${x.val!=null?x.val:''}" oninput="bgVal('${x.id}',this.value)"> /${esc(u)}</span></span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="bgSet('${x.id}')">Set allowance</button><button class="btn-s" type="button" onclick="decSet('${x.id}','job')">Price on each job</button></span></div>`; };
  const guessN=x=>x.filter(l=>l.type!=='none').length;
  const G=[
    {k:'nt', items:D.nt||[], act:'Review', row:ntRow,
      t:n=>`${n} new ${n===1?'task':'tasks'} from the scope`, d:x=>`${names(x,y=>taskName(TASKS.find(t=>t.key===y.key)))}. Not in the book yet.`, ok:'New tasks decided'},
    {k:'cf', items:D.cf||[], act:'Review', row:cfRow,
      t:n=>upd?`${n} ${n===1?'price differs':'prices differ'} from the book`:`${n} ${n===1?'price differs':'prices differ'} between your sources`, d:x=>names(x,y=>taskName(TASKS.find(t=>t.key===y.key)))+'.', ok:'Prices picked'},
    {k:'co', items:D.co, act:'Choose', row:coRow,
      t:n=>`${n} of ${used} trades need a default contractor`, d:x=>`${names(x,y=>y.t)}. More than one contractor does these in ${esc(b.market)}. Kai assigned the other ${D.auto}.`, ok:`All ${used} trades have a default contractor`},
    {k:'rates', items:D.rates, act:'Review', row:rateRow, t:n=>`${n} rates differ from Kai’s`, d:x=>names(x,y=>taskName(TASKS.find(t=>t.key===y.key)))+'.', ok:'Rates decided'},
    {k:'prods', items:D.prods, act:'Choose', row:prodRow,
      t:n=>`${n} ${n===1?'product needs':'products need'} a pick`, d:x=>`${names(x,y=>y.noun)}. Kai wasn’t sure which fits best.`, ok:'Products picked'},
    {k:'bd', items:D.bd||[], act:'Choose', row:bdRow,
      t:n=>`${n} ${n===1?'task is':'tasks are'} priced per job`, d:x=>`${names(x,y=>taskName(TASKS.find(t=>t.key===y.key)))}. Your files don’t give a rate. Get a bid on each job, or set one.`, ok:'Price sources set'},
    {k:'bg', items:D.bg||[], act:'Set', row:bgRow,
      t:n=>`${n} ${n===1?'task needs':'tasks need'} a budget`, d:x=>`${names(x,y=>taskName(TASKS.find(t=>t.key===y.key)))}. No rate on your files, or labor only. Kai doesn’t have prices.`, ok:'Budgets set'},
    {k:'mt', items:D.mt||[], act:'Match', row:mtRow,
      t:n=>`${n} ${n===1?'line':'lines'} from your files ${n===1?'needs':'need'} a task`,
      d:x=>{ const g=guessN(x), o=x.length-g; return `${names(x,y=>'“'+esc(y.raw)+'”')}. ${g?`Kai has a guess for ${g}`:''}${g&&o?'; ':''}${o?`${o} ${o===1?'isn’t':'aren’t'} a Kai task`:''}.`; },
      top:l=>{ const g=guessN(l); return g>1?`<div class="dc-top"><button class="btn-s" type="button" onclick="revAcceptGuess('${b.id}')">Use Kai’s ${g} guesses</button></div>`:''; },
      ok:'Every line from your files is decided'},
    {k:'rc', items:D.rc||[], act:'Choose', row:rcRow,
      t:n=>`${n} ${n===1?'price differs':'prices differ'} between your files`, d:x=>names(x,y=>taskName(tk(...y.sug)))+'.', ok:'Prices picked'},
    {k:'ns', items:D.ns, act:'Review', row:nsRow,
      t:n=>`${n} ${n===1?'thing':'things'} on the scope ${n===1?'isn’t a Kai task':'aren’t Kai tasks'}`, d:x=>x.map(y=>`“${esc(y.said)}”`).join(', ')+'.', ok:'Non-Kai tasks decided'}
  ].filter(g=>g.items.length);
  const left=g=>g.items.filter(x=>x.res==null);
  if(D.open && D.open!=='ok' && !G.some(g=>g.k===D.open)) D.open=null;
  const CK='<svg viewBox="0 0 12 12"><path d="M2.5 6.5 5 9l4.5-6"/></svg>';
  const rowHtml=g=>{ const l=left(g), isOpen=D.open===g.k, done=!l.length;
    return `<div class="rx-row${done?' is-done':''}${isOpen?' is-open':''}" data-k="${g.k}">
      <span class="rx-b">${done?CK:l.length}</span>
      <div class="rx-m"><b>${done?g.ok:g.t(l.length)}</b><span>${done?g.items.length+' decided':g.d(l)}</span></div>
      <button class="${done?'link':'btn-s'} rx-go" type="button" onclick="decOpenSec('${g.k}')">${isOpen?'Close':done?'Change':g.act}</button></div>
      ${isOpen?`<div class="rx-body">${g.top?g.top(l):''}${g.items.map(g.row).join('')}</div>`:''}`; };
  const info=upd?'':`<div class="rx-row is-info"><span class="rx-b">i</span><div class="rx-m"><b>${inB.length} Kai tasks in the book</b><span>${D.priced!=null?`${D.priced} priced from ${esc(D.src||'your files')}. The rest have no price until you set one in Pricing. `:''}Product prices from ${esc(b.sup||'Home Depot')}.</span></div></div>`;
  const okOpen=!!D.okOpen;
  const okInfo=R?`<div class="rx-row is-info${okOpen?' is-open':''}" data-k="ok"><span class="rx-b">i</span><div class="rx-m"><b>${R.ok.length} lines matched to Kai tasks</b><span>Kai was sure about these. Spot-check any you like.</span></div><button class="btn-s rx-go" type="button" onclick="decOk()">${okOpen?'Close':'View'}</button></div>
    ${okOpen?`<div class="rx-body"><div class="rv-ok"><div class="rv-ok-h"><span>What the file says</span><span>Matched to</span><span>Rate</span><span>From</span><span></span></div>
      ${R.ok.slice(0,40).map(x=>{ const t=TASKS.find(y=>y.key===x.key); return `<div class="rv-ok-r"><span>“${esc(x.raw)}”</span><span>${esc(taskName(t))}<i>${esc(t.n.dept)}</i></span><span>${fmt(x.price)} /${x.unit}</span><span class="muted">${esc(FL(x.f).name)}</span>
        <span><button class="link" type="button" onclick="pickRematch('${b.id}','${x.id}')">Search tasks</button></span></div>`; }).join('')}
      ${R.ok.length>40?`<div class="rv-more">Showing 40 of ${R.ok.length}. All of them are on the Pricing tab once review is done.</div>`:''}</div></div>`:''}`:'';
  /* Review is a run of cards. A bar across the top shows every decision,
     split into its sections; the current section is highlighted, and hovering
     a section says what's in it. Below the card: what's left in this section. */
  const lbl=x=>x.t||x.noun||(x.raw&&'“'+x.raw+'”')||(x.key&&taskName(TASKS.find(t=>t.key===x.key)))||(x.sug&&taskName(tk(...x.sug)))||(x.said&&'“'+x.said+'”')||'';
  const total=G.reduce((a,g)=>a+g.items.length,0), decided=G.reduce((a,g)=>a+g.items.filter(x=>x.res!=null).length,0);
  setTimeout(()=>{ const tn=document.querySelector(`[onclick*="'decide'"] .wmode-n`); if(tn) tn.textContent=total-decided; },0);
  if(!D.open || !G.some(g=>g.k===D.open)){ const f=G.find(g=>left(g).length); D.open=f?f.k:null; D.cur=null; }
  const fg=G.find(g=>g.k===D.open);
  let x=null, n=0, dn=0;
  if(fg){ n=fg.items.length; dn=fg.items.filter(y=>y.res!=null).length; if(D.cur==null||D.cur>=n) D.cur=Math.max(0, fg.items.findIndex(y=>y.res==null)); x=fg.items[D.cur]; }
  const nm=g=>DEC_NM[g.k]||g.k;
  /* What Kai already settled in each section, said once under its title. */
  const kaiDid=k=>({co:`Kai set the default for the other ${D.auto} trades; each has one contractor in ${esc(b.market)}.`,
    prods:'Kai picked a default product for every other task in the book.',
    bd:'Every other task takes its price source from your files or its trade.',
    bg:D.priced!=null?`${D.priced} tasks already have a price from your files.`:'',
    mt:R?`Kai matched the other ${R.ok.length} lines from your files on its own.`:'',
    rc:'Everywhere else, your files agree on the price.'})[k]||'';
  const segs=G.map(g=>{ const gn=g.items.length, gd=g.items.filter(y=>y.res!=null).length, ls=g.items.slice(0,6).map(lbl).join(', ')+(gn>6?` and ${gn-6} more`:'');
    return `<button type="button" class="rv-seg${g.k===D.open?' is-on':''}${gd===gn?' is-done':''}" style="flex:${Math.max(gn,3)}" onclick="decOpenSec('${g.k}')" aria-label="${nm(g)}: ${gd} of ${gn} decided">
      <span class="rv-seg-n">${nm(g)}</span><span class="rv-seg-b"><i style="width:${Math.round(gd/gn*100)}%"></i></span>
      <span class="rv-tip"><b>${nm(g)} · ${gn} ${gn===1?'decision':'decisions'}</b><span>${g.t(gn)}</span><em>${esc(ls)}</em><i>${gd} of ${gn} decided</i></span></button>`; }).join('');
  const bar=`<div class="rv-bar">
    <div class="rv-bar-l">${total-decided
      ? `<b class="rv-left">${total-decided} ${total-decided===1?'decision':'decisions'} left</b><span>${fg?`${nm(fg)} · ${lbl(x)}`:''}</span>`
      : `<b class="rv-left is-done">Every decision is made</b><span>Finish review to open the book.</span>`}</div>
    <div class="rv-bar-r"><div class="rv-bar-n"><b>${decided} of ${total}</b> decided</div><div class="rv-segs">${segs}</div></div></div>`;
  const later=`<div class="rv-later"><span class="rv-later-h">Kai already did</span><div class="rx">${info}${okInfo}</div></div>`;
  if(!fg){
    V.innerHTML=`${bar}<div class="ov dc-fx"><div class="rx-body dc-card dc-done"><div class="dc-card-k">Review</div>
      <div class="dc-r"><span class="dc-n">Every decision is made</span><span class="dc-q">${total} decisions across ${G.length} sections. Finish review to open the book; you can change any of them later.</span>
      <span class="dc-a"><button class="btn-s is-ink" type="button" onclick="finishDecide('${b.id}')">Finish review</button></span></div></div></div>`;
    return;
  }
  const gl=left(fg).length;
  V.innerHTML=`${bar}<div class="ov dc-fx">
      <header class="dc-fx-hd"><span class="dc-card-k">${nm(fg)} · decision ${D.cur+1} of ${n}</span><h2>${fg.t(n)}</h2>${kaiDid(fg.k)?`<p class="dc-kd">${CK}${kaiDid(fg.k)}</p>`:''}</header>
      ${fg.top?fg.top(left(fg)):''}
      <div class="rx-body dc-card">${fg.row(x)}</div>
      <div class="dc-fx-ft"><button class="btn-s" type="button" ${D.cur===0?'disabled':''} onclick="decGo(-1)">‹ Previous</button>
        <span class="dc-sec-left">${gl?`<b>${gl} of ${n}</b> left in ${nm(fg)}`:`${nm(fg)} done`}${x.res==null&&total-decided>1?` · <button class="link" type="button" onclick="decSkip()">Skip for now</button>`:''}</span>
        <button class="btn-s" type="button" ${D.cur===n-1?'disabled':''} onclick="decGo(1)">Next ›</button></div>
    </div>`;
}
const DEC_NM={co:'Contractors',prods:'Products',bd:'Price sources',bg:'Budgets',mt:'Task matches',rc:'Price conflicts',ns:'Non-standard',rates:'Rates',cf:'Price conflicts',nt:'New tasks'};
/* Skip: the next open decision in this section, then the next section. */
function decSkip(){ const b=BOOKS.find(x=>x.id===L.book), D=b.dec, its=D[D.open]||[], n=its.length;
  for(let k=1;k<n;k++){ const i=(D.cur+k)%n; if(its[i].res==null){ D.cur=i; return renderBook(); } }
  const order=['nt','cf','co','rates','prods','bd','bg','mt','rc','ns'], at=order.indexOf(D.open);
  const nx=[...order.slice(at+1),...order.slice(0,at)].find(k=>Array.isArray(D[k])&&D[k].some(y=>y.res==null));
  if(nx){ D.open=nx; D.cur=null; } renderBook(); }
function decOk(){ const b=BOOKS.find(x=>x.id===L.book); b.dec.okOpen=!b.dec.okOpen; renderBook(); }
function decOpenSec(k){ const b=BOOKS.find(x=>x.id===L.book); b.dec.open = k; b.dec.cur=null; renderBook(); if(b.dec.open && k!=='ok'){ const v=document.getElementById('vBook'); if(v) v.scrollTop=0; return; }
  const el=document.querySelector(`.rx-row[data-k="${k}"]`); if(el && b.dec.open) el.scrollIntoView({block:'start',behavior:'smooth'}); }
function decSet(id,v){ const b=BOOKS.find(x=>x.id===L.book), D=b.dec, x=decItems(D).find(y=>y.id===id); x.res=v; markEditedQuiet(b);
  if(v!=null) decAdvance(D);
  renderBook();
  if(!decOpen(b.dec)) toast('Every decision is made. Finish review to open the book.'); }
function finishDecide(id){
  const b=BOOKS.find(x=>x.id===id), D=b.dec, n=decOpen(D);
  if(n) return toast(`${n} ${n===1?'decision is':'decisions are'} left`);
  const d=bookData(b);
  if(D.rev){ const R=revData(b), ns=R.lines.filter(l=>l.res&&l.res.how==='ns').map((l,i)=>{ const F=R.files[l.f]||{name:'Partner file'}; return {key:'ns:r'+i, noun:l.raw.replace(/[–-].*$/,'').trim(), verb:'Install new', dept:'Exterior', trade:'Demo & Clean-out', unit:l.unit, labor:round2(l.price*.6), mat:round2(l.price*.4), from:F.name, said:`“${l.raw}”`, near:'No close match', kept:true}; });
    NONSTD[b.id]=(NONSTD[b.id]||[]).concat(ns); ns.forEach(x=>{ if(!d.nonstd.some(y=>y.key===x.key)) d.nonstd.push(x); }); }
  if(D.kind!=='update') TRADES2.forEach(t=>{ const c=D.co.find(x=>x.t===t); d.trades[t].cos = c?[c.res]:[CONTRACTORS[t][0]]; });
  (D.cf||[]).forEach(x=>{ const a=d.tasks[x.key]; a.answered=true; a.missing=null; a.labor=x.opts[x.res].price; });
  (D.nt||[]).filter(x=>x.res==='add').forEach(x=>{ const a=d.tasks[x.key]; a.inBook=true; a.answered=true; a.missing=null; a.labor=x.price; });
  D.rates.forEach(x=>{ const a=d.tasks[x.key]; a.answered=true; a.labor = x.res==='yours'?x.yours:x.kai; });
  D.prods.forEach(x=>{ if(x.key){ const a=d.tasks[x.key]; a.product=true; a.pick=x.res; } });
  (D.bg||[]).forEach(x=>{ if(x.res!=='allow') return; const a=d.tasks[x.key]; a.answered=true; a.missing=null; a.ov.setup='Allowance'; a.allowance=x.val; });
  (D.bd||[]).forEach(x=>{ const a=d.tasks[x.key]; a.inBook=true; a.answered=true; a.missing=null; a.ov.setup = x.res==='bid'?'Bid':'Fixed'; if(x.res==='bid') a.ov.cost=x.gc; });
  D.ns.filter(x=>x.res==='ns').forEach((x,i)=>d.nonstd.push({key:'ns:d'+i, noun:'Mailbox post', verb:'Replace', dept:'Exterior', trade:'Carpentry', unit:'EA', labor:45, mat:60, from:D.src, said:`“${x.said}”`, near:x.near}));
  D.done=true; syncChk(b);
  logChange(b, `Finished review · ${decItems(D).length} decisions`, `${TASKS.length} tasks`, []);
  L.bookTab='overview'; showView(); renderBook();
  toast(D.kind==='update' ? `${b.draft} is ready. Publish it when you’re happy; open scopes keep ${b.live} until they choose.` : `${b.market} · ${b.label||b.job} is ready. Publish it when you’re happy with it.`);
}
/* New book from files: read, then review. */
function startReading(b){ b.reading=true; revData(b); syncMatch(b); setTimeout(()=>{ const R=revData(b); toDecide(b); if(L.view==='book'&&L.book===b.id){ L.bookTab='decide'; showView(); renderBook(); } toast(`${R.ok.length} lines matched to Kai tasks. ${decOpen(b.dec)} things need you.`); },2800); }
/* Matching is folded into Review: set the book up from what Kai is sure of,
   and carry the lines it wasn't sure about into Review as their own section. */
function toDecide(b){ const R=revData(b), c=revCounts(R), matched=Math.min(c.ok,TASKS.length);
  b.match=null; b.reading=false; delete LIB[b.id];
  b.chk={trades:[0,TRADES2.length,'No contractors assigned yet'], pricing:[matched,TASKS.length], durations:[0,TASKS.length], shop:matched};
  logChange(b, `Read ${R.files.length} ${R.files.length===1?'file':'files'}`, `${c.ok} lines matched`, []);
  b.dec=makeDec(b,'files','your files'); b.dec.rev=b.id;
  b.dec.mt=R.lines.filter(l=>l.type!=='conflict');
  { const d=bookData(b); b.dec.bg=TASKS.filter(t=>d.tasks[t.key].inBook && (!d.tasks[t.key].answered||d.tasks[t.key].missing) && t.verb!=='Document').slice(0,4).map((t,i)=>({id:'g'+i, key:t.key, labor:d.tasks[t.key].missing==='labor', val:null, res:null}));
    b.dec.priced=Object.values(d.tasks).filter(x=>x.inBook&&x.answered&&!x.missing).length;
    Object.values(d.tasks).forEach(x=>{ x.inBook=true; }); } b.dec.rc=R.lines.filter(l=>l.type==='conflict'); }
function revPickI(id,lid,j){ const l=revLine(id,lid); l.res={how:'match', key:tk(...l.sug).key, price:l.srcs[j].price, pick:j}; revAfter(id); }
function revAcceptGuess(id){ const R=revData(BOOKS.find(b=>b.id===id)); let n=0;
  R.lines.filter(l=>!l.res&&l.type==='look').forEach(l=>{ const v=l.pick||tk(...l.sug).key; l.res={how:'match', key:v, price:l.price}; n++; });
  R.lines.filter(l=>!l.res&&l.type==='unit').forEach(l=>{ l.res={how:'match', key:tk(...l.sug).key, price:l.conv}; n++; });
  revAfter(id, `${n} of Kai’s guesses used`); }

/* A budget typed on a Review row. */
function bgItem(id){ const b=BOOKS.find(x=>x.id===L.book); return (b.dec.bg||[]).find(x=>x.id===id); }
function bgVal(id,v){ const x=bgItem(id), n=parseFloat(String(v).replace(/[^0-9.]/g,'')); x.val = isNaN(n)?null:n; }
function bgSet(id){ const x=bgItem(id); if(!(x.val>0)) return toast('Enter the allowance first'); decSet(id,'allow'); }
/* Card navigation: after a decision, move to the next open one; a finished section goes back to Review. */
function decAdvance(D){
  const its=D.open&&Array.isArray(D[D.open])?D[D.open]:null; if(!its) return;
  if(!its.some(y=>y.res==null)){
    /* Section finished: straight into the next one with decisions left, or back to Review when none are. */
    const NM=DEC_NM;
    const was=D.open, nx=['nt','cf','co','rates','prods','bd','bg','mt','rc','ns'].find(k=>Array.isArray(D[k])&&D[k].some(y=>y.res==null));
    D.open=nx||null; D.cur=null;
    setTimeout(()=>toast(`${NM[was]||'Section'} done${nx?' · next: '+(NM[nx]||''):''}`),0); return; }
  const n=its.length, from=D.cur==null?0:D.cur; for(let k=1;k<=n;k++){ const i=(from+k)%n; if(its[i].res==null){ D.cur=i; return; } }
}
function decGo(d,abs){ const b=BOOKS.find(x=>x.id===L.book), D=b.dec, n=(D[D.open]||[]).length; D.cur=Math.min(n-1,Math.max(0,abs?d:(D.cur||0)+d)); renderBook(); }
function decBack(){ const b=BOOKS.find(x=>x.id===L.book); b.dec.open=null; b.dec.cur=null; renderBook(); }

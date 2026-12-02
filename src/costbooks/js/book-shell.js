/* ═══ Book ════════════════════════════════════════════════════════════ */
function setupTag(e){
  if(!e.answered) return '<span class="setup is-kai">Kai budget</span>';
  return e.setup==='Bid'?`<span class="setup is-bid">Bid${e.cost?' · '+e.cost:''}</span>`:e.setup==='Allowance'?'<span class="setup is-allow">Allowance</span>':e.setup==='Budget'?'<span class="setup is-budget">Material budget</span>':e.setup==='None'?'<span class="setup is-none">Document</span>':'<span class="setup">Fixed price</span>';
}
function rateText(e,n){
  if(e.setup==='None') return '—';
  if(e.setup==='Bid') return e.target==null?'—':`${fmt(e.target)}–${fmt(e.ceiling)} /${n.unit}`;
  return fmt(round2((e.labor||0)+(isAllow(e.setup)?e.allowance:(e.mat||0))))+' /'+n.unit;
}

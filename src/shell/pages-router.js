/* ════════════ PRICEBOOKS + MARKETS PAGES ════════════
   Kept whole from KaiWeb_Prototype.html. They read window.KAI for demo state
   and call kaiShow(page) from their own nav rails. 'project' returns here. */
window.KAI = { mode:'est', flow:'', role:'admin', markets:[], books:[] };
(function(){
  const unesc = t => t.replace(/<\\\/script/g, '</' + 'script');
  const loaded = {};
  let current = 'project';
  function show(page, force){
    if(page !== 'pricebooks' && page !== 'markets') page = 'project';
    current = page;
    ['pricebooks','markets'].forEach(k => {
      const fr = document.getElementById('pg-' + k);
      if(k === page && (!loaded[k] || force)){
        fr.srcdoc = unesc(document.getElementById('src-' + k).textContent); loaded[k] = true;
      }
      fr.hidden = k !== page;
    });
    document.querySelectorAll('.global-nav .gnav-item[data-go]').forEach(b => {
      const on = b.dataset.go === page;
      b.classList.toggle('on', on);
      if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    });
    document.title = 'KaiWeb — ' + (page === 'pricebooks' ? 'Cost books' : page === 'markets' ? 'Markets' : 'Full flow prototype');
  }
  window.kaiShow = show;
  window.kaiPage = () => current;
  /* Reset a page's demo data (a new demo step reloads it from scratch). */
  window.kaiResetPages = () => { for(const k in loaded) delete loaded[k];
    ['pricebooks','markets'].forEach(k => { if(k !== current) document.getElementById('pg-' + k).removeAttribute('srcdoc'); });
    if(current !== 'project') show(current, true); };
  window.addEventListener('message', e => { if(e.data && e.data.kaiNav) show(e.data.kaiNav); });
  document.querySelectorAll('.global-nav .gnav-item[data-go]').forEach(b =>
    b.addEventListener('click', () => show(b.dataset.go)));
})();

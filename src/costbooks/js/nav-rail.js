/* Nav rail: Market and Cost books switch pages inside the combined prototype. */
(function(){
  const PAGES = {market:'markets', markets:'markets', library:'pricebooks', pricebooks:'pricebooks', 'cost books':'pricebooks', properties:'project'};
  document.querySelectorAll('.gnav-item').forEach(b=>b.addEventListener('click',()=>{
    const lbl=b.querySelector('.lbl').innerHTML.replace(/<br\s*\/?>/g,' ').replace(/\s+/g,' ').trim(), page=PAGES[lbl.toLowerCase()];
    if(b.classList.contains('on')){ if(typeof L!=='undefined' && L.view==='book') closeBook(); return; }
    if(page && window.parent!==window){ try{ window.parent.kaiShow(page); }catch(e){ window.parent.postMessage({kaiNav:page},'*'); } }
    else if(typeof toast==='function') toast(page ? 'Open KaiWeb_Prototype.html to move between pages' : lbl+' isn’t part of this prototype yet');
  }));
})();

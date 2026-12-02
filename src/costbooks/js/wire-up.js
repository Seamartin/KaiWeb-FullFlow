/* ═══ Wire into the page ══════════════════════════════════════════════ */
pickBook = id => openBook(id);
BOOKS.forEach(b=>{ if(!isMatching(b)) syncChk(b); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && $('side').classList.contains('on') && !document.body.classList.contains('dw-open')) closeSide(); });
showView(); render();
BOOKS.forEach(b=>{ if(b.chk && !isMatching(b)) syncChk(b); }); if(APP!=='templates' && typeof render==='function') render();
if(APP==='templates'){ const g=document.getElementById('gnavLib'); if(g) g.textContent='Templates'; openTpl(null); }   /* the Templates prototype opens on the template library */


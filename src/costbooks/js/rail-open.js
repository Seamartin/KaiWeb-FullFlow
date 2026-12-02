/* ── The mark opens the rail, after a second on it ──────────────────
   Copied from the Properties prototype. The CSS above also opens the rail
   on its own, so it still works if a viewer blocks scripts. */
(function(){
  const logo = document.querySelector('.global-nav-logo');
  const nav  = document.querySelector('.global-nav-body');
  if(!logo || !nav) return;
  const DWELL = 650;
  let t = null;
  function disarm(){ if(t){ clearTimeout(t); t = null; } }
  function close(){ disarm(); document.body.classList.remove('gnav-open'); }
  logo.addEventListener('mouseenter', () => {
    disarm();
    t = setTimeout(() => { t = null;
      if(document.body.classList.contains('gnav-float'))
        document.body.classList.add('gnav-open');
    }, DWELL);
  });
  logo.addEventListener('mouseleave', () => {
    disarm();
    setTimeout(() => {
      if(!logo.matches(':hover') && !nav.matches(':hover')) close();
    }, 80);
  });
  nav.addEventListener('mouseleave', close);
  logo.addEventListener('click', close);
})();

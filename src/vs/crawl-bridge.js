/* Field-app demo: the capture shell drives this page. Messages starting
   crawl- pass through to the panel, and back out to the shell. */
(function(){
  if(typeof _shellCrawl !== 'function' || !_shellCrawl()) return;
  document.body.classList.add('crawl');
  document.querySelectorAll('.tb-address').forEach(n => {
    const b = n.querySelector('b'), i = n.querySelector('i');
    if(b){ b.textContent = '3484 South Main Street'; if(i) i.textContent = 'Wilmington, NC 28401'; } else n.textContent = '3484 South Main Street';
  });
  window.addEventListener('message', e => {
    const d = e.data; if(!d || typeof d !== 'object' || typeof d.type !== 'string' || d.type.indexOf('crawl-') !== 0) return;
    const ifr = document.getElementById('iframe');
    if(e.source === window.parent && ifr && ifr.contentWindow) ifr.contentWindow.postMessage(d, '*');
    else if(ifr && e.source === ifr.contentWindow && window.parent !== window) window.parent.postMessage(d, '*');
  });
})();

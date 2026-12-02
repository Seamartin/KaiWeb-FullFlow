/* ════════════ STEP 2 · WALKTHROUGH → KAI BUILDS THE SCOPE ════════════
   Video to Scope's capture bench sent the field captures in from outside.
   In this file the page sends them itself, once the walkthrough upload
   finishes. With ?crawl=1 the bench is driving and this stays out of it. */
(function(){
  /* The Wilmington job's rooms, in walk order. Every room was scanned. */
  const GROUPS = ['Kitchen', 'Living Room', 'Primary Bath', 'Bathroom', 'Primary Bed', 'Bedroom 2', 'Garage'];
  const SCANNED = GROUPS;
  const benchDriving = () => typeof _shellCrawl === 'function' && _shellCrawl();
  const onCrawl = () => typeof state !== 'undefined' && state.scopeSeed === 'crawl';
  window.addEventListener('message', e => {
    if(benchDriving() || !onCrawl()) return;
    const ifr = document.getElementById('iframe');
    if(!ifr || (e.source !== ifr.contentWindow && e.source !== window)) return;
    const d = e.data; if(!d || typeof d !== 'object') return;
    const send = m => { try{ ifr.contentWindow.postMessage(m, '*'); }catch(err){} };
    /* Nothing captured yet: every group waits for its footage. */
    if(d.type === 'crawl-ready'){
      send({type:'crawl-state', items:[], missing:[]});
      /* Step 2 opens on the Scope tab, and the walkthrough from the Capture
         app starts landing a moment later — the manager watches it come in. */
      setTimeout(() => { try{ ifr.contentWindow.setWorkMode('shop'); }catch(err){} }, 50);
      setTimeout(() => { try{ window.postMessage({type:'kai-walk-arrives'}, '*'); }catch(err){} }, 1200);
    }
    /* The walkthrough is in: each group's video, and the scans the phone took. */
    if(d.type === 'kai-walk-uploaded' || d.type === 'kai-walk-arrives'){
      let first = true;
      GROUPS.forEach(room => ['lidar', 'video'].forEach(kind => {
        if(kind === 'lidar' && SCANNED.indexOf(room) < 0) return;
        send({type:'crawl-sync', room, kind, quiet: !first}); first = false;
      }));
    }
  });
})();

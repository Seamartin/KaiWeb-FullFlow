/* The embedded Maxeville + Circular XX faces, handed to each srcdoc page. */
function KAI_FONTS_TAG(){ const f=document.getElementById('kaiFonts'); return f ? f.outerHTML : ''; }
/* Panel source, unescaped and ready to hand to the iframe. */
const KAI_PANEL_RAW = (document.getElementById('kaiPanelSrc').textContent || '')
  .replace(/<\\\/script/gi, '<\/script')
  .replace(/<\\script/gi, '<scr' + 'ipt');

/* Build a panel document for a given query string.
   srcdoc doesn't carry two things the panel relies on, so we inject both
   at the top of its <head>, before any of its own scripts evaluate:
     · __KAI_QS — the panel reads role / stage / tab / projMode / seed /
       chromeless / audience out of the query string to decide what to render.
     · <base>  — srcdoc resolves relative URLs against about:srcdoc, which
       would break the ./fonts/ paths. Pointing base at this file's folder
       means the real Maxeville and Circular XX files still load when a
       fonts/ folder sits next to this HTML; without it the panel falls
       back to the Google Fonts stack it already declares. */
/* ── Video to Scope ────────────────────────────────────────────────
   Same trick as the panel: source lives in a text/html block, gets a
   <base> so ./fonts/ still resolves inside srcdoc, and runs isolated. */
const V2S_RAW = (document.getElementById('v2sPanelSrc').textContent || '')
  .replace(/<\\\/script/gi, '<\/script')
  .replace(/<\\script/gi, '<scr' + 'ipt');

function openV2S(){
  const host = document.getElementById('v2sHost');
  const fr   = document.getElementById('v2sFrame');
  if(!host || !fr) return;
  const boot = '<base href="' + location.href.split('#')[0] + '">' + KAI_FONTS_TAG();
  fr.srcdoc = V2S_RAW.replace(/<head([^>]*)>/i, '<head$1>' + boot);
  host.hidden = false;
  requestAnimationFrame(() => host.classList.add('on'));
}
function closeV2S(){
  const host = document.getElementById('v2sHost');
  if(!host) return;
  host.classList.remove('on');
  setTimeout(() => {
    host.hidden = true;
    const fr = document.getElementById('v2sFrame');
    if(fr) fr.removeAttribute('srcdoc');
  }, 170);
}
/* Finishing the last group is what moves the prototype to Step 2 — the
   populated draft. */
window.addEventListener('message', e => {
  if(!e.data || typeof e.data !== 'object') return;
  if(e.data.type === 'v2s-open'){ openV2S(); }
  if(e.data.type === 'v2s-close'){ closeV2S(); }
  if(e.data.type === 'v2s-done'){
    closeV2S();
    setTimeout(() => { if(typeof applyPreset === 'function') applyPreset('populated-draft'); }, 200);
  }
});

function KAI_PANEL_DOC(qs){
  const boot =
    '<base href="' + location.href.split('#')[0] + '">' +
    '<scr' + 'ipt>window.__KAI_QS=' + JSON.stringify(qs ? '?' + qs : '') + ';<\/script>' + KAI_FONTS_TAG();
  return KAI_PANEL_RAW.replace(/<head([^>]*)>/i, '<head$1>' + boot);
}

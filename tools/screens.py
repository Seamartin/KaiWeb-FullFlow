"""Screens: a storyboard of the whole flow, for comparing layout and wording.

  python3 -I tools/screens.py      -> dist/screens/  (index.html + one .jpg per screen)

Walks the demo the same way tools/qa/autowalk.py does: at every point where
the yellow ring marks the next click, it saves what the screen looks like,
plus the headings and button labels visible on it. Then it adds the pages
the ring never stops on (book tabs, job tabs, the last steps). Run it after
every build that changes what anything looks like or says, and republish
both the prototype and the screens.
"""
import asyncio, json, os, re, shutil, html
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, 'dist', 'KaiWeb_FullFlow_Prototype.html')
OUT = os.path.join(ROOT, 'dist', 'screens')

FIND = """(()=>{const docs=[['shell',document]];for(const id of ['iframe','pg-pricebooks']){try{const d=document.getElementById(id).contentDocument;if(d)docs.push([id,d])}catch(e){}}
for(const [k,d] of docs){const el=d.querySelector('.kf-ring');if(el){const h=['BUTTON','INPUT','SELECT','A'].includes(el.tagName)?null:el.querySelector('h1,h2,h3,h4,b,strong');return {where:k,tag:el.tagName,id:el.id,txt:((h&&h.textContent)||el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,60),opts:el.tagName==='SELECT'?[...el.options].map(o=>o.text):null}}}return null})()"""

# Where the person is, and the words on screen (headings and buttons) in what they can see.
SURFACE = """(()=>{
  const vis=(el,win)=>{const r=el.getBoundingClientRect();if(!r.width||!r.height)return false;const s=win.getComputedStyle(el);if(s.visibility==='hidden'||s.display==='none')return false;if(!(r.bottom>0&&r.top<win.innerHeight&&r.right>0&&r.left<win.innerWidth))return false;const x=Math.min(Math.max(r.left+r.width/2,1),win.innerWidth-1),y=Math.min(Math.max(r.top+r.height/2,1),win.innerHeight-1);const h=win.document.elementFromPoint(x,y);return !!h&&(h===el||el.contains(h)||h.contains(el))};
  const modal=document.getElementById('kfModal'), page=document.getElementById('kfPage');
  const pb=document.getElementById('pg-pricebooks');
  let surface='Job', docs=[], top=null;
  if(modal && !modal.hidden){ surface='Modal'; docs=[[modal,window]]; top=modal; }
  else if(page && !page.hidden){ surface=page.querySelector('.is-web')?'Web page (no login)':'Contractor app'; docs=[[page,window]]; top=page; }
  else if(pb && !pb.hidden){ surface='Cost books'; try{docs=[[pb.contentDocument.body,pb.contentWindow]]}catch(e){} }
  else { try{const f=document.getElementById('iframe');docs=[[f.contentDocument.body,f.contentWindow]]}catch(e){} }
  // the black bar + tabs belong to every app screen
  const bar=document.getElementById('appToolbar'); if(bar && surface!=='Web page (no login)' && surface!=='Contractor app') docs.push([bar,window]);
  const T=s=>(s||'').replace(/\\s+/g,' ').trim();
  const heads=[], btns=[];
  for(const [root,win] of docs){ if(!root) continue;
    root.querySelectorAll('h1,h2,h3,.art-sec-title,.kf-t,.rx-m b,.dc-n,.kf-m h2,.dc-fx-hd h2').forEach(e=>{ if(vis(e,win)){ const t=T(e.childNodes.length&&e.firstChild.nodeType===3?e.firstChild.textContent:e.textContent); if(t&&t.length<120) heads.push(t);} });
    root.querySelectorAll('button,a.btn-s,[role=button]').forEach(e=>{ if(vis(e,win)){ const t=T(e.textContent); if(t&&t.length<48&&!/^[$\\d‹›×✕]/.test(t)) btns.push(t);} });
  }
  let tab=''; try{ const on=document.querySelector('#kTabs .on, #kTabs [aria-current], #kTabs .is-on'); tab=on?T(on.textContent):''; }catch(e){}
  return {surface, heads:[...new Set(heads)], btns:[...new Set(btns)], tab};
})()"""

def clean_label(t):
    """A wording label is the words a person reads on a control: drop counts, prices, dates and data rows."""
    t = re.sub(r'(?<![vV\d])\s*\d+$', '', t).strip()          # 'Review 10', 'Draft0' -> 'Review', 'Draft'
    if not t or '$' in t or '#' in t or '·' in t or re.search(r'\d{1,2}/\d', t) or len(t) > 32: return None
    return t

def clean_next(t):
    t = (t or '').strip()
    if t == 'Demo scenarios': return 'Step done · continue from the step menu'
    if len(t) > 40 or '$' in t: t = ' '.join(t.split()[:4]) + ' …'
    return t

async def snap(pg, shots, meta):
    # A screen that says the same words as the last one (same step) adds nothing to compare.
    s = await pg.evaluate(SURFACE)
    st = await pg.evaluate("KF.step")
    if meta.get('kind') == 'flow' and shots and shots[-1]['kind'] == 'flow' and shots[-1]['step']['n'] == st \
       and shots[-1]['surface'] == s['surface'] and shots[-1]['heads'] == s['heads'] and shots[-1]['btns'] == s['btns']:
        return
    i = len(shots) + 1
    name = f"{i:03d}.jpg"
    await pg.screenshot(path=os.path.join(OUT, name), type='jpeg', quality=72)
    step = await pg.evaluate("(()=>{const s=KF_STEPS[KF.step-1];return {n:s.n,id:s.id,name:s.name,who:s.who}})()")
    btns = list(dict.fromkeys(b for b in map(clean_label, s['btns']) if b))
    if 'next' in meta: meta = {**meta, 'next': clean_next(meta['next'])}
    shots.append(dict(file=name, step=step, surface=s['surface'], heads=s['heads'], btns=btns, **meta))

async def main():
    if os.path.exists(OUT): shutil.rmtree(OUT)
    os.makedirs(OUT)
    shots = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://' + FILE); await pg.wait_for_timeout(4000)
        LAST = await pg.evaluate("KN.work")
        last = None; same = 0
        for _ in range(320):
            st = await pg.evaluate("KF.step")
            r = await pg.evaluate(FIND)
            if not r:
                same += 1
                if same > 12: break
                await pg.wait_for_timeout(700); continue
            key = (st, r['where'], r['txt'], r['id'])
            if key == last:
                same += 1
                if same > 8: break
            else: same = 0
            last = key
            if st == LAST: break
            # the step menu itself isn't a screen; everything else is
            if not re.match(r'^\d+\s', r['txt']) and not re.match(r'^\d+[A-Z]', r['txt']):
                act = r['txt'] or {'SELECT': 'Choose an option', 'INPUT': 'Type'}.get(r['tag'], 'Click')
                if r['tag'] == 'INPUT': act = 'Type into the highlighted field'
                if r['tag'] == 'SELECT': act = 'Pick from the highlighted dropdown'
                await snap(pg, shots, {'next': act, 'kind': 'flow'})
            fr = pg if r['where'] == 'shell' else await (await pg.query_selector('#' + r['where'])).content_frame()
            loc = fr.locator('.kf-ring').first
            if r['tag'] == 'SELECT':
                want = next((o for o in ('Bid', 'Stone Bros', 'Acquisition', 'North Carolina', '+ New market') if o in (r['opts'] or [])), None) or (r['opts'][2] if len(r['opts']) > 2 else r['opts'][-1])
                await loc.select_option(label=want)
            elif r['tag'] == 'INPUT':
                await loc.fill('1200' if (r['id'] or '').startswith('bg-') else 'Wilmington'); await loc.press('Tab')
            else:
                await loc.click(force=True)
            await pg.wait_for_timeout(1300 if st != 2 else 2500)

        # Pages the ring doesn't stop on.
        async def extra(js, label, wait=1500):
            await pg.evaluate(js); await pg.wait_for_timeout(wait)
            await snap(pg, shots, {'next': '', 'kind': 'page', 'label': label})
        # Steps the demo passes straight through
        await extra("kfStep(KN.review)", 'Job · the draft scope, priced from the cost book', 5000)
        await extra("kfStep(KN.shop)", 'Job · Shop (Quinn’s file)', 5000)
        await extra("kfStep(KN.work)", 'Job · Scope while the work happens', 5000)
        await extra("kfStep(KN.closeout)", 'Job · Close out', 5000)
        # The cost book Wilmington · Acquisition, every tab
        await pg.evaluate("kfStep(KN.savebook)"); await pg.wait_for_timeout(5000)
        await pg.evaluate("kaiShow('pricebooks'); const m=document.getElementById('kfModal'); if(m) m.hidden=true"); await pg.wait_for_timeout(1200)
        fr = await (await pg.query_selector('#pg-pricebooks')).content_frame()
        bid = await fr.evaluate("(BOOKS.find(b=>/Wilmington/.test(b.market)&&b.id!=='kai-base')||BOOKS[0]).id")
        for tab, lbl in [('overview', 'Overview'), ('trades', 'Trades & Departments'), ('pricing', 'Pricing'), ('shop', 'Shop')]:
            await fr.evaluate(f"openBook('{bid}','{tab}')"); await pg.wait_for_timeout(1000)
            await snap(pg, shots, {'next': '', 'kind': 'page', 'label': f'Cost book · {lbl} tab', 'step_override': 'book'})
        # Job tabs, once the bid is in
        await pg.evaluate("kaiShow('project')"); await pg.evaluate("kfStep(KN.award)"); await pg.wait_for_timeout(5000)
        for t, lbl in [('overview', 'Overview'), ('pano', 'Media'), ('floorplan', 'Models')]:
            await pg.evaluate(f"document.getElementById('iframe').contentWindow.kfTab('{t}')"); await pg.wait_for_timeout(1500)
            await snap(pg, shots, {'next': '', 'kind': 'page', 'label': f'Job · {lbl} tab'})
        await pg.evaluate("document.getElementById('iframe').contentWindow.kfDocs()"); await pg.wait_for_timeout(1500)
        await snap(pg, shots, {'next': '', 'kind': 'page', 'label': 'Job · Documents › Bids'})
        steps = await pg.evaluate("KF_STEPS.map(s=>({n:s.n,id:s.id,name:s.name,who:s.who}))")
        await b.close()
    json.dump({'steps': steps, 'shots': shots, 'errors': errs}, open(os.path.join(OUT, 'screens.json'), 'w'), indent=1)
    write_html(steps, shots)
    print(f'{len(shots)} screens · errors {errs[:3]}')

PHASES = [
    ('Set up the cost book', ['setup']),
    ('Scope the job', ['capture', 'review', 'shop']),
    ('Get a bid', ['bidsend', 'bid', 'award']),
    ('Approve and send', ['approve', 'send', 'savebook']),
    ('Contractor and the work', ['accept', 'cshop', 'work', 'closeout']),
]

def write_html(steps, shots):
    E = html.escape
    by = {}
    for i, s in enumerate(shots):
        s['i'] = i + 1
        k = 'book' if s.get('step_override') == 'book' else s['step']['id']
        if s['kind'] == 'page' and s.get('step_override') != 'book' and s['step']['id'] not in ('work', 'closeout', 'review', 'shop'):
            k = 'jobpages'
        by.setdefault(k, []).append(s)
    sid = {s['id']: s for s in steps}
    # wording index: every button label and where it appears
    words = {}
    for s in shots:
        for t in s['btns']:
            words.setdefault(t, []).append(s['i'])
    def card(s):
        cap = s.get('label') or (f"Next: {s['next']}" if s['next'] else '')
        return f'''<figure class="shot" id="s{s['i']}" data-surface="{E(s['surface'])}">
  <button class="img" type="button" onclick="zoom({s['i']})" aria-label="Enlarge screen {s['i']}"><img loading="lazy" src="{s['file']}" alt="Screen {s['i']}: {E(s['surface'])}"></button>
  <figcaption><span class="no">{s['i']:02d}</span><span class="sf">{E(s['surface'])}</span><b>{E(cap)}</b>
  <details><summary>Words on this screen</summary><div class="w"><p><i>Headings</i>{''.join(f'<span>{E(h)}</span>' for h in s['heads']) or '<span class="none">None</span>'}</p><p><i>Buttons</i>{''.join(f'<span>{E(h)}</span>' for h in s['btns']) or '<span class="none">None</span>'}</p></div></details></figcaption></figure>'''
    sec = []; toc = []
    for ph, ids in PHASES:
        toc.append(f'<li class="ph">{E(ph)}</li>')
        body = []
        for k in ids:
            st = sid.get(k)
            if not st: continue
            items = by.get(k, [])
            toc.append(f'<li><a href="#step-{k}"><span>{st["n"]}</span>{E(st["name"])}</a></li>')
            body.append(f'''<section class="step" id="step-{k}" data-who="{E(st['who'])}"><header><span class="n">{st['n']}</span><div><h3>{E(st['name'])}</h3><p>{E(st['who'])} · {len(items)} {'screen' if len(items)==1 else 'screens'}</p></div></header>
<div class="grid">{''.join(card(s) for s in items) or '<p class="none">No screen of its own: this step is shown as a placeholder.</p>'}</div></section>''')
        sec.append(f'<section class="phase"><h2>{E(ph)}</h2>{"".join(body)}</section>')
    for k, title in [('book', 'The cost book, tab by tab'), ('jobpages', 'The job, tab by tab')]:
        if by.get(k):
            toc.append(f'<li class="ph"><a href="#pg-{k}">{E(title)}</a></li>')
            sec.append(f'<section class="phase" id="pg-{k}"><h2>{E(title)}</h2><div class="grid">{"".join(card(s) for s in by[k])}</div></section>')
    toc.append('<li class="ph"><a href="#wording">Wording index</a></li>')
    rows = ''.join(f'<tr><td>{E(t)}</td><td class="num">{len(v)}</td><td>{" ".join(f"<a href=#s{i}>{i:02d}</a>" for i in v)}</td></tr>'
                   for t, v in sorted(words.items(), key=lambda kv: kv[0].lower()))
    surfaces = sorted({s['surface'] for s in shots})
    data = json.dumps([{'f': s['file'], 'c': s.get('label') or s['next'], 'n': s['i']} for s in shots])
    page = TEMPLATE.replace('%TOC%', ''.join(toc)).replace('%SECTIONS%', ''.join(sec)).replace('%ROWS%', rows) \
        .replace('%COUNT%', str(len(shots))).replace('%WORDS%', str(len(words))) \
        .replace('%FILTERS%', ''.join(f'<button type="button" data-f="{E(x)}">{E(x)}</button>' for x in surfaces)) \
        .replace('%DATA%', data)
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(page)

TEMPLATE = r'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shop with Kai · Screens</title>
<style>
/* VOICE: a design review wall — quiet, exact, made for comparing.
   IDEA: the storyboard pinned up in a studio, one row per step of the flow.
   PICTURE: the screens themselves, large, in order, numbered.
   COLOUR and TYPE: Kai's own — cream grid ground, ink, the Handoff yellow for "you are here".
   LAYOUT: sticky step list on the left, phases down the page, a wording index at the end. */
:root{color-scheme:light dark;--bg:light-dark(#FFFDF8,#141412);--card:light-dark(#fff,#1d1d1a);--ink:light-dark(#1A1A1A,#EDEAE2);--t2:light-dark(#5C5750,#B8B2A6);--t3:light-dark(#8A8470,#8C877C);--line:light-dark(#DDD6C8,#33322D);--acc:#FDFF86;--sunk:light-dark(#F3EFE6,#22221f)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg) linear-gradient(light-dark(rgba(26,26,26,.04),rgba(255,255,255,.03)) 1px,transparent 1px) 0 0/24px 24px,var(--bg);color:var(--ink);font:16px/1.55 "Inter",system-ui,-apple-system,sans-serif;overflow-x:clip}
a{color:inherit}
.top{padding:clamp(24px,4vw,48px) max(4vw,16px) 18px;border-bottom:1px solid var(--line);background:var(--bg)}
.top h1{font-size:clamp(28px,3.4vw,40px);line-height:1.08;margin:0 0 8px;letter-spacing:-.01em;text-wrap:balance}
.top p{margin:0;color:var(--t2);max-width:72ch}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px max(4vw,16px);background:var(--bg);border-bottom:1px solid var(--line)}
.bar span{font-size:14px;color:var(--t2);margin-right:4px}
.bar button{min-height:36px;padding:0 14px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:14px;cursor:pointer}
.bar button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.bar button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.wrap{display:grid;grid-template-columns:260px minmax(0,1fr);gap:clamp(20px,3vw,40px);padding:24px max(4vw,16px) 64px;max-width:1600px;margin:0 auto}
nav ol{list-style:none;margin:0;padding:0;position:sticky;top:72px;max-height:calc(100vh - 90px);overflow:auto;font-size:14px}
nav li a{display:flex;gap:10px;padding:6px 8px;text-decoration:none;color:var(--t2)}
nav li a:hover{background:var(--acc);color:#1A1A1A}
nav li a span{flex:0 0 22px;color:var(--t3);font-variant-numeric:tabular-nums}
nav li.ph{margin:16px 0 4px;padding:0 8px;font-weight:600;font-size:13px;color:var(--ink)}
nav li.ph a{padding:0;color:var(--ink)}
.phase{margin-bottom:56px}
.phase>h2{font-size:clamp(22px,2.2vw,28px);margin:0 0 18px;padding-bottom:10px;border-bottom:2px solid var(--ink)}
.step{margin:0 0 40px}
.step>header{display:flex;gap:14px;align-items:center;margin-bottom:14px}
.step .n{flex:0 0 40px;height:40px;display:flex;align-items:center;justify-content:center;background:var(--ink);color:var(--bg);font-weight:600}
.step h3{margin:0;font-size:19px;font-weight:600}
.step header p{margin:0;font-size:14px;color:var(--t2)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr));gap:18px}
.shot{margin:0;background:var(--card);border:1px solid var(--line);display:flex;flex-direction:column}
.shot[hidden],.step[hidden]{display:none}
.shot .img{display:block;padding:0;border:0;border-bottom:1px solid var(--line);background:var(--sunk);cursor:zoom-in;aspect-ratio:16/10;overflow:hidden}
.shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.shot .img:focus-visible{outline:3px solid var(--acc);outline-offset:-3px}
figcaption{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;padding:12px 14px 14px;font-size:14px}
figcaption .no{grid-row:span 2;font-weight:600;font-variant-numeric:tabular-nums;color:var(--t3)}
figcaption .sf{font-size:13px;color:var(--t3)}
figcaption b{font-weight:500}
figcaption details{grid-column:1/-1;margin-top:6px}
summary{cursor:pointer;font-size:13px;color:var(--t2)}
.w p{margin:8px 0 0;display:flex;flex-wrap:wrap;gap:6px;align-items:baseline;font-size:13px}
.w i{font-style:normal;color:var(--t3);width:100%}
.w span{padding:2px 8px;background:var(--sunk);border:1px solid var(--line)}
.none{color:var(--t3)}
#wording table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);font-size:14px}
#wording th,#wording td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top}
#wording th{font-weight:600;font-size:13px;color:var(--t2);background:var(--sunk)}
#wording td.num{text-align:right;font-variant-numeric:tabular-nums;width:4em}
#wording td a{display:inline-block;margin:0 6px 2px 0;font-variant-numeric:tabular-nums;color:var(--t2)}
#wording .lead{color:var(--t2);margin:-6px 0 16px;max-width:72ch}
.lb{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;background:rgba(20,20,18,.92)}
.lb.on{display:flex}
.lb-hd{display:flex;align-items:center;gap:12px;padding:12px 16px;color:#EDEAE2;font-size:14px}
.lb-hd b{font-weight:500;flex:1}
.lb-hd button{min-height:40px;min-width:44px;padding:0 14px;border:1px solid #55524b;background:none;color:#EDEAE2;font:inherit;cursor:pointer}
.lb-im{flex:1;overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:0 16px 16px}
.lb-im img{max-width:100%;height:auto;box-shadow:0 10px 40px rgba(0,0,0,.4)}
@media(max-width:900px){.wrap{grid-template-columns:1fr}nav{display:none}}
@media(prefers-reduced-motion:no-preference){.shot{transition:box-shadow .15s}.shot:hover{box-shadow:0 0 0 3px var(--acc)}}
</style></head><body>
<header class="top"><h1>Shop with Kai, screen by screen</h1>
<p>%COUNT% screens from the full-flow prototype, in the order the demo walks them. Each one shows the yellow ring on what gets clicked next. Open “Words on this screen” to compare headings and buttons, or jump to the wording index at the end.</p></header>
<div class="bar" role="toolbar" aria-label="Show screens"><span>Show</span><button type="button" class="on" data-f="">All</button>%FILTERS%</div>
<div class="wrap"><nav aria-label="Steps"><ol>%TOC%</ol></nav><main>%SECTIONS%
<section class="phase" id="wording"><h2>Wording index</h2><p class="lead">Every button label in the flow (%WORDS% of them) and the screens it appears on. Near-duplicates sit next to each other, so inconsistent wording is easy to spot.</p>
<div style="overflow-x:auto"><table><thead><tr><th>Button label</th><th>Uses</th><th>Screens</th></tr></thead><tbody>%ROWS%</tbody></table></div></section>
</main></div>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Screen"><div class="lb-hd"><button type="button" id="lbP" aria-label="Previous screen">‹</button><b id="lbC"></b><button type="button" id="lbN" aria-label="Next screen">›</button><button type="button" id="lbX">Close</button></div><div class="lb-im"><img id="lbI" alt=""></div></div>
<script>{
const D=%DATA%;let cur=0;
const lb=document.getElementById('lb'),img=document.getElementById('lbI'),cap=document.getElementById('lbC');
function show(i){cur=(i+D.length)%D.length;const d=D[cur];img.src=d.f;img.alt='Screen '+d.n;cap.textContent=String(d.n).padStart(2,'0')+(d.c?' · '+d.c:'');}
window.zoom=n=>{show(n-1);lb.classList.add('on');document.getElementById('lbX').focus();};
const close=()=>lb.classList.remove('on');
document.getElementById('lbX').onclick=close;document.getElementById('lbP').onclick=()=>show(cur-1);document.getElementById('lbN').onclick=()=>show(cur+1);
document.addEventListener('keydown',e=>{if(!lb.classList.contains('on'))return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1);});
lb.addEventListener('click',e=>{if(e.target===lb||e.target.classList.contains('lb-im'))close();});
document.querySelectorAll('.bar button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.bar button').forEach(x=>x.classList.toggle('on',x===b));const f=b.dataset.f;
  document.querySelectorAll('.shot').forEach(s=>s.hidden=!!f&&s.dataset.surface!==f);
  document.querySelectorAll('.step').forEach(st=>{const any=[...st.querySelectorAll('.shot')].some(s=>!s.hidden);st.hidden=!!f&&!any;});});
}</script></body></html>'''

if __name__ == '__main__':
    asyncio.run(main())

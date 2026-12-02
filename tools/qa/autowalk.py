import asyncio, sys, os
STOP = int(os.environ.get('STOP','0'))  # stop when this step is reached
from playwright.async_api import async_playwright
FILE=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),"dist","KaiWeb_FullFlow_Prototype.html")
FIND = """(()=>{const docs=[['shell',document]];for(const id of ['iframe','pg-pricebooks']){try{const d=document.getElementById(id).contentDocument;if(d)docs.push([id,d])}catch(e){}}
for(const [k,d] of docs){const el=d.querySelector('.kf-ring');if(el)return {where:k,tag:el.tagName,id:el.id,txt:(el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,50),opts:el.tagName==='SELECT'?[...el.options].map(o=>o.text):null}}return null})()"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('file://'+FILE); await pg.wait_for_timeout(4000)
        LAST = await pg.evaluate("KN.work")  # Do the work: the last step with a ring
        last=None; same=0
        for i in range(320):
            st = await pg.evaluate("KF.step")
            r = await pg.evaluate(FIND)
            if not r:
                same += 1
                if same > 12: print('stuck, no ring at step', st); break
                await pg.wait_for_timeout(700); continue
            key=(st,r['where'],r['txt'],r['id'])
            if key==last:
                same+=1
                if same>8: print('stuck on', key); break
            else: same=0
            last=key
            print(f"step {st:2d} · {r['where']:13s} · {r['tag']} {r['id']} · {r['txt']}")
            if st==LAST: break
            if STOP and st>=STOP: break
            fr = pg if r['where']=='shell' else await (await pg.query_selector('#'+r['where'])).content_frame()
            loc = fr.locator('.kf-ring').first
            if r['tag']=='SELECT':
                want = next((o for o in ('Bid','Stone Bros','Acquisition','North Carolina','+ New market') if o in (r['opts'] or [])), None) or (r['opts'][2] if len(r['opts'])>2 else r['opts'][-1])
                await loc.select_option(label=want)
            elif r['tag']=='INPUT':
                await loc.fill('1200' if (r['id'] or '').startswith('bg-') else 'Wilmington'); await loc.press('Tab')
            else:
                await loc.click(force=True)
            await pg.wait_for_timeout(1300 if st!=2 else 2500)
        print('final step', await pg.evaluate("KF.step"), '| savedBook', await pg.evaluate("KF.savedBook"))
        await pg.screenshot(path='/home/claude/qa/auto_end.png')
        print('errors', errs[:8])
        if STOP and os.environ.get('SHOTS'):
            await pg.evaluate("kaiShow('pricebooks'); document.getElementById('kfModal').style.display='none'"); await pg.wait_for_timeout(800)
            fr = await (await pg.query_selector('#pg-pricebooks')).content_frame()
            bid = await fr.evaluate("BOOKS.find(b=>b.id!=='kai-base'&&b.market==='Wilmington').id")
            for tab in ['overview','trades','pricing']:
                await fr.evaluate(f"openBook('{bid}','{tab}')"); await pg.wait_for_timeout(900)
                await pg.screenshot(path=f"/tmp/after1-{tab}.png", full_page=False)
        await b.close()
asyncio.run(main())

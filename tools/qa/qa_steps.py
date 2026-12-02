import asyncio, sys
from playwright.async_api import async_playwright
FILE = sys.argv[1] if len(sys.argv) > 1 else __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))),'dist','KaiWeb_FullFlow_Prototype.html')
RING = """(()=>{const docs=[document];for(const id of ['iframe','pg-pricebooks']){try{const d=document.getElementById(id).contentDocument;if(d)docs.push(d)}catch(e){}}
for(const d of docs){const el=d.querySelector('.kf-ring');if(el)return (d===document?'shell':d.title.slice(0,20))+' :: '+el.tagName+'.'+String(el.className).slice(0,60)+' :: '+(el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,50)}return 'none'})()"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':1440,'height':900})
        pg = await ctx.new_page()
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:220]))
        await pg.goto('file://' + FILE); await pg.wait_for_timeout(4000)
        for n in range(1, 19):
            if n > 1:
                await pg.evaluate(f"kfStep({n})"); await pg.wait_for_timeout(3500 if n != 2 else 9000)
            info = await pg.evaluate("({step:KF.step, role:state.role, page:kaiPage(), modal:KF.modal, cpage:!document.getElementById('kfPage').hidden, btn:(b=>b.hidden?'-':b.textContent)(document.getElementById('appApproveBtn'))})")
            ring = await pg.evaluate(RING)
            print(n, info, '| ring:', ring)
            await pg.screenshot(path=f'/home/claude/qa/st{n:02d}.png')
        print('errors', errs[:10])
        await b.close()
asyncio.run(main())

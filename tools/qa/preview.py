"""Open each dist/preview page on its own; report script errors."""
import asyncio, os, sys
from playwright.async_api import async_playwright
D = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'dist', 'preview')
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'])
        for f in sys.argv[1:] or sorted(os.listdir(D)):
            pg = await b.new_page(viewport={'width':1440,'height':900}); errs=[]
            pg.on('pageerror', lambda e, errs=errs: errs.append(str(e)[:160]))
            await pg.goto('file://' + os.path.join(D, f)); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'/tmp/preview-{f}.png')
            print(f, 'errors:', errs or 'none'); await pg.close()
        await b.close()
asyncio.run(main())

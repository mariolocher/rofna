"""Usage: python3 tools/screenshot.py "name=<js to run>" ...  -> data/previews/shot_<name>.png"""
import asyncio, sys, os, pathlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--headless=new','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1100,'height':760})
        logs=[]; pg.on('console',lambda m:logs.append(m.text)); pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
        await pg.goto(pathlib.Path('dist/rofna-house.html').resolve().as_uri()); await pg.wait_for_timeout(1500); await pg.evaluate("window.__paused=true"); await pg.wait_for_timeout(500)
        print('\n'.join(logs[:20]))
        print(await pg.evaluate('window.HOUSE?HOUSE.triCount():"nohouse"'))
        for name,js in [(a.split('=',1)[0],a.split('=',1)[1]) for a in sys.argv[1:]]:
            await pg.evaluate(js); await pg.evaluate("HOUSE.step()"); await pg.wait_for_timeout(300)
            d=await pg.evaluate("document.getElementById('c').toDataURL('image/png')")
            import base64; open(f'data/previews/shot_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        await b.close()
asyncio.run(main())

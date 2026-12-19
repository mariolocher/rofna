"""Usage: python tools/studio_shot.py "name=<js to run>" ...  -> data/previews/studio_<name>.png (canvas only)
Empty js renders the page as loaded. window.__studio is the engine, window.__ui the UI helpers."""
import asyncio, base64, os, pathlib, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--headless=new','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1400,'height':860})
        logs=[]; pg.on('console',lambda m:logs.append(m.text)); pg.on('pageerror',lambda e:logs.append('ERR '+str(e)))
        await pg.goto(pathlib.Path('dist/kitchen-studio.html').resolve().as_uri()); await pg.wait_for_timeout(2500)
        pathlib.Path('data/previews').mkdir(parents=True,exist_ok=True)
        for a in sys.argv[1:]:
            name,js=(a.split('=',1)+[''])[:2]
            if js: await pg.evaluate(js)
            await pg.wait_for_timeout(1500); await pg.evaluate("window.__studio.render()")
            d=await pg.evaluate("document.getElementById('c').toDataURL('image/png')")
            open(f'data/previews/studio_{name}.png','wb').write(base64.b64decode(d.split(',')[1]))
        print('\n'.join(logs[:20]) or 'no console output'); await b.close()
asyncio.run(main())

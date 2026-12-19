"""Smoke test: walks up the EG->OG stair and prints [x, z, feet] checkpoints (should end at feet 0.00)."""
import asyncio, os, pathlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--headless=new','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':400,'height':300})
        await pg.goto(pathlib.Path('dist/rofna-house.html').resolve().as_uri()); await pg.wait_for_timeout(1200); await pg.evaluate('window.__paused=true')
        r=await pg.evaluate('''()=>{const H=HOUSE;H.setMode('walk');const w=H.S.walk;Object.assign(w,{x:0.95,z:4.2,feet:-2.75,yaw:Math.PI,pitch:0});const out=[];
          const go=(yaw,n)=>{w.yaw=yaw;H.S.moveF=1;for(let i=0;i<n;i++){H.step();} out.push([w.x.toFixed(2),w.z.toFixed(2),w.feet.toFixed(2)]);};
          go(Math.PI,90); go(Math.PI/2*-1+Math.PI,0); w.yaw=-Math.PI/2; go(-Math.PI/2,40); go(0,120); go(0,40); return out;}''')
        print(r); await b.close()
asyncio.run(main())

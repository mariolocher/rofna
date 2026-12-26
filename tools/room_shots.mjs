// Walk-mode renders of the main rooms through headless Chrome (DevTools protocol, no Playwright needed).
// node tools/room_shots.mjs [outdir=data/previews] [prefix=room_] [only=a,b]   env: CHROME=..., SETUP='js run once before the shots'
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const OUT=process.argv[2]||'data/previews'; const PRE=process.argv[3]||'room_'; const ONLY=(process.argv[4]||'').split(',').filter(Boolean); const SETUP=process.env.SETUP||'';
const CH=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS=[
 ['og_living',4.4,8.3,0,11.5,4.0,-0.12],['og_kitchen',6.0,5.0,0,12.0,1.0,-0.15],['og_dining',11.8,8.3,0,5.0,4.0,-0.12],
 ['og_wc',2.3,2.4,0,0.6,0.6,-0.2],['eg_living',8.6,8.3,-2.75,12.0,3.8,-0.12],['eg_zimmer',4.3,5.1,-2.75,8.0,8.5,-0.12],
 ['eg_bath',9.6,3.1,-2.75,8.1,0.6,-0.2],['dg_zimmer2',8.5,5.4,2.82,12.0,8.5,-0.12],['dg_zimmer1',3.6,3.1,2.82,0.6,1.6,-0.12],['dg_zimmer1b',1.4,3.0,2.82,4.5,1.4,-0.10],['dg_zimmer3',4.4,6.0,2.82,7.6,8.4,-0.12],['dg_zimmer3b',6.9,8.2,2.82,5.6,5.4,-0.10],['dg_gang',6.3,4.2,2.82,1.5,3.9,-0.25],
 ['dg_bad',9.8,4.0,2.82,12.0,0.6,-0.2],['dg_ankleide',7.0,3.8,2.82,9.2,0.6,-0.15],['dt_lounge',8.2,3.0,5.70,2.2,0.6,-0.05],
 ['ug_gym',8.4,8.5,-6.45,12.0,4.8,-0.12],['og_fire',6.7,7.7,0,7.86,6.6,-0.30],['dt_fire',6.2,6.4,5.70,7.6,7.2,-0.30],['ug_eingang',2.75,11.45,-6.45,2.75,17.0,-0.06],['ug_eingang2',2.9,16.5,-6.45,2.6,11.0,-0.10],['ug_gang',3.4,11.0,-6.45,3.4,6.0,0.02],['og_lift',3.75,8.45,0,1.2,7.3,-0.05],['ug_lift',3.95,9.4,-6.45,1.6,7.6,-0.05],['dg_lift',3.75,8.45,2.82,1.2,7.3,-0.05],['og_liftin',2.45,7.35,0,1.3,8.5,-0.35],['og_tree',14.6,7.5,0,20.5,3.5,0.05],['og_valley',9.0,6.5,0,7.5,30.0,0.02],['dt_terrace',11.5,4.0,5.70,20.0,-20.0,0.03],
 ['ext_sw','orbit',-0.75,0.22,48],['ext_far','orbit',-0.3,0.12,140],['ext_ne','orbit',2.5,0.30,55]]; // orbit: [name,'orbit',yaw,pitch,dist]
const ud=fs.mkdtempSync(path.join(os.tmpdir(),'rofna-chrome-'));
const ch=spawn(CH,['--headless=new','--remote-debugging-port=9333','--user-data-dir='+ud,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1280,800','about:blank']);
const sleep=t=>new Promise(r=>setTimeout(r,t));
let tabs; for(let i=0;i<50;i++){ try{ tabs=await (await fetch('http://127.0.0.1:9333/json')).json(); if(tabs.find(t=>t.type==='page'))break;}catch{} await sleep(200);}
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
let id=0; const pend={}; ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend[m.id]){pend[m.id](m);delete pend[m.id];} if(m.method==='Runtime.exceptionThrown')console.log('ERR',JSON.stringify(m.params.exceptionDetails).slice(0,300)); if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')console.log('CONSOLE',JSON.stringify(m.params.args).slice(0,300));};
const send=(method,params={})=>new Promise(r=>{const i=++id; pend[i]=r; ws.send(JSON.stringify({id:i,method,params}));});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true}); return r.result?.result?.value;};
await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:'file://'+path.resolve('dist/rofna-house.html')}); await sleep(5000);
console.log(await ev("window.__paused=true; HOUSE.set('quality','high'); HOUSE.setMode('walk'); 'ready '+HOUSE.triCount()"));
await ev(SETUP);
for(const [n,x,z,f,tx,tz,pt] of SHOTS){ if(ONLY.length&&!ONLY.includes(n)) continue; const yaw=Math.atan2(-(tx-x),-(tz-z));
  if(x==='orbit'){ const js=`HOUSE.setMode('orbit');Object.assign(HOUSE.S.orbit,{yaw:${z},pitch:${f},dist:${tx}});`; for(let i=0;i<5;i++){ await ev(js+'HOUSE.step()'); await sleep(150);} const d=await ev("document.getElementById('c').toDataURL('image/jpeg',0.85)"); fs.writeFileSync(`${OUT}/${PRE}${n}.jpg`,Buffer.from(d.split(',')[1],'base64')); console.log('ok',n); await ev("HOUSE.setMode('walk')"); continue; }
  const js=`HOUSE.S.walk.x=${x};HOUSE.S.walk.z=${z};HOUSE.S.walk.feet=${f};HOUSE.S.walk.yaw=${yaw};HOUSE.S.walk.pitch=${pt};HOUSE.S.walk.vy=0;`;
  for(let i=0;i<5;i++){ await ev(js+'HOUSE.step()'); await sleep(150); }
  const d=await ev("document.getElementById('c').toDataURL('image/jpeg',0.85)");
  fs.writeFileSync(`${OUT}/${PRE}${n}.jpg`,Buffer.from(d.split(',')[1],'base64')); console.log('ok',n);}
ws.close(); ch.kill();

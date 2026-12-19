'use strict';
(function(){
const M = window.MODEL;
const ORDER = ['UG','EG','OG','DG','DT'];
const LV = {}; M.levels.forEach(l => LV[l.n] = l);
const LVNAME = {UG:'Untergeschoss',EG:'Erdgeschoss',OG:'Obergeschoss',DG:'Dachgeschoss',DT:'Dachterrasse'};
const TOP = {UG:-3.15, EG:-0.40, OG:2.40, DG:5.17, DT:null};
const CLEARH = {UG:'3.30 (2.60 at −5.75)',EG:'2.35',OG:'2.40',DG:'2.35',DT:'pitched roof'};
const MAT = {PLAIN:0,OAK:1,CER:2,TRAV:3,TAJ:4,GLASS:5,WAL:6,PLAS:7,ROOF:8,CONC:9,GRASS:10,WATER:11,EMIS:12,FRONT:13,RENDER:14,STONE:15,RUB:16,BLACK:17,BRASS:18,FIRE:19,SOFFIT:20,FLOORA:21,FABRIC:22,FACADE:23,VERB:24,GRAVEL:25,GRANITE:26,GLOW:27,SLATE:28,GRANB:29};
const C = {
  plaster:[0.93,0.92,0.90], render:[0.96,0.96,0.95], conc:[0.68,0.67,0.65], black:[0.10,0.10,0.10], brass:[0.72,0.56,0.32],
  walnut:[0.30,0.20,0.14], trav:[0.84,0.78,0.68], taj:[0.86,0.82,0.75], cer:[0.80,0.78,0.74], glass:[0.70,0.82,0.86],
  fabricL:[0.78,0.75,0.70], fabricD:[0.34,0.33,0.31], rubber:[0.13,0.13,0.14], gymWall:[0.22,0.22,0.23], metal:[0.35,0.36,0.37],
  roof:[0.26,0.27,0.28], soffit:[0.74,0.62,0.46], stone:[0.60,0.58,0.54], white:[0.96,0.96,0.95], greige:[0.78,0.75,0.71]
};
// ---------- roof ----------
const RF = {yr:5.69, hr:10.36, tNE:Math.tan(19.9*Math.PI/180), tSW:Math.tan(33.6*Math.PI/180), x0:-1.0, x1:15.4, z0:-1.0, z1:12.3, th:0.40, cuts:[[3.60,7.66],[9.50,13.66]], cutZ:8.8};
const roofTop = (x,z) => z < RF.yr ? RF.hr - (RF.yr - z)*RF.tNE : RF.hr - (z - RF.yr)*RF.tSW;
const inCut = (x,z) => z > RF.cutZ - 0.01 && RF.cuts.some(c => x > c[0] && x < c[1]);
function dtWallTop(x,z){ if (inCut(x,z)) return 5.70 + 1.0; return roofTop(x,z) - RF.th; }

// ---------- mesh builder ----------
class MB {
  constructor(){ this.a = []; }
  v(p,n,c,m){ this.a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m); }
  tri(p0,p1,p2,c,m){
    const ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2],vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2];
    let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx; const l=Math.hypot(nx,ny,nz)||1; nx/=l;ny/=l;nz/=l;
    const n=[nx,ny,nz]; this.v(p0,n,c,m); this.v(p1,n,c,m); this.v(p2,n,c,m);
  }
  quad(a,b,c,d,col,m){ this.tri(a,b,c,col,m); this.tri(a,c,d,col,m); }
  box(x0,y0,z0,x1,y1,z1,col,m,noBottom){
    if (x0>x1)[x0,x1]=[x1,x0]; if (y0>y1)[y0,y1]=[y1,y0]; if (z0>z1)[z0,z1]=[z1,z0];
    const q=(a,b,c,d)=>this.quad(a,b,c,d,col,m);
    q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]);
    if(!noBottom) q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);
    q([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]);
    q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
    q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
    q([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]);
  }
  cyl(cx,cz,r,y0,y1,col,m,seg){
    seg=seg||16;
    for(let i=0;i<seg;i++){
      const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;
      const x0=cx+Math.cos(a0)*r,z0=cz+Math.sin(a0)*r,x1=cx+Math.cos(a1)*r,z1=cz+Math.sin(a1)*r;
      this.quad([x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0],col,m);
      this.tri([cx,y1,cz],[x0,y1,z0],[x1,y1,z1],col,m);
      this.tri([cx,y0,cz],[x0,y0,z0],[x1,y0,z1],col,m);
    }
  }
  hquad(x0,z0,x1,z1,y,col,m){ this.quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],col,m); }
  prism(pts,yb,topFn,col,m,capCol,edgeFn){
    const n=pts.length; if(n<3) return;
    const tops=pts.map(p=>typeof topFn==='number'?topFn:topFn(p[0],p[1]));
    for(let i=0;i<n;i++){
      const j=(i+1)%n, a=pts[i], b=pts[j];
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]); if (len<1e-4) continue;
      const ns=edgeFn?Math.max(1,Math.ceil(len/0.75)):1; // sub-divide so long walls can change finish along their length
      for(let k=0;k<ns;k++){
        const t0=k/ns,t1=(k+1)/ns, p0=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0], p1=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1];
        const ec=edgeFn&&edgeFn(p0,p1);
        this.quad([p0[0],yb,p0[1]],[p1[0],yb,p1[1]],[p1[0],tops[i]+(tops[j]-tops[i])*t1,p1[1]],[p0[0],tops[i]+(tops[j]-tops[i])*t0,p0[1]],ec?ec[0]:col,ec?ec[1]:m);
      }
    }
    const tris=earcut(pts);
    for(const t of tris){
      const [i,j,k]=t;
      this.tri([pts[i][0],tops[i],pts[i][1]],[pts[j][0],tops[j],pts[j][1]],[pts[k][0],tops[k],pts[k][1]],capCol||col,m);
    }
  }
}
function earcut(pts){
  const n=pts.length; let idx=[...Array(n).keys()];
  let area=0; for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n]; area+=a[0]*b[1]-b[0]*a[1];}
  if(area<0) idx.reverse();
  const out=[]; let guard=0;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const inside=(p,a,b,c)=>cross(a,b,p)>=0&&cross(b,c,p)>=0&&cross(c,a,p)>=0;
  while(idx.length>3 && guard++<5000){
    let clipped=false;
    for(let i=0;i<idx.length;i++){
      const ia=idx[(i+idx.length-1)%idx.length], ib=idx[i], ic=idx[(i+1)%idx.length];
      const a=pts[ia],b=pts[ib],c=pts[ic];
      if(cross(a,b,c)<=1e-9) continue;
      let ok=true;
      for(const j of idx){ if(j===ia||j===ib||j===ic) continue; if(inside(pts[j],a,b,c)){ok=false;break;} }
      if(!ok) continue;
      out.push([ia,ib,ic]); idx.splice(i,1); clipped=true; break;
    }
    if(!clipped){ // fallback fan
      for(let i=1;i<idx.length-1;i++) out.push([idx[0],idx[i],idx[i+1]]);
      return out;
    }
  }
  if(idx.length===3) out.push([idx[0],idx[1],idx[2]]);
  return out;
}

// ---------- scene data ----------
const layers = {}; // key -> {mb, vbo, count, lv, cat}
function L(lv,cat){ const k=lv+'|'+cat; if(!layers[k]) layers[k]={mb:new MB(),lv,cat}; return layers[k].mb; }
const walkRects = []; // {x0,z0,x1,z1,h,lv}
const walkPolys = []; // {pts,h,lv}
const obstacles = {UG:[],EG:[],OG:[],DG:[],DT:[]}; // segments [x0,z0,x1,z1]
const solidBoxes = {UG:[],EG:[],OG:[],DG:[],DT:[]}; // design furniture AABBs
function segObst(lv,x0,z0,x1,z1){ obstacles[lv].push([x0,z0,x1,z1]); }
function rectObst(lv,x0,z0,x1,z1){ segObst(lv,x0,z0,x1,z0);segObst(lv,x1,z0,x1,z1);segObst(lv,x1,z1,x0,z1);segObst(lv,x0,z1,x0,z0); }

// stair box (assumed geometry, see buildStair)
const ST={x0:0.48,x1:2.42,z0:4.5,z1:7.0,xm0:1.43,xm1:1.53,zt:6.05};
// walls – faces towards the outside (not into a room) are white render, interior faces keep the plaster/limewash finish
const STONEC=[0.57,0.56,0.54]; // natural grey stone slabs, garage front
const EXTROOM=/Balkon|Sitzplatz|Zugang|Garagendach|Dachterrasse/;
const inPoly=(p,pts)=>{ let c=false; for(let i=0,j=pts.length-1;i<pts.length;j=i++){ const a=pts[i],b=pts[j];
  if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; };
function extFaceFn(lv,poly){
  const rooms=M.rooms.filter(r=>r.level===lv && !EXTROOM.test(r.name));
  return (a,b)=>{
    const dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1, mx=(a[0]+b[0])/2, mz=(a[1]+b[1])/2;
    let nx=-dz/l, nz=dx/l; if(inPoly([mx+nx*0.03,mz+nz*0.03],poly)){nx=-nx;nz=-nz;}
    const P=[mx+nx*0.08,mz+nz*0.08];
    for(const r of rooms) for(const q of r.rects) if(P[0]>q[0]&&P[0]<q[2]&&P[1]>q[1]&&P[1]<q[3]) return null;
    if(P[0]>ST.x0&&P[0]<ST.x1&&P[1]>ST.z0&&P[1]<ST.z1) return null;
    if(lv==='UG' && P[1]>16.3) return (Math.abs(nx)>Math.abs(nz) && l>1.0) ? [[1,1,1],MAT.GRANITE] : [STONEC,MAT.VERB]; // garage front: natural grey slabs; long E/W side faces: large granite blocks
    return [C.white,MAT.FACADE];
  };
}
for(const lv of ORDER){
  const ffl=LV[lv].ffl;
  for(const w of M.walls[lv]){
    let pts=w.pts.map(p=>[p[0],p[1]]);
    // dedupe closing point
    if(pts.length>1 && Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<1e-4) pts.pop();
    if(pts.length<3) continue;
    const col = w.k==='ins' ? C.render : w.k==='grey' ? C.black : C.plaster;
    const mat = w.k==='ins' ? MAT.RENDER : w.k==='grey' ? MAT.BLACK : MAT.PLAS;
    const base = lv==='UG' ? ffl : ffl - 0.12;
    const ef = w.k==='grey' ? null : extFaceFn(lv,pts);
    if(lv==='DT') L(lv,'roof').prism(pts, base, (x,z)=>dtWallTop(x,z), col, mat, null, ef);
    else L(lv,'shell').prism(pts, base, TOP[lv], col, mat, null, ef);
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length]; segObst(lv,a[0],a[1],b[0],b[1]);}
  }
}
// Geräter. (storage rooms at the NE corner of the balconies, EG/OG/DG): plan walls N + E exist as concrete, faced with facade render (follows the Facade switch);
// closed S front + door in timber (as balcony soffits) with a 1.25 m door hinged at the E wall (plan shows threshold + swing; construction assumed)
for(const lv of ['EG','OG','DG']){
  const s=L(lv,'shell'), y0=LV[lv].ffl-0.12, y1=TOP[lv], zS=lv==='EG'?2.3:1.3, t=0.03, xe=15.1, xw=12.6, D0=13.65, D1=14.9, dh=2.1, tim=[0.62,0.50,0.36];
  s.box(xw,y0,-t,xe+t,y1,0,C.white,MAT.FACADE);               // N face (facade render)
  s.box(xe,y0,-t,xe+t,y1,zS+0.08,C.white,MAT.FACADE);         // E face (facade render)
  s.box(xw,y0,zS,D0,y1,zS+0.08,C.soffit,MAT.SOFFIT);             // S front, W of door
  s.box(D1,y0,zS,xe,y1,zS+0.08,C.soffit,MAT.SOFFIT);             // S front, E of door
  s.box(D0,LV[lv].ffl+dh,zS,D1,y1,zS+0.08,C.soffit,MAT.SOFFIT);  // above door
  s.box(D0,LV[lv].ffl,zS+0.02,D1,LV[lv].ffl+dh,zS+0.06,tim,MAT.SOFFIT); // door leaf
  s.box(D0+0.03,LV[lv].ffl+0.9,zS+0.06,D0+0.05,LV[lv].ffl+1.2,zS+0.09,C.black,MAT.BLACK); // handle (free edge)
  segObst(lv,xw,zS,D0,zS); segObst(lv,D1,zS,xe,zS);
}
// slabs
const BLD=[-0.45,-0.45,13.1,9.0]; // main block incl. insulation; slab area outside it gets a wooden soffit
M.slabs.OG.push([15.3,1.3,16.15,11.55]); M.slabs.OG.push([13.1,2.9,15.3,9.0]); // OG terrace wraps the SE side (BF 59.31 m² > drawn outline), ~1 m wider than the DG one (owner, from OG plan) – assumed extent
M.slabs.DG.push([13.1,2.9,15.3,9.0]); M.slabs.DG.push([12.6,9.0,15.3,11.55]); // SE corner: south balcony runs on to x 15.3 like the OG one; // DG likewise (BF 48.15 ≈ south strip 32.1 + SE strip ~16) – assumed
for(const lv of ORDER){
  const ffl=LV[lv].ffl, prev=ORDER[ORDER.indexOf(lv)-1];
  const bot = prev ? TOP[prev] : ffl-0.40;
  for(const r of M.slabs[lv]){
    const under = lv==='OG'||lv==='DG'||lv==='DT'; // slab undersides beyond the main block (balconies) are timber soffits
    L(lv,'slab').box(r[0],bot,r[1],r[2],ffl-0.004,r[3], C.render, MAT.RENDER, under);
    if(under){
      const B=BLD, ix0=Math.max(r[0],B[0]), iz0=Math.max(r[1],B[1]), ix1=Math.min(r[2],B[2]), iz1=Math.min(r[3],B[3]);
      const q=(a,b,c,d,col,m)=>{ if(c-a>1e-4&&d-b>1e-4) L(lv,'slab').hquad(a,b,c,d,bot,col,m); };
      q(ix0,iz0,ix1,iz1,C.render,MAT.RENDER);                                   // under the house: plain ceiling
      q(r[0],r[1],Math.min(r[2],B[0]),r[3],C.soffit,MAT.SOFFIT);                // outside: timber
      q(Math.max(r[0],B[2]),r[1],r[2],r[3],C.soffit,MAT.SOFFIT);
      q(ix0,r[1],ix1,Math.min(r[3],B[1]),C.soffit,MAT.SOFFIT);
      q(ix0,Math.max(r[1],B[3]),ix1,r[3],C.soffit,MAT.SOFFIT);
    }
    walkRects.push({x0:r[0],z0:r[1],x1:r[2],z1:r[3],h:ffl,lv});
  }
}
// rooms floors
const FIN = {oak:[MAT.OAK,[0.36,0.26,0.19]], ceramic:[MAT.CER,C.cer], bathtile:[MAT.CER,C.cer], concrete:[MAT.CONC,C.conc], rubber:[MAT.RUB,C.rubber]};
const FINNAME = {oak:'Smoked oak (specified)', ceramic:'Light beige-grey ceramic (specified)', bathtile:'Ceramic as hallway, for now (specified)', concrete:'Sealed concrete (assumed)', rubber:'Dark rubber sports floor (proposal)'};
M.rooms.forEach((r,i)=>{
  r.id=i;
  const f=FIN[r.finish]||FIN.concrete;
  for(const q of r.rects){
    L(r.level,'floorD').hquad(q[0],q[1],q[2],q[3],r.ffl+0.002,f[1],f[0]);
    L(r.level,'floorA').hquad(q[0],q[1],q[2],q[3],r.ffl+0.002,[0.80,0.80,0.79],MAT.FLOORA);
    walkRects.push({x0:q[0],z0:q[1],x1:q[2],z1:q[3],h:r.ffl,lv:r.level,room:i});
    if(r.ffl>LV[r.level].ffl+0.05){ // raised floor build-up (UG split levels)
      L(r.level,'shell').box(q[0],LV[r.level].ffl,q[1],q[2],r.ffl,q[3],C.conc,MAT.CONC);
    }
  }
});

// openings
for(const lv of ORDER){
  const ffl=LV[lv].ffl;
  for(const o of M.openings[lv]){
    const [x0,z0,x1,z1]=o.r; const alongX=(x1-x0)>=(z1-z0);
    let top = lv==='DT' ? dtWallTop((x0+x1)/2,(z0+z1)/2) : TOP[lv];
    // DT glazing may rise into the roof build-up (dt-3 at the roof cut-out edge): clamp to the roof surface, not the soffit
    if(lv==='DT' && o.ext) top = Math.max(roofTop((x0+x1)/2,z0), roofTop((x0+x1)/2,z1));
    let head = Math.min(ffl+o.head, top);
    let sill = ffl+o.sill;
    const shell=L(lv, lv==='DT'?'roof':'shell');
    if(!o.ext){
      head=ffl+2.00;
      if(top-head>0.02) shell.box(x0,head,z0,x1,top,z1,C.plaster,MAT.PLAS);
      // door frame (design)
      const d=L(lv,'design'), t=0.03;
      if(alongX){ d.box(x0,ffl,z0-0.005,x0+t,head,z1+0.005,C.black,MAT.BLACK); d.box(x1-t,ffl,z0-0.005,x1,head,z1+0.005,C.black,MAT.BLACK); d.box(x0,head-t,z0-0.005,x1,head,z1+0.005,C.black,MAT.BLACK); }
      else { d.box(x0-0.005,ffl,z0,x1+0.005,head,z0+t,C.black,MAT.BLACK); d.box(x0-0.005,ffl,z1-t,x1+0.005,head,z1,C.black,MAT.BLACK); d.box(x0-0.005,head-t,z0,x1+0.005,head,z1,C.black,MAT.BLACK); }
      continue;
    }
    // DT: glazing at its plan head height (dt-1..dt-5, see extras.py); wall above follows the pitched roof line
    if(lv==='DT') shell.prism([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],head,alongX?(x)=>Math.max(head,dtWallTop(x,(z0+z1)/2)):(x,z)=>Math.max(head,dtWallTop((x0+x1)/2,z)),C.render,MAT.RENDER);
    else if(top-head>0.02){ shell.box(x0,head,z0,x1,top,z1,...(lv==='UG'&&z0>16.5?[STONEC,MAT.VERB]:[C.render,MAT.RENDER]));
      if(lv==='UG' && z0>16.5 && x0>1.5 && x1<4.2) shell.box(x0,head,z0-0.005,x1,top,z0,C.plaster,MAT.PLAS); } // Eingang: lintel face towards the room is plastered, stone only outside
    if(sill-ffl>0.02){ shell.box(x0,ffl-0.12,z0,x1,sill,z1,...(lv==='UG'&&z0>16.5?[STONEC,MAT.VERB]:[C.render,MAT.RENDER])); if(o.sill>0.4) rectObst(lv,x0,z0,x1,z1); }
    if(lv==='UG' && z0<16.5) continue; // earth-side openings: no glazing drawn
    if(o.kind==='garage'){
      const zm=(z0+z1)/2, wd=[0.27,0.17,0.11]; // sectional door in the same dark timber as the front door, horizontal joints
      shell.box(x0,ffl,zm-0.03,x1,head,zm+0.03,wd,MAT.WAL);
      for(let y=ffl+0.3;y<head-0.1;y+=0.3){ shell.box(x0,y-0.004,zm-0.034,x1,y+0.004,zm+0.034,[0.08,0.06,0.05],MAT.BLACK); }
      { const bk=[0.10,0.09,0.09], fw=0.06; // dark frame left/right/top, like the entrance door
        shell.box(x0,ffl,zm-0.045,x0+fw,head,zm+0.045,bk,MAT.BLACK); shell.box(x1-fw,ffl,zm-0.045,x1,head,zm+0.045,bk,MAT.BLACK); shell.box(x0,head-fw,zm-0.045,x1,head,zm+0.045,bk,MAT.BLACK); }
      rectObst(lv,x0,zm-0.03,x1,zm+0.03); continue;
    }
    if(lv==='UG' && z0>16.5 && x0>1.5 && x1<4.2){ // Haustür (UG Eingang, plan ug-2): dark timber pivot-style door with vertical bar handle + glass sidelights (ref. eingangstuer.jpeg)
      const g=L(lv,'glass'), f=L(lv,'shell'), zm=(z0+z1)/2, dx0=x0+(x1-x0-1.0)/2, dx1=dx0+1.0, hd=ffl+head-ffl, bk=[0.10,0.09,0.09], wd=[0.27,0.17,0.11];
      const fr=(a,b,c,d)=>f.box(a,c,zm-0.045,b,d,zm+0.045,bk,MAT.BLACK);
      g.box(x0,ffl+0.02,zm-0.01,dx0,head-0.04,zm+0.01,C.glass,MAT.GLASS); g.box(dx1,ffl+0.02,zm-0.01,x1,head-0.04,zm+0.01,C.glass,MAT.GLASS);
      fr(x0,x0+0.05,ffl,head); fr(x1-0.05,x1,ffl,head); fr(x0,x1,head-0.05,head); fr(dx0-0.03,dx0+0.02,ffl,head); fr(dx1-0.02,dx1+0.03,ffl,head); fr(x0,x1,ffl,ffl+0.03);
      f.box(dx0+0.02,ffl+0.03,zm-0.04,dx1-0.02,head-0.05,zm+0.04,wd,MAT.WAL);                       // door leaf
      [0.55,1.10,1.62].forEach(y=>f.box(dx0+0.02,ffl+y-0.006,zm+0.04,dx1-0.02,ffl+y+0.006,zm+0.043,[0.08,0.06,0.05],MAT.BLACK)); // panel grooves
      f.box(dx1-0.20,ffl+0.85,zm+0.04,dx1-0.17,ffl+1.95,zm+0.06,[0.20,0.13,0.09],MAT.BRASS);        // vertical bar handle
      f.box(dx1-0.20,ffl+0.85,zm+0.06,dx1-0.17,ffl+0.88,zm+0.10,[0.20,0.13,0.09],MAT.BRASS); f.box(dx1-0.20,ffl+1.92,zm+0.06,dx1-0.17,ffl+1.95,zm+0.10,[0.20,0.13,0.09],MAT.BRASS);
      continue;
    }
    const g=L(lv,'glass'), f=L(lv,'shell');
    const fw=0.05;
    if(alongX){
      const zm=(z0+z1)/2;
      g.box(x0,sill,zm-0.01,x1,head,zm+0.01,C.glass,MAT.GLASS);
      f.box(x0,sill,zm-0.04,x1,sill+fw,zm+0.04,C.black,MAT.BLACK); f.box(x0,head-fw,zm-0.04,x1,head,zm+0.04,C.black,MAT.BLACK);
      f.box(x0,sill,zm-0.04,x0+fw,head,zm+0.04,C.black,MAT.BLACK); f.box(x1-fw,sill,zm-0.04,x1,head,zm+0.04,C.black,MAT.BLACK);
      const nm=o.mul??Math.floor((x1-x0)/2.4); for(let i=1;i<=nm;i++){const xm=x0+(x1-x0)*i/(nm+1); f.box(xm-0.03,sill,zm-0.04,xm+0.03,head,zm+0.04,C.black,MAT.BLACK);}
      if(o.tr) f.box(x0,ffl+o.tr-0.03,zm-0.04,x1,ffl+o.tr+0.03,zm+0.04,C.black,MAT.BLACK);
      if(o.sill>0.4 && lv!=='DT') segObst(lv,x0,zm,x1,zm);
    } else {
      const xm=(x0+x1)/2;
      g.box(xm-0.01,sill,z0,xm+0.01,head,z1,C.glass,MAT.GLASS);
      f.box(xm-0.04,sill,z0,xm+0.04,sill+fw,z1,C.black,MAT.BLACK); f.box(xm-0.04,head-fw,z0,xm+0.04,head,z1,C.black,MAT.BLACK);
      f.box(xm-0.04,sill,z0,xm+0.04,head,z0+fw,C.black,MAT.BLACK); f.box(xm-0.04,sill,z1-fw,xm+0.04,head,z1,C.black,MAT.BLACK);
      const nm=o.mul??Math.floor((z1-z0)/2.4); for(let i=1;i<=nm;i++){const zm=z0+(z1-z0)*i/(nm+1); f.box(xm-0.04,sill,zm-0.03,xm+0.04,head,zm+0.03,C.black,MAT.BLACK);}
      if(o.tr) f.box(xm-0.04,ffl+o.tr-0.03,z0,xm+0.04,ffl+o.tr+0.03,z1,C.black,MAT.BLACK);
      if(o.sill>0.4 && lv!=='DT') segObst(lv,xm,z0,xm,z1);
    }
  }
}

// stairs (assumed geometry inside documented stair box)
function buildStair(lvFrom,lvTo,startH){
  const endH=LV[lvTo].ffl, rise=endH-startH, n=Math.round(rise/0.176), r=rise/n, T=n-1, k=4;
  const sW=Math.ceil((T-k)/2), sE=T-k-sW;
  const m=L(lvFrom,'shell');
  const col=C.cer, mat=MAT.CER;
  const tread=(pts,h)=>{ // pts 2D polygon
    const low=Math.max(startH-0.01,h-0.28);
    m.prism(pts,low,h,[0.82,0.80,0.76],mat,col);
    walkPolys.push({pts,h,lv:lvFrom});
  };
  const dW=(ST.zt-ST.z0)/sW;
  for(let j=0;j<sW;j++){ const za=ST.z0+j*dW, zb=za+dW; tread([[ST.x0,za],[ST.xm0,za],[ST.xm0,zb],[ST.x0,zb]], startH+(j+1)*r); }
  const cx=(ST.xm0+ST.xm1)/2, cz=ST.zt;
  const P=(th)=>{ const dx=Math.cos(th), dz=Math.sin(th); let t=1e9;
    if(dx<-1e-6) t=Math.min(t,(ST.x0-cx)/dx); if(dx>1e-6) t=Math.min(t,(ST.x1-cx)/dx); if(dz>1e-6) t=Math.min(t,(ST.z1-cz)/dz);
    return [cx+dx*t, cz+dz*t]; };
  for(let i=0;i<k;i++){
    const a=Math.PI-i*Math.PI/k, b=Math.PI-(i+1)*Math.PI/k;
    const pa=P(a), pb=P(b), pts=[[cx,cz],pa];
    // include rectangle corners between angles
    const corners=[[ST.x0,ST.z1,Math.atan2(ST.z1-cz,ST.x0-cx)],[ST.x1,ST.z1,Math.atan2(ST.z1-cz,ST.x1-cx)]];
    for(const c of corners){ if(c[2]<a && c[2]>b) pts.push([c[0],c[1]]); }
    pts.push(pb);
    tread(pts, startH+(sW+i+1)*r);
  }
  const dE=(ST.zt-ST.z0)/Math.max(sE,1);
  for(let j=0;j<sE;j++){ const zb=ST.zt-j*dE, za=zb-dE; tread([[ST.xm1,za],[ST.x1,za],[ST.x1,zb],[ST.xm1,zb]], startH+(sW+k+j+1)*r); }
  return {n,r:+r.toFixed(3)};
}
const stairInfo={};
stairInfo.UG=buildStair('UG','EG',-5.57);
stairInfo.EG=buildStair('EG','OG',LV.EG.ffl);
stairInfo.OG=buildStair('OG','DG',LV.OG.ffl);
stairInfo.DG=buildStair('DG','DT',LV.DG.ffl);
// stairwell guard at DT
(function(){ const m=L('DT','shell'); const h=5.70;
  m.box(ST.x0,h,ST.z0-0.02,ST.xm1,h+1.0,ST.z0+0.02,C.glass,MAT.GLASS); segObst('DT',ST.x0,ST.z0,ST.xm1,ST.z0);
  m.box(ST.x1-0.02,h,ST.z0,ST.x1+0.02,h+1.0,ST.z1,C.glass,MAT.GLASS); segObst('DT',ST.x1,ST.z0,ST.x1,ST.z1);
})();

// roof
(function(){
  const m=L('DT','roofcap');
  const top=(x,z)=>[x,roofTop(x,z),z], und=(x,z)=>[x,roofTop(x,z)-RF.th,z];
  const strips=[]; let xs=[RF.x0]; RF.cuts.forEach(c=>xs.push(c[0],c[1])); xs.push(RF.x1);
  for(let i=0;i<xs.length-1;i++) strips.push([xs[i],xs[i+1],i%2===1]);
  const face=(xa,xb,za,zb)=>{
    m.quad(top(xa,za),top(xb,za),top(xb,zb),top(xa,zb),C.roof,MAT.ROOF);
    m.quad(und(xa,za),und(xb,za),und(xb,zb),und(xa,zb),C.soffit,MAT.SOFFIT);
  };
  // NE slope full
  face(RF.x0,RF.x1,RF.z0,RF.yr);
  for(const [xa,xb,cut] of strips){ face(xa,xb,RF.yr,cut?RF.cutZ:RF.z1);
    if(cut){ // fascia & cheeks
      m.quad(top(xa,RF.cutZ),top(xb,RF.cutZ),und(xb,RF.cutZ),und(xa,RF.cutZ),C.black,MAT.BLACK);
      for(const x of [xa,xb]) m.quad(top(x,RF.cutZ),top(x,RF.z1),und(x,RF.z1),und(x,RF.cutZ),C.black,MAT.BLACK);
    }
  }
  // edges
  for(const x of [RF.x0,RF.x1]){
    m.quad(top(x,RF.z0),top(x,RF.yr),und(x,RF.yr),und(x,RF.z0),C.black,MAT.BLACK);
    m.quad(top(x,RF.yr),top(x,RF.z1),und(x,RF.z1),und(x,RF.yr),C.black,MAT.BLACK);
  }
  m.quad(top(RF.x0,RF.z0),top(RF.x1,RF.z0),und(RF.x1,RF.z0),und(RF.x0,RF.z0),C.black,MAT.BLACK);
  for(const [xa,xb] of strips) m.quad(top(xa,RF.z1),top(xb,RF.z1),und(xb,RF.z1),und(xa,RF.z1),C.black,MAT.BLACK);
  // gable infill above walls (NW) – documented wall at x=0..0.3 continues to roof
  // chimneys (3 flues seen on façade)
  const d=L('DT','roofcap');
  [[3.0,3.2],[7.9,6.6],[11.8,3.2]].forEach(([x,z])=>{ const b=roofTop(x,z)-0.3; d.box(x-0.18,b,z-0.18,x+0.18,b+1.05,z+0.18,[0.2,0.2,0.21],MAT.BLACK); });
})();
// DT glass partitions (lounge) – read from plan lines, not dimensioned
(function(){
  const g=L('DT','glass'), f=L('DT','roof'), h=5.70;
  const top=(x,z)=>dtWallTop(x,z);
  g.prism([[8.43,0.45],[8.47,0.45],[8.47,8.8],[8.43,8.8]],h,(x,z)=>top(x,Math.min(z,8.7)),C.glass,MAT.GLASS);
  f.box(8.40,h,4.2,8.50,h+2.3,4.3,C.black,MAT.BLACK);
  // DT parapets & railings: SW edge concrete + glass, SE edge glass
  const s=L('DT','shell');
  s.box(3.6,h,11.75,15.1,h+0.45,11.95,C.render,MAT.RENDER); g.box(3.6,h+0.45,11.84,15.1,h+1.05,11.86,C.glass,MAT.GLASS); segObst('DT',3.6,11.8,15.1,11.8);
  g.box(15.0,h,0.4,15.04,h+1.05,11.9,C.glass,MAT.GLASS); segObst('DT',15.0,0.4,15.0,11.9);
  // NE knee-wall glazing is in openings; pool (Liegepool 3.00×3.00, water depth 60–70 documented; raised rim assumed)
  const p=L('DT','shell'); const px0=9.3,pz0=0.55,px1=12.3,pz1=3.55;
  p.box(px0,h,pz0,px1,h+0.45,pz0+0.12,C.cer,MAT.CER); p.box(px0,h,pz1-0.12,px1,h+0.45,pz1,C.cer,MAT.CER);
  p.box(px0,h,pz0,px0+0.12,h+0.45,pz1,C.cer,MAT.CER); p.box(px1-0.12,h,pz0,px1,h+0.45,pz1,C.cer,MAT.CER);
  p.hquad(px0+0.12,pz0+0.12,px1-0.12,pz1-0.12,h+0.40,[0.25,0.55,0.62],MAT.WATER);
  rectObst('DT',px0,pz0,px1,pz1);
})();
// balconies railings (vertical bars per façades) and garage-roof parapet (natural stone per Südwestfassade)
function barRail(lv,x0,z0,x1,z1,h){
  const m=L(lv,'shell'); const len=Math.hypot(x1-x0,z1-z0), n=Math.floor(len/0.13);
  for(let i=0;i<=n;i++){ const t=i/n, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t; m.box(x-0.01,h,z-0.01,x+0.01,h+1.0,z+0.01,C.black,MAT.BLACK); }
  if(Math.abs(x1-x0)>Math.abs(z1-z0)) m.box(x0,h+0.98,z0-0.025,x1,h+1.03,z1+0.025,C.black,MAT.BLACK);
  else m.box(x0-0.025,h+0.98,z0,x1+0.025,h+1.03,z1,C.black,MAT.BLACK);
  m.box(Math.min(x0,x1)-0.02,h,Math.min(z0,z1)-0.02,Math.max(x0,x1)+0.02,h+0.05,Math.max(z0,z1)+0.02,C.black,MAT.BLACK);
  segObst(lv,x0,z0,x1,z1);
}
barRail('OG',0.05,11.5,16.1,11.5,-0.03); barRail('OG',0.05,9.0,0.05,11.5,-0.03); barRail('OG',16.1,1.3,16.1,11.5,-0.03); barRail('OG',15.1,1.3,16.1,1.3,-0.03); barRail('OG',13.1,0.05,15.25,0.05,-0.03); // E strip: outer edge x 16.15 from z 1.3 to the S edge along its whole length (OG plan)
barRail('DG',0.05,11.5,15.25,11.5,2.79); barRail('DG',0.05,9.0,0.05,11.5,2.79); barRail('DG',15.25,0.05,15.25,11.5,2.79); barRail('DG',13.1,0.05,15.25,0.05,2.79);
(function(){ const s=L('EG','shell'), h=-2.78;
  // garage roof + Sitzplatz E edge: black bar railing (same as the balconies) instead of the stone parapet; grass roof fills up to the rails
  s.box(0.95,-3.15,11.35,15.1,-2.735,17.3,[0.42,0.50,0.30],MAT.GRASS,true); s.hquad(0.95,11.35,15.1,17.3,-3.15,C.render,MAT.RENDER); // underside = plain ceiling of the UG Eingang/garages
  barRail('EG',1.0,17.2,15.0,17.2,-2.75); barRail('EG',15.0,9.0,15.0,17.2,-2.75); barRail('EG',1.05,11.2,1.05,17.2,-2.75);
})();

// terrain
(function(){
  const t=M.terrain, m=L('site','terrain');
  const H=(i,j)=>t.h[j][i];
  for(let j=0;j<t.ny-1;j++) for(let i=0;i<t.nx-1;i++){
    if(t.cells[j][i]!=='1') continue;
    const x0=t.x0+i*t.step, z0=t.y0+j*t.step, x1=x0+t.step, z1=z0+t.step;
    m.quad([x0,H(i,j),z0],[x1,H(i+1,j),z0],[x1,H(i+1,j+1),z1],[x0,H(i,j+1),z1],[0.42,0.50,0.30],MAT.GRASS);
  }
  // street strip (Rofna)
  const s=L('site','terrain'); s.quad([-10,-7.0,19.2],[25,-7.0,19.2],[25,-7.3,23],[-10,-7.3,23],[0.36,0.36,0.37],MAT.CONC);
})();
function terrainH(x,z){
  const t=M.terrain; const fi=(x-t.x0)/t.step, fj=(z-t.y0)/t.step; const i=Math.floor(fi), j=Math.floor(fj);
  if(i<0||j<0||i>=t.nx-1||j>=t.ny-1) return null; if(t.cells[j][i]!=='1') return null;
  const u=fi-i,v=fj-j; const h=t.h; return (h[j][i]*(1-u)+h[j][i+1]*u)*(1-v)+(h[j+1][i]*(1-u)+h[j+1][i+1]*u)*v;
}

// West of the house: concrete outdoor stair from the street (-6.62) up to the EG level (-2.75) – plan UG + EG: treads at z 22.01 -> 14.29 (30 x ~0.257 m), x -1.60..-0.40; landing north of it at EG level
(function(){ const m=L('site','terrain'), x0=-1.6, x1=-0.4, zt=22.01, zTop=14.29, n=30, tr=(zt-zTop)/n, y0=-6.62, yTop=-2.75, ry=(yTop-y0)/n;
  for(let k=0;k<n;k++){ const za=zt-tr*(k+1), zb=zt-tr*k, top=y0+ry*(k+1);
    m.box(x0,-8.0,za,x1,top,zb,C.conc,MAT.CONC); walkRects.push({x0,z0:za,x1,z1:zb,h:top,lv:'UG'}); }
  m.box(x0,-8.0,11.7,x1,yTop,zTop,C.conc,MAT.CONC); walkRects.push({x0,z0:11.7,x1,z1:zTop,h:yTop,lv:'EG'});
  // gravel forecourt in front of the garages/entrance (between the side walls, up to the street)
  const gx0=-0.4, gx1=15.1, gz0=17.3, gz1=21.84, st=0.5, gc=[0.66,0.63,0.58];
  const nx=Math.ceil((gx1-gx0)/st), nz=Math.ceil((gz1-gz0)/st);
  const P=(i,j)=>{ const x=Math.min(gx0+i*st,gx1), z=Math.min(gz0+j*st,gz1); return [x,(terrainH(x,z)??-6.6)+0.03,z]; };
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ m.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),gc,MAT.GRAVEL); }
})();

// Vordach over the garage/entrance front (UG): 1.00 m deep, exposed concrete, 5 recessed spots evenly spread along the front (owner request; extents assumed)
(function(){ const m=L('UG','shell'), x0=-0.4, x1=15.1, z0=17.36, z1=18.36, yb=-3.55, yt=-3.35, n=5;
  m.box(x0,yb,z0,x1,yt,z1,C.conc,MAT.CONC); // exposed concrete like the outdoor stair
  for(let i=0;i<n;i++){ const x=x0+(x1-x0)*(i+0.5)/n; m.cyl(x,(z0+z1)/2,0.07,yb-0.006,yb,[1.0,0.84,0.60],MAT.EMIS,20); m.cyl(x,(z0+z1)/2,0.085,yb-0.003,yb,C.black,MAT.BLACK,20); }
})();

// Blossoming cherry tree east of the house, upper (north) quarter, on the neighbouring land (ref. cherry-blossom.jpg; position/size assumed)
function blossomTree(tx,tz,pink,seed,sc){ const m=L('site','terrain'), gy=(terrainH(tx,tz)??-1.05);
  const h=(n)=>{ const v=Math.sin((n+seed)*127.1+311.7)*43758.5453; return v-Math.floor(v); };
  const bark=[0.20,0.15,0.13];
  function tube(a,b,r0,r1){ const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], l=Math.hypot(...d), u=d.map(v=>v/l);
    let t=Math.abs(u[1])<0.9?[0,1,0]:[1,0,0]; const p1=[u[1]*t[2]-u[2]*t[1],u[2]*t[0]-u[0]*t[2],u[0]*t[1]-u[1]*t[0]], n1=Math.hypot(...p1), e1=p1.map(v=>v/n1);
    const e2=[u[1]*e1[2]-u[2]*e1[1],u[2]*e1[0]-u[0]*e1[2],u[0]*e1[1]-u[1]*e1[0]];
    const ring=(c,r)=>[[1,0],[0,1],[-1,0],[0,-1]].map(([x,y])=>[c[0]+(e1[0]*x+e2[0]*y)*r,c[1]+(e1[1]*x+e2[1]*y)*r,c[2]+(e1[2]*x+e2[2]*y)*r]);
    const A=ring(a,r0), B=ring(b,r1); for(let i=0;i<4;i++){ const j=(i+1)%4; m.quad(A[i],A[j],B[j],B[i],bark,MAT.PLAIN); } }
  const T=[tx,gy,tz], top=[tx+0.10,gy+2.3,tz-0.05];
  tube(T,top,0.22,0.15);
  const limbs=[[1.0,0.3,2.9,0.5],[-0.9,0.5,2.8,-0.3],[0.2,1.3,3.1,0.6],[-0.4,-1.2,3.2,-0.6],[1.6,-0.4,3.7,0.3],[-1.5,-0.1,3.6,-0.5],[0.6,0.9,4.2,-0.9],[-0.5,0.8,4.4,0.7]]; // [dx,dz,top y,...] main limbs from the fork
  limbs.forEach(([dx,dz,ty],i)=>{ const e=[top[0]+dx*1.5,gy+ty+1.1,top[2]+dz*1.5]; tube(top,e,0.11,0.05); const mid=[(top[0]+e[0])/2,(top[1]+e[1])/2,(top[2]+e[2])/2];
    tube(mid,[mid[0]+dx*0.9,e[1]+0.5,mid[2]-dz*0.8],0.05,0.025); });
  const cx=top[0], cz=top[2], cy=gy+4.7;
  for(let i=0;i<260;i++){ const u=h(i+1)*6.283, v=(h(i+400)-0.5)*2, rr=Math.sqrt(Math.max(0,1-v*v))*(0.35+0.65*Math.pow(h(i+800),0.5)),
      x=cx+Math.cos(u)*rr*3.0, z=cz+Math.sin(u)*rr*2.8, y=cy+v*1.9-0.3*rr*rr*2, r=0.26+0.26*h(i+1200), c=pink[Math.floor(h(i+1600)*4)%4], k=0.94+0.12*h(i+2000);
    [[r*0.75,0],[r,0.13],[r*0.75,0.26]].forEach(([rad,dy])=>m.cyl(x,z,rad,y+dy,y+dy+0.14,[c[0]*k,c[1]*k,c[2]*k],MAT.FABRIC,8)); }
}
blossomTree(19.6,2.6,[[0.94,0.66,0.79],[0.88,0.53,0.71],[0.97,0.78,0.86],[0.82,0.46,0.66]],0,1);
blossomTree(23.2,7.6,[[0.99,0.98,0.97],[0.94,0.92,0.93],[1.0,0.97,0.98],[0.90,0.89,0.91]],37,1); // second tree further down the slope and further east, white blossom


// Corner planter left of the entrance door with a small olive-type tree, low grasses and two uplights (ref. garage_baum.jpeg; position/size assumed)
(function(){ const m=L('UG','shell'), x0=-0.32, x1=1.15, z0=17.38, z1=18.12, yb=-6.60, yt=-6.10, t=0.10, g=[0.34,0.42,0.28];
  m.box(x0,yb,z0,x1,yt,z0+t,C.white,MAT.FACADE); m.box(x0,yb,z1-t,x1,yt,z1,C.white,MAT.FACADE); m.box(x0,yb,z0+t,x0+t,yt,z1-t,C.white,MAT.FACADE); m.box(x1-t,yb,z0+t,x1,yt,z1-t,C.white,MAT.FACADE);
  m.box(x0+t,yb,z0+t,x1-t,yt-0.06,z1-t,[0.16,0.11,0.08],MAT.PLAIN);                       // soil
  rectObst('UG',x0,z0,x1,z1);
  const tx=0.42, tz=17.80, h2=(n)=>{ const v=Math.sin(n*78.233+12.9898)*43758.5453; return v-Math.floor(v); };
  m.cyl(tx,tz,0.030,yt-0.06,yt+1.20,[0.30,0.24,0.18],MAT.PLAIN,8); m.cyl(tx+0.05,tz-0.02,0.018,yt+0.9,yt+1.75,[0.30,0.24,0.18],MAT.PLAIN,6); m.cyl(tx-0.06,tz+0.03,0.016,yt+0.95,yt+1.65,[0.30,0.24,0.18],MAT.PLAIN,6); // trunk + two stems
  { const h=(n)=>{ const v=Math.sin(n*127.1+311.7)*43758.5453; return v-Math.floor(v); }; // loose olive-like crown: many small foliage discs in an ellipsoid
    for(let i=0;i<46;i++){ const u=h(i+1)*6.283, v=(h(i+50)-0.5)*2, rr=Math.sqrt(1-v*v)*Math.pow(h(i+99),0.6), cy=yt+1.65+v*0.62;
      const x=tx+Math.cos(u)*rr*0.50*(1-0.25*v*v), z=tz+Math.sin(u)*rr*0.42, r=0.09+0.07*h(i+7), k=0.85+0.3*h(i+33);
      m.cyl(x,z,r,cy,cy+0.10,[0.40*k,0.48*k,0.35*k],MAT.FABRIC,7); } }
  for(let i=0;i<34;i++){ const a=i*2.4, r=0.12+0.42*h2(i), x=Math.min(x1-t-0.04,Math.max(x0+t+0.04,tx+Math.cos(a)*r*1.15)), z=Math.min(z1-t-0.04,Math.max(z0+t+0.04,tz+Math.sin(a)*r*0.8)); m.cyl(x,z,0.022,yt-0.06,yt+0.18+0.22*h2(i+5),g,MAT.FABRIC,4); } // grass blades
  [0.15,0.75].forEach(x=>{ m.cyl(x,17.62,0.03,yt-0.06,yt-0.04,[1.0,0.84,0.60],MAT.EMIS,12); L('UG','glass').quad([x-0.55,yt,17.365],[x+0.55,yt,17.365],[x+0.55,-3.56,17.365],[x-0.55,-3.56,17.365],[x,yt,0],MAT.GLOW); }); // uplights + evening cones
})();

// Up/down wall lights on the UG front (ref. lampe_eingang.jpeg): black cylinder with glowing rims, either side of the front door and between the two garage doors (positions assumed)
(function(){ const m=L('UG','shell'), zf=17.36, yc=-6.45+1.70, blk=[0.08,0.08,0.09], glow=[1.0,0.84,0.60];
  [1.45,4.40,11.20].forEach(x=>{
    m.box(x-0.03,yc-0.10,zf-0.005,x+0.03,yc+0.10,zf+0.02,blk,MAT.BLACK);                       // back plate
    L('UG','glass').quad([x-0.75,-6.44,zf+0.005],[x+0.75,-6.44,zf+0.005],[x+0.75,-3.56,zf+0.005],[x-0.75,-3.56,zf+0.005],[x,yc,0],MAT.GLOW); // evening light cones
    m.cyl(x,zf+0.055,0.038,yc-0.12,yc+0.12,blk,MAT.BLACK,20);                                   // body
    m.cyl(x,zf+0.055,0.033,yc+0.12,yc+0.126,glow,MAT.EMIS,20); m.cyl(x,zf+0.055,0.033,yc-0.126,yc-0.12,glow,MAT.EMIS,20); // light emitting up + down
  });
})();

// ---------- design layer: interiors (proposals unless noted) ----------
window.__buildDesign && window.__buildDesign({L,MB,C,MAT,LV,TOP,solidBoxes,obstacles,rectObst,segObst});

// ceiling downlights (design) – simple grid per room
M.rooms.forEach(r=>{
  if(r.level==='DT' || /Balkon|Sitzplatz|Zugang|Lift|Garage|Dachterrasse/.test(r.name)) return;
  const top=TOP[r.level]; if(top==null) return;
  const d=L(r.level,'design');
  for(const q of r.rects){
    const w=q[2]-q[0], dz=q[3]-q[1]; if(w<0.8||dz<0.8) continue;
    const nx=Math.max(1,Math.round(w/1.6)), nz=Math.max(1,Math.round(dz/1.6));
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){
      const x=q[0]+w*(i+0.5)/nx, z=q[1]+dz*(j+0.5)/nz;
      d.box(x-0.045,top-0.006,z-0.045,x+0.045,top-0.001,z+0.045,[1.0,0.86,0.66],MAT.EMIS);
    }
  }
});

// ---------- GL ----------
const cv=document.getElementById('c');
const gl=cv.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
if(!gl){ document.getElementById('nogl').hidden=false; return; }
const VS=`attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute float aM;
uniform mat4 uVP;varying vec3 vP;varying vec3 vN;varying vec3 vC;varying float vM;
void main(){vP=aP;vN=aN;vC=aC;vM=aM;gl_Position=uVP*vec4(aP,1.0);}`;
const FS=`precision highp float;varying vec3 vP;varying vec3 vN;varying vec3 vC;varying float vM;
uniform vec3 uEye;uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uSky;uniform vec3 uGnd;uniform vec3 uFog;
uniform vec3 uOak;uniform vec3 uFront;uniform vec3 uPlas;uniform vec3 uFacade;uniform float uEve;uniform float uTime;uniform float uGlass;uniform float uFogD;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1.0,0.0)),f.x),mix(h1(i+vec2(0.0,1.0)),h1(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.0;a*=0.5;}return s;}
float grout(vec2 q,vec2 sz,float w){vec2 f=fract(q/sz)*sz;vec2 e=min(f,sz-f);return smoothstep(0.0,w,min(e.x,e.y));}
void main(){
 vec3 N=normalize(vN);vec3 V=normalize(uEye-vP);if(dot(N,V)<0.0)N=-N;
 int m=int(vM+0.5);vec3 c=vC;float spec=0.0;float alpha=1.0;bool unlit=false;
 vec2 uv=abs(N.y)>0.6?vP.xz:(abs(N.x)>0.6?vP.zy:vP.xy);
 if(m==1){vec2 q=vP.xz;float row=floor(q.y/0.19);float off=h1(vec2(row,3.0))*2.2;float col=floor((q.x+off)/2.1);float r=h1(vec2(row,col));
   c=uOak*(0.80+0.32*r);float g=fbm(vec2(q.x*2.0+r*9.0,q.y*55.0));c*=0.82+0.32*g;
   float e=min(fract(q.y/0.19),1.0-fract(q.y/0.19));c*=mix(0.62,1.0,smoothstep(0.0,0.035,e));
   float ex=fract((q.x+off)/2.1);c*=mix(0.7,1.0,smoothstep(0.0,0.004,min(ex,1.0-ex)));spec=0.10;}
 else if(m==2){c=vC*(0.95+0.06*fbm(uv*3.0));c*=mix(0.80,1.0,grout(uv,vec2(0.6,0.6),0.006));spec=0.12;}
 else if(m==3){float s=fbm(vec2(uv.x*1.2,uv.y*14.0));c=vC*(0.90+0.14*s);c*=1.0-0.10*smoothstep(0.72,0.8,fbm(uv*9.0));c*=mix(0.85,1.0,grout(uv,vec2(1.2,0.6),0.004));spec=0.08;}
 else if(m==4){float v=fbm(uv*1.7+vec2(fbm(uv*3.0)*2.0));float vein=smoothstep(0.02,0.0,abs(v-0.5));c=vC*(0.94+0.08*fbm(uv*6.0));c=mix(c,vec3(0.62,0.52,0.40),vein*0.55);spec=0.35;}
 else if(m==5){alpha=0.22;spec=0.6;}
 else if(m==6){float g=fbm(vec2(uv.x*30.0,uv.y*2.0));c=vC*(0.78+0.4*g);spec=0.12;}
 else if(m==7){c=uPlas*(0.97+0.05*fbm(uv*2.5));}
 else if(m==8){float s=fract(vP.x/0.52);c=vC*(0.9+0.12*fbm(uv*0.8));c*=mix(0.55,1.0,smoothstep(0.0,0.02,min(s,1.0-s)));spec=0.25;}
 else if(m==9){c=vC*(0.9+0.16*fbm(uv*4.0));}
 else if(m==10){c=vC*(0.75+0.4*fbm(vP.xz*0.6))*(0.9+0.15*n2(vP.xz*9.0));}
 else if(m==11){c=vC+0.08*sin(vP.x*9.0+uTime*1.5)*sin(vP.z*7.0+uTime);spec=0.8;}
 else if(m==12){unlit=true;c=vC*(0.85+1.2*uEve);}
 else if(m==13){c=uFront*(0.98+0.04*fbm(uv*3.0));spec=0.08;}
 else if(m==14){c=vC*(0.96+0.05*fbm(uv*5.0));}
 else if(m==24){float rh=0.40;float ry=floor(uv.y/rh);float w=0.75+0.6*h1(vec2(ry,3.1));float qx=uv.x/w+3.0*h1(vec2(ry,7.7));float id=floor(qx);
  vec2 cl=vec2(fract(qx)*w,fract(uv.y/rh)*rh);float e=min(min(cl.x,w-cl.x),min(cl.y,rh-cl.y));float jt=smoothstep(0.004,0.012,e);
  float r=h1(vec2(id,ry));float rg=0.5*fbm(uv*18.0+r*9.0)+0.5*fbm(uv*70.0);
  c=vC*(0.72+0.5*r)*(0.68+0.65*rg);c+=vec3(0.10)*smoothstep(0.70,0.88,fbm(uv*28.0+id*1.7));c*=mix(0.22,1.0,jt);spec=0.05;}
 else if(m==26){float rh=0.38;float ry=floor(uv.y/rh);float w=0.80+0.45*h1(vec2(ry,5.3));float qx=uv.x/w+4.0*h1(vec2(ry,9.1));float id=floor(qx); // large rough-cut granite blocks (ref. shopping.webp)
  vec2 cl=vec2(fract(qx)*w,fract(uv.y/rh)*rh);float e=min(min(cl.x,w-cl.x),min(cl.y,rh-cl.y));float jt=smoothstep(0.006,0.022,e),bv=smoothstep(0.0,0.06,e);
  float r=h1(vec2(id,ry));c=vec3(0.76,0.75,0.77)*(0.80+0.30*r)*(0.75+0.5*n2(uv*200.0))*(0.85+0.3*fbm(uv*14.0+r*7.0));
  c*=1.0-0.35*step(0.82,n2(uv*330.0));c*=0.8+0.2*bv;c*=mix(0.30,1.0,jt);spec=0.04;}
 else if(m==28){vec2 sz=vec2(1.2,0.6);vec2 id=floor(uv/sz);float r=h1(id);vec2 p=uv*0.9+r*13.0; // dark slate-look ceramic 120×60 (ref. bad_mario/platte_bad_mario.jpeg)
  float s=fbm(p*1.3+vec2(fbm(p*2.1)*1.5));c=vC*(0.75+0.55*s)*(0.9+0.2*n2(uv*60.0));
  c=mix(c,vec3(0.36,0.25,0.18),smoothstep(0.52,0.72,fbm(p*0.9+5.0))*0.6);c=mix(c,vec3(0.19,0.22,0.26),smoothstep(0.5,0.7,fbm(p*1.1+11.0))*0.45);
  c=mix(c,vec3(0.55,0.53,0.50),smoothstep(0.005,0.0,abs(fbm(p*1.6+3.0)-0.5))*smoothstep(0.55,0.7,fbm(p*0.7+21.0))*0.45);c*=mix(0.6,1.0,grout(uv,sz,0.003));spec=0.10;}
 else if(m==29){c=vC*(0.72+0.55*n2(uv*260.0))*(0.9+0.2*fbm(uv*8.0));c+=vec3(0.07)*step(0.92,n2(uv*420.0));spec=0.12;} // black granite (honed, fine grain)
 else if(m==27){unlit=true;vec2 d=vP.xy-vC.xy;float ay=abs(d.y);float hw=0.05+0.42*ay;float k=clamp(1.0-abs(d.x)/hw,0.0,1.0);k=k*k*(3.0-2.0*k);float f=exp(-ay*1.5)*smoothstep(0.10,0.16,ay);c=vec3(1.0,0.78,0.46);alpha=uEve*0.75*k*f;} // wall-light cone (evening only), vC = lamp x,y
 else if(m==25){float n1=n2(uv*95.0),n3=n2(uv*38.0+7.0);c=vC*(0.62+0.5*n1)*(0.85+0.3*n3)*(0.92+0.16*fbm(uv*5.0));spec=0.02;}
 else if(m==23){c=uFacade*(0.96+0.05*fbm(uv*5.0));}
 else if(m==15){vec2 q=uv*vec2(2.2,3.4);vec2 id=floor(q+vec2(0.5*floor(q.y),0.0));float r=h1(id);c=vC*(0.72+0.45*r)*(0.9+0.15*fbm(uv*6.0));c*=mix(0.45,1.0,grout(q+vec2(0.5*floor(q.y),0.0),vec2(1.0,1.0),0.06));}
 else if(m==16){c=vC*(0.9+0.2*n2(uv*40.0));}
 else if(m==17){spec=0.15;}
 else if(m==18){spec=0.7;c=vC*(0.9+0.1*fbm(uv*20.0));}
 else if(m==19){unlit=true;float f=fbm(vec2(vP.x*6.0,vP.y*4.0-uTime*2.5));c=mix(vec3(1.0,0.35,0.05),vec3(1.0,0.85,0.4),f)*(0.7+0.6*f);}
 else if(m==20){float bd=floor(uv.x/0.14);float r=h1(vec2(bd,1.7));float fx=fract(uv.x/0.14); // stained fir boards (gebeizte Tanne): amber-brown, ring figure + dark brushed streaks
  float ring=0.5+0.5*sin(uv.x*70.0+fbm(uv*vec2(3.0,0.8))*9.0);float st=n2(vec2(uv.x*140.0+r*30.0,uv.y*2.2));
  float t=clamp(0.30+0.35*ring+0.25*fbm(vec2(uv.x*8.0,uv.y*0.7))+0.25*(r-0.5),0.0,1.0);
  vec3 wc=mix(vec3(0.34,0.19,0.09),vec3(0.74,0.49,0.26),t);wc*=0.80+0.35*st;c=wc*mix(0.45,1.0,smoothstep(0.0,0.02,min(fx,1.0-fx)));}
 else if(m==21){c=vC*(0.97+0.04*fbm(uv*3.0));}
 else if(m==22){c=vC*(0.9+0.12*n2(uv*60.0));}
 vec3 col;
 if(unlit){col=c;}else{
  float dif=max(dot(N,uSun),0.0);
  vec3 hemi=mix(uGnd,uSky,N.y*0.5+0.5);
  vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.0),48.0)*spec;
  col=c*(hemi+uSunC*dif)+uSunC*sp;
  if(m==20&&N.y<-0.5) col=c*(hemi+vec3(0.45)); // timber undersides (balcony soffits, roof boarding): light bounced from terraces/ground so the wood reads like the wall cladding
  // warm interior spill in evening
  col+=c*uEve*vec3(0.55,0.40,0.24)*(0.6+0.4*N.y);
 }
 if(m==5){col=mix(col,uSky*1.1,0.35);}
 float d=length(uEye-vP);float fg=1.0-exp(-d*uFogD);
 col=mix(col,uFog,fg*0.85);
 col=pow(col,vec3(1.0/1.12));
 gl_FragColor=vec4(col,alpha);
}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const A={P:gl.getAttribLocation(prog,'aP'),N:gl.getAttribLocation(prog,'aN'),C:gl.getAttribLocation(prog,'aC'),M:gl.getAttribLocation(prog,'aM')};
const U={};['uVP','uEye','uSun','uSunC','uSky','uGnd','uFog','uOak','uFront','uPlas','uFacade','uEve','uTime','uGlass','uFogD'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
let triCount=0;
for(const k in layers){ const Ly=layers[k]; const arr=new Float32Array(Ly.mb.a); Ly.count=arr.length/10; triCount+=Ly.count/3;
  Ly.vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,Ly.vbo); gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW); Ly.mb=null; }
function bindLayer(Ly){ gl.bindBuffer(gl.ARRAY_BUFFER,Ly.vbo); const s=40;
  gl.enableVertexAttribArray(A.P);gl.vertexAttribPointer(A.P,3,gl.FLOAT,false,s,0);
  gl.enableVertexAttribArray(A.N);gl.vertexAttribPointer(A.N,3,gl.FLOAT,false,s,12);
  gl.enableVertexAttribArray(A.C);gl.vertexAttribPointer(A.C,3,gl.FLOAT,false,s,24);
  gl.enableVertexAttribArray(A.M);gl.vertexAttribPointer(A.M,1,gl.FLOAT,false,s,36); }

// ---------- math ----------
function persp(f,a,n,fa){const t=1/Math.tan(f/2);return [t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0];}
function lookAt(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2];let l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
 let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz);xx/=l;xy/=l;xz/=l;
 const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
 return [xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1];}
function mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;}
function inv(m){const inv=new Array(16);
inv[0]=m[5]*m[10]*m[15]-m[5]*m[11]*m[14]-m[9]*m[6]*m[15]+m[9]*m[7]*m[14]+m[13]*m[6]*m[11]-m[13]*m[7]*m[10];
inv[4]=-m[4]*m[10]*m[15]+m[4]*m[11]*m[14]+m[8]*m[6]*m[15]-m[8]*m[7]*m[14]-m[12]*m[6]*m[11]+m[12]*m[7]*m[10];
inv[8]=m[4]*m[9]*m[15]-m[4]*m[11]*m[13]-m[8]*m[5]*m[15]+m[8]*m[7]*m[13]+m[12]*m[5]*m[11]-m[12]*m[7]*m[9];
inv[12]=-m[4]*m[9]*m[14]+m[4]*m[10]*m[13]+m[8]*m[5]*m[14]-m[8]*m[6]*m[13]-m[12]*m[5]*m[10]+m[12]*m[6]*m[9];
inv[1]=-m[1]*m[10]*m[15]+m[1]*m[11]*m[14]+m[9]*m[2]*m[15]-m[9]*m[3]*m[14]-m[13]*m[2]*m[11]+m[13]*m[3]*m[10];
inv[5]=m[0]*m[10]*m[15]-m[0]*m[11]*m[14]-m[8]*m[2]*m[15]+m[8]*m[3]*m[14]+m[12]*m[2]*m[11]-m[12]*m[3]*m[10];
inv[9]=-m[0]*m[9]*m[15]+m[0]*m[11]*m[13]+m[8]*m[1]*m[15]-m[8]*m[3]*m[13]-m[12]*m[1]*m[11]+m[12]*m[3]*m[9];
inv[13]=m[0]*m[9]*m[14]-m[0]*m[10]*m[13]-m[8]*m[1]*m[14]+m[8]*m[2]*m[13]+m[12]*m[1]*m[10]-m[12]*m[2]*m[9];
inv[2]=m[1]*m[6]*m[15]-m[1]*m[7]*m[14]-m[5]*m[2]*m[15]+m[5]*m[3]*m[14]+m[13]*m[2]*m[7]-m[13]*m[3]*m[6];
inv[6]=-m[0]*m[6]*m[15]+m[0]*m[7]*m[14]+m[4]*m[2]*m[15]-m[4]*m[3]*m[14]-m[12]*m[2]*m[7]+m[12]*m[3]*m[6];
inv[10]=m[0]*m[5]*m[15]-m[0]*m[7]*m[13]-m[4]*m[1]*m[15]+m[4]*m[3]*m[13]+m[12]*m[1]*m[7]-m[12]*m[3]*m[5];
inv[14]=-m[0]*m[5]*m[14]+m[0]*m[6]*m[13]+m[4]*m[1]*m[14]-m[4]*m[2]*m[13]-m[12]*m[1]*m[6]+m[12]*m[2]*m[5];
inv[3]=-m[1]*m[6]*m[11]+m[1]*m[7]*m[10]+m[5]*m[2]*m[11]-m[5]*m[3]*m[10]-m[9]*m[2]*m[7]+m[9]*m[3]*m[6];
inv[7]=m[0]*m[6]*m[11]-m[0]*m[7]*m[10]-m[4]*m[2]*m[11]+m[4]*m[3]*m[10]+m[8]*m[2]*m[7]-m[8]*m[3]*m[6];
inv[11]=-m[0]*m[5]*m[11]+m[0]*m[7]*m[9]+m[4]*m[1]*m[11]-m[4]*m[3]*m[9]-m[8]*m[1]*m[7]+m[8]*m[3]*m[5];
inv[15]=m[0]*m[5]*m[10]-m[0]*m[6]*m[9]-m[4]*m[1]*m[10]+m[4]*m[2]*m[9]+m[8]*m[1]*m[6]-m[8]*m[2]*m[5];
let det=m[0]*inv[0]+m[1]*inv[4]+m[2]*inv[8]+m[3]*inv[12];det=1/det;return inv.map(v=>v*det);}

// ---------- state ----------
const S = { mode:'orbit', level:'all', design:true, ceilings:true, roof:true, evening:false, oak:'smoked', fronts:'greige', facade:'current',
  orbit:{tx:7.3,ty:-1.0,tz:8.5,dist:36,yaw:-0.75,pitch:0.42},
  walk:{x:6.2,z:6.2,feet:0,yaw:0.9,pitch:-0.05,vy:0}, moveF:0, moveR:0, keys:{} };
const START = {UG:[3.0,14.5,-6.45,0.0],EG:[9.8,7.6,-2.75,0.2],OG:[5.6,7.4,0,0.75],DG:[3.2,4.0,2.82,1.2],DT:[4.0,5.0,5.70,1.7]};
const OAK = {smoked:[0.36,0.26,0.19], natural:[0.66,0.52,0.36]};
const FRONTS = {greige:[0.78,0.75,0.71], walnut:[0.33,0.23,0.16]};
const FACADE = {current:[0.96,0.96,0.95], white:[1.0,1.0,1.0]};

function levelOfFeet(y){ let best='UG'; for(const lv of ORDER){ if(y>=LV[lv].ffl-0.95) best=lv; } return best; }
function currentLevel(){ return S.mode==='walk' ? levelOfFeet(S.walk.feet) : (S.level==='all'?'DT':S.level); }
function layerVisible(Ly){
  if(Ly.lv==='site') return true;
  const idx=ORDER.indexOf(Ly.lv);
  if(Ly.cat==='floorD' && !S.design) return false;
  if(Ly.cat==='floorA' && S.design) return false;
  if(Ly.cat==='design' && !S.design) return false;
  if(S.mode==='orbit'){
    if(S.level==='all'){ if(Ly.cat==='roofcap') return S.roof; return true; }
    const li=ORDER.indexOf(S.level);
    if(idx>li) return false;
    if(Ly.cat==='roofcap') return false;
    if(S.level==='DT' && Ly.lv==='DT' && Ly.cat==='roof') return true;
    return true;
  } else {
    if(S.ceilings) { if(Ly.cat==='roofcap') return S.roof; return true; }
    const li=ORDER.indexOf(levelOfFeet(S.walk.feet));
    if(idx>li) return false; if(Ly.cat==='roofcap') return false; return true;
  }
}
// ---------- ground & collision ----------
function pip(pts,x,z){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))c=!c;}return c;}
function groundAt(x,z,feet){
  let best=-1e9;
  for(const r of walkRects){ if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1&&r.h<=feet+0.75&&r.h>best) best=r.h; }
  for(const p of walkPolys){ if(p.h<=feet+0.75&&p.h>best&&pip(p.pts,x,z)) best=p.h; }
  const t=terrainH(x,z); if(t!==null&&t<=feet+0.75&&t>best) best=t;
  return best;
}
function collide(lv,x,z,r){
  const segs=obstacles[lv].concat(S.design?solidBoxes[lv]:[]);
  for(let it=0;it<3;it++){
    for(const s of segs){
      const ax=s[0],az=s[1],bx=s[2],bz=s[3],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1e-9;
      let t=((x-ax)*dx+(z-az)*dz)/l2;t=Math.max(0,Math.min(1,t));
      const px=ax+dx*t,pz=az+dz*t;let ex=x-px,ez=z-pz;const d=Math.hypot(ex,ez);
      if(d<r){ if(d<1e-6){ex=-dz;ez=dx;const l=Math.hypot(ex,ez)||1;ex/=l;ez/=l;} else {ex/=d;ez/=d;} x=px+ex*r;z=pz+ez*r; }
    }
  }
  return [x,z];
}
function roomAt(x,z,feet,lv){
  let best=null;
  for(const r of M.rooms){ if(lv && r.level!==lv) continue; if(Math.abs(r.ffl-feet)>0.9) continue;
    for(const q of r.rects){ if(x>=q[0]&&x<=q[2]&&z>=q[1]&&z<=q[3]) { if(!best||Math.abs(r.ffl-feet)<Math.abs(best.ffl-feet)) best=r; } } }
  return best;
}

// ---------- render ----------
let W=1,H=1,dpr=1;
function resize(){ dpr=Math.min(window.devicePixelRatio||1,2); W=cv.clientWidth; H=cv.clientHeight; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
window.addEventListener('resize',resize); resize();
let VP=null, eyeP=[0,0,0];
function camera(){
  const asp=W/H;
  if(S.mode==='orbit'){
    const o=S.orbit; const e=[o.tx+o.dist*Math.cos(o.pitch)*Math.sin(o.yaw), o.ty+o.dist*Math.sin(o.pitch), o.tz+o.dist*Math.cos(o.pitch)*Math.cos(o.yaw)];
    eyeP=e; VP=mul(persp(0.9,asp,0.2,600),lookAt(e,[o.tx,o.ty,o.tz],[0,1,0]));
  } else {
    const w=S.walk; const e=[w.x,w.feet+1.62,w.z];
    const f=[-Math.sin(w.yaw)*Math.cos(w.pitch),Math.sin(w.pitch),-Math.cos(w.yaw)*Math.cos(w.pitch)];
    eyeP=e; VP=mul(persp(asp<1?1.25:1.05,asp,0.05,400),lookAt(e,[e[0]+f[0],e[1]+f[1],e[2]+f[2]],[0,1,0]));
  }
}
const t0=performance.now();
function draw(){
  camera();
  gl.viewport(0,0,cv.width,cv.height);
  const eve=S.evening;
  const sky=eve?[0.10,0.12,0.20]:[0.72,0.80,0.88];
  gl.clearColor(sky[0],sky[1],sky[2],1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  gl.uniformMatrix4fv(U.uVP,false,VP); gl.uniform3fv(U.uEye,eyeP);
  // sun from SW-ish (valley side, facades named SW/SE)
  const sun=eve?[-0.35,0.18,0.92]:[-0.45,0.72,0.53]; const sl=Math.hypot(...sun);
  gl.uniform3f(U.uSun,sun[0]/sl,sun[1]/sl,sun[2]/sl);
  gl.uniform3fv(U.uSunC,eve?[0.28,0.16,0.08]:[0.62,0.58,0.50]);
  gl.uniform3fv(U.uSky,eve?[0.10,0.11,0.16]:[0.50,0.52,0.54]);
  gl.uniform3fv(U.uGnd,eve?[0.06,0.05,0.05]:[0.30,0.28,0.25]);
  gl.uniform3fv(U.uFog,sky); gl.uniform1f(U.uFogD,S.mode==='walk'?0.012:0.006);
  gl.uniform3fv(U.uOak,OAK[S.oak]); gl.uniform3fv(U.uFront,FRONTS[S.fronts]);
  gl.uniform3fv(U.uFacade,FACADE[S.facade]);
  gl.uniform3fv(U.uPlas,S.design?[0.90,0.87,0.83]:[0.94,0.94,0.93]);
  gl.uniform1f(U.uEve,eve?1:0); gl.uniform1f(U.uTime,(performance.now()-t0)/1000);
  const vis=[]; for(const k in layers){ const Ly=layers[k]; if(Ly.count && layerVisible(Ly)) vis.push(Ly); }
  gl.disable(gl.BLEND); gl.depthMask(true);
  for(const Ly of vis){ if(Ly.cat==='glass') continue; bindLayer(Ly); gl.drawArrays(gl.TRIANGLES,0,Ly.count); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  for(const Ly of vis){ if(Ly.cat!=='glass') continue; bindLayer(Ly); gl.drawArrays(gl.TRIANGLES,0,Ly.count); }
  gl.depthMask(true); gl.disable(gl.BLEND);
}
// ---------- update ----------
let lastT=performance.now(), hudRoom=null;
function update(){
  const now=performance.now(), dt=Math.min(0.05,(now-lastT)/1000); lastT=now;
  if(S.mode==='walk'){
    const w=S.walk, k=S.keys;
    let f=S.moveF+(k.w||k.arrowup?1:0)-(k.s||k.arrowdown?1:0), r=S.moveR+(k.d?1:0)-(k.a?1:0);
    if(k.arrowleft) w.yaw+=1.8*dt; if(k.arrowright) w.yaw-=1.8*dt;
    const sp=(k.shift?2.6:1.5)*dt;
    let nx=w.x+(-Math.sin(w.yaw)*f+Math.cos(w.yaw)*r)*sp, nz=w.z+(-Math.cos(w.yaw)*f-Math.sin(w.yaw)*r)*sp;
    const lv=levelOfFeet(w.feet+0.05);
    [nx,nz]=collide(lv,nx,nz,0.22);
    const g=groundAt(nx,nz,w.feet);
    if(g>-1e8){ w.x=nx; w.z=nz;
      if(g>w.feet) w.feet=Math.min(g,w.feet+Math.max(0.02,(g-w.feet)*12*dt+0.01));
      else if(g<w.feet){ w.vy+=9.8*dt; w.feet=Math.max(g,w.feet-w.vy*dt); if(w.feet===g) w.vy=0; }
    }
    const rm=roomAt(w.x,w.z,w.feet);
    if(rm!==hudRoom){ hudRoom=rm; UI.hud(rm, levelOfFeet(w.feet)); }
  }
  draw();
  if(!window.__paused) requestAnimationFrame(update);
}

// ---------- input ----------
const ptrs=new Map(); let joy=null, pinch0=null, tapStart=null;
const joyEl=document.getElementById('joy'), knob=document.getElementById('knob');
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
  cv.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),btn:e.button,shift:e.shiftKey});
  if(ptrs.size===2){ const [a,b]=[...ptrs.values()]; pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),dist:S.orbit.dist,mx:(a.x+b.x)/2,my:(a.y+b.y)/2}; }
});
cv.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId); if(!p) return;
  const dx=e.clientX-p.x, dy=e.clientY-p.y; p.x=e.clientX; p.y=e.clientY;
  if(S.mode==='orbit'){
    if(ptrs.size>=2 && pinch0){ const [a,b]=[...ptrs.values()]; const d=Math.hypot(a.x-b.x,a.y-b.y);
      S.orbit.dist=Math.max(4,Math.min(120,pinch0.dist*pinch0.d/Math.max(d,1)));
      const mx=(a.x+b.x)/2,my=(a.y+b.y)/2; pan((mx-pinch0.mx)/2,(my-pinch0.my)/2); pinch0.mx=mx;pinch0.my=my; return; }
    if(p.btn===2||p.shift) pan(dx,dy);
    else { S.orbit.yaw-=dx*0.006; S.orbit.pitch=Math.max(-0.15,Math.min(1.45,S.orbit.pitch+dy*0.005)); }
  } else {
    S.walk.yaw-=dx*0.0045; S.walk.pitch=Math.max(-1.2,Math.min(1.2,S.walk.pitch-dy*0.0045));
  }
});
function endPtr(e){ const p=ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if(ptrs.size<2) pinch0=null;
  if(p && Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<7 && performance.now()-p.t<350) tap(e.clientX,e.clientY); }
cv.addEventListener('pointerup',endPtr); cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);pinch0=null;});
function pan(dx,dy){ const o=S.orbit, s=o.dist*0.0016; const rx=Math.cos(o.yaw), rz=-Math.sin(o.yaw);
  o.tx-=(dx*rx)*s; o.tz-=(dx*rz)*s;
  const fx=-Math.sin(o.yaw), fz=-Math.cos(o.yaw); o.tx+=fx*dy*s; o.tz+=fz*dy*s; }
cv.addEventListener('wheel',e=>{ e.preventDefault(); if(S.mode==='orbit') S.orbit.dist=Math.max(4,Math.min(120,S.orbit.dist*Math.exp(e.deltaY*0.001))); },{passive:false});
window.addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT') return; S.keys[e.key.toLowerCase()]=true; });
window.addEventListener('keyup',e=>{ S.keys[e.key.toLowerCase()]=false; });
// joystick
joyEl.addEventListener('pointerdown',e=>{ e.preventDefault(); joyEl.setPointerCapture(e.pointerId); const r=joyEl.getBoundingClientRect(); joy={id:e.pointerId,cx:r.left+r.width/2,cy:r.top+r.height/2,R:r.width/2}; joyMove(e); });
joyEl.addEventListener('pointermove',e=>{ if(joy&&e.pointerId===joy.id) joyMove(e); });
function joyEnd(){ joy=null; S.moveF=0; S.moveR=0; knob.style.transform='translate(-50%,-50%)'; }
joyEl.addEventListener('pointerup',joyEnd); joyEl.addEventListener('pointercancel',joyEnd);
function joyMove(e){ let dx=e.clientX-joy.cx, dy=e.clientY-joy.cy; const d=Math.hypot(dx,dy), m=joy.R*0.8; if(d>m){dx*=m/d;dy*=m/d;}
  knob.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`; S.moveF=-dy/m; S.moveR=dx/m; }
function tap(x,y){
  if(S.mode!=='orbit') return;
  const rect=cv.getBoundingClientRect(); const nx=(x-rect.left)/rect.width*2-1, ny=-((y-rect.top)/rect.height*2-1);
  const iv=inv(VP); const un=(v)=>{const w=iv[3]*v[0]+iv[7]*v[1]+iv[11]*v[2]+iv[15];return [(iv[0]*v[0]+iv[4]*v[1]+iv[8]*v[2]+iv[12])/w,(iv[1]*v[0]+iv[5]*v[1]+iv[9]*v[2]+iv[13])/w,(iv[2]*v[0]+iv[6]*v[1]+iv[10]*v[2]+iv[14])/w];};
  const a=un([nx,ny,-1]), b=un([nx,ny,1]); const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
  const lvls=S.level==='all'?ORDER.slice().reverse():ORDER.slice(0,ORDER.indexOf(S.level)+1).reverse();
  for(const lv of lvls){
    const cand=M.rooms.filter(r=>r.level===lv);
    let hit=null, bestT=1e9;
    for(const r of cand){ if(Math.abs(d[1])<1e-6) continue; const t=(r.ffl-a[1])/d[1]; if(t<0||t>1) continue;
      const px=a[0]+d[0]*t, pz=a[2]+d[2]*t;
      for(const q of r.rects) if(px>=q[0]&&px<=q[2]&&pz>=q[1]&&pz<=q[3]&&t<bestT){bestT=t;hit=r;} }
    if(hit){ UI.card(hit); return; }
    if(S.level==='all') break;
  }
  UI.card(null);
}
// ---------- API for UI ----------
window.HOUSE = {
  S, M, ORDER, LVNAME, CLEARH, FINNAME, stairInfo, triCount:()=>triCount,
  setLevel(l){ S.level=l; if(S.mode==='walk' && l!=='all') this.goto(l); else if(S.mode==='orbit'){ const o=S.orbit; o.ty = l==='all'?-1.0:LV[l].ffl+0.5; if(l!=='all'&&o.pitch<0.6) o.pitch=0.9; } },
  setMode(m){ S.mode=m; if(m==='walk'){ const l=S.level==='all'?'OG':S.level; this.goto(l); } hudRoom=undefined; },
  goto(l){ const s=START[l]; S.walk.x=s[0]; S.walk.z=s[1]; S.walk.feet=s[2]; S.walk.yaw=s[3]; S.walk.pitch=-0.05; S.walk.vy=0; },
  gotoRoom(r){ S.mode='walk'; let best=null,ba=0; for(const q of r.rects){const a=(q[2]-q[0])*(q[3]-q[1]); if(a>ba){ba=a;best=q;}}
    S.walk.x=(best[0]+best[2])/2; S.walk.z=(best[1]+best[3])/2; S.walk.feet=r.ffl; S.walk.vy=0; S.level=r.level; hudRoom=undefined; },
  set(k,v){ S[k]=v; },
  step(){ lastT=performance.now()-16; update(); }
};
window.__startLoop=()=>{ requestAnimationFrame(update); };
})();

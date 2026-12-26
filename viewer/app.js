'use strict';
(function(){
const M = window.MODEL;
const ORDER = ['UG','EG','OG','DG','DT'];
const LV = {}; M.levels.forEach(l => LV[l.n] = l);
const LVNAME = {UG:'Untergeschoss',EG:'Erdgeschoss',OG:'Obergeschoss',DG:'Dachgeschoss',DT:'Dachterrasse'};
const TOP = {UG:-3.15, EG:-0.40, OG:2.40, DG:5.17, DT:null};
const CLEARH = {UG:'3.30 (2.60 at −5.75)',EG:'2.35',OG:'2.40',DG:'2.35',DT:'pitched roof'};
const MAT = {PLAIN:0,OAK:1,CER:2,TRAV:3,TAJ:4,GLASS:5,WAL:6,PLAS:7,ROOF:8,CONC:9,GRASS:10,WATER:11,EMIS:12,FRONT:13,RENDER:14,STONE:15,RUB:16,BLACK:17,BRASS:18,FIRE:19,SOFFIT:20,FLOORA:21,FABRIC:22,FACADE:23,VERB:24,GRAVEL:25,GRANITE:26,GLOW:27,SLATE:28,GRANB:29,WALH:30,GLOSS:31,MIRROR:32,GLOWL:33,HALO:34,SHEER:35,ART:36,STONEG:37,SCONE:38,ARTW:39,FLAME:40,BLOS:41,BLOSW:42,TERR:43}; // WALH = walnut, grain along the horizontal;
const C = {
  plaster:[0.93,0.92,0.90], render:[0.96,0.96,0.95], conc:[0.68,0.67,0.65], black:[0.10,0.10,0.10], brass:[0.80,0.64,0.38],
  walnut:[0.30,0.20,0.14], trav:[0.84,0.78,0.68], taj:[0.86,0.82,0.75], cer:[0.80,0.78,0.74], glass:[0.70,0.82,0.86],
  fabricL:[0.78,0.75,0.70], fabricD:[0.34,0.33,0.31], rubber:[0.27,0.27,0.28], gymWall:[0.22,0.22,0.23], metal:[0.35,0.36,0.37],
  roof:[0.26,0.27,0.28], soffit:[0.74,0.62,0.46], stone:[0.60,0.58,0.54], white:[0.96,0.96,0.95], greige:[0.78,0.75,0.71]
};
// ---------- roof ----------
const RF = {yr:5.69, hr:10.36, tNE:Math.tan(19.9*Math.PI/180), tSW:Math.tan(33.6*Math.PI/180), x0:-1.0, x1:15.4, z0:-1.0, z1:12.3, th:0.40, cuts:[[3.70,8.20],[9.70,14.20]], cutZ:8.8};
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
      const n0=[Math.cos(a0),0,Math.sin(a0)], n1=[Math.cos(a1),0,Math.sin(a1)], A=[x0,y0,z0], B=[x1,y0,z1], D=[x1,y1,z1], E=[x0,y1,z0];
      this.v(A,n0,col,m); this.v(B,n1,col,m); this.v(D,n1,col,m); this.v(A,n0,col,m); this.v(D,n1,col,m); this.v(E,n0,col,m);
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
const isGlass=Ly=>Ly.cat==='glass'||Ly.cat==='glassD'||Ly.cat==='chemG'; // chem/chemG = OG fireplace (own switch)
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
    const flue = lv!=='UG'&&lv!=='EG'&&pts.every(p=>p[0]>7.6&&p[0]<8.15&&p[1]>6.4&&p[1]<6.95); // flue + shaft of the OG fireplace, follow its switch
    if(lv==='DT') L(lv,flue?'flue':'roof').prism(pts, base, (x,z)=>dtWallTop(x,z), col, mat, null, ef);
    else L(lv,flue?'flue':'shell').prism(pts, base, TOP[lv], col, mat, null, ef);
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length]; segObst(lv,a[0],a[1],b[0],b[1]); if(flue) obstacles[lv][obstacles[lv].length-1].push('chem');}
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
// DG balconies: SW side at the full plan projection 2.55 m (owner 2026-12-26, reverting the halving of 2026-12-19); SE side 2.60 m from the facade.
// DG slabs/rails/room all derive from DGB.
const DGB={zs:9.0+2.55, xe:12.6+2.60};
M.slabs.DG=M.slabs.DG.map(r=>[r[0],r[1],Math.min(r[2],DGB.xe),Math.min(r[3],DGB.zs)]).filter(r=>r[3]-r[1]>1e-4);
M.slabs.DG.push([13.1,2.9,DGB.xe,9.0],[12.6,9.0,DGB.xe,DGB.zs]); // SE strip + SE corner – assumed outline
M.rooms.filter(r=>r.level==='DG'&&r.name==='Balkon').forEach(r=>{
  r.rects=r.rects.map(q=>[q[0],q[1],q[2],Math.min(q[3],DGB.zs)]); r.area=r.rects.reduce((a,q)=>a+(q[2]-q[0])*(q[3]-q[1]),0);
  r.note='<span class="tag doc">Plan</span> south-west projection 2.55 m as drawn (halved for a while, back to full width per owner 2026-12-26). <span class="tag usr">You</span> south-east side 2.60 m. Area shown is the south-west strip.'; });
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
// skirting (Designed): 6 cm white board on every wall face that borders a room with oak or hallway ceramic; cut at door and window gaps, not in bathrooms,
// the gym, the stair box or outdoor areas (proposal)
for(const lv of ORDER){
  const rooms=M.rooms.filter(r=>r.level===lv&&(r.finish==='oak'||r.finish==='ceramic')&&!EXTROOM.test(r.name)&&!/GIM|Lift|Schacht/.test(r.name)), ops=M.openings[lv].map(o=>o.r), d=L(lv,'design');
  const roomAt=(x,z)=>rooms.find(r=>r.rects.some(q=>x>q[0]-0.02&&x<q[2]+0.02&&z>q[1]-0.02&&z<q[3]+0.02));
  for(const w of M.walls[lv]){ const P=w.pts; if(P.length>12) continue; // round columns
    for(let i=0;i+1<P.length;i++){ const a=P[i], b=P[i+1], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz); if(l<0.25) continue;
      const ux=dx/l, uz=dz/l; if(Math.abs(ux)>0.02&&Math.abs(uz)>0.02) continue; let nx=-uz, nz=ux; const mx=(a[0]+b[0])/2, mz=(a[1]+b[1])/2; if(inPoly([mx+nx*0.03,mz+nz*0.03],P)){nx=-nx;nz=-nz;}
      const r=roomAt(mx+nx*0.09,mz+nz*0.09); if(!r) continue; if(mx+nx*0.09>ST.x0&&mx+nx*0.09<ST.x1&&mz+nz*0.09>ST.z0&&mz+nz*0.09<ST.z1) continue;
      // free intervals along the edge (t in metres), minus openings
      let iv=[[0.0,l]];
      for(const o of ops){ const e=0.03, ts=[]; for(let k=0;k<=40;k++){ const t=l*k/40, x=a[0]+ux*t+nx*0.01, z=a[1]+uz*t+nz*0.01; if(x>o[0]-e&&x<o[2]+e&&z>o[1]-e&&z<o[3]+e) ts.push(t); }
        if(ts.length){ const s=Math.min(...ts)-l/40, f=Math.max(...ts)+l/40; iv=iv.flatMap(([p,q])=>f<=p||s>=q?[[p,q]]:[[p,Math.max(p,s)],[Math.min(q,f),q]]).filter(([p,q])=>q-p>0.08); } }
      const y=r.ffl, t=0.012;
      for(const [p,q] of iv){ const A=[a[0]+ux*p,a[1]+uz*p], B=[a[0]+ux*q,a[1]+uz*q], o=[nx*t,nz*t];
        d.box(Math.min(A[0],B[0],A[0]+o[0],B[0]+o[0]),y,Math.min(A[1],B[1],A[1]+o[1],B[1]+o[1]),Math.max(A[0],B[0],A[0]+o[0],B[0]+o[0]),y+0.06,Math.max(A[1],B[1],A[1]+o[1],B[1]+o[1]),C.white,MAT.PLAS); }
    } }
}

// openings
const INNER={N:0.44,S:8.60,W:0.45,E:12.20}; // inner faces of the main block's outer walls
for(const lv of ORDER){
  const ffl=LV[lv].ffl;
  for(const o of M.openings[lv]){
    const [x0,z0,x1,z1]=o.r; const alongX=(x1-x0)>=(z1-z0);
    let top = lv==='DT' ? dtWallTop((x0+x1)/2,(z0+z1)/2) : TOP[lv];
    // DT glazing may rise into the roof build-up (dt-3 at the roof cut-out edge): clamp to the roof surface, not the soffit
    if(lv==='DT' && o.ext){ const zm=(z0+z1)/2, xm=(x0+x1)/2; top = (alongX?Math.min(roofTop(xm,zm-0.04),roofTop(xm,zm+0.04)):Math.min(roofTop(xm,z0),roofTop(xm,z1)))-0.02; } // frame (±4 cm) stays below the roof surface
    let head = Math.min(ffl+o.head, top);
    let sill = ffl+o.sill;
    const shell=L(lv, lv==='DT'?'roof':'shell');
    if(!o.ext){
      const y0=o.base===undefined?ffl:o.base; head=y0+(o.base===undefined?2.00:o.head); // base = own floor height (UG split level)
      if(top-head>0.02) shell.box(x0,head,z0,x1,top,z1,C.plaster,MAT.PLAS);
      // door frame (design)
      const d=L(lv,'design'), t=0.03;
      if(alongX){ d.box(x0,y0,z0-0.005,x0+t,head,z1+0.005,C.black,MAT.BLACK); d.box(x1-t,y0,z0-0.005,x1,head,z1+0.005,C.black,MAT.BLACK); d.box(x0,head-t,z0-0.005,x1,head,z1+0.005,C.black,MAT.BLACK); }
      else { d.box(x0-0.005,y0,z0,x1+0.005,head,z0+t,C.black,MAT.BLACK); d.box(x0-0.005,y0,z1-t,x1+0.005,head,z1,C.black,MAT.BLACK); d.box(x0-0.005,head-t,z0,x1+0.005,head,z1,C.black,MAT.BLACK); }
      continue;
    }
    // DT: glazing at its plan head height (dt-1..dt-5, see extras.py); wall above follows the pitched roof line
    if(lv==='DT'){ if(dtWallTop((x0+x1)/2,(z0+z1)/2)>head+0.02) shell.prism([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],head,alongX?(x)=>Math.max(head,dtWallTop(x,(z0+z1)/2)):(x,z)=>Math.max(head,dtWallTop((x0+x1)/2,z)),C.render,MAT.RENDER); } // no wall piece where the glazing already reaches the roof
    else if(INNER[o.side]!==undefined&&lv!=='UG'&&lv!=='DT'){ // sill and lintel flush with the inner wall face; the concrete recess is wider than the window (plan), so the plastered part closes it
      const q=INNER[o.side], e=0.13, lay=(a,b)=>{ const R={N:[x0,z0,x1,0.30],S:[x0,8.75,x1,z1],W:[x0,z0,0.30,z1],E:[12.35,z0,x1,z1]}[o.side]; shell.box(R[0],a,R[1],R[2],b,R[3],C.render,MAT.RENDER);
        const I={N:[x0-e,0.26,x1+e,q],S:[x0-e,q,Math.min(x1+e,12.4),8.79],W:[0.26,z0-e,q,z1+e],E:[q,z0-e,12.39,Math.min(z1+e,8.8)]}[o.side]; shell.box(I[0],a,I[1],I[2],b,I[3],C.plaster,MAT.PLAS); };
      if(top-head>0.02) lay(head,top); if(sill-ffl>0.02){ lay(ffl-0.12,sill); if(o.sill>0.4) rectObst(lv,x0,z0,x1,z1); } }
    else if(top-head>0.02){ shell.box(x0,head,z0,x1,top,z1,...(lv==='UG'&&z0>16.5?[STONEC,MAT.VERB]:[C.render,MAT.RENDER]));
      if(lv==='UG' && z0>16.5 && x0>1.5 && x1<4.2) shell.box(x0,head,z0-0.005,x1,top,z0,C.plaster,MAT.PLAS); } // Eingang: lintel face towards the room is plastered, stone only outside
    if(sill-ffl>0.02&&(INNER[o.side]===undefined||lv==='UG'||lv==='DT')){ shell.box(x0,ffl-0.12,z0,x1,sill,z1,...(lv==='UG'&&z0>16.5?[STONEC,MAT.VERB]:[C.render,MAT.RENDER])); if(o.sill>0.4) rectObst(lv,x0,z0,x1,z1); }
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
      const g=L(lv,'glass'), f=L(lv,'shell'), zm=(z0+z1)/2, dx0=x0+(x1-x0-1.0)/2, dx1=dx0+1.0, bk=[0.20,0.16,0.12];
      const fr=(a,b,c,d)=>f.box(a,c,zm-0.045,b,d,zm+0.045,bk,MAT.BLACK);
      g.box(x0,ffl+0.02,zm-0.01,dx0,head-0.04,zm+0.01,C.glass,MAT.GLASS); g.box(dx1,ffl+0.02,zm-0.01,x1,head-0.04,zm+0.01,C.glass,MAT.GLASS);
      fr(x0,x0+0.05,ffl,head); fr(x1-0.05,x1,ffl,head); fr(x0,x1,head-0.05,head); fr(dx0-0.03,dx0+0.02,ffl,head); fr(dx1-0.02,dx1+0.03,ffl,head); fr(x0,x1,ffl,ffl+0.03);
      f.box(dx0+0.02,ffl+0.03,zm-0.04,dx1-0.02,head-0.05,zm+0.04,[0.44,0.27,0.15],MAT.WAL);         // flush walnut leaf (ref. visualization_eingang.jpeg)
      for(const sd of [-1,1]){ const z=zm+sd*0.04, o=sd*0.055; f.box(dx1-0.20,ffl+0.70,Math.min(z,z+o),dx1-0.18,ffl+1.90,Math.max(z,z+o)-sd*0.03,[0.05,0.045,0.04],MAT.BLACK); // long black bar handle on both faces
        f.box(dx1-0.20,ffl+0.70,Math.min(z,z+o),dx1-0.18,ffl+0.72,Math.max(z,z+o),[0.05,0.045,0.04],MAT.BLACK); f.box(dx1-0.20,ffl+1.88,Math.min(z,z+o),dx1-0.18,ffl+1.90,Math.max(z,z+o),[0.05,0.045,0.04],MAT.BLACK); }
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
// UG Gang: five steps up to the stair landing (plan: risers z 7.04 … 6.00, width 1.52; section B-B: −6.45 -> −5.57)
(function(){ const m=L('UG','shell'), n=5, zA=7.04, zB=6.00, d=(zA-zB)/(n-1), r=0.88/n, f=LV.UG.ffl;
  for(let i=1;i<n;i++){ const z1=zA-(i-1)*d, z0=z1-d; m.box(2.63,f,z0,4.15,f+i*r,z1,C.cer,MAT.CER); walkRects.push({x0:2.63,z0,x1:4.15,z1,h:f+i*r,lv:'UG'}); }
  m.box(2.63,f,zB-0.03,4.15,-5.567,zB+0.002,C.cer,MAT.CER); // last riser = front of the landing
  for(const [a,b] of [[4.78,4.86],[5.88,5.96]]) m.box(4.35,f,a,4.45,TOP.UG,b,C.plaster,MAT.PLAS); // reveal of the Keller door
  // window ug-4 (GIM): frame, glass and light shaft; plan gives the position only, heights are assumed
  const y0=f+1.90, y1=f+2.90, za=6.95, zb=7.71, q=(a,b,c,e)=>m.box(12.40,c,a,12.46,e,b,C.black,MAT.BLACK);
  q(za,zb,y0,y0+0.05); q(za,zb,y1-0.05,y1); q(za,za+0.05,y0,y1); q(zb-0.05,zb,y0,y1); L('UG','glass').box(12.42,y0,za,12.44,y1,zb,C.glass,MAT.GLASS);
  m.box(13.40,y0-0.3,6.83,13.50,y1+0.6,7.83,C.conc,MAT.CONC); m.box(12.6,y0-0.3,6.73,13.5,y1+0.6,6.83,C.conc,MAT.CONC); m.box(12.6,y0-0.3,7.83,13.5,y1+0.6,7.93,C.conc,MAT.CONC); m.box(12.6,y0-0.4,6.73,13.5,y0-0.3,7.93,C.conc,MAT.CONC);
})();
stairInfo.EG=buildStair('EG','OG',LV.EG.ffl);
stairInfo.OG=buildStair('OG','DG',LV.OG.ffl);
stairInfo.DG=buildStair('DG','DT',LV.DG.ffl);
// platform lift (plan: "Plattform-Lift z.B. Cibes A5000-Semi", shaft 1.45 × 1.40 inside the concrete walls x 1.18-2.63, z 7.20-8.60, UG-DT).
// Every level: light grey shaft panels, front at x 2.63 = fixed panel + hinged door (0.96 m, hinge south as on the plan) with a glass strip,
// handle and lit call button. Platform parked at the OG. Look assumed. Shown in Plan and Designed.
const LIFT={x0:1.18,z0:7.20,x1:2.63,z1:8.60,lobby:[3.25,7.90]};
(function(){ const al=[0.70,0.71,0.72], pn=[0.84,0.85,0.85], X=LIFT.x1, dz0=7.62, dz1=8.58, dh=2.05;
  for(const lv of ORDER){ const F=LV[lv].ffl, top=LV[lv].ceil??F+2.45, m=L(lv,'shell'), g=L(lv,'glass');
    // shaft lining (N, W, S) and the front header above the door
    m.box(LIFT.x0,F,LIFT.z0,LIFT.x1-0.04,top,LIFT.z0+0.012,pn,MAT.PLAIN); m.box(LIFT.x0,F,LIFT.z1-0.012,LIFT.x1-0.04,top,LIFT.z1,pn,MAT.PLAIN); m.box(LIFT.x0,F,LIFT.z0,LIFT.x0+0.012,top,LIFT.z1,pn,MAT.PLAIN);
    if(lv==='DT') m.box(1.0,top,7.02,X,top+0.12,8.8,C.white,MAT.PLAS);                                          // shaft head
    m.box(X-0.04,F+dh,LIFT.z0,X,top,LIFT.z1,pn,MAT.PLAIN);
    // fixed panel with call station, frame posts
    m.box(X-0.04,F,LIFT.z0,X,F+dh,dz0-0.02,pn,MAT.PLAIN);
    m.box(X,F+0.95,7.33,X+0.012,F+1.25,7.47,al,MAT.BRASS); m.cyl(X+0.018,7.40,0.018,F+1.08,F+1.12,[0.20,0.20,0.21],MAT.BLACK,12);
    m.box(X+0.012,F+1.085,7.39,X+0.016,F+1.115,7.41,[0.55,0.85,1.0],MAT.EMIS); // lit call button (cool blue ring)
    for(const z of [dz0-0.02,dz1]) m.box(X-0.05,F,z,X+0.01,F+dh,z+0.02,al,MAT.BRASS); m.box(X-0.05,F+dh-0.02,dz0-0.02,X+0.01,F+dh,dz1+0.02,al,MAT.BRASS);
    // door leaf: aluminium-grey frame (12 cm, owner 2026-12-26: more glass than the first strip, but the frame twice the 6 cm) around a large glass panel; handle near the free (north) edge
    const ga=dz0+0.12, gb=dz1-0.12, gy0=F+0.14, gy1=F+dh-0.14;
    m.box(X-0.035,F+0.01,dz0,X,F+dh-0.02,ga,al,MAT.BRASS); m.box(X-0.035,F+0.01,gb,X,F+dh-0.02,dz1,al,MAT.BRASS);
    m.box(X-0.035,F+0.01,ga,X,gy0,gb,al,MAT.BRASS); m.box(X-0.035,gy1,ga,X,F+dh-0.02,gb,al,MAT.BRASS);
    g.box(X-0.022,gy0,ga,X-0.012,gy1,gb,C.glass,MAT.GLASS);
    m.box(X,F+0.85,dz0+0.06,X+0.045,F+0.87,dz0+0.08,al,MAT.BRASS); m.box(X,F+1.33,dz0+0.06,X+0.045,F+1.35,dz0+0.08,al,MAT.BRASS); m.box(X+0.03,F+0.85,dz0+0.055,X+0.05,F+1.35,dz0+0.085,al,MAT.BRASS);
    segObst(lv,X,LIFT.z0,X,LIFT.z1);
    if(lv!=='OG'){ m.box(LIFT.x0+0.012,F-0.02,LIFT.z0+0.012,X-0.04,F+0.004,LIFT.z1-0.012,[0.26,0.26,0.27],MAT.PLAIN); continue; } // empty shaft: dark pit / slab edge
    // platform at the OG: rubber floor, edge, control panel on the S side (plan symbol), handrail on the W wall, shaft light
    m.box(LIFT.x0+0.02,F-0.06,LIFT.z0+0.03,X-0.05,F+0.006,LIFT.z1-0.03,[0.22,0.22,0.23],MAT.RUB); m.box(X-0.08,F-0.06,LIFT.z0+0.03,X-0.05,F+0.008,LIFT.z1-0.03,[0.85,0.70,0.20],MAT.PLAIN);
    m.box(1.78,F+0.80,LIFT.z1-0.045,2.08,F+1.30,LIFT.z1-0.012,al,MAT.BRASS);
    [[1.86,1.18],[1.86,1.08],[1.86,0.98],[2.00,1.18]].forEach(([x,y],i)=>{ m.cyl(x,LIFT.z1-0.05,0.016,F+y-0.016,F+y+0.016,i===3?[0.75,0.12,0.10]:[0.30,0.30,0.31],MAT.BLACK,12); });
    m.box(1.82,F+1.22,LIFT.z1-0.047,2.04,F+1.27,LIFT.z1-0.045,[0.55,0.85,1.0],MAT.EMIS);
    m.box(LIFT.x0+0.012,F+0.88,7.45,LIFT.x0+0.06,F+0.92,8.35,al,MAT.BRASS); for(const z of [7.47,8.33]) m.box(LIFT.x0+0.012,F+0.86,z-0.01,LIFT.x0+0.06,F+0.92,z+0.01,al,MAT.BRASS);
    m.cyl(1.90,7.90,0.10,top-0.012,top-0.002,[1.0,0.88,0.68],MAT.EMIS,20); m.cyl(1.90,7.90,0.115,top-0.008,top,[0.70,0.71,0.72],MAT.BRASS,20);
  }
})();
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
  for(const [xa,xb,cut] of strips) if(!cut) m.quad(top(xa,RF.z1),top(xb,RF.z1),und(xb,RF.z1),und(xa,RF.z1),C.black,MAT.BLACK);
  // gable infill above walls (NW) – documented wall at x=0..0.3 continues to roof
  // chimneys (3 flues seen on façade)
  [[3.0,3.2],[7.9,6.6],[11.8,3.2]].forEach(([x,z])=>{ const d=L('DT',x===7.9?'fluecap':'roofcap'); const b=roofTop(x,z)-0.3; d.box(x-0.18,b,z-0.18,x+0.18,b+1.05,z+0.18,[0.2,0.2,0.21],MAT.BLACK); });
})();
// DT glass partitions (lounge) – read from plan lines, not dimensioned
(function(){
  const g=L('DT','glass'), f=L('DT','roof'), h=5.70;
  const top=(x,z)=>dtWallTop(x,z);
  g.prism([[8.43,0.45],[8.47,0.45],[8.47,8.8],[8.43,8.8]],h,(x,z)=>top(x,Math.min(z,8.7)),C.glass,MAT.GLASS);
  f.box(8.40,h,4.2,8.50,h+2.3,4.3,C.black,MAT.BLACK);
  // DT railings: SW edge only inside the two roof cut-outs, on a low parapet (plan: "tiefe Brüstung mit Geländer"), top +6.64 (section B-B); SE edge glass up to the wall at z 10.64
  const s=L('DT','shell');
  RF.cuts.forEach(([a,b])=>{ s.box(a,h-0.06,11.84,b,h+0.05,12.04,C.render,MAT.RENDER); g.box(a+0.03,h+0.05,11.93,b-0.03,h+0.94,11.95,C.glass,MAT.GLASS); }); segObst('DT',3.6,11.8,15.1,11.8);
  g.box(15.0,h,0.44,15.04,h+0.94,10.64,C.glass,MAT.GLASS); segObst('DT',15.0,0.4,15.0,11.9);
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
{ const h=2.79, zr=DGB.zs-0.05, xr=DGB.xe-0.05;
  barRail('DG',0.05,zr,xr,zr,h); barRail('DG',0.05,9.0,0.05,zr,h); barRail('DG',xr,1.38,xr,zr,h); } // SW edge, W end, SE edge (from the Geräteraum front)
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
  // the cut-out for the house is coarser than the building: close the strips between it and the real outer faces (x 0..15.1, z from 0)
  const hA=(x,z)=>{ const fi=Math.min(t.nx-1.001,(x-t.x0)/t.step), fj=(z-t.y0)/t.step, i=Math.floor(fi), j=Math.floor(fj), u=fi-i, v=fj-j;
    return (H(i,j)*(1-u)+H(i+1,j)*u)*(1-v)+(H(i,j+1)*(1-u)+H(i+1,j+1)*u)*v; };
  for(let j=0;j<t.ny-1;j++) for(let i=0;i<t.nx-1;i++){
    if(t.cells[j][i]==='1') continue;
    let x0=t.x0+i*t.step, z0=t.y0+j*t.step, x1=x0+t.step, z1=z0+t.step;
    if(x1>15.1) x0=Math.max(x0,15.1); else if(x0<0&&z0<11) x1=Math.min(x1,0.05); else if(z0<0) z1=Math.min(z1,0.05); else continue;
    m.quad([x0,hA(x0,z0),z0],[x1,hA(x1,z0),z0],[x1,hA(x1,z1),z1],[x0,hA(x0,z1),z1],[0.42,0.50,0.30],MAT.GRASS);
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
function blossomTree(tx,tz,white,seed,cat){ const m=L('site',cat); // own layer per tree: switches treeP / treeW. Branching trunk + blossom clusters on cut-out cards (MAT.BLOS/BLOSW)
  const gy=(terrainH(tx,tz)??-1.05), h=(n)=>{ const v=Math.sin((n+seed)*127.1+311.7)*43758.5453; return v-Math.floor(v); }; let hc=0; const r=()=>h(++hc*1.37);
  const bark=[0.21,0.16,0.14], tips=[];
  function tube(a,b,r0,r1){ const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], l=Math.hypot(...d), u=d.map(v=>v/l), t=Math.abs(u[1])<0.9?[0,1,0]:[1,0,0];
    const p1=[u[1]*t[2]-u[2]*t[1],u[2]*t[0]-u[0]*t[2],u[0]*t[1]-u[1]*t[0]], n1=Math.hypot(...p1), e1=p1.map(v=>v/n1), e2=[u[1]*e1[2]-u[2]*e1[1],u[2]*e1[0]-u[0]*e1[2],u[0]*e1[1]-u[1]*e1[0]], N=r0>0.06?10:6;
    const ring=(c,rr)=>Array.from({length:N},(_,i)=>{ const x=Math.cos(i/N*6.2832), y=Math.sin(i/N*6.2832), n=[e1[0]*x+e2[0]*y,e1[1]*x+e2[1]*y,e1[2]*x+e2[2]*y]; return [[c[0]+n[0]*rr,c[1]+n[1]*rr,c[2]+n[2]*rr],n]; });
    const A=ring(a,r0), B=ring(b,r1); for(let i=0;i<N;i++){ const j=(i+1)%N; [[A,i],[A,j],[B,j],[A,i],[B,j],[B,i]].forEach(([R,k])=>m.v(R[k][0],R[k][1],bark,MAT.PLAIN)); } }
  // branch: grows along dir, bends slightly towards the light, forks 2-3 times per level
  function branch(p,dir,len,rad,depth){ const bend=[dir[0]*0.85,dir[1]*0.85+0.22,dir[2]*0.85], l=Math.hypot(...bend), d=bend.map(v=>v/l), mid=[p[0]+dir[0]*len*0.5,p[1]+dir[1]*len*0.5,p[2]+dir[2]*len*0.5], e=[mid[0]+d[0]*len*0.5,mid[1]+d[1]*len*0.5,mid[2]+d[2]*len*0.5];
    tube(p,mid,rad,rad*0.85); tube(mid,e,rad*0.85,rad*0.7); if(depth>=2) tips.push(mid);
    if(depth>=4){ tips.push(e); return; }
    const n=depth<1?3:2+(r()<0.5?1:0); for(let i=0;i<n;i++){ const a=r()*6.2832, s=0.45+0.35*r(); let q=[d[0]+Math.cos(a)*s,d[1]*0.8+0.15,d[2]+Math.sin(a)*s]; const k=Math.hypot(...q); q=q.map(v=>v/k);
      branch(e,q,len*(0.62+0.18*r()),rad*0.62,depth+1); } }
  const fork=[tx+0.10,gy+2.2,tz-0.05]; tube([tx,gy,tz],[tx+0.04,gy+1.2,tz],0.22,0.18); tube([tx+0.04,gy+1.2,tz],fork,0.18,0.15);
  for(let i=0;i<5;i++){ const a=i/5*6.2832+seed, d=[Math.cos(a)*0.75,0.62,Math.sin(a)*0.70], k=Math.hypot(...d); branch(fork,d.map(v=>v/k),1.35+0.3*r(),0.10,1); }
  // blossom: clusters of crossed cards around the twig points; normals point away from the crown centre (soft, volumetric shading)
  const cc=[fork[0],gy+4.6,fork[2]], mat=white?MAT.BLOS+1:MAT.BLOS;
  tips.forEach((t,ti)=>{ const n=4+Math.floor(r()*4); for(let i=0;i<n;i++){ const c=[t[0]+(r()-0.5)*0.55,t[1]+(r()-0.3)*0.4,t[2]+(r()-0.5)*0.55], s=0.13+0.07*r(), a=r()*3.1416, b=(r()-0.5)*1.2;
      let nn=[c[0]-cc[0],(c[1]-cc[1])*1.3+0.8,c[2]-cc[2]]; const k=Math.hypot(...nn); nn=nn.map(v=>v/k);
      for(const q of [0,1.5708]){ const ux=Math.cos(a+q)*s, uz=Math.sin(a+q)*s, vy=s*Math.cos(b), vx=-Math.sin(b)*s*Math.sin(a+q), vz=Math.sin(b)*s*Math.cos(a+q);
        const P=[[c[0]-ux-vx,c[1]-vy,c[2]-uz-vz],[c[0]+ux-vx,c[1]-vy,c[2]+uz-vz],[c[0]+ux+vx,c[1]+vy,c[2]+uz+vz],[c[0]-ux+vx,c[1]+vy,c[2]-uz+vz]];
        [0,1,2,0,2,3].forEach(j=>m.v(P[j],nn,c,mat)); } } });
}
blossomTree(19.6,2.6,false,0,'treeP');
blossomTree(23.2,7.6,true,37,'treeW'); // second tree further down the slope and further east, white blossom

// ---------- real surroundings (swisstopo, tools/fetch_terrain.py): slope around the plot, valley + mountains, neighbouring houses ----------
const SUR=window.SURR||null; let FAR=null;
const PB={x0:-10,x1:25,z0:-10,z1:23}; // extent of the plan-based terrain
function nearH(x,z){ const n=SUR.near, fi=Math.max(0,Math.min(n.nx-1.001,(x-n.x0)/n.dx)), fj=Math.max(0,Math.min(n.nz-1.001,(z-n.z0)/n.dz)), i=Math.floor(fi), j=Math.floor(fj), u=fi-i, v=fj-j, H=n.h;
  return (H[j][i]*(1-u)+H[j][i+1]*u)*(1-v)+(H[j+1][i]*(1-u)+H[j+1][i+1]*u)*v; }
function landH(x,z){ // swisstopo height, blended into the plan terrain over 30 m from its border
  const cx=Math.max(PB.x0,Math.min(PB.x1,x)), cz=Math.max(PB.z0,Math.min(PB.z1,z)), d=Math.hypot(x-cx,z-cz), hs=nearH(x,z), hp=terrainH(cx,cz);
  if(hp===null||hp===undefined) return hs; const t=Math.min(1,d/30); return hp+(hs-hp)*t*t*(3-2*t); }
let skyAt=()=>-90;
if(SUR){
  const n=SUR.near, m=L('site','land'), g=[0.42,0.50,0.30], eps=1e-6;
  const onB=(a,b)=>(Math.abs(a[0]-b[0])<eps&&(Math.abs(a[0]-PB.x0)<eps||Math.abs(a[0]-PB.x1)<eps)&&Math.max(a[1],b[1])<=PB.z1+eps&&Math.min(a[1],b[1])>=PB.z0-eps)||
                   (Math.abs(a[1]-b[1])<eps&&(Math.abs(a[1]-PB.z0)<eps||Math.abs(a[1]-PB.z1)<eps)&&Math.max(a[0],b[0])<=PB.x1+eps&&Math.min(a[0],b[0])>=PB.x0-eps);
  const xe0=n.x0+eps, xe1=n.x0+(n.nx-1)*n.dx-eps, ze0=n.z0+eps, ze1=n.z0+(n.nz-1)*n.dz-eps;
  const P3=(x,z)=>[x,landH(x,z)-((x<xe0||x>xe1||z<ze0||z>ze1)?12:0),z]; // outer edge tucked under the coarser valley mesh
  for(let j=0;j<n.nz-1;j++) for(let i=0;i<n.nx-1;i++){ const x0=n.x0+i*n.dx, x1=x0+n.dx, z0=n.z0+j*n.dz, z1=z0+n.dz;
    if(x0>=PB.x0-eps&&x1<=PB.x1+eps&&z0>=PB.z0-eps&&z1<=PB.z1+eps) continue;
    const C4=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    if(!C4.some((c,k)=>onB(c,C4[(k+1)%4]))){ m.quad(P3(x0,z0),P3(x1,z0),P3(x1,z1),P3(x0,z1),g,MAT.GRASS); continue; }
    // perimeter, edges on the plan border sampled at 0.5 m so they follow the plan terrain exactly; fan from the cell centre
    const per=[]; C4.forEach((c,k)=>{ const d=C4[(k+1)%4], N=onB(c,d)?Math.round(Math.hypot(d[0]-c[0],d[1]-c[1])/0.5):1; for(let q=0;q<N;q++) per.push(P3(c[0]+(d[0]-c[0])*q/N,c[1]+(d[1]-c[1])*q/N)); });
    const ctr=P3((x0+x1)/2,(z0+z1)/2); for(let k=0;k<per.length;k++) m.tri(ctr,per[(k+1)%per.length],per[k],g,MAT.GRASS); }
  // Rofna street continued along the plot (about +-80 m; the real road bends further away)
  const st=L('site','land'); for(const [a,b] of [[-80,PB.x0],[PB.x1,90]]) for(let x=a;x<b-1e-6;x+=5){ const x1=Math.min(b,x+5), y0=(xx)=>landH(xx,21.1)+0.06;
    st.quad([x,y0(x),19.2],[x1,y0(x1),19.2],[x1,y0(x1),23],[x,y0(x),23],[0.36,0.36,0.37],MAT.CONC); }
  // neighbouring houses: outlines from the site plan, plain light blocks 7.5 m high (height assumed)
  const nb=L('site','nbr');
  for(const P of SUR.buildings){ if(P.length<3) continue; const cx=P.reduce((s,p)=>s+p[0],0)/P.length, cz=P.reduce((s,p)=>s+p[1],0)/P.length; if(cx>-4&&cx<18&&cz>-4&&cz<19) continue;
    const g0=Math.min(...P.map(p=>landH(p[0],p[1])))-0.3; let pts=P.map(p=>[p[0],p[1]]); let A=0; for(let k=0;k<pts.length;k++){ const a=pts[k],b=pts[(k+1)%pts.length]; A+=a[0]*b[1]-b[0]*a[1]; } if(A<0) pts=pts.reverse();
    nb.prism(pts,g0-1.0,g0+7.0,[0.88,0.87,0.85],MAT.RENDER);
    if(pts.length===4){ const e=[0,1,2,3].map(k=>Math.hypot(pts[(k+1)%4][0]-pts[k][0],pts[(k+1)%4][1]-pts[k][1])), k=e[0]+e[2]>=e[1]+e[3]?0:1, A0=pts[k],A1=pts[k+1],B1=pts[(k+2)%4],B0=pts[(k+3)%4], mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
      const r0=mid(A0,B0), r1=mid(A1,B1), y=g0+7.0, yr=y+Math.min(e[(k+1)%4],e[(k+3)%4])*0.35, rc=[0.32,0.31,0.30], P=(p,h)=>[p[0],h,p[1]];
      nb.quad(P(A0,y),P(A1,y),P(r1,yr),P(r0,yr),rc,MAT.ROOF); nb.quad(P(B1,y),P(B0,y),P(r0,yr),P(r1,yr),rc,MAT.ROOF); nb.tri(P(A0,y),P(r0,yr),P(B0,y),[0.88,0.87,0.85],MAT.RENDER); nb.tri(P(A1,y),P(B1,y),P(r1,yr),[0.88,0.87,0.85],MAT.RENDER); } }
  // valley and mountains: polar mesh from 240 rays (drawn first with its own depth range, see scene())
  const R=SUR.rays, NR=R.n, NI=R.r.length, f=new MB(), V=(k,i)=>{ const a=2*Math.PI*((k%NR+NR)%NR)/NR, r=R.r[i]; return [R.c[0]+Math.cos(a)*r,R.h[(k%NR+NR)%NR][i],R.c[1]+Math.sin(a)*r]; };
  const nrm=(k,i)=>{ const a=V(k+1,i),b=V(k-1,i),c=V(k,Math.min(NI-1,i+1)),d=V(k,Math.max(0,i-1)); const u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]], v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
    let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(N[1]<0) N=N.map(q=>-q); const l=Math.hypot(...N); return N.map(q=>q/l); };
  const vtx=(k,i)=>{ const p=V(k,i), N=nrm(k,i); f.v(p,N,[(p[1]+SUR.datum)/1000,1-N[1],0],MAT.TERR); };
  for(let k=0;k<NR;k++) for(let i=0;i<NI-1;i++){ vtx(k,i); vtx(k+1,i); vtx(k+1,i+1); vtx(k,i); vtx(k+1,i+1); vtx(k,i+1); }
  const arr=new Float32Array(f.a); FAR={count:arr.length/10,vbo:null,arr};
  skyAt=(dir)=>{ const a=Math.atan2(dir[2],dir[0]), t=((a/(2*Math.PI))*NR+NR)%NR, k=Math.floor(t), u=t-k; return SUR.sky[k]*(1-u)+SUR.sky[(k+1)%NR]*u; };
}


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
window.__buildDesign && window.__buildDesign({L,MB,C,MAT,LV,TOP,solidBoxes,obstacles,rectObst,segObst,M,dtTop:dtWallTop});

const noteFor=(lv,n,t)=>M.rooms.forEach(r=>{ if(r.level===lv&&r.name===n) r.note=t; });
noteFor('OG','Wohnen/Küche/Essen','<span class="tag usr">You</span> Furnished after your picture (kitchen_haupt_img.jpeg); kitchen sizes from the Holzin drawings (Ansicht A of 26.11.2026). <span class="tag asm">Assumed</span> sizes of sofa, table, lamp, painting and light lines. The fireplace is in the plan but not in the picture.');
noteFor('OG','Sep. WC','<span class="tag usr">You</span> Designed after your picture (Seamless White Wall Bathroom): light stone-look tiles 120×120 on the WC wall and floor, white walls, fluted walnut floating vanity with stone top, round vessel basin, bronze fittings, backlit round mirror, textured painting. <span class="tag doc">Plan</span> positions of WC, basin, window and door. <span class="tag asm">Assumed</span> tile joints, vanity size and heights.');
// ceiling downlights (design) – simple grid per room
M.rooms.forEach(r=>{
  if(r.name==='Wohnen/Küche/Essen') return; // own lighting in design.js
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
// material colours are authored as display colours; lighting happens in linear light, then exposure + ACES (same curve as the kitchen studio)
const GLSKY=`uniform vec3 uZen;uniform vec3 uHor;uniform vec3 uSun;uniform vec3 uSunC;uniform float uExp;uniform float uExpO;uniform float uEnc;
vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}
vec3 tone(vec3 c,float o){if(uEnc>0.5)return sqrt(clamp(c*uExp*0.25,0.0,1.0));return pow(aces(c*mix(uExp,min(uExp,uExpO),o)),vec3(1.0/2.2));} // o: 1 = open air, keeps the outdoor exposure when seen from a room
vec3 skyCol(vec3 d){float h=max(d.y,0.0);vec3 c=mix(uHor,uZen,pow(h,0.45));if(d.y<0.0)c=mix(uHor,uHor*vec3(0.86,0.90,0.90),smoothstep(0.0,-0.5,d.y));
 float g=max(dot(d,uSun),0.0);return c+uSunC*(0.10*pow(g,24.0)+0.04*pow(g,4.0));}
`;
const FS=`precision highp float;varying vec3 vP;varying vec3 vN;varying vec3 vC;varying float vM;
uniform vec3 uEye;uniform vec3 uSky;uniform vec3 uGnd;uniform vec3 uRoom;uniform vec3 uLamp;
uniform vec3 uOak;uniform vec3 uFront;uniform vec3 uPlas;uniform vec3 uFacade;uniform float uEve;uniform float uLit;uniform float uTime;uniform float uFogD;uniform float uCut;uniform float uSnow;
uniform sampler2D uSh;uniform mat4 uShM;uniform float uShN;uniform float uShT;uniform float uShOn;
uniform sampler2D uVa;uniform sampler2D uVb;uniform vec3 uV0;uniform vec3 uVN;uniform float uVCols;uniform float uVRows;uniform float uVs;uniform float uVOn;
uniform sampler2D uAO;uniform vec2 uRes;uniform float uAOn;
#ifdef REFL
uniform samplerCube uEnv;uniform float uEnvOn;uniform float uEnvK;uniform vec3 uEnvP;uniform vec3 uBx0;uniform vec3 uBx1;uniform sampler2D uMirT;uniform vec4 uMir;uniform float uEnvM;
#endif
#ifdef CLIP
uniform vec4 uClip;
#endif
`+GLSKY+`float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2r(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1.0,0.0)),f.x),mix(h1(i+vec2(0.0,1.0)),h1(i+vec2(1.0,1.0)),f.x),f.y);}
// pattern detail fades to its average once it gets smaller than a pixel (no shimmer)
// The footprint is taken once in main(): derivatives inside the material branches make the GPU evaluate every branch.
#ifndef DERIV
uniform float uPx;
#endif
float PX;vec2 PU; // pixel footprint on the surface in metres: overall, and along the two pattern axes
float ft(vec2 k){return max(PU.x*k.x,PU.y*k.y);}
float nf(vec2 p,float w){return w>1.0?0.5:mix(n2r(p),0.5,smoothstep(0.35,1.0,w));}
float n2(vec2 p,vec2 k){return nf(p,ft(k));} // k = pattern scale (cells per metre) along both axes
float n2(vec2 p,float k){return nf(p,ft(vec2(k)));}
float fbm(vec2 p,vec2 k){float a=0.5,s=0.0,w=ft(k);for(int i=0;i<4;i++){s+=a*nf(p,w);p=p*2.03+17.0;a*=0.5;w*=2.03;}return s;}
float fbm(vec2 p,float k){return fbm(p,vec2(k));}
float edge(float e,float a,float b){float k=min(1.0,(b+a)/max(PX,1e-5));return mix(1.0,smoothstep(a,b+PX,e+PX*0.25),k);} // joint of half-width a..b, 0 in the joint
float grout(vec2 q,vec2 sz,float w){vec2 f=fract(q/sz)*sz;vec2 e=min(f,sz-f);return edge(min(e.x,e.y),0.0,w);}
// wood: p.x along the grain, p.y across (metres), sd = board seed. 0 dark .. 1 light
float wood(vec2 p,float sd,float rg){
 vec2 o=vec2(sd*37.0,sd*11.0);float w1=n2(p*vec2(0.7,5.0)+o,vec2(0.7,5.0))-0.5,w2=n2(p*vec2(2.3,14.0)+o,vec2(2.3,14.0))-0.5;
 float d=p.y+0.070*w1+0.016*w2+0.05*(n2(p*vec2(0.35,1.5)+o+5.0,vec2(0.35,1.5))-0.5);
 vec2 kc=vec2(floor(p.x/1.7+sd*5.0),sd*91.0);vec2 k=vec2((fract(p.x/1.7+sd*5.0)-0.5)*1.7-(h1(kc)-0.5),p.y-(h1(kc+3.0)-0.5)*0.12);
 float kd=length(k*vec2(0.30,1.0)),kn=step(0.62,h1(kc+7.0))*exp(-kd*kd*1400.0);d+=kn*0.03;
 float x=d*105.0;float ring=mix(0.5+0.5*sin(x+2.0*sin(x*0.31)),0.5,smoothstep(0.8,2.6,PU.y*105.0));
 float pore=n2(vec2(p.x*9.0,p.y*520.0)+o,vec2(9.0,520.0)),fib=fbm(vec2(p.x*1.6,p.y*70.0)+o,vec2(1.6,70.0)),big=n2(p*vec2(0.5,3.0)+o.yx,vec2(0.5,3.0));
 return clamp(0.10+rg*ring*ring+(0.56-rg)*fib+0.26*big+0.22*(pore-0.2)-0.55*kn*exp(-kd*kd*9000.0)-0.18*kn,0.0,1.0);}
float unpack(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}
float tap(vec2 ij,float z){return step(z,unpack(texture2D(uSh,(ij+0.5)/uShN)));}
// percentage-closer filter over TAPS x TAPS texels with fractional edge weights (smooth, no grain)
float sunVis(vec3 P,vec3 N,float nl){
 if(uShOn<0.5) return 1.0;
 vec4 q=uShM*vec4(P+N*uShT*(1.0+2.2*(1.0-nl)),1.0);vec3 p=q.xyz*0.5+0.5;
 if(p.x<0.002||p.x>0.998||p.y<0.002||p.y>0.998||p.z>1.0) return 1.0;
 float z=p.z-0.00018;vec2 t=p.xy*uShN-0.5;vec2 b=floor(t),f=t-b;float s=0.0,w=0.0;
 for(int i=0;i<TAPS;i++)for(int j=0;j<TAPS;j++){vec2 o=vec2(float(i),float(j));
  vec2 k=vec2(i==0?1.0-f.x:(i==TAPS-1?f.x:1.0),j==0?1.0-f.y:(j==TAPS-1?f.y:1.0));
  float g=k.x*k.y;s+=g*tap(b+o-float(TAPS/2-1),z);w+=g;}
 return s/w;}
// light volume: sky visibility (average + main direction), room bounce, lamp light; horizontal slices tiled in one texture
vec2 vuv(vec3 g,float y){float c=mod(y,uVCols),r=floor(y/uVCols);return vec2((c*uVN.x+g.x+0.5)/(uVCols*uVN.x),(r*uVN.z+g.z+0.5)/(uVRows*uVN.z));}
void vol(vec3 P,out vec4 a,out vec4 b){
 vec3 g=(P-uV0)/uVs;vec3 gc=clamp(g,vec3(0.0),uVN-1.0);vec3 e=abs(g-gc)*uVs;float o=clamp(max(e.x,max(e.y,e.z))*0.8,0.0,1.0);
 float y=min(floor(gc.y),uVN.y-2.0),f=gc.y-y;vec2 u0=vuv(gc,y),u1=vuv(gc,y+1.0);
 a=mix(texture2D(uVa,u0),texture2D(uVa,u1),f);b=mix(texture2D(uVb,u0),texture2D(uVb,u1),f);
 a=mix(a,vec4(0.5,1.0,0.5,1.0),o);b=mix(b,vec4(1.0,0.0,0.0,1.0),o);
 if(uVOn<0.5){a=vec4(0.5,0.75,0.5,0.8);b=vec4(0.7,uEve*0.6,0.0,1.0);}}
void main(){
#ifdef CLIP
 if(dot(uClip.xyz,vP)<uClip.w)discard;
#endif
 vec3 N=normalize(vN);vec3 V=normalize(uEye-vP);if(dot(N,V)<0.0)N=-N;
 int m=int(vM+0.5);vec3 c=vC;float spec=0.0;float alpha=1.0;bool unlit=false;float em=1.0,hb=0.0;
#ifdef DERIV
 vec3 dx=dFdx(vP),dy=dFdy(vP),f3=abs(dx)+abs(dy);PX=length(f3)*0.7;
#else
 PX=length(uEye-vP)*uPx;vec3 f3=vec3(PX);
#endif

 vec2 uv=abs(N.y)>0.6?vP.xz:(abs(N.x)>0.6?vP.zy:vP.xy);PU=abs(N.y)>0.6?f3.xz:(abs(N.x)>0.6?f3.zy:f3.xy);
 if(m==1){vec2 q=vP.xz;float row=floor(q.y/0.19);float off=h1(vec2(row,3.0))*2.2;float col=floor((q.x+off)/2.1);float r=h1(vec2(row,col)); // smoked oak planks 19 cm
   float w=wood(vec2(q.x,(fract(q.y/0.19)-0.5)*0.19),r,0.10);c=uOak*(0.86+0.34*r)*(0.62+0.86*w);
   float e=min(fract(q.y/0.19),1.0-fract(q.y/0.19))*0.19,ex=min(fract((q.x+off)/2.1),1.0-fract((q.x+off)/2.1))*2.1;c*=mix(0.45,1.0,edge(min(e,ex),0.0008,0.0025));}
 else if(m==2){c=vC*(0.95+0.06*fbm(uv*3.0,3.0));c*=mix(0.80,1.0,grout(uv,vec2(0.6,0.6),0.006));spec=0.12;}
 else if(m==3){vec2 p=uv+vec2(0.0,0.035*(fbm(uv*vec2(1.3,2.0),vec2(1.3,2.0))-0.5)); // travertine, cut along the beds (ref_bathroom.jpeg)
   float b1=fbm(vec2(p.x*0.8,p.y*16.0),vec2(0.8,16.0)),b2=fbm(vec2(p.x*2.6,p.y*70.0),vec2(2.6,70.0)),b3=n2(p*vec2(0.5,3.2),vec2(0.5,3.2));
   c=vC*vec3(0.985,1.0,1.03)*(0.86+0.10*b1+0.13*b2+0.07*b3);c=mix(c,vC*vec3(0.88,0.80,0.70),0.40*smoothstep(0.50,0.72,b1*0.6+b3*0.4));
   float po=smoothstep(0.66,0.86,n2(p*vec2(120.0,300.0),vec2(120.0,300.0))*0.7+0.3*n2(p*vec2(34.0,90.0),vec2(34.0,90.0)))*smoothstep(0.44,0.62,b1);c*=1.0-0.26*po;c*=mix(0.80,1.0,grout(uv,vec2(1.2,0.6),0.0025));}
 else if(m==4){vec2 q=abs(N.y)>0.6?vP.xz:(abs(N.x)>0.6?vec2(vP.z,vP.y):vec2(vP.x,vP.y)); // Taj Mahal quartzite: crystalline layers drifting diagonally, soft gold-grey veins (ref_kitchen.png)
   q=mat2(0.87,-0.49,0.49,0.87)*q;PU=vec2(max(PU.x,PU.y));vec2 wr=vec2(fbm(q*0.9+3.0,0.9),fbm(q*0.9+31.0,0.9))-0.5;vec2 p=q+wr*vec2(0.25,0.34);
   float l1=fbm(p*vec2(0.7,5.0),vec2(0.7,5.0)),l2=fbm(p*vec2(3.0,19.0)+9.0,vec2(3.0,19.0)),l3=fbm(p*vec2(14.0,60.0)+40.0,vec2(14.0,60.0)),cl=fbm(q*vec2(1.2,2.6)+50.0,vec2(1.2,2.6));
   float lay=l1*0.5+l2*0.3+l3*0.2;c=mix(vC*vec3(0.94,0.93,0.92),vC*vec3(1.09,1.09,1.10),smoothstep(0.36,0.60,lay));
   c=mix(c,vC*vec3(1.02,0.96,0.87),0.45*smoothstep(0.46,0.66,cl));
   float v=abs(l1+0.35*(l2-0.5)-0.49),br=smoothstep(0.40,0.62,fbm(q*vec2(0.9,2.0)+200.0,vec2(0.9,2.0)));
   c=mix(c,vC*vec3(0.88,0.80,0.69),0.40*br*(1.0-smoothstep(0.0,0.035,v)));c*=0.95+0.10*n2(q*190.0,190.0);}
 else if(m==5){spec=0.6;}
 else if(m==6||m==30){vec2 p=m==30?uv:uv.yx;if(m==6)PU=PU.yx;float bd=floor(p.y/0.30+0.37);float w=wood(vec2(p.x,(fract(p.y/0.30+0.37)-0.5)*0.30),h1(vec2(bd,4.0)),0.10);c=vC*(0.66+0.76*w);}
 else if(m==7){c=uPlas*(0.97+0.05*fbm(uv*2.5,2.5));}
 else if(m==8){float s=fract(vP.x/0.52);c=vC*(0.9+0.12*fbm(uv*0.8,0.8));c*=mix(0.55,1.0,edge(min(s,1.0-s)*0.52,0.004,0.010));}
 else if(m==9){c=vC*(0.9+0.16*fbm(uv*4.0,4.0));}
 else if(m==10){c=vC*(0.75+0.4*fbm(vP.xz*0.6,0.6))*(0.9+0.15*n2(vP.xz*9.0,9.0));c=mix(vec3(dot(c,vec3(0.3,0.59,0.11))),c,0.72)*0.86;}
 else if(m==11){c=vC+0.08*sin(vP.x*9.0+uTime*1.5)*sin(vP.z*7.0+uTime);spec=0.8;}
 else if(m==12){unlit=true;c=vC;em=max(mix(1.1,3.2,uEve),1.9*smoothstep(0.1,0.4,uLit)/uExp);}
 else if(m==13){c=uFront*(0.98+0.04*fbm(uv*3.0,3.0));spec=0.08;}
 else if(m==14){c=vC*(0.96+0.05*fbm(uv*5.0,5.0));}
 else if(m==24){float rh=0.40;float ry=floor(uv.y/rh);float w=0.75+0.6*h1(vec2(ry,3.1));float qx=uv.x/w+3.0*h1(vec2(ry,7.7));float id=floor(qx);
  vec2 cl=vec2(fract(qx)*w,fract(uv.y/rh)*rh);float e=min(min(cl.x,w-cl.x),min(cl.y,rh-cl.y));float jt=edge(e,0.004,0.012);
  float r=h1(vec2(id,ry));float rg=0.5*fbm(uv*18.0+r*9.0,18.0)+0.5*fbm(uv*70.0,70.0);
  c=vC*(0.72+0.5*r)*(0.68+0.65*rg);c+=vec3(0.10)*smoothstep(0.70,0.88,fbm(uv*28.0+id*1.7,28.0));c*=mix(0.22,1.0,jt);hb=0.012*jt*(0.4+0.6*rg);c=mix(vec3(dot(c,vec3(0.3,0.59,0.11))),c,0.45)*0.88;}
 else if(m==26){float rh=0.38;float ry=floor(uv.y/rh);float w=0.80+0.45*h1(vec2(ry,5.3));float qx=uv.x/w+4.0*h1(vec2(ry,9.1));float id=floor(qx); // large rough-cut granite blocks (ref. shopping.webp)
  vec2 cl=vec2(fract(qx)*w,fract(uv.y/rh)*rh);float e=min(min(cl.x,w-cl.x),min(cl.y,rh-cl.y));float jt=edge(e,0.006,0.022),bv=smoothstep(0.0,0.06,e);
  float r=h1(vec2(id,ry));c=vec3(0.76,0.75,0.77)*(0.80+0.30*r)*(0.75+0.5*n2(uv*200.0,200.0))*(0.85+0.3*fbm(uv*14.0+r*7.0,14.0));
  c*=1.0-0.35*step(0.82,n2(uv*330.0,330.0));c*=0.8+0.2*bv;c*=mix(0.30,1.0,jt);hb=0.014*jt*(0.5+0.5*fbm(uv*14.0+r*7.0,14.0));}
 else if(m==28){vec2 sz=vec2(1.2,0.6);vec2 id=floor(uv/sz);float r=h1(id);vec2 p=uv*0.9+r*13.0; // dark slate-look ceramic 120×60 (ref. bad_mario/platte_bad_mario.jpeg)
  float s=fbm(p*1.3+vec2(fbm(p*2.1,2.1)*1.5),1.3);c=vC*(0.75+0.55*s)*(0.9+0.2*n2(uv*60.0,60.0));
  c=mix(c,vec3(0.36,0.25,0.18),smoothstep(0.52,0.72,fbm(p*0.9+5.0,0.9))*0.6);c=mix(c,vec3(0.19,0.22,0.26),smoothstep(0.5,0.7,fbm(p*1.1+11.0,1.1))*0.45);
  c=mix(c,vec3(0.55,0.53,0.50),smoothstep(0.005,0.0,abs(fbm(p*1.6+3.0,1.6)-0.5))*smoothstep(0.55,0.7,fbm(p*0.7+21.0,0.7))*0.45);c*=mix(0.6,1.0,grout(uv,sz,0.003));spec=0.10;}
 else if(m==29){c=vC*(0.72+0.55*n2(uv*260.0,260.0))*(0.9+0.2*fbm(uv*8.0,8.0));c+=vec3(0.07)*step(0.92,n2(uv*420.0,420.0));spec=0.12;} // black granite (honed, fine grain)
 else if(m==27||m==38){unlit=true;vec2 d=vP.xy-vC.xy;float ay=abs(d.y);float hw=0.05+0.42*ay;float k=clamp(1.0-abs(d.x)/hw,0.0,1.0);k=k*k*(3.0-2.0*k);float f=exp(-ay*1.5)*smoothstep(0.10,0.16,ay);c=vec3(1.0,0.78,0.46);if(m==38){em=1.7/uExp;c=vec3(1.0,0.86,0.68);}alpha=(m==27?uEve:min(1.0,1.5*uLit))*0.75*k*f;} // wall-light cone (evening only), vC = lamp x,y
 else if(m==33){unlit=true;float e=vC.y<0.5?vP.y:(vC.y<1.5?vP.x:vP.z);float d=abs(e-vC.x);em=1.5/uExp;c=vec3(1.0,0.80,0.57);alpha=min(1.0,1.8*uLit)*vC.z*(0.70*exp(-d*8.0)+0.42*exp(-d*2.6))*smoothstep(0.9,0.6,d);} // light washing a wall or ceiling from an LED line; vC = line position, axis (0 y, 1 x, 2 z), strength
 else if(m==43){unlit=true;float alt=vC.x,sl=vC.y;vec2 q=vP.xz;float n=n2r(q/650.0)*0.6+n2r(q/170.0+3.7)*0.4; // landscape: meadow, forest, alpine grass, rock, snow (by height, slope, season); own sun + sky light
  vec3 g=mix(vec3(0.44,0.52,0.29),vec3(0.52,0.55,0.33),n2r(q/90.0));float fo=smoothstep(0.40,0.52,n+0.35*sl)*smoothstep(0.80,1.0,alt)*(1.0-smoothstep(1.80,2.05,alt));
  c=mix(g,vec3(0.15,0.23,0.13)*(0.75+0.5*n2r(q/14.0)),fo);c=mix(c,vec3(0.50,0.49,0.37),smoothstep(2.0,2.3,alt)*(1.0-fo));c=mix(c,vec3(0.50,0.48,0.45),clamp(smoothstep(0.50,0.72,sl)+smoothstep(2.4,2.8,alt)*smoothstep(0.25,0.45,sl),0.0,1.0));
  c=mix(c,vec3(0.94,0.95,0.98),smoothstep(uSnow-0.08,uSnow+0.08,alt+0.25*(n-0.5))*(1.0-smoothstep(0.62,0.80,sl)));
  vec3 Nt=normalize(vN);vec3 lt=uSunC*max(dot(Nt,uSun),0.0)+uSky*(0.45+0.45*Nt.y)+uGnd*0.25;c=pow(pow(c,vec3(2.2))*lt*0.92,vec3(1.0/2.2));}
 else if(m==41||m==42){vec3 d=vP-vC;vec3 q=vP*24.0;float n=0.55*n2r(q.xy+q.z*1.7)+0.45*n2r(q.zy*1.3+vec2(3.1,7.7));float k=n-length(d)*3.2;if(k<0.06)discard; // blossom cluster on a card; vC = card centre
  vec3 pk=m==41?mix(vec3(0.80,0.42,0.60),vec3(0.98,0.80,0.88),n):mix(vec3(0.86,0.84,0.86),vec3(1.0,0.99,0.98),n);c=mix(pk*0.72,pk,smoothstep(0.06,0.35,k));}
 else if(m==40){unlit=true;vec3 d=vP-vC;float h=length(d.xz),v=d.y/0.40;vec2 p=vec2(h*7.0+vC.x*13.0+vC.z*7.0,v*2.6-uTime*1.9);float n=0.5*n2r(p)+0.3*n2r(p*2.1+17.0)+0.2*n2r(p*4.3+5.0); // flame tongue on crossed cards; vC = base centre
  float w=0.085*pow(max(1.0-v,0.0),0.8)*(0.65+0.7*n)+0.012;float k=smoothstep(w,w*0.25,h)*smoothstep(-0.06,0.08,v)*smoothstep(1.0,0.45,v+0.35*(n-0.5));
  c=mix(vec3(0.95,0.22,0.03),vec3(1.0,0.78,0.38),smoothstep(0.65,0.05,v)*smoothstep(w,w*0.2,h));c=mix(c,vec3(0.25,0.35,1.0),0.35*smoothstep(0.12,0.0,v)*smoothstep(w*0.5,0.0,h));em=1.7/max(uExp,0.2);alpha=clamp(k*1.1,0.0,0.95);}
 else if(m==34){unlit=true;float d=max(length((vC.z<0.0?vP.zy:vP.xy)-vC.xy)-abs(vC.z),0.0);em=1.9/uExp;c=vec3(1.0,0.83,0.62);alpha=min(1.0,1.4*uLit)*(0.75*exp(-d*22.0)+0.25*exp(-d*6.0))*smoothstep(0.42,0.2,d);} // halo of a backlit round mirror; vC = centre x,y + radius
 else if(m==35){c=vC;float fz=abs(dot(N,V));alpha=mix(0.98,0.86,fz)*(0.96+0.04*n2(uv*vec2(500.0,40.0),vec2(500.0,40.0)));} // sheer curtain, denser where the folds turn away
 else if(m==36){vec2 q=vec2((vC.x-vP.z)/2.0,(vP.y-vC.y));vec2 w=vec2(fbm(q*2.2+3.0,2.2),fbm(q*2.2+19.0,2.2))-0.5; // abstract painting, 2.0 x 1.0 m (kitchen_haupt_img.jpeg): cream swirl, green and oxblood bands, gold seams
   float sw=length((q-vec2(0.62,0.66))*vec2(1.5,1.0)+0.25*w),st=0.5+0.5*sin(sw*30.0+6.0*fbm(q*5.0,5.0));c=mix(vec3(0.86,0.78,0.64),vec3(0.95,0.90,0.79),st);c=mix(c,vec3(0.74,0.60,0.42),0.6*smoothstep(0.40,0.75,fbm(q*3.0+7.0,3.0)*0.7+sw*0.35));
   float g1=0.40-0.18*sin(q.x*5.2+0.6)+0.22*q.x*q.x+0.16*w.x,g0=g1-0.24-0.10*sin(q.x*7.0)-0.1*w.y,rd=0.52*smoothstep(0.50,1.0,q.x+0.2*w.y)-0.02+0.12*w.x;
   float tx=0.75+0.5*fbm(q*vec2(6.0,22.0)+w*4.0,vec2(6.0,22.0));float inG=smoothstep(0.0,0.012,g1-q.y)*smoothstep(0.0,0.02,q.y-g0),inR=smoothstep(0.0,0.012,rd-q.y);
   c=mix(c,mix(vec3(0.16,0.25,0.15),vec3(0.42,0.50,0.34),fbm(q*4.0+40.0,4.0))*tx,inG);c=mix(c,vec3(0.36,0.07,0.05)*tx,inR);
   float gd=max(1.0-smoothstep(0.0,0.012,abs(q.y-g1)),max((1.0-inR)*(1.0-smoothstep(0.0,0.008,abs(q.y-g0))),1.0-smoothstep(0.0,0.012,abs(q.y-rd))));c=mix(c,vec3(0.80,0.60,0.28),0.8*gd);}
 else if(m==37){vec2 q=mat2(0.80,-0.60,0.60,0.80)*uv;PU=vec2(max(PU.x,PU.y));vec2 w=vec2(fbm(q*1.6+5.0,1.6),fbm(q*1.6+27.0,1.6))-0.5;vec2 p=q+0.35*w; // light warm stone-look porcelain 120 x 120 (Seamless White Wall Bathroom.png): soft clouds, faint pale veins, fine crackle; joints at x 1.25 / y,z 1.40
   float l=fbm(p*vec2(1.2,3.0),vec2(1.2,3.0)),f=fbm(p*14.0+9.0,14.0);c=vC*(0.90+0.10*l+0.08*f);
   float v=abs(fbm(p*vec2(0.9,4.0)+60.0,vec2(0.9,4.0))-0.5);c=mix(c,vC*1.10,0.35*(1.0-smoothstep(0.0,0.012,v))*smoothstep(0.40,0.60,fbm(q*1.1+90.0,1.1)));
   float cr=abs(n2(uv*38.0+3.0,38.0)-0.5);c*=1.0-0.014*(1.0-smoothstep(0.0,0.10,cr));
   c=mix(vC*0.86,c,grout(uv+vec2(-0.05,-0.20),vec2(1.2,1.2),0.0015));}
 else if(m==39){vec2 q=vec2((vC.x-vP.z)/0.60,(vP.y-vC.y)/0.95);vec2 w=vec2(fbm(q*3.0+11.0,3.0),fbm(q*3.0+29.0,3.0))-0.5; // textured abstract 0.60 x 0.95 m on a wall facing +x (Seamless White Wall Bathroom.png): cream and sand layers, olive band from top right to bottom left; vC = right edge z, bottom y
   float d=q.y-(0.30+0.42*q.x+0.07*sin(q.x*7.0))-0.10*w.x,bw=0.07+0.05*sin(q.x*3.0+1.0);
   float st=fbm(vec2(q.x*9.0+d*6.0,d*18.0)+w*5.0,vec2(9.0,18.0));vec3 cm=vec3(0.90,0.84,0.74),sd=vec3(0.76,0.64,0.50);
   c=mix(cm,sd,smoothstep(0.18,0.32,d+0.08*w.y)*(1.0-smoothstep(0.45,0.60,d)));c=mix(c,sd*0.95,smoothstep(0.25,0.40,-d-0.06*w.y));
   c=mix(c,mix(vec3(0.27,0.30,0.18),vec3(0.42,0.45,0.30),st),1.0-smoothstep(bw-0.01,bw+0.01,abs(d)));c*=0.93+0.12*st;hb=0.0015*st;}
 else if(m==25){float n1=n2(uv*95.0,95.0),n3=n2(uv*38.0+7.0,38.0);c=vC*(0.62+0.5*n1)*(0.85+0.3*n3)*(0.92+0.16*fbm(uv*5.0,5.0));c=mix(vec3(dot(c,vec3(0.3,0.59,0.11))),c,0.65)*0.90;}
 else if(m==23){c=uFacade*(0.96+0.05*fbm(uv*5.0,5.0));}
 else if(m==15){vec2 q=uv*vec2(2.2,3.4);vec2 id=floor(q+vec2(0.5*floor(q.y),0.0));float r=h1(id);c=vC*(0.72+0.45*r)*(0.9+0.15*fbm(uv*6.0,6.0));c*=mix(0.45,1.0,grout(q+vec2(0.5*floor(q.y),0.0),vec2(1.0,1.0),0.06));}
 else if(m==16){c=vC*(0.9+0.2*n2(uv*40.0,40.0));}
 else if(m==17){spec=0.15;}
 else if(m==18){spec=0.7;c=vC*(0.97+0.06*n2(uv*vec2(8.0,400.0),vec2(8.0,400.0)));}
 else if(m==19){unlit=true;float f=fbm(vec2(vP.x*6.0,vP.y*4.0-uTime*2.5),vec2(6.0,4.0));c=mix(vec3(1.0,0.35,0.05),vec3(1.0,0.66,0.22),f)*(0.7+0.6*f);em=mix(1.0,1.5,uEve);c*=vec3(1.0,0.80,0.55);}
 else if(m==20){float bd=floor(uv.x/0.14),fx=fract(uv.x/0.14);float r=h1(vec2(bd,1.7)); // stained fir boards (gebeizte_fassade.png): amber-brown figure, dark saw marks across the grain
   PU=PU.yx;float w=wood(vec2(uv.y,(fx-0.5)*0.14),r,0.30);PU=PU.yx;float sm=smoothstep(0.52,0.92,n2(vec2(uv.x*38.0+r*20.0,uv.y*120.0),vec2(38.0,120.0)))*smoothstep(0.42,0.66,n2(uv*vec2(9.0,2.2)+r*7.0,vec2(9.0,2.2)));
   c=mix(vec3(0.33,0.19,0.10),vec3(0.78,0.53,0.31),clamp(w*1.15+0.22*(r-0.5),0.0,1.0))*(1.0-0.30*sm);hb=w*0.0010-0.0002*sm;c*=mix(0.35,1.0,edge(min(fx,1.0-fx)*0.14,0.0015,0.004));}
 else if(m==21){c=vC*(0.97+0.04*fbm(uv*3.0,3.0));}
 else if(m==22){float wv=n2(uv*vec2(330.0,90.0),vec2(330.0,90.0))*0.5+n2(uv*vec2(90.0,330.0),vec2(90.0,330.0))*0.5;c=vC*(0.82+0.24*wv+0.08*fbm(uv*5.0,5.0));hb=0.0009*wv;}
#ifdef DERIV
 vec2 dh=vec2(dFdx(hb),dFdy(hb));
#endif
 vec3 col,N2=N;float open=0.0;c=pow(max(c,0.0),vec3(2.2));c=mix(vec3(dot(c,vec3(0.3,0.59,0.11))),c,m==20?0.66:0.85);
 if(unlit){col=c*em;if(m==27)col=c*0.9;}
 else{
  c*=0.92;
#ifdef DERIV
  if(hb!=0.0){vec3 r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dh.x*r1+dh.y*r2);N2=normalize(abs(dt)*N-g);if(dot(N2,V)<0.02)N2=N;}
#endif
  // roughness / reflectance / metal per material
  float ro=0.9,f0=0.03,me=0.0;
  if(m==1)ro=0.62;else if(m==2)ro=0.38;else if(m==3)ro=0.45;else if(m==4){ro=0.32;f0=0.04;}else if(m==6||m==30)ro=0.50;else if(m==8){ro=0.48;f0=0.06;}else if(m==11){ro=0.04;f0=0.03;}
  else if(m==13)ro=0.60;else if(m==17)ro=0.48;else if(m==18){ro=0.26;me=0.72;}else if(m==28)ro=0.40;else if(m==29)ro=0.22;else if(m==37)ro=0.50;else if(m==31){ro=0.06;f0=0.05;}else if(m==32){ro=0.0;me=1.0;c=vec3(0.86,0.88,0.88);}else if(m==0)ro=0.35;else if(m==5)ro=0.02;
  float ao=uAOn>0.5?texture2D(uAO,gl_FragCoord.xy/uRes).r:1.0;
  vec4 a,b;vol(vP+N*0.35,a,b);
  float v0=mix(a.a*a.a,1.0,uCut),T=mix(b.r*b.r,1.0,uCut),lm=b.g*b.g*4.0;vec3 v1=mix(a.rgb-0.5,vec3(0.0,0.5,0.0),uCut);
  open=smoothstep(0.28,0.75,b.r*b.r)*0.85;float sk=max(0.5*v0+dot(N2,v1),0.12*v0);
  vec3 amb=uSky*sk+uGnd*(0.5-0.5*N2.y)*v0+uRoom*T;vec3 lmp=uLamp*lm*(0.88+0.17*N2.y+0.09*N2.x-0.05*N2.z)*(hb!=0.0?0.75+0.25*clamp(dot(N2,N)*4.0-3.0,0.0,1.0):1.0);
  float nl=m==35?0.55*abs(dot(N,uSun)):max(dot(N2,uSun),0.0);if(m==35)amb*=2.4;float s=nl>0.0&&(m==35||dot(N,uSun)>0.0)?sunVis(vP,N,max(dot(N,uSun),0.0)):0.0;
  vec3 F0=mix(vec3(f0),c,me);float NV=max(dot(N2,V),0.0);vec3 H=normalize(uSun+V);float a2=max(ro*ro,0.004);a2*=a2;float nh=max(dot(N2,H),0.0),dn=nh*nh*(a2-1.0)+1.0;
  vec3 sp=ro<0.85?F0*min(a2/(3.14159*dn*dn)*0.25,m==5||m==11?60.0:9.0)*nl*s*uSunC:vec3(0.0);
  col=c*(1.0-me)*(amb*ao+lmp*mix(1.0,ao,0.75)+uSunC*nl*s)+sp;
  if(ro<0.70){
   vec3 Rf=reflect(-V,N2);vec3 ev=mix((amb+lmp)*0.55,skyCol(Rf),clamp(v0*(0.5+dot(Rf,v1)/max(v0,0.05)),0.0,1.0)*(m==5||m==11||m==31||m==32?1.0:0.8));
#ifdef REFL
   if(uEnvOn>0.5){vec3 rd=Rf;vec3 ib=step(uBx0-0.4,vP)*step(vP,uBx1+0.4);
    if(uEnvOn>1.5&&ib.x*ib.y*ib.z>0.5){vec3 iv=1.0/(Rf+vec3(1e-5));vec3 t1=(uBx0-vP)*iv,t2=(uBx1-vP)*iv,tm=max(t1,t2);float t=max(min(tm.x,min(tm.y,tm.z)),0.0);rd=vP+Rf*t-uEnvP;}
    vec3 q=textureCube(uEnv,rd,ro*7.0).rgb;ev=mix(ev,q*q*uEnvK,uEnvOn>1.5?ib.x*ib.y*ib.z:1.0);}
   if(m==32&&uMir.w>-1e5&&abs(dot(uMir.xyz,vP)-uMir.w)<0.03){vec3 q=texture2D(uMirT,gl_FragCoord.xy/uRes).rgb;ev=q*q*uEnvM;}
#endif
   vec4 k=ro*vec4(-1.0,-0.0275,-0.572,0.022)+vec4(1.0,0.0425,1.04,-0.04);float k4=min(k.x*k.x,exp2(-9.28*NV))*k.x+k.y;vec2 AB=vec2(-1.04,1.04)*k4+k.zw;
   if(m==32)col=ev*c;else if(m!=5)col+=ev*(F0*AB.x+AB.y)*mix(1.0,ao,0.8)*(m==1?0.65:1.0);
   else{float F=0.6*(0.015+0.985*pow(1.0-NV,5.0));alpha=clamp(0.03+F,0.0,0.85);col=(ev*F+sp)/max(alpha,0.01);}
  }
 }
 float d=length(uEye-vP);float fg=1.0-exp(-max(d-14.0,0.0)*uFogD);if(m!=27)col=mix(col,uHor,fg*0.8);
 gl_FragColor=vec4(tone(col,open),alpha);
}`;
// sky backdrop (full-screen triangle)
const BVS=`attribute vec3 aP;uniform mat4 uIVP;varying vec3 vD;uniform vec3 uEye;void main(){vec4 p=uIVP*vec4(aP.xy,1.0,1.0);vD=p.xyz/p.w-uEye;gl_Position=vec4(aP.xy,0.99999,1.0);}`;
const BFS=`precision highp float;varying vec3 vD;`+GLSKY+`void main(){gl_FragColor=vec4(tone(skyCol(normalize(vD)),0.85),1.0);}`;
// sun / sky-direction depth maps
const SVS=`attribute vec3 aP;uniform mat4 uVP;varying float vD;void main(){gl_Position=uVP*vec4(aP,1.0);vD=gl_Position.z*0.5+0.5;}`;
const SFS=`precision highp float;varying float vD;
void main(){vec4 e=fract(clamp(vD,0.0,0.99999)*vec4(1.0,255.0,65025.0,16581375.0));e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);gl_FragColor=e;}`;
// contact shading: half-size normal+distance pass, AO pass (4x4 rotated pattern), depth-aware 4x4 blur that removes the pattern
const ZMAX='80.0';
const NVS=`attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;varying vec3 vP;varying vec3 vN;void main(){vP=aP;vN=aN;gl_Position=uVP*vec4(aP,1.0);}`;
const NFS=`precision highp float;varying vec3 vP;varying vec3 vN;uniform vec3 uEye;
void main(){vec3 N=normalize(vN),v=uEye-vP;if(dot(N,v)<0.0)N=-N;N/=abs(N.x)+abs(N.y)+abs(N.z);
 vec2 o=N.y>=0.0?N.xz:(1.0-abs(N.zx))*vec2(N.x>=0.0?1.0:-1.0,N.z>=0.0?1.0:-1.0);
 float d=clamp(length(v)/`+ZMAX+`,0.0,0.9999)*255.0;gl_FragColor=vec4(o*0.5+0.5,floor(d)/255.0,fract(d));}`;
const AOC=`precision highp float;uniform sampler2D uN;uniform vec2 uRes;uniform mat4 uIVP;uniform vec3 uEye;
float dist(vec4 t){return (t.b*255.0+t.a)/255.0*`+ZMAX+`;}
vec3 ray(vec2 uv){vec4 p=uIVP*vec4(uv*2.0-1.0,1.0,1.0);return normalize(p.xyz/p.w-uEye);}
`;
const AFS=AOC+`uniform float uR;uniform float uFocal;
void main(){vec2 uv=gl_FragCoord.xy/uRes;vec4 t=texture2D(uN,uv);float d=dist(t);if(d>`+ZMAX+`*0.99){gl_FragColor=vec4(1.0);return;}
 vec2 e=t.rg*2.0-1.0;vec3 N=vec3(e.x,1.0-abs(e.x)-abs(e.y),e.y);if(N.y<0.0)N.xz=(1.0-abs(N.zx))*vec2(N.x>=0.0?1.0:-1.0,N.z>=0.0?1.0:-1.0);N=normalize(N);
 vec3 P=ray(uv)*d;float rp=clamp(uR*uFocal/d,2.0,uRes.y*0.22);
 vec2 q=mod(floor(gl_FragCoord.xy),4.0);float ang=(q.x*4.0+q.y+mod(q.x+q.y,2.0)*8.0)*0.392699,oc=0.0;
 for(int i=0;i<12;i++){float fi=(float(i)+0.5)/12.0,a=ang+float(i)*2.39996;vec2 s=uv+vec2(cos(a),sin(a))*sqrt(fi)*rp/uRes;
  if(s.x<0.0||s.y<0.0||s.x>1.0||s.y>1.0)continue;
  vec3 v=ray(s)*dist(texture2D(uN,s))-P;float l=length(v)+1e-4;oc+=max(dot(N,v/l)-0.10,0.0)*(1.0-smoothstep(uR*0.5,uR*1.4,l));}
 gl_FragColor=vec4(vec3(clamp(1.0-oc/12.0*2.1,0.0,1.0)),1.0);}`;
const LFS=AOC+`uniform sampler2D uA;
void main(){vec2 px=1.0/uRes,uv=gl_FragCoord.xy*px;float d=dist(texture2D(uN,uv)),s=0.0,w=0.0;
 for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 u=uv+(vec2(float(i),float(j))+0.5)*px;float k=max(0.001,1.0-abs(dist(texture2D(uN,u))-d)/(0.04*d+0.02));s+=k*texture2D(uA,u).r;w+=k;}
 gl_FragColor=vec4(vec3(s/w),1.0);}`;
const QVS=`attribute vec3 aP;void main(){gl_Position=vec4(aP.xy,0.0,1.0);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
const ATTR=['aP','aN','aC','aM'];
function program(v,f){ const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,v)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));
  ATTR.forEach((n,i)=>gl.bindAttribLocation(p,i,n)); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u={}; for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ const nm=gl.getActiveUniform(p,i).name; u[nm]=gl.getUniformLocation(p,nm); } return {p,u}; }
const DER=gl.getExtension('OES_standard_derivatives');
const variant=(taps,defs)=>program(VS,(DER?'#extension GL_OES_standard_derivatives : enable\n#define DERIV\n':'')+defs.map(d=>'#define '+d+'\n').join('')+FS.replace(/TAPS/g,String(taps)));
const PMAIN={refl:variant(4,['REFL']), high:variant(4,[]), light:variant(2,[]), cap:variant(2,['CLIP'])}; // cap = into the reflection images
const PSKY=program(BVS,BFS), PSH=program(SVS,SFS), PN=program(NVS,NFS), PAO=program(QVS,AFS), PBL=program(QVS,LFS);
const A={P:0,N:1,C:2,M:3};
const quadVbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,quadVbo); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),gl.STATIC_DRAW);
function quad(){ gl.bindBuffer(gl.ARRAY_BUFFER,quadVbo); [1,2,3].forEach(i=>gl.disableVertexAttribArray(i)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0); gl.drawArrays(gl.TRIANGLES,0,3); }
const lampSrc=collectLamps(), mirrors=collectMirrors();
let triCount=0;
for(const k in layers){ const Ly=layers[k]; const arr=new Float32Array(Ly.mb.a); Ly.count=arr.length/10; triCount+=Ly.count/3;
  Ly.vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,Ly.vbo); gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW); Ly.mb=null; }
if(FAR){ FAR.vbo=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,FAR.vbo); gl.bufferData(gl.ARRAY_BUFFER,FAR.arr,gl.STATIC_DRAW); triCount+=FAR.count/3; FAR.arr=null; }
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
const S = { mode:'orbit', level:'all', design:true, ceilings:true, roof:true, evening:false, oak:'smoked', fronts:'greige', facade:'current', lamps:true, chem:true, treeP:true, treeW:true, doors:true, photo:true,
  day:111, time:15, quality:'auto', // 21 April 15:00 (the cherry trees are in blossom)
  orbit:{tx:7.3,ty:-1.0,tz:8.5,dist:36,yaw:-0.75,pitch:0.42},
  walk:{x:6.2,z:6.2,feet:0,yaw:0.9,pitch:-0.05,vy:0}, moveF:0, moveR:0, keys:{} };
const START = {UG:[3.0,14.5,-6.45,0.0],EG:[9.8,7.6,-2.75,0.2],OG:[5.6,7.4,0,0.75],DG:[3.2,4.0,2.82,1.2],DT:[4.0,5.0,5.70,1.7]};
const OAK = {smoked:[0.36,0.26,0.19], natural:[0.66,0.52,0.36]};
const FRONTS = {greige:[0.93,0.91,0.87], walnut:[0.33,0.23,0.16]};
const FACADE = {current:[0.96,0.96,0.95], white:[1.0,1.0,1.0]};

function levelOfFeet(y){ let best='UG'; for(const lv of ORDER){ if(y>=LV[lv].ffl-0.95) best=lv; } return best; }
function currentLevel(){ return S.mode==='walk' ? levelOfFeet(S.walk.feet) : (S.level==='all'?'DT':S.level); }
const treeOn=Ly=>(Ly.cat!=='treeP'||S.treeP)&&(Ly.cat!=='treeW'||S.treeW);
function layerVisible(Ly){
  if(Ly.lv==='site') return treeOn(Ly);
  const idx=ORDER.indexOf(Ly.lv);
  if(Ly.cat==='floorD' && !S.design) return false;
  if(Ly.cat==='floorA' && S.design) return false;
  if((Ly.cat==='flue'||Ly.cat==='fluecap') && S.design && !S.chem) return false;
  if((Ly.cat==='chem'||Ly.cat==='chemG') && !(S.design&&S.chem)) return false;
  if((Ly.cat==='design'||Ly.cat==='glassD') && !S.design) return false; // glassD = glass of furniture and fittings
  if(Ly.cat==='doors' && !(S.design&&S.doors)) return false; // door leaves (assumed), switch
  if(S.mode==='orbit'){
    if(S.level==='all'){ if((Ly.cat==='roofcap'||Ly.cat==='fluecap')) return S.roof; return true; }
    const li=ORDER.indexOf(S.level);
    if(idx>li) return false;
    if((Ly.cat==='roofcap'||Ly.cat==='fluecap')) return false;
    if(S.level==='DT' && Ly.lv==='DT' && Ly.cat==='roof') return true;
    return true;
  } else {
    if(S.ceilings) { if((Ly.cat==='roofcap'||Ly.cat==='fluecap')) return S.roof; return true; }
    const li=ORDER.indexOf(levelOfFeet(S.walk.feet));
    if(idx>li) return false; if((Ly.cat==='roofcap'||Ly.cat==='fluecap')) return false; return true;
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
  const segs=obstacles[lv].concat(S.design?solidBoxes[lv]:[]).filter(s=>S.chem||!S.design||s[4]!=='chem');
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
// quality steps; Auto starts at 0 and moves down when frames take too long (reflections first, then contact shading, then resolution)
const QL=[{refl:true,ao:true,dpr:2,prog:'refl'},{ao:true,dpr:2,prog:'high'},{ao:false,dpr:2,prog:'high'},{ao:false,dpr:1,prog:'light'}];
let autoQ=0;
function qLevel(){ return S.quality==='high'?0:S.quality==='light'?QL.length-1:autoQ; }
function resize(){ dpr=Math.min(window.devicePixelRatio||1,QL[qLevel()].dpr); W=cv.clientWidth; H=cv.clientHeight; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
window.addEventListener('resize',resize); resize();
let VP=null, VPF=null, VP_F=2, eyeP=[0,0,0]; // VP_F = 1/tan(fov/2)
function camera(){
  const asp=W/H;
  if(S.mode==='orbit'){
    const o=S.orbit; const e=[o.tx+o.dist*Math.cos(o.pitch)*Math.sin(o.yaw), o.ty+o.dist*Math.sin(o.pitch), o.tz+o.dist*Math.cos(o.pitch)*Math.cos(o.yaw)];
    if(SUR){ const g=landH(e[0],e[2])+1.5; if(e[1]<g) e[1]=g; } // stay above the real slope
    eyeP=e; VP_F=1/Math.tan(0.45); VP=mul(persp(0.9,asp,0.2,600),lookAt(e,[o.tx,o.ty,o.tz],[0,1,0])); VPF=mul(persp(0.9,asp,150,90000),lookAt(e,[o.tx,o.ty,o.tz],[0,1,0]));
  } else {
    const w=S.walk; const e=[w.x,w.feet+1.62,w.z];
    const f=[-Math.sin(w.yaw)*Math.cos(w.pitch),Math.sin(w.pitch),-Math.cos(w.yaw)*Math.cos(w.pitch)];
    eyeP=e; VP_F=1/Math.tan((asp<1?1.25:1.05)/2); VP=mul(persp(asp<1?1.25:1.05,asp,0.05,400),lookAt(e,[e[0]+f[0],e[1]+f[1],e[2]+f[2]],[0,1,0])); VPF=mul(persp(asp<1?1.25:1.05,asp,150,90000),lookAt(e,[e[0]+f[0],e[1]+f[1],e[2]+f[2]],[0,1,0]));
  }
}
const t0=performance.now();
// ---------- sun ----------
// Orientation from the north arrows on the site plan and the OG plan: plan +x points to bearing 148.2°, the valley façade (+z) to 238.2°.
const SITE={lat:46.77,lon:9.44,bx:148.2,year:2027}, RAD=Math.PI/180;
const lastSun=m=>{ const d=new Date(Date.UTC(SITE.year,m+1,0)); return Date.UTC(SITE.year,m,d.getUTCDate()-d.getUTCDay(),1); };
function sunAt(day,time){ // day of year + local clock time (CET/CEST) -> altitude/azimuth in degrees (NOAA short formula)
  let ut=Date.UTC(SITE.year,0,day)+(time-1)*3600e3; const dst=ut>=lastSun(2)&&ut<lastSun(9); if(dst) ut-=3600e3;
  const g=2*Math.PI/365*(day-1+(time-12)/24);
  const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const de=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  const ha=(((time-(dst?2:1))*60+eq+4*SITE.lon)/4-180)*RAD, la=SITE.lat*RAD;
  const sa=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(ha), alt=Math.asin(sa);
  const az=Math.atan2(-Math.cos(de)*Math.sin(ha),Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(ha));
  return {alt:alt/RAD,az:(az/RAD+360)%360};
}
function sunDirOf(p){ const c=Math.cos(p.alt*RAD); return [c*Math.cos((p.az-SITE.bx)*RAD),Math.sin(p.alt*RAD),c*Math.cos((p.az-SITE.bx-90)*RAD)]; }
function sunInfo(){ if(S.evening) return {alt:-6,az:290,evening:true}; const p=sunAt(S.day,S.time); if(SUR){ p.sky=skyAt(sunDirOf(p)); p.hidden=p.alt>0&&p.alt<p.sky; } return p; }
function sunWindow(day){ if(!SUR) return null; let a=null,b=null; for(let t=3;t<=22;t+=1/12){ const p=sunAt(day,t), v=p.alt>skyAt(sunDirOf(p)); if(v&&a===null) a=t; if(v) b=t; } return {from:a,to:b}; } // direct sun on the site, behind the mountains
const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function lightState(){
  const p=sunInfo(), day=ss(-7,9,p.alt), low=1-ss(2,24,p.alt), up=ss(-0.5,4,p.alt)*(p.sky===undefined?1:ss(-0.4,0.4,p.alt-p.sky)); // mountains block the direct sun
  const sunC=mix3([3.5,3.25,2.85],[2.6,1.45,0.65],low).map(v=>v*up);
  return {p,dir:sunDirOf(p),up,day,eve:1-ss(-4,5,p.alt),sunC,
    zen:mix3([0.012,0.022,0.065],[0.34,0.62,1.25],day), hor:mix3(mix3([0.03,0.045,0.10],[0.95,0.55,0.32],ss(-4,2,p.alt)),[1.25,1.45,1.65],ss(-1,14,p.alt)),
    sky:mix3([0.022,0.034,0.080],[0.74,0.82,0.96],day), gnd:mix3([0.008,0.010,0.016],[0.36,0.36,0.30],day).map((v,i)=>v+sunC[i]*0.05*Math.max(0,Math.sin(p.alt*RAD))),
    room:mix3([0.010,0.013,0.024],[0.62,0.61,0.59],day)};
}
// ---------- depth maps ----------
function target(w,h,lin){ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  const f0=lin?gl.LINEAR:gl.NEAREST; texPar(f0);
  const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  const r=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,r); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_STENCIL,w,h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,r); /* 24 bit: 16 gives stripes in mirrors */
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER,null); return {t,f,r,w,h,ok}; }
function texPar(f){ gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); }
function freeT(x){ gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); gl.deleteRenderbuffer(x.r); }
// orthographic matrix looking along -dir, fitted to box B [x0,y0,z0,x1,y1,z1]; casters up to 25 m towards the light are kept
function dirMatrix(dir,B){
  const c=[(B[0]+B[3])/2,(B[1]+B[4])/2,(B[2]+B[5])/2], V=lookAt([c[0]+dir[0],c[1]+dir[1],c[2]+dir[2]],c,Math.abs(dir[1])>0.99?[0,0,1]:[0,1,0]);
  const mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9];
  for(let i=0;i<8;i++){ const p=[B[i&1?3:0],B[i&2?4:1],B[i&4?5:2]]; for(let k=0;k<3;k++){ const q=V[k]*p[0]+V[4+k]*p[1]+V[8+k]*p[2]+V[12+k]; mn[k]=Math.min(mn[k],q); mx[k]=Math.max(mx[k],q); } }
  mx[2]+=25; const w=mx[0]-mn[0], h=mx[1]-mn[1], d=mx[2]-mn[2];
  return {m:mul([2/w,0,0,0,0,2/h,0,0,0,0,-2/d,0,-(mx[0]+mn[0])/w,-(mx[1]+mn[1])/h,(mx[2]+mn[2])/d,1],V),w,h,d};
}
function depthPass(T,M,list){ gl.bindFramebuffer(gl.FRAMEBUFFER,T.f); gl.viewport(0,0,T.w,T.h); gl.clearColor(1,1,1,1); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.useProgram(PSH.p); gl.uniformMatrix4fv(PSH.u.uVP,false,M);
  for(const Ly of list){ bindLayer(Ly); gl.drawArrays(gl.TRIANGLES,0,Ly.count); } gl.bindFramebuffer(gl.FRAMEBUFFER,null); }
const casters=f=>Object.keys(layers).map(k=>layers[k]).filter(Ly=>Ly.count&&!isGlass(Ly)&&Ly.cat!=='land'&&f(Ly));

// ---------- light volume (sky visibility, bounce, lamps on a 0.4 m grid) ----------
const VG={s:0.4,o:[-2.2,-6.9,-2.2],n:[49,46,61],cols:7,ok:false,ms:0}; VG.rows=Math.ceil(VG.n[1]/VG.cols);
function collectLamps(){ // emissive surfaces (downlights, pendants, LED strips, fires) grouped in 0.5 m cells
  const out={}; for(const k in layers){ const Ly=layers[k]; if(isGlass(Ly)) continue; const a=Ly.mb.a;
    for(let i=0;i<a.length;i+=30){ const m=a[i+9]; if(m!==MAT.EMIS&&m!==MAT.FIRE) continue;
      const ux=a[i+10]-a[i],uy=a[i+11]-a[i+1],uz=a[i+12]-a[i+2],vx=a[i+20]-a[i],vy=a[i+21]-a[i+1],vz=a[i+22]-a[i+2];
      const ar=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2, n=Math.max(1,Math.ceil(Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz))/0.5));
      for(let q=0;q<n;q++){ const t=(q+0.5)/n, x=a[i]+(ux+vx)*t*0.66, y=a[i+1]+(uy+vy)*t*0.66, z=a[i+2]+(uz+vz)*t*0.66;
        const id=Ly.lv+Ly.cat+Math.floor(x*2)+','+Math.floor(y*2)+','+Math.floor(z*2), L=out[id]||(out[id]={lv:Ly.lv,chem:Ly.cat==='chem',x:0,y:0,z:0,w:0}); const w=ar/n+1e-6; L.x+=x*w; L.y+=y*w; L.z+=z*w; L.w+=w; } } }
  return Object.values(out).map(l=>({lv:l.lv,chem:l.chem,x:l.x/l.w,y:l.y/l.w,z:l.z/l.w,p:l.w<0.03?1:0.45})); }
function bakeLight(){
  const t1=performance.now(), [nx,ny,nz]=VG.n, N=nx*ny*nz, s=VG.s, o=VG.o, id=(i,j,k)=>(j*nz+k)*nx+i;
  // walls per level on a 0.1 m raster (line of sight for lamps, invalid grid points)
  const R=0.1, rw=Math.ceil(nx*s/R), rh=Math.ceil(nz*s/R), occ={};
  for(const lv of ORDER){ const g=occ[lv]=new Uint8Array(rw*rh); for(const w of M.walls[lv]){ const P=w.pts; let a=1e9,b=1e9,c=-1e9,d=-1e9; P.forEach(p=>{a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1]);});
    for(let r=Math.max(0,Math.floor((b-o[2])/R));r<=Math.min(rh-1,Math.ceil((d-o[2])/R));r++) for(let q=Math.max(0,Math.floor((a-o[0])/R));q<=Math.min(rw-1,Math.ceil((c-o[0])/R));q++) if(inPoly([o[0]+q*R,o[2]+r*R],P)) g[r*rw+q]=1; } }
  const wall=(lv,x,z)=>{ const q=Math.round((x-o[0])/R), r=Math.round((z-o[2])/R); return q>=0&&r>=0&&q<rw&&r<rh&&occ[lv][r*rw+q]===1; };
  const lvOf=y=>{ let b='UG'; for(const lv of ORDER) if(y>=LV[lv].ffl-0.3) b=lv; return b; };
  const ok=new Uint8Array(N);
  for(let k=0;k<nz;k++) for(let i=0;i<nx;i++){ const x=o[0]+i*s, z=o[2]+k*s, th=terrainH(x,z);
    for(let j=0;j<ny;j++){ const y=o[1]+j*s, lv=lvOf(y); let v=1;
      if(th!==null&&y<th+0.02) v=0;
      else if((lv==='DT'?y<dtWallTop(x,z):true)&&wall(lv,x,z)) v=0;
      else if(x>RF.x0&&x<RF.x1&&z>RF.z0&&z<RF.z1&&!inCut(x,z)&&y>roofTop(x,z)-RF.th&&y<roofTop(x,z)) v=0;
      else for(let L=1;v&&L<ORDER.length;L++){ const f=LV[ORDER[L]].ffl, b=TOP[ORDER[L-1]]; if(y>b&&y<f) for(const r of M.slabs[ORDER[L]]) if(x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]){ v=0; break; } }
      ok[id(i,j,k)]=v; } }
  // sky visibility: 64 directions, one small depth map each
  const ND=64, SZ=512, T=target(SZ,SZ), buf=new Uint8Array(SZ*SZ*4); if(!T.ok) throw new Error('no render target');
  const B=[-3,-8,-3,18.5,12,23], list=casters(Ly=>Ly.cat!=='design'&&Ly.cat!=='doors'&&Ly.cat!=='chem'&&treeOn(Ly));
  const v0=new Float32Array(N), vx=new Float32Array(N), vy=new Float32Array(N), vz=new Float32Array(N);
  for(let q=0;q<ND;q++){ const dy=(q+0.5)/ND, rr=Math.sqrt(1-dy*dy), ph=q*2.399963, d=[rr*Math.cos(ph),dy,rr*Math.sin(ph)], D=dirMatrix(d,B), m=D.m, bias=0.10/D.d;
    depthPass(T,m,list); gl.bindFramebuffer(gl.FRAMEBUFFER,T.f); gl.readPixels(0,0,SZ,SZ,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    for(let j=0;j<ny;j++) for(let k=0;k<nz;k++) for(let i=0;i<nx;i++){ const c=id(i,j,k); if(!ok[c]) continue; const x=o[0]+i*s,y=o[1]+j*s,z=o[2]+k*s;
      const a=((m[0]*x+m[4]*y+m[8]*z+m[12])*0.5+0.5)*SZ|0, b=((m[1]*x+m[5]*y+m[9]*z+m[13])*0.5+0.5)*SZ|0, e=(m[2]*x+m[6]*y+m[10]*z+m[14])*0.5+0.5;
      if(a>=0&&b>=0&&a<SZ&&b<SZ){ const t=(b*SZ+a)*4; if(e-bias>buf[t]/255+buf[t+1]/65025+buf[t+2]/16581375) continue; }
      v0[c]+=1/ND; vx[c]+=d[0]/ND; vy[c]+=d[1]/ND; vz[c]+=d[2]/ND; } }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null); freeT(T);
  // lamps: inverse square with line of sight in plan, per storey
  const lamp=new Float32Array(N);
  for(const l of lampSrc){ if(!LV[l.lv]||(l.chem&&!S.chem)) continue; const ya=LV[l.lv].ffl-0.1, yb=TOP[l.lv]??9.5, rad=5;
    for(let j=Math.max(0,Math.ceil((ya-o[1])/s));j<ny&&o[1]+j*s<yb+0.05;j++) for(let k=Math.max(0,Math.ceil((l.z-rad-o[2])/s));k<nz&&o[2]+k*s<l.z+rad;k++) for(let i=Math.max(0,Math.ceil((l.x-rad-o[0])/s));i<nx&&o[0]+i*s<l.x+rad;i++){
      const c=id(i,j,k); if(!ok[c]) continue; const dx=o[0]+i*s-l.x, dy=o[1]+j*s-l.y, dz=o[2]+k*s-l.z, h=Math.hypot(dx,dz); if(h>rad) continue;
      let hit=false; for(let t=0.2;t<h&&!hit;t+=0.1) hit=wall(l.lv,l.x+dx*t/h,l.z+dz*t/h); if(hit) continue;
      const w=1-h/rad; lamp[c]+=l.p*w/(dx*dx+dy*dy+dz*dz+0.8); } }
  // 64 directions are few for dim corners: even out the steps between neighbouring open grid points
  const soft=f=>{ const g=spread(f,0.75,4); f.set(g); };
  // bounce: spread through the open air of the rooms; grid points inside walls/slabs reflect
  const off=[1,-1,nx,-nx,nx*nz,-nx*nz];
  const spread=(src,keep,it)=>{ let a=src.slice(), b=new Float32Array(N);
    for(let n=0;n<it;n++){ for(let j=1;j<ny-1;j++) for(let k=1;k<nz-1;k++) for(let i=1;i<nx-1;i++){ const c=id(i,j,k); if(!ok[c]) continue; let t=0; for(let q=0;q<6;q++){ const e=c+off[q]; t+=ok[e]?a[e]:a[c]; } b[c]=src[c]*(1-keep)+keep*t/6; }
      for(let j=0;j<ny;j++) for(let k=0;k<nz;k++) for(let i=0;i<nx;i++) if(!i||!j||!k||i===nx-1||j===ny-1||k===nz-1){ const c=id(i,j,k); b[c]=src[c]; }
      const t=a; a=b; b=t; } return a; };
  [v0,vx,vy,vz].forEach(soft);
  const bounce=spread(v0,0.96,36), lb=spread(lamp,0.9,14); for(let c=0;c<N;c++) lamp[c]=lamp[c]*0.6+lb[c]*0.7;
  // grid points inside solids take the value of their nearest open neighbours
  const F=[v0,vx,vy,vz,bounce,lamp];
  for(let pass=0;pass<3;pass++){ const add=[]; for(let j=0;j<ny;j++) for(let k=0;k<nz;k++) for(let i=0;i<nx;i++){ const c=id(i,j,k); if(ok[c]) continue; let w=0; const acc=[0,0,0,0,0,0];
      for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let d=-1;d<2;d++){ const I=i+a,J=j+b,K=k+d; if(I<0||J<0||K<0||I>=nx||J>=ny||K>=nz) continue; const e=id(I,J,K); if(!ok[e]) continue; const g=1/Math.pow(a*a+b*b+d*d,2); w+=g; for(let q=0;q<6;q++) acc[q]+=F[q][e]*g; }
      if(w) add.push(c,...acc.map(v=>v/w)); }
    for(let q=0;q<add.length;q+=7){ const c=add[q]; ok[c]=1; for(let f=0;f<6;f++) F[f][c]=add[q+1+f]; } }
  const tw=nx*VG.cols, thh=nz*VG.rows, a=new Uint8Array(tw*thh*4), b=new Uint8Array(tw*thh*4), q8=v=>Math.max(0,Math.min(255,Math.round(v*255)));
  for(let j=0;j<ny;j++) for(let k=0;k<nz;k++) for(let i=0;i<nx;i++){ const c=id(i,j,k), t=((Math.floor(j/VG.cols)*nz+k)*tw+(j%VG.cols)*nx+i)*4;
    a[t]=q8(vx[c]+0.5); a[t+1]=q8(vy[c]+0.5); a[t+2]=q8(vz[c]+0.5); a[t+3]=q8(Math.sqrt(v0[c])); b[t]=q8(Math.sqrt(bounce[c])); b[t+1]=q8(Math.sqrt(lamp[c]/4)); b[t+3]=255; }
  const up=(u,d)=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+u); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tw,thh,0,gl.RGBA,gl.UNSIGNED_BYTE,d); texPar(gl.LINEAR); return t; };
  [VG.ta,VG.tb].forEach(t=>t&&gl.deleteTexture(t)); VG.ta=up(1,a); VG.tb=up(2,b); VG.v0=v0; VG.bounce=bounce; VG.lamp=lamp; VG.ok=true; VG.ms=performance.now()-t1;
}
function volAt(f,p){ const n=VG.n, g=p.map((v,i)=>Math.round((v-VG.o[i])/VG.s)); if(g.some((v,i)=>v<0||v>=n[i])) return f===VG.lamp?0:1; return f[(g[1]*n[2]+g[2])*n[0]+g[0]]; }

// ---------- frame ----------
let SUN=null, sunKey='', AOT=null, baked=false, expo=null, lastDraw=0;
const SBOX=[-4,-8,-4,21,11.5,23];
function sunMap(L){
  const walk=S.mode==='walk', vis=Ly=>walk?(Ly.lv==='site'?treeOn(Ly):Ly.cat==='chem'?S.design&&S.chem:Ly.cat==='flue'||Ly.cat==='fluecap'?S.chem||!S.design:Ly.cat==='design'||Ly.cat==='floorD'?S.design:Ly.cat!=='floorA'):layerVisible(Ly);
  const key=[L.dir.map(v=>v.toFixed(4)),walk?'w':S.level,S.design,S.chem,S.treeP,S.treeW,S.roof,qLevel()===QL.length-1].join(); if(key===sunKey) return; sunKey=key;
  const n=Math.min(qLevel()===QL.length-1?2048:4096,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  if(!SUN||SUN.w!==n){ if(SUN) freeT(SUN); SUN=target(n,n); }
  if(!SUN.ok) return; const D=dirMatrix(L.dir,SBOX); SUN.m=D.m; SUN.texel=Math.max(D.w,D.h)/n; depthPass(SUN,D.m,casters(vis));
}
function aoPass(vis,iv,focal){
  const sc=dpr>1.4?2:1, w=Math.max(1,Math.floor(cv.width/sc)), h=Math.max(1,Math.floor(cv.height/sc));
  if(!AOT||AOT[0].w!==w||AOT[0].h!==h){ if(AOT) AOT.forEach(freeT); AOT=[target(w,h),target(w,h),target(w,h,true)]; }
  if(!AOT.every(t=>t.ok)) return false;
  gl.viewport(0,0,w,h); gl.bindFramebuffer(gl.FRAMEBUFFER,AOT[0].f); gl.clearColor(0.5,0.5,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(PN.p); gl.uniformMatrix4fv(PN.u.uVP,false,VP); gl.uniform3fv(PN.u.uEye,eyeP);
  for(const Ly of vis) if(!isGlass(Ly)&&!/^tree/.test(Ly.cat)){ bindLayer(Ly); gl.drawArrays(gl.TRIANGLES,0,Ly.count); } // tree blossom cards are cut out in the main shader only
  gl.disable(gl.DEPTH_TEST);
  const pass=(P,t,f)=>{ gl.bindFramebuffer(gl.FRAMEBUFFER,t.f); gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D,AOT[0].t); gl.uniform1i(P.u.uN,4); gl.uniform2f(P.u.uRes,w,h); gl.uniformMatrix4fv(P.u.uIVP,false,iv); gl.uniform3fv(P.u.uEye,eyeP); f(P.u); quad(); };
  pass(PAO,AOT[1],u=>{ gl.uniform1f(u.uR,S.mode==='walk'?0.45:0.9); gl.uniform1f(u.uFocal,focal/sc); });
  pass(PBL,AOT[2],u=>{ gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,AOT[1].t); gl.uniform1i(u.uA,5); });
  gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER,null); return true;
}
function exposure(L){ // the eye adapts: rooms are exposed for the room, the garden for the garden
  const now=performance.now(); let e; const eo=0.36+1.5*L.eve;
  const lum=c=>0.3*c[0]+0.6*c[1]+0.1*c[2];
  if(S.mode!=='walk') e=eo;
  else { const v=VG.ok?volAt(VG.v0,eyeP):0.5, b=VG.ok?volAt(VG.bounce,eyeP):0.5, l=VG.ok?volAt(VG.lamp,eyeP):0.5;
    const lx=lum(L.sky)*v*0.5+lum(L.room)*b+lum(L.sunC)*0.45*v*v+0.75*L.lampK*l+0.02; e=Math.max(0.36,Math.min(6,1.05/Math.pow(lx,0.78)))*(1-0.08*Math.min(1,L.lampK*l/Math.max(lx,0.05))); } // lamp-lit rooms are kept a little darker, so the lamps themselves read as bright
  const k=window.__paused||expo===null?1:1-Math.exp(-(now-lastDraw)/350); expo=expo===null?e:expo+(e-expo)*k; lastDraw=now; return [expo,eo]; }
// ---------- reflections ----------
function collectMirrors(){ // flat mirror faces, grouped per wall plane
  const out=[]; for(const k in layers){ const Ly=layers[k], a=Ly.mb.a; for(let i=0;i<a.length;i+=30){ if(a[i+9]!==MAT.MIRROR) continue; const ax=[0,1,2].find(q=>Math.abs(a[i+3+q])>0.9);
      const lo=[0,1,2].map(q=>Math.min(a[i+q],a[i+10+q],a[i+20+q])), hi=[0,1,2].map(q=>Math.max(a[i+q],a[i+10+q],a[i+20+q])); const sz=hi.map((v,q)=>v-lo[q]); if(sz.filter(v=>v>0.015).length<2) continue;
      let m=out.find(m=>m.ax===ax&&m.lv===Ly.lv&&Math.abs((m.lo[ax]+m.hi[ax])/2-lo[ax])<0.03&&[0,1,2].every(q=>q===ax||(lo[q]<m.hi[q]+0.1&&hi[q]>m.lo[q]-0.1))); if(!m) out.push(m={ax,lv:Ly.lv,lo:lo.slice(),hi:hi.slice()});
      for(let q=0;q<3;q++){ m.lo[q]=Math.min(m.lo[q],lo[q]); m.hi[q]=Math.max(m.hi[q],hi[q]); } } }
  return out; }
const ENV={key:'',on:0,k:1,p:[0,0,0],b0:[0,0,0],b1:[0,0,0],size:256};
function envInit(){ ENV.t=gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_CUBE_MAP,ENV.t);
  for(let i=0;i<6;i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.RGBA,ENV.size,ENV.size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  ENV.r=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,ENV.r); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,ENV.size,ENV.size);
  ENV.f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,ENV.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,ENV.r); gl.bindFramebuffer(gl.FRAMEBUFFER,null); }
const NOCLIP=[0,0,0,-1];
// one reflection image per room, taken at its centre and projected onto the room box; outdoors it follows the viewer in 2 m steps
function envUpdate(L,vis,ex){
  if(S.mode!=='walk'){ ENV.on=0; return; }
  const w=S.walk, rm=roomAt(w.x,w.z,w.feet), inside=rm&&!EXTROOM.test(rm.name); let p;
  if(inside){ const R=rm.rects, b=[Math.min(...R.map(q=>q[0])),Math.min(...R.map(q=>q[1])),Math.max(...R.map(q=>q[2])),Math.max(...R.map(q=>q[3]))], top=TOP[rm.level]??rm.ffl+3.6;
    p=[(b[0]+b[2])/2,rm.ffl+1.45,(b[1]+b[3])/2]; if(!R.some(q=>p[0]>q[0]+0.2&&p[0]<q[2]-0.2&&p[2]>q[1]+0.2&&p[2]<q[3]-0.2)){ const q=R.slice().sort((a,b)=>(b[2]-b[0])*(b[3]-b[1])-(a[2]-a[0])*(a[3]-a[1]))[0]; p[0]=(q[0]+q[2])/2; p[2]=(q[1]+q[3])/2; }
    ENV.b0=[b[0],rm.ffl,b[1]]; ENV.b1=[b[2],top,b[3]]; } else p=[Math.round(w.x/2)*2,Math.round(w.feet)+1.6,Math.round(w.z/2)*2];
  const key=[p.map(v=>v.toFixed(2)),L.dir.map(v=>v.toFixed(3)),S.evening,S.lamps,S.chem,S.treeP,S.treeW,S.doors,S.design,S.oak,S.fronts,S.facade,S.ceilings,S.roof].join(); ENV.on=inside?2:1; if(key===ENV.key) return; ENV.key=key;
  if(!ENV.t) envInit(); const e=ex[0], F=[[1,0,0,0,-1,0],[-1,0,0,0,-1,0],[0,1,0,0,0,1],[0,-1,0,0,0,-1],[0,0,1,0,-1,0],[0,0,-1,0,-1,0]], pj=persp(Math.PI/2,1,0.05,400);
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_CUBE_MAP,null);
  for(let i=0;i<6;i++){ const f=F[i]; gl.bindFramebuffer(gl.FRAMEBUFFER,ENV.f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,ENV.t,0);
    scene(L,vis,{prog:'cap',vp:mul(pj,lookAt(p,[p[0]+f[0],p[1]+f[1],p[2]+f[2]],[f[3],f[4],f[5]])),eye:p,w:ENV.size,h:ENV.size,fbo:ENV.f,ex,enc:1,clip:NOCLIP}); }
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_CUBE_MAP,ENV.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); ENV.p=p; ENV.k=4/e; }
const MIR={on:false,pl:[0,0,0,-1e6],k:1};
function mirrorUpdate(L,vis,ex){ // planar image for the nearest mirror in view
  MIR.on=false; MIR.pl=[0,0,0,-1e6]; if(S.mode!=='walk'||!S.design) return; const w=S.walk, f=[-Math.sin(w.yaw),-Math.cos(w.yaw)], lv=levelOfFeet(w.feet+0.05); let best=null,bd=6;
  for(const m of mirrors){ if(m.lv!==lv) continue; const c=m.lo.map((v,i)=>(v+m.hi[i])/2), dx=c[0]-eyeP[0], dz=c[2]-eyeP[2], d=Math.hypot(dx,dz); if(d<bd&&(dx*f[0]+dz*f[1]>-0.2||d<0.6)){ bd=d; best=m; } }
  if(!best) return; const a=best.ax, side=eyeP[a]>(best.lo[a]+best.hi[a])/2?1:-1, pos=side>0?best.hi[a]:best.lo[a];
  const n=[0,0,0]; n[a]=side; const R=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]; R[a*5]=-1; R[12+a]=2*pos; const e=eyeP.slice(); e[a]=2*pos-e[a];
  const W2=cv.width, H2=cv.height; if(!MIR.T||MIR.T.w!==W2||MIR.T.h!==H2){ if(MIR.T) freeT(MIR.T); MIR.T=target(W2,H2,true); } if(!MIR.T.ok) return;
  scene(L,vis,{prog:'cap',vp:mul(VP,R),eye:e,w:W2,h:H2,fbo:MIR.T.f,ex,enc:1,clip:[...n,side*pos+0.004]}); MIR.on=true; MIR.pl=[...n,side*pos]; MIR.k=4/ex[0]; }

// draws sky + all visible layers. o: {prog,vp,eye,w,h,fbo,ex,enc,ao,clip}
function scene(L,vis,o){
  const iv=inv(o.vp), cut=S.mode==='orbit'&&(S.level!=='all'||!S.roof)?0.5:(S.mode==='walk'&&!S.ceilings?0.5:0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,o.fbo||null); gl.viewport(0,0,o.w,o.h); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const common=u=>{ gl.uniform3fv(u.uZen,L.zen); gl.uniform3fv(u.uHor,L.hor); gl.uniform3fv(u.uSun,L.dir); gl.uniform3fv(u.uSunC,L.sunC); gl.uniform1f(u.uExp,o.ex[0]); gl.uniform1f(u.uExpO,o.ex[1]); gl.uniform1f(u.uEnc,o.enc||0); gl.uniform3fv(u.uEye,o.eye); };
  gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.useProgram(PSKY.p); common(PSKY.u); gl.uniformMatrix4fv(PSKY.u.uIVP,false,iv); quad(); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  const P=PMAIN[o.prog], U=P.u; gl.useProgram(P.p); common(U);
  gl.uniformMatrix4fv(U.uVP,false,o.vp); gl.uniform3fv(U.uSky,L.sky); gl.uniform3fv(U.uGnd,L.gnd); gl.uniform3fv(U.uRoom,L.room);
  gl.uniform3fv(U.uLamp,[0.49+0.02*L.eve,0.385-0.025*L.eve,0.285-0.065*L.eve].map(v=>v*L.lampK)); gl.uniform1f(U.uFogD,SUR?0.00005:(S.mode==='walk'?0.004:0.0022)); gl.uniform1f(U.uSnow,1.95-1.0*Math.cos(2*Math.PI*(S.day-20)/365)); gl.uniform1f(U.uCut,cut);
  gl.uniform3fv(U.uOak,OAK[S.oak]); gl.uniform3fv(U.uFront,FRONTS[S.fronts]); gl.uniform3fv(U.uFacade,FACADE[S.facade]);
  gl.uniform3fv(U.uPlas,S.design?[0.90,0.87,0.83]:[0.94,0.94,0.93]); gl.uniform1f(U.uEve,L.eve); gl.uniform1f(U.uLit,L.lampK); gl.uniform1f(U.uTime,(performance.now()-t0)/1000); if(U.uPx) gl.uniform1f(U.uPx,2/(VP_F*o.h));
  const tex=(u,i,t)=>{ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t||null); gl.uniform1i(u,i); };
  const shOn=L.up>0&&SUN&&SUN.ok; tex(U.uSh,0,shOn?SUN.t:null); gl.uniform1f(U.uShOn,shOn?1:0); if(shOn){ gl.uniformMatrix4fv(U.uShM,false,SUN.m); gl.uniform1f(U.uShN,SUN.w); gl.uniform1f(U.uShT,SUN.texel); }
  tex(U.uVa,1,VG.ta); tex(U.uVb,2,VG.tb); gl.uniform3fv(U.uV0,VG.o); gl.uniform3fv(U.uVN,VG.n); gl.uniform1f(U.uVCols,VG.cols); gl.uniform1f(U.uVRows,VG.rows); gl.uniform1f(U.uVs,VG.s); gl.uniform1f(U.uVOn,VG.ok?1:0);
  tex(U.uAO,3,o.ao?AOT[2].t:null); gl.uniform1f(U.uAOn,o.ao?1:0); gl.uniform2f(U.uRes,o.w,o.h);
  if(U.uClip) gl.uniform4fv(U.uClip,o.clip||NOCLIP);
  if(U.uEnv){ gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_CUBE_MAP,ENV.t||null); gl.uniform1i(U.uEnv,6); gl.uniform1f(U.uEnvOn,ENV.t?ENV.on:0); gl.uniform1f(U.uEnvK,ENV.k); gl.uniform3fv(U.uEnvP,ENV.p); gl.uniform3fv(U.uBx0,ENV.b0); gl.uniform3fv(U.uBx1,ENV.b1);
    tex(U.uMirT,5,MIR.on?MIR.T.t:null); gl.uniform4fv(U.uMir,MIR.pl); gl.uniform1f(U.uEnvM,MIR.k); }
  if(o.vpFar&&FAR&&FAR.vbo){ gl.uniformMatrix4fv(U.uVP,false,o.vpFar); bindLayer(FAR); gl.drawArrays(gl.TRIANGLES,0,FAR.count); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U.uVP,false,o.vp); } // valley + mountains: own depth range
  for(const Ly of vis){ if(isGlass(Ly)) continue; bindLayer(Ly); gl.drawArrays(gl.TRIANGLES,0,Ly.count); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  for(const Ly of vis){ if(!isGlass(Ly)) continue; bindLayer(Ly); gl.drawArrays(gl.TRIANGLES,0,Ly.count); }
  gl.depthMask(true); gl.disable(gl.BLEND);
}
function draw(){
  camera();
  if(!baked){ baked=true; try{ bakeLight(); }catch(e){ console.warn('light volume off:',e.message); gl.bindFramebuffer(gl.FRAMEBUFFER,null); } }
  const L=lightState(), q=QL[qLevel()]; L.lampK=Math.max(S.lamps&&S.design?0.5:0.02,0.02+0.98*L.eve); const ex=exposure(L);
  if(L.up>0) sunMap(L);
  const vis=[]; for(const k in layers){ const Ly=layers[k]; if(Ly.count && layerVisible(Ly)) vis.push(Ly); }
  if(q.refl){ envUpdate(L,vis,ex); mirrorUpdate(L,vis,ex); }
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
  // photo still: once the view rests, jittered frames are added up (smooth edges, soft sun shadow); shown from the 6th frame, stops after 32
  const key=stillKey(), now=performance.now(); if(key!==STILL.key){ STILL.key=key; STILL.t=now; STILL.n=0; }
  if(S.photo&&(STILL.force||now-STILL.t>450)&&STILL.n>=6){ if(STILL.n<STILL.max) stillFrame(L,vis,q,ex); blitStill(); return; }
  const ao=q.ao&&aoPass(vis,inv(VP),VP_F*cv.height/2);
  scene(L,vis,{prog:q.prog,vp:VP,vpFar:VPF,eye:eyeP,w:cv.width,h:cv.height,ex,ao});
  if(S.photo&&(STILL.force||now-STILL.t>450)&&STILL.n<STILL.max) stillFrame(L,vis,q,ex);
}
// ---------- photo still ----------
const PBLIT=program(QVS,`precision mediump float;uniform sampler2D uT;uniform vec2 uRes;void main(){gl_FragColor=texture2D(uT,gl_FragCoord.xy/uRes);}`);
const STILL={key:'',t:0,n:0,max:32,F:null,A:null,force:false};
const halton=(i,b)=>{ let f=1,r=0; while(i>0){ f/=b; r+=f*(i%b); i=Math.floor(i/b); } return r; };
function stillKey(){ return VP.map(v=>v.toFixed(5)).join()+JSON.stringify([S.design,S.level,S.evening,S.day,S.time,S.oak,S.fronts,S.facade,S.lamps,S.chem,S.treeP,S.treeW,S.doors,S.ceilings,S.roof,S.quality,S.photo,cv.width,cv.height]); }
function stillFrame(L,vis,q,ex){ const w=cv.width,h=cv.height;
  if(!STILL.F||STILL.F.w!==w||STILL.F.h!==h){ if(STILL.F){ freeT(STILL.F); freeT(STILL.A); } STILL.F=target(w,h); STILL.A=target(w,h); STILL.n=0; }
  if(!STILL.F.ok||!STILL.A.ok){ S.photo=false; return; }
  const k=STILL.n, J=[1,0,0,0,0,1,0,0,0,0,1,0,(halton(k+1,2)-0.5)*2/w,(halton(k+1,3)-0.5)*2/h,0,1], vp0=VP;
  // soft sun: the direction wanders inside a 0.6 deg disc
  const a=halton(k+1,5)*6.2832, r=Math.sqrt(halton(k+1,7))*0.0105, d=L.dir, u=Math.abs(d[1])<0.9?[0,1,0]:[1,0,0], e1=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]], l1=Math.hypot(...e1), e2=[d[1]*e1[2]-d[2]*e1[1],d[2]*e1[0]-d[0]*e1[2],d[0]*e1[1]-d[1]*e1[0]];
  if(k>0&&L.up>0){ const nd=[0,1,2].map(i=>d[i]+(e1[i]/l1*Math.cos(a)+e2[i]/l1*Math.sin(a))*r), nl=Math.hypot(...nd); L.dir=nd.map(v=>v/nl); sunMap(L); }
  VP=mul(J,vp0); const ao=q.ao&&aoPass(vis,inv(VP),VP_F*h/2);
  scene(L,vis,{prog:q.prog,vp:VP,vpFar:mul(J,VPF),eye:eyeP,w,h,ex,ao,fbo:STILL.F.f}); VP=vp0;
  gl.bindFramebuffer(gl.FRAMEBUFFER,STILL.A.f); gl.viewport(0,0,w,h); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(PBLIT.p);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D,STILL.F.t); gl.uniform1i(PBLIT.u.uT,4); gl.uniform2f(PBLIT.u.uRes,w,h);
  if(k>0){ gl.enable(gl.BLEND); gl.blendColor(0,0,0,1/(k+1)); gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA); } quad(); gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); STILL.n++; }
function blitStill(){ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,cv.width,cv.height); gl.disable(gl.DEPTH_TEST); gl.useProgram(PBLIT.p);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D,STILL.A.t); gl.uniform1i(PBLIT.u.uT,4); gl.uniform2f(PBLIT.u.uRes,cv.width,cv.height); quad(); gl.enable(gl.DEPTH_TEST); }
function saveImage(){ STILL.force=true; for(let i=0;i<40&&STILL.n<STILL.max;i++) draw(); draw(); STILL.force=false;
  const a=document.createElement('a'); a.download='rofna-'+(S.mode==='walk'?levelOfFeet(S.walk.feet):'house')+'.png'; a.href=cv.toDataURL('image/png'); a.click(); }
let slow=0, nFrames=0;
function autoQuality(ms){ // Auto only: after a warm-up, step down when most frames of a 60-frame window miss ~30 fps
  if(window.__paused||S.quality!=='auto'||autoQ>=QL.length-1||document.hidden||ms>400) return;
  if(++nFrames<20) return; if(ms>32) slow++; if(nFrames>=80){ if(slow>36){ autoQ++; resize(); } nFrames=0; slow=0; } }
const lightInfo=()=>({volume:VG.ok,bakeMs:Math.round(VG.ms),lamps:lampSrc.length,sunMap:SUN&&SUN.w,quality:qLevel(),mirrors:mirrors.length,deriv:!!DER,dir:lightState().dir,glError:gl.getError()});
// ---------- update ----------
let lastT=performance.now(), hudRoom=null;
function update(){
  const now=performance.now(), raw=now-lastT, dt=Math.min(0.05,raw/1000); lastT=now; autoQuality(raw);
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
  setLevel(l){ const w=S.walk, atLift=S.mode==='walk'&&w.x>LIFT.x1&&w.x<LIFT.x1+1.3&&w.z>LIFT.z0-0.1&&w.z<LIFT.z1+0.1;
    S.level=l; if(S.mode==='walk' && l!=='all'){ if(atLift){ w.x=LIFT.lobby[0]; w.z=LIFT.lobby[1]; w.feet=LV[l].ffl; w.yaw=-Math.PI/2; w.pitch=-0.05; w.vy=0; } else this.goto(l); } else if(S.mode==='orbit'){ const o=S.orbit; o.ty = l==='all'?-1.0:LV[l].ffl+0.5; if(l!=='all'&&o.pitch<0.6) o.pitch=0.9; } },
  setMode(m){ S.mode=m; if(m==='walk'){ const l=S.level==='all'?'OG':S.level; this.goto(l); } hudRoom=undefined; },
  goto(l){ const s=START[l]; S.walk.x=s[0]; S.walk.z=s[1]; S.walk.feet=s[2]; S.walk.yaw=s[3]; S.walk.pitch=-0.05; S.walk.vy=0; },
  gotoRoom(r){ S.mode='walk'; let best=null,ba=0; for(const q of r.rects){const a=(q[2]-q[0])*(q[3]-q[1]); if(a>ba){ba=a;best=q;}}
    S.walk.x=(best[0]+best[2])/2; S.walk.z=(best[1]+best[3])/2; S.walk.feet=r.ffl; S.walk.vy=0; S.level=r.level; hudRoom=undefined; },
  set(k,v){ S[k]=v; if(k==='quality'){ autoQ=0; resize(); } if(k==='chem'||k==='treeP'||k==='treeW') baked=false; },
  sun:()=>sunInfo(), sunWindow, lightInfo, saveImage, still(n){ STILL.force=true; for(let i=0;i<(n||32)+2;i++) draw(); STILL.force=false; return STILL.n; },
  step(){ lastT=performance.now()-16; update(); }
};
window.__startLoop=()=>{ requestAnimationFrame(update); };
})();

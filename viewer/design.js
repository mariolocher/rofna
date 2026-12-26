'use strict';
window.__buildDesign = function(K){
  const {L,C,MAT,LV,TOP,solidBoxes} = K;
  const EMI=[1.0,0.84,0.60];
  function ctx(lv,ffl,cat,catG){
    const m=L(lv,cat||'design'), g=L(lv,catG||'glassD'); const top=TOP[lv]==null?ffl+3.0:TOP[lv];
    const o={lv,ffl,top,m,g,
      b(x0,z0,x1,z1,y0,y1,col,mat){ m.box(x0,ffl+y0,z0,x1,ffl+y1,z1,col,mat); },
      solid(x0,z0,x1,z1){ const s=solidBoxes[lv]; s.push([x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]); },
      glass(x0,z0,x1,z1,y0,y1){ g.box(x0,ffl+y0,z0,x1,ffl+y1,z1,C.glass,MAT.GLASS); },
      cyl(x,z,r,y0,y1,col,mat,seg){ m.cyl(x,z,r,ffl+y0,ffl+y1,col,mat,seg); }
    };
    return o;
  }
  // ---- generic furniture ----
  function box(c,x0,z0,x1,z1,y0,y1,col,mat,solid){ rbox(c.m,[x0,c.ffl+y0,z0],[x1,c.ffl+y1,z1],0.008,col,mat,{seg:2}); if(solid) c.solid(x0,z0,x1,z1); } // 8 mm rounded edges
  function wardrobe(c,x0,z0,x1,z1,h,face,col){ col=col||C.walnut; c.b(x0,z0,x1,z1,0,h,col,MAT.WAL);
    const along=(face==='e'||face==='w'), L0=along?z0:x0, L1=along?z1:x1, n=Math.max(1,Math.round((L1-L0)/0.6));
    for(let i=1;i<n;i++){ const p=L0+(L1-L0)*i/n; if(along){ const x=face==='e'?x1+0.002:x0-0.002; c.b(x-0.001,p-0.004,x+0.001,p+0.004,0.02,h-0.02,C.black,MAT.BLACK);} else { const z=face==='s'?z1+0.002:z0-0.002; c.b(p-0.004,z-0.001,p+0.004,z+0.001,0.02,h-0.02,C.black,MAT.BLACK);} }
    c.solid(x0,z0,x1,z1); }
  function rug(c,x0,z0,x1,z1,col){ c.b(x0,z0,x1,z1,0.004,0.014,col||[0.66,0.62,0.56],MAT.FABRIC); }
  function pendant(c,x,z,y,col){ c.b(x-0.004,z-0.004,x+0.004,z+0.004,y+0.2,c.top-c.ffl,C.black,MAT.BLACK); c.cyl(x,z,0.16,y,y+0.22,col||C.brass,MAT.BRASS,20); c.cyl(x,z,0.14,y-0.005,y+0.005,EMI,MAT.EMIS,20); }
  // ---- bathroom kit (colours from reference: limewash, travertine ivory, smoked walnut, matt black) ----
  function travWall(c,x0,z0,x1,z1,y1,col){ c.b(x0,z0,x1,z1,0,y1||2.25,col||C.trav,MAT.TRAV); }
  function wc(c,x,z,face,col,mat){ col=col||C.black; mat=mat===undefined?MAT.BLACK:mat; // wall-hung, matt black; face = direction the bowl points
    const d={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}[face]; const cx=x+d[0]*0.28, cz=z+d[1]*0.28;
    c.cyl(cx,cz,0.19,0.28,0.42,col,mat,18);
    const w=0.18; if(d[0]===0) c.b(x-w,z,x+w,z+d[1]*0.22,0.28,0.42,col,mat); else c.b(x,z-w,x+d[0]*0.22,z+w,0.28,0.42,col,mat);
    if(d[0]===0) c.b(x-0.12,z+d[1]*0.005,x+0.12,z+d[1]*0.015,0.95,1.12,col,mat); else c.b(x+d[0]*0.005,z-0.12,x+d[0]*0.015,z+0.12,0.95,1.12,col,mat);
  }
  function vanity(c,x0,z0,x1,z1,wall,basins,noMirror){ // wall: side against wall; noMirror: skip the per-basin round mirror (e.g. when a single big cabinet mirror is added instead)
    basins=basins||1;
    c.b(x0,z0,x1,z1,0.30,0.72,C.walnut,MAT.WALH); c.b(x0-0.01,z0-0.01,x1+0.01,z1+0.01,0.72,0.86,C.trav,MAT.TRAV);
    const along=(wall==='w'||wall==='e'); const L0=along?z0:x0, L1=along?z1:x1;
    for(let i=0;i<basins;i++){ const p=L0+(L1-L0)*(i+0.5)/basins;
      if(along){ const xm=(x0+x1)/2+(wall==='w'?0.05:-0.05); c.b(xm-0.14,p-0.22,xm+0.14,p+0.22,0.861,0.866,[0.62,0.57,0.50],MAT.TRAV);
        const xw=wall==='w'?x0:x1, s=wall==='w'?1:-1;
        c.b(xw,p-0.012,xw+s*0.16,p+0.012,1.02,1.045,C.black,MAT.BLACK); c.cyl(xw+s*0.02,p,0.03,0.99,1.07,C.black,MAT.BLACK,10);
        // round mirror + halo + brass wall lights
      } else { const zm=(z0+z1)/2+(wall==='n'?0.05:-0.05); c.b(p-0.22,zm-0.14,p+0.22,zm+0.14,0.861,0.866,[0.62,0.57,0.50],MAT.TRAV);
        const zw=wall==='n'?z0:z1, s=wall==='n'?1:-1; c.b(p-0.012,zw,p+0.012,zw+s*0.16,1.02,1.045,C.black,MAT.BLACK); }
      if(!noMirror) mirror(c,wall,along?(wall==='w'?x0:x1):p,along?p:(wall==='n'?z0:z1));
    }
    c.solid(x0,z0,x1,z1);
  }
  function bigMirror(c,wall,a0,b0,a1,b1,cy,h){ // backlit rectangular cabinet mirror spanning a0..a1 (or b0..b1), two-door look (ref. spiegel.jpeg)
    cy=cy||1.62; h=h||0.75; const y0=cy-h/2, y1=cy+h/2, s=(wall==='w'||wall==='n')?1:-1;
    if(wall==='w'||wall==='e'){ const x=a0+s*0.02, zm=(b0+b1)/2;
      c.b(x-0.006,b0-0.012,x+0.006,b1+0.012,y0-0.012,y1+0.012,EMI,MAT.EMIS);
      c.b(x+s*0.007-0.004,b0,x+s*0.007+0.004,b1,y0,y1,[0.52,0.55,0.56],MAT.MIRROR);
      c.b(x+s*0.007-0.004,zm-0.004,x+s*0.007+0.004,zm+0.004,y0,y1,[0.08,0.08,0.09],MAT.BLACK); // centre divider (two doors)
    } else { const z=b0+s*0.02, xm=(a0+a1)/2;
      c.b(a0-0.012,z-0.006,a1+0.012,z+0.006,y0-0.012,y1+0.012,EMI,MAT.EMIS);
      c.b(a0,z+s*0.007-0.004,a1,z+s*0.007+0.004,y0,y1,[0.52,0.55,0.56],MAT.MIRROR);
      c.b(xm-0.004,z+s*0.007-0.004,xm+0.004,z+s*0.007+0.004,y0,y1,[0.08,0.08,0.09],MAT.BLACK);
    }
  }
  function mirror(c,wall,a,b,o){ // round backlit mirror: true disc (56 segments), dark rim, LED ring behind, halo on the wall; brass wall lights either side (o: R, cy, noLights)
    o=o||{}; const R=o.R||0.36, cy=c.ffl+(o.cy||1.62), n=56, s=(wall==='w'||wall==='n')?1:-1, ax=(wall==='w'||wall==='e'), wf=a; // wf = wall face coordinate
    const pt=(u,y,o)=>ax?[wf+s*o,y,u]:[u,y,wf+s*o], u0=ax?b:a, ci=(r,o)=>Array.from({length:n},(_,i)=>pt(u0+r*Math.cos(i/n*6.2832),cy+r*Math.sin(i/n*6.2832),o));
    const A=ci(R,0.035), E=ci(R,0.029), H0=ci(R-0.03,0.004), H1=ci(R-0.03,0.029), cA=pt(u0,cy,0.035), cE=pt(u0,cy,0.029), fl=(ax?s<0:s>0); // keep faces towards the room
    for(let i=0;i<n;i++){ const j=(i+1)%n, T=(p,q,r,col,mat)=>fl?c.m.tri(p,q,r,col,mat):c.m.tri(p,r,q,col,mat), Q=(p,q,r,t,col,mat)=>fl?c.m.quad(p,q,r,t,col,mat):c.m.quad(t,r,q,p,col,mat);
      T(cA,A[i],A[j],[0.52,0.55,0.56],MAT.MIRROR); Q(E[i],E[j],A[j],A[i],[0.16,0.14,0.12],MAT.BLACK); T(cE,E[j],E[i],[0.2,0.2,0.2],MAT.BLACK); Q(H0[i],H0[j],H1[j],H1[i],[1.0,0.80,0.54],MAT.EMIS); }
    const k=R/0.36, h=[pt(u0-0.9*k,cy-0.85*k,0.003),pt(u0+0.9*k,cy-0.85*k,0.003),pt(u0+0.9*k,cy+0.75*k,0.003),pt(u0-0.9*k,cy+0.75*k,0.003)]; c.g.quad(h[0],h[1],h[2],h[3],[u0,cy,ax?-R:R],MAT.HALO);
    if(!o.noLights) [-1,1].forEach(k=>{ const p=pt(u0+k*(R+0.16),0,0.06); c.cyl(p[0],p[2],0.035,1.44,1.80,C.brass,MAT.BRASS,12); });
  }
  function shower(c,x0,z0,x1,z1,walls,screen,col){ // walls: list of sides clad in travertine (col overrides the default ivory); screen: [x0,z0,x1,z1]
    const t=0.012;
    walls.forEach(w=>{ if(w==='n') travWall(c,x0,z0,x1,z0+t,null,col); if(w==='s') travWall(c,x0,z1-t,x1,z1,null,col); if(w==='w') travWall(c,x0,z0,x0+t,z1,null,col); if(w==='e') travWall(c,x1-t,z0,x1,z1,null,col); });
    // LED niche on first wall
    const w=walls[0];
    if(w==='n'){ c.b(x0+0.2,z0+t,x1-0.2,z0+t+0.004,1.18,1.20,EMI,MAT.EMIS); c.cyl((x0+x1)/2,z0+0.45,0.14,2.12,2.14,C.black,MAT.BLACK,18); c.b((x0+x1)/2-0.01,z0,(x0+x1)/2+0.01,z0+0.45,2.14,2.16,C.black,MAT.BLACK); }
    if(w==='w'||w==='e'){ const xx=w==='w'?x0+t:x1-t-0.004; c.b(xx,z0+0.2,xx+0.004,z1-0.2,1.18,1.20,EMI,MAT.EMIS); const xs=w==='w'?x0+0.45:x1-0.45; c.cyl(xs,(z0+z1)/2,0.14,2.12,2.14,C.black,MAT.BLACK,18); }
    // linear drain
    if(w==='n') c.b(x0+0.1,z0+0.08,x1-0.1,z0+0.14,0.003,0.006,C.black,MAT.BLACK);
    else c.b(w==='w'?x0+0.08:x1-0.14,z0+0.1,w==='w'?x0+0.14:x1-0.08,z1-0.1,0.003,0.006,C.black,MAT.BLACK);
    if(screen){ const [a,b,cc,d]=screen; c.glass(a,b,cc,d,0.0,2.0); c.b(Math.min(a,cc)-0.008,Math.min(b,d)-0.008,Math.max(a,cc)+0.008,Math.max(b,d)+0.008,1.98,2.01,C.black,MAT.BLACK);
      if(Math.abs(cc-a)>Math.abs(d-b)) c.b(cc-0.02,b-0.008,cc,d+0.008,0,2.0,C.black,MAT.BLACK); else c.b(a-0.008,d-0.02,cc+0.008,d,0,2.0,C.black,MAT.BLACK);
      c.solid(Math.min(a,cc),Math.min(b,d),Math.max(a,cc),Math.max(b,d)); }
  }
  function tub(c,x0,z0,x1,z1){ c.b(x0,z0,x1,z1,0,0.56,[0.95,0.94,0.92],MAT.PLAIN); c.b(x0+0.08,z0+0.08,x1-0.08,z1-0.08,0.561,0.565,[0.80,0.82,0.83],MAT.PLAIN); c.solid(x0,z0,x1,z1); }
  function roundTub(c,x0,z0,x1,z1){ // freestanding oval/stadium tub (rounded ends across the shorter side) — ref. bad_haupt/badewanne.jpeg
    const cap=(xa,za,xb,zb,y0,y1,col)=>{ const w=xb-xa, r=w/2, cx=(xa+xb)/2, zc0=za+r, zc1=zb-r;
      c.cyl(cx,zc0,r,y0,y1,col,MAT.PLAIN,28); c.cyl(cx,zc1,r,y0,y1,col,MAT.PLAIN,28); if(zc1>zc0) c.b(xa,zc0,xb,zc1,y0,y1,col,MAT.PLAIN); };
    cap(x0,z0,x1,z1,0,0.56,[0.95,0.94,0.92]); cap(x0+0.08,z0+0.08,x1-0.08,z1-0.08,0.561,0.565,[0.80,0.82,0.83]);
    c.solid(x0,z0,x1,z1);
  }
  function tv(c,x0,z0,x1,z1,y0,y1){ c.b(x0,z0,x1,z1,y0,y1,[0.05,0.05,0.06],MAT.GLOSS); }

  // ---- soft shapes (smooth normals; footprints stay inside the given sizes) ----
  function surf(m,P,col,mat,closed){ // P[i][j] grid of points; closed = last column joins the first
    const I=P.length,J=P[0].length, at=(i,j)=>P[Math.max(0,Math.min(I-1,i))][closed?(j+J)%J:Math.max(0,Math.min(J-1,j))];
    const N=P.map((row,i)=>row.map((p,j)=>{ const a=at(i+1,j),b=at(i-1,j),c=at(i,j+1),e=at(i,j-1), u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]], v=[c[0]-e[0],c[1]-e[1],c[2]-e[2]];
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], l=Math.hypot(...n); return l<1e-9?[0,1,0]:n.map(q=>q/l); }));
    for(let i=0;i<I-1;i++) for(let j=0;j<(closed?J:J-1);j++){ const k=(j+1)%J; [[i,j],[i+1,j],[i+1,k],[i,j],[i+1,k],[i,k]].forEach(([a,b])=>m.v(P[a][b],N[a][b],col,mat)); } }
  function lathe(m,x,y,z,prof,col,mat,seg){ seg=seg||20; surf(m,prof.map(([r,h])=>Array.from({length:seg},(_,j)=>[x+r*Math.cos(j/seg*6.2832),y+h,z+r*Math.sin(j/seg*6.2832)])),col,mat,true); }
  const ball=(m,x,y,z,r,col,mat)=>lathe(m,x,y,z,[0,1,2,3,4,5].map(i=>[Math.max(1e-4,r*Math.sin(i/5*Math.PI)),-r*Math.cos(i/5*Math.PI)]),col,mat,8);
  function tube(m,p,q,r0,r1,col,mat,seg){ seg=seg||10; const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]], l=Math.hypot(...d), t=d.map(v=>v/l), a=Math.abs(t[1])>0.9?[1,0,0]:[0,1,0];
    let u=[t[1]*a[2]-t[2]*a[1],t[2]*a[0]-t[0]*a[2],t[0]*a[1]-t[1]*a[0]]; const k=Math.hypot(...u); u=u.map(v=>v/k); const w=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]];
    const ring=(o,r)=>Array.from({length:seg},(_,j)=>{ const c=Math.cos(j/seg*6.2832)*r,s=Math.sin(j/seg*6.2832)*r; return [0,1,2].map(i=>o[i]+u[i]*c+w[i]*s); }); surf(m,[ring(p,r0),ring(q,r1)],col,mat,true);
    [[p,r0],[q,r1]].forEach(([o,r])=>{ const R=ring(o,r); for(let j=0;j<seg;j++) m.tri(o,R[j],R[(j+1)%seg],col,mat); }); }
  // rounded box lo..hi, edge radius r. o.ax = axis the cushion bulges along, o.puff = bulge height (inside hi), o.xf(p,isNormal) = transform
  function rbox(m,lo,hi,r,col,mat,o){ o=o||{}; const ax=o.ax===undefined?1:o.ax, A=(ax+1)%3, B=(ax+2)%3, pf=o.puff||0, n=o.seg||4; r=Math.min(r,(hi[A]-lo[A])/2-1e-3,(hi[B]-lo[B])/2-1e-3,(hi[ax]-lo[ax]-pf)/2-1e-3);
    const ring=[]; [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([sa,sb,q])=>{ for(let i=0;i<=n;i++){ const t=(q+i/n)*Math.PI/2; ring.push([sa>0?hi[A]-r:lo[A]+r,sb>0?hi[B]-r:lo[B]+r,Math.cos(t),Math.sin(t)]); } });
    const u0=lo[ax],u1=hi[ax]-pf, pr=[]; for(let i=0;i<=n;i++){ const t=-Math.PI/2+i/n*Math.PI/2; pr.push([Math.cos(t),u0+r+r*Math.sin(t),Math.sin(t)]); } for(let i=0;i<=n;i++){ const t=i/n*Math.PI/2; pr.push([Math.cos(t),u1-r+r*Math.sin(t),Math.sin(t)]); }
    const ca=(lo[A]+hi[A])/2, cb=(lo[B]+hi[B])/2, mk=(a,b,u)=>{ const p=[0,0,0]; p[A]=a; p[B]=b; p[ax]=u; return p; }, put=(p,nn)=>m.v(o.xf?o.xf(p,false):p,o.xf?o.xf(nn,true):nn,col,mat);
    const rows=pr.map(([c,u,s])=>ring.map(q=>[mk(q[0]+q[2]*r*c,q[1]+q[3]*r*c,u),mk(q[2]*c,q[3]*c,s)]));
    const cap=(u,s,bulge)=>{ for(let k=0;k<=(bulge?4:1);k++){ const f=1-k/(bulge?4:1); rows[s>0?'push':'unshift'](ring.map(q=>{ const da=(q[0]-ca)*f, db=(q[1]-cb)*f, h=bulge*(1-f*f); const nn=mk(bulge*2*f*(q[0]-ca)/Math.pow(Math.abs(q[0]-ca)+0.05,2)*0.5,bulge*2*f*(q[1]-cb)/Math.pow(Math.abs(q[1]-cb)+0.05,2)*0.5,s), l=Math.hypot(...nn); return [mk(ca+da,cb+db,u+s*h),nn.map(v=>v/l)]; })); } };
    cap(u1,1,pf); cap(u0,-1,0);
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<ring.length;j++){ const k=(j+1)%ring.length; [[i,j],[i+1,j],[i+1,k],[i,j],[i+1,k],[i,k]].forEach(([a,b])=>put(rows[a][b][0],rows[a][b][1])); } }
  const rnd=s=>{ const v=Math.sin(s*127.1)*43758.5453; return v-Math.floor(v); };
  function sprig(m,x,y,z,h,spread,n,col,leaf,seed){ // branches with small leaves
    for(let i=0;i<n;i++){ const a=i/n*6.283+rnd(seed+i)*0.8, t=spread*(0.35+0.65*rnd(seed+i*3)), q=[x+Math.cos(a)*t,y+h*(0.65+0.35*rnd(seed+i*7)),z+Math.sin(a)*t]; tube(m,[x,y,z],q,0.003,0.0015,[0.25,0.22,0.12],MAT.PLAIN,4);
      for(let k=2;k<9;k++){ const f=k/8, p=[0,1,2].map(c=>[x,y,z][c]+(q[c]-[x,y,z][c])*f), b=a+(k%2?1.3:-1.3)+rnd(seed+i+k)*0.5, e=[p[0]+Math.cos(b)*leaf,p[1]+leaf*0.5,p[2]+Math.sin(b)*leaf], w=[-Math.sin(b)*leaf*0.2,0,Math.cos(b)*leaf*0.2], mid=[0,1,2].map(c=>(p[c]+e[c])/2);
        m.tri(p,mid.map((v,c)=>v+w[c]),e,col,MAT.RUB); m.tri(p,e,mid.map((v,c)=>v-w[c]),col,MAT.RUB); } } }
  function tubChair(c,x,z,ang,col){ // upholstered shell chair on splayed dark legs; ang = direction the sitter looks (0 = +x)
    const ca=Math.cos(ang),sa=Math.sin(ang),y=c.ffl, w=(a,h,b)=>[x+a*ca-b*sa,y+h,z+a*sa+b*ca], xf=(p,n)=>n?[p[0]*ca-p[2]*sa,p[1],p[0]*sa+p[2]*ca]:w(p[0],p[1],p[2]);
    rbox(c.m,[-0.23,0.33,-0.235],[0.25,0.49,0.235],0.07,col,MAT.FABRIC,{puff:0.02,xf});
    const P=[]; for(let i=0;i<=26;i++){ const t=(i/26*2-1), a=Math.PI+t*2.05, k=Math.pow(Math.abs(t),2.2), top=0.83-0.25*k, rr=[]; const R=0.265, th=0.026*(1-0.35*k);
      for(let j=0;j<12;j++){ const s=j/12*6.2832, cy=Math.cos(s), hw=(top-0.34)/2, h=0.34+hw+Math.sign(cy)*Math.pow(Math.abs(cy),0.35)*hw, f=(h-0.34)/0.49, rad=R+0.035*f*(1-k)+Math.sign(Math.sin(s))*Math.pow(Math.abs(Math.sin(s)),0.6)*th; rr.push(w(Math.cos(a)*rad,h,Math.sin(a)*rad*0.98)); } P.push(rr); }
    surf(c.m,P,col,MAT.FABRIC,true); [0,26].forEach(i=>{ const o=[0,1,2].map(q=>P[i].reduce((s,p)=>s+p[q],0)/12); for(let j=0;j<12;j++) c.m.tri(o,P[i][j],P[i][(j+1)%12],col,MAT.FABRIC); });
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>tube(c.m,w(a*0.15,0.36,b*0.15),w(a*0.225,0,b*0.225),0.019,0.011,[0.09,0.075,0.065],MAT.PLAIN,8)); }
  // LED line with its wash on the wall below and on the ceiling. Wall plane at x=p (ax 'x') or z=p (ax 'z'), room side s, from a to b
  function cove(c,ax,p,s,a,b,str){ const y=c.top, q=p+s*0.02, e=p+s*0.004, warm=[1.0,0.74,0.44], g=c.g, k=str||0.7;
    if(ax==='z'){ c.m.box(a,y-0.022,p,b,y-0.004,q,warm,MAT.EMIS); g.quad([a,y-0.9,e],[b,y-0.9,e],[b,y-0.02,e],[a,y-0.02,e],[y-0.02,0,k],MAT.GLOWL); g.quad([a,y-0.003,p],[b,y-0.003,p],[b,y-0.003,p+s*0.9],[a,y-0.003,p+s*0.9],[p,2,k*0.8],MAT.GLOWL); }
    else { c.m.box(p,y-0.022,a,q,y-0.004,b,warm,MAT.EMIS); g.quad([e,y-0.9,a],[e,y-0.9,b],[e,y-0.02,b],[e,y-0.02,a],[y-0.02,0,k],MAT.GLOWL); g.quad([p,y-0.003,a],[p,y-0.003,b],[p+s*0.9,y-0.003,b],[p+s*0.9,y-0.003,a],[p,1,k*0.8],MAT.GLOWL); } }

  // ---- soft furniture (2026-12-26): every piece keeps its footprint and solid() box, so walking does not change ----
  // local frame at (cx,cz): u across, y up from the floor, w towards the facing side (face = n/s/e/w or angle, 0 = +x)
  function frame(c,cx,cz,face){ const a=typeof face==='number'?face:{e:0,s:Math.PI/2,w:Math.PI,n:-Math.PI/2}[face], fx=Math.cos(a), fz=Math.sin(a);
    const P=(u,y,w)=>[cx+u*fz+w*fx,c.ffl+y,cz-u*fx+w*fz], xf=(p,n)=>n?[p[0]*fz+p[2]*fx,p[1],-p[0]*fx+p[2]*fz]:P(p[0],p[1],p[2]);
    const tilt=(t,pu,py,pw)=>(p,n)=>{ const ct=Math.cos(t),st=Math.sin(t), y=p[1]-(n?0:py), w=p[2]-(n?0:pw), q=[p[0],y*ct-w*st+(n?0:py),y*st+w*ct+(n?0:pw)]; return xf(q,n); };
    return {P,xf,
      box(lo,hi,r,col,mat,o){ rbox(c.m,lo,hi,r,col,mat||MAT.FABRIC,Object.assign({},o,{xf:o&&o.xf?o.xf:xf})); },
      tbox(lo,hi,r,col,mat,t,o){ const pu=0,py=lo[1],pw=(lo[2]+hi[2])/2; rbox(c.m,lo,hi,r,col,mat||MAT.FABRIC,Object.assign({},o,{xf:tilt(t,pu,py,pw)})); },
      tube(a,b,r0,r1,col,mat,seg){ tube(c.m,P(...a),P(...b),r0,r1,col,mat,seg); },
      flat(lo,hi,col,mat){ const a=P(lo[0],0,lo[2]), b=P(hi[0],0,hi[2]); c.m.box(Math.min(a[0],b[0]),c.ffl+lo[1],Math.min(a[2],b[2]),Math.max(a[0],b[0]),c.ffl+hi[1],Math.max(a[2],b[2]),col,mat); } }; }
  const faceOf=(x0,z0,x1,z1,face)=>{ const ew=(face==='e'||face==='w'); return {cx:(x0+x1)/2,cz:(z0+z1)/2,L:ew?z1-z0:x1-x0,D:ew?x1-x0:z1-z0}; };
  function pillow(f,u,y,w,yaw,tilt,col,s){ s=s||1; const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
    const r=p=>{ const a=p[1]*ct+p[2]*st, b=-p[1]*st+p[2]*ct; return [p[0]*cy+b*sy,a,-p[0]*sy+b*cy]; };
    f.box([-0.22*s,-0.22*s,-0.055],[0.22*s,0.22*s,0.085],0.05,col,MAT.FABRIC,{ax:2,puff:0.05,xf:(p,n)=>{ const q=r(p); return n?f.xf(q,true):f.xf([q[0]+u,q[1]+y,q[2]+w],false); }}); }
  // sofa: face = direction the sitter looks; seat + back cushions, arms, slim black feet
  function sofa(c,x0,z0,x1,z1,face,col,o){ col=col||C.fabricL; o=o||{}; const {cx,cz,L,D}=faceOf(x0,z0,x1,z1,face), f=frame(c,cx,cz,face), u=L/2, w=D/2, a=0.16;
    f.box([-u+0.01,0.07,-w+0.03],[u-0.01,0.31,w-0.01],0.03,col); f.box([-u,0.08,-w],[u,0.70,-w+0.18],0.05,col);
    [-1,1].forEach(s=>f.box(s<0?[-u,0.08,-w]:[u-a,0.08,-w],s<0?[-u+a,0.60,w]:[u,0.60,w],0.06,col));
    const n=Math.max(1,Math.round((L-2*a)/0.85)), cw=(L-2*a)/n;
    for(let i=0;i<n;i++){ const p=-u+a+i*cw; f.box([p+0.004,0.30,-w+0.17],[p+cw-0.004,0.48,w-0.005],0.045,col,MAT.FABRIC,{puff:0.025}); f.box([p+0.01,0.46,-w+0.14],[p+cw-0.01,0.86,-w+0.38],0.07,col,MAT.FABRIC,{ax:2,puff:0.05}); }
    [[-u+0.06,-w+0.06],[u-0.06,-w+0.06],[-u+0.06,w-0.06],[u-0.06,w-0.06]].forEach(([p,q])=>f.box([p-0.02,0,q-0.02],[p+0.02,0.08,q+0.02],0.008,C.black,MAT.BLACK,{seg:1}));
    const pc=o.pillow||[0.80,0.74,0.65]; if(L>1.3){ pillow(f,-u+a+0.26,0.70,-w+0.42,0.25,0.30,pc); pillow(f,u-a-0.26,0.70,-w+0.42,-0.3,0.30,o.pillow2||pc); }
    c.solid(x0,z0,x1,z1); }
  function table(c,x0,z0,x1,z1,h,col,mat,legCol){ mat=mat||MAT.WAL; if(mat===MAT.WAL&&x1-x0>z1-z0) mat=MAT.WALH; const y=c.ffl, i=0.06;
    rbox(c.m,[x0,y+h-0.035,z0],[x1,y+h,z1],0.008,col||C.walnut,mat);
    [[x0+i,z0+i],[x1-i,z0+i],[x0+i,z1-i],[x1-i,z1-i]].forEach(([x,z])=>rbox(c.m,[x-0.022,y,z-0.022],[x+0.022,y+h-0.035,z+0.022],0.008,legCol||C.black,MAT.BLACK)); c.solid(x0,z0,x1,z1); }
  // chair: face = direction the sitter looks; rounded upholstered seat and back, slim tapered black legs
  function chair(c,x,z,face,col){ col=col||C.fabricD; const f=frame(c,x,z,face);
    f.box([-0.23,0.43,-0.22],[0.23,0.50,0.23],0.03,col,MAT.FABRIC,{puff:0.012}); f.tbox([-0.22,0.50,-0.235],[0.22,0.90,-0.185],0.025,col,MAT.FABRIC,-0.10);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>f.tube([a*0.18,0.43,b*0.18],[a*0.20,0,b*0.20],0.014,0.009,[0.09,0.08,0.07],MAT.PLAIN,8)); }
  // bed: head = side of the headboard; upholstered base + headboard, mattress, duvet with folded top, pillows, throw at the foot
  function bed(c,x0,z0,x1,z1,head,hb,o){ o=o||{}; const face={n:'s',s:'n',w:'e',e:'w'}[head], {cx,cz,L:W,D:Lb}=faceOf(x0,z0,x1,z1,face), f=frame(c,cx,cz,face), u=W/2, w=Lb/2;
    const base=hb||C.fabricD, dv=o.duvet||[0.86,0.83,0.78], sheet=[0.94,0.93,0.90];
    f.box([-u+0.12,0,-w+0.12],[u-0.12,0.07,w-0.12],0.01,[0.08,0.08,0.08],MAT.BLACK); f.box([-u+0.01,0.06,-w+0.01],[u-0.01,0.30,w-0.01],0.03,base,o.baseMat||MAT.FABRIC);
    f.box([-u+0.03,0.29,-w+0.03],[u-0.03,0.50,w-0.03],0.05,sheet);
    f.box([-u-0.01,0.36,-w+0.62],[u+0.01,0.565,w+0.015],0.06,dv,MAT.FABRIC,{puff:0.02}); f.box([-u,0.50,-w+0.55],[u,0.585,-w+0.85],0.035,sheet,MAT.FABRIC,{puff:0.01});
    const np=W>1.25?2:1; for(let i=0;i<np;i++){ const pu=np===1?0:(i?1:-1)*W/4; f.tbox([pu-0.30,0.49,-w+0.06],[pu+0.30,0.85,-w+0.22],0.06,sheet,MAT.FABRIC,-0.30,{ax:2,puff:0.04}); }
    if(o.throw!==false) f.box([-u-0.03,0.56,w-0.62],[u+0.03,0.605,w-0.16],0.02,o.throw||[0.42,0.38,0.33]);
    f.box([-u-0.03,0,-w-0.09],[u+0.03,1.10,-w],0.035,base,o.baseMat||MAT.FABRIC,{ax:2,puff:0.025});
    c.solid(head==='w'?x0-0.09:x0,head==='n'?z0-0.09:z0,x1,z1); }
  function nightstand(c,x0,z0,x1,z1,face,col,lamp){ rbox(c.m,[x0,c.ffl+0.12,z0],[x1,c.ffl+0.50,z1],0.01,col||C.walnut,MAT.WAL); rbox(c.m,[x0+0.04,c.ffl,z0+0.04],[x1-0.04,c.ffl+0.12,z1-0.04],0.005,C.black,MAT.BLACK); c.solid(x0,z0,x1,z1);
    if(lamp!==false){ const x=(x0+x1)/2, z=(z0+z1)/2, y=c.ffl+0.50; lathe(c.m,x,y,z,[[0.07,0],[0.075,0.02],[0.05,0.06],[0.02,0.20],[0.015,0.30]],[0.78,0.72,0.62],MAT.PLAIN,16);
      lathe(c.m,x,y+0.30,z,[[0.13,0],[0.11,0.18],[0.001,0.18]],[0.93,0.89,0.82],MAT.FABRIC,18); c.cyl(x,z,0.10,0.81,0.82,EMI,MAT.EMIS,16); } }
  // office pieces (DG offices, owner 2026-12-26). face = direction the person at the desk looks; the screen faces back at them
  function monitor(c,f,u,w,top,col){ col=col||[0.05,0.05,0.055]; const y=top;
    f.box([u-0.12,y,w-0.10],[u+0.12,y+0.012,w+0.08],0.005,col,MAT.BLACK); f.box([u-0.03,y,w+0.04],[u+0.03,y+0.30,w+0.07],0.008,col,MAT.BLACK);
    f.box([u-0.315,y+0.12,w-0.005],[u+0.315,y+0.49,w+0.035],0.008,col,MAT.BLACK); f.flat([u-0.305,y+0.13,w-0.007],[u+0.305,y+0.48,w-0.004],[0.03,0.03,0.035],MAT.GLOSS);
    f.box([u-0.22,y,w-0.40],[u+0.22,y+0.018,w-0.27],0.006,col,MAT.BLACK); f.box([u+0.30,y,w-0.36],[u+0.36,y+0.03,w-0.27],0.015,col,MAT.BLACK); }
  function desk(c,x0,z0,x1,z1,face,col,mat,legCol,o){ o=o||{}; const {cx,cz,L,D}=faceOf(x0,z0,x1,z1,face), f=frame(c,cx,cz,face), u=L/2, w=D/2, h=0.75, lc=legCol||col;
    f.box([-u,h-0.028,-w],[u,h,w],0.006,col,mat);
    [-1,1].forEach(s=>{ const p=s*(u-0.06); f.box([p-0.02,0,-w+0.04],[p+0.02,0.03,w-0.04],0.006,lc,MAT.BLACK); f.box([p-0.02,h-0.06,-w+0.04],[p+0.02,h-0.028,w-0.04],0.006,lc,MAT.BLACK);
      [-1,1].forEach(q=>f.box([p-0.02,0,q*(w-0.06)-0.02],[p+0.02,h-0.03,q*(w-0.06)+0.02],0.006,lc,MAT.BLACK)); });
    monitor(c,f,o.screenU||0,w-0.22,h,o.screen);
    if(o.lamp!==false){ const lu=-u+0.15, lw=w-0.12, k=o.lampCol||[0.06,0.06,0.06]; f.box([lu-0.07,h,lw-0.07],[lu+0.07,h+0.015,lw+0.07],0.006,k,MAT.BLACK);
      f.tube([lu,h,lw],[lu+0.02,h+0.42,lw-0.06],0.008,0.008,k,MAT.BLACK,6); f.tube([lu+0.02,h+0.42,lw-0.06],[lu+0.14,h+0.40,lw-0.24],0.008,0.008,k,MAT.BLACK,6);
      const t=f.P(lu+0.14,h+0.36,lw-0.24); lathe(c.m,t[0],t[1],t[2],[[0.001,0],[0.06,0],[0.055,0.05],[0.02,0.07],[0.001,0.07]],k,MAT.BLACK,14); c.cyl(t[0],t[2],0.05,t[1]-c.ffl-0.002,t[1]-c.ffl+0.002,EMI,MAT.EMIS,12); }
    (o.books||[]).forEach(([bu,bw,n],i)=>{ for(let k=0;k<n;k++) f.box([bu-0.11,h+k*0.032,bw-0.15],[bu+0.11,h+k*0.032+0.03,bw+0.15],0.004,[[0.12,0.13,0.15],[0.55,0.50,0.42],[0.30,0.20,0.14],[0.85,0.83,0.80]][(i+k)%4],MAT.PLAIN); });
    c.solid(x0,z0,x1,z1); }
  function officeChair(c,x,z,face,col){ col=col||[0.055,0.055,0.06]; const f=frame(c,x,z,face), al=[0.12,0.12,0.13];
    for(let i=0;i<5;i++){ const a=i/5*6.2832+0.3, e=[Math.cos(a)*0.31,0.07,Math.sin(a)*0.31]; f.tube([0,0.10,0],e,0.02,0.014,al,MAT.BLACK,6); const p=f.P(e[0],0.035,e[2]); ball(c.m,p[0],p[1],p[2],0.032,[0.05,0.05,0.05],MAT.BLACK); }
    f.tube([0,0.08,0],[0,0.42,0],0.028,0.028,al,MAT.BLACK,10);
    f.box([-0.25,0.42,-0.24],[0.25,0.52,0.25],0.04,col,MAT.PLAIN,{puff:0.015}); f.tbox([-0.24,0.56,-0.30],[0.24,1.12,-0.22],0.05,col,MAT.PLAIN,-0.12,{ax:2,puff:0.02});
    f.tube([0,0.46,-0.22],[0,0.62,-0.29],0.02,0.02,al,MAT.BLACK,6);
    [-1,1].forEach(s=>{ f.tube([s*0.25,0.47,-0.05],[s*0.25,0.68,-0.05],0.012,0.012,al,MAT.BLACK,6); f.box([s*0.25-0.035,0.67,-0.17],[s*0.25+0.035,0.70,0.12],0.012,col,MAT.PLAIN); });
    c.solid(x-0.26,z-0.26,x+0.26,z+0.26); }
  // lounge chair: cognac leather cushions on a dark wood shell (proposal)
  function loungeChair(c,x,z,face,col){ col=col||[0.47,0.27,0.15]; const f=frame(c,x,z,face), wd=[0.16,0.11,0.08];
    f.box([-0.40,0.16,-0.40],[0.40,0.40,0.40],0.05,wd,MAT.WAL); f.tbox([-0.40,0.30,-0.44],[0.40,0.98,-0.32],0.05,wd,MAT.WAL,-0.20);
    f.box([-0.34,0.38,-0.30],[0.34,0.50,0.38],0.05,col,MAT.PLAIN,{puff:0.02}); f.tbox([-0.34,0.46,-0.36],[0.34,0.95,-0.24],0.05,col,MAT.PLAIN,-0.20,{ax:2,puff:0.03});
    [-1,1].forEach(s=>f.box([s*0.40-(s>0?0.07:0),0.40,-0.30],[s*0.40+(s<0?0.07:0),0.62,0.36],0.03,wd,MAT.WAL));
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>f.tube([a*0.32,0.17,b*0.32],[a*0.35,0,b*0.35],0.016,0.012,[0.06,0.06,0.06],MAT.BLACK,8));
    c.solid(x-0.42,z-0.42,x+0.42,z+0.42); }
  function floorLamp(c,x,z,col){ col=col||[0.06,0.06,0.06]; c.cyl(x,z,0.14,0,0.02,col,MAT.BLACK,18); c.cyl(x,z,0.012,0.02,1.42,col,MAT.BLACK,8);
    lathe(c.m,x,c.ffl+1.38,z,[[0.20,0],[0.17,0.28],[0.001,0.28]],[0.92,0.88,0.80],MAT.FABRIC,20); c.cyl(x,z,0.16,1.39,1.40,EMI,MAT.EMIS,16); c.solid(x-0.15,z-0.15,x+0.15,z+0.15); }
  // wardrobe with glass doors: anthracite carcass, walnut shelves, hanging rail with clothes, lit inside (proposal)
  function glassWardrobe(c,x0,z0,x1,z1,h,face,col){ col=col||[0.20,0.205,0.21]; const {cx,cz,L,D}=faceOf(x0,z0,x1,z1,face), f=frame(c,cx,cz,face), u=L/2, w=D/2, t=0.02;
    const pl=(lo,hi,cl,mt)=>f.flat(lo,hi,cl||col,mt||MAT.BLACK);
    pl([-u,0,-w],[u,0.08,w-0.03]); pl([-u,h-t,-w],[u,h,w]); pl([-u,0,-w],[-u+t,h,w]); pl([u-t,0,-w],[u,h,w]); pl([-u,0,-w],[u,h,-w+t]); pl([-u,0.08,-w],[u,0.10,w-0.02]);
    const n=Math.max(1,Math.round(L/0.68)), dw=L/n, cl=[[0.10,0.12,0.18],[0.92,0.92,0.90],[0.36,0.37,0.38],[0.07,0.07,0.08],[0.62,0.70,0.80],[0.30,0.24,0.18],[0.85,0.84,0.80],[0.16,0.20,0.17]];
    for(let i=0;i<n;i++){ const a=-u+i*dw, b=a+dw, m=(a+b)/2;
      if(i>0) pl([a-t/2,0.08,-w],[a+t/2,h-t,w-0.03]);
      pl([a+0.03,h-0.035,w-0.06],[b-0.03,h-0.025,w-0.05],[1.0,0.80,0.55],MAT.EMIS);
      if(i%2===0){ f.tube([a+0.03,1.92,0],[b-0.03,1.92,0],0.012,0.012,[0.62,0.50,0.32],MAT.BRASS,8); pl([a+t/2,2.04,-w],[b-t/2,2.06,w-0.04],C.walnut,MAT.WAL);
        const k=Math.floor((dw-0.08)/0.065); for(let j=0;j<k;j++){ const p=a+0.06+j*0.065+0.01*Math.sin(j*3.1), len=0.75+0.35*((j*7+i)%3===0?1:0)+0.05*Math.sin(j); f.box([p-0.018,1.92-len,-0.22],[p+0.018,1.90,0.22],0.015,cl[(j*3+i)%cl.length],MAT.FABRIC,{seg:2}); }
        for(let j=0;j<3;j++) f.box([a+0.08+j*0.18,0.10,0.0],[a+0.22+j*0.18,0.21,w-0.08],0.02,j===1?[0.38,0.22,0.12]:[0.08,0.08,0.08],MAT.PLAIN,{seg:2}); }
      else { [0.45,0.85,1.25,1.65,2.04].forEach((y,k)=>{ pl([a+t/2,y,-w],[b-t/2,y+0.02,w-0.04],C.walnut,MAT.WAL); if(k<4) for(let s=0;s<2;s++){ const p=a+0.08+s*(dw-0.16)/2;
          for(let q=0;q<3;q++) f.box([p,y+0.02+q*0.07,-0.2],[p+(dw-0.24)/2,y+0.09+q*0.07,0.15],0.025,cl[(k*2+s+q+i)%cl.length],MAT.FABRIC,{seg:2}); } }); }
    }
    // glass fronts in the glass layer + slim anthracite door frames and long black handles
    for(let i=0;i<n;i++){ const a=-u+i*dw+0.003, b=a+dw-0.006; const p=f.P(a,0,w-0.012), q=f.P(b,0,w-0.004); c.g.box(Math.min(p[0],q[0]),c.ffl+0.10,Math.min(p[2],q[2]),Math.max(p[0],q[0]),c.ffl+h-t,Math.max(p[2],q[2]),[0.30,0.30,0.31],MAT.GLASS);
      [[a,a+0.025],[b-0.025,b]].forEach(([s,e])=>pl([s,0.10,w-0.016],[e,h-t,w],col)); pl([a,0.10,w-0.016],[b,0.125,w],col); pl([a,h-t-0.025,w-0.016],[b,h-t,w],col);
      const hu=i%2?a+0.05:b-0.05; pl([hu-0.006,0.85,w],[hu+0.006,1.45,w+0.025],[0.03,0.03,0.03]); }
    c.solid(x0,z0,x1,z1); }

  // fire: glowing ember bed (MAT.FIRE, lights the room through bakeLight), charred logs or pebbles, flame tongues on crossed see-through cards (MAT.FLAME)
  function fireBed(c,x0,z0,x1,z1,y,gas){ const ax=(x1-x0)>=(z1-z0), L=ax?x1-x0:z1-z0, cx=(x0+x1)/2, cz=(z0+z1)/2, P=(t,o)=>ax?[cx+t,cz+o]:[cx+o,cz+t];
    c.b(x0,z0,x1,z1,y,y+0.012,[0.95,0.42,0.08],MAT.FIRE);
    if(gas){ for(let i=0;i<90;i++){ const t=(rnd(i*3.7)-0.5)*L*0.96, o=(rnd(i*5.1)-0.5)*(ax?z1-z0:x1-x0)*0.9, p=P(t,o), r=0.014+0.012*rnd(i*1.3), g=0.12+0.10*rnd(i*7.7); ball(c.m,p[0],c.ffl+y+0.012+r*0.4,p[1],r,[g,g*0.97,g*0.94],MAT.PLAIN); } }
    else { [[-0.12,-0.06,0.2],[0.10,0.05,-0.25],[0.0,0.0,0.06]].forEach(([o,t,k],i)=>{ const a=P(-L*0.36+t,o+k*0.2), b=P(L*0.36+t,o-k*0.2), yy=c.ffl+y+0.05+(i===2?0.07:0);
        tube(c.m,[a[0],yy,a[1]],[b[0],yy+(i===2?0.02:0),b[1]],0.045,0.04,[0.16,0.11,0.07],MAT.WAL,10); [a,b].forEach(e=>c.cyl(e[0],e[1],0.036,yy-c.ffl-0.036,yy-c.ffl+0.036,[0.55,0.20,0.05],MAT.FIRE,10)); }); }
    const n=Math.max(3,Math.round(L/0.14)); for(let i=0;i<n;i++){ const t=-L/2+L*(i+0.5)/n+(rnd(i*9.1)-0.5)*0.04, p=P(t,(rnd(i*2.3)-0.5)*0.06), by=c.ffl+y+(gas?0.03:0.06), H=(gas?0.26:0.36)*(0.8+0.4*rnd(i*4.7)), w=0.12;
      for(const a of [0.4,2.0]){ const dx=Math.cos(a)*w, dz=Math.sin(a)*w; c.g.quad([p[0]-dx,by-0.02,p[1]-dz],[p[0]+dx,by-0.02,p[1]+dz],[p[0]+dx,by+H*1.15,p[1]+dz],[p[0]-dx,by+H*1.15,p[1]-dz],[p[0],by,p[1]],MAT.FLAME); } } }
  // curtain on a ceiling track: plane z=p (ax 'z', spans x a..b) or x=p (ax 'x', spans z a..b); folds as in the OG living room
  function drape(c,ax,p,a,b,dense){ const top=c.top-c.ffl-0.024, wave=dense?0.075:0.115, amp=dense?0.032:0.026, n=Math.max(8,Math.round((b-a)/wave*8)), T=[[],[],[]];
    for(let j=0;j<=n;j++){ const u=a+(b-a)*j/n, s=Math.sin(j/8*6.2832)+0.35*Math.sin(j/8*2.1); [[0.015,1.1],[1.2,1.0],[top,0.8]].forEach(([y,k],i)=>{ const o=p+amp*k*s, v=u+0.01*Math.sin(j*0.37)*(2-i); T[i].push(ax==='z'?[v,c.ffl+y,o]:[o,c.ffl+y,v]); }); }
    surf(dense?c.m:c.g,T,dense?[0.80,0.73,0.64]:[0.95,0.92,0.87],dense?MAT.FABRIC:MAT.SHEER);
    if(ax==='z') c.m.box(a-0.02,c.ffl+top,p-0.012,b+0.02,c.ffl+top+0.022,p+0.012,[0.85,0.84,0.82],MAT.PLAIN); else c.m.box(p-0.012,c.ffl+top,a-0.02,p+0.012,c.ffl+top+0.022,b+0.02,[0.85,0.84,0.82],MAT.PLAIN); }
  function curtains(c,ax,p,a,b,full){ // sheer (full width when full, else parked at both ends) + linen drapes parked at both ends
    if(full) drape(c,ax,p,a,b,false); else { drape(c,ax,p,a,a+0.40,false); drape(c,ax,p,b-0.40,b,false); }
    const q=p-0.05*Math.sign(p-6); drape(c,ax,q,a-0.05,a+0.30,true); drape(c,ax,q,b-0.30,b+0.05,true); }
  // ================= OG — main living (±0.00) =================
  {
    const c=ctx('OG',0.0);
    // North run after the Holzin drawing "Ansicht A" (print 26.11.2026): 50 | 600 larder | 600 fridge | 19 | 3x760 niche | 600 + 600 ovens | 51 = 4800;
    // heights 108 | 898 | 920 worktop | 1520 flaps | 2040 | 2070 top panel, wall free above
    const z0=0.45, z1=1.09, X=7.40, fr=[0.78,0.75,0.71], gap=[0.52,0.49,0.45], steel=[0.72,0.70,0.67], wd=[0.17,0.12,0.09], wi=[0.33,0.25,0.20];
    const front=(x0,x1,y0,y1,z)=>{ z=z||z1; c.b(x0+0.003,z-0.02,x1-0.003,z,y0+0.003,y1-0.003,fr,MAT.FRONT); };
    const xa=X+0.05, xb=xa+0.6, xn=xb+0.619, xo=xn+2.28, xp=xo+0.6, xe=xp+0.6, YS=0.898, YT=2.04; // larder, fridge (+19 panel), niche, oven 1, oven 2, end
    c.b(X,z0,12.20,z1-0.004,0,0.108,fr,MAT.FRONT);
    c.b(X,z0,xn-0.02,z1-0.022,0.108,YT,gap,MAT.PLAIN); c.b(xo,z0,12.20,z1-0.022,0.108,YT,gap,MAT.PLAIN); c.b(xn,z0,xo,z1-0.022,0.108,0.892,gap,MAT.PLAIN);
    c.b(X,z0,xa,z1,0.108,YT,fr,MAT.FRONT); c.b(xe,z0,12.20,z1,0.108,YT,fr,MAT.FRONT); c.b(X,z0,12.20,z1,YT,2.07,fr,MAT.FRONT);
    [[xa,xb],[xb,xn]].forEach(([p,q])=>{ front(p,q,0.108,YS); front(p,q,YS,YT); });
    for(let i=0;i<3;i++){ const p=xn+i*0.76; front(p,p+0.76,0.108,0.504); front(p,p+0.76,0.504,0.867); }
    // niche: worktop, quartzite backsplash, three walnut-framed glass flaps up to the top panel, LED inside and below
    c.b(xn-0.019,z0,xn,z1-0.004,0.898,YT,fr,MAT.FRONT); c.b(xo-0.019,z0,xo,z1,0.92,YT,fr,MAT.FRONT);
    c.b(xn,z0,xo,z1+0.003,0.892,0.92,C.taj,MAT.TAJ); c.b(xn,z0,xo-0.019,z0+0.015,0.92,1.52,C.taj,MAT.TAJ);
    { const a0=xn, w=(2.28-0.019)/3, y0=1.52, y1=YT, zf=z0+0.40;
      c.b(a0,z0,a0+3*w,zf-0.02,y0,y0+0.018,wi,MAT.WALH); c.b(a0,z0,a0+3*w,zf-0.02,y1-0.018,y1,wi,MAT.WALH); c.b(a0,z0,a0+3*w,z0+0.012,y0,y1,wi,MAT.WALH);
      for(let i=0;i<=3;i++){ const p=Math.min(a0+i*w,a0+3*w-0.018); c.b(p,z0,p+0.018,zf-0.02,y0,y1,wi,MAT.WAL); }
      for(let i=0;i<3;i++){ const p=a0+i*w+0.002, q=p+w-0.004, f=0.026; c.b(p,zf-0.02,q,zf,y0,y0+f,wd,MAT.WALH); c.b(p,zf-0.02,q,zf,y1-f,y1-0.002,wd,MAT.WALH); c.b(p,zf-0.02,p+f,zf,y0,y1-0.002,wd,MAT.WAL); c.b(q-f,zf-0.02,q,zf,y0,y1-0.002,wd,MAT.WAL);
        c.glass(p+f,zf-0.012,q-f,zf-0.008,y0+f,y1-f); c.glass(p+0.02,z0+0.02,q-0.02,zf-0.05,1.776,1.784); c.b(p+0.02,zf-0.052,q-0.02,zf-0.050,1.776,1.784,[0.55,0.66,0.64],MAT.PLAIN); c.b(p+0.03,z0+0.014,q-0.03,z0+0.020,2.010,2.016,EMI,MAT.EMIS);
        for(let k=0;k<5;k++){ const gx=p+0.14+k*0.12; lathe(c.m,gx,y0+0.02,z0+0.19,[[0.026,0],[0.004,0.006],[0.004,0.07],[0.030,0.10],[0.034,0.14],[0.028,0.17]],[0.70,0.71,0.71],MAT.PLAIN,10); } }
      c.b(a0+0.03,zf-0.10,a0+3*w-0.03,zf-0.085,y0-0.006,y0,[1.0,0.76,0.48],MAT.EMIS);
      c.g.quad([xn,0.92,z0+0.018],[xo-0.019,0.92,z0+0.018],[xo-0.019,y0,z0+0.018],[xn,y0,z0+0.018],[y0,0,0.75],MAT.GLOWL); }
    // espresso machine as on the drawing (brown housing, chrome group), centre 1.715 m from the left
    { const mx=X+1.715, mz=0.58, k=[0.25,0.195,0.165], R=(a,b,r,col,mat,sg)=>tube(c.m,[mx+a[0],a[1],mz+a[2]],[mx+b[0],b[1],mz+b[2]],r,r,col||steel,mat||MAT.BRASS,sg||12);
      rbox(c.m,[mx-0.18,0.921,mz],[mx+0.18,0.978,mz+0.34],0.026,k,MAT.BLACK); rbox(c.m,[mx-0.18,1.135,mz],[mx+0.18,1.262,mz+0.30],0.055,k,MAT.BLACK);
      const tr=[[-0.105,0.975],[0.105,0.975],[0.145,1.15],[-0.145,1.15]], za=mz+0.01, zb=mz+0.14; c.m.quad(...tr.map(([x,y])=>[mx+x,y,zb]),k,MAT.BLACK); c.m.quad([mx-0.105,0.975,za],[mx-0.105,0.975,zb],[mx-0.145,1.15,zb],[mx-0.145,1.15,za],k,MAT.BLACK); c.m.quad([mx+0.105,0.975,zb],[mx+0.105,0.975,za],[mx+0.145,1.15,za],[mx+0.145,1.15,zb],k,MAT.BLACK);
      c.b(mx-0.13,mz+0.15,mx+0.13,mz+0.32,0.978,0.981,[0.55,0.55,0.55],MAT.BRASS);
      R([0,1.14,0.23],[0,1.085,0.23],0.036,steel,MAT.BRASS,16); R([0,1.085,0.23],[0,1.070,0.23],0.028); R([0.02,1.088,0.25],[0.09,1.082,0.38],0.011,[0.12,0.11,0.10],MAT.BLACK,8);
      R([0,1.205,0.296],[0,1.205,0.306],0.028,steel,MAT.BRASS,18); [-0.10,0.07,0.13].forEach(x=>R([x,1.205,0.296],[x,1.205,0.304],0.011));
      R([0.178,1.20,0.20],[0.205,1.10,0.24],0.007); R([0.205,1.10,0.24],[0.225,1.03,0.26],0.011); [-0.06,0.10].forEach(x=>R([x,1.26,0.10],[x,1.285,0.10],0.004)); R([-0.06,1.285,0.10],[0.10,1.285,0.10],0.005); }
    // two compact ovens side by side, each with a 14 cm drawer below (Miele, obsidian black); push doors above and below
    [[xo,xp],[xp,xe]].forEach(([p,q])=>{ const ob=[0.07,0.07,0.08]; front(p,q,0.108,YS); front(p,q,1.489,YT);
      c.b(p+0.002,z1-0.02,q-0.002,z1+0.002,0.900,1.037,ob,MAT.GLOSS); c.b(p+0.002,z1-0.02,q-0.002,z1+0.002,1.040,1.370,ob,MAT.GLOSS); c.b(p+0.002,z1-0.02,q-0.002,z1+0.002,1.373,1.487,ob,MAT.GLOSS);
      c.b(p+0.22,z1+0.002,q-0.22,z1+0.003,1.402,1.458,[0.20,0.21,0.23],MAT.GLOSS); c.b(p+0.10,z1+0.002,q-0.10,z1+0.003,1.115,1.285,[0.13,0.13,0.14],MAT.GLOSS); c.b((p+q)/2-0.028,z1+0.002,(p+q)/2+0.028,z1+0.003,1.066,1.076,[0.62,0.62,0.62],MAT.PLAIN);
      tube(c.m,[p+0.045,1.332,z1+0.042],[q-0.045,1.332,z1+0.042],0.009,0.009,[0.25,0.25,0.26],MAT.BRASS,8); [p+0.06,q-0.06].forEach(x=>c.b(x-0.006,z1,x+0.006,z1+0.042,1.326,1.338,[0.2,0.2,0.2],MAT.BLACK)); });
    c.solid(X,z0,12.20,z1);
    // Island, sizes from "Ansicht B/C" + Grundriss: 3200 x 1200, against the east wall, aisle 1310; LED in the grip recess under the 25 mm top
    const ix0=9.00, ix1=12.20, iz0=2.40, iz1=3.60, jz=iz1-0.015;
    c.b(ix0+0.05,iz0+0.05,ix1,iz1-0.05,0,0.108,fr,MAT.FRONT); c.b(ix0+0.022,iz0+0.037,ix1,iz1-0.037,0.108,0.868,gap,MAT.PLAIN); c.b(ix0+0.045,iz0+0.055,ix1,iz1-0.055,0.865,0.895,[0.8,0.77,0.72],MAT.PLAIN);
    c.b(ix0+0.003,iz0+0.015,ix0+0.022,jz,0.108,0.865,fr,MAT.FRONT);
    for(let i=0;i<5;i++){ const p=ix0+0.019+i*0.625; front(p,p+0.625,0.108,0.50,jz); front(p,p+0.625,0.50,0.865,jz); } c.b(12.144,jz-0.02,ix1,jz,0.108,0.865,fr,MAT.FRONT);
    { let p=ix0+0.019; [0.45,0.90,0.45,0.60,0.60,0.14].forEach(w=>{ front(p,p+w,0.108,0.745,iz0+0.035); front(p,p+w,0.745,0.865,iz0+0.035); p+=w; }); c.b(p,iz0+0.015,ix1,iz0+0.035,0.108,0.865,fr,MAT.FRONT); }
    c.b(ix0+0.03,iz1-0.050,ix1,iz1-0.044,0.880,0.890,[1.0,0.80,0.54],MAT.EMIS); c.b(ix0+0.03,iz0+0.044,ix1,iz0+0.050,0.880,0.890,[1.0,0.80,0.54],MAT.EMIS); c.b(ix0+0.034,iz0+0.05,ix0+0.040,iz1-0.05,0.880,0.890,[1.0,0.80,0.54],MAT.EMIS);
    c.b(ix0,iz0,ix1,iz1,0.895,0.92,C.taj,MAT.TAJ);
    c.b(9.505,2.455,10.335,2.965,0.920,0.923,[0.04,0.04,0.045],MAT.GLOSS); c.cyl(9.92,2.71,0.07,0.923,0.926,[0.16,0.16,0.17],MAT.BLACK,24); // KMDA hob with extractor
    c.b(10.84,2.45,11.40,2.87,0.920,0.9215,[0.80,0.76,0.70],MAT.PLAIN); c.b(10.865,2.475,11.375,2.845,0.9215,0.9225,[0.50,0.47,0.43],MAT.PLAIN); c.cyl(11.12,2.66,0.035,0.9225,0.9245,steel,MAT.BRASS,16); // sink (drawn flat: the island body is closed)
    { const tx=11.12, tz=2.94, P=[[0,0.92],[0,1.20]]; for(let i=1;i<=8;i++){ const t=i/8*Math.PI; P.push([0.10-0.10*Math.cos(t),1.20+0.10*Math.sin(t)]); } P.push([0.20,1.15]); for(let i=0;i<P.length-1;i++) tube(c.m,[tx,P[i][1],tz-P[i][0]],[tx,P[i+1][1],tz-P[i+1][0]],0.012,0.012,steel,MAT.BRASS,10); tube(c.m,[tx,0.92,tz],[tx,0.99,tz],0.022,0.022,steel,MAT.BRASS,14); tube(c.m,[tx+0.02,0.965,tz],[tx+0.10,0.985,tz],0.006,0.006,steel,MAT.BRASS,8); }
    c.solid(ix0,iz0,ix1,iz1);
    // glass vase with white flowers on the island
    { const x=11.72,z=3.18,y=0.92; lathe(c.g,x,y,z,[[0.05,0],[0.085,0.04],[0.09,0.09],[0.05,0.15],[0.055,0.19]],C.glass,MAT.GLASS,18); lathe(c.m,x,y+0.005,z,[[0.001,0],[0.07,0.02],[0.078,0.07],[0.001,0.075]],[0.50,0.56,0.40],MAT.PLAIN,14); sprig(c.m,x,y+0.08,z,0.34,0.24,12,[0.24,0.36,0.16],0.09,5);
      for(let i=0;i<14;i++){ const a=i*2.4, t=0.04+0.12*Math.sqrt(i/14); ball(c.m,x+Math.cos(a)*t,y+0.36-t*0.5+0.04*rnd(i),z+Math.sin(a)*t,0.026+0.01*rnd(i+9),[0.95,0.93,0.86],MAT.PLAIN); } }
    // kitchen spots
    [8.4,9.5,10.6,11.7].forEach(x=>{ c.cyl(x,1.72,0.045,2.392,2.399,[1.0,0.82,0.58],MAT.EMIS,16); if(x>9) c.cyl(x-0.2,3.0,0.045,2.392,2.399,[1.0,0.82,0.58],MAT.EMIS,16); });
    // Spensa per OG plan (room clear x 4.00-7.25, z 0.45-3.10): N wall = sink run with base cabinets + worktop (like the kitchen) incl. round basin "WA" and the
    // laundry chute (round, x 5.50 z 0.76); S wall = open walnut shelving (the crossed units on the plan); "KS" = FNS 4782 freezer in the SE corner; doors 90/2.00 W and E.
    const sp=ctx('OG',0.0);
    // N wall: base cabinets under the window (sill 0.90) in two blocks either side of the chute, one continuous worktop
    const nz1=1.02;
    [[4.0,5.22],[5.78,7.25]].forEach(([x0,x1])=>{ sp.b(x0,0.50,x1,nz1,0.08,0.86,fr,MAT.FRONT); sp.b(x0,0.50,x1,nz1,0.0,0.08,[0.2,0.2,0.2],MAT.BLACK);
      const n=Math.max(1,Math.round((x1-x0)/0.6)); for(let k=0;k<n;k++){ const xm=x0+(x1-x0)*(k+0.5)/n; if(k>0) sp.b(x0+(x1-x0)*k/n-0.002,nz1,x0+(x1-x0)*k/n+0.002,nz1+0.003,0.09,0.85,[0.55,0.53,0.50],MAT.PLAIN); sp.b(xm-0.10,nz1+0.003,xm+0.10,nz1+0.016,0.78,0.80,C.black,MAT.BLACK); }
      sp.solid(x0,0.5,x1,nz1); });
    sp.b(3.99,0.49,7.26,1.03,0.86,0.90,C.taj,MAT.TAJ);
    // WA: round inset basin + brass tap
    sp.cyl(4.20,0.725,0.19,0.899,0.905,[0.05,0.05,0.055],MAT.GLOSS,24); sp.cyl(4.20,0.725,0.16,0.905,0.909,[0.30,0.30,0.31],MAT.BLACK,24);
    sp.cyl(4.20,0.58,0.02,0.90,1.12,C.brass,MAT.BRASS,10); sp.b(4.19,0.58,4.21,0.72,1.10,1.12,C.brass,MAT.BRASS);
    // Wäscheabwurf: round flap in the worktop, open shaft below (dark)
    sp.cyl(5.50,0.76,0.22,0.90,0.915,C.brass,MAT.BRASS,28); sp.cyl(5.50,0.76,0.20,0.915,0.92,[0.07,0.07,0.08],MAT.GLOSS,28); sp.b(5.47,0.74,5.53,0.78,0.92,0.94,C.brass,MAT.BRASS);
    sp.b(5.22,0.50,5.78,nz1,0.0,0.86,[0.06,0.06,0.07],MAT.BLACK);
    // S wall: open shelving (walnut), depth 0.50, x 4.00-6.51
    { const x0=4.0,x1=6.51,z0=2.60,z1=3.10;
      [0.0,0.4,0.8,1.2,1.6,2.0].forEach(y=>sp.b(x0,z0,x1,z1,y,y+0.025,C.walnut,MAT.WAL));
      [x0,(x0+x1)/2,x1-0.02].forEach(x=>sp.b(x,z0,x+0.02,z1,0,2.2,C.walnut,MAT.WAL)); sp.b(x0,z0,x1,z1,2.2,2.225,C.walnut,MAT.WAL);
      for(let i=0;i<12;i++){ const x=4.15+i*0.19; [0,1,2,3].forEach(t=>{ if((i+t)%3===2) return; sp.cyl(x,2.78,0.045,0.025+t*0.4,0.16+t*0.4,(i+t)%2?[0.75,0.55,0.30]:[0.85,0.83,0.78],MAT.PLAIN,8); }); }
      sp.solid(x0,z0,x1,z1); }
    // KS / FNS 4782 freezer in the SE corner, door towards N
    sp.b(6.55,2.44,7.16,3.04,0,1.855,[0.08,0.08,0.09],MAT.BLACK); sp.b(6.60,2.425,6.62,2.44,0.9,1.4,[0.4,0.4,0.4],MAT.BLACK); sp.solid(6.55,2.44,7.16,3.04);
    // W door 90/2.00 (leaf closed, plan opening x 3.83-3.98, z 1.37-2.36)
    sp.b(3.895,1.39,3.935,2.35,0.0,2.0,[0.93,0.92,0.90],MAT.PLAS); sp.b(3.935,2.20,3.965,2.30,0.98,1.02,C.black,MAT.BLACK); sp.b(3.865,2.20,3.895,2.30,0.98,1.02,C.black,MAT.BLACK);
sp.b(7.205,1.36,7.245,2.40,0.0,2.04,[0.93,0.92,0.90],MAT.PLAS); sp.b(7.245,1.46,7.25,1.49,0.95,1.15,C.black,MAT.BLACK); // sliding leaf on the Spensa side (plan), light like the walls (picture)
    // Living, after kitchen_haupt_img.jpeg: green corner sofa with chaise, stone coffee table on walnut, painting. Sofa position as in the Holzin Grundriss.
    const grn=[0.19,0.315,0.215], crm=[0.80,0.74,0.65], y0=0;
    rbox(c.m,[4.62,y0,4.05],[7.12,0.025,6.35],0.012,[0.82,0.77,0.70],MAT.FABRIC);
    { const S3=(x0,z0,x1,z1,ya,yb,r,o,col)=>rbox(c.m,[x0,ya,z0],[x1,yb,z1],r,col||grn,MAT.FABRIC,o);
      S3(4.10,3.36,6.95,4.32,0.09,0.31,0.03); S3(4.10,4.28,5.06,6.25,0.09,0.31,0.03);                    // plinth bodies
      S3(4.10,3.34,6.95,3.50,0.10,0.68,0.05); S3(4.08,3.36,4.24,5.35,0.10,0.68,0.05); S3(6.77,3.36,6.97,4.32,0.10,0.60,0.06); // back frames, right arm
      S3(5.04,3.52,5.90,4.34,0.30,0.48,0.045,{puff:0.025}); S3(5.91,3.52,6.76,4.34,0.30,0.48,0.045,{puff:0.025}); S3(4.26,3.52,5.03,4.36,0.30,0.48,0.045,{puff:0.025});
      S3(4.26,4.37,5.08,5.34,0.30,0.48,0.045,{puff:0.025}); S3(4.12,5.35,5.08,6.27,0.30,0.48,0.045,{puff:0.025});
      S3(5.06,3.48,5.89,3.72,0.46,0.86,0.07,{ax:2,puff:0.05}); S3(5.92,3.48,6.74,3.72,0.46,0.86,0.07,{ax:2,puff:0.05}); S3(4.30,3.48,5.03,3.72,0.46,0.86,0.07,{ax:2,puff:0.05});
      S3(4.22,3.76,4.46,4.52,0.46,0.86,0.07,{ax:0,puff:0.05}); S3(4.22,4.54,4.46,5.33,0.46,0.86,0.07,{ax:0,puff:0.05});
      [[4.2,3.46],[6.87,3.46],[6.87,4.24],[4.2,6.17],[4.98,6.17]].forEach(([x,z])=>c.b(x-0.02,z-0.02,x+0.02,z+0.02,0,0.10,C.black,MAT.BLACK));
      const pil=(x,y,z,yaw,tilt,col)=>{ const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt); const f=p=>{ const a=p[1]*ct+p[2]*st, b=-p[1]*st+p[2]*ct; return [p[0]*cy+b*sy,a,-p[0]*sy+b*cy]; };
        rbox(c.m,[-0.22,-0.22,-0.055],[0.22,0.22,0.085],0.05,col,MAT.FABRIC,{ax:2,puff:0.05,xf:(p,n)=>{ const q=f(p); return n?q:[q[0]+x,q[1]+y,q[2]+z]; }}); };
      pil(4.62,0.70,3.86,0.75,0.28,crm); pil(4.98,0.69,3.84,0.25,0.32,[0.76,0.69,0.59]); pil(6.45,0.70,3.84,-0.35,0.30,crm);
      // throw over the chaise
      const T=[]; for(let i=0;i<=14;i++){ const row=[]; for(let j=0;j<=10;j++){ const s=j/10*0.95, x=s<0.55?4.56+s:5.10+0.012*Math.sin(i*1.3), y=s<0.55?0.492+0.006*Math.sin(i*1.7+j):0.492-(s-0.55)*0.95; row.push([x+(s>=0.55?0.010*Math.sin(i*2.1):0),Math.max(0.06,y),5.55+i*0.032+0.02*Math.sin(j*0.8)]); } T.push(row); } surf(c.m,T,[0.82,0.77,0.69],MAT.FABRIC);
      c.solid(4.08,3.34,6.97,4.34); c.solid(4.08,4.34,5.08,6.27); }
    rbox(c.m,[5.64,0.025,5.00],[6.66,0.25,5.66],0.006,C.walnut,MAT.WALH); rbox(c.m,[5.48,0.25,4.84],[6.82,0.385,5.82],0.012,[0.86,0.80,0.71],MAT.TAJ); c.solid(5.48,4.84,6.82,5.82);
    rbox(c.m,[5.85,0.385,5.16],[6.45,0.41,5.50],0.008,[0.22,0.15,0.11],MAT.WALH); lathe(c.m,6.02,0.41,5.33,[[0.05,0],[0.10,0.04],[0.105,0.08],[0.08,0.12],[0.075,0.12],[0.001,0.10]],[0.10,0.10,0.10],MAT.BLACK,18); sprig(c.m,6.02,0.50,5.33,0.24,0.22,14,[0.22,0.33,0.13],0.075,21); lathe(c.m,6.30,0.41,5.32,[[0.03,0],[0.055,0.03],[0.05,0.08],[0.044,0.08],[0.001,0.03]],[0.72,0.66,0.58],MAT.PLAIN,16);
    { const X1=4.012, za=3.98, zb=5.98, ya=1.00, yb=2.00, f=0.02; c.b(X1,za-f,X1+0.035,zb+f,ya-f,yb+f,[0.07,0.06,0.05],MAT.BLACK); c.b(X1+0.035,za,X1+0.037,zb,ya,yb,[zb,ya,0],MAT.ART); } // vC = right/lower corner for the shader
    // LED lines around the ceiling
    cove(c,'x',4.012,1,3.28,8.58); cove(c,'z',3.282,1,4.02,7.40); cove(c,'x',7.402,1,1.10,3.28); c.m.box(7.402,2.378,0.46,7.422,2.396,1.10,[1.0,0.74,0.44],MAT.EMIS); cove(c,'z',0.452,1,7.42,12.18); cove(c,'x',12.02,-1,3.94,8.5,0.5); c.b(12.02,3.90,12.19,8.56,2.376,2.399,[0.93,0.92,0.90],MAT.PLAS);
    // curtains at the large SE window: sheer opened (gathered at both ends), and a gathered denser drape at the kitchen end
    { const cur=(m,z0,z1,wave,amp,col,mat)=>{ const n=Math.round((z1-z0)/wave*8), T=[[],[],[]]; for(let j=0;j<=n;j++){ const z=z0+(z1-z0)*j/n, a=Math.sin(j/8*6.2832)+0.35*Math.sin(j/8*2.1); [[0.015,1.1],[1.2,1.0],[2.376,0.8]].forEach(([y,k],i)=>T[i].push([12.115+amp*k*a,y,z+0.01*Math.sin(j*0.37)*(2-i)])); } surf(m,T,col,mat); };
      cur(c.g,4.22,4.62,0.07,0.034,[0.95,0.92,0.87],MAT.SHEER); cur(c.g,8.12,8.52,0.07,0.034,[0.95,0.92,0.87],MAT.SHEER); cur(c.m,3.92,4.24,0.075,0.032,[0.80,0.73,0.64],MAT.FABRIC); } // sheer open, parked at both ends (owner 2026-12-26)
    const ch=ctx('OG',0.0,'chem','chemG'); // fireplace (plan position), switch "Cheminée"
    ch.b(7.48,5.98,8.29,7.25,0,0.40,[0.07,0.07,0.07],MAT.BLACK);
    ch.glass(7.50,6.00,7.51,7.23,0.40,1.00); ch.glass(7.50,6.00,8.27,6.01,0.40,1.00); ch.glass(7.50,7.22,8.27,7.23,0.40,1.00);
    ch.b(8.20,5.98,8.29,7.25,0.40,1.00,[0.07,0.07,0.07],MAT.BLACK);
    ch.b(7.58,6.15,8.18,7.08,0.40,0.41,[0.15,0.13,0.12],MAT.PLAIN); fireBed(ch,7.64,6.26,8.08,6.96,0.41,false);
    ch.b(7.48,5.98,8.29,7.25,1.00,1.12,[0.07,0.07,0.07],MAT.BLACK); ch.b(7.63,6.33,8.14,6.90,1.12,2.40,[0.07,0.07,0.07],MAT.BLACK);
    { const q=solidBoxes.OG, n=q.length; c.solid(7.48,5.98,8.29,7.25); for(let i=n;i<q.length;i++) q[i].push('chem'); }
    // Dining: table and six chairs placed as on the plan (long side parallel to the SE window); look after the picture
    { const x0=9.80,x1=10.70,z0=5.02,z1=7.02,cx=10.25,cz=6.02, st=[0.88,0.83,0.75], run=[0.30,0.245,0.20];
      rbox(c.m,[8.62,0,4.35],[11.86,0.025,7.75],0.012,[0.84,0.79,0.72],MAT.FABRIC);
      rbox(c.m,[x0,0.71,z0],[x1,0.75,z1],0.012,st,MAT.TAJ); [[x0+0.06,z0+0.10],[x1-0.14,z0+0.10],[x0+0.06,z1-0.18],[x1-0.14,z1-0.18]].forEach(([x,z])=>c.b(x,z,x+0.08,z+0.08,0.02,0.71,C.black,MAT.BLACK)); c.solid(x0,z0,x1,z1);
      [5.50,6.54].forEach(z=>{ c.b(x0-0.004,z-0.17,x1+0.004,z+0.17,0.750,0.754,run,MAT.FABRIC); c.b(x0-0.006,z-0.17,x0-0.002,z+0.17,0.57,0.754,run,MAT.FABRIC); c.b(x1+0.002,z-0.17,x1+0.006,z+0.17,0.57,0.754,run,MAT.FABRIC); });
      [5.40,6.02,6.64].forEach((z,i)=>{ tubChair(c,x0-0.22,z,0.06*(i-1),[0.80,0.75,0.68]); tubChair(c,x1+0.22,z,Math.PI-0.05*(i-1),[0.80,0.75,0.68]); });
      lathe(c.m,cx,0.75,cz,[[0.05,0],[0.10,0.05],[0.115,0.11],[0.09,0.17],[0.05,0.20],[0.055,0.215],[0.045,0.21],[0.001,0.15]],[0.86,0.81,0.74],MAT.PLAIN,24); sprig(c.m,cx,0.95,cz,0.10,0.21,14,[0.20,0.32,0.13],0.08,33);
      for(let i=0;i<34;i++){ const f=(i+0.5)/34, ph=Math.acos(1-1.35*f), th=i*2.4; ball(c.m,cx+0.145*Math.sin(ph)*Math.cos(th),1.04+0.11*Math.cos(ph),cz+0.145*Math.sin(ph)*Math.sin(th),0.048,[0.96,0.92,0.83],MAT.PLAIN); }
      // brass lamp: ceiling bar, two rods, two offset light bars
      const B=C.brass, T=2.40; c.b(cx-0.035,cz-0.52,cx+0.035,cz+0.52,T-0.045,T-0.002,B,MAT.BRASS); c.b(cx-0.037,cz-0.50,cx+0.037,cz+0.50,T-0.012,T-0.006,[1.0,0.76,0.46],MAT.EMIS);
      [-0.42,0.42].forEach(q=>{ tube(c.m,[cx,1.80,cz+q],[cx,T-0.04,cz+q],0.007,0.007,C.black,MAT.BLACK,8); tube(c.m,[cx,1.50,cz+q],[cx,1.80,cz+q],0.028,0.028,B,MAT.BRASS,18); });
      [[0.045,1.55,-0.78,0.70],[-0.045,1.63,-0.46,0.62]].forEach(([o,y,a,e])=>{ tube(c.m,[cx+o,y,cz+a],[cx+o,y,cz+e],0.018,0.018,B,MAT.BRASS,14); c.b(cx+o-0.012,cz+a+0.02,cx+o+0.012,cz+e-0.02,y-0.0205,y-0.013,[1.0,0.80,0.54],MAT.EMIS); }); }
    // Sep. WC, after source/bad_gast/"Seamless White Wall Bathroom.png". Plan: 20 cm installation wall, WC at x 0.90, basin at x ~1.9, window W wall z 1.80-2.36
    // Light warm stone-look porcelain 120x120 on the installation wall + floor, other walls white; fluted walnut floating vanity, stone top, round vessel basin,
    // brushed bronze fittings, round backlit mirror, LED under the vanity, textured painting + paper holder on the W wall, recessed downlight. Sizes assumed.
    { const w=ctx('OG',0.0), X0=0.45, X1=2.48, Z0=0.44, ZV=0.64, Z1=2.58, st=[0.80,0.775,0.735], fl=[0.78,0.755,0.715], brz=[0.58,0.44,0.28], wh=[0.95,0.945,0.93];
      w.b(X0,Z0,X1,ZV,0,2.40,st,MAT.STONEG); w.b(X0,ZV,X1,Z1,0.003,0.006,fl,MAT.STONEG); w.solid(X0,Z0,X1,ZV); w.b(X0,2.44,X0+0.003,Z1,0.006,2.40,C.plaster,MAT.PLAS);
      // WC: wall-hung, rounded, white, with seat; brushed bronze flush plate
      const px=0.904, Dsh=(hw,len,y,z0)=>Array.from({length:28},(_,j)=>{ const t=j/28*6.2832, cs=Math.cos(t), sn=Math.sin(t), q=len-hw; return sn>0?[px+hw*cs,y,z0+q+hw*1.0*sn]:[px+hw*Math.sign(cs)*Math.pow(Math.abs(cs),0.35),y,z0+q*(1+Math.sign(sn)*Math.pow(Math.abs(sn),0.35))]; });
      surf(w.m,[Dsh(0.02,0.10,0.135,ZV),Dsh(0.11,0.36,0.14,ZV),Dsh(0.145,0.44,0.17,ZV),Dsh(0.168,0.50,0.24,ZV),Dsh(0.178,0.53,0.33,ZV),Dsh(0.18,0.54,0.395,ZV)],wh,MAT.PLAIN,true);
      surf(w.m,[Dsh(0.176,0.535,0.398,ZV+0.005),Dsh(0.183,0.542,0.403,ZV+0.005),Dsh(0.183,0.542,0.418,ZV+0.005),Dsh(0.172,0.53,0.427,ZV+0.005),Dsh(0.10,0.40,0.430,ZV+0.05),Dsh(0.01,0.25,0.431,ZV+0.1)],[0.97,0.965,0.95],MAT.PLAIN,true);
      w.b(px-0.125,ZV,px+0.125,ZV+0.008,1.00,1.16,brz,MAT.BRASS); rbox(w.m,[px-0.085,1.03,ZV+0.008],[px-0.004,1.13,ZV+0.012],0.004,[0.50,0.37,0.23],MAT.BRASS); rbox(w.m,[px+0.004,1.03,ZV+0.008],[px+0.085,1.13,ZV+0.012],0.004,[0.50,0.37,0.23],MAT.BRASS);
      w.solid(px-0.18,ZV,px+0.18,ZV+0.54);
      // floating vanity: fluted walnut front, light stone top, LED strip underneath washing floor and wall
      const a=1.36, b=2.47, f=ZV+0.50, y0=0.42, y1=0.76, t=0.84, wal=[0.44,0.29,0.18], NF=46, PF=8;
      w.b(a,ZV,b,f-0.016,y0,y1,wal,MAT.WAL);
      { const row=y=>Array.from({length:NF*PF+1},(_,i)=>{ const u=(i%PF)/PF; return [a+(b-a)*i/(NF*PF),y,f-0.016+0.014*Math.sqrt(Math.sin(Math.PI*u))]; }); surf(w.m,[row(y1),row(y0)],wal,MAT.WAL,false); }
      w.b(a-0.004,ZV,b,f+0.004,y1,t,[0.89,0.86,0.81],MAT.PLAIN); w.solid(a,ZV,b,f+0.004);
      w.b(a+0.03,f-0.075,b-0.03,f-0.055,y0-0.006,y0,[1.0,0.80,0.54],MAT.EMIS);
      w.g.quad([a-0.25,0.007,ZV],[b,0.007,ZV],[b,0.007,f+0.75],[a-0.25,0.007,f+0.75],[f-0.065,2,0.9],MAT.GLOWL);
      w.g.quad([a-0.25,0.0,ZV+0.004],[b,0.0,ZV+0.004],[b,y0,ZV+0.004],[a-0.25,y0,ZV+0.004],[y0,0,0.5],MAT.GLOWL);
      // round vessel basin (white, matt), bronze drain, tall brushed bronze mixer standing back right
      const bx=1.95, bzc=ZV+0.26;
      lathe(w.m,bx,t,bzc,[[0.001,0],[0.16,0],[0.195,0.012],[0.208,0.05],[0.21,0.13],[0.205,0.14],[0.195,0.138],[0.19,0.12],[0.175,0.035],[0.12,0.022],[0.001,0.02]],[0.93,0.915,0.89],MAT.PLAIN,40);
      w.cyl(bx,bzc,0.022,t+0.021,t+0.024,brz,MAT.BRASS,16);
      { const fx=2.29, fz=ZV+0.12, top=1.09, sx=2.09; w.cyl(fx,fz,0.026,t,t+0.012,brz,MAT.BRASS,18); tube(w.m,[fx,t,fz],[fx,top,fz],0.016,0.016,brz,MAT.BRASS,16);
        tube(w.m,[fx,top-0.012,fz],[sx+0.012,top-0.012,fz+0.06],0.012,0.012,brz,MAT.BRASS,14); tube(w.m,[sx+0.012,top-0.012,fz+0.06],[sx,top-0.05,fz+0.065],0.012,0.011,brz,MAT.BRASS,14);
        tube(w.m,[fx,t+0.20,fz],[fx+0.07,t+0.23,fz+0.01],0.006,0.005,brz,MAT.BRASS,8); }
      // round backlit mirror above the basin
      { const cx=1.98, cy=1.62, Rm=0.42, n=56, z=ZV+0.035, ci=(R,zz)=>Array.from({length:n},(_,i)=>[cx+R*Math.cos(i/n*6.2832),cy+R*Math.sin(i/n*6.2832),zz]), A=ci(Rm,z), E=ci(Rm,z-0.006), H0=ci(Rm-0.03,ZV+0.004), H1=ci(Rm-0.03,z-0.006);
        for(let i=0;i<n;i++){ const j=(i+1)%n; w.m.tri([cx,cy,z],A[i],A[j],[0.52,0.55,0.56],MAT.MIRROR); w.m.quad(E[i],E[j],A[j],A[i],[0.16,0.14,0.12],MAT.BLACK); w.m.tri([cx,cy,z-0.006],E[i],E[j],[0.2,0.2,0.2],MAT.BLACK); w.m.quad(H0[i],H0[j],H1[j],H1[i],[1.0,0.80,0.54],MAT.EMIS); }
        w.g.quad([cx-0.9,cy-0.85,ZV+0.003],[X1,cy-0.85,ZV+0.003],[X1,cy+0.75,ZV+0.003],[cx-0.9,cy+0.75,ZV+0.003],[cx,cy,Rm],MAT.HALO); }
      // bronze hook with olive towel between WC and vanity
      { const hx=1.245; tube(w.m,[hx,1.24,ZV],[hx,1.24,ZV+0.05],0.008,0.008,brz,MAT.BRASS,10); w.cyl(hx,ZV+0.004,0.02,1.225,1.255,brz,MAT.BRASS,14);
        rbox(w.m,[hx-0.075,0.86,ZV+0.022],[hx+0.075,1.235,ZV+0.062],0.012,[0.33,0.35,0.22],MAT.FABRIC,{puff:0.005}); }
      // olive vase with a dry branch, amber soap bottle
      { lathe(w.m,1.52,t,ZV+0.15,[[0.001,0],[0.05,0.004],[0.075,0.035],[0.082,0.075],[0.07,0.12],[0.04,0.15],[0.022,0.16],[0.024,0.178],[0.018,0.178],[0.001,0.17]],[0.36,0.38,0.26],MAT.PLAIN,22);
        sprig(w.m,1.52,t+0.17,ZV+0.15,0.38,0.15,8,[0.70,0.55,0.32],0.022,77);
        const sx=1.665, sz=ZV+0.10, y=t; lathe(w.m,sx,y,sz,[[0.030,0],[0.033,0.004],[0.033,0.105],[0.012,0.125],[0.012,0.145],[0.001,0.146]],[0.30,0.15,0.05],MAT.GLOSS,16);
        w.b(sx-0.004,sz-0.004,sx+0.004,sz+0.004,y+0.145,y+0.175,C.black,MAT.BLACK); w.b(sx-0.005,sz-0.005,sx+0.005,sz+0.04,y+0.170,y+0.180,C.black,MAT.BLACK); }
      // W wall: textured painting (bronze frame) above a bronze paper holder
      { const za=0.92, zb=1.52, ya=1.05, yb=2.00, fr=0.02; w.b(X0+0.004,za,X0+0.032,zb,ya,yb,[zb,ya,0],MAT.ARTW);
        w.b(X0,za-fr,X0+0.036,za,ya-fr,yb+fr,brz,MAT.BRASS); w.b(X0,zb,X0+0.036,zb+fr,ya-fr,yb+fr,brz,MAT.BRASS); w.b(X0,za,X0+0.036,zb,ya-fr,ya,brz,MAT.BRASS); w.b(X0,za,X0+0.036,zb,yb,yb+fr,brz,MAT.BRASS); }
      { const y=0.72, zr=1.17; tube(w.m,[X0,y,zr],[X0+0.012,y,zr],0.024,0.024,brz,MAT.BRASS,16); tube(w.m,[X0+0.012,y,zr],[X0+0.075,y,zr],0.008,0.008,brz,MAT.BRASS,10);
        tube(w.m,[X0+0.075,y,zr],[X0+0.075,y,zr-0.12],0.006,0.006,brz,MAT.BRASS,10); tube(w.m,[X0+0.075,y,zr-0.11],[X0+0.075,y,zr-0.005],0.055,0.055,[0.97,0.96,0.94],MAT.PLAIN,20); }
      // recessed downlight
      w.cyl(1.40,1.55,0.05,2.392,2.40,[0.20,0.20,0.20],MAT.PLAIN,20); w.cyl(1.40,1.55,0.036,2.388,2.393,[1.0,0.86,0.66],MAT.EMIS,20); }
    // Gang: wardrobe niche (Gard. per plan)
    wardrobe(ctx('OG',0.0),0.52,2.80,2.40,3.35,2.30,'s',[0.78,0.75,0.71]);
  }
  // ================= DG — bedrooms (+2.82) =================
  {
    const c=ctx('DG',2.82);
    // Zimmer 1 = office (owner 2026-12-26, "male look"): black desk in front of the larger west window (sitter looks out), black leather chair;
    // anthracite wardrobe with glass doors on the opposite (east) wall; cognac lounge chair + floor lamp under the north window; charcoal rug (proposals)
    rbox(c.m,[0.95,c.ffl+0.004,0.95],[3.45,c.ffl+0.014,3.05],0.004,[0.23,0.23,0.24],MAT.FABRIC);
    desk(c,0.53,1.17,1.33,2.97,'w',[0.055,0.055,0.06],MAT.BLACK,[0.04,0.04,0.045],{books:[[0.60,-0.12,3]]});
    officeChair(c,1.78,2.07,'w');
    glassWardrobe(c,3.98,0.55,4.58,3.30,2.30,'w');
    loungeChair(c,3.10,1.05,2.4); floorLamp(c,2.55,0.75);
    // Zimmer 2 (master): bed head west, walnut headboard panel, TV an Wand (documented label)
    c.b(8.28,5.30,8.40,7.90,0,1.20,C.walnut,MAT.WAL);
    bed(c,8.48,5.70,10.58,7.50,'w',C.walnut,{baseMat:MAT.WAL}); nightstand(c,8.45,5.20,8.95,5.62); nightstand(c,8.45,7.58,8.95,8.00);
    tv(c,12.06,4.45,12.11,5.65,1.0,1.70); rug(c,9.0,5.3,11.2,7.9,[0.60,0.56,0.50]);
    curtains(c,'z',8.49,8.78,11.72,true); curtains(c,'x',12.11,5.70,7.90,true); // Zimmer 2: S balcony door, E window (proposal)
    curtains(c,'z',8.49,4.48,7.78,false); // Zimmer 3: parked at the sides, desk in front of the door
    // Ankleide: wardrobes both sides (smoked walnut)
    wardrobe(c,6.80,0.55,7.40,3.90,2.30,'e'); wardrobe(c,8.76,0.55,9.34,3.90,2.30,'w'); box(c,7.80,1.70,8.36,2.50,0,0.45,C.fabricD,MAT.FABRIC,true);
    // Zimmer 3 = office (owner 2026-12-26): white desk + screen in front of the balcony door (looks to the valley; x 6.5-7.44 stays free),
    // sofa in the OG living-room green on the opposite (north) wall; light rug (proposal)
    rbox(c.m,[5.75,c.ffl+0.004,6.45],[7.50,c.ffl+0.014,7.35],0.004,[0.80,0.76,0.69],MAT.FABRIC);
    desk(c,4.92,7.84,6.42,8.50,'s',[0.94,0.94,0.93],MAT.PLAIN,[0.92,0.92,0.91],{screen:[0.90,0.90,0.89],lampCol:[0.92,0.92,0.91],books:[[-0.50,-0.10,2]]});
    officeChair(c,5.67,7.36,'s',[0.80,0.77,0.72]);
    sofa(c,5.68,5.43,7.58,6.33,'s',[0.19,0.315,0.215],{pillow:[0.80,0.74,0.65],pillow2:[0.76,0.69,0.59]});
    // Du/WC — per owner sketch (bad_mario/grundriss_bad_mario.png, = DG plan): room x 4.70-6.60, z 0.44-3.65. Shower across the N end, glass at z 1.36 starting
    // from the EAST wall (fixed panel x 5.43-6.60 + hinged door x 4.78-5.41, bronze tint per dusche_bad_mario.jpeg); WC + two basins on the east wall.
    // Floor + walls: dark slate-look ceramic 120×60 (platte_bad_mario.jpeg); basins black granite on a live-edge wood top (sink_bad_mario.jpeg);
    // backlit two-door cabinet mirror (bad_haupt/spiegel.jpeg), limited to the 1.21 m vanity length (product 141.5 cm would not fit beside the WC).
    const b=ctx('DG',2.82);
    { const X0=4.70, X1=6.60, Z0=0.44, Z1=3.65, H=2.35, t=0.012, sl=[0.27,0.26,0.25], gr=[0.16,0.16,0.17], bz=[0.45,0.33,0.24];
      const tile=(x0,z0,x1,z1,y0,y1)=>b.b(x0,z0,x1,z1,y0,y1,sl,MAT.SLATE);
      tile(X0,Z0,X1,Z1,0.003,0.006); // floor
      tile(X0,Z0,X0+t,Z1,0,H); tile(X1-t,Z0,X1,Z1,0,H); // W, E walls
      tile(5.61,Z0,X1,Z0+t,0,H); tile(4.80,Z0,5.61,Z0+t,0,0.90); tile(4.80,Z0,5.61,Z0+t,2.03,H); tile(X0,Z0,4.80,Z0+t,0,H); // N wall around window dg-2 (sill 0.90, head 2.03)
      tile(X0,Z1-t,4.91,Z1,0,H); tile(5.79,Z1-t,X1,Z1,0,H); tile(4.91,Z1-t,5.79,Z1,2.0,H); // S wall around door 80/2.00
      // shower: black linear drain along the N wall, wall-arm rain head + concealed mixer (matt black)
      b.b(4.85,Z0+0.08,6.45,Z0+0.14,0.006,0.009,C.black,MAT.BLACK);
      b.b(5.69,Z0,5.71,Z0+0.42,2.14,2.16,C.black,MAT.BLACK); b.cyl(5.70,Z0+0.45,0.15,2.10,2.13,C.black,MAT.BLACK,24);
      b.cyl(X1-0.02,0.95,0.035,1.05,1.15,C.black,MAT.BLACK,14); b.b(X1-0.10,0.94,X1-0.02,0.96,1.09,1.11,C.black,MAT.BLACK);
      // glass: fixed panel from the east wall + hinged door (closed), bronze tint, slim black profiles, stabiliser bar to the east wall
      b.g.box(5.43,2.82,1.35,X1,2.82+2.0,1.37,bz,MAT.GLASS); b.g.box(4.78,2.82,1.35,5.41,2.82+2.0,1.37,bz,MAT.GLASS);
      b.b(X1-0.02,1.345,X1,1.375,0,2.0,C.black,MAT.BLACK); b.b(4.70,1.345,4.78,1.375,0,2.0,C.black,MAT.BLACK);
      [0.25,1.75].forEach(y=>b.b(4.78,1.34,4.83,1.38,y,y+0.08,C.black,MAT.BLACK)); b.b(5.36,1.37,5.38,1.40,0.95,1.25,C.black,MAT.BLACK);
      b.b(6.0,1.355,X1,1.365,1.99,2.01,C.black,MAT.BLACK); b.solid(4.70,1.34,X1,1.38);
      // WC (wall-hung, matt black) on the east wall
      wc(b,X1,1.825,'w');
      // vanity on the east wall, z 2.27-3.48: floating matt black drawer unit, live-edge wood top, two square black-granite vessel basins, wall-mounted black taps
      const vz0=2.27, vz1=3.48, vx0=X1-0.50, wood=[0.62,0.49,0.36];
      b.b(vx0+0.04,vz0+0.03,X1,vz1-0.03,0.36,0.74,[0.09,0.09,0.10],MAT.BLACK);
      b.b(vx0+0.035,vz0+0.08,vx0+0.04,vz1-0.08,0.66,0.68,[0.03,0.03,0.03],MAT.BLACK); // grip groove
      b.b(vx0,vz0,X1,vz1,0.74,0.80,wood,MAT.WAL); b.b(vx0-0.012,vz0+0.05,vx0,vz1-0.05,0.745,0.795,[0.52,0.38,0.25],MAT.WAL); // live edge
      [2.575,3.175].forEach(z=>{ const bx0=vx0+0.06, bx1=X1-0.04;
        b.b(bx0,z-0.21,bx1,z+0.21,0.80,0.92,gr,MAT.GRANB); b.b(bx0+0.04,z-0.17,bx1-0.04,z+0.17,0.9205,0.9225,[0.09,0.09,0.10],MAT.GRANB);
        b.cyl((bx0+bx1)/2,z,0.03,0.9225,0.925,[0.70,0.70,0.70],MAT.BRASS,14);
        b.cyl(X1-0.005,z,0.035,1.08,1.10,C.black,MAT.BLACK,14); b.b(X1-0.20,z-0.012,X1,z+0.012,1.075,1.10,C.black,MAT.BLACK); b.b(X1-0.20,z-0.012,X1-0.18,z+0.012,1.03,1.075,C.black,MAT.BLACK);
        b.cyl(X1-0.005,z+0.13,0.035,1.08,1.10,C.black,MAT.BLACK,14); b.b(X1-0.06,z+0.12,X1-0.01,z+0.14,1.00,1.10,C.black,MAT.BLACK); });
      b.solid(vx0,vz0,X1,vz1);
      bigMirror(b,'e',X1,vz0+0.01,null,vz1-0.01,1.62,0.715);
      // towel rail on the west wall (plan)
      b.b(X0+0.06,2.81,X0+0.08,3.40,1.20,1.22,C.black,MAT.BLACK); [2.83,3.38].forEach(z=>b.b(X0,z-0.01,X0+0.08,z+0.01,1.20,1.22,C.black,MAT.BLACK));
    }
    // Bad/Du/WC (Hauptbad, en-suite) — re-checked against the DG plan: WC top-left on the west wall, walk-in shower top (1.58 m glass wall per plan),
    // double vanity + one big backlit mirror on the west wall further south, freestanding rounded tub against the east wall, N + E windows kept clear.
    // Colours/fixtures per owner refs: light beige stone walls (bad_haupt/bad.jpg), rounded tub + chrome wall-set (bad_haupt/badewanne.jpeg), backlit cabinet mirror (bad_haupt/spiegel.jpeg)
    { const warmStone=[0.85,0.80,0.72], chrome=[0.74,0.76,0.78], h=2.35, white=[0.95,0.95,0.94];
      // wall cladding, leaving the N window (x 11.24-11.94) and E window (z 2.4-4.06) and the S doorway (x 10.25-11.14) clear
      [[9.6,0.5,11.24,0.52],[11.94,0.5,12.15,0.52], [9.6,4.13,10.25,4.15],[11.14,4.13,12.15,4.15],
       [9.58,0.5,9.6,4.15], [12.15,0.5,12.17,2.4],[12.15,4.06,12.17,4.15]].forEach(([a,c0,d,c1])=>travWall(b,a,c0,d,c1,h,warmStone));
      shower(b,9.6,0.5,11.18,1.35,['n','w'],[9.6,1.34,11.18,1.36],warmStone); // 1.58 m glass wall (x 9.6-11.18) per plan
      wc(b,9.6,1.88,'e',white,MAT.PLAIN);
      vanity(b,9.6,2.75,10.06,3.85,'w',2,true); bigMirror(b,'w',9.6,2.80,null,3.80,1.60,0.80);
      roundTub(b,11.35,2.55,12.15,4.10);
      // chrome wall-set above the tub (thermostat + diverter + handheld shower on a holder), ref. badewanne.jpeg — round escutcheon plates so the fittings read as wall-mounted
      [[2.95,0.90],[3.15,0.90]].forEach(([zz,yy])=>b.cyl(12.14,zz,0.045,yy-0.006,yy+0.006,chrome,MAT.BRASS,16));
      b.cyl(12.10,2.95,0.022,0.90,1.22,chrome,MAT.BRASS,12); b.b(12.08,2.93,12.12,2.97,0.90,0.92,chrome,MAT.BRASS); // thermostat body + lever
      b.cyl(12.10,3.15,0.022,0.90,1.10,chrome,MAT.BRASS,12); // diverter
      b.cyl(12.14,3.30,0.045,1.24,1.24+0.012,chrome,MAT.BRASS,16); b.cyl(12.10,3.30,0.018,1.24,1.58,chrome,MAT.BRASS,10); b.cyl(12.10,3.30,0.05,1.58,1.61,chrome,MAT.BRASS,14); b.cyl(12.10,3.30,0.028,0.95,1.05,chrome,MAT.BRASS,10); // riser bar + handheld shower resting in its holder
    }
  }
  // ================= EG — rental unit (−2.75) =================
  {
    const c=ctx('EG',-2.75), fr=[0.78,0.75,0.71];
    // galley: KMDA 7676-1 FL BlackPerfection, H 7860-60 BP, KFN 7844 C, G 27658
    c.b(11.52,0.60,12.12,3.60,0,0.08,[0.2,0.2,0.2],MAT.BLACK); c.b(11.52,0.60,12.12,3.60,0.08,0.88,fr,MAT.FRONT);
    c.b(11.50,0.60,12.12,3.60,0.88,0.92,C.taj,MAT.TAJ); c.b(12.10,0.60,12.12,2.50,0.92,1.50,C.taj,MAT.TAJ);
    c.b(11.55,1.80,12.07,2.60,0.921,0.924,[0.04,0.04,0.045],MAT.GLOSS); c.b(11.79,1.85,11.83,2.55,0.924,0.926,[0.18,0.18,0.18],MAT.BLACK);
    c.b(11.62,2.95,12.02,3.40,0.921,0.924,[0.55,0.42,0.24],MAT.BRASS); c.cyl(12.02,3.18,0.022,0.92,1.25,C.brass,MAT.BRASS,10);
    c.b(11.77,0.60,12.12,2.45,1.52,2.20,C.walnut,MAT.WAL); c.b(11.76,0.62,11.77,2.43,1.51,1.52,EMI,MAT.EMIS);
    c.solid(11.50,0.60,12.12,3.60);
    c.b(9.76,0.60,10.36,2.40,0.08,2.35,fr,MAT.FRONT); c.b(9.76,0.60,10.36,2.40,0,0.08,[0.2,0.2,0.2],MAT.BLACK);
    c.b(10.36,1.25,10.38,1.81,0.90,1.50,[0.07,0.07,0.08],MAT.GLOSS); c.b(10.36,0.62,10.365,1.20,0.1,2.3,[0.60,0.58,0.55],MAT.PLAIN);
    c.solid(9.76,0.60,10.36,2.40);
    table(c,10.60,4.20,11.80,5.00,0.75); chair(c,10.9,3.9,'s'); chair(c,11.5,3.9,'s'); chair(c,10.9,5.3,'n'); chair(c,11.5,5.3,'n');
    pendant(c,11.2,4.6,1.55);
    rug(c,8.9,5.4,10.9,7.8); sofa(c,8.35,5.50,9.25,7.65,'e',[0.72,0.69,0.64]); box(c,9.55,6.15,10.25,7.0,0,0.36,C.walnut,MAT.WAL,true);
    box(c,11.62,5.85,12.10,7.15,0,0.50,C.walnut,MAT.WAL,true); tv(c,11.84,6.0,11.88,7.0,0.62,1.20);
    curtains(c,'z',8.49,8.40,12.10,true); // living: S window door (proposal)
    // Zimmer
    curtains(c,'z',8.49,4.48,7.80,false);
    bed(c,4.12,5.10,6.12,6.70,'w'); nightstand(c,4.10,4.72,4.50,5.05); nightstand(c,4.10,6.76,4.50,7.16);
    wardrobe(c,7.46,4.95,8.06,6.90,2.25,'w',[0.78,0.75,0.71]); table(c,6.5,7.85,7.4,8.45,0.75); chair(c,6.95,7.55,'s');
    // Du/WC
    shower(c,7.98,0.48,9.74,1.48,['n','w','e'],[7.98,1.47,9.0,1.49]); vanity(c,7.98,1.70,8.43,2.60,'w',1); wc(c,9.74,2.25,'w');
    // Waschen / Techn.
    c.b(7.12,0.52,7.72,1.12,0,0.85,[0.94,0.94,0.93],MAT.PLAIN); c.b(7.12,0.52,7.72,1.12,0.86,1.71,[0.94,0.94,0.93],MAT.PLAIN); c.cyl(7.42,1.13,0.16,0.3,0.55,[0.2,0.2,0.22],MAT.BLACK,16); c.solid(7.12,0.52,7.72,1.12);
    c.b(0.60,0.60,1.30,1.30,0,1.90,[0.93,0.93,0.92],MAT.PLAIN); c.b(1.45,0.55,2.05,1.15,0,1.85,[0.93,0.93,0.92],MAT.PLAIN); c.b(2.4,0.50,3.4,0.62,1.0,1.8,[0.85,0.85,0.84],MAT.PLAIN);
    c.solid(0.6,0.55,2.05,1.3);
  }
  // ================= UG =================
  {
    const g=ctx('UG',-5.75);
    // GIM: dark matt walls, mirror wall, power rack + barbell, bench, dumbbells, kettlebells, treadmill (choice and positions assumed)
    const F=-5.75, d=[0.36,0.36,0.37], bk=[0.09,0.09,0.095], rub=[0.07,0.07,0.075], cr=[0.72,0.72,0.73], gr=[0.30,0.30,0.31], H=2.594;
    const T=(a,b,r,col,mat,seg)=>tube(g.m,[a[0],F+a[1],a[2]],[b[0],F+b[1],b[2]],r,r,col,mat,seg);
    g.b(8.18,4.63,12.25,4.645,0,H,d,MAT.CONC); g.b(8.18,8.715,12.25,8.73,0,H,d,MAT.CONC); g.b(8.18,5.80,8.195,8.73,0,H,d,MAT.CONC); g.b(8.18,4.78,8.195,5.80,2.02,H,d,MAT.CONC); g.b(8.18,4.63,8.195,4.78,0,H,d,MAT.CONC);
    g.b(12.235,4.63,12.25,6.95,0,H,d,MAT.CONC); g.b(12.235,7.71,12.25,8.73,0,H,d,MAT.CONC); g.b(12.235,6.95,12.25,7.71,0,1.20,d,MAT.CONC); g.b(12.235,6.95,12.25,7.71,2.20,H,d,MAT.CONC);
    g.b(9.35,4.645,12.05,4.655,0.28,2.22,bk,MAT.BLACK); g.b(9.37,4.655,12.03,4.66,0.30,2.20,[0.52,0.55,0.56],MAT.MIRROR);
    cove(g,'z',4.647,1,8.20,12.23); cove(g,'x',8.197,1,4.65,8.71); cove(g,'z',8.713,-1,8.20,12.23);
    { // power rack 1.17 x 1.27 x 2.25, barbell 2.20 m on the hooks
      const xa=10.35, xb=11.45, za=7.35, zb=8.55, p=0.035, h=2.25, xm=(xa+xb)/2, by=1.12, bz=za-0.075;
      for(const x of [xa,xb]){ for(const z of [za,zb]){ g.b(x-p,z-p,x+p,z+p,0,h,bk,MAT.BLACK); for(let y=0.30;y<2.1;y+=0.10) g.b(x-0.011,z-p-0.0008,x+0.011,z-p,y,y+0.022,[0.42,0.42,0.43],MAT.PLAIN); }
        g.b(x-p,za,x+p,zb,0,0.07,bk,MAT.BLACK); g.b(x-p,za,x+p,zb,h-0.07,h,bk,MAT.BLACK);
        g.b(x-0.025,za,x+0.025,zb,0.70,0.76,gr,MAT.BLACK);                                                       // safety bars
        g.b(x-0.03,za-0.13,x+0.03,za-p,by-0.055,by-0.027,bk,MAT.BLACK); g.b(x-0.03,za-0.13,x+0.03,za-0.115,by-0.055,by+0.02,bk,MAT.BLACK); } // hooks
      g.b(xa,zb-p,xb,zb+p,0,0.07,bk,MAT.BLACK); g.b(xa,zb-p,xb,zb+p,h-0.07,h,bk,MAT.BLACK); g.b(xa,zb-p,xb,zb+p,1.30,1.36,bk,MAT.BLACK);
      T([xa,h-0.06,za],[xb,h-0.06,za],0.017,cr,MAT.BRASS,12);                                                    // pull-up bar
      T([xm-0.665,by,bz],[xm+0.665,by,bz],0.014,cr,MAT.BRASS,10);
      const disc=(x0,x1,y,z,r)=>{ T([x0,y,z],[x1,y,z],r,rub,MAT.BLACK,28); T([x0-0.002,y,z],[x1+0.002,y,z],r*0.62,[0.13,0.13,0.135],MAT.BLACK,24); T([x0-0.004,y,z],[x1+0.004,y,z],0.045,cr,MAT.BRASS,16); };
      for(const s of [-1,1]){ const X=v=>xm+s*v; T([X(0.655),by,bz],[X(1.10),by,bz],0.025,cr,MAT.BRASS,12); T([X(0.645),by,bz],[X(0.665),by,bz],0.038,cr,MAT.BRASS,14);
        disc(Math.min(X(0.67),X(0.73)),Math.max(X(0.67),X(0.73)),by,bz,0.225); disc(Math.min(X(0.738),X(0.783)),Math.max(X(0.738),X(0.783)),by,bz,0.18); T([X(0.79),by,bz],[X(0.815),by,bz],0.036,gr,MAT.BLACK,12);
        const xp=xm+s*0.55; [[0.45,0.225,0.06],[0.98,0.18,0.045]].forEach(([y,r,w])=>{ T([xp+s*p,y,zb-0.05],[xp+s*0.27,y,zb-0.05],0.022,cr,MAT.BRASS,10); for(let i=0;i<2;i++){ const a=xp+s*(0.06+i*(w+0.012)), b=a+s*w; disc(Math.min(a,b),Math.max(a,b),y,zb-0.09,r); } }); }
      g.solid(xa-0.3,za-0.05,xb+0.3,8.7); g.solid(xm-1.12,bz-0.06,xm+1.12,bz+0.06);
      // flat bench
      const L0=[0.12,0.12,0.125]; rbox(g.m,[xm-0.14,F+0.375,6.22],[xm+0.14,F+0.445,6.55],0.025,L0,MAT.BLACK); rbox(g.m,[xm-0.14,F+0.375,6.57],[xm+0.14,F+0.445,7.50],0.025,L0,MAT.BLACK);
      g.b(xm-0.03,6.30,xm+0.03,7.42,0.31,0.375,gr,MAT.BLACK); for(const z of [6.36,7.36]){ g.b(xm-0.03,z-0.03,xm+0.03,z+0.03,0.03,0.32,gr,MAT.BLACK); g.b(xm-0.22,z-0.03,xm+0.22,z+0.03,0.005,0.045,gr,MAT.BLACK); }
      g.solid(xm-0.2,6.2,xm+0.2,7.5);
    }
    { // two-tier dumbbell rack under the mirror
      const x0=10.05, x1=11.95;
      for(const x of [x0+0.05,x1-0.05]){ T([x,0,5.22],[x,0.98,4.80],0.028,bk,MAT.BLACK,8); g.b(x-0.03,4.72,x+0.03,5.30,0,0.04,bk,MAT.BLACK); T([x,0.03,4.76],[x,0.80,4.80],0.022,bk,MAT.BLACK,8); }
      [[0.40,5.08,0.072],[0.76,4.90,0.055]].forEach(([y,z,r],t)=>{ for(const s of [-1,1]) g.b(x0,z+s*0.085-0.02,x1,z+s*0.085+0.02,y+(s>0?-0.02:0),y+(s>0?0.0:0.02),bk,MAT.BLACK);
        for(let i=0;i<10;i++){ const x=x0+0.12+i*0.184, R=r*(0.78+0.028*(9-i)), cy=y+0.012+R*0.9; T([x,cy,z-0.07],[x,cy,z+0.07],0.015,cr,MAT.BRASS,8);
          for(const s of [-1,1]){ T([x,cy,z+s*0.062],[x,cy,z+s*(0.11+R*0.55)],R,rub,MAT.BLACK,6); T([x,cy,z+s*(0.109+R*0.55)],[x,cy,z+s*(0.112+R*0.55)],R*0.5,[0.55,0.55,0.56],MAT.BRASS,12); } } });
      g.solid(x0,4.66,x1,5.30);
    }
    [[5.62,0.078],[5.88,0.088],[6.16,0.098],[6.46,0.108]].forEach(([z,r],k)=>{ // kettlebells
      const x=12.02, col=[[0.42,0.34,0.16],[0.16,0.26,0.34],[0.20,0.30,0.22],[0.10,0.10,0.105]][k]; lathe(g.m,x,F,z,[[0.001,0.002],[r*0.62,0.002],[r*0.92,r*0.45],[r,r*0.95],[r*0.90,r*1.45],[r*0.55,r*1.80],[0.001,r*1.92]],bk,MAT.BLACK,18);
      const P=[]; for(let i=0;i<=8;i++){ const a=-0.35+i/8*(Math.PI+0.70); P.push([x,r*2.35+r*0.62*Math.sin(a),z+r*0.72*Math.cos(a)]); } for(let i=0;i<8;i++) T(P[i],P[i+1],0.015,i===0||i===7?col:gr,MAT.BLACK,8); });
    g.solid(11.90,5.52,12.2,6.58);
    { // treadmill facing the mirror wall
      const xa=8.40, xb=9.14, xm=(xa+xb)/2, k=[0.11,0.11,0.115];
      rbox(g.m,[xa,F+0.05,6.62],[xb,F+0.17,8.22],0.03,k,MAT.BLACK); g.b(xm-0.25,6.95,xm+0.25,8.20,0.171,0.178,[0.045,0.045,0.05],MAT.RUB);
      for(const s of [-1,1]){ const x=xm+s*0.31; g.b(x-0.045,6.95,x+0.045,8.18,0.170,0.182,[0.36,0.36,0.37],MAT.BRASS); T([x,0.14,6.78],[x,1.16,6.58],0.032,k,MAT.BLACK,10); T([x,1.06,6.62],[x,0.98,7.18],0.020,gr,MAT.BLACK,10); }
      rbox(g.m,[xa+0.03,F+0.12,6.42],[xb-0.03,F+0.28,6.98],0.05,k,MAT.BLACK);
      const tilt=(p,n)=>{ const a=-0.45, c=Math.cos(a), s=Math.sin(a), oy=n?0:F+1.22, oz=n?0:6.56, y=p[1]-oy, z=p[2]-oz; return [p[0],oy+y*c-z*s,oz+y*s+z*c]; };
      rbox(g.m,[xm-0.36,F+1.08,6.52],[xm+0.36,F+1.42,6.57],0.015,k,MAT.BLACK,{xf:tilt}); rbox(g.m,[xm-0.27,F+1.15,6.565],[xm+0.27,F+1.39,6.575],0.003,[0.05,0.06,0.08],MAT.GLOSS,{xf:tilt});
      T([xm-0.31,1.06,6.62],[xm+0.31,1.06,6.62],0.018,gr,MAT.BLACK,10); for(const z of [6.72,8.12]) for(const x of [xa+0.06,xb-0.06]) g.b(x-0.03,z-0.03,x+0.03,z+0.03,0,0.06,rub,MAT.BLACK);
      g.solid(xa,6.42,xb,8.22);
    }
    rbox(g.m,[8.95,F+0.003,5.50],[10.75,F+0.015,6.10],0.005,[0.30,0.36,0.32],MAT.FABRIC); lathe(g.m,9.50,F+0.31,8.36,Array.from({length:15},(_,i)=>[Math.max(1e-4,0.31*Math.sin(i/14*Math.PI)),-0.31*Math.cos(i/14*Math.PI)]),[0.46,0.45,0.43],MAT.PLAIN,32); g.solid(9.22,8.08,9.78,8.7); // mat, gym ball
    // Keller: sanitary distribution on the W wall (plan), steel shelving on the S wall and a wine rack on the E wall (assumed); the way between the two doors stays free
    { const k=ctx('UG',-5.75), P=(a,b,r,col,mat,seg)=>tube(k.m,[a[0],F+a[1],a[2]],[b[0],F+b[1],b[2]],r,r,col,mat||MAT.BRASS,seg||8), cu=[0.66,0.44,0.32], st=[0.66,0.67,0.68];
      k.b(4.45,6.25,4.47,7.55,0.75,1.75,[0.88,0.88,0.87],MAT.PLAIN);
      P([4.55,0,6.36],[4.55,2.59,6.36],0.022,st); P([4.55,1.50,6.36],[4.55,1.50,7.48],0.020,st); P([4.55,1.12,6.50],[4.55,1.12,7.48],0.020,cu);
      for(let i=0;i<5;i++){ const z=6.62+i*0.19; P([4.55,1.50,z],[4.55,2.59,z],0.011,st); P([4.55,1.12,z+0.07],[4.55,0,z+0.07],0.011,cu); P([4.55,1.60,z],[4.60,1.60,z],0.010,st); P([4.60,1.60,z],[4.615,1.60,z],0.026,[0.16,0.30,0.52],MAT.PLAIN,10); P([4.55,1.02,z+0.07],[4.60,1.02,z+0.07],0.010,cu); P([4.60,1.02,z+0.07],[4.615,1.02,z+0.07],0.026,[0.62,0.14,0.12],MAT.PLAIN,10); }
      P([4.55,0.92,6.36],[4.55,1.02,6.36],0.045,[0.75,0.60,0.34],MAT.BRASS,12); P([4.55,0.97,6.36],[4.62,0.97,6.36],0.042,[0.92,0.92,0.91],MAT.PLAIN,14); lathe(k.m,4.55,F+0.48,6.36,[[0.001,0],[0.04,0.01],[0.045,0.2],[0.05,0.22]],[0.70,0.78,0.82],MAT.PLAIN,12);
      k.solid(4.45,6.25,4.64,7.55);
      const X0=4.95, W=0.95, n=3, z0=8.17, z1=8.60, Y=[0.10,0.58,1.06,1.54,2.02], wd=[0.64,0.53,0.39];
      for(let i=0;i<=n;i++) for(const z of [z0,z1-0.035]) k.b(X0+i*W-0.018,z,X0+i*W+0.018,z+0.035,0,2.10,[0.40,0.41,0.42],MAT.BRASS);
      for(const y of Y){ k.b(X0,z0+0.005,X0+n*W,z1-0.005,y-0.018,y,wd,MAT.WALH); for(const z of [z0,z1-0.012]) k.b(X0,z,X0+n*W,z+0.012,y-0.045,y+0.004,[0.40,0.41,0.42],MAT.BRASS); }
      const crate=(x,y,w,h,col)=>{ k.b(x,z0+0.04,x+w,z1-0.04,y,y+h,col,MAT.PLAIN); k.b(x-0.008,z0+0.032,x+w+0.008,z1-0.032,y+h,y+h+0.022,col.map(v=>v*0.82),MAT.PLAIN); }; // storage box with lid
      const carton=(x,y,w,h)=>{ k.b(x,z0+0.05,x+w,z1-0.05,y,y+h,[0.62,0.48,0.33],MAT.FABRIC); k.b(x+w/2-0.025,z0+0.049,x+w/2+0.025,z1-0.05,y+h-0.08,y+h+0.001,[0.76,0.66,0.50],MAT.PLAIN); };
      const gy=[0.66,0.68,0.69], an=[0.24,0.26,0.28], wh=[0.86,0.86,0.84];
      crate(5.00,Y[0],0.40,0.28,an); crate(5.45,Y[0],0.40,0.28,an); carton(5.97,Y[0],0.50,0.34); crate(6.92,Y[0],0.42,0.30,gy); crate(7.38,Y[0],0.38,0.30,gy);
      crate(5.00,Y[1],0.40,0.26,gy); crate(5.45,Y[1],0.40,0.26,gy); crate(5.98,Y[1],0.40,0.26,wh); crate(6.43,Y[1],0.36,0.26,wh); carton(6.93,Y[1],0.55,0.30);
      carton(5.01,Y[3],0.46,0.30); crate(5.98,Y[3],0.40,0.24,an); crate(6.43,Y[3],0.36,0.24,an); crate(6.94,Y[3],0.40,0.26,wh); crate(5.10,Y[4],0.60,0.24,gy); carton(6.10,Y[4],0.55,0.28);
      for(let b=0;b<3;b++) for(let i=0;i<7;i++) for(const z of [8.27,8.42]){ if((i*3+b*5+(z>8.3?1:0))%6===0) continue; const x=X0+b*W+0.12+i*0.118, hh=0.13+0.04*((i+b)%3), c=[[0.56,0.22,0.13],[0.66,0.48,0.20],[0.36,0.40,0.20],[0.50,0.16,0.20]][(i+b+(z>8.3?2:0))%4]; // preserving jars
        lathe(k.m,x,F+Y[2],z,[[0.001,0.001],[0.040,0.001],[0.042,0.02],[0.042,hh-0.02],[0.033,hh]],c,MAT.PLAIN,12); lathe(k.m,x,F+Y[2]+hh,z,[[0.036,0],[0.036,0.016],[0.001,0.017]],[0.74,0.73,0.70],MAT.BRASS,12); }
      k.solid(X0-0.02,z0,X0+n*W+0.02,8.63);
      { const xa=7.56, xb=7.92, za=6.15, zb=7.75, c=0.16, nz=10, ny=11, w=C.walnut; // wine rack
        for(let i=0;i<=nz;i++) k.b(xa,za+i*c-0.007,xb,za+i*c+0.007,0.06,0.06+ny*c,w,MAT.WAL); for(let j=0;j<=ny;j++) k.b(xa,za,xb,zb,0.06+j*c-0.007,0.06+j*c+0.007,w,MAT.WALH); k.b(xb-0.008,za,xb,zb,0,0.06+ny*c,w,MAT.WALH); k.b(xa+0.03,za,xb,zb,0,0.055,bk,MAT.BLACK);
        for(let j=0;j<ny;j++) for(let i=0;i<nz;i++){ if((i*7+j*11+i*j)%5<2) continue; const z=za+(i+0.5)*c, y=0.06+j*c+0.047, g0=(i+j)%4?[0.07,0.11,0.07]:[0.16,0.15,0.08], cp=(i*3+j)%3?[0.30,0.06,0.08]:[0.62,0.52,0.30]; P([xa+0.10,y,z],[xb-0.02,y,z],0.038,g0,MAT.PLAIN,10); P([xa+0.03,y,z],[xa+0.10,y,z],0.015,g0,MAT.PLAIN,8); P([xa-0.005,y,z],[xa+0.04,y,z],0.0165,cp,MAT.PLAIN,8); }
        k.solid(xa,za,xb,zb); }
    }
    // Garages: cars (plans show three parking spaces)
    const u=ctx('UG',-6.45);
    const car=(x0,z0,col)=>{ u.b(x0,z0,x0+1.85,z0+4.70,0.25,0.85,col,MAT.PLAIN); u.b(x0+0.12,z0+1.3,x0+1.73,z0+3.6,0.85,1.40,[0.12,0.14,0.16],MAT.BLACK);
      [[0.2,0.8],[1.65,0.8],[0.2,3.9],[1.65,3.9]].forEach(([a,b])=>u.b(x0+a-0.12,z0+b-0.33,x0+a+0.12,z0+b+0.33,0,0.62,[0.08,0.08,0.08],MAT.BLACK)); u.solid(x0,z0,x0+1.85,z0+4.7); };
    car(5.1,12.0,[0.55,0.56,0.58]); car(8.2,12.0,[0.18,0.19,0.20]); car(12.2,12.0,[0.82,0.82,0.80]);
    // Eingang (room x 1.30-4.15, z 11.30-16.96, clear 3.30; plan shows no furniture) — after owner ref. ug_eingang/visualization_eingang.jpeg (2026-12-26),
    // seen from the Gang towards the front door: W wall = floor-to-ceiling walnut wardrobe, flush doors with vertical grip slots, open niche towards the door
    // (bench over drawers, cushion, coat hooks, lit shelf with basket); window ug-1 (z 15.59-16.46) kept clear. E wall = warm limewash, floating cream
    // sideboard with LED wash below, large round backlit mirror, mushroom lamp, olive branches in a stone vase, bowl, books. Sizes/positions assumed.
    { const H=3.30, F=u.ffl, wd=[0.29,0.20,0.145], dk=[0.05,0.04,0.035], cr=[0.88,0.84,0.77], xb=1.30, xf=1.90;
      const cz0=11.30, cz1=13.86, nz0=13.885, nz1=15.40, ez=15.45, wm=[0.26,0.18,0.13];
      // tall flush doors (4 × 0.64), 3 mm shadow gaps, grip slots where the pairs meet
      u.b(xb,cz0,xf,cz1,0,H,wd,MAT.WAL);
      for(let i=1;i<4;i++){ const z=cz0+(cz1-cz0)*i/4; u.b(xf,z-0.0015,xf+0.001,z+0.0015,0.01,H-0.01,dk,MAT.BLACK); if(i!==2) u.b(xf,z-0.012,xf+0.002,z+0.012,0.25,2.30,[0.03,0.025,0.02],MAT.BLACK); }
      // separators, niche lined in walnut, wood above the niche, end panel before the window
      u.b(xb,cz1,xf,nz0,0,H,wm,MAT.WAL); u.b(xb,nz1,xf,ez,0,H,wm,MAT.WAL); u.b(xb,nz0,xf,nz1,2.62,H,wd,MAT.WAL); u.b(xb,nz0,xb+0.02,nz1,0,2.62,wm,MAT.WAL);
      // bench: drawers (3 fronts with shadow gaps) + cream cushion + loose cushion in the corner
      u.b(xb,nz0,xf,nz1,0,0.45,wd,MAT.WAL); for(let i=1;i<3;i++){ const z=nz0+(nz1-nz0)*i/3; u.b(xf,z-0.0015,xf+0.001,z+0.0015,0.02,0.45,dk,MAT.BLACK); } u.b(xf,nz0,xf+0.001,nz1,0.02,0.024,dk,MAT.BLACK);
      rbox(u.m,[xb+0.03,F+0.45,nz0+0.01],[xf-0.02,F+0.54,nz1-0.01],0.03,[0.90,0.86,0.78],MAT.FABRIC,{puff:0.012});
      rbox(u.m,[xb+0.05,F+0.54,nz1-0.40],[xb+0.17,F+0.92,nz1-0.03],0.05,[0.84,0.78,0.68],MAT.FABRIC,{puff:0.03});
      // coat hooks (black) with two light coats
      [nz1-0.25,nz1-0.55,nz1-0.85].forEach(z=>tube(u.m,[xb+0.02,F+1.72,z],[xb+0.09,F+1.75,z],0.008,0.008,C.black,MAT.BLACK,8));
      [[nz1-0.25,[0.86,0.80,0.70],0.98],[nz1-0.55,[0.80,0.72,0.60],1.10]].forEach(([z,col,y0])=>{ rbox(u.m,[xb+0.07,F+y0,z-0.20],[xb+0.17,F+1.62,z+0.20],0.04,col,MAT.FABRIC,{puff:0.015}); rbox(u.m,[xb+0.06,F+1.58,z-0.17],[xb+0.15,F+1.73,z+0.17],0.05,col,MAT.FABRIC); });
      // shelf with LED strip underneath, light wash on the back panel, woven basket
      u.b(xb,nz0,xf,nz1,2.05,2.085,wd,MAT.WAL); u.b(xf-0.06,nz0+0.02,xf-0.045,nz1-0.02,2.044,2.05,EMI,MAT.EMIS);
      u.g.quad([xb+0.022,F+1.0,nz0],[xb+0.022,F+1.0,nz1],[xb+0.022,F+2.045,nz1],[xb+0.022,F+2.045,nz0],[F+2.045,0,0.8],MAT.GLOWL);
      rbox(u.m,[xb+0.08,F+2.085,nz1-0.50],[xb+0.42,F+2.33,nz1-0.12],0.03,[0.55,0.40,0.24],MAT.FABRIC);
      u.solid(xb,cz0,xf,ez);
      // E wall: warm limewash, floating cream sideboard (2 × 4 handle-less fronts) with LED wash on wall and floor
      const ex=4.15; u.b(ex-0.003,11.30,ex,16.96,0.07,H,[0.89,0.84,0.77],MAT.PLAS);
      const sx=ex-0.45, sz0=12.05, sz1=14.65, y0=0.30, y1=0.84;
      u.b(sx,sz0,ex-0.003,sz1,y0,y1,cr,MAT.PLAIN);
      for(let i=1;i<4;i++){ const z=sz0+(sz1-sz0)*i/4; u.b(sx-0.001,z-0.0015,sx,z+0.0015,y0+0.01,y1-0.03,[0.55,0.52,0.47],MAT.PLAIN); }
      u.b(sx-0.001,sz0+0.01,sx,sz1-0.01,(y0+y1-0.02)/2-0.0015,(y0+y1-0.02)/2+0.0015,[0.55,0.52,0.47],MAT.PLAIN); u.b(sx-0.001,sz0+0.01,sx,sz1-0.01,y1-0.03,y1-0.027,[0.55,0.52,0.47],MAT.PLAIN);
      u.b(sx+0.04,sz0+0.03,sx+0.055,sz1-0.03,y0-0.006,y0,EMI,MAT.EMIS);
      u.g.quad([ex-0.004,F+0.0,sz0-0.3],[ex-0.004,F+0.0,sz1+0.3],[ex-0.004,F+y0,sz1+0.3],[ex-0.004,F+y0,sz0-0.3],[F+y0,0,0.65],MAT.GLOWL);
      u.g.quad([sx-0.9,F+0.006,sz0-0.3],[sx-0.9,F+0.006,sz1+0.3],[ex,F+0.006,sz1+0.3],[ex,F+0.006,sz0-0.3],[sx+0.05,1,0.7],MAT.GLOWL);
      u.solid(sx,sz0,ex,sz1);
      mirror(u,'e',ex-0.003,13.35,{R:0.58,cy:1.62,noLights:true});
      // on the sideboard (from the Gang side): stone vase with olive branches, bowl, books + mushroom lamp
      const T=F+y1, vx=sx+0.22;
      lathe(u.m,vx,T,12.45,[[0.001,0],[0.08,0.003],[0.12,0.07],[0.135,0.16],[0.12,0.26],[0.075,0.32],[0.07,0.34],[0.06,0.34],[0.001,0.33]],[0.82,0.77,0.69],MAT.PLAS,28);
      sprig(u.m,vx,T+0.32,12.45,0.62,0.30,16,[0.36,0.41,0.27],0.07,311); sprig(u.m,vx,T+0.32,12.45,0.48,0.22,10,[0.30,0.35,0.22],0.06,529);
      lathe(u.m,vx,T,12.98,[[0.001,0.0],[0.05,0.002],[0.10,0.035],[0.115,0.075],[0.105,0.078],[0.09,0.045],[0.001,0.03]],[0.80,0.74,0.65],MAT.PLAS,28);
      u.b(vx-0.13,13.62,vx+0.13,13.98,y1,y1+0.03,[0.86,0.82,0.74],MAT.PLAIN); u.b(vx-0.11,13.66,vx+0.12,13.95,y1+0.03,y1+0.055,[0.62,0.55,0.46],MAT.PLAIN);
      { const lx=vx+0.02, lz=13.80, b=T+0.055; lathe(u.m,lx,b,lz,[[0.001,0],[0.07,0.002],[0.075,0.02],[0.055,0.06],[0.045,0.24],[0.001,0.25]],[1.0,0.86,0.66],MAT.EMIS,24);
        lathe(u.m,lx,b+0.23,lz,[[0.001,0.002],[0.16,0.0],[0.19,0.02],[0.17,0.08],[0.11,0.135],[0.001,0.15]],[0.92,0.88,0.80],MAT.PLAIN,32); }
      // recessed downlights along the room axis
      [12.0,13.4,14.8,16.2].forEach(z=>u.cyl(2.72,z,0.05,H-0.006,H-0.001,EMI,MAT.EMIS,16));
    }
    // Gang + landing after owner ref. ug_eingang/visualization_gang.jpeg (2026-12-26): white walls, light ceramic as specified, spiral crystal chandelier
    // in front of the five steps, misty forest prints in black frames (two on the E wall, one on the landing end wall), olive-green vase with branches and
    // two woven lanterns on the landing. Sizes/positions assumed.
    { const F=u.ffl;
      const forestPrint=(c,ax,w,s,u0,u1,y0,y1,seed)=>{ // framed print; ax: wall plane x=w (u along z) else z=w (u along x); s = side the room is on
        const pt=(U,Y,o)=>ax?[w+s*o,Y,U]:[U,Y,w+s*o], nd=ax?[s,0,0]:[0,0,s];
        const T=(p,q,r,col,mat)=>{ const n=[(q[1]-p[1])*(r[2]-p[2])-(q[2]-p[2])*(r[1]-p[1]),(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]),(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])];
          if(n[0]*nd[0]+n[2]*nd[2]<0) c.m.tri(p,r,q,col,mat); else c.m.tri(p,q,r,col,mat); };
        const Q=(a,b,y,Y,o,col,mat)=>{ T(pt(a,y,o),pt(b,y,o),pt(b,Y,o),col,mat); T(pt(a,y,o),pt(b,Y,o),pt(a,Y,o),col,mat); };
        const bx=(a,b,y,Y,o0,o1,col,mat)=>{ const p=pt(a,y,o0), q=pt(b,Y,o1); c.m.box(Math.min(p[0],q[0]),y,Math.min(p[2],q[2]),Math.max(p[0],q[0]),Y,Math.max(p[2],q[2]),col,mat); };
        const fw=0.022, bk=[0.04,0.04,0.04]; bx(u0,u1,y0,y0+fw,0,0.03,bk,MAT.BLACK); bx(u0,u1,y1-fw,y1,0,0.03,bk,MAT.BLACK); bx(u0,u0+fw,y0,y1,0,0.03,bk,MAT.BLACK); bx(u1-fw,u1,y0,y1,0,0.03,bk,MAT.BLACK);
        Q(u0,u1,y0,y1,0.012,[0.93,0.92,0.89],MAT.PLAIN);
        const m=0.06+0.03*(u1-u0), a=u0+fw+m, b=u1-fw-m, ya=y0+fw+m, yb=y1-fw-m, Hh=yb-ya;
        for(let i=0;i<8;i++){ const t=i/8, g=0.66+0.22*t; Q(a,b,ya+Hh*t,ya+Hh*(t+1/8),0.013,[g,g+0.005,g-0.01],MAT.PLAIN); } // mist, lighter towards the top
        [[0.30,[0.68,0.70,0.68],0.13,0.24,0.014],[0.16,[0.50,0.53,0.50],0.20,0.34,0.015],[0.0,[0.22,0.25,0.23],0.30,0.55,0.016]].forEach(([base,col,h0,h1,o],r)=>{
          const yB=ya+Hh*base; Q(a,b,ya,yB+Hh*0.02,o-0.0005,col,MAT.PLAIN); const n=Math.round((b-a)/(Hh*(0.07+0.03*r)));
          for(let i=0;i<n;i++){ const k=seed+r*31+i*7, h=Hh*(h0+(h1-h0)*rnd(k)), wd=h*0.36, x=Math.min(b-wd/2,Math.max(a+wd/2,a+(b-a)*(i+0.2+0.6*rnd(k+3))/n)), yt=Math.min(yb,yB+h);
            T(pt(x-wd/2,yB,o),pt(x+wd/2,yB,o),pt(x,yt,o),col,MAT.PLAIN); T(pt(x-wd*0.35,yB+h*0.45,o),pt(x+wd*0.35,yB+h*0.45,o),pt(x,Math.min(yb,yt+h*0.05),o),col,MAT.PLAIN); } }); };
      forestPrint(u,true,4.15,-1,8.35,9.10,F+1.02,F+2.12,11); forestPrint(u,true,4.15,-1,7.62,8.22,F+1.12,F+1.98,23); // E wall of the Gang
      const LF=-5.57; forestPrint(u,false,3.30,1,2.82,3.62,LF+0.72,LF+1.78,41);                                         // landing end wall
      // landing: olive-green vase with branches, two woven lanterns with candles
      lathe(u.m,3.88,LF,3.50,[[0.001,0],[0.09,0.003],[0.125,0.08],[0.13,0.22],[0.10,0.34],[0.06,0.40],[0.065,0.43],[0.055,0.43],[0.001,0.42]],[0.24,0.28,0.18],MAT.PLAIN,28);
      sprig(u.m,3.88,LF+0.42,3.50,0.55,0.22,14,[0.30,0.38,0.22],0.06,707);
      [[3.48,3.56,0.075,0.20],[3.66,3.50,0.085,0.27]].forEach(([x,z,r,h])=>{ lathe(u.m,x,LF,z,[[r*0.85,0],[r,h*0.2],[r*1.02,h*0.55],[r*0.92,h],[r*0.80,h]],[0.86,0.66,0.38],MAT.FABRIC,18);
        u.cyl(x,z,r*0.40,LF-F,LF-F+h*0.45,[1.0,0.82,0.55],MAT.EMIS,12); u.cyl(x,z,r*0.84,LF-F,LF-F+0.006,[0.30,0.22,0.12],MAT.PLAIN,18); });
      // spiral crystal chandelier: champagne disc with spots, ~30 bead strands, double helix of larger crystals
      { const cx=3.39, cz=7.30, Y=-3.15, Lh=1.10, ch=[0.78,0.72,0.60];
        u.cyl(cx,cz,0.27,Y-F-0.045,Y-F-0.001,ch,MAT.BRASS,40); u.cyl(cx,cz,0.24,Y-F-0.048,Y-F-0.045,[0.90,0.88,0.84],MAT.PLAIN,40);
        for(let i=0;i<9;i++){ const a=i/9*6.2832, r=i?0.15:0; u.cyl(cx+r*Math.cos(a),cz+r*Math.sin(a),0.025,Y-F-0.052,Y-F-0.047,[1.0,0.86,0.62],MAT.EMIS,10); }
        const bead=(x,y,z,r,lit)=>lathe(u.m,x,y,z,[[1e-4,-r],[r*0.87,-r*0.5],[r*0.87,r*0.5],[1e-4,r]],lit?[1.0,0.90,0.74]:[0.94,0.93,0.90],lit?MAT.EMIS:MAT.PLAIN,6);
        for(let i=0;i<30;i++){ const a=i*2.39996, r=0.05+0.19*Math.sqrt((i+0.5)/30), x=cx+r*Math.cos(a), z=cz+r*Math.sin(a), l=0.25+(Lh-0.30)*(1-r/0.24)*rnd(i*5+3)+0.15*rnd(i);
          tube(u.m,[x,Y-0.05,z],[x,Y-0.05-l,z],0.0012,0.0012,[0.85,0.85,0.83],MAT.PLAIN,3); for(let y=0.09;y<l;y+=0.075) bead(x,Y-0.05-y,z,0.009,(i+Math.round(y*40))%4===0); }
        for(const ph of [0,Math.PI]) for(let k=0;k<70;k++){ const t=k/69, a=ph+t*6.2832*2.6, r=0.20*(1-0.55*t); bead(cx+r*Math.cos(a),Y-0.10-t*(Lh-0.10),cz+r*Math.sin(a),0.016,k%3===0); }
        bead(cx,Y-Lh-0.04,cz,0.03,true); }
    }
  }
  // ================= DT =================
  {
    const c=ctx('DT',5.70);
    sofa(c,4.40,0.55,8.20,1.50,'s',[0.80,0.77,0.72]); rug(c,4.6,1.6,8.0,3.6); box(c,5.40,2.30,6.80,3.00,0,0.34,C.walnut,MAT.WAL,true);
    // hidden warm LED strip where the timber roof meets the north wall of the lounge (owner 2026-12-19: hidden LED strips; position = proposal)
    cove(Object.assign({},c,{top:K.dtTop(5.2,0.47)-0.03}),'z',0.452,1,2.05,8.35,0.6);
    // gas fireplace — location still open per plan note; placed at sketched symbol
    c.b(7.10,6.90,8.20,7.45,0,0.35,[0.07,0.07,0.07],MAT.BLACK); c.glass(7.12,6.90,8.18,6.91,0.35,0.85); fireBed(c,7.22,6.98,8.08,7.38,0.35,true);
    c.b(7.10,6.90,8.20,7.45,0.85,1.00,[0.07,0.07,0.07],MAT.BLACK); c.b(7.40,7.05,7.90,7.35,1.0,2.2,[0.07,0.07,0.07],MAT.BLACK); c.solid(7.1,6.9,8.2,7.45);
    sofa(c,6.70,5.15,8.40,5.95,'s',[0.62,0.50,0.40]);
    table(c,3.20,5.80,4.90,6.80,0.75); [3.55,4.55].forEach(x=>{chair(c,x,5.5,'s');chair(c,x,7.1,'n');});
    // Du/WC
    shower(c,0.46,0.46,2.02,1.40,['n','w','e'],[0.46,1.39,1.30,1.41]); vanity(c,0.46,1.70,0.90,2.50,'w',1); wc(c,2.02,2.35,'w');
    // Terrace: loungers, table, planters
    const t=ctx('DT',5.70);
    [13.1,14.0].forEach(x=>{ t.b(x,1.0,x+0.72,2.95,0,0.32,[0.85,0.83,0.80],MAT.FABRIC); t.b(x,1.0,x+0.72,1.5,0.32,0.62,[0.85,0.83,0.80],MAT.FABRIC); t.solid(x,1.0,x+0.72,2.95); });
    table(t,10.30,6.10,12.30,7.10,0.74,[0.55,0.53,0.50],MAT.STONE); [10.7,11.3,11.9].forEach(x=>{chair(t,x,5.8,'s',[0.3,0.3,0.3]);chair(t,x,7.4,'n',[0.3,0.3,0.3]);});
  }
  // ================= door leaves (assumption: plan shows the openings, not the leaves) =================
  // Each interior door 0.60-1.05 m gets a flush white leaf with a black lever, opened flat against a wall so it never stands in the view
  // (owner 2026-12-26): either at 90° along a side wall right next to the opening, or swung 180° flat onto the wall face beside the opening.
  // A leaf is only placed where it fits against wall without touching furniture or another opening; otherwise it is left out.
  // Own layer 'doors' -> switch "Door leaves" (S.doors).
  { const {M}=K, inP=(p,pts)=>{ let c=false; for(let i=0,j=pts.length-1;i<pts.length;j=i++){ const a=pts[i],b=pts[j]; if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; };
    for(const lv of ['UG','EG','OG','DG','DT']){ const ffl=LV[lv].ffl, walls=M.walls[lv].map(w=>w.pts), rooms=M.rooms.filter(r=>r.level===lv), S=solidBoxes[lv], boxes=[];
      for(let i=0;i+3<S.length;i+=4){ const a=S[i],b=S[i+1]; if(a.length<4||b.length<4) continue; boxes.push([Math.min(a[0],a[2],b[2]),Math.min(a[1],b[1],b[3]),Math.max(a[0],a[2],b[2]),Math.max(a[1],b[1],b[3])]); }
      const roomAt=(x,z)=>rooms.find(r=>r.rects.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]));
      const isWall=(x,z)=>walls.some(p=>inP([x,z],p));
      const blocked=(x,z)=>isWall(x,z)||boxes.some(q=>x>q[0]-0.02&&x<q[2]+0.02&&z>q[1]-0.02&&z<q[3]+0.02)||!roomAt(x,z);
      const m=L(lv,'doors'), P=(ax,u,v)=>ax?[u,v]:[v,u]; // u = along the opening, v = across the wall
      for(const o of M.openings[lv]){ if(o.ext) continue; const [x0,z0,x1,z1]=o.r, ax=(x1-x0)>=(z1-z0), W=ax?x1-x0:z1-z0; if(W<0.6||W>1.05) continue;
        const y0=o.base===undefined?ffl:o.base, H=(o.base===undefined?2.00:o.head)-0.02, lw=W-0.07, t=0.04, u0=ax?x0:z0, u1=ax?x1:z1;
        const opts=[]; for(const s of [1,-1]) for(const e of [0,1]){ const face=ax?(s>0?z1:z0):(s>0?x1:x0), dir=e?-1:1, hinge=e?u1-0.035:u0+0.035, jamb=e?u1:u0;
          const into=roomAt(...P(ax,(u0+u1)/2,face+s*0.6)), hall=into&&/Gang|Treppe|Entrée|Eingang|Vorraum/.test(into.name), bonus=(hall?0:2)+(e?0:0.5);
          // A: 90°, leaf along a side wall that starts at the jamb (corner door)
          { let ok=true; for(let k=1;k<=8&&ok;k++){ const v=face+s*(lw-0.005)*k/8; ok=!blocked(...P(ax,hinge+dir*(0.004+t/2),v))&&isWall(...P(ax,jamb-dir*0.06,v)); }
            if(ok) opts.push({kind:'A',s,face,hinge,dir,score:20+bonus}); }
          // B: 180°, leaf flat on the wall face beside the opening, on the hinge side
          { let ok=true; for(let k=0;k<=8&&ok;k++){ const u=jamb-dir*(0.02+(lw-0.005)*k/8); ok=!blocked(...P(ax,u,face+s*(0.012+t/2)))&&isWall(...P(ax,u,face-s*0.05)); }
            if(ok) opts.push({kind:'B',s,face,hinge,dir,jamb,score:10+bonus}); } }
        if(!opts.length) continue; opts.sort((a,b)=>b.score-a.score); const b=opts[0], {s,face,dir}=b;
        let A,B,lev; // leaf corners (plan) + lever: base point on the free edge, n = leaf normal (plan), g = direction back towards the hinge
        if(b.kind==='A'){ A=P(ax,b.hinge+dir*0.004,face); B=P(ax,b.hinge+dir*(0.004+t),face+s*lw); const pu=b.hinge+dir*(0.004+t/2); lev={c:P(ax,pu,face+s*(lw-0.07)),n:P(ax,dir,0),half:t/2,g:P(ax,0,-s)}; }
        else { const ua=b.jamb-dir*0.02, ub=ua-dir*lw; A=P(ax,ua,face+s*0.012); B=P(ax,ub,face+s*(0.012+t)); lev={c:P(ax,ub+dir*0.07,face+s*(0.012+t/2)),n:P(ax,0,s),half:t/2,g:P(ax,dir,0),one:true}; }
        rbox(m,[Math.min(A[0],B[0]),y0+0.01,Math.min(A[1],B[1])],[Math.max(A[0],B[0]),y0+H,Math.max(A[1],B[1])],0.004,[0.93,0.925,0.91],MAT.PLAIN,{seg:1});
        const hy=y0+1.05; (lev.one?[1]:[-1,1]).forEach(k=>{ const p=[lev.c[0]+lev.n[0]*k*lev.half,lev.c[1]+lev.n[1]*k*lev.half], q=[p[0]+lev.n[0]*k*0.055,p[1]+lev.n[1]*k*0.055], q2=[q[0]+lev.g[0]*0.12,q[1]+lev.g[1]*0.12];
          tube(m,[p[0],hy,p[1]],[q[0],hy,q[1]],0.009,0.009,[0.06,0.06,0.06],MAT.BLACK,8); tube(m,[q[0],hy,q[1]],[q2[0],hy,q2[1]],0.009,0.009,[0.06,0.06,0.06],MAT.BLACK,8); });
      } } }
};

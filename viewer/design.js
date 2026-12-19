'use strict';
window.__buildDesign = function(K){
  const {L,C,MAT,LV,TOP,solidBoxes} = K;
  const EMI=[1.0,0.84,0.60];
  function ctx(lv,ffl){
    const m=L(lv,'design'), g=L(lv,'glass'); const top=TOP[lv]==null?ffl+3.0:TOP[lv];
    const o={lv,ffl,top,m,g,
      b(x0,z0,x1,z1,y0,y1,col,mat){ m.box(x0,ffl+y0,z0,x1,ffl+y1,z1,col,mat); },
      solid(x0,z0,x1,z1){ const s=solidBoxes[lv]; s.push([x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]); },
      glass(x0,z0,x1,z1,y0,y1){ g.box(x0,ffl+y0,z0,x1,ffl+y1,z1,C.glass,MAT.GLASS); },
      cyl(x,z,r,y0,y1,col,mat,seg){ m.cyl(x,z,r,ffl+y0,ffl+y1,col,mat,seg); }
    };
    return o;
  }
  // ---- generic furniture ----
  function sofa(c,x0,z0,x1,z1,face,col){ col=col||C.fabricL; const d=0.22;
    c.b(x0,z0,x1,z1,0.06,0.42,col,MAT.FABRIC); c.b(x0,z0,x1,z1,0.0,0.06,C.black,MAT.BLACK);
    if(face==='s') c.b(x0,z0,x1,z0+d,0.42,0.80,col,MAT.FABRIC);
    if(face==='n') c.b(x0,z1-d,x1,z1,0.42,0.80,col,MAT.FABRIC);
    if(face==='e') c.b(x0,z0,x0+d,z1,0.42,0.80,col,MAT.FABRIC);
    if(face==='w') c.b(x1-d,z0,x1,z1,0.42,0.80,col,MAT.FABRIC);
    c.solid(x0,z0,x1,z1);
  }
  function table(c,x0,z0,x1,z1,h,col,mat){ c.b(x0,z0,x1,z1,h-0.04,h,col||C.walnut,mat||MAT.WAL); const i=0.06;
    [[x0+i,z0+i],[x1-i,z0+i],[x0+i,z1-i],[x1-i,z1-i]].forEach(([x,z])=>c.b(x-0.025,z-0.025,x+0.025,z+0.025,0,h-0.04,C.black,MAT.BLACK)); c.solid(x0,z0,x1,z1); }
  function chair(c,x,z,face,col){ col=col||C.fabricD; const s=0.23;
    c.b(x-s,z-s,x+s,z+s,0.44,0.49,col,MAT.FABRIC);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>c.b(x+a*0.19-0.015,z+b*0.19-0.015,x+a*0.19+0.015,z+b*0.19+0.015,0,0.44,C.black,MAT.BLACK));
    const bk={n:[x-s,z+s-0.04,x+s,z+s],s:[x-s,z-s,x+s,z-s+0.04],e:[x-s,z-s,x-s+0.04,z+s],w:[x+s-0.04,z-s,x+s,z+s]}[face];
    c.b(bk[0],bk[1],bk[2],bk[3],0.49,0.86,col,MAT.FABRIC); }
  function bed(c,x0,z0,x1,z1,head,hb){ c.b(x0,z0,x1,z1,0.0,0.30,C.walnut,MAT.WAL); c.b(x0+0.02,z0+0.02,x1-0.02,z1-0.02,0.30,0.52,C.white,MAT.FABRIC);
    const dv=[0.80,0.77,0.72];
    if(head==='n'){ c.b(x0,z0+0.55,x1,z1,0.50,0.58,dv,MAT.FABRIC); c.b(x0,z0-0.08,x1,z0,0,1.15,hb||C.fabricD,MAT.FABRIC); c.b(x0+0.1,z0+0.08,x1-0.1,z0+0.45,0.52,0.66,C.white,MAT.FABRIC); }
    if(head==='w'){ c.b(x0+0.55,z0,x1,z1,0.50,0.58,dv,MAT.FABRIC); c.b(x0-0.08,z0,x0,z1,0,1.15,hb||C.fabricD,MAT.FABRIC); c.b(x0+0.08,z0+0.1,x0+0.45,z1-0.1,0.52,0.66,C.white,MAT.FABRIC); }
    c.solid(x0-0.08,z0-0.08,x1,z1); }
  function box(c,x0,z0,x1,z1,y0,y1,col,mat,solid){ c.b(x0,z0,x1,z1,y0,y1,col,mat); if(solid) c.solid(x0,z0,x1,z1); }
  function wardrobe(c,x0,z0,x1,z1,h,face,col){ col=col||C.walnut; c.b(x0,z0,x1,z1,0,h,col,MAT.WAL);
    const along=(face==='e'||face==='w'), L0=along?z0:x0, L1=along?z1:x1, n=Math.max(1,Math.round((L1-L0)/0.6));
    for(let i=1;i<n;i++){ const p=L0+(L1-L0)*i/n; if(along){ const x=face==='e'?x1+0.002:x0-0.002; c.b(x-0.001,p-0.004,x+0.001,p+0.004,0.02,h-0.02,C.black,MAT.BLACK);} else { const z=face==='s'?z1+0.002:z0-0.002; c.b(p-0.004,z-0.001,p+0.004,z+0.001,0.02,h-0.02,C.black,MAT.BLACK);} }
    c.solid(x0,z0,x1,z1); }
  function rug(c,x0,z0,x1,z1,col){ c.b(x0,z0,x1,z1,0.004,0.014,col||[0.66,0.62,0.56],MAT.FABRIC); }
  function pendant(c,x,z,y,col){ c.b(x-0.004,z-0.004,x+0.004,z+0.004,y+0.2,c.top-c.ffl,C.black,MAT.BLACK); c.cyl(x,z,0.16,y,y+0.22,col||C.brass,MAT.BRASS,20); c.cyl(x,z,0.14,y-0.005,y+0.005,EMI,MAT.EMIS,20); }
  function plant(c,x,z,s){ s=s||1; c.cyl(x,z,0.18*s,0,0.40*s,[0.25,0.24,0.23],MAT.BLACK,14); c.cyl(x,z,0.30*s,0.40*s,1.25*s,[0.28,0.40,0.24],MAT.FABRIC,9); }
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
    c.b(x0,z0,x1,z1,0.30,0.72,C.walnut,MAT.WAL); c.b(x0-0.01,z0-0.01,x1+0.01,z1+0.01,0.72,0.86,C.trav,MAT.TRAV);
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
      c.b(x+s*0.007-0.004,b0,x+s*0.007+0.004,b1,y0,y1,[0.52,0.55,0.56],MAT.BLACK);
      c.b(x+s*0.007-0.004,zm-0.004,x+s*0.007+0.004,zm+0.004,y0,y1,[0.08,0.08,0.09],MAT.BLACK); // centre divider (two doors)
    } else { const z=b0+s*0.02, xm=(a0+a1)/2;
      c.b(a0-0.012,z-0.006,a1+0.012,z+0.006,y0-0.012,y1+0.012,EMI,MAT.EMIS);
      c.b(a0,z+s*0.007-0.004,a1,z+s*0.007+0.004,y0,y1,[0.52,0.55,0.56],MAT.BLACK);
      c.b(xm-0.004,z+s*0.007-0.004,xm+0.004,z+s*0.007+0.004,y0,y1,[0.08,0.08,0.09],MAT.BLACK);
    }
  }
  function mirror(c,wall,a,b){ // vertical round mirror approximated by stacked slices
    const R=0.36, cy=1.62, n=18, s=(wall==='w'||wall==='n')?1:-1;
    for(let i=0;i<n;i++){ const y0=cy-R+2*R*i/n, y1=cy-R+2*R*(i+1)/n, ym=(y0+y1)/2, hw=Math.sqrt(Math.max(0,R*R-(ym-cy)*(ym-cy)));
      if(wall==='w'||wall==='e'){ const x=a+s*0.02; c.b(x-0.006,b-hw-0.012,x+0.006,b+hw+0.012,y0,y1,EMI,MAT.EMIS); c.b(x+s*0.007-0.004,b-hw,x+s*0.007+0.004,b+hw,y0,y1,[0.52,0.55,0.56],MAT.BLACK);
        [-1,1].forEach(k=>{ if(i===0) c.cyl(a+s*0.06,b+k*(R+0.16),0.035,cy-0.18,cy+0.18,C.brass,MAT.BRASS,12); }); }
      else { const z=b+s*0.02; c.b(a-hw-0.012,z-0.006,a+hw+0.012,z+0.006,y0,y1,EMI,MAT.EMIS); c.b(a-hw,z+s*0.007-0.004,a+hw,z+s*0.007+0.004,y0,y1,[0.52,0.55,0.56],MAT.BLACK);
        [-1,1].forEach(k=>{ if(i===0) c.cyl(a+k*(R+0.16),b+s*0.06,0.035,cy-0.18,cy+0.18,C.brass,MAT.BRASS,12); }); }
    }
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
  function tv(c,x0,z0,x1,z1,y0,y1){ c.b(x0,z0,x1,z1,y0,y1,[0.05,0.05,0.06],MAT.BLACK); }

  // ================= OG — main living (±0.00) =================
  {
    const c=ctx('OG',0.0);
    // Kitchen north run (position per plan; composition per reference image)
    const z0=0.48, z1=1.08, fr=[0.78,0.75,0.71];
    c.b(7.30,z0,12.12,z1,0.0,0.08,[0.2,0.2,0.2],MAT.BLACK);
    const tall=(x0,x1)=>{ c.b(x0,z0,x1,z1,0.08,2.40,fr,MAT.FRONT); c.b(x0+0.004,z1,x1-0.004,z1+0.002,0.08,2.40,[0.60,0.58,0.55],MAT.PLAIN);
      c.b(x0+0.006,z1+0.002,x1-0.006,z1+0.004,0.09,2.39,fr,MAT.FRONT); c.b(x1-0.06,z1+0.004,x1-0.045,z1+0.03,0.9,1.5,C.black,MAT.BLACK); };
    tall(7.30,7.90); // K 7777 B built-in fridge (integrated, niche 178 cm)
    tall(7.90,8.50); // tall larder unit
    c.b(8.50,z0,10.90,z1,0.08,0.88,fr,MAT.FRONT);
    [9.1,9.7,10.3].forEach(x=>c.b(x-0.002,z1,x+0.002,z1+0.003,0.1,0.86,[0.55,0.53,0.50],MAT.PLAIN));
    c.b(8.50,z0,10.90,z1+0.02,0.88,0.92,C.taj,MAT.TAJ);
    c.b(8.50,z0,10.90,z0+0.02,0.92,1.50,C.taj,MAT.TAJ); // Taj Mahal backsplash
    c.b(8.52,z0+0.02,10.88,z0+0.03,1.49,1.50,EMI,MAT.EMIS);
    // smoked-walnut glass-front wall cabinets
    c.b(8.50,z0,10.90,z0+0.36,1.50,2.22,C.walnut,MAT.WAL); c.b(8.50,z0,10.90,z0+0.36,2.22,2.40,fr,MAT.FRONT);
    for(let i=0;i<4;i++){ const a=8.53+i*0.6, b=a+0.54; c.glass(a,z0+0.36,b,z0+0.37,1.53,2.19); c.b(a,z0+0.30,b,z0+0.31,1.52,2.20,[0.95,0.80,0.55],MAT.EMIS); }
    // oven column: ESW 7010 / H 7840-60 BP / DGC 7840 HC Pro (obsidian black)
    c.b(10.90,z0,11.50,z1,0.08,2.40,fr,MAT.FRONT);
    c.b(10.925,z1,11.475,z1+0.02,0.80,0.941,C.black,MAT.BLACK);
    c.b(10.925,z1,11.475,z1+0.02,0.945,1.40,[0.07,0.07,0.08],MAT.BLACK); c.b(10.99,z1+0.02,11.41,z1+0.025,1.00,1.33,[0.14,0.14,0.15],MAT.GLASS===5?MAT.BLACK:MAT.BLACK);
    c.b(10.925,z1,11.475,z1+0.02,1.405,1.861,[0.07,0.07,0.08],MAT.BLACK); c.b(10.99,z1+0.02,11.41,z1+0.025,1.46,1.79,[0.14,0.14,0.15],MAT.BLACK);
    tall(11.50,12.12);
    c.solid(7.30,z0,12.12,z1+0.02);
    // Island: KMDA 7876-1 FL MattFinish hob, brass sink + tap, LED plinth; dishwasher G 27658 integrated
    const ix0=8.93, ix1=12.13, iz0=2.28, iz1=3.33; // island 3.20 m wide (owner), flush against the east wall (x 12.15): no walkway behind it
    c.b(ix0+0.08,iz0+0.08,ix1-0.08,iz1-0.08,0.0,0.10,[0.15,0.15,0.15],MAT.BLACK);
    c.b(ix0+0.08,iz0+0.07,ix1-0.08,iz1-0.07,0.005,0.03,EMI,MAT.EMIS);
    c.b(ix0,iz0,ix1,iz1,0.10,0.88,fr,MAT.FRONT);
    [9.5,10.1,10.7,11.3,11.9].forEach(x=>{ c.b(x-0.002,iz1,x+0.002,iz1+0.003,0.11,0.87,[0.55,0.53,0.50],MAT.PLAIN); c.b(x-0.002,iz0-0.003,x+0.002,iz0,0.11,0.87,[0.55,0.53,0.50],MAT.PLAIN); });
    c.b(ix0-0.02,iz0-0.02,ix1+0.02,iz1+0.02,0.88,0.92,C.taj,MAT.TAJ);
    c.b(9.15,2.545,9.95,3.065,0.921,0.924,[0.04,0.04,0.045],MAT.BLACK); c.b(9.20,2.785,9.90,2.825,0.924,0.926,[0.18,0.18,0.18],MAT.BLACK);
    c.b(10.35,2.52,11.05,2.95,0.921,0.924,[0.55,0.42,0.24],MAT.BRASS);
    c.cyl(10.70,2.40,0.025,0.92,1.30,C.brass,MAT.BRASS,12); c.b(10.685,2.40,10.715,2.66,1.27,1.30,C.brass,MAT.BRASS); c.cyl(10.70,2.66,0.018,1.18,1.30,C.brass,MAT.BRASS,10);
    c.solid(ix0-0.02,iz0-0.02,ix1+0.02,iz1+0.02);
    pendant(c,9.55,2.80,1.62); pendant(c,10.65,2.80,1.62);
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
    sp.cyl(4.20,0.725,0.19,0.899,0.905,[0.05,0.05,0.055],MAT.BLACK,24); sp.cyl(4.20,0.725,0.16,0.905,0.909,[0.30,0.30,0.31],MAT.BLACK,24);
    sp.cyl(4.20,0.58,0.02,0.90,1.12,C.brass,MAT.BRASS,10); sp.b(4.19,0.58,4.21,0.72,1.10,1.12,C.brass,MAT.BRASS);
    // Wäscheabwurf: round flap in the worktop, open shaft below (dark)
    sp.cyl(5.50,0.76,0.22,0.90,0.915,C.brass,MAT.BRASS,28); sp.cyl(5.50,0.76,0.20,0.915,0.92,[0.07,0.07,0.08],MAT.BLACK,28); sp.b(5.47,0.74,5.53,0.78,0.92,0.94,C.brass,MAT.BRASS);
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
    sp.glass(7.315,1.40,7.335,2.35,0.0,2.0); sp.b(7.305,1.38,7.345,1.42,0,2.02,C.black,MAT.BLACK); sp.b(7.305,2.33,7.345,2.37,0,2.02,C.black,MAT.BLACK); sp.b(7.305,1.38,7.345,2.37,1.98,2.02,C.black,MAT.BLACK); sp.b(7.305,1.38,7.345,2.37,0.98,1.0,C.black,MAT.BLACK);
    // Living: L-sofa, rug, coffee table, 3-sided wood fireplace (black)
    rug(c,4.75,4.25,7.10,6.55,[0.62,0.58,0.53]);
    sofa(c,4.30,3.45,7.00,4.40,'s',[0.80,0.77,0.72]); sofa(c,4.08,4.40,5.03,6.15,'e',[0.80,0.77,0.72]);
    box(c,5.45,4.85,6.65,5.65,0,0.34,C.walnut,MAT.WAL,true);
    c.b(7.48,5.98,8.29,7.25,0,0.40,[0.07,0.07,0.07],MAT.BLACK);
    c.glass(7.50,6.00,7.51,7.23,0.40,1.00); c.glass(7.50,6.00,8.27,6.01,0.40,1.00); c.glass(7.50,7.22,8.27,7.23,0.40,1.00);
    c.b(8.20,5.98,8.29,7.25,0.40,1.00,[0.07,0.07,0.07],MAT.BLACK);
    c.b(7.62,6.25,8.10,6.98,0.41,0.62,[0.95,0.5,0.1],MAT.FIRE); c.b(7.58,6.15,8.18,7.08,0.40,0.43,[0.15,0.13,0.12],MAT.PLAIN);
    c.b(7.48,5.98,8.29,7.25,1.00,1.12,[0.07,0.07,0.07],MAT.BLACK); c.b(7.63,6.33,8.14,6.90,1.12,2.40,[0.07,0.07,0.07],MAT.BLACK);
    c.solid(7.48,5.98,8.29,7.25);
    chair(c,6.2,7.55,'n',[0.62,0.50,0.40]); plant(c,4.4,7.95,1.1);
    // Dining: table for 6 + linear pendant
    { const x0=9.40,z0=5.45,x1=11.40,z1=6.45,i=0.10; // glass top, black legs
      c.glass(x0,z0,x1,z1,0.71,0.75);
      [[x0+i,z0+i],[x1-i,z0+i],[x0+i,z1-i],[x1-i,z1-i]].forEach(([x,z])=>c.b(x-0.03,z-0.03,x+0.03,z+0.03,0,0.71,C.black,MAT.BLACK)); c.solid(x0,z0,x1,z1); }
    [9.75,10.4,11.05].forEach(x=>{ chair(c,x,5.15,'s',[0.80,0.77,0.72]); chair(c,x,6.75,'n',[0.80,0.77,0.72]); });
    c.b(9.75,5.93,11.05,5.97,1.55,1.60,C.black,MAT.BLACK); c.b(9.77,5.935,11.03,5.965,1.545,1.55,EMI,MAT.EMIS);
    [9.9,10.9].forEach(x=>c.b(x-0.003,5.947,x+0.003,5.953,1.60,2.40,C.black,MAT.BLACK));
    plant(c,11.8,8.1,1.2);
    // Sep. WC
    const w=ctx('OG',0.0);
    travWall(w,0.50,0.48,2.44,0.50); wc(w,0.89,0.50,'s',[0.95,0.95,0.94],MAT.PLAIN); vanity(w,1.55,0.50,2.19,0.95,'n',1); // WC + round basin both on the N wall (plan OG: WC x≈0.89, basin x≈1.87)
    // Gang: wardrobe niche (Gard. per plan)
    wardrobe(ctx('OG',0.0),0.52,2.80,2.40,3.35,2.30,'s',[0.78,0.75,0.71]);
  }
  // ================= DG — bedrooms (+2.82) =================
  {
    const c=ctx('DG',2.82);
    // Zimmer 1
    bed(c,0.90,0.56,2.50,2.56,'n'); box(c,0.50,0.52,0.86,0.92,0,0.5,C.walnut,MAT.WAL,true); box(c,2.54,0.52,2.90,0.92,0,0.5,C.walnut,MAT.WAL,true);
    table(c,3.90,0.60,4.50,1.80,0.75,C.walnut,MAT.WAL); chair(c,3.62,1.2,'e');
    wardrobe(c,3.95,2.00,4.52,3.30,2.25,'w',[0.78,0.75,0.71]); rug(c,0.8,2.1,2.6,3.2);
    // Zimmer 2 (master): bed head west, walnut headboard panel, TV an Wand (documented label)
    c.b(8.28,5.30,8.40,7.90,0,1.20,C.walnut,MAT.WAL);
    bed(c,8.48,5.70,10.58,7.50,'w',C.walnut); box(c,8.45,5.20,8.95,5.62,0,0.48,C.walnut,MAT.WAL,true); box(c,8.45,7.58,8.95,8.00,0,0.48,C.walnut,MAT.WAL,true);
    tv(c,12.06,4.45,12.11,5.65,1.0,1.70); rug(c,9.0,5.3,11.2,7.9,[0.60,0.56,0.50]); plant(c,11.8,8.2,1.0);
    // Ankleide: wardrobes both sides (smoked walnut)
    wardrobe(c,6.80,0.55,7.40,3.90,2.30,'e'); wardrobe(c,8.76,0.55,9.34,3.90,2.30,'w'); box(c,7.80,1.70,8.36,2.50,0,0.45,C.fabricD,MAT.FABRIC,true);
    // Zimmer 3
    bed(c,4.12,6.30,6.12,7.72,'w'); box(c,4.10,7.78,4.55,8.18,0,0.5,C.walnut,MAT.WAL,true);
    table(c,5.80,5.42,7.00,6.00,0.75); chair(c,6.4,6.28,'n');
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
    c.b(11.55,1.80,12.07,2.60,0.921,0.924,[0.04,0.04,0.045],MAT.BLACK); c.b(11.79,1.85,11.83,2.55,0.924,0.926,[0.18,0.18,0.18],MAT.BLACK);
    c.b(11.62,2.95,12.02,3.40,0.921,0.924,[0.55,0.42,0.24],MAT.BRASS); c.cyl(12.02,3.18,0.022,0.92,1.25,C.brass,MAT.BRASS,10);
    c.b(11.77,0.60,12.12,2.45,1.52,2.20,C.walnut,MAT.WAL); c.b(11.76,0.62,11.77,2.43,1.51,1.52,EMI,MAT.EMIS);
    c.solid(11.50,0.60,12.12,3.60);
    c.b(9.76,0.60,10.36,2.40,0.08,2.35,fr,MAT.FRONT); c.b(9.76,0.60,10.36,2.40,0,0.08,[0.2,0.2,0.2],MAT.BLACK);
    c.b(10.36,1.25,10.38,1.81,0.90,1.50,[0.07,0.07,0.08],MAT.BLACK); c.b(10.36,0.62,10.365,1.20,0.1,2.3,[0.60,0.58,0.55],MAT.PLAIN);
    c.solid(9.76,0.60,10.36,2.40);
    table(c,10.60,4.20,11.80,5.00,0.75); chair(c,10.9,3.9,'s'); chair(c,11.5,3.9,'s'); chair(c,10.9,5.3,'n'); chair(c,11.5,5.3,'n');
    pendant(c,11.2,4.6,1.55);
    rug(c,8.9,5.4,10.9,7.8); sofa(c,8.35,5.50,9.25,7.65,'e',[0.72,0.69,0.64]); box(c,9.55,6.15,10.25,7.0,0,0.36,C.walnut,MAT.WAL,true);
    box(c,11.62,5.85,12.10,7.15,0,0.50,C.walnut,MAT.WAL,true); tv(c,11.84,6.0,11.88,7.0,0.62,1.20); plant(c,8.6,8.1,1.0);
    // Zimmer
    bed(c,4.12,5.10,6.12,6.70,'w'); box(c,4.10,4.72,4.50,5.05,0,0.5,C.walnut,MAT.WAL,true); box(c,4.10,6.76,4.50,7.16,0,0.5,C.walnut,MAT.WAL,true);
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
    // GIM: dark walls, rubber floor, rack, bench, dumbbells, rower, mirror
    const d=[0.18,0.18,0.19];
    g.b(8.21,4.80,12.24,4.82,0,2.58,d,MAT.PLAIN); g.b(12.22,4.8,12.24,8.72,0,2.58,d,MAT.PLAIN); g.b(8.2,8.70,12.24,8.72,0,2.58,d,MAT.PLAIN); g.b(8.20,5.85,8.22,8.72,0,2.58,d,MAT.PLAIN);
    g.b(9.0,4.82,11.8,4.84,0.3,2.3,[0.45,0.50,0.52],MAT.BLACK);
    [[10.6,6.4],[11.8,6.4],[10.6,7.5],[11.8,7.5]].forEach(([x,z])=>g.b(x-0.04,z-0.04,x+0.04,z+0.04,0,2.3,C.black,MAT.BLACK));
    g.b(10.56,6.36,11.84,6.44,2.26,2.3,C.black,MAT.BLACK); g.b(10.56,7.46,11.84,7.54,2.26,2.3,C.black,MAT.BLACK); g.cyl(11.2,6.95,0.02,1.42,1.46,[0.6,0.6,0.62],MAT.BLACK,6);
    g.b(10.5,6.93,11.9,6.97,1.42,1.46,[0.6,0.6,0.62],MAT.BLACK); g.solid(10.56,6.36,11.84,7.54);
    g.b(9.2,6.7,10.0,7.0,0,0.45,[0.12,0.12,0.12],MAT.BLACK); g.b(11.85,5.1,12.2,6.7,0,0.9,C.black,MAT.BLACK); g.solid(11.85,5.1,12.2,6.7);
    for(let i=0;i<6;i++) g.cyl(12.0,5.25+i*0.25,0.06,0.9,1.02,[0.22,0.22,0.23],MAT.BLACK,10);
    g.b(8.7,8.15,10.9,8.55,0,0.35,[0.15,0.15,0.16],MAT.BLACK); g.solid(8.7,8.15,10.9,8.55);
    // Keller shelving
    const k=ctx('UG',-5.75); [0.5,1.0,1.5,2.0].forEach(y=>k.b(4.45,4.85,7.85,5.3,y,y+0.03,[0.6,0.6,0.58],MAT.PLAIN));
    // Garages: cars (plans show three parking spaces)
    const u=ctx('UG',-6.45);
    const car=(x0,z0,col)=>{ u.b(x0,z0,x0+1.85,z0+4.70,0.25,0.85,col,MAT.PLAIN); u.b(x0+0.12,z0+1.3,x0+1.73,z0+3.6,0.85,1.40,[0.12,0.14,0.16],MAT.BLACK);
      [[0.2,0.8],[1.65,0.8],[0.2,3.9],[1.65,3.9]].forEach(([a,b])=>u.b(x0+a-0.12,z0+b-0.33,x0+a+0.12,z0+b+0.33,0,0.62,[0.08,0.08,0.08],MAT.BLACK)); u.solid(x0,z0,x0+1.85,z0+4.7); };
    car(5.1,12.0,[0.55,0.56,0.58]); car(8.2,12.0,[0.18,0.19,0.20]); car(12.2,12.0,[0.82,0.82,0.80]);
    // Eingang (room x 1.30-4.15, z 11.30-16.96, clear 3.30; plan shows no furniture) — design per owner ref. ug_eingang/garderobe_eingang.jpeg (viewed from the Gang towards the front door):
    // W wall = floor-to-ceiling cabinet wall, handle-less greige fronts in a warm oak/walnut frame, with a wood-lined open niche (bench + shoe shelves, coat rail,
    // two lit shelves) towards the door; window ug-1 (z 15.59-16.46) kept clear. E wall = floating wood console + tall brass-framed mirror. Rug, ceiling downlights.
    { const H=3.30, gz=[0.91,0.87,0.80], wd=[0.56,0.39,0.25], gap=[0.50,0.47,0.43], xb=1.30, xf=1.90;
      const cz0=11.30, cz1=13.70, nz0=13.72, nz1=15.30, ez=15.36; // tall cabinets | niche | end panel
      u.b(xb,cz0,xf-0.06,ez,0,0.08,[0.12,0.12,0.12],MAT.BLACK);                     // recessed plinth
      // tall cabinets: 4 doors × 0.60, split at 2.30 (lower tall doors + upper doors)
      u.b(xb,cz0,xf,cz1,0.08,H,gz,MAT.PLAIN);
      for(let i=1;i<4;i++){ const z=cz0+(cz1-cz0)*i/4; u.b(xf,z-0.002,xf+0.001,z+0.002,0.08,H,gap,MAT.PLAIN); }
      u.b(xf,cz0,xf+0.001,cz1,2.298,2.302,gap,MAT.PLAIN);
      // wood frame: separator between cabinets and niche, end panel next to the window, wood block above the niche
      u.b(xb,cz1,xf+0.02,nz0,0,H,wd,MAT.WAL); u.b(xb,nz1,xf+0.02,ez,0,H,wd,MAT.WAL);
      u.b(xb,nz0,xf+0.02,nz1,2.62,H,wd,MAT.WAL);
      // niche: wood back + sides, bench with cushion over open shoe shelves, coat rail with coats, two shelves with LED strips underneath
      u.b(xb,nz0,xb+0.02,nz1,0,2.62,wd,MAT.WAL);
      u.b(xb,nz0,xf,nz1,0,0.04,wd,MAT.WAL); u.b(xb,nz0,xf,nz1,0.20,0.23,wd,MAT.WAL); u.b(xb,nz0,xf,nz1,0.42,0.47,wd,MAT.WAL);
      [nz0+0.53,nz0+1.06].forEach(z=>u.b(xb,z-0.01,xf,z+0.01,0.04,0.42,wd,MAT.WAL));
      u.b(xb+0.02,nz0+0.02,xf-0.02,nz1-0.02,0.47,0.57,[0.86,0.82,0.74],MAT.FABRIC);
      for(let i=0;i<7;i++){ const z=nz0+0.12+i*0.21; u.b(xb+0.12,z-0.05,xb+0.40,z+0.05,(i%2?0.23:0.04),(i%2?0.31:0.12),i%3?[0.20,0.16,0.13]:[0.80,0.78,0.74],MAT.PLAIN); } // shoes
      u.cyl(xb+0.30,nz0+0.02,0.012,1.78,1.80,C.black,MAT.BLACK,6); u.b(xb+0.29,nz0,xb+0.31,nz1,1.78,1.80,C.black,MAT.BLACK); // coat rail
      [[0.20,[0.30,0.28,0.26],0.95],[0.33,[0.78,0.72,0.64],1.10],[0.46,[0.44,0.36,0.28],1.02],[0.60,[0.62,0.58,0.52],1.20]].forEach(([d,col,y0])=>{ const z=nz1-0.10-d;
        u.b(xb+0.14,z-0.025,xb+0.46,z+0.025,y0,1.70,col,MAT.FABRIC); u.b(xb+0.20,z-0.03,xb+0.40,z+0.03,1.70,1.76,col,MAT.FABRIC); }); // coats on hangers
      [2.02,2.34].forEach(y=>{ u.b(xb,nz0,xf-0.05,nz1,y,y+0.035,wd,MAT.WAL); u.b(xf-0.10,nz0+0.03,xf-0.07,nz1-0.03,y-0.004,y,EMI,MAT.EMIS); });
      plant(u,xb+0.30,nz0+0.35,0.35); u.b(xb+0.15,nz1-0.45,xb+0.35,nz1-0.25,2.375,2.52,[0.20,0.19,0.18],MAT.BLACK);
      u.solid(xb,cz0,xf+0.02,ez);
      // E wall: tall mirror (thin brass frame) + floating wood console in front of it
      const mx=4.15, mz0=14.35, mz1=15.25;
      u.b(mx-0.025,mz0-0.02,mx,mz1+0.02,0.08,2.30,C.brass,MAT.BRASS); u.b(mx-0.03,mz0,mx-0.025,mz1,0.10,2.28,[0.52,0.55,0.56],MAT.BLACK);
      u.b(mx-0.42,mz0-0.20,mx-0.03,mz1+0.20,0.45,0.85,wd,MAT.WAL); u.b(mx-0.425,mz0-0.15,mx-0.42,mz1+0.15,0.55,0.57,[0.20,0.14,0.10],MAT.WAL); u.solid(mx-0.42,mz0-0.20,mx,mz1+0.20);
      rug(u,2.10,13.10,3.30,15.70,[0.70,0.55,0.47]);
      plant(u,3.80,16.55,0.8);
      [12.2,13.9,15.6].forEach(z=>{ u.cyl(2.72,z,0.06,H-0.006,H-0.001,EMI,MAT.EMIS,16); });
    }
  }
  // ================= DT =================
  {
    const c=ctx('DT',5.70);
    sofa(c,4.40,0.55,8.20,1.50,'s',[0.80,0.77,0.72]); rug(c,4.6,1.6,8.0,3.6); box(c,5.40,2.30,6.80,3.00,0,0.34,C.walnut,MAT.WAL,true);
    // gas fireplace — location still open per plan note; placed at sketched symbol
    c.b(7.10,6.90,8.20,7.45,0,0.35,[0.07,0.07,0.07],MAT.BLACK); c.glass(7.12,6.90,8.18,6.91,0.35,0.85); c.b(7.2,6.95,8.1,7.4,0.36,0.52,[0.95,0.5,0.1],MAT.FIRE);
    c.b(7.10,6.90,8.20,7.45,0.85,1.00,[0.07,0.07,0.07],MAT.BLACK); c.b(7.40,7.05,7.90,7.35,1.0,2.2,[0.07,0.07,0.07],MAT.BLACK); c.solid(7.1,6.9,8.2,7.45);
    sofa(c,6.70,5.15,8.40,5.95,'s',[0.62,0.50,0.40]);
    table(c,3.20,5.80,4.90,6.80,0.75); [3.55,4.55].forEach(x=>{chair(c,x,5.5,'s');chair(c,x,7.1,'n');});
    plant(c,8.1,8.4,1.1); plant(c,2.8,0.8,0.9);
    // Du/WC
    shower(c,0.46,0.46,2.02,1.40,['n','w','e'],[0.46,1.39,1.30,1.41]); vanity(c,0.46,1.70,0.90,2.50,'w',1); wc(c,2.02,2.35,'w');
    // Terrace: loungers, table, planters
    const t=ctx('DT',5.70);
    [13.1,14.0].forEach(x=>{ t.b(x,1.0,x+0.72,2.95,0,0.32,[0.85,0.83,0.80],MAT.FABRIC); t.b(x,1.0,x+0.72,1.5,0.32,0.62,[0.85,0.83,0.80],MAT.FABRIC); t.solid(x,1.0,x+0.72,2.95); });
    table(t,10.30,6.10,12.30,7.10,0.74,[0.55,0.53,0.50],MAT.STONE); [10.7,11.3,11.9].forEach(x=>{chair(t,x,5.8,'s',[0.3,0.3,0.3]);chair(t,x,7.4,'n',[0.3,0.3,0.3]);});
    [9.2,14.3].forEach(x=>plant(t,x,11.3,1.2));
  }
};

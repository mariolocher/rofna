'use strict';
// Shared scene-building helpers for the kitchen scenes (fronts, walls with openings, windows, camera views).
window.StudioKit = function(M,WT){
  let tag = 0;
  const box = (slot,x0,y0,z0,x1,y1,z1,faces,pick)=>{ M.tag = ++tag; M.box(slot,x0,y0,z0,x1,y1,z1,faces,pick); };
  const G = 0.002, TH = 0.019;                      // 2 mm joint, 19 mm front
  // door/drawer front on a z-facing plane: 'S' looks towards +z, 'N' towards -z
  function front(slot,face,x0,x1,y0,y1,plane,pick){
    if(face==='S') box(slot,x0+G,y0+G,plane,x1-G,y1-G,plane+TH,'xXyYZ',pick);
    else box(slot,x0+G,y0+G,plane-TH,x1-G,y1-G,plane,'xXyYz',pick);
  }
  // front on an x-facing plane: 'E' looks towards +x, 'W' towards -x (z0..z1 along the run)
  function frontX(slot,face,z0,z1,y0,y1,plane,pick){
    if(face==='E') box(slot,plane,y0+G,z0+G,plane+TH,y1-G,z1-G,'zZyYX',pick);
    else box(slot,plane-TH,y0+G,z0+G,plane,y1-G,z1-G,'zZyYx',pick);
  }
  function grid(slot,face,x0,x1,rows,plane,cols,pick){
    for(let r=0;r<rows.length;r++) for(let c=0;c<cols;c++) front(slot,face,x0+(x1-x0)*c/cols,x0+(x1-x0)*(c+1)/cols,rows[r][0],rows[r][1],plane,pick);
  }
  // wall with openings. axis 'z': wall runs along z at x p0..p1; axis 'x': runs along x at z p0..p1
  function wall(axis,a0,a1,p0,p1,ops,top,y0){
    y0=y0||0;
    const b=(u0,u1,ya,yb)=> axis==='z' ? box('walls',p0,ya,u0,p1,yb,u1,null,'walls') : box('walls',u0,ya,p0,u1,yb,p1,null,'walls');
    let cur=a0; ops=ops.slice().sort((p,q)=>p.a-q.a);
    for(const o of ops){ if(o.a>cur) b(cur,o.a,y0,top); if(o.sill>y0) b(o.a,o.b,y0,o.sill); if(o.head<top) b(o.a,o.b,o.head,top); cur=o.b; }
    if(cur<a1) b(cur,a1,y0,top);
  }
  // window: white frame + bright sky pane + inner sill; plane = coordinate of the pane along the wall normal
  function win(axis,plane,o,mull){
    const f=0.06, d=0.07, rect=(u0,u1,y0,y1,dd)=> axis==='z' ? box('frame',plane-dd,y0,u0,plane+dd,y1,u1) : box('frame',u0,y0,plane-dd,u1,y1,plane+dd);
    rect(o.a,o.b,o.sill,o.sill+f,d); rect(o.a,o.b,o.head-f,o.head,d); rect(o.a,o.a+f,o.sill,o.head,d); rect(o.b-f,o.b,o.sill,o.head,d);
    const n=mull||1; for(let i=1;i<n;i++){ const u=o.a+(o.b-o.a)*i/n; rect(u-0.03,u+0.03,o.sill,o.head,d*0.8); }
    if(axis==='z') box('sky',plane-0.01,o.sill+f,o.a+f,plane+0.01,o.head-f,o.b-f,'xX'); else box('sky',o.a+f,o.sill+f,plane-0.01,o.b-f,o.head-f,plane+0.01,'zZ');
    if(o.sill>0.3){ const s=o.sill; if(axis==='z') box('frame',plane-WT/2-0.03,s-0.03,o.a-0.02,plane+0.0,s,o.b+0.02); else box('frame',o.a-0.02,s-0.03,plane-WT/2-0.03,o.b+0.02,s,plane); }
  }
  const view=(eye,target,fov)=>{ const dx=eye[0]-target[0],dy=eye[1]-target[1],dz=eye[2]-target[2],d=Math.hypot(dx,dy,dz); return {target,yaw:Math.atan2(dx,dz),pitch:Math.asin(dy/d),dist:d,fov:fov||0.95}; };
  return {box,front,frontX,grid,wall,win,view};
};

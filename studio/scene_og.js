'use strict';
// OG main kitchen (x 7.30-12.12 north run, island x 8.93-12.13) – dimensions from viewer/design.js / the plan, composition from source/kitchen/k_OG renders.
// World: x = plan right, z = plan down, y = up, OG FFL = 0.  Every surface belongs to a material slot; "roles" are the slots the user can restyle.
window.__sceneOG = function(){
  const M = new StudioMesh();
  const CEIL = 2.40, WT = 0.45;
  const {box,front,grid,wall,win,view} = StudioKit(M,WT);

  // ================= room shell (OG living; context only – kept simple, not part of the kitchen design) =================
  const X0=4.0, X1=12.15, Z1=8.55;
  box('floor',X0,-0.12,0,12.6,-0.001,9.0,'Y','floor');
  box('kfloor',7.25,-0.01,WT,12.15,0,4.6,'Y','kfloor');          // kitchen-zone floor (the owner's renders show large-format ceramic here)
  box('ceiling',X0,CEIL,0,12.6,CEIL+0.2,9.0,'y');
  // north wall (kitchen wall) – plain
  wall('x',X0,12.6,0,WT,[],CEIL);
  // east wall: windows per model openings (E side)
  const E=[{a:1.32,b:2.08,sill:0,head:2.08},{a:2.54,b:3.50,sill:0.98,head:2.08},{a:3.94,b:8.55,sill:0,head:2.08}];
  wall('z',0,9.0,12.15,12.6,E,CEIL);
  win('z',12.375,E[0],1); win('z',12.375,E[1],1); win('z',12.375,E[2],4);
  // south wall: glazing x 6.42-12.6
  const S=[{a:6.42,b:12.15,sill:0,head:2.08}];
  wall('x',X0,12.6,Z1,Z1+WT,S,CEIL); win('x',Z1+WT/2,S[0],5);
  // west boundary + Spensa partition (door x 7.25, z 1.38-2.37)
  wall('z',WT,Z1,X0-0.05,X0,[],CEIL);
  wall('z',WT,3.3,7.25,7.40,[{a:1.38,b:2.37,sill:0,head:2.0}],CEIL);
  wall('x',X0,7.25,3.15,3.30,[],CEIL);

  // ================= north run (z 0.45 wall .. 1.06 carcass, fronts to 1.079) =================
  const z0=WT, zc=1.06, xa=7.30, xb=12.12, ph=0.08;
  box('plinth',xa,0,z0,xb,ph,zc-0.06,null);
  const carcass=(x0,x1,y0,y1)=>box('carcass',x0,y0,z0,x1,y1,zc,null,'carcass');
  const tallUnit=(x0,x1)=>{ carcass(x0,x1,ph,CEIL); front('tall','S',x0,x1,ph,2.0,zc,'tall'); front('tall','S',x0,x1,2.0,CEIL,zc,'tall'); };
  tallUnit(7.30,7.90);   // K 7777 B integrated fridge
  tallUnit(7.90,8.50);   // larder
  // base run under the niche
  carcass(8.50,10.90,ph,0.88);
  grid('front','S',8.50,10.90,[[ph,0.50],[0.50,0.88]],zc,4,'front');
  box('worktop',8.50,0.88,z0,10.90,0.92,zc+0.02,null,'worktop');
  // Taj Mahal niche: backsplash, glass cabinets (smoked walnut frames), LED, hatches above
  box('backsplash',8.50,0.92,z0,10.90,1.50,z0+0.02,'zZxX','backsplash');
  box('backsplash',8.50,1.50-0.001,z0,10.90,1.50,0.84,'y');
  box('carcass',8.50,1.50,z0,10.90,2.22,0.81,null,'carcass');
  for(let i=0;i<4;i++){ const a=8.50+i*0.6, b=a+0.6, g=0.004, fw=0.035;
    box('wallcab',a+g,1.52,0.81,b-g,2.20,0.83,null,'wallcab');                      // frame (carries the wood/colour)
    box('glass',a+g+fw,1.52+fw,0.83,b-g-fw,2.20-fw,0.835,'Z','wallcab');            // smoked glass pane
  }
  box('led',8.52,1.495,z0+0.02,10.88,1.50,0.80,'y');
  for(let i=0;i<4;i++) front('tall','S',8.50+i*0.6,8.50+(i+1)*0.6,2.22,CEIL,0.81,'tall');
  // oven column x 10.90-11.50: drawer, warming drawer, oven, steam oven, hatch
  carcass(10.90,11.50,ph,CEIL);
  front('tall','S',10.90,11.50,ph,0.78,zc,'tall');
  const ap=(y0,y1,slot)=>box(slot||'appliance',10.925,y0,zc,11.475,y1,zc+0.02,'xXyYZ');
  ap(0.80,0.941); ap(0.945,1.40); ap(1.405,1.861);
  box('glass',10.99,1.00,zc+0.02,11.41,1.33,zc+0.025,'Z'); box('glass',10.99,1.46,zc+0.02,11.41,1.79,zc+0.025,'Z');
  box('steel',10.99,1.37,zc+0.02,11.41,1.385,zc+0.04,null); box('steel',10.99,1.83,zc+0.02,11.41,1.845,zc+0.04,null);
  front('tall','S',10.90,11.50,1.87,CEIL,zc,'tall');
  tallUnit(11.50,12.12);

  // ================= island x 8.93-12.13, z 2.28-3.33 =================
  const ix0=8.93, ix1=12.13, iz0=2.28, iz1=3.33;
  box('plinth',ix0+0.08,0,iz0+0.08,ix1-0.08,0.10,iz1-0.08,null);
  box('led',ix0+0.08,0.005,iz0+0.07,ix1-0.08,0.03,iz1-0.07,null);
  box('carcass',ix0,0.10,iz0,ix1,0.88,iz1,null,'carcass');
  grid('front','S',ix0,ix1,[[0.10,0.50],[0.50,0.88]],iz1,5,'front');
  grid('front','N',ix0,ix1,[[0.10,0.50],[0.50,0.88]],iz0,5,'front');
  box('front',ix0-0.019,0.10+0.002,iz0+0.002,ix0,0.88-0.002,iz1-0.002,'xXyYzZ','front');   // west end panel
  // worktop with sink cut-out (brass basin x 10.35-11.05, z 2.52-2.95)
  const tx0=ix0-0.02, tx1=ix1+0.02, tz0=iz0-0.02, tz1=iz1+0.02, sx0=10.35, sx1=11.05, sz0=2.52, sz1=2.95;
  box('worktop',tx0,0.88,tz0,sx0,0.92,tz1,null,'worktop'); box('worktop',sx1,0.88,tz0,tx1,0.92,tz1,null,'worktop');
  box('worktop',sx0,0.88,tz0,sx1,0.92,sz0,null,'worktop'); box('worktop',sx0,0.88,sz1,sx1,0.92,tz1,null,'worktop');
  box('sink',sx0,0.80,sz0,sx1,0.81,sz1,'Y'); box('sink',sx0,0.80,sz0,sx0+0.005,0.92,sz1,'X'); box('sink',sx1-0.005,0.80,sz0,sx1,0.92,sz1,'x');
  box('sink',sx0,0.80,sz0,sx1,0.92,sz0+0.005,'Z'); box('sink',sx0,0.80,sz1-0.005,sx1,0.92,sz1,'z');
  M.cyl('brass',10.70,2.40,0.022,0.92,1.30,16); box('brass',10.685,1.27,2.40,10.715,1.30,2.66,null); M.cyl('brass',10.70,2.66,0.017,1.18,1.30,12);
  box('led',tx0,0.862,iz1+0.012,tx1,0.878,iz1+0.022,null); // warm LED under the front overhang
  box('led',tx0,0.862,iz0-0.022,tx1,0.878,iz0-0.012,null);
  // induction hob with downdraft strip
  box('appliance',9.15,0.92,2.545,9.95,0.924,3.065,'Y'); box('glass',9.20,0.924,2.785,9.90,0.926,2.825,'Y');

  // ---- bounds are taken from the geometry; views ----
  const views = {
    'Island':        view([7.5,1.5,7.5],[10.6,1.0,1.8],0.95),
    'Kitchen wall':  view([9.6,1.55,6.6],[9.6,1.15,0.5],0.85),
    'Along the run': view([7.9,1.55,4.6],[11.2,1.15,0.9],0.95),
    'Niche':         view([9.7,1.45,3.9],[9.7,1.35,0.5],0.60),
    'Overview':      view([6.0,2.05,8.3],[10.0,0.9,1.6],1.0)
  };
  // ---- UI roles: which library groups each can take ----
  const WOOD=['wood'], FR=['lacquer','laminate','fenix','wood','acrylic','metallic','stone','glass'], TOPS=['stone','worktop','wood','metallic'];
  const roles = [
    {id:'front',label:'Base units & island fronts',groups:FR,want:'v'},
    {id:'tall',label:'Tall units & top hatches',groups:FR,want:'v'},
    {id:'wallcab',label:'Wall-cabinet frames',groups:FR,want:'v'},
    {id:'worktop',label:'Worktops',groups:TOPS,want:'u'},
    {id:'backsplash',label:'Backsplash niche',groups:TOPS,want:'u'},
    {id:'carcass',label:'Carcass & joints',groups:['lacquer'],want:'u'},
    {id:'floor',label:'Floor (living)',groups:['wood','stone','laminate'],want:'u'},
    {id:'kfloor',label:'Floor in kitchen zone',groups:['wood','stone','laminate'],want:'u'},
    {id:'walls',label:'Walls',groups:['lacquer'],want:'u'}
  ];
  // defaults: library label -> role (owner's design: greige lacquer, Taj Mahal, smoked walnut, smoked oak)
  const defaults = {front:'134 olive grey', tall:'134 olive grey', wallcab:'320 walnut natural', worktop:'683 taj mahal sanded', backsplash:'683 taj mahal sanded',
    carcass:'273 platinum', floor:'266 wild oak barrique', kfloor:'266 wild oak barrique', walls:'122 nimbus'};
  const fixed = {
    plinth:{color:'#16161a',rough:0.6}, appliance:{color:'#17181c',rough:0.18,spec:0.5,noShadow1:true}, glass:{color:'#0b0c10',rough:0.04,spec:0.3,noShadow:true},
    steel:{color:'#b9bcc0',rough:0.3,metal:1}, brass:{color:'#b8905a',rough:0.28,metal:1}, sink:{color:'#b8905a',rough:0.35,metal:1},
    frame:{color:'#f3f1ec',rough:0.6}, ceiling:{color:'#f2f0eb',rough:0.9,noShadow1:true}, sky:{color:'#dfeaf7',emis:3.2,noShadow:true},
    led:{color:'#ffd9a0',emis:2.2,noShadow:true}
  };
  return {mesh:M, roles, defaults, fixed, views, id:'OG', title:'OG main kitchen'};
};

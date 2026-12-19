'use strict';
// EG rental galley – dimensions from source/kitchen/k_EG (Holzin AG plan 07.10.2026: Grundriss 1:25, Ansicht A tall wall, Ansicht B run),
// composition from the k_EG renders. World: x plan right, z plan down, y up, EG FFL = 0 (house level -2.75).
window.__sceneEG = function(){
  const M = new StudioMesh();
  const CEIL = 2.35, WT = 0.45, PH = 0.108;
  const {box,front,frontX,wall,win,view} = StudioKit(M,WT);

  // ---------- room shell (context only) ----------
  box('floor',8.3,-0.12,0,12.6,0,9.0,'Y','floor');
  box('ceiling',8.3,CEIL,0,12.6,CEIL+0.2,9.0,'y');
  wall('x',8.3,12.6,0,0.5,[],CEIL);                                   // north wall (inner face z 0.5)
  const E=[{a:2.505,b:3.655,sill:1.275,head:2.075},{a:4.0,b:5.36,sill:0.63,head:2.03},{a:5.94,b:6.9,sill:1.43,head:2.03},{a:7.5,b:8.3,sill:0,head:2.03}];
  wall('z',0,9.0,12.15,12.6,E,CEIL);
  win('z',12.375,E[0],1); win('z',12.375,E[1],2); win('z',12.375,E[2],1); win('z',12.375,E[3],2);
  wall('x',8.3,12.6,8.55,9.0,[],CEIL);                                // south wall
  wall('z',3.45,8.55,8.3,8.4,[],CEIL);                                // west wall of the living/dining part
  wall('z',0.5,3.45,9.68,9.825,[],CEIL);                              // partition behind the tall wall (Zimmer / Gang side)

  // ---------- tall wall (Ansicht A): x 9.825-10.435, z 0.555-3.415, depth 610 ----------
  const tx0=9.825, tx1=10.415, tz0=0.555, tz1=3.415;
  box('plinth',tx0,0,tz0,tx1-0.06,PH,tz1);
  box('carcass',tx0,PH,tz0,tx1,CEIL,tz1,null,'carcass');
  // columns along z (mm from plan): 55 | 600 fridge | 600 oven | 350 pantry | 600 | 600 | 55
  const cols=[[0.610,1.210,'fridge'],[1.210,1.810,'oven'],[1.810,2.160,'pantry'],[2.160,2.760,'door'],[2.760,3.360,'door']];
  for(const [a,b,k] of cols){
    frontX('tall','E',a,b,PH,0.88,tx1,'tall');                         // lower doors / drawers (3 IZ under the oven)
    if(k==='oven'){
      frontX('tall','E',a,b,1.49,CEIL-0.005,tx1,'tall');               // push door above (Backblecheinteilung)
      // Miele H 7860 BP in the niche y 0.90-1.49
      box('appliance',tx1,0.90,a+0.002,tx1+0.022,1.49,b-0.002,'zZyYX');
      box('glass',tx1+0.022,0.94,a+0.04,tx1+0.026,1.42,b-0.04,'X');
      box('appliance',tx1+0.022,1.43,a+0.04,tx1+0.03,1.47,b-0.04,'X');  // display strip
      box('steel',tx1+0.022,1.40,a+0.06,tx1+0.045,1.415,b-0.06,null);   // door handle
    } else frontX('tall','E',a,b,0.90,CEIL-0.005,tx1,'tall');
  }
  box('rail',tx1,0.875,tz0,tx1+0.026,0.895,tz1);                       // aluminium grip rail at 0.89

  // ---------- run (Ansicht B): x 11.54-12.15, z 0.541-3.46, worktop 0.92, backsplash to 1.22 ----------
  const rx0=11.54, rx1=12.15, rz0=0.541, rz1=3.46;
  box('plinth',rx0+0.06,0,rz0,rx1,PH,rz1);
  box('carcass',rx0,PH,rz0,rx1,0.88,rz1,null,'carcass');
  // 150 filler | 600 dishwasher | 600 sink / bins | 400 drawers | 850 hob drawers | 300 spice pull-out
  const segs=[0.541,0.691,1.291,1.891,2.291,3.141,3.441];
  for(let i=0;i<segs.length-1;i++){
    frontX('front','W',segs[i],segs[i+1],PH,0.725,rx0,'front');       // lower
    frontX('front','W',segs[i],segs[i+1],0.735,0.878,rx0,'front');    // top strip (Frontblende / drawer)
  }
  box('rail',rx0-0.012,0.725,rz0,rx0,0.735,3.441);
  // worktop with sink cut-out (basin x 11.66-12.06, z 1.38-1.80)
  const wx0=rx0-0.02, sx0=11.66, sx1=12.06, sz0=1.38, sz1=1.80;
  box('worktop',wx0,0.88,rz0,rx1,0.92,sz0,null,'worktop'); box('worktop',wx0,0.88,sz1,rx1,0.92,rz1+0.0,null,'worktop');
  box('worktop',wx0,0.88,sz0,sx0,0.92,sz1,null,'worktop'); box('worktop',sx1,0.88,sz0,rx1,0.92,sz1,null,'worktop');
  box('sink',sx0,0.78,sz0,sx1,0.79,sz1,'Y'); box('sink',sx0,0.78,sz0,sx0+0.004,0.92,sz1,'X'); box('sink',sx1-0.004,0.78,sz0,sx1,0.92,sz1,'x');
  box('sink',sx0,0.78,sz0,sx1,0.92,sz0+0.004,'Z'); box('sink',sx0,0.78,sz1-0.004,sx1,0.92,sz1,'z');
  box('backsplash',rx1-0.02,0.92,rz0,rx1,1.22,rz1,'xzZ','backsplash');
  M.cyl('steel',12.02,1.59,0.016,0.92,1.26,12); box('steel',11.80,1.245,1.585,12.02,1.265,1.595,null); M.cyl('steel',11.80,1.59,0.012,1.10,1.265,10);
  // induction hob with downdraft (Miele KMDA 7676): centred on the 850 unit
  box('appliance',11.62,0.92,2.326,12.14,0.924,3.106,'Y'); box('glass',11.84,0.924,2.46,11.92,0.926,2.97,'Y');

  const views = {
    'Aisle':     view([10.95,1.55,5.8],[11.0,1.3,1.0],0.95),
    'Tall wall': view([11.45,1.5,2.4],[9.9,1.35,2.0],1.0),
    'Run':       view([10.75,1.5,0.95],[12.1,0.95,2.6],0.95),
    'Window':    view([10.9,1.5,1.7],[12.4,1.4,3.1],0.9),
    'Overview':  view([9.9,2.1,6.9],[11.2,0.9,1.6],1.0)
  };
  const FR=['lacquer','laminate','fenix','wood','acrylic','metallic','stone','glass'], TOPS=['stone','worktop','wood','metallic'];
  const roles = [
    {id:'tall',label:'Tall wall fronts',groups:FR,want:'v'},
    {id:'front',label:'Base run fronts',groups:FR,want:'v'},
    {id:'worktop',label:'Worktop',groups:TOPS,want:'u'},
    {id:'backsplash',label:'Backsplash',groups:TOPS,want:'u'},
    {id:'carcass',label:'Carcass & joints',groups:['lacquer'],want:'u'},
    {id:'floor',label:'Floor',groups:['wood','stone','laminate'],want:'u'},
    {id:'walls',label:'Walls',groups:['lacquer'],want:'u'}
  ];
  const defaults = {front:'134 olive grey', tall:'134 olive grey', worktop:'683 taj mahal sanded', backsplash:'683 taj mahal sanded',
    carcass:'273 platinum', floor:'315 northern oak', walls:'122 nimbus'};
  const fixed = {
    plinth:{color:'#16161a',rough:0.6}, appliance:{color:'#17181c',rough:0.18,spec:0.5,noShadow1:true}, glass:{color:'#0b0c10',rough:0.04,spec:0.3,noShadow:true},
    steel:{color:'#c3c6c9',rough:0.18,metal:1}, sink:{color:'#7f8183',rough:0.55,spec:0.1}, rail:{color:'#aeb1b4',rough:0.35,metal:1},
    frame:{color:'#f3f1ec',rough:0.6}, ceiling:{color:'#f2f0eb',rough:0.9,noShadow1:true}, sky:{color:'#dfeaf7',emis:3.2,noShadow:true},
    led:{color:'#ffd9a0',emis:2.2,noShadow:true}, brass:{color:'#b8905a',rough:0.28,metal:1}
  };
  return {mesh:M, roles, defaults, fixed, views, id:'EG', title:'EG rental galley'};
};

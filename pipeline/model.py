import pickle, numpy as np, cv2, json, re
from scipy import ndimage
from build import R,OFF,W,H,px,BF
res=pickle.load(open('data/floors2.pkl','rb'))
LEV={'UG':-6.45,'EG':-2.75,'OG':0.0,'DG':2.82,'DT':5.70}
CEIL={'UG':-3.15,'EG':-0.40,'OG':2.40,'DG':5.17,'DT':None}
HEAD={'UG':2.13,'EG':2.03,'OG':2.08,'DG':2.03,'DT':2.20}
RECT=(0,0,12.60,9.00)
def tomask(poly):
    mk=np.zeros((H,W),np.uint8); cv2.fillPoly(mk,[np.array([px(q) for q in poly],np.int32)],1); return mk
def oprect(o):
    return (o['a'],o['lo'],o['b'],o['hi']) if o['horiz'] else (o['lo'],o['a'],o['hi'],o['b'])
def match_label(labs,side,along,key,span):
    best=None
    for k,v,(lx,ly),mid in labs:
        if k!=key: continue
        s=('N' if ly<-0.3 else 'S' if ly>9.3 else None) if abs(lx-6)<8 and (ly<-0.3 or ly>9.3) else None
        s2=('W' if lx<-0.3 else 'E' if lx>12.9 else None)
        if side in 'NS' and s!=side: continue
        if side in 'EW' and s2!=side: continue
        a=mid
        dd=abs(a-along)
        if dd<=max(1.2,span/2+0.6) and (best is None or dd<best[0]): best=(dd,v)
    return best[1] if best else None
out={'floors':[]}
for n,r in res.items():
    mask=r['mask'].copy()
    ffl=LEV[n]
    # label mids
    labs=[]
    for k,v,(lx,ly) in r['labels']:
        labs.append((k,v,(lx,ly), None))
    # recompute mids: horizontal -> x+0.6 ; rotated -> y-0.6 (text grows upward)
    L2=[]
    for k,v,(lx,ly),_ in labs:
        if -0.3<=lx<=12.9: L2.append((k,v,(lx,ly),lx+0.55))
        else: L2.append((k,v,(lx,ly),ly-0.55))
    openings=[]
    closed=mask.copy()
    if n in ('EG','OG','DG'):
        x0,y0,x1,y1=RECT; band=0.45
        sides={'N':((x0,y0),(x1,y0),(0,1)),'S':((x0,y1),(x1,y1),(0,-1)),'W':((x0,y0),(x0,y1),(1,0)),'E':((x1,y0),(x1,y1),(-1,0))}
        for sd,(pa,pb,nv) in sides.items():
            L=np.hypot(pb[0]-pa[0],pb[1]-pa[1]); steps=int(L/0.02)
            cov=[]
            for i in range(steps+1):
                t=i/steps; X=pa[0]+(pb[0]-pa[0])*t; Y=pa[1]+(pb[1]-pa[1])*t
                hit=False
                for dp in (0.05,0.2,0.35):
                    q=px((X+nv[0]*dp,Y+nv[1]*dp))
                    if mask[q[1],q[0]]: hit=True
                cov.append(hit)
            i=0
            while i<len(cov):
                if not cov[i]:
                    j=i
                    while j<len(cov) and not cov[j]: j+=1
                    a=i*L/steps; b=(j-1)*L/steps
                    if b-a>0.3:
                        if sd in 'NS':
                            rx=(pa[0]+a,pa[1]+(0 if sd=='N' else -band),pa[0]+b,pa[1]+(band if sd=='N' else 0)); along=pa[0]+(a+b)/2
                        else:
                            rx=(pa[0]+(0 if sd=='W' else -band),pa[1]+a,pa[0]+(band if sd=='W' else 0),pa[1]+b); along=pa[1]+(a+b)/2
                        fst=match_label(L2,sd,along,'FST',b-a); fbr=match_label(L2,sd,along,'FBR',b-a)
                        head=(fst-ffl) if fst is not None else HEAD[n]
                        sill=max(0.0,(fbr-ffl)) if fbr is not None else (0.0 if sd=='S' else 0.9)
                        if sill<0.06: sill=0.0
                        openings.append(dict(r=[round(v,3) for v in rx],ext=True,side=sd,sill=round(sill,2),head=round(head,2),src='documented' if fbr is not None else 'assumed'))
                    i=j
                else: i+=1
        cv2.rectangle(closed,px((x0,y0)),px((x1,y1)),1,int(band*R*2))
    for o in r['ops']:
        rx=oprect(o)
        wid=o['b']-o['a']
        if not o['ext'] and wid>1.35: continue
        cx,cy=(rx[0]+rx[2])/2,(rx[1]+rx[3])/2
        if 0.3<cx<2.5 and 3.3<cy<7.1 and n!='DT': continue
        if n in ('EG','OG','DG') and o['ext']: 
            # exterior handled by band except annex etc
            if rx[0]<12.5 and rx[1]<8.9 and rx[2]>0.1 and rx[3]>0.1: continue
        side=None
        head=HEAD[n] if o['ext'] else 2.0
        if n=='UG' and o['ext']:
            head=2.13
        openings.append(dict(r=[round(v,3) for v in rx],ext=o['ext'],side=side,sill=0.0 if not o['ext'] or n in('UG','DT') else 0.9,head=round(head,2),src='assumed' if o['ext'] else 'plan'))
    for op in openings:
        a=op['r']; cv2.rectangle(closed,px((a[0],a[1])),px((a[2],a[3])),1,-1)
    free=1-closed
    lab,nl=ndimage.label(free)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))
    comps=[]
    for i in range(1,nl+1):
        if i in border: continue
        cm=(lab==i).astype(np.uint8)
        area=cm.sum()/R/R
        if area<1.0: continue
        cnts,_=cv2.findContours(cm,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        c=max(cnts,key=cv2.contourArea)
        ap=cv2.approxPolyDP(c,0.04*R,True)[:,0,:]
        pts=[[round(x/R-OFF,3),round(y/R-OFF,3)] for x,y in ap]
        ys,xs=np.nonzero(cm)
        comps.append(dict(area=round(area,2),pts=pts,c=[round(xs.mean()/R-OFF,2),round(ys.mean()/R-OFF,2)],bbox=[round(xs.min()/R-OFF,2),round(ys.min()/R-OFF,2),round(xs.max()/R-OFF,2),round(ys.max()/R-OFF,2)]))
    # match names by area (greedy on smallest relative error)
    names=dict(BF[n]); pairs=[]
    for ci,c in enumerate(comps):
        for nm,a in names.items(): pairs.append((abs(c['area']-a)/a,ci,nm))
    pairs.sort(); used=set(); usedn=set()
    for e,ci,nm in pairs:
        if ci in used or nm in usedn or e>0.35: continue
        comps[ci]['name']=nm; comps[ci]['bf']=names[nm]; comps[ci]['err']=round(e,2); used.add(ci); usedn.add(nm)
    fp=(1-(lab>0)*np.isin(lab,list(border)).astype(np.uint8)).astype(np.uint8)
    fp=((closed>0)|((lab>0)&~np.isin(lab,list(border)))).astype(np.uint8)
    cnts,_=cv2.findContours(fp,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    fps=[[[round(x/R-OFF,3),round(y/R-OFF,3)] for x,y in cv2.approxPolyDP(c,0.03*R,True)[:,0,:]] for c in cnts if cv2.contourArea(c)>R*R*0.5]
    walls=[dict(k=k,pts=[[round(x,3),round(y,3)] for x,y in pts]) for k,pts in r['polys']]
    out['floors'].append(dict(name=n,ffl=LEV[n],ceil=CEIL[n],walls=walls,openings=openings,rooms=comps,footprints=fps))
    print(n,'openings',len(openings),'rooms',[(c.get('name','?'),c['area'],c.get('err')) for c in comps])
json.dump(out,open('data/model_raw.json','w'))
for f in out['floors']:
    im=np.full((H,W,3),255,np.uint8)
    m=res[f['name']]['mask']; im[m>0]=(0,0,0)
    for op in f['openings']:
        a=op['r']; cv2.rectangle(im,px((a[0],a[1])),px((a[2],a[3])),(0,0,255) if op['ext'] else (255,0,0),-1)
    for i,c in enumerate(f['rooms']):
        cv2.putText(im,str(i),px(c['c']),cv2.FONT_HERSHEY_SIMPLEX,0.9,(0,140,0),2)
    cv2.imwrite('data/previews/lab_'+f['name']+'.png',im[0:1100,0:1000])


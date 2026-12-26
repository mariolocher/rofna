import json, numpy as np, cv2, pickle, math
from build import R,OFF,W,H,px
raw=json.load(open('data/model_raw.json')); res=pickle.load(open('data/floors2.pkl','rb'))
F={f['name']:f for f in raw['floors']}
LEV={'UG':-6.45,'EG':-2.75,'OG':0.0,'DG':2.82,'DT':5.70}
CEIL={'UG':-3.15,'EG':-0.40,'OG':2.40,'DG':5.17,'DT':None}
STAIR=(0.48,4.5,2.42,7.0)
G=20 # 5cm grid
def rects_from_mask(m):
    # m at grid G px/m, origin -OFF
    out=[]; h,w=m.shape; active={}
    rows=[]
    for y in range(h):
        runs=[];x=0;row=m[y]
        while x<w:
            if row[x]:
                x0=x
                while x<w and row[x]: x+=1
                runs.append((x0,x))
            else: x+=1
        rows.append(runs)
    open_={}
    for y,runs in enumerate(rows+[[]]):
        new={}
        for r in runs:
            if r in open_: new[r]=open_[r]
            else: new[r]=y
        for r,y0 in open_.items():
            if r not in new or new[r]!=y0: out.append((r[0],y0,r[1],y))
        open_=new
    return [[round(a/G-OFF,3),round(b/G-OFF,3),round(c/G-OFF,3),round(d/G-OFF,3)] for a,b,c,d in out]
def gmask(): return np.zeros((int(H/R*G),int(W/R*G)),np.uint8)
def gpx(p): return (int(round((p[0]+OFF)*G)),int(round((p[1]+OFF)*G)))
def poly_mask(pts):
    m=gmask(); cv2.fillPoly(m,[np.array([gpx(q) for q in pts],np.int32)],1); return m
def rect_mask(r):
    m=gmask(); a=gpx((r[0],r[1])); b=gpx((r[2],r[3])); m[a[1]:b[1],a[0]:b[0]]=1; return m
NAMES={'UG':{0:'Vorraum / Technik',1:'Keller',2:'GIM (Home-Gym)',3:'Gang',4:'Keller 1',5:'Eingang'},
'EG':{0:'Techn./Waschen',1:'Waschen',2:'Du/WC',3:'Entrée/Küche/Wohnen/Essen',4:'Gang',5:'Treppenhaus',6:'Gang',7:'Gang',8:'Zimmer',9:'Lift / Schacht'},
'OG':{0:'Sep. WC',1:'Gang',2:'Spensa',3:'Wohnen/Küche/Essen',4:'Treppenhaus',5:'Gang'},
'DG':{0:'Zimmer 1',1:'Du/WC',2:'Ankleide',3:'Bad/Du/WC',4:'Treppe/Gang',5:'Zimmer 2',6:'Schrank / Nische',7:'Zimmer 3',8:'Lift / Schacht'}}
BFD={'UG':{'Keller':14.03,'GIM (Home-Gym)':16.69,'Keller 1':9.53,'Eingang':16.12,'Gang':6.32,'Treppenhaus':11.67,'Doppelgarage':37.98,'Garage':18.81},
'EG':{'Techn./Waschen':13.01,'Waschen':5.03,'Du/WC':5.08,'Entrée/Küche/Wohnen/Essen':33.01,'Gang':12.76,'Treppenhaus':7.33,'Zimmer':15.83,'Sitzplatz':39.19},
'OG':{'Sep. WC':4.34,'Gang':9.79,'Spensa':8.70,'Wohnen/Küche/Essen':57.15,'Treppenhaus':8.46,'Balkon':59.31},
'DG':{'Zimmer 1':11.55,'Du/WC':6.08,'Ankleide':9.17,'Bad/Du/WC':9.81,'Treppe/Gang':13.29,'Zimmer 2':18.59,'Zimmer 3':12.93,'Balkon':48.15},
'DT':{'Lounge':51.57,'Dachterrasse':84.08,'Du/WC':4.40,'Abstellraum':8.74}}
def finish(n):
    if any(k in n for k in ('WC','Bad','Du/')): return 'bathtile'
    if any(k in n for k in ('Gang','Treppe','Eingang','Vorraum','Spensa','Waschen','Sitzplatz','Balkon','Dachterrasse')): return 'ceramic'
    if any(k in n for k in ('Zimmer','Wohnen','Ankleide','Lounge','Schrank')): return 'oak'
    if 'GIM' in n: return 'rubber'
    return 'concrete'
rooms=[]; slabs={}
def add_room(lv,name,m,ffl,note=''):
    area=m.sum()/G/G
    if area<0.3: return
    rs=rects_from_mask(m)
    ys,xs=np.nonzero(m)
    rooms.append(dict(level=lv,name=name,ffl=ffl,rects=rs,area=round(area,2),c=[round(xs.mean()/G-OFF,2),round(ys.mean()/G-OFF,2)],bf=BFD.get(lv,{}).get(name),finish=finish(name),note=note))
sv=rect_mask(STAIR)
for lv in ['UG','EG','OG','DG']:
    f=F[lv]
    for i,c in enumerate(f['rooms']):
        nm=NAMES[lv].get(i)
        if not nm: continue
        m=poly_mask(c['pts'])
        ffl=LEV[lv]
        if lv=='UG' and nm in('Keller','GIM (Home-Gym)'): ffl=-5.75
        if lv=='UG' and i==0:
            st=rect_mask((0.3,3.2,2.45,7.0)); m=m&(1-st)
            add_room(lv,'Treppenhaus',poly_mask(c['pts'])&st&(1-sv),-5.57,'Landing level −5.57 documented; link to −6.45 not drawn (stair special plan missing)')
            add_room(lv,nm,m,ffl,'Merged zone – separating walls/doors not fully legible'); continue
        m=m&(1-sv)
        add_room(lv,nm,m,ffl)
# UG garages (manual from mask walls)
add_room('UG','Doppelgarage',rect_mask((4.35,11.35,11.05,17.2)),-6.45,'Extent read from wall geometry; Monobeton floor documented')
add_room('UG','Garage',rect_mask((11.35,11.35,14.85,17.2)),-6.45,'Extent read from wall geometry')
# EG terrace on garage roof
add_room('EG','Sitzplatz',rect_mask((0.0,9.0,15.0,11.35)),-2.78,'Terrace over garage; outline approximated')
add_room('EG','Zugang / Garagendach',rect_mask((4.1,11.35,15.0,17.2)),-2.78,'Grass roof over the garages (owner) – Sitzplatz stays paved')
# balconies
for lv,d in (('OG',2.56),('DG',2.56)):
    add_room(lv,'Balkon',rect_mask((0.0,9.0,15.3 if lv=='OG' else 12.6,9.0+d)),LEV[lv]-0.03,'Depth 2.56 m documented')
# DT manual
dtm=rect_mask((0.3,0.4,8.45,8.9))
wc=rect_mask((0.46,0.46,2.02,3.18))
add_room('DT','Du/WC',wc,5.70)
add_room('DT','Lounge',dtm&(1-wc)&(1-sv)&(1-rect_mask((0.3,7.0,2.6,8.9))),5.70,'Glass partitions read from plan lines (not dimensioned)')
add_room('DT','Abstellraum',rect_mask((0.3,8.9,3.6,11.9)),5.70)
ter=rect_mask((8.45,0.4,15.1,11.9))|rect_mask((3.6,8.9,8.45,11.9))
add_room('DT','Dachterrasse',ter,5.70,'Largely under the roof; two roof cut-outs (4.50 m) open to the sky')
# slabs: footprint per level
fp={}
for lv in ['UG','EG','OG','DG']:
    m=gmask()
    for pts in F[lv]['footprints']: m|=poly_mask(pts)
    fp[lv]=m
fp['UG']|=rect_mask((4.1,11.2,15.1,17.35))|rect_mask((1.0,11.2,4.3,17.2))
eg=fp['EG']|fp['UG']|rect_mask((0,0,15.3,9.0))
fp['EG']=eg
fp['OG']|=rect_mask((0,0,12.6,9.0))|rect_mask((0,9.0,15.3,11.56))
fp['DG']|=rect_mask((0,0,12.6,9.0))|rect_mask((0,9.0,12.6,11.56))
fp['DT']=rect_mask((0,0,15.1,11.9))
for lv in fp:
    m=fp[lv]
    if lv!='UG': m=m&(1-sv)
    slabs[lv]=rects_from_mask(m)
# walls & openings
walls={}; opens={}
for lv in ['UG','EG','OG','DG','DT']:
    walls[lv]=[dict(k=w['k'],pts=w['pts']) for w in F[lv]['walls']]
    opens[lv]=F[lv]['openings']
# UG garage fronts: scan y=17.1 for gaps
m=res['UG']['mask']
xs=np.arange(4.0,15.2,0.02); cov=[m[px((x,17.05))[1],px((x,17.05))[0]] or m[px((x,16.95))[1],px((x,16.95))[0]] for x in xs]
i=0
while i<len(xs):
    if not cov[i]:
        j=i
        while j<len(xs) and not cov[j]: j+=1
        if xs[j-1]-xs[i]>0.8: opens['UG'].append(dict(r=[round(xs[i],2),16.85,round(xs[j-1],2),17.3],ext=True,side='S',sill=0,head=2.30,src='assumed',kind='garage'))
        i=j
    else: i+=1
# terrain
A,B,C,D=1.46,0.07,-3.06,-2.07
def th(x,y):
    u=min(max(x/12.6,0),1.2); 
    if y<=9:
        v=max(y,-8)/9
        n=A+(B-A)*u; s=D+(C-D)*u
        return n+(s-n)*v
    s=D+(C-D)*u
    t=min((y-9)/8.3,1)
    h=s+(-6.52-s)*t
    if y>17.3: h=-6.52-(y-17.3)*0.15
    return h
occ=fp['EG']|fp['UG']|rect_mask((-0.6,-0.6,15.9,9.6))
step=0.5; X0,X1,Y0,Y1=-10,25,-10,23
nx=int((X1-X0)/step)+1; ny=int((Y1-Y0)/step)+1
hs=[[round(th(X0+i*step,Y0+j*step),2) for i in range(nx)] for j in range(ny)]
cells=[]
for j in range(ny-1):
    row=''
    for i in range(nx-1):
        cx,cy=X0+(i+.5)*step,Y0+(j+.5)*step
        q=gpx((cx,cy))
        inside=0<=q[1]<occ.shape[0] and 0<=q[0]<occ.shape[1] and occ[q[1],q[0]]
        row+='0' if inside else '1'
    cells.append(row)
model=dict(levels=[dict(n=k,ffl=LEV[k],ceil=CEIL[k]) for k in ['UG','EG','OG','DG','DT']],rooms=rooms,slabs=slabs,walls=walls,openings=opens,stair=STAIR,
 terrain=dict(x0=X0,y0=Y0,step=step,nx=nx,ny=ny,h=hs,cells=cells))
json.dump(model,open('data/model.json','w'),separators=(',',':'))
import os; print(os.path.getsize('data/model.json'), len(rooms), {k:len(v) for k,v in slabs.items()})
for r in rooms: print(r['level'],r['name'],r['area'],r['bf'],len(r['rects']))

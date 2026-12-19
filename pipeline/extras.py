"""Manual corrections applied after assemble.py (annex Geräteräume, stray UG bollards)."""
import json
m=json.load(open('data/model.json'))
def rr(lv,name,r,ffl,bf,note=''):
    area=(r[2]-r[0])*(r[3]-r[1])
    m['rooms'].append(dict(level=lv,name=name,ffl=ffl,rects=[r],area=round(area,2),c=[(r[0]+r[2])/2,(r[1]+r[3])/2],bf=bf,finish='concrete',note=note))
rr('EG','Geräteraum',[12.8,0.25,15.1,2.6],-2.78,4.72,'Annex – outline approximated')
rr('OG','Geräteraum',[12.8,0.25,15.1,1.3],-0.01,2.42,'Annex – outline approximated')
rr('DG','Geräteraum',[12.8,0.25,15.1,1.3],2.81,2.42,'Annex – outline approximated')
m['slabs']['OG'].append([12.6,0,15.3,2.9]); m['slabs']['DG'].append([12.6,0,15.3,2.9])
m['walls']['UG']=[w for w in m['walls']['UG'] if not (w['k']=='grey' and min(p[1] for p in w['pts'])>17.3)]
# DT windows: width x height from the DT plan dimension chains (lower number = height, calibrated on DG vs FST/FBR);
# sills from the Nordost-/Nordwest-/Südwestfassade (FST/FBR blank on DT). mul = mullions, tr = transom above FFL.
def dtwin(o):
    x0,z0,x1,z1=o['r']
    if z1<0.5: return dict(id='dt-1',sill=1.45,head=1.95,mul=0)            # 2x NE, 4.00 x 0.50 strip under the eave
    if x1<0.5 and z1<3: return dict(id='dt-5',sill=1.50,head=2.10,mul=0)   # NW Du/WC, 0.60 x 0.60
    if x1<0.5: return dict(id='dt-4',sill=1.16,head=3.06,mul=1,tr=2.11)   # NW stair, 3.03 x 1.90, 2x2 panes
    if z0>8.5: return dict(id='dt-3',sill=0.0,head=2.635,mul=3)            # lounge -> terrace, 4.50 x 2.635, 4 sliding panels
for o in m['openings']['DT']:
    if o['ext']: o.update(dtwin(o),src='plan')
json.dump(m,open('data/model.json','w'),separators=(',',':'))
print('extras applied')

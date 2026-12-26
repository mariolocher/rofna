"""UG split level read by hand from the UG plan and sections A-A / B-B. Runs after extras.py; safe to run again."""
import json
P='data/model.json'; m=json.load(open(P))
DOC='<span class="tag doc">Plan</span> '; ASM='<span class="tag asm">Assumed</span> '
def room(name,rects,ffl,bf,finish,note,c,area=None):
    m['rooms']=[r for r in m['rooms'] if not(r['level']=='UG' and r['name']==name)]
    area=area or sum((a[2]-a[0])*(a[3]-a[1]) for a in rects)
    m['rooms'].append(dict(level='UG',name=name,ffl=ffl,rects=rects,area=round(area,2),c=c,bf=bf,finish=finish,note=note))
fin={r['name']:r['finish'] for r in m['rooms'] if r['level']=='UG'}
m['rooms']=[r for r in m['rooms'] if not(r['level']=='UG' and r['name']=='Vorraum / Technik')]
# names as on the plan: Gang = hallway beside the lift, Vorraum = room with the Hundedusche
room('Treppenhaus',[[0.45,3.3,4.15,4.5],[0.45,4.5,2.45,7.02],[2.45,4.5,4.15,6.0],[4.15,4.86,4.35,5.88]],-5.57,11.67,'ceramic',DOC+'landing −5.57, five steps up from the Gang (section B-B).',[3.2,4.0])
room('Gang',[[2.63,6.0,4.15,11.18],[1.18,7.2,2.63,8.6]],-6.45,6.32,'ceramic',DOC+'hallway beside the lift, five steps (5 × 17.6 cm) up to the stair landing. Area without lift and steps.',[3.4,8.4],1.52*(11.18-7.04))
room('Vorraum',[[4.28,8.91,6.61,11.18]],-6.45,5.29,fin.get('Vorraum',fin['Gang']),DOC+'room with the Hundedusche (not drawn in the model).',[5.4,10.2])
room('Technik',[[1.3,8.8,2.5,11.18]],-6.45,3.00,'concrete','',[1.9,10.2])
room('Keller 2',[[11.39,8.98,14.75,11.18]],-6.45,7.38,'concrete','',[13.0,10.1])
room('Keller',[[4.45,4.63,7.93,8.63],[6.83,8.63,7.93,8.73],[4.35,4.86,4.45,5.88],[7.93,4.78,8.18,5.8]],-5.75,14.03,'concrete',DOC+'one step (18 cm) down from the landing; sanitary distribution on the wall. '+ASM+'shelves and wine rack.',[6.2,6.8])
room('GIM (Home-Gym)',[[8.18,4.63,12.25,8.73]],-5.75,16.69,'rubber','<span class="tag usr">You</span> home gym in dark colours. '+ASM+'choice and position of the equipment; height of window ug-4.',[9.7,6.2])
for s in ([1.15,8.85,2.5,11.15],[11.45,9.05,14.75,11.15]):
    if s not in m['slabs']['UG']: m['slabs']['UG'].append(s)
# terrain mask: no ground inside Technik / Keller 2 (x 1..15, z 9.5..11)
t=m['terrain']
for j in range(39,42): t['cells'][j]=t['cells'][j][:22]+'0'*28+t['cells'][j][50:]
# openings: two false ones in the solid N wall of Keller/GIM and one over the Keller door removed; door bases at the real floor
def near(o,r): return all(abs(a-b)<0.12 for a,b in zip(o['r'],r))
DROP=[[8.18,4.27,12.25,4.78],[4.46,4.27,7.93,4.78],[4.15,4.85,4.35,5.88],[7.93,4.77,8.18,5.8],[12.25,6.95,12.6,7.72]]
O=[o for o in m['openings']['UG'] if not any(near(o,r) for r in DROP)]
O+=[dict(r=[4.15,4.86,4.45,5.88],ext=False,side=None,sill=0.0,head=2.02,base=-5.57,src='plan',id='ug-keller'),
    dict(r=[7.93,4.78,8.18,5.8],ext=False,side=None,sill=0.0,head=2.02,base=-5.75,src='plan',id='ug-gim'),
    dict(r=[12.25,6.95,12.6,7.71],ext=True,side=None,sill=1.90,head=2.90,src='assumed',id='ug-4')]
m['openings']['UG']=O
json.dump(m,open(P,'w'),separators=(',',':'),ensure_ascii=False); print('ug applied')

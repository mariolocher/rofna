"""Platform lift (plan: 'Plattform-Lift z.B. Cibes A5000-Semi', 1.45 x 1.40, same position on UG-DT). Runs last; safe to run again.
Shaft = inside of the concrete walls x 1.18-2.63, z 7.20-8.60 on every level, door on the east side. The space in front of the door
(x 2.63-3.85, z 7.20-8.60) belongs to the hallway; the earlier 'Lift / Schacht' outlines (EG/DG) included it, OG/UG counted the shaft as hallway."""
import json
P='data/model.json'; m=json.load(open(P))
DOC='<span class="tag doc">Plan</span> '; ASM='<span class="tag asm">Assumed</span> '
SHAFT=[1.18,7.2,2.63,8.6]; LOBBY=[2.63,7.2,3.85,8.6]
FFL={'UG':-6.45,'EG':-2.75,'OG':0.0,'DG':2.82,'DT':5.70}
NOTE=DOC+'platform lift "e.g. Cibes A5000-Semi", shaft 1.45 × 1.40 m inside the concrete walls, door on the hallway side, same position UG to DT. '+ASM+'look (light grey panels, glass door in an aluminium frame, platform parked at the OG).'
area=lambda rs:round(sum((q[2]-q[0])*(q[3]-q[1]) for q in rs),2)
ov=lambda q,r:min(q[2],r[2])-max(q[0],r[0])>0.01 and min(q[3],r[3])-max(q[1],r[1])>0.01
m['rooms']=[r for r in m['rooms'] if r['name']!='Lift / Schacht']
HALL={'UG':'Gang','EG':'Gang','OG':'Gang','DG':'Treppe/Gang'}
near=lambda r:any(q[0]<3.0 and q[2]>3.0 and q[3]>6.95 and q[1]<8.6 for q in r['rects']) # the hallway piece that reaches the lift
for r in m['rooms']:
    if HALL.get(r['level'])!=r['name'] or (r['level'] in ('EG','OG') and not near(r)): continue
    if r['level']=='UG': r['rects']=[q for q in r['rects'] if not ov(q,SHAFT)]   # UG: the Gang already runs in front of the door
    else: lob=[2.63,7.05,3.85,8.6] if r['level']=='DG' else LOBBY; r['rects']=[q for q in r['rects'] if not ov(q,SHAFT) and not ov(q,lob)]+[lob]
    r['area']=area(r['rects'])
for lv,f in FFL.items():
    m['rooms'].append(dict(level=lv,name='Lift / Schacht',ffl=f,rects=[SHAFT],area=area([SHAFT]),c=[1.9,7.9],bf=None,finish='concrete',note=NOTE))
json.dump(m,open(P,'w'),separators=(',',':'),ensure_ascii=False)
print('lift.py: lift shaft on 5 levels, lobbies to the hallways')

"""Owner changes (2026-12-26). Runs after ug.py; safe to run again.
DG: Zimmer 1 and Zimmer 3 become offices (furniture in viewer/design.js); the Treppe/Gang floor is smoked oak like the rooms (the stair stays ceramic).
UG: room notes for the Eingang and Gang designs after the owner's visualisations (source/ug_eingang/)."""
import json
P='data/model.json'; m=json.load(open(P))
DOC='<span class="tag doc">Plan</span> '; USR='<span class="tag usr">You</span> '; ASM='<span class="tag asm">Assumed</span> '
NOTE={
 'Zimmer 1':USR+'office: black desk in front of the larger (west) window, anthracite wardrobe with glass doors on the opposite wall. '+ASM+'sizes, chair, lamps and rug.',
 'Zimmer 3':USR+'office: white desk with screen, green sofa (as in the OG living room) on the opposite wall. '+ASM+'desk in front of the balcony door, sizes and position.',
 'Treppe/Gang':USR+'hallway in smoked oak like the rooms; the stair stays ceramic.',
}
UGNOTE={
 'Eingang':USR+'look after visualization_eingang.jpeg: walnut wardrobe wall with open niche and bench, floating cream sideboard, round backlit mirror, walnut front door with black bar handle. '+ASM+'all sizes and positions (plan shows no furniture).',
 'Gang':DOC+'hallway beside the lift, five steps (5 × 17.6 cm) up to the stair landing. Area without lift and steps. '+USR+'look after visualization_gang.jpeg: spiral crystal chandelier, misty forest prints, vase and lanterns on the landing. '+ASM+'sizes and positions.',
}
for r in m['rooms']:
    if r['level']=='UG' and r['name'] in UGNOTE: r['note']=UGNOTE[r['name']]
    if r['level']!='DG': continue
    if r['name']=='Treppe/Gang': r['finish']='oak'
    if r['name'] in NOTE: r['note']=NOTE[r['name']]
json.dump(m,open(P,'w'),separators=(',',':'),ensure_ascii=False)
print('dg.py: DG offices + hallway oak, UG Eingang/Gang notes')

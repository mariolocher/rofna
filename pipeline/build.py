import pdfplumber, json, re, math, collections
import numpy as np, cv2
from scipy import ndimage
PT=28.3465; X0=180.685; Y0=239.658
R=50  # px per m
OFF=2.0 # m margin
W,H=int(22*R),int(26*R)
pdf=pdfplumber.open('source/plans_29-08-2026.pdf')
CAT={(0.239216,0.458824,0.035294):'conc',(0.639216,0.188235,0.054902):'brick',(0.972549,0.866667,0.121569):'ins',(0.490196,0.490196,0.509804):'grey'}
def cat(c):
    if not isinstance(c,(tuple,list)) or len(c)!=3: return None
    for k,v in CAT.items():
        if all(abs(a-b)<0.01 for a,b in zip(c,k)): return v
def m(x,y): return ((x-X0)/PT,(y-Y0)/PT)
def px(p): return (int(round((p[0]+OFF)*R)),int(round((p[1]+OFF)*R)))
FLOORS=[(3,'UG'),(4,'EG'),(5,'OG'),(6,'DG'),(7,'DT')]
BF={'UG':{'Doppelgarage':37.98,'Garage':18.81,'Keller 2':7.38,'Keller':14.03,'GIM (Gym)':16.69,'Keller 1':9.53,'Eingang':16.12,'Technik':3.00,'Treppenhaus':11.67,'Vorraum':5.29,'Gang':6.32},
'EG':{'Waschen':5.03,'Techn./Waschen':13.01,'Entrée/Küche/Wohnen/Essen':33.01,'Du/WC':5.08,'Zimmer':15.83,'Gang':12.76,'Treppenhaus':7.33,'Geräteraum':4.72},
'OG':{'Treppenhaus':8.46,'Sep. WC':4.34,'Spensa':8.70,'Gang':9.79,'Wohnen/Küche/Essen':57.15,'Geräteraum':2.42},
'DG':{'Treppe/Gang':13.29,'Zimmer 1':11.55,'Ankleide':9.17,'Du/WC':6.08,'Bad/Du/WC':9.81,'Zimmer 3':12.93,'Zimmer 2':18.59,'Geräteraum':2.42},
'DT':{'Dachterrasse':84.08,'Lounge':51.57,'Abstellraum':8.74,'Du/WC':4.40}}
def labels(p):
    out=[]
    ws=p.extract_words(x_tolerance=1.5,y_tolerance=1.5)
    for i,w in enumerate(ws):
        for key in ('FST','FBR'):
            if w['text'].startswith(key) and i+1<len(ws):
                try: out.append((key,float(ws[i+1]['text'].replace('+','')),m(w['x0'],w['top'])))
                except: pass
    rot=[c for c in p.chars if abs(c['matrix'][1])>0.1]
    g=collections.defaultdict(list)
    for c in rot: g[round(c['x0'])].append(c)
    for x,cc in g.items():
        cc.sort(key=lambda c:-c['top'])
        s=''.join(c['text'] for c in cc)
        for mm in re.finditer(r'(FST|FBR): ?([+-]?\d+\.\d+)',s):
            c0=cc[mm.start()]
            out.append((mm.group(1),float(mm.group(2)),m(c0['x0'],c0['top'])))
    return out
res={}
for pn,name in FLOORS:
    p=pdf.pages[pn-1]
    polys=[]
    for o in p.curves+p.rects:
        if not o.get('fill'): continue
        k=cat(tuple(o.get('non_stroking_color') or ()))
        if not k: continue
        pts=[(o['x0'],o['top']),(o['x1'],o['top']),(o['x1'],o['bottom']),(o['x0'],o['bottom'])] if o['object_type']=='rect' else o['pts']
        polys.append((k,[m(x,y) for x,y in pts]))
    mask=np.zeros((H,W),np.uint8); ins=np.zeros((H,W),np.uint8)
    for k,pts in polys:
        a=np.array([px(q) for q in pts],np.int32)
        cv2.fillPoly(mask,[a],1)
        if k=='ins': cv2.fillPoly(ins,[a],1)
    res[name]={'polys':polys,'mask':mask,'ins':ins,'labels':labels(p)}

import pickle; pickle.dump(res,open('data/floors.pkl','wb'))
for n,r in res.items(): print(n,len(r['polys']),len(r['labels']))

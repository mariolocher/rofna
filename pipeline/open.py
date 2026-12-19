import pickle, numpy as np, cv2, math
from build import R,OFF,W,H,px
res=pickle.load(open('data/floors.pkl','rb'))
def detect(r):
    mask=r['mask']; ins=r['ins']
    ops=[]
    for k,pts in r['polys']:
        if k=='ins': continue
        xs=[q[0] for q in pts]; ys=[q[1] for q in pts]
        x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
        w,h=x1-x0,y1-y0
        if min(w,h)<0.05 or min(w,h)>0.6 or max(w,h)<0.12: continue
        a=np.array([px(q) for q in pts],np.int32)
        area=abs(cv2.contourArea(a.astype(np.float32)))/R/R
        if area < 0.8*w*h: continue
        horiz = w>=h
        # scan both directions
        for sgn in (1,-1):
            if horiz:
                t0,t1=y0,y1; start = x1 if sgn>0 else x0
            else:
                t0,t1=x0,x1; start = y1 if sgn>0 else y0
            tm=(t0+t1)/2; tt=t1-t0
            # exterior?
            ext=False
            for s in np.linspace(t0-0.35,t1+0.35,15):
                for u in np.linspace(start-sgn*0.3, start-sgn*0.02, 5):
                    X,Y=(u,s) if horiz else (s,u)
                    i,j=px((X,Y))
                    if 0<=j<H and 0<=i<W and ins[j,i]: ext=True
            maxd=7.6 if ext else 3.3
            hit=None
            d=0.03
            while d<maxd:
                u=start+sgn*d
                X,Y=(u,tm) if horiz else (tm,u)
                i,j=px((X,Y))
                if not(0<=j<H and 0<=i<W): break
                if mask[j,i]:
                    ok=True
                    for s in (t0+0.25*tt,t1-0.25*tt):
                        X2,Y2=(u+sgn*0.02,s) if horiz else (s,u+sgn*0.02)
                        i2,j2=px((X2,Y2))
                        if not mask[j2,i2]: ok=False
                    if ok: hit=d
                    break
                d+=0.02
            if hit and hit>=0.45:
                a_,b_=sorted([start,start+sgn*hit])
                # perpendicular extent incl insulation
                lo,hi=t0,t1
                if ext:
                    for direc in (-1,1):
                        v=t1 if direc>0 else t0
                        while True:
                            v2=v+direc*0.02
                            X1,Y1=(a_-0.03,v2) if horiz else (v2,a_-0.03)
                            X2,Y2=(b_+0.03,v2) if horiz else (v2,b_+0.03)
                            i1,j1=px((X1,Y1)); i2,j2=px((X2,Y2))
                            if mask[j1,i1] and mask[j2,i2] and abs(v2-(t0 if direc<0 else t1))<0.5: v=v2
                            else: break
                        if direc>0: hi=v
                        else: lo=v
                op=dict(horiz=horiz,a=a_,b=b_,lo=lo,hi=hi,ext=ext)
                dup=False
                for o in ops:
                    if o['horiz']==horiz and abs(o['a']-a_)<0.1 and abs(o['b']-b_)<0.1 and abs((o['lo']+o['hi'])/2-(lo+hi)/2)<0.3: dup=True
                if not dup: ops.append(op)
    return ops
out={}
for n,r in res.items():
    ops=detect(r); r['ops']=ops
    print(n,len(ops),sum(o['ext'] for o in ops))
pickle.dump(res,open('data/floors2.pkl','wb'))
# preview
for n,r in res.items():
    im=cv2.cvtColor((1-r['mask'])*255,cv2.COLOR_GRAY2BGR)
    for o in r['ops']:
        if o['horiz']: p1=px((o['a'],o['lo'])); p2=px((o['b'],o['hi']))
        else: p1=px((o['lo'],o['a'])); p2=px((o['hi'],o['b']))
        cv2.rectangle(im,p1,p2,(0,0,255) if o['ext'] else (255,0,0),-1)
    cv2.imwrite(f'data/previews/ops_{n}.png',im)

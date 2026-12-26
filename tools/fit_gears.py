"""vol.npz + gears.json -> fit.json: where each real gear sits (axle, radius, depth) by its toothed edge."""
import sys, json, numpy as np
from scipy.ndimage import map_coordinates, uniform_filter1d
from PIL import Image, ImageDraw
S=sys.argv[1]; d=np.load(S+'/vol.npz'); v=d['vol'].astype('f4'); lo=d['lo']; H=float(d['H']); G=json.load(open(S+'/gears.json'))
v3=uniform_filter1d(v,5,axis=2)[:,:,::2]; zs=lo[2]+H*2*np.arange(v3.shape[2])
Z0={'b1':(0,3),'b2':(-4.5,3),'c1':(-4.5,3),'l1':(-4.5,3),'c2':(-7.5,3),'d1':(-7.5,3),'l2':(-7,3.5),'m1':(-7,4),'b3':(-9.5,3),'e1':(-9.5,3),'d2':(-10,3),'e2':(-10.5,3),'e3':(-12.5,3),'e4':(-14,3),'f1':(-13,4),'e5':(-14.5,4),'k1':(-15,4),'k2':(-14,4),'e6':(-14,4),'f2':(-16,5),'g1':(-16,5),'g2':(-19,5),'h1':(-19,5),'h2':(-20,5),'i1':(-20,5),'m2':(-9,4),'a1':None}
loose=set('f1 f2 g1 g2 h1 h2 i1 m1 m2 k1 k2 l2'.split()); th=np.linspace(0,2*np.pi,180,endpoint=False); C,Sn=np.cos(th),np.sin(th); out={}; tiles=[]
def ring(k,x,y,r):
    return v3[np.clip(((x+r*C-lo[0])/H+.5).astype(int),0,v3.shape[0]-1),np.clip(((y+r*Sn-lo[1])/H+.5).astype(int),0,v3.shape[1]-1),k]
def score(k,x,y,r): i=(ring(k,x,y,r-1.2)+ring(k,x,y,r-2))/2; o=(ring(k,x,y,r+1.3)+ring(k,x,y,r+2))/2; return np.clip(i-o,0,1)
for g,zz in Z0.items():
    if not zz: continue
    x0,y0,r0,_=G[g]
    if g in('k1','k2'): x0,y0=17,-33
    w=5 if g in loose else 2; ks=np.flatnonzero(np.abs(zs-zz[0])<=zz[1]); best=(-1,)
    for k in ks:
        for dx in np.arange(-w,w+.1,1):
            for dy in np.arange(-w,w+.1,1):
                for dr in np.arange(-1.5,1.6,.75):
                    s=score(k,x0+dx,y0+dy,r0+dr).mean()
                    if s>best[0]: best=(s,k,x0+dx,y0+dy,r0+dr)
    s,k,x,y,r=best
    for step in(.5,.25,.12):
        c=[(score(k,x+a*step,y+b*step,r+e*step).mean(),x+a*step,y+b*step,r+e*step) for a in(-1,0,1) for b in(-1,0,1) for e in(-1,0,1)]; s,x,y,r=max(c)
    prof=[(round(float(zs[j]),1),round(float((score(j,x,y,r)>.5).mean()),2)) for j in ks]; good=[z for z,p in prof if p>.6*max(p for _,p in prof)]
    edge=float((score(k,x,y,r)>.5).mean()); out[g]=dict(x=round(x,2),y=round(y,2),r=round(r,2),z=round(float(zs[k]),1),edge=round(edge,2),zlo=min(good),zhi=max(good),off=round(float(np.hypot(x-x0,y-y0)),1),dr=round(r-r0,2)); print(g,out[g])
    R=r+5; n=300; u=np.linspace(-R,R,n); X,Y=np.meshgrid(x+u,y-u); im=map_coordinates(v[:,:,int((zs[k]-lo[2])/H)-1:int((zs[k]-lo[2])/H)+2].mean(2),[(X-lo[0])/H,(Y-lo[1])/H],order=1); I=Image.fromarray((im*255).astype('u1')).convert('RGB'); D=ImageDraw.Draw(I); q=r/R*n/2; D.ellipse([n/2-q,n/2-q,n/2+q,n/2+q],outline=(255,90,60)); D.text((6,6),f"{g} z{zs[k]:.1f} r{r:.1f} e{edge:.2f}",fill=(255,210,0)); tiles.append(np.array(I))
json.dump(out,open(S+'/fit.json','w')); 
while len(tiles)%7: tiles.append(np.zeros_like(tiles[0]))
Image.fromarray(np.concatenate([np.concatenate(tiles[i:i+7],1) for i in range(0,len(tiles),7)],0)).save(S+'/fit.png')

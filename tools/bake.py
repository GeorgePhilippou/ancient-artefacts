"""dec.npz -> site/fragment.js, or with --fine: fine.npz -> site/fragment-fine.js (packed small, Mac and iPad only): quantised mesh with patina colours (the colours are artistic, not scanned)."""
import sys, base64, numpy as np
from packing import pack
FINE='--fine' in sys.argv
d=np.load(sys.argv[1]); V,F=d['V'].astype('f8'),d['F'].astype('u4'); lo,hi=V.min(0),V.max(0); P=V[F]; N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); vn=np.zeros_like(V)
for i in range(3): np.add.at(vn,F[:,i],N)
vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-9
E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); E=np.concatenate([E,E[:,::-1]]); n=np.bincount(E[:,0],minlength=len(V))[:,None]+1e-9
def smooth(x,k):
    for _ in range(k): y=np.zeros_like(x); np.add.at(y,E[:,0],x[E[:,1]]); x=y/n
    return x
def hollow(a,b): c=smooth((((smooth(V,a)-V)*vn).sum(1))[:,None],b)[:,0]; return np.clip(c/np.percentile(np.abs(c),92),-1,1)     # + in hollows
cav=np.clip(hollow(18,12)+.35*hollow(3,2),-1,1) if FINE else hollow(3,2)     # six times the triangles needs six times the smoothing to look alike
rng=np.random.default_rng(4); L=rng.random((40,40,20))
def noise(p,s):
    q=(p-lo)/s; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): r=r+L[(i[:,0]+a)%40,(i[:,1]+b)%40,(i[:,2]+c)%20]*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c,f[:,2],1-f[:,2])
    return r
a=noise(V,14)*.55+noise(V,5)*.3+noise(V,1.8)*.15; b=noise(V+7,22)*.6+noise(V+3,4)*.4
mix=lambda x,y,t: x+(y-x)*np.clip(t,0,1)[:,None]
C=lambda h: np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
base=np.tile(C('4d5c4f'),(len(V),1)); base=mix(base,C('9a9070'),(a-.53)*3.6); base=mix(base,C('282d28'),(.46-a)*5); base=mix(base,C('4f7d6a'),(b-.66)*4)
base=mix(base,C('77604a'),(.33-b)*4); base*=(.86+.28*noise(V+11,.9))[:,None]; base*=(1-.68*np.clip(cav,0,1)+.28*np.clip(-cav,0,1))[:,None]; base=np.clip(base,0,255).astype('u1')
head=f"""// Fragment A of the Antikythera mechanism, simplified from the X-ray CT surface model by Ashkan Pakzad
// (https://zenodo.org/records/10284672, CC BY 4.0). Changes: un-mirrored, levelled, reduced from 2.76 million
// to {len(F):,} triangles, and coloured by hand to resemble museum photographs. Millimetres from axle b.
export const verts = {len(V)}, tris = {len(F)}, lo = {lo.round(3).tolist()}, hi = {hi.round(3).tolist()};
"""
if FINE:
    text=pack(V,F,base,lo,hi)
else: text=base64.b64encode(np.round((V-lo)/(hi-lo)*65535).astype('<u2').tobytes()+base.tobytes()+F.astype('<u4').tobytes()).decode()
open('site/fragment-fine.js' if FINE else 'site/fragment.js','w').write(head+f"export const data = '{text}';\n"); print(len(text)/1e6,'MB')

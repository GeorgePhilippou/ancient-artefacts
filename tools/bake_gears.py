"""pieces/*_s.npz + teeth.json -> site/recovered.js: the real gears cut from the scan. Colours are added, not scanned."""
import sys, glob, json, os, numpy as np
from packing import pack
S=sys.argv[1]; T=json.load(open(S+'/teeth.json')); rng=np.random.default_rng(7); L=rng.random((40,40,40)); items=[]
def noise(p,s):
    q=p/s+50; i=np.floor(q).astype(int); f=q-i; f=f*f*(3-2*f); r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): r=r+L[(i[:,0]+a)%40,(i[:,1]+b)%40,(i[:,2]+c)%40]*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c,f[:,2],1-f[:,2])
    return r
mix=lambda x,y,t: x+(y-x)*np.clip(t,0,1)[:,None]; C=lambda h: np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
for p in sorted(glob.glob(S+'/pieces/*_s.npz')):
    g=os.path.basename(p)[:-6]; d=np.load(p); V,F=d['V'].astype('f8'),d['F'].astype('i8'); lo,hi=V.min(0),V.max(0); a=noise(V,9)*.6+noise(V,2.5)*.4; b=noise(V+31,14)*.6+noise(V+9,3)*.4
    c=np.tile(C('6f8f7c'),(len(V),1)); c=mix(c,C('a9b79a'),(a-.52)*.9); c=mix(c,C('46594e'),(.46-a)*.9); c=mix(c,C('8a7a52'),(b-.62)*.5); c*=(.96+.08*noise(V,.8))[:,None]
    items.append(f"  {{ g: '{g}', verts: {len(V)}, tris: {len(F)}, lo: {lo.round(3).tolist()}, hi: {hi.round(3).tolist()}, data: '{pack(V,F,np.clip(c,0,255).astype('u1'),lo,hi)}' }}")
open('site/recovered.js','w').write("// Real gears of Fragment A, cut from Ashkan Pakzad's X-ray CT surface model (https://zenodo.org/records/10284672, CC BY 4.0).\n// Each is the scanned metal inside one gear's own radius and depth; colours are added. Millimetres from axle b.\nexport default [\n"+',\n'.join(items)+'\n];\n'); print(len(items),'gears',os.path.getsize('site/recovered.js')/1e6,'MB')

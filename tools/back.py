import sys,numpy as np
from PIL import Image
S=sys.argv[1]; d=np.load(S+'/level.npz'); V=d['V'].copy(); F=d['F']; V[:,1]=V[:,1].max()-V[:,1]   # undo the mirror
P=V[F]; C=np.concatenate([P.mean(1)]+[P[:,i] for i in range(3)]); N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; N=np.concatenate([N]*4)
K=4
for nm,s in(('front',1),('back',-1)):
    x=C[:,0] if s>0 else C[:,0].max()-C[:,0]; q=np.argsort(C[:,2]*s); im=np.zeros((int(C[:,1].max()*K)+2,int(x.max()*K)+2)); z=C[q,2]*s; z=np.clip((z-np.percentile(z,3))/(np.percentile(z,99)-np.percentile(z,3)),0,1)
    im[(C[q,1]*K).astype(int),(x[q]*K).astype(int)]=(np.abs(N[q]@np.array([.45,.45,.77]))*.75+.1)*(.35+.65*z)*255
    Image.fromarray(im.astype('uint8')[::-1]).save(f'{S}/un_{nm}.png')

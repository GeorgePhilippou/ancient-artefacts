import sys, numpy as np; sys.path.insert(0, sys.path[0])
from load_scan import load
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
from PIL import Image
V,F = load('scans/zenodo-10284672/fragment-a-ct.glb'); print(len(V),len(F),V.min(0),V.max(0))
n=len(V); g=coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(n,n)); c,l=connected_components(g,False)
s=np.bincount(l[F[:,0]],minlength=c); print('components',c,'largest',np.sort(s)[::-1][:12])
keep=(s>=400)[l[F[:,0]]]; print('kept faces',keep.sum()); F=F[keep]
np.savez(sys.argv[1]+'/scan.npz',V=V,F=F)
P=V[F]; N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); A=np.linalg.norm(N,axis=1)+1e-12; N/=A[:,None]; C=P.mean(1)
# area by facing axis tells which way the plates lie
print('area facing x,y,z',[(np.abs(N[:,i])>.9).dot(A) for i in range(3)])
def view(ax,sgn,name,k=6):
    o=[i for i in range(3) if i!=ax]; lo=V.min(0); W=((V.max(0)-lo)*k).astype(int)+2
    S=np.concatenate([C]+[P[:,i] for i in range(3)]); M=np.concatenate([N]*4); d=S[:,ax]*sgn; q=np.argsort(d)
    x=((S[q][:,o[0]]-lo[o[0]])*k).astype(int); y=((S[q][:,o[1]]-lo[o[1]])*k).astype(int)
    im=np.zeros((W[o[1]],W[o[0]])); z=(d[q]-d.min())/(np.ptp(d)); im[y,x]=(np.abs(M[q][:,ax])*.6+.4*np.abs(M[q]@np.array([.5,.6,.6])))*(.25+.75*z)*255
    Image.fromarray(im.astype('uint8')[::-1]).save(f'{sys.argv[1]}/{name}.png'); print(name,im.shape)
for ax in range(3):
    for s in (1,-1): view(ax,s,f'v{"xyz"[ax]}{"p" if s>0 else "m"}')

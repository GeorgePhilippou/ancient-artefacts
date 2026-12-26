"""level.npz -> un-mirrored, centred on b1, rolled so the case edge is upright; keeps the main lump."""
import sys, numpy as np
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
S=sys.argv[1]; d=np.load(S+'/level.npz'); V=d['V'].copy(); F=d['F'].copy()
V[:,0]-=85.4; V[:,1]=-(V[:,1]-67.5); F=F[:,::-1]                       # mirror y, keep faces outward
a=np.radians(-5); V[:,:2]=V[:,:2]@np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]])
g=coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),)*2); c,l=connected_components(g,False); s=np.bincount(l[F[:,0]],minlength=c)
for i in np.argsort(s)[::-1][:3]: print(s[i],V[F[l[F[:,0]]==i]].reshape(-1,3).mean(0).round(1))
F=F[l[F[:,0]]==s.argmax()]; u,i=np.unique(F,return_inverse=True); np.savez(S+'/main.npz',V=V[u],F=i.reshape(-1,3)); print('bounds',V[u].min(0),V[u].max(0))
P=V[u][i.reshape(-1,3)]; print('signed volume cm3',np.einsum('ij,ij->i',P[:,0],np.cross(P[:,1],P[:,2])).sum()/6000)

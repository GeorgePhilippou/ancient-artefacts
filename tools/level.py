"""Levels the scan on the front face of wheel b1. Output frame: x right, y up, z towards someone facing the front."""
import sys, numpy as np
S=sys.argv[1]; d=np.load(S+'/scan.npz'); V,F=d['V'],d['F']
Q=np.stack([-V[:,1],V[:,2],-V[:,0]],1); lo=Q.min(0); Q-=lo; C=Q[F].mean(1); rng=np.random.default_rng(1)
N=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]); 
c=np.array([171-510/6,188-735/6]); print('b1 centre guess',c)
# front-most surface on a 0.5 mm grid
g=np.floor(C[:,:2]*2).astype(int); o=np.argsort(C[:,2]); D=np.full((380,350),np.nan); D[g[o,1],g[o,0]]=C[o,2]
yy,xx=np.nonzero(~np.isnan(D)); p=np.c_[(xx+.5)/2,(yy+.5)/2,D[yy,xx]]; r=np.hypot(p[:,0]-c[0],p[:,1]-c[1]); p=p[(r<67)&(r>4)]
best=(0,None)
for _ in range(6000):
    a=p[rng.choice(len(p),3,False)]; n=np.cross(a[1]-a[0],a[2]-a[0]); L=np.linalg.norm(n)
    if L<200: continue
    n/=L; n*=np.sign(n[2])
    if n[2]<.94: continue
    k=np.abs((p-a[0])@n)<.7; s=k.sum()
    if s>best[0]: best=(s,k)
q=p[best[1]]; n=np.linalg.svd(q-q.mean(0),full_matrices=False)[2][2]; n*=np.sign(n[2]); print('inliers',best[0],'of',len(p),'normal',n,'tilt',np.degrees(np.arccos(n[2])))
y=np.array([0,1.,0]); y-=n*(y@n); y/=np.linalg.norm(y); R=np.stack([np.cross(y,n),y,n]); Q2=Q@R.T; z0=(q@R.T)[:,2].mean(); m=Q2.min(0); Q2[:,:2]-=m[:2]; Q2[:,2]-=z0
print('size',np.ptp(Q2,0),'z',Q2[:,2].min(),Q2[:,2].max()); cc=(R@np.array([c[0],c[1],q[:,2].mean()]))[:2]-m[:2]; print('centre',cc)
np.savez(S+'/level.npz',V=Q2,F=F,R=R,c=cc)

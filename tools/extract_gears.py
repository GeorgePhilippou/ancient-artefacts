"""vol.npz -> pieces/*.npz: the real metal of each legible gear, cut from the scan by its own axle, radius and depth."""
import sys, numpy as np
from scipy.ndimage import gaussian_filter, label
S=sys.argv[1]; d=np.load(S+'/vol.npz'); v=d['vol']; lo=d['lo']; H=.2
#      axle x, y, outer r, inner r, back z, front z, triangles kept
P={'b1':(-.2,.2,67.6,0,-2.7,2.2,70000),'b2':(.1,.5,17,0,-5.1,-3.2,14000),'b3':(-.2,.7,9.8,0,-9.9,-8.1,9000),'c1':(-3.5,-25,11.2,0,-5.1,-2.9,9000),'l1':(16.5,19.5,11,0,-5.5,-3.7,9000),'m1':(-.5,45.5,23.5,0,-5.9,-3.3,16000),'e1':(16,-8.5,10.2,0,-10.7,-8.5,9000),'d2':(-6.2,-40.5,33,0,-11.5,-10.1,34000),'e3':(16.5,-8.7,53.8,0,-13,-11.3,36000),'e4':(15.5,-9,46.5,36.5,-15,-13,22000),'e5':(15.5,-7.8,13.3,0,-15.5,-13.9,9000),'k1':(17.5,-32.5,13,0,-15.5,-13.9,9000),'i1':(-15.2,-74.8,14.2,0,-16.9,-15.5,10000)}
def nets(f):                                     # surface nets: one vertex in each cell the surface crosses, quads between neighbours
    s=f>.5; n=np.array(f.shape); acc=np.zeros((*(n-1),3),'f4'); cnt=np.zeros(n-1,'u1')
    for ax in range(3):
        a=np.take(f,range(n[ax]-1),ax); b=np.take(f,range(1,n[ax]),ax); e=np.argwhere((a>.5)!=(b>.5)); t=((.5-a)/(b-a+1e-12))[tuple(e.T)]; o=[k for k in range(3) if k!=ax]
        for i in (0,1):
            for j in (0,1):
                c=e.copy(); c[:,o[0]]-=i; c[:,o[1]]-=j; ok=((c>=0)&(c<n-1)).all(1); p=np.zeros((len(e),3),'f4'); p[:,ax]=t; p[:,o[0]]=i; p[:,o[1]]=j; q=tuple(c[ok].T); np.add.at(acc,q,p[ok]); np.add.at(cnt,q,1)
    ids=-np.ones(n-1,int); w=np.argwhere(cnt>0); ids[tuple(w.T)]=np.arange(len(w)); V=w+acc[tuple(w.T)]/cnt[tuple(w.T)][:,None]; Q=[]
    for ax in range(3):
        a=np.take(s,range(n[ax]-1),ax); b=np.take(s,range(1,n[ax]),ax); e=np.argwhere(a!=b); o=[(ax+1)%3,(ax+2)%3]; ok=((e[:,o]>0)&(e[:,o]<n[o]-1)).all(1); e=e[ok]; flip=a[tuple(e.T)]
        def at(i,j): c=e.copy(); c[:,o[0]]-=i; c[:,o[1]]-=j; return ids[tuple(c.T)]
        q=np.stack([at(1,1),at(0,1),at(0,0),at(1,0)],1); q[~flip]=q[~flip][:,::-1]; Q.append(q)
    Q=np.concatenate(Q); return V,np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
for g,(x,y,R,r,za,zb,T) in P.items():
    i0=np.maximum(((np.array([x-R,y-R,za])-lo)/H).astype(int)-4,0); i1=np.minimum(((np.array([x+R,y+R,zb])-lo)/H).astype(int)+5,v.shape); b=v[i0[0]:i1[0],i0[1]:i1[1],i0[2]:i1[2]]
    X,Y,Z=np.ogrid[i0[0]:i1[0],i0[1]:i1[1],i0[2]:i1[2]]; X,Y,Z=X*H+lo[0],Y*H+lo[1],Z*H+lo[2]; q=np.hypot(X-x,Y-y); m=b&(q<R)&(q>=r)&(Z>=za)&(Z<=zb)
    L,n=label(m); s=np.bincount(L.ravel()); s[0]=0; m=np.isin(L,np.flatnonzero(s>max((.9 if g in('e3','e4') else .06)*s.max(),150))); f=np.pad(gaussian_filter(m.astype('f4'),.75),2)
    V,F=nets(f); V=(V-2+i0)*H+lo; vol=np.einsum('ij,ij->',V[F[:,0]],np.cross(V[F[:,1]],V[F[:,2]]))/6000
    np.savez(f'{S}/pieces/{g}.npz',V=V.astype('f4'),F=F); print(g,len(F),'cm3',round(float(vol),2),'voxels',round(float(m.sum()*H**3/1000),2),T)

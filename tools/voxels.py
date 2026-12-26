"""main.npz -> vol.npz: the full scan as a solid, on a 0.2 mm grid (True = metal or corrosion)."""
import sys, numpy as np
S=sys.argv[1]; d=np.load(S+'/main.npz'); V,F=d['V'].astype('f8'),d['F']; H=.2; lo=V.min(0)-1; n=np.ceil((V.max(0)+1-lo)/H).astype(int); P=(V[F]-lo)/H
P[:,:,0]+=1.23e-5; P[:,:,1]+=3.17e-5
a,b,c=P[:,0],P[:,1],P[:,2]; area=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); k=np.abs(area)>1e-12; a,b,c,area=a[k],b[k],c[k],area[k]
mn=np.ceil(np.minimum(np.minimum(a,b),c)[:,:2]).astype(int); mx=np.floor(np.maximum(np.maximum(a,b),c)[:,:2]).astype(int); sp=(mx-mn).max(0); print('grid',n,'span',sp)
D=np.zeros(n,'i1')
for i in range(sp[0]+1):
    for j in range(sp[1]+1):
        x=mn[:,0]+i; y=mn[:,1]+j; q=np.flatnonzero((x<=mx[:,0])&(y<=mx[:,1])); 
        if not len(q): continue
        X,Y,A,B,C,ar=x[q],y[q],a[q],b[q],c[q],area[q]
        w0=((B[:,0]-X)*(C[:,1]-Y)-(B[:,1]-Y)*(C[:,0]-X))/ar; w1=((C[:,0]-X)*(A[:,1]-Y)-(C[:,1]-Y)*(A[:,0]-X))/ar; w2=1-w0-w1
        h=(w0>=0)&(w1>=0)&(w2>=0); z=np.ceil((w0*A[:,2]+w1*B[:,2]+w2*C[:,2])[h]).astype(int); np.add.at(D,(X[h],Y[h],z),np.where(ar[h]>0,-1,1).astype('i1'))
W=np.cumsum(D,axis=2,dtype='i2'); print('end parity bad',(W[:,:,-1]!=0).mean(),'values',np.unique(W)[:9]); vol=W>0; print('solid cm3',vol.sum()*H**3/1000)
np.savez_compressed(S+'/vol.npz',vol=vol,lo=lo,H=H)

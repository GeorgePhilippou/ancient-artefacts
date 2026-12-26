import sys, numpy as np
from PIL import Image, ImageDraw
S=sys.argv[1]; d=np.load(S+'/level.npz'); V,F=d['V'],d['F']; P=V[F]; K=6; hi=V.max(0); W=int(hi[0]*K)+4; H=int(hi[1]*K)+4
def cut(z0):
    s=P[:,:,2]-z0; m=(s.min(1)<0)&(s.max(1)>=0); p=P[m]; s=s[m]; L=[]
    for a,b in((0,1),(1,2),(2,0)):
        t=s[:,a]/(s[:,a]-s[:,b]+1e-15); q=p[:,a]+(p[:,b]-p[:,a])*t[:,None]; q[(s[:,a]<0)==(s[:,b]<0)]=np.nan; L.append(q)
    T=np.stack(L,1)[:,:,:2]; o=np.argsort(np.isnan(T[:,:,0]),axis=1,kind='stable'); T=np.take_along_axis(T,o[:,:,None],1)[:,:2]; T=T[~np.isnan(T).any((1,2))]
    D=np.zeros((H,W+1),np.int32); y0,y1=T[:,0,1],T[:,1,1]; ra=np.ceil(np.minimum(y0,y1)*K-.5).astype(int); rb=np.ceil(np.maximum(y0,y1)*K-.5).astype(int)
    for n in range((rb-ra).max()+1):
        k=ra+n<rb; r=ra[k]+n; t=((r+.5)/K-y0[k])/(y1[k]-y0[k]); xx=T[k,0,0]+(T[k,1,0]-T[k,0,0])*t; np.add.at(D,(r,np.clip(np.round(xx*K).astype(int),0,W)),1)
    odd=D.sum(1)%2; return ((np.cumsum(D,1)[:,:W]%2)*(1-odd)[:,None]).astype('uint8')
zs=np.arange(-30,6,.5); st=np.stack([cut(z) for z in zs]); np.savez_compressed(S+'/st2.npz',st=st,zs=zs,K=K)
area=[int(s.sum()/K/K) for s in st]; print(dict(zip(zs.tolist(),area)))
sel=[z for z,a in zip(zs,area) if a>1500][::-1][::2]
for part in range(0,len(sel),6):
    q=sel[part:part+6]; f=.6; w,h=int(W*f),int(H*f); im=Image.new('L',(3*(w+6),2*(h+18)),50); dr=ImageDraw.Draw(im)
    for i,z in enumerate(q):
        a=Image.fromarray(st[int(np.argmin(abs(zs-z)))][::-1]*255).resize((w,h),Image.BILINEAR); o=((i%3)*(w+6),(i//3)*(h+18)); im.paste(a,(o[0],o[1]+16)); dr.text((o[0]+6,o[1]+2),f'z={z}',fill=255)
    im.save(f'{S}/L{part//6}.png'); print(part//6,q)

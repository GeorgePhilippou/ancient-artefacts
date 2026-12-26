"""Cuts the scan into flat slices, seen from the FRONT of the machine, 5 px per mm."""
import sys, numpy as np
from PIL import Image, ImageDraw
d=np.load(sys.argv[1]+'/scan.npz'); V,F=d['V'],d['F']; P=V[F]; K=5
lo=V.min(0); hi=V.max(0); W=int((hi[1]-lo[1])*K)+4; H=int((hi[2]-lo[2])*K)+4; print('size',W,H,'lo',lo,'hi',hi)
def cut(x):
    s=P[:,:,0]-x; m=(s.min(1)<0)&(s.max(1)>=0); p=P[m]; s=s[m]; segs=[]
    for a,b in((0,1),(1,2),(2,0)):
        t=s[:,a]/(s[:,a]-s[:,b]+1e-15); q=p[:,a]+(p[:,b]-p[:,a])*t[:,None]; q[(s[:,a]<0)==(s[:,b]<0)]=np.nan; segs.append(q)
    S=np.stack(segs,1)[:,:,1:]; o=np.argsort(np.isnan(S[:,:,0]),axis=1,kind='stable'); S=np.take_along_axis(S,o[:,:,None],1)[:,:2]
    S=S[~np.isnan(S).any((1,2))]; diff=np.zeros((H,W+1),np.int32)
    # even-odd fill, row by row
    y0,y1=S[:,0,1],S[:,1,1]; a=np.minimum(y0,y1); b=np.maximum(y0,y1); ra=np.ceil((a-lo[2])*K-.5).astype(int); rb=np.ceil((b-lo[2])*K-.5).astype(int)
    for n in range(0,(rb-ra).max()+1):
        k=ra+n<rb; r=ra[k]+n; yy=(r+.5)/K+lo[2]; t=(yy-y0[k])/(y1[k]-y0[k]); xx=S[k,0,0]+(S[k,1,0]-S[k,0,0])*t; c=np.clip(np.round((xx-lo[1])*K).astype(int),0,W); np.add.at(diff,(r,c),1)
    return (np.cumsum(diff,1)[:,:W]%2).astype('uint8')
xs=np.arange(-5,56,1.0); st=np.stack([cut(x) for x in xs]); np.savez_compressed(sys.argv[1]+'/slices.npz',st=st,xs=xs,lo=lo)
print([(float(x),int(s.sum()/K/K)) for x,s in zip(xs,st)])
def sheet(sel,name):
    im=Image.new('L',(4*(W//2+6),((len(sel)+3)//4)*(H//2+20)),40); dr=ImageDraw.Draw(im)
    for i,x in enumerate(sel):
        a=st[int(np.argmin(abs(xs-x)))][::-1,::-1]*255; q=((i%4)*(W//2+6),(i//4)*(H//2+20)); im.paste(Image.fromarray(a).resize((W//2,H//2)),(q[0],q[1]+16)); dr.text((q[0]+6,q[1]+2),f'x={x} mm',fill=255)
    im.save(f'{sys.argv[1]}/{name}.png')
sheet(range(4,20,2),'s1'); sheet(range(20,44,3),'s2')

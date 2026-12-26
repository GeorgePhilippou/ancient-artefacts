"""Counts teeth from the scanned metal: trace the outer edge, fit the axle to it, then find the tooth pitch on clean arcs."""
import sys, json, numpy as np
from scipy.ndimage import map_coordinates, median_filter, uniform_filter1d
from scipy.optimize import least_squares
from PIL import Image
S=sys.argv[1]; d=np.load(S+'/vol.npz'); v=d['vol'].astype('f4'); lo=d['lo']; H=.2
Q={'b1':(0,0,65.5,-2.4,.4,223),'b2':(-.1,.6,16,-5,-3.4,64),'b3':(-1,.6,9.2,-9.8,-8.2,32),'c1':(-3.4,-25.5,10.3,-5,-3,38),'l1':(16.5,19.5,10,-5.4,-3.8,38),'m1':(-.5,45,21.5,-5.8,-3.4,96),'e1':(16.5,-8.4,9,-10.6,-8.6,32),'d2':(-5.7,-39.8,31.2,-11.4,-10.2,127),'e3':(16.5,-9,52.5,-13,-11.4,223),'e4':(15.5,-9,45,-14.8,-13,188),'e5':(15,-7,12,-15.4,-14,50),'k':(17,-31.5,12,-15.4,-14,50),'i1':(-14.8,-74.6,13,-16.8,-15.6,60)}
out={}; strips=[]
for g,(x,y,r,za,zb,N) in Q.items():
    best=None
    for z in np.arange(za,zb+.01,.2):                                        # the single cleanest depth
        im=v[:,:,int(round((z-lo[2])/H))-1:int(round((z-lo[2])/H))+2].mean(2); cx,cy,cr=x,y,r; M=N*40; th=np.arange(M)*2*np.pi/M; w=min(3.5,.12*r+1.5)
        for it in range(7):
            rr=np.arange(-w,w,.05); R,T=np.meshgrid(cr+rr,th,indexing='ij'); U=map_coordinates(im,[(cx+R*np.cos(T)-lo[0])/H,(cy+R*np.sin(T)-lo[1])/H],order=1)>.5
            top=~U[-8:].any(0)&U[:8].all(0); e=np.where(top,cr+rr[len(rr)-1-U[::-1].argmax(0)],np.nan); ok=np.isfinite(e)
            if ok.sum()<M*.06: break
            px,py=cx+e[ok]*np.cos(th[ok]),cy+e[ok]*np.sin(th[ok]); f=least_squares(lambda q:np.hypot(px-q[0],py-q[1])-q[2],[cx,cy,cr],loss='cauchy',f_scale=.35,bounds=([x-3,y-3,r-2],[x+3,y+3,r+2])).x; cx,cy,cr=f; w=max(1.6,w*.8)
        else:
            pitch=40; s=np.where(ok,e,cr); s=s-median_filter(s,pitch*3|1,mode='wrap'); s=np.clip(s,-.8,.8)*ok; amp=np.sqrt(uniform_filter1d(s**2,pitch*3,mode='wrap')); full=uniform_filter1d(ok.astype(float),pitch*3,mode='wrap')>.97; use=full&(amp>.12)&(amp<.6)
            if use.mean()*N<6: continue
            n=np.arange(int(N*.8),int(N*1.2)+1); P=np.array([abs((s*use*np.exp(-1j*k*th)).sum()) for k in n])/np.sqrt((s**2*use).sum()*use.sum()/2)/1; k=int(P.argmax()); q=(P[k]*np.sqrt(use.sum()),)
            if best is None or P[k]*np.sqrt(use.mean())>best[0]: best=(P[k]*np.sqrt(use.mean()),dict(x=round(cx,2),y=round(cy,2),r=round(cr,2),z=round(float(z),1),counted=int(n[k]),model=N,lock=round(float(P[k]),2),teeth_seen=round(float(use.mean()*N)),err=round(N/max(1,use.mean()*N)/2,1),near=[int(i) for i in n[P>.9*P[k]]]),U)
    if best is None: print(g,'no clean edge'); continue
    out[g]=best[1]; print(g,best[1])
json.dump(out,open(S+'/teeth.json','w'))

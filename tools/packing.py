"""Small-file packing for meshes; site/scan.js undoes it."""
import gzip, base64, numpy as np
def pack(V,F,base,lo,hi):
    # neighbours next to each other, then small differences, then gzip. site/scan.js undoes this.
    k=((V-lo)/(hi-lo).max()*1023).astype('u8'); mort=sum(((k[:,c]>>np.uint64(j))&np.uint64(1))<<np.uint64(3*j+c) for j in range(10) for c in range(3))
    rank=np.empty(len(V),'i8'); rank[np.argsort(mort,kind='stable')]=np.arange(len(V)); F=F[np.argsort(rank[F].min(1),kind='stable')]
    flat=F.ravel(); u,first=np.unique(flat,return_index=True); order=u[np.argsort(first)]; assert len(order)==len(V)
    new=np.empty(len(V),'i8'); new[order]=np.arange(len(V)); I=new[flat]; V=V[order]; base=base[order]
    top=np.maximum.accumulate(np.concatenate([[-1],I]))[:-1]+1; code=(top-I).astype('u4')          # 0 = the next new vertex
    q=np.round((V-lo)/(hi-lo)*16383).astype('i4'); d=np.diff(q,axis=0,prepend=np.zeros((1,3),'i4')); z=((d<<1)^(d>>31)).astype('u2')
    dc=np.diff(base.astype('i2'),axis=0,prepend=np.zeros((1,3),'i2')).astype('u1')
    raw=b''.join([*[((code>>(8*j))&255).astype('u1').tobytes() for j in range(3)],*[((z[:,c]>>(8*j))&255).astype('u1').tobytes() for c in range(3) for j in range(2)],*[dc[:,c].tobytes() for c in range(3)]]); assert code.max()<1<<24
    return base64.b64encode(gzip.compress(raw,9,mtime=0)).decode()

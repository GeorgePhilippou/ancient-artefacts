"""Reads the CT scan GLB (data only) into a welded mesh in millimetres."""
import json, struct, numpy as np
def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); o = 20+n+8
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
        t = {5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; s = o+v.get('byteOffset',0)+a.get('byteOffset',0)
        assert v.get('byteStride',4*c) == np.dtype(t).itemsize*c
        return np.frombuffer(b, t, a['count']*c, s).reshape(-1,c)
    V, F, k = [], [], 0
    for m in j['meshes']:
        for p in m['primitives']:
            v = acc(p['attributes']['POSITION']); V.append(v); F.append(acc(p['indices']).reshape(-1,3).astype(np.int64)+k); k += len(v)
    V = np.concatenate(V); F = np.concatenate(F)
    u, inv = np.unique(np.round(V, 3), axis=0, return_inverse=True); F = inv.reshape(-1)[F]
    F = F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    return u.astype(np.float64), F

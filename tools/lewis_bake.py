"""Makes the Lewis Chessmen files from the British Museum's scan (CC BY-NC 4.0).
Usage: python3 -I tools/lewis_bake.py <lewis_chess_set.glb> site/lewis      (needs numpy, scipy, Pillow)
Each piece is stood upright, turned to face front, set to the museum's measured height in mm, and brightened a little."""
import sys, io, json, struct, base64
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.spatial.transform import Rotation as R
# mesh number in the file: name, height in mm (the disc: width)
SET = {8: ('king1', 98.3), 5: ('king3', 97.3), 10: ('queen2', 94), 4: ('queen4', 80), 1: ('bishop', 97), 3: ('knight', 84), 0: ('warder', 94), 7: ('berserker', 82), 6: ('pawn1', 59), 9: ('pawn4', 55.3), 2: ('disc', 53)}
KIND = {5126: ('<f4', 4), 5125: ('<u4', 4), 5123: ('<u2', 2)}
raw = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + n]); B = raw[28 + n:]
def read(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t, s = KIND[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', s * k)
    return np.ndarray((a['count'], k), t, B, o, (st, s)).copy()
blob, meta = b'', {}
for m, (name, size) in SET.items():
    p = J['meshes'][m]['primitives'][0]; P = read(p['attributes']['POSITION']).astype(float); U = read(p['attributes']['TEXCOORD_0']).astype(float); I = read(p['indices']).ravel()
    P = np.c_[P[:, 0], P[:, 2], -P[:, 1]]                                          # z up to y up
    P -= P.mean(0)
    if name == 'disc':
        w, V = np.linalg.eigh(np.cov(P.T)); up = V[:, 0] * np.sign(V[1, 0]); P = P @ R.align_vectors([[0, 1, 0]], [up])[0].as_matrix().T
    else:                                                                          # the thin way through a piece is front to back; a horse is long that way instead
        w, V = np.linalg.eigh(np.cov(P[:, [0, 2]].T)); d = V[:, 1 if name == 'knight' else 0]; d = d * np.sign(d[1]); a = np.arctan2(d[0], d[1]); P = P @ R.from_euler('y', -a).as_matrix().T; print(name, 'turned', round(np.degrees(-a), 1))
    lo, hi = P.min(0), P.max(0); P -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]; P *= size / ((hi - lo)[0] if name == 'disc' else (hi - lo)[1])
    key, first, back = np.unique(np.round(np.c_[P * 500, U * 65535]).astype(np.int64), axis=0, return_index=True, return_inverse=True); P, U, I = P[first], U[first], back.ravel()[I]
    lo, span = P.min(0), np.ptp(P, 0); q = np.round((P - lo) / span * 65535).astype('<u2'); u = np.round(np.clip(U, 0, 1) * 65535).astype('<u2')
    meta[name] = dict(at=len(blob), v=len(P), i=len(I), lo=[round(x, 3) for x in lo], span=[round(x, 3) for x in span]); blob += q.tobytes() + u.tobytes() + I.astype('<u2').tobytes(); assert len(P) < 65536
    v = J['bufferViews'][J['images'][J['textures'][J['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; im = Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB'); a = np.asarray(im)
    empty = a.max(2) < 14; a = a[tuple(distance_transform_edt(empty, return_distances=False, return_indices=True))]      # spread the edges into the empty parts, so no dark seams show
    a = 255 * (a / 255) ** .74; im = Image.fromarray(np.clip(a * 1.04, 0, 255).astype('uint8'))
    im.save(f'{sys.argv[2]}/{name}.webp', quality=80, method=6); im.resize((1024, 1024), Image.LANCZOS).save(f'{sys.argv[2]}/{name}-s.webp', quality=78, method=6)
    print(name, len(P), len(I) // 3, np.round(span, 1))
open(f'{sys.argv[2]}/mesh.js', 'w').write('// Made by tools/lewis_bake.py from the British Museum scan, CC BY-NC 4.0. Positions and picture places as 16-bit numbers, then triangles.\nexport const PARTS = ' + json.dumps(meta, separators=(',', ':')) + ';\nexport const DATA = "' + base64.b64encode(blob).decode() + '";\n')

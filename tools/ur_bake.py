"""Straightens the four photographs in Glenn Gunhouse's "Standard" of Ur model.
Usage: /opt/anaconda3/bin/python -I tools/ur_bake.py <glb> <out folder>"""
import sys, json, struct, io
import numpy as np
from PIL import Image
raw = open(sys.argv[1], 'rb').read(); out = sys.argv[2]
n = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + n]); data = raw[28 + n:]
def view(i): v = j['bufferViews'][i]; o = v.get('byteOffset', 0); return data[o:o + v['byteLength']], v.get('byteStride')
def acc(i):
    a = j['accessors'][i]; b, st = view(a['bufferView']); k = {'VEC2': 2, 'VEC3': 3}[a['type']]; st = st or k * 4; o = a.get('byteOffset', 0)
    return np.array([struct.unpack_from('<%df' % k, b, o + q * st) for q in range(a['count'])])
def homography(dst, src):        # finds the map from dst points to src points
    A, b = [], []
    for (x, y), (u, v) in zip(dst, src): A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]; b += [u, v]
    return np.linalg.solve(np.array(A), np.array(b))
# (mesh, name, which way is right for someone facing that side, size)
for mesh, name, right, (w, h) in [(0, 'war', (-1, 0), (2800, 1222)), (2, 'peace', (1, 0), (2800, 1222)), (1, 'end-right', (0, -1), (870, 1636)), (3, 'end-left', (0, 1), (870, 1636))]:
    p = j['meshes'][mesh]['primitives'][0]; pos = acc(p['attributes']['POSITION']); uv = acc(p['attributes']['TEXCOORD_0'])
    im = Image.open(io.BytesIO(view(j['images'][j['textures'][j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView'])[0])).convert('RGB')
    across = pos[:, 0] * right[0] + pos[:, 1] * right[1]; mid = (across.max() + across.min()) / 2; up = pos[:, 2] > 0
    t = 28 / 58; corner = lambda a, u: ((0 if a < mid else w) if name in ('war', 'peace') or not u else w / 2 + (-1 if a < mid else 1) * w / 2 * t, 0 if u else h)
    dst = [corner(a, u) for a, u in zip(across, up)]; src = uv * im.size
    print(name, [tuple(map(round, d)) for d in dst], src.round().tolist())
    im.transform((w, h), Image.Transform.PERSPECTIVE, homography(dst, src), Image.Resampling.BICUBIC).save(f'{out}/{name}.png')

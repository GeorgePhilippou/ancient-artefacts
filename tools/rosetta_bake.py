"""Rosetta Stone: outline and lettering from the public-domain copy on Wikimedia Commons ("Rosetta Stone BW.jpeg", 1280 px version).
Usage: python3 -I rosetta_bake.py <picture> <site/rosetta folder>"""
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
im = Image.open(sys.argv[1]).convert('L'); W, H = im.size
f = im.point(lambda v: 255 if v > 200 else 0)
for p in [(0, 0), (W-1, 0), (0, H-1), (W-1, H-1)]:
    if f.getpixel(p) == 255: ImageDraw.floodfill(f, p, 128)
solid = np.asarray(f) != 128
cx, cy = 636, 818; pts = []
for i in range(300):
    a = i / 300 * 2 * math.pi; r = 1300
    while r > 0:
        x, y = int(cx + r*math.cos(a)), int(cy + r*math.sin(a))
        if 0 <= x < W and 0 <= y < H and solid[y, x]: break
        r -= .5
    pts.append([round(cx + (r-1.5)*math.cos(a), 1), round(cy + (r-1.5)*math.sin(a), 1)])
edge = Image.fromarray(((~solid)*255).astype('uint8')).filter(ImageFilter.MaxFilter(11))
g = np.asarray(im).astype(float); ink = np.clip((g - 70) / 150, 0, 1) * 255; ink[np.asarray(edge) > 0] = 0
Image.fromarray(ink.astype('uint8')).save(sys.argv[2] + '/ink.jpg', quality=84, optimize=True)
dem = [[485,499,513,528,542,558,574,590,606,623,638,655,672,688,704,719,737,753,769,784,798,812,828,841,855,869,883,899,914,929,946,965],
 [469,483,499,514,531,545,563,578,595,612,627,643,658,673,688,708,725,741,758,773,789,804,819,835,849,865,881,898,913,928,943,960],
 [467,480,493,507,521,535,549,566,582,599,615,633,648,665,683,700,719,737,755,772,786,803,817,833,847,863,884,897,913,928,943,964]]
gr = [[987,1001,1012,1022,1033,1043,1054,1062,1072,1083,1091,1101,1112,1122,1132,1140,1150,1159,1170,1180,1192,1203,1214,1227,1240,1251,1260,1271,1281,1290,1301,1311,1321,1331,1343,1356,1369,1380,1390,1401,1411,1422,1432,1443,1453,1463,1473,1483,1496,1504,1514,1525,1535,1548],
 [988,999,1010,1021,1031,1040,1051,1060,1070,1079,1089,1099,1109,1119,1128,1136,1147,1156,1166,1176,1187,1198,1208,1220,1233,1243,1253,1263,1273,1283,1293,1302,1312,1322,1332,1342,1354,1364,1374,1383,1393,1403,1417,1428,1438,1449,1460,1470,1480,1491,1502,1514,1527,1541],
 [985,996,1006,1018,1027,1039,1051,1060,1069,1079,1088,1099,1109,1118,1128,1136,1146,1155,1164,1174,1184,1195,1205,1218,1230,1241,1251,1261,1271,1279,1290,1300,1311,1322,1333,1344,1353,1362,1373,1381,1390,1400,1412,1422,1434,1445,1456,1465,1476,1487,1497,1509,1521,1534]]
assert all(len(a) == 32 for a in dem) and all(len(a) == 54 for a in gr)
js = '// made by tools/rosetta_bake.py. Outline and line centres in pixels of ink.jpg\n'
js += f'export const W = {W}, H = {H}, OUTLINE = {json.dumps(pts, separators=(",", ":"))};\n'
js += f'export const DEMOTIC = {{ x: [140, 610, 1130], y: {json.dumps(dem, separators=(",", ":"))} }};\nexport const GREEK = {{ x: [140, 610, 870], y: {json.dumps(gr, separators=(",", ":"))} }};\n'
open(sys.argv[2] + '/shape.js', 'w').write(js)
xs, ys = zip(*pts); print(min(xs), max(xs), min(ys), max(ys))

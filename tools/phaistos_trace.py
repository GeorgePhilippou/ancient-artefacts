# Turns D. Herdemerten's tracing of the disc (Wikimedia Commons, "Discos Phaitos Umzeichnung.png", CC BY-SA 3.0) into the two maps the page uses.
# Usage: python3 -I tools/phaistos_trace.py <tracing.png> site/phaistos [check folder]      needs numpy, scipy, scikit-image, Pillow
# map-a.png, map-b.png: red = which sign (reading order, from 1), green = 255 drawn line of a sign, 128 damaged clay, blue = scratched line (the sign after which it shows)
import sys, json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.graph import route_through_array
from skimage.measure import regionprops
P = lambda s: [tuple(map(int, p.split(','))) for p in s.split()]
SEEDS = {'A': '850,1258 777,1272 732,1282 665,1260 592,1250 475,1205 388,1168 332,1110 261,1057 222,1000 196,955 161,892 181,840 152,805 115,758 133,702 145,653 144,594 143,540 185,450 218,390 245,343 277,290 360,237 425,205 497,187 585,160 672,150 747,145 808,176 876,188 962,240 1024,286 1049,323 1105,396 1151,451 1175,507 1198,568 1210,615 1218,690 1218,756 1222,801 1206,856 1160,946 1143,1018 1095,1080 1073,1127 1032,1171 946,1140 910,1152 820,1122 742,1130 658,1118 602,1120 558,1103 507,1072 457,1040 403,1003 345,912 310,851 306,777 300,709 308,650 310,578 328,513 363,450 412,396 437,361 485,340 563,305 617,302 690,300 758,321 834,337 910,375 963,436 1013,495 1055,573 1070,643 1077,681 1077,728 1065,805 1038,863 1013,952 954,985 862,998 800,990 718,993 647,991 569,965 523,912 482,853 458,803 436,740 440,632 477,565 495,537 525,490 612,443 684,450 736,460 823,497 885,527 915,575 935,640 950,718 930,778 890,838 833,870 768,853 704,865 625,835 653,765 570,752 575,675 590,618 622,575 690,585 765,595 805,645 840,703 797,765 718,711',
 'B': '850,1243 781,1259 726,1277 680,1275 622,1255 541,1235 478,1225 435,1200 376,1168 322,1112 276,1078 253,1050 226,1010 198,945 165,885 148,803 137,721 145,633 166,537 190,474 228,398 246,352 294,311 340,265 402,208 462,170 540,155 583,142 668,130 733,140 775,135 832,165 908,197 980,220 1003,252 1040,285 1103,340 1147,402 1200,490 1218,578 1210,638 1220,725 1216,787 1220,822 1208,880 1173,957 1130,1030 1075,1089 1010,1145 915,1137 820,1117 682,1107 585,1100 541,1075 487,1033 437,993 383,940 347,876 303,838 288,752 300,645 312,583 343,524 366,486 382,433 450,380 488,322 545,290 640,298 733,306 789,321 846,345 906,375 970,443 1016,487 1056,527 1061,599 1078,657 1082,702 1078,782 1070,823 1053,872 1036,923 1000,985 903,970 839,976 794,977 728,965 641,950 585,915 548,890 502,853 485,812 467,775 443,713 455,667 460,622 490,552 550,465 597,448 661,440 713,457 762,495 836,557 878,590 903,667 911,712 930,775 917,860 850,840 787,843 735,828 684,828 623,772 586,725 583,664 628,598 708,640 748,672'}
SPIRAL = {'A': '866,1168 740,1202 558,1180 435,1115 310,1010 242,880 232,690 258,520 370,322 497,255 650,226 883,275 975,342 1080,470 1140,655 1137,775 1118,875 1090,940 1010,1055 850,1060 765,1065 650,1058 520,1018 432,935 370,800 362,690 390,560 515,393 640,360 797,395 888,440 970,560 1015,680 1013,762 975,858 910,912 772,930 634,912 540,820 502,680 530,585 590,522 650,512 750,525 765,533 840,580 885,690 860,770 795,805 710,775 665,700 690,645 720,645 770,700 770,730',
 'B': '871,1168 740,1192 605,1183 485,1118 412,1083 290,965 225,850 200,740 205,690 283,465 340,375 425,272 530,222 640,210 704,215 840,238 997,345 1085,440 1130,527 1155,640 1153,745 1120,920 1060,1015 985,1073 940,1062 870,1047 655,1028 550,1000 468,920 410,830 378,760 362,700 400,560 485,445 540,385 640,370 690,370 775,405 840,455 925,520 982,598 1010,700 1005,735 982,828 957,890 830,910 692,893 622,865 570,818 520,720 522,640 580,540 640,521 714,560 810,640 832,745'}
BARS = {'A': '878,1185 932,1300|558,1180 523,1310|335,1043 248,1138|242,883 110,960|224,736 62,828|258,518 82,486|370,322 270,210|548,233 525,153|883,275 950,143|1020,385 1130,293|1140,655 1283,634|1118,875 1247,908|962,1060 1015,1272|852,1062 960,1300|435,1115 512,1013|312,1010 430,925|232,686 362,689|362,688 500,680|550,368 497,255|643,360 653,226|888,442 975,342|1013,762 1135,783|975,870 1090,938|765,1063 772,930|594,518 520,390|762,530 799,396|887,692 1015,682|828,802 908,906|710,775 634,912|722,645 750,525|770,698 885,652',
 'B': '871,1168 930,1292|605,1183 563,1322|412,1083 300,1213|267,943 143,1009|198,745 70,768|283,464 130,399|425,273 342,177|631,212 609,65|917,272 976,145|1082,414 1187,328|1157,675 1298,661|1122,905 1255,940|944,1072 996,1253|544,1000 480,1122|290,964 416,868|205,689 357,701|340,375 482,455|690,370 704,215|882,478 998,345|983,600 1130,527|1010,732 1155,743|937,893 985,1073|693,895 652,1028|468,922 573,824|378,760 522,720|580,541 485,446|757,573 841,455|828,750 980,832|698,730 622,862|715,560 638,689|638,689 828,750'}
NOTES = {'A': '546,1306 268,1143 127,968 74,843 80,504 260,230 408,133 925,139 1111,280 1277,616 1280,870 1036,1254 976,1280 460,1121 327,1022 238,705 478,268 627,236 952,333 1131,761 1101,887 790,1055 371,712 501,408 770,396 1006,655 937,891 662,912 721,532 869,632 682,674',
 'B': '599,1307 321,1215 161,1029 71,790 137,428 331,199 589,71 946,138 1059,207 1286,643 1258,908 1016,1225 506,1130 314,977 211,711 313,436 678,224 971,333 1090,466 1143,721 1025,1039 818,1030 495,931 394,776 475,471 813,443 980,797 653,869 577,560 803,654'}
# worn or broken clay, drawn as stipple on the tracing. A number before the colon is a sign whose shape survives under it
WORN = {'A': '628,72 668,72 668,110 628,110|425,122 445,98 500,80 560,64 628,58 626,85 600,112 572,122 552,140 530,152 505,160 480,190 440,188 436,170 412,165 428,140|847,160 868,138 890,128 920,160 918,215 880,246 840,238 832,210|48,783 70,776 100,775 120,792 100,810 62,832|100,373 145,370 142,395 135,440 122,458 105,425|66:318,398 372,398 412,445 408,495 362,498 338,455|398,440 452,438 452,478 398,482|478,420 498,420 500,446 482,446|1222,962 1228,900 1262,850 1280,856 1264,905 1240,965|1176,1030 1190,993 1234,983 1232,1006 1195,1030|890,1185 900,1180 940,1262 922,1262|160,1008 172,1008 210,1030 208,1040 178,1040|744,1312 776,1330 772,1342 744,1328|1150,662 1168,662 1168,682 1150,682|730,208 755,208 755,226 730,226|1204,466 1228,466 1228,480 1204,480',
 'B': '596,1181 724,1187 742,1195 720,1230 650,1228 640,1237 624,1226 596,1234|8:372,1190 400,1180 420,1196 472,1188 474,1226 445,1237 372,1232|877,88 900,88 918,130 914,166 888,150|900,146 975,144 975,167 948,160 900,164|1072,236 1112,230 1170,290 1160,302 1072,293|382,250 420,262 416,292 392,288|1122,888 1148,888 1146,914 1122,912|1222,922 1256,912 1256,942 1226,942|1110,1094 1138,1098 1136,1148 1116,1148|618,975 658,972 658,1002 620,1000|402,638 434,638 432,653 402,651|836,768 905,795 902,806 836,790|82,818 102,818 100,862 82,862|1172,672 1206,672 1206,690 1172,690|612,210 636,210 636,230 612,230'}
OPEN = {'A': {78: 28, 53: 28, 104: 12, 114: 14}, 'B': {76: 12, 97: 14, 98: 14, 117: 28, 119: 14, 110: 12, 109: 12, 88: 28, 90: 14, 26: 12, 15: 28, 47: 28, 13: 10, 11: 6, 89: 14}}   # outlines with gaps: how far to bridge
ROUND = {'A': [2, 8, 16, 23, 28, 36, 45, 60, 64, 73, 85, 89, 101, 103, 113], 'B': [2, 20]}                      # the shield is a plain circle
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); out = sys.argv[2]; shape = {}
for s, (x0, x1) in dict(A=(0, 1360), B=(1370, 2707)).items():
    a = im[:1420, x0:x1]; green = (a[..., 1] > 200) & (a[..., 2] < 90) & (a[..., 0] < 175) & (a[..., 1] - a[..., 0] > 60); dark = (a[..., 0] < 200) & ~green
    full = nd.binary_fill_holes(nd.label(~green)[0] == nd.label(~green)[0][700, 700]); H, Wd = dark.shape; dark &= full; seeds = np.array(P(SEEDS[s])); yy, xx = np.mgrid[:H, :Wd]
    # the scratched lines: cheapest way along the ink between hand-given points
    cost = np.where(dark, 1.0, 9.0); path = np.zeros_like(dark); trail = []
    def walk(pts):
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            m = 26; l, r, t, b = max(0, min(ax, bx) - m), min(Wd, max(ax, bx) + m), max(0, min(ay, by) - m), min(H, max(ay, by) + m); w = cost[t:b, l:r]
            snap = lambda x, y: min(((yy_ - y) ** 2 + (xx_ - x) ** 2, yy_, xx_) for yy_, xx_ in np.argwhere(w < 2)) [1:] if (w < 2).any() else (y, x)
            q = [snap(ax - l, ay - t), snap(bx - l, by - t)]; r_, _ = route_through_array(w, q[0], q[1], fully_connected=True, geometric=True)
            for y, x in r_: path[y + t, x + l] = True; trail.append((x + l, y + t))
    walk(P(SPIRAL[s])); spiral = trail[:]
    for b in BARS[s].split('|'): walk(P(b))
    rim = nd.binary_dilation(~full, iterations=9) & dark; lines = nd.binary_dilation(path, iterations=4) & dark
    for i, (x, y) in enumerate(P(BARS[s].split('|')[0])): pass
    a0, b0 = map(np.array, P(BARS[s].split('|')[0])); d = b0 - a0; solid = nd.binary_dilation(nd.binary_opening(dark, np.hypot(*np.mgrid[-4:5, -4:5]) < 4.3), iterations=2) & dark; u = np.clip(((xx - a0[0]) * d[0] + (yy - a0[1]) * d[1]) / (d @ d), -.12, 1.05); start = (np.hypot(xx - a0[0] - u * d[0], yy - a0[1] - u * d[1]) < 13) & (solid | path) & dark   # start line with its five dots
    worn = np.zeros_like(dark); kept = {}
    for w in WORN[s].split('|'):
        k, _, q = w.rpartition(':'); pic = Image.new('1', (Wd, H)); ImageDraw.Draw(pic).polygon(P(q), fill=1); m = np.asarray(pic) & dark & ~lines & ~start; worn |= m
        if k: kept[int(k)] = nd.binary_erosion(nd.binary_fill_holes(nd.binary_dilation(m, iterations=6)), iterations=6)
    lines &= ~(~nd.binary_erosion(full, iterations=14)); start &= nd.binary_erosion(full, iterations=8)
    ink = dark & ~worn & ~lines & ~rim & ~start; lab, n = nd.label(ink, np.ones((3, 3))); who = np.zeros(n + 1, int); split = np.zeros_like(lab)
    notes = np.array(P(NOTES[s])); dist = np.sqrt((xx[..., None] - seeds[:, 0]) ** 2 + (yy[..., None] - seeds[:, 1]) ** 2).astype('f4'); near = dist.argmin(2); hurt = worn.copy()
    # stipple = damaged clay: specks, or masses of specks (much ink, many small holes, no long strokes)
    dens = nd.uniform_filter(dark.astype('f4'), 31); area = np.zeros((H, Wd), 'u1'); loose = np.zeros_like(dark)
    for p in regionprops(lab):
        t, l, b, r = p.bbox; cy, cx = p.centroid; big = max(b - t, r - l); m = lab == p.label
        if big < 20 and np.hypot(notes[:, 0] - cx, notes[:, 1] - cy).min() < 60 and dist[int(cy), int(cx)].min() > 34: continue        # group numbers written on the tracing
        if p.area < 60 and dist[int(cy), int(cx)].min() > 40: hurt |= m; continue
        inside = [i for i in range(len(seeds)) if dist[..., i][m].min() < 26] if big > 95 else []
        if len(inside) > 1:          # signs that touch: give each stroke to the nearer sign
            k = np.array(inside)[dist[..., inside].argmin(2)]; split[m] = k[m] + 1; continue
        i = near[m]; i = np.bincount(i).argmax() if len(inside) != 1 else inside[0]
        if dist[..., i][m].min() > 34 and big < 48 and np.hypot(notes[:, 0] - cx, notes[:, 1] - cy).min() < 48: continue
        if dist[..., i][m].min() > 45: loose |= m; continue
        split[m] = i + 1
    for i in range(len(seeds)):
        m = split == i + 1; m &= dist[..., i] < 92
        if i + 1 in ROUND[s]:
            q = np.hypot(xx - seeds[i][0], yy - seeds[i][1]) < 40; q &= dark & ~lines & ~worn; cxs, cys = xx[q & (dist[..., i] > 20)], yy[q & (dist[..., i] > 20)]
            A_ = np.c_[cxs, cys, np.ones(len(cxs))]; z = np.linalg.lstsq(A_, cxs ** 2 + cys ** 2, rcond=None)[0]; ox, oy = z[0] / 2, z[1] / 2; ro = min(35, np.sqrt(z[2] + ox * ox + oy * oy) + 2); c = np.hypot(xx - ox, yy - oy) < ro + 1; area[c] = i + 1; split[c & dark & ~worn] = i + 1; continue
        if i + 1 in kept: m |= split == i + 1
        if not m.any(): print(s, 'sign', i, 'empty'); continue
        ys, xs = np.nonzero(m); t, b, l, r = max(0, ys.min() - 14), min(H, ys.max() + 14), max(0, xs.min() - 14), min(Wd, xs.max() + 14); c = m[t:b, l:r]
        f = nd.binary_fill_holes(c)
        if f.sum() < 2.2 * c.sum(): g = nd.binary_erosion(nd.binary_fill_holes(nd.binary_dilation(c, iterations=6)), iterations=6) | c; f = g if g.sum() > f.sum() * 1.15 else f
        if i + 1 in OPEN[s]: g = np.pad(c, 24); z = OPEN[s][i + 1]; ball = np.hypot(*np.mgrid[-z:z + 1, -z:z + 1]) <= z; f = (nd.binary_fill_holes(nd.binary_closing(g, ball)))[24:-24, 24:-24] if z < 14 else nd.binary_closing(g, np.hypot(*np.mgrid[-z // 2:z // 2 + 1, -z // 2:z // 2 + 1]) <= z / 2)[24:-24, 24:-24] | c
        if f.sum() < 2.4 * c.sum():      # still open: let the scratched lines beside it close the shape
            wall = nd.binary_dilation(c | (dark & ~worn)[t:b, l:r], iterations=3); hole, k = nd.label(~wall)
            for j in range(1, k + 1):
                e = hole == j; ys, xs = np.nonzero(e)
                if ys.min() > 0 and xs.min() > 0 and ys.max() < e.shape[0] - 1 and xs.max() < e.shape[1] - 1 and np.hypot(xs.mean() + l - seeds[i][0], ys.mean() + t - seeds[i][1]) < 34: f = f | nd.binary_dilation(e, iterations=4)
        q, k = nd.label(f); size = np.bincount(q.ravel()); f &= size[q] > 120
        area[t:b, l:r][f] = i + 1; split[(split == i + 1) & ~nd.binary_dilation(area == i + 1, iterations=2)] = 0
    for k, m in kept.items(): area[m & (area == 0)] = k
    order = np.where(area > 0, area.astype(int), 999); _, idx = nd.distance_transform_edt(area == 0, return_indices=True); nearest = area[idx[0], idx[1]].astype(int)
    first = nd.minimum_filter(order, footprint=np.hypot(*np.mgrid[-44:45, -44:45]) < 44); when = np.where(first < 999, np.minimum(first, nearest), nearest)
    # the spiral grows without gaps: each point shows no later than any point further along it
    sp = np.array(spiral); own = np.minimum.accumulate(when[sp[:, 1], sp[:, 0]][::-1])[::-1]; grid = np.zeros((H, Wd), int); grid[sp[:, 1], sp[:, 0]] = own; far, ix = nd.distance_transform_edt(grid == 0, return_indices=True); when = np.where(far < 3.5, grid[ix[0], ix[1]], when)
    alll = lines | start | loose; M = np.zeros((H, Wd, 3), 'u1'); M[..., 0] = area; M[..., 1] = np.where((split > 0), 255, np.where(hurt, 128, 0)); M[..., 2] = np.where(alll & (split == 0), when, 0)
    ys, xs = np.nonzero(full); cx, cy = xs.mean(), ys.mean(); R = np.sqrt(full.sum() / np.pi); rim_r = []
    for k in range(120):
        t = k / 120 * 2 * np.pi; q = np.arange(0, 900); X = np.clip((cx + q * np.cos(t)).astype(int), 0, Wd - 1); Y = np.clip((cy + q * np.sin(t)).astype(int), 0, H - 1); rim_r.append(round(float(q[full[Y, X]].max() / R), 4))
    pos = []
    for i in range(len(seeds)):
        ys, xs = np.nonzero(area == i + 1); pos.append([round(float((xs.mean() - cx) / R), 3), round(float((ys.mean() - cy) / R), 3), round(float(max(np.ptp(xs), np.ptp(ys)) / R), 3)] if len(xs) else [round(float((seeds[i][0] - cx) / R), 3), round(float((seeds[i][1] - cy) / R), 3), .12])
    shape[s] = dict(c=[round(float(cx), 1), round(float(cy), 1)], r=round(float(R), 1), rim=rim_r, at=pos); Image.fromarray(M).save(f'{out}/map-{s.lower()}.png', optimize=True)
    if len(sys.argv) > 3:
        v = np.full((H, Wd, 3), 255, 'u1'); rng = np.random.default_rng(2); col = rng.integers(110, 240, (260, 3)); col[0] = 250; v = col[area].astype('u1'); v[split > 0] = [60, 0, 0]; v[hurt] = [255, 150, 0]; v[M[..., 2] > 0] = [0, 60, 220]; v[~full] = 255
        I = Image.fromarray(v); D = ImageDraw.Draw(I); [D.text((x - 6, y - 5), str(i + 1), fill=(255, 0, 0)) for i, (x, y) in enumerate(seeds)]; I.save(f'{sys.argv[3]}/chk{s}.png')
open(out + '/trace.js', 'w').write('// made by tools/phaistos_trace.py from D. Herdemerten\'s tracing (CC BY-SA 3.0): centre, mean radius, outline, and each sign\'s place and size\nexport const TRACE = ' + json.dumps(shape, separators=(',', ':')) + ';\n')

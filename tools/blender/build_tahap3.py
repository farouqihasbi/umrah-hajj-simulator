# Tahap 3: Mas'a (tempat sa'i): lantai dua arah dengan jalur kursi roda, bukit Safa dan Marwah, lampu hijau, tiang, plafon, dinding dalam,
# pembatas, dan tempat minum Zamzam.
#
#   python tools/blender/build_tahap3.py <folder keluaran>          (modul bpy, Pillow, numpy)
# lalu salin masaa.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/masaa.glb --ringkas
#
# Lebar dan panjang lintasan (kerangka lokal Mas'a, sumbunya di x = 0) dibaca dari MASAA di src/game/config/world.ts; penataan modul ada di src/game/render/haram/masaaModules.ts.
# Dinding berjendela, pilar, plafon, lampu, batu bukit, gelang Safa, dinding pintu Marwah, dan balok barat adalah permukaan NURBS dari Grasshopper
# (tools/rhino/interior.py jenis 30 sampai 38); cahayanya di-bake ke warna titik. Tambahkan --cepat untuk hasil kasar yang cepat.
# Modul: x melintang/sepanjang dinding, y ke atas, +z ke depan (ke arah orang yang melihatnya). Ukuran: docs/UKURAN.md.
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import bvhtree, kdtree
from asetlib import Atlas, Mesh, V, baca_rhino, export, noise, pbr, save_set, side_frame, to_object, tris

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
CFG = open(os.path.join(HERE, '../../src/game/config/world.ts'), encoding='utf8').read()
CFG = CFG[CFG.index('export const MASAA = {'):]
num = lambda k: float(re.search(rf'\b{k}: (-?[\d.]+)', CFG).group(1))
X0, X1, SAFA, MARWAH = num('x0'), num('x1'), num('safaZ'), num('marwahZ')
W, MID, END = X1 - X0, (X0 + X1) / 2, 10.0       # END = dinding ujung di belakang titik Safa/Marwah
BAY, H = 8.0, 11.75                              # jarak tiang; tinggi ruang Mas'a 11,75 m (docs/UKURAN.md)
LANE = 2.1                                       # garis pemisah lajur kursi roda dari sumbu (saiCrowd.ts: kursi roda 1,6; pejalan mulai 2,6)

GD, GM, GL, LG = (142, 102, 34), (222, 174, 74), (250, 222, 140), 150
PUTIH, KREM, ABU = (242, 240, 234), (232, 221, 190), (150, 152, 156)
MRM, AMB, HTM, CKL = (222, 223, 222), (222, 176, 104), (34, 32, 32), (96, 52, 38)        # marmer putih kelabu, batu kuning, bingkai hitam, cokelat rangka lampu hijau
ORN = json.load(open(os.path.join(HERE, '../rhino/ornamen.json'), encoding='utf8'))
A = Atlas(1024)
for q in (('kaset', 0, 0, 400, 400), ('muka', 410, 0, 300, 170), ('marmer_dinding', 410, 180, 240, 240), ('tatah', 660, 180, 50, 240), ('jendela', 720, 0, 210, 330), ('amber', 720, 340, 100, 200), ('pita', 0, 410, 400, 46), ('gerigi', 0, 462, 400, 30),
          ('gerigi_panjang', 0, 498, 400, 24), ('ventilasi', 0, 528, 400, 44), ('pagar', 0, 578, 400, 70), ('arkade', 0, 654, 300, 46), ('bintang', 310, 654, 90, 90), ('pita_kosong', 0, 706, 300, 60), ('kisi', 0, 772, 240, 200), ('pintu', 410, 430, 220, 240),
          ('marmer_gelap', 410, 680, 300, 80), ('batu_selang', 410, 770, 300, 40)): A.region(*q)
for i, n in enumerate(('emas', 'putih', 'krem', 'abu', 'biru', 'hijau', 'hitam', 'cokelat')): A.region(n, 940, i * 60, 52, 52)


def px(n, pts):
    _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])


def fill(n, col, h, r, m):
    _, _, w, hh = A.at[n]; A.poly(px(n, [(-2, -2), (w + 2, -2), (w + 2, hh + 2), (-2, hh + 2)]), col, h, r, m)


def rect(n, x0, y0, x1, y1, col, h, r, m): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def garis(n, pts, w, *a): A.line(px(n, pts), w, *a)
def kotak(n, d, w, *a): _, _, x, y = A.at[n]; garis(n, [(d, d), (x - d, d), (x - d, y - d), (d, y - d), (d, d), (d + 4, d)], w, *a)
def bulat(cx, cy, r, k=28): return [(cx + r * math.cos(i / k * 2 * math.pi), cy + r * math.sin(i / k * 2 * math.pi)) for i in range(k + 1)]


def star(n, x, y, r, w, col=GM, h=215, m=LG, k=.54, pts=8, solid=False):
    p = px(n, [(x + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k), y + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k)) for i in range(pts * 2 + 1)])
    if solid: A.poly(p, col, h, 90, m)
    else: A.line(p + [p[1]], w, col, h, 90, m)


rng = np.random.default_rng(5)
def urat(n, k, c, tebal=.9):
    _, _, w, h = A.at[n]
    for _ in range(k):
        x, y = rng.uniform(0, w), rng.uniform(0, h); p = [(x, y)]
        for _ in range(7): x, y = min(w - 1, max(0, x + rng.uniform(3, 20))), min(h - 1, max(0, y + rng.uniform(-9, 15))); p.append((x, y))
        garis(n, p, tebal, c, 126, 70, 0)
def sulur(n, y, amp, langkah, col, h, r=100, m=0):
    """jalinan sulur dan daun, ornamen tanpa huruf"""
    _, _, w, _ = A.at[n]
    for s in (1, -1): garis(n, [(x, y + s * amp * math.sin(x / langkah * math.pi)) for x in range(-2, w + 4, 2)], max(1.2, amp * .18), col, h, r, m)
    for i in range(int(w / langkah) + 1): x = (i + .5) * langkah; A.poly(px(n, [(x - amp * .45, y), (x, y - amp * .5), (x + amp * .45, y), (x, y + amp * .5)]), col, h, r, m)


for n, c, h, r, m in (('emas', GM, 128, 75, LG), ('putih', PUTIH, 128, 80, 0), ('krem', (240, 230, 206), 128, 110, 0), ('abu', ABU, 128, 100, 40), ('biru', (92, 150, 190), 128, 90, 0), ('hijau', (24, 92, 66), 128, 110, 0), ('hitam', HTM, 128, 90, 0), ('cokelat', CKL, 128, 100, 0)): fill(n, c, h, r, m)

# plafon: satu petak persegi krem; bingkai merah bata berukir, empat panel putih, dan bidang tengah bersulur
fill('kaset', (246, 240, 226), 128, 130, 0); MB = (182, 128, 104)
for d, w, c, h in ((20, 26, (232, 220, 194), 150), (46, 16, MB, 118), (60, 4, (250, 246, 236), 190)): kotak('kaset', d, w, c, h, 130, 0)
for a in (200 - 52, 200 + 52):
    garis('kaset', [(a, 62), (a, 338)], 13, MB, 116, 130, 0); garis('kaset', [(62, a), (338, a)], 13, MB, 116, 130, 0)
    for e in (-8, 8): garis('kaset', [(a + e, 62), (a + e, 338)], 2.4, (252, 248, 238), 190, 130, 0); garis('kaset', [(62, a + e), (338, a + e)], 2.4, (252, 248, 238), 190, 130, 0)
for x in (104, 200, 296):
    for y in (104, 200, 296):
        r = 34 if x == y == 200 else 27; c = (226, 204, 168)
        A.poly(px('kaset', bulat(x, y, r + 3)), (238, 228, 206), 150, 130, 0); star('kaset', x, y, r, 3, c, 200, 0); star('kaset', x, y, r * .55, 2.2, MB, 180, 0, .5)
        for i in range(8): t = i * math.pi / 4 + math.pi / 8; A.poly(px('kaset', bulat(x + math.cos(t) * r * .82, y + math.sin(t) * r * .82, 3.2, 8)), c, 190, 130, 0)
for i in range(26):                                             # rangkaian kelopak pada bingkai merah bata
    t = 46 + i * 12.4
    for q in ((t, 46), (t, 354), (46, t), (354, t)): star('kaset', *q, 4.4, 1.4, (240, 226, 200), 170, 0, .5, 4)

# spandrel di atas jendela: kisi putih menonjol di atas dasar kelabu
fill('muka', (204, 206, 202), 70, 120, 0)
for j in range(8):
    for i in range(13):
        x, y = i * 25, j * 25 + (12.5 if i % 2 else 0)
        A.poly(px('muka', [(x, y - 11), (x + 7.5, y - 3), (x + 7.5, y + 4), (x, y + 11), (x - 7.5, y + 4), (x - 7.5, y - 3)]), PUTIH, 190, 90, 0); garis('muka', [(x - 12.5, y), (x + 12.5, y)], 2.2, (232, 231, 226), 170, 100, 0); A.poly(px('muka', bulat(x, y, 2.6, 8)), (170, 176, 178), 110, 110, 0)
garis('muka', [(0, 2), (300, 2)], 7, PUTIH, 215, 90, 0); [garis('muka', [(x, 0), (x, 170)], 8, PUTIH, 215, 90, 0) for x in (3, 297)]
fill('marmer_dinding', MRM, 128, 70, 0); urat('marmer_dinding', 46, (204, 206, 207)); urat('marmer_dinding', 12, (188, 191, 194), 1.6)
for i in range(7): garis('marmer_dinding', [(0, i * 40), (240, i * 40)], 1.1, (184, 185, 186), 60, 120, 0); garis('marmer_dinding', [(i * 40, 0), (i * 40, 240)], 1.1, (184, 185, 186), 60, 120, 0)
fill('marmer_gelap', (58, 46, 44), 128, 60, 0); urat('marmer_gelap', 26, (120, 98, 90)); urat('marmer_gelap', 10, (164, 142, 130), .8); [garis('marmer_gelap', [(x, 0), (x, 80)], 1.2, (30, 24, 24), 70, 110, 0) for x in range(0, 301, 50)]
fill('tatah', HTM, 118, 80, 0); rect('tatah', 7, 8, 43, 232, (150, 116, 62), 150, 100, 60); rect('tatah', 10, 12, 40, 228, AMB, 128, 80, 0); urat('tatah', 10, (204, 150, 78)); star('tatah', 25, 26, 9, 1.8, HTM, 150, 0); star('tatah', 25, 214, 9, 1.8, HTM, 150, 0)
fill('amber', AMB, 128, 75, 0); urat('amber', 26, (206, 156, 84), 1.4); urat('amber', 14, (238, 206, 150)); [garis('amber', [(0, y), (100, y)], 1, (176, 132, 72), 70, 110, 0) for y in range(0, 201, 25)]
# kaca jendela: kaca terang di balik kisi geometris; bagian tengahnya lebih rapat seperti pada foto
fill('jendela', (214, 228, 234), 128, 60, 0)
for i in range(6):
    for j in range(10):
        for g in ORN['girih']: garis('jendela', [((i + a) * 37 - 6, (j + b) * 37 - 8) for a, b in g], 2.6, (98, 100, 96), 180, 110, 0)
for x in (67, 143): garis('jendela', [(x, 0), (x, 330)], 5, HTM, 200, 90, 0)
for y in (170, 250): garis('jendela', [(0, y), (210, y)], 5, HTM, 200, 90, 0)
fill('pita', (238, 230, 208), 128, 110, 0); [garis('pita', [(-2, y), (402, y)], 3.4, GM, 190, 85, LG) for y in (3, 43)]; sulur('pita', 23, 12, 20, (212, 182, 118), 185, 95, 60)
for n, s, h in (('gerigi', 12.5, 30), ('gerigi_panjang', 6.25, 24)):
    fill(n, (206, 198, 178), 60, 140, 0)
    for i in range(int(400 / s)): rect(n, i * s + s * .2, h * .18, i * s + s * .8, h * .9, (250, 246, 236), 200, 100, 0)
    garis(n, [(0, 1), (400, 1)], 4, PUTIH, 210, 100, 0)
fill('ventilasi', (236, 230, 214), 128, 110, 0); [garis('ventilasi', [(-2, y), (402, y)], 2, (190, 170, 130), 170, 100, 0) for y in (3, 41)]
for i in range(16): x = 12.5 + i * 25; A.poly(px('ventilasi', bulat(x, 22, 9.5)), HTM, 50, 120, 0); garis('ventilasi', bulat(x, 22, 10), 1.8, GD, 170, 90, LG); star('ventilasi', x, 22, 7, 1.4, (150, 122, 66), 120, LG, .5, 6)
fill('pagar', PUTIH, 140, 90, 0)                             # pagar balkon: panel hitam bermotif emas di antara tiang batu putih
for i in range(5): x = i * 80; rect('pagar', x + 8, 6, x + 72, 66, HTM, 90, 90, 40); [star('pagar', x + 24 + 32 * k, 36, 14, 2, GM, 190, LG) for k in (0, 1)]; [star('pagar', x + 8 + 16 * k, 36 + (14 if k % 2 else -14), 6, 1.6, GD, 160, LG, .5, 4) for k in range(5)]
fill('arkade', (240, 236, 224), 128, 110, 0)
for i in range(12): x = i * 25; A.poly(px('arkade', [(x + 5, 44), (x + 5, 20), (x + 8, 11), (x + 12.5, 7), (x + 17, 11), (x + 20, 20), (x + 20, 44)]), (188, 184, 170), 50, 130, 0)
garis('arkade', [(0, 2), (300, 2)], 4, PUTIH, 210, 100, 0)
fill('bintang', CKL, 118, 100, 0); kotak('bintang', 5, 4, GM, 190, 80, LG); star('bintang', 45, 45, 30, 4); star('bintang', 45, 45, 12, 1, GM, 200, LG, solid=True)
# pita tempat tulisan ayat pada bangunan aslinya: dibiarkan KOSONG, hanya bingkai dan keterangan
fill('pita_kosong', (232, 224, 200), 128, 120, 0); garis('pita_kosong', [(16, 10), (284, 10), (294, 30), (284, 50), (16, 50), (6, 30), (16, 10), (20, 10)], 2.4, (150, 122, 84), 160, 110, 0); x, y, w, h = A.at['pita_kosong']; A.text((x + w / 2, y + h / 2), 'perlu aset kaligrafi', 14, (150, 122, 84))
fill('batu_selang', (212, 208, 196), 128, 90, 0); [rect('batu_selang', i * 20, -2, i * 20 + 20, 42, (150, 140, 124), 128, 90, 0) for i in range(0, 15, 2)]; [garis('batu_selang', [(i * 20, 0), (i * 20, 40)], 1.2, (120, 112, 98), 70, 120, 0) for i in range(16)]
# daun pintu ganda berlapis logam krem keemasan dengan bintang bersinar
n = 'pintu'; fill(n, (188, 172, 140), 128, 95, 60); kotak(n, 6, 5, (222, 206, 170), 190, 85, 60); garis(n, [(110, 0), (110, 240)], 3, (110, 96, 70), 50, 120, 40)
for r, w in ((86, 3), (64, 2.4), (40, 2.4)): star(n, 110, 118, r, w, (226, 210, 174), 195, 60, .72, 12)
for i in range(12): t = i * math.pi / 6; A.poly(px(n, bulat(110 + math.cos(t) * 62, 118 + math.sin(t) * 62, 7, 14)), (236, 224, 196), 205, 70, 60); A.poly(px(n, bulat(110 + math.cos(t + .26) * 88, 118 + math.sin(t + .26) * 88, 4, 10)), (150, 130, 92), 90, 90, 60)
A.poly(px(n, bulat(110, 118, 12)), (240, 228, 200), 210, 70, 60)

fill('kisi', (206, 196, 170), 70, 140, 0)                   # panel ukir bermotif bintang untuk tempat minum dan pembatas
for j in range(5):
    for i in range(7): star('kisi', i * 40, j * 40 + 20, 21, 4, PUTIH, 200, 0, .72); star('kisi', i * 40 + 20, j * 40 + 40, 9, 2.4, PUTIH, 190, 0, .5, 4)
atlas = A.bake(OUT, 'atlas_masaa', 2.0)


# lantai: petak marmer putih kekuningan, 4 × 4 lembar per 4 m
n = 512; yy, xx = np.mgrid[0:n, 0:n] / n; c = np.floor(xx * 4).astype(int), np.floor(yy * 4).astype(int); tone = np.random.default_rng(3).uniform(-6, 6, (4, 4))[c[1], c[0]]
d = np.minimum(np.minimum((xx * 4) % 1, 1 - (xx * 4) % 1), np.minimum((yy * 4) % 1, 1 - (yy * 4) % 1)) / 4 * n; seam = np.clip(1.3 - d, 0, 1)
cl = noise(n, 5, 1) * .6 + noise(n, 14, 2) * .4; vein = np.exp(-(np.abs(noise(n, 6, 4) + .3 * noise(n, 19, 5) - .65) / .014) ** 2)
b = 236 + tone + (cl - .5) * 16 - vein * 6 - seam * 52
lantai = save_set(OUT, 'lantai_masaa', np.dstack([b, b * .985, b * .95]), -seam * .4, 56 + cl * 24 + seam * 80, np.zeros((n, n)), 1.2, wrap=True)
# batu bukit: cokelat kelabu berurat
hh = noise(n, 4, 21) * .45 + noise(n, 11, 22) * .3 + noise(n, 31, 23) * .17 + noise(n, 90, 24) * .08; ret = np.exp(-(np.abs(noise(n, 5, 25) - .5) / .02) ** 2)
t = np.clip(.62 + (hh - .5) * 1.1 - ret * .22, 0, 1)[..., None]
batu = save_set(OUT, 'batu_bukit', t * np.array([186, 164, 142]) + 10, hh - ret * .3, 205 - hh * 50, np.zeros((n, n)), 7, wrap=True)
basah = save_set(OUT, 'batu_marwah', (t * np.array([176, 152, 104]) - (hh < .46)[..., None] * 34 + 8).clip(16, 255), hh - ret * .3, (150 - hh * 170).clip(38, 150), np.zeros((n, n)), 6, wrap=True) | {'normal': batu['normal']}

HJ = (.10, .92, .36)
M = {'marmer': pbr('marmer', color=(.86, .84, .79), rough=.3), 'ornamen': pbr('ornamen', atlas), 'plafon': pbr('plafon', atlas), 'lantai': pbr('lantai', lantai), 'batu': pbr('batu', batu), 'batu_basah': pbr('batu_basah', basah), 'jendela': pbr('jendela', atlas), 'cahaya': pbr('cahaya', color=(1, .97, .90), rough=.5, emit=(1, .93, .78)),
     'garis_lajur': pbr('garis_lajur', color=(.30, .27, .22), rough=.35), 'lajur_roda': pbr('lajur_roda', color=(.60, .55, .45), rough=.4),
     'kaca': pbr('kaca', color=(.80, .92, .94), rough=.08, alpha=.22), 'lampu_hijau': pbr('lampu_hijau', color=HJ, rough=.4, emit=(.02, .80, .16))}
uv = A.uv; EMAS, PTH, KRM, AB, BR, HI = (uv(k) for k in ('emas', 'putih', 'krem', 'abu', 'biru', 'hijau'))
O = V(0, 0, 0); ONE = (0, 0, 1, 1); NZ = V(0, 0, 1)


def mid(r): return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


def flat(m, mat, x0, x1, z0, z1, y, s=.25):
    """bidang mendatar menghadap ke atas; UV = meter × s"""
    m.quad(mat, [V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0)], [(x0 * s, -z1 * s), (x1 * s, -z1 * s), (x1 * s, -z0 * s), (x0 * s, -z0 * s)])


def lantai_masaa():
    """lantai seluruh Mas'a dalam koordinat dunia: dua lajur pejalan kaki, lajur kursi roda di tengah, garis tepi, dan panah arah yang tertanam rata"""
    m = Mesh(); z0, z1 = MARWAH - END, SAFA + END; y = .025
    for a, b_, mat in ((X0, X0 + .5, 'garis_lajur'), (X0 + .5, MID - LANE - .12, 'lantai'), (MID - LANE - .12, MID - LANE + .12, 'garis_lajur'), (MID - LANE + .12, MID + LANE - .12, 'lajur_roda'),
                       (MID + LANE - .12, MID + LANE + .12, 'garis_lajur'), (MID + LANE + .12, X1 - .5, 'lantai'), (X1 - .5, X1, 'garis_lajur')): flat(m, mat, a, b_, z0, z1, y)
    # lajur timur menuju Marwah (-z), lajur barat menuju Safa (+z)
    for s, dz in ((1, -1), (-1, 1)):
        x = MID + s * (LANE + W / 2) / 2; z = SAFA - 18
        while z > MARWAH + 14:
            for k in (0, 1):
                c = z + dz * k * 1.1
                for e in (1, -1):
                    p = [V(x, y + .006, c + dz * .9), V(x, y + .006, c + dz * .45), V(x + e * .9, y + .006, c - dz * .45), V(x + e * .9, y + .006, c)]
                    if (p[1] - p[0]).cross(p[2] - p[0]).y < 0: p = p[::-1]
                    m.quad('garis_lajur', p)
            z -= 24
    return m


BK = W / 2 - 1                                  # setengah lebar tapak bukit; sama dengan tabrakan di Masaa.tsx


def dari(modul, lod, cermin_z=True, nama=None):
    """modul NURBS dari Grasshopper (tools/rhino/interior.py jenis 30 sampai 38)"""
    m = baca_rhino(os.path.join(HERE, f'../rhino/out/interior_{modul}.json'), lod, uv, cermin_z=cermin_z); x0, y0, x1, y1 = uv('pita_kosong')
    for f in m.f:                                                  # bidang bertulisan di sisi cermin dibalik lagi supaya terbaca
        w = f[2]; luas = sum(w[i - 1][0] * w[i][1] - w[i][0] * w[i - 1][1] for i in range(len(w)))
        if luas < 0 and all(x0 - 1e-6 <= a <= x1 + 1e-6 and y0 - 1e-6 <= b <= y1 + 1e-6 for a, b in w): w[:] = [(x0 + x1 - a, b) for a, b in w]
    return m


def bukit(modul, mat, lod):
    """batu Safa/Marwah (bongkah NURBS dari Grasshopper) di balik kaca pengaman. Muka depan (+z) menghadap lintasan; tapaknya sama dengan kotak tabrakan 38 × 7 m"""
    m = Mesh(); muka = []
    for q in json.load(open(os.path.join(HERE, f'../rhino/out/interior_{modul}.json'), encoding='utf8'))['lod'][lod]:
        nu, nv = len(q['us']), len(q['vs']); lu, lv, *c = q['k']; c = V(*c); P = [V(*(a / 1e4 for a in q['p'][i:i + 3])) for i in range(0, len(q['p']), 3)]
        for j in range(nv - 1):
            for i in range(nu - 1):
                f = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; a, b, d, e = (P[t * nu + s] for s, t in f)
                if (d - a).cross(e - b).dot((a + b + d + e) / 4 - c) < 0: f = f[::-1]
                muka.append(([P[t * nu + s].copy() for s, t in f], [(q['us'][s] * lu / 2.6 + c.x * .37, q['vs'][t] * lv / 2.6 + c.z * .41) for s, t in f]))
    # bongkah saling menembus: muka yang terkubur, atau hanya terlihat dari dinding di belakangnya, dibuang (tidak ada sinar yang lolos ke depan atau ke atas)
    pohon = bvhtree.BVHTree.FromPolygons([p for ps, _ in muka for p in ps], [range(k * 4, k * 4 + 4) for k in range(len(muka))])
    arah = [V(math.cos(t) * math.cos(e), math.sin(e), math.sin(t) * math.cos(e)) for e in (.02, .3, .65, 1.1, 1.5) for t in [k * math.pi / 7 - .2 for k in range(8)]]
    for ps, w in muka:
        n = (ps[2] - ps[0]).cross(ps[3] - ps[1])
        if n.length < 1e-9: continue
        n.normalize(); titik = [sum(ps, V(0, 0, 0)) / 4 + n * .02] + [p * .9 + sum(ps, V(0, 0, 0)) * .025 + n * .02 for p in ps]
        if any(n.dot(d) > 0 and pohon.ray_cast(o, d)[0] is None for o in titik for d in arah): m.quad(mat, ps, w)
    m.quad(mat, [V(-BK, .5, 2.7), V(BK, .5, 2.7), V(BK, .5, -3.4), V(-BK, .5, -3.4)], [(-7, 1), (7, 1), (7, -1.3), (-7, -1.3)])      # dasar di sela-sela bongkah
    F = side_frame(NZ, 3.1)
    m.box('marmer', F, -BK, BK, 0, .5, 0, .4, ONE); m.quad('marmer', [F(-BK, .5, 0), F(-BK, .5, .4), F(BK, .5, .4), F(BK, .5, 0)])
    m.box('ornamen', F, -BK, BK, .40, .50, .4, .44, EMAS)
    for s in (1, -1):
        c = side_frame(V(s, 0, 0), BK - .2); m.box('marmer', c, -3.5, 3.1, 0, .5, -.2, .2, ONE, back=True)
    k = (17, 11, 5)[lod]
    for i in range(k):
        a, b_ = -BK + 2 * BK * i / k, -BK + 2 * BK * (i + 1) / k
        for q in ((1, -1) if lod == 0 else (1,)):
            p = [F(a + .06, .5, .2), F(b_ - .06, .5, .2), F(b_ - .06, 1.45, .2), F(a + .06, 1.45, .2)]; m.quad('kaca', p if q > 0 else p[::-1])
        if lod < 2: m.box('ornamen', F, a - .04 if i else a, a + .04, .5, 1.45, .16, .24, EMAS)
    m.box('ornamen', F, -BK, BK, 1.45, 1.53, .14, .26, EMAS, back=lod == 0)
    m.quad('ornamen', [F(-BK, 1.53, .26), F(BK, 1.53, .26), F(BK, 1.53, .14), F(-BK, 1.53, .14)], [mid(EMAS)] * 4)
    return m


def pembatas(lod):
    """pembatas rendah 4 m antara Mas'a dan ruang masjid: panel ukir di antara dua tiang pendek, pegangan emas; tampak dari dua sisi"""
    m = Mesh(); w = 4.0; k = uv('kisi')
    for s in (1, -1):
        F = side_frame(NZ * s, 0)
        if lod < 2:
            if lod == 0:
                m.box('marmer', F, -w / 2, w / 2, 0, .28, 0, .28, ONE); m.quad('marmer', [F(-w / 2, .28, .28), F(w / 2, .28, .28), F(w / 2, .28, .16), F(-w / 2, .28, .16)])
            else: m.quad('marmer', [F(-w / 2, 0, .16), F(w / 2, 0, .16), F(w / 2, .28, .16), F(-w / 2, .28, .16)])
            m.quad('ornamen', [F(-w / 2, .28, .16), F(w / 2, .28, .16), F(w / 2, 1.34, .16), F(-w / 2, 1.34, .16)], [(k[0], k[1]), (k[2], k[1]), (k[2], k[3]), (k[0], k[3])])
            if lod == 0: m.box('marmer', F, -w / 2 - .22, -w / 2 + .22, 0, 1.40, 0, .32, ONE)
        else: m.quad('ornamen', [F(-w / 2, 0, .24), F(w / 2, 0, .24), F(w / 2, 1.46, .24), F(-w / 2, 1.46, .24)], [mid(PTH)] * 4); continue
        if lod == 0: m.box('ornamen', F, -w / 2, w / 2, 1.34, 1.46, 0, .24, EMAS)
        else: m.quad('ornamen', [F(-w / 2, 1.34, .24), F(w / 2, 1.34, .24), F(w / 2, 1.46, .24), F(-w / 2, 1.46, .24)], [mid(EMAS)] * 4)
    m.quad('ornamen', [V(-w / 2, 1.46, .24), V(w / 2, 1.46, .24), V(w / 2, 1.46, -.24), V(-w / 2, 1.46, -.24)], [mid(EMAS)] * 4)
    return m


def tanda(lod):
    """tiang lampu hijau di batas awal dan akhir lari kecil"""
    m = Mesh(); n = (12, 8, 4)[lod]
    m.lathe('lampu_hijau', [(.16, .5), (.16, 6.6)], n, O, ONE)
    m.lathe('ornamen', [(.30, 0), (.30, .42), (.18, .52)], n, O, AB); m.lathe('ornamen', [(.18, 6.6), (.24, 6.7), (.10, 6.95), (0, 7.0)], n, O, EMAS)
    if lod == 0:
        for y in (2.0, 3.5, 5.0): m.lathe('ornamen', [(.16, y), (.20, y + .03), (.20, y + .10), (.16, y + .13)], n, O, EMAS)
    return m


def zamzam(lod):
    """tempat minum Zamzam: meja marmer 3,4 × 0,9 m berpanel ukir, tiga wadah berkeran, tumpukan gelas, tempat gelas bekas, papan nama"""
    m = Mesh(); w, d, h = 3.4, .9, 1.1; F = side_frame(NZ, 0); K = side_frame(V(0, 0, -1), 0); k = uv('kisi')
    m.box('marmer', F, -w / 2, w / 2, 0, h, -d / 2, d / 2 - .04, ONE, back=True)
    m.quad('marmer', [V(-w / 2 - .05, h + .06, d / 2 + .03), V(w / 2 + .05, h + .06, d / 2 + .03), V(w / 2 + .05, h + .06, -d / 2 - .03), V(-w / 2 - .05, h + .06, -d / 2 - .03)])
    m.box('marmer', F, -w / 2 - .05, w / 2 + .05, h - .02, h + .06, -d / 2 - .03, d / 2 + .03, ONE, back=True)
    for i in range(3):
        a = -w / 2 + .12 + i * (w - .24) / 3; b_ = a + (w - .24) / 3 - .08; m.quad('ornamen', [F(a, .22, d / 2 - .03), F(b_, .22, d / 2 - .03), F(b_, h - .16, d / 2 - .03), F(a, h - .16, d / 2 - .03)], [(k[0], k[1]), (k[2], k[1]), (k[2], k[3]), (k[0], k[3])])
    if lod < 2: m.box('ornamen', F, -w / 2, w / 2, h - .12, h - .05, d / 2 - .04, d / 2, EMAS)
    n = (16, 8, 5)[lod]; t = h + .06
    for x in (-1.1, 0, 1.1):
        c = V(x, 0, -.08)
        m.lathe('ornamen', [(.24, t), (.25, t + .04), (.25, t + .58), (.23, t + .64)] if lod < 2 else [(.25, t), (.25, t + .64)], n, c, KRM)
        m.lathe('ornamen', [(.26, t + .62), (.26, t + .70), (.20, t + .76), (0, t + .77)] if lod < 2 else [(.26, t + .62), (0, t + .77)], n, c, BR)
        if lod < 2:
            m.lathe('ornamen', [(.255, t + .30), (.255, t + .40)], n, c, HI)
            m.box('ornamen', F, x - .025, x + .025, t + .10, t + .15, .14, .27, AB); m.box('ornamen', F, x - .02, x + .02, t + .02, t + .10, .23, .27, AB)
            m.lathe('ornamen', [(.05, t), (.055, t + .42), (0, t + .43)], 8 if lod == 0 else 5, V(x + .48, 0, .12), PTH)
        if lod == 0: m.box('ornamen', F, x - .2, x + .2, t, t + .025, .18, .42, AB)
    if lod < 2: m.lathe('ornamen', [(.26, 0), (.28, .74), (.22, .78), (.20, .70), (0, .68)], n, V(w / 2 + .42, 0, 0), AB)
    for s in (1, -1): m.box('ornamen', F, s * 1.2 - .05, s * 1.2 + .05, t, 3.12, -d / 2 + .02, -d / 2 + .10, EMAS, back=True)
    m.box('ornamen', F, -1.3, 1.3, 2.03, 3.18, -d / 2 + .01, -d / 2 + .10, HI, back=True)
    return m


MOD = {'bukit_safa': lambda l: bukit('masaa_safa', 'batu', l), 'bukit_marwah': lambda l: bukit('masaa_marwah', 'batu_basah', l), 'tiang_masaa': lambda l: dari('masaa_tiang', l), 'plafon': lambda l: dari('masaa_plafon', l), 'dinding': lambda l: dari('masaa_dinding', l, False),
       'ambang': lambda l: dari('masaa_ambang', l, False), 'dinding_marwah': lambda l: dari('masaa_pintu', l, False), 'cincin_safa': lambda l: dari('masaa_cincin', l, False), 'lampu_masaa': lambda l: dari('masaa_lampu', l),
       'pembatas': pembatas, 'lampu_hijau': lambda l: dari('masaa_hijau', l), 'tanda_hijau': tanda, 'zamzam': zamzam}
by = {f'{n}_lod{i}': to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)}; objs = list(by.values()) + [to_object('lantai_masaa', lantai_masaa(), M)]

# ---------------------------------------------------------------- cahaya statis di-bake ke warna titik: susunan lima petak dekat ujung Safa dan ujung Marwah
BAKE = ('tiang_masaa', 'plafon', 'dinding', 'ambang', 'dinding_marwah', 'cincin_safa', 'bukit_safa', 'bukit_marwah')
for n in BAKE:
    for i in range(3):
        a = by[f'{n}_lod{i}'].data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); by[f'{n}_lod{i}'].data.color_attributes.active_color = a
        for d in a.data: d.color = (1, 1, 1, 1)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16 if '--cepat' in sys.argv else 96; sc.cycles.use_denoising = False
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.95, .97, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .22
temp = []
def taruh(n, x, z, ry=0.0): o = bpy.data.objects.new('t', by[n + '_lod0'].data); sc.collection.objects.link(o); o.location = (x, -z, 0); o.rotation_euler = (0, 0, ry); temp.append(o); return o
def titik_cahaya(x, y, z, watt, r=.3): L = bpy.data.lights.new('l', 'POINT'); L.energy = watt; L.shadow_soft_size = r; L.color = (1, .95, .86); o = bpy.data.objects.new('l', L); sc.collection.objects.link(o); o.location = (x, -z, y); temp.append(o)
def bidang(x0, x1, z0, z1, y, naik): m = Mesh(); p = [V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0)]; m.quad('marmer', p if naik else p[::-1]); o = to_object('t', m, M); temp.append(o)
w2 = W / 2; wakil = {}
for k in range(-2, 3):                                          # ruang sepanjang z = -20 sampai 20; barat (x negatif) berambang, timur berjendela
    z = k * BAY; taruh('plafon', 0, z); taruh('dinding', w2, z, -math.pi / 2); taruh('ambang', -w2 + .5, z, math.pi / 2)
    for x in (-w2 + .9, w2 - .9): taruh('tiang_masaa', x, z + BAY / 2)
    for x in (-8, 0, 8): titik_cahaya(x, H - 1.9, z, 700)
    titik_cahaya(w2 - 1.2, 5, z, 380, 1.4)
bidang(-w2 - 8, w2, -30, 30, 0, True); bidang(-w2 - 8, w2, -30, 30, H + .5, False)
for n, k in (('tiang_masaa', 4), ('plafon', 2), ('dinding', 2), ('ambang', 2)): wakil[n] = [o for o in temp if o.data == by[n + '_lod0'].data][k]      # petak tengah
# ujung Safa dan ujung Marwah, jauh dari susunan di atas supaya tidak saling membayangi
for z0, hill, ex in ((200, 'bukit_safa', 'cincin_safa'), (-200, 'bukit_marwah', 'dinding_marwah')):
    s = 1 if z0 > 0 else -1; wakil[hill] = taruh(hill, 0, z0, math.pi if s > 0 else 0); wakil[ex] = taruh(ex, 0, z0 if s > 0 else z0 - 4.5, math.pi if s > 0 else 0)
    bidang(-w2, w2, z0 - 22, z0 + 22, 0, True); bidang(-w2, w2, z0 - 22, z0 + 22, H + .5, False)
    for k in (-1, 0, 1, 2): taruh('plafon', 0, z0 - s * k * BAY)
    for x in (-12, -4, 4, 12):
        for k in (0, 1): titik_cahaya(x, H - 1.9, z0 - s * (1 + k * 7), 700)
for o in objs: o.hide_render = True
bpy.context.view_layer.update(); terang = {}
for n in BAKE:
    c = wakil[n]; me = by[n + '_lod0'].data.copy(); c.data = me
    for q in bpy.context.view_layer.objects: q.select_set(False)
    c.select_set(True); bpy.context.view_layer.objects.active = c; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    lum = np.array([d.color[:3] for d in me.color_attributes['Col'].data]) @ np.array([.3, .59, .11]); kd = kdtree.KDTree(len(me.vertices))
    for k, v in enumerate(me.vertices): kd.insert(v.co, k)
    kd.balance(); cm = [(1, 1), (-1, 1), (1, -1), (-1, -1)] if n in ('tiang_masaa', 'plafon') else [(1, 1), (-1, 1)] if not n.startswith('bukit') else [(1, 1)]
    lum = np.array([np.mean([lum[kd.find((v.co.x * a, v.co.y * b, v.co.z))[1]] for a, b in cm]) for v in me.vertices]); g0, lo = (.62, .40) if n.startswith('bukit') else (.55, .55)
    f = np.clip(lum / (np.percentile(lum, 85) or 1), lo, 1) ** g0; terang[n] = (round(float(f.min()), 2), round(float(f.mean()), 2))
    for i in range(3):
        t = by[f'{n}_lod{i}'].data
        for v, d in zip(t.vertices, t.color_attributes['Col'].data): g = float(f[kd.find(v.co)[1]]); d.color = (g, g * .99, g * .965, 1)
print('TERANG', terang)
for o in temp: bpy.data.objects.remove(o)
for o in objs: o.hide_render = False
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'masaa.glb'), objs, export_image_quality=84, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'masaa.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'masaa.glb')))

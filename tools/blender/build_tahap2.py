# Tahap 2: Mataf dan bangunan Masjidil Haram sebagai modul berulang (tiang, lengkungan, pagar, fasad, lentera, menara, kubah) dan lantai Mataf.
#
#   python tools/blender/build_tahap2.py <folder keluaran>          (modul bpy, Pillow, numpy)
#   blender --background --factory-startup --python tools/blender/build_tahap2.py -- <folder keluaran>
# lalu salin masjid.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/masjid.glb
#
# Tiap modul punya simpul <nama>_lod0..2. Permainan menata modulnya (src/game/render/haram/modules.ts) di sepanjang poligon
# OpenStreetMap di src/game/config/haram.ts; lantai Mataf langsung dipotong dari poligon yang sama, dibaca dari berkas itu.
# Sumbu modul: x sepanjang dinding (tengah modul di 0), y ke atas, +z ke luar. Ukuran: docs/UKURAN.md.
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import Atlas, Mesh, V, export, pbr, save_set, side_frame, to_object, tris, world_frame

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
CFG = open(os.path.join(HERE, '../../src/game/config/haram.ts'), encoding='utf8').read()
MATAF = [tuple(map(float, p)) for p in re.findall(r'\[(-?[\d.]+), (-?[\d.]+)\]', re.search(r'MATAF_POLY: Pt\[\] = \[(.*)\]\n', CFG).group(1))]
assert len(MATAF) >= 8

# kurva ornamen dari Rhino (tools/rhino/ornamen.py)
ORN = json.load(open(os.path.join(HERE, '../rhino/ornamen.json'), encoding='utf8'))
BAY, H1 = 5.6, 9.8                # serambi Mataf (HH.ring)
BAY2, H2 = 15.1, 11.2             # deret lengkung besar lantai 2: satu modul fasad (RING.module, HH.main - HH.ring)
FASAD = (4.5, 10.5)               # satu petak dinding luar, satu lantai

# ---------------------------------------------------------------- atlas
GD, GM, GL = (142, 102, 34), (222, 174, 74), (250, 222, 140); LG = 150
PUTIH, KREM, ABU = (240, 237, 229), (232, 221, 190), (176, 178, 182)
A = Atlas(1024)
A.region('muka', 0, 0, 512, 340); A.region('fasad', 520, 0, 180, 420); A.region('kisi', 710, 0, 150, 300)
A.region('pita', 0, 350, 512, 64); A.region('batu_lengkung', 0, 424, 512, 48); A.region('kubah', 0, 480, 512, 160)
A.region('kubah_putih', 0, 650, 512, 120); A.region('krem', 520, 430, 180, 300); A.region('balkon', 710, 310, 300, 110)
A.region('marmer_abu', 0, 780, 512, 240); A.region('girih', 520, 740, 180, 180); A.region('terakota', 520, 926, 256, 40); A.region('tambur', 520, 970, 500, 50)
A.region('jendela_hijau', 710, 430, 145, 300); A.region('kaca_biru', 710, 740, 150, 180); A.region('gerigi', 870, 740, 150, 60); A.region('roset', 870, 810, 110, 110); A.region('genteng', 865, 430, 80, 300)
for i, n in enumerate(('emas', 'putih', 'hijau', 'abu', 'gelap')): A.region(n, 950, i * 60, 52, 52)


def fill(n, col, h, r, m): A.poly(A.pen(n)([(-.004, -.004), (1.004, -.004), (1.004, 1.004), (-.004, 1.004)]), col, h, r, m)


def px(n, pts):
    _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])


def star(n, x, y, r, w, col=GM, h=215, m=LG, k=.54, pts=8, solid=False):
    p = px(n, [(x + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k), y + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k)) for i in range(pts * 2 + 1)])
    if solid: A.poly(p, col, h, 90, m)
    else: A.line(p + [p[1]], w, col, h, 90, m)


def lancip(r, y0, y1, n):
    """titik lengkung lancip dari kiri ke kanan (sama dengan archPoints di render/haram/gateGeo.ts)"""
    left = [(-r * math.cos(i / n * math.pi / 2) ** .92, y0 + (y1 - y0) * (.86 * math.sin(i / n * math.pi / 2) + .14 * (i / n) ** 3)) for i in range(n + 1)]
    return left + [(-x, y) for x, y in reversed(left[:-1])]


for n, c, h, r, m in (('emas', GM, 128, 75, LG), ('putih', PUTIH, 128, 80, 0), ('hijau', (66, 150, 118), 128, 110, 0), ('abu', ABU, 128, 100, 0), ('gelap', (70, 74, 84), 128, 100, 0)): fill(n, c, h, r, m)

# muka di atas lengkung: ukiran dangkal bersulur bintang, dengan medali di kedua bahu lengkung
fill('muka', PUTIH, 150, 105, 0)
for j in range(6):
    for i in range(9):
        x, y = 32 + i * 56, 28 + j * 57
        star('muka', x, y, 22, 2.6, (206, 201, 190), 95, 0); star('muka', x + 28, y + 28, 12, 2.2, (212, 207, 196), 105, 0, .5, 4)
for x in (70, 442):
    p = px('muka', [(x + math.cos(t) * 46, 92 + math.sin(t) * 46) for t in np.linspace(0, 2 * math.pi, 41)])
    A.poly(p, (228, 218, 194), 190, 100, 0); A.line(p, 7, GD, 170, 100, LG); A.line(p, 4, GL, 225, 75, LG)
    star('muka', x, 92, 34, 4); star('muka', x, 92, 14, 1, GM, 220, LG, solid=True)

fill('pita', GM, 120, 95, LG)
for y in (3, 61): A.line(px('pita', [(-2, y), (514, y)]), 5, GL, 215, 70, LG)
for i in range(17):
    x = i * 32
    A.line(px('pita', [(x + t, 32 + math.sin(t / 32 * math.pi) * (15 if i % 2 else -15)) for t in range(0, 33, 2)]), 4, GL, 210, 75, LG)
    A.line(px('pita', [(x + t, 32 - math.sin(t / 32 * math.pi) * (15 if i % 2 else -15)) for t in range(0, 33, 2)]), 4, GD, 60, 110, LG)
    star('pita', x + 16, 32, 7, 1, GL, 220, LG, solid=True)

fill('batu_lengkung', PUTIH, 150, 100, 0)
for i in range(16):
    x = i * 32; A.poly(px('batu_lengkung', [(x, 0), (x + 32, 0), (x + 32, 48), (x, 48)]), (150, 146, 140) if i % 2 else (243, 239, 230), 150, 100, 0)
    A.line(px('batu_lengkung', [(x, 0), (x, 48)]), 2, (120, 114, 104), 40, 160, 0)
A.line(px('batu_lengkung', [(0, 3), (512, 3)]), 6, GM, 215, 80, LG)

fill('kisi', (52, 42, 32), 40, 170, 0)                     # kisi kayu berpola segi delapan
for j in range(13):
    for i in range(7): star('kisi', i * 25, j * 25, 14, 3.2, (138, 104, 62), 190, 0, .72); A.line(px('kisi', [(i * 25, j * 25), (i * 25 + 25, j * 25 + 25)]), 2, (118, 88, 52), 160, 150, 0)

fill('krem', KREM, 140, 130, 0); rng = np.random.default_rng(5)
for j in range(12):
    y = j * 25
    for i in range(4):
        x0 = i * 60 + (j % 2) * -30; g = int(rng.integers(-7, 8))
        A.poly(px('krem', [(max(0, x0), y), (min(180, x0 + 60), y), (min(180, x0 + 60), y + 25), (max(0, x0), y + 25)]), tuple(c + g for c in KREM), 140, 130, 0)
        if 0 < x0 < 180: A.line(px('krem', [(x0, y), (x0, y + 25)]), 1.6, (196, 184, 152), 70, 160, 0)
    A.line(px('krem', [(0, y), (180, y)]), 1.6, (196, 184, 152), 70, 160, 0)

for n, a, b in (('kubah', (181, 83, 60), (150, 64, 45)), ('kubah_putih', (232, 228, 216), (206, 200, 186))):
    w, h = A.at[n][2:]; fill(n, a, 120, 140, 0)
    for i in range(17):
        A.line(px(n, [(i * 32, 0), (i * 32, h)]), 7, b, 200, 130, 0)
    for j in range(1, 6): A.line(px(n, [(0, h * j / 6), (w, h * j / 6)]), 1.6, b, 90, 150, 0)

fill('balkon', PUTIH, 150, 110, 0)                          # pagar balkon menara: relung lancip berderet
for i in range(10):
    x = 15 + i * 30; q = [(x + a, 96 - b) for a, b in [(-10, 0)] + lancip(10, 44, 74, 6) + [(10, 0)]]
    A.poly(px('balkon', q), (92, 82, 66), 40, 170, 0); A.line(px('balkon', q), 2.4, GM, 205, 90, LG)

fill('fasad', (156, 163, 175), 120, 105, 0)                           # satu petak dinding luar untuk jarak jauh
for x in (0, 164): A.poly(px('fasad', [(x, 0), (x + 16, 0), (x + 16, 420), (x, 420)]), (236, 231, 218), 180, 110, 0)
A.poly(px('fasad', [(0, 0), (180, 0), (180, 22), (0, 22)]), GM, 190, 90, LG); A.poly(px('fasad', [(0, 400), (180, 400), (180, 420), (0, 420)]), ABU, 180, 110, 0)
for y0, y1, y2 in ((385, 170, 78),):
    q = [(90 + a, y0 - b) for a, b in [(-45, 0)] + lancip(45, y0 - y1, y0 - y2, 10) + [(45, 0)]]
    A.line(px('fasad', q), 22, (150, 146, 140), 170, 110, 0); A.poly(px('fasad', q), (60, 48, 36), 40, 160, 0); A.line(px('fasad', q), 5, GM, 205, 85, LG)
    for i in range(5): A.line(px('fasad', [(58 + i * 16, 130 + abs(i - 2) * 16), (58 + i * 16, y0)]), 2.4, (138, 104, 62), 150, 150, 0)
    for j in range(15): A.line(px('fasad', [(47, y0 - j * 15), (133, y0 - j * 15)]), 2.4, (138, 104, 62), 150, 150, 0)

# ---- tambahan: marmer abu-abu kebiruan, girih, terakota, tambur, jendela hijau, kaca atap, genteng hijau
fill('marmer_abu', (156, 162, 173), 128, 80, 0); rng = np.random.default_rng(21)   # sumbu panjang = tinggi dinding (10,5 m), pendek = 4,5 m
for i in range(20):
    for j in range(5):
        x0, y0 = i * 25.6, (j - .5 * (i % 2)) * 60; g = int(rng.integers(-20, 21)); q = [(x0, max(0, y0)), (x0 + 25.6, max(0, y0)), (x0 + 25.6, min(240, y0 + 60)), (x0, min(240, y0 + 60))]
        if y0 + 60 > 0 and y0 < 240: A.poly(px('marmer_abu', q), (156 + g, 163 + g, 175 + g), 128, 80, 0)
        if 0 < y0 < 240: A.line(px('marmer_abu', [(x0, y0), (x0 + 25.6, y0)]), 1.2, (118, 124, 136), 70, 130, 0)
    A.line(px('marmer_abu', [(x0, 0), (x0, 240)]), 1.2, (118, 124, 136), 70, 130, 0)
for _ in range(90):                                         # urat marmer
    x, y, a = rng.uniform(0, 500), rng.uniform(4, 236), rng.uniform(0, 6.28); L = [(x, y)]
    for _ in range(6): a += rng.uniform(-.7, .7); x, y = min(511, max(0, x + math.cos(a) * 9)), min(239, max(0, y + math.sin(a) * 9)); L.append((x, y))
    A.line(px('marmer_abu', L), .9, (112, 122, 142) if rng.random() < .6 else (194, 200, 210), 128, 75, 0)


def girih(n, x, y, u, nx, ny, w, col, hgt, metal):
    for i in range(nx):
        for j in range(ny):
            for g in ORN['girih']: A.line(px(n, [(x + (i + a) * u, y + (j + b) * u) for a, b in g]), w, col, hgt, 90, metal)


fill('girih', (238, 231, 214), 120, 110, 0); girih('girih', 0, 0, 60, 3, 3, 5, GD, 175, LG); girih('girih', 0, 0, 60, 3, 3, 2.6, GL, 225, LG)
fill('roset', (238, 231, 214), 120, 110, 0)
A.line(px('roset', [(55 + math.cos(t) * 52, 55 + math.sin(t) * 52) for t in np.linspace(0, 2 * math.pi, 49)]), 3, GM, 210, 80, LG)
for g in ORN['roset']: A.line(px('roset', [(55 + a * 49, 55 + b * 49) for a, b in g]), 1.8, GM, 215, 85, LG)
star('roset', 55, 55, 13, 1, GL, 225, LG, solid=True)
fill('terakota', (190, 106, 72), 150, 120, 0)
for i in range(16): A.poly(px('terakota', [(i * 16, 0), (i * 16 + 16, 0), (i * 16 + 16, 40), (i * 16, 40)]), (240, 230, 208) if i % 2 else (184, 98, 66), 150, 120, 0); A.line(px('terakota', [(i * 16, 0), (i * 16, 40)]), 1.4, (128, 74, 54), 60, 160, 0)
fill('tambur', (240, 234, 220), 150, 110, 0)                # 16 jendela lengkung di sekeliling tambur kubah
for i in range(16):
    x = 15.6 + i * 31.25; q = [(x + a, 44 - b) for a, b in [(-9, 0)] + lancip(9, 18, 34, 6) + [(9, 0)]]
    A.line(px('tambur', q), 5, (212, 200, 170), 190, 110, 0); A.poly(px('tambur', q), (58, 62, 66), 40, 90, 0); A.line(px('tambur', [(x, 12), (x, 44)]), 1.4, GM, 150, 90, LG)
fill('jendela_hijau', KREM, 140, 125, 0)                    # satu petak dinding perluasan utara: relung krem dengan jendela berkisi hijau
for y in (0, 288): A.poly(px('jendela_hijau', [(0, y), (145, y), (145, y + 12), (0, y + 12)]), (214, 200, 164), 200, 110, 0)
for y0, h in ((276, 150), (112, 86)):
    q = [(72 + a, y0 - b) for a, b in [(-40, 0)] + lancip(40, h * .62, h, 10) + [(40, 0)]]
    A.line(px('jendela_hijau', q), 13, (246, 240, 222), 185, 110, 0); A.poly(px('jendela_hijau', q), (26, 108, 78), 50, 80, 0); A.line(px('jendela_hijau', q), 3.5, GM, 205, 85, LG)
    for g in range(5): A.line(px('jendela_hijau', [(40 + g * 16, y0 - h * (.72 + .2 * (1 - abs(g - 2) / 2))), (40 + g * 16, y0)]), 1.8, (176, 158, 92), 140, 100, 0)
    for g in range(int(h * .62 / 14)): A.line(px('jendela_hijau', [(33, y0 - g * 14), (111, y0 - g * 14)]), 1.8, (176, 158, 92), 140, 100, 0)
fill('kaca_biru', (86, 128, 160), 120, 45, 0)
for i in range(6): A.line(px('kaca_biru', [(i * 30, 0), (i * 30, 180)]), 3.4, (226, 230, 232), 200, 90, 0)
for i in range(7): A.line(px('kaca_biru', [(0, i * 30), (150, i * 30)]), 2.2, (206, 214, 220), 190, 90, 0)
fill('gerigi', (240, 235, 222), 150, 110, 0)
for i in range(3): star('gerigi', 25 + i * 50, 32, 16, 2.4)
fill('genteng', (72, 158, 124), 128, 100, 0)
for i in range(9): A.line(px('genteng', [(i * 10, 0), (i * 10, 300)]), 2.2, (48, 122, 94), 60, 130, 0)
for i in range(1, 20): A.line(px('genteng', [(0, i * 15), (80, i * 15)]), 1.2, (54, 132, 102), 80, 130, 0)
atlas = A.bake(OUT, 'atlas_masjid', 2.0)

# lantai Mataf: petak marmer putih, 4 × 4 lembar selang-seling per pengulangan
n = 1024; yy, xx = np.mgrid[0:n, 0:n] / n; rng = np.random.default_rng(11)
row = np.floor(yy * 4).astype(int); u = xx * 4 + .5 * (row % 2); col = np.floor(u).astype(int) % 4
tone = rng.uniform(-7, 7, (4, 4))[row, col]
def noise(f, s):
    """derau halus yang menyambung di tepi"""
    g = np.random.default_rng(s).uniform(0, 1, (f, f)); a, b = xx * f, yy * f; i, j = np.floor(a).astype(int), np.floor(b).astype(int); p, q = a - i, b - j
    p, q = p * p * (3 - 2 * p), q * q * (3 - 2 * q); G = lambda y, x: g[y % f, x % f]
    return (G(j, i) * (1 - p) + G(j, i + 1) * p) * (1 - q) + (G(j + 1, i) * (1 - p) + G(j + 1, i + 1) * p) * q
cl = noise(6, 1) * .5 + noise(13, 2) * .3 + noise(29, 3) * .2
vein = np.exp(-(np.abs(noise(5, 4) + .35 * noise(17, 5) - .68) / .012) ** 2) * noise(4, 6)
du, dv = np.minimum(u % 1, 1 - u % 1) / 4 * n, np.minimum((yy * 4) % 1, 1 - (yy * 4) % 1) / 4 * n
seam = np.clip(1 - np.minimum(du, dv) / 1.8, 0, 1)
b = 238 + tone + (cl - .5) * 14 - vein * 26 - seam * 74
lantai = save_set(OUT, 'lantai', np.dstack([b, b * .992, b * .965]), -seam * .5, 58 + cl * 24 + seam * 90, np.zeros_like(xx), 1.2, wrap=True)

M = {'marmer': pbr('marmer', color=(.86, .84, .79), rough=.3), 'ornamen': pbr('ornamen', atlas), 'lantai': pbr('lantai', lantai),
     'cahaya': pbr('cahaya', color=(1, .90, .62), rough=.5, emit=(1, .57, .12))}
uv = A.uv; EMAS, PTH, HJ, AB = uv('emas'), uv('putih'), uv('hijau'), uv('abu')
_g = uv('marmer_abu')
ABUM = lambda x, y: (_g[0] + (y % 1.0 if y != 1 else 1) * (_g[2] - _g[0]), _g[1] + x * (_g[3] - _g[1]))   # marmer abu-abu: x = lebar 0..1 (4,5 m), y = tinggi 0..1 (10,5 m)
TK, GR = uv('terakota'), uv('girih')


O = V(0, 0, 0); NZ = V(0, 0, 1); ONE = (0, 0, 1, 1)


def mid(r): return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


def tiang(h, r, lod, leher=None):
    """tiang marmer bundar: alas segi delapan berpanel, gelang, badan. Kaki di y = 0, puncak di y = h.
    leher = tinggi awal lengkung: kepala tiang (ih_kapital, interior_haram.glb) dipasang permainan di bawahnya, dan di atasnya badan tiang mengecil
    supaya tersembunyi di dalam pertemuan dinding lengkungan. Tanpa leher, tiang berdiri sendiri dan berkepala persegi di bawah plafon."""
    m = Mesh(); q = math.pi / 8; f = r / .5; a = .80 * f; n = (16, 8, 4)[lod]; p4 = math.pi / 4; R2 = math.sqrt(2)
    y1 = leher if leher else h                                                                     # puncak badan tiang yang terlihat
    if lod == 2:
        m.lathe('marmer', [(.80 * f, 0), (.54 * f, .9), (.52 * f, y1 - .9)] + ([(.56 * f, leher), (.36 * f, leher + .3), (.36 * f, h)] if leher else []), 4, O, ONE, turn=p4)
        if leher: return m
    elif lod == 1: m.lathe('marmer', [(.90 * f, 0), (.82 * f, .80), (.60 * f, .90), (.54 * f, y1 - .85)], n, O, ONE, turn=q)
    else:
        m.lathe('marmer', [(.92 * f, 0), (.92 * f, .30), (.86 * f, .36), (.80 * f, .74), (.84 * f, .80), (.84 * f, .88), (.66 * f, .90)], 8, O, ONE, turn=q)
        m.lathe('marmer', [(.60 * f, .88), (.67 * f, .93), (.68 * f, .98), (.66 * f, 1.03), (.60 * f, 1.06), (.58 * f, 1.12), (.56 * f, 2.4), (.54 * f, y1 - .85)], n, O, ONE)
        for i in range(8):                                                                         # lubang hawa segitiga di alas (foto haram-05)
            t = q + p4 * (i + .5); nn = V(math.cos(t), 0, math.sin(t)); F = side_frame(nn, .855 * f * math.cos(q)); g = mid(uv('gelap')); w = .26 * f
            for k in range(3):
                x = (k - 1) * w * .72; s_ = 1 if k % 2 == 0 else -1; y0, y9 = (.42, .68) if s_ > 0 else (.68, .42); T_ = [F(x - w * .32, y0, .012 - (y0 - .36) * .15 * f), F(x + w * .32, y0, .012 - (y0 - .36) * .15 * f), F(x, y9, .012 - (y9 - .36) * .15 * f)]
                m.quad('ornamen', T_ if s_ > 0 else T_[::-1], [g] * 3)
    e = .60 * f; o = .54 * f
    if leher:                                                                                      # badan tiang menerus di dalam kepala tiang NURBS (yang diputar mengikuti kisinya), lalu mengecil sampai plafon
        m.lathe('marmer', [(o, leher - .85), (.56 * f, leher - .55), (.56 * f, leher + .1), (.36 * f, leher + .4), (.36 * f, h)], 8, O, ONE, turn=q)
    else:
        prof = [(o, h - .95), (e * R2, h - .72), (.63 * f * R2, h - .63), (.73 * f * R2, h - .43), (.735 * f * R2, h - .10), (a * R2, h - .07), (a * R2, h)]
        m.lathe('marmer', prof if lod == 0 else [prof[0], prof[1], prof[3], prof[-1]] if lod == 1 else [prof[0], prof[3], prof[-1]], 4, O, ONE, turn=p4)
        if lod < 2: m.lathe('ornamen', [(.80 * f * R2 + .004, h - .065), (.80 * f * R2 + .012, h - .035)], 4, O, EMAS, turn=p4)
    return m


def lengkung(w, h, pier, depth, y0, y1, lod):
    """satu petak lengkung tembus: dinding dua muka, batu lengkung berselang warna, pita emas; muka atas berukir"""
    m = Mesh(); n = (10, 5, 3)[lod]; r = w / 2 - pier; arc = lancip(r, y0, y1, n); d = depth / 2
    X0, Y0, X1, Y1 = uv('muka'); S = lambda x, y: (X0 + (x / w + .5) * (X1 - X0), Y0 + (y - y0) / (h - y0) * (Y1 - Y0))
    for s in (1, -1):
        F = side_frame(NZ * s, d)
        for (ax, ay), (bx, by) in zip(arc, arc[1:]): m.quad('ornamen', [F(ax, ay, 0), F(bx, by, 0), F(bx, h, 0), F(ax, h, 0)], [S(ax, ay), S(bx, by), S(bx, h), S(ax, h)])
        for a, b in ((-w / 2, -r), (r, w / 2)):
            m.quad('ornamen', [F(a, y0, 0), F(b, y0, 0), F(b, h, 0), F(a, h, 0)], [S(a, y0), S(b, y0), S(b, h), S(a, h)])
            m.quad('marmer', [F(a, 0, 0), F(b, 0, 0), F(b, y0, 0), F(a, y0, 0)])
        if lod < 2:                                         # batu lengkung menonjol dan pita di atasnya
            bx0, by0, bx1, by1 = uv('batu_lengkung'); t = .42 if w < 7 else .6; out = lancip(r + t, y0, y1 + t * 1.25, n); L = len(arc) - 1; e = .07
            for i in range(L):
                a0, a1, b0, b1 = arc[i], arc[i + 1], out[i], out[i + 1]; u0, u1 = bx0 + (bx1 - bx0) * i / L, bx0 + (bx1 - bx0) * (i + 1) / L
                m.quad('ornamen', [F(*a0, e), F(*a1, e), F(*b1, e), F(*b0, e)], [(u0, by0), (u1, by0), (u1, by1), (u0, by1)])
                if lod == 0: m.quad('ornamen', [F(*b0, e), F(*b1, e), F(*b1, 0), F(*b0, 0)], [mid(EMAS)] * 4)
        m.box('ornamen', F, -w / 2, w / 2, h - .72, h - .14, 0, .20 if lod < 2 else .1, uv('pita'), EMAS)
        if lod == 0:                                        # kapital semu di awal lengkung
            for x in (-1, 1): m.box('ornamen', F, *sorted((x * (r - .06), x * w / 2)), y0 - .30, y0, 0, .12, EMAS)
    for (ax, ay), (bx, by) in zip(arc, arc[1:]): m.quad('marmer', [V(ax, ay, -d), V(bx, by, -d), V(bx, by, d), V(ax, ay, d)])
    for s in (-1, 1): m.quad('marmer', [V(s * r, 0, s * d), V(s * r, 0, -s * d), V(s * r, y0, -s * d), V(s * r, y0, s * d)][::-1])
    return m


def dari_rhino(modul, lod):
    """petak lengkungan dan pilar dari tools/rhino/out/<modul>.json: seperempat petak berupa kisi titik permukaan NURBS, dicerminkan ke empat arah"""
    J = json.load(open(os.path.join(HERE, f'../rhino/out/{modul}.json'), encoding='utf8')); p = J['param']; m = Mesh(); w, y0, top = p['bentang'], p['awal'], p['tinggi'] - .8
    for q in J['lod'][lod]:
        nu, nv = len(q['us']), len(q['vs']); P = [V(*(c / 1e4 for c in q['p'][i:i + 3])) for i in range(0, len(q['p']), 3)]; arah = V(*q['a'])
        for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            T = [V(c.x * sx, c.y, c.z * sz) for c in P]; A2 = V(arah.x * sx, arah.y, arah.z * sz); R = uv(q['uv']) if q['uv'] else ONE
            def st(i, j):
                c = T[j * nu + i]
                if q['uv'] == 'muka': return R[0] + (c.x * sz / w + .5) * (R[2] - R[0]), R[1] + (c.y - y0) / (top - y0) * (R[3] - R[1])
                if q['uv'] == 'pita': return R[0] + (c.x * sz / w + .5) * (R[2] - R[0]), R[1] + q['vs'][j] * (R[3] - R[1])
                if q['uv'] == 'batu_lengkung': return R[0] + (.5 + sx * sz * (1 - q['us'][i]) / 2) * (R[2] - R[0]), R[1] + q['vs'][j] * (R[3] - R[1])
                return mid(R)
            F = [[(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)] for j in range(nv - 1) for i in range(nu - 1)]; N = V(0, 0, 0)
            for f in F: a, b, c, d = (T[j * nu + i] for i, j in f); N += (c - a).cross(d - b)
            for f in F: g = f if N.dot(A2) > 0 else f[::-1]; m.quad(q['b'], [T[j * nu + i].copy() for i, j in g], [st(i, j) for i, j in g])
    return m


def pagar(lod):
    """pagar atap satu petak: balustrade berlubang, tiang, dan mercon berundak"""
    m = Mesh(); F = world_frame(); w = BAY
    if lod == 2: m.box('marmer', F, -w / 2, w / 2, -.2, .2, 0, 1.0, ONE); return m
    m.box('marmer', F, -w / 2, w / 2, -.22, .22, 0, .22, ONE); m.box('marmer', F, -w / 2, w / 2, -.24, .24, .82, 1.0, ONE, back=True)
    k = 9 if lod == 0 else 5
    for i in range(k):
        x = (i + .5 - k / 2) * (w - .8) / k
        if lod == 0: m.lathe('marmer', [(.07, .22), (.12, .42), (.06, .62), (.09, .82)], 6, V(x, 0, 0), ONE)
        else: m.box('marmer', F, x - .09, x + .09, -.08, .08, .22, .82, ONE)
    m.box('marmer', F, -w / 2 - .3, -w / 2 + .3, -.32, .32, 0, 1.35, ONE)
    if lod == 0: m.lathe('ornamen', [(.44, 1.35), (.44, 1.42), (.10, 1.62)], 4, V(-w / 2, 0, 0), EMAS, turn=math.pi / 4)
    return m


def bola(lod):
    """lampu bola di tiang pagar"""
    m = Mesh(); n = (12, 8, 5)[lod]; k = (6, 4, 2)[lod]; r = .42
    m.lathe('cahaya', [(max(1e-4, math.sin(math.pi * i / k)) * r, .5 - math.cos(math.pi * i / k) * r) for i in range(k + 1)], n, O, ONE)
    if lod == 0: m.lathe('ornamen', [(.12, 0), (.20, .04), (.20, .12), (.10, .16)], 8, O, EMAS)
    return m


def lentera(lod):
    """lentera gantung segi delapan; titik 0 di tengah badan, rantai ke atas 1,85 m"""
    m = Mesh(); n = (8, 6, 4)[lod]
    m.lathe('cahaya', [(.26, -.45), (.40, -.30), (.42, .28)], n, O, ONE)
    if lod == 2: m.lathe('ornamen', [(.44, .28), (.03, .60), (.03, 1.85)], 4, O, EMAS); return m
    m.lathe('ornamen', [(0, -.74), (.05, -.62), (.12, -.54), (.28, -.45), (.27, -.42)] if lod == 0 else [(0, -.70), (.28, -.44)], n, O, EMAS)
    m.lathe('ornamen', [(.46, .26), (.48, .33), (.40, .40), (.22, .52), (.12, .66), (.05, .72), (.02, .74), (.02, 1.85)] if lod == 0 else [(.46, .27), (.14, .62), (.03, .74), (.03, 1.85)], n, O, EMAS)
    if lod == 0:
        for i in range(8):
            a = i * math.pi / 4; p, q = V(math.cos(a) * .415, -.30, -math.sin(a) * .415), V(math.cos(a) * .435, .28, -math.sin(a) * .435); t = V(math.sin(a), 0, math.cos(a)) * .022
            m.quad('ornamen', [p - t, p + t, q + t, q - t], [mid(EMAS)] * 4)
    return m


def fasad(lod):
    """satu petak dinding luar satu lantai: marmer abu-abu, pilaster krem, lengkung buta berkisi girih, batu lengkung, pelipit. Menempel pada dinding di z = 0"""
    m = Mesh(); w, h = FASAD; F = side_frame(NZ, 0); G = lambda x, y: ABUM(min(1, max(0, x / w + .5)), min(1, y / h))
    if lod == 2: m.quad('ornamen', [F(-w / 2, 0, .05), F(w / 2, 0, .05), F(w / 2, h, .05), F(-w / 2, h, .05)], [(uv('fasad')[a], uv('fasad')[b]) for a, b in ((0, 1), (2, 1), (2, 3), (0, 3))]); return m
    n = 8 if lod == 0 else 4; r, y0, y1 = 1.12, 6.2, 8.2; arc = lancip(r, y0, y1, n); kx0, ky0, kx1, ky1 = uv('kisi'); yb = .9
    K = lambda x, y: (kx0 + (x / r + 1) / 2 * (kx1 - kx0), ky0 + (y - yb) / (y1 - yb) * (ky1 - ky0)); D = .32
    def muka(p): m.quad('ornamen', [F(x, y, D) for x, y in p], [G(x, y) for x, y in p])
    pts = [(-r, yb)] + arc + [(r, yb)]
    m.quad('ornamen', [F(x, y, .04) for x, y in reversed(pts)], [K(x, y) for x, y in reversed(pts)])
    for (ax, ay), (bx, by) in zip(arc, arc[1:]): muka([(ax, ay), (bx, by), (bx, h), (ax, h)])
    for a, b in ((-w / 2, -r), (r, w / 2)): muka([(a, 0), (b, 0), (b, h), (a, h)])
    muka([(-r, 0), (r, 0), (r, yb), (-r, yb)])
    ed = pts + [pts[0]]
    for (ax, ay), (bx, by) in zip(ed, ed[1:]): m.quad('marmer', [F(ax, ay, .04), F(bx, by, .04), F(bx, by, D), F(ax, ay, D)])
    bx0, by0, bx1, by1 = uv('batu_lengkung'); out = lancip(r + .34, y0, y1 + .42, n); L = len(arc) - 1
    for i in range(L):
        u0, u1 = bx0 + (bx1 - bx0) * i / L, bx0 + (bx1 - bx0) * (i + 1) / L
        m.quad('ornamen', [F(*arc[i], D + .05), F(*arc[i + 1], D + .05), F(*out[i + 1], D + .05), F(*out[i], D + .05)], [(u0, by0), (u1, by0), (u1, by1), (u0, by1)])
    for x0, x1 in ((-w / 2, -w / 2 + .38), (w / 2 - .38, w / 2)):
        m.box('marmer', F, x0, x1, 0, h - .55, D, D + .2, ONE)
        if lod == 0: m.box('ornamen', F, x0 - .0, x1 + .0, h - .85, h - .55, D, D + .28, EMAS); m.box('ornamen', F, x0, x1, 0, .55, D, D + .28, AB)
    m.box('ornamen', F, -w / 2, w / 2, h - .55, h - .1, D, D + .34, uv('pita'), EMAS)
    if lod == 0:
        m.box('marmer', F, -r - .15, r + .15, yb - .18, yb, D, D + .22, ONE)
        for x in (-1, 1):                                   # medali girih di kedua bahu lengkung
            m.box('ornamen', F, *sorted((x * 1.08, x * 1.80)), h - 1.5, h - .78, D, D + .06, uv('roset'), PTH)
    return m


def fasad_krem(lod):
    """satu petak dinding perluasan utara di atas lantai dasar: krem, dua jendela lengkung berkisi hijau (gambar), pilaster dan pelipit"""
    m = Mesh(); w, h = FASAD; F = side_frame(NZ, 0); j = uv('jendela_hijau'); D = .3
    m.quad('ornamen', [F(-w / 2, 0, D), F(w / 2, 0, D), F(w / 2, h, D), F(-w / 2, h, D)], [(j[0], j[1]), (j[2], j[1]), (j[2], j[3]), (j[0], j[3])])
    if lod == 2: return m
    m.box('ornamen', F, -w / 2, w / 2, h - .7, h, D, D + .4, uv('gerigi') if lod == 0 else PTH, PTH)
    if lod == 0: m.box('ornamen', F, -w / 2, -w / 2 + .5, 0, h - .7, D, D + .25, PTH); m.box('ornamen', F, -w / 2 - .05, -w / 2 + .55, h - 1.1, h - .7, D, D + .33, EMAS); m.box('ornamen', F, -w / 2, w / 2, 6.34, 6.54, D, D + .18, uv('pita'), EMAS)
    return m


def mercon(lod):
    """mercon berundak di puncak dinding luar, satu petak 4,5 m"""
    m = Mesh(); w = FASAD[0]; F = side_frame(NZ, 0)
    if lod == 2: m.box('marmer', F, -w / 2, w / 2, 0, 1.0, -.2, .2, ONE); return m
    m.box('marmer', F, -w / 2, w / 2, 0, .55, -.22, .22, ONE, back=True)
    if lod == 0: m.box('ornamen', F, -w / 2, w / 2, .12, .42, .22, .27, uv('pita'), EMAS)
    k = 4
    for i in range(k):
        x = (i + .5 - k / 2) * w / k
        for a, y0, y1 in (((.40, .55, .95), (.26, .95, 1.25), (.12, 1.25, 1.5)) if lod == 0 else ((.34, .55, 1.3),)): m.box('marmer', F, x - a, x + a, y0, y1, -.16, .16, ONE, back=lod == 0)
    return m


def tiang_serambi(lod):
    """tiang ramping serambi berkubah di tepi Mataf, tinggi 4,7 m"""
    m = Mesh(); n = (12, 6, 4)[lod]; h = 4.7
    if lod == 2: m.lathe('marmer', [(.40, 0), (.27, .4), (.25, h - .7), (.5, h)], n, O, ONE); return m
    m.lathe('ornamen', [(.52, 0), (.52, .22), (.44, .30), (.44, .42), (.34, .52)] if lod == 0 else [(.50, 0), (.46, .42), (.32, .52)], 8 if lod == 0 else 6, O, AB)
    m.lathe('marmer', [(.31, .5), (.29, h * .5), (.26, h - .75)], n, O, ONE)
    m.lathe('ornamen', [(.27, h - .78), (.34, h - .72), (.28, h - .64), (.36, h - .40), (.52, h - .16), (.56, h - .14), (.56, h)] if lod == 0 else [(.27, h - .78), (.34, h - .45), (.55, h)], 8 if lod == 0 else 6, O, EMAS)
    return m


def serambi(lod):
    """serambi berkubah kecil di tepi Mataf, satu petak 5,6 m: lengkung terakota-krem di depan (z = 0 menghadap Ka'bah), pelipit berpola, dan kubah krem di atasnya.
    Pelat atapnya digambar permainan pada y = 7,2"""
    m = Mesh(); w, y0, H = BAY, 4.7, 7.2; n = (10, 5, 3)[lod]; r = w / 2 - .42; d = .28
    pr = ORN['lengkung']; top = 1.9; arc = [(x * r, y0 + y * top) for x, y in (pr[round(i * (len(pr) - 1) / n)] for i in range(n + 1))]; arc += [(-x, y) for x, y in reversed(arc[:-1])]
    M_ = mid(PTH); L = len(arc) - 1; t = .42; out = [(x * (r + t) / r, y0 + (y - y0) * (top + t * .7) / top) for x, y in arc]
    for s in (1, -1):
        F = side_frame(NZ * s, d)
        for i in range(L):
            a, b, a2, b2 = arc[i], arc[i + 1], out[i], out[i + 1]; u0, u1 = TK[0] + (TK[2] - TK[0]) * i / L, TK[0] + (TK[2] - TK[0]) * (i + 1) / L
            m.quad('ornamen', [F(*a, .0), F(*b, .0), F(*b2, .0), F(*a2, .0)], [(u0, TK[1]), (u1, TK[1]), (u1, TK[3]), (u0, TK[3])])
            m.quad('ornamen', [F(*a2, 0), F(*b2, 0), F(b2[0], H, 0), F(a2[0], H, 0)], [M_] * 4)
        if lod == 0:
            for x in (-1, 1): m.box('ornamen', F, *sorted((x * 1.55, x * 2.15)), 6.42, 7.02, 0, .04, uv('roset'), PTH)
    for a, b in zip(arc, arc[1:]): m.quad('ornamen', [V(a[0], a[1], -d), V(b[0], b[1], -d), V(b[0], b[1], d), V(a[0], a[1], d)], [M_] * 4)
    F = side_frame(NZ, d); m.box('ornamen', F, -w / 2, w / 2, H - .05, H + .5, -.2, .16, uv('gerigi') if lod < 2 else PTH, PTH, back=lod == 0)
    if lod == 0:
        for i in range(8): x = (i + .5 - 4) * w / 8; m.box('ornamen', F, x - .2, x + .2, H + .5, H + .8, -.12, .08, PTH, back=True)
    c = V(0, H, -2.35); k = (6, 4, 2)[lod]; q = (20, 10, 6)[lod]; p = ORN['kubah']; R = 1.75
    if lod < 2: m.lathe('ornamen', [(R * 1.1, 0), (R * 1.1, .34), (R * 1.02, .40)], 8 if lod == 0 else 6, c, uv('tambur'))
    m.lathe('ornamen', [(max(.001, x) * R, .36 + y * R * .78) for x, y in (p[round(i * (len(p) - 1) / k)] for i in range(k + 1))], q, c, uv('kubah_putih'))
    if lod == 0: m.lathe('ornamen', [(.10, 1.72), (.14, 1.84), (.05, 1.95), (.07, 2.02), (.01, 2.35)], 6, c, EMAS)
    return m


def lampu_atap(lod):
    """tiang lampu sorot di atap: alas krem, tiang 7,5 m, dua kepala lampu"""
    m = Mesh(); F = world_frame()
    if lod == 2: m.lathe('ornamen', [(.35, 0), (.08, 1.2), (.06, 7.5)], 3, O, AB); return m
    m.lathe('ornamen', [(.85, 0), (.85, .9), (.7, 1.0), (.12, 1.05)] if lod == 0 else [(.85, 0), (.8, 1.0)], 8 if lod == 0 else 5, O, PTH); m.lathe('ornamen', [(.13, 1.0), (.08, 7.5)], 6 if lod == 0 else 4, O, AB)
    if lod == 1: m.box('ornamen', F, -1.2, 1.2, -.2, .2, 7.42, 7.7, AB, back=True); return m
    m.box('ornamen', F, -1.0, 1.0, -.06, .06, 7.3, 7.42, AB, back=True)
    for x in (-.9, .9): m.box('ornamen', F, x - .34, x + .34, -.26, .26, 7.42, 7.7, AB, back=True); m.quad('cahaya', [V(x - .3, 7.41, -.22), V(x + .3, 7.41, -.22), V(x + .3, 7.41, .22), V(x - .3, 7.41, .22)])
    return m


def ventilasi(lod):
    """bak ventilasi atap 9 × 4 m dengan kisi"""
    if lod == 2:                                            # dari jauh cukup tutupnya
        m = Mesh(); m.quad('ornamen', [V(-4.5, 1.7, 2), V(4.5, 1.7, 2), V(4.5, 1.7, -2), V(-4.5, 1.7, -2)], [mid(AB)] * 4); return m
    m = Mesh(); F = world_frame(); m.box('ornamen', F, -4.5, 4.5, -2, 2, 0, 1.7, (uv('kaca_biru') if lod == 2 else PTH), PTH)
    if lod < 2:
        g = uv('kisi'); m.quad('ornamen', [V(-4.1, 1.73, 1.6), V(4.1, 1.73, 1.6), V(4.1, 1.73, -1.6), V(-4.1, 1.73, -1.6)], [(g[0], g[1]), (g[0], g[3]), (g[2], g[3]), (g[2], g[1])])
    if lod == 0:
        for s in (NZ, -NZ): m.box('ornamen', side_frame(s, 2), -4.6, 4.6, 1.45, 1.8, 0, .12, PTH, back=True)
        for s in (V(1, 0, 0), V(-1, 0, 0)): m.box('ornamen', side_frame(s, 4.5), -2.1, 2.1, 1.45, 1.8, 0, .12, PTH, back=True)
    return m


def atap_kaca(lod):
    """bangunan atap perluasan utara 26 × 14 m: dinding krem berjendela hijau, limas kaca biru di atasnya"""
    m = Mesh(); W, D, H = 13.0, 7.0, 5.0; j = uv('jendela_hijau'); k = uv('kaca_biru'); jy = j[1] + (j[3] - j[1]) * .06, j[1] + (j[3] - j[1]) * .60
    for nrm, half, off, cnt in ((NZ, W, D, 8), (-NZ, W, D, 8), (V(1, 0, 0), D, W, 4), (V(-1, 0, 0), D, W, 4)):
        F = side_frame(nrm, off); c = cnt if lod == 0 else 1
        for i in range(c): a, b = -half + 2 * half * i / c, -half + 2 * half * (i + 1) / c; m.quad('ornamen', [F(a, 0, 0), F(b, 0, 0), F(b, H, 0), F(a, H, 0)], [(j[0], jy[0]), (j[2], jy[0]), (j[2], jy[1]), (j[0], jy[1])])
        if lod < 2: m.box('ornamen', F, -half - .5, half + .5, H - .1, H + .5, -.6, .5, PTH, PTH, back=lod == 0)
    a, b, t = W - .6, D - .6, H + 2.6; P = [V(-a, H + .4, b), V(a, H + .4, b), V(a, H + .4, -b), V(-a, H + .4, -b)]; T = [V(-a + b, t, 0), V(a - b, t, 0)]
    K = lambda *q: [(k[0] + (k[2] - k[0]) * u, k[1] + (k[3] - k[1]) * v) for u, v in q]
    m.quad('ornamen', [P[0], P[1], T[1], T[0]], K((0, 0), (1, 0), (.75, 1), (.25, 1))); m.quad('ornamen', [P[2], P[3], T[0], T[1]], K((0, 0), (1, 0), (.75, 1), (.25, 1)))
    m.quad('ornamen', [P[1], P[2], T[1]], K((0, 0), (1, 0), (.5, 1))); m.quad('ornamen', [P[3], P[0], T[0]], K((0, 0), (1, 0), (.5, 1)))
    if lod == 0: m.box('ornamen', world_frame(V(0, 0, 0)), -a + b, a - b, -.12, .12, t - .05, t + .12, PTH)
    return m


def menara(h, r, balkon, lod):
    """menara: alas persegi berelung, batang segi delapan, balkon berpenyangga bertingkat, ruang lampu, kubah kecil dan bulan sabit"""
    m = Mesh(); q = math.pi / 8; k = uv('krem'); bk = uv('balkon'); hb = 24.0; a = r * 1.3; F4 = [side_frame(d, a) for d in (V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1))]
    n = (16, 8, 6)[lod]; tur = math.pi / n
    for F in F4:
        # badan alas dibagi per 6 m supaya susunan batunya tidak melar
        for j in range(4 if lod < 2 else 1):
            y0, y1 = (j * 6, j * 6 + 6) if lod < 2 else (0, hb); m.quad('ornamen', [F(-a, y0, 0), F(a, y0, 0), F(a, y1, 0), F(-a, y1, 0)], [ABUM(0, 0), ABUM(1, 0), ABUM(1, 1), ABUM(0, 1)])
        m.box('ornamen', F, -a - .25, a + .25, hb - .9, hb, 0, .25, uv('pita'), EMAS)
        if lod < 2:
            m.box('ornamen', F, -a - .2, a + .2, 0, 1.4, 0, .2, AB)
            kx0, ky0, kx1, ky1 = uv('kisi')
            for y in (3.2, 13.0):
                w, t = a * .5, 7.2; p = [(-w, 0)] + lancip(w, t * .72, t, 6 if lod == 0 else 3) + [(w, 0)]
                m.quad('ornamen', [F(x, y + z, .03) for x, z in reversed(p)], [(kx0 + (x / w + 1) / 2 * (kx1 - kx0), ky0 + z / t * (ky1 - ky0)) for x, z in reversed(p)])
                if lod == 0:
                    o = [(-w - .3, 0)] + lancip(w + .3, t * .72, t + .4, 6) + [(w + .3, 0)]
                    for i in range(len(p) - 1): m.quad('ornamen', [F(p[i][0], y + p[i][1], .12), F(p[i + 1][0], y + p[i + 1][1], .12), F(o[i + 1][0], y + o[i + 1][1], .12), F(o[i][0], y + o[i][1], .12)], [mid(PTH)] * 4)
    m.quad('ornamen', [V(-a - .2, hb, a + .2), V(a + .2, hb, a + .2), V(a + .2, hb, -a - .2), V(-a - .2, hb, -a - .2)], [mid(AB)] * 4)
    # batang: tiap ruas di antara balkon mengecil sedikit
    ys = [hb] + [h * f for f in balkon] + [h * .86]; rs = [r * (1 - .075 * i) for i in range(len(ys))]
    for i in range(len(ys) - 1):
        seg = max(1, round((ys[i + 1] - ys[i]) / 9)) if lod < 2 else 1
        for j in range(seg):
            f0, f1 = j / seg, (j + 1) / seg; m.lathe('ornamen', [(rs[i], ys[i] + (ys[i + 1] - ys[i]) * f0), (rs[i], ys[i] + (ys[i + 1] - ys[i]) * f1)], n, O, k, turn=tur)
    for i, f in enumerate(balkon):
        y = h * f; b = r * (1.62 - .16 * i); c = rs[i]; L = [(c, y - 2.6)] + ([(c + (b - c) * .30, y - 1.9), (c + (b - c) * .32, y - 1.7), (c + (b - c) * .62, y - 1.0), (c + (b - c) * .64, y - .8)] if lod == 0 else []) + [(b, y - .15), (b, y)]
        m.lathe('ornamen', L, n, O, PTH, turn=tur); m.lathe('ornamen', [(b, y), (b, y + 1.25)], n, O, bk, turn=tur)
        m.lathe('ornamen', [(b, y + 1.25), (b - .25, y + 1.25), (b - .25, y + .05), (0 if lod == 2 else c * .9, y + .05)], n, O, AB, turn=tur)
        if lod < 2:                                         # tiang kecil dan atap balkon hijau tembaga
            for j in range(8 if lod == 0 else 4):
                t = j * math.pi * 2 / (8 if lod == 0 else 4) + tur; m.lathe('ornamen', [(.11, y + 1.25), (.11, y + 3.0)], 5 if lod == 0 else 3, V(math.cos(t) * (b - .2), 0, math.sin(t) * (b - .2)), PTH)
        m.lathe('ornamen', [(rs[i + 1] * .95, y + 2.9), (b + .3, y + 2.9), (b + .3, y + 3.15), (b * .72, y + 4.1), (rs[i + 1], y + 4.9)], n, O, uv('genteng'), turn=tur)
    # leher berjendela, kubah bawang berusuk (profil NURBS dari Rhino) dan pucuk emas
    y = h * .86; c = rs[-1]; yk = h * .895; R = c * 1.12; Hb = h * .105; p = ORN['pucuk']; kr = uv('krem')
    m.lathe('ornamen', [(c, y), (c * 1.14, y + .3), (c * 1.14, y + .7), (c * .78, y + .8)], n, O, EMAS, turn=tur)
    m.lathe('cahaya', [(c * .70, y + .8), (c * .70, yk)], n, O, ONE, turn=tur)
    if lod == 0:
        for j in range(8):
            t = j * math.pi / 4 + tur; m.lathe('ornamen', [(.16, y + .8), (.14, yk)], 6, V(math.cos(t) * c * .86, 0, math.sin(t) * c * .86), PTH)
    m.lathe('ornamen', [(c * .70, yk - .1), (c * 1.05, yk), (c * 1.05, yk + .35), (R * .5, yk + .4)], n, O, PTH, turn=tur)
    nu, nv, rus = ((64, 14, 16), (16, 6, 0), (6, 4, 0))[lod]; Q = [p[round(i * .78 * (len(p) - 1) / nv)] for i in range(nv + 1)]
    def bawang(u, v):
        x, z = Q[round(v * nv)]; t = -2 * math.pi * u; e = x * R / .80 * (1 + (.07 * abs(math.sin(rus * t / 2)) if rus else 0)); return V(math.cos(t) * e, yk + .35 + z * (h - yk - .35), math.sin(t) * e)
    m.grid('ornamen', nu, nv, bawang, lambda u, v: (kr[0] + (kr[2] - kr[0]) * u, kr[1] + (kr[3] - kr[1]) * v * .3))
    yt = yk + .35 + Q[-1][1] * (h - yk - .35); e = Q[-1][0] * R / .80
    m.lathe('ornamen', [(e * 1.5, yt - .1), (e * 1.7, yt + .1), (e * .8, yt + .3), (.12, yt + (h - yt) * .3), (.30, yt + (h - yt) * .45), (.12, yt + (h - yt) * .6), (.05, h)] if lod < 2 else [(e, yt), (.05, h)], 8 if lod < 2 else 4, O, EMAS)
    if lod < 2:                                             # bulan sabit
        k2 = 16 if lod == 0 else 8
        for s in (1, -1):
            P = lambda t, e: V(math.sin(t) * e, h + 1.15 - math.cos(t) * e + (0 if e > .9 else .18), .07 * s)
            for i in range(k2):
                t0, t1 = -2.55 + 5.1 * i / k2, -2.55 + 5.1 * (i + 1) / k2
                qd = [P(t0, 1.15), P(t1, 1.15), P(t1, .86), P(t0, .86)]; m.quad('ornamen', qd if s > 0 else qd[::-1], [mid(EMAS)] * 4)
    return m


def kubah(reg, lod):
    """kubah berusuk berjari-jari 1 m (diperbesar oleh permainan) di atas tambur berjendela lengkung; tinggi keseluruhan sama dengan versi sebelumnya"""
    m = Mesh(); n = (48, 24, 10)[lod]; k = (10, 5, 3)[lod]; p = ORN['kubah']
    m.lathe('ornamen', [(1.10, 0), (1.10, .05), (1.02, .06)] if lod < 2 else [(1.04, 0), (1.02, .06)], n, O, PTH)
    m.lathe('ornamen', [(1.0, .06), (1.0, .42)], n, O, uv('tambur'))
    if lod == 0:                                            # setengah tiang di antara jendela tambur
        for i in range(16):
            t = i * math.pi / 8; m.lathe('ornamen', [(.035, .06), (.030, .36), (.05, .42)], 5, V(math.cos(t) * 1.01, 0, math.sin(t) * 1.01), PTH)
    m.lathe('ornamen', [(1.0, .42), (1.09, .44), (1.09, .49), (.99, .50)] if lod < 2 else [(1.0, .42), (1.05, .5)], n, O, PTH)
    f = .92 / p[-1][1]; m.lathe('ornamen', [(max(1e-4, x) * .985, .50 + y * f) for x, y in (p[round(i * (len(p) - 1) / k)] for i in range(k + 1))], n, O, uv(reg))
    if lod < 2: m.lathe('ornamen', [(.07, 1.38), (.10, 1.44), (.05, 1.50), (.07, 1.55), (.01, 1.72)], 8, O, EMAS)
    return m


def clip(poly, f):
    """potong poligon oleh setengah bidang f(p) >= 0"""
    out = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        fa, fb = f(a), f(b)
        if fa >= 0: out.append(a)
        if (fa >= 0) != (fb >= 0): t = fa / (fa - fb); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def lantai_mataf():
    """ubin marmer melingkar mengelilingi Ka'bah, dipotong tepat pada poligon pelataran OSM"""
    m = Mesh(); N = 72; ROW = .667; step = ROW * 6; y = .02
    # poligon pelataran dipecah menjadi segitiga supaya tiap potongannya cembung
    import mathutils
    from mathutils.geometry import tessellate_polygon
    tri = [[MATAF[i] for i in t] for t in tessellate_polygon([[mathutils.Vector((x, z, 0)) for x, z in MATAF]])]
    k0 = 1
    for k in range(k0, int(math.ceil(max(math.hypot(*p) for p in MATAF) / step))):
        r0, r1 = k * step, (k + 1) * step; m_ = max(1, round(2 * math.pi * (r0 + r1) / 2 / N / 1.2))
        for i in range(N):
            a0, a1 = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N
            cell = [(r0 * math.cos(a0), r0 * math.sin(a0)), (r1 * math.cos(a0), r1 * math.sin(a0)), (r1 * math.cos(a1), r1 * math.sin(a1)), (r0 * math.cos(a1), r0 * math.sin(a1))]
            for t in tri:
                s = 1 if (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 else -1
                p = cell
                for e in range(3):
                    (ax, az), (bx, bz) = t[e], t[(e + 1) % 3]; p = clip(p, lambda q: s * ((bx - ax) * (q[1] - az) - (bz - az) * (q[0] - ax)))
                    if len(p) < 3: break
                if len(p) < 3: continue
                def T(q):
                    # koordinat di dalam petak: lurus antara keempat sudutnya, jadi baris ubin menyambung ke petak sebelah
                    an = (math.atan2(q[1], q[0]) - a0 + math.pi) % (2 * math.pi) - math.pi; c = math.cos(math.pi / N); d = (q[0] * math.cos((a0 + a1) / 2) + q[1] * math.sin((a0 + a1) / 2)) / c
                    return ((i + an / (a1 - a0)) * m_ / 4, d / (ROW * 4))
                p = p[::-1] if sum(p[j][0] * p[(j + 1) % len(p)][1] - p[(j + 1) % len(p)][0] * p[j][1] for j in range(len(p))) > 0 else p
                if abs(sum(p[j][0] * p[(j + 1) % len(p)][1] - p[(j + 1) % len(p)][0] * p[j][1] for j in range(len(p)))) < 1e-3: continue
                m.quad('lantai', [V(x, y, z) for x, z in p], [T(q) for q in p])
    return m


MOD = {
    'tiang': lambda l: tiang(9.2, .5, l, 4.9), 'tiang2': lambda l: tiang(H2 - .05, .56, l),
    'lengkung': lambda l: dari_rhino('lengkungan', l), 'lengkung2': lambda l: lengkung(BAY2, H2, 1.05, 1.4, 3.6, 9.6, l),
    'pagar': pagar, 'bola': bola, 'lentera': lentera, 'fasad': fasad,
    'menara89': lambda l: menara(89, 2.8, (.55, .78), l), 'menara137': lambda l: menara(137.5, 3.6, (.42, .62, .8), l),
    'fasad_krem': fasad_krem, 'mercon': mercon, 'serambi': serambi, 'tiang_serambi': tiang_serambi, 'lampu_atap': lampu_atap, 'ventilasi': ventilasi, 'atap_kaca': atap_kaca,
    'kubah': lambda l: kubah('kubah', l), 'kubah_putih': lambda l: kubah('kubah_putih', l),
}
objs = [to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)] + [to_object('lantai_mataf', lantai_mataf(), M)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'masjid.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'masjid.blend'))
if '--uji' in sys.argv:                                        # modul pembanding berukuran lain; hanya untuk melihat bahwa parameter bekerja, tidak ikut GLB
    for i in range(3): o = to_object(f'lengkungan_uji_lod{i}', dari_rhino('lengkungan_uji', i), M); print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'masjid.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'masjid.glb')))

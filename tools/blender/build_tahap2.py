# Tahap 2: Mataf dan bangunan Masjidil Haram sebagai modul berulang (tiang, lengkungan, pagar, fasad, lentera, menara, kubah) dan lantai Mataf.
#
#   python tools/blender/build_tahap2.py <folder keluaran>          (modul bpy, Pillow, numpy)
#   blender --background --factory-startup --python tools/blender/build_tahap2.py -- <folder keluaran>
# lalu salin masjid.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/masjid.glb
#
# Tiap modul punya simpul <nama>_lod0..2. Permainan menata modulnya (src/game/render/haram/modules.ts) di sepanjang poligon
# OpenStreetMap di src/game/config/haram.ts; lantai Mataf langsung dipotong dari poligon yang sama, dibaca dari berkas itu.
# Sumbu modul: x sepanjang dinding (tengah modul di 0), y ke atas, +z ke luar. Ukuran: docs/UKURAN.md.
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

BAY, H1 = 5.6, 9.5                # serambi Mataf (HH.ring)
BAY2, H2 = 9.0, 11.5              # deret lengkung lantai 2 (F2_BAY, HH.main - HH.ring)
FASAD = (4.5, 10.5)               # satu petak dinding luar, satu lantai

# ---------------------------------------------------------------- atlas
GD, GM, GL = (142, 102, 34), (222, 174, 74), (250, 222, 140); LG = 150
PUTIH, KREM, ABU = (240, 237, 229), (232, 221, 190), (176, 178, 182)
A = Atlas(1024)
A.region('muka', 0, 0, 512, 340); A.region('fasad', 520, 0, 180, 420); A.region('kisi', 710, 0, 150, 300)
A.region('pita', 0, 350, 512, 64); A.region('batu_lengkung', 0, 424, 512, 48); A.region('kubah', 0, 480, 512, 160)
A.region('kubah_putih', 0, 650, 512, 120); A.region('krem', 520, 430, 180, 300); A.region('balkon', 710, 310, 300, 110)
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

fill('fasad', (222, 219, 212), 120, 105, 0)                           # satu petak dinding luar untuk jarak jauh
for x in (0, 164): A.poly(px('fasad', [(x, 0), (x + 16, 0), (x + 16, 420), (x, 420)]), (212, 209, 201), 180, 110, 0)
A.poly(px('fasad', [(0, 0), (180, 0), (180, 22), (0, 22)]), GM, 190, 90, LG); A.poly(px('fasad', [(0, 400), (180, 400), (180, 420), (0, 420)]), ABU, 180, 110, 0)
for y0, y1, y2 in ((385, 170, 78),):
    q = [(90 + a, y0 - b) for a, b in [(-56, 0)] + lancip(56, y0 - y1, y0 - y2, 10) + [(56, 0)]]
    A.line(px('fasad', q), 22, (150, 146, 140), 170, 110, 0); A.poly(px('fasad', q), (60, 48, 36), 40, 160, 0); A.line(px('fasad', q), 5, GM, 205, 85, LG)
    for i in range(7): A.line(px('fasad', [(42 + i * 16, 130 + abs(i - 3) * 14), (42 + i * 16, y0)]), 2.4, (138, 104, 62), 150, 150, 0)
    for j in range(15): A.line(px('fasad', [(36, y0 - j * 15), (144, y0 - j * 15)]), 2.4, (138, 104, 62), 150, 150, 0)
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
O = V(0, 0, 0); NZ = V(0, 0, 1); ONE = (0, 0, 1, 1)


def mid(r): return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


def tiang(h, r, lod):
    """tiang marmer bundar: alas segi delapan bertingkat, kapital emas bertingkat, papan atas. Kaki di y = 0, puncak di y = h"""
    m = Mesh(); q = math.pi / 8; f = r / .5
    if lod == 2:
        m.lathe('marmer', [(.78 * f, 0), (.70 * f, .8), (.52 * f, .9), (.50 * f, h - 1.1)], 4, O, ONE, turn=math.pi / 4)
        m.lathe('ornamen', [(.52 * f, h - 1.1), (1.05 * f, h - .1)], 4, O, EMAS, turn=math.pi / 4); return m
    n = 16 if lod == 0 else 8
    if lod == 0:
        m.lathe('marmer', [(.92 * f, 0), (.92 * f, .30), (.86 * f, .36), (.80 * f, .74), (.84 * f, .80), (.84 * f, .88), (.60 * f, .90)], 8, O, ONE, turn=q)
        m.lathe('ornamen', [(.60 * f, .90), (.66 * f, .95), (.66 * f, 1.02), (.58 * f, 1.08)], n, O, EMAS)
        m.lathe('marmer', [(.57 * f, 1.06), (.55 * f, h * .5), (.50 * f, h - 1.25)], n, O, ONE)
        m.lathe('ornamen', [(.51 * f, h - 1.28), (.58 * f, h - 1.22), (.58 * f, h - 1.14), (.52 * f, h - 1.10), (.60 * f, h - .80), (.70 * f, h - .72), (.72 * f, h - .52), (.92 * f, h - .40), (.96 * f, h - .24)], 8, O, EMAS, turn=q)
    else:
        m.lathe('marmer', [(.90 * f, 0), (.82 * f, .80), (.60 * f, .90), (.50 * f, h - 1.2)], n, O, ONE, turn=q)
        m.lathe('ornamen', [(.52 * f, h - 1.2), (.62 * f, h - .75), (.95 * f, h - .28)], 8, O, EMAS, turn=q)
    a = .85 * f; m.box('marmer', world_frame(), -a, a, -a, a, h - .25, h, ONE)
    m.quad('marmer', [V(-a, h - .25, -a), V(a, h - .25, -a), V(a, h - .25, a), V(-a, h - .25, a)])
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
    """satu petak dinding luar satu lantai: pilaster, lengkung buta berkisi, batu lengkung, pelipit. Menempel pada dinding di z = 0"""
    m = Mesh(); w, h = FASAD; F = side_frame(NZ, 0)
    if lod == 2: m.quad('ornamen', [F(-w / 2, 0, .05), F(w / 2, 0, .05), F(w / 2, h, .05), F(-w / 2, h, .05)], [(uv('fasad')[a], uv('fasad')[b]) for a, b in ((0, 1), (2, 1), (2, 3), (0, 3))]); return m
    n = 8 if lod == 0 else 4; r, y0, y1 = 1.4, 6.2, 8.5; arc = lancip(r, y0, y1, n); kx0, ky0, kx1, ky1 = uv('kisi'); yb = .9
    K = lambda x, y: (kx0 + (x / r + 1) / 2 * (kx1 - kx0), ky0 + (y - yb) / (y1 - yb) * (ky1 - ky0)); D = .32
    # kisi di dalam relung (dasar kipas di tengah alas), lalu dinding depan berlubang lengkung
    pts = [(-r, yb)] + arc + [(r, yb)]
    m.quad('ornamen', [F(x, y, .04) for x, y in reversed(pts)], [K(x, y) for x, y in reversed(pts)])
    for (ax, ay), (bx, by) in zip(arc, arc[1:]): m.quad('marmer', [F(ax, ay, D), F(bx, by, D), F(bx, h, D), F(ax, h, D)])
    for a, b in ((-w / 2, -r), (r, w / 2)): m.quad('marmer', [F(a, 0, D), F(b, 0, D), F(b, h, D), F(a, h, D)])
    m.quad('marmer', [F(-r, 0, D), F(r, 0, D), F(r, yb, D), F(-r, yb, D)])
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
    if lod == 0: m.box('marmer', F, -r - .15, r + .15, yb - .18, yb, D, D + .22, ONE)
    return m


def menara(h, r, balkon, lod):
    """menara: alas persegi berelung, batang segi delapan, balkon berpenyangga bertingkat, ruang lampu, kubah kecil dan bulan sabit"""
    m = Mesh(); q = math.pi / 8; k = uv('krem'); bk = uv('balkon'); hb = 24.0; a = r * 1.3; F4 = [side_frame(d, a) for d in (V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1))]
    n = (16, 8, 6)[lod]; tur = math.pi / n
    for F in F4:
        # badan alas dibagi per 6 m supaya susunan batunya tidak melar
        for j in range(4 if lod < 2 else 1):
            y0, y1 = (j * 6, j * 6 + 6) if lod < 2 else (0, hb); m.quad('ornamen', [F(-a, y0, 0), F(a, y0, 0), F(a, y1, 0), F(-a, y1, 0)], [(k[0], k[1]), (k[2], k[1]), (k[2], k[3]), (k[0], k[3])])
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
        m.lathe('ornamen', [(rs[i + 1] * .95, y + 2.9), (b + .3, y + 2.9), (b + .3, y + 3.15), (b * .72, y + 4.1), (rs[i + 1], y + 4.9)], n, O, HJ, turn=tur)
    y = h * .86; c = rs[-1]
    m.lathe('ornamen', [(c * 1.0, y), (c * 1.12, y + .3), (c * 1.12, y + .7), (c * .74, y + .8)], n, O, EMAS, turn=tur)
    m.lathe('cahaya', [(c * .70, y + .8), (c * .66, h * .94)], n, O, ONE, turn=tur)
    if lod == 0:
        for j in range(8):
            t = j * math.pi / 4 + tur; m.lathe('ornamen', [(.16, y + .8), (.14, h * .94)], 6, V(math.cos(t) * c * .86, 0, math.sin(t) * c * .86), PTH)
    d = h * .94; R = c * .95
    m.lathe('ornamen', [(R, d), (R, d + .4), (R * .9, d + .5), (R * .86, d + h * .012), (R * .6, d + h * .024), (R * .2, d + h * .034), (.16, d + h * .042), (.30, d + h * .046), (.12, d + h * .050), (.05, h)] if lod < 2 else [(R, d), (R * .8, d + h * .015), (.05, h)], n, O, EMAS, turn=tur)
    if lod < 2:                                             # bulan sabit
        k2 = 16 if lod == 0 else 8
        for s in (1, -1):
            P = lambda t, e: V(math.sin(t) * e, h + 1.15 - math.cos(t) * e + (0 if e > .9 else .18), .07 * s)
            for i in range(k2):
                t0, t1 = -2.55 + 5.1 * i / k2, -2.55 + 5.1 * (i + 1) / k2
                qd = [P(t0, 1.15), P(t1, 1.15), P(t1, .86), P(t0, .86)]; m.quad('ornamen', qd if s > 0 else qd[::-1], [mid(EMAS)] * 4)
    return m


def kubah(reg, lod):
    """kubah berusuk berjari-jari 1 m (diperbesar oleh permainan), di atas tambur krem"""
    m = Mesh(); n = (32, 16, 10)[lod]; k = (9, 5, 3)[lod]; c = uv('krem')
    m.lathe('ornamen', [(1.06, 0), (1.03, .22), (1.08, .24), (1.08, .29), (1.0, .30)] if lod < 2 else [(1.05, 0), (1.0, .30)], n, O, (c[0], c[1], c[2], c[1] + .06))
    m.lathe('ornamen', [(math.cos(i / k * math.pi / 2) ** .9 * 1.0 + 1e-4, .30 + 1.02 * math.sin(i / k * math.pi / 2) + .10 * (i / k) ** 4) for i in range(k + 1)], n, O, uv(reg))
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
    'tiang': lambda l: tiang(9.0, .5, l), 'tiang2': lambda l: tiang(H2 - .05, .56, l),
    'lengkung': lambda l: lengkung(BAY, H1, .75, 1.3, 5.7, 7.95, l), 'lengkung2': lambda l: lengkung(BAY2, H2, .85, 1.4, 6.15, 9.9, l),
    'pagar': pagar, 'bola': bola, 'lentera': lentera, 'fasad': fasad,
    'menara89': lambda l: menara(89, 2.8, (.55, .78), l), 'menara137': lambda l: menara(137.5, 3.6, (.42, .62, .8), l),
    'kubah': lambda l: kubah('kubah', l), 'kubah_putih': lambda l: kubah('kubah_putih', l),
}
objs = [to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)] + [to_object('lantai_mataf', lantai_mataf(), M)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'masjid.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'masjid.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'masjid.glb')))

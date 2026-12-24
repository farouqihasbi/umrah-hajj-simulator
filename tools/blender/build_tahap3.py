# Tahap 3: Mas'a (tempat sa'i): lantai dua arah dengan jalur kursi roda, bukit Safa dan Marwah, lampu hijau, tiang, plafon, dinding dalam,
# pembatas, dan tempat minum Zamzam.
#
#   python tools/blender/build_tahap3.py <folder keluaran>          (modul bpy, Pillow, numpy)
# lalu salin masaa.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/masaa.glb
#
# Lebar dan panjang lintasan (kerangka lokal Mas'a, sumbunya di x = 0) dibaca dari MASAA di src/game/config/world.ts; penataan modul ada di src/game/render/haram/masaaModules.ts.
# Modul: x melintang/sepanjang dinding, y ke atas, +z ke depan (ke arah orang yang melihatnya). Ukuran: docs/UKURAN.md.
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import Atlas, Mesh, V, export, noise, pbr, save_set, side_frame, to_object, tris

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
CFG = open(os.path.join(HERE, '../../src/game/config/world.ts'), encoding='utf8').read()
CFG = CFG[CFG.index('export const MASAA = {'):]
num = lambda k: float(re.search(rf'\b{k}: (-?[\d.]+)', CFG).group(1))
X0, X1, SAFA, MARWAH = num('x0'), num('x1'), num('safaZ'), num('marwahZ')
W, MID, END = X1 - X0, (X0 + X1) / 2, 10.0       # END = dinding ujung di belakang titik Safa/Marwah
BAY, H = 8.0, 11.75                              # jarak tiang; tinggi ruang Mas'a 11,75 m (docs/UKURAN.md)
H0 = 9.6; DH = H - H0                            # tekstur dinding digambar untuk 9,6 m; di atasnya jalur polos sampai plafon
LANE = 2.1                                       # garis pemisah lajur kursi roda dari sumbu (saiCrowd.ts: kursi roda 1,6; pejalan mulai 2,6)

GD, GM, GL, LG = (142, 102, 34), (222, 174, 74), (250, 222, 140), 150
PUTIH, KREM, ABU = (240, 237, 229), (232, 221, 190), (150, 152, 156)
A = Atlas(1024)
A.region('kaset', 0, 0, 512, 512); A.region('dinding', 520, 0, 400, 480); A.region('pita', 0, 520, 512, 56); A.region('kisi', 600, 520, 240, 200)
for i, n in enumerate(('emas', 'putih', 'krem', 'abu', 'biru', 'hijau')): A.region(n, 940, i * 60, 52, 52)


def px(n, pts):
    _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])


def fill(n, col, h, r, m):
    _, _, w, hh = A.at[n]; A.poly(px(n, [(-2, -2), (w + 2, -2), (w + 2, hh + 2), (-2, hh + 2)]), col, h, r, m)


def rect(n, x0, y0, x1, y1, col, h, r, m): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)


def star(n, x, y, r, w, col=GM, h=215, m=LG, k=.54, pts=8, solid=False):
    p = px(n, [(x + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k), y + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k)) for i in range(pts * 2 + 1)])
    if solid: A.poly(p, col, h, 90, m)
    else: A.line(p + [p[1]], w, col, h, 90, m)


for n, c, h, r, m in (('emas', GM, 128, 75, LG), ('putih', PUTIH, 128, 80, 0), ('krem', (226, 212, 176), 128, 110, 0), ('abu', ABU, 128, 100, 40), ('biru', (92, 150, 190), 128, 90, 0), ('hijau', (24, 92, 66), 128, 110, 0)): fill(n, c, h, r, m)

# plafon: satu kaset persegi dengan bintang delapan dan lampu persegi di tengah
fill('kaset', (240, 234, 218), 120, 130, 0)
for i, c in ((14, (226, 214, 184)), (52, (244, 239, 226)), (66, (222, 206, 170)), (78, (246, 242, 231))): rect('kaset', i, i, 512 - i, 512 - i, c, 120 + i // 2, 130, 0)
A.line(px('kaset', [(58, 58), (454, 58), (454, 454), (58, 454), (58, 58), (70, 58)]), 5, GM, 210, 90, LG)
star('kaset', 256, 256, 178, 7, GM, 210, LG); star('kaset', 256, 256, 150, 3, (206, 184, 132), 190, 0)
for x in (110, 402):
    for y in (110, 402): star('kaset', x, y, 34, 4)
rect('kaset', 184, 184, 328, 328, GM, 200, 90, LG); rect('kaset', 192, 192, 320, 320, (255, 250, 232), 160, 120, 0)

# dinding dalam: dua panel marmer berbingkai di atas lambri abu, medali di bagian atas
fill('dinding', PUTIH, 140, 90, 0); rect('dinding', 0, 408, 400, 480, (196, 194, 190), 150, 80, 0); rect('dinding', 0, 402, 400, 409, GM, 200, 85, LG)
for x in (0, 200):
    rect('dinding', x + 16, 96, x + 184, 392, (214, 208, 194), 100, 100, 0); rect('dinding', x + 22, 102, x + 178, 386, (238, 232, 218), 135, 70, 0)
    A.line(px('dinding', [(x + 34, 114), (x + 166, 114), (x + 166, 374), (x + 34, 374), (x + 34, 114), (x + 40, 114)]), 2.4, (196, 170, 112), 175, 90, 60)
    star('dinding', x + 100, 48, 30, 3.4); star('dinding', x + 100, 48, 12, 1, GM, 220, LG, solid=True)
    A.line(px('dinding', [(x, 0), (x, 480)]), 2, (188, 182, 168), 60, 150, 0)
for y in (6, 88): A.line(px('dinding', [(0, y), (400, y)]), 4, GM, 205, 85, LG)

fill('pita', GM, 120, 95, LG)
for y in (3, 53): A.line(px('pita', [(-2, y), (514, y)]), 5, GL, 215, 70, LG)
for i in range(16): star('pita', 16 + i * 32, 28, 14, 2.4, GL, 215, LG); star('pita', 32 + i * 32, 28, 5, 1, GD, 70, LG, solid=True)

fill('kisi', (206, 196, 170), 70, 140, 0)                   # panel ukir bermotif bintang untuk tempat minum dan pembatas
for j in range(5):
    for i in range(7): star('kisi', i * 40, j * 40 + 20, 21, 4, PUTIH, 200, 0, .72); star('kisi', i * 40 + 20, j * 40 + 40, 9, 2.4, PUTIH, 190, 0, .5, 4)
atlas = A.bake(OUT, 'atlas_masaa', 2.0)


# lantai: petak marmer putih kekuningan, 4 × 4 lembar per 4 m
n = 512; yy, xx = np.mgrid[0:n, 0:n] / n; c = np.floor(xx * 4).astype(int), np.floor(yy * 4).astype(int); tone = np.random.default_rng(3).uniform(-6, 6, (4, 4))[c[1], c[0]]
d = np.minimum(np.minimum((xx * 4) % 1, 1 - (xx * 4) % 1), np.minimum((yy * 4) % 1, 1 - (yy * 4) % 1)) / 4 * n; seam = np.clip(1.3 - d, 0, 1)
cl = noise(n, 5, 1) * .6 + noise(n, 14, 2) * .4; vein = np.exp(-(np.abs(noise(n, 6, 4) + .3 * noise(n, 19, 5) - .65) / .014) ** 2)
b = 236 + tone + (cl - .5) * 16 - vein * 6 - seam * 52
lantai = save_set(OUT, 'lantai_masaa', np.dstack([b, b * .975, b * .91]), -seam * .4, 56 + cl * 24 + seam * 80, np.zeros((n, n)), 1.2, wrap=True)
# batu bukit: cokelat kelabu berurat
hh = noise(n, 4, 21) * .45 + noise(n, 11, 22) * .3 + noise(n, 31, 23) * .17 + noise(n, 90, 24) * .08; ret = np.exp(-(np.abs(noise(n, 5, 25) - .5) / .02) ** 2)
t = np.clip(.62 + (hh - .5) * 1.1 - ret * .22, 0, 1)[..., None]
batu = save_set(OUT, 'batu_bukit', t * np.array([176, 148, 116]) + 12, hh - ret * .3, 205 - hh * 50, np.zeros((n, n)), 7, wrap=True)

HJ = (.10, .92, .36)
M = {'marmer': pbr('marmer', color=(.86, .84, .79), rough=.3), 'ornamen': pbr('ornamen', atlas), 'plafon': pbr('plafon', atlas), 'lantai': pbr('lantai', lantai), 'batu': pbr('batu', batu),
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
NK = round(W / 8)                               # jumlah kaset 8 m melintang


def bukit(seed, top, lod):
    """batu Safa/Marwah di balik kaca pengaman. Muka depan (+z) menghadap lintasan; tapaknya sama dengan kotak tabrakan 38 × 7 m"""
    m = Mesh(); nu, nv = ((54, 16), (24, 8), (10, 3))[lod]; r = np.random.default_rng(seed); w, dp = BK - .4, 3.0
    bumps = [(r.uniform(-15.5, 15.5), r.uniform(-1.8, 1.2), r.uniform(2.2, 5), r.uniform(1, 2.2), r.uniform(.45, 1)) for _ in range(11)] + [(0, -.6, 7, 2.2, 1.0)]
    ph = r.uniform(0, 6.28, (6, 2)); fr = [(.5, .8), (.9, 1.3), (1.6, 1.9), (2.3, 3.1), (3.7, 2.7), (5.1, 4.3)]
    def fn(u, v):
        x, z = (u * 2 - 1) * w, (1 - v * 2) * dp
        h = max(a * math.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2) for cx, cz, sx, sz, a in bumps)
        ridge = sum((1 - abs(math.sin(x * a + p[0] + math.sin(z * b_ + p[1])))) * .30 / (i + 1.5) for i, ((a, b_), p) in enumerate(zip(fr, ph)))
        edge = min(1, (1 - abs(u * 2 - 1)) * 7) * min(1, v * 5) * (1 if v < .85 else 1 - (v - .85) * 1.5)
        return V(x, .05 + top * edge * min(1.08, .18 + h * .72 + ridge * .5), z)
    m.grid('batu', nu, nv, fn, lambda u, v: (u * 12.4, v * 2.2 + fn(u, v).y * .22))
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


def tiang(lod):
    """tiang tepi persegi tumpul: alas abu, pelipit emas, kepala tiang melebar menyangga balok"""
    m = Mesh(); n = 8; q = math.pi / 8
    t = lambda p: [(r, y + DH) for r, y in p]               # kepala tiang ikut naik bersama plafon
    if lod == 2: m.lathe('marmer', [(.72, 0), (.72, 7.7 + DH)], 4, O, ONE, turn=math.pi / 4); m.lathe('ornamen', t([(.72, 7.7), (1.1, 9.0)]), 4, O, EMAS, turn=math.pi / 4); return m
    m.lathe('ornamen', [(.74, 0), (.74, 1.0), (.66, 1.06)] if lod == 0 else [(.74, 0), (.66, 1.06)], n, O, AB, turn=q)
    m.lathe('marmer', [(.62, 1.0), (.60, 7.7 + DH)], n, O, ONE, turn=q)
    if lod == 0:
        m.lathe('ornamen', [(.66, 1.05), (.70, 1.10), (.70, 1.18), (.62, 1.24)], n, O, EMAS, turn=q)
        m.lathe('ornamen', t([(.60, 7.6), (.70, 7.68), (.70, 7.80), (.63, 7.88), (.66, 8.2), (.88, 8.62), (.98, 8.74), (.98, 9.0)]), n, O, EMAS, turn=q)
        for i in range(4):                                  # lampu dinding kecil menghadap empat arah
            a = i * math.pi / 2; F = side_frame(V(math.sin(a), 0, math.cos(a)), .55); m.box('ornamen', F, -.10, .10, 5.2, 5.9, 0, .2, PTH); m.box('ornamen', F, -.12, .12, 5.9, 5.96, 0, .23, EMAS)
    else: m.lathe('ornamen', t([(.62, 7.6), (.70, 8.3), (.98, 8.74), (.98, 9.0)]), n, O, EMAS, turn=q)
    return m


def plafon(lod):
    """satu bentang plafon selebar Mas'a × 8 m: balok melintang di kedua tepi bersama (separuh-separuh) dan kaset 8 × 8 m"""
    m = Mesh(); k = uv('kaset'); D = V
    for i in range(NK):
        x0, x1 = -W / 2 + i * W / NK, -W / 2 + (i + 1) * W / NK; z0, z1 = -BAY / 2, BAY / 2
        if lod == 0:                                        # kaset cekung: bingkai miring ke bidang yang lebih tinggi
            e = 58 / 512; ex, ez = W / NK * e, BAY * e; y0, y1 = H, H + .35; a, b_ = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], [(x0 + ex, z0 + ez), (x1 - ex, z0 + ez), (x1 - ex, z1 - ez), (x0 + ex, z1 - ez)]
            U = lambda x, z: (k[0] + (x - x0) / (x1 - x0) * (k[2] - k[0]), k[1] + (z - z0) / BAY * (k[3] - k[1]))
            for j in range(4):
                p, q = a[j], a[(j + 1) % 4]; r, s = b_[(j + 1) % 4], b_[j]; m.quad('plafon', [D(p[0], y0, p[1]), D(q[0], y0, q[1]), D(r[0], y1, r[1]), D(s[0], y1, s[1])], [U(*p), U(*q), U(*r), U(*s)])
            m.quad('plafon', [D(x, y1, z) for x, z in b_], [U(*p) for p in b_])
        else: m.quad('plafon', [D(x0, H, z0), D(x1, H, z0), D(x1, H, z1), D(x0, H, z1)], [(k[0], k[1]), (k[2], k[1]), (k[2], k[3]), (k[0], k[3])])
    if lod < 2:
        for s in (1, -1):
            z = s * (BAY / 2 - .45); p = [D(-W / 2, H - .6, z), D(W / 2, H - .6, z), D(W / 2, H, z), D(-W / 2, H, z)]; pt = uv('pita')
            for i in range(NK):
                x0, x1 = -W / 2 + i * 8, -W / 2 + i * 8 + 8; q = [D(x0, H - .6, z), D(x0, H, z), D(x1, H, z), D(x1, H - .6, z)]; t = [(pt[0], pt[1]), (pt[0], pt[3]), (pt[2], pt[3]), (pt[2], pt[1])]
                m.quad('ornamen', q if s > 0 else q[::-1], t if s > 0 else t[::-1])
            z2 = s * BAY / 2; q = [D(-W / 2, H - .6, z), D(W / 2, H - .6, z), D(W / 2, H - .6, z2), D(-W / 2, H - .6, z2)]
            m.quad('ornamen', q if s > 0 else q[::-1], [mid(PTH)] * 4)
    return m


def dinding(lod):
    """satu petak dinding dalam 8 × 11,75 m: panel marmer sampai 9,6 m, di atasnya jalur polos dan pita emas setinggi kepala tiang"""
    m = Mesh(); F = side_frame(NZ, 0); k = uv('dinding'); w = BAY; T = lambda x, y: (k[0] + (x / w + .5) * (k[2] - k[0]), k[1] + y / H0 * (k[3] - k[1])); d = .06
    m.quad('ornamen', [F(-w / 2, 0, d), F(w / 2, 0, d), F(w / 2, H0, d), F(-w / 2, H0, d)], [T(-w / 2, 0), T(w / 2, 0), T(w / 2, H0), T(-w / 2, H0)])
    m.quad('ornamen', [F(-w / 2, H0, d), F(w / 2, H0, d), F(w / 2, H, d), F(-w / 2, H, d)], [mid(PTH)] * 4)
    if lod < 2: m.box('ornamen', F, -w / 2, w / 2, 8.3 + DH, 8.75 + DH, d, d + .2, uv('pita'), EMAS); m.box('ornamen', F, -w / 2, w / 2, 0, .35, d, d + .1, AB)
    if lod == 0:
        for x in (-w / 2 + .2, 0, w / 2 - .2): m.box('marmer', F, x - .2, x + .2, .35, 8.3 + DH, d, d + .12, ONE)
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


def lampu(lod):
    """deret lampu hijau melintang di bawah plafon, selebar lintasan"""
    m = Mesh(); y = H - .85; w = W / 2 - 1.6
    for i in range(1 if lod == 2 else 3):
        z = 0 if lod == 2 else (i - 1) * .24; e = .24 if lod == 2 else .07
        m.quad('lampu_hijau', [V(-w, y, z - e), V(w, y, z - e), V(w, y, z + e), V(-w, y, z + e)])
        for s in (1, -1):
            p = [V(-w, y, z + s * e), V(w, y, z + s * e), V(w, y + .1, z + s * e), V(-w, y + .1, z + s * e)]; m.quad('lampu_hijau', p if s > 0 else p[::-1])
    if lod == 0:
        for j in range(9):
            x = -w + (j + .5) * 2 * w / 9; m.box('ornamen', (lambda u, v, d, x=x: V(x + u, y + .1 + d, -v)), -.05, .05, -.34, .34, 0, .05, AB)
            m.lathe('ornamen', [(.02, y + .12), (.02, H)], 4, V(x, 0, 0), AB)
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


MOD = {'bukit_safa': lambda l: bukit(11, 3.3, l), 'bukit_marwah': lambda l: bukit(29, 2.3, l), 'tiang_masaa': tiang, 'plafon': plafon, 'dinding': dinding, 'pembatas': pembatas, 'lampu_hijau': lampu, 'tanda_hijau': tanda, 'zamzam': zamzam}
objs = [to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)] + [to_object('lantai_masaa', lantai_masaa(), M)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'masaa.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'masaa.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'masaa.glb')))

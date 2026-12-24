# Tahap 1: Ka'bah lengkap (kiswah, tirai pintu, pintu, Hajar Aswad, Rukun Yamani, Mizab, syadzarwan, atap), Hijr Ismail, Maqam Ibrahim, lampu awal tawaf.
#
#   python tools/blender/build_tahap1.py <folder keluaran>          (modul bpy, Pillow, numpy)
#   blender --background --factory-startup --python tools/blender/build_tahap1.py -- <folder keluaran>
# lalu salin kaaba.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/kaaba.glb
#
# Simpul: kaaba_lod0..2 (Ka'bah + Hijr, sumbu lokal Ka'bah), maqam_lod0..2, lampu_tawaf (+x = arah menjauh dari Ka'bah).
# Sumbu lokal: +x = dinding pintu (timur laut), +z = tenggara, sudut (+x,+z) = Hajar Aswad, (-x,+z) = Rukun Yamani, -z = Hijr Ismail.
# Ukuran: docs/UKURAN.md. Keempat sudut Ka'bah (KAABA_CORNERS) dan tingginya dibaca dari src/game/config/world.ts; HIJR dan TAWAF harus sama
# dengan berkas itu (dijaga uji render/kaabaModel.test.ts). Keempat dinding tidak sama panjang, jadi tiap sisi punya bingkainya sendiri.
#
# KALIGRAFI TIDAK DIGAMBAR. Bidangnya (hizam, panel, sitarah, plat pintu) kosong bertanda "perlu aset kaligrafi" dan memakai bahan
# tersendiri bernama `kaligrafi`, supaya gambar yang sudah diperiksa tinggal dipasang di bahan itu.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector
from asetlib import Atlas, Mesh, UP, V, export, pbr, save_set, side_frame, to_object, tris, world_frame

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

import re
_CFG = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/game/config/world.ts'), encoding='utf8').read()
_K = _CFG[_CFG.index('export const KAABA = {'):]
_c = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', re.search(r'KAABA_CORNERS[^=]*= (\[\[.*?\]\])', _CFG).group(1))]
CORNERS = [(_c[i], _c[i + 1]) for i in range(0, 8, 2)]          # [Hajar Aswad, sudut utara, sudut barat, Rukun Yamani], kerangka lokal
SX, SZ, H = (float(re.search(rf'\b{k}: (-?[\d.]+)', _K).group(1)) for k in ('sizeX', 'sizeZ', 'height'))   # KAABA: rata-rata lebar, dan tinggi
HIJR = dict(a=5.0, depth=8.44, gap=2.3, h=1.3, t=1.5)       # HIJR
TAWAF = dict(lampu=61.0)                                    # MATAF.outer + 1
Y0 = .30                                                    # alas kain, di atas syadzarwan
PARAPET = .40
BELT = (8.73, 9.68)                                         # hizam: lebar 0,95 m, sekitar dua pertiga tinggi
DOOR = dict(gap=2.0, w=1.71, y=2.22, h=3.18)                # gap = jarak tepi pintu ke sudut Hajar Aswad (Multazam); Hajar Aswad di kiri pintu
LABEL = 'perlu aset kaligrafi'
RINGS = {'pintu': 11, 'tenggara': 14, 'barat_daya': 16}     # 41 gelang pengikat kain di syadzarwan (docs/UKURAN.md)
GAP = 1.25                                                  # setengah lebar bagian tanpa syadzarwan di bawah pintu
CURT = dict(w=3.5, lift=.12, out=.40, gap=.55, apex=1.0)     # tirai pintu: lebar, jarak tepi bawah dari ambang, tonjolan di depan pintu, belahan bawah
# belahan tirai pada teksturnya: tinggi puncak (dari atas, 0..1) dan setengah lebar di tepi bawah (0..1)
SLIT_V = (BELT[0] - .02 - (DOOR['y'] + DOOR['h'] * CURT['apex'])) / (BELT[0] - .02 - DOOR['y'] - CURT['lift'])
SLIT_W = CURT['gap'] / CURT['w']
# medali berbentuk lampu gantung di bawah hizam: separuh kanan garis luarnya, dari bawah ke atas (lebar dan tinggi 1)
LAMP = [(0, 0), (.09, .03), (.11, .09), (.36, .17), (.50, .34), (.46, .52), (.30, .70), (.13, .84), (.08, .93), (0, 1)]

# ---------------------------------------------------------------- tekstur
GD, GM, GL = (142, 102, 34), (222, 174, 74), (250, 222, 140)  # emas gelap, badan, kilau
LG = 150                                                     # kadar logam (0..255): sebagian saja, supaya emas tetap terbaca di sisi teduh
K = (13, 12, 12)
A = Atlas(1024)
A.region('pintu', 0, 0, 330, 540); A.region('sitarah', 340, 0, 312, 497); A.region('hizam', 0, 560, 512, 170)
A.region('panjang', 0, 740, 380, 130); A.region('persegi', 390, 740, 170, 170); A.region('plat', 0, 880, 380, 90)
for i, n in enumerate(('emas', 'perak', 'emas_tua', 'hijau', 'granit')): A.region(n, 660 + (i % 5) * 72, 0, 64, 64)
A.region('batu_hitam', 660, 80, 160, 160); A.region('batu_yamani', 840, 80, 160, 330); A.region('lantai', 660, 260, 160, 120)
A.region('qindil', 580, 740, 120, 170); A.region('batu_dinding', 840, 420, 160, 160); A.region('hitam', 584, 560, 60, 60)


def fill(n, col, hgt, r, m): A.poly(A.pen(n)([(-.01, -.01), (1.01, -.01), (1.01, 1.01), (-.01, 1.01)]), col, hgt, r, m)


def rect(n, i, w, kind=0):
    """bingkai emas sejauh i piksel dari tepi, setebal w piksel"""
    _, _, W, HH = A.at[n]; a, b = i / W, i / HH
    p = A.pen(n)([(a, b), (1 - a, b), (1 - a, 1 - b), (a, 1 - b), (a, b), (.5, b)])
    A.line(p, w, GD, 150, 100, LG); A.line(p, w * .66, GM, 200, 80, LG); A.line(p, max(1, w * .2), GL, 225, 65, LG)


def star(n, cx, cy, r, w, k=.54, pts=8):
    _, _, W, HH = A.at[n]
    p = A.pen(n)([(cx + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k) / W, cy + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k) / HH) for i in range(pts * 2 + 2)])
    A.line(p, w, GD, 150, 100, LG); A.line(p, w * .62, GL, 215, 75, LG)


def mark(n, px, cy=.5, col=(74, 50, 14)):
    x, y, w, h = A.at[n]; A.text((x + w / 2, y + h * cy), LABEL, px, col)


GF = (176, 132, 50)                                          # bidang sulaman emas yang masih kosong


def trellis(n, s, box=(0, 0, 1, 1)):
    """kisi belah ketupat bertitik (hiasan geometris, bukan huruf) memenuhi kotak `box` pada bidang n; s = ukuran petak dalam piksel"""
    _, _, W, HH = A.at[n]; bx, by, bw, bh = box[0], box[1], box[2] - box[0], box[3] - box[1]
    nx, ny = max(1, round(W * bw / s)), max(1, round(HH * bh / s))
    for j in range(ny):
        for i in range(nx):
            cx, cy = bx + bw * (i + .5) / nx, by + bh * (j + .5) / ny; a, b = bw * .5 / nx, bh * .5 / ny
            A.line(A.pen(n)([(cx - a, cy), (cx, cy - b), (cx + a, cy), (cx, cy + b), (cx - a, cy)]), 1.1, (104, 72, 22), 105, 125, LG)
            A.poly(A.pen(n)([(cx - a * .2, cy), (cx, cy - b * .2), (cx + a * .2, cy), (cx, cy + b * .2)]), GL, 215, 70, LG)


def field(n, pts, s=13):
    """bidang emas kosong berbentuk poligon `pts`, berisi kisi dan bergaris tepi"""
    A.poly(A.pen(n)(pts), GF, 150, 95, LG)
    xs, ys = [q[0] for q in pts], [q[1] for q in pts]
    if max(xs) - min(xs) > .12 and max(ys) - min(ys) > .05:
        mx, my = (max(xs) - min(xs)) * .16, (max(ys) - min(ys)) * .2
        trellis(n, s, (min(xs) + mx, min(ys) + my, max(xs) - mx, max(ys) - my))
    q = A.pen(n)(list(pts) + [pts[0], pts[1]]); A.line(q, 3, GD, 150, 100, LG); A.line(q, 1.2, GL, 225, 65, LG)


def oval(cx, cy, rx, ry, k=20): return [(cx + math.cos(i * 2 * math.pi / k) * rx, cy + math.sin(i * 2 * math.pi / k) * ry) for i in range(k)]
def lamp_pts(cx, cy, w, h, k=1.0): return [(cx + a * w * k, cy + (.5 - b) * h * k) for a, b in LAMP + [(-a, b) for a, b in reversed(LAMP[1:-1])]]


fill('emas', GM, 128, 75, LG); fill('perak', (222, 225, 229), 128, 60, 190); fill('emas_tua', (150, 108, 34), 128, 95, LG)
fill('hijau', (28, 120, 66), 128, 60, 0); fill('granit', (38, 56, 48), 128, 60, 0); fill('lantai', (196, 193, 186), 128, 70, 0)

fill('hitam', K, 90, 185, 0)
# bidang kaligrafi: sulaman emas yang masih kosong (kisi geometris tanpa huruf), berbingkai dan bertanda
fill('hizam', GF, 150, 95, LG); trellis('hizam', 17, (.0, .12, 1, .88))
for y in (.055, .945):
    p = A.pen('hizam')([(-.01, y), (1.01, y)]); A.line(p, 14, GD, 160, 100, LG); A.line(p, 10, GM, 205, 80, LG)
    for i in range(32): A.poly(A.pen('hizam')([((i + .5) / 32 + dx, y + dy) for dx, dy in ((-.008, 0), (0, -.018), (.008, 0), (0, .018))]), GD, 140, 110, LG)
rect('hizam', 24, 4); mark('hizam', 22)
fill('panjang', GF, 150, 95, LG); trellis('panjang', 16, (.06, .14, .94, .86)); rect('panjang', 7, 9); rect('panjang', 19, 3); mark('panjang', 18)
# persegi di sudut: lingkaran di dalam persegi berhias (isi lingkarannya kosong)
fill('persegi', GF, 150, 95, LG); trellis('persegi', 15, (.08, .08, .92, .92)); rect('persegi', 7, 9)
q = oval(.5, .5, .36, .36, 28); A.poly(A.pen('persegi')(q), (158, 116, 40), 140, 100, LG)
q = A.pen('persegi')(q + q[:2]); A.line(q, 5, GD, 150, 100, LG); A.line(q, 2, GL, 225, 65, LG); mark('persegi', 12)
# medali lampu: bidangnya mengikuti bentuk poligon di model
fill('qindil', GF, 150, 95, LG); trellis('qindil', 12, (.0, .0, 1, 1))
q = lamp_pts(.5, .5, 1, 1, .84); q = A.pen('qindil')(q + q[:2]); A.line(q, 5, GD, 150, 100, LG); A.line(q, 2, GL, 225, 65, LG)
q = oval(.5, .5, .22, .17); A.poly(A.pen('qindil')(q), (158, 116, 40), 140, 100, LG); q = A.pen('qindil')(q + q[:2]); A.line(q, 2.5, GD, 150, 100, LG)
# tirai pintu: susunan bidang-bidang sulaman (pita atas, deret medali, bidang besar, dua lingkaran, lengkung di atas belahan), semuanya kosong
fill('sitarah', K, 90, 185, 0); rect('sitarah', 6, 9); rect('sitarah', 19, 3)
field('sitarah', [(.10, .050), (.90, .050), (.90, .115), (.10, .115)]); mark('sitarah', 13, .083)
for cx in (.20, .40, .60, .80): field('sitarah', lamp_pts(cx, .185, .13, .10))
field('sitarah', [(.10, .315), (.16, .26), (.84, .26), (.90, .315), (.84, .37), (.16, .37)])
for cx in (.29, .71): field('sitarah', oval(cx, .475, .16, .16 * 312 / 497))
field('sitarah', [(.455, .43), (.545, .43), (.545, .505), (.455, .505)])
inn = lambda v: SLIT_W * max(0, v - SLIT_V) / (1 - SLIT_V) + .03          # jarak tepi dalam bidang dari sumbu tirai pada tinggi v
for v0, v1 in ((.565, .625), (.65, .835), (.86, .945)):
    for sd in (-1, 1): field('sitarah', [(.5 + sd * .40, v0), (.5 + sd * inn(v0), v0), (.5 + sd * inn(v1), v1), (.5 + sd * .40, v1)])
for sd in (-1, 1):                                          # pelipit emas di sepanjang tepi belahan
    q = A.pen('sitarah')([(.5, SLIT_V - .012), (.5 + sd * (SLIT_W + .012), 1)]); A.line(q, 4, GD, 150, 100, LG); A.line(q, 1.6, GL, 225, 65, LG)
# batu dinding yang terlihat di bukaan kain: lapis-lapis batu abu-abu dengan nat
rs = np.random.default_rng(11); fill('batu_dinding', (66, 68, 72), 120, 165, 0)
for j in range(8):
    x = -rs.uniform(0, .2)
    while x < 1:
        wd = rs.uniform(.2, .36); g = int(rs.uniform(58, 84)); x0, x1 = max(0, x), min(1, x + wd)
        A.poly(A.pen('batu_dinding')([(x0, j / 8), (x1, j / 8), (x1, (j + 1) / 8), (x0, (j + 1) / 8)]), (g, g + 2, g + 6), g + 60, 165, 0)
        A.line(A.pen('batu_dinding')([(x1, j / 8), (x1, (j + 1) / 8)]), 1.6, (132, 122, 100), 70, 190, 0); x += wd
    A.line(A.pen('batu_dinding')([(0, j / 8), (1, j / 8)]), 1.6, (132, 122, 100), 70, 190, 0)

# daun pintu: panel berbintang (hiasan geometris), plat kaligrafi kosong ditempel terpisah
fill('pintu', (214, 166, 68), 120, 82, LG); rect('pintu', 5, 9)
for s in (0, 1):
    for y, h in ((.045, .16), (.30, .28), (.60, .16), (.785, .17)):
        x0, x1 = .055 + s * .465, .48 + s * .465
        q = A.pen('pintu')([(x0, y), (x1, y), (x1, y + h), (x0, y + h), (x0, y), ((x0 + x1) / 2, y)])
        A.poly(q[:4], (226, 180, 80), 165, 78, LG); A.line(q, 6, GD, 60, 120, LG); A.line(q, 2, GL, 220, 60, LG)
        r = min(62, h * 540 / 2 - 12)
        for k, w in ((1, 5), (.62, 4), (.3, 4)): star('pintu', (x0 + x1) / 2, y + h / 2, r * k, w)
A.line(A.pen('pintu')([(.5, 0), (.5, 1)]), 5, (66, 45, 12), 10, 160, 200)
fill('plat', (206, 159, 64), 140, 85, LG); rect('plat', 5, 7); mark('plat', 20)
A.text((190, 925), LABEL, 20, (92, 64, 18))

rng = np.random.default_rng(3)
fill('batu_hitam', (9, 8, 8), 60, 95, 0)                    # damar gelap dengan delapan pecahan batu
for i in range(8):
    a = i * 2.4; r = .08 + .24 * (i / 7) ** .7; c = (.5 + math.cos(a) * r, .5 + math.sin(a) * r)
    A.poly(A.pen('batu_hitam')([(c[0] + math.cos(t) * q, c[1] + math.sin(t) * q) for t, q in zip(np.linspace(0, 5.4, 7), rng.uniform(.05, .10, 7))]), (30, 19, 15), 170, 60, 0)
fill('batu_yamani', (104, 96, 84), 120, 150, 0)
for i in range(420):
    x, y = rng.uniform(0, 1, 2); s = rng.uniform(.01, .05); g = int(rng.uniform(80, 128))
    A.poly(A.pen('batu_yamani')([(min(1, max(0, x + math.cos(t) * s)), min(1, max(0, y + math.sin(t) * s * .5))) for t in np.linspace(0, 5.3, 6)]), (g, int(g * .92), int(g * .80)), g + 20, 150, 0)
atlas = A.bake(OUT, 'atlas_kaaba', 2.2)

# kain: tenunan jacquard satu warna yang terlihat dari kilapnya, berulang tiap 1 m (512 px)
n = 512; yy, xx = np.mgrid[0:n, 0:n] / n
zig = np.abs((xx * 2) % 1 - .5) * .5; band = ((yy + zig) * 2) % 1
soft = lambda a, lo, hi: np.clip((a - lo) / (hi - lo), 0, 1)
motif = soft(band, .02, .06) * (1 - soft(band, .40, .44))
dia = np.abs((xx * 8) % 1 - .5) + np.abs(((yy + zig) * 8) % 1 - .5); motif = np.maximum(motif * .8, (dia < .27) * (band > .5) * .9)
thread = .5 + .5 * np.sin(2 * np.pi * (xx + yy) * 64)
seam = np.exp(-(np.minimum(xx, 1 - xx) / .006) ** 2)
base = 21 + motif * 6 + thread * 2 - seam * 8
kain = save_set(OUT, 'kain', np.dstack([base, base, base * 1.10]), motif * .35 + thread * .10 - seam * .8, 205 - motif * 60, np.zeros_like(xx), 1.6, wrap=True)

M = {
    'kain': pbr('kain', kain), 'ornamen': pbr('ornamen', atlas), 'kaligrafi': pbr('kaligrafi', atlas, extras={'status': LABEL}),
    'marmer': pbr('marmer', color=(.86, .84, .79), rough=.3), 'kaca': pbr('kaca', color=(.80, .90, .92), rough=.06, alpha=.22),
    'lampu_hijau': pbr('lampu_hijau', color=(.02, .5, .12), rough=.4, emit=(.02, .5, .12)),
}
uv = A.uv
EMAS, TUA, PERAK = uv('emas'), uv('emas_tua'), uv('perak')
NX, NZ = V(1, 0, 0), V(0, 0, 1)


def edge_frame(p, q):
    """bingkai sisi dari sudut kiri p ke sudut kanan q (dilihat dari luar): u sepanjang dinding dari tengahnya, v ke atas, d ke luar"""
    a, b = V(p[0], 0, p[1]), V(q[0], 0, q[1]); r = (b - a).normalized(); n = r.cross(UP); mid = (a + b) / 2
    F = lambda u, v, d: mid + r * u + UP * v + n * d
    return F, n, (b - a).length


_B, _N, _W, _Y = CORNERS
# urutan dan benih kain sama dengan sebelumnya: pintu, tenggara, barat daya, Hijr
SIDES = [(name, *edge_frame(p, q)) for name, p, q in (('pintu', _B, _N), ('tenggara', _Y, _B), ('barat_daya', _W, _Y), ('hijr', _N, _W))]
FRAME = {name: (F, n, w) for name, F, n, w in SIDES}


def cloth(x, y, w, seed):
    """jarak kain dari dinding: gelombang yang makin dalam ke bawah; nol di kedua tepi supaya sudut bertemu rapat"""
    t = x / w + .5; edge = min(1, min(t, 1 - t) * 14); h = y - Y0; fall = 1 - h / (H - Y0)
    wave = math.sin(x * 5.1 + seed + math.sin(h * .35 + seed) * .9) * .6 + math.sin(x * 9.7 + seed * 2.3 + h * .22) * .4
    return (wave * (.010 + .034 * fall) * min(1, .25 + h / 1.4) + .045 + .05 * max(0, 1 - h / 1.1) ** 2) * edge


UC = -(FRAME['pintu'][2] / 2 - DOOR['gap'] - DOOR['w'] / 2)   # sumbu pintu pada dinding pintu
MID = lambda r: ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))


def qindil(m, F, u, y, lod, w=.55, h=.80, d=.115):
    """medali berbentuk lampu gantung berpusat di (u, y); isinya bidang kaligrafi kosong"""
    x0, v0, x1, v1 = uv('qindil'); P = lambda a, b: F(u + a * w, y + (b - .5) * h, d); T = lambda a, b: (x0 + (x1 - x0) * (a + .5), v0 + (v1 - v0) * b)
    pts = [(0, 0), (.5, .5), (0, 1), (-.5, .5)] if lod else LAMP + [(-a, b) for a, b in reversed(LAMP[1:-1])]
    for (a0, b0), (a1, b1) in zip(pts, pts[1:] + pts[:1]): m.quad('kaligrafi', [P(0, .5), P(a0, b0), P(a1, b1)], [T(0, .5), T(a0, b0), T(a1, b1)])


def row(m, F, lod, items, lo, hi, y):
    """deret medali ('q') dan panel panjang ('p') berjarak sama di antara lo dan hi, di bawah hizam"""
    W = {'q': .55, 'p': 1.9}; g = (hi - lo - sum(W[i] for i in items)) / (len(items) + 1); u = lo + g
    for i in items:
        c = u + W[i] / 2
        if i == 'q': qindil(m, F, c, y - .45, lod)
        else: m.box('kaligrafi', F, c - .95, c + .95, y - .78, y - .13, .02, .11, uv('panjang'), EMAS)
        u += W[i] + g


def opening(m, F, c, s, hw, y0, ys, yt, d, tex, n):
    """bukaan kain di sudut dinding: separuh lengkung lancip di tiap sisi, berpelipit emas, memperlihatkan batu.
    c = letak sudut pada sisi itu, s = arah dari sudut ke tengah dinding (+1 atau -1)"""
    ang = np.linspace(0, math.pi / 2, n + 1)[:-1]; t = .06; g = MID(EMAS)
    inn = [(-d, y0), (hw, y0)] + [(hw * math.cos(q), ys + (yt - ys) * math.sin(q)) for q in ang] + [(-d, yt)]
    out = [(hw + t, y0)] + [((hw + t) * math.cos(q), ys + (yt - ys + t) * math.sin(q)) for q in ang] + [(-d, yt + t)]
    P = lambda a, b, e=0.0: F(c + s * a, b, d + e); o = (lambda q: q) if s > 0 else (lambda q: q[::-1])
    m.quad('ornamen', o([P(a, b) for a, b in inn]), o([tex(a, b) for a, b in inn]))
    for (a0, b0), (a1, b1), (o0, p0), (o1, p1) in zip(inn[1:], inn[2:], out, out[1:]):
        m.quad('ornamen', o([P(a0, b0, .012), P(o0, p0, .012), P(o1, p1, .012), P(a1, b1, .012)]), [g] * 4)
        m.quad('ornamen', o([P(o0, p0, .012), F(c + s * o0, p0, 0), F(c + s * o1, p1, 0), P(o1, p1, .012)]), [g] * 4)


def ring(m, mat, at, axis, r, t, n, k, reg):
    """gelang kecil tegak lurus `axis`"""
    ref = UP if abs(axis.y) < .5 else NX; o = axis.cross(ref); x, y = (reg[0] + reg[2]) / 2, (reg[1] + reg[3]) / 2
    def fn(u, v):
        a, b = u * 2 * math.pi, v * 2 * math.pi; d = ref * math.cos(a) + o * math.sin(a)
        return at + d * (r + math.cos(b) * t) + axis * (math.sin(b) * t)
    m.grid(mat, n, k, fn, lambda u, v: (x, y))


def kaaba(lod):
    m = Mesh(); top = H
    for i, (name, F, nrm, w) in enumerate(SIDES):
        seed = 1.3 + i * 2.8
        nu, nv = ((96, 12), (26, 4), (1, 1))[lod]
        # titik bawah lebih rapat karena lipatan paling dalam ada di sana
        Y = lambda v: Y0 + (top - Y0) * v ** 1.5
        m.grid('kain', nu, nv, lambda u, v: F((u - .5) * w, Y(v), cloth((u - .5) * w, Y(v), w, seed) if lod < 2 else 0), lambda u, v: ((u - .5) * w, Y(v)))
        # hizam: empat lembar per sisi
        for k in range(4):
            m.box('kaligrafi', F, -w / 2 - .10 + (w + .2) * k / 4, -w / 2 - .10 + (w + .2) * (k + 1) / 4, *BELT, .02, .125, uv('hizam'), EMAS)
        if lod < 2:                                         # di bawah hizam: persegi di sudut, lalu medali lampu dan panel panjang berselang-seling
            y = BELT[0] - .28; sq = lambda s: m.box('kaligrafi', F, s * (w / 2 - .75) - .45, s * (w / 2 - .75) + .45, y - .90, y, .02, .11, uv('persegi'), EMAS)
            if name == 'pintu':                             # di kiri tirai hanya muat satu medali
                sq(1); qindil(m, F, (-w / 2 + UC - CURT['w'] / 2) / 2, y - .45, lod); row(m, F, lod, 'qpq', UC + CURT['w'] / 2, w / 2 - 1.2, y)
            else:
                sq(-1); sq(1); row(m, F, lod, 'qpqpq', -w / 2 + 1.2, w / 2 - 1.2, y)
            if name == 'tenggara':                          # deret medali tegak di dekat sudut Hajar Aswad
                for k in range(4): qindil(m, F, w / 2 - .75, y - 2.2 - k * 1.05, lod)
        # tepi atap berlapis kain
        P = PARAPET; a = w / 2
        m.quad('kain', [F(-a, top, 0), F(a, top, 0), F(a - .45, top, -.45), F(-a + .45, top, -.45)], [(-a, 0), (a, 0), (a - .45, .45), (-a + .45, .45)])
        m.quad('marmer', [F(a - .45, top - P, -.45), F(-a + .45, top - P, -.45), F(-a + .45, top, -.45), F(a - .45, top, -.45)])
        if lod < 2:                                         # lapisan putih di tepi atap: pita menerus, di tingkat terhalus berlekuk-lekuk
            e = .38 if lod == 0 else .20
            m.quad('marmer', [F(-a + e, top + .012, -e), F(a - e, top + .012, -e), F(a - .45, top + .012, -.45), F(-a + .45, top + .012, -.45)])
        if lod == 0:
            nsc = int((w - 1.0) / .42); pitch = (w - 1.0) / nsc
            for k in range(nsc):
                us = -a + .5 + (k + .5) * pitch
                m.quad('marmer', [F(us + pitch * .47 * math.cos(q), top + .014, -.40 + pitch * .66 * math.sin(q)) for q in np.linspace(math.pi, 0, 6)])
            npost = max(2, round((w - .94) / 1.9))           # pagar di tepi dalam
            for k in range(npost + 1):
                us = -a + .47 + (w - .94) * k / npost; m.box('marmer', F, us - .02, us + .02, top, top + .36, -.50, -.46, (0, 0, 1, 1), back=True)
            m.box('marmer', F, -a + .45, a - .45, top + .33, top + .37, -.50, -.46, (0, 0, 1, 1), back=True)
        # syadzarwan: miring di tiga sisi, ambang rendah di sisi Hijr
        out, up = (.55, .42) if name != 'hijr' else (.40, .16)
        prof = [(out, 0), (out, up * .30), (.10, up)] if lod else [(out, 0), (out, .07), (out - .03, .10), (.12, up - .02), (.08, up)]
        spans = [(-a, UC - GAP), (UC + GAP, a)] if name == 'pintu' else [(-a, a)]       # di bawah pintu tidak ada syadzarwan
        for ua, ub in spans:
            ca, cb = ua == -a, ub == a                      # ujung di sudut dinding melebar mengikuti profil, supaya bertemu sisi sebelahnya
            for (d0, h0), (d1, h1) in zip(prof, prof[1:]):
                m.quad('marmer', [F(ua - d0 * ca, h0, d0), F(ub + d0 * cb, h0, d0), F(ub + d1 * cb, h1, d1), F(ua - d1 * ca, h1, d1)])
            m.quad('marmer', [F(ua - .10 * ca, up, .10), F(ub + .10 * cb, up, .10), F(ub, up, -.02), F(ua, up, -.02)])
            for ue, corner, left in ((ua, ca, True), (ub, cb, False)):
                if not corner:                              # ujung di celah pintu ditutup
                    cap = [F(ue, h_, d_) for d_, h_ in prof] + [F(ue, up, -.02), F(ue, 0, -.02)]
                    m.quad('marmer', cap if left else cap[::-1])
        if name == 'hijr': m.quad('kain', [F(-a, up, .01), F(a, up, .01), F(a, Y0, .0), F(-a, Y0, .0)], [(-a, 0), (a, 0), (a, .2), (-a, .2)])
        if lod == 0 and name != 'hijr':                     # gelang pengikat kain di syadzarwan dan tali dari tepi bawah kain
            c = RINGS[name]; step = sum(ub - ua for ua, ub in spans) / c
            for k in range(c):
                at = (k + .5) * step
                for ua, ub in spans:
                    if at <= ub - ua: break
                    at -= ub - ua
                ur = ua + at
                ring(m, 'ornamen', F(ur, .36, .27), nrm, .055, .013, 8, 4, EMAS)
                for q in (-1, 1): m.quad('marmer', [F(ur - .008, .37, .275), F(ur + .008, .37, .275), F(ur + q * .14 + .008, .62, .125), F(ur + q * .14 - .008, .62, .125)])
    # lantai atap: sudut dalam tiap sisi (ujung kiri sisi itu, 0,45 m ke dalam), berurutan Yamani, Hajar Aswad, utara, barat
    m.quad('marmer', [FRAME[s][0](-FRAME[s][2] / 2 + .45, top - PARAPET, -.45) for s in ('tenggara', 'pintu', 'hijr', 'barat_daya')])
    if lod < 2:                                             # bilik tangga atap di sudut utara, pintu kecilnya menghadap ke tengah atap
        hx, hz_ = _N[0] - 1.40, _N[1] + 1.75
        m.box('marmer', world_frame(V(hx, 0, hz_)), -.75, .75, -1.10, 1.10, top - PARAPET, top + .45, (0, 0, 1, 1))
        if lod == 0: m.box('ornamen', side_frame(V(-1, 0, 0), -(hx - .75)), hz_ - .25, hz_ + .25, top - PARAPET + .02, top - PARAPET + .62, 0, .02, EMAS)

    # pintu dan sitarah
    F, NP, wp = FRAME['pintu']; w, y, h = DOOR['w'], DOOR['y'], DOOR['h']; u = UC
    # tirai pintu: tergantung dari bawah hizam, menonjol di depan pintu, dan terbelah di tengah bagian bawahnya sehingga pintu terlihat di celahnya
    cw, cy0, cy1, ya, S_ = CURT['w'], y + CURT['lift'], BELT[0] - .02, y + h * CURT['apex'], uv('sitarah')
    if lod == 2: m.box('kaligrafi', F, u - cw / 2, u + cw / 2, cy0, cy1, .02, CURT['out'], S_, EMAS)
    else:
        nu_, nv_ = ((8, 20), (3, 7))[lod]
        for sd in (-1, 1):
            def cur(a_, b_, sd=sd, e=0.0):
                yy = cy0 + (cy1 - cy0) * b_; g = CURT['gap'] * min(1, max(0, (ya - yy) / (ya - cy0))); ur = sd * (g + (cw / 2 - g) * a_)
                d = .13 + (CURT['out'] - .13) * (1 - sm(1.25, 1.85, abs(ur))) * (1 - sm(y + h + .35, y + h + 1.0, yy))
                return F(u + ur, yy, d + e)
            def tu(a_, b_, sd=sd):                          # tekstur mengikuti letak sebenarnya, jadi hiasan terpotong di belahan, tidak terhimpit
                g = CURT['gap'] * min(1, max(0, (ya - cy0 - (cy1 - cy0) * b_) / (ya - cy0)))
                return (S_[0] + (S_[2] - S_[0]) * (.5 + sd * (g + (cw / 2 - g) * a_) / cw), S_[1] + (S_[3] - S_[1]) * b_)
            fl = (lambda a_: a_) if sd > 0 else (lambda a_: 1 - a_)          # u harus ke kanan supaya muka depan menghadap keluar
            m.grid('kaligrafi', nu_, nv_, lambda a_, b_: cur(fl(a_), b_), lambda a_, b_: tu(fl(a_), b_))
            if lod == 0:                                    # sisi dalam bagian bawah tirai, terlihat dari bawah dan lewat belahan
                bm = (y + h + .5 - cy0) / (cy1 - cy0); hm = MID(uv('hitam'))
                m.grid('ornamen', 4, 8, lambda a_, b_: cur(1 - fl(a_), b_ * bm, e=-.012), lambda a_, b_: hm)
        m.box('ornamen', F, u - GAP, u + GAP, 0, y - .34, 0, .14, (lambda r: (r[0], r[1], r[2], r[1] + (r[3] - r[1]) * (y - .34) / 2.5))(uv('batu_dinding')))   # dinding batu di bawah pintu
    m.box('ornamen', F, u - w / 2 - .22, u + w / 2 + .22, y - .16, y + h + .22, .02, .22, TUA)
    m.box('ornamen', F, u - w / 2, u + w / 2, y, y + h, .10, .27, uv('pintu'), TUA)
    if lod < 2:
        m.box('marmer', F, u - w / 2 - .35, u + w / 2 + .35, y - .34, y - .16, 0, .30, (0, 0, 1, 1))
        m.box('kaligrafi', F, u - w / 2 + .1, u + w / 2 - .1, y + h * .715, y + h * .785, .27, .295, uv('plat'), EMAS)
    if lod == 0:
        for s in (-1, 1):                                   # tiang bingkai membulat dan gelang ketuk
            m.lathe('ornamen', [(.075, 0), (.075, .10), (.055, .14), (.055, h - .02), (.075, h + .02), (.075, h + .12)], 10, F(u + s * (w / 2 + .11), y, .22), EMAS, turn=.3)
            ring(m, 'ornamen', F(u + s * .17, y + h * .47, .30), NP, .085, .016, 16, 6, EMAS)
            m.lathe('ornamen', [(.0, 0), (.05, .0), (.045, .03), (.0, .045)][1:], 10, F(u + s * .17, y + h * .47 + .085, .27), EMAS, axis=NP, ref=UP)
        m.box('ornamen', F, u - .16, u + .16, y + h * .525, y + h * .56, .27, .34, EMAS)                                     # palang kunci

    # Hajar Aswad: bingkai perak yang melandai membungkus sudut, cekung ke dalam menuju batunya
    dg = (FRAME['pintu'][1] + FRAME['tenggara'][1]).normalized(); seg = (32, 14, 8)[lod]
    at = V(_B[0], 1.5, _B[1]) + dg * (.06 if lod == 2 else .13)      # bingkai duduk di depan batu sudut yang terlihat di bukaan kain
    if lod < 2:
        sx0, sv0, sx1, sv1 = uv('batu_dinding'); st = lambda a_, b_: (sx0 + (sx1 - sx0) * (a_ + .10) / 2.5, sv0 + (sv1 - sv0) * b_ / 2.5)
        opening(m, FRAME['pintu'][0], -FRAME['pintu'][2] / 2, 1, .55, .40, 1.55, 2.45, .10, st, (5, 2)[lod])
        opening(m, FRAME['tenggara'][0], FRAME['tenggara'][2] / 2, -1, .55, .40, 1.55, 2.45, .10, st, (5, 2)[lod])
    lip = [(.50, -.52), (.485, -.30), (.445, -.13), (.385, -.02), (.315, .035), (.25, .035), (.205, -.01)] if lod == 0 else [(.50, -.52), (.45, -.14), (.32, .03), (.20, -.01)]
    m.lathe('ornamen', lip, seg, at, PERAK, axis=dg, ref=UP, sy=.86)
    c = uv('batu_hitam'); mx, my = (c[0] + c[2]) / 2, (c[1] + c[3]) / 2; hx, hy = (c[2] - c[0]) / 2, (c[3] - c[1]) / 2; rt = UP.cross(dg)
    for r0, r1, d0, d1 in ((.207, .11, -.01, .018), (.11, 0, .018, .024)):
        def bowl(u_, v_, r0=r0, r1=r1, d0=d0, d1=d1):
            t = u_ * 2 * math.pi; r = r0 + (r1 - r0) * v_
            return at + rt * (math.cos(t) * r * .86) + UP * (math.sin(t) * r) + dg * (d0 + (d1 - d0) * v_)
        def bu(u_, v_, r0=r0, r1=r1): t = u_ * 2 * math.pi; r = (r0 + (r1 - r0) * v_) / .21; return (mx + math.cos(t) * r * hx, my + math.sin(t) * r * hy)
        m.grid('ornamen', seg, 1, bowl, bu)

    # Rukun Yamani: bukaan kiswah yang memperlihatkan batu sudut
    if lod < 2:
        y0, ys, y1, wd, dd = .42, 1.45, 2.05, .38, .07; x0, v0, x1, v1 = uv('batu_yamani'); xm = (x0 + x1) / 2
        (Fz, _, wz), (Fx, _, wx) = FRAME['tenggara'], FRAME['barat_daya']       # ujung kiri sisi tenggara dan ujung kanan sisi barat daya bertemu di Rukun Yamani
        ty = lambda sgn: (lambda a_, b_: (xm + sgn * (x1 - xm) * (a_ + dd) / (wd + dd), v0 + (v1 - v0) * (b_ - y0) / (y1 - y0)))
        opening(m, Fz, -wz / 2, 1, wd, y0, ys, y1, dd, ty(1), (4, 2)[lod]); opening(m, Fx, wx / 2, -1, wd, y0, ys, y1, dd, ty(-1), (4, 2)[lod])

    # Mizab: talang emas, 2,53 m panjang; bagian yang keluar dinding 1,95 m, lebar 0,26 m, bibir 0,23 m
    F = FRAME['hijr'][0]; yb = top - PARAPET + .02
    if lod < 2:
        m.box('ornamen', F, -.13, .13, yb, yb + .035, -.5, 1.95, EMAS, back=True)
        for s in (-1, 1): m.box('ornamen', F, *sorted((s * .13, s * .105)), yb, yb + .23, -.5, 1.95, EMAS, back=True)
        m.box('ornamen', F, -.10, .10, yb - .34, yb + .01, 1.90, 1.95, EMAS, back=True)
    else: m.box('ornamen', F, -.13, .13, yb, yb + .23, 0, 1.95, EMAS)

    # Hijr Ismail: dinding setengah lonjong berpelipit, lantai marmer, lampu di kedua ujung
    t, a, b, hh = HIJR['t'], HIJR['a'], HIJR['depth'] + HIJR['t'] / 2 - HIJR['gap'], HIJR['h']; hz = -SZ / 2 - HIJR['gap']; k = t / 2
    half = ([(k, 0), (k, .13), (k - .05, .17), (k - .05, hh - .24), (k, hh - .19), (k, hh - .06), (k - .06, hh)], [(k, 0), (k, hh - .05), (k - .05, hh)], [(k, 0), (k, hh)])[lod]
    prof = half + [(-o, y_) for o, y_ in reversed(half)]; ns = (44, 18, 8)[lod]
    def hij(u_, v_):
        o, y_ = prof[round(v_ * (len(prof) - 1))]; q = math.pi * u_
        return V(math.cos(q) * (a + o), y_, hz - math.sin(q) * (b + o))
    m.grid('marmer', ns, len(prof) - 1, hij)
    for s in (0, 1):
        cap = [V((1 - 2 * s) * (a + o), y_, hz) for o, y_ in prof]
        m.quad('marmer', cap[::-1] if s == 0 else cap)
    fl = [V(math.cos(math.pi * i / ns) * (a - k), .04, hz - math.sin(math.pi * i / ns) * (b - k)) for i in range(ns + 1)]
    c = uv('lantai'); c = ((c[0] + c[2]) / 2, (c[1] + c[3]) / 2)
    m.quad('ornamen', fl, [c] * len(fl))
    if lod < 2:                                             # pelipit granit hijau di kaki dinding dalam
        g = uv('granit'); g = ((g[0] + g[2]) / 2, (g[1] + g[3]) / 2)
        m.grid('ornamen', ns, 1, lambda u_, v_: V(math.cos(math.pi * u_) * (a - k - .28 * v_), .05, hz - math.sin(math.pi * u_) * (b - k - .28 * v_)), lambda u_, v_: g)
    if lod < 2:
        lamp = [(.20, 0), (.21, .05), (.13, .10), (.07, .20), (.05, .40), (.09, .46), (.05, .52), (.05, .95), (.16, 1.05), (.18, 1.10)] if lod == 0 else [(.20, 0), (.06, .12), (.06, .95), (.18, 1.10)]
        for s in (-1, 0, 1):                                # tiga lentera: di kedua ujung dan di puncak lengkung
            p = V(s * a, hh, hz - .35) if s else V(0, hh, hz - b); sg = 12 if lod == 0 else 6
            m.lathe('ornamen', lamp, sg, p, EMAS)
            m.lathe('ornamen', [(.13, 1.10), (.19, 1.24), (.17, 1.38), (.10, 1.46)], sg, p, uv('hijau'))
            m.lathe('ornamen', [(.12, 1.46), (.03, 1.56), (.0, 1.66)], sg, p, EMAS)
    return m


def maqam(lod):
    """kap kristal 1,30 m × ⌀0,80 m di dalam kurungan kuningan bersegi delapan, di atas alas marmer berpelipit granit hijau"""
    m = Mesh(); O = V(0, 0, 0); n = 8; tr = math.pi / 8; G = uv('granit')
    base = [(1.12, 0), (1.12, .16), (1.02, .22), (1.02, .58), (1.08, .63), (1.08, .74), (.0, .74)] if lod < 2 else [(1.10, 0), (1.05, .74), (.0, .74)]
    m.lathe('marmer', base, n, O, (0, 0, 1, 1), turn=tr)
    if lod < 2: m.lathe('ornamen', [(1.035, .34), (1.035, .46)], n, O, G, turn=tr)
    R, y0, y1 = .66, .74, 2.28
    if lod == 2:
        m.lathe('ornamen', [(R, y0), (R, y1), (.62, 2.46), (.30, 2.86), (0, 3.05)], n, O, EMAS, turn=tr); return m
    m.lathe('ornamen', [(.76, y0), (.76, y0 + .08), (.70, y0 + .13), (.62, y0 + .13)], n, O, EMAS, turn=tr)
    m.lathe('ornamen', [(.62, y1 - .10), (.70, y1 - .10), (.78, y1), (.78, y1 + .07), (.66, y1 + .13)], n, O, EMAS, turn=tr)
    dome = [(.66, y1 + .13), (.68, 2.52), (.62, 2.68), (.48, 2.82), (.28, 2.92), (.08, 2.98), (.05, 3.04), (.09, 3.10), (.04, 3.17), (.02, 3.30), (0, 3.36)]
    m.lathe('ornamen', dome if lod == 0 else dome[::2], 16 if lod == 0 else 8, O, EMAS, turn=tr)
    for i in range(n):
        q = tr + i * math.pi / 4; p = V(math.cos(q) * R, 0, math.sin(q) * R)
        if lod == 0: m.lathe('ornamen', [(.05, y0 + .13), (.05, y0 + .22), (.03, y0 + .27), (.03, y1 - .24), (.05, y1 - .19), (.05, y1 - .10)], 6, p, EMAS)
        else: m.lathe('ornamen', [(.035, y0 + .13), (.035, y1 - .10)], 4, p, EMAS)
        # kisi: dua palang mendatar dan lengkung lancip di tiap muka
        nm = V(math.cos(q + tr), 0, math.sin(q + tr)); F = side_frame(nm, R * math.cos(tr)); hw = R * math.sin(tr)
        for y in (y0 + .42, y1 - .42) if lod == 0 else (): m.box('ornamen', F, -hw, hw, y - .012, y + .012, -.012, .012, EMAS, back=True)
        if lod == 0:
            for s in (-1, 1):
                pts = [(s * hw, y1 - .40), (s * hw * .82, y1 - .27), (s * hw * .45, y1 - .17), (0, y1 - .10)]
                for (ua, va), (ub, vb) in zip(pts, pts[1:]):
                    q4 = [F(ua, va, .01), F(ub, vb, .01), F(ub, vb + .03, .01), F(ua, va + .03, .01)]
                    m.quad('ornamen', q4 if s < 0 else q4[::-1], [((EMAS[0] + EMAS[2]) / 2, (EMAS[1] + EMAS[3]) / 2)] * 4)
    # batu maqam dalam bingkai perak, dengan dua cekungan telapak kaki
    m.lathe('ornamen', [(.36, y0), (.36, y0 + .08), (.30, y0 + .12), (.30, y0 + .46), (.33, y0 + .50), (.25, y0 + .50)], 4, O, PERAK, turn=math.pi / 4)
    x0, v0, x1, v1 = uv('batu_yamani')
    m.quad('ornamen', [V(-.18, y0 + .485, .18), V(.18, y0 + .485, .18), V(.18, y0 + .485, -.18), V(-.18, y0 + .485, -.18)], [(x0, v0), (x1, v0), (x1, (v0 + v1) / 2), (x0, (v0 + v1) / 2)])
    if lod == 0:
        for s in (-1, 1): m.lathe('ornamen', [(.052, .0), (.040, .004), (.0, .001)], 12, V(s * .075, y0 + .486, 0), uv('batu_hitam'), sy=2.3)
    glass = [(.40, y0 + .13), (.40, y0 + .95), (.36, y0 + 1.12), (.24, y0 + 1.25), (0, y0 + 1.30)]
    m.lathe('kaca', glass, 16 if lod == 0 else 8, O, (0, 0, 1, 1))
    return m


def lampu():
    """lampu hijau penanda awal tawaf di tepi mataf, sejajar sudut Hajar Aswad. Garis cokelat di lantai sengaja tidak dibuat:
    di Masjidil Haram garis itu sudah dihapus (docs/UKURAN.md)"""
    m = Mesh()
    for y0, y1, w, mat in ((0, .5, .34, 'marmer'), (.5, 3.5, .20, 'marmer'), (3.5, 4.5, .25, 'lampu_hijau'), (4.5, 4.62, .32, 'marmer')):
        m.box(mat, world_frame(V(TAWAF['lampu'], 0, 0)), -w, w, -w, w, y0, y1, (0, 0, 1, 1), back=True)
    return m


objs = [to_object(f'kaaba_lod{i}', kaaba(i), M) for i in range(3)] + [to_object(f'maqam_lod{i}', maqam(i), M) for i in range(3)] + [to_object('lampu_tawaf', lampu(), M)]
for o in objs: print('SEGITIGA', o.name, tris(o))
export(os.path.join(OUT, 'kaaba.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'kaaba.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'kaaba.glb')))

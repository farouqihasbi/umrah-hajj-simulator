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
from asetlib import Atlas, Mesh, UP, V, baca_rhino, export, pbr, save_set, side_frame, to_object, tris, world_frame
import kiswah
from kiswah import ATLAS, GD, GL, GM, K, LABEL, LAMP, LG, MEDALI, fill, garis, kotak, oval, sulur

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
ROLL = .22                                                   # lengkungan kain di tepi atap
RINGS = {'pintu': 11, 'tenggara': 14, 'barat_daya': 16}     # 41 gelang pengikat kain di syadzarwan (docs/UKURAN.md)
GAP = 1.5                                                   # setengah lebar bagian tanpa syadzarwan di bawah pintu
BUKA = (1.86, 1.31)                                         # setengah lebar kain yang tersingkap di bawah pintu: di bawah dan di ambang
CURT = dict(w=3.2, lift=.34, out=.40, gap=.57, apex=1.03)     # tirai pintu: lebar, jarak tepi bawah dari ambang, tonjolan di depan pintu, belahan bawah
# belahan tirai pada teksturnya: tinggi puncak (dari atas, 0..1) dan setengah lebar di tepi bawah (0..1)
SLIT_V = (BELT[0] - .02 - (DOOR['y'] + DOOR['h'] * CURT['apex'])) / (BELT[0] - .02 - DOOR['y'] - CURT['lift'])
SLIT_W = CURT['gap'] / CURT['w']
RH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../rhino/out/interior_ka_')   # modul NURBS dari tools/rhino/interior.py (jenis 39 sampai 41)
# susunan di dinding pintu, meter dari sudut Hajar Aswad (diukur dari foto 2020, docs/UKURAN.md): dua medali di kiri-kanan tirai, panel panjang, medali
PINTU = dict(medali=(.82, 4.90, 10.73), panel=(5.42, 10.25))
SUDUT = (6.97, 5.90, 4.86, 3.82, 2.81)                      # tinggi lima medali di rusuk Hajar Aswad

# ---------------------------------------------------------------- tekstur
A = Atlas(1024); KIS = kiswah.simpan(OUT, SLIT_V, SLIT_W); ATLAS[:] = [A]      # A: pintu, batu, logam; KIS: tiga gambar sulaman kiswah (kiswah.py)
for n, *q in (('pintu', 0, 0, 420, 780), ('batu_dinding', 430, 0, 400, 250), ('batu_hitam', 860, 0, 160, 160), ('batu_yamani', 860, 170, 160, 330), ('kerawang', 430, 260, 256, 64), ('kisi_emas', 430, 334, 150, 210),
              ('sayap', 590, 334, 260, 94)): A.region(n, *q)
for i, n in enumerate(('emas', 'perak', 'emas_tua', 'emas_muda', 'granit', 'hitam', 'basal', 'cokelat')): A.region(n, i * 72, 800, 64, 64)
uv = lambda n: next(a for a in KIS + (A,) if n in a.at).uv(n)
bk = lambda n: 'kaligrafi' + next(q for q, a in zip(('', '2', '3'), KIS) if n in a.at)      # bahan bidang kaligrafi: satu untuk tiap gambar


def star(n, cx, cy, r, w, k=.54, pts=8):
    _, _, W, HH = A.at[n]
    p = A.pen(n)([(cx + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k) / W, cy + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k) / HH) for i in range(pts * 2 + 2)])
    A.line(p, w, GD, 150, 100, LG); A.line(p, w * .62, GL, 215, 75, LG)


for n, c, r, m in (('emas', GM, 75, LG), ('perak', (222, 225, 229), 60, 190), ('emas_tua', (150, 108, 34), 95, LG), ('emas_muda', (236, 208, 142), 62, LG), ('granit', (38, 56, 48), 60, 0), ('hitam', K, 185, 0),
                   ('basal', (62, 65, 66), 150, 0), ('cokelat', (112, 58, 42), 110, 0)): fill(n, c, 128, r, m)
# batu dinding (4,0 × 2,5 m) yang terlihat di bukaan kain: lapis-lapis batu gelap dengan nat terang
rs = np.random.default_rng(11); fill('batu_dinding', (56, 58, 58), 120, 165, 0); NAT = (166, 146, 108)
for j in range(6):
    x = -rs.uniform(0, .12)
    while x < 1:
        wd = rs.uniform(.13, .27); v = int(rs.uniform(44, 66)); x0, x1 = max(0, x), min(1, x + wd)
        A.poly(A.pen('batu_dinding')([(x0, j / 6), (x1, j / 6), (x1, (j + 1) / 6), (x0, (j + 1) / 6)]), (v, v + 3, v + 2), v + 90, 165, 0)
        for _ in range(26):                                 # bintik kasar batu
            a, b_ = rs.uniform(x0, x1), rs.uniform(j / 6, (j + 1) / 6); q = int(rs.uniform(-9, 10)); A.line(A.pen('batu_dinding')([(a, b_), (a + .004, b_)]), 1.2, (v + q, v + q + 3, v + q + 2), v + 90 + q * 3, 165, 0)
        A.line(A.pen('batu_dinding')([(x1, j / 6), (x1, (j + 1) / 6)]), 3, NAT, 70, 190, 0); x += wd
    A.line(A.pen('batu_dinding')([(0, j / 6), (1, j / 6)]), 3, NAT, 70, 190, 0)

# daun pintu: bingkai bersulur, lalu tiap daun berisi panel dan dua lingkaran besar (hiasan geometris)
EP = ((150, 108, 38), (232, 188, 92), (255, 232, 160))
fill('pintu', (208, 160, 66), 120, 82, LG); sulur('pintu', (.0, .0, 1, 1), 26, 2.6, EP)
for s_ in (0, 1):
    x0, x1 = .075 + s_ * .44, .485 + s_ * .44; cx = (x0 + x1) / 2
    for y0, y1, isi in ((.030, .165, 's'), (.185, .465, 'o'), (.485, .565, 'p'), (.585, .800, 'o'), (.820, .970, 's')):
        q = kotak(x0, y0, x1, y1); A.poly(A.pen('pintu')(q), (222, 176, 78), 160, 78, LG)
        if isi == 's': sulur('pintu', (x0 + .02, y0 + .012, x1 - .02, y1 - .012), 34, 4, EP)
        if isi == 'o':
            r = min(76, (y1 - y0) * 780 / 2 - 10); cy = (y0 + y1) / 2; sulur('pintu', (x0 + .01, y0 + .006, x1 - .01, y1 - .006), 26, 2.4, EP)
            A.poly(A.pen('pintu')(oval(cx, cy, r / 420, r / 780)), (212, 164, 68), 135, 80, LG)
            for k, w in ((1, 6), (.80, 3)): e = oval(cx, cy, r * k / 420, r * k / 780); garis('pintu', e + e[:2], w, (GD, GL, GL))
            for k, w in ((.74, 4), (.44, 3.4), (.2, 3)): star('pintu', cx, cy, r * k, w)
        garis('pintu', q + q[:2], 7, (GD, GD, GL))
A.line(A.pen('pintu')([(.5, 0), (.5, 1)]), 6, (66, 45, 12), 10, 160, 200)
q = kotak(.012, .008, .988, .992); garis('pintu', q + q[:2], 8, (GD, GM, GL))
# ukiran kurungan Maqam, kisi gerbang Hijir, dan hiasan bersayap di pangkal Mizab
fill('kerawang', (92, 60, 20), 60, 130, LG); sulur('kerawang', (0, .10, 1, .90), 26, 3.6, EP)
for y in (.05, .95): garis('kerawang', [(0, y), (1, y)], 5, EP)
fill('kisi_emas', (120, 84, 30), 60, 130, LG)
for j in range(7):
    for i in range(5): star('kisi_emas', (i + .5) / 5, (j + .5) / 7, 15.5, 2.6, .62)
fill('sayap', (176, 128, 46), 110, 95, LG); sulur('sayap', (0, 0, 1, 1), 32, 5, EP)

rng = np.random.default_rng(3)
fill('batu_hitam', (9, 8, 8), 60, 95, 0)                    # damar gelap dengan delapan pecahan batu
for i in range(8):
    a = i * 2.4; r = .08 + .24 * (i / 7) ** .7; c = (.5 + math.cos(a) * r, .5 + math.sin(a) * r)
    A.poly(A.pen('batu_hitam')([(c[0] + math.cos(t) * q, c[1] + math.sin(t) * q) for t, q in zip(np.linspace(0, 5.4, 7), rng.uniform(.05, .10, 7))]), (30, 19, 15), 170, 60, 0)
fill('batu_yamani', (92, 88, 80), 120, 150, 0)
for i in range(420):
    x, y = rng.uniform(0, 1, 2); s = rng.uniform(.01, .05); g = int(rng.uniform(66, 122))
    A.poly(A.pen('batu_yamani')([(min(1, max(0, x + math.cos(t) * s)), min(1, max(0, y + math.sin(t) * s * .5))) for t in np.linspace(0, 5.3, 6)]), (g, int(g * .95), int(g * .87)), g + 20, 150, 0)
atlas = A.bake(OUT, 'atlas_kaaba', 2.2)

# kain: tenunan jacquard satu warna yang terlihat dari kilapnya, berulang tiap 1 m (512 px)
n = 512; yy, xx = np.mgrid[0:n, 0:n] / n
zig = np.abs((xx * 2) % 1 - .5) * .5; band = ((yy + zig) * 2) % 1
soft = lambda a, lo, hi: np.clip((a - lo) / (hi - lo), 0, 1)
motif = soft(band, .02, .06) * (1 - soft(band, .40, .44))
dia = np.abs((xx * 8) % 1 - .5) + np.abs(((yy + zig) * 8) % 1 - .5); motif = np.maximum(motif * .8, (dia < .27) * (band > .5) * .9)
thread = .5 + .5 * np.sin(2 * np.pi * (xx + yy) * 64)
seam = np.exp(-(np.minimum(xx, 1 - xx) / .006) ** 2)
lipat = np.exp(-(np.minimum(yy, 1 - yy) / .004) ** 2)       # jahitan mendatar antarlembar
base = 26 + motif * 17 + thread * 2 - seam * 9 - lipat * 8
kain = save_set(OUT, 'kain', np.dstack([base, base * 1.02, base * 1.12]), motif * .32 + thread * .10 - seam * .8 - lipat * .8, 205 - motif * 45, np.zeros_like(xx), 1.6, wrap=True)

M = {
    'kain': pbr('kain', kain), 'ornamen': pbr('ornamen', atlas), **{n: pbr(n, None, (.05, .04, .02), .55, extras={'status': LABEL}) for n in ('kaligrafi', 'kaligrafi2', 'kaligrafi3')},      # gambarnya dipasang di permainan (render/Kaaba.tsx)
    'marmer': pbr('marmer', color=(.86, .84, .79), rough=.3), 'kaca': pbr('kaca', color=(.80, .90, .92), rough=.06, alpha=.22),
    'lampu_hijau': pbr('lampu_hijau', color=(.02, .5, .12), rough=.4, emit=(.02, .5, .12)),
}
EMAS, TUA, PERAK, TEPI = uv('emas'), uv('emas_tua'), uv('perak'), uv('tepi')
NX, NZ = V(1, 0, 0), V(0, 0, 1)


def edge_frame(p, q):
    """bingkai sisi dari sudut kiri p ke sudut kanan q (dilihat dari luar): u sepanjang dinding dari tengahnya, v ke atas, d ke luar"""
    a, b = V(p[0], 0, p[1]), V(q[0], 0, q[1]); r = (b - a).normalized(); n = r.cross(UP); mid = (a + b) / 2
    F = lambda u, v, d: mid + r * u + UP * v + n * d
    return F, n, (b - a).length


def gabung(m, q, f, pilih=lambda c: True):
    """salin muka-muka q ke m dengan tiap titik dipindahkan f; pilih(titik tengah muka) menyaring muka"""
    for mat, idx, uvs in q.f:
        P = [q.v[i] for i in idx]
        if pilih(sum(P, V(0, 0, 0)) / len(P)): m.quad(mat, [f(p) for p in P], uvs)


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


def papan(m, F, nama, u0, u1, v0, v1, d0, d1): m.box(bk(nama), F, u0, u1, v0, v1, d0, d1, uv(nama), uv('tepi' + bk(nama)[9:]))      # bidang kaligrafi bertepi emas


def qindil(m, F, u, y, lod, nama, w=.50, h=.72, d=.115, sisi=0):
    """medali berbentuk lampu gantung berpusat di (u, y); nama = bidang kaligrafinya. sisi = 1 atau -1: hanya separuh kanan atau kirinya, untuk medali yang membungkus rusuk dinding"""
    x0, v0, x1, v1 = uv(nama); P = lambda a, b: F(u + a * w, y + (b - .5) * h, d); T = lambda a, b: (x0 + (x1 - x0) * (a + .5), v0 + (v1 - v0) * b)
    pts = [(0, 0), (.5, .5), (0, 1), (-.5, .5)] if lod else LAMP + [(-a, b) for a, b in reversed(LAMP[1:-1])]
    if sisi:
        P = lambda a, b: F(u + a * w - (sisi * d if a == 0 else 0), y + (b - .5) * h, d); pts = [(a, b) for a, b in pts if a * sisi >= 0]
        if sisi < 0: pts = pts[-1:] + pts[:-1]               # urutannya tetap satu lingkaran dari bawah ke atas
        pts = sorted(pts, key=lambda q: q[1], reverse=sisi < 0)
    for (a0, b0), (a1, b1) in zip(pts, pts[1:] + ([] if sisi else pts[:1])): m.quad('kaligrafi', [P(0, .5), P(a0, b0), P(a1, b1)], [T(0, .5), T(a0, b0), T(a1, b1)])


def row(m, F, lod, sisi, items, lo, hi, y):
    """deret medali ('q') dan panel panjang ('p') berjarak sama di antara lo dan hi, di bawah hizam; panel paling kanan dibaca lebih dulu"""
    nama = {'q': iter(MEDALI), 'p': iter((f'panel_{sisi}_2', f'panel_{sisi}_1'))}
    W = {'q': .50, 'p': 2.1}; g = (hi - lo - sum(W[i] for i in items)) / (len(items) + 1); u = lo + g
    for i in items:
        c = u + W[i] / 2
        n = next(nama[i])
        if i == 'q': qindil(m, F, c, y - .40, lod, n)
        else: papan(m, F, n, c - W['p'] / 2, c + W['p'] / 2, y - .76, y - .04, .02, .11)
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
        nu, nv, na = ((96, 12, 4), (26, 4, 2), (1, 1, 0))[lod]; yt = top - (ROLL if na else 0)
        # titik bawah lebih rapat karena lipatan paling dalam ada di sana; di atas, kain membulat ke dalam (ins = jarak dari muka dinding)
        rows = [(Y0 + (yt - Y0) * (k / nv) ** 1.5, 0.0, 0.0) for k in range(nv + 1)] + [(yt + ROLL * math.sin(q), ROLL * (1 - math.cos(q)), ROLL * q) for q in (math.pi / 2 * k / na for k in range(1, na + 1))]
        def kain(u, v):
            y, ins, _ = rows[round(v * (len(rows) - 1))]; x = (u - .5) * w
            return F((u - .5) * (w - 2 * ins), y, (cloth(x, min(y, yt), w, seed) * (1 - ins / ROLL) if lod < 2 else 0) - ins)
        m.grid('kain', nu, len(rows) - 1, kain, lambda u, v: ((u - .5) * w, (lambda r: r[0] if not r[2] else yt + r[2])(rows[round(v * (len(rows) - 1))])))
        # hizam: dua lembar per sisi, yang kanan dibaca lebih dulu
        for k, n in ((0, 2), (1, 1)): papan(m, F, f'hizam_{name}_{n}', -w / 2 - .10 + (w + .2) * k / 2, -w / 2 - .10 + (w + .2) * (k + 1) / 2, *BELT, .02, .125)
        if lod < 2:                                         # di bawah hizam: persegi di sudut, lalu medali lampu dan panel panjang berselang-seling
            y = BELT[0] - .24; R = uv('persegi'); xm = (R[0] + R[2]) / 2
            for sd in (-1, 1): m.box('kaligrafi', F, *sorted((sd * (w / 2 - .40), sd * (w / 2 + .11))), y - .80, y, .02, .11, (R[0], R[1], xm, R[3]) if sd > 0 else (xm, R[1], R[2], R[3]), TEPI)      # persegi membungkus rusuk dinding
            if name == 'pintu':
                for c, n in zip(PINTU['medali'], MEDALI): qindil(m, F, c - w / 2, y - .40, lod, n)
                papan(m, F, 'panjang', PINTU['panel'][0] - w / 2, PINTU['panel'][1] - w / 2, y - .78, y - .02, .02, .11)
            else: row(m, F, lod, name, 'qpqpq', -w / 2 + .40, w / 2 - .40, y)
            for sd in {'pintu': (1,), 'tenggara': (-1,)}.get(name, ()):                                 # lima medali membungkus rusuk Hajar Aswad
                for yy_ in SUDUT: qindil(m, F, -sd * w / 2, yy_, lod, 'q_akbar', w=.44, d=.075, sisi=sd)
        # tepi atap berlapis kain
        P = PARAPET; a = w / 2
        r0 = ROLL if na else 0
        m.quad('kain', [F(-a + r0, top, -r0), F(a - r0, top, -r0), F(a - .45, top, -.45), F(-a + .45, top, -.45)], [(-a + r0, 0), (a - r0, 0), (a - .45, .45), (-a + .45, .45)])
        m.quad('marmer', [F(a - .45, top - P, -.45), F(-a + .45, top - P, -.45), F(-a + .45, top, -.45), F(a - .45, top, -.45)])
        if lod < 2:                                         # lapisan putih di tepi atap: pita menerus, di tingkat terhalus berlekuk-lekuk
            e = .38 if lod == 0 else .20
            m.quad('marmer', [F(-a + e, top + .012, -e), F(a - e, top + .012, -e), F(a - .45, top + .012, -.45), F(-a + .45, top + .012, -.45)])
        if lod == 0:
            nsc = int((w - 1.0) / .42); pitch = (w - 1.0) / nsc
            for k in range(nsc):                             # gelembung putih yang tampak dari bawah di atas tepi hitam
                us = -a + .5 + (k + .5) * pitch
                m.quad('marmer', [F(us + pitch * .5 * math.cos(q), top + .16 * math.sin(q) ** .7, -.40 - .05 * math.sin(q)) for q in np.linspace(0, math.pi, 7)])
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
    if lod < 2:                                             # tutup tangga atap yang rendah di sudut utara, seperti pada foto udara
        m.box('marmer', world_frame(V(_N[0] - 1.95, 0, _N[1] + 1.35)), -1.45, 1.45, -.80, .80, top - PARAPET, top + .10, (0, 0, 1, 1))

    # pintu dan sitarah
    F, NP, wp = FRAME['pintu']; w, y, h = DOOR['w'], DOOR['y'], DOOR['h']; u = UC
    # tirai pintu: tergantung dari bawah hizam, menonjol di depan pintu, dan terbelah di tengah bagian bawahnya sehingga pintu terlihat di celahnya
    cw, cy0, cy1, ya, S_ = CURT['w'], y + CURT['lift'], BELT[0] - .02, y + h * CURT['apex'], uv('sitarah')
    if lod == 2: m.box('kaligrafi', F, u - cw / 2, u + cw / 2, cy0, cy1, .02, CURT['out'], S_, TEPI)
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
        # kain tersingkap di bawah pintu: dinding batu berbentuk trapesium, dengan lipatan kain di kedua tepinya
        S2 = uv('batu_dinding'); st2 = lambda x_, y_: (S2[0] + (S2[2] - S2[0]) * (.5 + x_ / 4.0), S2[1] + (S2[3] - S2[1]) * y_ / 2.5); yb_, yt_ = .0, y - .34
        q4 = [(-BUKA[0], yb_), (BUKA[0], yb_), (BUKA[1], yt_ + .3), (-BUKA[1], yt_ + .3)]; m.quad('ornamen', [F(u + a_, b_, .15) for a_, b_ in q4], [st2(*p_) for p_ in q4])
        for sd in (-1, 1):
            e = lambda t_, o_, d_: F(u + sd * (BUKA[0] + (BUKA[1] - BUKA[0]) * t_ + o_), yb_ + .30 * (1 - t_) + (yt_ + .3 - yb_ - .30 * (1 - t_)) * t_, d_)
            for (o0, d0), (o1, d1) in zip(((-.05, .14), (-.01, .22), (.09, .21), (.24, .06)), ((-.01, .22), (.09, .21), (.24, .06))):
                p4 = [e(0, o0, d0), e(0, o1, d1), e(1, o1, d1), e(1, o0, d0)]; m.quad('kain', p4 if sd > 0 else p4[::-1], [(o0, 0), (o1, 0), (o1, 2), (o0, 2)] if sd > 0 else [(o0, 2), (o1, 2), (o1, 0), (o0, 0)])
    m.box('ornamen', F, u - w / 2 - .22, u + w / 2 + .22, y - .16, y + h + .22, .02, .22, TUA)
    m.box('ornamen', F, u - w / 2, u + w / 2, y, y + h, .10, .27, uv('pintu'), TUA)
    if lod < 2:
        m.box('ornamen', F, u - w / 2 - .30, u + w / 2 + .30, y - .34, y - .16, 0, .32, uv('basal'))
        # delapan potong marmer cokelat di syadzarwan, di kanan pintu
        for k in range(8):
            c0, e0 = PINTU['panel'][0] - .42 - wp / 2 + (k % 4) * .17, k // 4; ta, tb = .06 + e0 * .46, .46 + e0 * .46; L_ = lambda t_: (.10 + .30 * t_, .52 - .40 * t_)
            m.quad('ornamen', [F(c0 + .01, L_(ta)[0] + .008, L_(ta)[1] + .008), F(c0 + .15, L_(ta)[0] + .008, L_(ta)[1] + .008), F(c0 + .15, L_(tb)[0] + .008, L_(tb)[1] + .008), F(c0 + .01, L_(tb)[0] + .008, L_(tb)[1] + .008)], [MID(uv('cokelat'))] * 4)
        m.box('kaligrafi', F, u - w / 2 + .1, u + w / 2 - .1, y + h * .470, y + h * .500, .27, .285, uv('plat'), TEPI)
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
        sx0, sv0, sx1, sv1 = uv('batu_dinding'); st = lambda a_, b_: (sx0 + (sx1 - sx0) * (a_ + .10) / 4.0, sv0 + (sv1 - sv0) * b_ / 2.5)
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
        sy = [(0, -.52), (.05, -.43), (.15, -.38), (.21, -.27), (.36, -.24), (.45, -.13), (.66, -.12), (.72, .02), (.40, .05), (.13, .10)]; Rw = uv('sayap')      # hiasan bersayap di pangkalnya
        for sd in (-1, 1):
            for (a0_, b0_), (a1_, b1_) in zip(sy, sy[1:]):
                p3 = [(0, .10), (a0_, b0_), (a1_, b1_)]; p3 = p3 if sd > 0 else p3[::-1]
                m.quad('ornamen', [F(sd * a_, yb + b_, .10) for a_, b_ in p3], [(Rw[0] + (Rw[2] - Rw[0]) * (.5 + sd * a_ / 1.5), Rw[1] + (Rw[3] - Rw[1]) * (b_ + .55) / .7) for a_, b_ in p3])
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
    m.quad('marmer', fl)
    if lod < 2:                                             # pelipit granit hijau di kaki dinding dalam
        g = uv('granit'); g = ((g[0] + g[2]) / 2, (g[1] + g[3]) / 2)
        m.grid('ornamen', ns, 1, lambda u_, v_: V(math.cos(math.pi * u_) * (a - k - .28 * v_), .05, hz - math.sin(math.pi * u_) * (b - k - .28 * v_)), lambda u_, v_: g)
    lentera = baca_rhino(RH + 'lentera.json', lod, uv)
    for sd in (-1, 0, 1):                                   # tiga lentera: di kedua ujung dan di puncak lengkung
        p = V(sd * a, hh, hz - .45) if sd else V(0, hh, hz - b); gabung(m, lentera, lambda c: c + p)
    if lod < 2:                                             # gerbang rendah di kedua celah, daunnya terbuka ke dalam: satu merapat ke dinding Ka'bah, satu ke dinding Hijir
        daun, L_ = baca_rhino(RH + 'gerbang.json', lod, uv), HIJR['gap'] / 2 - .02
        for sd in (-1, 1):
            gabung(m, daun, lambda c: V(sd * (4.30 - L_ + c.x), c.y, -SZ / 2 - .52 + sd * c.z), lambda c: c.x > 0)
            gabung(m, daun, lambda c: V(sd * 4.08 - c.z, c.y, hz - .06 - L_ + c.x), lambda c: c.x > 0)
    return m


def maqam(lod):
    """kap kristal 1,30 m × ⌀0,80 m di dalam kurungan kuningan bersegi delapan, di atas alas marmer berpelipit granit hijau"""
    m = Mesh(); O = V(0, 0, 0); n = 8; tr = math.pi / 8; G = uv('granit')
    base = [(1.12, 0), (1.12, .16), (1.02, .22), (1.02, .58), (1.08, .63), (1.08, .74), (.0, .74)] if lod < 2 else [(1.10, 0), (1.05, .74), (.0, .74)]
    m.lathe('marmer', base, n, O, (0, 0, 1, 1), turn=tr)
    if lod < 2: m.lathe('ornamen', [(1.035, .34), (1.035, .46)], n, O, G, turn=tr)
    y0 = .74; gabung(m, baca_rhino(RH + 'maqam.json', lod, uv), lambda c: c)
    if lod == 2: return m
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

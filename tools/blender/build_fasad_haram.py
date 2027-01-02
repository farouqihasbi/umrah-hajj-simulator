# Fasad luar Masjidil Haram bergaya Perluasan Raja Fahd, setinggi penuh 21 m, dan portal gerbang tiga lengkung.
#
#   python tools/blender/build_fasad_haram.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin fasad_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/fasad_haram.glb --ringkas
#
# Bentuk dan warnanya dilihat dari foto (docs/RISET-FASAD.md); semua gambar dan mesh dibuat di sini, tidak ada piksel foto yang dipakai. Ukurannya PERKIRAAN dari foto.
# Medali di dinding dan bidang di atas pintu aslinya bertulisan: di sini kosong (aturan proyek: kaligrafi hanya dari berkas yang sudah diperiksa).
# Sumbu modul: x sepanjang dinding (tengah = 0), y ke atas, +z ke luar; bidang dinding di z = 0.
# Tingkat detail: 0 = lengkap; 1 dan 2 = bidang bergambar (`fasad_jauh`) hasil potret tegak lurus tingkat 0, ditambah badan yang menonjol.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw
from asetlib import Mesh, Petak, V, baca_rhino, export, pbr, to_object, tris

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---------------------------------------------------------------- ukuran (m)
H = 21.0
ALAS, PITA, POT, FRIS, MEDALI, GIGI, PUNCAK = .75, (2.45, 3.4), 4.5, (14.4, 16.0), 17.45, (18.6, 19.1), 20.45
LEBAR = {'fs_polos': 3.0, 'fs_jendela': 5.6, 'fs_masyrabiyah': 9.0, 'fs_pintu': 4.5, 'fs_mezanin': 4.0}
# modul penyambung: digambar dari jauh memakai potret `fs_polos`
SAMBUNG = {'fs_lajur': 1.0, 'fs_atas': 3.0, 'fs_jembatan': 4.0, 'fs_ajyad': 14.0}; BUKA_ATAS, JEMBATAN = 9.3, (9.9, 15.75)
# Bab Ajyad: tiga pintu di lantai atas (setengah lebar bukaan, tebal tiang di antaranya, lantai, ambang)
AJYAD = {'half': 5.7, 'tiang': .6, 'y0': 10.5, 'y1': 14.2}
PINTU_H, PINTU_W = 4.2, 1.4
# muka = muka pilar, tepi = batas bidang belah ketupat dan pilar, blok = setengah lebar blok puncak, sayap .. bahu_sayap = badan bawah menara di samping pilar
GERBANG = {'half': 7.0, 'pier': 5.0, 'h': 30.0, 'muka': 3.5, 'dinding': -1.9, 'tiang': 2.35, 'pintu': 5.2, 'puncak': 14.0, 'tepi': 8.85, 'blok': 10.7, 'sayap': 16.7, 'muka_sayap': 2.2, 'bahu_sayap': 24.4}

# ---------------------------------------------------------------- atlas dekat
A = Petak(1024)
for n, *r in (('marmer', 0, 0, 400, 560), ('lozenge', 404, 0, 200, 200), ('kisi', 608, 0, 200, 200), ('kisi_halus', 812, 0, 208, 200), ('ukir', 404, 204, 200, 200), ('fris', 608, 204, 412, 146), ('pita', 608, 354, 412, 100),
              ('genting', 404, 408, 200, 150), ('sisik', 608, 458, 200, 200), ('gelap_pintu', 812, 458, 208, 200), ('granit', 0, 564, 200, 90), ('krem', 204, 564, 196, 90), ('putih', 404, 562, 96, 96), ('emas', 504, 562, 100, 96),
              ('hijau', 0, 658, 96, 60), ('kelabu', 100, 658, 96, 60), ('tua', 200, 658, 96, 60), ('bousir_krem', 300, 662, 100, 96), ('bousir_emas', 404, 662, 100, 96), ('gigi', 508, 662, 300, 60), ('medali', 812, 662, 208, 208), ('muqarnas', 0, 762, 400, 120),
              ('kayu', 404, 762, 200, 200), ('hitam', 608, 726, 96, 60), ('tembaga', 708, 726, 100, 60), ('plafon', 608, 790, 200, 200), ('kaki', 0, 886, 400, 60), ('panel', 812, 876, 200, 140), ('corbel', 0, 952, 400, 66), ('kisi_hijau', 404, 966, 200, 52), ('sabuk', 0, 723, 296, 35)): A.region(n, *r)
rng = np.random.default_rng(11)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def isi(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; A.poly(px(n, [(-2, -2), (w + 2, -2), (w + 2, hh + 2), (-2, hh + 2)]), col, h, r, m)
def poli(n, pts, col, h=128, r=110, m=0): A.poly(px(n, pts), col, h, r, m)
def kotak(n, x0, y0, x1, y1, *a): poli(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], *a)
def garis(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
def lingkar(n, cx, cy, r, *a, k=20): poli(n, [(cx + math.cos(i * math.tau / k) * r, cy + math.sin(i * math.tau / k) * r) for i in range(k)], *a)
def cincin(n, cx, cy, r, w, *a, k=24): garis(n, [(cx + math.cos(i * math.tau / k) * r, cy + math.sin(i * math.tau / k) * r) for i in range(k + 1)], w, *a)


PU, KR, EM, EMT, HJ, KL, TU = (244, 241, 232), (224, 214, 190), (206, 166, 88), (150, 112, 48), (30, 92, 62), (162, 168, 176), (92, 100, 114)
for n, c, r, m in (('putih', PU, 110, 0), ('emas', (196, 150, 66), 75, 170), ('hijau', HJ, 110, 0), ('kelabu', KL, 95, 0), ('tua', TU, 85, 0), ('hitam', (30, 26, 22), 150, 0), ('krem', KR, 105, 0)): isi(n, c, 128, r, m)
# marmer abu-abu berurat kuat: lempeng 1 × 0,93 m yang arah urat dan terangnya berbeda-beda (petak ini mewakili 4 × 5,6 m). Dibuat dari derau acak sendiri; coraknya dilihat dari foto F1 dan render F11,
# warnanya di antara keduanya: abu-abu alami di foto, kebiruan di render
def derau(x, y, benih):
    """derau halus -1..1 di titik (x, y) dari kisi acak 64 × 64"""
    T = np.random.default_rng(benih).uniform(-1, 1, (64, 64)); xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - xi, y - yi; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); q = lambda a, b: T[(yi + b) % 64, (xi + a) % 64]
    return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v
def lembar_marmer(lebar, tinggi, kolom=4, baris=6):
    """gambar RGB marmer: urat gelap dan terang memanjang searah `a` di tiap lempeng"""
    Y, X = np.mgrid[0:tinggi, 0:lebar].astype(float); X *= 4.0 / lebar; Y *= 5.6 / tinggi; C = np.zeros((tinggi, lebar, 3)); acak = np.random.default_rng(23); lw, lh = 4.0 / kolom, 5.6 / baris
    gelap, sedang, terang = (np.array(c, float) for c in ((94, 101, 113), (149, 155, 164), (226, 228, 231)))
    for i in range(kolom):
        for j in range(baris):
            g = (X >= i * lw) & (X < (i + 1) * lw) & (Y >= j * lh) & (Y < (j + 1) * lh); a = acak.uniform(.45, 1.05) * (1 if (i + j) % 2 else -1) + acak.uniform(-.2, .2); ox, oy = acak.uniform(0, 60, 2); x, y = X[g] + ox, Y[g] + oy; b = int(acak.integers(1 << 30))
            u, v = x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a); v = v + .07 * derau(u * 1.7, v * 1.7, b) + .035 * derau(u * 7, v * 7, b + 1); u = u + .12 * derau(u * 5, v * 16, b + 7)
            # bidang besar, serat memanjang, lalu bintik pecah; serat putih dan hitam tidak menerus
            n = .75 * derau(u * 1.6, v * 4.2, b + 2) + .55 * derau(u * 3.2, v * 15, b + 3) + .4 * derau(u * 8, v * 34, b + 4) + .22 * derau(u * 26, v * 40, b + 8)
            putih = np.clip(derau(u * 2.4, v * 11, b + 5) * 2.6 - .75, 0, 1) * np.clip(derau(u * 9, v * 26, b + 9) * 2 + .7, 0, 1); hitam = np.clip(derau(u * 2.6, v * 13, b + 6) * 2.6 - .8, 0, 1) * np.clip(derau(u * 10, v * 30, b + 10) * 2 + .6, 0, 1)
            t = np.clip(n * .95 + acak.uniform(-.3, .3), -1, 1)[:, None]; c = np.where(t < 0, sedang + (gelap - sedang) * -t, sedang + (terang - sedang) * t); c += (terang - c) * (putih * .75)[:, None]; c += (gelap * .85 - c) * (hitam * .65)[:, None]; C[g] = c
    # nat tipis di antara lempeng
    nat = (np.abs((X + lw / 2) % lw - lw / 2) < .006) | (np.abs((Y + lh / 2) % lh - lh / 2) < .006); C[nat] *= .72
    return Image.fromarray(np.clip(C, 0, 255).astype(np.uint8), 'RGB')
isi('marmer', (150, 157, 167), 128, 70); _l = A.lembar['marmer'][0][0]; _l.paste(lembar_marmer(*_l.size), (0, 0))
for q in range(5): garis('marmer', [(q * 100, 0), (q * 100, 560)], 1.1, (112, 118, 127), 96, 120)
for j in range(7): garis('marmer', [(0, j * 560 / 6), (400, j * 560 / 6)], 1.1, (112, 118, 127), 96, 120)
isi('granit', (46, 49, 55), 128, 60)
for _ in range(420): x, y = rng.uniform(0, 200), rng.uniform(0, 90); garis('granit', [(x, y), (x + 1.4, y + 1)], 1, [(70, 74, 82), (30, 32, 36)][rng.integers(2)], 128, 60)
# belah ketupat putih dengan kuncup (bidang di atas jendela)
isi('lozenge', (212, 205, 190), 90, 120)
for k in range(-9, 18):
    for e in (1, -1):
        garis('lozenge', [(k * 25 + 12.5, -2), (k * 25 + 12.5 + e * 204, 202)], 5, (176, 168, 152), 70, 125) if k % 2 == 0 else None
        garis('lozenge', [(k * 25 + 12.5, -2), (k * 25 + 12.5 + e * 204, 202)], 3, PU, 190, 110) if k % 2 == 0 else None
for j in range(-1, 10):
    for i in range(-1, 10):
        if (i + j) % 2 == 0: x, y = i * 25 + 12.5, j * 25 + 25; lingkar('lozenge', x + .8, y + 1, 7.6, (172, 163, 146), 90, 125); lingkar('lozenge', x, y, 6.6, PU, 190, 110); lingkar('lozenge', x - .8, y - 1, 3.8, (252, 250, 244), 235, 105)
# kisi emas berpaku di atas dasar gelap (jendela besar), dan kisi rapat (masyrabiyah)
isi('kisi', (52, 38, 18), 60, 150)
for j in range(9):
    for i in range(9):
        x, y = i * 25, j * 25; cincin('kisi', x, y, 10.5, 3.4, (150, 108, 40), 150, 80, 190, k=6)
        garis('kisi', [(x + 9, y), (x + 16, y)], 3, (150, 108, 40), 150, 80, 190); garis('kisi', [(x, y + 9), (x, y + 16)], 3, (150, 108, 40), 150, 80, 190)
for j in range(8):
    for i in range(8): lingkar('kisi', i * 25 + 12.5, j * 25 + 12.5, 5.4, (232, 188, 92), 235, 60, 210, k=10)
isi('kisi_halus', (86, 64, 32), 70, 150)
for k in range(-16, 34):
    for s in (1, -1): garis('kisi_halus', [(k * 13, 0), (k * 13 + s * 200, 200)], 3.2, (190, 152, 80), 170, 85, 170)
# ukiran putih bersulur
isi('ukir', (222, 215, 200), 100, 120)
for j in range(5):
    for i in range(5):
        x, y = i * 40 + 20, j * 40 + 20
        for q in range(4): a = q * math.pi / 2 + math.pi / 4; cincin('ukir', x + math.cos(a) * 11, y + math.sin(a) * 11, 8, 2.6, PU, 190, 110, k=12)
        lingkar('ukir', x, y, 5, PU, 220, 110, k=10)
for k in range(6): garis('ukir', [(k * 40, 0), (k * 40, 200)], 3, PU, 200, 110); garis('ukir', [(0, k * 40), (200, k * 40)], 3, PU, 200, 110)
# fris atas: tunas emas di atas putih di antara dua lis hijau
isi('fris', (236, 231, 216), 110, 115)
P = 412 / 4
for i in range(-1, 5):
    for s in (0, 1):
        cx, base, d = i * P + s * P / 2, (118 if s == 0 else 28), (-1 if s == 0 else 1)
        for w, c, h in ((7, (188, 150, 78), 170), (3, (240, 224, 180), 200)):
            for q in (1, -1):
                garis('fris', [(cx + q * 24 * math.sin(t * math.pi) * (1 - .35 * t), base + d * 74 * t) for t in np.linspace(0, 1, 11)], w, c, h, 90, 60)
                garis('fris', [(cx + q * (24 + 13 * math.sin(t * 4.2)), base + d * (30 + 22 * math.cos(t * 4.2))) for t in np.linspace(0, 1, 9)], w * .8, c, h, 90, 60)
        poli('fris', [(cx, base + d * 62), (cx + 9, base + d * 40), (cx, base + d * 18), (cx - 9, base + d * 40)], (198, 158, 84), 220, 90, 60); lingkar('fris', cx, base + d * 40, 4, PU, 235, 100)
for y in (0, 138): kotak('fris', -2, y, 414, y + 8, HJ, 200, 100)
for y in (11, 134): garis('fris', [(-2, y), (414, y)], 2.4, (196, 156, 82), 190, 90, 60)
# pita bawah: jalinan zigzag krem dan emas
isi('pita', (238, 233, 219), 110, 115)
P = 412 / 6
for i in range(-1, 7):
    for w, c, h in ((15, (176, 144, 86), 175), (8, (222, 198, 146), 200)):
        x = i * P; garis('pita', [(x, 80), (x, 62), (x + P / 2, 42), (x + P / 2, 20)], w, c, h, 100, 40); garis('pita', [(x + P, 80), (x + P, 62), (x + P / 2, 42)], w, c, h, 100, 40)
    poli('pita', [(i * P + 8, 18), (i * P + P / 2 - 12, 18), (i * P + P / 2 - 12, 32), (i * P, 48), (i * P - P / 2 + 12, 32), (i * P - P / 2 + 12, 18)], (246, 242, 231), 150, 110)
for y in (0, 93): kotak('pita', -2, y, 414, y + 7, HJ, 200, 100)
for y in (9, 87): garis('pita', [(-2, y), (414, y)], 3, PU, 190, 100)
# genting hijau
isi('genting', (24, 74, 46), 70, 130)
for i in range(12):
    x = i * 200 / 12; kotak('genting', x + 2.5, 0, x + 14, 150, (44, 122, 76), 200, 85); kotak('genting', x + 6, 0, x + 9.5, 150, (92, 164, 116), 235, 75)
for j in range(9): garis('genting', [(0, j * 18.7), (200, j * 18.7)], 2, (18, 58, 36), 60, 140)
# sisik emas di antara lengkung gerbang, belah ketupat besar di atasnya memakai 'lozenge'
isi('sisik', (196, 190, 178), 80, 120)
for j in range(-1, 6):
    for i in range(-1, 6):
        for a, b in ((0, 0), (20, 20)):
            x, y = i * 40 + a, j * 40 + b
            for e in (1, -1): garis('sisik', [(x + e * (13.5 * math.sin(t * math.pi) ** .8 + (1.5 if t in (0, 1) else 0)), y - 20 + 40 * t) for t in np.linspace(0, 1, 9)], 3, (196, 158, 86), 170, 90, 90)
            poli('sisik', [(x, y - 15), (x + 6, y - 9), (x + 10, y), (x + 6, y + 9), (x, y + 15), (x - 6, y + 9), (x - 10, y), (x - 6, y - 9)], (168, 160, 144), 110, 125); poli('sisik', [(x, y - 14), (x + 5, y - 8), (x + 8.5, y), (x + 5, y + 8), (x, y + 14), (x - 5, y + 8), (x - 8.5, y), (x - 5, y - 8)], PU, 200, 110); lingkar('sisik', x, y, 4, (252, 250, 244), 240, 105)
# daun pintu gelap berkisi, kayu, medali kosong, gigi, muqarnas, plafon
isi('gelap_pintu', (40, 30, 22), 90, 120)
for k in range(-12, 30): garis('gelap_pintu', [(k * 16, 0), (k * 16 + 200, 200)], 2, (104, 78, 40), 150, 95, 120); garis('gelap_pintu', [(k * 16, 0), (k * 16 - 200, 200)], 2, (104, 78, 40), 150, 95, 120)
# daun jendela kayu berukir di leher tiga kubah atap (F11): tiga petak bersusun, dua yang atas berisi bintang
isi('kayu', (150, 82, 38), 128, 110)
for y0, y1 in ((6, 40), (48, 112), (120, 196)):
    kotak('kayu', 12, y0, 188, y1, (92, 48, 24), 90, 120)
for cy, rr in ((80, 30), (158, 36)):
    for q in range(12):
        t = q * math.tau / 12; garis('kayu', [(100 + 2.2 * rr * math.cos(t), cy + rr * math.sin(t)), (100 + 2.2 * rr * math.cos(t + math.tau * 5 / 12), cy + rr * math.sin(t + math.tau * 5 / 12))], 3.2, (184, 108, 52), 190, 100)
for x in range(20, 190, 20): garis('kayu', [(x, 8), (x, 38)], 3.2, (184, 108, 52), 190, 100)
garis('kayu', [(12, 23), (188, 23)], 3.2, (184, 108, 52), 190, 100); garis('kayu', [(100, 4), (100, 198)], 4, (124, 66, 32), 150, 110)
isi('medali', KL, 100, 90); lingkar('medali', 104, 104, 100, PU, 200, 110, k=48); lingkar('medali', 104, 104, 82, (232, 227, 214), 150, 110, k=48); cincin('medali', 104, 104, 90, 4, (214, 206, 188), 170, 110, k=48)
isi('gigi', PU, 160, 110)
for i in range(16): kotak('gigi', i * 18.75 + 3, 22, i * 18.75 + 12, 60, (150, 150, 146), 60, 130)
isi('muqarnas', PU, 170, 110)
for i in range(16):
    x = i * 25; poli('muqarnas', [(x + 4, 120), (x + 4, 66), (x + 12.5, 44), (x + 21, 66), (x + 21, 120)], (196, 188, 170), 80, 125); garis('muqarnas', [(x + 4, 120), (x + 4, 66), (x + 12.5, 44), (x + 21, 66), (x + 21, 120)], 2.4, (206, 170, 98), 190, 90, 90)
garis('muqarnas', [(0, 10), (400, 10)], 5, (206, 170, 98), 190, 90, 90); garis('muqarnas', [(0, 30), (400, 30)], 3, (214, 206, 188), 120, 110)
isi('plafon', (226, 196, 184), 128, 120)
for k in range(5): garis('plafon', [(k * 50, 0), (k * 50, 200)], 6, (240, 234, 218), 190, 110); garis('plafon', [(0, k * 50), (200, k * 50)], 6, (240, 234, 218), 190, 110)
isi('kaki', PU, 160, 110); garis('kaki', [(0, 16), (400, 16)], 6, (212, 204, 186), 100, 115); garis('kaki', [(0, 44), (400, 44)], 4, (206, 170, 98), 170, 95, 60)
for n, c in (('bousir_krem', (226, 218, 196)), ('bousir_emas', (240, 234, 216))): isi(n, c, 150, 110); garis(n, [(4, 4), (96, 4), (96, 92), (4, 92), (4, 4)], 3, HJ if n == 'bousir_krem' else (190, 150, 80), 120, 110)
for q in range(4): a = q * math.pi / 2; cincin('bousir_emas', 50 + math.cos(a) * 17, 48 + math.sin(a) * 17, 13, 4, (196, 156, 82), 210, 85, 80, k=14)
# menara: ubin putih bergaris halus di batangnya, dan ukiran segitiga di bawah balkon
isi('panel', (238, 235, 226), 150, 90)
for i in range(6): garis('panel', [(i * 40, 0), (i * 40, 140)], 2, (198, 194, 184), 80, 120)
for j in range(5): garis('panel', [(0, j * 35), (200, j * 35)], 2, (198, 194, 184), 80, 120)
isi('corbel', PU, 150, 110)
for i in range(8):
    x = i * 50; poli('corbel', [(x + 5, 58), (x + 45, 58), (x + 25, 10)], (208, 201, 184), 90, 120); poli('corbel', [(x + 14, 53), (x + 36, 53), (x + 25, 24)], PU, 200, 110)
for y in (3, 63): garis('corbel', [(0, y), (400, y)], 3, (212, 204, 186), 110, 115)
isi('kisi_hijau', (14, 62, 42), 90, 90)      # kisi pintu dan jendela Perluasan Raja Abdullah: empat petak belah ketupat berbintik emas
for i in range(-1, 5):
    for a, b in (((i * 50, -1), (i * 50 + 50, 53)), ((i * 50 + 50, -1), (i * 50, 53))): garis('kisi_hijau', [a, b], 3, (36, 98, 66), 200, 100)
    lingkar('kisi_hijau', i * 50 + 25, 26, 6, (176, 146, 74), 215, 85, 120, k=8); lingkar('kisi_hijau', i * 50, 0, 6, (176, 146, 74), 215, 85, 120, k=8); lingkar('kisi_hijau', i * 50, 52, 6, (176, 146, 74), 215, 85, 120, k=8)
# satu juring kubah tembaga cokelat, polos dan agak mengilap, dengan sambungan lembaran yang samar. Warnanya menurut foto udara 2019 (F3)
isi('tembaga', (132, 104, 88), 128, 118, 70)
for _ in range(500): x, y = rng.uniform(0, 100), rng.uniform(0, 60); garis('tembaga', [(x, y), (x + rng.uniform(1, 5), y + rng.uniform(-1, 1))], 1, [(140, 111, 94), (124, 97, 82)][rng.integers(2)], 128, 118, 70)
for x in (0, 100): garis('tembaga', [(x, 0), (x, 60)], 1.6, (112, 87, 73), 110, 130, 60)
# pita di kaki kubah atap: bidang hijau tua memanjang di atas dasar putih (F3)
isi('sabuk', (236, 232, 220), 128, 110)
for y in (2, 33): garis('sabuk', [(-2, y), (298, y)], 2, (204, 197, 180), 170, 110)
for q in range(2): c = 148 * q + 74; kotak('sabuk', c - 54, 10, c + 54, 25, (62, 98, 74), 100, 130)
tex = A.bake(OUT, 'atlas_fasad', 1.5)
M = {'fasad_batu': pbr('fasad_batu', tex), 'menara': pbr('menara', tex)}      # gambar yang sama; bahannya terpisah karena menara disorot lebih terang di malam hari
B = 'fasad_batu'


# ---------------------------------------------------------------- alat bentuk
def U(n, u0=0, v0=0, u1=1, v1=1): a, b, c, d = A.uv(n); return a + (c - a) * u0, b + (d - b) * v0, a + (c - a) * u1, b + (d - b) * v1
def muka(m, n, x0, x1, y0, y1, z, q=(0, 0, 1, 1)):
    a, b, c, d = U(n, *q); m.quad(B, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [(a, b), (c, b), (c, d), (a, d)])
def rata(m, n, x0, x1, y, z0, z1, atas=True, q=(0, 0, 1, 1)):
    a, b, c, d = U(n, *q); p = [V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0)]; t = [(a, b), (c, b), (c, d), (a, d)]; m.quad(B, p if atas else p[::-1], t if atas else t[::-1])
def samping(m, n, x, y0, y1, z0, z1, s, q=(0, 0, 1, 1)):
    a, b, c, d = U(n, *q); p = [V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1)]; t = [(a, b), (c, b), (c, d), (a, d)]; m.quad(B, p if s > 0 else p[::-1], t if s > 0 else t[::-1])
def ubin(m, n, x0, x1, y0, y1, z, du, dv, x=0.0, y=0.0):
    """muka berulang: petak `du` × `dv` m, dipotong di batas petaknya karena atlas tidak bisa mengulang"""
    def bagi(a, b, d, o):
        out, k = [a], math.floor((a - o) / d + 1e-6) + 1
        while o + k * d < b - 1e-4: out.append(o + k * d); k += 1
        return out + [b]
    X, Y = bagi(x0, x1, du, x), bagi(y0, y1, dv, y)
    for a, b in zip(X, X[1:]):
        for c, d in zip(Y, Y[1:]):
            u, v = ((a - x) / du + 1e-6) % 1, ((c - y) / dv + 1e-6) % 1; muka(m, n, a, b, c, d, z, (u, v, min(1, u + (b - a) / du), min(1, v + (d - c) / dv)))
def balok(m, n, x0, x1, y0, y1, z0, z1, sisi=None, q=(0, 0, 1, 1), bawah=True, atas=True):
    s = sisi or n; muka(m, n, x0, x1, y0, y1, z1, q); samping(m, s, x1, y0, y1, z0, z1, 1); samping(m, s, x0, y0, y1, z0, z1, -1)
    if atas: rata(m, s, x0, x1, y1, z0, z1)
    if bawah: rata(m, s, x0, x1, y0, z0, z1, False)
def lancip(r, y0, y1, n):
    """titik lengkung lancip dari kiri ke kanan"""
    k = [(-r * math.cos(i / n * math.pi / 2) ** .92, y0 + (y1 - y0) * (.86 * math.sin(i / n * math.pi / 2) + .14 * (i / n) ** 2.2)) for i in range(n + 1)]
    return k + [(-x, y) for x, y in k[:-1][::-1]]
def dua_pusat(r, kaki, ys, n, t=0.0, e=.16, k=3):
    """lengkung dua pusat yang hampir bulat (tinggi 1,15 × jari-jari `r`), berkaki lurus dari `kaki` ke `ys`; `t` = jarak ke luar untuk bingkainya"""
    c = r * e; R = r + c + t; a1 = math.acos(c / R); kiri = [(-r - t, kaki + (ys - kaki) * i / k) for i in range(k)] + [(c - R * math.cos(a1 * i / n), ys + R * math.sin(a1 * i / n)) for i in range(n + 1)]; kiri[-1] = (0, kiri[-1][1])
    return kiri + [(-x, y) for x, y in kiri[:-1][::-1]]
def lubang(m, n, x0, x1, y0, y1, z, cx, L, du, dv, bawah=None, dalam=0, nd=None):
    """bidang berlubang lengkung `L` (titik kiri ke kanan) yang menerus ke bawah sampai `bawah`; `dalam` = tebal lubangnya"""
    r, ys = -L[0][0], L[0][1]; yb = y0 if bawah is None else bawah
    ubin(m, n, x0, cx - r, y0, y1, z, du, dv); ubin(m, n, cx + r, x1, y0, y1, z, du, dv)
    if yb > y0 + 1e-4: ubin(m, n, cx - r, cx + r, y0, yb, z, du, dv)
    a, b, c, d = U(n)
    for p, q in zip(L, L[1:]):
        if q[0] - p[0] < 1e-4: continue
        P4 = [(cx + p[0], p[1]), (cx + q[0], q[1]), (cx + q[0], y1), (cx + p[0], y1)]; u0 = math.floor(P4[0][0] / du + 1e-4); v1 = y1
        t = [(a + (c - a) * min(1, max(0, X / du - u0)), d - (d - b) * min(1, (v1 - Y) / dv)) for X, Y in P4]; m.quad(B, [V(X, Y, z) for X, Y in P4], t)
    if dalam:
        nd = nd or n; e = U(nd); t = [(e[0], e[1]), (e[2], e[1]), (e[2], e[3]), (e[0], e[3])]
        for p, q in zip([(-r, yb)] + L, L + [(r, yb)]): m.quad(B, [V(cx + p[0], p[1], z), V(cx + p[0], p[1], z - dalam), V(cx + q[0], q[1], z - dalam), V(cx + q[0], q[1], z)], t)      # menghadap ke dalam lubang
def ubin_poli(m, n, P, z, du, dv, x=0.0, y=0.0):
    """seperti ubin(), untuk bidang segi banyak cembung `P`: dipotong di tiap batas petak"""
    def iris(P, k, v, s):
        out = []
        for a, b in zip(P, P[1:] + P[:1]):
            p, q = s * (a[k] - v), s * (b[k] - v)
            if p >= 0: out.append(a)
            if (p > 0 > q) or (p < 0 < q): f = p / (p - q); out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
        return out
    a, b, c, d = U(n)
    for i in range(math.floor((min(p[0] for p in P) - x) / du + 1e-6), math.ceil((max(p[0] for p in P) - x) / du - 1e-6)):
        for j in range(math.floor((min(p[1] for p in P) - y) / dv + 1e-6), math.ceil((max(p[1] for p in P) - y) / dv - 1e-6)):
            Q = P
            for k, v, s in ((0, x + i * du, 1), (0, x + (i + 1) * du, -1), (1, y + j * dv, 1), (1, y + (j + 1) * dv, -1)): Q = iris(Q, k, v, s) if Q else Q
            if len(Q) > 2: m.quad(B, [V(X, Y, z) for X, Y in Q], [(a + (c - a) * ((X - x) / du - i), b + (d - b) * ((Y - y) / dv - j)) for X, Y in Q])
def isi_lengkung(m, n, cx, L, bawah, z, du, dv):
    """bidang di dalam lengkung (kisi jendela), dibelah menurut titik lengkungnya"""
    a, b, c, d = U(n); r = -L[0][0]
    for p, q in zip(L, L[1:]):
        X0, X1 = cx + p[0], cx + q[0]
        if X1 - X0 < 1e-4: continue
        u = ((p[0] + r) / du + 1e-6) % 1; u1 = min(1, u + (X1 - X0) / du); y = bawah
        while y < min(p[1], q[1]) - 1e-4:
            t = min(y + dv, min(p[1], q[1])); f = (t - y) / dv; m.quad(B, [V(X0, y, z), V(X1, y, z), V(X1, t, z), V(X0, t, z)], [(a + (c - a) * u, b), (a + (c - a) * u1, b), (a + (c - a) * u1, b + (d - b) * f), (a + (c - a) * u, b + (d - b) * f)]); y = t
        if abs(p[1] - q[1]) > 1e-4:
            t = min(p[1], q[1]); T = [V(X0, t, z), V(X1, t, z), V(X1 if q[1] > p[1] else X0, max(p[1], q[1]), z)]; g = min(1, abs(p[1] - q[1]) / dv); m.quad(B, T, [(a + (c - a) * u, b), (a + (c - a) * u1, b), (a + (c - a) * (u1 if q[1] > p[1] else u), b + (d - b) * g)])
def bingkai(m, cx, L0, L1, z0, z1, regs):
    """batu lengkung berselang di antara dua lengkung"""
    for i, (a, b, c, d) in enumerate(zip(L0, L0[1:], L1[1:], L1)):
        n = regs[(i if i < (len(L0) - 1) / 2 else len(L0) - 2 - i) % len(regs)]; t = U(n); uv = [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])]
        m.quad(B, [V(cx + a[0], a[1], z1), V(cx + b[0], b[1], z1), V(cx + c[0], c[1], z1), V(cx + d[0], d[1], z1)], uv)
        m.quad(B, [V(cx + d[0], d[1], z1), V(cx + c[0], c[1], z1), V(cx + c[0], c[1], z0), V(cx + d[0], d[1], z0)], uv)
def lampu(m, x, y, z, r):
    """lampu dinding bersudut enam: badan putih susu di antara dua mangkuk emas, digantung di lengan pendek"""
    p = V(x, y, z + r * 1.5); m.lathe(B, [(0, 0), (r * .35, r * .2), (r * .8, r * .7), (r * .85, r * .9)], 6, p, U('emas')); m.lathe(B, [(r * .8, r * .9), (r, r * 2.8)], 6, p, U('putih')); m.lathe(B, [(r * 1.1, r * 2.8), (r * .6, r * 3.4), (0, r * 4.2)], 6, p, U('emas')); balok(m, 'emas', x - r * .15, x + r * .15, y + r * 3, y + r * 3.3, z, z + r * 1.5)
def tiang(m, x, z, y0, y1, r, n='putih', seg=10):
    """tiang bundar beralas dan berkepala melebar"""
    K = [(r * 1.5, 0), (r * 1.5, r * .7), (r * 1.15, r * 1.1), (r, r * 1.6), (r, y1 - y0 - r * 3.2), (r * 1.2, y1 - y0 - r * 2.9), (r * 1.05, y1 - y0 - r * 2.5), (r * 1.7, y1 - y0 - r * .7), (r * 1.7, y1 - y0)]
    m.lathe(B, K, seg, V(x, y0, z), U(n))


# ---------------------------------------------------------------- modul dinding
def medali_dinding(m, cx, y=MEDALI, r=.62, k=18):
    t = U('medali')
    for i in range(k):
        a, b = i * math.tau / k, (i + 1) * math.tau / k; f = lambda q: (t[0] + (t[2] - t[0]) * (.5 + .48 * math.cos(q)), t[1] + (t[3] - t[1]) * (.5 + .48 * math.sin(q))); p = lambda q, z: V(cx + r * math.cos(q), y + r * math.sin(q), z)
        m.quad(B, [V(cx, y, .15), p(a, .13), p(b, .13)], [((t[0] + t[2]) / 2, (t[1] + t[3]) / 2), f(a), f(b)]); m.quad(B, [p(a, .13), p(a, .05), p(b, .05), p(b, .13)], [f(a), f(a), f(b), f(b)])
def kulit(m, W, bolong=None, hias=True):
    """lapisan yang menerus di semua petak: alas granit, marmer, pita bawah, fris, medali, lis bergigi dan puncak. `bolong` = [(x0, x1, y0, y1)]: tempat yang tidak dilapisi marmer"""
    w = W / 2; Z = .06; bolong = bolong or []
    def batu(y0, y1):
        ys = sorted({y0, y1, *[min(y1, max(y0, q)) for b in bolong for q in b[2:]]})
        for a, b in zip(ys, ys[1:]):
            if b - a < 1e-4: continue
            x = -w
            for bx0, bx1, by0, by1 in sorted(bolong):
                if by0 < (a + b) / 2 < by1:
                    if bx0 > x + 1e-4: ubin(m, 'marmer', x, bx0, a, b, Z, 4, 5.6, -w)
                    x = max(x, bx1)
            if x < w - 1e-4: ubin(m, 'marmer', x, w, a, b, Z, 4, 5.6, -w)
    def pita(n, y0, y1, z, per, atas='putih'):
        x = -w
        for bx0, bx1, by0, by1 in sorted(bolong) + [(w, w, 0, H)]:
            if by0 < (y0 + y1) / 2 < by1 or bx0 == w:
                if bx0 > x + 1e-3:
                    k = max(1, round((bx0 - x) / per * 4)) / 4; X = x; sisa = k
                    while sisa > 1e-6: f = min(1, sisa); X1 = X + (bx0 - x) * f / k; muka(m, n, X, X1, y0, y1, z, (0, 0, f, 1)); X = X1; sisa -= f
                    rata(m, atas, x, bx0, y1, 0, z); rata(m, atas, x, bx0, y0, 0, z, False)
                    if x > -w + 1e-3: samping(m, atas, x, y0, y1, 0, z, -1)
                    if bx0 < w - 1e-3: samping(m, atas, bx0, y0, y1, 0, z, 1)
                x = max(x, bx1)
    batu(ALAS, PITA[0]); batu(PITA[1], FRIS[0]); batu(FRIS[1], GIGI[0]); batu(GIGI[1], PUNCAK)
    pita('granit', 0, ALAS, .14, 2.4, 'granit'); pita('pita', *PITA, .15, 4.2, 'hijau'); pita('fris', *FRIS, .2, 4.6, 'hijau')
    pita('gigi', GIGI[0] - .12, GIGI[1], .3, 3); pita('kaki', PUNCAK, H, .34, 3)
    if not hias: return
    medali_dinding(m, 0)      # medali kosong
    # bola di tepi atas, satu di tiap batas petak
    m.lathe(B, [(.2, 0), (.2, .16), (.1, .2), (.12, .26), (.27, .44), (.27, .56), (.14, .74), (0, .78)], 8, V(-w, H, .12), U('putih'))


def fs_polos():
    m = Mesh(); kulit(m, LEBAR['fs_polos'], []); return m


def fs_lajur():
    """lajur marmer sempit tanpa medali: sisa ruas yang tidak muat satu petak"""
    m = Mesh(); kulit(m, SAMBUNG['fs_lajur'], [], False); return m
def fs_atas():
    """bagian atas dinding saja (di atas pintu besar bangunan eskalator)"""
    W = SAMBUNG['fs_atas']; m = Mesh(); kulit(m, W, [(-W / 2, W / 2, 0, BUKA_ATAS)]); return m
def belakang(m, n, x0, x1, y0, y1, z, q=(0, 0, 1, 1)):
    """bidang yang menghadap ke dalam bangunan"""
    a, b, c, d = U(n, *q); m.quad(B, [V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z)], [(a, b), (c, b), (c, d), (a, d)])
def fs_ajyad():
    """Bab Ajyad (Pintu 3) di ujung Jembatan Ajyad: dindingnya menerus, dengan tiga pintu di lantai atas di bawah tritisan rata. Foto udara 2019 (F3) tidak memperlihatkan portal di sini; bentuk pintunya PERKIRAAN"""
    W, q = SAMBUNG['fs_ajyad'], AJYAD; m = Mesh(); h, y0, y1, w, D = q['half'], q['y0'], q['y1'], W / 2, -.45; kulit(m, W, [(-h, h, y0, y1)], False); [medali_dinding(m, cx) for cx in (-W / 3, 0, W / 3)]
    lebar = (2 * h - 2 * q['tiang']) / 3; X = [-h + i * (lebar + q['tiang']) for i in range(3)]; t = U('krem')
    for s in (-1, 1): samping(m, 'marmer', s * h, y0, y1, D, .06, -s)
    rata(m, 'plafon', -h, h, y1, D, .06, False)
    for x in (X[1] - q['tiang'], X[2] - q['tiang']): balok(m, 'krem', x, x + q['tiang'], y0, y1, D, .12, 'krem', atas=False, bawah=False); balok(m, 'putih', x - .06, x + q['tiang'] + .06, y1 - .5, y1 - .2, D - .02, .2); belakang(m, 'krem', x, x + q['tiang'], y0, y1, D); belakang(m, 'putih', x - .06, x + q['tiang'] + .06, y1 - .5, y1 - .2, D - .02)
    for x in X:         # kusen emas dan kisi di atas tiap pintu
        for a in (x, x + lebar - .12): balok(m, 'emas', a, a + .12, y0, y1, -.3, -.05, 'emas', atas=False, bawah=False); belakang(m, 'emas', a, a + .12, y0, y1, -.3)
        balok(m, 'kisi_halus', x + .12, x + lebar - .12, y1 - .62, y1, -.24, -.12, 'emas', (0, 0, 1, .3), atas=False); belakang(m, 'kisi_halus', x + .12, x + lebar - .12, y1 - .62, y1, -.24, (0, 0, 1, .3))
    for s in (-1, 1): a, b = sorted((s * h, s * (h + .5))); balok(m, 'bousir_krem', a, b, y0, y1, .05, .17, 'putih', (0, 0, 1, 1), bawah=False)
    # tritisan rata di atas pintu, di bawah fris
    balok(m, 'gigi', -h - .7, h + .7, y1 - .02, y1 + .26, .05, 2.1, 'putih'); balok(m, 'putih', -h - .8, h + .8, y1 + .26, y1 + .4, .05, 2.25)
    for i in range(7): x = -h - .4 + i * (2 * h + .8) / 6; balok(m, 'putih', x - .12, x + .12, y1 - .45, y1, .05, 1.0); balok(m, 'putih', x - .12, x + .12, y1 - .8, y1 - .45, .05, .5)
    punggung_ajyad(m, D); return m
def punggung_ajyad(m, D):
    """muka dalamnya, menghadap ruang salat lantai atas"""
    W, q = SAMBUNG['fs_ajyad'], AJYAD; a, b, c, d = U('krem')
    for x0, x1, v0, v1 in ((-W / 2, -q['half'], q['y0'] - .7, H), (q['half'], W / 2, q['y0'] - .7, H), (-q['half'], q['half'], q['y1'], H)): m.quad(B, [V(x1, v0, D), V(x0, v0, D), V(x0, v1, D), V(x1, v1, D)], [(a, b), (c, b), (c, d), (a, d)])
def fs_jembatan():
    """dinding berlubang di tempat jembatan lantai atas masuk"""
    W = SAMBUNG['fs_jembatan']; m = Mesh(); kulit(m, W, [(-W / 2, W / 2, *JEMBATAN)]); return m


def kisi_fris(m, cx):
    """tiga kisi kecil yang menyela fris di atas petak jendela"""
    for i in (-1, 0, 1): balok(m, 'kisi_halus', cx + i * .62 - .24, cx + i * .62 + .24, FRIS[0] + .14, FRIS[1] - .14, .12, .24, 'emas', (0, 0, .42, 1))
def bertingkat(m, cx, y0, L, sayap, turun, z):
    """jendela kisi: puncak lancip lalu melebar bertingkat ke bawah"""
    r = -L[0][0]; isi_lengkung(m, 'kisi', cx, L, turun, z, 1.05, 1.05)
    ubin(m, 'kisi', cx - r - sayap, cx + r + sayap, y0, turun, z, 1.05, 1.05, cx, y0)
def fs_jendela(pintu=False):
    """jendela besar bertiga (F1): di tengah kisi emas berpuncak lancip, di kiri-kanan kisi sempit, bidang belah ketupat putih, atap kecil bergerigi, dan ambang putih"""
    W = LEBAR['fs_jendela']; m = Mesh(); y0, yt, D = POT + .3, 9.0, .06; x1 = 2.35
    kulit(m, W, [(-x1, x1, y0, 13.5), (-1.25, 1.25, .95, 2.2), (-2.3, -1.6, .95, 2.2), (1.6, 2.3, .95, 2.2)])
    L = lancip(.82, 9.9, 11.7, 6)
    for s in (-1, 1):       # tiang marmer di antara kisi, dan kisi samping berpuncak bertingkat
        a, b = sorted((s * 1.25, s * 1.6)); ubin(m, 'marmer', a, b, y0, yt, .06, 4, 5.6); samping(m, 'kelabu', s * 1.25, y0, yt, -.16, .06, -s); samping(m, 'kelabu', s * 1.6, y0, yt, -.16, .06, s)
        a, b = sorted((s * 1.6, s * x1)); ubin(m, 'kisi', a, b, y0, 8.3, -.16, 1.05, 1.05, a, y0); c = (a + b) / 2; muka(m, 'kisi', c - .24, c + .24, 8.3, 8.75, -.16, (0, 0, .46, .43))
        for q in (-1, 1): e, f = sorted((c + q * .24, c + q * .375)); muka(m, 'marmer', e, f, 8.3, yt, .06, (0, 0, .04, .1)); samping(m, 'kelabu', c + q * .24, 8.3, 8.75, -.16, .06, -q)
        muka(m, 'marmer', c - .24, c + .24, 8.75, yt, .06, (0, 0, .1, .05)); rata(m, 'kelabu', c - .24, c + .24, 8.75, -.16, .06, False)
        samping(m, 'kelabu', s * x1, y0, 8.3, -.16, .06, -s)
    bertingkat(m, 0, y0, L, .43, yt, -.16)
    for s in (-1, 1): rata(m, 'kelabu', *sorted((s * .82, s * 1.25)), yt, -.16, .06, False)
    lubang(m, 'marmer', -1.25, 1.25, yt, 12.05, .06, 0, L, 4, 5.6, None, .22, 'kelabu')
    # bidang putih berlubang lengkung yang lebih besar
    L2 = lancip(1.25, 9.7, 12.3, 6); lubang(m, 'lozenge', -x1, x1, yt - .1, 13.2, .16, 0, L2, 1.05, 1.05, None, .1, 'putih')
    for s in (-1, 1): samping(m, 'putih', s * x1, yt - .1, 13.2, .06, .16, s)
    rata(m, 'putih', -x1, -1.25, yt - .1, .06, .16, False); rata(m, 'putih', 1.25, x1, yt - .1, .06, .16, False)
    lubang(m, 'marmer', -1.25, 1.25, 12.0, 12.4, .07, 0, [(-1.25, 12.0), (1.25, 12.0)], 4, 5.6)
    balok(m, 'muqarnas', -x1 - .12, x1 + .12, 13.2, 13.95, .06, .42, 'putih', (0, 0, .7, 1)); balok(m, 'putih', -x1 - .15, x1 + .15, POT - .1, y0, .02, .34); balok(m, 'putih', -x1 + .2, x1 - .2, POT - .3, POT - .1, .02, .22)
    m.lathe(B, [(.17, 0), (.15, .1), (0, .16)], 10, V(0, 12.75, .16), U('putih'), axis=V(0, 0, 1), ref=V(1, 0, 0))
    # jendela rendah di bawah pita
    for a, b in ((-1.25, 1.25), (-2.3, -1.6), (1.6, 2.3)):
        ubin(m, 'kisi', a, b, .95, 2.2, -.1, 1.05, 1.05, a, .95); rata(m, 'kelabu', a, b, .95, -.1, .06); rata(m, 'kelabu', a, b, 2.2, -.1, .06, False); samping(m, 'kelabu', a, .95, 2.2, -.1, .06, 1); samping(m, 'kelabu', b, .95, 2.2, -.1, .06, -1)
    kisi_fris(m, 0); return m


def fs_masyrabiyah():
    """petak menonjol bertiang krem (F1): kisi emas di bawah, balkon putih berukir, batu tirus gelap-terang, kisi berlengkung cuping di atas, dan kepala putih berukir"""
    W = LEBAR['fs_masyrabiyah']; m = Mesh(); kulit(m, W, [(-4.2, 4.2, ALAS, 13.9)]); Z = .55
    for s in (-1, 1): samping(m, 'krem', s * 4.2, ALAS, 13.9, 0, Z, s)
    rata(m, 'putih', -4.2, 4.2, 13.9, 0, Z); balok(m, 'granit', -4.2, 4.2, ALAS, 1.05, 0, Z + .06, 'granit', bawah=False)
    P = [(-4.2, -3.75), (-2.55, -1.75), (1.75, 2.55), (3.75, 4.2)]; G = [(-3.75, -2.55), (-1.75, 1.75), (2.55, 3.75)]
    for a, b in P:
        y = 1.05
        while y < 11.3: t = min(11.3, y + 1.28); muka(m, 'krem', a, b, y, t - .05, Z, (0, 0, .9, 1)); muka(m, 'kelabu', a, b, t - .05, t, Z - .02); y = t
        for x, s in ((a, -1), (b, 1)):
            if abs(x) < 4.1: samping(m, 'krem', x, 1.05, 11.3, .1, Z, s)
        balok(m, 'ukir', a - .03, b + .03, 11.3, 13.5, .1, Z + .06, 'putih', (0, 0, min(1, (b - a) / 1.6), 1))
    for a, b in G:
        c, w = (a + b) / 2, b - a; tengah = w > 2
        ubin(m, 'kisi', a, b, 1.05, 5.2, .1, 1.05, 1.05, a, 1.05); ubin(m, 'kisi_halus', a, b, 7.75, 12.3, .16, 1.3, 1.25, a, 7.75)
        balok(m, 'ukir', a, b, 5.2, 6.1, .1, Z + .04, 'putih', (0, 0, min(1, w / 2), .5)); balok(m, 'putih', a, b, 7.3, 7.75, .1, Z + .08); balok(m, 'kaki', a, b, 7.05, 7.3, .1, Z - .02, 'putih', (0, 0, .4, 1))
        k = 7 if tengah else 3       # batu tirus berselang di antara balkon dan ambang atas
        for i in range(k):
            u0, u1 = a + w * i / k, a + w * (i + 1) / k; d = w / k * .16 * (1 if i % 2 else -1); t = U('tua' if i % 2 else 'putih'); m.quad(B, [V(max(a, u0 - d), 6.1, Z - .08), V(min(b, u1 + d), 6.1, Z - .08), V(min(b, u1 - d), 7.05, Z - .08), V(max(a, u0 + d), 7.05, Z - .08)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])])
        # lengkung cuping: satu di petak samping, tiga di tengah
        for cx, r, ya in (((c, .42, 11.1),) if not tengah else ((c - 1.12, .42, 10.6), (c, .55, 11.5), (c + 1.12, .42, 10.6))):
            L = [(-r, ya - 1.1), (-r * .72, ya - .95), (-r * .78, ya - .62), (-r * .42, ya - .46), (-r * .4, ya - .18), (0, ya), (r * .4, ya - .18), (r * .42, ya - .46), (r * .78, ya - .62), (r * .72, ya - .95), (r, ya - 1.1)]; g = .62 if tengah and cx != c else .5 if tengah else w / 2
            e0, e1 = (cx - w / 2, cx + w / 2) if not tengah else ((a, c - .56) if cx < c else (c + .56, b) if cx > c else (c - .56, c + .56)); L = [(max(e0 - cx, min(e1 - cx, X)), Y) for X, Y in L]
            for p, q in zip([(e0 - cx, ya - 1.1)] + L, L + [(e1 - cx, ya - 1.1)]):
                if q[0] - p[0] < 1e-4: continue
                t = U('ukir', .1, .1, .5, .9); m.quad(B, [V(cx + p[0], p[1], Z - .12), V(cx + q[0], q[1], Z - .12), V(cx + q[0], 12.5, Z - .12), V(cx + p[0], 12.5, Z - .12)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])])
        balok(m, 'muqarnas', a, b, 12.5, 13.5, .1, Z + .02, 'putih', (0, 0, min(1, w / 4), 1))
        if tengah: tiang(m, c, .34, 1.05, 5.2, .15)
    balok(m, 'putih', -4.28, 4.28, 13.5, 13.9, 0, Z + .16)
    kisi_fris(m, -2.1); kisi_fris(m, 2.1); return m


def fs_pintu():
    """petak pintu bernomor: bukaan 2,8 × 4,2 m, kisi emas di bawah lengkung lancip, batu lengkung krem dan emas berlis hijau (F1). Kanopinya modul sendiri"""
    m = Mesh(); w = PINTU_W; kulit(m, LEBAR['fs_pintu'], [(-w, w, 0, 8.9)]); kusen_pintu(m); return m
def kusen_pintu(m, dinding=True):
    """lengkung, kusen dan ambang pintu bernomor; `dinding` = beserta lampu dindingnya"""
    w = PINTU_W; L = lancip(w, 6.0, 8.2, 7); L1 = lancip(w + .52, 5.7, 8.85, 7); D = -.34
    lubang(m, 'marmer', -w, w, PINTU_H, 8.9, .06, 0, L, 4, 5.6, PINTU_H, .4, 'krem')
    for s in (-1, 1):
        samping(m, 'emas', s * w, 0, PINTU_H, D, .1, -s); a, b = sorted((s * w, s * (w + .16))); balok(m, 'emas', a, b, 0, PINTU_H + .1, .05, .17, 'emas', atas=False, bawah=False)
        a, b = sorted((s * w, s * (w + .52)))
        for i in range(2): balok(m, ('bousir_emas', 'bousir_krem')[i], a, b, 4.35 + i * .68, 5.03 + i * .67, .05, .19, 'putih')
        balok(m, 'putih', a, b + 0, 4.15, 4.35, .05, .26)
        if dinding: lampu(m, s * (w + .74), 4.6, .06, .17)
    bingkai(m, 0, L, L1, .05, .19, ('bousir_krem', 'bousir_emas'))
    isi_lengkung(m, 'kisi_halus', 0, L, 5.1, -.12, 1.3, 1.25); balok(m, 'kisi_halus', -w, w, 3.62, PINTU_H, D, -.14, 'emas', (0, 0, 1, .3)); balok(m, 'putih', -w, w, PINTU_H, 5.1, D, .1, 'putih')
    balok(m, 'hijau', -w + .16, w - .16, 4.32, 4.98, .1, .115); balok(m, 'putih', -w + .22, w - .22, 4.38, 4.92, .115, .13)


def fs_kanopi():
    """kanopi genting hijau di atas konsol putih berukir, selebar 5 m; diskalakan untuk pintu yang berdekatan"""
    m = Mesh(); w = 2.5; y, D = 10.35, 1.75; t = U('genting')
    balok(m, 'putih', -w, w, y - .28, y, .05, D, 'putih'); balok(m, 'ukir', -w + .15, w - .15, y - 1.3, y - .28, .05, .42, 'putih', (0, 0, 1, .4)); balok(m, 'gigi', -w + .1, w - .1, y - .5, y - .28, .05, D - .12, 'putih')
    T = [V(-w - .05, y, D + .05), V(w + .05, y, D + .05), V(w - .75, y + 1.75, .1), V(-w + .75, y + 1.75, .1)]; m.quad(B, T, [(t[0], t[1]), (t[2], t[1]), (t[2] - (t[2] - t[0]) * .15, t[3]), (t[0] + (t[2] - t[0]) * .15, t[3])])
    for s in (-1, 1): Q = [V(s * (w + .05), y, D + .05), V(s * (w + .05), y, 0), V(s * (w - .75), y + 1.75, .1)]; m.quad(B, Q if s > 0 else Q[::-1], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3])] if s > 0 else [(t[2], t[3]), (t[2], t[1]), (t[0], t[1])])
    balok(m, 'hijau', -w + .72, w - .72, y + 1.7, y + 1.84, .02, .24)
    for i in range(6):
        x = -w + .22 + i * (2 * w - .44) / 5
        for a, b, d in ((y - .95, y - .5, D - .3), (y - 1.5, y - .95, D * .55), (y - 1.95, y - 1.5, D * .28)): balok(m, 'putih', x - .11, x + .11, a, b, .05, d)
    return m


def fs_mezanin():
    """petak Pintu 78 dan 80 di atas bordes tangga luar: pintu 4,0 × 3,6 m di ketinggian 5,25 m, jendela kisi besar di atasnya (F1)"""
    W = LEBAR['fs_mezanin']; m = Mesh(); w = W / 2; y0, y1 = 5.25, 8.85; kulit(m, W, [(-w, w, y0, 13.5)]); L = lancip(1.25, 10.6, 12.6, 6)
    lubang(m, 'lozenge', -w, w, y1 + .3, 13.5, .14, 0, L, 1.05, 1.05, None, .3, 'putih'); isi_lengkung(m, 'kisi', 0, L, y1 + .3, -.14, 1.05, 1.05); balok(m, 'putih', -w, w, y1, y1 + .3, 0, .3); balok(m, 'muqarnas', -w, w, 13.4, 13.95, .06, .4, 'putih', (0, 0, .6, 1))
    kisi_fris(m, 0); return m


# ---------------------------------------------------------------- gerbang
def punggung(m, x0, x1, y0, y1, z):
    """dinding marmer yang menghadap ke dalam bangunan"""
    a, b, c, d = U('marmer'); X = [*np.arange(x0, x1 - .01, 4), x1]; Y = [*np.arange(y0, y1 - .01, 5.6), y1]
    for p, q in zip(X, X[1:]):
        for e, f in zip(Y, Y[1:]): u, v = a + (c - a) * (q - p) / 4, b + (d - b) * (f - e) / 5.6; m.quad(B, [V(q, e, z), V(p, e, z), V(p, f, z), V(q, f, z)], [(a, b), (u, b), (u, v), (a, v)])
def rata_lis(m, x0, x1, y0, y1, z0, z1, n='putih'): balok(m, n, x0, x1, y0, y1, z0, z1, 'putih')
def dinding_samping(m, x, y0, y1, za, zb, s, n='marmer'):
    """dinding tegak lurus muka gerbang, diubin 4 × 5,6 m"""
    y = y0
    while y < y1 - 1e-3: t = min(y1, y + 5.6); samping(m, n, x, y, t, za, zb, s, (0, 0, min(1, (zb - za) / 4), (t - y) / 5.6)); y = t
def fs_gerbang():
    """portal gerbang besar menurut foto F6, F8, F9 dan F10 (docs/RISET-FASAD.md, "Gerbang besar menurut foto"): bidang berlengkung tiga berbingkai hijau dan dikelilingi belah ketupat berpaku, mundur di antara dua
    pilar batu berpita; di atasnya dinding batu yang maju, pelipit bersusun dan bahu pilar; di kiri kanannya badan bawah menara. Serambinya: dinding batu bertiga pintu, jendela kembar, langit-langit merah muda.
    Ukirannya (kepala tiang, roset, kipas, konsol, gulungan) di modul gb_ukir. Asal: tengah gerbang, z = 0"""
    m = Mesh(); g = GERBANG; HT, FP, FS, DW, tx, YP = g['h'], g['muka'], g['muka_sayap'], g['dinding'], g['tiang'], g['puncak']; X = (-2 * tx, 0, 2 * tx); r = tx - .68; H0, H1, H2, H3, HB = 3 * tx + .68, g['tepi'], 12.0, g['sayap'], g['blok']
    z0, z1 = 2.05, 2.75; ys, yl, YF, YK, YB = 9.3, 10.9, YP + 1, 24.95, 25.0
    for s in (-1, 1):
        # pilar batu, lalu badan bawah menara yang sedikit mundur: pita bawah, fris, medali, dan pelipit beralur pada ketinggian yang sama
        for a_, b_, F, top, dalam in ((H1, H2, FP, YB, z1), (H2, H3, FS, g['bahu_sayap'], -1.6)):
            a, b = sorted((s * a_, s * b_)); luar, nz = s * b_, FS if a_ == H1 else -1.6
            for y0, y1 in ((ALAS, PITA[0]), (PITA[1], FRIS[0]), (FRIS[1], 19.5), (20.2, top)): ubin(m, 'marmer', a, b, y0, y1, F, 4, 5.6, a); dinding_samping(m, luar, y0, y1, nz, F, s); a_ == H1 and dinding_samping(m, s * a_, y0, y1, dalam, F, -s)
            for n, y0, y1, d in (('granit', 0, ALAS, .1), ('pita', *PITA, .1), ('fris', *FRIS, .14), ('gigi', 19.5, 20.2, .24)):
                st = {'granit': 'granit', 'gigi': 'putih'}.get(n, n); muka(m, n, a, b, y0, y1, F + d, (0, 0, .85 if a_ == H1 else 1, 1)); samping(m, st, luar + s * d, y0, y1, nz, F + d, s, (0, 0, .4, 1)); rata(m, 'putih', min(a, luar + s * d), max(b, luar + s * d), y1, F - .05, F + d); rata(m, 'putih', min(a, luar + s * d), max(b, luar + s * d), y0, F - .05, F + d, False)
                if a_ == H1: samping(m, st, s * a_, y0, y1, dalam, F + d, -s, (0, 0, .2, 1))
        c = s * (H1 + H2) / 2; lampu(m, c, 8.6, FP, .36); t = U('medali')
        for i in range(16):
            e, f = i * math.tau / 16, (i + 1) * math.tau / 16; u = lambda q: (t[0] + (t[2] - t[0]) * (.5 + .46 * math.cos(q)), t[1] + (t[3] - t[1]) * (.5 + .46 * math.sin(q))); P = lambda q, R, z: V(c + R * math.cos(q), 17.75 + R * math.sin(q), z)
            m.quad(B, [V(c, 17.75, FP + .1), P(e, .66, FP + .1), P(f, .66, FP + .1)], [((t[0] + t[2]) / 2, (t[1] + t[3]) / 2), u(e), u(f)]); k = U('hijau'); m.quad(B, [P(e, .66, FP + .12), P(e, .76, FP), P(f, .76, FP), P(f, .66, FP + .12)], [(k[0], k[1]), (k[2], k[1]), (k[2], k[3]), (k[0], k[3])])
        # bahu pilar; di belakangnya sisi blok puncak
        a, b = sorted((s * HB, s * H2)); balok(m, 'putih', a if s > 0 else a - .1, b + .1 if s > 0 else b, YB, YB + .16, -3, FP + .1); dinding_samping(m, s * HB, YB + .16, 28.8, -3, FP, s); dinding_samping(m, s * H2, g['bahu_sayap'], YB, -3, FS, s); dinding_samping(m, s * H2, H, g['bahu_sayap'], -3, -1.6, s)
        # badan bawah menara: bahu beralur, punggungnya di atas atap, dan jendela ramping berpuncak ukiran runcing
        a, b = sorted((s * H2, s * H3)); T = g['bahu_sayap']; balok(m, 'gigi', a, b + .2 if s > 0 else b, T - .55, T, FS - .1, FS + .2, 'putih'); rata(m, 'krem', a, b, T, -3, FS); dinding_samping(m, s * H3, H, T, -3, -1.6, s); punggung(m, a, b, H, T, -3); c = s * (H2 + H3) / 2 + s * .25
        balok(m, 'emas', c - .46, c + .46, 4.3, 9.4, FS - .02, FS + .05, 'emas'); ubin(m, 'kisi', c - .42, c + .42, 4.3, 9.4, FS + .06, .84, .84, c - .42, 4.3); balok(m, 'putih', c - .62, c + .62, 4.05, 4.3, FS - .02, FS + .24)
        t = U('ukir'); m.quad(B, [V(c - .6, 9.45, FS + .12), V(c + .6, 9.45, FS + .12), V(c + .16, 12.4, FS + .12), V(c - .16, 12.4, FS + .12)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])]); balok(m, 'putih', c - .66, c + .66, 9.3, 9.45, FS - .02, FS + .16); m.lathe(B, [(.14, 0), (.1, .25), (0, .5)], 6, V(c, 12.4, FS + .08), U('putih'))
        # jalur belah ketupat di samping bidang berlengkung, dari pita bawah sampai deret konsol; alasnya batu
        a, b = sorted((s * H0, s * H1)); ubin(m, 'lozenge', a, b, PITA[1], YK, z1, 2, 2, 0, PITA[1]); ubin(m, 'marmer', a, b, 0, PITA[1], z1, 4, 5.6, a); balok(m, 'hijau', *sorted((s * H0, s * (H0 + .1))), PITA[1] - .1, YF + .1, z1, z1 + .07); balok(m, 'hijau', a, b, PITA[1] - .1, PITA[1], z1, z1 + .07)
        dinding_samping(m, s * H0, 0, ys, z0, z1, -s); ubin(m, 'marmer', *sorted((s * SISI_G, s * H0)), 0, ys, z0, 4, 5.6)
    # bidang berlengkung tiga: sisik berbingkai hijau, batu lengkung berselang yang menerus sampai ke kaki lurusnya
    L, L1, L2, L3 = (dua_pusat(r, ys, yl, 7, t) for t in (0, .42, .49, .53))
    for cx in X:
        r1 = r + .3; [ubin(m, 'sisik', *q, ys, YF, z1, 1.5, 1.5, 0, ys) for q in ((cx - tx, cx - r1), (cx + r1, cx + tx))]; E = [(-r1, ys)] + [p for p in dua_pusat(r, ys, yl, 7, .3) if p[1] > yl - .01] + [(r1, ys)]
        for p, q in zip(E, E[1:]): q[0] - p[0] > 1e-4 and ubin_poli(m, 'sisik', [(cx + p[0], p[1]), (cx + q[0], q[1]), (cx + q[0], YF), (cx + p[0], YF)], z1, 1.5, 1.5, 0, ys)
        t = U('krem')
        for p, q in zip([(-r, ys)] + L, L + [(r, ys)]): m.quad(B, [V(cx + p[0], p[1], z1 + .1), V(cx + p[0], p[1], z0), V(cx + q[0], q[1], z0), V(cx + q[0], q[1], z1 + .1)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])])
        lubang(m, 'krem', cx - tx, cx + tx, ys, YF, z0, cx, L, 20, 20); bingkai(m, cx, L, L1, z1, z1 + .1, ('tua', 'putih')); bingkai(m, cx, L1, L2, z1, z1 + .13, ('hijau',)); bingkai(m, cx, L2, L3, z1, z1 + .09, ('emas',))
    for s in (-1, 1): a, b = sorted((s * 3 * tx, s * H0)); ubin(m, 'sisik', a, b, ys, YF, z1, 1.5, 1.5, 0, ys)
    balok(m, 'hijau', -H0 - .1, H0 + .1, YF, YF + .1, z1 - .02, z1 + .08); balok(m, 'emas', -H0, H0, YF - .05, YF, z1 - .02, z1 + .05, atas=False)
    for x in (-3 * tx, -tx, tx, 3 * tx):
        m.lathe(B, [(.27, 0), (.265, 2.0), (.25, 6.1)], 14, V(x, .5, 2.4), U('putih')); m.lathe(B, [(.42, 0), (.42, .1), (.33, .2), (.37, .28), (.28, .36)], 12, V(x, .48, 2.4), U('putih')); balok(m, 'granit', x - .5, x + .5, 0, .5, 1.9, 2.9, 'granit', bawah=False)
        balok(m, 'putih', x - .42, x + .42, 7.4, 7.95, z0, z1 + .02); balok(m, 'putih', x - .5, x + .5, 7.93, 8.03, z0 - .04, z1 + .07); balok(m, 'putih', x - .46, x + .46, 8.03, ys, z0, z1 + .04)
        for w, h, y, n, d in ((.36, .17, 7.67, 'hijau', .03), (.31, .12, 7.67, 'putih', .05), (.42, .55, 8.68, 'hijau', .05), (.36, .49, 8.68, 'emas', .06), (.33, .46, 8.68, 'putih', .07)): muka(m, n, x - w, x + w, y - h, y + h, z1 + d)
        balok(m, 'hijau', x - .68, x + .68, ys, ys + .2, z1, z1 + .09); [balok(m, 'emas', x + e - .05, x + e + .05, ys + .05, ys + .15, z1 + .08, z1 + .13) for e in (-.45, -.15, .15, .45)]
    # bidang belah ketupat dengan tiga jendela berceruk; papan lengkung dan tiang kecilnya di gb_ukir
    a, b = YF + .38, YF + 4.63; J = 1.5
    for cx in X:
        for p, q in ((cx - tx, cx - J), (cx + J, cx + tx)): ubin(m, 'lozenge', p, q, YF, YK, z1, 2, 2, 0, PITA[1])
        ubin(m, 'lozenge', cx - J, cx + J, YF, a, z1, 2, 2, 0, PITA[1]); ubin(m, 'lozenge', cx - J, cx + J, b, YK, z1, 2, 2, 0, PITA[1]); muka(m, 'hitam', cx - J, cx + J, a, b, z1 - .5); ubin(m, 'kisi', cx - .5, cx + .5, a, a + 1.5, z1 - .46, 1, 1, cx - .5, a)
        rata(m, 'putih', cx - J, cx + J, a, z1 - .5, z1); rata(m, 'putih', cx - J, cx + J, b, z1 - .5, z1, False); [samping(m, 'putih', cx + e * J, a, b, z1 - .5, z1, -e) for e in (-1, 1)]; balok(m, 'gigi', cx - J, cx + J, b - .4, b, z1 - .14, z1 - .02, 'putih', (0, 0, .55, 1))
        for p, q in ((cx - J - .17, cx - J), (cx + J, cx + J + .17)): balok(m, 'putih', p, q, a - .17, b + .17, z1, z1 + .13)
        balok(m, 'putih', cx - J, cx + J, b, b + .17, z1, z1 + .13); balok(m, 'putih', cx - J - .24, cx + J + .24, a - .2, a, z1, z1 + .26)
    for s in (-1, 1): a, b = sorted((s * 3 * tx, s * H0)); ubin(m, 'lozenge', a, b, YF, YK, z1, 2, 2, 0, PITA[1])
    # dinding batu di atas deret konsol, rata dengan muka pilar, lalu pelipit bersusun yang melebihi bloknya
    rata(m, 'krem', -H1, H1, YK, z1 - .1, FP, False); ubin(m, 'marmer', -H1, H1, YK, YB, FP, 4, 5.6); ubin(m, 'marmer', -HB, HB, YB, 28.8, FP, 4, 5.6, -HB)
    for n, y0, y1, d, h in (('putih', 28.7, 28.95, .12, HB + .1), ('kaki', 28.95, 29.45, .34, HB + .34), ('putih', 29.45, HT, .56, HB + 1.25)):
        for i in range(4): p, q = -h + i * h / 2, -h + (i + 1) * h / 2; muka(m, n, p, q, y0, y1, FP + d)
        rata(m, 'putih', -h, h, y0, -3, FP + d, False); rata(m, 'putih', -h, h, y1, FP - .1, FP + d); [samping(m, 'putih', s * h, y0, y1, -3, FP + d, s) for s in (-1, 1)]
    rata(m, 'krem', -HB - 1.25, HB + 1.25, HT, -3, FP + .1); punggung(m, -H2, -7, 0, H, -3); punggung(m, 7, H2, 0, H, -3); punggung(m, -7, 7, 10.6, H, -3);  rata(m, 'krem', -7, 7, 10.6, -3, DW - .6, False); [ubin(m, 'marmer', *sorted((s * HB, s * (HB + .9))), YB, 28.9, -3, 4, 5.6) for s in (-1, 1)]; [punggung(m, *sorted((s * 11.5, s * H2)), H, YB, -3) for s in (-1, 1)]
    serambi_gerbang(m, X, SISI_G, DW, tx, z0); return m
SISI_G = 6.93      # dinding samping serambi, sedikit di depan ujung dinding bangunan (±7)
def serambi_gerbang(m, X, H0, DW, tx, z0):
    """serambi di balik lengkung (F9, F10): tiga pintu berbingkai emas dengan kisi di atasnya, bidang emas (aslinya bertulisan: di sini sulur), ambang berselang, jendela kembar dan jendela bulat, pilar berpanel, langit-langit berpetak"""
    YA, dw, dp = 14.0, 1.85, GERBANG['pintu']
    for cx in X:
        kiri, kanan = max(-H0, cx - tx), min(H0, cx + tx)
        for a, b in ((kiri, cx - dw), (cx + dw, kanan)): ubin(m, 'marmer', a, b, 0, dp, DW, 4, 5.6); balok(m, 'granit', a, b, 0, ALAS, DW, DW + .05, 'granit', bawah=False)
        for s in (-1, 1):       # kusen, dan daun pintu kisi yang terlipat terbuka ke dalam ruang salat
            x = cx + s * dw; balok(m, 'emas', *sorted((x, x - s * .12)), 0, dp, DW - .6, DW + .1, 'emas', bawah=False); p, q = sorted((x - s * .03, x + s * .11)); za, zb = DW - 1.55, DW - .6
            for e, d in ((p, -1), (q, 1)):
                for y in (.02, 2.54): samping(m, 'kisi_halus', e, y, y + 2.5, za, zb, d, (0, 0, .45, 1))
            belakang(m, 'emas', p, q, .02, 5.04, za); rata(m, 'emas', p, q, 5.04, za, zb)
        rata(m, 'emas', cx - dw, cx + dw, dp, DW - .6, DW, False); n = 3
        for i in range(n):
            a, b = cx - dw + .12 + i * (2 * dw - .24) / n, cx - dw + .12 + (i + 1) * (2 * dw - .24) / n; muka(m, 'kisi_halus', a, b, 4.42, dp, DW - .2, (0, 0, 1, .7)); belakang(m, 'krem', a, b, 4.42, dp, DW - .24)
        balok(m, 'emas', cx - dw, cx + dw, 4.32, 4.44, DW - .3, DW - .12, 'emas')
        balok(m, 'emas', cx - 1.95, cx + 1.95, dp, 6.05, DW, DW + .16, 'emas'); muka(m, 'fris', cx - 1.85, cx + 1.85, dp + .1, 5.95, DW + .17)
        ubin(m, 'marmer', kiri, kanan, dp, YA, DW, 4, 5.6, cx - tx); k, W0, W1 = 7, 1.5, 1.85
        for i in range(k):
            u = lambda j, w: cx - w + 2 * w * j / k; t = U('putih' if i % 2 else 'tua'); m.quad(B, [V(u(i, W0), 6.05, DW + .05), V(u(i + 1, W0), 6.05, DW + .05), V(u(i + 1, W1), 7.1, DW + .05), V(u(i, W1), 7.1, DW + .05)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])])
        balok(m, 'putih', cx - 1.95, cx + 1.95, 7.1, 7.35, DW, DW + .24)
        # jendela kembar di dalam bingkai krem; lingkaran di atasnya satu jendela bulat
        for q in (-1, 1): c = cx + q * .58; E = lancip(.44, 9.9, 10.5, 4); isi_lengkung(m, 'kisi_halus', c, E, 7.6, DW + .04, 1, 1); bingkai(m, c, E, lancip(.6, 9.9, 10.72, 4), DW, DW + .15, ('krem',)); bingkai(m, c, lancip(.38, 9.9, 10.42, 4), E, DW, DW + .1, ('emas',))
        for e in (-1.1, 0, 1.1): tiang(m, cx + e, DW + .12, 7.6, 9.95, .07, 'krem', 6)
        balok(m, 'krem', cx - 1.3, cx + 1.3, 7.4, 7.6, DW, DW + .22); t = U('kisi_halus')
        for i in range(12): e, f = i * math.tau / 12, (i + 1) * math.tau / 12; u = lambda q: (t[0] + (t[2] - t[0]) * (.5 + .4 * math.cos(q)), t[1] + (t[3] - t[1]) * (.5 + .4 * math.sin(q))); m.quad(B, [V(cx, 11.5, DW + .04), V(cx + .52 * math.cos(e), 11.5 + .52 * math.sin(e), DW + .04), V(cx + .52 * math.cos(f), 11.5 + .52 * math.sin(f), DW + .04)], [((t[0] + t[2]) / 2, (t[1] + t[3]) / 2), u(e), u(f)])
        m.lathe(B, [(.72, 0), (.72, .15), (.52, .15), (.5, .04)], 14, V(cx, 11.5, DW), U('krem'), axis=V(0, 0, 1), ref=V(1, 0, 0))
        # langit-langit: petak merah muda berusuk krem di dalam bingkai bergigi
        rata(m, 'plafon', kiri, kanan, YA, DW, z0, False)
    for x in (-3 * tx, -tx, tx, 3 * tx):        # pilar dinding berpanel sisik di dalam garis hijau, dengan kepala bertingkat
        x = max(-H0 + .42, min(H0 - .42, x)); a, b = x - .42, x + .42; muka(m, 'putih', a, b, 7.35, 12.5, DW + .16); [samping(m, 'putih', e, 7.35, 12.5, DW, DW + .16, d, (0, 0, .05, 1)) for e, d in ((a, -1), (b, 1))]; muka(m, 'hijau', x - .32, x + .32, 7.7, 12.2, DW + .17); ubin(m, 'sisik', x - .26, x + .26, 7.76, 12.14, DW + .18, 1.2, 1.2, x - .26, 7.76)
        for y0, y1, w, d in ((12.5, 12.75, .5, .26), (12.75, 13.05, .44, .2), (13.05, 13.5, .56, .36)): balok(m, 'putih', x - w, x + w, y0, y1, DW, DW + d)
    balok(m, 'gigi', -H0, H0, 13.5, YA, DW, DW + .3, 'putih'); balok(m, 'gigi', -H0, H0, 13.5, YA, z0 - .3, z0, 'putih'); belakang(m, 'putih', -H0, H0, 13.5, YA, z0 - .3)
    for s in (-1, 1):
        x = s * H0; dinding_samping(m, x, 0, YA, DW, z0, -s); [samping(m, n, x - s * d, y0, y1, za, zb, -s, (0, 0, e, 1)) for n, d, y0, y1, za, zb, e in (('granit', .04, 0, ALAS, DW, z0, 1), ('putih', .1, 13.5, YA, DW, z0, 1), ('hijau', .03, 7.5, 12.4, -1.0, 1.1, 1), ('pita', .05, 5.2, 6.05, DW, z0, .9), ('emas', .03, ALAS, 4.4, -.95, 1.05, 1), ('kisi_halus', .05, ALAS + .1, 4.3, -.85, .95, 1))]; y = 7.56
        while y < 12.3: samping(m, 'sisik', x - s * .05, y, min(12.34, y + 1.2), -.94, 1.04, -s, (0, 0, 1, (min(12.34, y + 1.2) - y) / 1.2)); y += 1.2


def gabung(m, n, at=(0, 0, 0), s=1.0, sy=None, miring=0.0):
    """salin jaring `n` ke `m`: diskala `s` (tegaknya `sy`), diputar `miring` rad di bidang muka, lalu digeser"""
    b = len(m.v); c, e = math.cos(miring), math.sin(miring); k = sy or s; m.v += [V(at[0] + (p.x * c - p.y * e) * s, at[1] + (p.x * e + p.y * c) * k, at[2] + p.z * s) for p in n.v]; m.f += [(a, [i + b for i in q], list(u)) for a, q, u in n.f]
RH = os.path.join(HERE, '../rhino/out')
def ukir(n, lod, cermin_z=False, **k): return baca_rhino(os.path.join(RH, f'ukir_gb_{n}.json'), lod, U, lambda q: B, cermin_z=cermin_z, **k)
def gb_ukir(lod=0):
    """ukiran gerbang besar dari permukaan NURBS Rhino (tools/rhino/ukiran_gerbang.py), ditata di muka fs_gerbang; tingkat 1 memakai kisi yang lebih jarang"""
    m = Mesh(); g = GERBANG; tx, FP, H1, HB, YP = g['tiang'], g['muka'], g['tepi'], g['blok'], g['puncak']; z1, YF, YK = 2.75, YP + 1, 24.95; X = (-2 * tx, 0, 2 * tx); utuh = ((1, 1),); sisi = lambda s: ((s, 1),)
    kepala, roset, tudung, papan = ukir('kepala', lod, True), ukir('roset', lod, sisi=utuh), ukir('tudung', lod), ukir('jendela', lod); konsol = {n: ukir('konsol', lod, sisi=utuh, pakai=lambda q, n=n: q['n'].startswith(n)) for n in ('panjang', 'pendek')}
    for x in (-3 * tx, -tx, tx, 3 * tx):
        gabung(m, kepala, (x, 6.5, 2.4)); gabung(m, roset, (x, 8.68, z1 + .07), .27); lod or m.lathe(B, [(.1, 0), (.07, .06), (0, .08)], 8, V(x, 7.67, z1 + .05), U('putih'), axis=V(0, 0, 1), ref=V(1, 0, 0))
        for s in (-1, 1): abs(x + s) < 3 * tx and gabung(m, ukir('cuping', lod, sisi=sisi(s)), (x + s * .46, 8.35, 2.4))
    for cx in X:
        gabung(m, roset, (cx, YF - .36, z1 + .09), .3); gabung(m, roset, (cx, YF + 5.9, z1 + .03), .44)
        k = 16 if lod == 0 else 8; m.lathe(B, [(.43, 0), (.43, .1), (.3, .1)], k, V(cx, YF - .36, z1), U('hijau'), axis=V(0, 0, 1), ref=V(1, 0, 0)); lod or m.lathe(B, [(.56, 0), (.52, .07), (.44, .04)], k, V(cx, YF + 5.9, z1), U('emas'), axis=V(0, 0, 1), ref=V(1, 0, 0))
        a = YF + .38; zp = z1 - .14; gabung(m, papan, (cx, a, zp))
        for s in (-1, 1):       # tiang kecil berpasangan di antara lubang jendela, dengan balok beroset di atasnya
            for e, r in ((.575, .06), (.735, .06), (1.42, .06)): m.lathe(B, [(.085, 0), (.085, .12), (r, .2), (r, 1.95), (.1, 2.12), (.1, 2.2)], 6 if lod == 0 else 4, V(cx + s * e, a, zp + .03), U('putih'))
            balok(m, 'putih', cx + s * .655 - .17, cx + s * .655 + .17, a + 2.2, a + 2.55, zp - .02, zp + .13); balok(m, 'emas', cx + s * .655 - .1, cx + s * .655 + .1, a + 2.28, a + 2.47, zp + .12, zp + .145)
    n = 14; d = 2 * H1 / n; gold = U('emas')
    for i in range(n): gabung(m, tudung, (-H1 + (i + .5) * d, YK + .03, FP))
    # konsol di sela relung: panjang mengapit tiap kelompok (1, 4, 4, 4, 1 relung), sisanya pendek; paku bundar di bawah tiap relung
    for i in range(n + 1): x = -H1 + i * d; panjang = i in (1, 5, 9, 13); gabung(m, konsol['panjang' if panjang else 'pendek'], (min(H1 - .16, max(-H1 + .16, x)), YK, z1))
    for i in range(n): lod or m.lathe(B, [(.13, 0), (.1, .08), (0, .12)], 6, V(-H1 + (i + .5) * d, YK - .42, z1), U('putih'), axis=V(0, 0, 1), ref=V(1, 0, 0))
    for s in (-1, 1): gabung(m, ukir('gulung', lod, sisi=sisi(s)), (s * 9.8, 25.5, FP)); gabung(m, ukir('daun', lod, sisi=sisi(s)), (s * 10.95, 25.16, FP - .25), 1.05)
    for cx in X:        # lampu gantung serambi: kubah gelap dan tiga tingkat kaca susu
        p, k = V(cx, 6.9, .3), 10 if lod == 0 else 6; m.lathe(B, [(.02, 1.95), (.02, 7.1)], 4, p, U('emas')); m.lathe(B, [(0, 0), (.22, .05), (.46, .18), (.46, .24)], k, p, U('emas')); m.lathe(B, [(.44, .24), (.44, .62), (.36, .66), (.36, 1.02), (.27, 1.06), (.27, 1.42)], k, p, U('putih')); m.lathe(B, [(.33, 1.42), (.3, 1.6), (.13, 1.85), (.0, 1.97)], k, p, U('emas'))
    return m


# ---------------------------------------------------------------- fasad Mas'a, setinggi 30 m (docs/RISET-FASAD.md, "Fasad Mas'a")
# Dari foto udara dan satelit 2019: dinding panjang yang lurus, lengkung besar tiap ±10 m dengan jendela bertingkat di dalamnya, pelipit, deret jendela kecil, tembok atap putih berlubang tiga-tiga.
# Rincian di dalam lengkung, pintu dan gerbangnya PERKIRAAN: foto dekat dari pelataran timur belum ditemukan. Ukurannya sama dengan src/game/render/haram/fasadMasaa.ts.
HM = 30.0; MS_LEBAR = {'ms_lengkung': 9.85, 'ms_pintu': 4.5, 'ms_gerbang': 17.0, 'ms_muka': 13.0, 'ms_mezanin': 4.5}; MS_SAMBUNG = {'ms_polos': 1.0, 'ms_atas': 9.85, 'ms_sudut': 1.9, 'ms_safa': 41.0, 'ms_kubah': 29.0, 'ms_marwah': 36.0}
MZ, ATAP = .55, 20.4        # tonjolan muka dinding dari dasar relung, dan awal mahkota
MS_R, MS_YS = 3.55, 15.4    # jari-jari dan kaki lengkung besar
MS_GERBANG = {'half': 5.0, 'kaki': 4.4, 'puncak': 8.6}; MS_MUKA = {'half': 5.3, 'h': 5.0}; MS_MEZ = (5.25, 8.85)
def isi_ms(m, n, cx, L, bawah, z, du, dv):
    """`isi_lengkung` dengan kolom yang dibelah tepat di batas petak gambarnya, supaya polanya tidak tertarik di puncak lengkung"""
    r = -L[0][0]; out = [L[0]]
    for p, q in zip(L, L[1:]):
        k = math.floor((p[0] + r) / du + 1e-4) + 1
        while -r + k * du < q[0] - 1e-3: x = -r + k * du; out.append((x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]))); k += 1
        out.append(q)
    isi_lengkung(m, n, cx, out, bawah, z, du, dv)
def lis(m, n, W, y0, y1, z, per, tepi='putih', q=1.0):
    """pita mendatar selebar `W` di muka `z`, gambarnya berulang tiap ±`per` m"""
    k = max(1, round(W / per)); w = W / k; f = min(1, W / per) if k == 1 else 1
    for i in range(k): muka(m, n, -W / 2 + i * w, -W / 2 + (i + 1) * w, y0, y1, z, (0, 0, f, q))
    rata(m, tepi, -W / 2, W / 2, y1, 0, z); rata(m, tepi, -W / 2, W / 2, y0, 0, z, False)
def jendela_kecil(m, cx, Z):
    """tiga jendela kecil di bawah pelipit"""
    balok(m, 'krem', cx - 1.95, cx + 1.95, 22.55, 25.75, Z, Z + .08, 'putih'); balok(m, 'putih', cx - 2.05, cx + 2.05, 22.4, 22.62, Z, Z + .24)
    for i in (-1, 0, 1): c = cx + i * 1.2; L = lancip(.4, 24.5, 25.15, 4); isi_ms(m, 'gelap_pintu', c, L, 23.0, Z + .1, 1.2, 1.2); bingkai(m, c, L, lancip(.5, 24.5, 25.32, 4), Z + .08, Z + .16, ('putih',)); [balok(m, 'putih', c + s * .45 - .05, c + s * .45 + .05, 23.0, 24.5, Z + .08, Z + .16, atas=False, bawah=False) for s in (-1, 1)]
def mahkota(m, W, Z=MZ, jendela=True):
    """bagian atas dinding: fris, deret jendela kecil, lis bergigi, pelipit, dan tembok atap berlubang tiga-tiga"""
    lis(m, 'fris', W, ATAP, 21.9, Z + .12, 4.6, 'hijau'); ubin(m, 'marmer', -W / 2, W / 2, 21.9, 26.3, Z, 4, 5.6, -W / 2)
    lis(m, 'gigi', W, 26.3, 26.9, Z + .26, 3); lis(m, 'kaki', W, 26.9, 27.5, Z + .42, 3); ubin(m, 'putih', -W / 2, W / 2, 27.5, 29.7, Z + .12, 5, 2.2, -W / 2); balok(m, 'putih', -W / 2, W / 2, 29.7, HM + .12, -.3, Z + .26)
    if not jendela: return
    k = max(1, round(W / 9.85))
    for i in range(k):
        cx = (i - (k - 1) / 2) * W / k; jendela_kecil(m, cx, Z)
        for j in (-1, 0, 1): x = cx + j * 1.35; muka(m, 'gelap_pintu', x - .45, x + .45, 28.1, 29.2, Z + .13, (0, 0, .5, .6)); balok(m, 'krem', x - .55, x + .55, 27.98, 28.1, Z + .12, Z + .2)
def dasar_ms(m, W, bolong=None):
    x = -W / 2
    for a, b in (bolong or []) + [(W / 2, W / 2)]:
        if a > x + 1e-3: balok(m, 'granit', x, a, 0, ALAS, 0, MZ + .1, 'granit', bawah=False)
        x = b
def ms_lengkung():
    """petak utama: lengkung besar yang menjorok, tiga jendela lancip di tingkat bawah, ambang berukir, dan satu jendela kisi besar di atasnya"""
    W = MS_LEBAR['ms_lengkung']; m = Mesh(); w, r = W / 2, MS_R; L, L1, L2 = (dua_pusat(r, MS_YS - .9, MS_YS, 9, t, k=1) for t in (0, .5, .62)); mahkota(m, W); dasar_ms(m, W)
    lubang(m, 'marmer', -w, w, ALAS, ATAP, MZ, 0, L, 4, 5.6, ALAS, MZ, 'krem'); bingkai(m, 0, L, L1, MZ, MZ + .1, ('putih', 'tua')); bingkai(m, 0, L1, L2, MZ, MZ + .13, ('hijau',))
    for s in (-1, 1):       # kaki bingkai dan kepala tiangnya
        a, b = sorted((s * r, s * (r + .5))); balok(m, 'krem', a, b, ALAS, MS_YS - 1.3, MZ, MZ + .1, 'krem', (0, 0, .5, 1), atas=False, bawah=False); balok(m, 'putih', a - .08, b + .08, MS_YS - 1.3, MS_YS - .9, MZ, MZ + .22)
    # tingkat bawah
    c = 2 * r / 3; balok(m, 'putih', -r, r, ALAS, 2.2, 0, .32, 'putih'); J = lancip(.82, 6.6, 8.3, 5)
    for i in (-1, 0, 1):
        x = i * c; ubin(m, 'kisi', x - .84, x + .84, 2.2, 6.6, .03, 1.05, 1.05, x - .84, 2.2); isi_ms(m, 'kisi', x, J, 6.6, .03, 1.05, 1.05); lubang(m, 'lozenge', x - c / 2, x + c / 2, 2.2, 9.2, .2, x, J, 1.3, 1.3, 2.2, .17, 'putih')
    for x in (-c / 2, c / 2): balok(m, 'putih', x - .1, x + .1, 2.2, 9.2, .2, .32, atas=False, bawah=False)
    # ambang di antara kedua tingkat
    balok(m, 'putih', -r, r, 9.2, 9.5, 0, .44); [balok(m, 'ukir', -r + i * r / 2, -r + (i + 1) * r / 2, 9.5, 10.6, 0, .36, 'putih', (0, 0, 1, .62), atas=False, bawah=False) for i in range(4)]; balok(m, 'putih', -r, r, 10.6, 10.95, 0, .5); balok(m, 'hijau', -r, r, 10.95, 11.05, 0, .4)
    # jendela besar di tingkat atas
    K = dua_pusat(r + .05, MS_YS - .1, MS_YS, 6, k=1); ubin(m, 'kisi', -r, r, 11.05, 15.35, .03, 2 * r / 5, 4.3 / 3, -r, 11.05); isi_ms(m, 'kisi', 0, K, 15.35, .03, 2 * r / 5, 4.3 / 3)
    for x in (-1.2, 1.2): balok(m, 'putih', x - .13, x + .13, 11.05, 18.75, .03, .3, atas=False, bawah=False)
    balok(m, 'putih', -r, r, 15.2, 15.5, .03, .26); return m
def relung(m, W, y1):
    """pilaster di kiri-kanan petak pintu dan dinding relungnya, dari tanah sampai `y1`"""
    for s in (-1, 1):
        a, b = sorted((s * (W / 2 - .32), s * W / 2)); ubin(m, 'marmer', a, b, ALAS, y1, MZ, 4, 5.6, a); balok(m, 'granit', a, b, 0, ALAS, 0, MZ + .1, 'granit', bawah=False); y = ALAS
        while y < y1 - 1e-3: e = min(y1, y + 5.6); samping(m, 'marmer', s * (W / 2 - .32), y, e, .05, MZ, -s, (0, 0, .15, (e - y) / 5.6)); y = e
    rata(m, 'putih', -W / 2 + .32, W / 2 - .32, y1, .05, MZ, False); balok(m, 'putih', -W / 2, W / 2, y1, y1 + .35, MZ, MZ + .22)
def atas_pintu(m, W, y0):
    """dinding di atas relung pintu, dengan satu jendela lancip tinggi"""
    J = lancip(.95, 16.4, 18.3, 6); w = W / 2; lubang(m, 'marmer', -w, w, y0, ATAP, MZ, 0, J, 4, 5.6, y0 + 1.4, .4, 'krem'); ubin(m, 'kisi', -.97, .97, y0 + 1.4, 16.4, MZ - .38, 1.05, 1.05, -.97, y0 + 1.4); isi_ms(m, 'kisi', 0, J, 16.4, MZ - .38, 1.05, 1.05)
    bingkai(m, 0, J, lancip(1.25, 16.4, 18.75, 6), MZ, MZ + .1, ('putih', 'tua')); balok(m, 'putih', -1.3, 1.3, y0 + 1.15, y0 + 1.4, MZ, MZ + .26)
def ms_pintu():
    """petak pintu bernomor di relung dangkal; pintunya sama dengan pintu bernomor bangunan utama"""
    W = MS_LEBAR['ms_pintu']; m = Mesh(); w = PINTU_W; relung(m, W, 9.6); x = W / 2 - .32; [ubin(m, 'marmer', a, b, 0, 9.6, .06, 4, 5.6, a) for a, b in ((-x, -w), (w, x))]; ubin(m, 'marmer', -w, w, 8.9, 9.6, .06, 4, 5.6); kusen_pintu(m, False); atas_pintu(m, W, 9.6); mahkota(m, W, jendela=False); return m
def ms_mezanin():
    """petak Pintu 15 di atas bordes tangga luar"""
    W = MS_LEBAR['ms_mezanin']; m = Mesh(); w, (y0, y1) = 1.4, MS_MEZ; relung(m, W, 10.4); x = W / 2 - .32; [ubin(m, 'marmer', a, b, 0, 10.4, .06, 4, 5.6, a) for a, b in ((-x, -w), (w, x))]; ubin(m, 'marmer', -w, w, 0, y0, .06, 4, 5.6); ubin(m, 'marmer', -w, w, y1, 10.4, .06, 4, 5.6)
    for s in (-1, 1): samping(m, 'krem', s * w, y0, y1, -.34, .06, -s)
    rata(m, 'krem', -w, w, y1, -.34, .06, False); atas_pintu(m, W, 10.4); mahkota(m, W, jendela=False); return m
def tiga_lancip(m, X, r, y0, ys, yt, dalam=.4):
    """jendela kisi lancip di muka dinding (lubangnya dibuat pemanggil)"""
    J = lancip(r, ys, yt, 6)
    for x in X: ubin(m, 'kisi', x - r - .02, x + r + .02, y0, ys, MZ - dalam + .02, 1.05, 1.05, x - r, y0); isi_ms(m, 'kisi', x, J, ys, MZ - dalam + .02, 1.05, 1.05); bingkai(m, x, J, lancip(r + .3, ys, yt + .45, 6), MZ, MZ + .1, ('putih', 'tua')); balok(m, 'putih', x - r - .35, x + r + .35, y0 - .28, y0, MZ, MZ + .28)
def punggung_lengkung(m, L, x1, y1, z, bawah):
    """muka dalam dinding berlubang lengkung, menghadap ke dalam bangunan"""
    a, b, c, d = U('krem'); T = [(a, b), (c, b), (c, d), (a, d)]; r = -L[0][0]
    for s in (-1, 1): e, f = sorted((s * r, s * x1)); m.quad(B, [V(f, bawah, z), V(e, bawah, z), V(e, y1, z), V(f, y1, z)], T)
    for p, q in zip(L, L[1:]):
        if q[0] - p[0] > 1e-4: m.quad(B, [V(q[0], q[1], z), V(p[0], p[1], z), V(p[0], y1, z), V(q[0], y1, z)], T)
def ms_gerbang():
    """gerbang Bab As-Salam dan An-Nabi: bukaan lengkung lancip 10 m yang rata dengan dinding; di foto udara dan satelit tidak ada menara gerbang yang menonjol di sisi ini"""
    W, g = MS_LEBAR['ms_gerbang'], MS_GERBANG; m = Mesh(); w, r = W / 2, g['half']; L = lancip(r, g['kaki'], g['puncak'], 9); dasar_ms(m, W, [(-r, r)]); D = -.7
    lubang(m, 'marmer', -w, w, 0, 14.9, MZ, 0, L, 4, 5.6, 0, MZ - D, 'krem'); bingkai(m, 0, L, lancip(r + .8, g['kaki'], g['puncak'] + 1, 9), MZ, MZ + .12, ('putih', 'tua')); bingkai(m, 0, lancip(r + .8, g['kaki'], g['puncak'] + 1, 9), lancip(r + .95, g['kaki'], g['puncak'] + 1.2, 9), MZ, MZ + .15, ('hijau',))
    for s in (-1, 1):
        a, b = sorted((s * r, s * (r + .8))); balok(m, 'krem', a, b, ALAS, g['kaki'] - .5, MZ, MZ + .12, 'krem', (0, 0, .6, 1), atas=False, bawah=False); balok(m, 'putih', a - .08, b + .08, g['kaki'] - .5, g['kaki'], MZ, MZ + .26)
        x = s * 7.2; balok(m, 'krem', x - .62, x + .62, 3.6, 9.4, MZ, MZ + .06, 'putih'); ubin(m, 'kisi', x - .5, x + .5, 3.8, 9.2, MZ + .07, 1.05, 1.05, x - .5, 3.8); balok(m, 'putih', x - .75, x + .75, 3.35, 3.6, MZ, MZ + .26)
    X = (-5.2, 0, 5.2); J = lancip(1.0, 17.7, 19.3, 6); e = W / 3
    for x in X: lubang(m, 'marmer', x * (e / 5.2) - e / 2, x * (e / 5.2) + e / 2, 14.9, ATAP, MZ, x, J, 4, 5.6, 15.5, .4, 'krem')
    tiga_lancip(m, X, 1.0, 15.5, 17.7, 19.3); mahkota(m, W); punggung_lengkung(m, L, r + .3, 12.0, D, 0); return m
def ms_muka():
    """muka masuk bangunan eskalator dan tangga: bukaan lebar di bawah, tiga jendela tinggi di atasnya"""
    W, g = MS_LEBAR['ms_muka'], MS_MUKA; m = Mesh(); w, h, y = W / 2, g['half'], g['h']; dasar_ms(m, W, [(-h, h)])
    for s in (-1, 1): a, b = sorted((s * h, s * w)); ubin(m, 'marmer', a, b, 0, y, MZ, 4, 5.6, a); samping(m, 'krem', s * h, 0, y, -.4, MZ, -s)
    rata(m, 'krem', -h, h, y, -.4, MZ, False); balok(m, 'emas', -h, h, y, y + .3, MZ, MZ + .12, 'emas'); ubin(m, 'marmer', -w, w, y, 9.6, MZ, 4, 5.6, -w); balok(m, 'putih', -w, w, 9.6, 9.95, MZ, MZ + .3)
    X = (-4.0, 0, 4.0); J = lancip(1.25, 16.6, 18.7, 6); e = W / 3
    for i, x in enumerate(X): lubang(m, 'marmer', -w + i * e, -w + (i + 1) * e, 9.6, ATAP, MZ, x, J, 4, 5.6, 11.2, .4, 'krem')
    tiga_lancip(m, X, 1.25, 11.2, 16.6, 18.7); mahkota(m, W); return m
def ms_polos(): m = Mesh(); W = MS_SAMBUNG['ms_polos']; dasar_ms(m, W); ubin(m, 'marmer', -W / 2, W / 2, ALAS, ATAP, MZ, 4, 5.6, -W / 2); mahkota(m, W, jendela=False); return m
def ms_atas(): m = Mesh(); mahkota(m, MS_SAMBUNG['ms_atas']); return m
def ms_sudut(lod=0):
    """pilar sudut persegi yang menutup pertemuan dua dinding; asalnya tepat di sudut garis dinding"""
    m = Mesh(); r = MS_SAMBUNG['ms_sudut'] / 2
    for i in range(4):
        c, s = math.cos(i * math.pi / 2), math.sin(i * math.pi / 2)
        for y0, y1, n, d, dv in ((0, ALAS, 'granit', .1, 9), (ALAS, ATAP, 'marmer', 0, 5.6), (ATAP, 21.9, 'fris', .06, 9), (21.9, 26.3, 'marmer', 0, 5.6), (26.3, 26.9, 'gigi', .16, 9), (26.9, 27.5, 'kaki', .3, 9), (27.5, HM + .12, 'putih', .06, 9)):
            y = y0
            while y < y1 - 1e-3:
                e = min(y1, y + dv); q = r + d; u = U(n, 0, 0, .48 if n in ('marmer', 'fris', 'gigi', 'kaki') else 1, (e - y) / dv if dv < 9 else 1); f = lambda x, v: V(c * x + s * q, v, -s * x + c * q)
                m.quad(B, [f(-q, y), f(q, y), f(q, e), f(-q, e)], [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]); y = e
            if d and lod == 0 and i == 0:
                for yy, up in ((y0, False), (y1, True)): rata(m, 'putih', -r - d, r + d, yy, -r - d, r + d, up)
    rata(m, 'putih', -r - .06, r + .06, HM + .12, -r - .06, r + .06); return m
# ujung Safa: dinding setinggi 30 m yang membulat, dari pojok ke pojok dinding selatan, dan kubah tembaga berleher jendela di atasnya (docs/RISET-FASAD.md, "Ujung Safa"). Angkanya sama dengan src/game/config/ujungSafa.ts
SAFA = {'half': 20.5, 'tonjol': 12.0, 'kubah': 14.5, 'leher': 4.2, 'puncak': 10.0}
SF_R = (SAFA['half'] ** 2 + SAFA['tonjol'] ** 2) / (2 * SAFA['tonjol']); SF_A = math.asin(SAFA['half'] / SF_R); SF_L = MS_LEBAR['ms_lengkung']; SF_N = (2 * SF_A * SF_R - 3 * SF_L) / 4
def lengkungkan(ke, dari, s0, R, cz, maks=3.0):
    """salin mesh datar `dari` ke `ke`, dilengkungkan mengelilingi sumbu tegak di (0, cz): x menjadi jarak di sepanjang busur dari `s0`, z jarak ke luar dari jari-jari `R`; bidang yang lebar dibelah supaya ikut membulat"""
    def P(v): a = (s0 + v.x) / R; return V((R + v.z) * math.sin(a), v.y, (R + v.z) * math.cos(a) + cz)
    for mat, idx, uv in dari.f:
        p = [dari.v[i] for i in idx]; X = [q.x for q in p]; k = max(1, math.ceil((max(X) - min(X)) / maks - 1e-6))
        if k == 1 or len(p) != 4: ke.quad(mat, [P(q) for q in p], uv); continue
        L = lambda a, b, t: a + (b - a) * t; M2 = lambda a, b, t: (L(a[0], b[0], t), L(a[1], b[1], t)); d = 0 if abs(p[1].x - p[0].x) + abs(p[2].x - p[3].x) >= abs(p[3].x - p[0].x) + abs(p[2].x - p[1].x) else 1; p, uv = p[d:] + p[:d], list(uv[d:]) + list(uv[:d])
        for j in range(k): a, b = j / k, (j + 1) / k; ke.quad(mat, [P(L(p[0], p[1], a)), P(L(p[0], p[1], b)), P(L(p[3], p[2], b)), P(L(p[3], p[2], a))], [M2(uv[0], uv[1], a), M2(uv[0], uv[1], b), M2(uv[3], uv[2], b), M2(uv[3], uv[2], a)])
def sf_sempit():
    """petak sempit di antara lengkung besar: jendela lancip di bawah, ambang berukir, jendela berlengkung batu selang-seling di atas"""
    W = SF_N; m = Mesh(); w = W / 2; dasar_ms(m, W); E, J, K = lancip(.95, 6.6, 8.4, 5), dua_pusat(1.0, 16.4, 17.2, 7, k=2), dua_pusat(1.0, 16.4, 17.2, 7, .5, k=2)
    lubang(m, 'marmer', -w, w, ALAS, 10.2, MZ, 0, E, 4, 5.6, 2.3, .42, 'krem'); ubin(m, 'kisi', -.97, .97, 2.3, 6.6, MZ - .4, 1.05, 1.05, -.97, 2.3); isi_ms(m, 'kisi', 0, E, 6.6, MZ - .4, 1.05, 1.05); bingkai(m, 0, E, lancip(1.25, 6.6, 8.85, 5), MZ, MZ + .1, ('krem',))
    for q in (-1.1, 1.1): balok(m, 'krem', q - .15, q + .15, 2.3, 6.6, MZ, MZ + .1, atas=False, bawah=False)
    balok(m, 'ukir', -1.25, 1.25, 1.2, 2.3, MZ, MZ + .16, 'putih', (0, 0, 1, .45)); balok(m, 'putih', -1.4, 1.4, 2.3, 2.5, MZ, MZ + .3); balok(m, 'putih', -1.55, 1.55, 10.2, 10.5, MZ, MZ + .32); balok(m, 'ukir', -1.4, 1.4, 10.5, 11.6, MZ, MZ + .14, 'putih', (0, 0, 1, .45))
    lubang(m, 'marmer', -w, w, 10.2, ATAP, MZ, 0, J, 4, 5.6, 12.4, .42, 'krem'); ubin(m, 'kisi', -1.0, 1.0, 12.4, 17.1, MZ - .4, 1.05, 1.05, -1.0, 12.4); isi_ms(m, 'kisi', 0, dua_pusat(1.02, 17.1, 17.2, 6, k=1), 17.1, MZ - .4, 1.05, 1.05); bingkai(m, 0, J, K, MZ, MZ + .12, ('putih', 'tua'))
    for q in (-1, 1):
        a, b = sorted((q, q * 1.5))
        for i in range(5): muka(m, 'tua' if i % 2 else 'putih', a, b, 12.4 + i * .8, 13.2 + i * .8, MZ + .12); samping(m, 'putih', q * 1.5, 12.4 + i * .8, 13.2 + i * .8, MZ, MZ + .12, q)
    balok(m, 'putih', -1.7, 1.7, 12.1, 12.4, MZ, MZ + .28); mahkota(m, W, jendela=False); jendela_kecil(m, 0, MZ); return m
def atap_safa(m, k=16):
    """atap di antara dinding ujung dan busurnya"""
    P = [(SF_R * math.sin(-SF_A + 2 * SF_A * i / k), SF_R * math.cos(-SF_A + 2 * SF_A * i / k) + SAFA['tonjol'] - SF_R) for i in range(k + 1)]; a, b, c, d = U('krem')
    for p, q in zip(P, P[1:]): m.quad(B, [V(p[0], 29.6, p[1]), V(q[0], 29.6, q[1]), V(q[0], 29.6, -.5), V(p[0], 29.6, -.5)], [(a, b), (c, b), (c, d), (a, d)])
def ms_safa():
    m = Mesh(); s = -SF_A * SF_R; kolom = ms_lengkung()
    for x in (-MS_R - 1.0, MS_R + 1.0): tiang(kolom, x, MZ + .36, ALAS, MS_YS - .9, .3, 'putih', 8); balok(kolom, 'granit', x - .42, x + .42, 0, ALAS, 0, MZ + .8, 'granit', bawah=False); balok(kolom, 'putih', x - .45, x + .45, MS_YS - .9, MS_YS - .3, MZ, MZ + .85)
    for bagian, w in ((sf_sempit(), SF_N), (kolom, SF_L), (sf_sempit(), SF_N), (kolom, SF_L), (sf_sempit(), SF_N), (kolom, SF_L), (sf_sempit(), SF_N)): lengkungkan(m, bagian, s + w / 2, SF_R, SAFA['tonjol'] - SF_R); s += w
    atap_safa(m); return m
def ms_kubah(lod=0):
    """kubah ujung Safa: leher bundar dengan dua belas jendela berlengkung di antara tiang tempel, pelipit, kubah tembaga landai, dan pucuk emas. Asal: pusat kubah di permukaan atap"""
    m = Mesh(); R, h, H1 = SAFA['kubah'], SAFA['leher'], SAFA['puncak']; n = 12; W = 2 * math.pi * (R - .5) / n; p = Mesh(); w = W / 2; r = 2.35; N = (6, 3, 2)[lod]; L = dua_pusat(r, .5, 1.05, N, k=1)
    if lod == 2: muka(p, 'putih', -w, w, 0, h - .5, 0); isi_lengkung(p, 'gelap_pintu', 0, L, .5, .03, 1.6, 1.6)
    else:
        lubang(p, 'putih', -w, w, 0, h - .5, 0, 0, L, 4, 5, .5, .35 if lod == 0 else 0, 'krem'); isi_ms(p, 'gelap_pintu', 0, L, .5, -.33 if lod == 0 else .01, 2.4, 2.4); balok(p, 'putih', -w - .22, -w + .22, 0, h - .5, 0, .22, atas=False, bawah=False)
        if lod == 0: bingkai(p, 0, L, dua_pusat(r, .5, 1.05, N, .2, k=1), 0, .08, ('krem',)); [balok(p, 'putih', x - .06, x + .06, .5, 3.4, -.33, -.2, atas=False, bawah=False) for x in (-.8, .8)]
    lis(p, 'kaki', W, h - .5, h, .5, 4); g = (3, 2, 1)[lod]
    for i in range(n): lengkungkan(m, p, i * W, R - .5, 0, (2.5, 4, 8)[lod])
    k = 24; J = (5, 2, 1)[lod]; naik = H1 - h; Rb = ((R + .1) ** 2 + naik ** 2) / (2 * naik); a1 = math.asin((R + .1) / Rb); t = U('tembaga')
    for i in range(k):
        for j in range(J):
            q0, q1 = a1 * (1 - j / J), a1 * (1 - (j + 1) / J); P = [(Rb * math.sin(q), H1 - Rb * (1 - math.cos(q)), e * math.tau / k) for q, e in ((q0, i), (q0, i + 1), (q1, i + 1), (q1, i))]; V4 = [V(x * math.sin(e), y, x * math.cos(e)) for x, y, e in P]; u = [(t[0], t[1] + (t[3] - t[1]) * j / J), (t[2], t[1] + (t[3] - t[1]) * j / J), (t[2], t[1] + (t[3] - t[1]) * (j + 1) / J), (t[0], t[1] + (t[3] - t[1]) * (j + 1) / J)]
            m.quad(B, V4 if j < J - 1 else V4[:3], u if j < J - 1 else u[:3])
    if lod < 2: m.lathe(B, [(1.1, 0), (.9, .3), (.25, .6), (.55, 1.1), (.2, 1.6), (.4, 2.0), (.12, 2.5), (0, 3.4)], 10 if lod == 0 else 6, V(0, H1 - .1, 0), U('emas'))
    return m
# kubah segi delapan ujung Marwah: denah, tinggi dan atap limasnya dari peta, susunan lengkungnya dari foto udara 2019 (F3; docs/RISET-FASAD.md, "Kubah Marwah"). Angkanya sama dengan src/game/config/ujungMarwah.ts
MARWAH = {'sudut': 19.1, 'dinding': 18.1, 'cucuran': 9.0, 'puncak': 14.0, 'lengkung': 3}
def ms_marwah(lod=0):
    """dinding segi delapan dengan tiga jendela lengkung di tiap sisi, melebar bertingkat di bawah cucuran, atap limas tembaga, dan pucuk emas. Asal: pusat di permukaan atap; satu sisi datar menghadap +z"""
    m = Mesh(); R, Rd, HC, HT, g = (MARWAH[k] for k in ('sudut', 'dinding', 'cucuran', 'puncak', 'lengkung')); q8 = math.pi / 8; ap = Rd * math.cos(q8); w = Rd * math.sin(q8); HD = 7.2; P3 = 3.5; r = 1.32; ys = 4.85; N = (4, 2, 2)[lod]
    L = dua_pusat(r, ys - .01, ys, N, k=1); p = Mesh(); a = g * P3 / 2; dalam = .4 if lod == 0 else 0
    for s in (-1, 1): x0, x1 = sorted((s * a, s * w)); ubin(p, 'putih', x0, x1, 0, HD, 0, 20, 20)
    for i in range(g):
        c = (i - (g - 1) / 2) * P3
        if lod == 2: ubin(p, 'putih', c - P3 / 2, c + P3 / 2, 0, HD, 0, 20, 20); isi_lengkung(p, 'gelap_pintu', c, L, .9, .05, 2.7, 2.7); continue
        lubang(p, 'putih', c - P3 / 2, c + P3 / 2, 0, HD, 0, c, L, 20, 20, .9, dalam, 'krem'); isi_ms(p, 'gelap_pintu', c, L, .9, -.38 if lod == 0 else .02, 2.7, 2.7)
        if lod == 0: bingkai(p, c, L, dua_pusat(r, ys - .01, ys, N, .24, k=1), 0, .1, ('krem',)); muka(p, 'putih', c - .07, c + .07, .9, 6.2, -.3); muka(p, 'putih', c - r, c + r, 3.4, 3.54, -.3)
    def letak(v, k): t = k * math.pi / 4; z = ap + v.z; return V(z * math.sin(t) + v.x * math.cos(t), v.y, z * math.cos(t) - v.x * math.sin(t))
    for k in range(8):
        for mat, idx, uv in p.f: m.quad(mat, [letak(p.v[i], k) for i in idx], uv)
    kel = lambda rr, y, t: V(rr * math.sin(t), y, rr * math.cos(t))
    # kaki, lalu dinding yang melebar bertingkat sampai cucuran
    tingkat = [(Rd + .25, 0, Rd + .25, .45, 'krem'), (Rd + .25, .45, Rd, .55, 'putih'), (Rd, HD, Rd + .18, HD + .15, 'krem'), (Rd + .18, HD + .15, Rd + .18, HD + .5, 'putih'), (Rd + .18, HD + .5, Rd + .6, HD + .95, 'krem'), (Rd + .6, HD + .95, Rd + .6, HD + 1.25, 'putih'), (Rd + .6, HD + 1.25, R, HC - .3, 'krem'), (R, HC - .3, R, HC, 'putih')] if lod < 2 else [(Rd, HD, R, HC - .3, 'krem'), (R, HC - .3, R, HC, 'putih')]
    J = (2, 1, 1)[lod]; b = U('tembaga'); e = U('tembaga', 0, 0, .06, 1)
    for k in range(8):
        t0, t1 = (k - .5) * math.pi / 4, (k + .5) * math.pi / 4
        for r0, y0, r1, y1, n in tingkat: u = U(n, .05, .05, .95, .95); m.quad(B, [kel(r0, y0, t0), kel(r0, y0, t1), kel(r1, y1, t1), kel(r1, y1, t0)], [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])])
        for j in range(J):
            f0, f1 = 1 - j / J, 1 - (j + 1) / J; T = [kel(R * f0, HT - (HT - HC) * f0, t0), kel(R * f0, HT - (HT - HC) * f0, t1), kel(R * f1, HT - (HT - HC) * f1, t1), kel(R * f1, HT - (HT - HC) * f1, t0)]; x = lambda f, s: b[0] + (b[2] - b[0]) * (.5 + s * f * .45); y = lambda f: b[1] + (b[3] - b[1]) * (1 - f)
            u = [(x(f0, -1), y(f0)), (x(f0, 1), y(f0)), (x(f1, 1), y(f1)), (x(f1, -1), y(f1))]; m.quad(B, T if f1 > 0 else T[:3], u if f1 > 0 else u[:3])
        if lod < 2:      # bubungan tipis di tiap rusuk atap, dari dua bidang miring
            d = .3 / R; puncak = lambda f, h, s: kel(R * f, HT - (HT - HC) * f + h, t0 + (s * d / max(f, .08)))
            for s in (-1, 1): Q = [puncak(1, .02, s), puncak(1, .16, 0), puncak(.08, .16, 0), puncak(.08, .02, s)]; m.quad(B, Q if s < 0 else Q[::-1], [(e[0], e[1]), (e[2], e[1]), (e[2], e[3]), (e[0], e[3])])
    if lod < 2: m.lathe(B, [(1.5, 0), (1.55, .35), (1.05, .6), (1.35, 1.2), (1.25, 1.75), (.6, 2.35), (.25, 2.7), (.42, 3.05), (.14, 3.4), (0, 4.1)], 12 if lod == 0 else 6, V(0, HT - .35, 0), U('emas', .2, .2, .8, .8))
    return m
# tiga kubah di atap sayap Raja Fahd. Letak dan garis tengahnya dari peta (config/fahd.ts); puncaknya (33 m) juga dari peta, jumlah lengkung lehernya (24), lebar bukaannya dan dua belas bidang hijau di pitanya dihitung dari foto udara 2019 (F3); angka 32 dari Archnet dipakai di sisi dalam. Gaya leher, pita dan alasnya dari render F11 (docs/RISET-FASAD.md)
KUBAH_ATAP = {'alas': 8.4, 'leher': 7.0, 'puncak': 12.0, 'jendela': 24}
def fs_kubah(lod=0):
    """alas segi delapan miring, leher bertiang dengan 24 lengkung berbatu selang-seling dan daun kayu berukir, pelipit melebar, pita berbidang hijau, kubah tembaga cokelat, dan pucuk emas bersabit. Asal: pusat di permukaan atap"""
    m = Mesh(); Ra, R, HT = KUBAH_ATAP['alas'], KUBAH_ATAP['leher'], KUBAH_ATAP['puncak']; n = KUBAH_ATAP['jendela']; W = math.tau * R / n; w = W / 2; YA = .95; r, ys = .58, YA + 2.35; YT = YA + 4.05
    kel = lambda rr, y, t: V(rr * math.sin(t), y, rr * math.cos(t))
    for i in range(8):
        t0, t1 = (i - .5) * math.tau / 8, (i + .5) * math.tau / 8
        for (r0, y0), (r1, y1), warna in (((Ra, 0), (Ra, .5), 'krem'), ((Ra, .5), (7.75, YA), 'krem'), ((7.75, YA), (6.6, YA), 'putih')):
            u = U(warna); m.quad(B, [kel(r0, y0, t0), kel(r0, y0, t1), kel(r1, y1, t1), kel(r1, y1, t0)], [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])])
    p = Mesh(); N = (5, 2, 2)[lod]; L = dua_pusat(r, ys - .01, ys, N, k=1); d = -.22 if lod == 0 else .012; a, b, c, e = U('kayu')
    if lod == 2: muka(p, 'putih', -w, w, YA, YT, 0)
    else: lubang(p, 'putih', -w, w, YA, YT, 0, 0, L, 4, 5, YA, .22 if lod == 0 else 0, 'krem')
    hp = L[len(L) // 2][1]; uv = lambda x, y: (a + (c - a) * (x + r) / (2 * r), b + (e - b) * (y - YA) / (hp - YA))
    for q0, q1 in zip(L, L[1:]):
        if q1[0] - q0[0] > 1e-4: T = [(q0[0], YA), (q1[0], YA), q1, q0]; p.quad(B, [V(x, y, d) for x, y in T], [uv(x, y) for x, y in T])
    if lod < 2: bingkai(p, 0, L, dua_pusat(r, ys - .01, ys, N, .22, k=1), 0, .13, ('putih', 'tua'))
    if lod == 0: tiang(p, -w, .2, YA, ys - .12, .1, 'kelabu', 7); balok(p, 'tua', -w - .17, -w + .17, ys - .12, ys + .1, 0, .36)
    elif lod == 1: balok(p, 'kelabu', -w - .1, -w + .1, YA, ys, 0, .24, atas=False, bawah=False)
    for i in range(n): lengkungkan(m, p, i * W, R, 0, (1.0, 2, 4)[lod])
    s8 = U('sabuk'); seg = 24 if lod < 2 else 12; k3 = 4 if lod < 2 else 2      # satu bidang hijau untuk tiap dua lengkung
    cincin_ = lambda prof, warna: m.lathe(B, prof, seg, V(0, 0, 0), warna)
    cincin_([(R, YT - .02), (R + .12, YT + .12), (R + .18, YT + .32), (R + .75, YT + .7), (R + .8, YT + .92), (R + .04, YT + .98)] if lod < 2 else [(R, YT - .02), (R + .8, YT + .8), (R + .04, YT + .98)], U('putih', .1, .1, .9, .9)); cincin_([(R + .05, YT + .95), (R + .05, YT + 1.3)], U('tua', .2, .2, .8, .8)); y0, y1 = YT + 1.3, YT + 2.15
    for i in range(seg):
        t0, t1 = i * math.tau / seg, (i + 1) * math.tau / seg; f = lambda q: s8[0] + (s8[2] - s8[0]) * q; q0 = (i % k3) / k3; m.quad(B, [kel(R + .1, y0, t0), kel(R + .1, y0, t1), kel(R + .1, y1, t1), kel(R + .1, y1, t0)], [(f(q0), s8[1]), (f(min(1, q0 + 1 / k3)), s8[1]), (f(min(1, q0 + 1 / k3)), s8[3]), (f(q0), s8[3])])
    naik = HT - y1; Rb = ((R + .1) ** 2 + naik ** 2) / (2 * naik); a1 = math.acos((Rb - naik) / Rb); t = U('tembaga'); J = (6, 3, 2)[lod]; n = 24
    for i in range(n):
        for j in range(J):
            q0, q1 = a1 * (1 - j / J), a1 * (1 - (j + 1) / J); P = [kel(Rb * math.sin(q), HT - Rb * (1 - math.cos(q)), g * math.tau / n) for q, g in ((q0, i), (q0, i + 1), (q1, i + 1), (q1, i))]; v = lambda k: t[1] + (t[3] - t[1]) * k / J; u = [(t[0], v(j)), (t[2], v(j)), (t[2], v(j + 1)), (t[0], v(j + 1))]; m.quad(B, P if j < J - 1 else P[:3], u if j < J - 1 else u[:3])
    if lod < 2:
        m.lathe(B, [(.85, 0), (.5, .16), (.16, .3), (.16, .5), (.32, .66), (.16, .84), (.26, 1.0), (.12, 1.16), (.2, 1.3), (.07, 1.44), (.05, 1.75)], 10 if lod == 0 else 6, V(0, HT - .06, 0), U('emas', .2, .2, .8, .8)); e0 = U('emas', .3, .3, .7, .7); T8 = [math.radians(-215 + i * 250 / 8) for i in range(9)]
        for t0, t1 in zip(T8, T8[1:]):      # sabit terbuka ke atas, tampak dari kedua sisi
            Q = [(.3 * math.cos(t0), .3 * math.sin(t0)), (.3 * math.cos(t1), .3 * math.sin(t1)), (.23 * math.cos(t1), .06 + .23 * math.sin(t1)), (.23 * math.cos(t0), .06 + .23 * math.sin(t0))]; q = [V(x, HT + 1.98 + y, 0) for x, y in Q]; m.quad(B, q, [e0[:2]] * 4); m.quad(B, q[::-1], [e0[:2]] * 4)
    return m
BUAT_MS = {'ms_lengkung': ms_lengkung, 'ms_pintu': ms_pintu, 'ms_gerbang': ms_gerbang, 'ms_muka': ms_muka, 'ms_mezanin': ms_mezanin, 'ms_polos': ms_polos, 'ms_atas': ms_atas, 'ms_sudut': ms_sudut, 'ms_safa': ms_safa, 'ms_kubah': ms_kubah, 'ms_marwah': ms_marwah}

# ---------------------------------------------------------------- fasad Perluasan Raja Abdullah, setinggi 35,5 m, dan tingkat atasnya sampai 42 m (docs/RISET-FASAD.md, "Fasad Raja Abdullah")
# Dari foto udara 2019. Sisi luar: lengkung tinggi berbatu selang-seling tiap ±10,6 m, bingkai persegi berukir, celah gelap mendatar di bawah pelipit. Sisi Ka'bah: gerbang menonjol berlengkung satu,
# ujung jembatan berbingkai persegi, dan deret jendela ramping di atas teras berkubah kecil. Bagian bawah sisi Ka'bah tidak terlihat di foto, jadi PERKIRAAN. Ukurannya sama dengan src/game/render/haram/fasadAbdullah.ts.
HK, HK2 = 35.5, 42.0; KA_LEBAR = {'ka_lengkung': 10.6, 'ka_gapura': 13.0, 'ka_pintu': 14.0, 'ka_jembatan': 14.0, 'ka_serambi': 4.4, 'ka_atas': 3.4, 'ka_gerbang': 38.0}; KA_SAMBUNG = {'ka_polos': 1.0, 'ka_tembok': 4.0, 'ka_atas_polos': 1.0}
KZ, KZ2, KALAS = .55, .95, 1.1        # tonjolan muka dinding, tonjolan gerbang dan ujung jembatan, dan tinggi alas granit
KA_PINTU = {'half': 5.1, 'kaki': 12.2}; KA_JEMBATAN = {'half': 5.4, 'y0': 9.8, 'y1': 20.75}; KA_TERAS = (10.9, 12.1, 2.1)
def alas_ka(m, W, Z=KZ, bolong=None):
    x = -W / 2
    for a, b in (bolong or []) + [(W / 2, W / 2)]:
        if a > x + 1e-3: balok(m, 'granit', x, a, 0, KALAS, 0, Z + .12, 'granit', bawah=False)
        x = b
def pelipit(m, W, Z=KZ, celah=True):
    """puncak dinding: celah gelap mendatar, lis bergigi, dan pelipit putih"""
    if celah: ubin(m, 'kisi_hijau', -W / 2, W / 2, 31.0, 31.6, Z + .01, W / round(W / 2.4), .6, -W / 2, 31.0); balok(m, 'putih', -W / 2, W / 2, 30.8, 31.0, Z, Z + .1); balok(m, 'putih', -W / 2, W / 2, 31.6, 31.8, Z, Z + .1)
    lis(m, 'gigi', W, 33.0, 33.6, Z + .14, 3); lis(m, 'kaki', W, 33.6, 34.2, Z + .28, 3); ubin(m, 'putih', -W / 2, W / 2, 34.2, 35.2, Z + .16, 5, 1, -W / 2); balok(m, 'putih', -W / 2, W / 2, 35.2, HK + .12, -.3, Z + .36)
def batu_gerigi(m, r, ys, turun, n, k, t, Z, gelap='kelabu', gigi=.2):
    """batu lengkung selang-seling; batu putihnya lebih menonjol dan menjorok ke dalam lubang, jadi tepi lengkungnya bergerigi seperti di foto"""
    L0, L1, G = (dua_pusat(r, ys - turun, ys, n, q, k=k) for q in (0, t, -gigi)); N = len(L0) - 1
    for i in range(N):
        j = min(i, N - 1 - i); put = j % 2 == 0; A_ = G if put else L0; z1 = Z + (.2 if put else .08); a, b, c, d = A_[i], A_[i + 1], L1[i + 1], L1[i]; u = U('putih' if put else gelap); uv = [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])]
        m.quad(B, [V(*p, z1) for p in (a, b, c, d)], uv); m.quad(B, [V(*d, z1), V(*c, z1), V(*c, Z), V(*d, Z)], uv)
        if put: m.quad(B, [V(*a, z1), V(*a, Z - .25), V(*b, Z - .25), V(*b, z1)][::-1], uv); m.quad(B, [V(*b, z1), V(*b, Z - .25), V(*c, Z), V(*c, z1)][::-1], uv); m.quad(B, [V(*a, z1), V(*a, Z - .25), V(*d, Z), V(*d, z1)], uv)
    return L0, L1
def bingkai_kotak(m, h, y0, y1, Z, t=.32, d=.16, n='putih'):
    """bingkai persegi terbuka di bawah: dua tiang tepi dan satu ambang"""
    for s in (-1, 1): a, b = sorted((s * h, s * (h + t))); balok(m, n, a, b, y0, y1, Z, Z + d, atas=False, bawah=False)
    balok(m, n, -h - t, h + t, y1, y1 + t, Z, Z + d)
def ka_lengkung(W=None, Z=KZ, celah=True):
    """petak sisi luar: lengkung berbatu selang-seling di dalam bingkai persegi krem, berisi pintu dan kaca berkisi hijau"""
    W = W or KA_LEBAR['ka_lengkung']; m = Mesh(); w, r, ys, h = W / 2, 2.9, 20.3, 4.35; pelipit(m, W, Z, celah); alas_ka(m, W, Z, [(-r, r)]); muka(m, 'granit', -r, r, 0, .3, .1)
    L = dua_pusat(r, ys - 4.5, ys, 8, k=6); y = ys - 4.5
    for s in (-1, 1):
        a, b = sorted((s * h, s * w)); ubin(m, 'marmer', a, b, KALAS, 31.0, Z, 4, 5.6, a); a, b = sorted((s * r, s * h)); ubin(m, 'panel', a, b, KALAS, y, Z, 4, 2.8, a)
        yy = 0
        while yy < y - 1e-3: e = min(y, yy + 5.6); samping(m, 'krem', s * r, yy, e, 0, Z, -s); yy = e
    lubang(m, 'lozenge', -h, h, y, 24.8, Z, 0, L, 2.2, 2.2, None, Z + .02, 'krem'); ubin(m, 'panel', -h, h, 24.8, 29.4, Z, 4, 2.8, -h); ubin(m, 'marmer', -h, h, 29.4, 31.0, Z, 4, 5.6, -h); ubin(m, 'marmer', -w, w, 31.6 if celah else 31.0, 33.0, Z, 4, 5.6, -w); batu_gerigi(m, r, ys, 4.5, 8, 6, .95, Z, 'tua')
    for s in (-1, 1):
        a, b = sorted((s * r, s * (r + .8))); balok(m, 'krem', a, b, KALAS, y - .45, Z, Z + .08, 'krem', (0, 0, .5, 1), atas=False, bawah=False); balok(m, 'putih', a - .06, b + .06, y - .45, y, Z, Z + .24)
        a, b = sorted((s * (h + .32), s * w)); balok(m, 'putih', a, b, 14.6, 15.0, Z, Z + .18)
    # bingkai persegi dan dua pita ukirannya
    bingkai_kotak(m, h, KALAS, 29.4, Z); balok(m, 'putih', -h, h, 24.8, 25.05, Z, Z + .14); lis(m, 'gigi', 2 * h, 25.6, 26.1, Z + .1, 3); [balok(m, 'ukir', -h + i * h / 2, -h + (i + 1) * h / 2, 26.6, 28.0, Z, Z + .1, 'putih', (0, 0, 1, .64)) for i in range(4)]; lis(m, 'kaki', 2 * h, 28.5, 29.1, Z + .16, 3)
    # isi lengkung
    K = dua_pusat(r + .03, ys - .1, ys, 6, k=1); ubin(m, 'kisi_hijau', -r, r, .3, ys - .1, .04, 2 * r, 1.45, -r, .3); isi_ms(m, 'kisi_hijau', 0, K, ys - .1, .04, 2 * r, 1.45); balok(m, 'emas', -r, r, 5.7, 5.95, .04, .22); balok(m, 'emas', -r, r, 14.7, 14.9, .04, .16)
    balok(m, 'emas', -.07, .07, .3, 5.7, .04, .16, atas=False, bawah=False); return m
def ka_gapura():
    """gerbang menonjol yang menyela deret lengkung sisi luar; di permainan pintunya tertutup"""
    W = KA_LEBAR['ka_gapura']; m = ka_lengkung(W, KZ2, False); sisi_blok(m, W); bingkai_kotak(m, 5.35, KALAS, 30.6, KZ2, .26, .2); return m
def sisi_blok(m, W, Z=KZ2):
    for s in (-1, 1):
        y = 0
        while y < 33 - 1e-3: e = min(33, y + 5.6); samping(m, 'marmer', s * W / 2, y, e, 0, Z, s, (0, 0, .24, (e - y) / 5.6)); y = e
        samping(m, 'putih', s * W / 2, 33, 34.2, 0, Z + .14, s); samping(m, 'putih', s * W / 2, 34.2, HK + .12, 0, Z + .16, s)
def ka_pintu():
    """gerbang menonjol: satu lengkung besar berbatu selang-seling di dalam bingkai persegi berlapis. Pintunya sendiri setinggi 9,9 m (modul `ra_pintu`); di atasnya kaca berkisi"""
    W, g = KA_LEBAR['ka_pintu'], KA_PINTU; m = Mesh(); w, r, ys, Z = W / 2, g['half'], g['kaki'], KZ2; pelipit(m, W, Z, False); alas_ka(m, W, Z, [(-r, r)]); sisi_blok(m, W)
    L = dua_pusat(r, 0, ys, 9, k=1); [(ubin(m, 'marmer', a, b, KALAS, 29.6, Z, 4, 5.6, a), muka(m, 'granit', a, b, 0, KALAS, Z)) for a, b in ((-w, -6.3), (6.3, w))]; lubang(m, 'krem', -6.3, 6.3, 0, 19.4, Z, 0, L, 9, 9, 0, Z + .15, 'krem'); ubin(m, 'panel', -6.3, 6.3, 19.4, 29.6, Z, 4, 2.8, -6.3); ubin(m, 'marmer', -w, w, 29.6, 33.0, Z, 4, 5.6, -w); L0, L1 = batu_gerigi(m, r, ys, 6.0, 9, 6, 1.05, Z, 'tua', .22)
    for s in (-1, 1): a, b = sorted((s * r, s * (r + .95))); balok(m, 'krem', a, b, KALAS, ys - 6.4, Z, Z + .1, 'krem', (0, 0, .5, 1), atas=False, bawah=False); balok(m, 'putih', a - .06, b + .06, ys - 6.4, ys - 6.0, Z, Z + .3)
    K = dua_pusat(r + .03, ys - .1, ys, 7, k=1); balok(m, 'putih', -r, r, 9.75, 10.2, .04, .7); ubin(m, 'kisi_hijau', -r, r, 10.2, ys - .1, .1, r, 1.3, -r, 10.2); isi_ms(m, 'kisi_hijau', 0, K, ys - .1, .1, r, 1.3)
    for x in (-1.7, 1.7): balok(m, 'emas', x - .1, x + .1, 10.2, 17.6, .1, .3, atas=False, bawah=False)
    bingkai_kotak(m, 6.3, KALAS, 29.6, Z, .3, .22); h = 5.9; bingkai_kotak(m, h, 19.6, 28.6, Z, .16, .1); balok(m, 'putih', -h, h, 19.4, 19.7, Z, Z + .16); lis(m, 'gigi', 2 * h, 20.2, 20.8, Z + .1, 3); balok(m, 'krem', -h + .5, h - .5, 21.6, 24.0, Z, Z + .06, 'putih'); bingkai_kotak(m, h - .7, 21.6, 24.0, Z, .2, .16); balok(m, 'putih', -h + .5, h - .5, 21.4, 21.6, Z, Z + .16)
    [balok(m, 'ukir', -h + i * h / 3, -h + (i + 1) * h / 3, 25.2, 26.9, Z, Z + .1, 'putih', (0, 0, 1, .85)) for i in range(6)]; lis(m, 'kaki', 2 * h, 27.5, 28.2, Z + .16, 3); return m
def ka_jembatan():
    """ujung jembatan lantai atas: blok menonjol dengan bukaan persegi berbingkai"""
    W, g = KA_LEBAR['ka_jembatan'], KA_JEMBATAN; m = Mesh(); w, h, y0, y1, Z = W / 2, g['half'], g['y0'], g['y1'], KZ2; pelipit(m, W, Z, False); alas_ka(m, W, Z); sisi_blok(m, W)
    ubin(m, 'marmer', -w, w, 0, y0, Z, 4, 5.6, -w); ubin(m, 'marmer', -w, w, y1, 33.0, Z, 4, 5.6, -w); [ubin(m, 'marmer', a, b, y0, y1, Z, 4, 5.6, a) for a, b in ((-w, -h), (h, w))]; [samping(m, 'krem', s * h, y0, y1, -.15, Z, -s) for s in (-1, 1)]; rata(m, 'krem', -h, h, y1, -.15, Z, False); rata(m, 'krem', -h, h, y0, -.15, Z)
    bingkai_kotak(m, h, y0, y1, Z, .4, .2); bingkai_kotak(m, h + .7, KALAS, 23.4, Z, .3, .14); balok(m, 'putih', -h - .7, h + .7, 21.9, 22.1, Z, Z + .12); lis(m, 'gigi', 2 * h, 22.4, 22.9, Z + .1, 3); bingkai_kotak(m, 4.6, KALAS, 8.0, Z, .25, .12); return m
def ka_serambi():
    """petak sisi Ka'bah di antara gerbang dan jembatan: satu jendela ramping, panel polos di bawahnya, dan satu kubah kecil di atas teras"""
    W = KA_LEBAR['ka_serambi']; m = Mesh(); w, r, ys = W / 2, 1.15, 24.9; T0, T1, D = KA_TERAS; pelipit(m, W, celah=False); alas_ka(m, W); L = dua_pusat(r, ys - 1.6, ys, 5, k=3)
    ubin(m, 'marmer', -w, w, 0, T0, KZ, 4, 5.6, -w); ubin(m, 'panel', -w, w, T1, 21.6, KZ, 4, 2.8, -w, 21.6 - 2.8 * 4); lubang(m, 'krem', -w, w, 21.6, 26.4, KZ, 0, L, 9, 9, None, KZ, 'krem'); ubin(m, 'panel', -w, w, 26.4, 29.2, KZ, 4, 2.8, -w, 26.4); ubin(m, 'marmer', -w, w, 29.2, 33.0, KZ, 4, 5.6, -w); batu_gerigi(m, r, ys, 1.6, 5, 3, .42, KZ, 'tua', .12); ubin(m, 'kisi_hijau', -r, r, 21.6, ys - .05, .04, 2 * r, .6, -r, 21.6); isi_ms(m, 'kisi_hijau', 0, dua_pusat(r + .03, ys - .05, ys, 5, k=1), ys - .05, .04, 2 * r, .6)
    balok(m, 'putih', -r - .5, r + .5, 21.3, 21.6, KZ, KZ + .26); balok(m, 'krem', -1.35, 1.35, 15.6, 20.7, KZ, KZ + .08, 'putih'); bingkai_kotak(m, 1.75, T1, 27.6, KZ, .12, .1); balok(m, 'putih', -w, w, 29.2, 29.5, KZ, KZ + .2)
    for s in (-1, 1): a, b = sorted((s * w, s * (w - .24))); balok(m, 'putih', a, b, T1, 29.2, KZ, KZ + .3, atas=False, bawah=False)
    balok(m, 'marmer', -w, w, T0, T1, KZ, D, 'putih', (0, 0, 1, .2)); balok(m, 'putih', -w, w, T1, T1 + .14, KZ, D + .1); [balok(m, 'putih', x - .22, x + .22, T0 - 1.1, T0, KZ, D - .5) for x in (-w * .5, w * .5)]
    kubah_teras(m, 12); bingkai_kotak(m, 1.5, KALAS, 8.6, KZ, .2, .12); return m
def kubah_teras(m, seg):
    m.lathe(B, [(1.05, 0), (1.05, .25), (.98, .7), (.72, 1.12), (.36, 1.36), (.05, 1.46), (0, 1.62)], seg, V(0, KA_TERAS[1] + .14, 1.05), U('putih'))
def mahkota_atas(m, W):
    w = W / 2; lis(m, 'gigi', W, 40.5, 40.95, KZ + .12, 3); balok(m, 'putih', -w, w, 40.95, 41.3, KZ, KZ + .3); ubin(m, 'putih', -w, w, 41.3, 41.85, KZ + .14, 5, .55, -w); balok(m, 'putih', -w, w, 41.85, HK2 + .12, -.3, KZ + .24)
def ka_atas():
    """satu jendela ramping tingkat atas"""
    W = KA_LEBAR['ka_atas']; m = Mesh(); w, r, ys = W / 2, .8, 38.9; L = dua_pusat(r, ys - .8, ys, 4, k=2); mahkota_atas(m, W); lubang(m, 'panel', -w, w, HK, 40.5, KZ, 0, L, 4, 2.8, HK + .25, KZ - .05, 'krem'); batu_gerigi(m, r, ys, .8, 4, 2, .3, KZ, 'tua', .09)
    ubin(m, 'kisi_hijau', -r, r, HK + .25, ys - .05, .06, 2 * r, .45, -r, HK + .25); isi_ms(m, 'kisi_hijau', 0, dua_pusat(r + .02, ys - .05, ys, 4, k=1), ys - .05, .06, 2 * r, .45); return m
def ka_atas_polos(): m = Mesh(); W = KA_SAMBUNG['ka_atas_polos']; ubin(m, 'panel', -W / 2, W / 2, HK, 40.5, KZ, 4, 2.8, -W / 2); mahkota_atas(m, W); return m
def tiga_jendela(m, cx, J, a, b, zf):
    """jendela bertiga berbingkai putih, tengahnya lebih tinggi, di atas balkon kecil berkonsol"""
    muka(m, 'kisi_hijau', cx - J, cx, a, b, zf - .5, (0, 0, 1, 1)); muka(m, 'kisi_hijau', cx, cx + J, a, b, zf - .5, (0, 0, 1, 1)); rata(m, 'putih', cx - J, cx + J, a, zf - .5, zf); rata(m, 'putih', cx - J, cx + J, b, zf - .5, zf, False); samping(m, 'putih', cx - J, a, b, zf - .5, zf, 1); samping(m, 'putih', cx + J, a, b, zf - .5, zf, -1)
    for e, f in ((cx - J - .3, cx - J), (cx + J, cx + J + .3)): balok(m, 'putih', e, f, a - .3, b + .3, zf, zf + .16)
    balok(m, 'putih', cx - J, cx + J, b, b + .3, zf, zf + .16); balok(m, 'putih', cx - J - .45, cx + J + .45, b + .3, b + .55, zf, zf + .3)
    h = J / 1.55; q1, w0, w1 = 1.08 * h, .3 * h, .5 * h
    for q, w, t in ((-1, w0, b - 1.7), (0, w1, b - .8), (1, w0, b - 1.7)):
        u = cx + q * q1; E = lancip(w, t - 1.4 * w, t, 5); W = J - q1 if q else q1 - (J - q1); lubang(m, 'krem', u - W, u + W, a, b, zf - .22, u, E, 3, 3, a, .16, 'putih')
    for q in (-.62 * h, .62 * h): [tiang(m, cx + q + e, zf - .1, a, b - 2.4, .1, 'putih', 6) for e in (-.14, .14)]
    # balkon: pelat, konsol, pagar
    balok(m, 'putih', cx - J - .5, cx + J + .5, a - .45, a - .15, zf, zf + 1.1); [balok(m, 'krem', cx + e - .16, cx + e + .16, a - 1.15, a - .45, zf, zf + .8, 'putih') for e in (-J, -J / 3, J / 3, J)]
    balok(m, 'ukir', cx - J - .4, cx + J + .4, a - .15, a + .75, zf + .86, zf + 1.0, 'putih', (0, 0, 1, .25)); balok(m, 'putih', cx - J - .46, cx + J + .46, a + .75, a + .9, zf + .8, zf + 1.06); [balok(m, 'ukir', *sorted((cx + e * (J + .4), cx + e * (J + .28))), a - .15, a + .75, zf, zf + .86, 'putih', (0, 0, .1, .25)) for e in (-1, 1)]
KG = {'half': 13.0, 'pier': 6.0, 'h': 44.0, 'depan': 6.0, 'layar': (3.7, 4.7), 'dinding': .6, 'petak': 8.0, 'pintu': 3.5, 'pintuH': 13.0, 'kaki': 15.0, 'bingkai': 22.6, 'lis': 41.2}
def ka_gerbang():
    """muka Gerbang Raja Abdullah: tiga lengkung berselang gelap-terang di atas tiang marmer, tiga lengkung lagi di dinding dalamnya (pintu 7 x 13 m), tiga jendela bertiga berbalkon, deret relung, pelipit dan pagar puncak; diapit pilar batu bertingkat"""
    m = Mesh(); g = KG; H2, F, (z0, z1), DW, S, YB, YL, HT = g['half'], g['depan'], g['layar'], g['dinding'], g['petak'], g['bingkai'], g['lis'], g['h']; X = (-S, 0, S); W2 = H2 + g['pier']; M2 = H2 + 3
    # pilar: anak tangga dalam maju penuh, anak tangga luar mundur 1,2 m
    for s in (-1, 1):
        for p, q, Z in ((H2, M2, F), (M2, W2, F - 1.2)):
            a, b = sorted((s * p, s * q)); c = (a + b) / 2; luar = s * q; dlm = s * p
            for y0, y1 in ((KALAS, 26.4), (27.4, 40.0)):
                ubin(m, 'marmer', a, b, y0, y1, Z, 4, 5.6, a)
                for x, e, zb in ((luar, s, -.3), (dlm, -s, DW if p == H2 else F - 1.2)):
                    if e == -s and p == M2: continue
                    zb = zb if x != s * M2 else F - 1.2; k = [zb, *np.arange(zb + 4, Z - .4, 4), Z]
                    for za, zc in zip(k, k[1:]):
                        y = y0
                        while y < y1 - 1e-3: t = min(y1, y + 5.6); samping(m, 'marmer', x, y, t, za, zc, e, (0, 0, (zc - za) / 4, (t - y) / 5.6)); y = t
            zb = -.3 if p == M2 else DW
            for n, st, y0, y1, d in (('granit', 'granit', 0, KALAS, .14), ('ukir', 'putih', 26.4, 27.4, .12), ('gigi', 'putih', 40.0, 40.5, .2), ('kaki', 'putih', 40.5, YL, .4)):
                balok(m, n, a - (d if s < 0 else 0), b + (d if s > 0 else 0), y0, y1, zb, Z + d, st, (0, 0, 1, .3 if n == 'ukir' else 1), bawah=y0 > 0)
            rata(m, 'krem', a, b, YL + .01, -.3, Z)
            k = 4                    # puncak bergerigi
            for i in range(k): e = a + (i + .5) * (b - a) / k; balok(m, 'putih', e - .28, e + .28, YL, YL + 1.0, Z - .4, Z, bawah=False); t = U('putih'); m.quad(B, [V(e - .28, YL + 1.0, Z), V(e + .28, YL + 1.0, Z), V(e, YL + 1.5, Z - .2)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3])])
            if p == H2:              # medali kosong dan lampu
                t = U('medali'); u = lambda v: (t[0] + (t[2] - t[0]) * (.5 + .48 * math.cos(v)), t[1] + (t[3] - t[1]) * (.5 + .48 * math.sin(v)))
                for i in range(18): v, w = i * math.tau / 18, (i + 1) * math.tau / 18; m.quad(B, [V(c, 29.4, Z + .12), V(c + .85 * math.cos(v), 29.4 + .85 * math.sin(v), Z + .05), V(c + .85 * math.cos(w), 29.4 + .85 * math.sin(w), Z + .05)], [((t[0] + t[2]) / 2, (t[1] + t[3]) / 2), u(v), u(w)])
                lampu(m, c, 7.5, Z, .42)
            else:                    # bilah berukir di bawah, jendela ramping di atas
                balok(m, 'putih', c - .62, c + .62, 5.6, 15.4, Z, Z + .1); [muka(m, 'ukir', c - .44, c + .44, 5.8 + i * 2.35, 5.8 + (i + 1) * 2.35, Z + .11, (0, 0, .4, 1)) for i in range(4)]
                balok(m, 'putih', c - .7, c + .7, 32.0, 38.0, Z, Z + .12); ubin(m, 'kisi_hijau', c - .5, c + .5, 32.3, 37.7, Z + .13, 2, .52, c - .5, 32.3); balok(m, 'putih', c - .9, c + .9, 31.7, 32.0, Z, Z + .35); balok(m, 'putih', c - .9, c + .9, 38.0, 38.3, Z, Z + .3)
    # layar depan: tiga lengkung di atas empat tiang
    r, ys, yl = 2.66, 17.2, g['kaki']; L, L1, L2 = (dua_pusat(r, yl, ys, 9, t, k=3) for t in (0, .95, 1.08))
    for cx in X:
        lubang(m, 'sisik', cx - S / 2, cx + S / 2, yl, YB, z1, cx, L, 1.6, 1.6, None, z1 - z0, 'krem'); lubang(m, 'krem', cx - S / 2, cx + S / 2, yl, YB, z0 - .001, cx, L, 4, 4); bingkai(m, cx, L, L1, z1, z1 + .12, ('putih', 'tua')); bingkai(m, cx, L1, L2, z1, z1 + .16, ('putih',))
        m.lathe(B, [(.42, 0), (.34, .14), (0, .22)], 12, V(cx, L2[len(L2) // 2][1] + .5, z1), U('putih'), axis=V(0, 0, 1), ref=V(1, 0, 0)); rata(m, 'plafon', cx - S / 2, cx + S / 2, YB - .2, DW, z0, False)
    for s in (-1, 1): a, b = sorted((s * 1.5 * S, s * H2)); ubin(m, 'krem', a, b, KALAS, YB, z1 - .3, 4, 4, a); balok(m, 'hijau', *sorted((s * (H2 - .22), s * H2)), KALAS, YB, z1, z1 + .1, atas=False, bawah=False); rata(m, 'plafon', a, b, YB - .2, DW, z0, False)
    balok(m, 'hijau', -H2, H2, YB, YB + .24, z1 - .1, z1 + .2)
    zc = (z0 + z1) / 2
    for x in (-1.5 * S, -S / 2, S / 2, 1.5 * S):
        balok(m, 'granit', x - .8, x + .8, 0, .5, zc - .8, zc + .8, 'granit', bawah=False); m.lathe(B, [(.72, 0), (.72, .3), (.5, .5), (.66, .95), (.66, 1.25), (.48, 1.6), (.48, 11.3), (.56, 11.4), (.5, 11.6), (.62, 12.0), (.82, 12.7), (.82, 12.8)], 14, V(x, .5, zc), U('kelabu'))
        balok(m, 'putih', x - .95, x + .95, 13.2, 13.5, zc - .7, z1 + .22); balok(m, 'ukir', x - .8, x + .8, 13.5, 14.6, z0 - .05, z1 + .06, 'putih', (0, 0, .8, .55)); balok(m, 'putih', x - 1.0, x + 1.0, 14.6, yl, z0 - .1, z1 + .16)
        balok(m, 'emas', x - .9, x + .9, 13.28, 13.36, zc - .65, z1 + .24)
    # dinding dalam: tiga lengkung berpintu, kaca berkisi hijau di atas ambang
    dw, dh = g['pintu'], g['pintuH']; R0, R1 = (dua_pusat(dw, dh - 3, 15.2, 9, t, k=5) for t in (0, .42))
    for cx in X:
        lubang(m, 'panel', cx - S / 2, cx + S / 2, dh - 3, YB - .2, DW, cx, R0, 4, 2.8, None, DW + .3, 'krem'); bingkai(m, cx, R0, R1, DW, DW + .1, ('putih', 'tua'))
        balok(m, 'putih', cx - dw, cx + dw, dh, dh + .5, -.3, DW + .3); balok(m, 'emas', cx - dw, cx + dw, dh + .16, dh + .32, DW + .28, DW + .33)
        ubin(m, 'kisi_hijau', cx - dw, cx + dw, dh + .5, 15.1, .28, dw, .9, cx - dw, dh + .5); isi_ms(m, 'kisi_hijau', cx, dua_pusat(dw + .02, 15.1, 15.2, 7, k=1), 15.1, .28, dw, .9); [balok(m, 'emas', cx + e - .07, cx + e + .07, dh + .5, 17.8, .28, .42, atas=False, bawah=False) for e in (-1.2, 1.2)]
        # daun pintu terbuka ke dalam
        for s in (-1, 1):
            x = cx + s * (dw - .16)
            for e in (-1, 1): xx = x + e * .11; [samping(m, 'kisi_hijau', xx, .1 + i * 1.29, .1 + (i + 1) * 1.29, -4.1, -.6, e, (0, 0, 1, 1)) for i in range(10)]
            muka(m, 'emas', x - .11, x + .11, .1, dh, -.6); belakang(m, 'emas', x - .11, x + .11, .1, dh, -4.1)
            for y in (.1, 4.0, 8.6, dh - .3): balok(m, 'emas', x - .16, x + .16, y, y + .25, -4.1, -.58)
    for x in (-S / 2 - S, -S / 2, S / 2, S / 2 + S):
        t = S / 2 - dw; a, b = max(x - t, -H2), min(x + t, H2); ubin(m, 'panel', a, b, KALAS, dh - 3, DW, 4, 2.8, a); muka(m, 'granit', a, b, 0, KALAS, DW + .1); rata(m, 'granit', a, b, KALAS, DW, DW + .1); [samping(m, 'krem', q, y, y + 2.5, -.6, DW, e) for q, e in ((a, -1), (b, 1)) for y in (0, 2.5, 5, 7.5)]; lampu(m, x, 6.2, DW, .3)
    for s in (-1, 1): a, b = sorted((s * 1.5 * S, s * H2)); ubin(m, 'panel', a, b, dh - 3, YB - .2, DW, 4, 2.8, a); c, d = sorted((s * (1.5 * S + S / 2 - dw), s * H2)); ubin(m, 'panel', c, d, KALAS, dh - 3, DW, 4, 2.8, c)
    # bidang atas: belah ketupat dan tiga jendela berbalkon
    y0, y1, J, a, b = YB + .24, 35.4, 2.35, 26.0, 31.8
    for cx in X:
        for p, q in ((cx - S / 2, cx - J), (cx + J, cx + S / 2)): ubin(m, 'lozenge', p, q, y0, y1, z1, 2, 2, p)
        ubin(m, 'lozenge', cx - J, cx + J, y0, a, z1, 2, 2, cx - J); ubin(m, 'lozenge', cx - J, cx + J, b, y1, z1, 2, 2, cx - J); tiga_jendela(m, cx, J, a, b, z1)
    for s in (-1, 1): p, q = sorted((s * 1.5 * S, s * H2)); ubin(m, 'lozenge', p, q, y0, y1, z1, 2, 2, p)
    # deret relung kecil yang menggantung, bidang batu di atasnya, pelipit, dan pagar puncak
    n, ZR = 14, z1 + .9; d = 2 * H2 / n; t = U('muqarnas'); rata(m, 'putih', -H2, H2, 34.4, z1, ZR, False)
    for i in range(n): c = -H2 + (i + .5) * d; E = lancip(.52, 35.4, 36.0, 4); lubang(m, 'putih', c - d / 2, c + d / 2, 34.4, 36.6, ZR, c, E, 4, 4, 34.75, .3, 'krem'); muka(m, 'kisi_hijau', c - .53, c + .53, 34.75, 36.0, ZR - .3); bingkai(m, c, E, lancip(.66, 35.4, 36.2, 4), ZR, ZR + .08, ('emas',)); balok(m, 'putih', c - d / 2 - .1, c - d / 2 + .1, 33.7, 34.4, z1, ZR)
    ubin(m, 'marmer', -H2, H2, 36.6, 40.0, ZR, 4, 5.6, -H2); lis(m, 'gigi', 2 * H2, 40.0, 40.5, ZR + .2, 3); balok(m, 'putih', -H2 - .5, H2 + .5, 40.5, 40.85, ZR - .2, F + .6); balok(m, 'putih', -H2 - .8, H2 + .8, 40.85, YL + .1, ZR - .2, F + .85)
    for s in (-1, 1): p, q = sorted((s * H2, s * (H2 + .9))); balok(m, 'putih', p, q, 36.4, 40.5, F, F + .45); m.lathe(B, [(0, 0), (.42, .3), (.5, .7), (.3, 1.05)], 8, V((p + q) / 2, 35.4, F + .2), U('putih'))
    ZP = F + .55; rata(m, 'krem', -H2, H2, YL + .11, -.3, ZP)
    k = 6; w = 2 * (H2 + .6) / k
    for i in range(k + 1): x = -H2 - .6 + i * w; balok(m, 'putih', x - .3, x + .3, YL + .1, 43.2, ZP - .5, ZP + .1, bawah=False); belakang(m, 'putih', x - .3, x + .3, YL + .1, 43.2, ZP - .5); m.lathe(B, [(.3, 0), (.18, .16), (.3, .4), (.2, .66), (0, .8)], 8, V(x, 43.2, ZP - .2), U('putih'))
    for i in range(k):
        p = -H2 - .6 + i * w + .3; q = p + w - .6; balok(m, 'putih', p, q, YL + .1, YL + .45, ZP - .35, ZP, bawah=False); balok(m, 'putih', p, q, 42.7, 42.95, ZP - .35, ZP); [muka(m, 'corbel', p, (p + q) / 2, YL + .45, 42.7, ZP - .08, (0, 0, .5, 1)), muka(m, 'corbel', (p + q) / 2, q, YL + .45, 42.7, ZP - .08, (.5, 0, 1, 1))]; belakang(m, 'putih', p, q, YL + .1, 42.95, ZP - .35)
        for j in range(5): c = p + (j + .5) * (q - p) / 5; v = U('putih'); m.quad(B, [V(c - .3, 42.95, ZP - .15), V(c + .3, 42.95, ZP - .15), V(c, 43.45, ZP - .15)], [(v[0], v[1]), (v[2], v[1]), (v[2], v[3])]); m.quad(B, [V(c + .3, 42.95, ZP - .16), V(c - .3, 42.95, ZP - .16), V(c, 43.45, ZP - .16)], [(v[0], v[1]), (v[2], v[1]), (v[2], v[3])])
    punggung(m, -W2, W2, 35.5, YL + .1, -.3)
    return m
def ka_tembok(): return ka_polos('ka_tembok')
def ka_polos(n='ka_polos'): m = Mesh(); W = KA_SAMBUNG[n]; alas_ka(m, W); ubin(m, 'marmer', -W / 2, W / 2, KALAS, 33.0, KZ, 4, 5.6, -W / 2); balok(m, 'putih', -W / 2, W / 2, 14.6, 15.0, KZ, KZ + .18); pelipit(m, W, celah=False); return m
BUAT_KA = {'ka_lengkung': ka_lengkung, 'ka_gapura': ka_gapura, 'ka_pintu': ka_pintu, 'ka_jembatan': ka_jembatan, 'ka_serambi': ka_serambi, 'ka_atas': ka_atas, 'ka_polos': ka_polos, 'ka_tembok': ka_tembok, 'ka_atas_polos': ka_atas_polos, 'ka_gerbang': ka_gerbang}



# ---------------------------------------------------------------- menara
T8 = math.tan(math.pi / 8); TINGKAT = [0]
def segi(m, n, a0, y0, a1, y1, dv=None, q=(0, 0, 1, 1), balik=False):
    """delapan muka tegak atau miring dengan apotema `a0` di bawah dan `a1` di atas; `dv` = tinggi satu petak gambar"""
    if TINGKAT[0] == 2 and abs(y1 - y0) < .2 and abs(a1 - a0) < .5: return      # lis tipis tidak terlihat dari jauh
    k = max(1, round((y1 - y0) / dv)) if dv else 1; a, b, c, d = U(n, *q)
    for j in range(k):
        f0, f1 = j / k, (j + 1) / k; p0, p1 = a0 + (a1 - a0) * f0, a0 + (a1 - a0) * f1; e0, e1 = y0 + (y1 - y0) * f0, y0 + (y1 - y0) * f1
        for i in range(8):
            t = i * math.pi / 4; X, Z = math.cos(t), math.sin(t); P = lambda r, s, y: V(X * s * r * T8 + Z * r, y, -Z * s * r * T8 + X * r)
            Q = [P(p0, -1, e0), P(p0, 1, e0), P(p1, 1, e1), P(p1, -1, e1)]; uv = [(a, b), (c, b), (c, d), (a, d)]; m.quad(B, Q[::-1] if balik else Q, uv[::-1] if balik else uv)
def di_muka(i, r, s, y):
    """titik di muka ke-`i`: `s` ke samping, `y` ke atas, `r` dari sumbu"""
    t = i * math.pi / 4; return V(math.cos(t) * s + math.sin(t) * r, y, -math.sin(t) * s + math.cos(t) * r)
def bidang_muka(m, n, i, r, L, bawah):
    """bidang berlengkung di muka ke-`i`, dari `bawah` sampai lengkung `L`"""
    t = U(n); w = -L[0][0]; hi = max(y for _, y in L)
    for p, q in zip(L, L[1:]):
        if q[0] - p[0] > 1e-4: m.quad(B, [di_muka(i, r, p[0], bawah), di_muka(i, r, q[0], bawah), di_muka(i, r, q[0], q[1]), di_muka(i, r, p[0], p[1])], [(t[0] + (t[2] - t[0]) * (x / w + 1) / 2, t[1] + (t[3] - t[1]) * (y - bawah) / (hi - bawah)) for x, y in ((p[0], bawah), (q[0], bawah), q, p)])
def menara_konsol(lod):
    """konsol bermuqarnas di bawah balkon menara: permukaan NURBS dari tools/rhino/ukiran_lain.py (modul balkon), satuan apotema pagar 1 dan tinggi 1. Satu modul untuk semua balkon, diperbesar di permainan
    (fasadModules.ts `konsolMods`); dari jauh kerucut bergambar"""
    global B
    B = 'menara'; p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../rhino/out/ukir_balkon.json'); t = {'putih_luar': U('putih'), 'ceruk_putih': U('krem')}
    if lod == 0: m = baca_rhino(p, 1, t.get, lambda _: B, pakai=lambda q: q['n'] != 'dinding sel')      # dindingnya hanya 2% tinggi konsol: tidak terlihat dari bawah
    else: m = Mesh(); segi(m, 'muqarnas', json.load(open(p, encoding='utf8'))['ukuran']['dalam'], 0, 1, 1)
    B = 'fasad_batu'; return m
def balkon(m, y, a, c, tinggi, atas, c1, lod):
    """balkon bersegi delapan: konsol melebar, pagar, tiang di tiap sudut, tritisan lebar (konsol muqarnasnya modul `menara_konsol`), atap miring. `y` alas konsol, `a` apotema pagar, `c` batang di bawah, `atas` tinggi tritisan, `c1` batang di atasnya"""
    k = y + tinggi
    if lod == 0: segi(m, 'putih', c + .12, y - .25, c + .12, y)
    segi(m, 'gigi' if lod == 0 else 'putih', a + .05, k, a + .05, k + .3); segi(m, 'ukir', a, k + .3, a, k + 1.3, q=(0, 0, 1, .28)); segi(m, 'putih', a + .1, k + 1.3, a + .1, k + 1.45)
    if lod == 0: segi(m, 'putih', a + .1, k + 1.45, a - .2, k + 1.45); segi(m, 'putih', a - .2, k + .1, a - .2, k + 1.45, balik=True)
    segi(m, 'putih', a - .2, k + .1, .6, k + .1); segi(m, 'panel', c * .74, k + .1, c * .74, atas, 3.2)
    if lod < 2:
        for i in range(8):
            t = i * math.pi / 4 + math.pi / 8; r = (a - .28) / math.cos(math.pi / 8); m.lathe(B, [(.3, k + .1), (.3, k + 1.5), (.19, k + 1.6), (.19, atas - .5), (.34, atas - .1), (.34, atas)] if lod == 0 else [(.2, k + 1.4), (.2, atas)], 6 if lod == 0 else 3, V(math.sin(t) * r, 0, math.cos(t) * r), U('putih'))
    e = a + (a - c) * .75 + .45; segi(m, 'putih', c * .7, atas, e, atas + .1, balik=False); segi(m, 'putih', e, atas + .1, e + .12, atas + .75); segi(m, 'tua', e + .12, atas + .75, e, atas + .88); segi(m, 'krem', e, atas + .88, c1 + .35, atas + 2.1)
    return atas + 2.1
def menara(p, lod):
    """menara (F5, F6, F7): badan persegi marmer berjendela ramping, dipotong menjadi segi delapan, dua atau tiga balkon bertiang, batang berubin putih, deret jendela kecil, kubah berusuk, pucuk emas"""
    TINGKAT[0] = lod; m = Mesh(); h, w, y0 = p['h'], p['w'], p['dari']; o = w * .955; F = [(V(1, 0, 0), V(0, 0, 1)), (V(0, 0, -1), V(1, 0, 0)), (V(-1, 0, 0), V(0, 0, -1)), (V(0, 0, 1), V(-1, 0, 0))]; y1, y2, ys = p['siku'], p['siku'] + 2.2, p['balkon'][0][0]
    def petak(n, r, a, b, c, d, z=0.0, dv=5.6):
        t = U(n)
        for sx, nz in F:
            y = c
            while y < d - 1e-3: e = min(d, y + dv); g = t[1] + (t[3] - t[1]) * (e - y) / dv; f = lambda s, v: sx * s + nz * (r + z) + V(0, v, 0); m.quad(B, [f(a, y), f(b, y), f(b, e), f(a, e)], [(t[0], t[1]), (t[2], t[1]), (t[2], g), (t[0], g)]); y = e
    for a, b in ((-w, 0), (0, w)): petak('marmer', w, a, b, y0, y1)
    petak('kaki', w, -w - .2, w + .2, y0, y0 + .8, .2, .8); [m.quad(B, [sx * s + nz * r + V(0, y0 + .8, 0) for s, r in ((-w - .2, w + .2), (w + .2, w + .2), (w, w), (-w, w))], [U('putih')[:2]] * 4) for sx, nz in F]
    # jendela ramping: kisi di bawah, relung putih berukir berpuncak runcing di atasnya
    j0, j1 = y0 + 1.9, y1 - .9; jm = j0 + (j1 - j0) * .42; petak('kisi', w, -.55, .55, j0, jm, .05, 1.1); petak('ukir', w, -.55, .55, jm, j1, .05, 1.6)
    if lod == 0:
        petak('putih', w, -.8, .8, j0 - .3, j0, .22, 1); [petak('putih', w, s - .1, s + .1, j0, j1, .12, 9) for s in (-.62, .62)]; petak('putih', w, -.72, .72, j1, j1 + .2, .14, 1); t = U('putih')
        for sx, nz in F: f = lambda s, v, z: sx * s + nz * (w + z) + V(0, v, 0); m.quad(B, [f(-.8, j0, .02), f(.8, j0, .02), f(.8, j0, .22), f(-.8, j0, .22)][::-1], [t[:2]] * 4)
    # persegi menjadi segi delapan: empat muka tegak menyempit, empat sudut segitiga
    t = U('marmer'); c8 = o * T8
    for sx, nz in F:
        m.quad(B, [sx * -w + nz * w + V(0, y1, 0), sx * w + nz * w + V(0, y1, 0), sx * c8 + nz * o + V(0, y2, 0), sx * -c8 + nz * o + V(0, y2, 0)], [(t[0], t[1]), (t[2], t[1]), (t[2] * .75 + t[0] * .25, t[3] * .4 + t[1] * .6), (t[0] * .75 + t[2] * .25, t[3] * .4 + t[1] * .6)])
        m.quad(B, [sx * w + nz * w + V(0, y1, 0), sx * o + nz * c8 + V(0, y2, 0), sx * c8 + nz * o + V(0, y2, 0)], [(t[0] * .5 + t[2] * .5, t[1]), (t[2] * .8 + t[0] * .2, t[3] * .4 + t[1] * .6), (t[0] * .8 + t[2] * .2, t[3] * .4 + t[1] * .6)])
    segi(m, 'marmer', o, y2, o, ys, 5.6, (0, 0, .9, .3)); c = o
    for i, (y, a, tinggi, atas, c1) in enumerate(p['balkon']):
        akhir = i == len(p['balkon']) - 1; y = balkon(m, y, a, c, tinggi, atas, c1, lod); c = c1
        if akhir: break
        n = p['balkon'][i + 1][0]; k = y + 2.2; segi(m, 'putih', c + .3, y - .2, c + .3, y + .5); segi(m, 'ukir', c + .22, y + .5, c + .1, k, q=(0, 0, .6, .4)); segi(m, 'putih', c + .16, k, c, k + .3)
        segi(m, 'panel', c, k + .3, c, n - .25, 3.2 if lod < 2 else None)
        if lod == 2:
            for q in range(8): bidang_muka(m, 'hitam', q, c + .05, [(-.5, n - 1.2), (.5, n - 1.2)], n - 3.0)
        if lod < 2:       # deret jendela kecil berlengkung di bawah balkon berikutnya
            for q in range(8):
                L = lancip(.5, n - 1.7, n - .9, 4 if lod == 0 else 2); bidang_muka(m, 'hitam', q, c + .05, L, n - 3.0)
                if lod == 0: L1 = lancip(.72, n - 1.8, n - .6, 4); u = U('putih'); [m.quad(B, [di_muka(q, c + .1, *e), di_muka(q, c + .1, *f), di_muka(q, c + .1, *g), di_muka(q, c + .1, *g2)], [u[:2]] * 4) for e, f, g, g2 in zip(L, L[1:], L1[1:], L1)]; [m.quad(B, [di_muka(q, c + .1, x0, n - 3.1), di_muka(q, c + .1, x1, n - 3.1), di_muka(q, c + .1, x1, n - 1.7), di_muka(q, c + .1, x0, n - 1.7)], [u[:2]] * 4) for x0, x1 in ((-.72, -.5), (.5, .72))]
    # leher, kubah berusuk, pucuk emas dan bulan sabit
    r = p['kubah']; yk = p['yk']; n = (24, 10, 6)[lod]; t = U('putih'); segi(m, 'putih', c + .2, y - .1, c + .2, y + .3); m.lathe(B, [(r * .8, y), (r * .8, yk), (r * 1.02, yk + .1), (r * 1.02, yk + .4), (r * .86, yk + .5)], n, V(0, 0, 0), t)
    hk = r * 2.25; prof = [(.86, 0), (1.0, .16), (1.03, .32), (.95, .52), (.72, .72), (.42, .87), (.16, .97), (0, 1)] if lod < 2 else [(.86, 0), (1.02, .3), (.6, .78), (0, 1)]; R = lambda k: r * (1 - (.09 if lod == 0 and k % 2 else 0)); G = lambda k, q: V(math.sin(k * math.tau / n) * R(k) * q[0], yk + .5 + hk * q[1], math.cos(k * math.tau / n) * R(k) * q[0]); u = U('panel', .05, .05, .15, .2)
    for a, b in zip(prof, prof[1:]):
        for k in range(n): m.quad(B, [G(k, a), G(k + 1, a), G(k + 1, b), G(k, b)] if b[0] else [G(k, a), G(k + 1, a), G(k, b)], ([(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])] if k % 2 or lod else [U('krem')[:2]] * 4)[:4 if b[0] else 3])
    g = yk + .5 + hk; s = (h - g) / 5; m.lathe(B, [(.3, g - .15), (.12, g + .3 * s), (.42, g + .9 * s), (.42, g + 1.1 * s), (.12, g + 1.7 * s), (.3, g + 2.2 * s), (.1, g + 2.7 * s), (.07, g + 3.4 * s), (0, g + (5 if lod == 2 else 3.5) * s)], 8 if lod == 0 else 5 if lod == 1 else 3, V(0, 0, 0), U('emas'))
    if lod < 2:
        k = 12 if lod == 0 else 7; e = U('emas'); ro, ri = .82 * s, .62 * s; cy = h - ro; A0 = [(-1.05 + 2 * 1.05 * i / k) * math.pi * .78 for i in range(k + 1)]; po = [(math.sin(a) * ro, cy - math.cos(a) * ro) for a in A0]; pi = [(math.sin(a) * ri, cy + .16 * s - math.cos(a) * ri) for a in A0]
        for z, bl in ((.07, 1), (-.07, -1)):
            for a, b, c2, d in zip(po, po[1:], pi[1:], pi): m.quad(B, [V(q[0], q[1], z) for q in (a, b, c2, d)][::bl], [e[:2]] * 4)
    return m
def terang(p, lod):
    global B
    B = 'menara'; m = menara(p, lod); B = 'fasad_batu'; return m
# tinggi tiap bagian menara 89 m dihitung dari perspektif foto F5 (docs/RISET-MENARA.md); menara 137,5 m memakai bentuk yang sama dengan tiga balkon (PERKIRAAN)
# balkon: (alas konsol, apotema pagar, tinggi konsol, tinggi tritisan, apotema batang di atasnya)
MENARA = {
    'menara_hr89': {'h': 89.0, 'w': 4.4, 'dari': 21.0, 'siku': 31.0, 'balkon': [(34.6, 5.35, 3.7, 44.8, 3.35), (66.3, 4.4, 3.1, 75.2, 2.3)], 'kubah': 1.9, 'yk': 78.4},
    'menara_hr137': {'h': 137.5, 'w': 4.68, 'dari': 35.5, 'siku': 50.0, 'balkon': [(54.5, 5.9, 4.2, 66.5, 3.9), (86.0, 5.1, 3.7, 97.0, 3.3), (113.5, 4.4, 3.2, 122.8, 2.4)], 'kubah': 2.1, 'yk': 126.2},
}
def alas(w, H1, lod):
    """badan menara di bawah atap, untuk menara yang menonjol ke luar dinding: pita dan frisnya menerus dengan dinding"""
    m = Mesh(); y = [(0, ALAS, 'granit', .1), (ALAS, PITA[0], 'marmer', 0), (*PITA, 'pita', .08), (PITA[1], FRIS[0], 'marmer', 0), (*FRIS, 'fris', .1), (FRIS[1], H1, 'marmer', 0)]
    for i in range(4):
        t = i * math.pi / 2; c, s = math.cos(t), math.sin(t)
        for a, b, n, d in y:
            v = a
            while v < b - 1e-3:
                e = min(b, v + 5.6) if n == 'marmer' else b; u = U(n, 0, 0, 1, (e - v) / 5.6 if n == 'marmer' else 1); P = lambda x, yy: V(c * x + s * (w + d), yy, -s * x + c * (w + d))
                for x0, x1 in ((-w - d, 0), (0, w + d)): m.quad(B, [P(x0, v), P(x1, v), P(x1, e), P(x0, e)], [(u[0], u[1]), (u[2], u[1]), (u[2], u[3]), (u[0], u[3])])
                v = e
            if d and lod == 0:
                for yy, bl in ((a, -1), (b, 1)): m.quad(B, [V(c * x + s * z, yy, -s * x + c * z) for x, z in ((-w - d, w + d), (w + d, w + d), (w, w), (-w, w))][::bl], [U('putih')[:2]] * 4)
    return m
for n_, p_ in MENARA.items(): BUAT_MENARA = globals().setdefault('BUAT_MENARA', {}); BUAT_MENARA[n_] = lambda lod, p=p_: terang(p, lod); BUAT_MENARA[n_.replace('_hr', '_alas')] = lambda lod, p=p_: alas(p['w'], p['dari'], lod)
BUAT_MENARA['menara_konsol'] = menara_konsol


# ---------------------------------------------------------------- potret tegak lurus untuk tingkat detail jauh
BUAT = {'fs_polos': fs_polos, 'fs_jendela': fs_jendela, 'fs_masyrabiyah': fs_masyrabiyah, 'fs_pintu': fs_pintu, 'fs_mezanin': fs_mezanin, 'fs_lajur': fs_lajur, 'fs_atas': fs_atas, 'fs_jembatan': fs_jembatan, 'fs_ajyad': fs_ajyad, 'fs_kanopi': fs_kanopi, 'fs_gerbang': fs_gerbang}
BUAT |= BUAT_MS | BUAT_KA | {'fs_kubah': fs_kubah, 'gb_ukir': gb_ukir}
HANYA = sys.argv[sys.argv.index('--hanya') + 1].split(',') if '--hanya' in sys.argv else None      # lihat cepat beberapa modul saja, tanpa menulis berkas glb
if HANYA: BUAT = {n: f for n, f in BUAT.items() if n in HANYA}
MAJU = .2     # modul dinding dimajukan dari garis dinding, supaya kisi jendelanya yang menjorok ke dalam tidak tertutup dinding batu polos di belakangnya
def benda(n, lod, m):
    o = to_object(f'{n}_lod{lod}', m, M, 30)
    if n not in ('fs_gerbang', 'gb_ukir', 'ms_sudut', 'ka_gerbang', 'ms_safa', 'ms_kubah', 'ms_marwah', 'fs_kubah'): o.data.transform(Matrix.Translation((0, -MAJU, 0)))
    return o
objs = [benda(n, 0, f()) for n, f in BUAT.items()]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 6 if HANYA else 24; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 1.05
cam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
def potret(tampil, w, h, y0, px_m, berkas):
    for o in objs: o.hide_render = o.name[:-5] not in tampil
    sc.render.resolution_x, sc.render.resolution_y = round(w * px_m), round(h * px_m); cam.data.ortho_scale = max(w, h); cam.location = (0, -60, y0 + h / 2); cam.rotation_euler = (math.pi / 2, 0, 0); sc.render.filepath = berkas; bpy.ops.render.render(write_still=True); return Image.open(berkas).convert('RGBA')
if HANYA:
    potret(HANYA, 36, 32.5, 0, 34, os.path.join(OUT, 'hanya_muka.png')); cam.data.type = 'PERSP'; cam.data.lens = 32; sc.render.resolution_x, sc.render.resolution_y = 1200, 1000; cam.data.clip_end = 300
    for i, (a, b) in enumerate((((15, -30, 1.7), (0, 0, 13)), ((3, -10, 1.7), (-1, 0, 9)), ((-1.5, -1.8, 1.7), (2.5, 2.2, 7)), ((10, -14, 24), (4, 0, 24)), ((6, -12, 9), (2, -2, 9.5)))): cam.location = a; cam.rotation_euler = (Vector(b) - Vector(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(OUT, f'hanya_{i}.png'); bpy.ops.render.render(write_still=True)
    sys.exit()
if '--cepat' in sys.argv:
    for n in BUAT: potret([n], 25 if n == 'fs_gerbang' else MS_LEBAR.get(n, KA_LEBAR.get(n, 43 if n == 'ms_safa' else 31 if n == 'ms_kubah' else 18 if n == 'fs_kubah' else 9)) + .4, 32 if n == 'fs_gerbang' else 31 if n in BUAT_MS else 45 if n in BUAT_KA else 22, 0, 30, os.path.join(OUT, f'lihat_{n}.png'))
    cam.data.type = 'PERSP'; cam.data.lens = 30; sc.render.resolution_x, sc.render.resolution_y = 1100, 800
    for o in objs: o.hide_render = o.name[:-5] not in ('ms_safa', 'ms_kubah'); o.location = (0, 14.5, 30) if o.name[:-5] == 'ms_kubah' else (0, 0, 0)
    cam.location = (30, -62, 38); cam.rotation_euler = (Vector((0, 0, 17)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(OUT, 'lihat_ujung_safa.png'); bpy.ops.render.render(write_still=True); cam.data.type = 'ORTHO'
    for o in objs: o.hide_render = o.name[:-5] != 'fs_kubah'
    cam.data.type = 'PERSP'; cam.location = (9, -20, 14); cam.rotation_euler = (Vector((0, 0, 5.2)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(OUT, 'lihat_kubah_atap.png'); bpy.ops.render.render(write_still=True); cam.data.type = 'ORTHO'
    objs.clear()
    for n, f in BUAT_MENARA.items(): objs.append(to_object(f'{n}_lod0', f(0), M, 30)); potret([n], 26, 60 if '89' in n else 105, 30 if 'hr' in n else 0, 14, os.path.join(OUT, f'lihat_{n}.png')); print('SEGITIGA', n, tris(objs[-1]))
    sys.exit()
POTRET_G = (34.0, 30.2, 23)      # lebar, tinggi, dan piksel tiap meter potret gerbang besar
JW, JH = 2048, 1024; jauh = Image.new('RGB', (JW, JH), (166, 171, 178)); kasar = Image.new('RGB', (JW, JH), (255, 150, 0)); KOTAK = {}; x = 2
for n, w, h, pm, extra in [(n, LEBAR[n], H, 46, []) for n in LEBAR] + [('fs_gerbang', *POTRET_G, [])]:
    im = potret([n, 'gb_ukir'] if n == 'fs_gerbang' else [n], w, h, 0, pm, os.path.join(OUT, f'potret_{n}.png')); bg = Image.new('RGBA', im.size, (36, 32, 30, 255)); bg.alpha_composite(im); jauh.paste(bg.convert('RGB'), (x, 4)); KOTAK[n] = ((x + 1) / JW, 1 - (4 + im.height - 1) / JH, (x + im.width - 1) / JW, 1 - 5 / JH); x += im.width + 6
assert x <= JW, x
P = os.path.join(OUT, 'fasad_jauh.png'); jauh.save(P); print('LEBAR JAUH', x)
mj = bpy.data.materials.new('fasad_jauh'); mj.use_nodes = True; bs = mj.node_tree.nodes['Principled BSDF']; ti = mj.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(P); mj.node_tree.links.new(ti.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .6; mj.use_backface_culling = True; M['fasad_jauh'] = mj


def bidang(m, n, W, HH, x0, x1, y0, y1, z):
    a, b, c, d = KOTAK[n]; f = lambda x, y: (a + (c - a) * (x / W + .5), b + (d - b) * y / HH); m.quad('fasad_jauh', [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)])
def muka_jauh(m, n, w, y0, y1, u0=0, u1=1, z=.1):
    a, b, c, d = KOTAK[n]; f = lambda u, y: (a + (c - a) * u, b + (d - b) * y / H); m.quad('fasad_jauh', [V(-w, y0, z), V(w, y0, z), V(w, y1, z), V(-w, y1, z)], [f(u0, y0), f(u1, y0), f(u1, y1), f(u0, y1)])
# fasad Mas'a dari jauh: lembar potretnya sendiri
MPX, JM = 22, 1024; jm = Image.new('RGB', (JM, JM), (166, 171, 178)); x = 2
for n, w in MS_LEBAR.items():
    im = potret([n], w, HM, 0, MPX, os.path.join(OUT, f'potret_{n}.png')); bg = Image.new('RGBA', im.size, (36, 32, 30, 255)); bg.alpha_composite(im)
    kiri, atas = (x, 4) if n != 'ms_mezanin' else (2, 700); im2 = bg.convert('RGB')
    if n == 'ms_mezanin': im2 = im2.resize((im2.width, 320)); KOTAK[n] = ((kiri + 1) / JM, 1 - (atas + 319) / JM, (kiri + im2.width - 1) / JM, 1 - (atas + 1) / JM)
    else: KOTAK[n] = ((kiri + 1) / JM, 1 - (atas + im2.height - 1) / JM, (kiri + im2.width - 1) / JM, 1 - (atas + 1) / JM); x += im2.width + 6
    jm.paste(im2, (kiri, atas))
assert x <= JM + 6, x
objs.append(to_object('sf_sempit_lod0', sf_sempit(), M, 30)); im = potret(['sf_sempit'], SF_N, HM, 0, MPX, os.path.join(OUT, 'potret_sf_sempit.png')); bg = Image.new('RGBA', im.size, (36, 32, 30, 255)); bg.alpha_composite(im); im2 = bg.convert('RGB').resize((im.width, 336)); jm.paste(im2, (130, 676)); KOTAK['sf_sempit'] = (131 / JM, 1 - (676 + 335) / JM, (129 + im2.width) / JM, 1 - 677 / JM); bpy.data.objects.remove(objs.pop())
P2 = os.path.join(OUT, 'masaa_jauh.png'); jm.save(P2); print('LEBAR JAUH MAS\'A', x)
mm = bpy.data.materials.new('masaa_jauh'); mm.use_nodes = True; bs2 = mm.node_tree.nodes['Principled BSDF']; ti2 = mm.node_tree.nodes.new('ShaderNodeTexImage'); ti2.image = bpy.data.images.load(P2); mm.node_tree.links.new(ti2.outputs['Color'], bs2.inputs['Base Color']); bs2.inputs['Roughness'].default_value = .6; mm.use_backface_culling = True; M['masaa_jauh'] = mm
def ms_bidang(m, n, x0, x1, y0, y1, z=.6, W=None, q=(0, 1)):
    """bidang bergambar potret petak `n`; `W` lebar pemakaiannya dan `q` rentang mendatar potretnya"""
    a, b, c, d = KOTAK[n]; W = W or MS_LEBAR[n]; f = lambda x, y: (a + (c - a) * (q[0] + (q[1] - q[0]) * (x / W + .5)), b + (d - b) * min(1, y / HM)); m.quad('masaa_jauh', [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)])
def ms_safa_jauh(lod):
    m = Mesh(); s = -SF_A * SF_R
    for n, w, k in (('sf_sempit', SF_N, 2), ('ms_lengkung', SF_L, 3)) * 3 + (('sf_sempit', SF_N, 2),):
        p = Mesh(); k = k if lod == 1 else 1
        for i in range(k):
            x0, x1 = -w / 2 + i * w / k, -w / 2 + (i + 1) * w / k
            if lod == 1: ms_bidang(p, n, x0, x1, 0, 26.3, .6, w); ms_bidang(p, n, x0, x1, 26.3, HM + .12, .95, w); rata(p, 'putih', x0, x1, 26.3, .55, .95, False)
            else: ms_bidang(p, n, x0, x1, 0, HM + .12, .6, w)
            rata(p, 'putih', x0, x1, HM + .12, -.3, .95 if lod == 1 else .6)
        lengkungkan(m, p, s + w / 2, SF_R, SAFA['tonjol'] - SF_R, 99); s += w
    atap_safa(m, 7); return m
def ms_jauh(n, lod):
    if n == 'ms_safa': return ms_safa_jauh(lod)
    if n == 'ms_kubah': return ms_kubah(lod)
    if n == 'ms_marwah': return ms_marwah(lod)
    m = Mesh(); W = MS_LEBAR.get(n) or MS_SAMBUNG[n]; w = W / 2; T = HM + .12
    def atas(e, x0=-w, x1=w, y=0):
        """dinding sampai mahkota; tingkat 1 dengan pelipit yang menonjol"""
        if lod == 1: ms_bidang(m, e, x0, x1, y, 26.3); ms_bidang(m, e, x0, x1, 26.3, T, .95); rata(m, 'putih', x0, x1, 26.3, .55, .95, False)
        else: ms_bidang(m, e, x0, x1, y, T)
        rata(m, 'putih', x0, x1, T, -.3, .95 if lod == 1 else .6)
    if n == 'ms_sudut': return ms_sudut(lod)
    if n == 'ms_lengkung': atas(n)
    elif n == 'ms_atas': atas('ms_lengkung', y=ATAP)
    elif n == 'ms_polos': return ms_polos()
    elif n == 'ms_gerbang':
        g = MS_GERBANG; r = g['half']; L = lancip(r, g['kaki'], g['puncak'], 4 if lod == 1 else 2); atas(n, y=9.8); k = KOTAK[n]; f = lambda x, y: (k[0] + (k[2] - k[0]) * (x / W + .5), k[1] + (k[3] - k[1]) * y / HM)
        for s in (-1, 1): a, b = sorted((s * r, s * w)); ms_bidang(m, n, a, b, 0, 9.8); samping(m, 'krem', s * r, 0, g['kaki'], -.7, .6, -s)
        for p, q in zip(L, L[1:]): m.quad('masaa_jauh', [V(p[0], p[1], .6), V(q[0], q[1], .6), V(q[0], 9.8, .6), V(p[0], 9.8, .6)], [f(*p), f(*q), f(q[0], 9.8), f(p[0], 9.8)]); t = U('krem'); m.quad(B, [V(p[0], p[1], .6), V(p[0], p[1], -.7), V(q[0], q[1], -.7), V(q[0], q[1], .6)][::-1], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])])
        punggung_lengkung(m, L, r + .3, 12.0, -.7, 0)
    else:       # bukaan persegi
        h, y0, y1 = {'ms_pintu': (PINTU_W, 0, PINTU_H), 'ms_mezanin': (1.4, *MS_MEZ), 'ms_muka': (MS_MUKA['half'], 0, MS_MUKA['h'])}[n]; atas(n, y=y1)
        for s in (-1, 1): a, b = sorted((s * h, s * w)); ms_bidang(m, n, a, b, 0, y1); samping(m, 'krem', s * h, y0, y1, -.34, .6, -s)
        if y0: ms_bidang(m, n, -h, h, 0, y0)
        rata(m, 'krem', -h, h, y1, -.34, .6, False)
    return m


# fasad Raja Abdullah dari jauh
KPX, KJ = 16, (1024, 1280); kj = Image.new('RGB', KJ, (166, 171, 178)); x = 2
for n, w in KA_LEBAR.items():
    if n == 'ka_gerbang': continue
    y0, h = (HK, HK2 - HK) if n == 'ka_atas' else (0, HK); im = potret([n], w, h, y0, KPX, os.path.join(OUT, f'potret_{n}.png')); bg = Image.new('RGBA', im.size, (36, 32, 30, 255)); bg.alpha_composite(im); kj.paste(bg.convert('RGB'), (x, 4))
    KOTAK[n] = ((x + 1) / KJ[0], 1 - (4 + im.height - 1) / KJ[1], (x + im.width - 1) / KJ[0], 1 - 5 / KJ[1]); x += im.width + 6
assert x <= KJ[0] + 6, x
im = potret(['ka_gerbang'], 38.0, 44.0, 0, 15.5, os.path.join(OUT, 'potret_ka_gerbang.png')); bg = Image.new('RGBA', im.size, (36, 32, 30, 255)); bg.alpha_composite(im); kj.paste(bg.convert('RGB'), (2, 584)); assert 584 + im.height <= KJ[1]
KOTAK['ka_gerbang'] = (3 / KJ[0], 1 - (584 + im.height - 1) / KJ[1], (2 + im.width - 1) / KJ[0], 1 - 585 / KJ[1])
P3 = os.path.join(OUT, 'abdullah_jauh.png'); kj.save(P3); mk = bpy.data.materials.new('abdullah_jauh'); mk.use_nodes = True; bs3 = mk.node_tree.nodes['Principled BSDF']; ti3 = mk.node_tree.nodes.new('ShaderNodeTexImage'); ti3.image = bpy.data.images.load(P3); mk.node_tree.links.new(ti3.outputs['Color'], bs3.inputs['Base Color']); bs3.inputs['Roughness'].default_value = .6; mk.use_backface_culling = True; M['abdullah_jauh'] = mk
def ka_gerbang_jauh(lod):
    m = Mesh(); g = KG; H2, F, zf, YL, S = g['half'], g['depan'], g['layar'][1] + .1, g['lis'], g['petak']; W2 = H2 + g['pier']; M2 = H2 + 3; a, b, c, d = KOTAK['ka_gerbang']; f = lambda x, y: (a + (c - a) * (x / 38 + .5), b + (d - b) * min(1, y / 44))
    def bid(x0, x1, y0, y1, z): m.quad('abdullah_jauh', [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)])
    def sisi(x, y0, y1, za, zb, e):
        y = y0
        while y < y1 - 1e-3: t = min(y1, y + 5.6); samping(m, 'marmer', x, y, t, za, zb, e, (0, 0, min(1, (zb - za) / 4), (t - y) / 5.6)); y = t
    for s in (-1, 1):
        for p, q, Z, zb in ((H2, M2, F, F - 1.2), (M2, W2, F - 1.2, -.3)): x0, x1 = sorted((s * p, s * q)); bid(x0, x1, 0, YL, Z); sisi(s * q, 0, YL, zb, Z, s)
        sisi(s * H2, 0, 40, .5, F, -s)
    yk = 13.5; bid(-H2, H2, yk, 36.6, zf); bid(-H2, H2, 36.6, 40.0, zf + .8); rata(m, 'putih', -H2, H2, 36.6, zf, zf + .8, False); bid(-H2 - .7, H2 + .7, 40.0, 43.1, F + .5); rata(m, 'putih', -H2 - .7, H2 + .7, 40.0, zf, F + .5, False); belakang(m, 'putih', -H2 - .7, H2 + .7, YL, 43.1, F + .1)
    rata(m, 'krem', -W2, W2, YL, -.3, F - 1.2); rata(m, 'krem', -M2, M2, YL, F - 1.2, F); rata(m, 'plafon', -H2, H2, yk, .5, zf, False); punggung(m, -W2, W2, 35.5, YL, -.3)
    for x in (-1.5 * S, -S / 2, S / 2, 1.5 * S):
        if lod == 1: m.lathe(B, [(.6, 0), (.5, 1.6), (.5, 12), (.85, 13.2)], 7, V(x, 0, zf - .6), U('kelabu'))
        else: balok(m, 'kelabu', x - .5, x + .5, 0, yk, zf - 1, zf, atas=False, bawah=False)
        t = S / 2 - g['pintu']; x0, x1 = max(x - t, -H2), min(x + t, H2); balok(m, 'panel', x0, x1, 0, yk, -.6, .6, 'krem', atas=False, bawah=False)
    for cx in (-S, 0, S):
        balok(m, 'putih', cx - 3.5, cx + 3.5, 13, yk, -.3, .9, atas=False)
        for s in (-1, 1): x = cx + s * 3.34; [samping(m, 'kisi_hijau', x + e * .11, y, y + 6.4, -4.1, -.6, e) for e in (-1, 1) for y in (.1, 6.5)]
    return m
def ka_jauh(n, lod):
    if n == 'ka_gerbang': return ka_gerbang_jauh(lod)
    if n == 'ka_atas_polos':       # potret tepi polos petak jendelanya, supaya sewarna dari jauh
        m = Mesh(); a, b, c, d = KOTAK['ka_atas']; e = a + (c - a) * .15; m.quad('abdullah_jauh', [V(-.5, HK, KZ + .05), V(.5, HK, KZ + .05), V(.5, HK2 + .12, KZ + .05), V(-.5, HK2 + .12, KZ + .05)], [(a, b), (e, b), (e, d), (a, d)]); rata(m, 'putih', -.5, .5, HK2 + .12, -.3, KZ + .05); return m
    if n in KA_SAMBUNG: return BUAT_KA[n]()
    m = Mesh(); W = KA_LEBAR[n]; w = W / 2; Y0, T = (HK, HK2) if n == 'ka_atas' else (0, HK); Z = KZ2 if n in ('ka_pintu', 'ka_jembatan', 'ka_gapura') else KZ + .05; a, b, c, d = KOTAK[n]; f = lambda x, y: (a + (c - a) * (x / W + .5), b + (d - b) * min(1, (y - Y0) / (T - Y0)))
    def bid(x0, x1, y0, y1): m.quad('abdullah_jauh', [V(x0, y0, Z), V(x1, y0, Z), V(x1, y1, Z), V(x0, y1, Z)], [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)])
    rata(m, 'putih', -w, w, T + .12, -.3, Z)
    if Z == KZ2: sisi_blok(m, W)
    if n == 'ka_pintu':        # di atas pintu setinggi 9,9 m kacanya ikut potret
        h = KA_PINTU['half']; bid(-w, -h, 0, 9.9); bid(h, w, 0, 9.9); bid(-w, w, 9.9, T + .12); rata(m, 'krem', -h, h, 9.9, -.15, Z, False); [samping(m, 'krem', s * h, 0, 9.9, -.15, Z, -s) for s in (-1, 1)]
    elif n == 'ka_jembatan': g = KA_JEMBATAN; h, y0, y1 = g['half'], g['y0'], g['y1']; bid(-w, w, 0, y0); bid(-w, -h, y0, y1); bid(h, w, y0, y1); bid(-w, w, y1, T + .12); rata(m, 'krem', -h, h, y1, -.15, Z, False); [samping(m, 'krem', s * h, y0, y1, -.15, Z, -s) for s in (-1, 1)]
    else: bid(-w, w, Y0, T + .12)
    if n == 'ka_serambi':
        T0, T1, D = KA_TERAS; balok(m, 'putih', -w, w, T0, T1 + .14, KZ, D)
        kubah_teras(m, 8 if lod == 1 else 5)
    return m


def ajyad_jauh(m):
    """Bab Ajyad dari jauh: potret dinding polos di tiga petak, tritisan dan tiang pintunya"""
    W, q = SAMBUNG['fs_ajyad'], AJYAD; a, b, c, d = KOTAK['fs_polos']; f = lambda u, y: (a + (c - a) * u, b + (d - b) * y / H)
    for i in range(3):
        x0, x1 = -W / 2 + i * W / 3, -W / 2 + (i + 1) * W / 3
        for y0, y1 in ((0, q['y0']), (q['y1'], H)): m.quad('fasad_jauh', [V(x0, y0, .1), V(x1, y0, .1), V(x1, y1, .1), V(x0, y1, .1)], [f(0, y0), f(1, y0), f(1, y1), f(0, y1)])
    for s in (-1, 1): e, g = sorted((s * q['half'], s * W / 2)); muka(m, 'marmer', e, g, q['y0'], q['y1'], .1, (0, 0, .3, .6)); samping(m, 'kelabu', s * q['half'], q['y0'], q['y1'], -.45, .1, -s)
    for s in (-1, 1): balok(m, 'krem', s * 2.0 - .3, s * 2.0 + .3, q['y0'], q['y1'], -.4, .1, atas=False, bawah=False); belakang(m, 'krem', s * 2.0 - .3, s * 2.0 + .3, q['y0'], q['y1'], -.4)
    balok(m, 'putih', -q['half'] - .8, q['half'] + .8, q['y1'], q['y1'] + .4, .1, 2.2); punggung_ajyad(m, -.45)
def jauh_modul(n, lod):
    if n == 'fs_kubah': return fs_kubah(lod)
    m = Mesh(); W = LEBAR.get(n, 24.0); w = W / 2
    if n in SAMBUNG:
        w = SAMBUNG[n] / 2; y0, y1 = JEMBATAN; f = lambda a, b: muka_jauh(m, 'fs_polos', w, a, b)
        {'fs_lajur': lambda: muka_jauh(m, 'fs_polos', w, 0, H, .02, .27), 'fs_atas': lambda: f(BUKA_ATAS, H), 'fs_ajyad': lambda: ajyad_jauh(m), 'fs_jembatan': lambda: (f(0, y0), f(y1, H))}[n](); return m
    if n == 'fs_kanopi':
        t = U('genting'); y, D, k = 10.35, 1.75, 2.5; m.quad(B, [V(-k, y, D), V(k, y, D), V(k - .75, y + 1.75, .1), V(-k + .75, y + 1.75, .1)], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3]), (t[0], t[3])]); balok(m, 'putih', -k, k, y - .3, y, .05, D, atas=False)
        for s in (-1, 1): Q = [V(s * k, y, D), V(s * k, y, 0), V(s * (k - .75), y + 1.75, .1)]; m.quad(B, Q if s > 0 else Q[::-1], [(t[0], t[1]), (t[2], t[1]), (t[2], t[3])])
        if lod == 1:
            for i in range(4): e = -k + .3 + i * (2 * k - .6) / 3; balok(m, 'putih', e - .12, e + .12, y - 1.3, y - .3, .05, D * .7)
        return m
    if n == 'gb_ukir':       # dari jauh tinggal gulungan dan daun di bahu pilar; sisanya ikut potret gerbangnya
        if lod == 1: return gb_ukir(1)
        for s in (-1, 1): gabung(m, ukir('gulung', 1, sisi=((s, 1),)), (s * 9.8, 25.5, GERBANG['muka'] + .05)); gabung(m, ukir('daun', 1, sisi=((s, 1),)), (s * 10.95, 25.16, GERBANG['muka'] - .25), 1.05)
        return m
    if n == 'fs_gerbang':
        g = GERBANG; W, HT, F, FS, zf, H0, H1, H2, H3, HB, T, DW, h = POTRET_G[0], POTRET_G[1], g['muka'] + .05, g['muka_sayap'] + .05, 2.8, 7.73, g['tepi'], 12.0, g['sayap'], g['blok'], g['bahu_sayap'], g['dinding'], g['pintu']; bid = lambda *a: bidang(m, n, W, HT, *a)
        for s in (-1, 1):
            bid(*sorted((s * H1, s * H2)), 0, 25.16, F); bid(*sorted((s * H2, s * H3)), 0, T, FS); bid(*sorted((s * H0, s * H1)), 0, h, zf); rata(m, 'krem', *sorted((s * HB, s * H2)), 25.16, -3, F); rata(m, 'krem', *sorted((s * H2, s * H3)), T, -3, FS)
            for x, y0, y1, a, b, q in ((H1, 0, 25, zf, F, -s), (H2, 0, 25.1, FS, F, s), (H2, T, 25.1, -3, FS, s), (H3, 0, T, -1.6, FS, s), (HB, 25.16, 28.8, -3, F, s), (HB + 1.1, 28.9, 30, -3, F + .3, s), (SISI_G, 0, h, DW, zf, -s)): dinding_samping(m, s * x, y0, y1, a, b, q, 'putih' if y0 == 28.9 else 'marmer')
            punggung(m, *sorted((s * 7, s * H2)), 0, 25, -3); punggung(m, *sorted((s * H2, s * H3)), H, T, -3); ubin(m, 'marmer', *sorted((s * HB, s * (HB + .9))), 25, 28.9, -3, 4, 5.6)
        bid(-H1, H1, h, 25, zf); bid(-HB, HB, 25, 28.9, F); bid(-HB - 1.1, HB + 1.1, 28.9, 30, F + .3); rata(m, 'krem', -H1, H1, 25, zf, F, False); rata(m, 'putih', -HB - 1.1, HB + 1.1, 28.9, F, F + .3, False); rata(m, 'krem', -HB - 1.1, HB + 1.1, 30, -3, F + .3); rata(m, 'krem', -H0, H0, h, DW, zf, False); punggung(m, -7, 7, 10.6, H, -3)
        for c in (-7.05, -2.35, 2.35, 7.05): x0, x1 = c - .4, c + .4; bid(x0, x1, 0, h, zf); samping(m, 'putih', x0, 0, h, zf - .7, zf, -1); samping(m, 'putih', x1, 0, h, zf - .7, zf, 1)
        for x0, x1 in ((-SISI_G, -6.55), (-2.85, -1.85), (1.85, 2.85), (6.55, SISI_G)): bid(x0, x1, 0, h, DW)
        return m
    if n == 'fs_pintu':
        for a, b, y0, y1 in ((-w, -PINTU_W, 0, PINTU_H), (PINTU_W, w, 0, PINTU_H), (-w, w, PINTU_H, H)): bidang(m, n, W, H, a, b, y0, y1, .08)
        for s in (-1, 1): samping(m, 'emas', s * PINTU_W, 0, PINTU_H, -.34, .08, -s)
        rata(m, 'putih', -PINTU_W, PINTU_W, PINTU_H, -.34, .08, False); return m
    if n == 'fs_mezanin': bidang(m, n, W, H, -w, w, 0, 5.25, .08); bidang(m, n, W, H, -w, w, 8.85, H, .08); return m
    if n == 'fs_masyrabiyah' and lod == 1:
        for a, b, y0, y1, z in ((-w, -4.2, 0, H, .08), (4.2, w, 0, H, .08), (-4.2, 4.2, 13.9, H, .08), (-4.2, 4.2, 0, 13.9, .5)): bidang(m, n, W, H, a, b, y0, y1, z)
        for s in (-1, 1): samping(m, 'krem', s * 4.2, 0, 13.9, .08, .5, s)
        rata(m, 'putih', -4.2, 4.2, 13.9, .08, .5); return m
    if lod == 1:
        bidang(m, n, W, H, -w, w, 0, FRIS[0], .08); bidang(m, n, W, H, -w, w, *FRIS, .2); bidang(m, n, W, H, -w, w, FRIS[1], GIGI[0] - .12, .08); bidang(m, n, W, H, -w, w, GIGI[0] - .12, H, .3); rata(m, 'hijau', -w, w, FRIS[1], .08, .2); rata(m, 'hijau', -w, w, FRIS[0], .08, .2, False); rata(m, 'putih', -w, w, GIGI[0] - .12, .08, .3, False); return m
    bidang(m, n, W, H, -w, w, 0, H, .1); return m


for n, f in BUAT_MENARA.items(): objs += [to_object(f'{n}_lod{l}', f(l), M, 30) for l in (0, 1, 2)]
for n in BUAT: objs += [benda(n, l, (ms_jauh if n in BUAT_MS else ka_jauh if n in BUAT_KA else jauh_modul)(n, l)) for l in (1, 2)]
for o in objs: o.hide_render = False; print('SEGITIGA', o.name, tris(o))
export(os.path.join(OUT, 'fasad_haram.glb'), objs, export_image_quality=82)
print('SELESAI', os.path.getsize(os.path.join(OUT, 'fasad_haram.glb')))

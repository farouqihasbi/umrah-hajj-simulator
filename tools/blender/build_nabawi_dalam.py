# Interior Masjid Nabawi (perluasan Raja Fahd dan bagian Utsmani) dengan cahaya statis yang di-bake.
#
#   bun tools/blender/nabawi_tata.ts                                           (contoh susunan modul dari permainan)
#   python tools/blender/build_nabawi_dalam.py <folder keluaran> [--cepat]     (modul bpy, Pillow, numpy)
# lalu salin nabawi_dalam.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/nabawi_dalam.glb
#
# Bentuk NURBS berasal dari Grasshopper (tools/rhino/interior.py jenis 8, 9 dan 16 sampai 28). Semua bidang yang aslinya bertulisan ayat atau nama
# dibiarkan kosong atau berisi ornamen tanpa huruf. Ukuran, sumber, dan tingkat keyakinan: docs/UKURAN.md.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import kdtree
from asetlib import Atlas, Mesh, V, baca_rhino, pbr, to_object, tris, world_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); CEPAT = '--cepat' in ARG; RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
TATA = json.load(open(os.path.join(RH, 'nabawi_tata.json'), encoding='utf8'))

# ---------------------------------------------------------------- atlas
A = Atlas(1024); LG = 150; EM = ((212, 168, 82), 190, 80, LG); EM2 = ((150, 108, 44), 90, 110, LG); HJ = (22, 78, 58); MM = (246, 244, 239); GD = (226, 212, 184); GT = (196, 178, 146); HT = (60, 55, 50); KR = (238, 216, 194); MR = (128, 34, 36); BR = (34, 78, 132); PT = (247, 245, 240); KAYU = (112, 62, 34)
for n, *r in (('petak_bintang', 0, 0, 200, 200), ('petak_kisi', 206, 0, 200, 200), ('plafon_jauh', 412, 0, 256, 256), ('kubah_kayu', 674, 0, 344, 344), ('kapital', 0, 206, 200, 118), ('gerigi', 206, 206, 200, 26), ('friz', 206, 238, 200, 60), ('piring', 412, 262, 220, 220),
              ('belang', 0, 330, 406, 50), ('muka', 0, 386, 200, 180), ('arabes', 206, 386, 200, 180), ('ubin_biru', 412, 488, 128, 128), ('kelopak', 546, 488, 110, 90), ('mozaik', 546, 584, 110, 60), ('zigzag', 674, 350, 110, 90), ('sinar', 790, 350, 228, 60), ('pita_emas', 790, 416, 228, 28), ('kisi_ac', 790, 450, 60, 40),
              ('pita_medali', 790, 496, 228, 50), ('pita_hijau', 790, 552, 228, 40), ('pita_merah', 790, 598, 228, 64), ('kisi_kuningan', 674, 446, 110, 150), ('kisi_hijau', 674, 602, 110, 150), ('kisi_emas', 412, 622, 160, 170), ('papan_hijau', 790, 668, 228, 50), ('ceruk', 0, 572, 90, 210), ('marmer', 96, 572, 200, 200),
              ('pintu', 302, 572, 100, 190), ('sisi_mimbar', 0, 788, 260, 236), ('papan_mimbar', 302, 768, 104, 30), ('porselen', 412, 798, 90, 50), ('panel_marmer', 508, 798, 120, 50), ('jendela_bundar', 634, 758, 120, 120), ('panel_kiblat', 266, 804, 140, 170), ('pagar_emas', 412, 854, 130, 60), ('roset', 760, 758, 256, 256),
              ('pita', 412, 920, 340, 36)): A.region(n, *r)
SW = {'krem': (KR, 130, 0), 'marmer_muda': (MM, 65, 0), 'emas': (EM[0], 80, LG), 'gading': (GD, 140, 0), 'gading_tua': (GT, 140, 0), 'hijau_tua': ((28, 70, 50), 110, 0), 'karpet': ((126, 40, 44), 210, 0), 'papan_putih': ((240, 226, 188), 90, 40), 'putih': (PT, 140, 0)}
for i, n in enumerate(SW): A.region(n, 412 + (i % 8) * 42, 962 + (i // 8) * 32, 28, 28)
def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def poli(n, pts, *a): A.poly(px(n, pts), *a)
def fill(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; rect(n, -2, -2, w + 2, hh + 2, col, h, r, m)
def line(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
def bulat(cx, cy, r, k=32, t0=0.0): return [(cx + r * math.cos(t0 + i / k * 2 * math.pi), cy + r * math.sin(t0 + i / k * 2 * math.pi)) for i in range(k + 1)]
def titik_bintang(cx, cy, r, pts=8, k=.6, t0=0.0): return [(cx + math.cos(t0 + i * math.pi / pts) * (r if i % 2 == 0 else r * k), cy + math.sin(t0 + i * math.pi / pts) * (r if i % 2 == 0 else r * k)) for i in range(2 * pts + 1)]
def bintang(n, cx, cy, r, w, col, *a, **q): P = titik_bintang(cx, cy, r, **q); line(n, P + P[1:2], w, col, *a)
def bingkai(n, d, w, *a): _, _, x, y = A.at[n]; line(n, [(d, d), (x - d, d), (x - d, y - d), (d, y - d), (d, d), (d + 4, d)], w, *a)
def sulur(n, y, amp, langkah, *a):
    """jalinan sulur dan daun, ornamen tanpa huruf"""
    _, _, w, _ = A.at[n]
    for s in (1, -1): line(n, [(x, y + s * amp * math.sin(x / langkah * math.pi)) for x in range(-2, w + 4, 3)], max(1.2, amp * .16), *a)
    for i in range(int(w / langkah) + 1): x = (i + .5) * langkah; poli(n, [(x - amp * .42, y), (x, y - amp * .5), (x + amp * .42, y), (x, y + amp * .5)], *a)


for n, (c, r, m) in SW.items(): fill(n, c, 128, r, m)
rng = np.random.default_rng(9)
def urat(n, k, c):
    _, _, w, h = A.at[n]
    for _ in range(k):
        x, y = rng.uniform(0, w), rng.uniform(0, h); p = [(x, y)]
        for _ in range(6): x, y = min(w - 1, max(0, x + rng.uniform(4, 24))), min(h - 1, max(0, y + rng.uniform(-12, 16))); p.append((x, y))
        line(n, p, .9, c, 126, 65)
fill('marmer', MM, 128, 65); urat('marmer', 18, (220, 218, 213))
# petak plafon: bintang delapan bertingkat, dan kisi bintang silang
fill('petak_bintang', GD, 128, 140); bingkai('petak_bintang', 5, 8, (238, 226, 202), 185, 130)
for r, k, w, c in ((92, .77, 5, (240, 230, 208)), (66, .6, 4, GT), (40, .55, 4, (240, 230, 208))): bintang('petak_bintang', 100, 100, r, w, c, 170 if c != GT else 80, 140, k=k)
for i in range(8): a = i * math.pi / 4 + math.pi / 8; bintang('petak_bintang', 100 + math.cos(a) * 80, 100 + math.sin(a) * 80, 13, 2.2, GT, 80, 140, pts=6)
poli('petak_bintang', bulat(100, 100, 13), *EM)
fill('petak_kisi', GD, 128, 140); bingkai('petak_kisi', 5, 8, (238, 226, 202), 185, 130)
for i in range(4):
    for j in range(4): cx, cy = 29 + i * 47.5, 29 + j * 47.5; bintang('petak_kisi', cx, cy, 22, 3, (240, 230, 208), 175, 140, k=.68); poli('petak_kisi', titik_bintang(cx, cy, 9, 4, .5), GT, 80, 150, 0)
# plafon dari jauh: balok, sembilan petak
fill('plafon_jauh', GD, 128, 140); s0, s1 = 256 * .347, 256 * .297
for i in range(-1, 2):
    for j in range(-1, 2): cx, cy = 128 + i * 50.6, 128 + j * 50.6; rect('plafon_jauh', cx - 20, cy - 20, cx + 20, cy + 20, (188, 168, 134), 80, 150); rect('plafon_jauh', cx - 15, cy - 15, cx + 15, cy + 15, (208, 190, 156), 60, 150); bintang('plafon_jauh', cx, cy, 13, 2, (236, 224, 200), 90, 150)
line('plafon_jauh', [(128 - s0, 128 - s0), (128 + s0, 128 - s0), (128 + s0, 128 + s0), (128 - s0, 128 + s0), (128 - s0, 128 - s0)], 3, GT, 90, 150)
# sisi dalam kubah geser: kayu berukir; bidang persegi 18 m berlubang bundar 14,2 m, lalu cangkang dengan bintang bersinar
T = 'kubah_kayu'; fill(T, (138, 92, 54), 128, 120); C = 172; SK = 344 / 18
for y in range(0, 344, 6): line(T, [(0, y), (344, y + 3)], .8, (126, 82, 46), 124, 125)
bingkai(T, 6, 5, *EM); bingkai(T, 16, 2, *EM)
for sx in (-1, 1):
    for sy in (-1, 1): x, y = C + sx * 140, C + sy * 140; bintang(T, x, y, 24, 2.6, *EM); bintang(T, x, y, 13, 2, *EM); poli(T, bulat(x, y, 5), (64, 150, 140), 170, 70, 0)
line(T, bulat(C, C, 7.1 * SK, 64), 5, *EM); R1 = 6.7 * SK
poli(T, bulat(C, C, R1 - 4, 64), (108, 68, 40), 118, 120, 0)
for r, k, p, w in ((R1 - 8, .80, 16, 3.2), (R1 * .74, .70, 16, 3), (R1 * .48, .62, 16, 2.4), (R1 * .28, .6, 8, 2.2)): bintang(T, C, C, r, w, *EM, pts=p, k=k)
for i in range(16):
    a = i * math.pi / 8 + math.pi / 16
    for rr, s in ((R1 * .88, 8), (R1 * .60, 6.5), (R1 * .38, 4.5)): x, y = C + math.cos(a) * rr, C + math.sin(a) * rr; poli(T, titik_bintang(x, y, s, 8, .7), (224, 190, 112), 175, 85, LG); poli(T, bulat(x, y, s * .42, 10), (58, 146, 138), 180, 70, 0)
    line(T, [(C + math.cos(a) * R1 * .2, C + math.sin(a) * R1 * .2), (C + math.cos(a) * (R1 - 8), C + math.sin(a) * (R1 - 8))], 1.4, *EM2)
poli(T, bulat(C, C, 10), *EM)
# kapital kuningan: tiga tingkat relief geometris
fill('kapital', EM[0], 128, 85, LG)
for t in range(3):
    y0, y1, m = 4 + t * 38, 40 + t * 38, 4 + t
    for i in range(m): x0, x1 = i * 200 / m, (i + 1) * 200 / m; poli('kapital', [(x0 + 5, y1 - 4), (x0 + 5, y0 + 12), ((x0 + x1) / 2, y0 + 1), (x1 - 5, y0 + 12), (x1 - 5, y1 - 4)], (176, 130, 56), 90, 100, LG); bintang('kapital', (x0 + x1) / 2, y0 + 21, 9, 2, (238, 200, 116), 185, 75, LG, pts=6)
for y in (2, 41, 79, 116): line('kapital', [(-2, y), (202, y)], 3, (240, 204, 122), 205, 70, LG)
fill('gerigi', (176, 156, 122), 70, 150)
for i in range(20): poli('gerigi', [(i * 10, 26), (i * 10 + 5, 4), (i * 10 + 10, 26)], (240, 230, 208), 190, 130, 0)
# batu selang hitam dan putih, dengan nat tipis
n = 'belang'; fill(n, PT, 128, 75); B = 21
for i in range(B):
    if i % 2 == 0: rect(n, i * 406 / B, -2, (i + 1) * 406 / B, 52, HT, 128, 70)
    line(n, [(i * 406 / B, 0), (i * 406 / B, 50)], 1, (170, 164, 152), 90, 120)
for n, c1, c2 in (('muka', (240, 230, 208), GT), ('arabes', None, None)):
    fill(n, KR if n == 'muka' else MM, 128, 130 if n == 'muka' else 75); _, _, w, h = A.at[n]
    if n == 'muka':
        for j in range(5): line(n, [(0, j * 45), (200, j * 45)], 1.6, GT, 92, 140); [line(n, [(i * 50 + (j % 2) * 25, j * 45), (i * 50 + (j % 2) * 25, j * 45 + 45)], 1.2, GT, 96, 140) for i in range(5)]
        for sx in (26, 174): bintang(n, sx, 34, 20, 2.4, GT, 90, 140); poli(n, titik_bintang(sx, 34, 8), *EM)
        rect(n, 0, 0, 200, 5, *EM)
    else:
        for i in range(5):
            for j in range(4): cx, cy = 20 + i * 40, 22.5 + j * 45; bintang(n, cx, cy, 18, 2.2, *EM); bintang(n, cx, cy, 9, 1.8, (150, 48, 44), 120, 90, 0, pts=4); [poli(n, bulat(cx + sx * 20, cy + 22.5, 3.4, 10), HJ, 130, 90, 0) for sx in (-1, 1)]
fill('friz', GD, 128, 140); sulur('friz', 30, 15, 25, (243, 234, 214), 180, 140, 0)
for y in (4, 56): line('friz', [(-2, y), (202, y)], 4, *EM)
fill('piring', EM[0], 100, 90, LG)
for r in (45, 76, 105): line('piring', bulat(110, 110, r, 48), 4, (240, 204, 122), 200, 70, LG)
for i in range(16): a = i * math.pi / 8; bintang('piring', 110 + math.cos(a) * 90, 110 + math.sin(a) * 90, 14, 2.6, (108, 74, 28), 50, 120, LG); bintang('piring', 110 + math.cos(a + .2) * 60, 110 + math.sin(a + .2) * 60, 10, 2.2, (108, 74, 28), 50, 120, LG)
# ubin biru bersulur putih dan merah bata, seperti ubin Utsmani
fill('ubin_biru', (232, 236, 236), 128, 50)
for i in range(4):
    for j in range(4): cx, cy = 16 + i * 32, 16 + j * 32; bintang('ubin_biru', cx, cy, 15, 3, BR, 120, 50, k=.5); poli('ubin_biru', titik_bintang(cx, cy, 6, 6, .5), (38, 130, 142), 120, 50, 0); poli('ubin_biru', bulat(cx + 16, cy + 16, 4, 10), (166, 60, 44), 120, 50, 0)
for k in range(0, 129, 32): line('ubin_biru', [(0, k), (128, k)], 1, (198, 202, 200), 90, 90); line('ubin_biru', [(k, 0), (k, 128)], 1, (198, 202, 200), 90, 90)
fill('kelopak', MM, 128, 70)
for j in range(2):
    for i in range(5): x = i * 22; y = j * 45; poli('kelopak', [(x + 2, y + 43), (x + 2, y + 16), (x + 11, y + 3), (x + 20, y + 16), (x + 20, y + 43)], [(176, 112, 96), (112, 142, 124), (218, 198, 156), (124, 118, 114), (226, 216, 196)][(i + 2 * j) % 5], 112, 75, 0); line('kelopak', [(x + 2, y + 43), (x + 2, y + 16), (x + 11, y + 3), (x + 20, y + 16), (x + 20, y + 43)], 1.8, *EM)
fill('mozaik', (52, 50, 52), 118, 70)
for i in range(7):
    for j in range(4): bintang('mozaik', 8 + i * 15.8, 8 + j * 15, 8, 2, [(236, 228, 208), (214, 176, 96), (170, 58, 46)][(i + j) % 3], 130, 70, pts=6)
fill('zigzag', PT, 128, 70)
for j in range(0, 9, 2): P = [(i * 9.2, j * 10 + (5 if i % 2 else -4)) for i in range(13)]; poli('zigzag', P + [(x, y + 10) for x, y in P[::-1]], HT, 128, 70, 0)
fill('sinar', PT, 128, 70)
for i in range(0, 25, 2):                                             # batu pancar saling mengunci
    x0, x1 = i * 228 / 25, (i + 1) * 228 / 25; poli('sinar', [(x0, 62), (x0, 40), (x0 + 3, 36), (x0 - 2, 26), (x0, 20), (x0, -2), (x1, -2), (x1, 20), (x1 + 2, 26), (x1 - 3, 36), (x1, 40), (x1, 62)], HT, 128, 70, 0)
line('sinar', [(0, 3), (228, 3)], 4, *EM); line('sinar', [(0, 57), (228, 57)], 4, *EM)
fill('pita_emas', (188, 142, 62), 110, 95, LG); sulur('pita_emas', 14, 8, 14, (244, 210, 130), 195, 70, LG)
for y in (2, 26): line('pita_emas', [(-2, y), (230, y)], 2.4, (244, 210, 130), 200, 70, LG)
fill('kisi_ac', (62, 44, 22), 60, 140, 60); [line('kisi_ac', [(2, y), (58, y)], 2.6, *EM) for y in range(5, 40, 6)]; bingkai('kisi_ac', 2, 4, *EM)
# pita dinding kiblat dan papan: TANPA TULISAN; hanya warna dasar, bingkai, dan medali
for n, c in (('pita_medali', MR), ('pita_hijau', HJ), ('pita_merah', MR), ('papan_hijau', HJ), ('papan_mimbar', HJ)): fill(n, c, 118, 110); bingkai(n, 3, 3, *EM)
for i in range(7): x = 16 + i * 32.6; poli('pita_medali', bulat(x, 25, 14, 24), HJ, 126, 100, 0); line('pita_medali', bulat(x, 25, 14, 24), 2, *EM); bintang('pita_medali', x, 25, 8, 1.6, *EM)
sulur('pita_hijau', 20, 8, 19, *EM); [line('pita_merah', [(6, y), (222, y)], 1.2, *EM) for y in (10, 54)]
for n in ('papan_hijau', 'pita_merah'):
    x, y, w, h = A.at[n]; A.text((x + w / 2, y + h / 2), 'perlu aset kaligrafi', 15, (222, 190, 120))
x, y, w, h = A.at['papan_mimbar']; A.text((x + w / 2, y + h / 2), 'perlu aset kaligrafi', 8, (222, 190, 120))
# kisi logam: selatan kuningan, sisi lain hijau, atas emas
for n, dasar, g, a in (('kisi_kuningan', (44, 34, 20), EM, 13.75), ('kisi_hijau', (12, 38, 28), ((38, 112, 78), 170, 100, 60), 13.75), ('kisi_emas', (26, 38, 34), EM, 13.4)):
    fill(n, dasar, 60, 130, 0); _, _, w, h = A.at[n]
    for j in range(int(h / a) + 2):
        for i in range(int(w / a) + 1): cx, cy = (i + .5) * a, (j + .5) * a; bintang(n, cx, cy, a * .56, 2, *g, k=.62)
for sx in (28, 82): poli('kisi_kuningan', bulat(sx, 62, 13, 24), (30, 24, 18), 60, 120, 0); line('kisi_kuningan', bulat(sx, 62, 13, 24), 4, (222, 220, 214), 200, 70, LG)
fill('ceruk', MM, 128, 65); urat('ceruk', 6, (220, 218, 213)); P = [(15, 200), (15, 52), (22, 34), (45, 16), (68, 34), (75, 52), (75, 200), (15, 200)]
poli('ceruk', P[:-1], (236, 232, 222), 96, 80, 0); line('ceruk', P, 4, *EM); line('ceruk', [(a + (45 - a) * .22, b if b < 60 else b - 8) for a, b in P], 2, (176, 52, 46), 128, 90); poli('ceruk', titik_bintang(45, 74, 13, 8), HJ, 128, 90, 0); bintang('ceruk', 45, 74, 14, 2, *EM); bintang('ceruk', 45, 150, 12, 2, *EM, pts=6)
fill('pintu', KAYU, 128, 110)
for k in range(2):
    x0 = 3 + k * 48
    for j in range(4): rect('pintu', x0, 6 + j * 46, x0 + 45, 48 + j * 46, (92, 48, 26), 100, 115); bintang('pintu', x0 + 22.5, 27 + j * 46, 18, 2.6, (166, 104, 58), 185, 100); poli('pintu', titik_bintang(x0 + 22.5, 27 + j * 46, 7), *EM)
line('pintu', [(50, 0), (50, 190)], 3, *EM)
# sisi mimbar: kerawang bintang emas di atas marmer, medali di tengah segitiga
n = 'sisi_mimbar'; fill(n, MM, 128, 75)
for i in range(11):
    for j in range(10): bintang(n, 12 + i * 23.6, 12 + j * 23.6, 14.5, 2.8, *EM, k=.66); poli(n, bulat(12 + i * 23.6, 12 + j * 23.6, 3, 8), HJ, 128, 90, 0)
poli(n, bulat(82, 150, 34, 32), (240, 228, 196), 128, 80, 0); [line(n, bulat(82, 150, r, 32), w, *EM) for r, w in ((34, 5), (25, 2))]; bintang(n, 82, 150, 22, 3, *EM); poli(n, bulat(82, 150, 6), MR, 130, 90, 0); bingkai(n, 3, 6, *EM)
fill('porselen', (240, 242, 244), 128, 35); sulur('porselen', 25, 11, 15, BR, 122, 35, 0); [line('porselen', [(-2, y), (92, y)], 3, BR, 122, 35) for y in (4, 46)]
fill('panel_marmer', MM, 128, 65)
for i in range(4): x = i * 30; line('panel_marmer', [(x + 4, 46), (x + 4, 18), (x + 15, 6), (x + 26, 18), (x + 26, 46), (x + 4, 46)], 2, (204, 200, 190), 84, 90)
# jendela bundar berkaca warna, pada rangka plester
n = 'jendela_bundar'; fill(n, (246, 240, 226), 150, 120)
for i in range(12): a = i * math.pi / 6; poli(n, [(60 + math.cos(a + s) * r, 60 + math.sin(a + s) * r) for r, s in ((20, -.16), (46, -.2), (52, 0), (46, .2), (20, .16))], [(60, 130, 190), (214, 160, 60), (170, 54, 48), (60, 140, 96)][i % 4], 70, 40, 0)
poli(n, titik_bintang(60, 60, 16, 6), (214, 160, 60), 70, 40, 0)
fill('panel_kiblat', MM, 128, 65); urat('panel_kiblat', 8, (222, 219, 212)); bingkai('panel_kiblat', 5, 3, (206, 196, 176), 90, 90)
for k in (35, 105): P = [(k - 26, 160), (k - 26, 54), (k - 16, 32), (k, 18), (k + 16, 32), (k + 26, 54), (k + 26, 160), (k - 26, 160)]; poli('panel_kiblat', P[:-1], (228, 234, 234), 116, 55, 0); line('panel_kiblat', P, 3, *EM); bintang('panel_kiblat', k, 78, 18, 3, BR, 122, 50); poli('panel_kiblat', titik_bintang(k, 78, 8, 6), (166, 60, 44), 122, 50, 0); [bintang('panel_kiblat', k, y, 13, 2.4, BR if y != 128 else (38, 130, 142), 122, 50, pts=6) for y in (108, 128, 148)]
fill('pagar_emas', (92, 40, 38), 60, 160); [line('pagar_emas', [(x, 0), (x, 60)], 2.6, *EM) for x in range(3, 130, 7)]
# lukisan puncak kubah Utsmani: delapan sinar bunga di atas putih; aslinya bercincin tulisan, di sini cincin hijau polos
n = 'roset'; fill(n, PT, 128, 140); [line(n, bulat(128, 128, r, 64), w, c, 135, 130) for r, w, c in ((122, 5, HJ), (114, 1.6, EM[0]), (74, 12, HJ), (66, 1.6, EM[0]), (82, 1.6, EM[0]), (28, 3, HJ))]
for i in range(16):
    a = i * math.pi / 8; p = lambda r, s=0.0: (128 + math.cos(a + s) * r, 128 + math.sin(a + s) * r)
    if i % 2 == 0: poli(n, [p(86), p(96, -.11), p(112), p(96, .11)], (176, 62, 52), 132, 130, 0); line(n, [p(86), p(96, -.14), p(112), p(96, .14), p(86)], 2, HJ, 135, 130); poli(n, [p(30), p(46, -.18), p(62), p(46, .18)], (56, 110, 160), 132, 130, 0)
    else: poli(n, bulat(*p(100), 6, 12), (56, 110, 160), 132, 130, 0); line(n, bulat(*p(100), 9, 12), 1.6, EM[0], 135, 130); poli(n, bulat(*p(48), 4, 10), (176, 62, 52), 132, 130, 0)
poli(n, bulat(128, 128, 24), HJ, 130, 130, 0); poli(n, titik_bintang(128, 128, 20, 8), *EM)
fill('pita', HJ, 118, 120); sulur('pita', 18, 8, 17, *EM); [line('pita', [(-2, y), (342, y)], 3, *EM) for y in (3, 33)]
atlas = A.bake(OUT, 'atlas_nabawi_dalam', 2.0)
M = {'dalam': pbr('dalam', atlas), 'cahaya': pbr('cahaya', color=(1, .96, .84), rough=.4, emit=(1, .88, .62))}
def uv(k): return A.uv('krem' if k in ('plester', 'mint') else k)
def uv_kubah(k): return A.uv('putih' if k in ('plester', 'mint') else k)


# ---------------------------------------------------------------- modul
def nd_langit_lama(lod): m = Mesh(); r = A.uv('gading'); p = ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); m.quad('dalam', [V(-.5, 0, -.5), V(.5, 0, -.5), V(.5, 0, .5), V(-.5, 0, .5)], [p] * 4); return m      # langit-langit datar satu petak, diregangkan


def nd_tutup(lod): m = Mesh(); m.box('dalam', world_frame(), -.5, .5, -.3, .3, -1.08, 1.08, A.uv('krem'), back=True); return m


SENDIRI = {'nd_langit_lama': nd_langit_lama, 'nd_tutup': nd_tutup}; SEARAH = ('nd_kisi', 'nd_kisi_selatan', 'nd_mihrab_nabawi', 'nd_mihrab_sulaimani', 'nd_mihrab_utsmani', 'nd_mimbar', 'nd_kiblat')
def buat(n, l): return SENDIRI[n](l) if n in SENDIRI else baca_rhino(os.path.join(RH, f'interior_{n}.json'), l, uv_kubah if n == 'nd_kubah_lama' else uv, bahan=lambda q: 'dalam' if q['b'] == 'quba' else q['b'], cermin_z=n not in SEARAH)
objs = {}
for n in TATA['mods']:
    for l in range(3): o = to_object(f'{n}_lod{l}', buat(n, l), M); o.data.validate(); objs[o.name] = o; a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; [setattr(d, 'color', (1, 1, 1, 1)) for d in a.data]
    print(f'{n:20s}', [tris(objs[f'{n}_lod{l}']) for l in range(3)], [round(v, 2) for v in objs[f'{n}_lod0'].dimensions], flush=True)

# ---------------------------------------------------------------- contoh susunan dan cahaya
sc = bpy.context.scene; susun = bpy.data.collections.new('susunan'); sc.collection.children.link(susun); pas = lambda x, y, z: (x, -(z + 120), y); letak = {}
for n, items in TATA['mods'].items():
    for i, it in enumerate(items): o = bpy.data.objects.new(f's_{n}_{i}', objs[f'{n}_lod0'].data); susun.objects.link(o); o.location = pas(*it['p']); o.rotation_euler = (0, 0, it.get('ry', 0)); s = it.get('s', (1, 1, 1)); o.scale = (s[0], s[2], s[1]); letak.setdefault(n, []).append(o)
PM = {k: pbr('s_' + k, color=c, rough=.7) for k, c in {'merah': (.42, .26, .24), 'hijau': (.26, .42, .30), 'krem': (.80, .76, .68)}.items()}
def kotak(r, y0, y1, c): m = Mesh(); m.box(c, world_frame(), r[0], r[1], r[2] + 120, r[3] + 120, y0, y1, (0, 0, 1, 1), back=True); o = to_object('s_kotak', m, PM); sc.collection.objects.unlink(o); susun.objects.link(o)
D1, D2 = TATA['daerah']; K = lambda r, d=0: (r['x0'] - d, r['x1'] + d, r['z0'] - d, r['z1'] + d); a, b = K(D1), K(D2); (kx, kz), = TATA['kubah']; R = K(TATA['raudhah'])
for r in (a, b): kotak(r, -.3, 0, 'merah')
kotak(R, 0, .02, 'hijau'); kotak(b, 13.1, 13.3, 'krem'); kotak((b[0], b[1], b[3] - 1, b[3]), 0, 13, 'krem'); [kotak((x - .5, x + .5, b[2], b[3]), 0, 13, 'krem') for x in b[:2]]
for r in ((a[0], a[1], a[2], kz - 9), (a[0], a[1], kz + 9, a[3]), (a[0], kx - 9, kz - 9, kz + 9), (kx + 9, a[1], kz - 9, kz + 9)): kotak(r, 13.1, 13.3, 'krem')
def lampu(x, y, z, watt, r): L = bpy.data.lights.new('l', 'POINT'); L.energy = watt; L.shadow_soft_size = r; L.color = (1, .9, .72); o = bpy.data.objects.new('l', L); susun.objects.link(o); o.location = pas(x, y, z)
for it in TATA['mods']['nd_lampu']: lampu(it['p'][0], 6.9, it['p'][2], 1500, .8)
for it in TATA['mods']['nd_lampu_lama']: lampu(it['p'][0], 6.2, it['p'][2], 420, .4)
for it in TATA['mods']['nd_tiang']: lampu(it['p'][0] + 1.3, 5.9, it['p'][2] + 1.3, 140, .2); lampu(it['p'][0] - 1.3, 5.9, it['p'][2] - 1.3, 140, .2)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .88, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .25
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 12 if CEPAT else 96; sc.cycles.use_denoising = False
if '--foto' in ARG: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'nabawi_susunan.blend'))
# titik contoh tiap modul yang di-bake (x, z di permainan): diambil benda terdekat, dipilih yang keadaannya mewakili
CONTOH = {'nd_tiang': (-130, -186), 'nd_lengkung': (-130, -188), 'nd_plafon': (-130, -188), 'nd_kubah_geser': (kx, kz), 'nd_tiang_lama': (-3, -43), 'nd_tiang_raudhah': (16, -43), 'nd_lengkung_lama': (-3, -45), 'nd_kubah_lama': (-5, -45), 'nd_kisi_selatan': (35, -33), 'nd_kisi': (27, -40), 'nd_mihrab_nabawi': (14, -33),
          'nd_mihrab_sulaimani': (-2, -33), 'nd_mihrab_utsmani': (14, -15), 'nd_mimbar': (8, -33), 'nd_mukabbariyah': (8, -45), 'nd_kiblat': (3, -15), 'nd_dakka': (35, -55)}
hasil = {}; bpy.context.view_layer.update()
for n, (x, z) in CONTOH.items():
    c = min(letak[n], key=lambda o: math.hypot(o.location.x - x, -o.location.y - 120 - z)); me = c.data.copy(); c.data = me
    for q in bpy.context.view_layer.objects: q.select_set(False)
    for q in objs.values(): q.hide_render = True
    c.select_set(True); bpy.context.view_layer.objects.active = c
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    lum = np.array([d.color[:3] for d in me.color_attributes['Col'].data]) @ np.array([.3, .59, .11]); kd = kdtree.KDTree(len(me.vertices))
    for k, v in enumerate(me.vertices): kd.insert(v.co, k)
    kd.balance(); cm = [(1, 1), (-1, 1)] if n in SEARAH else [(1, 1), (-1, 1), (1, -1), (-1, -1)]
    lum = np.array([np.mean([lum[kd.find((v.co.x * a, v.co.y * b, v.co.z))[1]] for a, b in cm]) for v in me.vertices])      # modulnya dipakai ke segala arah, jadi terangnya dibuat simetris
    f = np.clip(lum / (np.percentile(lum, 85) or 1), .45, 1) ** .65; hasil[n] = (round(float(f.min()), 2), round(float(f.mean()), 2))
    for l in range(3):
        t = objs[f'{n}_lod{l}'].data
        for v, d in zip(t.vertices, t.color_attributes['Col'].data): g = float(f[kd.find(v.co)[1]]); d.color = (g, g * .985, g * .955, 1)
    for d, g in zip(me.color_attributes['Col'].data, f): d.color = (g, g * .985, g * .955, 1)
print('TERANG', hasil)
for o in objs.values(): o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'nabawi_dalam.blend'))
for o in bpy.data.objects: o.select_set(o.name in objs)
path = os.path.join(OUT, 'nabawi_dalam.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=88, export_extras=True, export_animations=False, export_cameras=False, export_lights=False,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
print('SELESAI', os.path.getsize(path))

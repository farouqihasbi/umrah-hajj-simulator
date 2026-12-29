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
from asetlib import Mesh, Petak, V, baca_rhino, pbr, side_frame, to_object, tris, world_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); CEPAT = '--cepat' in ARG; RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
TATA = json.load(open(os.path.join(RH, 'nabawi_tata.json'), encoding='utf8'))

# ---------------------------------------------------------------- atlas
A = Petak(1024, 1536); LG = 150; EM = ((212, 168, 82), 190, 80, LG); EM2 = ((150, 108, 44), 90, 110, LG); HJ = (22, 78, 58); MM = (246, 244, 239); GD = (226, 212, 184); GT = (196, 178, 146); HT = (60, 55, 50); BT2 = (33, 43, 70); BK = (150, 156, 158); CK = (92, 40, 28); KY = (206, 174, 148); TQ = (52, 158, 172); PL = (228, 214, 188); PLT = (196, 178, 148); KR = (238, 216, 194); MR = (128, 34, 36); BR = (34, 78, 132); PT = (247, 245, 240); KAYU = (112, 62, 34)
for n, *r in (('koper_kisi', 0, 0, 98, 98), ('koper_permata', 102, 0, 98, 98), ('koper_sisi', 0, 102, 200, 30), ('balok_ukir', 0, 136, 200, 62), ('batu_ukir', 206, 0, 200, 90), ('pita_gerigi', 206, 94, 200, 26), ('lampu_muka', 206, 124, 60, 78), ('plafon_jauh', 412, 0, 256, 256), ('dinding_kubah', 674, 0, 344, 86), ('jendela', 674, 92, 60, 100), ('panel_tiang', 740, 92, 60, 240), ('pita_jendela', 806, 92, 212, 40),
              ('dinding_atas', 806, 138, 212, 60), ('sinar_kaca', 806, 204, 80, 60), ('dinding_dalam', 512, 1026, 254, 508), ('kaca_tinggi', 772, 1026, 90, 220), ('kaca_bintang', 868, 1026, 90, 90), ('medali', 868, 1122, 90, 90), ('balok_garis', 772, 1252, 200, 40), ('kubah_kayu', 0, 1026, 508, 508), ('kapital', 0, 206, 200, 118), ('gerigi', 206, 206, 200, 26), ('friz', 206, 238, 200, 60), ('piring', 412, 262, 220, 220),
              ('belang', 0, 330, 406, 50), ('muka', 0, 386, 200, 180), ('arabes', 206, 386, 200, 180), ('ubin_biru', 412, 488, 128, 128), ('kelopak', 546, 488, 110, 90), ('mozaik', 546, 584, 110, 60), ('zigzag', 674, 350, 110, 90), ('sinar', 790, 350, 228, 60), ('pita_emas', 790, 416, 228, 28), ('kisi_ac', 790, 450, 60, 40),
              ('pita_medali', 790, 496, 228, 50), ('pita_hijau', 790, 552, 228, 40), ('pita_merah', 790, 598, 228, 64), ('kisi_kuningan', 674, 446, 110, 150), ('kisi_hijau', 674, 602, 110, 150), ('kisi_emas', 412, 622, 160, 170), ('papan_hijau', 790, 668, 228, 50), ('ceruk', 0, 572, 90, 210), ('marmer', 96, 572, 200, 200),
              ('pintu', 302, 572, 100, 190), ('sisi_mimbar', 0, 788, 260, 236), ('papan_mimbar', 302, 768, 104, 30), ('porselen', 412, 798, 90, 50), ('panel_marmer', 508, 798, 120, 50), ('jendela_bundar', 634, 758, 120, 120), ('panel_kiblat', 266, 804, 140, 170), ('pagar_emas', 412, 854, 130, 60), ('roset', 760, 758, 256, 256),
              ('pita', 412, 920, 340, 36), ('kubah_lukis', 778, 1298, 160, 160), ('atap_mihrab', 942, 1298, 80, 112), ('kotak_lampu', 778, 1462, 160, 36), ('pendentif', 898, 210, 122, 122)): A.region(n, *r)
SW = {'krem': (KR, 130, 0), 'marmer_muda': (MM, 65, 0), 'emas': (EM[0], 80, LG), 'gading': (GD, 140, 0), 'gading_tua': (GT, 140, 0), 'hijau_tua': ((28, 70, 50), 110, 0), 'karpet': ((40, 84, 62), 210, 0), 'papan_putih': ((240, 226, 188), 90, 40), 'putih': (PT, 140, 0), 'mushaf': ((146, 172, 148), 150, 0), 'kayu': (KAYU, 120, 0), 'hitam': ((32, 30, 34), 60, 0)}
for i, n in enumerate(SW): A.region(n, 412 + (i % 8) * 42, 962 + (i // 8) * 32, 28, 28)
def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def poli(n, pts, col, h=128, r=110, m=0): A.poly(px(n, pts), col, h, r, m)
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
def sulur_petak(n, x0, y0, x1, y1, a, b, *w):
    """ukiran sulur: a × b gelung berdaun di dalam kotak, tanpa huruf"""
    dx, dy = (x1 - x0) / a, (y1 - y0) / b; r = min(dx, dy) * .36; t = max(.8, r * .2)
    for i in range(a):
        for j in range(b):
            cx, cy = x0 + (i + .5) * dx, y0 + (j + .5) * dy; g = 1 if (i + j) % 2 else -1
            line(n, [(cx + g * r * (1 - k / 14) * math.cos(k * .62), cy + r * (1 - k / 14) * math.sin(k * .62)) for k in range(14)], t, *w); poli(n, [(cx + g * r, cy), (cx + g * r * 1.35, cy - r * .5), (cx + g * r * 1.5, cy + r * .1)], *w)


# plafon berpetak dalam: dasar petak berkisi biru atau berpermata biru, sisi berukir, dan balok bergerigi daun
BT = (104, 128, 148)
for n in ('koper_kisi', 'koper_permata'):
    fill(n, PLT, 100, 140); sulur_petak(n, 2, 2, 96, 96, 6, 6, (212, 196, 168), 150, 140); rect(n, 18, 18, 80, 80, PL, 128, 140)
    if n == 'koper_kisi':
        line(n, [(24, 24), (74, 24), (74, 74), (24, 74), (24, 24), (28, 24)], 2.6, BT, 90, 120)
        for t in (41, 57): line(n, [(t, 24), (t, 74)], 2, BT, 90, 120); line(n, [(24, t), (74, t)], 2, BT, 90, 120)
    else:
        for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0)): cx, cy = 49 + a * 15, 49 + b * 15; poli(n, [(cx - 9, cy), (cx, cy - 9), (cx + 9, cy), (cx, cy + 9)], BT, 90, 120, 0)
        poli(n, titik_bintang(49, 49, 7), PLT, 150, 140, 0)
fill('koper_sisi', PLT, 110, 140); sulur_petak('koper_sisi', 0, 3, 200, 27, 12, 1, (222, 206, 178), 170, 140)
n = 'balok_ukir'; fill(n, PL, 128, 140); rect(n, -2, 8, 202, 50, PLT, 96, 150)
for i in range(10): x = i * 20; poli(n, [(x, 9), (x + 10, 48), (x + 20, 9)], (236, 224, 200), 178, 130, 0); line(n, [(x + 10, 10), (x + 10, 42)], 1.2, PLT, 130, 140)
for y in (4, 54): line(n, [(-2, y), (202, y)], 2, (206, 190, 160), 170, 140)
# medali bintang biru di persilangan balok besar, dan sisi bawah baloknya yang bergaris anyam
n = 'medali'; fill(n, PL, 128, 140); bintang(n, 45, 45, 40, 3, PLT, 100, 140, k=.76); poli(n, titik_bintang(45, 45, 33, 8, .76), (236, 226, 204), 180, 130, 0); poli(n, titik_bintang(45, 45, 27, 8, .76), BT, 100, 110, 0); bintang(n, 45, 45, 15, 1.6, (150, 170, 186), 160, 110, k=.7)
n = 'balok_garis'; fill(n, PL, 128, 140)
for y in (5, 35): line(n, [(-2, y), (202, y)], 1.8, PLT, 100, 140)
for q in range(-1, 6): line(n, [(q * 40, 5), (q * 40 + 20, 35), (q * 40 + 40, 5)], 1.4, PLT, 104, 140); line(n, [(q * 40, 35), (q * 40 + 20, 5), (q * 40 + 40, 35)], 1.4, PLT, 104, 140)
# plafon dari jauh: empat kelompok 2 × 2 petak dalam di antara balok silang, medali di tengahnya
n = 'plafon_jauh'; fill(n, PL, 128, 140); U = 256 / 6
for sx in (-1, 1):
    for sy in (-1, 1):
        for i in range(2):
            for j in range(2):
                cx, cy = 128 + sx * (.82 + i * 1.04) * U, 128 + sy * (.82 + j * 1.04) * U; rect(n, cx - 17, cy - 17, cx + 17, cy + 17, (170, 152, 122), 90, 150); rect(n, cx - 12, cy - 12, cx + 12, cy + 12, (212, 196, 166), 70, 150)
                if (i + j) % 2: [line(n, g, 1.4, BT, 80, 140) for g in ([(cx - 8, cy - 8), (cx + 8, cy - 8), (cx + 8, cy + 8), (cx - 8, cy + 8), (cx - 8, cy - 8)], [(cx, cy - 8), (cx, cy + 8)], [(cx - 8, cy), (cx + 8, cy)])]
                else: [poli(n, [(cx + a * 6 - 4, cy + b * 6), (cx + a * 6, cy + b * 6 - 4), (cx + a * 6 + 4, cy + b * 6), (cx + a * 6, cy + b * 6 + 4)], BT, 80, 140, 0) for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))]
        poli(n, bulat(128 + sx * 1.34 * U, 128 + sy * 1.34 * U, 3, 10), BT, 140, 120, 0)
poli(n, titik_bintang(128, 128, 14, 8, .76), BT, 150, 120, 0)
# balok batu kelabu berukir di atas mahkota tiang: deret bintang dan pita daun
n = 'batu_ukir'; fill(n, BK, 128, 110); rect(n, -2, -2, 202, 18, (164, 170, 171), 150, 110); rect(n, 4, 26, 196, 82, (138, 145, 148), 104, 120)
for i in range(20): poli(n, [(i * 10, 18), (i * 10 + 5, 5), (i * 10 + 10, 18)], (178, 183, 183), 190, 110, 0)
for i in range(4): bintang(n, 28 + i * 48, 54, 21, 2.6, (176, 182, 183), 190, 110, k=.7); bintang(n, 28 + i * 48, 54, 10, 1.8, (176, 182, 183), 180, 110, k=.6)
line(n, [(4, 26), (196, 26), (196, 82), (4, 82), (4, 26), (8, 26)], 2.2, (178, 184, 185), 190, 110)
# pelipit bergerigi hijau di bawah jendela kubah, pita marmer, dan bidang dinding di antara jendela
n = 'pita_gerigi'; fill(n, (238, 234, 224), 128, 120); rect(n, -2, 14, 202, 28, (20, 62, 50), 90, 110)
for i in range(25): rect(n, i * 8 + 1, 16, i * 8 + 5, 24, (40, 112, 88), 190, 100)
n = 'pita_jendela'; fill(n, (236, 232, 222), 128, 120); rect(n, -2, 12, 214, 34, (222, 217, 206), 100, 120)
for i in range(22): poli(n, [(i * 10 - 4, 33), (i * 10 + 1, 14), (i * 10 + 6, 33)], (244, 240, 231), 180, 120, 0)
n = 'dinding_atas'; fill(n, KR, 128, 130)
for j in range(3): line(n, [(-2, j * 26 + 2), (214, j * 26 + 2)], 1.3, GT, 98, 140); [line(n, [(i * 53 + (j % 2) * 26, j * 26 + 2), (i * 53 + (j % 2) * 26, j * 26 + 28)], 1.1, GT, 100, 140) for i in range(5)]
n = 'dinding_kubah'; fill(n, (240, 237, 229), 128, 120)      # sepertiga sisi: lima ceruk jendela dan satu bidang bermedali kosong di kedua ujungnya
for i in range(5):
    cx = 44 + i * 64; P = [(cx - 25, 90), (cx - 25, 30)] + [(cx - 25 * math.cos(t), 30 - 25 * math.sin(t)) for t in (k / 8 * math.pi for k in range(1, 8))] + [(cx + 25, 30), (cx + 25, 90)]; poli(n, P, (214, 210, 202), 90, 130, 0); line(n, P, 2, (250, 248, 243), 190, 120)
for i in range(6): rect(n, 12 + i * 64 - 2.5, 34, 12 + i * 64 + 2.5, 88, (206, 178, 170), 180, 90)
# kaca berkisi bintang di jendela kubah
n = 'jendela'; fill(n, (250, 252, 255), 128, 60)
for i in range(-1, 5):
    for j in range(-1, 7): cx, cy = i * 20 + 10, j * 20 + 10; bintang(n, cx, cy, 11, 1.7, (150, 160, 172), 170, 110, pts=6, k=.58)
line(n, [(1, 0), (1, 100)], 3, (232, 230, 224), 180, 110); line(n, [(59, 0), (59, 100)], 3, (232, 230, 224), 180, 110); line(n, [(0, 99), (60, 99)], 3, (232, 230, 224), 180, 110)
# pilar persegi di atas tiang: batu krem bernat, dan panel putih berukir di bagian atasnya
n = 'panel_tiang'; fill(n, (236, 222, 198), 128, 130)
for j in range(8): line(n, [(-2, j * 32 + 6), (62, j * 32 + 6)], 1.4, GT, 96, 140)
rect(n, 12, 30, 48, 132, (246, 242, 232), 160, 120); sulur_petak(n, 15, 34, 45, 128, 2, 7, (206, 198, 180), 96, 140); line(n, [(12, 30), (48, 30), (48, 132), (12, 132), (12, 30), (14, 30)], 2, (250, 247, 240), 200, 120)
# muka lampu kotak kuningan: tudung berukir, bingkai kaca, dan kaki bergerigi
n = 'lampu_muka'; fill(n, *EM[:1], 128, 80, LG); sulur_petak(n, 2, 2, 58, 16, 5, 1, *EM2); rect(n, 6, 58, 54, 76, *EM2)
for i in range(5): poli(n, [(8 + i * 9, 58), (8 + i * 9, 72), (12 + i * 9, 76), (16 + i * 9, 72), (16 + i * 9, 58)], *EM)
fill('sinar_kaca', (214, 236, 214), 128, 60)
for i in range(9): line('sinar_kaca', [(i * 10, 0), (i * 10, 60)], 1.8, EM[0], 190, 80, LG)
for y in (3, 57): line('sinar_kaca', [(0, y), (80, y)], 4, EM[0], 190, 80, LG)
# dinding dalam perluasan, satu petak 6 × 12 m: alas panel berlengkung cokelat dan hijau muda, bata krem kemerahan berpita kelabu, jendela tinggi, pita ukir, dan relung
# berjendela bintang di dalam dua lingkar batu belang
n = 'dinding_dalam'; Y = lambda h: 508 - h * 42.33; X = lambda x: 127 + x * 42.33; fill(n, (236, 208, 180), 128, 130)
for j in range(24): line(n, [(-2, Y(2.4 + j * .42)), (256, Y(2.4 + j * .42))], 1.1, (216, 186, 156), 104, 140); [line(n, [(X(-3 + i + (j % 2) * .5), Y(2.4 + j * .42)), (X(-3 + i + (j % 2) * .5), Y(2.82 + j * .42))], 1, (216, 186, 156), 104, 140) for i in range(7)]
for a, b in ((2.42, 2.62), (3.75, 3.95), (5.6, 5.8)): rect(n, -2, Y(b), 256, Y(a), (188, 190, 184), 140, 120)
CB = (134, 86, 54); rect(n, -2, Y(2.36), 256, 510, (240, 222, 190), 128, 120); rect(n, -2, Y(2.4), 256, Y(2.28), CB, 180, 110); rect(n, -2, Y(1.98), 256, Y(1.9), CB, 180, 110); rect(n, -2, Y(.16), 256, 510, CB, 180, 110); rect(n, -2, Y(1.88), 256, Y(1.25), (150, 186, 170), 110, 120)
for i in range(8):
    cx, w = -2.625 + i * .75, .31; P = [(X(cx - w), Y(.18)), (X(cx - w), Y(1.3)), (X(cx - w * .7), Y(1.36)), (X(cx - w * .62), Y(1.55)), (X(cx), Y(1.82)), (X(cx + w * .62), Y(1.55)), (X(cx + w * .7), Y(1.36)), (X(cx + w), Y(1.3)), (X(cx + w), Y(.18))]; poli(n, P, (242, 226, 196), 120, 120, 0); line(n, P, 2, CB, 180, 110); bintang(n, X(cx), Y(1.42), 3.4, 1.2, (120, 128, 84), 150, 120, k=.5)
rect(n, X(-1.7), Y(6.62), X(1.7), Y(6.06), (226, 220, 208), 170, 120); sulur_petak(n, X(-1.66), Y(6.58), X(1.66), Y(6.1), 7, 1, (196, 188, 174), 110, 130)
for r0, r1, B2, cy in ((2.05, 2.5, 25, 6.7), (.98, 1.4, 17, 6.75)):
    for i in range(B2): Z = lambda r, t: (X(r * math.cos(t)), Y(cy + .25 + r * math.sin(t))); t0, t1 = i / B2 * math.pi, (i + 1) / B2 * math.pi; poli(n, [Z(r0, t0), Z(r1, t0), Z(r1, (t0 + t1) / 2), Z(r1, t1), Z(r0, t1), Z(r0, (t0 + t1) / 2)], (52, 50, 56) if i % 2 == 0 else (244, 234, 214), 190 if i % 2 == 0 else 180, 90, 0)
P = [(X(.98 * math.cos(t)), Y(7.0 + .98 * math.sin(t))) for t in (k / 16 * math.pi for k in range(17))] + [(X(-.98), Y(6.66)), (X(.98), Y(6.66))]; poli(n, P, (222, 216, 204), 90, 130, 0); sulur_petak(n, X(-.8), Y(7.75), X(.8), Y(6.72), 5, 3, (198, 190, 176), 130, 130); poli(n, bulat(X(0), Y(7.3), 20), (238, 232, 220), 170, 120, 0)
for sx in (-2.3, 2.3): poli(n, bulat(X(sx), Y(10.4), 15), (226, 198, 170), 110, 130, 0); sulur_petak(n, X(sx) - 11, Y(10.4) - 11, X(sx) + 11, Y(10.4) + 11, 2, 2, (206, 176, 146), 160, 130)
rect(n, X(-.86), Y(6.02), X(.86), Y(2.5), CB, 170, 110)
n = 'kaca_tinggi'; fill(n, (252, 253, 255), 128, 60); GA = ((168, 128, 60), 190, 90, 90)
for x in (2, 43, 47, 88): line(n, [(x, 0), (x, 220)], 3, *GA)
for y in (2, 52, 58, 218): line(n, [(0, y), (90, y)], 3, *GA)
for x in (22, 68): line(n, [(x, 58), (x, 220)], 1.4, *GA)
for y in range(80, 218, 23): line(n, [(0, y), (90, y)], 1.4, *GA)
line(n, [(0, 52), (22, 18), (45, 8), (68, 18), (90, 52)], 2, *GA); line(n, [(22, 0), (22, 52)], 1.4, *GA); line(n, [(68, 0), (68, 52)], 1.4, *GA)
n = 'kaca_bintang'; fill(n, (214, 210, 200), 128, 120)
for i in range(8): a = i / 8 * math.tau; poli(n, bulat(45 + 27 * math.cos(a), 45 + 27 * math.sin(a), 9.5, 6, a), (240, 248, 255), 90, 60, 0)
poli(n, titik_bintang(45, 45, 15), (170, 210, 236), 90, 60, 0)
# sisi dalam kubah geser: kayu cokelat muda berukir. Lempeng persegi 17,5 m berlubang bundar 14 m; di dalamnya mawar enam belas kelopak bergaris cokelat tua dan
# emas dengan permata biru toska di sekeliling medali tengah, dan pita gelap bermedali di tepinya. Polanya digambar ulang dari rumus kutub, tanpa huruf.
# Hanya seperempatnya yang digambar (pusatnya di sudut kiri atas petak), dicerminkan ke empat arah, supaya sulurnya tajam.
T = 'kubah_kayu'; SK = 508 / 8.75; KY = (238, 222, 190); CK = (164, 106, 56); IS = (226, 200, 160); SR = (150, 94, 50); GE = ((226, 192, 108), 165, 95, 90); TQ2 = (158, 204, 210); fill(T, KY, 128, 120)
K = lambda r, a: (r * SK * math.cos(a), r * SK * math.sin(a)); hh = math.pi / 16
for y in range(0, 508, 6): line(T, [(0, y), (508, y + 2)], .8, (231, 213, 180), 124, 125)
def gelung(r, a, s, arah=1, c=SR):
    """satu gelung sulur berdaun berjari-jari s titik di (r, a)"""
    x, y = K(r, a); P = [(x + arah * s * (1 - k / 15) * math.cos(k * .6 + a), y + s * (1 - k / 15) * math.sin(k * .6 + a)) for k in range(15)]; line(T, P, max(1.3, s * .2), c, 170, 110, 0); poli(T, bulat(*P[-1], max(1.2, s * .2), 8), c, 170, 110, 0)
    for q in (2, 6): px0, py0 = P[q]; poli(T, [(px0, py0), (px0 + s * .5 * math.cos(q + a), py0 + s * .5 * math.sin(q + a)), (px0 + s * .45 * math.cos(q + a + .9), py0 + s * .45 * math.sin(q + a + .9))], c, 170, 110, 0)
def garis2(P, w=.26):
    """garis kembar cokelat dengan sela kayu dan benang emas di tengahnya"""
    P = [K(*q) for q in P]; P = P + P[:2]; line(T, P, w * SK, CK, 100, 120, 0); line(T, P, w * .42 * SK, KY, 128, 120, 0); line(T, P, 1.5, *GE)
def isian(P, gel):
    Q = [K(*q) for q in P]; poli(T, Q, IS, 104, 120, 0); line(T, Q + Q[:2], 2.2, *GE); [gelung(*g) for g in gel]
# lempeng luar: bingkai ukir di tepi, segitiga berukir di sudut
line(T, [(0, 502), (502, 502), (502, 0)], 14, (206, 172, 124), 150, 120, 0); line(T, [(0, 490), (490, 490), (490, 0)], 2.4, *GE)
for q in range(44): x = 6 + q * 11.6; [poli(T, [(a - 4, b), (a, b - 4), (a + 4, b), (a, b + 4)], (158, 106, 62), 110, 120, 0) for a, b in ((x, 502), (502, x))]
def sudut(d, e):
    X = (8.2 - d) * SK; R = 7.3 + d * .8; t0 = math.asin(min(1, e / R)); return [(X, X), (X, e * SK)] + [K(R, t0 + k / 14 * (math.pi / 2 - 2 * t0)) for k in range(15)] + [(e * SK, X)]
P = sudut(.12, 1.7); line(T, P + P[:2], 9, CK, 100, 120, 0); line(T, P + P[:2], 3, KY, 128, 120, 0); P = sudut(.62, 3.5); poli(T, P, (222, 192, 150), 104, 120, 0); line(T, P + P[:2], 2.2, *GE)
for i in range(12):
    for j in range(12):
        x, y = 7.35 - i * .42, 7.35 - j * .42
        if math.hypot(x, y) > 8.12 and min(x, y) > 3.55: gelung(math.hypot(x, y), math.atan2(y, x), 9.5, 1 if (i + j) % 2 else -1, SR)
# pita gelap bersulur emas, medali di tiap seperdelapannya
def cincin2(r0, r1, c, h=100): poli(T, [K(r0, k / 64 * math.pi / 2) for k in range(65)] + [K(r1, k / 64 * math.pi / 2) for k in range(64, -1, -1)], c, h, 115, 0)
cincin2(6.12, 6.98, (150, 96, 52))
for r, w in ((6.94, 3.2), (6.8, 1.2), (6.3, 1.2), (6.17, 3.2)): line(T, [K(r, k / 64 * math.pi / 2) for k in range(65)], w, *GE)
for i in range(-1, 49):
    a = i / 48 * math.pi / 2 + .016; q = (a / (math.pi / 4)) % 1
    if .13 < q < .87: gelung(6.55, a, 10, 1 if i % 2 else -1, (222, 184, 126)); poli(T, [K(6.74, a + .012), K(6.7, a + .02), K(6.66, a + .012)], (222, 184, 126), 165, 110, 0)
for i in range(3):
    a = i * math.pi / 4
    for s in (-1, 1):
        for r0, r1 in ((6.6, 6.78), (6.32, 6.5)): poli(T, [K(r0, a + s * .045), K(r1, a + s * .07), K(r1, a + s * .1), K(r0, a + s * .1)], TQ2, 150, 90, 0)
    x, y = K(6.55, a); poli(T, bulat(x, y, 20, 28), (158, 100, 54), 140, 110, 0); line(T, bulat(x, y, 20, 28), 3, *GE); poli(T, bulat(x, y, 13, 24), (206, 158, 98), 150, 110, 0); bintang(T, x, y, 12, 2, (136, 84, 44), 110, 110, 0, k=.4); poli(T, bulat(x, y, 3.5), *GE)
for k in range(25): line(T, [K(5.86, k / 24 * math.pi / 2), K(6.1, k / 24 * math.pi / 2)], 1.4, (198, 166, 136), 118, 125, 0)
# mawar enam belas kelopak: kelopak panjang bertemu di bintang tengah, sel bersegi lima di sela ujungnya
for k in range(-1, 6):
    a = k / 8 * math.pi; b = a + hh
    garis2([(4.12, b), (4.62, b - hh * .84), (5.45, b - hh * .8), (5.74, b - hh * .52), (5.74, b + hh * .52), (5.45, b + hh * .8), (4.62, b + hh * .84)])
for k in range(-1, 6):
    a = k / 8 * math.pi; garis2([(1.18, a), (2.9, a - hh * .62), (3.95, a - hh * .9), (4.6, a - hh * .16), (4.6, a + hh * .16), (3.95, a + hh * .9), (2.9, a + hh * .62)])
for k in range(-1, 6):
    a = k / 8 * math.pi; b = a + hh
    isian([(4.55, b), (4.78, b - hh * .5), (5.3, b - hh * .5), (5.46, b - hh * .3), (5.46, b + hh * .3), (5.3, b + hh * .5), (4.78, b + hh * .5)], [(5.26, b - hh * .22, 10, -1), (5.26, b + hh * .22, 10), (4.96, b - hh * .25, 9), (4.96, b + hh * .25, 9, -1), (4.72, b, 6)])
    isian([(2.35, a), (3.05, a - hh * .4), (3.82, a - hh * .55), (4.32, a), (3.82, a + hh * .55), (3.05, a + hh * .4)], [(r, a + s * hh * w, z, s) for r, w, z in ((2.95, .16, 6.5), (3.3, .22, 9), (3.68, .27, 11), (3.98, .16, 7)) for s in (-1, 1)] + [(2.62, a, 5)])
    P = [K(1.42, a), K(1.86, a - hh * .34), K(2.24, a), K(1.86, a + hh * .34)]; poli(T, P, TQ2, 160, 80, 0); line(T, P + P[:2], 1.5, *GE)
poli(T, bulat(0, 0, 1.0 * SK, 48), (226, 196, 146), 140, 110, 0); line(T, bulat(0, 0, .97 * SK, 48), 3, *GE); [gelung(.8, k / 12 * math.pi + .1, 7, 1 if k % 2 else -1, (176, 120, 62)) for k in range(-1, 8)]
poli(T, bulat(0, 0, .62 * SK, 40), (176, 210, 218), 150, 80, 0); line(T, bulat(0, 0, .62 * SK, 40), 3, *GE); poli(T, bulat(0, 0, .3 * SK, 30), (170, 114, 62), 170, 110, 0); line(T, bulat(0, 0, .3 * SK, 30), 2, *GE)
# kapital kuningan: tiga tingkat relief geometris
fill('kapital', EM[0], 128, 85, LG)
for t in range(3):
    y0, y1, m = 4 + t * 38, 40 + t * 38, 4 + t
    for i in range(m): x0, x1 = i * 200 / m, (i + 1) * 200 / m; poli('kapital', [(x0 + 5, y1 - 4), (x0 + 5, y0 + 12), ((x0 + x1) / 2, y0 + 1), (x1 - 5, y0 + 12), (x1 - 5, y1 - 4)], (176, 130, 56), 90, 100, LG); bintang('kapital', (x0 + x1) / 2, y0 + 21, 9, 2, (238, 200, 116), 185, 75, LG, pts=6)
for y in (2, 41, 79, 116): line('kapital', [(-2, y), (202, y)], 3, (240, 204, 122), 205, 70, LG)
fill('gerigi', (176, 156, 122), 70, 150)
for i in range(20): poli('gerigi', [(i * 10, 26), (i * 10 + 5, 4), (i * 10 + 10, 26)], (240, 230, 208), 190, 130, 0)
# batu selang biru tua dan putih, dengan nat tipis; batu putihnya berukir tipis
n = 'belang'; fill(n, PT, 128, 75); B = 21
for i in range(B):
    if i % 2 == 0: rect(n, i * 406 / B, -2, (i + 1) * 406 / B, 52, BT2, 134, 70)
    else: sulur_petak(n, i * 406 / B + 3, 5, (i + 1) * 406 / B - 3, 45, 3, 1, (226, 222, 212), 150, 90)
    line(n, [(i * 406 / B, 0), (i * 406 / B, 50)], 1, (170, 164, 152), 90, 120)
for n, c1, c2 in (('muka', (240, 230, 208), GT), ('arabes', None, None)):
    fill(n, KR if n == 'muka' else MM, 128, 130 if n == 'muka' else 75); _, _, w, h = A.at[n]
    if n == 'muka':
        for j in range(5): line(n, [(0, j * 45), (200, j * 45)], 1.6, GT, 92, 140); [line(n, [(i * 50 + (j % 2) * 25, j * 45), (i * 50 + (j % 2) * 25, j * 45 + 45)], 1.2, GT, 96, 140) for i in range(5)]
        for sx in (30, 170): poli(n, bulat(sx, 34, 25), (232, 212, 190), 120, 140, 0); line(n, bulat(sx, 34, 25), 1.6, GT, 150, 140); sulur_petak(n, sx - 17, 17, sx + 17, 51, 3, 3, (206, 184, 158), 160, 140)
    else:
        # muka atas mihrab: tatahan marmer hitam di atas putih. Tepi bergerigi, sulur berpilin di kedua sudut atas, titik jingga, dan susunan batu berundak di kiri kanan lengkung
        urat(n, 7, (226, 223, 216)); HM = (30, 28, 32); JG = (206, 84, 44)
        for i in range(25): rect(n, i * 8, 0, i * 8 + 4, 5, HM, 110, 70); rect(n, i * 8 + 4, 175, i * 8 + 8, 180, HM, 110, 70)
        for j in range(22): rect(n, 0, j * 8 + 4, 5, j * 8 + 8, HM, 110, 70); rect(n, 195, j * 8, 200, j * 8 + 4, HM, 110, 70)
        line(n, [(9, 9), (191, 9), (191, 171), (9, 171), (9, 9)], 1.6, HM, 110, 70)
        for sx in (-1, 1):
            X = lambda v: 100 + sx * v
            line(n, [(X(46 + 20 * math.cos(t / 10 * math.pi)), 34 + 20 * math.sin(t / 10 * math.pi)) for t in range(-4, 13)], 4.5, HM, 110, 70); line(n, [(X(46 + 9 * math.cos(t / 10 * math.pi)), 34 + 9 * math.sin(t / 10 * math.pi)) for t in range(6, 24)], 3.5, HM, 110, 70)
            line(n, [(X(78 + 12 * math.cos(t / 10 * math.pi)), 30 + 12 * math.sin(t / 10 * math.pi)) for t in range(2, 19)], 3.5, HM, 110, 70); line(n, [(X(66), 36), (X(72), 60), (X(86), 78)], 3.5, HM, 110, 70); line(n, [(X(26), 22), (X(14), 16), (X(4), 22)], 3.5, HM, 110, 70)
            for a, b, r in ((46, 34, 4.2), (78, 30, 3.6), (88, 60, 3.6), (22, 40, 3.2), (62, 14, 3)): poli(n, bulat(X(a), b, r, 12), JG, 126, 70, 0)
            for j in range(9): rect(n, X(84) - 5 + (j % 2) * 5 - 2.5, 92 + j * 9, X(84) + (j % 2) * 5 + 2.5, 97 + j * 9, HM, 110, 70)
fill('friz', GD, 128, 140); sulur('friz', 30, 15, 25, (243, 234, 214), 180, 140, 0)
for y in (4, 56): line('friz', [(-2, y), (202, y)], 4, *EM)
fill('piring', EM[0], 100, 90, LG)
for r in (45, 76, 105): line('piring', bulat(110, 110, r, 48), 4, (240, 204, 122), 200, 70, LG)
for i in range(16): a = i * math.pi / 8; bintang('piring', 110 + math.cos(a) * 90, 110 + math.sin(a) * 90, 14, 2.6, (108, 74, 28), 50, 120, LG); bintang('piring', 110 + math.cos(a + .2) * 60, 110 + math.sin(a + .2) * 60, 10, 2.2, (108, 74, 28), 50, 120, LG)
# ubin biru bersulur putih dan merah bata, seperti ubin Utsmani
# ubin dinding: putih bermawar biru kecil, daun toska dan titik merah, bersulur halus (pola sendiri mengikuti kesan ubin biru-putih pada gambar acuan)
fill('ubin_biru', (236, 240, 242), 128, 50); KB = (36, 74, 150)
for i in range(5):
    for j in range(5):
        cx, cy = i * 32, j * 32; line('ubin_biru', [(cx - 16, cy), (cx - 8, cy - 7), (cx, cy), (cx + 8, cy + 7), (cx + 16, cy)], 1, KB, 122, 50); line('ubin_biru', [(cx, cy - 16), (cx + 7, cy - 8), (cx, cy), (cx - 7, cy + 8), (cx, cy + 16)], 1, KB, 122, 50)
        for q in range(8): a = q * math.pi / 4; poli('ubin_biru', bulat(cx + 16 + 6.5 * math.cos(a), cy + 16 + 6.5 * math.sin(a), 2.6, 8), KB, 122, 50, 0)
        poli('ubin_biru', bulat(cx + 16, cy + 16, 2.4, 8), (180, 58, 46), 122, 50, 0); poli('ubin_biru', bulat(cx, cy, 3.2, 8), (44, 140, 150), 122, 50, 0)
        for dx, dy in ((8, 0), (-8, 0), (0, 8), (0, -8)): poli('ubin_biru', [(cx + dx - 3 * (dx != 0) - 1.4 * (dx == 0), cy + dy - 1.4 * (dy == 0) - 3 * (dy != 0)), (cx + dx, cy + dy), (cx + dx + 3 * (dx != 0) + 1.4 * (dx == 0), cy + dy + 1.4 * (dy == 0) + 3 * (dy != 0))], (44, 140, 150), 122, 50, 0)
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
[poli('sinar', bulat((i + .5) * 228 / 25, 30, 2.6, 8), (206, 84, 44), 126, 70, 0) for i in range(1, 25, 2)]; line('sinar', [(0, 3), (228, 3)], 4, *EM); line('sinar', [(0, 57), (228, 57)], 4, *EM)
fill('pita_emas', (188, 142, 62), 110, 95, LG); sulur('pita_emas', 14, 8, 14, (244, 210, 130), 195, 70, LG)
for y in (2, 26): line('pita_emas', [(-2, y), (230, y)], 2.4, (244, 210, 130), 200, 70, LG)
fill('kisi_ac', (62, 44, 22), 60, 140, 60); [line('kisi_ac', [(2, y), (58, y)], 2.6, *EM) for y in range(5, 40, 6)]; bingkai('kisi_ac', 2, 4, *EM)
# pita dinding kiblat dan papan: TANPA TULISAN; hanya warna dasar, bingkai, dan medali
for n, c in (('pita_medali', (156, 46, 36)), ('pita_hijau', (26, 124, 76)), ('pita_merah', (156, 46, 36)), ('papan_hijau', HJ), ('papan_mimbar', HJ)): fill(n, c, 118, 110); bingkai(n, 3, 3, *EM)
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
# pintu pagar sisi kiblat: dua daun berkisi dengan lengkung berujung lancip dan kuncup di puncaknya, kisi gelap di atas lengkung, dan alas kuningan polos
n = 'kisi_kuningan'
for cx in (27.5, 82.5):
    Q = [(cx - 26, 44), (cx - 19, 32), (cx - 7, 26), (cx, 13), (cx + 7, 26), (cx + 19, 32), (cx + 26, 44)]; poli(n, [(cx - 27.5, -2)] + Q + [(cx + 27.5, -2)], (30, 26, 20), 60, 120, 0)
    for k in range(1, 5): line(n, [(cx - 27.5 + k * 11, 0), (cx - 27.5 + k * 11, 44)], 1.2, *EM)
    for y in (10, 22, 34): line(n, [(cx - 27.5, y), (cx + 27.5, y)], 1.2, *EM)
    poli(n, Q[1:-1], (44, 34, 20), 60, 120, 0); line(n, Q, 3, *EM); poli(n, bulat(cx, 10, 4, 12), *EM); poli(n, bulat(cx, 34, 5, 12), *EM)
rect(n, -2, 136, 112, 152, EM[0], 170, 90, LG); line(n, [(-2, 136), (112, 136)], 2, (150, 108, 44), 90, 110, LG)
for x in (1.5, 55, 108.5): line(n, [(x, 0), (x, 150)], 3.4, *EM)
# lapis marmer tiang Raudhah: panel tinggi bergaris hijau dan emas dengan isian batu kemerahan dan gelang emas
fill('ceruk', MM, 128, 65); urat('ceruk', 6, (220, 218, 213)); P = [(12, 203), (12, 36), (22, 20), (45, 8), (68, 20), (78, 36), (78, 203), (12, 203)]; Q = [(a + (45 - a) * .17, b + (4 if b < 60 else -4)) for a, b in P]
line('ceruk', P, 3.4, (40, 112, 70), 146, 90); line('ceruk', Q, 1.5, *EM); line('ceruk', [(a + (45 - a) * .3, b + (7 if b < 60 else -7)) for a, b in P], 1, (40, 112, 70), 140, 90)
for y0, y1 in ((44, 98), (140, 192)): R = [(38, y1), (38, y0 + 8), (45, y0), (52, y0 + 8), (52, y1)]; poli('ceruk', R, (186, 118, 72), 108, 55, 0); line('ceruk', R + R[:1], 1.4, *EM)
Ov = lambda rx, ry: [(45 + rx * math.cos(k / 12 * math.pi), 119 + ry * math.sin(k / 12 * math.pi)) for k in range(24)]
poli('ceruk', Ov(12, 15), *EM); poli('ceruk', Ov(8.5, 11.5), (30, 30, 34), 70, 40, 0); line('ceruk', Ov(12, 15) + Ov(12, 15)[:1], 1.2, (40, 112, 70), 140, 90)
# kubah kecil bagian Utsmani dari bawah: seperempat, dicerminkan. Putih berlukis karangan bunga dalam bingkai hijau, pita biru tua di kaki kubah. Tanpa huruf
n = 'kubah_lukis'; fill(n, (246, 244, 238), 128, 150); Kq = lambda r, a: (r * math.cos(a), r * math.sin(a)); busur = lambda r, a0, a1, k=24: [Kq(r, a0 + (a1 - a0) * i / k) for i in range(k + 1)]; Hq = math.pi / 2
poli(n, busur(162, 0, Hq) + busur(143, Hq, 0), BT2, 120, 140, 0); line(n, busur(143, 0, Hq), 2, *EM); line(n, busur(137, 0, Hq), 2.2, HJ, 132, 140)
for i in range(13): poli(n, bulat(*Kq(152, i * Hq / 12), 3, 10), (236, 232, 222), 128, 140, 0)
for c in (Hq / 4, 3 * Hq / 4):
    d = .32; line(n, busur(128, c - d, c + d) + busur(54, c + d, c - d) + [Kq(128, c - d)], 2.6, HJ, 132, 140); e = .25; line(n, busur(121, c - e, c + e) + busur(61, c + e, c - e) + [Kq(121, c - e)], 1.1, *EM)
    line(n, [Kq(66, c), Kq(112, c)], 1.6, (52, 120, 76), 130, 140)
    for r, t, w, col in ((104, 0, 7, (186, 54, 50)), (92, .1, 5.5, (196, 70, 60)), (92, -.1, 5.5, (196, 70, 60)), (80, .14, 4, (56, 104, 168)), (80, -.14, 4, (56, 104, 168)), (72, 0, 4.5, (206, 160, 66))): poli(n, bulat(*Kq(r, c + t), w, 12), col, 134, 130, 0)
    for r, t in ((98, .19), (98, -.19), (86, .22), (86, -.22), (70, .12), (70, -.12)): x, y = Kq(r, c + t); poli(n, [(x - 5, y), (x, y - 2.5), (x + 5, y), (x, y + 2.5)], (52, 120, 76), 130, 140, 0)
for c in (0, Hq / 2, Hq): poli(n, bulat(*Kq(96, c), 6, 12), (186, 54, 50), 134, 130, 0); poli(n, bulat(*Kq(82, c), 4, 10), (52, 120, 76), 130, 140, 0); poli(n, bulat(*Kq(110, c), 4, 10), (56, 104, 168), 132, 130, 0)
poli(n, bulat(0, 0, 44, 32), *EM); poli(n, bulat(0, 0, 40, 32), HJ, 126, 120, 0); line(n, bulat(0, 0, 30, 32), 1.4, *EM)
for i in range(5): a = i * Hq / 4; poli(n, [Kq(8, a - .2), Kq(26, a), Kq(8, a + .2)], *EM)
# pendentif: bingkai hijau dan medali hijau polos bercincin emas (aslinya bertulisan; di sini kosong)
n = 'pendentif'; fill(n, (246, 244, 238), 128, 150); line(n, [(5, -2), (5, 6), (61, 118), (117, 6), (117, -2)], 2.4, HJ, 132, 140); line(n, [(-2, 5), (124, 5)], 2.4, HJ, 132, 140)
poli(n, [(61 + 23 * math.cos(i / 16 * math.pi), 44 + 25 * math.sin(i / 16 * math.pi)) for i in range(32)], *EM); poli(n, [(61 + 20 * math.cos(i / 16 * math.pi), 44 + 22 * math.sin(i / 16 * math.pi)) for i in range(32)], HJ, 126, 120, 0)
for sx in (-1, 1): poli(n, bulat(61 + sx * 34, 26, 5, 12), (186, 54, 50), 134, 130, 0); poli(n, bulat(61 + sx * 22, 80, 4, 10), (56, 104, 168), 132, 130, 0); line(n, [(61 + sx * 30, 30), (61 + sx * 14, 72), (61, 96)], 1.5, (52, 120, 76), 130, 140)
# separuh muka atap Mihrab Nabawi (tengahnya di kiri): merah tua, sulur emas dan medali biru polos (aslinya bertulisan; di sini kosong)
n = 'atap_mihrab'; fill(n, MR, 118, 110); line(n, [(82, 112), (0, -2)], 5, *EM); line(n, [(-2, 108), (82, 108)], 5, *EM)
poli(n, [(30 * math.cos(i / 16 * math.pi), 62 + 30 * math.sin(i / 16 * math.pi)) for i in range(32)], *EM); poli(n, [(26 * math.cos(i / 16 * math.pi), 62 + 26 * math.sin(i / 16 * math.pi)) for i in range(32)], BR, 122, 110, 0)
for x, y, r in ((44, 96, 7), (56, 100, 5), (36, 100, 4), (24, 20, 3)): poli(n, bulat(x, y, r, 12), *EM)
line(n, [(30, 98), (40, 86), (52, 92), (62, 100)], 2, *EM)
# kotak lampu di bawah balok: kaca susu berbingkai emas dengan deret mawar kecil
n = 'kotak_lampu'; fill(n, (246, 243, 232), 128, 60); bingkai(n, 2, 2.2, *EM)
for i in range(7): poli(n, bulat(14 + i * 22, 18, 5.5, 12), (56, 104, 168) if i % 2 else (186, 54, 50), 132, 80, 0); poli(n, bulat(14 + i * 22, 18, 2, 8), *EM)
for i in range(6): poli(n, bulat(25 + i * 22, 18, 1.6, 8), (52, 120, 76), 130, 80, 0)
fill('pintu', KAYU, 128, 110)
for k in range(2):
    x0 = 3 + k * 48
    for j in range(4): rect('pintu', x0, 6 + j * 46, x0 + 45, 48 + j * 46, (92, 48, 26), 100, 115); bintang('pintu', x0 + 22.5, 27 + j * 46, 18, 2.6, (166, 104, 58), 185, 100); poli('pintu', titik_bintang(x0 + 22.5, 27 + j * 46, 7), *EM)
line('pintu', [(50, 0), (50, 190)], 3, *EM)
# sisi mimbar: kerawang bintang emas di atas marmer, medali di tengah segitiga
# sisi mimbar (kiri = punggung, kanan = pintu): marmer dengan segitiga kisi emas di bawah garis tangga, medali lonjong, dan deret panel berkisi di kakinya
n = 'sisi_mimbar'; fill(n, MM, 128, 75); urat(n, 9, (224, 221, 214)); A0, B0, C0 = (8, 10), (8, 174), (252, 174); poli(n, [A0, B0, C0], (58, 46, 24), 70, 110, 0)
di3 = lambda x, y: x > 12 and y < 170 and (y - 10) / 164 > (x - 8) / 244 + .04
for i in range(22):
    for j in range(16):
        x, y = 14 + i * 11 + (j % 2) * 5.5, 16 + j * 10
        if di3(x, y) and ((x - 92) / 40) ** 2 + ((y - 124) / 46) ** 2 > 1: line(n, [(x - 5, y), (x, y - 4.5), (x + 5, y), (x, y + 4.5), (x - 5, y)], 1.3, *EM)
line(n, [A0, B0, C0, A0], 4.5, *EM); El = lambda rx, ry: [(92 + rx * math.cos(k / 20 * math.pi), 124 + ry * math.sin(k / 20 * math.pi)) for k in range(40)]
poli(n, El(36, 42), *EM); poli(n, El(32, 38), (236, 232, 222), 120, 70, 0); line(n, El(22, 28) + El(22, 28)[:1], 1.6, *EM); poli(n, titik_bintang(92, 124, 15, 8), *EM)
for k in range(4): x0 = 10 + k * 61; rect(n, x0, 182, x0 + 56, 230, (58, 46, 24), 70, 110); [bintang(n, x0 + 9 + q * 13, 206, 8, 1.4, *EM, k=.6) for q in range(4)]; line(n, [(x0, 182), (x0 + 56, 182), (x0 + 56, 230), (x0, 230), (x0, 182)], 3, *EM)
fill('porselen', (240, 242, 244), 128, 35); sulur('porselen', 25, 11, 15, BR, 122, 35, 0); [line('porselen', [(-2, y), (92, y)], 3, BR, 122, 35) for y in (4, 46)]
fill('panel_marmer', MM, 128, 65)
for i in range(4): x = i * 30; line('panel_marmer', [(x + 4, 46), (x + 4, 18), (x + 15, 6), (x + 26, 18), (x + 26, 46), (x + 4, 46)], 2, (204, 200, 190), 84, 90)
# jendela bundar berkaca warna, pada rangka plester
n = 'jendela_bundar'; fill(n, (246, 240, 226), 150, 120)
for i in range(12): a = i * math.pi / 6; poli(n, [(60 + math.cos(a + s) * r, 60 + math.sin(a + s) * r) for r, s in ((20, -.16), (46, -.2), (52, 0), (46, .2), (20, .16))], [(60, 130, 190), (214, 160, 60), (170, 54, 48), (60, 140, 96)][i % 4], 70, 40, 0)
poli(n, titik_bintang(60, 60, 16, 6), (214, 160, 60), 70, 40, 0)
# alas dinding kiblat: dua panel ubin putih bersulur biru, berbingkai biru dan hijau berselang (pola sendiri, mengikuti kesan gambar acuan)
fill('panel_kiblat', MM, 128, 65); urat('panel_kiblat', 8, (222, 219, 212)); bingkai('panel_kiblat', 5, 3, (206, 196, 176), 90, 90)
for k, tepi in ((35, BR), (105, (74, 132, 62))):
    rect('panel_kiblat', k - 25, 20, k + 25, 160, tepi, 120, 50); rect('panel_kiblat', k - 20, 25, k + 20, 155, (238, 240, 236), 116, 45); line('panel_kiblat', [(k, 30), (k - 9, 52), (k + 9, 76), (k - 9, 100), (k + 9, 124), (k, 150)], 1.6, BR, 120, 50)
    for y in range(34, 150, 12): s2 = 1 if (y // 12) % 2 else -1; poli('panel_kiblat', bulat(k + s2 * 11, y, 4.2, 10), BR, 122, 50, 0); poli('panel_kiblat', bulat(k - s2 * 8, y + 5, 2.6, 8), (60, 132, 148), 122, 50, 0); poli('panel_kiblat', bulat(k + s2 * 11, y, 1.6, 6), (176, 62, 52), 122, 50, 0)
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
M = {'dalam': pbr('dalam', atlas), 'jendela': pbr('jendela', atlas), 'cahaya': pbr('cahaya', color=(1, .96, .84), rough=.4, emit=(1, .88, .62))}
def uv(k): return A.uv('krem' if k in ('plester', 'mint') else k)
def uv_kubah(k): return A.uv('putih' if k in ('plester', 'mint') else k)


# ---------------------------------------------------------------- modul
def nd_langit_lama(lod): m = Mesh(); r = A.uv('gading'); p = ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); m.quad('dalam', [V(-.5, 0, -.5), V(.5, 0, -.5), V(.5, 0, .5), V(-.5, 0, .5)], [p] * 4); return m      # langit-langit datar satu petak, diregangkan


def nd_tutup(lod): m = Mesh(); m.box('dalam', world_frame(), -.5, .5, -.3, .3, -1.08, 1.08, A.uv('krem'), back=True); return m


SISI = (V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)); PENUH = (0, 0, 1, 1)
def rhino(n, lod, pakai): return baca_rhino(os.path.join(RH, f'interior_{n}.json'), lod, uv, pakai=pakai)
def papan(m, P, reg, k=PENUH, bahan='dalam'):
    """segi empat P (kiri bawah, kanan bawah, kanan atas, kiri atas dilihat dari depan) bergambar bagian k dari petak atlas"""
    x0, y0, x1, y1 = uv(reg) if reg else PENUH; f = lambda a, b: (x0 + a * (x1 - x0), y0 + b * (y1 - y0)); m.quad(bahan, P, [f(k[0], k[1]), f(k[2], k[1]), f(k[2], k[3]), f(k[0], k[3])])
def tegak(m, F, u0, u1, v0, v1, d, reg, k=PENUH, d1=None, bahan='dalam'): e = d if d1 is None else d1; papan(m, [F(u0, v0, d), F(u1, v0, d), F(u1, v1, e), F(u0, v1, e)], reg, k, bahan)
def polos(m, F, u0, u1, v0, v1, d0, d1, reg, bahan='dalam', alas=True):
    """kotak satu warna tanpa punggung"""
    s = uv(reg) if reg else PENUH; c = ((s[0] + s[2]) / 2, (s[1] + s[3]) / 2); s = c + c
    f = [[(u0, v0, d1), (u1, v0, d1), (u1, v1, d1), (u0, v1, d1)], [(u0, v0, d0), (u0, v0, d1), (u0, v1, d1), (u0, v1, d0)], [(u1, v0, d1), (u1, v0, d0), (u1, v1, d0), (u1, v1, d1)], [(u0, v1, d1), (u1, v1, d1), (u1, v1, d0), (u0, v1, d0)]] + ([[(u0, v0, d0), (u1, v0, d0), (u1, v0, d1), (u0, v0, d1)]] if alas else [])
    for g in f: m.quad(bahan, [F(*q) for q in g], [c] * 4)
def putar(m, prof, n, at, reg, bahan='dalam'): m.lathe(bahan, prof, n, at, uv(reg) if reg else PENUH)


def nd_tiang(lod):
    """tiang marmer dengan kepala kuningan; di atasnya balok batu kelabu berukir, pilar krem berlampu kotak kuningan di empat mukanya, lalu pilar sempit berpanel putih sampai balok plafon"""
    m = rhino('nd_tiang', lod, lambda q: q['b'] != 'cahaya' and max(q['p'][1::3]) < 5.45e4 and not (q['uv'] == 'emas' and max(q['p'][1::3]) > 5e4)); a, b, c = .8, .72, .46
    for n in SISI:
        F = side_frame(n, 0); tegak(m, F, -a, a, 5.42, 6.0, a, 'batu_ukir'); tegak(m, F, -b, b, 6.0, 6.86, b, 'panel_tiang', (0, .02, 1, .2)); tegak(m, F, -c, c, 6.86, 11.6, c, 'panel_tiang')
        if lod < 2: tegak(m, F, -a, a, 6.0, 6.03, a, 'batu_ukir', (0, .9, 1, 1), b); tegak(m, F, -b, b, 6.86, 6.92, b, 'panel_tiang', (0, .02, 1, .05), c)
        papan(m, [F(-.4, 5.42, .4), F(.4, 5.42, .4), F(a, 5.42, a), F(-a, 5.42, a)], 'batu_ukir', (0, .9, 1, 1)); x0, x1, y0, y1 = -.19, .19, 6.08, 6.82
        if lod == 2: tegak(m, F, x0, x1, y0 + .2, y1 - .1, b + .1, None, bahan='cahaya'); continue
        polos(m, F, x0 - .02, x1 + .02, y1 - .12, y1, b, b + .3, 'emas')
        tegak(m, F, x0, x1, y0, y0 + .26, b + .05, 'lampu_muka', (0, 0, 1, .26), b + .2); tegak(m, F, x0 + .03, x1 - .03, y0 + .26, y1 - .12, b + .2, None, bahan='cahaya', d1=b + .27)
        for s in (-1, 1):
            u = s * .19; P = [F(u, y0, b), F(u, y0, b + .05), F(u, y0 + .26, b + .2), F(u, y0 + .26, b)]; papan(m, P if s < 0 else P[::-1], 'emas', (.5, .5, .5, .5)); P = [F(u, y0 + .26, b), F(u, y0 + .26, b + .2), F(u, y1 - .12, b + .27), F(u, y1 - .12, b)]; papan(m, P if s < 0 else P[::-1], 'emas', (.5, .5, .5, .5))
            if lod == 0: P = [F(s * .1, y0 + .26, b + .205), F(u, y0 + .26, b + .205), F(u, y1 - .12, b + .275), F(s * .1, y1 - .12, b + .275)]; papan(m, P if s > 0 else [P[1], P[0], P[3], P[2]], 'emas', (.5, .5, .5, .5))
        if lod == 0: tegak(m, F, x0 - .05, x1 + .05, y0 - .06, y1 + .08, b + .015, 'lampu_muka', (0, .1, 1, 1))
    return m


def nd_lengkung(lod):
    """lengkung batu biru tua dan putih (Rhino) dengan dinding krem di atasnya sampai balok plafon bergerigi daun"""
    m = rhino('nd_lengkung', lod, lambda q: q['uv'] in ('belang', 'muka') or min(q['p'][1::3]) < 9.5e4)
    for n in (V(0, 0, 1), V(0, 0, -1)):
        F = side_frame(n, 0); w = 3.0; tegak(m, F, -w, w, 10.08, 11.55, .4, 'dinding_atas'); tegak(m, F, -w, w, 11.55, 12.1, .62, 'balok_ukir')
        papan(m, [F(-w, 11.55, .4), F(w, 11.55, .4), F(w, 11.55, .62), F(-w, 11.55, .62)], 'balok_ukir', (0, .9, 1, 1))
        if lod < 2: polos(m, F, -w, w, 11.42, 11.5, .4, .48, 'gading'); papan(m, [F(-w, 12.1, .62), F(w, 12.1, .62), F(w, 12.1, .7), F(-w, 12.1, .7)], 'gading')
        tegak(m, F, -w, w, 12.1, 12.56, .7, 'gading', (.4, .4, .6, .6))
    return m


def nd_plafon(lod):
    """plafon satu petak 6 × 6 m: dua balok lebar bersilang di tengah dengan medali bintang biru, dan di tiap perempatnya 2 × 2 petak dalam berdasar kisi atau permata biru"""
    m = Mesh(); Y0, Y1 = 12.1, 12.55; D = lambda x, z, y: V(x, y, z); T5 = (.4, .4, .6, .6)
    def bawah(x0, x1, z0, z1, y, reg, k=PENUH): papan(m, [D(x0, z0, y), D(x1, z0, y), D(x1, z1, y), D(x0, z1, y)], reg, k)
    if lod == 2: bawah(-3, 3, -3, 3, Y0 + .1, 'plafon_jauh'); return m
    H, w, r = 2.42, .3, .1; st = (H - w) / 2; Yb = Y0 - .1
    bawah(-3, 3, -w, w, Yb, 'balok_garis'); x0, y0, x1, y1 = uv('balok_garis')
    for s in (-1, 1):
        a, b = sorted((s * w, s * 3)); m.quad('dalam', [D(-w, a, Yb), D(w, a, Yb), D(w, b, Yb), D(-w, b, Yb)], [(x0, y0), (x0, y1), (x1, y1), (x1, y0)])
        for n in (V(s, 0, 0), V(0, 0, s)):
            F = side_frame(n, w)
            for a, b in ((-3, -w), (w, 3)): tegak(m, F, a, b, Yb, Y0, 0, 'gading', T5)
    k = .27; P = [D(k * math.cos(t) * q, k * math.sin(t) * q, Yb - .015) for t, q in ((i / 16 * math.tau, 1 if i % 2 == 0 else .8) for i in range(16))]; u = uv('medali'); m.quad('dalam', P, [((u[0] + u[2]) / 2 + p.x / k * .47 * (u[2] - u[0]), (u[1] + u[3]) / 2 + p.z / k * .47 * (u[3] - u[1])) for p in P])
    for sx in (-1, 1):
        for sz in (-1, 1):
            def b2(xa, xb, za, zb, y, reg, kk=PENUH): a, b = sorted((sx * xa, sx * xb)); c, d = sorted((sz * za, sz * zb)); bawah(a, b, c, d, y, reg, kk)
            for g in (w + st, H): b2(w, H + r, g - r, min(3, g + r), Y0, 'gading', T5); [b2(g - r, min(3, g + r), q, q + st - r * (2 if q > w else 1), Y0, 'gading', T5) for q in (w, w + st + r)]
            if lod == 0: g = w + st; b2(g - .08, g + .08, g - .08, g + .08, Y0 - .006, 'koper_kisi', (.245, .245, .26, .26))
            for i in range(2):
                for j in range(2):
                    xa, xb = (w, w + st - r) if i == 0 else (w + st + r, H - r); za, zb = (w, w + st - r) if j == 0 else (w + st + r, H - r); c = V(sx * (xa + xb) / 2, 0, sz * (za + zb) / 2); hx, hz = (xb - xa) / 2, (zb - za) / 2; e = .08
                    for n in SISI:
                        F0 = side_frame(-n, 0); a, d = (hz, hx) if abs(n.x) > .5 else (hx, hz); F = lambda u, v, q: c + F0(u, v, -q)
                        if lod == 0: papan(m, [F(-a, Y0, d), F(a, Y0, d), F(a, Y0 + .16, d), F(-a, Y0 + .16, d)], 'gading', T5); papan(m, [F(-a, Y0 + .16, d), F(a, Y0 + .16, d), F(a - e, Y0 + .16, d - e), F(-a + e, Y0 + .16, d - e)], 'gading', T5); papan(m, [F(-a + e, Y0 + .16, d - e), F(a - e, Y0 + .16, d - e), F(a - e, Y1, d - e), F(-a + e, Y1, d - e)], 'koper_sisi', (.2, 0, .6, 1))
                        else: papan(m, [F(-a, Y0, d), F(a, Y0, d), F(a - e, Y1, d - e), F(-a + e, Y1, d - e)], 'koper_sisi', (.2, 0, .6, 1))
                    bawah(c.x - hx + e, c.x + hx - e, c.z - hz + e, c.z + hz - e, Y1, 'koper_kisi' if (i + j) % 2 else 'koper_permata')
    return m


def nd_lampu(lod):
    """lampu gantung cincin: cincin kuningan bergaris tengah 4 m bermahkota kecil dan berlampu titik, dua belas lengan berlampu atas dan bawah, cincin dalam dengan tabung kaca hijau
    muda dan mangkuk kaca, kubah kuningan, dan tangkai; y = 0 di langit-langit"""
    m = Mesh(); O = V(0, 0, 0); n = (28, 14, 8)[lod]; R, y = 1.95, -4.7; C2 = lambda r, a, h: V(math.cos(a) * r, h, math.sin(a) * r); T5 = (.4, .4, .6, .6)
    putar(m, [(R - .1, y), (R + .06, y), (R + .06, y + .3), (R - .02, y + .34)] + ([(R - .1, y + .3), (R - .1, y)] if lod < 2 else []), n, O, 'pita_emas')
    if lod == 2: putar(m, [(R - .1, y + .3), (R - .1, y)], n, O, 'emas')
    putar(m, [(.0, y - .32), (.34, y - .2), (.42, y - .04)], (12, 8, 5)[lod], O, None, 'cahaya'); putar(m, [(.44, y - .06), (.78, y - .02), (.78, y + .14), (.4, y + .2)], (16, 10, 6)[lod], O, 'pita_emas')
    putar(m, [(.27, y + .2), (.27, y + 1.05)], (12, 8, 5)[lod], O, 'sinar_kaca', 'jendela'); putar(m, [(.34, y + 1.05), (.36, y + 1.14), (.3, y + 1.3), (.16, y + 1.5), (.05, y + 1.66)] if lod < 2 else [(.34, y + 1.05), (.05, y + 1.66)], (12, 8, 5)[lod], O, 'emas')
    putar(m, [(.03, y + 1.6), (.03, -.16)], (5, 4, 3)[lod], O, 'emas'); lod < 2 and putar(m, [(.03, -.3), (.16, -.16), (.18, 0)], 8, O, 'emas')
    k = 12
    if lod < 2:
        for i in range(8):
            a = i / 8 * math.tau; e = C2(.02, a + math.pi / 2, 0); P = [C2(.76, a, y + .1) - e, C2(.76, a, y + .1) + e, C2(R - .08, a, y + .14) + e, C2(R - .08, a, y + .14) - e]; papan(m, P, 'emas', T5); papan(m, P[::-1], 'emas', T5)
        for i in range(24 if lod == 0 else 12):
            a = (i + .5) / (24 if lod == 0 else 12) * math.tau; e, d = C2(.045, a + math.pi / 2, 0), C2(.045, a, 0); c = C2(R - .02, a, y - .01); m.quad('cahaya', [c - e - d, c - e + d, c + e + d, c + e - d], [(0, 0)] * 4)
    if lod == 0:
        for i in range(56):      # mahkota bergerigi di atas cincin
            a, b = i / 56 * math.tau, (i + 1) / 56 * math.tau; P = [C2(R, a, y + .33), C2(R, b, y + .33), C2(R, (a + b) / 2 + .01, y + .45), C2(R, (a + b) / 2 - .01, y + .45)]; papan(m, P, 'emas', T5); papan(m, P[::-1], 'emas', T5)
    for i in range(k):
        a = i / k * math.tau; q = (6, 4, 3)[lod]; o = C2(R + .3, a, 0); e = C2(.018, a + math.pi / 2, 0)
        putar(m, [(.075, y + .3), (.1, y + .62)], q, o, None, 'cahaya')
        if lod < 2:
            putar(m, [(.11, y + .62), (.09, y + .68), (.0, y + .82)] if lod == 0 else [(.11, y + .62), (0, y + .8)], q, o, 'emas'); putar(m, [(.07, y - .34), (.09, y - .06)], q, o, None, 'cahaya')
            if lod == 0: putar(m, [(.02, y + .22), (.085, y + .3)], q, o, 'emas'); putar(m, [(.095, y - .06), (.02, y + .06)], q, o, 'emas')
            J = [(R + .05, y + .18), (R + .18, y + .1), (R + .3, y + .2)] if lod == 0 else [(R + .05, y + .15), (R + .3, y + .15)]
            for (r0, h0), (r1, h1) in zip(J, J[1:]): P = [C2(r0, a, h0) - e, C2(r0, a, h0) + e, C2(r1, a, h1) + e, C2(r1, a, h1) - e]; papan(m, P, 'emas', T5); papan(m, P[::-1], 'emas', T5)
    return m


def nd_dinding(lod):
    """pelapis sisi dalam satu petak dinding perluasan 6 × 12 m (ditempel 2 cm di depan nb_dinding, menghadap ke ruangan): alas panel berlengkung, jendela tinggi yang terang, pita
    ukir, dan relung berjendela bintang"""
    m = Mesh(); F = side_frame(V(0, 0, -1), .77); w = .74; tegak(m, F, -3, 3, 0, 12, 0, 'dinding_dalam'); tegak(m, F, -w, w, 2.62, 5.94, .02 if lod else .03, 'kaca_tinggi', bahan='jendela')
    if lod == 2: return m
    u0, v0, u1, v1 = uv('kaca_bintang'); T = [k / 12 * math.tau for k in range(12)]; m.quad('jendela', [F(.44 * math.cos(t), 7.3 + .44 * math.sin(t), .02) for t in T], [((u0 + u1) / 2 + (u1 - u0) * .49 * math.cos(t), (v0 + v1) / 2 + (v1 - v0) * .49 * math.sin(t)) for t in T]); polos(m, F, -3, 3, 2.28, 2.4, 0, .1, 'gading_tua'); polos(m, F, -1.75, 1.75, 6.0, 6.1, 0, .16, 'putih')
    if lod == 0:
        polos(m, F, -3, 3, 0, .18, 0, .08, 'gading_tua')
        for s in (-1, 1): polos(m, F, min(s * w, s * .88), max(s * w, s * .88), 2.5, 6.0, 0, .12, 'gading_tua')
        polos(m, F, -.88, .88, 5.92, 6.0, 0, .12, 'gading_tua')
    return m


def nd_ruang_kubah(lod):
    """dinding di bawah kubah geser, tetap di tempatnya: pelipit bergerigi hijau di puncak dinding dan deret jendela kisi (tiga kelompok lima tiap sisi); y = 0 di
    langit-langit (12,55 m)"""
    m = Mesh(); W, h0, h1, L = 8.75, .16, 1.42, 1.62; n = (48, 24, 12)[lod]; k = (8, 4, 2)[lod]; R = 6.98; top = 3.8; x0, y0, x1, y1 = uv('kubah_kayu'); st = lambda p: (x0 + min(1, abs(p.x) / W) * (x1 - x0), y1 - min(1, abs(p.z) / W) * (y1 - y0))
    for s in SISI:
        F0 = side_frame(-s, 0); F = lambda u, v, d: F0(u, v, -d); E = 8.28
        tegak(m, F, -E, E, -.4, -.2, E + .08, 'pita_gerigi', (0, 0, 1, .5)); tegak(m, F, -E, E, -.2, .0, E, 'gading', (.4, .4, .6, .6))
        papan(m, [F(-E, 0, E), F(E, 0, E), F(W, 0, W), F(-W, 0, W)], 'putih'); papan(m, [F(-E - .1, -.4, E + .1), F(E + .1, -.4, E + .1), F(E, -.4, E), F(-E, -.4, E)], 'putih')
        tegak(m, F, -W, W, 0, h0 + .1, W - .02, 'pita_jendela'); tegak(m, F, -W, W, h1, L, W - .04, 'putih')
        for i in range(3):
            a = -W + i * 2 * W / 3; b = a + 2 * W / 3; tegak(m, F, a, b, h0, h1 + .02, W, 'dinding_kubah')
            for j in range(5):
                if lod == 2: break
                c = a + (44 + j * 64) / 344 * (b - a); w = .33; q = (5, 3)[lod]; hs = 1.0; P = [(-w, h0 + .1), (w, h0 + .1)] + [(w * math.cos(t), hs + w * math.sin(t)) for t in (z / q * math.pi for z in range(q + 1))]
                u0, v0, u1, v1 = uv('jendela'); f = lambda p: (u0 + (p[0] / w * .5 + .5) * (u1 - u0), v0 + (p[1] - h0 - .1) / 1.17 * (v1 - v0))
                for z in range(1, len(P) - 1): m.quad('jendela', [F(c + p[0], p[1], W - .03) for p in (P[0], P[z], P[z + 1])], [f(p) for p in (P[0], P[z], P[z + 1])])
            if lod == 2: tegak(m, F, a + .5, b - .5, h0 + .15, h1 - .15, W - .03, 'dinding_kubah', (.1, .1, .9, .9), bahan='jendela')
    return m


def nd_kubah_geser(lod):
    """sisi dalam kubah geser, ikut bergeser bersama kubah luarnya: lempeng kayu berlubang bundar dan kubah rendah berlapis kayu bermotif mawar; y = 0 di langit-langit"""
    m = Mesh(); W, h0, h1, L = 8.75, .16, 1.42, 1.62; n = (48, 24, 12)[lod]; k = (8, 4, 2)[lod]; R = 6.98; top = 3.8; x0, y0, x1, y1 = uv('kubah_kayu'); st = lambda p: (x0 + min(1, abs(p.x) / W) * (x1 - x0), y1 - min(1, abs(p.z) / W) * (y1 - y0))
    # lempeng kayu: dari lingkaran ke tepi persegi
    for i in range(n):
        t0, t1 = i / n * math.tau, (i + 1) / n * math.tau; K2 = lambda t: V(math.cos(t), 0, math.sin(t)) * (W / max(abs(math.cos(t)), abs(math.sin(t)))) + V(0, L, 0); K1 = lambda t: V(math.cos(t) * R, L, math.sin(t) * R)
        P = [K1(t0), K1(t1), K2(t1), K2(t0)][::-1]; m.quad('dalam', P, [st(p) for p in P])
        for j in range(k):
            Z = lambda t, z: V(math.cos(t) * R * math.cos(z / k * math.pi / 2), L + (top - L) * math.sin(z / k * math.pi / 2), math.sin(t) * R * math.cos(z / k * math.pi / 2)); P = [Z(t0, j + 1), Z(t1, j + 1), Z(t1, j), Z(t0, j)][::-1]
            if j == k - 1: m.quad('dalam', P[:3], [st(p) for p in P[:3]])
            else: m.quad('dalam', P, [st(p) for p in P])
    return m



# ---------------------------------------------------------------- Raudhah menurut gambar pemilik proyek
yr = lambda q: (min(q['p'][1::3]) / 1e4, max(q['p'][1::3]) / 1e4)
def ubah_rhino(n, lod, ubah, uvf=None):
    """modul Rhino yang permukaannya diubah dulu: ubah(permukaan) mengembalikan permukaan barunya, atau None untuk membuangnya"""
    J = json.load(open(os.path.join(RH, f'interior_{n}.json'), encoding='utf8')); L = [r for r in (ubah(dict(q)) for q in J['lod'][lod]) if r]; t = os.path.join(OUT, f'_ubah_{n}.json'); json.dump({'lod': [L, L, L]}, open(t, 'w'))
    return baca_rhino(t, lod, uvf or uv, bahan=lambda q: 'dalam' if q['b'] == 'quba' else q['b'], cermin_z=n not in SEARAH)
def sisi(m, P, luar, reg, T=None, bahan='dalam'):
    """segi banyak P menghadap `luar`; T = letak tiap sudut di petak atlas (0..1), tanpa T satu warna"""
    x0, y0, x1, y1 = uv(reg) if reg else PENUH; T = T or [(.5, .5)] * len(P); n = (P[1] - P[0]).cross(P[2] - P[0])
    if n.dot(luar) < 0: P, T = P[::-1], T[::-1]
    m.quad(bahan, P, [(x0 + a * (x1 - x0), y0 + b * (y1 - y0)) for a, b in T])
SEGI = [(0, 0), (1, 0), (1, 1), (0, 1)]
def dua(m, P, n, reg, T=None, bahan='dalam'):
    """bidang tipis yang terlihat dari dua sisi: dua muka berjarak 8 mm, supaya tidak dianggap rangkap dan dihapus saat mesh dirapikan"""
    n = n.normalized()
    for s in (1, -1): sisi(m, [q + n * (.004 * s) for q in P], n * s, reg, T, bahan)
def kot(m, x0, x1, y0, y1, z0, z1, reg, gambar=False, alas=True):
    """kotak; gambar=True menempel petak atlas utuh di muka depan dan belakangnya"""
    for z, n in ((z1, V(0, 0, 1)), (z0, V(0, 0, -1))): sisi(m, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], n, reg, SEGI if gambar else None)
    for x, n in ((x1, V(1, 0, 0)), (x0, V(-1, 0, 0))): sisi(m, [V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0)], n, reg)
    for y, n in ((y1, V(0, 1, 0)), (y0, V(0, -1, 0)))[:2 if alas else 1]: sisi(m, [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)], n, reg)


def nd_kubah_lama(lod):
    """petak berkubah bagian Utsmani: kubah berlukis karangan bunga dan pendentif bermedali hijau; rangkanya tetap dari Rhino"""
    def ubah(q):
        if q['uv'] == 'roset': return None
        if q['uv'] == 'plester': q.update(dict(uv='kubah_lukis', m='lipat', k=[0, 2.04, 0, 2.04]) if yr(q)[0] > 9 else dict(uv='pendentif', m='uv'))
        return q
    return ubah_rhino('nd_kubah_lama', lod, ubah, uv_kubah)


def nd_tiang_raudhah(lod):
    """tiang Raudhah: lapis marmernya lebih gemuk dari tiang lain, berpanel hijau dan emas sampai gelang daun emas di 2,5 m"""
    return ubah_rhino('nd_tiang_raudhah', lod, lambda q: {**q, 'p': [c * (1 if i % 3 == 1 else 1.32) for i, c in enumerate(q['p'])]} if yr(q)[1] < 2.7 else q)


def nd_lampu_lama(lod):
    """lampu gantung bagian Utsmani: lingkarnya diperbesar 1,6 kali, lentera di lengannya porselen putih bergaris biru; tabung kaca di tengah tetap menyala"""
    def ubah(q):
        if yr(q)[1] < -4: q['p'] = [c * (1 if i % 3 == 1 else 1.6) for i, c in enumerate(q['p'])]; q['a'] = [q['a'][0]] + [c * 1.6 for c in q['a'][1:]] if q['a'][0] == 'r' else q['a']
        if q['b'] == 'cahaya' and q['a'][0] == 'r' and (q['a'][1] or q['a'][2]): q.update(uv='porselen', b='dalam', m='uv')
        if q['uv'] == 'porselen' and q['b'] == 'dalam' and q['a'][1:] == [0, 0]: q['p'] = [c * (1 if i % 3 == 1 else 1.5) for i, c in enumerate(q['p'])]      # mangkuk porselen di bawah tabung kaca
        return q
    return ubah_rhino('nd_lampu_lama', lod, ubah)


def nd_balok(lod):
    """balok kuningan berlentera porselen, dengan dua kotak lampu panjang di bawahnya"""
    m = ubah_rhino('nd_balok', lod, lambda q: {**q, 'uv': 'porselen', 'b': 'dalam', 'm': 'uv'} if q['b'] == 'cahaya' else q); y0, y1, w = 5.03, 5.28, .12
    for x0, x1 in ((.36, 1.96), (-1.96, -.36)):
        sisi(m, [V(x0, y0, -w), V(x1, y0, -w), V(x1, y0, w), V(x0, y0, w)], V(0, -1, 0), None, bahan='cahaya')
        if lod == 2: continue
        for z, n in ((w, V(0, 0, 1)), (-w, V(0, 0, -1))): sisi(m, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], n, 'kotak_lampu', SEGI)
        if lod: continue
        for x, n in ((x0, V(-1, 0, 0)), (x1, V(1, 0, 0))): sisi(m, [V(x, y0, -w), V(x, y0, w), V(x, y1, w), V(x, y1, -w)], n, 'emas')
        if lod == 0: kot(m, x0 - .03, x1 + .03, y0 - .02, y0 + .02, -w - .02, w + .02, 'emas', alas=False)
    return m


def nd_mihrab_nabawi(lod):
    """Mihrab Nabawi: badan dari Rhino, di atasnya pelipit marmer, mahkota daun emas, dan atap limas bermuka merah dengan medali polos"""
    m = ubah_rhino('nd_mihrab_nabawi', lod, lambda q: None if q['uv'] == 'emas' and yr(q)[0] > 4.78 else {**q, 'uv': 'panel_marmer'} if q['uv'] == 'kelopak' else q); z0, z1, a, b, t = -.05, 1.05, 5.14, 7.25, 1.62
    for s in (-1, 1):      # dua bilah batu hitam berbingkai emas di muka badan, mengapit ceruk
        x0, x1 = sorted((s * 1.02, s * 1.4)); sisi(m, [V(x0, .5, 1.012), V(x1, .5, 1.012), V(x1, 1.95, 1.012), V(x0, 1.95, 1.012)], V(0, 0, 1), 'hitam')
        if lod < 2: sisi(m, [V(x0 - .04, .46, 1.006), V(x1 + .04, .46, 1.006), V(x1 + .04, 1.99, 1.006), V(x0 - .04, 1.99, 1.006)], V(0, 0, 1), 'emas')
    kot(m, -1.95, 1.95, 4.8, 5.0, -.25, 1.3, 'marmer_muda'); kot(m, -1.86, 1.86, 5.0, 5.14, -.16, 1.2, 'emas', alas=False)
    for z, n in ((z1, V(0, 0, 1)), (z0, V(0, 0, -1))):
        for s in (-1, 1): sisi(m, [V(0, a, z), V(s * t, a, z), V(0, b, .5)], n, 'atap_mihrab', [(0, 0), (1, 0), (0, 1)])
        if lod == 0:
            for i in range(15): x = -1.75 + i * .25; sisi(m, [V(x - .12, a, z * 1.1 + (.06 if z > 0 else -.02)), V(x + .12, a, z * 1.1 + (.06 if z > 0 else -.02)), V(x, a + .3, z * 1.1 + (.06 if z > 0 else -.02))], n, 'emas')
    for s in (-1, 1): sisi(m, [V(s * t, a, z0), V(s * t, a, z1), V(0, b, .5)], V(s, .5, 0), 'marmer_muda')
    if lod < 2: putar(m, [(.09, 0), (.13, .1), (.05, .2), (0, .42)], 6, V(0, b - .06, .5), 'emas')
    # dua bilah kisi kuningan yang bersandar miring di kiri dan kanan badan mihrab
    for s in (-1, 1):
        P = [V(s * 2.32, 0, .62), V(s * 2.32, 0, 1.06), V(s * 1.78, 4.75, 1.06), V(s * 1.78, 4.75, .62)]
        dua(m, P, V(s, .12, 0), 'kisi_emas', [(0, 0), (.3, 0), (.3, 1), (0, 1)])
        if lod == 0:
            for z in (.62, 1.06): sisi(m, [V(s * 2.32, 0, z - .03), V(s * 2.32, 0, z + .03), V(s * 1.78, 4.75, z + .03), V(s * 1.78, 4.75, z - .03)], V(s, .2, 0), 'emas')
    return m


def nd_rak(lod, rangka='emas', punggung='kisi_emas'):
    """rak mushaf bermuka dua: punggung berkisi (kuningan) atau papan (kayu), tiga papan, deret mushaf hijau muda. Tanpa tulisan"""
    m = Mesh(); W, D = 1.8, .22; kot(m, -W, W, .1, 1.6, -.02, .02, punggung, punggung == 'kisi_emas', alas=False)
    if lod == 2: kot(m, -W, W, .1, 1.1, -D, D, 'mushaf', alas=False); return m
    for x in (-W, 0, W): kot(m, x - .04, x + .04, 0, 1.7, -D - .02, D + .02, rangka, alas=False)
    kot(m, -W - .04, W + .04, 1.6, 1.68, -D - .02, D + .02, rangka)
    for y in (.15, .62, 1.09):
        kot(m, -W, W, y, y + .04, -D, D, rangka)
        for z0, z1 in ((.03, D - .02), (-D + .02, -.03)):
            for x0, x1 in ((-1.7, -.95), (-.85, -.1), (.1, .85), (.95, 1.7)) if lod == 0 else ((-1.7, -.1), (.1, 1.7)): kot(m, x0, x1, y + .04, y + .3, z0, z1, 'mushaf', alas=False)
    return m


def nd_mihrab_utsmani(lod):
    """Mihrab Utsmani dari Rhino, dengan mawar besar bertepi lekuk di dinding di atasnya (tanpa huruf)"""
    m = ubah_rhino('nd_mihrab_utsmani', lod, lambda q: q); k = 32 if lod == 0 else 16 if lod == 1 else 8; R = lambda i: 1.15 * (1 + (.07 * math.cos(i / k * 16 * math.pi) if lod == 0 else 0))
    # bingkai pita hijau di dinding, mengelilingi mihrab (aslinya bertulisan; di sini bersulur)
    for x0, x1 in ((-2.31, -1.97), (1.97, 2.31)):
        for y0, y1 in ((.25, 2.98), (2.98, 5.72)): sisi(m, [V(x0, y0, .13), V(x1, y0, .13), V(x1, y1, .13), V(x0, y1, .13)], V(0, 0, 1), 'pita_hijau', [(0, 0), (0, 1), (1, 1), (1, 0)])
    for x0, x1 in ((-1.97, 0), (0, 1.97)): sisi(m, [V(x0, 5.36, .13), V(x1, 5.36, .13), V(x1, 5.72, .13), V(x0, 5.72, .13)], V(0, 0, 1), 'pita_hijau', SEGI)
    sisi(m, [V(R(i) * math.cos(i / k * math.tau), 7.55 + R(i) * math.sin(i / k * math.tau), .06) for i in range(k)], V(0, 0, 1), 'roset', [(.5 + .5 * math.cos(i / k * math.tau), .5 + .5 * math.sin(i / k * math.tau)) for i in range(k)])
    return m


def nd_rak_kayu(lod): return nd_rak(lod, 'kayu', 'kayu')


def nd_kipas(lod):
    """kipas angin gantung putih berbilah tiga, diam"""
    m = Mesh(); putar(m, [(.02, 7.05), (.02, 9.3)], 4, V(0, 0, 0), 'putih')
    if lod < 2: putar(m, [(0, 6.93), (.13, 6.97), (.13, 7.08), (.03, 7.14)], 8 if lod == 0 else 5, V(0, 0, 0), 'putih')
    for i in range(3):
        a = i * math.tau / 3; c, s = math.cos(a), math.sin(a); P = [V(c * r - s * w, 7.0, s * r + c * w) for r, w in ((.1, -.05), (.85, -.09), (.85, .09), (.1, .05))]
        dua(m, P, V(0, 1, 0), 'putih')
    return m


def nd_gapura(lod):
    """gapura kuningan di garis kiblat Raudhah: dua tiang berulir, papan hijau (bidang kaligrafi kosong), siku berkisi, dan medali hijau polos di puncaknya"""
    m = Mesh(); W = 1.78; ulir = [(.05, .6 + i * .12) if i % 2 == 0 else (.068, .6 + i * .12) for i in range(31)] if lod == 0 else [(.06, .6), (.06, 4.2)]
    for s in (-1, 1): putar(m, [(.09, 0), (.09, .5), (.05, .56)] + ulir + [(.07, 4.26), (.07, 4.32)], 7 if lod == 0 else 4, V(s * W, 0, 0), 'emas')
    kot(m, -W - .12, W + .12, 4.3, 4.92, -.035, .035, 'papan_hijau', True)
    for s in (-1, 1):
        dua(m, [V(s * W, 4.3, 0), V(s * (W - 1.0), 4.3, 0), V(s * W, 3.3, 0)], V(0, 0, 1), 'kisi_emas', [(0, 1), (.9, 1), (0, .1)])
        if lod < 2: dua(m, [V(s * 1.5, 4.92, 0), V(s * .42, 4.92, 0), V(s * .5, 5.3, 0)], V(0, 0, 1), 'emas')
    if lod < 2:
        if lod == 0:
            for i in range(14): a = i / 14 * math.tau; dua(m, [V(.44 * math.cos(a - .15), 5.42 + .44 * math.sin(a - .15), 0), V(.44 * math.cos(a + .15), 5.42 + .44 * math.sin(a + .15), 0), V(.63 * math.cos(a), 5.42 + .63 * math.sin(a), 0)], V(0, 0, 1), 'emas')
        for z, n in ((.03, V(0, 0, 1)), (-.03, V(0, 0, -1))): sisi(m, [V(.46 * math.cos(i / 9 * math.pi), 5.42 + .46 * math.sin(i / 9 * math.pi), z * .3) for i in range(18)], n, 'emas'); sisi(m, [V(.39 * math.cos(i / 9 * math.pi), 5.42 + .39 * math.sin(i / 9 * math.pi), z) for i in range(18)], n, 'hijau_tua')
    return m


SENDIRI = {'nd_mihrab_utsmani': nd_mihrab_utsmani, 'nd_lampu_lama': nd_lampu_lama, 'nd_kubah_lama': nd_kubah_lama, 'nd_tiang_raudhah': nd_tiang_raudhah, 'nd_balok': nd_balok, 'nd_mihrab_nabawi': nd_mihrab_nabawi, 'nd_gapura': nd_gapura, 'nd_rak': nd_rak, 'nd_rak_kayu': nd_rak_kayu, 'nd_kipas': nd_kipas, 'nd_langit_lama': nd_langit_lama, 'nd_tutup': nd_tutup, 'nd_tiang': nd_tiang, 'nd_lengkung': nd_lengkung, 'nd_plafon': nd_plafon, 'nd_lampu': nd_lampu, 'nd_kubah_geser': nd_kubah_geser, 'nd_dinding': nd_dinding, 'nd_ruang_kubah': nd_ruang_kubah}; SEARAH = ('nd_kisi', 'nd_kisi_selatan', 'nd_mihrab_nabawi', 'nd_mihrab_sulaimani', 'nd_mihrab_utsmani', 'nd_mimbar', 'nd_kiblat')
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
CONTOH = {'nd_tiang': (-130, -186), 'nd_lengkung': (-130, -188), 'nd_plafon': (-130, -188), 'nd_kubah_geser': (kx, kz), 'nd_ruang_kubah': (kx, kz), 'nd_tiang_lama': (-3, -43), 'nd_tiang_raudhah': (16, -43), 'nd_lengkung_lama': (-3, -45), 'nd_kubah_lama': (-5, -45), 'nd_kisi_selatan': (35, -33), 'nd_kisi': (27, -40), 'nd_mihrab_nabawi': (14, -33), 'nd_gapura': (19, -33), 'nd_rak': (24, -33), 'nd_rak_kayu': (14, -28),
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

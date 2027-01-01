# Interior Masjid Nabawi (perluasan Raja Fahd dan bagian Utsmani) dengan cahaya statis yang di-bake.
#
#   bun tools/blender/nabawi_tata.ts                                           (contoh susunan modul dari permainan)
#   python tools/blender/build_nabawi_dalam.py <folder keluaran> [--cepat]     (modul bpy, Pillow, numpy)
# lalu salin nabawi_dalam.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/nabawi_dalam.glb --ringkas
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
from PIL import Image, ImageFont
from asetlib import Mesh, Petak, V, baca_rhino, pbr, side_frame, to_object, tris, world_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); CEPAT = '--cepat' in ARG; RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
TATA = json.load(open(os.path.join(RH, 'nabawi_tata.json'), encoding='utf8'))

# ---------------------------------------------------------------- atlas
class PetakHalus(Petak):
    """atlas yang digambar dengan ukuran lama tetapi disimpan dua kali lebih tajam (512 × 512 menjadi 1024 × 1024 titik)"""
    S = 4
    def bake(self, *a, **k):
        n, h = self.n, self.nh; self.n, self.nh = n * 2, h * 2
        try: return super().bake(*a, **k)
        finally: self.n, self.nh = n, h
class Gabung:
    """dua atlas dengan satu alamat: petak Raudhah di B, sisanya di A. Alamat petak B digeser 10 ke kanan; `pisah` mengembalikannya dan memberi bahan `raudhah`"""
    def __init__(self, a, b): self.a, self.b, self.x = a, b, a
    @property
    def at(self): return {**self.a.at, **self.b.at}
    def region(self, *r): return self.a.region(*r)
    def pen(self, n): self.x = self.b if n in self.b.at else self.a; return self.x.pen(n)
    def poly(self, *a): self.x.poly(*a)
    def line(self, *a): self.x.line(*a)
    def tulis(self, n, t, tinggi, col):
        """tulisan di tengah petak n"""
        self.pen(n); _, _, w, h = self.at[n]; x = self.x; f = ImageFont.load_default(size=tinggi * x.S); x.d[0].text(((w / 2 + x.P) * x.S, (h / 2 + x.P) * x.S), t, font=f, fill=col, anchor='mm')
    def uv(self, n):
        if n not in self.b.at: return self.a.uv(n)
        a, b, c, d = self.b.uv(n, .75); return (a + 10, b, c + 10, d)
def pisah(m):
    m.f = [('raudhah', i, [(u - 10, v) for u, v in t]) if min(u for u, _ in t) > 5 else (b, i, t) for b, i, t in m.f]; return m
A = Gabung(Petak(1024, 1536), PetakHalus(512, 512)); LG = 44; EM = ((228, 188, 88), 190, 80, LG); EM2 = ((150, 108, 44), 90, 110, LG); HJ = (22, 78, 58); MM = (246, 244, 239); GD = (226, 212, 184); GT = (196, 178, 146); HT = (60, 55, 50); BT2 = (33, 43, 70); BK = (150, 156, 158); CK = (92, 40, 28); KY = (206, 174, 148); TQ = (52, 158, 172); PL = (228, 214, 188); PLT = (196, 178, 148); KR = (238, 216, 194); MR = (128, 34, 36); BR = (34, 78, 132); PT = (247, 245, 240); KAYU = (112, 62, 34)
for n, *r in (('koper_kisi', 0, 0, 98, 98), ('koper_permata', 102, 0, 98, 98), ('koper_sisi', 0, 102, 200, 30), ('balok_ukir', 0, 136, 200, 62), ('batu_ukir', 206, 0, 200, 90), ('pita_gerigi', 206, 94, 200, 26), ('lampu_muka', 206, 124, 60, 78), ('plafon_jauh', 412, 0, 256, 256), ('dinding_kubah', 674, 0, 344, 86), ('jendela', 674, 92, 60, 100), ('panel_tiang', 740, 92, 60, 240), ('pita_jendela', 806, 92, 212, 40),
              ('dinding_atas', 806, 138, 212, 60), ('sinar_kaca', 806, 204, 80, 60), ('dinding_dalam', 512, 1026, 254, 508), ('kaca_tinggi', 772, 1026, 90, 220), ('kaca_bintang', 868, 1026, 90, 90), ('medali', 868, 1122, 90, 90), ('balok_garis', 772, 1252, 200, 40), ('kubah_kayu', 0, 1026, 508, 508), ('kapital', 0, 206, 200, 118), ('gerigi', 206, 206, 200, 26), ('friz', 206, 238, 200, 60), ('piring', 412, 262, 220, 220),
              ('belang', 0, 330, 406, 50), ('muka', 0, 386, 200, 180), ('kelopak', 546, 488, 110, 90), ('mozaik', 546, 584, 110, 60), ('pita_emas', 790, 416, 228, 28), ('kisi_ac', 790, 450, 60, 40),
              ('pita_medali', 790, 496, 228, 50), ('kisi_hijau', 674, 602, 110, 150), ('kisi_emas', 412, 622, 160, 170), ('marmer', 96, 572, 200, 200),
              ('pintu', 302, 572, 100, 190), ('sisi_mimbar', 0, 788, 260, 236), ('papan_mimbar', 302, 768, 104, 30), ('porselen', 412, 798, 90, 50), ('panel_marmer', 508, 798, 120, 50), ('jendela_bundar', 634, 758, 120, 120), ('pagar_emas', 412, 854, 130, 60), ('roset', 760, 758, 256, 256),
              ('pita', 412, 920, 340, 36)): A.region(n, *r)
for n, *r in (('kubah_lukis', 2, 2, 160, 160), ('pendentif', 166, 2, 122, 122), ('ceruk', 292, 2, 90, 210), ('kisi_kuningan', 386, 2, 120, 160), ('ubin_biru', 166, 128, 84, 84), ('kapital_lama', 254, 128, 34, 46), ('pita_bunga', 2, 464, 228, 28), ('kotak_lampu', 2, 170, 160, 36), ('arabes', 2, 216, 200, 180), ('panel_kiblat', 206, 216, 140, 170), ('atap_mihrab', 386, 166, 78, 112), ('kaca_warna', 468, 166, 40, 80), ('mushaf', 468, 250, 40, 28), ('pita_hijau', 350, 282, 160, 28), ('pita_merah', 350, 314, 160, 45), ('papan_hijau', 350, 363, 160, 35), ('sinar', 2, 400, 228, 60), ('zigzag', 234, 400, 110, 90), ('geometri', 350, 402, 110, 60), ('jam', 464, 402, 44, 44), ('pintu_kayu', 350, 466, 88, 44), ('emas_sulur', 442, 466, 66, 44), ('kisi_kotak', 254, 178, 34, 34)): A.b.region(n, *r)
SW = {'krem': (KR, 130, 0), 'marmer_muda': (MM, 65, 0), 'emas': (EM[0], 80, LG), 'gading': (GD, 140, 0), 'gading_tua': (GT, 140, 0), 'hijau_tua': ((28, 70, 50), 110, 0), 'karpet': ((40, 84, 62), 210, 0), 'papan_putih': ((240, 226, 188), 90, 40), 'putih': (PT, 140, 0), 'kayu': (KAYU, 120, 0), 'hitam': ((32, 30, 34), 60, 0), 'biru': ((40, 62, 176), 70, 0), 'batu_muda': ((206, 176, 160), 120, 0), 'hijau_daun': ((128, 150, 34), 70, 0)}
A.region('pintu_mimbar', 270, 804, 118, 214); A.x = A.b; A.b.region('pita_nabawi', 2, 496, 343, 14)
for n, *r in (('pita_kuning', 806, 314, 212, 40), ('lampu_papan', 806, 268, 212, 40), ('lentera', 640, 268, 96, 90), ('keping', 208, 388, 96, 176), ('papan_marmer', 310, 388, 96, 96), ('arkade', 310, 490, 96, 74), ('tatah_sisi', 776, 1300, 110, 200), ('kristal', 892, 1300, 60, 100), ('mangkuk', 892, 1406, 126, 60)): A.a.region(n, *r)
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
n = 'muka'; fill(n, KR, 128, 130)
for j in range(5): line(n, [(0, j * 45), (200, j * 45)], 1.6, GT, 92, 140); [line(n, [(i * 50 + (j % 2) * 25, j * 45), (i * 50 + (j % 2) * 25, j * 45 + 45)], 1.2, GT, 96, 140) for i in range(5)]
for sx in (30, 170): poli(n, bulat(sx, 34, 25), (232, 212, 190), 120, 140, 0); line(n, bulat(sx, 34, 25), 1.6, GT, 150, 140); sulur_petak(n, sx - 17, 17, sx + 17, 51, 3, 3, (206, 184, 158), 160, 140)
fill('friz', GD, 128, 140); sulur('friz', 30, 15, 25, (243, 234, 214), 180, 140, 0)
for y in (4, 56): line('friz', [(-2, y), (202, y)], 4, *EM)
fill('piring', EM[0], 100, 90, LG)
for r in (45, 76, 105): line('piring', bulat(110, 110, r, 48), 4, (240, 204, 122), 200, 70, LG)
for i in range(16): a = i * math.pi / 8; bintang('piring', 110 + math.cos(a) * 90, 110 + math.sin(a) * 90, 14, 2.6, (108, 74, 28), 50, 120, LG); bintang('piring', 110 + math.cos(a + .2) * 60, 110 + math.sin(a + .2) * 60, 10, 2.2, (108, 74, 28), 50, 120, LG)
# ubin biru bersulur putih dan merah bata, seperti ubin Utsmani
fill('kelopak', MM, 128, 70)
for j in range(2):
    for i in range(5): x = i * 22; y = j * 45; poli('kelopak', [(x + 2, y + 43), (x + 2, y + 16), (x + 11, y + 3), (x + 20, y + 16), (x + 20, y + 43)], [(176, 112, 96), (112, 142, 124), (218, 198, 156), (124, 118, 114), (226, 216, 196)][(i + 2 * j) % 5], 112, 75, 0); line('kelopak', [(x + 2, y + 43), (x + 2, y + 16), (x + 11, y + 3), (x + 20, y + 16), (x + 20, y + 43)], 1.8, *EM)
fill('mozaik', (52, 50, 52), 118, 70)
for i in range(7):
    for j in range(4): bintang('mozaik', 8 + i * 15.8, 8 + j * 15, 8, 2, [(236, 228, 208), (214, 176, 96), (170, 58, 46)][(i + j) % 3], 130, 70, pts=6)
fill('pita_emas', (188, 142, 62), 110, 95, LG); sulur('pita_emas', 14, 8, 14, (244, 210, 130), 195, 70, LG)
for y in (2, 26): line('pita_emas', [(-2, y), (230, y)], 2.4, (244, 210, 130), 200, 70, LG)
fill('kisi_ac', (62, 44, 22), 60, 140, 60); [line('kisi_ac', [(2, y), (58, y)], 2.6, *EM) for y in range(5, 40, 6)]; bingkai('kisi_ac', 2, 4, *EM)
# pita medali: hanya warna dasar, bingkai dan medali
for n, c in (('papan_mimbar', HJ),): fill(n, c, 118, 110); bingkai(n, 3, 3, *EM)
# marmer putih dengan papan merah dan medali merah berselang-seling, kosong (aslinya bertulisan). Skalanya 43 px/m mendatar dan 83 px/m tegak
fill('pita_medali', MM, 120, 65)
for i in range(4):
    x = 14.25 + i * 57; P = [(x - 15.5, 7), (x + 15.5, 7), (x + 15.5, 43), (x - 15.5, 43)]
    for g in (0, 228) if i == 0 else (0,): Pg = [(u + g, v) for u, v in P]; poli('pita_medali', Pg, (150, 48, 38), 126, 90, 0); line('pita_medali', Pg + Pg[:2], 1.6, *EM); line('pita_medali', [(x + g - 12, 12), (x + g + 12, 12), (x + g + 12, 38), (x + g - 12, 38), (x + g - 12, 12), (x + g - 11, 12)], .8, *EM); poli('pita_medali', [(x + g, 16), (x + g + 3.4, 25), (x + g, 34), (x + g - 3.4, 25)], *EM); [poli('pita_medali', [(x + g + e * 4, 25), (x + g + e * 7, 25 + f * 2), (x + g + e * 11, 25 + f * 9), (x + g + e * 6, 25 + f * 8)], *EM) for e in (-1, 1) for f in (-1, 1)]
    P = [(x + 28.5 + 7.4 * math.cos(a), 25 + 14.4 * math.sin(a)) for a in (q / 24 * math.tau for q in range(25))]; poli('pita_medali', P, (150, 48, 38), 126, 90, 0); line('pita_medali', P, 1.6, *EM); line('pita_medali', [(x + 28.5 + 4.8 * (1 - t / 15) * math.cos(t * .8), 25 + 9.4 * (1 - t / 15) * math.sin(t * .8)) for t in range(15)], 1.3, *EM)
A.tulis('papan_mimbar', 'perlu aset kaligrafi', 8, (222, 190, 120))
# kisi logam: selatan kuningan, sisi lain hijau, atas emas
for n, dasar, g, a in (('kisi_hijau', (12, 38, 28), ((38, 112, 78), 170, 100, 60), 13.75), ('kisi_emas', (26, 38, 34), EM, 13.4)):
    fill(n, dasar, 60, 130, 0); _, _, w, h = A.at[n]
    for j in range(int(h / a) + 2):
        for i in range(int(w / a) + 1): cx, cy = (i + .5) * a, (j + .5) * a; bintang(n, cx, cy, a * .56, 2, *g, k=.62)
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
n = 'roset'; fill(n, PT, 128, 140); [line(n, bulat(128, 128, r, 64), w, c, 135, 130) for r, w, c in ((122, 5, HJ), (114, 1.6, EM[0]), (74, 12, HJ), (66, 1.6, EM[0]), (82, 1.6, EM[0]), (28, 3, HJ))]
for i in range(16):
    a = i * math.pi / 8; p = lambda r, s=0.0: (128 + math.cos(a + s) * r, 128 + math.sin(a + s) * r)
    if i % 2 == 0: poli(n, [p(86), p(96, -.11), p(112), p(96, .11)], (176, 62, 52), 132, 130, 0); line(n, [p(86), p(96, -.14), p(112), p(96, .14), p(86)], 2, HJ, 135, 130); poli(n, [p(30), p(46, -.18), p(62), p(46, .18)], (56, 110, 160), 132, 130, 0)
    else: poli(n, bulat(*p(100), 6, 12), (56, 110, 160), 132, 130, 0); line(n, bulat(*p(100), 9, 12), 1.6, EM[0], 135, 130); poli(n, bulat(*p(48), 4, 10), (176, 62, 52), 132, 130, 0)
poli(n, bulat(128, 128, 24), HJ, 130, 130, 0); poli(n, titik_bintang(128, 128, 20, 8), *EM)
fill('pita', HJ, 118, 120); sulur('pita', 18, 8, 17, *EM); [line('pita', [(-2, y), (342, y)], 3, *EM) for y in (3, 33)]
# ---------------------------------------------------------------- atlas kedua: corak Raudhah, dua kali lebih tajam. Semua pola digambar sendiri mengikuti kesan gambar acuan, tanpa huruf
BRI = (38, 72, 148); TSK = (46, 138, 150); MRI = (178, 58, 48); HDN = (52, 116, 74); JG = (206, 92, 48); HM = (30, 28, 32); KRM = (246, 244, 238); BA = lambda c, h=130, r=70: (c, h, r, 0)
def daun(n, x, y, a, l, w, col, *q):
    """daun lancip sepanjang l dari (x, y) ke arah a"""
    c, s = math.cos(a), math.sin(a); poli(n, [(x + c * l * t - s * w * b, y + s * l * t + c * w * b) for t, b in ((0, 0), (.35, .5), (.7, .36), (1, 0), (.7, -.36), (.35, -.5))], col, *(q or (128, 80, 0)))
def mawar(n, x, y, r, col, inti=(214, 170, 78), k=6, a0=0.0, *q):
    """bunga berkelopak k berjari-jari r"""
    for i in range(k): a = a0 + i * math.tau / k; poli(n, bulat(x + r * .58 * math.cos(a), y + r * .58 * math.sin(a), r * .44, 10), col, *(q or (134, 80, 0)))
    poli(n, bulat(x, y, r * .3, 8), inti, *(q or (134, 80, 0)))
def tangkai(n, P, w, col): line(n, P, w, col, 128, 90)
def pilin(n, x, y, r, a, arah, w, *q):
    """sulur berpilin 1,6 putaran"""
    line(n, [(x + r * (1 - k / 26) * math.cos(a + arah * k * .4), y + r * (1 - k / 26) * math.sin(a + arah * k * .4)) for k in range(25)], w, *q)
def lengkung(p0, p1, p2, k=12): return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]) for t in (i / k for i in range(k + 1))]

# kubah kecil dari bawah (seperempat, dicerminkan): delapan bidang berbingkai hijau dan emas berisi jambangan bunga, untaian bunga, dan pita biru tua
n = 'kubah_lukis'; fill(n, KRM, 128, 150); Kq = lambda r, a: (r * math.cos(a), r * math.sin(a)); Hq = math.pi / 2; busur = lambda r, a0, a1, k=40: [Kq(r, a0 + (a1 - a0) * i / k) for i in range(k + 1)]
poli(n, busur(163, 0, Hq) + busur(147, Hq, 0), (26, 34, 58), 120, 140, 0); line(n, busur(147, 0, Hq), 1.6, *EM); line(n, busur(158, 0, Hq), .8, *EM)
for i in range(17): poli(n, titik_bintang(*Kq(153, i * Hq / 16), 2.6, 6, .5), (226, 214, 184), 128, 140, 0)
line(n, busur(134, 0, Hq), 1.2, HDN, 132, 140)
for i in range(25): a = i * Hq / 24; x, y = Kq(140 + 1.6 * (-1) ** i, a); mawar(n, x, y, 2.7, (MRI, BRI, (206, 150, 70))[i % 3], KRM, 5); x, y = Kq(140 - 1.6 * (-1) ** i, a + Hq / 48); daun(n, x, y, a + 1.57 + .5 * (-1) ** i, 4.4, 2.2, HDN)
for c in (Hq / 4, 3 * Hq / 4):
    for r0, r1, d, w, q in ((50, 129, .335, 2.2, (HDN, 132, 140)), (53, 126, .305, .9, EM), (57, 122, .27, .8, (BRI, 130, 140))): line(n, busur(r1, c - d, c + d) + busur(r0, c + d * .94, c - d * .94) + [Kq(r1, c - d), Kq(r1, c - d + .02)], w, *q)
    o = lambda r, t: Kq(r, c + t); vx, vy = o(66, 0); poli(n, [o(60, -.07), o(63, -.1), o(68, -.1), o(73, -.05), o(76, -.07), o(76, .07), o(73, .05), o(68, .1), o(63, .1), o(60, .07)], BRI, 134, 120, 0); poli(n, [o(66, -.09), o(68, -.09), o(68, .09), o(66, .09)], *EM)
    for r, t in ((108, 0), (100, .1), (100, -.1), (92, .18), (92, -.18), (112, .09), (112, -.09), (84, .12), (84, -.12)): tangkai(n, lengkung(o(76, 0), o((76 + r) / 2, t * .4), o(r, t)), .8, HDN)
    for i, (r, t, s) in enumerate(((108, 0, 6.4), (100, .1, 5.4), (100, -.1, 5.4), (92, .19, 4.6), (92, -.19, 4.6), (114, .1, 4), (114, -.1, 4), (84, .12, 4), (84, -.12, 4), (94, 0, 4.6))): mawar(n, *o(r, t), s, ((190, 62, 58), (212, 122, 120), (212, 122, 120), BRI, BRI, (206, 150, 70), (206, 150, 70), (190, 62, 58), (190, 62, 58), KRM)[i], (228, 186, 92), 6, .3)
    for i in range(9):
        for g in (-1, 1): x, y = o(80 + i * 4.4, g * (.05 + .021 * i)); daun(n, x, y, c + g * (1.1 - i * .06), 6, 2.8, (HDN, (92, 140, 84))[i % 2])
for c in (0, Hq / 2, Hq):
    tangkai(n, [Kq(58, c), Kq(126, c)], .8, HDN)
    for i in range(6): x, y = Kq(66 + i * 11, c); mawar(n, x, y, 3.2, (MRI, BRI)[i % 2], KRM, 5); [daun(n, *Kq(71 + i * 11, c), c + g * .9, 5, 2.4, HDN) for g in (-1, 1)]
poli(n, bulat(0, 0, 46, 40), *EM); poli(n, bulat(0, 0, 43.5, 40), (28, 88, 64), 126, 120, 0); line(n, bulat(0, 0, 37, 40), 1, *EM); line(n, bulat(0, 0, 14, 30), 1, *EM)
for i in range(9): a = i * Hq / 8; daun(n, *Kq(15, a), a, 20, 5.5, EM[0], 170, 90, LG); mawar(n, *Kq(40.2, a + Hq / 16), 2, KRM, MRI, 5)
# pendentif: tepi hijau berpilin, untaian bunga mengelilingi medali hijau bercincin emas (aslinya bertulisan)
n = 'pendentif'; fill(n, KRM, 128, 150); Tp = [(3, 3), (61, 119), (119, 3), (3, 3)]
line(n, Tp, 3.2, HDN, 134, 140); line(n, [(9, 7), (61, 111), (113, 7), (9, 7)], .9, *EM)
for (xa, ya), (xb, yb) in zip(Tp, Tp[1:]):
    for i in range(34): t = i / 34; daun(n, xa + (xb - xa) * t, ya + (yb - ya) * t, math.atan2(yb - ya, xb - xa) + .5, 4, 1.5, (150, 196, 150))
cx, cy = 61, 41
def bengkok(cx, cy):
    """petak pendentif melar di permukaannya. bengkok(cx, cy) memberi W(a, r): titik petak yang di ruangan berjarak r meter ke arah a dari titik (cx, cy), supaya medalinya bulat"""
    q = next(q for q in json.load(open(os.path.join(RH, 'interior_nd_kubah_lama.json'), encoding='utf8'))['lod'][0] if q['uv'] == 'plester' and max(q['p'][1::3]) < 9e4); us, vs = q['us'], q['vs']
    G = np.array(q['p'], float).reshape(len(vs), len(us), 3) / 1e4; U, Vv = np.meshgrid(np.linspace(0, 1, 241), np.linspace(0, 1, 241)); K = [np.array([np.interp(U[0], us, G[j, :, k]) for j in range(len(vs))]) for k in range(3)]
    T = np.stack([np.array([np.interp(Vv[:, 0], vs, K[k][:, i]) for i in range(241)]).T for k in range(3)], -1); X, Y = U * 122, (1 - Vv) * 122
    c = T.reshape(-1, 3)[np.argmin((X - cx) ** 2 + (Y - cy) ** 2)]; t1 = np.array([1, 0, -1]) / 2 ** .5; dekat = np.linalg.norm(T - c, axis=2) < .25; E = np.linalg.svd((T[dekat] - T[dekat].mean(0)))[2][2]; t1 -= E * (t1 @ E); t1 /= np.linalg.norm(t1); t2 = np.cross(E, t1); t2 *= np.sign(t2[1])
    A1, B1 = (T - c) @ t1, (T - c) @ t2; kanan = np.sign(np.corrcoef(A1.ravel(), X.ravel())[0, 1])
    def W(a, r): k = np.argmin((A1 * kanan - r * math.cos(a)) ** 2 + (B1 + r * math.sin(a)) ** 2); return float(X.ravel()[k]), float(Y.ravel()[k])
    return W
W = bengkok(cx, cy); cincin = lambda r, k=56: [W(i * math.tau / k, r) for i in range(k + 1)]
for i in range(16):
    a = i * math.tau / 16; x, y = W(a, .42); e = W(a, .47); f = math.hypot(e[0] - x, e[1] - y) / .05
    mawar(n, x, y, min(4.8, .062 * f), ((190, 62, 58), (212, 122, 120))[i % 2], (228, 186, 92), 6); daun(n, *W(a + .19, .43), a + .2, 5.4, 2.8, HDN)
poli(n, cincin(.36), *EM); poli(n, cincin(.33), (24, 92, 64), 126, 120, 0); line(n, cincin(.285), .7, *EM); line(n, cincin(.27), .4, (92, 150, 110), 130, 110)
for g in (-1, 1):
    pilin(n, cx + g * 40, 20, 8, 1.6 - g * 1.6, g, 1.5, (206, 140, 60), 132, 130); pilin(n, cx + g * 13, 84, 7, 1.6, -g, 1.5, BRI, 132, 130); tangkai(n, lengkung((cx + g * 34, 30), (cx + g * 30, 66), (cx + g * 6, 96)), 1.4, (206, 140, 60))
    for x, y, a in ((43, 34, 1.2), (36, 48, 1.7), (28, 64, 2), (20, 76, 2.3)): daun(n, cx + g * x, y, 1.57 + g * (a - 1.57), 8, 3.6, (HDN, BRI)[y % 4 == 0])
    mawar(n, cx + g * 47, 13, 3.6, BRI, KRM, 5)
for g in (-1, 1):
    for x, y, q in ((50, 8, 3), (39, 9, 2.6), (47, 26, 3), (38, 40, 2.6), (31, 56, 3), (23, 71, 2.6), (15, 87, 2.6), (9, 72, 2.4), (20, 78, 2.2)): mawar(n, cx + g * x, y, q, ((206, 150, 70), (190, 62, 58), BRI)[int(x) % 3], KRM, 5, .3)
    for i in range(11): x, y = 52 - i * 4.4, 13 + i * 8; daun(n, cx + g * (x - 3), y, 1.57 + g * (.9 if i % 2 else -.5), 7, 2.8, (HDN, (92, 140, 84), (206, 140, 60))[i % 3])
    for x, y, q in ((25, 5, 4), (12, 106, 3.4), (33, 72, 4)): pilin(n, cx + g * x, y + 2, q, i, g, 1.1, (206, 140, 60), 132, 130)
mawar(n, cx, 98, 5, (190, 62, 58), (228, 186, 92), 6); mawar(n, cx, 80, 4, (206, 150, 70), KRM, 5)
# lapis marmer tiang Raudhah: panel tinggi berbingkai hijau dan emas, isian batu jingga, medali biru tua, jambangan emas, dan panel bersudut potong di kakinya
n = 'ceruk'; fill(n, MM, 128, 60); urat(n, 7, (222, 221, 217)); GH = ((92, 122, 40), 150, 90)
KG, HG, CM = (222, 200, 52), (40, 62, 26), (164, 96, 62)
def bingkai2(P, w=4.6): line(n, P + P[:2], w, KG, 175, 75, 20); line(n, P + P[:2], w * .3, HG, 110, 90)      # dua garis kuning mengapit garis hijau tua
def marmer_cokelat(P):
    poli(n, P, CM, 112, 45, 0); x0, x1, y0, y1 = min(x for x, _ in P), max(x for x, _ in P), min(y for _, y in P), max(y for _, y in P); R9 = np.random.default_rng(int(y0))
    for q in range(int((y1 - y0) / 3) + 1): x, y = x0 + 2 + R9.random() * (x1 - x0 - 6), y0 + 2 + R9.random() * (y1 - y0 - 5); line(n, [(x, y), (min(x + 2 + R9.random() * 4, x1 - 1), min(y + 1 + R9.random() * 6, y1 - 1))], .8, ((190, 124, 86), (134, 72, 44), (206, 150, 110))[q % 3], 112, 45)
bingkai2([(15, 9), (75, 9), (75, 33), (67, 35), (67, 139), (75, 141), (75, 158), (15, 158), (15, 141), (23, 139), (23, 35), (15, 33)])
marmer_cokelat([(20, 25), (70, 25), (70, 30), (56, 30), (52, 27.5), (38, 27.5), (34, 30), (20, 30)]); marmer_cokelat([(20, 153), (70, 153), (70, 146), (57, 146), (52, 150), (38, 150), (33, 146), (20, 146)])
line(n, [(17, 22), (73, 22)], 2.6, KG, 175, 75, 20); line(n, [(17, 22), (73, 22)], .9, HG, 110, 90)
for y0, y1 in ((36, 84), (106, 142)): marmer_cokelat([(29, y0 + 5), (33, y0 + 1), (39, y0), (51, y0), (57, y0 + 1), (61, y0 + 5), (61, y1 - 4), (57, y1), (33, y1), (29, y1 - 4)])
OV = lambda q: [(45 + q * math.cos(i / 32 * math.tau), 95 + q * .66 * math.sin(i / 32 * math.tau)) for i in range(33)]      # petak ini dipasang memanjang 1,5 kali, jadi medalinya digambar pipih
poli(n, OV(20), MM, 128, 60, 0); line(n, OV(18.4), 4, KG, 175, 75, 20); line(n, OV(18.4), 1.2, HG, 110, 90); poli(n, OV(11.5), (176, 134, 44), 150, 60, LG); line(n, OV(11.5), .9, (110, 78, 24), 110, 90)
L9 = [(17, 208), (17, 186), (23, 178), (23, 173), (34, 168), (56, 168), (67, 173), (67, 178), (73, 186), (73, 208)]; bingkai2(L9, 4.2); poli(n, [(28, 206), (28, 188), (31, 181), (37, 176), (45, 174), (53, 176), (59, 181), (62, 188), (62, 206)], (44, 38, 34), 110, 50, 0)
# pintu pagar sisi kiblat: dua daun kuningan berkerawang rapat, lengkung berujung lancip dengan kuncup, kisi gelap di atasnya, lubang pandang, dan alas polos
n = 'kisi_kuningan'; fill(n, (30, 25, 18), 40, 140); KN = ((204, 160, 78), 190, 75, LG); KN2 = ((158, 116, 50), 130, 100, LG)
for cx in (30, 90):
    for i in range(11): line(n, [(cx - 27 + i * 5.4, 2), (cx - 27 + i * 5.4, 48)], .8, *KN2)
    for i in range(9): line(n, [(cx - 27, 3 + i * 5.4), (cx + 27, 3 + i * 5.4)], .8, *KN2)
    Q = [(cx - 27, 50), (cx - 24, 42), (cx - 17, 39), (cx - 12, 31), (cx - 6, 27), (cx, 16), (cx + 6, 27), (cx + 12, 31), (cx + 17, 39), (cx + 24, 42), (cx + 27, 50)]; poli(n, Q, (34, 28, 20), 40, 140, 0)
    for i in range(4):      # empat jalur kerawang bersulur rapat di bagian atas (aslinya bertulisan; di sini sulur)
        y = 57 + i * 10.4; line(n, [(cx - 27, y - 5), (cx + 27, y - 5)], 1, *KN); [pilin(n, cx - 24 + q * 6, y, 3.5, q * 1.3, 1 if (q + i) % 2 else -1, .95, *KN) for q in range(9)]; [daun(n, cx - 21 + q * 6, y + 3, -1.2, 5, 2, *KN) for q in range(8)]
    for i in range(7): x = cx - 18 + i * 6; pilin(n, x, 43 - (3 - abs(i - 3)) * 3.2, 3, i, 1 if i % 2 else -1, .9, *KN)
    for i in range(10):
        for j in range(5): x, y = cx - 24.5 + i * 5.45, 103 + j * 8.4; line(n, bulat(x, y, 3, 12), .95, *KN); line(n, [(x, y - 4.4), (x, y + 4.4)], .9, *KN); line(n, [(x - 2.7, y + 4.2), (x + 2.7, y + 4.2)], .8, *KN)
    line(n, Q, 1.9, *KN); poli(n, bulat(cx, 12.5, 2.4, 12), *KN); line(n, bulat(cx, 8, 2.6, 12), 1, *KN); [poli(n, bulat(cx + g * 25, 40, 2.2, 10), *KN) for g in (-1, 1)]
    for y in (50.5, 98, 144): line(n, [(cx - 28, y), (cx + 28, y)], 1.8, *KN)
    gx = cx + (9 if cx < 60 else -9); poli(n, bulat(gx, 92, 8, 28), *KN); poli(n, bulat(gx, 92, 5, 24), (14, 12, 10), 30, 160, 0); line(n, bulat(gx, 92, 6.6, 28), .7, (240, 214, 150), 210, 60, LG)
rect(n, -2, 145, 122, 162, *KN)
for x in (1.2, 58.6, 61.4, 118.8): line(n, [(x, -2), (x, 162)], 2.6, *KN)
for i in range(12): poli(n, bulat(8 + i * 9.5, 153, 1.1, 8), (240, 214, 150), 215, 60, LG)
# ubin biru-putih: mawar berkelopak, bintang kecil dan sulur yang bersambung antar ubin
n = 'ubin_biru'; fill(n, (200, 212, 220), 128, 45); UB = (52, 72, 116); UM = (98, 132, 162)
for j in range(-1, 5):
    for i in range(-1, 5):
        cx, cy = i * 21 + (j % 2) * 10.5, j * 21 + 8; poli(n, [(cx + (8.2 + .9 * math.cos(t * 9)) * math.cos(t), cy + (7.4 + .9 * math.cos(t * 9)) * math.sin(t)) for t in (q / 36 * math.tau for q in range(36))], UB, 122, 45, 0); [daun(n, cx + 3.4 * math.cos(t), cy + 3.4 * math.sin(t), t, 3.6, 1.5, (206, 220, 232), 122, 45, 0) for t in (q * math.tau / 7 for q in range(7))]; poli(n, bulat(cx, cy, 1.7, 8), UM, 122, 45, 0)
        line(n, lengkung((cx - 9.5, cy + 2), (cx, cy + 17), (cx + 9.5, cy + 2), 7), 1.5, UM, 122, 45); [daun(n, cx + g * 4.6, cy + 10.6, math.pi / 2 - g * .9, 5.6, 2.3, UM, 122, 45, 0) for g in (-1, 1)]; poli(n, bulat(cx, cy + 12.4, 1.8, 8), UB, 122, 45, 0)
for k in (0, 21, 42, 63, 84): line(n, [(0, k), (84, k)], .35, (150, 170, 188), 100, 90); line(n, [(k, 0), (k, 84)], .35, (150, 170, 188), 100, 90)
# kepala tiang: daun emas dan ikal di atas dasar merah tua
n = 'kapital_lama'; fill(n, (128, 34, 28), 110, 110); rect(n, -2, 30, 38, 48, *EM2); line(n, [(-2, 30), (38, 30)], 1.4, *EM); line(n, [(-2, 44), (38, 44)], 1.6, *EM); line(n, [(-2, 3), (38, 3)], 2, *EM)
for x in (0, 11.3, 22.7, 34): pilin(n, x, 15, 6, 0, 1 if x < 17 else -1, 1.7, *EM)
for i in range(7): daun(n, i * 5.67, 43, -1.571, 12, 4.4, *EM)
for x in (5.7, 17, 28.3): daun(n, x, 29, -1.571, 20, 5, *EM)
# untaian bunga di antara pita dinding
n = 'pita_bunga'; fill(n, (238, 241, 243), 128, 45); [line(n, [(-2, y), (230, y)], 1.6, BRI, 122, 45) for y in (2, 26)]; line(n, [(x, 14 + 5 * math.sin(x / 9.5 * math.pi)) for x in range(-2, 231, 2)], 1, HDN, 122, 45)
for i in range(25): x = i * 9.5; y = 14 - 4 * (-1) ** i; mawar(n, x, y, 4.2, (BRI, MRI, BRI, TSK)[i % 4], KRM, 6, .2, 122, 45, 0); daun(n, x + 2, 14 + 3 * (-1) ** i, .4, 6, 2.6, HDN, 122, 45, 0)
# kotak lampu di bawah balok: kaca susu berhias bunga kecil
n = 'kotak_lampu'; fill(n, (250, 248, 240), 128, 50); bingkai(n, 1.6, 1.8, *EM); line(n, [(10, 6), (150, 6), (155, 12), (155, 24), (150, 30), (10, 30), (5, 24), (5, 12), (10, 6), (12, 6)], .9, BRI, 130, 60)
for i in range(9): x = 16 + i * 16; mawar(n, x, 18, 5.4, ((190, 74, 60), BRI)[i % 2], (228, 186, 92), 8); [daun(n, x + 8, 18, a, 5, 2.2, HDN) for a in (0.7, 2.4, -.7, -2.4)] if i < 8 else None
# muka atas mihrab: tatahan marmer hitam di atas putih, sulur besar berdaun dari kedua sudut atas, tepi bergerigi (daerah tengah bawah tertutup lengkung)
n = 'arabes'; fill(n, MM, 128, 60); urat(n, 7, (226, 224, 219)); HT2 = (HM, 108, 55)
for i in range(26): rect(n, i * 8 - 2, -1, i * 8 + 2, 4, *HT2); poli(n, [(i * 8 - 2.6, 4), (i * 8, 8), (i * 8 + 2.6, 4)], *HT2, 0); rect(n, i * 8 + 2, 176, i * 8 + 6, 181, *HT2)
for j in range(23):
    for x0, g in ((0, 1), (200, -1)): poli(n, [(x0, j * 8 - 2), (x0 + g * 4, j * 8 - 2), (x0 + g * 8, j * 8), (x0 + g * 4, j * 8 + 2), (x0, j * 8 + 2)], *HT2, 0)
line(n, [(13, 13), (187, 13), (187, 167), (13, 167), (13, 13), (15, 13)], 1.6, *HT2); line(n, [(16.5, 16.5), (183.5, 16.5), (183.5, 163.5), (16.5, 163.5), (16.5, 16.5), (18, 16.5)], .8, *EM)
for g in (-1, 1):
    X = lambda v: 100 + g * v
    line(n, [(X(q[0]), q[1]) for q in lengkung((80, 100), (84, 26), (22, 24), 20)], 3, *HT2)
    for x, y, r, a, d in ((58, 32, 10, 1.9, 1), (71, 56, 10, 3.4, -1), (38, 27, 7, 1.4, -1), (76, 82, 7, 3.2, 1), (24, 34, 6, .4, 1)): pilin(n, X(x), y, r, a if g > 0 else math.pi - a, d * g, 2.7, *HT2); poli(n, bulat(X(x), y, r * .24, 10), JG, 126, 60, 0)
    for x, y, a, l in ((64, 22, -.6, 11), (78, 40, .1, 10), (80, 68, -.2, 9), (48, 42, 1.9, 12), (60, 70, 2.6, 13), (66, 90, 2.4, 10), (30, 20, 3.4, 9), (70, 30, .3, 9), (77, 96, .6, 9)): daun(n, X(x), y, a if g > 0 else math.pi - a, l, 5.4, *HT2, 0)
    for j in range(8): y = 106 + j * 7.4; rect(n, X(79) - 3.4 * (1 + j % 2), y, X(79) + 3.4 * (1 + j % 2), y + 3.7, *HT2)
    [poli(n, bulat(X(x), y, 1.9, 8), JG, 126, 60, 0) for x, y in ((50, 20), (80, 26), (82, 54), (12, 21), (68, 104))]
n = 'arabes'
for g in (-1, 1):
    X = lambda v: 100 + g * v
    for x, y, a in ((46, 24, .4), (52, 47, 2.4), (62, 62, .8), (69, 74, 2.2), (83, 34, 1.6), (82, 92, 1.5), (33, 21, 2.6), (12, 26, .2), (18, 20, 2.8), (66, 40, 1.2), (58, 56, 2.8), (74, 20, 0), (81, 19, 1.57), (47, 34, 3), (72, 98, 2)):
        for e in (0, 1): daun(n, X(x), y, (a if g > 0 else math.pi - a) + e * math.pi, 6, 4, *HT2, 0)
        poli(n, bulat(X(x), y, 1.1, 8), MM, 126, 60, 0)
    for x, y in ((64, 32), (84, 62), (84, 82), (40, 36), (28, 27), (72, 86)): mawar(n, X(x), y, 4.2, HM, JG, 5, .3, 108, 55, 0)
# lengkung mihrab: batu hitam dan putih saling mengunci bertakik bulat, berbintik jingga
n = 'sinar'; fill(n, MM, 128, 60); LB = 228 / 17
tepi_batu = lambda x: [(x + 3.4 * (1 - 4 * abs((y / 15) % 1 - .5)), y) for y in [-2 + t * 1.25 for t in range(53)]]      # batu lengkung saling mengunci dengan gigi bersudut
for i in range(0, 17, 2): poli(n, tepi_batu(i * LB) + tepi_batu((i + 1) * LB)[::-1], *HT2, 0)
for i in range(17): [poli(n, [(x, y - 2.2), (x + 1.7, y), (x, y + 2.2), (x - 1.7, y)], JG if i % 2 else (236, 232, 222), 126, 60, 0) for x, y in (((i + .5) * LB, 15), ((i + .5) * LB, 45))]
[line(n, [(0, y), (228, y)], 2, *HT2) for y in (1, 59)]
# setengah kubah ceruk: zigzag marmer hitam-putih yang makin rapat
n = 'zigzag'; fill(n, PT, 128, 60)
for j in range(0, 14, 2): P = [(i * 5.5, j * 6.6 + (3.6 if i % 2 else -2.8)) for i in range(21)]; poli(n, P + [(x, y + 6.6) for x, y in P[::-1]], *HT2, 0)
# dinding ceruk: mosaik marmer bintang delapan berwarna krem dan cokelat muda
n = 'geometri'; fill(n, (214, 200, 176), 124, 60)
for i in range(7):
    for j in range(4):
        cx, cy = 9 + i * 18.3, 7.5 + j * 15; poli(n, titik_bintang(cx, cy, 7.4, 8, .72), (238, 232, 218), 130, 55, 0); line(n, titik_bintang(cx, cy, 7.4, 8, .72), .7, (120, 92, 70), 118, 70); poli(n, titik_bintang(cx, cy, 3.8, 8, .6), (112, 60, 48) if (i + j) % 2 else (62, 74, 66), 126, 60, 0); poli(n, bulat(cx + 9.15, cy + 7.5, 2.8, 8), (92, 76, 66), 122, 60, 0); poli(n, bulat(cx + 9.15, cy, 1.5, 4), (150, 108, 76), 122, 60, 0)
# alas dinding kiblat: dua panel ubin bersulur bunga, berbingkai biru dan hijau berselang, dengan panel marmer berbingkai emas di bawahnya
n = 'panel_kiblat'; fill(n, MM, 128, 60); urat(n, 8, (224, 222, 216))
for k, tepi in ((35, (26, 40, 92)), (105, (24, 62, 38))):
    line(n, [(k - 32.5, 0), (k - 32.5, 170)], .8, (206, 202, 192), 96, 90); rect(n, k - 26, 8, k + 26, 132, tepi, 122, 45); rect(n, k - 22.6, 11.4, k + 22.6, 128.6, (232, 235, 230), 118, 40)
    TK, B1, B2_, MB, DK = (108, 128, 118), (64, 86, 156), (112, 136, 184), (158, 92, 76), (88, 124, 104)
    for g, f in ((-1, 0), (1, 11)):
        line(n, [(k + g * 11.3 + 6 * math.sin((y + f) / 15 * math.pi), y) for y in [12 + t * 1.5 for t in range(78)]], .8, TK, 122, 45)
        for q in range(8):
            y = 18 + q * 14.6 + (3 if g > 0 else 0); e = 1 if (q + (g > 0)) % 2 else -1; x = k + g * 11.3 + e * 2.5; c = (B1, B2_, B1, B2_)[(q + (g > 0)) % 4]; y = min(y, 124)
            mawar(n, x, y, (5, 4)[q % 2], c, (232, 226, 206), 7, q, 124, 45, 0); [daun(n, x + 4.6 * math.cos(a), y + 4.6 * math.sin(a), a, 3, 1.5, B1 if c == B2_ else B2_, 124, 45, 0) for a in (-.6, -1.57, -2.5)]
            X, Y_ = k + g * 11.3 - e * 6, y + 6.5
            if Y_ < 125: line(n, lengkung((x, y + 3), (X + e * 3, Y_ - 4), (X, Y_), 5), .7, TK, 122, 45); [daun(n, X, Y_, a, 4.6, 2, MB, 124, 45, 0) for a in (-1.1, -1.57, -2.04)]
            for a in (.3, 2.6, 4.2): daun(n, x + e * 5 + 1.5 * math.cos(a), min(y + 8 + 1.5 * math.sin(a), 124), a, 5, 1.8, DK, 122, 45, 0)
    [line(n, [(k - 22.6, 11.4 + q * 23.4), (k + 22.6, 11.4 + q * 23.4)], .5, (186, 190, 184), 104, 80) for q in range(1, 5)]; line(n, [(k, 11.4), (k, 128.6)], .5, (186, 190, 184), 104, 80)
    P = [(k - 24, 141), (k + 24, 141), (k + 24, 164), (k - 24, 164)]; poli(n, P, (236, 235, 230), 122, 50, 0); line(n, P + P[:2], 1.8, *EM)
# separuh muka atap Mihrab Nabawi (tengahnya di kiri): merah tua bersulur emas dengan medali biru tua (aslinya bertulisan)
n = 'atap_mihrab'; fill(n, (122, 30, 30), 118, 110); line(n, [(80, 112), (0, -2)], 4, *EM); line(n, [(-2, 109), (80, 109)], 4, *EM); line(n, [(70, 103), (0, 6)], .9, *EM)
poli(n, bulat(0, 63, 31, 48), *EM); poli(n, bulat(0, 63, 28, 48), (26, 42, 104), 122, 110, 0); line(n, bulat(0, 63, 25, 48), .8, *EM)
for x, y, r, a, d in ((44, 97, 7, 0, 1), (57, 100, 4.6, 3, -1), (33, 99, 4.4, 2, -1), (37, 78, 4.6, 1, 1), (10, 23, 4, 0, 1)): pilin(n, x, y, r, a, d, 1.3, *EM); [daun(n, x + r * math.cos(q), y + r * math.sin(q), q, 5, 2.4, *EM) for q in (.5, 2.4, 4.2)]
# jendela berkaca warna: kisi timah dengan bunga kaca merah, biru, hijau dan kuning
n = 'kaca_warna'; fill(n, (62, 132, 112), 128, 40); KC = ((198, 66, 90), (54, 104, 186), (232, 190, 90), (120, 190, 214))
for cy, R in ((22, 17), (60, 14)):
    for ring, (r0, lebar, kel) in enumerate(((R, 6.6, 12), (R * .68, 5.4, 10), (R * .4, 4, 8))):
        for i in range(kel): a = (i + ring * .5) * math.tau / kel; daun(n, 20 + 2 * math.cos(a), cy + 2 * math.sin(a), a, r0 - 1, lebar, KC[(i + ring) % 4 if ring else i % 2], 128, 40, 0)
    poli(n, bulat(20, cy, 2.6, 12), (250, 236, 170), 128, 40, 0); line(n, bulat(20, cy, R + .8, 28), .7, (74, 62, 44), 90, 120)
for x, y in ((4, 42), (36, 42), (20, 41.5), (4, 76), (36, 76), (12, 41), (28, 41), (20, 77)): mawar(n, x, y, 3.2, KC[(x + y) % 4 if x != 20 else 2], (250, 240, 200), 6, .5, 128, 40, 0)
[line(n, [(x, 0), (x, 80)], .8, (74, 62, 44), 90, 120) for x in (.4, 20, 39.6)]; [line(n, [(0, y), (40, y)], .8, (74, 62, 44), 90, 120) for y in (.4, 41, 79.6)]
# kisi lengkung di atas pagar kamar makam: batang bersilang tegak lurus dengan buku-buku, lubangnya persegi
n = 'kisi_kotak'; fill(n, (26, 20, 14), 40, 150)
for i in range(6):
    q = 2.83 + i * 5.667; line(n, [(q, -2), (q, 36)], 1.7, (150, 104, 48), 170, 90, LG); line(n, [(-2, q), (36, q)], 1.7, (150, 104, 48), 170, 90, LG)
for i in range(6):
    for j in range(6): x, y = 2.83 + i * 5.667, 2.83 + j * 5.667; poli(n, bulat(x, y, 1.75, 8), (206, 160, 86), 205, 80, LG)
# tumpukan mushaf: punggung hijau muda bergaris emas, tanpa tulisan
n = 'mushaf'; fill(n, (70, 84, 72), 60, 170)
for i in range(2):
    for j in range(4): x, y = .6 + i * 20, .6 + j * 7; rect(n, x, y, x + 18.8, y + 5.8, ((150, 174, 152), (136, 164, 142))[(i + j) % 2], 150, 130); rect(n, x, y + 4.6, x + 18.8, y + 5.8, (232, 226, 208), 130, 170); line(n, [(x + 2.4, y + .6), (x + 2.4, y + 4.4)], .6, *EM); line(n, [(x + 16.4, y + .6), (x + 16.4, y + 4.4)], .6, *EM)
# pita dan papan dinding. Yang aslinya bertulisan hanya diberi warna dasar, bingkai, dan tanda
for n, c in (('pita_hijau', (24, 124, 74)), ('pita_merah', (150, 44, 34)), ('papan_hijau', (16, 78, 54))):
    fill(n, c, 118, 110); _, _, w, h = A.at[n]; line(n, [(-2, 1.4), (w + 2, 1.4)], 1.8, *EM); line(n, [(-2, h - 1.4), (w + 2, h - 1.4)], 1.8, *EM); A.tulis(n, 'perlu aset kaligrafi', 6, (222, 190, 120))
    for x in (13, w - 13): poli(n, [(x - 8, h / 2), (x, h / 2 - 7), (x + 8, h / 2), (x, h / 2 + 7)], *EM); poli(n, [(x - 5.6, h / 2), (x, h / 2 - 4.9), (x + 5.6, h / 2), (x, h / 2 + 4.9)], c, 118, 110, 0); mawar(n, x, h / 2, 3, EM[0], c, 6, 0, 180, 80, LG)
bingkai('papan_hijau', 1.4, 1.8, *EM)
# pita kuning mihrab: emas terang bersulur daun hijau tua yang rapat (aslinya kaligrafi; di sini ornamen tanpa huruf)
n = 'pita_kuning'; fill(n, (226, 188, 62), 150, 90, 30); HT3 = ((34, 58, 30), 110, 100, 0)
for i in range(14): x = 4 + i * 15.14; pilin(n, x, 20, 8.6, i * .9, 1 if i % 2 else -1, 2, *HT3); [daun(n, x + 7.5, 20, a, 9, 4, *HT3) for a in (1.2, -1.2, 2.3, -2.3)]; [daun(n, x, y, a, 7, 3.2, *HT3) for y, a in ((7, .4), (33, -.4), (8, 2.7), (32, -2.7))]
for y in (1.2, 38.8): line(n, [(-2, y), (214, y)], 2.4, *HT3)
# papan lampu di balok: kaca susu putih, deret permata jingga, bidang tengahnya bertepi biru dan kosong (aslinya bertulisan)
n = 'lampu_papan'; fill(n, (252, 250, 244), 128, 50)
for g in (0, 1):
    for i in range(4): x = (12 + i * 17) if g == 0 else 200 - i * 17; poli(n, titik_bintang(x, 20, 7, 6, .62), (222, 128, 74), 128, 50, 0); poli(n, bulat(x, 20, 2, 8), KRM, 128, 50, 0); [poli(n, [(x + 8.5 - 2.4, y), (x + 8.5, y - 4), (x + 8.5 + 2.4, y), (x + 8.5, y + 4)], (120, 132, 190), 128, 50, 0) for y in (13, 27)]
line(n, [(84, 10), (128, 10), (134, 20), (128, 30), (84, 30), (78, 20), (84, 10), (86, 10)], 1.6, (44, 82, 180), 128, 50); [line(n, [(-2, y), (214, y)], 1.4, (222, 196, 140), 128, 50) for y in (2, 38)]
# lentera porselen: tabung putih susu, pita permata jingga dan hiasan biru, alas biru
n = 'lentera'; fill(n, (252, 250, 245), 128, 50); [line(n, [(-2, y), (102, y)], w, BRI, 128, 50) for y, w in ((6, 2.4), (11, .9), (62, .9), (80, 1.6))]
for i in range(5):
    x = 9.6 + i * 19.2; [poli(n, titik_bintang(x, y, 5.4, 6, .6), (222, 128, 74), 128, 50, 0) for y in (54, 71)]; mawar(n, x + 10, 32, 7, BRI, KRM, 6, .3); pilin(n, x, 30, 6, i, 1 if i % 2 else -1, 1.5, BRI, 128, 50); daun(n, x, 42, -.6, 9, 3, BRI); daun(n, x + 10, 18, .3, 8, 2.6, BRI)
rect(n, -2, 84, 102, 92, (40, 58, 168), 128, 50)
# mangkuk porselen lampu gantung: kelopak biru di bibirnya dan medali biru-merah
n = 'mangkuk'; fill(n, (252, 250, 245), 128, 50); [line(n, [(-2, y), (128, y)], w, BRI, 128, 50) for y, w in ((3, 1.6), (17, .9), (57, 1.2))]
for i in range(18): daun(n, 3.5 + i * 7, 15, -1.571, 10, 4.6, BRI)
for i in range(6): x = 10.5 + i * 21; poli(n, bulat(x, 34, 8, 20), (44, 82, 180) if i % 2 == 0 else (196, 62, 50), 128, 50, 0) if i % 2 == 0 else poli(n, [(x - 5, 34), (x, 25), (x + 5, 34), (x, 43)], (196, 62, 50), 128, 50, 0); i % 2 == 0 and mawar(n, x, 34, 6, KRM, (44, 82, 180), 6)
for i in range(12): mawar(n, 5 + i * 10.5, 50, 2.6, (BRI, MRI)[i % 2], KRM, 5)
# tabung kaca kristal: bilah kelabu kebiruan berkilau
n = 'kristal'; fill(n, (150, 168, 178), 128, 40)
for i in range(15): rect(n, i * 4, -2, i * 4 + 2, 102, ((196, 212, 220), (116, 134, 146), (226, 236, 240))[i % 3], 128 + 20 * (i % 3), 30)
for y in (25, 50, 75): line(n, [(-2, y), (62, y)], 1, (98, 112, 122), 90, 60)
# empat keping di kiri kanan Mihrab Utsmani di atas ubin bunga biru: bujur sangkar berjalin emas, kubah lancip, bundar, dan papan besar. Aslinya bertulisan; di sini ornamen
n = 'keping'; fill(n, (222, 234, 240), 128, 50); CKT = (134, 44, 34); [mawar(n, (q * 12 + (q // 8) * 5) % 96, 3 + (q // 8) * 8, 2.6, (BRI, TSK, (96, 122, 186))[q % 3], KRM, 5, q) for q in range(184)]
KP = lambda k, P: [(48 * k + x * 104.3, y * 144.8) for x, y in P]; KB = lambda k, cy, r, q=28: KP(k, [(.23 + r * math.cos(i / q * math.tau), cy + r * math.sin(i / q * math.tau)) for i in range(q)]); KR4 = lambda k, x0, y0, x1, y1: KP(k, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
def keping(P, w=1.6, c=CKT): poli(n, P, c, 122, 90, 0); line(n, P + P[:2], w, *EM)
keping(KR4(0, .05, .12, .41, .5), 1.6, (128, 84, 34)); [line(n, KP(0, [(.09 + i * .047, .16), (.09 + i * .047, .46)]), 1.5, *EM) for i in range(7)]; [line(n, KP(0, [(.09 + (i % 3) * .05, .16 + i * .05), (.37 - (i % 2) * .09, .16 + i * .05)]), 1.5, *EM) for i in range(7)]
for k, y0, y1 in ((0, .64, 1.16), (1, .05, .5)): poli(n, KR4(k, .05, y0, .41, y1), (40, 104, 78), 124, 90); line(n, KR4(k, .05, y0, .41, y1) + KR4(k, .05, y0, .41, y1)[:2], .9, *EM)
keping(KP(0, [(.23, .68), (.33, .8), (.385, .96), (.37, 1.11), (.09, 1.11), (.075, .96), (.13, .8)])); keping(KB(1, .275, .17)); [pilin(n, *KP(k, [(x, y)])[0], r_, a_, g, 1.2, *EM) for k, x, y, r_, a_, g in ((0, .23, .96, 6, 0, 1), (0, .16, 1.05, 4, 1, -1), (0, .3, 1.05, 4, 2, 1), (1, .23, .275, 7.5, 0, 1), (1, .15, .3, 4, 2, -1), (1, .31, .25, 4, 4, 1))]
keping(KR4(1, .03, .6, .43, 1.18)); [(pilin(n, *KP(1, [(.085 + q * .07, .675 + j * .145)])[0], 4, q + j, 1 if (q + j) % 2 else -1, 1.1, *EM), daun(n, *KP(1, [(.115 + q * .07, .66 + j * .145)])[0], .8, 6, 2, *EM)) for q in range(5) for j in range(4)]; [line(n, KP(1, [(.03, y), (.43, y)]), .8, *EM) for y in (.745, .89, 1.035)]
# lempeng marmer tegak dinding ceruk, sambungannya terlihat
n = 'papan_marmer'; fill(n, (232, 231, 227), 128, 55); urat(n, 9, (208, 207, 203)); [line(n, [(x, -2), (x, 98)], 1, (150, 148, 142), 84, 100) for x in range(0, 97, 12)]; line(n, [(-2, 50), (98, 50)], 1, (150, 148, 142), 84, 100)
# alas ceruk Mihrab Nabawi: lima lempeng marmer berurat kelabu di antara tiang kecil, lengkung lancip di atasnya
n = 'arkade'; fill(n, (150, 140, 122), 120, 90); [line(n, [(x, -2), (x, 76)], .5, (112, 102, 88), 96, 110) for x in range(0, 97, 4)]; [line(n, [(-2, y), (98, y)], .5, (112, 102, 88), 96, 110) for y in range(0, 75, 4)]
for i in range(5):
    x = 9.6 + i * 19.2; P = [(x - 6, 72), (x - 6, 20), (x - 4, 13), (x, 8), (x + 4, 13), (x + 6, 20), (x + 6, 72)]; poli(n, P, ((178, 168, 156), (128, 116, 104))[i % 2], 130, 60, 0); [line(n, [(x - 5, 26 + q * 9), (x + 5, 20 + q * 9 + (i % 3))], 1.4, ((96, 84, 76), (206, 198, 188))[q % 2], 130, 60) for q in range(5)]; line(n, P, 1.4, (226, 214, 186), 160, 60); rect(n, x + 8, 16, x + 11, 74, (214, 204, 184), 170, 60)
rect(n, -2, -2, 98, 5, (44, 66, 54), 130, 80); [poli(n, bulat(4 + i * 8, 2, 1.8, 8), (214, 190, 120), 140, 80, 0) for i in range(12)]
# panel tatahan di sisi badan mihrab: dua bingkai hitam sempit mengapit panel berjalin
n = 'tatah_sisi'; fill(n, MM, 128, 60); urat(n, 6, (222, 220, 215)); HZ = (HM, 108, 55)
for x0, x1 in ((6, 26), (84, 104), (32, 78)): line(n, [(x0, 10), (x1, 10), (x1, 190), (x0, 190), (x0, 10), (x0 + 3, 10)], 3.4, *HZ)
line(n, [(37, 15), (73, 15), (73, 185), (37, 185), (37, 15), (39, 15)], 1.2, *HZ)
for i in range(7): y = 29 + i * 23.5; line(n, [(55, y - 11.7), (70, y), (55, y + 11.7), (40, y), (55, y - 11.7), (57, y - 10)], 2, *HZ); line(n, bulat(55, y, 6, 20), 1.8, *HZ); poli(n, bulat(55, y, 2.4, 10), JG, 126, 60, 0); [pilin(n, 55 + g * 12, y + 11.7, 4.4, 0, g, 1.5, *HZ) for g in (-1, 1)]
# jam dinding
n = 'jam'; fill(n, (40, 34, 30), 90, 120); poli(n, bulat(22, 22, 19, 40), (244, 243, 238), 120, 60, 0)
for i in range(12): a = i * math.pi / 6; line(n, [(22 + 15.5 * math.cos(a), 22 + 15.5 * math.sin(a)), (22 + 17.8 * math.cos(a), 22 + 17.8 * math.sin(a))], 1.4 if i % 3 == 0 else .7, (30, 28, 28), 118, 90)
line(n, [(22, 22), (13, 17)], 1.7, (24, 22, 22), 140, 90); line(n, [(22, 22), (33, 13.5)], 1.2, (24, 22, 22), 140, 90); poli(n, bulat(22, 22, 1.5, 10), (24, 22, 22), 140, 90, 0)
# pintu kayu, direbahkan: panjang petak = tinggi pintu
n = 'pintu_kayu'; fill(n, (142, 78, 30), 128, 120)
for i in range(12): line(n, [(-2, 1.5 + i * 3.8), (90, 1.5 + i * 3.8 + (-1) ** i)], .5, ((120, 62, 24), (164, 96, 42))[i % 2], 124, 130)
for x0, x1 in ((6, 36), (42, 74)): P = [(x0, 6), (x1, 6), (x1, 38), (x0, 38)]; poli(n, P, (156, 88, 36), 150, 110, 0); line(n, P + P[:2], 1.6, (92, 46, 18), 90, 130); Q = [(x0 + 4, 10), (x1 - 4, 10), (x1 - 4, 34), (x0 + 4, 34)]; line(n, Q + Q[:2], .8, (104, 54, 22), 110, 130)
poli(n, bulat(39, 40, 1.4, 10), *EM)
# kubah ceruk Mihrab Nabawi: sulur emas timbul di atas dasar hijau tua (aslinya bertulisan; di sini tanpa huruf)
n = 'emas_sulur'; fill(n, (142, 104, 38), 96, 110)
for i in range(-1, 5):
    for j in range(-1, 4):
        x, y = i * 16.5 + (j % 2) * 8.25, j * 14.6 + 7; pilin(n, x, y, 5.4, i + j, 1 if (i + j) % 2 else -1, 2.0, *EM); mawar(n, x + 8.25, y, 2.6, EM[0], (120, 84, 30), 6, 0, 190, 80, LG)
        for a in (.7, 2.4, 3.9, 5.5): daun(n, x + 5 * math.cos(a), y + 5 * math.sin(a), a, 5.4, 2.6, EM[0], 190, 80, LG)
# pita Mihrab Nabawi: bidang memanjang yang kosong (aslinya bertulisan) berselang dengan mawar dan sulur emas timbul
n = 'pita_nabawi'; fill(n, EM2[0], 120, 95, LG); [line(n, [(-2, y), (346, y)], 1.2, *EM) for y in (1, 13)]      # gambarnya direnggangkan 2,2 kali ke samping, karena petaknya dipasang memanjang
for i in range(4):
    x = 42.9 + i * 85.75; P = [(x - 31, 7), (x - 26, 3), (x + 26, 3), (x + 31, 7), (x + 26, 11), (x - 26, 11)]; poli(n, P, (18, 74, 54), 90, 110, 0); line(n, P + P[:2], 1, (232, 192, 108), 215, 70, LG)
    X = x + 42.9; el = lambda r, q=12: [(X + 2.2 * r * math.cos(k * math.tau / q), 7 + r * math.sin(k * math.tau / q)) for k in range(q + 1)]
    for q in range(6): poli(n, [(X + 2.2 * (2.3 * math.cos(q * math.pi / 3) + .95 * u), 7 + 2.3 * math.sin(q * math.pi / 3) + .95 * v) for u, v in bulat(0, 0, 1, 8)], (232, 192, 108), 210, 75, LG)
    poli(n, el(1), (120, 40, 30), 200, 90, 0)
    for g in (-1, 1): line(n, [(X + g * (9.5 - 2.2 * 1.9 * (1 - k / 12) * math.cos(k * .6)), 7 + 2.6 * (1 - k / 12) * math.sin(k * .6)) for k in range(10)], .8, (232, 192, 108), 210, 75, LG)
# sela tatahan muka mihrab diisi sampai rapat: tempat kosong dicari di gambarnya, lalu diberi daun, kuncup dan titik yang makin kecil
def isi_sela(n, boleh, ukuran, jarak):
    S = A.b.S; L = A.b.lembar[n][0][0]; g = np.asarray(L.convert('L'), float); isi = g < 185; hh, ww = isi.shape; C = np.pad(isi.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0))); k = 0
    def kosong(x, y, r):
        x0, x1, y0, y1 = (int(round((q + A.b.P) * S)) for q in (x - r, x + r, y - r, y + r)); return x0 >= 0 and y0 >= 0 and x1 < ww and y1 < hh and C[y1, x1] - C[y0, x1] - C[y1, x0] + C[y0, x0] == 0
    for r in ukuran:
        ada = []
        for j in range(int(180 / (r * .5))):
            for i in range(int(100 / (r * .5)) + 1):
                x, y = i * r * .5, j * r * .5
                if not boleh(x, y) or not kosong(100 + x, y, r + jarak) or any((x - a) ** 2 + (y - b) ** 2 < (2 * r + jarak) ** 2 for a, b in ada) or 0 < x < r + jarak: continue
                ada.append((x, y)); a = (i * 1.7 + j * .9) % math.tau
                for s in ((-1, 1) if x else (1,)):
                    X, b = 100 + s * x, a if s > 0 else math.pi - a
                    if r > 2.6: [daun(n, X, y, b + e * math.tau / 3, r, r * .75, *HT2, 0) for e in range(3)]; poli(n, bulat(X, y, r * .26, 8), JG, 126, 60, 0)
                    elif r > 1.4: daun(n, X - r * math.cos(b), y - r * math.sin(b), b, 2 * r, r * 1.1, *HT2, 0)
                    else: poli(n, bulat(X, y, r * .8, 7), *((JG, 126, 60) if (i + j) % 3 == 0 else HT2), 0)
        k += len(ada); g = np.asarray(L.convert('L'), float); C = np.pad((g < 185).astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    return k
print('SELA', isi_sela('arabes', lambda x, y: x < 82 and 18 < y < 160 and (x / 90) ** 2 + ((180 - y) / 152) ** 2 > 1.0, (3.4, 2.4, 1.7, 1.0), .55))
n = 'sinar'      # batu lengkungnya: lonjong putih bertitik jingga di batu hitam, belah ketupat hitam di batu putih
for i in range(25):
    x = (i + .5) * 228 / 25
    for y in (15, 29, 45): P = [(x - 1.5, y), (x, y - 4.2), (x + 1.5, y), (x, y + 4.2)]; poli(n, P, MM if i % 2 == 0 else HM, 126, 58, 0); poli(n, bulat(x, y, .7, 7), JG, 126, 60, 0)
# kotak lampu di bawah balok: kaca susu dengan bidang kosong berbingkai hijau (aslinya bertulisan) di antara bunga
n = 'kotak_lampu'; fill(n, (250, 248, 240), 128, 50); bingkai(n, 1.6, 1.8, *EM); _, _, w, h = A.at[n]
for i in range(3):
    x = w * (i + .5) / 3; P = [(x - 17, h / 2), (x - 13, h / 2 - 9), (x + 13, h / 2 - 9), (x + 17, h / 2), (x + 13, h / 2 + 9), (x - 13, h / 2 + 9)]; poli(n, P, (252, 251, 246), 122, 45, 0); line(n, P + P[:2], 1.5, (34, 104, 70), 134, 60); line(n, P + P[:2], .5, *EM)
for i in range(4):
    x = min(w - 8, max(8, w * i / 3)); mawar(n, x, h / 2, 4.4, ((190, 74, 60), BRI)[i % 2], (228, 186, 92), 8); [daun(n, x, h / 2 + g * 4.4, g * 1.57, 7, 3, HDN) for g in (-1, 1)]
# daun pintu mimbar: jalinan bintang dua belas dari bilah kayu timbul, isian kuningan, papan kecil di atas dan bawahnya
n = 'pintu_mimbar'; fill(n, (74, 38, 20), 96, 115); KY1, KY2 = ((150, 92, 48), 200, 95), ((108, 60, 32), 150, 105)
for x0 in (3, 61):
    x1 = x0 + 54; cx = x0 + 27
    for y0, y1 in ((4, 34), (180, 210)):
        rect(n, x0 + 3, y0, x1 - 3, y1, *KY2); line(n, [(x0 + 3, y0), (x1 - 3, y0), (x1 - 3, y1), (x0 + 3, y1), (x0 + 3, y0), (x0 + 5, y0)], 1.6, *EM)
        for g in (-1, 1): pilin(n, cx + g * 11, (y0 + y1) / 2, 8, 0 if g > 0 else math.pi, g, 1.4, *EM); daun(n, cx + g * 3, (y0 + y1) / 2, 0 if g > 0 else math.pi, 9, 4.5, *EM)
        mawar(n, cx, (y0 + y1) / 2, 4, EM[0], (120, 84, 30), 8, 0, 205, 75, LG)
    for q in range(3):
        cy = 60 + q * 47; k = 12; T = [q2 * math.tau / k for q2 in range(k)]; dlm = lambda x, y: (min(x1 - 2, max(x0 + 2, x)), min(cy + 23.5, max(cy - 23.5, y)))
        for t in T:
            c, d = math.cos(t), math.sin(t); poli(n, [(cx + 6 * c, cy + 6 * d), (cx + 10 * math.cos(t + .2), cy + 10 * math.sin(t + .2)), (cx + 16 * c, cy + 16 * d), (cx + 10 * math.cos(t - .2), cy + 10 * math.sin(t - .2))], *EM)
            for g in (.262, -.262): line(n, [dlm(cx + 9 * math.cos(t), cy + 9 * math.sin(t)), dlm(cx + 18 * math.cos(t + g), cy + 18 * math.sin(t + g)), dlm(cx + 34 * math.cos(t + g * .2), cy + 34 * math.sin(t + g * .2))], 1.7, *KY1)
        line(n, bulat(cx, cy, 18.2, 24), 1.5, *KY1); poli(n, titik_bintang(cx, cy, 7, 12, .62), *EM); poli(n, bulat(cx, cy, 2, 10), (96, 60, 24), 235, 90, 0)
        for sx in (-1, 1):
            for sy in (-1, 1): bintang(n, cx + sx * 21.5, cy + sy * 19, 4.2, 1.2, *KY1, pts=6); poli(n, titik_bintang(cx + sx * 21.5, cy + sy * 19, 2.6, 6), *EM)
        line(n, [(x0 + 2, cy + 23.5), (x1 - 2, cy + 23.5)], 1.2, *KY1)
    line(n, [(x0, 1), (x1, 1), (x1, 213), (x0, 213), (x0, 1), (x0 + 2, 1)], 2, *KY1); line(n, [(x0 + 1, 37), (x1 - 1, 37)], 1.6, *EM); line(n, [(x0 + 1, 177), (x1 - 1, 177)], 1.6, *EM)
line(n, [(59, 0), (59, 214)], 3, *EM)
# sisi mimbar: segitiga kerawang bintang enam yang rapat, dengan medali lonjong bertatah bintang dan bingkai ganda
# sisi mimbar: kerawang emas kehijauan di atas kaca buram, medali lonjong bersulur, tiga panel kerawang dan satu segitiga hijau di bawahnya
n = 'sisi_mimbar'; fill(n, MM, 128, 75); urat(n, 9, (224, 221, 214)); A0, B0, C0 = (8, 10), (8, 174), (252, 174); KB3, GR3 = (146, 136, 96), ((206, 180, 92), 170, 85, 20); poli(n, [A0, B0, C0], KB3, 96, 70, 0); dalam3 = lambda x, y, d=5: x > 8 + d and y < 174 - d and (y - 10) / 164 > (x - 8) / 244 + d / 100
for j in range(17):
    for i in range(26):
        cx, cy = 13 + i * 9.6 + (j % 2) * 4.8, 169 - j * 8.3
        if dalam3(cx, cy): line(n, [(cx + 4.8 * math.cos(q * math.pi / 3 + math.pi / 6), cy + 4.8 * math.sin(q * math.pi / 3 + math.pi / 6)) for q in range(8)], 1, *GR3); [line(n, [(cx, cy), (cx + 4.8 * math.cos(q * math.tau / 3 + .5), cy + 4.8 * math.sin(q * math.tau / 3 + .5))], .7, *GR3) for q in range(3)]
line(n, [A0, B0, C0, A0, B0], 5, *EM); line(n, [(15, 27), (15, 167), (224, 167), (15, 27), (15, 40)], 1.2, *EM); line(n, [(60, 48), (60, 172)], 2, *EM)
lonjong = lambda r, k=1.18: [(100 + r * math.cos(t * math.tau / 40), 126 + r * k * math.sin(t * math.tau / 40)) for t in range(41)]
poli(n, lonjong(33), (112, 102, 62), 90, 80, 0); line(n, lonjong(33), 3, *EM); line(n, lonjong(28.5), 1, *EM)
for r_, q_, g_ in ((21, 12, 6.2), (10.5, 6, 5)):
    for i in range(q_): a = i * math.tau / q_; pilin(n, 100 + r_ * math.cos(a), 126 + r_ * 1.18 * math.sin(a), g_, a, 1 if i % 2 else -1, 1.2, *GR3); daun(n, 100 + r_ * .8 * math.cos(a + .25), 126 + r_ * .95 * math.sin(a + .25), a, 7, 2.6, GR3[0], 170, 85, 20)
mawar(n, 100, 126, 5, GR3[0], (90, 78, 36), 8, 0, 180, 80, 20)
for k in range(3):
    x0 = 10 + k * 50; rect(n, x0, 182, x0 + 45, 230, (134, 130, 112), 84, 70); [(pilin(n, x0 + 7.5 + q * 10, 188.5 + w * 10.5, 4.6, q + w, 1 if (q + w) % 2 else -1, 1.2, *GR3), daun(n, x0 + 12.5 + q * 10, 193.5 + w * 10.5, .8, 5.5, 2, GR3[0], 170, 85, 20)) for q in range(4) for w in range(4)]; line(n, [(x0, 182), (x0 + 45, 182), (x0 + 45, 230), (x0, 230), (x0, 182), (x0 + 2, 182)], 3, *EM)
T3 = [(166, 184), (250, 228), (166, 228)]; poli(n, T3, (20, 74, 50), 96, 90, 0); line(n, T3 + T3[:2], 3, *EM); [pilin(n, x, y, r_, a, g, 1.4, *GR3) for x, y, r_, a, g in ((178, 214, 7, 0, 1), (196, 217, 6, 2, -1), (213, 220, 4.6, 1, 1), (175, 198, 4.6, 3, -1))]
atlas, atlas_r = A.a.bake(OUT, 'atlas_nabawi_dalam', 2.0), A.b.bake(OUT, 'atlas_raudhah', 1.6)
for q in (atlas, atlas_r): g = Image.open(q['orm']); g.resize((g.width // 2, g.height // 2), Image.LANCZOS).save(q['orm'])      # peta kasar dan logam cukup setengah ukuran
if '--atlas' in ARG: sys.exit(0)
M = {'dalam': pbr('dalam', atlas), 'raudhah': pbr('raudhah', atlas_r), 'jendela': pbr('jendela', atlas), 'cahaya': pbr('cahaya', color=(1, .96, .84), rough=.4, emit=(1, .88, .62))}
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
    for z, n in ((z1, V(0, 0, 1)), (z0, V(0, 0, -1))): sisi(m, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], n, reg, (SEGI if n.z > 0 else [(1 - u, v) for u, v in SEGI]) if gambar else None)      # sisi belakang dibalik, supaya tulisannya tidak terbaca terbalik
    for x, n in ((x1, V(1, 0, 0)), (x0, V(-1, 0, 0))): sisi(m, [V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0)], n, reg)
    for y, n in ((y1, V(0, 1, 0)), (y0, V(0, -1, 0)))[:2 if alas else 1]: sisi(m, [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)], n, reg)


def nd_kubah_lama(lod):
    """petak berkubah bagian Utsmani: kubah berlukis karangan bunga dan pendentif bermedali hijau; rangkanya tetap dari Rhino"""
    def ubah(q):
        if q['uv'] == 'roset': return None
        if q['uv'] == 'plester': q.update(dict(uv='kubah_lukis', m='lipat', k=[0, 2.04, 2.04, 0]) if yr(q)[0] > 9 else dict(uv='pendentif', m='uv'))
        return q
    return ubah_rhino('nd_kubah_lama', lod, ubah, uv_kubah)


def strip(m, a, b, n, w, reg='emas', tebal=0.0):
    """bilah lurus dari a ke b selebar 2w, menghadap n dan sebaliknya; tebal > 0 memberi dua sisi panjangnya juga"""
    d = (b - a).normalized(); e = n.normalized().cross(d) * w; P = [a - e, b - e, b + e, a + e]
    if not tebal: dua(m, P, n, reg); return
    t = n.normalized() * (tebal / 2)
    for g in (1, -1): sisi(m, [q + t * g for q in P], n * g, reg); sisi(m, [a + e * g - t, b + e * g - t, b + e * g + t, a + e * g + t], e * g, reg)
def pita(m, P, n, w, reg='emas', tutup=False, balik=True):
    """bilah menyambung lewat titik-titik P (tutup=True: melingkar) selebar 2w, menghadap n dan, bila balik, sebaliknya; titik sudutnya dipakai bersama supaya berkasnya kecil"""
    n = n.normalized(); N = len(P); E = []
    for i in range(N):
        a, b = (P[(i - 1) % N], P[(i + 1) % N]) if tutup else (P[max(0, i - 1)], P[min(N - 1, i + 1)]); E.append(n.cross((b - a).normalized()) * w)
    for g in (1, -1) if balik else (1,):
        for i in range(N if tutup else N - 1): j = (i + 1) % N; t = n * (.004 * g); sisi(m, [P[i] - E[i] + t, P[j] - E[j] + t, P[j] + E[j] + t, P[i] + E[i] + t], n * g, reg)
def kepala_timbul(m):
    """kepala tiang bagian Utsmani: dua baris daun emas yang ujungnya melengkung keluar, dan ikal besar di keempat sudutnya"""
    for baris, k, a0, R in ((0, 8, 0, ((.302, 4.93, .085), (.33, 5.03, .095), (.365, 5.1, .06), (.392, 5.09, .012))), (1, 8, .5, ((.33, 5.05, .06), (.352, 5.17, .085), (.385, 5.27, .066), (.425, 5.295, .02)))):
        for i in range(k):
            a = (i + a0) * math.tau / k; r, s = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)); K = [[r * (q + (.016 if c == 0 else 0)) + s * (w * c) + V(0, y, 0) for c in (-1, 0, 1)] for q, y, w in R]
            for A2, B2 in zip(K, K[1:]):
                for c in (0, 1): sisi(m, [A2[c], A2[c + 1], B2[c + 1], B2[c]], r + V(0, -.2 if B2[1].y < A2[1].y else .1, 0), 'emas')
    for i in range(4):
        a = (i + .5) * math.pi / 2; r, s = V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a)); J = [(.35, 5.12, .03), (.385, 5.25, .03)] + [(.455 + q * math.cos(t), 5.285 + q * math.sin(t), .012 + q * .22) for q, t in ((.084 - j * .0085, math.pi * .86 - j * .92) for j in range(8))]
        for (r0, y0, w0), (r1, y1, w1) in zip(J, J[1:]):
            d = V(r1 - r0, y1 - y0, 0).normalized(); nx, ny = -d.y, d.x; f = lambda q, y, w, z: r * (q + nx * w) + V(0, y + ny * w, 0) + s * z
            for z in (-.032, .032): sisi(m, [f(r0, y0, w0, z), f(r1, y1, w1, z), f(r1, y1, -w1, z), f(r0, y0, -w0, z)], s * z, 'emas')
            sisi(m, [f(r0, y0, w0, -.032), f(r1, y1, w1, -.032), f(r1, y1, w1, .032), f(r0, y0, w0, .032)], r * nx + V(0, ny, 0), 'emas')


def nd_tiang_lama(lod):
    """tiang bagian Utsmani: alas kuningan, batang krem polos bergelang emas, kepala merah tua bersulur emas"""
    def ubah(q):
        if q['uv'] == 'kisi_ac': return None
        if q['uv'] == 'kapital': q['uv'] = 'kapital_lama'
        if q['uv'] == 'marmer_muda' and yr(q)[1] < .5: q['uv'] = 'emas'
        if q['uv'] == 'marmer_muda' or q['uv'] == 'emas' and 2.3 < yr(q)[0] < 2.7: return None
        return q
    m = ubah_rhino('nd_tiang_lama', lod, ubah); n = (16, 10, 6)[lod]
    # selubung putih yang lebih gemuk sampai 2,5 m, bibirnya berkisi pendingin hijau, lalu gelang emas
    putar(m, [(.44, .42), (.37, .5), (.36, 2.2), (.42, 2.28)], n, V(0, 0, 0), 'putih')
    if lod < 2: putar(m, [(.42, 2.28), (.42, 2.31)], n, V(0, 0, 0), 'marmer_muda'); putar(m, [(.415, 2.31), (.415, 2.46)], n, V(0, 0, 0), 'mushaf'); putar(m, [(.44, 2.46), (.44, 2.5), (.31, 2.54)], n, V(0, 0, 0), 'marmer_muda'); putar(m, [(.31, 2.54), (.325, 2.57), (.325, 2.62), (.285, 2.65)], n, V(0, 0, 0), 'emas')
    else: putar(m, [(.42, 2.28), (.42, 2.5), (.28, 2.6)], n, V(0, 0, 0), 'marmer_muda')
    if lod == 0:
        for i in range(8): a = (i + .5) * math.tau / 8; F = side_frame(V(math.cos(a), 0, math.sin(a)), 0); tegak(m, F, -.02, .02, 2.3, 2.47, .425, 'marmer_muda')
        kepala_timbul(m)
    return m


def nd_tiang_raudhah(lod):
    """tiang Raudhah: lapis marmernya lebih gemuk dari tiang lain, berpanel hijau dan emas sampai gelang daun emas di 2,5 m"""
    def ubah(q):
        if q['uv'] == 'kapital': q['uv'] = 'kapital_lama'
        if q['uv'] == 'emas' and yr(q)[1] < 2.7: return None
        if yr(q)[1] < 2.7: q['p'] = [c * (1 if i % 3 == 1 else 1.32) for i, c in enumerate(q['p'])]
        return q
    m = ubah_rhino('nd_tiang_raudhah', lod, ubah); n = (24, 12, 8)[lod]; R = .575
    # gelang: pelipit emas, lalu lingkaran daun kecil yang condong keluar, dan bahu marmer sampai batang krem
    putar(m, [(R - .02, 2.3), (R + .03, 2.33), (R + .03, 2.4), (R, 2.42)], n, V(0, 0, 0), 'emas'); putar(m, [(R, 2.42), (.27, 2.56)], n, V(0, 0, 0), 'krem')
    for i in range(n if lod < 2 else 0):
        a, w = i / n * math.tau, math.pi / n * .94; K = lambda r, y, t: V(r * math.cos(a + t), y, r * math.sin(a + t))
        P = [K(R + .02, 2.4, -w), K(R + .02, 2.4, w), K(R + .05, 2.52, w)] + ([K(R + .075, 2.58, w * .55), K(R + .08, 2.6, 0), K(R + .075, 2.58, -w * .55)] if lod == 0 else [K(R + .08, 2.6, 0)]) + [K(R + .05, 2.52, -w)]
        dua(m, P, K(1, 0, 0), 'emas')
    if lod == 0: kepala_timbul(m)
    return m


def nd_kiblat(lod):
    """satu petak dinding Utsmani: panel ubin biru dan hijau, pita berpapan kaligrafi kosong, jalur ubin bunga di antaranya, ubin biru sampai langit-langit, dan jendela lengkung berkaca warna"""
    def ubah(q):
        a, b = yr(q)
        if q['uv'] in ('jendela_bundar', 'ubin_biru', 'panel_kiblat') or (q['uv'] == 'krem' and a > 6 and b < 7.7) or (q['uv'] == 'emas' and 2.8 < a and b < 5.2 and b - a < .1): return None
        return q
    m = ubah_rhino('nd_kiblat', lod, ubah); W = 2.665; k = 4 if lod == 0 else 2 if lod == 1 else 1; N = V(0, 0, 1)
    for y in (2.89, 3.49, 4.49, 5.09):
        for i in range(k): x0, x1 = -W + 2 * W * i / k, -W + 2 * W * (i + 1) / k; sisi(m, [V(x0, y - .075, .075), V(x1, y - .075, .075), V(x1, y + .075, .075), V(x0, y + .075, .075)], N, 'pita_bunga', SEGI)
    for x0, x1 in ((-2.33, 0), (0, 2.33)): sisi(m, [V(x0, .25, .05), V(x1, .25, .05), V(x1, 2.15, .05), V(x0, 2.15, .05)], N, 'panel_kiblat', SEGI)      # empat panel ubin tiap petak
    # ubin biru rapat di atas pita: petak ubin 1,33 m diulang (2,66 m di kejauhan)
    a, b = ((4, 4), (4, 4), (2, 2))[lod]
    for i in range(a):
        for j in range(b): x0, x1, y0, y1 = -W + 2 * W * i / a, -W + 2 * W * (i + 1) / a, 5.1 + 5.3 * j / b, 5.1 + 5.3 * (j + 1) / b; sisi(m, [V(x0, y0, .02), V(x1, y0, .02), V(x1, y1, .02), V(x0, y1, .02)], N, 'ubin_biru', SEGI)
    # jendela lengkung: bingkai emas, tepi krem, kaca warna
    def lengkung(w, y0, y1, z, reg, gambar=False):
        n = (12, 6, 3)[lod]; P = [V(-w, y0, z), V(w, y0, z)] + [V(w * math.cos(i / n * math.pi), y1 - w + w * math.sin(i / n * math.pi), z) for i in range(n + 1)]
        sisi(m, P, N, reg, [((p.x + w) / 2 / w, (p.y - y0) / (y1 - y0)) for p in P] if gambar else None)
    lengkung(.86, 5.78, 8.36, .05, 'krem'); lengkung(.66, 5.95, 8.17, .07, 'emas'); lengkung(.56, 6.05, 8.07, .09, 'kaca_warna', True)
    return m


def nd_pendingin(lod):
    """kotak pendingin kayu berbilah di ambang jendela dinding Utsmani (gambar acuan 9 dan 11); tidak dipasang di petak Mihrab Utsmani, karena jendelanya tertutup mawar"""
    m = Mesh(); N = V(0, 0, 1); kot(m, -.5, .5, 6.0, 6.52, .09, .5, 'kayu', alas=lod < 2); sisi(m, [V(-.5, 6.52, .5), V(.5, 6.52, .5), V(.5, 6.78, .1), V(-.5, 6.78, .1)], N, 'kayu')
    if lod == 2: return m
    kot(m, -.9, .9, 5.72, 5.8, .05, .2, 'krem')
    for i in range(5 if lod == 0 else 2): y = 6.1 + i * (.085 if lod == 0 else .2); strip(m, V(-.42, y, .506), V(.42, y, .506), N, .02 if lod == 0 else .045, 'gading_tua')
    return m


def nd_pintu_lama(lod):
    """petak dinding barat: pintu kayu lengkung di kanan berbingkai marmer dan bersudut emas, tiga panel ubin tegak biru, hijau, biru di kirinya di atas marmer putih, dan jam dinding di antaranya"""
    m = Mesh(); N = V(0, 0, 1); n = (12, 6, 3)[lod]; C = 1.24
    def tapal(w, r, y, z, reg, gambar=False):      # lubang tapal kuda: tegak selebar w sampai kaki lingkaran berjari-jari r di tinggi y
        t = math.acos(w / r); P = [V(-w, 0, z), V(w, 0, z)] + [V(r * math.cos(a), y + r * math.sin(a), z) for a in (-t + (math.pi + 2 * t) * i / (n + 2) for i in range(n + 3))]; h = y + r
        sisi(m, [p + V(C, 0, 0) for p in P], N, reg, [(p.y / h, .5 + p.x / 2 / r) for p in P] if gambar else None)
    sisi(m, [V(-2.33, 0, .09), V(2.33, 0, .09), V(2.33, 2.22, .09), V(-2.33, 2.22, .09)], N, 'marmer_muda')      # menutup panel ubin petak dinding di belakangnya
    kot(m, C - .94, C + .94, 0, 2.62, .05, .17, 'marmer_muda', alas=False); kot(m, C - 1.0, C + 1.0, 2.62, 2.78, .05, .24, 'marmer_muda')
    for s in (-1, 1):
        sisi(m, [V(C + s * .84, 1.95, .176), V(C + s * .84, 2.55, .176), V(C + s * .17, 2.55, .176)], N, 'emas_sulur', [(0, 0), (0, 1), (1, 1)]); S = lambda a, b: sorted((C + s * a, C + s * b))
        if lod < 2: kot(m, *S(.58, .94), 1.44, 1.52, .17, .24, 'marmer_muda'); kot(m, *S(.6, .9), 1.52, 1.58, .17, .215, 'marmer_muda'); kot(m, *S(.56, .96), 0, .14, .17, .25, 'marmer_muda', alas=False)
    tapal(.58, .7, 1.78, .182, 'marmer_muda'); tapal(.47, .58, 1.78, .19, 'pintu_kayu', True)
    if lod < 2: P = [V(C - .1, 2.3, .22), V(C + .1, 2.3, .22), V(C + .15, 2.56, .22), V(C - .15, 2.56, .22)]; sisi(m, P, N, 'emas_sulur', SEGI); kot(m, C - .12, C + .12, 2.3, 2.56, .17, .215, 'emas')
    # tiga panel ubin: bingkai biru, hijau, biru; panel marmer berbingkai di bawahnya dan tiang pipih di antaranya
    for i, warna in enumerate(('biru', 'hijau_daun', 'biru')):
        c = -2.0 + i * .79; sisi(m, [V(c - .25, .58, .1), V(c + .25, .58, .1), V(c + .25, 2.16, .1), V(c - .25, 2.16, .1)], N, warna); k = .03; sisi(m, [V(c - .14, .68, .106), V(c + .14, .68, .106), V(c + .14, 2.06, .106), V(c - .14, 2.06, .106)], N, 'panel_kiblat', [(.08, .1), (.3, .1), (.3, .9), (.08, .9)])
        if lod < 2:
            kot(m, c + .31, c + .48, 0, 2.2, .09, .125, 'marmer_muda', alas=False)
            for y0, y1, x0, x1 in ((.14, .165, c - .22, c + .22), (.435, .46, c - .22, c + .22), (.14, .46, c - .22, c - .195), (.14, .46, c + .195, c + .22)): kot(m, x0, x1, y0, y1, .09, .11, 'marmer_muda', alas=lod == 0)
        if lod == 0: [strip(m, V(c - .25, y, .108), V(c - .14, y, .108), N, .004, 'hitam') or strip(m, V(c + .14, y, .108), V(c + .25, y, .108), N, .004, 'hitam') for y in (.95, 1.3, 1.65)]
    if lod < 2: kot(m, -2.33, .28, 0, .1, .09, .14, 'marmer_muda', alas=False)
    q = (24, 12, 8)[lod]; c, y = .06, 2.74; putar_z = lambda r, z: [V(c + r * math.cos(i / q * math.tau), y + r * math.sin(i / q * math.tau), z) for i in range(q)]
    A0, A1 = putar_z(.27, .06), putar_z(.27, .16)
    for i in range(q): j = (i + 1) % q; sisi(m, [A0[i], A0[j], A1[j], A1[i]], A1[i] - V(c, y, .16), 'hitam')
    sisi(m, A1, N, 'hitam'); sisi(m, putar_z(.235, .17), N, 'jam', [(.5 + .47 * math.cos(i / q * math.tau), .5 + .47 * math.sin(i / q * math.tau)) for i in range(q)])
    return m


def lentera(m, at, y, r, h, n, bahan='dalam'):
    """lentera porselen bertabung: tudung emas, badan putih bergambar, alas membulat, dan kuncup biru"""
    putar(m, [(.02, y + h + .12), (r * .55, y + h + .07), (r * 1.08, y + h), (r * .9, y + h - .015)][::-1], n, at, 'emas'); putar(m, [(r * .24, y - .075), (r * .62, y - .05), (r * .9, y), (r, y + .05), (r, y + h)], n, at, 'lentera', bahan)
    putar(m, [(0, y - .13), (r * .2, y - .1), (r * .24, y - .075)], max(5, n // 2), at, 'biru')


def nd_lampu_lama(lod):
    """lampu gantung bagian Utsmani: kubah emas, tabung kristal berilah emas, mangkuk porselen besar, dan delapan lengan emas yang masing-masing menggantung lentera porselen"""
    m = Mesh(); O = V(0, 0, 0); n = (20, 9, 4)[lod]; K = lambda r, a, y: V(r * math.cos(a), y, r * math.sin(a))
    putar(m, [(.022, -3.0), (.022, 0)], 5 if lod else 7, O, 'emas')
    putar(m, [(.37, -3.72), (.4, -3.62), (.38, -3.52), (.35, -3.36), (.24, -3.18), (.09, -3.08), (.05, -2.96), (.085, -2.9), (.02, -2.82)] if lod == 0 else [(.38, -3.7), (.35, -3.36), (.03, -3.0)], n, O, 'emas')
    putar(m, [(.3, -4.62), (.3, -3.66)], n, O, 'kristal'); putar(m, [(.44, -4.84), (.5, -4.78), (.5, -4.68), (.36, -4.6), (.3, -4.58)] if lod == 0 else [(.5, -4.8), (.3, -4.58)], n, O, 'emas')
    putar(m, [(.02, -5.24), (.2, -5.21), (.4, -5.1), (.52, -4.96), (.54, -4.86), (.44, -4.82)] if lod == 0 else [(.02, -5.24), (.4, -5.1), (.54, -4.86)], n, O, 'mangkuk'); putar(m, [(0, -5.36), (.045, -5.31), (.02, -5.24)], 6, O, 'biru')
    if lod == 0:
        for i in range(8): a = i * math.tau / 8 + .2; strip(m, K(.315, a, -4.6), K(.315, a, -3.66), K(1, a, 0), .014)
    for i in range(8):
        a = (i + .5) * math.tau / 8; R = 1.12; n1 = K(1, a + math.pi / 2, 0); q = (9, 3, 1)[lod]
        # lengan: naik dari gelang bawah, melengkung ke luar, turun di atas lentera
        if lod == 2 and i % 2: putar(m, [(.1, -4.6), (.115, -4.14)], 3, K(R, a, 0), 'lentera'); continue
        L = [K(.5 + (R - .5) * (1 - math.cos(t * math.pi / 2)) if t < 1 else R, a, -4.72 + 1.02 * math.sin(t * math.pi / 2)) for t in (j / q for j in range(q + 1))]; pita(m, L, n1, .018 if lod == 0 else .024)
        if lod == 0: pita(m, L, V(0, 1, 0), .012); putar(m, [(.02, -3.56), (.05, -3.62), (.085, -3.7), (.02, -3.74)][::-1], 7, K(R, a, 0), 'emas')
        if lod < 2:
            for g in range(3 if lod == 0 else 1): b = g * math.tau / 3; d = V(.1 * math.cos(b), 0, .1 * math.sin(b)) * (1 if lod == 0 else 0); strip(m, K(R, a, -3.74), K(R, a, -4.14) + d, n1, .006 if lod == 0 else .01)
            if lod == 0: lentera(m, K(R, a, 0), -4.56, .115, .4, 9)
            else: putar(m, [(.05, -4.64), (.115, -4.54), (.115, -4.16)], 5, K(R, a, 0), 'lentera'); putar(m, [(.125, -4.16), (.02, -4.06)], 5, K(R, a, 0), 'emas')
        else: putar(m, [(.1, -4.6), (.115, -4.14)], 3, K(R, a, 0), 'lentera')
    return m


def nd_balok(lod):
    """balok kuningan tebal bertepi manik; di kedua sisinya dua lampu: papan kaca susu berujung runcing di atas tabung lampu yang menyala. Di tengahnya lentera porselen menyala bertali tiga"""
    m = Mesh(); O = V(0, 0, 0); kot(m, -2.12, 2.12, 5.3, 5.5, -.1, .1, 'emas')
    if lod:      # dari jauh: papan dan tabungnya bidang datar di kedua sisi balok, lenteranya satu tabung
        for x0, x1 in ((.22, 2.08), (-2.08, -.22)):
            for g in (-1, 1):
                z = g * .2; sisi(m, [V(x0, 5.1, z), V(x1, 5.1, z), V(x1, 5.29, z), V(x0, 5.29, z)], V(0, 0, g), 'lampu_papan', SEGI if g > 0 else [(1, 0), (0, 0), (0, 1), (1, 1)], 'jendela'); sisi(m, [V(x0 + .05, 4.98, z), V(x1 - .05, 4.98, z), V(x1, 5.1, z), V(x0, 5.1, z)], V(0, 0, g), None, bahan='cahaya')
                if lod == 1: sisi(m, [V(x0 + .05, 4.98, g * .07), V(x1 - .05, 4.98, g * .07), V(x1 - .05, 4.98, z), V(x0 + .05, 4.98, z)], V(0, -1, 0), None, bahan='cahaya')
        putar(m, [(.06, 4.06), (.15, 4.16), (.15, 4.6)] if lod == 1 else [(.15, 4.12), (.15, 4.6)], 5 if lod == 1 else 4, O, 'lentera', 'jendela'); lod == 1 and strip(m, V(0, 4.6, 0), V(0, 5.3, 0), V(1, 0, 1), .018); return m
    for g in (-1, 1):
        strip(m, V(-2.12, 5.52, g * .085), V(2.12, 5.52, g * .085), V(0, 0, g), .022); strip(m, V(-2.12, 5.33, g * .106), V(2.12, 5.33, g * .106), V(0, 0, g), .016)
    ujung = lambda x0, x1, y0, y1, z: [V(x0 + .05, y0, z), V(x1 - .05, y0, z), V(x1, (y0 + y1) / 2, z), V(x1 - .05, y1, z), V(x0 + .05, y1, z), V(x0, (y0 + y1) / 2, z)]
    for x0, x1 in ((.22, 1.14), (1.18, 2.08), (-1.14, -.22), (-2.08, -1.18)):
        for g in (-1, 1):
            N, P = V(0, 0, g), ujung(x0, x1, 5.1, 5.29, g * .19); sisi(m, P, N, 'lampu_papan', [((p.x - x0) / (x1 - x0) if g > 0 else 1 - (p.x - x0) / (x1 - x0), (p.y - 5.1) / .19) for p in P], 'jendela')
            za, zb = sorted((g * .07, g * .235)); sisi(m, ujung(x0 + .03, x1 - .03, 4.98, 5.1, zb if g > 0 else za), N, None, bahan='cahaya'); sisi(m, [V(x0 + .08, 4.98, za), V(x1 - .08, 4.98, za), V(x1 - .08, 4.98, zb), V(x0 + .08, 4.98, zb)], V(0, -1, 0), None, bahan='cahaya')
            z2 = g * .235; sisi(m, [V(x0 + .05, 5.1, g * .1), V(x1 - .05, 5.1, g * .1), V(x1 - .05, 5.1, z2), V(x0 + .05, 5.1, z2)], V(0, 1, 0), 'emas'); sisi(m, [V(x0 + .05, 5.29, g * .1), V(x1 - .05, 5.29, g * .1), V(x1 - .05, 5.29, g * .19), V(x0 + .05, 5.29, g * .19)], V(0, 1, 0), 'emas')
            for x, e in ((x0 + .04, -1), (x1 - .04, 1)): sisi(m, [V(x, 4.99, g * .08), V(x, 4.99, z2), V(x, 5.27, g * .19), V(x, 5.27, g * .08)], V(e, 0, 0), 'emas')
    # lentera tengah
    putar(m, [(.016, 4.95), (.016, 5.3)], 4, O, 'emas'); lentera(m, O, 4.16, .15, .44, 14, 'jendela'); putar(m, [(.02, 4.9), (.06, 4.93), (.075, 4.97), (.02, 5.0)], 8, O, 'emas')
    for g in range(3): b = g * math.tau / 3 + .4; u = V(math.cos(b), 0, math.sin(b)); strip(m, V(0, 4.95, 0) + u * .05, V(0, 4.6, 0) + u * .155, V(-u.z, 0, u.x), .006); putar(m, [(0, 4.74), (.018, 4.76), (0, 4.78)], 5, u * .11, 'biru')
    return m


def mahkota_mihrab(m, lod):
    """bagian atas Mihrab Nabawi dan Sulaimani: pelipit marmer, konsol, mahkota daun emas, atap limas bermuka merah dengan medali polos, dan dua bilah kerawang yang bersandar di sisinya"""
    z0, z1, a, b, t = -.05, 1.05, 5.14, 7.25, 1.62
    kot(m, -1.95, 1.95, 4.8, 5.0, -.25, 1.3, 'marmer_muda'); kot(m, -1.86, 1.86, 5.0, 5.14, -.16, 1.2, 'emas', alas=False)
    for z, n in ((z1, V(0, 0, 1)), (z0, V(0, 0, -1))):
        for s in (-1, 1): sisi(m, [V(0, a, z), V(s * t, a, z), V(0, b, .5)], n, 'atap_mihrab', [(0, 0), (1, 0), (0, 1)])
        # mahkota ukir emas di tepi atap: meninggi di tengah, tepinya berombak
        q = (24, 10, 4)[lod]; zz = z * 1.1 + (.06 if z > 0 else -.02); tinggi = lambda i: .2 + .34 * math.exp(-(((i / q) * 3.72 - 1.86) / .62) ** 2) + (.07 * (i % 2) if lod == 0 else .03)
        if lod == 0:      # kerawang tembus: tiap daun mahkota berbingkai bilah, berisi dua ikal dan satu kuncup timbul
            kot(m, -1.88, 1.88, a, a + .05, zz - .025, zz + .025, 'emas')
            for i in range(13):
                cx = -1.86 + 3.72 * (i + .5) / 13; hh, ww = .26 + .36 * math.exp(-(cx / .62) ** 2), 3.72 / 26; Q = lambda u, v, d=0: V(cx + u * ww, a + .04 + v * hh, zz + n.z * d)
                L = [(-.92, 0), (-.96, .3), (-.66, .58), (-.24, .76), (0, 1), (.24, .76), (.66, .58), (.96, .3), (.92, 0)]; pita(m, [Q(*q2) for q2 in L], n, .014)
                for g in (-1, 1) if z > 0 else ():
                    P = [(g * (.42 + .34 * (1 - j / 9) * math.cos(2.6 - j * .8)), .3 + .2 * (1 - j / 9) * math.sin(2.6 - j * .8)) for j in range(8)]; pita(m, [Q(*q2, .008) for q2 in P], n, .01)
                strip(m, Q(0, 0), Q(0, .58), n, .011); T2 = [Q(0, .6, .012), Q(.2, .68, .012), Q(0, .86, .012), Q(-.2, .68, .012)]; [sisi(m, [T2[j], T2[(j + 1) % 4], Q(0, .7, .05)], n, 'emas') for j in range(4)]
            # daun kecil berderet di tepi miring atap, dan bingkai medali serta sulur timbul di mukanya
            zm = lambda y, d: z + (.5 - z) * (y - a) / (b - a) + n.z * d      # muka atapnya miring ke dalam: ukirannya ikut miring
            for s in (-1, 1):
                for i in range(11):
                    E = lambda f: V(s * t * (1 - f), a + (b - a) * f, zm(a + (b - a) * f, .02)); p0, p1 = E(i / 11), E((i + 1) / 11); up = V(s * (b - a), t, 0).normalized() * .13; c = (p0 + p1) / 2; dua(m, [p0, p1, c + up * .62 + (p1 - p0) * .36, c + up, c + up * .62 - (p1 - p0) * .36], n, 'emas')
                strip(m, V(s * t, a + .02, zm(a, .02)), V(0, b, zm(b, .02)), n, .035, tebal=.05)
                for x, y, r, d in ((.93, 5.42, .15, 1), (1.22, 5.34, .1, -1), (.7, 5.32, .09, -1), (.76, 5.95, .1, 1), (.17, 6.83, .07, 1)) if z > 0 else ():
                    pita(m, [V(s * (x + r * (1 - j / 11) * math.cos(1.2 + d * j * .75)), y + r * (1 - j / 11) * math.sin(1.2 + d * j * .75), zm(y + r * (1 - j / 11) * math.sin(1.2 + d * j * .75), .012)) for j in range(10)], n, .014, balik=False)
            r0, r1, cm = .55, .64, a + (b - a) * .4375; Bz = lambda r, i, d: V(r * t / 1.6 * math.cos(i / 24 * math.tau), cm + r * .94 * math.sin(i / 24 * math.tau), zm(cm + r * .94 * math.sin(i / 24 * math.tau), d))
            for i in range(24): sisi(m, [Bz(r0, i, .004), Bz(r0, i + 1, .004), Bz((r0 + r1) / 2, i + 1, .045), Bz((r0 + r1) / 2, i, .045)], n, 'emas'); sisi(m, [Bz((r0 + r1) / 2, i, .045), Bz((r0 + r1) / 2, i + 1, .045), Bz(r1, i + 1, .004), Bz(r1, i, .004)], n, 'emas')
            zz -= n.z * .035; tinggi = lambda i: (.2 + .34 * math.exp(-(((i / q) * 3.72 - 1.86) / .62) ** 2)) * .8
        for i in range(q): x0, x1 = -1.86 + 3.72 * i / q, -1.86 + 3.72 * (i + 1) / q; sisi(m, [V(x0, a - .02, zz), V(x1, a - .02, zz), V(x1, a + tinggi(i + 1), zz), V(x0, a + tinggi(i), zz)], n, 'emas_sulur', [((i % 4) / 4, 0), ((i % 4 + 1) / 4, 0), ((i % 4 + 1) / 4, tinggi(i + 1) / .62), ((i % 4) / 4, tinggi(i) / .62)])
    if lod == 0:      # konsol emas kecil di bawah pelipit
        for i in range(12): x = -1.76 + i * .32; kot(m, x - .05, x + .05, 4.7, 4.8, 1.1, 1.26, 'emas')
    for s in (-1, 1): sisi(m, [V(s * t, a, z0), V(s * t, a, z1), V(0, b, .5)], V(s, .5, 0), 'marmer_muda')
    if lod < 2: putar(m, [(.09, 0), (.13, .1), (.05, .2), (0, .42)], 6, V(0, b - .06, .5), 'emas')
    # dua bilah kayu bersandar miring di kiri dan kanan badan mihrab, mukanya bersulur kuningan
    k = (4, 2, 1)[lod]; zb = 1.0 if lod == 0 else 1.06; X = lambda s, e, t: s * (2.2 - .3 * t + e)
    for s in (-1, 1):
        if lod == 0:      # kerawang tembus: dua rusuk, kisi bersilang, cincin dan kuncup di tiap silangnya
            B = lambda e, t, z=1.03: V(X(s, e, t), 4.75 * t, z); nz = V(0, 0, 1); kk = 19
            for e in (.022, .278): strip(m, B(e, 0), B(e, 1), nz, .024, 'emas', .07)
            for i in range(kk):
                f0, f1 = (i + .02) / kk, (i + .98) / kk; strip(m, B(.04, f0), B(.26, f1), nz, .011); strip(m, B(.26, f0), B(.04, f1), nz, .011); c = B(.15, (i + .5) / kk); O = [c + V(.062 * math.cos(j * math.tau / 8), .062 * math.sin(j * math.tau / 8), .012) for j in range(8)]
                pita(m, O, nz, .009, tutup=True); H = [c + V(.03 * math.cos(j * math.pi / 2), .03 * math.sin(j * math.pi / 2), .012) for j in range(4)]; [sisi(m, [H[j], H[(j + 1) % 4], c + V(0, 0, .045)], nz, 'emas') for j in range(4)]
                strip(m, B(.04, i / kk), B(.26, i / kk), nz, .009)
        for i in range(k):
            t0, t1 = i / k, (i + 1) / k; sisi(m, [V(X(s, 0, t0), 4.75 * t0, zb), V(X(s, .3, t0), 4.75 * t0, zb), V(X(s, .3, t1), 4.75 * t1, zb), V(X(s, 0, t1), 4.75 * t1, zb)], V(0, 0, 1), 'pita_emas', [(i % 2 / 2, 0), (i % 2 / 2, 1), (i % 2 / 2 + .5, 1), (i % 2 / 2 + .5, 0)])
        for e, n in ((.3, V(s, .12, 0)), (0, V(-s, -.12, 0))): sisi(m, [V(X(s, e, 0), 0, zb - .06), V(X(s, e, 0), 0, zb), V(X(s, e, 1), 4.75, zb), V(X(s, e, 1), 4.75, zb - .06)], n, 'kayu')
        sisi(m, [V(X(s, 0, 0), 0, zb - .06), V(X(s, .3, 0), 0, zb - .06), V(X(s, .3, 1), 4.75, zb - .06), V(X(s, 0, 1), 4.75, zb - .06)], V(0, 0, -1), 'kayu')
    # pelipit putih miring di bawah mahkota, dan deret daun emas di bibirnya
    if lod < 2:
        for z, e in ((1.302, 1), (-.252, -1)): sisi(m, [V(-1.95, 5.0, z), V(1.95, 5.0, z), V(1.86, 5.14, z - e * .09), V(-1.86, 5.14, z - e * .09)], V(0, .4, e), 'marmer_muda')
    if lod == 0:
        for i in range(26): x = -1.9 + i * .152; dua(m, [V(x - .06, 4.79, 1.31), V(x + .06, 4.79, 1.31), V(x + .045, 4.72, 1.33), V(x, 4.66, 1.34), V(x - .045, 4.72, 1.33)], V(0, 0, 1), 'emas')


def badan_mihrab(m, lod, H, W, Z, xs, gelap):
    """bagian yang sama di badan kedua mihrab: dua bilah hitam, alas marmer berurat, dan panel tatahan di kedua sisinya"""
    N = V(0, 0, 1); y0, y1 = gelap
    for s in (-1, 1):
        x0, x1 = sorted((s * xs[0], s * xs[1])); sisi(m, [V(x0, y0, Z + .012), V(x1, y0, Z + .012), V(x1, y1, Z + .012), V(x0, y1, Z + .012)], N, 'hitam')
        if lod < 2:
            for q0, q1, r0, r1 in ((x0 - .05, x1 + .05, y1, y1 + .05), (x0 - .05, x1 + .05, y0 - .05, y0), (x0 - .05, x0, y0, y1), (x1, x1 + .05, y0, y1)): kot(m, q0, q1, r0, r1, Z, Z + .03, 'marmer_muda', alas=lod == 0)
        X = W + .012; sisi(m, [V(s * X, 2.35, Z * .12), V(s * X, 2.35, Z * .88), V(s * X, H - .35, Z * .88), V(s * X, H - .35, Z * .12)], V(s, 0, 0), 'tatah_sisi', SEGI)
        if lod < 2: a, b = sorted((s * (xs[0] - .22), s * (W + .05))); kot(m, a, b, 0, .2, Z - .02, Z + .06, 'gading_tua', alas=False); a, b = sorted((s * (W - .02), s * (W + .05))); kot(m, a, b, 0, .2, 0, Z, 'gading_tua', alas=False)


def nd_mihrab_nabawi(lod):
    """Mihrab Nabawi: badan dari Rhino berpita kuning, kubah ceruk emas, dinding ceruk bertatah bintang di atas lempeng marmer, lalu bagian atas bersama (`mahkota_mihrab`)"""
    m = ubah_rhino('nd_mihrab_nabawi', lod, lambda q: None if q['uv'] == 'emas' and yr(q)[0] > 4.78 else None if q['uv'] == 'papan_hijau' else {**q, 'uv': 'marmer' if q['n'] == 'samping' else 'gading_tua' if q['n'] == 'tiang' else {'kelopak': 'arkade', 'mozaik': 'geometri', 'zigzag': 'emas_sulur', 'pita_emas': 'pita_kuning'}.get(q['uv'], q['uv'])})
    sisi(m, [V(1.054, 2.852, -.025), V(-1.054, 2.852, -.025), V(-1.054, 3.68, -.025), V(1.054, 3.68, -.025)], V(0, 0, -1), 'papan_hijau', SEGI)      # papan di punggung mihrab, terbaca dari selatan
    badan_mihrab(m, lod, 4.6, 1.7, 1.0, (1.06, 1.42), (.3, 2.02)); mahkota_mihrab(m, lod); return m


def nd_mihrab_sulaimani(lod):
    """Mihrab Sulaimani: susunannya sama dengan Mihrab Nabawi, tetapi dinding ceruknya lempeng marmer putih polos dan kubah ceruknya zigzag hitam-putih"""
    m = ubah_rhino('nd_mihrab_sulaimani', lod, lambda q: None if q['uv'] == 'emas' and yr(q)[0] > 4.58 else {**q, 'uv': 'marmer' if q['n'] == 'samping' else {'kelopak': 'papan_marmer', 'mozaik': 'papan_marmer', 'pita_emas': 'pita_kuning' if q['n'] != 'ceruk' else 'papan_marmer'}.get(q['uv'], q['uv'])}); badan_mihrab(m, lod, 4.4, 1.6, .95, (1.02, 1.34), (.42, 1.9))
    for v in m.v: v.x *= 1.12; v.y *= .86      # di gambar acuan badannya lebih lebar dan lebih pendek dari Mihrab Nabawi
    a = Mesh(); mahkota_mihrab(a, lod); k = len(m.v); m.v += [V(v.x * 1.04, v.y * .824, v.z * .95) for v in a.v]; m.f += [(x, [i + k for i in y], z) for x, y, z in a.f]; return m


def nd_kisi_apa(nama, lod):
    """petak pagar kamar makam: rangka Rhino, kisi di atasnya batang bersilang yang diulang lalu dipotong mengikuti lengkung bingkainya"""
    m = ubah_rhino(nama, lod, lambda q: None if q['uv'] == 'kisi_emas' and yr(q)[0] > 4 else q)
    L = ubah_rhino(nama, 0, lambda q: q if q['uv'] == 'kisi_emas' and yr(q)[0] > 5 else None); tepi = {}
    for v in L.v: tepi[round(v.y, 2)] = max(tepi.get(round(v.y, 2), 0), abs(v.x))
    Y = sorted(tepi); w = lambda y: 1.86 if y <= Y[0] else float(np.interp(y, Y, [tepi[k] for k in Y])); k = (4, 4, 2)[lod]; nb = (5, 5, 2)[lod]; y0, y1 = 4.45, Y[-1]
    for j in range(nb * (2 if lod < 2 else 1)):
        nn = nb * (2 if lod < 2 else 1); a, b = y0 + (y1 - y0) * j / nn, y0 + (y1 - y0) * (j + 1) / nn; va, vb = (j % 2 / 2, j % 2 / 2 + .5) if lod < 2 else (0, 1)
        for i in range(k):
            u0, u1 = -1.86 + 3.72 * i / k, -1.86 + 3.72 * (i + 1) / k; c = lambda x, y: max(-w(y), min(w(y), x)); P = [(c(u0, a), a, va), (c(u1, a), a, va), (c(u1, b), b, vb), (c(u0, b), b, vb)]
            if P[1][0] - P[0][0] < .01: continue
            sisi(m, [V(x, y, .03) for x, y, _ in P], V(0, 0, 1), 'kisi_kotak', [((x - u0) / (u1 - u0), v) for x, _, v in P])
    return m
def nd_kisi(lod): return nd_kisi_apa('nd_kisi', lod)
def nd_kisi_selatan(lod): return nd_kisi_apa('nd_kisi_selatan', lod)


def nd_rak(lod, rangka='emas', punggung='kisi_emas'):
    """rak mushaf bermuka dua: punggung berkisi (kuningan) atau papan (kayu), tiga papan, deret mushaf hijau muda. Tanpa tulisan"""
    m = Mesh(); W, D = 1.8, .22; kot(m, -W, W, .1, 1.6, -.02, .02, punggung, punggung == 'kisi_emas', alas=False)
    if lod == 2: kot(m, -W, W, .1, 1.1, -D, D, 'mushaf', True, alas=False); return m
    for x in (-W, 0, W): kot(m, x - .04, x + .04, 0, 1.7, -D - .02, D + .02, rangka, alas=False)
    kot(m, -W - .04, W + .04, 1.6, 1.68, -D - .02, D + .02, rangka)
    if rangka == 'emas':      # rak kuningan: panel kerawang di bawah dan di atas, dua papan mushaf di antaranya
        for z, n in ((D + .005, V(0, 0, 1)), (-D - .005, V(0, 0, -1))):
            for y0, y1, v0, v1 in ((.1, .55, .1, .39), (1.38, 1.6, .22, .36)):
                for x0, x1 in ((-W, -W / 2), (-W / 2, 0), (0, W / 2), (W / 2, W)): sisi(m, [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], n, 'kisi_kuningan', [(0, v0), (1, v0), (1, v1), (0, v1)])
    for y in (.15, .62, 1.09) if rangka != 'emas' else (.58, .98, 1.34):
        kot(m, -W, W, y, y + .04, -D, D, rangka)
        if rangka == 'emas' and y > 1.3: continue
        for z0, z1 in ((.03, D - .02), (-D + .02, -.03)):
            for x0, x1 in ((-1.7, -.95), (-.85, -.1), (.1, .85), (.95, 1.7)) if lod == 0 else ((-1.7, -.1), (.1, 1.7)): kot(m, x0, x1, y + .04, y + (.3 if rangka != 'emas' else .24), z0, z1, 'mushaf', True, alas=False)
    return m


def nd_mihrab_utsmani(lod):
    """Mihrab Utsmani: ceruk lempeng marmer putih berpita papan merah, kubah zigzag dalam panel tatahan hitam-putih bergaris hitam, empat keping di kiri kanannya di atas ubin bunga, pita hijau yang menyambung dengan pita dinding, dan mawar batu merah muda di atasnya"""
    buang = lambda q: q['n'] in ('samping', 'atas', 'bingkai', 'pita', 'sisi_bawah', 'tiang')
    m = ubah_rhino('nd_mihrab_utsmani', lod, lambda q: None if buang(q) else {**q, 'uv': {'kelopak': 'papan_marmer', 'mozaik': 'papan_marmer', 'pita_emas': 'papan_marmer'}.get(q['uv'], q['uv'])}); N = V(0, 0, 1); D = .45; k = 120 if lod == 0 else 60 if lod == 1 else 12
    for v in m.v: v.z *= .5      # badannya hanya menonjol 45 cm dari dinding
    for s in (-1, 1):
        S = lambda a, b: sorted((s * a, s * b)); kot(m, *S(.9, 1.17), 0, 2.7, .04, D, 'marmer_muda'); kot(m, *S(.86, 1.26), 0, .4, .04, D + .16, 'marmer_muda')
        sisi(m, [V(s * 1.69, 2.7, .02), V(s * 1.69, 2.7, D), V(s * 1.69, 5.04, D), V(s * 1.69, 5.04, .02)], V(s, 0, 0), 'gading_tua'); x0, x1 = S(1.17, 1.69); sisi(m, [V(x0, 2.7, .02), V(x1, 2.7, .02), V(x1, 2.7, D), V(x0, 2.7, D)], V(0, -1, 0), 'gading_tua')
        x0, x1 = S(.91, 1.16); lod < 2 and sisi(m, [V(x0, 2.14, D + .006), V(x1, 2.14, D + .006), V(x1, 2.44, D + .006), V(x0, 2.44, D + .006)], N, 'pita_medali', [(0, 0), (.16, 0), (.16, 1), (0, 1)])
        if lod < 2:      # alas miring, tiang ramping, dan kepalanya
            x0, x1 = S(.86, 1.26); sisi(m, [V(x0, .4, D + .16), V(x1, .4, D + .16), V(x1 - s * .05 if s > 0 else x1, .56, D + .01), V(x0 if s > 0 else x0 + .05, .56, D + .01)], V(0, .5, 1), 'marmer_muda')
            putar(m, [(.05, .5), (.036, .56), (.036, 2.3), (.055, 2.36), (.034, 2.4), (.06, 2.52)] if lod == 0 else [(.036, .5), (.036, 2.4), (.06, 2.52)], 8 if lod == 0 else 4, V(s * .99, 0, D + .06), 'marmer_muda'); kot(m, *S(.9, 1.2), 2.6, 2.7, .04, D + .05, 'marmer_muda')
        # empat keping di atas ubin bunga, lalu pita hijau tegak
        x0, x1 = S(1.69, 2.15); kol = lambda j: [(j / 2, 0), (j / 2 + .5, 0), (j / 2 + .5, 1), (j / 2, 1)]
        for j, y0 in ((0, 4.145), (1, 2.93)): sisi(m, [V(x0, y0, .115), V(x1, y0, .115), V(x1, y0 + 1.215, .115), V(x0, y0 + 1.215, .115)], N, 'keping', kol(j))
        for a_, b_ in ((2.15, 2.21), (2.53, 2.59)):
            x0, x1 = S(a_, b_)
            for y0, y1 in ((2.93, 4.33), (4.33, 5.74)): lod < 2 and sisi(m, [V(x0, y0, .118), V(x1, y0, .118), V(x1, y1, .118), V(x0, y1, .118)], N, 'pita_bunga', [(0, 0), (0, 1), (1, 1), (1, 0)])
        x0, x1 = S(2.18, 2.56)
        for y0, y1 in ((2.93, 4.33), (4.33, 5.74)): sisi(m, [V(x0, y0, .113), V(x1, y0, .113), V(x1, y1, .113), V(x0, y1, .113)], N, 'pita_hijau', [(0, 0), (0, 1), (1, 1), (1, 0)])
        x0, x1 = S(0, 2.18); sisi(m, [V(x0, 5.4, .113), V(x1, 5.4, .113), V(x1, 5.74, .113), V(x0, 5.74, .113)], N, 'pita_hijau', SEGI); sisi(m, [V(x0, 5.04, .115), V(x1, 5.04, .115), V(x1, 5.36, .115), V(x0, 5.36, .115)], N, 'pita_bunga', [(0, 0), (.9, 0), (.9, 1), (0, 1)]); lod < 2 and sisi(m, [V(x0, 5.35, .118), V(x1, 5.35, .118), V(x1, 5.41, .118), V(x0, 5.41, .118)], N, 'pita_bunga', SEGI); lod < 2 and sisi(m, [V(x0, 5.72, .118), V(x1, 5.72, .118), V(x1, 5.78, .118), V(x0, 5.78, .118)], N, 'pita_bunga', SEGI)
        # garis hitam panel tatahan: tebal di tepi, tipis di dalamnya, dengan potongan hitam di antara keduanya
        for d, w in ((.02, .022), (.19, .013)) if lod < 2 else ((.02, .03),): X, Y0, Y1 = s * (1.69 - d), 2.72 + (d > .1) * .02, 5.04 - d; strip(m, V(X, Y0, D + .014), V(X, Y1, D + .014), N, w, 'hitam'); strip(m, V(0, Y1, D + .014), V(X, Y1, D + .014), N, w, 'hitam')
        if lod < 2:
            sisi(m, [V(S(1.5, 1.67)[0], 2.71, D + .008), V(S(1.5, 1.67)[1], 2.71, D + .008), V(S(1.5, 1.67)[1], 5.02, D + .008), V(S(1.5, 1.67)[0], 5.02, D + .008)], N, 'papan_putih'); x0, x1 = S(0, 1.5); sisi(m, [V(x0, 4.85, D + .008), V(x1, 4.85, D + .008), V(x1, 5.02, D + .008), V(x0, 5.02, D + .008)], N, 'papan_putih')
            for y in (3.0, 3.75, 4.5): kot(m, *S(1.55, 1.63), y - .2, y + .2, D, D + .016, 'hitam', alas=False)
            for x in (.35, 1.05): kot(m, *S(x - .2, x + .2), 4.895, 4.975, D, D + .016, 'hitam', alas=False)
            for r_, z, reg in ((.27, D + .018, 'emas'), (.25, D + .024, 'keping')): sisi(m, [V(s * 1.18 + r_ * math.cos(i / 16 * math.tau), 4.52 + r_ * math.sin(i / 16 * math.tau), z) for i in range(16)], N, reg, [((72 + 17 * math.cos(i / 16 * math.tau)) / 96, 1 - (39.8 - 23.6 * math.sin(i / 16 * math.tau)) / 176) for i in range(16)])
    if lod < 2:      # papan merah dan medali mengelilingi ceruk
        q = 8 if lod == 0 else 4; L = [(.885 * math.cos(i / q * math.pi), D - .39 * math.sin(i / q * math.pi)) for i in range(q + 1)]
        for i in range(q): (xa, za), (xb, zb) = L[i], L[i + 1]; sisi(m, [V(xa, 2.14, za), V(xb, 2.14, zb), V(xb, 2.44, zb), V(xa, 2.44, za)], V(-(xa + xb) / 2, 0, D + .1 - (za + zb) / 2), 'pita_medali', [(.72 - .44 * i / q, 0), (.72 - .44 * (i + 1) / q, 0), (.72 - .44 * (i + 1) / q, 1), (.72 - .44 * i / q, 1)])
    # bidang setengah lingkaran di atas mihrab: tepi ubin bunga, isi ubin biru, menutup jendela petak ini
    h = 16 if lod == 0 else 8; L = lambda r, i, z: V(r * math.cos(i / h * math.pi), 6.0 + r * math.sin(i / h * math.pi) * 1.16, z)
    for i in range(h): sisi(m, [L(2.12, i, .125), L(2.3, i, .125), L(2.3, i + 1, .125), L(2.12, i + 1, .125)], N, 'pita_bunga', [((i % 2) / 2, 0), ((i % 2) / 2, 1), ((i % 2 + 1) / 2, 1), ((i % 2 + 1) / 2, 0)])
    for s in (-1, 1):
        for a_, b_, u in ((0, 1.3325, 1), (1.3325, 2.3, .726)): (x0, x1), g = sorted((s * a_, s * b_)), [(0, .5), (u, .5), (u, .68), (0, .68)]; sisi(m, [V(x0, 5.76, .11), V(x1, 5.76, .11), V(x1, 6, .11), V(x0, 6, .11)], N, 'ubin_biru', g)
    for x0, x1 in ((-1.3325, 0), (0, 1.3325)):      # menutup jendela petak ini dengan ubin yang segaris dengan ubin dindingnya
        for y0, y1, v0 in ((6, 6.425, .679), (6.425, 7.75, 0), (7.75, 9.075, 0)): sisi(m, [V(x0, y0, .12), V(x1, y0, .12), V(x1, y1, .12), V(x0, y1, .12)], N, 'ubin_biru', [(0, v0), (1, v0), (1, 1), (0, 1)])
    # mawar batu merah muda berkelopak dua puluh dan bergaris luar hitam, medali kerawang di tengahnya
    Y = 6.98; kel = lambda r, i: r * (.84 + .2 * abs(math.sin(i / k * 10 * math.tau)) ** .6) if lod < 2 else r; C2 = lambda r, z: [V(kel(r, i) * math.cos(i / k * math.tau), Y + kel(r, i) * math.sin(i / k * math.tau), z) for i in range(k)]; B2 = lambda r, z, q=20: [V(r * math.cos(i / q * math.tau), Y + r * math.sin(i / q * math.tau), z) for i in range(q)]
    sisi(m, C2(.99, .128), N, 'hitam'); sisi(m, C2(.92, .14), N, 'batu_muda')
    if lod < 2:
        sisi(m, B2(.57, .146), N, 'gading_tua'); sisi(m, B2(.53, .15), N, 'batu_muda'); q = B2(.44, .154); sisi(m, q, N, 'roset', [(.5 + (p.x / .44) / 2, .5 + ((p.y - Y) / .44) / 2) for p in q])
        if lod == 0: [strip(m, V(.6 * math.cos(a_), Y + .6 * math.sin(a_), .15), V(.84 * math.cos(a_), Y + .84 * math.sin(a_), .15), N, .012, 'gading_tua') for a_ in ((i + .5) / 20 * math.tau for i in range(20))]
    # panel batu di kiri kanan mawar: sisi dalamnya melengkung mengikuti mawar, sisi luarnya mengikuti lengkung dinding, dengan segitiga berukir di tengahnya
    if lod < 2:
        e = 6 if lod == 0 else 3
        for s in (-1, 1):
            for g, z, reg in ((.05, .129, 'hitam'), (0, .141, 'batu_muda')):
                dlm = [V(s * (1.12 - g) * math.cos(t), Y + (1.12 - g) * math.sin(t), z) for t in (-.93 + i / e * 1.55 for i in range(e + 1))]; lr = [V(s * (1.96 + g) * math.cos(t), 6.0 + (1.96 + g) * 1.16 * math.sin(t), z) for t in (.04 + i / e * .91 for i in range(e + 1))]; [sisi(m, [dlm[i], lr[i], lr[i + 1], dlm[i + 1]], N, reg) for i in range(e)]
            for g, z, reg in ((.03, .147, 'hitam'), (0, .153, 'gading_tua')): sisi(m, [V(s * (1.2 - g), 6.24 - g, z), V(s * (1.72 + g * 1.4), 6.24 - g, z), V(s * (1.3 - g), 7.1 + g * 1.6, z)], N, reg)
            if lod == 0: pita(m, [V(s * (1.38 + .13 * (1 - t / 13) * math.cos(t)), 6.46 + .13 * (1 - t / 13) * math.sin(t), .158) for t in range(12)], N, .014, 'batu_muda')
    return m


def nd_dakka(lod):
    """Dakkatul Aghwat: alas dan karpet dari Rhino, tonggak persegi berkepala bulat, dan pagar kuningan rapat yang jerujinya bersambung lengkung di atas dan di bawah"""
    m = ubah_rhino('nd_dakka', lod, lambda q: None if q['n'] in ('tonggak', 'rel', 'jeruji') else {**q, 'uv': 'krem' if q['uv'] in ('marmer', 'marmer_muda') else q['uv']}); XS = (-7.1, -4.733, -2.367, 0, 2.367, 4.733, 7.1); T = [(x, z) for z in (-1.8, 1.8) for x in XS] + [(x, 0) for x in (-7.1, 7.1)]
    for x, z in T:
        for b, y0, y1 in ((.13, .5, .62), (.1, .62, 1.42), (.135, 1.42, 1.5)) if lod == 0 else ((.11, .5, 1.5),): kot(m, x - b, x + b, y0, y1, z - b, z + b, 'krem', alas=y0 > .6)
        if lod < 2: putar(m, [(.05, 1.5), (.045, 1.54), (.085, 1.61), (.07, 1.68), (0, 1.74)] if lod == 0 else [(.05, 1.5), (.085, 1.6), (.06, 1.7), (0, 1.74)], 8 if lod == 0 else 5, V(x, 0, z), 'krem')
    ruas = [(V(a, 0, z), V(b, 0, z)) for z in (-1.8, 1.8) for a, b in zip(XS, XS[1:])] + [(V(x, 0, a), V(x, 0, b)) for x in (-7.1, 7.1) for a, b in ((-1.8, 0), (0, 1.8))]
    for a, b in ruas:
        d = (b - a).normalized(); n = V(-d.z, 0, d.x); P, R = a + d * .1, b - d * .1; J = (R - P).length
        if lod == 2: dua(m, [P + V(0, .6, 0), R + V(0, .6, 0), R + V(0, 1.3, 0), P + V(0, 1.3, 0)], n, 'kisi_emas', SEGI); continue
        for y in (.6, 1.3): strip(m, P + V(0, y, 0), R + V(0, y, 0), n, .022, tebal=.04)
        q = round(J / (.14 if lod == 0 else .42)); w = J / q
        for i in range(q):
            c = P + d * (w * (i + .5)); strip(m, c + V(0, .6, 0), c + V(0, 1.3, 0), n, .009 if lod == 0 else .016)
            if lod == 0 and i < q - 1:      # lengkung menghubungkan tiap jeruji dengan dua jeruji di sebelahnya
                for y, g in ((1.17, 1), (.73, -1)): pita(m, [c + d * (w / 2 - w * .98 * math.cos(t)) + V(0, y + g * .12 * math.sin(t), 0) for t in (0, math.pi / 3, 2 * math.pi / 3, math.pi)], n, .008)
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
        def bilah(a, b, w=.017):
            d = b - a; e = V(-d.y, d.x, 0).normalized() * w; dua(m, [a - e, b - e, b + e, a + e], V(0, 0, 1), 'emas')
        if lod == 2: dua(m, [V(s * W, 4.3, 0), V(s * (W - 1.0), 4.3, 0), V(s * W, 3.3, 0)], V(0, 0, 1), 'kisi_emas', [(0, 1), (.9, 1), (0, .1)])
        else:
            q = 9 if lod == 0 else 5; O = lambda r, i: V(s * (W - 1.12 + r * math.cos(i / q * math.pi / 2)), 3.18 + r * math.sin(i / q * math.pi / 2), 0)
            for r_ in (1.02, .84) if lod == 0 else (.93,): [bilah(O(r_, i), O(r_, i + 1), .022) for i in range(q)]
            for i in range(1, q): a = O(1.02, i); bilah(a, V(s * W, a.y, 0) if i < q / 2 else V(a.x, 4.3, 0), .012)
            if lod == 0:
                for i in range(q): bilah(O(.84, i), O(1.02, i + 1), .012)
                for x, y, r_ in ((W - .2, 4.1, .13), (W - .42, 4.14, .08), (W - .14, 3.86, .08)): [bilah(V(s * x + r_ * math.cos(t / 8 * math.tau), y + r_ * math.sin(t / 8 * math.tau), 0), V(s * x + r_ * math.cos((t + 1) / 8 * math.tau), y + r_ * math.sin((t + 1) / 8 * math.tau), 0), .014) for t in range(8)]
                for x, r_ in ((.72, .2), (1.08, .14), (1.36, .1)): [bilah(V(s * (x + r_ * (1 - t / 13) * math.cos(t * .62)), 4.94 + r_ + r_ * (1 - t / 13) * math.sin(t * .62), 0), V(s * (x + r_ * (1 - (t + 1) / 13) * math.cos((t + 1) * .62)), 4.94 + r_ + r_ * (1 - (t + 1) / 13) * math.sin((t + 1) * .62), 0), .02) for t in range(11)]
        if lod < 2: dua(m, [V(s * 1.5, 4.92, 0), V(s * .42, 4.92, 0), V(s * .5, 5.3, 0)], V(0, 0, 1), 'emas')
    if lod < 2:
        if lod == 0:
            for i in range(13): a = math.pi * (.14 + .72 * i / 12); u = .62 + .2 * math.sin(a) ** 6; dua(m, [V(.44 * math.cos(a - .075), 5.42 + .44 * math.sin(a - .075), 0), V(.44 * math.cos(a + .075), 5.42 + .44 * math.sin(a + .075), 0), V(u * math.cos(a + .03), 5.42 + u * math.sin(a + .03), 0), V(u * math.cos(a - .03), 5.42 + u * math.sin(a - .03), 0)], V(0, 0, 1), 'emas')
        for z, n in ((.03, V(0, 0, 1)), (-.03, V(0, 0, -1))): sisi(m, [V(.46 * math.cos(i / 9 * math.pi), 5.42 + .46 * math.sin(i / 9 * math.pi), z * .3) for i in range(18)], n, 'emas'); sisi(m, [V(.39 * math.cos(i / 9 * math.pi), 5.42 + .39 * math.sin(i / 9 * math.pi), z) for i in range(18)], n, 'hijau_tua')
    return m


def nd_mimbar(lod):
    """mimbar: rangka Rhino dengan daun pintu berjalinan bintang, paku kuningan timbul, pagar kerawang di atas rel tangga, dan mahkota kecil"""
    m = ubah_rhino('nd_mimbar', lod, lambda q: {**q, 'uv': 'pintu_mimbar'} if q['uv'] == 'pintu' else q); N = V(0, 0, 1)
    if lod == 2: return m
    for s in (-1, 1):      # pagar kerawang: kisi lengkung di antara rel dan sisi tangga
        A0, B0 = V(s * .7, 1.32, 3.2), V(s * .7, 3.3, .08); n = V(s, 0, 0); k = 16 if lod == 0 else 6
        strip(m, A0 + V(0, .36, 0), B0 + V(0, .36, 0), n, .02, tebal=.05); strip(m, A0, B0, n, .02, tebal=.05)
        for i in range(k + 1): p = A0.lerp(B0, i / k); strip(m, p, p + V(0, .36, 0), n, .011)
        if lod: continue
        for i in range(k):
            c = A0.lerp(B0, (i + .5) / k) + V(0, .18, 0); O = [c + V(0, .075 * math.sin(j * math.tau / 8), .075 * math.cos(j * math.tau / 8)) for j in range(8)]; pita(m, O, n, .009, tutup=True)
            for g in (-1, 1): strip(m, c + V(0, g * .075, 0), c + V(0, g * .18, 0), n, .009)
    if lod == 0:
        for x in (-.33, .33):
            for y in (1.17, 1.71, 2.25):      # bintang timbul di pusat jalinan pintu
                T = [V(x + r * math.cos(j * math.pi / 8), y + r * math.sin(j * math.pi / 8), 3.465) for j, r in ((j, .1 if j % 2 == 0 else .055) for j in range(16))]; [sisi(m, [T[j], T[(j + 1) % 16], V(x, y, 3.5)], N, 'emas') for j in range(16)]
        for x in (-.05, .05): kot(m, x - .012, x + .012, 1.62, 1.8, 3.46, 3.5, 'emas')
    return m


SENDIRI = {'nd_mimbar': nd_mimbar, 'nd_mihrab_sulaimani': nd_mihrab_sulaimani, 'nd_dakka': nd_dakka, 'nd_pendingin': nd_pendingin, 'nd_kisi': nd_kisi, 'nd_kisi_selatan': nd_kisi_selatan, 'nd_mihrab_utsmani': nd_mihrab_utsmani, 'nd_lampu_lama': nd_lampu_lama, 'nd_kubah_lama': nd_kubah_lama, 'nd_tiang_raudhah': nd_tiang_raudhah, 'nd_tiang_lama': nd_tiang_lama, 'nd_kiblat': nd_kiblat, 'nd_pintu_lama': nd_pintu_lama, 'nd_balok': nd_balok, 'nd_mihrab_nabawi': nd_mihrab_nabawi, 'nd_gapura': nd_gapura, 'nd_rak': nd_rak, 'nd_rak_kayu': nd_rak_kayu, 'nd_kipas': nd_kipas, 'nd_langit_lama': nd_langit_lama, 'nd_tutup': nd_tutup, 'nd_tiang': nd_tiang, 'nd_lengkung': nd_lengkung, 'nd_plafon': nd_plafon, 'nd_lampu': nd_lampu, 'nd_kubah_geser': nd_kubah_geser, 'nd_dinding': nd_dinding, 'nd_ruang_kubah': nd_ruang_kubah}; SEARAH = ('nd_kisi', 'nd_kisi_selatan', 'nd_mihrab_nabawi', 'nd_mihrab_sulaimani', 'nd_mihrab_utsmani', 'nd_mimbar', 'nd_kiblat')
def buat(n, l): return pisah(SENDIRI[n](l) if n in SENDIRI else baca_rhino(os.path.join(RH, f'interior_{n}.json'), l, uv_kubah if n == 'nd_kubah_lama' else uv, bahan=lambda q: 'dalam' if q['b'] == 'quba' else q['b'], cermin_z=n not in SEARAH))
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
          'nd_mihrab_sulaimani': (-2, -33), 'nd_mihrab_utsmani': (14, -15), 'nd_mimbar': (8, -33), 'nd_mukabbariyah': (8, -45), 'nd_kiblat': (3, -15), 'nd_dakka': (35, -55), 'nd_pintu_lama': (-44, -35)}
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
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=74, export_extras=True, export_animations=False, export_cameras=False, export_lights=False,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
print('SELESAI', os.path.getsize(path))

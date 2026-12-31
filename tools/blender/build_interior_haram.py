# Interior Masjidil Haram: modul berulang ruang salat dan Mas'a, dengan cahaya statis yang di-bake.
#
#   python tools/blender/build_interior_haram.py <folder keluaran> [--rhino <folder json>] [--cepat]      (modul bpy, Pillow, numpy)
# lalu salin interior_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/interior_haram.glb
#
# Bentuk parametrik (dua gaya lantai dasar: lengkungan, kepala tiang dan plafon; balok; lengkungan dan kapital lantai atas sayap; lengkung lorong; sisi dalam
# kubah) berasal dari Grasshopper:
# tools/rhino/interior.py menulis tools/rhino/out/interior_<modul>.json, dan berkas ini merapikannya menjadi mesh tiga tingkat detail.
# Benda sederhana (karpet saf, sekat, pagar kaca, tonggak jalur, rangka papan gantung) dibuat di sini. Nama simpul di GLB berawalan ih_.
# Cahaya: lampu dan panel plafon dihitung Cycles dalam susunan 3 x 3 petak, lalu disimpan sebagai warna titik (COLOR_0) tiap modul dan
# dikalikan ke tekstur lantai. Di permainan tidak ada lampu atau bayangan realtime untuk benda-benda ini.
# Sumbu modul: x sepanjang dinding (tengah modul di 0), y ke atas, z tegak lurus dinding. Ukuran dan warna: docs/UKURAN.md.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import Vector, kdtree
from asetlib import Atlas, Mesh, V, baca_rhino, pbr, save_set, side_frame, to_object, tris, world_frame, noise
from PIL import Image

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True)
RH = os.path.abspath(ARG[ARG.index('--rhino') + 1]) if '--rhino' in ARG else os.path.join(HERE, '../rhino/out')
CEPAT = '--cepat' in ARG
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
ORN = json.load(open(os.path.join(HERE, '../rhino/ornamen.json'), encoding='utf8'))
# ukuran modul dari Rhino (tools/rhino/interior.json), dipakai untuk susunan bake
PARAM = json.load(open(os.path.join(HERE, '../rhino/interior.json'), encoding='utf8'))['modul']
BAY, H = PARAM['riwaq']['bentang'], 9.9
PENDENTIF = json.load(open(os.path.join(HERE, '../rhino/out/ukir_pendentif.json'), encoding='utf8'))['ukuran']

# ---------------------------------------------------------------- atlas
GD, GM, GL = (142, 102, 34), (222, 174, 74), (250, 222, 140); LG = 150
PUTIH, KREM, SAGE, ABU = (243, 240, 232), (236, 229, 212), (205, 214, 196), (176, 178, 182)
KREM_C = (238, 229, 206)
HIJAU_K, HIJAU_T, HIJAU_M = (30, 106, 76), (22, 84, 60), (66, 150, 112)       # karpet: dasar, gelap, motif
A = Atlas(1024)
A.region('muka', 0, 0, 512, 176); A.region('batu', 0, 184, 512, 48); A.region('pita', 0, 240, 512, 48)
A.region('panel', 0, 296, 256, 256); A.region('kisi', 560, 640, 248, 248); A.region('kayu', 784, 128, 120, 120); A.region('zigzag', 520, 0, 256, 24); A.region('relung', 520, 32, 256, 48); A.region('langit_kubah', 0, 600, 416, 416); A.region('batu_merah', 424, 600, 128, 416)
for i, n in enumerate(('emas', 'putih', 'hijau', 'abu', 'gelap', 'bingkai', 'merah', 'logam', 'krem', 'sage', 'cokelat', 'emas_tua')): A.region(n, 950, i * 60, 52, 52)
# dua gaya lantai dasar: akhiran _c = perluasan Saudi pertama (krem, garis emas), _f = sayap Raja Fahd (putih)
A.region('muka_c', 264, 296, 440, 150); A.region('muka_f', 264, 452, 440, 142); A.region('panel_f', 712, 296, 228, 228); A.region('ceruk_c', 520, 92, 88, 196); 
# foto muka halus kepala tiang (foto_tiang), untuk jarak sedang: kepala dan ceruknya, setengah muka
for n, k in {'foto_kepala_c': (784, 0, 96, 60), 'foto_kepala_f': (784, 64, 96, 60), 'foto_kepala_a': (712, 532, 96, 52), 'foto_ceruk_c': (848, 720, 96, 84), 'foto_ceruk_f': (848, 530, 90, 186), 'foto_ceruk_a': (616, 92, 88, 138), 'ceruk_p': (616, 236, 40, 40), 'ceruk_k': (664, 236, 40, 40)}.items(): A.region(n, *k)
A.region('relung_c', 560, 900, 256, 48); A.region('lis_c', 560, 956, 256, 22); A.region('pita_f', 560, 984, 256, 32)


def fill(n, col, h, r, m, A_=None): a = A_ or A; a.poly(a.pen(n)([(-.004, -.004), (1.004, -.004), (1.004, 1.004), (-.004, 1.004)]), col, h, r, m)


def px(n, pts):
    _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])


def star(n, x, y, r, w, col=GM, h=215, m=LG, k=.54, pts=8, solid=False, rough=90):
    p = px(n, [(x + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k), y + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k)) for i in range(pts * 2 + 1)])
    if solid: A.poly(p, col, h, rough, m)
    else: A.line(p + [p[1]], w, col, h, rough, m)


def lancip(r, y0, y1, n):
    left = [(-r * math.cos(i / n * math.pi / 2) ** .92, y0 + (y1 - y0) * (.86 * math.sin(i / n * math.pi / 2) + .14 * (i / n) ** 2.2)) for i in range(n + 1)]
    return left + [(-x, y) for x, y in reversed(left[:-1])]


for n, c, h, r, m in (('emas', GM, 128, 75, LG), ('putih', PUTIH, 128, 80, 0), ('hijau', (16, 74, 62), 128, 110, 0), ('abu', ABU, 128, 100, 0), ('gelap', (70, 74, 84), 128, 100, 0),
                      ('bingkai', (232, 222, 196), 128, 120, 0), ('merah', (126, 58, 44), 128, 120, 0), ('logam', (196, 198, 202), 128, 60, 210), ('krem', KREM_C, 128, 95, 0), ('sage', (186, 184, 162), 128, 120, 0), ('cokelat', (112, 74, 52), 128, 140, 0), ('emas_tua', (150, 122, 56), 128, 90, LG)): fill(n, c, h, r, m)

# muka di atas lengkungan: ukiran sulur putih menonjol di atas dasar kelabu kehijauan, dan dua medali emas. Medali aslinya bertulisan; di sini KOSONG
DASAR = (214, 215, 202)
fill('muka', DASAR, 70, 120, 0)
def ikal(n, x, y, r, a0, arah, w=4.2, warna=PUTIH):
    """satu ikal sulur dengan dua daun"""
    p = [(x + r * (1 - t / 9) * math.cos(a0 + arah * t * .62), y + r * (1 - t / 9) * math.sin(a0 + arah * t * .62)) for t in np.linspace(0, 8.2, 26)]; A.line(px(n, p), w, warna, 205, 95, 0)
    for t in (0, 9, 16): (ax, ay), g = p[t], a0 + arah * t * .2; A.poly(px(n, [(ax, ay), (ax + 8 * math.cos(g - .5), ay + 8 * math.sin(g - .5)), (ax + 14 * math.cos(g), ay + 14 * math.sin(g)), (ax + 8 * math.cos(g + .5), ay + 8 * math.sin(g + .5))]), warna, 195, 95, 0)
for j in range(4):
    for i in range(11): ikal('muka', 14 + i * 48.4 + (24 if j % 2 else 0), 24 + j * 43, 21, (i + j) * 1.57, 1 if (i + j) % 2 else -1)
for j in range(3):
    for i in range(21): A.poly(px('muka', [(12 + i * 24.4 + a, 46 + j * 43 + b) for a, b in ((-5, 0), (0, -4), (5, 0), (0, 4))]), PUTIH, 185, 100, 0)
for a, b in (((6, 6), (506, 6)), ((6, 6), (6, 176)), ((506, 6), (506, 176))): A.line(px('muka', [a, b]), 11, PUTIH, 215, 90, 0); A.line(px('muka', [a, b]), 3, (168, 172, 160), 90, 110, 0)
for x in (92, 420):
    q = [(x + math.cos(t) * 23, 46 + math.sin(t) * 23) for t in np.linspace(0, 2 * math.pi, 41)]; A.poly(px('muka', [(x + (a - x) * 1.25, 46 + (b - 46) * 1.25) for a, b in q]), PUTIH, 200, 95, 0); A.poly(px('muka', q), GM, 225, 80, LG); A.line(px('muka', [(x + (a - x) * .8, 46 + (b - 46) * .8) for a, b in q]), 2, GD, 150, 100, LG)

# pita lengkung: batu putih berukir daun berulang di antara dua lis
fill('batu', (222, 220, 208), 90, 110, 0)
for i in range(32):
    x = i * 16; A.poly(px('batu', [(x + 2, 40), (x + 2, 22), (x + 8, 9), (x + 14, 22), (x + 14, 40)]), PUTIH, 200, 90, 0); A.line(px('batu', [(x + 8, 14), (x + 8, 38)]), 1.6, (188, 186, 172), 90, 110, 0)
for y in (3, 45): A.line(px('batu', [(0, y), (512, y)]), 5, (250, 248, 240), 215, 85, 0)

# pita di bawah balok dan di pelipit plafon: jalinan putih, garis emas tipis di kedua tepinya
fill('pita', DASAR, 80, 115, 0)
for y in (4, 44): A.line(px('pita', [(-2, y), (514, y)]), 5, PUTIH, 215, 85, 0)
for y in (9, 39): A.line(px('pita', [(-2, y), (514, y)]), 1.6, GM, 190, 80, LG)
for i in range(22):
    x = i * 24
    for s in (1, -1): A.line(px('pita', [(x + t, 24 + s * math.sin(t / 24 * math.pi) * (10 if i % 2 else -10)) for t in range(0, 25, 2)]), 3.6, PUTIH, 205, 90, 0)
    A.poly(px('pita', [(x + 6, 24), (x + 12, 19), (x + 18, 24), (x + 12, 29)]), PUTIH, 195, 95, 0)

# cangkang kubah dilihat dari bawah: bintang bersinar 16 sudut dari garis emas di atas plester gading. Motifnya karangan sendiri menurut gaya foto; aslinya belum berfoto
fill('langit_kubah', (240, 234, 216), 128, 130, 0)
def kutub(r, t): return (208 + r * 200 * math.cos(t), 208 + r * 200 * math.sin(t))
K16 = math.pi / 8
for r0, r1, r2, c in ((.98, .74, .60, (196, 214, 200)), (.60, .44, .30, (226, 200, 150))):
    for i in range(16):
        t = i * K16; A.poly(px('langit_kubah', [kutub(r0, t), kutub(r1, t + K16 / 2), kutub(r2, t), kutub(r1, t - K16 / 2)]), c, 110, 130, 0); A.line(px('langit_kubah', [kutub(r0, t), kutub(r1, t + K16 / 2), kutub(r2, t), kutub(r1, t - K16 / 2), kutub(r0, t)]), 2.6, GM, 200, 90, LG)
        A.line(px('langit_kubah', [kutub(r1, t + K16 / 2), kutub(r0, t + K16 / 2)]), 2.2, GM, 195, 90, LG)
for r, w in ((.985, 5), (.60, 4), (.27, 4)): A.line(px('langit_kubah', [kutub(r, k / 64 * 2 * math.pi) for k in range(66)]), w, GM, 205, 85, LG)
for i in range(16): t = i * K16; A.poly(px('langit_kubah', [kutub(.25, t), kutub(.12, t + K16 / 2), kutub(.05, t), kutub(.12, t - K16 / 2)]), GM, 200, 85, LG)

# kisi sekat area salat wanita: anyaman girih kayu (dicat lebih dulu: ujung anyamannya melewati bidangnya dan ditutup pita `relung_c`)
fill('kisi', (96, 70, 44), 40, 170, 0)
for i in range(5):
    for j in range(5):
        for g in ORN['girih']: A.line(px('kisi', [((i + a) * 62 - 31, (j + b) * 62 - 31) for a, b in g]), 4.2, (176, 134, 84), 200, 140, 0)
A.line(px('kisi', [(0, 0), (248, 0), (248, 248), (0, 248), (0, 0)]), 16, (150, 112, 68), 220, 130, 0)

# pita zigzag dan pita relung kecil kapital
fill('zigzag', (246, 243, 235), 150, 85, 0)
for j in range(2): A.line(px('zigzag', [(i * 8, 8 + j * 9 + (4 if i % 2 else -4)) for i in range(33)]), 2.6, (176, 176, 164), 60, 120, 0)
for n, dasar, celah, puncak in (('relung', (246, 244, 238), (176, 172, 158), 9), ('relung_c', KREM_C, (178, 166, 134), 5)):       # tiga relung per setengah muka
    fill(n, dasar, 160, 85, 0)
    for i in range(3):
        x = i * 85.3; A.poly(px(n, [(x + 20, 41), (x + 20, 24), (x + 26, 15), (x + 43, puncak), (x + 60, 15), (x + 66, 24), (x + 66, 41)]), celah, 40, 130, 0); A.line(px(n, [(x + 33, 41), (x + 33, 25), (x + 43, 17), (x + 53, 25), (x + 53, 41)]), 4, tuple(c - 14 for c in dasar), 110, 100, 0)
        A.line(px(n, [(x, 3), (x, 46)]), 2, tuple(c - 26 for c in dasar), 90, 100, 0)
    for y in (2, 46): A.line(px(n, [(0, y), (256, y)]), 3, tuple(min(255, c + 6) for c in dasar), 210, 80, 0)

# ---------------- dua gaya lantai dasar (referensi/interior/haram: haram-00 dan 01 = _c, haram-03 dan 05 = _f). Motif karangan sendiri menurut gaya foto; medalinya KOSONG
def sulur(n, dasar, motif, celah, w, h, medali, tebal):
    fill(n, dasar, 70, 120, 0); L = 34
    for r_ in range(int(h / L) + 1):
        for c_ in range(int(w / (L * 1.18)) + 1):
            x, y = 14 + c_ * L * 1.18 + (L * .59 if r_ % 2 else 0), 16 + r_ * L; ikal(n, x, y, 16, (r_ + c_) * 1.57, 1 if (r_ + c_) % 2 else -1, tebal, motif)
            A.poly(px(n, [(x + 20 + a, y + 17 + b) for a, b in ((-6, 0), (0, -4), (6, 0), (0, 4))]), celah, 150, 100, 0)
    # gambar melar: bidangnya 5,03 m x 2,96 m, jadi lingkaran medali digambar sebagai elips
    for x in (w * (.5 - medali), w * (.5 + medali)):
        e = lambda q: [(x + math.cos(t) * q * w / 5.03, h * .17 + math.sin(t) * q * h / 2.96) for t in np.linspace(0, 2 * math.pi, 41)]
        A.poly(px(n, e(.25)), motif, 200, 95, 0); A.poly(px(n, e(.19)), GM, 225, 80, LG); A.line(px(n, e(.15)), 1.4, GD, 150, 90, LG)
sulur('muka_c', (188, 186, 164), KREM_C, (214, 206, 182), 440, 150, .265, 4.6); sulur('muka_f', (222, 220, 212), (248, 246, 241), (236, 234, 227), 440, 142, .33, 4.2)
fill('lis_c', KREM_C, 150, 85, 0)
for y, w, c in ((4, 2, (150, 122, 56)), (11, 5, (246, 239, 220)), (18, 2, (150, 122, 56))): A.line(px('lis_c', [(-2, y), (258, y)]), w, c, 200, 85, 0)
fill('pita_f', (236, 233, 224), 90, 100, 0)
for i in range(16): x = i * 16; A.poly(px('pita_f', [(x + 2, 26), (x + 2, 14), (x + 8, 6), (x + 14, 14), (x + 14, 26)]), (250, 248, 243), 200, 90, 0); A.line(px('pita_f', [(x + 8, 10), (x + 8, 25)]), 1.4, (208, 204, 192), 90, 110, 0)
for y in (2, 30): A.line(px('pita_f', [(-2, y), (258, y)]), 3, (252, 250, 245), 215, 85, 0)
# badan di atas kapital, setengah muka: sumbu muka di tepi kiri gambar. _c: relung tinggi kelabu di antara tiang kecil, puncaknya bergerigi
fill('ceruk_c', KREM_C, 170, 90, 0)
A.poly(px('ceruk_c', [(0, 184), (50, 184), (50, 62), (44, 50), (36, 48), (32, 38), (22, 36), (16, 26), (0, 20)]), (158, 154, 132), 60, 130, 0); A.poly(px('ceruk_c', [(0, 184), (40, 184), (40, 78), (0, 78)]), (172, 168, 146), 80, 120, 0)
A.line(px('ceruk_c', [(0, 14), (18, 20), (26, 30), (38, 40), (54, 56), (54, 188), (0, 188)]), 2, (150, 122, 56), 200, 85, 0)
for x, y in ((66, 20), (76, 34)): ikal('ceruk_c', x, y, 9, 1.2, 1, 2.6, (248, 241, 222))
for y in (3, 193): A.line(px('ceruk_c', [(0, y), (88, y)]), 4, (247, 240, 221), 215, 85, 0)
# panel plafon sayap: batu buatan putih berukir, bintang di tengah
fill('panel_f', (240, 236, 226), 110, 130, 0)
for d, c in ((6, (252, 250, 244)), (18, (222, 214, 194)), (24, (251, 248, 241))): A.line(px('panel_f', [(d, d), (228 - d, d), (228 - d, 228 - d), (d, 228 - d), (d, d), (d + 4, d)]), 4, c, 200, 110, 0)
for i in range(4):
    for j in range(4): ikal('panel_f', 48 + i * 44, 48 + j * 44, 17, (i + 2 * j) * 1.57, 1 if (i + j) % 2 else -1, 3.4, (252, 250, 245))
star('panel_f', 114, 114, 50, 4, (252, 250, 245), 215, 0, rough=110); star('panel_f', 114, 114, 26, 3, GM, 200, LG)

# panel plafon: sembilan bidang di antara rusuk; bidang tengah bersulur, tepi kuning gading, sudut merah bata pudar
fill('panel', (246, 238, 212), 128, 140, 0); G3 = 256 / 3
for i in range(3):
    for j in range(3):
        c = (238, 216, 158) if (i + j) % 2 else (214, 176, 148) if i != 1 else (246, 240, 224); x0, y0 = i * G3 + 9, j * G3 + 9; d = G3 - 18; A.poly(px('panel', [(x0, y0), (x0 + d, y0), (x0 + d, y0 + d), (x0, y0 + d)]), c, 118, 140, 0)
        A.line(px('panel', [(x0, y0), (x0 + d, y0), (x0 + d, y0 + d), (x0, y0 + d), (x0, y0), (x0 + 4, y0)]), 2.4, (252, 247, 232), 190, 120, 0)
        if (i + j) % 2 == 0: star('panel', x0 + d / 2, y0 + d / 2, d * .40, 2.4, (250, 244, 226), 190, 0, rough=120); star('panel', x0 + d / 2, y0 + d / 2, d * .22, 1.8, (250, 244, 226), 180, 0, rough=120)
        else: A.line(px('panel', [(x0 + d / 2, y0), (x0 + d / 2, y0 + d)] if j == 1 else [(x0, y0 + d / 2), (x0 + d, y0 + d / 2)]), 2, (252, 247, 232), 180, 120, 0)

fill('kayu', (150, 112, 68), 128, 130, 0)
for i in range(10): A.line(px('kayu', [(0, 6 + i * 12), (120, 8 + i * 12)]), 1.2, (126, 92, 54), 90, 150, 0)

# karpet hijau: tekstur sendiri yang berulang, satu petak 1,5 x 1,4 m = dua tempat salat; tepi depan (baris atas gambar) bergaris terang
# sebagai penanda saf, relung lancip polos di tiap tempat. Tanpa tulisan.
K = Atlas(256); K.region('karpet', 0, 0, 256, 256); pk = lambda pts: K.pen('karpet')([(a / 256, b / 300) for a, b in pts])
fill('karpet', HIJAU_K, 128, 235, 0, K); rng = np.random.default_rng(3)
for _ in range(900):
    x, y = rng.uniform(0, 256), rng.uniform(0, 300); K.line(pk([(x, y), (x + rng.uniform(-3, 3), y + rng.uniform(2, 7))]), .8, HIJAU_T if rng.random() < .5 else (36, 118, 86), 128, 235, 0)
K.poly(pk([(0, 0), (256, 0), (256, 16), (0, 16)]), (226, 214, 170), 150, 225, 0); K.line(pk([(0, 24), (256, 24)]), 3, (196, 170, 96), 150, 225, 0)
for k in range(2):
    cx = 64 + k * 128; q = [(cx + a, 286 - b) for a, b in [(-46, 0)] + lancip(46, 150, 236, 10) + [(46, 0)]]
    K.line(pk(q + [q[0]]), 5, HIJAU_M, 150, 225, 0); q2 = [(cx + a, 280 - b) for a, b in [(-36, 0)] + lancip(36, 140, 212, 10) + [(36, 0)]]; K.line(pk(q2 + [q2[0]]), 2, (196, 170, 96), 150, 225, 0)
    p8 = [(cx + math.cos(i * math.pi / 8 - math.pi / 2) * (15 if i % 2 == 0 else 8), 190 + math.sin(i * math.pi / 8 - math.pi / 2) * (15 if i % 2 == 0 else 8)) for i in range(17)]
    K.line(pk(p8), 2, (196, 170, 96), 150, 225, 0)
    K.line(pk([(k * 128, 30), (k * 128, 300)]), 2, HIJAU_T, 110, 235, 0)
karpet_tex = K.bake(OUT, 'karpet_interior', 1.2)
# batu merah muda di antara pendentif kubah: digambar rebah (tinggi dinding ke kanan, panjangnya ke bawah), delapan lapis batu berselang. Dilukis paling akhir: corak kisi di sebelahnya meluber ke petak ini
fill('batu_merah', (176, 128, 116), 110, 150, 0)
for i in range(8):
    for j in range(-1, 12):
        v = (i * 7 + j * 5) % 9 - 4; y0 = (j + (i % 2) / 2) * 34.67; A.poly(px('batu_merah', [(i * 16 + 1, max(-1, y0 + 1)), (i * 16 + 15, max(-1, y0 + 1)), (i * 16 + 15, min(417, y0 + 33.67)), (i * 16 + 1, min(417, y0 + 33.67))]), (212 + v, 164 + v, 150 + v), 128, 120, 0)


def foto_tiang():
    """muka halus kepala tiang (tingkat 3 ukiran NURBS) difoto tegak lurus oleh Cycles ke petak atlas, supaya dari jarak sedang ukirannya tetap terlihat pada bidang datar"""
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 96; r.film_transparent = True; sc.view_settings.view_transform = 'Standard'; lin = lambda c: tuple((v / 255) ** 2.2 for v in c)
    w = sc.world = bpy.data.worlds.new('f'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    L = bpy.data.lights.new('f', 'SUN'); L.energy = .9; L.angle = .6; lo = bpy.data.objects.new('f', L); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(62), 0, math.radians(-24))
    c = bpy.data.cameras.new('f'); c.type = 'ORTHO'; co = bpy.data.objects.new('f', c); sc.collection.objects.link(co); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
    PF = {k: pbr('f_' + k, color=lin(v), rough=.9) for k, v in (('putih', PUTIH), ('krem', KREM), ('ceruk_p', CERUK_P), ('ceruk_k', CERUK_K), ('ceruk_c', KREM))}
    for a in 'cfa':
        p = json.load(open(os.path.join(RH, f'ukir_tiang_{a}.json'), encoding='utf8'))['ukuran']; o = to_object('f_tiang', baca_rhino(os.path.join(RH, f'ukir_tiang_{a}.json'), 3, lambda k: (0, 0, 1, 1), bahan=lambda q: q['uv']), PF); dasar = np.array(PUTIH if p['dasar'] == 'putih' else KREM, float)
        for n, X, ya, yb in (('kepala', p['muka'][1], p['mulai'], p['relung']), ('ceruk', p['badan'], p['ceruk'][0], p['ceruk'][5] + .02 if a == 'c' else p['atas'])):
            q = f'foto_{n}_{a}'; x, y, lw, lt = A.at[q]; co.location = (X / 2, -5, (ya + yb) / 2); c.ortho_scale = max(X, yb - ya); k = 512 / c.ortho_scale; r.resolution_x, r.resolution_y = round(X * k), round((yb - ya) * k)
            r.filepath = os.path.join(OUT, q + '.png'); bpy.ops.render.render(write_still=True); fo = Image.open(r.filepath).convert('RGBA'); im = np.asarray(Image.alpha_composite(Image.new('RGBA', fo.size, (150, 146, 134, 255)), fo).convert('RGB'), float); im = np.clip(im * dasar / np.percentile(im.reshape(-1, 3), 85, axis=0), 0, 255).astype(np.uint8)
            A.c.paste(Image.fromarray(im).resize((lw * A.S, lt * A.S), Image.LANCZOS), (x * A.S, y * A.S)); [d.rectangle([x * A.S, y * A.S, (x + lw) * A.S - 1, (y + lt) * A.S - 1], fill=v) for d, v in zip(A.d[1:4], (128, 95, 0))]
        bpy.data.objects.remove(o)
    for q in (co, lo): bpy.data.objects.remove(q)


CERUK_P, CERUK_K = (182, 176, 161), (172, 161, 130); fill('ceruk_p', CERUK_P, 128, 110, 0); fill('ceruk_k', CERUK_K, 128, 110, 0)
foto_tiang()
atlas = A.bake(OUT, 'atlas_interior', 2.0)
# petak bata harus terlukis utuh: pernah hitam karena dilukis setelah lembarnya tersimpan, dan pernah bercorak bintang karena kisi di sebelahnya meluber
_x, _y, _w, _h = (int(v * A.S) for v in A.at['batu_merah']); _b = np.asarray(A.c)[_y + 4:_y + _h - 4, _x + 4:_x + _w - 4, :3].astype(int); assert _b[..., 0].min() > 150 and (_b[..., 0] - _b[..., 2]).max() < 80, 'petak batu_merah cacat'

# lantai bangunan pertama, dua kali dua petak tiang (±10 x 10 m) seperti pada foto (referensi/interior/SUMBER.md, haram-00): papan catur ±1,7 m, yaitu bidang batu kuning gading berisi 3 x 3 ubin
# selang-seling dengan bidang marmer putih berurat berbingkai kelabu kehijauan dan bujur sangkar kecil di tengahnya. Ukuran petaknya perkiraan.
N = 512; yy, xx = np.mgrid[0:N, 0:N] / N
u, v = xx * 6, yy * 6; cek = (np.floor(u).astype(int) + np.floor(v).astype(int)) % 2; fu, fv = u % 1, v % 1; r = np.maximum(np.abs(fu - .5), np.abs(fv - .5))
cl = noise(N, 6, 1) * .5 + noise(N, 13, 2) * .3 + noise(N, 29, 3) * .2
vein = np.exp(-(np.abs(noise(N, 5, 4) + .35 * noise(N, 17, 5) - .68) / .014) ** 2) * noise(N, 4, 6)
gading = np.array([222, 200, 150.]); putih = np.array([232, 233, 228.]); hijau = np.array([110, 120, 112.])
ubin = np.random.default_rng(8).uniform(-9, 9, (18, 18))[np.floor(yy * 18).astype(int), np.floor(xx * 18).astype(int)]
col = np.where(cek[..., None] == 1, gading + (cl[..., None] - .5) * 22 + ubin[..., None], putih + (cl[..., None] - .5) * 16 - vein[..., None] * np.array([70, 66, 58.]))
bingkai = (cek == 0) & ((r > .36) | (r < .09)); col[bingkai] = hijau + (cl[bingkai][..., None] - .5) * 44 + vein[bingkai][..., None] * 34
def nat(k): return np.clip(1 - np.minimum(np.minimum(k * u % 1, 1 - k * u % 1), np.minimum(k * v % 1, 1 - k * v % 1)) * (N / 6 / k) / 1.3, 0, 1)
seam = np.maximum(nat(1), np.where(cek == 1, nat(3), 0) * .8); seam = np.maximum(seam, np.where((cek == 0) & (np.abs(r - .36) < .006), .7, 0))
col -= seam[..., None] * 50
rough_l = 46 + cl * 26 + seam * 110
LANTAI = dict(col=col, h=-seam * .5, rough=rough_l)
# lantai sayap Raja Fahd: marmer putih polos berurat tipis, lempeng 1 m, satu petak 5 x 5 m (foto haram-03 dan 05)
n5 = 5 * yy % 1, 5 * xx % 1; nat5 = np.clip(1 - np.minimum(np.minimum(n5[0], 1 - n5[0]), np.minimum(n5[1], 1 - n5[1])) * (N / 5) / 1.2, 0, 1)
LANTAI_F = dict(col=np.array([236, 237, 233.]) + (cl[..., None] - .5) * 12 - vein[..., None] * np.array([30, 28, 24.]) - nat5[..., None] * 34, h=-nat5 * .4, rough=40 + cl * 20 + nat5 * 90)

M = {'marmer': pbr('marmer', color=(.90, .88, .83), rough=.34), 'ornamen': pbr('ornamen', atlas), 'cahaya': pbr('cahaya', color=(1, .92, .70), rough=.5, emit=(1, .62, .18)),
     'panel': pbr('panel', atlas, emit=(1, .86, .56)), 'karpet': pbr('karpet', karpet_tex), 'kaca': pbr('kaca', color=(.78, .90, .92), rough=.08, alpha=.24)}
uv = A.uv; EMAS, PTH, HJ, AB, LGM, KY = uv('emas'), uv('putih'), uv('hijau'), uv('abu'), uv('logam'), uv('kayu')
O = V(0, 0, 0); NZ = V(0, 0, 1); ONE = (0, 0, 1, 1)


def mid(r): return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


# kepala tiang: bagian yang dulu lukisan datar diganti ukiran NURBS (ukiran_tiang.py) di tingkat 0 dan 1; hanya permukaan di bawah batas tinggi ini
UKIR_TIANG = {'kepala': ('tiang_c', 7.9), 'kepala5': ('tiang_f', 5.4), 'kapital': ('tiang_a', 5.95)}; DIGANTI = {'mekar', 'relung', 'ceruk', 'zigzag', 'tetes', 'ruas'}


def gabung(m, k): b = len(m.v); m.v += k.v; m.f += [(a, [i + b for i in f], t) for a, f, t in k.f]; return m


def dari_rhino(modul, lod):
    ukir, batas = UKIR_TIANG.get(modul, (None, 0)) if lod < 2 else (None, 0); puncak = lambda q: max(q['p'][1::3]) / 1e4
    m = baca_rhino(os.path.join(RH, f'interior_{modul}.json'), lod, uv, lambda q: 'panel' if q['uv'] == 'panel' else q['b'], pakai=lambda q: q['n'] != 'muqarnas' and not (ukir and (q['n'] in DIGANTI and puncak(q) < batas or q['n'] == 'papan' and puncak(q) < 4.7 and modul == 'kapital')))
    if ukir: return gabung(m, baca_rhino(os.path.join(RH, f'ukir_{ukir}.json'), lod, uv, lambda q: 'ornamen'))
    if modul != 'kubah': return m
    # peralihan dari persegi ke lingkaran: pendentif muqarnas NURBS dari ukiran_lain.py; tambur dan cangkangnya naik setinggi selisihnya
    for v in m.v: v.y += PENDENTIF['naik']
    return gabung(m, baca_rhino(os.path.join(RH, 'ukir_pendentif.json'), lod, uv, lambda q: 'ornamen'))


# ---------------------------------------------------------------- benda sederhana (dibuat di Blender)
def karpet():
    """satu petak karpet saf 1,5 x 1,4 m (dua tempat salat); tepi bergaris di sisi -z. Permainan memakai bahannya pada pita karpet melengkung"""
    m = Mesh(); y = .02
    m.quad('karpet', [V(-.75, y, .7), V(.75, y, .7), V(.75, y, -.7), V(-.75, y, -.7)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    return m


def sekat():
    """sekat kisi kayu 2,4 x 1,65 m untuk area salat wanita: dua muka berkisi, bingkai, dan dua kaki"""
    m = Mesh(); w, h, t = 2.4, 1.65, .035
    for s in (1, -1):
        F = side_frame(NZ * s, 0); m.box('ornamen', F, -w / 2 + .06, w / 2 - .06, .16, h - .06, 0, t, uv('kisi'), KY)
    F = world_frame()
    for x in (-w / 2 + .03, w / 2 - .03): m.box('ornamen', F, x - .04, x + .04, -.05, .05, 0, h, KY)
    m.box('ornamen', F, -w / 2, w / 2, -.05, .05, h - .07, h, KY, back=True); m.box('ornamen', F, -w / 2, w / 2, -.045, .045, .10, .17, KY, back=True)
    for x in (-w / 2 + .03, w / 2 - .03): m.box('ornamen', F, x - .06, x + .06, -.26, .26, 0, .06, KY)
    return m


def kaca():
    """pagar kaca 2,0 x 1,25 m (di depan batu Safa dan Marwah): kaca bening, dua tiang baja, rel atas"""
    m = Mesh(); w, h = 2.0, 1.25; F = world_frame()
    for s in (1, -1):
        G = side_frame(NZ * s, 0); m.quad('kaca', [G(-w / 2 + .05, .08, .006), G(w / 2 - .05, .08, .006), G(w / 2 - .05, h - .05, .006), G(-w / 2 + .05, h - .05, .006)])
    for x in (-w / 2, w / 2): m.box('ornamen', F, x - .035, x + .035, -.035, .035, 0, h, LGM)
    m.box('ornamen', F, -w / 2, w / 2, -.03, .03, h - .05, h, LGM, back=True); m.box('ornamen', F, -w / 2, w / 2, -.05, .05, 0, .08, LGM)
    return m


def tonggak():
    """tonggak pembatas jalur kursi roda setinggi 0,95 m: tapak, tiang baja, dan kepala berpita hijau"""
    m = Mesh()
    m.lathe('ornamen', [(.15, 0), (.15, .03), (.05, .06), (.045, .74)], 8, O, LGM)
    m.lathe('ornamen', [(.06, .74), (.06, .88)], 8, O, HJ)
    m.lathe('ornamen', [(.06, .88), (.055, .93), (.0001, .95)], 8, O, LGM)
    return m


def papan_gantung():
    """rangka papan arah gantung 3,6 x 1,0 m: kotak hijau dan dua batang gantung sampai plafon, 4,7 m di atas tepi bawah papan (tulisannya dipasang permainan)"""
    m = Mesh(); F = world_frame()
    m.box('ornamen', F, -1.8, 1.8, -.06, .06, 0, 1.0, HJ, back=True)
    for x in (-1.4, 1.4): m.box('ornamen', F, x - .025, x + .025, -.025, .025, 1.0, 4.7, LGM)
    for s in (1, -1):
        G = side_frame(NZ * s, .06)
        for a, b in (((-1.8, 0), (1.8, .04)), ((-1.8, .96), (1.8, 1.0))): m.box('ornamen', G, a[0], b[0], a[1], b[1], 0, .012, EMAS)
    return m


def lantai_petak(bahan='lantai'):
    """satu petak lantai (hanya pembawa tekstur lantai yang sudah berisi cahaya; permainan memakai teksturnya pada lantai ruang salat)"""
    m = Mesh(); a = BAY / 2
    m.quad(bahan, [V(-a, 0, a), V(a, 0, a), V(a, 0, -a), V(-a, 0, -a)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    return m


RHINO = ('riwaq', 'riwaq5', 'riwaq5a', 'lorong', 'kapital', 'plafon', 'plafon5', 'kubah', 'kepala', 'kepala5', 'balok')
POLOS = {'karpet': karpet, 'lantai': lantai_petak, 'lantai5': lambda: lantai_petak('lantai5')}
# benda kecil tanpa tingkat detail: bentuk yang sama dipakai di tiga tingkat, supaya bisa ditata dan disaring jaraknya seperti modul lain
KECIL = {'sekat': sekat, 'kaca': kaca, 'tonggak': tonggak, 'papan': papan_gantung}

# ---------------------------------------------------------------- cahaya di-bake
lantai0 = save_set(OUT, 'lantai_interior', LANTAI['col'], LANTAI['h'], LANTAI['rough'], np.zeros((N, N)), 1.2, wrap=True)
M['lantai'] = pbr('lantai', lantai0); M['lantai5'] = pbr('lantai5', save_set(OUT, 'lantai5_interior', LANTAI_F['col'], LANTAI_F['h'], LANTAI_F['rough'], np.zeros((N, N)), 1.2, wrap=True))
objs = {f'{n}_lod{i}': to_object(f'{n}_lod{i}', dari_rhino(n, i), M) for n in RHINO for i in range(3)}
objs.update({n: to_object(n, f(), M) for n, f in POLOS.items()})
for n, f in KECIL.items():
    o = to_object(f'{n}_lod0', f(), M); objs[f'{n}_lod0'] = o
    for i in (1, 2): c = bpy.data.objects.new(f'{n}_lod{i}', o.data); sc_ = bpy.context.scene.collection.objects.link(c); objs[f'{n}_lod{i}'] = c
for o in objs.values():
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; o.data.color_attributes.render_color_index = 0
    for d in a.data: d.color = (1, 1, 1, 1)

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24 if CEPAT else 96; sc.cycles.use_denoising = False
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.9, .95, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .12
temp = []


def salin(nama, x, z, ry=0.0, y=0.0):
    """salinan sementara sebuah modul di titik permainan (x, y, z) untuk susunan bake"""
    o = bpy.data.objects.new('t_' + nama, objs[nama].data); sc.collection.objects.link(o); o.location = (x, -z, y); o.rotation_euler = (0, 0, ry); temp.append(o); return o


def kotak_sementara(x0, x1, y0, y1, z0, z1, mat, flip=False):
    m = Mesh(); F = world_frame(); m.box(mat, F, x0, x1, -z1, -z0, y0, y1, ONE, back=True); o = to_object('t_kotak', m, M); temp.append(o)
    if flip:
        for p in o.data.polygons: p.flip()
    return o


def lampu_titik(x, y, z, watt, r=.25):
    L = bpy.data.lights.new('l', 'POINT'); L.energy = watt; L.shadow_soft_size = r; L.color = (1, .86, .62); o = bpy.data.objects.new('l', L); sc.collection.objects.link(o); o.location = (x, -z, y); temp.append(o)


def tiang_susun(x, z, h, modul):
    """tiang ruang salat (tools/rhino/interior.json) untuk susunan bake; modul aslinya ada di masjid.glb"""
    t = PARAM[modul]; m = Mesh(); m.lathe('marmer', [(t['batu'] * 1.1, 0), (t['batu'] * 1.1, t['garis']), (t['kaki'], t['garis'] + .2), (t['kaki'], h)], 12, V(x, 0, z), ONE); temp.append(to_object('t_tiang', m, M))


def bake_titik(o):
    for q in bpy.data.objects: q.select_set(False)
    o.hide_render = False; o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    return np.array([d.color[:3] for d in o.data.color_attributes['Col'].data])


def simpan_warna(o, c, lo=.5):
    """terang relatif tiap titik: persentil ke-92 menjadi 1, batas bawah `lo` supaya gaya batu di permainan tetap mengenali warnanya"""
    lum = c @ np.array([.3, .59, .11]); k = np.percentile(lum, 92) or 1; f = np.clip(lum / k, lo, 1) ** .8
    for d, g in zip(o.data.color_attributes['Col'].data, f): d.color = (g, g * .985, g * .95, 1)
    return f


# susunan bangunan pertama: tiang di kisi ±5 m, lengkungan ke satu arah, ke arah lain berselang antara lengkungan dan balok datar, lampu di tengah petak
GRID = range(-3, 5)
for i in GRID:
    for j in GRID:
        x, z = i * BAY, j * BAY
        tiang_susun(x, z, H, 'tiang')
        if (i, j) != (0, 0): salin('kepala_lod0', x, z)
        if i < 4 and (i, j) != (0, 0): salin('riwaq_lod0', x + BAY / 2, z)
        if j < 4 and (i, j) != (0, 1): salin('balok_lod0' if j % 2 else 'riwaq_lod0', x, z + BAY / 2, math.pi / 2)
        if i < 4 and j < 4:
            if (i, j) != (0, 0): salin('plafon_lod0', x + BAY / 2, z + BAY / 2)
            lampu_titik(x + BAY / 2, 7.0, z + BAY / 2, 800 if (i + j) % 2 == 0 else 280)
kotak_sementara(-30, 40, -.5, 0, -30, 40, 'lantai'); kotak_sementara(-30, 40, H, H + .3, -30, 40, 'marmer')
B = {n: objs[n] for n in ('riwaq_lod0', 'kepala_lod0', 'plafon_lod0', 'balok_lod0')}
B['riwaq_lod0'].location = (BAY / 2, 0, 0); B['plafon_lod0'].location = (BAY / 2, -BAY / 2, 0); B['balok_lod0'].location = (0, -BAY * 1.5, 0); B['balok_lod0'].rotation_euler = (0, 0, math.pi / 2)
for n in list(objs):
    if n not in B: objs[n].hide_render = True
warna = {n: simpan_warna(o, bake_titik(o)) for n, o in B.items()}
# lantai: terang dihitung pada satu petak, lalu dikalikan ke tekstur lantai
lp = objs['lantai']; lp.hide_render = False; lp.location = (BAY / 2, -BAY / 2, .002)
img = bpy.data.images.new('bake_lantai', 128, 128, float_buffer=True); nt = M['lantai'].node_tree; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; nt.nodes.active = tn
for q in bpy.data.objects: q.select_set(False)
lp.select_set(True); bpy.context.view_layer.objects.active = lp; sc.render.bake.margin = 2
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='IMAGE_TEXTURES')
L = np.array(img.pixels[:]).reshape(128, 128, 4)[::-1, :, :3] @ np.array([.3, .59, .11]); nt.nodes.remove(tn)
L = (L + L[::-1] + L[:, ::-1] + L[::-1, ::-1] + L.T + L.T[::-1] + L.T[:, ::-1] + L.T[::-1, ::-1]) / 8      # petaknya simetris; rata-rata menghapus derau
L = np.clip(L / np.percentile(L, 97), .52, 1.06) ** .75
besar = lambda a: np.asarray(Image.fromarray((a * 200).astype('uint8')).resize((N, N), Image.BICUBIC), float) / 200
Lb = besar(np.tile(L, (2, 2)))                                  # teksturnya memuat dua kali dua petak
for nama, t, a in (('lantai_interior', LANTAI, Lb), ('lantai5_interior', LANTAI_F, besar(L))): save_set(OUT, nama, t['col'] * a[..., None], t['h'], t['rough'], np.zeros((N, N)), 1.2, wrap=True)
for im in bpy.data.images:
    if im.filepath and '_interior' in im.filepath and 'lantai' in im.filepath: im.reload()
for o in temp: bpy.data.objects.remove(o)
temp.clear()
for o in B.values(): o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0)
lp.location = (0, 0, 0)

# susunan sayap Raja Fahd: tiang di kisi 5 m, lengkungan bentang 5 m ke dua arah, plafon berpanel 5 m, lampu di tengah petak
BAY5 = 5.0
for i in range(-3, 5):
    for j in range(-3, 5):
        x, z = i * BAY5, j * BAY5
        tiang_susun(x, z, H, 'tiang5')
        if (i, j) != (0, 0): salin('kepala5_lod0', x, z)
        if i < 4 and (i, j) != (0, 0): salin('riwaq5_lod0', x + BAY5 / 2, z)
        if j < 4: salin('riwaq5_lod0', x, z + BAY5 / 2, math.pi / 2)
        if i < 4 and j < 4:
            if (i, j) != (0, 0): salin('plafon5_lod0', x + BAY5 / 2, z + BAY5 / 2)
            lampu_titik(x + BAY5 / 2, 7.0, z + BAY5 / 2, 800 if (i + j) % 2 == 0 else 280)
kotak_sementara(-25, 30, -.5, 0, -25, 30, 'lantai'); kotak_sementara(-25, 30, H, H + .3, -25, 30, 'marmer')
B5 = {n: objs[n] for n in ('riwaq5_lod0', 'plafon5_lod0', 'kepala5_lod0')}
B5['riwaq5_lod0'].location = (BAY5 / 2, 0, 0); B5['plafon5_lod0'].location = (BAY5 / 2, -BAY5 / 2, 0)
for o in B.values(): o.hide_render = True
warna.update({n: simpan_warna(o, bake_titik(o)) for n, o in B5.items()})
for o in temp: bpy.data.objects.remove(o)
temp.clear()
for o in B5.values(): o.location = (0, 0, 0); o.hide_render = True
for o in B.values(): o.hide_render = False

# lantai atas sayap Raja Fahd: kisi 5 m yang sama, ruangnya lebih tinggi (HA), lengkungan `riwaq5a`, kapital dan plafon digeser ke atas
HA = PARAM['riwaq5a']['tinggi']; NAIK = PARAM['riwaq5a']['awal'] - PARAM['kapital']['puncak']
for i in range(-3, 5):
    for j in range(-3, 5):
        x, z = i * BAY5, j * BAY5
        tiang_susun(x, z, HA, 'tiang_atas')
        if (i, j) != (0, 0): salin('kapital_lod0', x, z, y=NAIK)
        if i < 4 and (i, j) != (0, 0): salin('riwaq5a_lod0', x + BAY5 / 2, z)
        if j < 4: salin('riwaq5a_lod0', x, z + BAY5 / 2, math.pi / 2)
        if i < 4 and j < 4:
            salin('plafon5_lod0', x + BAY5 / 2, z + BAY5 / 2, y=HA - H)
            lampu_titik(x + BAY5 / 2, HA - 2.2, z + BAY5 / 2, 900 if (i + j) % 2 == 0 else 320)
kotak_sementara(-25, 30, -.5, 0, -25, 30, 'lantai'); kotak_sementara(-25, 30, HA, HA + .3, -25, 30, 'marmer')
o = objs['riwaq5a_lod0']; o.location = (BAY5 / 2, 0, 0)
for q in objs.values(): q.hide_render = True
warna['riwaq5a_lod0'] = simpan_warna(o, bake_titik(o))
k5 = objs['kapital_lod0']; k5.location = (0, 0, NAIK); warna['kapital_lod0'] = simpan_warna(k5, bake_titik(k5)); k5.location = (0, 0, 0); k5.hide_render = True
for q in temp: bpy.data.objects.remove(q)
temp.clear(); o.location = (0, 0, 0)

# sisi dalam kubah: berdiri di tepi bukaan plafon lantai atas (y = 0 di sini). Cahaya masuk dari jendela tambur (langit) dan dari ruang di bawahnya
KB = PARAM['kubah']; wk = KB['bentang'] / 2; rk = wk - KB['sayap']; dk = KB['dalam'] + PENDENTIF['naik']
kotak_sementara(-30, 30, -HA - .5, -HA, -30, 30, 'lantai')
m = Mesh(); F = world_frame()
for x0, x1, z0, z1 in ((-30, -wk, -30, 30), (wk, 30, -30, 30), (-wk, wk, -30, -wk), (-wk, wk, wk, 30)): m.box('marmer', F, x0, x1, -z1, -z0, 0, .3, ONE, back=True)
temp.append(to_object('t_plafon', m, M))
for k in range(8):
    a = math.pi * 2 * (k + .5) / 8; lampu_titik(math.cos(a) * (rk - .9), dk + KB['awal'] * .55, math.sin(a) * (rk - .9), 2600, .9)
lampu_titik(0, -HA + 3.2, 0, 9000, 1.6)
o = objs['kubah_lod0']; o.hide_render = False
warna['kubah_lod0'] = simpan_warna(o, bake_titik(o), lo=.56)
for q in temp: bpy.data.objects.remove(q)
temp.clear()
for q in objs.values(): q.hide_render = True
for q in B.values(): q.hide_render = False

# lengkung lorong: berdiri sendiri di bawah plafon datar, dengan lampu gantung di depan dan belakangnya
kotak_sementara(-30, 30, -.5, 0, -30, 30, 'lantai'); kotak_sementara(-30, 30, H, H + .3, -30, 30, 'marmer')
for z in (-9, 9, -27, 27): lampu_titik(0, 6.4, z, 5200, .6)
for z in (-18, 18): salin('lorong_lod0', 0, z)
o = objs['lorong_lod0']; o.hide_render = False; warna['lorong_lod0'] = simpan_warna(o, bake_titik(o))
for q in temp: bpy.data.objects.remove(q)
temp.clear()
# tingkat detail 1 dan 2 mengambil terang dari titik terdekat di tingkat 0
for n in RHINO:
    src = objs[f'{n}_lod0']; kd = kdtree.KDTree(len(src.data.vertices)); col = src.data.color_attributes['Col'].data
    for i, vtx in enumerate(src.data.vertices): kd.insert(vtx.co, i)
    kd.balance()
    for l in (1, 2):
        dst = objs[f'{n}_lod{l}']; dc = dst.data.color_attributes['Col'].data
        # kepala tiang jarak sedang memakai foto yang sudah berbayang: ambil titik paling terang di sekitarnya, supaya bayangan ceruk tidak terhitung dua kali
        for i, vtx in enumerate(dst.data.vertices): dc[i].color = max((col[j].color[:] for _, j, _ in kd.find_range(vtx.co, .2)), key=lambda c: c[1], default=col[kd.find(vtx.co)[1]].color[:]) if l == 1 and n in UKIR_TIANG else col[kd.find(vtx.co)[1]].color
for o in objs.values(): o.hide_render = False

for n, o in objs.items(): o.name = 'ih_' + n; print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
for q in bpy.data.objects: q.select_set(q in objs.values())
path = os.path.join(OUT, 'interior_haram.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=86,
                          export_extras=True, export_animations=False, export_cameras=False, export_lights=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'interior_haram.blend'))
print('TERANG', {n: [round(float(w.min()), 2), round(float(w.mean()), 2)] for n, w in warna.items()}, 'lantai', round(float(Lb.min()), 2), round(float(Lb.max()), 2))
print('SELESAI', os.path.getsize(path))

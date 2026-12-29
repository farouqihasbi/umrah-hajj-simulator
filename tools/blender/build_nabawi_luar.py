# Bagian luar Masjid Nabawi: dinding, gerbang, menara, payung, pagar dan bangunan layanan, mengikuti bangunan yang sudah ada.
#
#   python tools/blender/build_nabawi_luar.py <folder keluaran>          (modul bpy, Pillow, numpy)
# lalu salin nabawi_luar.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/nabawi_luar.glb --ringkas
#
# Bentuk dan warnanya dilihat dari sepuluh gambar yang dikirim pemilik proyek (docs/ARSITEKTUR-NABAWI.md, "Langkah 7"); semua gambar dan mesh dibuat di sini,
# tidak ada mesh, tekstur atau piksel gambar itu yang dipakai. Ukuran yang tidak bersumber PERKIRAAN. Bidang di atas pintu dan medali pintu aslinya
# bertulisan: di sini kosong (aturan proyek: kaligrafi hanya dari berkas yang sudah diperiksa).
# Sumbu modul: pivot di lantai, y ke atas, +z ke luar. Penataan: src/game/render/madinah/nabawiModules.ts.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import export, Mesh, pbr, permukaan_nurbs, Petak, side_frame, tempel, to_object, tris, V

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
O, NX, NZ = V(0, 0, 0), V(1, 0, 0), V(0, 0, 1)

# ---------------------------------------------------------------- atlas
A = Petak(1024, 1446)
WARNA = {'putih': ((243, 240, 234), 100, 0), 'gading': ((232, 220, 200), 115, 0), 'emas': ((208, 164, 74), 75, 160), 'marmer': ((244, 241, 234), 60, 0), 'abu': ((138, 144, 150), 110, 0), 'gelap': ((44, 42, 42), 130, 30),
         'hijau': ((28, 104, 66), 95, 0), 'timbal': ((150, 164, 180), 110, 0), 'kayu': ((104, 60, 32), 120, 0), 'merah': ((168, 84, 66), 120, 0), 'muda': ((206, 172, 158), 95, 0), 'pagar': ((30, 58, 54), 90, 60), 'kain_polos': ((250, 251, 252), 130, 0), 'krem': ((240, 233, 214), 130, 0), 'kaca': ((66, 78, 88), 40, 60)}
for i, n in enumerate(WARNA): A.region(n, 2 + (i % 5 + 5 * (i > 9)) * 40, 960 + (i // 5 % 2 if i < 10 else 0) * 32, 36, 28)
for n, *r in (('batu', 2, 2, 300, 300), ('dasar', 306, 2, 200, 200), ('pelipit', 510, 2, 510, 170), ('muqarnas', 306, 206, 200, 48), ('impos', 306, 258, 200, 66), ('belang', 510, 176, 510, 44),
              ('kisi', 156, 306, 146, 146), ('terali', 156, 456, 146, 150), ('ukir', 306, 328, 250, 250), ('mawar', 510, 224, 200, 100), ('bunga', 714, 224, 200, 100), ('genting', 560, 328, 200, 60), ('plakat', 560, 392, 256, 44),
              ('tambur', 560, 440, 256, 60), ('zigzag', 560, 504, 160, 160), ('zigzag_merah', 724, 504, 160, 160), ('relung', 820, 328, 200, 172), ('kapital', 306, 582, 200, 60), ('pintu_kayu', 2, 610, 150, 300), ('ceruk', 156, 610, 146, 300),
              ('ceruk_kecil', 510, 668, 100, 200), ('galeri', 306, 646, 200, 120), ('kain', 614, 668, 280, 280), ('lipat', 898, 668, 120, 280), ('merahmuda', 156, 914, 100, 40), ('batu_abu', 306, 770, 200, 180), ('jeruji', 2, 1292, 220, 150), ('hijau_kubah', 230, 1292, 150, 150), ('hijau_t1', 388, 1292, 150, 58), ('hijau_t2', 388, 1356, 150, 86), ('hijau_muda', 978, 1262, 28, 26), ('pintu_agung', 546, 1292, 474, 150), ('gerbang_abu', 898, 504, 120, 160), ('pahat', 918, 224, 102, 100), ('pita_bintang', 420, 958, 120, 44), ('lampu', 546, 954, 60, 66), ('kubah_atas', 2, 1030, 254, 254), ('gores', 260, 1030, 120, 254), ('timbal_tua', 384, 1030, 120, 120), ('ombak', 384, 1154, 120, 60), ('langkan', 384, 1218, 120, 50), ('pintu_utsmani', 508, 1030, 130, 254), ('dinding_kubah', 642, 1030, 378, 80), ('pita_hijau', 642, 1114, 256, 40)): A.region(n, *r)
rng = np.random.default_rng(7)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def poli(n, pts, col, h=128, r=110, m=0): A.poly(px(n, pts), col, h, r, m)
def kotak2(n, x0, y0, x1, y1, *a): poli(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], *a)
def isi(n, *a): _, _, w, h = A.at[n]; kotak2(n, -2, -2, w + 2, h + 2, *a)
def garis(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
def lingkar(n, cx, cy, r, *a, k=24): poli(n, [(cx + math.cos(i * math.tau / k) * r, cy + math.sin(i * math.tau / k) * r) for i in range(k)], *a)
def busur(x0, x1, y0, y1, k=16):
    """garis bukaan lengkung bulat yang agak lancip, y ke bawah: puncak y0, kaki y1"""
    m, a = (x0 + x1) / 2, (x1 - x0) / 2; r = min(a * 1.15, y1 - y0); return [(x0, y1)] + [(m - a * math.cos(i / k * math.pi), y0 + r * (1 - lancip(abs(math.cos(i / k * math.pi))))) for i in range(k + 1)] + [(x1, y1)]
def lancip(x): return .9 * math.sqrt(max(0, 1 - x * x)) + .1 * (1 - x)
def bintang(n, cx, cy, r, w, c, *a):
    for q in (0, math.pi / 4): garis(n, [(cx + r * math.cos(q + i * math.pi / 2 + .785), cy + r * math.sin(q + i * math.pi / 2 + .785)) for i in range(5)], w, c, *a)
def ketupat(n, step, w, c, *a):
    """kisi ketupat: garis miring dua arah"""
    _, _, W, H = A.at[n]
    for i in range(-int(H // step) - 1, int(W // step) + 2): garis(n, [(i * step, 0), (i * step + H, H)], w, c, *a); garis(n, [(i * step + H, 0), (i * step, H)], w, c, *a)


PU, EM, BIRU, BIRUM = WARNA['putih'][0], (WARNA['emas'][0], 180, 75, 160), (144, 162, 188), (194, 206, 221)
for n, (c, r, m) in WARNA.items(): isi(n, c, 128, r, m)
# granit krem kemerahan berbalok (petak 3 × 3 m: enam lapis, balok 1 m), dan granit cokelat kemerahan untuk alas (petak 2 × 2 m)
for n, W, bw, bh, c, dv, r in (('batu', 300, 100, 50, (230, 206, 185), 8, 125), ('dasar', 200, 100, 50, (182, 146, 130), 7, 80)):
    isi(n, tuple(q - 26 for q in c), 96, 150)
    for j in range(W // bh):
        for i in range(-1, W // bw + 1):
            t = int(rng.uniform(-dv, dv)); x = i * bw + (j % 2) * bw / 2; a, b = max(-2, x + .8), min(W + 2, x + bw - .8)
            if b > a: kotak2(n, a, j * bh + .8, b, j * bh + bh - .8, tuple(q + t for q in c), 140, r)
for _ in range(900): x, y = rng.uniform(0, 200, 2); garis('dasar', [(x, y), (x + 1.4, y)], 1.2, [(162, 126, 112), (202, 166, 150)][int(rng.integers(2))], 140, 70)
# pita pelipit 6 × 2 m: lima jendela lengkung berkisi putih, medali kosong di kedua tepinya (setengah di tiap ujung, menyambung dengan modul sebelahnya)
isi('pelipit', PU, 140, 100)
for y0, y1, c, h in ((0, 10, (226, 222, 214), 170), (12, 15, BIRU, 120), (155, 158, BIRU, 120), (160, 170, (226, 222, 214), 170)): kotak2('pelipit', -2, y0, 512, y1, c, h, 100)
for i in range(5):
    x = 55 + i * 80; poli('pelipit', busur(x + 4, x + 76, 24, 150), (228, 222, 212), 120, 110); poli('pelipit', busur(x + 13, x + 67, 34, 150), (250, 248, 243), 170, 100); poli('pelipit', busur(x + 19, x + 61, 42, 146), (74, 80, 92), 60, 90)
    for q in range(5): garis('pelipit', [(x + 19 + q * 10.5, 40), (x + 19 + q * 10.5, 146)], 2.4, (236, 234, 228), 130, 100)
    for q in range(10): garis('pelipit', [(x + 19, 50 + q * 10.5), (x + 61, 50 + q * 10.5)], 2.4, (236, 234, 228), 130, 100)
    for q in (x + 2, x + 78): garis('pelipit', [(q, 74), (q, 150)], 6, (250, 248, 243), 190, 90); garis('pelipit', [(q - 4, 74), (q + 4, 74)], 5, (232, 226, 214), 200, 90)
for x in (0, 510): kotak2('pelipit', x - 34, 60, x + 34, 116, (236, 232, 224), 160, 100); kotak2('pelipit', x - 27, 66, x + 27, 110, BIRUM, 110, 90); lingkar('pelipit', x, 88, 19, (246, 244, 238), 150, 90); lingkar('pelipit', x, 88, 14, BIRU, 120, 90)
# muqarnas: tiga lapis cerukan kecil
isi('muqarnas', (214, 208, 198), 90, 120)
for j in range(3):
    for i in range(-1, 11): x = i * 20 + (j % 2) * 10; poli('muqarnas', busur(x + 1, x + 19, j * 16, j * 16 + 16), (248, 245, 238), 190 - j * 30, 105); poli('muqarnas', busur(x + 5, x + 15, j * 16 + 5, j * 16 + 16), (206, 198, 186), 80, 120)
# balok impos di atas mahkota tiang: ukiran putih berbingkai biru
isi('impos', (240, 238, 232), 128, 100); [garis('impos', [(-2, y), (202, y)], w, c, 150, 95) for y, w, c in ((3, 5, (226, 222, 214)), (11, 4, BIRU), (55, 4, BIRU), (63, 5, (226, 222, 214)))]
for i in range(6): x = 17 + i * 33.3; bintang('impos', x, 33, 15, 2.2, BIRU, 110, 95); lingkar('impos', x, 33, 4, BIRUM, 160, 90)
# batu lengkung berselang biru keabuan dan putih
for i in range(17): kotak2('belang', i * 30 - 2, -2, i * 30 + 30, 46, (246, 244, 238) if i % 2 else BIRU, 140, 95); garis('belang', [(i * 30, 0), (i * 30, 44)], 1.2, (186, 192, 202), 95, 120)
for i in range(1, 17, 2): [bintang('belang', i * 30 + 14, y, 8, 1.6, (222, 219, 211), 105, 105) for y in (11, 33)]
# separuh pintu agung perluasan Raja Fahd (1,5 × 6 m, digambar rebah: sumbu mendatar petak = tinggi pintu, sumbu tegaknya dari engsel ke tengah pintu), dari foto dan
# gambar kiriman pemilik proyek: kayu cokelat kemerahan beranyam, kisi emas miring berpaku, bingkai rantai emas, medali emas berkelopak di tengah, dan pelat emas di
# kaki serta puncaknya. Medali dan dua kotak di atasnya aslinya bertulisan; di sini polos tanpa huruf
n = 'pintu_agung'; KP, KPT, KPM = (104, 50, 36), (70, 32, 24), (126, 64, 46); ME = ((214, 170, 80), 185, 70, 175); MT = ((240, 206, 122), 220, 55, 180); MG = ((150, 108, 42), 120, 90, 160)
pd = lambda x, y: (y * 79, x * 100)
def pp(P, *a): poli(n, [pd(*q) for q in P], *a)
def pg(P, w, a): garis(n, [pd(*q) for q in P], w, *a)
def pk(x0, x1, y0, y1, *a): pp([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], *a)
def pb(x, y, r, *a, k=14): pp([(x + r * math.cos(q / k * math.tau), y + r * math.sin(q / k * math.tau)) for q in range(k)], *a)
def paku(x, y, r=.035): pb(x, y, r * 1.35, *MG); pb(x, y, r, *MT)
isi(n, KP, 128, 120)
C5 = .3      # setengah sisi petak anyam
for a in range(-2, 9):
    for b in range(-9, 4):
        cx, cy = 1.5 + (a + b) * C5, 2.72 + (a - b) * C5
        if not (.1 < cx < 1.8 and .7 < cy < 4.7): continue
        for d, (ux, uy) in ((1, (.7071, .7071)), (-1, (-.7071, .7071))):
            for q in (-.105, .105):
                ox, oy = cx - uy * q * d, cy + ux * q * d; pg([(ox - ux * .2, oy - uy * .2), (ox + ux * .2, oy + uy * .2)], 1.5, (KPT, 80, 140, 0))
        pg([(cx - .06, cy - .15), (cx + .15, cy + .06)], 1.2, (KPM, 160, 120, 0))
for q in range(-12, 13):
    for d in (1, -1): x0 = 1.5 + q * 2 * C5 + C5; pg([(x0 - 3, 2.72 - 3 * d), (x0 + 3, 2.72 + 3 * d)], 4.2, MG); pg([(x0 - 3, 2.72 - 3 * d), (x0 + 3, 2.72 + 3 * d)], 2.6, ME)
for a in range(-4, 5):
    for b in range(-9, 10):
        if (a + b) % 2 == 0: x, y = 1.5 + a * C5, 2.72 + b * C5; .4 < x < 1.52 and .95 < y < 4.45 and paku(x, y, .042)
# bingkai kayu dan rantai emas
for x0, x1, y0, y1 in ((-.1, .44, -.1, 6.1), (-.1, 1.6, -.1, 1.0), (-.1, 1.6, 4.42, 6.1)): pk(x0, x1, y0, y1, KP, 150, 120, 0)
for x, y0, y1 in ((.44, 1.0, 4.42), (.2, .72, 4.7), (.13, 0, 6)): pg([(x, y0), (x, y1)], 2, (KPT, 60, 140, 0))
for y, x0 in ((1.0, .44), (4.42, .44), (.72, .2), (4.7, .2)): pg([(x0, y), (1.6, y)], 2, (KPT, 60, 140, 0))
def rantai(x, y, mendatar):
    e = [(x + (.034 if mendatar else .06) * math.cos(q / 12 * math.tau), y + (.06 if mendatar else .034) * math.sin(q / 12 * math.tau)) for q in range(13)]; pg(e, 2.4, ME)
for q in range(24): y = .86 + q * 3.7 / 23; rantai(.32, y, False) if q % 2 == 0 else (pb(.32, y, .03, *MT), pb(.36, y, .02, *ME))
for q in range(9): x = .42 + q * .13; [rantai(x, y, True) if q % 2 == 0 else pb(x, y, .032, *MT) for y in (.86, 4.56)]
for q in range(16): paku(.065, .15 + q * .385, .02)
# medali: kuncup besar dan kecil di sekelilingnya, tepi bergerigi, sulur berlingkar, dua gelang, cembungan polos
cx, cy = 1.5, 2.72; T = lambda r, a: (cx - r * math.cos(a), cy + r * math.sin(a))
for q in range(-6, 7):
    a = q / 6 * math.pi / 2 * 1.0; b = q % 2 == 0; r = .98 if b else .88; w = .085 if b else .05
    pp([T(.68, a - w * .5), T(.78, a - w * 1.1), T(.86, a - w * 1.25), T(.9, a - w * .5), T(r, a), T(.9, a + w * .5), T(.86, a + w * 1.25), T(.78, a + w * 1.1), T(.68, a + w * .5)], *ME)
pp([T(.735 + .018 * math.cos(q / 96 * math.tau * 24), q / 96 * math.tau) for q in range(96)], *MG); pp([T(.72 + .018 * math.cos(q / 96 * math.tau * 24), q / 96 * math.tau) for q in range(96)], *ME)
for q in range(-9, 10):
    a = q / 8 * math.pi / 2; e = [T(.575 + .07 * math.cos(t), a + .11 * math.sin(t)) for t in (z / 12 * math.tau * .8 for z in range(13))]; pg(e, 3, MG); pg(e, 2, MT); pb(*T(.505, a + math.pi / 32), .02, *MT, k=8); pp([T(.56, a - .03), T(.61, a), T(.56, a + .03), T(.53, a)], *MT); pp([T(.645, a + .07), T(.69, a + .1), T(.65, a + .13)], *MT)
for r, g in ((.47, MG), (.455, MT), (.43, MG), (.415, MT), (.39, MG)): pb(cx, cy, r, *g, k=40)
pb(cx, cy, .375, (226, 184, 94), 200, 50, 180, k=40)
# pelat emas di kaki, pelat berpaku dan panel ukir di atas
for y0, y1, x0 in ((.03, .6, .15), (4.84, 5.14, .34), (5.24, 5.68, .26)): pk(x0, 1.6, y0, y1, *MG); pk(x0 + .015, 1.6, y0 + .02, y1 - .02, *ME)
for r, y in enumerate((.12, .32, .5)): [paku(x, y, .026) for x in (.24 + (.15 if r % 2 else 0) + q * .3 for q in range(5))]
for r, y in enumerate((4.9, 4.99, 5.08)): [paku(x, y, .018) for x in (.42 + (.09 if r % 2 else 0) + q * .18 for q in range(7))]
pg([(.55, 5.26), (.55, 5.66)], 2.4, MG)
for q in range(5):
    x = .67 + q * .2
    for d in (0, math.pi / 4): pg([(x + .085 * math.cos(d + z * math.pi / 2), 5.46 + .15 * math.sin(d + z * math.pi / 2)) for z in range(5)], 1.8, MG)
pg([(1.496, 0), (1.496, 6)], 1.6, ((40, 20, 14), 30, 160, 0))
# daun pintu kayu berpetak (pintu lama di sisi Utsmani)
isi('pintu_kayu', (110, 62, 32), 130, 105)
for j in range(6):
    for i in range(2): kotak2('pintu_kayu', 12 + i * 66, 10 + j * 48, 70 + i * 66, 52 + j * 48, (84, 46, 24), 90, 115); bintang('pintu_kayu', 41 + i * 66, 31 + j * 48, 15, 2.4, (150, 92, 48), 170, 100)
# kisi ketupat putih (bukaan di atas pintu dan jendela atas) dan terali perunggu gelap (jendela bawah)
isi('kisi', (46, 54, 66), 60, 80); ketupat('kisi', 24, 6.5, (242, 240, 234), 170, 95)
isi('terali', (34, 40, 46), 60, 60, 40); ketupat('terali', 18.5, 2.6, (122, 98, 62), 160, 95, 110); garis('terali', [(0, 0), (146, 0), (146, 150), (0, 150), (0, 0)], 9, (122, 98, 62), 180, 95, 110)
# ukiran putih bidang ceruk menara pintu
isi('ukir', (226, 220, 208), 95, 115)
for j in range(6):
    for i in range(6): cx, cy = i * 50, j * 50; bintang('ukir', cx, cy, 24, 5, (249, 247, 241), 190, 100); bintang('ukir', cx + 25, cy + 25, 11, 4, (249, 247, 241), 180, 100)
# mawar: setengah lingkar berbatu belang dan jari-jari putih (jendela atas dinding perluasan); bunga: setengah lingkar putih berlubang (dinding Utsmani)
isi('mawar', (230, 206, 185), 128, 125); isi('bunga', (228, 188, 168), 128, 125)
for i in range(15): a0, a1 = i / 15 * math.pi, (i + 1) / 15 * math.pi; poli('mawar', [(100 - math.cos(a) * r, 100 - math.sin(a) * r) for a, r in ((a0, 99), (a1, 99), (a1, 64), (a0, 64))], (246, 244, 238) if i % 2 else BIRU, 165, 95)
for n, r in (('mawar', 62),):
    lingkar(n, 100, 100, r, (250, 248, 243), 175, 95, k=40); lingkar(n, 100, 100, r * .82, (206, 204, 200), 110, 100, k=40)
    for i in range(9): a = i / 8 * math.pi; garis(n, [(100, 100), (100 - math.cos(a) * r * .84, 100 - math.sin(a) * r * .84)], 5, (250, 248, 243), 175, 95)
    for i in range(8): a = (i + .5) / 8 * math.pi; lingkar(n, 100 - math.cos(a) * r * .62, 100 - math.sin(a) * r * .62, r * .1, (52, 60, 74), 50, 90)
    lingkar(n, 100, 100, r * .3, (250, 248, 243), 190, 95); lingkar(n, 100, 100, r * .16, BIRU, 130, 95)
# bunga: setengah lingkar putih dengan mawar bundar berlubang di tengah dan segitiga berukir di kiri kanannya
lingkar('bunga', 100, 100, 99, (250, 248, 243), 170, 95, k=48); lingkar('bunga', 100, 54, 50, (228, 188, 168), 100, 120, k=32); lingkar('bunga', 100, 54, 43, (252, 250, 246), 190, 90, k=32); lingkar('bunga', 100, 54, 31, (60, 66, 76), 60, 100, k=32)
for i in range(12): a = i / 12 * math.tau; garis('bunga', [(100, 54), (100 + 31 * math.cos(a), 54 + 31 * math.sin(a))], 4, (250, 248, 243), 180, 95); lingkar('bunga', 100 + 37 * math.cos(a), 54 + 37 * math.sin(a), 3, (210, 206, 198), 110, 95, k=8)
lingkar('bunga', 100, 54, 11, (250, 248, 243), 190, 95); lingkar('bunga', 100, 54, 5, (150, 152, 156), 90, 95)
for s in (-1, 1): poli('bunga', [(100 + s * 50, 92), (100 + s * 88, 92), (100 + s * 76, 60), (100 + s * 58, 40)], (96, 98, 102), 70, 110); [garis('bunga', [(100 + s * 50, 92 - k * 13), (100 + s * (88 - k * 9), 80 - k * 13)], 3.4, (250, 248, 243), 180, 95) for k in range(4)]; garis('bunga', [(100 + s * 66, 92), (100 + s * 64, 48)], 3.4, (250, 248, 243), 180, 95)
# genting hijau di tepi kanopi, plakat kosong, tambur kubah
isi('genting', (22, 84, 54), 90, 95)
for i in range(11): garis('genting', [(i * 20, 0), (i * 20, 60)], 9, (34, 120, 78), 190, 80)
isi('plakat', (240, 238, 232), 150, 100); kotak2('plakat', 6, 6, 250, 38, (222, 218, 208), 110, 110); x, y, w, h = 0, 0, 256, 44
A.buka('plakat'); A.text((130, 24), 'perlu aset kaligrafi', 17, (120, 124, 132))
isi('tambur', (236, 234, 228), 150, 100); kotak2('tambur', -2, 8, 258, 52, BIRU, 100, 95)
for i in range(8): x = i * 32; poli('tambur', busur(x + 5, x + 27, 12, 50), (246, 244, 238), 170, 95); poli('tambur', busur(x + 10, x + 22, 19, 50), (96, 116, 146), 90, 95)
# pita zigzag menara: biru keabuan (menara perluasan) dan merah (menara utama)
for n, c in (('zigzag', (134, 148, 170)), ('zigzag_merah', (176, 96, 78))):
    isi(n, (238, 232, 220), 128, 110)
    for j in range(-1, 9): garis(n, [(i * 20, j * 20 + (10 if i % 2 else 0)) for i in range(-1, 10)], 8, c, 110, 110)
# relung lengkung di segi delapan menara, ceruk tinggi di alasnya, bukaan galeri
isi('relung', (236, 226, 208), 140, 115); poli('relung', busur(40, 160, 20, 160), (246, 242, 232), 175, 105); poli('relung', busur(56, 144, 36, 160), (226, 214, 194), 100, 115); poli('relung', busur(78, 122, 66, 152), (50, 48, 50), 50, 110)
isi('ceruk', (228, 206, 184), 140, 120)
for j in range(12): garis('ceruk', [(0, j * 25), (146, j * 25)], 1, (204, 178, 156), 100, 130)
poli('ceruk', busur(16, 130, 14, 288), (246, 241, 230), 180, 105); poli('ceruk', busur(28, 118, 30, 284), (232, 216, 196), 90, 120); poli('ceruk', busur(52, 94, 150, 270), (48, 46, 48), 50, 110); bintang('ceruk', 73, 96, 26, 4, (248, 244, 234), 180, 100)
isi('ceruk_kecil', (240, 232, 216), 140, 115); poli('ceruk_kecil', busur(12, 88, 14, 190), (250, 247, 240), 180, 105); poli('ceruk_kecil', busur(24, 76, 28, 190), (54, 52, 54), 50, 110)
isi('galeri', (240, 234, 220), 150, 110)
for i in range(4): poli('galeri', busur(i * 50 + 7, i * 50 + 43, 12, 116), (250, 247, 240), 185, 105); poli('galeri', busur(i * 50 + 13, i * 50 + 37, 20, 116), (56, 56, 62), 50, 110)
isi('kapital', *EM)
for i in range(-1, 11): x = i * 20; poli('kapital', [(x + 2, 58), (x + 10, 10), (x + 18, 58)], (164, 118, 44), 110, 90, 160); garis('kapital', [(x, 60), (x + 10, 6), (x + 20, 60)], 2.4, (240, 204, 118), 220, 60, 170)
# kain payung terbuka: gambarnya seperempat saja (dicerminkan ke empat arah); tengah payung di sudut kiri atas petak, 280 titik = 13 m
UJUNG = [(i / 3, 1) for i in range(3)] + [(1, 1 - i / 3) for i in range(6)] + [(1 - i / 3, -1) for i in range(6)] + [(-1, -1 + i / 3) for i in range(6)] + [(-1 + i / 3, 1) for i in range(3)]
def tepi_kain(k):
    """tepi kain: 24 ujung lengan di sekeliling persegi ±1 (enam lengkungan tiap sisi), tiap lengkungan dibagi k ruas dan masuk ke dalam; mulai dari tengah sisi +z, searah +x"""
    R = []
    for a, b in zip(UJUNG, UJUNG[1:] + UJUNG[:1]):
        for q in range(k): t = q / k; x, z = (p + (r - p) * t for p, r in zip(a, b)); c = 1 - .05 * 4 * t * (1 - t); R.append((x * c, z * c))
    return R
TEPI = tepi_kain(6); K = 280
isi('kain', (250, 235, 214), 128, 130)
kut = lambda r, t: (math.sin(t) * r * K, math.cos(t) * r * K); NP = 32; TB, TG, TU = (92, 104, 140), (176, 188, 214), (242, 236, 230)
def melintang(a, b, w, c): garis('kain', [a, b], w, c, 150, 125)
bagi = lambda r: 3 * ((r - .1) / .52) ** .75                    # jumlah setengah jarak antarkelopak yang sudah dilewati garis pada jarak r
poli('kain', [(0, 0)] + [kut(.66 if i % 2 else .56, i / 64 * math.pi / 2 * 2) for i in range(33)], (232, 222, 220), 128, 130)
poli('kain', [(0, 0)] + [kut(.4, i / 24 * math.pi / 2) for i in range(25)], TU, 128, 130); poli('kain', [(0, 0)] + [kut(.2, i / 24 * math.pi / 2) for i in range(25)], (244, 206, 178), 128, 130)
for k in range(-6, 16):
    t = (k + .5) / NP * math.tau
    for sg in (-1, 1): L = [kut(r, t + sg * bagi(r) * math.pi / NP) for r in [.1 + .52 * q / 14 for q in range(15)]]; garis('kain', L, 1.5, TB, 160, 125)
    for n, z in ((2, .034), (3, .03)):                         # belah ketupat biru di atas persilangan garis
        r = .1 + .52 * (n / 3) ** (1 / .75); u = t + (n % 2) * math.pi / NP; w = z * .72 / r; P = [kut(r - z * .2, u), kut(r + z, u + w), kut(r + z * 2.4, u), kut(r + z, u - w)]; poli('kain', P, TG, 150, 125); garis('kain', P + P[:1], 1.3, TB, 165, 125)
    u = t + math.pi / NP; [garis('kain', [kut(.62, u + sg * math.pi / NP), kut(.67, u + sg * .5 * math.pi / NP), kut(.76, u)], 1.5, TB, 160, 125) for sg in (-1, 1)]
poli('kain', [(0, 0)] + [kut(.105, i / 24 * math.pi / 2) for i in range(25)], TB, 128, 130)
for x, y in UJUNG:
    if x > -.01 and y > -.01: garis('kain', [(x * .62 * K, y * .62 * K), (x * K, y * K)], 1.4, TB, 170, 125)
LT = [(x, y) for x, y in TEPI[-3:] + TEPI[:42]]
for q, w, c in ((.985, 9, (250, 248, 244)), (1.0, 4, TB), (.984, 1.6, TB), (.966, 2.4, TB)): garis('kain', [(x * q * K, y * q * K) for x, y in LT], w, c, 165, 120)
for sg in ((1, .8), (.8, 1)): garis('kain', [(K, K), (K * .9 * sg[0], K * .9 * sg[1]), (K * .76, K * .76)], 1.6, TB, 165, 125)
# bilah lengan payung (tegak: pangkal di bawah): krem berbutir, ketupat emas di atas, zigzag emas dan hijau
isi('lipat', (228, 214, 168), 140, 120)
for _ in range(1500): x, y = rng.uniform(0, 120), rng.uniform(0, 280); garis('lipat', [(x, y), (x + 1.5, y)], 1.2, [(206, 190, 142), (242, 232, 196)][int(rng.integers(2))], 140, 120)
HJ, KN = (112, 148, 118), ((214, 168, 40), 180, 80, 150)
for y0, y1, st, w, c in ((62, 80, 8, 4, KN), (84, 134, 8, 3.6, (HJ, 120, 110, 0)), (138, 156, 8, 4, KN)):
    y = y0
    while y < y1: garis('lipat', [(0, y - 5), (60, y + 5), (120, y - 5)], w, *c); y += st
poli('lipat', [(60, 8), (76, 30), (60, 54), (44, 30)], *KN); poli('lipat', [(44, 280), (60, 258), (76, 280)], *KN)
for x in (0, 120): garis('lipat', [(x, 0), (x, 280)], 6, (120, 112, 92), 60, 140)
for x in (30, 90): garis('lipat', [(x, 60), (x, 280)], 1.5, (150, 142, 118), 90, 130)
# mahkota tiang berpahat, pita tiga bintang, dan kaca lampu berbingkai emas
isi('pahat', (196, 166, 154), 110, 110)
for i in range(-10, 11): garis('pahat', [(i * 10, 0), (i * 10 + 100, 100)], 1.2, (222, 198, 186), 170, 105); garis('pahat', [(i * 10 + 100, 0), (i * 10, 100)], 1.2, (222, 198, 186), 170, 105)
P = [(51, 12), (76, 20), (74, 52), (51, 90), (28, 52), (26, 20)]; poli('pahat', P, (178, 146, 134), 80, 115); garis('pahat', P + P[:1], 3, (228, 206, 194), 200, 100); lingkar('pahat', 51, 34, 8, (228, 206, 194), 210, 100)
for sg in (-1, 1): garis('pahat', [(51, 80), (51 + sg * 12, 62), (51 + sg * 4, 52), (51 + sg * 15, 44), (51 + sg * 16, 28)], 2.4, (228, 206, 194), 200, 100)
isi('pita_bintang', (170, 166, 152), 120, 115); garis('pita_bintang', [(6, 6), (114, 6), (114, 38), (6, 38), (6, 6)], 2, (120, 116, 104), 80, 120)
for x in (28, 60, 92): bintang('pita_bintang', x, 22, 11, 3, (206, 202, 190), 200, 100); lingkar('pita_bintang', x, 22, 3, (206, 202, 190), 210, 100)
isi('lampu', *EM); kotak2('lampu', 8, 9, 52, 58, (108, 140, 156), 60, 35, 20); poli('lampu', [(8, 58), (30, 14), (52, 30), (52, 58)], (150, 178, 190), 60, 35, 20)
# granit merah muda tiang payung, granit abu-abu bangunan layanan, jeruji pagar hijau, gapura layanan
isi('merahmuda', (204, 170, 156), 128, 90)
for _ in range(500): x, y = rng.uniform(0, 100), rng.uniform(0, 40); garis('merahmuda', [(x, y), (x + 1, y)], 1, [(182, 146, 134), (226, 198, 186)][int(rng.integers(2))], 128, 90)
isi('batu_abu', (150, 156, 162), 96, 130)
for j in range(4):
    for i in range(-1, 3): t = int(rng.uniform(-9, 9)); x = i * 100 + (j % 2) * 50; a, b = max(-2, x + .8), min(202, x + 99); b > a and kotak2('batu_abu', a, j * 45 + .8, b, j * 45 + 44, tuple(q + t for q in (182, 188, 193)), 140, 120)
# jeruji pagar 2 × 1,8 m: pita bintang di atas dan bawah, anyaman lengkung silang di tengah, palang kembar, dan pelat pejal di kakinya
isi('jeruji', (158, 174, 172), 50, 120); HP = (WARNA['pagar'][0], 185, 90, 60)
for q in range(-1, 15):
    for e in (1, -1): garis('jeruji', [(q * 16 + 8 + e * 8 * math.sin(k / 6 * math.pi), 30 + k * 2.6) for k in range(26)], 2, *HP)
for y0 in (6, 98):
    kotak2('jeruji', -2, y0 - 3, 222, y0 + 25, *HP)
    for q in range(10): x = 11 + q * 22; kotak2('jeruji', x - 9, y0 + 2, x + 9, y0 + 20, (150, 166, 158), 90, 110, 20); bintang('jeruji', x, y0 + 11, 8, 1.8, *HP); lingkar('jeruji', x, y0 + 11, 2.6, *HP)
for y in (31, 88, 94): garis('jeruji', [(-2, y), (222, y)], 3, *HP)
kotak2('jeruji', -2, 122, 222, 152, *HP); kotak2('jeruji', 8, 128, 104, 146, (36, 66, 62), 165, 90, 60); kotak2('jeruji', 116, 128, 212, 146, (36, 66, 62), 165, 90, 60)
for x in (0, 110, 220): garis('jeruji', [(x, 0), (x, 152)], 8, *HP)
isi('gerbang_abu', (182, 188, 193), 140, 120); poli('gerbang_abu', busur(14, 106, 12, 162), (244, 245, 246), 175, 100); poli('gerbang_abu', busur(26, 94, 26, 162), (214, 219, 223), 100, 110); poli('gerbang_abu', busur(36, 84, 58, 162), (40, 46, 52), 50, 110)
for x in range(42, 84, 7): garis('gerbang_abu', [(x, 70), (x, 160)], 1.6, (86, 96, 102), 90, 100)
# kubah geser dilihat dari atas, seperempatnya (dicerminkan): lempeng putih berbingkai garis biru, segitiga kuning di sudut, kubah putih berhias bunga biru
isi('kubah_atas', (236, 240, 243), 128, 100); D = 254 / 9.2; BM, KU = (138, 182, 206), (216, 214, 150); BP = (190, 214, 228)
kotak2('kubah_atas', 0, 0, 254, 254, (232, 241, 246), 128, 100)
for q, w, c in ((8.7, 11, BP), (8.92, 2.4, BM), (8.46, 2.4, BM)): garis('kubah_atas', [(0, q * D), (q * D, q * D), (q * D, 0)], w, c, 140, 100)
# segitiga kuning kehijauan di sudut, berbingkai biru; lalu gelang biru di kaki kubah
P = [(8.05, 8.05), (8.05, 3.9)] + [((8.12 + .85 * abs(q - 7) ** 2 / 49) * math.cos(t), (8.12 + .85 * abs(q - 7) ** 2 / 49) * math.sin(t)) for q in range(1, 14) for t in (math.radians(25.8 + q * 2.743),)] + [(3.9, 8.05)]; poli('kubah_atas', [(x * D, y * D) for x, y in P], BP, 140, 100); c = sum(x for x, _ in P) / len(P), sum(y for _, y in P) / len(P)
Q = [(c[0] + (x - c[0]) * .74, c[1] + (y - c[1]) * .74) for x, y in P]; poli('kubah_atas', [(x * D, y * D) for x, y in Q], KU, 150, 100); garis('kubah_atas', [(x * D, y * D) for x, y in Q + Q[:1]], 2, BM, 150, 100)
lingkar('kubah_atas', 0, 0, 7.75 * D, BM, 150, 100, k=72); lingkar('kubah_atas', 0, 0, 7.62 * D, BP, 150, 100, k=72); lingkar('kubah_atas', 0, 0, 7.42 * D, BM, 150, 100, k=72); lingkar('kubah_atas', 0, 0, 7.3 * D, (244, 248, 250), 128, 95, k=72)
# roset biru di puncak: bintang pejal berlubang ketupat, enam belas sulur berujung cincin bergantian panjang dan pendek
kr = lambda r, t: (math.sin(t) * r * D, math.cos(t) * r * D)
poli('kubah_atas', [(0, 0)] + [kr(2.0 if q % 2 else 1.35, q / 16 * math.pi / 2) for q in range(17)], BM, 150, 95)
for q in range(5):
    t = q / 4 * math.pi / 2; garis('kubah_atas', [kr(1.6, t), kr(3.0, t)], 5.5, BM, 150, 95); lingkar('kubah_atas', *kr(3.42, t), .5 * D, BM, 150, 95); lingkar('kubah_atas', *kr(3.42, t), .26 * D, (244, 248, 250), 150, 95)
    for e in (-1, 1): garis('kubah_atas', [kr(1.9, t + e * .06), kr(2.35, t + e * .2), kr(2.7, t + e * .17), kr(2.72, t + e * .08)], 3.6, BM, 150, 95); poli('kubah_atas', [kr(1.25, t + e * .1), kr(1.5, t + e * .13), kr(1.75, t + e * .1), kr(1.5, t + e * .06)], (238, 245, 249), 120, 95)
    u = t + math.pi / 16
    if q < 4: garis('kubah_atas', [kr(1.6, u), kr(2.5, u)], 4, BM, 150, 95); lingkar('kubah_atas', *kr(2.75, u), .32 * D, BM, 150, 95); lingkar('kubah_atas', *kr(2.75, u), .15 * D, (244, 248, 250), 150, 95)
lingkar('kubah_atas', 0, 0, 1.05 * D, (238, 245, 249), 150, 95, k=32); lingkar('kubah_atas', 0, 0, .85 * D, BM, 150, 95, k=32); lingkar('kubah_atas', 0, 0, .6 * D, *EM)
# Kubah Hijau: satu dari delapan juring, dua baris jendela kecil di bagian bawahnya, rusuk tipis ke puncak
HK = (34, 92, 56); isi('gores', HK, 128, 105)
for x in range(0, 121, 15): garis('gores', [(x, 0), (x, 254)], 1.8, (24, 72, 42), 190, 100)
for y in range(20, 254, 26): garis('gores', [(0, y), (120, y)], 1, (28, 80, 48), 105, 110)
for y, h, n in ((236, 20, 4), (198, 15, 4)):
    for i in range(n): x = (i + .5) * 120 / n; poli('gores', busur(x - 8, x + 8, y - h - 4, y + 2), (46, 116, 72), 185, 100); poli('gores', busur(x - 4.5, x + 4.5, y - h, y), (14, 34, 24), 50, 90)
for y in (250, 214, 174): garis('gores', [(0, y), (120, y)], 3.4, (46, 116, 72), 200, 95)
# lembaran timbal tua kubah Utsmani, atap bergelombang, langkan, kotak kubah geser, pita hijau kosong, pintu kayu Utsmani
# Kubah Hijau: hijau lumut lembut; bidang kubahnya berpanel lebar dengan rusuk pipih, tamburnya bertingkat dengan jendela buta berbingkai
HG, HT2, HG3 = (66, 106, 76), (50, 86, 60), (84, 124, 94)
isi('hijau_kubah', HG, 128, 150); isi('hijau_muda', HG3, 128, 145)
for x in range(0, 151, 25): garis('hijau_kubah', [(x, 0), (x, 150)], 3, HG3, 190, 140); garis('hijau_kubah', [(x + 3, 0), (x + 3, 150)], 1.4, HT2, 100, 150)
for y in range(18, 150, 22): garis('hijau_kubah', [(0, y), (150, y)], .9, HT2, 112, 150)
for n, y0, y1, X in (('hijau_t1', 16, 50, (37, 112)), ('hijau_t2', 26, 64, (24, 50, 99, 125))):
    isi(n, HG, 128, 150)
    for x in X: w = 9 if n == 'hijau_t1' else 7; poli(n, busur(x - w - 3, x + w + 3, y0 - 4, y1 + 3), HG3, 175, 140); poli(n, busur(x - w, x + w, y0, y1), HT2, 80, 150); poli(n, busur(x - w + 3, x + w - 3, y0 + 5, y1), (30, 66, 42), 60, 150)
    h = A.at[n][3]
    for y in (3, h - 3): garis(n, [(0, y), (150, y)], 5, HG3, 180, 140)
    garis(n, [(0, 0), (0, h)], 3, HT2, 105, 150); garis(n, [(75, 0), (75, h)], 2, HT2, 105, 150)
isi('timbal_tua', (128, 134, 140), 128, 165)
for x in range(0, 121, 20): garis('timbal_tua', [(x, 0), (x, 120)], 1, (118, 124, 130), 136, 160)
isi('ombak', (206, 212, 217), 128, 130); [garis('ombak', [(x, 0), (x, 60)], 1.2, (182, 190, 197), 100, 130) for x in range(0, 121, 15)]; lingkar('ombak', 60, 30, 3, (120, 130, 138), 90, 120)
isi('langkan', (150, 158, 166), 70, 120); kotak2('langkan', -2, -2, 122, 9, PU, 190, 100); kotak2('langkan', -2, 42, 122, 52, PU, 190, 100)
for x in range(6, 121, 12): garis('langkan', [(x, 8), (x, 44)], 5.5, PU, 180, 100)
isi('dinding_kubah', (238, 240, 240), 140, 100); kotak2('dinding_kubah', -2, 0, 380, 8, (214, 220, 224), 180, 100)
for g in range(3):
    for i in range(5): x = 14 + g * 126 + i * 20; poli('dinding_kubah', busur(x, x + 16, 16, 70), (250, 251, 251), 180, 95); poli('dinding_kubah', busur(x + 3, x + 13, 20, 70), (84, 96, 110), 60, 90); [garis('dinding_kubah', [(x + 3, y), (x + 13, y)], 1.2, (222, 228, 232), 130, 100) for y in range(28, 70, 7)]
isi('pita_hijau', (28, 78, 48), 100, 100); garis('pita_hijau', [(3, 3), (253, 3), (253, 37), (3, 37), (3, 3)], 3, *EM); A.buka('pita_hijau'); A.text((130, 22), 'perlu aset kaligrafi', 15, (206, 184, 124))
isi('pintu_utsmani', (124, 66, 30), 130, 95); garis('pintu_utsmani', [(4, 4), (126, 4), (126, 250), (4, 250), (4, 4)], 6, (92, 46, 20), 90, 105)
for y0, y1 in ((16, 70), (80, 176), (186, 240)):
    kotak2('pintu_utsmani', 16, y0, 114, y1, (98, 50, 22), 90, 105); kotak2('pintu_utsmani', 22, y0 + 6, 108, y1 - 6, (142, 80, 38), 165, 90); bintang('pintu_utsmani', 65, (y0 + y1) / 2, min(20, (y1 - y0) / 2 - 10), 2.6, *EM); lingkar('pintu_utsmani', 65, (y0 + y1) / 2, 6, *EM)
atlas = A.bake(OUT, 'atlas_nabawi_luar', 2.0)

M = {'nb_luar': pbr('nb_luar', atlas), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .86, .6))}
S = {k: A.uv(k) for k in A.at}; B0 = 'nb_luar'
mid = lambda k: ((S[k][0] + S[k][2]) / 2, (S[k][1] + S[k][3]) / 2)
at = lambda k, u, v: (S[k][0] + u * (S[k][2] - S[k][0]), S[k][1] + v * (S[k][3] - S[k][1]))
PENUH = ((0, 0), (1, 0), (1, 1), (0, 1))


# ---------------------------------------------------------------- alat bentuk
def q4(m, pts, k, uvs=PENUH): m.quad(B0, pts, [at(k, *u) for u in uvs])
def flat(m, pts, k): m.quad(B0, pts, [mid(k)] * len(pts))
def kotak(m, F, u0, u1, v0, v1, d0, d1, k, back=False): m.box(B0, F, u0, u1, v0, v1, d0, d1, S[k], back=back)
def papan(m, F, u0, u1, v0, v1, d, k, uvs=PENUH): q4(m, [F(u0, v0, d), F(u1, v0, d), F(u1, v1, d), F(u0, v1, d)], k, uvs)
def polos(m, F, u0, u1, v0, v1, d, k): flat(m, [F(u0, v0, d), F(u1, v0, d), F(u1, v1, d), F(u0, v1, d)], k)
def geser(G, c, dd=0.0): return lambda u, v, d: G(u + c, v, d + dd)
def potong(a, b, sz):
    """ruas a..b dipotong di kelipatan sz"""
    X = [a] + [i * sz for i in range(math.floor(a / sz + 1e-6) + 1, math.ceil(b / sz - 1e-6))] + [b]; return list(zip(X, X[1:]))


def batu(m, F, u0, u1, v0, v1, d, k='batu', sz=3.0):
    """bidang tegak bertekstur balok yang ukurannya tetap (petak sz meter), dipotong di batas petaknya"""
    for a, b in potong(u0, u1, sz):
        for c, e in potong(v0, v1, sz):
            p, q = math.floor((a + b) / 2 / sz) * sz, math.floor((c + e) / 2 / sz) * sz; s, t = lambda u: (u - p) / sz, lambda v: (v - q) / sz
            q4(m, [F(a, c, d), F(b, c, d), F(b, e, d), F(a, e, d)], k, ((s(a), t(c)), (s(b), t(c)), (s(b), t(e)), (s(a), t(e))))


def alas(m, F, u0, u1, d, h=2.1, t=.18, ends=True):
    """alas granit cokelat yang sedikit menonjol dan miring di puncaknya"""
    batu(m, F, u0, u1, 0, h, d + t, 'dasar', 2.0); flat(m, [F(u0, h, d + t), F(u1, h, d + t), F(u1, h + .14, d), F(u0, h + .14, d)], 'dasar')
    if ends:
        P = lambda u: [F(u, 0, d + t), F(u, 0, d), F(u, h + .14, d), F(u, h, d + t)]
        flat(m, P(u1), 'dasar'); flat(m, P(u0)[::-1], 'dasar')


def lengkung(hw, sp, rise, n):
    """lengkung lancip dua pusat (tiap sisi busur lingkaran, bertemu di puncak) setinggi rise di atas kakinya, dibagi n ruas sama panjang; n genap supaya puncaknya ikut"""
    h = max(rise / hw, 1.06); R = (1 + h * h) / 2; a = math.asin(min(1, h / R)); a = a if R >= 1 and h <= R else math.pi - a; k = n // 2
    kiri = [(R - 1 - R * math.cos(a * i / k), R * math.sin(a * i / k)) for i in range(k + 1)]; q = rise / h
    return [(x * hw, sp + y * q) for x, y in kiri] + [(-x * hw, sp + y * q) for x, y in kiri[-2::-1]]


def muka(m, F, w, top, hw, sp, rise, d, n, k='batu', ring=0.0, y0=0.0, sz=3.0, rd=.06):
    """dinding selebar ±w dari y0 sampai top dengan bukaan lengkung ±hw; ring = lebar batu belang di sekelilingnya"""
    P = lengkung(hw, sp, rise, n); pk = sp + rise
    for a, b in ((-w, -hw), (hw, w)):
        if b - a > .02: batu(m, F, a, b, y0, pk, d, k, sz)
    if top > pk + .02: batu(m, F, -w, w, pk, top, d, k, sz)
    f = lambda x, y: ((x + hw) / (2 * hw), (y - sp) / max(sz, rise))
    for (x0, a0), (x1, a1) in zip(P, P[1:]): q4(m, [F(x0, a0, d), F(x1, a1, d), F(x1, pk, d), F(x0, pk, d)], k, (f(x0, a0), f(x1, a1), f(x1, pk), f(x0, pk)))
    if ring:
        R = lengkung(hw + ring, sp, rise + ring, n); e = d + rd
        for i in range(n): t0, t1 = i / n, (i + 1) / n; q4(m, [F(*P[i], e), F(*P[i + 1], e), F(*R[i + 1], e), F(*R[i], e)], 'belang', ((t0, 0), (t1, 0), (t1, 1), (t0, 1))); flat(m, [F(*R[i], e), F(*R[i + 1], e), F(*R[i + 1], d), F(*R[i], d)], 'timbal')


def rongga(m, F, hw, sp, rise, d0, d1, n, k, y0=0.0, belang=False):
    """sisi dalam bukaan lengkung dari d1 (depan) ke d0 (belakang)"""
    P = [(-hw, y0)] + lengkung(hw, sp, rise, n) + [(hw, y0)]
    for i, ((x0, a0), (x1, a1)) in enumerate(zip(P, P[1:])):
        G = [F(x0, a0, d1), F(x0, a0, d0), F(x1, a1, d0), F(x1, a1, d1)]
        if belang and 0 < i <= n: t0, t1 = (i - 1) / n, i / n; q4(m, G, 'belang', ((t0, 0), (t0, 1), (t1, 1), (t1, 0)))
        else: flat(m, G, k)


def isian(m, F, hw, sp, rise, d, n, k):
    """bidang yang mengisi lengkung (kisi di atas pintu)"""
    P = lengkung(hw, sp, rise, n); m.quad(B0, [F(x, y, d) for x, y in P[::-1]], [at(k, (x + hw) / (2 * hw), (y - sp) / (2 * hw)) for x, y in P[::-1]])


def putar(m, prof, n, k, at0=O, turn=0.0): m.lathe(B0, prof, n, at0, (*mid(k), *mid(k)), turn=turn)


def cincin(m, prof, n, k, rep=1, at0=O, turn=0.0):
    """benda putar yang tekstur k-nya diulang rep kali mengelilingi sumbu; prof dari bawah ke atas"""
    hs = [0]
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]): hs.append(hs[-1] + math.hypot(r1 - r0, h1 - h0))
    P = lambda i, j: at0 + V(math.sin(i / n * math.tau + turn) * prof[j][0], prof[j][1], math.cos(i / n * math.tau + turn) * prof[j][0])
    for j in range(len(prof) - 1):
        for i in range(n): u0 = (i * rep / n) % 1; u1 = min(1, u0 + rep / n); v0, v1 = hs[j] / hs[-1], hs[j + 1] / hs[-1]; q4(m, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], k, ((u0, v0), (u1, v0), (u1, v1), (u0, v1)))


def kubah(r, h, n): return [(max(.001, r * (math.cos(t) + .06 * math.sin(2 * t))), h * math.sin(t)) for t in (i / n * math.pi / 2 for i in range(n + 1))]


def pelipit(m, F, u0, u1, d, y0, y1, lod, bay=6.0, depan=.5):
    """pita pelipit putih: tatakan, deret jendela kecil dan medali, muqarnas, lalu bibir atap yang menonjol; y0..y1 seluruh tingginya"""
    h = y1 - y0; a, b, c = y0 + h * .1, y0 + h * .7, y0 + h * .84; n = max(1, round((u1 - u0) / bay)); w = (u1 - u0) / n
    if lod == 2:
        for i in range(n): papan(m, F, u0 + i * w, u0 + (i + 1) * w, y0, y1, d, 'pelipit')
        return
    kotak(m, F, u0, u1, y0, a, d, d + .16, 'putih')
    for i in range(n): papan(m, F, u0 + i * w, u0 + (i + 1) * w, a, b, d + .02, 'pelipit')
    t = max(1, round((u1 - u0) / 1.6))
    if lod == 0:
        for i in range(n):
            o = u0 + i * w; X = lambda q: o + q / 510 * w; r = w / 510
            for j in range(6): x = X(57 + j * 80 - (2 if j == 5 else 0)); kotak(m, F, x - 4 * r, x + 4 * r, a + (b - a) * .1, a + (b - a) * .54, d + .02, d + .1, 'muda'); kotak(m, F, x - 8 * r, x + 8 * r, a + (b - a) * .54, a + (b - a) * .62, d + .02, d + .13, 'putih')
            for j in range(5):
                P = [(X(59 + j * 80 + 36 * (1 - math.cos(k / 6 * math.pi))), a + (b - a) * (.62 + .24 * math.sin(k / 6 * math.pi))) for k in range(7)]
                for (p0, q0), (p1, q1) in zip(P, P[1:]): flat(m, [F(p0, q0, d + .11), F(p1, q1, d + .11), F(p1, q1 + .1, d + .11), F(p0, q0 + .1, d + .11)], 'putih')
            if i: mx, y = o, a + (b - a) * .48; kotak(m, F, mx - 32 * r, mx + 32 * r, y - 27 * r, y + 27 * r, d + .02, d + .08, 'putih'); m.quad(B0, [F(mx + 19 * r * math.cos(k / 8 * math.tau), y + 19 * r * math.sin(k / 8 * math.tau), d + .1) for k in range(8)], [mid('timbal')] * 8)
        g = max(1, round((u1 - u0) / .3))
        for i in range(g): x = u0 + (i + .5) * (u1 - u0) / g; flat(m, [F(x - .13, a, d + .05), F(x + .13, a, d + .05), F(x, a + h * .075, d + .14)], 'putih')
        for i in range(t): e, f = u0 + (u1 - u0) * i / t, u0 + (u1 - u0) * (i + 1) / t; q4(m, [F(e, b, d + .04), F(f, b, d + .04), F(f, c, d + depan * .8), F(e, c, d + depan * .8)], 'muqarnas')
        for u in (u0, u1): P = [F(u, b, d), F(u, b, d + .04), F(u, c, d + depan * .8), F(u, c, d)]; flat(m, P if u == u1 else P[::-1], 'putih'); flat(m, P[::-1] if u == u1 else P, 'putih')
    kotak(m, F, u0, u1, c if lod == 0 else b, y1, d, d + depan, 'putih')


def gigi(m, F, u0, u1, y, d, k, step=1.0):
    """gerigi kecil berpuncak bulat di atas dinding Utsmani"""
    n = round((u1 - u0) / step)
    for i in range(n): c = u0 + (i + .5) * (u1 - u0) / n; P = [(c - .3, y), (c + .3, y), (c + .3, y + .5), (c, y + .85), (c - .3, y + .5)]; flat(m, [F(a, b, d) for a, b in P], k); flat(m, [F(a, b, d - .25) for a, b in P[::-1]], k); flat(m, [F(*P[2], d), F(*P[2], d - .25), F(*P[3], d - .25), F(*P[3], d)], k); flat(m, [F(*P[3], d), F(*P[3], d - .25), F(*P[4], d - .25), F(*P[4], d)], k)


def dalam(m, B, T, lod):
    """sisi dalam petak dinding: marmer putih dengan relung dangkal, sama untuk semua dinding"""
    if lod == 2: polos(m, B, -3, 3, 0, 12, T, 'marmer'); return
    polos(m, B, -3, 3, 1.1, 12, T, 'marmer'); kotak(m, B, -3, 3, 0, 1.1, T, T + .12, 'dasar'); kotak(m, B, -3, 3, 8.8, 9.1, T, T + .1, 'emas')
    if lod == 0: G = geser(B, 0, .02); muka(m, G, 2.1, 8.2, 1.3, 5.0, 1.5, T, 10, 'gading', .34, y0=1.12); papan(m, G, -1.0, 1.0, 1.6, 4.6, T + .02, 'terali'); isian(m, G, 1.3, 5.0, 1.5, T - .01, 10, 'kisi')


# ---------------------------------------------------------------- bagian lengkung dari permukaan NURBS Blender (asetlib.permukaan_nurbs)
def nurbs(m, P, k, luar, ru=2, rv=2, ov=4, ou=4, uvs=PENUH[0] + PENUH[2]): tempel(m, B0, permukaan_nurbs(P, ru, rv, ou, ov), lambda u, v: at(k, uvs[0] + u * (uvs[2] - uvs[0]), uvs[1] + v * (uvs[3] - uvs[1])), luar)


def siku(m, F, x, d, lod):
    """siku penyangga kanopi: muka berukir meliuk huruf S dari dinding (kedalaman d) ke bawah kanopi (y 10,0), dan ikal kecil di kakinya"""
    w = .24; pr = [(d + .06, 8.1), (d + .34, 8.02), (d + .4, 8.36), (d + .24, 8.6), (d + .3, 9.1), (d + .42, 9.6), (d + .95, 9.72), (d + 1.32, 9.98)]
    P = [[F(x + a, y, e) for a in (-w, -w / 3, w / 3, w)] for e, y in pr]; nurbs(m, P, 'ukir', lambda p: F(0, -.4, 1) - F(0, 0, 0), 1, 2 if lod == 0 else 1, uvs=(.1, 0, .5, 1))
    B = permukaan_nurbs(P, 1, 2 if lod == 0 else 1)
    for q, s in ((0, -1), (-1, 1)):
        for r0, r1 in zip(B, B[1:]):      # pipi samping: dari liukan mundur ke bidang dinding
            a, b = r0[q], r1[q]; f = lambda p: F(x + s * w, p.y, d); G = [a, f(a), f(b), b]; flat(m, [t.copy() for t in (G if s < 0 else G[::-1])], 'putih')


def cangkang(m, F, hw, y, d, dalam, tinggi, k, lod):
    """kubah ceruk beralur: seperempat bola bergelombang di dalam lengkung selebar ±hw, dari kedalaman d mundur sejauh `dalam`, menghadap ke luar"""
    nu, nv = ((17, 6), (9, 4))[min(lod, 1)]; P = []
    for j in range(nv):
        t = j / (nv - 1) * math.pi / 2; baris = []
        for i in range(nu): a = i / (nu - 1) * math.pi; g = 1 - (.07 * math.sin(t) if i % 2 else 0); baris.append(F(-hw * math.cos(a) * g, y + tinggi * math.sin(a) * math.cos(t) * g, d - dalam * math.sin(t) * (math.sin(a) * .5 + .5) * g))
        P.append(baris)
    c = F(0, y, d); nurbs(m, P, k, lambda p: c - p, 1, 1, uvs=(0, 0, 1, .6))


def mahkota_jendela(m, F, y, T, lod):
    """mahkota di atas jendela Utsmani: pelipit bertingkat dan tympanum melengkung berpuncak bulat"""
    n = 9; w = .78; prof = lambda x: .1 + .5 * math.exp(-(x / .34) ** 2)
    P = [[F(-w + 2 * w * i / (n - 1), y + prof(-w + 2 * w * i / (n - 1)) * q, T + e) for i in range(n)] for q, e in ((0, .34), (.5, .36), (.9, .32), (1, .12))]
    nurbs(m, P, 'putih', lambda p: F(0, .3, 1) - F(0, 0, 0), 1, 1, uvs=(.3, .3, .7, .7)); lod == 0 and kotak(m, F, -.9, .9, y - .1, y + .04, T + .1, T + .48, 'putih')
    if lod == 0: m.quad(B0, [F(.17 * math.cos(i / 10 * math.tau), y + .3 + .17 * math.sin(i / 10 * math.tau), T + .39) for i in range(10)], [mid('hijau')] * 10)


def muqarnas_nurbs(m, y0, y1, r, R, n, tingkat, k, lod):
    """muqarnas balkon menara: tiap tingkat berupa selubung NURBS bergelombang n lekuk yang melebar ke atas, lekuknya berselang antar tingkat"""
    N = n * 2
    for t in range(tingkat):
        a, b = y0 + (y1 - y0) * t / tingkat, y0 + (y1 - y0) * (t + 1) / tingkat; ra, rb = r + (R - r) * t / tingkat, r + (R - r) * (t + 1) / tingkat; P = []
        for q in (0, .4, .8, 1):
            P.append([V(math.sin(w) * g, a + (b - a) * q, math.cos(w) * g) for w, g in ((i / N * math.tau + t % 2 * math.pi / n, (ra + (rb - ra) * (q ** 1.6)) * (1.0 if i % 2 else 1 + .26 * math.sin(q * math.pi * .72))) for i in range(N + 1))])
        nurbs(m, P, k, lambda p: V(p.x, -.6 * R, p.z), 2, 1, ou=3, uvs=(.3, .3, .7, .7)); putar(m, [(rb * 1.0, b - .03), (rb * 1.05, b), (rb * .96, b)], N if N <= 24 else 24, 'putih')


def kubah_beralur(m, y, r, h, n, k, lod):
    """kubah bawang beralur (puncak menara utama)"""
    N = n * 2; pr = [(.7, -.04), (1.04, .14), (1.1, .4), (.98, .66), (.6, .88), (.2, .97), (.03, 1)]
    P = [[V(math.sin(i / N * math.tau) * r * a * g, y + h * b, math.cos(i / N * math.tau) * r * a * g) for i in range(N + 1) for g in ((1.0 if i % 2 else 1 + .22 * math.sin(b * math.pi)),)] for a, b in pr]
    nurbs(m, P, k, lambda p: V(p.x, .3 * r, p.z), 2, 1, ou=3, uvs=(.3, .3, .7, .7))


def nb_dinding(lod):
    """petak dinding perluasan 6 × 12 m setebal 1,5 m: alas granit cokelat, granit krem kemerahan, jendela berterali, setengah lingkar berbatu belang di atasnya, dan pita pelipit putih.
    Sisi dalamnya polos: dilapisi nd_dinding (nabawi_dalam.glb) begitu pemain mendekat"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); T = .75; polos(m, B, -3, 3, 0, 12, T, 'batu'); flat(m, [F(-3, 12, T), F(3, 12, T), F(3, 12, -T), F(-3, 12, -T)], 'putih')
    if lod == 2:
        polos(m, F, -3, 3, 0, 2.1, T, 'dasar'); polos(m, F, -3, 3, 2.1, 9, T, 'batu'); papan(m, F, -.75, .75, 2.5, 5.4, T + .05, 'terali'); papan(m, F, -1.5, 1.5, 6.1, 7.6, T + .05, 'mawar'); pelipit(m, F, -3, 3, T, 9, 12, 2); return m
    alas(m, F, -3, 3, T, ends=False); w, y0, y1 = .72, 2.55, 5.35
    if lod == 0:
        batu(m, F, -3, -w, 2.1, 9, T); batu(m, F, w, 3, 2.1, 9, T); batu(m, F, -w, w, 2.1, y0, T); batu(m, F, -w, w, y1, 9, T); papan(m, F, -w, w, y0, y1, T - .3, 'terali')
        for a, b, c, e in ((-w, y0, -w, y1), (-w, y1, w, y1), (w, y1, w, y0), (w, y0, -w, y0)): flat(m, [F(a, b, T), F(a, b, T - .3), F(c, e, T - .3), F(c, e, T)], 'gading')
        kotak(m, F, -1.75, 1.75, 5.95, 6.12, T, T + .16, 'putih')
        P = [(-1.62 * math.cos(i / 14 * math.pi), 1.62 * math.sin(i / 14 * math.pi)) for i in range(15)]; G = lambda x, y: F(x, 6.12 + y, T + .1)
        m.quad(B0, [G(x, y) for x, y in P[::-1]], [at('mawar', .5 + x / 3.26, y / 1.63) for x, y in P[::-1]])
        for (a, b), (c, e) in zip(P, P[1:]): flat(m, [G(a, b), G(c, e), F(c, 6.12 + e, T), F(a, 6.12 + b, T)], 'timbal')
    else: batu(m, F, -3, 3, 2.1, 9, T); papan(m, F, -w, w, y0, y1, T + .03, 'terali'); papan(m, F, -1.62, 1.62, 6.12, 7.74, T + .03, 'mawar')
    pelipit(m, F, -3, 3, T, 9, 12, lod); return m


def nb_dinding_lama(lod):
    """petak dinding luar bangunan Utsmani 6 × 12 m: granit merah muda polos, dua pelipit tipis, setengah lingkar putih berlubang, jendela kecil berbingkai putih, gerigi di puncaknya"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); T = .75; dalam(m, B, T, lod); flat(m, [F(-3, 12, T), F(3, 12, T), F(3, 12, -T), F(-3, 12, -T)], 'gading')
    if lod == 2: polos(m, F, -3, 3, 0, 3.4, T, 'dasar'); polos(m, F, -3, 3, 3.4, 12, T, 'batu'); papan(m, F, -1.25, 1.25, 6.2, 7.45, T + .05, 'bunga'); return m
    alas(m, F, -3, 3, T, 3.4, ends=False); batu(m, F, -3, 3, 3.4, 12, T)
    for y, h, t in ((5.75, .22, .14), (8.6, .22, .14), (11.5, .5, .3)): kotak(m, F, -3, 3, y, y + h, T, T + t, 'gading')
    P = [(-1.25 * math.cos(i / 12 * math.pi), 1.25 * math.sin(i / 12 * math.pi)) for i in range(13)]; m.quad(B0, [F(x, 6.05 + y, T + .08) for x, y in P[::-1]], [at('bunga', .5 + x / 2.52, y / 1.26) for x, y in P[::-1]])
    if lod == 0:
        for (a, b), (c, e) in zip(P, P[1:]): flat(m, [F(a, 6.05 + b, T + .08), F(c, 6.05 + e, T + .08), F(c, 6.05 + e, T), F(a, 6.05 + b, T)], 'putih')
        for x in (-2.2, 2.2): kotak(m, F, x - .1, x + .1, 5.97, 8.6, T, T + .2, 'putih')
        kotak(m, F, -.62, .62, 1.5, 3.1, T + .18, T + .3, 'putih'); papan(m, F, -.4, .4, 1.7, 2.85, T + .32, 'terali'); kotak(m, F, -.75, .75, 3.1, 3.3, T + .1, T + .42, 'putih'); mahkota_jendela(m, F, 3.4, T, lod); gigi(m, F, -3, 3, 12, T, 'gading')
    return m


def separuh_pintu(m, F, seam, s, w, h, d, lod):
    """separuh pintu agung selebar w dan setinggi h pada bingkai F: tengah pintu di u = seam, engselnya ke arah s; medalinya mencembung (NURBS) di tingkat terdekat"""
    a, b = sorted((seam, seam + s * w)); U = lambda u, y: at('pintu_agung', y / h, abs(u - seam) / w); P = ((a, 0), (b, 0), (b, h), (a, h)); m.quad(B0, [F(u, y, d) for u, y in P], [U(u, y) for u, y in P])
    if lod: return
    q = w / 1.5; e = h / 6; cy = 2.72 * e; R = .39 * q; K = [[F(seam + s * R * math.sin(t) * math.cos(f), cy + R * e / q * math.sin(t) * math.sin(f), d + .17 * math.cos(t)) for f in (i / 6 * math.pi - math.pi / 2 for i in range(7))] for t in (i / 4 * math.pi / 2 + .001 for i in range(5))]
    n = F(0, 0, 1) - F(0, 0, 0); nurbs(m, K, 'emas', lambda p: n, 1, 1, uvs=(.3, .3, .7, .7))
    for r0, r1, z0, z1 in ((.455, .43, 0, .035), (.43, .4, .035, 0)):      # gelang di kaki cembungan
        for i in range(8): f0, f1 = (z / 8 * math.pi - math.pi / 2 for z in (i, i + 1)); c = lambda r, f, z: F(seam + s * r * q * math.cos(f), cy + r * e * math.sin(f), d + z); G = [c(r0, f0, z0), c(r0, f1, z0), c(r1, f1, z1), c(r1, f0, z1)]; flat(m, G if (G[1] - G[0]).cross(G[2] - G[0]).dot(n) > 0 else G[::-1], 'emas')


def daun(m, x, za, zb, k='pintu', h=6.0, lod=1):
    """daun pintu tegak lurus muka gerbang, terlihat dari dua sisi; za = tepi bebasnya, zb = engselnya. Daun selebar lebih dari 2 m bergambar pintu lengkap"""
    Gp, Gn = side_frame(NX, x), side_frame(-NX, -x)
    if k != 'pintu': q4(m, [Gp(-zb, 0, .03), Gp(-za, 0, .03), Gp(-za, h, .03), Gp(-zb, h, .03)], k); q4(m, [Gn(za, 0, .03), Gn(zb, 0, .03), Gn(zb, h, .03), Gn(za, h, .03)], k); return
    if zb - za > 2: c, w = (za + zb) / 2, (zb - za) / 2; [separuh_pintu(m, G, e * c, s, w, h, .03, lod) for G, e in ((Gp, -1), (Gn, 1)) for s in (-1, 1)]; return
    separuh_pintu(m, Gp, -za, -1, zb - za, h, .03, lod); separuh_pintu(m, Gn, za, 1, zb - za, h, .03, lod)


def portal(lod, lama):
    """portal pintu tunggal selebar 10 m setinggi 14 m dengan bukaan lengkung 7,2 m (tabrakannya tidak berubah), daun pintu terbuka ke dalam"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); n = (34, 10, 4)[lod]; T = 1.25; hw, sp, rs = 3.6, 4.7, 3.9; top = 13 if lama else 10.4
    for s in (-1, 1): G = side_frame(V(s, 0, 0), 5); batu(m, G, -T, T, 0, 14 if not lama else 13, 0); daun(m, s * (hw - .1), -T - 3.3, -T, 'pintu_kayu' if lama else 'pintu', 6.6, lod)
    muka(m, F, 5, top, hw, sp, rs, T, n, ring=0 if lod == 2 else .8 if not lama else 0); muka(m, B, 5, 13 if lama else 14, hw, sp, rs, T, n, 'gading', ring=.55 if lod == 0 else 0); rongga(m, F, hw, sp, rs, -T, T, n, 'putih')
    flat(m, [F(-5, 13 if lama else 14, T), F(5, 13 if lama else 14, T), F(5, 13 if lama else 14, -T), F(-5, 13 if lama else 14, -T)], 'putih')
    if lama:
        if lod == 2: return m
        for s in (-1, 1): alas(m, geser(F, s * 4.3), -.7, .7, T); kotak(m, F, min(s * 3.6, s * 4.1), max(s * 3.6, s * 4.1), 0, 9.2, T, T + .22, 'putih')
        kotak(m, F, -4.1, 4.1, 9.2, 9.5, T, T + .3, 'putih'); kotak(m, F, -4.1, 4.1, 9.5, 10.5, T, T + .2, 'hijau'); papan(m, F, -2.6, 2.6, 9.58, 10.42, T + .22, 'plakat'); kotak(m, F, -4.3, 4.3, 10.5, 10.85, T, T + .42, 'putih'); kotak(m, F, -5, 5, 12.4, 13, T, T + .3, 'gading')
        if lod == 0: gigi(m, F, -5, 5, 13, T, 'gading')
        return m
    pelipit(m, F, -5, 5, T, 10.4, 14, lod, 5.0)
    if lod < 2:
        for s in (-1, 1): alas(m, geser(F, s * 4.3), -.7, .7, T)
        papan(m, F, -2.2, 2.2, 9.62, 10.38, T + .1, 'plakat')
    if lod == 0:
        for s in (-1, 1): m.box('cahaya', F, s * 4.55 - .16, s * 4.55 + .16, 4.6, 5.3, T + .1, T + .4, (0, 0, 1, 1), back=True); kotak(m, F, s * 4.55 - .22, s * 4.55 + .22, 5.3, 5.45, T, T + .48, 'emas', True)
    return m


def nb_gerbang(lod): return portal(lod, False)
PINTU_LAMA = (2.0, 4.6)      # setengah lebar dan tinggi bukaan pintu Utsmani


def nb_gerbang_lama(lod):
    """pintu bangunan Utsmani pada petak dinding 10 × 13 m: bukaan persegi 4 × 4,6 m, bingkai marmer putih bertiang, dua pita hijau (aslinya bertulisan, di sini
    kosong), sepasang daun pintu kayu terbuka ke dalam; pelipit, setengah lingkar dan gerigi dinding di kiri kanannya menerus"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); T = 1.25; w, h = PINTU_LAMA
    for G, k in ((F, 'batu'), (B, 'gading')):
        for a, b in ((-5, -w), (w, 5)): batu(m, G, a, b, 0, h, T, k)
        batu(m, G, -5, 5, h, 13, T, k)
    for s in (-1, 1):
        G = side_frame(V(s, 0, 0), 5); batu(m, G, -T, T, 0, 13, 0); H = side_frame(V(-s, 0, 0), -w); polos(m, H, -T, T, 0, h, 0, 'putih'); daun(m, s * (w - .08), -T - 1.9, -T, 'pintu_utsmani', h - .1)
    flat(m, [F(-w, h, T), F(w, h, T), F(w, h, -T), F(-w, h, -T)][::-1], 'putih'); flat(m, [F(-5, 13, T), F(5, 13, T), F(5, 13, -T), F(-5, 13, -T)], 'gading')
    if lod == 2: papan(m, F, -2.9, 2.9, h, 6.9, T + .05, 'putih'); return m
    for s in (-1, 1):
        a, b = sorted((s * w, s * 3.0)); kotak(m, F, a, b, 0, h, T, T + .2, 'putih'); c = s * 2.5
        kotak(m, F, c - .34, c + .34, 0, .9, T + .2, T + .62, 'putih'); kotak(m, F, c - .34, c + .34, 5.45, 5.8, T + .2, T + .62, 'putih'); n = 8 if lod == 0 else 5; putar(m, [(.2, .9), (.17, 5.2), (.3, 5.45)], n, 'putih', V(c, 0, T + .4))
        p, q = sorted((s * 3.18, s * 5)); alas(m, F, p, q, T, 3.68)
    kotak(m, F, -3.0, 3.0, h, 5.8, T, T + .25, 'putih'); papan(m, F, -1.95, 1.95, h + .22, 5.45, T + .27, 'pita_hijau'); kotak(m, F, -3.05, 3.05, 5.8, 6.55, T, T + .5, 'putih'); papan(m, F, -2.85, 2.85, 5.88, 6.4, T + .52, 'pita_hijau'); kotak(m, F, -3.35, 3.35, 6.55, 6.85, T, T + .75, 'putih')
    for a, b in ((-5, -3.35), (3.35, 5)): kotak(m, F, a, b, 6.23, 6.47, T, T + .14, 'gading')
    kotak(m, F, -5, 5, 9.32, 9.55, T, T + .14, 'gading'); kotak(m, F, -5, 5, 12.46, 13, T, T + .3, 'gading')
    P = [(-1.3 * math.cos(i / 12 * math.pi), 1.3 * math.sin(i / 12 * math.pi)) for i in range(13)]; m.quad(B0, [F(x, 7.05 + y, T + .1) for x, y in P[::-1]], [at('bunga', .5 + x / 2.62, y / 1.31) for x, y in P[::-1]])
    if lod == 0: gigi(m, F, -5, 5, 13, T, 'gading'); [kotak(m, F, s * 2.75 - .24, s * 2.75 + .24, 3.0, 3.5, T + .2, T + .24, 'emas') for s in (-1, 1)]
    return m


def tiang(m, c, lod):
    """tiang serambi: alas granit abu-abu, batang marmer putih, mahkota emas; puncaknya di 5,7 m"""
    n = (10, 6)[min(lod, 1)]; W = lambda u, v, d: c + V(u, d, -v)
    kotak(m, W, -.36, .36, -.36, .36, 0, .5, 'abu'); putar(m, [(.33, .5), (.33, .62), (.25, .72), (.23, 4.85)], n, 'marmer'if lod else 'putih', c); cincin(m, [(.25, 4.85), (.29, 5.1), (.4, 5.7)], n, 'kapital', 2, c)


def kubah_putih(m, c, r, lod):
    """kubah putih bertambur biru di atas Gerbang Raja Fahd"""
    k = (20, 12, 6)[lod]; h = r * .62; cincin(m, [(r * 1.06, 0), (r * 1.06, h)], k, 'tambur', 4 if k % 4 == 0 else 2, c); putar(m, [(r * 1.12, h), (r * 1.12, h + .14), (r, h + .2)], k, 'putih', c)
    putar(m, [(a, h + .2 + b) for a, b in kubah(r, r * .95, (7, 4, 2)[lod])], k, 'putih', c); t = h + r * .95
    if lod < 2: putar(m, [(.1, t), (.2, t + .35), (.05, t + .6), (.12, t + .85), (0, t + 1.6)], 6, 'emas', c)


KISI = (7.0, 1.75)      # awal dan tinggi lengkung kisi di atas pintu: puncaknya 8,75, sedikit di bawah lengkung serambi


def kisi_pintu(m, F, d, n):
    """kisi putih yang mengisi seluruh bukaan di atas ambang pintu (6 m)"""
    papan(m, F, -1.5, 1.5, 6.0, KISI[0], d, 'kisi', ((0, 0), (1, 0), (1, .33), (0, .33))); P = lengkung(1.5, *KISI, n)
    m.quad(B0, [F(x, y, d) for x, y in P[::-1]], [at('kisi', (x + 1.5) / 3, .33 + (y - KISI[0]) / 3) for x, y in P[::-1]])


def gerbang_besar(lod, doors, domes=False):
    """balok gerbang yang menonjol 6 m dari garis dinding (z = 0, +z ke luar): satu pintu 3 × 6 m tiap petak 6 m, di depannya serambi lengkung belang di atas
    tiang marmer berpasangan, kanopi bergenting hijau dan pita pelipit; diapit dua menara pintu 6 × 9,75 m setinggi 16,5 m berceruk ukiran putih"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); n = (34, 10, 4)[lod]; nk = (16, 8, 4)[lod]; Wf = doors * 3.0; Z0, Z1, D, top, tt = 5.4, 6.6, 8.0, 14.0, 16.5; SK, RK = KISI
    for i in range(doors):
        cx = (i - (doors - 1) / 2) * 6.0; Fc, Bc = geser(F, cx), geser(B, -cx)
        muka(m, Bc, 3, top, 1.5, SK, RK, -Z0, nk, 'gading'); rongga(m, Fc, 1.5, SK, RK, Z0, Z1, nk, 'gading')
        for a, b in ((-3, -1.5), (1.5, 3)): polos(m, Fc, a, b, 0, 2.1, Z1, 'dasar'); batu(m, Fc, a, b, 2.1, 10.2, Z1)
        muka(m, Fc, 1.5, 10.2, 1.5, SK, RK, Z1, nk, y0=6.0); kisi_pintu(m, Fc, 6.2, nk); kisi_pintu(m, Bc, -6.12, nk)
        for sd in (-1, 1): daun(m, cx + sd * 1.44, Z0 - 1.5, Z0, lod=lod)
        if lod < 2: kotak(m, Fc, -1.5, 1.5, 5.9, 6.04, Z0 + .15, Z1 - .1, 'emas', True); papan(m, Fc, -1.5, 1.5, 6.04, 6.56, 6.26, 'plakat')
        # serambi: lengkung belang di atas balok impos dan tiang
        hw, sp, rs = 1.95, 6.8, 2.2
        P = lengkung(hw, sp, rs, n); muka(m, Fc, 3, 10.2, hw, sp, rs, D, n, ring=.8 if lod < 2 else 0, y0=sp); rongga(m, Fc, hw, sp, rs, Z1, D, n, 'putih', y0=sp, belang=True)
        for s in (-1, 1):
            a, b = (hw, 3) if s > 0 else (-3, -hw); papan(m, Fc, a, b, 5.7, sp, D + .1, 'impos', ((0, 0), (.5, 0), (.5, 1), (0, 1))); G = side_frame(V(-s, 0, 0), -(s * cx + hw)); sg = 1 if s > 0 else -1
            Q = [V(cx + s * hw, 5.7, Z1), V(cx + s * hw, 5.7, D + .1), V(cx + s * hw, sp, D + .1), V(cx + s * hw, sp, Z1)]; q4(m, Q if s > 0 else [Q[1], Q[0], Q[3], Q[2]], 'impos', ((0, 0), (.6, 0), (.6, 1), (0, 1)))
            flat(m, [Fc(a, 5.7, Z1), Fc(b, 5.7, Z1), Fc(b, 5.7, D + .1), Fc(a, 5.7, D + .1)], 'putih'); flat(m, [Fc(a, sp, D + .1), Fc(b, sp, D + .1), Fc(b, sp, D), Fc(a, sp, D)], 'putih')
            if lod < 2: tiang(m, V(cx + s * 2.5, 0, 7.45), lod)
            else: polos(m, Fc, s * 2.5 - .3, s * 2.5 + .3, 0, 5.7, 7.6, 'marmer')
        if lod == 0: kotak(m, Fc, -3, 3, 0, .05, Z1, 9.6, 'abu')
    # kanopi dan pita pelipit
    e = 9.5; flat(m, [F(-Wf, 10.0, Z1), F(Wf, 10.0, Z1), F(Wf, 10.0, e), F(-Wf, 10.0, e)], 'putih'); polos(m, F, -Wf, Wf, 10.0, 10.3, e, 'putih'); k = doors * 3
    for i in range(k): a, b = -Wf + i * 2 * Wf / k, -Wf + (i + 1) * 2 * Wf / k; q4(m, [F(a, 10.3, e + .06), F(b, 10.3, e + .06), F(b, 10.85, 8.6), F(a, 10.85, 8.6)], 'genting'); polos(m, F, a, b, 10.2, 10.3, e + .06, 'hijau')
    flat(m, [F(-Wf, 10.85, 8.6), F(Wf, 10.85, 8.6), F(Wf, 10.95, Z1), F(-Wf, 10.95, Z1)], 'timbal'); pelipit(m, F, -Wf, Wf, Z1, 10.9, top, lod)
    if lod < 2:
        for i in range(doors + 1): x = max(-Wf + .25, min(Wf - .25, -Wf + i * 6)); siku(m, F, x, D, lod)
    flat(m, [F(-Wf, top, Z1), F(Wf, top, Z1), F(Wf, top, Z0), F(-Wf, top, Z0)], 'putih')
    for sd in (-1, 1):                                         # menara pintu
        c = sd * (Wf + 3); Fc, Bc = geser(F, c), geser(B, -c); Go, Gi = side_frame(V(sd, 0, 0), Wf + 6), side_frame(V(-sd, 0, 0), -Wf); hp = 2.0; Zn = 7.0
        # sisi luar, sisi yang menghadap serambi, sisi dalam bangunan
        uo = (-9, .75) if sd > 0 else (-.75, 9); batu(m, Go, *uo, 2.1, 15.2, 0); ui = (lambda a, b: (a, b)) if sd > 0 else (lambda a, b: (-b, -a))
        batu(m, Gi, *ui(Z1, 9), 0, 15.2, 0); polos(m, Gi, *ui(-.75, Z1), 0, top, 0, 'gading'); polos(m, Gi, *ui(-.75, Z1), top, tt, 0, 'putih'); polos(m, Bc, -3, 3, 0, tt, .75, 'gading')
        flat(m, [Fc(-3, tt, 9), Fc(3, tt, 9), Fc(3, tt, -.75), Fc(-3, tt, -.75)], 'putih')
        if lod < 2: alas(m, Go, *((-9.18, .75) if sd > 0 else (-.75, 9.18)), 0); alas(m, Fc, -3.18, -hp, 9); alas(m, Fc, hp, 3.18, 9); alas(m, Gi, *ui(D + .2, 9.18), 0)
        else: polos(m, Go, *uo, 0, 2.1, 0, 'dasar')
        # muka: batu di kedua tepi, bidang ukiran putih di tengah dengan ceruk lengkung sedalam 2 m
        for a, b in ((-3, -hp), (hp, 3)): batu(m, Fc, a, b, 2.1 if lod < 2 else 0, 15.2, 9)
        if lod == 2: papan(m, Fc, -hp, hp, 0, 14.2, 9, 'ceruk'); polos(m, Fc, -hp, hp, 14.2, 15.2, 9, 'putih')
        else:
            muka(m, Fc, hp, 14.0, 1.6, 9.7, 1.9, 9, nk, 'ukir', y0=8.0, sz=4.0)
            for a, b in ((-hp, -1.6), (1.6, hp)): polos(m, Fc, a, b, 0, 8.0, 9, 'putih')
            polos(m, Fc, -hp, hp, 14.0, 15.2, 9, 'putih'); rongga(m, Fc, 1.6, 9.7, 1.9, Zn, 9, nk, 'gading'); polos(m, Fc, -1.6, 1.6, 0, 9.7, Zn, 'gading'); isian(m, Fc, 1.6, 9.7, 1.9, Zn, nk, 'ukir'); cangkang(m, Fc, 1.58, 9.7, 8.7, 1.65, 1.86, 'ukir', lod)
            kotak(m, Fc, -hp, hp, 13.7, 14.0, 9, 9.14, 'putih'); papan(m, Fc, -1.5, 1.5, 6.1, 6.62, Zn + .05, 'plakat')
            if lod == 0:
                for s in (-1, 1): [kotak(m, Fc, min(s * u, s * 2.05), max(s * u, s * 2.05), y, y + .5, 7.6, 9 + e, 'putih') for u, y, e in ((1.52, 8.7, .06), (1.4, 9.2, .16))]; papan(m, Fc, s * .75 - .4, s * .75 + .4, 7.1, 9.1, Zn + .05, 'ceruk_kecil')
                kotak(m, Fc, -.012, .012, 8.9, 11.5, 8, 8.024, 'emas', True); m.box('cahaya', Fc, -.16, .16, 8.35, 8.9, 7.85, 8.17, (0, 0, 1, 1), back=True)
        zp = 9.04 if lod == 2 else Zn + .06
        for h in (-1, 1): separuh_pintu(m, Fc, 0, h, 1.5, 6, zp, lod)
        # pelipit atas keliling
        for G, (a, b), d in ((Fc, (-3, 3), 9), (Go, uo, 0), (Gi, ui(-.75, 9), 0)):
            if lod == 2: polos(m, G, a, b, 15.2, tt, d + .1, 'putih'); continue
            kotak(m, G, a, b, 15.9, tt, d, d + .45, 'putih'); t = max(1, round((b - a) / 1.5))
            for i in range(t): p, q = a + (b - a) * i / t, a + (b - a) * (i + 1) / t; q4(m, [G(p, 15.2, d), G(q, 15.2, d), G(q, 15.9, d + .38), G(p, 15.9, d + .38)], 'muqarnas')
        if domes: kubah_putih(m, V(c, tt, 5.0), 2.2, lod)
    if domes:
        for i in range(doors): kubah_putih(m, V((i - (doors - 1) / 2) * 6.0, 13.1, 3.2), 2.35, lod)
    return m


def nb_gerbang5(lod): return gerbang_besar(lod, 5)
def nb_gerbang3(lod): return gerbang_besar(lod, 3)
def nb_gerbang_fahd(lod): return gerbang_besar(lod, 5, True)


# ---------------------------------------------------------------- menara
def balkon(m, y, r, R, lod, k='putih', n=None):
    """balkon di atas muqarnas: kerucut terbalik bertekstur lalu lantai dan pagar; tinggi seluruhnya 2,6 kali (R - r) + 1,3"""
    n = n or (24, 12, 6)[lod]; h = 1.7 * (R - r) + .4; rep = {24: 6, 16: 4, 12: 3, 8: 4, 6: 2}[n]
    if lod == 0: muqarnas_nurbs(m, y, y + h, r, R, 16 if R > 2.5 else 12, 3 if R > 2.5 else 2, k, lod)
    elif lod == 1: cincin(m, [(r, y), ((r + R) / 2, y + h * .55), (R, y + h)], n, 'muqarnas', rep)
    else: putar(m, [(r, y), (R, y + h)], n, k)
    putar(m, [(R + .12, y + h), (R + .12, y + h + .25)] + ([(R, y + h + .25), (R, y + h + 1.15), (R - .14, y + h + 1.15), (R - .14, y + h + .25)] if lod < 2 else []) + [(.3, y + h + .25)], n, k); return y + h + .25


def alas_menara(m, b, H, lod, k='ceruk', kk='gading'):
    """alas persegi selebar 2b: batu berceruk, bibir muqarnas di puncaknya"""
    for i in range(4):
        F = side_frame((NZ, NX, -NZ, -NX)[i], b)
        if lod == 2: polos(m, F, -b, b, 0, H, 0, 'batu'); papan(m, F, -b * .6, b * .6, H * .5, H * .93, .05, k); continue
        batu(m, F, -b, b, 0, H, 0); alas(m, F, -b - .18, b + .18, 0, 2.2); papan(m, F, -b * .62, b * .62, H * (.7 if k == 'relung' else .52), H * .95, .05, k); kotak(m, F, -b, b, H * .485, H * .5, 0, .14, kk)
    q = math.sqrt(2); t = math.pi / 4
    if lod < 2: cincin(m, [(b * q, H), (b * q + .5, H + .9), (b * q + 1.25, H + 1.8)], 4, 'muqarnas', 4, turn=t)
    putar(m, [(b * q + 1.25, H + 1.8), (b * q + 1.25, H + 2.9), (b * q + 1.05, H + 2.9), (b * q + 1.05, H + 2.0), (.3, H + 2.0)], 4, 'putih', turn=t); return H + 2.0


def segi8(m, y0, y1, r, k, lod, pan='relung', p=.36):
    """batang segi delapan dengan bidang bergambar di tiap sisinya"""
    t = math.pi / 8; putar(m, [(r, y0), (r, y1)], 8, k, turn=t); a = r * math.cos(t)
    if lod < 2:
        for i in range(8): w = i / 8 * math.tau; papan(m, side_frame(V(math.sin(w), 0, math.cos(w)), a + .03), -r * p, r * p, y0 + (y1 - y0) * .08, y1 - (y1 - y0) * .08, 0, pan)
        if lod == 0 and pan == 'relung':      # bingkai lengkung timbul dan jendela gelap yang masuk ke dalam
            g, b, t = r * p, y0 + (y1 - y0) * .08, y1 - (y1 - y0) * .08; ti = t - b
            for i in range(8):
                F = side_frame(V(math.sin(i / 8 * math.tau), 0, math.cos(i / 8 * math.tau)), a + .03); L0, L1 = [(-g * .72, b)] + lengkung(g * .72, t - ti * .2, ti * .13, 8) + [(g * .72, b)], [(-g, b)] + lengkung(g, t - ti * .2, ti * .19, 8) + [(g, b)]
                for j in range(len(L0) - 1): flat(m, [F(*L0[j], .14), F(*L0[j + 1], .14), F(*L1[j + 1], .14), F(*L1[j], .14)], k); flat(m, [F(*L0[j], 0), F(*L0[j + 1], 0), F(*L0[j + 1], .14), F(*L0[j], .14)], k); flat(m, [F(*L1[j], .14), F(*L1[j + 1], .14), F(*L1[j + 1], 0), F(*L1[j], 0)], k)
                for s in (-1, 1): putar(m, [(.09, b), (.09, b + ti * .74), (.15, b + ti * .78)], 5, 'timbal', F(s * g * .62, 0, .1))


def puncak_botol(m, y, r, h, lod, k='gading'):
    """puncak menara perluasan: tabung beralur, bahu cekung, buah lonjong, lalu bola-bola dan cincin emas; tinggi seluruhnya h (alur dan buahnya permukaan NURBS)"""
    n = (16, 8, 5)[lod]; u = h / 14
    if lod == 0:
        N = 32; pr = [(1, 0), (1.0, 1.2), (.98, 2.6), (.8, 3.1), (.4, 4.0), (.24, 5.2)]
        nurbs(m, [[V(math.sin(i / N * math.tau) * r * a * g, y + b * u, math.cos(i / N * math.tau) * r * a * g) for i in range(N + 1) for g in ((1.0 if i % 2 else 1 + .12 * max(0, 1 - b / 3.4)),)] for a, b in pr], k, lambda p: V(p.x, .2, p.z), 1, 2, ou=3, uvs=(.3, .3, .7, .7))
        P = [[V(math.sin(i / 12 * math.tau) * r * a, y + b * u, math.cos(i / 12 * math.tau) * r * a) for i in range(13)] for a, b in ((.24, 5.1), (.62, 5.7), (.7, 7.0), (.42, 8.2), (.1, 8.9), (.08, 9.2))]; nurbs(m, P, 'putih', lambda p: V(p.x, .1, p.z), 1, 2, uvs=(.3, .3, .7, .7))
        putar(m, [(r * 1.12, y + 2.55 * u), (r * 1.2, y + 2.7 * u), (r * .9, y + 2.9 * u)], n, 'putih')
    else: putar(m, [(r, y), (r, y + 2.6 * u), (r * .4, y + 4 * u), (r * .24, y + 5.2 * u), (r * .6, y + 6.2 * u), (r * .5, y + 7.6 * u), (.1, y + 9.2 * u)][::1 if lod == 1 else 2] + ([] if lod == 1 else []), n, k)
    z = y + 9.1 * u; s = u * .8
    if lod == 2: putar(m, [(.3 * s, z), (0, y + h)], 4, 'emas'); return
    putar(m, [(.14 * s, z), (.42 * s, z + .4 * s), (.12 * s, z + .8 * s), (.36 * s, z + 1.2 * s), (.1 * s, z + 1.6 * s), (.3 * s, z + 1.95 * s), (.07 * s, z + 2.3 * s), (.06 * s, y + h - 1.4 * s)], (8, 5)[lod], 'emas')
    c, R, q = V(0, y + h - .7 * s, 0), .62 * s, (14, 8)[lod]; w = .09 * s; P = lambda i, e: c + V(math.sin(i / q * math.tau) * (R + e[0] * w), -math.cos(i / q * math.tau) * (R + e[0] * w), e[1] * w); sec = [(-1, 0), (0, 1), (1, 0), (0, -1)]
    for i in range(q):
        for j in range(4): flat(m, [P(i, sec[j]), P(i + 1, sec[j]), P(i + 1, sec[(j + 1) % 4]), P(i, sec[(j + 1) % 4])], 'emas')


def lentera(m, y, r, h, lod, bulan=True, k='gading'):
    """puncak: lentera bertiang, kubah bawang, bola-bola dan bulan sabit emas; tinggi seluruhnya h"""
    n = (16, 8, 5)[lod]; u = h / 14
    if lod < 2: cincin(m, [(r, y), (r, y + 4 * u)], n, 'galeri', 4)
    else: putar(m, [(r, y), (r, y + 4 * u)], n, k)
    if lod < 2: putar(m, [(r, y + 4 * u - .01), (r * 1.35, y + 4 * u)], n, 'putih')
    putar(m, [(r * 1.35, y + 4 * u), (r * 1.35, y + 4.4 * u), (r * .75, y + 4.6 * u), (r * .8, y + 5.2 * u), (r * 1.02, y + 6.2 * u), (r * .8, y + 7.4 * u), (r * .3, y + 8.6 * u), (.12, y + 9.2 * u)][:: 1 if lod < 2 else 2] + [(.1, y + 9.4 * u)], n, 'putih')
    s = u * .9; z = y + 9.2 * u
    if lod == 2: putar(m, [(.35 * s, z), (0, y + h)], 4, 'emas'); return
    putar(m, [(.3 * s, z), (.62 * s, z + .5 * s), (.14 * s, z + 1.1 * s), (.42 * s, z + 1.5 * s), (.1 * s, z + 1.95 * s), (.07 * s, y + h - 1.3 * s)], (8, 5)[lod], 'emas')
    c, R, q = V(0, y + h - .7 * s, 0), .7 * s, (12, 6)[lod]; a = lambda i: (-.8 + 1.6 * i / q) * math.pi; w = lambda i: .16 * s * math.sin(math.pi * i / q) + .015 * s
    P = lambda i, e: c + V(math.sin(a(i)) * (R - e[0] * w(i)), -math.cos(a(i)) * (R - e[0] * w(i)), e[1] * w(i)); sec = [(-1, 0), (0, .8), (1, 0), (0, -.8)]
    for i in range(q):
        for j in range(4): flat(m, [P(i, sec[j]), P(i + 1, sec[j]), P(i + 1, sec[(j + 1) % 4]), P(i, sec[(j + 1) % 4])], 'emas')


def batang(m, y0, y1, r, lod, k='gading', pita=None, r1=None):
    """batang bulat dengan pita zigzag di antara dua bagian polosnya"""
    n = (20, 10, 6)[lod]; r1 = r1 or r
    if not pita: putar(m, [(r, y0), (r1, y1)], n, k); return
    a, b, z = pita; h = y1 - y0; R = lambda t: r + (r1 - r) * t; putar(m, [(r, y0), (R(a), y0 + a * h)], n, k); cincin(m, [(R(a) + .04, y0 + a * h), (R(b) + .04, y0 + b * h)], n, z, {20: 4, 10: 5, 6: 3}[n]); putar(m, [(R(b), y0 + b * h), (r1, y1)], n, k)


def menara_nb104(lod):
    """menara perluasan kedua setinggi 104 m: alas persegi, segi delapan berceruk, batang bulat berpita zigzag biru keabuan, galeri, batang ramping, lentera"""
    m = Mesh(); y = alas_menara(m, 3.6, 29, lod); segi8(m, y, 42.5, 3.15, 'gading', lod); y = balkon(m, 42.5, 3.0, 4.3, lod, 'gading'); n = (20, 10, 6)[lod]
    cincin(m, [(2.55, y), (2.55, y + 5.5)], n, 'galeri', 4 if n == 20 else 2); batang(m, y + 5.5, 66, 2.55, lod, pita=(.15, .72, 'zigzag'), r1=2.45); y = balkon(m, 66, 2.45, 3.6, lod, 'gading')
    cincin(m, [(2.0, y), (2.0, y + 5)], n, 'galeri', 4 if n == 20 else 2); batang(m, y + 5, 82, 2.0, lod, pita=(.25, .6, 'zigzag'), r1=1.9); y = balkon(m, 82, 1.9, 2.8, lod, 'gading'); puncak_botol(m, y, 1.35, 104 - y, lod); return m


def menara_nb70(lod):
    """dua menara perluasan pertama (sudut timur laut dan barat laut bangunan lama) setinggi 70 m"""
    m = Mesh(); y = alas_menara(m, 3.3, 20, lod); segi8(m, y, 31, 2.7, 'gading', lod); y = balkon(m, 31, 2.6, 3.7, lod, 'gading')
    batang(m, y, 46.5, 2.15, lod, pita=(.2, .8, 'zigzag'), r1=2.05); y = balkon(m, 46.5, 2.05, 3.0, lod, 'gading'); n = (20, 10, 6)[lod]; cincin(m, [(1.6, y), (1.6, y + 4.2)], n, 'galeri', 4 if n == 20 else 2); y = balkon(m, y + 4.2, 1.6, 2.2, lod, 'gading'); puncak_botol(m, y, 1.1, 70 - y, lod); return m


def menara_utama(lod):
    """menara tenggara (menara utama, di samping Kubah Hijau): batu putih, alas persegi tinggi, segi delapan berukir, batang berzigzag merah, galeri terbuka, kubah bawang putih"""
    m = Mesh(); y = alas_menara(m, 2.35, 24, lod, 'relung', 'putih'); segi8(m, y, 34.5, 2.2, 'putih', lod, 'ukir'); y = balkon(m, 34.5, 2.1, 3.0, lod); batang(m, y, 45.5, 1.85, lod, 'putih', (.15, .85, 'zigzag_merah'), 1.8)
    y = balkon(m, 45.5, 1.8, 2.6, lod); n = (20, 10, 6)[lod]; cincin(m, [(1.55, y), (1.55, y + 5.5)], n, 'galeri', 4 if n == 20 else 2); y = balkon(m, y + 5.5, 1.55, 2.2, lod); lentera(m, y, 1.25, 70 - y, lod); lod == 0 and kubah_beralur(m, y + (70 - y) / 14 * 4.5, 1.42, (70 - y) / 14 * 4.6, 14, 'putih', lod); return m


def menara_salam(lod):
    """menara barat daya (Bab as-Salam): alas persegi, segi delapan putih bergaris, balkon, lalu kerucut runcing hijau"""
    m = Mesh(); y = alas_menara(m, 2.35, 22, lod, 'relung', 'putih'); segi8(m, y, 36, 2.1, 'putih', lod); y = balkon(m, 36, 2.0, 2.9, lod); batang(m, y, 50, 1.7, lod, 'putih', (.55, .85, 'zigzag'), 1.65); y = balkon(m, 50, 1.65, 2.4, lod)
    n = (16, 8, 5)[lod]; putar(m, [(1.35, y), (1.35, y + 2.2), (1.6, y + 2.3), (1.45, y + 2.6), (.12, 67)], n, 'hijau'); putar(m, [(.1, 66.6), (.4, 67.3), (.1, 67.9), (.26, 68.4), (.05, 68.9), (0, 70)], (8, 5, 4)[lod], 'emas'); return m


# ---------------------------------------------------------------- pelataran: payung, pagar, bangunan layanan
def tiang_payung(m, lod, dalam):
    """tiang payung sampai puncak lampunya (10,4 m): umpak persegi, batang segi delapan, mahkota berpahat yang melebar menjadi persegi, pita bintang, dan
    empat lampu berbingkai emas. Di pelataran granit merah muda; di halaman dalam batangnya marmer putih bermahkota emas"""
    k = 'marmer' if dalam else 'merahmuda'; t = math.pi / 8; q = math.pi / 4; r2 = math.sqrt(2)
    if lod == 2: putar(m, [(.7, 0), (.5, 7.0), (1.0, 8.6)], 4, k, turn=q); putar(m, [(1.0, 8.6), (1.2, 10.1), (.5, 10.6)], 4, 'emas', turn=q); return
    cincin(m, [(1.0 * r2, 0), (1.0 * r2, .75)], 4, k, 4, turn=q); putar(m, [(1.0 * r2, .75), (.66, 1.2)], 4, k, turn=q); cincin(m, [(.6, 1.15), (.6, 1.35), (.5, 1.45), (.46, 6.7)], 8, k, 4, turn=t)
    if lod == 0: putar(m, [(.5, 6.6), (.58, 6.7), (.58, 6.86), (.5, 6.95)], 8, 'emas' if dalam else 'muda', turn=t)
    for i in range(4):                                         # mahkota: empat muka trapesium dan empat muka segitiga di sudutnya, dari segi delapan ke persegi
        F = side_frame((NZ, NX, -NZ, -NX)[i], 0); a, b, c = .2, .47, .72; kp = 'kapital' if dalam else 'pahat'
        q4(m, [F(-a, 6.9, b), F(a, 6.9, b), F(c, 8.1, c), F(-c, 8.1, c)], kp); flat(m, [F(a, 6.9, b), F(b, 6.9, a), F(c, 8.1, c)], 'muda' if not dalam else 'emas')
        papan(m, F, -c, c, 8.1, 8.75, c, 'pita_bintang'); flat(m, [F(-c, 8.75, c), F(c, 8.75, c), F(.6, 8.85, .6), F(-.6, 8.85, .6)], k); polos(m, F, -.6, .6, 8.85, 10.1, .6, k)
        u, v = .36, .3                                         # lampu: mengecil ke bawah, atapnya limas emas
        G = lambda x, y, d: F(x, y, d); A0, A1 = [(-v, .9), (v, .9), (v, .6), (-v, .6)], [(-u, 1.02), (u, 1.02), (u, .6), (-u, .6)]
        q4(m, [G(-v, 8.95, .9), G(v, 8.95, .9), G(u, 10.05, 1.02), G(-u, 10.05, 1.02)], 'lampu')
        for sg in (-1, 1): Q = [G(sg * v, 8.95, .9), G(sg * v, 8.95, .6), G(sg * u, 10.05, .6), G(sg * u, 10.05, 1.02)]; q4(m, Q if sg > 0 else Q[::-1], 'lampu', PENUH if sg > 0 else PENUH[::-1])
        flat(m, [G(-v, 8.95, .6), G(v, 8.95, .6), G(v, 8.95, .9), G(-v, 8.95, .9)], 'emas'); e = .46; y = 10.02
        flat(m, [G(-e, y, 1.12), G(e, y, 1.12), G(.3, 10.4, .6), G(-.3, 10.4, .6)], 'emas'); flat(m, [G(e, y, 1.12), G(e, y, .6), G(.3, 10.4, .6)], 'emas'); flat(m, [G(-e, y, .6), G(-e, y, 1.12), G(-.3, 10.4, .6)], 'emas')
        if lod == 0: m.quad('cahaya', [G(-.13, 9.15, .955), G(.13, 9.15, .955), G(.15, 9.7, 1.01), G(-.15, 9.7, 1.01)], [(.5, .5)] * 4)
    putar(m, [(.86, 10.05), (.75, 10.4), (.3, 10.6)], 8 if lod == 0 else 4, 'emas', turn=q)


def mustaka_payung(m, y, lod): putar(m, [(.34, y - .1), (.16, y + .1), (.1, y + .2), (.27, y + .42), (.1, y + .62), (.17, y + .75), (0, y + 1.3)] if lod < 2 else [(.3, y), (0, y + 1.3)], (8, 6, 4)[lod], 'emas')


def kanopi_payung(lod, dalam):
    """payung terbuka 26 × 26 m: corong kain krem bermotif kelopak, tepi bergelombang di 14,04 m dengan 24 ujung lengan, empat lengan lebar ke sudut,
    empat lengan sempit ke tengah sisi, enam belas jari penopang, kerucut kain di tengah dan mustaka emas"""
    m = Mesh(); tiang_payung(m, lod, dalam); W, E, y0 = 13.0, 14.04, 10.5; Q = tepi_kain(3) if lod == 0 else UJUNG if lod == 1 else UJUNG[::3]; n = len(Q)
    R = [.055, .12, .32, 1] if lod == 0 else [.055, .17, 1] if lod == 1 else [.055, 1]
    def P(i, r, dy=0.0):
        x, z = Q[i % n]; L = math.hypot(x, z); f = min(1, max(0, (r - .1) / .4)); a = 1 / L * (1 - f) + f; h = max(0, (r - .055) / .945) ** .42; return V(x * r * a * W, y0 + (E - y0) * h - dy, z * r * a * W)
    uv = lambda p: at('kain', min(1, abs(p.x) / W), 1 - min(1, abs(p.z) / W))
    for a, b in zip(R, R[1:]):
        for i in range(n):
            for G in ([P(i, a), P(i, b), P(i + 1, b), P(i + 1, a)], [P(i + 1, a, .05), P(i + 1, b, .05), P(i, b, .05), P(i, a, .05)]): m.quad(B0, G, [uv(p) for p in G])
    if lod < 2: putar(m, [(.45, 10.2), (.72, 10.3), (.72, y0 + .1)], 8, 'timbal'); putar(m, [(.17, 10.4), (.17, 14.0)], 6, 'emas')
    # kerucut tengah, lalu lengan di atas kain
    k = 8 if lod < 2 else 4; hb, yh = 2.5, 13.75
    for i in range(k): a, b = [V(math.sin(j / k * math.tau) * hb, yh, math.cos(j / k * math.tau) * hb) for j in (i, i + 1)]; C = V(0, 14.65, 0); u = lambda p: at('kain', min(1, abs(p.x) / W), 1 - min(1, abs(p.z) / W)); m.quad(B0, [a, b, C], [u(a), u(b), at('kain', 0, 1)]); lod < 2 and m.quad(B0, [b, a, C - V(0, .05, 0)], [u(b), u(a), at('kain', 0, 1)])
    mustaka_payung(m, 14.6, lod); atas = lambda f: 13.85 + .5 * math.sin(min(1, f * 1.6) * math.pi / 2)
    def lengan(x, z, w, r0, r1, seg, k='lipat', v=(0, 1)):
        d = V(x, 0, z); L = d.length; d = d / L; s = V(d.z, 0, -d.x) * (w / 2); pts = [r0 + (r1 - r0) * i / seg for i in range(seg + 1)]
        for a, b in zip(pts, pts[1:]):
            p, q = d * a + V(0, atas((a - 2) / 11), 0), d * b + V(0, atas((b - 2) / 11), 0); c, e = [v[0] + (v[1] - v[0]) * (1 - (t - r0) / (r1 - r0)) for t in (a, b)]; h = V(0, .14, 0)
            q4(m, [p + s, p - s, q - s, q + s], k, ((1, c), (0, c), (0, e), (1, e)))
            if lod == 0: flat(m, [p + s - h, p + s, q + s, q + s - h], 'krem'); flat(m, [p - s, p - s - h, q - s - h, q - s], 'krem'); flat(m, [p - s - h, p + s - h, q + s - h, q - s - h], 'krem')
    for x, z in ((1, 1), (1, -1), (-1, -1), (-1, 1)): lengan(x, z, 1.15, 1.7, 17.8, (4, 2, 1)[lod])
    if lod < 2:
        for x, z in ((0, 1), (1, 0), (0, -1), (-1, 0)): lengan(x, z, .55, 1.7, 13.0, 3 if lod == 0 else 1)
    if lod == 0:
        for i, (x, z) in enumerate(UJUNG):                 # jari penopang dari lengan terdekat ke ujung-ujung tepi lainnya
            if i % 3 == 0: continue
            c = UJUNG[(i + 1) // 3 * 3 % 24]; L = math.hypot(*c); g = 6.2 if L > 1.2 else 5.2; p = V(c[0] / L * g, atas((g - 2) / 11) - .05, c[1] / L * g); q = V(x * W, 14.12, z * W); d = (q - p).normalized(); s = V(d.z, 0, -d.x) * .09
            flat(m, [p + s, p - s, q - s, q + s], 'krem'); h = V(0, .12, 0); flat(m, [p - s - h, p + s - h, q + s - h, q - s - h], 'krem')
    return m


def payung_lipat(lod, dalam):
    """payung terlipat, puncak 21,07 m: delapan bilah krem bergaris emas dan hijau yang rapat, ujung atasnya merenggang seperti mahkota, ujung bawahnya di antara lampu"""
    m = Mesh(); tiang_payung(m, lod, dalam)
    if lod == 2: cincin(m, [(1.02, 10.2), (1.12, 18.6), (.7, 19.8)], 8, 'lipat', 8, turn=math.pi / 8); mustaka_payung(m, 19.77, 2); return m
    putar(m, [(.62, 10.3), (.62, 19.0), (.3, 19.8)], 8, 'emas'); Y = [(10.35, .4, .98), (18.3, .43, 1.06), (18.9, .3, .98), (19.85, .22, .62)]; vv = lambda y: (y - 10.0) / 9.85
    for i in range(8):
        w = i / 8 * math.tau; F = side_frame(V(math.sin(w), 0, math.cos(w)), 0)
        for (y, a, r), (z, b, q) in zip(Y, Y[1:]):
            e, f = a / .86, b / .86; q4(m, [F(-a, y, r), F(a, y, r), F(b, z, q), F(-b, z, q)], 'lipat', ((.5 - e / 2, vv(y)), (.5 + e / 2, vv(y)), (.5 + f / 2, vv(z)), (.5 - f / 2, vv(z))))
            if lod == 0: flat(m, [F(a, y, r), F(a, y, r - .22), F(b, z, q - .22), F(b, z, q)], 'krem'); flat(m, [F(-a, y, r - .22), F(-a, y, r), F(-b, z, q), F(-b, z, q - .22)], 'krem')
        if i % 2: a, _, r = Y[0]; m.quad(B0, [F(-.16, 9.6, .92), F(.16, 9.6, .92), F(.4, a, r), F(-.4, a, r)], [at('lipat', .32, 0), at('lipat', .68, 0), at('lipat', .96, .06), at('lipat', .04, .06)])
    mustaka_payung(m, 19.77, lod); return m


def payung(lod): return kanopi_payung(lod, False)
def payung_tutup(lod): return payung_lipat(lod, False)
def payung_dalam(lod): return kanopi_payung(lod, True)
def payung_dalam_tutup(lod): return payung_lipat(lod, True)


def nb_pagar(lod):
    """pagar halaman sepanjang 4 m setinggi 2 m: jeruji hijau tua berpita bintang dan pelat pejal di kakinya, ujung tombak emas"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0)
    for G in (F, B):
        for a in (-2, 0) if lod < 2 else (-2,): papan(m, G, a, a + (2 if lod < 2 else 4), .06, 1.85, .03, 'jeruji')
    if lod == 2: return m
    for x in (-1, 0, 1): kotak(m, F, x - .04, x + .04, .06, 1.9, -.06, .06, 'pagar', True)
    kotak(m, F, -2, 2, 1.82, 1.92, -.06, .06, 'pagar', True); kotak(m, F, -2.07, -1.93, .3, 2.0, -.07, .07, 'pagar', True)
    if lod == 0:
        for i in range(10): x = -1.8 + i * .4; flat(m, [F(x - .03, 1.92, 0), F(x + .03, 1.92, 0), F(x, 2.12, 0)], 'emas'); flat(m, [B(-x - .03, 1.92, 0), B(-x + .03, 1.92, 0), B(-x, 2.12, 0)], 'emas')
    return m


def ikal(m, B0_, cx, cy, r, arah, k='emas', putaran=1.35, n=12, t=.035):
    """ikal emas: pita spiral pada bidang B0_(u, v, d), terlihat dari dua sisi"""
    T = [(r * (1 - .8 * i / n), i / n * putaran * math.tau) for i in range(n + 1)]; P = lambda q, e: B0_(cx + arah * math.cos(q[1]) * (q[0] + e), cy + math.sin(q[1]) * (q[0] + e), 0)
    for a, b in zip(T, T[1:]): g = [P(a, -t), P(a, t), P(b, t), P(b, -t)]; flat(m, g, k); flat(m, [q.copy() for q in g[::-1]], k)


def nb_daun_pagar(lod):
    """satu daun gerbang pagar selebar 2,6 m yang terbuka ke dalam: engsel di x = 0, daunnya ke arah +x; bingkai dan jeruji hijau tua, gagang dan mahkota ikal emas"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); w = 2.6
    for G, a in ((F, 0), (B, -w)): papan(m, G, a, a + w, .12, 1.9, .04, 'jeruji')
    if lod == 2: return m
    for x in (.05, w / 2, w - .05): kotak(m, F, x - .06, x + .06, .06, 2.0, -.07, .07, 'pagar', True)
    for y in (.1, .62, 1.94): kotak(m, F, 0, w, y - .05, y + .05, -.06, .06, 'pagar', True)
    if lod == 0:
        for G, x in ((F, w - .22), (B, -w + .22)): kotak(m, G, x - .03, x + .03, .85, 1.35, .08, .14, 'emas'); [kotak(m, G, x - .05, x + .05, y - .04, y + .04, .04, .14, 'emas') for y in (.87, 1.33)]
        for c, r, d in ((.32, .2, 1), (.78, .26, -1), (1.3, .34, 1), (1.82, .26, 1), (2.28, .2, -1)): ikal(m, F, c, 2.0 + r, r, d)
    else: flat(m, [F(.2, 2.0, 0), F(w - .2, 2.0, 0), F(w / 2, 2.6, 0)], 'emas'); flat(m, [B(-w + .2, 2.0, 0), B(-.2, 2.0, 0), B(-w / 2, 2.6, 0)], 'emas')
    return m


def nb_pilar(lod):
    """pilar gerbang pagar: granit merah muda 1,4 × 1,4 m setinggi 5,2 m, puncaknya membulat, lubang bundar dan jendela lengkung gelap di tiap sisinya"""
    m = Mesh(); h = .7; n = (5, 3, 1)[lod]; T = [(h * math.cos(i / n * math.pi / 2) if i < n else 0, 4.4 + .8 * math.sin(i / n * math.pi / 2)) for i in range(n + 1)] if lod < 2 else [(h, 4.4), (h * .5, 5.2)]
    for i in range(4):
        F = side_frame((NZ, NX, -NZ, -NX)[i], 0); papan(m, F, -h, h, 0, 4.4, h, 'merahmuda')
        for (a, y), (b, z) in zip(T, T[1:]): flat(m, [F(-a, y, a), F(a, y, a), F(b, z, b), F(-b, z, b)] if b > 0 else [F(-a, y, a), F(a, y, a), F(0, z, 0)], 'muda')
        if lod < 2:
            kotak(m, F, -h - .1, h + .1, 0, .7, h, h + .1, 'merahmuda'); P = lengkung(.34, 1.95, .4, 8); m.quad(B0, [F(x, y, h + .03) for x, y in [(-.34, .95)] + [(.34, .95)] + P[::-1]], [mid('gelap')] * (len(P) + 2))
            if lod == 0: flat(m, [F(math.cos(a * math.tau / 12) * .22, 4.05 + math.sin(a * math.tau / 12) * .22, h + .03) for a in range(12)], 'gelap')
    if lod == 0:
        putar(m, [(.1, 5.15), (.16, 5.32), (.05, 5.45), (0, 5.7)], 6, 'emas')
        for i in range(4): F = side_frame((NZ, NX, -NZ, -NX)[i], 0); kotak(m, F, -.13, .13, 2.42, 2.5, h, h + .24, 'emas', True); m.box('cahaya', F, -.09, .09, 2.5, 2.78, h + .04, h + .2, (0, 0, 1, 1)); kotak(m, F, -.15, .15, 2.78, 2.88, h, h + .26, 'emas', True)
    return m


def nb_layanan(lod):
    """bangunan layanan halaman (toilet dan tempat wudu): tapak 15 × 15 m (diskala ke tapaknya di peta), granit abu-abu. Dua sayap gapura di utara dan selatan setinggi
    5,8 m dengan lengkung putih dan dua lorong terbuka berteralis; di antaranya badan rendah beratap hijau, diapit halaman samping berlangkan putih. Pembagiannya
    PERKIRAAN dari gambar"""
    m = Mesh(); h, H, d0 = 7.5, 5.8, 4.7; w0, w1, hp = 2.2, 4.6, 3.6      # sayap: kedalaman d0..h, lorong selebar w0..w1 setinggi hp
    kb = lambda F, *a: kotak(m, F, *a, back=True)
    for nrm in (NZ, -NZ):
        F, B = side_frame(nrm, 0), side_frame(-nrm, 0)
        if lod == 2:
            polos(m, F, -h, h, 0, H, h, 'batu_abu'); polos(m, B, -h, h, 0, H, -d0, 'batu_abu')
            for s in (-1, 1): polos(m, side_frame(V(s, 0, 0), h), *((-h, -d0) if (s > 0) == (nrm.z > 0) else (d0, h)), 0, H, 0, 'batu_abu'); a, b = sorted((s * w0, s * w1)); polos(m, F, a, b, 0, hp, h + .05, 'gelap')
            papan(m, F, -1.6, 1.6, 0, 5.4, h + .05, 'gerbang_abu'); flat(m, [F(-h, H, h), F(h, H, h), F(h, H, d0), F(-h, H, d0)], 'putih'); continue
        for G, e in ((F, h), (B, -d0)):
            for a, b in ((-h, -w1), (-w0, w0), (w1, h)): batu(m, G, a, b, 0, hp, e, 'batu_abu', 3.75)
            batu(m, G, -h, h, hp, H, e, 'batu_abu', 3.75)
        for s in (-1, 1):
            G = side_frame(V(s, 0, 0), h); u = (-h, -d0) if (s > 0) == (nrm.z > 0) else (d0, h); batu(m, G, *u, 0, H, 0, 'batu_abu', 3.75)
            a, b = sorted((s * w0, s * w1)); flat(m, [F(a, hp, d0), F(b, hp, d0), F(b, hp, h), F(a, hp, h)], 'abu')
            for x, n in ((a, 1), (b, -1)): P = [F(x, 0, h), F(x, 0, d0), F(x, hp, d0), F(x, hp, h)]; flat(m, P if n < 0 else P[::-1], 'abu')
            c = (a + b) / 2; papan(m, F, a, b, 0, 2.4, h - .5, 'jeruji'); papan(m, B, -b, -a, 0, 2.4, -(h - .5), 'jeruji'); kb(F, a - .12, b + .12, hp, hp + .28, h, h + .25, 'abu')
            for q in (a, b): kb(F, q - .12, q + .12, 0, hp, h, h + .12, 'abu')
            c = s * 6.75; kb(F, c - .8, c + .8, 3.6, H + .75, h - .2, h + .35, 'batu_abu'); kb(F, c - .88, c + .88, H + .75, H + .95, h - .3, h + .43, 'putih'); [papan(m, F, c + q * .36 - .27, c + q * .36 + .27, 3.9, 5.5, h + .37, 'ceruk_kecil') for q in (-1, 1)]
        P = [(-1.5, 1.2)] + lengkung(1.5, 4.0, 1.5, 10) + [(1.5, 1.2)]; Q = [(-1.2, 1.4)] + lengkung(1.2, 3.95, 1.25, 10) + [(1.2, 1.4)]; m.quad(B0, [F(x, y, h + .3) for x, y in P[::-1]], [mid('putih')] * len(P)); m.quad(B0, [F(x, y, h + .32) for x, y in Q[::-1]], [mid('abu')] * len(Q))
        for (a0, b0), (a1, b1) in zip(P, P[1:]): flat(m, [F(a0, b0, h + .3), F(a1, b1, h + .3), F(a1, b1, h), F(a0, b0, h)], 'putih')
        flat(m, [F(-h, H, h), F(h, H, h), F(h, H, d0), F(-h, H, d0)], 'putih'); kb(F, -h, h, H, H + .18, h - .35, h + .1, 'putih'); kb(F, -h, h, H, H + .18, d0 - .1, d0 + .25, 'putih')
        for c in (-4.6, -3.4, -2.2, 2.2, 3.4, 4.6): kb(F, c - .48, c + .48, H + .18, H + 1.1, h - .5, h + .05, 'batu_abu'); lod == 0 and [papan(m, F, c + s * .22 - .15, c + s * .22 + .15, H + .3, H + .98, h + .07, 'ceruk_kecil') for s in (-1, 1)]
        kb(F, -1.75, 1.75, H + .18, H + 1.35, h - .5, h + .12, 'batu_abu')
    # badan rendah beratap hijau, dan halaman samping berlangkan
    for s in (-1, 1):
        G = side_frame(V(s, 0, 0), 0); batu(m, G, -d0, d0, 0, 4.3, w1, 'batu_abu', 3.75) if lod < 2 else polos(m, G, -d0, d0, 0, 4.3, w1, 'batu_abu'); q4(m, [G(-d0, 4.3, w1 + .35), G(d0, 4.3, w1 + .35), G(d0, 5.3, .5), G(-d0, 5.3, .5)], 'genting')
        if lod == 2: polos(m, G, -d0, d0, 0, 1.1, h - .1, 'putih'); continue
        for c in (-3.1, 0, 3.1): kotak(m, G, c - .62, c + .62, 2.3, 3.7, w1, w1 + .1, 'putih'); papan(m, G, c - .48, c + .48, 2.45, 3.55, w1 + .12, 'terali')
        kotak(m, G, -d0, d0, 0, .4, h - .6, h - .05, 'gelap', True); kotak(m, G, -d0, d0, .4, .52, h - .65, h, 'putih', True); kotak(m, G, -d0, d0, 1.02, 1.16, h - .65, h, 'putih', True); k = 22 if lod == 0 else 8
        for q in range(k): x = -d0 + .15 + q * (2 * d0 - .3) / (k - 1); kotak(m, G, x - .07, x + .07, .52, 1.02, h - .38, h - .22, 'putih', lod == 0)
    flat(m, [V(-.5, 5.3, d0), V(.5, 5.3, d0), V(.5, 5.3, -d0), V(-.5, 5.3, -d0)], 'hijau'); return m


# ---------------------------------------------------------------- atap
def kubah_geser(lod):
    """kubah geser di atas petak 18 × 18 m, bagian yang bergerak (dinding jendelanya kubah_bingkai): lempeng berbingkai biru, dan kubah berjari-jari 7,35 m yang puncaknya 4,7 m di
    atas atap mengikuti gambar pemilik proyek (sumber tertulis: 3,55 m, docs/UKURAN.md); y = 0 di permukaan atap. Hiasannya dari gambar; sisi dalamnya nd_kubah_geser di nabawi_dalam.glb"""
    m = Mesh(); n = (32, 16, 8)[lod]; r, h, TG = 7.35, 1.3, 4.7; W = 9.2; uv = lambda p: at('kubah_atas', min(1, abs(p.x) / W), 1 - min(1, abs(p.z) / W))
    for i in range(4):
        F = side_frame((NZ, NX, -NZ, -NX)[i], 0)
        for a, b in ((-W, 0), (0, W)):
            P = [F(a, h, W), F(b, h, W), F(b * .54, h, W * .54), F(a * .54, h, W * .54)]; m.quad(B0, P, [uv(p) for p in P])
        polos(m, F, -W, W, h - .2, h, W, 'putih'); lod < 2 and flat(m, [F(-W, h - .2, W), F(W, h - .2, W), F(W, h - .2, 9), F(-W, h - .2, 9)][::-1], 'putih')
    pr = [(a, h + b) for a, b in [(r * math.cos(t), (TG - h) * math.sin(t)) for t in (i / (8, 4, 2)[lod] * math.pi / 2 for i in range((8, 4, 2)[lod] + 1))]]; pr[-1] = (.001, TG)
    Q = lambda i, j: V(math.sin(i / n * math.tau) * pr[j][0], pr[j][1], math.cos(i / n * math.tau) * pr[j][0])
    for j in range(len(pr) - 1):
        for i in range(n): P = [Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1)]; m.quad(B0, P, [uv(p) for p in P])
    if lod < 2: putar(m, [(.42, TG - .05), (.2, TG + .15), (.34, TG + .4), (.1, TG + .7), (0, TG + 1.2)], 8, 'emas')
    return m


def kubah_bingkai(lod):
    """dinding putih berjendela kisi di sekeliling petak kubah geser, setinggi 1,1 m di atas atap; tetap di tempatnya saat kubahnya bergeser"""
    m = Mesh()
    for i in range(4): F = side_frame((NZ, NX, -NZ, -NX)[i], 0); papan(m, F, -9, 9, -.55, 1.09, 9, 'dinding_kubah'); flat(m, [F(-9, 1.09, 9), F(9, 1.09, 9), F(8.7, 1.09, 8.7), F(-8.7, 1.09, 8.7)], 'putih'); lod == 0 and kotak(m, F, -9.05, 9.05, .92, 1.09, 9, 9.1, 'putih')
    return m


def kubah_hijau(lod):
    """Kubah Hijau menurut gambar: tambur bawah lebar bersegi dengan jendela buta, tambur kedua lebih ramping berjendela kembar, pelipit, lalu kubah tinggi berpanel yang
    puncaknya lancip (permukaan NURBS), mustaka emas bersusun; y = 0 di puncak dinding. Garis tengah kubahnya 16,4 m, perbandingan lainnya PERKIRAAN dari gambar"""
    m = Mesh(); n = (48, 24, 16)[lod]; c, e = 9.3, 8.75; bt = lambda r, y0, y1, k, rep, q, t=0.0: cincin(m, [(r, y0), (r, y1)], q, k, rep, turn=t)
    bt(c, -.5, 1.9, 'hijau_t1', 8, 16); putar(m, [(c + .12, 1.9), (c + .12, 2.1), (e, 2.5)], 16, 'hijau_muda'); bt(e, 2.4, 5.0, 'hijau_t2', 8, 16)
    putar(m, [(e + .1, 5.0), (e + .1, 5.2), (8.35, 5.6), (8.35, 5.95), (8.2, 6.05)], n, 'hijau_muda')
    pr = [(8.2, 6.0), (8.35, 7.2), (8.2, 9.2), (7.3, 11.3), (5.4, 13.0), (3.1, 14.2), (1.3, 15.1), (.3, 16.1)]
    if lod == 2: cincin(m, [pr[i] for i in (0, 2, 3, 4, 5, 7)], n, 'hijau_kubah', 4)
    else:
        N = n; B = permukaan_nurbs([[V(math.sin(i / N * math.tau) * r, y, math.cos(i / N * math.tau) * r) for i in range(N + 1)] for r, y in pr], 1, 2 if lod == 0 else 1, 2, 4)
        for a, b in zip(B, B[1:]):
            for i in range(len(a) - 1):
                u0 = (i * 8 / N) % 1; u1 = min(1, u0 + 8 / N); v = lambda p: min(1, max(0, (p.y - 6) / 10.1)); P = [a[i], a[i + 1], b[i + 1], b[i]]; g = [(u0, v(a[i])), (u1, v(a[i])), (u1, v(b[i])), (u0, v(b[i]))]
                if (P[1] - P[0]).cross(P[2] - P[0]).dot(V(P[0].x, .3, P[0].z)) < 0: P, g = P[::-1], g[::-1]
                q4(m, [p.copy() for p in P], 'hijau_kubah', g)
    y = 15.9; putar(m, [(.55, y), (.35, y + .35), (.14, y + .7), (.36, y + 1.0), (.12, y + 1.3), (.3, y + 1.6), (.1, y + 1.9), (.22, y + 2.15), (.06, y + 2.4), (0, y + 3.1)] if lod < 2 else [(.5, y), (0, y + 3)], (8, 6, 4)[lod], 'emas')
    return m


def kubah_timbal(lod, tambur):
    """kubah timbal abu-abu halus berjari-jari 1 m (diskala): rendah di atas pelat, atau bertambur dengan delapan jendela putih kecil di sekelilingnya"""
    m = Mesh(); n = (24, 14, 8)[lod]; t = (6, 4, 2)[lod]; y = .5 if tambur else .12
    if tambur: putar(m, [(.86, 0), (.86, .36), (1.12, .4), (1.12, .47), (1.0, .5)], n, 'timbal_tua')
    else: putar(m, [(1.1, 0), (1.1, .08), (1.0, .12)], n, 'timbal_tua')
    cincin(m, [(max(.01, math.cos(i / t * math.pi / 2)), y + (.62 if tambur else .56) * math.sin(i / t * math.pi / 2)) for i in range(t + 1)], n, 'timbal_tua', 2)
    if lod == 0: putar(m, [(.07, y + .54), (.09, y + .66), (0, y + .8)], 6, 'timbal_tua')
    if tambur and lod < 2:
        for i in range(8): F = side_frame(V(math.sin((i + .5) / 8 * math.tau), 0, math.cos((i + .5) / 8 * math.tau)), .87); m.quad(B0, [F(x, y, .02) for x, y in ((-.1, .08), (.1, .08), (.1, .26), (0, .34), (-.1, .26))], [mid('putih')] * 5)
    return m


def kubah_perak(lod): return kubah_timbal(lod, False)
def kubah_timbal_tinggi(lod): return kubah_timbal(lod, True)


def nb_langkan(lod):
    """langkan putih setinggi 1,1 m di sepanjang jalur tepi atap, tiap 6 m"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0)
    for G in (F, B): [papan(m, G, a, a + (2 if lod == 0 else 6), 0, 1.05, .05, 'langkan') for a in ((-3, -1, 1) if lod == 0 else (-3,))]
    if lod < 2: kotak(m, F, -3.15, -2.85, 0, 1.25, -.16, .16, 'putih', True); flat(m, [F(-3.15, 1.25, .16), F(-2.85, 1.25, .16), F(-2.85, 1.25, -.16), F(-3.15, 1.25, -.16)], 'putih')
    if lod == 0: kotak(m, F, -2.85, 2.85, 1.02, 1.12, -.09, .09, 'putih', True); flat(m, [F(-2.85, 1.12, .09), F(2.85, 1.12, .09), F(2.85, 1.12, -.09), F(-2.85, 1.12, -.09)], 'putih')
    return m


def nb_ombak(lod):
    """atap bergelombang di tepi bangunan lama: satu gelombang 6 × 8 m, puncaknya 1,7 m, ujungnya melengkung; y = 0 di permukaan atap"""
    m = Mesh(); n = (10, 6, 3)[lod]; H = lambda i: 1.7 * math.sin(i / n * math.pi) ** .7 if 0 < i < n else 0.0; X = lambda i: -3 + 6 * i / n; E = lambda i, s: s * (4 + .35 * math.sin(i / n * math.pi))
    for i in range(n): q4(m, [V(X(i), H(i), E(i, 1)), V(X(i + 1), H(i + 1), E(i + 1, 1)), V(X(i + 1), H(i + 1), E(i + 1, -1)), V(X(i), H(i), E(i, -1))], 'ombak', ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1)))
    for s in (1, -1): P = [V(X(i), H(i) if 0 < i < n else 0, E(i, s)) for i in range(n + 1)]; flat(m, P[::-1] if s > 0 else P, 'timbal')
    return m


def nb_rel(lod):
    """landasan kubah geser: dua dinding putih rendah berjendela sepanjang 36 m ke utara dari petaknya (petak 18 m ditambah tempat kubah bergeser), relnya di atasnya,
    setinggi 1,08 m; y = 0 di permukaan atap, -z ke utara"""
    m = Mesh(); W = lambda u, v, d: V(u, d, -v)
    for s in (-1, 1):
        for x, n in ((s * 9.75, s), (s * 9.35, -s)):
            G = side_frame(V(n, 0, 0), 0); g = (lambda z: z) if G(1, 0, 0).z > 0 else (lambda z: -z)
            for z0, z1 in ((-27, -9), (-9, 9)): a, b = sorted((g(z0), g(z1))); papan(m, G, a, b, 0, .98, abs(x) if n == s else -abs(x), 'dinding_kubah')
        a, b = sorted((s * 9.3, s * 9.8)); kotak(m, W, a, b, -9, 27, .98, 1.04, 'putih')
        if lod < 2: c, e = sorted((s * 9.48, s * 9.62)); kotak(m, W, c, e, -9, 27, 1.04, 1.09, 'abu')
        if lod == 0:
            for i in range(13): z = -9 + i * 3; q = min(26.8, z + .2); kotak(m, W, a - .06, b + .06, z, q, 0, 1.06, 'putih')      # pilaster
    return m


def nb_tembok(lod):
    """tembok rendah di depan dinding timur bangunan Utsmani: 9,6 m, setinggi 2,5 m, berpilar, berujung kuncup emas; +z ke luar, z = 0 di poros temboknya, kedua ujungnya berbelok ke dinding"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); h = 2.5; batu(m, F, -4.8, 4.8, 0, h, .2, 'dasar', 2.0); batu(m, B, -4.8, 4.8, 0, h, .2, 'dasar', 2.0); flat(m, [F(-4.8, h, .2), F(4.8, h, .2), F(4.8, h, -.2), F(-4.8, h, -.2)], 'muda')
    for s in (-1, 1): G = side_frame(V(s, 0, 0), 4.8); I = side_frame(V(-s, 0, 0), -4.4); g = (-.2, 2.2) if s < 0 else (-2.2, .2); g = g if s > 0 else (-2.2, .2); u = (lambda a, b: (a, b)) if G(1, 0, 0).z < 0 else (lambda a, b: (-b, -a)); q = u(-.2, 2.2); batu(m, G, *q, 0, h, 0, 'dasar', 2.0); u2 = (-q[1], -q[0]); batu(m, I, *u2, 0, h, 0, 'dasar', 2.0); W = [V(s * 4.4, h, -2.2), V(s * 4.8, h, -2.2), V(s * 4.8, h, .2), V(s * 4.4, h, .2)]; W = sorted(W, key=lambda p: math.atan2(p.x - s * 4.6, p.z + 1)); flat(m, W, 'muda')
    if lod == 2: return m
    for x in (-4.8, -1.6, 1.6, 4.8):
        kotak(m, F, x - .28, x + .28, 0, h + .12, -.28, .3, 'dasar')
        if lod == 0: putar(m, [(.05, h + .1), (.16, h + .2), (.2, h + .34), (.14, h + .5), (0, h + .56)], 8, 'abu', V(x, 0, 0))
    k = 48 if lod == 0 else 24
    for i in range(k):      # kuncup emas
        x = -4.7 + 9.4 * (i + .5) / k; P = [F(x - .045, h, 0), F(x + .045, h, 0), F(x, h + .26, 0)]; flat(m, P, 'emas'); flat(m, P[::-1], 'emas')
    return m


NAMA = [nb_daun_pagar, kubah_timbal_tinggi, nb_rel, nb_tembok, kubah_geser, kubah_bingkai, kubah_hijau, kubah_perak, nb_langkan, nb_ombak, nb_layanan, nb_pilar, nb_pagar, payung, payung_tutup, payung_dalam, payung_dalam_tutup, nb_dinding, nb_dinding_lama, nb_gerbang, nb_gerbang_lama, nb_gerbang5, nb_gerbang3, nb_gerbang_fahd, menara_nb104, menara_nb70, menara_utama, menara_salam]
objs = []
for f in NAMA:
    t = []
    for l in range(3): ob = to_object(f'{f.__name__}_lod{l}', f(l), M); objs.append(ob); t.append(tris(ob))
    print(f'{f.__name__:18s}', t, flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'nabawi_luar.blend'))
export(os.path.join(OUT, 'nabawi_luar.glb'), objs)

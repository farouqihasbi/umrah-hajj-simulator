# Interior Perluasan Raja Abdullah dari permukaan NURBS (tools/rhino/interior.py, modul ra_*): pilar, lengkung, pintu, plafon, lampu, dinding, dinding halaman,
# atap kaca geser, sisi dalam kubah utama, dan medali lantai.
#
#   python tools/blender/build_abdullah.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin abdullah.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/abdullah.glb
#
# Warna dan gaya hiasnya menurut foto umum (marmer krem, ukiran cokelat emas, kubah berkisi emas); motifnya buatan sendiri dan tanpa tulisan. Ukuran: docs/UKURAN.md.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Atlas, baca_rhino, export, pbr, to_object, tris

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

A = Atlas(1024); PUTIH, KREM, EMAS, KAYU, TUA, ABU = (244, 240, 230), (233, 224, 205), (208, 164, 80), (138, 96, 58), (86, 58, 36), (150, 146, 140)
# permukaan tanpa petak atlas mengambil titik tengah gambar, jadi di sana marmer polos: satu bahan untuk hampir seluruh modul
SW = {'gelap': ((82, 74, 68), 70, 0), 'emas': (EMAS, 75, 170), 'putih': (PUTIH, 90, 0), 'kuning': ((206, 178, 130), 100, 0), 'baja': ((196, 200, 202), 80, 120), 'bingkai': ((206, 172, 122), 120, 0)}
A.region('medali', 0, 0, 500, 500); A.region('langit_kubah', 510, 0, 410, 410); A.region('polos', 502, 502, 56, 56)
for i, n in enumerate(SW): A.region(n, 940, i * 60, 52, 52)
A.region('panel', 0, 570, 300, 300); A.region('muka', 310, 570, 512, 176); A.region('batu', 310, 752, 512, 48); A.region('pita', 310, 806, 512, 48); A.region('zigzag', 310, 860, 256, 20); A.region('relung', 574, 860, 248, 36)
A.region('kisi', 0, 880, 140, 140); A.region('marmer', 150, 890, 130, 130); A.region('marmer_pilar', 290, 904, 40, 116); A.region('jendela', 840, 570, 140, 300)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def isi(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; A.poly(px(n, [(-3, -3), (w + 3, -3), (w + 3, hh + 3), (-3, hh + 3)]), col, h, r, m)
def titik(x, y, r, n, putar=0.0, k=None): return [(x + (r if i % 2 == 0 or k is None else r * k) * math.cos(putar + i * math.tau / n), y + (r if i % 2 == 0 or k is None else r * k) * math.sin(putar + i * math.tau / n)) for i in range(n + 1)]
def bintang(n, x, y, r, w, col, h, rough=95, m=0, putar=0.0, pts=8, k=.54): p = titik(x, y, r, pts * 2, putar, k); A.line(px(n, p + [p[1]]), w, col, h, rough, m)
def isi_bintang(n, x, y, r, col, h, rough=95, m=0, putar=0.0, pts=8, k=.54): A.poly(px(n, titik(x, y, r, pts * 2, putar, k)), col, h, rough, m)


for n, (c, r, m) in SW.items(): isi(n, c, 128, r, m)
isi('polos', (240, 233, 217), 128, 85)
for n, c in (('marmer', KREM), ('marmer_pilar', (226, 216, 196))):                    # urat marmer
    isi(n, c, 128, 70); _, _, w, h = A.at[n]
    for i in range(5 if n == 'marmer' else 2): A.line(px(n, [(w * (i / 4 - .1) + 6 * math.sin(k * 1.3 + i * 2.1) + k * w / 50, k * h / 14) for k in range(15)]), 1.2, tuple(v - 14 for v in c), 126, 75, 0)

# bidang di atas lengkung: ukiran kayu dan batu cokelat dengan jalinan bintang krem dan emas
isi('muka', KAYU, 80, 130)
for i in range(12):
    for j in range(4):
        x, y = 22 + i * 42.6, 22 + j * 44; isi_bintang('muka', x, y, 20, TUA, 50, 150); bintang('muka', x, y, 20, 3, KREM, 200, 100); bintang('muka', x, y, 9, 2, EMAS, 210, 75, 160, math.pi / 8)
for y in (3, 173): A.line(px('muka', [(-2, y), (514, y)]), 5, KREM, 210, 90, 0)
isi('batu', KREM, 128, 90)                                                          # batu lengkung selang-seling krem dan cokelat muda
for i in range(0, 20, 2): A.poly(px('batu', [(i * 25.6, -3), ((i + 1) * 25.6, -3), ((i + 1) * 25.6, 51), (i * 25.6, 51)]), (186, 152, 112), 128, 100, 0)
for y in (3, 45): A.line(px('batu', [(-2, y), (514, y)]), 3, EMAS, 190, 75, 160)
isi('pita', TUA, 100, 120)
for y in (4, 44): A.line(px('pita', [(-2, y), (514, y)]), 4, EMAS, 200, 70, 170)
for i in range(16):
    for s in (1, -1): A.line(px('pita', [(i * 32 + t, 24 + s * 13 * math.sin(t / 32 * math.tau)) for t in range(0, 33, 2)]), 2.6, KREM, 195, 90, 0)
    isi_bintang('pita', i * 32 + 16, 24, 7, EMAS, 205, 75, 160)
isi('zigzag', PUTIH, 128, 95); A.line(px('zigzag', [(i * 9, 4 if i % 2 else 16) for i in range(30)]), 2, EMAS, 170, 90, 120)
isi('relung', PUTIH, 140, 95)
for i in range(10): A.poly(px('relung', [(i * 24.8 + 4, 34), (i * 24.8 + 4, 16), (i * 24.8 + 12.4, 5), (i * 24.8 + 20.8, 16), (i * 24.8 + 20.8, 34)]), (206, 194, 170), 80, 110, 0)
isi('kisi', (222, 212, 190), 80, 110)                                                # renda marmer
for i in range(5):
    for j in range(5): bintang('kisi', 14 + i * 28, 14 + j * 28, 14, 2.4, PUTIH, 200); isi_bintang('kisi', 28 * i, 28 * j, 5, (176, 150, 112), 60, 120)

# plafon kayu: medali bintang enam belas di tengah, delapan bidang berukir di sekelilingnya
isi('panel', KAYU, 100, 120)
for i in range(3):
    for j in range(3):
        x0, y0 = i * 100 + 8, j * 100 + 8; A.poly(px('panel', [(x0, y0), (x0 + 84, y0), (x0 + 84, y0 + 84), (x0, y0 + 84)]), (116, 78, 46) if (i + j) % 2 else (158, 112, 68), 70, 130, 0)
        A.line(px('panel', [(x0, y0), (x0 + 84, y0), (x0 + 84, y0 + 84), (x0, y0 + 84), (x0, y0), (x0 + 5, y0)]), 3, EMAS, 200, 80, 150); c = (x0 + 42, y0 + 42)
        if (i, j) != (1, 1): bintang('panel', *c, 36, 2.6, (224, 192, 140), 190, 110); bintang('panel', *c, 17, 2, EMAS, 200, 80, 150, math.pi / 8)
isi_bintang('panel', 150, 150, 40, TUA, 60, 130, 0, 0, 16, .8)
for r, w, k in ((40, 3, .8), (28, 2.4, .6), (14, 2.2, .5)): bintang('panel', 150, 150, r, w, EMAS, 210, 75, 160, 0, 16 if r > 30 else 8, k)

# jendela halaman: kaca hijau kebiruan berkisi, lengkungnya dipotong bentuk NURBS-nya
isi('jendela', (58, 104, 100), 60, 60)
for i in range(1, 4): A.line(px('jendela', [(i * 35, 0), (i * 35, 300)]), 5, KREM, 190, 100, 0)
for j in range(1, 8): A.line(px('jendela', [(0, j * 38), (140, j * 38)]), 4, KREM, 185, 100, 0)
for i in range(4): bintang('jendela', 17.5 + i * 35, 19, 13, 2.2, EMAS, 200, 80, 150); bintang('jendela', 17.5 + i * 35, 57, 13, 2.2, EMAS, 200, 80, 150)

# sisi dalam kubah: kisi emas di atas dasar krem, bidang biru di dekat tambur
isi('langit_kubah', (226, 206, 160), 110, 120); C = 205
def kutub(r, t): return (C + r * 203 * math.cos(t), C + r * 203 * math.sin(t))
for i in range(32):
    t = i * math.tau / 32; q = math.tau / 64
    A.poly(px('langit_kubah', [kutub(.995, t - q), kutub(.995, t + q), kutub(.90, t)]), (74, 118, 148), 100, 110, 0)
    for r0, r1, r2, c in ((.90, .72, .56, (196, 150, 82)), (.56, .42, .30, (240, 228, 198))): A.poly(px('langit_kubah', [kutub(r0, t), kutub(r1, t + q), kutub(r2, t), kutub(r1, t - q)]), c, 90, 120, 0); A.line(px('langit_kubah', [kutub(r0, t), kutub(r1, t + q), kutub(r2, t), kutub(r1, t - q), kutub(r0, t)]), 1.8, EMAS, 200, 75, 165)
for r in (.99, .90, .56, .29): A.line(px('langit_kubah', [kutub(r, k * math.tau / 72) for k in range(74)]), 4, EMAS, 205, 75, 165)
isi_bintang('langit_kubah', C, C, 56, (74, 118, 148), 90, 110, 0, 0, 16, .7); bintang('langit_kubah', C, C, 56, 3, EMAS, 210, 75, 165, 0, 16, .7); bintang('langit_kubah', C, C, 26, 3, PUTIH, 210, 90)

# medali lantai: lingkaran di dalam lingkaran, jalinan pita kelabu, gelap dan putih
isi('medali', (238, 233, 222), 128, 60); M0 = 250
def cincin(r0, r1, c, x=M0, y=M0): A.poly(px('medali', titik(x, y, r1, 72) + titik(x, y, r0, 72)[::-1]), c, 128, 60, 0)
def bulat(r, c, x=M0, y=M0): A.poly(px('medali', titik(x, y, r, 72)), c, 128, 60, 0)
GELAP, KELABU, COKLAT = (78, 70, 66), (176, 170, 160), (164, 130, 94)
bulat(247, GELAP); bulat(238, PUTIH); bulat(226, KELABU); bulat(220, (238, 233, 222))
for i in range(8):                                                                  # delapan lingkaran yang saling mengait di sekeliling lingkaran tengah
    x, y = M0 + 150 * math.cos(i * math.pi / 4), M0 + 150 * math.sin(i * math.pi / 4); bulat(62, GELAP, x, y); bulat(56, PUTIH, x, y); bulat(48, KELABU if i % 2 else COKLAT, x, y); isi_bintang('medali', x, y, 44, PUTIH, 128, 60); isi_bintang('medali', x, y, 24, GELAP, 128, 60, 0, math.pi / 8)
bulat(98, GELAP); bulat(91, PUTIH); bulat(80, COKLAT); isi_bintang('medali', M0, M0, 78, PUTIH, 128, 60, 0, 0, 16, .72); isi_bintang('medali', M0, M0, 50, GELAP, 128, 60, 0, 0, 8, .6); bulat(18, COKLAT)
tex = A.bake(OUT, 'atlas_abdullah', 1.2)

M = {'abdullah': pbr('abdullah', tex), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .92, .76)), 'kaca': pbr('kaca', color=(.62, .78, .82), rough=.08, alpha=.28)}
SATU_SISI = {'ra_dinding', 'ra_layar'}                                              # hanya kiri-kanan yang dicerminkan
NAMA = ('ra_tiang', 'ra_lengkung', 'ra_pintu', 'ra_plafon', 'ra_lampu', 'ra_dinding', 'ra_layar', 'ra_kaca', 'ra_kubah', 'ra_medali')
objs = [to_object(f'{n}_lod{l}', baca_rhino(os.path.join(RH, f'interior_{n}.json'), l, A.uv, lambda q: q['b'] if q['b'] in ('cahaya', 'kaca') else 'abdullah', cermin_z=n not in SATU_SISI), M) for n in NAMA for l in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'abdullah.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'abdullah.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'abdullah.glb')))

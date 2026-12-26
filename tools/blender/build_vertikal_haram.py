# Lift, tangga dan eskalator Masjidil Haram dari permukaan NURBS (tools/rhino/interior.py jenis 46 sampai 56).
#
#   python tools/blender/build_vertikal_haram.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin vertikal_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/vertikal_haram.glb
#
# Bahan `langkah_naik` dan `langkah_turun` digerakkan permainan sepanjang garis miring (render/haram/Vertikal.tsx); keduanya memakai atlas yang sama.
# Ukuran, sumber, dan tingkat keyakinan: docs/UKURAN.md. Motif bintang dan jalinan buatan sendiri, tanpa tulisan.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import Atlas, baca_rhino, export, pbr, to_object, tris

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

A = Atlas(512)
for n, *r in (('marmer', 0, 0, 200, 200), ('pintu', 206, 0, 104, 280), ('bintang', 316, 0, 192, 192), ('alur', 0, 206, 200, 72), ('alur_tegak', 0, 284, 200, 40), ('sisir', 206, 286, 200, 40), ('pelat', 316, 198, 192, 82),
              ('kayu', 0, 330, 150, 100), ('cermin', 156, 332, 100, 100), ('pita', 262, 332, 246, 32), ('tegak', 262, 370, 60, 64)): A.region(n, *r)
SW = {'baja': ((198, 201, 204), 70, 190), 'baja_gelap': ((96, 100, 106), 95, 170), 'putih': ((240, 238, 231), 110, 0), 'karet': ((30, 30, 32), 150, 0), 'emas': ((206, 162, 78), 70, 180), 'emas_tua': ((168, 126, 58), 90, 170),
      'gelap': ((58, 56, 54), 140, 0), 'marmer_muda': ((240, 236, 226), 70, 0), 'marmer_tua': ((222, 215, 200), 85, 0)}
for i, n in enumerate(SW): A.region(n, 4 + i * 56, 444, 48, 48)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def isi(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; rect(n, -2, -2, w + 2, hh + 2, col, h, r, m)
def garis(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
def bintang(n, cx, cy, r, w, col, *a, k=.62, pts=8): garis(n, [(cx + math.cos(i * math.pi / pts) * (r if i % 2 else r * k), cy + math.sin(i * math.pi / pts) * (r if i % 2 else r * k)) for i in range(2 * pts + 2)], w, col, *a)


for n, (c, r, m) in SW.items(): isi(n, c, 128, r, m)
rng = np.random.default_rng(7); MM, BJ, EM = (241, 238, 230), (196, 199, 203), ((206, 162, 78), 190, 70, 180)
isi('marmer', MM, 128, 60)
for _ in range(16):
    x, y = rng.uniform(0, 200, 2); p = [(x, y)]
    for _ in range(6): x, y = min(200, max(0, x + rng.uniform(4, 26))), min(200, max(0, y + rng.uniform(-12, 16))); p.append((x, y))
    garis('marmer', p, .8, (224, 219, 208), 126, 62)
# anak tangga eskalator: alur memanjang dan garis kuning di ketiga tepinya
KN = (232, 186, 40)
for n, h in (('alur', 72), ('alur_tegak', 40)):
    isi(n, (120, 124, 130), 150, 95, 170)
    for x in range(4, 200, 6): garis(n, [(x, -2), (x, h + 2)], 2.4, (62, 65, 70), 60, 130, 120)
_, _, w, h = A.at['alur']
for q in ((0, 0, 200, 5), (0, 67, 200, 72), (0, 0, 7, 72), (193, 0, 200, 72)): rect('alur', *q, KN, 160, 120)
isi('sisir', BJ, 128, 80, 180)
for x in range(4, 200, 6): garis('sisir', [(x, 0), (x, 16)], 2.6, (70, 72, 76), 60, 120, 120); garis('sisir', [(x, 24), (x, 40)], 2.6, (70, 72, 76), 60, 120, 120)
rect('sisir', 0, 17, 200, 23, KN, 150, 120)
isi('pelat', (176, 180, 184), 128, 95, 180)
for j in range(9):
    for i in range(20): garis('pelat', [(i * 10 + (j % 2) * 5, j * 9.4), (i * 10 + (j % 2) * 5 + 4, j * 9.4 + 4)], 1.6, (204, 207, 210), 190, 80, 190)
garis('pelat', [(1, 1), (191, 1), (191, 81), (1, 81), (1, 1)], 3, (150, 154, 158), 90, 100, 180)
# daun pintu lift: baja sikat, tiga bintang di dalam bingkai kuningan
isi('pintu', BJ, 128, 75, 190)
for _ in range(150): x = rng.uniform(0, 104); garis('pintu', [(x, 0), (x, 280)], .6, [(188, 191, 195), (206, 209, 212)][rng.integers(2)], 128, int(rng.uniform(62, 95)), 190)
garis('pintu', [(8, 8), (96, 8), (96, 272), (8, 272), (8, 8)], 2.6, *EM); garis('pintu', [(13, 13), (91, 13), (91, 267), (13, 267), (13, 13)], 1, *EM)
for y in (58, 140, 222):
    for r, k in ((36, .72), (27, .6), (15, .5)): bintang('pintu', 52, y, r, 1.7 if r > 30 else 1.2, *EM, k=k)
for y in (99, 181): garis('pintu', [(16, y), (88, y)], 1.4, *EM)
# lantai kabin, panel kayu, cermin, dan pita jalinan mahkota
isi('bintang', MM, 128, 60); garis('bintang', [(6, 6), (186, 6), (186, 186), (6, 186), (6, 6)], 7, (134, 96, 62), 128, 70)
for r, k, c in ((76, .72, (134, 96, 62)), (56, .6, (72, 92, 78)), (30, .5, (186, 142, 74))): bintang('bintang', 96, 96, r, 4, c, 128, 65, k=k)
isi('kayu', (126, 78, 44), 128, 100)
for i in range(16): garis('kayu', [(-2, 3 + i * 6.4), (70, 5 + i * 6.2), (152, 2 + i * 6.5)], 1.1, (104, 62, 34), 112, 120)
for x in (0, 50, 100, 150): garis('kayu', [(x, 0), (x, 100)], 3, *EM)
isi('cermin', (206, 214, 218), 128, 22, 220); garis('cermin', [(3, 3), (97, 3), (97, 97), (3, 97), (3, 3)], 2.4, *EM)
isi('pita', (30, 84, 64), 118, 110)
for y in (2, 30): garis('pita', [(-2, y), (248, y)], 2.4, *EM)
for i in range(10):
    for s in (1, -1): garis('pita', [(i * 24.6 + t, 16 + s * 8 * math.sin(t / 24.6 * math.tau)) for t in range(0, 26, 2)], 1.6, *EM)
# muka tegak anak tangga marmer: menggelap ke atas (bayangan hidung anak tangga), supaya tiap anak tangga tetap terbaca dari jauh
for y in range(64): k = min(1, (y / 40) ** .7); rect('tegak', -1, y, 61, y + 1.2, tuple(int(a + (b - a) * k) for a, b in zip((138, 128, 112), (224, 217, 203))), 128, 95)
tex = A.bake(OUT, 'atlas_vertikal', 1.4)

M = {n: pbr(n, tex) for n in ('vertikal', 'langkah_naik', 'langkah_turun')}
M['kaca_esk'] = pbr('kaca_esk', color=(.72, .84, .88), rough=.08, alpha=.24); M['cahaya'] = pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .92, .76))
GANTI = {'ornamen': 'vertikal', 'langkah': 'langkah_naik'}
def buat(n, l, langkah='langkah_naik', berkas=None): return baca_rhino(os.path.join(RH, f'interior_{berkas or n}.json'), l, A.uv, lambda q: langkah if q['b'] == 'langkah' else GANTI.get(q['b'], q['b']), cermin_z=n in ('vt_pagar', 'vt_tiang', 'vt_mahkota', 'vt_daun'))


objs = [to_object(f'{n}_lod{l}', buat(n, l), M) for n in ('vt_badan', 'vt_kaki', 'vt_puncak', 'vt_anak', 'vt_pagar', 'vt_tiang', 'vt_portal', 'vt_daun', 'vt_dinding', 'vt_mahkota', 'vt_kabin') for l in range(3)]
objs += [to_object(f'vt_{a}_lod{l}', buat(f'vt_{a}', l, f'langkah_{a}', 'vt_langkah'), M) for a in ('naik', 'turun') for l in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'vertikal_haram.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'vertikal_haram.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'vertikal_haram.glb')))

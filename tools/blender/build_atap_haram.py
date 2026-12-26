# Penaungan tangga, kereta golf tawaf, dan loket di lantai atap Masjidil Haram (tools/rhino/interior.py jenis 57 sampai 59), serta deret wudu atap,
# kereta listrik dan kursi salat untuk lansia (jenis 73 sampai 75), dari permukaan NURBS.
#
#   python tools/blender/build_atap_haram.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin atap_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/atap_haram.glb
#
# Ukurannya perkiraan (docs/UKURAN.md). Tanpa merek dan tulisan; pitanya jalinan buatan sendiri.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Atlas, baca_rhino, export, pbr, to_object, tris

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

A = Atlas(256)
SW = {'putih': ((240, 238, 231), 110, 0), 'kain': ((233, 229, 217), 170, 0), 'baja': ((198, 201, 204), 70, 190), 'baja_gelap': ((96, 100, 106), 95, 170), 'karet': ((30, 30, 32), 170, 0), 'emas': ((206, 162, 78), 70, 180),
      'gelap': ((58, 60, 62), 140, 0), 'hijau': ((22, 92, 70), 70, 40), 'jok': ((196, 174, 138), 150, 0), 'marmer_muda': ((240, 236, 226), 70, 0), 'marmer_tua': ((198, 190, 174), 85, 0)}
for i, n in enumerate(SW): A.region(n, 4 + i % 5 * 50, 4 + i // 5 * 50, 42, 42)
A.region('pita', 4, 160, 246, 32)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def isi(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; A.poly(px(n, [(-2, -2), (w + 2, -2), (w + 2, hh + 2), (-2, hh + 2)]), col, h, r, m)


for n, (c, r, m) in SW.items(): isi(n, c, 128, r, m)
EM = ((206, 162, 78), 190, 70, 180); isi('pita', (30, 84, 64), 118, 110)
for y in (2, 30): A.line(px('pita', [(-2, y), (248, y)]), 2.4, *EM)
for i in range(10):
    for s in (1, -1): A.line(px('pita', [(i * 24.6 + t, 16 + s * 8 * math.sin(t / 24.6 * math.tau)) for t in range(0, 26, 2)]), 1.6, *EM)
tex = A.bake(OUT, 'atlas_atap', 1.2)

M = {'atap': pbr('atap', tex), 'kaca': pbr('kaca', color=(.72, .84, .88), rough=.08, alpha=.24), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .92, .76))}
def buat(n, l): return baca_rhino(os.path.join(RH, f'interior_{n}.json'), l, A.uv, lambda q: 'atap' if q['b'] == 'ornamen' else q['b'], cermin_z=n in ('at_kanopi', 'at_wudu'))


objs = [to_object(f'{n}_lod{l}', buat(n, l), M) for n in ('at_kanopi', 'at_kereta', 'at_loket', 'at_wudu', 'at_listrik', 'at_kursi') for l in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'atap_haram.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'atap_haram.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'atap_haram.glb')))

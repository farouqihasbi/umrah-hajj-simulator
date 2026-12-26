# Lorong lantai Mataf (−1) Masjidil Haram dari permukaan NURBS: tiang (tools/rhino/interior.py jenis 29), lengkung tepi (jenis 1), dan dinding berelung (jenis 60);
# serta basemen sayap Raja Fahd: deret tiga pintu (70), saluran udara (71), dan rehal (72).
#
#   python tools/blender/build_lantai_mataf.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin lantai_mataf.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/lantai_mataf.glb
#
# Ukurannya perkiraan (docs/UKURAN.md). Tanpa tulisan; motifnya bintang dan jalinan buatan sendiri.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Atlas, baca_rhino, export, pbr, to_object, tris

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

A = Atlas(512); PUTIH, KREM, EMAS = (243, 240, 232), (232, 226, 212), (206, 162, 78)
# permukaan tanpa petak atlas mengambil titik tengah gambar, jadi di sana marmer polos: satu bahan untuk seluruh modul
SW = {'polos': ((238, 234, 225), 85, 0), 'gelap': ((92, 84, 78), 80, 0), 'emas': (EMAS, 75, 170), 'putih': (PUTIH, 90, 0), 'kuning': ((214, 184, 132), 100, 0)}
A.region('polos', 232, 232, 48, 48)
for i, n in enumerate(('gelap', 'emas', 'putih', 'kuning')): A.region(n, 296 + i * 52, 232, 44, 44)
A.region('muka', 4, 4, 504, 90); A.region('batu', 4, 100, 504, 34); A.region('pita', 4, 140, 504, 40); A.region('zigzag', 4, 186, 246, 18); A.region('relung', 258, 186, 246, 32)
A.region('marmer_pilar', 4, 232, 60, 276); A.region('marmer', 72, 296, 210, 210); A.region('kisi', 296, 296, 210, 210)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def isi(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; A.poly(px(n, [(-2, -2), (w + 2, -2), (w + 2, hh + 2), (-2, hh + 2)]), col, h, r, m)
def bintang(n, x, y, r, w, col, h, rough=95, m=0, putar=0.0): p = [(x + (r if i % 2 == 0 else r * .54) * math.cos(putar + i * math.pi / 8), y + (r if i % 2 == 0 else r * .54) * math.sin(putar + i * math.pi / 8)) for i in range(17)]; A.line(px(n, p + [p[1]]), w, col, h, rough, m)


for n, (c, r, m) in SW.items(): isi(n, c, 128, r, m)
for n, c in (('marmer', KREM), ('marmer_pilar', (206, 203, 197))):                    # urat marmer
    isi(n, c, 128, 80); _, _, w, h = A.at[n]
    for i in range(7 if n == 'marmer' else 2): A.line(px(n, [(w * (i / 6 - .1) + 9 * math.sin(k * 1.3 + i * 2.1) + k * w / 60, k * h / 14) for k in range(15)]), 1.3, tuple(v - 12 for v in c), 126, 85, 0)
isi('muka', (218, 217, 205), 90, 115)
for i in range(11):
    for j in range(2): bintang('muka', 23 + i * 46, 23 + j * 45, 21, 3, PUTIH, 190); bintang('muka', 23 + i * 46, 23 + j * 45, 9, 2, EMAS, 200, 75, 160, math.pi / 8)
isi('batu', PUTIH, 128, 95)                                                          # batu lengkung selang-seling
for i in range(0, 14, 2): A.poly(px('batu', [(i * 36, -2), ((i + 1) * 36, -2), ((i + 1) * 36, 36), (i * 36, 36)]), (201, 186, 158), 128, 100, 0)
for i in range(15): A.line(px('batu', [(i * 36, 0), (i * 36, 34)]), 1.4, (170, 158, 138), 90, 120, 0)
isi('pita', (30, 84, 64), 118, 110)
for y in (3, 37): A.line(px('pita', [(-2, y), (508, y)]), 2.6, EMAS, 190, 70, 170)
for i in range(16):
    for s in (1, -1): A.line(px('pita', [(i * 31.5 + t, 20 + s * 10 * math.sin(t / 31.5 * math.tau)) for t in range(0, 33, 2)]), 2, EMAS, 190, 70, 170)
isi('zigzag', PUTIH, 128, 95); A.line(px('zigzag', [(i * 9, 3 if i % 2 else 15) for i in range(28)]), 2, (190, 180, 160), 90, 110, 0)
isi('relung', PUTIH, 140, 95)
for i in range(12): A.poly(px('relung', [(i * 20.5 + 4, 30), (i * 20.5 + 4, 14), (i * 20.5 + 10, 5), (i * 20.5 + 16, 14), (i * 20.5 + 16, 30)]), (214, 206, 190), 80, 110, 0)
isi('kisi', (196, 188, 170), 80, 120)
for i in range(6):
    for j in range(6): bintang('kisi', 17.5 + i * 35, 17.5 + j * 35, 17.5, 2.6, PUTIH, 200); bintang('kisi', 35 * i, 35 * j, 6, 2, EMAS, 190, 75, 160)
tex = A.bake(OUT, 'atlas_lantai_mataf', 1.2)

M = {'lorong': pbr('lorong', tex), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .92, .76))}
objs = [to_object(f'{n}_lod{l}', baca_rhino(os.path.join(RH, f'interior_{n}.json'), l, A.uv, lambda q: 'cahaya' if q['b'] == 'cahaya' else 'lorong', cermin_z=n != 'lm_dinding'), M) for n in ('lm_tiang', 'lm_lengkung', 'lm_dinding', 'bf_pintu', 'bf_saluran', 'bf_rehal') for l in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'lantai_mataf.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'lantai_mataf.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'lantai_mataf.glb')))

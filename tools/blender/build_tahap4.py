# Tahap 4: kursi roda jamaah. (Orangnya dibuat build_human.py.)
#
#   python tools/blender/build_tahap4.py <folder keluaran>          (modul bpy, numpy, Pillow)
# lalu salin kursi_roda.glb ke public/assets/characters/ dan jalankan: bun tools/assets/compress_minifig.mjs characters/kursi_roda.glb
#
# Satuan meter, +z arah maju, pivot di lantai pada pusat kursi. Letak duduk dan gagang harus cocok dengan klip `Sit` dan `Push*` di
# build_human.py (orang duduk di (0; 0,06; 0,03), pendorong 0,72 m di belakang) dan render/people/Wheelchair.tsx. Ukuran: docs/UKURAN.md.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Mesh, V, export, pbr, side_frame, to_object, tris

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
M = {'logam': pbr('logam', color=(.42, .45, .48), rough=.32, metal=.85), 'kain_kursi': pbr('kain_kursi', color=(.018, .030, .045), rough=.85), 'karet': pbr('karet', color=(.012, .012, .012), rough=.75)}
U = (0, 0, 1, 1)


def tube(m, mat, pts, r, n):
    """pipa bersudut lewat titik-titik `pts`, kedua ujungnya tertutup"""
    rings = []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; t = (b - a).normalized()
        x = t.cross(V(0, 1, 0) if abs(t.y) < .9 else V(1, 0, 0)).normalized(); y = t.cross(x)
        rings.append([p + (x * math.cos(k * math.tau / n) + y * math.sin(k * math.tau / n)) * r for k in range(n)])
    for a, b in zip(rings, rings[1:]):
        for k in range(n): m.quad(mat, [a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]])
    m.quad(mat, rings[0][::-1]); m.quad(mat, rings[-1])


def wheel(m, mat, c, R, r, n, k):
    """lingkaran berpenampang bulat mengelilingi sumbu x"""
    f = lambda i, j: c + V(math.sin(j * math.tau / k) * r, *[(R + math.cos(j * math.tau / k) * r) * q for q in (math.cos(i * math.tau / n), math.sin(i * math.tau / n))])
    for i in range(n):
        for j in range(k): m.quad(mat, [f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j)])


def kursi(l):
    m = Mesh(); n, k, q = ((28, 6, 6), (16, 4, 4), (9, 3, 3))[l]; F = side_frame(V(0, 0, 1), 0)
    # dudukan dan sandaran
    m.box('kain_kursi', F, -.23, .23, .455, .490, -.18, .27, U, back=True); m.box('kain_kursi', F, -.225, .225, .50, .90, -.225, -.200, U, back=True)
    for s in (-1, 1):
        x = s * .245; wheel(m, 'karet', V(s * .285, .30, -.08), .285, .015, n, k)
        if l < 2:
            wheel(m, 'logam', V(s * .315, .30, -.08), .245, .007, n, 4)                                   # lingkar pegangan tangan
            for i in range((12, 6)[l]):
                a = i * math.tau / (12, 6)[l]; tube(m, 'logam', [V(s * .285, .30, -.08), V(s * .285, .30 + math.cos(a) * .275, -.08 + math.sin(a) * .275)], .0025, 3)
        tube(m, 'logam', [V(s * .22, .30, -.08), V(s * .30, .30, -.08)], .022, q)
        wheel(m, 'karet', V(s * .235, .085, .33), .070, .015, max(6, n // 2), k)
        # rangka: tiang belakang sampai gagang dorong, rel dudukan, penyangga roda depan, sandaran lengan, pijakan kaki
        tube(m, 'logam', [V(x, .28, -.21), V(x, .90, -.215), V(x, .945, -.24), V(x, .945, -.27), V(x, .937, -.30)], .011, q); tube(m, 'karet', [V(x, .941, -.285), V(x, .908, -.405)], .0145, q)
        tube(m, 'logam', [V(x, .455, -.21), V(x, .455, .26), V(x, .38, .33), V(x, .085, .45)], .011, q)
        if l < 2:
            tube(m, 'logam', [V(x, .28, -.21), V(x, .28, .26), V(x, .455, .26)], .010, q); tube(m, 'logam', [V(x, .16, .33), V(x, .45, .24)], .010, q)
            tube(m, 'logam', [V(x, .455, .20), V(x, .68, .20), V(x, .68, -.21)], .010, q)
        m.box('kain_kursi', F, x - .025, x + .025, .685, .715, -.16, .20, U, back=True)
        m.box('logam', F, min(s * .03, s * .20), max(s * .03, s * .20), .070, .082, .36, .52, U, back=True)
        if l == 0: tube(m, 'logam', [V(x, .30, -.10 * s), V(-x, .44, -.10 * s)], .009, q)                    # silang lipat
    return m


objs = [to_object(f'kursi_roda_lod{i}', kursi(i), M, 50) for i in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'kursi_roda.glb'), objs)
print('SELESAI', os.path.getsize(os.path.join(OUT, 'kursi_roda.glb')))

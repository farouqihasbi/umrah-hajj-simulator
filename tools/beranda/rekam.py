"""rekam.py <blend> <keluar> <klip:terbang|putaran> <lebar|tegak> [daftar bingkai]: bingkai pembuka; bingkai yang sudah ada dilewati"""
import sys, time, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bpy
blend, out, klip, ukuran = sys.argv[1:5]; daftar = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else None
bpy.ops.wm.open_mainfile(filepath=blend); import adegan as A; from orang import Tawaf, selisih
for m in bpy.data.materials:   # hijau menyala di lantai atas diredam
    b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if b and not b.inputs['Base Color'].is_linked:
        c = b.inputs['Base Color'].default_value
        if c[1] > .4 and c[0] < .05 and c[2] < .2 and 'lampu' not in m.name: b.inputs['Base Color'].default_value = (.03, .11, .08, 1)
T = Tawaf(None, 4200, -4.9); k = A.Kamera(); tegak = ukuran == 'tegak'
A.setel(*((576, 1024) if tegak else (1280, 720)), 8, ev=-.2 if klip == 'terbang' else -.3, suhu=8000 if klip == 'terbang' else 7000)
if tegak: k.o.data.sensor_fit = 'VERTICAL'; k.o.data.sensor_height = 36
def catmull(P, u):
    n = len(P) - 1; x = min(max(u, 0) * n, n - 1e-6); i = int(x); f = x - i; q = [P[max(0, min(n, i + j))] for j in (-1, 0, 1, 2)]
    return tuple(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3) for a, b, c, d in zip(*q))
if klip == 'terbang':
    N = 80; A.langit(8, 292, .19, debu=3.5)
    JALUR = [(-34, 122, 40, 2, -60, 50, 16.5), (-12, 100, 27, 2, -50, 40, 18.5), (4, 70, 13, 0, -40, 28, 19), (14, 44, 3, -1, -20, 13, 20), (21, 28, -1.6, -1, -10, 7.5, 20.5), (20, 21.5, -2.2, -1, -7, 6.5, 20.5)]
    def cam(i): *p, a, b, c, l = catmull(JALUR, i / (N - 1)); return tuple(p), (a, b, c), l
else:
    N = 48; A.langit(30, 52, .11, debu=1.6)
    def cam(i):
        a = 2 * math.pi * i / N; h = math.exp(-(selisih(a, math.radians(135)) / .75) ** 2); r = 24 + 7 * h; z = -2.2 + 5.5 * h
        return (r * math.cos(a), r * math.sin(a), z), (0, 0, 4.4 - 1.6 * h), 20
for i in daftar or range(N):
    f = f'{out}/{klip}-{ukuran}/{i:02d}.jpg'
    if os.path.exists(f) and not daftar: continue
    t = time.time(); p, l, lensa = cam(i); T.ke(i * (.09 if klip == 'terbang' else .18), p); bpy.context.scene.view_settings.exposure = -.25 + .55 * max(0, i / N - .35) if klip == 'terbang' else -.3; k(p, l, lensa * (1.32 if tegak else 1)); A.potret(f); print('R', klip, ukuran, i, round(time.time() - t, 1), flush=True)

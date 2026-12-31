# Gambar bergerak pembuatan muqarnas mihrab Masjid Quba untuk film Remotion (video/src/Ukiran.tsx):
#   python tools/blender/film_ukiran_quba.py <folder keluaran> <susun|dekat> [awal akhir]       (modul bpy; Cycles, tanpa kartu grafis sekitar 3 detik per gambar)
# `susun`: garis NURBS tiap tingkat muncul, lalu permukaannya terpasang dari bawah ke atas. `dekat`: kamera lewat di bawah muqarnas yang sudah jadi. Bentuknya permukaan di
# tools/rhino/out/ukir_relung.json tingkat detail ke-4 (paling halus), sama dengan yang dipakai permainan.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from mathutils import Vector
from asetlib import V, baca_rhino, pbr, to_object

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT, ADEGAN = os.path.abspath(ARG[0]), ARG[1]; N = {'susun': 132, 'dekat': 72}[ADEGAN]; A, B = (int(ARG[2]), int(ARG[3])) if len(ARG) > 3 else (1, N)
P = os.path.join(HERE, '../rhino/out/ukir_relung.json'); J = json.load(open(P, encoding='utf8')); Y = J['ukuran']['tingkat']
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
W = {'ceruk': (.55, .49, .40), 'batu': (.74, .67, .56), 'putih_batu': (.80, .76, .69)}; M = {k: pbr(k, color=c, rough=.48) for k, c in W.items()}; G = pbr('garis', color=(.9, .66, .25), rough=.5, emit=(1, .62, .18))
sc = bpy.context.scene; g = lambda x, y, z: Vector((x, -z, y))
def tingkat(q):
    """0 badan dan mulut, 1 sampai 4 tingkat muqarnas, 5 tudung dan penutup, 6 kepala tiang"""
    if q['n'] in ('mulut', 'badan'): return 0
    n = len(q['p']) / 3; x, z = sum(q['p'][0::3]) / n, sum(q['p'][2::3]) / n
    if 'tiang' in q['n'] or (x > 9550 and z > -4750): return 6
    if q['n'] in ('tudung', 'penutup'): return 5
    y = max(q['p'][1::3]) / 1e4 + (.02 if q['n'] == 'sisi bawah' else 0); return max(i for i in range(4) if y > Y[i] + .005) + 1
F = lambda t: 1 + t * 16                                     # gambar mulai tiap tingkat
for t in range(7):
    o = to_object(f't{t}', baca_rhino(P, 3, lambda k: (0, 0, 1, 1), bahan=lambda q: q['uv'], cermin_z=False, pakai=lambda q, t=t: tingkat(q) == t), M)
    if ADEGAN == 'dekat': continue
    c = bpy.data.curves.new(f'g{t}', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .0022; c.bevel_resolution = 0; c.materials.append(G)
    for q in J['lod'][3]:
        if tingkat(q) != t: continue
        nu, nv = len(q['us']), len(q['vs']); R = [[V(*(k / 1e4 for k in q['p'][3 * (j * nu + i):3 * (j * nu + i) + 3])) for i in range(nu)] for j in range(nv)]
        for L in [R[j] for j in {0, nv // 2, nv - 1}] + [[r[i] for r in R] for i in {0, nu // 2, nu - 1}]:
            for s in (1, -1): sp = c.splines.new('POLY'); sp.points.add(len(L) - 1); [setattr(a, 'co', (*g(v.x * s, v.y, v.z), 1)) for a, v in zip(sp.points, L)]
    k = bpy.data.objects.new(f'g{t}', c); sc.collection.objects.link(k)
    for ob, a, b in ((k, F(t), F(t) + 24), (o, F(t) + 9, None)):
        for prop in ('hide_render',):
            ob.hide_render = True; ob.keyframe_insert(prop, frame=0); ob.hide_render = False; ob.keyframe_insert(prop, frame=a)
            if b: ob.hide_render = True; ob.keyframe_insert(prop, frame=b)
    if t: o.location = (0, -.35, -.10); o.keyframe_insert('location', frame=F(t) + 9); o.location = (0, 0, 0); o.keyframe_insert('location', frame=F(t) + 22)
# dinding di sekeliling mulut relung, supaya cahayanya hanya masuk dari depan
L = [(q['p'][0] / 1e4, q['p'][1] / 1e4) for q in J['lod'][3] if q['n'] == 'mulut']; L = L + [(0, J['ukuran']['puncak'])]; z = J['ukuran']['muka']
me = bpy.data.meshes.new('d'); v, f = [], []
for (x0, y0), (x1, y1) in zip(L, L[1:]):
    for s in (1, -1): b = len(v); v += [g(s * x0, y0, z), g(s * 6, y0, z), g(s * 6, y1, z), g(s * x1, y1, z)]; f.append([b, b + 1, b + 2, b + 3])
b = len(v); v += [g(-6, L[-1][1], z), g(6, L[-1][1], z), g(6, 9, z), g(-6, 9, z)]; f.append([b, b + 1, b + 2, b + 3]); me.from_pydata(v, [], f); me.materials.append(pbr('dinding', color=(.62, .56, .46), rough=.7)); d = bpy.data.objects.new('d', me); sc.collection.objects.link(d)
for x, dx in ((-1.12, 0), (1.12, 0)): bpy.ops.mesh.primitive_cylinder_add(radius=.085, depth=3.3, vertices=48, location=g(x, 1.63, -.31)); bpy.context.object.data.materials.append(M['putih_batu']); [setattr(p, 'use_smooth', True) for p in bpy.context.object.data.polygons]
def lampu(p, t, e, s, c): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = c; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = g(*p); o.rotation_euler = (g(*t) - o.location).to_track_quat('-Z', 'Y').to_euler()
lampu((-2.6, 5.2, 2.2), (0, 3.9, -.8), 230, .45, (1, .80, .56)); lampu((2.4, 1.2, 2.6), (0, 3.8, -.8), 16, 2, (.66, .82, 1)); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .55, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .10
bpy.ops.mesh.primitive_plane_add(size=9, location=g(0, 4, -2.4), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(pbr('latar', color=(0, 0, 0), rough=1, emit=(.004, .035, .029)))
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co
JALAN = {'susun': [((-1.5, 1.7, 2.9), (0, 3.72, -.8), 40), ((1.1, 1.9, 2.5), (0, 3.85, -.8), 44)], 'dekat': [((.9, 2.3, .9), (-.1, 3.85, -.95), 40), ((-.35, 2.75, .25), (.05, 4.25, -1.0), 34)]}[ADEGAN]
def kamera(i):
    t = (i - 1) / (N - 1); t = t * t * (3 - 2 * t); (p, a, l), (q, b, m) = JALAN; mix = lambda u, v: [x + (y - x) * t for x, y in zip(u, v)]; co.location = g(*mix(p, q)); co.rotation_euler = (g(*mix(a, b)) - co.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = l + (m - l) * t
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; r.use_persistent_data = True; r.resolution_x, r.resolution_y = 1120, 630; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 94
os.makedirs(OUT, exist_ok=True)
for i in range(A, B + 1):
    p = os.path.join(OUT, f'{ADEGAN}_{i:04d}.jpg')
    if os.path.exists(p): continue
    sc.frame_set(i); kamera(i); r.filepath = p; bpy.ops.render.render(write_still=True)
print('SELESAI', ADEGAN, A, B)

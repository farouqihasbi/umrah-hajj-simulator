# Interior dan atap Masjid Quba (bangunan 1986) dengan cahaya statis yang di-bake.
#
#   bun tools/blender/quba_tata.ts                                             (susunan modul dari permainan)
#   python tools/blender/build_quba.py <folder keluaran> [--cepat]             (modul bpy, Pillow, numpy)
# lalu salin quba.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/quba.glb
#
# Bentuk NURBS berasal dari Grasshopper (tools/rhino/interior.py jenis 7 sampai 10) dan, untuk muqarnas relung mihrab, kepala tiang dan mimbar, dari tools/rhino/ukiran_quba.py
# (NURBS lewat rhino3dm; daun mahkotanya SubD Catmull-Clark dari jaring kendali di berkas yang sama); benda sederhana (balok gugus tiang, jendela, lemari mushaf,
# papan kaligrafi kosong) dibuat di sini. Cahaya dihitung Cycles pada susunan yang sama dengan permainan, disimpan sebagai warna titik.
# Ukuran, sumber, dan tingkat keyakinan: docs/UKURAN.md.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import kdtree
from PIL import Image
from asetlib import Atlas, Mesh, V, baca_rhino, pbr, side_frame, to_object, tris, world_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); CEPAT = '--cepat' in ARG; RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
TATA = json.load(open(os.path.join(RH, 'quba_tata.json'), encoding='utf8')); O, NZ = V(0, 0, 0), V(0, 0, 1)

# ---------------------------------------------------------------- atlas
A = Atlas(1024); LG = 150; EM = ((214, 170, 80), 190, 75, LG); HJ = (20, 74, 56); MINT = (196, 232, 215); PL = (244, 241, 234); MM = (246, 244, 239); GR = (164, 162, 156)
for n, *r in (('roset', 0, 0, 300, 300), ('ukir', 306, 0, 256, 256), ('marmer', 568, 0, 256, 256), ('pita', 0, 306, 512, 40), ('ukir_putih', 0, 352, 512, 72), ('granit', 830, 0, 110, 400), ('kisi', 518, 262, 130, 240), ('lemari', 654, 262, 170, 190),
              ('kepala', 2, 562, 408, 246)): A.region(n, *r)
SW = {'plester': (PL, 150, 0), 'marmer_muda': (MM, 70, 0), 'granit_tua': ((122, 121, 117), 90, 0), 'mint': (MINT, 150, 0), 'emas': (EM[0], 75, LG), 'putih_luar': ((247, 246, 241), 140, 0), 'batu': ((226, 218, 203), 120, 0), 'ceruk': ((203, 195, 181), 130, 0), 'putih_batu': ((239, 236, 229), 110, 0), 'ceruk_putih': ((214, 210, 200), 150, 0), 'mawar': ((185, 134, 130), 120, 0), 'mawar_tua': ((150, 104, 101), 130, 0), 'gelap': ((44, 58, 60), 60, 30), 'kayu': ((118, 66, 34), 110, 0)}
for i, n in enumerate(SW): A.region(n, 950, i * 60, 52, 52)
def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def fill(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; rect(n, -2, -2, w + 2, hh + 2, col, h, r, m)
def line(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
def bulat(cx, cy, r, k=48, t0=0.0): return [(cx + r * math.cos(t0 + i / k * 2 * math.pi), cy + r * math.sin(t0 + i / k * 2 * math.pi)) for i in range(k + 1)]
def bintang(n, cx, cy, r, w, col, *a, pts=8, k=.6): line(n, [(cx + math.cos(i * math.pi / pts) * (r if i % 2 else r * k), cy + math.sin(i * math.pi / pts) * (r if i % 2 else r * k)) for i in range(2 * pts + 2)], w, col, *a)


for n, (c, r, m) in SW.items(): fill(n, c, 128, r, m)
rng = np.random.default_rng(5)
# granit kelabu berbintik, dengan nat lempeng tiap kira-kira 0,9 m
fill('granit', GR, 128, 85)
for _ in range(5200):
    x, y, s = rng.uniform(0, 110), rng.uniform(0, 400), rng.uniform(.5, 1.3); c = [(122, 121, 117), (190, 188, 181), (96, 95, 93), (208, 204, 196)][rng.integers(4)]; rect('granit', x, y, x + s, y + s, c, 128, 85)
for y in range(0, 401, 100): line('granit', [(0, y), (110, y)], 1.4, (116, 115, 112), 70, 130)
fill('marmer', MM, 128, 60)
for _ in range(22):
    x, y = rng.uniform(0, 256, 2); p = [(x, y)]
    for _ in range(7): x, y = min(255, max(0, x + rng.uniform(4, 28))), min(255, max(0, y + rng.uniform(-14, 18))); p.append((x, y))
    line('marmer', p, .9, (222, 220, 214), 126, 60)
# roset puncak kubah: bintang enam belas dan jalinan geometris di atas hijau muda, pusatnya emas
fill('roset', MINT, 128, 150); T1, T2 = (122, 188, 164), (236, 246, 239)
for r, w in ((146, 5), (138, 2), (98, 2.5), (58, 2.5)): line('roset', bulat(150, 150, r), w, T1 if w > 2 else T2, 160, 130)
for r, k, p in ((136, .72, 16), (97, .62, 16), (57, .5, 8)): bintang('roset', 150, 150, r, 2.6, T1, 165, 130, pts=p, k=k); bintang('roset', 150, 150, r * .9, 1.4, T2, 175, 130, pts=p, k=k)
for i in range(16): a = i * math.pi / 8; line('roset', [(150 + math.cos(a) * 58, 150 + math.sin(a) * 58), (150 + math.cos(a + .2) * 97, 150 + math.sin(a + .2) * 97), (150 + math.cos(a) * 136, 150 + math.sin(a) * 136)], 1.8, T1, 165, 130); line('roset', bulat(150 + math.cos(a) * 118, 150 + math.sin(a) * 118, 7, 12), 1.5, T1, 165, 130)
A.poly(px('roset', bulat(150, 150, 16)), *EM)
# pita kaki kubah: hijau tua dengan jalinan emas. Aslinya bertulisan; di sini ornamen tanpa tulisan
fill('pita', HJ, 118, 110)
for y in (3, 37): line('pita', [(-2, y), (514, y)], 3, *EM)
for i in range(16):
    x = i * 32
    for s in (1, -1): line('pita', [(x + t, 20 + s * 9 * math.sin(t / 32 * 2 * math.pi)) for t in range(0, 33, 2)], 1.8, *EM)
    A.poly(px('pita', [(x + 8, 16), (x + 12, 20), (x + 8, 24), (x + 4, 20)]), *EM); A.poly(px('pita', [(x + 24, 16), (x + 28, 20), (x + 24, 24), (x + 20, 20)]), *EM)
# ukiran marmer mimbar dan pita putih mahkota dinding
fill('ukir', MM, 128, 80)
for j in range(8):
    for i in range(8): cx, cy = i * 32 + 16, j * 32 + 16; bintang('ukir', cx, cy, 15, 1.8, (206, 203, 195), 90, 90, k=.55); bintang('ukir', cx + 16, cy + 16, 6, 1.4, (214, 211, 204), 95, 90, pts=4)
line('ukir', [(2, 2), (254, 2), (254, 254), (2, 254), (2, 2)], 7, MM, 190, 70)
fill('ukir_putih', (247, 246, 241), 128, 140)
for i in range(16):
    x = i * 32; line('ukir_putih', [(x, 62), (x + 6, 26), (x + 16, 12), (x + 26, 26), (x + 32, 62)], 3, (214, 212, 204), 80, 150); bintang('ukir_putih', x + 16, 42, 9, 1.6, (212, 210, 202), 80, 150)
for y in (3, 69): line('ukir_putih', [(-2, y), (514, y)], 4, (250, 249, 245), 200, 140)
# jendela berkisi kayu di depan kaca, pintu lemari mushaf, papan dan medali kaligrafi kosong
fill('kisi', (150, 186, 190), 60, 60)
for y in range(0, 241, 20):
    for x in range(0, 131, 20): bintang('kisi', x + 5, y + 10, 10, 2.4, (122, 82, 48), 190, 120, k=.5)
for x in (2, 65, 128): line('kisi', [(x, 0), (x, 240)], 5, (108, 70, 40), 210, 120)
fill('lemari', (134, 74, 38), 128, 105)
for k in range(2):
    x0 = 4 + k * 83; rect('lemari', x0, 8, x0 + 79, 186, (112, 60, 30), 100, 110); rect('lemari', x0 + 8, 16, x0 + 71, 118, (46, 34, 28), 60, 90); rect('lemari', x0 + 8, 126, x0 + 71, 178, (142, 82, 44), 160, 100)
    for j in range(5): [line('lemari', [(x0 + 8 + i * 9, 34 + j * 20), (x0 + 8 + i * 9, 20 + j * 20)], 6, [(34, 84, 66), (120, 32, 38), (30, 60, 104), (186, 150, 82)][(i * 3 + j) % 4], 120, 130) for i in range(1, 7)]; line('lemari', [(x0 + 8, 36 + j * 20), (x0 + 71, 36 + j * 20)], 2, (150, 92, 50), 170, 110)
    bintang('lemari', x0 + 39, 152, 20, 2.4, (168, 104, 58), 190, 100)
# muka kepala tiang dari jauh: permukaan NURBS halusnya difoto tegak lurus oleh Cycles, lalu gambarnya dipasang pada bidang miring sederhana (tingkat detail 1 dan 2)
KEP = json.load(open(os.path.join(RH, 'ukir_kapital.json'), encoding='utf8'))['ukuran']; KY0, KY1, KX = 3.92, KEP['tingkat'][3], KEP['sayap']
def foto_kepala():
    sc = bpy.context.scene; PF = {k: pbr('f_' + k, color=c, rough=.9) for k, c in (('plester', (.80, .77, .71)), ('ceruk_putih', (.62, .59, .53)))}
    o = to_object('f_kepala', baca_rhino(os.path.join(RH, 'ukir_kapital.json'), 3, lambda k: (0, 0, 1, 1), bahan=lambda q: q['uv']), PF); c = bpy.data.cameras.new('f'); c.type = 'ORTHO'; c.ortho_scale = 2 * KX; co = bpy.data.objects.new('f', c); sc.collection.objects.link(co)
    co.location = (0, -5, (KY0 + KY1) / 2); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co; w = bpy.data.worlds.new('f'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    L = bpy.data.lights.new('f', 'SUN'); L.energy = .9; L.angle = .6; lo = bpy.data.objects.new('f', L); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(62), 0, math.radians(-24)); _, _, a, b = A.at['kepala']
    r = sc.render; sc.cycles.samples, r.engine, r.resolution_x, r.resolution_y, r.film_transparent, sc.view_settings.view_transform = 96, 'CYCLES', a * A.S, b * A.S, False, 'Standard'; r.filepath = os.path.join(OUT, 'kepala.png'); bpy.ops.render.render(write_still=True)
    for q in (o, co, lo): bpy.data.objects.remove(q)
    x, y, *_ = A.at['kepala']; im = Image.open(r.filepath).convert('RGB'); A.c.paste(im, (x * A.S, y * A.S)); fill_ = A.at['kepala']; A.d[1].rectangle([fill_[0] * 2, fill_[1] * 2, (fill_[0] + a) * 2, (fill_[1] + b) * 2], fill=128); A.d[2].rectangle([fill_[0] * 2, fill_[1] * 2, (fill_[0] + a) * 2, (fill_[1] + b) * 2], fill=150)
foto_kepala()
atlas = A.bake(OUT, 'atlas_quba', 2.0)
M = {'quba': pbr('quba', atlas), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .86, .6))}
uv = A.uv
def mid(k): r = uv(k); return (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
def q4(m, pts, k, uvs=((0, 0), (1, 0), (1, 1), (0, 1))): r = uv(k); m.quad('quba', pts, [(r[0] + a * (r[2] - r[0]), r[1] + b * (r[3] - r[1])) for a, b in uvs])


# ---------------------------------------------------------------- benda sederhana
def gugus(lod):
    """balok pelipit yang menyatukan empat kapital satu kelompok tiang; puncaknya di awal lengkung"""
    m = Mesh(); W = world_frame(); m.box('quba', W, -1.96, 1.96, -1.96, 1.96, 4.76, 4.93, uv('plester'), back=True)
    if lod == 0: m.box('quba', W, -1.86, 1.86, -1.86, 1.86, 4.66, 4.76, uv('plester'), back=True)
    return m


def jendela(lod):
    """jendela lengkung 1,3 x 2,4 m berkisi kayu di dalam bingkai plester; z = 0 di muka dinding"""
    m = Mesh(); n = (10, 6, 3)[lod]; F = side_frame(NZ, 0); hw, ys, yt = .65, 1.5, 2.4
    def garis(e): return [(-hw - e, 0)] + [(-(hw + e) * math.cos(i / n * math.pi), ys + (yt - ys + e) * (.86 * math.sin(i / n * math.pi) + .14 * (1 - abs(math.cos(i / n * math.pi))))) for i in range(n + 1)] + [(hw + e, 0)]
    P, L = garis(0), garis(.13)
    for a, b in zip(P, P[1:]):
        if abs(a[0] - b[0]) > 1e-6: q4(m, [F(a[0], 0, .02), F(b[0], 0, .02), F(b[0], b[1], .02), F(a[0], a[1], .02)], 'kisi', [((u + hw) / (2 * hw), v / yt) for u, v in ((a[0], 0), (b[0], 0), b, a)])
    if lod < 2:
        for i in range(len(P) - 1):
            for k, pts in enumerate(([F(*P[i], .09), F(*P[i + 1], .09), F(*L[i + 1], .09), F(*L[i], .09)], [F(*L[i], .09), F(*L[i + 1], .09), F(*L[i + 1], 0), F(*L[i], 0)], [F(*P[i], .02), F(*P[i + 1], .02), F(*P[i + 1], .09), F(*P[i], .09)])):
                if (pts[1] - pts[0]).length > 1e-6: m.quad('quba', pts, [mid('plester')] * 4)
        m.box('quba', F, -.86, .86, -.12, 0, 0, .16, uv('plester'))
    return m


def lemari(lod):
    """lemari mushaf kayu 2,3 x 2,6 m dengan mahkota berukir; +z ke ruangan"""
    m = Mesh(); W, F = world_frame(), side_frame(NZ, .25); m.box('quba', W, -1.15, 1.15, -.25, .25, 0, 2.3, uv('kayu'), back=False)
    q4(m, [F(-1.12, .05, .01), F(1.12, .05, .01), F(1.12, 2.26, .01), F(-1.12, 2.26, .01)], 'lemari')
    if lod < 2: m.box('quba', W, -1.22, 1.22, -.28, .32, 2.3, 2.4, uv('kayu'), back=True)
    if lod == 0:
        for i in range(9): x = -1.04 + i * .26; m.quad('quba', [F(x - .12, 2.4, .02), F(x + .12, 2.4, .02), F(x + .07, 2.56, .02), F(x, 2.64, .02), F(x - .07, 2.56, .02)], [mid('kayu')] * 5)
    return m


def daun(m, S, tingkat):
    """daun mahkota: jaring kendali SubD dari ukiran_quba.py dihaluskan Catmull-Clark `tingkat` kali, lalu dipasang di tiap letaknya dan cerminannya"""
    me = bpy.data.meshes.new('kendali'); me.from_pydata(S['v'], [], S['f']); o = bpy.data.objects.new('kendali', me); bpy.context.scene.collection.objects.link(o)
    if tingkat: d = o.modifiers.new('subd', 'SUBSURF'); d.levels = d.render_levels = tingkat; bpy.context.view_layer.update()
    h = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); u = mid(S['uv'])
    for x, y, z, sisi in S['letak']:
        for sx in (1, -1):
            for f in h.polygons:
                T = [h.vertices[k].co for k in f.vertices]; T = [V(x + q.z, y + q.y, z + q.x) if sisi else V(x + q.x, y + q.y, z + q.z) for q in T]; T = [V(q.x * sx, q.y, q.z) for q in T]
                m.quad('quba', T[::-1] if (sisi == 1) != (sx < 0) else T, [u] * len(T))
    bpy.data.objects.remove(o)


def ukir(n, lod):
    p = os.path.join(RH, f'ukir_{n}.json'); m = baca_rhino(p, lod, uv, cermin_z=n in ('kapital', 'balkon'))
    for S in json.load(open(p, encoding='utf8'))['subd']: lod < 2 and daun(m, S, (1, 0, 0, 3)[lod])
    return m


def tiang(lod):
    """tiang granit (Grasshopper) dengan kepala bermuqarnas dari ukiran_quba.py; dari jauh kepalanya bidang miring bergambar"""
    m = baca_rhino(os.path.join(RH, 'interior_qb_tiang.json'), lod, uv, pakai=lambda q: q['n'] not in ('leher', 'ceruk', 'papan', 'kapital')); k = ukir('kapital', lod); b = len(m.v); m.v += k.v; m.f += [(a, [i + b for i in f], t) for a, f, t in k.f]
    if lod:
        a, c = KEP['kaki'] + .035, KEP['maju'][3]
        for n in (V(0, 0, 1), V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0)): F = side_frame(n, 0); q4(m, [F(-a, KY0, a), F(a, KY0, a), F(c, KY1, c), F(-c, KY1, c)], 'kepala', [(.5 + x / KX / 2, y) for x, y in ((-a, 0), (a, 0), (c, 1), (-c, 1))])
    return m


SENDIRI = {'qb_gugus': gugus, 'qb_jendela': jendela, 'qb_lemari': lemari, 'qb_tiang': tiang, 'qb_relung': lambda l: ukir('relung', l), 'qb_ukir_mimbar': lambda l: ukir('mimbar', l), 'qb_gerbang': lambda l: ukir('gerbang', l), 'qb_balkon': lambda l: ukir('balkon', l)}; SEARAH = ('qb_relung', 'qb_ukir_mimbar', 'qb_gerbang')
def buat(n, l): return SENDIRI[n](l) if n in SENDIRI else baca_rhino(os.path.join(RH, f'interior_{n}.json'), l, uv, cermin_z=n not in SEARAH)
objs = {}
for n in TATA['mods']:
    for l in range(3): o = to_object(f'{n}_lod{l}', buat(n, l), M); o.data.validate(); objs[o.name] = o; a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; [setattr(d, 'color', (1, 1, 1, 1)) for d in a.data]
    print(f'{n:18s}', [tris(objs[f'{n}_lod{l}']) for l in range(3)], [round(v, 2) for v in objs[f'{n}_lod0'].dimensions], flush=True)

# ---------------------------------------------------------------- susunan permainan dan cahaya
sc = bpy.context.scene; susun = bpy.data.collections.new('susunan'); sc.collection.children.link(susun); X0, Z0 = 640, 3100; pas = lambda x, y, z: (x - X0, -(z - Z0), y); letak = {}
for n, items in TATA['mods'].items():
    for i, it in enumerate(items): o = bpy.data.objects.new(f's_{n}_{i}', objs[f'{n}_lod0'].data); susun.objects.link(o); o.location = pas(*it['p']); o.rotation_euler = (0, 0, it.get('ry', 0)); s = it.get('s', (1, 1, 1)); o.scale = (s[0], s[2], s[1]); letak.setdefault(n, []).append(o)
WARNA = {'granit': (.24, .235, .22), 'batu': (.42, .41, .39), 'plester': (.90, .88, .83), 'putih': (.92, .91, .88), 'karpet': (.42, .39, .34), 'lantai': (.80, .79, .76)}
PM = {k: pbr('s_' + k, color=c, rough=.7) for k, c in WARNA.items()}
def kotak(x, z, w, d, y0, y1, c):
    m = Mesh(); m.box(c, world_frame(), -w / 2, w / 2, -d / 2, d / 2, y0, y1, (0, 0, 1, 1), back=True); o = to_object('s_kotak', m, PM); sc.collection.objects.unlink(o); susun.objects.link(o); o.location = pas(x, 0, z)
for s in TATA['slabs']: kotak(s['x'], s['z'], s['w'], s['d'], s['y0'], s['y1'], s['c'])
QB = TATA['qb']; C = QB['court']; kotak(640, (QB['z0'] + QB['z1']) / 2, 53.4, QB['z1'] - QB['z0'], -.3, 0, 'karpet'); kotak(640, (C['z0'] + C['z1']) / 2, C['x1'] - C['x0'], C['z1'] - C['z0'], 0, .02, 'lantai'); kotak(640, 3088, 260, 240, -.6, -.3, 'lantai')
def lampu(x, y, z, watt, r): L = bpy.data.lights.new('l', 'POINT'); L.energy = watt; L.shadow_soft_size = r; L.color = (1, .88, .68); o = bpy.data.objects.new('l', L); susun.objects.link(o); o.location = pas(x, y, z)
for x, z in TATA['lamps']: lampu(x, 6.6, z, 2600, .9)
for x, z in TATA['lampu_kecil']: lampu(x, 7.0, z, 420, .4)
S_ = bpy.data.lights.new('s', 'SUN'); S_.energy = 3; S_.angle = .05; o = bpy.data.objects.new('s', S_); susun.objects.link(o); o.rotation_euler = (math.radians(35), math.radians(20), 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .9, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16 if CEPAT else 96; sc.cycles.use_denoising = False
if '--foto' in ARG: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'quba_susunan.blend'))
# contoh yang di-bake dari tiap modul: satu letak yang mewakili (nomor urut di qubaMods)
CONTOH = {'qb_tiang': 30, 'qb_lengkung': 45, 'qb_lengkung_besar': 0, 'qb_pita_besar': 1, 'qb_muka_besar': 1, 'qb_kubah_kecil': 24, 'qb_layar': 8, 'qb_kubah_besar': 1, 'qb_kubah_utama': 0, 'qb_relung': 0, 'qb_ukir_mimbar': 0, 'qb_gerbang': 0, 'qb_balkon': 2, 'qb_gugus': 0}
hasil = {}
for n, i in CONTOH.items():
    c = letak[n][i]; me = c.data.copy(); c.data = me
    for q in bpy.context.view_layer.objects: q and q.select_set(False)
    for q in objs.values(): q.hide_render = True
    c.select_set(True); bpy.context.view_layer.objects.active = c
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    lum = np.array([d.color[:3] for d in me.color_attributes['Col'].data]) @ np.array([.3, .59, .11]); kd = kdtree.KDTree(len(me.vertices))
    for k, v in enumerate(me.vertices): kd.insert(v.co, k)
    kd.balance(); cm = [(1, 1), (-1, 1)] if n in SEARAH else [(1, 1), (-1, 1), (1, -1), (-1, -1)]
    lum = np.array([np.mean([lum[kd.find((v.co.x * a, v.co.y * b, v.co.z))[1]] for a, b in cm]) for v in me.vertices])      # modulnya dipakai ke segala arah, jadi terangnya dibuat simetris
    f = np.clip(lum / (np.percentile(lum, 92) or 1), .42, 1) ** .7; hasil[n] = (round(float(f.min()), 2), round(float(f.mean()), 2))
    for l in range(3):
        t = objs[f'{n}_lod{l}'].data
        for v, d in zip(t.vertices, t.color_attributes['Col'].data): g = float(f[kd.find(v.co)[1]]); d.color = (g, g * .985, g * .955, 1)
    for d, g in zip(me.color_attributes['Col'].data, f): d.color = (g, g * .985, g * .955, 1)
print('TERANG', hasil)
for o in objs.values(): o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'quba.blend'))
for o in bpy.data.objects: o.select_set(o.name in objs)
path = os.path.join(OUT, 'quba.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=88, export_extras=True, export_animations=False, export_cameras=False, export_lights=False,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
print('SELESAI', os.path.getsize(path))

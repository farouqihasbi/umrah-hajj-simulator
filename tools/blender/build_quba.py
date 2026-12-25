# Interior dan atap Masjid Quba (bangunan 1986) dengan cahaya statis yang di-bake.
#
#   bun tools/blender/quba_tata.ts                                             (susunan modul dari permainan)
#   python tools/blender/build_quba.py <folder keluaran> [--cepat]             (modul bpy, Pillow, numpy)
# lalu salin quba.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/quba.glb
#
# Bentuk NURBS berasal dari Grasshopper (tools/rhino/interior.py jenis 7 sampai 15); benda sederhana (balok gugus tiang, jendela, lemari mushaf,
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
from asetlib import Atlas, Mesh, V, baca_rhino, pbr, side_frame, to_object, tris, world_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True); CEPAT = '--cepat' in ARG; RH = os.path.join(HERE, '../rhino/out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
TATA = json.load(open(os.path.join(RH, 'quba_tata.json'), encoding='utf8')); O, NZ = V(0, 0, 0), V(0, 0, 1)

# ---------------------------------------------------------------- atlas
A = Atlas(1024); LG = 150; EM = ((214, 170, 80), 190, 75, LG); HJ = (20, 74, 56); MINT = (196, 232, 215); PL = (244, 241, 234); MM = (246, 244, 239); GR = (164, 162, 156)
for n, *r in (('roset', 0, 0, 300, 300), ('ukir', 306, 0, 256, 256), ('marmer', 568, 0, 256, 256), ('pita', 0, 306, 512, 40), ('ukir_putih', 0, 352, 512, 72), ('granit', 830, 0, 110, 400), ('kisi', 518, 262, 130, 240), ('lemari', 654, 262, 170, 190),
              ('papan', 0, 430, 384, 80), ('medali', 390, 430, 122, 122)): A.region(n, *r)
SW = {'plester': (PL, 150, 0), 'marmer_muda': (MM, 70, 0), 'granit_tua': ((122, 121, 117), 90, 0), 'mint': (MINT, 150, 0), 'emas': (EM[0], 75, LG), 'putih_luar': ((247, 246, 241), 140, 0), 'gelap': ((44, 58, 60), 60, 30), 'kayu': ((118, 66, 34), 110, 0)}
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
fill('papan', HJ, 118, 120); line('papan', [(4, 4), (380, 4), (380, 76), (4, 76), (4, 4)], 5, *EM); line('papan', [(12, 12), (372, 12), (372, 68), (12, 68), (12, 12)], 1.5, *EM); x, y, w, h = A.at['papan']; A.text((x + w / 2, y + h / 2), 'perlu aset kaligrafi', 24, (222, 190, 120))
fill('medali', HJ, 118, 120); line('medali', bulat(61, 61, 57), 5, *EM); line('medali', bulat(61, 61, 48), 1.6, *EM); x, y, w, h = A.at['medali']
for k, s in enumerate(('perlu aset', 'kaligrafi')): A.text((x + 61, y + 53 + k * 16), s, 13, (222, 190, 120))
atlas = A.bake(OUT, 'atlas_quba', 2.0)
M = {'quba': pbr('quba', atlas), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .86, .6)), 'tenda': pbr('tenda', color=(.93, .94, .95), rough=.9, emit=(.30, .31, .32))}
M['tenda'].use_backface_culling = False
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


def papan(lod): m = Mesh(); F = side_frame(NZ, 0); q4(m, [F(-1.2, -.25, .03), F(1.2, -.25, .03), F(1.2, .25, .03), F(-1.2, .25, .03)], 'papan'); lod == 0 and m.box('quba', F, -1.26, 1.26, -.31, .31, 0, .02, uv('emas')); return m


def medali(lod):
    m = Mesh(); F = side_frame(NZ, 0); n = (24, 14, 8)[lod]; P = bulat(0, 0, .7, n)
    for a, b in zip(P, P[1:]): q4(m, [F(0, 0, .03), F(*a, .03), F(*b, .03)], 'medali', [(.5 + x / 1.4 * .97, .5 + y / 1.4 * .97) for x, y in ((0, 0), a, b)])
    return m


SENDIRI = {'qb_gugus': gugus, 'qb_jendela': jendela, 'qb_lemari': lemari, 'qb_papan': papan, 'qb_medali': medali}; SEARAH = ('qb_mihrab', 'qb_mimbar')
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
for it in TATA['mods']['qb_lampu'][len(TATA['lamps']):]: lampu(it['p'][0], 7.0, it['p'][2], 420, .4)
S_ = bpy.data.lights.new('s', 'SUN'); S_.energy = 3; S_.angle = .05; o = bpy.data.objects.new('s', S_); susun.objects.link(o); o.rotation_euler = (math.radians(35), math.radians(20), 0)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .9, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16 if CEPAT else 96; sc.cycles.use_denoising = False
if '--foto' in ARG: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'quba_susunan.blend'))
# contoh yang di-bake dari tiap modul: satu letak yang mewakili (nomor urut di qubaMods)
CONTOH = {'qb_tiang': 30, 'qb_lengkung': 45, 'qb_lengkung_besar': 0, 'qb_pita_besar': 1, 'qb_muka_besar': 1, 'qb_kubah_kecil': 24, 'qb_layar': 8, 'qb_kubah_besar': 1, 'qb_kubah_utama': 0, 'qb_mihrab': 0, 'qb_mimbar': 0, 'qb_gugus': 0}
hasil = {}
for n, i in CONTOH.items():
    c = letak[n][i]; me = c.data.copy(); c.data = me
    for q in bpy.context.view_layer.objects: q.select_set(False)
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

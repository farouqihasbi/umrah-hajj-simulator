"""film.py <folder kerja> <keluar> <adegan...> [--coba]: bingkai film pembuka bab, persegi supaya bisa dipotong untuk layar mendatar dan tegak.
Memakai dunia, tokoh dan penataan yang sama dengan halaman pembuka (tools/beranda). --coba: hanya bingkai awal dan akhir, kecil dan cepat."""
import sys, os, json, math, time, random
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../beranda'))
import bpy
from dunia import *
from orang import *
import adegan as A

KERJA, KELUAR = sys.argv[1:3]; COBA = '--coba' in sys.argv; PILIH = [a for a in sys.argv[3:] if a[:2] != '--']
LAMA = 22 / 6.5      # detik; dirapatkan menjadi 24 gambar per detik oleh film.sh
RAPAT = ('c1a', 'c2a', 'c2b', 'c3b', 'c5a', 'c6b')      # adegan dengan benda dekat kamera: 45 bingkai, selebihnya 23, supaya sisipannya tidak berbayang
PI = math.pi
# dunia, sorot, lampu, langit(tinggi matahari, arah, kuat, debu), kamera (x, y, z permainan) awal → akhir, titik pandang awal → akhir, lensa, terang, suhu, rombongan
# rombongan ['dunia', (x, z, arah)...]: orang yang sama letaknya dengan di permainan (`orang` di adegan.json), ditambah yang berjalan menurut daftarnya
# rombongan: (x0, x1, z0, z1, jumlah, arah hadap, ragam arah, busana: 'i' ihram, 'b' biasa)
S = {
 'c1a': ('bandara', 0, 1, (25, 60, .12, 2), (-11.6, 2.5, -13.5), (-9.6, 2.2, -8.8), (3, 2.2, 30), (1, 2.4, 34), 24, .4, 6000, ['dunia', (-7, -7.6, PI / 2), (1.5, -8.3, PI / 2), (10, -6.9, -PI / 2), (-2.4, 17, 0), (2.6, 20, 0), (-2.2, 24, 0), (2.7, 27.5, 0), (-9, 28, PI / 2), (8, 28.4, -PI / 2)]),
 'c1b': ('nabawi', 0, .8, (13, 250, .16, 3), (70, 34, 190), (30, 26, 170), (10, 14, 20), (14, 16, 0), 26, -.1, 7600, [(-70, 60, 60, 168, 420, PI, .7, 'b')]),
 'c2a': ('nabawi', 0, .8, (15, 250, .16, 3), (-6, 2.2, 128), (2, 2.6, 104), (12, 9, 20), (14, 13, 10), 22, 0, 7400, [(-60, 60, 30, 122, 420, PI, .5, 'b')]),
 'c2b': ('raudhah', 0, 2.2, (30, 200, .3, 2), (13.2, 1.7, -53.5), (13.8, 1.9, -44.5), (13.8, 3.0, -33), (13.8, 3.2, -33), 22, .5, 5600, [(6, 27, -47, -36, 16, 0, .15, 'b')]),
 'c3a': ('quba', 0, .8, (18, 60, .15, 3), (560, 5, 3175), (585, 7, 3165), (640, 10, 3090), (640, 11, 3085), 24, -.1, 7400, [(560, 720, 3110, 3170, 150, PI, 1.2, 'b')]),
 'c3b': ('quba', 0, .8, (38, 40, .14, 2), (631, 2.4, 3070), (636, 2.2, 3077), (641, 8, 3110), (640, 9, 3110), 20, .7, 6600, [(628, 652, 3072, 3094, 26, 0, .5, 'b')]),
 'c4a': ('birali', 0, .6, (13, 70, .15, 3), (-26, 3, 74), (-12, 2.4, 52), (4, 8, 0), (3, 9, 0), 22, -.2, 8000, [(-40, 44, 4, 46, 170, PI, .4, 'i')]),
 'c4b': ('birali', 0, .6, (10, 290, .15, 3), (44, 16, 60), (30, 12, 62), (2, 6, 0), (0, 7, 0), 26, -.2, 8200, [(-40, 44, 4, 50, 170, PI, .5, 'i')]),
 'c5a': ('bus', 0, .6, (12, 100, .2, 3), (0, 1.75, -4.6), (0, 1.7, -2.2), (0, 1.25, 6), (0, 1.3, 6), 20, .75, 7000, ['dunia']),
 'c5b': ('makkah', 0, .8, (7, 285, .19, 3.5), (-60, 60, -260), (-30, 48, -220), (30, 60, 100), (30, 64, 100), 26, -.1, 7800, []),
 'c6a': ('makkah', 0, .8, (14, 288, .16, 3), (-70, 3, 215), (-52, 5, 222), (10, 85, 360), (16, 100, 360), 18, -.2, 7800, [(-120, 40, 225, 280, 200, 0, 1.4, 'b')]),
 'c6b': ('zlobby', 0, 2, (30, 60, .2, 2), (-9, 2.3, 7.5), (-5, 1.9, 4), (3, 1.7, -8), (2, 1.8, -8), 20, .3, 5800, [(-8, 8, -5, 2, 7, PI, .4, 'b')]),
 'c7a': ('makkah', 0, .8, (24, 112, .13, 2.2), (-62, 3, 246), (-52, 3.4, 222), (-38, 18, 160), (-37, 20, 160), 22, -.2, 7400, [(-100, 20, 175, 236, 240, PI, .4, 'i')]),
 'c7b': ('haram', 0, .6, (17, 288, .15, 3), (20, 14, 74), (9, 11.5, 65), (0, 2, 0), (0, 1, 0), 24, -.2, 7600, 'tawaf'),
 'c8a': ('haram', 0, .6, (22, 70, .13, 2), (21, -1.2, -21), (24, .6, -8), (0, 3, 0), (0, 3.4, 0), 24, -.25, 7200, 'tawaf'),
 'c8b': ('masaa', .5, 1.4, (30, 60, .12, 2), (124, 2.7, 60), (123, 2.6, 48), (119, 3.4, -59), (119, 3.4, -59), 24, .1, 6300, [(111, 127, -150, 45, 560, PI, .08, 'i'), (131.5, 141, -150, 45, 380, 0, .08, 'i')]),
}
# lampu tambahan untuk ruangan yang di permainan diterangi lampu titik: (x, y, z, lebar, watt)
LAMPU = {'c1a': [(x, 9, z, 8, 1500) for x in (-14, 0, 14) for z in (-8, 14)], 'c6b': [(x, 4.3, z, 4, 260) for x in (-9, 0, 9) for z in (-4.5, 4.5)]}
for L_ in LOOKS: L_[0][:] = ['rida' if x == 'rida_idtiba' and not any(n[:3] == 'c8a' for n in PILIH) else x for x in L_[0]]      # bahu kanan terbuka hanya saat tawaf
# busana perjalanan yang lebih beragam untuk bandara: gamis berwarna, serta kemeja dan celana
SAFAR = len(LOOKS); GELAP = {}
for show, cl, kulit, rambut, celana in [('robe_m', '#c9d3dc', '#b98558', '#15110e', 0), ('robe_m kopiah', '#8f8c86', '#c79a72', '#15110e', 0), ('robe_m', '#d8ccb4', '#74492d', '#15110e', 0), ('robe_m kopiah', '#55565a', '#a87248', '#5c5c5c', 0),
        ('shirt pants', '#7d9bb5', '#c79a72', '#1f1611', '#2b2f38'), ('shirt pants kopiah', '#e6eef2', '#b98558', '#15110e', '#3a3a3e'), ('shirt pants bag', '#6f7f63', '#8a5a38', '#15110e', '#252a33'), ('shirt pants', '#b9a58a', '#cf9f72', '#1f1611', '#2b2f38')]:
    if celana: GELAP[len(LOOKS)] = celana
    LOOKS.append((show.split() + ['hair_short', 'sandal'], cl, kulit, None, rambut))
f = lambda v: (v[0], -v[2], v[1])
halus = lambda t: t * t * (3 - 2 * t) * .35 + t * .65
def papan_hilang():
    """papan nama melayang hanya untuk permainan"""
    ada = {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or max(o.dimensions) > 40: continue
        for m in o.data.materials:
            for nd in (m.node_tree.nodes if m and m.node_tree else ()):
                if nd.type == 'TEX_IMAGE' and nd.image:
                    im = nd.image
                    if im.name not in ada:
                        w, h = im.size; x = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(x); x = x.reshape(-1, 4); d = np.median(x[:, :3], 0); ada[im.name] = w > h * 1.4 and d[1] > d[0] * 1.5 and d[1] < .4 and d[1] >= d[2]
                    if ada[im.name]: o.hide_render = True
def rombongan(O, R, jalur):
    g = random.Random(9); isi = []; out = []
    for x0, x1, z0, z1, jml, ry, rg, bus in R:
        n = 0
        for _ in range(jml * 8):
            if n >= jml: break
            x, z = g.uniform(x0, x1), g.uniform(z0, z1)
            if any(math.hypot(x - k[0], z - k[2]) < 3.2 for k in jalur) or any((x - a) ** 2 + (z - b) ** 2 < .7 for a, b in isi): continue
            isi.append((x, z)); n += 1; idx = (g.randrange(NI) if bus == 'i' else NI + NW + g.randrange(len(BIASA))) if g.random() < .55 else NI + g.randrange(NW)
            diam = g.random() < .2; a = ry + g.gauss(0, rg); q = dict(x=x, z=z, a=a, v=0 if diam else .8 + .35 * g.random(), ph=g.random(), idx=idx)
            for i in range(FASE): O.pose_mesh(idx, 'WalkR', i / FASE)
            q['o'] = O.taruh(O.pose_mesh(idx, 'Idle' if diam else 'WalkR', int(q['ph'] * FASE) / FASE), x, -z, .02, a, (.9 if NI <= idx < NI + NW else .97) + .1 * g.random()); out.append(q)
    return out
class OrangSafar(Orang):
    """kemeja memakai warna busana, celananya warna sendiri"""
    def bahan(s, idx):
        baru = idx not in s.mats; out = super().bahan(idx)
        if baru and idx in GELAP:
            for k in ('leg', 'hip'):
                if k in out: b = out[k].node_tree.nodes['Principled BSDF']; [out[k].node_tree.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Base Color'].default_value = lin(GELAP[idx])
        return out
def dari_dunia(O, d, jalan, jalur):
    g = random.Random(5); out = []
    for q in json.load(open(f'{KERJA}/dunia/{d}/adegan.json'))['orang']:
        x, _, z = q['p']; duduk = q['pose'][3] > 1
        if not duduk and any(math.hypot(x - k[0], z - k[2]) < 1.4 for k in jalur): continue
        idx = NI + g.randrange(NW) if q['f'] else g.randrange(NI) if q['o'] == 'ihram' else g.randrange(NI + NW, len(LOOKS))
        O.taruh(O.pose_mesh(idx, 'Sit' if duduk else 'Idle', g.random()), x, -z, .05 if duduk else .02, q['ry'], (.92 if q['f'] else 1.0) * (1 if duduk else .97 + .06 * g.random()))
    if d == 'bus': O.taruh(O.pose_mesh(NI + NW, 'Sit', 0), -.75, -4.9, .05, 0)      # sopir
    for x, z, a in jalan:
        idx = g.randrange(NI + NW, len(LOOKS)) if g.random() < .5 else NI + g.randrange(NW); q = dict(x=x, z=z, a=a, v=.9 + .3 * g.random(), ph=g.random(), idx=idx)
        for i in range(FASE): O.pose_mesh(idx, 'WalkR', i / FASE)
        q['o'] = O.taruh(O.pose_mesh(idx, 'WalkR', int(q['ph'] * FASE) / FASE), x, -z, .02, a); out.append(q)
    return out
def warna_koper(D):
    """benda berwarna per buah (koper, mobil): di permainan warnanya milik tiap buah, jadi bahannya disalin per warna"""
    for i, o in enumerate(D.d['objs']):
        if 'ic' not in o: continue
        C = D.arr(o['ic']); salin = {}
        for ob, c in zip([b for b in D.col.objects if b.name.split('.')[0] == f'b{i}'], C):
            k = tuple(round(float(v), 3) for v in c)
            if min(k) > .95: continue
            for j, m in enumerate(ob.data.materials):
                if not m or not m.node_tree: continue
                if (k, m.name) not in salin:
                    n = m.copy(); b = n.node_tree.nodes.get('Principled BSDF'); s = b.inputs['Base Color']; x = n.node_tree.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
                    if s.is_linked: n.node_tree.links.new(s.links[0].from_socket, x.inputs[6])
                    else: x.inputs[6].default_value = s.default_value
                    x.inputs[7].default_value = (*k, 1); n.node_tree.links.new(x.outputs[2], s); salin[k, m.name] = n
                ob.material_slots[j].link = 'OBJECT'; ob.material_slots[j].material = salin[k, m.name]
def langkah(O, isi, t):
    for q in isi:
        if not q['v']: continue
        o = q['o']; s = q['v'] * t; o.location.x = q['x'] + math.sin(q['a']) * s; o.location.y = -(q['z'] + math.cos(q['a']) * s)
        me = O.pose_mesh(q['idx'], 'WalkR', int((q['ph'] + t * q['v'] * .95) % 1 * FASE) / FASE)
        if o.data != me: o.data = me

for n in PILIH:
    BINGKAI = 45 if n in RAPAT else 23
    d, so, la, L, p0, p1, t0, t1, lensa, ev, suhu, R = S[n]; T0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
    O = OrangSafar(f'{KERJA}/orang/manusia.blend'); tawaf = isi = None
    if R == 'tawaf':
        for i in range(len(LOOKS)):
            for q in range(FASE): O.pose_mesh(i, 'WalkR', q / FASE)
        tawaf = Tawaf(O, 900 if COBA else 3000, -4.9)
    else:
        isi = dari_dunia(O, d, R[1:], [p0, p1]) if R and R[0] == 'dunia' else rombongan(O, R, [p0, p1])
    D = Dunia(f'{KERJA}/dunia/{d}', sorot=so, lampu=la); warna_koper(D); papan_hilang()
    # bus melaju pelan: semua yang di luar jendela mundur, kendaraan lawan arah lebih cepat
    LUAR = [(o, o.location.copy(), 9 if D.d['objs'][int(o.name.split('.')[0][1:])]['n'] == 'kendaraan' else 5) for o in D.col.objects if int(o.name.split('.')[0][1:]) >= 9] if d == 'bus' else []
    for m in bpy.data.materials:      # hijau menyala penanda permainan diredam
        b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if b and not b.inputs['Base Color'].is_linked:
            c = b.inputs['Base Color'].default_value
            if c[1] > .4 and c[0] < .05 and c[2] < .2 and 'lampu' not in m.name: b.inputs['Base Color'].default_value = (.03, .11, .08, 1)
    for x, y, z, lb, w in LAMPU.get(n, ()):
        l = bpy.data.lights.new('lampu', 'AREA'); l.energy = w; l.size = lb; l.color = (1, .92, .8); o = bpy.data.objects.new('lampu', l); bpy.context.scene.collection.objects.link(o); o.location = f((x, y, z)); o.visible_camera = False; o.visible_glossy = False
    A.langit(*L[:3], debu=L[3]); k = A.Kamera(); u = 420 if COBA else 1024; A.setel(u, u, 6 if COBA else 8, ev=ev, suhu=suhu); print('siap', n, round(time.time() - T0), flush=True)
    os.makedirs(f'{KELUAR}/{n}', exist_ok=True)
    for i in (0, BINGKAI - 1) if COBA else range(BINGKAI):
        keluar = f'{KELUAR}/{n}/{i:02d}.jpg'
        if os.path.exists(keluar) and not COBA: continue
        t = halus(i / (BINGKAI - 1)); T1 = time.time(); p = tuple(a + (b - a) * t for a, b in zip(p0, p1)); ke = tuple(a + (b - a) * t for a, b in zip(t0, t1))
        if tawaf: tawaf.ke(i / (BINGKAI - 1) * LAMA, f(p))
        for o, at, v in LUAR: o.location.y = at.y + v * i / (BINGKAI - 1) * LAMA
        if not tawaf and i: langkah(O, isi, i / (BINGKAI - 1) * LAMA)
        k(f(p), f(ke), lensa); A.potret(keluar); print('R', n, i, round(time.time() - T1, 1), flush=True)

"""stil.py <S> <keluar> <nama...> [--kecil]: foto diam tiap tempat"""
import sys, time, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bpy, json, random
S, out = sys.argv[1:3]; kecil = '--kecil' in sys.argv; TG = '--tegak' in sys.argv; UK = ((360, 640) if TG else (640, 400)) if kecil else ((720, 1280) if TG else (1440, 900)); nama_ = [a for a in sys.argv[3:] if a[:2] != '--']
from dunia import *; from orang import *; import adegan as A
# dunia, sorot, lampu, langit(elev, rot, kuat, debu), kamera three, target three, lensa, ev, suhu
B = {
 'birali': ('birali', 0, .6, (15, 70, .15, 3), (-14, 2.6, 62), (4, 8.5, 0), 22, -.2, 8000),
 'masaa': ('masaa', .5, 1.4, (30, 60, .12, 2), (127.5, 2.7, 62.93), (118.5, 3.4, -59.7), 24, .1, 6300),
 'marwah': ('masaa', .5, 1.4, (30, 60, .12, 2), (124, 2.7, -168), (128, 3.2, -40), 24, .1, 6300),
 'nabawi': ('nabawi', 0, .8, (15, 250, .16, 3), (-52, 3.0, 176), (0, 15, 60), 22, 0, 7600),
 'nabawi2': ('nabawi', 0, .8, (15, 250, .16, 3), (-40, 30, 190), (28, 20, 20), 26, -.1, 7600),
 'arafah': ('arafah', 0, .6, (16, 250, .15, 3), (-62, 3.2, 66), (-122, 17, -30), 24, -.2, 7400),
 'mina': ('mina', 0, .6, (12, 80, .16, 3), (0, 7, 104), (0, 9, 0), 24, -.2, 7800),
}
# idtiba' (bahu kanan terbuka) hanya saat tawaf
for L_ in LOOKS: L_[0][:] = ['rida' if x == 'rida_idtiba' else x for x in L_[0]]
# ramai: (x0, x1, z0, z1, jumlah, arah ry, ragam arah)
R = {
 'birali': [(-40, 44, 6, 58, 170, math.pi, .5), (-30, 30, 8, 58, 60, 0, .6)],
 'masaa': [(111, 127, -150, 57, 620, math.pi, .1), (131.5, 141, -150, 50, 420, 0, .1)],
 'nabawi': [(-70, 40, 60, 168, 420, math.pi, .6), (-70, 40, 60, 168, 160, 0, .8)],
 'arafah': [(-150, -40, -14, 58, 420, math.pi, .9)],
 'mina': [(-34, 34, 0, 98, 330, math.pi, .25), (-34, 34, 0, 98, 120, 0, .4)],
}
R['nabawi2'] = R['nabawi']; R['marwah'] = [(112, 127, -160, 40, 520, 0, .1), (131.5, 141, -160, 40, 380, math.pi, .1)]
def papan_hilang():
    """papan nama melayang hanya untuk permainan, tidak untuk foto"""
    import numpy as np; hijau = {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or max(o.dimensions) > 40 or not o.data.materials: continue
        for m in o.data.materials:
            for nd in (m.node_tree.nodes if m and m.node_tree else ()):
                if nd.type == 'TEX_IMAGE' and nd.image:
                    im = nd.image
                    if im.name not in hijau:
                        w, h = im.size; x = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(x); x = x.reshape(-1, 4); d = np.median(x[:, :3], 0); hijau[im.name] = w > h * 1.4 and d[1] > d[0] * 1.5 and d[1] < .4 and d[1] >= d[2]
                    if hijau[im.name]: o.hide_render = True
def ramai(O, n, kam):
    g = random.Random(9); isi = []
    for x0, x1, z0, z1, jml, ry, rg in R.get(n, ()):
        for _ in range(jml * 6):
            if jml <= 0: break
            x, z = g.uniform(x0, x1), g.uniform(z0, z1)
            if math.hypot(x - kam[0], z - kam[2]) < 4.5 or any((x - a) ** 2 + (z - b) ** 2 < .7 for a, b in isi): continue
            isi.append((x, z)); jml -= 1; w = g.random(); idx = (NI + NW + g.randrange(2) if n[:6] == 'nabawi' else g.randrange(NI)) if w < .55 else NI + g.randrange(NW)
            diam = g.random() < {'arafah': .85, 'mina': .3}.get(n, .12); yield (O.pose_mesh(idx, 'Idle' if diam else 'WalkR', g.randrange(12) / 12), dict(p=[x, .02, z], ry=ry + g.gauss(0, rg), h=(.9 if idx in range(NI, NI + NW) else .97) + .1 * g.random()))
# pandangan khusus layar HP: kamera, target, lensa
TEGAK = {'birali': ((-6, 2.6, 60), (9, 11, 0), 24), 'masaa': ((122, 2.4, 60), (120, 5, -59), 24), 'marwah': ((123, 2.4, -165), (122, 5, -40), 24), 'nabawi2': ((-6, 30, 180), (22, 24, 20), 30), 'arafah': ((-70, 3.2, 62), (-122, 22, -30), 26)}
for n in nama_:
    if TG and n in TEGAK: q = list(B[n]); q[4:7] = TEGAK[n]; B[n] = tuple(q)
    d, so, la, L, p, t, lensa, ev, suhu = B[n]; bpy.ops.wm.read_factory_settings(use_empty=True)
    O = Orang(f'{S}/orang/manusia.blend'); o = json.load(open(f'{S}/dunia/{d}/adegan.json'))['orang']; o = o.get('people', o) if isinstance(o, dict) else o; g = random.Random(5); taruh = []
    for q in o:
        idx = NI + g.randrange(NW) if q.get('f') else (NI + NW + g.randrange(len(BIASA)) if n == 'nabawi' else g.randrange(NI)); klip = 'WalkR' if (q.get('sw') or 0) > .05 else 'Idle'
        taruh.append((O.pose_mesh(idx, klip, g.randrange(12) / 12), q))
    if n in R: taruh = list(ramai(O, n, B[n][4]))
    Dunia(f'{S}/dunia/{d}', sorot=so, lampu=la)
    papan_hilang()
    for me, q in taruh: O.taruh(me, q['p'][0], -q['p'][2], q['p'][1], q['ry'], q.get('h') or 1)
    A.langit(*L[:3], debu=L[3]); k = A.Kamera(); A.setel(*UK, 10 if kecil else 14, ev=ev, suhu=suhu)
    f = lambda v: (v[0], -v[2], v[1]); T0 = time.time(); k(f(p), f(t), lensa); A.potret(f'{out}/{n}.jpg'); print('R', n, time.time() - T0, flush=True)

# Interior Masjidil Haram: modul berulang ruang salat dan Mas'a, dengan cahaya statis yang di-bake.
#
#   python tools/blender/build_interior_haram.py <folder keluaran> [--rhino <folder json>] [--cepat]      (modul bpy, Pillow, numpy)
# lalu salin interior_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/interior_haram.glb
#
# Bentuk parametrik (NURBS: lengkungan riwaq bentang 9 m dan 5 m, lengkungan lantai atas sayap, lengkung lorong, kapital, plafon 9 m dan 5 m, sisi dalam
# kubah, lampu gantung) berasal dari Grasshopper:
# tools/rhino/interior.py menulis tools/rhino/out/interior_<modul>.json, dan berkas ini merapikannya menjadi mesh tiga tingkat detail.
# Benda sederhana (karpet saf, sekat, pagar kaca, tonggak jalur, rangka papan gantung) dibuat di sini. Nama simpul di GLB berawalan ih_.
# Cahaya: lampu dan panel plafon dihitung Cycles dalam susunan 3 x 3 petak, lalu disimpan sebagai warna titik (COLOR_0) tiap modul dan
# dikalikan ke tekstur lantai. Di permainan tidak ada lampu atau bayangan realtime untuk benda-benda ini.
# Sumbu modul: x sepanjang dinding (tengah modul di 0), y ke atas, z tegak lurus dinding. Ukuran dan warna: docs/UKURAN.md.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import Vector, kdtree
from asetlib import Atlas, Mesh, V, pbr, save_set, side_frame, to_object, tris, world_frame, noise
from PIL import Image

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True)
RH = os.path.abspath(ARG[ARG.index('--rhino') + 1]) if '--rhino' in ARG else os.path.join(HERE, '../rhino/out')
CEPAT = '--cepat' in ARG
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
ORN = json.load(open(os.path.join(HERE, '../rhino/ornamen.json'), encoding='utf8'))
# ukuran modul dari Rhino (tools/rhino/interior.json), dipakai untuk susunan bake
PARAM = json.load(open(os.path.join(HERE, '../rhino/interior.json'), encoding='utf8'))['modul']
BAY, H = 9.0, 9.2

# ---------------------------------------------------------------- atlas
GD, GM, GL = (142, 102, 34), (222, 174, 74), (250, 222, 140); LG = 150
PUTIH, KREM, SAGE, ABU = (243, 240, 232), (236, 229, 212), (205, 214, 196), (176, 178, 182)
HIJAU_K, HIJAU_T, HIJAU_M = (30, 106, 76), (22, 84, 60), (66, 150, 112)       # karpet: dasar, gelap, motif
A = Atlas(1024)
A.region('muka', 0, 0, 512, 176); A.region('batu', 0, 184, 512, 48); A.region('pita', 0, 240, 512, 48)
A.region('panel', 0, 296, 256, 256); A.region('kisi', 264, 296, 248, 248); A.region('kayu', 784, 128, 120, 120)
A.region('zigzag', 520, 0, 256, 44); A.region('ceruk', 520, 52, 256, 56); A.region('dudukan', 520, 116, 256, 100); A.region('pilaster', 520, 260, 104, 400)
for i, n in enumerate(('emas', 'putih', 'hijau', 'abu', 'gelap', 'bingkai', 'merah', 'logam')): A.region(n, 950, i * 60, 52, 52)


def fill(n, col, h, r, m, A_=None): a = A_ or A; a.poly(a.pen(n)([(-.004, -.004), (1.004, -.004), (1.004, 1.004), (-.004, 1.004)]), col, h, r, m)


def px(n, pts):
    _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])


def star(n, x, y, r, w, col=GM, h=215, m=LG, k=.54, pts=8, solid=False, rough=90):
    p = px(n, [(x + math.cos(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k), y + math.sin(i * math.pi / pts - math.pi / 2) * (r if i % 2 == 0 else r * k)) for i in range(pts * 2 + 1)])
    if solid: A.poly(p, col, h, rough, m)
    else: A.line(p + [p[1]], w, col, h, rough, m)


def lancip(r, y0, y1, n):
    left = [(-r * math.cos(i / n * math.pi / 2) ** .92, y0 + (y1 - y0) * (.86 * math.sin(i / n * math.pi / 2) + .14 * (i / n) ** 2.2)) for i in range(n + 1)]
    return left + [(-x, y) for x, y in reversed(left[:-1])]


for n, c, h, r, m in (('emas', GM, 128, 75, LG), ('putih', PUTIH, 128, 80, 0), ('hijau', (16, 74, 62), 128, 110, 0), ('abu', ABU, 128, 100, 0), ('gelap', (70, 74, 84), 128, 100, 0),
                      ('bingkai', (232, 222, 196), 128, 120, 0), ('merah', (126, 58, 44), 128, 120, 0), ('logam', (196, 198, 202), 128, 60, 210)): fill(n, c, h, r, m)

# muka di atas lengkungan: ukiran sulur dangkal berwarna hijau pucat di atas batu krem, bingkai persegi, dan dua medali emas polos
# (medali aslinya berisi tulisan; di sini bintang segi delapan, tanpa tulisan)
fill('muka', KREM, 150, 110, 0)
for j in range(4):
    for i in range(10):
        x, y = 26 + i * 51.2, 22 + j * 44
        star('muka', x, y, 19, 2.4, SAGE, 95, 0, rough=120); star('muka', x + 25.6, y + 22, 10, 2.0, (214, 220, 204), 105, 0, .5, 4, rough=120)
for a, b in (((6, 6), (506, 6)), ((6, 6), (6, 176)), ((506, 6), (506, 176))): A.line(px('muka', [a, b]), 5, PUTIH, 215, 90, 0); A.line(px('muka', [a, b]), 1.6, GM, 200, 80, LG)
for x in (92, 420):
    p = px('muka', [(x + math.cos(t) * 30, 52 + math.sin(t) * 30) for t in np.linspace(0, 2 * math.pi, 41)])
    A.poly(p, (228, 218, 194), 190, 100, 0); A.line(p, 6, GD, 170, 100, LG); A.line(p, 3, GL, 225, 75, LG)
    star('muka', x, 52, 22, 3); star('muka', x, 52, 9, 1, GM, 220, LG, solid=True)

fill('batu', PUTIH, 150, 100, 0)
for i in range(16):
    x = i * 32; A.poly(px('batu', [(x, 0), (x + 32, 0), (x + 32, 48), (x, 48)]), (214, 207, 192) if i % 2 else (246, 242, 233), 150, 100, 0)
    A.line(px('batu', [(x, 0), (x, 48)]), 2, (150, 142, 126), 40, 160, 0)
A.line(px('batu', [(0, 3), (512, 3)]), 5, GM, 215, 80, LG)

fill('pita', GM, 120, 95, LG)
for y in (3, 45): A.line(px('pita', [(-2, y), (514, y)]), 4, GL, 215, 70, LG)
for i in range(22):
    x = i * 24
    A.line(px('pita', [(x + t, 24 + math.sin(t / 24 * math.pi) * (11 if i % 2 else -11)) for t in range(0, 25, 2)]), 3, GL, 210, 75, LG)
    A.line(px('pita', [(x + t, 24 - math.sin(t / 24 * math.pi) * (11 if i % 2 else -11)) for t in range(0, 25, 2)]), 3, GD, 60, 110, LG)

# kepala tiang: ukiran batu putih tanpa emas (foto haram-05): pita zigzag, deret ceruk untuk jarak menengah, panel dudukan, dan panel pilaster bersulur
BT, BG, BD = (240, 236, 226), (206, 200, 186), (170, 164, 150)
fill('zigzag', BT, 170, 90, 0)
for y in (3, 41): A.line(px('zigzag', [(-2, y), (258, y)]), 4, BT, 215, 85, 0)
for i in range(16):
    x = i * 16
    A.poly(px('zigzag', [(x + 1.5, 36), (x + 8, 10), (x + 14.5, 36)]), BG, 70, 120, 0); A.line(px('zigzag', [(x + 4.5, 34), (x + 8, 19), (x + 11.5, 34)]), 1.6, BT, 190, 90, 0)
fill('ceruk', BT, 200, 90, 0)
for i in range(4):
    x = 32 + i * 64; q = [(x - 20, 56), (x - 20, 28), (x - 13, 16), (x, 7), (x + 13, 16), (x + 20, 28), (x + 20, 56)]
    A.poly(px('ceruk', q), BG, 60, 130, 0); A.line(px('ceruk', q), 2, BD, 110, 110, 0)
fill('dudukan', BT, 190, 90, 0)
A.line(px('dudukan', [(6, 6), (250, 6), (250, 94), (6, 94), (6, 6)]), 3, BD, 90, 120, 0)
for x in (66, 190):                                           # dua ceruk lancip berlapis di tiap sisi, sulur di antaranya
    for w, y1, c, h in ((44, 14, BG, 120), (33, 25, BT, 190), (24, 36, BG, 60)): A.poly(px('dudukan', [(x + a, 92 - b) for a, b in [(-w, 0)] + [(-w * math.cos(t) ** .92, 36 + (56 - y1 + 0) * math.sin(t)) for t in np.linspace(0, math.pi / 2, 9)] + [(w * math.cos(t) ** .92, 36 + (56 - y1) * math.sin(t)) for t in np.linspace(math.pi / 2, 0, 9)] + [(w, 0)]]), c, h, 110, 0)
for x, r in ((128, 13), (11, 9), (245, 9)): star('dudukan', x, 50, r, 2, BD, 90, 0, .5, 4)
fill('pilaster', BT, 190, 90, 0)
A.line(px('pilaster', [(7, 7), (97, 7), (97, 393), (7, 393), (7, 7)]), 4, BD, 80, 120, 0); A.line(px('pilaster', [(15, 15), (89, 15), (89, 385), (15, 385), (15, 15)]), 2, BD, 110, 120, 0)
for k in range(9):                                            # sulur berpilin simetris di sepanjang panel
    y = 38 + k * 41
    for sx in (-1, 1):
        A.line(px('pilaster', [(52 + sx * (4 + 24 * math.sin(t)), y + 20 - 40 * t / math.pi) for t in np.linspace(0, math.pi, 13)]), 3, BG, 90, 120, 0)
        A.line(px('pilaster', [(52 + sx * (17 + math.cos(t) * (1.5 + t * .9)), y + math.sin(t) * (1.5 + t * .9)) for t in np.linspace(0, 4.4 * math.pi / 2, 17)]), 2, BD, 80, 120, 0)
    star('pilaster', 52, y + 20.5, 6, 1, BG, 90, 0, .5, 4, solid=True)

# panel plafon: kaca susu berpendar dalam kisi kayu, dengan tepi merah bata
fill('panel', (255, 246, 214), 128, 140, 0)
A.line(px('panel', [(0, 0), (256, 0), (256, 256), (0, 256), (0, 0)]), 26, (126, 58, 44), 200, 130, 0); A.line(px('panel', [(15, 15), (241, 15), (241, 241), (15, 241), (15, 15)]), 5, GM, 215, 80, LG)
for i in range(1, 6):
    t = 15 + i * 37.7
    for q in ([(t, 15), (t, 241)], [(15, t), (241, t)]): A.line(px('panel', q), 3.4, (176, 140, 84), 190, 110, 0)
star('panel', 128, 128, 44, 3.2, (198, 160, 96), 190, 0)

# kisi sekat area salat wanita: anyaman girih kayu
fill('kisi', (96, 70, 44), 40, 170, 0)
for i in range(5):
    for j in range(5):
        for g in ORN['girih']: A.line(px('kisi', [((i + a) * 62 - 31, (j + b) * 62 - 31) for a, b in g]), 4.2, (176, 134, 84), 200, 140, 0)
A.line(px('kisi', [(0, 0), (248, 0), (248, 248), (0, 248), (0, 0)]), 16, (150, 112, 68), 220, 130, 0)
fill('kayu', (150, 112, 68), 128, 130, 0)
for i in range(10): A.line(px('kayu', [(0, 6 + i * 12), (120, 8 + i * 12)]), 1.2, (126, 92, 54), 90, 150, 0)

# karpet hijau: tekstur sendiri yang berulang, satu petak 1,5 x 1,4 m = dua tempat salat; tepi depan (baris atas gambar) bergaris terang
# sebagai penanda saf, relung lancip polos di tiap tempat. Tanpa tulisan.
K = Atlas(256); K.region('karpet', 0, 0, 256, 256); pk = lambda pts: K.pen('karpet')([(a / 256, b / 300) for a, b in pts])
fill('karpet', HIJAU_K, 128, 235, 0, K); rng = np.random.default_rng(3)
for _ in range(900):
    x, y = rng.uniform(0, 256), rng.uniform(0, 300); K.line(pk([(x, y), (x + rng.uniform(-3, 3), y + rng.uniform(2, 7))]), .8, HIJAU_T if rng.random() < .5 else (36, 118, 86), 128, 235, 0)
K.poly(pk([(0, 0), (256, 0), (256, 16), (0, 16)]), (226, 214, 170), 150, 225, 0); K.line(pk([(0, 24), (256, 24)]), 3, (196, 170, 96), 150, 225, 0)
for k in range(2):
    cx = 64 + k * 128; q = [(cx + a, 286 - b) for a, b in [(-46, 0)] + lancip(46, 150, 236, 10) + [(46, 0)]]
    K.line(pk(q + [q[0]]), 5, HIJAU_M, 150, 225, 0); q2 = [(cx + a, 280 - b) for a, b in [(-36, 0)] + lancip(36, 140, 212, 10) + [(36, 0)]]; K.line(pk(q2 + [q2[0]]), 2, (196, 170, 96), 150, 225, 0)
    p8 = [(cx + math.cos(i * math.pi / 8 - math.pi / 2) * (15 if i % 2 == 0 else 8), 190 + math.sin(i * math.pi / 8 - math.pi / 2) * (15 if i % 2 == 0 else 8)) for i in range(17)]
    K.line(pk(p8), 2, (196, 170, 96), 150, 225, 0)
    K.line(pk([(k * 128, 30), (k * 128, 300)]), 2, HIJAU_T, 110, 235, 0)
karpet_tex = K.bake(OUT, 'karpet_interior', 1.2)
atlas = A.bake(OUT, 'atlas_interior', 2.0)

# lantai satu petak 9 x 9 m: ubin 1,5 m selang-seling krem kekuningan dan putih berurat, pita hijau kelabu di sepanjang deret tiang,
# bintang segi delapan di tengah. Warna mengikuti foto rujukan (referensi/interior/SUMBER.md); susunannya perkiraan.
N = 512; yy, xx = np.mgrid[0:N, 0:N] / N
u, v = xx * 6, yy * 6; cek = (np.floor(u).astype(int) + np.floor(v).astype(int)) % 2
cl = noise(N, 6, 1) * .5 + noise(N, 13, 2) * .3 + noise(N, 29, 3) * .2
vein = np.exp(-(np.abs(noise(N, 5, 4) + .35 * noise(N, 17, 5) - .68) / .014) ** 2) * noise(N, 4, 6)
krem = np.array([228, 208, 150.]); putih = np.array([238, 237, 231.]); pita = np.array([104, 120, 112.])
col = np.where(cek[..., None] == 1, krem + (cl[..., None] - .5) * 20, putih + (cl[..., None] - .5) * 12 - vein[..., None] * np.array([46, 40, 34.]))
seam = np.clip(1 - np.minimum(np.minimum(u % 1, 1 - u % 1), np.minimum(v % 1, 1 - v % 1)) * (N / 6) / 1.4, 0, 1)
tepi = np.minimum(np.minimum(xx, 1 - xx), np.minimum(yy, 1 - yy)) * BAY            # jarak ke garis tiang (m)
band = (tepi < .32); garis = (tepi >= .32) & (tepi < .40)
col[band] = pita + (cl[band][..., None] - .5) * 26 - vein[band][..., None] * 30; col[garis] = (196, 170, 96)
dx, dz = np.abs(xx - .5) * BAY, np.abs(yy - .5) * BAY; kotak = np.maximum(dx, dz); intan = (dx + dz) / math.sqrt(2)
bintang = np.minimum(kotak, intan) < 1.05; dalam = np.maximum(kotak, intan) < .80; pusat = np.hypot(dx, dz) < .34
col[bintang] = pita + (cl[bintang][..., None] - .5) * 20; col[dalam] = krem + (cl[dalam][..., None] - .5) * 18; col[pusat] = (150, 96, 70)
tep = (np.abs(np.minimum(kotak, intan) - 1.05) < .035); col[tep] = (196, 170, 96)
col -= seam[..., None] * 58
rough_l = 46 + cl * 26 + seam * 110
LANTAI = dict(col=col, h=-seam * .5, rough=rough_l)

M = {'marmer': pbr('marmer', color=(.90, .88, .83), rough=.34), 'ornamen': pbr('ornamen', atlas), 'cahaya': pbr('cahaya', color=(1, .92, .70), rough=.5, emit=(1, .62, .18)),
     'panel': pbr('panel', atlas, emit=(1, .86, .56)), 'karpet': pbr('karpet', karpet_tex), 'kaca': pbr('kaca', color=(.78, .90, .92), rough=.08, alpha=.24)}
uv = A.uv; EMAS, PTH, HJ, AB, LGM, KY = uv('emas'), uv('putih'), uv('hijau'), uv('abu'), uv('logam'), uv('kayu')
O = V(0, 0, 0); NZ = V(0, 0, 1); ONE = (0, 0, 1, 1)


def mid(r): return ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)


def dari_rhino(modul, lod):
    """modul dari tools/rhino/out/interior_<modul>.json: seperempat modul berupa kisi titik permukaan NURBS, dicerminkan ke empat arah"""
    J = json.load(open(os.path.join(RH, f'interior_{modul}.json'), encoding='utf8')); m = Mesh()
    for q in J['lod'][lod]:
        nu, nv = len(q['us']), len(q['vs']); P = [V(*(c / 1e4 for c in q['p'][i:i + 3])) for i in range(0, len(q['p']), 3)]; K = q.get('k'); R = uv(q['uv']) if q['uv'] else ONE
        bahan = 'panel' if q['uv'] == 'panel' else q['b']
        for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            T = [V(c.x * sx, c.y, c.z * sz) for c in P]
            def st(i, j):
                c = T[j * nu + i]; mode = q.get('m', 'p')
                if mode == 'xy': a, b = (c.x - K[0]) / (K[1] - K[0]), (c.y - K[2]) / (K[3] - K[2])
                elif mode == 'xz': a, b = (c.x - K[0]) / (K[1] - K[0]), (c.z - K[2]) / (K[3] - K[2])
                elif mode == 'xv': a, b = (c.x - K[0]) / (K[1] - K[0]), q['vs'][j]
                elif mode == 'uk': a, b = K[0] + (K[1] - K[0]) * q['us'][i], q['vs'][j]
                elif mode == 'us': a, b = .5 + sx * (1 - q['us'][i]) / 2, q['vs'][j]
                else: return mid(R)
                return R[0] + min(1, max(0, a)) * (R[2] - R[0]), R[1] + min(1, max(0, b)) * (R[3] - R[1])
            F = [[(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)] for j in range(nv - 1) for i in range(nu - 1)]; Nn = V(0, 0, 0); cen = V(0, 0, 0)
            for f in F:
                a, b, c, d = (T[j * nu + i] for i, j in f); Nn += (c - a).cross(d - b); cen += (a + b + c + d) / 4
            if q['a'][0] == 'r': A2 = cen / max(1, len(F)) - V(q['a'][1] * sx, 0, q['a'][2] * sz); A2.y = 0     # benda putar: muka menghadap menjauhi sumbunya
            else: A2 = V(q['a'][0] * sx, q['a'][1], q['a'][2] * sz)
            for f in F: g = f if Nn.dot(A2) > 0 else f[::-1]; m.quad(bahan, [T[j * nu + i].copy() for i, j in g], [st(i, j) for i, j in g])
    return m


# ---------------------------------------------------------------- benda sederhana (dibuat di Blender)
def karpet():
    """satu petak karpet saf 1,5 x 1,4 m (dua tempat salat); tepi bergaris di sisi -z. Permainan memakai bahannya pada pita karpet melengkung"""
    m = Mesh(); y = .02
    m.quad('karpet', [V(-.75, y, .7), V(.75, y, .7), V(.75, y, -.7), V(-.75, y, -.7)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    return m


def sekat():
    """sekat kisi kayu 2,4 x 1,65 m untuk area salat wanita: dua muka berkisi, bingkai, dan dua kaki"""
    m = Mesh(); w, h, t = 2.4, 1.65, .035
    for s in (1, -1):
        F = side_frame(NZ * s, 0); m.box('ornamen', F, -w / 2 + .06, w / 2 - .06, .16, h - .06, 0, t, uv('kisi'), KY)
    F = world_frame()
    for x in (-w / 2 + .03, w / 2 - .03): m.box('ornamen', F, x - .04, x + .04, -.05, .05, 0, h, KY)
    m.box('ornamen', F, -w / 2, w / 2, -.05, .05, h - .07, h, KY, back=True); m.box('ornamen', F, -w / 2, w / 2, -.045, .045, .10, .17, KY, back=True)
    for x in (-w / 2 + .03, w / 2 - .03): m.box('ornamen', F, x - .06, x + .06, -.26, .26, 0, .06, KY)
    return m


def kaca():
    """pagar kaca 2,0 x 1,25 m (di depan batu Safa dan Marwah): kaca bening, dua tiang baja, rel atas"""
    m = Mesh(); w, h = 2.0, 1.25; F = world_frame()
    for s in (1, -1):
        G = side_frame(NZ * s, 0); m.quad('kaca', [G(-w / 2 + .05, .08, .006), G(w / 2 - .05, .08, .006), G(w / 2 - .05, h - .05, .006), G(-w / 2 + .05, h - .05, .006)])
    for x in (-w / 2, w / 2): m.box('ornamen', F, x - .035, x + .035, -.035, .035, 0, h, LGM)
    m.box('ornamen', F, -w / 2, w / 2, -.03, .03, h - .05, h, LGM, back=True); m.box('ornamen', F, -w / 2, w / 2, -.05, .05, 0, .08, LGM)
    return m


def tonggak():
    """tonggak pembatas jalur kursi roda setinggi 0,95 m: tapak, tiang baja, dan kepala berpita hijau"""
    m = Mesh()
    m.lathe('ornamen', [(.15, 0), (.15, .03), (.05, .06), (.045, .74)], 8, O, LGM)
    m.lathe('ornamen', [(.06, .74), (.06, .88)], 8, O, HJ)
    m.lathe('ornamen', [(.06, .88), (.055, .93), (.0001, .95)], 8, O, LGM)
    return m


def papan_gantung():
    """rangka papan arah gantung 3,6 x 1,0 m: kotak hijau dan dua batang gantung sampai plafon, 4,7 m di atas tepi bawah papan (tulisannya dipasang permainan)"""
    m = Mesh(); F = world_frame()
    m.box('ornamen', F, -1.8, 1.8, -.06, .06, 0, 1.0, HJ, back=True)
    for x in (-1.4, 1.4): m.box('ornamen', F, x - .025, x + .025, -.025, .025, 1.0, 4.7, LGM)
    for s in (1, -1):
        G = side_frame(NZ * s, .06)
        for a, b in (((-1.8, 0), (1.8, .04)), ((-1.8, .96), (1.8, 1.0))): m.box('ornamen', G, a[0], b[0], a[1], b[1], 0, .012, EMAS)
    return m


def lantai_petak():
    """satu petak lantai 9 x 9 m (hanya pembawa tekstur lantai yang sudah berisi cahaya; permainan memakai teksturnya pada lantai ruang salat)"""
    m = Mesh(); a = BAY / 2
    m.quad('lantai', [V(-a, 0, a), V(a, 0, a), V(a, 0, -a), V(-a, 0, -a)], [(0, 0), (1, 0), (1, 1), (0, 1)])
    return m


RHINO = ('riwaq', 'riwaq5', 'riwaq5a', 'lorong', 'kapital', 'plafon', 'plafon5', 'kubah', 'lampu')
POLOS = {'karpet': karpet, 'lantai': lantai_petak}
# benda kecil tanpa tingkat detail: bentuk yang sama dipakai di tiga tingkat, supaya bisa ditata dan disaring jaraknya seperti modul lain
KECIL = {'sekat': sekat, 'kaca': kaca, 'tonggak': tonggak, 'papan': papan_gantung}

# ---------------------------------------------------------------- cahaya di-bake
lantai0 = save_set(OUT, 'lantai_interior', LANTAI['col'], LANTAI['h'], LANTAI['rough'], np.zeros((N, N)), 1.2, wrap=True)
M['lantai'] = pbr('lantai', lantai0)
objs = {f'{n}_lod{i}': to_object(f'{n}_lod{i}', dari_rhino(n, i), M) for n in RHINO for i in range(3)}
objs.update({n: to_object(n, f(), M) for n, f in POLOS.items()})
for n, f in KECIL.items():
    o = to_object(f'{n}_lod0', f(), M); objs[f'{n}_lod0'] = o
    for i in (1, 2): c = bpy.data.objects.new(f'{n}_lod{i}', o.data); sc_ = bpy.context.scene.collection.objects.link(c); objs[f'{n}_lod{i}'] = c
for o in objs.values():
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; o.data.color_attributes.render_color_index = 0
    for d in a.data: d.color = (1, 1, 1, 1)

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24 if CEPAT else 96; sc.cycles.use_denoising = False
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.9, .95, 1, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .12
temp = []


def salin(nama, x, z, ry=0.0, y=0.0):
    """salinan sementara sebuah modul di titik permainan (x, y, z) untuk susunan bake"""
    o = bpy.data.objects.new('t_' + nama, objs[nama].data); sc.collection.objects.link(o); o.location = (x, -z, y); o.rotation_euler = (0, 0, ry); temp.append(o); return o


def kotak_sementara(x0, x1, y0, y1, z0, z1, mat, flip=False):
    m = Mesh(); F = world_frame(); m.box(mat, F, x0, x1, -z1, -z0, y0, y1, ONE, back=True); o = to_object('t_kotak', m, M); temp.append(o)
    if flip:
        for p in o.data.polygons: p.flip()
    return o


def lampu_titik(x, y, z, watt, r=.25):
    L = bpy.data.lights.new('l', 'POINT'); L.energy = watt; L.shadow_soft_size = r; L.color = (1, .86, .62); o = bpy.data.objects.new('l', L); sc.collection.objects.link(o); o.location = (x, -z, y); temp.append(o)


def bake_titik(o):
    for q in bpy.data.objects: q.select_set(False)
    o.hide_render = False; o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    return np.array([d.color[:3] for d in o.data.color_attributes['Col'].data])


def simpan_warna(o, c, lo=.5):
    """terang relatif tiap titik: persentil ke-92 menjadi 1, batas bawah `lo` supaya gaya batu di permainan tetap mengenali warnanya"""
    lum = c @ np.array([.3, .59, .11]); k = np.percentile(lum, 92) or 1; f = np.clip(lum / k, lo, 1) ** .8
    for d, g in zip(o.data.color_attributes['Col'].data, f): d.color = (g, g * .985, g * .95, 1)
    return f


# susunan ruang salat (gambar pratinjau modul bentang 9 m; di permainan modulnya diregangkan ke jarak tiang): tiang di kisi 9 m, lengkungan ke dua arah, kapital, plafon berpanel, lantai, lampu di tengah petak
GRID = range(-2, 4)
for i in GRID:
    for j in GRID:
        x, z = i * BAY, j * BAY
        c = bpy.data.objects.new('t_col', None)
        m = Mesh(); m.lathe('marmer', [(.9, 0), (.84, .85), (.57, 1.0), (.5, H)], 12, V(x, 0, z), ONE); temp.append(to_object('t_tiang', m, M))
        if (i, j) != (0, 0): salin('kapital_lod0', x, z)
        if i < 3 and (i, j) != (0, 0): salin('riwaq_lod0', x + BAY / 2, z)
        if j < 3: salin('riwaq_lod0', x, z + BAY / 2, math.pi / 2)
        if i < 3 and j < 3:
            if (i, j) != (0, 0): salin('plafon_lod0', x + BAY / 2, z + BAY / 2)
            lampu_titik(x + BAY / 2, 7.0, z + BAY / 2, 2600 if (i + j) % 2 == 0 else 900)
kotak_sementara(-30, 40, -.5, 0, -30, 40, 'lantai'); kotak_sementara(-30, 40, H, H + .3, -30, 40, 'marmer')
B = {n: objs[n] for n in ('riwaq_lod0', 'kapital_lod0', 'plafon_lod0')}
B['riwaq_lod0'].location = (BAY / 2, 0, 0); B['plafon_lod0'].location = (BAY / 2, -BAY / 2, 0)
for n in list(objs):
    if n not in B: objs[n].hide_render = True
warna = {n: simpan_warna(o, bake_titik(o)) for n, o in B.items()}
# lantai: terang dihitung pada satu petak, lalu dikalikan ke tekstur lantai
lp = objs['lantai']; lp.hide_render = False; lp.location = (BAY / 2, -BAY / 2, .002)
img = bpy.data.images.new('bake_lantai', 128, 128, float_buffer=True); nt = M['lantai'].node_tree; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img; nt.nodes.active = tn
for q in bpy.data.objects: q.select_set(False)
lp.select_set(True); bpy.context.view_layer.objects.active = lp; sc.render.bake.margin = 2
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='IMAGE_TEXTURES')
L = np.array(img.pixels[:]).reshape(128, 128, 4)[::-1, :, :3] @ np.array([.3, .59, .11]); nt.nodes.remove(tn)
L = (L + L[::-1] + L[:, ::-1] + L[::-1, ::-1] + L.T + L.T[::-1] + L.T[:, ::-1] + L.T[::-1, ::-1]) / 8      # petaknya simetris; rata-rata menghapus derau
L = np.clip(L / np.percentile(L, 97), .52, 1.06) ** .75
Lb = np.asarray(Image.fromarray((L * 200).astype('uint8')).resize((N, N), Image.BICUBIC), float) / 200
lantai = save_set(OUT, 'lantai_interior', LANTAI['col'] * Lb[..., None], LANTAI['h'], LANTAI['rough'], np.zeros((N, N)), 1.2, wrap=True)
for im in bpy.data.images:
    if im.filepath and 'lantai_interior' in im.filepath: im.reload()
for o in temp: bpy.data.objects.remove(o)
temp.clear()
for o in B.values(): o.location = (0, 0, 0)
lp.location = (0, 0, 0)

# susunan sayap Raja Fahd: tiang di kisi 5 m, lengkungan bentang 5 m ke dua arah, plafon berpanel 5 m, lampu di tengah petak
BAY5 = 5.0
for i in range(-3, 5):
    for j in range(-3, 5):
        x, z = i * BAY5, j * BAY5
        m = Mesh(); m.lathe('marmer', [(.9, 0), (.84, .85), (.57, 1.0), (.5, H)], 12, V(x, 0, z), ONE); temp.append(to_object('t_tiang', m, M))
        salin('kapital_lod0', x, z)
        if i < 4 and (i, j) != (0, 0): salin('riwaq5_lod0', x + BAY5 / 2, z)
        if j < 4: salin('riwaq5_lod0', x, z + BAY5 / 2, math.pi / 2)
        if i < 4 and j < 4:
            if (i, j) != (0, 0): salin('plafon5_lod0', x + BAY5 / 2, z + BAY5 / 2)
            lampu_titik(x + BAY5 / 2, 7.0, z + BAY5 / 2, 800 if (i + j) % 2 == 0 else 280)
kotak_sementara(-25, 30, -.5, 0, -25, 30, 'lantai'); kotak_sementara(-25, 30, H, H + .3, -25, 30, 'marmer')
B5 = {n: objs[n] for n in ('riwaq5_lod0', 'plafon5_lod0')}
B5['riwaq5_lod0'].location = (BAY5 / 2, 0, 0); B5['plafon5_lod0'].location = (BAY5 / 2, -BAY5 / 2, 0)
for o in B.values(): o.hide_render = True
warna.update({n: simpan_warna(o, bake_titik(o)) for n, o in B5.items()})
for o in temp: bpy.data.objects.remove(o)
temp.clear()
for o in B5.values(): o.location = (0, 0, 0); o.hide_render = True
for o in B.values(): o.hide_render = False

# lantai atas sayap Raja Fahd: kisi 5 m yang sama, ruangnya lebih tinggi (HA), lengkungan `riwaq5a`, kapital dan plafon digeser ke atas
HA = PARAM['riwaq5a']['tinggi']; NAIK = PARAM['riwaq5a']['awal'] - PARAM['kapital']['awal']
for i in range(-3, 5):
    for j in range(-3, 5):
        x, z = i * BAY5, j * BAY5
        m = Mesh(); m.lathe('marmer', [(.86, 0), (.8, .85), (.52, 1.0), (.48, HA)], 12, V(x, 0, z), ONE); temp.append(to_object('t_tiang', m, M))
        salin('kapital_lod0', x, z, y=NAIK)
        if i < 4 and (i, j) != (0, 0): salin('riwaq5a_lod0', x + BAY5 / 2, z)
        if j < 4: salin('riwaq5a_lod0', x, z + BAY5 / 2, math.pi / 2)
        if i < 4 and j < 4:
            salin('plafon5_lod0', x + BAY5 / 2, z + BAY5 / 2, y=HA - H)
            lampu_titik(x + BAY5 / 2, HA - 2.2, z + BAY5 / 2, 900 if (i + j) % 2 == 0 else 320)
kotak_sementara(-25, 30, -.5, 0, -25, 30, 'lantai'); kotak_sementara(-25, 30, HA, HA + .3, -25, 30, 'marmer')
o = objs['riwaq5a_lod0']; o.location = (BAY5 / 2, 0, 0)
for q in objs.values(): q.hide_render = True
warna['riwaq5a_lod0'] = simpan_warna(o, bake_titik(o))
for q in temp: bpy.data.objects.remove(q)
temp.clear(); o.location = (0, 0, 0)

# sisi dalam kubah: berdiri di tepi bukaan plafon lantai atas (y = 0 di sini). Cahaya masuk dari jendela tambur (langit) dan dari ruang di bawahnya
KB = PARAM['kubah']; wk = KB['bentang'] / 2; rk = wk - KB['sayap']
kotak_sementara(-30, 30, -HA - .5, -HA, -30, 30, 'lantai')
m = Mesh(); F = world_frame()
for x0, x1, z0, z1 in ((-30, -wk, -30, 30), (wk, 30, -30, 30), (-wk, wk, -30, -wk), (-wk, wk, wk, 30)): m.box('marmer', F, x0, x1, -z1, -z0, 0, .3, ONE, back=True)
temp.append(to_object('t_plafon', m, M))
for k in range(8):
    a = math.pi * 2 * (k + .5) / 8; lampu_titik(math.cos(a) * (rk - .9), KB['dalam'] + KB['awal'] * .55, math.sin(a) * (rk - .9), 2600, .9)
lampu_titik(0, -HA + 3.2, 0, 9000, 1.6)
o = objs['kubah_lod0']; o.hide_render = False
warna['kubah_lod0'] = simpan_warna(o, bake_titik(o), lo=.56)
for q in temp: bpy.data.objects.remove(q)
temp.clear()
for q in objs.values(): q.hide_render = True
for q in B.values(): q.hide_render = False

# lengkung lorong: berdiri sendiri di bawah plafon datar, dengan lampu gantung di depan dan belakangnya
kotak_sementara(-30, 30, -.5, 0, -30, 30, 'lantai'); kotak_sementara(-30, 30, H, H + .3, -30, 30, 'marmer')
for z in (-9, 9, -27, 27): lampu_titik(0, 6.4, z, 5200, .6)
for z in (-18, 18): salin('lorong_lod0', 0, z)
o = objs['lorong_lod0']; o.hide_render = False; warna['lorong_lod0'] = simpan_warna(o, bake_titik(o))
for q in temp: bpy.data.objects.remove(q)
temp.clear()
# tingkat detail 1 dan 2 mengambil terang dari titik terdekat di tingkat 0
for n in ('riwaq', 'riwaq5', 'riwaq5a', 'kapital', 'plafon', 'plafon5', 'kubah', 'lorong'):
    src = objs[f'{n}_lod0']; kd = kdtree.KDTree(len(src.data.vertices)); col = src.data.color_attributes['Col'].data
    for i, vtx in enumerate(src.data.vertices): kd.insert(vtx.co, i)
    kd.balance()
    for l in (1, 2):
        dst = objs[f'{n}_lod{l}']; dc = dst.data.color_attributes['Col'].data
        for i, vtx in enumerate(dst.data.vertices): dc[i].color = col[kd.find(vtx.co)[1]].color
for o in objs.values(): o.hide_render = False

for n, o in objs.items(): o.name = 'ih_' + n; print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
for q in bpy.data.objects: q.select_set(q in objs.values())
path = os.path.join(OUT, 'interior_haram.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=86,
                          export_extras=True, export_animations=False, export_cameras=False, export_lights=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'interior_haram.blend'))
print('TERANG', {n: [round(float(w.min()), 2), round(float(w.mean()), 2)] for n, w in warna.items()}, 'lantai', round(float(Lb.min()), 2), round(float(Lb.max()), 2))
print('SELESAI', os.path.getsize(path))

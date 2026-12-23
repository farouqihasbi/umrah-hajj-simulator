# Tahap 6b: bus, mobil, hotel (luar dan perabot), bandara, dan pohon kurma.
#
#   python tools/blender/build_tahap6_layanan.py <folder keluaran>          (modul bpy, Pillow, numpy)
# lalu salin layanan.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/layanan.glb
#
# Penataan modul: src/game/render/transit/layananModules.ts. Modul: pivot di lantai, y ke atas, +z ke depan. Ukuran dan sumbernya: docs/UKURAN.md.
# Merek, logo dan nama hotel atau maskapai tidak ditiru.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import Atlas, Mesh, V, export, pbr, side_frame, to_object, tris, world_frame

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
O, NX, NZ = V(0, 0, 0), V(1, 0, 0), V(0, 0, 1); W = world_frame()

# ---------------------------------------------------------------- atlas
A = Atlas(1024); LG = 150
SW = {'emas': ((214, 170, 80), 75, LG), 'putih': ((242, 241, 236), 80, 0), 'krem': ((228, 216, 190), 130, 0), 'abu': ((152, 156, 160), 120, 20), 'gelap': ((40, 43, 48), 130, 20), 'ban': ((26, 26, 27), 210, 0), 'hijau': ((22, 92, 72), 110, 0), 'kaca': ((28, 40, 50), 25, 60),
      'kayu': ((110, 72, 42), 110, 0), 'kayu_tua': ((62, 42, 28), 120, 0), 'logam': ((198, 202, 206), 65, 170), 'merah': ((170, 34, 30), 80, 0), 'linen': ((246, 243, 235), 200, 0), 'lampu': ((255, 246, 214), 60, 0), 'biru': ((52, 82, 112), 170, 0), 'tanah': ((74, 54, 38), 220, 0), 'polos': ((236, 236, 236), 150, 0)}
for i, n in enumerate(SW): A.region(n, 966, i * 58, 52, 52)
for n, *r in (('bus_sisi', 0, 0, 640, 170), ('bus_depan', 646, 0, 150, 200), ('bus_belakang', 802, 0, 150, 200), ('hotel', 0, 176, 210, 512), ('toko', 216, 206, 210, 280), ('mahkota', 216, 492, 210, 150), ('mobil', 432, 206, 320, 110), ('kursi', 758, 206, 96, 96), ('gorden', 860, 206, 96, 96),
              ('kaca_fasad', 432, 322, 160, 320), ('panel', 598, 322, 160, 160), ('ptfe', 764, 322, 190, 190), ('batang', 598, 488, 80, 200), ('daun', 684, 518, 270, 60), ('serat', 684, 584, 120, 120), ('selimut', 810, 584, 140, 140), ('sabuk', 0, 694, 420, 60), ('ubin', 426, 694, 160, 160), ('kisi_ac', 592, 710, 160, 80), ('layar', 592, 796, 160, 90), ('lift', 0, 760, 160, 220), ('daun_pot', 166, 760, 180, 120)): A.region(n, *r)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def fill(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; rect(n, -2, -2, w + 2, hh + 2, col, h, r, m)
def line(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
EM = (SW['emas'][0], 185, 75, LG); KC = ((30, 42, 52), 100, 22, 60); HJ = (22, 92, 72)
for n, (c, r, m) in SW.items(): fill(n, c, 128, r, m)
rng = np.random.default_rng(6)

# sisi bus 12,3 m: badan putih, pita hijau dan emas, jendela gelap, bagasi. Depan bus di kiri. Skala 52 px per meter.
B = lambda x: (x + 6.15) * 640 / 12.3
fill('bus_sisi', (243, 242, 237), 150, 60); rect('bus_sisi', 0, 128, 640, 170, (206, 206, 202), 145, 70)
A.poly(px('bus_sisi', [(230, 128), (420, 74), (640, 74), (640, 128)]), HJ, 150, 60, 0); A.poly(px('bus_sisi', [(205, 128), (395, 74), (415, 74), (225, 128)]), (214, 170, 80), 150, 60, 60)
rect('bus_sisi', 0, 22, 640, 74, *KC)
for x in (-4.0, -2.55, -1.1, .35, 1.8, 3.25, 4.7): line('bus_sisi', [(B(x), 22), (B(x), 74)], 3, (16, 22, 28), 140, 40, 30)
line('bus_sisi', [(0, 21), (640, 21)], 2, (214, 170, 80), 160, 70, 90)
for x in np.arange(-1.9, 2.4, 1.35): line('bus_sisi', [(B(x), 112), (B(x + 1.25), 112), (B(x + 1.25), 158), (B(x), 158), (B(x), 112)], 1.6, (150, 150, 148), 90, 90); rect('bus_sisi', B(x + .5), 116, B(x + .75), 119, (120, 122, 124), 110, 80, 90)
for x in (-3.2, 2.89, 4.24 - .0): A.poly(px('bus_sisi', [(B(x) + 33 * math.cos(t * .2618), 150 - 33 * math.sin(t * .2618)) for t in range(13)] + [(B(x) - 33, 172), (B(x) + 33, 172)]), (18, 18, 19), 60, 200, 0)
for x in (-5.9, 5.75): rect('bus_sisi', B(x), 120, B(x) + 8, 124, (220, 120, 30), 160, 70)
for n in ('bus_depan', 'bus_belakang'):
    fill(n, (243, 242, 237), 150, 60); A.poly(px(n, [(4, 30), (146, 30), (150, 118), (0, 118)]) if n == 'bus_depan' else px(n, [(10, 34), (140, 34), (140, 84), (10, 84)]), *KC); rect(n, 0, 158, 150, 200, (190, 190, 186), 140, 80)
rect('bus_depan', 34, 8, 116, 26, (20, 24, 28), 120, 50); rect('bus_depan', 38, 12, 112, 22, (222, 168, 60), 130, 60); line('bus_depan', [(75, 32), (75, 118)], 1.6, (14, 18, 22), 140, 60)
for s in (10, 104): rect('bus_depan', s, 134, s + 36, 150, (225, 232, 236), 170, 30, 40); rect('bus_depan', s + 4, 137, s + 16, 147, (255, 250, 226), 190, 30); rect('bus_belakang', s + 8 if s == 10 else s + 12, 100, s + 24, 140, (168, 30, 26), 165, 50)
rect('bus_depan', 48, 128, 102, 156, (46, 50, 54), 100, 110); rect('bus_depan', 50, 172, 100, 184, (236, 236, 230), 160, 100); rect('bus_belakang', 40, 100, 110, 150, (206, 206, 202), 120, 90); rect('bus_belakang', 50, 172, 100, 184, (236, 236, 230), 160, 100)
for y in range(106, 150, 6): line('bus_belakang', [(44, y), (106, y)], 2, (90, 92, 94), 80, 120)
# mobil penumpang (warna badan putih; dikalikan warna per mobil)
C = lambda x: (x + 2.25) * 320 / 4.5
fill('mobil', (240, 240, 240), 140, 60); A.poly(px('mobil', [(C(-1.15), 46), (C(-.55), 10), (C(.75), 10), (C(1.45), 46)]), *KC); rect('mobil', C(.05), 8, C(.13), 48, (240, 240, 240), 150, 60)
for x in (-1.15, .1, 1.2): line('mobil', [(C(x), 48), (C(x), 96)], 1.4, (130, 130, 130), 90, 80)
for x in (-.1, 1.05): rect('mobil', C(x) - 14, 56, C(x), 59, (110, 110, 110), 170, 70)
for x in (-1.35, 1.35): A.poly(px('mobil', [(C(x) + 26 * math.cos(t * .2618), 92 - 26 * math.sin(t * .2618)) for t in range(13)] + [(C(x) - 26, 112), (C(x) + 26, 112)]), (20, 20, 21), 60, 200, 0)
rect('mobil', 0, 50, 12, 62, (250, 246, 226), 160, 40); rect('mobil', 308, 48, 320, 62, (190, 40, 34), 160, 50); rect('mobil', 0, 98, 320, 112, (70, 70, 72), 120, 160)

# fasad hotel: tiga lantai 4,2 × 10,8 m; jendela lebar berkaca dan panel kisi kayu
fill('hotel', (226, 210, 180), 128, 140)
for y in range(0, 513, 57): line('hotel', [(0, y), (210, y)], 1.3, (206, 188, 156), 96, 150)
for k in range(3):
    y = k * 170.7; rect('hotel', 28, y + 34, 182, y + 146, (240, 232, 212), 160, 120); rect('hotel', 36, y + 42, 174, y + 138, (44, 62, 74), 80, 25, 50)
    rect('hotel', 36, y + 42, 78, y + 138, (196, 186, 164), 86, 180); rect('hotel', 150, y + 42, 174, y + 138, (188, 178, 156), 86, 180)
    line('hotel', [(105, y + 42), (105, y + 138)], 4, (160, 152, 136), 150, 90); line('hotel', [(36, y + 72), (174, y + 72)], 3, (160, 152, 136), 150, 90); rect('hotel', 0, y + 160, 210, y + 170, (214, 196, 160), 190, 130)
for x in (0, 210): line('hotel', [(x, 0), (x, 512)], 24, (236, 224, 198), 175, 130)
# lantai toko dan mahkota atap
fill('toko', (214, 196, 162), 128, 120)
for y in range(0, 281, 40): line('toko', [(0, y), (210, y)], 1.6, (188, 168, 134), 96, 140)
rect('toko', 16, 96, 194, 262, (74, 60, 46), 150, 90); rect('toko', 22, 102, 188, 262, (90, 104, 108), 90, 25, 40); line('toko', [(105, 100), (105, 262)], 4, (74, 60, 46), 160, 90); line('toko', [(20, 150), (190, 150)], 4, (74, 60, 46), 160, 90)
for x in range(30, 185, 18): h = int(rng.integers(18, 74)); rect('toko', x, 258 - h, x + 12, 258, [(196, 150, 84), (150, 60, 52), (70, 110, 96), (214, 196, 160)][x // 18 % 4], 96, 140)
rect('toko', 0, 0, 210, 14, (238, 226, 200), 185, 120); rect('toko', 0, 262, 210, 280, (128, 112, 94), 170, 100); rect('toko', 8, 28, 202, 78, (240, 230, 206), 150, 110)
fill('mahkota', (232, 216, 184), 128, 130); rect('mahkota', 0, 0, 210, 14, (244, 234, 210), 190, 120)
for i in range(3):
    x = 8 + i * 67; rect('mahkota', x, 30, x + 60, 142, (112, 74, 44), 150, 130)
    for k in range(-6, 12): line('mahkota', [(max(x + 4, min(x + 56, x + k * 12)), 34 + max(0, (x + 4 - (x + k * 12)))), (min(x + 56, x + k * 12 + 104), min(138, 34 + (x + 56 - (x + k * 12))))], 1.6, (70, 44, 26), 90, 140)
    line('mahkota', [(x, 30), (x + 60, 30), (x + 60, 142), (x, 142), (x, 30)], 4, (140, 96, 58), 180, 120)
# kain, tirai, selimut
fill('kursi', (44, 78, 96), 128, 200)
for i in range(6):
    for j in range(6): A.poly(px('kursi', [(i * 16 + 8, j * 16 + 3), (i * 16 + 12, j * 16 + 8), (i * 16 + 8, j * 16 + 13), (i * 16 + 4, j * 16 + 8)]), (196, 158, 84) if (i + j) % 2 else (76, 118, 136), 135, 200, 0)
for x in range(0, 96, 6): rect('gorden', x, 0, x + 6, 96, (40, 98, 80) if x // 6 % 2 else (28, 78, 62), 170 if x // 6 % 2 else 90, 200)
fill('selimut', (32, 88, 72), 128, 200)
for i in range(7):
    for j in range(7): A.poly(px('selimut', [(i * 20 + 10, j * 20 + 2), (i * 20 + 18, j * 20 + 10), (i * 20 + 10, j * 20 + 18), (i * 20 + 2, j * 20 + 10)]), (46, 112, 92), 150, 200, 0); A.poly(px('selimut', [(i * 20 + 10, j * 20 + 7), (i * 20 + 13, j * 20 + 10), (i * 20 + 10, j * 20 + 13), (i * 20 + 7, j * 20 + 10)]), (206, 168, 92), 165, 190, 0)
fill('serat', (110, 72, 42), 128, 105)
for _ in range(60): y = rng.uniform(0, 120); line('serat', [(0, y), (60, y + rng.uniform(-3, 3)), (120, y + rng.uniform(-4, 4))], 1.2, tuple(int(q + rng.uniform(-18, 16)) for q in (110, 72, 42)), 118, 110)
# bandara: kaca berangka, panel atap segi delapan, kain PTFE, karet sabuk, lantai batu
fill('kaca_fasad', (120, 158, 176), 90, 20, 30)
for y in range(0, 321, 40): t = 120 + y // 8; rect('kaca_fasad', 0, y, 160, y + 40, (100 + y // 12, 142 + y // 14, 166 + y // 20), 90, 20, 30)
for x in (0, 53, 107, 160): line('kaca_fasad', [(x, 0), (x, 320)], 7 if x in (0, 160) else 4, (226, 226, 222), 180, 90, 40)
for y in range(0, 321, 40): line('kaca_fasad', [(0, y), (160, y)], 4, (226, 226, 222), 170, 90, 40)
fill('panel', (244, 240, 230), 140, 120)
for r, w, c in ((76, 6, (214, 190, 146)), (50, 4, (226, 208, 172)), (22, 3, (214, 190, 146))): line('panel', [(80 + r * math.cos((i + .5) * math.pi / 4) * 1.04, 80 + r * math.sin((i + .5) * math.pi / 4) * 1.04) for i in range(9)] + [(80 + r * math.cos(1.5 * math.pi / 4) * 1.04, 80 + r * math.sin(1.5 * math.pi / 4) * 1.04)], w, c, 100, 120)
for i in range(8): line('panel', [(80, 80), (80 + 112 * math.cos(i * math.pi / 4), 80 + 112 * math.sin(i * math.pi / 4))], 2.4, (226, 208, 172), 110, 120)
fill('ptfe', (246, 244, 238), 128, 110)
for i in range(9): t = i * 23.75; [line('ptfe', [(95, 95), p], 1.6, (222, 218, 208), 165, 110) for p in ((t, 0), (t, 190), (0, t), (190, t))]
for q in (3, 40, 66): line('ptfe', [(q, q), (190 - q, q), (190 - q, 190 - q), (q, 190 - q), (q, q)], 2, (214, 209, 197), 170, 110)
fill('sabuk', (38, 40, 43), 110, 190)
for x in range(0, 421, 30): line('sabuk', [(x, 0), (x + 14, 30), (x, 60)], 2.4, (62, 65, 69), 160, 170)
fill('ubin', (206, 200, 188), 128, 55)
for q in (0, 80, 160): line('ubin', [(q, 0), (q, 160)], 1.6, (178, 171, 158), 100, 80); line('ubin', [(0, q), (160, q)], 1.6, (178, 171, 158), 100, 80)
fill('kisi_ac', (210, 212, 212), 150, 90, 40)
for y in range(6, 80, 9): line('kisi_ac', [(6, y), (154, y)], 3.4, (90, 94, 98), 70, 110, 40)
fill('layar', (16, 22, 30), 110, 40)
for j in range(6): y = 12 + j * 13; rect('layar', 8, y, 40, y + 6, (224, 172, 66), 120, 40); rect('layar', 48, y, 48 + int(rng.integers(40, 74)), y + 6, (210, 220, 226), 120, 40); rect('layar', 134, y, 152, y + 6, (70, 190, 110), 120, 40)
fill('lift', (62, 66, 72), 100, 90, 80)
for a, b in ((14, 78), (82, 146)):
    rect('lift', a, 16, b, 214, (188, 192, 196), 150, 60, 170); rect('lift', a + 8, 26, b - 8, 204, (202, 206, 210), 160, 50, 170)
    for y in (66, 116, 166): line('lift', [(a + 32, y - 18), (a + 50, y), (a + 32, y + 18), (a + 14, y), (a + 32, y - 18)], 2, *EM)
# kurma: kulit batang bersisik, pelepah daun
fill('batang', (112, 86, 58), 90, 200)
for j in range(14):
    for i in range(-1, 5): x, y = i * 20 + (j % 2) * 10, j * 15; t = int(rng.uniform(-14, 14)); p = [(max(0, min(80, a)), min(200, b)) for a, b in ((x + 1, y + 14), (x + 10, y - 2), (x + 19, y + 14))]; A.poly(px('batang', [(a, max(0, b)) for a, b in p]), (140 + t, 110 + t, 76 + t), 170, 200, 0)
fill('daun', (52, 84, 44), 100, 170)
for x in range(0, 270, 5): t = int(rng.uniform(-14, 20)); line('daun', [(x, 30), (min(269, x + 22), 1)], 3.4, (78 + t, 112 + t, 56 + t), 160, 160); line('daun', [(x, 30), (min(269, x + 22), 59)], 3.4, (68 + t, 100 + t, 50 + t), 150, 160)
line('daun', [(0, 30), (270, 30)], 4, (150, 146, 88), 190, 150)
fill('daun_pot', (34, 78, 42), 100, 150)
for y in range(0, 121, 10): line('daun_pot', [(0, y), (180, y - 8)], 2, (62, 116, 62), 150, 150)
line('daun_pot', [(0, 60), (180, 60)], 4, (104, 150, 84), 180, 140)
atlas = A.bake(OUT, 'atlas_layanan', 1.8)

M = {'layanan': pbr('layanan', atlas), 'jendela_hotel': pbr('jendela_hotel', atlas), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .86, .6))}
S = {k: A.uv(k) for k in A.at}; L6 = 'layanan'
mid = lambda k: ((S[k][0] + S[k][2]) / 2, (S[k][1] + S[k][3]) / 2)
at = lambda k, u, v: (S[k][0] + u * (S[k][2] - S[k][0]), S[k][1] + v * (S[k][3] - S[k][1]))


# ---------------------------------------------------------------- alat bentuk
def q4(m, pts, k, uvs=((0, 0), (1, 0), (1, 1), (0, 1)), mat=L6): m.quad(mat, pts, [at(k, *u) for u in uvs])
def flat(m, pts, k, mat=L6): m.quad(mat, pts, [mid(k)] * len(pts))
def kotak(m, F, u0, u1, v0, v1, d0, d1, k, back=False, mat=L6): m.box(mat, F, u0, u1, v0, v1, d0, d1, S[k] if k else (0, 0, 1, 1), edge=None if k in SW or not k else None, back=back)
def putar(m, prof, n, k, at0=O, turn=0.0, mat=L6, axis=None, ref=None): m.lathe(mat, prof, n, at0, (*mid(k), *mid(k)), turn=turn, **({'axis': axis, 'ref': ref} if axis else {}))


def balok(m, x0, x1, y0, y1, z0, z1, k, r=0.0, mat=L6, bawah=False):
    """balok sejajar sumbu; r = pinggir atas dibulatkan (satu potongan miring)"""
    y2 = y1 - r; c = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]; n = [(x0 + r, z1 - r), (x1 - r, z1 - r), (x1 - r, z0 + r), (x0 + r, z0 + r)]
    for i in range(4):
        a, b, p, q = c[i], c[(i + 1) % 4], n[(i + 1) % 4], n[i]; q4(m, [V(a[0], y0, a[1]), V(b[0], y0, b[1]), V(b[0], y2, b[1]), V(a[0], y2, a[1])], k, mat=mat)
        if r: flat(m, [V(a[0], y2, a[1]), V(b[0], y2, b[1]), V(p[0], y1, p[1]), V(q[0], y1, q[1])], k, mat)
    q4(m, [V(p[0], y1, p[1]) for p in n], k, mat=mat)
    if bawah: flat(m, [V(p[0], y0, p[1]) for p in c[::-1]], k, mat)


def tabung(m, p, q, r, k, n=6, mat=L6):
    """batang lurus dari p ke q"""
    d = (q - p); L = d.length; d = d.normalized(); ref = d.cross(V(0, 1, 0) if abs(d.y) < .9 else NX).normalized(); m.lathe(mat, [(r, 0), (r, L)], n, p, (*mid(k), *mid(k)), axis=d, ref=ref)


def roda(m, x, z, r, w, n, s):
    """roda di sisi s (±1); sumbu searah z"""
    ax = NZ * s; m.lathe(L6, [(r * .98, 0), (r, w * .15), (r, w), (r * .62, w + .01)], n, V(x, r, z), (*mid('ban'), *mid('ban')), axis=ax, ref=NX); m.lathe(L6, [(r * .62, w * .7), (r * .3, w * .8), (r * .28, w + .05), (0, w + .06)], n, V(x, r, z), (*mid('logam'), *mid('logam')), axis=ax, ref=NX)


# ---------------------------------------------------------------- bus dan mobil
BL, BW, BH = 12.295, 2.55, 3.68
def bus(lod):
    """bus pariwisata 12,3 × 2,55 × 3,68 m; depan di −x, pintu di sisi −z"""
    m = Mesh(); h = BW / 2; L = BL / 2; T = BH - .22
    sec = [(h - .04, .32), (h, .55), (h, 1.55), (h - .02, 2.2), (h - .07, 2.95), (h - .16, 3.2), (h - .4, T - .02), (0, T)] if lod < 2 else [(h, .32), (h, 2.95), (h - .3, T), (0, T)]
    nose = lambda y: max(0, y - 1.25) * .2 + max(0, .6 - y) * .2; tail = lambda y: max(0, y - 2.4) * .12
    xs = ((0, .012, .05, .3, .7, .95, .99, 1) if lod == 0 else (0, .05, .95, 1) if lod == 1 else (0, 1)); inset = lambda t: .14 if t in (0, 1) and lod < 2 else .05 if t in (.012, .99) and lod == 0 else 0
    def P(t, j, s): z, y = sec[j]; x0, x1 = -L + nose(y), L - tail(y); k = 1 - inset(t) / h; return V(x0 + (x1 - x0) * t, y, s * z * k)
    for s in (-1, 1):
        for j in range(len(sec) - 1):
            for a, b in zip(xs, xs[1:]):
                p = [P(a, j, s), P(b, j, s), P(b, j + 1, s), P(a, j + 1, s)]
                sisi = sec[j + 1][1] <= 3.21; uv = [((q.x + L) / BL, max(0, min(1, (q.y - .32) / 3.0))) for q in p]
                if s < 0: p, uv = p[::-1], uv[::-1]
                q4(m, p, 'bus_sisi', uv) if sisi else flat(m, p, 'putih')
    for t, k, s in ((0, 'bus_depan', 1), (1, 'bus_belakang', -1)):
        for j in range(len(sec) - 1):
            a, b, c, d = P(t, j, -1), P(t, j, 1), P(t, j + 1, 1), P(t, j + 1, -1); p = [a, b, c, d] if s > 0 else [b, a, d, c]; v = [(sec[i][1] - .32) / (T - .32) for i in (j, j, j + 1, j + 1)]; u = [.5 - s * q.z / (2 * h) if s < 0 else .5 + q.z / (2 * h) for q in p]
            q4(m, p, k, list(zip([min(1, max(0, x)) for x in u], v)))
    flat(m, [V(-L + .2, .32, -h + .05), V(L, .32, -h + .05), V(L, .32, h - .05), V(-L + .2, .32, h - .05)], 'gelap')
    n = (20, 10, 6)[lod]
    for x in (-3.2, 2.89, 4.24):
        for s in (-1, 1): roda(m, x, s * (h - .3), .5, .3, n, s) if lod < 2 else m.lathe(L6, [(.5, 0), (.5, .3), (0, .31)], 6, V(x, .5, s * (h - .3)), (*mid('ban'), *mid('ban')), axis=NZ * s, ref=NX)
    balok(m, -1.6, 1.9, T - .12, BH, -.85, .85, 'putih', .08 if lod < 2 else 0)
    if lod == 2: return m
    F = side_frame(-NZ, h + .015)                             # pintu depan di sisi penumpang: kaca berbingkai
    kotak(m, F, 4.35, 5.4, .42, 2.95, -.02, .02, 'gelap'); kotak(m, F, 4.43, 4.85, .6, 2.85, .0, .035, 'kaca'); kotak(m, F, 4.9, 5.32, .6, 2.85, .0, .035, 'kaca')
    for s in (-1, 1):                                        # spion menggantung
        tabung(m, V(-L + .55, 3.0, s * (h - .1)), V(-L - .18, 2.75, s * (h + .22)), .035, 'gelap', 5); balok(m, -L - .28, -L - .08, 2.05, 2.75, s * (h + .22) - .11, s * (h + .22) + .11, 'gelap', .03, bawah=True)
    if lod == 0:
        for y, k in ((.36, 'gelap'),): kotak(m, side_frame(-NX, L - .02), -h + .1, h - .1, y, y + .22, 0, .1, k)
        for x in (-1.2, .4): kotak(m, W, x, x + 1.0, -.6, .6, BH, BH + .03, 'kisi_ac')
        for s in (-1, 1): kotak(m, side_frame(V(0, 0, s), h), -5.2, 5.4, 3.02, 3.06, -.06, .015, 'emas')
        for x in (-.5, .2): tabung(m, V(-L + .16 + .1, 1.72, x), V(-L + .3 + .16, 2.5, x + .45), .015, 'gelap', 4)
    return m


def bus_dalam(lod=0):
    """kabin bus 2,6 × 12 × 2,4 m dilihat dari dalam; depan di +z. Kursi terpisah (kursi_bus)"""
    m = Mesh(); hx, hz, H = 1.3, 6.0, 2.4
    for i in range(12): z = -6 + i; q4(m, [V(-hx, 0, z + 1), V(hx, 0, z + 1), V(hx, 0, z), V(-hx, 0, z)], 'gelap'); q4(m, [V(-.36, .012, z + 1), V(.36, .012, z + 1), V(.36, .012, z), V(-.36, .012, z)], 'kursi'); q4(m, [V(-hx, H, z), V(hx, H, z), V(hx, H, z + 1), V(-hx, H, z + 1)], 'putih')
    for s in (-1, 1):
        F = side_frame(V(-s, 0, 0), -hx)
        for i in range(8):
            a, b = -6 + i * 1.5, -4.5 + i * 1.5; kotak(m, F, a, b, 0, .95, 0, .03, 'krem'); kotak(m, F, a, b, .95, 1.02, 0, .09, 'gelap'); kotak(m, F, a, a + .1, 1.02, 1.95, 0, .06, 'abu'); kotak(m, F, a + .1, a + .34, 1.05, 1.95, .01, .07, 'gorden')
        kotak(m, F, -6, 6, 1.9, 2.4, 0, .06, 'putih'); kotak(m, F, -5.6, 4.6, 1.92, 2.18, .06, .46, 'krem', True); kotak(m, F, -5.6, 4.6, 1.98, 2.02, .46, .47, 'emas')
        for i in range(8): z = -5.1 + i * 1.2; m.box('cahaya', F, z, z + .22, 1.9, 1.925, .2, .36, (0, 0, 1, 1), back=True)
    for x in (-.5, .5): m.quad('cahaya', [V(x - .05, H - .012, -5.6), V(x + .05, H - .012, -5.6), V(x + .05, H - .012, 4.6), V(x - .05, H - .012, 4.6)], [(0, 0)] * 4)
    B = side_frame(NZ, -hz); kotak(m, B, -hx, hx, 0, H, 0, .03, 'krem'); kotak(m, B, -.9, .9, 1.1, 1.9, .03, .06, 'kaca')
    F = side_frame(-NZ, -hz); kotak(m, F, -hx, hx, 0, .85, 0, .03, 'gelap'); kotak(m, F, -hx, hx, 2.05, H, 0, .12, 'gelap'); kotak(m, F, -.45, .45, 2.12, 2.32, .12, .14, 'layar')
    for x in (-hx, hx - .1): kotak(m, F, x, x + .1, .85, 2.05, 0, .1, 'gelap')
    # dasbor, setir dan kursi sopir di kiri depan (x = −0,75), anak tangga pintu di kanan
    balok(m, -1.28, .5, .0, .92, 5.35, 5.97, 'gelap', .12); c = V(-.75, .98, 5.18); ax = V(0, .75, -.66).normalized(); u, v = NX, ax.cross(NX)
    ring = [c + u * (math.cos(t) * .23) + v * (math.sin(t) * .23) for t in (i * math.pi / 8 for i in range(16))]
    for i in range(16): tabung(m, ring[i], ring[(i + 1) % 16], .016, 'ban', 4)
    tabung(m, c, V(-.75, .8, 5.5), .035, 'gelap', 6); tabung(m, ring[0], ring[8], .014, 'ban', 4)
    for i in range(6): x = -1.15 + i * .16; kotak(m, F, x if x < 0 else x, x + .1, .78, .84, .62, .66, 'layar')
    balok(m, .62, 1.28, .005, .02, 3.9, 5.6, 'emas'); tabung(m, V(.6, 0, 3.85), V(.6, 1.0, 3.85), .02, 'emas'); tabung(m, V(.6, 1.0, 3.85), V(1.28, 1.0, 3.85), .02, 'emas')
    return m


def kursi_bus(lod=0):
    """bangku ganda selebar 0,85 m, menghadap +z"""
    m = Mesh()
    for s in (-1, 1):
        x = s * .212; a, b = x - .2, x + .2; balok(m, a, b, .36, .52, -.22, .27, 'kursi', .04, bawah=True)
        p = lambda y, z: (y, z); prof = [(.46, -.2), (.75, -.25), (1.05, -.31), (1.2, -.34)]
        for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
            q4(m, [V(a, y0, z0), V(b, y0, z0), V(b, y1, z1), V(a, y1, z1)], 'kursi'); flat(m, [V(b, y0, z0 - .1), V(a, y0, z0 - .1), V(a, y1, z1 - .08), V(b, y1, z1 - .08)], 'gelap')
            flat(m, [V(b, y0, z0), V(b, y0, z0 - .1), V(b, y1, z1 - .08), V(b, y1, z1)], 'biru'); flat(m, [V(a, y0, z0 - .1), V(a, y0, z0), V(a, y1, z1), V(a, y1, z1 - .08)], 'biru')
        flat(m, [V(a, 1.2, -.34), V(b, 1.2, -.34), V(b, 1.2, -.42), V(a, 1.2, -.42)], 'biru'); q4(m, [V(a + .02, 1.0, -.29), V(b - .02, 1.0, -.29), V(b - .02, 1.2, -.33), V(a + .02, 1.2, -.33)], 'linen')
        balok(m, s * .4 - .025, s * .4 + .025, .62, .67, -.24, .2, 'gelap', bawah=True); balok(m, x - .14, x + .14, .0, .36, -.12, .1, 'gelap')
    return m


def mobil(lod):
    """mobil penumpang 4,5 × 1,8 × 1,45 m; depan di −x; badan putih supaya bisa diwarnai per mobil"""
    m = Mesh(); h = .9; n = (16, 8, 5)[lod]
    top = [(-2.25, .62), (-2.1, .8), (-1.15, .95), (-.55, 1.42), (.75, 1.45), (1.45, 1.02), (2.15, .98), (2.25, .7)]; zz = lambda y: h - max(0, y - .85) * .38
    if lod == 2: top = [top[i] for i in (0, 2, 3, 4, 5, 7)]
    for s in (-1, 1):
        for (x0, y0), (x1, y1) in zip(top, top[1:]):
            for a0, a1, b0, b1 in ((.22, .22, min(y0, .95), min(y1, .95)), (min(y0, .95), min(y1, .95), y0, y1)):
                if b0 - a0 < .001 and b1 - a1 < .001: continue
                p = [V(x0, a0, s * zz(a0)), V(x1, a1, s * zz(a1)), V(x1, b1, s * zz(b1)), V(x0, b0, s * zz(b0))]; uv = [((q.x + 2.25) / 4.5, min(1, max(0, (q.y - .1) / 1.45))) for q in p]; q4(m, p if s > 0 else p[::-1], 'mobil', uv if s > 0 else uv[::-1])
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(top, top[1:])): flat(m, [V(x0, y0, zz(y0)), V(x1, y1, zz(y1)), V(x1, y1, -zz(y1)), V(x0, y0, -zz(y0))], 'kaca' if (y1 - y0) > .3 or (y0 - y1) > .3 else 'putih')
    flat(m, [V(-2.25, .22, -h), V(-2.25, .22, h), V(-2.25, .62, h), V(-2.25, .62, -h)], 'putih'); flat(m, [V(2.25, .22, h), V(2.25, .22, -h), V(2.25, .7, -h), V(2.25, .7, h)], 'putih')
    for x in (-1.35, 1.35):
        for s in (-1, 1): roda(m, x, s * (h - .18), .33, .2, n, s) if lod < 2 else m.lathe(L6, [(.33, 0), (.33, .2), (0, .2)], 5, V(x, .33, s * (h - .18)), (*mid('ban'), *mid('ban')), axis=NZ * s, ref=NX)
    if lod < 2:
        for s in (-1, 1): F = side_frame(-NX, 2.25); kotak(m, F, s * .62 - .2, s * .62 + .2, .5, .6, 0, .03, 'lampu'); G = side_frame(NX, 2.25); kotak(m, G, s * .62 - .2, s * .62 + .2, .55, .66, 0, .03, 'merah'); balok(m, -.95, -.75, .92, 1.06, s * .98 - .09, s * .98 + .09, 'gelap', bawah=True)
        kotak(m, side_frame(-NX, 2.25), -.45, .45, .3, .45, 0, .02, 'gelap')
    return m


# ---------------------------------------------------------------- hotel: petak fasad selebar 4,2 m
HW = 2.1
def hotel_petak(lod):
    """tiga lantai kamar (10,8 m); jendela sebagai bahan terpisah supaya bisa menyala malam hari"""
    m = Mesh(); F = side_frame(NZ, 0); q4(m, [F(-HW, 0, 0), F(HW, 0, 0), F(HW, 10.8, 0), F(-HW, 10.8, 0)], 'hotel')
    for k in range(3):
        y = 7.2 - k * 3.6; v = lambda a: (a + y) / 10.8; u0, u1, a, b = 78 / 210, 150 / 210, (170.7 - 138) / 170.7 * 3.6, (170.7 - 42) / 170.7 * 3.6
        if lod < 2 or k == 1: q4(m, [F(-HW + u0 * 4.2, a + y, .02), F(-HW + u1 * 4.2, a + y, .02), F(-HW + u1 * 4.2, b + y, .02), F(-HW + u0 * 4.2, b + y, .02)], 'hotel', ((u0, v(a)), (u1, v(a)), (u1, v(b)), (u0, v(b))), 'jendela_hotel')
        if lod == 2: continue
        kotak(m, F, -HW, HW, y - .02, y + .22, 0, .22, 'krem')
        if lod == 1: continue
        for x in (-HW, HW - .22): kotak(m, F, x, x + .22, y + .2, y + 3.6, 0, .18, 'krem')
        kotak(m, F, -1.5, 1.5, a + y - .12, a + y, 0, .3, 'krem'); kotak(m, F, -1.5, 1.5, b + y, b + y + .14, 0, .26, 'krem')
        kotak(m, F, -1.35, -.55, a + y, a + y + 1.05, .06, .42, 'kayu', False); q4(m, [F(-1.33, a + y + .04, .43), F(-.57, a + y + .04, .43), F(-.57, a + y + 1.0, .43), F(-1.33, a + y + 1.0, .43)], 'mahkota', ((.04, .06), (.32, .06), (.32, .8), (.04, .8)))
    return m


def hotel_toko(lod):
    """lantai dasar 6 m: etalase kaca, papan nama kosong, tenda peneduh"""
    m = Mesh(); F = side_frame(NZ, 0); q4(m, [F(-HW, 0, 0), F(HW, 0, 0), F(HW, 6, 0), F(-HW, 6, 0)], 'toko')
    if lod < 2:
        kotak(m, F, -HW, HW, 5.7, 6, 0, .45, 'krem'); flat(m, [F(-HW + .1, 4.0, 0), F(HW - .1, 4.0, 0), F(HW - .1, 3.55, 1.6), F(-HW + .1, 3.55, 1.6)], 'gelap'); flat(m, [F(-HW + .1, 3.55, 1.6), F(HW - .1, 3.55, 1.6), F(HW - .1, 4.05, 0), F(-HW + .1, 4.05, 0)], 'hijau')
    if lod == 0:
        for x in (-HW, HW - .3): kotak(m, F, x, x + .3, 0, 5.7, 0, .3, 'krem')
        kotak(m, F, -HW, HW, 0, .35, 0, .34, 'abu'); flat(m, [F(-HW + .1, 3.35, 1.6), F(HW - .1, 3.35, 1.6), F(HW - .1, 3.55, 1.6), F(-HW + .1, 3.55, 1.6)], 'emas'); m.box('cahaya', F, -1.6, 1.6, 5.05, 5.12, .02, .2, (0, 0, 1, 1), back=True)
    return m


def hotel_mahkota(lod):
    """parapet atap 3 m dengan panel kisi kayu"""
    m = Mesh(); F = side_frame(NZ, 0); q4(m, [F(-HW, 0, 0), F(HW, 0, 0), F(HW, 3, 0), F(-HW, 3, 0)], 'mahkota'); q4(m, [F(HW, 0, -.4), F(-HW, 0, -.4), F(-HW, 3, -.4), F(HW, 3, -.4)], 'krem')
    if lod < 2: kotak(m, F, -HW, HW, 2.7, 3.1, -.4, .35, 'krem', True); kotak(m, F, -HW, HW, 0, .3, 0, .4, 'krem')
    if lod == 0:
        for i in range(3): x = -1.4 + i * 1.4; kotak(m, F, x - .3, x + .3, 3.1, 3.6, -.3, .25, 'krem', True)
    return m


def hotel_pintu(lod):
    """portal pintu masuk hotel selebar 12 m: kanopi, dua pasang tiang dan lampu; bukaan 6 m di tengah"""
    m = Mesh(); F = side_frame(NZ, 0); n = (14, 8, 5)[lod]
    for s in (-1, 1): a, b = sorted((s * 3, s * 6)); q4(m, [F(a, 0, 0), F(b, 0, 0), F(b, 6, 0), F(a, 6, 0)], 'toko'); [putar(m, [(.42, 0), (.42, .5), (.3, .6), (.28, 4.3), (.42, 4.6), (.42, 4.8)], n, 'krem', V(x, 0, 4.2)) for x in (s * 3.6, s * 5.4)]
    q4(m, [F(-3, 3.6, 0), F(3, 3.6, 0), F(3, 6, 0), F(-3, 6, 0)], 'krem'); balok(m, -6.2, 6.2, 4.8, 5.6, 0, 4.9, 'krem', .1, bawah=True); kotak(m, side_frame(NZ, 4.9), -6.2, 6.2, 4.95, 5.05, 0, .04, 'emas')
    if lod < 2:
        for x in (-4, 0, 4): m.quad('cahaya', [V(x - .5, 4.79, 1.9), V(x + .5, 4.79, 1.9), V(x + .5, 4.79, 2.9), V(x - .5, 4.79, 2.9)], [(0, 0)] * 4)
        for s in (-1, 1): kotak(m, F, s * 3 - .15, s * 3 + .15, 0, 3.75, 0, .25, 'emas'); q4(m, [F(s * 2.3 - .62, .02, .06), F(s * 2.3 + .62, .02, .06), F(s * 2.3 + .62, 3.5, .06), F(s * 2.3 - .62, 3.5, .06)], 'kaca')
        kotak(m, F, -3.15, 3.15, 3.55, 3.8, 0, .25, 'emas')
    if lod == 0: q4(m, [V(-3, .02, 5.5), V(3, .02, 5.5), V(3, .02, 0), V(-3, .02, 0)], 'selimut', ((0, 0), (.4, 0), (.4, 1), (0, 1)))
    return m


# ---------------------------------------------------------------- pohon kurma
def kurma(lod):
    """pohon kurma setinggi 9 m dengan pelepah melengkung dan tandan buah"""
    m = Mesh(); n = (10, 6, 4)[lod]; H = 6.6; prof = [(.42, 0), (.3, .5), (.26, 3), (.25, H - .4), (.36, H)] if lod < 2 else [(.34, 0), (.27, H)]
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]):
        k = max(1, round((h1 - h0) / 1.25)) if lod == 0 else 1
        for j in range(k):
            a, b = h0 + (h1 - h0) * j / k, h0 + (h1 - h0) * (j + 1) / k
            for i in range(n):
                p = lambda i, h: V(math.sin(i / n * 2 * math.pi) * (r0 + (r1 - r0) * (h - h0) / (h1 - h0)), h, math.cos(i / n * 2 * math.pi) * (r0 + (r1 - r0) * (h - h0) / (h1 - h0))); u = (i % 5) / 5
                q4(m, [p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)], 'batang', ((u, 0), (u + .2, 0), (u + .2, min(1, (b - a) / 1.9)), (u, min(1, (b - a) / 1.9))))
    rings = ((11, .95, 3.4), (12, .45, 3.7), (11, -.15, 3.4), (8, -.75, 2.7)) if lod == 0 else ((9, .8, 3.4), (9, .15, 3.7), (7, -.6, 2.9)) if lod == 1 else ((8, .6, 3.5), (7, -.3, 3.3))
    sg = (4, 2, 2)[lod]; off = 0
    for cnt, el, L in rings:
        off += .37
        for i in range(cnt):
            t = i / cnt * 2 * math.pi + off; d, s = V(math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, -math.sin(t)); l2 = L * (.92 + .16 * ((i * 7) % 3) / 2)
            c = lambda f: V(0, H - .05, 0) + d * (l2 * f * math.cos(el * .8)) + V(0, l2 * f * math.sin(el) * .8 - 1.7 * f * f, 0); w = lambda f: .08 + .3 * math.sin(math.pi * min(1, f * .86 + .1)) ** .8
            for j in range(sg):
                a, b = j / sg, (j + 1) / sg; ca, cb = c(a), c(b)
                for g in (-1, 1):                              # dua belah daun membentuk huruf V, bersisi ganda
                    ea, eb = ca + s * (g * w(a)) + V(0, w(a) * .5, 0), cb + s * (g * w(b)) + V(0, w(b) * .5, 0); vv = .5 + .5 * g; p, uv = [ca, cb, eb, ea], ((a, .5), (b, .5), (b, vv), (a, vv)); p, uv = (p, uv) if g > 0 else (p[::-1], uv[::-1]); q4(m, p, 'daun', uv); q4(m, [x - V(0, .012, 0) for x in p[::-1]], 'daun', uv[::-1])
    if lod == 0:
        for i in range(5): t = i * 1.257 + .4; q = V(math.sin(t) * .55, H - .55, math.cos(t) * .55); putar(m, [(0, -.5), (.2, -.35), (.23, 0), (.08, .35)], 6, 'kayu', q); tabung(m, q + V(0, .3, 0), V(0, H, 0), .03, 'emas', 3)
    return m


# ---------------------------------------------------------------- bandara
def kolom_palem(lod):
    """kolom baja berbentuk pohon palem dan petak atap 27 × 27 m; tinggi bersih 18 m. y atap 18–21 m"""
    m = Mesh(); n = (16, 8, 5)[lod]; H = 18.0; a = 13.5
    putar(m, [(.95, 0), (.95, .3), (.6, .5), (.55, 1.2), (.5, 11.5), (.62, 12.2)] if lod < 2 else [(.6, 0), (.55, 12.2)], n, 'putih')
    if lod < 2: putar(m, [(.62, 1.1), (.62, 1.35), (.54, 1.45)], n, 'emas')
    def rib(t, L, w, g):
        d, s = V(math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, -math.sin(t)) * w; k = (7, 3, 1)[lod]; f = lambda x: d * (.45 + (L - .45) * x) + V(0, 11.8 + (H + 1.9 - 11.8) * math.sin(x * math.pi / 2) ** .8, 0)
        for j in range(k):
            p, q = f(j / k), f((j + 1) / k); h0, h1 = V(0, g * (1 - .5 * j / k), 0), V(0, g * (1 - .5 * (j + 1) / k), 0)
            flat(m, [p + s - h0, q + s - h1, q - s - h1, p - s - h0], 'putih'); flat(m, [p + s - h0, p + s, q + s, q + s - h1], 'krem'); flat(m, [p - s - h0, q - s - h1, q - s, p - s], 'krem')
    for i in range(16 if lod == 0 else 8):
        t = i * math.pi / (8 if lod == 0 else 4); L = a / max(abs(math.sin(t)), abs(math.cos(t))); rib(t, L, .17, .75)
    k = (6, 3, 1)[lod]; w = 27 / k
    for i in range(k):
        for j in range(k): x, z = -a + i * w, -a + j * w; q4(m, [V(x, H + 2, z), V(x + w, H + 2, z), V(x + w, H + 2, z + w), V(x, H + 2, z + w)], 'panel')
    flat(m, [V(-a, H + 2.7, a), V(a, H + 2.7, a), V(a, H + 2.7, -a), V(-a, H + 2.7, -a)], 'krem')
    for d in (NZ, NX, -NZ, -NX): F = side_frame(d, a); flat(m, [F(-a, H + 1.9, 0), F(a, H + 1.9, 0), F(a, H + 2.7, 0), F(-a, H + 2.7, 0)], 'putih')
    if lod < 2:
        for i in range(8): t = i * math.pi / 4 + math.pi / 8; c = V(math.sin(t) * 7.6, H + 1.97, math.cos(t) * 7.6); m.quad('cahaya', [c + V(-.55, 0, -.55), c + V(.55, 0, -.55), c + V(.55, 0, .55), c + V(-.55, 0, .55)], [(0, 0)] * 4)
    return m


def fasad_kaca(lod):
    """petak dinding kaca 5 × 20 m, terlihat dari dua sisi"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0)
    for G in (F, B): [q4(m, [G(-2.5, y, .05), G(2.5, y, .05), G(2.5, y + 10, .05), G(-2.5, y + 10, .05)], 'kaca_fasad') for y in (0, 10)]
    if lod < 2: kotak(m, F, -2.6, -2.4, 0, 20, -.25, .25, 'putih', True); [kotak(m, F, -2.5, 2.5, y - .08, y + .08, -.18, .18, 'putih', True) for y in ((0, 5, 10, 15) if lod == 0 else (10,))]
    return m


def loket(lod=0):
    """loket imigrasi 3 × 2 m: meja kayu, sekat kaca, layar, lampu nomor; penumpang datang dari −z"""
    m = Mesh(); balok(m, -1.5, 1.5, 0, 1.0, -1, 1, 'serat'); balok(m, -1.55, 1.55, 1.0, 1.08, -1.15, 1.0, 'putih'); F = side_frame(-NZ, 1.0); kotak(m, F, -1.5, 1.5, 0, .14, 0, .06, 'gelap'); kotak(m, F, -1.5, 1.5, .78, .86, 0, .04, 'emas')
    for x in (-1.5, 1.44): balok(m, x, x + .06, 1.08, 2.4, -.95, -.89, 'logam')
    balok(m, -1.5, 1.5, 2.4, 2.75, -1.0, -.84, 'hijau', bawah=True); balok(m, -.95, -.35, 1.08, 1.12, -.5, -.1, 'gelap'); kotak(m, side_frame(NZ, -.42), -.95, -.35, 1.16, 1.5, 0, .04, 'layar', True); balok(m, .5, .8, 1.08, 1.3, -.75, -.5, 'gelap', .03)
    return m


def sabuk(lod):
    """sabuk bagasi 24 × 10 m: ban karet melingkar, rangka logam, pulau tengah dengan layar"""
    m = Mesh(); W2, D2 = 12.0, 5.0; w = 1.5; k = (12, 6, 3)[lod]
    def ring(r0, y0, r1, y1, key, rep=1):
        n = k * 4 + 4
        def pt(i, r): R = 3.4; c = [(W2 - R, D2 - R), (-W2 + R, D2 - R), (-W2 + R, -D2 + R), (W2 - R, -D2 + R)][(i // (k + 1)) % 4]; t = (i // (k + 1)) * math.pi / 2 + (i % (k + 1)) / k * math.pi / 2; q = R - r; return c[0] + q * math.cos(t), c[1] + q * math.sin(t)
        for i in range(n):
            a, b, c, d = pt(i, r0), pt(i + 1, r0), pt(i + 1, r1), pt(i, r1); p = [V(b[0], y0, b[1]), V(a[0], y0, a[1]), V(d[0], y1, d[1]), V(c[0], y1, c[1])]
            L = math.hypot(a[0] - b[0], a[1] - b[1]); g = max(1, round(L / 1.4)) if key == 'sabuk' and lod < 2 else 1
            for j in range(g): e = lambda s, t, f: s + (t - s) * f; q4(m, [e(p[0], p[1], j / g), e(p[0], p[1], (j + 1) / g), e(p[3], p[2], (j + 1) / g), e(p[3], p[2], j / g)], key, ((0, 0), (.14 if g > 1 else .05, 0), (.14 if g > 1 else .05, 1), (0, 1)))
    ring(0, 0, 0, .52, 'logam'); ring(0, .52, .12, .6, 'gelap'); ring(.12, .6, .12 + w, .68, 'sabuk'); ring(.12 + w, .68, .12 + w, 1.0, 'logam'); ring(.12 + w, 1.0, 2.2, 1.05, 'putih')
    balok(m, -W2 + 2.1, W2 - 2.1, .9, 1.06, -D2 + 2.1, D2 - 2.1, 'putih')
    if lod < 2:
        for x in (-5, 5): balok(m, x - .12, x + .12, 1.05, 2.4, -.12, .12, 'logam'); balok(m, x - 1.5, x + 1.5, 2.4, 3.9, -.14, .14, 'gelap', bawah=True); [q4(m, [F(x * s - 1.4, 2.5, .01), F(x * s + 1.4, 2.5, .01), F(x * s + 1.4, 3.8, .01), F(x * s - 1.4, 3.8, .01)], 'layar') for F, s in ((side_frame(NZ, .14), 1), (side_frame(-NZ, .14), -1))]
    return m


def bangku_tunggu(lod=0):
    """bangku ruang tunggu tiga dudukan selebar 3 m, menghadap +z"""
    m = Mesh(); balok(m, -1.45, 1.45, .28, .34, -.06, .06, 'logam', bawah=True)
    for x in (-1.1, 1.1): balok(m, x - .04, x + .04, 0, .3, -.3, .3, 'logam')
    for i in range(3):
        a = -1.42 + i * .97; b = a + .9; balok(m, a, b, .36, .46, -.25, .3, 'gelap', .02, bawah=True); q4(m, [V(a, .5, -.2), V(b, .5, -.2), V(b, 1.0, -.38), V(a, 1.0, -.38)], 'gelap'); flat(m, [V(b, .5, -.26), V(a, .5, -.26), V(a, 1.0, -.44), V(b, 1.0, -.44)], 'gelap'); flat(m, [V(a, 1.0, -.38), V(b, 1.0, -.38), V(b, 1.0, -.44), V(a, 1.0, -.44)], 'logam')
    for i in range(4): x = -1.44 + i * .96; balok(m, x - .025, x + .025, .62, .66, -.3, .22, 'logam', bawah=True); balok(m, x - .02, x + .02, .34, .62, .1, .14, 'logam')
    return m


def tenda_haji(lod):
    """satu petak atap kain Terminal Haji Jeddah 45,75 × 45,75 m: tepi 20 m, cincin 33,5 m, tiang 45 m di empat sudut"""
    m = Mesh(); a = 45.75 / 2; n = (16, 8, 4)[lod]
    def P(u, v):
        x, z = u * 2 - 1, 1 - v * 2; r = max(abs(x), abs(z)); e = min(1, r * .7 + math.hypot(x, z) * .3); sag = math.cos(max(-1, min(1, (x if abs(z) > abs(x) else z) / max(r, .01))) * math.pi / 2); return V(x * a * (1 - .07 * sag * r), 20 + 13.5 * (1 - e) ** 1.7 + 1.2 * r * (1 - sag), z * a * (1 - .07 * sag * r))
    m.grid(L6, n, n, P, lambda u, v: at('ptfe', u, v)); m.grid(L6, n, n, lambda u, v: P(1 - u, v) - V(0, .1, 0), lambda u, v: at('ptfe', 1 - u, v))
    putar(m, [(1.6, 32.4), (1.6, 33.7), (1.3, 33.8)], (16, 8, 5)[lod], 'logam')
    for sx in (-1, 1):
        for sz in (-1, 1):
            c = V(sx * a, 0, sz * a); putar(m, [(1.25, 0), (.5, 45), (0, 45.2)], (12, 8, 4)[lod], 'putih', c)
            if lod < 2: tabung(m, c + V(0, 44, 0), V(sx * 1.1, 33.5, sz * 1.1), .07, 'logam', 3); tabung(m, c + V(0, 44, 0), V(sx * a * .55, 25.6, sz * a * .55), .05, 'logam', 3)
    return m


def gerai(lod=0):
    """gerai kecil 5 × 5 m (kartu SIM, penukaran uang); muka di +z; papan nama kosong"""
    m = Mesh(); balok(m, -2.5, 2.5, 0, 1.05, 1.6, 2.4, 'serat'); balok(m, -2.6, 2.6, 1.05, 1.12, 1.45, 2.5, 'putih', bawah=True); balok(m, -2.5, 2.5, 0, 2.6, -2.5, -2.3, 'krem'); balok(m, -2.5, -2.35, 0, 2.6, -2.3, 2.4, 'krem'); balok(m, 2.35, 2.5, 0, 2.6, -2.3, 2.4, 'krem'); balok(m, -2.6, 2.6, 2.6, 3.4, -2.6, 2.6, 'hijau', bawah=True); kotak(m, side_frame(NZ, 2.6), -2.6, 2.6, 2.6, 2.68, 0, .03, 'emas')
    for y in (.9, 1.5, 2.1): balok(m, -2.2, 2.2, y, y + .04, -2.3, -1.95, 'serat', bawah=True); [balok(m, x, x + .3, y + .04, y + .3, -2.25, -2.0, k) for x, k in zip((-2, -1.4, -.8, -.2, .4, 1, 1.6), ('hijau', 'biru', 'merah', 'krem', 'biru', 'hijau', 'emas'))]
    m.quad('cahaya', [V(-1.5, 2.59, -.4), V(1.5, 2.59, -.4), V(1.5, 2.59, .4), V(-1.5, 2.59, .4)], [(0, 0)] * 4); return m


def troli(lod=0):
    """troli koper"""
    m = Mesh(); balok(m, -.3, .3, .16, .2, -.45, .45, 'logam', bawah=True)
    for x in (-.28, .28): tabung(m, V(x, .2, -.45), V(x, 1.0, -.62), .018, 'logam', 5); [m.lathe(L6, [(.07, 0), (.07, .04), (0, .04)], 8, V(x, .08, z), (*mid('ban'), *mid('ban')), axis=NX, ref=NZ) for z in (-.35, .35)]
    tabung(m, V(-.28, 1.0, -.62), V(.28, 1.0, -.62), .025, 'merah', 6); balok(m, -.28, .28, .55, .6, -.6, -.4, 'logam', bawah=True); return m


# ---------------------------------------------------------------- perabot hotel (satu tingkat detail; dilihat di dalam ruangan)
def prb_ranjang():
    """ranjang tunggal 2 × 1 m; kepala di −x"""
    m = Mesh(); balok(m, -1.02, 1.02, .12, .34, -.5, .5, 'serat'); balok(m, -1.0, 1.0, .34, .56, -.48, .48, 'linen', .05)
    balok(m, -.25, 1.03, .3, .6, -.52, .52, 'linen', .05); balok(m, .1, 1.05, .28, .625, -.54, .54, 'selimut', .05); balok(m, -.95, -.52, .54, .7, -.34, .34, 'linen', .07); balok(m, -1.1, -1.02, 0, 1.15, -.56, .56, 'serat'); F = side_frame(NX, -1.02)
    for i in range(3): kotak(m, F, -.5 + i * .34, -.18 + i * .34, .66, 1.1, 0, .05, 'gorden' if False else 'krem')
    kotak(m, F, -.56, .56, 1.1, 1.15, 0, .06, 'emas')
    for x in (-.95, .95):
        for z in (-.45, .45): balok(m, x - .03, x + .03, 0, .12, z - .03, z + .03, 'kayu_tua')
    return m
def prb_sofa():
    m = Mesh(); balok(m, -1.3, 1.3, .1, .32, -.5, .48, 'polos'); balok(m, -1.3, 1.3, .3, .92, -.52, -.24, 'polos', .07)
    for s in (-1, 1): balok(m, *sorted((s * 1.3, s * 1.06)), .1, .66, -.5, .5, 'polos', .06); balok(m, *sorted((s * .02, s * 1.04)), .32, .5, -.26, .5, 'polos', .05); balok(m, *sorted((s * .08, s * .98)), .5, .86, -.3, -.12, 'polos', .06); [balok(m, s * 1.15 - .03, s * 1.15 + .03, 0, .1, z - .03, z + .03, 'kayu_tua') for z in (-.4, .4)]
    return m
def prb_kursi():
    m = Mesh(); balok(m, -.23, .23, .4, .48, -.22, .24, 'kursi', .03, bawah=True)
    for x in (-.2, .2): [balok(m, x - .02, x + .02, 0, .42, z - .02, z + .02, 'kayu') for z in (-.2, .2)]; balok(m, x - .02, x + .02, .42, .98, -.23, -.19, 'kayu')
    balok(m, -.2, .2, .6, .94, -.23, -.18, 'kursi', bawah=True); balok(m, -.22, .22, .94, 1.0, -.235, -.185, 'kayu', bawah=True); return m
def prb_meja():
    """meja satuan 1 × 1 × 1 m; diskala"""
    m = Mesh(); balok(m, -.5, .5, .9, 1, -.5, .5, 'serat', bawah=True); balok(m, -.46, .46, .8, .9, -.46, .46, 'kayu_tua')
    for x in (-.44, .44): [balok(m, x - .035, x + .035, 0, .82, z - .035, z + .035, 'kayu_tua') for z in (-.44, .44)]
    return m
def prb_nakas():
    m = Mesh(); balok(m, -.18, .18, .06, .5, -.17, .17, 'serat'); F = side_frame(NX, .18); [kotak(m, F, -.15, .15, y, y + .18, 0, .015, 'kayu') or kotak(m, F, -.04, .04, y + .08, y + .1, .015, .035, 'emas') for y in (.09, .29)]; putar(m, [(.07, .5), (.02, .53), (.02, .64)], 10, 'emas'); return m
def prb_lampu():
    m = Mesh(); putar(m, [(.2, 0), (.2, .03), (.03, .06), (.02, 1.45)], 14, 'emas'); return m
def prb_tanaman():
    m = Mesh(); putar(m, [(.2, 0), (.28, .48), (.3, .5), (.26, .5), (.25, .44)], 14, 'krem'); putar(m, [(.26, .45), (0, .46)], 14, 'tanah')
    for i in range(16):
        t = i * 2.4; el = .55 + (i % 4) * .24; L = .75 + (i % 3) * .28; d, s = V(math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, -math.sin(t)); c = lambda f: V(0, .45, 0) + d * (L * f * math.cos(el)) + V(0, L * f * math.sin(el) * 1.25 - .28 * f * f, 0); w = lambda f: .13 * math.sin(math.pi * min(1, .06 + f * .94)) + .004
        for j in range(5): a, b = j / 5, (j + 1) / 5; p = [c(a) - s * w(a), c(a) + s * w(a), c(b) + s * w(b), c(b) - s * w(b)]; uv = ((a, 0), (a, 1), (b, 1), (b, 0)); q4(m, [x - V(0, .006, 0) for x in p], 'daun_pot', uv); q4(m, p[::-1], 'daun_pot', uv[::-1])
    return m
def prb_koper():
    """koper tegak 0,46 × 0,75 × 0,26 m, warna netral supaya bisa diwarnai"""
    m = Mesh(); balok(m, -.23, .23, .06, .7, -.13, .13, 'polos', .03, bawah=True); F, B = side_frame(NZ, .13), side_frame(-NZ, .13)
    for G in (F, B): [kotak(m, G, x - .02, x + .02, .1, .66, 0, .012, 'polos') for x in (-.15, -.05, .05, .15)]
    for x in (-.1, .1): balok(m, x - .012, x + .012, .7, .94, -.1, -.08, 'logam')
    balok(m, -.12, .12, .93, .97, -.11, -.07, 'gelap', bawah=True); balok(m, -.07, .07, .7, .73, .0, .04, 'gelap')
    for x in (-.18, .18): [balok(m, x - .03, x + .03, 0, .06, z - .03, z + .03, 'ban') for z in (-.09, .09)]
    return m
def prb_rak_koper():
    m = Mesh()
    for x in (-.5, .5): tabung(m, V(x, 0, -.28), V(x, .48, .28), .02, 'kayu'); tabung(m, V(x, 0, .28), V(x, .48, -.28), .02, 'kayu')
    for z in (-.28, .28): balok(m, -.56, .56, .46, .5, z - .025, z + .025, 'kayu', bawah=True)
    for x in (-.36, -.12, .12, .36): balok(m, x - .04, x + .04, .49, .505, -.28, .28, 'gelap', bawah=True)
    return m
def prb_troli_hotel():
    m = Mesh(); balok(m, -.55, .55, .16, .24, -.3, .3, 'polos', bawah=True); q4(m, [V(-.52, .245, .27), V(.52, .245, .27), V(.52, .245, -.27), V(-.52, .245, -.27)], 'selimut')
    for x in (-.5, .5):
        for z in (-.26, .26): tabung(m, V(x, .2, z), V(x, 1.55, z * .3), .022, 'emas'); m.lathe(L6, [(.08, 0), (.08, .04), (0, .04)], 10, V(x, .08, z), (*mid('ban'), *mid('ban')), axis=NZ, ref=NX)
    tabung(m, V(-.5, 1.55, 0), V(.5, 1.55, 0), .025, 'emas', 8); return m
def prb_lift():
    """pintu lift selebar 2,2 m setinggi 2,5 m, menempel di dinding; menghadap +z"""
    m = Mesh(); F = side_frame(NZ, 0); q4(m, [F(-.95, 0, .04), F(.95, 0, .04), F(.95, 2.35, .04), F(-.95, 2.35, .04)], 'lift')
    for x in (-1.1, .95): kotak(m, F, x, x + .15, 0, 2.5, 0, .1, 'emas')
    kotak(m, F, -1.1, 1.1, 2.35, 2.55, 0, .1, 'emas'); kotak(m, F, 1.2, 1.36, 1.0, 1.35, 0, .03, 'logam'); m.box('cahaya', F, 1.25, 1.31, 1.18, 1.24, .03, .04, (0, 0, 1, 1)); kotak(m, F, -.25, .25, 2.6, 2.78, 0, .05, 'gelap'); m.box('cahaya', F, -.08, .08, 2.65, 2.73, .05, .055, (0, 0, 1, 1)); return m


TIGA = [bus, mobil, hotel_petak, hotel_toko, hotel_mahkota, hotel_pintu, kurma, kolom_palem, fasad_kaca, sabuk, tenda_haji]
SATU = [bus_dalam, kursi_bus, loket, bangku_tunggu, gerai, troli, prb_ranjang, prb_sofa, prb_kursi, prb_meja, prb_nakas, prb_lampu, prb_tanaman, prb_koper, prb_rak_koper, prb_troli_hotel, prb_lift]
objs = []
for f in TIGA:
    t = []
    for l in range(3): ob = to_object(f'{f.__name__}_lod{l}', f(l), M); objs.append(ob); t.append(tris(ob))
    print(f'{f.__name__:18s}', t, flush=True)
for f in SATU: ob = to_object(f.__name__, f(), M); objs.append(ob); print(f'{f.__name__:18s}', tris(ob), flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'layanan.blend'))
export(os.path.join(OUT, 'layanan.glb'), objs)

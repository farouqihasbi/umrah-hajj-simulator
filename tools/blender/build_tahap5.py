# Tahap 5: Masyair. Tenda Mina dan Arafah, jumrah dan jembatannya, Jabal Rahmah, gunung batu, lampu jalan, papan batas,
# tikar dan kerikil Muzdalifah, serta potongan masjid (Namirah dan Masy'aril Haram).
#
#   python tools/blender/build_tahap5.py <folder keluaran>          (modul bpy, Pillow, numpy)
# lalu salin masyair.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/masyair.glb
#
# Garis kaki Jabal Rahmah dibaca dari src/game/data/masyairOsm.ts (tools/data_masyair.py). Penataan modul: src/game/render/masyair/modules.ts.
# Modul: pivot di lantai, y ke atas, +z ke depan. Ukuran dan sumbernya: docs/UKURAN.md.
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import Atlas, Mesh, V, export, noise, pbr, save_set, side_frame, to_object, tris, world_frame

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
OSM = open(os.path.join(HERE, '../../src/game/data/masyairOsm.ts'), encoding='utf8').read()
KAKI = json.loads(re.search(r'RAHMAH = (\[.*?\]) as', OSM).group(1))
O, NZ = V(0, 0, 0), V(0, 0, 1)

# ---------------------------------------------------------------- atlas
A = Atlas(1024); LG = 150
SW = {'emas': ((222, 174, 74), 75, LG), 'putih': ((240, 238, 232), 90, 0), 'krem': ((226, 214, 186), 120, 0), 'abu': ((150, 152, 156), 110, 30), 'gelap': ((62, 66, 72), 120, 60), 'biru': ((28, 84, 150), 110, 0),
      'ungu': ((98, 52, 120), 110, 0), 'kuning': ((226, 182, 40), 110, 0), 'hijau': ((22, 92, 66), 110, 0), 'merah': ((140, 46, 40), 140, 0), 'cokelat': ((122, 96, 66), 170, 0), 'logam': ((196, 200, 204), 70, 170)}
for i, n in enumerate(SW): A.region(n, 966, i * 58, 52, 52)
A.region('atap', 0, 0, 480, 480); A.region('sisi', 490, 0, 460, 300); A.region('pintu', 490, 310, 460, 170); A.region('petak', 0, 490, 384, 512); A.region('beton', 394, 490, 260, 260); A.region('susun', 664, 490, 290, 260); A.region('pagar', 394, 760, 560, 60); A.region('tikar', 394, 830, 300, 180); A.region('kisi', 704, 830, 136, 180); A.region('daun', 850, 830, 104, 180)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def fill(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; rect(n, -2, -2, w + 2, hh + 2, col, h, r, m)
def line(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)


for n, (c, r, m) in SW.items(): fill(n, c, 128, r, m)
# atap kain PTFE: putih gading dengan sambungan dari puncak ke sudut dan tepi
fill('atap', (244, 243, 238), 130, 105)
for k in range(9):
    t = k / 8 * 480
    for p in ((t, 0), (t, 480), (0, t), (480, t)): line('atap', [(240, 240), p], 1.6 if k % 4 else 4, (222, 220, 212), 168, 105)
for q in (60, 120, 180): line('atap', [(q, q), (480 - q, q), (480 - q, 480 - q), (q, 480 - q), (q, q)], 1.4, (230, 228, 221), 150, 105)
line('atap', [(5, 5), (475, 5), (475, 475), (5, 475), (5, 5), (12, 5)], 9, (214, 211, 201), 185, 110)
# dinding tenda: panel kain berbingkai dan versi berpintu
for n, h in (('sisi', 300), ('pintu', 170)):
    fill(n, (238, 236, 228), 128, 120)
    for x in range(0, 461, 115): line(n, [(x, 0), (x, h)], 5, (206, 204, 196), 190, 110)
    rect(n, 0, h * .92, 460, h, (190, 184, 170), 118, 150); rect(n, 0, 0, 460, h * .05, (214, 211, 201), 180, 110)
    rng = np.random.default_rng(4)
    for x in rng.uniform(0, 460, 34): line(n, [(x, h * .08), (x + rng.uniform(-6, 6), h * .9)], 1.2, (228, 226, 218), 112, 125)
rect('pintu', 172, 26, 288, 157, (176, 170, 156), 100, 140); rect('pintu', 178, 32, 228, 157, (206, 202, 190), 112, 130); rect('pintu', 232, 32, 282, 157, (206, 202, 190), 112, 130)
# petak dinding masjid: lengkung runcing dengan kisi, pelipit atas
fill('petak', (238, 232, 218), 128, 120)
def ogive(x0, x1, y0, y1, k=14):
    m = (x0 + x1) / 2; w = x1 - x0; L = [(x0, y1), (x0, y0 + w * .62)]
    for i in range(1, k + 1): t = i / k; L.append((x0 + (m - x0) * (1 - math.cos(t * math.pi / 2)), y0 + w * .62 * (1 - math.sin(t * math.pi / 2)) - 0))
    return L + [(x1 + x0 - x, y) for x, y in L[::-1]]
A.poly(px('petak', ogive(84, 300, 96, 470)), (214, 203, 178), 150, 120, 0); A.poly(px('petak', ogive(102, 282, 118, 470)), (86, 74, 58), 70, 120, 0)
for x in range(114, 282, 24): line('petak', [(x, 210), (x, 470)], 4, (132, 112, 82), 110, 120)
for y in range(230, 470, 24): line('petak', [(104, y), (280, y)], 4, (132, 112, 82), 110, 120)
rect('petak', 0, 0, 384, 30, (222, 212, 188), 190, 110); rect('petak', 0, 36, 384, 44, SW['emas'][0], 190, 80, LG); rect('petak', 0, 478, 384, 512, (186, 180, 168), 170, 130)
for x in (0, 384): line('petak', [(x, 44), (x, 478)], 22, (244, 239, 227), 190, 110)
# beton cor dan dinding batu susun jumrah
fill('beton', (206, 203, 196), 128, 165)
for y in range(0, 261, 65): line('beton', [(0, y), (260, y)], 1.6, (184, 181, 174), 90, 170)
for x in range(0, 261, 130): line('beton', [(x, 0), (x, 260)], 1.6, (184, 181, 174), 90, 170)
fill('susun', (164, 156, 144), 100, 190); rng = np.random.default_rng(8)
for j in range(13):
    for i in range(-1, 9):
        x = i * 36 + (j % 2) * 18; t = int(rng.uniform(-14, 14)); a, b = max(0, x + 1.5), min(290, x + 34.5)
        if b > a: rect('susun', a, j * 20 + 1.5, b, j * 20 + 18.5, (186 + t, 178 + t, 165 + t), 150 + t, 185)
fill('pagar', (222, 218, 208), 128, 120); rect('pagar', 0, 0, 560, 8, (246, 243, 236), 190, 100); rect('pagar', 0, 52, 560, 60, (190, 186, 176), 170, 130)
for x in range(0, 561, 28): rect('pagar', x + 4, 14, x + 24, 47, (196, 191, 180), 90, 130)
fill('tikar', (150, 44, 46), 128, 200); rect('tikar', 10, 10, 290, 170, (188, 150, 84), 140, 200); rect('tikar', 18, 18, 282, 162, (126, 34, 40), 128, 200)
for x in range(34, 280, 24): line('tikar', [(x, 34), (x + 12, 90), (x, 146)], 3, (206, 172, 104), 150, 200)
fill('daun', (52, 80, 36), 90, 190); fill('kisi', (70, 78, 84), 70, 90, 120)
rng = np.random.default_rng(9)
for x, y, t in zip(rng.uniform(0, 104, 900), rng.uniform(0, 180, 900), rng.integers(-26, 34, 900)): a = min(98, x); b = min(174, y); rect('daun', a, b, a + 6, b + 5, (66 + int(t), 98 + int(t), 44 + int(t) // 2), 128 + int(t) * 3, 190)
for x in range(0, 137, 27): line('kisi', [(x, 0), (x, 180)], 5, (206, 208, 208), 180, 90, 90)
for y in range(0, 181, 30): line('kisi', [(0, y), (136, y)], 5, (206, 208, 208), 180, 90, 90)
atlas = A.bake(OUT, 'atlas_masyair', 2.0)

n = 512; hh = noise(n, 4, 31) * .42 + noise(n, 9, 32) * .28 + noise(n, 27, 33) * .2 + noise(n, 80, 34) * .1; ret = np.exp(-(np.abs(noise(n, 6, 35) - .5) / .022) ** 2)
t = np.clip(.66 + (hh - .5) * .85 - ret * .09, 0, 1)[..., None]
batu = save_set(OUT, 'batu_gunung', t * np.array([186, 150, 116]) + 16, hh - ret * .18, 212 - hh * 40, np.zeros((n, n)), 7, wrap=True)

M = {'masyair': pbr('masyair', atlas), 'batu': pbr('batu', batu), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .86, .6))}
uv = A.uv; S = {k: uv(k) for k in A.at}
mid = lambda k: ((S[k][0] + S[k][2]) / 2, (S[k][1] + S[k][3]) / 2)
at = lambda k, u, v: (S[k][0] + u * (S[k][2] - S[k][0]), S[k][1] + v * (S[k][3] - S[k][1]))
A4 = 'masyair'


def q4(m, pts, k, uvs=((0, 0), (1, 0), (1, 1), (0, 1))): m.quad(A4, pts, [at(k, *u) for u in uvs])


def tenda(w, d, eave, top, lod, door='pintu'):
    """satu tenda: empat dinding kain dan atap cekung yang naik ke satu puncak"""
    m = Mesh(); a, b = w / 2, d / 2; n = (10, 4, 2)[lod]; ov = .12 if lod < 2 else 0
    def roof(u, v):
        x, z = u * 2 - 1, 1 - v * 2; r = max(abs(x), abs(z)); r = r * .72 + min(1, math.hypot(x, z)) * .28 if r < 1 else 1
        return V(x * (a + ov), eave + (top - eave) * (1 - r) ** 1.55, z * (b + ov))
    m.grid(A4, n, n, roof, lambda u, v: at('atap', u, v))
    for i in range(4):
        nrm = (NZ, V(1, 0, 0), V(0, 0, -1), V(-1, 0, 0))[i]; L, off = (a, b) if i % 2 == 0 else (b, a); F = side_frame(nrm, off); k = door if i == 0 else 'sisi'
        q4(m, [F(-L, 0, 0), F(L, 0, 0), F(L, eave, 0), F(-L, eave, 0)], k)
        if lod == 0:
            m.box(A4, F, -L - ov, L + ov, eave - .22, eave + .03, 0, ov, S['putih'], back=True)
            for x in (-L, L): m.box(A4, F, x - .06, x + .06, 0, eave, 0, .05, S['logam'])
    if lod < 2: m.lathe(A4, [(.34, top - .34), (.30, top - .05), (.08, top + .10), (0, top + .42)] if lod == 0 else [(.32, top - .3), (0, top + .3)], (10, 5)[lod], O, S['logam'])
    if lod == 0:                                            # pendingin udara di belakang
        F = side_frame(V(0, 0, -1), b); m.box(A4, F, a - 1.7, a - .6, .25, 1.35, 0, .7, S['logam']); q4(m, [F(a - 1.6, .35, .705), F(a - .7, .35, .705), F(a - .7, 1.25, .705), F(a - 1.6, 1.25, .705)], 'kisi')
    return m


def oval(m, mat, a, b, prof, n, k, rep=1):
    """dinding lonjong: prof = [(tambahan jari-jari, tinggi)]"""
    L = len(prof) - 1
    def fn(u, v): r, h = prof[round(v * L)]; t = u * 2 * math.pi; return V(math.sin(t) * (a + r), h, math.cos(t) * (b + r))
    m.grid(mat, n, L, fn, lambda u, v: at(k, (u * rep) % 1 if u < 1 else 1, v))


JA, JB = 13.0, 1.7                                          # setengah panjang dan setengah tebal dinding jumrah
CA, CB = 17.5, 8.0                                          # setengah panjang dan lebar bak
def jumrah(lod):
    """dinding jumrah lonjong setinggi satu lantai di dalam bak; kerikil jatuh ke corong di dasarnya"""
    m = Mesh(); n = (48, 20, 10)[lod]; H = 12.0
    # dinding batu susun: UV diulang per petak supaya batunya tidak melar
    rows, cols = ((4, 24), (2, 10), (1, 6))[lod]
    for j in range(rows):
        for i in range(cols):
            s = n // cols if lod == 0 else 1
            for e in range(s):
                u0, u1 = (i + e / s) / cols, (i + (e + 1) / s) / cols; P = lambda u, h: V(math.sin(u * 2 * math.pi) * JA, h, math.cos(u * 2 * math.pi) * JB)
                h0, h1 = H * j / rows, H * (j + 1) / rows; q4(m, [P(u0, h0), P(u1, h0), P(u1, h1), P(u0, h1)], 'susun', ((e / s, 0), ((e + 1) / s, 0), ((e + 1) / s, 1), (e / s, 1)))
    oval(m, A4, CA, CB, [(.35, 0), (.35, 1.1), (.18, 1.25), (-.18, 1.25), (-.3, 1.1), (-1.6, .5), (-6.3, .05)] if lod == 0 else [(.35, 0), (.35, 1.2), (-.3, 1.2), (-6.3, .05)] if lod == 1 else [(.35, 0), (.35, 1.2), (-6.3, .1)], n, 'beton', 1)
    if lod < 2: oval(m, A4, CA, CB, [(.37, .86), (.37, 1.0)], n, 'emas')
    return m


def kolom(lod):
    """kolom jembatan setinggi satu lantai (12 m), melebar ke atas"""
    m = Mesh(); n = (16, 8, 4)[lod]; q = math.pi / n
    p = [(1.35, 0), (1.35, .6), (1.1, .8), (1.1, 8.6), (1.3, 9.6), (2.0, 10.6), (3.0, 11.2)] if lod == 0 else [(1.2, 0), (1.1, 8.6), (3.0, 11.2)] if lod == 1 else [(1.3, 0), (1.3, 11.2)]
    m.lathe(A4, p, n, O, S['beton'], turn=q); return m


def tepi(lod):
    """tepi lantai jembatan sepanjang 8 m: balok muka 1,9 m dan pagar 1,2 m; y = 0 di permukaan lantai, +z ke luar"""
    m = Mesh(); F = side_frame(NZ, 0); w = 4.0
    q4(m, [F(-w, -1.9, .5), F(w, -1.9, .5), F(w, 0, .5), F(-w, 0, .5)], 'beton'); q4(m, [F(-w, 0, .5), F(w, 0, .5), F(w, 1.2, .5), F(-w, 1.2, .5)], 'pagar')
    q4(m, [F(w, 0, .2), F(-w, 0, .2), F(-w, 1.2, .2), F(w, 1.2, .2)], 'pagar')
    if lod < 2:
        m.quad(A4, [F(-w, 1.2, .5), F(w, 1.2, .5), F(w, 1.2, .2), F(-w, 1.2, .2)], [mid('putih')] * 4); m.quad(A4, [F(w, -1.9, .5), F(-w, -1.9, .5), F(-w, -1.9, -1), F(w, -1.9, -1)], [mid('beton')] * 4)
    if lod == 0: m.box(A4, F, -w, w, 1.28, 1.36, .3, .4, S['logam'], back=True); m.box(A4, F, -w, w, -.25, .02, .5, .62, S['putih'])
    return m


def kanopi(lod):
    """atap kain di atas jumrah: lonjong 1 × 1 (diskala ke ukuran peta), tiga puncak pada sumbunya, tinggi 14 m"""
    m = Mesh(); nu, nv = ((48, 12), (24, 6), (12, 3))[lod]
    def fn(u, v):
        t = u * 2 * math.pi; r = 1 - v; x, z = math.sin(t) * r * .5, math.cos(t) * r * .5
        h = max(math.exp(-(((x - c) / .13) ** 2 + (z / .2) ** 2)) for c in (-.27, 0, .27)); edge = .5 + .5 * math.cos(t * 12)
        return V(x, 5.2 + 1.6 * (1 - r) + 7 * h ** .8 - (.9 * edge if v == 0 else 0), z)
    f = lambda u, v: at('atap', .5 + math.sin(u * 6.283) * (1 - v) * .49, .5 + math.cos(u * 6.283) * (1 - v) * .49)
    m.grid(A4, nu, nv, fn, f); m.grid(A4, nu, nv, lambda u, v: fn(1 - u, v) - V(0, .4, 0), lambda u, v: f(1 - u, v))
    return m


def tiang_kanopi(lod):
    m = Mesh(); m.lathe(A4, [(.42, 0), (.30, 13.6), (.5, 13.8), (0, 14.4)], (10, 6, 4)[lod], O, S['putih']); return m


def eskalator(lod):
    """menara eskalator: silinder berjari-jari 20 m, inti kaca berkisi dan pita lantai miring"""
    m = Mesh(); n = (32, 16, 8)[lod]; H = 50.0
    for j in range(4 if lod < 2 else 1):
        y0, y1 = (j * 12, j * 12 + 12) if lod < 2 else (0, 48)
        for i in range(n):
            P = lambda k, h, r: V(math.sin(k / n * 2 * math.pi) * r, h, math.cos(k / n * 2 * math.pi) * r)
            q4(m, [P(i, y0, 18), P(i + 1, y0, 18), P(i + 1, y1, 18), P(i, y1, 18)], 'kisi')
    oval(m, A4, 18, 18, [(1.4, 46.6), (1.9, 47.0), (1.9, 49.4), (.6, H)], n, 'putih')
    m.lathe(A4, [(18.6, H), (9, H + 2.2), (0, H + 3)], n, O, S['krem'])
    if lod < 2:
        for j in range(4): oval(m, A4, 18, 18, [(0, j * 12), (1.2, j * 12 + .1), (1.2, j * 12 + 1.7), (0, j * 12 + 1.8)] if lod == 0 else [(.8, j * 12), (.8, j * 12 + 1.7)], n, 'beton')
        for i in range(12):
            t = i * math.pi / 6; F = side_frame(V(math.sin(t), 0, math.cos(t)), 18.2); m.box(A4, F, -.6, .6, 0, 47, 0, 1.3, S['putih'])
    return m


def rock(x, z, s, seeds):
    """derau punggung batu 0..1"""
    v = 0; a = .5
    for k in range(5):
        f = s * 2 ** k; p, q = seeds[k]; r = 1 - abs(math.sin(x * f + p + 1.7 * math.sin(z * f * .8 + q)) * .6 + math.sin(z * f * 1.1 + q * 1.3 + 1.3 * math.sin(x * f * .7 + p)) * .4); v += a * r; a *= .5
    return v


def gunung(lod):
    """punggung bukit granit 240 × 130 m setinggi ±70 m, latar lembah"""
    m = Mesh(); nu, nv = ((44, 22), (18, 9), (9, 5))[lod]; sd = np.random.default_rng(5).uniform(0, 6.28, (5, 2))
    def fn(u, v):
        x, z = (u * 2 - 1) * 120, (1 - v * 2) * 65; e = (1 - (u * 2 - 1) ** 2) ** .7 * max(0, 1 - abs(v * 2 - 1) ** 1.6) ** .9
        return V(x + 6 * math.sin(v * 9), -2 + 72 * e * (.45 + .75 * rock(x, z, .022, sd)), z + 5 * math.sin(u * 13))
    m.grid('batu', nu, nv, fn, lambda u, v: (u * 12, v * 7)); return m


def jabal_rahmah(lod):
    """bukit Jabal Rahmah: kaki dari peta OSM, tinggi 65 m, tangga ke puncak, tembok rendah dan tugu putih 7 m"""
    m = Mesh(); nu, nv = ((112, 30), (56, 14), (28, 7))[lod]; H = 65.0; sd = np.random.default_rng(12).uniform(0, 6.28, (5, 2)); N = len(KAKI)
    def reach(t):
        dx, dz = math.sin(t), math.cos(t); best = 20
        for i in range(N):
            (ax, az), (bx, bz) = KAKI[i], KAKI[(i + 1) % N]; ex, ez = bx - ax, bz - az; det = dx * -ez + ex * dz
            if abs(det) < 1e-9: continue
            s = (ax * -ez + ex * az) / det; k = (dx * az - dz * ax) / det
            if s > 0 and -1e-6 <= k <= 1 + 1e-6: best = max(best, s)
        return best
    foot = [sum(reach((i + j * .5) / 180 * 2 * math.pi) for j in range(-3, 4)) / 7 for i in range(180)]
    def R(t): k = (t / (2 * math.pi) * 180) % 180; i = int(k) % 180; k = k % 180; return foot[i] + (foot[(i + 1) % 180] - foot[i]) * (k - i)
    TOP = 9.0
    def hgt(x, z):
        d = math.hypot(x, z)
        if d <= TOP: return H
        f = min(1, (d - TOP) / (R(math.atan2(x, z)) - TOP)); base = (1 - f ** 1.3) ** 1.15; g = min(1, f * 6) * min(1, (1 - f) * 7)
        return H * base + g * (13 * rock(x, z, .055, sd) - 6)
    def fn(u, v):
        t = u * 2 * math.pi; d = R(t) * (1 - v); x, z = math.sin(t) * d, math.cos(t) * d; return V(x, hgt(x, z) if v else -1.0, z)
    def tex(u, v): p = fn(u, v); return p.x / 17 + p.y / 30, p.z / 17 - p.y / 30      # diproyeksikan dari atas supaya tidak tertarik ke puncak
    m.grid('batu', nu, nv, fn, tex)
    W = world_frame(V(0, H, 0)); m.box(A4, W, -5.2, 5.2, -5.2, 5.2, 0, .5, S['krem'])
    if lod < 2:
        n = (28, 12)[lod]; m.lathe(A4, [(8.6, H - .4), (8.6, H + .57), (8.3, H + .57), (8.3, H)], n, O, S['krem'])
    m.box(A4, W, -.9, .9, -.9, .9, .5, 7.5, S['putih'])
    if lod == 0: m.box(A4, W, -1.5, 1.5, -1.5, 1.5, .5, .95, S['putih']); m.box(A4, W, -1.05, 1.05, -1.05, 1.05, 7.3, 7.5, S['putih'])
    # tangga selebar 4 m dari kaki selatan ke puncak
    t0 = .17; L = R(t0) - 2; k = (88, 44, 14)[lod]; dx, dz = math.sin(t0), math.cos(t0); sx, sz = dz, -dx
    P = lambda d, s, y: V(dx * d + sx * s, y, dz * d + sz * s)
    ys = [max(hgt(dx * (L + (8.6 - L) * i / k) + sx * s, dz * (L + (8.6 - L) * i / k) + sz * s) for s in (-2, 0, 2)) + .25 for i in range(k + 1)]
    for i in range(1, k + 1): ys[i] = max(ys[i], ys[i - 1])
    for i in range(k):
        d0, d1 = L + (8.6 - L) * i / k, L + (8.6 - L) * (i + 1) / k; y = ys[i + 1]; yb = ys[i] if i else -.5
        ym = yb + (y - yb) * (.3 if lod < 2 else 0)                    # kaki anak tangga dibuat gelap supaya terbaca dari bawah
        if lod < 2: m.quad(A4, [P(d0, -2, yb), P(d0, 2, yb), P(d0, 2, ym), P(d0, -2, ym)], [mid('cokelat')] * 4)
        m.quad(A4, [P(d0, -2, ym), P(d0, 2, ym), P(d0, 2, y), P(d0, -2, y)], [mid('krem')] * 4); m.quad(A4, [P(d0, -2, y), P(d0, 2, y), P(d1, 2, y), P(d1, -2, y)], [mid('putih')] * 4)
        for s in (-2, 2): p = [P(d0, s, y - 5), P(d1, s, y - 5), P(d1, s, y), P(d0, s, y)]; m.quad(A4, p if s > 0 else p[::-1], [mid('krem')] * 4)
        if lod == 0:
            for s in (-2, 2): F = lambda u, v, d, s=s, y=y, c=(d0 + d1) / 2: P(c + u, s + v, y + d); i % 3 == 0 and m.box(A4, F, -.04, .04, -.04, .04, 0, 1, S['logam'])
    return m


def lampu(lod):
    """lampu jalan 12 m berlengan dua"""
    m = Mesh(); n = (10, 6, 3)[lod]; m.lathe(A4, [(.26, 0), (.26, .5), (.14, .7), (.08, 11.6)] if lod == 0 else [(.18, 0), (.08, 11.6)], n, O, S['logam'])
    F = side_frame(NZ, 0)
    for s in (1, -1):
        if lod < 2: m.box(A4, F, min(0, s * 1.9), max(0, s * 1.9), 11.5, 11.6, -.05, .05, S['logam'], back=True)
        a, b = sorted((s * 1.2, s * 2.3)); m.box(A4, F, a, b, 11.55, 11.72, -.2, .2, S['gelap'], back=True)
        m.quad('cahaya', [V(a, 11.54, -.17), V(b, 11.54, -.17), V(b, 11.54, .17), V(a, 11.54, .17)])
    return m


def papan(k):
    """papan batas kawasan: bidang berwarna 8 × 3 m di atas dua tiang (tulisan dipasang di permainan)"""
    def f(lod):
        m = Mesh(); F = side_frame(NZ, 0)
        for x in (-3.4, 3.4): m.box(A4, F, x - .14, x + .14, 0, 8, -.14, .14, S['logam'], back=True)
        m.box(A4, F, -4, 4, 5, 8, .14, .3, S[k], back=True)
        if lod == 0: m.box(A4, F, -4.1, 4.1, 7.9, 8.1, .1, .36, S['putih'], back=True); m.box(A4, F, -4.1, 4.1, 4.9, 5.1, .1, .36, S['putih'], back=True)
        return m
    return f


def pohon(lod):
    """pohon mimba Arafah setinggi 7 m: batang bercabang dan beberapa gumpalan daun"""
    m = Mesh(); r = np.random.default_rng(6); n, k = ((9, 6), (6, 4), (5, 3))[lod]
    m.lathe(A4, [(.28, 0), (.2, 1.2), (.17, 3.2)], (8, 5, 3)[lod], O, S['cokelat'])
    pts = [(0, 5.6, 0, 1.9)] + [(math.sin(a) * 1.7, 4.4 + (i % 2) * .7, math.cos(a) * 1.7, 1.35) for i, a in enumerate(np.arange(5) * 1.257)]
    for x, y, z, rad in pts[:(6, 6, 1)[lod]]:
        if lod == 2: y, rad = 4.9, 2.7
        if lod == 0 and x: m.lathe(A4, [(.09, 0), (.05, 2.0)], 4, V(0, 2.8, 0), S['cokelat'], axis=V(x, y - 2.8, z).normalized(), ref=V(x, y - 2.8, z).normalized().cross(V(.3, 1, .2)).normalized())
        j = r.uniform(.8, 1.15, (k + 1, n + 1)); j[:, n] = j[:, 0]; j[0] = j[0, 0]; j[k] = j[k, 0]
        def leaf(u, v):
            t, p = -u * 2 * math.pi, v * math.pi; q = rad * j[round(v * k), round(u * n)]; return V(x + math.sin(p) * math.cos(t) * q, y - math.cos(p) * q * .78, z + math.sin(p) * math.sin(t) * q)
        m.grid(A4, n, k, leaf, lambda u, v: at('daun', u, v))
    return m


def tikar(lod):
    m = Mesh(); q4(m, [V(-1, .03, .6), V(1, .03, .6), V(1, .03, -.6), V(-1, .03, -.6)], 'tikar')
    if lod == 0: m.lathe(A4, [(.13, -.55), (.13, .55)], 8, V(.8, .16, 0), S['krem'], axis=V(0, 0, 1)); m.box(A4, world_frame(V(-.7, .03, .1)), -.22, .22, -.16, .16, 0, .34, S['hijau'])
    return m


def kerikil(lod):
    """sebaran kerikil sebesar biji kacang sampai batu kecil dalam lingkaran 1 m"""
    m = Mesh(); r = np.random.default_rng(3)
    for i in range((26, 9, 3)[lod]):
        a, d, s = r.uniform(0, 6.28), math.sqrt(r.uniform(0, 1)), r.uniform(.012, .035) * (1, 1.5, 2.4)[lod]; c = V(math.sin(a) * d, s * .5, math.cos(a) * d)
        p = [c + V(math.sin(k * 2.094 + a) * s, -s * .4, math.cos(k * 2.094 + a) * s) for k in range(3)]; q = c + V(0, s * .7, 0)
        for k in range(3): m.quad('batu', [p[k], p[(k + 1) % 3], q], [(0, 0), (.1, 0), (.05, .1)])
    return m


def dinding_masjid(lod):
    """petak dinding masjid 6 × 10 m berlengkung runcing"""
    m = Mesh(); F = side_frame(NZ, 0); q4(m, [F(-3, 0, 0), F(3, 0, 0), F(3, 10, 0), F(-3, 10, 0)], 'petak')
    if lod == 0:
        m.box(A4, F, -3, 3, 9.35, 10, 0, .3, S['putih']); m.box(A4, F, -3, 3, 0, .6, 0, .22, S['abu'])
        for x in (-2.86, 2.86): m.box(A4, F, x - .14, x + .14, .6, 9.35, 0, .2, S['putih'])
    return m


def menara_masyair(lod):
    """menara 60 m (diskala untuk Masy'aril Haram): kaki persegi, batang segi delapan, dua balkon, puncak runcing"""
    m = Mesh(); n = (16, 8, 5)[lod]; e = 8 if lod < 2 else 4; q = math.pi / e
    m.lathe(A4, [(3.6, 0), (3.6, 15), (3.0, 16)] if lod < 2 else [(3.4, 0), (3.2, 16)], 4, O, S['putih'], turn=math.pi / 4)
    m.lathe(A4, [(2.1, 16), (2.0, 33)], e, O, S['krem'], turn=q); m.lathe(A4, [(1.65, 35), (1.5, 48)], e, O, S['putih'], turn=q)
    for y, r in ((33, 2.0), (48, 1.5)):
        m.lathe(A4, [(r, y - 1.6), (r + 1.2, y), (r + 1.2, y + 1.2), (r + 1.05, y + 1.2), (r + 1.05, y + .1), (r - .5, y + .1)] if lod == 0 else [(r, y - 1.6), (r + 1.2, y), (r + 1.2, y + 1.2), (0, y + 1.2)], n, O, S['krem'])
        if lod < 2: m.lathe(A4, [(r + 1.22, y + 1.0), (r + 1.22, y + 1.2)], n, O, S['emas'])
    m.lathe(A4, [(1.0, 48), (1.0, 53), (1.35, 53.4), (1.2, 55), (.3, 58), (0, 58.4)] if lod < 2 else [(1.2, 48), (1.2, 53), (0, 58.4)], n, O, S['putih'])
    if lod < 2: m.lathe(A4, [(.10, 58), (.26, 58.7), (.08, 59.2), (0, 60)], 6, O, S['emas'])
    if lod == 0:
        for y in (3, 8.5):
            for i in range(4): F = side_frame(V(math.sin(i * math.pi / 2), 0, math.cos(i * math.pi / 2)), 2.55); m.box(A4, F, -.7, .7, y, y + 3.6, 0, .06, S['cokelat'])
    return m


def kubah_masyair(lod):
    """kubah berjari-jari 1 dengan tambur, diskala"""
    m = Mesh(); n, k = ((28, 10), (14, 5), (8, 3))[lod]; m.lathe(A4, [(1.04, 0), (1.04, .28), (1, .3)], n, O, S['krem'])
    m.lathe(A4, [(math.cos(i / k * math.pi / 2) * (1 + .06 * math.sin(i / k * math.pi)), .3 + .96 * math.sin(i / k * math.pi / 2)) for i in range(k + 1)], n, O, S['putih'])
    if lod < 2: m.lathe(A4, [(.03, 1.25), (.07, 1.36), (.02, 1.45), (0, 1.6)], 6, O, S['emas']); m.lathe(A4, [(1.06, .2), (1.06, .26)], n, O, S['emas'])
    return m


MOD = {'tenda': lambda l: tenda(8, 8, 2.7, 5.6, l), 'tenda_arafah': lambda l: tenda(12, 8, 2.8, 4.9, l), 'jumrah': jumrah, 'kolom': kolom, 'tepi': tepi, 'kanopi': kanopi, 'tiang_kanopi': tiang_kanopi, 'eskalator': eskalator,
       'gunung': gunung, 'jabal_rahmah': jabal_rahmah, 'lampu_jalan': lampu, 'papan_mina': papan('biru'), 'papan_muzdalifah': papan('ungu'), 'papan_arafah': papan('kuning'), 'pohon': pohon, 'tikar': tikar, 'kerikil': kerikil,
       'dinding_masjid': dinding_masjid, 'menara_masyair': menara_masyair, 'kubah_masyair': kubah_masyair}
objs = [to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 1) for v in o.dimensions])
export(os.path.join(OUT, 'masyair.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'masyair.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'masyair.glb')))

# Tahap 6a: Masjid Nabawi dan Masjid Dzul Hulaifah (Bir Ali).
#
#   python tools/blender/build_tahap6_nabawi.py <folder keluaran>          (modul bpy, Pillow, numpy)
# lalu salin nabawi.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/nabawi.glb
#
# Penataan modul: src/game/render/madinah/nabawiModules.ts. Modul: pivot di lantai, y ke atas, +z ke luar. Ukuran dan sumbernya: docs/UKURAN.md.
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from asetlib import Atlas, Mesh, V, export, pbr, side_frame, to_object, tris, world_frame

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
O, NX, NZ = V(0, 0, 0), V(1, 0, 0), V(0, 0, 1)

# ---------------------------------------------------------------- atlas
A = Atlas(1024); LG = 150
SW = {'emas': ((214, 170, 80), 75, LG), 'putih': ((244, 240, 230), 95, 0), 'gading': ((236, 228, 208), 115, 0), 'granit': ((186, 172, 154), 120, 0), 'gelap': ((60, 58, 56), 120, 40), 'hijau': ((34, 118, 74), 95, 0),
      'perak': ((184, 189, 194), 100, 25), 'perunggu': ((122, 88, 48), 90, 120), 'kayu': ((92, 60, 34), 130, 0), 'krem': ((226, 206, 172), 150, 0), 'air': ((110, 170, 200), 30, 0), 'biru': ((40, 92, 130), 90, 0), 'merah': ((120, 34, 40), 190, 0), 'logam': ((198, 202, 206), 70, 160)}
for i, n in enumerate(SW): A.region(n, 966, i * 58, 52, 52)
for n, *r in (('jendela', 0, 0, 256, 512), ('pintu', 262, 0, 150, 300), ('plafon', 418, 0, 256, 256), ('kain', 680, 0, 256, 256), ('blok', 262, 306, 200, 206), ('marmer', 468, 262, 200, 200), ('hujrah', 674, 262, 262, 200), ('selang', 0, 518, 640, 44),
              ('kapital', 0, 568, 256, 70), ('tambur', 262, 568, 160, 160), ('kisi', 428, 568, 120, 240), ('bata', 554, 568, 240, 240), ('plakat', 0, 644, 256, 48), ('petak', 0, 700, 256, 320), ('kubahdalam', 262, 734, 160, 160), ('rak', 800, 468, 136, 100), ('sisik', 800, 574, 136, 136)): A.region(n, *r)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def rect(n, x0, y0, x1, y1, col, h=128, r=110, m=0): A.poly(px(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), col, h, r, m)
def fill(n, col, h=128, r=110, m=0): _, _, w, hh = A.at[n]; rect(n, -2, -2, w + 2, hh + 2, col, h, r, m)
def line(n, pts, w, col, h=128, r=110, m=0): A.line(px(n, pts), w, col, h, r, m)
EM = (SW['emas'][0], 185, 75, LG); BR = ((122, 88, 48), 170, 90, 120)


def busur(x0, x1, y0, y1, k=16):
    """garis bukaan lengkung lancip, y ke bawah: puncak di y0, kaki di y1"""
    m, a = (x0 + x1) / 2, (x1 - x0) / 2; r = a * 1.25; P = []
    for i in range(k + 1): x = -math.cos(i / k * math.pi); P.append((m + a * x, y0 + r * (1 - lancip(abs(x)))))
    return [(x0, y1)] + P + [(x1, y1)]


def lancip(x):
    """tinggi lengkung 0..1 pada jarak x dari sumbunya (0..1): lengkung lancip"""
    return .86 * math.sqrt(max(0, 1 - x * x)) + .14 * (1 - x)


def bintang(n, cx, cy, r, w, c, *a):
    for q in (0, math.pi / 4): p = [(cx + r * math.cos(q + i * math.pi / 2 + .785), cy + r * math.sin(q + i * math.pi / 2 + .785)) for i in range(5)]; line(n, p, w, c, *a)


for n, (c, r, m) in SW.items(): fill(n, c, 128, r, m)
rng = np.random.default_rng(3)
# balok granit dan marmer
for n, w, h, bw, bh, base, dv in (('blok', 200, 206, 50, 34, (222, 208, 184), 9), ('bata', 240, 240, 40, 20, (232, 214, 182), 11)):
    fill(n, base, 100, 150)
    for j in range(h // bh + 1):
        for i in range(-1, w // bw + 1):
            t = int(rng.uniform(-dv, dv)); x = i * bw + (j % 2) * bw / 2; a, b = max(0, x + 1), min(w, x + bw - 1)
            if b > a: rect(n, a, j * bh + 1, b, min(h, j * bh + bh - 1), tuple(q + t for q in base), 140, 135)
fill('marmer', (244, 241, 234), 128, 60)
for _ in range(16):
    x, y = rng.uniform(0, 200, 2); p = [(x, y)]
    for _ in range(7): x, y = min(199, max(0, x + rng.uniform(4, 26))), min(199, max(0, y + rng.uniform(-14, 18))); p.append((x, y))
    line('marmer', p, .9, (222, 218, 210), 126, 60)
# batu lengkung berselang gelap terang (ciri lengkung Masjid Nabawi)
for i in range(16): rect('selang', i * 40, 0, i * 40 + 40, 44, (242, 236, 222) if i % 2 else (92, 86, 82), 135, 100); line('selang', [(i * 40, 0), (i * 40, 44)], 1.4, (150, 142, 130), 90, 120)
# kisi perunggu berpola bintang
fill('kisi', (46, 58, 62), 70, 60, 60)
for y in range(0, 240, 40):
    for x in range(0, 120, 40): bintang('kisi', x + 20, y + 20, 19, 3.2, *BR)
for x in (0, 40, 80, 120): line('kisi', [(x, 0), (x, 240)], 4, *BR)
# petak dinding luar Masjid Nabawi 6 × 12 m
_, _, W, H = A.at['jendela']; fill('jendela', (222, 208, 184), 120, 125)
for j in range(16):
    for i in range(-1, 6): t = int(rng.uniform(-7, 7)); x = i * 50 + (j % 2) * 25; a, b = max(0, x + 1), min(W, x + 49); b > a and rect('jendela', a, j * 32 + 1, b, j * 32 + 31, (222 + t, 208 + t, 184 + t), 138, 130)
rect('jendela', 52, 128, 204, 470, (236, 228, 208), 150, 100); A.poly(px('jendela', busur(60, 196, 150, 460)), (242, 236, 222), 165, 100, 0)
for i in range(17):
    a0, a1 = [-math.cos(k / 17 * math.pi) for k in (i, i + 1)]; p = lambda a, s: (128 + a * s, 150 + 85 * (68 / 68) - (85 + (s - 68)) * lancip(abs(a)) + 0)
    A.poly(px('jendela', [p(a0, 68), p(a1, 68), p(a1, 54), p(a0, 54)]), (92, 86, 82) if i % 2 == 0 else (242, 236, 222), 165, 100, 0)
A.poly(px('jendela', busur(76, 180, 166, 452)), (46, 58, 62), 70, 60, 60)
for y in range(226, 452, 26):
    for x in range(76, 180, 26): bintang('jendela', x + 13, y + 13, 12, 2, *BR)
for x in (76, 102, 128, 154, 180): line('jendela', [(x, 210), (x, 452)], 2.4, *BR)
rect('jendela', 0, 0, 256, 36, (240, 234, 220), 175, 100); rect('jendela', 0, 40, 256, 46, *EM); rect('jendela', 0, 478, 256, 512, (150, 138, 124), 170, 110)
for x in (0, 256): line('jendela', [(x, 46), (x, 478)], 40, (236, 228, 208), 170, 110)
# daun pintu kayu berhias bintang emas
fill('pintu', (98, 62, 34), 120, 110); rect('pintu', 8, 8, 142, 292, (84, 52, 28), 140, 100)
for y in (52, 150, 248): bintang('pintu', 75, y, 40, 4, *EM); bintang('pintu', 75, y, 24, 3, *EM); A.poly(px('pintu', [(75 + 10 * math.cos(t * .785), y + 10 * math.sin(t * .785)) for t in range(8)]), *EM)
for y in (4, 100, 200, 296): line('pintu', [(2, y), (148, y)], 5, *EM)
for x in (4, 146): line('pintu', [(x, 0), (x, 300)], 5, *EM)
# langit-langit berpetak, kain payung, bagian dalam kubah
fill('plafon', (244, 240, 230), 170, 110); rect('plafon', 26, 26, 230, 230, (232, 222, 200), 120, 110); rect('plafon', 38, 38, 218, 218, (242, 238, 228), 150, 110)
for r, w in ((86, 5), (58, 4), (30, 4)): bintang('plafon', 128, 128, r, w, *EM)
for q in (26, 230): line('plafon', [(q, 26), (q, 230)], 3, *EM); line('plafon', [(26, q), (230, q)], 3, *EM)
A.poly(px('plafon', [(128 + 14 * math.cos(t * .785), 128 + 14 * math.sin(t * .785)) for t in range(8)]), (40, 92, 130), 160, 90, 0)
fill('kain', (247, 243, 232), 128, 130)
for q, c, w in ((10, (206, 172, 104), 5), (22, (72, 112, 132), 3), (34, (206, 172, 104), 2.5), (80, (228, 218, 194), 2), (104, (206, 172, 104), 2.5)): line('kain', [(q, q), (256 - q, q), (256 - q, 256 - q), (q, 256 - q), (q, q), (q + 8, q)], w, c, 140, 130)
for i in range(9): t = i * 32; [line('kain', [(128, 128), p], 1.3, (226, 219, 202), 150, 130) for p in ((t, 0), (t, 256), (0, t), (256, t))]
for i in range(13):
    for p in ((8 + i * 20, 57), (8 + i * 20, 199), (57, 8 + i * 20), (199, 8 + i * 20)):
        if 50 < p[0] < 206 and 50 < p[1] < 206: bintang('kain', *p, 8, 1.6, (150, 172, 176), 135, 130)
fill('kubahdalam', (238, 226, 198), 128, 110)
for i in range(8):
    x = i * 20
    A.poly(px('kubahdalam', [(x + 2, 150), (x + 18, 150), (x + 16, 60), (x + 10, 30), (x + 4, 60)]), (46, 104, 128), 110, 100, 0); line('kubahdalam', [(x + 2, 150), (x + 4, 60), (x + 10, 30), (x + 16, 60), (x + 18, 150)], 2, *EM); bintang('kubahdalam', x + 10, 106, 7, 1.6, *EM)
rect('kubahdalam', 0, 152, 160, 160, *EM); rect('kubahdalam', 0, 0, 160, 14, *EM)
# tambur Kubah Hijau: jendela lengkung berbingkai
fill('tambur', (240, 234, 220), 128, 115); rect('tambur', 0, 0, 160, 10, *EM); rect('tambur', 0, 150, 160, 160, *EM)
for i in range(4): x = i * 40; A.poly(px('tambur', busur(x + 8, x + 32, 34, 134)), (206, 194, 168), 160, 110, 0); A.poly(px('tambur', busur(x + 12, x + 28, 42, 130)), (30, 56, 48), 70, 60, 0); line('tambur', [(x + 20, 46), (x + 20, 130)], 1.6, *BR); line('tambur', [(x + 12, 92), (x + 28, 92)], 1.6, *BR)
# kisi kamar makam: hijau berbingkai emas, tanpa tulisan
fill('hujrah', (22, 74, 50), 90, 100, 30)
for y in range(0, 200, 20):
    for x in range(0, 250, 20): bintang('hujrah', x + 10, y + 10, 8.5, 1.8, (62, 140, 92), 150, 90, 60)
for x in (2, 87, 174, 260): line('hujrah', [(x, 0), (x, 200)], 7, *EM)
for y in (3, 60, 197): line('hujrah', [(0, y), (262, y)], 6, *EM)
# mahkota tiang kuningan, plakat kaligrafi kosong, rak sandal
fill('kapital', *EM)
for i in range(13): x = i * 20; A.poly(px('kapital', [(x + 2, 66), (x + 10, 12), (x + 18, 66)]), (178, 132, 54), 120, 85, LG); line('kapital', [(x, 66), (x + 10, 8), (x + 20, 66)], 2, (238, 202, 116), 215, 65, LG)
fill('plakat', (24, 66, 60), 118, 120); line('plakat', [(3, 3), (253, 3), (253, 45), (3, 45), (3, 3)], 4, *EM); x, y, w, h = A.at['plakat']; A.text((x + w / 2, y + h / 2), 'perlu aset kaligrafi', 18, (222, 190, 120))
fill('rak', (92, 60, 34), 90, 130)
for y in (0, 25, 50, 75, 97): rect('rak', 0, y, 136, y + 4, (138, 96, 58), 180, 120)
for j in range(4):
    for i in range(8): rect('rak', i * 17 + 2, j * 25 + 16, i * 17 + 14, j * 25 + 24, [(52, 40, 34), (120, 82, 50), (40, 46, 56), (150, 134, 112)][(i * 5 + j) % 4], 130, 150)
# lembaran timbal berpetak untuk permukaan kubah (warna netral, dipakai Kubah Hijau dan kubah perak lewat dua baris)
fill('sisik', (42, 108, 74), 128, 100)
for x in range(0, 137, 17): line('sisik', [(x, 0), (x, 136)], 2, (24, 94, 58), 180, 100)
for j in range(8):
    for i in range(8): line('sisik', [(i * 17, j * 17 + (i % 2) * 8), (i * 17 + 17, j * 17 + (i % 2) * 8)], 1.2, (28, 102, 64), 100, 110)
# petak dinding Bir Ali: bata plester krem dengan relung lengkung
fill('petak', (232, 214, 182), 120, 150)
for j in range(20):
    for i in range(-1, 8): t = int(rng.uniform(-8, 8)); x = i * 36 + (j % 2) * 18; a, b = max(0, x + .8), min(256, x + 35); b > a and rect('petak', a, j * 16 + .8, b, j * 16 + 15, (232 + t, 214 + t, 182 + t), 136, 150)
A.poly(px('petak', busur(48, 208, 84, 306)), (240, 228, 202), 165, 130, 0); A.poly(px('petak', busur(62, 194, 100, 306)), (206, 184, 148), 90, 150, 0); A.poly(px('petak', busur(104, 152, 150, 250)), (70, 62, 52), 60, 120, 0)
for y in range(172, 250, 13): line('petak', [(104, y), (152, y)], 2.4, (150, 116, 74), 120, 120)
for x in (116, 128, 140): line('petak', [(x, 158), (x, 250)], 2.4, (150, 116, 74), 120, 120)
rect('petak', 0, 0, 256, 16, (242, 232, 208), 180, 130); rect('petak', 0, 28, 256, 32, (206, 184, 148), 90, 140); rect('petak', 0, 308, 256, 320, (196, 176, 146), 160, 150)
atlas = A.bake(OUT, 'atlas_nabawi', 2.0)

M = {'nabawi': pbr('nabawi', atlas), 'cahaya': pbr('cahaya', color=(1, .95, .84), rough=.4, emit=(1, .86, .6))}
S = {k: A.uv(k) for k in A.at}; A6 = 'nabawi'
mid = lambda k: ((S[k][0] + S[k][2]) / 2, (S[k][1] + S[k][3]) / 2)
at = lambda k, u, v: (S[k][0] + u * (S[k][2] - S[k][0]), S[k][1] + v * (S[k][3] - S[k][1]))


# ---------------------------------------------------------------- alat bentuk
def q4(m, pts, k, uvs=((0, 0), (1, 0), (1, 1), (0, 1)), mat=A6): m.quad(mat, pts, [at(k, *u) for u in uvs])
def flat(m, pts, k, mat=A6): m.quad(mat, pts, [mid(k)] * len(pts))
def kotak(m, F, u0, u1, v0, v1, d0, d1, k, back=False): m.box(A6, F, u0, u1, v0, v1, d0, d1, S[k], back=back)


def ubin(m, F, u0, u1, v0, v1, d, k, sz=3.0, mirror=False):
    """bidang tegak yang diisi ulang tekstur k tiap sz meter"""
    nu, nv = max(1, round((u1 - u0) / sz)), max(1, round((v1 - v0) / sz))
    for j in range(nv):
        for i in range(nu): a, b = u0 + (u1 - u0) * i / nu, u0 + (u1 - u0) * (i + 1) / nu; c, e = v0 + (v1 - v0) * j / nv, v0 + (v1 - v0) * (j + 1) / nv; q4(m, [F(a, c, d), F(b, c, d), F(b, e, d), F(a, e, d)], k)


def lengkung(hw, spring, rise, n):
    return [(-hw * math.cos(i / n * math.pi), spring + rise * lancip(abs(math.cos(i / n * math.pi)))) for i in range(n + 1)]


def muka(m, F, w, top, hw, spring, rise, d, n, k, ring=None, sz=3.0, y0=0.0):
    """dinding selebar ±w setinggi top dengan bukaan lengkung lancip ±hw; ring = lebar hiasan batu berselang"""
    U = lambda u, v: ((u / sz) % 1.0001, (v / sz) % 1.0001); P = lengkung(hw, spring, rise, n)
    for a, b in ((-w, -hw), (hw, w)):
        if b - a > .02: ubin(m, F, a, b, y0, spring, d, k, sz); q4(m, [F(a, spring, d), F(b, spring, d), F(b, top, d), F(a, top, d)], k)
    for (x0, a0), (x1, a1) in zip(P, P[1:]): q4(m, [F(x0, a0, d), F(x1, a1, d), F(x1, top, d), F(x0, top, d)], k, (((x0 + hw) / (2 * hw), (a0 - spring) / (top - spring)), ((x1 + hw) / (2 * hw), (a1 - spring) / (top - spring)), ((x1 + hw) / (2 * hw), 1), ((x0 + hw) / (2 * hw), 1)))
    if ring:
        R = lengkung(hw + ring, spring, rise + ring, n); e = d + .05
        for i in range(n): t0, t1 = i / n, (i + 1) / n; q4(m, [F(*P[i], e), F(*P[i + 1], e), F(*R[i + 1], e), F(*R[i], e)], 'selang', ((t0, 0), (t1, 0), (t1, 1), (t0, 1)))


def rongga(m, F, hw, spring, rise, d0, d1, n, k, y0=0.0):
    """sisi dalam bukaan lengkung dari d1 (depan) ke d0 (belakang)"""
    P = [(-hw, y0)] + lengkung(hw, spring, rise, n) + [(hw, y0)]
    for (x0, a0), (x1, a1) in zip(P, P[1:]): flat(m, [F(x0, a0, d1), F(x0, a0, d0), F(x1, a1, d0), F(x1, a1, d1)], k)


def cincin(m, prof, n, k, rep=1, at0=O, turn=0.0, mat=A6):
    """benda putar yang tekstur k-nya diulang rep kali mengelilingi sumbu; prof = [(jari-jari, tinggi)] dari bawah ke atas"""
    L = len(prof) - 1; hs = [0]
    for (r0, h0), (r1, h1) in zip(prof, prof[1:]): hs.append(hs[-1] + math.hypot(r1 - r0, h1 - h0))
    P = lambda i, j: at0 + V(math.sin(i / n * 2 * math.pi + turn) * prof[j][0], prof[j][1], math.cos(i / n * 2 * math.pi + turn) * prof[j][0])
    for j in range(L):
        for i in range(n):
            u0 = (i * rep / n) % 1; u1 = u0 + rep / n; v0, v1 = hs[j] / hs[-1], hs[j + 1] / hs[-1]
            q4(m, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], k, ((u0, v0), (min(1, u1), v0), (min(1, u1), v1), (u0, v1)), mat)


def putar(m, prof, n, k, at0=O, turn=0.0, mat=A6): m.lathe(mat, prof, n, at0, (*mid(k), *mid(k)), turn=turn)


def kubah(r, h, n, lean=1.0):
    """profil kubah: naik tegak lalu meruncing halus di puncak"""
    return [(max(.001, r * math.cos(t) * (1 - .08 * math.sin(t) ** 6)), h * math.sin(t) ** lean) for t in (i / n * math.pi / 2 for i in range(n + 1))]


def mustaka(m, y, s, lod):
    """bola-bola emas dan bulan sabit"""
    if lod == 2: putar(m, [(.35 * s, y), (0, y + 3 * s)], 4, 'emas'); return
    n = (8, 5)[lod]
    putar(m, [(.5 * s, y - .2 * s), (.62 * s, y + .3 * s), (.12 * s, y + .9 * s), (.4 * s, y + 1.3 * s), (.1 * s, y + 1.75 * s), (.06 * s, y + 2.6 * s)], n, 'emas')
    c, R, k = V(0, y + 3.3 * s, 0), .7 * s, (12, 6)[lod]
    P = lambda i, q: c + V(math.sin(a(i)) * (R - q[0] * w(i)), -math.cos(a(i)) * (R - q[0] * w(i)), q[1] * w(i)); a = lambda i: (-.8 + 1.6 * i / k) * math.pi; w = lambda i: .16 * s * math.sin(math.pi * i / k) + .015 * s
    sec = [(-1, 0), (0, .8), (1, 0), (0, -.8)]
    for i in range(k):
        for j in range(4): flat(m, [P(i, sec[j]), P(i + 1, sec[j]), P(i + 1, sec[(j + 1) % 4]), P(i, sec[(j + 1) % 4])], 'emas')


def bidang(p, r, y0, y1, n, k, m, sudut=8, turn=0.0):
    """jendela semu datar di sekeliling batang"""
    for i in range(n): F = side_frame(V(math.sin(i / n * 2 * math.pi + turn), 0, math.cos(i / n * 2 * math.pi + turn)), r); q4(m, [F(-p, y0, 0), F(p, y0, 0), F(p, y1, 0), F(-p, y1, 0)], k)


# ---------------------------------------------------------------- Masjid Nabawi
def nb_dinding(lod):
    """petak dinding luar 6 × 12 m setebal 1,5 m: relung lengkung berkisi perunggu, pilaster, pelipit dan gerigi"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); T = .75
    if lod:
        q4(m, [F(-3, 0, T), F(3, 0, T), F(3, 12, T), F(-3, 12, T)], 'jendela'); q4(m, [B(-3, 0, T), B(3, 0, T), B(3, 12, T), B(-3, 12, T)], 'marmer' if lod == 2 else 'jendela'); flat(m, [F(-3, 12, T), F(3, 12, T), F(3, 12, -T), F(-3, 12, -T)], 'gading')
        if lod == 1: kotak(m, F, -3, 3, 11.1, 12.1, T, T + .4, 'gading'); kotak(m, F, -3, 3, 0, .9, T, T + .15, 'granit')
        return m
    muka(m, F, 3, 12, 1.75, 6.2, 2.3, T, 14, 'blok', .42); rongga(m, F, 1.75, 6.2, 2.3, T - .5, T, 14, 'gading')
    ubin(m, F, -1.75, 1.75, .9, 8.4, T - .5, 'kisi', 1.75); kotak(m, F, -1.75, 1.75, 0, .9, T - .5, T - .05, 'marmer')
    for x in (-3, 3): a, b = (x, x + .45) if x < 0 else (x - .45, x); kotak(m, F, a, b, .9, 11, T, T + .22, 'gading'); kotak(m, F, a - .06, b + .06, 10.2, 10.7, T, T + .32, 'emas')
    kotak(m, F, -3, 3, 0, .9, T, T + .3, 'granit'); kotak(m, F, -3, 3, 11, 11.5, T, T + .35, 'gading'); kotak(m, F, -3, 3, 11.5, 12, T, T + .6, 'putih'); kotak(m, F, -3, 3, 10.75, 10.9, T, T + .12, 'emas')
    for i in range(4): x = -2.25 + i * 1.5; kotak(m, F, x - .4, x + .4, 12, 12.7, T - .1, T + .5, 'putih', True); kotak(m, F, x - .2, x + .2, 12.7, 13.05, T, T + .4, 'putih', True)
    # sisi dalam: marmer dengan relung dangkal
    ubin(m, B, -3, 3, 1.1, 12, T, 'marmer', 3); kotak(m, B, -3, 3, 0, 1.1, T, T + .12, 'granit'); kotak(m, B, -3, 3, 8.8, 9.1, T, T + .1, 'emas')
    muka(m, side_frame(-NZ, .12), 2.1, 9, 1.6, 5.8, 2.1, T, 10, 'marmer', .38, y0=1.1); flat(m, [F(-3, 12, T), F(3, 12, T), F(3, 12, -T), F(-3, 12, -T)], 'gading'); return m


def nb_gerbang(lod):
    """portal gerbang selebar 10 m setinggi 14,6 m: bukaan lengkung lancip 7 m, daun pintu kayu terbuka ke dalam, plakat kaligrafi kosong"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); n = (18, 8, 4)[lod]; T = 1.25; hw, sp, rs = 3.6, 5.4, 3.2
    for G in (F, B): muka(m, G, 5, 14, hw, sp, rs, T, n, 'blok', .55 if lod < 2 else None)
    rongga(m, F, hw, sp, rs, -T, T, n, 'gading'); flat(m, [F(-5, 14, T), F(5, 14, T), F(5, 14, -T), F(-5, 14, -T)], 'putih')
    for s in (-1, 1): G = side_frame(V(s, 0, 0), 5); flat(m, [G(-T, 0, 0), G(T, 0, 0), G(T, 14, 0), G(-T, 14, 0)], 'gading')
    q4(m, [F(-3, 10.4, T + .1), F(3, 10.4, T + .1), F(3, 11.5, T + .1), F(-3, 11.5, T + .1)], 'plakat')
    for s in (-1, 1):                                        # daun pintu tegak lurus dinding, menjorok ke dalam
        for q in (-1, 1): G = side_frame(V(q, 0, 0), s * q * (hw - .1) + .07); a, b = (T, T + 3.3) if q < 0 else (-T - 3.3, -T); q4(m, [G(a, 0, 0), G(b, 0, 0), G(b, 6.6, 0), G(a, 6.6, 0)], 'pintu', ((0, 0), (1, 0), (1, 1), (0, 1)))
    if lod < 2:
        for s in (-1, 1): kotak(m, F, s * 4.55 - .4, s * 4.55 + .4, 0, 13, T, T + .3, 'gading'); kotak(m, F, s * 4.55 - .5, s * 4.55 + .5, 0, 1, T, T + .4, 'granit')
        for G in (F, B): kotak(m, G, -5, 5, 13, 13.4, T, T + .3, 'emas'); kotak(m, G, -5.1, 5.1, 13.4, 14, T, T + .55, 'putih')
    if lod == 0:
        kotak(m, F, -3.15, 3.15, 10.25, 10.4, T, T + .2, 'emas'); kotak(m, F, -3.15, 3.15, 11.5, 11.65, T, T + .2, 'emas')
        for i in range(7): x = -4.2 + i * 1.4; kotak(m, F, x - .42, x + .42, 14, 14.8, -.3, .3, 'putih', True); kotak(m, F, x - .2, x + .2, 14.8, 15.2, -.25, .25, 'putih', True)
        for s in (-1, 1): m.box('cahaya', F, s * 4.55 - .16, s * 4.55 + .16, 4.6, 5.3, T + .3, T + .6, (0, 0, 1, 1), back=True); kotak(m, F, s * 4.55 - .22, s * 4.55 + .22, 5.3, 5.45, T + .28, T + .68, 'perunggu', True)
    return m


def geser(G, c):
    """bingkai sisi G digeser sejauh c sepanjang u"""
    return lambda u, v, d: G(u + c, v, d)


def gerbang_besar(lod, doors, domes=False):
    """balok gerbang yang menonjol 6 m dari garis dinding (z = 0, +z ke luar): muka gerbang setinggi 14 m berpintu `doors`, satu pintu tiap petak 6 m,
    daun pintu 3 × 6 m (sumber: docs/UKURAN.md) terbuka ke dalam; diapit dua menara pintu 6 × 9,75 m setinggi 16,5 m yang masing-masing berpintu samping
    (digambar tertutup). Sisi dalam terbuka ke ruang salat. domes: tujuh kubah Gerbang Raja Fahd. Tinggi, hiasan dan susunan kubah ESTIMASI."""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); n = (12, 6, 3)[lod]; Wf = doors * 3.0; Z0, Z1, top, tt = 5.4, 6.6, 14.0, 16.5
    xs = [(i - (doors - 1) / 2) * 6.0 for i in range(doors)]

    def daun(x, za, zb):                                       # daun pintu tegak lurus muka gerbang, terlihat dari dua sisi
        Gp, Gn = side_frame(NX, x), side_frame(-NX, -x)
        q4(m, [Gp(-zb, 0, .03), Gp(-za, 0, .03), Gp(-za, 6, .03), Gp(-zb, 6, .03)], 'pintu'); q4(m, [Gn(za, 0, .03), Gn(zb, 0, .03), Gn(zb, 6, .03), Gn(za, 6, .03)], 'pintu')

    def kubah_kecil(c, r):
        k = (12, 8, 4)[lod]; putar(m, [(r * 1.05, 0), (r * 1.05, .7), (r, .76)], k, 'gading', c); putar(m, [(a, .76 + b) for a, b in kubah(r, r * 1.02, (6, 4, 2)[lod])], k, 'putih', c)
        if lod < 2: putar(m, [(.1, r * 1.02 + .7), (.16, r * 1.02 + 1.0), (.03, r * 1.02 + 1.25), (0, r * 1.02 + 1.9)], 5, 'emas', c)

    for cx in xs:
        Fc, Bc = geser(F, cx), geser(B, -cx)
        if lod == 2:
            q4(m, [Fc(-3, 0, Z1), Fc(3, 0, Z1), Fc(3, top, Z1), Fc(-3, top, Z1)], 'blok'); q4(m, [Fc(-1.5, 0, Z1 + .03), Fc(1.5, 0, Z1 + .03), Fc(1.5, 7.4, Z1 + .03), Fc(-1.5, 7.4, Z1 + .03)], 'gelap')
            q4(m, [Bc(-3, 0, -Z0), Bc(3, 0, -Z0), Bc(3, top, -Z0), Bc(-3, top, -Z0)], 'marmer'); continue
        muka(m, Fc, 3, top, 1.5, 6.0, 1.7, Z1, n, 'blok', .32 if lod == 0 else None); muka(m, Bc, 3, top, 1.5, 6.0, 1.7, -Z0, n, 'marmer')
        rongga(m, Fc, 1.5, 6.0, 1.7, Z0, Z1, n, 'gading')
        q4(m, [Fc(-1.5, 6, 6.0), Fc(1.5, 6, 6.0), Fc(1.5, 7.75, 6.0), Fc(-1.5, 7.75, 6.0)], 'kisi'); q4(m, [Bc(-1.5, 6, -6.0), Bc(1.5, 6, -6.0), Bc(1.5, 7.75, -6.0), Bc(-1.5, 7.75, -6.0)], 'kisi')
        kotak(m, Fc, -1.5, 1.5, 5.92, 6.06, Z0 + .15, Z1 - .15, 'emas', True)
        for sd in (-1, 1): daun(cx + sd * 1.44, Z0 - 1.5, Z0)
        if lod == 0:
            for q in (-3, 3): kotak(m, Fc, q - .34, q + .34, 0, 13.2, Z1, Z1 + .26, 'gading'); kotak(m, Fc, q - .44, q + .44, 0, 1.0, Z1, Z1 + .36, 'granit')
            for i in range(4): x = -2.25 + i * 1.5; kotak(m, Fc, x - .45, x + .45, top, top + .7, Z0 + .3, Z1 - .3, 'putih', True)
    if lod < 2:
        kotak(m, F, -Wf, Wf, 13.2, 13.5, Z1, Z1 + .26, 'emas'); kotak(m, F, -Wf, Wf, 13.5, top, Z1, Z1 + .42, 'putih')
        q4(m, [F(-2, 9.2, Z1 + .06), F(2, 9.2, Z1 + .06), F(2, 10.1, Z1 + .06), F(-2, 10.1, Z1 + .06)], 'plakat')
        if lod == 0: kotak(m, F, -2.15, 2.15, 9.05, 9.2, Z1, Z1 + .16, 'emas'); kotak(m, F, -2.15, 2.15, 10.1, 10.25, Z1, Z1 + .16, 'emas')
    flat(m, [F(-Wf, top, Z1), F(Wf, top, Z1), F(Wf, top, Z0), F(-Wf, top, Z0)], 'putih')
    for sd in (-1, 1):                                         # menara pintu
        c = sd * (Wf + 3); Fc, Bc = geser(F, c), geser(B, -c); Go, Gi = side_frame(V(sd, 0, 0), Wf + 6), side_frame(V(-sd, 0, 0), -Wf); sz = 3 if lod < 2 else 9
        uo = (-9, .75) if sd > 0 else (-.75, 9); ui = (-.75, 9) if sd > 0 else (-9, .75)
        ubin(m, Fc, -3, 3, 0, tt, 9, 'blok', sz); ubin(m, Go, *uo, 0, tt, 0, 'blok', sz); ubin(m, Gi, *ui, 0, tt, 0, 'marmer', sz); ubin(m, Bc, -3, 3, 0, tt, .75, 'marmer', sz)
        flat(m, [Fc(-3, tt, 9), Fc(3, tt, 9), Fc(3, tt, -.75), Fc(-3, tt, -.75)], 'putih')
        for h in (-1, 1): a, b = (-1.5, 0) if h < 0 else (0, 1.5); q4(m, [Fc(a, 0, 9.04), Fc(b, 0, 9.04), Fc(b, 6, 9.04), Fc(a, 6, 9.04)], 'pintu', ((0, 0), (1, 0), (1, 1), (0, 1)) if h < 0 else ((1, 0), (0, 0), (0, 1), (1, 1)))
        if lod < 2:
            q4(m, [Fc(-1.5, 6, 9.04), Fc(1.5, 6, 9.04), Fc(1.5, 7.6, 9.04), Fc(-1.5, 7.6, 9.04)], 'kisi'); q4(m, [Fc(-1.1, 9.6, 9.04), Fc(1.1, 9.6, 9.04), Fc(1.1, 13, 9.04), Fc(-1.1, 13, 9.04)], 'kisi')
            kotak(m, Fc, -3.08, 3.08, tt - 1.0, tt - .7, 9, 9.26, 'emas'); kotak(m, Fc, -1.7, 1.7, 7.6, 7.78, 9, 9.2, 'emas')
        if lod == 0:
            for q in (-1.62, 1.62): kotak(m, Fc, q - .12, q + .12, 0, 7.6, 9, 9.2, 'emas')
            for i in range(4): x = -2.25 + i * 1.5; kotak(m, Fc, x - .45, x + .45, tt, tt + .7, 8.4, 9, 'putih', True)
        if domes: kubah_kecil(V(c, tt, 4.1), 2.3)
    if domes:
        for cx in xs: kubah_kecil(V(cx, 13.1, 2.9), 2.75 if cx == 0 else 2.2)
    return m


def nb_gerbang5(lod): return gerbang_besar(lod, 5)
def nb_gerbang3(lod): return gerbang_besar(lod, 3)
def nb_gerbang_fahd(lod): return gerbang_besar(lod, 5, True)


def nb_eskalator(lod):
    """bangunan eskalator ke atap, 15 × 9 m setinggi 12,5 m (diskala ke tapaknya di peta): berlapis marmer, tiga bukaan lengkung di muka (+z)
    yang memperlihatkan dua eskalator; bentuknya ESTIMASI. Atap belum bisa didatangi di permainan"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); n = (10, 6, 3)[lod]; hx, hz, H = 7.5, 4.5, 12.5; sz = 3 if lod < 2 else 9
    ubin(m, B, -hx, hx, 0, H, hz, 'marmer', sz)
    for sd in (-1, 1): ubin(m, side_frame(V(sd, 0, 0), hx), -hz, hz, 0, H, 0, 'marmer', sz)
    for cx in (-5, 0, 5):
        Fc = geser(F, cx)
        if lod == 2: q4(m, [Fc(-2.5, 0, hz), Fc(2.5, 0, hz), Fc(2.5, H, hz), Fc(-2.5, H, hz)], 'marmer'); q4(m, [Fc(-1.8, 0, hz + .03), Fc(1.8, 0, hz + .03), Fc(1.8, 5.6, hz + .03), Fc(-1.8, 5.6, hz + .03)], 'gelap'); continue
        muka(m, Fc, 2.5, H, 1.8, 4.4, 1.5, hz, n, 'marmer', .3 if lod == 0 else None); rongga(m, Fc, 1.8, 4.4, 1.5, hz - .6, hz, n, 'gading')
    if lod == 2: return m
    q4(m, [F(-hx, 0, hz - 2.9), F(hx, 0, hz - 2.9), F(hx, 6.4, hz - 2.9), F(-hx, 6.4, hz - 2.9)], 'gelap')
    for z0 in (hz - 1.0, hz - 2.0):                              # dua eskalator berdampingan, naik dari kiri ke kanan
        z1 = z0 - .8; flat(m, [V(-6, 0, z0), V(6, 6.2, z0), V(6, 6.2, z1), V(-6, 0, z1)], 'granit')
        q4(m, [V(-6, 0, z0), V(6, 6.2, z0), V(6, 7.1, z0), V(-6, .9, z0)], 'logam'); flat(m, [V(-6, .9, z0 + .05), V(6, 7.1, z0 + .05), V(6, 7.1, z0 - .05), V(-6, .9, z0 - .05)], 'gelap')
    kotak(m, F, -hx, hx, 7.3, 7.6, hz, hz + .14, 'emas')
    if lod == 0:
        kotak(m, F, -hx, hx, 0, .9, hz, hz + .12, 'granit')
        for q in (-7.5, -2.5, 2.5, 7.5): kotak(m, F, q - .3, q + .3, 0, 7.3, hz, hz + .2, 'gading')
    return m


def nb_layanan(lod):
    """bangunan layanan halaman (toilet dan tempat wudu, bernomor 201–236 di peta): tapak 15 × 15 m (diskala ke tapaknya di peta),
    setinggi 7 m. Muka utara dan selatan berbukaan lengkung menuju eskalator turun, muka timur dan barat berjendela kisi;
    tinggi dan bentuknya ESTIMASI, belum dari foto"""
    m = Mesh(); n = (10, 6, 3)[lod]; h, H = 7.5, 7.0; sz = 3 if lod < 2 else 9
    for nrm in (NZ, -NZ):
        F = side_frame(nrm, 0)
        for cx in (-5, 0, 5):
            Fc = geser(F, cx)
            if lod == 2: q4(m, [Fc(-2.5, 0, h), Fc(2.5, 0, h), Fc(2.5, H, h), Fc(-2.5, H, h)], 'marmer'); q4(m, [Fc(-1.7, 0, h + .03), Fc(1.7, 0, h + .03), Fc(1.7, 4.4, h + .03), Fc(-1.7, 4.4, h + .03)], 'gelap'); continue
            muka(m, Fc, 2.5, H, 1.7, 3.4, 1.3, h, n, 'marmer', .3 if lod == 0 else None); rongga(m, Fc, 1.7, 3.4, 1.3, h - 1.2, h, n, 'gading')
        if lod == 2: continue
        q4(m, [F(-h, 0, h - 1.2), F(h, 0, h - 1.2), F(h, 5, h - 1.2), F(-h, 5, h - 1.2)], 'gelap')
        kotak(m, F, -h, h, H - .5, H - .2, h, h + .14, 'emas')
        if lod == 0:
            kotak(m, F, -h, h, 0, .8, h, h + .12, 'granit')
            for q in (-7.5, -2.5, 2.5, 7.5): kotak(m, F, q - .3, q + .3, 0, H - .5, h, h + .2, 'gading')
    for sd in (-1, 1):
        G = side_frame(V(sd, 0, 0), h); ubin(m, G, -h, h, 0, H, 0, 'marmer', sz)
        if lod == 2: continue
        for cx in (-5, 0, 5): q4(m, [G(cx - 1.4, 1.6, .05), G(cx + 1.4, 1.6, .05), G(cx + 1.4, 5.0, .05), G(cx - 1.4, 5.0, .05)], 'kisi')
        kotak(m, G, -h, h, H - .5, H - .2, 0, .14, 'emas')
    flat(m, [V(-h, H, h), V(h, H, h), V(h, H, -h), V(-h, H, -h)], 'putih')
    if lod == 0:
        for nrm in (NZ, -NZ, V(1, 0, 0), V(-1, 0, 0)):
            F = side_frame(nrm, h)
            for q in range(-7, 8, 2): kotak(m, F, q - .5, q + .5, H, H + .7, -.25, 0, 'gading', True)
    return m


def nb_pilar(lod):
    """pilar gerbang pagar halaman: batu 1,2 × 1,2 m setinggi 5 m beralas granit dan bermahkota lentera; bentuk dan ukurannya ESTIMASI"""
    m = Mesh(); W = world_frame()
    kotak(m, W, -.6, .6, -.6, .6, 0, 5, 'gading')
    if lod == 2: return m
    kotak(m, W, -.75, .75, -.75, .75, 0, .6, 'granit'); kotak(m, W, -.75, .75, -.75, .75, 4.6, 5, 'putih')
    if lod == 0: putar(m, [(.3, 5), (.42, 5.5), (.3, 6.0), (0, 6.5)], 8, 'emas')
    return m


def nb_tiang(lod):
    """tiang marmer perluasan Raja Fahd: alas berkisi kuningan, mahkota kuningan bercahaya, awal lengkung di 5,6 m (sumber: docs/UKURAN.md);
    garis tengah badan 0,78 m dan alas 1,4 m adalah pendekatan dari foto, bukan ukuran bersumber"""
    m = Mesh(); n = (16, 8, 4)[lod]
    if lod == 2: putar(m, [(.52, 0), (.38, 1.4), (.36, 4.7), (.66, 5.6)], 4, 'putih', turn=math.pi / 4); return m
    q = math.pi / 8; cincin(m, [(.7, 0), (.7, .35), (.62, .42), (.62, 1.25), (.53, 1.4)], 8, 'granit', 8, turn=q)
    cincin(m, [(.635, .55), (.635, 1.12)], 8, 'kisi', 4, turn=q); cincin(m, [(.39, 1.35), (.36, 4.4)], n, 'marmer', 2)
    if lod == 0: putar(m, [(.45, 1.4), (.45, 1.5), (.4, 1.6)], n, 'emas'); putar(m, [(.43, 4.36), (.43, 4.5), (.38, 4.56)], n, 'emas')
    cincin(m, [(.4, 4.5), (.45, 4.95), (.7, 5.4)], n, 'kapital', 2); kotak(m, world_frame(), -.6, .6, -.6, .6, 5.38, 5.6, 'putih'); putar(m, [(.48, 4.12), (.48, 4.3)], n, 'putih', mat='cahaya'); return m


def nb_lengkung(lod):
    """lengkung lancip batu berselang di antara dua tiang berjarak 6 m: awal lengkung 5,6 m, dinding di atasnya sampai langit-langit 12,55 m"""
    m = Mesh(); n = (20, 8, 4)[lod]; F, B = side_frame(NZ, 0), side_frame(-NZ, 0); hw, sp, rs = 2.4, 5.6, 2.9
    for G in (F, B): muka(m, G, 3, 12.5, hw, sp, rs, .4, n, 'marmer', .5 if lod < 2 else None, y0=sp)
    if lod < 2: rongga(m, F, hw, sp, rs, -.4, .4, n, 'gading', sp)
    if lod == 0:
        for G in (F, B): kotak(m, G, -3, 3, 11.9, 12.05, .4, .5, 'emas')
    return m


def nb_plafon(lod):
    """langit-langit berpetak 6 × 6 m di 12,55 m (tinggi ruang dari sumber); hanya terlihat dari bawah"""
    m = Mesh(); n = (2, 1, 1)[lod]; w = 6 / n; y = 12.55
    for i in range(n):
        for j in range(n):
            x, z = -3 + i * w, -3 + j * w; D = lambda a, b, h: V(x + a * w, y + h, z + b * w)
            if lod: q4(m, [D(0, 0, 0), D(1, 0, 0), D(1, 1, 0), D(0, 1, 0)], 'plafon'); continue
            e = .12; ring = [(0, 0), (1, 0), (1, 1), (0, 1)]; inn = [(e, e), (1 - e, e), (1 - e, 1 - e), (e, 1 - e)]
            q4(m, [D(*p, .3) for p in inn], 'plafon', inn)
            for k in range(4): a, b, c, d = ring[k], ring[(k + 1) % 4], inn[(k + 1) % 4], inn[k]; q4(m, [D(*a, 0), D(*b, 0), D(*c, 0), D(*d, 0)], 'plafon', (a, b, c, d)); flat(m, [D(*d, 0), D(*c, 0), D(*c, .3), D(*d, .3)], 'emas')
    return m


def nb_lampu(lod):
    """lampu gantung bundar bergaris tengah 3,2 m, tergantung dari 11,9 m"""
    m = Mesh(); n = (16, 8, 5)[lod]; y = 7.4
    putar(m, [(1.6, y), (1.6, y + .28), (1.48, y + .34)], n, 'emas'); putar(m, [(0, y - .3), (.6, y - .22), (1.2, y - .06), (1.56, y + .02)], n, 'emas', mat='cahaya')
    if lod < 2:
        putar(m, [(.05, y - .3), (.05, 11.95)], 4, 'emas')
        for i in range(4): t = i * math.pi / 2; p, q = V(math.sin(t) * 1.5, y + .3, math.cos(t) * 1.5), V(0, y + 2.2, 0); s = V(math.cos(t), 0, -math.sin(t)) * .03; flat(m, [p - s, p + s, q + s, q - s], 'emas'); flat(m, [p + s, p - s, q - s, q + s], 'emas')
    if lod == 0:
        for i in range(16): t = i * math.pi / 8; putar(m, [(.0, y + .3), (.1, y + .42), (.09, y + .62), (0, y + .7)], 5, 'emas', V(math.sin(t) * 1.54, 0, math.cos(t) * 1.54), mat='cahaya')
    return m


def kubah_geser(lod):
    """kubah geser di atas petak 18 × 18 m: rangka persegi dan kubah berjari-jari 7,35 m yang puncaknya 3,55 m di atas atap dan 16,65 m di atas lantai
    (sumber: docs/UKURAN.md); y = 0 di permukaan atap, langit-langit ruang di -0,55"""
    m = Mesh(); n = (32, 16, 8)[lod]; W = world_frame(); r = 7.35; C = -.55
    kotak(m, W, -9, 9, -9, 9, C, .5, 'gading')
    if lod < 2: kotak(m, W, -9.2, 9.2, -9.2, 9.2, .42, .62, 'putih'); cincin(m, [(8.1, .55), (7.9, .95), (7.6, 1.05)], 16 if lod == 0 else 8, 'tambur', 4 if lod == 0 else 2, turn=math.pi / 16)
    y0 = 1.0 if lod < 2 else .5; P = [(a, y0 + b) for a, b in kubah(r, 3.55 - y0, (12, 6, 3)[lod])]
    cincin(m, P, n, 'marmer', n // 8 if lod < 2 else 2)
    if lod < 2: putar(m, [(r + .25, .98), (r + .25, 1.2), (r - .02, 1.34)], n, 'emas')
    if lod == 0:
        for i in range(16):
            t = i * math.pi / 8; c, s = V(math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, -math.sin(t)) * .09
            for (a, b), (a1, b1) in zip(P[:-1], P[1:]): flat(m, [c * (a + .1) - s + V(0, b, 0), c * (a + .1) + s + V(0, b, 0), c * (a1 + .1) + s + V(0, b1 + .06, 0), c * (a1 + .1) - s + V(0, b1 + .06, 0)], 'emas')
    mustaka(m, 3.55, .8, lod)
    # bagian dalam: ceruk biru-emas, hanya terlihat dari bawah
    if lod < 2:
        Q = [(a, C + b) for a, b in kubah(7.2, 3.5, (8, 4)[lod])]; k = Mesh(); cincin(k, Q, n, 'kubahdalam', n // 8)
        off = len(m.v); m.v += k.v; m.f += [(a, [off + i for i in f[::-1]], uv[::-1]) for a, f, uv in k.f]
    for a in range(4):                                       # langit-langit persegi dengan lubang bundar
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]; R = lambda x, z: V(x * c - z * s, C, x * s + z * c); e = max(1, n // 4)
        for i in range(e):
            t0, t1 = [-math.pi / 4 + (i + j) / e * math.pi / 2 for j in (0, 1)]; p = lambda t: (9 * math.tan(t), 9); g = lambda t: (7.2 * math.sin(t), 7.2 * math.cos(t))
            f = [R(*g(t0)), R(*g(t1)), R(*p(t1)), R(*p(t0))]; flat(m, f, 'gading')
    return m


def kubah_hijau(lod):
    """Kubah Hijau: alas persegi bergerigi, tambur 16 jendela, kubah bergaris tengah 16,4 m; y = 0 di permukaan atap"""
    m = Mesh(); n = (48, 24, 12)[lod]; W = world_frame(); r = 8.2
    kotak(m, W, -9, 9, -9, 9, -.5, .6, 'gading'); cincin(m, [(r + .15, .5), (r + .05, 5.2)], n, 'tambur', 4 if lod < 2 else 2)
    P = [(a, 5.2 + b) for a, b in kubah(r + .1, 9.4, (16, 8, 4)[lod], .94)]; cincin(m, P, n, 'sisik', n // 6 if lod < 2 else 3)
    if lod < 2: putar(m, [(r + .1, 5.0), (r + .45, 5.15), (r + .45, 5.45), (r + .1, 5.6)], n, 'emas'); putar(m, [(r + .1, .5), (r + .4, .6), (r + .4, .95), (r + .1, 1.05)], n, 'emas')
    if lod == 0:
        for i in range(4):
            F = side_frame((NZ, NX, -NZ, -NX)[i], 8.6)
            for j in range(9): x = -8 + j * 2; kotak(m, F, x - .6, x + .6, .6, 1.35, -.2, .3, 'putih', True); kotak(m, F, x - .28, x + .28, 1.35, 1.75, -.15, .25, 'putih', True)
        for x in (-8.4, 8.4):
            for z in (-8.4, 8.4): p = V(x, 0, z); putar(m, [(.8, .5), (.7, 2.4), (.85, 2.5), (.85, 2.75), (.0, 4.2)], 8, 'gading', p)
    mustaka(m, 14.5, 1.15, lod); return m


def kubah_perak(lod):
    """kubah kecil bagian lama, jari-jari 1 m (diskala), dengan leher"""
    m = Mesh(); n = (16, 10, 6)[lod]; putar(m, [(1.04, 0), (1.04, .32), (1.0, .36)], n, 'gading')
    putar(m, [(a, .36 + b) for a, b in kubah(1, 1.02, (7, 4, 2)[lod])], n, 'perak')
    if lod < 2: putar(m, [(.07, 1.36), (.09, 1.48), (.02, 1.56), (0, 1.9)], 5, 'emas')
    return m


def menara(H, b, tiers, lod, puncak='emas'):
    """menara bertingkat. tiers = [(sudut, jari-jari bawah, jari-jari atas, tinggi awal, tinggi akhir)] sebagai pecahan H; b = lebar alas persegi"""
    m = Mesh(); y1 = tiers[0][3] * H; F4 = [side_frame(d, b / 2) for d in (NZ, NX, -NZ, -NX)]
    for F in F4:
        if lod == 2: flat(m, [F(-b / 2, 0, 0), F(b / 2, 0, 0), F(b / 2, y1, 0), F(-b / 2, y1, 0)], 'gading'); continue
        ubin(m, F, -b / 2, b / 2, 0, y1, 0, 'blok', b / 2 if lod == 0 else b)
        kotak(m, F, -b / 2 - .15, b / 2 + .15, y1 - .5, y1 + .1, 0, .3, 'emas'); q4(m, [F(-b * .22, y1 * .45, .06), F(b * .22, y1 * .45, .06), F(b * .22, y1 * .82, .06), F(-b * .22, y1 * .82, .06)], 'kisi')
        if lod == 0:
            G = side_frame(F(0, 0, 0).normalized(), b / 2 + .02); muka(m, G, b * .36, y1 * .92, b * .25, y1 * .72, b * .3, .1, 8, 'gading', .22, sz=b, y0=y1 * .42)
            for s in (-1, 1): kotak(m, F, s * b * .43 - .22, s * b * .43 + .22, 0, y1 - .5, 0, .16, 'gading')
    flat(m, [V(-b / 2, y1, b / 2), V(b / 2, y1, b / 2), V(b / 2, y1, -b / 2), V(-b / 2, y1, -b / 2)], 'gading')
    for sd, r0, r1, f0, f1 in tiers:
        a, c = f0 * H, f1 * H; n = min(sd, (24, 10, 6)[lod]); q = math.pi / n; cincin(m, [(r0, a), (r1, c - 1.6)], n, 'blok' if sd == 8 else 'marmer', max(1, n // 2) if lod == 0 else 2, turn=q)
        if lod < 2:
            for t in (.16, .84): putar(m, [(r0 + .02, a + (c - a) * t - .25), (r0 + .12, a + (c - a) * t - .15), (r0 + .12, a + (c - a) * t + .15), (r0 + .02, a + (c - a) * t + .25)], n, 'granit', turn=q)
        if lod == 0:
            h0, h1 = a + (c - a) * .3, a + (c - a) * .72; bidang(r0 * .24, r0 * math.cos(q) + .06, h0, h1, 8 if sd != 4 else 4, 'kisi', m, turn=0 if sd != 8 else 0)
        # balkon di puncak tingkat: muqarnas melebar, lantai, pagar berkisi, cincin lampu
        R = r1 * 1.62; e = c - 1.6
        if lod == 2: putar(m, [(r1, e - .6), (R, e + .5), (R, e + 1.6), (r1 * .5, e + 1.6)], n, 'gading', turn=q); continue
        prof = [(r1, e - 1.4), (r1 * 1.12, e - 1.1), (r1 * 1.12, e - .8), (r1 * 1.34, e - .5), (r1 * 1.34, e - .2), (R, e + .2), (R, e + .5)] if lod == 0 else [(r1, e - 1.4), (R, e + .2), (R, e + .5)]
        putar(m, prof, n, 'gading', turn=q); cincin(m, [(R - .02, e + .5), (R - .02, e + 1.5)], n, 'kisi', max(2, n // 3), turn=q); putar(m, [(R + .08, e + 1.5), (R + .08, e + 1.65), (R - .18, e + 1.65), (R - .18, e + .5), (r1 * .5, e + .5)], n, 'putih', turn=q)
        if lod == 0: putar(m, [(R + .03, e + .22), (R + .03, e + .42)], n, 'emas', turn=q, mat='cahaya')
    r, yt = tiers[-1][2], tiers[-1][4] * H - 1.2; k = (16, 8, 5)[lod]; top = H - 5.2
    L = (top - yt)
    if lod < 2:                                              # sangkar bertiang di bawah mahkota
        putar(m, [(r * .5, yt), (r * .5, yt + L * .5)], k, 'putih')
        for i in range((8, 6)[lod]): t = i / (8, 6)[lod] * 2 * math.pi; putar(m, [(.13, yt), (.13, yt + L * .5)], 5 if lod == 0 else 3, 'marmer', V(math.sin(t) * r * .86, 0, math.cos(t) * r * .86))
    else: putar(m, [(r * .8, yt), (r * .8, yt + L * .5)], k, 'putih')
    putar(m, [(r * .8, yt + L * .48), (r * 1.15, yt + L * .53), (r * 1.15, yt + L * .58), (r * .9, yt + L * .6), (r * .95, yt + L * .72), (r * .55, yt + L * .9), (.12, top + .3)], k, puncak); mustaka(m, top, 1.25, lod)
    return m


def menara_nb104(lod): return menara(104, 7.2, [(8, 3.1, 3.0, .26, .47), (24, 2.7, 2.6, .47, .66), (24, 2.2, 2.1, .66, .83)], lod)
def menara_nb70(lod): return menara(70, 6.6, [(8, 2.6, 2.5, .28, .55), (24, 2.1, 2.0, .55, .8)], lod)


def tiang_payung(m, lod, top=12.2):
    n = (16, 8, 5)[lod]; q = math.pi / 4
    if lod == 2: putar(m, [(.7, 0), (.42, 3), (.34, top)], 5, 'putih'); return
    cincin(m, [(1.35, 0), (1.35, .9), (1.2, 1.05)], 4, 'granit', 4, turn=q); cincin(m, [(1.37, .15), (1.37, .75)], 4, 'kisi', 4, turn=q); putar(m, [(1.2, 1.04), (.62, 1.3), (.62, 2.6), (.55, 2.7)], 8, 'marmer', turn=q / 2)
    putar(m, [(.44, 2.6), (.36, top)], n, 'putih'); cincin(m, [(.42, 8.0), (.5, 8.5), (.74, 9.0)], n, 'kapital', 2)
    putar(m, [(.74, 9.0), (.8, 9.1), (.8, 9.6), (.5, 9.75), (.4, 9.8)], n, 'putih', mat='cahaya')
    if lod == 0: [putar(m, [(.52, y), (.52, y + .12), (.42, y + .16)], n, 'emas') for y in (3.4, 7.9)]


def payung(lod):
    """payung halaman terbuka 26 × 26 m: tepi kain 14,04 m, corong di tengah, delapan lengan rangka"""
    m = Mesh(); tiang_payung(m, lod); n = (12, 6, 2)[lod]; E, y0 = 14.04, 11.3
    hgt = lambda x, z: y0 + (E - y0) * (.55 * max(abs(x), abs(z)) + .45 * min(1, math.hypot(x, z) / 1.2)) ** .62 if (x or z) else y0
    P = lambda u, v: V((u * 2 - 1) * 12.96, hgt(u * 2 - 1, 1 - v * 2), (1 - v * 2) * 12.96)
    m.grid(A6, n, n, P, lambda u, v: at('kain', u, v)); m.grid(A6, n, n, lambda u, v: P(1 - u, v) - V(0, .06, 0), lambda u, v: at('kain', 1 - u, v))
    if lod < 2:
        for i in range(8):
            t = i * math.pi / 4; L = 12.9 * (1 if i % 2 == 0 else 1.41); d, s = V(math.sin(t), 0, math.cos(t)), V(math.cos(t), 0, -math.sin(t)) * .13; k = 4 if lod == 0 else 2
            pt = lambda f: d * (.4 + (L - .4) * f) + V(0, hgt(d.x * L * f / 12.96, d.z * L * f / 12.96) - .12, 0) if f else d * .4 + V(0, y0 - .5, 0)
            for j in range(k):
                a, b = pt(j / k), pt((j + 1) / k); h = V(0, .32 * (1 - j / k) + .1, 0); g = V(0, .32 * (1 - (j + 1) / k) + .1, 0)
                flat(m, [a + s - h, b + s - g, b - s - g, a - s - h], 'emas')
                if lod == 0: flat(m, [a + s - h, a + s, b + s, b + s - g], 'gading'); flat(m, [a - s - h, b - s - g, b - s, a - s], 'gading')
        putar(m, [(.36, y0 - 1.4), (.6, y0 - .8), (.6, y0 - .4), (.42, y0 + .1)], 8, 'emas'); putar(m, [(.42, y0 + .1), (.3, y0 + 1.6), (.0, y0 + 2.4)], 8, 'emas')
    return m


def payung_tutup(lod):
    """payung halaman terlipat, puncak 21,07 m"""
    m = Mesh(); tiang_payung(m, lod, 11.5); n = (24, 12, 6)[lod]; prof = [(.5, 11.0), (.95, 11.8), (1.05, 14), (.9, 17), (.6, 19.4), (.3, 20.2)] if lod < 2 else [(.6, 11), (1.0, 14), (.3, 20.2)]
    P = lambda i, j: V(math.sin(i / n * 2 * math.pi) * prof[j][0] * k(i), prof[j][1], math.cos(i / n * 2 * math.pi) * prof[j][0] * k(i)); k = lambda i: .72 if i % 2 and lod < 2 else 1
    for j in range(len(prof) - 1):
        for i in range(n): flat(m, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], 'putih')
    putar(m, [(.42, 20.0), (.5, 20.3), (.16, 20.5), (0, 21.07)], (10, 6, 4)[lod], 'emas'); return m


def nb_pagar(lod):
    """pagar halaman sepanjang 4 m setinggi 1,5 m: tiang batu dan kisi perunggu"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0)
    for G in (F, B): q4(m, [G(-2, .35, .04), G(2, .35, .04), G(2, 1.35, .04), G(-2, 1.35, .04)], 'hujrah' if False else 'kisi', ((0, 0), (0, 1), (1, 1), (1, 0)))
    if lod == 2: return m
    kotak(m, F, -2, 2, 0, .36, -.2, .2, 'granit', True); kotak(m, F, -2, 2, 1.34, 1.46, -.09, .09, 'emas', True)
    kotak(m, F, -2.2, -1.8, 0, 1.6, -.24, .24, 'gading', True); flat(m, [F(-2.2, 1.6, .24), F(-1.8, 1.6, .24), F(-1.8, 1.6, -.24), F(-2.2, 1.6, -.24)], 'putih')
    if lod == 0: putar(m, [(.16, 1.6), (.2, 1.72), (0, 1.95)], 8, 'emas', V(-2, 0, 0)); flat(m, [F(-1.8, .36, .2), F(2, .36, .2), F(2, .36, -.2), F(-1.8, .36, -.2)], 'granit')
    return m


def nb_rak(lod):
    m = Mesh(); W = world_frame(); F = side_frame(NZ, .25); B = side_frame(-NZ, .25); kotak(m, W, -.6, .6, -.25, .25, 0, 1.4, 'kayu')
    for G in (F, B): q4(m, [G(-.56, .06, .01), G(.56, .06, .01), G(.56, 1.34, .01), G(-.56, 1.34, .01)], 'rak')
    if lod == 0: kotak(m, W, -.64, .64, -.28, .28, 1.4, 1.46, 'emas')
    return m


def nb_zamzam(lod):
    """galon air zamzam di atas dudukan, dengan tumpukan gelas"""
    m = Mesh(); n = (14, 8, 5)[lod]; W = world_frame()
    if lod < 2: kotak(m, W, -.5, .5, -.4, .4, 0, .32, 'marmer')
    putar(m, [(.3, .32 if lod < 2 else 0), (.33, .4), (.33, 1.0), (.3, 1.08), (.3, 1.12), (.0, 1.2)], n, 'krem'); putar(m, [(.335, .52), (.335, .62)], n, 'hijau')
    if lod == 0: F = side_frame(NZ, .33); kotak(m, F, -.05, .05, .44, .52, 0, .14, 'logam', True); putar(m, [(.05, .32), (.05, .62), (0, .62)], 6, 'putih', V(.42, 0, .1)); putar(m, [(.05, .32), (.05, .62), (0, .62)], 6, 'putih', V(-.42, 0, .1))
    return m


def nb_mimbar(lod):
    """mimbar marmer bertangga dengan gapura dan atap kubah kecil; tangga menghadap +z"""
    m = Mesh(); F, W = side_frame(NZ, 0), world_frame(); L = side_frame(NX, 0)
    k = (12, 6, 1)[lod]
    for i in range(k): z = 1.5 - 2.2 * i / k; h = 2.0 * (i + 1) / k; kotak(m, W, -.6, .6, -z, -z + 2.2 / k + .001, 0, h, 'marmer') if lod < 2 else kotak(m, W, -.8, .8, -1.5, 1.5, 0, 1.6, 'marmer')
    kotak(m, W, -.8, .8, .7, 1.5, 0, 2.05, 'marmer')
    if lod < 2:
        for s in (-1, 1): p = [V(s * .82, 0, 1.5), V(s * .82, 0, -.7), V(s * .82, 2.9, -.7), V(s * .82, .9, 1.5)]; [q4(m, q if (s > 0) == (g > 0) else q[::-1], 'hujrah') for g, q in ((1, p), (-1, [a - V(s * .1, 0, 0) for a in p]))]
        for x in (-.72, .72):
            for z in (-.78, -1.42): putar(m, [(.07, 2.0), (.06, 3.9)], 6, 'emas', V(x, 0, z))
        kotak(m, W, -.85, .85, .65, 1.55, 3.9, 4.15, 'emas'); putar(m, [(.8, 4.15), (.78, 4.4), (.5, 4.9), (.12, 5.3), (0, 5.8)], (12, 6)[lod], 'hijau', V(0, 0, -1.1))
        for x in (-.72, .72): kotak(m, F, x - .1, x + .1, 0, 2.9, 1.45, 1.65, 'marmer', True)
        kotak(m, F, -.85, .85, 2.9, 3.2, 1.42, 1.68, 'emas', True)
    return m


def nb_hujrah(lod):
    """pagar kamar makam 16 × 15 m (sumber: docs/UKURAN.md) setinggi 7 m: hijau dan emas, plakat kaligrafi kosong; hanya sisi luarnya"""
    m = Mesh(); W = world_frame()
    for i in range(4):
        L, off = ((8, 7.5), (7.5, 8))[i % 2]; F = side_frame((NZ, NX, -NZ, -NX)[i], off); n = 3
        for j in range(n): a, b = -L + 2 * L * j / n, -L + 2 * L * (j + 1) / n; q4(m, [F(a, .8, 0), F(b, .8, 0), F(b, 5.6, 0), F(a, 5.6, 0)], 'hujrah'); lod == 0 and kotak(m, F, a - .16, a + .16, .8, 5.6, 0, .2, 'emas')
        kotak(m, F, -L, L, 0, .8, 0, .25, 'granit'); kotak(m, F, -L, L, 5.6, 5.8, 0, .22, 'emas'); q4(m, [F(-L, 5.8, .1), F(L, 5.8, .1), F(L, 6.8, .1), F(-L, 6.8, .1)], 'hijau')
        if lod < 2: kotak(m, F, -L - .2, L + .2, 6.8, 7.1, 0, .35, 'emas'); [q4(m, [F(x - 2.1, 5.9, .14), F(x + 2.1, 5.9, .14), F(x + 2.1, 6.7, .14), F(x - 2.1, 6.7, .14)], 'plakat') for x in (-L / 2, L / 2)]
    kotak(m, W, -8, 8, -7.5, 7.5, 6.8, 7.0, 'hijau'); return m


def nb_tiang_lama(lod):
    """tiang bagian Utsmani: ramping, umpak persegi, gelang kuningan di 2,5 m (sumber menyebut pagar tembaga setinggi itu pada tiang Raudhah), mahkota berlapis emas;
    awal lengkung 5,6 m supaya modul lengkung yang sama bisa dipakai. Garis tengah 0,6 m dan bentuknya ESTIMASI"""
    m = Mesh(); n = (12, 8, 4)[lod]; W = world_frame()
    if lod == 2: putar(m, [(.42, 0), (.3, .7), (.28, 4.9), (.56, 5.6)], 4, 'putih', turn=math.pi / 4); return m
    kotak(m, W, -.48, .48, -.48, .48, 0, .55, 'granit'); putar(m, [(.4, .55), (.4, .68), (.32, .78)], n, 'emas')
    cincin(m, [(.31, .75), (.28, 4.75)], n, 'marmer', 2); putar(m, [(.34, 2.42), (.34, 2.6)], n, 'emas')
    if lod == 0: putar(m, [(.33, 1.2), (.33, 1.28)], n, 'emas'); putar(m, [(.31, 4.55), (.33, 4.7), (.3, 4.76)], n, 'emas')
    cincin(m, [(.3, 4.75), (.36, 5.1), (.56, 5.42)], n, 'kapital', 2); kotak(m, W, -.5, .5, -.5, .5, 5.4, 5.6, 'putih'); return m


def nb_plafon_kubah(lod):
    """petak langit-langit bagian Utsmani, 6 × 6 m (diskala ke petak 5,33 × 5 m): bidang datar di 10,4 m berlubang bundar dan kubah dangkal berhias di atasnya; tinggi ESTIMASI"""
    m = Mesh(); y, r = 10.4, 2.45; n = (16, 8, 4)[lod]
    if lod == 2: q4(m, [V(-3, y, -3), V(3, y, -3), V(3, y, 3), V(-3, y, 3)], 'plafon'); return m
    for a in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]; R = lambda x, z: V(x * c - z * s, y, x * s + z * c); e = max(1, n // 4)
        for i in range(e):
            t0, t1 = [-math.pi / 4 + (i + j) / e * math.pi / 2 for j in (0, 1)]; p = lambda t: (3 * math.tan(t), 3); g = lambda t: (r * math.sin(t), r * math.cos(t))
            flat(m, [R(*g(t0)), R(*g(t1)), R(*p(t1)), R(*p(t0))], 'gading')
    Q = [(a, y + b) for a, b in kubah(r, 1.9, (6, 3)[lod])]; k = Mesh(); cincin(k, Q, n, 'kubahdalam', max(1, n // 8))
    off = len(m.v); m.v += k.v; m.f += [(a, [off + i for i in f[::-1]], uv[::-1]) for a, f, uv in k.f]
    return m


def nb_mihrab(lod):
    """mihrab marmer berdiri sendiri: lebar 3,4 m, tinggi 5 m, ceruk lengkung lancip menghadap +z, bingkai emas, bidang kaligrafi kosong; bentuk dan ukuran ESTIMASI"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); T = .45; n = (14, 8, 4)[lod]; w, H, hw, sp, rs = 1.7, 5.0, 1.0, 2.2, 1.3
    muka(m, F, w, H, hw, sp, rs, T, n, 'marmer', .28 if lod < 2 else None)
    rongga(m, F, hw, sp, rs, T - .7, T, n, 'gading'); q4(m, [F(-hw, 0, T - .7), F(hw, 0, T - .7), F(hw, sp + rs, T - .7), F(-hw, sp + rs, T - .7)], 'hijau')
    q4(m, [B(-w, 0, T), B(w, 0, T), B(w, H, T), B(-w, H, T)], 'marmer'); flat(m, [F(-w, H, T), F(w, H, T), F(w, H, -T), F(-w, H, -T)], 'gading')
    for x in (-w, w): kotak(m, side_frame(NX if x > 0 else -NX, w), -T, T, 0, H, -.001, 0, 'marmer')
    if lod < 2:
        q4(m, [F(-1.3, 4.0, T + .03), F(1.3, 4.0, T + .03), F(1.3, 4.5, T + .03), F(-1.3, 4.5, T + .03)], 'plakat'); kotak(m, F, -w - .08, w + .08, 4.78, H, T, T + .12, 'emas')
        for x in (-w, w): a, b = (x, x + .3) if x < 0 else (x - .3, x); kotak(m, F, a, b, 0, 4.78, T, T + .1, 'gading')
    if lod == 0: kotak(m, F, -w, w, 0, .5, T, T + .14, 'granit'); kotak(m, F, -hw - .25, hw + .25, sp - .12, sp, T, T + .08, 'emas')
    return m


# ---------------------------------------------------------------- Bir Ali
BW, BD = 80 / 9, 8.0                                         # lebar petak (9 per sisi) dan jarak antarbaris lengkung
def ba_lengkung(lod):
    """satu petak lengkung lancip 8,9 m di bawah kubah panjang: pilar 1,6 m, tinggi 11 m"""
    m = Mesh(); n = (18, 8, 4)[lod]; F, B = side_frame(NZ, 0), side_frame(-NZ, 0); w = BW / 2; hw, sp, rs = w - .85, 5.0, 4.3
    for G in (F, B): muka(m, G, w, 11, hw, sp, rs, .6, n, 'bata', sz=2.4)
    rongga(m, F, hw, sp, rs, -.6, .6, n, 'krem')
    if lod == 0:
        for G in (F, B):
            for s in (-1, 1): a, b = sorted((s * w, s * (hw + .02))); kotak(m, G, a, b, 4.7, 5.0, .6, .72, 'gading'); kotak(m, G, a, b, 0, .5, .6, .75, 'granit')
            kotak(m, G, -w, w, 10.5, 10.8, .6, .72, 'gading')
    return m


def ba_kubah_panjang(lod):
    """kubah panjang (barrel) selebar 8 m sepanjang satu petak; sisi dalam bata, sisi luar plester; y = 0 di 11 m"""
    m = Mesh(); n = (14, 6, 4)[lod]; w = BW / 2
    P = lambda t, r: (-math.cos(t * math.pi) * r, lancip(abs(math.cos(t * math.pi))) * (r + .1))
    for i in range(n):
        for r, k in ((4.1, 'putih'), (3.5, 'bata')):
            (z0, a), (z1, b) = P(i / n, r), P((i + 1) / n, r); q = [V(-w, a, -z0), V(w, a, -z0), V(w, b, -z1), V(-w, b, -z1)]; h = .9 if k == 'putih' else 0; q = [p + V(0, h, 0) for p in q]
            if k == 'putih': flat(m, q, k)
            else:
                for j in range(4 if lod == 0 else 1): g = 4 if lod == 0 else 1; x0, x1 = -w + 2 * w * j / g, -w + 2 * w * (j + 1) / g; q4(m, [V(x1, a, -z0), V(x0, a, -z0), V(x0, b, -z1), V(x1, b, -z1)], k, ((1, (i % 4) / 4), (0, (i % 4) / 4), (0, (i % 4 + 1) / 4), (1, (i % 4 + 1) / 4)))
    return m


def ba_ujung(lod):
    """dinding penutup ujung kubah panjang (setengah lingkaran), selebar 8 m, dengan jendela kecil; y = 0 di 11 m"""
    m = Mesh(); n = (12, 6, 4)[lod]; F, B = side_frame(NZ, 0), side_frame(-NZ, 0)
    for G in (F, B):
        for i in range(n): p = lambda t: (-math.cos(t * math.pi) * 4, .95 + 4.2 * lancip(abs(math.cos(t * math.pi)))); (x0, a), (x1, b) = p(i / n), p((i + 1) / n); q4(m, [G(x0, 0, .3), G(x1, 0, .3), G(x1, b, .3), G(x0, a, .3)], 'bata', ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, b / 5.2), (i / n, a / 5.2)))
        if lod < 2: kotak(m, G, -.7, .7, 1.4, 3.2, .3, .36, 'gading'); q4(m, [G(-.55, 1.5, .37), G(.55, 1.5, .37), G(.55, 3.1, .37), G(-.55, 3.1, .37)], 'kisi')
    return m


def ba_dinding(lod):
    """petak dinding luar 8 × 16,5 m setebal 1,2 m: relung lengkung dan gerigi"""
    m = Mesh(); F, B = side_frame(NZ, 0), side_frame(-NZ, 0); T = .6; H = 15.6
    q4(m, [B(-4, 0, T), B(4, 0, T), B(4, 11, T), B(-4, 11, T)], 'petak'); q4(m, [B(-4, 11, T), B(4, 11, T), B(4, H, T), B(-4, H, T)], 'bata'); flat(m, [F(-4, H, T), F(4, H, T), F(4, H, -T), F(-4, H, -T)], 'gading')
    if lod: q4(m, [F(-4, 0, T), F(4, 0, T), F(4, H, T), F(-4, H, T)], 'petak')
    else:
        muka(m, F, 4, 11, 2.9, 5.4, 3.4, T, 14, 'bata', sz=2.4); rongga(m, F, 2.9, 5.4, 3.4, T - .4, T, 14, 'gading'); ubin(m, F, -2.9, 2.9, 0, 9, T - .4, 'bata', 2.4); ubin(m, F, -4, 4, 11, H, T, 'bata', 2.4)
        kotak(m, F, -.75, .75, 3.6, 6.4, T - .4, T - .25, 'gading'); q4(m, [F(-.6, 3.7, T - .23), F(.6, 3.7, T - .23), F(.6, 6.3, T - .23), F(-.6, 6.3, T - .23)], 'kisi'); kotak(m, F, -4, 4, 0, .8, T, T + .2, 'granit'); kotak(m, F, -4.0, -3.4, .8, H, T, T + .25, 'gading'); kotak(m, F, -4, 4, 11, 11.3, T, T + .18, 'gading')
        for i in range(4): x = -3 + i * 2; q4(m, [F(x - .3, 12.2, T + .02), F(x + .3, 12.2, T + .02), F(x + .3, 14, T + .02), F(x - .3, 14, T + .02)], 'kisi')
    if lod < 2:
        kotak(m, F, -4, 4, H - .4, H, T, T + .3, 'gading')
        for i in range(4): x = -3 + i * 2; kotak(m, F, x - .6, x + .6, H, H + .9, -.3, .5, 'krem', True); lod == 0 and kotak(m, F, x - .3, x + .3, H + .9, H + 1.3, -.3, .5, 'krem', True)
    return m


def ba_gerbang(lod):
    """portal utama selebar satu petak setinggi 19 m, bukaan 6,6 m"""
    m = Mesh(); n = (18, 8, 4)[lod]; F, B = side_frame(NZ, 0), side_frame(-NZ, 0); w = BW / 2 + .4; T = 1.4; H = 19.0
    for G in (F, B): muka(m, G, w, 12, 3.3, 5.2, 3.9, T, n, 'bata', sz=2.4); ubin(m, G, -w, w, 12, H, T, 'bata', 3.5)
    rongga(m, F, 3.3, 5.2, 3.9, -T, T, n, 'gading'); flat(m, [F(-w, H, T), F(w, H, T), F(w, H, -T), F(-w, H, -T)], 'gading'); q4(m, [F(-2.8, 13.2, T + .06), F(2.8, 13.2, T + .06), F(2.8, 14.3, T + .06), F(-2.8, 14.3, T + .06)], 'plakat')
    for s in (-1, 1): G = side_frame(V(s, 0, 0), w); ubin(m, G, -T, T, 0, H, 0, 'bata', 2.8)
    if lod < 2:
        for s in (-1, 1): kotak(m, F, s * (w - .35) - .35, s * (w - .35) + .35, 0, H - 1, T, T + .35, 'gading')
        kotak(m, F, -w, w, H - 1, H, T, T + .5, 'gading'); kotak(m, F, -w, w, 12, 12.35, T, T + .25, 'gading')
    if lod == 0:
        for i in range(5): x = -w + .9 + i * (2 * w - 1.8) / 4; kotak(m, F, x - .5, x + .5, H, H + 1, -.4, .4, 'krem', True)
        for x in (-3, -1.5, 0, 1.5, 3): q4(m, [F(x - .4, 15.2, T + .04), F(x + .4, 15.2, T + .04), F(x + .4, 17.2, T + .04), F(x - .4, 17.2, T + .04)], 'kisi')
    return m


def menara_birali(lod):
    """menara utama 64 m: batang persegi yang dililit tangga, balkon, lentera dan kubah kecil"""
    m = Mesh(); b = 5.6; T = 46.0; F4 = [side_frame(d, b / 2) for d in (NZ, NX, -NZ, -NX)]
    for F in F4: ubin(m, F, -b / 2, b / 2, 0, T, 0, 'bata', (2.8, 5.6, 46)[lod]) if lod < 2 else flat(m, [F(-b / 2, 0, 0), F(b / 2, 0, 0), F(b / 2, T, 0), F(-b / 2, T, 0)], 'krem')
    r = b / 2; laps = 5; steps = (6, 2, 1)[lod]; y = 1.2; dy = (T - 8) / (laps * 4)
    for k in range(laps * 4):                                # lilitan tangga: tiap sisi naik satu ruas, berpagar
        F = F4[k % 4]; o = 1.15
        for j in range(steps):
            a, c = -r - (o if j == 0 else 0) + (2 * r + o) * 0 + (2 * r + 0) * j / steps, -r + 2 * r * (j + 1) / steps + (o if j == steps - 1 else 0); h0 = y + dy * j / steps; h1 = y + dy * (j + 1) / steps
            p = [F(a, h0, o), F(c, h1, o), F(c, h1 + 1.5, o), F(a, h0 + 1.5, o)]; q4(m, p, 'bata', ((0, 0), (1, 0), (1, .5), (0, .5)))
            flat(m, [F(a, h0, 0), F(c, h1, 0), F(c, h1, o), F(a, h0, o)], 'krem'); lod < 2 and flat(m, [F(a, h0 + .5, o - .12), F(c, h1 + .5, o - .12), F(c, h1 + .5, 0), F(a, h0 + .5, 0)], 'gading'); flat(m, [F(a, h0 + 1.5, o), F(c, h1 + 1.5, o), F(c, h1 + 1.5, o - .25), F(a, h0 + 1.5, o - .25)], 'putih'); lod < 2 and flat(m, [F(c, h1 + .4, o - .25), F(a, h0 + .4, o - .25), F(a, h0 + 1.5, o - .25), F(c, h1 + 1.5, o - .25)], 'krem')
        for u, y2, g in ((-r - o, y, -1), (r + o, y + dy, 1)): p = [F(u, y2, 0), F(u, y2, o), F(u, y2 + 1.5, o), F(u, y2 + 1.5, 0)]; flat(m, p if g < 0 else p[::-1], 'krem')
        y += dy
    n = (16, 8, 6)[lod]; W = world_frame(); kotak(m, W, -4.4, 4.4, -4.4, 4.4, T - 1.2, T, 'gading'); lod < 2 and kotak(m, W, -3.8, 3.8, -3.8, 3.8, T - 2, T - 1.2, 'krem')
    for i in range(4 if lod < 2 else 0): F = side_frame((NZ, NX, -NZ, -NX)[i], 4.3); q4(m, [F(-4.3, T, 0), F(4.3, T, 0), F(4.3, T + 1.2, 0), F(-4.3, T + 1.2, 0)], 'bata', ((0, 0), (1, 0), (1, .3), (0, .3))); flat(m, [F(4.3, T, -.2), F(-4.3, T, -.2), F(-4.3, T + 1.2, -.2), F(4.3, T + 1.2, -.2)], 'krem')
    cincin(m, [(2.3, T), (2.1, T + 7)], 8, 'bata', 4, turn=math.pi / 8); putar(m, [(2.1, T + 6.2), (3.1, T + 7), (3.1, T + 7.6), (1.6, T + 7.6)], 8, 'gading', turn=math.pi / 8)
    if lod < 2: bidang(.5, 2.12, T + 2, T + 5.2, 8, 'kisi', m, turn=0)
    putar(m, [(1.5, T + 7.6), (1.5, T + 10.4), (1.8, T + 10.6), (1.8, T + 10.9), (1.2, T + 10.9)], n, 'krem'); putar(m, [(a, T + 10.9 + c) for a, c in kubah(1.65, 2.6, (7, 4, 2)[lod])], n, 'putih'); mustaka(m, T + 13.4, 1.15, lod); return m


def menara_sudut(lod):
    """menara kecil di sudut masjid Bir Ali setinggi 26 m"""
    m = Mesh(); W = world_frame(); n = (14, 8, 5)[lod]
    for d in (NZ, NX, -NZ, -NX): F = side_frame(d, 1.9); ubin(m, F, -1.9, 1.9, 0, 17.5, 0, 'bata', (1.9, 3.8, 17)[lod])
    kotak(m, W, -2.4, 2.4, -2.4, 2.4, 17.2, 18, 'gading'); cincin(m, [(1.5, 18), (1.4, 21.6)], 8, 'bata', 2, turn=math.pi / 8); putar(m, [(1.4, 21.4), (1.9, 21.8), (1.9, 22.2), (1.0, 22.2)], 8, 'gading', turn=math.pi / 8)
    putar(m, [(a, 22.2 + c) for a, c in kubah(1.45, 2.0, (6, 3, 2)[lod])], n, 'putih'); mustaka(m, 24.1, .5, lod); return m


def kubah_birali(lod):
    """kubah berleher, jari-jari 1 m (diskala)"""
    m = Mesh(); n = (24, 12, 7)[lod]; cincin(m, [(1.12, 0), (1.12, .62)], 8, 'tambur' if lod < 2 else 'krem', 2, turn=math.pi / 8); putar(m, [(1.12, .62), (1.18, .66), (1.18, .74), (1.0, .78)], 8 if lod else 16, 'gading', turn=math.pi / 8)
    putar(m, [(a, .76 + c) for a, c in kubah(1, 1.05, (9, 5, 3)[lod])], n, 'putih'); mustaka(m, 1.8, .14, max(lod, 1)); return m


def ba_teduh(lod):
    """peneduh area persiapan ihram 12 × 12 m: empat pilar bata, lengkung dan atap limas"""
    m = Mesh(); W = world_frame()
    for x in (-5, 5):
        for z in (-5, 5): kotak(m, world_frame(V(x, 0, z)), -.35, .35, -.35, .35, 0, 4, 'bata'); lod < 2 and kotak(m, world_frame(V(x, 0, z)), -.5, .5, -.5, .5, 0, .5, 'granit')
    for i in range(4):
        F = side_frame((NZ, NX, -NZ, -NX)[i], 5)
        for G in (F, side_frame(-(NZ, NX, -NZ, -NX)[i], -5)): muka(m, G, 5.35, 4.6, 4.6, 3.0, .95, .3 if G is F else .3, (12, 6, 3)[lod], 'bata', sz=4, y0=3)
        flat(m, [F(-6, 4.6, 1), F(6, 4.6, 1), V(0, 6.4, 0)], 'hijau'); flat(m, [V(0, 6.1, 0), F(6, 4.55, 1), F(-6, 4.55, 1)], 'putih')
        if lod == 0: kotak(m, F, -6, 6, 4.45, 4.65, .9, 1.06, 'gading', True)
    if lod == 0: putar(m, [(.2, 6.3), (.26, 6.6), (0, 7.1)], 8, 'emas')
    return m


def ba_wudhu(lod):
    """bangunan wudhu dan toilet 16 × 12 m; keran berjajar di sisi −x"""
    m = Mesh(); W = world_frame()
    for i in range(4):
        L, off = ((8, 6), (6, 8))[i % 2]; F = side_frame((NZ, NX, -NZ, -NX)[i], off); n = L // 2
        ubin(m, F, -L, L, 0, 4.6, 0, 'bata', 4 if lod else 2.3); kotak(m, F, -L - .4, L + .4, 4.4, 5, 0, .5, 'gading')
        if lod < 2 and i != 3: [q4(m, [F(-L + 2 * L * (j + .5) / n - .7, 2.2, .04), F(-L + 2 * L * (j + .5) / n + .7, 2.2, .04), F(-L + 2 * L * (j + .5) / n + .7, 3.6, .04), F(-L + 2 * L * (j + .5) / n - .7, 3.6, .04)], 'kisi') for j in range(n)]
    kotak(m, W, -8, 8, -6, 6, 4.6, 4.9, 'putih'); F = side_frame(-NX, 8)
    if lod < 2:
        kotak(m, F, -5.4, 5.4, 0, .45, 0, .9, 'marmer', False); kotak(m, F, -5.4, 5.4, .45, 1.5, 0, .25, 'marmer')
        for j in range(7): x = -4.5 + j * 1.5; lod == 0 and kotak(m, F, x - .05, x + .05, 1.05, 1.15, .25, .5, 'logam', True); kotak(m, F, x - .25, x + .25, 0, .42, 1.1, 1.6, 'granit', True); flat(m, [F(x - .25, .42, 1.6), F(x + .25, .42, 1.6), F(x + .25, .42, 1.1), F(x - .25, .42, 1.1)], 'gading')
    return m


def ba_kolam(lod):
    """kolam kecil berair mancur di halaman dalam"""
    m = Mesh(); n = 8; q = math.pi / 8; putar(m, [(2.9, 0), (2.9, .5), (2.75, .56), (2.4, .56), (2.4, .4)], n, 'marmer', turn=q); putar(m, [(2.42, .42), (0, .43)], n, 'air', turn=q)
    if lod < 2: k = (14, 8)[lod]; putar(m, [(.3, .4), (.18, .7), (.16, 1.2), (.7, 1.5), (.76, 1.6)], k, 'marmer'); putar(m, [(.74, 1.56), (0, 1.56)], k, 'air')
    if lod == 0: putar(m, [(.1, 1.5), (.08, 1.9), (.26, 2.05), (.0, 2.12)], 8, 'marmer')
    return m


def nb_sekat(lod):
    """sekat area shalat pria dan wanita 2,4 m: permukaan NURBS dari tools/rhino/interior.py (modul `sekat`), seperempatnya dicerminkan ke empat arah"""
    m = Mesh(); J = json.load(open(os.path.join(HERE, '../rhino/out/interior_sekat.json'), encoding='utf8'))
    for q in J['lod'][lod]:
        nu, nv = len(q['us']), len(q['vs']); P = [[c / 1e4 for c in q['p'][i:i + 3]] for i in range(0, len(q['p']), 3)]; a = q['a']
        for sx, sz in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            T = [V(x * sx, y, z * sz) for x, y, z in P]; F = [[j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i] for j in range(nv - 1) for i in range(nu - 1)]
            n = sum(((T[f[2]] - T[f[0]]).cross(T[f[3]] - T[f[1]]) for f in F), V(0, 0, 0)); c = sum(T, V(0, 0, 0)) / len(T)
            luar = V(c.x - a[1] * sx, 0, c.z - a[2] * sz) if a[0] == 'r' else V(a[0] * sx, a[1], a[2] * sz)
            for f in F: flat(m, [T[k].copy() for k in (f if n.dot(luar) > 0 else f[::-1])], 'perunggu' if q['uv'] == 'kayu_muda' else q['uv'])
    return m


NAMA = [nb_dinding, nb_gerbang, nb_gerbang5, nb_gerbang3, nb_gerbang_fahd, nb_eskalator, nb_layanan, nb_pilar, nb_tiang, nb_lengkung, nb_plafon, nb_lampu, kubah_geser, kubah_hijau, kubah_perak, menara_nb104, menara_nb70, payung, payung_tutup, nb_pagar, nb_rak, nb_sekat, nb_zamzam, nb_mimbar, nb_hujrah, nb_tiang_lama, nb_plafon_kubah, nb_mihrab,
        ba_lengkung, ba_kubah_panjang, ba_ujung, ba_dinding, ba_gerbang, menara_birali, menara_sudut, kubah_birali, ba_teduh, ba_wudhu, ba_kolam]
objs = []
for f in NAMA:
    t = []
    for l in range(3): ob = to_object(f'{f.__name__}_lod{l}', f(l), M); objs.append(ob); t.append(tris(ob))
    print(f'{f.__name__:18s}', t, flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'nabawi.blend'))
export(os.path.join(OUT, 'nabawi.glb'), objs)

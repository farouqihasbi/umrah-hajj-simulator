# Perlengkapan ruang salat Masjidil Haram: kipas plafon, rak mushaf di tiang, kereta wadah air Zamzam, pagar kuningan, lampu gantung, dan karpet.
#
#   python tools/blender/build_perlengkapan_haram.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin perlengkapan_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/perlengkapan_haram.glb
#
# Bentuk dan warna mengikuti foto rujukan haram-01, haram-03, haram-05 dan haram-11 (referensi/interior/SUMBER.md, foto 2010, 2011 dan 2023); ukurannya ditaksir.
# Punggung mushaf hanya warna dan garis, tanpa tulisan. Berkas ini terpisah dari interior_haram.glb supaya bisa dibuat ulang tanpa Rhino.
# Sumbu modul: +z = muka benda, y ke atas. Bahan `bilah` diputar permainan (render/haram/Perlengkapan.tsx) mengelilingi sumbu y modulnya;
# bahan `nyala` (kaca lampu) memakai atlas yang sama sebagai gambar pancaran cahaya, terangnya diatur permainan menurut siang dan malam.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Atlas, Mesh, V, noise, pbr, export, to_object, tris, world_frame, side_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

A = Atlas(256)
WARNA = {'kayu': ((184, 140, 92), 120, 0), 'kayu_gelap': ((104, 68, 38), 130, 0), 'krem': ((222, 200, 152), 110, 0), 'krem_gelap': ((186, 164, 118), 120, 0), 'baja': ((206, 208, 210), 70, 70),
         'gelap': ((44, 42, 42), 150, 0), 'putih': ((240, 238, 232), 90, 0), 'cokelat': ((92, 70, 54), 110, 0), 'emas': ((206, 160, 72), 75, 150)}
for i, n in enumerate(WARNA): A.region(n, (i % 4) * 32, 160 + (i // 4) * 32, 28, 28)
A.region('buku', 0, 0, 256, 64); A.region('serat', 0, 72, 256, 80)
A.region('es', 132, 158, 122, 32); A.region('rusuk', 132, 194, 60, 58); A.region('mozaik', 198, 196, 56, 56)


def isi(n, col, h, r, m): A.poly(A.pen(n)([(-.01, -.01), (1.01, -.01), (1.01, 1.01), (-.01, 1.01)]), col, h, r, m)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])


for n, (c, r, m) in WARNA.items(): isi(n, c, 128, r, m)
# deret punggung mushaf: hijau tua, biru tua dan merah tua bergaris emas
isi('buku', (30, 26, 22), 40, 170, 0); BK = ((24, 84, 60), (30, 62, 96), (118, 34, 38), (24, 84, 60), (86, 58, 32)); x = 2; i = 0
while x < 250:
    w = 12 + (i * 7) % 6; t = 4 + (i * 5) % 9; A.poly(px('buku', [(x, 64), (x, t), (x + w, t), (x + w, 64)]), BK[(i * 3) % 5], 180, 120, 0)
    for y in (t + 7, 54): A.line(px('buku', [(x + 1, y), (x + w - 1, y)]), 1.8, (222, 182, 96), 205, 80, 140)
    x += w + 1; i += 1
isi('serat', (184, 140, 92), 128, 120, 0)
for i in range(11): A.line(px('serat', [(-2, 4 + i * 7.4), (90, 7 + i * 7.1), (258, 3 + i * 7.5)]), 1.3, (156, 114, 70), 100, 140, 0)
# kaca es lampu: jala belah ketupat tipis; kaca berusuk; dan kaca patri bunga hijau di dasar lentera (pola buatan sendiri)
isi('es', (244, 246, 240), 128, 70, 0)
for i in range(-3, 14):
    for s in (0, 1): A.line(px('es', [(i * 11 + s * 32, 0), (i * 11 + (1 - s) * 32, 32)]), .8, (214, 220, 214), 118, 80, 0)
isi('krem_gelap', WARNA['krem_gelap'][0], 128, 120, 0)          # jala kaca es sedikit keluar dari bidangnya
isi('rusuk', (250, 250, 246), 140, 60, 0)
for i in range(10): A.line(px('rusuk', [(i * 6 + 1, 0), (i * 6 + 1, 58)]), 1.4, (196, 204, 206), 70, 90, 0)
isi('mozaik', (70, 58, 40), 60, 110, 60); C = lambda r, n=20, x=28, y=28: px('mozaik', [(x + math.cos(k * math.tau / n) * r, y + math.sin(k * math.tau / n) * r) for k in range(n)])
A.poly(C(26), (92, 140, 210), 130, 60, 0)
for k in range(8): a = k * math.tau / 8; A.poly(C(7.5, 14, 28 + math.cos(a) * 19, 28 + math.sin(a) * 19), (52, 44, 34), 70, 110, 60); A.poly(C(6.2, 14, 28 + math.cos(a) * 19, 28 + math.sin(a) * 19), (142, 214, 62) if k % 2 else (120, 200, 70), 140, 60, 0)
A.poly(C(12), (52, 44, 34), 70, 110, 60)
for k in range(6): a = k * math.tau / 6; A.poly(C(4.2, 12, 28 + math.cos(a) * 6.6, 28 + math.sin(a) * 6.6), (156, 224, 74), 140, 60, 0)
A.poly(C(3), (216, 120, 160), 140, 60, 0)
tex = A.bake(OUT, 'atlas_perlengkapan', 1.2)
M = {'perlengkapan': pbr('perlengkapan', tex), 'bilah': pbr('bilah', color=(.18, .13, .10), rough=.55), 'nyala': pbr('nyala', tex, emit=(1, 1, 1))}
NT = M['nyala'].node_tree; b = NT.nodes['Principled BSDF']; NT.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color'])
uv = A.uv; O = V(0, 0, 0); W = world_frame(); B = 'perlengkapan'


def kotak(m, x0, x1, y0, y1, z0, z1, n, muka=None):
    """kotak di (x, y, z); `muka` = daerah gambar untuk sisi +z"""
    m.box(B, side_frame(V(0, 0, 1), 0), x0, x1, y0, y1, z0, z1, uv(muka or n), uv(n), back=True)


def kipas(l):
    """kipas plafon: titik asal di plafon, batang 1,9 m, tiga bilah sepanjang 1,05 m"""
    m = Mesh(); n = (10, 6, 4)[l]; y = -1.9
    m.lathe(B, [(.02, y + .1), (.02, -.08)] if l else [(.02, y + .1), (.02, -.12), (.09, -.08), (.10, 0)], 4 if l else 6, O, uv('putih'))
    m.lathe(B, [(.0001, y - .1), (.10, y - .09), (.15, y - .02), (.14, y + .05), (.05, y + .11), (.02, y + .12)] if l == 0 else [(.0001, y - .1), (.15, y), (.02, y + .11)], n, O, uv('cokelat'))
    for k in range(3):
        a = k * math.tau / 3; c, s = math.cos(a), math.sin(a)
        P = lambda r, w, d: V(c * r - s * w, y + .02 + d, s * r + c * w)
        q = [P(.13, -.05, .0), P(1.04, -.10, .035), P(1.04, .09, -.035), P(.13, .05, 0)]
        d = V(0, .012, 0)                                          # dua muka berjarak supaya bilah terlihat dari bawah dan dari samping
        lo, hi = [v - d for v in q], [v + d for v in q]
        m.quad('bilah', lo); m.quad('bilah', hi[::-1])
        for i in range(4): e = (i + 1) % 4; m.quad('bilah', [lo[e], lo[i], hi[i], hi[e]])
    return m


# lengkung tepi depan papan samping rak (z, y), seperti pada foto haram-01
SAMPING = [(.56, 1.04), (.66, 1.09), (.78, 1.16), (.80, 1.24), (.72, 1.36), (.70, 1.46), (.76, 1.56), (.77, 1.63), (.67, 1.76), (.63, 1.88), (.66, 1.95), (.60, 2.03)]


def rak(l):
    """rak mushaf kecil di badan tiang: dua papan samping berlengkung selebar 0,62 m, dua ambal berisi mushaf; punggungnya tertanam di tiang"""
    m = Mesh(); w, t, zb = .31, .03, .46; F = side_frame(V(0, 0, 1), 0); x0, u0, x1, u1 = uv('serat')
    P = [SAMPING, SAMPING[::2] + SAMPING[-1:], [SAMPING[0], SAMPING[3], SAMPING[7], SAMPING[-1]]][l]
    for s in (-1, 1):
        a, b = s * w, s * (w - t)
        for (z, y), (z2, y2) in zip(P, P[1:]):
            g = [(x0, u0 + (y - 1.04) * (u1 - u0)), (x1, u0 + (y - 1.04) * (u1 - u0)), (x1, u0 + (y2 - 1.04) * (u1 - u0)), (x0, u0 + (y2 - 1.04) * (u1 - u0))]
            for x, k in ((a, s), (b, -s)):
                q = [V(x, y, zb), V(x, y, z), V(x, y2, z2), V(x, y2, zb)]
                m.quad(B, q if k < 0 else q[::-1], g if k < 0 else g[::-1])
            q = [V(min(a, b), y, z), V(max(a, b), y, z), V(max(a, b), y2, z2), V(min(a, b), y2, z2)]
            m.quad(B, q, g)
    x0, u0, x1, u1 = uv('buku')
    for y, z, h in ((1.17, .74, .27), (1.57, .72, .25)):
        kotak(m, -w + t, w - t, y, y + .025, zb, z, 'kayu_gelap')
        if l == 0: kotak(m, -w + t, w - t, y + .025, y + .06, z - .02, z, 'kayu')      # bibir penahan buku
        m.quad(B, [F(-w + t, y + .025, z - .05), F(w - t, y + .025, z - .05), F(w - t, y + h, z - .05), F(-w + t, y + h, z - .05)], [(x0, u0), (x1, u0), (x1, u1), (x0, u1)])
        if l < 2: m.quad(B, [F(-w + t, y + h, z - .05), F(w - t, y + h, z - .05), F(w - t, y + h, zb), F(-w + t, y + h, zb)], [uv('krem')[:2]] * 4)
    return m


def pagar(l):
    """panel pagar kuningan 1,85 x 1,35 m: bingkai, dua palang, jeruji tegak, dan kaki"""
    m = Mesh(); w, h = .925, 1.35
    for y in (.12, 1.05, 1.27): kotak(m, -w, w, y, y + .04, -.018, .018, 'emas')
    for s in (-1, 1): kotak(m, min(s * w, s * (w - .05)), max(s * w, s * (w - .05)), 0, h, -.025, .025, 'emas')
    n = (15, 9, 5)[l]; b = (.009, .012, .018)[l]
    for i in range(n):
        x = (i + 1) * 2 * (w - .05) / (n + 1) - w + .05
        kotak(m, x - b, x + b, .16, 1.27, -b, b, 'emas')
    if l == 0:
        for s in (-1, 1): kotak(m, s * (w - .025) - .02, s * (w - .025) + .02, 0, .03, -.2, .2, 'emas'); m.lathe(B, [(.03, h), (.04, h + .03), (.0001, h + .07)], 6, V(s * (w - .025), 0, 0), uv('emas'))
    return m


def kereta(l):
    """kereta baja beroda 2,5 x 0,62 m berisi lima wadah air Zamzam krem bertutup, keran, dan tabung gelas; keran di sisi +z"""
    m = Mesh(); w, d = 1.25, .31
    kotak(m, -w, w, .16, .21, -d, d, 'baja')
    if l == 2: kotak(m, -w + .06, w - .06, .21, .88, -.2, .2, 'krem'); return m
    for i in range(5):
        x = (i - 2) * .47; at = V(x, 0, -.02)
        m.lathe(B, [(.20, .21), (.215, .5), (.215, .80), (.20, .84)] if l == 0 else [(.205, .21), (.21, .84)], 14 if l == 0 else 7, at, uv('krem'))
        m.lathe(B, [(.20, .84), (.225, .85), (.225, .90), (.13, .95), (.0001, .96)] if l == 0 else [(.22, .84), (.20, .92), (.0001, .95)], 14 if l == 0 else 7, at, uv('krem_gelap'))
        if l == 0:
            kotak(m, x - .02, x + .02, .30, .34, .18, .27, 'baja'); kotak(m, x - .012, x + .012, .34, .38, .22, .245, 'gelap')
            if i < 4: m.lathe(B, [(.038, .30), (.045, .74), (.0001, .75)], 7, V(x + .235, 0, .20), uv('putih'))
    n = 5 if l == 0 else 3
    for s in (-1, 1):
        for t in (-1, 1): m.lathe(B, [(.018, .1), (.018, 1.02)], n, V(s * w, 0, t * d), uv('baja'))
        kotak(m, min(s * w, s * w) - .018, s * w + .018, .985, 1.02, -d, d, 'baja')
    for t in (-1, 1):
        kotak(m, -w, w, .60, .63, t * d - .015, t * d + .015, 'baja')
        if l == 0: kotak(m, -w, w, .985, 1.02, t * d - .015, t * d + .015, 'baja')
    if l == 0:
        for s in (-1, 1):
            for t in (-1, 1):                                       # roda: cakram tegak
                C = V(s * (w - .14), .075, t * (d - .05)); P = [C + V(math.cos(k * math.tau / 8) * .075, math.sin(k * math.tau / 8) * .075, 0) for k in range(8)]; g = [uv('gelap')[:2]] * 4; h = V(0, 0, .018)
                for a, b in zip(P, P[1:] + P[:1]):
                    m.quad(B, [a - h, a + h, b + h, b - h][::-1], g); m.quad(B, [C + h, a + h, b + h], g[:3]); m.quad(B, [C - h, b - h, a - h], g[:3])
            kotak(m, s * (w - .14) - .03, s * (w - .14) + .03, .13, .17, -d + .02, d - .02, 'baja')
    return m


def sabuk(m, mat, r1, y1, r2, y2, a0, a1, seg, g):
    """pita keliling dari (r1, y1) ke (r2, y2) di antara sudut a0 dan a1; arah muka sama dengan benda putar: naik = keluar, melebar = ke bawah"""
    P = lambda a, r, y: V(math.cos(a) * r, y, math.sin(a) * r); x0, u0, x1, u1 = g
    for i in range(seg):
        a, b = a0 + (a1 - a0) * i / seg, a0 + (a1 - a0) * (i + 1) / seg; s, t = x0 + (x1 - x0) * i / seg, x0 + (x1 - x0) * (i + 1) / seg
        m.quad(mat, [P(b, r1, y1), P(a, r1, y1), P(a, r2, y2), P(b, r2, y2)], [(t, u0), (s, u0), (s, u1), (t, u1)])


def patri(m, at, r, n):
    """kaca patri bundar menghadap ke bawah"""
    x0, u0, x1, u1 = uv('mozaik'); cx, cy, h = (x0 + x1) / 2, (u0 + u1) / 2, (x1 - x0) / 2
    m.quad('nyala', [at + V(math.cos(k * math.tau / n) * r, 0, math.sin(k * math.tau / n) * r) for k in range(n)], [(cx + math.cos(k * math.tau / n) * h, cy + math.sin(k * math.tau / n) * h) for k in range(n)])


def kawat(m, pts, w):
    """batang tipis bersisi tiga melalui titik-titik di satu bidang tegak"""
    d = (pts[-1] - pts[0]); d.y = 0; d.normalize(); s = d.cross(V(0, 1, 0)); g = [uv('emas')[:2]] * 4; R = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = s.cross(t); R.append([p + s * w, p - s * w, p + u * w * 1.4])
    for a, b in zip(R, R[1:]):
        for k in range(3): q = (k + 1) % 3; m.quad(B, [a[k], a[q], b[q], b[k]][::-1], g)


def lentera(m, at, l, r=.092, h=.25):
    """lentera tabung kaca berusuk: `at` = titik gantungnya"""
    n = (7, 5, 4)[l]; y = -h - .07
    m.lathe('nyala', [(r, y), (r, -.07)], n, at, uv('rusuk')); patri(m, at + V(0, y - (.012 if l == 0 else 0), 0), r * (.9 if l == 0 else 1), n)
    if l == 0: m.lathe(B, [(r * .9, y - .012), (r * 1.14, y - .012), (r * 1.14, y + .035)], n, at, uv('emas')); m.lathe(B, [(r * 1.14, -.095), (r * 1.08, -.05), (.012, 0)], n, at, uv('emas'))
    if l == 1: m.lathe(B, [(r * 1.1, -.08), (.012, 0)], n, at, uv('emas'))


def lampu(l):
    """lampu gantung cincin (haram-03, haram-11): titik asal di plafon, tinggi 2,9 m. Cincin kaca es berjari-jari 1,5 m dengan delapan sambungan perunggu,
    delapan jari-jari ke drum tengah, enam belas lentera berpasangan di luar cincin, dan mahkota lentera di batangnya"""
    m = Mesh(); yr, R0, R1, T = -2.38, 1.20, 1.50, math.tau; seg = (3, 2, 2)[l]; E, S8, Z = uv('emas'), uv('es'), uv('rusuk'); e, t = .035, .025; G = uv('cokelat')
    m.lathe(B, [(.03, yr + .3), (.03, -.1), (.16, -.06), (.18, 0)] if l == 0 else [(.03, yr + .3), (.03, 0)], (8, 4, 3)[l], O, E)
    for k in range(8):
        a, b = k * T / 8, (k + 1) * T / 8; s = lambda mat, r1, y1, r2, y2, g: sabuk(m, mat, r1, yr + y1, r2, yr + y2, a, b, seg, g)
        if l < 2:
            s('nyala', R0 + e, -.08, R1 - e, -.08, S8); s('nyala', R1, -.08 + t, R1, .08 - t, S8); s('nyala', R0, .08 - t, R0, -.08 + t, S8); s(B, R1, .08, R0, .08, E)
            s(B, R1 - e, -.08, R1, -.08, E); s(B, R0, -.08, R0 + e, -.08, E)
            if l == 0: s(B, R1, -.08, R1, -.08 + t, E); s(B, R1, .08 - t, R1, .08, E); s(B, R0, .08, R0, .08 - t, E); s(B, R0, -.08 + t, R0, -.08, E)
        else: s('nyala', R0, -.08, R1, -.08, S8); s('nyala', R1, -.08, R1, .08, S8); s('nyala', R0, .08, R0, -.08, S8); s(B, R1, .08, R0, .08, E)
        n = V(math.cos(a), 0, math.sin(a)); F = side_frame(n, 0); q = V(-n.z, 0, n.x)
        if l < 2: m.box(B, F, -.10, .10, yr - .10, yr + .10, R0 - .03, R1 + .03, G, back=True)
        w = (.013, .016, .02)[l]; m.box(B, F, -w, w, yr - w, yr + w, .48, R0, E)
        for z in (-1, 1):
            c = n * 1.72 + q * .19 * z
            if l == 0: c0 = n * 1.5 + q * .08 * z; kawat(m, [c0 + V(0, yr + .02, 0), c0.lerp(c, .3) + V(0, yr + .24, 0), c0.lerp(c, .75) + V(0, yr + .30, 0), c + V(0, yr + .12, 0)], .008)
            lentera(m, c + V(0, yr + .12, 0), l)
        # drum tengah: dinding kaca berusuk
        sabuk(m, 'nyala', .50, yr - .10, .50, yr + .12, a, b, seg, Z); sabuk(m, 'nyala', .18, yr - .16, .37, yr - .16, a, b, seg, S8)
    d = (20, 16, 8)[l]
    m.lathe(B, [(.37, yr - .16), (.53, yr - .16), (.53, yr - .10), (.50, yr - .10)], d, O, G)
    m.lathe(B, [(.50, yr + .12), (.53, yr + .12), (.53, yr + .17), (.10, yr + .36), (.03, yr + .50)] if l < 2 else [(.50, yr + .12), (.03, yr + .4)], d, O, E)
    m.lathe(B, [(.17, yr - .34), (.19, yr - .34), (.19, yr - .16)], (14, 8, 6)[l], O, E); patri(m, V(0, yr - .34, 0), .17, (14, 8, 6)[l])
    # mahkota: tabung kaca besar dan empat lentera
    n = (12, 8, 5)[l]; m.lathe('nyala', [(.17, -1.45), (.20, -1.05)], n, O, Z)
    m.lathe(B, [(.03, -1.62), (.12, -1.55), (.19, -1.45), (.17, -1.45)], n, O, E); m.lathe(B, [(.20, -1.05), (.23, -1.04), (.20, -.97), (.08, -.90), (.03, -.80)] if l == 0 else [(.20, -1.05), (.03, -.80)], n, O, E)
    if l < 2:
        for k in range(4):
            a = (k + .5) * T / 4; n = V(math.cos(a), 0, math.sin(a)); lentera(m, n * .40 + V(0, -1.28, 0), l, .085, .24)
            if l == 0: kawat(m, [n * .15 + V(0, -1.50, 0), n * .30 + V(0, -1.20, 0), n * .40 + V(0, -1.28, 0)], .008)
    return m


# ---------------------------------------------------------------- karpet: satu lembar 4 x 1,2 m bergaya permadani (foto haram-05), motif buatan sendiri tanpa tulisan
WARNA_KARPET = 'merah'          # 'merah' atau 'hijau'; samakan dengan src/game/data/haramKarpet.ts
# dasar, bidang tepi, garis terang, daun, bunga
PALET = {'merah': ((108, 20, 30), (34, 32, 66), (214, 188, 146), (58, 62, 98), (176, 74, 62)), 'hijau': ((26, 92, 64), (16, 56, 42), (218, 204, 156), (74, 150, 112), (196, 168, 92))}


def karpet_tex(nama):
    from PIL import Image, ImageDraw, ImageFilter
    import numpy as np
    dasar, tepi, terang, daun, bunga = PALET[nama]; Q = 2; W, H = 1024 * Q, 256 * Q; U = W / 4.0; Vv = H / 1.2          # piksel per meter
    im = Image.new('RGB', (W, H), dasar); d = ImageDraw.Draw(im)
    P = lambda x, y: (x * U, y * Vv)
    def kotak2(m, c): d.rectangle([*P(m, m), *P(4 - m, 1.2 - m)], fill=c)
    def bulat(x, y, r, c): d.ellipse([*P(x - r, y - r), *P(x + r, y + r)], fill=c)
    def mawar(x, y, r, a, b, c):
        for k in range(8): t = k * math.tau / 8; bulat(x + math.cos(t) * r * .62, y + math.sin(t) * r * .62, r * .36, a)
        bulat(x, y, r * .52, b); bulat(x, y, r * .22, c)
    def ketupat(x, y, rx, ry, c): d.polygon([P(x - rx, y), P(x, y - ry), P(x + rx, y), P(x, y + ry)], fill=c)
    kotak2(0, tepi); kotak2(.018, terang); kotak2(.026, tepi); kotak2(.150, terang); kotak2(.158, dasar)
    for s in (0, 1):                                                                        # bidang tepi: mawar dan daun berselang-seling
        for i in range(32):
            x = (i + .5) * .125; y = .088 if s == 0 else 1.112
            mawar(x, y, .042, bunga if i % 2 else daun, terang, dasar)
            d.line([P(x + .045, y - .02), P(x + .0625, y), P(x + .045, y + .02)], fill=terang, width=3 * Q // 2)
        for i in range(8): mawar(.088 if s == 0 else 3.912, .16 + (i + .5) * .11, .042, bunga if i % 2 else daun, terang, dasar)
    for i in range(8):                                                                  # bidang tengah: medali ketupat tiap 0,5 m, bunga kecil dan sulur di sela
        x = i * .5
        for dx in ((0, .25) if i else (.25,)):
            y = .6; a = x + dx
            if dx == 0:
                ketupat(a, y, .19, .33, terang); ketupat(a, y, .178, .31, tepi); ketupat(a, y, .13, .23, terang); ketupat(a, y, .12, .212, dasar); mawar(a, y, .075, daun, terang, bunga)
                for s in (-1, 1): mawar(a, y + s * .262, .024, bunga, terang, dasar)
            else:
                mawar(a, y, .055, bunga, terang, tepi)
                for s in (-1, 1):
                    mawar(a, y + s * .28, .078, daun, terang, tepi)
                    d.line([P(a + math.sin(t / 10 * math.pi) * .035 * s, y + s * (.06 + .15 * t / 10)) for t in range(11)], fill=terang, width=2 * Q)
                    for q in (-1, 1): bulat(a + q * .105, y + s * .16, .016, bunga); bulat(a + q * .10, y + s * .35, .014, terang)
    im = im.resize((1024, 256), Image.LANCZOS)
    a = np.asarray(im, float); g = np.random.default_rng(11); a = a * (1 + g.normal(0, .075, a.shape[:2])[..., None]) * (.94 + .10 * noise(1024, 24, 5)[:256, :, None])
    p = os.path.join(OUT, f'karpet_{nama}.png'); Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(p); return p


for k in PALET: karpet_tex(k)
KM = pbr('karpet', rough=.96); kn = KM.node_tree; kt = kn.nodes.new('ShaderNodeTexImage'); kt.image = bpy.data.images.load(os.path.join(OUT, f'karpet_{WARNA_KARPET}.png')); kn.links.new(kt.outputs['Color'], kn.nodes['Principled BSDF'].inputs['Base Color'])
M['karpet'] = KM; KM['warna'] = WARNA_KARPET


def karpet(len_):
    """lembar karpet: x = panjang, tebal 1,6 cm. Lembar 3 m memakai gambar yang sama tanpa satu meter di tengahnya (motif berulang tiap 0,5 m)"""
    m = Mesh(); h, w = .016, .6; X = [(-len_ / 2, 0), (0, len_ / 8), (0, 1 - len_ / 8), (len_ / 2, 1)]
    for (a, s), (b, t) in ((X[0], X[1]), (X[2], X[3])): m.quad('karpet', [V(a, h, w), V(b, h, w), V(b, h, -w), V(a, h, -w)], [(s, 0), (t, 0), (t, 1), (s, 1)])
    c = [V(-len_ / 2, 0, w), V(len_ / 2, 0, w), V(len_ / 2, 0, -w), V(-len_ / 2, 0, -w)]
    for i in range(4): p, q = c[i], c[(i + 1) % 4]; m.quad('karpet', [p, q, q + V(0, h, 0), p + V(0, h, 0)], [(.5, .004)] * 4)
    return m


MOD = {'pl_lampu': lampu, 'pl_kipas': kipas, 'pl_rak': rak, 'pl_kereta': kereta, 'pl_pagar': pagar}
objs = [to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)] + [to_object(f'pl_karpet{n}', karpet(n), M) for n in (4, 3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'perlengkapan_haram.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'perlengkapan_haram.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'perlengkapan_haram.glb')))

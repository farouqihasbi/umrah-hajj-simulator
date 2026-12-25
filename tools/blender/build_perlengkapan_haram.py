# Perlengkapan ruang salat Masjidil Haram: kipas plafon, rak mushaf di tiang, kereta wadah air Zamzam, dan pagar kuningan.
#
#   python tools/blender/build_perlengkapan_haram.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin perlengkapan_haram.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/perlengkapan_haram.glb
#
# Bentuk dan warna mengikuti foto rujukan haram-01, haram-03 dan haram-05 (referensi/interior/SUMBER.md, foto 2010 dan 2011); ukurannya ditaksir.
# Punggung mushaf hanya warna dan garis, tanpa tulisan. Berkas ini terpisah dari interior_haram.glb supaya bisa dibuat ulang tanpa Rhino.
# Sumbu modul: +z = muka benda, y ke atas. Bahan `bilah` diputar permainan (render/haram/Perlengkapan.tsx) mengelilingi sumbu y modulnya.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Atlas, Mesh, V, pbr, export, to_object, tris, world_frame, side_frame

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

A = Atlas(256)
WARNA = {'kayu': ((184, 140, 92), 120, 0), 'kayu_gelap': ((104, 68, 38), 130, 0), 'krem': ((222, 200, 152), 110, 0), 'krem_gelap': ((186, 164, 118), 120, 0), 'baja': ((206, 208, 210), 70, 70),
         'gelap': ((44, 42, 42), 150, 0), 'putih': ((240, 238, 232), 90, 0), 'cokelat': ((92, 70, 54), 110, 0), 'emas': ((206, 160, 72), 75, 150)}
for i, n in enumerate(WARNA): A.region(n, (i % 4) * 32, 160 + (i // 4) * 32, 28, 28)
A.region('buku', 0, 0, 256, 64); A.region('serat', 0, 72, 256, 80)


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
tex = A.bake(OUT, 'atlas_perlengkapan', 1.2)
M = {'perlengkapan': pbr('perlengkapan', tex), 'bilah': pbr('bilah', color=(.18, .13, .10), rough=.55)}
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


MOD = {'pl_kipas': kipas, 'pl_rak': rak, 'pl_kereta': kereta, 'pl_pagar': pagar}
objs = [to_object(f'{n}_lod{i}', f(i), M) for n, f in MOD.items() for i in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'perlengkapan_haram.glb'), objs)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'perlengkapan_haram.blend'))
print('SELESAI', os.path.getsize(os.path.join(OUT, 'perlengkapan_haram.glb')))

# Kompleks Abraj Al-Bait: badan podium dan menara, kepala Menara Jam, gapura utama, petak lengkung kaki podium, dan kanopi sayap barat.
#
#   python tools/blender/build_abraj.py <folder keluaran>          (modul bpy, Pillow, numpy)
#   blender --background --factory-startup --python tools/blender/build_abraj.py -- <folder keluaran>
# lalu salin abraj.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/abraj.glb
#
# Tapak dan tinggi tiap bagian dibaca dari src/game/data/abrajOsm.ts (OpenStreetMap, ODbL). Susunan muka bangunan (deret lengkung, jendela,
# gapura, muka jam, tenda atap) adalah tafsiran sendiri dari gambar acuan bentuk; tidak ada mesh atau tekstur pihak lain yang disalin.
# Peta cahaya malam memuat jendela menyala dan sorot lampu lembut di batu. Pola jendela dimodelkan sebagai benda, lalu dipotret tegak lurus dengan Cycles menjadi tekstur warna, normal, kasar/logam dan cahaya malam.
# Semua bidang kaligrafi dikosongkan.
import json
import math
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import numpy as np
from mathutils import Vector
from PIL import Image
from asetlib import V, export, save_set

OUT = os.path.abspath((sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
TS = open(os.path.join(HERE, '../../src/game/data/abrajOsm.ts'), encoding='utf8').read()
PARTS = json.loads(re.sub(r',(\s*\])', r'\1', re.search(r'ABRAJ_PARTS: OsmPart\[\] = (\[.*?\n\])', TS, re.S).group(1)))
CX, CZ = -66.5, 486.25                                     # sumbu Menara Jam (CLOCK di config/abraj.ts)
rnd = random.Random(7)

# nama bahan: (warna sRGB, kasar, logam, terang malam 0..1)
P = {
    'batu': ((196, 178, 145), .75, 0, 0), 'batu2': ((181, 162, 129), .78, 0, 0), 'terang': ((214, 200, 170), .7, 0, 0), 'granit': ((104, 106, 110), .35, 0, 0),
    'granit2': ((80, 79, 80), .32, 0, 0), 'abu': ((150, 146, 142), .6, 0, 0), 'putih': ((236, 232, 222), .55, 0, 0), 'gelap': ((38, 40, 44), .4, 0, 0), 'coklat': ((84, 62, 60), .5, 0, 0),
    'coklat2': ((64, 48, 48), .5, 0, 0), 'emas': ((214, 168, 62), .32, 1, 0), 'kaca': ((128, 170, 180), .12, .5, 1), 'kaca_mati': ((112, 154, 166), .12, .5, .06),
    'kaca_hijau': ((62, 112, 112), .15, .5, .5), 'rangka': ((92, 90, 86), .5, .2, 0), 'tenda': ((244, 243, 238), .85, 0, 0), 'jam': ((240, 238, 230), .6, 0, .9), 'hitam': ((40, 42, 46), .4, 0, 0),
    'atap': ((168, 162, 150), .9, 0, 0), 'hijau': ((20, 98, 62), .5, 0, .3),
}


class M:
    """penampung sisi; tiap sisi mengingat nama bahan `P`, atau (nama ubin, UV) untuk bidang bertekstur"""

    def __init__(self): self.v, self.f = [], []

    def face(self, p, pts, uv=None):
        b = len(self.v); self.v += pts; self.f.append((p, list(range(b, b + len(pts))), uv))

    def rect(self, p, F, u0, u1, v0, v1, d=0.0, uv=None): self.face(p, [F(u0, v0, d), F(u1, v0, d), F(u1, v1, d), F(u0, v1, d)], uv)

    def box(self, p, F, u0, u1, v0, v1, d0, d1, sides='LRTB'):
        self.rect(p, F, u0, u1, v0, v1, d1)
        for s, a, b in (('L', (u0, v1), (u0, v0)), ('R', (u1, v0), (u1, v1)), ('T', (u1, v1), (u0, v1)), ('B', (u0, v0), (u1, v0))):
            if s in sides: self.face(p, [F(*a, d0), F(*b, d0), F(*b, d1), F(*a, d1)])

    def lathe(self, p, prof, n, at, turn=0.0, cap=True, sx=1.0, sz=1.0):
        """benda putar bersumbu tegak: prof = [(jari-jari, tinggi)] dari bawah ke atas; `p` boleh daftar nama per ruas"""
        ring = lambda r, y: [V(at.x + math.cos(turn - i / n * 2 * math.pi) * r * sx, at.y + y, at.z + math.sin(turn - i / n * 2 * math.pi) * r * sz) for i in range(n)]
        R = [ring(*q) for q in prof]
        for k in range(len(R) - 1):
            for i in range(n):
                j = (i + 1) % n; q = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]]
                if prof[k][0] < 1e-6: q = q[1:]
                elif prof[k + 1][0] < 1e-6: q = q[:3]
                self.face(p if isinstance(p, str) else p[k], q)
        if cap and prof[-1][0] > 1e-6: self.face(p if isinstance(p, str) else p[-1], R[-1])


# ---------------------------------------------------------------- bingkai dan lengkung
def panel(at=V(0, 0, 0)): return lambda u, v, d: at + V(u, v, d)                              # modul: u kanan, v atas, d ke luar (+z)
def run_frame(a, b):
    """bingkai ruas garis luar a → b; di data, sisi luar ada di (−dz, dx) sehingga u = arah a → b terlihat ke kanan dari luar"""
    l = math.hypot(b[0] - a[0], b[1] - a[1]); dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
    return (lambda u, v, d: V(a[0] + dx * u - dz * d, v, a[1] + dz * u + dx * d)), l
def sub(F, u0, v0=0.0, d0=0.0): return lambda u, v, d: F(u0 + u, v0 + v, d0 + d)
def lancip(r, y0, y1, n):
    """lengkung lancip dari kiri ke kanan (sama dengan archPoints di render/haram/gateGeo.ts)"""
    L = [(-r * math.cos(i / n * math.pi / 2) ** .92, y0 + (y1 - y0) * (.86 * math.sin(i / n * math.pi / 2) + .14 * (i / n) ** 3)) for i in range(n + 1)]
    return L + [(-x, y) for x, y in reversed(L[:-1])]


def arch_wall(m, p, F, hw, v0, v1, arc, d, depth, soffit=None):
    """dinding selebar 2·hw dengan satu bukaan lengkung `arc` yang turun lurus sampai v0"""
    r = arc[-1][0]
    if hw > r + 1e-6:
        m.rect(p, F, -hw, -r, v0, v1, d); m.rect(p, F, r, hw, v0, v1, d)
    for (x0, y0), (x1, y1) in zip(arc, arc[1:]): m.face(p, [F(x0, y0, d), F(x1, y1, d), F(x1, v1, d), F(x0, v1, d)])
    if depth:
        q = [(-r, v0)] + arc + [(r, v0)]
        for a, b in zip(q, q[1:]): m.face(soffit or p, [F(*a, d), F(*a, d - depth), F(*b, d - depth), F(*b, d)])


def ablaq(m, F, arc, t, d, cols=('terang', 'abu'), legs=None, k=1):
    """lengkung batu dua warna selebar t di luar `arc`; `legs` = sampai ketinggian mana kakinya diteruskan"""
    c = (0, sum(q[1] for q in arc) / len(arc) - 1.0); o = []
    for i, (x, y) in enumerate(arc):
        a, b = arc[max(0, i - 1)], arc[min(len(arc) - 1, i + 1)]; n = (-(b[1] - a[1]), b[0] - a[0]); l = math.hypot(*n) or 1; o.append((x + n[0] / l * t, y + n[1] / l * t))
    for i in range(len(arc) - 1): m.face(cols[(i // k) % 2], [F(*arc[i], d), F(*arc[i + 1], d), F(*o[i + 1], d), F(*o[i], d)])
    if legs is not None:
        h = arc[0][1] - legs; n = max(1, round(h / .9))
        for s in (-1, 1):
            x0, x1 = sorted((s * arc[-1][0], s * (arc[-1][0] + t)))
            for i in range(n): m.rect(cols[(i + 1) % 2], F, x0, x1, legs + h * i / n, legs + h * (i + 1) / n, d)
    return o


def arch_glass(m, p, F, arc, v0, d):
    for (x0, y0), (x1, y1) in zip(arc, arc[1:]): m.face(p, [F(x0, v0, d), F(x1, v0, d), F(x1, y1, d), F(x0, y0, d)])
def mullions(m, F, r, v0, v1, d, nx, ny, w=.07, p='rangka', top=None):
    """rangka jendela; `top(u)` = tinggi lengkung di u"""
    for i in range(1, nx): u = -r + 2 * r * i / nx; m.box(p, F, u - w / 2, u + w / 2, v0, (top(u) if top else v1), d, d + .06, 'LR')
    for j in range(1, ny): v = v0 + (v1 - v0) * j / ny; m.box(p, F, -r, r, v - w / 2, v + w / 2, d, d + .06, 'TB')
def col(m, F, u, v0, v1, d, r, n=8, p='granit', cap='terang'):
    at = F(u, 0, d); h = v1 - v0
    m.lathe([cap, p, p, cap, cap], [(r * 1.5, v0), (r * 1.5, v0 + h * .05), (r, v0 + h * .06), (r * .92, v0 + h * .86), (r * 1.6, v0 + h * .97), (r * 1.6, v1)][:6], n, at, cap=False)
def lantern(m, F, u, v, d):
    at = F(u, v, d); m.lathe(['emas', 'putih', 'emas', 'emas'], [(.12, -.75), (.27, -.5), (.27, .35), (.14, .6), (0, .85)], 6, at); m.box('emas', F, u - .03, u + .03, v + .8, v + .86, d - .7, d, 'TB')
def balustrade(m, F, u0, u1, v0, d, q):
    m.box('putih', F, u0, u1, v0 + .95, v0 + 1.1, d - .12, d, 'TB')
    if q: m.rect('abu', F, u0, u1, v0, v0 + .95, d - .06); return
    n = max(1, round((u1 - u0) / .42))
    for i in range(n + 1): u = u0 + (u1 - u0) * i / n; m.box('putih', F, u - .045, u + .045, v0, v0 + .95, d - .1, d - .02, 'LR')


# ---------------------------------------------------------------- modul petak kaki podium (7,4 m; estimasi)
BAY, BH, SH = 7.4, 31.0, 30.0
def top_of(arc):
    def f(u):
        for (x0, y0), (x1, y1) in zip(arc, arc[1:]):
            if x0 <= u <= x1: return y0 + (y1 - y0) * (u - x0) / ((x1 - x0) or 1)
        return arc[0][1]
    return f


def lower(m, F, q, lattice):
    """tingkat bawah 0–21 m: pilar batu, tiang granit kembar, lengkung dua warna di bidang granit, kaca atau kisi"""
    n = (7, 4)[q]; arc = lancip(1.8, 11.4, 16.9, n); W = BAY / 2
    for s in (-1, 1):
        a, b = sorted((s * W, s * 3.05)); m.box('granit', F, a, b, 0, 1.7, 0, .95, 'LRT'); m.box('batu', F, a, b, 1.7, 21, 0, .85, 'LR')
        if not q: lantern(m, F, s * W, 15.8, 1.35) if s > 0 else None
        col(m, F, s * 2.62, 0, 10.4, .62, .3, (8, 5)[q])
    m.box('terang', F, -3.05, 3.05, 10.4, 11.1, .2, .8, 'TB' if q else 'LRTB')
    arch_wall(m, 'granit', F, 3.05, 11.1, 19.2, arc, .5, 0 if q else .35, 'abu'); ablaq(m, F, arc, .62, .56, k=1)
    # bidang samping kaca di bawah kepala tiang
    for s in (-1, 1): a, b = sorted((s * 3.05, s * 1.8)); m.rect('batu2', F, a, b, 5.4, 10.4, .2)
    arch_glass(m, 'kaca', F, [(-1.8, 11.4)] + arc[1:-1] + [(1.8, 11.4)], 5.4, .14)
    if lattice:
        nn = (9, 4)[q]; tf = top_of(arc)
        mullions(m, F, 1.8, 5.4, 16.4, .15, nn, 0, .12, 'putih', tf)
        for j in range((22, 9)[q]):
            v = 5.7 + (11.2 / (22, 9)[q]) * j; r = 1.8 if v < 11.4 else max(0, 1.8 * math.sqrt(max(0, 1 - ((v - 11.4) / 5.5) ** 2))); m.box('putih', F, -r, r, v - .06, v + .06, .15, .22, '')
    else: mullions(m, F, 1.8, 5.4, 15.5, .15, 4, 5, .09, 'rangka', top_of(arc))
    # lantai dasar: etalase gelap di bawah ambang dua warna
    m.rect('gelap', F, -3.05, 3.05, 0, 4.2, .05); mullions(m, F, 3.05, 0, 4.2, .06, 4, 0, .1)
    for i in range(8): u = -3.05 + i * 6.1 / 8; m.box(('terang', 'granit')[i % 2], F, u, u + 6.1 / 8, 4.2, 5.4, 0, .42, 'B')
    m.box('batu', F, -W, W, 19.2, 20.6, 0, .95, 'TB'); m.box('terang', F, -W, W, 20.6, 21, 0, 1.1, 'TB')


def bay(m, F, q):
    """petak muka utama, 0–31 m"""
    lower(m, F, q, False); W = BAY / 2; balustrade(m, F, -2.3, 2.3, 21, .9, q)
    m.box('granit', F, -2.75, 2.75, 21, 30.2, 0, .3, 'LRT'); m.rect('kaca', F, -1.45, 1.45, 21.2, 28.2, .36); mullions(m, F, 1.45, 21.2, 28.2, .37, 3, 4, .09)
    for i in range(9): u = -2.3 + i * 4.6 / 9; m.box(('terang', 'abu')[i % 2], F, u, u + 4.6 / 9, 28.2, 29.4, .3, .5, 'B')
    for s in (-1, 1):
        m.rect('batu', F, *sorted((s * W, s * 2.75)), 21, 31, .06); a, b = sorted((s * 1.5, s * 2.3)); m.rect('terang', F, a, b, 26.9, 28.2, .5)
        for du in (1.7, 2.12): col(m, F, s * du, 21, 26.9, .62, .15, (6, 4)[q])
    m.box('batu', F, -W, W, 30.2, 31, 0, .45, 'TB')


def wing(m, F, q):
    """petak sayap barat, 0–30 m: kisi di lengkung, teras beratap tenda"""
    lower(m, F, q, True); W = BAY / 2; balustrade(m, F, -W, W, 21, .9, q); arc = lancip(2.2, 24.2, 25.4, (4, 3)[q])
    arch_wall(m, 'granit', F, W, 21, 27, arc, .1, 0, None); arch_glass(m, 'gelap', F, arc, 21, .02)
    for s in (-1, 1): m.box('batu', F, *sorted((s * W, s * 3.1)), 21, 28.4, 0, .85, 'LRT')
    m.box('terang', F, -W, W, 27, 27.5, 0, .9, 'TB'); m.box('batu', F, -W, W, 27.5, 30, 0, .15, 'T')
    nu, nv = ((10, 5), (6, 2))[q]
    def g(i, j):
        u, t = -W + BAY * i / nu, j / nv; e = abs(u) / W
        return F(u, 28.6 + 2.6 * math.sin(t * math.pi * .62) * (1 - .55 * e ** .7) + .5 * t, .1 + (5.2 - .8 * (1 - (2 * e - 1) ** 2) * t) * t)
    for j in range(nv):
        for i in range(nu): m.face('tenda', [g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j)][::-1])
    if not q: m.lathe('putih', [(.09, 24), (.07, 30.4)], 5, F(W, 0, 1.2), cap=False)


# ---------------------------------------------------------------- gapura utama (32,7 × 55 m)
def portal(m, F, q):
    n = (9, 5)[q]; A = lancip(5.2, 13.6, 26.6, n); H = 55.0; HW = 16.35
    # badan tengah granit dengan satu lengkung besar; di dalamnya relung sedalam 3 m
    arch_wall(m, 'granit', F, 7.6, 0, 30.6, A, 1.3, 4.3, 'granit2'); ablaq(m, F, A, .95, 1.36, legs=10.5); ablaq(m, F, [(x * 1.2, y + (1.3 if abs(x) < 5 else 0)) for x, y in A], .28, 1.4, ('putih', 'putih'))
    arch_glass(m, 'kaca', F, A, 11.2, -2.9); mullions(m, F, 5.2, 11.2, 24, -2.88, 6, 5, .14, 'rangka', top_of(A))
    m.box('granit2', F, -5.2, 5.2, 9.6, 11.2, -3, -2.5, 'B'); m.box('emas', F, -5.2, 5.2, 11.1, 11.35, -3, -2.4, 'TB')
    m.rect('kaca_hijau', F, -5.2, 5.2, 0, 9.6, -2.9); mullions(m, F, 5.2, 0, 9.6, -2.88, 8, 3, .16, 'emas')
    for s in (-1, 1):
        for x in (4.5, 3.5): col(m, F, s * x, 0, 10.6, .6 if x > 4 else -.6, .42, (10, 6)[q], 'granit2')
        m.rect('terang', F, *sorted((s * 6.9, s * 5.5)), 11.2, 13.2, 1.38)
        if not q: m.lathe('putih', [(.75, -.06), (.75, .06)], 12, F(s * 5.7, 28.2, 1.36)) if False else None; lantern(m, F, s * 6.4, 9, 2.0)
    m.box('putih', F, -7.0, 7.0, 29.5, 29.8, 1.3, 1.42, 'TB')
    for s in (-1, 1): m.box('putih', F, *sorted((s * 7.0, s * 6.75)), 14.4, 29.8, 1.3, 1.42, 'LR')
    # di atas lengkung: empat jendela, papan hijau, deret lima lengkung, dan serambi puncak
    m.rect('granit', F, -7.6, 7.6, 30.6, 38.2, .7); m.box('granit', F, -7.6, 7.6, 30.2, 30.8, .7, 1.45, 'TB')
    for i in range(4): u = -5.1 + i * 3.4; m.rect('kaca', F, u - .85, u + .85, 31.4, 37.6, .76); mullions(m, sub(F, u), .85, 31.4, 37.6, .77, 2, 4, .08)
    for i in range(3): u = -3.4 + i * 3.4; m.box('granit2', F, u - .4, u + .4, 31, 37.8, .7, 1.05, 'LR')
    m.box('batu', F, -7.6, 7.6, 38.2, 40.6, .6, 1.2, 'TB'); m.rect('hijau', F, -6.4, 6.4, 38.45, 40.35, 1.26)
    def loggia(u0, u1, k, v0, v1, d, glass):
        w = (u1 - u0) / k; a = lancip(w * .36, v0 + (v1 - v0) * .62, v1 - .5, (4, 3)[q])
        for i in range(k):
            G = sub(F, u0 + w * (i + .5)); arch_wall(m, 'terang', G, w / 2, v0, v1, a, d, 0); arch_glass(m, glass, G, a, v0, d - .55)
            ablaq(m, G, a, .16, d + .03) if not q else None
            for s in ((-1, 1) if i == k - 1 else (-1,)): col(m, G, s * w / 2, v0, a[0][1], d + .22, .16, (6, 4)[q], 'abu')
    loggia(-6.8, 6.8, 5, 40.6, 48.2, 1.0, 'kaca'); m.box('granit', F, -7.6, 7.6, 48.2, 49.4, .6, 1.3, 'TB'); loggia(-6.8, 6.8, 5, 49.4, 54.2, 1.0, 'kaca')
    for s in (-1, 1): m.rect('granit', F, *sorted((s * 7.6, s * 6.8)), 38, H, 1.0)
    # dua menara samping
    for s in (-1, 1):
        G = sub(F, s * 11.98); w = 4.37; a = lancip(2.3, 11.2, 15.9, (7, 4)[q])
        arch_wall(m, 'granit', G, w, 0, 18.4, a, .9, 1.6, 'granit2'); ablaq(m, G, a, .6, .96, legs=9.6); arch_glass(m, 'kaca', G, a, 5.2, -.6); mullions(m, G, 2.3, 5.2, 15, -.58, 4, 5, .1, 'rangka', top_of(a)); m.rect('gelap', G, -2.3, 2.3, 0, 5.2, -.6)
        for x in (-2.9, 2.9): col(m, G, x, 0, 9.6, 1.25, .34, (8, 5)[q], 'granit2')
        m.box('putih', G, -w, w, 18.4, 20.4, .5, 1.3, 'TB'); m.rect('granit', G, -w, w, 20.4, 29.6, .9); m.rect('kaca', G, -1.6, 1.6, 20.6, 28, .98); mullions(m, G, 1.6, 20.6, 28, .99, 3, 5, .09)
        for i in range(7): u = -2.4 + i * 4.8 / 7; m.box(('terang', 'abu')[i % 2], G, u, u + 4.8 / 7, 28, 29.2, .9, 1.1, 'B')
        for x in (-2.35, -1.95, 1.95, 2.35): col(m, G, x, 20.4, 26.8, 1.2, .15, (6, 4)[q], 'abu')
        m.box('terang', G, -w, w, 29.6, 31.4, .5, 1.1, 'TB'); m.rect('granit', G, -w, w, 31.4, 49, .9)
        for x in (-2.35, 2.35): H2 = sub(G, x); m.rect('kaca', H2, -.95, .95, 31.8, 47.6, .97); mullions(m, H2, .95, 31.8, 47.6, .98, 3, 9, .08)
        m.box('granit2', G, -.65, .65, 31.8, 45, .9, 1.2, 'LRT'); m.box('terang', G, -.75, .75, 45.8, 47.4, .9, 1.15, 'LRTB')
        F_, (F) = F, sub(F, s * 11.98); loggia(-3.4, 3.4, 2, 49.4, 54.2, 1.0, 'kaca'); F = F_
        for t in (-1, 1): m.rect('granit', G, *sorted((t * w, t * 3.4)), 49, H, 1.0)
        m.rect('granit', G, -3.4, 3.4, 49, 49.4, 1.0)
        e = s * HW; m.face('granit', [F(e, 0, 0), F(e, 0, 1), F(e, H, 1), F(e, H, 0)][::(1 if s > 0 else -1)])
    m.box('granit2', F, -HW - .3, HW + .3, 54.2, 55.2, 0, 1.6, 'LRTB')


# ---------------------------------------------------------------- kepala Menara Jam (356–601 m), titik asal di sumbu menara
def poly_of(i): return [(x - CX, z - CZ) for x, z in PARTS[i]['p']]
def runs(p): return [(p[i], p[(i + 1) % len(p)]) for i in range(len(p))]
def pick(y0, y1, near=None, n=1):
    r = [i for i, s in enumerate(PARTS) if s['y0'] == y0 and s['y1'] == y1]; return r if n == 0 else r[0]
def grow(p, d):
    o = []
    for i, q in enumerate(p):
        def nrm(a, b): l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; return (-(b[1] - a[1]) / l, (b[0] - a[0]) / l)
        a, b = nrm(p[i - 1], q), nrm(q, p[(i + 1) % len(p)]); s = (a[0] + b[0], a[1] + b[1]); l = math.hypot(*s)
        k = min(1.5, 2 / l) * d if l > .2 else d; o.append((q[0] + (s[0] / l if l > .2 else a[0]) * k, q[1] + (s[1] / l if l > .2 else a[1]) * k))
    return o
def cap(m, p, poly, y, down=False):
    from mathutils.geometry import tessellate_polygon
    for t in tessellate_polygon([[Vector((x, z, 0)) for x, z in poly]]):
        a, b, c = [poly[i] for i in t]; up = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0
        if up == down: b, c = c, b
        m.face(p, [V(q[0], y, q[1]) for q in (a, b, c)])
def slab(m, p, poly, y0, y1, d=0.0, top=True, bottom=True):
    g = grow(poly, d) if d else poly
    for a, b in runs(g): F, l = run_frame(a, b); m.rect(p, F, 0, l, y0, y1)
    if top: cap(m, p, g, y1)
    if bottom: cap(m, p, g, y0, True)


def dial_plate(m, F, w, h, y0): m.rect(('t_jam_muka', None), F, -w / 2, w / 2, y0, y0 + h, 0, [(0, 0), (1, 0), (1, 1), (0, 1)])
def head(m, q):
    A = V(0, 0, 0); seg = (16, 10, 8)[q]
    slab(m, 'batu', poly_of(pick(356, 372)), 356, 372); slab(m, 'batu', poly_of(pick(356, 364)), 356, 364)
    # leher bertiang yang melebar ke atas
    for i, y0, y1, wide in ((pick(364, 389), 364, 389, 0), (pick(389, 403), 389, 403, 1)):
        p = poly_of(i); slab(m, 'coklat2', grow(p, -.9), y0, y1, 0, False, False)
        for a, b in runs(p):
            F, l = run_frame(a, b)
            if l < 6: m.rect('coklat', F, 0, l, y0, y1, 0); continue
            k = max(1, round(l / 6.6)); w = l / k
            for j in range(k):
                G = sub(F, w * (j + .5)); r = w / 2 - .75; arc = lancip(r, y1 - r * 1.5 - 1.2, y1 - 1.2, (5, 3, 2)[q]); arch_wall(m, 'coklat', G, w / 2, y0, y1, arc, 0, (.8, 0, 0)[q]); arch_glass(m, 'kaca', G, arc, y0, -.75)
                if q == 0: mullions(m, G, r, y0, arc[0][1], -.74, 2, 4 if wide else 7, .18); m.box('coklat', G, -w / 2 - .45, -w / 2 + .45, y0, y1 - 2, 0, .7, 'LR')
        slab(m, 'coklat', p, y1 - .6, y1, .8)
    # pita bidang tulisan (kosong: perlu aset kaligrafi) berbingkai emas
    p = poly_of(pick(403, 416.5)); slab(m, 'coklat', p, 403, 416.5)
    for y in (403.4, 415.2): slab(m, 'emas', p, y, y + .9, .35, q == 0, q == 0)
    slab(m, 'atap', p, 416.5, 416.9, .5)
    # galeri di bawah jam dan empat paviliun sudutnya
    p = poly_of(pick(416.5, 426)); slab(m, 'granit2', p, 416.5, 426, 0, True, False)
    for a, b in runs(p):
        F, l = run_frame(a, b); k = round(l / 8.6); w = l / k
        for j in range(k):
            G = sub(F, w * (j + .5)); m.rect('putih', G, -w * .42, w * .42, 418, 424.2, .15)
            for s in (-1, 1): arc = lancip(1.35, 421.2, 423.3, (4, 3, 2)[q]); arch_glass(m, 'kaca', sub(G, s * 1.75), arc, 417.4, .25); ablaq(m, sub(G, s * 1.75), arc, .3, .3, ('granit2', 'terang')) if q == 0 else None
    for sx in (-1, 1):
        for sz in (-1, 1):
            at = V(sx * 30.7, 0, sz * 27.35); m.lathe('granit2', [(7.2, 416.5), (7.2, 424.5)], 8, at, math.pi / 8); m.lathe('putih', [(7.7, 424.5), (7.0, 426.8)], 8, at, math.pi / 8)
            for k in range(8 if q < 2 else 0):
                t = -k / 8 * 2 * math.pi; nx, nz = math.cos(t), math.sin(t); F = (lambda c, nx, nz: lambda u, v, d: V(c.x + nx * d + nz * u, v, c.z + nz * d - nx * u))(at, nx, nz)
                m.rect('putih', F, -2.3, 2.3, 418, 423.6, 6.72)
                for s in (-1, 1): arch_glass(m, 'gelap', sub(F, s * 1.05), lancip(.85, 420.6, 422.4, 3), 417.4, 6.8)
            m.lathe(['putih', 'emas', 'emas', 'emas', 'emas', 'emas', 'emas', 'emas'], [(3.5, 426.8), (3.5, 428), (3.7, 429.2), (3.3, 431), (2, 432.6), (.35, 433.6), (.6, 435), (.15, 436.4), (0, 439.5)], seg, at)
    # blok jam: badan gelap, empat pilar sudut berpanel emas, dan kubah di atasnya
    slab(m, 'granit2', [(-31.5, -22.35), (-31.5, 22.35), (31.5, 22.35), (31.5, -22.35)], 426, 469.5, 0, True, False)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x0, x1 = sorted((sx * 22, sx * 33)); z0, z1 = sorted((sz * 14.9, sz * 23.85)); q4 = [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]
            slab(m, 'granit2', q4, 426, 486, 0, False, False); c = ((x0 + x1) / 2, (z0 + z1) / 2); g = [(c[0] + (x - c[0]) * .82, c[1] + (z - c[1]) * .92) for x, z in q4]
            for i in range(4): j = (i + 1) % 4; m.face('granit2', [V(q4[i][0], 486, q4[i][1]), V(q4[j][0], 486, q4[j][1]), V(g[j][0], 492, g[j][1]), V(g[i][0], 492, g[i][1])])
            slab(m, 'granit2', g, 492, 495, .3); m.lathe(['putih', 'emas', 'emas', 'emas', 'emas', 'emas', 'emas', 'emas'], [(4.1, 495), (4.1, 496.4), (4.4, 498), (3.9, 500.2), (2.3, 502.2), (.4, 503.2), (.7, 504.6), (.15, 506), (0, 508)], seg, V(c[0], 0, c[1]))
            if q == 2: continue
            for a, b in runs(q4):
                F, l = run_frame(a, b)
                if F(l / 2, 0, 1).x * sx < abs(F(l / 2, 0, 0).x) and F(l / 2, 0, 1).z * sz < abs(F(l / 2, 0, 0).z): continue          # hanya dua muka luar
                G = sub(F, l / 2); hw = l / 2 - 1.0
                for v0, v1 in ((428.5, 438), (439.5, 467.5), (470, 484)):
                    for u0, u1, a0, a1 in ((-hw, -hw + .4, v0, v1), (hw - .4, hw, v0, v1), (-hw, hw, v0, v0 + .4), (-hw, hw, v1 - .4, v1)): m.box('emas', G, u0, u1, a0, a1, 0, .2, '' if q else 'LRTB')
                    kk = 5 if q else 7
                    for i in range(1, kk): u = -hw + 2 * hw * i / kk; m.box('emas', G, u - .14, u + .14, v0 + .4, v1 - .4, 0, .14, '' if q else 'LR')
    F4 = [(lambda u, v, d: V(-u, v, -23.85 - d)), (lambda u, v, d: V(u, v, 23.85 + d)), (lambda u, v, d: V(33 + d, v, -u)), (lambda u, v, d: V(-33 - d, v, u))]
    for i, F in enumerate(F4):
        w, dd = ((43, .35) if i < 2 else (39, .35)); m.box('emas', F, -w / 2, w / 2, 426, 469.2, -2, dd - .05, 'LRTB'); dial_plate(m, sub(F, 0, 0, dd), w - 1.2, w - 1.2, 447.5 - (w - 1.2) / 2)
        # bidang tulisan di atas jam: putih bertepi emas berundak, dikosongkan
        W = w / 2 - 1.2; st = [(W, 469.5), (W, 477), (W - 3, 479), (W - 3.6, 482), (W - 7, 484), (W - 8, 487), (W - 12, 489), (W - 14, 491)]; e = [(-x, y) for x, y in st] + [(x, y) for x, y in reversed(st)]
        for (x0, y0), (x1, y1) in zip(e, e[1:]):
            if x1 - x0 > 1e-6: m.face('putih', [G for G in (F(x0, 469.5, -.9), F(x1, 469.5, -.9), F(x1, y1, -.9), F(x0, y0, -.9))])
            t = 0 if abs(x1 - x0) + abs(y1 - y0) < 1e-6 else .8; l = math.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / l * t, (x1 - x0) / l * t
            m.face('emas', [F(x0, y0, -.6), F(x1, y1, -.6), F(x1 + nx, y1 + ny, -.6), F(x0 + nx, y0 + ny, -.6)]); m.face('emas', [F(x0 + nx, y0 + ny, -.6), F(x1 + nx, y1 + ny, -.6), F(x1 * .8, y1 + 1.2, -7), F(x0 * .8, y0 + 1.2, -7)])
    # pangkal segi delapan, permata kaca berusuk emas, tiang puncak, dan bulan sabit
    T = math.pi / 8; m.lathe(['batu', 'emas', 'emas', 'putih', 'emas'], [(23, 469.5), (22, 489), (19, 492), (15.5, 496), (13, 500), (12.4, 500.8)], 8, A, T)
    J = [(12.0, 500.8), (13.2, 504.5), (14.2, 509), (13.9, 512.5), (11.4, 517.5), (8.6, 523), (7.0, 529)]; J = J if q < 2 else J[::2]; m.lathe('kaca', J, 16 if q == 0 else 8, A, T, False)
    if q < 2:
        for k in range(8):
            t = T - k / 8 * 2 * math.pi
            for (r0, y0), (r1, y1) in zip(J, J[1:]):
                c, s = math.cos(t), math.sin(t); w = .32; a, b = V(c * (r0 + .35), y0, s * (r0 + .35)), V(c * (r1 + .35), y1, s * (r1 + .35)); o = V(-s * w, 0, c * w); m.face('emas', [a - o, b - o, b + o, a + o][::-1])
                if q == 0:                                      # jaring belah ketupat di antara dua rusuk
                    t2 = t - math.pi / 8; r = lambda R: R * math.cos(math.pi / 16) + .25
                    for u0, u1 in ((t, t2), (t2, t), (t2, t2 - math.pi / 8), (t2 - math.pi / 8, t2)):
                        a, b = V(math.cos(u0) * r(r0), y0, math.sin(u0) * r(r0)), V(math.cos(u1) * r(r1), y1, math.sin(u1) * r(r1)); w2 = V(0, .22, 0); m.face('emas', [a - w2, a + w2, b + w2, b - w2]); m.face('emas', [a - w2, b - w2, b + w2, a + w2])
    m.lathe('emas', [(7.6, 528.6), (7.6, 530), (6.8, 532), (5.9, 545), (4.9, 560), (4.3, 569), (5.2, 573), (6.4, 577), (3, 577.4), (1.6, 578.2)], 16 if q == 0 else 8, A, T)
    if q == 0:
        for k in range(8):
            t = -k / 8 * 2 * math.pi; c, s = math.cos(t), math.sin(t); m.lathe('emas', [(.55, 532), (.5, 568), (.7, 572)], 5, V(c * 5.6, 0, s * 5.6), cap=False)
    m.lathe('emas', [(0, 578), (2.3, 579.4), (2.3, 580.8), (1.2, 582), (1.6, 583.4), (.9, 585.4)], seg, A)
    # bulan sabit terbuka ke atas: lingkaran luar jari-jari 9, puncak 601 m
    n = (22, 14, 10)[q]; yc, R0 = 593.9, 9.0
    def pt(i):
        t = -math.pi / 2 + (i / n * 2 - 1) * math.radians(142); k = math.sin(i / n * math.pi) ** .8; th = .12 + 2.0 * k; return math.cos(t), math.sin(t), th
    for i in range(n):
        (c0, s0, a0), (c1, s1, a1) = pt(i), pt(i + 1)
        cs = lambda c, s, a: [V(c * (R0 - a + a * (.5 + .5 * math.cos(w))), yc + s * (R0 - a + a * (.5 + .5 * math.cos(w))), a * .55 * math.sin(w)) for w in [k / 6 * 2 * math.pi for k in range(6)]]
        a, b = cs(c0, s0, a0), cs(c1, s1, a1)
        for k in range(6): m.face('emas', [a[k], a[(k + 1) % 6], b[(k + 1) % 6], b[k]][::-1])


# ---------------------------------------------------------------- badan: podium dan menara
TILE = {'t_menara': (15.2, 14.4), 't_kaca': (13.2, 14.4), 't_jendela': (18.4, 17.6), 't_deret': (9.2, 22.0)}
BAYS = {'t_menara': 4, 't_kaca': 2, 't_jendela': 4, 't_deret': 2}
def skin(m, t, F, u0, u1, y0, y1, d=0.0, one=False):
    """bidang bertekstur: jumlah petak dibulatkan, dan jumlah lantai utuh"""
    w, h = TILE[t]; k = BAYS[t]; a = max(1, round((u1 - u0) / w * k)) / k; b = 1 if one else max(1, round((y1 - y0) / h * 4)) / 4
    m.rect((t, None), F, u0, u1, y0, y1, d, [(0, 0), (a, 0), (a, b), (0, b)])
def wall(m, F, l, zones, edge=1.6, p='batu'):
    """satu muka: sudut batu menonjol, dan zona-zona [(tekstur atau None, y0, y1)] di tengahnya"""
    e = min(edge, l * .16)
    for t, y0, y1 in zones:
        if t is None or l < 5: m.rect(p, F, 0, l, y0, y1); continue
        m.rect(p, F, 0, e, y0, y1); m.rect(p, F, l - e, l, y0, y1); skin(m, t, F, e, l - e, y0, y1, 0, t == 't_deret')
        if l > 16:
            for u in (0, l - e): m.box(p, F, u + (.0 if u else 0), u + e, y0, y1, 0, .35, 'LR')
def clip(poly, a, b, c):
    """potong poligon dengan setengah bidang a·x + b·z ≤ c"""
    o = []
    for i, p in enumerate(poly):
        q = poly[(i + 1) % len(poly)]; dp, dq = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if dp <= 0: o.append(p)
        if (dp < 0 < dq) or (dq < 0 < dp): t = dp / (dp - dq); o.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return o
def tent(m, poly, peaks, y, h, over=2.2):
    """atap tenda: tiap puncak mendapat selnya sendiri, permukaan melengkung cekung dari puncak ke tepi sel"""
    g = grow(poly, over)
    for i, c in enumerate(peaks):
        cell = g
        for j, o in enumerate(peaks):
            if i != j: cell = clip(cell, o[0] - c[0], o[1] - c[1], (o[0] ** 2 + o[1] ** 2 - c[0] ** 2 - c[1] ** 2) / 2)
        if len(cell) < 3: continue
        rim = []
        for a, b in runs(cell):
            k = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); rim += [(a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k) for s in range(k)]
        L = [(1, 0), (.62, .16), (.32, .42), (.1, .82), (.03, 1)]; lay = [[V(c[0] + (x - c[0]) * f, y + h * k + (0 if f < 1 else (.9 if (n % 2) else 0)), c[1] + (z - c[1]) * f) for n, (x, z) in enumerate(rim)] for f, k in L]
        for a, b in zip(lay, lay[1:]):
            for n in range(len(rim)): e = (n + 1) % len(rim); m.face('tenda', [a[n], a[e], b[e], b[n]])
        m.lathe('emas', [(.5, h - .3), (.35, h + 1.2), (0, h + 3)], 6, V(c[0], y, c[1]))
def center(p): return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
def part(k): return next(s for s in PARTS if s.get('k') == k)
def cornice(m, p, y, h=3.0, d=1.0):
    slab(m, 'terang', p, y - h, y - h * .55, d * .5); slab(m, 'batu2', p, y - h * .55, y - h * .2, d * .8); slab(m, 'terang', p, y - h * .2, y + .6, d)


def podium(m):
    g = [s for s in PARTS if s['y0'] == 0]
    for s in g:
        p, H = s['p'], s['y1']
        for a, b in runs(p):
            F, l = run_frame(a, b); front = F(l / 2, 0, 0).z < 352
            if H == 80: z = [(None, 0, 31), ('t_jendela', 31, 52), ('t_deret', 52, 76), (None, 76, 80)] if front else [(None, 0, 10), ('t_jendela', 10, 62), ('t_deret', 62, 76), (None, 76, 80)]
            elif H == 67: z = [(None, 0, 51), ('t_deret', 51, 65), (None, 65, 67)]
            elif H == 50: z = [(None, 0, 31), ('t_jendela', 31, 48.6), (None, 48.6, 50)]
            elif H == 51: z = [(None, 0, 8), ('t_jendela', 8, 34), ('t_deret', 34, 49), (None, 49, 51)]
            else: z = [(None, 0, H)]
            if H == 55 and front: m.rect('batu', F, 0, l, 50, H); continue          # muka gapura punya relung sendiri (modul gapura)
            wall(m, F, l, z)
        cap(m, 'atap', p, H)
        if H in (80, 67, 51): cornice(m, p, H, 3.6 if H == 80 else 2.4, 1.1)
        if H == 50:
            for a, b in runs(p): F, l = run_frame(a, b); m.box('putih', F, 0, l, 50, 51.1, -.2, .2, 'T')
def towers(m, which):
    for k in which:
        s = part(k); p, y0, H = s['p'], s['y0'], s['y1']; c = center(p); tall = k in ('qibla', 'maqam')
        for a, b in runs(p):
            F, l = run_frame(a, b)
            if tall: wall(m, F, l, [('t_menara', y0, 206), ('t_deret', 206, 219), (None, 219, H)], 2.6)
            else: wall(m, F, l, [('t_menara', y0, H - 34), ('t_deret', H - 34, H - 20), ('t_menara', H - 20, H - 6), (None, H - 6, H)], 2.4)
            # sabuk mendatar tipis tiap ±45 m
            for y in range(int(y0) + 44, int(H) - 40, 44): m.box('terang', F, 0, l, y, y + .9, 0, .5, 'TB')
        if not tall: cap(m, 'atap', p, H)
        cornice(m, p, H if not tall else 222, 4, 1.5); cornice(m, p, y0 + 4.4, 1.6, .7)
        if tall:
            slab(m, 'batu2', p, 222, 229, -.6, False, False); slab(m, 'batu2', p, 229, 232.4, 1.5)
            m.lathe('putih', [(15, H + .25), (14, H + .26)], 28, V(c[0], 0, c[1]), cap=False); m.lathe('atap', [(14, H + .2), (13.9, H + .21)], 28, V(c[0], 0, c[1]))
        else:
            g = [(c[0] + (x - c[0]) * .8, c[1] + (z - c[1]) * .8) for x, z in p]; slab(m, 'kaca', g, H, H + 4.5, 0, False, False)
            xs, zs = [q[0] for q in p], [q[1] for q in p]; L = max(zs) - min(zs); n = 3 if k in ('zamzam', 'hajar') else 4; pk = []
            for i in range(n):
                z = min(zs) + L * (i + .5) / n; row = [q for a, b in runs(p) for q in [a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])] if (a[1] - z) * (b[1] - z) < 0] if L else []
                x0, x1 = min(row), max(row); pk += [((x0 + x1) / 2, z)] if n == 3 else [(x0 + (x1 - x0) * .25, z), (x0 + (x1 - x0) * .75, z)]
            tent(m, p, pk, H + 3.4, 15 if n == 3 else 9)
def shaft(m):
    p = part('jam')['p']
    for a, b in runs(p):
        F, l = run_frame(a, b)
        if l < 12: m.rect('batu', F, 0, l, 80, 356); continue
        s = 8.5 if l < 80 else 14
        for u in (0, l - s): skin(m, 't_jendela', F, u + 1, u + s - 1, 84, 350, .4); m.rect('batu', F, u, u + 1, 80, 356, .4); m.rect('batu', F, u + s - 1, u + s, 80, 356, .4); m.rect('batu', F, u, u + s, 350, 356, .4); m.rect('batu', F, u, u + s, 80, 84, .4)
        for u, r in ((s, 1), (l - s, -1)): m.face('batu', [F(u, 80, .4), F(u, 80, -.6), F(u, 356, -.6), F(u, 356, .4)][::r])
        skin(m, 't_jendela', F, s, l - s, 80, 106, -.1); skin(m, 't_kaca', F, s, l - s, 108, 344, -.6); skin(m, 't_deret', F, s, l - s, 344, 356, -.6, True)
        for y in (106, 166, 224, 283, 342): m.box('batu2', F, s, l - s, y, y + 2, -.6, .5, 'TB')
    cap(m, 'atap', p, 356); cornice(m, p, 356, 2.4, .9); cornice(m, p, 84.5, 2, .9)
def bridges(m):
    """jembatan kaca antarmenara (letak dan ketinggiannya perkiraan)"""
    for x0, x1, z, L in ((-117, -102.6, 478, (112, 142, 172, 202, 228, 236)), (-30.6, -20.2, 478, (112, 142, 172, 202, 228, 236)), (-165, -156.2, 472, (96, 122, 148, 176, 204)), (33.6, 41, 480, (96, 122, 148, 176, 204))):
        for y in L:
            for s in (-1, 1):
                F, l = run_frame((x0, z + s * 2), (x1, z + s * 2)) if s > 0 else run_frame((x1, z - 2), (x0, z - 2)); m.rect('kaca', F, 0, l, y, y + 3.4); m.box('terang', F, 0, l, y - .5, y, -.2, .15, 'TB'); m.box('terang', F, 0, l, y + 3.4, y + 3.9, -.2, .15, 'TB')
            m.face('atap', [V(x0, y + 3.8, z - 2), V(x0, y + 3.8, z + 2), V(x1, y + 3.8, z + 2), V(x1, y + 3.8, z - 2)]); m.face('batu2', [V(x0, y - .4, z - 2), V(x1, y - .4, z - 2), V(x1, y - .4, z + 2), V(x0, y - .4, z + 2)])


# ---------------------------------------------------------------- ubin tekstur: dimodelkan lalu dipotret tegak lurus
def lit(): return 'kaca' if rnd.random() < .58 else 'kaca_mati'
def pattern_menara(m, F):
    """empat petak × empat lantai: jendela sorong menonjol berselang-seling dengan jendela dalam kehijauan"""
    w, h = 3.8, 3.6
    for i in range(4):
        for j in range(4):
            G = sub(F, (i + .5) * w, j * h)
            if i % 2 == 0:
                m.rect('batu2', G, -w / 2, w / 2, 0, h, 0)
                m.box('batu', G, -1.35, 1.35, 0, .55, 0, .75); m.box(lit(), G, -1.25, 1.25, .55, 3.35, 0, .6); m.box('batu', G, -1.35, 1.35, 3.35, h, 0, .75)
                for u in (-.42, .42): m.box('rangka', G, u - .05, u + .05, .55, 3.35, .6, .68)
                m.box('rangka', G, -1.25, 1.25, 2.4, 2.5, .6, .68)
            else:
                m.rect('kaca_hijau' if rnd.random() < .5 else lit(), G, -1.0, 1.0, .7, 3.1, -.35); m.box('rangka', G, -.05, .05, .7, 3.1, -.35, -.25)
                for a, b, c, d in ((-w / 2, -1.0, 0, h), (1.0, w / 2, 0, h), (-1, 1, 0, .7), (-1, 1, 3.1, h)): m.rect('batu2', G, a, b, c, d, 0)
            m.box('batu', G, -w / 2 - .2, -w / 2 + .2, 0, h, 0, 1.0); m.box('batu', G, w / 2 - .2, w / 2 + .2, 0, h, 0, 1.0)
def pattern_kaca(m, F):
    w, h = 6.6, 3.6
    for i in range(2):
        for j in range(4):
            G = sub(F, (i + .5) * w, j * h); m.rect('batu2', G, -w / 2, w / 2, 0, h, 0)
            for k in range(3): a = -2.85 + k * 1.9; m.box(lit(), G, a, a + 1.82, .5, h - .06, 0, .3)
            m.box('rangka', G, -2.9, 2.9, .3, .5, 0, .4); m.box('batu', G, -w / 2 - .42, -w / 2 + .42, 0, h, 0, 1.2); m.box('batu', G, w / 2 - .42, w / 2 + .42, 0, h, 0, 1.2)
def pattern_jendela(m, F):
    w, h = 4.6, 4.4
    for i in range(4):
        for j in range(4):
            G = sub(F, (i + .5) * w, j * h)
            for a, b, c, d in ((-w / 2, -1.05, 0, h), (1.05, w / 2, 0, h), (-1.05, 1.05, 0, .8), (-1.05, 1.05, 3.7, h)): m.rect('batu', G, a, b, c, d, 0)
            for a, b, c, d in ((-1.05, 1.05, .8, .8), (1.05, 1.05, .8, 3.7), (1.05, -1.05, 3.7, 3.7), (-1.05, -1.05, 3.7, .8)): m.face('batu2', [G(a, c, 0), G(b, d, 0), G(b, d, -.45), G(a, c, -.45)][::-1])
            m.rect(lit(), G, -1.05, 1.05, .8, 3.7, -.4); m.box('rangka', G, -.05, .05, .8, 3.7, -.4, -.28); m.box('rangka', G, 0, 1.05, 2.2, 2.3, -.4, -.28); m.box('rangka', G, -1.05, 1.05, 2.85, 2.95, -.4, -.28)
            m.box('terang', G, -1.25, 1.25, .55, .8, 0, .2)
            for u in (-w / 2, w / 2):
                for du in (-.42, 0, .42): m.box('batu', G, u + du - .12, u + du + .12, 0, h, 0, .22)
def pattern_deret(m, F):
    """deret tinggi di puncak podium: kaca persegi bertiang di bawah, lengkung di atas"""
    w = 4.6
    for i in range(2):
        G = sub(F, (i + .5) * w); m.rect('batu', G, -w / 2, w / 2, 0, 1.2, 0); m.rect(lit(), G, -w / 2, w / 2, 1.2, 10.6, -.8); mullions(m, G, w / 2, 1.2, 10.6, -.78, 4, 4, .12)
        for k in range(9): u = -w / 2 + k * w / 9; m.box(('terang', 'abu')[k % 2], G, u, u + w / 9, 10.6, 11.6, -.8, .1)
        m.rect('batu', G, -w / 2, w / 2, 11.6, 13, 0); m.box('putih', G, -w / 2, w / 2, 13.9, 14.05, 0, .3)
        for k in range(8): u = -w / 2 + (k + .5) * w / 8; m.box('putih', G, u - .06, u + .06, 13, 13.9, 0, .2)
        a = lancip(1.75, 17, 19.6, 10); arch_wall(m, 'batu', G, w / 2, 13, 22, a, 0, .8, 'batu2'); arch_glass(m, lit(), G, a, 13, -.7); mullions(m, G, 1.75, 13, 17, -.68, 3, 2, .1, 'rangka', top_of(a)); ablaq(m, G, a, .42, .06)
        for s in (-1, 1): col(m, G, s * w / 2, 1.2, 10.6, -.1, .22, 10, 'abu'); col(m, G, s * w / 2, 13, 17, .1, .22, 10, 'abu')
        for k in range(6): u = -w / 2 + k * w / 6; m.face('terang', [G(u, 21, .12), G(u + w / 6, 21, .12), G(u + w / 12, 21.8, .12)])
def pattern_dial(m, F):
    """muka jam: piringan putih, dua belas batang, gerigi emas, sulur di empat sudut; lambang tengah dibiarkan polos"""
    S = 20.0; m.rect('abu', F, -S - 2, S + 2, -S - 2, S + 2, 0)
    def disc(p, r, d, n=96, r0=0.0):
        for i in range(n):
            t0, t1 = i / n * 2 * math.pi, (i + 1) / n * 2 * math.pi; q = [F(math.cos(t) * r1, math.sin(t) * r1, d) for r1, t in ((r0, t0), (r, t0), (r, t1), (r0, t1))]; m.face(p, q if r0 else q[1:])
    def rib(p, pts, w, d):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            l = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = -(y1 - y0) / l * w / 2, (x1 - x0) / l * w / 2; m.face(p, [F(x0 - nx, y0 - ny, d), F(x1 - nx, y1 - ny, d), F(x1 + nx, y1 + ny, d), F(x0 + nx, y0 + ny, d)])
    for sx in (-1, 1):
        for sy in (-1, 1):
            for cx, cy, r, t0, dr in ((16.6, 16.6, 1.5, 0, 0), (12.3, 18.2, 1.7, .4, 1), (18.2, 12.3, 1.7, 1.2, -1), (8.4, 19, 1.0, .2, 1), (19, 8.4, 1.0, 1.4, -1), (15.0, 13.9, 1.0, 2, 1), (13.9, 15.0, 1.0, 3, -1), (19, 19, .9, 1, 1)):
                pts = [(sx * (cx + math.cos(t0 + dr * a) * r * (1 - a / 12)), sy * (cy + math.sin(t0 + dr * a) * r * (1 - a / 12))) for a in np.linspace(0, 10, 34)] if dr else [(sx * (cx + math.cos(a) * r), sy * (cy + math.sin(a) * r)) for a in np.linspace(0, 2 * math.pi, 28)]
                rib('emas', pts, .5, .2)
            rib('emas', [(sx * (7 + 12.4 * math.sin(t)), sy * (19.4 - 12.4 * (1 - math.cos(t)))) for t in np.linspace(0, math.pi / 2, 20)], .45, .16)
    disc('granit2', 18.9, .3); disc('emas', 18.9, .34, 96, 18.3); disc('emas', 17.6, .5, 96, 16.6)
    for i in range(60): t = i / 60 * 2 * math.pi; c, s = math.cos(t), math.sin(t); w = .62; m.face('emas', [F(c * r - s * e, s * r + c * e, .46) for r, e in ((17.4, -w), (18.5, -w * .75), (18.5, w * .75), (17.4, w))])
    disc('jam', 16.7, .6)
    for i in range(72): t = i / 72 * 2 * math.pi; rib('putih', [(math.cos(t) * 8.4, math.sin(t) * 8.4), (math.cos(t) * 16.4, math.sin(t) * 16.4)], .1, .62)
    for i in range(12):
        t = math.pi / 2 - i / 12 * 2 * math.pi; c, s = math.cos(t), math.sin(t)
        for e in (-.62, .62): m.face('hitam', [F(c * r - s * (e + k), s * r + c * (e + k), .9) for r, k in ((8.9, -.42), (15.6, -.42), (15.6, .42), (8.9, .42))])
        for r in (8.7, 15.2): m.face('hitam', [F(c * a - s * b, s * a + c * b, .92) for a, b in ((r, -1.35), (r + .75, -1.35), (r + .75, 1.35), (r, 1.35))])
    disc('emas', 8.3, .7, 72, 7.9); disc('putih', 7.9, .66); disc('emas', 5.2, .72, 48, 4.9)
    for i in range(8): t = i / 8 * 2 * math.pi; rib('emas', [(math.cos(t) * 1.5, math.sin(t) * 1.5), (math.cos(t + .39) * 4.9, math.sin(t + .39) * 4.9), (math.cos(t + .785) * 1.5, math.sin(t + .785) * 1.5)], .22, .72)
    # jarum tetap 10.10 (CLOCK_SHOWS di config/abraj.ts)
    for turn, L, w in ((10 / 12 + 10 / 720, 9.0, 1.7), (10 / 60, 15.2, 1.4)):
        t = math.pi / 2 - turn * 2 * math.pi; c, s = math.cos(t), math.sin(t)
        for p, k, d, a0, a1 in (('emas', 1, 1.4, -3.6, L), ('hitam', .7, 1.5, -3.2, L - .9)): m.face(p, [F(c * a - s * b, s * a + c * b, d) for a, b in ((a0, -w / 2 * k), (a1 - .9, -w / 2 * k), (a1, 0), (a1 - .9, w / 2 * k), (a0, w / 2 * k))])
    disc('emas', 1.1, 1.7, 24)


sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0
sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.dither_intensity = 0
sc.world = sc.world or bpy.data.worlds.new('W')
cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.clip_end = 500


def bl_mesh(name, m, colors):
    me = bpy.data.meshes.new(name); me.from_pydata([(p.x, -p.z, p.y) for p in m.v], [], [f[1] for f in m.f]); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); k = 0
    for f in m.f:
        c = colors(f[0])
        for _ in f[1]: at.data[k].color = (*c, 1); k += 1
    return me


def shot(m, w, h, px, py, kind, path):
    """potret tegak lurus: 'col', 'orm', 'lampu' dari warna sisi; 'tinggi' (kedalaman −1..1,5 m) dan 'ao' dari bentuknya"""
    fn = {'col': lambda p: [c / 255 for c in P[p][0]], 'orm': lambda p: (1, P[p][1], P[p][2]), 'lampu': lambda p: (P[p][3],) * 3}.get(kind, lambda p: (1, 1, 1))
    ob = bpy.data.objects.new('potret', bl_mesh('potret', m, fn)); sc.collection.objects.link(ob); mt = bpy.data.materials.new('potret'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear()
    N = nt.nodes.new; out, em = N('ShaderNodeOutputMaterial'), N('ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs[0])
    if kind == 'tinggi':
        g, s, a = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMath'); nt.links.new(g.outputs['Position'], s.inputs[0]); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = -.4; a.inputs[2].default_value = .4
        nt.links.new(s.outputs['Y'], a.inputs[0]); nt.links.new(a.outputs[0], em.inputs[0])
    elif kind == 'ao': a = N('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = 1.0; a.samples = 16; nt.links.new(a.outputs['AO'], em.inputs[0])
    else: a = N('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], em.inputs[0])
    ob.data.materials.append(mt); cam.data.ortho_scale = max(w, h); cam.location = (w / 2, -100, h / 2); cam.rotation_euler = (math.pi / 2, 0, 0)
    # skala ortografik mengikuti sisi terpanjang; piksel dibuat persegi terhadap meter lewat perbandingan aspek
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = px, py, 100; r = (w / px) / (h / py); sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = (r, 1) if r >= 1 else (1, 1 / r)
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(ob); return np.asarray(Image.open(path).convert('RGB'), float)


def tile(name, fn, w, h, px, py, off=(0, 0), wrap=True):
    m = M(); F = panel()
    for i in ((-1, 0, 1) if wrap else (0,)):
        for j in ((-1, 0, 1) if wrap and name != 't_deret' else (0,)): rnd.seed(11); fn(m, sub(F, off[0] + i * w, off[1] + j * h))
    s = lambda k: shot(m, w, h, px, py, k, os.path.join(OUT, f'_{name}_{k}.png'))
    ao = s('ao')[..., :1] / 255; paths = {}; H = s('tinggi')[..., 0] / 255
    gx, gy = (np.roll(H, -1, 1) - np.roll(H, 1, 1), np.roll(H, -1, 0) - np.roll(H, 1, 0)) if wrap else [g * 2 for g in np.gradient(H)[::-1]]
    nrm = np.dstack([-gx * 5, gy * 5, np.ones_like(H)]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    for k, a in (('warna', s('col') * (.55 + .45 * ao)), ('normal', (nrm * .5 + .5) * 255), ('orm', s('orm')), ('lampu', np.maximum(s('lampu') * np.array([1, .84, .58]), s('col') * ao * np.array([.34, .31, .25])))):
        im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS) if k in ('orm',) else im
        paths[k] = os.path.join(OUT, f'{name}_{k}.png'); im.save(paths[k])
    return paths


TEX = {
    't_menara': tile('t_menara', pattern_menara, *TILE['t_menara'], 512, 512), 't_kaca': tile('t_kaca', pattern_kaca, *TILE['t_kaca'], 256, 256),
    't_jendela': tile('t_jendela', pattern_jendela, *TILE['t_jendela'], 512, 512), 't_deret': tile('t_deret', pattern_deret, *TILE['t_deret'], 256, 512),
    't_jam_muka': tile('t_jam_muka', pattern_dial, 40, 40, 1024, 1024, (20, 20), False),
    't_petak': tile('t_petak', lambda m, F: bay(m, sub(F, BAY / 2), 0), BAY, BH, 256, 1024, wrap=False), 't_sayap': tile('t_sayap', lambda m, F: wing(m, sub(F, BAY / 2), 0), BAY, SH, 256, 1024, wrap=False),
}
if '--ubin' in sys.argv: sys.exit()


# ---------------------------------------------------------------- bahan dan ekspor
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links
    if name in TEX:
        def img(k, data):
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TEX[name][k], check_existing=True); t.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return t.outputs['Color']
        L.new(img('warna', False), b.inputs['Base Color']); s = nt.nodes.new('ShaderNodeSeparateColor'); L.new(img('orm', True), s.inputs[0]); L.new(s.outputs['Green'], b.inputs['Roughness']); L.new(s.outputs['Blue'], b.inputs['Metallic'])
        k = nt.nodes.new('ShaderNodeNormalMap'); L.new(img('normal', True), k.inputs['Color']); L.new(k.outputs[0], b.inputs['Normal']); L.new(img('lampu', False), b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    else:
        c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Col'; L.new(c.outputs[0], b.inputs['Base Color']); r, mt = {'ab_batu': (.7, 0), 'ab_emas': (.32, 1), 'ab_kaca': (.12, .55), 'ab_tenda': (.85, 0)}[name]
        b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = mt
        if name == 'ab_kaca': b.inputs['Emission Color'].default_value = (1, .66, .3, 1); b.inputs['Emission Strength'].default_value = 1
    m.use_backface_culling = name != 'ab_tenda'; return m
MATS = {}
def mat_of(p):
    n = p[0] if isinstance(p, tuple) else 'ab_emas' if p == 'emas' else 'ab_kaca' if p.startswith('kaca') else 'ab_tenda' if p in ('tenda', 'putih') else 'ab_batu'
    if n not in MATS: MATS[n] = material(n)
    return n
lin = lambda c: tuple((x / 255 / 12.92 if x / 255 <= .04045 else ((x / 255 + .055) / 1.055) ** 2.4) for x in c)
def obj(name, m):
    # sisi sangat kecil dibuang; warna titik linear
    me = bl_mesh(name, m, lambda p: (1, 1, 1) if isinstance(p, tuple) else lin(P[p][0])); names = list(dict.fromkeys(mat_of(f[0]) for f in m.f)); uv = me.uv_layers.new(name='UVMap'); k = 0
    for poly, f in zip(me.polygons, m.f):
        poly.material_index = names.index(mat_of(f[0])); poly.use_smooth = True
        for q in (f[2] or [(0, 0)] * len(f[1])): uv.data[k].uv = q; k += 1
    for n in names: me.materials.append(MATS[n])
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
    me.set_sharp_from_angle(angle=math.radians(32)); me.color_attributes.active_color_index = 0
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob


OBJS = []
def add(name, fn): m = M(); fn(m); o = obj(name, m); OBJS.append(o); print(f'{name:16s}', len(o.data.polygons), 'segitiga', [x.name for x in o.data.materials])
def flat(t, h): return lambda m: m.rect((t, None), panel(), -BAY / 2, BAY / 2, 0, h, .9, [(0, 0), (1, 0), (1, 1), (0, 1)])
add('badan_podium', podium); add('badan_barat', lambda m: towers(m, ('qibla', 'zamzam', 'safa'))); add('badan_timur', lambda m: towers(m, ('maqam', 'hajar', 'marwah'))); add('badan_jam', lambda m: (shaft(m), bridges(m)))
for l in (0, 1, 2): add(f'kepala_lod{l}', lambda m: head(m, l))
for l in (0, 1): add(f'petak_lod{l}', lambda m: bay(m, panel(), l)); add(f'sayap_lod{l}', lambda m: wing(m, panel(), l)); add(f'gapura_lod{l}', lambda m: portal(m, panel(), l))
add('petak_lod2', flat('t_petak', BH)); add('sayap_lod2', flat('t_sayap', SH)); add('gapura_lod2', lambda m: portal(m, panel(), 1))
for o in bpy.data.objects: o.select_set(o in OBJS)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'abraj.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP', export_image_quality=86, export_vertex_color='MATERIAL', export_animations=False, export_cameras=False, export_lights=False)
print('abraj.glb', os.path.getsize(os.path.join(OUT, 'abraj.glb')) // 1024, 'KB')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'abraj.blend'))

# Bangunan di atas atap Perluasan Raja Abdullah (42 m): bangunan panjang di atas poros eskalator, atap kaca halaman, rangka tempat atap kacanya bergeser, kubah utama dan kubah kecil.
#
#   python tools/blender/build_atap_abdullah.py <folder keluaran>      (modul bpy, Pillow, numpy)
# lalu salin atap_abdullah.glb ke public/assets/buildings/ dan jalankan: bun tools/assets/compress_minifig.mjs buildings/atap_abdullah.glb --ringkas
#
# Bentuknya dilihat dari render model yang dikirim pemilik proyek (F11, docs/RISET-FASAD.md); semua gambar dan mesh dibuat di sini. Letak dan ukuran tapaknya dari peta (config/perluasanDasar.ts); tingginya PERKIRAAN kecuali kubah (peta).
# Sumbu modul: asal di permukaan atap, +z ke arah Ka'bah, +x ke timur. Tampaknya hanya dari luar dan dari jauh, jadi semua mukanya satu sisi dan tidak menutup pandangan dari dalam gedung.
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
from asetlib import Atlas, Mesh, V, export, pbr, to_object, tris

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(ARG[0]); os.makedirs(OUT, exist_ok=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---------------------------------------------------------------- ukuran (m), sama dengan config/atapAbdullah.ts
KACA = {'u': 14.6, 'v': 8.3, 'dinding': 4.2, 'h': 6.6}
BINGKAI = {'v': 7.6, 'h': 3.6}
KUBAH = {'r': 19.0, 'h': 9.0}
KECIL = {'r': 8.3, 'h': 6.0}
SERAMBI = {'z0': 8.0, 'z1': 33.0, 'z2': 41.0, 'x': 11.0, 'h': 4.6}
LORONG = {'half': 4.0, 'len': 8.0, 'h': 5.4}
UJUNG = {'half': 9.5, 'len': 21.0, 'h': 6.4}

A = Atlas(512)
for n, *r in (('krem', 0, 0, 160, 120), ('sirap', 164, 0, 160, 160), ('kaca', 328, 0, 184, 120), ('bilah', 0, 124, 160, 96), ('merah', 328, 124, 184, 72), ('jendela', 0, 224, 240, 100), ('lis', 244, 200, 268, 30), ('serambi', 244, 234, 200, 110),
              ('putih', 0, 328, 60, 60), ('emas', 64, 328, 60, 60), ('atap', 128, 328, 60, 60), ('gelap', 192, 350, 60, 40), ('tua', 256, 350, 60, 40), ('krem_polos', 320, 350, 60, 40)): A.region(n, *r)
PU, KR, EM, HJ, SI = (244, 241, 232), (232, 220, 192), (206, 166, 88), (24, 84, 56), (112, 78, 72)


def px(n, pts): _, _, w, h = A.at[n]; return A.pen(n)([(a / w, b / h) for a, b in pts])
def poli(n, pts, c, h=128, r=110, m=0): A.poly(px(n, [(min(A.at[n][2] + 1, max(-1, a)), min(A.at[n][3] + 1, max(-1, b))) for a, b in pts]), c, h, r, m)
def kotak(n, x0, y0, x1, y1, *a): poli(n, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], *a)
def garis(n, pts, w, c, h=128, r=110, m=0): A.line(px(n, pts), w, c, h, r, m)
def isi(n, *a): kotak(n, -1, -1, A.at[n][2] + 1, A.at[n][3] + 1, *a)
def lengkung(x, y0, y1, r): return [(x - r, y1)] + [(x - r * math.cos(t * math.pi / 8), y0 + r - r * 1.1 * math.sin(t * math.pi / 8)) for t in range(9)] + [(x + r, y1)]


for n, c in (('putih', PU), ('krem_polos', KR), ('atap', (214, 211, 202)), ('gelap', (22, 58, 54)), ('tua', (84, 92, 106)), ('emas', EM)): isi(n, c, 128, 110, 150 if n == 'emas' else 0)
isi('krem', KR, 140)      # panel 4 x 3 m, enam lajur tiga baris
for i in range(7): garis('krem', [(i * 160 / 6, 0), (i * 160 / 6, 120)], 1.6, (202, 186, 150), 80)
for j in range(4): garis('krem', [(0, j * 40), (160, j * 40)], 1.6, (202, 186, 150), 80)
isi('kaca', (74, 122, 158), 110, 40, 60)      # atap kaca biru berusuk
for i in range(-2, 6):
    for s in (1, -1): garis('kaca', [(i * 46, 0), (i * 46 + s * 120, 120)], 2.4, (150, 190, 212), 190, 60)
for q in (1, 119): garis('kaca', [(0, q), (184, q)], 4, (206, 214, 214), 200, 90)
# sesudah 'kaca', karena goresan kacanya meluber ke petak ini
isi('sirap', SI, 110, 120)      # genting cokelat berombak
for j in range(-1, 11): garis('sirap', [(i * 10, j * 16 + (8 if i % 2 else 0)) for i in range(17)], 4.4, (148, 112, 102) if j % 2 else (88, 58, 56), 180, 110)
isi('bilah', KR, 130)      # empat petak kisi hijau di antara tiang krem
for i in range(4):
    x = i * 40; kotak('bilah', x + 7, 8, x + 33, 96, HJ, 60, 80)
    for j in range(7): garis('bilah', [(x + 7, 8 + j * 14), (x + 20, 15 + j * 14), (x + 33, 8 + j * 14)], 1.8, (118, 150, 66), 150, 80); garis('bilah', [(x + 7, 22 + j * 14), (x + 20, 15 + j * 14), (x + 33, 22 + j * 14)], 1.8, (118, 150, 66), 150, 80)
    garis('bilah', [(x + 7, 96), (x + 7, 8), (x + 33, 8), (x + 33, 96)], 1.8, EM, 180, 80, 120)
isi('merah', KR, 130)      # jendela merah tua di tambur kubah
for i in range(6): x = i * 184 / 6 + 15.3; poli('merah', lengkung(x, 14, 64, 9), PU, 170); poli('merah', lengkung(x, 18, 64, 6), (142, 52, 34), 60, 80)
isi('jendela', KR, 140)      # tiga jendela hijau berlengkung batu selang-seling
for i in range(3):
    x = i * 80 + 40; poli('jendela', lengkung(x, 16, 92, 25), PU, 170)
    for k in range(9):
        if k % 2: a = math.pi * (k + .5) / 9; b = math.pi * (k + 1.2) / 9; poli('jendela', [(x - q * math.cos(t), 41 - q * 1.1 * math.sin(t)) for q, t in ((17, a), (25, a), (25, b), (17, b))], (70, 78, 92), 170)
    poli('jendela', lengkung(x, 24, 92, 17), HJ, 60, 80)
    for j in range(6): garis('jendela', [(x - 15, 46 + j * 9), (x, 40 + j * 9), (x + 15, 46 + j * 9)], 1.6, (150, 140, 66), 150, 80)
isi('lis', PU, 150)      # pelipit berbutir emas
for i in range(20): kotak('lis', i * 13.4 + 3, 12, i * 13.4 + 10, 24, EM, 200, 90, 90)
garis('lis', [(0, 4), (268, 4)], 4, (214, 206, 188), 110)
isi('serambi', KR, 140)      # dua petak serambi, untuk dilihat dari jauh
for i in range(2):
    x = i * 100 + 50; poli('serambi', lengkung(x, 26, 111, 38), PU, 170)
    for k in range(9):
        if k % 2: a, b = math.pi * k / 9, math.pi * (k + 1) / 9; poli('serambi', [(x - q * math.cos(t), 64 - q * 1.1 * math.sin(t)) for q, t in ((29, a), (38, a), (38, b), (29, b))], (70, 78, 92), 170)
    poli('serambi', lengkung(x, 36, 111, 29), (150, 146, 136), 60)
tex = A.bake(OUT, 'atlas_atap_abdullah', 1.2)
B = 'atap_abdullah'; M = {B: pbr(B, tex)}

# ---------------------------------------------------------------- alat
def U(n, q=(0, 0, 1, 1)): a, b, c, d = A.uv(n); return a + (c - a) * q[0], b + (d - b) * q[1], a + (c - a) * q[2], b + (d - b) * q[3]
def segi4(m, n, P, q=(0, 0, 1, 1)): a, b, c, d = U(n, q); m.quad(B, P, [(a, b), (c, b), (c, d), (a, d)])
def bidang(m, n, p, q, y0, y1, k=1, uv=(0, 0, 1, 1)):
    """dinding tegak dari titik `p` ke `q` (x, z), menghadap ke kanan arah jalannya bila dilihat dari atas; dibagi `k` petak"""
    for i in range(k):
        a, b = [(p[0] + (q[0] - p[0]) * t / k, p[1] + (q[1] - p[1]) * t / k) for t in (i, i + 1)]; segi4(m, n, [V(a[0], y0, a[1]), V(b[0], y0, b[1]), V(b[0], y1, b[1]), V(a[0], y1, a[1])], uv)
def balok(m, n, x0, x1, y0, y1, z0, z1, atas='', kx=1, kz=1, bawah=False):
    bidang(m, n, (x0, z1), (x1, z1), y0, y1, kx); bidang(m, n, (x1, z1), (x1, z0), y0, y1, kz); bidang(m, n, (x1, z0), (x0, z0), y0, y1, kx); bidang(m, n, (x0, z0), (x0, z1), y0, y1, kz)
    segi4(m, atas or n, [V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)])
    if bawah: segi4(m, n, [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)])
def segidelapan(r): R = r / math.cos(math.pi / 8); return [(R * math.sin(math.pi / 8 + i * math.pi / 4), R * math.cos(math.pi / 8 + i * math.pi / 4)) for i in range(8)]
def cincin(m, n, r0, y0, r1, y1, k=1, uv=(0, 0, 1, 1)):
    """selubung segi delapan dari jari-jari dalam `r0` di `y0` ke `r1` di `y1`"""
    P, Q = segidelapan(r0), segidelapan(r1)
    for i in range(8):
        a, b, c, d = P[i], P[i - 7], Q[i - 7], Q[i]
        L = lambda p, q, t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
        for j in range(k): e, f, g, h = L(a, b, j / k), L(a, b, (j + 1) / k), L(d, c, (j + 1) / k), L(d, c, j / k); segi4(m, n, [V(e[0], y0, e[1]), V(f[0], y0, f[1]), V(g[0], y1, g[1]), V(h[0], y1, h[1])], uv)
def pucuk(m, y, s, seg): m.lathe(B, [(.5 * s, 0), (.2 * s, .4 * s), (.45 * s, .8 * s), (.12 * s, 1.2 * s), (.28 * s, 1.5 * s), (0, 2.4 * s)], seg, V(0, y, 0), U('emas'))

# ---------------------------------------------------------------- modul
def aa_kaca(l):
    """atap kaca satu halaman: tiang krem dan kisi hijau, pelipit, dan atap limas kaca"""
    m = Mesh(); u, v, y1, H = KACA['u'], KACA['v'], KACA['dinding'], KACA['h']; balok(m, 'bilah', -u, u, 0, y1, -v, v, 'atap', 2, 1)
    if l == 0:
        n = 8
        for i in range(n + 1): x = -u + i * 2 * u / n; [balok(m, 'krem_polos', x - .35, x + .35, 0, y1, z - .3, z + .3) for z in (-v, v)]
        for i in range(1, 4): z = -v + i * v / 2; [balok(m, 'krem_polos', x - .3, x + .3, 0, y1, z - .35, z + .35) for x in (-u, u)]
    e = .55
    balok(m, 'lis', -u - e, u + e, y1, y1 + .9, -v - e, v + e, 'putih', 3 if l == 0 else 1, 2 if l == 0 else 1, l == 0)
    y, a, b, c = y1 + .9, u + .1, v + .1, u - v * .75      # limas berpuncak panjang
    segi4(m, 'kaca', [V(-a, y, b), V(a, y, b), V(c, H, 0), V(-c, H, 0)]); segi4(m, 'kaca', [V(a, y, -b), V(-a, y, -b), V(-c, H, 0), V(c, H, 0)])
    for s in (1, -1): p, q = V(s * a, y, s * b), V(s * a, y, -s * b); t = U('kaca'); m.quad(B, [p, q, V(s * c, H, 0)], [(t[0], t[1]), (t[2], t[1]), ((t[0] + t[2]) / 2, t[3])])
    return m
def aa_bingkai(l):
    """rangka terbuka di samping atap kaca, tempat atapnya bergeser saat halaman dibuka: tiang dan balok krem"""
    m = Mesh(); u, v, h = KACA['u'], BINGKAI['v'], BINGKAI['h']; t = .35
    for z in (-v + t, v - t): balok(m, 'krem_polos', -u, u, h - .7, h, z - t, z + t, 'putih', bawah=l < 2)
    for x in (-u + t, u - t): balok(m, 'krem_polos', x - t, x + t, h - .7, h, -v + 2 * t, v - 2 * t, 'putih', bawah=l < 2)
    n, k = ((8, 4), (4, 2), (2, 1))[l]
    for i in range(n + 1): x = -u + t + i * 2 * (u - t) / n; [balok(m, 'krem_polos', x - t, x + t, 0, h - .7, z - t, z + t) for z in (-v + t, v - t)]
    for i in range(1, k): z = -v + i * 2 * v / k; [balok(m, 'krem_polos', x - t, x + t, 0, h - .7, z - t, z + t) for x in (-u + t, u - t)]
    return m
def kubah(l, r, H, besar):
    """kubah segi delapan bertingkat: dinding berjendela hijau (kubah utama), genting cokelat landai, tambur berjendela merah, genting atas, pucuk emas"""
    m = Mesh()
    if besar:
        cincin(m, 'jendela', r - .4, 0, r - .4, 3.0, 2 if l == 0 else 1); cincin(m, 'lis', r, 3.0, r, 3.7, 2 if l == 0 else 1); cincin(m, 'sirap', r, 3.7, r * .52, 5.5, 3 if l == 0 else 2 if l == 1 else 1); y, q = 5.5, r * .5
        cincin(m, 'merah', q, y, q, y + 1.5); cincin(m, 'lis', q + .4, y + 1.5, q + .4, y + 1.9); y += 1.9
        if l == 0: cincin(m, 'putih', q, y - .4, q + .4, y - .4); cincin(m, 'putih', r - .4, 3.0, r, 3.0)
    else:
        q = r - .5; cincin(m, 'merah', q, 0, q, 2.6); cincin(m, 'lis', r, 2.6, r, 3.2); y = 3.2; q = r - .4
        if l == 0: cincin(m, 'putih', r - .5, 2.6, r, 2.6)
    k = (4, 2, 1)[l]; R = [(q + .4) * math.cos(i / k * math.pi / 2 * .96) ** .8 for i in range(k + 1)] if l < 2 else [q + .4, .3]; Y = [y + (H - y) * math.sin(i / k * math.pi / 2) for i in range(k + 1)]
    for i in range(k): cincin(m, 'sirap', R[i], Y[i], R[i + 1], Y[i + 1])
    if l < 2: pucuk(m, H - .15, 1.1 if besar else .8, 8 if l == 0 else 5)
    return m
def aa_kubah(l): return kubah(l, KUBAH['r'], KUBAH['h'], True)
def aa_kubah_kecil(l): return kubah(l, KECIL['r'], KECIL['h'], False)
def aa_serambi(l):
    """serambi segi delapan terbuka di sisi Ka'bah kubah utama, tempat kubahnya bergeser: deret lengkung batu selang-seling"""
    m = Mesh(); g = SERAMBI; r, h, t = KUBAH['r'], g['h'], .5; P = [(-r, g['z0']), (-r, g['z1']), (-g['x'], g['z2']), (g['x'], g['z2']), (r, g['z1']), (r, g['z0'])]
    for a, b in zip(P, P[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); d = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (-d[1], d[0]); n = n if n[0] * (a[0] + b[0]) + n[1] * (a[1] + b[1] - 2 * 20) > 0 else (-n[0], -n[1])
        k = max(2, round(L / 4.4)); at = lambda s, o: (a[0] + d[0] * s - n[0] * o, a[1] + d[1] * s - n[1] * o); w = L / k
        pq = lambda s0, s1, o: (at(s0, o), at(s1, o))
        def dua(reg, s0, s1, y0, y1, uv=(0, 0, 1, 1)):      # muka luar dan muka dalam
            for o, balik in ((0, False), (t, True)): p, q = pq(s0, s1, o); bidang(m, reg, *((q, p) if balik else (p, q)), y0, y1, 1, uv)
        p, q, e, f = at(0, 0), at(L, 0), at(L, t), at(0, t); segi4(m, 'putih', [V(x, h, z) for x, z in (p, q, e, f)])
        if l == 2: dua('serambi', 0, L, 0, h); continue
        T = 3.9; dua('krem_polos', 0, L, T, h - .3); dua('lis', 0, L, h - .3, h)
        for i in range(k):
            c, s = (i + .5) * w, w / 2 - .5; N = 6 if l == 0 else 4; busur = lambda q: [(-q * math.cos(j * math.pi / N), 1.5 + q * 1.05 * math.sin(j * math.pi / N)) for j in range(N + 1)]; g = .34 if l == 0 else 0; A0, A1 = busur(s), busur(s + g)
            dua('krem_polos', i * w, c - s, 0, 1.5); dua('krem_polos', c + s, (i + 1) * w, 0, 1.5); 
            for o, balik, gg in ((0, False, g), (t, True, 0)):
                for s0, s1 in ((i * w, c - s - gg), (c + s + gg, (i + 1) * w)): p, q = pq(s0, s1, o); bidang(m, 'krem_polos', *((q, p) if balik else (p, q)), 1.5, T)
            for (x0, y0), (x1, y1), (X0, Y0), (X1, Y1), j in zip(A0, A0[1:], A1, A1[1:], range(N)):
                for o, balik in ((0, False), (t, True)):
                    tt = lambda x, y: V(at(c + x, o)[0], y, at(c + x, o)[1])
                    for reg, Q in (('tua' if j % 2 and l == 0 else 'putih', [tt(x0, y0), tt(x1, y1), tt(X1, Y1), tt(X0, Y0)]), ('krem_polos', [tt(X0, Y0) if not balik else tt(x0, y0), tt(X1, Y1) if not balik else tt(x1, y1), tt(X1 if not balik else x1, T), tt(X0 if not balik else x0, T)]))[0 if l == 0 and not balik else 1:]: segi4(m, reg, Q[::-1] if balik else Q)
                if l == 0: g0, g1, g2, g3 = at(c + x0, 0), at(c + x1, 0), at(c + x1, t), at(c + x0, t); segi4(m, 'krem_polos', [V(g3[0], y0, g3[1]), V(g2[0], y1, g2[1]), V(g1[0], y1, g1[1]), V(g0[0], y0, g0[1])])
            if l == 0:
                for x, o in ((c - s, 1), (c + s, -1)): g0, g1 = at(x, 0), at(x, t); bidang(m, 'krem_polos', *((g0, g1) if o > 0 else (g1, g0)), 0, 1.5)
    return m
def papan(m, half, z0, z1, h, kx, kz, l):
    balok(m, 'krem', -half, half, 0, h, z0, z1, 'atap', kx, kz)
def aa_lorong(l):
    """satu petak bangunan panjang, 8 m: dinding panel krem, sepasang jendela gelap, dan tepi atap putih"""
    m = Mesh(); a, L, h = LORONG['half'], LORONG['len'] / 2, LORONG['h']
    for s in (1, -1):
        bidang(m, 'krem', (s * a, s * L), (s * a, -s * L), 0, h, 2)
        for z in ((-.95, .95) if l < 2 else (0,)):
            w = .8 if l < 2 else 1.75; bidang(m, 'gelap', (s * (a + .03), z + s * w), (s * (a + .03), z - s * w), 1.6, 3.9)
            if l == 0: [bidang(m, 'putih', (s * (a + .08), z + s * (w + .12)), (s * (a + .08), z - s * (w + .12)), y, y + .12) for y in (1.48, 3.9)]
    segi4(m, 'atap', [V(-a, h, L), V(a, h, L), V(a, h, -L), V(-a, h, -L)])
    for s in (1, -1): x0, x1 = sorted((s * (a + .15), s * (a - .35))); p = bidang(m, 'putih', (s * (a + .15), s * L), (s * (a + .15), -s * L), h - .35, h + .4); segi4(m, 'putih', [V(x0, h + .4, L), V(x1, h + .4, L), V(x1, h + .4, -L), V(x0, h + .4, -L)]); l < 2 and bidang(m, 'putih', (s * (a - .35), -s * L), (s * (a - .35), s * L), h, h + .4)
    return m
def aa_ujung(l):
    """bangunan lebar di ujung luar tiap bangunan panjang"""
    m = Mesh(); a, L, h = UJUNG['half'], UJUNG['len'] / 2, UJUNG['h']; balok(m, 'krem', -a, a, 0, h, -L, L, 'atap', 4 if l < 2 else 2, 5 if l < 2 else 2)
    for P in (((-a, L), (a, L)), ((a, L), (a, -L)), ((a, -L), (-a, -L)), ((-a, -L), (-a, L))):
        (x0, z0), (x1, z1) = P; D = math.hypot(x1 - x0, z1 - z0); ux, uz = (x1 - x0) / D, (z1 - z0) / D; nx, nz = -uz, ux; o = -.2; e = lambda s, k: (x0 + ux * s + nx * k, z0 + uz * s + nz * k)
        bidang(m, 'putih', e(-.2, o), e(D + .2, o), h - .4, h + .5); p, q, r, s = e(-.2, o), e(D + .2, o), e(D - .4, .4), e(.4, .4); segi4(m, 'putih', [V(x, h + .5, z) for x, z in (p, q, r, s)])
        if l < 2: bidang(m, 'putih', r, s, h, h + .5)
    return m


BUAT = {'aa_kaca': aa_kaca, 'aa_bingkai': aa_bingkai, 'aa_kubah': aa_kubah, 'aa_kubah_kecil': aa_kubah_kecil, 'aa_serambi': aa_serambi, 'aa_lorong': aa_lorong, 'aa_ujung': aa_ujung}
objs = [to_object(f'{n}_lod{l}', f(l), M, 30) for n, f in BUAT.items() for l in range(3)]
for o in objs: print('SEGITIGA', o.name, tris(o), [round(v, 2) for v in o.dimensions])
export(os.path.join(OUT, 'atap_abdullah.glb'), objs)
print('SELESAI', os.path.getsize(os.path.join(OUT, 'atap_abdullah.glb')))
if '--lihat' in sys.argv:
    import mathutils
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = 960, 600
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1)
    s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 3; s.rotation_euler = (.7, .2, .6); sc.collection.objects.link(s)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.clip_end = 900
    letak = {'aa_kaca': (-50, 0, 0), 'aa_bingkai': (-50, 0, 17), 'aa_kubah': (0, 0, 0), 'aa_serambi': (0, 0, 0), 'aa_kubah_kecil': (50, 0, 0), 'aa_lorong': (72, 0, 0), 'aa_ujung': (72, 0, -14.5)}
    for l in range(3):
        for o in objs: n, k = o.name.rsplit('_lod', 1); o.hide_render = int(k) != l; x, y, z = letak[n]; o.location = (x, -z, y)
        c.location = (30, -110, 52); c.rotation_euler = (mathutils.Vector((6, 0, 2)) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = 26; sc.render.filepath = os.path.join(OUT, f'lihat_atap{l}.png'); bpy.ops.render.render(write_still=True)

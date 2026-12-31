# Muqarnas di luar ruang dalam Masjid Quba, sebagai permukaan NURBS Rhino: relung lengkung tiga di atas gerbang Masjid Quba, konsol balkon menara, dan pendentif kubah sayap Raja Fahd.
#
#   pip install rhino3dm && python tools/rhino/ukiran_lain.py
#
# Memakai sel muqarnas yang sama dengan ukiran_quba.py (kelas Modul), dan menulis berkas yang sama bentuknya: out/ukir_<modul>.3dm untuk Rhino, out/ukir_<modul>.json untuk Blender.
#   gerbang   dibaca tools/blender/build_quba.py            (quba.glb, modul qb_gerbang)
#   balkon    dibaca build_quba.py dan build_fasad_haram.py (qb_balkon, menara Masjidil Haram); ukurannya satuan: apotema pagar 1, tinggi 1
#   pendentif dibaca tools/blender/build_interior_haram.py  (ih_kubah)
# Bentuknya diskala dari foto dan gambar acuan (docs/UKURAN.md): PERKIRAAN, bukan ukuran lapangan.
import math

from ukiran_quba import S2, UKUR, Modul

#: ukuran bersama dengan permainan; dijaga ukiranLain.test.ts
UKUR |= {
    # half .. r2: lengkung tiga di config/qubaLuar.ts (lengkungTiga); `muka` = muka depan relung, `alas` = kedalaman tiap tingkat di sumbu tengah
    'gerbang': {'half': 2.4, 'awal': 6.3, 'c1': [1.35, 6.35], 'r1': 1.05, 'c2': 8.0, 'r2': 1.45, 'muka': .24, 'sel': 11, 'tingkat': [6.42, 6.70, 6.96, 7.20, 7.40], 'lebar': [2.36, 2.24, 1.98, 1.66, 1.317], 'alas': [.69, .61, .53, .46, .40], 'alur': 7},
    'balkon': {'dalam': .765, 'luar': 1.0, 'sel': 4, 'tingkat': 3},
    # w = setengah bukaan persegi, r = jari-jari tambur, tinggi = dari plafon sampai kaki tambur, naik = selisihnya dengan `dalam` di interior.json
    'pendentif': {'w': 7.5, 'r': 7.1, 'tinggi': 3.8, 'naik': 1.9, 'awal': .34, 'atas': 3.42, 'tingkat': 8, 'jari': 7.78},
}
KECIL = 1e-7


def setengah(k, genap):
    """setengah sel ke-k: (u kaki, u puncak), sedikit di dalam ruasnya supaya pos() memakai ruas yang benar"""
    ul, ua = (k, k + 1) if (k % 2 == 0) == genap else (k + 1, k); return [u - (KECIL if u > k else 0) for u in (ul, ua)]


def denah(titik):
    """pos(u, y) pada denah segi banyak yang sudutnya titik(k): lurus di antara dua sudut, supaya semua tepi bertemu tepat"""
    def f(u, *a): i = math.floor(u + 1e-9); t = u - i; p, q = titik(i, *a), titik(i + 1, *a); return tuple(x + (z - x) * t for x, z in zip(p, q))
    return f


def gerbang():
    """relung di atas gerbang: ambang datar, empat tingkat muqarnas mengikuti denah elips yang menyempit, dan tudung kerang di lengkung tengahnya. Setengahnya saja (x >= 0); z = 0 di muka dinding"""
    m, p = Modul('gerbang'), UKUR['gerbang']; n, Y, A, D, zc = p['sel'], p['tingkat'], p['lebar'], p['alas'], p['muka']; (cx, cy), r1, r2, y2 = p['c1'], p['r1'], p['r2'], p['c2']
    # sudut elips yang membagi kelilingnya sama panjang, supaya lebar semua sel sama
    N = 400; s = [0]
    for i in range(N): a, b = (math.pi / 2 * j / N for j in (i, i + 1)); s.append(s[-1] + math.hypot(A[0] * (math.cos(b) - math.cos(a)), D[0] * (math.sin(b) - math.sin(a))))
    def sudut(k): c = s[-1] * k / n; i = min(N - 1, next((i for i in range(N) if s[i + 1] >= c - 1e-12), N - 1)); return math.pi / 2 * (i + (c - s[i]) / (s[i + 1] - s[i])) / N
    T = [sudut(k) for k in range(n + 1)]; tk = lambda k: T[max(0, min(n, k))]
    # `d` = minus nomor tingkat (pecahan boleh): lebar dan kedalaman denahnya diinterpolasi, e = mundur sedikit untuk dinding belakang sel
    def ukur(q): i = min(3, max(0, math.floor(q))); t = q - i; return A[i] + (A[i + 1] - A[i]) * t, D[i] + (D[i + 1] - D[i]) * t
    garis = denah(lambda k, q: (0 if k >= n else ukur(q)[0] * math.cos(tk(k)), zc - ukur(q)[1] * math.sin(tk(k))))
    def pos(u, q, y): x, z = garis(u, q); return (x, y, z)
    arah = lambda k: (-math.cos((tk(k) + tk(k + 1)) / 2) * .6, -.15, math.sin((tk(k) + tk(k + 1)) / 2) + .2)
    # ambang: lantai relung dan bibirnya
    for k in range(n):
        x0, _, z0 = pos(k, 0, 0); x1, _, z1 = pos(k + 1 - KECIL, 0, 0)
        m.nurbs('ambang', 'putih_luar', [[(x0, p['awal'], z0), (x0, Y[0], z0)], [(x1, p['awal'], z1), (x1, Y[0], z1)]], 1, 1, [(1, 1)] * 4, arah(k)); m.nurbs('ambang', 'putih_luar', [[(x0, p['awal'] + .01, z0), (x0, p['awal'] + .01, zc)], [(x1, p['awal'] + .01, z1), (x1, p['awal'] + .01, zc)]], 1, 1, [(1, 1)] * 4, (0, 1, 0))
    K = [(2, 3), (1, 2), None, (10, 10)]; W = ('ceruk_putih', 'putih_luar', 'putih_luar')
    for i in range(4):
        y0, y1 = Y[i], Y[i + 1]; d = y1 - y0
        for k in range(n):
            ul, ua = setengah(k, i % 2 == n % 2); m.sel(pos, arah(k), ul, ua, i, max(0, i - .25), i + 1, y0, y0 + d * .30, y0 + d * .90, y1, K, W)
        # tangkai gantung di bawah kaki sel
        for k in range(n + 1):
            if (k % 2 == 0) != (i % 2 == n % 2): continue
            x, _, z = pos(min(k, n - KECIL), i + .62, 0); b = .05; tengah = k == n
            m.putar('kuncup', 'putih_luar', [(.0005, y0 - .105), (b * .4, y0 - .095), (b * .3, y0 - .05), (b * 1.2, y0 - .04), (b * .7, y0 + .015)], (0 if tengah else x, z), [(1, 3), None, None, (6, 24)], -math.pi / 2 if tengah else 0, 2 if tengah else 4)
    # tudung kerang: bola pipih berjari-jari lengkung tengah, alurnya bertemu di puncak
    l0 = math.asin((Y[4] - y2) / r2); lm = (l0 + math.pi / 2) / 2; c = math.cos((math.pi / 2 - l0) / 2); f = D[4] / (r2 * math.cos(l0)); L = [(math.cos(l0), math.sin(l0)), (math.cos(lm) / c, math.sin(lm) / c), (0, 1)]; al = p['alur']
    for k in range(al):
        a, b = (math.pi / 2 * j / al for j in (k, k + 1)); t = (a + b) / 2; g = .13; K3 = []
        for q, e in ((a, 1), (a + (b - a) * .25, 1 + g), (b - (b - a) * .25, 1 + g), (b, 1)): K3.append([(r2 * x * math.cos(q) * min(e, 1), y2 + r2 * y, zc - f * r2 * x * math.sin(q) * e - (.05 * x if e > 1 else 0)) for x, y in L])
        m.nurbs('kerang', 'putih_luar', K3, 3, 2, [(4, 7), (2, 4), (1, 3), (12, 24)], (-math.cos(t), -.3, math.sin(t)), [1, c, 1])
        # bibir kerang: tepi tipis yang menegaskan tiap alur di atas muqarnas
        q0, q1 = (pos(n * j / al - (KECIL if j == al else 0), 4, Y[4]) for j in (k, k + 1)); e0, e1 = ((r2 * L[0][0] * math.cos(q) * .999, Y[4], zc - f * r2 * L[0][0] * math.sin(q) * (1 + g) - .05) for q in (a, b)); m.nurbs('bibir', 'putih_luar', [[q0, e0], [q1, e1]], 1, 1, [(1, 1), None, None, (1, 1)], (0, 1, 0))
    # bidang tegak yang menutup sela antara lengkung tiga dan tepi muqarnas
    def tepi(y): x = cx + math.sqrt(max(0, r1 * r1 - max(0, y - cy) ** 2)) if y <= cy + r1 else 0; return max(x if y < Y[4] else 0, math.sqrt(max(0, r2 * r2 - (y - y2) ** 2)) if y >= y2 - r2 else 0)
    G = [(p['awal'], A[0]), (Y[0], A[0])] + [(Y[i] + (Y[i + 1] - Y[i]) * t, A[i + 1]) for i in range(4) for t in (0, .5, 1)]
    for (ya, xa), (yb, xb) in zip(G, G[1:]):
        if yb - ya > 1e-6: m.nurbs('penutup', 'putih_luar', [[(xa, ya, zc), (max(xa, tepi(ya)), ya, zc)], [(xb, yb, zc), (max(xb, tepi(yb - 1e-6)), yb, zc)]], 1, 1, [(1, 1)] * 4, (0, 0, 1))
    # tingkat jauh: satu bidang cekung polos
    for k in range(n): m.nurbs('relung jauh', 'putih_luar', [[pos(u, 0, Y[0]), pos(u, 4, Y[4])] for u in (k, k + 1 - KECIL)], 1, 1, [None, None, (1, 1), None], arah(k))
    m.tulis()


def balkon():
    """konsol balkon bersegi delapan: tiga tingkat muqarnas yang melebar dari badan menara ke lantai balkon. Satuan: apotema pagar 1, tinggi 1. Seperempatnya saja (x >= 0, z >= 0)"""
    m, p = Modul('balkon'), UKUR['balkon']; n, tk = 2 * p['sel'], p['tingkat']; T8 = math.tan(math.pi / 8); D = [p['dalam'] + (p['luar'] - p['dalam']) * (i / tk) ** 1.15 for i in range(tk + 1)]
    for muka in range(3):
        t = muka * math.pi / 4; N, S = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t))
        def pos(u, d, y): s = (2 * u / n - 1) * d * T8; return (N[0] * d + S[0] * s, y, N[1] * d + S[1] * s)
        for i in range(tk):
            y0, y1 = i / tk, (i + 1) / tk
            for k in range(n):
                if muka == 0 and k < n // 2 or muka == 2 and k >= n // 2: continue
                ul, ua = setengah(k, i % 2 == 0); m.sel(pos, (N[0], -.2, N[1]), ul, ua, D[i], D[i] - .015, D[i + 1], y0, y0 + .02, y0 + .27, y1, [(2, 2), (2, 1), None, (8, 8)], ('ceruk_putih', 'putih_luar', 'putih_luar'))
        a, b = (n // 2 if muka == 0 else 0), (n // 2 if muka == 2 else n); m.nurbs('kerucut', 'ceruk_putih', [[pos(u, D[0], 0), pos(u, D[-1], 1)] for u in (a, b)], 1, 1, [None, None, (1, 1), None], (N[0], -.3, N[1]))
    m.tulis()


def pendentif():
    """peralihan dari bukaan persegi ke lingkaran tambur kubah: dinding batu merah muda, dan di tiap sudutnya muqarnas segitiga yang bertambah satu sel tiap tingkat. Seperempatnya saja; y = 0 di plafon"""
    m, p = Modul('pendentif'), UKUR['pendentif']; W, R, tk = p['w'], p['r'], p['tingkat']; h = (p['atas'] - p['awal']) / tk; Q = math.pi / 4
    lebar = lambda r: Q - math.acos(min(1, W / r))                                                              # setengah sudut busur berjari-jari r yang masih di dalam persegi
    # jari-jari tiap tingkat: panjang busurnya bertambah sama banyak, jadi semua sel selebar satu sama lain
    def jari(c):
        a, b = p['jari'], W / math.cos(Q)
        for _ in range(60): e = (a + b) / 2; a, b = (e, b) if 2 * lebar(e) * e > c else (a, e)
        return (a + b) / 2
    c = 2 * lebar(p['jari']) * p['jari'] / tk; J = [W / math.cos(Q)] + [jari(c * (i + 1)) for i in range(tk)]; print('lebar sel', round(c, 2), 'jari-jari', [round(j, 2) for j in J])
    for i in range(tk):
        y0, y1, L, n = p['awal'] + h * i, p['awal'] + h * (i + 1), lebar(J[i + 1]), 2 * (i + 1)
        def titik(k, d): q = Q - L + 2 * L * max(0, min(n, k)) / n; r = min(d, W / max(math.cos(q), math.sin(q)) + .002); return (r * math.cos(q), r * math.sin(q))
        g = denah(titik); pos = lambda u, d, y: (lambda a: (a[0], y, a[1]))(g(u, -d))
        for k in range(n):
            ul, ua = setengah(k, True); q = Q - L + 2 * L * (k + .5) / n; m.sel(pos, (-math.cos(q), -.3, -math.sin(q)), ul, ua, -(J[i] + .03), -(J[i] + .10), -J[i + 1], y0, y0 + h * .30, y0 + h * .90, y1, [(2, 3), (1, 1), None, (10, 10)], ('krem', 'putih', 'putih'))
    # ujung gantung di sudut paling bawah
    r = J[1] * S2; y = p['awal']; m.putar('ujung', 'putih', [(.001, y - .30), (.06, y - .24), (.10, y - .12), (.20, y - .06), (.17, y + .02)], (r, r), [(2, 4), None, None, (8, 24)])
    # dinding batu merah muda di dua sisi; sudutnya tertutup muqarnas
    for s in (0, 1): f = (lambda a, y: (W, y, a)) if s == 0 else (lambda a, y: (a, y, W)); m.nurbs('batu', 'batu_merah', [[f(0, 0), f(0, p['atas'])], [f(W, 0), f(W, p['atas'])]], 1, 1, [(3, 1), (2, 1), (1, 1), (6, 1)], (-1, 0, 0) if s == 0 else (0, 0, -1))
    for l in m.lod:                                                                                             # gambar batunya digambar rebah di atlas
        for q in l:
            if q['n'] == 'batu': q['m'], q['k'] = 'yz' if q['a'][0] else 'yx', [-W, W, 0, p['atas']]
    # cincin di atasnya: langit-langit datar dari persegi ke tepi cincin, lalu pelipit bertingkat sampai kaki tambur
    ya, yb = p['atas'], p['tinggi']; r0 = R + .30; n = 12
    dalam = denah(lambda k, r: (min(r, 99) * math.cos(math.pi / 2 * k / n), min(r, 99) * math.sin(math.pi / 2 * k / n))); luar = denah(lambda k: (lambda q: (W / max(math.cos(q), math.sin(q)) * math.cos(q), W / max(math.cos(q), math.sin(q)) * math.sin(q)))(math.pi / 2 * k / n))
    for k in range(n):
        us = (k, k + 1 - KECIL); q = math.pi / 2 * (k + .5) / n; A = (-math.cos(q), -.4, -math.sin(q)); o = lambda u, r, y: (lambda a: (a[0], y, a[1]))(dalam(u, r)); w = lambda u: (lambda a: (a[0], ya, a[1]))(luar(u))
        m.nurbs('langit', 'putih', [[w(u), o(u, r0, ya)] for u in us], 1, 1, [(1, 1), (1, 1), (1, 1), (1, 1)], (0, -1, 0))
        for (ra, y0), (rb, y1), wr in (((r0, ya), (r0, ya + .12), 'putih'), ((r0, ya + .12), (r0 - .12, ya + .16), 'krem'), ((r0 - .12, ya + .16), (r0 - .12, ya + .27), 'putih'), ((r0 - .12, ya + .27), (R, yb), 'krem')): m.nurbs('cincin', wr, [[o(u, ra, y0), o(u, rb, y1)] for u in us], 1, 1, [(1, 1), None, None, (2, 1)], A)
        m.nurbs('cincin', 'krem', [[o(u, r0, ya), o(u, R, yb)] for u in us], 1, 1, [None, (1, 1), (1, 1), None], A)
    m.tulis()


if __name__ == '__main__': gerbang(); balkon(); pendentif()

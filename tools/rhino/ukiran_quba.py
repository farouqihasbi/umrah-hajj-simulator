# Ukiran rumit Masjid Quba sebagai permukaan NURBS dan jaring kendali SubD Rhino: muqarnas relung mihrab, muqarnas kepala tiang, muqarnas dan mahkota daun mimbar.
#
#   pip install rhino3dm && python tools/rhino/ukiran_quba.py
#
# Menulis untuk tiap modul out/ukir_<modul>.3dm (bisa dibuka dan diubah di Rhino) dan out/ukir_<modul>.json (kisi titik empat tingkat detail yang dihitung dari permukaan NURBS
# itu juga, dibaca tools/blender/build_quba.py; tingkat ke-4 hanya untuk foto dan film). Rhino tidak perlu terpasang; rhino3dm adalah pustaka resmi pembuat berkasnya.
# rhino3dm tidak bisa membuat SubD dari jaring, jadi daun mahkota disimpan sebagai jaring kendali (di Rhino: perintah ToSubD) dan dihaluskan dengan Catmull-Clark di Blender.
#
# Satu sel muqarnas = relung kecil beratap seperempat elips (rasional, derajat 3 x 2) di bawah lengkung lancip (derajat 3), dinding belakang cekung, muka di atas lengkung, kaki di antara
# dua sel, dan sisi bawah. Tiap tingkat maju dari tingkat di bawahnya dan bergeser setengah sel. Kerangka: x sepanjang dinding, y atas, z ke jamaah; di Rhino (x, -z, y).
# Bentuk dan ukurannya diskala dari gambar kiriman pemilik proyek (docs/UKURAN.md [Q10]): PERKIRAAN, bukan ukuran lapangan.
import json
import math
import os

import rhino3dm as r3

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); S2 = math.sqrt(.5)
#: ukuran bersama dengan permainan; dijaga ukiranQuba.test.ts
UKUR = {
    'relung': {'r': .95, 'awal': 3.55, 'puncak': 4.95, 'muka': -.40, 'mulut': .12, 'pipih': .9, 'lantai': .115, 'sel': 7, 'tingkat': [3.30, 3.72, 4.05, 4.33, 4.55], 'jari': [.95, .86, .75, .61, .46], 'atap': 4.90, 'tiang': [1.12, -.31]},
    'kapital': {'kaki': .48, 'sayap': .68, 'awal': 4.9, 'sel': 5, 'tingkat': [4.02, 4.26, 4.50, 4.74], 'maju': [.485, .535, .595, .66]},
    'mimbar': {'half': .72, 'depan': 3.46, 'belakang': 2.95, 'tingkat': [3.60, 3.70, 3.80], 'maju': [0, .055, .115], 'atas': 3.95, 'daun': .27, 'jarak': .17},
}
BAGI = [0, .16, .32, .48, .64, .8, .9, 1]          # pembagian lengkung yang sama dengan qubaDalamGeo.ts, supaya tepinya bertemu tepat


class Modul:
    def __init__(self, nama): self.nama, self.lod, self.subd, self.f = nama, [[], [], [], []], [], r3.File3dm(); self.f.Settings.ModelUnitSystem = r3.UnitSystem.Meters

    def nurbs(self, nama, uv, K, du, dv, kisi, arah, w=None):
        """K[i][j] = titik kendali (x, y, z), w[j] atau w[i][j] bobotnya; kisi[l] = (u, v) yang diambil di tingkat detail l, None = tidak ada"""
        nu, nv = len(K), len(K[0]); s = r3.NurbsSurface.Create(3, w is not None, du + 1, dv + 1, nu, nv)
        def simpul(k, n, d):
            t = n - d; isi = [0] * d + [i / t for i in range(1, t)] + [1] * d
            for i, a in enumerate(isi): k[i] = a
        simpul(s.KnotsU, nu, du); simpul(s.KnotsV, nv, dv)
        for i in range(nu):
            for j in range(nv):
                x, y, z = K[i][j]; b = 1 if w is None else (w[i][j] if isinstance(w[0], (list, tuple)) else w[j]); s.Points.SetControlPoint(i, j, r3.Point3d(x * b, -z * b, y * b)); w is None or s.Points.SetWeight(i, j, b)      # rhino3dm menyimpan titik yang sudah dikalikan bobotnya
        if not s.IsValid: raise ValueError(f'{self.nama}: permukaan tidak sah: {nama}')
        a = r3.ObjectAttributes(); a.Name = nama; self.f.Objects.AddSurface(s, a)
        for l, q in enumerate(kisi):
            if q is None: continue
            us, vs = [[i / a for i in range(a + 1)] if isinstance(a, int) else a for a in q]; p = []
            for v in vs:
                for u in us: t = s.PointAt(u, v); p += [round(t.X * 1e4), round(t.Z * 1e4), round(-t.Y * 1e4)]
            self.lod[l].append({'n': nama, 'b': 'quba', 'uv': uv, 'm': 'p', 'k': None, 'a': arah, 'us': us, 'vs': vs, 'p': p})

    def putar(self, nama, uv, prof, pusat, kisi, a0=0, seperempat=4, dv=3):
        """benda putar: prof = titik kendali [(jari-jari, tinggi)]; `seperempat` = banyaknya busur seperempat lingkaran mulai sudut a0"""
        cx, cz = pusat; K, w = [], []
        for i in range(2 * seperempat + 1): a, k = a0 + i * math.pi / 4, 1 / S2 if i % 2 else 1; K.append([(cx + r * k * math.cos(a), y, cz + r * k * math.sin(a)) for r, y in prof]); w.append([S2 if i % 2 else 1] * len(prof))
        # simpul lingkaran: tiap busur satu ruas, jadi tiap busur ditulis sebagai permukaan sendiri supaya simpulnya sederhana
        for s in range(seperempat): self.nurbs(nama, uv, K[2 * s:2 * s + 3], 2, min(dv, len(prof) - 1), kisi, ('r', cx, cz), w[2 * s:2 * s + 3])

    def sel(self, pos, arah, ul, ua, dp, db, df, y0, ysp, yap, y1, K, warna=('ceruk', 'batu', 'batu'), qo=.84, bawah=True):
        """setengah sel dari kaki (u = ul) sampai puncak lengkungnya (u = ua). pos(u, d, y) = titik di kedudukan u, maju d; dp, db, df = maju tingkat di bawahnya, dinding belakang, muka.
        K = kisi (sepanjang, melengkung) tiap tingkat detail"""
        U = lambda q: ua + (ul - ua) * q; ax, ay, az = arah
        E = [(qo * q, ysp + (yap - ysp) * f) for q, f in ((0, 1), (.34, .82), (1, .66), (1, 0))]; B = [(qo * q, df + (db - df) * g) for q, g in ((0, 1), (.55, 1), (1, .62), (1, 0))]
        k = lambda f: [f(*q) if q else None for q in K]
        if ysp - y0 > 1e-6: self.nurbs('dinding sel', warna[0], [[pos(U(q), d, y0), pos(U(q), d, ysp)] for q, d in B], 3, 1, k(lambda a, b: (a, 1)), arah)
        self.nurbs('atap sel', warna[0], [[pos(U(b[0]), b[1], ysp), pos(U(b[0]), b[1], e[1]), pos(U(e[0]), df, e[1])] for b, e in zip(B, E)], 3, 2, k(lambda a, b: (a, b)), (ax, ay - .5, az), [1, S2, 1])
        self.nurbs('muka sel', warna[1], [[pos(U(q), df, y), pos(U(q), df, y1)] for q, y in E], 3, 1, k(lambda a, b: (a, 1)), arah)
        self.nurbs('kaki sel', warna[1], [[pos(U(q), df, y0), pos(U(q), df, y1)] for q in (qo, 1)], 1, 1, k(lambda a, b: (1, 1)), arah)
        if bawah:
            self.nurbs('sisi bawah', warna[2], [[pos(U(q), d, y0), pos(U(q), dp, y0)] for q, d in B], 3, 1, k(lambda a, b: (a, 1)), (0, -1, 0)); self.nurbs('sisi bawah', warna[2], [[pos(U(q), df, y0), pos(U(q), dp, y0)] for q in (qo, 1)], 1, 1, k(lambda a, b: (1, 1)), (0, -1, 0))

    def tulis(self):
        json.dump({'modul': self.nama, 'ukuran': UKUR[self.nama], 'lod': self.lod, 'subd': self.subd}, open(os.path.join(OUT, f'ukir_{self.nama}.json'), 'w', encoding='utf8'), separators=(',', ':'))
        if not self.f.Write(os.path.join(OUT, f'ukir_{self.nama}.3dm'), 8): raise RuntimeError('gagal menulis ' + self.nama)
        print(f'{self.nama:9s}', len(self.f.Objects), 'permukaan;', [sum((len(q['us']) - 1) * (len(q['vs']) - 1) * 2 for q in l) for l in self.lod], 'segitiga per tingkat (sebelum dicerminkan)')


def lengkung(p, y):
    """setengah lebar lengkung lancip mihrab pada tinggi y"""
    r, h = p['r'], p['puncak'] - p['awal']; c = (h * h - r * r) / (2 * r); return r if y <= p['awal'] else max(0, math.sqrt(max(0, (r + c) ** 2 - (y - p['awal']) ** 2)) - c)


def relung():
    """relung mihrab utuh: tebal mulutnya, badan setengah tabung bersudut empat belas, tangkai gantung, empat tingkat muqarnas, dan tudung beralur. Setengahnya saja (x >= 0)"""
    m, p = Modul('relung'), UKUR['relung']; n, R, Y, zb = p['sel'], p['jari'], p['tingkat'], p['muka']; zc = zb - p['mulut']; T = math.pi / 2 / n
    titik = lambda k, r: (r * math.cos(k * T) if k < n else 0, zc - r * p['pipih'] * math.sin(k * T))
    def pos(u, d, y):                                                                                          # denahnya segi banyak: lurus di antara dua sudut, supaya semua tepi bertemu tepat
        i = min(n - 1, int(u + 1e-9)); (a, b), (c, e) = titik(i, -d), titik(i + 1, -d); f = u - i; return (a + (c - a) * f, y, b + (e - b) * f)
    N = lambda u: (-math.cos(u * T), -.15, math.sin(u * T))
    h = p['puncak'] - p['awal']; c = (h * h - p['r'] ** 2) / (2 * p['r']); A = math.acos(c / (p['r'] + c)); L = [(p['r'], p['lantai'])] + [((p['r'] + c) * math.cos(A * t) - c, p['awal'] + (p['r'] + c) * math.sin(A * t)) for t in BAGI]
    for (x0, y0), (x1, y1) in zip(L, L[1:]): m.nurbs('mulut', 'batu', [[(x0, y0, zb), (x0, y0, zc)], [(x1, y1, zb), (x1, y1, zc)]], 1, 1, [(1, 1)] * 4, (-1, -.6, 0))
    for k in range(n):
        for y0, y1, w in ((p['lantai'], .9, 'ceruk'), (.9, Y[0], 'batu')): m.nurbs('badan', w, [[pos(k, -R[0], y0), pos(k, -R[0], y1)], [pos(k + 1 - 1e-7, -R[0], y0), pos(k + 1 - 1e-7, -R[0], y1)]], 1, 1, [(1, 1)] * 4, N(k + .5))
    K = [(3, 3), (2, 2), None, (10, 10)]
    for i in range(4):
        y0, y1, d = Y[i], Y[i + 1], Y[i + 1] - Y[i]; genap = i % 2 == 0
        for k in range(n):
            ul, ua = (k, k + 1) if (k % 2 == 0) == genap else (k + 1, k); e = 1e-7; ul, ua = [min(max(u, k), k + 1) - (e if u > k else 0) for u in (ul, ua)]
            m.sel(pos, N(k + .5), ul, ua, -R[i], -(R[i] + .035), -R[i + 1], y0, y0 + d * .34, y0 + d * .90, y1, K)
        # tangkai dan kuncup yang menggantung di bawah tiap kaki sel
        for k in range(0 if genap else 1, n + 1, 2):
            x, _, z = pos(min(k, n - 1e-7), -(R[i] * .35 + R[i + 1] * .65), 0); b = .062 * (R[i] / R[0]); a0, sp = (-math.pi / 2, 2) if k == n else (0, 4)
            if i == 0: prof = [(.0005, y0 - .47), (.016, y0 - .47), (.016, y0 - .44), (.011, y0 - .40), (.011, y0 - .30), (.012, y0 - .20), (b * 1.35, y0 - .17), (b * 1.25, y0 - .06), (b * .8, y0 + .02)]
            else: prof = [(.0005, y0 - d * .30), (b * .15, y0 - d * .27), (b * .35, y0 - d * .10), (b * 1.35, y0 - d * .08), (b * .8, y0 + .015)]
            m.putar('kuncup', 'batu', prof, (0 if k == n else x, z), [(2, 9 if i == 0 else 4), (1, [0, .1, .55, .75, 1] if i == 0 else [0, .5, 1]), None, (6, 28)], a0, sp)
    # tudung: tiap setengah sel satu alur yang bertemu di puncak
    y0, yt, r = Y[4], p['atap'], R[4]
    for k in range(n):
        ul, ua = (k, k + 1) if k % 2 == 0 else (k + 1, k); e = 1e-7; ul, ua = [u - (e if u > k else 0) for u in (ul, ua)]; Kd = []
        for q, g in ((0, .05), (.55, .05), (1, 0)): u = ua + (ul - ua) * q; a, _, b = pos(u, -(r + g), 0); Kd.append([(a, y0, b), (a, yt, b), (0, yt, zc)])
        m.nurbs('tudung', 'ceruk' if k % 2 else 'batu', Kd, 2, 2, [(3, 5), (2, 3), None, (8, 16)], (N(k + .5)[0], -.6, N(k + .5)[2]), [1, S2, 1])
    # bidang tegak yang menutup sela antara lengkung mulut dan tepi muqarnas
    G = [(p['lantai'], R[0])]; G = [(Y[i] + (Y[i + 1] - Y[i]) * t, R[i + 1]) for i in range(4) for t in (0, .5, 1)] + [(y0 + (yt - y0) * math.sin(t * math.pi / 12), r * math.cos(t * math.pi / 12)) for t in range(1, 7)] + [(p['puncak'], 0)]
    for (ya, xa), (yb, xb) in zip(G, G[1:]):
        if yb - ya > 1e-6: m.nurbs('penutup', 'batu', [[(max(0, xa), ya, zc), (max(xa, lengkung(p, ya)), ya, zc)], [(max(0, xb), yb, zc), (max(xb, lengkung(p, yb)), yb, zc)]], 1, 1, [(1, 1), (1, 1), None, (1, 1)], (0, 0, 1))
    # tingkat jauh: setengah kubah polos
    for k in range(n): m.nurbs('kubah jauh', 'batu', [[pos(u, -R[0], Y[0]), pos(u, -R[0], p['puncak']), (0, p['puncak'], zc)] for u in (k, k + 1 - 1e-7)], 1, 2, [None, None, (1, 4), None], N(k + .5), [1, S2, 1])
    # kepala dua tiang kecil di kiri kanan relung: dua tingkat muqarnas melingkar
    cx, cz = p['tiang']; q8 = 8
    def bulat(u, d, y): i = math.floor(u + 1e-9); f = u - i; a, b = i * math.pi / q8, (i + 1) * math.pi / q8; return (cx + d * (math.cos(a) * (1 - f) + math.cos(b) * f), y, cz + d * (math.sin(a) * (1 - f) + math.sin(b) * f))
    for i, (y0, y1, a, b) in enumerate(((3.26, 3.40, .085, .125), (3.40, 3.54, .125, .165))):
        for k in range(2 * q8):
            ul, ua = (k, k + 1 - 1e-7) if (k + i) % 2 == 0 else (k + 1 - 1e-7, k); t = (k + .5) * math.pi / q8; m.sel(bulat, (math.cos(t), -.1, math.sin(t)), ul, ua, a, a - .012, b, y0, y0 + .04, y1 - .02, y1, [(2, 2), None, None, (6, 6)])
    m.putar('kepala tiang', 'batu', [(.085, 3.26), (.085, 3.34), (.165, 3.46), (.165, 3.54)], (cx, cz), [None, (2, 2), (1, 1), None])
    for a in range(4): t = a * math.pi / 2; m.nurbs('papan kepala tiang', 'putih_batu', [[(cx + .185 * (math.cos(t + s) * 1.35), y, cz + .185 * math.sin(t + s) * 1.35) for y in (3.54, 3.62)] for s in (-math.pi / 4, math.pi / 4)], 1, 1, [(1, 1)] * 4, (math.cos(t), 0, math.sin(t)))
    for y, s in ((3.54, -1), (3.62, 1)): g = .185 * 1.35 * S2; m.nurbs('papan kepala tiang', 'putih_batu', [[(cx - g, y, cz - g), (cx - g, y, cz + g)], [(cx + g, y, cz - g), (cx + g, y, cz + g)]], 1, 1, [(1, 1), (1, 1), None, (1, 1)], (0, s, 0))
    m.tulis()


def kapital():
    """kepala tiang granit: tiga tingkat muqarnas, lima sel tiap muka; seperempatnya saja (x >= 0, z >= 0)"""
    m, p = Modul('kapital'), UKUR['kapital']; n, Y, D = p['sel'], p['tingkat'], p['maju']
    for muka in (0, 1):
        pos = (lambda u, d, y: (u / n * d, y, d)) if muka else (lambda u, d, y: (d, y, u / n * d)); N = (0, -.1, 1) if muka else (1, -.1, 0)
        for i in range(3):
            y0, y1 = Y[i], Y[i + 1]; d = y1 - y0
            for k in range(n):
                ul, ua = (k, k + 1) if (k + i) % 2 == 0 else (k + 1, k); m.sel(pos, N, ul, ua, D[i], D[i] - .03, D[i + 1], y0, y0, y0 + d * .86, y1, [(2, 2), None, None, (10, 10)], ('ceruk_putih', 'plester', 'plester'))
        # cincin leher dan papan atas
        for (a, ya), (b, yb), w, K in (((p['kaki'], 3.92), (p['kaki'] + .035, 3.94), 'plester', 0), ((p['kaki'] + .035, 3.94), (p['kaki'] + .035, 3.99), 'plester', 0), ((p['kaki'] + .035, 3.99), (D[0], Y[0]), 'plester', 0),
                                       ((D[3], Y[3]), (p['sayap'], Y[3] + .02), 'plester', 1), ((p['sayap'], Y[3] + .02), (p['sayap'], p['awal']), 'plester', 1)):
            m.nurbs('pelipit', w, [[pos(0, a, ya), pos(0, b, yb)], [pos(n, a, ya), pos(n, b, yb)]], 1, 1, [(1, 1), (1, 1) if K else None, (1, 1) if K and w and b == a else None, (1, 1)], N)
    m.nurbs('papan atas', 'plester', [[(0, p['awal'], 0), (0, p['awal'], p['sayap'])], [(p['sayap'], p['awal'], 0), (p['sayap'], p['awal'], p['sayap'])]], 1, 1, [(1, 1), None, None, (1, 1)], (0, 1, 0))
    m.tulis()


def mimbar():
    """tritisan bermuqarnas dan mahkota daun di atas pintu mimbar; setengahnya saja (x >= 0). Daunnya jaring kendali SubD"""
    m, p = Modul('mimbar'), UKUR['mimbar']; w, L, Z, Y, D = p['half'], p['depan'], p['belakang'], p['tingkat'], p['maju']; nd, ns = 11, 8
    depan = lambda u, d, y: (u / nd * (w + d), y, L + d); sisi = lambda u, d, y: (w + d, y, L + d - u / ns * (L + d - Z))
    for pos, n, N, geser in ((depan, nd, (0, -.1, 1), 1), (sisi, ns, (1, -.1, 0), 0)):
        for i in range(2):
            y0, y1 = Y[i], Y[i + 1]; d = y1 - y0
            for k in range(n): ul, ua = (k, k + 1) if (k + i + geser) % 2 == 0 else (k + 1, k); m.sel(pos, N, ul, ua, D[i], D[i] - .015, D[i + 1], y0, y0 + d * .3, y0 + d * .88, y1, [(2, 2), None, None, (8, 8)], ('mawar_tua', 'mawar', 'mawar'))
        m.nurbs('tritisan jauh', 'mawar', [[pos(0, 0, Y[0]), pos(0, D[2], Y[2])], [pos(n, 0, Y[0]), pos(n, D[2], Y[2])]], 1, 1, [None, (1, 1), (1, 1), None], N)
        # papan tritisan bertepi cekung-cembung (ogee)
        pr = [(D[2], Y[2]), (D[2] + .01, Y[2] + .05), (D[2] + .06, Y[2] + .04), (D[2] + .055, Y[2] + .11), (D[2] + .055, p['atas'])]; m.nurbs('papan tritisan', 'mawar', [[pos(u, a, y) for a, y in pr] for u in (0, n)], 1, 3, [(1, 6), (1, 2), (1, 1), (1, 16)], N)
    e = D[2] + .055; m.nurbs('papan tritisan', 'mawar', [[(0, p['atas'], Z), (0, p['atas'], L + e)], [(w + e, p['atas'], Z), (w + e, p['atas'], L + e)]], 1, 1, [(1, 1), (1, 1), (1, 1), (1, 1)], (0, 1, 0))
    # daun mahkota: tumpukan kotak kendali dari kaki ke pucuk [setengah lebar, setengah tebal, tinggi], satuan tinggi daun
    S = [(.34, .10, 0), (.30, .10, .10), (.13, .08, .24), (.44, .12, .44), (.40, .11, .62), (.10, .08, .72), (.17, .08, .84), (.02, .03, 1.06)]; v = [(a * x, y, b * z) for x, z, y in S for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    f = [[4 * i + k, 4 * i + (k + 1) % 4, 4 * i + 4 + (k + 1) % 4, 4 * i + 4 + k] for i in range(len(S) - 1) for k in range(4)] + [[4 * len(S) - 4 + k for k in range(4)]]
    t, W, B = p['daun'], w + e - .035, L + e - .035; a, b = round(W / p['jarak']), round((B - Z) / p['jarak'])
    letak = [[W * (i + .5) / a, p['atas'], B, 0] for i in range(a)] + [[W, p['atas'], B - (B - Z) * (i + .5) / b, 1] for i in range(b)]
    m.subd.append({'n': 'daun mahkota', 'uv': 'putih_batu', 'v': [[round(c * t, 4) for c in q] for q in v], 'f': f, 'letak': [[round(c, 4) for c in q] for q in letak]})
    for x, y, z, s in letak:
        J = r3.Mesh()
        for q in v: X, Yv, Zv = [c * t for c in q]; X, Zv = (Zv, X) if s else (X, Zv); J.Vertices.Add(x + X, -(z + Zv), y + Yv)
        for q in f: J.Faces.AddFace(*(q[::-1] if s else q))
        o = r3.ObjectAttributes(); o.Name = 'jaring kendali SubD daun'; J.Normals.ComputeNormals(); m.f.Objects.AddMesh(J, o)
    m.tulis()


def uji_lingkaran():
    """busur rasional harus tepat lingkaran; menjaga cara rhino3dm menyimpan bobot"""
    m = Modul('uji'); m.putar('uji', '', [(1, 0), (1, 1)], (0, 0), [(7, 1)] * 4); P = [q['p'][i:i + 3] for q in m.lod[0] for i in range(0, len(q['p']), 3)]
    if max(abs(math.hypot(x, z) - 1e4) for x, _, z in P) > 1.5: raise ValueError('busur NURBS bukan lingkaran: periksa cara menulis bobot')


if __name__ == '__main__': uji_lingkaran(); os.makedirs(OUT, exist_ok=True); relung(); kapital(); mimbar()

#! python3
# Satu petak lengkungan Masjidil Haram beserta pilarnya, sebagai permukaan NURBS (RhinoCommon, Rhino 9, Python 3).
#
# Berkas ini adalah isi komponen Python 3 di lengkungan.gh; jalankan_lengkungan.py yang memasangnya. Masukannya slider:
#   bentang  jarak antar-as pilar          tinggi  tinggi petak            tebal   tebal dinding
#   kaki     setengah lebar pilar          awal    tinggi awal lengkung    puncak  tinggi puncak lengkung (sisi dalam)
#   batu     lebar batu lengkung           sel     jumlah ceruk muqarnas per sisi    tingkat  jumlah tingkat muqarnas
# Keluaran: `permukaan` (NURBS untuk dilihat) dan `data` (titik kisi tiga tingkat detail, dibaca tools/blender/build_tahap2.py).
#
# Sumbu permainan: +X sepanjang dinding, +Y atas, +Z ke arah Ka'bah. Di Rhino digambar (x, -z, y). Hanya seperempat petak yang
# dibentuk (x >= 0, z >= 0); sisanya cermin. Semua ukuran perkiraan, bukan ukuran lapangan (docs/UKURAN.md).
import json
import math

import Rhino.Geometry as rg
import System


def bangun(p):
    w, h, d, r, y0 = p['bentang'] / 2, p['tinggi'], p['tebal'] / 2, p['bentang'] / 2 - p['kaki'], p['awal']
    naik, b, sel, tk = p['puncak'] - y0, p['batu'], int(round(p['sel'])), int(round(p['tingkat']))
    luar = b + .16                                              # tepi luar bingkai lengkung
    if naik < r: raise ValueError('puncak terlalu rendah: tinggi lengkung harus >= %.2f m' % r)
    if luar > p['kaki']: raise ValueError('batu lengkung lebih lebar daripada pilar')
    if p['puncak'] + luar > h - .8: raise ValueError('lengkung menabrak pelipit atas')
    k = (naik * naik - r * r) / (2 * r); R = r + k              # lengkung lancip dua pusat: pusat di (-k, y0), jari-jari R
    surf, lod = [], [[], [], []]

    def tambah(nama, bahan, uv, titik, nu, nv, kisi, arah, cermin='xz', halus=False):
        """titik(i, j) untuk i 0..nu dan j 0..nv menjadi permukaan NURBS; kisi[l] = (u, v) yang diambil di tingkat detail l, None = tidak ada"""
        P = [titik(i, j) for i in range(nu + 1) for j in range(nv + 1)]
        L = System.Collections.Generic.List[rg.Point3d]()
        for x, y, z in P: L.Add(rg.Point3d(x, -z, y))
        if halus: s = rg.NurbsSurface.CreateThroughPoints(L, nu + 1, nv + 1, min(3, nu), min(3, nv), False, False)
        else: s = rg.NurbsSurface.CreateFromPoints(L, nu + 1, nv + 1, 1, 1)
        if s is None: raise ValueError('permukaan gagal: ' + nama)
        surf.append(s); U, W = s.Domain(0), s.Domain(1)
        for l, q in enumerate(kisi):
            if q is None: continue
            us, vs = [[i / a for i in range(a + 1)] if isinstance(a, int) else a for a in q]; out = []
            for v in vs:
                for u in us:
                    t = s.PointAt(U.ParameterAt(u), W.ParameterAt(v)); out += [round(t.X * 1e4), round(t.Z * 1e4), round(-t.Y * 1e4)]
            lod[l].append({'n': nama, 'b': bahan, 'uv': uv, 'c': cermin, 'a': arah, 'us': [round(u, 4) for u in us], 'vs': [round(v, 4) for v in vs], 'p': out})

    # ---- lengkung: titik pada jarak q dari sisi dalam, menonjol e dari muka dinding; t 0 = awal lengkung, 1 = puncak
    def busur(t, q, e):
        a = t * math.acos(k / (R + q)); return (-k + (R + q) * math.cos(a), y0 + (R + q) * math.sin(a), d + e)
    N = 12
    def pita(nama, bahan, uv, prof, kisi, arah=(0, 0, 1)): tambah(nama, bahan, uv, lambda i, j: busur(i / N, *prof[j]), N, len(prof) - 1, kisi, arah)
    A = [12, 6, 3]
    pita('perut', 'marmer', '', [(0, -d), (0, -.07)], [(12, 1), None, None], (-1, -1, 0))
    pita('perut', 'marmer', '', [(0, -d), (0, .06)], [None, (6, 1), (3, 1)], (-1, -1, 0))
    pita('gulung', 'marmer', '', [(0, -.07), (-.035, -.03), (-.035, .05), (.0, .10), (.05, .10), (.07, .06)], [(12, 5), None, None], (-.6, -.3, 1))
    pita('batu', 'ornamen', 'batu_lengkung', [(.07, .06), (.07 + b, .06)], [(12, 1), None, None])
    pita('batu', 'ornamen', 'batu_lengkung', [(0, .06), (.07 + b, .06)], [None, (6, 1), (3, 1)])
    pita('manik', 'ornamen', 'emas', [(.07 + b, .06), (.085 + b, .11), (.125 + b, .11), (luar, 0)], [(12, 3), None, None], (.3, .3, 1))
    pita('manik', 'ornamen', 'emas', [(.07 + b, .06), (luar, 0)], [None, (6, 1), None], (.6, .6, 1))
    # ---- bidang di atas lengkung sampai pelipit
    ha = h - .80
    q2 = lambda l: luar if l < 2 else .07 + b
    for l in range(3):
        e = 0 if l < 2 else .06; K = [None] * 3; K[l] = (A[l], 1)
        tambah('muka', 'ornamen', 'muka', lambda i, j, l=l, e=e: (lambda c: (c[0], c[1] if j == 0 else ha, d))(busur(i / N, q2(l), 0)), N, 1, K, (0, 0, 1))
        K = [None] * 3; K[l] = (1, 1); x1 = r + q2(l)
        tambah('muka', 'ornamen', 'muka', lambda i, j, x1=x1: (x1 + (w - x1) * i, y0 + (ha - y0) * j, d), 1, 1, K, (0, 0, 1))
    # ---- pilar: sudutnya bertiang kecil di antara dua alur
    yc = y0 - .30 - .22 * tk; m = .13; cx, cz = r + m, d - m
    pen = [(w, d), (r + 2 * m, d), (r + 2 * m, d - .05)] + [(cx + m * math.cos(math.radians(a)), cz + m * math.sin(math.radians(a))) for a in range(40, 231, 38)] + [(r + .05, d - 2 * m), (r, d - 2 * m), (r, 0)]
    # potongan pilar bergerak melingkari sudut, jadi dibagi dua di tengah tiang kecil supaya arah mukanya jelas
    t = 5
    tambah('pilar', 'marmer', '', lambda i, j: (pen[i][0], .9 + (yc + .02 - .9) * j, pen[i][1]), t, 1, [(t, 1), None, None], (-.05, 0, 1))
    s2 = pen[t:]
    tambah('pilar', 'marmer', '', lambda i, j: (s2[i][0], .9 + (yc + .02 - .9) * j, s2[i][1]), len(s2) - 1, 1, [(len(s2) - 1, 1), None, None], (-1, 0, .05))
    tambah('pilar', 'marmer', '', lambda i, j: (w + (r - w) * i, (y0) * j, d), 1, 1, [None, (1, 1), (1, 1)], (0, 0, 1))
    tambah('pilar', 'marmer', '', lambda i, j: (r, (y0) * j, d * i), 1, 1, [None, (1, 1), (1, 1)], (-1, 0, 0))
    # sisi depan dan sisi bukaan pilar; menonjol o dari badan pilar, bertemu miring di sudut (s = 1)
    depan = lambda s, o, y: (w - s * (w - r + o), y, d + o)
    dalam = lambda s, o, y: (r - o, y, (d + o) * s)
    def keliling(nama, bahan, uv, prof, kisi):
        n = len(prof) - 1
        tambah(nama, bahan, uv, lambda i, j: depan(i, *prof[j]), 1, n, kisi, (0, .15, 1)); tambah(nama, bahan, uv, lambda i, j: dalam(i, *prof[j]), 1, n, kisi, (-1, .15, 0))
    keliling('alas', 'marmer', '', [(.17, 0), (.17, .42), (.13, .47), (.13, .55), (.09, .60), (.11, .66), (.09, .73), (.04, .82), (.02, .92), (-.26, .92)], [(1, 9), None, None])
    keliling('alas', 'marmer', '', [(.17, 0), (.17, .45), (.10, .60), (0, .90)], [None, (1, 3), None])
    keliling('alas', 'marmer', '', [(.17, 0), (.15, .50), (0, .85)], [None, None, (1, 2)])
    # ---- kapital: cincin, muqarnas bertingkat, papan atas
    keliling('cincin', 'ornamen', 'emas', [(-.26, yc), (.03, yc), (.055, yc + .03), (.055, yc + .08), (.0, yc + .11)], [(1, 4), None, None])
    ym, yt, om = yc + .11, y0 - .17, .25
    lebar = [om * (i / tk) ** 1.15 for i in range(tk + 1)]
    for i in range(tk):
        o0, o1, a0, a1 = lebar[i], lebar[i + 1], ym + (yt - ym) * i / tk, ym + (yt - ym) * (i + 1) / tk
        # tingkat ganjil digeser setengah ceruk; e = letak dari tengah ceruk (0) ke ujung gantungnya (1)
        cel = [(j / sel, (j + 1) / sel, -1, 1) for j in range(sel)] if i % 2 == 0 else [(0, .5 / sel, 0, 1)] + [((j + .5) / sel, (j + 1.5) / sel, -1, 1) for j in range(sel - 1)] + [(1 - .5 / sel, 1, -1, 0)]
        for s0, s1, e0, e1 in cel:
            for sisi, arah in ((depan, (0, -.3, 1)), (dalam, (-1, -.3, 0))):
                def titik(a, c, s0=s0, s1=s1, e0=e0, e1=e1, sisi=sisi):
                    f = a / 4; v = c / 4; g = abs(e0 + (e1 - e0) * f); return sisi(s0 + (s1 - s0) * f, o0 + (o1 - o0) * v ** (3 - 2.55 * g ** 1.5), a0 + (a1 - a0) * v)
                tambah('muqarnas', 'ornamen', 'emas', titik, 4, 4, [(4 if e0 * e1 else 2, 3), None, None], arah, halus=True)
    keliling('kapital', 'ornamen', 'emas', [(0, yc), (.06, yc + .05), (.05, yc + .2), (om, yt)], [None, (1, 3), None])
    keliling('kapital', 'ornamen', 'emas', [(0, yc), (om, yt)], [None, None, (1, 1)])
    keliling('papan', 'marmer', '', [(om, yt), (om + .03, yt + .03), (om + .03, y0 - .02), (om, y0), (0, y0)], [(1, 4), None, None])
    keliling('papan', 'marmer', '', [(om, yt), (om, y0), (0, y0)], [None, (1, 2), (1, 2)])
    # ---- bintang delapan di bahu lengkung, tepat di tengah medali gambar
    bx, by, br = (442 / 512 - .5) * 2 * w, y0 + (1 - 92 / 340) * (ha - y0), .055 * 2 * w
    def bintang(i, j):
        q = br * (1 if i % 2 == 0 else .62) * (1, 1, 0)[j]; a = i * math.pi / 8; return (bx + q * math.cos(a), by + q * math.sin(a), d + (0, .05, .15)[j])
    tambah('bintang', 'ornamen', 'emas', bintang, 16, 2, [(16, 2), None, None], (0, 0, 1))
    # ---- pelipit: garis bawah, pita berukir, deret ceruk kecil, cyma
    def lurus(nama, bahan, uv, prof, kisi): tambah(nama, bahan, uv, lambda i, j: (w * i, prof[j][1], d + prof[j][0]), 1, len(prof) - 1, kisi, (0, 0, 1))
    lurus('pelipit', 'marmer', '', [(0, ha), (.05, ha + .02), (.05, ha + .07), (.03, ha + .08)], [(1, 3), None, None])
    lurus('pita', 'ornamen', 'pita', [(.03, ha + .08), (.03, h - .34)], [(1, 1), None, None])
    lurus('pita', 'ornamen', 'pita', [(.03, ha), (.03, h - .34)], [None, (1, 1), (1, 1)])
    c = max(4, int(round(w / .28)))
    for i in range(c):
        def titik(a, q, i=i):
            f = a / 4; v = q / 4; g = abs(2 * f - 1); return (w * (i + f) / c, h - .34 + .18 * v, d + .03 + .11 * v ** (3 - 2.55 * g ** 1.5))
        tambah('ceruk', 'marmer', '', titik, 4, 4, [(4, 2), None, None], (0, -.3, 1), halus=True)
    lurus('cyma', 'marmer', '', [(.14, h - .16), (.16, h - .15), (.16, h - .12), (.19, h - .07), (.24, h - .04), (.24, h)], [(1, 5), None, None])
    lurus('cyma', 'marmer', '', [(.03, h - .34), (.14, h - .16), (.24, h - .05), (.24, h)], [None, (1, 3), None])
    lurus('cyma', 'marmer', '', [(.03, h - .34), (.24, h)], [None, None, (1, 1)])
    return surf, json.dumps({'param': p, 'lod': lod}, separators=(',', ':'))


try: permukaan, data = bangun({n: float(globals()[n]) for n in ('bentang', 'tinggi', 'tebal', 'kaki', 'awal', 'puncak', 'batu', 'sel', 'tingkat')})
except KeyError: pass                                           # diimpor sebagai modul, bukan di dalam Grasshopper

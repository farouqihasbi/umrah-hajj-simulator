#! python3
# Modul interior Masjidil Haram sebagai permukaan NURBS (RhinoCommon, Rhino 9, Python 3): lengkungan di antara tiang ruang salat
# (`riwaq`), lengkung besar lorong gerbang dengan pilarnya (`lorong`), kapital di awal lengkung (`kapital`), plafon berpanel
# bertingkat (`plafon`), lampu gantung (`lampu`), sisi dalam kubah sayap Raja Fahd (`kubah`), dan sekat area shalat pria dan wanita (`sekat`,
# dirakit ke nabawi.glb oleh build_tahap6_nabawi.py).
#
# Berkas ini adalah isi komponen Python 3 di interior.gh; jalankan_interior.py yang memasangnya. Masukannya slider (interior.json):
#   jenis    1 lengkungan, 2 plafon, 3 lampu gantung, 4 kapital, 5 sisi dalam kubah (bentang = sisi bukaan persegi, sayap = selisih setengah
#            sisi dan jari-jari tambur, dalam = tinggi ceruk peralihan, awal = tinggi tambur, puncak = tinggi puncak, lengan = jumlah jendela),
#            6 sekat (bentang = lebar, tinggi = tinggi tiang, puncak = tinggi rel di tengah, kaki = setengah tebal tiang, awal = tinggi papan bawah,
#            sayap = setengah panjang kaki, sel dan tingkat = jumlah petak kisi mendatar per setengah sekat dan tegak)
#   bentang  jarak antar-as tiang (lengkungan, plafon)      tinggi   tinggi plafon dari lantai
#   tebal    tebal dinding lengkungan                      kaki     setengah lebar kaki lengkung (dengan pilar: setengah lebar pilar);
#                                                                   kapital: jari-jari tiang di tempat kapital
#   awal     tinggi awal lengkung                          puncak   tinggi puncak lengkung (sisi dalam)
#   batu     lebar batu lengkung                           pelipit  tinggi awal pelipit di atas lengkung
#   sayap    setengah lebar balok plafon (kapital: jari-jari papan atas)       dalam   kedalaman panel plafon
#   pilar    1 = lengkungan berdiri sendiri dengan dua pilar; 0 = bertumpu pada tiang yang sudah ada
#   sel      jumlah ceruk kapital per seperempat lingkaran  tingkat  jumlah tingkat kapital atau tingkat bingkai plafon
#   garis    garis tengah cincin lampu                     gantung  panjang lampu dari plafon          lengan  jumlah bola lampu
# Keluaran: `permukaan` (NURBS untuk dilihat) dan `data` (titik kisi tiga tingkat detail, dibaca tools/blender/build_interior_haram.py).
#
# Sumbu permainan: +X sepanjang lengkungan, +Y atas, +Z tegak lurus dinding. Di Rhino digambar (x, -z, y). Hanya seperempat modul yang
# dibentuk (x >= 0, z >= 0); sisanya cermin. Semua ukuran perkiraan dari foto rujukan, bukan ukuran lapangan (docs/UKURAN.md).
import json
import math

import Rhino.Geometry as rg
import System

NAMA = ('jenis', 'bentang', 'tinggi', 'tebal', 'kaki', 'awal', 'puncak', 'batu', 'pelipit', 'sayap', 'dalam', 'pilar', 'sel', 'tingkat', 'garis', 'gantung', 'lengan')


def bangun(p):
    surf, lod = [], [[], [], []]

    def tambah(nama, bahan, uv, titik, nu, nv, kisi, arah, peta='p', kotak=None, halus=False):
        """titik(i, j) untuk i 0..nu dan j 0..nv menjadi permukaan NURBS; kisi[l] = (u, v) yang diambil di tingkat detail l, None = tidak ada.
        peta: cara memberi UV di Blender ('p' satu titik warna, 'xy' atau 'xz' proyeksi pada `kotak`, 'us' mengikuti arah u permukaan)"""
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
            lod[l].append({'n': nama, 'b': bahan, 'uv': uv, 'm': peta, 'k': kotak, 'a': arah, 'us': [round(u, 4) for u in us], 'vs': [round(v, 4) for v in vs], 'p': out})

    def putar(nama, bahan, uv, prof, kisi, pusat=(0, 0), sudut=(0, math.pi / 2), n=6, arah=None, halus=True):
        """benda putar: prof = [(jari-jari, tinggi)], diputar terhadap sumbu tegak di `pusat` dari sudut[0] sampai sudut[1]"""
        a0, a1 = sudut; cx, cz = pusat
        def titik(i, j):
            a = a0 + (a1 - a0) * i / n; r, y = prof[j]; return (cx + r * math.cos(a), y, cz + r * math.sin(a))
        tambah(nama, bahan, uv, titik, n, len(prof) - 1, kisi, arah or ('r', cx, cz), halus=halus and len(prof) > 2)

    def lengkungan():
        w, h, d, y0 = p['bentang'] / 2, p['tinggi'], p['tebal'] / 2, p['awal']
        pilar, kaki = p['pilar'] > .5, p['kaki']
        r = w - (2 * kaki if pilar else kaki)                     # setengah bukaan
        naik, b, yp, sy, yb = p['puncak'] - y0, p['batu'], p['pelipit'], p['sayap'], h - p['dalam']
        luar = b + .16                                            # tepi luar bingkai lengkung
        if naik < .3 * r: raise ValueError('lengkung terlalu datar: tinggi lengkung harus >= %.2f m' % (.3 * r))
        if r + luar > w + 1e-6: raise ValueError('batu lengkung lebih lebar daripada kaki lengkung')
        if p['puncak'] + luar * 1.25 > yp - .04: raise ValueError('lengkung menabrak pelipit')
        if yp + .5 > yb: raise ValueError('pelipit terlalu tinggi untuk balok plafon')
        if sy <= d + .1: raise ValueError('balok plafon lebih sempit daripada dinding')

        # lengkung lancip tumpul (bentuk yang sama dengan gerbang dan dinding luar): t 0 = awal lengkung, 1 = puncak;
        # q = jarak dari sisi dalam, e = tonjolan dari muka dinding
        def busur(t, q, e):
            a = t * math.pi / 2
            return ((r + q) * math.cos(a) ** .92 if t < 1 else 0.0, y0 + (naik + q * 1.25) * (.86 * math.sin(a) + .14 * t ** 2.2), d + e)
        N = 14
        def pita(nama, bahan, uv, prof, kisi, arah=(0, 0, 1), peta='p'): tambah(nama, bahan, uv, lambda i, j: busur(i / N, *prof[j]), N, len(prof) - 1, kisi, arah, peta)
        pita('perut', 'marmer', '', [(0, -d), (0, -.07)], [(14, 1), None, None], (-1, -1, 0))
        pita('perut', 'marmer', '', [(0, -d), (0, .06)], [None, (7, 1), (3, 1)], (-1, -1, 0))
        pita('gulung', 'marmer', '', [(0, -.07), (-.035, -.03), (-.035, .05), (.0, .10), (.05, .10), (.07, .06)], [(14, 5), None, None], (-.6, -.3, 1))
        pita('batu', 'ornamen', 'batu', [(.07, .06), (.07 + b, .06)], [(14, 1), None, None], peta='us')
        pita('batu', 'ornamen', 'batu', [(0, .06), (.07 + b, .06)], [None, (7, 1), (3, 1)], peta='us')
        pita('manik', 'ornamen', 'emas', [(.07 + b, .06), (.085 + b, .11), (.125 + b, .11), (luar, 0)], [(14, 3), None, None], (.3, .3, 1))
        pita('manik', 'ornamen', 'emas', [(.07 + b, .06), (luar, 0)], [None, (7, 1), None], (.6, .6, 1))
        # bidang di atas lengkung sampai pelipit, dan bidang di atas kaki lengkung
        A = [14, 7, 3]; K4 = [-w, w, y0, yp]
        for l in range(3):
            q2 = luar if l < 2 else .07 + b; K = [None] * 3; K[l] = (A[l], 1)
            tambah('muka', 'ornamen', 'muka', lambda i, j, q2=q2: (lambda c: (c[0], c[1] if j == 0 else yp, d))(busur(i / N, q2, 0)), N, 1, K, (0, 0, 1), 'xy', K4)
            K = [None] * 3; K[l] = (1, 1); x1 = r + q2
            if w - x1 > .01: tambah('muka', 'ornamen', 'muka', lambda i, j, x1=x1: (x1 + (w - x1) * i, y0 + (yp - y0) * j, d), 1, 1, K, (0, 0, 1), 'xy', K4)
        tambah('tapak', 'marmer', '', lambda i, j: (r + (w - r) * i, y0, d * j), 1, 1, [(1, 1), (1, 1), None], (0, -1, 0))
        # pelipit: garis bawah, pita emas, lalu melebar menjadi balok plafon selebar 2 x sayap, dan sisi tegak balok sampai plafon
        S = sy - d
        def lurus(nama, bahan, uv, prof, kisi, peta='p', kotak=None): tambah(nama, bahan, uv, lambda i, j: (w * i, prof[j][1], d + prof[j][0]), 1, len(prof) - 1, kisi, (0, -.2, 1), peta, kotak)
        lurus('pelipit', 'marmer', '', [(0, yp), (.04, yp + .02), (.04, yp + .09), (.025, yp + .11)], [(1, 3), None, None])
        lurus('pita', 'ornamen', 'pita', [(.025, yp + .11), (.025, yp + .33)], [(1, 1), None, None], 'xv', [-w, w])
        lurus('pita', 'ornamen', 'pita', [(0, yp), (.02, yp + .33)], [None, (1, 1), None], 'xv', [-w, w])
        cy = lambda f: yp + .33 + (yb - yp - .33) * f
        lurus('balok', 'marmer', '', [(.025, yp + .33), (.07, cy(.10)), (.10, cy(.32)), (S * .50, cy(.58)), (S * .86, cy(.80)), (S - .03, cy(.94)), (S, yb)], [(1, 6), None, None])
        lurus('balok', 'marmer', '', [(.02, yp + .33), (S * .5, cy(.58)), (S, yb)], [None, (1, 2), None])
        lurus('balok', 'marmer', '', [(0, yp), (S, yb)], [None, None, (1, 1)])
        lurus('sisi', 'marmer', '', [(S, yb), (S, h)], [(1, 1), (1, 1), (1, 1)])
        if not pilar: return
        # pilar persegi: alas bertingkat, badan, kapital; lalu penutup ujung dinding dan ujung balok
        pz = d + .06
        def keliling(nama, bahan, uv, prof, kisi):
            n = len(prof) - 1
            tambah(nama, bahan, uv, lambda i, j: (r - prof[j][0], prof[j][1], (pz + prof[j][0]) * i), 1, n, kisi, (-1, .1, 0))
            tambah(nama, bahan, uv, lambda i, j: (r - prof[j][0] + (w - r + 2 * prof[j][0]) * i, prof[j][1], pz + prof[j][0]), 1, n, kisi, (0, .1, 1))
            tambah(nama, bahan, uv, lambda i, j: (w + prof[j][0], prof[j][1], (pz + prof[j][0]) * i), 1, n, kisi, (1, .1, 0))
        yk = y0 - .62
        keliling('alas', 'marmer', '', [(.14, 0), (.14, .45), (.10, .50), (.10, .58), (.06, .63), (.08, .70), (.06, .78), (.02, .88), (0, .98)], [(1, 8), None, None])
        keliling('alas', 'marmer', '', [(.14, 0), (.14, .45), (0, .9)], [None, (1, 2), None])
        keliling('badan', 'marmer', '', [(0, .98), (0, yk)], [(1, 1), None, None])
        keliling('badan', 'marmer', '', [(0, .9), (0, yk)], [None, (1, 1), None])
        keliling('badan', 'marmer', '', [(0, 0), (0, y0)], [None, None, (1, 1)])
        keliling('kapital', 'ornamen', 'emas', [(0, yk), (.05, yk + .04), (.05, yk + .10), (.02, yk + .13), (.09, yk + .30), (.19, yk + .42), (.22, yk + .50), (.22, y0 - .02), (-.06, y0)], [(1, 8), None, None])
        keliling('kapital', 'ornamen', 'emas', [(0, yk), (.09, yk + .30), (.22, yk + .46), (.22, y0), (-.06, y0)], [None, (1, 4), None])
        tambah('ujung', 'marmer', '', lambda i, j: (w, y0 + (yp - y0) * j, d * i), 1, 1, [(1, 1), (1, 1), (1, 1)], (1, 0, 0))
        tambah('ujung', 'marmer', '', lambda i, j: (w, yp + (h - yp) * j, d * i), 1, 1, [(1, 1), (1, 1), (1, 1)], (1, 0, 0))
        tambah('ujung', 'marmer', '', lambda i, j: (w, (yp, yb, h)[j], d + (0, S, S)[j] * i), 1, 2, [(1, 2), (1, 2), (1, 2)], (1, 0, 0))

    def kapital():
        jari, y0, A, sel, tk = p['kaki'], p['awal'], p['sayap'], int(round(p['sel'])), int(round(p['tingkat']))
        if A <= jari + .1: raise ValueError('papan atas kapital harus lebih lebar daripada tiang')
        yk = y0 - .95; ym, yt = yk + .14, y0 - .16; om = A - jari - .04
        putar('leher', 'ornamen', 'emas', [(jari, yk - .02), (jari + .05, yk + .02), (jari + .05, yk + .09), (jari + .01, yk + .14)], [(6, 3), None, None], n=6)
        lebar = [om * (i / tk) ** 1.15 for i in range(tk + 1)]; Q = math.pi / 2
        for i in range(tk):
            o0, o1, a0, a1 = lebar[i], lebar[i + 1], ym + (yt - ym) * i / tk, ym + (yt - ym) * (i + 1) / tk
            # tingkat ganjil digeser setengah ceruk; e = letak dari tengah ceruk (0) ke ujung gantungnya (1)
            cel = [(j / sel, (j + 1) / sel, -1, 1) for j in range(sel)] if i % 2 == 0 else [(0, .5 / sel, 0, 1)] + [((j + .5) / sel, (j + 1.5) / sel, -1, 1) for j in range(sel - 1)] + [(1 - .5 / sel, 1, -1, 0)]
            for s0, s1, e0, e1 in cel:
                def titik(a, c, s0=s0, s1=s1, e0=e0, e1=e1, o0=o0, o1=o1, a0=a0, a1=a1):
                    f = a / 4; v = c / 4; g = abs(e0 + (e1 - e0) * f); q = (s0 + (s1 - s0) * f) * Q; R = jari + o0 + (o1 - o0) * v ** (3 - 2.55 * g ** 1.5)
                    return (R * math.cos(q), a0 + (a1 - a0) * v, R * math.sin(q))
                tambah('muqarnas', 'ornamen', 'emas', titik, 4, 4, [(4 if e0 * e1 else 2, 3), None, None], ('r', 0, 0), halus=True)
        putar('badan', 'ornamen', 'emas', [(jari, yk), (jari + .05, yk + .08), (jari + om * .45, yk + .5), (jari + om, yt)], [None, (4, 3), None], n=6)
        putar('badan', 'ornamen', 'emas', [(jari, yk), (jari + om, yt)], [None, None, (1, 1)], n=2, halus=False)
        putar('papan', 'marmer', '', [(jari + om, yt), (A, yt + .03), (A, y0 - .03), (A - .03, y0), (jari, y0)], [(6, 4), None, None], n=6, halus=False)
        putar('papan', 'marmer', '', [(jari + om, yt), (A, yt), (A, y0), (jari, y0)], [None, (4, 3), (1, 3)], n=4, halus=False)

    def plafon():
        w, h, sy, yb, tk = p['bentang'] / 2, p['tinggi'], p['sayap'], p['tinggi'] - p['dalam'], int(round(p['tingkat']))
        s0 = w - sy - .02                                         # setengah bukaan di antara balok; .02 supaya tidak berimpit dengan sisi balok
        t = (h - .03 - yb) / tk; lebar = .26
        if s0 - tk * lebar < 1.2: raise ValueError('panel plafon terlalu kecil')
        prof = [(0, yb)]
        for i in range(tk):
            a = yb + t * i; o = lebar * i
            prof += [(o, a + t * .45), (o + .04, a + t * .72), (o + .04, a + t), (o + lebar, a + t)]
        s1 = s0 - prof[-1][0]; yc = h - .03
        kasar = [(0, yb)] + [q for i in range(tk) for q in ((lebar * i, yb + t * (i + 1)), (lebar * (i + 1), yb + t * (i + 1)))]
        for pr, K in ((prof, [(1, len(prof) - 1), None, None]), (kasar, [None, (1, len(kasar) - 1), None]), ([(0, yb), (prof[-1][0], yc)], [None, None, (1, 1)])):
            # dua sisi bingkai dalam seperempat modul, bertemu miring di sudut (u = 1)
            tambah('bingkai', 'ornamen', 'bingkai', lambda i, j, pr=pr: (s0 - pr[j][0], pr[j][1], (s0 - pr[j][0]) * i), 1, len(pr) - 1, K, (-1, -1, 0), 'p')
            tambah('bingkai', 'ornamen', 'bingkai', lambda i, j, pr=pr: ((s0 - pr[j][0]) * i, pr[j][1], s0 - pr[j][0]), 1, len(pr) - 1, K, (0, -1, -1), 'p')
        tambah('panel', 'ornamen', 'panel', lambda i, j: (s1 * i, yc, s1 * j), 1, 1, [(1, 1), (1, 1), (1, 1)], (0, -1, 0), 'xz', [-s1, s1, -s1, s1])
        # roset di tengah panel: mangkuk terbalik bertingkat
        putar('roset', 'ornamen', 'emas', [(.0001, yc - .40), (.16, yc - .38), (.28, yc - .29), (.50, yc - .22), (.56, yc - .13), (.90, yc - .09), (.96, yc - .01)], [(6, 6), None, None], n=6, arah=(0, -1, 0))
        putar('roset', 'ornamen', 'emas', [(.0001, yc - .40), (.50, yc - .22), (.96, yc - .01)], [None, (3, 2), None], n=3, arah=(0, -1, 0), halus=False)

    def lampu():
        R, g, n4 = p['garis'] / 2, p['gantung'], max(1, int(round(p['lengan'] / 4)))
        if g < 1.6: raise ValueError('lampu terlalu pendek')
        yr = -(g - .55); atas = -(g - 1.25)
        putar('batang', 'ornamen', 'emas', [(.17, 0), (.17, -.04), (.06, -.13), (.03, -.2), (.03, atas + .12), (.09, atas + .06), (.11, atas), (.05, atas - .08), (.04, yr + .52)], [(4, 8), None, None], n=4, halus=False)
        putar('batang', 'ornamen', 'emas', [(.14, 0), (.03, -.18), (.03, yr + .5)], [None, (2, 2), (1, 1)], n=2, halus=False)
        cincin = [(R - .05, yr + .08), (R + .02, yr + .10), (R + .07, yr + .04), (R + .07, yr - .04), (R + .02, yr - .10), (R - .05, yr - .08), (R - .05, yr + .08)]
        putar('cincin', 'ornamen', 'emas', cincin, [(8, 6), None, None], n=8, halus=False)
        putar('cincin', 'ornamen', 'emas', [(R - .05, yr + .09), (R + .07, yr), (R - .05, yr - .09), (R - .05, yr + .09)], [None, (4, 3), None], n=4, halus=False)
        putar('cincin', 'ornamen', 'emas', [(R + .06, yr + .09), (R + .06, yr - .09)], [None, None, (2, 1)], n=2, halus=False)
        putar('mahkota', 'ornamen', 'emas', [(.32, yr + .50), (.36, yr + .56), (.36, yr + .64), (.32, yr + .70), (.32, yr + .50)], [(6, 4), (3, 4), None], n=6, halus=False)
        for k in range(n4):
            a = (k + .5) * math.pi / 2 / n4; c, s = math.cos(a), math.sin(a)
            # lengan: pita tipis melengkung dari mahkota ke cincin, digambar dua muka
            def lengan(i, j, balik=False, c=c, s=s):
                f = i / 5; rr = .34 + (R - .39) * f; y = yr + .08 + .52 * (1 - f) ** 2.2 + (.035 if (j == 1) != balik else -.035)
                return (rr * c, y, rr * s)
            tambah('lengan', 'ornamen', 'emas', lengan, 5, 1, [(5, 1), (2, 1), None], (-s, 0, c), halus=False)
            tambah('lengan', 'ornamen', 'emas', lambda i, j: lengan(i, j, True), 5, 1, [(5, 1), (2, 1), None], (s, 0, -c), halus=False)
            px, pz = R * c, R * s
            putar('bola', 'cahaya', '', [(.0001, yr - .40), (.07, yr - .385), (.125, yr - .33), (.15, yr - .25), (.125, yr - .17), (.07, yr - .12)], [(6, 5), (4, 3), None], pusat=(px, pz), sudut=(0, 2 * math.pi), n=6)
            putar('bola', 'cahaya', '', [(.0001, yr - .40), (.15, yr - .25), (.07, yr - .12)], [None, None, (3, 2)], pusat=(px, pz), sudut=(0, 2 * math.pi), n=3, halus=False)
            putar('tudung', 'ornamen', 'emas', [(.075, yr - .125), (.085, yr - .10), (.03, yr - .04), (.02, yr + .02)], [(6, 3), None, None], pusat=(px, pz), sudut=(0, 2 * math.pi), n=6, halus=False)
        # mangkuk kaca di tengah bawah dengan bingkai dan ujungnya
        putar('mangkuk', 'cahaya', '', [(.0001, -g + .06), (.10, -g + .08), (.24, -g + .17), (.34, -g + .32), (.37, -g + .46)], [(8, 4), (4, 3), (2, 2)], n=8)
        putar('bingkai', 'ornamen', 'emas', [(.37, -g + .46), (.40, -g + .48), (.40, -g + .54), (.31, -g + .60), (.09, -g + .78), (.04, yr + .5)], [(8, 5), None, None], n=8, halus=False)
        putar('bingkai', 'ornamen', 'emas', [(.38, -g + .47), (.30, -g + .60), (.04, yr + .5)], [None, (4, 2), (2, 2)], n=4, halus=False)
        putar('ujung', 'ornamen', 'emas', [(.0001, -g), (.035, -g + .03), (.02, -g + .07)], [(4, 2), None, None], n=4, halus=False)

    def kubah():
        """sisi dalam kubah sayap Raja Fahd, dilihat dari lantai atas: bukaan persegi di plafon (y = 0), peralihan ke lingkaran, tambur berjendela
        lengkung, pelipit emas, dan cangkang kubah. Semua muka menghadap ke dalam."""
        W, R, hd, ya, nj = p['bentang'] / 2, p['bentang'] / 2 - p['sayap'], p['awal'], p['puncak'], int(round(p['lengan']))
        yc = p['dalam']; yd = yc + hd; ys = yd + .28
        if nj % 4: raise ValueError('jumlah jendela harus kelipatan empat')
        if ya < ys + .5 * R: raise ValueError('kubah terlalu datar')
        if W - R < .2: raise ValueError('tambur terlalu lebar untuk bukaan plafonnya')
        Q = math.pi / 2; n = nj // 4; DAL, BWH = (-1, 0, -1), (0, -1, 0)
        # langit-langit di antara bukaan persegi dan lingkaran
        def tepi(i, j):
            q = Q * i / 8; c, s = math.cos(q), math.sin(q); m = max(c, s); ro = W - .05
            return (ro * c, 0, ro * s) if j == 0 else (W * c / m, 0, W * s / m)
        tambah('langit', 'marmer', '', tepi, 8, 1, [(8, 1), (4, 1), (2, 1)], BWH, halus=False)
        # ceruk peralihan dari langit-langit ke tambur, dengan pita emas di atasnya
        putar('ceruk', 'marmer', '', [(W - .05, 0), (W - .09, yc * .3), (R + .14, yc * .7), (R, yc)], [(2 * n, 3), (n, 2), (max(2, n // 2), 1)], n=8, arah=(-1, -1, -1))
        putar('pita', 'ornamen', 'emas', [(R - .02, yc - .02), (R - .10, yc + .03), (R - .10, yc + .15), (R - .02, yc + .20)], [(2 * n, 3), None, None], n=16, arah=DAL, halus=False)
        # tambur dan pelipit emasnya
        putar('tambur', 'marmer', '', [(R, yc), (R, yd)], [(2 * n, 1), (n, 1), (max(2, n // 2), 1)], n=16, arah=DAL, halus=False)
        putar('pelipit', 'ornamen', 'emas', [(R - .01, yd - .04), (R - .14, yd + .04), (R - .14, yd + .20), (R, ys)], [(2 * n, 3), (n, 1), None], n=16, arah=DAL, halus=False)
        # jendela lengkung: kaca berpendar di depan dinding tambur, dengan bingkai emas di belakangnya
        y1, y2 = yc + .5, yd - .32; yk = y1 + (y2 - y1) * .62; lebar = Q / n * .58
        for k in range(n):
            q0 = Q * (k + .5) / n
            def kaca(i, j, q0=q0, r=R - .07, l=lebar, o=0.0):
                f = (1, 1, .74, 0)[j]; y = (y1 - o, yk, yk + (y2 - yk) * .55, y2 + o)[j]; q = q0 + (i - 1) * (l / 2 + o / R) * f
                return (r * math.cos(q), y, r * math.sin(q))
            tambah('kaca', 'cahaya', '', kaca, 2, 3, [(2, 3), (2, 3), None], DAL, halus=False)
            tambah('bingkai', 'ornamen', 'emas', lambda i, j, q0=q0: kaca(i, j, q0, R - .04, lebar, .09), 2, 3, [(2, 3), None, None], DAL, halus=False)
        # dari jauh jendelanya menjadi satu pita cahaya
        putar('kaca', 'cahaya', '', [(R - .07, y1), (R - .07, yk + (y2 - yk) * .4)], [None, None, (max(2, n // 2), 1)], n=16, arah=DAL, halus=False)
        # cangkang kubah: lancip tumpul, dengan cincin emas di tengah dan medali emas di puncak
        def kulit(t, o=0.0): return ((R - o) * math.cos(t * Q) ** .9 if t < 1 else .0001, ys + (ya - ys - o) * math.sin(t * Q))
        putar('cangkang', 'marmer', '', [kulit(i / 10) for i in range(11)], [(2 * n, 10), (n, 5), (max(2, n // 2), 3)], n=8, arah=(-1, -1, -1))
        putar('cincin', 'ornamen', 'emas', [kulit(.40, .04), kulit(.43, .07), kulit(.46, .04)], [(2 * n, 2), (n, 2), None], n=8, arah=(-1, -1, -1), halus=False)
        putar('medali', 'ornamen', 'emas', [kulit(.80, .05), kulit(.86, .08), kulit(.93, .08), kulit(1, .08)], [(n, 3), (max(2, n // 2), 2), None], n=8, arah=(-1, -1, -1))

    def sekat():
        """sekat berdiri: dua tiang bubut berkaki, papan bawah cembung, kisi kayu di atas kain krem, dan rel atas melengkung ke puncak di tengah"""
        w, h, hp, k, ym, fz, nx, ny = p['bentang'] / 2, p['tinggi'], p['puncak'], p['kaki'], p['awal'], p['sayap'], int(round(p['sel'])), int(round(p['tingkat']))
        xi, yb, yt, KY, Z = w - 2 * k, .16, h - .16, 'kayu', (0, 0, 1)            # tepi dalam tiang, tepi bawah papan, tepi atas kisi
        if nx < 2 or ny < 1: raise ValueError('petak kisi terlalu sedikit')
        if yt - ym < .3 or ym - yb < .2: raise ValueError('papan bawah atau kisi terlalu pendek')
        if hp < h: raise ValueError('puncak sekat lebih rendah daripada tiangnya')
        # titik profil berjarak sama: permukaan yang melewati titik berjarak tidak rata melonjak di antaranya
        gelang = lambda y: k * (.70 + .34 * sum(math.exp(-((y - c) / .055) ** 2) for c in (.03, ym, h - .03)))
        putar('tiang', 'ornamen', KY, [(gelang(h * i / 24), h * i / 24) for i in range(25)], [(5, [0, .08, .16, .34, .38, .42, .46, .52, .86, .94, 1]), (4, [0, .12, .38, .42, .48, .9, 1]), (3, 1)], pusat=(w - k, 0), sudut=(0, math.pi), n=6)
        putar('mahkota', 'ornamen', 'emas', [(k * .5, h), (k * 1.05, h + .045), (k * .8, h + .09), (.0001, h + .15)], [(6, 4), (4, 2), None], pusat=(w - k, 0), sudut=(0, math.pi), n=6)
        # kaki: punggungnya melandai dari tiang ke ujung
        punggung = lambda q: .015 + .105 * (1 - q) ** 1.7
        tambah('kaki', 'ornamen', KY, lambda i, j: (w - k + k * (2 * i - 1), punggung(j / 4), fz * j / 4), 1, 4, [(1, 4), (1, 2), (1, 1)], (0, 1, .3), halus=True)
        for s in (1, -1): tambah('kaki', 'ornamen', KY, lambda i, j, s=s: (w - k + k * s, punggung(j / 4) * i, fz * j / 4), 1, 4, [(1, 4), (1, 2), None], (s, 0, 0), halus=True)
        # rel mendatar bulat, dan rel atas yang mengikuti garis puncak
        puncak = lambda t: h - .05 + (hp - h) * (.72 * .5 * (1 + math.cos(math.pi * t)) + .28 * (1 - t) ** 2)
        def rel(nama, garis, r, n, kisi): tambah(nama, 'ornamen', KY, lambda i, j: ((w - k) * i / n, garis(i / n) - r * math.cos(j * math.pi / 4), k * .9 * math.sin(j * math.pi / 4)), n, 4, kisi, Z, halus=True)
        for y in (yb, ym, yt): rel('rel', lambda t, y=y: y, .03, 1, [(1, 4), (1, 2), None])
        rel('rel_atas', puncak, .045, 10, [(12, 4), (6, 2), None])
        # papan bawah cembung, kain di belakang kisi, dan bidang di bawah rel atas
        tambah('papan', 'ornamen', KY, lambda i, j: (xi * i / 6, yb + (ym - yb) * j / 4, .016 + .024 * math.sin(math.pi * i / 6) ** .7 * math.sin(math.pi * j / 4) ** .7), 6, 4, [(8, 6), (4, 2), (1, 1)], Z, halus=True)
        tambah('kain', 'ornamen', 'krem', lambda i, j: (xi * i, ym + (yt - ym) * j, .010), 1, 1, [(1, 1)] * 3, Z)
        tambah('tympanum', 'ornamen', KY, lambda i, j: ((w - k) * i / 10, yt if j == 0 else puncak(i / 10), .018), 10, 1, [(10, 1), (5, 1), (3, 1)], Z)
        # kisi: dua arah menyilang ditambah garis tegak dan mendatar lewat simpulnya, menjadi bintang segi delapan. Garis bertemu cerminannya di x = 0
        dx, dy = xi / nx, (yt - ym) / ny
        def bilah(a, b, kisi, t):
            u, v = b[0] - a[0], b[1] - a[1]; L = math.hypot(u, v); q = (-v / L * .012, u / L * .012)
            tambah('kisi', 'ornamen', 'kayu_muda', lambda i, j: (max(0, min(xi, a[0] + u * i + q[0] * (j - 1))), max(ym, min(yt, a[1] + v * i + q[1] * (j - 1))), .012 + (t if j == 1 else t * .35)), 1, 2, kisi, Z, halus=True)
        for c in range(1 - ny, nx):                               # garis naik lewat simpul (c, 0), dipotong pada tepi bidang; garis turun cerminan tegaknya
            i0, i1 = max(c, 0), min(c + ny, nx)
            for f in (lambda y: ym + y, lambda y: yt - y):
                a, b = (i0 * dx, f((i0 - c) * dy)), (i1 * dx, f((i1 - c) * dy)); bilah(a, b, [(1, 2), (1, 2), None], .016)
        for i in range(0, nx): bilah((i * dx, ym), (i * dx, yt), [(1, 2), None, None], .011)
        for j in range(1, ny): bilah((0, ym + j * dy), (xi, ym + j * dy), [(1, 2), None, None], .011)
        # medali emas di bawah puncak
        yc = (yt + puncak(0)) / 2; R = (puncak(0) - yt) * .27
        for r0, r1, z in ((R * .78, R, .016), (.0001, R * .45, .02)):
            tambah('medali', 'ornamen', 'emas', lambda i, j, r0=r0, r1=r1, z=z: ((r0 + (r1 - r0) * j / 2) * math.cos(math.pi * (i / 8 - .5)), yc + (r0 + (r1 - r0) * j / 2) * math.sin(math.pi * (i / 8 - .5)), .019 + (z if j == (1 if r0 > .01 else 0) else z * .6 if j == 1 else 0)), 8, 2, [(8, 2), None, None], Z, halus=True)

    j = int(round(p['jenis']))
    if j not in (1, 2, 3, 4, 5, 6): raise ValueError('jenis tidak dikenal: %s' % j)
    (lengkungan, plafon, lampu, kapital, kubah, sekat)[j - 1]()
    return surf, json.dumps({'param': p, 'lod': lod}, separators=(',', ':'))


try: permukaan, data = bangun({n: float(globals()[n]) for n in NAMA})
except KeyError: pass                                           # diimpor sebagai modul, bukan di dalam Grasshopper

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
#            sayap = setengah panjang kaki, sel dan tingkat = jumlah petak kisi mendatar per setengah sekat dan tegak),
#            7 sampai 15 Masjid Quba: tiang granit, lengkung plester, petak berkubah, kubah luar, mihrab, mimbar, lampu cincin, mahkota dinding,
#            tenda halaman; 16 sampai 28 Masjid Nabawi: tiang, lengkung belang, plafon berpetak, lampu gelang, sisi dalam kubah geser, kisi kamar
#            makam, mihrab, mimbar, mukabbariyah, lampu Utsmani, dinding kiblat, Dakkat al-Aghawat, balok lentera; arti ukurannya ditulis di
#            fungsi masing-masing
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
        peta: cara memberi UV di Blender ('p' satu titik warna, 'xy', 'xz' atau 'zy' proyeksi pada `kotak`, 'us' mengikuti arah u, 'uv' mengikuti kedua arah permukaan)"""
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

    def putar(nama, bahan, uv, prof, kisi, pusat=(0, 0), sudut=(0, math.pi / 2), n=6, arah=None, halus=True, peta='p', kotak=None):
        """benda putar: prof = [(jari-jari, tinggi)], diputar terhadap sumbu tegak di `pusat` dari sudut[0] sampai sudut[1]"""
        a0, a1 = sudut; cx, cz = pusat
        def titik(i, j):
            a = a0 + (a1 - a0) * i / n; r, y = prof[j]; return (cx + r * math.cos(a), y, cz + r * math.sin(a))
        tambah(nama, bahan, uv, titik, n, len(prof) - 1, kisi, arah or ('r', cx, cz), peta, kotak, halus and len(prof) > 2)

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

    # ---------------------------------------------------------------- Masjid Quba (jenis 7 sampai 15), dirakit ke quba.glb oleh tools/blender/build_quba.py
    def persegi(nama, uv, prof, kisi, peta='p', halus=False):
        """benda berpenampang bujur sangkar: prof = [(setengah sisi, tinggi)]; dua muka dalam seperempat modul"""
        n = len(prof) - 1
        tambah(nama, 'quba', uv, lambda i, j: (prof[j][0], prof[j][1], prof[j][0] * i), 1, n, kisi, (1, .1, 0), peta, None, halus)
        tambah(nama, 'quba', uv, lambda i, j: (prof[j][0] * i, prof[j][1], prof[j][0]), 1, n, kisi, (0, .1, 1), peta, None, halus)

    def lancip(r, naik, y0, batas):
        """garis lengkung lancip tumpul: t 0 = awal, 1 = puncak; q = jarak ke luar dari sisi dalam; x dipotong di `batas`"""
        def f(t, q=0.0):
            a = t * math.pi / 2
            return (min(batas, (r + q) * math.cos(a) ** .92) if t < 1 else 0.0, y0 + (naik + q * 1.25) * (.86 * math.sin(a) + .14 * t ** 2.2))
        return f

    def ceruk(i, n):
        """petak ceruk tingkat ke-i pada setengah muka (0 tengah, 1 sudut): (s0, s1, e0, e1), e = 0 di tengah ceruk dan 1 di ujung gantungnya"""
        m = n + i % 2; out = []
        for j in range(m):
            a, b = -1 + 2 * j / m, -1 + 2 * (j + 1) / m
            if b > 1e-9: out.append((max(0, a), b, -1 if a > -1e-9 else 0, 1))
        return out

    def tiang_batu():
        """tiang persegi berlapis granit dengan kapital putih berceruk; puncak papan atasnya di awal lengkung"""
        k, y0, A, n, tk = p['kaki'], p['awal'], p['sayap'], int(round(p['sel'])), int(round(p['tingkat'])); yk = y0 - p['dalam']
        if A <= k + .08: raise ValueError('papan atas kapital harus lebih lebar daripada tiang')
        persegi('alas', 'granit_tua', [(k + .07, 0), (k + .07, .30), (k + .03, .36), (k, .42)], [(1, 3), (1, 3), None])
        persegi('badan', 'granit', [(k, .42), (k, yk)], [(1, 1), (1, 1), None], 'uv'); persegi('badan', 'granit', [(k, 0), (k, yk)], [None, None, (1, 1)], 'uv')
        persegi('leher', 'plester', [(k, yk - .07), (k + .05, yk - .05), (k + .05, yk), (k + .01, yk + .04)], [(1, 3), None, None])
        ym, yt, om = yk + .04, y0 - .16, A - k - .02; lebar = [om * (i / tk) ** 1.1 for i in range(tk + 1)]
        for i in range(tk):
            o0, o1, a0, a1 = lebar[i], lebar[i + 1], ym + (yt - ym) * i / tk, ym + (yt - ym) * (i + 1) / tk
            for s0, s1, e0, e1 in ceruk(i, n):
                for sisi in (0, 1):
                    def titik(a, c, s0=s0, s1=s1, e0=e0, e1=e1, o0=o0, o1=o1, a0=a0, a1=a1, sisi=sisi):
                        f, v = a / 4, c / 4; g = abs(e0 + (e1 - e0) * f); h = k + o0 + (o1 - o0) * v ** (3 - 2.55 * g ** 1.5); q = (s0 + (s1 - s0) * f) * h
                        return (h, a0 + (a1 - a0) * v, q) if sisi == 0 else (q, a0 + (a1 - a0) * v, h)
                    tambah('ceruk', 'quba', 'plester', titik, 4, 4, [(4 if e0 else 2, 3), None, None], (1, 0, 0) if sisi == 0 else (0, 0, 1), halus=True)
        persegi('papan', 'plester', [(k + om, yt), (A, yt + .03), (A, y0 - .02), (A - .02, y0), (.001, y0)], [(1, 4), None, None])
        persegi('kapital', 'plester', [(k, yk), (k + om * .35, yk + (yt - yk) * .6), (A, yt), (A, y0), (.001, y0)], [None, (1, 4), None])
        persegi('kapital', 'plester', [(k, yk), (A, yt), (A, y0)], [None, None, (1, 2)])

    def lengkung_polos():
        """lengkung lancip plester bertepi undak. tinggi > 0: dindingnya diteruskan sampai setinggi itu; 0: berhenti di pita lengkung, tempat pendentif
        kubah mulai. dalam > 0: lengkung tebal dengan dua rusuk selebar `dalam` dan bidang tengah yang lebih tinggi"""
        w, d, y0, top, b, e, ru = p['bentang'] / 2, p['tebal'] / 2, p['awal'], p['tinggi'], p['batu'], p['pelipit'], p['dalam']; r = w - p['kaki']; naik = p['puncak'] - y0
        if naik < .3 * r: raise ValueError('lengkung terlalu datar')
        if top and y0 + naik + (b + e) * 1.25 > top - .1: raise ValueError('lengkung menabrak tepi atas dinding')
        f = lancip(r, naik, y0, w); N = 16; muka = (0, 0, 1)
        def pita(nama, prof, kisi, arah=muka): tambah(nama, 'quba', 'plester', lambda i, j: (*f(i / N, prof[j][0]), prof[j][1]), N, len(prof) - 1, kisi, arah)
        ujung = [(0, d - e), (e, d - e), (e, d)]; prof = ([(.30, 0), (.30, d - ru), (0, d - ru)] if ru else [(0, 0)]) + ujung
        pita('perut', prof, [(16, len(prof) - 1), (8, len(prof) - 1), None], (-.6, -.6, .3)); pita('perut', [(0, 0), (0, d)], [None, None, (4, 1)], (-1, -1, 0))
        pita('pita', [(e, d), (e, d + .03), (e + b, d + .03), (e + b, d)], [(16, 3), None, None])
        if not top: pita('pita', [(e, d), (e + b, d)], [None, (8, 1), None]); pita('pita', [(0, d), (e + b, d)], [None, None, (4, 1)]); return
        for l, (n, q) in enumerate(((16, e + b), (8, e), (4, 0))):
            K = [None] * 3; K[l] = (n, 1)
            tambah('muka', 'quba', 'plester', lambda i, j, q=q: (lambda c: (c[0], c[1] if j == 0 else top, d))(f(i / N, q)), N, 1, K, muka)
            K = [None] * 3; K[l] = (1, 1); x1 = min(w, r + q)
            if w - x1 > .005: tambah('muka', 'quba', 'plester', lambda i, j, x1=x1: (x1 + (w - x1) * i, y0 + (top - y0) * j, d), 1, 1, K, muka)

    def kubah_pendentif():
        """petak berkubah dilihat dari bawah: pendentif di antara empat pita lengkung (penampang mendatarnya busur lingkaran yang menyentuh dua
        lengkung; di puncak lengkung busur itu menjadi cincin), lalu cincin, jendela, cangkang, dan roset. dalam > 0: zona tinggi berceruk kerang"""
        R, y0, qe = p['bentang'] / 2, p['awal'], p['batu']; naik = p['puncak'] - y0; f = lancip(R, naik, y0, R); Q = math.pi / 2; DAL, KD = (-1, 0, -1), (-1, -1, -1)
        warna = 'mint' if R > 4 else 'plester'; t0 = math.acos((R / (R + qe)) ** (1 / .92)) / Q
        def pend(i, j):
            t = t0 + (1 - t0) * (.02 + .98 * j / 12); X, Y = f(t, qe); a, b = math.atan2(X, R), math.atan2(R, X); q = a + (b - a) * i / 8; h = math.hypot(X, R)
            return (h * math.cos(q), Y, h * math.sin(q))
        tambah('pendentif', 'quba', warna, pend, 8, 12, [(8, 12), (4, 6), (2, 3)], KD, halus=True)
        y = f(1, qe)[1]; zona = p['dalam']
        if zona:
            putar('gelang', 'quba', 'plester', [(R, y - .06), (R - .09, y - .02), (R - .09, y + .10), (R, y + .14)], [(24, 3), None, None], n=12, arah=DAL, halus=False)
            for k in range(2):
                def kerang(i, j, k=k):
                    s, v = i / 16 - 1, j / 20; px, py = s / .80, max(0, (v - .46) / .44); g = math.hypot(px, py); m = math.atan2(py, px)
                    dl = .62 * max(0, 1 - g * g) ** .8 * (1 + .13 * math.cos(8 * m) * min(1, 2.5 * py)) * min(1, max(0, (v - .05) / .15)); q = Q / 2 * (k + (s + 1) / 2)
                    return ((R + dl) * math.cos(q), y + zona * v, (R + dl) * math.sin(q))
                tambah('kerang', 'quba', warna, kerang, 32, 20, [(32, 20), (16, 8), (4, 1)], DAL, halus=True)
            y += zona
        h = p['pelipit']; Rb = R - .16 if h else R; yb = y + h; naik = p['tinggi']; nj = int(round(p['lengan'])); g = p['garis'] / 2
        if h:
            putar('cincin', 'quba', 'pita', [(R - .08, y), (R - .08, yb)], [(12, 1), (6, 1), (3, 1)], n=12, arah=DAL, peta='uv', halus=False)
            putar('cincin', 'quba', 'emas', [(R, y - .05), (R - .12, y - .02), (R - .12, y + .03), (R - .08, y + .04)], [(12, 3), None, None], n=12, arah=DAL, halus=False)
            putar('cincin', 'quba', 'emas', [(R - .08, yb - .04), (R - .20, yb - .02), (R - .20, yb + .03), (Rb, yb + .04)], [(12, 3), None, None], n=12, arah=DAL, halus=False)
        def kulit(t, o=0.0): return ((Rb - o) * math.cos(t * Q) ** .9 if t < 1 else .0001, yb + (naik - o) * math.sin(t * Q))
        jari = lambda yy: Rb * math.cos(math.asin(min(1, (yy - yb) / naik))) ** .9
        putar('cangkang', 'quba', warna, [kulit(i / 12) for i in range(13)], [(12, 10), (8, 6), (4, 3)], n=8, arah=KD)
        for k in range(nj // 4):                                  # jendela lengkung di kaki kubah: kaca berpendar di depan cangkang, bingkai putih di belakangnya
            q0 = Q * (k + .5) / (nj // 4)
            def kaca(i, j, q0=q0, o=0.0, z=.10):
                yy = yb + (.32 - o, 1.05, 1.42 + o * .5, 1.66 + o)[j]; rr = jari(yy) - z; q = q0 + (i - 1) * (.42 + o) / Rb * (1, 1, .74, .04)[j]
                return (rr * math.cos(q), yy, rr * math.sin(q))
            tambah('kaca', 'cahaya', '', kaca, 2, 3, [(2, 3), (2, 3), None], DAL, halus=False)
            tambah('bingkai', 'quba', 'plester', lambda i, j, q0=q0: kaca(i, j, q0, .13, .06), 2, 3, [(2, 3), None, None], DAL, halus=False)
        if g:
            ta = math.acos((g / Rb) ** (1 / .9)) / Q
            putar('roset', 'quba', 'roset', [kulit(ta + (1 - ta) * i / 6, .05) for i in range(7)], [(8, 5), (4, 2), None], n=8, arah=(0, -1, 0), peta='xz', kotak=[-g, g, -g, g])

    def kubah_luar():
        """atap petak berkubah dilihat dari luar: dinding kubus di atas atap, bidang atap berlubang bundar, tambur, kubah beralur, dan mustaka"""
        T, y0, yp, Ro, ya, h, n, nj = p['bentang'] / 2, p['awal'], p['tinggi'], p['garis'] / 2, p['puncak'], p['dalam'], int(round(p['sel'])), int(round(p['lengan'])); Q = math.pi / 2; W = 'putih_luar'; yc = yp + h; s = Ro / 5.7
        if ya < yc + .5 * Ro: raise ValueError('kubah luar terlalu datar')
        persegi('dinding', W, [(T, y0), (T, yp)], [(1, 1)] * 3)
        def tepi(i, j):
            q = Q * i / 8; c, z = math.cos(q), math.sin(q); m = max(c, z); return ((Ro - .25) * c, yp, (Ro - .25) * z) if j == 0 else (T * c / m, yp, T * z / m)
        tambah('atap', 'quba', W, tepi, 8, 1, [(8, 1), (4, 1), (2, 1)], (0, 1, 0))
        putar('tambur', 'quba', W, [(Ro + .1 * s, yp), (Ro + .1 * s, yc - .28 * s), (Ro + .3 * s, yc - .16 * s), (Ro + .3 * s, yc), (Ro - .1, yc + .04 * s)], [(12, 4), (6, 4), None], n=12, halus=False)
        putar('tambur', 'quba', W, [(Ro + .15 * s, yp), (Ro + .15 * s, yc)], [None, None, (3, 1)], n=12, halus=False)
        def cangkang(i, j):
            q, t = Q * i / 24, j / 12; r = Ro * math.cos(t * Q) ** .9 * (1 - .022 + .022 * abs(math.sin(q * 2 * n))) if t < 1 else .0001
            return (r * math.cos(q), yc + (ya - yc) * math.sin(t * Q), r * math.sin(q))
        tambah('kubah', 'quba', W, cangkang, 24, 12, [(24, 10), (12, 6), (5, 3)], ('r', 0, 0), halus=True)
        for k in range(nj // 4):
            q0 = Q * (k + .5) / (nj // 4)
            def jendela(i, j, q0=q0):
                v = (.30, 1.05, 1.42, 1.66)[j]; yy = yc + v; r = Ro * math.cos(math.asin(v / (ya - yc))) ** .9 + .05; q = q0 + (i - 1) * .42 / Ro * (1, 1, .74, .04)[j]; return (r * math.cos(q), yy, r * math.sin(q))
            tambah('jendela', 'quba', 'gelap', jendela, 2, 3, [(2, 3), (2, 3), None], ('r', 0, 0))
        putar('mustaka', 'quba', 'emas', [(.14 * s, ya - .12 * s), (.32 * s, ya + .2 * s), (.08 * s, ya + .5 * s), (.22 * s, ya + .8 * s), (.05 * s, ya + 1.1 * s), (.04 * s, ya + 1.6 * s), (.0001, ya + 2.1 * s)], [(3, 6), (1, 6), None], n=6, halus=False)

    def mihrab():
        """mihrab marmer: ceruk setengah lingkaran bertudung muqarnas, dua tiang kecil, dan bingkai persegi bertingkat. +z ke jamaah, z = 0 di dinding.
        Hanya simetris kiri-kanan (dicerminkan di x saja)"""
        W, H, rn, ys, D, tk, n = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['dalam'], int(round(p['tingkat'])), int(round(p['sel'])); fz, bk, Q = .30, .46, math.pi / 2; w1, H1 = W - bk, H - bk
        f = lancip(rn, p['puncak'] - ys, ys, rn); MR, DP = 'marmer', (-.4, 0, 1)
        if p['puncak'] + .3 > H1 or rn + .3 > w1: raise ValueError('ceruk mihrab lebih besar daripada bingkainya')
        def badan(i, j):
            a = Q * i / 20; s = 1 - .05 * abs(math.sin(a * 5)); return (rn * s * math.cos(a), ys * j, fz - D * s * math.sin(a))
        tambah('ceruk', 'quba', MR, badan, 20, 1, [(20, 1), (8, 1), (3, 1)], DP, 'uv')
        for i in range(tk):
            ta, tb = (i / tk) ** .9, ((i + 1) / tk) ** .9; (x0, a0), (x1, a1) = f(ta), f(tb)
            for s0, s1, e0, e1 in ceruk(i, n):
                def titik(a, c, x0=x0, x1=x1, a0=a0, a1=a1, s0=s0, s1=s1, e0=e0, e1=e1):
                    u, v = a / 4, c / 4; g = abs(e0 + (e1 - e0) * u); r = (x0 + (x1 - x0) * v ** (3 - 2.55 * g ** 1.5)) / rn; q = Q * (1 - (s0 + (s1 - s0) * u)); return (max(.0005, rn * r) * math.cos(q), a0 + (a1 - a0) * v, fz - max(.0005, D * r) * math.sin(q))
                tambah('muqarnas', 'quba', 'marmer_muda', titik, 4, 4, [(4 if e0 else 2, 3), None, None], (-.3, -.6, 1), halus=True)
        tambah('tudung', 'quba', 'marmer_muda', lambda i, j: (lambda c, q: (max(.0005, c[0]) * math.cos(q), c[1], fz - max(.0005, D * c[0] / rn) * math.sin(q)))(f(j / 6), Q * i / 6), 6, 6, [None, (6, 6), (3, 3)], (-.3, -.6, 1), halus=True)
        # muka di sekeliling lengkung, pelipit lengkung, dan bingkai persegi bertingkat
        KT = [-W, W, 0, H]
        for l, m in enumerate((16, 8, 4)):
            K = [None] * 3; K[l] = (m, 1); tambah('muka', 'quba', MR, lambda i, j: (lambda c: (c[0], c[1] if j == 0 else H1, fz))(f(i / 16)), 16, 1, K, (0, 0, 1), 'xy', KT)
            K = [None] * 3; K[l] = (1, 1); tambah('muka', 'quba', MR, lambda i, j: (rn + (w1 - rn) * i, H1 * j, fz), 1, 1, K, (0, 0, 1), 'xy', KT)
        lis = [(0, fz), (0, fz + .05), (.09, fz + .05), (.12, fz)]
        tambah('pelipit', 'quba', 'marmer_muda', lambda i, j: (lambda c: ((c[0] if i < 16 else 0.0), c[1], lis[j][1]))((lambda t, q: (lambda a: ((rn + q) * math.cos(a) ** .92, ys + (p['puncak'] - ys + q * 1.25) * (.86 * math.sin(a) + .14 * t ** 2.2)))(t * Q))(i / 16, lis[j][0])), 16, 3, [(16, 3), None, None], (0, .2, 1))
        bing = [(0, fz), (0, fz + .06), (.10, fz + .06), (.10, fz + .01), (.20, fz + .01), (.20, fz + .09), (.34, fz + .13), (bk, fz + .13), (bk, 0)]; kasar = [(0, fz), (.2, fz + .09), (bk, fz + .13), (bk, 0)]
        for pr, K in ((bing, [(1, 8), None, None]), (kasar, [None, (1, 3), (1, 3)])):
            tambah('bingkai', 'quba', 'marmer_muda', lambda i, j, pr=pr: (w1 + pr[j][0], (H1 + pr[j][0]) * i, pr[j][1]), 1, len(pr) - 1, K, (.4, 0, 1)); tambah('bingkai', 'quba', 'marmer_muda', lambda i, j, pr=pr: ((w1 + pr[j][0]) * i, H1 + pr[j][0], pr[j][1]), 1, len(pr) - 1, K, (0, .4, 1))
        tg = ys + .1; putar('tiang', 'quba', 'marmer_muda', [(.06 + .045 * sum(math.exp(-((y - c) / .05) ** 2) for c in (.05, .20, tg - .30, tg - .05)), y) for y in (tg * i / 40 for i in range(41))], [(8, 24), (5, [0, .06, .1, .85, .9, 1]), None], pusat=(rn + .20, fz + .06), sudut=(0, 2 * math.pi), n=8)

    def mimbar():
        """mimbar marmer: tangga ke arah kiblat (naik ke -z), pagar berukir, gapura di muka, dan panggung beratap kubah bawang. Cermin di x saja.
        bentang lebar, tinggi tinggi panggung, garis panjang, lengan jumlah anak tangga, awal tinggi tiang atap, puncak tinggi seluruhnya"""
        W, Hp, L, n, ha, ya = p['bentang'] / 2, p['tinggi'], p['garis'], int(round(p['lengan'])), p['awal'], p['puncak']; pj = 1.0; MR, MM = 'marmer', 'marmer_muda'; XO = W + .10
        tangga = [(0, Hp), (pj, Hp)]
        for i in range(n): z = pj + (L - pj) * (i + 1) / n; yy = Hp * (n - 1 - i) / n; tangga += [(tangga[-1][0], yy), (z, yy)]
        tambah('tangga', 'quba', MM, lambda i, j: (W * i, tangga[j][1], tangga[j][0]), 1, len(tangga) - 1, [(1, len(tangga) - 1), None, None], (0, 1, 1))
        lurus = [(0, Hp), (pj, Hp), (L, 0)]; tambah('tangga', 'quba', MM, lambda i, j: (W * i, lurus[j][1], lurus[j][0]), 1, 2, [None, (1, 2), (1, 2)], (0, 1, 1))
        rel = lambda z: (Hp + .80) if z <= pj else .80 + Hp * (L - z) / (L - pj); zs = [0, pj, L]
        tambah('pagar', 'quba', 'ukir', lambda i, j: (XO, rel(zs[i]) * j, zs[i]), 2, 1, [(2, 1)] * 3, (1, 0, 0), 'zy', [0, L, 0, Hp + .8])
        tambah('pagar', 'quba', MR, lambda i, j: (W, rel(zs[i]) * j, zs[i]), 2, 1, [(2, 1), (2, 1), None], (-1, 0, 0))
        genggam = [(-.03, 0), (-.03, .05), (.02, .09), (.08, .09), (.13, .05), (.13, 0)]
        tambah('rel', 'quba', MM, lambda i, j: (W + genggam[j][0], rel(zs[i]) + genggam[j][1], zs[i]), 2, 5, [(2, 5), (2, 5), None], (0, 1, 0))
        tambah('ujung', 'quba', MM, lambda i, j: (W + .10 * i, .8 * j, L), 1, 1, [(1, 1), (1, 1), None], (0, 0, 1))
        def kolom(x, z, y0, y1, r):
            t = y1 - y0; putar('tiang', 'quba', MM, [(r * (.72 + .42 * sum(math.exp(-((y - c) / .05) ** 2) for c in (.05, t - .06, t - .22))), y0 + y) for y in (t * i / 32 for i in range(33))], [(6, [0, .03, .06, .5, .86, .9, .94, .97, 1]), (4, [0, .06, .9, 1]), (3, 1)], pusat=(x, z), sudut=(0, 2 * math.pi), n=8)
        def balok(x1, y0, y1, z0, z1):
            K = [(1, 1), (1, 1), (1, 1)]
            tambah('balok', 'quba', MM, lambda i, j: (x1 * i, y0 + (y1 - y0) * j, z1), 1, 1, K, (0, 0, 1)); tambah('balok', 'quba', MM, lambda i, j: (x1 * i, y0 + (y1 - y0) * j, z0), 1, 1, K, (0, 0, -1)); tambah('balok', 'quba', MM, lambda i, j: (x1, y0 + (y1 - y0) * j, z0 + (z1 - z0) * i), 1, 1, K, (1, 0, 0))
            tambah('balok', 'quba', MM, lambda i, j: (x1 * i, y1, z0 + (z1 - z0) * j), 1, 1, K, (0, 1, 0)); tambah('balok', 'quba', MM, lambda i, j: (x1 * i, y0, z0 + (z1 - z0) * j), 1, 1, K, (0, -1, 0))
        def gapura(z, y0, y1, arah):                              # bidang di atas lengkung kecil di antara dua tiang
            f = lancip(W - .04, .42, y0, W - .04); tambah('gapura', 'quba', 'ukir', lambda i, j: (lambda c: (c[0], c[1] if j == 0 else y1, z))(f(i / 10)), 10, 1, [(10, 1), (5, 1), None], (0, 0, arah), 'xy', [-W, W, y0, y1])
        gp = 2.25; kolom(W + .05, L - .06, .8, gp + .5, .08); balok(XO + .06, gp + .5, gp + .72, L - .18, L + .06)
        for z, a in ((L + .0, 1), (L - .12, -1)): gapura(z, gp - .04, gp + .5, a)
        yt = Hp + .8 + ha
        for z in (.08, pj - .08): kolom(W + .05, z, Hp + .8, yt, .075)
        for z, a in ((pj, 1), (pj - .16, -1)): gapura(z, yt - .5, yt, a)
        balok(XO + .10, yt, yt + .16, -.04, pj + .12); balok(XO + .02, yt + .16, yt + .30, .04, pj + .04)
        hk = ya - yt - .3; bawang = [(.50, 0), (.50, .08), (.40, .13), (.43, .22), (.47, .32), (.46, .42), (.38, .52), (.26, .61), (.13, .69), (.06, .76), (.09, .82), (.05, .88), (.03, .94), (.0001, 1)]
        putar('kubah', 'quba', MM, [(a, yt + .3 + hk * b) for a, b in bawang], [(12, 13), (6, 7), (3, 4)], pusat=(0, pj / 2), sudut=(-math.pi / 2, math.pi / 2), n=12, halus=False)

    def lampu_cincin():
        """lampu gantung bercincin: cincin terbesar paling bawah, bola lampu di sekelilingnya, batang tengah berbonggol. y = 0 di titik gantungnya"""
        R0, g, tk, nb = p['garis'] / 2, p['gantung'], int(round(p['tingkat'])), int(round(p['lengan'])) // 4; Q = math.pi / 2; ya = -g + .55 + .62 * tk + .35
        if ya > -.3: raise ValueError('batang lampu terlalu pendek')
        for i in range(tk):
            R, y = R0 * (1 - .30 * i), -g + .55 + .62 * i; m = max(2, round(nb * (1 - .30 * i)))
            putar('cincin', 'quba', 'emas', [(R - .04, y + .07), (R + .04, y + .07), (R + .06, y), (R + .04, y - .07), (R - .04, y - .07), (R - .04, y + .07)], [(8, 5), None, None], n=8, halus=False); putar('cincin', 'quba', 'emas', [(R - .04, y + .07), (R + .06, y), (R - .04, y - .07), (R - .04, y + .07)], [None, (4, 3), (2, 3)], n=4, halus=False)
            for k in range(m):
                q = Q * (k + .5) / m; c = ((R + .01) * math.cos(q), (R + .01) * math.sin(q))
                putar('bola', 'cahaya', '', [(.0001, y - .36), (.05, y - .34), (.075, y - .27), (.07, y - .18), (.035, y - .07)], [(5, 4), None, None], pusat=c, sudut=(0, 2 * math.pi), n=5, halus=False); putar('bola', 'cahaya', '', [(.0001, y - .36), (.085, y - .25), (.03, y - .07)], [None, (3, 2), None], pusat=c, sudut=(0, 2 * math.pi), n=3, halus=False)
            putar('bola', 'cahaya', '', [(R + .03, y - .32), (R + .03, y - .08)], [None, None, (2, 1)], n=2, halus=False)
            for k in range(2):                                      # lengan dari cincin ke bonggol, dua muka
                q = Q * (k + .5) / 2; c, s = math.cos(q), math.sin(q)
                for b in (1, -1): tambah('lengan', 'quba', 'emas', lambda a, j, b=b, c=c, s=s, R=R, y=y: ((.07 + (R - .07) * a) * c - b * s * .012 * (2 * j - 1), ya + (y - ya) * a, (.07 + (R - .07) * a) * s + b * c * .012 * (2 * j - 1)), 1, 1, [(1, 1), (1, 1), None], (-s * b * .01, b, 0))
        bonggol = lambda y: .02 + sum(a * math.exp(-((y - c) / s) ** 2) for a, c, s in ((.13, ya, .12), (.07, ya + .3, .05), (.10, ya + .5, .08), (.12, -.05, .07)))
        putar('batang', 'quba', 'emas', [(bonggol(y), y) for y in (ya - .3 + (.3 - ya) * i / 40 for i in range(41))], [(5, 24), (3, 8), (2, 1)], n=6)

    def mahkota():
        """mahkota dinding: deret gerigi berbentuk daun di atas pita berukir. bentang panjang satu petak, sel jumlah gerigi (genap), pelipit tinggi pita"""
        B, n, h, d, b = p['bentang'], int(round(p['sel'])), p['tinggi'], p['tebal'] / 2, p['pelipit']; pp = B / n / 2; W = 'putih_luar'
        daun = [(0, .94), (.12, .94), (.20, .58), (.30, .50), (.40, .72), (.52, .86), (.64, .70), (.76, .40), (.88, .18), (1, 0)]; kasar = [(0, .94), (.24, .5), (.52, .86), (1, 0)]
        tambah('pita', 'quba', 'ukir_putih', lambda i, j: (B / 2 * i, b * j, d), 1, 1, [(1, 1)] * 3, (0, 0, 1), 'xy', [-B / 2, B / 2, 0, b]); tambah('atas', 'quba', W, lambda i, j: (B / 2 * i, b, d * j), 1, 1, [(1, 1)] * 3, (0, 1, 0))
        lis = [(0, b - .10), (.05, b - .08), (.05, b), (0, b + .02)]; tambah('lis', 'quba', W, lambda i, j: (B / 2 * i, lis[j][1], d + lis[j][0]), 1, 3, [(1, 3), None, None], (0, 0, 1))
        for k in range(n // 2):
            cx = (2 * k + 1) * pp
            for q, K in ((daun, [(2, 9), None, None]), (kasar, [None, (2, 3), None])):
                tambah('daun', 'quba', W, lambda i, j, q=q, cx=cx: (cx + pp * q[j][1] * (i - 1), b + (h - b) * q[j][0], d * .7), 2, len(q) - 1, K, (0, 0, 1))
                for s in (1, -1): tambah('daun', 'quba', W, lambda i, j, q=q, s=s, cx=cx: (cx + s * pp * q[j][1], b + (h - b) * q[j][0], d * .7 * i), 1, len(q) - 1, [(1, 9), None, None] if q is daun else [None, (1, 3), None], (s, .2, 0))
        tambah('daun', 'quba', W, lambda i, j: (B / 2 * i, b + (h - b) * .62 * j, 0), 1, 1, [None, None, (1, 1)], (0, 0, 1))

    def tenda():
        """satu lembar tenda lipat halaman: bentang x melendut di antara dua sisi, dan menggembung ke bawah di antara dua kawatnya (sayap = setengah lebar)"""
        w, z1, y0, sg, lp = p['bentang'] / 2, p['sayap'], p['awal'], p['dalam'], p['pelipit']
        tambah('kain', 'tenda', '', lambda i, j: (w * i / 8, y0 - sg * (1 - (i / 8) ** 2) - lp * (1 - (j / 4) ** 2) * (.35 + .65 * (1 - (i / 8) ** 4)), z1 * j / 4), 8, 4, [(8, 4), (5, 2), (3, 1)], (0, -1, 0), halus=True)

    # ---------------------------------------------------------------- Masjid Nabawi (jenis 16 sampai 28), dirakit ke nabawi_dalam.glb oleh tools/blender/build_nabawi_dalam.py
    HP = math.pi / 2; BW = (0, -1, 0); PUTAR = (0, 2 * math.pi)
    def dlm(nama, uv, titik, nu, nv, kisi, arah, peta='p', kotak=None, halus=False): tambah(nama, 'dalam', uv, titik, nu, nv, kisi, arah, peta, kotak, halus)
    def bubut(nama, uv, prof, kisi, pusat=(0, 0), sudut=(0, HP), n=6, arah=None, halus=False, peta='p', kotak=None): putar(nama, 'dalam', uv, prof, kisi, pusat, sudut, n, arah, halus, peta, kotak)
    def mekar(nama, uv, prof, kisi, peta='p', n=8):
        """penampang mendatar yang berubah dari lingkaran (k = 0) ke bujur sangkar (k = 1): prof = [(setengah lebar, tinggi, k)]"""
        def titik(i, j):
            h, y, k = prof[j]; a = HP * i / n; c, s = math.cos(a), math.sin(a); r = h * (1 - k + k / max(c, s)); return (r * c, y, r * s)
        dlm(nama, uv, titik, n, len(prof) - 1, kisi, ('r', 0, 0), peta)
    def kotak4(nama, uv, prof, kisi, peta='p'):
        """bujur sangkar bersudut miring: prof = [(setengah lebar, tinggi, lebar sudut miring)]"""
        def titik(i, j): h, y, c = prof[j]; return ((h, y, 0), (h, y, h - c), (h - c, y, h), (0, y, h))[i]
        dlm(nama, uv, titik, 3, len(prof) - 1, kisi, ('r', 0, 0), peta)
    def lembar(nama, uv, x0, x1, y0, y1, z, kisi, arah=(0, 0, 1), peta='p', kotak=None): dlm(nama, uv, lambda i, j: (x0 + (x1 - x0) * i, y0 + (y1 - y0) * j, z), 1, 1, kisi, arah, peta, kotak)
    def lentera(cx, cz, y, s, jauh=False):
        """lentera kaca bertudung emas; y = tinggi gantungnya. Di sumbu modul (cx = cz = 0) hanya seperempatnya yang dibentuk"""
        tengah = cx == cz == 0; k = 1 if tengah else 4; g = dict(pusat=(cx, cz), sudut=(0, HP) if tengah else PUTAR, n=2 * k)
        putar('kaca', 'cahaya', '', [(.0001, y - .62 * s), (.10 * s, y - .57 * s), (.145 * s, y - .36 * s), (.155 * s, y - .15 * s)], [(2 * k, 3), (k, 2), (1 if tengah else 3, 1) if jauh else None], halus=False, **g)
        bubut('tudung', 'emas', [(.18 * s, y - .16 * s), (.18 * s, y - .12 * s), (.09 * s, y - .04 * s), (.03 * s, y + .06 * s)], [(2 * k, 3), (k, 1), None], **g)
        bubut('ujung', 'emas', [(.0001, y - .72 * s), (.045 * s, y - .66 * s), (.11 * s, y - .575 * s)], [(2 * k, 2), None, None], **g)
    def batang(nama, uv, a, b, r, z, K):
        """batang setengah bulat dari a ke b pada bidang xy, menonjol dari tinggi z"""
        u, v = b[0] - a[0], b[1] - a[1]; L = math.hypot(u, v); nx, ny = -v / L * r, u / L * r
        dlm(nama, uv, lambda i, j: (a[0] + u * i + nx * (j - 1), a[1] + v * i + ny * (j - 1), z + (r * 1.2 if j == 1 else 0)), 1, 2, K, (0, 0, 1))

    def tiang_nabawi():
        """tiang bulat Masjid Nabawi. kaki = jari-jari badan, awal = puncak papan atas (awal lengkung), sayap = setengah papan atas, dalam = tinggi kapital, batu =
        setengah lebar umpak, garis = tinggi umpak, pelipit = tinggi gelang kuningan (0 = tidak ada), pilar 1 = lapis marmer berceruk sampai gelang itu
        (tiang Raudhah), lengan = jumlah lentera, tingkat 1 = badan krem berlapis cat, 0 = marmer"""
        k, y0, A, B, hb, gl, lapis = p['kaki'], p['awal'], p['sayap'], p['batu'], p['garis'], p['pelipit'], p['pilar'] > .5; yk = y0 - p['dalam']; BD = 'krem' if p['tingkat'] else 'marmer'
        if A <= k + .06: raise ValueError('papan atas kapital harus lebih lebar daripada tiang')
        if lapis:
            for m in range(3):                                        # dua belas sisi: tiga sisi tiap seperempat
                dlm('lapis', 'ceruk', lambda i, j, m=m: (B * math.cos(HP * (m + i) / 3), (.26, gl - .16)[j], B * math.sin(HP * (m + i) / 3)), 1, 1, [(1, 1), (1, 1), None], ('r', 0, 0), 'uv')
            bubut('umpak', 'marmer_muda', [(B + .08, 0), (B + .08, .14), (B + .02, .22), (B, .26)], [(3, 3), (3, 1), None], n=3)
            def jumbai(i, j): a = HP * i / 24; r, y = ((B, gl - .16), (B + .05, gl - .12), (B + .05, gl - .02), (B + .09, gl + .10 + .07 * abs(math.sin(6 * a))), (B + .02, gl + .05), (k, gl + .02))[j]; return (r * math.cos(a), y, r * math.sin(a))
            dlm('jumbai', 'emas', jumbai, 24, 5, [(24, 5), None, None], ('r', 0, 0)); bubut('jumbai', 'emas', [(B, gl - .16), (B + .08, gl + .12), (k, gl + .02)], [None, (3, 2), None], n=6)
            bubut('badan', 'marmer_muda', [(B, 0), (B, gl), (k, gl + .02)], [None, None, (1, 2)], n=2); y1 = gl + .02
        else:
            c = B * .42; kotak4('umpak', 'marmer_muda', [(B, 0, c), (B, hb * .62, c), (B - .05, hb * .72, c), (k + .20, hb * .86, c * .8)], [(3, 3), (3, 3), None])
            bubut('umpak', 'marmer_muda', [(k + .19, hb * .84), (k + .17, hb * .97), (k + .06, hb), (k + .05, hb + .10), (k, hb + .14)], [(5, 4), None, None], n=5)
            for s in (0, 1):                                          # kisi tembaga lubang pendingin udara di muka umpak
                dlm('kisi_ac', 'kisi_ac', lambda i, j, s=s: ((B + .006, hb * (.10 + .44 * j), (B - c) * .86 * i) if s == 0 else ((B - c) * .86 * i, hb * (.10 + .44 * j), B + .006)), 1, 1, [(1, 1), (1, 1), None], (1, 0, 0) if s == 0 else (0, 0, 1), 'uv')
            y1 = hb * .84
        bubut('badan', BD, [(k, y1), (k * 1.005, y1 + (yk - y1) * .4), (k * .95, yk)], [(6, 2), (4, 1), None], n=6, peta='uv')
        bubut('badan', BD, [(k, y1), (k * .95, yk)] if lapis else [(B, 0), (B, hb * .8), (k, hb), (k * .95, yk)], [None, None, (1, 1 if lapis else 3)], n=2)
        def gelang(y, r, t): bubut('gelang', 'emas', [(r, y - t), (r + .035, y - t * .7), (r + .045, y), (r + .035, y + t * .7), (r, y + t)], [(6, 4), None, None], n=6); bubut('gelang', 'emas', [(r, y - t), (r + .045, y), (r, y + t)], [None, (4, 2), None], n=4)
        if gl and not lapis: gelang(gl, k, .09)
        gelang(yk - .02, k * .95, .06)
        # kapital: mekar dari lingkaran ke bujur sangkar, lalu papan atas batu
        yt = y0 - .22; a = A - .05
        mekar('kapital', 'kapital', [(k * .97, yk + .03, 0), (k + .02, yk + .03 + (yt - yk) * .22, .05), (k + (a - k) * .32, yk + (yt - yk) * .55, .35), (k + (a - k) * .72, yk + (yt - yk) * .82, .75), (a, yt, 1)], [(8, 4), (4, 3), None], 'uv')
        mekar('kapital', 'emas', [(k, yk, 0), (A, y0, 1)], [None, None, (2, 1)], n=2)
        mekar('papan', 'gading', [(a, yt, 1), (A, yt + .04, 1), (A, y0 - .05, 1), (A - .04, y0, 1)], [(2, 3), None, None], n=2); mekar('papan', 'gading', [(A, yt, 1), (A, y0, 1)], [None, (2, 1), None], n=2)
        if p['lengan']:                                               # lentera di keempat sudut, di atas papan kapital, pada penyangga berukir
            q = A + .30; lentera(q, q, y0 + .72, 1.0, True); z = .70710678
            for s in (1, -1): dlm('siku', 'emas', lambda i, j, s=s: (A * .8 + (q - A * .8) * i / 3 - s * z * .02, y0 + (.30, .62, .78, .80)[i] + .10 * j, A * .8 + (q - A * .8) * i / 3 + s * z * .02), 3, 1, [(3, 1), (1, 1), None], (-s, 0, s))

    def lengkung_belang():
        """lengkung lancip berbatu selang hitam dan putih dengan perut beralur, dinding batu berukir, dan pelipit yang melebar menjadi balok plafon. garis = tinggi
        kaki tegak sebelum melengkung; ukuran lain seperti jenis 1. Titik sepanjang lengkung disebar menurut panjang busur, supaya batunya sama lebar"""
        w, h, d, y0, st, b, yp, sy = p['bentang'] / 2, p['tinggi'], p['tebal'] / 2, p['awal'], p['garis'], p['batu'], p['pelipit'], p['sayap']; r, yb = w - p['kaki'], h - p['dalam']; naik = p['puncak'] - y0 - st; S = sy - d
        if naik < .4 * r: raise ValueError('lengkung terlalu datar')
        if b > p['kaki'] + 1e-6: raise ValueError('batu lengkung lebih lebar daripada kakinya')
        if p['puncak'] + b * 1.25 > yp - .05 or yp + .8 > yb: raise ValueError('lengkung, pelipit dan balok plafon bertabrakan')
        f0 = lancip(r, naik, y0 + st, w); M = 240; jr = [0.0]
        for i in range(M): (xa, ya), (xb, yc) = f0(i / M), f0((i + 1) / M); jr.append(jr[-1] + math.hypot(xb - xa, yc - ya))
        PJ = st + jr[-1]
        def busur(u, q):
            s = u * PJ
            if s <= st + 1e-9: return (min(w, r + q), y0 + s)
            if u >= 1: return f0(1, q)
            s -= st; i = next(k for k in range(M) if jr[k + 1] >= s); return f0((i + (s - jr[i]) / max(1e-9, jr[i + 1] - jr[i])) / M, q)
        N = 22
        def pita(nama, prof, kisi, arah): dlm(nama, 'belang', lambda i, j: (*busur(i / N, prof[j][0]), prof[j][1]), N, len(prof) - 1, kisi, arah, 'us')
        pita('perut', [(0, 0), (.05, d * .26), (0, d * .5), (.05, d * .76), (0, d)], [(22, 4), None, None], (-1, -1, 0)); pita('perut', [(0, 0), (0, d)], [None, (11, 1), (3, 1)], (-1, -1, 0))
        pita('batu', [(0, d), (.03, d + .035), (b - .03, d + .035), (b, d)], [(22, 3), None, None], (0, 0, 1)); pita('batu', [(0, d), (b, d)], [None, (11, 1), (3, 1)], (0, 0, 1))
        KM = [-w, w, y0, yp]
        for l, n in enumerate((22, 11, 3)):
            K = [None] * 3; K[l] = (n, 1); dlm('muka', 'muka', lambda i, j: (lambda c: (c[0], c[1] if j == 0 else yp, d))(busur(i / N, b)), N, 1, K, (0, 0, 1), 'xy', KM)
        if w - r - b > .01: lembar('muka', 'muka', r + b, w, y0, yp, d, [(1, 1)] * 3, (0, 0, 1), 'xy', KM)
        dlm('tapak', 'gading', lambda i, j: (r + (w - r) * i, y0, d * j), 1, 1, [(1, 1), None, None], BW)
        def cakram(R, z): return lambda i, j: (r * .80 + R * j * math.cos(i * math.pi / 4), p['puncak'] - .02 + R * j * math.sin(i * math.pi / 4), d + z)
        dlm('sorot', 'emas', cakram(.13, .012), 8, 1, [(8, 1), None, None], (0, 0, 1)); tambah('sorot', 'cahaya', '', cakram(.10, .02), 8, 1, [(8, 1), (5, 1), None], (0, 0, 1))      # lampu sorot bundar di bahu lengkung
        def lurus(nama, uv, prof, kisi, peta='p'): dlm(nama, uv, lambda i, j: (w * i, prof[j][1], d + prof[j][0]), 1, len(prof) - 1, kisi, (0, -.2, 1), peta, [-w, w])
        y2 = yp + .46; cy = lambda f: y2 + (yb - y2) * f
        lurus('lis', 'gading', [(0, yp), (.05, yp + .02), (.05, yp + .07), (.03, yp + .09)], [(1, 3), None, None]); lurus('friz', 'friz', [(.03, yp + .09), (.03, y2)], [(1, 1), None, None], 'xv'); lurus('friz', 'friz', [(0, yp), (.03, y2)], [None, (1, 1), None], 'xv')
        lurus('balok', 'gading', [(.03, y2), (.09, cy(.06)), (.09, cy(.16)), (S * .45, cy(.42)), (S * .50, cy(.50)), (S * .50, cy(.58)), (S * .92, cy(.84)), (S, cy(.88)), (S, yb)], [(1, 8), None, None]); lurus('balok', 'gading', [(.03, y2), (S, yb)], [None, (1, 1), None]); lurus('balok', 'gading', [(0, yp), (S, yb)], [None, None, (1, 1)])
        lurus('sisi', 'gading', [(S, yb), (S, h)], [(1, 1), (1, 1), None])

    def plafon_petak():
        """plafon berpetak: bingkai di sepanjang balok, lalu sel x sel petak dalam (sel ganjil) berisi bintang delapan dan kisi berselang"""
        w, h, sy, yb, n = p['bentang'] / 2, p['tinggi'], p['sayap'], p['tinggi'] - p['dalam'], int(round(p['sel'])); s0, bd = w - sy - .02, .30; s1 = s0 - bd; c = 2 * s1 / n; a = c / 2 - .13; yr = yb + .10; yp = h - .04
        if n % 2 == 0: raise ValueError('jumlah petak harus ganjil')
        if a < .3 or yp - yr < .3: raise ValueError('petak plafon terlalu sempit atau terlalu dangkal')
        def sisi4(nama, uv, prof, kisi, cx=0.0, cz=0.0, peta='p'):
            """bingkai persegi berpusat (cx, cz): prof = [(setengah lebar, tinggi)]; di sumbu modul hanya separuhnya yang dibentuk"""
            tx, tz = cx == 0, cz == 0
            for s in ((1,) if tx else (1, -1)): dlm(nama, uv, lambda i, j, s=s: (cx + s * prof[j][0], prof[j][1], cz + prof[j][0] * (i if tz else 2 * i - 1)), 1, len(prof) - 1, kisi, (-s, -1, 0), peta)
            for s in ((1,) if tz else (1, -1)): dlm(nama, uv, lambda i, j, s=s: (cx + prof[j][0] * (i if tx else 2 * i - 1), prof[j][1], cz + s * prof[j][0]), 1, len(prof) - 1, kisi, (0, -1, -s), peta)
        sisi4('tepi', 'gading', [(w, h - .01), (s0, h - .01)], [(1, 1), (1, 1), None])
        sisi4('bingkai', 'gading', [(s0, h - .01), (s0, yb), (s0 - .05, yb + .04)], [(1, 2), (1, 2), None]); sisi4('gerigi', 'gerigi', [(s0 - .05, yb + .04), (s0 - .23, yb + .04)], [(1, 1), (1, 1), None], peta='uv')
        sisi4('bingkai', 'gading', [(s0 - .23, yb + .04), (s0 - .26, yr), (s1, yr)], [(1, 2), (1, 2), None])
        for s in (0, 1): dlm('sisi_luar', 'gading', lambda i, j, s=s: (s0, yb + (h - yb) * j, s0 * i) if s == 0 else (s0 * i, yb + (h - yb) * j, s0), 1, 1, [(1, 1), (1, 1), None], (1, 0, 0) if s == 0 else (0, 0, 1))      # terlihat di petak tepi yang tidak berlengkung
        for mx in range((n + 1) // 2):
            for mz in range((n + 1) // 2):
                cx, cz = mx * c, mz * c; bintang = (mx + mz) % 2 == 0; q = a - .07; x0, z0 = max(0, cx - q), max(0, cz - q)
                sisi4('rusuk', 'gading', [(c / 2, yr), (a, yr)], [(1, 1), (1, 1), None], cx, cz)
                sisi4('dinding', 'gading_tua', [(a, yr), (a, yr + (yp - yr) * .5), (q, yr + (yp - yr) * .5), (q, yp)], [(1, 3), None, None], cx, cz); sisi4('dinding', 'gading_tua', [(a, yr), (q, yp)], [None, (1, 1), None], cx, cz)
                dlm('panel', 'petak_bintang' if bintang else 'petak_kisi', lambda i, j, x0=x0, z0=z0, x1=cx + q, z1=cz + q: (x0 + (x1 - x0) * i, yp, z0 + (z1 - z0) * j), 1, 1, [(1, 1), (1, 1), None], BW, 'lipat', [cx - q, cx + q, cz - q, cz + q])
                if bintang and mx == mz: bubut('roset', 'gading', [(.0001, yp - .13), (.09, yp - .11), (.15, yp - .05), (.17, yp)], [(2 if mx == 0 else 8, 3), None, None], pusat=(cx, cz), sudut=(0, HP) if mx == 0 else PUTAR, n=2 if mx == 0 else 8, arah=BW)
        dlm('jauh', 'plafon_jauh', lambda i, j: (w * i, yr, w * j), 1, 1, [None, None, (1, 1)], BW, 'lipat', [-w, w, -w, w])

    def lampu_nabawi():
        """lampu gantung perluasan: gelang lebar berukir dengan lentera di bawahnya, piring kerawang, mangkuk tengah, dan rantai ke mahkota. y = 0 di titik gantungnya"""
        R, g, n = p['garis'] / 2, p['gantung'], int(round(p['lengan'])) // 4; yr = -g + .95; ya = yr + 1.55
        if ya > -.6: raise ValueError('batang lampu terlalu pendek')
        bubut('gelang', 'pita_emas', [(R + .05, yr - .17), (R + .05, yr + .17)], [(10, 1), (6, 1), None], n=10, peta='uv')
        bubut('gelang', 'emas', [(R + .05, yr + .17), (R + .08, yr + .20), (R + .02, yr + .24), (R - .04, yr + .20)], [(10, 3), None, None], n=10); bubut('gelang', 'emas', [(R - .04, yr - .20), (R + .02, yr - .24), (R + .08, yr - .20), (R + .05, yr - .17)], [(10, 3), None, None], n=10)
        bubut('gelang', 'emas', [(R - .04, yr + .2), (R - .04, yr - .2)], [(10, 1), (6, 1), None], n=10, arah=(-1, 0, -1)); bubut('gelang', 'emas', [(R + .05, yr + .2), (R + .05, yr - .2)], [None, None, (2, 1)], n=2)
        for a, y in ((BW, yr - .02), ((0, 1, 0), yr)): bubut('piring', 'piring', [(.70, y), (R - .04, y)], [(10, 1), (4, 1), None], n=10, arah=a, peta='xz', kotak=[-R, R, -R, R])
        bubut('mangkuk', 'emas', [(.0001, yr - .52), (.05, yr - .48), (.03, yr - .42), (.30, yr - .34), (.55, yr - .20), (.70, yr - .05), (.74, yr + .03), (.62, yr + .06)], [(6, 7), None, None], n=6); bubut('mangkuk', 'emas', [(.0001, yr - .45), (.55, yr - .20), (.72, yr + .04)], [None, (4, 2), (2, 1)], n=4)
        putar('kaca', 'cahaya', '', [(.60, yr + .05), (.42, yr + .30), (.0001, yr + .42)], [(6, 2), (3, 2), None], n=6, halus=False)
        for k in range(n): q = HP * (k + .5) / n; lentera((R + .01) * math.cos(q), (R + .01) * math.sin(q), yr - .26, .95)
        putar('kaca', 'cahaya', '', [(R + .03, yr - .74), (R + .03, yr - .42)], [None, None, (2, 1)], n=2, halus=False)
        for k in range(2):
            q = HP * (k + .5) / 2; c, s = math.cos(q), math.sin(q)
            for b in (1, -1): dlm('rantai', 'emas', lambda i, j, b=b, c=c, s=s: ((R * (1 - i) + .10 * i) * c - b * s * .016 * (2 * j - 1), yr + .2 + (ya - yr - .2) * i, (R * (1 - i) + .10 * i) * s + b * c * .016 * (2 * j - 1)), 1, 1, [(1, 1), (1, 1), None], (-s * b * .01, b, 0))
        bubut('batang', 'emas', [(.02, yr + .3), (.02, ya - .28), (.10, ya - .20), (.17, ya - .02), (.19, ya + .06), (.10, ya + .14), (.05, ya + .26), (.09, ya + .34), (.03, ya + .42), (.025, -.14), (.13, -.05), (.14, 0)], [(5, 11), None, None], n=5); bubut('batang', 'emas', [(.02, yr + .3), (.17, ya), (.025, ya + .3), (.025, 0)], [None, (3, 3), (1, 3)], n=3)

    def kubah_geser_dalam():
        """sisi dalam kubah geser: bingkai kayu persegi berlubang bundar (y = 0 di langit-langit ruang), pelipit bertingkat, dan cangkang berkelopak. garis = garis
        tengah lubang, puncak = tinggi puncak, lengan = jumlah kelopak (kelipatan empat)"""
        T, R, ya, n = p['bentang'] / 2, p['garis'] / 2, p['puncak'], int(round(p['lengan'])) // 4; KT = [-T, T, -T, T]; KD = (-1, -1, -1); KK = 'kubah_kayu'
        if T - R < .4: raise ValueError('lubang kubah terlalu lebar')
        def tepi(i, j): q = HP * i / 16; c, s = math.cos(q), math.sin(q); m = max(c, s); return (R * c, 0, R * s) if j == 0 else (T * c / m, 0, T * s / m)
        dlm('langit', KK, tepi, 16, 1, [(16, 1), (8, 1), (2, 1)], BW, 'xz', KT)
        lis = [(R, 0), (R + .02, .14), (R - .08, .17), (R - .08, .42), (R - .22, .46), (R - .22, .62), (R - .40, .66)]; bubut('pelipit', 'emas', lis, [(16, 6), None, None], n=16, arah=KD); bubut('pelipit', 'emas', [lis[0], lis[3], lis[6]], [None, (8, 2), (2, 2)], n=8, arah=KD)
        R1, y1 = R - .40, .66
        def garis_kulit(t, o=0.0): return ((R1 - o) * math.cos(t * HP) ** .92 if t < 1 else .0001, y1 + (ya - y1 - o) * math.sin(t * HP))
        def kulit(i, j): q, t = HP * i / 32, j / 10; r, y = garis_kulit(t); return (r * math.cos(q), y + .22 * abs(math.sin(q * 2 * n)) * math.sin(math.pi * min(1, t * 1.15)), r * math.sin(q))
        dlm('cangkang', KK, kulit, 32, 10, [(32, 8), (12, 4), (4, 2)], KD, 'xz', KT, True)
        for k in range(1, n):                                         # rusuk emas di lembah di antara kelopak
            q0 = HP * k / n
            def rusuk(i, j, c=math.cos(q0), s=math.sin(q0)): t = i / 10; r, y = garis_kulit(t, .03); l = (j - 1) * .08 * (1 - .7 * t); return (r * c - l * s, y - (.05 if j == 1 else 0), r * s + l * c)
            dlm('rusuk', 'emas', rusuk, 10, 2, [(8, 2), None, None], BW)
        bubut('medali', 'emas', [(.0001, ya - .52), (.10, ya - .46), (.06, ya - .36), (.42, ya - .24), (.62, ya - .10), (.80, ya - .06)], [(8, 5), (4, 2), None], n=8, arah=BW)

    def kisi_kamar():
        """satu petak pagar kamar makam dilihat dari luar, mengisi bukaan lengkung di antara dua tiang: alas marmer, kisi logam, papan kosong, dan kisi lengkung di
        atasnya berbingkai ubin biru. +z ke luar; cermin di x saja. garis = tinggi kisi bawah, pilar 1 = sisi selatan (kuningan), 0 = sisi lain (hijau)"""
        hw, ys, naik, y1 = p['bentang'] / 2 - p['kaki'], p['awal'], p['puncak'] - p['awal'], p['garis']; y3, bt = y1 + .95, .34; f = lancip(hw, naik, ys, hw); Z = (0, 0, 1); KS = 'kisi_kuningan' if p['pilar'] else 'kisi_hijau'
        f2 = lambda t, q=0.0: lancip(hw - bt + q, naik - bt + q, ys, hw)(t)
        if y3 > ys - .3: raise ValueError('kisi bawah terlalu tinggi')
        lis = [(.22, 0), (.22, .34), (.18, .40), (.06, .42)]; dlm('alas', 'marmer_muda', lambda i, j: (hw * i, lis[j][1], lis[j][0]), 1, 3, [(1, 3), (1, 3), (1, 1)], (0, .2, 1))
        lembar('kisi', KS, 0, hw, .42, y1, .06, [(1, 1)] * 3, Z, 'xy', [-hw, hw, .42, y1])
        for x in (hw / 3, hw - .06): batang('tegak', 'emas', (x, .42), (x, y1), .05, .06, [(1, 2), (1, 2), None])
        for y in (.48, .42 + (y1 - .42) * .5, y1 - .05): batang('datar', 'emas', (0, y), (hw, y), .045, .065, [(1, 2), None, None])
        lembar('papan', 'papan_hijau', 0, hw - .06, y1 + .08, y3 - .10, .13, [(1, 1)] * 3, Z, 'xy', [-hw + .06, hw - .06, y1 + .08, y3 - .10]); lembar('dasar', 'krem', 0, hw, y1, y3, .05, [(1, 1)] * 3)
        for y in (y1 + .06, y3 - .08): batang('bingkai', 'emas', (0, y), (hw - .04, y), .045, .12, [(1, 2), (1, 2), None])
        batang('bingkai', 'emas', (hw - .05, y1 + .04), (hw - .05, y3 - .06), .045, .12, [(1, 2), None, None])
        # kisi lengkung dan ubin di sekelilingnya
        KA = [-hw, hw, y3, p['puncak']]; L3 = [(1, 12), (1, 6), (1, 3)]
        lembar('kisi_atas', 'kisi_emas', 0, hw - bt, y3, ys, .03, [(1, 1)] * 3, Z, 'xy', KA); dlm('kisi_atas', 'kisi_emas', lambda i, j: (f2(j / 12)[0] * i, f2(j / 12)[1], .03), 1, 12, L3, Z, 'xy', KA)
        dlm('ubin', 'ubin_biru', lambda i, j: (hw - bt + bt * i, y3 + (ys - y3) * j, .02), 1, 1, [(1, 1)] * 3, Z, 'uv'); dlm('ubin', 'ubin_biru', lambda i, j: (*(f if i else f2)(j / 12), .02), 1, 12, L3, Z, 'uv')
        batang('bingkai', 'emas', (hw - bt, y3), (hw - bt, ys), .04, .03, [(1, 2), (1, 2), None]); dlm('bingkai', 'emas', lambda i, j: (*f2(i / 12, (j - 1) * .04), .03 + (.048 if j == 1 else 0)), 12, 2, [(12, 2), (6, 2), None], Z)

    def daun_emas(cx, e, y, t, z0, z1):
        """satu daun mahkota tegak selebar 2e dan setinggi t, dua muka"""
        q = [(e * .95, 0), (e * .5, .35), (e * .85, .62), (.0, 1)]
        for z, s in ((z1, 1), (z0, -1)): dlm('mahkota', 'emas', lambda i, j, z=z: (cx + q[j][0] * (i - 1), y + t * q[j][1], z), 2, 3, [(2, 3), None, None], (0, 0, s))

    def mihrab_nabawi():
        """mihrab marmer berbelang hitam putih: ceruk berlapis kelopak dan mosaik, tudung zigzag, batu pancar di sekeliling lengkung, bingkai emas. +z ke jamaah, z = 0 di
        belakang; cermin di x saja. pilar 1 = berdiri sendiri (sisi, punggung, dan mahkota emas), 0 = menempel dinding. tebal = tebal badannya"""
        W, H, rn, ys, D, fz = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['dalam'], p['tebal']; naik = p['puncak'] - ys; f = lancip(rn, naik, ys, W); Z = (0, 0, 1); DP = (-.4, 0, 1); bk = .26; sb = .52; S3 = [(1, 1)] * 3
        if D > fz - .04: raise ValueError('ceruk mihrab menembus punggungnya')
        if rn + sb > W - bk or p['puncak'] + sb * 1.25 > H - bk: raise ValueError('batu pancar menabrak bingkai')
        for uv, a, b in (('kelopak', 0, ys * .52), ('mozaik', ys * .52, ys - .26), ('pita_emas', ys - .26, ys)): dlm('ceruk', uv, lambda i, j, a=a, b=b: (rn * math.cos(HP * i / 10), a + (b - a) * j, fz - D * math.sin(HP * i / 10)), 10, 1, [(10, 1), (5, 1), (2, 1)], DP, 'uv')
        dlm('tudung', 'zigzag', lambda i, j: (lambda c, q: (max(.0005, c[0]) * math.cos(q), c[1], fz - max(.0005, D * c[0] / rn) * math.sin(q)))(f(j / 8), HP * i / 8), 8, 8, [(8, 8), (4, 4), (2, 2)], (-.3, -.6, 1), 'uv', None, True)
        dlm('pancar', 'sinar', lambda i, j: (*f(i / 16, sb * j), fz + .015), 16, 1, [(16, 1), (8, 1), (4, 1)], Z, 'us'); KM = [-W, W, ys, H]
        for l, m in enumerate((16, 8, 4)): K = [None] * 3; K[l] = (m, 1); dlm('muka', 'arabes', lambda i, j: (lambda c: (c[0], c[1] if j == 0 else H - bk, fz))(f(i / 16, sb)), 16, 1, K, Z, 'xy', KM)
        lembar('muka', 'arabes', rn + sb, W - bk, ys, H - bk, fz, S3, Z, 'xy', KM); lembar('sisi_bawah', 'marmer', rn, W, 0, ys - .22, fz, S3, Z, 'uv'); lembar('pita', 'pita_emas', rn, W, ys - .22, ys, fz + .012, S3, Z, 'uv')
        # bingkai emas di sekeliling bidang atas, dan tiang kecil di kedua sisi ceruk
        br = [(0, fz), (.02, fz + .05), (bk - .04, fz + .05), (bk, fz)]
        for m, uv in enumerate(('emas', 'pita_emas', 'emas')):
            q = br[m:m + 2]; K = S3 if m == 1 else [(1, 1), None, None]
            dlm('bingkai', uv, lambda i, j, q=q: (W - bk + q[j][0], ys + (H - bk + q[j][0] - ys) * i, q[j][1]), 1, 1, K, Z, 'uv'); dlm('bingkai', uv, lambda i, j, q=q: ((W - bk + q[j][0]) * i, H - bk + q[j][0], q[j][1]), 1, 1, K, Z, 'uv')
        tg = ys - .22; bubut('tiang', 'marmer_muda', [(.075, 0), (.10, .03), (.10, .12), (.07, .20), (.06, .28), (.055, tg - .30), (.075, tg - .26), (.06, tg - .22), (.11, tg - .04), (.11, tg)], [(8, 9), (5, 9), None], pusat=(rn + .13, fz + .10), sudut=PUTAR, n=8)
        dlm('samping', 'arabes', lambda i, j: (W, H * j, fz * i), 1, 1, S3, (1, 0, 0), 'uv')
        if p['pilar'] < .5: dlm('atas', 'emas', lambda i, j: (W * i, H, fz * j), 1, 1, S3, (0, 1, 0)); return
        lembar('punggung', 'marmer', 0, W, 0, H, 0, S3, (0, 0, -1), 'uv'); lembar('punggung', 'papan_hijau', 0, W * .62, H * .62, H * .80, -.02, [(1, 1), (1, 1), None], (0, 0, -1), 'xy', [-W * .62, W * .62, H * .62, H * .80])
        tp = [(0, H), (.10, H + .06), (.10, H + .16), (.02, H + .20)]
        for s, a in enumerate(((0, .1, 1), (1, .1, 0), (0, .1, -1))): dlm('pelipit', 'emas', lambda i, j, s=s: (lambda o, y: ((0, y, fz + o), (W + o, y, fz + o), (W + o, y, -o), (0, y, -o))[s + i])(*tp[j]), 1, 3, [(1, 3), (1, 3), None], a)
        dlm('atas', 'marmer_muda', lambda i, j: (W * i, H + .19, fz * j), 1, 1, S3, (0, 1, 0))
        for k in range(7): daun_emas(W * (2 * k + 1) / 14, W / 14, H + .19, .20 + .16 * (1 - k / 7) ** 2, fz + .005, fz + .03)

    def mimbar_nabawi():
        """mimbar marmer berlapis emas: tiga anak tangga di luar pintu dan sembilan di dalam, sisi berkerawang, atap kerucut hijau di atas empat tiang berusuk. +z ke pintu; cermin
        di x saja. bentang = lebar, tinggi = tinggi panggung, garis = panjang sampai pintu, awal = tinggi tiang atap, puncak = tinggi seluruhnya, pelipit = tinggi gapura pintu"""
        W, Hp, L, ha, ya, hg = p['bentang'] / 2, p['tinggi'], p['garis'], p['awal'], p['puncak'], p['pelipit']; pj = 1.0; XO = W + .09; Z = (0, 0, 1); r = Hp / 12; h3 = 3 * r; EM = 'emas'; MM = 'marmer_muda'; PP = 'papan_putih'; S2 = [(1, 1), (1, 1), None]; S3 = [(1, 1)] * 3
        if hg < h3 + 2.3: raise ValueError('gapura pintu mimbar terlalu rendah')
        def balok(uv, x1, y0, y1, z0, z1, K=S3, x0=0.0):
            for s, z in ((1, z1), (-1, z0)): lembar('balok', uv, x0, x1, y0, y1, z, K, (0, 0, s))
            dlm('balok', uv, lambda i, j: (x1, y0 + (y1 - y0) * j, z0 + (z1 - z0) * i), 1, 1, K, (1, 0, 0))
            for s, y in ((1, y1), (-1, y0)): dlm('balok', uv, lambda i, j, y=y: (x0 + (x1 - x0) * i, y, z0 + (z1 - z0) * j), 1, 1, K if s > 0 else [(1, 1), None, None], (0, s, 0))
        tangga = [(0, Hp), (pj, Hp)]
        for i in range(9): z = pj + (L - pj) * (i + 1) / 9; yy = Hp - r * (i + 1); tangga += [(tangga[-1][0], yy), (z, yy)]
        dlm('tangga', MM, lambda i, j: (W * i, tangga[j][1], tangga[j][0]), 1, len(tangga) - 1, [(1, len(tangga) - 1), None, None], (0, 1, 1)); dlm('tangga', MM, lambda i, j: (W * i, (Hp, Hp, h3)[j], (0, pj, L)[j]), 1, 2, [None, (1, 2), None], (0, 1, 1))
        for i in range(3): balok(MM, XO + .16, 0, h3 - r * i, L + .30 + .27 * (i - 1) if i else L, L + .30 + .27 * i, S2)
        # sisi: kerawang emas dari lantai sampai pegangan
        rel = lambda z: Hp + .80 if z <= pj else h3 + .80 + (Hp - h3) * (L - z) / (L - pj); zs = [0, pj, L]
        dlm('sisi', 'sisi_mimbar', lambda i, j: (XO, rel(zs[i]) * j, zs[i]), 2, 1, [(2, 1)] * 3, (1, 0, 0), 'zy', [0, L, 0, Hp + .80]); dlm('sisi', 'marmer', lambda i, j: (W, rel(zs[i]) * j, zs[i]), 2, 1, [(2, 1), (2, 1), None], (-1, 0, 0))
        gg = [(-.03, 0), (-.03, .05), (.03, .09), (.08, .09), (.12, .05), (.12, 0)]; dlm('rel', EM, lambda i, j: (W + gg[j][0], rel(zs[i]) + gg[j][1], zs[i]), 2, 5, [(2, 5), (2, 5), None], (0, 1, 0))
        lembar('belakang', 'sisi_mimbar', 0, XO, 0, Hp + .8, 0, S3, (0, 0, -1), 'xy', [-XO, XO, 0, Hp + .8])
        # gapura pintu: dua pilar, daun pintu kayu di bawah lengkung lancip, papan hijau, dan mahkota
        xg, bp = XO + .16, .60; yq = hg - .62; f = lancip(bp, .55, yq - .75, bp); balok(MM, xg, h3 - .02, yq, L, L + .30, S3, bp + .06)
        for z, s in ((L + .16, 1), (L + .13, -1)): lembar('pintu', 'pintu', 0, bp + .06, h3, yq, z, S3 if s > 0 else S2, (0, 0, s), 'xy', [-bp - .06, bp + .06, h3, yq])
        dlm('lengkung', EM, lambda i, j: (lambda c: (c[0], c[1] if j == 0 else yq, L + .27))(f(i / 10)), 10, 1, [(10, 1), (5, 1), None], Z)
        for x in (bp + .07, xg - .02): bubut('sudut', EM, [(.035, h3), (.035, yq)], [(6, 1), None, None], pusat=(x, L + .30), sudut=PUTAR, n=6)
        balok(EM, xg + .05, yq, yq + .08, L - .04, L + .35); balok('papan_mimbar', xg, yq + .08, hg - .24, L, L + .31); balok(EM, xg + .07, hg - .24, hg - .14, L - .06, L + .37)
        for k in range(5): daun_emas(xg * (2 * k + 1) / 10, xg / 10, hg - .14, .20 + .14 * (1 - k / 5), L + .31, L + .33)
        # panggung: empat tiang marmer berusuk, lengkung runcing, pelipit emas, atap bersisi delapan lalu kerucut beralur
        y9 = Hp + .80; yt = y9 + ha; prof = [(.095, 0), (.095, .05), (.07, .09), (.062, ha - .62), (.075, ha - .59), (.062, ha - .56), (.10, ha - .42), (.10, ha - .38)]
        for z in (.09, pj - .09):
            def kolom(i, j, z=z): a = 2 * math.pi * i / 24; rr = prof[j][0] * (1 - .12 * abs(math.sin(4 * a)) * (2 <= j <= 3)); return (W + .03 + rr * math.cos(a), y9 + prof[j][1], z + rr * math.sin(a))
            dlm('tiang', MM, kolom, 24, 7, [(16, 7), (6, 7), (3, 1)], ('r', W + .03, z)); bubut('kapital', EM, [(.07, y9 + ha - .57), (.12, y9 + ha - .40), (.12, y9 + ha - .36)], [(8, 2), None, None], pusat=(W + .03, z), sudut=PUTAR, n=8)
        fa = lancip(W - .06, .34, yt - .38, W + .03); fb = lancip(pj / 2 - .14, .30, yt - .38, pj / 2)
        for z, s in ((pj + .02, 1), (-.02, -1)): dlm('gapura', PP, lambda i, j, z=z: (lambda c: (c[0], c[1] if j == 0 else yt, z))(fa(i / 10)), 10, 1, [(10, 1), (5, 1), (3, 1)], (0, 0, s)); lembar('gapura', PP, W - .06, W + .12, yt - .38, yt, z, S2, (0, 0, s))
        for s in (1, -1): dlm('gapura', PP, lambda i, j, s=s: (lambda c: (W + .12, c[1] if j == 0 else yt, pj / 2 + s * c[0]))(fb(i / 8)), 8, 1, [(8, 1), (4, 1), None], (1, 0, 0)); dlm('gapura', PP, lambda i, j, s=s: (W + .12, yt - .38 * (1 - j), pj / 2 + s * (pj / 2 - .14 + .16 * i)), 1, 1, S2, (1, 0, 0))
        balok(EM, W + .20, yt, yt + .10, -.10, pj + .10); balok(PP, W + .15, yt + .10, yt + .30, -.05, pj + .05); balok(EM, W + .21, yt + .30, yt + .36, -.11, pj + .11)
        for k in range(4): daun_emas((W + .19) * (2 * k + 1) / 8, (W + .19) / 8, yt + .36, .16, pj + .06, pj + .08)
        SB = (-HP, HP); c0 = (0, pj / 2); y5 = yt + .36; y6 = y5 + (ya - y5) * .34
        if ya - y5 < 1.4: raise ValueError('atap kerucut mimbar terlalu pendek')
        bubut('atap', PP, [(.74, y5), (.56, y5 + .22), (.50, y6)], [(4, 2), (4, 2), (4, 1)], pusat=c0, sudut=SB, n=4); bubut('atap', EM, [(.50, y6), (.57, y6 + .04), (.55, y6 + .12), (.47, y6 + .13)], [(12, 3), None, None], pusat=c0, sudut=SB, n=12)
        def kerucut(i, j): a = -HP + math.pi * i / 32; t = j / 4; rr = (.46 * (1 - t) ** 1.12 + .025) * (1 - .10 * abs(math.sin(a * 8)) * (1 - t)); return (rr * math.cos(a), y6 + .12 + (ya - .35 - y6 - .12) * t, pj / 2 + rr * math.sin(a))
        dlm('kerucut', 'hijau_tua', kerucut, 32, 4, [(32, 4), (12, 3), (4, 1)], ('r', 0, pj / 2)); bubut('mustaka', EM, [(.03, ya - .40), (.09, ya - .30), (.03, ya - .22), (.06, ya - .14), (.02, ya - .08), (.0001, ya)], [(4, 5), (3, 5), None], pusat=c0, sudut=SB, n=4)

    def mukabbariyah():
        """panggung muazin: lantai marmer di atas empat tiang bersisi delapan, pagar marmer berpanel, dan rel emas. bentang x garis = tapaknya, tinggi = lantainya, pelipit = tinggi pagarnya"""
        X, Zp, H, hp, k = p['bentang'] / 2, p['garis'] / 2, p['tinggi'], p['pelipit'], p['kaki']; MM = 'marmer_muda'; c0 = (X - .30, Zp - .30); ya = H + hp + .08
        bubut('tiang', MM, [(k + .10, 0), (k + .10, .18), (k + .02, .26), (k, .34), (k, H - .46), (k + .03, H - .42), (k + .02, H - .36), (k + .16, H - .16), (k + .16, H - .10)], [(8, 8), (8, 8), None], pusat=c0, sudut=PUTAR, n=8); bubut('tiang', MM, [(k, 0), (k, H)], [None, None, (4, 1)], pusat=c0, sudut=PUTAR, n=4)
        bubut('gelang', 'emas', [(k + .02, H - .44), (k + .06, H - .40), (k + .02, H - .36)], [(8, 2), None, None], pusat=c0, sudut=PUTAR, n=8)
        def tepi(nama, uv, prof, K, peta='p', s=1):
            dlm(nama, uv, lambda i, j: (X + prof[j][0], prof[j][1], (Zp + prof[j][0]) * i), 1, len(prof) - 1, K, (s, .05, 0), peta); dlm(nama, uv, lambda i, j: ((X + prof[j][0]) * i, prof[j][1], Zp + prof[j][0]), 1, len(prof) - 1, K, (0, .05, s), peta)
        tepi('lis', MM, [(-.12, H - .10), (.02, H - .04), (.06, H + .06), (.06, H + .14), (0, H + .18)], [(1, 4), (1, 4), None]); tepi('pagar', 'panel_marmer', [(0, H + .18), (0, H + hp)], [(1, 1), (1, 1), None], 'uv'); tepi('pagar', MM, [(0, H - .1), (0, ya)], [None, None, (1, 1)])
        tepi('atas', MM, [(0, H + hp), (.04, H + hp + .02), (.04, ya), (-.10, ya)], [(1, 3), (1, 3), None]); tepi('dalam', MM, [(-.10, H), (-.10, ya)], [(1, 1), None, None], s=-1)
        dlm('bawah', MM, lambda i, j: ((X - .12) * i, H - .10, (Zp - .12) * j), 1, 1, [(1, 1)] * 3, BW); dlm('lantai', MM, lambda i, j: (X * i, H + .02, Zp * j), 1, 1, [(1, 1)] * 3, (0, 1, 0))
        for x in [X * (2 * i + 1) / 6 for i in range(3)] + [X - .05]: bubut('tonggak', 'emas', [(.02, ya), (.02, ya + .38), (.045, ya + .42), (.0001, ya + .49)], [(5, 3), None, None], pusat=(x, Zp - .05), sudut=PUTAR, n=5)
        tepi('rel', 'emas', [(-.07, ya + .34), (-.03, ya + .32), (-.03, ya + .38), (-.07, ya + .39)], [(1, 3), (1, 3), None])

    def lampu_utsmani():
        """lampu gantung bagian Utsmani: tabung kaca berbingkai emas, mangkuk porselen, dan delapan lengan bervas kaca. y = 0 di titik gantungnya"""
        R, g, n = p['garis'] / 2, p['gantung'], int(round(p['lengan'])) // 4; y0 = -g + .35; EM = 'emas'
        if g < 1.9: raise ValueError('lampu terlalu pendek')
        putar('kaca', 'cahaya', '', [(.13, y0 + .12), (.17, y0 + .30), (.15, y0 + .75)], [(4, 2), (3, 1), (1, 1)], n=4, halus=False)
        bubut('mangkuk', 'porselen', [(.03, y0 - .20), (.12, y0 - .16), (.22, y0 - .04), (.25, y0 + .06)], [(5, 3), (3, 1), None], n=5, peta='uv')
        bubut('bingkai', EM, [(.25, y0 + .06), (.28, y0 + .08), (.27, y0 + .13), (.14, y0 + .15)], [(5, 3), (3, 1), None], n=5); bubut('bingkai', EM, [(.15, y0 + .74), (.21, y0 + .77), (.21, y0 + .82), (.13, y0 + .92), (.05, y0 + 1.0), (.03, y0 + 1.12), (.06, y0 + 1.17), (.015, y0 + 1.24), (.015, -.12), (.10, -.04), (.11, 0)], [(5, 10), None, None], n=5); bubut('bingkai', EM, [(.20, y0 + .76), (.05, y0 + 1.0), (.015, 0)], [None, (3, 2), (1, 2)], n=3)
        bubut('ujung', EM, [(.0001, y0 - .35), (.045, y0 - .30), (.02, y0 - .24), (.05, y0 - .20)], [(4, 3), None, None], n=4)
        for k in range(n):
            q = HP * (k + .5) / n; c, s = math.cos(q), math.sin(q)
            for b in (1, -1): dlm('lengan', EM, lambda i, j, b=b, c=c, s=s: (lambda t, rr: (rr * c, y0 + .08 + .10 * math.sin(t * math.pi * 1.5) + .30 * t * t + .022 * (2 * j - 1), rr * s))(i / 6, .20 + (R - .20) * i / 6), 6, 1, [(6, 1), (2, 1), None], (-s * b, 0, c * b))
            lentera(R * c, R * s, y0 + .26, .52)

    def dinding_kiblat():
        """satu petak lapis dinding kiblat: panel marmer dan ubin, pita merah dan hijau berbingkai emas (tempat kaligrafi, sengaja kosong), ubin biru berjendela
        bundar, dan pilaster di tepi petak. +z ke jamaah; cermin di x saja"""
        w, H, ys = p['bentang'] / 2, p['tinggi'], p['awal']; Z = (0, 0, 1); xp = w - p['kaki']; S3 = [(1, 1)] * 3; S2 = [(1, 1), (1, 1), None]
        for uv, a, b, z in (('panel_kiblat', .25, 2.15, .05), ('pita_medali', 2.25, 2.85, .06), ('pita_hijau', 2.93, 3.45, .06), ('pita_merah', 3.53, 4.45, .06), ('pita_hijau', 4.53, 5.05, .06)): lembar('pita', uv, 0, w, a, b, z, S3, Z, 'xy', [-w, w, a, b])
        lembar('dasar', 'marmer_muda', 0, w, 0, 5.1, .02, S3); alas = [(.14, 0), (.14, .18), (.08, .25)]; dlm('alas', 'marmer_muda', lambda i, j: (w * i, alas[j][1], alas[j][0]), 1, 2, [(1, 2), (1, 2), None], (0, .1, 1))
        for y in (2.20, 2.89, 3.49, 4.49, 5.09): batang('lis', 'emas', (0, y), (w, y), .04, .06, [(1, 2), (1, 2), None])
        lembar('ubin', 'ubin_biru', 0, w, 5.1, H, .02, S3, Z, 'xy', [-w, w, 5.1, H]); R = .62; yc = 6.85
        def cakram(r0, r1, z): return lambda i, j: ((r0 + (r1 - r0) * j) * math.cos(math.pi * (i / 12 - .5)), yc + (r0 + (r1 - r0) * j) * math.sin(math.pi * (i / 12 - .5)), z)
        dlm('jendela', 'jendela_bundar', cakram(0, R, .05), 12, 1, [(12, 1), (8, 1), (4, 1)], Z, 'xy', [-R, R, yc - R, yc + R]); dlm('jendela', 'krem', cakram(R, R + .12, .08), 12, 1, [(12, 1), (8, 1), None], Z)
        lembar('pilaster', 'krem', xp, w, 0, ys - .5, .26, S3); dlm('pilaster', 'krem', lambda i, j: (xp, (ys - .5) * j, .26 * i), 1, 1, S2, (-1, 0, 0))
        kp = [(0, ys - .5), (.05, ys - .46), (.02, ys - .38), (.10, ys - .12), (.12, ys - .08), (.12, ys)]
        dlm('kapital', 'emas', lambda i, j: (xp - kp[j][0] + (w - xp + kp[j][0]) * i, kp[j][1], .26 + kp[j][0]), 1, 5, [(1, 5), (1, 5), None], Z); dlm('kapital', 'emas', lambda i, j: (xp - kp[j][0], kp[j][1], (.26 + kp[j][0]) * i), 1, 5, [(1, 5), None, None], (-1, 0, 0))
        lembar('atas', 'krem', xp - .05, w, ys, H, .30, S3); dlm('atas', 'krem', lambda i, j: (xp - .05, ys + (H - ys) * j, .30 * i), 1, 1, S2, (-1, 0, 0))

    def dakka():
        """pelataran rendah berpagar (Dakkat al-Aghawat): lantai marmer setinggi `tinggi`, tonggak marmer, pagar kuningan. bentang x garis = tapaknya, sel = jumlah petak pagar"""
        X, Zp, H, hp, n = p['bentang'] / 2, p['garis'] / 2, p['tinggi'], p['pelipit'], int(round(p['sel'])); MM = 'marmer_muda'; EM = 'emas'; L1 = [(1, 1), None, None]
        def muka(nama, uv, x, z, y0, y1, K, peta='p'): dlm(nama, uv, lambda i, j: (x, y0 + (y1 - y0) * j, z * i), 1, 1, K, (1, 0, 0), peta); dlm(nama, uv, lambda i, j: (x * i, y0 + (y1 - y0) * j, z), 1, 1, K, (0, 0, 1), peta)
        muka('kaki', MM, X + .06, Zp + .06, 0, .10, L1); muka('kaki', 'marmer', X, Zp, .10, H - .08, L1, 'uv'); muka('kaki', MM, X + .04, Zp + .04, H - .08, H, L1); muka('kaki', MM, X + .04, Zp + .04, 0, H, [None, (1, 1), (1, 1)])
        dlm('lantai', 'karpet', lambda i, j: ((X - .30) * i, H + .012, (Zp - .30) * j), 1, 1, [(1, 1)] * 3, (0, 1, 0)); dlm('lantai', MM, lambda i, j: ((X + .04) * i, H, (Zp + .04) * j), 1, 1, [(1, 1)] * 3, (0, 1, 0))
        xr, zr = X - .10, Zp - .10; ya = H + hp
        for x, z in [(xr * m / n, zr) for m in range(n % 2, n + 1, 2)] + [(xr, 0.0)]:
            su = (-HP, HP) if x == 0 else (0, math.pi) if z == 0 else PUTAR; m = 4 if su == PUTAR else 2
            bubut('tonggak', MM, [(.085, H), (.085, ya - .06), (.11, ya - .02), (.11, ya + .04), (.05, ya + .08), (.085, ya + .15), (.05, ya + .23), (.0001, ya + .27)], [(2 * m, 7), None, None], pusat=(x, z), sudut=su, n=2 * m); bubut('tonggak', MM, [(.09, H), (.09, ya + .1), (.0001, ya + .25)], [None, (m, 2), None], pusat=(x, z), sudut=su, n=m)
        for y in (H + .10, ya - .08):
            for s in (1, -1): dlm('rel', EM, lambda i, j, y=y, s=s: (xr * i, y + .03 * (j - 1), zr + s * (.028 if j == 1 else .004)), 1, 2, [(1, 2), (1, 2), None], (0, 0, s)); dlm('rel', EM, lambda i, j, y=y, s=s: (xr + s * (.028 if j == 1 else .004), y + .03 * (j - 1), zr * i), 1, 2, [(1, 2), (1, 2), None], (s, 0, 0))
        t = hp - .22; q = [(.010, H + .12), (.035, H + .12 + t * .28), (.012, H + .12 + t * .5), (.035, H + .12 + t * .72), (.010, ya - .10)]; tipis = [q[0], (.03, H + .12 + t * .5), q[4]]
        for tot, sx in ((xr, True), (zr, False)):                    # jeruji kuningan bubut, dua muka
            for i in range(int(tot / .22)):
                u = tot * (i + .5) / int(tot / .22)
                for s in (1, -1):
                    for pr, K in ((q, [(2, 4), None, None]), (tipis, [None, (1, 2) if i % 2 == 0 else None, None])): dlm('jeruji', EM, lambda a, b, u=u, s=s, pr=pr: (lambda h, v: (h, pr[b][1], zr + v) if sx else (xr + v, pr[b][1], h))(u + pr[b][0] * (a - 1), s * (.02 if a == 1 else 0)), 2, len(pr) - 1, K, (0, 0, s) if sx else (s, 0, 0))

    def balok_lentera():
        """balok tarik kuningan di antara dua kapital bagian Utsmani, dengan satu lentera di tengahnya. awal = tinggi balok, gantung = panjang rantai lentera"""
        w, y, g = p['bentang'] / 2 - p['kaki'], p['awal'], p['gantung']; pr = [(0, y - .09), (.05, y - .09), (.07, y - .06), (.07, y + .06), (.05, y + .09), (0, y + .09)]
        dlm('balok', 'emas', lambda i, j: (w * i, pr[j][1], pr[j][0]), 1, 5, [(1, 5), None, None], (0, 0, 1)); dlm('balok', 'emas', lambda i, j: (w * i, (y - .09, y - .09, y + .09, y + .09)[j], (0, .06, .06, 0)[j]), 1, 3, [None, (1, 3), None], (0, 0, 1)); lembar('balok', 'emas', 0, w, y - .09, y + .09, .06, [None, None, (1, 1)])
        bubut('rantai', 'emas', [(.012, y - g), (.012, y - .09)], [(1, 1), None, None], n=1); lentera(0, 0, y - g, 1.15, True)

    JENIS = (lengkungan, plafon, lampu, kapital, kubah, sekat, tiang_batu, lengkung_polos, kubah_pendentif, kubah_luar, mihrab, mimbar, lampu_cincin, mahkota, tenda,
             tiang_nabawi, lengkung_belang, plafon_petak, lampu_nabawi, kubah_geser_dalam, kisi_kamar, mihrab_nabawi, mimbar_nabawi, mukabbariyah, lampu_utsmani, dinding_kiblat, dakka, balok_lentera); j = int(round(p['jenis']))
    if not 1 <= j <= len(JENIS): raise ValueError('jenis tidak dikenal: %s' % j)
    JENIS[j - 1]()
    return surf, json.dumps({'param': p, 'lod': lod}, separators=(',', ':'))


try: permukaan, data = bangun({n: float(globals()[n]) for n in NAMA})
except KeyError: pass                                           # diimpor sebagai modul, bukan di dalam Grasshopper

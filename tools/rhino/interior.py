#! python3
# Modul interior Masjidil Haram sebagai permukaan NURBS (RhinoCommon, Rhino 9, Python 3): lengkungan di antara tiang ruang salat
# (`riwaq`), lengkung besar lorong gerbang dengan pilarnya (`lorong`), kapital di awal lengkung (`kapital`), plafon berpanel
# bertingkat (`plafon`), lampu gantung (`lampu`), sisi dalam kubah sayap Raja Fahd (`kubah`), dan sekat area shalat pria dan wanita (`sekat`,
# dirakit ke nabawi.glb oleh build_tahap6_nabawi.py).
#
# Berkas ini adalah isi komponen Python 3 di interior.gh; jalankan_interior.py yang memasangnya. Masukannya slider (interior.json):
#   jenis    1 lengkungan, 2 plafon, 3 lampu gantung, 4 kapital, 5 sisi dalam kubah (bentang = sisi bukaan persegi, sayap = selisih setengah
#            sisi dan jari-jari tambur, dalam, sel, tingkat = tinggi, jumlah ceruk per seperempat, dan baris muqarnas peralihannya, awal = tinggi tambur, puncak = tinggi puncak, lengan = jumlah jendela),
#            6 sekat (bentang = lebar, tinggi = tinggi tiang, puncak = tinggi rel di tengah, kaki = setengah tebal tiang, awal = tinggi papan bawah,
#            sayap = setengah panjang kaki, sel dan tingkat = jumlah petak kisi mendatar per setengah sekat dan tegak),
#            7 sampai 15 Masjid Quba: tiang granit, lengkung plester, petak berkubah, kubah luar, mihrab, mimbar, lampu cincin, mahkota dinding,
#            tenda halaman; 16 sampai 28 Masjid Nabawi: tiang, lengkung belang, plafon berpetak, lampu gelang, sisi dalam kubah geser, kisi kamar
#            makam, mihrab, mimbar, mukabbariyah, lampu Utsmani, dinding kiblat, Dakkat al-Aghawat, balok lentera;
#            29 tiang ruang salat Masjidil Haram, 30 sampai 38 Mas'a: dinding berjendela, pilar, plafon, lampu gantung, rangka lampu hijau, batu
#            bukit, gelang di atas Safa, dinding pintu di belakang Marwah, balok sisi barat; 39 kurungan Maqam Ibrahim, 40 lentera dan 41 gerbang Hijir Ismail
#            (dirakit build_tahap1.py), 42 sampai 45 serambi Utsmani di tepi Mataf: dinding lengkung batu pasir, kubahnya, tiang marmer, pilar batu
#            (dirakit build_tahap2.py), 46 sampai 56 lift, tangga dan eskalator Masjidil Haram: anak tangga, badan dan ujung eskalator, anak tangga marmer, pagar,
#            tiang ujung, muka pintu lift, daun pintu, dinding poros, mahkota, kabin (dirakit build_vertikal_haram.py), 57 sampai 59 atap Masjidil Haram (73 sampai 75 deret wudu, kereta listrik, dan kursi salat, di berkas yang sama):
#            penaungan, kereta golf, loket (dirakit build_atap_haram.py), 60 dinding lorong lantai Mataf (dirakit build_lantai_mataf.py),
#            61 sampai 65 Perluasan Raja Abdullah: pilar, lampu segi delapan, dinding halaman, atap kaca geser, medali lantai (dirakit build_abdullah.py), 66 badan di atas kapital dan 67 balok plafon (dirakit build_interior_haram.py), 68 pintu bernomor sayap Raja Fahd dan 69 kanopinya (dirakit build_tahap2.py); arti ukurannya ditulis di fungsi masing-masing
#   bentang  jarak antar-as tiang (lengkungan, plafon)      tinggi   tinggi plafon dari lantai
#   tebal    tebal dinding lengkungan                      kaki     setengah lebar kaki lengkung (dengan pilar: setengah lebar pilar);
#                                                                   kapital: jari-jari tiang di tempat kapital
#   awal     tinggi awal lengkung                          puncak   tinggi puncak lengkung (sisi dalam)
#   batu     lebar batu lengkung                           pelipit  tinggi awal pelipit di atas lengkung
#   sayap    setengah lebar balok plafon (kapital: setengah papan atas)        dalam   kedalaman panel plafon (kapital: tingginya)
#   pilar    1 = lengkungan berdiri sendiri dengan dua pilar; 0 = bertumpu pada tiang yang sudah ada
#   sel      jumlah ceruk kubah per seperempat lingkaran    tingkat  jumlah baris ceruk kubah
#   garis    garis tengah cincin lampu                     gantung  panjang lampu dari plafon          lengan  jumlah bola lampu
# Keluaran: `permukaan` (NURBS untuk dilihat) dan `data` (titik kisi tiga tingkat detail, dibaca tools/blender/build_interior_haram.py).
#
# Sumbu permainan: +X sepanjang lengkungan, +Y atas, +Z tegak lurus dinding. Di Rhino digambar (x, -z, y). Hanya seperempat modul yang
# dibentuk (x >= 0, z >= 0); sisanya cermin. Semua ukuran perkiraan dari foto rujukan, bukan ukuran lapangan (docs/UKURAN.md).
import json
import math

import Rhino.Geometry as rg
import System

NAMA = ('jenis', 'bentang', 'tinggi', 'tebal', 'kaki', 'awal', 'puncak', 'batu', 'pelipit', 'sayap', 'dalam', 'pilar', 'sel', 'tingkat', 'garis', 'gantung', 'lengan', 'gaya')


def bangun(p):
    surf, lod = [], [[], [], []]
    # gaya bangunan Masjidil Haram: 0 umum, 1 perluasan Saudi pertama (marmer krem, garis emas), 2 sayap Raja Fahd (marmer putih); marmer polosnya mengikuti gaya
    gaya = int(round(p['gaya'])); BATU = {1: ('ornamen', 'krem'), 2: ('ornamen', 'putih')}.get(gaya)

    def tambah(nama, bahan, uv, titik, nu, nv, kisi, arah, peta='p', kotak=None, halus=False):
        """titik(i, j) untuk i 0..nu dan j 0..nv menjadi permukaan NURBS; kisi[l] = (u, v) yang diambil di tingkat detail l, None = tidak ada.
        peta: cara memberi UV di Blender ('p' satu titik warna, 'xy', 'yx' (gambar rebah), 'xz' atau 'zy' proyeksi pada `kotak`, 'us' mengikuti arah u, 'uv' mengikuti kedua arah permukaan)"""
        if BATU and bahan == 'marmer': bahan, uv = BATU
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
            a = t * math.pi / 2; m, n, k, f = {1: (.80, .72, 2.4, 1.3), 2: (1, 1, 1, 1)}.get(gaya, (.92, .86, 2.2, 1.25))      # gaya 1 lancip empat pusat, gaya 2 setengah lingkaran
            return ((r + q) * math.cos(a) ** m if t < 1 else 0.0, y0 + (naik + q * f) * (n * math.sin(a) + (1 - n) * t ** k), d + e)
        UM, UB, UP = {1: ('muka' if pilar else 'muka_c', 'lis_c', 'pita'), 2: ('muka_f', 'batu', 'pita_f')}.get(gaya, ('muka', 'batu', 'pita'))
        N = 14
        def pita(nama, bahan, uv, prof, kisi, arah=(0, 0, 1), peta='p'): tambah(nama, bahan, uv, lambda i, j: busur(i / N, *prof[j]), N, len(prof) - 1, kisi, arah, peta)
        pita('perut', 'marmer', '', [(0, -d), (0, -.07)], [(14, 1), None, None], (-1, -1, 0))
        pita('perut', 'marmer', '', [(0, -d), (0, .06)], [None, (7, 1), (3, 1)], (-1, -1, 0))
        pita('gulung', 'marmer', '', [(0, -.07), (-.035, -.03), (-.035, .05), (.0, .10), (.05, .10), (.07, .06)], [(14, 5), None, None], (-.6, -.3, 1))
        pita('batu', 'ornamen', UB, [(.07, .06), (.07 + b, .06)], [(14, 1), None, None], peta='us')
        pita('batu', 'ornamen', UB, [(0, .06), (.07 + b, .06)], [None, (7, 1), (3, 1)], peta='us')
        pita('manik', 'marmer', '', [(.07 + b, .06), (.08 + b, .02), (.10 + b, .02), (.105 + b, .11), (.135 + b, .11), (luar, 0)], [(14, 5), None, None], (.3, .3, 1))
        pita('manik', 'marmer', '', [(.07 + b, .06), (luar, 0)], [None, (7, 1), None], (.6, .6, 1))
        # bidang di atas lengkung sampai pelipit, dan bidang di atas kaki lengkung
        A = [14, 7, 3]; K4 = [-w, w, y0, yp]
        for l in range(3):
            q2 = luar if l < 2 else .07 + b; K = [None] * 3; K[l] = (A[l], 1)
            tambah('muka', 'ornamen', UM, lambda i, j, q2=q2: (lambda c: (c[0], c[1] if j == 0 else yp, d))(busur(i / N, q2, 0)), N, 1, K, (0, 0, 1), 'xy', K4)
            K = [None] * 3; K[l] = (1, 1); x1 = r + q2
            if w - x1 > .01: tambah('muka', 'ornamen', UM, lambda i, j, x1=x1: (x1 + (w - x1) * i, y0 + (yp - y0) * j, d), 1, 1, K, (0, 0, 1), 'xy', K4)
        tambah('tapak', 'marmer', '', lambda i, j: (r + (w - r) * i, y0, d * j), 1, 1, [(1, 1), (1, 1), None], (0, -1, 0))
        # pelipit: garis bawah, pita emas, lalu melebar menjadi balok plafon selebar 2 x sayap, dan sisi tegak balok sampai plafon
        S = sy - d
        def lurus(nama, bahan, uv, prof, kisi, peta='p', kotak=None): tambah(nama, bahan, uv, lambda i, j: (w * i, prof[j][1], d + prof[j][0]), 1, len(prof) - 1, kisi, (0, -.2, 1), peta, kotak)
        lurus('pelipit', 'marmer', '', [(0, yp), (.04, yp + .02), (.04, yp + .09), (.025, yp + .11)], [(1, 3), None, None])
        lurus('pita', 'ornamen', UP, [(.025, yp + .11), (.025, yp + .33)], [(1, 1), None, None], 'xv', [-w, w])
        lurus('pita', 'ornamen', UP, [(0, yp), (.02, yp + .33)], [None, (1, 1), None], 'xv', [-w, w])
        cy = lambda f: yp + .33 + (yb - yp - .33) * f
        BALOK = [(.025, yp + .33), (.07, cy(.10)), (.10, cy(.32)), (S * .50, cy(.58)), (S * .86, cy(.80)), (S - .03, cy(.94)), (S, yb)]
        lurus('balok', 'marmer', '', BALOK, [(1, 6), None, None])
        lurus('balok', 'marmer', '', [(.02, yp + .33), (S * .5, cy(.58)), (S, yb)], [None, (1, 2), None])
        lurus('balok', 'marmer', '', [(0, yp), (S, yb)], [None, None, (1, 1)])
        lurus('sisi', 'marmer', '', [(S, yb), (S, h)], [(1, 1), (1, 1), (1, 1)])
        if gaya == 1:                                            # garis emas mengikuti lengkung, dan bingkai persegi di sudut atasnya
            for l, n in enumerate((14, 7)): K = [None] * 3; K[l] = (n, 1); tambah('garis', 'ornamen', 'emas_tua', lambda i, j: busur(i / N, luar + .045 + .04 * j, .008), N, 1, K, (0, 0, 1))
            for a0, a1, b0, b1 in ((0, w - .5, yp - .13, yp - .09), (w - .54, w - .5, y0 + .1, yp - .09)): tambah('garis', 'ornamen', 'emas_tua', lambda i, j, a0=a0, a1=a1, b0=b0, b1=b1: (a0 + (a1 - a0) * i, b0 + (b1 - b0) * j, d + .008), 1, 1, [(1, 1), (1, 1), None], (0, 0, 1))
        if gaya and not pilar:                                   # konsol kecil di bawah kaki lengkung, menempel pada badan di atas kapital
            KS = [(w - .44, y0 - .5), (w - .52, y0 - .42), (w - .52, y0 - .3), (w - .67, y0 - .16), (w - .67, y0 + .02), (r + .001, y0 + .02)]
            tambah('konsol', 'marmer', '', lambda i, j: (KS[j][0], KS[j][1], (d + .03) * i), 1, 5, [(1, 5), None, None], (-1, -.3, 0)); tambah('konsol', 'marmer', '', lambda i, j: (KS[j][0] + (w - KS[j][0]) * i, KS[j][1], d + .03), 1, 5, [(1, 5), None, None], (0, 0, 1))
        if not pilar: return
        # pilar persegi: alas bertingkat, badan, kapital; lalu penutup ujung dinding dan ujung balok
        pz = d + .06
        def keliling(nama, bahan, uv, prof, kisi, peta='p'):
            n = len(prof) - 1
            tambah(nama, bahan, uv, lambda i, j: (r - prof[j][0], prof[j][1], (pz + prof[j][0]) * i), 1, n, kisi, (-1, .1, 0), peta)
            tambah(nama, bahan, uv, lambda i, j: (r - prof[j][0] + (w - r + 2 * prof[j][0]) * i, prof[j][1], pz + prof[j][0]), 1, n, kisi, (0, .1, 1), peta)
            tambah(nama, bahan, uv, lambda i, j: (w + prof[j][0], prof[j][1], (pz + prof[j][0]) * i), 1, n, kisi, (1, .1, 0), peta)
        yk = y0 - .62
        keliling('alas', 'marmer', '', [(.14, 0), (.14, .45), (.10, .50), (.10, .58), (.06, .63), (.08, .70), (.06, .78), (.02, .88), (0, .98)], [(1, 8), None, None])
        keliling('alas', 'marmer', '', [(.14, 0), (.14, .45), (0, .9)], [None, (1, 2), None])
        keliling('badan', 'marmer', '', [(0, .98), (0, yk)], [(1, 1), None, None])
        keliling('badan', 'marmer', '', [(0, .9), (0, yk)], [None, (1, 1), None])
        keliling('badan', 'marmer', '', [(0, 0), (0, y0)], [None, None, (1, 1)])
        keliling('kapital', 'marmer', '', [(0, yk), (.05, yk + .04), (.05, yk + .09), (.02, yk + .11), (.10, yk + .18)], [(1, 4), None, None]); keliling('zigzag', 'ornamen', 'zigzag', [(.10, yk + .18), (.10, yk + .28)], [(1, 1), None, None], 'uv')
        keliling('relung', 'ornamen', 'relung', [(.14, yk + .28), (.16, yk + .48)], [(1, 1), None, None], 'uv'); keliling('kapital', 'marmer', '', [(.16, yk + .48), (.22, yk + .51), (.22, y0 - .02), (-.06, y0)], [(1, 3), None, None])
        keliling('kapital', 'marmer', '', [(0, yk), (.10, yk + .20), (.22, yk + .48), (.22, y0), (-.06, y0)], [None, (1, 4), None])
        tambah('ujung', 'marmer', '', lambda i, j: (w, y0 + (yp - y0) * j, d * i), 1, 1, [(1, 1), (1, 1), (1, 1)], (1, 0, 0))
        tambah('ujung', 'marmer', '', lambda i, j: (w, yp + (h - yp) * j, d * i), 1, 1, [(1, 1), (1, 1), (1, 1)], (1, 0, 0))
        # tutup ujung balok mengikuti profilnya; bidang lurus akan menonjol di depan profil yang cekung
        for l, prof in enumerate(([(0, yp), (.025, yp + .33), *BALOK[1:], (S, h)], [(0, yp), (.02, yp + .33), (S * .5, cy(.58)), (S, yb), (S, h)], [(0, yp), (S, yb), (S, h)])):
            K = [None] * 3; K[l] = (1, len(prof) - 1); tambah('ujung', 'marmer', '', lambda i, j, prof=prof: (w, prof[j][1], d + prof[j][0] * i), 1, len(prof) - 1, K, (1, 0, 0))

    def kapital():
        """kapital marmer putih: leher bundar mekar menjadi bujur sangkar, pita zigzag, pita relung kecil, papan atas, dan tetes di keempat sudut; di atasnya empat
        tiang kecil berulir di sudut pertemuan lengkung. kaki = jari-jari tiang, awal = puncak papan atas, sayap = setengah papan, dalam = tinggi kapital, tinggi = puncak tiang kecil,
        puncak = tinggi ruas kedua (tempat lengkung bertumpu)"""
        k, y0, A, hb, yt = p['kaki'], p['awal'], p['sayap'], p['dalam'], p['tinggi']; yk = y0 - hb; B = A - .08; f = lambda q: yk + hb * q
        if A <= k + .15: raise ValueError('papan atas kapital harus lebih lebar daripada tiang')
        if yt < y0 + .8: raise ValueError('tiang kecil di atas kapital terlalu pendek')
        putar('leher', 'marmer', '', [(k, yk - .10), (k + .045, yk - .07), (k + .045, yk - .02), (k + .01, yk)], [(8, 3), None, None], n=8, halus=False)
        mekar('mekar', '', [(k + .01, yk, 0), (k + .03, f(.10), .15), (k + (B - k) * .55, f(.24), .7), (B - .05, f(.33), 1)], [(8, 3), (4, 2), None], bahan='marmer')
        segi('zigzag', 'zigzag', [(B - .05, f(.33)), (B - .05, f(.49))], [(2, 1), None, None], 'uv'); segi('relung', 'relung', [(B - .02, f(.49)), (B, f(.80))], [(2, 1), None, None], 'uv')
        segi('relung', 'relung', [(B - .05, f(.33)), (B, f(.80))], [None, (1, 1), None], 'uv')
        segi('papan', '', [(B - .02, f(.49)), (B - .05, f(.485))], K1, bahan='marmer'); segi('papan', '', [(B, f(.80)), (A, f(.84)), (A, y0 - .03), (A - .03, y0), (.001, y0)], [(1, 4), (1, 4), None], bahan='marmer')
        segi('kapital', '', [(k, yk), (A, f(.7)), (A, y0)], [None, None, (1, 2)], bahan='marmer')
        putar('tetes', 'marmer', '', [(.0001, f(.36)), (.035, f(.44)), (.055, f(.60)), (.035, f(.72)), (.065, f(.80))], [(6, 4), None, None], pusat=(A - .07, A - .07), sudut=PUTAR, n=6, halus=False)
        yr = p['puncak']                                          # ruas kedua di atas kapital (0 = tanpa ruas): badan persegi berceruk, lalu konsol tempat lengkung bertumpu
        if yr > 0:
            c = A - .14
            if not y0 + .5 < yr < yt: raise ValueError('ruas di atas kapital harus berakhir di antara papan kapital dan puncak tiang kecil')
            segi('ruas', '', [(c + .03, y0), (c + .03, y0 + .09), (c, y0 + .12)], [(1, 2), None, None], bahan='marmer'); segi('ceruk', 'relung', [(c, y0 + .12), (c, yr - .22)], [(1, 1), None, None], 'uv')
            segi('konsol', '', [(c, yr - .22), (c + .02, yr - .18), (c + .09, yr - .06), (c + .09, yr), (.001, yr)], [(1, 4), None, None], bahan='marmer'); segi('ceruk', 'relung', [(c, y0), (c, yr)], [None, (1, 1), None], 'uv')
            segi('ruas', '', [(c, y0), (c, yr)], [None, None, (1, 1)], bahan='marmer')
        q, r, a, b = A - .15, .075, y0 + .16, yt - .16
        putar('kecil', 'marmer', '', [(r + .05, y0), (r + .05, y0 + .08), (r + .01, a)], [(6, 2), None, None], pusat=(q, q), sudut=PUTAR, n=6, halus=False)
        putar('kecil', 'marmer', '', [(r, b), (r + .06, b + .09), (r + .06, yt), (.0001, yt)], [(6, 3), None, None], pusat=(q, q), sudut=PUTAR, n=6, halus=False)
        def ulir(i, j): t = 2 * math.pi * i / 8; rr = r * (1 + .24 * math.cos(2 * (t - .75 * j))); return (q + rr * math.cos(t), a + (b - a) * j / 14, q + rr * math.sin(t))
        tambah('ulir', 'marmer', '', ulir, 8, 14, [(8, 14), None, None], ('r', q, q)); putar('kecil', 'marmer', '', [(r, y0), (r, yt)], [None, (3, 1), None], pusat=(q, q), sudut=PUTAR, n=3, halus=False)

    def plafon():
        """petak plafon: pelipit berukir di sepanjang balok, jalur jendela atas yang menyala miring, lalu bidang berpanel dengan rusuk putih dan roset. dalam = kedalaman petak"""
        w, h, sy, yb = p['bentang'] / 2, p['tinggi'], p['sayap'], p['tinggi'] - p['dalam']; s0, yc, D = w - sy - .02, h - .03, p['dalam']      # .02 supaya tidak berimpit dengan sisi balok
        o1, o2, o3 = .30, .46, .54; s1 = s0 - o3; y1, y2 = yb + D * .30, yb + D * .74
        if s1 < 1: raise ValueError('panel plafon terlalu kecil')
        def sisi(nama, bahan, uv, pr, kisi, peta='p'):              # dua sisi bingkai dalam seperempat modul, bertemu miring di sudut (u = 1)
            tambah(nama, bahan, uv, lambda i, j: (s0 - pr[j][0], pr[j][1], (s0 - pr[j][0]) * i), 1, len(pr) - 1, kisi, (-1, -1, 0), peta)
            tambah(nama, bahan, uv, lambda i, j: ((s0 - pr[j][0]) * i, pr[j][1], s0 - pr[j][0]), 1, len(pr) - 1, kisi, (0, -1, -1), peta)
        sisi('pelipit', 'marmer', '', [(0, yb), (.05, yb + D * .06), (.05, yb + D * .16), (.10, y1)], [(1, 3), None, None]); sisi('friz', 'ornamen', 'pita_f' if gaya == 2 else 'pita', [(.10, y1), (o1, y1)], K1, 'uv'); sisi('pelipit', 'ornamen', 'bingkai', [(0, yb), (o1, y1)], [None, (1, 1), None])
        sisi('jendela_atas', *(('ornamen', 'pita_f', [(o1, y1), (o2, y2)], K2, 'uv') if gaya == 2 else ('cahaya', '', [(o1, y1), (o2, y2)], K2))); sisi('tepi', 'marmer', '', [(o2, y2), (o3, y2), (o3, yc)], [(1, 2), None, None]); sisi('tepi', 'marmer', '', [(o2, y2), (o3, yc)], [None, (1, 1), None])
        sisi('pelipit', 'ornamen', 'bingkai', [(0, yb), (o3, yc)], [None, None, (1, 1)])
        tambah('panel', 'ornamen', 'panel_f' if gaya == 2 else 'panel', lambda i, j: (s1 * i, yc, s1 * j), 1, 1, K3, (0, -1, 0), 'xz', [-s1, s1, -s1, s1])
        x, t, e = s1 / 3, .07, .11; ru = [(x - t, yc), (x - t, yc - e), (x + t, yc - e), (x + t, yc)]          # rusuk putih membagi bidang menjadi sembilan panel
        for j, a in enumerate(((-1, 0, 0), (0, -1, 0), (1, 0, 0))):
            tambah('rusuk', 'marmer', '', lambda u, v, j=j: (*ru[j + v], s1 * u), 1, 1, K1, a); tambah('rusuk', 'marmer', '', lambda u, v, j=j: (s1 * u, ru[j + v][1], ru[j + v][0]), 1, 1, K1, a[::-1])
        g = min(.6, s1 * .24); putar('roset', 'ornamen', 'emas', [(.0001, yc - .30), (g * .2, yc - .28), (g * .34, yc - .20), (g * .62, yc - .16), (g * .7, yc - .08), (g, yc - .01)], [(6, 5), (3, 2), None], n=6, arah=(0, -1, 0))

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
        """sisi dalam kubah sayap Raja Fahd, dilihat dari lantai atas: bukaan persegi di plafon (y = 0), peralihan bermuqarnas ke lingkaran, tambur berjendela
        lengkung, pelipit emas, dan cangkang kubah. Semua muka menghadap ke dalam."""
        W, R, hd, ya, nj = p['bentang'] / 2, p['bentang'] / 2 - p['sayap'], p['awal'], p['puncak'], int(round(p['lengan']))
        yc = p['dalam']; yd = yc + hd; ys = yd + .28
        if nj % 4: raise ValueError('jumlah jendela harus kelipatan empat')
        if ya < ys + .5 * R: raise ValueError('kubah terlalu datar')
        if W - R < .2: raise ValueError('tambur terlalu lebar untuk bukaan plafonnya')
        Q = math.pi / 2; n = nj // 4; DAL = (-1, 0, -1)
        # peralihan dari bukaan persegi ke lingkaran tambur: `tingkat` baris ceruk yang makin ke atas makin menjorok; di sudut paling dalam
        nc, tk = int(round(p['sel'])), int(round(p['tingkat'])); rs = lambda q, f: (1 - f) * W / max(math.cos(q), math.sin(q)) + f * R; g1 = lambda f: 1 - (1 - f) ** 1.25
        for i in range(tk):
            for s, (s0, s1, e0, e1) in enumerate([(j / nc, (j + 1) / nc, -1, 1) for j in range(nc)] if i % 2 == 0 else [(0, .5 / nc, 0, 1)] + [((j + .5) / nc, (j + 1.5) / nc, -1, 1) for j in range(nc - 1)] + [(1 - .5 / nc, 1, -1, 0)]):
                def titik(a, c, i=i, s0=s0, s1=s1, e0=e0, e1=e1):
                    u, v = a / 4, c / 4; g = abs(e0 + (e1 - e0) * u); q = Q * (s0 + (s1 - s0) * u); f = (i + v ** (3 - 2.55 * g ** 1.5)) / tk; r = rs(q, g1(f)); return (r * math.cos(q), yc * (i + v) / tk, r * math.sin(q))
                qm = Q * (s0 + s1) / 2; tambah('muqarnas', 'ornamen', ('putih', 'bingkai')[(s + i // 2) % 2], titik, 4, 4, [(4 if e0 * e1 else 2, 3), None, None], (-math.cos(qm), -.6, -math.sin(qm)), halus=True)
        def lereng(i, j): q = Q * i / 8; r = rs(q, g1(j / 4)); return (r * math.cos(q), yc * j / 4, r * math.sin(q))
        tambah('muqarnas', 'ornamen', 'bingkai', lereng, 8, 4, [None, (8, 4), (4, 1)], (-1, -1, -1))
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
        putar('cangkang', 'ornamen', 'langit_kubah', [kulit(i / 10) for i in range(11)], [(2 * n, 10), (n, 5), (max(2, n // 2), 3)], n=8, arah=(-1, -1, -1), peta='xz', kotak=[-W, W, -W, W])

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
    def mekar(nama, uv, prof, kisi, peta='p', n=8, bahan='dalam'):
        """penampang mendatar yang berubah dari lingkaran (k = 0) ke bujur sangkar (k = 1): prof = [(setengah lebar, tinggi, k)]"""
        def titik(i, j):
            h, y, k = prof[j]; a = HP * i / n; c, s = math.cos(a), math.sin(a); r = h * (1 - k + k / max(c, s)); return (r * c, y, r * s)
        tambah(nama, bahan, uv, titik, n, len(prof) - 1, kisi, ('r', 0, 0), peta)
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

    # ---------------------------------------------------------------- Masjidil Haram, ragam kedua (jenis 29 sampai 38): tiang ruang salat dan Mas'a
    K3, K2, K1, ZP, OR = [(1, 1)] * 3, [(1, 1), (1, 1), None], [(1, 1), None, None], (0, 0, 1), 'ornamen'
    def orn(nama, uv, titik, nu, nv, kisi, arah=ZP, peta='p', kotak=None, halus=False): tambah(nama, OR, uv, titik, nu, nv, kisi, arah, peta, kotak, halus)
    def bid(nama, uv, x0, x1, y0, y1, z, kisi, peta='p', kotak=None, bahan=OR): tambah(nama, bahan, uv, lambda i, j: (x0 + (x1 - x0) * i, y0 + (y1 - y0) * j, z), 1, 1, kisi, ZP, peta, kotak)
    def segi(nama, uv, prof, kisi, peta='p', bahan=OR):
        """seperti `persegi`, untuk bahan mana pun: prof = [(setengah sisi, tinggi)]"""
        n = len(prof) - 1
        tambah(nama, bahan, uv, lambda i, j: (prof[j][0], prof[j][1], prof[j][0] * i), 1, n, kisi, (1, .1, 0), peta); tambah(nama, bahan, uv, lambda i, j: (prof[j][0] * i, prof[j][1], prof[j][0]), 1, n, kisi, (0, .1, 1), peta)
    def rel(nama, uv, x0, x1, prof, kisi, peta='p', bahan=OR, arah=(0, -.2, 1), kotak=None):
        """penampang [(z, y)] yang ditarik lurus dari x0 ke x1"""
        tambah(nama, bahan, uv, lambda i, j: (x0 + (x1 - x0) * i, prof[j][1], prof[j][0]), 1, len(prof) - 1, kisi, arah, peta, kotak)
    def balok3(nama, uv, x0, x1, y0, y1, z0, z1, kisi, bahan=OR, peta='p'):
        """balok tempel: muka depan, dua sisi, dan sisi bawah serta atasnya hanya pada tingkat terdekat"""
        bid(nama, uv, x0, x1, y0, y1, z1, kisi, peta, None, bahan)
        for x, a in ((x0, -1), (x1, 1)):
            if x > 1e-6: tambah(nama, bahan, uv, lambda i, j, x=x: (x, y0 + (y1 - y0) * j, z0 + (z1 - z0) * i), 1, 1, K1, (a, 0, 0))
        for y, a in ((y0, -1), (y1, 1)): tambah(nama, bahan, uv, lambda i, j, y=y: (x0 + (x1 - x0) * i, y, z0 + (z1 - z0) * j), 1, 1, K1, (0, a, 0))

    def tiang_bergaya(k, B, hb, yk, H, q):
        """tiang lantai dasar menurut bangunannya (foto haram-00 dan 01 untuk gaya 1, haram-03 dan 05 untuk gaya 2). Kapitalnya modul `kepala_tiang`"""
        BT = BATU[1]
        if p['pilar'] > .5:                                       # persegi: marmer kelabu beralas hitam, atau marmer putih berlubang hawa di bawah kapital
            if gaya == 1: segi('alas', 'hitam', [(B, 0), (B, hb - .015), (k, hb)], [(1, 2), (1, 2), None]); segi('badan', 'marmer_pilar', [(k, hb), (k, yk)], K2, 'uv')
            else:
                segi('alas', BT, [(B, 0), (B, hb), (k + .025, hb + .03), (k + .025, hb + .22), (k, hb + .26)], [(1, 4), (1, 2), None]); segi('badan', 'pilar_putih', [(k, hb + .26), (k, yk - .34)], K2, 'uv')
                segi('kisi_hawa', 'hawa', [(k + .004, yk - .34), (k + .004, yk)], K2, 'uv')
            segi('badan', 'marmer_pilar' if gaya == 1 else BT, [(k, 0), (k, yk)], [None, None, (1, 1)])
        elif gaya == 1:                                           # bulat krem: alas hitam, gelung dan leher yang melebar halus, dua garis tipis (foto haram-01)
            segi('alas', 'hitam', [(B, 0), (B, .19), (k, .192)], [(1, 2), (1, 2), None])
            putar('kaki', OR, BT, [(k + .075, .192), (k + .09, .23), (k + .07, .27), (k + .05, .30), (k + .055, .35), (k + .075, .385), (k + .05, .42), (k + .022, .50), (k, hb)], [(12, 8), None, None], n=12); putar('kaki', OR, BT, [(k + .085, .192), (k + .055, .42), (k, hb)], [None, (6, 2), None], n=6)
            [putar('garis', OR, BT, [(k, y), (k + .014, y + .012), (k, y + .024)], [(12, 2), None, None], n=12, halus=False) for y in (hb + .06, hb + .17)]
            putar('badan', OR, BT, [(k + .005, hb - .02), (k, hb + 1.2), (k * .95, yk)], [(12, 2), (6, 1), None], n=12); segi('badan', BT, [(k * .92, 0), (k * .88, yk)], [None, None, (1, 1)])
        else:                                                     # bulat putih (foto haram-05): pita tegak segi delapan berpelat emas, panel lubang hawa segitiga yang miring 45 derajat, satu gelung besar, badan polos
            V8 = [(math.cos(t * math.pi / 4) * 1.0824, math.sin(t * math.pi / 4) * 1.0824) for t in range(3)]      # segi delapan: jarak antarmuka 2 x batu
            def okta(nama, uv, pr, kisi, peta='p', n=1):                # n lajur per sisi: gambar pada trapesium terpelintir kalau hanya dua segitiga
                for a, b in zip(V8, V8[1:]): tambah(nama, OR, uv, lambda i, j, a=a, b=b: ((a[0] + (b[0] - a[0]) * i / n) * pr[j][0], pr[j][1], (a[1] + (b[1] - a[1]) * i / n) * pr[j][0]), n, len(pr) - 1, kisi, ('r', 0, 0), peta)
            yg = hb - .195; okta('pelat', 'pelat_f', [(B, 0), (B, .17)], K2, 'uv'); okta('kisi_hawa', 'hawa_f', [(B - (B - k - .06) * t / 3, .17 + (yg - .19) * t / 3) for t in range(4)], [(8, 3), (1, 1), None], 'uv', 8); okta('umpak', BT, [(k + .06, yg - .02), (k + .045, yg), (k - .02, yg + .004)], [(1, 2), None, None])
            putar('gelung', OR, BT, [(k + .005, yg), (k + .05, yg + .02), (k + .075, yg + .07), (k + .055, yg + .12), (k + .012, yg + .14), (k + .022, yg + .165), (k, hb)], [(14, 6), None, None], n=14); putar('gelung', OR, BT, [(k + .02, yg - .01), (k + .075, yg + .07), (k, hb)], [None, (6, 2), None], n=6)
            putar('badan', OR, BT, [(k, hb - .005), (k * 1.004, hb + 1.3), (k * .97, yk)], [(12, 2), (6, 1), None], n=12); segi('badan', BT, [(k * .92, 0), (k * .9, yk)], [None, None, (1, 1)])
        # batang polos sampai plafon, tertutup `kepala_tiang` begitu interior dimuat
        segi('batang', BT, [(k * .9, yk), (q + .1, yk + .4), (q, yk + .8), (q, H)], [(1, 3), (1, 3), None]); segi('batang', BT, [(q, yk), (q, H)], [None, None, (1, 1)])

    def kepala_tiang():
        """kapital dan badan persegi di atasnya sampai plafon. kaki = jari-jari tiang, awal = puncak kapital, dalam = tinggi kapital, sayap = setengah papan kapital, tebal = setengah sisi
        badan, puncak = puncak relung, pelipit = awal konsol berundak di bawah plafon, tinggi = plafon. Gaya 1: relung tinggi; gaya 2: relung pendek bermuqarnas di atas kapital"""
        k, y0, A, hb, c, yn, yt, H = p['kaki'], p['awal'], p['sayap'], p['dalam'], p['tebal'], p['puncak'], p['pelipit'], p['tinggi']; yk = y0 - hb; B = A - .09; f = lambda q: yk + hb * q
        if not y0 + .5 < yn < yt < H: raise ValueError('urutan tinggi relung, konsol dan plafon salah')
        UR, UC = ('relung_c', 'ceruk_c') if gaya == 1 else ('relung', 'ceruk_f')
        putar('leher', 'marmer', '', [(k, yk - .06), (k + .04, yk - .03), (k + .04, yk + .01), (k + .01, yk + .03)], [(8, 3), None, None], n=8, halus=False)
        mekar('mekar', '', [(k + .01, yk + .03, 0), (k + .03, f(.12), .2), (k + (B - k) * .6, f(.26), .75), (B - .04, f(.36), 1)], [(8, 3), None, None], bahan='marmer'); mekar('mekar', '', [(k, yk, 0), (B - .04, f(.36), 1)], [None, (4, 1), None], bahan='marmer')
        if gaya == 2: segi('zigzag', 'zigzag', [(B - .04, f(.36)), (B - .03, f(.50))], [(1, 1), None, None], 'uv'); segi('relung', UR, [(B - .01, f(.50)), (B + .01, f(.88))], [(1, 1), None, None], 'uv')
        else: segi('relung', UR, [(B - .04, f(.36)), (B, f(.80))], [(1, 1), None, None], 'uv')
        ya = f(.88 if gaya == 2 else .80); segi('relung', UR, [(B - .04, f(.36)), (B, ya)], [None, (1, 1), None], 'uv')
        segi('papan', 'emas' if gaya == 2 else BATU[1], [(A - .03, ya), (A, ya + .02), (A, y0 - .03)], [(1, 2), None, None]); segi('papan', '', [(A, y0 - .03), (A - .04, y0), (c, y0 + .01)], K1, bahan='marmer'); segi('papan', '', [(A, ya), (A, y0), (c, y0)], [None, (1, 2), None], bahan='marmer')
        segi('kapital', '', [(k, yk), (A, y0)], [None, None, (1, 1)], bahan='marmer')
        # badan: satu gambar relung per setengah muka (sumbu muka di tepi kiri gambar)
        segi('ceruk', UC, [(c, y0), (c, yn)], [(1, 1), (1, 1), None], 'uv'); segi('badan', '', [(c, yn), (c, yt)], K2, bahan='marmer'); segi('badan', '', [(c, y0), (c, H)], [None, None, (1, 1)], bahan='marmer')
        D = H - .5 - yt                                           # konsol berundak yang menumpu balok plafon
        segi('konsol', '', [(c, yt), (c + .06, yt + D * .12), (c + .06, yt + D * .3)], [(1, 2), None, None], bahan='marmer'); segi('zigzag', 'zigzag', [(c + .06, yt + D * .3), (c + .16, yt + D * .62)], [(1, 1), None, None], 'uv')
        segi('konsol', '', [(c + .16, yt + D * .62), (c + .24, yt + D * .7), (c + .24, H)], [(1, 2), None, None], bahan='marmer'); segi('konsol', '', [(c, yt), (c + .24, yt + D * .7), (c + .24, H)], [None, (1, 2), None], bahan='marmer')
        # empat tiang kecil berulir di sudut badan
        q, r, a, b = c - .015, .055, (y0 if gaya == 1 else y0 + (yn - y0) * .5) + .14, yt - (.5 if gaya == 1 else .9)
        for pr in ([(r + .035, a - .13), (r + .035, a - .06), (r, a)], [(r, b), (r + .04, b + .07), (r + .04, b + .13), (.0001, b + .15)]): putar('kecil', 'marmer', '', pr, [(6, len(pr) - 1), None, None], pusat=(q, q), sudut=PUTAR, n=6, halus=False)
        def ulir(i, j): t = 2 * math.pi * i / 6; rr = r * (1 + .28 * math.cos(2 * (t - .9 * j))); return (q + rr * math.cos(t), a + (b - a) * j / 14, q + rr * math.sin(t))
        tambah('ulir', 'marmer', '', ulir, 6, 14, [(6, 14), None, None], ('r', q, q))

    def balok_plafon():
        """balok datar di antara dua tiang bangunan pertama, menggantikan lengkung di sebagian petak ke arah Ka'bah: tepi krem, bidang bawah cokelat. sayap = setengah lebar, dalam = tinggi balok"""
        w, S, H = p['bentang'] / 2, p['sayap'], p['tinggi']; y = H - p['dalam']; m = .17
        for nama, uv, pr in (('sisi', 'krem', [(S, y), (S, H)]), ('tepi', 'krem', [(S - m, y), (S, y)]), ('undak', 'krem', [(S - m, y + .05), (S - m, y)]), ('bawah', 'cokelat', [(0, y + .05), (S - m, y + .05)])):
            rel(nama, uv, 0, w, pr, K3, arah={'sisi': (0, 0, 1), 'undak': (0, 0, -1)}.get(nama, (0, -1, 0)))

    def tiang_haram():
        """tiang ruang salat. pilar 0 = bulat dengan umpak segi enam berkisi hawa dingin, 1 = persegi marmer kelabu. kaki = setengah garis tengah atau setengah sisi, batu = setengah lebar
        umpak, garis = tinggi umpak, awal = puncak kapital, dalam = tinggi kapital, sayap = setengah papan kapital, tinggi = plafon (di atas kapital: batang persegi setengah sisi `tebal`)"""
        k, B, hb, y0, A, H, q = p['kaki'], p['batu'], p['garis'], p['awal'], p['sayap'], p['tinggi'], p['tebal']; yk = y0 - p['dalam']; ym = hb + .62
        if gaya: return tiang_bergaya(k, B, hb, yk, H, q)
        if p['pilar'] > .5:
            segi('umpak', 'gelap', [(B, 0), (B, hb - .08), (B - .02, hb), (k, hb + .02)], [(1, 3), (1, 3), None]); segi('gelang', '', [(k, hb + .02), (k + .03, hb + .04), (k + .03, hb + .10), (k, hb + .12)], [(1, 3), None, None], bahan='marmer'); segi('badan', 'marmer_pilar', [(k, hb), (k, yk)], K2, 'uv'); segi('badan', 'marmer_pilar', [(k, 0), (k, yk)], [None, None, (1, 1)], 'uv')
            segi('gelang', '', [(k, yk - .10), (k + .03, yk - .08), (k + .03, yk - .02), (k, yk)], [(1, 3), None, None], bahan='marmer')
        else:
            V6 = [(1.1547, 0), (.57735, 1), (0, 1)]                    # segi enam: lebar antar-muka 2 x batu
            def enam(nama, uv, pr, kisi, peta='p', bahan=OR):
                for m in range(2): tambah(nama, bahan, uv, lambda i, j, m=m: (V6[m + i][0] * pr[j][0], pr[j][1], V6[m + i][1] * pr[j][0]), 1, len(pr) - 1, kisi, ('r', 0, 0), peta)
            enam('umpak', 'gelap', [(B, 0), (B, .09)], K2); enam('kisi_hawa', 'hawa', [(B - .01, .09), (B - .01, hb - .10)], K1, 'uv'); enam('umpak', '', [(B - .01, .09), (B - .01, hb - .10)], [None, (1, 1), None], bahan='marmer')
            enam('umpak', '', [(B, hb - .10), (B, hb - .03), (B - .03, hb), (k, hb)], [(1, 3), (1, 3), None], bahan='marmer')
            putar('umpak', 'marmer', '', [(k + .10, hb), (k + .115, hb + .05), (k + .10, hb + .10), (k + .05, hb + .13), (k + .06, hb + .19), (k, hb + .24)], [(12, 5), None, None], n=12, halus=False); putar('umpak', 'marmer', '', [(k + .11, hb), (k, hb + .24)], [None, (6, 1), None], n=6, halus=False)
            putar('gelang', 'marmer', '', [(k, ym - .04), (k + .025, ym - .02), (k + .025, ym + .02), (k, ym + .04)], [(12, 3), None, None], n=12, halus=False)
            putar('badan', 'marmer', '', [(k, hb + .2), (k * 1.004, hb + 1.4), (k * .97, yk)], [(12, 2), (6, 1), None], n=12); segi('badan', '', [(k * .92, 0), (k * .9, yk)], [None, None, (1, 1)], bahan='marmer')
        # kapital sederhana (tertutup kapital berceruk begitu interior dimuat) dan batang persegi sampai plafon
        segi('kapital', '', [(k * .9, yk), (A - .16, y0 - p['dalam'] * .5), (A - .06, y0 - .16), (A - .06, y0 - .01), (q, y0 - .01), (q, H)], [(1, 5), None, None], bahan='marmer'); segi('kapital', '', [(k * .9, yk), (A - .06, y0 - .1), (q, y0), (q, H)], [None, (1, 3), None], bahan='marmer'); segi('kapital', '', [(k * .9, yk), (q, y0), (q, H)], [None, None, (1, 2)], bahan='marmer')

    def puncak_masaa(w, H, y1, kisi1):
        """pita lubang hawa dingin, pita emas, dan pelipit bergerigi di bawah plafon Mas'a; dipakai dinding, dinding Marwah, dan ambang"""
        bid('hawa', 'ventilasi', 0, w, y1, y1 + .55, .10, [kisi1, kisi1, None], 'xv', [-w, w]); rel('lis', 'emas', 0, w, [(.10, y1 - .05), (.15, y1 - .04), (.15, y1), (.10, y1 + .01)], [(1, 3), None, None]); bid('pita', 'pita', 0, w, y1 + .62, H - .42, .12, K2, 'xv', [-w, w])
        rel('gerigi', 'gerigi', 0, w, [(.12, H - .42), (.22, H - .22)], K2, 'xv', kotak=[-w, w]); rel('pelipit', '', 0, w, [(.22, H - .22), (.30, H - .20), (.30, H - .10), (.38, H - .04), (.38, H)], [(1, 4), (1, 2), None], bahan='marmer'); bid('atas', 'putih', 0, w, y1, H, .10, [None, None, (1, 1)])
        rel('pita', 'putih', 0, w, [(.10, y1 + .55), (.12, y1 + .62)], K1)

    def masaa_dinding():
        """satu petak dinding timur Mas'a: jendela lancip berkisi dalam bingkai batu kuning, spandrel berukir, lambri marmer gelap. garis = lebar bukaan, awal = awal lengkung,
        puncak = puncak bukaan, batu = lebar bingkai, pelipit = tinggi pita atas, dalam = tinggi lambri. +z ke dalam ruang"""
        w, H, r, ys, ya, b, yp, yl = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['puncak'], p['batu'], p['pelipit'], p['dalam']; f = lancip(r, ya - ys, ys, w); N = 12
        if r + b > w - .3 or ya + b * 1.25 > yp - .1: raise ValueError('jendela terlalu besar untuk petak dinding')
        rel('lambri', 'marmer_gelap', 0, w, [(.18, 0), (.18, yl - .06), (.10, yl)], [(1, 2), (1, 2), None], 'xv', kotak=[-w, w]); bid('lambri', 'marmer_gelap', 0, w, 0, yl, .1, [None, None, (1, 1)], 'xv', [-w, w])
        KJ, KM = [-r, r, yl, ya], [-w, w, ys, yp]
        for l, n in enumerate((12, 6, 3)):
            K = [None] * 3; K[l] = (n, 1); q = b if l < 2 else 0
            tambah('kaca', 'jendela', 'jendela', lambda i, j: (lambda c: (c[0], ys if j == 0 else c[1], .05))(f(i / N)), N, 1, K, ZP, 'xy', KJ); orn('muka', 'muka', lambda i, j, q=q: (lambda c: (c[0], c[1] if j == 0 else yp, .10))(f(i / N, q)), N, 1, K, ZP, 'xy', KM)
            K = [None] * 3; K[l] = (1, 1); bid('dinding', 'marmer_dinding', r + q, w, yl, ys, .10, K, 'xy', [-w, w, yl, yl + 2 * w]); bid('muka', 'muka', r + q, w, ys, yp, .10, K, 'xy', KM)
        bid('kaca', 'jendela', 0, r, yl, ys, .05, K3, 'xy', KJ, 'jendela')
        pr = [(0, .05), (0, .30), (b * .16, .34), (b * .62, .34), (b * .72, .26), (b * .9, .26), (b, .10)]; pk = [(0, .05), (.03, .32), (b, .10)]
        for prof, kis in ((pr, [(12, 6), None, None]), (pk, [None, (6, 2), None])):
            orn('bingkai', 'amber', lambda i, j, prof=prof: (*f(i / N, prof[j][0]), prof[j][1]), N, len(prof) - 1, kis, (-.4, -.4, 1), 'uv')
            orn('bingkai', 'amber', lambda i, j, prof=prof: (r + prof[j][0], yl + (ys - yl) * i, prof[j][1]), 1, len(prof) - 1, [None if k is None else (1, k[1]) for k in kis], (-.4, 0, 1), 'uv')
        x1 = r * .36                                                  # rangka logam hitam: dua tiang, satu ambang di awal lengkung, dan rusuk tengah di atasnya
        balok3('rangka', 'hitam', x1 - .05, x1 + .05, yl, ys + (ya - ys) * .90, .05, .14, K2); balok3('rangka', 'hitam', 0, r, ys - .06, ys + .06, .05, .15, K2); balok3('rangka', 'hitam', 0, r, yl + (ys - yl) * .5 - .035, yl + (ys - yl) * .5 + .035, .05, .11, K1); balok3('rangka', 'hitam', 0, .03, yl, ya - .08, .05, .10, K1)
        puncak_masaa(w, H, yp, (1, 1))

    def masaa_tiang():
        """pilar tepi Mas'a: persegi marmer putih kelabu dengan panel batu kuning berbingkai hitam di keempat mukanya, lambri gelap, kepala bertingkat. kaki = setengah sisi, sayap = setengah
        kepala, dalam = tinggi lambri, awal dan puncak = bawah dan atas panel, tinggi = sisi bawah balok plafon"""
        k, A, yl, a, b, H = p['kaki'], p['sayap'], p['dalam'], p['awal'], p['puncak'], p['tinggi']; yh = H - 1.05; ym = (a + b) / 2; t = k * .56
        segi('lambri', 'marmer_gelap', [(k + .08, 0), (k + .08, yl - .06), (k, yl)], [(1, 2), (1, 2), None], 'uv'); segi('badan', 'marmer_dinding', [(k, yl), (k, yh)], K2, 'uv'); segi('badan', 'marmer_dinding', [(k + .03, 0), (k, H)], [None, None, (1, 1)], 'uv')
        for y0, y1, K in ((a, ym - .12, K1), (ym + .12, b, K1), (a, b, [None, (1, 1), None])):
            for s in (0, 1): orn('panel', 'tatah', lambda i, j, s=s, y0=y0, y1=y1: (lambda h, y: (k + .012, y, h) if s == 0 else (h, y, k + .012))(t * i, y0 + (y1 - y0) * j), 1, 1, K, (1, 0, 0) if s == 0 else ZP, 'uv')
        segi('kepala', '', [(k, yh), (k + .06, yh + .05), (k + .06, yh + .16), (k + .02, yh + .22), (k + .04, yh + .50), (A - .08, yh + .78), (A, yh + .84), (A, H)], [(1, 7), None, None], bahan='marmer'); segi('kepala', '', [(k, yh), (k + .04, yh + .45), (A, yh + .84), (A, H)], [None, (1, 3), None], bahan='marmer')
        segi('kepala', 'emas', [(k + .062, yh + .07), (k + .066, yh + .10), (k + .062, yh + .13)], [(1, 2), None, None])
        for s in (0, 1):                                              # lampu dinding di keempat muka
            arah = lambda h, y, z, s=s: (k + z, y, h) if s == 0 else (h, y, k + z)
            tambah('lampu', 'cahaya', '', lambda i, j, s=s: arah(.10 * i, 6.9 + .5 * j, .16, s), 1, 1, K1, (1, 0, 0) if s == 0 else ZP); orn('lampu', 'emas', lambda i, j, s=s: arah(.12 * i, (6.84, 6.84, 6.90)[j], (0, .20, .20)[j], s), 1, 2, [(1, 2), None, None], (1, -.5, 0) if s == 0 else (0, -.5, 1))
            orn('lampu', 'emas', lambda i, j, s=s: arah(.11, 6.9 + .5 * j, .16 * i, s), 1, 1, K1, (0, 0, 1) if s == 0 else (1, 0, 0))

    def masaa_plafon():
        """satu bentang plafon Mas'a: balok melintang di kedua tepi (separuh-separuh), balok memanjang di antara petak, dan petak persegi cekung berpanel relief. bentang = lebar Mas'a, garis =
        jarak balok melintang, sel = jumlah petak, tinggi = muka plafon, tebal = turunnya balok melintang, dalam = dalamnya petak di atas muka plafon"""
        W, Z1, n, H, tb, dl = p['bentang'] / 2, p['garis'] / 2, int(round(p['sel'])), p['tinggi'], p['tebal'], p['dalam']; c = 2 * W / n; zb, xb = Z1 - .62, .42
        if n % 2 == 0: raise ValueError('jumlah petak harus ganjil')
        lin = lambda nama, bahan, uv, pr, K, peta='p': tambah(nama, bahan, uv, lambda i, j: (W * i, pr[j][1], pr[j][0]), 1, len(pr) - 1, K, (0, -.6, -1), peta, [-W, W])
        lin('balok', 'marmer', '', [(Z1, H - tb), (Z1 - .42, H - tb), (Z1 - .42, H - tb + .16), (Z1 - .48, H - tb + .20)], [(1, 3), None, None]); lin('gerigi', OR, 'gerigi_panjang', [(Z1 - .48, H - tb + .20), (Z1 - .54, H - .20)], K1, 'xv'); lin('balok', 'marmer', '', [(Z1 - .54, H - .20), (Z1 - .60, H - .14), (zb, H)], [(1, 2), None, None])
        lin('balok', 'marmer', '', [(Z1, H - tb), (Z1 - .42, H - tb), (zb, H)], [None, (1, 2), (1, 2)])
        for m in range((n + 1) // 2):
            cx = m * c; x0, x1 = (0 if m == 0 else cx - c / 2 + xb), cx + c / 2 - xb; e, y1 = .34, H + dl; u0, u1 = (0 if m == 0 else x0 + e), x1 - e; KT = [cx - c / 2 + xb, x1, -zb, zb]
            for s, xs in ((1, x1),) if m == 0 else ((1, x1), (-1, x0)):   # balok memanjang (separuh) di kiri dan kanan petak
                xm = xs + s * xb; pr = [(xm, H - tb * .55), (xm - s * .24, H - tb * .55), (xm - s * .24, H - .16), (xm - s * .34, H - .10), (xs, H)]; tambah('balok', 'marmer', '', lambda i, j, pr=pr: (pr[j][0], pr[j][1], zb * i), 1, 4, [(1, 4), None, None], (-s, -.6, 0))
                tambah('balok', 'marmer', '', lambda i, j, xm=xm, xs=xs, s=s: ((xm, xm - s * .24, xs)[j], (H - tb * .55, H - tb * .55, H)[j], zb * i), 1, 2, [None, (1, 2), None], (-s, -.6, 0)); tambah('balok', 'marmer', '', lambda i, j, xm=xm, xs=xs: ((xm, xs)[j], H, zb * i), 1, 1, [None, None, (1, 1)], (0, -1, 0))
                tambah('petak', 'plafon', 'kaset', lambda i, j, xs=xs, s=s: (xs - s * e * j, H + dl * j, (zb - e * j) * i), 1, 1, K2, (-s, -1, 0), 'lipat', KT)
            tambah('petak', 'plafon', 'kaset', lambda i, j, x0=x0, x1=x1, u0=u0, u1=u1: ((x0 + (x1 - x0) * i, H, zb) if j == 0 else (u0 + (u1 - u0) * i, y1, zb - e)), 1, 1, K2, (0, -1, -1), 'lipat', KT)
            tambah('petak', 'plafon', 'kaset', lambda i, j, u0=u0, u1=u1: (u0 + (u1 - u0) * i, y1, (zb - e) * j), 1, 1, K2, (0, -1, 0), 'lipat', KT); tambah('petak', 'plafon', 'kaset', lambda i, j, x0=x0, x1=x1: (x0 + (x1 - x0) * i, H, zb * j), 1, 1, [None, None, (1, 1)], (0, -1, 0), 'lipat', KT)
            for k, (hx, hz) in enumerate(((.34, .34), (.13, .82))):   # relief di tengah dan rusuk putih yang membagi petak
                a, b = (0 if m == 0 else cx - hx), cx + hx; tambah('relief', 'plafon', 'krem', lambda i, j, a=a, b=b, hz=hz, k=k: (a + (b - a) * i, y1 - .05 - .02 * k, hz * j), 1, 1, K1, (0, -1, 0))

    def masaa_lampu():
        """lampu gantung Mas'a: batang dari plafon, tudung lonceng kelabu, dan bola lampu; y = 0 di plafon. gantung = panjangnya, garis = garis tengah tudung"""
        g, r = p['gantung'], p['garis'] / 2
        putar('batang', OR, 'abu', [(.09, 0), (.09, -.05), (.022, -.09), (.022, -g + .62)], [(4, 3), (2, 1), None], n=4, halus=False); putar('tudung', OR, 'abu', [(.06, -g + .64), (.10, -g + .60), (.10, -g + .36), (.14, -g + .30), (r * .75, -g + .22), (r, -g + .08), (r, -g + .05)], [(6, 6), (3, 3), (1, 1)], n=6, halus=False)
        putar('bola', 'cahaya', '', [(.0001, -g), (r * .5, -g + .02), (r * .86, -g + .10)], [(6, 2), (3, 1), (1, 1)], n=6, halus=False)

    def masaa_hijau():
        """satu ruas rangka lampu hijau (tempat lari kecil): balok cokelat melintang di kedua ujungnya, empat tabung hijau memanjang, dan batang gantung emas sampai plafon. bentang = lebar rangka,
        garis = panjang ruas, awal = tinggi tabung, tinggi = plafon"""
        W, L, y, H = p['bentang'] / 2, p['garis'] / 2, p['awal'], p['tinggi']; X = (W * .30, W * .92)
        for x in X:
            for dx, dy, a in ((0, 0, (0, -1, 0)), (1, 0, (1, 0, 0)), (-1, 0, (-1, 0, 0))):
                tambah('tabung', 'lampu_hijau', '', lambda i, j, x=x, dx=dx: (x + (.055 * dx if dx else -.055 + .11 * j), y + (.09 * j if dx else 0), L * i), 1, 1, K2 if dx == 0 else K1, a)
            tambah('tabung', 'lampu_hijau', '', lambda i, j, x=x: (x - .16 + .32 * j, y, L * i), 1, 1, [None, None, (1, 1)], (0, -1, 0))
            for s in (1, -1): orn('talang', 'cokelat', lambda i, j, x=x, s=s: (x + s * .11, y + .05 + .16 * j, L * i), 1, 1, K2, (s, 0, 0)); orn('talang', 'cokelat', lambda i, j, x=x, s=s: (x + s * (.055 + .055 * j), y + .05, L * i), 1, 1, K1, (0, -1, 0))
            orn('talang', 'emas', lambda i, j, x=x: (x - .11 + .22 * j, y + .21, L * i), 1, 1, K1, (0, 1, 0)); balok_y = [(.16, y - .10), (.16, y + .30)]
            orn('kotak', 'bintang', lambda i, j, x=x: (x - .19 + .38 * i, y - .12 + .44 * j, L - .165), 1, 1, K2, (0, 0, -1), 'uv')
            for xx, zz in ((x, L - .5), (x, L * .33)): putar('gantungan', OR, 'emas', [(.018, y + .2), (.018, H)], [(3, 1), None, None], pusat=(xx, zz), sudut=PUTAR, n=3, halus=False)
        # balok melintang bertepi lengkung: tepi bawahnya melendut di antara tabung
        sk = lambda x: y + .13 * abs(math.cos(math.pi * x / (W * .62) - math.pi * .484)) ** .8
        orn('balok', 'cokelat', lambda i, j: (W * i / 12, sk(W * i / 12) if j == 0 else y + .30, L - .15), 12, 1, [(12, 1), (4, 1), None], (0, 0, -1)); orn('balok', 'cokelat', lambda i, j: (W * i / 12, sk(W * i / 12), L - .15 + .15 * j), 12, 1, [(12, 1), None, None], (0, -1, 0)); orn('balok', 'emas', lambda i, j: (W * i, y + .23 + .035 * j, L - .158), 1, 1, K1, (0, 0, -1))

    def bukit():
        """batu bukit Safa atau Marwah: tumpukan bongkah, tiap bongkah irisan bidang-bidang acak (sisi patah tajam) yang sedikit ditumpulkan. bentang x garis = tapaknya, tinggi = puncaknya,
        tingkat = jumlah baris dari belakang ke depan, sel = bongkah besar di baris belakang, lengan = benih acak. Tidak dicerminkan; kotak = panjang u, panjang v, pusat"""
        X, Z1, T, nb, n0, st = p['bentang'] / 2, p['garis'] / 2, p['tinggi'], int(round(p['tingkat'])), int(round(p['sel'])), [int(round(p['lengan'])) * 7919 + 17]
        def ac(a, b): st[0] = (st[0] * 1103515245 + 12345) % 2147483648; return a + (b - a) * st[0] / 2147483648
        def bongkah(cx, cy, cz, hx, hy, hz):
            bd = []
            for _ in range(13): t, e = ac(0, 2 * math.pi), math.asin(ac(-.25, 1)); bd.append((math.cos(e) * math.cos(t), math.sin(e), math.cos(e) * math.sin(t), ac(.62, .98)))
            f0 = [ac(0, 6.3) for _ in range(4)]
            def titik(i, j):
                t, e = 2 * math.pi * i / 20, -.42 + (math.pi / 2 + .42) * (j / 9) ** .9; d = (math.cos(e) * math.cos(t), math.sin(e), math.cos(e) * math.sin(t))
                s = sum(max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / n[3]) ** 11 for n in bd); r = min(1.22, max(s, 1e-9) ** (-1 / 11)); r *= 1 + .035 * math.sin(3 * t + f0[0] + 2 * e) + .025 * math.sin(7 * t + f0[1]) * math.cos(5 * e + f0[2])
                return (max(-X, min(X, cx + hx * r * d[0])), max(.04, cy + hy * r * d[1]), max(-Z1, min(Z1, cz + hz * r * d[2])))
            tambah('batu', 'batu', '', titik, 20, 9, [(15, 7), (10, 5), (5, 2)], ('r', cx, cz), 'batu', [round((hx + hz) * 3.1, 2), round(hy * 1.7, 2), round(cx, 3), round(cy, 3), round(cz, 3)])
        for b in range(nb):
            q = b / max(1, nb - 1); n = n0 + 2 * b; hz = Z1 * (.62 - .20 * q)
            for m in range(n):
                cx = -X + 2 * X * (m + .5 + ac(-.22, .22)) / n; t = T * (1 - .70 * q) * ac(.62, .95) * (1 - .45 * abs(cx / X) ** 1.6); hx = X / n * ac(1.15, 1.6); bongkah(cx, t * ac(.18, .34), -Z1 + hz + (2 * Z1 - 2 * hz) * q + ac(-.15, .15), hx, t * .74, hz)
        bongkah(ac(-1.5, 1.5), T * .42, -Z1 * .30, X * .20, T * .60, Z1 * .62)      # bongkah puncak di tengah

    def cincin_safa():
        """gelang di bawah kubah Safa, menggantung di atas batu: dua deret pelengkung kecil mengapit pita kosong (aslinya bertulisan ayat), ditumpu empat tiang bulat. garis = garis tengah luar,
        tebal = tebal gelang, awal = sisi bawah, tinggi = sisi atas, kaki = jari-jari tiang, pelipit = letak pusat gelang ke depan (z), sayap = z tiang depan dan belakang. Hanya simetris kiri-kanan"""
        R, t, y0, H, k, cz, zt = p['garis'] / 2, p['tebal'], p['awal'], p['tinggi'], p['kaki'], p['pelipit'], p['sayap']; h = H - y0; S = 6; a1, a2, a3 = y0 + h * .22, y0 + h * .60, y0 + h * .82
        for m in range(S):
            q0, q1 = -HP + math.pi * m / S, -HP + math.pi * (m + 1) / S; qm = (q0 + q1) / 2; g = dict(pusat=(0, cz), sudut=(q0, q1), n=4, halus=False)
            for r, a in ((R, ('r', 0, cz)), (R - t, (-math.cos(qm), 0, -math.sin(qm)))):
                for uv, ya, yb in (('arkade', y0 + .06, a1), ('pita_kosong', a1 + .05, a2), ('arkade', a2 + .05, a3)): putar('gelang', OR, uv, [(r, ya), (r, yb)], [(4, 1), (2, 1), None], arah=a, peta='uv', **g)
                e = .05 if r == R else -.05
                for ya, yb in ((y0, y0 + .06), (a1, a1 + .05), (a2, a2 + .05)): putar('lis', 'marmer', '', [(r, ya), (r + e, ya + .01), (r + e, yb - .01), (r, yb)], [(4, 3), None, None], arah=a, **g)
                putar('atas', 'marmer', '', [(r, a3), (r + e * 2, a3 + .06), (r + e * 2, a3 + .16), (r + e * 5, H)], [(4, 3), (2, 1), None], arah=a, **g); putar('gelang', OR, 'krem', [(r, y0), (r, H)], [None, None, (1, 1)], arah=a, **g)
            putar('bawah', 'marmer', '', [(R - t, y0), (R, y0)], [(4, 1), (2, 1), None], arah=(0, -1, 0), **g); putar('cahaya_hijau', 'lampu_hijau', '', [(R - t * .5 - .05, y0 - .03), (R - t * .5 + .05, y0 - .03)], [(4, 1), None, None], arah=(0, -1, 0), **g)
            tambah('langit', 'plafon', 'kaset', lambda i, j, q0=q0, q1=q1: (lambda rr, q: (rr * math.cos(q), H - .02, cz + rr * math.sin(q)))((R - t) * j, q0 + (q1 - q0) * i / 4), 4, 1, [(4, 1), (2, 1), (1, 1)], (0, -1, 0), 'xz', [-R, R, cz - R, cz + R])
        for z in (zt, -zt):
            x = math.sqrt((R - t / 2) ** 2 - (z - cz) ** 2); g = dict(pusat=(x, z), sudut=PUTAR, halus=False)
            putar('tiang', 'marmer', '', [(k, .1), (k, y0 - .9), (k + .05, y0 - .86), (k + .05, y0 - .78), (k, y0 - .74), (k + .06, y0 - .45), (k + .20, y0 - .16), (k + .22, y0 - .10), (k + .22, y0)], [(14, 8), None, None], n=14, **g); putar('tiang', 'marmer', '', [(k, .1), (k, y0 - .7), (k + .22, y0)], [None, (7, 2), (4, 2)], n=7, **g)

    def pintu_marwah():
        """dinding di belakang batu Marwah: tiga pintu bermotif bintang, jendela setengah lingkaran di atas pintu tengah, dua jendela persegi, panel batu kuning berbingkai hitam bertingkat,
        lambri gelap. bentang = lebarnya, garis = lebar pintu tengah, awal = tinggi pintu, pelipit = tinggi pita atas, dalam = tinggi lambri. Hanya simetris kiri-kanan"""
        w, H, d, hp, yp, yl = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['pelipit'], p['dalam']; x2, d2 = d + 2.9, d * .78; F = .10
        bid('dinding', 'marmer_dinding', 0, w, 0, yp, F, K3, 'xy', [-w, w, 0, yp])
        for a, b in ((d + .2, x2 - d2 - .2), (x2 + d2 + .2, w)): balok3('lambri', 'marmer_gelap', a, b, 0, yl, F, F + .10, K2, peta='uv')
        for x, hw, h1 in ((0, d, hp), (x2, d2, hp * .92)):            # daun pintu dan kusennya
            a = max(0, x - hw); bid('pintu', 'pintu', a, x + hw, .06, h1, F + .08, K3, 'xy', [-hw, hw, .06, h1] if x == 0 else [x - hw, x + hw, .06, h1])
            balok3('kusen', 'putih', x + hw, x + hw + .18, 0, h1 + .18, F, F + .20, K2); balok3('kusen', 'putih', a, x + hw, h1, h1 + .18, F, F + .20, K2)
            if x: balok3('kusen', 'putih', x - hw - .18, x - hw, 0, h1 + .18, F, F + .20, K2)
        yc = hp + .55; busur = lambda r0, r1, z0, z1: (lambda i, j: ((r0 + (r1 - r0) * j) * math.cos(HP * i / 8), yc + (r0 + (r1 - r0) * j) * math.sin(HP * i / 8), z0 + (z1 - z0) * j))
        tambah('kaca', 'jendela', 'jendela', busur(0, d * .82, F + .05, F + .05), 8, 1, [(8, 1), (4, 1), (2, 1)], ZP, 'xy', [-d, d, yc - 2 * d, yc + d]); orn('lengkung', 'hitam', busur(d * .82, d * .90, F + .12, F + .12), 8, 1, [(8, 1), None, None]); orn('lengkung', 'batu_selang', busur(d * .90, d * 1.22, F + .08, F + .08), 8, 1, [(8, 1), (4, 1), None], ZP, 'us')
        balok3('ambang', 'putih', 0, d * 1.26, yc - .16, yc, F, F + .18, K2); balok3('jendela', 'hitam', x2 - d2 * .86, x2 + d2 * .86, hp + .55, hp + 1.95, F, F + .06, K2); bid('kaca', 'jendela', x2 - d2 * .70, x2 + d2 * .70, hp + .70, hp + 1.80, F + .075, K2, 'uv', None, 'jendela')
        def panel(x, hw, y0, y1, K):                                 # batu kuning berbingkai hitam yang menyempit bertingkat di atas
            bid('tatah', 'hitam', x - hw, x + hw, y0, y1 - .9, F + .02, K); bid('tatah', 'hitam', x - hw * .78, x + hw * .78, y1 - .9, y1 - .45, F + .02, K); bid('tatah', 'hitam', x - hw * .52, x + hw * .52, y1 - .45, y1, F + .02, K)
            e = min(.12, hw * .22); bid('tatah', 'amber', x - hw + e, x + hw - e, y0 + e, y1 - .9 - e, F + .035, K, 'uv'); bid('tatah', 'amber', x - hw * .78 + e, x + hw * .78 - e, y1 - .9 - e, y1 - .45 - e, F + .035, K); bid('tatah', 'amber', x - hw * .52 + e, x + hw * .52 - e, y1 - .45 - e, y1 - e, F + .035, K)
        s = x2 + d2 + .18; panel((d + x2 - d2) / 2, .30, hp + .5, hp + 2.4, K1); panel(s + .75, .52, yl + .15, yp - .5, K2); panel((s + 1.4 + w) / 2, (w - s - 1.4) * .32, yl + .15, yp - .5, K2)
        puncak_masaa(w, H, yp, (1, 1))

    def ambang():
        """balok sisi barat Mas'a di atas bukaan ke ruang masjid, per petak tiang: pagar balkon hitam-emas, konsol batu di kiri-kanan tiap tiang, pita lubang hawa. awal = sisi bawah, tinggi = plafon,
        sayap = jarak konsol dari as tiang, dalam = tonjolan konsol, pelipit = tinggi pita atas"""
        w, H, y0, xk, d, yp = p['bentang'] / 2, p['tinggi'], p['awal'], p['bentang'] / 2 - p['sayap'], p['dalam'], p['pelipit']; F = .10; hr = (yp - y0) * .62
        rel('lantai', '', 0, w, [(0, y0), (F + .16, y0), (F + .16, y0 + .16), (F, y0 + .20)], [(1, 3), (1, 3), None], bahan='marmer'); bid('pagar', 'pagar', 0, w, y0 + .20, y0 + hr, F, K2, 'xv', [-w, w]); rel('rel', '', 0, w, [(F, y0 + hr), (F + .10, y0 + hr + .01), (F + .10, y0 + hr + .09), (F, y0 + hr + .10)], [(1, 3), None, None], bahan='marmer')
        bid('muka', 'marmer_dinding', 0, w, y0 + hr, yp, F, K2, 'xy', [-w, w, y0 + hr, y0 + hr + 2 * w]); bid('muka', 'pagar', 0, w, y0, yp, F, [None, None, (1, 1)], 'xv', [-w, w])
        ko = lambda j: (F + .02 + (d - .02) * (1 - math.cos(math.pi * j / 16)) ** 1.0, y0 - .02 + (yp - y0) * j / 8)     # garis depan konsol: melengkung keluar ke atas
        orn('konsol', 'putih', lambda i, j: (xk - .15 + .30 * i, ko(j)[1], ko(j)[0]), 1, 8, [(1, 8), (1, 3), None], (0, -.3, 1), halus=False)
        for s in (1, -1): orn('konsol', 'putih', lambda i, j, s=s: (xk + s * .15, ko(j)[1], F + (ko(j)[0] - F) * i), 1, 8, [(1, 8), (1, 3), None], (s, 0, 0))
        for m in range(2): orn('konsol', 'emas', lambda i, j, m=m: (xk - .10 + .14 * m + .06 * i, ko(j)[1], ko(j)[0] + .008), 1, 8, [(1, 6), None, None], (0, -.3, 1))
        puncak_masaa(w, H, yp, (1, 1))

    def segi8(nama, uv, prof, kisi, peta='p', bahan=OR, arah=('r', 0, 0)):
        """benda putar bersegi delapan dengan muka menghadap sumbu: prof = [(jari-jari luar, tinggi)]; seperempatnya setengah muka, satu muka penuh, setengah muka"""
        T8 = math.pi / 8; ar = ((0, math.cos(T8)), (T8, 1), (3 * T8, 1), (math.pi / 2, math.cos(T8)))
        tambah(nama, bahan, uv, lambda i, j: (prof[j][0] * ar[i][1] * math.cos(ar[i][0]), prof[j][1], prof[j][0] * ar[i][1] * math.sin(ar[i][0])), 3, len(prof) - 1, kisi, arah, peta)

    def maqam():
        """kurungan emas Maqam Ibrahim di atas alas marmernya: kaki berukir, tiang sudut, muka berlengkung dengan ukiran kerawang, pelipit, atap segi delapan, tambur
        beralur, kubah kecil, dan puncak bersabit. bentang = garis tengah luar kurungan, awal = tinggi alas, tinggi = sisi bawah pelipit, garis = garis tengah tambur, puncak = ujung sabit"""
        R, y0, y1, rt, ya = p['bentang'] / 2, p['awal'], p['tinggi'], p['garis'] / 2, p['puncak']; T8 = math.pi / 8; ab, h = R * math.cos(T8), R * math.sin(T8)
        if ya < y1 + 1.2: raise ValueError('puncak kurungan terlalu rendah')
        kaki = [(R + .12, y0), (R + .12, y0 + .06), (R + .06, y0 + .10), (R + .02, y0 + .12)]; segi8('kaki', 'emas', kaki, [(3, 3), (3, 1), None]); segi8('kaki', 'kerawang', [(R + .02, y0 + .12), (R + .02, y0 + .34)], [(3, 1), (3, 1), None], 'uv')
        segi8('kaki', 'emas', [(R + .02, y0 + .34), (R + .05, y0 + .37), (R - .03, y0 + .40)], [(3, 2), None, None])
        ys, yt = y0 + .40, y1 - .20                                    # bukaan lengkung: dari kaki sampai di bawah pita ukiran
        for k, q in enumerate((0.0, math.pi / 4, math.pi / 2)):
            c, s = math.cos(q), math.sin(q); w = h - .045; yl = yt - .46
            def muka(x, y, e, c=c, s=s): return ((ab + e) * c - x * s, y, (ab + e) * s + x * c)
            def bukaan(t, tanda):                                     # tepi lengkung berkelopak; t 0 = kaki, 1 = puncak
                if t < .3: return (tanda * w, ys + (yl - ys) * t / .3)
                a = (t - .3) / .7 * math.pi / 2; rr = .86 + .14 * math.sqrt(abs(math.cos(4 * a))); return (tanda * w * rr * math.cos(a) if t < 1 else 0.0, yl + (yt - .05 - yl) * rr * math.sin(a))
            for tanda in ((1,) if k == 0 else (1, -1) if k == 1 else (-1,)):
                def kerawang(i, j, tanda=tanda, muka=muka):
                    t = i / 24; x, y = bukaan(t, tanda); xo, yo = (tanda * h, ys + (yt - ys) * min(1, t / .55)) if t < .55 else (tanda * h * max(0, 1 - (t - .55) / .45), yt); return muka(x + (xo - x) * j, y + (yo - y) * j, 0)
                tambah('lengkung', OR, 'emas', kerawang, 24, 1, [(24, 1), (8, 1), None], (c, 0, s))
                def bibir(i, j, tanda=tanda, muka=muka): x, y = bukaan(i / 24, tanda); return muka(x, y, -.03 + .045 * j)
                tambah('bibir', OR, 'emas_tua', bibir, 24, 1, [(24, 1), None, None], (-tanda * (-s) - 0.0, -.4, -tanda * c))
        for q in (T8, 3 * T8):
            tg = [(.045, ys), (.045, ys + .08), (.028, ys + .12), (.028, yt - .14), (.045, yt - .10), (.05, yt)]
            putar('tiang', OR, 'emas', tg, [(6, 5), None, None], pusat=(R * math.cos(q), R * math.sin(q)), sudut=(0, 2 * math.pi), n=6, halus=False); putar('tiang', OR, 'emas', [tg[0], tg[-1]], [None, (4, 1), None], pusat=(R * math.cos(q), R * math.sin(q)), sudut=(0, 2 * math.pi), n=4, halus=False)
        segi8('pita', 'kerawang', [(R + .01, yt), (R + .01, y1)], [(3, 1), (3, 1), None], 'uv')
        segi8('pelipit', 'emas', [(R + .01, y1), (R + .06, y1 + .02), (R + .12, y1 + .06), (R + .12, y1 + .13), (R + .08, y1 + .15)], [(3, 4), (3, 2), None]); segi8('badan', 'emas', [(R, y0), (R, y1), (R + .12, y1 + .10)], [None, None, (3, 2)])
        yc = y1 + .15; yd = yc + .30; ye = yd + .30
        segi8('atap', 'emas_muda', [(R + .08, yc), (R * .78, yc + .10), (rt + .10, yd - .04), (rt + .04, yd)], [(3, 3), (3, 3), (3, 1)])
        putar('tambur', OR, 'emas', [(rt + .05, yd - .02), (rt + .05, yd + .05), (rt, yd + .07)], [(8, 2), (4, 2), None], n=8, halus=False)
        tambah('tambur', OR, 'emas_muda', lambda i, j: ((rt + (.012 if i % 2 else -.006)) * math.cos(math.pi / 2 * i / 24), yd + .07 + (ye - yd - .12) * j, (rt + (.012 if i % 2 else -.006)) * math.sin(math.pi / 2 * i / 24)), 24, 1, [(24, 1), (4, 1), (2, 1)], ('r', 0, 0))
        putar('tambur', OR, 'emas', [(rt, ye - .05), (rt + .035, ye - .03), (rt + .035, ye + .01), (rt - .01, ye + .02)], [(8, 3), (4, 2), None], n=8, halus=False)
        kb = [((rt - .01) * math.cos(a * math.pi / 16) + .0001, ye + .02 + (rt * 1.02) * math.sin(a * math.pi / 16)) for a in range(9)]; putar('kubah', OR, 'emas_muda', kb, [(8, 7), (4, 4), (2, 2)], n=8)
        yk = ye + .02 + rt * 1.02; d = ya - .16 - yk
        ujung = [(.045, yk - .01), (.02, yk + d * .16), (.055, yk + d * .32), (.018, yk + d * .48), (.040, yk + d * .62), (.013, yk + d * .74), (.028, yk + d * .86), (.0001, yk + d)]; putar('puncak', OR, 'emas', ujung, [(4, 14), (3, 7), None], n=6); putar('puncak', OR, 'emas', [(.04, yk), (.0001, yk + d)], [None, None, (1, 1)], n=2, halus=False)
        def sabit(i, j, z): a = -math.pi / 2 + i / 10 * math.radians(148); g = .022 * math.sin(math.pi * (1 - i / 10) / 2 + .02) + .001; r = .075 + (g if j else -g); return (r * math.cos(a), ya - .085 + r * math.sin(a), z)
        tambah('sabit', OR, 'emas', lambda i, j: sabit(i, j, .008), 10, 1, [(8, 1), (4, 1), None], (0, 0, 1)); tambah('sabit', OR, 'emas', lambda i, j: (sabit(i, 1, 0)[0], sabit(i, 1, 0)[1], .008 * j), 10, 1, [(8, 1), None, None], (.6, -.6, 0))

    def lentera_hijr():
        """lentera emas berkaca hijau di atas dinding Hijir Ismail. y = 0 di atas dinding; tinggi = tinggi seluruhnya, garis = garis tengah badan kaca, awal = tinggi kaki sampai badan kaca, pelipit = tinggi badan kaca"""
        H, r, y0, hk = p['tinggi'], p['garis'] / 2, p['awal'], p['pelipit']; y1 = y0 + hk
        if y1 + .3 > H: raise ValueError('badan kaca terlalu tinggi')
        kaki = [(.26, 0), (.26, .04), (.21, .07), (.17, .12), (.08, .17), (.045, .24), (.05, y0 * .36), (.095, y0 * .42), (.05, y0 * .48), (.04, y0 * .62), (.05, y0 * .74), (.10, y0 * .80), (.07, y0 * .85), (r * .55, y0 * .92), (r * .95, y0 - .02), (r + .03, y0)]
        putar('kaki', OR, 'emas', kaki, [(5, 26), (3, 12), None], n=8); putar('kaki', OR, 'emas', [(.24, 0), (.06, .16), (.05, y0 * .84), (r, y0)], [None, None, (2, 3)], n=2, halus=False)
        segi8('kaca', '', [(r - .025, y0 + .02), (r - .025, y1)], [(3, 1), (3, 1), (3, 1)], bahan='lampu_hijau')
        for a, b in ((y0, y0 + .07), (y0 + hk * .24, y0 + hk * .24 + .035), (y1 - .07, y1)): segi8('sabuk', 'emas', [(r - .03, a), (r + .02, a + .01), (r + .02, b - .01), (r - .03, b)], [(3, 3), (3, 1) if a != y0 + hk * .24 else None, None])
        for q in (math.pi / 8, 3 * math.pi / 8): putar('rusuk', OR, 'emas', [(.022, y0 + .05), (.022, y1 - .05)], [(4, 1), (3, 1), None], pusat=((r - .01) * math.cos(q), (r - .01) * math.sin(q)), sudut=(0, 2 * math.pi), n=4, halus=False)
        d = H - y1; atap = [(r + .05, y1), (r + .06, y1 + d * .08), (r * .92, y1 + d * .14), (r * .80, y1 + d * .28), (r * .42, y1 + d * .44), (.05, y1 + d * .52), (.03, y1 + d * .62), (.055, y1 + d * .70), (.02, y1 + d * .78), (.032, y1 + d * .85), (.008, y1 + d * .93), (.0001, H)]
        putar('atap', OR, 'emas', atap, [(5, 16), (3, 7), None], n=8); putar('atap', OR, 'emas', [(r + .05, y1), (r * .42, y1 + d * .44), (.0001, H)], [None, None, (2, 2)], n=2, halus=False)

    def gerbang_hijr():
        """gerbang rendah berdaun dua di celah Hijir Ismail, tertutup: bentang = lebar celah, awal dan puncak = tinggi di tepi dan di tengah, tebal = tebal bingkai.
        Separuh kanannya satu daun; tools/blender/build_tahap1.py mengambil satu daun saja lalu membukanya ke dalam"""
        w, ya, yb, t = p['bentang'] / 2 - .02, p['awal'], p['puncak'], p['tebal'] / 2; b = .075
        atas = lambda f: ya + (yb - ya) * (.5 + .5 * math.cos(math.pi * min(1, f * 1.06))) ** .8           # tepi atas melengkung, tertinggi di pertemuan kedua daun
        def tinggi(x): return atas(x / w)
        tambah('isi', OR, 'kisi_emas', lambda i, j: (.01 + b * .6 + (w - .01 - 1.2 * b) * i / 10, .06 + b * .6 + (tinggi(.01 + b * .6 + (w - .01 - 1.2 * b) * i / 10) - .06 - 1.4 * b) * j, t * .35), 10, 1, [(10, 1), (3, 1), (1, 1)], (0, 0, 1), 'xy', [0, w, 0, yb], True)
        bingkai = [(0, .5), (0, 1), (1, 1), (1, .5)]                   # penampang bingkai: (dari tepi luar ke dalam, tonjolan)
        tambah('atas', OR, 'emas_tua', lambda i, j: (.01 + (w - .01) * i / 10, tinggi(.01 + (w - .01) * i / 10) - b * bingkai[j][0], t * (bingkai[j][1] * 2 - 1)), 10, 3, [(10, 3), (3, 2), None], (0, .5, 1))
        for x0, x1 in ((.01, .01 + b), (w - b, w)): tambah('tegak', OR, 'emas_tua', lambda i, j, x0=x0, x1=x1: (x0 + (x1 - x0) * bingkai[j][0], .06 + (min(tinggi(x0), tinggi(x1)) - .10) * i, t * (bingkai[j][1] * 2 - 1)), 1, 3, [(1, 3), None, None], (0, 0, 1))
        for y in (.06, .62): tambah('datar', OR, 'emas_tua', lambda i, j, y=y: (.01 + (w - .01) * i, y + b * bingkai[j][0], t * (bingkai[j][1] * 2 - 1)), 1, 3, [(1, 3), None, None], (0, 0, 1))
        for y in (.62 + b + .04,): putar('gagang', OR, 'emas', [(.0001, y), (.05, y + .02), (.05, y + .10), (.0001, y + .12)], [(4, 3), None, None], pusat=(.12, t), sudut=(0, math.pi), n=4, halus=False)

    def lengkung_runcing(r, naik, t, b=0.0):
        """titik lengkung runcing dua pusat (setengah kanan): t 0 = kaki, 1 = puncak; b = digeser ke luar sejauh itu"""
        c = (naik * naik - r * r) / (2 * r); R = r + c + b; a = math.acos(max(-1, min(1, c / R))) * t; return max(0.0, R * math.cos(a) - c), R * math.sin(a)

    def serambi():
        """satu petak dinding depan serambi Utsmani: lengkung runcing batu pasir di antara dua tiang, batu lengkung, batang pengikat putih di kakinya, pelipit, dan mercon
        bertingkat tiga di puncaknya. z = 0 di tengah tebal dinding. bentang = jarak tiang, awal = tinggi kaki lengkung, puncak = puncak lengkung, tinggi = sisi atas dinding,
        kaki = setengah lebar kaki lengkung, batu = lebar batu lengkung, pelipit = tinggi mercon, sel = jumlah mercon per petak"""
        w, y0, H, d, r, b = p['bentang'] / 2, p['awal'], p['tinggi'], p['tebal'] / 2, p['bentang'] / 2 - p['kaki'], p['batu']; naik = p['puncak'] - y0; N = 12; kot = [-w, w, y0 - .4, H + .4]
        if naik <= r: raise ValueError('lengkung harus lebih tinggi daripada setengah bukaannya supaya runcing')
        if lengkung_runcing(r, naik, 1, b)[1] + y0 > H - .2: raise ValueError('batu lengkung menabrak pelipit')
        def tepi(t): return (w, y0 + (H - y0) * t * 2) if t <= .5 else (w * (2 - 2 * t), H)
        def muka(i, j, z): x, y = lengkung_runcing(r, naik, i / N); X, Y = tepi(i / N); return (x + (X - x) * j, y0 + y + (Y - y0 - y) * j, z)
        def batu(i, j, z): x, y = lengkung_runcing(r, naik, i / N, b * j); return (x, y0 + y, z)
        for s, kis in ((1, [(12, 1), (6, 1), (4, 1)]), (-1, [(12, 1), (4, 1), None])):
            tambah('dinding', 'pasir', 'pasir', lambda i, j, s=s: muka(i, j, s * d), N, 1, kis, (0, 0, s), 'xy', kot)
            tambah('batu', OR, 'lengkung_pasir', lambda i, j, s=s: batu(i, j, s * (d + .05)), N, 1, [(12, 1), (6, 1) if s > 0 else None, None], (0, 0, s), 'us')
            tambah('bibir_batu', OR, 'pasir_muda', lambda i, j, s=s: (*batu(i, 1, 0)[:2], s * (d + .05 * j)), N, 1, [(12, 1), None, None], (0, 1, 0))
        tambah('sisi_dalam', 'pasir', 'pasir', lambda i, j: (*batu(i, 0, 0)[:2], (d + .05) * (2 * j - 1)), N, 1, [(12, 1), (6, 1), (4, 1)], (-1, -1, 0), 'xy', kot)
        q = .045; penampang = [(-q, -q), (q, -q), (q, q), (-q, q), (-q, -q)]                                          # batang pengikat di kaki lengkung
        tambah('batang', OR, 'putih', lambda i, j: ((r + .1) * i, y0 + .10 + penampang[j][0], penampang[j][1]), 1, 4, [(1, 4), None, None], (0, 0, 1)); tambah('batang', OR, 'putih', lambda i, j: ((r + .1) * i, y0 + .055 + .09 * j, .05), 1, 1, [None, (1, 1), None], (0, 0, 1))
        for s in (1, -1):
            pr = [(0, H - .22), (.07, H - .18), (.07, H - .10), (.13, H - .05), (.13, H + .06), (-.02, H + .06)]; tambah('pelipit', OR, 'pasir_muda', lambda i, j, s=s: (w * i, pr[j][1], s * (d + pr[j][0])), 1, 5, [(1, 5), (1, [0, .6, 1]) if s > 0 else None, None], (0, .3, s))
        tambah('puncak', OR, 'pasir_muda', lambda i, j: (w * i, H + .06, (d + .02) * (2 * j - 1)), 1, 1, [(1, 1)] * 3, (0, 1, 0))
        hm, n, e = p['pelipit'], int(round(p['sel'])), .11; sp = p['bentang'] / n; g = [(.46, 0), (.46, .09), (.20, .20), (.17, .29), (.40, .42), (.42, .55), (.24, .66), (.16, .70), (.14, .78), (.002, 1)]
        for k in range(n // 2):
            cx = sp * (k + .5); titik = lambda i, j, z, cx=cx: (cx + sp * g[i][0] * (2 * j - 1), H + .06 + hm * g[i][1], z)
            for s, kis in ((1, [(9, 1), ([0, 2 / 9, 5 / 9, 1], 1), None]), (-1, [(9, 1), None, None])): tambah('mercon', 'pasir', 'pasir', lambda i, j, s=s, titik=titik: titik(i, j, d - .13 + s * e), 9, 1, kis, (0, 0, s), 'xy', [-w, w, H, H + 4.7])
            for s in (0, 1): tambah('mercon', OR, 'pasir_muda', lambda i, j, s=s, titik=titik: titik(i, s, d - .13 + e * (2 * j - 1)), 9, 1, [(9, 1), None, None], (2 * s - 1, .4, 0))
        tambah('mercon_jauh', OR, 'pasir_muda', lambda i, j: (w * i, H + .06 + hm * .6 * j, d - .13), 1, 1, [None, None, (1, 1)], (0, 0, 1))

    def serambi_kubah():
        """atap satu petak serambi Utsmani: langit-langit putih berlubang bundar, kubah dangkal di dalam, dan kubah putih landai berpucuk di luar. Petaknya di z = -dalam .. 0;
        bentang = jarak tiang, awal = tinggi langit-langit, tinggi = sisi atas atap, sayap = jari-jari kubah luar, puncak = tinggi ujung kubah (tanpa pucuknya)"""
        w, zc, R, y0, H, ya = p['bentang'] / 2, -p['dalam'] / 2, p['sayap'], p['awal'], p['tinggi'], p['puncak']; ri = R - .15; sud = (-math.pi / 2, math.pi / 2); T = 12
        if R > min(w, -zc) - .02: raise ValueError('kubah lebih lebar daripada petaknya')
        def langit(i, j):
            a = sud[0] + math.pi * i / T; c, s = math.cos(a), math.sin(a); k = min(w / max(1e-9, abs(c)), -zc / max(1e-9, abs(s))); q = ri + (k - ri) * j; return (max(0.0, q * c), y0, zc + q * s)
        tambah('langit', OR, 'putih', langit, T, 1, [(12, 1), (4, 1), None], (0, -1, 0))
        dalam = [(ri * math.cos(a * math.pi / 12) + .0001, y0 + (H - .1 - y0) * math.sin(a * math.pi / 12)) for a in range(7)]; putar('kubah_dalam', OR, 'putih', dalam, [(8, 5), (4, 2), None], pusat=(0, zc), sudut=sud, n=8, arah=(0, -1, 0))
        putar('tambur', OR, 'putih', [(R + .14, H - .02), (R + .14, H + .20), (R + .02, H + .26)], [(12, 2), (6, 2), None], pusat=(0, zc), sudut=sud, n=12, halus=False)
        h = ya - H - .24; luar = [(R * a + .0001, H + .24 + h * b) for a, b in ((1, 0), (.96, .13), (.85, .34), (.68, .56), (.48, .75), (.28, .89), (.11, .97), (0, 1))]
        putar('kubah', OR, 'kubah_serambi', luar, [(16, 8), (8, 4), (4, 3)], pusat=(0, zc), sudut=sud, n=16)
        putar('pucuk', OR, 'emas_tua', [(.05, ya - .03), (.05, ya + .06), (.10, ya + .14), (.04, ya + .22), (.03, ya + .30), (.065, ya + .37), (.02, ya + .44), (.0001, ya + .66)], [(4, 7), None, None], pusat=(0, zc), sudut=sud, n=4, halus=False)

    def serambi_tiang():
        """tiang marmer ramping serambi Utsmani: alas batu hitam, umpak bergelang, batang sedikit meruncing, kepala bersegi yang melebar, dan papan persegi. tinggi = sampai papan, kaki = jari-jari batang"""
        H, r = p['tinggi'], p['kaki']; a = r + .15; ha = p['awal']
        for x0, z0, x1, z1, ar in ((0, a, a, a, (0, 0, 1)), (a, 0, a, a, (1, 0, 0))): tambah('alas', OR, 'gelap', lambda i, j, q=(x0, z0, x1, z1): (q[0] + (q[2] - q[0]) * i, ha * j, q[1] + (q[3] - q[1]) * i), 1, 1, [(1, 1)] * 3, ar)
        tambah('alas', OR, 'gelap', lambda i, j: (a * i, ha, a * j), 1, 1, [(1, 1), (1, 1), None], (0, 1, 0))
        putar('umpak', 'marmer', '', [(a - .01, ha), (a - .01, ha + .08), (r + .10, ha + .13), (r + .11, ha + .19), (r + .04, ha + .24), (r + .05, ha + .30), (r, ha + .34)], [(4, 6), (3, 2), None], n=4, halus=False)
        yk = H - .78; putar('batang', 'marmer', '', [(r, ha + .3), (r * .98, H * .5), (r * .84, yk)], [(4, 2), (3, 1), (2, 1)], n=4)
        putar('gelang', 'marmer', '', [(r * .84, yk - .03), (r + .03, yk), (r + .03, yk + .06), (r * .86, yk + .09)], [(4, 3), None, None], n=4, halus=False)
        segi8('kepala', 'putih', [(r * .92, yk + .08), (r * .98, yk + .24), (r + .06, yk + .40), (r + .10, yk + .42), (r + .22, yk + .62)], [(3, 4), ([0, 1], 1), ([0, 1], 1)])
        b = r + .20
        for x0, z0, x1, z1, ar in ((0, b, b, b, (0, 0, 1)), (b, 0, b, b, (1, 0, 0))): tambah('papan', OR, 'putih', lambda i, j, q=(x0, z0, x1, z1): (q[0] + (q[2] - q[0]) * i, H - .16 + .16 * j, q[1] + (q[3] - q[1]) * i), 1, 1, [(1, 1), (1, 1), None], ar)
        tambah('papan', OR, 'putih', lambda i, j: (b * i, H - .16, b * j), 1, 1, [(1, 1), None, None], (0, -1, 0))

    def serambi_pilar():
        """pilar batu pasir persegi yang berdiri setiap tiga lengkung dan di tiap sudut serambi Utsmani, sampai setinggi dinding: alas hitam dan tiga tiang tempel marmer hitam di muka
        dindingnya. kaki = setengah lebar, tinggi = sisi atas, awal = tinggi alas, gantung dan puncak = ujung bawah dan atas tiang tempel"""
        a, H, ha = p['kaki'], p['tinggi'], p['awal']; e = a + .04; satu = [(1, 1), (1, 1), None]; mm = ((0, 1, (0, 0, 1), 'xy'), (1, 0, (1, 0, 0), 'zy'))
        for mx, mz, ar, peta in mm:
            tambah('badan', 'pasir', 'pasir_pilar', lambda i, j, mx=mx: (a if mx else a * i, ha + (H - ha) * j, a * i if mx else a), 1, 1, satu, ar, peta, [-a, a, 0, H])
            tambah('badan_jauh', 'pasir', 'pasir_pilar', lambda i, j, mx=mx: (a if mx else a * i, H * j, a * i if mx else a), 1, 1, [None, None, (1, 1)], ar, peta, [-a, a, 0, H])
            tambah('alas', OR, 'gelap', lambda i, j, mx=mx: (e if mx else e * i, ha * j, e * i if mx else e), 1, 1, satu, ar)
        tambah('alas', OR, 'gelap', lambda i, j: (e * i, ha, e * j), 1, 1, [(1, 1), None, None], (0, 1, 0))
        for x, s0, s1 in ((0, 0, math.pi / 2), (a * .62, 0, math.pi)):
            putar('tempel', OR, 'gelap', [(.09, p['gantung']), (.09, p['puncak'])], [(8 if x else 4, 1), (2, 1), None], pusat=(x, a), sudut=(s0, s1), n=8, halus=False)
            tambah('tempel', OR, 'gelap', lambda i, j, x=x: ((x + .09 * (2 * i - 1)) if x else .09 * i, p['gantung'] + (p['puncak'] - p['gantung']) * j, a + .015), 1, 1, [None, None, (1, 1)], (0, 0, 1))

    # ---------- lift, tangga dan eskalator Masjidil Haram (dirakit build_vertikal_haram.py). Sumbu: +z = arah naik (eskalator, anak tangga) atau muka luar (lift)
    T30 = math.tan(math.pi / 6); LB = .6                          # kemiringan eskalator, dan setengah lebar anak tangganya
    PROFIL_ESK = [(LB + .01, -.28), (LB + .01, .19), (LB + .04, .22), (.86, .22), (.90, .18), (.90, -.62)]      # penampang badan: plat sisi dalam, papan atas, selubung luar
    KARET = [(.0, -.022), (.034, -.022), (.046, .012), (.028, .038), (0, .042), (-.028, .038), (-.046, .012), (-.034, -.022), (0, -.022)]; XR, YR = LB + .11, .98

    def esk_anak():
        """satu anak tangga eskalator: pijakan beralur bertepi kuning dan muka depan melengkung. Garis tepi depannya tepat di garis naik. tinggi = tinggi antarlantai, lengan = jumlah anak tangga"""
        r = p['tinggi'] / p['lengan']; t = r / T30; K = [-LB, LB, 0, t]
        tambah('pijakan', 'langkah', 'alur', lambda i, j: (LB * i, 0, t * j), 1, 1, K2, (0, 1, 0), 'xz', K)
        tambah('muka', 'langkah', 'alur_tegak', lambda i, j: (LB * i, -r * (1 - j / 4), .035 * math.sin(math.pi * j / 8)), 1, 4, [(1, 4), (1, 1), None], (0, 0, -1), 'xy', [-LB, LB, -r, 0], True)
        tambah('jauh', 'langkah', 'alur', lambda i, j: (LB * i, r * (j - 1), t * j), 1, 1, [None, None, (1, 1)], (0, 1, -1), 'xz', K)

    def esk_badan():
        """satu ruas badan eskalator miring 30 derajat: pagar kaca, pegangan karet, plat sisi, dan selubung bawah. tinggi = tinggi antarlantai, lengan = jumlah ruas"""
        r = p['tinggi'] / p['lengan']; t = r / T30
        def ruas(nama, bahan, uv, a, b, kisi, arah): q = PROFIL_ESK[a:b + 1]; tambah(nama, bahan, uv, lambda i, j: (q[j][0], q[j][1] + r * i, t * i), 1, len(q) - 1, kisi, arah)
        ruas('sisi', OR, 'baja_gelap', 0, 1, K2, (-1, 0, 0)); ruas('papan', OR, 'baja', 1, 4, [(1, 3), (1, [0, 1]), (1, [0, 1])], (0, 1, 0)); ruas('selubung', OR, 'putih', 4, 5, K3, (1, 0, 0))
        tambah('bawah', OR, 'putih', lambda i, j: (.9 * j, -.62 + r * i, t * i), 1, 1, K3, (0, -1, 0))
        tambah('kaca', 'kaca_esk', '', lambda i, j: (XR, .22 + (YR - .24) * j + r * i, t * i), 1, 1, K3, (1, 0, 0))
        tambah('pegangan', OR, 'karet', lambda i, j: (XR + KARET[j][0], YR + KARET[j][1] + r * i, t * i), 1, 8, [(1, 8), (1, [0, .25, .5, .75, 1]), (1, [0, .5, 1])], (0, 1, 0))
        for s in (-1, 1): tambah('jepit', OR, 'baja', lambda i, j, s=s: (XR + .006 * s, .22 + (YR - .24) * j + .03 * T30 * i, .03 * i), 1, 1, K1, (s, 0, 0))

    def esk_ujung():
        """ujung eskalator: pilar = 0 kaki, 1 puncak. Dari garis miring melandai ke datar, pegangan karet berbalik setengah lingkaran, lalu pelat sisir dan pelat lantai. dalam = panjang bagian datar pelat"""
        s, b, L = 1 if p['pilar'] > .5 else -1, .42, .72; naik = lambda q: s * T30 * (min(q, b) - min(q, b) ** 2 / (2 * b)); Q = [b * i / 5 for i in range(6)] + [L]; n = len(Q) - 1
        def ruas(nama, uv, a, k, kisi, arah): q = PROFIL_ESK[a:k + 1]; tambah(nama, OR, uv, lambda i, j: (q[j][0], max(0, q[j][1] + naik(Q[i])), s * Q[i]), n, len(q) - 1, kisi, arah)
        ruas('sisi', 'baja_gelap', 0, 1, [(n, 1), (2, 1), None], (-1, 0, 0)); ruas('papan', 'baja', 1, 4, [(n, 3), (2, [0, 1]), (1, [0, 1])], (0, 1, 0)); ruas('selubung', 'putih', 4, 5, [(n, 1), (2, 1), (1, 1)], (1, 0, 0))
        hd, hr = .22 + naik(b), YR + naik(b); R = (hr - hd - .05) / 2; yc = hr - R
        tambah('tutup', OR, 'baja', lambda i, j: (LB + .01 + (.29) * i, hd * j, s * L), 1, 1, K2, (0, 0, s))
        jalur = [(q, YR + naik(q)) for q in Q] + [(L + R * math.sin(a), yc + R * math.cos(a)) for a in (math.pi * k / 10 for k in range(1, 11))] + [(L - .55, hd + .05) if s < 0 else (L - .35, hd - .05)]; m = len(jalur) - 1
        def arah2(i): (a0, b0), (a1, b1) = jalur[max(0, i - 1)], jalur[min(m, i + 1)]; d = math.hypot(a1 - a0, b1 - b0); return (a1 - a0) / d, (b1 - b0) / d
        def pegangan(i, j): q, y = jalur[i]; dq, dy = arah2(i); x, k = KARET[j]; return (XR + x, y + k * dq, s * (q - k * dy))
        # muka karet: separuh atas (menjauhi sumbu lengkung) dan separuh bawah dibuat terpisah supaya arah mukanya pasti
        for nama, js in (('atas', (2, 3, 4, 5, 6)), ('bawah', (6, 7, 8, 1, 2))):
            for a0, a1, ar in ((0, 6, (0, 1, 0)), (6, 11, (0, .7, s)), (11, m, (0, -.7, s))):
                ar2 = ar if nama == 'atas' else tuple(-v for v in ar); k = a1 - a0
                tambah('pegangan_' + nama, OR, 'karet', lambda i, j, a0=a0, js=js: pegangan(a0 + i, js[j]), k, len(js) - 1, [(k, 4), (min(3, k), 2) if nama == 'atas' else (min(3, k), 1), (1, 1) if nama == 'atas' and a0 == 0 else None], ar2)
        tambah('kaca', 'kaca_esk', '', lambda i, j: (XR, (.22 + (YR - .24) * j) + naik(Q[i]), s * Q[i]), n, 1, [(n, 1), (2, 1), (1, 1)], (1, 0, 0))
        tambah('kaca', 'kaca_esk', '', lambda i, j: (XR, yc + (R - .02) * math.cos(math.pi * i / 10) * j, s * (L + (R - .02) * math.sin(math.pi * i / 10) * j)), 10, 1, [(10, 1), (5, 1), None], (1, 0, 0))
        D = p['dalam']; e = .014
        tambah('sisir', OR, 'sisir', lambda i, j: (LB * i, e, s * .22 * j), 1, 1, K2, (0, 1, 0), 'xz', [-LB, LB, 0, s * .22])
        tambah('pelat', OR, 'pelat', lambda i, j: (.9 * i, e, s * (.22 + (D - .22) * j)), 1, 1, K3, (0, 1, 0), 'xz', [-.9, .9, .22 * s, D * s])
        tambah('bibir', OR, 'baja', lambda i, j: (.9 * i, e * (1 - j), s * (D + .02 * j)), 1, 1, K1, (0, 1, s))

    def tangga_anak():
        """satu anak tangga marmer dengan hidung membulat, dua garis antiselip dan sisi bawah miring. y = 0 di pijakan. bentang = lebar, tinggi dan garis = tinggi dan panjang mendatar satu ruas, lengan = jumlah anak tangga, tebal = tebal pelat di bawahnya"""
        w, r, t, tb = p['bentang'] / 2, p['tinggi'] / p['lengan'], p['garis'] / p['lengan'], p['tebal']; K = [-w, w, 0, t]
        tambah('pijakan', OR, 'marmer', lambda i, j: (w * i, 0, t * j), 1, 1, K2, (0, 1, 0), 'xz', K)
        hidung = [(0, 0), (-.018, -.003), (-.028, -.014), (-.028, -.026), (-.018, -.037), (0, -.042)]
        tambah('hidung', OR, 'marmer_muda', lambda i, j: (w * i, hidung[j][1], hidung[j][0]), 1, 5, [(1, 5), None, None], (0, 0, -1), halus=True)
        tambah('tegak', OR, 'tegak', lambda i, j: (w * i, -r + (r - .04) * j, 0), 1, 1, K1, (0, 0, -1), 'uv'); tambah('tegak', OR, 'tegak', lambda i, j: (w * i, -r * (1 - j), 0), 1, 1, [None, (1, 1), None], (0, 0, -1), 'uv')
        for a in (.035, .075): tambah('antiselip', OR, 'gelap', lambda i, j, a=a: ((w - .08) * i, .0025, a + .022 * j), 1, 1, K2, (0, 1, 0))
        tambah('antiselip', OR, 'gelap', lambda i, j: ((w - .08) * i, r * (.08 + .13 * j - 1) + .012, t * (.08 + .13 * j)), 1, 1, [None, None, (1, 1)], (0, 1, -1))
        tambah('jauh', OR, 'tegak', lambda i, j: (w * i, r * (j - 1), t * j), 1, 1, [None, None, (1, 1)], (0, 1, -1), 'uv')
        tambah('bawah', OR, 'putih', lambda i, j: (w * i, -r - tb + r * j, t * j), 1, 1, K3, (0, -1, 0))

    def tangga_pagar():
        """satu meter pagar: induk marmer berpelipit, empat jeruji kuningan bubutan, dan pegangan membulat. Digambar datar; di tangga dimiringkan permainan. tinggi = sisi atas pegangan, kaki = setengah tebal induk, awal = tinggi induk, dalam = dalamnya di bawah garis"""
        H, k, a, d = p['tinggi'], p['kaki'], p['awal'], p['dalam']; h = .5
        induk = [(k, -d), (k, a - .06), (k + .015, a - .05), (k + .015, a - .015), (k - .01, a), (0, a)]
        tambah('induk', OR, 'marmer_muda', lambda i, j: (induk[j][0], induk[j][1], h * i), 1, 5, [(1, 5), (1, [0, .8, 1]), (1, [0, .8, 1])], (1, .3, 0)); tambah('induk', OR, 'putih', lambda i, j: (k * j, -d, h * i), 1, 1, K2, (0, -1, 0))
        gagang = [(0, H - .062), (.022, H - .060), (.036, H - .04), (.036, H - .018), (.022, H - .003), (0, H)]
        tambah('pegangan', OR, 'emas', lambda i, j: (gagang[j][0], gagang[j][1], h * i), 1, 5, [(1, 7), (1, 3), (1, [0, .5, 1])], (1, .2, 0), halus=True)
        b, g = a, H - .062; prof = [(.020, b), (.020, b + .025), (.010, b + .05), (.010, b + .16), (.020, b + .22), (.024, b + .27), (.012, b + .34), (.010, g - .14), (.016, g - .10), (.010, g - .06), (.010, g)]
        for z in (.125, .375):
            putar('jeruji', OR, 'emas', prof, [(3, 9), None, None], pusat=(0, z), sudut=(-math.pi / 2, math.pi / 2), n=4); putar('jeruji', OR, 'emas', [(.013, b), (.013, g)], [None, (2, 1), None], pusat=(0, z), sudut=(-math.pi / 2, math.pi / 2), n=2, halus=False)
        tambah('jauh', OR, 'emas_tua', lambda i, j: (.006, g - .02 + .02 * j, h * i), 1, 1, [None, None, (1, 1)], (1, 0, 0))

    def tangga_tiang():
        """tiang ujung pagar: alas dan badan marmer persegi berbingkai, papan atas, dan bola kuningan. tinggi = puncak bola, kaki = setengah sisi badan, dalam = dalamnya di bawah garis"""
        H, k, d = p['tinggi'], p['kaki'], p['dalam']; y = H - .20
        segi('badan', 'marmer_muda', [(k + .02, -d), (k + .02, .16), (k, .19), (k, y - .10), (k + .03, y - .06), (k + .03, y - .01), (k, y), (.0001, y)], [(1, 7), (1, [0, 4 / 7, 5 / 7, 1]), (1, [0, 5 / 7, 1])])
        segi('garis', 'emas', [(k + .003, y - .16), (k + .003, y - .13)], K1)
        putar('bola', OR, 'emas', [(.05, y), (.03, y + .025), (.035, y + .04)] + [(max(.0001, .078 * math.cos(q)), y + .115 + .078 * math.sin(q)) for q in (math.pi * (i / 8 - .5) for i in range(1, 9))], [(5, 14), (3, 5), None], n=6)

    def lift_portal():
        """muka pintu lift: bidang marmer dengan kusen kuningan bertingkat dan ambang baja; z = 0 di muka luar poros. bentang = lebar poros, tinggi = tinggi bidang, kaki = setengah lebar bukaan, awal = tinggi bukaan, tebal = tebal dinding"""
        w, H, o, h, d = p['bentang'] / 2, p['tinggi'], p['kaki'], p['awal'], p['tebal']; K = [-w, w, 0, H]
        pr = [(0, -d), (0, .02), (.02, .04), (.055, .04), (.065, .025), (.10, .025), (.115, .055), (.15, .055), (.165, 0)]; e = pr[-1][0]; ki = [(1, 8), (1, [0, .25, 1]), (1, [0, 1])]
        tambah('kusen', OR, 'emas', lambda i, j: (o + pr[j][0], (h + pr[j][0]) * i, pr[j][1]), 1, 8, ki, (-1, 0, 2)); tambah('kusen', OR, 'emas', lambda i, j: ((o + pr[j][0]) * i, h + pr[j][0], pr[j][1]), 1, 8, ki, (0, -1, 2))
        for x0, x1, y0, y1 in ((o + e, w, 0, H), (0, o + e, h + e, H)): tambah('bidang', OR, 'marmer', lambda i, j, q=(x0, x1, y0, y1): (q[0] + (q[1] - q[0]) * i, q[2] + (q[3] - q[2]) * j, 0), 1, 1, K3, ZP, 'xy', K)
        tambah('ambang', OR, 'pelat', lambda i, j: (o * i, .012, -d + (d + .06) * j), 1, 1, K2, (0, 1, 0), 'xz', [-o, o, -d, .06])
        tambah('kaki', OR, 'gelap', lambda i, j: (o + e + (w - o - e) * i, .14 * (1 - max(0, j - 1)) if j else 0, .02 if j < 2 else 0), 1, 2, [(1, 2), None, None], ZP)

    def lift_daun():
        """satu daun pintu geser: baja sikat dengan ukiran bintang dan tepi kuningan. bentang dan tinggi = ukuran daun, tebal = tebalnya"""
        w, H, d = p['bentang'] / 2, p['tinggi'], p['tebal'] / 2
        tambah('daun', OR, 'pintu', lambda i, j: (w * i, H * j, d), 1, 1, K3, ZP, 'xy', [-w, w, 0, H]); tambah('tepi', OR, 'emas_tua', lambda i, j: (w, H * j, d * i), 1, 1, K2, (1, 0, 0))

    def lift_dinding():
        """satu petak dinding poros: bingkai marmer, pelipit miring, garis kuningan, bidang dalam. bentang dan tinggi = ukuran petak"""
        w, H = p['bentang'] / 2, p['tinggi']; pr = [(0, 0), (.20, 0), (.215, .018), (.235, .018), (.26, -.035)]; gr = [(.26, -.035), (.285, -.035)]; K = [-w, w, 0, H]
        for nama, uv, q, ki in (('bingkai', 'marmer_muda', pr, [(1, 4), (1, [0, .25, 1]), None]), ('garis', 'emas', gr, K1)):
            n = len(q) - 1; tambah(nama, OR, uv, lambda i, j, q=q: (w - q[j][0], q[j][0] + (H - 2 * q[j][0]) * i, q[j][1]), 1, n, ki, ZP)
            for a in (0, 1): tambah(nama, OR, uv, lambda i, j, q=q, a=a: ((w - q[j][0]) * i, H - q[j][0] if a else q[j][0], q[j][1]), 1, n, ki, ZP)
        tambah('dalam', OR, 'marmer', lambda i, j: ((w - .285) * i, .285 + (H - .57) * j, -.035), 1, 1, K1, ZP, 'xy', K); tambah('dalam', OR, 'marmer', lambda i, j: ((w - .26) * i, .26 + (H - .52) * j, -.035), 1, 1, [None, (1, 1), None], ZP, 'xy', K)
        tambah('jauh', OR, 'marmer', lambda i, j: (w * i, H * j, 0), 1, 1, [None, None, (1, 1)], ZP, 'xy', K)

    def lift_mahkota():
        """mahkota poros lift: pelipit bertingkat, pita jalinan, dan atap datar. bentang = lebar poros"""
        w = p['bentang'] / 2
        segi('pelipit', 'marmer_muda', [(w, 0), (w + .05, .03), (w + .05, .08), (w + .02, .10)], [(1, 3), (1, [0, 1]), None]); segi('pita', 'pita', [(w + .02, .10), (w + .02, .30)], K2, 'uv')
        segi('atas', 'emas', [(w + .02, .30), (w + .07, .32), (w + .12, .38), (w + .12, .43), (w + .08, .45)], [(1, 4), (1, [0, .5, 1]), None]); segi('jauh', 'emas', [(w, 0), (w + .1, .45)], [None, None, (1, 1)])
        tambah('atap', OR, 'putih', lambda i, j: ((w + .1) * i, .45, (w + .1) * j), 1, 1, K3, (0, 1, 0))

    def lift_kabin():
        """bagian dalam kabin: lantai marmer berbintang, dinding panel kayu dan cermin, pegangan bulat, plafon dengan lampu; terbuka ke +z. bentang = lebar dalam, tinggi = tinggi plafon, kaki = setengah lebar bukaan"""
        w, H, o = p['bentang'] / 2, p['tinggi'], p['kaki']; Y = ((0, .12, 'gelap'), (.12, 1.05, 'kayu'), (1.05, 1.13, 'emas'), (1.13, H - .25, 'cermin'), (H - .25, H, 'baja'))
        tambah('lantai', OR, 'bintang', lambda i, j: (w * i, .03, w * (2 * j - 1)), 1, 1, K3, (0, 1, 0), 'xz', [-w, w, -w, w]); tambah('plafon', OR, 'putih', lambda i, j: (w * i, H, w * (2 * j - 1)), 1, 1, K3, (0, -1, 0))
        for y0, y1, uv in Y:
            tambah('belakang', OR, uv, lambda i, j, q=(y0, y1): (w * i, q[0] + (q[1] - q[0]) * j, -w), 1, 1, K2, ZP, 'xy', [-w, w, y0, y1]); tambah('samping', OR, uv, lambda i, j, q=(y0, y1): (w, q[0] + (q[1] - q[0]) * j, w * (2 * i - 1)), 1, 1, K2, (-1, 0, 0), 'zy', [-w, w, y0, y1])
        tambah('muka', OR, 'baja', lambda i, j: (o + (w - o) * i, H * j, w), 1, 1, K2, (0, 0, -1)); tambah('muka', OR, 'baja', lambda i, j: (o * i, 2.3 + (H - 2.3) * j, w), 1, 1, K2, (0, 0, -1))
        g = [(.022 * math.cos(a), .022 * math.sin(a)) for a in (math.pi * k / 4 for k in range(9))]
        for s, ar in ((0, (0, 1, 0)), (1, (0, -1, 0))):
            f = -1 if s else 1; tambah('pegangan', OR, 'baja', lambda i, j, f=f: ((w - .1) * i, .92 + f * g[j][1] , -w + .07 + g[j][0]), 1, 8, [(1, 4), None, None], ar, halus=True); tambah('pegangan', OR, 'baja', lambda i, j, f=f: (w - .07 + g[j][0], .92 + f * g[j][1], (w - .1) * (2 * i - 1)), 1, 8, [(1, 4), None, None], ar, halus=True)
        q = w - .42; tambah('lampu', 'cahaya', '', lambda i, j: (q * i, H - .06, q * (2 * j - 1)), 1, 1, K2, (0, -1, 0)); tambah('bingkai', OR, 'emas', lambda i, j: (q + .05 * j, H - .06 + .06 * j, (q + .05 * j) * (2 * i - 1)), 1, 1, K1, (1, -1, 0))
        for z in (-1, 1): tambah('bingkai', OR, 'emas', lambda i, j, z=z: ((q + .05 * j) * i, H - .06 + .06 * j, z * (q + .05 * j)), 1, 1, K1, (0, -1, z))

    def atap_kanopi():
        """penaungan di atas bukaan tangga dan eskalator atap: kulit lengkung yang terangkat di kedua ujungnya, rusuk, balok tepi, dan empat tiang. bentang dan garis = lebar dan panjang, awal = tinggi tepi, tinggi = puncak, kaki = jari-jari tiang"""
        w, L, y0, r = p['bentang'] / 2, p['garis'] / 2, p['awal'], p['kaki']; X, Z, n = w - .2, L - .4, 8; f = lambda u, v: y0 + (p['tinggi'] - .25 - y0) * math.cos(HP * u) + .25 * v ** 3; ki = [(8, 6), (4, 2), (2, 1)]
        kulit = lambda e: (lambda i, j: (w * i / n, f(i / n, j / 6) + e, L * j / 6))
        tambah('kulit', OR, 'kain', kulit(.05), n, 6, ki, (0, 1, 0), halus=True); tambah('perut', OR, 'putih', kulit(0), n, 6, ki, (0, -1, 0), halus=True)
        tambah('bibir', OR, 'emas', lambda i, j: (w, f(1, i / 6) - .04 + .11 * j, L * i / 6), 6, 1, [(6, 1), (2, 1), None], (1, 0, 0), halus=False); tambah('bibir', OR, 'emas', lambda i, j: (w * i / n, f(i / n, 1) - .04 + .11 * j, L), n, 1, [(8, 1), (4, 1), (2, 1)], ZP)
        for z in (0, Z / 2, Z):
            g = lambda i, e: f(i / n * X / w, z / L) - e
            tambah('rusuk', OR, 'baja', lambda i, j, z=z, g=g: (X * i / n, g(i, .12), z + .04 * (2 * j - 1)), n, 1, [(8, 1), (4, 1), None], (0, -1, 0))
            for a in (-1, 1): tambah('rusuk', OR, 'baja', lambda i, j, z=z, g=g, a=a: (X * i / n, g(i, .12 * j), z + .04 * a), n, 1, [(8, 1), None, None], (0, 0, a))
        t = f(X / w, 0) - .02
        for x, a in ((X - .06, -1), (X + .06, 1)): tambah('balok', OR, 'baja', lambda i, j, x=x: (x, t - .16 + (f(X / w, i / 6) - t + .14) * j, (Z + .2) * i / 6), 6, 1, [(6, 1), (2, 1), (1, 1)], (a, 0, 0))
        tambah('balok', OR, 'baja', lambda i, j: (X - .06 + .12 * j, t - .16, (Z + .2) * i), 1, 1, K2, (0, -1, 0))
        tiang = [(r * 2.2, 0), (r * 2.2, .05), (r * 1.3, .09), (r, .20), (r * .86, t * .6), (r * .8, t - .42), (r * 1.1, t - .34), (r * 1.9, t - .16)]
        putar('tiang', OR, 'putih', tiang, [(10, 10), (6, [0, .15, .4, .86, 1]), None], (X, Z), PUTAR, 8, halus=False); putar('tiang', OR, 'putih', [(r, 0), (r, t - .16)], [None, None, (4, 1)], (X, Z), PUTAR, 4, halus=False)
        putar('gelang', OR, 'emas', [(r + .012, .22), (r + .012, .27)], [(10, 1), None, None], (X, Z), PUTAR, 8, halus=False)

    def atap_kereta():
        """kereta golf tawaf, lima baris bangku, menghadap +z. bentang, garis, tinggi = lebar, panjang, tinggi luar; lengan = jumlah baris bangku. Tanpa merek dan tulisan"""
        w, L, H = p['bentang'] / 2, p['garis'] / 2, p['tinggi']; W = lambda z: w * (1 - .16 * abs(z / L) ** 5); n = 12; Q = lambda i: L * (2 * i / n - 1); lt = .42
        lambung = [(.86, .20), (.98, .23), (1, .27), (1, .34), (.97, .38)]
        tambah('lambung', OR, 'hijau', lambda i, j: (W(Q(i)) * lambung[j][0], lambung[j][1], Q(i)), n, 4, [(12, 4), (6, [0, .5, 1]), (2, 1)], (1, 0, 0)); tambah('garis', OR, 'emas', lambda i, j: (W(Q(i)) + .006, .285 + .03 * j, Q(i)), n, 1, [(12, 1), (6, 1), None], (1, 0, 0))
        tambah('dasar', OR, 'gelap', lambda i, j: (W(Q(i)) * .86 * j, .20, Q(i)), n, 1, [(6, 1), None, None], (0, -1, 0)); tambah('lantai', OR, 'gelap', lambda i, j: (W(Q(i)) * .97 * j, .38, Q(i)), n, 1, [(6, 1), (2, 1), (1, 1)], (0, 1, 0))
        for s in (-1, 1): tambah('bemper', OR, 'baja_gelap', lambda i, j, s=s: (W(L) * i, .20 + .18 * j, s * L), 1, 1, K3, (0, 0, s))
        # hidung depan dan kaca
        hd = [(L - .98, .38), (L - .96, .96), (L - .86, 1.04), (L - .55, .95), (L - .22, .76), (L - .04, .60), (L, .38)]; m = len(hd) - 1
        tambah('hidung', OR, 'hijau', lambda i, j: (W(hd[j][0]) * .97 * i, hd[j][1], hd[j][0]), 1, m, [(1, 9), (1, 4), (1, 2)], (0, 1, .6), halus=True); tambah('dasbor', OR, 'gelap', lambda i, j: (w * .95 * i, .38 + .59 * j, L - .975), 1, 1, K2, (0, 0, -1))
        tambah('pipi', OR, 'hijau', lambda i, j: (W(hd[i][0]) * .97, .38 + (hd[i][1] - .38) * j, hd[i][0]), m, 1, [(9, 1), (4, 1), (2, 1)], (1, 0, 0), halus=True)
        tambah('kaca', 'kaca', '', lambda i, j: (w * .92 * i, 1.02 + (H - 1.12) * j, L - .86 - .16 * j), 1, 1, K2, (0, .2, 1)); tambah('lampu', 'cahaya', '', lambda i, j: (.38 + .16 * i, .54 + .08 * j, L - .01 - .04 * j), 1, 1, K2, (0, 0, 1))
        # bangku
        k = int(round(p['lengan'])); lebar = w - .07; duduk = [(.24, .38), (.24, .75), (.20, .82), (-.14, .82), (-.20, .87), (-.27, 1.22), (-.30, 1.25), (-.34, 1.22), (-.30, .38)]
        for b in range(k):
            z0 = L - 1.62 - b * (2 * L - 2.02) / k
            tambah('bangku', OR, 'jok', lambda i, j, z0=z0: (lebar * i, duduk[j][1], z0 + duduk[j][0]), 1, 8, [(1, 8), (1, [.125, .375, .625, .875, 1]), (1, [.125, .5, .75, 1])], (0, 1, .1))
            tambah('alas', OR, 'gelap', lambda i, j, z0=z0: (lebar, .38 + .44 * j, z0 - .28 + .50 * i), 1, 1, K2, (1, 0, 0)); tambah('sandaran', OR, 'jok', lambda i, j, z0=z0: (lebar, .82 + .41 * j, z0 - .20 - .07 * j - .11 * i), 1, 1, K1, (1, 0, 0))
            for a, ar in ((0, (0, 1, 0)), (1, (0, -1, 0))): tambah('pegangan', OR, 'baja', lambda i, j, z0=z0, a=a: (w - .05 + .02 * math.cos(math.pi * (j / 4 + a)), 1.05 + .02 * math.sin(math.pi * (j / 4 + a)), z0 - .28 + .5 * i), 1, 4, [(1, 4), None, None], ar)
        # atap berkelok dan tiangnya
        a0, a1 = -L + .02, L - .72; at = lambda u, v, e: (w * u, H - .06 - .07 * u ** 3 - .05 * abs(2 * v - 1) ** 3 + e, a0 + (a1 - a0) * v)
        tambah('atap', OR, 'putih', lambda i, j: at(i / 4, j / 6, .06), 4, 6, [(4, 6), (2, 2), (1, 1)], (0, 1, 0), halus=True); tambah('langit', OR, 'putih', lambda i, j: at(i / 4, j / 6, 0), 4, 6, [(2, 3), (1, 1), None], (0, -1, 0), halus=True)
        tambah('tepi', OR, 'emas', lambda i, j: at(1, i / 6, -.03 + .09 * j), 6, 1, [(6, 1), (2, 1), (1, 1)], (1, 0, 0))
        for v in (0, 1): tambah('tepi', OR, 'emas', lambda i, j, v=v: at(i / 4, v, -.03 + .09 * j), 4, 1, [(4, 1), (1, 1), None], (0, 0, 2 * v - 1))
        for z in (a0 + .08, L - 2.42, a1 - .28): putar('tiang', OR, 'baja', [(.024, .38), (.024, H - .10)], [(6, 1), (3, 1), None], (w - .05, z), PUTAR, 6, halus=False)
        # roda
        for z in (L - .62, -L + .72):
            lk = lambda q, R, x: (x, .27 + R * math.sin(q), z + R * math.cos(q))
            tambah('ban', OR, 'karet', lambda i, j, lk=lk: lk(math.pi * (1 + i / 8), .27, w - .19 + .21 * j), 8, 1, [(8, 1), (4, 1), (3, 1)], (0, -1, 0))
            tambah('ban', OR, 'karet', lambda i, j, lk=lk: lk(math.pi * i / 8, .27, w - .19 + .21 * j), 8, 1, [(8, 1), (4, 1), None], (0, 1, 0))
            for r0, r1, uv, x, kk in ((.15, .27, 'karet', w + .02, [(12, 1), (6, 1), None]), (.03, .15, 'baja', w + .015, [(12, 1), (6, 1), None]), (.001, .03, 'baja_gelap', w + .03, [(6, 1), None, None])): tambah('pelek', OR, uv, lambda i, j, lk=lk, r0=r0, r1=r1, x=x: lk(math.tau * i / 12, r0 + (r1 - r0) * j, x), 12, 1, kk, (1, 0, 0))

    def atap_loket():
        """loket tiket di atap: dinding putih beralas marmer, jendela kaca di atas meja layan, atap lengkung bertepi emas; menghadap +z. bentang, garis, tinggi = ukuran luar atapnya"""
        e = .22; w, d, H = p['bentang'] / 2 - e, p['garis'] / 2 - e, p['tinggi']; h = H - .5; o, y0, y1 = w - .22, 1.05, 2.12
        def muka(nama, uv, x0, x1, a, b, z, ki): bid(nama, uv, x0, x1, a, b, z, ki)
        muka('muka', 'putih', 0, w, .30, y0, d, K3); muka('muka', 'putih', 0, w, y1, h, d, K3); muka('muka', 'putih', o, w, y0, y1, d, K3); muka('kaca', 'gelap', 0, o, y0, y1, d - .30, K3)
        for a, b, uv in ((0, .30, 'marmer_tua'), (.30, h, 'putih')):
            tambah('samping', OR, uv, lambda i, j, a=a, b=b: (w, a + (b - a) * j, d * (2 * i - 1)), 1, 1, K3, (1, 0, 0)); tambah('belakang', OR, uv, lambda i, j, a=a, b=b: (w * i, a + (b - a) * j, -d), 1, 1, K3, (0, 0, -1))
        muka('alas', 'marmer_tua', 0, w, 0, .30, d + .02, K3)
        tambah('kusen', OR, 'emas', lambda i, j: (o + .05 * j, y0 + (y1 - y0) * i, d + .015), 1, 1, K2, ZP); tambah('kusen', OR, 'emas', lambda i, j: ((o + .05) * i, y1 + .05 * j, d + .015), 1, 1, K2, ZP); tambah('kusen', OR, 'putih', lambda i, j: (o, y0 + (y1 - y0) * j, d - .30 * i), 1, 1, K2, (-1, 0, 0))
        tambah('kaca', 'kaca', '', lambda i, j: (o * i, y0 + .22 + (y1 - y0 - .22) * j, d - .04), 1, 1, K2, ZP); muka('bilah', 'emas', 0, .03, y0, y1, d + .012, K1)
        meja = [(-.28, y0), (.26, y0), (.29, y0 - .02), (.29, y0 - .05), (.26, y0 - .07), (.0, y0 - .07)]
        tambah('meja', OR, 'marmer_muda', lambda i, j: ((o + .08) * i, meja[j][1], d + meja[j][0]), 1, 5, [(1, 5), (1, [0, .2, .8, 1]), None], (0, 1, .4)); tambah('meja', OR, 'marmer_muda', lambda i, j: (o + .08, y0 - .07 + .07 * j, d + .28 * i), 1, 1, K1, (1, 0, 0))
        # pita motif di bawah meja dan atap melayang
        tambah('pita', OR, 'pita', lambda i, j: (w * i, .62 + .2 * j, d + .006), 1, 1, K2, ZP, 'xv', [-w, w]); X, Z = w + e, d + e
        for s in (-1, 1): tambah('tepi', OR, 'emas', lambda i, j, s=s: (X * i, h + .16 * j, s * Z), 1, 1, K3, (0, 0, s))
        tambah('tepi', OR, 'emas', lambda i, j: (X, h + .16 * j, Z * (2 * i - 1)), 1, 1, K3, (1, 0, 0)); tambah('langit', OR, 'putih', lambda i, j: (X * i, h, Z * (2 * j - 1)), 1, 1, K2, (0, -1, 0))
        tambah('atap', OR, 'kain', lambda i, j: (X * i / 6, h + .16 + .34 * (1 - (i / 6) ** 2) * (1 - (j / 4 - 1) ** 2), Z * (j / 4 - 1)), 6, 8, [(6, 8), (3, 4), (1, 2)], (0, 1, 0), halus=True)

    def dinding_lorong():
        """satu petak dinding lorong lantai Mataf: lambri gelap, relung lancip berkisi bintang dalam bingkai batu kuning, pita, dan pelipit dengan garis cahaya. +z ke dalam lorong.
        garis = lebar relung, awal = awal lengkung, puncak = puncak relung, batu = lebar bingkai, pelipit = tinggi pita, dalam = tinggi lambri"""
        w, H, r, ys, ya, b, yp, yl = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['puncak'], p['batu'], p['pelipit'], p['dalam']; f = lancip(r, ya - ys, ys, w); N = 12
        if r + b > w - .2 or ya + b * 1.25 > yp - .05: raise ValueError('relung terlalu besar untuk petak dinding')
        rel('lambri', 'gelap', 0, w, [(.10, 0), (.10, yl - .05), (.03, yl)], K2); bid('lambri', 'gelap', 0, w, 0, yl, .03, [None, None, (1, 1)])
        KJ = [-r, r, yl, yl + 2 * r]
        for l, n in enumerate((12, 6, 3)):
            K = [None] * 3; K[l] = (n, 1); q = b if l < 2 else 0
            orn('relung', 'kisi', lambda i, j, l=l: (lambda c: (c[0], ys if j == 0 else c[1], -.10 if l < 2 else 0))(f(i / N)), N, 1, K, ZP, 'xy', KJ); orn('muka', 'marmer', lambda i, j, q=q: (lambda c: (c[0], c[1] if j == 0 else yp, 0))(f(i / N, q)), N, 1, K, ZP, 'xy', [-w, w, 0, 2 * w])
            K = [None] * 3; K[l] = (1, 1); bid('dinding', 'marmer', r + q, w, yl, ys, 0, K, 'xy', [-w, w, 0, 2 * w]); bid('muka', 'marmer', r + q, w, ys, yp, 0, K, 'xy', [-w, w, 0, 2 * w])
            bid('relung', 'kisi', 0, r, yl, ys, -.10 if l < 2 else 0, K, 'xy', KJ)
        pr = [(0, -.10), (0, .05), (b * .2, .08), (b * .6, .08), (b * .75, .03), (b, .03), (b, 0)]; pk = [(0, -.10), (0, .06), (b, 0)]
        for prof, kis in ((pr, [(12, 6), None, None]), (pk, [None, (6, 2), None])):
            orn('bingkai', 'kuning', lambda i, j, prof=prof: (*f(i / N, prof[j][0]), prof[j][1]), N, len(prof) - 1, kis, (-.4, -.4, 1))
            orn('bingkai', 'kuning', lambda i, j, prof=prof: (r + prof[j][0], yl + (ys - yl) * i, prof[j][1]), 1, len(prof) - 1, [None if k is None else (1, k[1]) for k in kis], (-.4, 0, 1))
        rel('lis', 'emas', 0, w, [(0, yp), (.03, yp + .01), (.03, yp + .04), (.01, yp + .05)], [(1, 3), None, None]); bid('pita', 'pita', 0, w, yp + .05, yp + .30, .01, K3, 'xv', [-w, w])
        rel('pelipit', 'putih', 0, w, [(.01, yp + .30), (.05, yp + .33), (.05, yp + .38), (.16, yp + .46), (.16, yp + .50)], [(1, 4), (1, [0, 1]), None]); rel('cahaya', '', 0, w, [(.16, yp + .50), (.10, yp + .53)], K2, bahan='cahaya', arah=(0, 1, .3)); bid('atas', 'putih', 0, w, yp + .30, H, 0, K3)

    def muka4(nama, uv, x0, x1, y0, y1, z, kisi, peta='p', bahan=OR):
        """lembar tempel di keempat muka benda persegi, di x0..x1 (dan cerminnya) pada jarak z dari sumbu"""
        bid(nama, uv, x0, x1, y0, y1, z, kisi, peta, None, bahan)
        tambah(nama, bahan, uv, lambda i, j: (z, y0 + (y1 - y0) * j, x0 + (x1 - x0) * i), 1, 1, kisi, (1, 0, 0), peta)

    def pilar_abdullah():
        """pilar persegi Perluasan Raja Abdullah: umpak granit gelap bertingkat, badan marmer krem dengan lajur gelap di tiap muka, gelang emas, kapital mekar berceruk, dan lentera
        di tiap muka. kaki = setengah badan, awal = puncak kapital (awal lengkung), sayap = setengah papan kapital, dalam = tinggi kapital, tinggi = plafon, tebal = setengah inti di atas kapital"""
        k, y0, A, hk, H, c = p['kaki'], p['awal'], p['sayap'], p['dalam'], p['tinggi'], p['tebal']; yk = y0 - hk
        if A <= k: raise ValueError('papan kapital harus lebih lebar daripada badan pilar')
        segi('umpak', 'gelap', [(k + .16, 0), (k + .16, .30), (k + .11, .36), (k + .11, .52), (k + .04, .60), (k + .04, .70), (k, .76)], [(1, 6), (1, [0, .17, .5, 1]), None])
        segi('badan', 'marmer', [(k, .76), (k, yk)], [(1, 1), (1, 1), None], 'uv'); segi('badan', 'marmer', [(k, 0), (k, yk)], [None, None, (1, 1)], 'uv')
        muka4('lajur', 'gelap', k * .30, k * .52, 1.0, yk - .22, k + .008, K2); muka4('lajur', 'emas', k * .27, k * .30, 1.0, yk - .22, k + .008, K1); muka4('lajur', 'emas', k * .52, k * .55, 1.0, yk - .22, k + .008, K1)
        segi('gelang', 'emas', [(k, yk - .12), (k + .04, yk - .10), (k + .04, yk - .03), (k, yk - .01)], [(1, 3), None, None]); f = lambda q: yk + hk * q
        segi('kapital', 'putih', [(k, yk), (k + .03, f(.10)), (k + (A - k) * .35, f(.30)), (k + (A - k) * .55, f(.36))], [(1, 3), None, None]); segi('ceruk', 'relung', [(k + (A - k) * .55, f(.36)), (A - .05, f(.74))], [(1, 1), None, None], 'uv')
        segi('ceruk', 'relung', [(k, yk), (A, f(.78))], [None, (1, 1), None], 'uv'); segi('papan', 'putih', [(A - .05, f(.74)), (A, f(.79)), (A, y0 - .03), (A - .03, y0), (.001, y0)], [(1, 4), (1, [0, .5, 1]), None]); segi('kapital', 'putih', [(k, yk), (A, y0), (.001, y0)], [None, None, (1, 2)])
        segi('inti', '', [(c, y0), (c, H)], K3)
        # lentera segi enam pipih di tiap muka: rumah emas, kaca berpendar, dan kait
        for x, z in ((0, 1), (1, 0)):
            P = lambda u, y, d, x=x, z=z: (k + d, y, u) if x else (u, y, k + d)
            ar = (1, 0, 0) if x else (0, 0, 1); yl = 2.75; bk = [(.001, -.20, .15), (.10, -.10, .15), (.16, .0, .15), (.18, .40, .15), (.09, .56, .15), (.001, .74, .15)]
            for nm, b, uv, a, e in (('lentera', OR, 'emas', 0, 2), ('nyala', 'cahaya', '', 2, 3), ('lentera', OR, 'emas', 3, 5)):
                q = bk[a:e + 1]; tambah(nm, b, uv, lambda i, j, q=q, P=P: P(q[j][0] * (1, .6)[i], yl + q[j][1], .04 + (.10, .24)[i] * (q[j][0] / .18) ** .5), 1, len(q) - 1, K2, ar)
                tambah(nm, b, uv, lambda i, j, q=q, P=P: P(q[j][0] * .6 * (1 - i), yl + q[j][1], .04 + .24 * (q[j][0] / .18) ** .5), 1, len(q) - 1, K2, ar)

    def lampu_segi8():
        """lampu gantung dua tingkat segi delapan: gelang emas berpanel kaca menyala, delapan jari, batang berbonggol dan mangkuk bawah. y = 0 di titik gantungnya; garis = garis tengah, gantung = panjang"""
        R, g = p['garis'] / 2, p['gantung']; hb = .46
        if g < 1.8: raise ValueError('lampu terlalu pendek')
        for r, y in ((R, -g + .35), (R * .58, -g + 1.05)):
            pr = [(r - .12, y), (r, y), (r + .05, y + .06), (r + .05, y + hb - .06), (r, y + hb), (r - .12, y + hb), (r - .12, y)]
            segi8('gelang', 'emas', pr, [(3, 6), None, None]); segi8('gelang', 'emas', [(r - .12, y), (r + .05, y), (r + .05, y + hb), (r - .12, y + hb), (r - .12, y)], [None, (3, 4), None]); segi8('nyala', '', [(r + .062, y + .10), (r + .062, y + hb - .10)], K1, bahan='cahaya')
            segi8('nyala', '', [(r - .10, y - .012), (r + .02, y - .012)], [(3, 1), (3, 1), None], bahan='cahaya', arah=(0, -1, 0)); segi8('nyala', '', [(r + .05, y), (r + .05, y + hb)], [None, None, (3, 1)], bahan='cahaya')
            for q in (math.pi / 8, 3 * math.pi / 8):
                c, s = math.cos(q), math.sin(q)
                for b in (1, -1): orn('jari', 'emas', lambda i, j, b=b, c=c, s=s, r=r, y=y: (r * .98 * i * c - b * s * .02 * (2 * j - 1), y + hb + .30 * (1 - i), r * .98 * i * s + b * c * .02 * (2 * j - 1)), 1, 1, K2, (0, b, 0))
        putar('batang', OR, 'emas', [(.02, -g + .1), (.10, -g + .3), (.05, -g + .6), (.12, -g + .9), (.045, -g + 1.2), (.09, -g + 1.6), (.03, -g + 1.9), (.03, -.2), (.16, -.06), (.16, 0)], [(4, 9), (2, [0, .5, 1]), (1, 1)], n=4, halus=False)
        putar('mangkuk', 'cahaya', '', [(.0001, -g), (.14, -g + .03), (.26, -g + .13), (.30, -g + .28)], [(6, 4), (3, 2), None], n=6)

    def dinding_halaman():
        """satu petak dinding halaman dalam dan kubah: pilaster di kedua tepi, jendela lengkung tinggi berkaca hijau dengan kisi, pagar renda di bawahnya, pita dan pelipit. +z ke halaman.
        garis = lebar jendela, awal = awal lengkung, puncak = puncaknya, batu = lebar bingkai, dalam = tinggi pagar renda, pelipit = tinggi pita, tinggi = sisi atas"""
        w, H, r, ys, ya, b, yp, yl = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['puncak'], p['batu'], p['pelipit'], p['dalam']; f = lancip(r, ya - ys, ys, w); N = 12; pl = .34; W2 = [-w, w, 0, 2 * w]
        if r + b > w - pl - .05 or ya + b * 1.25 > yp - .05: raise ValueError('jendela terlalu besar untuk petak dinding')
        KJ = [-r, r, yl, ya]; Z = -.16
        for l, n in enumerate((12, 6, 3)):
            K = [None] * 3; K[l] = (n, 1); q = b if l < 2 else 0
            orn('kaca', 'jendela', lambda i, j, l=l: (lambda c: (c[0], ys if j == 0 else c[1], Z if l < 2 else 0))(f(i / N)), N, 1, K, ZP, 'xy', KJ); orn('muka', 'marmer', lambda i, j, q=q: (lambda c: (c[0], c[1] if j == 0 else yp, 0))(f(i / N, q)), N, 1, K, ZP, 'xy', W2)
            K = [None] * 3; K[l] = (1, 1); bid('dinding', 'marmer', r + q, w, .16, ys, 0, K, 'xy', W2); bid('muka', 'marmer', r + q, w, ys, yp, 0, K, 'xy', W2); bid('kaca', 'jendela', 0, r, yl, ys, Z if l < 2 else 0, K, 'xy', KJ); bid('renda', 'kisi', 0, r + q, .16, yl, .02, K, 'xy', [-r - b, r + b, 0, 2 * (r + b)])
        pr = [(0, Z), (0, .05), (b * .2, .08), (b * .6, .08), (b * .75, .03), (b, .03), (b, 0)]; pk = [(0, Z), (0, .06), (b, 0)]
        for prof, kis in ((pr, [(12, 6), None, None]), (pk, [None, (6, 2), None])):
            orn('bingkai', 'kuning', lambda i, j, prof=prof: (*f(i / N, prof[j][0]), prof[j][1]), N, len(prof) - 1, kis, (-.4, -.4, 1))
            orn('bingkai', 'kuning', lambda i, j, prof=prof: (r + prof[j][0], yl + (ys - yl) * i, prof[j][1]), 1, len(prof) - 1, [None if k is None else (1, k[1]) for k in kis], (-.4, 0, 1))
        rel('ambang', 'putih', 0, w, [(.02, 0), (.14, .02), (.14, .14), (.02, .16)], [(1, 3), (1, [0, .5, 1]), None]); rel('birai', 'putih', 0, r + b, [(.02, yl - .10), (.12, yl - .08), (.12, yl), (Z, yl + .02)], [(1, 3), None, None], arah=(0, .3, 1))
        balok3('pilaster', 'marmer_pilar', w - pl, w, .16, yp, 0, .12, K2); rel('lis', 'emas', 0, w, [(.12, yp), (.16, yp + .02), (.16, yp + .07), (.05, yp + .09)], [(1, 3), None, None]); bid('pita', 'pita', 0, w, yp + .09, yp + .62, .05, K3, 'xv', [-w, w])
        rel('pelipit', 'putih', 0, w, [(.05, yp + .62), (.10, yp + .66), (.10, yp + .76), (.26, yp + .92), (.26, H - .06), (0, H)], [(1, 5), (1, [0, .6, .8, 1]), None]); bid('atas', 'putih', 0, w, yp + .62, H, .05, [None, None, (1, 1)]); bid('bawah', 'putih', 0, w, 0, .16, .02, [None, None, (1, 1)])

    def atap_kaca_geser():
        """atap kaca geser satu halaman: kubah pelana kaca di atas bingkai, dengan rusuk logam di kedua mukanya. bentang dan garis = ukuran luar, tinggi = puncak, awal = tinggi bingkai, sel = jumlah petak per setengah panjang"""
        w, d, H, h, n = p['bentang'] / 2, p['garis'] / 2, p['tinggi'], p['awal'], int(round(p['sel'])); L = lambda t: (d * (1 - t), h + (H - h) * math.sin(math.pi / 2 * t) ** .8)       # t 0 = tepi, 1 = puncak
        tambah('kaca', 'kaca', '', lambda i, j: (w * i, L(j / 8)[1], L(j / 8)[0]), 1, 8, [(1, 8), (1, 4), (1, 2)], (0, 1, .5)); tambah('kaca', 'kaca', '', lambda i, j: (w, h + (L(i / 8)[1] - h) * j, L(i / 8)[0]), 8, 1, [(8, 1), (4, 1), (2, 1)], (1, 0, 0))
        for s in (1, -1):                                       # rusuk: pita di sisi luar dan sisi dalam kaca
            for i in range(n + 1):
                x = w * i / n
                orn('rusuk', 'baja', lambda a, j, x=x, s=s: (max(0, x + .09 * (2 * a - 1)) if x < w else x - .14 * a, L(j / 8)[1] + .05 * s, L(j / 8)[0]), 1, 8, [(1, 8), (1, 4), (1, 2) if i % 2 == 0 else None], (0, s, .5 * s))
            for t in (.0, .33, .66, 1): orn('rusuk', 'baja', lambda i, j, t=t, s=s: (w * i, L(t)[1] + .06 * s, max(0, L(t)[0] + .08 * (1 - 2 * j))), 1, 1, K2, (0, s, 0))
        for z, a in ((d, 1), (d - .5, -1)): orn('bingkai', 'putih', lambda i, j, z=z: (w * i, h * j, z), 1, 1, K3, (0, 0, a))
        for x, a in ((w, 1), (w - .5, -1)): orn('bingkai', 'putih', lambda i, j, x=x: (x, h * j, d * i), 1, 1, K3, (a, 0, 0))
        orn('bingkai', 'putih', lambda i, j: (w * i, h, d - .5 * j), 1, 1, K2, (0, 1, 0)); orn('bingkai', 'putih', lambda i, j: (w - .5 * j, h, d * i), 1, 1, K2, (0, 1, 0))

    def medali_lantai():
        """medali marmer bundar di lantai di bawah kubah utama; bentang = garis tengahnya, batu = lebar lis emas di tepinya"""
        R, b = p['bentang'] / 2, p['batu']; q = lambda r, i: (r * math.cos(math.pi / 2 * i / 12), 0, r * math.sin(math.pi / 2 * i / 12))
        orn('medali', 'medali', lambda i, j: q(max(.001, (R - b) * j), i), 12, 1, [(12, 1), (8, 1), (4, 1)], (0, 1, 0), 'xz', [-R, R, -R, R]); orn('lis', 'emas', lambda i, j: q(R - b + b * j, i), 12, 1, [(12, 1), (8, 1), None], (0, 1, 0))

    def pintu_sayap():
        """pintu bernomor sayap Raja Fahd, selebar satu petak dinding luar (foto haram-26 luar, haram-23 dalam): kusen putih, pelat emas di atas bukaan, kisi emas di bawah lengkung bertepi hijau, dua daun
        berkisi yang terbuka ke dalam. bentang = lebar petak, garis = lebar bukaan, awal = tingginya, pelipit = puncak pelat emas, kaki = jari-jari lengkung, puncak = puncaknya, batu = lebar batu lengkung,
        dalam = tonjolan muka dinding luar (sama dengan `fasad` di build_tahap2.py). z = 0 garis dinding, +z ke luar"""
        w, H, D, r, y1, yb, R, ya, b = p['bentang'] / 2, p['tinggi'], p['dalam'], p['garis'] / 2, p['awal'], p['pelipit'], p['kaki'], p['puncak'], p['batu']
        j, ys, g, e, N, G = r + .3, yb + .25, b + .07, D + .08, 12, [-w, w, 0, H]
        if not (y1 < yb < ya < H - .6 and R + g < w - .38 and j < w - .38): raise ValueError('ukuran pintu tidak muat di petaknya')
        def busur(i, q): a = i / N * math.pi / 2; return (R + q) * math.cos(a), ys + (ya - ys + q) * math.sin(a)
        L2, L3 = [(10, 1), (5, 1), None], [(10, 1), (5, 1), (3, 1)]
        def cincin(nama, uv, q0, q1, z0, z1, kisi, arah, peta='p'): orn(nama, uv, lambda i, k: (*busur(i, q0 + (q1 - q0) * k), z0 + (z1 - z0) * k), N, 1, kisi, arah, peta)
        orn('kisi', 'kisi', lambda i, k: (busur(i, 0)[0], yb + (busur(i, 0)[1] - yb) * k, .14), N, 1, L3, ZP, 'xy', [-R, R, yb, ya])
        cincin('tepi', 'putih', 0, 0, .14, e, L2, (-1, -1, 0)); cincin('batu', 'batu_lengkung', 0, b, e, e, L3, ZP, 'us'); cincin('garis', 'hijau', b, g, e, e, L2, ZP); cincin('tepi', 'putih', g, g, e, D, [(10, 1), None, None], (1, 1, 0))
        bid('batu', 'putih', R, R + b, yb, ys, e, K3); bid('garis', 'hijau', R + b, R + g, yb, ys, e, K2); orn('tepi', 'putih', lambda i, k: (R, yb + (ys - yb) * k, .14 + (e - .14) * i), 1, 1, K2, (-1, 0, 0))
        orn('muka', 'marmer_abu', lambda i, k: (busur(i, b)[0], busur(i, b)[1] if k == 0 else H, D), N, 1, L3, ZP, 'yx', G); bid('muka', 'marmer_abu', R + b, w, yb, H, D, K3, 'yx', G); bid('muka', 'marmer_abu', j, w, 0, yb, D, K3, 'yx', G)
        for z, s in ((D + .1, 1), (-.16, -1)):                    # kusen dan pelat emas, di luar dan di dalam
            orn('kusen', 'putih', lambda i, k, z=z: (r + (j - r) * i, y1 * k, z), 1, 1, K3, (0, 0, s)); orn('pelat', 'pelat_f', lambda i, k, z=z: (j * i, y1 + (yb - y1) * k, z + .04 * s), 1, 1, K3, (0, 0, s), 'xy', [-j, j, y1, yb])
            z0 = D if s > 0 else 0; orn('kusen', 'putih', lambda i, k, z=z, z0=z0: (j, yb * k, z0 + (z + .04 * s - z0) * i), 1, 1, K1, (1, 0, 0)); orn('kusen', 'putih', lambda i, k, z=z, s=s: (j * i, yb, (.14 if s > 0 else 0) * (1 - k) + (z + .04 * s) * k), 1, 1, K2, (0, 1, 0))
        orn('ambang', 'putih', lambda i, k: (r, y1 * k, -.16 + (D + .26) * i), 1, 1, K3, (-1, 0, 0)); orn('ambang', 'putih', lambda i, k: (r * i, y1, -.2 + (D + .34) * k), 1, 1, K2, (0, -1, 0))
        for s in (1, -1): orn('daun', 'kisi', lambda i, k, s=s: (r - .06 + .02 * s, .03 + (y1 - .08) * k, -.16 - (r - .08) * i), 1, 1, K2, (s, 0, 0), 'uv')
        balok3('pilaster', '', w - .38, w, 0, H - .55, D, D + .2, K3, 'marmer'); balok3('kapital', 'emas', w - .38, w, H - .85, H - .55, D, D + .28, K1); balok3('plint', 'abu', w - .38, w, 0, .55, D, D + .28, K1)
        bid('pita', 'pita', 0, w, H - .55, H - .1, D + .34, K3, 'xy', [-w, w, H - .55, H - .1]); orn('pita', 'emas', lambda i, k: (w * i, H - .55, D + .34 * k), 1, 1, K2, (0, -1, 0)); orn('pita', 'emas', lambda i, k: (w * i, H - .1, D + .34 * k), 1, 1, K1, (0, 1, 0))

    def kanopi_pintu():
        """kanopi genting hijau di atas pintu sayap Raja Fahd (foto haram-26): konsol dan papan lis putih, garis emas, bidang genting miring sampai pita dinding; ditambah lajur marmer di kiri dan kanan pintunya.
        bentang = lebar (disesuaikan di permainan supaya dua pintu berdekatan berbagi satu kanopi), awal = tinggi kaki, tinggi = tinggi petak dinding, sayap = tonjolan, dalam = tonjolan muka dinding"""
        w, y0, H, S, D = p['bentang'] / 2, p['awal'], p['tinggi'], p['sayap'], p['dalam']; G, yt = [-w, w, 0, H], H - .6
        C = [(D, y0), (D + .12, y0 + .05), (D + .2, y0 + .28), (S - .3, y0 + .55), (S - .12, y0 + .62)]; F = [C[-1], (S - .12, y0 + 1.0)]
        rel('konsol', 'putih', 0, w, C, [(1, 4), (1, 2), None], arah=(0, -1, .6)); rel('lis', 'gerigi', 0, w, F, K2, 'uv', arah=ZP); rel('lis', 'emas', 0, w, [(S - .12, y0 + 1.0), (S, y0 + 1.0), (S, y0 + 1.1)], [(1, 2), None, None], arah=(0, -.3, 1))
        rel('genteng', 'genteng', 0, w, [(S + .04, y0 + 1.08), (D + .3, yt)], K3, 'uv', arah=(0, 1, 1)); T = C + F[1:] + [(S + .04, y0 + 1.08), (D + .3, yt)]
        orn('ujung', 'putih', lambda i, k: (w, T[k][1], D + (T[k][0] - D) * i), 1, len(T) - 1, [(1, len(T) - 1), (1, len(T) - 1), None], (1, 0, 0))
        for x in (.45, 1.3, 2.15): balok3('konsol', 'putih', x - .07, x + .07, y0 - .3, y0 + .5, D, D + .45, K1)
        bid('muka', 'marmer_abu', 1.78, w, 0, H, D - .02, K3, 'yx', G); bid('pita', 'pita', 1.78, w, H - .55, H - .1, D + .32, K3, 'xy', [-w, w, H - .55, H - .1])

    def pintu_basemen():
        """deret tiga pintu di dinding basemen sayap Raja Fahd, sama di kedua mukanya: pilar marmer beralas gelap, kusen emas, dan ambang berpita. bentang = lebar deret,
        tinggi = lantai sampai plafon, garis dan awal = lebar dan tinggi satu bukaan, sayap = jarak antarpintu, dalam = setengah tebal dinding"""
        w, H, r, y1, d, D = p['bentang'] / 2, p['tinggi'], p['garis'] / 2, p['awal'], p['sayap'], p['dalam']; e, k = D + .05, .08; tepi = [(r, 1), (d - r, -1), (d + r, 1)]
        if not (d - 2 * r > .3 and d + r < w and y1 < H - .9): raise ValueError('tiga pintu tidak muat')
        for x0, x1 in ((r, d - r), (d + r, w)):
            bid('pilar', 'marmer_pilar', x0, x1, .3, y1, D, K3, 'uv'); balok3('alas', 'gelap', x0 - .02, min(x1 + .02, w), 0, .3, 0, D + .06, [(1, 1), (1, 1), (1, 1)])
        for x, a in tepi:                                         # sisi pilar di dalam bukaan, dan kusen emas di kedua mukanya
            orn('sisi', 'marmer', lambda i, j, x=x: (x, y1 * j, D * i), 1, 1, K3, (-a, 0, 0)); x0, x1 = sorted((x, x + a * k)); balok3('kusen', 'emas', x0, x1, .3, y1, D, e, K2)
        orn('ambang', 'putih', lambda i, j: (w * i, y1, D * j), 1, 1, K3, (0, -1, 0)); balok3('kusen', 'emas', 0, w, y1, y1 + k, D, e, K3)
        bid('muka', 'marmer', 0, w, y1 + k, H - .32, D, K3, 'xy', [-w, w, 0, 2 * w]); bid('pita', 'pita', 0, w, H - .32, H, D + .02, K3, 'xy', [-w, w, H - .32, H])
        rel('lis', 'emas', 0, w, [(D + .02, H - .34), (D + .06, H - .33), (D + .06, H - .30), (D + .02, H - .29)], [(1, 3), (1, 1), None])

    def saluran_udara():
        """saluran udara basemen di bawah plafon, sepanjang satu petak kisi (Al-Eqtisadiah menyebut salurannya; bentuknya perkiraan): badan persegi, kelim di tengah dan ujung, dua lubang hembus di sisi bawah,
        dan garis cahaya di kedua tepi. bentang = panjang, tinggi = plafon, sayap = setengah lebar, dalam = tinggi badan"""
        w, H, s, h = p['bentang'] / 2, p['tinggi'], p['sayap'], p['dalam']; y0 = H - h
        rel('badan', 'putih', 0, w, [(s, H), (s, y0 + .1), (s - .1, y0)], [(1, 2), (1, 2), (1, 1)], arah=(0, -.3, 1)); orn('alas', 'polos', lambda i, j: (w * i, y0, (s - .1) * j), 1, 1, K3, (0, -1, 0))
        for x0, x1 in ((0, .04), (w - .04, w)): rel('kelim', 'emas', x0, x1, [(s + .03, H), (s + .03, y0 + .08), (s - .09, y0 - .03), (0, y0 - .03)], [(1, 3), None, None], arah=(0, -.4, 1))
        orn('hembus', 'kisi', lambda i, j: (w / 2 - .45 + .9 * i, y0 - .01, .3 * j), 1, 1, K2, (0, -1, 0), 'uv')
        rel('cahaya', '', .06, w - .06, [(s - .02, y0 + .02), (s + .05, y0 + .12)], K3, bahan='cahaya', arah=(0, -.6, 1))

    def rehal():
        """rehal lipat untuk lingkaran tahfiz: dua papan kayu bersilang. bentang = lebar, tinggi = puncak papan, dalam = setengah jarak kakinya"""
        w, H, z = p['bentang'] / 2, p['tinggi'], p['dalam']; t = .012
        rel('papan', 'kuning', 0, w, [(-z, 0), (z, H)], K3, arah=(0, 1, -1)); rel('papan', 'kuning', 0, w, [(-z + t, 0), (z + t, H)], K2, arah=(0, -1, 1))
        rel('tepi', 'gelap', 0, w, [(z, H), (z + t, H)], K1, arah=(0, 1, 0)); orn('tepi', 'gelap', lambda i, j: (w, H * i, -z + 2 * z * i + t * j), 1, 1, K2, (1, 0, 0))

    def pipa(nama, uv, jalur, r, kisi, acuan=(1, 0, 0)):
        """pipa di sepanjang `jalur` [(x, y, z)], dua belahan bersisi tiga; `acuan` = arah yang tidak sejajar jalurnya. kisi = jumlah ruas memanjang tiap tingkat detail (None = tidak ada)"""
        m = len(jalur) - 1
        def titik(i, j, b):
            p0, p1 = jalur[max(0, i - 1)], jalur[min(m, i + 1)]; T = [p1[k] - p0[k] for k in range(3)]; l = math.sqrt(sum(c * c for c in T)); T = [c / l for c in T]
            d = sum(acuan[k] * T[k] for k in range(3)); U = [acuan[k] - d * T[k] for k in range(3)]; l = math.sqrt(sum(c * c for c in U)); U = [c / l for c in U]
            N = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]]; a = math.pi * (j / 3 - .5 + b)
            return tuple(jalur[i][k] + r * (math.cos(a) * U[k] + math.sin(a) * N[k]) for k in range(3))
        for b in (0, 1): orn(nama, uv, lambda i, j, b=b: titik(i, j, b), m, 3, [q and (q, 3 if l == 0 else [0, 1 / 3, 1]) for l, q in enumerate(kisi)], tuple((1 - 2 * b) * c for c in acuan))

    def wudu_deret():
        """deret wudu dua muka di atap sayap Raja Fahd (seperempat modul): dinding rendah marmer, keran baja, saluran air, dan bangku batu. bentang, garis, tinggi = panjang, lebar luar, tinggi dinding; lengan = jumlah keran per muka"""
        w, D, H = p['bentang'] / 2, p['garis'] / 2, p['tinggi']; k = int(round(p['lengan'])) // 2; s = w / k; t = .17
        bid('dinding', 'marmer_muda', 0, w, 0, H - .06, t, K3); orn('ujung', 'marmer_muda', lambda i, j: (w, (H - .06) * j, t * i), 1, 1, K3, (1, 0, 0))
        for b in range(k): bid('pita', 'pita', b * s, (b + 1) * s, H - .30, H - .14, t + .004, K2, 'xy', [max(b * s, 1e-6), (b + 1) * s, H - .30, H - .14])
        rel('topi', 'marmer_tua', 0, w + .03, [(t, H - .06), (t + .05, H - .045), (t + .05, H - .012), (t + .03, H), (0, H)], [(1, 4), (1, 2), (1, 2)], arah=(0, 1, .6)); orn('topi', 'marmer_tua', lambda i, j: (w + .03, H - .06 + .06 * j, (t + .05) * i), 1, 1, K2, (1, 0, 0))
        sal = [(t, .10), (.26, .05), (.56, .05), (.66, .14), (.76, .14), (.76, 0)]
        rel('saluran', 'marmer_tua', 0, w, sal, [(1, 5), (1, [0, .2, .6, .8, 1]), (1, [0, .8, 1])], arah=(0, 1, .1)); orn('saluran', 'marmer_tua', lambda i, j: (w, sal[i][1] * j, sal[i][0]), 5, 1, [(5, 1), (5, 1), None], (1, 0, 0))
        for b in range(k):
            x = (b + .5) * s
            pipa('keran', 'baja', [(x, .78, t - .01), (x, .78, t + .11), (x, .765, t + .15), (x, .71, t + .16)], .017, [3, 1, None])
            balok3('tuas', 'baja', x - .014, x + .014, .80, .835, t + .05, t + .15, K1)
            for q in (0, 1): putar('bangku', OR, 'marmer_muda', [(.001, .40), (.15, .40), (.175, .37), (.15, .20), (.17, 0)], [(4, 4), (3, 2), (2, 2)], (x, D - .175), (math.pi * q, math.pi * (q + 1)), 12, halus=False)

    def kereta_listrik():
        """kereta listrik satu orang untuk lansia, menghadap +z. bentang, garis, tinggi = lebar, panjang, tinggi luar. Tanpa merek dan tulisan"""
        w, L, H = p['bentang'] / 2, p['garis'] / 2, p['tinggi']; B = lambda z: w - .07 - .05 * max(0, z / L)
        at = [(-L + .04, .34), (-L + .08, .46), (-.50, .52), (-.22, .52), (-.14, .40), (-.10, .20), (.34, .20), (.46, .30), (.55, .42), (.61, .40), (L - .05, .28), (L - .05, .12)]; m = len(at) - 1; U = [None, [q / m for q in (0, 1, 3, 5, 6, 8, 11)], [q / m for q in (0, 3, 5, 6, 8, 11)]]; U[0] = m
        orn('badan', 'hijau', lambda i, j: (B(at[j][0]) * i, at[j][1], at[j][0]), 1, m, [(1, u) for u in U], (0, 1, .1)); orn('sisi', 'hijau', lambda i, j: (B(at[i][0]), .12 + (at[i][1] - .12) * j, at[i][0]), m, 1, [(u, 1) for u in U], (1, 0, 0))
        orn('buritan', 'baja_gelap', lambda i, j: (B(-L) * i, .12 + .22 * j, -L + .04), 1, 1, K3, (0, 0, -1)); orn('lantai', 'gelap', lambda i, j: (.21 * i, .206, -.09 + .42 * j), 1, 1, K2, (0, 1, 0))
        # jok berlapis dengan sandaran
        jk = [(-.12, .55), (-.09, .61), (-.12, .65), (-.46, .65), (-.51, .70), (-.58, H - .04), (-.61, H), (-.65, H - .03), (-.59, .55)]
        rel('jok', 'jok', 0, .23, jk, [(1, 8), (1, [.125, .375, .5, .75, 1]), (1, [.125, .5, .75, 1])], arah=(0, 1, .1)); orn('jok', 'jok', lambda i, j: (.23, .55 + .10 * j, -.59 + .48 * i), 1, 1, K2, (1, 0, 0)); orn('jok', 'jok', lambda i, j: (.23, .65 + (H - .68) * j, -.51 - .07 * j - .09 * i), 1, 1, K2, (1, 0, 0))
        orn('tiang_jok', 'baja_gelap', lambda i, j: (.12 * i, .50 + .06 * j, -.18), 1, 1, K2, (0, 0, 1)); orn('tiang_jok', 'baja_gelap', lambda i, j: (.12, .50 + .06 * j, -.52 + .34 * i), 1, 1, K1, (1, 0, 0))
        pipa('sandaran_tangan', 'gelap', [(.26, .60, -.50), (.26, .82, -.50), (.26, .84, -.22)], .020, [2, 2, None])
        # batang kemudi, papan kendali, setang, lampu, dan keranjang
        z = lambda y: .54 - .24 * (y - .40) / .52
        orn('kemudi', 'baja_gelap', lambda i, j: (.032 * math.cos(math.pi * (j / 3 - .5)), .40 + .50 * i + .013 * math.sin(math.pi * (j / 3 - .5)), z(.40 + .50 * i) + .029 * math.sin(math.pi * (j / 3 - .5))), 1, 3, [(1, 3), (1, 1), None], (1, 0, 0))
        balok3('kendali', 'gelap', 0, .11, .86, .96, .25, .33, K2); orn('kendali', 'gelap', lambda i, j: (.11 * i, .86 + .10 * j, .25), 1, 1, K2, (0, 0, -1)); tambah('lampu', 'cahaya', '', lambda i, j: (.05 * i, .89 + .05 * j, .333), 1, 1, K2, (0, 0, 1))
        pipa('setang', 'karet', [(.05, .93, .28), (.20, .95, .26), (.29, .94, .19)], .016, [2, 2, None], (0, 1, 0))
        balok3('keranjang', 'baja_gelap', 0, .16, .56, .76, .48, L, K2); orn('keranjang', 'baja_gelap', lambda i, j: (.16 * i, .56 + .20 * j, .48), 1, 1, K1, (0, 0, -1))
        for zr, R in ((-.42, .16), (.47, .13)):
            lk = lambda q, x, q0=R, zr=zr: (x, q0 + q0 * math.sin(q), zr + q0 * math.cos(q))
            for a, ar, kk in ((1, (0, -1, 0), [(8, 1), (4, 1), (3, 1)]), (0, (0, 1, 0), [(8, 1), (4, 1), (3, 1)])): orn('ban', 'karet', lambda i, j, lk=lk, a=a: lk(math.pi * (a + i / 24), w - .09 + .09 * j), 24, 1, kk, ar)
            for r0, r1, uv in ((.6, 1, 'karet'), (.01, .6, 'baja')): orn('pelek', uv, lambda i, j, zr=zr, R=R, r0=r0, r1=r1: (w - .001, R + R * (r0 + (r1 - r0) * j) * math.sin(math.tau * i / 12), zr + R * (r0 + (r1 - r0) * j) * math.cos(math.tau * i / 12)), 12, 1, [(12, 1), (6, 1), None], (1, 0, 0))

    def kursi_salat():
        """kursi salat lipat: rangka pipa baja, dudukan dan sandaran berlapis; menghadap +z. bentang, garis, tinggi = ukuran luar"""
        w, L, H = p['bentang'] / 2 - .012, p['garis'] / 2, p['tinggi']; r = .012
        pipa('kaki', 'baja', [(w, 0, L - .02), (w, .43, L - .05), (w, .43, -L + .09)], r, [2, 2, 2]); pipa('kaki', 'baja', [(w, 0, -L + .015), (w, .43, -L + .09), (w, H, -L + .02)], r, [2, 2, 2])
        for z in (L - .03, -L + .035): pipa('palang', 'baja', [(0, .13, z), (w, .13, z)], r * .9, [1, 1, None], (0, 1, 0))
        a, b = -L + .08, L - .03; rel('dudukan', 'jok', 0, w - .01, [(a, .42), (a, .465), (b - .03, .465), (b, .45), (b, .42)], [(1, 4), (1, 4), (1, [0, .25, 1])], arah=(0, 1, .1)); orn('dudukan', 'jok', lambda i, j: (w - .01, .42 + .045 * j, a + (b - .01 - a) * i), 1, 1, K2, (1, 0, 0)); orn('dudukan', 'gelap', lambda i, j: (w * i, .42, a + (b - a) * j), 1, 1, K1, (0, -1, 0))
        q = lambda y: -L + .09 - .07 * (y - .43) / (H - .43)
        for e, ar in ((.022, 1), (-.016, -1)): orn('sandaran', 'jok', lambda i, j, e=e: ((w - .01) * i, .56 + (H - .59) * j, q(.56 + (H - .59) * j) + e), 1, 1, K3, (0, 0, ar))
        orn('sandaran', 'jok', lambda i, j: ((w - .01) * i, H - .03, q(H) - .016 + .038 * j), 1, 1, K1, (0, 1, 0))

    JENIS = (lengkungan, plafon, lampu, kapital, kubah, sekat, tiang_batu, lengkung_polos, kubah_pendentif, kubah_luar, mihrab, mimbar, lampu_cincin, mahkota, tenda,
             tiang_nabawi, lengkung_belang, plafon_petak, lampu_nabawi, kubah_geser_dalam, kisi_kamar, mihrab_nabawi, mimbar_nabawi, mukabbariyah, lampu_utsmani, dinding_kiblat, dakka, balok_lentera,
             tiang_haram, masaa_dinding, masaa_tiang, masaa_plafon, masaa_lampu, masaa_hijau, bukit, cincin_safa, pintu_marwah, ambang,
             maqam, lentera_hijr, gerbang_hijr, serambi, serambi_kubah, serambi_tiang, serambi_pilar,
             esk_anak, esk_badan, esk_ujung, tangga_anak, tangga_pagar, tangga_tiang, lift_portal, lift_daun, lift_dinding, lift_mahkota, lift_kabin,
             atap_kanopi, atap_kereta, atap_loket, dinding_lorong,
             pilar_abdullah, lampu_segi8, dinding_halaman, atap_kaca_geser, medali_lantai, kepala_tiang, balok_plafon, pintu_sayap, kanopi_pintu,
             pintu_basemen, saluran_udara, rehal, wudu_deret, kereta_listrik, kursi_salat); j = int(round(p['jenis']))
    if not 1 <= j <= len(JENIS): raise ValueError('jenis tidak dikenal: %s' % j)
    JENIS[j - 1]()
    return surf, json.dumps({'param': {n: v for n, v in p.items() if n != 'gaya' or v}, 'lod': lod}, separators=(',', ':'))


try: permukaan, data = bangun({n: float(globals()[n]) for n in NAMA})
except KeyError: pass                                           # diimpor sebagai modul, bukan di dalam Grasshopper

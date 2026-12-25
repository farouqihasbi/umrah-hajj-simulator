#! python3
# Modul interior Masjidil Haram sebagai permukaan NURBS (RhinoCommon, Rhino 9, Python 3): lengkungan di antara tiang ruang salat
# (`riwaq`), lengkung besar lorong gerbang dengan pilarnya (`lorong`), kapital di awal lengkung (`kapital`), plafon berpanel
# bertingkat (`plafon`), lampu gantung (`lampu`), dan sisi dalam kubah sayap Raja Fahd (`kubah`).
#
# Berkas ini adalah isi komponen Python 3 di interior.gh; jalankan_interior.py yang memasangnya. Masukannya slider (interior.json):
#   jenis    1 lengkungan, 2 plafon, 3 lampu gantung, 4 kapital, 5 sisi dalam kubah (bentang = sisi bukaan persegi, sayap = selisih setengah
#            sisi dan jari-jari tambur, dalam = tinggi ceruk peralihan, awal = tinggi tambur, puncak = tinggi puncak, lengan = jumlah jendela)
#   bentang  jarak antar-as tiang (lengkungan, plafon)      tinggi   tinggi plafon dari lantai
#   tebal    tebal dinding lengkungan                      kaki     setengah lebar kaki lengkung (dengan pilar: setengah lebar pilar);
#                                                                   kapital: jari-jari tiang di tempat kapital
#   awal     tinggi awal lengkung                          puncak   tinggi puncak lengkung (sisi dalam)
#   batu     lebar batu lengkung                           pelipit  tinggi awal pelipit di atas lengkung
#   sayap    setengah lebar balok plafon (kapital: setengah sisi papan atas)   dalam   kedalaman panel plafon (kapital: kedalaman ceruk)
#   pilar    1 = lengkungan berdiri sendiri dengan dua pilar; 0 = bertumpu pada tiang yang sudah ada
#   sel      jumlah ceruk kapital per sisi (genap)          tingkat  jumlah tingkat bingkai plafon
#   khusus kapital: tebal = lebar balok dudukan di atas papan, puncak = tinggi atas dudukan, batu = setengah lebar pilaster,
#   gantung = jarak muka pilaster dari sumbu tiang, pelipit = tinggi atas pilaster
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
        peta: cara memberi UV di Blender ('p' satu titik warna, 'xy' atau 'xz' proyeksi pada `kotak`, 'us' mengikuti arah u permukaan,
        'uk' arah u dari kotak[0] sampai kotak[1] pada gambar)"""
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

    # ---- kepala tiang persegi, bersusun dari bawah: pelipit, pita zigzag yang melebar, pelipit, deret ceruk, pelipit atas, garis emas, papan atas.
    # tiap baris: (nama, bahan, uv, [(tonjolan dari badan, tinggi di bawah awal lengkung)], kisi tegak di tiga tingkat detail)
    SUSUN = [('pelipit', 'marmer', '', [(0, -.72), (.045, -.70), (.045, -.65), (.03, -.635)], (3, None, None)),
             ('zigzag', 'ornamen', 'zigzag', [(.03, -.635), (.13, -.43)], (1, None, None)), ('zigzag', 'ornamen', 'zigzag', [(0, -.72), (.13, -.43)], (None, 1, None)),
             ('pelipit', 'marmer', '', [(.13, -.43), (.145, -.42), (.145, -.39), (.125, -.38)], (3, None, None)),
             ('ceruk', 'ornamen', 'ceruk', [(.125, -.38), (.125, -.10)], (1, None, None)), ('ceruk', 'ornamen', 'ceruk', [(.13, -.43), (.13, -.10)], (None, 1, None)),
             ('papan', 'marmer', '', [(.125, -.10), (.18, -.07)], (1, 1, None)),
             ('garis', 'ornamen', 'emas', [(.18, -.07), (.19, -.065), (.19, -.038), (.18, -.033)], (3, None, None)), ('garis', 'ornamen', 'emas', [(.18, -.07), (.18, -.033)], (None, 1, None)),
             ('papan', 'marmer', '', [(.18, -.033), (.18, 0), (-.1, 0)], (2, 2, None)),
             ('zigzag', 'ornamen', 'zigzag', [(0, -.72), (.13, -.43)], (None, None, 1)), ('ceruk', 'ornamen', 'ceruk', [(.13, -.43), (.18, 0)], (None, None, 1))]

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
            tambah(nama, bahan, uv, lambda i, j: (r - prof[j][0], prof[j][1], (pz + prof[j][0]) * i), 1, n, kisi, (-1, .1, 0), 'uk', (.5, 1))
            tambah(nama, bahan, uv, lambda i, j: (r - prof[j][0] + (w - r + 2 * prof[j][0]) * i, prof[j][1], pz + prof[j][0]), 1, n, kisi, (0, .1, 1), 'uk', (0, 1))
            tambah(nama, bahan, uv, lambda i, j: (w + prof[j][0], prof[j][1], (pz + prof[j][0]) * i), 1, n, kisi, (1, .1, 0), 'uk', (.5, 1))
        yk = y0 - .72
        keliling('alas', 'marmer', '', [(.14, 0), (.14, .45), (.10, .50), (.10, .58), (.06, .63), (.08, .70), (.06, .78), (.02, .88), (0, .98)], [(1, 8), None, None])
        keliling('alas', 'marmer', '', [(.14, 0), (.14, .45), (0, .9)], [None, (1, 2), None])
        keliling('badan', 'marmer', '', [(0, .98), (0, yk)], [(1, 1), None, None])
        keliling('badan', 'marmer', '', [(0, .9), (0, yk)], [None, (1, 1), None])
        keliling('badan', 'marmer', '', [(0, 0), (0, y0)], [None, None, (1, 1)])
        for nama, bahan, uv, prof, nv in SUSUN: keliling(nama, bahan, uv, [(o, y0 + y) for o, y in prof], [(1, n) if n else None for n in nv])
        tambah('ujung', 'marmer', '', lambda i, j: (w, y0 + (yp - y0) * j, d * i), 1, 1, [(1, 1), (1, 1), (1, 1)], (1, 0, 0))
        tambah('ujung', 'marmer', '', lambda i, j: (w, yp + (h - yp) * j, d * i), 1, 1, [(1, 1), (1, 1), (1, 1)], (1, 0, 0))
        tambah('ujung', 'marmer', '', lambda i, j: (w, (yp, yb, h)[j], d + (0, S, S)[j] * i), 1, 2, [(1, 2), (1, 2), (1, 2)], (1, 0, 0))

    def kapital():
        jari, y0, A, sel = p['kaki'], p['awal'], p['sayap'], int(round(p['sel'])); D, yd = p['tebal'] / 2, p['puncak']; lp, dp, yp = p['batu'], p['gantung'], p['pelipit']; dlm = p['dalam']
        e0 = A - .19                                              # setengah sisi badan persegi, tepat di atas peralihan
        if e0 < jari: raise ValueError('kepala tiang lebih sempit daripada tiangnya')
        if sel < 2 or sel % 2: raise ValueError('jumlah ceruk per sisi harus genap')
        if D >= A or dp >= D: raise ValueError('dudukan harus lebih sempit daripada papan atas, dan pilaster lebih dangkal daripada dudukan')
        yb = y0 - .72
        def sisi(nama, bahan, uv, prof, kisi, K=(.5, 1)):
            """dua sisi tegak seperempat kepala tiang: prof = [(setengah sisi, tinggi)]; u = 0 di tengah sisi, 1 di sudut"""
            tambah(nama, bahan, uv, lambda i, j: (prof[j][0] * i, prof[j][1], prof[j][0]), 1, len(prof) - 1, kisi, (0, .1, 1), 'uk', K)
            tambah(nama, bahan, uv, lambda i, j: (prof[j][0], prof[j][1], prof[j][0] * i), 1, len(prof) - 1, kisi, (1, .1, 0), 'uk', K)
        # gelang di leher tiang, lalu peralihan dari lingkaran ke persegi; di sudut mulainya lebih rendah, seperti ujung gantung di foto
        putar('leher', 'marmer', '', [(jari - .02, yb - .40), (jari + .045, yb - .37), (jari + .045, yb - .31), (jari - .02, yb - .28)], [(6, 3), None, None], n=6)
        def alih(i, j, n=8, m=4):
            q = i / n * math.pi / 2; t = j / m; c = max(math.cos(q), math.sin(q)); f = t ** 1.9; turun = .10 + .14 * math.sin(2 * q) ** 2
            R = (jari - .01) * (1 - f) + e0 / c * f; return (R * math.cos(q), yb - turun * (1 - t), R * math.sin(q))
        tambah('alih', 'marmer', '', alih, 8, 4, [(8, 4), (2, 2), (2, 1)], ('r', 0, 0))
        for nama, bahan, uv, prof, nv in SUSUN:
            if nama == 'ceruk' and nv[0]: continue                # tingkat 0: ceruknya dibentuk sungguhan di bawah
            sisi(nama, bahan, uv, [(e0 + o, y0 + y) for o, y in prof], [(1, n) if n else None for n in nv])
        # deret ceruk berpuncak lancip: bidang muka di sekeliling ceruk, tebal ceruk, dan dinding belakangnya
        E, ya, H = e0 + .125, y0 - .38, .28; W = E / sel; a, tg, nk = W * .64, H * .50, H * .36
        tepi = [(-a, 0), (-a, tg), (-a * .66, tg + nk * .62), (0, tg + nk), (a * .66, tg + nk * .62), (a, tg), (a, 0)]
        luar = [(-W, 0), (-W, H), (-a * .66, H), (0, H), (a * .66, H), (W, H), (W, 0)]; dasar = [(-a, 0), (-a * .8, 0), (-a * .5, 0), (0, 0), (a * .5, 0), (a * .8, 0), (a, 0)]
        for k in range(sel // 2):
            c = W * (2 * k + 1)
            for letak, hadap in ((lambda u, y, z: (c + u, ya + y, z), (0, 0, 1)), (lambda u, y, z: (z, ya + y, c + u), (1, 0, 0))):
                L = lambda A_, za, B_, zb: (lambda i, j: letak(*((A_[i][0], A_[i][1], za) if j == 0 else (B_[i][0], B_[i][1], zb))))
                tambah('ceruk', 'ornamen', 'putih', L(tepi, E, luar, E), 6, 1, [(6, 1), None, None], hadap)
                tambah('ceruk', 'marmer', '', L(tepi, E, tepi, E - dlm), 6, 1, [(6, 1), None, None], (0, -1, 0))
                tambah('ceruk', 'ornamen', 'bingkai', L(dasar, E - dlm, tepi, E - dlm), 6, 1, [(6, 1), None, None], hadap)
        # balok dudukan lengkungan di atas papan, berukir; tingkat jauh polos
        ym = yd - .14
        sisi('dudukan', 'ornamen', 'dudukan', [(D, y0), (D, ym)], [(1, 1), (1, 1), None])
        sisi('dudukan', 'marmer', '', [(D, ym), (D + .03, ym + .03), (D + .03, ym + .06), (D - .06, yd), (.3, yd)], [(1, 4), None, None])
        sisi('dudukan', 'marmer', '', [(D, ym), (D, ym + .06), (D - .06, yd), (.3, yd)], [None, (1, 3), None])
        sisi('dudukan', 'marmer', '', [(D, y0), (D, yd)], [None, None, (1, 1)])
        # pilaster di tiap sisi: di dalam ruang tertutup dinding lengkungan, di tepi lorong terlihat dan menutup pertemuan dua lengkungan
        for tukar in (lambda x, y, z: (x, y, z), lambda x, y, z: (z, y, x)):
            T = lambda f, tukar=tukar: (lambda i, j: tukar(*f(i, j))); muka = tukar(0, 0, 1); samping = tukar(1, 0, 0)
            tambah('pilaster', 'ornamen', 'pilaster', T(lambda i, j: (lp * i, yd - .06 + (yp - .16 - yd + .06) * j, dp)), 1, 1, [(1, 1), (1, 1), None], muka, 'uk', (.5, 1))
            tambah('pilaster', 'marmer', '', T(lambda i, j: (lp, yd - .06 + (yp - .16 - yd + .06) * j, .36 + (dp - .36) * i)), 1, 1, [(1, 1), (1, 1), None], samping)
            kp = [(0, yp - .16), (.04, yp - .12), (.04, yp - .03), (0, yp)]
            tambah('pilaster', 'marmer', '', T(lambda i, j: ((lp + kp[j][0]) * i, kp[j][1], dp + kp[j][0])), 1, 3, [(1, 3), None, None], muka)
            tambah('pilaster', 'marmer', '', T(lambda i, j: (lp + kp[j][0], kp[j][1], .36 + (dp + kp[j][0] - .36) * i)), 1, 3, [(1, 3), None, None], samping)
            tambah('pilaster', 'marmer', '', T(lambda i, j: (lp * i, yd - .06 + (yp - yd + .06) * j, dp)), 1, 1, [None, None, (1, 1)], muka)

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

    j = int(round(p['jenis']))
    if j not in (1, 2, 3, 4, 5): raise ValueError('jenis tidak dikenal: %s' % j)
    (lengkungan, plafon, lampu, kapital, kubah)[j - 1]()
    return surf, json.dumps({'param': p, 'lod': lod}, separators=(',', ':'))


try: permukaan, data = bangun({n: float(globals()[n]) for n in NAMA})
except KeyError: pass                                           # diimpor sebagai modul, bukan di dalam Grasshopper

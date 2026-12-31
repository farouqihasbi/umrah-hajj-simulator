# Muqarnas kepala tiang Masjidil Haram sebagai permukaan NURBS Rhino, tiga jenis: perluasan Saudi pertama (tiang_c), lantai dasar sayap Raja Fahd (tiang_f), dan lantai atasnya (tiang_a).
#
#   pip install rhino3dm && python tools/rhino/ukiran_tiang.py
#
# Memakai sel muqarnas yang sama dengan ukiran_quba.py (kelas Modul). Menulis out/ukir_<modul>.3dm untuk Rhino dan out/ukir_<modul>.json, yang dibaca tools/blender/build_interior_haram.py
# dan digabung ke modul ih_kepala, ih_kepala5 dan ih_kapital. Papan atas, badan dan tiang kecil berulirnya tetap dari interior.py.
# Susunannya dari foto [38] (haram-01, haram-03, haram-05; docs/UKURAN.md): dua tingkat muqarnas dari batang bulat ke bujur sangkar, pita zigzag, lima lengkung kecil tiap muka, lalu
# ceruk bermuqarnas tiga tingkat di badan atasnya, diapit gerigi. Jumlah sel dan ukurannya PERKIRAAN.
import math

from ukiran_quba import UKUR, Modul
from ukiran_lain import denah, setengah

#: ukuran bersama dengan interior.json dan permainan; dijaga ukiranTiang.test.ts. kaki = jari-jari di pangkal, sisi = setengah lebar bujur sangkarnya, bawah = pangkal kepala tiang;
#: pita = tinggi mulai dan akhir pita zigzag, relung = akhir deretan lengkung kecil, muka = setengah lebar deretan itu di bawah dan di atas (bertemu papan atas interior.py);
#: badan = setengah lebar badan di atas papan, ceruk = [dasar, tiap batas tingkat, puncak], jari = setengah lebar ceruk di tiap batas, gerigi = tinggi gerigi pengapitnya
UKUR |= {
    'tiang_c': {'kaki': .345, 'sisi': .47, 'bawah': 4.30, 'mulai': 4.50, 'pita': [4.53, 4.61], 'relung': 4.865, 'muka': [.50, .53], 'badan': .47, 'ceruk': [5.005, 5.11, 5.20, 5.29, 5.36, 5.40], 'jari': [.235, .185, .125, .055], 'gerigi': 5.25, 'atas': 7.85, 'dasar': 'krem', 'gelap': 'ceruk_k'},
    'tiang_f': {'kaki': .425, 'sisi': .55, 'bawah': 3.49, 'mulai': 3.73, 'pita': [3.77, 3.88], 'relung': 4.205, 'muka': [.58, .62], 'badan': .50, 'ceruk': [4.305, 4.68, 4.86, 5.03, 5.17, 5.27], 'jari': [.250, .195, .130, .060], 'gerigi': 4.74, 'atas': 5.35, 'dasar': 'putih', 'gelap': 'ceruk_p'},
    'tiang_a': {'kaki': .425, 'sisi': .55, 'bawah': 4.385, 'mulai': 4.565, 'pita': [4.60, 4.69], 'relung': 4.885, 'muka': [.58, .62], 'badan': .56, 'ceruk': [5.005, 5.22, 5.35, 5.47, 5.57, 5.64], 'jari': [.270, .210, .140, .065], 'gerigi': 5.28, 'atas': 5.90, 'dasar': 'putih', 'gelap': 'ceruk_p'},
}
SEL_LEHER, SEL_RELUNG, SEL_CERUK, LIKU = 2, 5, 3, 7          # setengah sel per seperdelapan keliling, per setengah muka, per seperempat elips; liku zigzag per setengah muka
SATU, DEKAT = [(1, 1), None, None, (1, 1)], [(1, 1), (1, 1), None, (1, 1)]


def tiang(nama):
    m, p = Modul(nama), UKUR[nama]; W, G = p['dasar'], p['gelap']
    for muka in (0, 1):
        T = (lambda a, y, b: (a, y, b)) if muka else (lambda a, y, b: (b, y, a))           # a = sepanjang muka, b = ke luar
        A = lambda a, y, b: T(a, y, b)
        def bidang(n, uv, x0, x1, bawah, atas, kisi=SATU, arah=(0, 0, 1)):                 # bidang lurus di antara dua garis mendatar (y, b); x1 boleh fungsi b (sudut bertemu miring)
            u = lambda x, b: b if x is None else x; m.nurbs(n, uv, [[T(u(x, b), y, b) for y, b in (bawah, atas)] for x in (x0, x1)], 1, 1, kisi, A(*arah))
        # leher: dua tingkat muqarnas dari lingkaran ke bujur sangkar; d = 0 lingkaran, 1 bujur sangkar
        n, y0, y2, r, s = SEL_LEHER, p['bawah'], p['mulai'], p['kaki'], p['sisi']
        def sudut(k, d): q = math.pi / 4 * k / n; return (r * math.sin(q) * (1 - d) + s * math.tan(q) * d, r * math.cos(q) * (1 - d) + s * d)
        g = denah(sudut); pos = lambda u, d, y: (lambda c: T(c[0], y, c[1]))(g(min(u, n - 1e-7), d)); D, Y = (0, .45, 1), (y0, y0 + (y2 - y0) * .5, y2)
        for i in range(2):
            h = Y[i + 1] - Y[i]
            for k in range(n): ul, ua = setengah(k, i == 1); m.sel(pos, A(math.sin(.2 + .4 * k), -.5, 1), ul, ua, D[i], D[i] - .06, D[i + 1], Y[i], Y[i], Y[i] + h * .80, Y[i + 1], [(2, 2), None, None, (10, 10)], (G, W, W))
        # pelipit, lalu pita zigzag: satu rusuk berliku di antara dua tepi lurus (jaring derajat 1)
        (za, zb), (ma, mb) = p['pita'], p['muka']; q = LIKU
        bidang('pelipit', W, 0, None, (y2, s), (y2 + (za - y2) * .4, ma)); bidang('pelipit', W, 0, None, (y2 + (za - y2) * .4, ma), (za, ma))
        zig = [[(lambda b: T(b * i / q, za + (zb - za) * (j / 2 + (.26 * (-1) ** i if j == 1 else 0)), b))(ma + (.036 if j == 1 else 0)) for j in range(3)] for i in range(q + 1)]
        m.nurbs('zigzag', W, zig, 1, 1, [([i / q for i in range(q + 1)], [0, .5, 1]), None, None, ([i / q for i in range(q + 1)], [0, .5, 1])], A(0, 0, 1))
        # lima lengkung kecil tiap muka (tengah muka = puncak lengkung), melebar sampai papan atas
        n, yr = SEL_RELUNG, p['relung']; h = yr - zb; rata = lambda u, d, y: T(u / n * d, y, d)
        for k in range(n): ul, ua = setengah(k, False); m.sel(rata, A(0, -.1, 1), ul, ua, ma, ma - .05, mb, zb, zb + h * .46, zb + h * .84, yr, [(2, 1), None, None, (10, 10)], (G, W, W), .72)
        # ceruk: badan setengah elips, tiga tingkat muqarnas yang menyempit, dan tudung kecil di puncaknya
        n, C, J, c = SEL_CERUK, p['ceruk'], p['jari'], p['badan']; yb, Yt, yp = C[0], C[1:5], C[5]; pipih = .78
        el = denah(lambda k, r: (r * math.cos(math.pi / 2 * min(k, n) / n) if k < n else 0, c - r * pipih * math.sin(math.pi / 2 * min(k, n) / n))); ps = lambda u, d, y: (lambda e: T(e[0], y, e[1]))(el(min(u, n - 1e-7), -d))
        for k in range(n):
            t = math.pi / 2 * (k + .5) / n; N = A(-math.cos(t), -.1, math.sin(t)); u1 = k + 1 - 1e-7
            m.nurbs('dinding ceruk', G, [[ps(u, -J[0], y) for y in (yb, Yt[0])] for u in (k, u1)], 1, 1, SATU, N)
            m.nurbs('lantai ceruk', W, [[ps(u, -J[0], yb), T(el(min(u, n - 1e-7), J[0])[0], yb, c)] for u in (k, u1)], 1, 1, SATU, (0, 1, 0))
            m.nurbs('tudung', G, [[ps(u, -J[3], Yt[3]), T(0, yp, c)] for u in (k, u1)], 1, 1, SATU, A(0, -.6, 1))
            for i in range(3): h = Yt[i + 1] - Yt[i]; ul, ua = setengah(k, i % 2 == 1); m.sel(ps, N, ul, ua, -J[i], -(J[i] + .02), -J[i + 1], Yt[i], Yt[i] + h * .22, Yt[i] + h * .88, Yt[i + 1], [(2, 2), None, None, (10, 10)], (G, W, W))
        # muka badan di sekeliling ceruk: tepinya bertangga mengikuti tingkat muqarnasnya
        yg, x0 = p['gerigi'], J[0] + .015; bidang('muka badan', W, J[0], x0, (yb, c), (Yt[0], c))
        batas = sorted({Yt[0], yg, *Yt[1:4]})
        for a, b in zip([yb] + [v for v in batas if v < yg], [v for v in batas if v <= yg]): a >= Yt[0] and bidang('muka badan', W, J[1 + sum(a >= v - 1e-9 for v in Yt[1:3])], x0, (a, c), (b, c))
        for a, b in zip([v for v in batas if v >= yg], [v for v in batas if v > yg]): bidang('muka badan', W, J[1 + sum(a >= v - 1e-9 for v in Yt[1:3])], None, (a, c), (b, c))
        m.nurbs('muka badan', W, [[T(J[3], Yt[3], c), T(0, yp, c)], [T(c, Yt[3], c), T(c, yp, c)]], 1, 1, SATU, A(0, 0, 1)); bidang('muka badan', W, 0, None, (yp, c), (p['atas'] if nama != 'tiang_c' else yp + .02, c))
        # gerigi pengapit: dua rusuk berliku yang bertumpuk, maju dari muka badan
        N1, N2 = 4, 4; ger = [[(lambda b: T(x0 + ((b if i == N1 else c) - x0) * i / N1, yb + (yg - yb) * (j + (.42 * (-1) ** i if 0 < j < N2 else 0)) / N2, b))(c + (.036 if j % 2 else 0)) for j in range(N2 + 1)] for i in range(N1 + 1)]
        U = [i / 4 for i in range(5)]; m.nurbs('gerigi', W, ger, 1, 1, [(U, U), None, None, (U, U)], A(0, 0, 1))
        if nama == 'tiang_c':                                    # ceruk tinggi di antara dua tiang kecil, hanya terlihat di muka yang tidak ditempati lengkungan: gambar
            bidang('ceruk tinggi', 'ceruk_c', 0, None, (yp + .02, c), (p['atas'], c), DEKAT)
        # jarak sedang: bidang sederhana bergambar foto muka halusnya (build_interior_haram.py, foto_tiang)
        jauh = [None, (1, 1), None, None]
        for k in range(2): m.nurbs('leher jauh', W, [[(lambda e: T(e[0], y0, e[1]))(sudut(v, 0)), (lambda e: T(e[0], y2, e[1]))(sudut(v, 1))] for v in (k, k + 1)], 1, 1, jauh, A(0, -.4, 1))
        nama == 'tiang_f' and bidang('garis emas', 'emas', 0, None, (4.20, .707), (4.27, .707), jauh)   # garis emas papan atasnya tetap terlihat dari jarak sedang
        bidang('kepala jauh', 'foto_kepala' + nama[-2:], 0, None, (y2, s), (yr, mb), jauh); bidang('ceruk jauh', 'foto_ceruk' + nama[-2:], 0, None, (yb, c), (p['atas'] if nama != 'tiang_c' else yp + .02, c), jauh)
    for l in m.lod:
        for q in l:
            if q['uv'].startswith('foto_') or q['uv'] == 'ceruk_c': q['m'] = 'uv'
    m.tulis()


if __name__ == '__main__':
    for n in ('tiang_c', 'tiang_f', 'tiang_a'): tiang(n)

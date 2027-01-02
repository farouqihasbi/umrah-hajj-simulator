# Ukiran gerbang besar Masjidil Haram (Gerbang Raja Abdulaziz, Raja Fahd, Umrah, Al-Fath) sebagai permukaan NURBS Rhino.
#
#   pip install rhino3dm && python tools/rhino/ukiran_gerbang.py
#
# Delapan bagian, masing-masing satu modul di kerangkanya sendiri (x sepanjang dinding, y atas, z ke luar; di Rhino (x, -z, y)). Menulis out/ukir_<modul>.3dm untuk Rhino dan
# out/ukir_<modul>.json, yang dibaca dan ditata tools/blender/build_fasad_haram.py (modul gb_ukir). Kelas Modul dan sel muqarnasnya dari ukiran_quba.py.
#   gb_kepala  kepala tiang: daun melengkung, badan persegi, sepasang gulungan di tiap muka         (seperempat, dicerminkan)
#   gb_cuping  konsol muqarnas tiga tingkat di kaki lengkung                                          (utuh, maju ke +x)
#   gb_roset   roset berpusar, jari-jari 1                                                            (utuh, tidak setangkup)
#   gb_tudung  relung beratap runcing berisi kipas, di atas deret konsol                              (setengah)
#   gb_konsol  konsol bertingkat: panjang dan pendek dibedakan namanya                                (utuh)
#   gb_gulung  lis pelipit yang turun di sisi puncak dan berakhir gulungan, ke arah +x                (utuh)
#   gb_daun    daun kipas di bahu menara, mekar ke arah +x                                            (utuh)
#   gb_jendela papan berlengkung tiga: tengah bercuping, kedua sisinya runcing                        (setengah)
# Bentuknya dilihat dari foto F6, F8, F9 dan F10 (docs/RISET-FASAD.md, "Gerbang besar menurut foto"); UKURANNYA PERKIRAAN.
import math

from ukiran_quba import S2, UKUR, Modul
from ukiran_lain import setengah

#: ukuran bersama dengan build_fasad_haram.py dan permainan; dijaga ukiranGerbang.test.ts
UKUR |= {
    'gb_kepala': {'kaki': .27, 'tinggi': .9, 'badan': .42, 'papan': .5},
    'gb_cuping': {'dalam': .7, 'tinggi': .95, 'maju': [0, .08, .16, .24]},
    'gb_roset': {'kelopak': 10, 'tebal': .55},
    'gb_tudung': {'half': .4, 'bahu': .62, 'puncak': 1.05, 'tebal': .16, 'bingkai': .07, 'strip': .2},
    'gb_konsol': {'half': .15, 'maju': .66, 'panjang': 1.5, 'pendek': .62},
    'gb_gulung': {'half': .27, 'panjang': 3.6, 'jari': .55, 'putaran': 1.6},
    'gb_daun': {'helai': 7, 'jari': 1.25},
    'gb_jendela': {'half': 1.5, 'atas': 3.85, 'tengah': [.5, 2.55, 3.5], 'samping': [1.08, .27, 2.45, 3.05], 'dalam': .34},
}
SATU = [(1, 1), (1, 1), None, (1, 1)]


def kepala():
    m, p = Modul('gb_kepala'), UKUR['gb_kepala']; r, h, b, a = p['kaki'], p['tinggi'], p['badan'], p['papan']
    m.putar('genta', 'putih', [(r, 0), (r * 1.16, .005), (r * 1.18, .07), (r * .98, .08), (r * 1.02, .3), (r * 1.25, .46), (b * .98, .5)], (0, 0), [(3, 5), (2, 2), None, (16, 24)], 0, 1)
    # delapan daun yang ujungnya melengkung keluar lalu turun; tiap sisi tulang daunnya satu permukaan
    for c, sisi in ((0, (1,)), (math.pi / 4, (-1, 1)), (math.pi / 2, (-1,))):
        for s in sisi:
            K = []
            for q, gd in ((0, .035), (.55, .03), (1, -.01)):
                K.append([((ro + gd) * math.cos(c + s * q * w / ro), y, (ro + gd) * math.sin(c + s * q * w / ro)) for w, ro, y in ((.10, r, .07), (.125, r * 1.06, .22), (.12, r * 1.22, .36), (.085, r * 1.75, .47), (.02, r * 1.78, .34))])
            m.nurbs('daun', 'putih', K, 2, 3, [(1, 4), (1, 2), None, (8, 20)], (math.cos(c + s * .15), .25, math.sin(c + s * .15)))
    # badan persegi, dan papan atas berlis
    for T in (lambda u, y, d: (u, y, d), lambda u, y, d: (d, y, u)):
        N = lambda u, y, d: T(u, y, d)
        m.nurbs('badan', 'putih', [[T(0, .48, b), T(0, h - .14, b)], [T(b, .48, b), T(b, h - .14, b)]], 1, 1, SATU, N(0, 0, 1))
        m.nurbs('lis papan', 'putih', [[T(0, h - .14, b), T(0, h - .11, b + .02), T(0, h - .09, a), T(0, h - .07, a), T(0, h, a)], [T(b, h - .14, b), T(b + .02, h - .11, b + .02), T(a, h - .09, a), T(a, h - .07, a), T(a, h, a)]], 1, 2, [(1, 3), (1, 1), None, (1, 12)], N(0, -.3, 1))
        # gulungan: pita cembung yang berpusar 1,6 putaran ke matanya
        n, K = 14, []
        for i in range(n + 1):
            t = i / n; ro = .165 * (1 - t) ** .9 + .022; an = math.pi * .5 - t * 1.6 * 2 * math.pi; w = .034 * (1 - .5 * t)
            K.append([T(.265 + (ro + e) * math.cos(an), .60 + (ro + e) * math.sin(an), b + g) for e, g in ((-w, .004), (0, .075), (w, .004))])
        m.nurbs('gulungan', 'putih', K, 3, 2, [(11, 2), (6, 1), None, (60, 8)], N(0, 0, 1))
        m.nurbs('bibir', 'putih', [[T(0, .78, b + .004), T(0, .745, b + .055), T(0, .71, b + .004)], [T(.265, .80, b + .004), T(.265, .765, b + .055), T(.265, .73, b + .004)]], 1, 2, [(1, 2), (1, 1), None, (1, 8)], N(0, 0, 1))
    m.nurbs('sisi bawah', 'putih', [[(0, .48, 0), (0, .48, b)], [(b, .48, 0), (b, .48, b)]], 1, 1, [(1, 1), None, None, (1, 1)], (0, -1, 0)); m.tulis()


def cuping():
    m, p = Modul('gb_cuping'), UKUR['gb_cuping']; n, D, W = 4, p['maju'], p['dalam']; h = p['tinggi'] / 3; pos = lambda u, d, y: (d, y, (u / n - .5) * W)
    for i in range(3):
        y0 = i * h
        for k in range(n): ul, ua = setengah(k, i % 2 == 0); m.sel(pos, (1, -.3, 0), ul, ua, D[i], D[i] - .05, D[i + 1], y0, y0 + h * .2, y0 + h * .82, y0 + h, [(1, 2), (1, 1), None, (10, 10)], ('krem', 'putih', 'putih'))
        for s in (-1, 1): z = s * W / 2; m.nurbs('pipi', 'putih', [[(-.02, y0, z), (-.02, y0 + h, z)], [(D[i + 1], y0, z), (D[i + 1], y0 + h, z)]], 1, 1, SATU, (0, 0, s))
    m.tulis()


def roset():
    m, p = Modul('gb_roset'), UKUR['gb_roset']; n, T = p['kelopak'], p['tebal']; kubah = lambda r: T * (1 - r ** 2.4)
    for k in range(n):
        K = []
        for r in (.17, .45, .78, 1.0):
            a = 2 * math.pi * k / n + 1.15 * (r - .17); d = 2 * math.pi / n; K.append([(r * math.cos(a + d * q), r * math.sin(a + d * q), kubah(r) + g * r) for q, g in ((0, 0), (.2, .3), (.75, .16), (1, 0))])
        m.nurbs('kelopak', 'putih' if k % 2 else 'krem', K, 3, 3, [(2, 2), None, None, (12, 10)], (0, 0, 1))
    K = [[(r * math.cos(a), r * math.sin(a), z) for r, z in ((0, T + .2), (.12, T + .2), (.2, T - .06))] for a in (2 * math.pi * i / 8 for i in range(9))]
    for i in range(8): m.nurbs('inti', 'putih', K[i:i + 2], 1, 2, [(1, 1), None, None, (4, 8)], (0, 0, 1))
    # jarak sedang: kubah bersudut delapan
    for i in range(8): a, b = (2 * math.pi * j / 8 for j in (i, i + 1)); m.nurbs('kubah jauh', 'putih', [[(math.cos(q), math.sin(q), 0), (0, 0, T + .05)] for q in (a, b)], 1, 1, [None, (1, 1), None, None], (0, 0, 1))
    m.tulis()


def tudung():
    m, p = Modul('gb_tudung'), UKUR['gb_tudung']; w, ys, yp, t, b, s = (p[k] for k in ('half', 'bahu', 'puncak', 'tebal', 'bingkai', 'strip')); wi, ysi, ypi = w - b, ys - b * .35, yp - b * 1.35; z1 = t - .09
    L = [(w, 0), (w, ys), (0, yp)]; I = [(wi, 0), (wi, ysi), (0, ypi)]
    for (a, c), (d, e) in zip(zip(L, L[1:]), zip(I, I[1:])):
        m.nurbs('bingkai', 'putih', [[(*a, t), (*d, t)], [(*c, t), (*e, t)]], 1, 1, SATU, (0, 0, 1)); m.nurbs('tebal', 'putih', [[(*a, 0), (*a, t)], [(*c, 0), (*c, t)]], 1, 1, SATU, (1, .8, 0)); m.nurbs('tebal dalam', 'emas', [[(*d, t), (*d, z1)], [(*e, t), (*e, z1)]], 1, 1, [(1, 1), None, None, (1, 1)], (-1, -.8, 0))
    m.nurbs('strip', 'emas', [[(0, 0, z1 + .03), (0, s, z1 + .03)], [(wi, 0, z1 + .03), (wi, s, z1 + .03)]], 1, 1, SATU, (0, 0, 1))
    # kipas: tiap helai satu permukaan cembung dari pusat bawah ke tepi dalam bingkainya
    def tepi(a): x, y = math.cos(a), math.sin(a); q = (ypi - s) / (y + x * (ypi - ysi) / wi); return min(q, wi / x if x > 1e-9 else 9) * .97
    n, d = 4, math.pi / 2 / 3.5
    for k in range(n):
        a0, a1 = k * d, min(math.pi / 2, (k + 1) * d); tengah = k == n - 1; K = []
        for q in (.06, .55, .92, 1.0):
            K.append([(r * math.cos(a), s + r * math.sin(a), z1 + g * (.4 + .6 * q) * (1 if q < .99 else .2)) for a, g in (((a0, 0), ((a0 + a1) / 2, .075), (a1, .075)) if tengah else ((a0, 0), ((a0 + a1) / 2, .13), (a1, 0))) for r in (q * tepi(a),)])
        m.nurbs('kipas', 'emas', K, 3, 2, [(2, 1 if tengah else 2), None, None, (10, 10)], (0, 0, 1))
    m.nurbs('dasar', 'hitam', [[(0, s, z1), (wi, s, z1)], [(0, ypi, z1), (wi, ysi, z1)]], 1, 1, [(1, 1), (1, 1), None, (1, 1)], (0, 0, 1))
    m.nurbs('alas', 'putih', [[(0, 0, 0), (0, 0, t)], [(w, 0, 0), (w, 0, t)]], 1, 1, SATU, (0, -1, 0)); m.tulis()


def konsol():
    m, p = Modul('gb_konsol'), UKUR['gb_konsol']; w, D = p['half'], p['maju']
    for nama, tinggi, n in (('panjang', p['panjang'], 3), ('pendek', p['pendek'], 1)):
        h, d = tinggi / n, D / (n + .35)
        for i in range(n):
            zo, y0 = D - i * d, -i * h; zi, ya, yb = (zo - d if i < n - 1 or n == 1 else 0), y0 - h * .5, y0 - h
            if n == 1: zi = .06
            m.nurbs(f'{nama} muka', 'putih', [[(x, y0, zo), (x, ya, zo)] for x in (-w, w)], 1, 1, SATU, (0, 0, 1))
            m.nurbs(f'{nama} cekung', 'emas' if i % 2 == 0 else 'putih', [[(x, ya, zo), (x, ya, zi), (x, yb, zi)] for x in (-w, w)], 1, 2, [(1, 3), (1, 1), None, (1, 16)], (0, -.6, 1), [1, S2, 1])
            for s in (-1, 1):
                m.nurbs(f'{nama} pipi', 'putih', [[(s * w, y0, 0), (s * w, ya, 0)], [(s * w, y0, zo), (s * w, ya, zo)]], 1, 1, SATU, (s, 0, 0))
                m.nurbs(f'{nama} pipi', 'putih', [[(s * w, ya, 0), (s * w, (ya + yb) / 2, 0), (s * w, yb, 0)], [(s * w, ya, zo), (s * w, ya, zi), (s * w, yb, zi)]], 1, 2, [(1, 3), (1, 1), None, (1, 16)], (s, 0, 0), [[1, 1, 1], [1, S2, 1]])
    m.tulis()


def gulung():
    m, p = Modul('gb_gulung'), UKUR['gb_gulung']; w, H, R, P = p['half'], p['panjang'], p['jari'], p['putaran']
    PR = [(-1, 0), (-1, .2), (-.62, .24), (-.45, .1), (0, .15), (.45, .1), (.62, .24), (1, .2), (1, 0)]; U = [0, 1 / 8, 2 / 8, 3 / 8, 5 / 8, 6 / 8, 7 / 8, 1]
    # bagian tegaknya; sumbu jalurnya di x = 0, pusat gulungan di (R, 0)
    m.nurbs('lis', 'putih', [[(e * w, y, z) for e, z in PR] for y in (H, 0)], 1, 1, [(1, U), (1, [0, 1 / 8, 7 / 8, 1]), None, (1, U)], (0, 0, 1))
    n, K = 22, []
    for i in range(n + 1):
        t = i / n; a = math.pi + P * 2 * math.pi * t; ro = R * (1 - t) ** .8 + .07; ww = w * (1 - .72 * t); K.append([(R + .07 + (ro - e * ww) * math.cos(a), (ro - e * ww) * math.sin(a), z * (1 - .25 * t) + .10 * t * (z > 0)) for e, z in PR])
    m.nurbs('gulungan', 'putih', K, 3, 1, [(18, U), (9, [0, 1 / 8, 7 / 8, 1]), None, (90, U)], (0, 0, 1)); m.tulis()


def daun():
    m, p = Modul('gb_daun'), UKUR['gb_daun']; n, R = p['helai'], p['jari']
    for i in range(n):
        q = i / (n - 1); a = math.radians(4 + 104 * q); L = R * (.82 + .3 * math.sin(math.pi * min(1, q * 1.15))); c, s = math.cos(a), math.sin(a); K = []
        for t, w, z in ((0, .05, .02), (.35, .15, .10), (.72, .17, .16), (.92, .08, .28), (1.0, .0, .34)):
            K.append([(c * L * t - s * e * w, s * L * t + c * e * w, z + g) for e, g in ((-1, 0), (0, .07), (1, 0))])
        m.nurbs('helai', 'putih', K, 3, 2, [(3, 2), (2, 1), None, (16, 8)], (0, 0, 1)); m.nurbs('punggung', 'putih', [[(x, y, z - .05) for x, y, z in k] for k in K], 3, 2, [(2, 1), None, None, (16, 4)], (0, 0, -1))
    m.tulis()


def jendela():
    m, p = Modul('gb_jendela'), UKUR['gb_jendela']; J, top, D = p['half'], p['atas'], p['dalam']; (rc, yc, pc), (cx, rs, ys, ps) = p['tengah'], p['samping']
    def lengkung(titik, bobot, k, balik=1):
        """satu ruas tepi lengkung: muka di atasnya sampai garis atas, dan tebal lubangnya"""
        m.nurbs('muka', 'krem', [[(x, y, 0), (x, top, 0)] for x, y in titik], 2, 1, [(k, 1), (max(1, k // 2), 1), None, (16, 1)], (0, 0, 1), [[b, b] for b in bobot])
        m.nurbs('tebal', 'krem', [[(x, y, 0), (x, y, -D)] for x, y in titik], 2, 1, [(k, 1), None, None, (16, 1)], (balik, -.5, 0), [[b, b] for b in bobot])
    # tengah: cuping kecil di kaki, lalu kepala bundar yang sedikit runcing
    yu = yc + .32; lengkung([(rc, yc), (rc, yu), (rc * .66, yu)], [1, S2, 1], 3, balik=-1); lengkung([(rc * .66, yu), (rc * .84, pc - .05), (0, pc)], [1, .8, 1], 4, balik=-1)
    for s in (-1, 1): lengkung([(cx + s * rs, ys), (cx + s * rs, ys + (ps - ys) * .62), (cx, ps)], [1, .9, 1], 3, balik=-s)
    # tiang papan di antara lubang, dari ambang sampai kaki lengkungnya
    for x0, x1, y in ((rc, cx - rs, yc), (cx + rs, J, ys)):
        m.nurbs('papan', 'krem', [[(x0, 0, 0), (x0, top, 0)], [(x1, 0, 0), (x1, top, 0)]], 1, 1, SATU, (0, 0, 1))
        for x, s in ((x0, -1), (x1, 1)):
            if x < J: m.nurbs('tebal', 'krem', [[(x, 0, 0), (x, yc if x == rc else ys, 0)], [(x, 0, -D), (x, yc if x == rc else ys, -D)]], 1, 1, [(1, 1), None, None, (1, 1)], (s, 0, 0))
    m.tulis()


if __name__ == '__main__':
    for f in (kepala, cuping, roset, tudung, konsol, gulung, daun, jendela): f()

# Kain ihram pria sebagai permukaan organik Rhino: SubD dan NURBS, tiga lembar.
#
#   pip install rhino3dm numpy scipy && python tools/rhino/ihram.py
#
#   izar         kain bawah: melilit pinggang satu putaran lebih, ujungnya menumpuk di depan, tepi atasnya digulung keluar
#   rida         kain atas menutup kedua bahu: dari dada kiri melingkari punggung dan bahu kanan, lalu ujungnya disampirkan ke bahu kiri dan jatuh di punggung
#   rida_idtiba  kain atas saat tawaf: lewat bawah ketiak kanan (bahu kanan terbuka), kedua ujungnya di bahu kiri
#
# Tiap kain SATU lembar terbuka, bukan tabung: arah u mengikuti lilitannya, arah v dari tepi atas ke tepi bawah. Lipatan besarnya ada di titik kendali.
# Di out/ihram.3dm, lapisan `NURBS` = lembar tipis derajat 3; lapisan `SubD` = kain yang sama setebal 4 mm, tepinya membulat (rhino3dm hanya bisa membuat SubD dari silinder,
# jadi kain tebal itu silinder yang dipipihkan: sisi luar turun, sisi dalam naik). Keduanya bisa diubah langsung di Rhino.
# Titik kendalinya ditulis ke out/ihram.json dan dibaca tools/blender/build_human.py, yang menjaga jaraknya dari badan dan dari lapisan di bawahnya, lalu menambah kerut halus.
# Ukuran: meter, tokoh menghadap -Y, kiri tokoh = +X, atas = +Z. Ukuran, letak lilitan dan lipatannya PERKIRAAN.
import json
import math
import os

import numpy as np
import rhino3dm as r3
from scipy.interpolate import CubicSpline, PchipInterpolator

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
TAU, PI = math.tau, math.pi


def sstep(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def kurva(tabel, x, i):
    T = np.array(sorted(tabel), float); return PchipInterpolator(T[:, 0], T[:, i])(np.clip(x, T[0, 0], T[-1, 0]))


def lonjong(a, w, df, db, e=2 / 2.2):
    """titik di tampang lonjong: setengah lebar w, tebal depan df, tebal belakang db; a = 0 di depan, positif ke kiri tokoh"""
    s, c = np.sin(a), np.cos(a); return np.sign(s) * np.abs(s) ** e * w, -np.sign(c) * np.abs(c) ** e * np.where(c > 0, df, db)


def arah_luar(K):
    """arah ke luar di tiap titik kendali (v x u)"""
    n = np.cross(np.gradient(K, axis=0), np.gradient(K, axis=1)); return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


# ---------------------------------------------------------------- izar
#: selubung kain bawah menurut tinggi: setengah lebar, setengah tebal depan, setengah tebal belakang
PINGGUL = [(1.05, .166, .117, .119), (.98, .177, .124, .131), (.90, .193, .132, .149), (.80, .201, .143, .157), (.65, .212, .168, .171), (.47, .224, .187, .187), (.30, .238, .204, .204), (.17, .248, .215, .216)]
TEPI_IZAR = lambda z: .52 - (1.0 - z) * .50          # arah tepi lilitan luar (radian dari depan): dari pinggang kiri turun menyerong ke kanan
KELIM_IZAR = .190
#: lipatan jatuh: arah, lebar (radian), dalam di keliman (m), mulai dari tinggi berapa; sengaja tidak rata
JATUH = [(.98, .17, .017, .84), (1.42, .15, .022, .97), (1.83, .16, .015, .74), (2.24, .17, .024, .98), (2.70, .18, .018, .86), (3.14, .16, .023, .96), (3.58, .18, .016, .78), (4.02, .16, .024, .99), (4.46, .17, .019, .88), (4.90, .16, .021, .95), (5.36, .20, .012, .70)]


def izar(nu=50):
    BARIS = [(.016, .972), (.025, .988), (.023, 1.016), (.010, 1.040), (-.003, 1.034), (-.003, 1.000), (.000, .955), (0, .880), (0, .780), (0, .670), (0, .555), (0, .435), (0, .310), (0, None)]; m = len(BARIS); K = np.zeros((m, nu, 3)); u = np.linspace(0, 1, nu)
    for j, (o, z0) in enumerate(BARIS):
        zt = KELIM_IZAR if z0 is None else z0; a = -.62 + u * (TAU + TEPI_IZAR(zt) + .62); dari = TAU + TEPI_IZAR(zt) - a                          # dari = jarak (radian) ke tepi luar
        z = np.full(nu, zt); k = float(sstep(1.0, .22, zt))
        if z0 is None: z = z + .007 * np.sin(2 * a + .8) + .005 * np.sin(5 * a) + .022 * sstep(.55, .0, dari)                                     # sudut kain luar sedikit terangkat
        if o > 0: z = z + .009 * np.sin(a + .8) + .004 * np.sin(4 * a + 2)                                                                       # gulungan pinggang tidak rata
        w, df, db = (kurva(PINGGUL, z, i) for i in (1, 2, 3)); f = np.zeros(nu)
        for c, l, d, mulai in JATUH:
            q = a - c - .05 * math.sin(7 * c) * (1 - zt); f += (np.exp(-(q / l) ** 2) * 1.35 - .42) * d * 1.25 * float(sstep(mulai, mulai - .62, zt))
        f += .0035 * np.cos(13 * a + 1) * float(sstep(.72, .95, zt)) * float(sstep(1.02, .96, zt))                                               # kain terkumpul di bawah gulungan
        depan = sstep(1.35, .9, dari); r = 1.0 - zt                                                                                               # lembar depan: rata, dengan tarikan menyerong dari simpul pinggang kiri
        f += depan * .0085 * np.cos(dari * (9 - 4 * r) + 1.2 + 5.5 * r) * math.exp(-((r - .30) / .30) ** 2)
        f += -.011 * sstep(.50, .05, a - TEPI_IZAR(zt)) + .0035 * depan                                                                          # ujung dalam menyelip di balik lembar luar
        x, y = lonjong(a, w + f + o, df + f + o, db + f + o); K[j] = np.stack([x, y + .003, z], -1)
    return K, dict(kelim=KELIM_IZAR)


# ---------------------------------------------------------------- rida dan idtiba'
#: selubung bahu dan badan, lengan ikut di dalamnya
BADAN = [(1.45, .096, .074, .082), (1.415, .140, .084, .100), (1.385, .184, .098, .116), (1.345, .226, .114, .130), (1.28, .250, .132, .142), (1.18, .264, .150, .150), (1.08, .273, .163, .156), (.95, .283, .172, .164), (.80, .288, .178, .170), (.60, .290, .184, .178)]
#: sisi kanan idtiba': kain lewat di antara lengan dan badan
KETIAK = [(1.30, .160, .112, .122), (1.18, .163, .122, .130), (1.08, .172, .140, .140), (.98, .194, .157, .158), (.88, .212, .168, .168), (.70, .222, .178, .178), (.55, .224, .182, .182)]


def melingkar(titik, a):
    """kurva menutup lewat titik (arah, nilai..)"""
    T = np.array(sorted(titik), float); T = np.vstack([T, T[:1] + np.r_[TAU, np.zeros(T.shape[1] - 1)]]); f = CubicSpline(T[:, 0], T[:, 1:], bc_type='periodic'); return f(np.mod(a - T[0, 0], TAU) + T[0, 0])


# tepi atas kain: (arah, x, y, z)
LEHER = {
    'rida': [(0, 0, -.088, 1.382), (.8, .060, -.066, 1.412), (PI / 2, .082, .002, 1.440), (2.3, .064, .070, 1.436), (PI, 0, .092, 1.426), (TAU - 2.3, -.064, .070, 1.436), (TAU - PI / 2, -.082, .002, 1.440), (TAU - .8, -.060, -.066, 1.412)],
    'rida_idtiba': [(0, -.004, -.110, 1.335), (.55, .043, -.086, 1.392), (PI / 2, .080, .004, 1.443), (2.5, .054, .090, 1.405), (PI, .002, .118, 1.350), (PI + .45, -.060, .128, 1.288), (PI + .95, -.130, .104, 1.222), (TAU - PI / 2, -.166, .004, 1.186), (TAU - .85, -.122, -.096, 1.222), (TAU - .38, -.058, -.116, 1.285)],
}
# tepi bawah: (arah, tinggi)
BAWAH = {
    'rida': [(0, 1.000), (.8, .955), (PI / 2, .930), (2.4, .915), (PI, .925), (4.0, .960), (TAU - PI / 2, 1.005), (TAU - .8, 1.025)],
    'rida_idtiba': [(0, .735), (.7, .800), (PI / 2, .925), (2.4, .845), (PI, .800), (4.0, .775), (TAU - PI / 2, .755), (TAU - .7, .730)],
}
# ujung kain yang disampirkan ke bahu kiri: garis pandu dari tepi atas ke tepi bawah (4 titik), dari dada lewat bahu ke punggung
BAHU = [
    [(.066, -.064, 1.420), (.122, -.090, 1.385), (.188, -.100, 1.325), (.246, -.094, 1.225)],
    [(.078, .004, 1.446), (.132, .004, 1.426), (.192, .004, 1.405), (.252, .004, 1.330)],
    [(.074, .078, 1.428), (.125, .096, 1.396), (.184, .102, 1.352), (.242, .094, 1.275)],
    [(.062, .124, 1.325), (.110, .138, 1.300), (.164, .140, 1.265), (.220, .128, 1.200)],
]
SAMPIR = {
    'rida': [[(-.012, -.096, 1.380), (-.004, -.134, 1.290), (.004, -.156, 1.160), (.014, -.172, 1.030)], [(.040, -.090, 1.394), (.090, -.128, 1.318), (.134, -.150, 1.215), (.172, -.156, 1.115)]] + BAHU
    + [[(.050, .146, 1.190), (.092, .156, 1.172), (.138, .158, 1.146), (.184, .150, 1.108)], [(.044, .158, 1.075), (.083, .166, 1.064), (.124, .168, 1.048), (.166, .162, 1.024)]],
    'rida_idtiba': [[(-.006, -.116, 1.330), (.000, -.142, 1.205), (.010, -.168, 1.020), (.022, -.184, .840)], [(.044, -.094, 1.388), (.086, -.132, 1.290), (.132, -.156, 1.140), (.172, -.170, .985)]] + BAHU
    + [[(.050, .148, 1.170), (.092, .158, 1.152), (.138, .160, 1.128), (.184, .152, 1.092)], [(.046, .166, .990), (.085, .174, .980), (.126, .175, .966), (.168, .168, .948)], [(.044, .178, .860), (.080, .184, .853), (.118, .185, .844), (.157, .180, .832)]],
}


def rida(nama, n1=36, n2=22, m=19):
    idt = nama == 'rida_idtiba'; a = np.linspace(.12, TAU - 1.0, n1); t = np.linspace(0, 1, m); N = melingkar(LEHER[nama], a); B = melingkar(BAWAH[nama], a)[:, 0]; K = np.zeros((m, n1 + n2, 3))
    kanan = sstep(.15, -.35, np.sin(a)) if idt else np.zeros(n1)
    for j, q in enumerate(t):
        z = N[:, 2] + (B - N[:, 2]) * (q ** 1.08); w, df, db = ((1 - kanan) * kurva(BADAN, z, i) + kanan * kurva(KETIAK, z, i) for i in (1, 2, 3)); x, y = lonjong(a, w, df, db); k = sstep(0, .20, q)
        x0, y0 = N[:, 0], N[:, 1]; x = np.where(np.abs(x) < np.abs(x0), x0, x0 * (1 - k) + x * k); K[j, :n1] = np.stack([x, y0 * (1 - k) + (y + .004) * k, z], -1)
    # ujung yang disampirkan: permukaan lewat garis-garis pandu, dimulai dari kolom terakhir putaran pertama
    G = np.array(SAMPIR[nama], float); tg = np.array([0, 1 / 3, 2 / 3, 1]); G = CubicSpline(tg, G, axis=1)(t)                                     # garis x m x 3
    L = np.concatenate([K[:, [n1 - 4, n1 - 2, n1 - 1]].transpose(1, 0, 2), G]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=-1).mean(1))]; S = CubicSpline(s, L, axis=0)
    K[:, n1:] = S(np.linspace(s[2], s[-1], n2 + 1)[1:]).transpose(1, 0, 2)
    # lipatan besar
    nrm = arah_luar(K); T = t[:, None]; u = np.arange(n1 + n2); x, y, z = np.moveaxis(K, -1, 0); A = np.r_[a, np.full(n2, TAU - 1.0)][None]; satu = (u < n1)[None]
    blk, sisi = sstep(.02, -.25, np.cos(A)) * satu, sstep(.72, .95, np.abs(np.sin(A))) * satu * (1 if not idt else sstep(.1, .4, np.sin(A)))
    sx, sz = (.16, 1.50) if idt else (.10, 1.50); busur = np.hypot((x - sx) * .80, z - sz)                                                         # di punggung kain menggantung melengkung dari bahu ke bahu
    d = blk * (1 - sisi) * (.0100 * np.cos(busur * TAU / .100 + .7) + .0035 * np.cos(busur * TAU / .061 + 3 * x)) * sstep(.05, .2, T) * sstep(1.02, .84, T)
    d = d + sisi * .0100 * np.cos(A * 15 + 1.1 * np.sin(2 * A)) * sstep(.25, .6, T)                                                                # di lengan jatuh tegak
    d = d + satu * .0060 * np.cos(A * 10 + .6) * sstep(.55, 1, T)
    g = np.clip((u - n1 + 6) / (n2 + 5), 0, 1)[None]; rapat = np.interp(g, [0, .18, .42, .62, .82, 1], [0, .55, 1, 1, .75, .55])                       # lipatan sampiran: memanjang searah kain, terkumpul di bahu
    d = d + rapat * (.0105 * np.cos(TAU * (3.6 * T ** .92 + .10 + .25 * g)) + .0035 * np.cos(TAU * (6.1 * T + .4 - .3 * g))) * sstep(0, .22, T) * sstep(1.0, .95, T)
    K = K + nrm * d[..., None]
    return K, dict(putar=n1, kelim=float(BAWAH[nama][0][1]))


# ---------------------------------------------------------------- Rhino
def nurbs(K, geser, attr, f):
    m, n = K.shape[:2]; s = r3.NurbsSurface.Create(3, False, 4, 4, n, m)
    for i in range(n + 2): s.KnotsU[i] = float(min(max(i - 2, 0), n - 3))
    for j in range(m + 2): s.KnotsV[j] = float(min(max(j - 2, 0), m - 3))
    for i in range(n):
        for j in range(m): x, y, z = map(float, K[j, i]); s.Points.SetControlPoint(i, j, r3.Point3d(x + geser, y, z))
    if not s.IsValid: raise RuntimeError('NURBS tidak sah')
    f.Objects.Add(s, attr)


def subd(K, geser, attr, f, tebal=.004):
    m, n = K.shape[:2]; N = arah_luar(K) * tebal / 2; G = np.concatenate([K + N, (K - N)[::-1]]); nv = 2 * m; c = r3.Cylinder(r3.Circle(r3.Point3d(0, 0, 0), 1.0), float(n - 1))
    S = r3.SubD.CreateFromCylinder(c, nv, n - 1, getattr(r3.SubDEndCapStyle, 'None'), r3.SubDEdgeTag.Crease, r3.SubDComponentLocation.ControlNet); v, k = S.Vertices.First, 0
    while v:
        q = v.ControlNetPoint; j = round((math.atan2(q.Y, q.X) / TAU % 1) * nv) % nv; i = round(q.Z); x, y, z = map(float, G[j, i]); v.SetControlNetPoint(r3.Point3d(x + geser, y, z), False); k += 1; v = v.Next
    if k != nv * n: raise RuntimeError(f'SubD: {k} titik, seharusnya {nv * n}')
    S.ClearEvaluationCache(); S.UpdateAllTagsAndSectorCoefficients()
    if not S.IsValid: raise RuntimeError('SubD tidak sah')
    f.Objects.Add(S, attr)


def main():
    f = r3.File3dm(); f.Settings.ModelUnitSystem = r3.UnitSystem.Meters; lap = {n: f.Layers.AddLayer(n, w) for n, w in (('SubD', (236, 232, 220, 255)), ('NURBS', (150, 170, 190, 255)))}; data = {'model': {}}
    for k, (nama, (K, p)) in enumerate({'izar': izar(), 'rida': rida('rida'), 'rida_idtiba': rida('rida_idtiba')}.items()):
        data['model'][nama] = {'param': p, 'baris': K.shape[0], 'kolom': K.shape[1], 'titik': np.round(K.reshape(-1, 3) * 1e5).astype(int).tolist()}
        for n, buat in (('SubD', subd), ('NURBS', nurbs)): a = r3.ObjectAttributes(); a.Name = nama; a.LayerIndex = lap[n]; buat(K, k * .9, a, f)
        print(f'{nama:13s}', K.shape[0], 'x', K.shape[1], 'titik kendali')
    json.dump(data, open(os.path.join(OUT, 'ihram.json'), 'w', encoding='utf8'), separators=(',', ':'))
    if not f.Write(os.path.join(OUT, 'ihram.3dm'), 8): raise RuntimeError('gagal menulis ihram.3dm')


if __name__ == '__main__': main()

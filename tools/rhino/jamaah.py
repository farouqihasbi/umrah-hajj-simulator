# Kerudung jamaah wanita sebagai permukaan organik Rhino: SubD dan NURBS, enam model.
#
#   pip install rhino3dm && python tools/rhino/jamaah.py
#
# Kerudung pada dasarnya tabung: mulai dari tepi lonjong di sekeliling wajah, melingkari kepala, terkumpul di leher, lalu jatuh di bahu sampai tepi bawahnya. Jadi tiap model adalah satu
# tabung SubD terbuka (rhino3dm: CreateFromCylinder) yang titik kendalinya digeser ke bentuk kain, lengkap dengan lipatan besarnya. Bentuk itu sama dengan satu
# permukaan NURBS derajat 3 yang menutup melingkar, kecuali di baris tepinya (selisih sampai 2 mm); keduanya ditulis ke out/kerudung.3dm (lapisan `SubD` dan `NURBS`, enam model berjajar). Di Rhino keduanya bisa diubah langsung.
# Titik kendalinya ditulis ke out/kerudung.json dan dibaca tools/blender/build_human.py, yang menjaga jaraknya dari abaya, menambah kerut halus, dan membuat segitiganya.
# Ukuran: meter, tokoh menghadap -Y, kiri tokoh = +X, atas = +Z, sama dengan tangan_kaki.py. TANPA WAJAH: yang dibuat hanya kainnya. Ukuran dan lipatannya PERKIRAAN.
import json
import math
import os

import rhino3dm as r3

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
NU = 44                                                   # titik kendali melingkar (0 = tengkuk, NU / 2 = dagu)
PHI = [0, 45, 90, 135, 180]                               # arah tiap cincin: dagu, pipi, samping, belakang telinga, ubun-ubun/tengkuk
#: cincin dari tepi wajah sampai pangkal leher: titik (x, y, z) pada kelima arah itu; sisi kanan cerminannya
CINCIN = [
    [(0, -.080, 1.470), (.040, -.085, 1.492), (.056, -.080, 1.556), (.041, -.088, 1.616), (0, -.095, 1.638)],         # tepi kain, masuk sampai kulit
    [(0, -.095, 1.464), (.046, -.096, 1.487), (.064, -.083, 1.556), (.048, -.094, 1.623), (0, -.103, 1.649)],         # bibir kain yang membulat
    [(0, -.088, 1.444), (.056, -.078, 1.466), (.085, -.042, 1.554), (.066, -.056, 1.658), (0, -.062, 1.690)],
    [(0, -.084, 1.420), (.066, -.056, 1.438), (.097, .004, 1.540), (.074, .026, 1.672), (0, .024, 1.701)],
    [(0, -.084, 1.402), (.070, -.050, 1.414), (.096, .026, 1.497), (.079, .084, 1.620), (0, .100, 1.652)],
    [(0, -.094, 1.380), (.082, -.056, 1.388), (.103, .026, 1.444), (.076, .098, 1.535), (0, .122, 1.560)],
    [(0, -.108, 1.355), (.104, -.072, 1.360), (.142, .018, 1.404), (.088, .094, 1.455), (0, .112, 1.470)],            # pangkal leher
]
#: selubung bahu dan badan di bawah pangkal leher, menurut tinggi: setengah lebar, setengah tebal depan, setengah tebal belakang
BADAN = [(1.47, .120, .096, .112), (1.40, .158, .100, .114), (1.36, .212, .112, .124), (1.32, .244, .128, .136), (1.26, .266, .148, .146), (1.18, .278, .164, .152), (1.08, .286, .172, .156), (.95, .300, .182, .164), (.78, .318, .196, .182)]
#: tiap model: tinggi tepi bawah (sama dengan HIJAB_HEM di parts.ts), banyaknya baris di bawah leher, dalamnya lipatan besar, lancip depan dan belakang, sisi yang naik sampai siku, pelebaran
MODEL = {
    'hijab_travel': dict(tepi=1.335, baris=4, lipat=.003, lancip=0, naik=0, lebar=0),
    'hijab_short': dict(tepi=1.245, baris=5, lipat=.006, lancip=0, naik=0, lebar=0),
    'hijab': dict(tepi=1.135, baris=6, lipat=.0085, lancip=0, naik=0, lebar=0),
    'hijab_square': dict(tepi=1.22, baris=6, lipat=.0075, lancip=.17, naik=0, lebar=0),
    'hijab_waist': dict(tepi=.985, baris=7, lipat=.010, lancip=0, naik=0, lebar=.006),
    'hijab_long': dict(tepi=.80, baris=8, lipat=.014, lancip=0, naik=.225, lebar=.012),
}
sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))


def lerp(tabel, z):
    """baris tabel BADAN pada tinggi z (Catmull-Rom, supaya bahunya membulat)"""
    T = tabel[::-1]; z = min(max(z, T[0][0]), T[-1][0] - 1e-9); i = max(k for k in range(len(T) - 1) if T[k][0] <= z); g = lambda k: T[min(max(k, 0), len(T) - 1)]
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); t = (z - b[0]) / (c[0] - b[0]); out = []
    for q in range(1, 4):
        m0 = (c[q] - a[q]) / (c[0] - a[0] or 1) * (c[0] - b[0]); m1 = (d[q] - b[q]) / (d[0] - b[0] or 1) * (c[0] - b[0])
        out.append((2 * t ** 3 - 3 * t * t + 1) * b[q] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * c[q] + (t ** 3 - t * t) * m1)
    return out


def arah(f, k):
    """nilai cincin pada sudut f (derajat, 0 = dagu) lewat deret cosinus; x ganjil, y dan z genap, jadi bentuk dasarnya simetris dan mulus di dagu dan tengkuk"""
    V = [q[k] for q in f]; n = len(V) - 1
    if k == 0: c = [2 / n * sum(V[i] * math.sin(math.pi * m * i / n) for i in range(1, n)) for m in range(1, n)]; return lambda a: sum(c[m - 1] * math.sin(m * a) for m in range(1, n))
    c = [2 / n * sum((.5 if i in (0, n) else 1) * V[i] * math.cos(math.pi * m * i / n) for i in range(n + 1)) for m in range(n + 1)]
    return lambda a: sum((.5 if m in (0, n) else 1) * c[m] * math.cos(m * a) for m in range(n + 1))


def jaring(p):
    """titik kendali satu model: baris demi baris, dari tepi wajah ke tepi bawah"""
    rows = []; A = [2 * math.pi * i / NU - math.pi for i in range(NU)]                       # -pi = tengkuk, 0 = dagu
    for c in CINCIN: fx, fy, fz = (arah(c, k) for k in range(3)); rows.append([(fx(a), fy(a), fz(a)) for a in A])
    leher = rows[-1]; n = p['baris']
    for j in range(1, n + 1):
        t = (j / n) ** 1.05; baris = []
        for i, a in enumerate(A):
            s, c = math.sin(a), math.cos(a); x0, y0, z0 = leher[i]
            tepi = p['tepi'] - .008 * math.cos(3 * a + .6) - p['lancip'] * (max(0, c) ** 5 + .8 * max(0, -c) ** 5) + p['naik'] * sstep(.35, .92, abs(s))
            z = z0 + (min(tepi, z0 - .05) - z0) * t; w, df, db = lerp(BADAN, z); w += p['lebar'] * t; e = 2 / 2.25
            x = math.copysign(abs(s) ** e, s) * w; y = -math.copysign(abs(c) ** e, c) * (df if c > 0 else db) + .006
            k = sstep(0, .30, t) if n > 4 else sstep(0, .55, t)                               # baris pertama masih meneruskan pangkal leher
            baris.append((x0 * (1 - k) + x * k if abs(x) < abs(x0) else x, y0 * (1 - k) + y * k, z))
        rows.append(baris)
    # lipatan besar: di leher dan dada kain menggantung melintang, di bawah bahu jatuh tegak dan makin dalam ke tepi; kiri dan kanan sengaja berbeda
    out = []
    for j, r in enumerate(rows):
        q = []
        for i, (x, y, z) in enumerate(r):
            a = A[i]; h = math.hypot(x, y - .01) or 1; nx, ny = x / h, (y - .01) / h; t = max(0, (j - len(CINCIN) + 1) / n); d = 0
            if j >= 5:
                jatuh = math.cos(9 * a + .9 * math.sin(2 * a + .7) + 1.1 * t) * .75 + .5 * math.cos(5 * a - .8 + 1.5 * math.sin(a)); d += p['lipat'] * (.25 + .9 * t) * jatuh * sstep(0, .35, t) * 1.3
                gantung = math.cos((z - 1.6 * x * x + .30 * x) * 2 * math.pi / .052); d += .0052 * gantung * sstep(.05, -.05, y) * sstep(1.20, 1.30, z) * sstep(.22, .13, abs(x))
            elif j >= 2: d += .0016 * math.cos(6 * a + j * 1.3) * sstep(.2, .9, abs(math.sin(a)))
            q.append((x + nx * d, y + ny * d, z))
        out.append(q)
    return out


def subd(K, geser, attr, f):
    """tabung SubD terbuka NU x baris; titik kendali silindernya dikenali dari sudut dan tingginya, lalu dipindah ke K"""
    m = len(K); c = r3.Cylinder(r3.Circle(r3.Point3d(0, 0, 0), 1.0), float(m - 1)); S = r3.SubD.CreateFromCylinder(c, NU, m - 1, getattr(r3.SubDEndCapStyle, 'None'), r3.SubDEdgeTag.Crease, r3.SubDComponentLocation.ControlNet)
    v, n = S.Vertices.First, 0
    while v:
        q = v.ControlNetPoint; i = round((math.atan2(q.Y, q.X) / (2 * math.pi) % 1) * NU) % NU; j = round(q.Z); x, y, z = K[j][i]
        v.SetControlNetPoint(r3.Point3d(x + geser, y, z), False); n += 1; v = v.Next
    if n != NU * m: raise RuntimeError(f'SubD: {n} titik, seharusnya {NU * m}')
    S.ClearEvaluationCache(); S.UpdateAllTagsAndSectorCoefficients()
    if not S.IsValid: raise RuntimeError('SubD tidak sah')
    f.Objects.Add(S, attr)


def nurbs(K, geser, attr, f):
    """permukaan yang sama sebagai NURBS derajat 3: melingkar menutup (3 kolom diulang), memanjang dijepit di kedua tepinya"""
    m = len(K); s = r3.NurbsSurface.Create(3, False, 4, 4, NU + 3, m)
    for i in range(NU + 2 + 3): s.KnotsU[i] = float(i - 2)
    for j in range(m + 2): s.KnotsV[j] = float(min(max(j - 2, 0), m - 3))
    for i in range(NU + 3):
        for j in range(m): x, y, z = K[j][i % NU]; s.Points.SetControlPoint(i, j, r3.Point3d(x + geser, y, z))
    if not s.IsValid: raise RuntimeError('NURBS tidak sah')
    f.Objects.Add(s, attr)


def main():
    f = r3.File3dm(); f.Settings.ModelUnitSystem = r3.UnitSystem.Meters; lap = {}
    for n, w in (('SubD', (216, 200, 184, 255)), ('NURBS', (150, 170, 190, 255))): lap[n] = f.Layers.AddLayer(n, w)
    data = {'nu': NU, 'model': {}}
    for k, (nama, p) in enumerate(MODEL.items()):
        K = jaring(p); data['model'][nama] = {'param': p, 'titik': [[round(c * 1e5) for c in q] for r in K for q in r], 'baris': len(K)}
        for n, buat in (('SubD', subd), ('NURBS', nurbs)): a = r3.ObjectAttributes(); a.Name = nama; a.LayerIndex = lap[n]; buat(K, k * .9, a, f)
        print(f'{nama:13s}', len(K), 'x', NU, 'titik kendali')
    json.dump(data, open(os.path.join(OUT, 'kerudung.json'), 'w', encoding='utf8'), separators=(',', ':'))
    if not f.Write(os.path.join(OUT, 'kerudung.3dm'), 8): raise RuntimeError('gagal menulis kerudung.3dm')


if __name__ == '__main__': main()

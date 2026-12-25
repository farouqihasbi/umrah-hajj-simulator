#! python3
# Lengan, tangan dan telapak kaki kiri tokoh sebagai permukaan NURBS (RhinoCommon, Rhino 9, Python 3). Semua ukurannya di tangan_kaki.json.
# Rhino harus terbuka dengan server skripnya (lihat README.md):
#
#   & "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<repo>\tools\rhino\tangan_kaki.py"
#
# Lengan = satu loft dari bahu sampai buku jari lewat penampang tertutup (periodik, derajat 3), jadi pergelangan tidak punya sambungan; telapak kaki =
# satu loft dari tumit sampai pangkal jari; tiap jari satu loft. Hasilnya ditulis ke out/: tangan_kaki.json (titik kendali dan knot tiap permukaan,
# dibaca tools/blender/build_human.py), tangan_kaki.3dm (permukaan dan penampangnya, untuk dilihat di Rhino), dan laporan_tangan_kaki.txt (baris
# terakhir harus SELESAI; RhinoCode tidak meneruskan galat ke PowerShell).
#
# Sumbunya sama dengan Blender: tokoh menghadap -Y, kiri = +X, atas = +Z, meter. Tiap penampang delapan titik, urut: depan, depan-luar, luar,
# belakang-luar, belakang, belakang-dalam, dalam, depan-dalam. Pada kaki, "depan" penampang = atas.
import json
import math
import os
import traceback

import Rhino
import Rhino.Geometry as rg
import System

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True); lap = []
DEPAN, BAWAH, ATAS = rg.Vector3d(0, -1, 0), rg.Vector3d(0, 0, -1), rg.Vector3d(0, 0, 1)


def daftar(jenis, isi):
    L = System.Collections.Generic.List[jenis]()
    for q in isi: L.Add(q)
    return L


def satuan(v): v.Unitize(); return v
def halus(a, b, t): t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)


def penampang(pusat, arah, titik, acuan=DEPAN):
    """kurva tertutup lewat `titik` [(searah `acuan`, ke luar, geser sepanjang `arah`)] mm, pada bidang yang tegak lurus `arah` di `pusat`"""
    depan = satuan(acuan - arah * (acuan * arah)); luar = rg.Vector3d.CrossProduct(depan, arah)
    P = [pusat + depan * (f * .001) + luar * (o * .001) + arah * (u * .001) for f, o, u in titik]
    c = rg.Curve.CreateInterpolatedCurve(daftar(rg.Point3d, P + P[:1]), 3, rg.CurveKnotStyle.UniformPeriodic)
    if c is None or not c.IsClosed: raise ValueError('penampang tidak tertutup')
    return c


def oval(d, l, b, m, g=(1, 1, 1, 1)):
    """delapan titik oval dengan jari-jari depan, luar, belakang, dalam; `g` membuat keempat sudutnya lebih gemuk atau lebih kurus"""
    k = math.sqrt(.5)
    return [(d, 0, 0), (k * d * g[0], k * l * g[0], 0), (0, l, 0), (-k * b * g[1], k * l * g[1], 0), (-b, 0, 0), (-k * b * g[2], -k * m * g[2], 0), (0, -m, 0), (k * d * g[3], -k * m * g[3], 0)]


def loft(nama, kurva, awal, akhir):
    b = rg.Brep.CreateFromLoft(daftar(rg.Curve, kurva), awal, akhir, rg.LoftType.Normal, False)
    if not b or b.Length != 1 or b[0].Faces.Count != 1: raise ValueError('loft gagal: ' + nama)
    s = b[0].Faces[0].UnderlyingSurface().ToNurbsSurface()
    if s.IsRational or not (s.IsClosed(0) or s.IsClosed(1)): raise ValueError('permukaan tidak tertutup atau rasional: ' + nama)
    return s


def lengan(p):
    a, b, c = (rg.Point3d(*[x * .001 for x in p['sendi'][k]]) for k in ('bahu', 'siku', 'pergelangan')); atas, bawah = b - a, c - b
    letak = lambda t: a + atas * t if t <= 1 else b + bawah * (t - 1)
    def arah(t):   # berbelok halus di siku dan di pergelangan
        return satuan(satuan(rg.Vector3d(atas)) * (1 - halus(.8, 1.2, t)) + satuan(rg.Vector3d(bawah)) * halus(.8, 1.2, t) * (1 - halus(1.7, 2.05, t)) + BAWAH * halus(1.7, 2.05, t))
    kurva = [penampang(letak(t), arah(t), oval(d, l, bl, m, g)) for t, d, l, bl, m, *g in p['lengan']['penampang']]
    for u, d, l, bl, m, miring, sudut in p['telapak']['penampang']:
        T = [(d, 0), sudut[0], (0, l), sudut[1], (-bl, 0), sudut[2], (0, -m), sudut[3]]
        kurva.append(penampang(c + BAWAH * (u * .001), BAWAH, [(f, o, f * miring) for f, o in T]))
    return kurva, loft('lengan', kurva, letak(p['lengan']['ujung']), c + BAWAH * (p['telapak']['ujung'] * .001))


def kaki(p):
    c = rg.Point3d(*[x * .001 for x in p['pusat']]); kurva = []
    for f, x, atas, l, m, z, a1, a2, a3 in p['penampang']:   # punggung kaki lebih tinggi di sisi dalam
        T = [(atas, x), (z + (atas - z) * .64, x + l * .70), (z, x + l), (a1, x + l * .72), (a2, x), (a3, x - m * .72), (z, x - m), (z + (atas - z) * .80, x - m * .66)]
        kurva.append(penampang(c + DEPAN * (f * .001), DEPAN, [(u, o, 0) for u, o in T], ATAS))
    return kurva, loft('kaki', kurva, *[c + rg.Vector3d(x * .001, -f * .001, u * .001) for f, x, u in p['ujung']])


def jari(nama, c, q, acuan=DEPAN):
    P = [c + rg.Vector3d(o * .001, -f * .001, -u * .001) for f, o, u in q['sendi']]; R = q['tebal']; n = len(P)
    ruas = [satuan(P[i + 1] - P[i]) for i in range(n - 1)]; T = [ruas[0]] + [satuan(ruas[i] + ruas[i + 1]) for i in range(n - 2)] + [ruas[-1]]
    kurva = []
    for i in range(n):
        kurva.append(penampang(P[i], T[i], oval(R[i][0], R[i][1], R[i][0], R[i][1], [1.03] * 4), acuan))
        if i < n - 1:   # di tengah ruas sedikit lebih ramping daripada di sendi
            w, h = [.47 * (R[i][k] + R[i + 1][k]) for k in (0, 1)]; kurva.append(penampang(P[i] + (P[i + 1] - P[i]) * .5, ruas[i], oval(w, h, w, h, [1.03] * 4), acuan))
    w, h = R[-1]; pjg = (w + h) / 2                       # ujung jari membulat
    for s in (35, 65): r = math.cos(math.radians(s)); kurva.append(penampang(P[-1] + T[-1] * (pjg * math.sin(math.radians(s)) * .001), T[-1], oval(w * r, h * r, w * r, h * r, [1.03] * 4), acuan))
    return kurva, loft(nama, kurva, P[0] - T[0] * (R[0][0] * .0006), P[-1] + T[-1] * (pjg * .001))


def isi(bagian, nama, lebur, s):
    """permukaan NURBS apa adanya: derajat, knot, dan titik kendali (per seratus milimeter)"""
    nu, nv = s.Points.CountU, s.Points.CountV; P = []
    for i in range(nu):
        for j in range(nv): q = s.Points.GetControlPoint(i, j).Location; P += [round(q.X * 1e5), round(q.Y * 1e5), round(q.Z * 1e5)]
    return {'bagian': bagian, 'n': nama, 'lebur': lebur, 'du': s.Degree(0), 'dv': s.Degree(1), 'nu': nu, 'nv': nv, 'ku': [round(k, 6) for k in s.KnotsU], 'kv': [round(k, 6) for k in s.KnotsV], 'p': P}


def main():
    p = json.load(open(os.path.join(HERE, 'tangan_kaki.json'), encoding='utf8')); semua = [('tangan', 'lengan', 0, *lengan(p)), ('kaki', 'telapak', 0, *kaki(p['kaki']))]
    for b, kunci, pusat, acuan in (('tangan', 'jari', p['sendi']['pergelangan'], DEPAN), ('kaki', 'jari_kaki', p['kaki']['pusat'], ATAS)):
        semua += [(b, n, q['lebur'], *jari(n, rg.Point3d(*[x * .001 for x in pusat]), q, acuan)) for n, q in p[kunci].items() if isinstance(q, dict)]
    json.dump({'param': p, 'permukaan': [isi(b, n, k, s) for b, n, k, _, s in semua]}, open(os.path.join(OUT, 'tangan_kaki.json'), 'w', encoding='utf8', newline='\n'), separators=(',', ':'), ensure_ascii=False)
    f = Rhino.FileIO.File3dm(); f.Settings.ModelUnitSystem = Rhino.UnitSystem.Meters
    lapis = [f.AllLayers.AddLayer(n, w) for n, w in (('Permukaan', System.Drawing.Color.FromArgb(185, 133, 88)), ('Penampang', System.Drawing.Color.FromArgb(20, 90, 160)))]
    for b, n, _, kurva, s in semua:
        for q, l in [(s, 0)] + [(k, 1) for k in kurva]:
            a = Rhino.DocObjects.ObjectAttributes(); a.Name = b + ' ' + n; a.LayerIndex = lapis[l]; (f.Objects.AddSurface if l == 0 else f.Objects.AddCurve)(q, a)
        lap.append('%s %s: %d penampang, %d x %d titik kendali' % (b, n, len(kurva), s.Points.CountU, s.Points.CountV))
    f.Write(os.path.join(OUT, 'tangan_kaki.3dm'), 8); lap.append('SELESAI Rhino %s' % Rhino.RhinoApp.Version)


try: main()
except Exception: lap.append(traceback.format_exc())
open(os.path.join(OUT, 'laporan_tangan_kaki.txt'), 'w', encoding='utf8').write('\n'.join(lap))

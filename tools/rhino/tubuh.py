# Kepala polos dan lengan tokoh sebagai permukaan NURBS Rhino.
#
#   pip install rhino3dm numpy && python tools/rhino/tubuh.py
#
# Kepala: lapisan mendatar dari dagu sampai ubun-ubun (dahi, pelipis, tulang pipi, sudut rahang, dagu, belakang kepala). SENGAJA tanpa mata, hidung, mulut: jangan ditambahkan.
# Lengan: permukaan dari tangan_kaki.py yang titik kendalinya digeser menurut otot (bahu, bisep, trisep, siku, lengan bawah); telapaknya tidak diubah.
# Hasil: out/tubuh.3dm dan out/tubuh.json, dibaca tools/blender/build_human.py. Ukuran PERKIRAAN untuk tokoh setinggi 1,68 m, bukan hasil pengukuran.
import json
import math
import os

import numpy as np
import rhino3dm as r3

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); NS = 16
#: lapisan kepala: tinggi, setengah lebar, letak tepi depan dan tepi belakang (mm; tokoh menghadap -Y), letak bagian terlebar (0 = depan, 1 = belakang), kegemukan sudutnya (2 = lonjong)
KEPALA = [
    (1437, 1, -62, -58, .5, 2), (1437.5, 20, -79, -32, .5, 2), (1441, 33, -90, -8, .55, 2.1), (1449, 42, -95.5, 16, .58, 2.15), (1461, 50, -96.5, 38, .62, 2.25), (1476, 58, -94.5, 56, .62, 2.3), (1493, 64, -93, 68, .58, 2.25),
    (1511, 69, -94, 78, .55, 2.15), (1530, 72.5, -95.5, 86, .55, 2.1), (1551, 75.5, -98, 93, .56, 2.1), (1573, 77.5, -98, 97.5, .58, 2.15), (1597, 77.5, -95, 99, .59, 2.15), (1621, 73, -87, 95, .58, 2.1),
    (1642, 63, -74, 84, .56, 2.05), (1660, 48, -56, 67, .55, 2), (1672, 30, -34, 46, .54, 2), (1678.5, 12, -11, 22, .5, 2), (1679, 1, 5, 7, .5, 2)]
#: otot lengan: letak (0 bahu, 1 siku, 2 pergelangan), lalu pengali jari-jari ke depan, luar, belakang, dalam
OTOT = [(-.2, 1, 1, 1, 1), (0, .99, 1.02, .98, .98), (.2, .96, .98, .95, .96), (.38, .97, .88, .94, .95), (.56, 1.0, .84, .96, .94), (.76, .93, .87, .91, .92), (.92, .86, .90, .94, .90), (1.0, .84, .90, 1.03, .88), (1.08, .90, .95, 1.0, .92),
        (1.21, 1.06, 1.02, .96, 1.0), (1.41, 1.04, .99, .95, .98), (1.61, .95, .93, .93, .93), (1.8, .95, .94, .95, .95), (1.95, 1, 1, 1, 1), (3, 1, 1, 1, 1)]


def kepala():
    a = np.arange(NS) * math.tau / NS; k = 6 / (4 + 2 * math.cos(math.tau / NS)); K = []
    for z, w, d, b, m, n in KEPALA:
        s, c = np.sin(a), -np.cos(a); q = (np.abs(s) ** n + np.abs(c) ** n) ** (-1 / n); y0 = d + (b - d) * m; x = w * s * q; y = np.where(c < 0, (y0 - d) * c * q, (b - y0) * c * q)
        K.append(np.stack([x * k, y0 + y * k, np.full(NS, z)], 1) * .001)
    return np.array(K)


def lengan():
    j = json.load(open(os.path.join(OUT, 'tangan_kaki.json'), encoding='utf8')); q = next(s for s in j['permukaan'] if s['n'] == 'lengan'); C = np.array(q['p']).reshape(q['nu'], q['nv'], 3) * 1e-5
    bahu, siku, tangan = (np.array(j['param']['sendi'][n]) * .001 for n in ('bahu', 'siku', 'pergelangan')); T = np.array(OTOT)
    for r in range(q['nu']):
        c = C[r, :8].mean(0); t = (bahu[2] - c[2]) / (bahu[2] - siku[2]) if c[2] > siku[2] else 1 + (siku[2] - c[2]) / (siku[2] - tangan[2])
        f, o, b, m = (np.interp(t, T[:, 0], T[:, i]) for i in range(1, 5)); d = C[r] - c; h = np.hypot(d[:, 0], d[:, 1]); h[h == 0] = 1; x, y = d[:, 0] / h, d[:, 1] / h
        C[r] = c + d * (np.where(y < 0, f, b) * y * y + np.where(x > 0, o, m) * x * x)[:, None]
    return C, q


def main():
    f = r3.File3dm(); f.Settings.ModelUnitSystem = r3.UnitSystem.Meters; data = []
    def tambah(nama, C, ku, kv):   # C: baris x kolom (kolom melingkar: tiga yang pertama diulang)
        s = r3.NurbsSurface.Create(3, False, 4, 4, C.shape[0], C.shape[1])
        for i, v in enumerate(ku): s.KnotsU[i] = float(v)
        for i, v in enumerate(kv): s.KnotsV[i] = float(v)
        for i in range(C.shape[0]):
            for j in range(C.shape[1]): s.Points.SetControlPoint(i, j, r3.Point3d(*map(float, C[i, j])))
        if not s.IsValid: raise RuntimeError('NURBS tidak sah: ' + nama)
        a = r3.ObjectAttributes(); a.Name = nama; f.Objects.Add(s, a)
        data.append(dict(n=nama, du=3, dv=3, nu=C.shape[0], nv=C.shape[1], ku=list(map(float, ku)), kv=list(map(float, kv)), p=np.round(C.reshape(-1) * 1e5).astype(int).tolist())); print(nama, C.shape)
    K = kepala(); m = len(K); tambah('kepala', np.concatenate([K, K[:, :3]], 1), [min(max(i - 2, 0), m - 3) for i in range(m + 2)], [i - 2 for i in range(NS + 5)])
    C, q = lengan(); tambah('lengan', C, q['ku'], q['kv'])
    f.Write(os.path.join(OUT, 'tubuh.3dm'), 8); json.dump({'permukaan': data}, open(os.path.join(OUT, 'tubuh.json'), 'w', encoding='utf8', newline='\n'), separators=(',', ':'))


main()

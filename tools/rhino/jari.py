# Jari tangan jamaah sebagai permukaan organik Rhino: SubD dan NURBS, lima jari kiri (kanan = cerminannya).
#
#   pip install rhino3dm numpy && python tools/rhino/jari.py
#
# Lengan dan telapak tangannya tetap dari tangan_kaki.py. Di sini hanya jarinya, satu tabung SubD untuk tiap jari (rhino3dm: CreateFromCylinder) yang titik kendalinya digeser ke bentuk
# jari: pangkal di dalam telapak, buku jari yang sedikit menonjol, ruas yang lebih ramping, bantalan di ujung. Lapisan `NURBS` = bentuk yang sama sebagai permukaan derajat 3 yang menutup melingkar.
# Keduanya ditulis ke out/jari.3dm; titik kendalinya ke out/jari.json, dibaca tools/blender/build_human.py.
#
# Ukuran: milimeter dari pergelangan (WR): ke depan (sisi jempol), ke luar (punggung tangan), ke bawah. Pada file Rhino: meter, tokoh menghadap -Y, kiri = +X, atas = +Z, sama dengan tangan_kaki.py.
# PERKIRAAN untuk tokoh setinggi 1,68 m, bukan hasil pengukuran.
import json
import math
import os

import numpy as np
import rhino3dm as r3

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out')
WR = np.array(json.load(open(os.path.join(HERE, 'tangan_kaki.json'), encoding='utf8'))['sendi']['pergelangan']) * .001
NS = 8                                                    # titik kendali melingkar: 0 = depan, 2 = punggung, 4 = belakang, 6 = telapak
#: pangkal [depan, luar, bawah]; panjang tiga ruas; tekuk tiap ruas dari arah lurus ke bawah (derajat, ke arah telapak); renggang (derajat, + = ke arah jempol);
#: setengah lebar dan setengah tebal di pangkal, buku tengah, buku ujung, dan ujung
JARI = {
    'telunjuk': dict(pangkal=(30, 1.5, 88), ruas=(37, 22.5, 18), tekuk=(5, 17, 25), renggang=3.2, lebar=(8.7, 8.3, 7.4, 6.5), tebal=(9.2, 8.3, 7.0, 5.7)),
    'tengah': dict(pangkal=(10, 2.5, 90), ruas=(41, 25.5, 19), tekuk=(8, 21, 30), renggang=.4, lebar=(8.8, 8.4, 7.5, 6.6), tebal=(9.4, 8.5, 7.2, 5.8)),
    'manis': dict(pangkal=(-10, 2, 87), ruas=(38, 23.5, 18.5), tekuk=(11, 25, 35), renggang=-2.6, lebar=(8.4, 7.9, 7.1, 6.2), tebal=(9, 8, 6.8, 5.5)),
    'kelingking': dict(pangkal=(-28.5, .5, 79), ruas=(30.5, 18.5, 15.5), tekuk=(13, 28, 38), renggang=-6.5, lebar=(7.5, 6.9, 6.2, 5.4), tebal=(8, 7, 5.9, 4.8)),
}
#: jempol: [depan, luar, bawah] tiap sendi; lebar dan tebal seperti di atas
JEMPOL = dict(sendi=((14, -6, 20), (39, -7, 52), (51.5, -6.5, 79), (58, -6, 101)), lebar=(13.5, 11, 9.8, 8.2), tebal=(12.5, 10.4, 8.8, 6.4))


def satuan(v): return v / np.linalg.norm(v)


def sendi(q):
    """letak keempat sendi jari: pangkal, buku tengah, buku ujung, pusat ujungnya"""
    if 'sendi' in q: return [np.array(p, float) for p in q['sendi']]
    P = [np.array(q['pangkal'], float)]; g = math.radians(q['renggang'])
    for L, t in zip(q['ruas'], q['tekuk']):
        t = math.radians(t); P.append(P[-1] + L * np.array([math.sin(g) * math.cos(t), -math.sin(t), math.cos(g) * math.cos(t)]))
    return P


def cincin(c, arah, w, h, punggung=1.0, bantal=1.0):
    """delapan titik kendali di sekeliling `c`; dibesarkan karena permukaan derajat 3 selalu sedikit di dalam titik kendalinya"""
    d = satuan(np.array([1., 0, 0]) - arah * arah[0]); o = satuan(np.cross(arah, d)); o = o if o[1] > 0 else -o; k = 6 / (4 + 2 * math.cos(math.tau / NS))
    a = np.arange(NS) * math.tau / NS; s, t = np.cos(a), np.sin(a); gemuk = 1 + .05 * np.abs(np.sin(2 * a))          # sudutnya sedikit lebih gemuk daripada lonjong biasa
    return c + k * gemuk[:, None] * (np.outer(s * w, d) + np.outer(t * h * np.where(t > 0, punggung, bantal), o))


def jari(q):
    """baris-baris titik kendali satu jari, mm dari pergelangan"""
    P = sendi(q); W, H = q['lebar'], q['tebal']; r = [satuan(P[i + 1] - P[i]) for i in range(3)]; T = [r[0], satuan(r[0] + r[1]), satuan(r[1] + r[2]), r[2]]; K = []
    K.append(cincin(P[0] - T[0] * 13, T[0], W[0] * .86, H[0] * .80)); K.append(cincin(P[0], T[0], W[0], H[0]))
    for i in range(3):
        w, h = (W[i] + W[i + 1]) / 2, (H[i] + H[i + 1]) / 2
        if i < 2:   # ruas ramping di tengah, daging di sisi telapak; buku jarinya menonjol di punggung
            K.append(cincin(P[i] + (P[i + 1] - P[i]) * .5, r[i], w * .95, h * .95, .94, 1.05)); K.append(cincin(P[i + 1], T[i + 1], W[i + 1] * 1.02, H[i + 1], 1.07, .95))
        else: K.append(cincin(P[2] + (P[3] - P[2]) * .55, r[2], w * 1.0, h, .90, 1.10))   # bantalan ujung jari, punggungnya datar di kuku
    L = (W[3] + H[3]) / 2; K.append(cincin(P[3], T[3], W[3] * .97, H[3], .90, 1.05))
    for s, k in ((.62, .74), (.98, .36), (1.02, .02)): K.append(cincin(P[3] + T[3] * L * s, T[3], W[3] * k, H[3] * k))
    return np.array(K)


def dunia(K): return WR + np.stack([K[..., 1], -K[..., 0], -K[..., 2]], -1) * .001


def subd(K, a, f):
    m = len(K); S = r3.SubD.CreateFromCylinder(r3.Cylinder(r3.Circle(r3.Point3d(0, 0, 0), 1.0), float(m - 1)), NS, m - 1, getattr(r3.SubDEndCapStyle, 'None'), r3.SubDEdgeTag.Crease, r3.SubDComponentLocation.ControlNet)
    v, n = S.Vertices.First, 0
    while v is not None:
        p = v.ControlNetPoint; j = round(math.atan2(p.Y, p.X) / math.tau * NS) % NS; i = round(p.Z); v.SetControlNetPoint(r3.Point3d(*map(float, K[i, j])), False); n += 1; v = v.Next
    if n != NS * m: raise RuntimeError(f'SubD: {n} titik, seharusnya {NS * m}')
    S.ClearEvaluationCache(); S.UpdateAllTagsAndSectorCoefficients()
    if not S.IsValid: raise RuntimeError('SubD tidak sah')
    f.Objects.Add(S, a)


def nurbs(K, a, f):
    m = len(K); s = r3.NurbsSurface.Create(3, False, 4, 4, NS + 3, m)
    for i in range(NS + 5): s.KnotsU[i] = float(i - 2)
    for j in range(m + 2): s.KnotsV[j] = float(min(max(j - 2, 0), m - 3))
    for i in range(NS + 3):
        for j in range(m): s.Points.SetControlPoint(i, j, r3.Point3d(*map(float, K[j, i % NS])))
    if not s.IsValid: raise RuntimeError('NURBS tidak sah')
    f.Objects.Add(s, a)


def main():
    f = r3.File3dm(); f.Settings.ModelUnitSystem = r3.UnitSystem.Meters; data = {'param': {'jari': JARI, 'jempol': JEMPOL}, 'jari': {}}
    lap = {n: f.Layers.AddLayer(n, w) for n, w in (('SubD', (198, 150, 112, 255)), ('NURBS', (150, 170, 190, 255)))}
    for nama, q in (*JARI.items(), ('jempol', JEMPOL)):
        K = dunia(jari(q)); data['jari'][nama] = {'baris': len(K), 'kolom': NS, 'titik': np.round(K.reshape(-1, 3) * 1e5).astype(int).tolist()}
        for i, (n, buat) in enumerate((('SubD', subd), ('NURBS', nurbs))): a = r3.ObjectAttributes(); a.Name = nama; a.LayerIndex = lap[n]; buat(K + [0, 0, -.16 * i], a, f)
        print(f'{nama:<11} {len(K)} x {NS} titik kendali')
    f.Write(os.path.join(OUT, 'jari.3dm'), 8); json.dump(data, open(os.path.join(OUT, 'jari.json'), 'w', encoding='utf8', newline='\n'), separators=(',', ':'))


main()

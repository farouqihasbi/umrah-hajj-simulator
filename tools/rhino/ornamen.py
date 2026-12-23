# Ornamen dan profil lengkung Masjidil Haram sebagai kurva NURBS Rhino.
#
#   pip install rhino3dm && python tools/rhino/ornamen.py
#
# Menulis ornamen.3dm (bisa dibuka dan diubah di Rhino, atau dirujuk dari Grasshopper) dan ornamen.json (titik-titik kurva yang
# sama, dibaca tools/blender/build_tahap2.py). Rhino tidak perlu terpasang. Semua pola dihitung di sini; tidak ada yang dijiplak.
#   python tools/rhino/ornamen.py --baca   membaca kembali ornamen.3dm yang sudah diubah di Rhino, lalu memperbarui ornamen.json
#
# Lapisan: girih (satu ubin pola bintang 8, ukuran 1 × 1), roset (medali bintang 16, jari-jari 1), lengkung (profil lengkung
# lancip, lebar 2 dan tinggi 1), pucuk (profil kubah bawang menara, tinggi 1), kubah (profil kubah besar, jari-jari 1).
import json
import math
import os
import sys

import rhino3dm as r3

HERE = os.path.dirname(os.path.abspath(__file__)); F3, FJ = os.path.join(HERE, 'ornamen.3dm'), os.path.join(HERE, 'ornamen.json')
P = lambda x, y: r3.Point3d(x, y, 0)


def hankin(poly, deg):
    """pola 'poligon bersentuhan' (Hankin): dari tengah tiap sisi keluar dua sinar bersudut `deg`; sinar bertetangga bertemu menjadi ujung bintang"""
    n = len(poly); out = []; mid = [((poly[i][0] + poly[(i + 1) % n][0]) / 2, (poly[i][1] + poly[(i + 1) % n][1]) / 2) for i in range(n)]
    dirs = [math.atan2(poly[(i + 1) % n][1] - poly[i][1], poly[(i + 1) % n][0] - poly[i][0]) for i in range(n)]; t = math.radians(deg)
    for i in range(n):
        j = (i + 1) % n; (ax, ay), (bx, by) = mid[i], mid[j]; a, b = dirs[i] + t, dirs[j] + math.pi - t
        d = math.cos(a) * math.sin(b) - math.sin(a) * math.cos(b); s = ((bx - ax) * math.sin(b) - (by - ay) * math.cos(b)) / d
        out.append([mid[i], (ax + math.cos(a) * s, ay + math.sin(a) * s), mid[j]])
    return out


def reg(n, r, cx, cy, turn): return [(cx + r * math.cos(turn + 2 * math.pi * i / n), cy + r * math.sin(turn + 2 * math.pi * i / n)) for i in range(n)]


def girih():
    # ubin segi delapan dan persegi (4.8.8): sisi segi delapan = 1 / (1 + akar 2)
    s = 1 / (1 + math.sqrt(2)); R = s / (2 * math.sin(math.pi / 8)); out = hankin(reg(8, R, .5, .5, math.pi / 8), 62)
    for cx, cy in ((0, 0), (1, 0), (1, 1), (0, 1)):              # persegi di sudut ubin dipotong pada batas ubin
        for a, b, c in hankin(reg(4, s / math.sqrt(2), cx, cy, 0), 62):
            if all(-1e-6 <= q <= 1 + 1e-6 for p in (a, b, c) for q in p): out.append([a, b, c])
    return out


def roset(n=16):
    out = []
    for k, r0, r1 in ((5, 1.0, .62), (3, .62, .30)):
        V = [(math.cos(2 * math.pi * i / n) * r0, math.sin(2 * math.pi * i / n) * r0) for i in range(n)]
        for i in range(n):
            a, b = V[i], V[(i + k) % n]; out.append([a, b])
    return out


def nurbs(pts, deg=3): return r3.Curve.CreateControlPointCurve([P(*p) for p in pts], deg)


def sample(c, n):
    d = c.Domain; return [(round(q.X, 5), round(q.Y, 5)) for q in (c.PointAt(d.T0 + (d.T1 - d.T0) * i / n) for i in range(n + 1))]


def build():
    m = r3.File3dm(); m.Settings.ModelUnitSystem = r3.UnitSystem.Meters; lay = {}
    for n, col in (('girih', (190, 140, 40)), ('roset', (190, 140, 40)), ('lengkung', (120, 120, 120)), ('pucuk', (0, 120, 80)), ('kubah', (160, 70, 50)), ('permukaan', (90, 90, 90))):
        L = r3.Layer(); L.Name = n; L.Color = (*col, 255); lay[n] = len(m.Layers); m.Layers.Add(L)
    def add(layer, g):
        a = r3.ObjectAttributes(); a.LayerIndex = lay[layer]; a.Name = layer
        (m.Objects.AddCurve if isinstance(g, r3.Curve) else m.Objects.AddSurface)(g, a)
    for n, S in (('girih', girih()), ('roset', roset())):
        for s in S: add(n, r3.PolylineCurve([P(*p) for p in s]) if len(s) > 2 else r3.LineCurve(P(*s[0]), P(*s[1])))
    add('lengkung', nurbs([(-1, 0), (-1.0, .42), (-.72, .78), (-.22, .90), (0, 1)]))
    pucuk = nurbs([(.50, 0), (.62, .05), (.92, .20), (.86, .42), (.50, .58), (.20, .66), (.12, .74), (.10, .80), (.04, 1.0)]); add('pucuk', pucuk)
    kub = nurbs([(1.0, 0), (1.03, .22), (.96, .58), (.62, .90), (.22, .97), (0, 1.05)]); add('kubah', kub)
    ax = r3.Line(r3.Point3d(0, 0, 0), r3.Point3d(0, 1, 0))
    for c in (pucuk, kub):
        s = r3.RevSurface.Create(c, ax, 0, 2 * math.pi)
        if s: add('permukaan', s.ToNurbsSurface())
    m.Write(F3, 7)


def read():
    m = r3.File3dm.Read(F3); names = {l.Index: l.Name for l in m.Layers}; out = {k: [] for k in ('girih', 'roset', 'lengkung', 'pucuk', 'kubah')}
    for o in m.Objects:
        n, g = names[o.Attributes.LayerIndex], o.Geometry
        if n not in out or not isinstance(g, r3.Curve): continue
        if n in ('girih', 'roset'):
            if isinstance(g, r3.PolylineCurve): out[n].append([(round(g.Point(i).X, 5), round(g.Point(i).Y, 5)) for i in range(g.PointCount)])
            else: out[n].append(sample(g, 1 if isinstance(g, r3.LineCurve) else 12))
        else: out[n] = sample(g, 48)
    assert all(out.values()), {k: len(v) for k, v in out.items()}
    json.dump(out, open(FJ, 'w'), separators=(',', ':')); print({k: len(v) for k, v in out.items()}, os.path.getsize(F3))


if '--baca' not in sys.argv: build()
read()

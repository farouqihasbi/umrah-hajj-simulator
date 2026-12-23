# Denah Masyair (Mina, Jamarat, Arafah) dari OpenStreetMap lewat Overture Maps → src/game/data/masyairOsm.ts
#
#   pip install pyarrow shapely numpy
#   python tools/data_masyair.py [folder simpanan]      (butuh internet; hasil unduhan disimpan di folder itu)
#
# Sumber: Overture Maps rilis REL, tema buildings dan base; asalnya OpenStreetMap, © kontributor OpenStreetMap, lisensi ODbL.
# Sumbu keluaran sama dengan permainan: meter, +x timur, +z selatan, kecuali kawasan yang diputar (dicatat di tiap bagian).
import json, math, os, sys
import numpy as np
from shapely import from_wkb, affinity
from shapely.geometry import LineString, Point, box
from shapely.ops import transform, unary_union

REL = '2026-12-16.0'
CACHE = sys.argv[1] if len(sys.argv) > 1 else 'masyair_cache'; os.makedirs(CACHE, exist_ok=True)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/game/data/masyairOsm.ts')
AREA = {'mina': (39.862, 21.402, 39.912, 21.432), 'arafah': (39.955, 21.325, 40.015, 21.385)}


def fetch(name):
    p = os.path.join(CACHE, name + '.json')
    if os.path.exists(p): return json.load(open(p))
    import pyarrow.compute as pc, pyarrow.dataset as ds
    from pyarrow import fs
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2'); b = AREA[name]; out = []
    for th, ty in (('buildings', 'building'), ('base', 'land_use'), ('base', 'land'), ('base', 'infrastructure')):
        d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme={th}/type={ty}/', filesystem=s3, format='parquet')
        f = (pc.field('bbox', 'xmin') < b[2]) & (pc.field('bbox', 'xmax') > b[0]) & (pc.field('bbox', 'ymin') < b[3]) & (pc.field('bbox', 'ymax') > b[1])
        for r in d.to_table(filter=f, columns=[c for c in ('geometry', 'names', 'height', 'class') if c in d.schema.names]).to_pylist():
            out.append({**r, 'type': ty, 'geometry': r['geometry'].hex()})
    json.dump(out, open(p, 'w'), default=str); return out


def load(name, lon, lat):
    k = 111320 * math.cos(math.radians(lat)); P = lambda x, y, z=None: ((x - lon) * k, (lat - y) * 110700)
    return [(transform(P, from_wkb(bytes.fromhex(r['geometry']))), r, ((r.get('names') or {}).get('primary') if r.get('names') else None)) for r in fetch(name)]


R = lambda v: round(float(v), 1)
ring = lambda g, tol: [[R(x), R(y)] for x, y in list(g.simplify(tol).exterior.coords)[:-1]]


def rect(g):
    """persegi panjang terkecil: pusat, panjang, lebar, putaran permainan (rad)"""
    c = list(g.minimum_rotated_rectangle.exterior.coords); a = (c[1][0] - c[0][0], c[1][1] - c[0][1]); b = (c[2][0] - c[1][0], c[2][1] - c[1][1])
    if math.hypot(*a) < math.hypot(*b): a, b = b, a
    m = g.minimum_rotated_rectangle.centroid; return [R(m.x), R(m.y), R(math.hypot(*a)), R(math.hypot(*b)), round(-math.atan2(a[1], a[0]), 3)]


# ---------- Jamarat: tiga kanopi besar menaungi tiga jumrah; sumbunya diputar supaya sejajar x (Ula di timur, Aqabah di barat)
mina = load('mina', 39.8725, 21.4210)
deck = next(g for g, r, n in mina if n == 'جسر الجمرات' and r['type'] == 'building')
roofs = sorted((g for g, r, n in mina if r['type'] == 'building' and r.get('class') == 'roof' and r.get('height') == 25 and g.intersects(deck)), key=lambda g: g.centroid.x)
big = sorted(sorted(roofs, key=lambda g: -g.area)[:3], key=lambda g: g.centroid.x); aq, wu, ul = big
ang = math.degrees(math.atan2(ul.centroid.y - aq.centroid.y, ul.centroid.x - aq.centroid.x)); O = wu.centroid
turn = lambda g: affinity.translate(affinity.rotate(g, -ang, origin=(O.x, O.y)), -O.x, -O.y)
esc = [turn(g) for g, r, n in mina if r['type'] == 'building' and (n or '').startswith('Escalator')]
arms = [turn(g) for g, r, n in mina if r['type'] == 'building' and r.get('height') == 20 and g.area > 10000 and n != 'جسر الجمرات']
jam = {'putar': round(ang, 1), 'jembatan': ring(turn(deck), 1.5), 'kanopi': [rect(turn(g)) for g in roofs], 'jumrah': [[R(turn(g).centroid.x), R(turn(g).centroid.y)] for g in (ul, wu, aq)],
       'eskalator': [[R(g.centroid.x), R(g.centroid.y), R(math.sqrt(g.area / math.pi))] for g in esc], 'lengan': [ring(g, 3) for g in arms]}

# ---------- Mina: jendela 300 m yang jalur aslinya paling cocok dengan rute permainan (halte di selatan, tenda rombongan di tengah)
tents = [g for g, r, n in mina if r['type'] == 'building' and n is None and r.get('class') in (None, 'None') and 40 < g.area < 1500 and g.centroid.x > 450]
C = np.array([[g.centroid.x, g.centroid.y] for g in tents]); A = np.array([g.area for g in tents])
free = unary_union([LineString([(0, 150), (0, 60), (-24, 6)]).buffer(5), box(-34, -13, -14, 7), box(-150, 106, 150, 150), box(-6, 40, 30, 112)])
best = None
for cx in range(700, 3000, 25):
    for cz in range(-500, 1500, 25):
        near = np.where(np.hypot(C[:, 0] - cx, C[:, 1] - cz) < 190)[0]
        if A[near].sum() < 30000: continue
        for deg in range(0, 360, 15):
            t = math.radians(deg); d = C[near] - (cx, cz); q = np.c_[d[:, 0] * math.cos(t) - d[:, 1] * math.sin(t), d[:, 0] * math.sin(t) + d[:, 1] * math.cos(t)]
            ins = (np.abs(q[:, 0]) < 145) & (q[:, 1] > -145) & (q[:, 1] < 104); h = np.sqrt(A[near]) / 2
            hit = ins & (((np.abs(q[:, 0]) < 5 + h) & (q[:, 1] > 30)) | ((np.abs(q[:, 0] + 24) < 10 + h) & (np.abs(q[:, 1] + 3) < 10 + h)))
            s = A[near][ins].sum() - 3 * A[near][hit].sum()
            if best is None or s > best[0]: best = (s, cx, cz, deg)
_, cx, cz, deg = best; put = lambda g: affinity.rotate(affinity.translate(g, -cx, -cz), deg, origin=(0, 0))
inner, outer = [], []
for g in tents:
    if math.hypot(g.centroid.x - cx, g.centroid.y - cz) > 400: continue
    q = put(g)
    if q.minimum_rotated_rectangle.intersects(free): continue
    (inner if abs(q.centroid.x) < 160 and abs(q.centroid.y) < 160 else outer).append(rect(q))
print('Mina', best, len(inner), len(outer))

# ---------- Arafah: kaki Jabal Rahmah (garis alam OSM), titik asal = titik puncaknya
ar = load('arafah', 39.9843, 21.3548)
hill = max((g for g, r, n in ar if r['type'] == 'land' and g.geom_type == 'Polygon' and g.contains(Point(-20, 0)) and g.area < 60000), key=lambda g: g.area)
namira = max((g for g, r, n in ar if n == 'مسجد نمرة' and r['type'] == 'building'), key=lambda g: g.area)
top = next((g for g, r, n in ar if r['type'] == 'land' and g.geom_type == 'Point' and hill.contains(g)), Point(-20, 0))
print('Rahmah', hill.bounds, round(hill.area), 'puncak', top, 'Namirah', rect(namira), round(namira.area))
J = lambda o: json.dumps(o, separators=(',', ':'))
open(OUT, 'w').write(f"""// DIBUAT OLEH tools/data_masyair.py, jangan diubah dengan tangan.
// Denah dari OpenStreetMap (© kontributor OpenStreetMap, ODbL) lewat Overture Maps rilis {REL}. Satuan meter.
type P = [number, number]
/** persegi panjang: pusat x, pusat z, panjang, lebar, putaran y (rad; sumbu panjang = +x lokal) */
export type Rect5 = [number, number, number, number, number]
/** Jamarat: titik asal = pusat Jumrah Wustha, diputar {jam['putar']} derajat sehingga garis Ula–Aqabah sejajar x (Ula di +x) */
export const JAMARAT = {{
  jembatan: {J(jam['jembatan'])} as P[],
  kanopi: {J(jam['kanopi'])} as Rect5[],
  /** pusat kanopi besar di atas Ula, Wustha, Aqabah */
  jumrah: {J(jam['jumrah'])} as P[],
  /** menara eskalator: x, z, jari-jari setara */
  eskalator: {J(jam['eskalator'])} as [number, number, number][],
  lengan: {J(jam['lengan'])} as P[][],
}}
/** petak tenda Mina di sekitar permainan ({len(inner)} petak) dan di luar batas jalan ({len(outer)} petak); jendela di ({cx}, {cz}) m dari 21.4210 LU 39.8725 BT, diputar {deg} derajat. Petak di jalur rute dihapus. */
export const MINA_DALAM = {J(inner)} as Rect5[]
export const MINA_LUAR = {J(outer)} as Rect5[]
/** garis kaki Jabal Rahmah, titik asal = titik puncak di peta */
export const RAHMAH = {J(ring(affinity.translate(hill, -top.x, -top.y), 2))} as P[]
""")
print(jam['putar'], jam['kanopi'], jam['jumrah'], jam['eskalator'], len(jam['lengan']), os.path.getsize(OUT))

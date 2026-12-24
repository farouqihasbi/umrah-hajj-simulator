# Abraj Al-Bait dan hotel di sekitar Masjidil Haram dari OpenStreetMap lewat Overture Maps → src/game/data/abrajOsm.ts
#
#   pip install pyarrow shapely
#   python tools/data_abraj.py [folder simpanan]      (butuh internet; hasil unduhan disimpan di folder itu)
#
# Sumber: Overture Maps rilis REL, tema buildings; asalnya OpenStreetMap, © kontributor OpenStreetMap, lisensi ODbL.
# Sumbu keluaran sama dengan permainan: titik asal di tengah Ka'bah, meter, +x timur, +z selatan. Tiap garis luar berlawanan arah jarum jam
# bila dilihat dari atas dengan +z ke bawah (sisi luar ada di kanan arah jalan), supaya muka dinding menghadap keluar.
import json, math, os, sys
from shapely import from_wkb
from shapely.geometry import Polygon, box
from shapely.ops import transform

REL = '2026-12-16.0'
CACHE = sys.argv[1] if len(sys.argv) > 1 else 'abraj_cache'; os.makedirs(CACHE, exist_ok=True)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/game/data/abrajOsm.ts')
BBOX = (39.8165, 21.4115, 39.8355, 21.4305)
LON, LAT = 39.826182246227035, 21.422516976315695  # pusat tapak Ka'bah di peta
KX = 111320 * math.cos(math.radians(LAT)); P = lambda x, y, z=None: ((x - LON) * KX, (LAT - y) * 110700)
MAIN = '7a1df59f'      # way "أبراج الساعة": seluruh kompleks Abraj Al-Bait
R_MAX = 700            # hotel di dalam jarak ini dari Ka'bah
WALK = box(-270, -345, 200, 330)  # kawasan yang bisa dijalani pemain (WORLD di src/game/config/world.ts)
# bangunan Masjidil Haram sendiri dan bagian-bagiannya sudah dibangun di tempat lain
HARAM = ('المسجد الحرام', 'المسعى', 'توسعة', 'الكعبة', 'مقام', 'الساحات')


def fetch():
    p = os.path.join(CACHE, 'haram_luas.json')
    if os.path.exists(p): return json.load(open(p))
    import pyarrow.compute as pc, pyarrow.dataset as ds
    from pyarrow import fs
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2'); b = BBOX; out = []
    for ty in ('building', 'building_part'):
        d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=buildings/type={ty}/', filesystem=s3, format='parquet')
        f = (pc.field('bbox', 'xmin') < b[2]) & (pc.field('bbox', 'xmax') > b[0]) & (pc.field('bbox', 'ymin') < b[3]) & (pc.field('bbox', 'ymax') > b[1])
        c = [x for x in ('id', 'geometry', 'names', 'height', 'num_floors', 'min_height', 'roof_shape', 'roof_height', 'building_id') if x in d.schema.names]
        for r in d.to_table(filter=f, columns=c).to_pylist(): out.append({**r, 'type': ty, 'geometry': r['geometry'].hex()})
    json.dump(out, open(p, 'w'), default=str); return out


def name(r):
    n = r.get('names')
    if isinstance(n, str):
        try: n = eval(n, {'__builtins__': {}})
        except Exception: n = None
    return (n or {}).get('primary') if isinstance(n, dict) else None


def polys(g): return [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']


def ring(q, tol):
    q = q.simplify(tol); c = list(q.exterior.coords)[:-1]
    a = sum(c[i][0] * c[(i + 1) % len(c)][1] - c[(i + 1) % len(c)][0] * c[i][1] for i in range(len(c)))
    if a > 0: c.reverse()
    return [[round(x, 1), round(z, 1)] for x, z in c]


rows = [(transform(P, from_wkb(bytes.fromhex(r['geometry']))), r, name(r)) for r in fetch()]
num = lambda v: None if v in (None, 'None') else float(v)
main = [g for g, r, n in rows if r['id'].startswith(MAIN) and r['type'] == 'building'][0]

# ---------- Abraj Al-Bait: tiap bagian bangunan yang tidak terlalu kecil untuk terlihat ----------
TOWER = {'القبلة': 'qibla', 'المقام': 'maqam', 'هاجر': 'hajar', 'زمزم': 'zamzam', 'الصفا': 'safa', 'المروة': 'marwah', 'ساعة': 'jam'}
parts = []
for g, r, n in rows:
    if r['type'] != 'building_part' or not str(r.get('building_id')).startswith(MAIN): continue
    h, m = num(r.get('height')), num(r.get('min_height')) or 0.0
    if h is None or h - m < 1.9 or g.area < 40: continue
    key = next((v for k, v in TOWER.items() if n and k in n), None)
    roof = r.get('roof_shape') if r.get('roof_shape') in ('dome', 'skillion', 'round') else None
    for q in polys(g):
        parts.append({'k': key, 'p': ring(q, 0.4), 'y0': m, 'y1': h, 'roof': roof, 'rh': num(r.get('roof_height')) if roof else None})
parts.sort(key=lambda s: (s['y0'], -s['y1'], s['p'][0]))

# ---------- hotel dan bangunan sekitar ----------
hotels, skip = [], 0
for g, r, n in rows:
    if r['type'] != 'building' or r['id'].startswith(MAIN) or (n and any(k in n for k in HARAM)): continue
    c = g.centroid; h, m, f = num(r.get('height')), num(r.get('min_height')) or 0.0, num(r.get('num_floors'))
    if math.hypot(c.x, c.y) > R_MAX or g.area < 150 or g.intersection(main).area > 0.3 * g.area: continue
    toilet = n and any(k in n for k in ('دورات', 'حمامات', 'Toilet', 'Tuvalet'))
    if toilet or (h is not None and h < 6): continue
    # bangunan layanan kecil tanpa tinggi di pelataran yang dijalani pemain belum dibuat (letaknya memotong jalur permainan)
    if h is None and f is None and g.intersects(WALK) and g.area < 500: skip += 1; continue
    est = h is None
    if h is None: h = f * 3.6 if f else (25.0 if g.area >= 400 else 15.0)
    for q in polys(g):
        if q.area >= 100: hotels.append({'n': n, 'p': ring(q, 1.0), 'y0': m, 'y1': round(h, 1), 'est': est, 'a': q.area, 'id': r['id'][:8], 'g': q})
# podium menara Makkah Millennium: menaranya mulai dari 25 m di peta, jadi podiumnya setinggi itu
for b in hotels:
    if b['id'] == '9d45d280': b['y1'], b['est'] = 25.0, False
for b in hotels:
    under = [q for q in hotels if q is not b and q['a'] > b['a'] and q['y0'] == 0 and q['y1'] >= 20 and q['g'].intersection(b['g']).area > 0.6 * b['a']]
    # menara yang di peta mulai dari ketinggian podium, tetapi podiumnya tidak tergambar: dilanjutkan sampai tanah
    if b['y0'] > 0 and not any(q['y1'] >= b['y0'] - 1 for q in under): b['y0'] = 0.0
    # menara tanpa tinggi di atas podium Jabal Omar (40 m): disamakan dengan menara kembarnya yang bertag 100 m
    if b['est'] and any(q['y1'] == 40 for q in under): b['y0'], b['y1'] = 40.0, 100.0
hotels.sort(key=lambda s: (-s['a']))

js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
with open(OUT, 'w', encoding='utf8') as o:
    o.write(f"""// DIBUAT OTOMATIS oleh tools/data_abraj.py; jangan disunting dengan tangan.
// Sumber: OpenStreetMap (© kontributor OpenStreetMap, ODbL) lewat Overture Maps rilis {REL}. Titik asal di tengah Ka'bah, meter, +x timur, +z selatan.
type Pt = [number, number]
export type AbrajKey = 'qibla' | 'maqam' | 'hajar' | 'zamzam' | 'safa' | 'marwah' | 'jam'
/** satu bagian bangunan: garis luar, ketinggian dasar dan puncak; atap `dome`, `skillion` (miring) atau `round` setinggi `rh` termasuk di dalam y1 */
export interface OsmPart {{ k?: AbrajKey; p: Pt[]; y0: number; y1: number; roof?: 'dome' | 'skillion' | 'round'; rh?: number }}
/** bangunan sekitar; `est` = tingginya perkiraan karena peta tidak mencatatnya */
export interface OsmBuilding {{ n?: string; p: Pt[]; y0: number; y1: number; est?: true }}
export const ABRAJ_PARTS: OsmPart[] = [
""")
    for s in parts:
        x = {'p': s['p'], 'y0': s['y0'], 'y1': s['y1']}
        if s['k']: x = {'k': s['k'], **x}
        if s['roof']: x['roof'] = s['roof']; x['rh'] = s['rh'] or 0
        o.write('  ' + js(x) + ',\n')
    o.write(']\nexport const NEARBY: OsmBuilding[] = [\n')
    for b in hotels:
        x = {'p': b['p'], 'y0': b['y0'], 'y1': b['y1']}
        if b['n']: x = {'n': b['n'], **x}
        if b['est']: x['est'] = True
        o.write('  ' + js(x) + ',\n')
    o.write(']\n')
print('bagian Abraj', len(parts), '· bangunan sekitar', len(hotels), 'bertinggi peta', sum(not b['est'] for b in hotels), '· dilewati di pelataran', skip, '· titik', sum(len(s['p']) for s in parts + hotels))

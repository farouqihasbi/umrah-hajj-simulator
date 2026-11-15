# Pustaka komponen arsitektur dari balok sungguhan (Architecture V8, irisan pertama): pembangkit tiang dan pembangkit lengkung.
# Tiap komponen diekspor sebagai GLB (satu objek per bahan) bersama metadata bergaya BIM (bricklib.json) dan gambar pratinjau.
#
# Jalankan:  blender --background --factory-startup --python build_brick_library.py -- <folder keluaran>
#
# Sumbu Blender: Z ke atas. Tiang berdiri di titik asal; lengkung membentang sepanjang X dengan titik tumpu di Z = 0.
# Semua ukuran adalah ukuran permainan dan rancangan bergaya balok, BUKAN ukuran atau salinan komponen bangunan asli.
import bpy, bmesh, sys, math, json
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
H, BEVEL = 0.4, 0.03
MATS = {'ivory': (0.90, 0.86, 0.76), 'beige': (0.72, 0.62, 0.44), 'grey': (0.16, 0.18, 0.21), 'gold': (0.62, 0.40, 0.07)}


def mesh_data(bm, bevel=BEVEL):
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    out = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return out


def box(sx, sy, sz, bevel=BEVEL):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    return mesh_data(bm, bevel)


def prism(bottom, height, bevel=BEVEL):
    """balok berbentuk bebas: alas poligon (daftar titik XY berlawanan arah jarum jam) ditarik setinggi `height`"""
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, 0)) for x, y in bottom]; hi = [bm.verts.new((x, y, height)) for x, y in bottom]
    n = len(bottom)
    bm.faces.new(list(reversed(lo))); bm.faces.new(hi)
    for i in range(n): bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
    return mesh_data(bm, bevel)


def curved_brick(r_in, r_out, a0, a1, height, sub=2):
    """balok melengkung: juring cincin dari sudut a0 sampai a1"""
    outer = [(r_out * math.cos(a0 + (a1 - a0) * i / sub), r_out * math.sin(a0 + (a1 - a0) * i / sub)) for i in range(sub + 1)]
    inner = [(r_in * math.cos(a0 + (a1 - a0) * i / sub), r_in * math.sin(a0 + (a1 - a0) * i / sub)) for i in range(sub, -1, -1)]
    return prism(outer + inner, height)


class Build:
    """penampung geometri satu komponen, dikelompokkan per bahan"""
    def __init__(self, cid):
        self.id, self.geo, self.bricks = cid, {m: ([], []) for m in MATS}, 0

    def put(self, tpl, mat, at=(0, 0, 0), rot=None):
        vs, fs = self.geo[mat]; base = len(vs); off = Vector(at)
        vs.extend(((rot @ v) if rot else v) + off for v in tpl[0])
        fs.extend([i + base for i in f] for f in tpl[1])
        self.bricks += 1

    def finish(self, meta):
        objs = []
        for name, (vs, fs) in self.geo.items():
            if not vs: continue
            me = bpy.data.meshes.new(f'{self.id}_{name}'); me.from_pydata([tuple(v) for v in vs], [], fs); me.update()
            ob = bpy.data.objects.new(f'{self.id}_{name}', me); bpy.context.scene.collection.objects.link(ob)
            m = bpy.data.materials.get(name)
            if not m:
                m = bpy.data.materials.new(name); m.use_nodes = True
                b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*MATS[name], 1); b.inputs['Roughness'].default_value = 0.35
            me.materials.append(m); objs.append(ob)
        tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
        lo = Vector((min(v.co.x for o in objs for v in o.data.vertices), min(v.co.y for o in objs for v in o.data.vertices), min(v.co.z for o in objs for v in o.data.vertices)))
        hi = Vector((max(v.co.x for o in objs for v in o.data.vertices), max(v.co.y for o in objs for v in o.data.vertices), max(v.co.z for o in objs for v in o.data.vertices)))
        for o in bpy.data.objects: o.select_set(o in objs)
        bpy.ops.export_scene.gltf(filepath=f'{OUT}\\{meta["file"]}', export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
        meta.update({'id': self.id, 'bricks': self.bricks, 'triangles': tris, 'materials': sorted(m for m, (vs, _) in self.geo.items() if vs),
                     'dimensions_m': [round(hi.x - lo.x, 2), round(hi.y - lo.y, 2), round(hi.z - lo.z, 2)], 'lod': 0})
        print('COMPONENT', self.id, 'BRICKS', self.bricks, 'TRIS', tris)
        return objs, meta


def column(cid, height=9.6, shaft_r=0.55, pedestal_w=1.6, wedges=6, band_every=6):
    """pembangkit tiang: umpak persegi, lapis kisi, batang dari balok melengkung berselang-seling, pita hias, kepala tiang berjenjang"""
    b = Build(cid)
    half = box(pedestal_w, pedestal_w / 2, H)
    z = 0.0
    # umpak: tiga lapis, tiap lapis dua balok, arah bergantian
    for r in range(3):
        rot = Matrix.Rotation(math.pi / 2, 3, 'Z') if r % 2 else None
        for s in (-1, 1):
            at = (0, s * pedestal_w / 4, z + H / 2) if not rot else (s * pedestal_w / 4, 0, z + H / 2)
            b.put(half, 'ivory', at, rot)
        z += H
    # lapis kisi (kuningan)
    b.put(box(pedestal_w * 0.9, pedestal_w * 0.9, H), 'gold', (0, 0, z + H / 2)); z += H
    # batang: balok melengkung; tiap lapis diputar setengah balok supaya sambungan berselang
    cap_h = 3 * H
    courses = int(round((height - z - cap_h) / H))
    step = 2 * math.pi / wedges
    wedge = curved_brick(0.18, shaft_r, 0, step, H)
    wedge_band = curved_brick(0.18, shaft_r + 0.06, 0, step, H)
    for c in range(courses):
        band = band_every and c % band_every == band_every - 1
        for k in range(wedges):
            b.put(wedge_band if band else wedge, 'gold' if band else 'ivory', (0, 0, z), Matrix.Rotation(k * step + (c % 2) * step / 2, 3, 'Z'))
        z += H
    # kepala tiang: cincin melebar, lalu dua lapis persegi (yang atas kuningan)
    for k in range(wedges): b.put(curved_brick(0.18, shaft_r + 0.2, 0, step, H), 'beige', (0, 0, z), Matrix.Rotation(k * step, 3, 'Z'))
    z += H
    b.put(box(1.6, 1.6, H), 'ivory', (0, 0, z + H / 2)); z += H
    b.put(box(2.0, 2.0, H), 'gold', (0, 0, z + H / 2)); z += H
    return b.finish({'file': 'brick_column.glb', 'name': 'Tiang balok', 'category': 'column', 'generator': 'column', 'collision': 'cylinder r=0.75 (dipasang di permainan)', 'interaction': 'none',
                     'parameters': {'height': height, 'shaft_r': shaft_r, 'pedestal_w': pedestal_w, 'wedges': wedges, 'band_every': band_every}})


def arch(cid, half_span=8.3, rise=1.9, thickness=0.7, depth=0.9, segments=15):
    """pembangkit lengkung: batu lengkung (balok melengkung berbentuk baji) berselang gelap-terang di sepanjang busur elips"""
    b = Build(cid)
    def pt(t, r): return Vector(((half_span + r) * math.cos(t), 0, (rise + r) * math.sin(t)))
    for k in range(segments):
        t0, t1 = math.pi * k / segments, math.pi * (k + 1) / segments
        gap = 0.012
        p = [pt(t0 + gap, -thickness / 2), pt(t0 + gap, thickness / 2), pt(t1 - gap, thickness / 2), pt(t1 - gap, -thickness / 2)]
        bm = bmesh.new()
        front = [bm.verts.new((q.x, -depth / 2, q.z)) for q in p]; back = [bm.verts.new((q.x, depth / 2, q.z)) for q in p]
        bm.faces.new(front); bm.faces.new(list(reversed(back)))
        for i in range(4): bm.faces.new((front[(i + 1) % 4], front[i], back[i], back[(i + 1) % 4]))
        b.put(mesh_data(bm), 'ivory' if k % 2 else 'grey')
    return b.finish({'file': 'brick_arch.glb', 'name': 'Lengkung balok', 'category': 'arch', 'generator': 'arch', 'collision': 'none', 'interaction': 'none',
                     'parameters': {'half_span': half_span, 'rise': rise, 'thickness': thickness, 'depth': depth, 'segments': segments}})


def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def render(name, objs, cam_pos, look):
    sc = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 760, 760
    if not sc.world:
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
        w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.78, 0.95, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 3.2; sun.rotation_euler = (math.radians(52), 0, math.radians(-32))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 40
    cam.location = cam_pos; cam.rotation_euler = (Vector(look) - Vector(cam_pos)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}\\prev_{name}.png'
    bpy.ops.render.render(write_still=True)


LIB = []
clear(); objs, meta = column('NB-COL-01'); LIB.append(meta); render('column', objs, (4.5, -9, 6.5), (0, 0, 5))
clear(); objs, meta = arch('NB-ARC-01'); LIB.append(meta); render('arch', objs, (5, -16, 4), (0, 0, 1))
for m in LIB: m.update({'building': 'nabawi', 'level': 'L0', 'confidence': 'INTERPRETATIVE', 'units': 'meter'})
json.dump({'note': 'Pustaka komponen balok. Ukuran adalah ukuran permainan, bukan ukuran bangunan asli.', 'brick_height_m': H, 'bevel_m': BEVEL, 'components': LIB}, open(f'{OUT}\\bricklib.json', 'w'), indent=1)
print('LIBRARY DONE')

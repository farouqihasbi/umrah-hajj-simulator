# Prototipe gerbang Masjid Nabawi yang BENAR-BENAR tersusun dari balok: tiap balok adalah geometri sendiri (sudut berpinggul, stud di sisi atas
# yang terbuka), disusun berselang-seling seperti pasangan bata. Hasil: nabawi_gate.glb (satu objek per bahan) dan gambar pratinjau.
#
# Jalankan:  blender --background --factory-startup --python build_nabawi_gate.py -- <folder keluaran>
#
# Ukuran mengikuti gerbang di permainan (bukaan 8 m x 7 m, dinding 12 m); bentuknya rancangan bergaya balok, BUKAN salinan gerbang asli.
# Sumbu Blender: X sepanjang dinding, Y tebal dinding, Z ke atas. Model simetris depan-belakang.
import bpy, bmesh, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]

L, D, H = 1.6, 0.8, 0.4          # balok penuh: panjang, tebal, tinggi (sama dengan pola balok di shader permainan)
BEVEL = 0.03
MATS = {'ivory': (0.90, 0.86, 0.76), 'beige': (0.72, 0.62, 0.44), 'grey': (0.16, 0.18, 0.21), 'gold': (0.62, 0.40, 0.07), 'green': (0.03, 0.20, 0.08), 'lamp': (1.0, 0.82, 0.38)}

for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def template(sx, sy, sz, bevel):
    """balok berpinggul sebagai (titik, sisi)"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    out = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return out


def stud_template():
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.14, radius2=0.14, depth=0.1)
    out = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
    bm.free()
    return out


BRICK = {1.6: template(L, D, H, BEVEL), 0.8: template(0.8, D, H, BEVEL)}
STUD = stud_template()
GEO = {m: ([], []) for m in MATS}   # bahan -> (titik, sisi)
COUNT = {'brick': 0, 'stud': 0}


def put(tpl, mat, at):
    vs, fs = GEO[mat]
    base = len(vs)
    vs.extend(v + at for v in tpl[0])
    fs.extend([i + base for i in f] for f in tpl[1])


def brick(x, y, z, length, mat, studs=False):
    """satu balok dengan pusat (x, y) dan alas di z"""
    put(BRICK[length], mat, Vector((x, y, z + H / 2)))
    COUNT['brick'] += 1
    if studs:
        n = int(round(length / 0.4))
        for i in range(n):
            for sy in (-0.2, 0.2):
                put(STUD, mat, Vector((x - length / 2 + 0.2 + i * 0.4, y + sy, z + H + 0.05)))
                COUNT['stud'] += 1


def course(x0, x1, z, row, mat, ys, studs=False, half=False):
    """satu lapis balok dari x0 sampai x1; lapis ganjil digeser setengah balok dan ujungnya ditutup balok setengah"""
    for yi, y in enumerate(ys):
        x = x0
        shift = (row + yi) % 2 == 1
        if shift and x1 - x >= 0.8 - 1e-6:
            brick(x + 0.4, y, z, 0.8, mat(x + 0.4, row) if callable(mat) else mat, studs); x += 0.8
        while not half and x1 - x >= L - 1e-6:
            brick(x + 0.8, y, z, L, mat(x + 0.8, row) if callable(mat) else mat, studs); x += L
        while x1 - x >= 0.8 - 1e-6:
            brick(x + 0.4, y, z, 0.8, mat(x + 0.4, row) if callable(mat) else mat, studs); x += 0.8


YS = (-0.8, 0.0, 0.8)             # tiga balok tebal: 2,4 m
OPEN = 4.0                        # setengah lebar bukaan
PYL = 7.2                         # tepi luar pilar
ROWS_OPEN = 18                    # 7,2 m: puncak bukaan
ROWS_LINTEL = 33                  # 13,2 m: puncak ambang
ROWS_PYL = 36                     # 14,4 m: puncak pilar

# pilar kiri dan kanan: gading dengan lapis krem tiap enam lapis dan lapis emas di bawah puncak
for side in (-1, 1):
    x0, x1 = (OPEN, PYL) if side > 0 else (-PYL, -OPEN)
    for r in range(ROWS_PYL):
        mat = 'gold' if r == ROWS_PYL - 2 else 'beige' if r % 6 == 5 else 'ivory'
        course(x0, x1, r * H, r, mat, YS, studs=(r == ROWS_PYL - 1))
    # lentera di muka dan belakang pilar
    for y in (-1.35, 1.35):
        put(template(0.7, 0.3, 1.0, BEVEL), 'lamp', Vector(((x0 + x1) / 2, y, 5.4)))
        put(template(0.9, 0.36, 0.14, 0.02), 'gold', Vector(((x0 + x1) / 2, y, 5.98)))
        put(template(0.9, 0.36, 0.14, 0.02), 'gold', Vector(((x0 + x1) / 2, y, 4.82)))

# lengkung berjenjang di sudut atas bukaan: balok berselang gelap-terang
for k, reach in enumerate((0.8, 1.6, 2.4)):
    z = (ROWS_OPEN - 3 + k) * H
    for side in (-1, 1):
        x0, x1 = (OPEN - reach, OPEN) if side > 0 else (-OPEN, -OPEN + reach)
        course(x0, x1, z, 0, lambda x, r: 'grey' if int(math.floor(abs(x) / 0.8)) % 2 else 'ivory', YS, half=True)

# ambang di atas bukaan
for r in range(ROWS_OPEN, ROWS_LINTEL):
    k = r - ROWS_OPEN
    if k == 0: mat = lambda x, rr: 'grey' if int(math.floor((x + 40) / 0.8)) % 2 else 'ivory'   # lapis bergaris tepat di atas bukaan
    elif k == 1: mat = 'gold'
    elif 5 <= k <= 9: mat = lambda x, rr: 'green' if abs(x) < 3.2 else 'ivory'                    # bidang hijau tempat papan nama
    elif k == 11: mat = 'gold'
    else: mat = 'ivory'
    course(-OPEN, OPEN, r * H, 0 if k == 0 else r, mat, YS, studs=(r == ROWS_LINTEL - 1), half=(k == 0))
# gerigi di puncak ambang: balok setengah berselang, dengan stud
for i in range(10):
    if i % 2 == 0:
        for y in YS: brick(-OPEN + 0.4 + i * 0.8, y, ROWS_LINTEL * H, 0.8, 'ivory', True)

# ---------- objek per bahan ----------
objs = []
for name, (vs, fs) in GEO.items():
    if not vs: continue
    me = bpy.data.meshes.new('gate_' + name)
    me.from_pydata([tuple(v) for v in vs], [], fs)
    me.update()
    ob = bpy.data.objects.new('gate_' + name, me)
    bpy.context.scene.collection.objects.link(ob)
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*MATS[name], 1)
    bsdf.inputs['Roughness'].default_value = 0.35
    if name == 'lamp':
        bsdf.inputs['Emission Color'].default_value = (*MATS[name], 1); bsdf.inputs['Emission Strength'].default_value = 1.5
    me.materials.append(m)
    objs.append(ob)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
print('BRICKS', COUNT['brick'], 'STUDS', COUNT['stud'], 'TRIS', tris)

for o in bpy.data.objects: o.select_set(o in objs)
bpy.ops.export_scene.gltf(filepath=OUT + '\\nabawi_gate.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
print('EXPORTED nabawi_gate')

# ---------- pratinjau ----------
sc = bpy.context.scene
engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 900, 760
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.78, 0.95, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.2; sun.rotation_euler = (math.radians(52), 0, math.radians(-32))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 40
for name, pos, look in (('front', (11, -24, 9), (0, 0, 7)), ('close', (4.5, -7.5, 9.5), (2.5, 0, 8))):
    cam.location = pos
    cam.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = OUT + '\\prev_gate_' + name + '.png'
    bpy.ops.render.render(write_still=True)
print('RENDERED')

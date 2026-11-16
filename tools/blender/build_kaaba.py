# Ka'bah V2 yang tersusun dari balok: tiap balok di permukaan adalah geometri sendiri (muka menonjol dengan tepi berpinggul),
# disusun berselang-seling seperti pasangan bata. Hasil: kaaba.glb (satu objek per bahan) dan gambar pratinjau.
#
# Jalankan:  blender --background --factory-startup --python build_kaaba.py -- <folder keluaran MUTLAK> [preview]
#
# Supaya ringan di HP, yang dibuat hanya MUKA LUAR balok (muka depan + empat pinggul = 10 segitiga per balok), bukan balok utuh:
# bagian balok yang tertanam di dalam dinding tidak pernah terlihat.
# Ukuran dan letak mengikuti src/game/config/world.ts (KAABA, HIJR) dan Ka'bah prosedural di src/game/render/Kaaba.tsx,
# jadi tabrakan dan hitungan tawaf di permainan tidak berubah. Angkanya pendekatan dari literatur umum, BUKAN replika 1:1.
# Kiswah: balok hitam, sabuk emas dan pelat emas TANPA TULISAN (keputusan pemilik proyek 2026-11-16: tidak ada tulisan
# sampai ada rujukan yang divalidasi). Pintu emas polos.
#
# Sumbu di skrip ini sama dengan sumbu lokal Ka'bah di permainan: +x = dinding pintu (timur laut), +y = atas, +z = dinding tenggara;
# sudut (+x,+z) = Hajar Aswad, sudut (-x,+z) = Rukun Yamani, -z = dinding barat laut (Mizab dan Hijr Ismail).
# Titik diubah ke sumbu Blender (x, -z, y) saat mesh dibuat; ekspor glTF mengembalikannya ke sumbu permainan.
import bpy, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
PREVIEW = len(argv) > 1

SX, SZ, H = 10.2, 11.7, 13.1                 # KAABA.sizeX, sizeZ, height
Y0 = 0.3                                      # alas badan (di atas syadzarwan)
TOP = Y0 + H
HIJR = dict(a=5.0, depth=8.44, gap=2.3, h=1.3, t=1.5)
ROWS = 30                                     # baris balok badan
RH = H / ROWS                                 # tinggi satu baris (±0,44 m)
BEVEL = 0.035
MATS = {
    'kiswah': ((0.012, 0.012, 0.014), 0.5, 0.0), 'gold': ((0.65, 0.40, 0.07), 0.3, 0.45), 'golddark': ((0.33, 0.19, 0.03), 0.35, 0.45),
    'marble': ((0.88, 0.86, 0.80), 0.3, 0.0), 'hijr': ((0.90, 0.87, 0.80), 0.3, 0.0), 'stone': ((0.16, 0.14, 0.11), 0.6, 0.0),
    'silver': ((0.78, 0.80, 0.83), 0.2, 0.9), 'blackstone': ((0.004, 0.004, 0.004), 0.5, 0.0),
}
GEO = {m: ([], []) for m in MATS}
COUNT = {'balok': 0}

for o in list(bpy.data.objects): bpy.data.objects.remove(o)


def V(x, y, z): return Vector((x, y, z))


def face(mat, pts, n=None):
    """satu sisi; bila arah n diberikan, urutan titik dibalik sendiri supaya sisi itu menghadap n"""
    if n is not None and (pts[1] - pts[0]).cross(pts[2] - pts[0]).dot(n) < 0:
        pts = list(reversed(pts))
    vs, fs = GEO[mat]
    base = len(vs)
    vs.extend(pts)
    fs.append(list(range(base, base + len(pts))))


def tile(mat, p00, p10, p11, p01, n, depth=0.0, bevel=BEVEL):
    """satu balok di permukaan: segi empat p00→p10→p11→p01 (berlawanan arah jarum jam dilihat dari arah n).
    Muka depan menonjol `bevel` dengan empat pinggul; depth > 0 = balok menonjol dari dinding, sisi-sisinya ikut dibuat."""
    COUNT['balok'] += 1
    if (p10 - p00).cross(p01 - p00).dot(n) < 0:
        p10, p01 = p01, p10
    lu, lv = (p10 - p00).length, (p01 - p00).length
    bu, bv = min(0.3, bevel / lu), min(0.3, bevel / lv)

    def at(u, v): return p00 + (p10 - p00) * u * (1 - v) + (p11 - p01) * u * v + (p01 - p00) * v
    rim = [at(0, 0) + n * depth, at(1, 0) + n * depth, at(1, 1) + n * depth, at(0, 1) + n * depth]
    inn = [at(bu, bv) + n * (depth + bevel), at(1 - bu, bv) + n * (depth + bevel), at(1 - bu, 1 - bv) + n * (depth + bevel), at(bu, 1 - bv) + n * (depth + bevel)]
    mid = (inn[0] + inn[2]) / 2
    face(mat, inn, n)
    for k in range(4):
        j = (k + 1) % 4
        # pinggul menghadap keluar dan sedikit menjauhi tengah balok
        face(mat, [rim[k], rim[j], inn[j], inn[k]], n + ((rim[k] + rim[j]) / 2 - mid).normalized() * 0.5)
    if depth > 0:
        wall = [p00, p10, p11, p01]
        for k in range(4):
            j = (k + 1) % 4
            face(mat, [wall[k], wall[j], rim[j], rim[k]], (wall[k] + wall[j]) / 2 - (wall[0] + wall[2]) / 2)


class Wall:
    """bidang dinding: titik asal O (sudut kiri bawah dilihat dari luar), U mendatar, V ke atas, n = U × V keluar"""
    def __init__(self, O, U, Vv, length):
        self.O, self.U, self.V, self.n, self.len = O, U, Vv, U.cross(Vv), length

    def p(self, u, v): return self.O + self.U * u + self.V * v

    def tile(self, mat, u0, u1, v0, v1, depth=0.0, bevel=BEVEL):
        tile(mat, self.p(u0, v0), self.p(u1, v0), self.p(u1, v1), self.p(u0, v1), self.n, depth, bevel)


UP = V(0, 1, 0)
# empat dinding badan; U = V × n supaya U × V = n (keluar)
WALLS = {
    '+x': Wall(V(SX / 2, Y0, SZ / 2), V(0, 0, -1), UP, SZ),    # dinding pintu: u = 0 di sudut Hajar Aswad
    '-x': Wall(V(-SX / 2, Y0, -SZ / 2), V(0, 0, 1), UP, SZ),
    '+z': Wall(V(-SX / 2, Y0, SZ / 2), V(1, 0, 0), UP, SX),    # u = 0 di Rukun Yamani, u = SX di Hajar Aswad
    '-z': Wall(V(SX / 2, Y0, -SZ / 2), V(-1, 0, 0), UP, SX),
}
BAND_ROWS = (20, 21)                          # sabuk emas (hizam): dua baris balok emas di ±69% tinggi
BAND_Y = Y0 + H * 0.69
# pelat emas di bawah sabuk: letak (pecahan panjang dinding dari tengah) dan lebar (m); polos, tanpa tulisan
PLATES = [(-0.41, 0.55), (-0.27, 1.25), (-0.13, 0.55), (0.03, 1.4), (0.2, 0.55), (0.33, 1.1), (0.44, 0.5)]

# ---------------------------------------------------------------- badan: balok hitam berselang-seling, sabuk dan pelat emas
for key, w in WALLS.items():
    n = 9 if w.len > 11 else 8
    bl = w.len / n
    for r in range(ROWS + 1):                 # baris ke-ROWS = tepi atap (parapet)
        v0, v1 = r * RH, (r + 1) * RH
        gold = r in BAND_ROWS
        edges = [i * bl for i in range(n + 1)] if r % 2 == 0 else [0] + [(i + 0.5) * bl for i in range(n)] + [w.len]
        for u0, u1 in zip(edges, edges[1:]):
            w.tile('gold' if gold else 'kiswah', u0, u1, v0, v1, 0.13 if gold else 0.0)
    for f, pw in PLATES:
        c = w.len / 2 + f * w.len
        w.tile('gold', c - pw / 2, c + pw / 2, BAND_Y - 1.75 - Y0, BAND_Y - 1.15 - Y0, 0.1)

# tepi atap: sisi dalam dan sisi atas parapet, lalu lantai atap
PT, PW = TOP + RH, 0.4
ring_out = [V(SX / 2, PT, SZ / 2), V(-SX / 2, PT, SZ / 2), V(-SX / 2, PT, -SZ / 2), V(SX / 2, PT, -SZ / 2)]
ring_in = [V(SX / 2 - PW, PT, SZ / 2 - PW), V(-SX / 2 + PW, PT, SZ / 2 - PW), V(-SX / 2 + PW, PT, -SZ / 2 + PW), V(SX / 2 - PW, PT, -SZ / 2 + PW)]
for k in range(4):
    j = (k + 1) % 4
    # sisi atas parapet (menghadap ke atas): urutan dipilih supaya normalnya +y
    face('kiswah', [ring_out[j], ring_out[k], ring_in[k], ring_in[j]], UP)
    lo_k, lo_j = ring_in[k] - UP * RH, ring_in[j] - UP * RH
    face('kiswah', [ring_in[j], ring_in[k], lo_k, lo_j], -(ring_in[k] + ring_in[j]) / 2 + V(0, (ring_in[k] + ring_in[j]).y / 2, 0))
face('marble', [r - UP * RH + UP * 0.03 for r in ring_in], UP)

# ---------------------------------------------------------------- syadzarwan: alas miring dari balok marmer putih
B, K = 0.55, (SX + 0.15) / (SX + 1.1)
bx, bz, tx, tz = SX / 2 + B, SZ / 2 + B, (SX / 2 + B) * K, (SZ / 2 + B) * K
base = [V(bx, 0, bz), V(-bx, 0, bz), V(-bx, 0, -bz), V(bx, 0, -bz)]
topr = [V(tx, 0.5, tz), V(-tx, 0.5, tz), V(-tx, 0.5, -tz), V(tx, 0.5, -tz)]
for k in range(4):
    j = (k + 1) % 4
    a0, a1, b0, b1 = base[j], base[k], topr[j], topr[k]      # dilihat dari luar: kiri bawah = base[j]
    nrm = (a1 - a0).cross(b0 - a0).normalized()
    if nrm.dot(a0 + a1) < 0: nrm = -nrm
    n = 8
    for i in range(n):
        f0, f1 = i / n, (i + 1) / n
        tile('marble', a0.lerp(a1, f0), a0.lerp(a1, f1), b0.lerp(b1, f1), b0.lerp(b1, f0), nrm)
    # bidang datar di atas alas, dari tepi atas alas sampai kaki dinding
    c = [V(SX / 2, 0.5, SZ / 2), V(-SX / 2, 0.5, SZ / 2), V(-SX / 2, 0.5, -SZ / 2), V(SX / 2, 0.5, -SZ / 2)]
    face('marble', [topr[k], topr[j], c[j], c[k]], UP)

# ---------------------------------------------------------------- pintu emas polos di dinding +x (bingkai, dua daun berpanel, ambang)
W = WALLS['+x']
DU = SZ / 2 - (SZ / 2 - 2.95)                 # jarak pusat pintu dari sudut Hajar Aswad sepanjang dinding (2,95 m)
DY = 3.7 - Y0                                 # tinggi pusat pintu di atas alas badan
W.tile('golddark', DU - 1.2, DU + 1.2, DY - 1.8, DY + 1.8, 0.1)
for s in (-1, 1):
    for k in range(3):                        # tiga panel per daun pintu
        W.tile('gold', DU + s * 0.49 - 0.44, DU + s * 0.49 + 0.44, DY - 1.5 + k * 1.02, DY - 1.5 + k * 1.02 + 0.98, 0.18)
    W.tile('golddark', DU + s * 0.16 - 0.07, DU + s * 0.16 + 0.07, DY - 0.2, DY + 0.0, 0.26, 0.02)   # pegangan
W.tile('marble', DU - 1.3, DU + 1.3, DY - 2.0, DY - 1.7, 0.24)

# ---------------------------------------------------------------- Mizab: talang emas di atas dinding -z, menjorok ke arah Hijr Ismail


def box(mat, c, half, yaw=0.0, bevel=BEVEL):
    """balok utuh (lima sisi tampak; sisi bawah tidak dibuat) berpusat di c, diputar `yaw` terhadap sumbu y"""
    cs, sn = math.cos(yaw), math.sin(yaw)
    ax, az = V(cs, 0, -sn), V(sn, 0, cs)
    hx, hy, hz = half
    for nrm, u, hu, hv, hn, vv in ((ax, -az, hz, hy, hx, UP), (-ax, az, hz, hy, hx, UP), (az, ax, hx, hy, hz, UP), (-az, -ax, hx, hy, hz, UP), (UP, ax, hx, hz, hy, -az)):
        o = c + nrm * hn
        tile(mat, o - u * hu - vv * hv, o + u * hu - vv * hv, o + u * hu + vv * hv, o - u * hu + vv * hv, nrm, 0.0, bevel)


box('gold', V(0, TOP - 0.05, -SZ / 2 - 0.85), (0.18, 0.14, 0.95), 0.0, 0.02)
# Rukun Yamani: batu di sudut (-x,+z)
box('stone', V(-SX / 2 - 0.02, 1.4, SZ / 2 + 0.02), (0.25, 0.65, 0.25), math.pi / 4, 0.03)

# ---------------------------------------------------------------- Hajar Aswad: bingkai perak lonjong dan batu hitam di sudut (+x,+z)
HC = V(SX / 2 + 0.05, 1.5, SZ / 2 + 0.05)
axis = V(1, 0, 1).normalized()               # arah hadap bingkai: keluar dari sudut
side = V(1, 0, -1).normalized()
SEG, TUBE = 16, 8
ring = [[HC + (side * math.cos(a) + UP * math.sin(a) * 1.15) * (0.32 + 0.13 * math.cos(b)) + axis * (0.13 * math.sin(b) + 0.1)
         for b in (2 * math.pi * j / TUBE for j in range(TUBE))] for a in (2 * math.pi * i / SEG for i in range(SEG))]
for i in range(SEG):
    for j in range(TUBE):
        i2, j2 = (i + 1) % SEG, (j + 1) % TUBE
        quad = [ring[i][j], ring[i2][j], ring[i2][j2], ring[i][j2]]
        face('silver', quad, sum(quad, V(0, 0, 0)) / 4 - (sum(ring[i], V(0, 0, 0)) / TUBE + sum(ring[i2], V(0, 0, 0)) / TUBE) / 2)
disc = [HC + (side * math.cos(a) + UP * math.sin(a) * 1.15) * 0.2 + axis * 0.12 for a in (2 * math.pi * i / 12 for i in range(12))]
face('blackstone', disc, axis)

# ---------------------------------------------------------------- Hijr Ismail: dinding setengah lonjong dari balok putih
a, T, hh = HIJR['a'], HIJR['t'], HIJR['h']
b = HIJR['depth'] + T / 2 - HIJR['gap']
HZ = -SZ / 2 - HIJR['gap']                    # garis ujung dinding (sejajar dinding Ka'bah)
NSEG, NROW = 16, 3


def arc(ra, rb, t): return V(math.cos(t) * ra, 0, HZ - math.sin(t) * rb)


for i in range(NSEG):
    t0, t1 = math.pi * i / NSEG, math.pi * (i + 1) / NSEG
    o0, o1, i0, i1 = arc(a + T / 2, b + T / 2, t0), arc(a + T / 2, b + T / 2, t1), arc(a - T / 2, b - T / 2, t0), arc(a - T / 2, b - T / 2, t1)
    n_out = (o1 - o0).cross(UP).normalized()
    if n_out.dot((o0 + o1) / 2 - V(0, 0, HZ)) < 0: n_out = -n_out
    for r in range(NROW):
        y0, y1 = hh * r / NROW, hh * (r + 1) / NROW
        tile('hijr', o0 + UP * y0, o1 + UP * y0, o1 + UP * y1, o0 + UP * y1, n_out)
        tile('hijr', i0 + UP * y0, i1 + UP * y0, i1 + UP * y1, i0 + UP * y1, -n_out)
    tile('hijr', o0 + UP * hh, o1 + UP * hh, i1 + UP * hh, i0 + UP * hh, UP)
for t, sgn in ((0.0, 1), (math.pi, -1)):      # dua ujung dinding (menghadap Ka'bah)
    o, i = arc(a + T / 2, b + T / 2, t), arc(a - T / 2, b - T / 2, t)
    tile('hijr', i, o, o + UP * hh, i + UP * hh, V(0, 0, 1))

# ---------------------------------------------------------------- mesh per bahan
objs = []
for name, (vs, fs) in GEO.items():
    if not fs: continue
    me = bpy.data.meshes.new(name)
    me.from_pydata([(v.x, -v.z, v.y) for v in vs], [], fs)
    me.update()
    ob = bpy.data.objects.new('kaaba_' + name, me); bpy.context.scene.collection.objects.link(ob)
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    col, rough, metal = MATS[name]
    bsdf.inputs['Base Color'].default_value = (*col, 1); bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
    me.materials.append(m)
    objs.append(ob)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
print('BALOK', COUNT['balok'], 'TRIS', tris, {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs})

for o in bpy.data.objects: o.select_set(o in objs)
bpy.ops.export_scene.gltf(filepath=OUT + '\\kaaba.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
print('EXPORTED kaaba')

# ---------------------------------------------------------------- pratinjau
if PREVIEW:
    import bmesh
    sc = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 900, 760
    try:
        sc.view_settings.view_transform = 'Standard'
    except Exception:
        pass
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.78, 0.95, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 3.0; sun.rotation_euler = (math.radians(50), 0, math.radians(60))
    fm = bpy.data.meshes.new('floor'); fb = bmesh.new(); bmesh.ops.create_grid(fb, x_segments=1, y_segments=1, size=60); fb.to_mesh(fm); fb.free()
    floor = bpy.data.objects.new('floor', fm); sc.collection.objects.link(floor)
    fmat = bpy.data.materials.new('floor'); fmat.use_nodes = True; fmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.8, 0.79, 0.75, 1); fm.materials.append(fmat)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 40
    # titik pandang dalam sumbu Blender (x, -z permainan, y permainan)
    shots = (('pintu', (30, -16, 12), (0, 0, 6.5)), ('hajar', (11, -11.5, 3.2), (5.2, -5.9, 2.2)), ('hijr', (-12, 30, 14), (0, 9, 3)), ('dekat', (10.5, -1.5, 5), (5.1, -2.9, 3.9)), ('sabuk', (16, -14, 12), (5.1, 0, 9)))
    for name, pos, look in shots:
        cam.location = pos
        cam.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = OUT + '\\prev_kaaba_' + name + '.png'
        bpy.ops.render.render(write_still=True)
    print('RENDERED')

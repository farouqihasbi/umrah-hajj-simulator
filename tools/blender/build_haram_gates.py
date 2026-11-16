# Empat gerbang utama Masjidil Haram sebagai model balok: Raja Abdulaziz, Raja Fahd, Raja Abdullah, As-Salam.
# Hasil: gate_<id>.glb (satu objek per bahan) dan gambar pratinjau.
#
# Jalankan:  blender --background --factory-startup --python build_haram_gates.py -- <folder keluaran MUTLAK> [preview]
#
# Seperti Ka'bah V2 (build_kaaba.py), yang dibuat hanya MUKA LUAR balok (muka depan + empat pinggul = 10 segitiga per balok).
# Ukuran tiap portal HARUS sama dengan GATE_SPECS di src/game/config/haramGates.ts (dijaga uji render/gateModels.test.ts),
# supaya tabrakan, portal prosedural (tampilan jauh) dan model balok berimpit.
# Bentuk: dua pilar marmer abu-abu, ambang krem, lengkung berundak (gaya balok mainan) dengan balok gelap-terang berselang,
# pita gelap-terang di atas bukaan, jendela berundak, pinggiran atas bergerigi. Hiasan tiap gerbang berbeda, tetapi semuanya
# PENDEKATAN gaya balok mainan, BUKAN replika resmi; tidak ada tulisan dan tidak ada tekstur di dalam berkas.
# Gerbang Raja Abdullah berpintu tertutup karena zona di belakangnya belum dibuka di permainan.
#
# Sumbu skrip = sumbu lokal gerbang di permainan: x sepanjang dinding, y ke atas, +z ke luar bangunan.
import bpy, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
PREVIEW = len(argv) > 1

# id: setengah bukaan, lebar pilar, tinggi, tonjolan luar, tonjolan dalam, tinggi bebas, awal lengkung, terbuka?,
#     balok (panjang, tinggi), jendela ambang (jumlah, lebar, tinggi, tinggi alas di atas pita)
GATES = {
    'abdulaziz': dict(half=7, pier=5, h=30, front=3, back=3, clear=10.1, spring=4.6, open=True, brick=(2.5, 1.25), win=(3, 2.6, 9.0, 7.0)),
    'fahd': dict(half=7, pier=5, h=30, front=3, back=3, clear=10.1, spring=4.6, open=True, brick=(2.5, 1.25), win=(5, 1.5, 5.0, 7.5)),
    'abdullah': dict(half=10, pier=7, h=44, front=6, back=0, clear=16, spring=8, open=False, brick=(3.0, 1.5), win=(7, 1.6, 7.0, 12.0)),
    'salam': dict(half=5, pier=3.5, h=31, front=3, back=0.5, clear=8.6, spring=4.4, open=True, brick=(2.0, 1.25), win=(1, 2.4, 7.0, 6.0)),
}
STEPS = (0.93, 0.84, 0.68, 0.45, 0.17)     # lebar bukaan tiap undak lengkung, pecahan dari setengah bukaan
BAND = 1.2                                  # tinggi pita gelap-terang di atas bukaan
BEVEL = 0.06


def lin(hexs):
    """warna #rrggbb (sRGB, sama dengan yang dipakai portal prosedural di permainan) → linear untuk Blender"""
    return tuple(((int(hexs[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 if int(hexs[i:i + 2], 16) / 255 > 0.04045 else int(hexs[i:i + 2], 16) / 255 / 12.92 for i in (1, 3, 5))


MATS = {
    'marble': (lin('#8f98a8'), 0.6, 0.0), 'cream': (lin('#ecdfb8'), 0.7, 0.0), 'white': (lin('#fbf9f3'), 0.5, 0.0),
    'dark': (lin('#2b2f38'), 0.5, 0.0), 'shade': (lin('#3a2c1a'), 0.6, 0.0), 'bronze': (lin('#8a6a2a'), 0.4, 0.5),
}
GEO = {}
COUNT = {'balok': 0}


def V(x, y, z): return Vector((x, y, z))


UP = V(0, 1, 0)


def face(mat, pts, n=None):
    if n is not None and (pts[1] - pts[0]).cross(pts[2] - pts[0]).dot(n) < 0:
        pts = list(reversed(pts))
    vs, fs = GEO[mat]
    base = len(vs)
    vs.extend(pts)
    fs.append(list(range(base, base + len(pts))))


def tile(mat, p00, p10, p11, p01, n, depth=0.0, bevel=BEVEL):
    """satu balok di permukaan (lihat build_kaaba.py): muka depan menonjol `bevel` dengan empat pinggul; depth > 0 = menonjol dari dinding"""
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
        face(mat, [rim[k], rim[j], inn[j], inn[k]], n + ((rim[k] + rim[j]) / 2 - mid).normalized() * 0.5)
    if depth > 0:
        wall = [p00, p10, p11, p01]
        for k in range(4):
            j = (k + 1) % 4
            face(mat, [wall[k], wall[j], rim[j], rim[k]], (wall[k] + wall[j]) / 2 - (wall[0] + wall[2]) / 2)


class Wall:
    """bidang tegak: titik asal O (kiri bawah dilihat dari luar), U mendatar, n = U × UP keluar"""
    def __init__(self, O, U):
        self.O, self.U, self.n = O, U, U.cross(UP)

    def p(self, u, v): return self.O + self.U * u + UP * v

    def tile(self, mat, u0, u1, v0, v1, depth=0.0, bevel=BEVEL):
        if u1 - u0 < 0.02 or v1 - v0 < 0.02: return
        tile(mat, self.p(u0, v0), self.p(u1, v0), self.p(u1, v1), self.p(u0, v1), self.n, depth, bevel)

    def bricks(self, mat, u0, u1, v0, v1, bl, rh, phase=0):
        """isi persegi dengan balok berselang-seling (pasangan bata): baris setinggi rh, balok sepanjang bl"""
        if u1 - u0 < 0.02: return
        r, v = 0, v0
        while v < v1 - 1e-6:
            vt = v + rh
            if vt > v1 - 0.3 * rh: vt = v1
            es, x = [u0], u0 + (bl / 2 if (r + phase) % 2 else bl)
            while x < u1 - 0.35 * bl:
                es.append(x); x += bl
            es.append(u1)
            for a, b in zip(es, es[1:]): self.tile(mat, a, b, v, vt)
            v, r = vt, r + 1


def box(mat, c, half, bevel=BEVEL):
    """balok utuh sejajar sumbu (lima sisi tampak; sisi bawah tidak dibuat) berpusat di c"""
    ax, az = V(1, 0, 0), V(0, 0, 1)
    hx, hy, hz = half
    for nrm, u, hu, hv, hn, vv in ((ax, -az, hz, hy, hx, UP), (-ax, az, hz, hy, hx, UP), (az, ax, hx, hy, hz, UP), (-az, -ax, hx, hy, hz, UP), (UP, ax, hx, hz, hy, -az)):
        o = c + nrm * hn
        tile(mat, o - u * hu - vv * hv, o + u * hu - vv * hv, o + u * hu + vv * hv, o - u * hu + vv * hv, nrm, 0.0, bevel)


def build(gid, g):
    half, pier, h, front, back, clear, spring = g['half'], g['pier'], g['h'], g['front'], g['back'], g['clear'], g['spring']
    bl, rh = g['brick']
    W = half + pier
    lf = front - 0.5                               # muka ambang, sedikit masuk dari muka pilar
    lb = back - 0.5 if back >= 1 else back
    zin = -lb if g['open'] else lf - 2.0           # batas dalam lorong: tembus, atau bidang pintu tertutup
    zlo = -back if g['open'] else zin
    rha = (clear - spring) / len(STEPS)
    ws = [round(half * f, 2) for f in STEPS]
    ys = [spring + k * rha for k in range(len(STEPS) + 1)]

    # ---------------- pilar
    for s in (1, -1):
        x0, x1 = (half, W) if s > 0 else (-W, -half)
        fr = Wall(V(x0, 0, front), V(1, 0, 0))
        fr.bricks('marble', 0, pier, 0, h, bl, rh)
        # celah jendela gelap di muka pilar (sama dengan portal prosedural)
        fr.tile('shade', pier / 2 - 0.8, pier / 2 + 0.8, h * 0.62 - 2.5, h * 0.62 + 2.5, 0.06)
        if back > 0:
            Wall(V(x1, 0, -back), V(-1, 0, 0)).bricks('marble', 0, pier, 0, h, bl, rh)
        # sisi luar
        (Wall(V(W, 0, front), V(0, 0, -1)) if s > 0 else Wall(V(-W, 0, -back), V(0, 0, 1))).bricks('marble', 0, front + back, 0, h, bl, rh, 1)
        # sisi dalam: di bawah lengkung seluruh kedalaman lorong; di atasnya hanya jalur tempat ambang lebih masuk
        ln = front - zlo
        inner = Wall(V(half, 0, zlo), V(0, 0, 1)) if s > 0 else Wall(V(-half, 0, front), V(0, 0, -1))
        inner.bricks('marble', 0, ln, 0, spring, bl, rh, 1)
        a, b = (lf - zlo, ln) if s > 0 else (0, front - lf)
        inner.bricks('marble', a, b, spring, h, 99, 3.0)
        if g['open'] and back - lb > 0.02:
            a, b = (0, back - lb) if s > 0 else (front + lb, ln)
            inner.bricks('marble', a, b, spring, h, 99, 3.0)

    # ---------------- ambang: lengkung berundak, pita, dinding atas
    faces = [Wall(V(-half, 0, lf), V(1, 0, 0))]
    if g['open'] and back > 0:
        faces.append(Wall(V(half, 0, -lb), V(-1, 0, 0)))
    for w in faces:
        for k, wk in enumerate(ws):
            acc = 'dark' if k % 2 == 0 else 'white'
            e = min(1.2, half - wk)
            for side in (0, 1):                    # kiri dan kanan bukaan
                if side == 0:
                    w.bricks('cream', 0, half - wk - e, ys[k], ys[k + 1], bl, rh, k)
                    w.tile(acc, half - wk - e, half - wk, ys[k], ys[k + 1], 0.1)
                else:
                    w.tile(acc, half + wk, half + wk + e, ys[k], ys[k + 1], 0.1)
                    w.bricks('cream', half + wk + e, 2 * half, ys[k], ys[k + 1], bl, rh, k)
        n = 14
        for i in range(n):
            w.tile('white' if i % 2 else 'dark', i * 2 * half / n, (i + 1) * 2 * half / n, clear, clear + BAND, 0.1)
        w.bricks('cream', 0, 2 * half, clear + BAND, h, bl, rh)
    # jendela berundak di muka luar ambang
    cnt, ww, wh, wy = g['win']
    y0 = clear + BAND + wy
    for i in range(cnt):
        c = half + (i - (cnt - 1) / 2) * (2 * half / cnt)
        for f, a, b in ((0.5, 0.0, 0.72), (0.33, 0.72, 0.88), (0.16, 0.88, 1.0)):
            faces[0].tile('shade', c - ww * f, c + ww * f, y0 + wh * a, y0 + wh * b, 0.06)
    # langit-langit lorong berundak
    DN = V(0, -1, 0)
    prev = half
    for k, wk in enumerate(ws):
        for s in (1, -1):
            tile('cream', V(s * wk, ys[k], zin), V(s * prev, ys[k], zin), V(s * prev, ys[k], lf), V(s * wk, ys[k], lf), DN)
            tile('cream', V(s * wk, ys[k], zin), V(s * wk, ys[k], lf), V(s * wk, ys[k + 1], lf), V(s * wk, ys[k + 1], zin), V(-s, 0, 0))
        prev = wk
    tile('cream', V(-prev, clear, zin), V(prev, clear, zin), V(prev, clear, lf), V(-prev, clear, lf), DN)

    # ---------------- pintu tertutup (zona di belakangnya belum dibuka)
    if not g['open']:
        d = Wall(V(-half, 0, zin), V(1, 0, 0))
        d.tile('shade', 0, 2 * half, 0, spring, 0.0)
        rows = max(2, int(spring / 2.6))
        for leaf in (0, 1):
            for c in range(3):
                for r in range(rows):
                    u0 = leaf * half + 0.35 + c * (half - 0.5) / 3
                    d.tile('bronze', u0, u0 + (half - 0.5) / 3 - 0.3, 0.4 + r * (spring - 0.6) / rows, 0.4 + (r + 1) * (spring - 0.6) / rows - 0.3, 0.14)
        for k, wk in enumerate(ws):
            d.tile('bronze', half - wk, half, ys[k], ys[k + 1])
            d.tile('bronze', half, half + wk, ys[k], ys[k + 1])

    # ---------------- pinggiran atas dan gerigi
    zc, zh = (front - back) / 2, (front + back) / 2
    box('cream', V(0, h + 0.3, zc), (W + 0.3, 0.3, zh + 0.3))
    n = max(8, round(2 * W / 2.1))
    for k in range(n):
        box('white', V(-W + 1 + k * (2 * W - 2) / (n - 1), h + 1.3, zc), (0.55, 0.7, zh + 0.1))


def export(gid):
    objs = []
    for name, (vs, fs) in GEO.items():
        if not fs: continue
        me = bpy.data.meshes.new(name)
        me.from_pydata([(v.x, -v.z, v.y) for v in vs], [], fs)
        me.update()
        ob = bpy.data.objects.new('gate_' + name, me); bpy.context.scene.collection.objects.link(ob)
        m = bpy.data.materials.get(name)
        if m is None:
            m = bpy.data.materials.new(name); m.use_nodes = True
            bsdf = m.node_tree.nodes['Principled BSDF']
            col, rough, metal = MATS[name]
            bsdf.inputs['Base Color'].default_value = (*col, 1); bsdf.inputs['Roughness'].default_value = rough; bsdf.inputs['Metallic'].default_value = metal
        me.materials.append(m)
        objs.append(ob)
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)
    print('GATE', gid, 'BALOK', COUNT['balok'], 'TRIS', tris, {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs})
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.ops.export_scene.gltf(filepath=OUT + '\\gate_' + gid + '.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    return objs


def preview(gid, g):
    import bmesh
    sc = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 900, 760
    try:
        sc.view_settings.view_transform = 'Standard'
    except Exception:
        pass
    if sc.camera is None:
        world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
        world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.62, 0.78, 0.95, 1)
        world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
        sun.data.energy = 3.0; sun.rotation_euler = (math.radians(55), 0, math.radians(25))
        fm = bpy.data.meshes.new('floor'); fb = bmesh.new(); bmesh.ops.create_grid(fb, x_segments=1, y_segments=1, size=200); fb.to_mesh(fm); fb.free()
        floor = bpy.data.objects.new('floor', fm); sc.collection.objects.link(floor)
        fmat = bpy.data.materials.new('floor'); fmat.use_nodes = True; fmat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.8, 0.79, 0.75, 1); fm.materials.append(fmat)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 32
    cam = sc.camera
    h, W = g['h'], g['half'] + g['pier']
    # titik pandang dalam sumbu Blender (x, -z gerbang, y gerbang): depan = -y Blender
    shots = (('depan', (W * 1.1, -h * 1.5, h * 0.45), (0, 0, h * 0.5)), ('dekat', (g['half'] * 0.9, -g['front'] - 9, 2.2), (-2, 0, g['clear'] * 0.8)), ('dalam', (-W * 0.9, h * 1.3, h * 0.5), (0, 0, h * 0.45)))
    for name, pos, look in shots:
        cam.location = pos
        cam.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = OUT + '\\prev_gate_' + gid + '_' + name + '.png'
        bpy.ops.render.render(write_still=True)


for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for gid, g in GATES.items():
    GEO = {m: ([], []) for m in MATS}
    COUNT['balok'] = 0
    build(gid, g)
    objs = export(gid)
    if PREVIEW: preview(gid, g)
    for o in objs: bpy.data.objects.remove(o)
print('SELESAI')

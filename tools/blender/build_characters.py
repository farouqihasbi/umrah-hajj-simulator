# Pembuat karakter Umrah & Hajj Simulator (Blender 5.x, dijalankan tanpa antarmuka).
#   blender --background human_base_meshes_bundle.blend --python build.py -- <who> <outdir> [preview]
# who: male_ihram | female_hijab | tourleader | mutawwif | male_pilgrim | female_pilgrim
# Bahan tubuh: "Human Base Meshes" dari Blender Foundation (CC0). Busana, rambut, rangka dan animasi dibuat oleh skrip ini.
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
WHO, OUT = argv[0], argv[1]
PREVIEW = len(argv) > 2
FEMALE = WHO.startswith('female')
SRC = 'GEO-body_female_realistic' if FEMALE else 'GEO-body_male_realistic'
N = 32  # jumlah segmen keliling kain

# ---------------------------------------------------------------- persiapan tubuh
body = bpy.data.objects[SRC]
eyes = [bpy.data.objects[SRC + s] for s in ('.eye.L', '.eye.R')]
keep = {body, *eyes}
for o in list(bpy.data.objects):
    if o not in keep:
        bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene
for o in keep:
    if o.name not in sc.collection.objects:
        sc.collection.objects.link(o)
    for c in list(o.users_collection):
        if c != sc.collection:
            c.objects.unlink(o)
for m in list(body.modifiers):
    body.modifiers.remove(m)  # pakai tingkat dasar multires (±10 ribu titik)
for e in eyes:
    mw = e.matrix_world.copy(); e.parent = None; e.matrix_world = mw
vs = [body.matrix_world @ v.co for v in body.data.vertices]
cx = sum(v.x for v in vs) / len(vs)
for o in keep:
    o.location.x -= cx
bpy.ops.object.select_all(action='DESELECT')
for o in keep:
    o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
H = max(v.co.z for v in body.data.vertices)
EYE = eyes[0].location.copy() if eyes[0].location.length > 0.1 else Vector((0.033, -0.122, 1.574))
ez = sum((e.matrix_world @ Vector(c)).z for e in eyes for c in e.bound_box) / 16
ey = min((e.matrix_world @ Vector(c)).y for e in eyes for c in e.bound_box)
K = H / 1.684  # skala terhadap ukuran tubuh pria


def mat(name, color, rough=0.8, metal=0.0, double=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    m.use_backface_culling = not double
    return m


def hexc(h):
    h = h.lstrip('#')
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


def set_mat(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True


def new_obj(name, bm, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); set_mat(o, m)
    return o


def cut(o, pred):
    """hapus sisi tubuh yang tertutup busana supaya tidak menembus kain"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    dead = [f for f in bm.faces if pred(f.calc_center_median())]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bm.to_mesh(o.data); bm.free()


def shell(name, pred, offset, m, smooth=3, taper=False):
    """busana pas badan (kemeja, celana, sepatu): salin sisi tubuh lalu gembungkan dan haluskan"""
    bm = bmesh.new(); bm.from_mesh(body.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not pred(f.calc_center_median())], context='FACES')
    # ratakan tepi potongan supaya tidak bergerigi
    bnd = [v for v in bm.verts if v.is_boundary]
    for _ in range(8):
        new = {}
        for v in bnd:
            nb = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(nb) == 2:
                new[v] = (v.co * 2 + nb[0].co + nb[1].co) / 4
        for v, c in new.items():
            v.co = c
    bm.normal_update()
    edge = set(bnd) if taper else set()
    for v in bm.verts:
        v.co += v.normal * (0.0015 if v in edge else offset)
    inner = [v for v in bm.verts if v not in edge]
    for _ in range(smooth):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.normal_update()
        for v in inner:
            v.co += v.normal * offset * 0.25
    return new_obj(name, bm, m)


def loft(name, rings, m, folds=0.0, k=9, close_top=False, seed=0.0):
    """kain longgar: cincin (z, rx, ry_depan, ry_belakang, cy) dari atas ke bawah, dengan lipatan tegak yang membesar ke bawah"""
    bm = bmesh.new(); rows = []
    for i, (z, rx, ryf, ryb, cy) in enumerate(rings):
        t = i / max(1, len(rings) - 1); row = []
        for j in range(N):
            a = j / N * math.tau
            w = 1 + folds * t * (math.sin(k * a + seed + t * 2.1) + 0.5 * math.sin((k * 2 + 1) * a + seed * 3)) / 1.5
            x = rx * math.cos(a) * w
            y = cy + (ryf if math.sin(a) < 0 else ryb) * math.sin(a) * w
            row.append(bm.verts.new((x, y, z)))
        rows.append(row)
    for i in range(len(rows) - 1):
        for j in range(N):
            bm.faces.new((rows[i][j], rows[i][(j + 1) % N], rows[i + 1][(j + 1) % N], rows[i + 1][j]))
    if close_top:
        bm.faces.new(list(reversed(rows[0])))
    bm.normal_update()
    return new_obj(name, bm, m)


def tube(name, p0, p1, r0, r1, m, seg=14, steps=6, flat=1.0):
    """lengan baju: tabung dari bahu ke pergelangan"""
    p0, p1 = Vector(p0), Vector(p1); d = (p1 - p0).normalized()
    u = d.cross(Vector((0, 1, 0))).normalized(); v = d.cross(u)
    bm = bmesh.new(); rows = []
    for i in range(steps + 1):
        t = i / steps; c = p0.lerp(p1, t); r = r0 + (r1 - r0) * t
        rows.append([bm.verts.new(c + (u * math.cos(a) + v * math.sin(a) * flat) * r) for a in (j / seg * math.tau for j in range(seg))])
    for i in range(steps):
        for j in range(seg):
            bm.faces.new((rows[i][j], rows[i][(j + 1) % seg], rows[i + 1][(j + 1) % seg], rows[i + 1][j]))
    bm.normal_update()
    return new_obj(name, bm, m)


def box(name, c, s, m):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0] + c[0], v.co.y * s[1] + c[1], v.co.z * s[2] + c[2]))
    return new_obj(name, bm, m)


# ---------------------------------------------------------------- bahan
SKIN = mat('skin', hexc('#b98558'), 0.62)
HAIR = mat('hair', hexc('#15110e'), 0.9)
EYEW = mat('eye', (0.9, 0.9, 0.88), 0.25)
IRIS = mat('iris', hexc('#2a1a10'), 0.2)
CLOTH = mat('cloth', hexc('#f5f3ec'), 0.95, double=True)
CLOTH2 = mat('cloth2', hexc('#2b2f38'), 0.9, double=True)
HIJAB = mat('hijab', hexc('#f4f1e8'), 0.9, double=True)
ACC = mat('acc', hexc('#2b2a28'), 0.7, double=True)
CARD = mat('card', (0.9, 0.92, 0.95), 0.5, double=True)
set_mat(body, SKIN)
for e in eyes:
    e.data.materials.clear(); e.data.materials.append(EYEW); e.data.materials.append(IRIS)
    fy = min(v.co.y for v in e.data.vertices)
    for p in e.data.polygons:
        p.use_smooth = True
        p.material_index = 1 if p.center.y < fy + 0.0045 else 0  # iris = bagian depan bola mata
parts = [body, *eyes]

# ---------------------------------------------------------------- rambut dan janggut (pria)
Z = lambda z: z * K  # tinggi pada tubuh pria -> tubuh ini


def hairline(y):
    y /= K
    return Z(1.628 if y < -0.085 else 1.628 - (y + 0.085) / 0.055 * 0.038 if y < -0.03 else 1.59 - (y + 0.03) / 0.05 * 0.085 if y < 0.02 else 1.505)


if not FEMALE:
    hair = shell('hair', lambda c: c.z > hairline(c.y) and abs(c.x) < 0.2, 0.012, HAIR, smooth=1, taper=True)
    parts.append(hair)
    if WHO in ('mutawwif', 'male_pilgrim'):
        beard = shell('beard', lambda c: abs(c.x) < 0.2 and Z(1.44) < c.z < Z(1.535) and c.y < Z(-0.012) and (c.z < Z(1.497) or abs(c.x) > 0.047) and not (c.y > Z(-0.05) and c.z < Z(1.47)), 0.007, HAIR, smooth=1, taper=True)
        parts.append(beard)

# ---------------------------------------------------------------- busana
arm_top = Vector((0.15 * K, 0.0, Z(1.415))); wrist = Vector((0.392 * K, -0.05 * K, Z(0.865)))


def sleeves(m, r0=0.078, r1=0.062, to=1.0):
    out = []
    for s in (1, -1):
        a, b = arm_top.copy(), arm_top.lerp(wrist, to); a.x *= s; b.x *= s
        out.append(tube('sleeve.' + ('L' if s > 0 else 'R'), a, b, r0 * K, r1 * K, m, flat=0.92))
    return out


def robe(name, m, hem, folds=0.035, neck=1.465):
    """gamis atau abaya: longgar dari bahu sampai mata kaki, tidak mengikuti bentuk tubuh"""
    w = 0.94 if FEMALE else 1.0
    return loft(name, [(Z(neck), 0.072, 0.07, 0.066, -0.012), (Z(1.43), 0.15 * w, 0.105, 0.098, -0.01), (Z(1.385), 0.2 * w, 0.125, 0.112, -0.008),
                       (Z(1.28), 0.212 * w, 0.168, 0.128, -0.012), (Z(1.12), 0.218 * w, 0.176, 0.135, -0.014), (Z(0.95), 0.235, 0.176, 0.142, -0.012),
                       (Z(0.7), 0.262, 0.178, 0.15, -0.006), (Z(0.4), 0.295, 0.182, 0.158, 0.0), (hem, 0.318, 0.19, 0.166, 0.004)], m, folds=folds, seed=1.3)


if WHO in ('male_ihram', 'male_pilgrim'):
    # izar: dililit dari pinggang sampai betis, melebar ke bawah
    izar = loft('izar', [(Z(1.075), 0.168, 0.152, 0.1, -0.02), (Z(1.03), 0.176, 0.158, 0.106, -0.02), (Z(0.93), 0.196, 0.165, 0.118, -0.016),
                         (Z(0.78), 0.22, 0.165, 0.125, -0.01), (Z(0.6), 0.245, 0.165, 0.132, -0.004), (Z(0.45), 0.262, 0.168, 0.138, 0.0), (Z(0.3), 0.276, 0.172, 0.144, 0.004)],
                CLOTH, folds=0.045, k=8, seed=0.7)
    roll = loft('izar_roll', [(Z(1.092), 0.166, 0.15, 0.1, -0.02), (Z(1.085), 0.182, 0.166, 0.114, -0.02), (Z(1.06), 0.186, 0.17, 0.118, -0.02), (Z(1.04), 0.176, 0.16, 0.108, -0.02)], CLOTH)
    # rida': lembar atas menutup kedua bahu (bawaan)
    rida_rings = [(Z(1.475), 0.078, 0.078, 0.072, -0.012), (Z(1.445), 0.165, 0.112, 0.102, -0.012), (Z(1.4), 0.235, 0.135, 0.12, -0.012), (Z(1.31), 0.288, 0.162, 0.132, -0.016),
                  (Z(1.2), 0.322, 0.178, 0.138, -0.02), (Z(1.1), 0.345, 0.176, 0.138, -0.02), (Z(1.04), 0.352, 0.17, 0.134, -0.018)]
    rida = loft('rida', rida_rings, CLOTH, folds=0.055, k=7, seed=2.2)
    # idtiba': kain lewat di bawah ketiak kanan, bahu kanan terbuka (dipakai saat tawaf)
    idt = loft('rida_idtiba', rida_rings, CLOTH, folds=0.055, k=7, seed=2.2)
    for v in idt.data.vertices:
        if v.co.x < 0.02:
            t = min(1.0, (0.02 - v.co.x) / 0.16)
            v.co.z = min(v.co.z, Z(1.47) - t * Z(0.2))
            v.co.x = max(v.co.x, -0.19 * K)
            if v.co.z < Z(1.28):
                v.co.y *= 0.96
    # ujung kain yang disampirkan ke bahu kiri dan menjuntai di punggung
    tail = loft('rida_tail', [(Z(1.47), 0.05, 0.02, 0.02, 0.0), (Z(1.44), 0.055, 0.02, 0.02, 0.09), (Z(1.3), 0.06, 0.02, 0.02, 0.135), (Z(1.1), 0.065, 0.02, 0.02, 0.14)], CLOTH, folds=0.1, k=3)
    for v in tail.data.vertices:
        v.co.x += 0.12 * K
    parts += [izar, roll, rida, idt, tail]
    cut(body, lambda c: abs(c.x) < 0.275 * K and Z(0.36) < c.z < Z(1.11))
elif WHO in ('female_hijab', 'female_pilgrim'):
    abaya = robe('abaya', CLOTH, hem=Z(0.045) + 0.02, neck=1.47)
    parts += [abaya, *sleeves(CLOTH, 0.08, 0.068)]
    # hijab (khimar): menutup rambut, leher, bahu dan dada; wajah terbuka
    fz0, fz1 = ez - 0.083, ez + 0.047
    hij = loft('hijab', [(H + 0.014, 0.012, 0.012, 0.012, -0.03), (H + 0.004, 0.05, 0.062, 0.058, -0.035), (H - 0.03, 0.082, 0.1, 0.086, -0.042), (ez + 0.047, 0.094, 0.112, 0.098, -0.05),
                         (ez, 0.098, 0.112, 0.102, -0.052), (ez - 0.05, 0.097, 0.114, 0.1, -0.052), (ez - 0.092, 0.094, 0.128, 0.094, -0.05), (ez - 0.125, 0.098, 0.13, 0.09, -0.04),
                         (ez - 0.17, 0.16, 0.12, 0.105, -0.02), (ez - 0.24, 0.222, 0.165, 0.125, -0.014), (ez - 0.36, 0.262, 0.195, 0.142, -0.014), (ez - 0.47, 0.285, 0.205, 0.15, -0.012)],
               HIJAB, folds=0.03, k=7, close_top=True, seed=0.4)
    cut(hij, lambda c: c.y < -0.105 and abs(c.x) < 0.066 and fz0 < c.z < fz1)
    parts.append(hij)
    # hanya wajah, tangan dan kaki yang terlihat
    cut(body, lambda c: not ((c.y < -0.075 and abs(c.x) < 0.082 and fz0 - 0.004 < c.z < fz1 + 0.02) or (abs(c.x) > 0.335 * K and c.z < Z(0.9)) or c.z < Z(0.115)))
elif WHO == 'mutawwif':
    gamis = robe('gamis', CLOTH, hem=Z(0.13), folds=0.03)
    parts += [gamis, *sleeves(CLOTH, 0.08, 0.064)]
    cut(body, lambda c: (abs(c.x) < 0.3 * K and Z(0.16) < c.z < Z(1.44)) or (abs(c.x) >= 0.16 and c.z > Z(0.93) and c.z < Z(1.44)))
elif WHO == 'tourleader':
    arm = lambda c: abs(c.x) > 0.17 * K and c.z > Z(0.9)
    shirt = shell('shirt', lambda c: (abs(c.x) <= 0.26 * K and Z(0.98) < c.z < Z(1.462)) or (arm(c) and c.z < Z(1.46)), 0.014, CLOTH)
    trousers = shell('trousers', lambda c: abs(c.x) < 0.3 * K and Z(0.075) < c.z < Z(1.03), 0.016, CLOTH2)
    vest = shell('vest', lambda c: abs(c.x) < 0.2 * K and Z(1.0) < c.z < Z(1.43) and not (abs(c.x) < 0.035 and c.y < 0), 0.03, mat('vest', hexc('#2f6b46'), 0.8, double=True), smooth=4)
    shoes = shell('shoes', lambda c: c.z < Z(0.1), 0.012, ACC, smooth=1)
    parts += [shirt, trousers, vest, shoes]
    cut(body, lambda c: c.z < Z(1.45) and not (abs(c.x) > 0.345 * K and c.z < Z(0.9)))
    # bendera rombongan di tangan kanan
    # bendera rombongan: tegak di depan kanan, digenggam saat klip RaiseFlag (di permainan hanya ditampilkan pada klip itu)
    pole = tube('flag_pole', (-0.34 * K, -0.44 * K, Z(1.2)), (-0.34 * K, -0.44 * K, Z(2.3)), 0.009, 0.009, ACC, seg=8, steps=1)
    flag = box('flag', (-0.34 * K + 0.17, -0.44 * K, Z(2.18)), (0.34, 0.004, 0.22), mat('flag', hexc('#2f6b46'), 0.8, double=True))
    parts += [pole, flag]

if WHO != 'tourleader':
    parts.append(shell('sandal', lambda c: c.z < Z(0.022), 0.009, ACC, smooth=0))
SKIRTS = {'izar', 'abaya', 'gamis'}

# aksesori: kartu identitas rombongan dan tas kecil
if WHO != 'male_ihram':
    cy_front = -0.2 if FEMALE else -0.17
    parts.append(box('idcard', (0.0, cy_front * K, Z(1.2)), (0.062, 0.004, 0.088), CARD))
    parts.append(box('lanyard', (0.0, (cy_front + 0.004) * K, Z(1.32)), (0.012, 0.003, 0.16), ACC))
if WHO in ('tourleader', 'mutawwif', 'male_ihram', 'male_pilgrim'):
    parts.append(box('bag', (0.185 * K, -0.075 * K, Z(1.0)), (0.05, 0.12, 0.09), ACC))

# ---------------------------------------------------------------- rangka
bpy.ops.object.select_all(action='DESELECT')
ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', ad); sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
sw = 0.93 if FEMALE else 1.0
J = {
    'hips': ((0, 0, 0.95), (0, 0, 1.08), None), 'spine': ((0, 0, 1.08), (0, 0, 1.25), 'hips'), 'chest': ((0, 0, 1.25), (0, 0, 1.44), 'spine'),
    'neck': ((0, 0, 1.44), (0, -0.012, 1.52), 'chest'), 'head': ((0, -0.012, 1.52), (0, -0.012, 1.69), 'neck'),
}
for s, n in ((1, 'L'), (-1, 'R')):
    J['shoulder.' + n] = ((0.03 * s, 0, 1.41), (0.165 * s * sw, 0, 1.4), 'chest')
    J['upper_arm.' + n] = ((0.165 * s * sw, 0, 1.4), (0.285 * s * sw, 0.015, 1.135), 'shoulder.' + n)
    J['forearm.' + n] = ((0.285 * s * sw, 0.015, 1.135), (0.39 * s * sw, -0.045, 0.875), 'upper_arm.' + n)
    J['hand.' + n] = ((0.39 * s * sw, -0.045, 0.875), (0.432 * s * sw, -0.11, 0.775), 'forearm.' + n)
    J['thigh.' + n] = ((0.095 * s, -0.005, 0.925), (0.145 * s * sw, -0.01, 0.49), 'hips')
    J['shin.' + n] = ((0.145 * s * sw, -0.01, 0.49), (0.19 * s * sw, 0.045, 0.085), 'thigh.' + n)
    J['foot.' + n] = ((0.19 * s * sw, 0.045, 0.085), (0.2 * s * sw, -0.11, 0.02), 'shin.' + n)
for name, (h, t, p) in J.items():
    b = ad.edit_bones.new(name); b.head = Vector(h) * K; b.tail = Vector(t) * K
for name, (h, t, p) in J.items():
    if p:
        ad.edit_bones[name].parent = ad.edit_bones[p]
        ad.edit_bones[name].use_connect = (Vector(J[p][1]) - Vector(h)).length < 1e-4
bpy.ops.object.mode_set(mode='OBJECT')

# bobot otomatis untuk tiap bagian; bila gagal, salin bobot dari tubuh
RIGID = {'idcard': 'chest', 'lanyard': 'chest', 'bag': 'hips', 'flag_pole': 'chest', 'flag': 'chest', 'hair': 'head', 'beard': 'head'}
for o in parts:
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
    if o.name in RIGID or o in eyes:
        bpy.ops.object.parent_set(type='ARMATURE_NAME')
        g = o.vertex_groups[RIGID.get(o.name, 'head')]
        g.add(range(len(o.data.vertices)), 1.0, 'REPLACE')
    else:
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
        if not any(len(v.groups) for v in o.data.vertices):
            print('WEIGHT_FALLBACK', o.name)
            mod = o.modifiers.new('dt', 'DATA_TRANSFER'); mod.object = body; mod.use_vert_data = True; mod.data_types_verts = {'VGROUP_WEIGHTS'}; mod.vert_mapping = 'POLYINTERP_NEAREST'
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.datalayout_transfer(modifier='dt'); bpy.ops.object.modifier_apply(modifier='dt')

def skirt_weights(o):
    """kain bawah: pinggang ikut panggul, makin ke bawah ikut paha lalu betis, dibagi kiri-kanan dengan peralihan halus"""
    names = ['hips', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R']
    for n in names:
        if n not in o.vertex_groups:
            o.vertex_groups.new(name=n)
    top, knee = Z(1.0), Z(0.5)
    for v in o.data.vertices:
        z = v.co.z
        if z >= top:
            continue
        l = min(1.0, max(0.0, (v.co.x + 0.07) / 0.14)); l = l * l * (3 - 2 * l)
        if z > knee:
            t = (top - z) / (top - knee); w = {'hips': 1 - 0.8 * t, 'thigh.L': 0.8 * t * l, 'thigh.R': 0.8 * t * (1 - l)}
        else:
            u = min(1.0, (knee - z) / Z(0.4)); th = 0.8 * (1 - 0.7 * u); sh = 1 - 0.2 * (1 - 0.6 * u) - th
            w = {'hips': 0.2 * (1 - 0.6 * u), 'thigh.L': th * l, 'thigh.R': th * (1 - l), 'shin.L': sh * l, 'shin.R': sh * (1 - l)}
        for g in o.vertex_groups:
            g.remove([v.index])
        for n, x in w.items():
            if x > 0.001:
                o.vertex_groups[n].add([v.index], x, 'REPLACE')


for o in parts:
    if o.name in SKIRTS:
        skirt_weights(o)

# ---------------------------------------------------------------- animasi
FPS = 30
sc.render.fps = FPS
rig.animation_data_create()
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
for pb in rig.pose.bones:
    pb.rotation_mode = 'QUATERNION'
# pose dasar: lengan diturunkan dari pose-A dan kaki dirapatkan
BASE = {'upper_arm.L': (0, 0.36, 0), 'upper_arm.R': (0, -0.36, 0), 'thigh.L': (0, 0.085, 0), 'thigh.R': (0, -0.085, 0), 'forearm.L': (-0.1, 0, 0), 'forearm.R': (-0.1, 0, 0)}
last = {}


def pose(frame, over=None, hips=(0, 0, 0)):
    """over: {tulang: (rx, ry, rz)} dalam sumbu dunia (radian), ditambahkan ke pose dasar"""
    over = over or {}
    for pb in rig.pose.bones:
        b = BASE.get(pb.name, (0, 0, 0)); o = over.get(pb.name, (0, 0, 0))
        M = pb.bone.matrix_local.to_3x3()
        R = Euler((b[0] + o[0], b[1] + o[1], b[2] + o[2]), 'XYZ').to_matrix()
        q = (M.inverted() @ R @ M).to_quaternion()
        if pb.name in last and last[pb.name].dot(q) < 0:
            q.negate()
        last[pb.name] = q.copy()
        pb.rotation_quaternion = q
        pb.keyframe_insert('rotation_quaternion', frame=frame)
    hb = rig.pose.bones['hips']
    hb.location = hb.bone.matrix_local.to_3x3().inverted() @ (Vector(hips) * K)
    hb.keyframe_insert('location', frame=frame)


ACTIONS = []


def clip(name, frames, fn):
    a = bpy.data.actions.new(name); rig.animation_data.action = a; last.clear()
    for f in range(0, frames + 1, 2):
        o, h = fn(f / frames)
        pose(f + 1, o, h)
    ACTIONS.append((name, a))


S, C, TAU = math.sin, math.cos, math.tau
LR = (('L', 1), ('R', -1))


def gait(t, leg=0.42, knee=0.6, arm=0.32, elbow=0.2, lean=0.03, bob=0.018, arms=True):
    p = t * TAU; o = {}
    for n, s in LR:
        ph = p if s > 0 else p + math.pi
        o['thigh.' + n] = (-leg * S(ph) + 0.05, 0, 0)
        o['shin.' + n] = (knee * max(0.0, S(ph + 1.25)) + 0.06, 0, 0)
        o['foot.' + n] = (-0.18 * S(ph + 0.6), 0, 0)
        if arms:
            o['upper_arm.' + n] = (arm * S(ph), 0, 0)
            o['forearm.' + n] = (-elbow - elbow * 0.6 * max(0.0, -S(ph)), 0, 0)
    o['spine'] = (lean, 0, 0.05 * S(p)); o['chest'] = (lean, 0, 0.06 * S(p)); o['hips'] = (0, 0, -0.05 * S(p)); o['head'] = (-lean, 0, -0.04 * S(p))
    return o, (0, 0, -bob * abs(S(p)) - 0.012)


def idle(t, look=0.06):
    p = t * TAU
    return {'chest': (0.012 * S(p), 0, 0), 'spine': (0.008 * S(p), 0, 0), 'head': (0.015 * S(p * 2), 0, look * S(p)), 'upper_arm.L': (0.02 * S(p), 0, 0), 'upper_arm.R': (0.02 * S(p + 1), 0, 0)}, (0.004 * S(p), 0, -0.003 * (1 + S(p)))


def with_arm(base, extra):
    def fn(t):
        o, h = base(t); o.update(extra(t)); return o, h
    return fn


SIT = {'thigh.L': (-1.48, 0, 0), 'thigh.R': (-1.48, 0, 0), 'shin.L': (1.5, 0, 0), 'shin.R': (1.5, 0, 0), 'forearm.L': (-0.75, 0, 0), 'forearm.R': (-0.75, 0, 0), 'upper_arm.L': (-0.2, 0, 0), 'upper_arm.R': (-0.2, 0, 0)}
SIT_H = (0, 0.1, -0.43)
mix = lambda a, b, t: {k: tuple(a.get(k, (0, 0, 0))[i] * (1 - t) + b.get(k, (0, 0, 0))[i] * t for i in range(3)) for k in set(a) | set(b)}
ease = lambda t: t * t * (3 - 2 * t)

clip('Idle', 90, idle)
clip('Wait', 150, lambda t: (lambda o, h: ({**o, 'head': (0.02, 0, 0.5 * S(t * TAU)), 'hips': (0, 0, 0.04 * S(t * TAU)), 'thigh.L': (0, 0.02 * S(t * TAU), 0)}, h))(*idle(t)))
clip('Walk', 32, lambda t: gait(t))
clip('Jog', 22, lambda t: (lambda o, h: ({**o, 'forearm.L': (-1.25, 0, 0), 'forearm.R': (-1.25, 0, 0)}, (0, 0, h[2] * 2.2)))(*gait(t, leg=0.75, knee=1.15, arm=0.7, elbow=0.0, lean=0.1)))
clip('CarryBag', 32, with_arm(lambda t: gait(t, arm=0.3), lambda t: {'upper_arm.R': (0.03, 0, 0), 'forearm.R': (-0.22, 0, 0)}))
clip('TurnLeft', 24, lambda t: (lambda o, h: ({**o, 'chest': (0, 0, 0.35 * S(t * math.pi)), 'head': (0, 0, 0.3 * S(t * math.pi))}, h))(*gait(t, leg=0.18, knee=0.3, arm=0.1)))
clip('TurnRight', 24, lambda t: (lambda o, h: ({**o, 'chest': (0, 0, -0.35 * S(t * math.pi)), 'head': (0, 0, -0.3 * S(t * math.pi))}, h))(*gait(t, leg=0.18, knee=0.3, arm=0.1)))
clip('Talk', 90, with_arm(idle, lambda t: {'upper_arm.R': (-0.45 - 0.1 * S(t * TAU * 2), 0, 0), 'forearm.R': (-1.25 + 0.3 * S(t * TAU * 3), 0, 0.2 * S(t * TAU * 2)), 'head': (0.05 * S(t * TAU * 3), 0, 0.12 * S(t * TAU))}))
clip('Point', 60, with_arm(idle, lambda t: {'upper_arm.R': (-1.35 * ease(min(1, S(t * math.pi) * 1.6)), 0, 0), 'forearm.R': (-0.12, 0, 0), 'head': (0, 0, -0.2 * S(t * math.pi))}))
clip('Wave', 60, with_arm(idle, lambda t: {'upper_arm.R': (0, 2.0 * ease(min(1, S(t * math.pi) * 1.8)), 0), 'forearm.R': (0, 0.5 + 0.35 * S(t * TAU * 3), 0)}))
clip('RaiseFlag', 90, with_arm(idle, lambda t: {'upper_arm.R': (-1.75 - 0.05 * S(t * TAU), 0, 0), 'forearm.R': (-0.55, 0, 0), 'hand.R': (0.4, 0, 0)}))
clip('Sit', 60, lambda t: ({**SIT, 'chest': (0.01 * S(t * TAU), 0, 0), 'head': (0.01 * S(t * TAU), 0, 0.05 * S(t * TAU))}, SIT_H))
clip('StandUp', 30, lambda t: (mix(SIT, {'spine': (0.25 * S(t * math.pi), 0, 0)}, ease(t)), tuple(c * (1 - ease(t)) for c in SIT_H)))
clip('BoardBus', 48, lambda t: (lambda o, h: ({**o, 'spine': (0.1, 0, 0)}, (0, 0, h[2] + 0.03 * S(t * TAU * 2))))(*gait(t, leg=0.62, knee=1.25, arm=0.2)))
# ilustrasi gerakan shalat (dipakai simulasi edukatif)
RUKU = {'hips': (0.55, 0, 0), 'spine': (0.45, 0, 0), 'chest': (0.4, 0, 0), 'head': (-0.25, 0, 0), 'thigh.L': (-0.5, 0, 0), 'thigh.R': (-0.5, 0, 0), 'shin.L': (0.0, 0, 0), 'shin.R': (0.0, 0, 0), 'upper_arm.L': (-1.0, 0, 0), 'upper_arm.R': (-1.0, 0, 0)}
SUJUD = {'hips': (1.25, 0, 0), 'spine': (0.25, 0, 0), 'chest': (0.25, 0, 0), 'head': (-0.1, 0, 0), 'thigh.L': (-2.45, 0, 0), 'thigh.R': (-2.45, 0, 0), 'shin.L': (2.45, 0, 0), 'shin.R': (2.45, 0, 0), 'foot.L': (0.6, 0, 0), 'foot.R': (0.6, 0, 0), 'upper_arm.L': (-2.6, 0, 0), 'upper_arm.R': (-2.6, 0, 0), 'forearm.L': (-0.9, 0, 0), 'forearm.R': (-0.9, 0, 0)}
JULUS = {'thigh.L': (-1.25, 0, 0), 'thigh.R': (-1.25, 0, 0), 'shin.L': (2.5, 0, 0), 'shin.R': (2.5, 0, 0), 'foot.L': (0.7, 0, 0), 'foot.R': (0.7, 0, 0), 'upper_arm.L': (-0.5, 0, 0), 'upper_arm.R': (-0.5, 0, 0), 'forearm.L': (-0.7, 0, 0), 'forearm.R': (-0.7, 0, 0)}
clip('Ruku', 30, lambda t: (RUKU, (0, 0.12, -0.02)))
clip('Sujud', 30, lambda t: (SUJUD, (0, -0.1, -0.52)))
clip('Julus', 30, lambda t: (JULUS, (0, 0.0, -0.68)))

rig.animation_data.action = None
for name, a in ACTIONS:
    tr = rig.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 1, a); st.name = name
    tr.mute = True
bpy.ops.object.mode_set(mode='OBJECT')
tris = sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons)
print('BUILT', WHO, 'H', round(H, 3), 'parts', [o.name for o in parts], 'tris', tris)

# ---------------------------------------------------------------- pratinjau
if PREVIEW:
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 520, 760
    try:
        sc.view_settings.view_transform = 'Standard'
    except Exception:
        pass
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.42, 0.45, 0.5, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.0; sun.rotation_euler = (0.9, 0.1, 0.6); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60
    hide = [o for o in parts if o.name == 'rida_idtiba']
    for o in hide:
        o.hide_render = True
    shots = [('front', 'Idle', 1, 0.0, 3.6, 0.9), ('side', 'Walk', 9, 1.57, 3.6, 0.9), ('back', 'Walk', 25, 3.14, 3.6, 0.9), ('q', 'Walk', 17, 0.7, 3.6, 0.9), ('face', 'Idle', 1, 0.35, 1.0, 1.56 * K), ('sit', 'Sit', 1, 0.9, 3.6, 0.7)]
    if WHO == 'male_ihram':
        shots.append(('idtiba', 'Walk', 9, 0.5, 3.6, 0.9))
    if WHO == 'tourleader':
        shots.append(('flag', 'RaiseFlag', 1, 0.5, 4.2, 1.1))
    for tag, act, fr, ang, dist, tz in shots:
        rig.animation_data.action = bpy.data.actions[act]
        if tag == 'idtiba':
            for o in parts:
                if o.name == 'rida': o.hide_render = True
                if o.name == 'rida_idtiba': o.hide_render = False
        sc.frame_set(fr)
        cam.location = (math.sin(ang) * dist, -math.cos(ang) * dist, tz + 0.15)
        cam.rotation_euler = (Vector((0, 0, tz)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = OUT + '\\prev_' + WHO + '_' + tag + '.png'
        bpy.ops.render.render(write_still=True)
    rig.animation_data.action = None
    for o in parts:
        o.hide_render = False

# ---------------------------------------------------------------- ekspor GLB (LOD0 dan LOD1)
def export(path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [rig, *parts]:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_skins=True,
                              export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True,
                              export_materials='EXPORT', export_cameras=False, export_lights=False)


export(OUT + '\\' + WHO + '.glb')
for o in parts:
    n = len(o.data.polygons)
    if n > 300:
        d = o.modifiers.new('lod', 'DECIMATE'); d.ratio = 0.22 if o is body else 0.45
export(OUT + '\\' + WHO + '_lod1.glb')
print('EXPORTED', WHO)

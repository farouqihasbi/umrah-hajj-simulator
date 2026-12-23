# Adegan sinematik untuk video pembuka (video/): pelataran tawaf, Ka'bah berkiswah tanpa tulisan, dan jamaah tanpa wajah.
# Pakai: python render_video.py <manusia.blend> <folder tekstur kiswah> <folder keluaran> <adegan a|b|c|d> <awal> <akhir> [langkah] [skala %] [sampel]
# Tokohnya sama dengan di permainan (build_human.py). Semua bergerak berlawanan arah jarum jam mengelilingi Ka'bah, di luar Hijr Ismail.
import bpy, sys, math, time, os
import numpy as np
from mathutils import Vector
BLEND, TEX, OUT, SHOT = sys.argv[1:5]; F0, F1 = int(sys.argv[5]), int(sys.argv[6])
STEP = int(sys.argv[7]) if len(sys.argv) > 7 else 1; SCALE = int(sys.argv[8]) if len(sys.argv) > 8 else 100; SPP = int(sys.argv[9]) if len(sys.argv) > 9 else 24
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene; rig = bpy.data.objects['rig']; rng = np.random.default_rng(7); T0 = time.time()
PARTS = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}
lin = lambda h: tuple(((int(h.lstrip('#')[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
SX, SZ, KH = 10.2, 11.7, 13.1            # sama dengan KAABA di src/game/config/world.ts


# ---------- bahan ----------
def mat(name, color, rough=.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m, m.node_tree, b


def bump(nt, b, height, strength, dist):
    n = nt.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist
    nt.links.new(height, n.inputs['Height']); nt.links.new(n.outputs[0], b.inputs['Normal'])


def noise(nt, vec, scale, detail=4, dist=0.0):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Distortion'].default_value = dist
    nt.links.new(vec, n.inputs['Vector']); return n.outputs[0]


def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = c if isinstance(c, tuple) else (c, c, c, 1)
    nt.links.new(fac, r.inputs[0]); return r.outputs[0]


def mult(nt, a, b):
    m = nt.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1
    nt.links.new(a, m.inputs[6]); nt.links.new(b, m.inputs[7]); return m.outputs[2]


def marble(name, color, w, h, rough, wall=False):
    """marmer berurat dengan nat; w × h = ukuran panel (m)"""
    m, nt, b = mat(name, color, rough); g = nt.nodes.new('ShaderNodeNewGeometry').outputs['Position']
    if wall:   # dinding: pakai (x + y, z)
        s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g, s.inputs[0]); a = nt.nodes.new('ShaderNodeMath'); nt.links.new(s.outputs[0], a.inputs[0]); nt.links.new(s.outputs[1], a.inputs[1])
        c = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(a.outputs[0], c.inputs[0]); nt.links.new(s.outputs[2], c.inputs[1]); uv = c.outputs[0]
    else: uv = g
    k = nt.nodes.new('ShaderNodeTexBrick'); k.offset = .5 if wall else 0; k.inputs['Scale'].default_value = 1; k.inputs['Brick Width'].default_value = w; k.inputs['Row Height'].default_value = h
    k.inputs['Mortar Size'].default_value = .006; k.inputs['Mortar Smooth'].default_value = .2; k.inputs['Color1'].default_value = lin(color); k.inputs['Color2'].default_value = tuple(x * .90 for x in lin(color)[:3]) + (1,)
    k.inputs['Mortar'].default_value = tuple(x * .45 for x in lin(color)[:3]) + (1,); nt.links.new(uv, k.inputs['Vector'])
    vein = ramp(nt, noise(nt, g, .55, 9, 1.6), [(.44, 1.0), (.495, .74), (.52, 1.0)]); cloud = ramp(nt, noise(nt, g, .16, 3), [(.3, .90), (.7, 1.0)])
    nt.links.new(mult(nt, mult(nt, k.outputs[0], vein), cloud), b.inputs['Base Color'])
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = rough * .75; r.inputs[4].default_value = rough * 1.5; nt.links.new(noise(nt, g, 1.3, 5), r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
    return m


def picture(name, file, rep, rough, metal, strength):
    m, nt, b = mat(name, '#ffffff', rough); t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(TEX, file))
    uv = nt.nodes.new('ShaderNodeTexCoord').outputs['UV']; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (rep, 1, 1); nt.links.new(uv, mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0])
    nt.links.new(t.outputs[0], b.inputs['Base Color']); bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(t.outputs[0], bw.inputs[0])
    nt.links.new(ramp(nt, bw.outputs[0], [(.03, 0.0), (.20, metal)]), b.inputs['Metallic']); bump(nt, b, bw.outputs[0], strength, .03); return m


# ---------- bentuk ----------
def obj(name, v, f, m, smooth=False, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.materials.append(m)
    if uv is not None:
        l = me.uv_layers.new(); l.data.foreach_set('uv', np.asarray([uv[i] for q in f for i in q], np.float32).ravel())
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o


def box(name, c, s, m, rz=0, bevel=0):
    x, y, z = [q / 2 for q in s]; v = [(a * x, b * y, d * z) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    o = obj(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m); o.location = c; o.rotation_euler[2] = rz
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    return o


def lathe(name, prof, m, n=32, at=(0, 0, 0)):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = [(r * math.cos(t), r * math.sin(t), z) for r, z in prof for t in a]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)]
    o = obj(name, v, f, m, True); o.location = at; return o


GOLD, _, _ = mat('emas', '#d6a23c', .26, 1.0); SILVER, _, _ = mat('perak', '#c9ccd2', .25, 1.0); BLACK, _, _ = mat('batu_hitam', '#0b0a0a', .25)


def kaaba():
    cloth, nt, b = mat('kiswah', '#0a0a0c', .62); g = nt.nodes.new('ShaderNodeTexCoord').outputs['UV']
    b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .4
    # tenunan zigzag yang hanya tampak dari kilapnya: gelombang segitiga pada kekasaran permukaan
    s = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g, s.inputs[0])
    def M(op, a, bb):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op
        for i, q in enumerate((a, bb)):
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: nt.links.new(q, n.inputs[i])
        return n.outputs[0]
    zig = M('PINGPONG', s.outputs[0], .42); band = M('PINGPONG', M('ADD', s.outputs[1], zig), .34); mot = M('GREATER_THAN', band, .17)
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = .62; r.inputs[4].default_value = .47; nt.links.new(mot, r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
    bump(nt, b, noise(nt, nt.nodes.new('ShaderNodeNewGeometry').outputs['Position'], 90, 2), .10, .01)
    belt = {True: picture('sabuk_x', 'hizam.png', 3, .36, .9, .5), False: picture('sabuk_z', 'hizam.png', 3.5, .36, .9, .5)}
    panel = picture('panel', 'panel.png', 1, .36, .9, .5); door = picture('pintu', 'pintu.png', 1, .24, 1.0, .5)
    white = marble('shadharwan', '#efece4', 1.2, .5, .22, True); y0 = .3; bz = y0 + KH * .70
    def plate(name, x, z, w, h, y, m, R):
        v = [R @ Vector((x + a * w / 2, -(y + d), z + c * h / 2)) for d in (0, .06) for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        return obj(name, v, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, uv=[(0, 0), (1, 0), (1, 1), (0, 1)] * 2)
    from mathutils import Matrix
    for k, (off, ln) in enumerate(((SZ / 2, SX), (SX / 2, SZ), (SZ / 2, SX), (SX / 2, SZ))):
        R = Matrix.Rotation(k * math.pi / 2, 3, 'Z'); nx, ny = 260, 90; u, t = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); x = (u - .5) * ln; z = t * KH; sd = 1.3 + 2.8 * k
        edge = np.minimum(1, np.minimum(u, 1 - u) * 14); fall = 1 - t
        wave = np.sin(x * 4.6 + sd + np.sin(z * .35 + sd) * .9) * .6 + np.sin(x * 10.7 + sd * 2.3 + z * .22) * .3 + np.sin(x * 21 + sd * 5 + np.sin(z * .6) * 1.4) * .14
        d = (wave * (.016 + .055 * fall) * np.minimum(1, .3 + z / 1.4) + .06) * edge
        v = [R @ Vector((a, -(off + q), y0 + c)) for a, q, c in zip(x.ravel(), d.ravel(), z.ravel())]
        f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
        obj('kain', v, f, cloth, True, list(zip(x.ravel(), z.ravel())))
        plate('sabuk', 0, bz, ln + .30, .95, off + .09, belt[ln == SX], R)
        for q in (-.36, -.12, .12, .36): plate('panel', q * ln, bz - 1.15, 1.7, .85, off + .10, panel, R)
        if k == 1:   # dinding timur laut (+x): pintu dekat sudut Hajar Aswad (+x, -y)
            dx = -(SZ / 2 - 2.6); plate('bingkai', dx, 3.95, 2.45, 3.7, off + .11, GOLD, R); plate('pintu', dx, 3.95, 1.95, 3.15, off + .17, door, R)
    box('atap', (0, 0, y0 + KH + .1), (SX + .1, SZ + .1, .5), cloth)
    w, h = SX / 2 + .55, SZ / 2 + .55; i = .30
    obj('shadharwan', [(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0), (-w + i, -h + i, .5), (w - i, -h + i, .5), (w - i, h - i, .5), (-w + i, h - i, .5)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], white)
    # Hajar Aswad: bingkai perak lonjong di sudut (+x, -y)
    rg = lathe('perak', [(.13, .0), (.17, .09), (.27, .10), (.33, .0)], SILVER, 32, (SX / 2 + .06, -SZ / 2 - .06, 1.4)); rg.rotation_euler = (math.pi / 2, 0, math.pi / 4); rg.scale = (.85, 1.1, 1)
    hs = lathe('hajar', [(.0001, .05), (.10, .04), (.16, 0)], BLACK, 24, (SX / 2 + .06, -SZ / 2 - .06, 1.4)); hs.rotation_euler = rg.rotation_euler; hs.scale = rg.scale
    # Hijr Ismail di sisi +y (barat laut lokal): dinding lengkung, celah 2,3 m di kedua ujung
    a = np.linspace(0, np.pi, 60); y1 = SZ / 2 + 2.3; dep = 8.44 - 2.3; v = []; f = []
    for t in a:
        for r, z in ((0, 0), (0, 1.3), (1.5, 1.3), (1.5, 0)): v.append((math.cos(t) * (4.25 + r), y1 + math.sin(t) * (dep + r), z))
    for q in range(59):
        for e in range(3): f.append((q * 4 + e, q * 4 + 4 + e, q * 4 + 5 + e, q * 4 + 1 + e))
    f += [(0, 1, 2, 3), (239, 238, 237, 236)]; obj('hijr', v, f, white)
    # Maqam Ibrahim: sangkar emas kecil di depan pintu
    lathe('maqam', [(1.1, 0), (1.1, .5), (.75, .5), (.72, 2.5), (.80, 2.6), (.78, 2.9), (.5, 3.3), (.05, 3.6), (.03, 4.0)], GOLD, 8, (14.2, 1.4, 0))


def ring():
    """dua tingkat selasar berlengkung lancip mengelilingi pelataran, dan menara di belakangnya"""
    stone = marble('dinding', '#ddd9d0', 1.8, .9, .40, True); pale = marble('kapital', '#f2eee4', 2.4, 1.2, .35, True); dark, nt, b = mat('dalam', '#b3a78f', .8)
    b.inputs['Emission Color'].default_value = lin('#ffe6c4'); b.inputs['Emission Strength'].default_value = .13
    lamp, nt2, b2 = mat('lampu', '#fff0cc', .4); b2.inputs['Emission Color'].default_value = lin('#ffd48a'); b2.inputs['Emission Strength'].default_value = 14
    n, R = 60, 64.0; w = 2 * R * math.tan(math.pi / n); r = w * .36; pts = []
    for q in range(13): t = q / 12 * math.pi / 2; pts.append((-r * math.cos(t) ** .92, 5.0 + 2.9 * (.86 * math.sin(t) + .14 * (q / 12) ** 2.2)))
    pts += [(-x, z) for x, z in reversed(pts[:-1])]
    v, f = [], []
    def strip(z0, top):   # muka dinding berlubang lengkung + tebal lubangnya
        for i in range(len(pts) - 1):
            (x0, a0), (x1, a1) = pts[i], pts[i + 1]; k = len(v)
            v.extend([(x0, 0, z0 + a0), (x1, 0, z0 + a1), (x1, 0, z0 + top), (x0, 0, z0 + top), (x0, 1.3, z0 + a0), (x1, 1.3, z0 + a1)]); f.extend([(k, k + 1, k + 2, k + 3), (k + 1, k, k + 4, k + 5)])
        for s in (-1, 1):
            k = len(v); a, bb = s * r, s * w / 2; v.extend([(a, 0, z0), (bb, 0, z0), (bb, 0, z0 + top), (a, 0, z0 + top), (a, 1.3, z0), (a, 1.3, z0 + 5)]); f.extend([(k, k + 1, k + 2, k + 3) if s > 0 else (k + 1, k, k + 3, k + 2), (k, k + 4, k + 5, k + 3)])
    strip(0, 9.4); strip(10.2, 9.4); face = obj('bay', v, f, stone)
    # bingkai lengkung emas dan pelipit
    tv, tf = [], []
    for z0 in (0, 10.2):
        k0 = len(tv)
        for (x, z) in pts:
            c = 1 + .55 / r; tv.extend([(x, -.10, z0 + z), (x * c, -.10, z0 + 5 + (z - 5) * 1.16), (x, .1, z0 + z), (x * c, .02, z0 + 5 + (z - 5) * 1.16)])
        for i in range(len(pts) - 1):
            a = k0 + i * 4; tf.extend([(a, a + 4, a + 5, a + 1), (a + 2, a + 6, a + 4, a), (a + 1, a + 5, a + 7, a + 3)])
    trim = obj('bingkai', tv, tf, GOLD)
    proto = [face, trim, box('p1', (0, -.35, 9.8), (w * 1.02, 1.2, .8), pale), box('p2', (0, -.35, 20.0), (w * 1.02, 1.3, .8), pale), box('p3', (0, -.45, 9.32), (w * 1.02, 1.1, .16), GOLD), box('rail', (0, -.7, 10.75), (w * 1.02, .12, .9), pale),
             box('dalam', (0, 14, 10), (w * 1.55, .3, 20), dark), box('lantai2', (0, 7.5, 10), (w * 1.36, 14, .5), pale), box('atap2', (0, 7.5, 19.8), (w * 1.36, 14, .5), pale)]
    for s in (-1, 1):
        x = s * w / 2
        for z in (0, 10.2): proto.append(box('kolom', (x, -.22, z + 2.5), (1.15, .9, 5.0), pale, bevel=.05)); proto.append(box('kap', (x, -.26, z + 5.1), (1.45, 1.1, .5), GOLD, bevel=.05)); proto.append(box('alas', (x, -.26, z + .5), (1.4, 1.1, 1.0), pale, bevel=.05))
        proto.extend(lathe('dalamkol', [(.75, 0), (.75, .8), (.45, 1), (.45, 8.6), (.8, 9.3), (.8, 9.8)], pale, 16, (q, y, z)) for q, y in ((x * .98, 5), (x * 1.02, 10)) for z in (0, 10.2))
    for z in (7.4, 17.4): proto.append(lathe('lampu', [(.02, .8), (.35, .55), (.42, .1), (.25, -.25), (.02, -.35)], lamp, 12, (0, 6.5, z)))
    for q in (-.33, 0, .33): proto.append(box('mercon', (q * w, -.4, 20.9), (w * .20, .5, 1.1), pale, bevel=.08))
    for k in range(n):
        th = (k + .5) / n * 2 * math.pi
        for o in proto:
            c = o if k == 0 else o.copy()
            if k: sc.collection.objects.link(c)
            e = bpy.data.objects.get(f'ring{k}')
            if not e: e = bpy.data.objects.new(f'ring{k}', None); sc.collection.objects.link(e); e.location = (R * math.cos(th), R * math.sin(th), 0); e.rotation_euler[2] = th - math.pi / 2
            c.parent = e
    M = [(3.4, 0), (3.4, 26), (4.6, 27), (4.6, 28.2), (2.7, 28.4), (2.7, 50), (3.9, 51), (3.9, 52.2), (2.1, 52.4), (2.1, 66), (3.0, 67), (3.0, 68), (1.5, 68.2), (1.5, 74), (1.9, 75.5), (1.5, 78), (.5, 81), (.1, 82)]
    for a in (18, 32, 128, 142, 205, 262, 318):
        x, y = 92 * math.cos(math.radians(a)), 92 * math.sin(math.radians(a)); lathe('menara', M, pale, 24, (x, y, 0)); lathe('mustaka', [(.1, 82), (.5, 83), (.1, 84), (.06, 87)], GOLD, 12, (x, y, 0))


# ---------- jamaah ----------
def outfit_mats(tag, tint):
    out = {}
    for o in PARTS.values():
        for m in o.data.materials:
            if m.name in out: continue
            color = tint.get(m.name); c, nt, b = mat(f'{tag}_{m.name}', color or '#808080', .55)
            if not color: b.inputs['Base Color'].default_value = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value if m.node_tree else (.5, .5, .5, 1)
            col = nt.nodes.new('ShaderNodeRGB'); col.outputs[0].default_value = b.inputs['Base Color'].default_value; ao = nt.nodes.new('ShaderNodeVertexColor'); ao.layer_name = 'AO'
            nt.links.new(mult(nt, col.outputs[0], ramp(nt, ao.outputs[0], [(0, .55), (.8, 1.0)])), b.inputs['Base Color']); pos = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
            if m.name in ('cloth', 'hijab'):
                b.inputs['Roughness'].default_value = .92; b.inputs['Sheen Weight'].default_value = .2; b.inputs['Subsurface Weight'].default_value = .06; b.inputs['Subsurface Radius'].default_value = (.02, .02, .02)
                bump(nt, b, noise(nt, pos, 14, 6, .8), .35, .02)
            elif m.name == 'hair': b.inputs['Roughness'].default_value = .5; bump(nt, b, noise(nt, pos, 130, 5, 2.5), .9, .006)
            elif color == tint.get('skin'): b.inputs['Roughness'].default_value = .5; b.inputs['Subsurface Weight'].default_value = .12; b.inputs['Subsurface Radius'].default_value = (.012, .005, .003); bump(nt, b, noise(nt, pos, 220, 3), .12, .002)
            out[m.name] = c
    return out


W = '#f3f0e8'
def tint(show, cl, skin, hij='#d8c8b8', hair='#15110e'):
    d = {k: skin for k in ('skin', 'torso', 'armU_L', 'armU_R', 'armLo', 'hip', 'leg', 'foot')}; d.update(cloth=cl, hijab=hij, hair=hair, sandal='#2b2320', acc='#2b2a28')
    if 'izar' in show: d['hip'] = cl
    if 'robe_f' in show or 'robe_m' in show: d.update({k: cl for k in ('torso', 'armU_L', 'armU_R', 'armLo', 'leg', 'hip')})
    if 'robe_f' in show: d['foot'] = '#1c1b19'
    return d


LOOKS = [   # (simpul, warna busana, kulit, hijab, rambut); laki-laki berihram dua helai kain putih tanpa penutup kepala, perempuan berhijab
    (['hair_short', 'izar', 'rida_idtiba', 'sandal', 'bag'], W, '#b98558'), (['hijab_long', 'robe_f'], '#ece7dc', '#c79a72', '#f2eee4'), (['hair', 'izar', 'rida_idtiba', 'sandal'], '#f7f5ef', '#8a5a38'),
    (['hijab', 'robe_f'], '#1b1b20', '#b98558', '#1f1f25'), (['hair_medium', 'izar', 'rida_idtiba', 'sandal'], '#efece2', '#a87248', None, '#4a4643'), (['hijab_waist', 'robe_f'], '#5e6b58', '#c08a5c', '#d9d2c0'),
    (['hair_short', 'izar', 'rida', 'sandal'], W, '#c79a72', None, '#77726c'), (['hijab_long', 'robe_f'], '#3a2b33', '#b98558', '#5a3f49')]


def bake(idx, clip, phases, ratio):
    """satu mesh gabungan per fase klip"""
    show, cl, skin, *r = LOOKS[idx]; mats = outfit_mats(f'o{idx}', tint(show, cl, skin, *( [r[0] or '#d8c8b8'] if r else []), **({'hair': r[1]} if len(r) > 1 else {}))) if idx not in MATS else MATS[idx]
    MATS[idx] = mats; rig.animation_data.action = bpy.data.actions[clip]; a0, a1 = bpy.data.actions[clip].frame_range; out = []
    obs = [PARTS[n] for n in ['body', *show]]; names = list(mats)
    dec = []
    for o in obs:
        if ratio < 1: m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio; dec.append((o, m))
    for p in range(phases):
        t = a0 + (a1 - a0) * p / phases; sc.frame_set(int(t), subframe=t - int(t)); dg = bpy.context.evaluated_depsgraph_get(); V, L, MI, C, base = [], [], [], [], 0
        for o in obs:
            e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); nv = len(e.vertices); v = np.empty(nv * 3, np.float32); e.vertices.foreach_get('co', v); V.append(v.reshape(-1, 3))
            nt = len(e.loop_triangles); f = np.empty(nt * 3, np.int32); e.loop_triangles.foreach_get('vertices', f); L.append(f + base); mi = np.empty(nt, np.int32); e.loop_triangles.foreach_get('material_index', mi)
            MI.append(np.array([names.index(m.name) for m in o.data.materials])[mi]); at = e.color_attributes.get('AO'); c = np.ones(nv, np.float32)
            if at:
                q = np.empty(len(at.data) * 4, np.float32); at.data.foreach_get('color', q); q = q.reshape(-1, 4)[:, 0]
                if at.domain == 'POINT': c = q
                else: li = np.empty(len(e.loops), np.int32); e.loops.foreach_get('vertex_index', li); c[li] = q
            C.append(c); base += nv; o.evaluated_get(dg).to_mesh_clear()
        V, L, MI, C = np.concatenate(V), np.concatenate(L), np.concatenate(MI), np.concatenate(C); me = bpy.data.meshes.new(f'j{idx}_{clip}_{p}'); n = len(L) // 3
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(len(L)); me.loops.foreach_set('vertex_index', L); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n) * 3)
        for m in names: me.materials.append(mats[m])
        me.polygons.foreach_set('material_index', MI); at = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.stack([C, C, C, np.ones_like(C)], 1).ravel()); me.update(); me.validate()
        me.polygons.foreach_set('use_smooth', np.ones(n, bool)); out.append(me)
    for o, m in dec: o.modifiers.remove(m)
    return out


MATS = {}; FPS = 24; SPEED = 1.05; CROWD = []; LOOPS = {}
def meshes(idx, clip='WalkR', near=False):
    k = (idx, clip, near)
    if k not in LOOPS: LOOPS[k] = bake(idx, clip, (30 if near else 10) if clip == 'WalkR' else 4, 1 if near else .28)
    return LOOPS[k]
def person(idx, near=False, r=20.0, a=0.0, v=1.0, clip='WalkR', at=None, rz=0.0, h=1.0):
    ms = meshes(idx, clip, near); o = bpy.data.objects.new('jamaah', ms[0]); sc.collection.objects.link(o); o.scale = (h, h, h); CROWD.append(dict(o=o, ms=ms, r=r, a=a, v=v, at=at, rz=rz, ph=rng.random(), h=h)); return CROWD[-1]
def place(f):
    t = f / FPS
    for c in CROWD:
        if c['at'] is None:   # tawaf: berlawanan arah jarum jam dilihat dari atas, Ka'bah selalu di sebelah kiri
            a = c['a'] + SPEED * c['v'] * c['h'] * t / c['r']; c['o'].location = (c['r'] * math.cos(a), c['r'] * math.sin(a), 0); c['o'].rotation_euler[2] = a + math.pi
            c['o'].data = c['ms'][int((c['ph'] + t * c['v']) * len(c['ms'])) % len(c['ms'])]
        else: c['o'].location = (*c['at'], 0); c['o'].rotation_euler[2] = c['rz']; c['o'].data = c['ms'][int((c['ph'] + t / 4) * len(c['ms'])) % len(c['ms'])]


def tawaf(n, rmin, rmax, avoid=None):
    pts = []; tries = 0
    while len(pts) < n and tries < n * 60:
        tries += 1; r = rmin + (rmax - rmin) * rng.random() ** 1.3; a = rng.random() * 2 * math.pi; x, y = r * math.cos(a), r * math.sin(a)
        if any((x - p) ** 2 + (y - q) ** 2 < 1.0 for p, q in pts) or (avoid and avoid(r, a)) or abs(r - 14.3) < 1.6 and abs(a - .1) < .16: continue
        pts.append((x, y)); person(int(rng.integers(len(LOOKS))), False, r, a, .92 + .12 * rng.random() * (r / rmax), h=.94 + .1 * rng.random())


# ---------- suasana ----------
def sky(elev, rot, strength, sun):
    w = bpy.data.worlds.new('langit'); sc.world = w; w.use_nodes = True; nt = w.node_tree; s = nt.nodes.new('ShaderNodeTexSky'); s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_elevation = math.radians(elev); s.sun_rotation = math.radians(rot)
    s.sun_intensity = sun; s.sun_size = math.radians(1.2); s.altitude = 300; s.aerosol_density = 1.6; b = nt.nodes['Background']; b.inputs[1].default_value = strength; nt.links.new(s.outputs[0], b.inputs[0])


def camera(p, look, lens, focus=None, f=4.0):
    CAM.location = p; CAM.rotation_euler = (Vector(look) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); CAM.data.lens = lens; CAM.data.dof.use_dof = focus is not None
    if focus: CAM.data.dof.focus_distance = focus; CAM.data.dof.aperture_fstop = f


CAM = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); sc.collection.objects.link(CAM); sc.camera = CAM; CAM.data.clip_end = 600
ease = lambda t: t * t * (3 - 2 * t); mix = lambda a, b, t: tuple(p + (q - p) * t for p, q in zip(a, b))
fl = marble('lantai', '#f0ede6', 1.2, 1.2, .16); obj('lantai', [(-130, -130, 0), (130, -130, 0), (130, 130, 0), (-130, 130, 0)], [(0, 1, 2, 3)], fl)
kaaba(); ring(); LEN = 108
if SHOT == 'a':      # pembuka: turun perlahan dari atas selasar menuju pelataran
    sky(10, 250, .125, .8); tawaf(230, 17.5, 40)
    def shot(t): camera(mix((38, -43, 21), (28, -34, 10), ease(t)), mix((0, 0, 5.5), (0, 0, 6.5), t), 30)
elif SHOT == 'b':    # mengikuti jamaah berihram dari belakang
    sky(12, 300, .12, .8); hero = person(0, True, 24, -1.75); w = person(1, True, 22.6, -1.70, 1.0, h=.95); tawaf(120, 17.5, 38, lambda r, a: abs(((a + 1.75 + math.pi) % (2 * math.pi)) - math.pi) < .22 and 19.5 < r < 29)
    def shot(t):
        a = hero['a'] + SPEED * t * LEN / FPS / 24; b = a - .172 + .02 * t; r = 27.6 - .5 * t; g = math.radians(61 - 5 * t); p = Vector((r * math.cos(b), r * math.sin(b), 1.60 + .2 * t))
        d = Vector((-math.sin(b), math.cos(b), 0)) * math.cos(g) + Vector((-math.cos(b), -math.sin(b), 0)) * math.sin(g); camera(p, p + d * 10 + Vector((0, 0, 1.0)), 27, 5.4, 3.2)
elif SHOT == 'c':    # kiswah dan pintu dari dekat, jamaah melintas di depan
    sky(18, 120, .12, .8); tawaf(150, 17.2, 34, lambda r, a: r > 21 and abs(a - 5.9) < .35)
    def shot(t): camera(mix((22, -13, 1.9), (20.5, -8.5, 2.4), ease(t)), mix((5.1, -3.0, 6.2), (5.1, -1.0, 6.0), t), 34, 17, 5.6)
else:                # dua jamaah memandang Ka'bah dari selasar
    sky(8, 235, .125, .7); person(2, True, clip='Idle', at=(41.4, -34.4), rz=0); person(5, True, clip='Idle', at=(42.5, -33.3), rz=0, h=.94); tawaf(170, 17.5, 36)
    for c in CROWD[:2]: x, y = c['at']; c['rz'] = math.atan2(-x, y)
    def shot(t): camera(mix((49.5, -40.4, 2.0), (46.6, -38.0, 1.85), ease(t)), mix((20, -16.3, 3.6), (18, -14.7, 3.4), t), 36, 7.5, 3.5)
for o in PARTS.values(): o.hide_render = True
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .04; cy.use_denoising = True; cy.max_bounces = 4; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transmission_bounces = 0
cy.caustics_reflective = False; cy.sample_clamp_indirect = 4; sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.render.resolution_percentage = SCALE
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(os.environ.get('EV', 0)); sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 94
print('SIAP', f'{time.time() - T0:.0f}s', len(CROWD), flush=True)
for f in range(F0, F1 + 1, STEP):
    p = f'{OUT}/{SHOT}_{f:04d}.jpg'
    if os.path.exists(p) and os.environ.get('LANJUT'): continue
    place(f); shot(f / LEN); sc.render.filepath = p; t1 = time.time(); bpy.ops.render.render(write_still=True); print('BINGKAI', f, f'render {time.time() - t1:.1f}s', f'{time.time() - T0:.0f}s', flush=True)

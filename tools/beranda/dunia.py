"""Membaca dunia simulator (hasil dump) ke Blender beserta bahannya. three (x,y,z) -> blender (x,-z,y)."""
import bpy, json, math, os
import numpy as np
from mathutils import Matrix, Vector
YUP = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
SAF = dict(cx=-1.025, cz=-1.025, first=9.47, pitch=1.24, strip=.05, wide=6, slab=.58, group=5)

class N:
    """penulis node singkat"""
    def __init__(s, nt): s.nt = nt
    def new(s, t, **k):
        n = s.nt.nodes.new(t)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def link(s, a, b): s.nt.links.new(a, b)
    def put(s, sock, v):
        if isinstance(v, bpy.types.NodeSocket): s.link(v, sock)
        elif v is not None: sock.default_value = v
    def m(s, op, a, b=None, c=None, clamp=False):
        n = s.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)): s.put(n.inputs[i], v) if v is not None else None
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(n.inputs[0], f)
        for i, v in ((6, a), (7, b)): s.put(n.inputs[i], (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v)
        return n.outputs[2]
    def fmix(s, f, a, b): 
        n = s.new('ShaderNodeMix', data_type='FLOAT'); s.put(n.inputs[0], f); s.put(n.inputs[2], a); s.put(n.inputs[3], b); return n.outputs[0]
    def xyz(s, x, y, z):
        n = s.new('ShaderNodeCombineXYZ'); [s.put(n.inputs[i], v) for i, v in enumerate((x, y, z))]; return n.outputs[0]
    def sep(s, v): n = s.new('ShaderNodeSeparateXYZ'); s.link(v, n.inputs[0]); return n.outputs
    def noise(s, vec, scale, detail=4, dist=0.0):
        n = s.new('ShaderNodeTexNoise'); s.link(vec, n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
    def ramp(s, f, stops):
        r = s.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = (c, c, c, 1) if not isinstance(c, tuple) else (*c, 1)
        s.link(f, r.inputs[0]); return r.outputs[0]
    def bump(s, h, strength, dist, base=None):
        n = s.new('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist; s.link(h, n.inputs['Height'])
        if base: s.link(base, n.inputs['Normal'])
        return n.outputs[0]


def stone(q, b, col, lantai, base_rough):
    """marmer berurat dan bernat, mengikuti render/stoneStyle.ts"""
    geo = q.new('ShaderNodeNewGeometry'); P = geo.outputs['Position']; x, y, z = q.sep(P); nx, ny, nz = q.sep(geo.outputs['True Normal'])
    vein = q.ramp(q.noise(P, .55, 8, 1.6), [(.44, 1.0), (.495, .80), (.53, 1.0)]); cloud = q.ramp(q.noise(P, .2, 3), [(.3, .93), (.7, 1.0)])
    if lantai == 'saf':
        rx = q.m('SUBTRACT', x, SAF['cx']); ry = q.m('SUBTRACT', y, -SAF['cz']); r = q.m('SQRT', q.m('ADD', q.m('MULTIPLY', rx, rx), q.m('MULTIPLY', ry, ry)))
        k = q.m('DIVIDE', q.m('SUBTRACT', r, SAF['first']), SAF['pitch']); g = q.m('FLOOR', q.m('DIVIDE', k, SAF['group']))
        rg = q.m('ADD', SAF['first'], q.m('MULTIPLY', q.m('ADD', g, .5), SAF['group'] * SAF['pitch']))
        n = q.m('MULTIPLY', SAF['wide'], q.m('MAXIMUM', 1, q.m('ROUND', q.m('DIVIDE', q.m('MULTIPLY', 2 * math.pi, rg), SAF['wide'] * SAF['slab']))))
        a = q.m('MULTIPLY', q.m('ADD', q.m('DIVIDE', q.m('ARCTAN2', ry, rx), 2 * math.pi), .5), n)
        dr = q.m('MULTIPLY', q.m('PINGPONG', k, .5), SAF['pitch']); da = q.m('MULTIPLY', q.m('PINGPONG', a, .5), q.m('DIVIDE', q.m('MULTIPLY', 2 * math.pi, r), n))
        on = q.m('GREATER_THAN', r, SAF['first'] - SAF['pitch'] / 2); band = q.m('MULTIPLY', on, q.m('LESS_THAN', dr, SAF['strip'] / 2))
        seam = q.m('MAXIMUM', q.m('LESS_THAN', da, .006), q.m('MULTIPLY', on, q.m('LESS_THAN', q.m('ABSOLUTE', q.m('SUBTRACT', dr, SAF['strip'] / 2)), .005)))
        cell = q.xyz(q.m('FLOOR', a), q.m('ROUND', k), 0); w = q.new('ShaderNodeTexWhiteNoise'); q.link(cell, w.inputs[0]); tone = w.outputs[0]
        bc = q.ramp(tone, [(0, (.70, .46, .30)), (.45, (.66, .52, .39)), (.8, (.60, .58, .54))]); col = q.mix(band, col, bc)
    else:
        fl = q.m('GREATER_THAN', q.m('ABSOLUTE', nz), .6); ax = q.m('GREATER_THAN', q.m('ABSOLUTE', nx), q.m('ABSOLUTE', ny))
        W, H = (1.2, .6) if lantai else (1.25, 1.25)
        u = q.fmix(fl, q.m('DIVIDE', q.fmix(ax, x, y), 1.8), q.m('DIVIDE', x, W)); v = q.fmix(fl, q.m('DIVIDE', z, .9), q.m('DIVIDE', y, H))
        u = q.m('ADD', u, q.m('MULTIPLY', q.m('SUBTRACT', 1, fl), q.m('MULTIPLY', .5, q.m('FLOORED_MODULO', q.m('FLOOR', v), 2))))
        du = q.m('MULTIPLY', q.m('PINGPONG', u, .5), q.fmix(fl, 1.8, W)); dv = q.m('MULTIPLY', q.m('PINGPONG', v, .5), q.fmix(fl, .9, H)); seam = q.m('LESS_THAN', q.m('MINIMUM', du, dv), .006)
        w = q.new('ShaderNodeTexWhiteNoise'); q.link(q.xyz(q.m('FLOOR', u), q.m('FLOOR', v), 0), w.inputs[0]); tone = w.outputs[0]
        if lantai:
            e = q.m('MINIMUM', q.m('MULTIPLY', q.m('PINGPONG', q.m('DIVIDE', x, 14.4), .5), 14.4), q.m('MULTIPLY', q.m('PINGPONG', q.m('DIVIDE', y, 9.6), .5), 9.6)); col = q.mix(q.m('LESS_THAN', e, .04), col, (.13, .13, .125))
    t = q.fmix(tone, .92, 1.03); c = q.mix(1, col, q.xyz(t, t, t), 'MULTIPLY'); c = q.mix(1, c, vein, 'MULTIPLY'); c = q.mix(1, c, cloud, 'MULTIPLY')
    c = q.mix(seam, c, q.mix(1, c, (.45, .43, .40), 'MULTIPLY')); q.link(c, b.inputs['Base Color'])
    ro = .13 if lantai else base_rough
    if lantai: q.put(b.inputs['Roughness'], q.m('ADD', q.m('ADD', ro, q.m('MULTIPLY', tone, .10)), q.m('MULTIPLY', q.noise(P, .9, 5), .12)))
    else: q.put(b.inputs['Roughness'], q.fmix(q.m('GREATER_THAN', q.m('ABSOLUTE', nz), .6), .46, .24))
    q.link(q.bump(q.m('SUBTRACT', 1, seam), .25, .004), b.inputs['Normal'])
    return c


class Dunia:
    def __init__(s, dir, sorot=0.0, lampu=1.0, saring=None, tekan=None):
        s.dir = dir; s.sorot = sorot; s.lampu = lampu; s.d = json.load(open(f'{dir}/adegan.json')); s.raw = open(f'{dir}/data.bin', 'rb').read(); s.img = {}; s.mats = {}; s.mesh = {}
        s.col = bpy.data.collections.new('dunia'); bpy.context.scene.collection.children.link(s.col); s.proto = bpy.data.collections.new('proto'); s.saring = saring
        for i, o in enumerate(s.d['objs']): s.benda(i, o)
    def arr(s, r, t=np.float32, n=3): return np.frombuffer(s.raw, t, r[1], r[0]).reshape(-1, n) if n > 1 else np.frombuffer(s.raw, t, r[1], r[0])
    def tex(s, q, t, warna):
        k = (t['id'], warna)
        if k not in s.img:
            p = f"{s.dir}/t{t['id']}.png"
            if not os.path.exists(p): return None
            im = bpy.data.images.load(p); im.colorspace_settings.name = 'sRGB' if warna else 'Non-Color'; s.img[k] = im
        n = q.new('ShaderNodeTexImage', image=s.img[k]); uv = q.new('ShaderNodeUVMap', uv_map='uv1' if t['ch'] == 1 else 'uv'); m = t['m']   # matriks 3x3 kolom
        ux, uy, _ = q.sep(uv.outputs[0]); X = q.m('ADD', q.m('ADD', q.m('MULTIPLY', ux, m[0]), q.m('MULTIPLY', uy, m[3])), m[6]); Y = q.m('ADD', q.m('ADD', q.m('MULTIPLY', ux, m[1]), q.m('MULTIPLY', uy, m[4])), m[7])
        if not t['flip']: Y = q.m('SUBTRACT', 1, Y)
        q.link(q.xyz(X, Y, 0), n.inputs[0]); n.extension = 'REPEAT' if t['wrap'][0] == 1000 else 'EXTEND'; return n
    def bahan(s, i, vc):
        k = (i, vc)
        if k in s.mats: return s.mats[k]
        e = s.d['mats'][i]; m = bpy.data.materials.new(e['name'] or f'm{i}'); m.use_nodes = True; q = N(m.node_tree); b = m.node_tree.nodes['Principled BSDF']; s.mats[k] = m
        c = tuple(e['color'] or (1, 1, 1)); mp = s.tex(q, e['map'], e['map']['srgb']) if e.get('map') else None
        col = mp.outputs[0] if mp else (*c, 1)
        if mp and c != (1, 1, 1): col = q.mix(1, col, c, 'MULTIPLY')
        if vc and e['vc']:
            v = q.new('ShaderNodeVertexColor', layer_name='warna'); col = q.mix(1, col, v.outputs[0], 'MULTIPLY')
        basic = e['type'] == 'MeshBasicMaterial'
        rough = 1 if e.get('rough') is None else e['rough']; metal = e.get('metal') or 0
        mx, mn = max(c), min(c); sat = (mx - mn) / max(mx, .001); gold = sat > .75 and c[2] * 4 < c[0] and c[2] < c[1] and c[0] > .35
        pakai = not basic and not (e.get('noBrick') and not e.get('lantai')) and not e['tr'] and (not mp or e.get('brick') or e.get('lantai')) and e['type'] == 'MeshStandardMaterial'
        if pakai and (e.get('lantai') or (sat < .55 and mx > .2 and not mp)):
            col = stone(q, b, (*c, 1) if e.get('lantai') else col, e.get('lantai'), rough)
        else:
            q.put(b.inputs['Base Color'], col)
            if gold and pakai: b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .28
            else:
                b.inputs['Roughness'].default_value = max(rough, .12); b.inputs['Metallic'].default_value = min(metal, 1)
                if e.get('roughnessMap'):
                    t = s.tex(q, e['roughnessMap'], False)
                    if t: sp = q.new('ShaderNodeSeparateColor'); q.link(t.outputs[0], sp.inputs[0]); q.put(b.inputs['Roughness'], q.m('MAXIMUM', q.m('MULTIPLY', sp.outputs[1], rough), .1)); q.put(b.inputs['Metallic'], q.m('MULTIPLY', sp.outputs[2], metal))
                if e.get('normalMap'):
                    t = s.tex(q, e['normalMap'], False)
                    if t: nm = q.new('ShaderNodeNormalMap', uv_map='uv'); nm.inputs[0].default_value = e['ns']; q.link(t.outputs[0], nm.inputs[1]); q.link(nm.outputs[0], b.inputs['Normal'])
                elif e.get('bumpMap'):
                    t = s.tex(q, e['bumpMap'], False)
                    if t: q.link(q.bump(t.outputs[0], .6, .012), b.inputs['Normal'])
        em = e.get('em'); ei = e.get('ei') or 0
        if basic: q.put(b.inputs['Emission Color'], col); b.inputs['Emission Strength'].default_value = .0; b.inputs['Base Color'].default_value if False else None
        elif em and max(em) * ei > 0:
            t = s.tex(q, e['emissiveMap'], True) if e.get('emissiveMap') else None
            q.put(b.inputs['Emission Color'], q.mix(1, t.outputs[0], tuple(em), 'MULTIPLY') if t else (*em, 1))
            nama = e['name']; b.inputs['Emission Strength'].default_value = ei * s.lampu * (8 if nama in ('cahaya', 'nyala', 'lampu_hijau') else 1)
        elif e.get('sorot') and s.sorot:
            q.put(b.inputs['Emission Color'], q.mix(1, col, (1, .82, .58), 'MULTIPLY')); b.inputs['Emission Strength'].default_value = s.sorot * e['sorot']
        a = None
        if mp and (e['tr'] or e['at']): a = mp.outputs[1]
        if e['at'] and a: a = q.m('GREATER_THAN', a, e['at'])
        if e['tr']: a = q.m('MULTIPLY', a, e['op']) if a else e['op']
        if a is not None: q.put(b.inputs['Alpha'], a)
        if e['name'] == 'kaca' or e['name'] == 'kaca_esk': b.inputs['Roughness'].default_value = .05
        return m
    def benda(s, i, o):
        if s.saring and not s.saring(o, s.d): return
        ms = [s.d['mats'][m] for m in o['m']]
        if any(m['type'] == 'ShaderMaterial' for m in ms) or o.get('ib'): return
        if all(m['type'] == 'MeshBasicMaterial' and not m.get('map') for m in ms): return
        k = (o['g'], tuple(o['m']))
        if k not in s.mesh: s.mesh[k] = s.jaring(o)
        me = s.mesh[k]
        if me is None: return
        W = YUP @ Matrix([o['w'][j::4] for j in range(4)])
        ob = bpy.data.objects.new(f'b{i}', me)
        if 'im' not in o: s.col.objects.link(ob); ob.matrix_world = W; return
        for M in s.arr(o['im'], n=16): 
            c = bpy.data.objects.new(f'b{i}', me); c.matrix_world = W @ Matrix(M.reshape(4, 4).T.tolist()); s.col.objects.link(c)
    def jaring(s, o):
        g = s.d['geos'][o['g']]; P = s.arr(g['p']); I = s.arr(g['i'], np.uint32, 1).astype(np.int32); a, n = g['range']; mi = None
        if g['groups'] and len(o['m']) > 1:
            I2, mi = [], []
            for st, ct, m in g['groups']: x = I[st:st + ct]; I2.append(x); mi.append(np.full(len(x) // 3, m or 0))
            I = np.concatenate(I2); mi = np.concatenate(mi)
        elif n >= 0: I = I[a:a + n]
        F = len(I) // 3
        if not F: return None
        I = I[:F * 3]; me = bpy.data.meshes.new('g'); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.ravel()); me.loops.add(F * 3); me.loops.foreach_set('vertex_index', I); me.polygons.add(F); me.polygons.foreach_set('loop_start', np.arange(F, dtype=np.int32) * 3)
        for nm in ('uv', 'uv1'):
            if nm in g: l = me.uv_layers.new(name=nm); l.data.foreach_set('uv', s.arr(g[nm], n=2)[I].ravel())
        vc = 'c' in g
        if vc: at = me.color_attributes.new('warna', 'FLOAT_COLOR', 'POINT'); c = s.arr(g['c']); at.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1), np.float32)], 1).ravel())
        for m in o['m']: me.materials.append(s.bahan(m, vc))
        if mi is not None: me.polygons.foreach_set('material_index', mi.astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(F, bool)); me.update()
        if 'n' in g: me.normals_split_custom_set_from_vertices(s.arr(g['n']).tolist())
        return me

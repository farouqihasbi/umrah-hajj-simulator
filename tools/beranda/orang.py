"""Jamaah untuk gambar halaman pembuka: tokoh yang sama dengan di permainan (build_human.py), tanpa wajah, dipanggang per fase langkah."""
import bpy, math
import numpy as np
from dunia import N
W = '#f3f0e8'
lin = lambda h: tuple(((int(h.lstrip('#')[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)
P = lambda *s: list(s)
# (simpul, busana, kulit, hijab, rambut); laki-laki berihram dua helai kain putih tanpa penutup kepala, perempuan berhijab
IHRAM = [(P('hair_short', 'izar', 'rida_idtiba', 'kaki', 'bag_i'), W, '#b98558', None, '#15110e'), (P('hair', 'izar', 'rida_idtiba', 'kaki'), '#f7f5ef', '#8a5a38', None, '#15110e'),
    (P('hair_medium', 'izar', 'rida_idtiba', 'kaki'), '#efece2', '#a87248', None, '#4a4643'), (P('hair_short', 'izar', 'rida', 'kaki'), W, '#c79a72', None, '#6b6b6b'), (P('hair', 'izar', 'rida', 'kaki', 'belt'), '#f4f2ec', '#74492d', None, '#1f1611'), (P('hair_short', 'izar', 'rida_idtiba', 'kaki'), '#f1eee6', '#cf9f72', None, '#15110e')]
WANITA = [(P('hijab_long', 'robe_f', 'sepatu'), '#ece7dc', '#c79a72', '#f2eee4', None), (P('hijab_waist', 'robe_f', 'sepatu'), '#17171b', '#b98558', '#1a1a1f', None), (P('hijab_long', 'robe_f', 'sepatu'), '#1c1c21', '#cf9f72', '#24242a', None),
    (P('hijab_waist', 'robe_f', 'sepatu'), '#5e6b58', '#c08a5c', '#d9d2c0', None), (P('hijab', 'robe_f', 'sepatu', 'bag_f'), '#3a2b33', '#b98558', '#8a6a70', None), (P('hijab_square', 'robe_f', 'sepatu'), '#2a3a4c', '#a87248', '#c9d3dc', None)]
BIASA = [(P('robe_m', 'kopiah', 'sandal', 'hair_short'), '#ece6d6', '#b98558', None, '#15110e'), (P('robe_m', 'hair', 'sandal'), '#d9d6cf', '#8a5a38', None, '#15110e')]
LOOKS = IHRAM + WANITA + BIASA; NI, NW = len(IHRAM), len(WANITA)

def tint(show, cl, skin, hij, hair):
    d = {k: skin for k in ('skin', 'torso', 'armU_L', 'armU_R', 'armLo', 'leg', 'foot')}; d.update(cloth=cl, hijab=hij or cl, hair=hair or '#15110e', sandal='#2b2320', acc='#3b3329', belt='#8a7a5a', sole='#201c1a', kopiah='#f4f1e8')
    if 'robe_f' in show or 'robe_m' in show: d.update({k: cl for k in ('torso', 'armU_L', 'armU_R', 'armLo', 'leg')})
    if 'robe_f' in show: d['foot'] = '#1c1b19'
    return d

class Orang:
    def __init__(s, blend):
        have = set(bpy.data.objects.keys())
        with bpy.data.libraries.load(blend) as (a, b): b.objects = a.objects; b.actions = a.actions
        s.col = bpy.data.collections.new('tokoh'); bpy.context.scene.collection.children.link(s.col)
        s.parts = {}
        for o in b.objects:
            if o is None: continue
            s.col.objects.link(o); o.hide_render = True
            if o.type == 'MESH': s.parts[o.name.split('.')[0]] = o
            if o.type == 'ARMATURE': s.rig = o
        s.act = {a.name.split('.')[0]: a for a in b.actions if a}; s.mats = {}; s.pose = {}; s.rmb = bpy.data.collections.new('jamaah'); bpy.context.scene.collection.children.link(s.rmb)
    def bahan(s, idx):
        if idx in s.mats: return s.mats[idx]
        show, cl, skin, hij, hair = LOOKS[idx]; t = tint(show, cl, skin, hij, hair); out = {}
        for o in s.parts.values():
            for m in o.data.materials:
                k = m.name.split('.')[0]
                if k in out: continue
                c = bpy.data.materials.new(f'o{idx}_{k}'); c.use_nodes = True; q = N(c.node_tree); b = c.node_tree.nodes['Principled BSDF']
                w = lin(t[k]) if k in t else (.4, .4, .4, 1); ao = q.new('ShaderNodeVertexColor', layer_name='AO'); q.link(q.mix(1, w, q.ramp(ao.outputs[0], [(0, .5), (.8, 1.0)]), 'MULTIPLY'), b.inputs['Base Color']); pos = q.new('ShaderNodeTexCoord').outputs['Object']
                if k in ('cloth', 'hijab') or t.get(k) == cl:
                    b.inputs['Roughness'].default_value = .9; b.inputs['Sheen Weight'].default_value = .15
                    q.link(q.bump(q.m('ADD', q.noise(pos, 7, 3, 1.2), q.m('MULTIPLY', q.noise(pos, 26, 3, .6), .4)), .7, .05), b.inputs['Normal'])
                elif k == 'hair': b.inputs['Roughness'].default_value = .6
                else: b.inputs['Roughness'].default_value = .55
                out[k] = c
        s.mats[idx] = out; return out
    def pose_mesh(s, idx, clip, u):
        """mesh gabungan satu tokoh pada bagian u (0..1) dari klip"""
        k = (idx, clip, round(u, 4))
        if k in s.pose: return s.pose[k]
        sc = bpy.context.scene; mats = s.bahan(idx); names = list(mats); act = s.act[clip]; s.rig.animation_data_create(); s.rig.animation_data.action = act
        if act.slots: s.rig.animation_data.action_slot = act.slots[0]
        a0, a1 = act.frame_range; t = a0 + (a1 - a0) * u; f0 = sc.frame_current; sc.frame_set(int(t), subframe=t - int(t)); dg = bpy.context.evaluated_depsgraph_get(); V, L, MI, C, base = [], [], [], [], 0
        for n in ['body', *LOOKS[idx][0]]:
            o = s.parts[n]; ev = o.evaluated_get(dg); e = ev.to_mesh(); e.calc_loop_triangles(); nv = len(e.vertices); v = np.empty(nv * 3, np.float32); e.vertices.foreach_get('co', v); V.append(v.reshape(-1, 3))
            nt = len(e.loop_triangles); f = np.empty(nt * 3, np.int32); e.loop_triangles.foreach_get('vertices', f); L.append(f + base); mi = np.empty(nt, np.int32); e.loop_triangles.foreach_get('material_index', mi)
            MI.append(np.array([names.index(m.name.split('.')[0]) for m in o.data.materials])[mi]); at = e.color_attributes.get('AO'); c = np.ones(nv, np.float32)
            if at:
                q = np.empty(len(at.data) * 4, np.float32); at.data.foreach_get('color', q); q = q.reshape(-1, 4)[:, 0]
                if at.domain == 'POINT': c = q
                else: li = np.empty(len(e.loops), np.int32); e.loops.foreach_get('vertex_index', li); c[li] = q
            C.append(c); base += nv; ev.to_mesh_clear()
        V, L, MI, C = np.concatenate(V), np.concatenate(L), np.concatenate(MI), np.concatenate(C); me = bpy.data.meshes.new(f'j{idx}_{clip}_{round(u * 12):02d}'); n = len(L) // 3
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(len(L)); me.loops.foreach_set('vertex_index', L); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * 3)
        for m in names: me.materials.append(mats[m])
        me.polygons.foreach_set('material_index', MI.astype(np.int32)); at = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.stack([C, C, C, np.ones_like(C)], 1).ravel()); me.update(); me.polygons.foreach_set('use_smooth', np.ones(n, bool))
        s.pose[k] = me; return me
    def taruh(s, me, x, y, z, rz, h=1.0):
        s.n = getattr(s, 'n', 0) + 1; o = bpy.data.objects.new(f'j{s.n:05d}', me); o.location = (x, y, z); o.rotation_euler[2] = rz; o.scale = (h, h, h); s.rmb.objects.link(o); return o

def selisih(a, b): return (a - b + math.pi) % (2 * math.pi) - math.pi
HIJR = math.radians(135); FASE = 12
def jalur(r0, a):
    """jari-jari jalan tawaf pada sudut a: melebar di sisi Hijir Ismail karena tawaf di luar dindingnya"""
    b = math.exp(-(selisih(a, HIJR) / .62) ** 2); return r0 + b * 8.4 * max(0.0, 1 - (r0 - 9.3) / 26)

nama = lambda idx, f, klip='WalkR': bpy.data.meshes[f'j{idx}_{klip}_{f % FASE:02d}']
class Tawaf:
    """jamaah tawaf berlawanan arah jarum jam (dilihat dari atas), makin padat ke dekat Ka'bah; Maqam Ibrahim dan mulut Hijir dihindari"""
    def __init__(s, O, n, z, seed=3, rmax=40, hindar=None):
        s.O, s.z = O, z; g = np.random.default_rng(seed); kotak = {}; s.p = []; coba = 0
        while len(s.p) < n and coba < n * 40:
            coba += 1; u = g.random(); r0 = 9.4 + (rmax - 9.4) * u ** 1.5 if g.random() < .86 else 14 + abs(g.normal(0, 17)); a = g.random() * 2 * math.pi; r = jalur(r0, a); x, y = r * math.cos(a), r * math.sin(a)
            
            if r0 > 54: continue
            jr = .60 + .012 * max(0, r0 - 9.4)
            if math.hypot(x - 11, y - 9) < 2.1 or (hindar and hindar(x, y)): continue
            c = (int(x // 1.5), int(y // 1.5))
            if any((x - X) ** 2 + (y - Y) ** 2 < jr * jr for i in (-1, 0, 1) for j in (-1, 0, 1) for X, Y in kotak.get((c[0] + i, c[1] + j), ())): continue
            kotak.setdefault(c, []).append((x, y)); w = g.random(); idx = int(g.integers(NI)) if w < .56 else NI + int(g.integers(NW)) if w < .97 else NI + NW + int(g.integers(len(BIASA)))
            s.p.append(dict(r0=r0, a=a, v=.85 + .25 * g.random(), ph=g.random(), idx=idx, h=(.90 if NI <= idx < NI + NW else .97) + .1 * g.random(), o=None, by=g.normal(0, .12)))
        if O:
            for q in s.p: O.taruh(nama(q['idx'], int(q['ph'] * FASE)), 0, 0, z, 0, q['h'])
        for q, o in zip(s.p, sorted(bpy.data.collections['jamaah'].objects, key=lambda o: o.name)): q['o'] = o
    def ke(s, t, kamera=None, jarak=3.3):
        for q in s.p:
            a = q['a'] + .95 * q['v'] * t / jalur(q['r0'], q['a']); r = jalur(q['r0'], a); e = .01; r2 = jalur(q['r0'], a + e)
            dx, dy = r2 * math.cos(a + e) - r * math.cos(a), r2 * math.sin(a + e) - r * math.sin(a); o = q['o']; o.location = (r * math.cos(a), r * math.sin(a), s.z); o.rotation_euler[2] = math.atan2(dy, dx) + math.pi / 2 + q['by']
            if kamera and math.dist(o.location[:2], kamera[:2]) < jarak and kamera[2] < s.z + 5: o.location.z = -90
            me = nama(q['idx'], int((q['ph'] + t * q['v'] * .95) % 1 * FASE))
            if o.data != me: o.data = me

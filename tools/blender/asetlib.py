# Alat bersama untuk skrip aset bangunan (dipakai build_tahap1.py dan tahap berikutnya).
#
# Kesepakatan: satuan meter, titik ditulis dalam sumbu permainan (+Y atas, +X timur, +Z selatan) lalu diubah ke sumbu Blender
# (x, -z, y) saat mesh dibuat; ekspor glTF mengembalikannya. Pivot di lantai. Satu mesh per (simpul, tingkat detail), dan
# tiap bahan di dalamnya menjadi satu primitif, jadi jumlah gambar per benda = jumlah bahannya.
import json
import math
import os

import bpy
import bmesh
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

UP = Vector((0, 1, 0))
V = lambda x, y, z: Vector((x, y, z))


class Mesh:
    """penampung titik, UV dan sisi; setiap sisi mengingat bahannya"""

    def __init__(self): self.v, self.f = [], []

    def quad(self, mat, pts, uv=None):
        b = len(self.v); self.v += pts
        self.f.append((mat, list(range(b, b + len(pts))), uv or [(0, 0)] * len(pts)))

    def grid(self, mat, nu, nv, fn, uv=lambda u, v: (u, v)):
        """permukaan nu × nv petak dari fn(u, v), u dan v 0..1; muka depan = arah (du × dv)"""
        b = len(self.v)
        for j in range(nv + 1):
            for i in range(nu + 1): self.v.append(fn(i / nu, j / nv))
        for j in range(nv):
            for i in range(nu):
                k = b + j * (nu + 1) + i
                c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                self.f.append((mat, [k, k + 1, k + nu + 2, k + nu + 1], [uv(p / nu, q / nv) for p, q in c]))

    def box(self, mat, fr, u0, u1, v0, v1, d0, d1, uv, edge=None, back=False):
        """kotak pada bingkai sisi `fr`(u, v, d): muka depan memakai kotak UV `uv`, sisi-sisinya kotak UV `edge` (titik tengahnya)"""
        P = fr
        x0, y0, x1, y1 = uv; e = edge or uv; m = ((e[0] + e[2]) / 2, (e[1] + e[3]) / 2)
        self.quad(mat, [P(u0, v0, d1), P(u1, v0, d1), P(u1, v1, d1), P(u0, v1, d1)], [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        for a, b_ in (((u0, v0), (u1, v0)), ((u1, v0), (u1, v1)), ((u1, v1), (u0, v1)), ((u0, v1), (u0, v0))):
            self.quad(mat, [P(*a, d0), P(*b_, d0), P(*b_, d1), P(*a, d1)], [m] * 4)
        if back: self.quad(mat, [P(u1, v0, d0), P(u0, v0, d0), P(u0, v1, d0), P(u1, v1, d0)], [m] * 4)

    def lathe(self, mat, prof, n, at, uv, axis=UP, ref=Vector((1, 0, 0)), sy=1.0, turn=0.0):
        """benda putar: prof = [(jari-jari, jarak sepanjang sumbu)] dari bawah ke atas; ref = arah sudut 0; sy = pemipihan arah kedua"""
        o = axis.cross(ref)          # ref → o → axis tangan kanan terbalik: keliling searah supaya muka menghadap keluar
        L = len(prof) - 1; x0, y0, x1, y1 = uv
        def fn(u, v):
            r, h = prof[round(v * L)]; t = -u * 2 * math.pi + turn
            return at + ref * (math.cos(t) * r) + o * (-math.sin(t) * r * sy) * -1 + axis * h
        # du × dv harus menghadap keluar
        self.grid(mat, n, L, lambda u, v: fn(1 - u, v), lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v))


def side_frame(n, off):
    """bingkai sisi tegak bernormal n sejauh off dari pusat: u ke kanan (dilihat dari luar), v ke atas, d ke luar"""
    r = UP.cross(n)
    return lambda u, v, d: n * (off + d) + r * u + UP * v


def world_frame(at=Vector((0, 0, 0)), yaw=0.0):
    """bingkai mendatar: u = +x, v = -z, d = ke atas (untuk kotak di lantai)"""
    c, s = math.cos(yaw), math.sin(yaw)
    return lambda u, v, d: at + Vector((u * c - v * s, d, -(u * s + v * c)))


def baca_rhino(path, lod, uv, bahan=lambda q: q['b'], cermin_z=True, pakai=lambda q: True, sisi=None):
    """modul dari tools/rhino/out/interior_<modul>.json: seperempat modul berupa kisi titik permukaan NURBS, dicerminkan ke empat arah (atau hanya
    kiri-kanan bila cermin_z False; `sisi` = daftar (±1, ±1) sendiri, misalnya ((1, 1),) untuk bagian utuh); uv(nama) memberi kotak atlas, bahan(permukaan) nama bahannya, pakai(permukaan) menyaring permukaan yang diambil"""
    J = json.load(open(path, encoding='utf8')); m = Mesh(); ONE = (0, 0, 1, 1)
    for q in filter(pakai, J['lod'][lod]):
        nu, nv = len(q['us']), len(q['vs']); P = [V(*(c / 1e4 for c in q['p'][i:i + 3])) for i in range(0, len(q['p']), 3)]; K = q.get('k'); R = uv(q['uv']) if q['uv'] else ONE
        for sx, sz in sisi or (((1, 1), (-1, 1), (1, -1), (-1, -1)) if cermin_z else ((1, 1), (-1, 1))):
            T = [V(c.x * sx, c.y, c.z * sz) for c in P]
            def st(i, j):
                c = T[j * nu + i]; mode = q.get('m', 'p')
                if mode == 'lipat' or mode == 'xy' and K[0] > 0: c = P[j * nu + i]      # proyeksi ikut dicerminkan bersama modulnya; juga untuk bidang yang seluruhnya di satu sisi (pintu samping)
                if mode == 'xy': a, b = (c.x - K[0]) / (K[1] - K[0]), (c.y - K[2]) / (K[3] - K[2])
                elif mode == 'yx': a, b = (c.y - K[2]) / (K[3] - K[2]), (c.x - K[0]) / (K[1] - K[0])      # gambar yang digambar rebah di atlas
                elif mode == 'yz': a, b = (c.y - K[2]) / (K[3] - K[2]), (c.z - K[0]) / (K[1] - K[0])      # sama, untuk dinding yang tegak lurus x
                elif mode in ('xz', 'lipat'): a, b = (c.x - K[0]) / (K[1] - K[0]), (c.z - K[2]) / (K[3] - K[2])
                elif mode == 'zy': a, b = (c.z - K[0]) / (K[1] - K[0]), (c.y - K[2]) / (K[3] - K[2])
                elif mode == 'uv': a, b = q['us'][i], q['vs'][j]
                elif mode == 'xv': a, b = (c.x - K[0]) / (K[1] - K[0]), q['vs'][j]
                elif mode == 'us': a, b = .5 + sx * (1 - q['us'][i]) / 2, q['vs'][j]
                else: return (R[0] + R[2]) / 2, (R[1] + R[3]) / 2
                return R[0] + min(1, max(0, a)) * (R[2] - R[0]), R[1] + min(1, max(0, b)) * (R[3] - R[1])
            F = [[(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)] for j in range(nv - 1) for i in range(nu - 1)]; Nn = V(0, 0, 0); cen = V(0, 0, 0)
            for f in F:
                a, b, c, d = (T[j * nu + i] for i, j in f); Nn += (c - a).cross(d - b); cen += (a + b + c + d) / 4
            if q['a'][0] == 'r': A2 = cen / max(1, len(F)) - V(q['a'][1] * sx, 0, q['a'][2] * sz); A2.y = 0     # benda putar: muka menghadap menjauhi sumbunya
            else: A2 = V(q['a'][0] * sx, q['a'][1], q['a'][2] * sz)
            for f in F: g = f if Nn.dot(A2) > 0 else f[::-1]; m.quad(bahan(q), [T[j * nu + i].copy() for i, j in g], [st(i, j) for i, j in g])
    return m


def permukaan_nurbs(P, ru=2, rv=2, ou=4, ov=4):
    """permukaan NURBS Blender dari kisi titik kendali P[baris][kolom] (Vector, ujungnya dilewati), lalu diubah menjadi kisi titik mesh; ru dan rv = ruas
    per titik kendali. Hasilnya daftar baris berisi titik"""
    nu, nv = len(P[0]), len(P); c = bpy.data.curves.new('nurbs', 'SURFACE'); c.dimensions = '3D'; o = bpy.data.objects.new('nurbs', c); bpy.context.scene.collection.objects.link(o)
    for r in P:
        s = c.splines.new('NURBS'); s.points.add(nu - 1)
        for p, q in zip(s.points, r): p.co = (*q, 1); p.select = True
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.curve.select_all(action='SELECT'); bpy.ops.curve.make_segment(); bpy.ops.object.mode_set(mode='OBJECT')
    s, = c.splines; tukar = (s.point_count_u, s.point_count_v) != (nu, nv); a, b = (nv, nu) if tukar else (nu, nv); s.order_u, s.order_v = min(ov if tukar else ou, a), min(ou if tukar else ov, b); s.use_endpoint_u = s.use_endpoint_v = True
    s.resolution_u, s.resolution_v = (rv, ru) if tukar else (ru, rv); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    T = [v.co.copy() for v in me.vertices]; w = max(b for e in me.edges for a, b in (sorted(e.vertices),) if a == 0); bpy.data.objects.remove(o); bpy.data.curves.remove(c); bpy.data.meshes.remove(me)
    # Blender menulis titiknya baris demi baris; panjang barisnya = tetangga titik 0 selain titik 1
    B = [T[i:i + w] for i in range(0, len(T), w)]; sudut = (P[0][0], P[0][-1], P[-1][0], P[-1][-1])
    # arah baris dan kolomnya disamakan dengan P menurut keempat sudutnya
    calon = [k[::a] for k in (B, [list(q) for q in zip(*B)]) for a in (1, -1)]; calon += [[q[::-1] for q in k] for k in calon]
    return min(calon, key=lambda k: sum((a - b).length for a, b in zip((k[0][0], k[0][-1], k[-1][0], k[-1][-1]), sudut)) + (0 if (len(k), len(k[0])) == (nv * rv, nu * ru) else 1))


def tempel(m, mat, B, uv, luar):
    """kisi titik B (dari permukaan_nurbs) menjadi sisi mesh; uv(u, v) 0..1 memberi titik atlas; luar(p) = arah hadap di titik p"""
    nv, nu = len(B), len(B[0]); n = sum(((B[j + 1][i + 1] - B[j][i]).cross(B[j + 1][i] - B[j][i + 1]).dot(luar(B[j][i])) for j in range(nv - 1) for i in range(nu - 1)))
    for j in range(nv - 1):
        for i in range(nu - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; q = q if n > 0 else q[::-1]; m.quad(mat, [B[b][a].copy() for a, b in q], [uv(a / (nu - 1), b / (nv - 1)) for a, b in q])


def to_object(name, m, mats, sharp=38):
    names = list(dict.fromkeys(f[0] for f in m.f))
    me = bpy.data.meshes.new(name)
    me.from_pydata([(p.x, -p.z, p.y) for p in m.v], [], [f[1] for f in m.f])
    lay = me.uv_layers.new(name='UVMap')
    k = 0
    for poly, f in zip(me.polygons, m.f):
        poly.material_index = names.index(f[0]); poly.use_smooth = True
        for q in f[2]: lay.data[k].uv = q; k += 1
    for n in names: me.materials.append(mats[n])
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    me.set_sharp_from_angle(angle=math.radians(sharp))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob


# ---------------------------------------------------------------- tekstur
class Atlas:
    """tiga gambar sekaligus: warna, tinggi (jadi peta normal), dan kasar/logam. Digambar 2× lalu dikecilkan."""
    S = 2

    def __init__(self, size, tinggi=None):
        self.n = size; self.nh = tinggi or size; w = size * self.S; t = self.nh * self.S
        self.c = Image.new('RGB', (w, t), (12, 11, 11)); self.h = Image.new('L', (w, t), 90)
        self.r = Image.new('L', (w, t), 190); self.m = Image.new('L', (w, t), 0)
        self.d = [ImageDraw.Draw(i) for i in (self.c, self.h, self.r, self.m)]
        self.at = {}

    def region(self, name, x, y, w, h):
        self.at[name] = (x, y, w, h); return name

    def uv(self, name, pad=1.5):
        x, y, w, h = self.at[name]; n, t = self.n, self.nh
        return ((x + pad) / n, 1 - (y + h - pad) / t, (x + w - pad) / n, 1 - (y + pad) / t)

    def pen(self, name):
        x, y, w, h = self.at[name]; S = self.S
        return lambda p: [((x + a * w) * S, (y + b * h) * S) for a, b in p]

    def poly(self, pts, col, hgt, rough, metal):
        for d, c in zip(self.d, (col, hgt, rough, metal)): d.polygon(pts, fill=c)

    def line(self, pts, w, col, hgt, rough, metal):
        for d, c in zip(self.d, (col, hgt, rough, metal)): d.line(pts, fill=c, width=max(1, round(w * self.S)), joint='curve')

    def text(self, xy, s, px, col):
        f = ImageFont.load_default(size=px * self.S)
        self.d[0].text((xy[0] * self.S, xy[1] * self.S), s, font=f, fill=col, anchor='mm')

    def bake(self, out, stem, strength=2.0, grain=0.0):
        dn = lambda i: i.resize((self.n, self.nh), Image.LANCZOS)
        h = np.asarray(dn(self.h), float) / 255
        if grain: h = h + np.random.default_rng(7).normal(0, grain, h.shape)
        return save_set(out, stem, np.asarray(dn(self.c)), h, np.asarray(dn(self.r)), np.asarray(dn(self.m)), strength, wrap=False)


class Petak(Atlas):
    """atlas yang tiap petaknya digambar di lembarnya sendiri, jadi goresan yang melewati tepi tidak meluber ke petak lain; tepinya dilebihkan 2 titik"""
    P = 2
    def region(self, name, x, y, w, h):
        super().region(name, x, y, w, h); q = ((w + 2 * self.P) * self.S, (h + 2 * self.P) * self.S); L = [Image.new(i.mode, q, c) for i, c in zip((self.c, self.h, self.r, self.m), ((12, 11, 11), 90, 190, 0))]
        self.lembar = getattr(self, 'lembar', {}); self.lembar[name] = (L, [ImageDraw.Draw(i) for i in L]); return name
    def buka(self, name): self.d = self.lembar[name][1]
    def pen(self, name): _, _, w, h = self.at[name]; S, P = self.S, self.P; self.buka(name); return lambda p: [((a * w + P) * S, (b * h + P) * S) for a, b in p]
    def bake(self, *a, **k):
        for n, (L, _) in self.lembar.items():
            x, y, _, _ = self.at[n]
            for tuju, i in zip((self.c, self.h, self.r, self.m), L): tuju.paste(i, ((x - self.P) * self.S, (y - self.P) * self.S))
        return super().bake(*a, **k)


def save_set(out, stem, col, h, rough, metal, strength, wrap):
    """simpan warna, normal (OpenGL, +Y ke atas) dan ORM; kembalikan jalurnya"""
    if wrap: gx, gy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0)
    else: gy, gx = np.gradient(h); gx, gy = gx * 2, gy * 2
    n = np.dstack([-gx * strength, gy * strength, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    orm = np.dstack([np.full(h.shape, 255), rough, metal])
    paths = {}
    for k, a in (('warna', col), ('normal', (n * .5 + .5) * 255), ('orm', orm)):
        paths[k] = os.path.join(out, f'{stem}_{k}.png'); Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(paths[k])
    return paths


def noise(n, f, s):
    """derau halus n × n yang menyambung di tepi"""
    yy, xx = np.mgrid[0:n, 0:n] / n; g = np.random.default_rng(s).uniform(0, 1, (f, f)); a, b = xx * f, yy * f; i, j = np.floor(a).astype(int), np.floor(b).astype(int); p, q = a - i, b - j
    p, q = p * p * (3 - 2 * p), q * q * (3 - 2 * q); G = lambda y, x: g[y % f, x % f]
    return (G(j, i) * (1 - p) + G(j, i + 1) * p) * (1 - q) + (G(j + 1, i) * (1 - p) + G(j + 1, i + 1) * p) * q


def pbr(name, tex=None, color=(1, 1, 1), rough=.5, metal=0.0, alpha=1.0, emit=None, extras=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    m.use_backface_culling = alpha == 1
    if alpha < 1: b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1
    if tex:
        def img(k, data):
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex[k], check_existing=True)
            if data: t.image.colorspace_settings.name = 'Non-Color'
            return t.outputs['Color']
        nt.links.new(img('warna', False), b.inputs['Base Color'])
        s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(img('orm', True), s.inputs[0])
        nt.links.new(s.outputs['Green'], b.inputs['Roughness']); nt.links.new(s.outputs['Blue'], b.inputs['Metallic'])
        k = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(img('normal', True), k.inputs['Color']); nt.links.new(k.outputs[0], b.inputs['Normal'])
    for k, v in (extras or {}).items(): m[k] = v
    return m


def tris(ob): return sum(len(p.vertices) - 2 for p in ob.data.polygons)


def export(path, objs, **lain):
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='WEBP',
                              export_extras=True, export_animations=False, export_cameras=False, export_lights=False, **{'export_image_quality': 88, **lain})

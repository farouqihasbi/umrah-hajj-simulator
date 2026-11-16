# Pembuat karakter gaya mainan balok (minifigure) untuk Umrah & Hajj Simulator. Blender 5.x tanpa antarmuka:
#   blender --background --factory-startup --python build_minifig.py -- <folder_keluaran> [preview]
# <folder_keluaran> sebaiknya jalur lengkap: dengan jalur relatif, gambar pratinjau tersimpan di akar drive.
# Semua bentuk, rangka dan animasi dibuat oleh skrip ini; tidak memakai aset pihak ketiga.
# Kepala berbentuk bola polos (tanpa wajah). Simpul wajah lama (brows, lashes, beard, moustache, glasses) sudah dihapus.
# Hasil: minifig.glb berisi satu badan dan semua busana/aksesori sebagai simpul yang bisa ditampilkan atau disembunyikan.
# Ihram pria V3: izar berlipat dengan gulungan pinggang, rida' dan rida' idtiba' dengan tudung bahu, lipatan dan ujung kain, serta `sandal`.
# Hijab enam model: `hijab_short` (instan pendek), `hijab` (sedang), `hijab_long` (khimar panjang), `hijab_square` (segi empat), `hijab_travel` (travel ringkas), `hijab_waist` (panjang sampai pinggang).
# Aksesori: `idcard`, `bag` (selempang), `backpack` (ransel; `backpack_out` di luar kain hijab), `handbag`, `shopbag` dan `docs` (paspor dan tiket) di tangan kiri, `flag` dan `cup` (gelas) di tangan kanan.
# Rambut pria tiga model: `hair` (ikal), `hair_short` (pendek rapi), `hair_medium` (sedang); botak = tanpa simpul rambut.
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
PREVIEW = len(argv) > 1
S, C, TAU, PI = math.sin, math.cos, math.tau, math.pi

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene

# ---------------------------------------------------------------- ukuran (meter; menghadap -Y; kiri karakter = +X)
LEG_H, HIP_Z, WAIST, TOP = 0.52, 0.52, 0.66, 1.14      # pangkal kaki, pinggang, puncak badan
TW0, TD0, TW1, TD1 = 0.50, 0.26, 0.40, 0.24            # lebar/tebal badan di pinggang dan di bahu
HEAD_R, HEAD_Z0, HEAD_Z1 = 0.18, 1.17, 1.50
SHX, SHZ = 0.245, 1.06                                 # sumbu bahu
HEIGHT = 1.56                                          # tinggi sampai puncak rambut


def tw(z):
    t = (z - WAIST) / (TOP - WAIST)
    return TW0 + (TW1 - TW0) * t, TD0 + (TD1 - TD0) * t


# ---------------------------------------------------------------- bahan (nama dipakai permainan untuk mewarnai ulang)
def mat(name, color, rough=0.38, double=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0
    m.use_backface_culling = not double
    return m


def hexc(h):
    h = h.lstrip('#')
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


M = {n: mat(n, hexc(c), r, d) for n, c, r, d in [
    ('skin', '#f2c230', 0.36, False), ('face', '#17130f', 0.4, True), ('glint', '#ffffff', 0.3, True),
    ('hair', '#17130f', 0.32, True), ('hijab', '#f4f1e8', 0.5, True),
    ('sandal', '#6b4a2a', 0.6, True),
    ('torso', '#f5f3ec', 0.42, False), ('armU_L', '#f5f3ec', 0.42, False), ('armU_R', '#f5f3ec', 0.42, False), ('armLo', '#f5f3ec', 0.42, False),
    ('hip', '#f5f3ec', 0.42, False), ('leg', '#f5f3ec', 0.42, False), ('foot', '#f2c230', 0.4, False),
    ('cloth', '#f5f3ec', 0.55, True), ('vest', '#1f3560', 0.5, True), ('flag', '#1f49a8', 0.5, True),
    ('acc', '#2b2a28', 0.5, True), ('card', '#eef1f5', 0.4, True), ('lanyard', '#2a5db0', 0.5, True),
    ('pack', '#3f5a72', 0.55, True), ('shop', '#d4a646', 0.6, True), ('paper', '#2e5b3a', 0.5, True),
]}

NODES = {}  # nama simpul -> daftar objek penyusunnya


def emit(node, bm, m, bone, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    for f in bm.faces:
        f.smooth = smooth
    if smooth:
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(36):
                e.smooth = False
    me = bpy.data.meshes.new(node); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(node, me); sc.collection.objects.link(o)
    me.materials.append(M[m])
    g = o.vertex_groups.new(name=bone); g.add(range(len(me.vertices)), 1.0, 'REPLACE')
    NODES.setdefault(node, []).append(o)


# ---------------------------------------------------------------- bentuk dasar
def bevel(bm, b, seg=2):
    if b > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, offset_type='OFFSET', segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    return bm


def prism(z0, z1, bot, top, bev=0.015, yb=0.0, yt=0.0, seg=2):
    """balok meruncing: bot/top = (lebar, tebal)"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        up = v.co.z > 0; w, d = top if up else bot
        v.co = Vector((v.co.x * w, v.co.y * d + (yt if up else yb), z1 if up else z0))
    return bevel(bm, bev, seg)


def box(c, s, bev=0.0, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    mtx = Matrix.Translation(Vector(c)) @ (Euler(rot).to_matrix().to_4x4() if rot else Matrix.Identity(4)) @ Matrix.Diagonal((*s, 1))
    bmesh.ops.transform(bm, matrix=mtx, verts=bm.verts)
    return bevel(bm, bev)


def rod(p0, p1, r, seg=18, r1=None):
    bm = bmesh.new(); d = Vector(p1) - Vector(p0)
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r1 is None else r1, depth=d.length)
    mtx = Matrix.Translation((Vector(p0) + Vector(p1)) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=mtx, verts=bm.verts)
    return bm


def ball(c, r, s=(1, 1, 1), u=16, v=10):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(c)) @ Matrix.Diagonal((*s, 1)), verts=bm.verts)
    return bm


def P(phi, z, r):
    """titik di permukaan silinder kepala; phi = 0 tepat di depan wajah"""
    return Vector((r * S(phi), -r * C(phi), z))


def ribbon(pts, w, r=HEAD_R + 0.004):
    bm = bmesh.new(); rows = [(bm.verts.new(P(p, z - w / 2, r)), bm.verts.new(P(p, z + w / 2, r))) for p, z in pts]
    for (a, b), (c, d) in zip(rows, rows[1:]):
        bm.faces.new((a, c, d, b))
    return bm


def patch(phi0, z0, a, b, r=HEAD_R + 0.004, n=16):
    """lonjong tercetak di wajah: a = setengah lebar (radian), b = setengah tinggi (m)"""
    bm = bmesh.new(); ctr = bm.verts.new(P(phi0, z0, r))
    ring = [bm.verts.new(P(phi0 + a * C(TAU * i / n), z0 + b * S(TAU * i / n), r)) for i in range(n)]
    for i in range(n):
        bm.faces.new((ctr, ring[i], ring[(i + 1) % n]))
    return bm


def clip_ring(c, r_out, r_in, t, gap=70, n=18):
    """capit tangan: cincin terbuka, sumbu sejajar Y, bukaan menghadap bawah"""
    bm = bmesh.new(); a0, a1 = math.radians(-90 + gap / 2), math.radians(270 - gap / 2); c = Vector(c)
    q = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        q.append([bm.verts.new(c + Vector((r * C(a), y, r * S(a)))) for r in (r_in, r_out) for y in (-t / 2, t / 2)])
    for A, B in zip(q, q[1:]):
        for i, j in ((0, 1), (1, 3), (3, 2), (2, 0)):
            bm.faces.new((A[i], A[j], B[j], B[i]))
    bm.faces.new((q[0][0], q[0][1], q[0][3], q[0][2])); bm.faces.new((q[-1][0], q[-1][2], q[-1][3], q[-1][1]))
    return bm


def shell(z0, z1, grow, bev=0.02):
    """selubung mengikuti bentuk badan, lebih besar `grow` di tiap sisi"""
    (w0, d0), (w1, d1) = tw(z0), tw(z1)
    return prism(z0, z1 + grow, (w0 + 2 * grow, d0 + 2 * grow), (w1 + 2 * grow, d1 + 2 * grow), bev)


def keep(bm, co, no):
    """buang bagian di sisi positif bidang"""
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector(co), plane_no=Vector(no), clear_outer=True)
    return bm


# ---------------------------------------------------------------- badan (selalu tampil)
# kepala bulat (bola), polos tanpa wajah: tidak ada mata, mulut, alis, janggut, kumis, atau kacamata di model ini
HC = (HEAD_Z0 + HEAD_Z1) / 2 + 0.008      # tinggi pusat kepala
HRAD = 0.186                               # jari-jari kepala
emit('body', ball((0, 0, HC), HRAD, (1, 1, 1), 32, 20), 'skin', 'head')
emit('body', rod((0, 0, TOP - 0.01), (0, 0, HC - HRAD + 0.05), 0.1, 18), 'skin', 'head')

# badan, pinggul
emit('body', prism(WAIST, TOP, (TW0, TD0), (TW1, TD1), 0.016), 'torso', 'torso', False)
emit('body', box((0, 0, 0.6), (0.5, 0.2, 0.14), 0.012), 'hip', 'hips', False)
# lengan (bahu, lengan atas, lengan bawah) dan tangan capit
for s, n in ((1, 'L'), (-1, 'R')):
    sh, el, wr = Vector((s * 0.275, 0, 1.055)), Vector((s * 0.33, -0.012, 0.86)), Vector((s * 0.335, -0.075, 0.7))
    emit('body', ball(sh, 0.078), 'armU_' + n, 'arm_' + n)
    emit('body', rod(sh, el, 0.07), 'armU_' + n, 'arm_' + n)
    emit('body', ball(el, 0.07), 'armU_' + n, 'arm_' + n)
    emit('body', rod(el, wr, 0.07, 18, 0.062), 'armLo', 'arm_' + n)
    emit('body', rod(wr, wr + Vector((0, -0.008, -0.035)), 0.045), 'skin', 'arm_' + n)
    emit('body', clip_ring(wr + Vector((0, -0.012, -0.085)), 0.072, 0.042, 0.088), 'skin', 'arm_' + n)
    # kaki: balok dengan engsel bulat di atas dan telapak yang menonjol ke depan
    x = s * 0.128
    emit('body', box((x, 0, 0.32), (0.235, 0.26, 0.4), 0.012), 'leg', 'leg_' + n, False)
    emit('body', rod((x - 0.1175, 0, HIP_Z), (x + 0.1175, 0, HIP_Z), 0.13, 20), 'leg', 'leg_' + n)
    emit('body', box((x, -0.03, 0.06), (0.235, 0.32, 0.12), 0.012), 'foot', 'leg_' + n, False)

# ---------------------------------------------------------------- rambut dan hijab
def cap(r, front, side, back, seg=(28, 18)):
    """tudung rambut: bola sepusat dengan kepala, dipotong pada ketinggian berbeda di depan, samping, dan belakang"""
    bm = ball((0, 0.003, HC), r, (1, 1.02, 1), *seg)
    for v in [v for v in bm.verts if v.co.z < (front if v.co.y < -0.07 else side if v.co.y < 0.07 else back)]:
        bm.verts.remove(v)
    return bm


def on_head(az, pol, r):
    """titik di permukaan bola sejauh r dari pusat kepala; az = 0 di depan wajah, pol = 0 di ubun-ubun"""
    return (r * S(pol) * S(az), -r * S(pol) * C(az), HC + r * C(pol))


# ikal: tudung tipis dengan gumpalan-gumpalan ikal di ubun-ubun, samping, dan belakang
emit('hair', cap(HRAD + 0.008, HC + 0.105, HC + 0.045, HC - 0.03), 'hair', 'head')
for az, pol, r in [(0, 0.12, 0.07), (-0.6, 0.55, 0.064), (0.0, 0.52, 0.066), (0.6, 0.55, 0.064), (-1.5, 0.62, 0.062), (1.5, 0.62, 0.062),
                   (-2.5, 0.6, 0.064), (2.5, 0.6, 0.064), (3.14, 0.5, 0.068), (-1.1, 0.95, 0.056), (1.1, 0.95, 0.056), (-2.1, 1.05, 0.058), (2.1, 1.05, 0.058), (3.14, 1.1, 0.062)]:
    emit('hair', ball(on_head(az, pol, HRAD + 0.012), r, (1, 1, 0.82), 10, 6), 'hair', 'head')
# pendek rapi: tudung halus dengan jambul rendah di depan
emit('hair_short', cap(HRAD + 0.01, HC + 0.112, HC + 0.062, HC + 0.01), 'hair', 'head')
emit('hair_short', ball(on_head(0.1, 0.62, HRAD + 0.004), 0.07, (1.7, 0.9, 0.55), 14, 8), 'hair', 'head')
# sedang: menutup telinga dan tengkuk, dengan poni menyamping dan volume di atas
emit('hair_medium', cap(HRAD + 0.016, HC + 0.1, HC - 0.04, HC - 0.12), 'hair', 'head')
emit('hair_medium', ball(on_head(-0.15, 0.66, HRAD + 0.006), 0.085, (1.75, 0.9, 0.52), 14, 8), 'hair', 'head')
emit('hair_medium', ball((0.0, 0.015, HC + HRAD + 0.006), 0.12, (1.2, 1.25, 0.34), 14, 8), 'hair', 'head')
# hijab: tudung menyatu dengan kepala, bukaan wajah di depan, dan kain yang jatuh menutup bahu serta dada.
# Tiga model memakai tudung yang sama dan berbeda panjang kainnya:
#   hijab_short = instan pendek (sebatas bahu), hijab = sedang (menutup dada), hijab_long = khimar panjang (sampai pinggul, menyelubungi lengan)
HR, HCY, HCZ, HSZ = 0.212, 0.01, HC + 0.012, 1.04
oval = lambda v: (math.atan2(v.co.x, -(v.co.y - HCY)) / 0.58) ** 2 + ((v.co.z - 1.352) / 0.118) ** 2


def hood():
    bm = ball((0, HCY, HCZ), HR, (1, 1, HSZ), 48, 28)
    for v in [v for v in bm.verts if v.co.y < 0 and oval(v) < 1]:
        bm.verts.remove(v)
    # rapikan tepi bukaan wajah: geser titik tepi tepat ke garis lonjong
    for v in [v for v in bm.verts if v.is_boundary and v.co.y < 0 and oval(v) < 2.2]:
        u, w = math.atan2(v.co.x, -(v.co.y - HCY)) / 0.58, (v.co.z - 1.352) / 0.118
        k = 1 / math.sqrt(u * u + w * w); ph, z = u * k * 0.58, 1.352 + w * k * 0.118
        rh = HR * math.sqrt(max(0.0, 1 - ((z - HCZ) / (HR * HSZ)) ** 2))
        v.co = Vector((rh * S(ph), HCY - rh * C(ph), z))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.014)
    return bm


def drape(levels, tip=0.0, wavy=0.02):
    """kain yang jatuh dari tudung: cincin (z, rx, ry, y0) dari atas ke bawah; tepi bawah bergelombang.
    tip > 0: tepi bawah meruncing ke bawah di depan dan di belakang (hijab segi empat yang dilipat segitiga)"""
    bm = bmesh.new(); n = 28; rings = []
    for k, (z, rx, ry, y0) in enumerate(levels):
        wave = 0.02 * C(TAU * 0 / n) if False else 0
        rings.append([bm.verts.new((rx * S(TAU * i / n), y0 - ry * C(TAU * i / n), z + ((wavy * C(TAU * i / n * 3) - tip * C(TAU * i / n) ** 8) if k == len(levels) - 1 else wave))) for i in range(n)])
    for A, B in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    return bm


for node, levels in (('hijab', [(1.275, 0.2, 0.2, 0.012), (1.16, 0.245, 0.19, 0.0), (1.04, 0.275, 0.19, 0.0), (0.92, 0.285, 0.195, -0.004)]),
                     ('hijab_short', [(1.275, 0.2, 0.2, 0.012), (1.2, 0.228, 0.198, 0.006), (1.13, 0.26, 0.186, 0.0), (1.05, 0.274, 0.168, 0.0)]),
                     ('hijab_long', [(1.275, 0.2, 0.2, 0.012), (1.205, 0.255, 0.195, 0.004), (1.135, 0.378, 0.2, 0.0), (1.02, 0.395, 0.208, 0.0), (0.84, 0.42, 0.22, -0.004), (0.66, 0.43, 0.23, -0.008)])):
    emit(node, hood(), 'hijab', 'head')
    emit(node, drape(levels), 'hijab', 'torso')
# tiga model tambahan: segi empat sederhana (ujung segitiga di dada dan punggung), travel (ringkas, sebatas leher dan bahu, tanpa gelombang),
# dan panjang (sampai pinggang, tidak menyelubungi lengan seperti khimar)
for node, levels, tip, wavy in (('hijab_square', [(1.275, 0.2, 0.2, 0.012), (1.17, 0.245, 0.19, 0.0), (1.07, 0.27, 0.19, 0.0), (1.0, 0.278, 0.192, -0.002)], 0.2, 0.0),
                                ('hijab_travel', [(1.275, 0.2, 0.2, 0.012), (1.215, 0.212, 0.19, 0.006), (1.15, 0.24, 0.175, 0.0)], 0.0, 0.0),
                                ('hijab_waist', [(1.275, 0.2, 0.2, 0.012), (1.16, 0.25, 0.19, 0.0), (1.0, 0.285, 0.195, 0.0), (0.84, 0.295, 0.2, -0.004), (0.74, 0.3, 0.205, -0.006)], 0.0, 0.02)):
    emit(node, hood(), 'hijab', 'head')
    emit(node, drape(levels, tip, wavy), 'hijab', 'torso')

# ---------------------------------------------------------------- alat bantu kain
def ring(z, w, d, n=40, amp=0.0, k=14, ph=0.0, y0=0.0, p=7.0):
    """cincin berpenampang persegi membulat (lebar w, tebal d) dengan gelombang lipatan sedalam `amp` sebanyak `k` lipatan"""
    out = []
    for i in range(n):
        t = TAU * i / n; c, s_ = C(t), S(t); f = 1 + amp * C(k * t + ph)
        out.append(((w / 2) * math.copysign(abs(c) ** (2 / p), c) * f, (d / 2) * math.copysign(abs(s_) ** (2 / p), s_) * f + y0, z))
    return out


def loft(levels, thick=0.0):
    """kain berbentuk tabung dari beberapa cincin (bawah ke atas); `thick` memberi ketebalan kain yang terlihat di tepi"""
    bm = bmesh.new(); R = [[bm.verts.new(q) for q in lv] for lv in levels]
    for A, B in zip(R, R[1:]):
        n = len(A)
        for i in range(n):
            bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    if thick:
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
    return bm


def fold(node, p0, p1, r, bone, m='cloth'):
    """satu lipatan kain: batang tipis berujung bulat yang menonjol dari permukaan"""
    emit(node, rod(p0, p1, r, 6), m, bone)
    for q in (p0, p1):
        emit(node, ball(q, r, (1, 1, 1), 6, 4), m, bone)


# ---------------------------------------------------------------- busana
# izar V3: kain bawah ihram dari mesh tersendiri. Tabung kain berlipat-lipat (lipatan dalam di keliman, menipis ke pinggang),
# tebal kain terlihat di tepi bawah, pita keliman, tepi lilitan menyerong di depan, dan gulungan kain di pinggang dengan selipan.
# Bagian bawah ikut tulang `skirt` (ikut berputar saat duduk); gulungan pinggang ikut pinggul.
emit('izar', loft([ring(0.2, 0.63, 0.44, amp=0.03), ring(0.27, 0.62, 0.42, amp=0.026), ring(0.37, 0.598, 0.385, amp=0.017),
                   ring(0.47, 0.572, 0.335, amp=0.009), ring(0.57, 0.556, 0.318, amp=0.003)], 0.014), 'cloth', 'skirt')
emit('izar', loft([ring(0.2, 0.642, 0.452, amp=0.03), ring(0.224, 0.64, 0.45, amp=0.029)], 0.008), 'cloth', 'skirt')
# tepi lilitan: lembar kain yang menumpuk menyerong dari pinggang kanan ke keliman kiri, dengan tiga lipatan diagonal
emit('izar', box((0.085, -0.208, 0.385), (0.19, 0.016, 0.37), 0.005, (0.1, 0.2, 0)), 'cloth', 'skirt', False)
for dx in (-0.05, 0.0, 0.05):
    fold('izar', (0.15 + dx, -0.2, 0.54), (0.03 + dx, -0.232, 0.25), 0.011, 'skirt')
# lipatan tegak di sisi dan belakang
for x, y in ((-0.2, -0.19), (-0.29, -0.06), (-0.29, 0.07), (0.29, 0.05), (-0.12, 0.185), (0.02, 0.19), (0.16, 0.185)):
    fold('izar', (x * 0.95, y * 0.95, 0.53), (x * 1.04, y * 1.04, 0.24), 0.01, 'skirt')
emit('izar', loft([ring(0.5, 0.55, 0.312, k=22, amp=0.004), ring(0.555, 0.585, 0.345, k=22, amp=0.007), ring(0.61, 0.6, 0.358, k=22, amp=0.008),
                   ring(0.665, 0.585, 0.345, k=22, amp=0.007), ring(0.705, 0.548, 0.308, k=22, amp=0.004)], 0.012), 'cloth', 'hips')
emit('izar', ball((0.13, -0.178, 0.62), 0.05, (1.35, 0.6, 0.85), 12, 8), 'cloth', 'hips')
# gamis/thobe (pria, sampai mata kaki) dan abaya (wanita, sampai lantai dan lebih lebar)
emit('robe_m', prism(0.06, 0.56, (0.6, 0.46), (0.53, 0.295), 0.02), 'cloth', 'skirt')
emit('robe_m', prism(0.5, 0.68, (0.53, 0.295), (0.515, 0.275), 0.012), 'cloth', 'hips')
emit('robe_f', prism(0.0, 0.56, (0.68, 0.46), (0.53, 0.295), 0.022), 'cloth', 'skirt')
emit('robe_f', prism(0.5, 0.68, (0.53, 0.295), (0.515, 0.275), 0.012), 'cloth', 'hips')
# rida' V3: kain atas ihram dari mesh tersendiri. `rida` menutup kedua bahu; `rida_idtiba` diselempangkan dari bahu kiri
# lewat bawah ketiak kanan sehingga bahu kanan terbuka (dipakai pria saat tawaf).
# Tiap ragam punya tudung bahu yang ikut tulang lengan, lipatan diagonal di dada dan punggung, ujung kain yang menjuntai,
# dan tepi bawah bergelombang dengan ketebalan kain yang terlihat.
def shoulder_cap(node, s_):
    bm = ball((s_ * 0.278, 0, 1.06), 0.102, (1.02, 1.05, 0.95), 12, 8)
    for v in [v for v in bm.verts if v.co.z < 1.0 or s_ * v.co.x < 0.2]:
        bm.verts.remove(v)
    emit(node, bm, 'cloth', 'arm_L' if s_ > 0 else 'arm_R')


bm = shell(0.76, TOP, 0.018); keep(bm, (0, 0, 0.86), (0.42, 0, -1))
emit('rida', bm, 'cloth', 'torso')
(w0, d0) = tw(0.8)
emit('rida', loft([ring(0.745, w0 + 0.062, d0 + 0.062, k=18, amp=0.012), ring(0.8, w0 + 0.05, d0 + 0.05, k=18, amp=0.006)], 0.012), 'cloth', 'torso')
for s_ in (-1, 1):
    shoulder_cap('rida', s_)
for i, (x, z) in enumerate([(-0.09, 1.09), (-0.03, 1.02), (0.03, 0.95), (0.09, 0.88)]):
    fold('rida', (x - 0.1, -0.15 - 0.003 * i, z + 0.05), (x + 0.1, -0.152 - 0.003 * i, z - 0.06), 0.011, 'torso')
    fold('rida', (-x + 0.1, 0.15, z + 0.05), (-x - 0.1, 0.152, z - 0.06), 0.011, 'torso')
# ujung kain: satu menjuntai di depan dari bahu kiri, satu di punggung
emit('rida', box((0.15, -0.166, 0.9), (0.15, 0.016, 0.34), 0.006, (0.03, 0.1, 0)), 'cloth', 'torso', False)
emit('rida', box((0.15, 0.164, 0.93), (0.17, 0.016, 0.38), 0.006, (-0.03, -0.06, 0)), 'cloth', 'torso', False)
d = Vector((0.4, 0, 0.44)).normalized(); nrm = Vector((-d.z, 0, d.x))
bm = shell(0.69, TOP, 0.018); c0 = Vector((-0.045, 0, 0.93))
keep(bm, c0 + nrm * 0.125, nrm); keep(bm, c0 - nrm * 0.125, -nrm)
emit('rida_idtiba', bm, 'cloth', 'torso')
shoulder_cap('rida_idtiba', 1)
ang = -math.atan2(d.z, d.x)
for k in (-0.075, -0.025, 0.025, 0.075):
    q = Vector((c0.x + nrm.x * k, 0, c0.z + nrm.z * k))
    fold('rida_idtiba', (q.x - d.x * 0.17, -0.15, q.z - d.z * 0.17), (q.x + d.x * 0.17, -0.152, q.z + d.z * 0.17), 0.011, 'torso')
    fold('rida_idtiba', (q.x - d.x * 0.17, 0.15, q.z - d.z * 0.17), (q.x + d.x * 0.17, 0.152, q.z + d.z * 0.17), 0.011, 'torso')
# ujung kain menjuntai di punggung dari bahu kiri, dan ujung yang terselip di depan
emit('rida_idtiba', box((0.16, 0.166, 0.9), (0.17, 0.016, 0.42), 0.006, (-0.03, -0.05, 0)), 'cloth', 'torso', False)
emit('rida_idtiba', box((0.17, -0.166, 0.98), (0.13, 0.016, 0.26), 0.006, (0.03, 0.08, 0)), 'cloth', 'torso', False)
# sandal ihram: sol tipis yang sedikit lebih lebar dari telapak, satu tali melintang dan dua tali jepit; punggung kaki tetap terbuka
for s_, nm in ((1, 'L'), (-1, 'R')):
    x = s_ * 0.128
    emit('sandal', box((x, -0.03, 0.014), (0.258, 0.345, 0.028), 0.006), 'sandal', 'leg_' + nm, False)
    emit('sandal', box((x, -0.075, 0.127), (0.25, 0.034, 0.016), 0.004), 'sandal', 'leg_' + nm, False)
    for q in (-1, 1):
        emit('sandal', box((x + q * 0.045, -0.135, 0.127), (0.022, 0.13, 0.014), 0.003, (0, 0, q * 0.62)), 'sandal', 'leg_' + nm, False)
# rompi petugas dengan belahan depan dan dua saku
bm = shell(0.7, TOP, 0.02)
for x, sgn in ((0.032, 1), (-0.032, -1)):
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector((x, 0, 0)), plane_no=Vector((sgn, 0, 0)))
bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.calc_center_median().x) < 0.03 and f.calc_center_median().y < -0.08 and abs(f.normal.y) > 0.5], context='FACES')
emit('vest', bm, 'vest', 'torso')
for s in (-1, 1):
    emit('vest', box((s * 0.13, -0.156, 0.82), (0.13, 0.014, 0.1), 0.004), 'vest', 'torso', False)
# kartu identitas dengan tali, tas selempang, bendera rombongan (digenggam tangan kanan)
emit('idcard', box((0.0, -0.162, 0.9), (0.092, 0.01, 0.125), 0.003), 'card', 'torso', False)
emit('idcard', box((0.0, -0.168, 0.915), (0.05, 0.004, 0.05), 0.0), 'lanyard', 'torso', False)
for s in (-1, 1):
    emit('idcard', box((s * 0.05, -0.155, 1.05), (0.016, 0.006, 0.22), 0.0, (0, -s * 0.44, 0)), 'lanyard', 'torso', False)
d2 = Vector((-0.4, 0, 0.44)).normalized(); n2 = Vector((-d2.z, 0, d2.x)); bm = shell(0.69, TOP, 0.026); c2 = Vector((0.03, 0, 0.92))
keep(bm, c2 + n2 * 0.028, n2); keep(bm, c2 - n2 * 0.028, -n2)
emit('bag', bm, 'acc', 'torso')
emit('bag', box((0.175, -0.175, 0.66), (0.17, 0.075, 0.135), 0.012), 'acc', 'torso', False)
hx, hz = -0.335, 0.615
emit('flag', rod((hx, 0.12, hz), (hx, -1.0, hz), 0.017, 10), 'acc', 'arm_R')
emit('flag', ball((hx, -1.0, hz), 0.03, (1, 1, 1), 10, 6), 'acc', 'arm_R')
emit('flag', box((hx - 0.2, -0.82, hz), (0.4, 0.3, 0.008), 0.0), 'flag', 'arm_R', False)
# gelas di tangan kanan (klip Drink): sumbunya searah capit tangan, jadi tegak ketika lengan terangkat ke depan
emit('cup', rod((hx, -0.03, hz), (hx, -0.18, hz), 0.04, 12, 0.052), 'card', 'arm_R')

# ransel di punggung (ikut badan): badan tas, saku depan, tutup atas, dan dua tali bahu yang melingkar ke dada.
# Dua simpul: `backpack` menempel di punggung (pria, dan hijab travel yang berakhir di atas tas), `backpack_out` untuk hijab
# yang kainnya jatuh di punggung. Kain khimar di punggung berada di y 0,20–0,22, tepat di tengah badan tas biasa (y 0,14–0,29),
# sehingga tas tampak separuh tertelan kain. `backpack_out` digeser ke belakang sampai seluruh badan tas berada di luar kain;
# bantalan punggungnya masuk ke balik kain supaya tidak ada celah pada hijab yang lebih tipis, dan talinya tetap di bawah kain.
PACK_OUT = 0.092
for node, dy in (('backpack', 0.0), ('backpack_out', PACK_OUT)):
    emit(node, box((0.0, 0.215 + dy, 0.9), (0.34, 0.15, 0.4), 0.03), 'pack', 'torso')
    emit(node, box((0.0, 0.3 + dy, 0.82), (0.25, 0.04, 0.18), 0.012), 'pack', 'torso')
    emit(node, box((0.0, 0.225 + dy, 1.105), (0.3, 0.13, 0.03), 0.012), 'acc', 'torso')
    if dy:
        emit(node, box((0.0, 0.14 + dy - 0.03, 0.9), (0.3, 0.07, 0.34), 0.012), 'acc', 'torso')
    for s in (-1, 1):
        emit(node, box((s * 0.115, -0.137, 0.95), (0.045, 0.012, 0.36), 0.0), 'acc', 'torso', False)
        emit(node, box((s * 0.115, 0.0, 1.148), (0.045, 0.29, 0.012), 0.0), 'acc', 'torso', False)
# barang di tangan kiri (ikut lengan kiri): tas tangan kecil, tas belanja, dan dokumen perjalanan (paspor)
LH = Vector((0.335, -0.087, 0.615))  # pusat capit tangan kiri


def handles(node, z_top, half, m):
    for dy in (-half, half):
        emit(node, rod(LH + Vector((0, 0, -0.02)), (LH.x, LH.y + dy, z_top), 0.008, 8), m, 'arm_L')


emit('handbag', box((LH.x, LH.y, 0.455), (0.08, 0.21, 0.15), 0.02), 'pack', 'arm_L')
emit('handbag', box((LH.x, LH.y, 0.515), (0.086, 0.215, 0.035), 0.01), 'acc', 'arm_L')
handles('handbag', 0.53, 0.07, 'acc')
emit('shopbag', box((LH.x, LH.y, 0.41), (0.1, 0.27, 0.27), 0.006), 'shop', 'arm_L', False)
handles('shopbag', 0.545, 0.085, 'acc')
emit('docs', box((LH.x, LH.y - 0.015, 0.665), (0.016, 0.115, 0.16), 0.003), 'paper', 'arm_L', False)
emit('docs', box((LH.x + 0.01, LH.y - 0.015, 0.69), (0.004, 0.06, 0.06), 0.0), 'card', 'arm_L', False)
emit('docs', box((LH.x - 0.012, LH.y - 0.02, 0.7), (0.006, 0.09, 0.19), 0.0), 'card', 'arm_L', False)

# gabungkan penyusun tiap simpul menjadi satu objek
parts = []
for name, objs in NODES.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    objs[0].name = name; objs[0].data.name = name
    parts.append(objs[0])
part = {o.name: o for o in parts}

# ---------------------------------------------------------------- rangka: hanya sendi yang dimiliki mainan (leher, bahu, pinggul)
ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', ad); sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
J = {'hips': ((0, 0, HIP_Z), (0, 0, WAIST), None), 'torso': ((0, 0, WAIST), (0, 0, TOP), 'hips'), 'head': ((0, 0, TOP), (0, 0, HEAD_Z1), 'torso'),
     'skirt': ((0, 0, HIP_Z), (0, 0, 0.3), 'hips')}
for s, n in ((1, 'L'), (-1, 'R')):
    J['arm_' + n] = ((s * SHX, 0, SHZ), (s * SHX, 0, 0.8), 'torso')
    J['leg_' + n] = ((s * 0.128, 0, HIP_Z), (s * 0.128, 0, 0.1), 'hips')
for name, (h, t, p) in J.items():
    eb = ad.edit_bones.new(name); eb.head = Vector(h); eb.tail = Vector(t)
for name, (h, t, p) in J.items():
    if p:
        ad.edit_bones[name].parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
for o in parts:
    o.parent = rig
    md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig

# ---------------------------------------------------------------- animasi
FPS = 30
sc.render.fps = FPS
rig.animation_data_create()
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
for pb in rig.pose.bones:
    pb.rotation_mode = 'QUATERNION'
last = {}


def pose(frame, over, hips=(0, 0, 0)):
    """over: {tulang: (rx, ry, rz)} rotasi pada sumbu dunia (radian). rx negatif = mengayun ke depan."""
    for pb in rig.pose.bones:
        o = over.get(pb.name, (0, 0, 0))
        Mb = pb.bone.matrix_local.to_3x3()
        q = (Mb.inverted() @ Euler(o, 'XYZ').to_matrix() @ Mb).to_quaternion()
        if pb.name in last and last[pb.name].dot(q) < 0:
            q.negate()
        last[pb.name] = q.copy()
        pb.rotation_quaternion = q
        pb.keyframe_insert('rotation_quaternion', frame=frame)
    hb = rig.pose.bones['hips']
    hb.location = hb.bone.matrix_local.to_3x3().inverted() @ Vector(hips)
    hb.keyframe_insert('location', frame=frame)


ACTIONS = []


def clip(name, frames, fn):
    a = bpy.data.actions.new(name); rig.animation_data.action = a; last.clear()
    for f in range(0, frames + 1, 2):
        o, h = fn(f / frames)
        pose(f + 1, o, h)
    ACTIONS.append((name, a))


def legs(a):
    return {'leg_L': (-a, 0, 0), 'leg_R': (a, 0, 0)}


def gait(t, leg, arm, roll, yaw, bob, lean=0.0, extra=None):
    s = S(TAU * t)
    o = {**legs(leg * s), 'arm_L': (arm * s, 0, 0), 'arm_R': (-arm * s, 0, 0), 'hips': (lean, roll * s, yaw * s), 'head': (0, 0, -yaw * s * 0.6)}
    o.update(extra or {})
    return o, (0, 0, bob * abs(C(TAU * t)))


# langkah kaki bebas (celana) dan langkah untuk yang berkain panjang (akhiran R). Kaki tetap benar-benar melangkah di balik kain
# (ayunan hampir sama dengan bercelana), tanpa goyangan badan ke samping: yang bergerak adalah kaki dan lengan
clip('Walk', 30, lambda t: gait(t, 0.55, 0.5, 0.0, 0.04, 0.014))
clip('WalkR', 30, lambda t: gait(t, 0.42, 0.48, 0.0, 0.04, 0.014))
clip('Jog', 20, lambda t: gait(t, 0.9, 0.95, 0.0, 0.06, 0.04, 0.1))
clip('JogR', 20, lambda t: gait(t, 0.6, 0.9, 0.0, 0.06, 0.04, 0.08))
clip('CarryBag', 30, lambda t: gait(t, 0.5, 0.45, 0.0, 0.04, 0.014, 0, {'arm_R': (0.45, 0, 0)}))
clip('CarryBagR', 30, lambda t: gait(t, 0.42, 0.45, 0.0, 0.04, 0.014, 0, {'arm_R': (0.45, 0, 0)}))
clip('Idle', 120, lambda t: ({'head': (0, 0, 0.1 * S(TAU * t)), 'arm_L': (0.04 * S(TAU * t * 2), 0, 0), 'arm_R': (-0.04 * S(TAU * t * 2), 0, 0), 'hips': (0, 0.012 * S(TAU * t), 0)}, (0, 0, 0)))
clip('Wait', 120, lambda t: ({'head': (0, 0, 0.5 * S(TAU * t)), 'hips': (0, 0.03 * S(TAU * t * 2), 0.08 * S(TAU * t)), 'arm_L': (0.06 * S(TAU * t * 2), 0, 0)}, (0, 0, 0)))
clip('TurnLeft', 30, lambda t: ({'hips': (0, 0, 0.6 * S(PI * t)), 'head': (0, 0, 0.4 * S(PI * t)), **legs(0.15 * S(TAU * t * 2))}, (0, 0, 0.01 * abs(S(TAU * t * 2)))))
clip('TurnRight', 30, lambda t: ({'hips': (0, 0, -0.6 * S(PI * t)), 'head': (0, 0, -0.4 * S(PI * t)), **legs(0.15 * S(TAU * t * 2))}, (0, 0, 0.01 * abs(S(TAU * t * 2)))))
clip('Talk', 90, lambda t: ({'arm_R': (-0.75 - 0.3 * S(TAU * t * 3), 0, 0), 'arm_L': (-0.25 - 0.2 * S(TAU * t * 2 + 1), 0, 0), 'head': (0.05 * S(TAU * t * 3), 0, 0.14 * S(TAU * t))}, (0, 0, 0)))
clip('Point', 60, lambda t: ({'arm_R': (-1.5 - 0.05 * S(TAU * t), 0, 0), 'head': (0, 0, -0.25), 'hips': (0, 0, -0.08)}, (0, 0, 0)))
clip('Wave', 40, lambda t: ({'arm_R': (-2.75 + 0.3 * S(TAU * t * 2), 0, 0), 'hips': (0, 0.05 * S(TAU * t * 2), 0), 'head': (0, 0.04 * S(TAU * t * 2), 0)}, (0, 0, 0)))
clip('RaiseFlag', 60, lambda t: ({'arm_R': (-1.72 + 0.07 * S(TAU * t), 0, 0), 'head': (0, 0, 0.12 * S(TAU * t))}, (0, 0, 0)))
clip('Shopping', 90, lambda t: ({'arm_R': (-1.2 - 0.25 * S(TAU * t * 2), 0, 0), 'head': (0.16 + 0.05 * S(TAU * t * 2), 0, -0.12), 'hips': (0.06, 0, 0)}, (0, 0, 0)))
SIT = {'leg_L': (-PI / 2, 0, 0), 'leg_R': (-PI / 2, 0, 0), 'skirt': (-PI / 2, 0, 0), 'arm_L': (-0.55, 0, 0), 'arm_R': (-0.55, 0, 0)}
clip('Sit', 60, lambda t: ({**SIT, 'head': (0, 0, 0.1 * S(TAU * t))}, (0, 0.06, 0)))
clip('StandUp', 24, lambda t: ({k: tuple(v * (1 - t) for v in r) for k, r in SIT.items()}, (0, 0.06 * (1 - t), 0)))
clip('BoardBus', 30, lambda t: gait(t, 0.5, 0.3, 0.04, 0.04, 0.05, 0.05, {'arm_R': (-0.9, 0, 0)}))
# perjalanan: menarik koper dengan tangan kanan (lengan kanan tertahan ke belakang memegang gagang), turun bus, menekan tombol lift,
# membuka pintu kamar, menyerahkan dokumen saat check-in; Tour Leader: memeriksa manifest dan briefing rombongan
PULL = {'arm_R': (0.5, 0, 0)}
clip('HoldSuitcase', 120, lambda t: ({**PULL, 'head': (0, 0, 0.1 * S(TAU * t)), 'arm_L': (0.04 * S(TAU * t * 2), 0, 0)}, (0, 0, 0)))
clip('PullSuitcase', 30, lambda t: gait(t, 0.5, 0.45, 0.0, 0.03, 0.014, 0.04, PULL))
clip('PullSuitcaseR', 30, lambda t: gait(t, 0.42, 0.45, 0.0, 0.03, 0.014, 0.04, PULL))
clip('ExitBus', 30, lambda t: gait(t, 0.45, 0.2, 0.0, 0.04, 0.05, -0.04, {'arm_L': (-0.9, 0, 0), 'head': (0.2, 0, 0)}))
clip('UseLift', 60, lambda t: ({'arm_R': (-1.3 - 0.14 * max(0, S(TAU * t * 2)), 0, 0), 'head': (0.06, 0, -0.1), 'hips': (0.03, 0, -0.06)}, (0, 0, 0)))
clip('OpenDoor', 40, lambda t: ({'arm_R': (-1.05 + 0.3 * S(TAU * t), 0, 0), 'hips': (0.06 * S(PI * t), 0, -0.12 * S(PI * t)), 'head': (0.08, 0, 0), **legs(0.12 * S(PI * t))}, (0, 0, 0)))
clip('CheckIn', 90, lambda t: ({'arm_L': (-1.0 - 0.18 * S(TAU * t * 2), 0, 0), 'head': (0.08 * S(TAU * t * 2), 0, 0.06 * S(TAU * t)), 'hips': (0.03, 0, 0)}, (0, 0, 0)))
clip('Manifest', 120, lambda t: ({'arm_L': (-0.95, 0, 0), 'arm_R': (-0.8 - 0.2 * S(TAU * t * 4), 0, 0), 'head': (0.3, 0, 0.18 * S(TAU * t))}, (0, 0, 0)))
clip('Brief', 120, lambda t: ({'arm_R': (-1.0 - 0.45 * S(TAU * t * 3), 0, 0), 'arm_L': (-0.6 - 0.4 * S(TAU * t * 3 + 2), 0, 0), 'head': (0, 0, 0.45 * S(TAU * t)), 'hips': (0, 0, 0.15 * S(TAU * t))}, (0, 0, 0)))
# minum (tempat air Zamzam): lengan kanan mengangkat gelas ke depan kepala, kepala sedikit menengadah, lalu turun lagi
def drink(t):
    k = min(1, t / 0.25) if t < 0.7 else max(0, (1 - t) / 0.3)
    k = k * k * (3 - 2 * k)
    return {'arm_R': (-(1.95 + 0.06 * S(TAU * t * 3)) * k, 0, 0), 'head': (-0.22 * k, 0, 0), 'hips': (-0.03 * k, 0, 0)}, (0, 0, 0)


clip('Drink', 96, drink)
# ilustrasi gerakan shalat dengan sendi mainan: membungkuk dari pinggang, duduk dengan kaki terlipat ke belakang
KNEEL = {'leg_L': (PI / 2, 0, 0), 'leg_R': (PI / 2, 0, 0), 'skirt': (PI / 2, 0, 0)}
clip('Ruku', 30, lambda t: ({'torso': (1.35, 0, 0), 'arm_L': (-1.2, 0, 0), 'arm_R': (-1.2, 0, 0), 'head': (-0.3, 0, 0)}, (0, 0, 0)))
clip('Sujud', 30, lambda t: ({**KNEEL, 'torso': (1.88, 0, 0), 'arm_L': (-3.3, 0, 0), 'arm_R': (-3.3, 0, 0), 'head': (-0.4, 0, 0)}, (0, 0.05, -0.36)))
clip('Julus', 30, lambda t: ({**KNEEL, 'arm_L': (-0.4, 0, 0), 'arm_R': (-0.4, 0, 0)}, (0, 0, -0.36)))

rig.animation_data.action = None
for name, a in ACTIONS:
    tr = rig.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, 1, a); st.name = name
    tr.mute = True
bpy.ops.object.mode_set(mode='OBJECT')
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print('BUILT parts', tris, 'total', sum(tris.values()))

# ---------------------------------------------------------------- pratinjau
YELLOW, WHITE, DARK = '#f2c230', '#f5f3ec', '#1c1b19'
LOOKS = {
    'male_ihram': dict(show=['hair', 'brows', 'izar', 'rida', 'sandal'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=WHITE, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'male_idtiba': dict(show=['hair', 'brows', 'izar', 'rida_idtiba', 'sandal'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=YELLOW, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'female': dict(show=['hijab', 'lashes', 'robe_f', 'bag'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE)),
    **{k: dict(show=[k, 'robe_f'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE, hijab='#b9a3a8')) for k in ('hijab_square', 'hijab_travel', 'hijab_waist')},
    **{'pack_' + k: dict(show=[k, 'robe_f', 'backpack' if k == 'hijab_travel' else 'backpack_out'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE, hijab='#b9a3a8')) for k in ('hijab', 'hijab_short', 'hijab_long', 'hijab_square', 'hijab_travel', 'hijab_waist')},
    'pack_ihram': dict(show=['hair', 'izar', 'rida', 'sandal', 'backpack'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=WHITE, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'minum': dict(show=['hair', 'izar', 'rida', 'sandal', 'cup'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=WHITE, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'ransel': dict(show=['hair', 'robe_m', 'backpack', 'docs'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=YELLOW, cloth=WHITE)),
    'tas_tangan': dict(show=['hijab', 'robe_f', 'handbag'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE)),
    'tas_belanja': dict(show=['hijab', 'robe_f', 'shopbag', 'backpack'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE)),
    'tourleader': dict(show=['hair', 'brows', 'vest', 'idcard', 'bag', 'flag'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip='#232a3d', leg='#232a3d', foot=DARK, cloth=WHITE)),
    'mutawwif': dict(show=['hair', 'brows', 'beard', 'moustache', 'robe_m', 'idcard'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=YELLOW, cloth=WHITE)),
    'hair_short': dict(show=['hair_short', 'izar', 'rida'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=WHITE, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'hair_medium': dict(show=['hair_medium', 'izar', 'rida'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=WHITE, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'bald': dict(show=['izar', 'rida'], col=dict(torso=YELLOW, armU_L=WHITE, armU_R=WHITE, armLo=YELLOW, hip=WHITE, leg=YELLOW, foot=YELLOW, cloth=WHITE)),
    'hijab_short': dict(show=['hijab_short', 'robe_f'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE)),
    'hijab_long': dict(show=['hijab_long', 'robe_f'], col=dict(torso=WHITE, armU_L=WHITE, armU_R=WHITE, armLo=WHITE, hip=WHITE, leg=WHITE, foot=DARK, cloth=WHITE)),
    'elder': dict(show=['hair', 'brows', 'beard', 'glasses', 'izar', 'rida'], col=dict(torso='#c98f5e', armU_L=WHITE, armU_R=WHITE, armLo='#c98f5e', hip=WHITE, leg='#c98f5e', foot='#c98f5e', cloth=WHITE, skin='#c98f5e', hair='#cfcfcb')),
}


def dress(kind):
    L = LOOKS[kind]
    for o in parts:
        o.hide_render = o.name != 'body' and o.name not in L['show']
    for k, v in {'skin': YELLOW, 'hair': '#17130f', **L['col']}.items():
        M[k].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*hexc(v), 1)


if PREVIEW:
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in engines else 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 520, 700
    try:
        sc.view_settings.view_transform = 'Standard'
    except Exception:
        pass
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.55, 0.62, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.4; sun.rotation_euler = (0.9, 0.1, 0.5); sc.collection.objects.link(sun)
    fm = bpy.data.meshes.new('floor'); fb = bmesh.new(); bmesh.ops.create_grid(fb, x_segments=1, y_segments=1, size=6); fb.to_mesh(fm); fb.free()
    floor = bpy.data.objects.new('floor', fm); sc.collection.objects.link(floor); fm.materials.append(mat('floor', (0.75, 0.74, 0.7), 0.6))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 55
    shots = [('male_ihram', 'front', 'Idle', 1, 0.35), ('male_ihram', 'back', 'WalkR', 9, 2.7), ('male_idtiba', 'walk', 'WalkR', 9, 0.6), ('female', 'front', 'Idle', 1, 0.35),
             ('female', 'side', 'WalkR', 9, 1.45), ('tourleader', 'flag', 'RaiseFlag', 1, 0.3), ('tourleader', 'walk', 'Walk', 9, 1.1), ('mutawwif', 'point', 'Point', 1, 0.4),
             ('elder', 'sit', 'Sit', 1, 0.9), ('male_ihram', 'ruku', 'Ruku', 1, 1.2), ('male_ihram', 'sujud', 'Sujud', 1, 1.2), ('female', 'julus', 'Julus', 1, 1.0)]
    # `-- <folder> hair` hanya merender pratinjau variasi rambut
    if argv[1] == 'hair':
        shots = [(k, t, 'Idle', 1, a) for k in ('hair_short', 'hair_medium', 'bald') for t, a in (('front', 0.5), ('back', 2.6))]
    # `-- <folder> hijab` hanya merender pratinjau variasi hijab (diam dari depan dan belakang, serta berjalan)
    if argv[1] == 'hijab':
        shots = [(k, t, act, fr, a) for k in ('hijab_short', 'hijab_long') for t, act, fr, a in (('front', 'Idle', 1, 0.5), ('back', 'Idle', 1, 2.6), ('walk', 'WalkR', 9, 0.9))]
    # `-- <folder> head` merender kepala bulat dengan tiap model rambut dan hijab
    if argv[1] == 'head':
        shots = [(k, t, 'Idle', 1, a) for k in ('male_ihram', 'hair_short', 'hair_medium', 'bald', 'female', 'hijab_long') for t, a in (('front', 0.5), ('back', 2.6))]
    # `-- <folder> ihram` merender ihram pria V3: diam, berjalan, idtiba', duduk, rukuk, sujud (untuk memeriksa kain tidak menembus badan)
    if argv[1] == 'ihram':
        shots = [('male_ihram', 'front', 'Idle', 1, 0.45), ('male_ihram', 'back', 'Idle', 1, 2.7), ('male_ihram', 'walk', 'WalkR', 9, 0.9), ('male_idtiba', 'front', 'Idle', 1, 0.45),
                 ('male_idtiba', 'back', 'Idle', 1, 2.7), ('male_idtiba', 'walk', 'WalkR', 9, 0.6), ('male_ihram', 'sit', 'Sit', 1, 0.9), ('male_ihram', 'ruku', 'Ruku', 1, 1.2), ('male_ihram', 'sujud', 'Sujud', 1, 1.2)]
    # `-- <folder> walk` merender beberapa bingkai langkah berkain panjang dari samping (memeriksa kaki melangkah dan seberapa menembus kain)
    if argv[1] == 'walk':
        shots = [(k, f'f{fr}', act, fr, 1.57) for k, act in (('male_ihram', 'WalkR'), ('male_ihram', 'JogR'), ('female', 'WalkR')) for fr in (1, 8)]
    # `-- <folder> hijab2` merender tiga model hijab tambahan
    if argv[1] == 'hijab2':
        shots = [(k, t, 'Idle', 1, a) for k in ('hijab_square', 'hijab_travel', 'hijab_waist') for t, a in (('front', 0.5), ('back', 2.6))]
    # `-- <folder> aksesori` merender ransel, dokumen, tas tangan dan tas belanja
    if argv[1] == 'aksesori':
        shots = [('ransel', 'front', 'Idle', 1, 0.6), ('ransel', 'back', 'Idle', 1, 2.5), ('tas_tangan', 'front', 'Idle', 1, 0.7), ('tas_belanja', 'walk', 'WalkR', 9, 0.9)]
    # `-- <folder> ransel` merender ransel bersama tiap hijab dari samping dan belakang (memeriksa tas tidak tertelan kain)
    if argv[1] == 'ransel':
        shots = [(k, t, act, fr, a) for k in ('pack_hijab_long', 'pack_hijab', 'pack_hijab_waist', 'pack_hijab_square', 'pack_hijab_short', 'pack_hijab_travel', 'pack_ihram') for t, act, fr, a in (('side', 'Idle', 1, 1.57), ('back', 'Idle', 1, 2.6))]
        shots += [('pack_hijab_long', 'walk', 'WalkR', 9, 2.0), ('pack_hijab_long', 'sit', 'Sit', 1, 1.8)]
    # `-- <folder> minum` merender klip minum dengan gelas di tangan kanan
    if argv[1] == 'minum':
        shots = [('minum', 'depan', 'Drink', 49, 0.7), ('minum', 'samping', 'Drink', 49, 1.57), ('minum', 'awal', 'Drink', 13, 1.2)]
    # `-- <folder> perjalanan` merender klip perjalanan dan Tour Leader
    if argv[1] == 'perjalanan':
        shots = [('ransel', 'tarik', 'PullSuitcaseR', 9, 1.2), ('ransel', 'lift', 'UseLift', 9, 1.0), ('ransel', 'pintu', 'OpenDoor', 11, 1.0), ('ransel', 'checkin', 'CheckIn', 9, -1.0),
                 ('tourleader', 'manifest', 'Manifest', 9, -0.6), ('tourleader', 'brief', 'Brief', 11, 0.5), ('ransel', 'turun', 'ExitBus', 9, 1.0)]
    for kind, tag, act, fr, ang in shots:
        dress(kind)
        rig.animation_data.action = bpy.data.actions[act]
        sc.frame_set(fr)
        dist, tz = (4.4, 1.0) if tag == 'flag' else (3.7, 0.8)
        cam.location = (S(ang) * dist, -C(ang) * dist, tz + 0.35)
        cam.rotation_euler = (Vector((0, 0, tz)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = OUT + '\\prev_minifig_' + kind + '_' + tag + '.png'
        bpy.ops.render.render(write_still=True)
    rig.animation_data.action = None
    bpy.data.objects.remove(floor, do_unlink=True)
    for o in parts:
        o.hide_render = False
    dress('male_ihram')
    for o in parts:
        o.hide_render = False

# ---------------------------------------------------------------- ekspor GLB
bpy.ops.object.select_all(action='DESELECT')
for o in [rig, *parts]:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + '\\minifig.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_skins=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True,
                          export_materials='EXPORT', export_cameras=False, export_lights=False)
print('EXPORTED minifig')

# Pembuat karakter manusia berproporsi nyata TANPA WAJAH untuk Umrah & Hajj Simulator.
#   python tools/blender/build_human.py <folder_keluaran> [nama_simpul,nama_simpul]
# Butuh Python 3.13 dengan: pip install bpy scikit-image   (Blender 5.x sebagai modul Python; tanpa antarmuka)
# Hasil: minifig.glb (pemain dan tokoh) dan minifig_crowd.glb (kerumunan, tiga tingkat detail `_lod0..2`, tanpa klip).
# Nama berkas dipertahankan supaya tidak ada jalur aset yang berubah.
#
# Cara kerja: tiap bentuk ditulis sebagai fungsi jarak (SDF) memakai numpy, diubah menjadi permukaan (marching cubes), disederhanakan
# oleh Blender, lalu normalnya diambil dari bentuk asli yang halus. Bayangan lipatan (ambient occlusion) disimpan sebagai warna titik.
# Lipatan, jahitan dan kerut kain ihram serta gamis pria dipanggang ke gambar `lipatan_<simpul>.webp` (bake_folds); anyaman handuk, rajutan kopiah,
# rumbai dan kancing digambar shader permainan (src/game/render/people/fabric.ts).
# Kepala SENGAJA polos: tidak ada mata, alis, hidung, mulut, janggut, kumis, atau kacamata. Jangan ditambahkan.
# Semua bentuk, rangka dan gerakan dibuat skrip ini; tidak memakai aset pihak ketiga.
import bpy, bmesh, math, sys, time
import numpy as np
from mathutils import Vector, Euler, Matrix
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator

OUT = sys.argv[1].rstrip('/')
# argumen kedua: nama bagian yang dibangun saja (pratinjau), atau `kerumunan` untuk hanya membuat model kerumunan
CROWD_ONLY = sys.argv[2:3] == ['kerumunan']
ONLY = set(sys.argv[2].split(',')) if len(sys.argv) > 2 and not CROWD_ONLY else None
S, C, TAU, PI = math.sin, math.cos, math.tau, math.pi
T0 = time.time()

# ---------------------------------------------------------------- ukuran badan (meter; menghadap -Y; kiri karakter = +X)
HIP_Z, WAIST, NECK, TOPZ = 0.90, 1.02, 1.43, 1.68
SH, EL, WR = np.array([.168, .012, 1.345]), np.array([.214, .022, 1.080]), np.array([.232, -.028, .846])
HJ, KN, AN = np.array([.088, 0, .885]), np.array([.096, -.008, .475]), np.array([.098, .022, .085])
HC = np.array([0, -.008, 1.560])     # pusat kepala


def side(p, s): return p * np.array([s, 1, 1])


# ---------------------------------------------------------------- fungsi jarak
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k): return -smin(-a, -b, k)
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def seg(P, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a
    t = np.clip(((P - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1), t


def cap(P, a, b, r0, r1):
    d, t = seg(P, a, b)
    return d - (r0 + (r1 - r0) * t)


def ell(P, c, r):
    q = (P - np.asarray(c, float)) / np.asarray(r, float)
    k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / np.asarray(r, float), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def rbox(P, c, h, r):
    q = np.abs(P - np.asarray(c, float)) - (np.asarray(h, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def noise(P, f, seed=0):
    """derau halus murah: jumlah gelombang sinus berarah acak"""
    r = np.random.default_rng(seed); out = 0
    for _ in range(5):
        d = r.normal(size=3); d /= np.linalg.norm(d)
        out = out + np.sin((P @ d) * f * r.uniform(.7, 1.4) + r.uniform(0, TAU))
    return out / 5


def rdg(u):
    """penampang lipatan kain: punggung lipatan sempit, lembahnya lebar"""
    return (np.sin(u) * .5 + .5) ** 2.4 * 1.5 - .45


CURVE = {}


def prof(z, zs, vs):
    """kurva halus melalui titik-titik ukuran badan (tanpa patahan yang terlihat sebagai garis mendatar di kain)"""
    k = (tuple(map(float, zs)), tuple(map(float, vs)))
    if k not in CURVE:
        t = np.linspace(zs[0], zs[-1], 500); CURVE[k] = (t, PchipInterpolator(zs, vs)(t))
    return np.interp(z, *CURVE[k])


def tube(P, zs, rx, ry, cy, disp=0.0, p=2.0):
    """badan bertampang lonjong yang jari-jarinya berubah menurut ketinggian"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    a, b, c = prof(z, zs, rx), prof(z, zs, ry), prof(z, zs, cy)
    q = (np.abs(x / a) ** p + np.abs((y - c) / b) ** p) ** (1 / p)
    d = (q - 1) * np.minimum(a, b) * .92 - disp
    return np.maximum(d, np.maximum(zs[0] - z, z - zs[-1]))


# ---------------------------------------------------------------- badan
TZ = [.80, .88, .95, 1.02, 1.10, 1.20, 1.30, 1.36, 1.41, 1.46]
TX = [.155, .172, .164, .144, .142, .154, .158, .128, .072, .050]
TY = [.100, .112, .106, .094, .096, .108, .104, .084, .064, .050]
TC = [.012, .014, .008, .000, .000, .002, .006, .012, .014, .012]


def sd_torso(P, g=0.0, disp=0.0):
    return tube(P, [TZ[0] - g] + TZ[1:], np.array(TX) + g, np.array(TY) + g, TC, disp, 2.3)


def sd_arm(P, s, g=0.0, ge=None):
    ge = g if ge is None else ge
    a, b, c = side(SH, s), side(EL, s), side(WR, s)
    d = smin(cap(P, a, b, .054 + g, .040 + ge), cap(P, b, c, .041 + ge, .027 + ge), .03)
    # otot lengan: depan dan belakang lengan atas, lalu pangkal lengan bawah yang lebih tebal daripada pergelangan
    u, v = b - a, c - b
    d = smin(d, cap(P, a + u * .38 + [0, -.012, 0], a + u * .74 + [0, -.011, 0], .040 + g, .034 + g), .016)
    d = smin(d, cap(P, a + u * .26 + [s * .002, .012, 0], a + u * .60 + [s * .002, .010, 0], .040 + g, .034 + g), .016)
    d = smin(d, cap(P, b + v * .10 + [s * .007, .002, 0], b + v * .40 + [s * .003, 0, 0], .039 + ge, .033 + ge), .018)
    return smin(d, ell(P, side(np.array([.160, .012, 1.338]), s), (.060 + g, .062 + g, .062 + g)), .03)


def sd_trap(P, s, g=0.0): return cap(P, (s * .025, .026, 1.418), (s * .150, .016, 1.350), .040 + g, .046 + g)


def sd_leg(P, s, g=0.0):
    a, b, c = side(HJ, s), side(KN, s), side(AN, s)
    d = smin(cap(P, a, b, .088 + g, .054 + g), cap(P, b, c, .054 + g, .036 + g), .04)
    return smin(d, cap(P, b + [0, .018, -.05], b + [0, .022, -.2], .047 + g, .036 + g), .04)   # betis


def sd_foot(P, s, g=0.0):
    x = s * .1
    d = smin(cap(P, (x, .045, .040), (x + s * .012, -.115, .028), .037 + g, .032 + g), ell(P, (x + s * .010, -.13, .026), (.046 + g, .062 + g, .026 + g)), .03)
    d = smin(d, cap(P, side(AN, s), (x, -.01, .055), .036 + g, .034 + g), .03)
    return np.maximum(d, -P[..., 2] + .002)


def sd_head(P):
    """kepala dan leher polos: tengkorak, rahang dan dagu, tanpa fitur wajah"""
    d = ell(P, HC + [0, .010, .022], (.077, .096, .098))
    d = smin(d, ell(P, HC + [0, -.026, -.050], (.058, .062, .072)), .05)
    for s in (-1, 1):
        e = ell(P, HC + [s * .079, .012, -.018], (.012, .020, .032))
        e = smax(e, -ell(P, HC + [s * .092, .006, -.016], (.010, .012, .020)), .006)
        d = smin(d, e, .008)
    d = smin(d, cap(P, (0, .022, 1.38), (0, .014, 1.50), .056, .050), .03)
    return d


FING = [(-.030, .070, .0088), (-.010, .080, .0092), (.011, .076, .0090), (.031, .060, .0080)]


def sd_hand(P, s, soles=True):
    """tangan lima jari yang rileks: telapak menghadap paha, jari sedikit menekuk"""
    w = side(WR, s); d = cap(P, side(EL, s), w, .043, .028)
    def L(f, o, u):   # f = arah depan(-)/belakang, o = ke luar, u = ke bawah
        return w + np.array([s * o, f, -u])
    d = np.maximum(d, P[..., 2] - (WR[2] + .10))
    palm = smin(cap(P, L(-.024, .004, .045), L(-.028, .002, .085), .0165, .0140), cap(P, L(.020, .004, .045), L(.024, .002, .080), .0150, .0125), .018)
    palm = smin(palm, cap(P, L(0, 0, 0), L(-.004, .003, .060), .0235, .0165), .02)
    d = smin(d, palm, .02)
    for f, ln, r in FING:
        f0 = f * .92 - .004
        a = L(f0, .002, .088); b = a + np.array([-s * .006, f * .04 - .002, -ln * .48]); c = b + np.array([-s * .020, -.002, -ln * .46])
        d = smin(d, smin(cap(P, a, b, r + .0006, r), cap(P, b, c, r, r * .82), .004), .006)
    a = L(-.026, -.004, .030); b = L(-.050, -.010, .062); c = L(-.056, -.016, .094)
    return smin(d, smin(cap(P, a, b, .0125, .0105), cap(P, b, c, .0105, .0085), .006), .012)


def sd_trunk(P, g, disp=0.0, zlo=.80):
    """badan atas untuk busana: badan digabung bahu, sebesar g di luar kulit"""
    d = sd_torso(P, g, disp)
    for s in (-1, 1):
        d = smin(d, np.minimum(ell(P, side(np.array([.152, .012, 1.336]), s), (.058 + g, .062 + g, .060 + g)), sd_trap(P, s, g)) - disp, .05)
    return d


# ---------------------------------------------------------------- pembuat permukaan
DENSE = {}


def surf(fn, lo, hi, h):
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
    V = fn(P).astype(np.float32)
    V = np.pad(V, 1, constant_values=1.0)
    v, f, _, _ = marching_cubes(V, 0.0)
    v = lo + (v - 1) * h
    return v, f[:, ::-1]


def grad(fn, p, e=.0025):
    g = np.stack([fn(p + np.eye(3)[i] * e) - fn(p - np.eye(3)[i] * e) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def decimate(v, f, target):
    me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f.tolist()); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.dissolve_degenerate(bm, dist=2e-4, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces); f = range(len(bm.faces)); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    if len(f) > target:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m2 = e.to_mesh()
    m2.calc_loop_triangles()
    vv = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', vv)
    ff = np.empty(len(m2.loop_triangles) * 3, int); m2.loop_triangles.foreach_get('vertices', ff)
    e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    return vv.reshape(-1, 3), ff[np.array([len(set(t)) == 3 for t in ff.reshape(-1, 3).tolist()]).repeat(3)].reshape(-1, 3)


# ---------------------------------------------------------------- bobot tulang
BONES = ['hips', 'torso', 'head', 'arm_L', 'fore_L', 'arm_R', 'fore_R', 'leg_L', 'shin_L', 'foot_L', 'leg_R', 'shin_R', 'foot_R', 'skirt', 'palm_L', 'palm_R', 'jari_L', 'jari_R']
BI = {b: i for i, b in enumerate(BONES)}


def inner(P):
    """permukaan abaya dan kedua lengannya: lapisan tepat di balik hijab"""
    return np.minimum.reduce([q['fn'](P) for q in PARTS['robe_f'][:3]])


def weights_over(p):
    """bobot hijab = bobot kain abaya tepat di bawahnya, jadi kedua lapisan bergerak bersama dan tidak saling menembus.
    Kain depan di muka lengan ikut lengan (terangkat saat lengan maju), kain punggung ikut badan."""
    x, y, z = p.T; body = weights(p, 'kain'); W = body.copy(); dr = PARTS['robe_f'][0]['fn'](p)
    for i, (s, sfx) in enumerate(((1, 'L'), (-1, 'R'))):
        ds = PARTS['robe_f'][1 + i]['fn'](p); arm = weights(p, 'sleeve_' + sfx)
        a, b = BI['arm_' + sfx], BI['fore_' + sfx]; lim = arm[:, b] * .3; arm[:, a] += arm[:, b] - lim; arm[:, b] = lim   # di bawah siku kain menggantung
        t = np.maximum(sstep(-.025, .025, dr - ds), sstep(.0, -.06, y) * sstep(.10, .175, x * s) * sstep(1.36, 1.26, z)) * (x * s > 0)
        W = W * (1 - t[:, None]) + arm * t[:, None]
    k = sstep(1.38, 1.47, z); W *= (1 - k)[:, None]; W[:, BI['head']] += k
    return W


def weights(p, kind):
    """kind: body | trunk | kain | cape | sleeve_L/R | hand_L/R | kepala | hood | hoodcape | nama tulang tunggal"""
    n = len(p); W = np.zeros((n, len(BONES))); x, y, z = p.T
    if kind in BI: W[:, BI[kind]] = 1; return W
    if kind == 'over': return weights_over(p)
    def armw(s, w, sfx):
        a, b, c = side(SH, s), side(EL, s), side(WR, s); d = c - a
        t = (b[2] - z) / 1.0
        k = sstep(-.045, .045, t) * (.12 if kind[:4] == 'cape' else 1)   # ujung kain menggantung dari siku, tidak ikut lengan bawah yang menekuk
        W[:, BI['arm_' + sfx]] += w * (1 - k); W[:, BI['fore_' + sfx]] += w * k
    def shoulder(p, s):
        """bagian yang ikut lengan: batasnya melebar ke bawah supaya pinggul di dekat tangan tidak ikut terangkat"""
        lo = np.maximum(0, 1.27 - z); k = np.interp(z, [1.15, 1.27], [.35, 1])
        return sstep(-.030, .040, (np.abs(x) - .146 - .135 * lo) / k) * (x * s > 0)
    if kind[:-2] in ('sleeve', 'hand'):
        s, sfx = (1, 'L') if kind[-1] == 'L' else (-1, 'R')
        w = np.maximum(shoulder(p, s), sstep(1.27, 1.17, z)) if kind[:-2] == 'sleeve' else np.ones(n)
        W[:, BI['torso']] += 1 - w; armw(s, w, sfx)
        if kind[:-2] == 'hand':   # telapak dan jari menekuk di pergelangan; lengan baju tetap ikut lengan bawah
            k = sstep(WR[2] + .022, WR[2] - .026, z); W[:, BI['palm_' + sfx]] = W[:, BI['fore_' + sfx]] * k; W[:, BI['fore_' + sfx]] *= 1 - k
            k = sstep(WR[2] - .080, WR[2] - .104, z) * sstep(-.050, -.042, y - WR[1])   # empat jari meluruskan diri di pangkalnya; jempol tetap ikut telapak
            W[:, BI['jari_' + sfx]] = W[:, BI['palm_' + sfx]] * k; W[:, BI['palm_' + sfx]] *= 1 - k
        return W
    if kind == 'kepala':
        k = sstep(1.40, 1.48, z); W[:, BI['head']] = k; W[:, BI['torso']] = 1 - k; return W
    rest = np.ones(n)
    if kind[:4] == 'hood':
        k = sstep(1.38, 1.47, z); W[:, BI['head']] = k; rest = 1 - k
    if kind in ('body', 'cape', 'capeL', 'hoodcape'):
        for s, sfx in ((1, 'L'),) if kind == 'capeL' else ((1, 'L'), (-1, 'R')):
            q = np.minimum(seg(p, side(SH, s), side(EL, s))[0], seg(p, side(EL, s), side(WR, s))[0])
            if kind == 'body': w = np.maximum(shoulder(p, s) * sstep(.12, .05, q), sstep(.058, .050, q) * sstep(1.20, 1.12, z) * sstep(.186, .194, x * s + .27 * (z - .906)))   # sisi dalam lengan bawah tidak boleh ikut pinggul
            else: w = sstep(.115, .215, x * s) * sstep(1.43, 1.30, z)
            if kind[:4] == 'cape': w = w * np.maximum(sstep(.95, 1.06, z), sstep(.105, .075, q))   # sisi badan di bawah siku tidak ikut lengan
            armw(s, w * rest, sfx); rest = rest * (1 - w)
    if kind[:4] == 'hood':
        k = sstep(.90, 1.04, z); W[:, BI['torso']] += rest * k; W[:, BI['hips']] += rest * (1 - k); return W
    # badan bawah: pinggul, lalu kaki kiri/kanan; kain rok mengikuti kaki di sisinya, bagian tengahnya mengikuti rata-rata keduanya
    k = sstep(.96, 1.07, z); W[:, BI['torso']] += rest * k; rest = rest * (1 - k)
    kain = kind == 'kain' or kind[:4] == 'cape'
    soft = .105 if kain else .06 if kind == 'trunk' else .02
    k = sstep(.95, .80, z) if kain else sstep(.93, .83, z)
    W[:, BI['hips']] += rest * (1 - k); rest = rest * k
    for s, sfx in ((1, 'L'), (-1, 'R')):
        w = rest * sstep(-soft, soft, x * s)
        q = sstep(KN[2] + .05, KN[2] - .05, z)
        W[:, BI['leg_' + sfx]] += w * (1 - q); a = sstep(.115, .07, z) if kind == 'body' else 0
        W[:, BI['shin_' + sfx]] += w * q * (1 - a); W[:, BI['foot_' + sfx]] += w * q * a
    return W


# ---------------------------------------------------------------- bahan (nama dipakai permainan untuk mewarnai ulang)
def hexc(h): h = h.lstrip('#'); return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))


SKIN = '#b98558'
MATS = {n: (c, r) for n, c, r in [
    ('skin', SKIN, .55), ('hair', '#15110e', .62), ('hijab', '#ece6d6', .85), ('sandal', '#4a3524', .7), ('torso', SKIN, .55), ('armU_L', SKIN, .55), ('armU_R', SKIN, .55),
    ('armLo', SKIN, .55), ('hip', SKIN, .55), ('leg', SKIN, .55), ('foot', SKIN, .55), ('cloth', '#f5f3ec', .92), ('vest', '#0E4F45', .8), ('flag', '#0E4F45', .8),
    ('acc', '#2b2a28', .6), ('card', '#eef1f5', .4), ('lanyard', '#2a5db0', .7), ('pack', '#3f5a72', .8), ('shop', '#d4a646', .6), ('paper', '#2e5b3a', .6),
    ('sole', '#b08a5c', .8), ('kopiah', '#f4f1e8', .9), ('belt', '#6a4a32', .55), ('fringe', '#f5f3ec', .95), ('logam', '#c3bfb4', .32)]}
M = {}
for n, (c, r) in MATS.items():
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*hexc(c), 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = 0
    m.use_backface_culling = n not in ('cloth', 'hijab', 'flag', 'fringe'); M[n] = m

PARTS = {}   # simpul -> daftar potongan {fn, lo, hi, h, mat, kind}; jumlah segitiganya di tabel TRIS


def part(node, fn, lo, hi, mat, kind, h=.006, fine=None, whole=None):
    """`fine` = bentuk yang sama dengan rincian kecil (jahitan, kerut); hanya dipakai saat membuat gambar lipatan, bukan segitiganya.
    `whole` = bentuk sebelum dipotong di sambungan; arah permukaannya diambil dari sini supaya sambungannya tidak terlihat"""
    PARTS.setdefault(node, []).append(dict(fn=fn, lo=lo, hi=hi, mat=mat, kind=kind, h=h, fine=fine or fn, whole=whole or fn))


def ribbon(node, make, mat, kind):
    """pita tipis berumbai: `make()` mengembalikan (titik tepi kain, titik ujung rumbai, jarak sepanjang tepi)"""
    PARTS.setdefault(node, []).append(dict(ribbon=make, mat=mat, kind=kind))


def outer(fn, th, z, lo=.03, hi=.42):
    """jari-jari terluar permukaan `fn` pada arah `th` (0 = depan) dan tinggi `z`"""
    th, z = np.broadcast_arrays(np.asarray(th, float), np.asarray(z, float)); r = np.linspace(hi, lo, 220)
    P = np.stack([np.sin(th)[:, None] * r, -np.cos(th)[:, None] * r, np.repeat(z[:, None], len(r), 1)], -1); d = fn(P) < 0
    i = np.argmax(d, 1); return np.where(d.any(1), r[i], np.nan)


def polar(th, r, z): return np.stack([np.sin(th) * r, -np.cos(th) * r, np.broadcast_to(z, np.shape(th))], -1)


def hem_fringe(fn, th0, th1, low, ln=.045, n=12):
    """rumbai yang menggantung dari tepi bawah kain, dari arah th0 sampai th1; `low(x, y)` = tinggi tepi kain"""
    def make():
        th = np.linspace(th0, th1, n); z = np.full(n, 1.0); r = np.full(n, .2)
        for _ in range(6):
            q = polar(th, r, z); z = low(q[:, 0], q[:, 1]) + .012; r0 = outer(fn, th, z); r = np.where(np.isnan(r0), r, r0)
        a = polar(th, r + .0015, z - .006); b = polar(th, r + .004, z - .006 - ln)
        return a, b, np.r_[0, np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))]
    return make


# ---------------------------------------------------------------- isi: badan
def wrist(P, s):
    """lengan dan tangan sebagai satu bentuk: badan dan tangan dipotong dari bentuk ini di ketinggian yang sama, jadi sambungannya tidak terlihat"""
    return smin(sd_arm(P, s), sd_hand(P, s), .010)


def body_fn(P, cut=True):
    d = sd_torso(P); arm_k = .0005 + .0215 * sstep(1.10, 1.22, P[..., 2])   # lengan menyatu dengan badan hanya di ketiak, bukan di pinggul
    for s in (-1, 1):
        d = smin(d, sd_leg(P, s), .03)
        d = smin(d, np.maximum(wrist(P, s), WR[2] + .06 - P[..., 2]) if cut else wrist(P, s), arm_k)
        d = smin(d, sd_foot(P, s), .015)
    for s in (-1, 1): d = smin(d, sd_trap(P, s), .04)
    return smin(d, cap(P, (0, .022, 1.36), (0, .016, 1.45), .056, .053), .04)


def body_up(P):
    """badan pemain di atas pinggang: dada, bahu, dan lengan yang bisa terlihat"""
    arm_k = .0005 + .0215 * sstep(1.10, 1.22, P[..., 2]); d = np.maximum(sd_torso(P), 1.11 - P[..., 2])
    for s in (-1, 1): d = smin(d, np.maximum(wrist(P, s), WR[2] + .06 - P[..., 2]), arm_k)
    for s in (-1, 1): d = smin(d, sd_trap(P, s), .04)
    return smin(d, cap(P, (0, .022, 1.36), (0, .016, 1.45), .056, .053), .04)


def body_low(P):
    """badan pemain dari pinggang ke bawah: selalu tertutup kain kecuali kaki, jadi cukup sedikit segitiga"""
    d = sd_torso(P)
    for s in (-1, 1): d = smin(smin(d, sd_leg(P, s), .03), sd_foot(P, s), .015)
    return np.maximum(d, P[..., 2] - 1.13)


def body_mat(c):
    x, y, z = c.T; a = np.abs(x); out = np.full(len(c), 'torso', object)
    out[z < 1.09] = 'hip'; out[z < .42] = 'leg'; out[z < .095] = 'foot'
    arm = (a > np.where((z > .99) & (z < 1.16), .154, .160 + np.maximum(0, 1.40 - z) * .02)) & (z > .80) & (z < 1.45)
    out[((z > 1.345) & (a < .125) & (y < .035)) | ((z > 1.27) & (a < .085) & (y < 0))] = 'skin'      # leher dan pangkal dada yang terlihat di bukaan kain
    out[arm & (x > 0)] = 'armU_L'; out[arm & (x < 0)] = 'armU_R'; out[arm & (z < EL[2])] = 'armLo'
    return out


part('body', body_fn, (-.34, -.24, 0), (.34, .16, 1.46), body_mat, 'body', whole=lambda P: body_fn(P, False))
part('body', sd_head, (-.11, -.13, 1.40), (.11, .13, 1.70), 'skin', 'kepala', h=.004)
for s, n in ((1, 'L'), (-1, 'R')):
    x0, x1 = sorted((s * .17, s * .30))
    part('body', lambda P, s=s: np.maximum(wrist(P, s), P[..., 2] - WR[2] - .063), (x0, -.12, .64), (x1, .06, .965), 'skin', 'hand_' + n, h=.0028, whole=lambda P, s=s: wrist(P, s))

part('body', body_up, (-.34, -.24, .86), (.34, .16, 1.46), body_mat, 'body', whole=lambda P: body_fn(P, False))
part('body', body_low, (-.24, -.24, 0), (.24, .16, 1.15), body_mat, 'body', whole=lambda P: body_fn(P, False))


# ---------------------------------------------------------------- rambut
def hairline(P, front, sidez, back):
    """batas bawah rambut menurut arah: depan, samping (di atas telinga), belakang (tengkuk)"""
    a = np.abs(np.arctan2(P[..., 0], -(P[..., 1] - HC[1])))
    return np.interp(a, [0, .75, 1.15, 1.45, 1.75, 2.1, PI], [front, front - .012, sidez, sidez - .022, sidez + .004, back + .02, back])


def skull(P, g): return ell(P, HC + [0, .012, .022], (.077 + g, .096 + g, .098 + g))


def hair_fn(g, amp, f, line, seed, lift=0.0):
    def fn(P):
        up = sstep(1.58, 1.68, P[..., 2])
        d = skull(P, g + 0.0) - lift * up - amp * noise(P, f, seed) - amp * .5 * noise(P, f * 2.1, seed + 1)
        return smax(d, hairline(P, *line) - P[..., 2] + .003 * noise(P, 160, seed + 2), .008)
    return fn


HB = ((-.13, -.15, 1.43), (.13, .16, 1.74))
part('hair', hair_fn(.012, .0060, 150, (1.628, 1.565, 1.478), 3, .008), *HB, 'hair', 'head', h=.0035)
part('hair_short', hair_fn(.005, .0012, 170, (1.634, 1.572, 1.490), 5, .006), *HB, 'hair', 'head', h=.0035)
part('hair_medium', hair_fn(.013, .0028, 90, (1.622, 1.535, 1.450), 9, .012), *HB, 'hair', 'head', h=.0035)


# ---------------------------------------------------------------- hijab
GAP = .019      # jarak hijab dari abaya


def hijab_fn(hem, zs, rx, ry, cy, fold=.006, tip=0.0, cover=False):
    """kerudung: kain melingkari wajah, terkumpul di bawah dagu, lalu jatuh di bahu dan dada sampai `hem`"""
    def fn(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; th = np.arctan2(x, -(y - .01))
        n1 = noise(P, 22, 11)
        d = smin(ell(P, HC + [0, .014, .018], (.092, .113, .117)), ell(P, HC + [0, -.016, -.058], (.078, .080, .080)), .05)
        for s in (-1, 1): d = smin(d, ell(P, HC + [s * .080, .012, -.018], (.020, .032, .044)), .03)   # ruang untuk telinga
        # lipatan lembut di sisi kepala yang mengikuti lingkar wajah
        ring_ = np.hypot(x / .062, (z - HC[2]) / .09)
        d = d - .0022 * np.sin(ring_ * 9 + n1 * 1.2) * sstep(1.0, 1.5, ring_)
        deep = sstep(1.42, hem, z)
        f = fold * (.35 + .65 * deep) * (rdg(th * 7 + n1 * 2.2 + z * 6) * .9 + rdg(th * 12 + n1 * 3) * .45 + .3 * noise(P, 30, 12) + .3)
        # lipatan melintang di dada dari dagu ke bahu
        f = f + .0075 * rdg((z - .22 * np.abs(x) + .34 * x) * 74 + n1 * 2.8) * sstep(1.16, 1.28, z) * sstep(1.47, 1.40, z) * (y < .06)
        e = (x + .02) * .60 + (z - 1.33) * .80 + .012 * n1   # ujung kain yang disampirkan ke bahu
        f = f + (y < .05) * (.007 * sstep(.010, -.010, e) * sstep(-.40, -.2, e) - .005 * np.exp(-((e - .010) / .010) ** 2))
        low = hem - .012 * np.cos(th * 3 + .6) - tip * np.maximum(0, np.cos(th)) ** 5 - tip * .8 * np.maximum(0, -np.cos(th)) ** 5
        c = tube(P, zs, rx, ry, cy, f, 2.2)
        for s in (-1, 1): c = smin(c, np.minimum(ell(P, side(np.array([.150, .010, 1.335]), s), (.092, .096, .092)), sd_trap(P, s, .034)) - f, .06)
        c = smin(c, inner(P) - GAP - .008 * sstep(.0, .08, y) - .012 * sstep(.10, .15, np.abs(x)) * sstep(1.02, 1.12, z), .03)   # selalu di luar abaya dan lengannya
        if cover: low = low + .225 * sstep(.115, .205, np.abs(x)) + .03 * sstep(.05, -.05, y)   # khimar: sisinya naik sampai siku, lengan keluar dari bawahnya
        c = smax(c, low - z, .008)
        d = smin(d, c, .035)
        # bukaan wajah: lonjong, masuk sampai kulit kepala
        o = (np.hypot(x / .056, (z - (HC[2] - .004)) / .081) - 1) * .056
        d = smax(d, -np.maximum(o, y + .035), .010)
        # rongga di dalam supaya kulit wajah terlihat di balik tepi kain
        return smax(d, -np.maximum(sd_head_smooth(P) - .003, y + .02), .004)
    return fn


def sd_head_smooth(P): return smin(ell(P, HC + [0, .010, .022], (.077, .096, .098)), ell(P, HC + [0, -.026, -.050], (.058, .062, .072)), .05)


def hij(node, hem, wide=0.0, tip=0.0, cover=False, fold=.006):
    top = [1.36, 1.40, 1.44, 1.49]; tx, ty = [.172, .122, .088, .074], [.132, .110, .086, .072]
    lo = min(hem - tip - .03, 1.18)
    if cover:
        zs = [lo, .95, 1.10, 1.25, 1.33] + top[1:]; rx = [.322, .312, .296, .268, .226, .140, .090, .074]; ry = [.196, .186, .172, .150, .128, .100, .082, .072]
    else:
        zs = [lo, 1.18, 1.28] + top if lo < 1.17 else [lo, 1.28] + top
        rx = ([.214 + wide, .208 + wide, .202] if lo < 1.17 else [.206 + wide, .202]) + tx; ry = ([.172 + wide, .166, .156] if lo < 1.17 else [.166, .156]) + ty
    cy = [.004] * (len(zs) - 4) + [.006, .008, .010, .008]
    part(node, hijab_fn(hem, zs, rx, ry, cy, fold, tip, cover), (-.37, -.25, lo - .02), (.37, .25, 1.72), 'hijab', 'over', .0055)


hij('hijab_travel', 1.335, 0, 0, False, .003)
hij('hijab_short', 1.245)
hij('hijab', 1.135)
hij('hijab_square', 1.22, 0, .17)
hij('hijab_waist', .985, .006)
hij('hijab_long', .80, 0, 0, True, .009)


# ---------------------------------------------------------------- kain ihram
IZ = [.17, .30, .47, .65, .80, .90, .98, 1.045]
IX, IY, IC = [.232, .226, .216, .208, .202, .194, .178, .168], [.196, .188, .174, .160, .150, .140, .126, .118], [-.006, -.004, 0, .004, .008, .010, .004, .002]


def izar_edge(z): return .55 - (1.0 - z) * .62    # arah tepi lilitan luar (radian dari depan)


def izar_fn(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; th = np.arctan2(x, -y); n1 = noise(P, 9, 21); n2 = noise(P, 24, 22)
    k = sstep(1.0, .25, z)
    # lipatan tegak yang dalam; di bawah pinggang rapat karena kain ditarik ikatan
    f = (.005 + .022 * k) * (rdg(th * 6 + n1 * 1.6 + 1.2 + (1 - z) * .5) * .85 + rdg(th * 11 - n1 * 2.4) * .45 + n2 * .18)
    f = f + .0045 * rdg(th * 23 + n1 * 3) * sstep(.72, .92, z)
    # tepi lilitan: kain luar menumpuk, tepinya turun menyerong dari pinggang kiri ke keliman kanan
    edge = th - izar_edge(z) - .03 * n2
    f = f + .013 * sstep(.018, -.018, edge) * sstep(-1.5, -.6, edge) - .003 * np.exp(-((edge - .035) / .03) ** 2)
    # tarikan dari simpul pinggang
    f = f + .006 * np.sin(np.hypot(x - .06, (z - 1.0)) * 75 + th * 3) * sstep(.35, .06, np.hypot(x - .06, z - 1.0)) * (y < 0)
    d = tube(P, IZ, IX, IY, IC, f, 2.15)
    d = smax(d, .185 + .010 * np.sin(th * 3 + 1) + .014 * sstep(.0, -.05, edge) - z, .006)
    # gulungan kain di pinggang
    a, b = prof(z, IZ, IX), prof(z, IZ, IY)
    q = (np.hypot(x / a, (y - .002) / b) - 1) * .13
    for z0, r in ((1.012 + .010 * np.sin(th + .8), .017), (.985 + .012 * np.sin(th * 1.0 + 2.4), .014)):
        d = smin(d, np.hypot(q - .004, z - z0) - r - .003 * n2, .010)
    return d


def izar_fringe():
    z = np.linspace(.86, .215, 15); th = izar_edge(z); wob = .008 * np.sin(z * 37)
    r0, r1 = outer(izar_fn, th - .05, z), outer(izar_fn, th + .19 + wob, z)
    a = polar(th - .05, r0 + .005, z); b = polar(th + .19 + wob, np.maximum(r1 + .008, r0 - .004), z - .014)
    return a, b, np.r_[0, np.cumsum(np.abs(np.diff(z)))]


part('izar', izar_fn, (-.29, -.26, .14), (.29, .25, 1.06), 'cloth', 'kain', h=.0062, fine=lambda P: izar_fn(P) - .0012 * noise(P, 62, 24))
ribbon('izar', izar_fringe, 'fringe', 'kain')


def rida_shape(P, g, right=True):
    """kain atas: selubung badan, bahu dan lengan atas"""
    d = sd_trunk(P, g, 0)
    for s in ((-1, 1) if right else (1,)):
        d = smin(d, cap(P, side(SH, s) + [0, 0, .004], side(EL, s) + [s * .006, .002, -.03], .056 + g, .064 + g), .05)
    return d


def arm_drape(P, s, f, low):
    """kain yang jatuh dari lengan bawah, dipotong rata di ketinggian `low`"""
    a = side(EL, s) + [s * .006, .002, .02]; d = cap(P, a, a + (side(WR, s) - a) * .95, .079, .074) - f
    return smax(d, low + .006 * np.sin(P[..., 1] * 60 + s) - P[..., 2], .006)


def over_izar(P, disp, lo=-.002):
    """bagian bawah kain atas: jatuh di luar kain bawah dan sabuk"""
    return tube(P, [.50, .65, .80, .90, .99, 1.08, 1.17, 1.28], [.228, .225, .223, .222, .221, .198, .190, .190], [.178, .175, .173, .173, .173, .160, .142, .142], [.002, .004, .008, .010, .005, .002, .002, .004], np.maximum(disp, lo), 2.15) + .14 * sstep(1.02, 1.27, P[..., 2])


def fall(P, disp):
    """kain idtiba' jatuh lurus dari dada ke pinggul, tanpa menyempit di pinggang (sabuk tidak dipakai di baliknya)"""
    return tube(P, [.50, .70, .82, .92, 1.02, 1.12, 1.22, 1.34], [.230, .226, .222, .217, .208, .197, .186, .176], [.180, .174, .169, .164, .157, .149, .141, .132], [.002, .005, .008, .010, .008, .006, .006, .008], disp + .010 * sstep(.0, -.09, P[..., 1]) * sstep(1.02, .90, P[..., 2]), 2.2) + .10 * sstep(1.16, 1.34, P[..., 2])


def fan(P, n1, sx, sz, m):
    """lipatan yang memancar dari titik kain disampirkan: rapat di bahu, melebar menjauhinya"""
    dx, dz = P[..., 0] - sx, P[..., 2] - sz; r = np.hypot(dx, dz)
    return rdg(np.arctan2(dx, -dz) * m + n1 * 1.5) * sstep(.05, .26, r)


def rida_low(x, y):
    """tepi bawah kain saat kedua bahu tertutup: naik di pinggang kanan depan, turun ke kiri dan ke belakang"""
    f = sstep(.05, -.05, y)
    return f * np.interp(x, [-.24, -.14, -.02, .16, .24], [1.020, 1.055, 1.020, .905, .930]) + (1 - f) * np.interp(x, [-.24, -.16, .16, .24], [1.010, .965, .900, .930])


def cloth_cape(P, d, low):
    th = np.arctan2(P[..., 0], -P[..., 1])
    return smax(d, low + .007 * np.sin(th * 5) - P[..., 2], .006)


def rida_fn(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; n1 = noise(P, 11, 31); n2 = noise(P, 26, 32); front = sstep(.03, -.03, y)
    # lipatan menggantung: melengkung dari bahu ke bahu di depan dan belakang
    diag = z + front * (.62 * x + .9 * x * x) + (1 - front) * (1.4 * x * x - .35 * x)
    f = front * .0135 * rdg(diag * 52 + n1 * 2.4) * sstep(1.43, 1.32, z) * (.70 + .45 * n2) * sstep(.26, .17, np.abs(x)) + .0035 * n1 + .002 * n2
    swag = np.hypot((x - .13) * .82, z - 1.47)
    f = f + (1 - front) * .0195 * rdg(swag * 60 + n1 * 1.9 + .6) * sstep(.07, .16, swag) * (.80 + .35 * n2) * sstep(.27, .20, np.abs(x))
    arm = np.arctan2(np.abs(x) - .20, -y)
    f = f + .0090 * rdg(arm * 6 + n1 * 2 + z * 8) * sstep(.15, .21, np.abs(x)) * sstep(1.32, 1.18, z)
    # lembar kanan menumpuk ke bahu kiri: tepi kain menyerong di dada
    e = (x - .09) * .62 + (z - 1.33) * .78 + .012 * n1
    f = f + front * (.012 * sstep(.010, -.012, e) * sstep(-.42, -.30, e) - .008 * np.exp(-((e - .012) / .012) ** 2))
    d = rida_shape(P, .015) - f
    d = smin(d, over_izar(P, f * .8), .03)
    # kain terkumpul longgar di pangkal leher
    ring = np.hypot(np.hypot(x / 1.06, y - .006) - .092 - .010 * n1, (z - 1.408 - .10 * (y - .0) + .03 * front) * .8) - .020 - .006 * (1 - front) - .006 * rdg(np.arctan2(x, -y) * 4 + z * 130 + n1 * 2)
    d = smin(d, ring, .022)
    d = cloth_cape(P, d, rida_low(x, y))
    for s, low in ((1, .930), (-1, 1.015)): d = smin(d, arm_drape(P, s, f, low), .02)
    d = smin(d, tail(P, .128, 1.130, .088, 34), .012)
    # leher terbuka
    return smax(d, -smin(cap(P, (0, .012, 1.40), (0, .004, 1.60), .070, .085), ell(P, (.010, -.09, 1.43), (.045, .06, .050)), .03), .012)


def tail_low(x, x0, z0): return z0 - .38 * (x - x0) + .006 * np.sin((x - x0) * 60)


def tail(P, x0, z0, w, seed, under=None):
    """ujung kain yang menjuntai di punggung dari bahu kiri, mengikuti punggung lalu jatuh lurus"""
    n1 = noise(P, 14, seed); H = P.copy(); H[..., 2] = np.maximum(P[..., 2], 1.10)
    o = np.minimum(rida_shape(H, .024, False), (under or over_izar)(P, .010)) - .008 * rdg((P[..., 0] - x0) * 85 + n1 * 1.5)
    return smax(np.maximum(o, -(o + .02)), np.maximum(np.maximum(np.abs(P[..., 0] - x0 - .02 * (P[..., 2] - 1.2)) - w, tail_low(P[..., 0], x0, z0) - P[..., 2]), np.maximum(.02 - P[..., 1], P[..., 2] - 1.40)), .008)


def tail_fringe(fn, x0, z0, w, ln=.050):
    def make():
        x = np.linspace(x0 - w * .92, x0 + w * .92, 5); y = np.linspace(.40, .03, 200)
        zz = tail_low(x, x0, z0); P = np.stack(np.broadcast_arrays(x[:, None], y[None], zz[:, None] + .016), -1); i = np.argmax(fn(P) < 0, 1)
        a = np.stack([x, y[i] + .001, zz + .006], -1); return a, a + [0, .003, -ln], x - x[0]
    return make


part('rida', rida_fn, (-.36, -.27, .82), (.37, .27, 1.49), 'cloth', 'cape', h=.006, fine=lambda P: rida_fn(P) - .0011 * noise(P, 62, 35))
ribbon('rida', hem_fringe(rida_fn, .75, 1.95, rida_low), 'fringe', 'cape')
ribbon('rida', tail_fringe(rida_fn, .126, 1.130, .088), 'fringe', 'cape')


def idtiba_low(x, y):
    f = sstep(.13, -.10, y)
    return f * np.interp(x, [-.18, .18], [.735, .700]) + (1 - f) * np.interp(x, [-.18, .18], [.860, .760])


def idtiba_fn(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; n1 = noise(P, 11, 41); n2 = noise(P, 26, 42); front = sstep(.03, -.03, y)
    # kain lewat bawah ketiak kanan lalu naik ke bahu kiri; bahu kanan terbuka
    e = (x + .115) * -.66 + (z - 1.235) * .75 + .006 * n1
    f = front * .0150 * fan(P, n1, .17, 1.45, 8.5) * (.75 + .35 * n2) * sstep(.62, .95, z) + .0030 * n1
    f = f + (1 - front) * .0215 * fan(P, n1, .18, 1.50, 9.5) * (.80 + .30 * n2) * sstep(.70, .98, z)
    # kain yang tergulung di sepanjang tepi atas, dan lipatan jatuh di bawah pinggang
    f = f + .0085 * rdg(e * 92 + n1 * 2.0) * np.exp(-((e + .045) / .055) ** 2)
    f = f + .0080 * rdg(np.arctan2(x, -y) * 7 + n1 * 1.8) * sstep(1.05, .80, z)
    f = np.maximum(f, -.005) + .009 * sstep(-.09, -.135, x) * sstep(1.08, 1.15, z)
    d = rida_shape(P, .015, False) - f
    d = smin(d, fall(P, np.maximum(f, -.004)), .05)
    d = smax(d, e - .012 - .05 * sstep(.05, .16, x), .010)
    d = smin(cloth_cape(P, d, idtiba_low(x, y)), arm_drape(P, 1, f, .935), .02)
    d = smin(d, tail(P, .105, .80, .068, 44, fall), .012)
    return smax(d, -cap(P, (-.012, .012, 1.40), (-.02, .004, 1.60), .068, .085), .012)


part('rida_idtiba', idtiba_fn, (-.36, -.27, .64), (.37, .27, 1.47), 'cloth', 'capeL', h=.006, fine=lambda P: idtiba_fn(P) - .0011 * noise(P, 62, 45))
ribbon('rida_idtiba', hem_fringe(idtiba_fn, .95, 2.05, lambda x, y: np.full_like(x, .935)), 'fringe', 'capeL')
ribbon('rida_idtiba', tail_fringe(idtiba_fn, .100, .80, .068), 'fringe', 'capeL')


# ---------------------------------------------------------------- sabuk ihram dan kopiah
def belt_shell(P, g0, g1):
    q = tube(P, [.93, .99, 1.08], [.210, .198, .190], [.156, .146, .141], [.008, .004, .002], 0, 2.15); return np.maximum(q - g1, -(q - g0))


part('belt', lambda P: smax(belt_shell(P, -.012, .009), np.abs(P[..., 2] - 1.003 - .03 * P[..., 1] * (P[..., 1] < 0)) - .038 + .011 * sstep(.0, .09, P[..., 1]), .003), (-.23, -.19, .93), (.23, .19, 1.07), 'belt', 'hips', h=.0045)
BUCKLE = (-.082, .999)


def buckle_fn(P):
    """gesper logam: bingkai persegi, palang tengah, dan dua paku di kiri-kanannya"""
    x, z = P[..., 0] - BUCKLE[0], P[..., 2] - BUCKLE[1]; box = lambda a, b: np.maximum(np.abs(x) - a, np.abs(z) - b)
    m = np.maximum(box(.031, .029), -box(.0215, .0195)); m = np.minimum(m, box(.0040, .029)); m = np.minimum(m, np.maximum(np.abs(z) - .0035, np.abs(x + .012) - .020))
    return np.maximum(np.maximum(belt_shell(P, .004, .0165), m), P[..., 1])


part('belt', buckle_fn, (-.125, -.19, .95), (-.04, -.09, 1.05), 'logam', 'hips', h=.0022)


def kopiah_fn(P):
    """kopiah rajut: pita tegak mengelilingi kepala, atasnya membulat landai"""
    x, y, z = P[..., 0], P[..., 1] - HC[1] - .012, P[..., 2]; q = np.hypot(x / .0915, y / .1110); u = np.maximum(z - 1.628, 0) / .076
    d = ((q ** 2.7 + u ** 2.7) ** (1 / 2.7) - 1) * .085
    return smax(d, 1.606 - .10 * y - z, .003)


part('kopiah', kopiah_fn, (-.12, -.14, 1.55), (.12, .15, 1.74), 'kopiah', 'head', h=.004)
def toes(P, s):
    """lima jari kaki, membulat di depan telapak"""
    x0 = s * .104; d = 9
    for dx, y, r in ((-.027, -.170, .0145), (-.008, -.172, .0108), (.009, -.166, .0102), (.024, -.156, .0096), (.037, -.143, .0092)):
        a = np.array([x0 + s * dx * .92, y + .040, .032]); d = smin(d, cap(P, a, (x0 + s * dx, y, .016 + r * .55), r * 1.05, r), .003)
    return d


for s, n in ((1, 'L'), (-1, 'R')):
    def sole(P, s=s):
        x = s * .104; w = np.interp(P[..., 1], [-.20, -.13, -.02, .06, .09], [.034, .052, .042, .038, .026])
        return smax(np.maximum(np.abs(P[..., 0] - x) - w, np.maximum(P[..., 1] - .090, -.202 - P[..., 1])), np.abs(P[..., 2] - .009) - .010, .006)
    def strap(P, s=s):
        """dua tali lebar melintang di punggung kaki, sedikit menyerong"""
        sh = np.abs(sd_foot(P, s, .0045)) - .0032; y = P[..., 1] + (P[..., 0] - s * .104) * s * .25
        return np.maximum(np.maximum(sh, .010 - P[..., 2]), np.minimum(np.abs(y + .098), np.abs(y + .036)) - .0150)
    lo, hi = (s * .104 - .07, -.215, -.004), (s * .104 + .07, .10, .12)
    part('sandal', sole, lo, hi, 'sole', 'foot_' + n, h=.0035)
    part('sandal', strap, lo, hi, 'sandal', 'foot_' + n, h=.003)
    part('sandal', lambda P, s=s: toes(P, s), lo, hi, 'foot', 'foot_' + n, h=.0028)


# ---------------------------------------------------------------- gamis, abaya, kemeja, celana
def sleeve_fn(s, g0, g1, wr=0.0, seed=0):
    def fn(P):
        n1 = noise(P, 30, seed + 1); z = P[..., 2]
        a, b, c = side(SH, s) + [-s * .02, 0, 0], side(EL, s), side(WR, s) + [0, 0, -.012 - wr]
        d = smin(cap(P, a, b, .056 + g0, .045 + g0), cap(P, b, c, .045 + g0, .032 + g1), .03)
        # kerutan di siku dan di bawah bahu
        cr = np.exp(-((z - EL[2]) / .07) ** 2) + .55 * np.exp(-((z - 1.30) / .05) ** 2) + .4 * np.exp(-((z - WR[2] - .04) / .05) ** 2)
        d = d - .0036 * rdg(z * 120 + P[..., 1] * 70 * s + n1 * 3) * cr - .0028 * n1
        return smax(d, WR[2] - .012 - wr - z, .004)
    return fn


def sleeves(node, g0, g1, mat, wr=0.0, seed=50, cuff=False):
    for s, n in ((1, 'L'), (-1, 'R')):
        x0, x1 = sorted((s * .08, s * .345)); fn = sleeve_fn(s, g0, g1, wr, seed)
        # manset: lipatan kain selebar 5 cm di ujung lengan dengan garis jahitan
        def fine(P, fn=fn, s=s):
            z = P[..., 2] - WR[2] + .012 + wr; n1 = noise(P, 42, seed + 5)
            return fn(P) - .0016 * sstep(.052, .049, z) + .0010 * groove(z - .046, .0016) - .0011 * rdg(z * 150 + P[..., 1] * 90 * s + n1 * 4) * sstep(.05, .10, z)
        part(node, fn, (x0, -.12, .80), (x1, .12, 1.46), mat, 'sleeve_' + n, .0055, fine if cuff else None)


def groove(d, w): return np.exp(-(d / w) ** 2)


BUTTONS = [1.352, 1.292, 1.232, 1.172]   # tinggi kancing (m); diulang di src/game/render/people/fabric.ts


def tailor(fn, hem):
    """jahitan gamis pria: belahan kancing berujung runcing, saku dada kiri, sambungan bahu belakang, jahitan sisi dan keliman"""
    def fine(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; front = y < 0; n1 = noise(P, 34, 63); d = fn(P)
        # belahan: pita selebar 3,4 cm dari kerah sampai perut
        q = np.maximum(np.abs(x) - .017, np.maximum(.985 - z + np.maximum(0, np.abs(x)) * .8, z - 1.43))
        d = d - front * (.0022 * sstep(.0008, -.0008, q) - .0012 * groove(q + .0035, .0011)) + front * .0010 * groove(z - 1.045, .0012) * (np.abs(x) < .017)
        for b in BUTTONS: d = d - front * .0022 * sstep(.0062, .0050, np.hypot(x, z - b))
        # saku dada kiri pemakai (+X)
        px, pz = np.abs(x - .092) - .046, np.abs(z - 1.205) - .060
        q = np.where((px > -.012) & (pz > -.012) & (z < 1.2), np.hypot(np.maximum(px + .012, 0), np.maximum(pz + .012, 0)) - .012, np.maximum(px, pz))
        d = d - front * (.0024 * sstep(.0008, -.0008, q) - .0011 * groove(q + .0035, .0011)) + front * .0011 * groove(z - 1.243, .0012) * (px < 0)
        # sambungan bahu belakang berbentuk V landai, jahitan sisi, keliman bawah
        d = d - (~front) * (.0016 * sstep(-.001, .001, z - 1.215 - .22 * np.abs(x)) - .0013 * groove(z - 1.219 - .22 * np.abs(x), .0013)) * sstep(1.40, 1.36, z)
        d = d + .0013 * groove(y - .004 + .008 * (1 - z), .0014) * sstep(1.24, 1.20, z)
        d = d - .0014 * sstep(hem + .038, hem + .036, z) + .0011 * groove(z - hem - .033, .0014)
        # kerut halus di bawah lengan dan pinggang
        return d - .0016 * rdg(z * 70 + np.abs(x) * 95 + n1 * 3.5) * sstep(.10, .17, np.abs(x)) * sstep(1.02, 1.12, z) * sstep(1.32, 1.24, z) - .0007 * n1
    return fine


def robe_fn(hem, rxs, rys, fold, seed, collar):
    zs = [hem - .02, .30, .55, .80, .92, 1.02, 1.15, 1.28, 1.40]; rxs, rys = [*rxs, rxs[-1]], [*rys, rys[-1]]
    def fn(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; th = np.arctan2(x, -y); n1 = noise(P, 8, seed); n2 = noise(P, 24, seed + 1)
        k = sstep(1.05, .25, z)
        f = fold * k * (rdg(th * 5 + n1 * 1.7 + .7) * .8 + rdg(th * 9 - n1 * 2.2) * .5 + n2 * .22) + .0035 * n2 + .0035 * rdg(z * 60 + n1 * 4 + x * 26) * sstep(.86, 1.0, z) * sstep(1.2, 1.05, z)
        d = tube(P, zs, rxs, rys, [.0, .002, .006, .012, .012, .004, .002, .004, .008], f, 2.15) + .13 * sstep(1.12, 1.40, z)   # rok melebur ke dada
        d = smin(d, sd_trunk(P, .017, .003 * n2) + .07 * sstep(1.12, .82, z), .05)   # dan badan melebur ke rok, tanpa undakan
        d = smax(d, hem + .006 * np.sin(th * 4) - z, .006)
        if collar:   # kerah tegak dan belahan kancing
            d = np.minimum(d, np.maximum(np.maximum(np.abs(np.hypot(x, y - .014) - .064 + (z - 1.44) * .12) - .0035, 1.41 - z), z - 1.462))
            d = d - .0025 * sstep(.017, .013, np.abs(x)) * (y < 0) * sstep(1.10, 1.14, z)
        return d
    return fn


part('robe_m', robe_fn(.095, [.212, .205, .196, .190, .188, .178, .176, .176], [.182, .172, .160, .150, .146, .132, .130, .128], .013, 61, True), (-.27, -.24, .06), (.27, .24, 1.47), 'cloth', 'kain', h=.0062)
PARTS['robe_m'][0]['fine'] = tailor(PARTS['robe_m'][0]['fn'], .095)
sleeves('robe_m', .013, .012, 'cloth', cuff=True)
part('robe_f', robe_fn(.018, [.270, .250, .226, .208, .200, .186, .182, .180], [.232, .212, .188, .166, .156, .140, .136, .132], .021, 71, False), (-.33, -.30, .0), (.33, .30, 1.47), 'cloth', 'kain', h=.0066)
sleeves('robe_f', .020, .030, 'cloth', .012, 72, cuff=True)


def abaya_fine(P):
    """jahitan keliman dan kerut halus abaya di pinggang dan di bawah lengan"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; n1 = noise(P, 30, 74); th = np.arctan2(x, -y)
    d = PARTS['robe_f'][0]['fn'](P) - .0014 * sstep(.066, .064, z) + .0011 * groove(z - .061, .0014)
    return d - .0022 * rdg(th * 16 + n1 * 2.4 + z * 4) * sstep(1.12, .80, z) - .0017 * rdg(z * 74 + np.abs(x) * 80 + n1 * 3.5) * sstep(.95, 1.04, z) * sstep(1.30, 1.20, z) - .0008 * n1


PARTS['robe_f'][0]['fine'] = abaya_fine


def shirt_fn(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; th = np.arctan2(x, -y); n1 = noise(P, 14, 81); n2 = noise(P, 30, 82)
    zs = [.76, .86, .96, 1.05, 1.18, 1.30]
    f = .004 * n1 + .003 * n2 + .0045 * np.sin(th * 7 + n1 * 2) * sstep(1.0, .80, z) + .0035 * np.sin(z * 80 + n1 * 4 + np.abs(x) * 30) * sstep(.9, 1.0, z) * sstep(1.18, 1.06, z)
    d = tube(P, zs, [.198, .197, .188, .178, .180, .180], [.142, .142, .134, .126, .132, .130], [.012, .014, .008, .002, .002, .006], f, 2.2)
    d = smin(d, np.maximum(sd_trunk(P, .016, .003 * n2), 1.0 - z), .04)
    d = smax(d, .785 + .008 * np.cos(th * 2) - z, .005)
    d = np.minimum(d, np.maximum(np.maximum(np.abs(np.hypot(x, y - .014) - .064 + (z - 1.44) * .1) - .0035, 1.41 - z), z - 1.460))
    return d - .0022 * sstep(.017, .013, np.abs(x)) * (y < 0)


part('shirt', shirt_fn, (-.24, -.20, .75), (.24, .20, 1.47), 'cloth', 'trunk', h=.0058)
sleeves('shirt', .013, .012, 'cloth', 0, 85)


def pants_fn(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; n1 = noise(P, 26, 91); d = 9
    for s in (-1, 1):
        a, b, c = side(HJ, s) + [s * .006, 0, 0], side(KN, s), side(AN, s) + [0, -.004, -.02]
        q = smin(cap(P, a, b, .100, .075), cap(P, b, c, .075, .062), .05)
        cr = np.exp(-((z - KN[2]) / .06) ** 2) + 1.2 * np.exp(-((z - .13) / .05) ** 2) + .5 * np.exp(-((z - .80) / .05) ** 2)
        d = smin(d, q - .004 * np.sin(z * 105 + y * 40 + n1 * 3) * cr, .012)
    d = smin(d, np.maximum(sd_torso(P, .012), z - 1.02), .03) - .0028 * n1
    return smax(d, .062 - z, .005)


part('pants', pants_fn, (-.24, -.17, .04), (.24, .19, 1.03), 'leg', 'trunk', h=.006)


# ---------------------------------------------------------------- rompi, tas, dan barang
def vest_fn(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; n1 = noise(P, 14, 101)
    o = np.minimum(shirt_fn(P), sd_trunk(P, .020)) - .010 - .003 * n1
    d = np.maximum(o, np.maximum(.90 - z, z - 1.43))
    d = np.maximum(d, np.where(y < 0, .012 + .05 * sstep(1.25, 1.43, z) - np.abs(x), -1))
    d = np.maximum(d, .078 - np.hypot(x, y - .012) - (1.45 - z) * .3)
    for s in (-1, 1):   # lubang lengan dan saku
        d = np.maximum(d, -cap(P, side(SH, s) + [s * .012, 0, 0], side(EL, s) + [s * .03, 0, 0], .074, .09))
        d = np.minimum(d, np.maximum(o - .008, rbox(P, (s * .10, -.15, .985), (.048, .06, .052), .008)))
    return d


part('vest', vest_fn, (-.25, -.22, .88), (.25, .22, 1.46), 'vest', 'torso', h=.005)


def onshirt(g):
    """permukaan luar kemeja atau gamis, tempat tali dan kartu menempel"""
    Z = [.76, .86, .96, 1.05, 1.18, 1.30]
    return lambda P: smin(sd_trunk(P, .019), tube(P, Z, [.198, .197, .188, .180, .180, .180], [.142, .142, .134, .130, .132, .130], [.012, .014, .008, .002, .002, .006], 0, 2.2), .04) - .003 - g


def band(P, n, off, w, t=.004, g=.0):
    """tali yang mengikuti permukaan badan pada bidang tertentu"""
    o = onshirt(g)(P); e = np.abs(P @ np.asarray(n, float) - off) - w
    return np.maximum(np.maximum(np.maximum(o - 2 * t, -(o + .012)), e), .80 - P[..., 2])


part('idcard', lambda P: rbox(P, (0, -.168, 1.085), (.044, .0035, .060), .003), (-.06, -.18, 1.0), (.06, -.15, 1.16), 'card', 'torso', h=.0025)
part('idcard', lambda P: rbox(P, (0, -.1725, 1.10), (.022, .001, .024), .001), (-.03, -.176, 1.07), (.03, -.168, 1.13), 'lanyard', 'torso', h=.0012)


def lany(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; o = onshirt(.004)(P) + .016 * sstep(.0, .05, P[..., 1])   # di tengkuk tali masuk ke balik kain
    w = np.abs(np.abs(x) - np.clip((z - 1.14) * .27, 0, .075)) - .007
    return np.maximum(np.maximum(np.maximum(o - .004, -(o + .014)), w), np.maximum(1.14 - z, np.where(y < .0, -1, 1.36 - z)))


part('idcard', lany, (-.10, -.19, 1.12), (.10, .10, 1.47), 'lanyard', 'torso', h=.004)
# di balik hijab yang menutup dada hanya kartunya yang tampak, talinya tertutup kain
PARTS['idcard_f'] = PARTS['idcard'][:2]
# tali tas dari bahu kanan ke pinggul kiri
part('bag', lambda P: band(P, (.785, 0, .62), .800, .016, .004, .004), (-.27, -.21, .85), (.27, .21, 1.48), 'acc', 'torso', h=.005)
# bag_f: untuk hijab yang menutup bahu; talinya berhenti di balik kain supaya tidak menembus hijab
part('bag_f', lambda P: np.maximum(band(P, (.785, 0, .62), .800, .016, .004, .004), P[..., 2] - 1.19), (-.27, -.21, .85), (.27, .21, 1.24), 'acc', 'torso', h=.005)
# bag_i: tasnya saja, untuk pria berihram; talinya di balik kain atas
for n in ('bag', 'bag_f', 'bag_i'): part(n, lambda P: rbox(P, (.205, -.045, .895), (.032, .095, .072), .016), (.14, -.17, .80), (.26, .08, .99), 'acc', 'hips', h=.006)

GRIP = lambda s: side(WR, s) + np.array([-s * .012, -.012, -.100])   # titik genggam telapak
gr = GRIP(-1)
part('flag', lambda P: cap(P, gr + [0, .10, 0], gr + [0, -1.02, 0], .011, .009), (gr[0] - .03, gr[1] - 1.06, gr[2] - .03), (gr[0] + .03, gr[1] + .14, gr[2] + .03), 'acc', 'fore_R', h=.006)
part('flag', lambda P: np.abs(P[..., 2] - gr[2] - .010 * np.sin((P[..., 0] - gr[0]) * 16)) * .9 - .0035 + 1 * np.maximum(0, np.maximum(np.abs(P[..., 0] - gr[0] + .215) - .215, np.abs(P[..., 1] - gr[1] + .85) - .15)),
     (gr[0] - .44, gr[1] - 1.02, gr[2] - .02), (gr[0] + .01, gr[1] - .68, gr[2] + .02), 'flag', 'fore_R', h=.0035)
part('cup', lambda P: np.maximum(cap(P, gr + [0, .035, 0], gr + [0, -.12, 0], .028, .036), np.abs(P[..., 1] - gr[1] + .035) - .055), (gr[0] - .05, gr[1] - .11, gr[2] - .05), (gr[0] + .05, gr[1] + .04, gr[2] + .05), 'card', 'fore_R', h=.004)

for node, dy in (('backpack', 0.0), ('backpack_out', .060)):
    part(node, lambda P, dy=dy: smin(rbox(P, (0, .218 + dy, 1.155), (.140, .070, .205), .045), rbox(P, (0, .292 + dy, 1.075), (.105, .030, .095), .024), .012) - .002 * noise(P, 25, 111), (-.17, .10 + dy, .92), (.17, .36 + dy, 1.40), 'pack', 'torso', h=.007)
    def straps(P, dy=dy):
        x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]; o = onshirt(.002)(P)
        f = np.maximum(np.maximum(np.maximum(o - .010, -(o + .010)), np.abs(x - .098) - .021), np.maximum(1.02 - z, y - .10))
        b = np.maximum(np.maximum(np.abs(x - .098) - .021, np.abs(z - 1.375 + (y - .06) * .35) - .006), np.maximum(.05 - y, y - .20 - dy))
        return np.minimum(f, b)
    part(node, straps, (-.14, -.20, 1.0), (.14, .24 + dy, 1.47), 'acc', 'torso', h=.005)

gl = GRIP(1)


def handles(P, top, half, r=.0042):
    d = 9
    for q in (-1, 1): d = np.minimum(d, cap(P, gl + [0, 0, -.004], (gl[0], gl[1] + q * half, top), r, r))
    return d


part('handbag', lambda P: rbox(P, (gl[0], gl[1], .535), (.045, .125, .088), .026) - .002 * noise(P, 30, 121), (gl[0] - .06, gl[1] - .15, .43), (gl[0] + .06, gl[1] + .15, .64), 'pack', 'fore_L', h=.006)
part('handbag', lambda P: handles(P, .61, .075, .0055), (gl[0] - .02, gl[1] - .10, .59), (gl[0] + .02, gl[1] + .10, gl[2] + .02), 'acc', 'fore_L', h=.0035)
part('shopbag', lambda P: rbox(P, (gl[0], gl[1], .475), (.050, .145, .165), .004) - .0025 * noise(P, 14, 122), (gl[0] - .07, gl[1] - .17, .29), (gl[0] + .07, gl[1] + .17, .66), 'shop', 'fore_L', h=.006)
part('shopbag', lambda P: handles(P, .635, .075), (gl[0] - .02, gl[1] - .10, .62), (gl[0] + .02, gl[1] + .10, gl[2] + .02), 'acc', 'fore_L', h=.003)
part('docs', lambda P: rbox(P, gl + [-.004, -.035, -.015], (.005, .052, .070), .003), gl - [.02, .10, .10], gl + [.02, .03, .07], 'paper', 'fore_L', h=.0025)
part('docs', lambda P: rbox(P, gl + [.004, -.045, .000], (.0022, .044, .090), .001), gl - [.01, .11, .10], gl + [.02, .02, .11], 'card', 'fore_L', h=.002)


# tongkat lansia: tegak ke lantai pada sikap `ELDER`, lalu dikembalikan ke pose diam supaya bisa ditempel ke lengan bawah kanan
def cane():
    rx = lambda a: Matrix.Rotation(a, 4, 'X')
    at = lambda q, a: Matrix.Translation(Vector(q)) @ rx(a) @ Matrix.Translation(-Vector(q))
    M = at((0, 0, HIP_Z), .22) @ at(side(SH, -1), -.30) @ at(side(EL, -1), -.25); I = M.inverted(); g = M @ Vector(gr)
    return [np.array(I @ Vector(q)) for q in ((g.x, g.y, g.z), (g.x - .015, g.y - .02, .012), (g.x, g.y - .062, g.z + .004), (g.x, g.y + .055, g.z))]


CN = cane(); lo_, hi_ = np.min(CN, 0) - .03, np.max(CN, 0) + .03
part('tongkat', lambda P: cap(P, CN[0], CN[1], .0115, .0095), lo_, hi_, 'acc', 'fore_R', .0045)
part('tongkat', lambda P: cap(P, CN[2], CN[3], .014, .014), lo_, hi_, 'acc', 'fore_R', .0045)


# ---------------------------------------------------------------- anggaran segitiga
# per simpul, satu baris angka per potongan (urut seperti dipanggil di atas): (pemain, kerumunan dekat, sedang, jauh); 0 = tidak dibuat.
# Sasaran satu orang berbusana lengkap: pemain dan tokoh <= 5.000, kerumunan sekitar 3.000 / 1.500 / 400.
TIER = {'pemain': 0, 'lod0': 1, 'lod1': 2, 'lod2': 3}
SL = (160, 130, 80, 16)
TRIS = {
    'body': [(0, 820, 440, 110), (340, 230, 120, 36), (200, 100, 50, 10), (200, 100, 50, 10), (880, 0, 0, 0), (320, 0, 0, 0)],
    'hair': [(400, 260, 110, 26)], 'hair_short': [(330, 220, 100, 24)], 'hair_medium': [(400, 260, 110, 26)],
    'hijab_travel': [(620, 0, 0, 0)], 'hijab_short': [(660, 520, 320, 64)], 'hijab': [(720, 560, 340, 70)], 'hijab_square': [(740, 0, 0, 0)],
    'hijab_waist': [(760, 0, 0, 0)], 'hijab_long': [(800, 640, 400, 84)],
    'izar': [(680, 640, 420, 90), (28, 0, 0, 0)], 'rida': [(850, 680, 430, 110), (22, 0, 0, 0), (8, 0, 0, 0)], 'rida_idtiba': [(980, 680, 430, 110), (22, 0, 0, 0), (8, 0, 0, 0)],
    'sandal': [(46, 0, 0, 0), (76, 0, 0, 0), (60, 0, 0, 0)] * 2, 'belt': [(110, 0, 0, 0), (96, 0, 0, 0)], 'kopiah': [(170, 120, 64, 18)],
    'robe_m': [(1040, 700, 420, 100), SL, SL], 'robe_f': [(1000, 700, 395, 100), SL, SL], 'shirt': [(700, 480, 264, 70), SL, SL], 'pants': [(600, 440, 280, 70)],
    'vest': [(560, 360, 205, 60)], 'idcard': [(30, 14, 14, 0), (12, 0, 0, 0), (68, 36, 24, 0)], 'idcard_f': [(30, 14, 14, 0), (12, 0, 0, 0)],
    'bag': [(180, 90, 52, 0), (54, 34, 24, 0)], 'bag_f': [(130, 70, 40, 0), (54, 34, 24, 0)], 'bag_i': [(54, 34, 24, 0)], 'tongkat': [(70, 40, 24, 10), (40, 24, 12, 0)],
    'flag': [(50, 0, 0, 0), (110, 0, 0, 0)], 'cup': [(80, 0, 0, 0)], 'backpack': [(260, 0, 0, 0), (160, 0, 0, 0)], 'backpack_out': [(260, 0, 0, 0), (160, 0, 0, 0)],
    'handbag': [(120, 0, 0, 0), (60, 0, 0, 0)], 'shopbag': [(80, 0, 0, 0), (60, 0, 0, 0)], 'docs': [(12, 0, 0, 0), (12, 0, 0, 0)],
}
CLOTH = ('cloth', 'hijab', 'vest')


# ---------------------------------------------------------------- bangun semua simpul
def ao(p, nrm, trees, n=28, far=.16, lift=.005):
    """bayangan lipatan: bagian arah pandang yang tertutup permukaan di sekitarnya"""
    g = (1 + 5 ** .5) / 2; i = np.arange(n) + .5; z = i / n; r = np.sqrt(1 - z * z); a = TAU * i / g
    D = np.stack([r * np.cos(a), r * np.sin(a), z], 1); out = np.empty(len(p))
    for k in range(len(p)):
        w = nrm[k]; u = np.cross(w, [0, 0, 1] if abs(w[2]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(w, u)
        o = Vector(p[k] + w * lift); s = 0; tot = 0
        for d in D:
            q = Vector(u * d[0] + v * d[1] + w * d[2]); tot += d[2]
            for t in trees:
                h = t.ray_cast(o, q, far)
                if h[0] is not None: s += d[2] * (1 - h[3] / far); break
        out[k] = 1 - s / tot
    return out


# ---------------------------------------------------------------- gambar lipatan
# simpul yang lipatan, jahitan dan kerutnya dipanggang ke gambar `lipatan_<simpul>.webp` (R, G = arah normal; B = keteduhan lipatan)
FOLDS = {'izar': 1024, 'rida': 1024, 'rida_idtiba': 1024, 'robe_m': 1024, 'robe_f': 1024}


def bake_folds(node, me, fns, piece):
    """bandingkan permukaan kasar (segitiga) dengan bentuk asli yang halus: selisih arahnya ditulis sebagai peta normal.
    Kerangka singgungnya sama dengan yang dihitung shader permainan (people/fabric.ts), jadi arah lipatannya tepat."""
    from PIL import Image
    n = FOLDS[node]; me.calc_loop_triangles(); uvl = me.uv_layers['UVMap'].uv
    pos = np.empty((n, n, 3)); nor = np.empty((n, n, 3)); T = np.empty((n, n, 3)); B = np.empty((n, n, 3)); who = np.full((n, n), -1)
    N_ = np.array([c.vector[:] for c in me.corner_normals])
    for t in me.loop_triangles:
        k = piece[t.polygon_index]
        if k < 0: continue
        uv = np.array([uvl[l].vector[:] for l in t.loops]); uv[:, 1] = 1 - uv[:, 1]; p = np.array([me.vertices[v].co[:] for v in t.vertices]); m = N_[list(t.loops)]
        px = uv * n - .5; lo = np.maximum(np.floor(px.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(px.max(0)).astype(int) + 2, n)
        e0, e1 = px[1] - px[0], px[2] - px[0]; det = e0[0] * e1[1] - e0[1] * e1[0]
        if abs(det) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); q0, q1 = X - px[0, 0], Y - px[0, 1]
        b = (q0 * e1[1] - q1 * e1[0]) / det; c = (e0[0] * q1 - e0[1] * q0) / det; a = 1 - b - c; w = np.stack([a, b, c], -1); ok = w.min(-1) > -.02
        if not ok.any(): continue
        w = np.clip(w[ok], 0, 1); w /= w.sum(1, keepdims=True); nn = w @ m; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        E0, E1, d0, d1 = p[1] - p[0], p[2] - p[0], uv[1] - uv[0], uv[2] - uv[0]
        k1, k0 = np.cross(E1, nn), np.cross(nn, E0)
        t_, b_ = k1 * d0[0] + k0 * d1[0], k1 * d0[1] + k0 * d1[1]; sc_ = 1 / np.sqrt(np.maximum(np.maximum((t_ * t_).sum(1), (b_ * b_).sum(1)), 1e-20))[:, None]
        yy, xx = Y[ok], X[ok]; pos[yy, xx] = w @ p; nor[yy, xx] = nn; T[yy, xx] = t_ * sc_; B[yy, xx] = b_ * sc_; who[yy, xx] = k
    out = np.zeros((n, n, 3)); out[..., 2] = 1; tall = np.ones((n, n))
    for k, fn in enumerate(fns):
        iy, ix = np.nonzero(who == k)
        for j in range(0, len(iy), 60000):
            y, x = iy[j:j + 60000], ix[j:j + 60000]; p = pos[y, x]; m = nor[y, x]; q = p.copy()
            for _ in range(5):   # turun ke permukaan halus sepanjang arah normalnya
                q = q - np.clip(fn(q), -.008, .008)[:, None] * m
            far = np.linalg.norm(q - p, axis=1) > .03; q[far] = p[far]
            g = grad(fn, q, .0011); bad = (g * m).sum(1) < .15; g[bad] = m[bad]
            M_ = np.stack([T[y, x], B[y, x], m], -1); v = np.linalg.solve(M_ + np.eye(3) * 1e-9, g[..., None])[..., 0]
            v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); v[v[:, 2] < .1] = (0, 0, 1); out[y, x] = v
            tall[y, x] = 1 - np.mean([np.clip((h * .62 - fn(q + g * h)) / (h * .62), 0, 1) for h in (.007, .016, .032)], 0)
    # tepi pulau UV dilebarkan supaya tidak ada garis pada gambar yang diperkecil
    have = who >= 0; img = np.concatenate([out[..., :2] * .5 + .5, tall[..., None]], -1)
    for _ in range(14):
        acc = np.zeros_like(img); cnt = np.zeros((n, n, 1))
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            h = np.roll(have, (dy, dx), (0, 1)); acc += np.roll(img, (dy, dx), (0, 1)) * h[..., None]; cnt += h[..., None]
        new = ~have & (cnt[..., 0] > 0); img[new] = (acc / np.maximum(cnt, 1))[new]; have = have | new
    img[~have] = (.5, .5, 1)
    Image.fromarray((np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/lipatan_{node}.webp', quality=88, method=6)
    print('LIPATAN', node, f'{(who >= 0).mean():.0%} gambar terpakai', f'{time.time() - T0:.0f}s', flush=True)


def unwrap(o, faces):
    """buka permukaan kain menjadi gambar datar; sisi rumbai sudah punya koordinatnya sendiri"""
    bpy.context.view_layer.objects.active = o
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['UVMap']
    for q, on in ((o.data.vertices, False), (o.data.edges, False)): q.foreach_set('select', [on] * len(q))
    o.data.polygons.foreach_set('select', faces.tolist()); o.data.update()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.008, area_weight=.3, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')


def build(tier):
    """tier: pemain | lod0 | lod1 | lod2 (tiga yang terakhir untuk kerumunan, nama simpulnya berakhiran tingkatnya)"""
    objs = []; crowd = tier != 'pemain'
    for node, ps in PARTS.items():
        if ONLY and node not in ONLY: continue
        V, F, N, W, MI, base = [], [], [], [], [], 0; mats = []; PI_, RUV = [], []
        for i, p in enumerate(ps):
            want = TRIS[node][i][TIER[tier]]
            if not want: continue
            if 'ribbon' in p:   # rumbai: pita selebar dua titik
                a, b_, along = p['ribbon'](); k = len(a); v = np.concatenate([a, b_]); j = np.arange(k - 1)
                f = np.concatenate([np.stack([j, j + k, j + 1], 1), np.stack([j + 1, j + k, j + k + 1], 1)]); nm = np.zeros_like(v)
                for c in range(3): np.add.at(nm, f[:, c], np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]))
                nm /= np.maximum(np.linalg.norm(nm, axis=1, keepdims=True), 1e-12)
                if ((v - [0, 0, 0])[:, :2] * nm[:, :2]).sum() < 0: f = f[:, ::-1]; nm = -nm
                if p['mat'] not in mats: mats.append(p['mat'])
                V.append(v); F.append(f + base); N.append(nm); W.append(weights(v, p['kind'])); MI.append(np.full(len(f), mats.index(p['mat']))); PI_.append(np.full(len(f), -1)); base += len(v)
                RUV.append(np.concatenate([np.stack([along, np.zeros(k)], 1), np.stack([along, np.ones(k)], 1)])); continue
            key = (node, i); RUV.append(None)
            if key not in DENSE:
                DENSE[key] = surf(p['fn'], p['lo'], p['hi'], p['h'])
            v, f = decimate(*DENSE[key], want)
            nm = grad(p['whole'], v, {'pemain': .0045, 'lod0': .006, 'lod1': .008, 'lod2': .014}[tier])
            # tingkat jauh: kain digembungkan sedikit supaya badan di baliknya tidak menembus sisi-sisinya yang besar
            if p['mat'] in CLOTH and tier in ('lod1', 'lod2'): v = v + nm * (.004 if tier == 'lod1' else .012)
            # arah sisi harus sama dengan arah normal
            fn_ = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); flip = np.einsum('ij,ij->i', fn_, nm[f].mean(1)) < 0
            if flip.mean() > .5: f = f[:, ::-1]
            lab = p['mat'](v[f].mean(1)) if callable(p['mat']) else np.full(len(f), p['mat'], object)
            for m in dict.fromkeys(lab):
                if m not in mats: mats.append(m)
            V.append(v); F.append(f + base); N.append(nm); W.append(weights(v, p['kind'])); MI.append(np.array([mats.index(m) for m in lab])); PI_.append(np.full(len(f), i)); base += len(v)
        if not V: continue
        RUV = np.concatenate([np.zeros((len(v), 2)) if r is None else r for v, r in zip(V, RUV)])
        V, F, N, W, MI, PI_ = map(np.concatenate, (V, F, N, W, MI, PI_))
        if crowd:   # jari orang di kerumunan terlalu kecil untuk digerakkan sendiri: ikut telapaknya
            for q in 'LR': W[:, BI['palm_' + q]] += W[:, BI['jari_' + q]]; W[:, BI['jari_' + q]] = 0
        # paling banyak empat tulang per titik
        o4 = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o4, 0, 1); W /= W.sum(1, keepdims=True)
        dv, df, b = [], [], 0
        for i in range(len(ps)):
            if (node, i) in DENSE: a, c = DENSE[(node, i)]; dv.append(a); df.append(c + b); b += len(a)
        tree = BVHTree.FromPolygons(np.concatenate(dv).tolist(), np.concatenate(df).tolist())
        A = np.clip(ao(V, N, [tree], 14, lift=.018) if crowd else ao(V, N, [tree]), 0, 1); A = .34 + .66 * A ** 1.15
        name = node + (f'_{tier}' if crowd else ''); me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.update()
        me.polygons.foreach_set('use_smooth', [True] * len(F)); me.polygons.foreach_set('material_index', MI.tolist())
        for m in mats: me.materials.append(M[m])
        me.normals_split_custom_set_from_vertices(N.tolist())
        ca = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.stack([A, A, A, np.ones_like(A)], 1).ravel())
        me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if tier == 'pemain' and node in FOLDS:
            uv = me.uv_layers.new(name='UVMap'); q = RUV[F.reshape(-1)]; q[:, 1] = 1 - q[:, 1]; uv.uv.foreach_set('vector', q.ravel())
            unwrap(o, PI_ >= 0); me = o.data; got = np.empty(len(F) * 6); me.uv_layers['UVMap'].uv.foreach_get('vector', got)
            got = got.reshape(-1, 2); rib = np.repeat(PI_ < 0, 3); got[rib] = q[rib]; me.uv_layers['UVMap'].uv.foreach_set('vector', got.ravel())   # koordinat rumbai dikembalikan
            bake_folds(node, me, [p.get('fine') for p in ps], PI_)
        for i, bn in enumerate(BONES):
            idx = np.nonzero(W[:, i] > .004)[0]
            if len(idx):
                g = o.vertex_groups.new(name=bn)
                for j in idx: g.add([int(j)], float(W[j, i]), 'REPLACE')
        objs.append(o)
    print('BANGUN', tier, {o.name: len(o.data.polygons) for o in objs}, 'total', sum(len(o.data.polygons) for o in objs), f'{time.time() - T0:.0f}s', flush=True)
    return objs


for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene


# ---------------------------------------------------------------- rangka
def make_rig():
    ad = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', ad); sc.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    J = {'hips': ((0, 0, HIP_Z), (0, 0, WAIST), None), 'torso': ((0, 0, WAIST), (0, 0, NECK), 'hips'), 'head': ((0, .014, NECK), (0, .014, TOPZ), 'torso'), 'skirt': ((0, 0, HIP_Z), (0, 0, .5), 'hips')}
    for s, n in ((1, 'L'), (-1, 'R')):
        J['arm_' + n] = (side(SH, s), side(EL, s), 'torso'); J['fore_' + n] = (side(EL, s), side(WR, s), 'arm_' + n)
        J['palm_' + n] = (side(WR, s), side(WR, s) + [0, 0, -.10], 'fore_' + n)
        J['jari_' + n] = (side(WR, s) + [s * .002, 0, -.090], side(WR, s) + [s * .002, 0, -.16], 'palm_' + n)
        J['leg_' + n] = (side(HJ, s), side(KN, s), 'hips'); J['shin_' + n] = (side(KN, s), side(AN, s), 'leg_' + n)
        J['foot_' + n] = (side(AN, s), side(AN, s) + [0, -.12, -.05], 'shin_' + n)
    for name in BONES:
        eb = ad.edit_bones.new(name); eb.head = Vector(J[name][0]); eb.tail = Vector(J[name][1])
    for name in BONES:
        if J[name][2]: ad.edit_bones[name].parent = ad.edit_bones[J[name][2]]
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig


def bind(rig, objs):
    for o in objs:
        o.parent = rig; md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig


# ---------------------------------------------------------------- gerakan
from mathutils import Matrix, Quaternion
FPS = 30
sc.render.fps = FPS
qx = lambda a: Quaternion((1, 0, 0), a)
def Q(r): return r if isinstance(r, Quaternion) else Euler(r, 'XYZ').to_quaternion()
def about(p, q): return Matrix.Translation(p) @ q.to_matrix().to_4x4() @ Matrix.Translation(-Vector(p))


def torso_space(o, loc):
    """matriks badan (tulang torso) untuk pose `o`"""
    return Matrix.Translation(loc) @ about(Vector((0, 0, HIP_Z)), Q(o.get('hips', (0, 0, 0)))) @ about(Vector((0, 0, WAIST)), Q(o.get('torso', (0, 0, 0))))


def reach(o, loc, sfx, target, pole=(0, .3, -1), twist=0.0, grip=.8):
    """lengan menjangkau `target` (titik genggam tangan, ruang dunia): sudut bahu dan siku dihitung, siku mengarah ke `pole`"""
    s = 1 if sfx == 'L' else -1
    a, b, c = Vector(side(SH, s)), Vector(side(EL, s)), Vector(side(WR, s) + (GRIP(s) - side(WR, s)) * grip)
    T = torso_space(o, loc).inverted() @ Vector(target); la, lb = (b - a).length, (c - b).length
    d = T - a; L = min(d.length, (la + lb) * .999); u = d.normalized(); T = a + u * L
    pv = Vector((pole[0] * s, pole[1], pole[2])); pv = (pv - u * pv.dot(u)).normalized()
    x = (la * la - lb * lb + L * L) / (2 * L); y = math.sqrt(max(0, la * la - x * x)); E = a + u * x + pv * y
    qa = (b - a).rotation_difference(E - a); w = (T - E).normalized()
    qb = Quaternion(w, twist * s) @ (c - b).rotation_difference(w)
    o['arm_' + sfx] = qa; o['fore_' + sfx] = qa.inverted() @ qb
    return o


def palm_flat(o, loc, sfx, wrist, pole, turn=0.0, pitch=.13):
    """telapak rata di lantai, jari ke depan (kiblat) dan sedikit berputar `turn` ke luar. Putaran telapak dibagi: lengan bawah memutar, pergelangan menekuk"""
    s = 1 if sfx == 'L' else -1; reach(o, loc, sfx, wrist, pole, 0, 0)
    # diam: jari ke bawah (-Z), telapak ke arah paha (-s X). Tujuan: jari ke -Y, telapak ke -Z
    r0 = Matrix((Vector((0, 0, -1)), Vector((-s, 0, 0)), Vector((0, 0, -1)).cross(Vector((-s, 0, 0))))).transposed()
    f = Vector((s * S(turn) * C(pitch), -C(turn) * C(pitch), -S(pitch))); n = Vector((0, 0, -1)); n = (n - f * n.dot(f)).normalized()   # pangkal telapak lebih tebal dari jari: telapak menunduk sedikit
    r1 = Matrix((f, n, f.cross(n))).transposed(); want = (r1 @ r0.inverted()).to_quaternion()
    T = torso_space(o, loc).to_quaternion(); up = T @ o['arm_' + sfx]; ax = Vector(side(WR, s) - side(EL, s)).normalized(); best = None
    for i in range(-60, 61):
        fo = o['fore_' + sfx] @ Quaternion(ax, i * .05); p = (up @ fo).inverted() @ want
        if p.w < 0: p.negate()
        if best is None or p.angle + abs(i) * .004 < best[0]: best = (p.angle + abs(i) * .004, fo, p)
    o['fore_' + sfx], o['palm_' + sfx] = best[1], best[2]; o['jari_' + sfx] = Quaternion((0, 1, 0), -s * (.30 + pitch))   # jari diluruskan dari lengkung santainya
    return o


THIGH, SHIN = float(HJ[2] - KN[2]), float(KN[2] - AN[2])


def ground(o):
    """turunnya pinggul supaya kaki yang paling bawah tetap di lantai"""
    e = []
    for n in 'LR':
        a = Q(o.get('leg_' + n, (0, 0, 0))).to_euler().x; k = Q(o.get('shin_' + n, (0, 0, 0))).to_euler().x
        e.append(THIGH * C(a) + SHIN * C(a + k))
    return max(e) - THIGH - SHIN


def arms(l, r, bl=.22, br=.22):
    """ayunan bahu kiri/kanan dan tekukan siku (radian; negatif = ke depan)"""
    return {'arm_L': (l, 0, 0), 'fore_L': (-bl, 0, 0), 'arm_R': (r, 0, 0), 'fore_R': (-br, 0, 0)}


def gait(t, leg, arm, yaw, lean, knee, elbow, extra=None):
    f = TAU * t; o = {}
    for n, s in (('L', 1), ('R', -1)):
        a = -leg * s * S(f) - .05; k = .07 + knee * max(0, s * C(f + .35)) ** 1.5
        o['leg_' + n] = (a, 0, 0); o['shin_' + n] = (k, 0, 0); o['foot_' + n] = (-(a + k) * (.75 if k < .3 else .35), 0, 0)
        w = arm * s * S(f); o['arm_' + n] = (w + .04, 0, 0); o['fore_' + n] = (-elbow - .45 * max(0, -w), 0, 0)
    o.update({'hips': (lean, .018 * S(f), -yaw * S(f)), 'torso': (0, -.022 * S(f), yaw * 1.9 * S(f)), 'head': (-lean * .5, 0, -yaw * .8 * S(f))}); o.update(extra or {})
    return o, (.012 * C(f), 0, ground(o))


def still(o, dz=None):
    o.setdefault('shin_L', (.04, 0, 0)); o.setdefault('shin_R', (.04, 0, 0)); o.setdefault('leg_L', (-.02, 0, 0)); o.setdefault('leg_R', (-.02, 0, 0))
    o.setdefault('foot_L', (-.02, 0, 0)); o.setdefault('foot_R', (-.02, 0, 0))
    return o, (0, 0, ground(o) if dz is None else dz)


def breathe(t, k=1): return (.008 * k * S(TAU * t * 2), 0, 0)
def hands(o, loc, **kw):
    for n, v in kw.items(): reach(o, loc, n, *v)
    return o, loc


ACTIONS = []
CLIPS = []
def clip(name, frames, fn): CLIPS.append((name, frames, fn))


def play(rig, name, frames, fn):
    a = bpy.data.actions.new(name); rig.animation_data.action = a; last = {}
    for f in range(0, frames + 1, 2):
        o, loc = fn(f / frames)
        for pb in rig.pose.bones:
            Mb = pb.bone.matrix_local.to_3x3(); q = (Mb.inverted() @ Q(o.get(pb.name, (0, 0, 0))).to_matrix() @ Mb).to_quaternion()
            if pb.name in last and last[pb.name].dot(q) < 0: q.negate()
            last[pb.name] = q.copy(); pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f + 1)
        hb = rig.pose.bones['hips']; hb.location = hb.bone.matrix_local.to_3x3().inverted() @ Vector(loc); hb.keyframe_insert('location', frame=f + 1)
    ACTIONS.append((name, a))


Y = lambda s, y, z: (s, y, z)
# lansia: badan membungkuk, langkah pendek, tangan kanan bertumpu pada tongkat. Sudutnya sama dengan sikap `elder` di kerumunan (people/Figures.tsx).
ELDER = dict(lean=.22, arm=-.30, fore=-.25)


def elder(t, walk):
    f = TAU * t; w = S(f) if walk else 0
    o = gait(t, .20, .14, .03, 0, .42, .25)[0] if walk else still({})[0]
    o.update({'hips': (0, .012 * w, -.02 * w), 'torso': (ELDER['lean'] + (0 if walk else breathe(t)[0]), -.012 * w, .03 * w), 'head': (-.06, 0, 0 if walk else .10 * S(f)),
              'arm_R': (ELDER['arm'] - .10 * w, 0, 0), 'fore_R': (ELDER['fore'], 0, 0), 'arm_L': (-.16 + .12 * w, 0, 0), 'fore_L': (-.34, 0, 0)})
    if walk: o['leg_L'], o['leg_R'] = [(o[k][0] - .06, 0, 0) for k in ('leg_L', 'leg_R')]
    else: o.update({n + s: (v, 0, 0) for s in 'LR' for n, v in (('leg_', -.12), ('shin_', .24), ('foot_', -.12))})
    return o, (0, 0, ground(o))


clip('IdleL', 120, lambda t: elder(t, False))
clip('WalkL', 36, lambda t: elder(t, True))
# mendorong kursi roda: kedua tangan di gagang (letaknya sama dengan kursi_roda.glb, pendorong 0,75 m di belakang pusat kursi)
PUSHH = lambda s: (s * .225, -.43, .93)
clip('Push', 30, lambda t: hands(*gait(t, .34, 0, .02, .07, .85, .22), L=(PUSHH(1), (.5, .6, -1), .4), R=(PUSHH(-1), (.5, .6, -1), .4)))
clip('PushR', 30, lambda t: hands(*gait(t, .30, 0, .02, .06, .62, .22), L=(PUSHH(1), (.5, .6, -1), .4), R=(PUSHH(-1), (.5, .6, -1), .4)))
clip('PushIdle', 60, lambda t: hands(*still({'head': (.06, 0, .06 * S(TAU * t))}), L=(PUSHH(1), (.5, .6, -1), .4), R=(PUSHH(-1), (.5, .6, -1), .4)))
clip('Walk', 30, lambda t: gait(t, .40, .40, .05, .02, .95, .22))
clip('WalkR', 30, lambda t: gait(t, .33, .34, .05, .02, .66, .22))
clip('Jog', 20, lambda t: gait(t, .72, .75, .08, .10, 1.45, 1.35))
clip('JogR', 20, lambda t: gait(t, .52, .62, .07, .08, 1.05, 1.25))
clip('CarryBag', 30, lambda t: gait(t, .44, .36, .04, .02, .90, .20, {'arm_L': (-.06, -.05, 0), 'fore_L': (-.05, 0, 0)}))
clip('CarryBagR', 30, lambda t: gait(t, .36, .34, .04, .02, .70, .20, {'arm_L': (-.06, -.05, 0), 'fore_L': (-.05, 0, 0)}))
clip('Idle', 120, lambda t: still({**arms(.03 + .02 * S(TAU * t), .03 - .02 * S(TAU * t)), 'torso': breathe(t), 'head': (.02, 0, .10 * S(TAU * t)), 'hips': (0, .010 * S(TAU * t), 0)}))
clip('Wait', 120, lambda t: still({**arms(.04, .04, .3, .26), 'torso': (breathe(t)[0], 0, .06 * S(TAU * t)), 'head': (.04, 0, .42 * S(TAU * t)), 'hips': (0, .022 * S(TAU * t), .05 * S(TAU * t))}))
clip('TurnLeft', 30, lambda t: still({**arms(.05, .05), 'hips': (0, 0, .5 * S(PI * t)), 'head': (0, 0, .35 * S(PI * t)), 'leg_L': (-.14 * abs(S(TAU * t)), 0, 0), 'shin_L': (.30 * abs(S(TAU * t)), 0, 0)}))
clip('TurnRight', 30, lambda t: still({**arms(.05, .05), 'hips': (0, 0, -.5 * S(PI * t)), 'head': (0, 0, -.35 * S(PI * t)), 'leg_R': (-.14 * abs(S(TAU * t)), 0, 0), 'shin_R': (.30 * abs(S(TAU * t)), 0, 0)}))


def talk(t):
    w = S(TAU * t * 3); v = S(TAU * t * 2 + 1)
    o = {'torso': (.02, 0, .05 * S(TAU * t)), 'head': (.05 * w * .6, 0, .14 * S(TAU * t))}
    return hands(*still(o), R=((-.20 - .03 * w, -.33, 1.13 + .06 * w),), L=((.19, -.24 - .02 * v, 1.02 + .05 * v),))


clip('Talk', 90, talk)
clip('Point', 60, lambda t: hands(*still({'torso': (0, 0, -.10), 'head': (0, 0, -.18), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)}), R=((-.30, -.55, 1.36 + .015 * S(TAU * t)), (0, .2, -1), -1.2)))
clip('Wave', 40, lambda t: hands(*still({'torso': (0, .03 * S(TAU * t * 2), 0), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)}), R=((-.34 + .07 * S(TAU * t * 2), -.18, 1.66), (-.4, .1, -1), 0)))
clip('RaiseFlag', 60, lambda t: still({'arm_R': (-.62 + .03 * S(TAU * t), 0, 0), 'fore_R': (-.92, 0, 0), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0), 'head': (0, 0, .12 * S(TAU * t))}))
clip('Shopping', 90, lambda t: hands(*still({'torso': (.12, 0, -.05), 'head': (.18 + .05 * S(TAU * t * 2), 0, -.10), 'arm_L': (-.05, 0, 0), 'fore_L': (-.25, 0, 0)}), R=((-.20, -.42 - .06 * S(TAU * t * 2), 1.08 + .05 * S(TAU * t * 2)),)))
SITZ = -.40


def sit(k=1.0, head=0.0):
    o = {'leg_L': (-PI / 2 * k, 0, .05 * k), 'leg_R': (-PI / 2 * k, 0, -.05 * k), 'shin_L': (PI / 2 * k, 0, 0), 'shin_R': (PI / 2 * k, 0, 0), 'skirt': (-PI / 2 * k, 0, 0), 'torso': (-.04 * k, 0, 0), 'head': (.06 * k, 0, head)}
    loc = (0, .06 * k, ground(o) if k < 1 else SITZ)
    a = hands(dict(o), loc, L=((.12, -.24, .60),), R=((-.12, -.24, .60),))[0]
    for n in ('arm_L', 'fore_L', 'arm_R', 'fore_R'): o[n] = Quaternion().slerp(a[n], k)
    return o, loc


clip('Sit', 60, lambda t: sit(1.0, .10 * S(TAU * t)))
clip('StandUp', 24, lambda t: sit(1 - t))
clip('BoardBus', 30, lambda t: gait(t, .44, .26, .03, .06, 1.15, .22, {'arm_R': (-.75, 0, 0), 'fore_R': (-.45, 0, 0)}))
PULLH = (-.285, .27, .80)      # tangan kanan memegang gagang koper di belakang (sama dengan letak koper di render/Character.tsx)


def pull(base):
    o, loc = base
    return hands(o, loc, R=(PULLH, (-.3, 1, -.2), 0))


clip('HoldSuitcase', 120, lambda t: pull(still({'head': (0, 0, .10 * S(TAU * t)), 'torso': breathe(t), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)})))
clip('PullSuitcase', 30, lambda t: pull(gait(t, .44, .38, .02, .05, .90, .22)))
clip('PullSuitcaseR', 30, lambda t: pull(gait(t, .36, .34, .02, .05, .70, .22)))
clip('ExitBus', 30, lambda t: gait(t, .38, .18, .03, -.03, .85, .22, {'arm_L': (-.70, 0, 0), 'fore_L': (-.5, 0, 0), 'head': (.2, 0, 0)}))
clip('UseLift', 60, lambda t: hands(*still({'head': (.06, 0, -.08), 'torso': (.03, 0, .04), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)}), R=((-.20, -.44 - .05 * max(0, S(TAU * t * 2)), 1.17), (-.3, .1, -1), -1.2)))
clip('OpenDoor', 40, lambda t: hands(*still({'torso': (.08 * S(PI * t), 0, -.12 * S(PI * t)), 'head': (.08, 0, 0), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)}), R=((-.20, -.42 + .10 * S(TAU * t), 1.02), (-.4, .2, -1), -1.0)))
clip('CheckIn', 90, lambda t: hands(*still({'torso': (.04, 0, 0), 'head': (.08 + .06 * S(TAU * t * 2), 0, .06 * S(TAU * t)), 'arm_R': (.02, 0, 0), 'fore_R': (-.3, 0, 0)}), L=((.14, -.40 - .03 * S(TAU * t * 2), 1.10), (.3, .2, -1), .6)))
clip('Manifest', 120, lambda t: hands(*still({'head': (.32, 0, .12 * S(TAU * t))}), L=((.10, -.32, 1.10), (.3, .2, -1), .8), R=((-.04 + .02 * S(TAU * t * 4), -.32, 1.13 + .03 * S(TAU * t * 4)), (-.4, .2, -1), -.9)))
clip('Brief', 120, lambda t: hands(*still({'torso': (.02, 0, .10 * S(TAU * t)), 'head': (0, 0, .38 * S(TAU * t))}), R=((-.22 - .05 * S(TAU * t * 3), -.36, 1.18 + .07 * S(TAU * t * 3)),), L=((.22 + .04 * S(TAU * t * 3 + 2), -.32, 1.12 + .06 * S(TAU * t * 3 + 2)),)))


def drink(t):
    """minum: tangan kanan mengangkat gelas ke depan wajah, kepala sedikit menengadah, lalu turun lagi"""
    k = min(1, t / .25) if t < .7 else max(0, (1 - t) / .3); k = k * k * (3 - 2 * k)
    o, loc = still({'head': (-.16 * k, 0, 0), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)}); a = reach(dict(o), loc, 'R', (-.045, -.215, 1.455 + .006 * S(TAU * t * 3)), (-.8, -.2, -1))
    rest = {'arm_R': qx(.03), 'fore_R': qx(-.25)}
    for n in rest: o[n] = rest[n].slerp(a[n], k)
    return o, loc


clip('Drink', 96, drink)


# ilustrasi gerakan shalat (belum ditinjau pembimbing manasik)
def qiyam(t):
    o, loc = still({'head': (.24, 0, 0), 'torso': breathe(t)})
    return hands(o, loc, L=((.005, -.170, 1.135), (.6, .5, -1), 1.35), R=((-.005, -.195, 1.150), (-.6, .5, -1), 1.35))


def ruku(t):
    o, loc = still({'hips': (.35, 0, 0), 'torso': (1.10, 0, 0), 'head': (-.10, 0, 0), 'leg_L': (-.35, 0, 0), 'leg_R': (-.35, 0, 0), 'shin_L': (.02, 0, 0), 'shin_R': (.02, 0, 0), 'foot_L': (0, 0, 0), 'foot_R': (0, 0, 0)}, 0)
    return hands(o, (0, .06, 0), L=((.115, -.045, .515), (.5, 1, .2), 0), R=((-.115, -.045, .515), (-.5, 1, .2), 0))


HEADV = None


def sujud(t):
    """tujuh anggota sujud: dahi (dan hidung), kedua telapak, kedua lutut, ujung kedua kaki; siku terangkat dari lantai"""
    global HEADV
    if HEADV is None: HEADV = np.concatenate([DENSE[('body', 1)][0], np.ones((len(DENSE[('body', 1)][0]), 1))], 1); HEADV = HEADV[HEADV[:, 2] > 1.50]
    h = 1.50; loc = (0, .10, .480 - HIP_Z)
    def pose(b): return {'hips': (h, 0, 0), 'torso': (b, 0, 0), 'head': (1.88 - h - b, 0, 0)}
    def low(b):
        o = pose(b); M_ = torso_space(o, loc) @ about(Vector((0, .014, NECK)), Q(o['head'])); return (HEADV @ np.array(M_).T)[:, 2].min()
    a, b = .5, 1.5
    for _ in range(24): m = (a + b) / 2; a, b = (m, b) if low(m) > .004 else (a, m)
    o = pose(a)
    for n in 'LR': o['leg_' + n] = (-h - .02, 0, 0); o['shin_' + n] = (PI / 2 + .22, 0, 0); o['foot_' + n] = (.10, 0, 0)
    fy = (torso_space(o, loc) @ about(Vector((0, .014, NECK)), Q(o['head'])) @ Vector((0, -.09, 1.59))).y   # letak dahi
    for n, s in (('L', 1), ('R', -1)): palm_flat(o, loc, n, (s * .205, fy + .115, .026), (.75, .8, .40), .10)
    return o, loc


def julus(t):
    o = {'torso': (.05, 0, 0), 'head': (.22, 0, 0)}
    for n, s in (('L', 1), ('R', -1)): o['leg_' + n] = (-1.24, 0, s * .06); o['shin_' + n] = (2.80, 0, 0); o['foot_' + n] = (1.15, 0, 0)
    loc = (0, .10, .215 - HIP_Z)
    return hands(o, loc, L=((.11, -.22, .265),), R=((-.11, -.22, .265),))


clip('Qiyam', 60, qiyam)
clip('Ruku', 30, ruku)
clip('Sujud', 30, sujud)
clip('Julus', 30, julus)


def export(rig, objs, path, anim):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [rig, *objs]: o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_texcoords=anim, export_animations=anim, export_animation_mode='NLA_TRACKS',
                              export_force_sampling=True, export_optimize_animation_size=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    if anim: lean_clips(path)


def lean_clips(path):
    """buang jalur gerak pergelangan dari klip yang tidak memakainya (hanya Sujud yang menekuknya), serta skala dan posisi tulang
    yang tidak pernah berubah (hanya pinggul yang bergeser); isinya dibersihkan compress_minifig.mjs"""
    import json, struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); rest = b[20 + n:]
    palm = {i for i, x in enumerate(j['nodes']) if x.get('name', '').startswith(('palm_', 'jari_'))}
    hips = next(i for i, x in enumerate(j['nodes']) if x.get('name') == 'hips')
    for a in j['animations']:
        a['channels'] = [c for c in a['channels'] if (c['target'].get('node') not in palm or a['name'] == 'Sujud')
                         and (c['target']['path'] == 'rotation' or c['target']['path'] == 'translation' and c['target'].get('node') == hips)]
        used = sorted({c['sampler'] for c in a['channels']}); a['samplers'] = [a['samplers'][i] for i in used]
        for c in a['channels']: c['sampler'] = used.index(c['sampler'])
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(path, 'wb').write(b[:8] + struct.pack('<I', 20 + len(t) + len(rest)) + struct.pack('<I', len(t)) + b[16:20] + t + rest)


for crowd in ((True,) if CROWD_ONLY else (False,) if ONLY else (True, False)):
    objs = [o for t in (('lod0', 'lod1', 'lod2') if crowd else ('pemain',)) for o in build(t)]; rig = make_rig(); bind(rig, objs)
    if crowd:
        export(rig, objs, OUT + '/minifig_crowd.glb', False)
        for o in [*objs, rig]: bpy.data.objects.remove(o, do_unlink=True)
        for c in (bpy.data.meshes, bpy.data.armatures):
            for d in list(c): c.remove(d)
        continue
    rig.animation_data_create()
    for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
    for c in CLIPS: play(rig, *c)
    rig.animation_data.action = None
    for name, a in ACTIONS:
        tr = rig.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 1, a); st.name = name; tr.mute = True
    for pb in rig.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    bpy.ops.wm.save_as_mainfile(filepath=OUT + '/manusia.blend')
    export(rig, objs, OUT + '/minifig.glb', True)
print('SELESAI', f'{time.time() - T0:.0f}s')

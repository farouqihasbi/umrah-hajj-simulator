# Pembuat karakter manusia berproporsi nyata TANPA WAJAH untuk Umrah & Hajj Simulator.
#   python tools/blender/build_human.py <folder_keluaran> [nama_simpul,nama_simpul]
# Butuh Python 3.13 dengan: pip install bpy scikit-image   (Blender 5.x sebagai modul Python; tanpa antarmuka)
# Hasil: minifig.glb (pemain dan tokoh) dan minifig_crowd.glb (kerumunan, empat tingkat detail `_lod0..3`, tanpa klip).
# Nama berkas dipertahankan supaya tidak ada jalur aset yang berubah.
#
# Cara kerja: tiap bentuk ditulis sebagai fungsi jarak (SDF) memakai numpy, diubah menjadi permukaan (marching cubes), disederhanakan
# oleh Blender, lalu normalnya diambil dari bentuk asli yang halus. Bayangan lipatan (ambient occlusion) disimpan sebagai warna titik.
# Kerudung dan kain ihram tidak lewat SDF: lembarnya permukaan SubD/NURBS dari tools/rhino/jamaah.py (kelas Lembar) dan tools/rhino/ihram.py (kelas LembarBuka).
# Lipatan, jahitan dan kerut kain ihram, gamis, abaya dan kerudung dipanggang ke gambar `lipatan_<simpul>.webp` (bake_folds); anyaman handuk, rajutan kopiah,
# rumbai dan kancing digambar shader permainan (src/game/render/people/fabric.ts).
# Kepala SENGAJA polos: tidak ada mata, alis, hidung, mulut, janggut, kumis, atau kacamata. Jangan ditambahkan.
# Semua bentuk, rangka dan gerakan dibuat skrip ini, kecuali irama klip Salat: diambil dari gerakan karya sameka (CC BY 4.0; lihat ambil_gerak_salat.py
# dan docs/LISENSI-ASET.md). Tokoh aslinya tidak dipakai.
import bpy, bmesh, json, math, os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import langkah as LANGKAH
from mathutils import Vector, Euler, Matrix
from mathutils.bvhtree import BVHTree
from skimage.measure import marching_cubes
from scipy.interpolate import BSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
from scipy.spatial import cKDTree

OUT = sys.argv[1].rstrip('/')
# argumen kedua: nama bagian yang dibangun saja (pratinjau), `kerumunan` untuk hanya membuat model kerumunan, atau `tokoh` untuk hanya membuat model pemain dan tokoh
CROWD_ONLY, HERO_ONLY = sys.argv[2:3] == ['kerumunan'], sys.argv[2:3] == ['tokoh']
ONLY = set(sys.argv[2].split(',')) if len(sys.argv) > 2 and not CROWD_ONLY and not HERO_ONLY else None
S, C, TAU, PI = math.sin, math.cos, math.tau, math.pi
T0 = time.time()

# ---------------------------------------------------------------- ukuran badan (meter; menghadap -Y; kiri karakter = +X)
HIP_Z, WAIST, NECK, TOPZ = 0.90, 1.02, 1.43, 1.68
SH, EL, WR = np.array([.168, .012, 1.345]), np.array([.214, .022, 1.080]), np.array([.232, -.028, .846])
HJ, KN, AN = np.array([.088, 0, .885]), np.array([.096, -.008, .475]), np.array([.098, .022, .085])
HC = np.array([0, -.008, 1.560])     # pusat kepala
TO = np.array([.104, -.118, .014])   # pangkal jari kaki: tempat telapak menekuk saat tumit terangkat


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


def sd_trap(P, s, g=0.0): return cap(P, (s * .025, .026, 1.418), (s * .150, .016, 1.350), .040 + g, .046 + g)


def sd_leg(P, s, g=0.0):
    a, b, c = side(HJ, s), side(KN, s), side(AN, s)
    d = smin(cap(P, a, b, .088 + g, .054 + g), cap(P, b, c, .054 + g, .036 + g), .04)
    return smin(d, cap(P, b + [0, .018, -.05], b + [0, .022, -.2], .047 + g, .036 + g), .04)   # betis


def sd_foot(P, s, g=0.0):
    x = s * .1
    # bagian atas: tumit, punggung kaki yang menurun, ujung membulat; lalu sol setebal 1,8 cm yang sedikit lebih lebar daripada bagian atasnya
    d = smin(cap(P, (x, .046, .046), (x + s * .008, -.100, .030), .034 + g, .029 + g), ell(P, (x + s * .007, -.122, .027), (.041 + g, .060 + g, .027 + g)), .03)
    d = smin(d, cap(P, side(AN, s), (x, -.02, .058), .037 + g, .031 + g), .035); u, v = P[..., 0], P[..., 1]
    k = smin(np.hypot(u - x, v - .050) - .035, (np.hypot((u - x - s * .006) / .046, (v + .100) / .086) - 1) * .046, .05)
    return np.maximum(smin(d, smax(k - g, np.abs(P[..., 2] - .010) - .009, .003), .004), -P[..., 2] + .002)


def sd_head(P):
    """kepala dan leher polos: tengkorak, rahang dan dagu, tanpa fitur wajah"""
    d = sd_grid(P, *KEPALA_KISI)
    for s in (-1, 1):
        e = ell(P, HC + [s * .078, .016, -.018], (.012, .019, .032))
        e = smax(e, -ell(P, HC + [s * .091, .010, -.016], (.010, .011, .020)), .005)
        d = smin(d, e, .007)
    d = smin(d, cap(P, (0, .024, 1.38), (0, .018, 1.50), .053, .049), .022)
    for s in (-1, 1): d = smin(d, cap(P, (s * .020, -.030, 1.385), (s * .056, .020, 1.500), .012, .013), .018)   # otot leher dari tulang dada ke belakang telinga
    return d


# Lengan, tangan dan telapak kaki: permukaan NURBS dari Rhino (tools/rhino/tangan_kaki.py; ukurannya di tools/rhino/tangan_kaki.json)
NURBS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'rhino', 'out', 'tangan_kaki.json'), encoding='utf-8'))
# Kepala polos dan otot lengan: permukaan NURBS dari tools/rhino/tubuh.py (lengannya menggantikan yang di atas)
TUBUH = {q['n']: q for q in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'rhino', 'out', 'tubuh.json'), encoding='utf-8'))['permukaan']}
for q in NURBS['permukaan']:
    if q['n'] == 'lengan': q.update(TUBUH['lengan'])
for n, j in (('bahu', SH), ('siku', EL), ('pergelangan', WR)): assert np.allclose(np.array(NURBS['param']['sendi'][n]) * .001, j), f'letak {n} di tools/rhino/tangan_kaki.json berbeda dari rangka'


def nurbs_grid(q, h=.0025, pad=.02):
    """permukaan NURBS tertutup -> kisi jarak bertanda (negatif di dalam)"""
    C = np.array(q['p']).reshape(q['nu'], q['nv'], 3) * 1e-5; ku, kv = (np.pad(q[k], 1, 'edge') for k in ('ku', 'kv'))   # Rhino tidak menulis knot pertama dan terakhir (tidak berpengaruh)
    u, v = np.linspace(ku[q['du']], ku[q['nu']], 402)[1:-1], np.linspace(kv[q['dv']], kv[q['nv']], 160)
    def at(du, dv): return BSpline(kv, BSpline(ku, C, q['du'])(u, du).transpose(1, 0, 2), q['dv'])(v, dv).reshape(-1, 3)
    p = at(0, 0); n = np.cross(at(1, 0), at(0, 1)); n /= np.linalg.norm(n, axis=1, keepdims=True); n *= np.sign(((p - p.mean(0)) * n).sum())
    lo = p.min(0) - pad; size = np.ceil((p.max(0) + pad - lo) / h).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(size[i]) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    d, i = cKDTree(p).query(g, workers=-1); r = ((g - p[i]) * n[i]).sum(1)
    return lo, h, np.where(d < 2 * h, r, np.copysign(d, r)).reshape(size)


def sd_grid(P, lo, h, D):
    q = (P - lo) / h; c = np.clip(q, 0, np.array(D.shape) - 1)
    return map_coordinates(D, np.moveaxis(c, -1, 0), order=1) + np.linalg.norm(q - c, axis=-1) * h


GRIDS = {b: [(nurbs_grid(q), q['lebur'] * .001) for q in NURBS['permukaan'] if q['bagian'] == b] for b in ('tangan', 'kaki')}


KEPALA_KISI = nurbs_grid(TUBUH['kepala'])


def nurbs(P, b, s):
    """`tangan` (dari bahu sampai ujung jari) atau `kaki` (telapak dan jarinya) sebagai satu bentuk; kanan = cerminan kiri"""
    P = side(P, s); d = sd_grid(P, *GRIDS[b][0][0])
    for g, k in GRIDS[b][1:]: d = smin(d, sd_grid(P, *g), k)
    return d


# Jari tangan: SubD/NURBS dari tools/rhino/jari.py. Telapaknya tetap dari tangan_kaki.py; lengan, badan, dan tangan kerumunan yang jauh tetap memakai bentuk lama (`nurbs`).
JARI = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'rhino', 'out', 'jari.json'), encoding='utf-8'))['jari']


def jari_titik(nama, u, v):
    """titik pada permukaan jari kiri: `u` melingkar (0 depan, .25 punggung, .5 belakang, .75 telapak), `v` dari pangkal (0) ke ujung (1)"""
    q = JARI[nama]; m, n = q['baris'], q['kolom']; C = np.array(q['titik']).reshape(m, n, 3) * 1e-5; C = np.concatenate([C, C[:, :3]], 1)
    kv = np.r_[[0] * 4, np.arange(1, m - 3), [m - 3] * 4]; a = BSpline(kv, C, 3)(np.asarray(v, float) * (m - 3)); ku = np.arange(n + 7) - 3.0
    return BSpline(ku, a.transpose(1, 0, 2), 3)((np.asarray(u, float) * n - 1) % n).transpose(1, 0, 2)


def jari_kisi(nama, h=.0015, pad=.012):
    """satu jari -> kisi jarak bertanda"""
    p = jari_titik(nama, np.arange(64) / 64, np.linspace(0, .999, 160)); n = np.cross(np.roll(p, -1, 1) - np.roll(p, 1, 1), np.gradient(p, axis=0)).reshape(-1, 3); q = p.reshape(-1, 3)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); n *= np.sign(((q - np.repeat(p.mean(1), 64, 0)) * n).sum()); c = p.mean(1)
    for i, j in ((0, 3), (-1, -4)):   # kedua ujung tabungnya ditutup
        w = c[i] - c[j]; k = np.linspace(0, .97, 9)[:, None, None]; t = (c[i] + (p[i] - c[i]) * k).reshape(-1, 3); q = np.concatenate([q, t]); n = np.concatenate([n, np.tile(w / np.linalg.norm(w), (len(t), 1))])
    lo = q.min(0) - pad; size = np.ceil((q.max(0) + pad - lo) / h).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(size[i]) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); d, i = cKDTree(q).query(g, workers=-1); r = ((g - q[i]) * n[i]).sum(1)
    return lo, h, np.where(d < 2 * h, r, np.copysign(d, r)).reshape(size)


JARI_KISI = {k: jari_kisi(k) for k in JARI}


def telapak(P):
    """telapak kiri dengan pangkal jempol, tanpa empat jari"""
    return smin(sd_grid(P, *GRIDS['tangan'][0][0]), sd_grid(P, *JARI_KISI['jempol']), .011)


def tangan(P, s):
    """tangan untuk pemain dan kerumunan dekat: tiap jari terpisah dari tetangganya, hanya pangkalnya yang melebur ke telapak"""
    P = side(P, s); return smin(telapak(P), np.min([sd_grid(P, *JARI_KISI[k]) for k in JARI if k != 'jempol'], 0), .005)


#: jaring tangan per tingkat: `n` sisi jari (genap) dan letak cincinnya setelah pangkal, `nt` sisi telapak dan tinggi cincinnya (dari pergelangan)
JALA_TANGAN = {
    'pemain': dict(n=8, v=(.28, .50, .74, .92), vi=(.30, .62, .90), nt=10, z=(.104, .062, .020, -.022, -.058)),
    'lod0': dict(n=4, v=(.30, .83), nt=6, z=(.066, .004, -.056)),
}
EMPAT = ('telunjuk', 'tengah', 'manis', 'kelingking')


#: tangan menggenggam batang setebal 2,5-3 cm. Tekuk pangkal jari bersama dan buku tengah tiap jari (radian); `batang` = letak poros batang dari pergelangan. Dihitung supaya
#: sumbu tiap ruas jari berjarak tebal jari + jari-jari batang dari porosnya. `jempol`, `ibu` = arah tulang telapak jempol dan arah jempol dari buku pangkalnya: [depan, luar, atas],
#: saat santai lalu saat menggenggam (menyilang di atas batang lalu turun menutup telunjuk). Disalin `GRASP` di src/game/render/people/grasp.ts. Bentuk genggamannya PERKIRAAN
KEPAL = dict(jari=1.252, telunjuk=1.06, tengah=1.22, manis=.91, kecil=.42, batang=(0, -.0242, -.0670), ujung=dict(telunjuk=.33, tengah=.33, manis=.46, kecil=.45),
             jempol=((25, -1, -32), (27, -22, -21)), ibu=((19, 1, -49), (-27, -32, -30)))
SENDI_UJUNG = dict(telunjuk=(.0333, -.0083, -.1463), tengah=(.0104, -.0123, -.1544), manis=(-.0127, -.0152, -.1455), kecil=(-.0337, -.0150, -.1248))      # buku ujung tiap jari: tulang `<jari>_ujung_`
SENDI_JARI = dict(jari=(0, .002, -.090), telunjuk=(.0321, -.0017, -.1248), tengah=(.0103, -.0032, -.1306), manis=(-.0117, -.0053, -.1243), kecil=(-.0319, -.0064, -.1085),
                  jempol=(.014, -.006, -.020), ibu=(.039, -.007, -.052))   # [depan, luar, atas] dari pergelangan
BUKU = {1: 'telunjuk', 4: 'tengah', 5: 'manis', 3: 'kecil'}      # nomor bagian di `jala_tangan` -> tulang buku tengahnya
TULANG_TANGAN = ('telunjuk_', 'tengah_', 'manis_', 'kecil_', 'jempol_', 'ibu_', *(n + '_ujung_' for n in SENDI_UJUNG))
di_tangan = lambda q, s: side(WR + np.array([q[1], -q[0], q[2]]), s)


def bobot_jari(v, bagian, W, sfx):
    """bagi bobot telapak ke pangkal jari, buku tengah tiap jari, dan kedua ruas jempol, menurut nomor bagian dari `jala_tangan`"""
    t = W[:, BI['palm_' + sfx]] + W[:, BI['jari_' + sfx]]; z = v[:, 2] - WR[2]; a = np.where(np.isin(bagian, list(BUKU)), sstep(-.078, -.098, z), 0); k = 0 * a
    for i, n in BUKU.items(): q = SENDI_JARI[n][2]; b = np.where(bagian == i, sstep(q + .010, q - .010, z), 0); e = SENDI_UJUNG[n][2]; c = np.where(bagian == i, sstep(e + .006, e - .006, z), 0); W[:, BI[n + '_' + sfx]] = t * (b - np.minimum(b, c)); W[:, BI[n + '_ujung_' + sfx]] = t * np.minimum(b, c); k = k + b
    a = np.maximum(a, k); c = np.where(bagian == 2, sstep(-.012, -.034, z), 0); d = np.where(bagian == 2, sstep(-.042, -.062, z), 0)
    for n, w in (('palm_', 1 - a - c), ('jari_', a - k), ('jempol_', c - d), ('ibu_', d)): W[:, BI[n + sfx]] = t * w


def kepal(s, g=1.0):
    """putaran tulang jari saat menggenggam; `g` < 1 untuk batang yang lebih tebal"""
    d = lambda q: Vector((q[1] * s, -q[0], q[2])).normalized(); y = lambda q: Quaternion((0, 1, 0), s * q * g); n = '_L' if s > 0 else '_R'
    o = {b + n: y(KEPAL[b]) for b in ('jari', *BUKU.values())} | {b + '_ujung' + n: y(q) for b, q in KEPAL['ujung'].items()}; (a, b), (e, f) = KEPAL['jempol'], KEPAL['ibu']; J = d(a).rotation_difference(d(b))
    o['jempol' + n] = Quaternion().slerp(J, g); o['ibu' + n] = Quaternion().slerp(d(e).rotation_difference(J.inverted() @ d(f)), g); return o


def cincin_lengan(z, th):
    """satu cincin mendatar di lengan atau telapak kiri, `z` dari pergelangan: titiknya dicari dari sumbunya keluar sampai permukaan"""
    h = WR[2] + z; p = WR if z <= 0 else WR + (EL - WR) * z / (EL - WR)[2] if h < EL[2] else EL + (SH - EL) * (h - EL[2]) / (SH - EL)[2]; r = np.linspace(.085, .002, 167)
    g = np.stack(np.meshgrid(np.linspace(-.06, .06, 49), np.linspace(-.06, .06, 49), indexing='ij'), -1).reshape(-1, 2); P = np.column_stack([p[0] + g[:, 1], p[1] + g[:, 0], np.full(len(g), h)])
    c = P[sd_grid(P, *GRIDS['tangan'][0][0]) < 0].mean(0); arah = np.column_stack([(.9 if z > 0 else .45) * np.sin(th), -np.cos(th), 0 * th]); arah /= np.linalg.norm(arah, axis=1, keepdims=True)
    d = sd_grid(c + arah[:, None] * r[None, :, None], *GRIDS['tangan'][0][0]) < 0; return c + arah * r[np.argmax(d, 1)][:, None]


#: tinggi cincin lengan pemain dari pergelangan (m): paling rapat di siku; cincin pertama sama dengan cincin teratas tangannya
CINCIN_LENGAN = (.104, .150, .198, .226, .248, .276, .322, .374, .418)


def jala_lengan(s):
    """lengan pemain dari atas pergelangan sampai pangkal bahu: satu tabung yang titik bawahnya berimpit dengan titik teratas `jala_tangan`, jadi sambungannya rapat"""
    nt = JALA_TANGAN['pemain']['nt']; th = np.arange(nt) * TAU / nt; V = np.concatenate([cincin_lengan(z, th) for z in CINCIN_LENGAN]); F = []; j = np.arange(nt); k = (j + 1) % nt
    for i in range(len(CINCIN_LENGAN) - 1): a, b = i * nt, (i + 1) * nt; F += [np.stack([a + j, a + k, b + k], 1), np.stack([a + j, b + k, b + j], 1)]
    F = np.concatenate(F); N = side(grad(lambda P: body_fn(P, False), V, .003), s); V = side(V, s)
    return V, F if (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * N[F].mean(1)).sum() > 0 else F[:, ::-1], N


def jala_tangan(s, tier):
    """jaring tangan yang disusun per ruas, bukan disederhanakan otomatis -> titik, segitiga, arah, nomor bagian (0 telapak, 1 telunjuk, 4 tengah, 5 manis, 3 kelingking, 2 jempol).
    Telapak dan empat jari satu jaring: di tiap sela jari ada satu titik yang dipakai bersama oleh kedua jari dan telapaknya. Jempol tabung sendiri yang pangkalnya di dalam telapak."""
    q = JALA_TANGAN[tier]; n, nt = q['n'], q['nt']; V, F, B = [], [], []; fn = lambda P: tangan(P, 1)
    def tambah(P, bagian): i = len(V); V.extend(P); B.extend([bagian] * len(P)); return list(range(i, len(V)))
    def sabuk(a, b):   # cincin ke cincin dengan jumlah titik sama
        for j in range(len(a)): k = (j + 1) % len(a); F.extend([(a[j], a[k], b[k]), (a[j], b[k], b[j])])
    def tempel(P, kali=4):   # tarik ke permukaan yang sudah melebur
        P = np.array(P)
        for _ in range(kali): P = P - grad(fn, P, .0015) * np.clip(fn(P), -.004, .004)[:, None]
        return P
    # telapak: cincin mendatar mulai dari sisi depan lewat punggung; titiknya dicari dari sumbunya keluar sampai permukaan
    th = np.arange(nt) * TAU / nt; datar = [tambah(cincin_lengan(z, th), 0) for z in q['z']]
    for a, b in zip(datar, datar[1:]): sabuk(a, b)
    # garis pangkal jari: titik sela (tepi depan, tiga sela, tepi belakang), lalu punggung dan telapak tiap jari
    m = n // 2 - 1; sela = [tempel(jari_titik('telunjuk', [0], [.04])[0])[0]]
    for a, b in zip(EMPAT, EMPAT[1:]):
        v = np.linspace(.02, .30, 57); P = (jari_titik(a, [.5], v)[:, 0] + jari_titik(b, [0], v)[:, 0]) / 2; sela.append(P[np.argmax(fn(P) > -.0005)])
    sela = tambah(sela + [tempel(jari_titik('kelingking', [.5], [.04])[0])[0]], 1); atas, bawah, lingkar = [], [], []
    for i, nama in enumerate(EMPAT):
        u = np.arange(1, m + 1) / n; d = tambah(tempel(jari_titik(nama, u, [.06])[0]), 1); t = tambah(tempel(jari_titik(nama, 1 - u, [.10])[0]), 1)   # t: dari depan ke belakang, di sisi telapak
        atas.append(d); bawah.append(t); lingkar.append([sela[i], *d, sela[i + 1], *t[::-1]])
    for i in range(3): F.extend([(atas[i][-1], atas[i + 1][0], sela[i + 1]), (bawah[i + 1][0], bawah[i][-1], sela[i + 1])])
    tepi = [sela[0], *sum(atas, []), sela[4], *sum(bawah, [])[::-1]]; P = np.array(V)
    # cincin telapak terakhir ke garis pangkal jari: jumlah titiknya berbeda, jadi dijahit menurut letaknya di sekeliling
    def sudut(k): c = P[k].mean(0); a = np.arctan2((P[k] - c)[:, 0] * 2.2, -(P[k] - c)[:, 1]); a = np.unwrap(a); return a - TAU * round(a[0] / TAU)
    a, b = datar[-1], tepi; x, y = np.r_[sudut(a), sudut(a)[0] + TAU], np.r_[sudut(b), sudut(b)[0] + TAU]; i = j = 0
    while i < len(a) or j < len(b):
        if j == len(b) or (i < len(a) and x[i + 1] + x[i] < y[j + 1] + y[j]): F.append((a[i], a[(i + 1) % len(a)], b[j % len(b)])); i += 1
        else: F.append((a[i % len(a)], b[(j + 1) % len(b)], b[j])); j += 1
    k = (1 / math.cos(math.pi / n)) ** .6                                                                      # cincin sedikit dibesarkan supaya jarinya tidak tampak kurus
    def ruas(nama, awal, v, bagian):
        R = jari_titik(nama, np.arange(n) / n, v); c = R.mean(1, keepdims=True); R = c + (R - c) * k
        for x in R: y = tambah(x, bagian); sabuk(awal, y); awal = y
        p = tambah([jari_titik(nama, [0], [1.0])[0, 0] * .72 + x.mean(0) * .28], bagian)[0]; F.extend([(awal[j], awal[(j + 1) % n], p) for j in range(n)])
    for nama, l in zip(EMPAT, lingkar): ruas(nama, l, q.get('vi', q['v']) if nama == 'kelingking' else q['v'], {'telunjuk': 1, 'tengah': 4, 'manis': 5, 'kelingking': 3}[nama])
    R = jari_titik('jempol', np.arange(n) / n, [.02])[0]; c = np.mean([V[i] for i in datar[-2]], 0); ruas('jempol', tambah(R.mean(0) * .55 + c * .45 + (R - R.mean(0)) * .5, 2), (.16, .44, .68, .90) if n > 4 else (.3, .83), 2)
    V, F, B = np.array(V), np.array(F), np.array(B); N = grad(fn, V, .0022 if n > 4 else .005); V, N = side(V, s), side(N, s)
    return V, F if (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * N[F].mean(1)).sum() > 0 else F[:, ::-1], N, B


def sd_trunk(P, g, disp=0.0, zlo=.80):
    """badan atas untuk busana: badan digabung bahu, sebesar g di luar kulit"""
    d = sd_torso(P, g, disp)
    for s in (-1, 1):
        d = smin(d, np.minimum(ell(P, side(np.array([.151, .012, 1.331]), s), (.056 + g, .060 + g, .058 + g)), sd_trap(P, s, g)) - disp, .05)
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


def decimate(v, f, target, knee=0):
    """`knee` > 0: segitiga kain dirapatkan di lutut supaya bisa menekuk halus; jumlah seluruhnya tetap `target`"""
    me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f.tolist()); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.dissolve_degenerate(bm, dist=2e-4, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces); f = range(len(bm.faces)); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    if len(f) > target:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = target / len(f)
        if knee:
            co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); w = np.round(1 - .98 * sstep(.17, .09, np.abs(co[2::3] - KN[2] + .01)), 2); g = o.vertex_groups.new(name='bebas')   # 1 = bebas disederhanakan; 0 = Blender sama sekali tidak menyentuhnya
            for q in np.unique(w): g.add(np.nonzero(w == q)[0].tolist(), float(q), 'REPLACE')
            m.vertex_group = 'bebas'; m.vertex_group_factor = knee
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m2 = e.to_mesh()
    m2.calc_loop_triangles()
    vv = np.empty(len(m2.vertices) * 3); m2.vertices.foreach_get('co', vv)
    ff = np.empty(len(m2.loop_triangles) * 3, int); m2.loop_triangles.foreach_get('vertices', ff)
    e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    return vv.reshape(-1, 3), ff[np.array([len(set(t)) == 3 for t in ff.reshape(-1, 3).tolist()]).repeat(3)].reshape(-1, 3)


def cut(v, f, co, no, drop=False):
    """potong permukaan pada bidang lewat `co` dengan arah `no`; `drop` = buang bagian yang searah `no`"""
    me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f.tolist()); bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], dist=1e-4, plane_co=co, plane_no=no, clear_outer=drop)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update()
    out = np.array([q.co[:] for q in bm.verts]), np.array([[q.index for q in g.verts] for g in bm.faces]); bm.free()
    return out


# ---------------------------------------------------------------- bobot tulang
BONES = ['hips', 'torso', 'head', 'arm_L', 'fore_L', 'arm_R', 'fore_R', 'leg_L', 'shin_L', 'foot_L', 'leg_R', 'shin_R', 'foot_R', 'skirt', 'palm_L', 'palm_R', 'jari_L', 'jari_R',
         'toe_L', 'toe_R', 'paha_L', 'paha_R', 'lipat_L', 'lipat_R', 'kain_L', 'kain_R', 'siku_L', 'siku_R', 'ujung_L', 'ujung_R', *(b + s for b in TULANG_TANGAN for s in 'LR')]
# paha_, lipat_ (di lutut) dan kain_ (di bawah lutut) = tulang kain. Induknya paha dan betis, jadi tanpa kunci gerak kain ikut kaki persis; hanya klip Salat yang
# menggerakkannya sendiri: lipat_ menekuk setengah sudut lutut dan ketiganya dipipihkan, supaya kain tidak robek saat lutut terlipat penuh.
# ujung_ = sepertiga bawah gamis wanita (anak kain_): saat betis rebah ia turun dan memipih, supaya ujung gamis yang lebar jatuh di atas tumit, tidak berdiri seperti corong.
# siku_ = tulang bantu di siku: setengah tekuk dan setengah putaran lengan bawah (dihitung `play` untuk semua klip), supaya siku yang terlipat tidak mengempis.
# telunjuk_, tengah_, manis_, kecil_ = buku tengah tiap jari (anak jari_), jempol_ = pangkal jempol, ibu_ = buku pangkalnya: hanya menekuk saat tangan menggenggam (KEPAL); pada kerumunan dipakai di dua tingkat terdekat.
BI = {b: i for i, b in enumerate(BONES)}


def inner(P):
    """permukaan abaya dan kedua lengannya: lapisan tepat di balik hijab"""
    return np.minimum.reduce([q['fn'](P) for q in PARTS['robe_f'][:3]])


def no_elbow(W):
    """bobot tanpa tulang bantu siku: dibagi rata ke lengan atas dan lengan bawah"""
    for q in 'LR': h = W[:, BI['siku_' + q]] / 2; W[:, BI['arm_' + q]] += h; W[:, BI['fore_' + q]] += h; W[:, BI['siku_' + q]] = 0
    return W


def weights_over(p):
    """bobot hijab = bobot kain abaya tepat di bawahnya, jadi kedua lapisan bergerak bersama dan tidak saling menembus.
    Kain depan di muka lengan ikut lengan (terangkat saat lengan maju), kain punggung ikut badan."""
    x, y, z = p.T; W = weights(p, 'kain'); dr = PARTS['robe_f'][0]['fn'](p)
    k = .8 * sstep(.06, -.02, y)   # tepi depannya jatuh lurus dari pinggul, tidak ikut paha; tepi belakangnya ikut paha seperti abaya di baliknya
    for q in 'LR': W[:, BI['hips']] += W[:, BI['paha_' + q]] * k; W[:, BI['paha_' + q]] *= 1 - k
    for i, (s, sfx) in enumerate(((1, 'L'), (-1, 'R'))):
        ds = PARTS['robe_f'][1 + i]['fn'](p); arm = no_elbow(weights(p, 'sleeve_' + sfx))
        a, b = BI['arm_' + sfx], BI['fore_' + sfx]; lim = arm[:, b] * .3; arm[:, a] += arm[:, b] - lim; arm[:, b] = lim   # di bawah siku kain menggantung
        t = np.maximum(sstep(-.025, .025, dr - ds), sstep(.0, -.06, y) * sstep(.10, .175, x * s) * sstep(1.36, 1.26, z)) * (x * s > 0)
        W = W * (1 - t[:, None]) + arm * t[:, None]
    k = sstep(1.38, 1.47, z); W *= (1 - k)[:, None]; W[:, BI['head']] += k
    return W


def toe_split(W, p):
    """bagian kaki di depan pangkal jari ikut tulang jari kaki"""
    k = sstep(TO[1] + .018, TO[1] - .014, p[:, 1])
    for s in 'LR': W[:, BI['toe_' + s]] = W[:, BI['foot_' + s]] * k; W[:, BI['foot_' + s]] *= 1 - k
    return W


UJUNG = .32          # tinggi awal ujung gamis wanita (tulang ujung_)


def weights(p, kind, crowd=False):
    """kind: body | trunk | kain | sarung (izar: lebih tegas ikut kaki di sisinya) | gaun (kain dengan tulang ujung_) | cape | sleeve_L/R | hand_L/R | kepala | hood | hoodcape | nama tulang tunggal; `crowd` = tanpa tulang kain"""
    n = len(p); W = np.zeros((n, len(BONES))); x, y, z = p.T
    if kind in BI: W[:, BI[kind]] = 1; return toe_split(W, p)
    if kind == 'over': return weights_over(p)
    def armw(s, w, sfx):
        a, b, c = side(SH, s), side(EL, s), side(WR, s); d = c - a
        t = b[2] - z
        if kind[:4] == 'cape': k = sstep(-.045, .045, t) * .12; W[:, BI['arm_' + sfx]] += w * (1 - k); W[:, BI['fore_' + sfx]] += w * k; return   # ujung kain menggantung dari siku, tidak ikut lengan bawah yang menekuk
        u, l = sstep(0, -.055, t), sstep(0, .065, t)
        for n_, k in (('arm_', u), ('siku_', 1 - u - l), ('fore_', l)): W[:, BI[n_ + sfx]] += w * k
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
            k = sstep(WR[2] - .080, WR[2] - .104, z) * sstep(-.0425, -.0385, y - WR[1])   # empat jari meluruskan diri di pangkalnya; jempol tetap ikut telapak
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
            if kind == 'capeL' or kind == 'cape' and s < 0: w = w * np.maximum(sstep(.95, 1.06, z), sstep(.105, .075, q))   # sisi badan di bawah siku tidak ikut lengan
            if kind != 'body': w = w * (1 - .75 * sstep(.03, .10, y) * sstep(1.22, 1.06, z) * sstep(.235, .180, x * s))   # kain di belakang siku tinggal di punggung
            armw(s, w * rest, sfx); rest = rest * (1 - w)
    if kind[:4] == 'hood':
        k = sstep(.90, 1.04, z); W[:, BI['torso']] += rest * k; W[:, BI['hips']] += rest * (1 - k); return W
    # badan bawah: pinggul, lalu kaki kiri/kanan; kain rok mengikuti kaki di sisinya, bagian tengahnya mengikuti rata-rata keduanya
    k = sstep(.96, 1.07, z); W[:, BI['torso']] += rest * k; rest = rest * (1 - k)
    kain = kind in ('kain', 'gaun', 'sarung') or kind[:4] == 'cape'
    soft = .075 if kind == 'sarung' else .105 if kain else .06 if kind == 'trunk' else .02
    k = sstep(.95, .80, z) * (.2 if kind == 'cape' else 1) if kain else sstep(.93, .83, z)   # tepi bawah kain atas jatuh lurus dari pinggul
    W[:, BI['hips']] += rest * (1 - k); rest = rest * k
    for s, sfx in ((1, 'L'), (-1, 'R')):
        w = rest * sstep(-soft, soft, x * s)
        if kain and not crowd:
            u = (z - KN[2]) / (.12 - .09 * sstep(-.05, .04, y))   # di depan melebar supaya membulat di atas tempurung; di belakang sempit supaya kainnya tidak terbalik
            for b, k in (('paha_', sstep(0, 1, u)), ('lipat_', sstep(1, 0, np.abs(u))), ('kain_', sstep(0, -1, u))): W[:, BI[b + sfx]] += w * k
            if kind == 'gaun': k = sstep(UJUNG + .06, UJUNG - .16, z); W[:, BI['ujung_' + sfx]] += W[:, BI['kain_' + sfx]] * k; W[:, BI['kain_' + sfx]] *= 1 - k
            continue
        q = sstep(KN[2] + .05, KN[2] - .05, z)
        W[:, BI['leg_' + sfx]] += w * (1 - q); a = sstep(.115, .07, z) if kind == 'body' else 0
        W[:, BI['shin_' + sfx]] += w * q * (1 - a); W[:, BI['foot_' + sfx]] += w * q * a
    return toe_split(W, p)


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


def part(node, fn, lo, hi, mat, kind, h=.006, fine=None, whole=None, crease=None, hem=None, knee=0):
    """`fine` = bentuk yang sama dengan rincian kecil (jahitan, kerut); hanya dipakai saat membuat gambar lipatan, bukan segitiganya.
    `whole` = bentuk sebelum dipotong di sambungan; arah permukaannya diambil dari sini supaya sambungannya tidak terlihat;
    `crease` = letak y garis lipat pada permukaan datar; `hem` = tinggi keliman rok: tutup bawahnya dipotong karena terlihat dari belakang saat sujud;
    `knee` = kuatnya segitiga dirapatkan di lutut (dicoba per bentuk: makin dalam lipatannya makin besar)"""
    PARTS.setdefault(node, []).append(dict(fn=fn, lo=lo, hi=hi, mat=mat, kind=kind, h=h, fine=fine or fn, whole=whole or fn, crease=crease, hem=hem, knee=knee))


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
def wrist(P, s): return nurbs(P, 'tangan', s)   # badan dan tangan dipotong dari bentuk ini di ketinggian yang sama, jadi sambungannya tidak terlihat


def bare(P, s): return smin(sd_leg(P, s), nurbs(P, 'kaki', s), .03)


def shoe(P, s): return smin(sd_leg(P, s), sd_foot(P, s), .015)


def calves(P): return np.minimum(sd_leg(P, 1), sd_leg(P, -1))


def otot(P, d):
    """tulang selangka, dada, tulang belikat, dan alur tulang punggung; tipis, supaya tidak menembus kain di luarnya"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    for s in (-1, 1):
        d = smin(d, cap(P, (s * .018, -.050, 1.392), (s * .135, -.012, 1.386), .0085, .008), .016); d = smin(d, ell(P, (s * .068, -.078, 1.268), (.062, .030, .052)), .03)
        d = smin(d, ell(P, (s * .082, .084, 1.285), (.045, .026, .068)), .03)
    return d + .0045 * np.exp(-(x / .013) ** 2) * sstep(.03, .07, y) * sstep(1.02, 1.10, z) * sstep(1.42, 1.34, z) + .0025 * np.exp(-(x / .008) ** 2) * sstep(-.05, -.08, y) * sstep(1.14, 1.20, z) * sstep(1.38, 1.32, z)


def body_fn(P, cut=True):
    d = sd_torso(P); arm_k = .0005 + .0215 * sstep(1.10, 1.22, P[..., 2])   # lengan menyatu dengan badan hanya di ketiak, bukan di pinggul
    for s in (-1, 1):
        d = smin(d, sd_leg(P, s), .03)
        d = smin(d, np.maximum(wrist(P, s), WR[2] + .06 - P[..., 2]) if cut else wrist(P, s), arm_k)
        d = smin(d, sd_foot(P, s), .015)
    for s in (-1, 1): d = smin(d, sd_trap(P, s), .04)
    return otot(P, smin(d, cap(P, (0, .022, 1.36), (0, .019, 1.45), .055, .051), .04))


LENGAN_ATAS = 1.225   # di bawah ini lengan pemain jaring tersendiri (`jala_lengan`)


def body_up(P):
    """badan pemain di atas pinggang: dada, bahu, dan lengan yang bisa terlihat"""
    arm_k = .0005 + .0215 * sstep(1.10, 1.22, P[..., 2]); d = np.maximum(sd_torso(P), 1.11 - P[..., 2])
    for s in (-1, 1): d = smin(d, np.maximum(wrist(P, s), LENGAN_ATAS - P[..., 2]), arm_k)
    for s in (-1, 1): d = smin(d, sd_trap(P, s), .04)
    return otot(P, smin(d, cap(P, (0, .022, 1.36), (0, .019, 1.45), .055, .051), .04))


def body_mat(c):
    x, y, z = c.T; a = np.abs(x); out = np.full(len(c), 'torso', object)
    out[z < 1.09] = 'hip'; out[z < .42] = 'leg'; out[z < .095] = 'foot'
    arm = (a > np.where((z > .99) & (z < 1.16), .154, .160 + np.maximum(0, 1.40 - z) * .02)) & (z > .80) & (z < 1.45)
    # di samping pinggul lengan hampir menempel: hanya yang lebih dekat ke lengan yang berwarna lengan, supaya tidak ada bercak kulit di pinggul
    arm &= (z > 1.09) | (np.minimum(wrist(c, 1), wrist(c, -1)) < np.minimum(sd_torso(c), calves(c)))
    out[((z > 1.345) & (a < .125) & (y < .035)) | ((z > 1.385) & (a < .125)) | ((z > 1.27) & (a < .085) & (y < 0))] = 'skin'      # leher dan pangkal dada yang terlihat di bukaan kain
    out[arm & (x > 0)] = 'armU_L'; out[arm & (x < 0)] = 'armU_R'; out[arm & (z < EL[2])] = 'armLo'
    return out


part('body', body_fn, (-.34, -.24, 0), (.34, .16, 1.46), body_mat, 'body', whole=lambda P: body_fn(P, False))
part('body', sd_head, (-.11, -.13, 1.40), (.11, .13, 1.70), 'skin', 'kepala', h=.004)
for s, n in ((1, 'L'), (-1, 'R')):
    x0, x1 = sorted((s * .17, s * .30))
    part('body', lambda P, s=s: np.maximum(wrist(P, s), P[..., 2] - WR[2] - .063), (x0, -.12, .64), (x1, .06, .965), 'skin', 'hand_' + n, h=.0028, whole=lambda P, s=s: wrist(P, s))
    PARTS['body'][-1]['tangan'] = s

# pemain: badan hanya sampai leher dan pangkal dada. Dada, bahu dan lengannya (`lengan`) hanya dipakai pria berihram; pada busana lain seluruhnya di balik kain
part('body', body_up, (-.20, -.16, 1.25), (.20, .16, 1.46), 'skin', 'body', whole=lambda P: body_fn(P, False)); PARTS['body'][-1]['pilih'] = lambda c: (body_mat(c) == 'skin') & (c[:, 2] > 1.335)
part('lengan', body_up, (-.34, -.24, 1.08), (.34, .16, 1.46), body_mat, 'body', whole=lambda P: body_fn(P, False)); PARTS['lengan'][-1]['pilih'] = lambda c: ((c[:, 2] < 1.372) | (np.abs(c[:, 0]) > .088)) & (c[:, 2] > 1.115)   # bertumpang 3-4 cm dengan pangkal leher supaya tidak ada celah
for s in (1, -1): part('lengan', lambda P, s=s: wrist(P, s), (0, 0, 0), (1, 1, 1), 'armLo', 'body'); PARTS['lengan'][-1]['lengan'] = s
# pinggul dan paha pemain selalu di balik kain, jadi tidak dibuat; betis terpisah dari telapaknya: `kaki` telanjang (berihram dan bergamis) atau `sepatu` (busana lain)
MK = .125   # tinggi sambungannya, sedikit di atas mata kaki
part('body', lambda P: np.maximum(calves(P), np.maximum(P[..., 2] - .44, MK - .003 - P[..., 2])), (-.18, -.08, .11), (.18, .10, .45), 'leg', 'body', whole=calves)
for s in (1, -1):
    for node, fn in (('kaki', bare), ('sepatu', shoe)):
        part(node, lambda P, s=s, fn=fn: np.maximum(fn(P, s), P[..., 2] - MK), (s * .104 - .075, -.215, -.004), (s * .104 + .075, .105, .135), 'foot', 'body', h=.0022, whole=lambda P, s=s, fn=fn: fn(P, s))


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


KERUDUNG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../rhino/out/kerudung.json'), encoding='utf8'))   # titik kendali SubD/NURBS dari tools/rhino/jamaah.py
KU, KV = 512, 320      # kerapatan lembar kerudung yang halus, melingkar x memanjang


def sd_head_smooth(P): return smin(ell(P, HC + [0, .010, .022], (.077, .096, .098)), ell(P, HC + [0, -.026, -.050], (.058, .062, .072)), .05)


class Lembar:
    """kerudung sebagai satu lembar kain: permukaan NURBS yang menutup melingkar (u: tengkuk -> kiri -> dagu -> kanan) dari tepi wajah (v = 0) ke tepi bawah (v = 1).
    Segitiganya mengikuti jaring itu, jadi lipatannya mulus; kerut halusnya masuk ke gambar lipatan."""
    ku, kv, kuat = KU, KV, 150

    def __init__(self, nama):
        q = KERUDUNG['model'][nama]; nu, m = KERUDUNG['nu'], q['baris']; C = np.array(q['titik'], float).reshape(m, nu, 3) * 1e-5; C = np.concatenate([C, C[:, :3]], 1)
        kv = np.r_[[0] * 3, np.arange(m - 2), [m - 3] * 3].astype(float); v = np.linspace(0, m - 3, 1200)
        w = BSpline(kv, C, 3)(v); along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(w, axis=0), axis=2).mean(1))]; v = np.interp(np.linspace(0, along[-1], KV + 1), along, v)   # baris berjarak sama di kain
        u = np.linspace(0, nu, KU + 1) + 2; P = BSpline(np.arange(nu + 7, dtype=float) - 1, BSpline(kv, C, 3)(v).transpose(1, 0, 2), 3)(u).transpose(1, 0, 2); P[:, -1] = P[:, 0]
        self.v = np.linspace(0, 1, KV + 1)[:, None] * np.ones(KU + 1); self.kecil = q['param']['lipat']
        for _ in range(3): P = self.jaga(P)
        P = self.ratakan(P, 2); P = self.jaga(P); self.P = P; self.N = self.normal(P); H = P + self.N * self.kerut(P)[..., None]; self.H = H; self.NH = self.normal(H)

    def jaga(self, P):
        """dorong kain ke luar sampai berjarak GAP dari abaya dan lengannya, dan tidak menyentuh kepala. Dorongannya searah kain itu sendiri dan diratakan, jadi kainnya tidak tertekuk di
        pertemuan bahu dan lengan; tepi wajahnya justru ditempelkan ke kulit"""
        x, y, z = P.reshape(-1, 3).T; q = P.reshape(-1, 3); v = self.v.reshape(-1); d = np.full(len(q), 9.0); i = np.nonzero(z < 1.47)[0]
        d[i] = inner(q[i]) - GAP - .008 * sstep(.0, .08, y[i]) - .012 * sstep(.10, .15, np.abs(x[i])) * sstep(1.02, 1.12, z[i]); i = np.nonzero(z > 1.40)[0]; h = sd_head_smooth(q[i]) + .003 - .014 * sstep(.0, .05, v[i])
        d[i] = np.minimum(d[i], h); push = np.minimum(np.maximum(-d, 0), .05).reshape(P.shape[:2])[:, :-1]
        push = gaussian_filter(maximum_filter(push, (13, 13), mode=('nearest', 'wrap')), (5, 5), mode=('nearest', 'wrap')); push = np.concatenate([push, push[:, :1]], 1)
        N = self.ratakan(self.normal(P), 30); out = P + N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9) * push[..., None]
        k = self.v[:, 0] < .012; e = out[k]; out[k] = e - grad(sd_head_smooth, e.reshape(-1, 3)).reshape(e.shape) * (sd_head_smooth(e) + .003)[..., None]; return out

    @staticmethod
    def ratakan(P, n):
        for _ in range(n):
            Q = P[:, :-1]; Q = (np.roll(Q, 1, 1) + np.roll(Q, -1, 1) + 2 * Q) / 4; Q[1:-1] = (Q[:-2] + Q[2:] + 2 * Q[1:-1]) / 4; P = np.concatenate([Q, Q[:, :1]], 1)
        return P

    @staticmethod
    def normal(P):
        Q = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1); n = np.cross(np.gradient(P, axis=0), Q[:, 2:] - Q[:, :-2]); return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)

    def kerut(self, P):
        """kerut halus (meter, ke luar): gantungan kain di bawah dagu, tepi kain yang disampirkan ke bahu, kerut dari pelipis ke tengkuk, kerut jatuh, dan keliman"""
        x, y, z = np.moveaxis(P, -1, 0); th = np.arctan2(x, -(y - .01)); n1 = noise(P, 22, 11); n2 = noise(P, 48, 12); v = self.v; dada = sstep(.04, -.05, y)
        f = .0042 * rdg((z - 1.5 * x * x + .34 * x) * 118 + n1 * 2.6) * sstep(1.14, 1.27, z) * sstep(1.46, 1.40, z) * dada * (.7 + .5 * n2)
        e = (x + .02) * .60 + (z - 1.33) * .80 + .012 * n1; f = f + dada * sstep(1.48, 1.43, z) * (.0045 * sstep(.005, -.005, e) * sstep(-.40, -.2, e) - .0035 * np.exp(-((e - .007) / .006) ** 2))
        ring = np.hypot(x / .062, (z - HC[2]) / .09); f = f + .0016 * np.sin(ring * 15 + n1 * 2.2) * sstep(1.05, 1.5, ring) * sstep(1.42, 1.50, z)
        turun = sstep(1.36, 1.20, z); f = f + self.kecil * .38 * turun * (rdg(th * 15 + n1 * 2.6 + z * 5) * .8 + rdg(th * 26 - n1 * 3) * .4 + .3 * n2)
        f = f + (1 - dada) * .0034 * rdg((z + .9 * np.abs(x)) * 84 + n1 * 2.6) * sstep(1.16, 1.28, z) * sstep(1.52, 1.44, z)
        tepi = (1 - v) * (KV * np.linalg.norm(np.diff(P, axis=0), axis=-1).mean()); f = f + .0012 * sstep(.0135, .0125, tepi) - .0012 * groove(tepi - .0120, .0012)   # keliman 12 mm
        return f * sstep(.0, .06, v) + .0006 * n2

    def jala(self, cols, rows):
        """segitiga `cols` x `rows`; barisnya lebih rapat di tepi wajah dan di lekuk leher. Hasil: titik, arah, uv, segitiga (jahitan uv di tengkuk)"""
        KU, KV = self.ku, self.kv; s = np.linspace(0, 1, 2001); d = self.rapat(s); c = np.r_[0, np.cumsum(d[1:] + d[:-1])]; j = np.round(np.interp(np.linspace(0, c[-1], rows + 1), c, s) * KV).astype(int)
        i = np.round(np.linspace(0, KU, cols + 1)).astype(int); P = self.P[np.ix_(j, i)].reshape(-1, 3); N = self.N[np.ix_(j, i)].reshape(-1, 3); uv = np.stack(np.meshgrid(i / KU, j / KV), -1).reshape(-1, 2)
        a = (np.arange(rows)[:, None] * (cols + 1) + np.arange(cols)).ravel(); b = a + 1; k = a + cols + 1; f = []
        for p, q, r in zip(a, b, k):   # belah tiap petak pada diagonal yang lebih mengikuti lipatan
            t = r + 1; f += [[p, q, r], [q, t, r]] if np.linalg.norm(P[q] - P[r]) < np.linalg.norm(P[p] - P[t]) else [[p, t, r], [p, q, t]]
        return P, N, uv, np.array(f)

    def rapat(self, s): return 1 + 1.6 * np.exp(-(s / .05) ** 2) + .8 * np.exp(-((s - self.leher()) / .10) ** 2)

    def leher(self): return float(np.argmin(np.hypot(self.P[:, KU // 2, 0], self.P[:, KU // 2, 1] + 0) + 9 * (self.P[:, KU // 2, 2] > 1.46)) / KV)

    def padat(self):
        """permukaan rapat untuk bayangan lipatan besar; kerut halusnya tidak ikut, karena lebih tinggi daripada titik-titik modelnya dan keteduhannya sudah ada di gambar lipatan"""
        j, i = np.arange(0, self.kv + 1, 4), np.arange(0, self.ku + 1, 4); P = self.P[np.ix_(j, i)]; n, m = len(j), len(i); a = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)).ravel()
        return P.reshape(-1, 3), np.concatenate([np.stack([a, a + 1, a + m], 1), np.stack([a + 1, a + m + 1, a + m], 1)])

    def halus(self, uv):
        """arah permukaan halus dan keteduhan lipatannya pada koordinat gambar `uv`"""
        if not hasattr(self, 'teduh'):
            d = ((self.H - self.P) * self.N).sum(-1); r = d.copy()
            for _ in range(40): r = (np.roll(r, 1, 1) + np.roll(r, -1, 1) + np.r_[r[:1], r[:-1]] + np.r_[r[1:], r[-1:]]) / 4
            self.teduh = np.clip(1 + (d - r) * self.kuat, .45, 1)
        c = [uv[:, 1] * self.kv, uv[:, 0] * self.ku]; g = np.stack([map_coordinates(self.NH[..., k], c, order=1, mode='nearest') for k in range(3)], -1)
        return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9), map_coordinates(self.teduh, c, order=1, mode='nearest')


LEMBAR = {}


def hij(node, hem):
    if abs(KERUDUNG['model'][node]['param']['tepi'] - hem) > 1e-9: raise SystemExit(f'{node}: tepi kerudung berbeda dari tools/rhino/jamaah.py')
    PARTS.setdefault(node, []).append(dict(lembar=node, mat='hijab', kind='over'))


# tinggi tepi bawahnya dipakai permainan (parts.ts: HIJAB_HEM) dan harus sama dengan tools/rhino/jamaah.py
hij('hijab_travel', 1.335)
hij('hijab_short', 1.245)
hij('hijab', 1.135)
hij('hijab_square', 1.22)
hij('hijab_waist', .985)
hij('hijab_long', .80)


# ---------------------------------------------------------------- kain ihram
IHRAM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../rhino/out/ihram.json'), encoding='utf8'))   # titik kendali SubD/NURBS dari tools/rhino/ihram.py


def di_pinggang(P):
    """permukaan kain bawah, gulungan pinggangnya dan sabuk: lapisan di balik kain atas"""
    return tube(P, [.50, .65, .80, .90, .99, 1.06], [.222, .220, .216, .214, .209, .199], [.184, .176, .166, .160, .157, .151], [.004, .006, .007, .008, .005, .002], 0, 2.15)


class LembarBuka(Lembar):
    """kain ihram: satu lembar NURBS terbuka yang melilit badan (u: dari ujung dalam ke ujung luar; v: dari tepi atas ke tepi bawah). Ujung luarnya menumpuk di atas lilitan pertama:
    kolom sesudah `putar` dijaga jaraknya dari kain di bawahnya, bukan hanya dari badan"""
    ku, kv, kuat = 960, 256, 60

    def __init__(self, nama):
        q = IHRAM['model'][nama]; m, n = q['baris'], q['kolom']; C = np.array(q['titik'], float).reshape(m, n, 3) * 1e-5; self.nama, self.izar = nama, nama == 'izar'
        kn = lambda c: np.r_[[0] * 3, np.arange(c - 2), [c - 3] * 3].astype(float)
        def rata(C, c, K, ax):   # titik berjarak sama di kain
            t = np.linspace(0, c - 3, 1500); w = np.moveaxis(BSpline(kn(c), np.moveaxis(C, ax, 0), 3)(t), 0, ax); d = np.linalg.norm(np.diff(w, axis=ax), axis=2).mean(1 - ax); s = np.r_[0, np.cumsum(d)]
            return np.interp(np.linspace(0, s[-1], K + 1), s, t), s[-1]
        tv, self.tinggi = rata(C, m, self.kv, 0); tu, self.panjang = rata(C, n, self.ku, 1); P = BSpline(kn(n), BSpline(kn(m), C, 3)(tv).transpose(1, 0, 2), 3)(tu).transpose(1, 0, 2)
        self.v = np.linspace(0, 1, self.kv + 1)[:, None] * np.ones(self.ku + 1); self.u = np.linspace(0, 1, self.ku + 1)[None] * np.ones((self.kv + 1, 1)); self.batas = int(np.searchsorted(tu, q['param']['putar'] - 2)) if 'putar' in q['param'] else self.ku
        for _ in range(3): P = self.jaga(P)
        P = self.ratakan(P, 2); P = self.jaga(P); self.P = P; self.N = self.normal(P); H = P + self.N * self.kerut(P)[..., None]; self.H = H; self.NH = self.normal(H)
        self.lutut = float(np.argmin(np.abs(P[:, :, 2].mean(1) - KN[2]))) / self.kv   # di lutut barisnya dirapatkan supaya kainnya menekuk bersama kaki

    def dalam(self, p):
        """jarak ke badan dan kain di baliknya"""
        if self.izar: return np.minimum(sd_torso(p, .003), np.minimum(sd_leg(p, 1), sd_leg(p, -1)))
        d = np.minimum(sd_trunk(p, .002), di_pinggang(p))
        for s in ((1,) if self.nama == 'rida_idtiba' else (1, -1)): d = np.minimum(d, np.minimum(cap(p, side(SH, s), side(EL, s), .058, .050), cap(p, side(EL, s), side(WR, s), .048, .036)))
        return d

    def jaga(self, P):
        sh = P.shape[:2]; x, y, z = P.reshape(-1, 3).T; d = (self.dalam(P.reshape(-1, 3)) - .009 - (.010 * sstep(.75, .55, z) if self.izar else .009 * sstep(.06, .12, np.abs(x)) * sstep(1.20, 1.28, z))).reshape(sh); b = self.batas
        if b < self.ku:   # ujung yang disampirkan: paling sedikit 12 mm di luar putaran pertama
            A, N = P[:, :int(b * .62)][::2, ::2], self.normal(P)[:, :int(b * .62)][::2, ::2]; a, n = A.reshape(-1, 3), N.reshape(-1, 3); q = P[:, b:].reshape(-1, 3); r, i = cKDTree(a).query(q); e = ((q - a[i]) * n[i]).sum(1)
            tepi = np.linalg.norm(q - a[i] - n[i] * e[:, None], axis=1) > .02; e[tepi] = 9; e = e.reshape(sh[0], -1) - .012 * sstep(0, .12, np.arange(sh[1] - b) / (sh[1] - b)); d[:, b:] = np.minimum(d[:, b:], e)
        push = np.minimum(np.maximum(-d, 0), .06); push = gaussian_filter(maximum_filter(push, (9, 15), mode='nearest'), (4, 7), mode='nearest')
        N = self.ratakan(self.normal(P), 30); return P + N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9) * push[..., None]

    @staticmethod
    def ratakan(P, n):
        for _ in range(n):
            Q = P.copy(); Q[:, 1:-1] = (P[:, :-2] + P[:, 2:] + 2 * P[:, 1:-1]) / 4; P = Q.copy(); P[1:-1] = (Q[:-2] + Q[2:] + 2 * Q[1:-1]) / 4
        return P

    @staticmethod
    def normal(P): n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)

    def kerut(self, P):
        """kerut halus (meter, ke luar) yang masuk ke gambar lipatan, ditambah keliman di keempat tepinya"""
        x, y, z = np.moveaxis(P, -1, 0); th = np.arctan2(x, -y); n1, n2 = noise(P, 11, 31), noise(P, 27, 32); s, t = self.u * self.panjang, self.v * self.tinggi; ujung = self.panjang - s
        if self.izar:
            k = sstep(1.0, .35, z); f = (.0015 + .0065 * k) * (rdg(s * 62 + n1 * 2.4 + z * 2) * .8 + rdg(s * 108 - n1 * 3) * .4) + .0030 * rdg(s * 150 + n1 * 3) * sstep(.80, .95, z) * sstep(1.03, .97, z)
            f = f + .0050 * np.sin(np.hypot(ujung - .05, (z - 1.0)) * 70 + n1 * 2) * sstep(.42, .08, np.hypot(ujung - .05, z - 1.0)) * sstep(.975, .95, z)   # tarikan dari simpul pinggang
        else:
            g = sstep(-.10, .06, (self.u * self.ku - self.batas) / self.ku); blk = sstep(.0, .06, y) * (1 - g); lengan = sstep(.15, .21, np.abs(x)) * (1 - g); r = np.hypot((x - .12) * .82, z - 1.49)
            f = blk * (1 - lengan) * .0060 * (rdg(r * 118 + n1 * 2.2) * .8 + .4 * n2) + lengan * .0052 * rdg(np.arctan2(np.abs(x) - .20, -y) * 9 + n1 * 2.4 + z * 6) * sstep(1.38, 1.22, z) + (1 - g) * .0026 * rdg(th * 19 + n1 * 2.5) * sstep(.45, .9, self.v)
            f = f + g * .0062 * (rdg(self.v * 56 + n1 * 2.0 + s * 2) * .8 + rdg(self.v * 97 - n1 * 2.6) * .35) * (.75 + .4 * n2) + .0040 * rdg(t * 150 + n1 * 2.5) * sstep(.075, .02, t)
        tepi = np.minimum(self.tinggi - t, np.minimum(s, ujung)); f = f + .0014 * sstep(.0170, .0155, tepi) - .0014 * groove(tepi - .0150, .0016)
        return f + .0011 * n2 + .0006 * noise(P, 62, 24)

    def rapat(self, s): return 1 + (1.2 * np.exp(-((s - .06) / .07) ** 2) + 2.2 * np.exp(-((s - self.lutut) / .10) ** 2) if self.izar else .5 * np.exp(-(s / .10) ** 2))

    def bobot(self, W, p, uv):
        """ujung kain di punggung sebagian besar ikut badan, bukan lengan, supaya tidak melar saat lengan maju (sujud, duduk)"""
        if self.izar: return W
        k = .65 * sstep(.02, .09, p[:, 1]) * sstep(self.batas / self.ku, self.batas / self.ku + .10, uv[:, 0])
        for b in ('arm_L', 'fore_L', 'siku_L'): W[:, BI['torso']] += W[:, BI[b]] * k; W[:, BI[b]] *= 1 - k
        return W

    def rumbai(self, ln=.045, n=12):
        """untaian benang di ujung luar kain: pita dari kolom terakhir, searah kainnya lalu jatuh"""
        j = np.round(np.linspace(.13 if self.izar else .02, .99, n) * self.kv).astype(int); a = self.P[j, -1] + self.N[j, -1] * .0015; d = self.P[j, -1] - self.P[j, -12]; d /= np.linalg.norm(d, axis=1, keepdims=True)
        d = d + [0, 0, -.35]; d /= np.linalg.norm(d, axis=1, keepdims=True); return a, a + d * ln + self.N[j, -1] * .003, np.r_[0, np.cumsum(np.linalg.norm(np.diff(a, axis=0), axis=1))]


def lembar(nama):
    if nama not in LEMBAR: LEMBAR[nama] = (LembarBuka if nama in IHRAM['model'] else Lembar)(nama)
    return LEMBAR[nama]


for n, kind in (('izar', 'sarung'), ('rida', 'cape'), ('rida_idtiba', 'capeL')):
    PARTS.setdefault(n, []).append(dict(lembar=n, mat='cloth', kind=kind)); ribbon(n, lambda n=n: lembar(n).rumbai(), 'fringe', kind)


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


for s, n in ((1, 'L'), (-1, 'R')):
    def sole(P, s=s):
        x = s * .107; w = np.interp(P[..., 1], [-.20, -.15, -.11, -.02, .06, .09], [.034, .050, .052, .042, .038, .026])
        return smax(np.maximum(np.abs(P[..., 0] - x) - w, np.maximum(P[..., 1] - .090, -.202 - P[..., 1])), np.abs(P[..., 2] - .0045) - .0055, .004)
    def strap(P, s=s):
        """dua tali lebar melintang di punggung kaki, sedikit menyerong"""
        sh = np.abs(sd_grid(side(P, s), *GRIDS['kaki'][0][0]) - .0045) - .0032; y = P[..., 1] + (P[..., 0] - s * .104) * s * .25
        return np.maximum(np.maximum(sh, .004 - P[..., 2]), np.minimum(np.abs(y + .098), np.abs(y + .036)) - .0150)
    lo, hi = (s * .104 - .07, -.215, -.004), (s * .104 + .07, .10, .12)
    part('sandal', sole, lo, hi, 'sole', 'foot_' + n, h=.0035, crease=TO[1])
    part('sandal', strap, lo, hi, 'sandal', 'foot_' + n, h=.003)


# ---------------------------------------------------------------- gamis, abaya, kemeja, celana
def sleeve_fn(s, g0, g1, wr=0.0, seed=0):
    def fn(P):
        n1 = noise(P, 30, seed + 1); z = P[..., 2]
        a, b, c = side(SH, s) + [-s * .02, 0, -.006], side(EL, s), side(WR, s) + [0, 0, -.012 - wr]
        d = smin(cap(P, a, b, .054 + g0, .043 + g0), cap(P, b, c, .043 + g0, .032 + g1), .03)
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


part('robe_m', robe_fn(.095, [.212, .205, .196, .190, .188, .178, .176, .176], [.182, .172, .160, .150, .146, .132, .130, .128], .013, 61, True), (-.27, -.24, .06), (.27, .24, 1.47), 'cloth', 'kain', h=.0062, hem=.102, knee=.05)
PARTS['robe_m'][0]['fine'] = tailor(PARTS['robe_m'][0]['fn'], .095)
sleeves('robe_m', .013, .012, 'cloth', cuff=True)
part('robe_f', robe_fn(.018, [.270, .250, .226, .208, .200, .186, .182, .180], [.232, .212, .188, .166, .156, .140, .136, .132], .021, 71, False), (-.33, -.30, .0), (.33, .30, 1.47), 'cloth', 'gaun', h=.0066, hem=.025, knee=.1)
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
        q = smin(cap(P, a, b, .100, .074), cap(P, b, c, .074, .060), .006); u = x - (a[0] + (b[0] - a[0]) * np.clip((a[2] - z) / (a[2] - b[2]), 0, 1.9))
        # kerut pendek dan serong: di balik lutut, di selangkang, dan menumpuk sedikit di atas sepatu; di depan jatuh lurus dengan garis setrika
        cr = np.exp(-((z - KN[2] + .01) / .05) ** 2) * sstep(-.03, .04, y) + .8 * np.exp(-((z - .115) / .035) ** 2) + .5 * np.exp(-((z - .78) / .06) ** 2)
        d = smin(d, q - .0030 * rdg(z * 88 + s * u * 46 + y * 30 + n1 * 2.5) * cr - .0030 * np.exp(-(u / .008) ** 2) * (y < 0) * sstep(.74, .66, z), .012)
    d = smin(d, sd_torso(P, .012), .03) - .0028 * n1 + .026 * sstep(.765, .83, z)   # di balik kemeja celananya mengecil; pinggangnya tidak dibuat, karena menembus kemeja saat badan menekuk
    return smax(d, .062 - z, .005)


part('pants', pants_fn, (-.24, -.17, .04), (.24, .19, .85), 'leg', 'trunk', h=.006)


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

GRIP = lambda s: di_tangan(KEPAL['batang'], s)   # poros batang yang digenggam
TELAPAK = lambda s: side(WR, s) + np.array([-s * .012, -.012, -.100])   # tengah telapak yang terbuka
gr = GRIP(-1)
part('flag', lambda P: cap(P, gr + [0, .10, 0], gr + [0, -1.02, 0], .011, .009), (gr[0] - .03, gr[1] - 1.06, gr[2] - .03), (gr[0] + .03, gr[1] + .14, gr[2] + .03), 'acc', 'fore_R', h=.006)
part('flag', lambda P: np.abs(P[..., 2] - gr[2] - .010 * np.sin((P[..., 0] - gr[0]) * 16)) * .9 - .0035 + 1 * np.maximum(0, np.maximum(np.abs(P[..., 0] - gr[0] + .215) - .215, np.abs(P[..., 1] - gr[1] + .85) - .15)),
     (gr[0] - .44, gr[1] - 1.02, gr[2] - .02), (gr[0] + .01, gr[1] - .68, gr[2] + .02), 'flag', 'fore_R', h=.0035)
gc = gr + [.020, 0, -.004]   # gelas lebih tebal daripada batang: porosnya lebih jauh dari telapak
part('cup', lambda P: np.maximum(cap(P, gc + [0, .035, 0], gc + [0, -.12, 0], .028, .036), np.abs(P[..., 1] - gc[1] + .035) - .055), (gc[0] - .05, gc[1] - .11, gc[2] - .05), (gc[0] + .05, gc[1] + .04, gc[2] + .05), 'card', 'fore_R', h=.004)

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
#: pergelangan kanan lansia menekuk supaya kepalannya mendatar di gagang tongkat (jumlah condong badan, lengan atas dan lengan bawahnya)
PALM_TONGKAT = .45
SIKU_TONGKAT = -.42   # gagangnya cukup tinggi supaya siku tetap sedikit menekuk saat tongkat dijangkau ke depan


def cane_space():
    """letak telapak kanan lansia yang berdiri bertongkat"""
    at = lambda q, a: Matrix.Translation(Vector(q)) @ Matrix.Rotation(a, 4, 'X') @ Matrix.Translation(-Vector(q))
    return at((0, 0, HIP_Z), .22) @ at(side(SH, -1), -.30) @ at(side(EL, -1), SIKU_TONGKAT) @ at(side(WR, -1), PALM_TONGKAT)


def cane():
    M = cane_space(); I = M.inverted(); g = M @ Vector(gr)
    return [np.array(I @ Vector(q)) for q in ((g.x, g.y, g.z), (g.x - .015, g.y - .02, .012), (g.x, g.y - .062, g.z + .004), (g.x, g.y + .055, g.z))]


CN = cane(); print('UJUNG_TONGKAT', [round(float(q), 4) for q in (CN[1][0], CN[1][2], -CN[1][1])]); lo_, hi_ = np.min(CN, 0) - .03, np.max(CN, 0) + .03
part('tongkat', lambda P: cap(P, CN[0], CN[1], .0115, .0095), lo_, hi_, 'acc', 'palm_R', .0045)
part('tongkat', lambda P: cap(P, CN[2], CN[3], .0135, .0135), lo_, hi_, 'acc', 'palm_R', .0045)


# ---------------------------------------------------------------- anggaran segitiga
# per simpul, satu baris angka per potongan (urut seperti dipanggil di atas): (pemain, kerumunan dekat, sedang, jauh); 0 = tidak dibuat.
# Sasaran satu orang berbusana lengkap: pemain dan tokoh <= 5.000, kerumunan sekitar 3.000 / 1.500 / 400.
TIER = {'pemain': 0, 'lod0': 1, 'lod1': 2, 'lod2': 3, 'lod3': 4}
SL = (160, 130, 80, 16)
TRIS = {
    # tangan pemain dan kerumunan dekat (1) jumlahnya ditentukan JALA_TANGAN: 466 dan 146
    'body': [(0, 800, 440, 110), (404, 230, 120, 36), (1, 1, 50, 10), (1, 1, 50, 10), (96, 0, 0, 0), (84, 0, 0, 0)], 'lengan': [(230, 0, 0, 0), (1, 0, 0, 0), (1, 0, 0, 0)],
    'kaki': [(136, 0, 0, 0)] * 2, 'sepatu': [(120, 0, 0, 0)] * 2,
    'hair': [(330, 260, 110, 26)], 'hair_short': [(300, 220, 100, 24)], 'hair_medium': [(330, 260, 110, 26)],
    # kerudung: (kolom, baris) jaringnya per tingkat
    'hijab_travel': [((26, 11), 0, 0, 0)], 'hijab_short': [((28, 12), (22, 11), (16, 9), (8, 5))], 'hijab': [((30, 12), (24, 11), (18, 9), (8, 5))], 'hijab_square': [((30, 12), 0, 0, 0)],
    'hijab_waist': [((29, 13), 0, 0, 0)], 'hijab_long': [((31, 13), (26, 12), (20, 10), (8, 5))],
    'izar': [((28, 12), (27, 12), (21, 10), (9, 5)), (22, 0, 0, 0)], 'rida': [((36, 12), (31, 11), (21, 10), (11, 5)), (22, 0, 0, 0)], 'rida_idtiba': [((40, 12), (31, 11), (21, 10), (11, 5)), (22, 0, 0, 0)],
    'sandal': [(34, 0, 0, 0), (68, 0, 0, 0)] * 2, 'belt': [(90, 0, 0, 0), (68, 0, 0, 0)], 'kopiah': [(170, 120, 64, 18)],
    'robe_m': [(1040, 700, 420, 100), SL, SL], 'robe_f': [(1000, 700, 395, 100), SL, SL], 'shirt': [(700, 480, 264, 70), SL, SL], 'pants': [(600, 440, 280, 70)],
    'vest': [(560, 360, 205, 60)], 'idcard': [(30, 14, 14, 0), (12, 0, 0, 0), (48, 36, 24, 0)], 'idcard_f': [(30, 14, 14, 0), (12, 0, 0, 0)],
    'bag': [(144, 90, 52, 0), (54, 34, 24, 0)], 'bag_f': [(130, 70, 40, 0), (54, 34, 24, 0)], 'bag_i': [(54, 34, 24, 0)], 'tongkat': [(70, 40, 24, 10), (40, 24, 12, 0)],
    'flag': [(50, 0, 0, 0), (110, 0, 0, 0)], 'cup': [(80, 0, 0, 0)], 'backpack': [(176, 0, 0, 0), (96, 0, 0, 0)], 'backpack_out': [(176, 0, 0, 0), (96, 0, 0, 0)],
    'handbag': [(120, 0, 0, 0), (60, 0, 0, 0)], 'shopbag': [(80, 0, 0, 0), (60, 0, 0, 0)], 'docs': [(12, 0, 0, 0), (12, 0, 0, 0)],
}
# tingkat ke-4 (`lod3`, orang yang tingginya tinggal belasan sampai dua puluhan titik di layar): sekitar 130 segitiga sekujur badan, supaya kerumunannya bisa jauh lebih banyak
SANGAT_JAUH = {'body': (30, 12, 4, 4, 0, 0), 'hair': (10,), 'hair_short': (10,), 'hair_medium': (10,), 'hijab_short': ((6, 3),), 'hijab': ((6, 3),), 'hijab_long': ((6, 3),), 'izar': ((6, 2),), 'rida': ((8, 2),), 'rida_idtiba': ((8, 2),),
               'kopiah': (10,), 'robe_m': (30, 6, 6), 'robe_f': (30, 6, 6), 'shirt': (24, 6, 6), 'pants': (24,), 'vest': (24,)}
TRIS = {k: [(*t, (SANGAT_JAUH.get(k, ()) + (0,) * 9)[i]) for i, t in enumerate(v)] for k, v in TRIS.items()}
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
FOLDS = {'izar': 1024, 'rida': 1024, 'rida_idtiba': 1024, 'robe_m': 1024, 'robe_f': 1024, **dict.fromkeys(KERUDUNG['model'], 512)}


def bake_folds(node, me, fns, piece, lembar=None):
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
            if lembar: g, teduh = lembar.halus(np.stack([(x + .5) / n, (y + .5) / n], 1))
            else:
                for _ in range(5):   # turun ke permukaan halus sepanjang arah normalnya
                    q = q - np.clip(fn(q), -.008, .008)[:, None] * m
                far = np.linalg.norm(q - p, axis=1) > .03; q[far] = p[far]; g = grad(fn, q, .0011)
            bad = (g * m).sum(1) < .15; g[bad] = m[bad]
            M_ = np.stack([T[y, x], B[y, x], m], -1); v = np.linalg.solve(M_ + np.eye(3) * 1e-9, g[..., None])[..., 0]
            v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); v[v[:, 2] < .1] = (0, 0, 1); out[y, x] = v
            tall[y, x] = teduh if lembar else 1 - np.mean([np.clip((h * .62 - fn(q + g * h)) / (h * .62), 0, 1) for h in (.007, .016, .032)], 0)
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


BUKAN_BADAN = ('flag', 'tongkat', 'cup', 'docs', 'shopbag', 'handbag')


def kecil(v, k=.065):
    """kepala dibentuk seukuran tengkorak `HC`, lalu diperkecil bersama rambut, kerudung dan kopiahnya: tinggi badan menjadi 7,4 kali tinggi kepala dan lehernya lebih jenjang.
    Ubun-ubunnya tetap di TOPZ; di bawah 1,39 m tidak ada yang berubah"""
    s = 1 - k * sstep(1.39, 1.47, v[:, 2]); return np.stack([v[:, 0] * s, .006 + (v[:, 1] - .006) * s, TOPZ - (TOPZ - v[:, 2]) * s], 1)


GEMBUNG = {'lod1': .004, 'lod2': .012, 'lod3': .020}


def build(tier):
    """tier: pemain | lod0 | lod1 | lod2 | lod3 (empat yang terakhir untuk kerumunan, nama simpulnya berakhiran tingkatnya)"""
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
                V.append(v); F.append(f + base); N.append(nm); w_ = weights(v, p['kind']); W.append(lembar(node).bobot(w_, v, np.ones((len(v), 2))) if node in IHRAM['model'] else w_); MI.append(np.full(len(f), mats.index(p['mat']))); PI_.append(np.full(len(f), -1)); base += len(v)
                RUV.append(np.concatenate([np.stack([along, np.zeros(k)], 1), np.stack([along, np.ones(k)], 1)])); continue
            key = (node, i)
            if 'lembar' in p:
                L = lembar(node); DENSE[key] = L.padat(); v, nm, uv, f = L.jala(*want); w_ = weights(v, p['kind'], crowd); W.append(L.bobot(w_, v, uv) if node in IHRAM['model'] else w_)
                if tier in GEMBUNG: v = v + nm * (GEMBUNG[tier] + .002)
                if p['mat'] not in mats: mats.append(p['mat'])
                V.append(v); F.append(f + base); N.append(nm); MI.append(np.full(len(f), mats.index(p['mat']))); PI_.append(np.full(len(f), -1)); RUV.append(uv); base += len(v); continue
            RUV.append(None)
            if 'lengan' in p:
                v, f, nm = jala_lengan(p['lengan']); lab = np.where(v[f].mean(1)[:, 2] > EL[2], 'armU_L' if p['lengan'] > 0 else 'armU_R', 'armLo')
                for m in dict.fromkeys(lab):
                    if m not in mats: mats.append(m)
                V.append(v); F.append(f + base); N.append(nm); W.append(weights(v, 'body', crowd)); MI.append(np.array([mats.index(m) for m in lab])); PI_.append(np.full(len(f), -1)); base += len(v); continue
            if key not in DENSE:
                DENSE[key] = surf(p['fn'], p['lo'], p['hi'], p['h'])
                if p['hem']: DENSE[key] = cut(*DENSE[key], (0, 0, p['hem']), (0, 0, -1), True)
                if 'pilih' in p: v, f = DENSE[key]; DENSE[key] = v, f[p['pilih'](v[f].mean(1))]
            if 'tangan' in p and tier in JALA_TANGAN:
                v, f, nm, bagian = jala_tangan(p['tangan'], tier); wv = weights(v, p['kind'], crowd); sfx = p['kind'][-1]
                bobot_jari(v, bagian, wv, sfx)
                if p['mat'] not in mats: mats.append(p['mat'])
                V.append(v); F.append(f + base); N.append(nm); W.append(wv); MI.append(np.full(len(f), mats.index(p['mat']))); PI_.append(np.full(len(f), -1)); base += len(v); print('tangan', tier, len(f)); continue
            v, f = decimate(*DENSE[key], want, 0 if crowd else p['knee'])
            if p['crease'] and not crowd: v, f = cut(v, f, (0, p['crease'], 0), (0, 1, 0))
            nm = grad(p['whole'], v, {'pemain': .0045, 'lod0': .006, 'lod1': .008, 'lod2': .014, 'lod3': .020}[tier])
            # tingkat jauh: kain digembungkan sedikit supaya badan di baliknya tidak menembus sisi-sisinya yang besar
            if p['mat'] in CLOTH and tier in GEMBUNG: v = v + nm * GEMBUNG[tier]
            # arah sisi harus sama dengan arah normal
            fn_ = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); flip = np.einsum('ij,ij->i', fn_, nm[f].mean(1)) < 0
            if flip.mean() > .5: f = f[:, ::-1]
            lab = p['mat'](v[f].mean(1)) if callable(p['mat']) else np.full(len(f), p['mat'], object)
            wv = weights(v, p['kind'], crowd)
            # tingkat jauh: sisi besar di samping pinggul bisa memuat titik yang ikut paha; sisi itu bukan lengan, jadi tidak berwarna kulit
            if crowd and callable(p['mat']): lab = np.where((lab == 'armLo') & (wv[:, [k for n, k in BI.items() if n.startswith(('hips', 'leg', 'shin'))]].sum(1)[f] >= .5).any(1), 'hip', lab)
            for m in dict.fromkeys(lab):
                if m not in mats: mats.append(m)
            V.append(v); F.append(f + base); N.append(nm); W.append(wv); MI.append(np.array([mats.index(m) for m in lab])); PI_.append(np.full(len(f), i)); base += len(v)
        if not V: continue
        RUV = np.concatenate([np.zeros((len(v), 2)) if r is None else r for v, r in zip(V, RUV)])
        V, F, N, W, MI, PI_ = map(np.concatenate, (V, F, N, W, MI, PI_))
        if crowd:   # kerumunan digerakkan shader yang hanya mengenal sendi besar: jari tangan ikut telapak, jari kaki ikut kaki, kain ikut paha
            no_elbow(W)
            for a in SENDI_UJUNG:
                for s in 'LR': W[:, BI[a + '_' + s]] += W[:, BI[a + '_ujung_' + s]]; W[:, BI[a + '_ujung_' + s]] = 0      # kerumunan: buku ujung ikut buku tengah
            if tier == 'lod1': k = W[:, [BI['jari_L'], BI['jari_R']]] * sstep(-.114, -.136, V[:, 2] - WR[2])[:, None]; W[:, [BI['tengah_L'], BI['tengah_R']]] += k; W[:, [BI['jari_L'], BI['jari_R']]] -= k   # tangan sederhana: keempat jari menutup bersama
            for a, b_ in ([] if tier in ('lod0', 'lod1') else [(n, 'jari_' if n in TULANG_TANGAN[:4] else 'palm_') for n in TULANG_TANGAN[:6]] + [('jari_', 'palm_')]) + [('toe_', 'foot_'), ('paha_', 'leg_')]:   # di kejauhan tangan tidak menggenggam
                for q in 'LR': W[:, BI[b_ + q]] += W[:, BI[a + q]]; W[:, BI[a + q]] = 0
        # paling banyak empat tulang per titik
        o4 = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o4, 0, 1); W /= W.sum(1, keepdims=True)
        dv, df, b = [], [], 0
        for i in range(len(ps)):
            if (node, i) in DENSE: a, c = DENSE[(node, i)]; dv.append(a); df.append(c + b); b += len(a)
        tree = BVHTree.FromPolygons(np.concatenate(dv).tolist(), np.concatenate(df).tolist())
        A = np.clip(ao(V, N, [tree], 14, lift=.018) if crowd else ao(V, N, [tree], lift=.0015 if node == 'kaki' else .020 if node in IHRAM['model'] else .010 if node in LEMBAR else .005), 0, 1); A = .60 + .40 * A if node in IHRAM['model'] else .34 + .66 * A ** 1.15   # kain putih yang tebal tidak pernah segelap itu
        name = node + (f'_{tier}' if crowd else ''); me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.update()
        me.polygons.foreach_set('use_smooth', [True] * len(F)); me.polygons.foreach_set('material_index', MI.tolist())
        for m in mats: me.materials.append(M[m])
        me.normals_split_custom_set_from_vertices(N.tolist())
        ca = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.stack([A, A, A, np.ones_like(A)], 1).ravel())
        me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if tier == 'pemain' and node in FOLDS:
            uv = me.uv_layers.new(name='UVMap'); q = RUV[F.reshape(-1)]; q[:, 1] = 1 - q[:, 1]; uv.uv.foreach_set('vector', q.ravel())
            if node in LEMBAR: bake_folds(node, me, [None], np.where(MI == mats.index(ps[0]['mat']), 0, -1), LEMBAR[node])   # tanpa rumbai: koordinatnya dalam meter dan akan menimpa gambar kainnya
        if tier == 'pemain' and node in FOLDS and node not in LEMBAR:
            unwrap(o, PI_ >= 0); me = o.data; got = np.empty(len(F) * 6); me.uv_layers['UVMap'].uv.foreach_get('vector', got)
            got = got.reshape(-1, 2); rib = np.repeat(PI_ < 0, 3); got[rib] = q[rib]; me.uv_layers['UVMap'].uv.foreach_set('vector', got.ravel())   # koordinat rumbai dikembalikan
            bake_folds(node, me, [p.get('fine') for p in ps], PI_)
        if node not in BUKAN_BADAN:
            me = o.data; q = kecil(V); me.vertices.foreach_set('co', q.ravel()); me.update(); me.normals_split_custom_set_from_vertices(N.tolist())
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
        for b, ibu in (*((k, 'jari_') for k in BUKU.values()), ('jempol', 'palm_'), ('ibu', 'jempol_')): q = np.array(SENDI_JARI[b]); J[b + '_' + n] = (di_tangan(q, s), di_tangan(q + [0, 0, -.05], s), ibu + n)
        for b, q in SENDI_UJUNG.items(): J[b + '_ujung_' + n] = (di_tangan(np.array(q), s), di_tangan(np.array(q) + [0, 0, -.03], s), b + '_' + n)
        J['siku_' + n] = (side(EL, s), side(EL, s) - [0, 0, .1], 'arm_' + n)
        J['leg_' + n] = (side(HJ, s), side(KN, s), 'hips'); J['shin_' + n] = (side(KN, s), side(AN, s), 'leg_' + n)
        J['foot_' + n] = (side(AN, s), side(AN, s) + [0, -.12, -.05], 'shin_' + n); J['toe_' + n] = (side(TO, s), side(TO, s) + [0, -.07, 0], 'foot_' + n)
        J['paha_' + n] = (side(HJ, s), side(HJ, s) - [0, 0, .4], 'leg_' + n); J['lipat_' + n] = (side(KN, s), side(KN, s) - [0, 0, .1], 'leg_' + n); J['kain_' + n] = (side(KN, s), side(KN, s) - [0, 0, .4], 'shin_' + n)
        u = KN + (AN - KN) * (KN[2] - UJUNG) / (KN[2] - AN[2]); J['ujung_' + n] = (side(u, s), side(u, s) - [0, 0, .3], 'kain_' + n)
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


def reach(o, loc, sfx, target, pole=(0, .3, -1), twist=0.0, grip=.8, titik=None):
    """lengan menjangkau `target` (titik genggam tangan, ruang dunia): sudut bahu dan siku dihitung, siku mengarah ke `pole`"""
    s = 1 if sfx == 'L' else -1
    a, b, c = Vector(side(SH, s)), Vector(side(EL, s)), Vector(side(WR, s) + (TELAPAK(s) - side(WR, s)) * grip)
    c = titik or c; T = torso_space(o, loc).inverted() @ Vector(target); la, lb = (b - a).length, (c - b).length
    d = T - a; L = min(d.length, (la + lb) * .999); u = d.normalized(); T = a + u * L
    pv = Vector((pole[0] * s, pole[1], pole[2])); pv = (pv - u * pv.dot(u)).normalized()
    x = (la * la - lb * lb + L * L) / (2 * L); y = math.sqrt(max(0, la * la - x * x)); E = a + u * x + pv * y
    qa = (b - a).rotation_difference(E - a); w = (T - E).normalized()
    qb = Quaternion(w, twist * s) @ (c - b).rotation_difference(w)
    o['arm_' + sfx] = qa; o['fore_' + sfx] = qa.inverted() @ qb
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


def jalan(t, L, arm=.34, yaw=.05, lean=.02, elbow=.22, tapak=.62, datar=False, extra=None, goyang=.016, lari=None):
    """orang berjalan dengan panjang langkah ganda `L` meter (langkah.py): letak telapaknya ditentukan dulu supaya menapak tanpa tergelincir, baru sudut pinggul dan lututnya dihitung.
    `lari` = tinggi angkat kaki saat berlari kecil (ada saat kedua kaki melayang)"""
    if lari: tapak = LANGKAH.TAPAK_LARI
    f = TAU * t; o = {}
    for n, s in (('L', 1), ('R', -1)): w = arm * s * S(f); o['arm_' + n] = (w + .03, 0, 0); o['fore_' + n] = (-elbow - .55 * arm * (1 - s * S(f)) / 2, 0, 0)
    o.update({'hips': (lean, .030 * C(f), -yaw * S(f)), 'torso': (0, -.036 * C(f), yaw * 1.9 * S(f)), 'head': (-lean * .5, .008 * C(f), -yaw * .8 * S(f))}); o.update(extra or {})
    z = LANGKAH.pinggul_lari(L) if lari else LANGKAH.pinggul(L, tapak, datar=datar); i = (t - .25) % 1 * len(z); j = int(i); z = z[j % len(z)] * (1 - i + j) + z[(j + 1) % len(z)] * (i - j); loc = (-goyang * C(f), 0, float(z))
    H = Q(o['hips']); T = Matrix.Translation(loc) @ about(Vector((0, 0, HIP_Z)), H)
    for n, s in (('L', 1), ('R', -1)):
        p = (t - .25 + (0 if s > 0 else .5)) % 1; P, q = LANGKAH.telapak_lari(p, L, angkat=lari) if lari else LANGKAH.telapak(p, L, tapak, datar=datar); th, k = LANGKAH.sendi(P, z)
        hj, an = T @ Vector(side(HJ, s)), Vector((s * .088, -P[0], P[1])); vt, vs = Vector(side(KN, s) - side(HJ, s)), Vector(side(AN, s) - side(KN, s))
        la, lb = vt.length, vs.length; d = an - hj; D = min(d.length, (la + lb) * .9998); u = d.normalized(); x = (la * la - lb * lb + D * D) / (2 * D); pv = Vector((0, -1, 0)); pv = (pv - u * pv.dot(u)).normalized()
        K = hj + u * x + pv * math.sqrt(max(0, la * la - x * x)); aim = lambda rest, to, a: (qx(a) @ rest).rotation_difference(to) @ qx(a)
        dt, ds, df = aim(vt, K - hj, -th), aim(vs, an - K, k - th), qx(-float(q)); naik = max(0, -float(q)) * (1 if p <= tapak else 1 - LANGKAH.naik(0, .45, (p - tapak) / (1 - tapak)))
        o['leg_' + n] = H.inverted() @ dt; o['shin_' + n] = dt.inverted() @ ds; o['foot_' + n] = ds.inverted() @ df; o['toe_' + n] = qx(-naik)
    return o, loc


def still(o, dz=None):
    o.setdefault('shin_L', (.04, 0, 0)); o.setdefault('shin_R', (.04, 0, 0)); o.setdefault('leg_L', (-.02, 0, 0)); o.setdefault('leg_R', (-.02, 0, 0))
    o.setdefault('foot_L', (-.02, 0, 0)); o.setdefault('foot_R', (-.02, 0, 0))
    return o, (0, 0, ground(o) if dz is None else dz)


def breathe(t, k=1): return (.008 * k * S(TAU * t * 2), 0, 0)
def pegang(o, loc, sfx, target, arah=(0, -1, 0), pole=(.5, .6, -1), putar=(-.9, .9), g=1.0):
    """tangan menggenggam batang: poros genggaman di `target` dan searah `arah` (ruang dunia). Putaran lengan bawah (`putar` = batasnya) dan tekuk pergelangan
    (paling banyak .65 radian) dicari yang paling lurus dengan batangnya; `g` < 1 untuk batang yang lebih tebal"""
    s = 1 if sfx == 'L' else -1; w, h = Vector(side(WR, s)), Vector(GRIP(s)); d = Vector(arah).normalized(); T = torso_space(o, loc).to_3x3()

    def coba(t, p):
        P = Q((p, 0, 0)); c = w + P @ (h - w); reach(o, loc, sfx, target, pole, t, titik=c)
        m = T @ o['arm_' + sfx].to_matrix() @ o['fore_' + sfx].to_matrix() @ P.to_matrix(); return (1 - (m @ Vector((0, -1, 0))).dot(d)) + .02 * p * p + .004 * t * t
    t, p, lt, lp = sum(putar) / 2, .2, (putar[1] - putar[0]) / 2, .45
    for _ in range(9):   # kisi yang makin rapat; hasilnya berubah halus dari bingkai ke bingkai
        _, t, p = min((coba(a, b), a, b) for a in np.clip([t - lt, t - lt / 2, t, t + lt / 2, t + lt], *putar) for b in np.clip([p - lp, p - lp / 2, p, p + lp / 2, p + lp], -.25, .65)); lt *= .5; lp *= .5
    coba(t, p); o['palm_' + sfx] = Q((p, 0, 0)); o.update(kepal(s, g)); return o


def genggam(o, loc, **kw):
    for n, v in kw.items(): pegang(o, loc, n, *v)
    return o, loc


def hands(o, loc, **kw):
    for n, v in kw.items(): reach(o, loc, n, *v)
    return o, loc


ACTIONS = []
#: klip berjalan (fungsi `jalan`): jari kakinya ikut menekuk
MELANGKAH = ('Walk', 'WalkR', 'WalkL', 'Push', 'PushR', 'CarryBag', 'CarryBagR', 'PullSuitcase', 'PullSuitcaseR', 'WalkF', 'WalkRF', 'CarryBagF', 'CarryBagRF', 'PullSuitcaseF', 'PullSuitcaseRF', 'Jog', 'JogR')
CLIPS = []
def clip(name, frames, fn): CLIPS.append((name, frames, fn))


def half(q, s):
    """setengah tekuk dan setengah putaran lengan bawah: gerak tulang bantu `siku_`"""
    ax = Vector(side(WR, s) - side(EL, s)).normalized(); a = 2 * math.atan2(Vector(q[1:]).dot(ax), q.w); a -= TAU * round(a / TAU)
    b = q @ Quaternion(ax, -a); return Quaternion().slerp(b if b.w > 0 else -b, .5) @ Quaternion(ax, a / 2)


def play(rig, name, frames, fn):
    a = bpy.data.actions.new(name); rig.animation_data.action = a; last = {}
    for f in range(0, frames + 1, 1 if name in MELANGKAH else 2):
        o, loc = fn(f / frames); o = {**o, **{'siku_' + n: half(Q(o.get('fore_' + n, (0, 0, 0))), s) for s, n in ((1, 'L'), (-1, 'R'))}}
        for pb in rig.pose.bones:
            Mb = pb.bone.matrix_local.to_3x3(); q = (Mb.inverted() @ Q(o.get(pb.name, (0, 0, 0))).to_matrix() @ Mb).to_quaternion()
            if pb.name in last and last[pb.name].dot(q) < 0: q.negate()
            last[pb.name] = q.copy(); pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=f + 1)
            if pb.name in o.get('tebal', {}): pb.scale = o['tebal'][pb.name]; pb.keyframe_insert('scale', frame=f + 1)   # sumbu tulang tegak: X = lebar, Z = depan-belakang
        hb = rig.pose.bones['hips']; hb.location = hb.bone.matrix_local.to_3x3().inverted() @ Vector(loc); hb.keyframe_insert('location', frame=f + 1)
    ACTIONS.append((name, a))


Y = lambda s, y, z: (s, y, z)
# lansia: badan membungkuk, langkah pendek, tangan kanan bertumpu pada tongkat. Sudutnya sama dengan sikap `elder` di kerumunan (people/Figures.tsx).
ELDER = dict(lean=.22, arm=-.30, fore=-.25)


TONGKAT_Y = float((cane_space() @ Vector(CN[1])).y)      # letak ujung tongkat saat berdiri


def tancap(o, loc, y, z):
    """ujung tongkat tepat di (y, z): siku dan pergelangan kanan dicari (Newton). Selama kaki kiri menapak ujungnya diam di lantai, lalu diangkat dan dipindah ke depan
    bersama ayunan kaki itu. Rumus yang sama dipakai kerumunan (`caneArm` di src/game/render/people/grasp.ts)"""
    T = torso_space(o, loc) @ about(Vector(side(SH, -1)), Q(o['arm_R']))

    def ujung(a, b): q = T @ about(Vector(side(EL, -1)), Q((a, 0, 0))) @ about(Vector(side(WR, -1)), Q((b, 0, 0))) @ Vector(CN[1]); return np.array([q.y - y, q.z - z])
    x = np.array([SIKU_TONGKAT, PALM_TONGKAT])
    for _ in range(12): e = ujung(*x); J = np.column_stack([(ujung(x[0] + 1e-4, x[1]) - e) / 1e-4, (ujung(x[0], x[1] + 1e-4) - e) / 1e-4]); x = x - np.clip(np.linalg.solve(J, e), -.2, .2)
    assert np.abs(ujung(*x)).max() < 1e-3 and -.9 < x[0] < .02 and -.25 < x[1] < .9, ('tongkat', x, ujung(*x)); o['fore_R'], o['palm_R'] = (x[0], 0, 0), (x[1], 0, 0)


LANSIA = .66      # panjang langkah ganda klip lansia (m): 0,62 m/dtk


def elder(t, walk):
    f = TAU * t; w = S(f) if walk else 0
    o, loc = jalan(t, LANSIA, .12, .03, 0, .25, .66, True, goyang=.020) if walk else still({})
    o.update({'torso': (ELDER['lean'] + (0 if walk else breathe(t)[0]), -.012 * w, .03 * w), 'head': (-.06, 0, 0 if walk else .10 * S(f)),
              'arm_R': (ELDER['arm'] - .10 * w, 0, 0), 'fore_R': (ELDER['fore'], 0, 0), 'arm_L': (-.03 + .14 * w, 0, 0), 'fore_L': (-.20, 0, 0)})
    if not walk: o.update({n + s: (v, 0, 0) for s in 'LR' for n, v in (('leg_', -.12), ('shin_', .24), ('foot_', -.12))})
    o['arm_R'] = (ELDER['arm'] - .18 * w, 0, 0); loc = loc if walk else (0, 0, ground(o)); o.update(kepal(-1)); maju, angkat = LANGKAH.tongkat(t - .25) if walk else (0, 0)
    tancap(o, loc, TONGKAT_Y - LANSIA * maju, .012 + .045 * angkat); return o, loc


clip('IdleL', 120, lambda t: elder(t, False))
clip('WalkL', 32, lambda t: elder(t, True))
# mendorong kursi roda: kedua tangan di gagang (letaknya sama dengan kursi_roda.glb, pendorong 0,72 m di belakang pusat kursi)
PUSHH = lambda s: ((s * .245, -.375, .9245), (0, -1, .275))   # tengah karet gagang dan arahnya (menurun ke pendorong)
DORONG = lambda p: genggam(*p, L=PUSHH(1), R=PUSHH(-1))
clip('Push', 30, lambda t: DORONG(jalan(t, 1.0, 0, .02, .07, goyang=.008)))
clip('PushR', 26, lambda t: DORONG(jalan(t, 1.0 * 26 / 30, 0, .02, .06, goyang=.008)))
clip('PushIdle', 60, lambda t: DORONG(still({'torso': (.06, 0, 0), 'head': (.02, 0, .06 * S(TAU * t))})))
LANGKAH_R = 1.15 * 26 / 30      # berkain panjang: langkahnya lebih pendek dan lebih kerap; 1,15 m/dtk
clip('Walk', 30, lambda t: jalan(t, 1.25))
clip('WalkR', 26, lambda t: jalan(t, LANGKAH_R, .30))
# laju pemain (3,2 m/dtk): jalan cepat, langkahnya lebih panjang dan badan agak condong; lalu berlari kecil. Yang berkain panjang melangkah lebih pendek dan lebih kerap
CEPAT, CEPAT_R = (1.65, .53), (1.45, .54)
cepat = lambda t, r=False, arm=.50, **kw: jalan(t, (CEPAT_R if r else CEPAT)[0], arm, .075, .06, .55, (CEPAT_R if r else CEPAT)[1], goyang=.010, **kw)
clip('WalkF', 16, lambda t: cepat(t))
clip('WalkRF', 15, lambda t: cepat(t, True, .44))
clip('Jog', 16, lambda t: jalan(t, 2.5, .62, .09, .11, 1.25, goyang=.006, lari=.17))
clip('JogR', 14, lambda t: jalan(t, 2.1, .52, .08, .09, 1.20, goyang=.006, lari=.12))
clip('CarryBag', 30, lambda t: jalan(t, 1.25, .32, .04, .02, .20, extra={'arm_L': (-.06, -.05, 0), 'fore_L': (-.05, 0, 0), **kepal(1)}))
clip('CarryBagR', 26, lambda t: jalan(t, LANGKAH_R, .28, .04, .02, .20, extra={'arm_L': (-.06, -.05, 0), 'fore_L': (-.05, 0, 0), **kepal(1)}))
TAS = {'arm_L': (-.06, -.05, 0), 'fore_L': (-.05, 0, 0), **kepal(1)}
clip('CarryBagF', 16, lambda t: cepat(t, False, .40, extra=TAS))
clip('CarryBagRF', 15, lambda t: cepat(t, True, .36, extra=TAS))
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
clip('RaiseFlag', 60, lambda t: still({'arm_R': (-.62 + .03 * S(TAU * t), 0, 0), 'fore_R': (-.92, 0, 0), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0), 'head': (0, 0, .12 * S(TAU * t)), **kepal(-1)}))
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
PULLH = (-.285, .239, .831)      # tangan kanan memegang gagang koper di belakang (sama dengan letak koper di render/Character.tsx)


def pull(base):
    o, loc = base
    return genggam(o, loc, R=(PULLH, (1, 0, 0), (-.3, 1, -.2), (0, 1.9), .95))


clip('HoldSuitcase', 120, lambda t: pull(still({'head': (0, 0, .10 * S(TAU * t)), 'torso': breathe(t), 'arm_L': (.03, 0, 0), 'fore_L': (-.25, 0, 0)})))
clip('PullSuitcase', 30, lambda t: pull(jalan(t, 1.25, .32, .02, .05)))
clip('PullSuitcaseR', 26, lambda t: pull(jalan(t, LANGKAH_R, .28, .02, .05)))
clip('PullSuitcaseF', 16, lambda t: pull(cepat(t, False, .40)))
clip('PullSuitcaseRF', 15, lambda t: pull(cepat(t, True, .36)))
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
    o.update(kepal(-1, .62))   # gelas lebih tebal: jarinya melingkar lebih longgar
    return o, loc


clip('Drink', 96, drink)


# ---------------------------------------------------------------- salat
# Dua rakaat dari `gerak_salat.json` (gerakan karya sameka, CC BY 4.0; lihat ambil_gerak_salat.py), dipindahkan ke rangka ini. Ilustrasi, belum ditinjau pembimbing manasik.
# Rujukan memberi letak sendi per waktu; sikap diamnya memakai ukuran badan ini. `warp` membagi selisih keduanya secara halus di antara dua sikap diam,
# jadi irama geraknya dari rujukan, sedangkan ujung kaki, lutut, telapak tangan dan dahi benar-benar menempel di lantai.
HEADV = None
KNEE = .067          # tinggi sendi lutut saat lutut bertumpu di lantai
RAKAAT = 47 / 3      # rakaat kedua di rujukan = rakaat pertama digeser sekian detik


def head_low(o, loc):
    """titik kepala yang paling rendah: tingginya, dan letak depan-belakangnya"""
    global HEADV
    if HEADV is None: v = DENSE[('body', 1)][0]; v = kecil(v); HEADV = np.c_[v, np.ones(len(v))][v[:, 2] > 1.50]
    p = HEADV @ np.array(torso_space(o, loc) @ about(Vector((0, .014, NECK)), Q(o['head']))).T; i = p[:, 2].argmin()
    return p[i, 2], p[i, 1]


def hand_to(o, loc, sfx, wrist, pole, f, n, flat, last):
    """pergelangan di `wrist`, jari ke arah `f`, telapak menghadap `n` (ruang dunia). Putarannya dipikul lengan bawah, tekukannya pergelangan"""
    s = 1 if sfx == 'L' else -1; reach(o, loc, sfx, wrist, pole, 0, 0)
    def frame(f, n): f = Vector(f).normalized(); n = Vector(n); n = (n - f * n.dot(f)).normalized(); return Matrix((f, n, f.cross(n))).transposed()
    want = (frame(f, n) @ frame((0, 0, -1), (-s, 0, 0)).inverted()).to_quaternion(); ax = Vector(side(WR, s) - side(EL, s)).normalized()
    p = (torso_space(o, loc).to_quaternion() @ o['arm_' + sfx] @ o['fore_' + sfx]).inverted() @ want
    a = 2 * math.atan2(Vector((p.x, p.y, p.z)).dot(ax), p.w); a += TAU * round((last - a) / TAU); t = Quaternion(ax, a)
    o['fore_' + sfx] = o['fore_' + sfx] @ t; o['palm_' + sfx] = t.inverted() @ p; o['jari_' + sfx] = Quaternion((0, 1, 0), -s * .43 * flat)   # jari diluruskan dari lengkung santainya
    return a


def salat():
    j = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gerak_salat.json'), encoding='utf-8'))
    hz = j['hz']; G = {k: np.array(v) / 1000 for k, v in j.items() if isinstance(v, list)}; n = len(G['pinggul']); END = (n - 1) / hz
    for k in G:
        if G[k].shape[1] == 3 and not k.startswith('arah'): G[k] = G[k] * HJ[2]   # panjang dalam satuan tinggi sendi paha
    at = lambda t: int(round(t * hz)); two = lambda *h: [(a + d, b + d, v) for d in (0, RAKAAT) for a, b, v in h]

    def warp(ref, holds):
        """geser lintasan `ref` supaya tepat bernilai v pada tiap selang (mulai, selesai, v)"""
        ref = np.asarray(ref, float); e = np.zeros_like(ref); holds = sorted(holds, key=lambda h: h[0])
        for a, b, v in holds: i = slice(at(a), at(b) + 1); e[i] = (v[i] if np.ndim(v) == ref.ndim and len(v) == n else v) - ref[i]
        for (_, b, _), (a, _, _) in zip(holds, holds[1:]):
            i, k = at(b), at(a); w = sstep(0, 1, np.linspace(0, 1, k - i + 1)); e[i:k + 1] = e[i] + (e[k] - e[i]) * (w if ref.ndim == 1 else w[:, None])
        return ref + e

    def soft(a):   # sentakan tangan rujukan (sampai 3,6 m/dtk) diperhalus
        g = np.exp(-(np.arange(-4, 5) / 1.8) ** 2 / 2); a = np.pad(a, ((4, 4), (0, 0)), 'edge'); return np.stack([np.convolve(c, g / g.sum(), 'valid') for c in a.T], 1)

    pitch = lambda q: np.arctan2(2 * (q[:, 2] * q[:, 3] + q[:, 1] * q[:, 0]), 1 - 2 * (q[:, 1] ** 2 + q[:, 3] ** 2))
    lean = lambda a, b: np.arctan2(b[:, 1] - a[:, 1], a[:, 2] - b[:, 2])   # condong ruas a -> b dari tegak lurus, dilihat dari samping
    r0 = lambda a, b: math.atan2(b[1] - a[1], a[2] - b[2])
    # selang diam badan (detik)
    berdiri, turun = [(0, 10 / 3), (16, 19)], lambda v: two((20 / 3, 8, v))
    def body(stand, ruku, sujud, duduk, akhir): return [(a, b, stand) for a, b in berdiri] + turun(stand) + two((14 / 3, 6, ruku), (28 / 3, 31 / 3, sujud), (34 / 3, 37 / 3, duduk), (40 / 3, 43 / 3, sujud)) + [(31, END, akhir)]
    down = lambda a, b, c: [(0, 8, a), (9, 15, b), (16, 8 + RAKAAT, a), (9 + RAKAAT, 30, b), (31, END, c)]   # lutut di lantai dari 9 sampai 15

    # kaki: ujung kaki kanan tertancap di TO sepanjang salat; mata kaki, lutut dan pinggul dihitung dari sana ke atas
    X = side(TO, -1); foot = warp(pitch(G['kaki_putar_R']), down(0, 1.08, 1.26)); kx = warp(-G['lutut_R'][:, 0], down(KN[0], .125, .150)); sway = warp(np.zeros(n), body(0, 0, 0, .020, .030))
    rot = lambda a, v: np.stack([np.full(n, v[0]), v[1] * np.cos(a) - v[2] * np.sin(a), v[1] * np.sin(a) + v[2] * np.cos(a)], 1)
    ankle = X + rot(foot, side(AN, -1) - X); ls = np.sqrt(((KN - AN) ** 2).sum() - (kx - AN[0]) ** 2); lt = np.sqrt(((KN - HJ) ** 2).sum() - (kx - HJ[0] + sway) ** 2)
    floor = PI - np.arccos(np.clip((ankle[:, 2] - KNEE) / ls, -1, 1))   # condong betis yang menaruh lutut tepat di lantai
    s0 = .02 + r0(KN, AN); shin = warp(lean(G['lutut_R'], G['mata_kaki_R']), [(0, 10 / 3, s0), (16, 19, s0)] + two((14 / 3, 6, s0 - .065), (20 / 3, 8, s0)) + [(9, 15, floor), (9 + RAKAAT, END, floor)])
    t0 = -.02 + r0(HJ, KN); hipR = G['pinggul']; thigh = warp(lean(hipR, G['lutut_R']), body(t0, t0 - .04, -.15, -1.26, -1.44))
    knee = np.stack([-kx, ankle[:, 1] - ls * np.sin(shin), ankle[:, 2] + ls * np.cos(shin)], 1)
    hip = np.stack([-HJ[0] + sway, knee[:, 1] - lt * np.sin(thigh), knee[:, 2] + lt * np.cos(thigh)], 1)

    # badan dan kepala: condong ke depan (radian, dari tegak)
    pel = warp(pitch(G['panggul_putar']), body(0, 1.12, 1.62, -.04, -.04)); neck = G['leher'] - G['pinggul']
    q = G['kepala_putar']
    face = np.stack([-2 * (q[:, 1] * q[:, 2] - q[:, 3] * q[:, 0]), -(1 - 2 * (q[:, 1] ** 2 + q[:, 3] ** 2)), -2 * (q[:, 2] * q[:, 3] + q[:, 1] * q[:, 0])], 1)
    nod = warp(np.arctan2(-face[:, 2], -face[:, 1]), body(.24, 1.42, 1.88, .34, .30)); yaw = np.arctan2(face[:, 0], np.hypot(face[:, 1], face[:, 2])); yaw[:at(33)] = 0

    def pose(i, c):
        o = {'hips': qx(pel[i]), 'torso': qx(c - pel[i]), 'head': qx(nod[i] - c) @ Quaternion((0, 0, 1), yaw[i])}
        return o, Vector(hip[i]) - Vector((-HJ[0], 0, HIP_Z)) - qx(pel[i]) @ Vector((0, 0, HJ[2] - HIP_Z))

    def bow(i):   # badan ditundukkan sampai dahi tepat menyentuh lantai, tidak lebih
        a, b = 1.2, 2.6
        for _ in range(22): m = (a + b) / 2; a, b = (m, b) if head_low(*pose(i, m))[0] > .004 else (a, m)
        return a
    chest = warp(np.arctan2(-neck[:, 1], neck[:, 2]), body(0, 1.50, bow(at(9.8)), .10, .08))
    O, L = zip(*(pose(i, bow(i) if head_low(*pose(i, chest[i]))[0] < .004 else chest[i]) for i in range(n)))

    # kaki kiri: cermin kaki kanan, kecuali saat duduk: betis rebah di lantai dan telapaknya terlipat di bawah badan
    lay = warp(np.zeros(n), [(0, 10.4, 0), (11.2, 12.4, 1), (13.2, 10.4 + RAKAAT, 0), (11.2 + RAKAAT, 12.4 + RAKAAT, 1), (13.2 + RAKAAT, 30.07, 0), (30.87, END, 1)])
    last = warp(np.zeros(n), [(0, 30.07, 0), (31, END, 1)])      # duduk akhir: kaki kiri keluar lewat bawah betis kanan
    def aim(rest, to, a): r = qx(a); return (r @ rest).rotation_difference(Vector(to)) @ r
    vt, vs = [{s: Vector(side(b, s) - side(a, s)) for s in (1, -1)} for a, b in ((HJ, KN), (KN, AN))]
    def seat(t, ax, ay): return Quaternion(G['kaki_putar_L'][at(t)]).normalized(), Vector((ax, ay, .046))
    fold, over = seat(11.8, .100, -.098), seat(34, -.070, -.215)
    for i, o in enumerate(O):
        H = qx(pel[i])
        for s, sfx in ((1, 'L'), (-1, 'R')):
            hj = Vector(L[i]) + Vector((0, 0, HIP_Z)) + H @ Vector(side(HJ, s) - [0, 0, HIP_Z]); k = Vector((-knee[i, 0] * s, knee[i, 1], knee[i, 2])); an = Vector((-ankle[i, 0] * s, ankle[i, 1], ankle[i, 2]))
            if s > 0: k = k.lerp(Vector((.165, k.y - .045, KNEE)), last[i])
            dt = aim(vt[s], k - hj, thigh[i] - r0(HJ, KN)); ds = aim(vs[s], an - k, shin[i] - r0(KN, AN)); df = qx(foot[i]); toe = df.inverted()
            if s > 0 and lay[i] > 0:
                q, a = fold[0].slerp(over[0], last[i]), fold[1].lerp(over[1], last[i])
                a = an.lerp(a, lay[i]); df = df.slerp(q, lay[i]); toe = toe.slerp(Quaternion(), lay[i])
                tip = [df @ Vector(TO - AN) + df @ toe @ Vector((x, -.084, -.014)) for x in (-.045, .045)] + [df @ Vector((x, y, -AN[2])) for x in (-.04, .045) for y in (.068, -.14)]
                a.z = max(a.z, -min(v.z for v in tip)); ds = aim(vs[s], a - k, 1.60)   # selama dilipat, tidak ada bagian sandal yang masuk ke lantai
            o['leg_' + sfx] = H.inverted() @ dt; o['shin_' + sfx] = dt.inverted() @ ds; o['foot_' + sfx] = ds.inverted() @ df; o['toe_' + sfx] = toe
            # kain: bagian bawah selalu lurus ke belakang seperti betis kanan (betis kiri boleh menyilang di baliknya); paha mendatar = kain jatuh menempel di paha
            u, v, dk = sstep(.4, 1.2, -thigh[i]), sstep(.6, 1.6, shin[i]), aim(vs[s], Vector((-ankle[i, 0] * s, ankle[i, 1], ankle[i, 2])) - Vector((-knee[i, 0] * s, knee[i, 1], knee[i, 2])), shin[i] - r0(KN, AN))
            o['ujung_' + sfx] = qx(-.24 * v); o['lipat_' + sfx] = dt.inverted() @ qx((thigh[i] + shin[i]) / 2); o['kain_' + sfx] = ds.inverted() @ dk
            o.setdefault('tebal', {}).update({'paha_' + sfx: (1, 1, 1 - .40 * u), 'lipat_' + sfx: (1, 1, 1 - .40 * u - .10 * v), 'kain_' + sfx: (1 - .16 * v, 1, 1 - .30 * u - .22 * v), 'ujung_' + sfx: (1, 1, 1 - .42 * v)})   # kain betis menyempit supaya masuk ke bawah kain paha

    # lengan: letak pergelangan, arah siku (di ruang badan), arah jari dan telapak
    # sujud: telapak di bawah bahu, siku ke belakang dan sedikit keluar, terangkat dari lantai (arah dunia, diubah ke ruang badan yang sedang tertunduk)
    B = torso_space(O[at(9.8)], L[at(9.8)]); sy = (B @ Vector(SH)).y; siku = B.to_quaternion().inverted() @ Vector((.30, .90, .35))
    kn, th = knee[at(5)], (hip[at(11.8)], knee[at(11.8)]); up = lambda u, h: th[0][1:] + (th[1] - th[0])[1:] * u + np.array([-math.sin(.33), math.cos(.33)]) * h
    HAND = {   # (letak pergelangan kiri, siku, jari, telapak, lurusnya jari); kanan = cermin
        'gantung': ((WR[0], -.070, .852), (.3, 1, 0), (.10, -.22, -.97), (-1, 0, 0), 0), 'takbir': ((.205, -.115, 1.385), (.7, .25, -1), (-.10, .03, 1), (-.25, -.97, 0), 1),
        'sedekap': ((.085, -.158, 1.128), (.7, .4, -1), (-1, .04, -.03), (.04, 1, 0), .7), 'lutut': ((.118, kn[1] - .125, .570), (.6, 1, .1), (-.03, .16, -1), (0, 1, .16), .5),
        'lantai': ((.225, sy + .055, .026), tuple(siku), (.10, -.99, -.13), (0, -.13, -1), 1), 'paha': ((.118, *up(.60, .116)), (.6, 1, -.3), (-.06, -.94, -.33), (0, .33, -.94), .8)}
    HAND['sedekap_R'] = ((.078, -.192, 1.150), (.7, .4, -1), (-1, .03, -.10), (.03, 1, 0), .7)
    when = [(0, .067, 'gantung'), (2 / 3, 1, 'takbir'), (5 / 3, 8 / 3, 'sedekap'), (10 / 3, 3.4, 'gantung'), (16, 16.067, 'gantung'), (50 / 3, 55 / 3, 'sedekap'), (19, 19.067, 'gantung')]
    when += two((14 / 3, 6, 'lutut'), (22 / 3, 8, 'gantung'), (9, 10.4, 'lantai'), (34 / 3, 37 / 3, 'paha')) + [(13.133, 15, 'lantai'), (13.133 + RAKAAT, 30.067, 'lantai'), (31, END, 'paha')]
    for s, sfx in ((1, 'L'), (-1, 'R')):
        get = lambda c: [(a, b, np.array(HAND.get(f'{h}_{sfx}', HAND[h])[c], float)) for a, b, h in when]; m = np.array([s, 1, 1])
        sh, el, wr = (soft(G[f'{k}_{sfx}']) * m for k in ('bahu', 'siku', 'pergelangan')); d = wr - sh; d = d / np.linalg.norm(d, axis=1, keepdims=True); out = el - sh; out = out - d * (out * d).sum(1, keepdims=True)
        c = np.arctan2(-neck[:, 1], neck[:, 2]); out = np.stack([out[:, 0], out[:, 1] * np.cos(c) + out[:, 2] * np.sin(c), out[:, 2] * np.cos(c) - out[:, 1] * np.sin(c)], 1)
        wr = warp(wr, get(0)); out = warp(out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6), get(1)); f = warp(soft(G['arah_jari_' + sfx]) * m, get(2)); nm = warp(soft(G['arah_telapak_' + sfx]) * m, get(3)); flat = warp(np.zeros(n), get(4)); a = 0
        for i in range(n): a = hand_to(O[i], L[i], sfx, wr[i] * m, out[i], f[i] * m, nm[i] * m, flat[i], a)
    return list(zip(O, L))


SALAT = []


def salat_at(t):
    if not SALAT: SALAT.extend(salat())
    return SALAT[round(t * (len(SALAT) - 1))]


clip('Salat', 1132, salat_at)


def export(rig, objs, path, anim):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [rig, *objs]: o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_texcoords=anim, export_animations=anim, export_animation_mode='NLA_TRACKS',
                              export_force_sampling=True, export_optimize_animation_size=True, export_materials='EXPORT', export_cameras=False, export_lights=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    if anim: lean_clips(path)


#: klip yang tangannya menggenggam sesuatu, dan tangan yang mana
GENGGAM = {'IdleL': 'R', 'WalkL': 'R', 'Push': 'LR', 'PushR': 'LR', 'PushIdle': 'LR', 'CarryBag': 'L', 'CarryBagR': 'L', 'CarryBagF': 'L', 'CarryBagRF': 'L', 'RaiseFlag': 'R', 'PullSuitcase': 'R', 'PullSuitcaseR': 'R', 'PullSuitcaseF': 'R', 'PullSuitcaseRF': 'R', 'HoldSuitcase': 'R', 'Drink': 'R'}


def lean_clips(path):
    """buang jalur gerak yang tidak dipakai: telapak, jari dan tulang kain hanya bergerak di klip Salat, dan hanya pinggul yang bergeser.
    Kunci klip Salat ditipiskan (thin); sisanya dibersihkan compress_minifig.mjs"""
    import json, struct
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); data = bytearray(b[28 + n:])
    name = lambda c: j['nodes'][c['target']['node']].get('name', ''); only = lambda c: name(c).startswith(('palm_', 'jari_', *TULANG_TANGAN, 'toe_', 'paha_', 'lipat_', 'kain_', 'ujung_'))
    tangan = lambda c: name(c).startswith(TULANG_TANGAN)
    waktu = set()
    for a in j['animations']:
        salat = a['name'] == 'Salat'; pakai = GENGGAM.get(a['name'], ()); pegang = lambda c: name(c)[-1] in pakai and (tangan(c) or name(c).startswith(('palm_', 'jari_')))
        a['channels'] = [c for c in a['channels'] if {'rotation': name(c) != 'skirt' and not tangan(c) if salat else not only(c) or pegang(c) or a['name'] in MELANGKAH and name(c).startswith('toe_'), 'translation': name(c) == 'hips', 'scale': salat and name(c).startswith(('paha_', 'lipat_', 'kain_', 'ujung_'))}.get(c['target']['path'])]
        used = sorted({c['sampler'] for c in a['channels']}); a['samplers'] = [a['samplers'][i] for i in used]
        for c in a['channels']: c['sampler'] = used.index(c['sampler'])
        if salat: thin(j, data, a, name)
        else: waktu |= {s['input'] for s in a['samplers']}
    # Blender menulis bingkai pertama pada detik 1/30: tanpa digeser ke 0, tiap putaran klip berhenti satu bingkai dan jalannya tersendat
    for i in waktu:
        q = j['accessors'][i]; o = j['bufferViews'][q['bufferView']].get('byteOffset', 0) + q.get('byteOffset', 0); t = np.maximum(np.frombuffer(data, '<f4', q['count'], o) - np.float32(1 / 30), 0); data[o:o + t.nbytes] = t.tobytes(); q['min'], q['max'] = [float(t.min())], [float(t.max())]
    j['buffers'][0]['byteLength'] = len(data); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(path, 'wb').write(b[:8] + struct.pack('<I', 28 + len(t) + len(data)) + struct.pack('<I', len(t)) + b[16:20] + t + struct.pack('<I', len(data)) + b[24 + n:28 + n] + data)


def thin(j, data, a, name, tol=.004):
    """sisakan kunci secukupnya: di antara dua kunci, ujung badan, tangan, kaki dan kain bergeser paling banyak `tol` meter dari gerak aslinya.
    Semua jalur berbagi satu daftar waktu yang mulai dari 0"""
    def read(i):
        q = j['accessors'][i]; v = j['bufferViews'][q['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[q['type']]
        return np.frombuffer(data, '<f4', q['count'] * k, v.get('byteOffset', 0) + q.get('byteOffset', 0)).reshape(-1, k)
    def write(v, kind, **kw):
        v = np.asarray(v, '<f4'); j['bufferViews'].append(dict(buffer=0, byteOffset=len(data), byteLength=v.nbytes)); data.extend(v.tobytes())
        j['accessors'].append(dict(bufferView=len(j['bufferViews']) - 1, componentType=5126, count=len(v), type=kind, **kw)); return len(j['accessors']) - 1
    fps = 30; n = int(max(read(q['input']).max() for q in a['samplers']) * fps + .5) - 1; T = np.arange(0, n + 1, 2); V = []
    for q in a['samplers']:   # jalur yang diam hanya punya satu atau dua kunci
        t, v = read(q['input'])[:, 0] * fps - 1, read(q['output']); v = np.stack([np.interp(T, t, c) for c in v.T], 1); V.append(v / np.linalg.norm(v, axis=1, keepdims=True) if v.shape[1] == 4 else v)
    # panjang tuas (m) tiap tulang; galat dijumlahkan sepanjang rantainya
    ARM = dict(hips=.9, torso=.75, head=.25, arm=.55, siku=.06, fore=.3, palm=.18, jari=.07, leg=.85, shin=.45, foot=.2, toe=.07, paha=.4, lipat=.2, kain=.35, ujung=.25)
    part_ = [name(next(c for c in a['channels'] if c['sampler'] == i)) for i in range(len(V))]; trunk = [i for i, b in enumerate(part_) if b in ('hips', 'torso', 'head')]
    chains = [trunk + [i for i, b in enumerate(part_) if b.endswith(e) and b[:-2] in g] for e in ('_L', '_R') for g in (('arm', 'siku'), ('arm', 'fore', 'palm', 'jari'), ('leg', 'shin', 'foot', 'toe'), ('leg', 'shin', 'paha', 'lipat', 'kain', 'ujung'))]
    def off(p, q):
        u = np.linspace(0, 1, q - p + 1)[1:-1, None]; e = np.zeros((len(V), len(u)))
        for i, v in enumerate(V):
            x, y, w = v[p], v[q], v[p + 1:q]
            if v.shape[1] == 3: e[i] = np.linalg.norm(x + (y - x) * u - w, axis=1) * (.2 if part_[i] != 'hips' else 1); continue
            d = x @ y; y, d = (-y, -d) if d < 0 else (y, d); o = math.acos(min(1, d)); m = x + (y - x) * u if o < 1e-4 else (np.sin((1 - u) * o) * x + np.sin(u * o) * y) / math.sin(o)
            e[i] = 4 * np.arcsin(np.minimum(np.linalg.norm(m - w, axis=1), np.linalg.norm(m + w, axis=1)) / 2) * ARM[part_[i].split('_')[0]]   # lewat selisih: arccos di dekat 1 terlalu kasar
        return max(e[c].sum(0).max() for c in chains)
    keep = [0]
    while keep[-1] < len(T) - 1:
        p = keep[-1]; q = p + 1
        while q + 1 < len(T) and off(p, q + 1) <= tol: q += 1
        keep.append(q)
    t = write(T[keep] / fps, 'SCALAR', min=[0.0], max=[float(np.float32(T[-1] / fps))])
    for q, v in zip(a['samplers'], V): q['input'] = t; q['output'] = write(v[keep], 'VEC4' if v.shape[1] == 4 else 'VEC3'); q['interpolation'] = 'LINEAR'
    print('SALAT', len(keep), 'kunci dari', len(T), '|', len(V), 'jalur')


for crowd in ((True,) if CROWD_ONLY else (False,) if ONLY or HERO_ONLY else (True, False)):
    objs = [o for t in (('lod0', 'lod1', 'lod2', 'lod3') if crowd else ('pemain',)) for o in build(t)]; rig = make_rig(); bind(rig, objs)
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

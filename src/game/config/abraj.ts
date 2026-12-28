import { ABRAJ_PARTS, NEARBY, type OsmBuilding, type OsmPart } from '../data/abrajOsm'
import { inKompleksUtara } from './kompleksUtara'
import { FAHD_WING, KA_EXT, MAIN_OUTER, inPoly, type Pt } from './haram'
import { WORLD } from './world'

/**
 * Kompleks Abraj Al-Bait dan hotel di sekitar Masjidil Haram. Tapak dan tinggi tiap bagian dari OpenStreetMap (data/abrajOsm.ts, dibuat
 * tools/data_abraj.py); yang ditentukan di sini hanya letak pintu masuk, lengkung muka podium, dan bagian mana yang diberi tabrakan.
 * Satuan meter, titik asal di tengah Ka'bah, +x timur, +z selatan.
 */
export type Run = [Pt, Pt]
export const runsOf = (p: Pt[]): Run[] => p.map((a, i) => [a, p[(i + 1) % p.length]])
/** arah keluar (vektor satuan) sebuah ruas garis luar; garis luar di data berputar sehingga sisi luar ada di (−dz, dx) */
export const outward = ([a, b]: Run): Pt => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l] }

/** podium utama (80 m), badan bangunan paling besar yang berdiri di tanah */
export const PODIUM: OsmPart = ABRAJ_PARTS.filter((p) => p.y0 === 0).reduce((a, b) => (b.y1 > a.y1 ? b : a))
/** blok muka utara di antara Menara Safa dan Menara Marwah: gapura tengah (55 m) dan bidang di kiri-kanannya (50 m) */
export const PORTAL: OsmPart = ABRAJ_PARTS.find((p) => p.y0 === 0 && p.y1 === 55)!
export const FRONT: OsmPart = ABRAJ_PARTS.find((p) => p.y0 === 0 && p.y1 === 50)!
export const tower = (k: OsmPart['k']) => ABRAJ_PARTS.find((p) => p.k === k)!
/** nama menara untuk papan dan peta */
export const TOWER_NAME: Record<NonNullable<OsmPart['k']>, string> = {
  qibla: 'Menara Qibla', maqam: 'Menara Maqam', hajar: 'Menara Hajar', zamzam: 'Menara Zamzam', safa: 'Menara Safa', marwah: 'Menara Marwah', jam: 'Menara Jam Makkah',
}

/** ketinggian z muka utara sebuah bagian di x tertentu (sisi yang menghadap Masjidil Haram) */
export function northFace(p: OsmPart, x: number): number {
  const zs = runsOf(p.p).filter(([a, b]) => Math.min(a[0], b[0]) <= x && Math.max(a[0], b[0]) >= x && a[0] !== b[0]).map(([a, b]) => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]))
  return Math.min(...zs)
}
/**
 * Pintu masuk di muka utara: mal di tengah gapura, lobi hotel di bidang sebelah baratnya. Letak pintu yang sebenarnya tidak tercatat di
 * peta, jadi ini PENEMPATAN SIMULASI di dinding yang letaknya benar. `use`: titik interaksi, `out`: titik muncul saat keluar.
 */
const doorAt = (p: OsmPart, x: number) => { const z = northFace(p, x); return { x, z, use: [x, z - 4] as Pt, out: [x, z - 9] as Pt } }
export const ABRAJ_DOOR = { mall: doorAt(PORTAL, -63.4), hotel: doorAt(FRONT, -97.45) } as const

/**
 * Deret petak berlengkung di kaki podium (modul `petak` dan `sayap` di abraj.glb, setinggi `h`), di muka yang terlihat dari pelataran. Tiap ruas dipotong pada bagian yang benar-benar di
 * luar: satu meter di depannya tidak ada bagian lain yang berdiri di tanah. Gapura tengah punya bentuknya sendiri. Ukuran lengkung PERKIRAAN.
 */
export const ARCADE = { bay: 7.4, h: 31, depth: 0.95, z1: 352 } as const
export function arcadeRuns(): Run[] {
  const base = ABRAJ_PARTS.filter((p) => p.y0 === 0 && p.y1 >= 30), out: Run[] = []
  for (const p of base) {
    if (p === PORTAL) continue
    for (const r of runsOf(p.p)) {
      const [a, b] = r, n = outward(r), l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / 0.5))
      const at = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / k, a[1] + ((b[1] - a[1]) * t) / k]
      const free = (t: number) => { const m = at(t + 0.5); return m[1] < ARCADE.z1 && !base.some((q) => q !== p && inPoly(m[0] + n[0], m[1] + n[1], q.p)) }
      for (let t = 0; t < k; t++) {
        if (!free(t)) continue
        const from = t
        while (t < k && free(t)) t++
        if (((t - from) * l) / k >= ARCADE.bay) out.push([at(from), at(t)])
      }
    }
  }
  return out
}

/** bangunan sekitar yang digambar: yang tapaknya tidak bertumpuk dengan Masjidil Haram di permainan */
const HARAM = [MAIN_OUTER, FAHD_WING, KA_EXT]
export const HOTELS_NEAR: OsmBuilding[] = NEARBY.filter((b) => !b.p.some((q) => HARAM.some((g) => inPoly(q[0], q[1], g))) && !HARAM.some((g) => g.some((q) => inPoly(q[0], q[1], b.p))) && !b.p.some((q) => inKompleksUtara(q[0], q[1])))

/** ruas dinding yang diberi tabrakan: bangunan yang berdiri di tanah dan menyentuh kawasan jalan pemain */
const near = ([a, b]: Run, pad = 2) => Math.min(a[0], b[0]) < WORLD.maxX + pad && Math.max(a[0], b[0]) > WORLD.minX - pad && Math.min(a[1], b[1]) < WORLD.maxZ + pad && Math.max(a[1], b[1]) > WORLD.minZ - pad
export const cityWalls = (): Run[] => [...ABRAJ_PARTS, ...HOTELS_NEAR].filter((b) => b.y0 < 10).flatMap((b) => runsOf(b.p).filter((r) => near(r)))
/** titik (x, z) berada di dalam tapak Abraj atau salah satu bangunan sekitar */
export const inCityBuilding = (x: number, z: number) => [...ABRAJ_PARTS, ...HOTELS_NEAR].some((b) => b.y0 < 10 && inPoly(x, z, b.p))

/**
 * Titik mulai yang aman: simpanan lama bisa berada di tempat yang sekarang menjadi bangunan (misalnya pintu hotel yang dulu di (−140, 311)).
 * Titik di dalam bangunan, atau kurang dari satu meter dari dindingnya, dipindah ke 2,5 m di depan dinding terdekat yang terbuka.
 */
export function outOfBuildings(q: Pt): Pt {
  const walls = cityWalls().map((r) => {
    const [a, b] = r, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))), n = outward(r), f: Pt = [a[0] + dx * t, a[1] + dz * t]
    return { d: Math.hypot(q[0] - f[0], q[1] - f[1]), to: [f[0] + n[0] * 2.5, f[1] + n[1] * 2.5] as Pt }
  }).sort((a, b) => a.d - b.d)
  if (!inCityBuilding(...q) && !(walls[0]?.d < 1)) return q
  return walls.find((w) => !inCityBuilding(...w.to) && w.to[0] > WORLD.minX && w.to[0] < WORLD.maxX && w.to[1] > WORLD.minZ && w.to[1] < WORLD.maxZ)?.to ?? ABRAJ_DOOR.hotel.out
}

/**
 * Menara Jam. Blok jam 426–469 m; bidang jam di tiap sisi selebar yang ada di peta (utara dan selatan 41 m, timur dan barat 37 m), jadi
 * garis tengah mukanya sedikit di bawah lebar itu (estimasi). Puncak 601 m; bulan sabit dari 577 m.
 */
const JAM_BLOK = ABRAJ_PARTS.filter((p) => p.y0 === 426 && p.y1 === 469).reduce((a, b) => (b.p.length > a.p.length ? b : a))
const bx = JAM_BLOK.p.map((q) => q[0]), bz = JAM_BLOK.p.map((q) => q[1])
export const CLOCK = {
  x: (Math.min(...bx) + Math.max(...bx)) / 2, z: (Math.min(...bz) + Math.max(...bz)) / 2, y: (JAM_BLOK.y0 + JAM_BLOK.y1) / 2,
  hx: (Math.max(...bx) - Math.min(...bx)) / 2, hz: (Math.max(...bz) - Math.min(...bz)) / 2, rNS: 20, rEW: 18, top: 601, moon: 577,
} as const
/** sudut jarum (radian, searah jarum jam dari angka 12) untuk pukul `h` lewat `m` menit */
export const clockHands = (h: number, m: number) => ({ hour: (((h % 12) + m / 60) / 12) * Math.PI * 2, minute: (m / 60) * Math.PI * 2 })
/**
 * Waktu yang ditunjuk muka jam: TETAP 10.10 (jam dan menit), tidak mengikuti pilihan suasana (config/timeOfDay.ts). Permainan tidak
 * menampilkan jam atau jadwal shalat sebelum pemilik proyek memberi jadwal yang tervalidasi, jadi jarumnya hanya hiasan.
 */
export const CLOCK_SHOWS: [number, number] = [10, 10]

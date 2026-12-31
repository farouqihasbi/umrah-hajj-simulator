// Penumpang tanpa nama di stasiun kereta cepat dan di dalam gerbong (tata letak interpretatif, jumlahnya bukan data stasiun).
// Aturannya sama dengan bandara dan dijaga stasiunJamaah.test.ts.
import { RAIL_PT, ST, ST_BENCHES, ST_COLUMNS, ST_COUNTER, ST_KIOSK, ST_POTS, ST_SHOPS, ST_SOLIDS, TRAIN, type Pt } from '../config/rail'
import { acak, hadap, jarakJalan, LEGA, penumpangBangku, type Jalur, type Koper, type Orang } from './bandaraJamaah'

/** jalan pemain: berangkat dari pelataran sampai pintu gerbong, dan datang dari pintu gerbong sampai pelataran (data/rail.ts) */
export const JALAN_STASIUN: Pt[][] = [
  [RAIL_PT.plaza, RAIL_PT.hall, RAIL_PT.ticket, RAIL_PT.gate, RAIL_PT.wait, RAIL_PT.toPlatform, RAIL_PT.platform, RAIL_PT.trainDoor],
  [RAIL_PT.alight, RAIL_PT.platform, RAIL_PT.toPlatform, RAIL_PT.gate, RAIL_PT.hall, RAIL_PT.plaza],
]
/** gerbang tiket: dua pasang tiang di kiri kanan bukaannya */
const TIANG_GERBANG: Pt[] = [-2.9, 2.9].flatMap((x) => [-9.4, -6.6].map((z): Pt => [x, z]))
export const diBendaStasiun = (x: number, z: number, sela = 0) =>
  ST_SOLIDS.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + sela && Math.abs(z - cz) < d / 2 + sela)
  || ST_COLUMNS.some(([a, b]) => Math.hypot(x - a, z - b) < 0.4 + sela) || ST_POTS.some(([a, b]) => Math.hypot(x - a, z - b) < 0.35 + sela)
  || TIANG_GERBANG.some(([a, b]) => Math.abs(x - a) < 0.15 + sela && Math.abs(z - b) < 0.45 + sela)

/** letak loket di sepanjang meja tiket; yang tengah loket pemain */
export const LOKET_Z = [-3.3, 0, 3.3].map((d) => ST_COUNTER[1] + d)
/** titik kumpul rombongan dan pemimpinnya */
export const ROMBONGAN: Pt = [11, -29.5]
/** tiap bangku ruang tunggu = dua bangku model bertiga dudukan */
export const BANGKU_STASIUN = ST_BENCHES.flatMap(([x, z]) => [-1.25, 1.25].map((dx): Pt => [x + dx, z]))
export const SKALA_BANGKU = 0.85
/** pintu gerbong lain di peron 2; pemain memakai pintu di RAIL_PT.trainDoor */
export const PINTU_LAIN = [7, 18.5, 23]

export function penumpangStasiun(jumlah = Infinity): Orang[] {
  const r = acak(83), goyang = (k: number) => (r() - 0.5) * 2 * k
  const samping = (x: number, z: number, ry: number, s = 1): Koper => { const k = r() < 0.5 ? 1 : -1; return { x: x + Math.cos(ry) * 0.46 * k, z: z - Math.sin(ry) * 0.46 * k, ry: ry + goyang(0.2), s } }
  const antre: Orang[] = [], bangku: Orang[] = [], rombongan: Orang[] = [], obrol: Orang[] = [], peron: Orang[] = [], gerai: Orang[] = [], pelataran: Orang[] = []
  const taruh = (g: Orang[], kelompok: Orang['kelompok'], x: number, z: number, ry: number, koper: number) => { g.push({ x, z, ry, kelompok, koper: r() < koper ? samping(x, z, ry) : undefined }) }
  // antre tiket di loket kiri dan kanan, dan antre di gerbang tiket
  for (let i = 0; i < 7; i++) {
    for (const z of [LOKET_Z[0], LOKET_Z[2]]) taruh(antre, 'antre', -18.2 + i * 1.15 + goyang(0.1), z + goyang(0.15), -Math.PI / 2 + goyang(0.25), 0.5)
    taruh(antre, 'antre', 1.85 + goyang(0.12), -10.3 - i * 1.2 + goyang(0.1), goyang(0.25), 0.6)
  }
  for (const [x, z] of BANGKU_STASIUN) for (const g of [-0.97, 0, 0.97]) if (r() < 0.68) bangku.push({ x: x + g * SKALA_BANGKU, z: z + 0.02, ry: 0, kelompok: 'bangku', duduk: true, koper: r() < 0.4 ? { x: x + g * SKALA_BANGKU + 0.4, z: z + 0.8, ry: goyang(0.5), s: 1 } : undefined })
  for (let i = 0; i < 15; i++) { const t = -2.4 + (i % 8) * 0.55 + (i > 7 ? 0.27 : 0), q = i > 7 ? 3.5 : 2.3, x = ROMBONGAN[0] + Math.sin(t) * q, z = ROMBONGAN[1] + Math.cos(t) * q; taruh(rombongan, 'rombongan', x, z, hadap(x, z, ...ROMBONGAN) + goyang(0.2), 0.6) }
  // berdua atau bertiga mengobrol, saling berhadapan
  for (const [cx, cz, n] of [[-11, -34, 3], [18, -34.5, 2], [-22, -13, 3], [12, -14, 3], [-9, -13.5, 2], [21, -4, 3], [12.5, 1, 2], [-12, -3, 3], [23, 11, 2], [-21.5, 5, 2], [14, -21, 2], [2, 11.4, 2]] as const) {
    const t0 = r() * 6
    for (let i = 0; i < n; i++) { const t = t0 + (i * 2 * Math.PI) / n, x = cx + Math.sin(t) * 0.62, z = cz + Math.cos(t) * 0.62; taruh(obrol, 'mengobrol', x, z, hadap(x, z, cx, cz) + goyang(0.15), 0.4) }
  }
  // menunggu naik di pintu gerbong lain, dan di peron 1 untuk arah lain
  for (let i = 0; i < 5; i++) for (const x of PINTU_LAIN) taruh(peron, 'peron', x + (i % 2 ? 0.45 : -0.35) + goyang(0.15), 22.3 - i * 1.05 + goyang(0.1), goyang(0.3), 0.6)
  for (let i = 0; i < 11; i++) taruh(peron, 'peron', -23.5 + i * 2.05 + goyang(0.4), 21.6 - r() * 2.6, goyang(0.6), 0.5)
  // pembeli di gerai dan yang bertanya di meja informasi
  for (const [x, z] of [...ST_SHOPS, ST_KIOSK]) for (const d of [-1.1, 0, 1.2]) { const s = Math.sign(x); taruh(gerai, 'gerai', x - s * 2.75, z + d + goyang(0.1), (s * Math.PI) / 2 + goyang(0.3), 0.2) }
  // baru tiba di pelataran depan
  for (const [x, z] of [[-10, -44], [-11.1, -44.6], [8.5, -43.8], [14, -45.4], [15, -45], [-20, -43.2], [18.6, -42.4]] as const) taruh(pelataran, 'pelataran', x, z, goyang(1.6), 0.8)

  const bebas = (p: Orang) => jarakJalan(p.x, p.z, JALAN_STASIUN) >= LEGA && Math.hypot(p.x - ROMBONGAN[0], p.z - ROMBONGAN[1]) >= 1 && !diBendaStasiun(p.x, p.z, p.duduk ? -1 : 0.2)
  const grup = [antre, bangku, peron, rombongan, obrol, gerai, pelataran], semua: Orang[] = []
  for (let i = 0; grup.some((g) => i < g.length); i++) for (const g of grup) {
    const p = g[i]
    if (!p || !bebas(p) || semua.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.6)) continue
    if (p.koper && (jarakJalan(p.koper.x, p.koper.z, JALAN_STASIUN) < 0.9 || diBendaStasiun(p.koper.x, p.koper.z, 0.12))) p.koper = undefined
    semua.push(p)
  }
  return semua.slice(0, jumlah)
}

export const JALUR_STASIUN: Jalur[] = [
  // berangkat: dari pelataran ke aula, dan dari gerbang ke peron 1
  { titik: [[6.4, -50.5], [3.6, -43.5], [3.2, -34], [4.6, -25], [4.4, -15]], koper: 1 },
  // tiba: dari peron 2 ke pintu keluar
  { titik: [[14.1, 20.8], [13.7, 11.4], [3.4, -2.2], [-1.6, -5.4], [-1.7, -11.5], [-3.2, -30], [-3.2, -42], [-6.5, -50.5]], koper: 1 },
  { titik: [[-1.4, -7.4], [-2.4, -3], [-2.9, 11], [-11.4, 11.4], [-12, 15], [-15, 18.2]], koper: 1 },
  { titik: [[-24.5, -36], [24.5, -36.6]], koper: 1 },
  { titik: [[24.5, -5.6], [-20.4, -5.9]], koper: 0 },
  { titik: [[-24, -41.8], [-4.6, -41.8], [-3.7, -38.2], [-7.5, -32.5], [-15, -32]], koper: 1 },
]
/** jarak tengah bangku ganda gerbong dari lorong, dan pelebaran model bangku bus */
export const BANGKU_KERETA = 1, LEBAR_BANGKU = 1.14
const SISI = 0.212 * LEBAR_BANGKU
export const penumpangKereta = () => penumpangBangku(TRAIN.rows, TRAIN.seat, BANGKU_KERETA, SISI, 0.35, 59)
export const batasStasiun = (x: number, z: number) => Math.abs(x) < ST.hx && z > ST.zPlaza && z < ST.zEdge

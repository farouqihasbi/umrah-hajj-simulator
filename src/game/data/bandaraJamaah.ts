// Penumpang tanpa nama yang meramaikan aula kedatangan dan bus rombongan (tata letak interpretatif, jumlahnya bukan data bandara).
// Aturannya dijaga bandaraJamaah.test.ts: tidak ada yang berdiri di jalan pemain, di dalam benda, atau bertumpuk.
import { AP, AP_BUS_DOOR, AP_CLAIM, AP_GUIDE, AP_LANE, AP_LANE_X, AP_QUEUE, AP_SPAWN, BUS, type Pt } from '../config/airport'

export type Kelompok = 'antre' | 'sabuk' | 'jemput' | 'bangku' | 'rombongan' | 'gerai' | 'halte' | 'mengobrol' | 'peron' | 'pelataran' | 'lift' | 'sofa' | 'makan'
/** koper di samping orangnya: letak, arah, ukuran (koper kabin lebih kecil) */
export interface Koper { x: number; z: number; ry: number; s: number }
export interface Orang { x: number; z: number; /** arah hadap; 0 = +z */ ry: number; kelompok: Kelompok; duduk?: boolean; /** yang duduk sebangku dibuat sesama pria atau sesama wanita */ wanita?: boolean; koper?: Koper }

/** jalan pemain menurut langkah misi (data/arrival.ts); tidak boleh ada orang diam di sini */
export const JALAN_PEMAIN: Pt[][] = [
  [AP_SPAWN, [0, -46], [0, -36], AP_QUEUE, AP_LANE, [AP_LANE_X, -15], AP_CLAIM, [15, -7], [15, 9], [0, 11.5], [0, 17], AP_GUIDE, [0, 28], [0, 31.5], AP_BUS_DOOR],
]
export const jarakRuas = (x: number, z: number, [ax, az]: Pt, [bx, bz]: Pt) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - ax - dx * t, z - az - dz * t)
}
export const jarakJalan = (x: number, z: number, jalan = JALAN_PEMAIN) => Math.min(...jalan.flatMap((j) => j.slice(1).map((b, i) => jarakRuas(x, z, j[i], b))))
/** jarak bebas orang diam ke garis jalan pemain (m) */
export const LEGA = 1.15

/** lajur imigrasi selain lajur pemain: di antara dua loket */
export const LAJUR = AP.counters.slice(0, -1).map((c) => c + 3.5).filter((g) => g !== AP_LANE_X)
export const BANGKU: Pt[] = [-22.5, -17.5, 17.5, 22.5].flatMap((x) => [20, 25].map((z): Pt => [x, z]))
/** jarak antardudukan bangku tunggu (model: tiga dudukan) */
const DUDUKAN = [-0.97, 0, 0.97]
/** tempat pembimbing berdiri dengan benderanya */
export const PEMBIMBING: Pt = [AP_GUIDE[0] - 1.5, AP_GUIDE[1] + 1.2]

/** angka acak yang selalu sama untuk urutan yang sama */
export function acak(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646 }
export const hadap = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z)

/** seluruh orang diam, berselang-seling antarkelompok supaya jumlah sedikit pun terbagi ke semua tempat */
export function penumpangDiam(jumlah = Infinity): Orang[] {
  const r = acak(71), goyang = (k: number) => (r() - 0.5) * 2 * k
  const samping = (x: number, z: number, ry: number, s: number): Koper => { const k = r() < 0.5 ? 1 : -1; return { x: x + Math.cos(ry) * 0.46 * k, z: z - Math.sin(ry) * 0.46 * k, ry: ry + goyang(0.2), s } }
  const antre: Orang[] = [], sabuk: Orang[] = [], jemput: Orang[] = [], bangku: Orang[] = [], rombongan: Orang[] = [], gerai: Orang[] = [], halte: Orang[] = []
  // antrean imigrasi: panjangnya berbeda-beda, membawa koper kabin
  for (let i = 0; i < 8; i++) LAJUR.forEach((g, k) => { if (i < 5 + ((k * 5) % 4)) { const x = g + goyang(0.22), z = -22.4 - i * 1.3 + goyang(0.12), ry = goyang(0.3); antre.push({ x, z, ry, kelompok: 'antre', koper: r() < 0.6 ? samping(x, z, ry, 0.72) : undefined }) } })
  // mengelilingi sabuk bagasi, menghadap koper yang lewat
  const { x: bx, z: bz, w, d } = AP.belt, a = w / 2 + 0.75, b = d / 2 + 0.75
  const tepi: Pt[] = [...Array.from({ length: 14 }, (_, i): Pt => [-11.4 + i * 1.75, -b]), ...Array.from({ length: 14 }, (_, i): Pt => [-11.4 + i * 1.75, b]), ...[-1, 1].flatMap((s) => [-3, -1, 1, 3].map((z): Pt => [s * a, z]))]
  tepi.forEach(([dx, dz]) => { if (r() < 0.24) return; const x = bx + dx + goyang(0.25), z = bz + dz * (1 + r() * 0.05), ry = hadap(x, z, bx + dx * 0.6, bz + dz * 0.3) + goyang(0.35); sabuk.push({ x, z, ry, kelompok: 'sabuk', koper: r() < 0.3 && Math.abs(dz) === b ? { x: x + 0.55, z: z + Math.sign(dz) * 0.2, ry: goyang(0.4), s: 1 } : undefined }) })
  // penjemput di kiri kanan pintu bea cukai, menghadap orang yang keluar
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (5 + (i % 2) * 0.9) + goyang(0.2), z = 17 + i * 1.1 + goyang(0.15); jemput.push({ x, z, ry: hadap(x, z, 0, 13.5) + goyang(0.25), kelompok: 'jemput' }) }
  // duduk di bangku tunggu, koper di depan lutut
  for (const [x, z] of BANGKU) for (const g of DUDUKAN) if (r() < 0.62) bangku.push({ x: x + g, z: z + 0.02, ry: 0, kelompok: 'bangku', duduk: true, koper: r() < 0.5 ? { x: x + g + 0.42, z: z + 0.75, ry: goyang(0.5), s: 1 } : undefined })
  // rombongan umrah berkumpul di sekitar bendera pembimbing
  for (let i = 0; i < 14; i++) { const t = -2.7 + (i % 7) * 0.42 + (i > 6 ? 0.2 : 0), q = i > 6 ? 3.7 : 2.5, x = PEMBIMBING[0] + Math.sin(t) * q, z = PEMBIMBING[1] + Math.cos(t) * q, ry = hadap(x, z, ...PEMBIMBING) + goyang(0.2); rombongan.push({ x, z, ry, kelompok: 'rombongan', koper: i % 3 ? samping(x, z, ry, 1) : undefined }) }
  // pembeli kartu SIM dan penukar uang
  for (const s of [-1, 1]) for (const z of [18.6, 19.5, 21.6]) gerai.push({ x: s * 24.35, z, ry: (s * Math.PI) / 2 + goyang(0.3), kelompok: 'gerai' })
  // antre naik ke dua bus; yang kedua di pintu bus sebelah
  for (let i = 0; i < 9; i++) { const x = 2.3 - i * 1.05 + goyang(0.1), z = 36.4 + goyang(0.15), ry = Math.PI / 2 + goyang(0.25); halte.push({ x, z, ry, kelompok: 'halte', koper: i % 2 ? undefined : { x, z: z - 0.55, ry: ry + goyang(0.2), s: 1 } }) }
  for (let i = 0; i < 6; i++) halte.push({ x: -15.6 + i * 1.05 + goyang(0.1), z: 36.4 + goyang(0.15), ry: -Math.PI / 2 + goyang(0.25), kelompok: 'halte' })

  const bebas = (p: Orang) => jarakJalan(p.x, p.z) >= LEGA && Math.hypot(p.x - AP_GUIDE[0], p.z - AP_GUIDE[1]) >= 1.7 && !diBenda(p.x, p.z, p.duduk ? 0 : 0.3)
  const grup = [antre, sabuk, rombongan, bangku, jemput, halte, gerai], semua: Orang[] = []
  for (let i = 0; grup.some((g) => i < g.length); i++) for (const g of grup) {
    const p = g[i]
    if (!p || !bebas(p) || semua.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.6)) continue
    if (p.koper && (jarakJalan(p.koper.x, p.koper.z) < 0.9 || diBenda(p.koper.x, p.koper.z, 0.2))) p.koper = undefined
    semua.push(p)
  }
  return semua.slice(0, jumlah)
}

/** benda padat di aula: loket, sabuk, dinding bea cukai, meja periksa, gerai, kolom, bus (x, z, setengah lebar, setengah dalam) */
export const BENDA: [number, number, number, number][] = [
  ...AP.counters.map((c): [number, number, number, number] => [c, AP.zCounter, 1.5, 1]), [AP.belt.x, AP.belt.z, AP.belt.w / 2, AP.belt.d / 2],
  [-17, AP.zCustoms, 13, 0.2], [17, AP.zCustoms, 13, 0.2], [8, 17.5, 1.7, 0.6], [-27.4, 20, 2.5, 2.5], [27.4, 20, 2.5, 2.5],
  ...[-15, 15].flatMap((x) => [-36, -9, 18, 45].map((z): [number, number, number, number] => [x, z, 1, 1])),
  [AP.bus.x, AP.bus.z, 6.2, 1.3], [-13, AP.bus.z, 6.2, 1.3], [-17.5, AP.zFront, 12.5, 0.2], [17.5, AP.zFront, 12.5, 0.2],
]
export const diBenda = (x: number, z: number, sela = 0) => BENDA.some(([bx, bz, hx, hz]) => Math.abs(x - bx) < hx + sela && Math.abs(z - bz) < hz + sela)

// ---------- yang berjalan
/** satu jalur: titik-titiknya, dan berapa orang yang bisa mengantre di ujungnya dengan jarak 1,2 m */
export interface Jalur { titik: Pt[]; koper: number }
export const JALUR: Jalur[] = [
  // dari pintu pesawat ke ekor antrean imigrasi
  { titik: [[-4.4, -58.6], [-4.4, -45], [-3.6, -39.5], [-3.5, -34.5]], koper: 0.72 },
  // keluar dari bea cukai menuju bus, menyeret koper
  { titik: [[-5, 14.9], [-3, 16.4], [-2.4, 29], [-3.6, 33.4], [-12, 34.6]], koper: 1 },
  { titik: [[4.4, -58.6], [4.4, -45], [9.6, -40], [10.5, -34.5]], koper: 0.72 },
  // sesudah imigrasi ke sabuk bagasi
  { titik: [[-10.5, -17.6], [-12.5, -9.5], [-14.2, -4], [-14.2, 4]], koper: 0.72 },
  { titik: [[5, 14.9], [3, 16.4], [2.6, 28.5], [6.5, 33.2], [14, 34.6]], koper: 1 },
  // melintas di aula jemput dan di trotoar
  { titik: [[-24, 28], [24, 28]], koper: 0 },
  { titik: [[-3.5, -17.6], [-6, -10], [-9, -6.6]], koper: 0.72 },
  { titik: [[27, 32.2], [-27, 32.2]], koper: 1 },
  { titik: [[-2.6, -58.6], [-3, -46], [-9.4, -40.4], [-10.5, -36]], koper: 0.72 },
]
export interface Pejalan { jalur: number; /** berhenti sejauh ini dari ujung, supaya tidak bertumpuk */ sisa: number; /** letak awal, 0..1 */ mulai: number; laju: number }
export function pejalan(jumlah: number, jalur: Jalur[] = JALUR): Pejalan[] {
  const r = acak(29)
  return Array.from({ length: jumlah }, (_, i) => { const k = Math.floor(i / jalur.length); return { jalur: i % jalur.length, sisa: k * 1.3, mulai: ((k + r() * 0.8) * 0.37) % 1, laju: 1 + r() * 0.35 } })
}

// ---------- di dalam bus
/** jarak dudukan bangku ganda dari tengah bangkunya (model kursi_bus) */
export const SISI_KURSI = 0.212
export const BANGKU_BUS = 0.875
/** penumpang di bangku ganda sebuah kendaraan. Sebangku selalu sesama pria atau sesama wanita; bangku pemain dikosongkan */
export function penumpangBangku(baris: readonly number[], pemain: Pt, tengah: number, sisi: number, kosong: number, seed: number): { x: number; z: number; wanita: boolean }[] {
  const r = acak(seed), out: { x: number; z: number; wanita: boolean }[] = []
  for (const z of [...baris].reverse()) for (const s of [-1, 1]) {
    if (s > 0 && z === pemain[1]) continue
    const wanita = r() < 0.45, satu = r() < kosong
    for (const k of [-1, 1]) if (!(satu && k * s < 0)) out.push({ x: s * tengah + k * sisi, z, wanita })
  }
  return out
}
/** penumpang bus tanpa nama: semua bangku selain bangku pemain, sebagian hanya terisi satu */
export const penumpangBus = () => penumpangBangku(BUS.rows, BUS.seat, BANGKU_BUS, SISI_KURSI, 0.2, 43)
/** banyaknya orang menurut kerumunan pilihan kualitas dan waktu: aula seluas ini baru terasa ramai mulai sekitar 70 orang */
export const jumlahDiam = (crowd: number) => (crowd <= 0 ? 0 : Math.max(30, Math.round(crowd * 1.5)))
export const jumlahJalan = (crowd: number) => (crowd <= 0 ? 0 : Math.max(9, Math.min(27, Math.round(crowd * 0.35))))

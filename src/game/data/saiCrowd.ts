import { MASAA, MASAA_MID_X } from '../config/world'
import { makeLook, rng, type Look } from '../render/people/look'

/**
 * Kerumunan sa'i di Mas'a (V12 fase I), dengan cara yang sama seperti kerumunan tawaf (data/haramCrowd.ts): posisi tiap orang adalah
 * FUNGSI MURNI DARI WAKTU, jadi seluruh jalur bisa diuji.
 *
 * Tata letak mengikuti Mas'a di permainan (render/Masaa.tsx): lajur timur menuju Marwah, lajur barat kembali ke Safa, dan di tengah
 * jalur kursi roda. Tiap orang bolak-balik Safa → Marwah → Safa: berangkat di lajur timur, menyeberang di ujung Marwah, kembali di lajur
 * barat, lalu menyeberang lagi di ujung Safa. Laki-laki berlari-lari kecil di antara dua lampu hijau; perempuan dan jamaah
 * lanjut usia tetap berjalan biasa.
 * Lebar lajur, kecepatan, dan letak lampu hijau adalah rancangan permainan (letak lampu hijau perkiraan, lihat config/world.ts).
 */
export interface SaiSeg { ax: number; az: number; bx: number; bz: number; v: number; t0: number; t1: number; jog: boolean; leg: 'marwah' | 'safa' | 'putar' }
export interface SaiNpc { look: Look; female: boolean; bob: number; /** jarak lajur dari garis tengah Mas'a */ off: number; walk: number; segs: SaiSeg[]; period: number; start: number }

/** setengah lebar jalur kursi roda di tengah (dua lajur di x tengah ± 1), dan batas lajur pejalan kaki dari garis tengah */
export const WHEEL_HALF = 1.6
export const LANE_MIN = 2.6, LANE_MAX = (MASAA.x1 - MASAA.x0) / 2 - 2.8
/** titik balik pejalan kaki: 3 m sebelum titik Safa dan Marwah (bukit berada di belakangnya) */
export const TURN_SAFA = MASAA.safaZ - 3, TURN_MARWAH = MASAA.marwahZ + 3
/** lari kecil: kelipatan kecepatan jalan */
export const JOG = 1.8
const GREEN_HI = Math.max(MASAA.greenZ0, MASAA.greenZ1), GREEN_LO = Math.min(MASAA.greenZ0, MASAA.greenZ1)
export const inGreen = (z: number) => z <= GREEN_HI && z >= GREEN_LO

/** panjang ujung lintasan (dari titik Safa/Marwah) yang dibiarkan tanpa tonggak pembatas, tempat jamaah berputar dan berpindah lajur */
export const SAI_END_OPEN = 18
/** lajur pemain saat sa'i, meter dari garis tengah Mas'a: timur menuju Marwah, barat kembali ke Safa; di luar jalur kursi roda dan tonggaknya */
export const SAI_LANE = 5
/** tujuan satu perjalanan sa'i dalam kerangka lokal Mas'a: ujung lajur yang searah */
export function saiGoal(heading: 'marwah' | 'safa'): [number, number] {
  return heading === 'marwah' ? [MASAA_MID_X + SAI_LANE, MASAA.marwahZ + 2] : [MASAA_MID_X - SAI_LANE, MASAA.safaZ - 2]
}
/**
 * Titik yang dituju langkah jalan otomatis dari (x, z) lokal Mas'a. Pemain yang masih di sisi lajur lawan menyeberang dulu di ujung
 * lintasan (dekat bukit, di luar deretan tonggak), lalu menyusuri lajurnya; jalur kursi roda tidak pernah dipotong di tengah lintasan.
 */
export function saiSteer(heading: 'marwah' | 'safa', x: number, z: number): [number, number] {
  const toM = heading === 'marwah', side = toM ? 1 : -1, [lane, end] = saiGoal(heading), off = (x - MASAA_MID_X) * side
  const ahead = toM ? Math.max(end, z - 10) : Math.min(end, z + 10)
  if (off >= WHEEL_HALF + 0.9) return [lane, ahead]
  // di ujung yang sedang ditinggalkan (tanpa tonggak): menyeberang ke lajur yang searah
  if (toM ? z > MASAA.safaZ - SAI_END_OPEN + 2 : z < MASAA.marwahZ + SAI_END_OPEN - 2) return [lane, toM ? MASAA.safaZ - 4 : MASAA.marwahZ + 4]
  // di tengah lintasan tetapi di sisi lawan: teruskan di sisi itu sampai ujung; perjalanan tetap terhitung, jalur kursi roda tidak dipotong
  return [off <= -(WHEEL_HALF + 0.9) ? MASAA_MID_X - side * SAI_LANE : lane, ahead]
}

/** jalur kursi roda: dua jamaah berkursi roda dengan pendorongnya, masing-masing di lajur tengahnya sendiri */
export interface WheelLane { x: number; z0: number; z1: number; start: number; v: number }
export const WHEEL_LANES: WheelLane[] = [
  { x: MASAA_MID_X - 1, z0: MASAA.safaZ - 8, z1: MASAA.marwahZ + 8, start: 0.12, v: 1.15 },
  { x: MASAA_MID_X + 1, z0: MASAA.marwahZ + 8, z1: MASAA.safaZ - 8, start: 0.55, v: 1.15 },
]
/** posisi kursi roda pada detik `t`: bolak-balik di x tetap antara z0 dan z1; `dir` = 1 bila bergerak ke +z */
export function wheelPose(l: WheelLane, t: number): { x: number; z: number; dir: 1 | -1 } {
  const lo = Math.min(l.z0, l.z1), L = Math.abs(l.z1 - l.z0), from = Math.abs(l.z0 + (l.z1 - l.z0) * l.start - lo)
  const u = (((from + l.v * t) % (2 * L)) + 2 * L) % (2 * L)
  return { x: l.x, z: lo + (u < L ? u : 2 * L - u), dir: u < L ? 1 : -1 }
}

/** `calm` = tidak berlari kecil (perempuan dan lanjut usia) */
function segsFor(off: number, walk: number, calm: boolean): { segs: SaiSeg[]; period: number } {
  const E = MASAA_MID_X + off, W = MASAA_MID_X - off, jog = calm ? 1 : JOG
  // [dari, ke, kelipatan kecepatan, bagian]
  const raw: [number, number, number, number, number, SaiSeg['leg']][] = [
    [E, TURN_SAFA, E, GREEN_HI, 1, 'marwah'], [E, GREEN_HI, E, GREEN_LO, jog, 'marwah'], [E, GREEN_LO, E, TURN_MARWAH, 1, 'marwah'], [E, TURN_MARWAH, W, TURN_MARWAH, 1, 'putar'],
    [W, TURN_MARWAH, W, GREEN_LO, 1, 'safa'], [W, GREEN_LO, W, GREEN_HI, jog, 'safa'], [W, GREEN_HI, W, TURN_SAFA, 1, 'safa'], [W, TURN_SAFA, E, TURN_SAFA, 1, 'putar'],
  ]
  let t = 0
  const segs = raw.map(([ax, az, bx, bz, k, leg]): SaiSeg => { const v = walk * k, t0 = t; t += Math.hypot(bx - ax, bz - az) / v; return { ax, az, bx, bz, v, t0, t1: t, jog: k > 1, leg } })
  return { segs, period: t }
}

/** susun `count` jamaah sa'i; hasilnya tetap untuk jumlah dan `seed` yang sama */
export function buildSai(count: number, seed = 2): SaiNpc[] {
  const r = rng(seed * 613 + count)
  return Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => {
    const look = makeLook(seed * 1000 + i * 13 + 5, 'haram'), off = LANE_MIN + r() * (LANE_MAX - LANE_MIN), walk = (1.1 + r() * 0.6) * (look.elder ? 0.62 : 1)
    return { look, female: look.female, bob: r() * 6, off, walk, ...segsFor(off, walk, look.female || !!look.elder), start: r() }
  })
}

export interface SaiPose { x: number; z: number; ry: number; jog: boolean; leg: SaiSeg['leg'] }
/** posisi, arah hadap, dan apakah sedang berlari kecil, untuk orang `n` pada detik `t` */
export function saiPose(n: SaiNpc, t: number, out: SaiPose): SaiPose {
  const u = (((n.start * n.period + t) % n.period) + n.period) % n.period
  let s = n.segs[n.segs.length - 1]
  for (const q of n.segs) if (u < q.t1) { s = q; break }
  const k = Math.min(1, Math.max(0, (u - s.t0) / (s.t1 - s.t0)))
  out.x = s.ax + (s.bx - s.ax) * k; out.z = s.az + (s.bz - s.az) * k; out.ry = Math.atan2(s.bx - s.ax, s.bz - s.az); out.jog = s.jog; out.leg = s.leg
  return out
}

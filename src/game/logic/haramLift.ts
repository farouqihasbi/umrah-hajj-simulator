import { INTERIOR, UPPER_Y } from '../data/interior'
import { FAHD_LIFT, ROOF_H, fromFahd } from '../config/fahd'
import { LIFT_TIMUR, MATAF_Y } from '../config/turunMataf'
import { KA_LIFT } from '../config/perluasanDasar'
import { ANNEXES, ANNEX_LIFT, MASAA_UP, annexLift, type MasaaAnnex } from '../config/masaaUpper'

/**
 * Lift Masjidil Haram (master prompt V3 bagian 6): satu kabin, dua atau tiga lantai, pintu otomatis.
 * Mesin keadaan murni supaya bisa diuji tanpa mesin 3D:
 *   tertutup → membuka → terbuka → menutup → bergerak → membuka → terbuka …
 * Pintu tidak menutup selama ada orang di ambang pintu, dan kabin tidak bergerak selama pintu belum tertutup rapat.
 * Lift Gerbang Raja Fahd berhenti di dasar, atas dan atap; lift sisi barat di lantai Mataf, dasar dan atas; lift sisi timur di lantai Mataf dan dasar.
 * Lift Perluasan Raja Abdullah (penempatan simulasi) di dasar dan atas.
 * Semua lift memakai mesin yang sama (`LIFTS`): lift sisi barat (data/interior.ts) dan sisi timur (config/turunMataf.ts), keduanya penempatan simulasi, lift Gerbang Raja Fahd (config/fahd.ts), dan lift di bangunan eskalator
 * Al-Arqam serta bangunan tangga Marwah ke lantai satu Mas'a (config/masaaUpper.ts).
 */
export type LiftPhase = 'closed' | 'opening' | 'open' | 'closing' | 'moving'
export interface LiftState {
  phase: LiftPhase
  /** lantai tempat kabin berada (selama bergerak: lantai asal) */
  floor: number
  /** lantai yang diminta; sama dengan `floor` bila tidak ada permintaan */
  target: number
  /** bukaan pintu 0 (rapat) sampai 1 (terbuka penuh) */
  door: number
  /** kemajuan perjalanan 0..1 selama bergerak */
  t: number
  /** lama pintu sudah terbuka (detik) */
  hold: number
}
export const LIFT = {
  /** detik untuk membuka atau menutup pintu */
  door: 0.9,
  /** detik perjalanan antarlantai */
  travel: 4.5,
  /** detik pintu menunggu terbuka sebelum menutup sendiri bila kabin kosong */
  hold: 5,
  /** setengah sisi dalam kabin (m) dan setengah lebar bukaan pintu */
  half: 1.3, doorHalf: 0.85,
  floors: ['Lantai dasar', 'Lantai atas'] as const,
}
type Pt = [number, number]
export type LiftId = 'barat' | 'fahd' | 'timur' | 'abdullah' | MasaaAnnex['id']
/** satu lift di dunia: titik tengah poros, arah hadap pintu (vektor satuan), tinggi tiap lantainya, dan titik tunggu di depan pintu */
export interface LiftDef { id: LiftId; name: string; at: Pt; door: Pt; ys: readonly number[]; stand: Pt; floors: readonly string[] }
export const LIFTS: LiftDef[] = [
  { id: 'barat', name: 'Lift sisi barat', at: INTERIOR.lift, door: [1, 0], ys: [MATAF_Y, 0, UPPER_Y], stand: INTERIOR.liftDoor, floors: ['Lantai Mataf', ...LIFT.floors] },
  { id: 'timur', name: 'Lift sisi timur', at: LIFT_TIMUR.at, door: LIFT_TIMUR.door, ys: [MATAF_Y, 0], stand: LIFT_TIMUR.stand, floors: ['Lantai Mataf', LIFT.floors[0]] },
  { id: 'fahd', name: 'Lift Gerbang Raja Fahd', at: fromFahd(FAHD_LIFT.a, FAHD_LIFT.b), door: [fromFahd(-1, 0)[0] - fromFahd(0, 0)[0], fromFahd(-1, 0)[1] - fromFahd(0, 0)[1]], ys: [0, UPPER_Y, ROOF_H], stand: fromFahd(FAHD_LIFT.a - 2.8, FAHD_LIFT.b), floors: [...LIFT.floors, 'Atap'] },
  { id: 'abdullah', name: 'Lift Perluasan Raja Abdullah', at: KA_LIFT.at, door: KA_LIFT.door, ys: [0, UPPER_Y], stand: KA_LIFT.stand, floors: LIFT.floors },
  ...ANNEXES.map((k): LiftDef => { const l = annexLift(k); return { id: k.id, name: ANNEX_LIFT.name[k.id], at: l.at, door: l.door, ys: [0, MASAA_UP.y], stand: l.stand, floors: ['Lantai dasar', "Lantai satu Mas'a"] } }),
]
/** lift di dalam bangunan utama dan perluasan utara */
export const MAIN_LIFTS = LIFTS.filter((l) => l.id === 'barat' || l.id === 'fahd' || l.id === 'timur' || l.id === 'abdullah')
export const liftDef = (id: LiftId) => LIFTS.find((l) => l.id === id)!
/** nomor lantai sebuah lift yang paling dekat dengan ketinggian `y` */
export const liftFloor = (l: LiftDef, y: number) => l.ys.reduce((b, v, i) => (Math.abs(v - y) < Math.abs(l.ys[b] - y) ? i : b), 0)
/** tulisan satu huruf untuk lantai setinggi `y`: Mataf, Dasar, 1, Atap */
export const floorLabel = (y: number) => (y < -1 ? 'M' : y < 1 ? 'D' : y > ROOF_H - 1 ? 'A' : '1')
/** lift yang titik tengahnya paling dekat dengan (x, z) */
export const nearestLift = (x: number, z: number) => LIFTS.reduce((a, b) => (Math.hypot(b.at[0] - x, b.at[1] - z) < Math.hypot(a.at[0] - x, a.at[1] - z) ? b : a))
export const liftStart = (floor = 0): LiftState => ({ phase: 'closed', floor, target: floor, door: 0, t: 0, hold: 0 })
/** detik perjalanan antara dua lantai: kecepatan semua kabin sama */
export const liftTravel = (l: LiftDef, a: number, b: number) => (LIFT.travel * Math.abs(l.ys[a] - l.ys[b])) / UPPER_Y
const ease = (t: number) => t * t * (3 - 2 * t)

/** tinggi lantai kabin saat ini */
export function liftY(s: LiftState, ys: readonly number[] = LIFTS[0].ys): number {
  return s.phase === 'moving' ? ys[s.floor] + (ys[s.target] - ys[s.floor]) * ease(s.t) : ys[s.floor]
}
/** bukaan pintu di lantai tertentu: pintu lantai lain selalu rapat */
export const doorAt = (s: LiftState, floor: number) => (s.phase !== 'moving' && s.floor === floor ? s.door : 0)

/**
 * Pijakan poros di lantai atas: selalu ada, kecuali selama kabin bergerak (pemain ikut kabin dan tidak boleh terdorong oleh pijakan itu).
 * Karena ada sejak awal, pemain yang membuka lagi permainan di dalam kabin lantai atas tidak jatuh ke dasar poros.
 */
export const cabinStands = (s: LiftState) => s.phase !== 'moving'

/** tombol panggil di luar atau tombol lantai di dalam kabin */
export function liftCall(s: LiftState, floor: number, l: LiftDef = LIFTS[0]): LiftState {
  if (!(floor in l.ys)) return s
  if (s.phase === 'moving') return s // permintaan selama perjalanan diabaikan; kabin menyelesaikan perjalanannya dulu
  if (floor === s.floor) {
    if (s.phase === 'closed' || s.phase === 'closing') return { ...s, phase: 'opening', target: s.floor }
    return { ...s, target: s.floor, hold: 0 }
  }
  return { ...s, target: floor }
}

export interface LiftCtx { /** ada orang di dalam kabin */ inside: boolean; /** ada orang di ambang pintu */ blocking: boolean }

export function liftStep(s: LiftState, dt: number, ctx: LiftCtx, travel: number = LIFT.travel): LiftState {
  switch (s.phase) {
    case 'closed':
      return s.target !== s.floor ? { ...s, phase: 'moving', t: 0 } : s
    case 'opening': {
      const door = Math.min(1, s.door + dt / LIFT.door)
      return door >= 1 ? { ...s, phase: 'open', door: 1, hold: 0 } : { ...s, door }
    }
    case 'open': {
      if (ctx.blocking) return { ...s, hold: 0 }
      const hold = s.hold + dt
      if (s.target !== s.floor || (hold > LIFT.hold && !ctx.inside)) return { ...s, phase: 'closing', hold }
      return { ...s, hold }
    }
    case 'closing': {
      if (ctx.blocking) return { ...s, phase: 'opening' }
      const door = Math.max(0, s.door - dt / LIFT.door)
      if (door > 0) return { ...s, door }
      return s.target !== s.floor ? { ...s, phase: 'moving', door: 0, t: 0 } : { ...s, phase: 'closed', door: 0 }
    }
    case 'moving': {
      const t = Math.min(1, s.t + dt / travel)
      return t >= 1 ? { ...s, phase: 'opening', floor: s.target, t: 0, door: 0 } : { ...s, t }
    }
  }
}

/** tulisan di panel indikator: lantai kabin, dengan panah selama bergerak */
export function liftIndicator(s: LiftState, ys: readonly number[] = LIFTS[0].ys): string {
  if (s.phase !== 'moving') return floorLabel(ys[s.floor])
  const near = s.t < 0.5 ? s.floor : s.target
  return `${s.target > s.floor ? '▲' : '▼'} ${floorLabel(ys[near])}`
}

/** letak titik terhadap sebuah lift: `a` ke arah pintu, `b` ke samping */
const toLift = (l: LiftDef, x: number, z: number): Pt => { const dx = x - l.at[0], dz = z - l.at[1]; return [dx * l.door[0] + dz * l.door[1], dz * l.door[0] - dx * l.door[1]] }
/** titik (x, z) di dalam tapak kabin */
export const inCabin = (x: number, z: number, l: LiftDef = LIFTS[0]) => { const [a, b] = toLift(l, x, z); return Math.abs(a) < LIFT.half && Math.abs(b) < LIFT.half }
/** titik di ambang pintu */
export const inDoorway = (x: number, z: number, l: LiftDef = LIFTS[0]) => { const [a, b] = toLift(l, x, z); return a >= LIFT.half - 0.25 && a < LIFT.half + 0.95 && Math.abs(b) < LIFT.doorHalf + 0.15 }

/** keadaan tiap lift yang dipakai bersama oleh pemain, gambar lift, dan HUD */
export const liftRigs: Record<LiftId, { s: LiftState }> = { barat: { s: liftStart(1) }, timur: { s: liftStart(1) }, fahd: { s: liftStart(0) }, abdullah: { s: liftStart(0) }, arqam: { s: liftStart(0) }, marwah: { s: liftStart(0) } }
/** lift sisi barat, yang juga dipakai jamaah berkursi roda (render/people/Wheelchair.tsx) */
export const liftRig = liftRigs.barat
export const callLift = (floor: number, id: LiftId = 'barat') => { liftRigs[id].s = liftCall(liftRigs[id].s, floor, liftDef(id)) }

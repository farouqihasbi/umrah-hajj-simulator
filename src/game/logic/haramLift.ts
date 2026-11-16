import { INTERIOR, UPPER_Y } from '../data/interior'

/**
 * Lift Masjidil Haram (master prompt V3 bagian 6): satu kabin, dua lantai, pintu otomatis.
 * Mesin keadaan murni supaya bisa diuji tanpa mesin 3D:
 *   tertutup → membuka → terbuka → menutup → bergerak → membuka → terbuka …
 * Pintu tidak menutup selama ada orang di ambang pintu, dan kabin tidak bergerak selama pintu belum tertutup rapat.
 * Letak lift adalah penempatan simulasi (lihat data/interior.ts).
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
  labels: ['D', '1'] as const,
}
export const liftStart = (floor = 0): LiftState => ({ phase: 'closed', floor, target: floor, door: 0, t: 0, hold: 0 })
export const floorY = (floor: number) => floor * UPPER_Y
const ease = (t: number) => t * t * (3 - 2 * t)

/** tinggi lantai kabin saat ini */
export function liftY(s: LiftState): number {
  return s.phase === 'moving' ? floorY(s.floor) + (floorY(s.target) - floorY(s.floor)) * ease(s.t) : floorY(s.floor)
}
/** bukaan pintu di lantai tertentu: pintu lantai lain selalu rapat */
export const doorAt = (s: LiftState, floor: number) => (s.phase !== 'moving' && s.floor === floor ? s.door : 0)

/** tombol panggil di luar atau tombol lantai di dalam kabin */
export function liftCall(s: LiftState, floor: number): LiftState {
  if (floor !== 0 && floor !== 1) return s
  if (s.phase === 'moving') return s // permintaan selama perjalanan diabaikan; kabin menyelesaikan perjalanannya dulu
  if (floor === s.floor) {
    if (s.phase === 'closed' || s.phase === 'closing') return { ...s, phase: 'opening', target: s.floor }
    return { ...s, target: s.floor, hold: 0 }
  }
  return { ...s, target: floor }
}

export interface LiftCtx { /** ada orang di dalam kabin */ inside: boolean; /** ada orang di ambang pintu */ blocking: boolean }

export function liftStep(s: LiftState, dt: number, ctx: LiftCtx): LiftState {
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
      const t = Math.min(1, s.t + dt / LIFT.travel)
      return t >= 1 ? { ...s, phase: 'opening', floor: s.target, t: 0, door: 0 } : { ...s, t }
    }
  }
}

/** tulisan di panel indikator: lantai kabin, dengan panah selama bergerak */
export function liftIndicator(s: LiftState): string {
  if (s.phase !== 'moving') return LIFT.labels[s.floor]
  const near = s.t < 0.5 ? s.floor : s.target
  return `${s.target > s.floor ? '▲' : '▼'} ${LIFT.labels[near]}`
}

const [LX, LZ] = INTERIOR.lift
/** titik (x, z) di dalam tapak kabin */
export const inCabin = (x: number, z: number) => Math.abs(x - LX) < LIFT.half && Math.abs(z - LZ) < LIFT.half
/** titik di ambang pintu (pintu menghadap timur) */
export const inDoorway = (x: number, z: number) => x >= LX + LIFT.half - 0.25 && x < LX + LIFT.half + 0.95 && Math.abs(z - LZ) < LIFT.doorHalf + 0.15

/** keadaan lift yang dipakai bersama oleh pemain, gambar lift, dan HUD (satu lift di dunia) */
export const liftRig = { s: liftStart(0) }
export const callLift = (floor: number) => { liftRig.s = liftCall(liftRig.s, floor) }

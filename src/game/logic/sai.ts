// Logika sa'i murni (tanpa rendering).
// Safa -> Marwah = lintasan 1, Marwah -> Safa = lintasan 2, ... lintasan 7 berakhir di Marwah.
// Hitungan bertambah hanya saat tiba di ujung yang benar setelah melewati titik tengah lintasan.

export const TOTAL_TRIPS = 7
/** jarak dari ujung (sebagai bagian panjang lintasan) yang dianggap "sudah tiba" */
export const END_EPS = 0.025
/** lompatan lebih besar dari ini per langkah dianggap teleport */
const MAX_STEP = 0.05

export type SaiHeading = 'marwah' | 'safa'
export interface SaiState {
  trips: number
  heading: SaiHeading
  /** sudah melewati titik tengah pada lintasan berjalan */
  mid: boolean
  /** posisi terakhir 0..1 (0 = Safa, 1 = Marwah); null = belum ada sampel */
  lastT: number | null
  /** detik berturut-turut berjalan menjauhi tujuan */
  wrongWay: number
  done: boolean
}
export interface SaiConfig { x0: number; x1: number; safaZ: number; marwahZ: number; greenZ0: number; greenZ1: number }
export type SaiEvent = 'trip' | 'done' | 'outside' | null

export const newSai = (): SaiState => ({ trips: 0, heading: 'marwah', mid: false, lastT: null, wrongWay: 0, done: false })

/** posisi sepanjang lintasan: 0 di Safa, 1 di Marwah */
export const saiT = (z: number, cfg: SaiConfig) => (cfg.safaZ - z) / (cfg.safaZ - cfg.marwahZ)
export const inCorridor = (x: number, z: number, cfg: SaiConfig) => {
  const t = saiT(z, cfg)
  return x >= cfg.x0 && x <= cfg.x1 && t >= -0.06 && t <= 1.06
}
export const inGreenZone = (z: number, cfg: SaiConfig) => z <= Math.max(cfg.greenZ0, cfg.greenZ1) && z >= Math.min(cfg.greenZ0, cfg.greenZ1)

/** kemajuan total 0..1 */
export function saiProgress(s: SaiState): number {
  if (s.done) return 1
  const t = s.lastT ?? (s.heading === 'marwah' ? 0 : 1)
  const frac = Math.max(0, Math.min(1, s.heading === 'marwah' ? t : 1 - t))
  return Math.min(1, (s.trips + frac) / TOTAL_TRIPS)
}

export function stepSai(prev: SaiState, x: number, z: number, dt: number, cfg: SaiConfig): { state: SaiState; event: SaiEvent } {
  if (prev.done) return { state: prev, event: null }
  if (!inCorridor(x, z, cfg)) {
    // di luar lintasan: hitungan dijeda, lintasan berjalan harus melewati titik tengah lagi
    return { state: prev.lastT === null ? prev : { ...prev, lastT: null, mid: false }, event: 'outside' }
  }
  const t = Math.max(0, Math.min(1, saiT(z, cfg)))
  if (prev.lastT === null) return { state: { ...prev, lastT: t }, event: null }
  const d = t - prev.lastT
  if (Math.abs(d) > MAX_STEP) return { state: { ...prev, lastT: t, mid: false }, event: null }

  const s: SaiState = { ...prev, lastT: t }
  const forward = s.heading === 'marwah' ? d : -d
  // masih di bukit tempat lintasan ini berangkat: berjalan sampai ujung bukit bukan berbalik arah
  const atOrigin = s.heading === 'marwah' ? t <= END_EPS : t >= 1 - END_EPS
  if (forward < -1e-6) { if (!atOrigin) s.wrongWay += dt }
  else if (forward > 1e-6) s.wrongWay = Math.max(0, s.wrongWay - dt * 2)

  // titik tengah: sah bila dilewati searah tujuan, batal bila dilewati balik
  if (s.heading === 'marwah') {
    if (prev.lastT < 0.5 && t >= 0.5) s.mid = true
    else if (prev.lastT >= 0.5 && t < 0.5) s.mid = false
  } else {
    if (prev.lastT > 0.5 && t <= 0.5) s.mid = true
    else if (prev.lastT <= 0.5 && t > 0.5) s.mid = false
  }

  const arrived = s.heading === 'marwah' ? t >= 1 - END_EPS : t <= END_EPS
  if (!arrived || !s.mid) return { state: s, event: null }
  s.trips += 1
  s.mid = false
  s.wrongWay = 0
  if (s.trips >= TOTAL_TRIPS) {
    s.done = true
    return { state: s, event: 'done' }
  }
  s.heading = s.heading === 'marwah' ? 'safa' : 'marwah'
  return { state: s, event: 'trip' }
}

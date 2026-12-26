// Logika tawaf murni (tanpa rendering) supaya bisa diuji terpisah.
// Putaran dihitung dari sudut bersih berlawanan arah jarum jam mengelilingi Ka'bah,
// dengan empat checkpoint berurutan per putaran.

export const TOTAL_LAPS = 7
export const CHECKPOINTS = 4
const TWO_PI = Math.PI * 2
const QUARTER = Math.PI / 2
/** lompatan sudut lebih besar dari ini per langkah dianggap teleport dan tidak dihitung */
const MAX_STEP = 0.6

export interface TawafState {
  /** sudut terakhir relatif garis Hajar Aswad; null = belum ada sampel */
  lastAngle: number | null
  /** sudut bersih putaran berjalan (radian). Bisa negatif jika mundur melewati garis awal. */
  lapAngle: number
  /** checkpoint yang sudah dilalui di putaran berjalan (0..4) */
  checkpoint: number
  laps: number
  /** detik berturut-turut bergerak searah jarum jam */
  wrongWay: number
  done: boolean
  /** `lapAngle` saat pemain masuk Hijir Ismail dan masih berada di dalamnya; kosong = di luar (simpanan lama tidak punya field ini) */
  hijrAt?: number | null
  /** putaran berjalan sudah menembus Hijir Ismail: `lapAngle` tempat ia masuk. Putaran ini tidak dihitung, kecuali pemain mundur sampai ke titik itu */
  cutAt?: number | null
}

/** `hijr` = baru masuk Hijir Ismail; `cut` = keluar di sisi seberangnya (putaran batal); `void` = putaran batal itu sampai di garis akhir dan tidak dihitung */
export type TawafEvent = 'lap' | 'checkpoint' | 'done' | 'outside' | 'hijr' | 'cut' | 'void' | null

export interface TawafConfig {
  /** sudut matematis garis awal (arah Hajar Aswad dari pusat) */
  startAngle: number
  inner: number
  outer: number
  /** titik di dalam Hijir Ismail (logic/hijr.ts); kosong = aturan Hijr tidak dipakai */
  inHijr?: (x: number, z: number) => boolean
}
/** maju di dalam Hijr lebih dari ini (radian) berarti menembusnya; keluar lagi lewat celah yang sama tidak membatalkan putaran */
const CUT_ANGLE = 0.35

export const newTawaf = (): TawafState => ({ lastAngle: null, lapAngle: 0, checkpoint: 0, laps: 0, wrongWay: 0, done: false, hijrAt: null, cutAt: null })

export function normAngle(a: number): number {
  while (a > Math.PI) a -= TWO_PI
  while (a <= -Math.PI) a += TWO_PI
  return a
}

/** sudut posisi (x,z) relatif garis awal, positif = berlawanan arah jarum jam dilihat dari atas */
export function relAngle(x: number, z: number, startAngle: number): number {
  return normAngle(Math.atan2(-z, x) - startAngle)
}

/** kemajuan total 0..1 */
export function tawafProgress(s: TawafState): number {
  if (s.done) return 1
  return Math.min(1, (s.laps + Math.max(0, Math.min(s.lapAngle, TWO_PI)) / TWO_PI) / TOTAL_LAPS)
}

/**
 * Majukan state tawaf dengan posisi pemain saat ini.
 * Mengembalikan state baru dan kejadian (jika ada). Tidak mengubah state lama.
 */
export function stepTawaf(prev: TawafState, x: number, z: number, dt: number, cfg: TawafConfig): { state: TawafState; event: TawafEvent } {
  if (prev.done) return { state: prev, event: null }
  const r = Math.hypot(x, z)
  if (r > cfg.outer || r < cfg.inner * 0.5) {
    // di luar pelataran tawaf: hitungan dijeda, kemajuan tidak hilang
    return { state: prev.lastAngle === null ? prev : { ...prev, lastAngle: null }, event: 'outside' }
  }
  const a = relAngle(x, z, cfg.startAngle)
  // sampel pertama (mulai, dilanjutkan, atau masuk pelataran lagi): kemajuan disamakan dengan sudut sebenarnya, supaya putaran selalu selesai di garis Hajar Aswad
  if (prev.lastAngle === null) return { state: { ...prev, lastAngle: a, lapAngle: prev.lapAngle + normAngle(a - prev.lapAngle) }, event: null }
  const d = normAngle(a - prev.lastAngle)
  if (Math.abs(d) > MAX_STEP) return { state: { ...prev, lastAngle: a }, event: null }

  const s: TawafState = { ...prev, lastAngle: a }
  // utang mundur dibatasi satu putaran; batas ini tidak bisa dipakai untuk mencuri kemajuan
  s.lapAngle = Math.max(-TWO_PI, s.lapAngle + d)
  if (d < -1e-5) s.wrongWay += dt
  else if (d > 1e-5) s.wrongWay = Math.max(0, s.wrongWay - dt * 2)

  let event: TawafEvent = null
  // checkpoint harus dilalui satu per satu, berurutan
  if (s.checkpoint < CHECKPOINTS - 1 && s.lapAngle >= (s.checkpoint + 1) * QUARTER) {
    s.checkpoint += 1
    event = 'checkpoint'
  }
  // Hijir Ismail bagian dari Ka'bah: putaran yang memotong lewat dalamnya tidak dihitung
  if (cfg.inHijr) {
    const cutAt = s.cutAt ?? null, hijrAt = s.hijrAt ?? null
    if (cfg.inHijr(x, z)) {
      if (hijrAt === null) { s.hijrAt = s.lapAngle; event = 'hijr' }
    } else if (hijrAt !== null) {
      s.hijrAt = null
      if (cutAt === null && s.lapAngle - hijrAt > CUT_ANGLE) { s.cutAt = hijrAt; event = 'cut' }
    } else if (cutAt !== null && s.lapAngle < cutAt) s.cutAt = null
  }
  if (s.lapAngle >= TWO_PI && s.checkpoint >= CHECKPOINTS - 1) {
    const counted = (s.cutAt ?? null) === null
    if (counted) s.laps += 1
    s.lapAngle -= TWO_PI
    s.checkpoint = 0
    s.wrongWay = 0
    s.cutAt = null
    event = counted ? 'lap' : 'void'
    if (s.laps >= TOTAL_LAPS) {
      s.done = true
      event = 'done'
    }
  }
  return { state: s, event }
}

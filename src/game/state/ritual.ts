// Aturan tawaf dan sa'i per frame, tanpa rendering: dipakai pengendali pemain (render/Player.tsx) dan diuji langsung (umrahJalan.test.ts).
import { MASAA, MATAF, START_ANGLE, toMasaa } from '../config/world'
import { arahanCard } from '../data/arahan'
import { insideHijr } from '../logic/hijr'
import { isGuided, useGame } from './store'
import { END_EPS, inCorridor, inGreenZone, newSai, saiT, stepSai, type SaiState } from '../logic/sai'
import { newTawaf, relAngle, stepTawaf, type TawafState } from '../logic/tawaf'

export const TAWAF_CFG = { startAngle: START_ANGLE, inner: MATAF.inner, outer: MATAF.outer, inHijr: insideHijr }
export const SAI_CFG = { x0: MASAA.x0, x1: MASAA.x1, safaZ: MASAA.safaZ, marwahZ: MASAA.marwahZ, greenZ0: MASAA.greenZ0, greenZ1: MASAA.greenZ1 }
/** hitungan yang berjalan tiap frame; disalin ke store hanya bila ada perubahan penting */
export interface RitualLive { tawaf: TawafState; sai: SaiState; atMarwah: boolean }

/**
 * Satu frame di posisi dunia (x, z). `manual` = pemain sendiri yang menyatakan mulai dan selesai (Mode Latihan dan jelajah);
 * `sync` = saatnya menyalin hitungan ke layar walaupun tidak ada peristiwa.
 */
export function ritualTick(live: RitualLive, x: number, z: number, dt: number, manual: boolean, sync: boolean): void {
  const g = useGame.getState()
  if (g.phase === 'toStart' && !manual) {
    const r = Math.hypot(x, z)
    if (Math.abs(relAngle(x, z, START_ANGLE)) < 0.07 && r > MATAF.inner && r < MATAF.outer) { live.tawaf = newTawaf(); g.set({ phase: 'tawaf', tawaf: live.tawaf }) }
  } else if (g.phase === 'tawaf') {
    const hijrWas = live.tawaf.hijrAt ?? null
    const { state, event } = stepTawaf(live.tawaf, x, z, dt, TAWAF_CFG)
    live.tawaf = state
    const wrong = state.wrongWay > 1.2, outside = event === 'outside'
    // putaran batal (`void`) dijelaskan lagi saat sampai di garis akhir hanya di Mode Latihan; di Mode Belajar penjelasannya sudah tampil saat menembus Hijir
    if (event === 'cut') g.err('hijir')
    if (wrong && !g.wrongWay) g.err('arah')
    if (event === 'hijr' && isGuided(g)) g.set({ card: arahanCard('masukHijir') })
    if (event === 'void') g.set({ card: arahanCard('putaranBatal') })
    if (g.card && (event === 'lap' || event === 'cut' || (hijrWas !== null && state.hijrAt === null))) g.set({ card: null })
    if (event === 'lap' || event === 'void' || event === 'checkpoint' || event === 'done' || wrong !== g.wrongWay || outside !== g.outside || sync) {
      g.set({ tawaf: state, wrongWay: wrong, outside })
      if (event === 'done' && (g.mode === 'free' || !manual)) g.tawafDone()
    }
  } else if (g.phase === 'toSafa' && !manual) {
    const [mx, mz] = toMasaa(x, z), t = saiT(mz, SAI_CFG), inside = inCorridor(mx, mz, SAI_CFG)
    // sampai di ujung Marwah sebelum memulai sa'i di Safa: dijelaskan sekali tiap kali tiba di sana
    const atMarwah = inside && t >= 1 - END_EPS * 2
    if (atMarwah && !live.atMarwah) g.err('mulaiMarwah')
    live.atMarwah = atMarwah
    if (inside && t <= END_EPS) { live.sai = newSai(); g.set({ phase: 'sai', sai: live.sai }) }
  } else if (g.phase === 'sai') {
    const [mx, mz] = toMasaa(x, z)
    const { state, event } = stepSai(live.sai, mx, mz, dt, SAI_CFG)
    live.sai = state
    const wrong = state.wrongWay > 1.5, outside = event === 'outside', green = !outside && inGreenZone(mz, SAI_CFG)
    if (wrong && !g.wrongWay) g.err('balikSai')
    if (event === 'trip' || event === 'done' || wrong !== g.wrongWay || outside !== g.outside || green !== g.inGreen || sync) {
      g.set({ sai: state, wrongWay: wrong, outside, inGreen: green })
      if (event === 'done' && (g.mode === 'free' || !manual)) g.saiDone()
    }
  }
}

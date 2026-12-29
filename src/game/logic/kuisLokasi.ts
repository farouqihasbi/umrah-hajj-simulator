// Kuis per lokasi (Mode Game): satu soal saat tiba di tiap titik. Soalnya diambil dari latihan manasik
// (`logic/practice.ts`), jadi tidak ada materi manasik baru di sini. Menjawab salah tidak mengurangi skor.
import type { Run } from './learn'
import { TOPIC_QUIZ } from './practice'

export const TITIK_KUIS = { miqat: 'Miqat', tawaf: 'Menjelang tawaf', maqam: 'Sesudah tawaf', sai: "Menuju sa'i" } as const
export type TitikKuis = keyof typeof TITIK_KUIS
const TOPIK: Record<TitikKuis, string> = { miqat: 'miqat', tawaf: 'tawaf', maqam: 'adabHaram', sai: 'sai' }
export const soalDi = (t: TitikKuis) => TOPIC_QUIZ[TOPIK[t]][0]

/** titik kuis yang harus dijawab sekarang, atau null */
export function titikKuis(s: { screen: string; mode: string; phase: string; run: Run; mission: { done: boolean } }): TitikKuis | null {
  if (s.screen !== 'playing' || s.run.learn !== 'game') return null
  const t: TitikKuis | null = s.mode === 'miqat' ? (s.mission.done ? null : 'miqat')
    : s.mode !== 'umrah' ? null
      : s.phase === 'toStart' ? 'tawaf' : s.phase === 'maqam' ? 'maqam' : s.phase === 'toSafa' ? 'sai' : null
  return t && !(t in s.run.kuis) ? t : null
}

// Skor Mode Game: hanya mengukur latihan tata cara di simulator, bukan nilai, pahala, atau sahnya ibadah.
// Waktu tidak dinilai, supaya ibadah tidak dilatih dengan terburu-buru.
import { mistakeRows, type Run } from './learn'

export const SKOR_PENUH = 1000
export const POTONG_SALAH = 100
export const POTONG_PETUNJUK = 50
/** tambahan untuk tiap kuis lokasi yang dijawab benar; tidak memengaruhi bintang */
export const BONUS_KUIS = 50

export interface Hasil { skor: number; bintang: 1 | 2 | 3; lencana: string[] }
export function hasilGame(run: Run): Hasil {
  const salah = mistakeRows(run).reduce((n, r) => n + r.n, 0)
  const dasar = Math.max(0, SKOR_PENUH - salah * POTONG_SALAH - run.hints * POTONG_PETUNJUK)
  const skor = dasar + Object.values(run.kuis).filter(Boolean).length * BONUS_KUIS
  const lencana = [...(salah === 0 ? ['Tertib tanpa keliru'] : []), ...(run.hints === 0 ? ['Mandiri tanpa petunjuk'] : [])]
  return { skor, bintang: dasar >= 900 ? 3 : dasar >= 700 ? 2 : 1, lencana }
}

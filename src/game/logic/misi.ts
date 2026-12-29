// Misi/lencana Mode Game dan papan skor rombongan. Semuanya tersimpan di perangkat ini saja (tanpa server).
// Hanya mengukur latihan di simulator, bukan nilai atau pahala ibadah.
import type { Run } from './learn'
import { hasilGame, type Hasil } from './score'

export const MISI = [
  { id: 'selesai', nama: 'Umrah pertama', cara: 'Selesaikan satu umrah di Mode Game', tercapai: () => true },
  { id: 'tertib', nama: 'Tertib tanpa keliru', cara: 'Selesaikan tanpa satu pun kesalahan tata cara', tercapai: (r: Run) => hasilGame(r).lencana.includes('Tertib tanpa keliru') },
  { id: 'mandiri', nama: 'Mandiri', cara: 'Selesaikan tanpa membuka petunjuk', tercapai: (r: Run) => r.hints === 0 },
  { id: 'bintang3', nama: 'Tiga bintang', cara: 'Raih tiga bintang', tercapai: (r: Run) => hasilGame(r).bintang === 3 },
  { id: 'kuis', nama: 'Paham tiap tempat', cara: 'Jawab benar minimal tiga kuis lokasi dalam satu permainan', tercapai: (r: Run) => Object.values(r.kuis).filter(Boolean).length >= 3 },
]
export const tambahMisi = (punya: string[], run: Run): string[] => [...new Set([...punya, ...MISI.filter((m) => m.tercapai(run)).map((m) => m.id)])]

export interface Skor { nama: string; skor: number; bintang: number }
export const PAPAN_MAKS = 10
export const NAMA_MAKS = 20
/** satu baris per nama (skor terbaiknya), urut dari yang tertinggi */
export function catatSkor(papan: Skor[], nama: string, h: Pick<Hasil, 'skor' | 'bintang'>): Skor[] {
  const n = nama.trim().slice(0, NAMA_MAKS) || 'Jamaah', lama = papan.find((x) => x.nama === n)
  if (lama && lama.skor >= h.skor) return papan
  return [...papan.filter((x) => x.nama !== n), { nama: n, skor: h.skor, bintang: h.bintang }].sort((a, b) => b.skor - a.skor).slice(0, PAPAN_MAKS)
}
export const pesanSkor = (nama: string, skor: number, bintang: number): string =>
  `${nama.trim() || 'Saya'} berlatih umrah di simulator: skor ${skor} ${'★'.repeat(bintang)}. Ayo coba! (Skor latihan, bukan nilai ibadah.)`

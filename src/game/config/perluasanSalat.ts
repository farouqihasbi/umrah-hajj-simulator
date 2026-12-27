import { SAF_GAP, type PrayerSector } from './haramPrayer'
import { kutub } from './perluasanDasar'

/**
 * Empat area karpet di lantai dasar Perluasan Raja Abdullah: dua di tiap sisi lorong kehormatan, di bawah halaman berkubah kaca, supaya terang dan
 * terlihat dari lorong. LETAK, LUAS DAN JUMLAH SAFNYA PENATAAN SIMULASI (susunan safnya sama dengan area lain, config/haramPrayer.ts). Yang bersumber hanya
 * bahwa gedung ini berisi banyak ruang salat, karpet dan wadah Zamzam (docs/UKURAN.md).
 */
export const KA_SALAT = { /** sudut dari poros, derajat */ a: 9.07, /** saf terdepan cincin dalam dan luar */ r: [269, 312], half: 19, rows: 14 } as const
/**
 * Empat area karpet di lantai atas: di antara halaman berkubah kaca, di antara kelompok eskalator dalam dan luar (config/perluasanDasar.ts `KA_ESC`), dicapai lewat jalur `kaAtas`.
 * Di atas area lantai dasar tidak ada lantai (halamannya menembus ke bawah), jadi letaknya bergeser. PENATAAN SIMULASI juga.
 */
export const KA_SALAT_ATAS = { a: 14.9, r: [256, 281], half: 12, rows: 14 } as const
type Susunan = { a: number; r: readonly number[]; half: number; rows: number }
const susun = (q: Susunan, id: string, nama: string): PrayerSector[] => q.r.flatMap((r0, i) => ([-1, 1] as const).map((side): PrayerSector => ({
  id: `${id}_${side < 0 ? 'timur' : 'barat'}_${i ? 'luar' : 'dalam'}`, name: `Area shalat ${nama}, sisi ${side < 0 ? 'timur' : 'barat'} (${i ? 'luar' : 'dalam'})`,
  gate: 'abdullah', side, signD: 0, centre: kutub(r0 + ((q.rows - 1) / 2) * SAF_GAP, side * q.a), r0, rows: q.rows, half: q.half,
})))
export const KA_SECTORS = susun(KA_SALAT, 'ka', 'Perluasan Raja Abdullah'), KA_SECTORS_ATAS = susun(KA_SALAT_ATAS, 'ka2', 'lantai atas Perluasan Raja Abdullah')

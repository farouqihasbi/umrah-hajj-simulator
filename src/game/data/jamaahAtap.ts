import { levelAt } from '../config/fahd'
import { qiblaYaw } from '../config/haramPrayer'
import type { Duduk } from '../config/lorongBawah'
import type { Pt } from '../config/haram'
import { karpetAtap } from './atapLama'

/**
 * Jamaah tanpa nama yang duduk di karpet saf atap, menghadap Ka'bah. Letak dan jumlahnya PENATAAN SIMULASI: hanya di hamparan karpet (data/atapLama.ts), yang sudah bebas dari jalur jalan kaki, lajur kereta dan benda padat;
 * tiap kelompok seluruhnya pria atau seluruhnya wanita. Dijaga jamaahAtap.test.ts.
 */
export const ATAP_SAF = { geser: 1.15, jari: 9.5, /** sejauh ini dari pusatnya sebuah kelompok digambar */ tampak: 120, pusat: [[-115, 100], [-115, -80], [-160, 125], [-200, 35], [-25, 130], [-160, 35]] as Pt[] } as const
const acak = (n: number) => { const s = Math.sin(n * 63.7) * 43758.5453; return s - Math.floor(s) }
/** hamparan terdekat dari tiap pusat, diisi dari saf yang paling dekat ke Ka'bah */
function kelompok(): Duduk[][] {
  const A = ATAP_SAF
  return A.pusat.map(([cx, cz], i) => karpetAtap().flatMap((k): Duduk[] => {
    const n = Math.floor(((k.t1 - k.t0) * k.r) / A.geser), out: Duduk[] = []
    for (let j = 1; j < n; j++) { const t = k.t0 + ((k.t1 - k.t0) * j) / n, x = Math.cos(t) * k.r, z = Math.sin(t) * k.r; if (Math.hypot(x - cx, z - cz) < A.jari && acak(i * 97 + k.r * 3 + j) > 0.42) out.push({ x, z, ry: qiblaYaw(x, z), wanita: i % 2 === 1 }) }
    return out
  }).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)))
}
let simpan: Duduk[][] | null = null
/** `jumlah` orang dibagi rata ke semua kelompok */
export function jamaahAtap(jumlah: number): { at: Pt; isi: Duduk[] }[] {
  const K = (simpan ??= kelompok()); return K.map((l, i) => ({ at: ATAP_SAF.pusat[i], isi: l.slice(0, Math.floor(jumlah / K.length) + (i < jumlah % K.length ? 1 : 0)) })).filter((g) => g.isi.length)
}
export const atapTampak = (_x: number, y: number) => levelAt(y) === 2

import { GATES, MAIN_OUTER, distPoly, inPoly, type Pt } from '../config/haram'
import { gateFrame, gatePoint, gateSpec } from '../config/haramGates'
import { PRAYER_SECTORS, inSector, qiblaYaw } from '../config/haramPrayer'
import type { Duduk } from '../config/lorongBawah'
import { blockedAt } from './haramObstacles'
import { prayOk } from './haramPrayer'

/**
 * Jamaah tanpa nama yang duduk menghadap Ka'bah di ruang salat lantai dasar, di kiri dan kanan lorong keempat gerbang besar. Letak dan jumlahnya PENATAAN SIMULASI: di sisi kanan orang yang masuk duduk jamaah pria,
 * di sisi kirinya jamaah wanita. Zona salat berkarpet (config/haramPrayer.ts) tidak dipakai, karena di sana ada jamaah yang sedang salat. Dijaga jamaahDasar.test.ts.
 */
export const DASAR_SAF = { saf: 5, /** jarak antarsaf dan antartempat */ maju: 1.45, geser: 1.05, /** lajur dari sumbu lorong */ dari: 8, sampai: 17, /** kelompok: jarak dari gerbang ke arah Ka'bah */ kelompok: [24, 44] } as const

const acak = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s) }
/** semua tempat duduk yang layak, per kelompok (gerbang × jarak × sisi) */
function kelompok(): Duduk[][] {
  const D = DASAR_SAF, out: Duduk[][] = []
  for (const d0 of D.kelompok) for (const g of GATES.filter((q) => gateSpec(q).tiga)) for (const sisi of [1, -1] as const) {
    const f = gateFrame(g), list: Duduk[] = []
    for (let i = 0; i < D.saf; i++) for (let lx = D.dari; lx <= D.sampai; lx += D.geser) {
      const [x, z]: Pt = gatePoint(f, sisi * lx, -(d0 + i * D.maju))
      // sebagian tempat dibiarkan kosong, supaya tidak seperti barisan
      if (acak(out.length * 131 + i * 17 + lx) < 0.3 || !prayOk(x, z) || blockedAt(x, 0, z) || PRAYER_SECTORS.some((s) => inSector(s, x, z, 1.5))) continue
      list.push({ x, z, ry: qiblaYaw(x, z), wanita: sisi < 0 })
    }
    out.push(list)
  }
  return out
}
let simpan: Duduk[][] | null = null
/** `jumlah` orang, dibagi bergilir ke semua kelompok; orang ke-i selalu di tempat yang sama */
export function jamaahDasar(jumlah: number): Duduk[] {
  const K = (simpan ??= kelompok()), out: Duduk[] = []
  for (let k = 0; out.length < jumlah && k < DASAR_SAF.saf * 12; k++) for (const l of K) if (l[k] && out.length < jumlah) out.push(l[k])
  return out
}
/** jamaahnya digambar bila pemain di lantai dasar, di dalam bangunan atau cukup dekat untuk melihatnya lewat pintu gerbang */
export const dasarTampak = (x: number, y: number, z: number) => y > -1 && y < 6 && (inPoly(x, z, MAIN_OUTER) || distPoly(x, z, MAIN_OUTER) < 22)

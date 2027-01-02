import { MAIN_OUTER, RING_OUTER, distPoly, distSeg, floor2Columns, inMainHall, type Pt } from '../config/haram'
import { gateFrame, gatePoint } from '../config/haramGates'
import { UPPER_H } from '../config/fahd'
import { diRuangAtas } from '../config/ruangDasar'
import { qiblaYaw } from '../config/haramPrayer'
import { gerbangBerpunggung } from '../config/lantaiAtas'
import type { Duduk } from '../config/lorongBawah'
import { HARAM_NAV } from './haramNav'
import { blockedAt } from './haramObstacles'

/**
 * Jamaah tanpa nama yang duduk menghadap Ka'bah di ruang salat lantai atas, di depan dinding keempat gerbang besar. Letak dan jumlahnya PENATAAN SIMULASI, sepola dengan lantai dasar (jamaahDasar.ts):
 * dilihat dari gerbang, jamaah pria di kanan dan jamaah wanita di kiri, dengan lorong kosong di antaranya. Dijaga jamaahAtas.test.ts.
 */
export const ATAS_SAF = { saf: 6, maju: 1.45, geser: 1.05, dari: 6, sampai: 15, /** jarak saf terdepan kelompok dari gerbang ke arah Ka'bah */ kelompok: [10, 27], /** jarak dari jalur penunjuk jalan */ jalur: 1.9, /** sejauh ini dari gerbangnya sebuah kelompok digambar */ tampak: 95 } as const

const acak = (n: number) => { const s = Math.sin(n * 77.3) * 43758.5453; return s - Math.floor(s) }
/** ruas jalur penunjuk jalan di lantai atas */
export const jalurAtas = (): [Pt, Pt][] => { const N = new Map(Object.values(HARAM_NAV.nodes).map((n) => [n.id, n])); return HARAM_NAV.edges.flatMap((e): [Pt, Pt][] => { const a = N.get(e.a), b = N.get(e.b); return a && b && a.floor === 1 && b.floor === 1 ? [[a.pos as Pt, b.pos as Pt]] : [] }) }
function kelompok(): Duduk[][] {
  const A = ATAS_SAF, kol = floor2Columns(), jalur = jalurAtas(), out: Duduk[][] = []
  const layak = (x: number, z: number) => inMainHall(x, z) && distPoly(x, z, RING_OUTER) > 4 && distPoly(x, z, MAIN_OUTER) > 3 && blockedAt(x, UPPER_H, z) === null && kol.every((c) => Math.hypot(c[0] - x, c[1] - z) > 1.25) && jalur.every(([a, b]) => distSeg(x, z, a, b) > A.jalur)
  for (const d0 of A.kelompok) for (const g of gerbangBerpunggung()) for (const sisi of [1, -1] as const) {
    const f = gateFrame(g), list: Duduk[] = []
    for (let i = 0; i < A.saf; i++) for (let lx = A.dari; lx <= A.sampai; lx += A.geser) {
      const [x, z] = gatePoint(f, sisi * lx, -(d0 + i * A.maju))
      if (acak(out.length * 113 + i * 19 + lx) < 0.3 || !layak(x, z)) continue
      list.push({ x, z, ry: qiblaYaw(x, z), wanita: sisi < 0 })
    }
    out.push(list)
  }
  return out
}
let simpan: Duduk[][] | null = null
/** `jumlah` orang, dibagi bergilir ke semua kelompok; orang ke-i selalu di tempat yang sama */
export function jamaahAtas(jumlah: number): Duduk[] {
  const K = (simpan ??= kelompok()), out: Duduk[] = []
  for (let k = 0; out.length < jumlah && k < ATAS_SAF.saf * 12; k++) for (const l of K) if (l[k] && out.length < jumlah) out.push(l[k])
  return out
}
/** digambar bagi pemain di ruang salat lantai atas, di mezanin di atasnya, dan di teras */
export const atasTampak = (x: number, y: number, z: number) => diRuangAtas(x, y, z)
/** jamaah dikelompokkan menurut gerbang terdekatnya */
export function perGerbang(orang: Duduk[]): { at: Pt; isi: Duduk[] }[] {
  const G = gerbangBerpunggung().map((g) => ({ at: g.pos, isi: [] as Duduk[] })), jarak = (g: { at: Pt }, o: Duduk) => Math.hypot(g.at[0] - o.x, g.at[1] - o.z)
  for (const o of orang) G.reduce((a, b) => (jarak(b, o) < jarak(a, o) ? b : a)).isi.push(o)
  return G.filter((g) => g.isi.length)
}

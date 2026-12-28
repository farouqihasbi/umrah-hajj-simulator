import { offsetRing } from '../config/atap'
import { CINCIN_SAF, HAMPARAN, KARPET, blokMesin, lubangSayap, lubangUtara, type KotakAtap } from '../config/atapLama'
import { MAIN_OUTER, distPoly, distSeg, inPoly, toFahd, type Pt } from '../config/haram'
import { roofWells } from '../config/haramEscalators'
import { HH } from '../config/haram'
import { roofSolids, solidGap } from './haramAtap'
import { HARAM_NAV } from './haramNav'
import { LAYANAN_SOLIDS } from './haramLayanan'

/** satu ruas karpet: busur berpusat di Ka'bah, jari-jari `r`, dari sudut `t0` ke `t1` */
export interface Karpet { r: number; t0: number; t1: number }
const jalurAtap = (): [Pt, Pt][] => { const m = new Map(HARAM_NAV.nodes.map((n) => [n.id, n])); return HARAM_NAV.edges.map((e) => [m.get(e.a)!, m.get(e.b)!] as const).filter(([a, b]) => a.floor === 3 && b.floor === 3).map(([a, b]) => [a.pos as Pt, b.pos as Pt]) }
let SIMPAN: Karpet[] | null = null
/** karpet saf di atap: semua ruas yang jatuh di hamparan, bebas dari benda padat, lubang, tembok dan jalur jalan kaki */
export function karpetAtap(): Karpet[] {
  if (SIMPAN) return SIMPAN
  const dalam = offsetRing(CINCIN_SAF.dalam), luar = offsetRing(CINCIN_SAF.luar), jalur = jalurAtap(), padat = [...roofSolids(), ...LAYANAN_SOLIDS.filter((b) => b.y === HH.main)], lubang = roofWells(), out: Karpet[] = []
  const boleh = (x: number, z: number) => {
    const [a, b] = toFahd(x, z), diSayap = b > 0 && Math.abs(a) < 100 && b < (Math.abs(a) < 62 ? 156 : 134)
    if (diSayap ? !HAMPARAN.some(([a0, a1, b0, b1]) => a > a0 && a < a1 && b > b0 && b < b1) : inPoly(x, z, dalam) || !inPoly(x, z, luar) || (Math.atan2(z, x) * 75 + 1000) % CINCIN_SAF.petak < KARPET.lorong) return false
    return inPoly(x, z, MAIN_OUTER) && padat.every((s) => Math.abs(s.x - x) > 28 || Math.abs(s.z - z) > 28 || solidGap(s, x, z) > KARPET.bebas) && distPoly(x, z, MAIN_OUTER) > 3 && jalur.every(([p, q]) => distSeg(x, z, p, q) > KARPET.jalur) && lubang.every((w) => !inPoly(x, z, w) && distPoly(x, z, w) > 1.5)
  }
  for (let r = 95; r < 260; r += KARPET.saf) {
    const n = Math.round((2 * Math.PI * r) / 1.4), ok = Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return [-1, 1].every((s) => boleh(Math.cos(t) * (r + (s * KARPET.lebar) / 2), Math.sin(t) * (r + (s * KARPET.lebar) / 2))) })
    // mulai dari titik kosong supaya ruas tidak terpotong di sudut nol
    const mulai = ok.indexOf(false)
    for (let i = 0, awal = -1; i <= n; i++) { const isi = i < n && ok[(mulai + i) % n]; if (isi && awal < 0) awal = i; if (!isi && awal >= 0) { if (i - awal > 3) out.push({ r, t0: ((mulai + awal) / n) * 2 * Math.PI, t1: ((mulai + i - 1) / n) * 2 * Math.PI }); awal = -1 } }
  }
  return (SIMPAN = out)
}
export const lubangAtap = (): KotakAtap[] => [...lubangSayap(), ...lubangUtara()]
export const semuaBlok = blokMesin

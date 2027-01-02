import { UPPER_H, toFahd } from './fahd'
import { GATES, HH, MAIN_OUTER, RING_SIDES, distSeg, isMasaaSide, type Pt } from './haram'
import { gateFrame, gatePoint, gateSpec } from './haramGates'
import { ESC, ESC_DOORS, cutRuns } from './haramEscalators'

/**
 * Ruang salat lantai atas Masjidil Haram dan tingkat relung di atas teras.
 * Deret relung (di garis RING_OUTER) mengikuti gambar F11 kiriman pemilik: petak ±3 m berpilaster putih, relung lancip berkerawang krem, jendela kisi di atas panel cokelat, dan marmer biru di puncaknya.
 * Di gambar hampir semua petaknya tertutup; di sini tiga petak tengah tiap modul dibiarkan terbuka sebagai jalan ke teras dan supaya Ka'bah terlihat (RANCANGAN SIMULASI). Semua ukuran PERKIRAAN.
 */
export const RELUNG = {
  /** petak per modul fasad (±15 m); `tutup`: petak berjendela di kedua ujung modul */ petak: 5, tutup: [0, 4] as readonly number[],
  /** setengah tebal dinding, setengah lebar pilaster, dan setengah lebar pilar di sambungan modul */ dalam: 0.7, pilaster: 0.2, pilar: 0.5,
  /** tinggi dari lantai: bukaan, ambang, puncak relung, mahkota, dan puncak dinding */ buka: 3.25, ambang: 3.7, relung: 7.35, mahkota: 8, atas: HH.main - UPPER_H,
  /** pilar segi delapan di sudut cincin (apotema) */ sudut: 1.02,
} as const

export interface PetakTutup { a: Pt; b: Pt }
/** pilaster yang berdiri di dalam modul (bukan di sambungannya), dan petak yang tertutup jendela */
export const relungAtas = (() => {
  const pilaster: { p: Pt; ry: number }[] = [], tutup: PetakTutup[] = []
  for (const s of RING_SIDES) for (let m = 0; m < s.bays; m++) {
    const w = s.len / s.bays, at = (i: number): Pt => { const t = (m + i / RELUNG.petak) * w; return [s.a[0] + s.u[0] * t, s.a[1] + s.u[1] * t] }
    for (let i = 1; i < RELUNG.petak; i++) pilaster.push({ p: at(i), ry: -Math.atan2(s.u[1], s.u[0]) })
    for (const i of RELUNG.tutup) tutup.push({ a: at(i), b: at(i + 1) })
  }
  return { pilaster, tutup }
})()

/** jarak muka pelapis dari garis dinding luar (tebal dinding 1,2 m), dari dinding ke arah Mas'a (0,8 m), dari punggung gerbang besar, dan tinggi plafon di atas lantai atas */
export const KULIT = { dinding: 0.63, timur: 0.43, gerbang: 0.05, sisi: 0.05, plafon: HH.main - UPPER_H - 0.06 } as const
/** punggung badan gerbang besar (modul `fs_gerbang`) di dalam ruang: setengah lebar, dan jaraknya dari titik gerbang */
export const PUNGGUNG = { half: 12.15, z: -3 } as const
/** dinding sayap Raja Fahd yang sudah berpelapis mezanin (render/haram/mezaninGeo.ts) */
const diMezanin = ([x, z]: Pt) => { const [a, b] = toFahd(x, z); return Math.abs(a) > 21.2 && Math.abs(a) < 44 && b < 24 && b > -12 }
export interface RuasDalam { /** dua ujung di garis dindingnya */ a: Pt; b: Pt; /** arah ke dalam ruang */ n: Pt; jenis: 'dinding' | 'timur' | 'gerbang' | 'sisi' }

/** ruas dinding dalam lantai atas: dinding luar di antara pintu-pintunya, dinding ke arah Mas'a, punggung keempat gerbang besar, dan sisi badan gerbang yang masuk ke ruang */
export function dindingDalam(): RuasDalam[] {
  const luas = MAIN_OUTER.reduce((t, p, i) => { const q = MAIN_OUTER[(i + 1) % MAIN_OUTER.length]; return t + p[0] * q[1] - q[0] * p[1] }, 0), h = Math.sign(luas), out: RuasDalam[] = []
  const besar = gerbangBerpunggung().map((g) => ({ g, f: gateFrame(g) })), atas = GATES.filter((g) => g.on === 'main' && g.atas)
  MAIN_OUTER.forEach((p, i) => {
    const q = MAIN_OUTER[(i + 1) % MAIN_OUTER.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Pt = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n: Pt = [-u[1] * h, u[0] * h]
    const jatuh = (o: Pt): Pt => { const t = (o[0] - p[0]) * u[0] + (o[1] - p[1]) * u[1]; return [p[0] + u[0] * t, p[1] + u[1] * t] }
    if (isMasaaSide([p, q])) { out.push({ a: p, b: q, n, jenis: 'timur' }); return }
    let ruas = cutRuns([[p, q]], ESC_DOORS, ESC.door + 0.35)
    for (const g of atas) if (distSeg(...g.pos, p, q) < 3) ruas = cutRuns(ruas, [jatuh(g.pos)], 7.3)
    for (const { g, f } of besar) {
      if (distSeg(...g.pos, p, q) > 3) continue
      ruas = cutRuns(ruas, [jatuh(g.pos)], PUNGGUNG.half); out.push({ a: gatePoint(f, -PUNGGUNG.half, PUNGGUNG.z), b: gatePoint(f, PUNGGUNG.half, PUNGGUNG.z), n, jenis: 'gerbang' })
      for (const s of [-1, 1]) { const a = gatePoint(f, s * PUNGGUNG.half, PUNGGUNG.z), c = jatuh(a); out.push({ a, b: [c[0] + n[0] * KULIT.dinding, c[1] + n[1] * KULIT.dinding], n: [s * Math.cos(f.ry), -s * Math.sin(f.ry)], jenis: 'sisi' }) }
    }
    for (const [a, b] of ruas.flatMap(([c, d]) => tanpa(c, d, diMezanin))) out.push({ a, b, n, jenis: 'dinding' })
  })
  return out
}
/** potongan ruas di luar daerah terlarang, diperiksa tiap 0,1 m; potongan di bawah 1,2 m dibuang */
function tanpa(a: Pt, b: Pt, larang: (p: Pt) => boolean): [Pt, Pt][] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.ceil(L / 0.1), at = (i: number): Pt => [a[0] + ((b[0] - a[0]) * i) / N, a[1] + ((b[1] - a[1]) * i) / N], out: [Pt, Pt][] = []
  let s = -1
  for (let i = 0; i <= N; i++) { const buruk = larang(at(i)); if (!buruk && s < 0) s = i; if (s >= 0 && (buruk || i === N)) { const e = buruk ? i - 1 : i; if (((e - s) * L) / N > 1.2) out.push([at(s), at(e)]); s = -1 } }
  return out
}
/** gerbang besar yang punggungnya menjadi dinding ruang salat atas */
export const gerbangBerpunggung = () => GATES.filter((g) => gateSpec(g).tiga)

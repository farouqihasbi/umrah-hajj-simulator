import { nearFahdClimb } from '../config/fahd'
import { MAIN_LIFTS } from '../logic/haramLift'
import { FAHD, FAHD_HALL, HH, MAIN_OUTER, MATAF_POLY, RING, RING_OUTER, RING_SIDES, distPoly, distSeg, floor2Columns, fromFahd, hallCells, inFahd, inMainHall, inPoly, ringSide, type HallCol, type Pt } from '../config/haram'
import { INCLINES, rect } from '../config/haramStairs'
import { MASAA, toMasaa } from '../config/world'
import { INTERIOR } from './interior'

/**
 * Hiasan interior Masjidil Haram (master prompt V3: plafon, lampu, kapital tiang, pola ubin). Semuanya RANCANGAN PERMAINAN bergaya
 * balok mainan, bukan salinan plafon, lampu gantung atau pola lantai yang sebenarnya.
 * Berkas ini hanya berisi letak dan ukuran (data murni), supaya bisa diuji: lampu tidak menembus tiang, tangga, eskalator atau lift.
 */
export const DECOR = {
  /** bentang asal modul `ih_riwaq` dan `ih_plafon` (tools/rhino/interior.json); di bangunan lama modul itu diskalakan ke jarak tiang yang sebenarnya */
  grid: 5.03,
  /** jarak antarlampu gantung bangunan lama: satu modul fasad (tiga petak tiang) */
  lampStep: RING.module,
  /** jarak antarlentera di sayap Raja Fahd (tiga petak kisi 5 m) */
  wingStep: 15,
  /** lampu lantai dasar: tergantung dari plafon (9,9 m), badan lentera di sekitar `lampY` */
  lampY: 7.85, lampDrop: HH.ceil - 7.85,
  /** plafon lantai 2 tepat di bawah atap, dan pembesaran lampu gantung (tinggi 2,9 m) di ruang yang tinggi itu */
  ceil2: HH.main - 0.05, chandelierS: 1.3,
  /** jarak bebas lampu dari tiang, dinding, tangga dan eskalator (meter) */
  clear: 3,
} as const

/** dekat lajur eskalator dalam (di kedua sisi Gerbang Raja Fahd) */
export const nearRide = (x: number, z: number, r: number) => nearFahdClimb(x, z, r)
export const nearIncline = (x: number, z: number, pad: number) => INCLINES.some((i) => inPoly(x, z, rect(i, -0.05, 1.05, pad)))
export const nearLift = (x: number, z: number, r: number) => MAIN_LIFTS.some((l) => Math.hypot(x - l.at[0], z - l.at[1]) < r)

/** tengah petak tiang bangunan lama yang berawal di tiang `c` (ke tiang berikutnya di deret dan ke deret berikutnya), bila petaknya utuh dan siku */
function bayCentre(c: HallCol): Pt | null {
  const e = c.nx?.[0], s2 = c.nx?.[1], d = e?.nx?.[1]
  if (!e || !s2 || !d || s2.nx?.[0] !== d || [c, e, s2, d].some((q) => q.m || q.k !== c.k)) return null
  return [(c.p[0] + e.p[0] + s2.p[0] + d.p[0]) / 4, (c.p[1] + e.p[1] + s2.p[1] + d.p[1]) / 4]
}
/** nomor baris atau kolom kisi bangunan lama di dalam modul fasadnya: 0 = di garis modul, 1 = petak tengah */
const inModule = (n: number) => ((n % RING.n) + RING.n) % RING.n

/**
 * lentera gantung lantai dasar, selalu di tengah petak tiang. Bangunan lama: satu per modul fasad ke kedua arah (tiap tiga petak, ±15 m),
 * mengikuti deret sisi cincinnya. Sayap Raja Fahd: tiap tiga petak (15 m), tidak di lorong tengah.
 */
export function hallLamps(): Pt[] {
  const free = (x: number, z: number) => distPoly(x, z, MATAF_POLY) > DECOR.clear && distPoly(x, z, MAIN_OUTER) > DECOR.clear
    && !nearIncline(x, z, 1.5) && !nearRide(x, z, DECOR.clear) && !nearLift(x, z, 4)
  const out: Pt[] = []
  for (const c of hallCells()) {
    if (c.g || c.m || inModule(c.i) !== 1 || inModule(c.j) !== 1) continue
    const p = bayCentre(c)
    if (p && distPoly(p[0], p[1], FAHD_HALL) > DECOR.clear && free(p[0], p[1])) out.push(p)
  }
  const W = DECOR.wingStep
  for (let k = -9; k <= 9; k++) for (let m = -7; m <= 3; m++) {
    const a = k * W, [x, z] = fromFahd(a, FAHD.row0 + 1.5 * FAHD.step + m * W)
    if (Math.abs(a) > FAHD.nave && inFahd(x, z) && distPoly(x, z, FAHD_HALL) > DECOR.clear && free(x, z)) out.push([x, z])
  }
  return out
}

/**
 * lampu gantung besar lantai 2 bangunan lama: di tengah petak 15 m (di atas tiang lantai dasar yang tidak diteruskan ke lantai atas),
 * menjauh dari deret lengkung, dinding, tiang lantai atas, lubang ramp dan sayap Raja Fahd
 */
export function hallChandeliers(): Pt[] {
  const cols = floor2Columns(), out: Pt[] = []
  for (const c of hallCells()) {
    if (c.g || c.m || c.j < RING.n || inModule(c.i) || inModule(c.j)) continue
    const s = RING_SIDES[c.k!], a = (s.step * RING.n) / 2, b = RING.module / 2, x = c.p[0] + s.u[0] * a + s.n[0] * b, z = c.p[1] + s.u[1] * a + s.n[1] * b
    if (ringSide(x, z) !== c.k || !inMainHall(x, z) || distPoly(x, z, RING_OUTER) <= 4 || distPoly(x, z, MAIN_OUTER) <= 4 || toMasaa(x, z)[0] >= MASAA.x0 - 3) continue
    if (inFahd(x, z) || distPoly(x, z, FAHD_HALL) <= 3 || INCLINES.some((i) => i.slab === 'lantai2' && inPoly(x, z, rect(i, -0.05, 1.05, 2)))) continue
    if (cols.some((q) => Math.hypot(q[0] - x, q[1] - z) < 8.2)) continue
    out.push([x, z])
  }
  return out
}

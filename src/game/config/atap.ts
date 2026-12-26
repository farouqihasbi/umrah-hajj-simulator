import { ROOF_H } from './fahd'
import { RING_OUTER, type Pt } from './haram'
import { BLACK_STONE } from './world'

/**
 * Lantai atap Masjidil Haram (21 m), bisa didatangi lewat tangga, eskalator dan lift Gerbang Raja Fahd.
 *  - Saudi Gazette 641504 dan Okaz 2158099: di atap ada layanan kereta golf untuk tawaf, 50 kereta berkapasitas 10 orang; tiketnya dijual di atap.
 *  - Saudi Gazette 619456: atap disiapkan untuk jamaah, dengan eskalator dan lift yang siap dipakai.
 * PERKIRAAN: letak dan lebar lajur kereta, letak loket dan parkirnya, serta garis awal putaran di atap. Belum ada denah yang memuatnya.
 */
export const ROOF_Y = ROOF_H
/** lajur kereta: jarak sumbunya dari tepi dalam atap dan setengah lebarnya */
export const LANE = { off: 14, half: 3.5 } as const
/** jarak jalur pejalan kaki dari tepi dalam atap: di luar lajur kereta dan parkirnya */
export const WALK_OFF = 28
/** ukuran luar kereta golf (lebar, panjang, tinggi), loket, dan jarak antarkereta yang diparkir. Perkiraan dari kereta 10 penumpang yang lazim */
export const GOLF = { w: 1.5, d: 5.2, h: 2.05, gap: 2.7, parked: 8, moving: 4 } as const
export const LOKET = { w: 3, d: 2.4, h: 2.9 } as const

const area = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)
/** tepi dalam atap digeser `d` meter ke arah luar (sudutnya dipertemukan) */
export function offsetRing(d: number): Pt[] {
  const P = RING_OUTER, n = P.length, w = Math.sign(area(P))
  const out = (i: number): Pt => { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(w * (b[1] - a[1])) / l, (-w * (b[0] - a[0])) / l] }
  return P.map((p, i) => { const u = out((i + n - 1) % n), v = out(i), k = d / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k] })
}
/** sudut dibulatkan (pemotongan sudut Chaikin) supaya kereta tidak berbelok patah */
const round = (p: Pt[]): Pt[] => p.flatMap((a, i): Pt[] => { const b = p[(i + 1) % p.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]] })

/** sumbu lajur kereta, berurutan menurut arah tawaf: Ka'bah selalu di sebelah kiri */
export const LANE_PATH: Pt[] = (() => { const p = round(round(round(offsetRing(LANE.off)))); return area(p) > 0 ? p.reverse() : p })()
const CUM = LANE_PATH.reduce<number[]>((s, a, i) => { const b = LANE_PATH[(i + 1) % LANE_PATH.length]; return [...s, s[i] + Math.hypot(b[0] - a[0], b[1] - a[1])] }, [0])
/** panjang satu putaran */
export const LANE_LEN = CUM[CUM.length - 1]
const mod = (v: number, n: number) => ((v % n) + n) % n
/** titik di lajur sejauh `s` meter dari awalnya, digeser `side` meter ke kanan (menjauhi Ka'bah), dan arah majunya */
export function laneAt(s: number, side = 0): { p: Pt; ry: number } {
  const u = mod(s, LANE_LEN), i = Math.max(0, CUM.findIndex((c) => c > u) - 1), a = LANE_PATH[i], b = LANE_PATH[(i + 1) % LANE_PATH.length], l = CUM[i + 1] - CUM[i], t = (u - CUM[i]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l
  return { p: [a[0] + (b[0] - a[0]) * t - dz * side, a[1] + (b[1] - a[1]) * t + dx * side], ry: Math.atan2(dx, dz) }
}
/** jarak sebuah titik ke sumbu lajur, dan letaknya di sepanjang lajur */
export function laneNear(x: number, z: number): { s: number; d: number } {
  let best = { s: 0, d: Infinity }
  LANE_PATH.forEach((a, i) => {
    const b = LANE_PATH[(i + 1) % LANE_PATH.length], l = CUM[i + 1] - CUM[i], t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l))), d = Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z)
    if (d < best.d) best = { s: CUM[i] + l * t, d }
  })
  return best
}
/** tepi lajur (garis luar poligon), `side` meter dari sumbunya */
export const laneEdge = (side: number): Pt[] => LANE_PATH.map((_, i) => laneAt(CUM[i], side).p)

/** titik di sebuah garis luar yang searah dengan titik `q` dilihat dari Ka'bah, dan nomor ruasnya */
export function ringToward(poly: Pt[], q: Pt): { p: Pt; i: number } {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], den = q[0] * ez - q[1] * ex, r = (a[0] * ez - a[1] * ex) / den, t = (a[0] * q[1] - a[1] * q[0]) / den
    if (r > 0 && t >= 0 && t < 1) return { p: [q[0] * r, q[1] * r], i }
  }
  throw new Error('titik pusat berada di luar garis')
}
/** garis awal putaran di lantai atap: searah Hajar Aswad dari Ka'bah, dari tepi dalam sampai sedikit di luar lajur kereta */
export const START_LINE: [Pt, Pt] = [ringToward(offsetRing(0.8), BLACK_STONE as unknown as Pt).p, ringToward(offsetRing(LANE.off + LANE.half + 2), BLACK_STONE as unknown as Pt).p]
/** parkir kereta dan loket di sisi selatan, ke arah Gerbang Raja Abdulaziz dan Ajyad (sumber menyebut akses atap dari kedua gerbang itu) */
export const BAY = laneNear(-20, 108).s

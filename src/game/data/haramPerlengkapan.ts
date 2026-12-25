import { AISLES, FAHD, HH, MAIN_OUTER, MATAF_POLY, distPoly, distSeg, hallCells, toFahd, type Pt } from '../config/haram'
import { PRAYER_SECTORS, SAF_GAP, inSector, type PrayerSector } from '../config/haramPrayer'
import { zoneOf, type ZoneId } from '../config/haramZones'
import { DECOR, hallChandeliers, hallLamps } from './haramDecor'
import { aisleArches, aisleLamps, facGap, hallArches, hallCoffers, ryOf, tall, type Placed } from './haramInterior'
import { HARAM_NAV } from './haramNav'
import { INTERIOR_STEPS } from './interior'

/**
 * Perlengkapan ruang salat lantai dasar (public/assets/buildings/perlengkapan_haram.glb, tools/blender/build_perlengkapan_haram.py):
 * kipas plafon, rak mushaf yang menempel di tiang, kereta wadah air Zamzam, pagar kuningan, dan lampu gantung cincin. Bendanya ada di foto rujukan (2010, 2011 dan 2023);
 * LETAK DAN JUMLAHNYA PENATAAN SIMULASI. Hiasan saja: rak mushaf dan tempat minum yang bisa dipakai ada di data/haramFacilities.ts.
 */
/** jari-jari kipas, jarak ke lampu, dan jarak bebas dari lengkungan */
export const KIPAS = { r: 1.05, lamp: 3.2, drop: 1.9 } as const
/** rak: jarak mukanya dari sumbu tiang dan setengah lebarnya; seluruhnya di dalam jarak bebas tiang untuk pejalan (CLEAR.col 0,9) */
export const RAK = { d: 0.82, half: 0.31 } as const
/** kereta wadah: ukuran, jumlah terbanyak, dan jarak bebas (m) */
export const KERETA = { w: 2.54, d: 0.66, h: 1.02, max: 12, spread: 14, walk: 2.4, aisle: 6.6 } as const
/** pagar kuningan: lebar satu panel, jumlah panel per deret, jumlah deret terbanyak, dan jarak antarderet */
export const PAGAR = { w: 1.85, d: 0.05, h: 1.35, n: 3, max: 10, spread: 16 } as const

const even = (n: number) => ((n % 2) + 2) % 2 === 0
/** lampu gantung cincin: tinggi dari plafon sampai dasar lentera tengah, dan jari-jari terluar (lentera) */
export const LAMPU = { h: 2.72, r: 1.86 } as const
/** lampu gantung lantai atas bangunan lama, tergantung dari plafonnya dan sedikit lebih besar daripada yang di lorong */
export const upperLamps = (): Placed[] => hallChandeliers().map(([x, z]) => ({ p: [x, DECOR.ceil2, z], s: [DECOR.chandelierS, DECOR.chandelierS, DECOR.chandelierS] }))
/** kipas di tengah petak plafon yang tidak berlampu; di sayap Raja Fahd (petak 5 m) berselang-seling seperti papan catur */
export function ceilingFans(): Placed[] {
  const lamps: Pt[] = [...hallLamps(), ...aisleLamps().map(({ p }): Pt => [p[0], p[2]])]
  return hallCoffers().filter(({ p: [x, , z], g }) => {
    if (g) { const [a, b] = toFahd(x, z); if (!even(Math.round(a / FAHD.step) + Math.round((b - FAHD.row0 - FAHD.step / 2) / FAHD.step))) return false }
    return lamps.every((l) => Math.hypot(l[0] - x, l[1] - z) > KIPAS.lamp)
  }).map(({ p: [x, , z], ry }) => ({ p: [x, HH.ceil, z], ry }))
}

/** titik di zona salat atau paling jauh `pad` meter dari tepinya */
const near = (s: PrayerSector, x: number, z: number, pad: number) => inSector(s, x, z, pad)
/** rak mushaf: di semua tiang sekitar zona salat dan di sebagian tiang lain, di sisi tiang yang membelakangi Ka'bah */
export function columnRacks(): Placed[] {
  return hallCells().filter((c) => {
    const [x, z] = c.p
    if (facGap(x, z) < 1.6 || tall(x, z)) return false
    return PRAYER_SECTORS.some((s) => near(s, x, z, 6)) || ((c.i + 2 * c.j) % 5 + 5) % 5 === 0
  }).map((c) => {
    const [x, z] = c.p, base = ryOf(c, 0), away = (k: number) => Math.sin(base + (k * Math.PI) / 2) * x + Math.cos(base + (k * Math.PI) / 2) * z
    const k = [0, 1, 2, 3].reduce((b, q) => (away(q) > away(b) ? q : b), 0)
    return { p: [x, 0, z] as [number, number, number], ry: base + (k * Math.PI) / 2, g: c.g }
  })
}

/** ruas yang dilalui orang di lantai dasar: graf navigasi dan rute misi interior */
function walks(): [Pt, Pt][] {
  const node = (id: string) => HARAM_NAV.nodes.find((n) => n.id === id)!
  const out: [Pt, Pt][] = HARAM_NAV.edges.map((e) => [node(e.a), node(e.b)] as const).filter(([a, b]) => !a.floor || !b.floor).map(([a, b]) => [a.pos as Pt, b.pos as Pt])
  const route = INTERIOR_STEPS.flatMap((s) => (s.level === 0 ? s.route ?? [] : []))
  for (let i = 0; i + 1 < route.length; i++) out.push([route[i] as Pt, route[i + 1] as Pt])
  return out
}
/** ruas di antara dua tiang yang bersebelahan dekat zona salat, terdekat dulu; `half` = setengah panjang benda yang akan diletakkan di tengahnya */
function bays(half: number, min: number) {
  const W = walks(), piers = aisleArches().flatMap((a) => a.piers)
  return hallArches().map(({ p: [x, , z], ends: [a, b] }) => {
    const l = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]), u: Pt = [(b.p[0] - a.p[0]) / l, (b.p[1] - a.p[1]) / l]
    const s = PRAYER_SECTORS.reduce((m, q) => (Math.hypot(q.centre[0] - x, q.centre[1] - z) < Math.hypot(m.centre[0] - x, m.centre[1] - z) ? q : m))
    // sejajar garis kedua tiang; mukanya menghadap zona salat terdekat
    let ry = -Math.atan2(u[1], u[0])
    if (Math.sin(ry) * (s.centre[0] - x) + Math.cos(ry) * (s.centre[1] - z) < 0) ry += Math.PI
    return { x, z, l, u, ry, d: Math.hypot(s.centre[0] - x, s.centre[1] - z) }
  }).filter(({ x, z, l, u, d }) => d < 60 && l >= min && [-1, -0.5, 0, 0.5, 1].every((t) => {
    const px = x + u[0] * half * t, pz = z + u[1] * half * t
    return !tall(px, pz) && facGap(px, pz) > 2.5 && distPoly(px, pz, MATAF_POLY) > 8 && distPoly(px, pz, MAIN_OUTER) > 4 && !PRAYER_SECTORS.some((s) => near(s, px, pz, 2 * SAF_GAP))
      && AISLES.every(([p, q]) => distSeg(px, pz, p, q) > KERETA.aisle) && W.every(([p, q]) => distSeg(px, pz, p, q) > KERETA.walk) && piers.every(([a, b]) => Math.hypot(a - px, b - pz) > 3)
  })).sort((p, q) => p.d - q.d || p.x - q.x)
}
let carts: Placed[] | null = null
/** kereta wadah Zamzam di antara dua tiang yang bersebelahan, dekat zona salat, di luar lorong, jalur orang, dan saf */
export function zamzamCarts(): Placed[] {
  if (carts) return carts
  const out: Placed[] = []
  for (const { x, z, ry } of bays(KERETA.w / 2, KERETA.w + 2)) {
    if (out.length >= KERETA.max) break
    if (out.every(({ p }) => Math.hypot(p[0] - x, p[2] - z) >= KERETA.spread)) out.push({ p: [x, 0, z], ry })
  }
  return (carts = out)
}
let fences: Placed[] | null = null
/** pagar kuningan: `PAGAR.n` panel berderet di antara dua tiang bangunan lama, tidak di sebelah kereta wadah; orang tetap bisa lewat di petak-petak sebelahnya */
export function brassFences(): Placed[] {
  if (fences) return fences
  const runs: Pt[] = [], out: Placed[] = []
  for (const { x, z, u, ry } of bays((PAGAR.n * PAGAR.w) / 2, PAGAR.n * PAGAR.w + 1.8)) {
    if (runs.length >= PAGAR.max) break
    if (runs.some(([a, b]) => Math.hypot(a - x, b - z) < PAGAR.spread) || zamzamCarts().some(({ p }) => Math.hypot(p[0] - x, p[2] - z) < 5)) continue
    runs.push([x, z])
    for (let i = 0; i < PAGAR.n; i++) { const t = (i - (PAGAR.n - 1) / 2) * PAGAR.w; out.push({ p: [x + u[0] * t, 0, z + u[1] * t], ry }) }
  }
  return (fences = out)
}

export interface EquipSet { /** lampu gantung lorong */ lamps: Placed[]; fans: Placed[]; racks: Placed[]; carts: Placed[]; fences: Placed[] }
let cache: Partial<Record<ZoneId, EquipSet>> | null = null
/** perlengkapan satu zona (dihitung sekali) */
export function equipSet(id: ZoneId): EquipSet {
  if (!cache) {
    const all = { lamps: aisleLamps(), fans: ceilingFans(), racks: columnRacks(), carts: zamzamCarts(), fences: brassFences() }, pick = (l: Placed[], z: ZoneId) => l.filter(({ p }) => zoneOf(p[0], p[2]) === z)
    cache = {}
    for (const z of ['selatan', 'barat', 'utara', 'timur', 'masaa'] as ZoneId[]) cache[z] = { lamps: pick(all.lamps, z), fans: pick(all.fans, z), racks: pick(all.racks, z), carts: pick(all.carts, z), fences: pick(all.fences, z) }
  }
  return cache[id]!
}

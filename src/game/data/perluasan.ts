import { GATES, HH, KA_EXT, distPoly, distSeg, type Pt } from '../config/haram'
import { inHole } from '../config/haramStairs'
import { BRIDGE, KA_BRIDGES, KA_ROWS, NAVE_HOLE, cutWalls, domeRect, inBridge, inKa, inVoid, kaColumns, kaOpenings, kaSpans, lewatBukaan } from '../config/perluasan'
import { COURT, COURTS, KA_DOME, KA_SMALL, KA_U, KA_Y, NAVE, courtRect, kaRy, kutub, nearKaEsc, terhadap } from '../config/perluasanDasar'
import { FASAD_W, along, facade, type Mod } from '../render/haram/modules'

/** Penataan modul Perluasan Raja Abdullah (render/haram/Perluasan.tsx) dan benda padatnya. Denahnya di config/perluasan.ts */
const loop = (p: Pt[]) => p.map((a, i): [Pt, Pt] => [a, p[(i + 1) % p.length]])
export const KA_WALLS = cutWalls(kaOpenings(GATES.find((g) => g.id === 'abdullah')!.pos))
/** ukuran modul (tools/rhino/interior.json): petak persegi 10 m, tinggi ruang 9,2 m, dinding halaman 5 × 11,3 m */
export const RA = { bay: 10, h: KA_Y.ceil, h2: KA_Y.ceil2 - KA_Y.upper, wall: 5, layar: 10.95 } as const
const S2 = RA.h2 / RA.h
/** modul lantai dasar dipakai lagi di lantai atas, sedikit lebih tinggi */
const lift = (m: Mod): Mod => ({ ...m, p: [m.p[0], KA_Y.upper, m.p[2]], s: [m.s?.[0] ?? 1, S2, m.s?.[2] ?? 1] })
const at = ([x, z]: Pt, y: number): [number, number, number] => [x, y, z]

export const raColumns = (): Mod[] => kaColumns().map(({ p, ry }) => ({ p: at(p, 0), ry }))
export const raArches = (): Mod[] => kaSpans().map(([a, b]) => ({ p: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), s: [Math.hypot(b[0] - a[0], b[1] - a[1]) / RA.bay, 1, 1] }))
/** petak plafon: di antara dua baris tiang dan dua nomor sudut yang bertetangga; `lampu` = petak yang berlampu gantung, berselang-seling */
export interface Bay extends Mod { lampu: boolean }
export function raCoffers(): Bay[] {
  const out: Bay[] = []
  KA_ROWS.slice(0, -1).forEach((r0, j) => {
    const r = r0 + 5, step = r0 < 300 ? 2 : 1
    for (let k = -28 + step / 2 + (step === 2 ? 1 : 0); k < 28; k += step) {
      const a = k * KA_U, p = kutub(r, a), s = Math.abs(terhadap(0, ...p).s), w = 2 * r * Math.tan((step * KA_U * Math.PI) / 360)
      if (s < NAVE.col + w / 2 + 0.5 || inVoid(...p, 3.5) || !inKa(...p) || distPoly(...p, KA_EXT) < 5) continue
      // satu petak yang lebih lebar dari 14 m dibagi dua supaya panelnya tetap mendekati persegi
      const n = w > 14 ? 2 : 1
      for (let i = 0; i < n; i++) out.push({ p: at(kutub(r, a, n === 1 ? 0 : (i - 0.5) * (w / 2)), 0), ry: kaRy(a), s: [w / n / RA.bay, 1, 1], lampu: n === 1 && (j + Math.floor(k / step)) % 2 === 0 })
    }
  })
  return out
}
/** plafon lorong kehormatan (lantai atas): dua petak di antara kedua deret tiang tepinya, terbuka di bawah kubah */
export const naveCoffers = (): Mod[] => KA_ROWS.slice(0, -1).map((r) => r + 5).filter((r) => Math.abs(r - KA_DOME.r) > KA_DOME.half + 5)
  .flatMap((r) => [-1, 1].map((q): Mod => ({ p: at(kutub(r, 0, (q * NAVE.col) / 2), 0), ry: kaRy(0), s: [NAVE.col / RA.bay, 1, 1] })))
export const raLamps = (): Mod[] => raCoffers().filter((c) => c.lampu && !nearKaEsc(c.p[0], c.p[2], 2)).map(({ p, ry }) => ({ p: [p[0], KA_Y.ceil, p[2]], ry }))
/** lampu besar lorong kehormatan, tergantung dari plafon lantai atas, dan satu di bawah kubah */
export const naveLamps = (): Mod[] => [...[228, 258, 278, 338, 358].map((r) => ({ r, y: KA_Y.ceil2, s: 1.9 })), { r: KA_DOME.r, y: KA_DOME.y + 4, s: 3.4 }].map(({ r, y, s }): Mod => ({ p: at(kutub(r), y), ry: kaRy(0), s: [s, s, s] }))
/** benda lantai dasar dinaikkan ke lantai atas */
export const upper = (list: Mod[]): Mod[] => list.map(lift)
export const upperLamps = (list: Mod[]): Mod[] => list.map((m) => ({ ...m, p: [m.p[0], KA_Y.ceil2, m.p[2]] }))

/** petak dinding dalam: mukanya (+z) ke dalam gedung */
const inward = (m: Mod): Mod => { const ry = m.ry ?? 0; return inKa(m.p[0] + Math.sin(ry) * 1.5, m.p[2] + Math.cos(ry) * 1.5) ? m : { ...m, ry: ry + Math.PI } }
const nudge = (m: Mod, d: number): Mod => ({ ...m, p: [m.p[0] + Math.sin(m.ry ?? 0) * d, m.p[1], m.p[2] + Math.cos(m.ry ?? 0) * d] })
export const raWalls = (y: number): Mod[] => {
  // di lantai dasar dinding di bawah pintu jembatan ikut tertutup, dan sebaliknya di lantai atas dinding di atas pintu biasa
  const runs = [...KA_WALLS.runs, ...KA_WALLS.gaps.filter(({ o }) => (y ? o.y1 <= y + 0.1 : o.y0 > 1)).map((g) => g.run)]
  return along(runs.filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5), RA.wall, y, y ? S2 : 1).map((m) => nudge(inward(m), 0.25))
}
/** bingkai lengkung tiap pintu biasa dan pintu jembatan */
export const raDoors = (): Mod[] => KA_WALLS.gaps.filter(({ o }) => o.id !== 'gerbang').map(({ o, run: [a, b] }) => ({ p: at(o.p, o.y0), ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }))
/** dinding halaman di atas plafon lantai atas sampai atap kacanya, dua tingkat; dan dinding persegi di bawah kubah */
export const courtWalls = (): Mod[] => COURTS.flatMap((c) => [0, 1].flatMap((t) => ring(courtRect(c), KA_Y.ceil2 + t * RA.layar, 1)))
export const domeWalls = (): Mod[] => ring(domeRect(), KA_Y.ceil2, (KA_DOME.y - KA_Y.ceil2) / RA.layar)
/** petak-petak di sekeliling bukaan persegi, menghadap ke tengahnya */
function ring(p: Pt[], y: number, sy: number): Mod[] {
  const cx = (p[0][0] + p[2][0]) / 2, cz = (p[0][1] + p[2][1]) / 2
  return along(loop(p), RA.wall, y, sy).map((m) => { const ry = m.ry ?? 0; return Math.sin(ry) * (cx - m.p[0]) + Math.cos(ry) * (cz - m.p[2]) > 0 ? m : { ...m, ry: ry + Math.PI } })
}
export const raGlass = (): Mod[] => COURTS.map((c) => ({ p: at(kutub(c.r, c.a), KA_Y.top), ry: kaRy(c.a) }))
export const raDome = (): Mod[] => [{ p: at(kutub(KA_DOME.r), KA_DOME.y), ry: kaRy(0) }]
export const raMedal = (): Mod[] => [{ p: at(kutub(KA_DOME.r), 0.03), ry: kaRy(0) }]
/** kubah luar: tinggi 9 m dan 6 m di atas atap 42 m (peta) */
export const outerDomes = (): Mod[] => [{ p: at(kutub(KA_DOME.r), KA_Y.top), s: [KA_DOME.R, 9, KA_DOME.R] }, ...KA_SMALL.map((c): Mod => ({ p: at(kutub(c.r, c.a), KA_Y.top), s: [8.3, 6, 8.3] }))]

/** pagar lantai atas di sekeliling ruang kosong, sedikit di luar tepi pelat; kedua sisi jembatan berdinding */
export const kaRails = (): [Pt, Pt][] => {
  const out = (p: Pt[], d: number): Pt[] => { const cx = p.reduce((t, q) => t + q[0], 0) / p.length, cz = p.reduce((t, q) => t + q[1], 0) / p.length; return p.map(([x, z]) => { const L = Math.hypot(x - cx, z - cz); return [x + ((x - cx) / L) * d, z + ((z - cz) / L) * d] }) }
  return [...loop(NAVE_HOLE), ...COURTS.flatMap((c) => loop(out(courtRect(c), 0.2)))]
}
/** dinding samping jembatan: petak dinding halaman menghadap ke dalam jembatan */
export const bridgeWalls = (): Mod[] => KA_BRIDGES.flatMap((b) => [-1, 1].flatMap((q) => along([[kutub(b.r0 + 0.3, b.a, q * BRIDGE.half), kutub(b.r1 - 0.3, b.a, q * BRIDGE.half)]], RA.wall, KA_Y.upper, BRIDGE.h / RA.layar)
  .map((m): Mod => { const { s } = terhadap(b.a, m.p[0] + Math.sin(m.ry ?? 0), m.p[2] + Math.cos(m.ry ?? 0)); return Math.abs(s) < BRIDGE.half ? m : { ...m, ry: (m.ry ?? 0) + Math.PI } })))

// ---------- benda padat untuk jalur NPC dan rute ----------
const PAD = { wall: 0.6, col: 1.25, rail: 0.5 } as const
const COL = kaColumns().map((c) => c.p), RAILS = kaRails()
const nearCol = (x: number, z: number) => COL.some((p) => Math.hypot(p[0] - x, p[1] - z) < PAD.col)
const WALL_AT = (level: 0 | 1) => [...KA_WALLS.runs, ...KA_WALLS.gaps.filter(({ o }) => (level ? o.y0 < 1 : o.y0 > 1)).map((g) => g.run)]
const WALLS = [WALL_AT(0), WALL_AT(1)]
/** pilar bingkai pintu */
export const JAMBS = [0, 1].map((level) => KA_WALLS.gaps.filter(({ o }) => o.id !== 'gerbang' && (level ? o.y0 > 1 : o.y0 < 1)).flatMap(({ o, run: [a, b] }) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return [-1, 1].map((q): Pt => [o.p[0] + u[0] * q * 4.4, o.p[1] + u[1] * q * 4.4]) }))
/** alasan titik di lantai dasar (0) atau lantai atas (1) perluasan tidak boleh ditempati, atau null */
export function kaBlocked(x: number, z: number, level: 0 | 1): string | null {
  const inside = inKa(x, z), bridge = level === 1 && inBridge(x, z)
  if (level && !inside && !bridge) return 'tidak ada lantai'
  if (WALLS[level].some(([a, b]) => distSeg(x, z, a, b) < PAD.wall)) return 'dinding perluasan utara'
  if (JAMBS[level].some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.2)) return 'pilar pintu'
  if (bridge && !inside) { const b = KA_BRIDGES.find((q) => Math.abs(terhadap(q.a, x, z).s) < BRIDGE.half + 0.1)!; return Math.abs(terhadap(b.a, x, z).s) > BRIDGE.half - 0.6 ? 'dinding jembatan' : null }
  if (!inside) return null
  if (nearCol(x, z)) return 'tiang'
  if (level) {
    if (inVoid(x, z)) return 'ruang kosong'
    if (inHole(x, z)) return 'lubang eskalator'
    if (RAILS.some(([a, b]) => distSeg(x, z, a, b) < PAD.rail)) return 'pagar'
  } else if (nearKaEsc(x, z, 0.4, 0)) return 'eskalator'
  return null
}

// ---------- luar ----------
const TIER = HH.ka / 3
/** petak fasad luar, tanpa petak yang tertembus pintu atau jembatan */
const outside = () => facade(loop(KA_EXT), KA_EXT, HH.ka, 3).filter(({ p: [x, y, z] }) => !KA_WALLS.gaps.some(({ o }) => o.y0 < y + TIER - 0.5 && o.y1 > y + 0.5 && Math.hypot(o.p[0] - x, o.p[1] - z) < o.half + FASAD_W / 2))
/** lantai bawah bermarmer abu-abu, dua lantai di atasnya krem berjendela hijau */
export const extFacade = () => outside().filter((m) => m.p[1] === 0)
export const extUpper = () => outside().filter((m) => m.p[1] > 0)
export const extCrest = () => along(loop(KA_EXT), FASAD_W, HH.ka, 1, KA_EXT)
/** atap kaca kedua belas halaman dari jauh: modul sederhana di masjid.glb (26 × 14 m), diganti `ra_kaca` begitu pemain mendekat */
export const extSkylights = (): Mod[] => raGlass().map((m) => ({ ...m, s: [28 / 26, 0.55, 15.4 / 14] }))
/** gerbang dan kedua pintu yang menghadap pelataran utara */
const UTARA = KA_WALLS.gaps.filter((g) => g.o.id === 'gerbang' || g.o.id[0] === 'u').map((g) => g.run)
/** dari pelataran utara, isi gedung hanya terlihat lewat bukaan-bukaan itu */
export const lewatGerbang = (x: number, z: number, p: Pt, pad = 1) => UTARA.some((run) => lewatBukaan(x, z, p, pad, run))

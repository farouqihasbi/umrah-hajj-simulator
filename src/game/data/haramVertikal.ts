import { ESC, ESC_BLOCKS, MAKKAH_RIDES, MID_ESC, ROOF2_ESC, escA, escTop, innerRails } from '../config/haramEscalators'
import { FAHD_ESC, MEZ_Y, bordesBelok, bordesLuar, mezanin } from '../config/fahd'
import { RING_ROOF, fromFahd, inPoly, type Pt } from '../config/haram'
import { FAHD_RISES, INCLINES, TURUN_BASEMEN, bertembok, jembatan, UPPER_H, holeOf, holeRails, slabY, type Incline } from '../config/haramStairs'
import { ANNEX, ANNEXES, ANNEX_DECK, MASAA_UP, annexRails, annexTop } from '../config/masaaUpper'
import { PAGAR_15, TANGGA_15 } from '../config/pintuMasaa'
import { fromMasaa } from '../config/world'
import { BORDES_G1 } from '../config/tanggaGerbang1'
import { LIFTS } from '../logic/haramLift'
import { kaRails } from './perluasan'
import type { Mod } from '../render/haram/modules'

/**
 * Penataan modul NURBS lift, tangga dan eskalator Masjidil Haram (render/haram/vertikalModules.ts), semuanya dalam koordinat dunia.
 * Lajur eskalator diambil dari `MAKKAH_RIDES`, jadi yang terlihat selalu sama dengan yang membawa pemain. Tabrakannya tetap di komponen masing-masing.
 */
/** ukuran modul (tools/rhino/interior.json): anak tangga dan ruas badan eskalator, anak tangga marmer, dan petak dinding lift */
export const VT = { rise: 0.245, tread: 0.245 / Math.tan(Math.PI / 6), body: 0.98, half: 0.9, step: [3.2, 4.9 / 26, 11.7 / 26] as const, panel: 3.25, shaft: 1.5 } as const
/** pijakan eskalator sedikit di atas lantai supaya tidak sebidang dengannya */
export const ESC_LIFT = 0.012

export interface Lane { foot: Pt; top: Pt; y0: number; y1: number; up: boolean; /** skala lebar */ w: number }
export const escLanes = (): Lane[] => MAKKAH_RIDES.map((r) => {
  const up = r.to[1] > r.from[1], [lo, hi] = up ? [r.from, r.to] : [r.to, r.from]
  return { foot: [lo[0], lo[2]], top: [hi[0], hi[2]], y0: lo[1], y1: hi[1], up, w: 'annex' in r ? ANNEX.half / VT.half : 'group' in r ? FAHD_ESC.half / VT.half : 1 }
})
/** anak tangga, badan, dan kedua ujung satu lajur. Anak tangga ke-0 (satu di bawah kaki) muncul dari pelat sisir saat bergerak */
export function laneMods(l: Lane) {
  const run = Math.hypot(l.top[0] - l.foot[0], l.top[1] - l.foot[1]), h = l.y1 - l.y0, ry = Math.atan2(l.top[0] - l.foot[0], l.top[1] - l.foot[1])
  const at = (t: number, dy = 0): [number, number, number] => [l.foot[0] + (l.top[0] - l.foot[0]) * t, l.y0 + h * t + dy, l.foot[1] + (l.top[1] - l.foot[1]) * t]
  const n = Math.round(h / VT.rise), m = Math.round(h / VT.body), sb: Mod['s'] = [l.w, h / m / VT.body, run / m / (VT.tread * 4)]
  return {
    steps: Array.from({ length: n + 1 }, (_, i): Mod => ({ p: at((i - 1) / n, ESC_LIFT), ry, s: [l.w, h / n / VT.rise, run / n / VT.tread] })),
    body: Array.from({ length: m }, (_, i): Mod => ({ p: at(i / m), ry, s: sb })),
    foot: { p: at(0), ry, s: [l.w, 1, 1] } as Mod, top: { p: at(1), ry, s: [l.w, 1, 1] } as Mod,
  }
}

export interface Flight { bottom: Pt; top: Pt; h0: number; h1: number; width: number; steps: boolean; /** bertembok batu (render/haram/pagarBatu.ts), bukan berpagar kuningan */ batu?: boolean; /** dinding tepinya digambar sendiri (render/haram/JembatanAjyad.tsx) */ polos?: boolean; /** di antara dua dinding: pegangan tangan di dinding (`relingBasemen`), bukan pagar */ reling?: boolean }
/** semua bidang miring yang dipijak: tangga dan ramp di bangunan utama, tangga Marwah, dan tangga luar Pintu 15 Mas'a */
export const flights = (): Flight[] => [
  ...INCLINES.filter((i) => i.kind !== 'eskalator').map((i): Flight => ({ bottom: i.bottom, top: i.top, h0: i.h0, h1: i.h1, width: i.width, steps: i.kind === 'tangga', batu: bertembok(i), polos: jembatan(i), reling: i.slab === 'basemen' })),
  ...ANNEXES.filter((k) => k.kind === 'tangga').map((k): Flight => ({ bottom: fromMasaa(ANNEX.mid, k.foot), top: fromMasaa(ANNEX.mid, annexTop(k)), h0: 0, h1: MASAA_UP.y, width: ANNEX_DECK - 0.4, steps: true })),
  TANGGA_15,
]
/** anak tangga satu ruas; permukaan rata-ratanya berimpit dengan bidang tabrakan yang miring */
export function flightSteps(f: Flight): Mod[] {
  const h = f.h1 - f.h0, run = Math.hypot(f.top[0] - f.bottom[0], f.top[1] - f.bottom[1]), n = Math.round(h / VT.step[1]), ry = Math.atan2(f.top[0] - f.bottom[0], f.top[1] - f.bottom[1])
  return Array.from({ length: n }, (_, i): Mod => ({ p: [f.bottom[0] + ((f.top[0] - f.bottom[0]) * i) / n, f.h0 + ((i + 0.5) * h) / n, f.bottom[1] + ((f.top[1] - f.bottom[1]) * i) / n], ry, s: [f.width / VT.step[0], h / n / VT.step[1], run / n / VT.step[2]] }))
}

export interface Rail { a: Pt; b: Pt; ya: number; yb: number }
/** kedua pagar di sisi sebuah ruas */
const sisiRuas = (f: Flight): Rail[] => {
  const run = Math.hypot(f.top[0] - f.bottom[0], f.top[1] - f.bottom[1]), nx = -(f.top[1] - f.bottom[1]) / run, nz = (f.top[0] - f.bottom[0]) / run, e = f.width / 2 + 0.1
  return [-1, 1].map((s) => ({ a: [f.bottom[0] + nx * s * e, f.bottom[1] + nz * s * e], b: [f.top[0] + nx * s * e, f.top[1] + nz * s * e], ya: f.h0, yb: f.h1 }))
}
/** tembok batu tangga luar Pintu 78 dan 80: sisi kedua ruasnya, bordes belok, dan bordes atas */
export const tembokLuar = (): Rail[] => [...INCLINES.filter((i) => i.id.startsWith('luar')).flatMap((i) => sisiRuas({ ...i, steps: true })), ...([1, -1] as const).flatMap((s) => { const k = bordesBelok(s), y = (h: number) => ([a, b]: [Pt, Pt]): Rail => ({ a, b, ya: h, yb: h }); return [...k.rails.map(y(k.h)), ...bordesLuar(s).rails.map(y(MEZ_Y))] })]
/** tembok batu tangga kiri Gerbang 1 */
export const tembokG1 = (): Rail[] => [...INCLINES.filter((i) => i.id.startsWith('g1')).flatMap((i) => sisiRuas({ ...i, steps: true })), ...BORDES_G1.flatMap((k) => k.rails.map(([a, b]): Rail => ({ a, b, ya: k.h, yb: k.h })))]
/** tembok batu di tiga sisi kedua lubang tangga basemen di pelataran; sisi puncak tangganya terbuka. */
export const tembokBasemen = (): Rail[] => TURUN_BASEMEN.flatMap((i) => holeRails(i).map(([a, b]): Rail => ({ a, b, ya: 0, yb: 0 })))
/** garis pegangan tangan di kedua dinding ruang tangga itu, setinggi permukaan tangganya; `masuk`: jaraknya dari dinding (ruangTangga di config/basemenFahd.ts selebar 0,15 m di luar tangga) */
export const RELING = { h: 0.9, masuk: 0.12 } as const
export function relingBasemen(s: 1 | -1): Rail[] {
  const i = TURUN_BASEMEN[s > 0 ? 0 : 1], run = Math.hypot(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1]), nx = -(i.top[1] - i.bottom[1]) / run, nz = (i.top[0] - i.bottom[0]) / run, e = i.width / 2 + 0.15 - RELING.masuk
  // arah a → b dibalik di satu sisi, supaya dindingnya selalu di sebelah yang sama (render/haram/pagarBatu.ts `reling`)
  return [-1, 1].map((k): Rail => { const kaki: Pt = [i.bottom[0] + nx * k * e, i.bottom[1] + nz * k * e], puncak: Pt = [i.top[0] + nx * k * e, i.top[1] + nz * k * e]; return k > 0 ? { a: puncak, b: kaki, ya: i.h1, yb: i.h0 } : { a: kaki, b: puncak, ya: i.h0, yb: i.h1 } })
}
/** jalan turun ke Mataf yang lubangnya di lorong di bawah teras: pagarnya batu putih berpanel gelap (render/haram/lorongMatafGeo.ts), bukan kuningan */
export const diLorong = (i: Pick<Incline, 'id' | 'slab'>) => i.slab === 'dasar' && holeOf(INCLINES.find((k) => k.id === i.id)!).some(([x, z]) => inPoly(x, z, RING_ROOF))
export const pagarLorong = (): [Pt, Pt][] => INCLINES.filter(diLorong).flatMap(holeRails)
/** semua pagar kuningan: sisi tiap bidang miring, bordes, sekeliling lubang pelat, bukaan eskalator, galeri, dan bordes bangunan naik Mas'a */
export function rails(): Rail[] {
  const out: Rail[] = [], flat = (y: number) => ([a, b]: [Pt, Pt]) => { out.push({ a, b, ya: y, yb: y }) }
  for (const f of flights()) if (!f.batu && !f.polos && !f.reling) out.push(...sisiRuas(f))
  for (const s of [1, -1] as const) for (const { mid } of FAHD_RISES) mezanin(s).rails.forEach(flat(mid))
  for (const i of INCLINES) if (i.slab && i.slab !== 'basemen' && !diLorong(i)) holeRails(i).forEach(flat(slabY(i)))
  for (const g of [...MID_ESC, ...ROOF2_ESC]) innerRails(g).forEach(flat(g.y1))
  for (const k of ESC_BLOCKS) flat(UPPER_H)([fromFahd(escA(k, ESC.gallery + 0.1), ESC.axis - ESC.door - 0.4), fromFahd(escA(k, ESC.gallery + 0.1), escTop(k))])
  kaRails().forEach(flat(UPPER_H))
  for (const k of ANNEXES) annexRails().forEach(([p, q]) => flat(MASAA_UP.y)([fromMasaa(p, annexTop(k)), fromMasaa(q, annexTop(k))]))
  for (const [p, q] of PAGAR_15) flat(MEZ_Y)([fromMasaa(...p), fromMasaa(...q)])
  return out
}
/** ruas pagar sepanjang kira-kira 1 m, dimiringkan mengikuti kedua ujungnya */
export function railMods(r: Rail): Mod[] {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), n = Math.max(1, Math.round(len)), ry = Math.atan2(r.b[0] - r.a[0], r.b[1] - r.a[1]), k = (r.yb - r.ya) / len
  return Array.from({ length: n }, (_, i): Mod => { const t = (i + 0.5) / n; return { p: [r.a[0] + (r.b[0] - r.a[0]) * t, r.ya + (r.yb - r.ya) * t, r.a[1] + (r.b[1] - r.a[1]) * t], ry, s: [1, 1, len / n], k } })
}
/** tiang di tiap ujung pagar; ujung yang berimpit cukup satu tiang */
export function postMods(list: Rail[]): Mod[] {
  const out: Mod[] = []
  for (const r of list) for (const [q, y] of [[r.a, r.ya], [r.b, r.yb]] as [Pt, number][]) if (!out.some((m) => Math.hypot(m.p[0] - q[0], m.p[1] - y, m.p[2] - q[1]) < 0.3)) out.push({ p: [q[0], y, q[1]], ry: Math.atan2(r.b[0] - r.a[0], r.b[1] - r.a[1]) })
  return out
}

/** poros semua lift: muka pintu di tiap lantai, petak dinding di keempat sisi, dan mahkota */
export function liftMods(): { portal: Mod[]; wall: Mod[]; crown: Mod[] } {
  const portal: Mod[] = [], wall: Mod[] = [], crown: Mod[] = [], P = VT.panel
  for (const l of LIFTS) {
    const front = Math.atan2(l.door[0], l.door[1]), H = l.ys[l.ys.length - 1] + P
    const face = (turn: number, y: number, sy: number): Mod => ({ p: [l.at[0] + Math.sin(front + turn) * VT.shaft, y, l.at[1] + Math.cos(front + turn) * VT.shaft], ry: front + turn, s: [1, sy, 1] })
    const fill = (turn: number, y0: number, y1: number) => { const n = Math.round((y1 - y0) / P); for (let i = 0; i < n; i++) wall.push(face(turn, y0 + ((y1 - y0) * i) / n, (y1 - y0) / n / P)) }
    l.ys.forEach((y, i) => { portal.push(face(0, y, 1)); if (i) fill(0, l.ys[i - 1] + P, y) })
    for (const turn of [Math.PI / 2, Math.PI, -Math.PI / 2]) fill(turn, l.ys[0], H)
    crown.push({ p: [l.at[0], H, l.at[1]], ry: front })
  }
  return { portal, wall, crown }
}

import { GATES, GATE_HALF, HH, KA_EXT, MAIN_OUTER, distSeg, inPoly, type Gate, type Pt } from './haram'
import { UPPER_H } from './fahd'
import { KA_GATE } from './perluasan'
import { MASAA, MASAA_ANGLE, fromMasaa, toMasaa } from './world'

/**
 * Ukuran portal tiap gerbang (meter), dalam sumbu lokal gerbang: x sepanjang dinding, y ke atas, +z ke LUAR bangunan.
 * Bentuknya modul di fasad_haram.glb (tools/blender/build_fasad_haram.py) yang memakai angka yang sama. Letak dari OpenStreetMap; ukuran dan hiasan adalah pendekatan, BUKAN replika resmi.
 */
export interface GateSpec {
  /** setengah lebar bukaan */ half: number
  /** lebar tiap pilar di kiri dan kanan bukaan */ pier: number
  /** tinggi portal */ h: number
  /** tonjolan ke luar dan ke dalam dari garis dinding */ front: number; back: number
  /** tinggi bebas bukaan (puncak lengkung) dan tinggi awal lengkung */ clear: number; spring: number
  /** tinggi lantai tempat gerbang berdiri (kosong = lantai dasar); `h`, `clear` dan `spring` dihitung dari sini */ y?: number
  /** portal tiga lengkung dari modul `fs_gerbang` (ukurannya `GERBANG_TIGA`) */ tiga?: boolean
  /** bisa dilewati? false = pintu tertutup karena zona di belakangnya belum dibuka (data/haramAccess.ts) */ open: boolean
}
/**
 * Portal tiga lengkung (tools/blender/build_fasad_haram.py `GERBANG`): `tiang` jarak tiang luar dari sumbu tengah (tiang lain di 3×), `tiangZ` dan `alas` letak dan setengah lebar alasnya;
 * dinding dalam bertiga pintu di `dindingZ` setebal `tebal`, tiap pintu setengah lebar `pintu` dan setinggi `pintuH`; `kaki` dan `puncak` lengkungnya. Dari foto; UKURANNYA PERKIRAAN.
 */
export const GERBANG_TIGA = { h: 30, tiang: 2.35, tiangZ: 2.4, alas: 0.5, pintu: 1.85, pintuH: 5.2, dindingZ: -2.2, tebal: 0.6, kaki: 10.9, puncak: 12.8 } as const
/**
 * Muka Gerbang Raja Abdullah (modul `ka_gerbang`, `KG` di skrip yang sama): tiga petak selebar `petak`, empat tiang di `tiang` dan `tiangZ` beralas setengah lebar `alas`, lengkung dari `kaki` sampai `puncak`;
 * pintunya `KA_GATE`. Susunannya dari docs/RISET-FASAD.md; UKURANNYA PERKIRAAN, kecuali pintunya.
 */
export const GERBANG_ABDULLAH = { h: 44, petak: 8, tiang: [4, 12], tiangZ: 4.2, alas: 0.8, dindingZ: 0.6, kaki: 15, puncak: 20.2 } as const
const MAIN: GateSpec = { half: 7, pier: 5, h: GERBANG_TIGA.h, front: 3, back: 3, clear: GERBANG_TIGA.puncak, spring: GERBANG_TIGA.kaki, tiga: true, open: true }
const pendek = (h: number): GateSpec => ({ ...MAIN, h, clear: (MAIN.clear * h) / MAIN.h, spring: (MAIN.spring * h) / MAIN.h })
const MINOR: GateSpec = pendek(25)
/**
 * Pintu di lantai atas (Bab Ajyad): tiga pintu di dinding yang menerus, tanpa portal menonjol (modul `fs_ajyad`; docs/RISET-FASAD.md). `half` setengah lebar bukaannya, `pier` sisa dinding modulnya di kiri dan
 * kanan, `tiang` letak dan setengah lebar kedua tiang di antara pintu.
 */
export const PINTU_ATAS = { half: 5.7, h: 3.7, tiang: 2, tiangHalf: 0.3, lebar: 14 } as const
const ATAS: GateSpec = { half: PINTU_ATAS.half, pier: PINTU_ATAS.lebar / 2 - PINTU_ATAS.half, front: 0, back: 0.5, y: UPPER_H, h: HH.main - UPPER_H, clear: PINTU_ATAS.h, spring: PINTU_ATAS.h, open: true }
/** gerbang Mas'a: bukaan lengkung yang rata dengan dinding (modul `ms_gerbang`; di foto udara dan satelit 2019 sisi ini lurus tanpa menara gerbang, docs/RISET-FASAD.md) */
const MASAA_GATE: GateSpec = { half: 5, pier: 3.5, h: 30, front: 0.75, back: 0.5, clear: 8.6, spring: 4.4, open: true }

export const GATE_SPECS: Record<string, GateSpec> = {
  abdulaziz: { ...MAIN },
  fahd: { ...MAIN },
  abdullah: { half: KA_GATE.half + 1.5, pier: 6, h: GERBANG_ABDULLAH.h, front: 6, back: 0.3, clear: GERBANG_ABDULLAH.puncak, spring: GERBANG_ABDULLAH.kaki, open: true },
  salam: { ...MASAA_GATE },
}
/** empat gerbang utama */
export const MAIN_GATES = Object.keys(GATE_SPECS)
export const gateSpec = (g: Gate): GateSpec => GATE_SPECS[g.id] ?? (g.on === 'masaa' ? MASAA_GATE : g.major ? MAIN : g.atas ? ATAS : MINOR)

/** letak dan arah portal di dunia: `ry` memutar sumbu lokal sehingga +z lokal menghadap ke luar bangunan */
export interface GateFrame { x: number; z: number; ry: number }
export function gateFrame(g: Gate): GateFrame {
  // gerbang Mas'a berada di dinding timur Mas'a , menghadap keluar (timur, ikut miring)
  if (g.on === 'masaa') { const [x, z] = fromMasaa(MASAA.x1 + 0.5, toMasaa(...g.pos)[1]); return { x, z, ry: Math.PI / 2 + MASAA_ANGLE } }
  const poly = g.on === 'utara' ? KA_EXT : MAIN_OUTER
  let best = 0, bd = Infinity
  poly.forEach((a, i) => { const d = distSeg(g.pos[0], g.pos[1], a, poly[(i + 1) % poly.length]); if (d < bd) { bd = d; best = i } })
  const a = poly[best], b = poly[(best + 1) % poly.length], ry = -Math.atan2(b[1] - a[1], b[0] - a[0])
  const out = outward(ry)
  return { x: g.pos[0], z: g.pos[1], ry: inPoly(g.pos[0] + out[0] * 4, g.pos[1] + out[1] * 4, poly) ? ry + Math.PI : ry }
}
/** arah +z lokal di dunia untuk putaran `ry` */
export const outward = (ry: number): Pt => [Math.sin(ry), Math.cos(ry)]
/** titik lokal gerbang (x sepanjang dinding, z ke luar) → titik dunia */
export function gatePoint(f: GateFrame, lx: number, lz: number): Pt {
  return [f.x + lx * Math.cos(f.ry) + lz * Math.sin(f.ry), f.z - lx * Math.sin(f.ry) + lz * Math.cos(f.ry)]
}
export const gateById = (id: string) => GATES.find((g) => g.id === id)!
/** keempat tiang Gerbang Raja Abdullah; pilar pengapit dan tiang pintunya ada di Gates.tsx dan Perluasan.tsx */
export const tiangAbdullah = (): [number, number, number, number][] => GERBANG_ABDULLAH.tiang.flatMap((x) => [-1, 1].map((k): [number, number, number, number] => [k * x, GERBANG_ABDULLAH.tiangZ, GERBANG_ABDULLAH.alas, GERBANG_ABDULLAH.alas]))
/** benda padat di dalam portal tiga lengkung, dalam sumbu lokal gerbang: dua tiang tengah, tiang dinding di antara pintu, dan kedua menara pengapit. [x, z, setengah lebar, setengah dalam] */
export const padatGerbang = (s: GateSpec): [number, number, number, number][] => {
  if (!s.tiga) return s === GATE_SPECS.abdullah ? tiangAbdullah() : []
  const q = GERBANG_TIGA, sela = q.tiang - q.pintu
  return ([-1, 1] as const).flatMap((k): [number, number, number, number][] => [
    [k * q.tiang, q.tiangZ, q.alas, q.alas], [k * q.tiang, q.dindingZ, sela, q.tebal / 2], [k * (s.half - sela / 2), q.dindingZ, sela / 2, q.tebal / 2],
    [k * (s.half + s.pier / 2), (s.front - s.back) / 2, s.pier / 2, (s.front + s.back) / 2],
  ])
}
/**
 * Garis luar lantai dan plafon di atas lantai dasar: digeser ke dalam di serambi tiap gerbang tiga lengkung, sampai punggung dinding dalamnya, supaya pelatnya tidak menjorok ke serambi yang tingginya dua lantai.
 */
export function takikSerambi(poly: Pt[]): Pt[] {
  const gates = GATES.filter((g) => gateSpec(g).tiga).map((g) => ({ f: gateFrame(g), half: gateSpec(g).half }))
  return poly.flatMap((a, i) => {
    const b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = (p: Pt) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len
    const potong = gates.flatMap(({ f, half }) => {
      const d = distSeg(f.x, f.z, a, b), [p, q] = [gatePoint(f, -half, -d), gatePoint(f, half, -d)]
      if (d > 2.5 || distSeg(...p, a, b) > 0.1 || distSeg(...q, a, b) > 0.1) return []
      const dalam = [gatePoint(f, -half, -2.95), gatePoint(f, half, -2.95)]
      return [{ t: Math.min(t(p), t(q)), pts: t(p) < t(q) ? [p, dalam[0], dalam[1], q] : [q, dalam[1], dalam[0], p] }]
    }).sort((x, y) => x.t - y.t)
    return [a, ...potong.flatMap((k) => k.pts)]
  })
}
export const MAIN_TAKIK = takikSerambi(MAIN_OUTER)
/** jarak garis dinding luar di belakang titik gerbang (sumbu z lokalnya negatif) */
export const jarakDinding = (g: Gate) => Math.min(...MAIN_OUTER.map((a, i) => distSeg(...g.pos, a, MAIN_OUTER[(i + 1) % MAIN_OUTER.length])))
/** dinding yang menutup lantai dasar di bawah gerbang lantai atas, di garis dinding luar */
export const dindingBawah = (): [Pt, Pt][] => GATES.filter((g) => g.atas).map((g): [Pt, Pt] => {
  const i = MAIN_OUTER.map((a, k) => distSeg(...g.pos, a, MAIN_OUTER[(k + 1) % MAIN_OUTER.length])).reduce((b, d, k, all) => (d < all[b] ? k : b), 0), a = MAIN_OUTER[i], b = MAIN_OUTER[(i + 1) % MAIN_OUTER.length]
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], t = (g.pos[0] - a[0]) * u[0] + (g.pos[1] - a[1]) * u[1], at = (d: number): Pt => [a[0] + u[0] * (t + d), a[1] + u[1] * (t + d)]
  return [at(-GATE_HALF), at(GATE_HALF)]
})

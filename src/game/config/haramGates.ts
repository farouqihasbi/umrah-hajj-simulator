import { GATES, GATE_HALF, HH, KA_EXT, MAIN_OUTER, distSeg, inPoly, isMasaaSide, wallRuns, type Gate, type Pt } from './haram'
import { UPPER_H } from './fahd'
import { cutRuns, doorRuns } from './haramEscalators'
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
  /** muka tiga lengkung batu kelabu muda di garis dinding (`BATU`, digambar oleh render/haram/SisiLengkung.tsx) */ batu?: boolean
  /** bisa dilewati? false = pintu tertutup karena zona di belakangnya belum dibuka (data/haramAccess.ts) */ open: boolean
}
/**
 * Portal tiga lengkung (tools/blender/build_fasad_haram.py `GERBANG`): `tiang` jarak tiang luar dari sumbu tengah (tiang lain di 3×), `tiangZ` dan `alas` letak dan setengah lebar alasnya;
 * dinding dalam bertiga pintu di `dindingZ` setebal `tebal`, tiap pintu setengah lebar `pintu` dan setinggi `pintuH`; `kaki` dan `puncak` lengkungnya. Dari foto; UKURANNYA PERKIRAAN.
 */
export const GERBANG_TIGA = { h: 30, tiang: 2.35, tiangZ: 2.4, alas: 0.5, pintu: 1.85, pintuH: 5.2, dindingZ: -2.2, tebal: 0.6, kaki: 10.9, puncak: 12.8 } as const
/** daun pintu hijau tiap pintu portal tiga lengkung, terlipat terbuka ke dalam di kedua sisi bukaannya: `panjang` masuk dari muka belakang dinding, `tebal` lipatannya, `kusen` jarak dari tepi bukaan. PERKIRAAN */
export const PINTU_DAUN = { panjang: 0.95, tebal: 0.14, kusen: 0.03, bawah: 0.02, h: 5.05 } as const
/**
 * Muka Gerbang Raja Abdullah (modul `ka_gerbang`, `KG` di skrip yang sama): tiga petak selebar `petak`, empat tiang di `tiang` dan `tiangZ` beralas setengah lebar `alas`, lengkung dari `kaki` sampai `puncak`;
 * pintunya `KA_GATE`. Susunannya dari docs/RISET-FASAD.md; UKURANNYA PERKIRAAN, kecuali pintunya.
 */
export const GERBANG_ABDULLAH = { h: 44, petak: 8, tiang: [4, 12], tiangZ: 4.2, alas: 0.8, dindingZ: 0.6, kaki: 15, puncak: 20.2 } as const
const MAIN: GateSpec = { half: 7, pier: 5, h: GERBANG_TIGA.h, front: 3.5, back: 3, clear: GERBANG_TIGA.puncak, spring: GERBANG_TIGA.kaki, tiga: true, open: true }
/**
 * Muka tiga lengkung batu kelabu muda di sisi melengkung (docs/RISET-FASAD.md, F12): lengkung berjarak `jarak`, menonjol `maju` dari garis dinding; tiap lengkung setengah lebar `jari` di antara `kaki` dan `puncak`,
 * celah di antara pilarnya setengah lebar `jamba`; `tepi` pilar tambahan di kedua ujungnya. Pintu tengah setengah lebar `pintu`; pintu lengkung samping setengah lebar `samping`, bergeser `geser` ke arah tengah.
 * Diukur dari gambar dengan pembanding tinggi dinding 21,5 m: PERKIRAAN.
 */
export const BATU = { jarak: 15.07, tepi: 1.4, maju: 3.2, h: 21.5, jari: 4.75, jamba: 5.25, kaki: 8.6, puncak: 14.9, pintu: 4.5, pintuH: 5.3, samping: 2.1, geser: 2.6 } as const
const MINOR: GateSpec = { half: BATU.pintu, pier: BATU.jarak / 2 - BATU.pintu, h: BATU.h, front: BATU.maju, back: 0, clear: BATU.puncak, spring: BATU.kaki, batu: true, open: true }
/** lengkung yang dibangun di tiap gerbang batu (−1 kiri, 0 tengah, 1 kanan, dilihat dari luar). Lengkung kanan Gerbang Ajyad tidak ada: di tempatnya jembatan pendek masuk ke lantai atas (config/jembatanPendek.ts) */
export const petakBatu = (g: Gate): (-1 | 0 | 1)[] => (g.id === 'ajyad5' ? [-1, 0] : [-1, 0, 1])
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
  const out = outward(ry), r = inPoly(g.pos[0] + out[0] * 4, g.pos[1] + out[1] * 4, poly) ? ry + Math.PI : ry
  if (!gateSpec(g).batu) return { x: g.pos[0], z: g.pos[1], ry: r }
  // muka batunya menempel di garis dinding, sedangkan titik petanya bisa sampai 2 m di luar garis itu
  const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = ((g.pos[0] - a[0]) * (b[0] - a[0]) + (g.pos[1] - a[1]) * (b[1] - a[1])) / L2
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ry: r }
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
/** badan gerbang besar di luar bidang berlengkungnya (`GERBANG` di tools/blender/build_fasad_haram.py): `jalur`..`tepi` jalur belah ketupat bermuka di z = `muka`, lalu pilar batu sampai `half + pier`, lalu badan bawah menara sampai `sayap` */
export const BADAN_GERBANG = { jalur: 7.45, tepi: 8.85, muka: 2.75, sayap: 16.7, mukaSayap: 2.2 } as const
/** benda padat di dalam portal tiga lengkung, dalam sumbu lokal gerbang: dua tiang tengah, tiang dinding di antara pintu, dan kedua menara pengapit. [x, z, setengah lebar, setengah dalam] */
export const padatGerbang = (s: GateSpec): [number, number, number, number][] => {
  if (s.batu) return []
  if (!s.tiga) return s === GATE_SPECS.abdullah ? tiangAbdullah() : []
  const q = GERBANG_TIGA, B = BADAN_GERBANG, luar = s.half + s.pier, sela = q.tiang - q.pintu, dz = PINTU_DAUN.panjang / 2 + 0.06, daun = q.dindingZ - q.tebal / 2 - dz
  return ([-1, 1] as const).flatMap((k): [number, number, number, number][] => [
    [k * q.tiang, q.tiangZ, q.alas, q.alas], [k * q.tiang, q.dindingZ, sela, q.tebal / 2], [k * (s.half - sela / 2), q.dindingZ, sela / 2, q.tebal / 2],
    // daun pintu yang terbuka, di kedua sisi tiang dinding yang sama
    [k * q.tiang, daun, sela + PINTU_DAUN.kusen, dz], [k * (s.half - sela / 2), daun, sela / 2 + PINTU_DAUN.kusen, dz],
    // pilar batu, jalur belah ketupat di sampingnya, dan badan bawah menara
    [(k * (B.tepi + luar)) / 2, (s.front - s.back) / 2, (luar - B.tepi) / 2, (s.front + s.back) / 2], [(k * (B.jalur + B.tepi)) / 2, (B.muka - s.back) / 2, (B.tepi - B.jalur) / 2, (B.muka + s.back) / 2],
    [(k * (luar + B.sayap)) / 2, (B.mukaSayap - 1) / 2, (B.sayap - luar) / 2, (B.mukaSayap + 1) / 2],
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

const gerbangBatu = () => GATES.filter((g) => gateSpec(g).batu)
/** pilar muka batu, dari tanah sampai puncaknya, dalam sumbu lokal gerbang; ketiga lengkungnya terbuka sampai ke pintu di dinding. [x, z, setengah lebar, setengah dalam] */
export const padatBatu = (g: Gate): [number, number, number, number][] => {
  const { jarak, jamba, tepi, maju } = BATU, P = petakBatu(g), kotak = (a: number, b: number): [number, number, number, number] => [(a + b) / 2, maju / 2, (b - a) / 2, maju / 2], x0 = P[0] * jarak - jarak / 2, x1 = P[P.length - 1] * jarak + jarak / 2
  return [kotak(x0 - tepi, P[0] * jarak - jamba), ...P.slice(1).map((i) => kotak((i - 1) * jarak + jamba, i * jarak - jamba)), kotak(P[P.length - 1] * jarak + jamba, x1 + tepi)]
}
/** rentang muka batu di sepanjang dinding: titik tengah dan setengah lebarnya */
export const rentangBatu = (g: Gate): { at: Pt; half: number } => { const P = petakBatu(g), c = ((P[0] + P[P.length - 1]) / 2) * BATU.jarak; return { at: gatePoint(gateFrame(g), c, 0), half: (P.length * BATU.jarak) / 2 + BATU.tepi } }
/** pintu di balik lengkung samping: letak lokalnya di sepanjang dinding */
export const pintuSamping = (g: Gate): number[] => petakBatu(g).filter((i) => i).map((i) => i * (BATU.jarak - BATU.geser))
const PINTU_BATU: { at: Pt; half: number }[] = gerbangBatu().flatMap((g) => { const f = gateFrame(g); return [{ at: gatePoint(f, 0, 0), half: BATU.pintu as number }, ...pintuSamping(g).map((x) => ({ at: gatePoint(f, x, 0), half: BATU.samping as number }))] })
/** dinding di atas ambang pintu gerbang batu */
export const ambangBatu = (): [Pt, Pt][] => PINTU_BATU.flatMap(({ at, half }) => doorRuns([at], half))
/** ruas dinding luar bangunan utama di lantai dasar, terbuka di tiap gerbang; pintu bernomor sayap Raja Fahd dan pintu lantai atas dipotong oleh pemakainya */
export const dindingLuar = (): [Pt, Pt][] => PINTU_BATU.reduce((r, { at, half }) => cutRuns(r, [at], half), wallRuns(MAIN_OUTER, GATES.filter((g) => g.on === 'main' && !gateSpec(g).batu).map((g) => g.pos)).filter((r) => !isMasaaSide(r)))

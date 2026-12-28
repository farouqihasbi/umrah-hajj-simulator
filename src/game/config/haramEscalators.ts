import { FAHD_ESC, FAHD_LIFT, MEZ, MEZ2_Y, MEZ_Y, ROOF_H, levelAt, mezWall, tanggaLuar } from './fahd'
import { FAHD, HH, MAIN_OUTER, distSeg, inPoly, fromFahd, toFahd, type Pt } from './haram'
import { DOWN, FAHD_STAIR, HEADROOM, KA_INCLINES, SLAB_T, UPPER_H, holesIn, type Incline } from './haramStairs'
import type { Ride } from './mall'
import { KA_BRIDGES } from './perluasan'
import { MASAA_RIDES } from './masaaUpper'
import { SYUB } from './rampSyubaikah'
import { PENDEK } from './jembatanPendek'

/**
 * Dua bangunan eskalator Perluasan Raja Fahd.
 *  - Kantor Berita Saudi (SPA 819824): "dibangun satu bangunan eskalator di utara dan satu lagi di sisi selatan, serta dua eskalator di dalam".
 *  - Peta (OpenStreetMap lewat Overture Maps 2026-12-16.0): blok selatan bagian bangunan bernama "سلالم كهربائية" (tangga listrik), 307 m²,
 *    tinggi 25 m, tiga lantai; blok utara tampak sebagai tonjolan garis luar sayap. Keduanya berdiri 6 sampai 7 m di luar dinding ujung
 *    sayap dan tersambung lewat leher selebar ±6,5 m di garis deret tiga kubah.
 * Ukuran di sini dalam kerangka sayap (config/haram.ts `FAHD`): `a` sepanjang fasad, `b` ke arah Ka'bah.
 * Tapak blok dan letak lehernya dari peta (leher dibulatkan ke sumbu deret kubah, selisih sekitar 2,3 m). SUSUNAN DI DALAMNYA PERKIRAAN:
 * empat lajur eskalator lurus (dua naik, dua turun) dari lantai dasar ke lantai atas, galeri di lantai atas menuju jembatan. Aslinya
 * tiga lantai (sampai atap); di permainan hanya sampai lantai atas.
 */
export interface EscBlock {
  id: 'selatan' | 'utara'
  name: string
  /** +1 blok di ujung selatan (a positif), −1 di ujung utara */
  side: 1 | -1
  /** muka dalam blok (yang menghadap sayap) dan lebarnya ke arah luar */
  a0: number
  width: number
  /** ujung depan (ke arah pelataran) dan ujung belakang */
  b0: number
  b1: number
  /** dinding ujung sayap di garis leher */
  wall: number
  /** sumber tapak */
  source: string
}
export const ESC_BLOCKS: EscBlock[] = [
  { id: 'selatan', name: 'Bangunan eskalator selatan', side: 1, a0: 105.8, width: 13.3, b0: 72.7, b1: 97.3, wall: 98.5, source: 'OSM: bagian bangunan "سلالم كهربائية", 307 m²' },
  { id: 'utara', name: 'Bangunan eskalator utara', side: -1, a0: -100.5, width: 12.25, b0: 75.5, b1: 99.8, wall: -94.7, source: 'OSM: tonjolan garis luar sayap Raja Fahd' },
]
/**
 * Ukuran bersama kedua blok. `axis`: garis tengah leher dan pintu (sumbu deret tiga kubah, tepat di tengah antara dua deret tiang lantai
 * atas); `door`: setengah lebar pintu, `doorH` tingginya; `run`: panjang datar eskalator (kemiringan 30°, kemiringan baku eskalator);
 * `gallery`: lebar galeri lantai atas di sisi dalam; `lanes`: jarak sumbu tiap lajur dari muka dalam blok (dua naik, lalu dua turun);
 * `lane`: lebar lajur; `h`: tinggi blok dari peta (atap bangunan utama 21 m ditambah rumah tangga atap).
 */
export const ESC = {
  axis: FAHD.domes[0][1], door: 2, doorH: 4.6, h: 25, wallT: 0.3,
  run: UPPER_H / Math.tan(Math.PI / 6), land: 3.7, gallery: 4.3, lanes: [5.5, 7.3, 9.3, 11.1] as const, up: 2, lane: 1.5, seconds: 9,
} as const

/** koordinat `a` pada jarak `d` dari muka dalam blok (ke arah luar) */
export const escA = (k: EscBlock, d: number) => k.a0 + k.side * d
/** kaki dan puncak eskalator sepanjang `b`: puncaknya berakhir di bordes belakang */
export const escFoot = (k: EscBlock) => k.b1 - ESC.wallT - ESC.land - ESC.run
export const escTop = (k: EscBlock) => k.b1 - ESC.wallT - ESC.land
/** empat sudut tapak blok di dunia, berurutan */
export const escFootprint = (k: EscBlock): Pt[] => [fromFahd(k.a0, k.b0), fromFahd(escA(k, k.width), k.b0), fromFahd(escA(k, k.width), k.b1), fromFahd(k.a0, k.b1)]
/** empat sudut leher (jembatan lantai atas) dari dinding sayap ke muka dalam blok */
export const escNeck = (k: EscBlock): Pt[] => [fromFahd(k.wall, ESC.axis - ESC.door - 0.4), fromFahd(k.a0, ESC.axis - ESC.door - 0.4), fromFahd(k.a0, ESC.axis + ESC.door + 0.4), fromFahd(k.wall, ESC.axis + ESC.door + 0.4)]

/** titik di garis luar `poly` yang paling dekat dengan `p` */
function onOutline(p: Pt, poly: Pt[]): Pt {
  let best: Pt = poly[0], bd = Infinity
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2))
    const q: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (d < bd) { bd = d; best = q }
  })
  return best
}
/** pintu lantai atas di ujung ramp Syubaikah (config/rampSyubaikah.ts) */
export const SYUB_DOOR: Pt = onOutline(fromFahd(SYUB.dindingA, SYUB.b), MAIN_OUTER)
/** pintu lantai atas di ujung jembatan pendek jalur Ajyad (config/jembatanPendek.ts) */
export const PENDEK_DOOR: Pt = onOutline(PENDEK.at, MAIN_OUTER)
/** pintu lantai atas di dinding bangunan utama: di kedua ujung sayap tempat jembatan blok eskalator masuk, di ujung ramp Syubaikah dan jembatan pendek jalur Ajyad, dan di ujung tiga jembatan ke Perluasan Raja Abdullah */
/** pintu mezanin (Pintu 80 di selatan, 78 di utara) di dinding sayap */
export const MEZ_DOORS: Pt[] = ([1, -1] as const).map((s) => onOutline(fromFahd(s * MEZ.pintu, 6.3), MAIN_OUTER))
export const ESC_DOORS: Pt[] = ESC_BLOCKS.map((k) => onOutline(fromFahd(k.wall, ESC.axis), MAIN_OUTER)).concat(KA_BRIDGES.map((b) => b.main), [SYUB_DOOR, PENDEK_DOOR])

/** ruas dinding dipotong selebar `half` di kiri-kanan tiap titik bukaan yang menempel padanya */
export function cutRuns(runs: [Pt, Pt][], openings: Pt[], half: number): [Pt, Pt][] {
  const out: [Pt, Pt][] = []
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len
    const cuts = openings.filter((o) => distSeg(o[0], o[1], a, b) < 0.5).map((o) => (o[0] - a[0]) * ux + (o[1] - a[1]) * uz).sort((p, q) => p - q)
    let s = 0
    for (const c of cuts) { if (c - half > s + 0.5) out.push([[a[0] + ux * s, a[1] + uz * s], [a[0] + ux * (c - half), a[1] + uz * (c - half)]]); s = Math.max(s, c + half) }
    if (len > s + 0.5) out.push([[a[0] + ux * s, a[1] + uz * s], b])
  }
  return out
}

const Y0 = 0.05, Y1 = UPPER_H + 0.05
/** area pijakan: kotak searah mata angin di sekitar titik `p` */
const pad = ([x, z]: Pt, r = 0.8): [number, number, number, number] => [x - r, x + r, z - r, z + r]
/**
 * Eskalator kedua blok: dua lajur naik dan dua lajur turun per blok. Lintasannya berimpit dengan bidang miring eskalator (dari kaki ke
 * puncak), dan area pijakannya setengah meter sebelum ujung tempat pemain naik.
 */
export const ESC_RIDES: (Ride & { block: EscBlock['id']; lane: number })[] = ESC_BLOCKS.flatMap((k) => ESC.lanes.map((d, lane) => {
  const a = escA(k, d), foot = escFoot(k), top = escTop(k), up = lane < ESC.up
  const lo = fromFahd(a, foot), hi = fromFahd(a, top)
  return up
    ? { zone: 'makkah', level: 0, on: pad(fromFahd(a, foot - 0.5)), from: [lo[0], Y0, lo[1]] as [number, number, number], to: [hi[0], Y1, hi[1]] as [number, number, number], seconds: ESC.seconds, block: k.id, lane }
    : { zone: 'makkah', level: 1, on: pad(fromFahd(a, top + 0.5)), from: [hi[0], Y1, hi[1]] as [number, number, number], to: [lo[0], Y0, lo[1]] as [number, number, number], seconds: ESC.seconds, block: k.id, lane }
}))

// ---------- eskalator dalam di kedua sisi Gerbang Raja Fahd ----------
/**
 * Eskalator dalam di kedua sisi Gerbang Raja Fahd (sumber, letak dan ukurannya di config/fahd.ts `FAHD_ESC`). Tiap ruas naik setengah lantai dan berisi sepasang lajur; orang berjalan di
 * kanan, jadi lajur naik selalu di kanan arah naik. Ruas pertama naik KE ARAH gerbang (`dir` −1) sampai mezanin, ruas kedua berbalik (`dir` +1) dan muncul lewat lubang di pelat (bukaan
 * berpagar di tiga sisi). Pasangan yang sama bertumpuk dari lantai atas ke atap.
 */
type Sisi = 'selatan' | 'utara'
export interface InnerEsc { id: Sisi | `${Sisi}${'2' | '_atap' | '_atap2'}`; name: string; side: 1 | -1; dir: 1 | -1; /** sumbu ruas */ b: number; /** tinggi pijakan bawah dan pijakan atasnya */ y0: number; y1: number }
const ruas = (akhir: '' | '2' | '_atap' | '_atap2', dir: 1 | -1, y0: number, y1: number, ke: string): InnerEsc[] => ([['selatan', 1], ['utara', -1]] as const).map(([s, side]) => ({ id: `${s}${akhir}`, name: `Eskalator ${ke} (sisi ${s})`, side, dir, b: FAHD_ESC.b[side][dir < 0 ? 0 : 1], y0, y1 }))
/** lantai dasar → mezanin */
export const INNER_ESC = ruas('', -1, 0, MEZ_Y, 'dalam Gerbang Raja Fahd')
/** mezanin → lantai atas */
export const MID_ESC = ruas('2', 1, MEZ_Y, UPPER_H, 'mezanin ke lantai atas')
/** lantai atas → mezanin atas, lalu mezanin atas → atap */
export const ROOF_ESC = ruas('_atap', -1, UPPER_H, MEZ2_Y, 'ke atap')
export const ROOF2_ESC = ruas('_atap2', 1, MEZ2_Y, ROOF_H, 'mezanin atas ke atap')
export const ALL_ESC = [...INNER_ESC, ...MID_ESC, ...ROOF_ESC, ...ROOF2_ESC]
export const innerEsc = (id: InnerEsc['id']) => ALL_ESC.find((g) => g.id === id)!
/** kaki (atau puncak) semua ruas di luar mezanin: jarak dari sumbu gerbang */
export const INNER_FOOT = FAHD_ESC.edge + FAHD_ESC.run
export const innerFoot = (g: InnerEsc) => (g.dir < 0 ? INNER_FOOT : FAHD_ESC.edge)
export const innerTop = (g: InnerEsc) => (g.dir < 0 ? FAHD_ESC.edge : INNER_FOOT)
/** koordinat `b` sumbu lajur naik atau lajur turun sebuah ruas */
export const innerLane = (g: InnerEsc, up: boolean) => g.b + (up ? -1 : 1) * g.side * g.dir * FAHD_ESC.half
/** titik dunia di sebuah ruas: `u` = jarak dari sumbu gerbang, `b` = koordinat sayap */
export const innerAt = (g: InnerEsc, u: number, b: number): Pt => fromFahd(g.side * u, b)
/** setengah lebar pijakan: cukup untuk selebar lajur, tetapi orang yang berbelok 1,4 m di depannya tidak ikut terbawa */
const PIJAK = 0.6
type InnerRide = Ride & { group: InnerEsc['id']; up: boolean }
const innerRides = (g: InnerEsc): InnerRide[] => [true, false].map((up) => {
  const b = innerLane(g, up), f = innerFoot(g), t = innerTop(g), lo = innerAt(g, f, b), hi = innerAt(g, t, b), seconds = FAHD_ESC.seconds
  const a: [number, number, number] = [lo[0], g.y0 + 0.05, lo[1]], z: [number, number, number] = [hi[0], g.y1 + 0.05, hi[1]]
  return up
    ? { zone: 'makkah', level: levelAt(g.y0), on: pad(innerAt(g, f - g.dir * 0.5, b), PIJAK), from: a, to: z, seconds, group: g.id, up }
    : { zone: 'makkah', level: levelAt(g.y1), on: pad(innerAt(g, t + g.dir * 0.5, b), PIJAK), from: z, to: a, seconds, group: g.id, up }
})
export const INNER_RIDES = [...INNER_ESC, ...MID_ESC].flatMap(innerRides)
export const ROOF_RIDES = [...ROOF_ESC, ...ROOF2_ESC].flatMap(innerRides)
/**
 * Bukaan di pelat tempat ruas kedua muncul: selebar kedua lajur ditambah 0,3 m di tiap sisi, mulai dari titik tempat tinggi bebas di bawah pelat kurang dari HEADROOM
 * sampai puncak eskalator. `half`: setengah lebarnya; `u0`, `u1`: ujung bawah dan puncak.
 */
export const INNER_WELL = { half: FAHD_ESC.half + FAHD_ESC.lane / 2 + 0.3, u0: FAHD_ESC.edge + (FAHD_ESC.run * (FAHD_ESC.rise - SLAB_T - HEADROOM)) / FAHD_ESC.rise - 0.5, u1: INNER_FOOT }
const wellRect = (g: InnerEsc, padB: number, u0: number, u1: number): Pt[] => {
  const c = g.b, h = INNER_WELL.half + padB
  return [innerAt(g, u0, c - h), innerAt(g, u0, c + h), innerAt(g, u1, c + h), innerAt(g, u1, c - h)]
}
/** empat sudut bukaan sebuah kelompok di dunia */
export const innerWell = (g: InnerEsc): Pt[] => wellRect(g, 0, INNER_WELL.u0, INNER_WELL.u1)
/** poros lift Gerbang Raja Fahd: setengah sisi luarnya, dan bukaannya di pelat lantai atas (sampai muka dalam dinding porosnya) */
const SHAFT = 1.4, shaftRect = (h: number): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => fromFahd(FAHD_LIFT.a + u * h, FAHD_LIFT.b + v * h))
/** bukaan pelat lantai 2 di Gerbang Raja Fahd selain tangga: kedua kelompok eskalator dan poros lift */
export const innerWells = (): Pt[][] => [...MID_ESC.map(innerWell), shaftRect(SHAFT)]
/** semua bukaan di pelat atap: puncak kedua ruang tangga, kedua kelompok eskalator, dan poros lift */
export const roofWells = (): Pt[][] => [...holesIn('atap'), ...ROOF2_ESC.map(innerWell), shaftRect(SHAFT)]
/** titik di lantai atas atau di atap berada di dalam bukaan salah satu kelompok (dengan kelonggaran `pad`) */
export function inInnerWell(x: number, z: number, pad = 0): boolean {
  const [a, b] = toFahd(x, z), u = Math.abs(a), w = INNER_WELL
  return Math.abs(b - FAHD_ESC.b[a < 0 ? -1 : 1][1]) < w.half + pad && u > w.u0 - pad && u < w.u1 + pad
}
/** pagar bukaan di lantai atas: dua sisi panjang dan sisi ujung bawah; sisi puncak terbuka (tempat orang melangkah keluar dan masuk) */
export function innerRails(g: InnerEsc): [Pt, Pt][] {
  const [p, q, r, s] = wellRect(g, 0.15, INNER_WELL.u0 - 0.15, INNER_WELL.u1)
  return [[p, s], [q, r], [p, q]]
}
/** tinggi permukaan eskalator dalam di bawah lantai atas di titik (x, z), atau null bila titik itu di luar lajurnya (`half`: setengah lebar yang masih dihitung lajur) */
export function innerEscHeight(x: number, z: number, half = 0.7): number | null {
  const [a, b] = toFahd(x, z), u = Math.abs(a)
  for (const g of [...INNER_ESC, ...MID_ESC]) {
    const k = (u - innerFoot(g)) / (innerTop(g) - innerFoot(g))
    if (g.side === (a < 0 ? -1 : 1) && k > -0.04 && k < 1.04 && [true, false].some((up) => Math.abs(b - innerLane(g, up)) < half)) return g.y0 + 0.05 + FAHD_ESC.rise * Math.max(0, Math.min(1, k))
  }
  return null
}
/** badan ruas pertama yang berdiri di lantai dasar atau di lantai atas (dengan kelonggaran `pad`): dari ujung kakinya sampai ruang bebas di bawahnya cukup untuk orang berdiri */
export const onEscBody = (x: number, z: number, pad = 0) => INNER_ESC.some((g) => inPoly(x, z, wellRect(g, pad, INNER_FOOT - (HEADROOM + 1) / Math.tan(Math.PI / 6), INNER_FOOT - 1)))
/** dinding sisi dan sekat eskalator dalam di kakinya: menjorok 0,5 m melewati kaki (dindingnya tegak lurus bidang miring) sampai satu meter pertama, yang tidak termasuk `onEscBody` karena orang boleh naik di antara dindingnya (tabrakannya: render/haram/InnerEscalators.tsx) */
export const nearEscSide = (x: number, z: number, pad: number) => INNER_ESC.some((g) => [-1, 0, 1].some((k) => { const b = g.b + k * (FAHD_ESC.half + FAHD_ESC.lane / 2 + 0.05); return distSeg(x, z, innerAt(g, INNER_FOOT + 0.5, b), innerAt(g, INNER_FOOT - 1, b)) < pad }))
/** lajur jalan ke kaki eskalator (di antara deret tiang, di belakang poros lift), dan lajur di atap di belakang rumah lift */
const LAJUR_B = FAHD.row0 + FAHD.step / 2 - 55
export const ROOF_LANE = 26
/**
 * Simpul navigasi eskalator satu sisi. Di tiap lantai penuh: `nave` di lorong tengah, `lane` di ujung lajur, `front` di depan kaki ruas pertama, dan `land` di depan puncak ruas kedua (`land3` di atap: di luar tiang penaungannya).
 * Di mezanin: `mzA` di depan ruas pertama dan `mzB` di depan ruas kedua. `pijak(g)`: pijakan naik, turun dari eskalator turun, turun dari eskalator naik, dan pijakan turun ruas `g`.
 */
export function innerNav(side: 1 | -1) {
  const [b1, b2] = FAHD_ESC.b[side], at = (u: number, b: number) => fromFahd(side * u, b), F = INNER_FOOT + 1.9
  return { nave: fromFahd(0, LAJUR_B), lane: at(45, LAJUR_B), front: at(F, b1), land: at(F, b2), mzA: at(31.8, b1), mzB: at(31.8, b2), land3: at(48, b2), lane3: at(48, ROOF_LANE) }
}
export function pijak(g: InnerEsc) {
  const f = innerFoot(g), t = innerTop(g), up = innerLane(g, true), dn = innerLane(g, false)
  return { up0: innerAt(g, f - g.dir * 0.5, up), dn0: innerAt(g, f - g.dir * 1.4, dn), up1: innerAt(g, t + g.dir * 1.4, up), dn1: innerAt(g, t + g.dir * 0.5, dn) }
}
/** simpul navigasi ruang tangga Raja Fahd: lorong tengah, ujung lajur di depan kaki tangga, kaki, kedua ujung ruas di mezanin, puncak, lalu lajur dan lorong tengah lantai atas; `foot` dan `top` berlaku juga untuk ruas ke atap, `roof` di sumbu gerbang di atap */
export function stairNav(side: 1 | -1) {
  const F = FAHD_STAIR, lane = side > 0 ? 11.2 : 6.2, at = (u: number, b: number) => fromFahd(side * u, b)
  return { nave: fromFahd(0, lane), side: at(10, lane), foot: at(F.a0 - 1.8, F.b1), mid0: at(F.a1 + 1.6, F.b1), mid1: at(F.a1 + 1.6, F.b2), top: at(F.a0 - 0.9, F.b2), side1: at(13.5, 11.2), nave1: fromFahd(0, 11.2), roof: fromFahd(0, F.b2) }
}
/** simpul jalan dari pelataran ke mezanin lewat tangga luar: di pelataran, kaki, bordes belok, puncak, bordes di depan pintu, dan di dalam pintu */
export function luarNav(side: 1 | -1) {
  const t = tanggaLuar(side), at = (u: number, b: number) => fromFahd(side * u, b), k = MEZ.wall[side], n = Math.hypot(k[1][0] - k[0][0], k[1][1] - k[0][1]), v = [-(k[1][1] - k[0][1]) / n, (k[1][0] - k[0][0]) / n], d = (q: number) => at(MEZ.pintu + v[0] * q, mezWall(side, MEZ.pintu) + v[1] * q)
  return { sisi: at(t.u, t.kaki - 3.4), foot: at(t.u, t.kaki - 1), belok: at(t.u, t.b), top: at(t.ujung - 1.1, t.b), sudut: at(t.ujung - 1.1, t.b + 3.6), luar: d(-1.6), dalam: d(1.6) }
}
/** eskalator antara lantai Mataf dan lantai dasar (config/turunMataf.ts); satu lajur per eskalator, arahnya menurut data */
const inclineRides = (list: Incline[]): (Ride & { id: string })[] => list.filter((i) => i.arah).map((i) => {
  const run = Math.hypot(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1]), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run
  const lo: [number, number, number] = [i.bottom[0], i.h0 + 0.05, i.bottom[1]], hi: [number, number, number] = [i.top[0], i.h1 + 0.05, i.top[1]], seconds = (FAHD_ESC.seconds * (i.h1 - i.h0)) / FAHD_ESC.rise
  return i.arah === 'naik' ? { zone: 'makkah', level: levelAt(i.h0), on: pad([i.bottom[0] - ux * 0.5, i.bottom[1] - uz * 0.5]), from: lo, to: hi, seconds, id: i.id } : { zone: 'makkah', level: levelAt(i.h1), on: pad([i.top[0] + ux * 0.5, i.top[1] + uz * 0.5]), from: hi, to: lo, seconds, id: i.id }
})
export const DOWN_RIDES = inclineRides(DOWN)
/** delapan kelompok eskalator Perluasan Raja Abdullah */
export const KA_RIDES = inclineRides(KA_INCLINES)
/** semua eskalator kawasan Makkah yang bisa dinaiki pemain: dua kelompok eskalator dalam dan dua kelompok ke atap di atasnya, dua bangunan eskalator, eskalator Al-Arqam ke lantai satu Mas'a, dan eskalator ke lantai Mataf */
export const MAKKAH_RIDES: Ride[] = [...INNER_RIDES, ...ROOF_RIDES, ...ESC_RIDES, ...MASAA_RIDES, ...DOWN_RIDES, ...KA_RIDES]

/** bagian dinding ujung sayap di garis pintu jembatan yang tetap tertutup: di bawah lantai atas, dan ambang di atas pintu */
export const ESC_DOOR_FILL: [number, number][] = [[0, UPPER_H], [UPPER_H + ESC.doorH, HH.main]]
/** sama untuk pintu mezanin */
export const MEZ_DOOR_FILL: [number, number][] = [[0, MEZ_Y], [MEZ_Y + MEZ.doorH, HH.main]]
/** ruas dinding selebar pintu di tiap pintu jembatan (untuk menutup bagian bawah dan ambangnya) */
export function doorRuns(doors = ESC_DOORS, half: number = ESC.door): [Pt, Pt][] {
  return doors.map((o): [Pt, Pt] => {
    let best: [Pt, Pt] = [MAIN_OUTER[0], MAIN_OUTER[1]], bd = Infinity
    MAIN_OUTER.forEach((a, i) => { const b = MAIN_OUTER[(i + 1) % MAIN_OUTER.length], d = distSeg(o[0], o[1], a, b); if (d < bd) { bd = d; best = [a, b] } })
    const [a, b] = best, len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len
    return [[o[0] - ux * half, o[1] - uz * half], [o[0] + ux * half, o[1] + uz * half]]
  })
}

/** di dalam tapak sebuah blok eskalator atau lehernya (dengan kelonggaran `pad` meter); mengembalikan bloknya */
export function escBlockAt(x: number, z: number, pad = 0): EscBlock | null {
  const [a, b] = toFahd(x, z)
  for (const k of ESC_BLOCKS) {
    const d = (a - k.a0) * k.side, neck = (a - k.wall) * k.side
    if (d > -pad && d < k.width + pad && b > k.b0 - pad && b < k.b1 + pad) return k
    if (neck > -pad && d <= 0 && Math.abs(b - ESC.axis) < ESC.door + 0.4 + pad) return k
  }
  return null
}

/** di atas lantai atas sebuah blok: bordes di puncak eskalator, galeri, atau jembatan ke ruang salat */
export function onEscUpper(x: number, z: number): boolean {
  const [a, b] = toFahd(x, z)
  return ESC_BLOCKS.some((k) => {
    const d = (a - k.a0) * k.side, neck = (k.a0 - k.wall) * k.side
    if (d >= 0 && d <= k.width && b >= escTop(k) && b <= k.b1) return true
    if (d >= 0 && d <= ESC.gallery + 0.1 && b >= ESC.axis - ESC.door - 0.4 && b <= escTop(k)) return true
    return d <= 0 && d >= -neck - 0.6 && Math.abs(b - ESC.axis) <= ESC.door
  })
}

/** simpul navigasi tiap blok: depan pintu masuk lantai dasar, pijakan naik dan kaki turun, puncak naik dan pijakan turun, galeri, dan pintu jembatan */
export function escNav(k: EscBlock) {
  const up = escA(k, (ESC.lanes[0] + ESC.lanes[1]) / 2), dn = escA(k, (ESC.lanes[2] + ESC.lanes[3]) / 2), out = escA(k, k.width + 3.5)
  return {
    front: fromFahd(escA(k, k.width / 2 + 2), k.b0 - 4), cornerA: fromFahd(out, k.b0 - 4), cornerB: fromFahd(out, k.b1 + 3.5),
    up0: fromFahd(up, escFoot(k) - 0.5), dn0: fromFahd(dn, escFoot(k) - 1.2),
    up1: fromFahd(up, escTop(k) + 1.6), dn1: fromFahd(dn, escTop(k) + 0.5), land: fromFahd(escA(k, ESC.gallery / 2), escTop(k) + ESC.land / 2),
    gallery: fromFahd(escA(k, ESC.gallery / 2), ESC.axis), door: fromFahd(k.wall - k.side * 3, ESC.axis),
  }
}

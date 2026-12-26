import { FAHD_ESC, FAHD_LIFT, ROOF_H, levelAt } from './fahd'
import { FAHD, HH, MAIN_OUTER, distSeg, inPoly, fromFahd, toFahd, type Pt } from './haram'
import { DOWN, FAHD_STAIR, HEADROOM, KA_INCLINES, SLAB_T, UPPER_H, holesIn, type Incline } from './haramStairs'
import type { Ride } from './mall'
import { KA_BRIDGES } from './perluasan'
import { MASAA_RIDES } from './masaaUpper'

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
  run: UPPER_H / Math.tan(Math.PI / 6), land: 4.6, gallery: 4.3, lanes: [5.5, 7.3, 9.3, 11.1] as const, up: 2, lane: 1.5, seconds: 9,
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
/** pintu lantai atas di dinding bangunan utama: di kedua ujung sayap tempat jembatan blok eskalator masuk, dan di ujung tiga jembatan ke Perluasan Raja Abdullah */
export const ESC_DOORS: Pt[] = ESC_BLOCKS.map((k) => onOutline(fromFahd(k.wall, ESC.axis), MAIN_OUTER)).concat(KA_BRIDGES.map((b) => b.main))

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
 * Dua kelompok eskalator dalam Perluasan Raja Fahd (sumber, letak dan ukurannya di config/fahd.ts `FAHD_ESC`): satu di sisi selatan dan satu di
 * sisi utara Gerbang Raja Fahd, di luar ruang tangganya, naik sejajar fasad menjauhi gerbang. Tiap kelompok sepasang lajur; orang berjalan di
 * kanan, jadi lajur naik selalu di kanan arah naik. Eskalator muncul di lantai atas lewat lubang di pelat lantai 2 (bukaan berpagar di tiga sisi).
 */
export interface InnerEsc { id: 'selatan' | 'utara' | 'selatan_atap' | 'utara_atap'; name: string; side: 1 | -1; /** tinggi pijakan bawah dan pijakan atasnya */ y0: number; y1: number }
export const INNER_ESC: InnerEsc[] = [
  { id: 'selatan', name: 'Eskalator dalam Gerbang Raja Fahd (sisi selatan)', side: 1, y0: 0, y1: UPPER_H },
  { id: 'utara', name: 'Eskalator dalam Gerbang Raja Fahd (sisi utara)', side: -1, y0: 0, y1: UPPER_H },
]
/** dua kelompok berikutnya, dari lantai atas ke atap: bertumpuk tepat di atas kedua kelompok di bawahnya, seperti di peta (way 948830322, 948830327, 948830334, 948830335) */
export const ROOF_ESC: InnerEsc[] = [
  { id: 'selatan_atap', name: 'Eskalator ke atap (sisi selatan)', side: 1, y0: UPPER_H, y1: ROOF_H },
  { id: 'utara_atap', name: 'Eskalator ke atap (sisi utara)', side: -1, y0: UPPER_H, y1: ROOF_H },
]
/** panjang datar sebuah kelompok (kemiringan 30°) */
export const innerRun = (g: InnerEsc) => (g.y1 - g.y0) / Math.tan(Math.PI / 6)
/** jarak puncak sebuah kelompok dari sumbu gerbang */
export const innerTop = (g: InnerEsc) => INNER_FOOT + innerRun(g)
export const innerEsc = (id: InnerEsc['id']) => INNER_ESC.find((g) => g.id === id)!
/** kaki dan puncak eskalator dalam dari lantai dasar: jarak dari sumbu gerbang */
export const INNER_FOOT = FAHD_ESC.foot, INNER_TOP = FAHD_ESC.foot + FAHD_ESC.run
/** koordinat `b` sumbu lajur naik atau lajur turun sebuah kelompok */
export const innerLane = (g: InnerEsc, up: boolean) => FAHD_ESC.b[g.side] + (up ? -g.side : g.side) * FAHD_ESC.half
/** titik dunia di sebuah kelompok: `u` = jarak dari sumbu gerbang (ke arah naik), `b` = koordinat sayap */
export const innerAt = (g: InnerEsc, u: number, b: number): Pt => fromFahd(g.side * u, b)
type InnerRide = Ride & { group: InnerEsc['id']; up: boolean }
const innerRides = (g: InnerEsc): InnerRide[] => [true, false].map((up) => {
  const b = innerLane(g, up), top = innerTop(g), lo = innerAt(g, INNER_FOOT, b), hi = innerAt(g, top, b), l = g.y0 ? 1 : 0, seconds = (FAHD_ESC.seconds * (g.y1 - g.y0)) / UPPER_H
  const a: [number, number, number] = [lo[0], g.y0 + 0.05, lo[1]], z: [number, number, number] = [hi[0], g.y1 + 0.05, hi[1]]
  return up
    ? { zone: 'makkah', level: l, on: pad(innerAt(g, INNER_FOOT - 0.5, b)), from: a, to: z, seconds, group: g.id, up }
    : { zone: 'makkah', level: l + 1, on: pad(innerAt(g, top + 0.5, b)), from: z, to: a, seconds, group: g.id, up }
})
export const INNER_RIDES = INNER_ESC.flatMap(innerRides)
export const ROOF_RIDES = ROOF_ESC.flatMap(innerRides)
/**
 * Bukaan di pelat lantai atas tempat tiap kelompok muncul: selebar kedua lajur ditambah 0,3 m di tiap sisi, mulai dari titik tempat
 * tinggi bebas di bawah pelat kurang dari HEADROOM sampai puncak eskalator. `half`: setengah lebarnya; `u0`, `u1`: ujung bawah dan puncak.
 */
export const wellOf = (g: InnerEsc) => ({ half: FAHD_ESC.half + FAHD_ESC.lane / 2 + 0.3, u0: INNER_FOOT + (innerRun(g) * (g.y1 - g.y0 - SLAB_T - HEADROOM)) / (g.y1 - g.y0) - 0.5, u1: innerTop(g) })
export const INNER_WELL = wellOf(INNER_ESC[0])
const wellRect = (g: InnerEsc, padB: number, u0: number, u1: number): Pt[] => {
  const c = FAHD_ESC.b[g.side], h = wellOf(g).half + padB
  return [innerAt(g, u0, c - h), innerAt(g, u0, c + h), innerAt(g, u1, c + h), innerAt(g, u1, c - h)]
}
/** empat sudut bukaan sebuah kelompok di dunia */
export const innerWell = (g: InnerEsc): Pt[] => wellRect(g, 0, wellOf(g).u0, wellOf(g).u1)
/** poros lift Gerbang Raja Fahd: setengah sisi luarnya, dan bukaannya di pelat lantai atas (sampai muka dalam dinding porosnya) */
const SHAFT = 1.4, shaftRect = (h: number): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => fromFahd(FAHD_LIFT.a + u * h, FAHD_LIFT.b + v * h))
/** bukaan pelat lantai 2 di Gerbang Raja Fahd selain tangga: kedua kelompok eskalator dan poros lift */
export const innerWells = (): Pt[][] => [...INNER_ESC.map(innerWell), shaftRect(SHAFT)]
/** semua bukaan di pelat atap: puncak kedua ruang tangga, kedua kelompok eskalator, dan poros lift */
export const roofWells = (): Pt[][] => [...holesIn('atap'), ...ROOF_ESC.map(innerWell), shaftRect(SHAFT)]
/** titik di lantai atas (atau di atap, bila `w` = bukaan atap) berada di dalam bukaan salah satu kelompok (dengan kelonggaran `pad`) */
export function inInnerWell(x: number, z: number, pad = 0, w = INNER_WELL): boolean {
  const [a, b] = toFahd(x, z), u = Math.abs(a)
  return Math.abs(b - FAHD_ESC.b[a < 0 ? -1 : 1]) < w.half + pad && u > w.u0 - pad && u < w.u1 + pad
}
/** pagar bukaan di lantai atas: dua sisi panjang dan sisi ujung bawah; sisi puncak terbuka (tempat orang melangkah keluar dan masuk) */
export function innerRails(g: InnerEsc): [Pt, Pt][] {
  const [p, q, r, s] = wellRect(g, 0.15, wellOf(g).u0 - 0.15, wellOf(g).u1)
  return [[p, s], [q, r], [p, q]]
}
/** tinggi permukaan eskalator dalam di titik (x, z), atau null bila titik itu di luar lajurnya (`half`: setengah lebar yang masih dihitung lajur) */
export function innerEscHeight(x: number, z: number, half = 0.7): number | null {
  const [a, b] = toFahd(x, z), k = (Math.abs(a) - INNER_FOOT) / FAHD_ESC.run, g = INNER_ESC[a < 0 ? 1 : 0]
  if (k < -0.02 || k > 1.02) return null
  return Math.abs(b - innerLane(g, true)) < half || Math.abs(b - innerLane(g, false)) < half ? Y0 + (Y1 - Y0) * Math.max(0, Math.min(1, k)) : null
}
/** badan eskalator ke atap yang berdiri di lantai atas (dengan kelonggaran `pad`): dari ujung kakinya sampai ruang bebas di bawahnya cukup untuk orang berdiri */
export const onRoofEsc = (x: number, z: number, pad = 0) => ROOF_ESC.some((g) => inPoly(x, z, wellRect(g, pad, INNER_FOOT + 0.6, INNER_FOOT + (HEADROOM + 1) / Math.tan(Math.PI / 6))))
/** lajur jalan di atap dari puncak eskalator ke sumbu gerbang: di belakang rumah lift */
export const ROOF_LANE = 26
/**
 * Simpul navigasi tiap kelompok, lewat lajur di antara dua deret tiang. Lantai dasar: `nave` di lorong tengah, `side` di ujung lajur, `front` di depan
 * kaki eskalator, pijakan naik dan kaki turun. Lantai atas: puncak naik, pijakan turun, bordes di depan bukaan, `lane1` di lajur, dan `nave1` di lorong tengah.
 * Kelompok ke atap berpijak di lantai atas (`side` di lajur yang sama dengan `lane1` kelompok di bawahnya); `lane1` dan `nave1`-nya di atap.
 */
export function innerNav(g: InnerEsc) {
  const c = FAHD_ESC.b[g.side], up = innerLane(g, true), dn = innerLane(g, false), row = FAHD.row0 + FAHD.step / 2 - 65, hall = g.side > 0 ? row : row + FAHD.step, lane1 = g.y0 ? ROOF_LANE : hall, top = innerTop(g), out = INNER_FOOT - (g.y0 ? 5.2 : 2.2), at = (u: number, b: number) => innerAt(g, u, b)
  return {
    nave: fromFahd(0, row), side: at(out, g.y0 ? hall : row), front: at(out, c),
    up0: at(INNER_FOOT - 0.5, up), dn0: at(INNER_FOOT - 1.2, dn), up1: at(top + 1.6, up), dn1: at(top + 0.5, dn),
    land: at(top + 2.8, c), lane1: at(top + 2.8, lane1), nave1: fromFahd(0, lane1),
  }
}
/** simpul navigasi ruang tangga Raja Fahd: lorong tengah, ujung lajur di depan kaki tangga, kaki, puncak, lalu lajur dan lorong tengah lantai atas; `foot` dan `top` berlaku juga untuk ruas ke atap, `roof` di sumbu gerbang di atap */
export function stairNav(side: 1 | -1) {
  const F = FAHD_STAIR, lane = side > 0 ? 11.2 : 6.2, at = (u: number, b: number) => fromFahd(side * u, b)
  return { nave: fromFahd(0, lane), side: at(10, lane), foot: at(F.a0 - 1.8, F.b1), mid0: at(F.a1 + F.land / 2, F.b1), mid1: at(F.a1 + F.land / 2, F.b2), top: at(F.a0 - 0.9, F.b2), side1: at(13.5, 11.2), nave1: fromFahd(0, 11.2), roof: fromFahd(0, F.b2) }
}
/** eskalator antara lantai Mataf dan lantai dasar (config/turunMataf.ts); satu lajur per eskalator, arahnya menurut data */
const inclineRides = (list: Incline[]): (Ride & { id: string })[] => list.filter((i) => i.arah).map((i) => {
  const run = Math.hypot(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1]), ux = (i.top[0] - i.bottom[0]) / run, uz = (i.top[1] - i.bottom[1]) / run
  const lo: [number, number, number] = [i.bottom[0], i.h0 + 0.05, i.bottom[1]], hi: [number, number, number] = [i.top[0], i.h1 + 0.05, i.top[1]], seconds = (FAHD_ESC.seconds * (i.h1 - i.h0)) / UPPER_H
  return i.arah === 'naik' ? { zone: 'makkah', level: levelAt(i.h0), on: pad([i.bottom[0] - ux * 0.5, i.bottom[1] - uz * 0.5]), from: lo, to: hi, seconds, id: i.id } : { zone: 'makkah', level: levelAt(i.h1), on: pad([i.top[0] + ux * 0.5, i.top[1] + uz * 0.5]), from: hi, to: lo, seconds, id: i.id }
})
export const DOWN_RIDES = inclineRides(DOWN)
/** delapan kelompok eskalator Perluasan Raja Abdullah */
export const KA_RIDES = inclineRides(KA_INCLINES)
/** semua eskalator kawasan Makkah yang bisa dinaiki pemain: dua kelompok eskalator dalam dan dua kelompok ke atap di atasnya, dua bangunan eskalator, eskalator Al-Arqam ke lantai satu Mas'a, dan eskalator ke lantai Mataf */
export const MAKKAH_RIDES: Ride[] = [...INNER_RIDES, ...ROOF_RIDES, ...ESC_RIDES, ...MASAA_RIDES, ...DOWN_RIDES, ...KA_RIDES]

/** bagian dinding ujung sayap di garis pintu jembatan yang tetap tertutup: di bawah lantai atas, dan ambang di atas pintu */
export const ESC_DOOR_FILL: [number, number][] = [[0, UPPER_H], [UPPER_H + ESC.doorH, HH.main]]
/** ruas dinding selebar pintu di tiap pintu jembatan (untuk menutup bagian bawah dan ambangnya) */
export function doorRuns(): [Pt, Pt][] {
  return ESC_DOORS.map((o): [Pt, Pt] => {
    let best: [Pt, Pt] = [MAIN_OUTER[0], MAIN_OUTER[1]], bd = Infinity
    MAIN_OUTER.forEach((a, i) => { const b = MAIN_OUTER[(i + 1) % MAIN_OUTER.length], d = distSeg(o[0], o[1], a, b); if (d < bd) { bd = d; best = [a, b] } })
    const [a, b] = best, len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len
    return [[o[0] - ux * ESC.door, o[1] - uz * ESC.door], [o[0] + ux * ESC.door, o[1] + uz * ESC.door]]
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

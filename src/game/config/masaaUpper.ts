import type { Pt } from './haram'
import { UPPER_H } from './haramStairs'
import { MEZ2_Y, MEZ_Y, ROOF_H, climbFloor } from './fahd'
import { MATAF_Y } from './turunMataf'
import type { Ride } from './mall'
import { MASAA, MASAA_MID_X, fromMasaa, toMasaa } from './world'
import { diMezanin15 } from './pintuMasaa'

/**
 * Lantai satu Mas'a (lantai di atas lintasan sa'i lantai dasar). Data murni dalam KERANGKA LOKAL Mas'a (config/world.ts);
 * gambarnya di render/haram/MasaaUpper.tsx. Sumber dan catatannya di docs/ARSITEKTUR-HARAM.md.
 *  - tinggi ruang lantai dasar 11,75 m dan lantai di atasnya 8,5 m: Wikipedia Arab "الصفا والمروة" [S2].
 *  - balkon (bukaan) bundar besar di ujung Safa dan yang lebih kecil di ujung Marwah, supaya jamaah lantai satu melihat kedua bukit [S2].
 *  - eskalator baru di kawasan Safa yang menghubungkan pelataran, lantai satu dan atap; lift dan tangga di Al-Arqam dan Marwah [M2][M3].
 *  - Gerbang 16 "Al-Arqam Escalator Gate" di (158,6; 2,4) dan Gerbang 25 Marwah di (122,0; −309,4) [G1].
 * YANG PERKIRAAN: tebal struktur di atas plafon (1,0 m), garis tengah kedua bukaan, serta bentuk, ukuran dan susunan dalam kedua bangunan
 * naik (eskalator Al-Arqam dan tangga Marwah). Letak keduanya mengikuti titik gerbang dari sumber.
 */
export const MASAA_UP = {
  /** muka lantai: plafon lantai dasar 11,75 m ditambah 1,0 m struktur */
  y: 12.75, slab: 0.6,
  /** tinggi ruang lantai satu */
  h: 8.5,
  /** bukaan bundar di atas bukit: titik pusat sepanjang z dan jari-jarinya */
  safa: { z: MASAA.safaZ + 2.5, r: 7.5 }, marwah: { z: MASAA.marwahZ - 4, r: 5 },
  /** tinggi pagar di sekeliling bukaan */
  rail: 1.1,
} as const
/** plafon lantai satu */
export const MASAA_UP_CEIL = MASAA_UP.y + MASAA_UP.h
/** tapak pelat lantai satu: selebar Mas'a sampai ke dalam dindingnya, dari dinding ujung Marwah sampai dinding ujung Safa */
export const UP_BOX = { x0: MASAA.x0 - 0.5, x1: MASAA.x1 + 0.5, z0: MASAA.marwahZ - 10.5, z1: MASAA.safaZ + 10.5 } as const

/** tinggi tiap lantai yang bisa dipijak di kawasan Masjidil Haram: dasar, lantai atas masjid, lantai satu Mas'a, atap masjid, lantai Mataf (−1), dan kedua mezanin di Gerbang Raja Fahd (yang bawah setinggi mezanin Pintu 15 Mas'a) */
export const FLOOR_Y = [0, UPPER_H, MASAA_UP.y, ROOF_H, MATAF_Y, MEZ_Y, MEZ2_Y] as const
export type NavFloor = 0 | 1 | 2 | 3 | 4 | 5 | 6
/** nomor lantai navigasi Mataf dan lorongnya */
export const MATAF_FLOOR = 4
/** nomor lantai navigasi kedua mezanin di Gerbang Raja Fahd: antara lantai dasar dan lantai atas, dan antara lantai atas dan atap */
export const MEZ_FLOOR = 5, MEZ2_FLOOR = 6
/** lantai navigasi dari ketinggian pemain: 0 dasar, 1 lantai atas masjid (10,5 m), 2 lantai satu Mas'a (12,75 m), 3 atap masjid (21 m), 4 lantai Mataf (−4,9 m), 5 dan 6 mezanin */
export const navFloor = (y: number): NavFloor => (y < MATAF_Y / 2 ? MATAF_FLOOR : Math.abs(y - MEZ_Y) < 0.6 ? 5 : Math.abs(y - MEZ2_Y) < 0.6 ? 6 : y > ROOF_H - 2 ? 3 : y > MASAA_UP.y - 1.4 ? 2 : y > 3 ? 1 : 0)

/**
 * Lantai navigasi pemain di titik denah dunia (x, z) pada ketinggian y. Di dalam Mas'a dan bangunan naiknya tidak ada lantai 10,5, jadi di sana (misalnya di tengah
 * perjalanan lift atau eskalator) lantainya adalah yang terdekat dari lantai dasar dan lantai satu. Sebaliknya di luar Mas'a tidak ada lantai 12,75: orang di
 * tangga ke atap dihitung di lantai atas sampai bordesnya, dan di atap sejak bordes itu.
 */
export function floorAt(wx: number, wz: number, y: number): NavFloor {
  if (y < MATAF_Y / 2) return MATAF_FLOOR
  const naik = climbFloor(wx, wz, y)
  if (naik !== null) return naik
  if (y < MASAA_UP.y / 2 + 1 && diMezanin15(wx, wz)) return y > MEZ_Y / 2 ? MEZ_FLOOR : 0
  const [x, z] = toMasaa(wx, wz)
  return x > MASAA.x0 + 0.5 && x < ANNEX.x1 && z > UP_BOX.z0 && z < UP_BOX.z1 ? (y > MASAA_UP.y / 2 ? 2 : 0) : y > (UPPER_H + ROOF_H) / 2 - 0.5 ? 3 : y > 3 ? 1 : 0
}

const HOLES = [MASAA_UP.safa, MASAA_UP.marwah]
/** garis lingkaran bersegi `n` berjari-jari `r` di sekeliling titik (0, cz) */
export const ring = (cz: number, r: number, n = 32): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * Math.PI * 2; return [MASAA_MID_X + r * Math.cos(a), cz + r * Math.sin(a)] })
/** kedua bukaan pelat sebagai segi banyak */
export const upHoles = (): Pt[][] => HOLES.map((h) => ring(h.z, h.r))
/** ruas pagar di sekeliling kedua bukaan, 0,15 m di luar tepinya */
export function holeRails(n = 24): [Pt, Pt][] {
  return HOLES.flatMap((h) => { const p = ring(h.z, h.r + 0.15, n); return p.map((a, i): [Pt, Pt] => [a, p[(i + 1) % n]]) })
}
/** titik lokal (x, z) berada di dalam salah satu bukaan */
export const inUpHole = (x: number, z: number) => HOLES.some((h) => Math.hypot(x - MASAA_MID_X, z - h.z) < h.r)

// ---------- bangunan naik di sisi timur ----------
export interface MasaaAnnex {
  id: 'arqam' | 'marwah'; name: string; ar: string; kind: 'eskalator' | 'tangga'
  /** arah naik sepanjang z lokal: −1 ke utara, +1 ke selatan */
  dir: 1 | -1
  /** letak kaki sepanjang z, dan titik tengah pintu ke lantai satu Mas'a */
  foot: number; door: number
}
/**
 * Ukuran bersama: tapak menempel di luar dinding timur (x0..x1), `run` panjang datar bidang miring 30°, `land` bordes di puncak,
 * `vest` ruang depan di kaki, `half` setengah jarak sumbu dua lajur, `lane` lebar lajur, `door` setengah lebar pintu.
 */
export const ANNEX = {
  x0: MASAA.x1 + 0.5, x1: MASAA.x1 + 13.5, mid: MASAA.x1 + 7, run: MASAA_UP.y / Math.tan(Math.PI / 6), land: 9, vest: 5,
  half: 1.1, lane: 1.5, door: 2, doorH: 4.2, h: MASAA_UP.y + 6.5, wallT: 0.4, mouthH: 5, seconds: 12,
} as const
/** Al-Arqam: muka masuknya tepat di titik Gerbang 16 pada peta (z lokal 3,6 sampai 6,1); sampai 2026-12-26 bangunannya 16 m lebih ke selatan, menutupi letak Pintu 15 */
export const ANNEXES: MasaaAnnex[] = [
  { id: 'arqam', name: 'Gerbang 16 Al-Arqam', ar: 'باب الأرقم', kind: 'eskalator', dir: -1, foot: 1, door: -24 },
  { id: 'marwah', name: 'Tangga Marwah', ar: 'درج المروة', kind: 'tangga', dir: 1, foot: -300, door: -272 },
]
export const annex = (id: MasaaAnnex['id']) => ANNEXES.find((k) => k.id === id)!
/** puncak bidang miring, dinding ujung di belakang bordes, dan muka masuk di lantai dasar */
export const annexTop = (k: MasaaAnnex) => k.foot + k.dir * ANNEX.run
export const annexEnd = (k: MasaaAnnex) => annexTop(k) + k.dir * ANNEX.land
export const annexMouth = (k: MasaaAnnex) => k.foot - k.dir * ANNEX.vest
/** rentang z tapak [utara, selatan] */
export const annexZ = (k: MasaaAnnex): [number, number] => [Math.min(annexMouth(k), annexEnd(k)), Math.max(annexMouth(k), annexEnd(k))]
/** sumbu lajur: orang berjalan di kanan, jadi lajur naik selalu di kanan arah naik */
export const annexLane = (k: MasaaAnnex, up: boolean) => ANNEX.mid - k.dir * ANNEX.half * (up ? 1 : -1)
/**
 * Lift di tiap bangunan naik: sumber menyebut lift di tangga Al-Arqam dan di tangga Marwah [M2] tanpa titik pastinya. Di sini porosnya berdiri
 * di sisi timur bidang miring, tepat sebelum bordes, dengan pintu menghadap bordes; di lantai dasar pintunya dicapai lewat bawah bordes.
 * `out`: setengah sisi luar poros; `x`: sumbu poros; `stand`: jarak titik tunggu dari sumbu poros ke arah pintu. PERKIRAAN.
 */
export const ANNEX_LIFT = { out: 1.5, x: MASAA.x1 + 11.4, stand: 2.8, name: { arqam: 'Lift Al-Arqam', marwah: 'Lift Marwah' } } as const
export function annexLift(k: MasaaAnnex): { at: Pt; door: Pt; stand: Pt } {
  const z = annexTop(k) - k.dir * ANNEX_LIFT.out, p = fromMasaa(ANNEX_LIFT.x, z), q = fromMasaa(ANNEX_LIFT.x, z + k.dir)
  return { at: p, door: [q[0] - p[0], q[1] - p[1]], stand: fromMasaa(ANNEX_LIFT.x, z + k.dir * ANNEX_LIFT.stand) }
}
/** ruas pagar bordes di sisi bidang miring: penuh di sisi barat, dan di kiri-kanan poros lift di sisi timur (rentang x lokal) */
export const annexRails = (): [number, number][] => { const h = ANNEX_DECK / 2; return [[ANNEX.x0, ANNEX.mid - h], [ANNEX.mid + h, ANNEX_LIFT.x - ANNEX_LIFT.out], [ANNEX_LIFT.x + ANNEX_LIFT.out, ANNEX.x1]] }
/** lebar bidang miring (kedua lajur beserta tepinya) */
export const ANNEX_DECK = 2 * ANNEX.half + ANNEX.lane + 0.6
/** titik lokal berada di dalam tapak salah satu bangunan naik (dengan kelonggaran `pad`) */
export const inAnnex = (x: number, z: number, pad = 0) => x > ANNEX.x0 - pad && x < ANNEX.x1 + pad && ANNEXES.some((k) => { const [a, b] = annexZ(k); return z > a - pad && z < b + pad })
/** titik lokal berada di bordes puncak sebuah bangunan naik atau di ambang pintunya */
export function onAnnexLanding(x: number, z: number): boolean {
  return ANNEXES.some((k) => {
    const a = Math.min(annexTop(k), annexEnd(k)), b = Math.max(annexTop(k), annexEnd(k))
    if (x >= ANNEX.x0 && x <= ANNEX.x1 && z >= a && z <= b) return true
    return x >= UP_BOX.x1 - 1 && x <= ANNEX.x0 && Math.abs(z - k.door) <= ANNEX.door
  })
}
/** titik DUNIA berada di atas lantai satu Mas'a: pelatnya (di luar kedua bukaan) atau bordes bangunan naik */
export function onMasaaUpper(wx: number, wz: number): boolean {
  const [x, z] = toMasaa(wx, wz)
  if (x >= UP_BOX.x0 && x <= UP_BOX.x1 && z >= UP_BOX.z0 && z <= UP_BOX.z1) return !inUpHole(x, z)
  return onAnnexLanding(x, z)
}

const Y0 = 0.05, Y1 = MASAA_UP.y + 0.05
const pad = ([x, z]: Pt, r = 0.8): [number, number, number, number] => [x - r, x + r, z - r, z + r]
const at = (p: Pt, y: number): [number, number, number] => [p[0], y, p[1]]
/** eskalator Al-Arqam: satu lajur naik dan satu lajur turun; lintasannya berimpit dengan bidang miringnya */
export const MASAA_RIDES: (Ride & { annex: MasaaAnnex['id']; up: boolean })[] = ANNEXES.filter((k) => k.kind === 'eskalator').flatMap((k) => [true, false].map((up) => {
  const x = annexLane(k, up), lo = fromMasaa(x, k.foot), hi = fromMasaa(x, annexTop(k))
  return up
    ? { zone: 'makkah', level: 0, on: pad(fromMasaa(x, k.foot - k.dir * 0.5)), from: at(lo, Y0), to: at(hi, Y1), seconds: ANNEX.seconds, annex: k.id, up }
    : { zone: 'makkah', level: 1, on: pad(fromMasaa(x, annexTop(k) + k.dir * 0.5)), from: at(hi, Y1), to: at(lo, Y0), seconds: ANNEX.seconds, annex: k.id, up }
}))

/** simpul navigasi sebuah bangunan naik (koordinat dunia): depan muka masuk, kaki, puncak, bordes, dan sisi dalam pintu lantai satu */
export function annexNav(k: MasaaAnnex) {
  const up = annexLane(k, true), dn = annexLane(k, false), top = annexTop(k), d = k.dir
  return {
    front: fromMasaa(ANNEX.mid, annexMouth(k) - d * 2.5), up0: fromMasaa(up, k.foot - d * 0.5), dn0: fromMasaa(dn, k.foot - d * 1.2),
    up1: fromMasaa(up, top + d * 1.6), dn1: fromMasaa(dn, top + d * 0.5), land: fromMasaa(ANNEX.mid, k.door), door: fromMasaa(MASAA.x1 - 3, k.door), lane: fromMasaa(MASAA_MID_X, k.door),
    // jalur lift di lantai dasar: menyusuri sisi timur bidang miring, lalu lewat bawahnya memutari poros sampai ke depan pintu
    lift: annexLift(k).stand, side0: fromMasaa(ANNEX.x1 - 2.3, k.foot + d * 1.5), side1: fromMasaa(ANNEX.x1 - 2.5, top - d * 8), under: fromMasaa(ANNEX.mid + 0.5, top + d * 1),
  }
}

/**
 * Jalan otomatis sa'i di lantai satu: titik balik di ujung Safa lantai dasar jatuh di dalam bukaan bundar, jadi di lantai satu
 * tujuan langkah ditahan 1,5 m di depan pagar bukaan. Hitungan lintasan tidak berubah: batas "tiba" tetap dilewati.
 */
export const SAI_TURN_UP = MASAA_UP.safa.z - MASAA_UP.safa.r - 1.5
export const saiAimUpper = (z: number) => Math.min(z, SAI_TURN_UP)

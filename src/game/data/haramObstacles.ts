import { GATES, KA_EXT, MAIN_OUTER, RING_OUTER, RING_ROOF, arcadeColumns, distSeg, floor2Columns, hallColumns, inMainHall, inPoly, isMasaaSide, porticoColumns, ringPiers, ringRuns, wallRuns, type Pt } from '../config/haram'
import { escBlockAt } from '../config/haramEscalators'
import { INCLINES, inHole, rect } from '../config/haramStairs'
import { RIDES } from '../config/mall'
import { LIFT } from '../logic/haramLift'
import { inKaabaOrHijr } from './haramCrowd'
import { FACILITIES, FACILITY_SIZE } from './haramFacilities'
import { LORONG, SEKAT, aisleArches, prayerScreens } from './haramInterior'
import { INTERIOR, UPPER_Y } from './interior'

/**
 * Benda padat Masjidil Haram sebagai data murni, untuk menguji SELURUH jalur NPC (master prompt V3 bagian 10, rencana fase D):
 * dinding luar dengan bukaan gerbang, tiang ruang shalat dan serambi, fasilitas, poros lift, badan eskalator, tangga dan ramp di lantai dasar;
 * pelat lantai, lubang lantai, pagar, kaki lengkung dan tiang di lantai atas. Bentuknya sama dengan yang dipakai gambar dan tabrakan
 * (render/haram/*.tsx), tetapi tanpa mesin 3D.
 */
/** jarak bebas badan NPC (meter) dari tiap jenis benda */
export const CLEAR = { wall: 0.6, col: 0.9, facility: 0.3, rail: 0.5, pier: 1.2, col2: 1, ride: 0.7, screen: 0.35 } as const

/** dinding luar bangunan utama, sama dengan render/haram/Building.tsx: bukaan di tiap gerbang, sisi timur terbuka ke Mas'a */
export const GROUND_WALLS: [Pt, Pt][] = [
  ...wallRuns(MAIN_OUTER, GATES.filter((g) => g.on === 'main').map((g) => g.pos)).filter((r) => !isMasaaSide(r)),
]
const onOuter = (p: Pt) => RING_OUTER.some((q) => q[0] === p[0] && q[1] === p[1])
/** pagar lantai atas: tepi teras (kecuali sisi yang terbuka ke ruang lantai 2) dan balkon timur lantai 2 */
export const UPPER_RAILS: [Pt, Pt][] = [
  ...RING_ROOF.map((a, i) => [a, RING_ROOF[(i + 1) % RING_ROOF.length]] as [Pt, Pt]).filter(([a, b]) => !(onOuter(a) && onOuter(b))),
  ...ringRuns().balcony,
]
/** kisi pencarian tiang supaya jutaan titik bisa diperiksa cepat */
function grid(pts: Pt[], cell = 10) {
  const map = new Map<string, Pt[]>()
  for (const p of pts) { const k = `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)}`; map.set(k, [...(map.get(k) ?? []), p]) }
  return (x: number, z: number, r: number) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of map.get(`${cx + i},${cz + j}`) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true
    return false
  }
}
const nearCol = grid([...hallColumns(), ...arcadeColumns(), ...porticoColumns()]), nearCol2 = grid(floor2Columns()), nearPier = grid(ringPiers())
const SOLID = FACILITIES.filter((f) => !f.drawn && f.kind !== 'rest')
function inFacility(x: number, z: number, pad: number) {
  return SOLID.some((f) => { const { w, d } = FACILITY_SIZE[f.kind], dx = x - f.pos[0], dz = z - f.pos[1], lx = dx * Math.cos(f.ry) - dz * Math.sin(f.ry), lz = dx * Math.sin(f.ry) + dz * Math.cos(f.ry); return Math.abs(lx) < w / 2 + pad && Math.abs(lz) < d / 2 + pad })
}
/** benda interior bertabrakan (render/haram/Interior.tsx): sekat area salat wanita dan pilar lengkung lorong, sebagai persegi panjang berputar */
interface Box { x: number; z: number; ry: number; hw: number; hd: number }
const SCREENS: Box[] = prayerScreens().map(({ p, ry = 0 }) => ({ x: p[0], z: p[2], ry, hw: SEKAT.w / 2, hd: SEKAT.d / 2 + 0.06 }))
const PIERS: Box[] = aisleArches().flatMap(({ piers, ry = 0 }) => piers.map(([x, z]) => ({ x, z, ry, hw: LORONG.pier / 2 + 0.14, hd: LORONG.depth / 2 + 0.2 })))
/** kisi pencarian kotak (seperti `grid` untuk tiang): hanya kotak di sel sekitar titik yang diperiksa teliti */
function boxGrid(list: Box[], cell = 10) {
  const map = new Map<string, Box[]>()
  for (const b of list) { const k = `${Math.floor(b.x / cell)},${Math.floor(b.z / cell)}`; map.set(k, [...(map.get(k) ?? []), b]) }
  return (x: number, z: number, pad: number) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of map.get(`${cx + i},${cz + j}`) ?? []) {
      const dx = x - b.x, dz = z - b.z
      if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue
      const lx = dx * Math.cos(b.ry) - dz * Math.sin(b.ry), lz = dx * Math.sin(b.ry) + dz * Math.cos(b.ry)
      if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hd + pad) return true
    }
    return false
  }
}
const inScreen = boxGrid(SCREENS), inPier = boxGrid(PIERS)
const ESC = RIDES.filter((r) => r.zone === 'makkah')
/** tapak poros lift (dinding di tiga sisi; pintu di sisi timur) */
export const inShaft = (x: number, z: number) => Math.abs(x - INTERIOR.lift[0]) < LIFT.half + 0.2 && Math.abs(z - INTERIOR.lift[1]) < LIFT.half + 0.2
/** bukaan eskalator di pelat teras (render/haram/Upper.tsx) */
export const inEscalatorWell = (x: number, z: number) => Math.abs(x - (INTERIOR.up.top[0] + INTERIOR.down.top[0]) / 2) < 2.3 && Math.abs(z + 4) < 5.5
/** tinggi anak tangga eskalator di titik (x, z), atau null bila bukan di atas eskalator */
export function escalatorHeight(x: number, z: number): number | null {
  for (const r of ESC) {
    const k = (z - r.from[2]) / (r.to[2] - r.from[2])
    if (Math.abs(x - r.from[0]) < CLEAR.ride && k >= -0.02 && k <= 1.02) return r.from[1] + (r.to[1] - r.from[1]) * Math.max(0, Math.min(1, k))
  }
  return null
}

/**
 * Alasan titik (x, y, z) TIDAK boleh ditempati NPC, atau null bila boleh. `y` = tinggi pijakan: 0 lantai dasar, 9,5 lantai atas,
 * di antaranya hanya sah di atas eskalator.
 */
export function blockedAt(x: number, y: number, z: number): string | null {
  if (y > 0.5 && y < UPPER_Y - 0.5) {
    const h = escalatorHeight(x, z)
    return h === null ? 'melayang di luar eskalator' : Math.abs(h - y) > 0.5 ? 'tidak di permukaan eskalator' : null
  }
  if (inShaft(x, z)) return 'poros lift'
  if (y <= 0.5) {
    if (inKaabaOrHijr(x, z, 0.5)) return "Ka'bah atau Hijir Ismail"
    if (GROUND_WALLS.some(([a, b]) => distSeg(x, z, a, b) < CLEAR.wall)) return 'dinding luar'
    if (inPoly(x, z, KA_EXT)) return 'perluasan utara (massa tertutup)'
    if (escBlockAt(x, z, 0.4)) return 'bangunan eskalator'
    if (nearCol(x, z, CLEAR.col)) return 'tiang'
    if (inFacility(x, z, CLEAR.facility)) return 'fasilitas'
    if (inPier(x, z, CLEAR.screen)) return 'pilar lengkung lorong'
    if (inScreen(x, z, CLEAR.screen)) return 'sekat area salat'
    if (INCLINES.some((i) => inPoly(x, z, rect(i, 0.02, 1, 0.2)))) return 'tangga atau ramp'
    // badan eskalator: hanya ujung bawahnya (tempat naik atau turun) yang boleh diinjak di lantai dasar
    for (const r of ESC) { const lo = r.from[1] < 1 ? r.from[2] : r.to[2], hi = r.from[1] < 1 ? r.to[2] : r.from[2], k = (z - lo) / (hi - lo); if (Math.abs(x - r.from[0]) < 1.1 && k > 0.06 && k < 1.02) return 'badan eskalator' }
    return null
  }
  if (!inPoly(x, z, RING_ROOF) && !inMainHall(x, z)) return 'tidak ada lantai'
  if (inHole(x, z)) return 'lubang tangga atau ramp'
  if (inEscalatorWell(x, z) && escalatorHeight(x, z) === null) return 'bukaan eskalator'
  if (UPPER_RAILS.some(([a, b]) => distSeg(x, z, a, b) < CLEAR.rail)) return 'pagar'
  if (nearPier(x, z, CLEAR.pier)) return 'kaki lengkung'
  if (nearCol2(x, z, CLEAR.col2)) return 'tiang lantai 2'
  return null
}

import { basementColumns, basementWalls, downHeight, inBasement } from '../config/lantaiMataf'
import { basemenBlocked, inBasemenFahd } from '../config/basemenFahd'
import { MEZ_Y, bordesBelok, bordesLuar, inMezanin, mezanin } from '../config/fahd'
import { JALUR_PEJAL, tiangJalur } from '../config/jalurAjyad'
import { SYUB_PEJAL, layangHeight, tiangSyub } from '../config/rampSyubaikah'
import { AJYAD_PEJAL, tiangAjyad } from '../config/jembatanAjyad'
import { BORDES_G1 } from '../config/tanggaGerbang1'
import { dindingBawah, dindingLuar, gateFrame, gateSpec, padatBatu, padatGerbang } from '../config/haramGates'
import { diMenara } from '../config/menaraHaram'
import { diUjungSafa } from '../config/ujungSafa'
import { diMukaMasaa } from '../render/haram/fasadMasaa'
import { MATAF_Y } from '../config/turunMataf'
import { diTempatMinum } from '../config/tempatMinum'
import { padatPelataran } from '../config/pelataranUtara'
import { padatUtara } from '../config/kompleksUtara'
import { pilarMataf } from '../config/dindingMataf'
import { GATES, MATAF_POLY, RING_OUTER, RING_ROOF, distPoly, distSeg, floor2Columns, hallColumns, inMainHall, inPoly, porticoColumns, ringPiers, ringRuns, type Pt } from '../config/haram'
import { cutRuns, escBlockAt, inInnerWell, innerEscHeight, nearEscSide, onEscBody } from '../config/haramEscalators'
import { RELUNG, relungAtas } from '../config/lantaiAtas'
import { pilarDalam, pilarLorong } from '../config/lorongMataf'
import { PINTU, PINTU_DINDING } from '../config/pintuFahd'
import { DOWN, HEADROOM, INCLINES, UPPER_H, inHole, rect } from '../config/haramStairs'
import { LIFT, MAIN_LIFTS } from '../logic/haramLift'
import { inKaabaOrHijr } from './haramCrowd'
import { FACILITIES, FACILITY_SIZE } from './haramFacilities'
import { LORONG, SEKAT, aisleArches, prayerScreens } from './haramInterior'
import { KERETA, PAGAR, brassFences, zamzamCarts } from './haramPerlengkapan'
import { LAYANAN_SOLIDS } from './haramLayanan'
import { INTERIOR, UPPER_Y } from './interior'
import { kaBlocked } from './perluasan'
import { KA_ISI_SOLIDS, KA_ISI_SOLIDS_ATAS } from './perluasanIsi'

/**
 * Benda padat Masjidil Haram sebagai data murni, untuk menguji SELURUH jalur NPC (master prompt V3 bagian 10, rencana fase D):
 * dinding luar dengan bukaan gerbang, tiang ruang shalat dan serambi, fasilitas, poros lift, badan eskalator, tangga dan ramp di lantai dasar;
 * pelat lantai, lubang lantai, pagar, kaki lengkung dan tiang di lantai atas. Bentuknya sama dengan yang dipakai gambar dan tabrakan
 * (render/haram/*.tsx), tetapi tanpa mesin 3D.
 */
/** jarak bebas badan NPC (meter) dari tiap jenis benda */
export const CLEAR = { wall: 0.6, col: 0.9, facility: 0.3, rail: 0.5, pier: 1.2, col2: 1, ride: 0.7, screen: 0.35 } as const

/** dinding luar bangunan utama, sama dengan render/haram/Building.tsx: bukaan di tiap gerbang dan pintu bernomor sayap Raja Fahd, sisi timur terbuka ke Mas'a */
export const GROUND_WALLS: [Pt, Pt][] = [
  ...cutRuns(dindingLuar(), PINTU_DINDING.map((p) => p.at), PINTU.half),
  ...dindingBawah(),
]
const onOuter = (p: Pt) => RING_OUTER.some((q) => q[0] === p[0] && q[1] === p[1])
/** pagar lantai atas: tepi teras (kecuali sisi yang terbuka ke ruang lantai 2) dan balkon timur lantai 2 */
export const UPPER_RAILS: [Pt, Pt][] = [
  ...RING_ROOF.map((a, i) => [a, RING_ROOF[(i + 1) % RING_ROOF.length]] as [Pt, Pt]).filter(([a, b]) => !(onOuter(a) && onOuter(b))),
  ...ringRuns().balcony,
]
/** kisi pencarian tiang supaya jutaan titik bisa diperiksa cepat */
function grid(pts: Pt[], cell = 10) {
  // tiap sel menyimpan juga titik di kedelapan sel tetangganya, jadi sekali cari cukup (r harus lebih kecil daripada `cell`)
  const map = new Map<number, Pt[]>(), kunci = (cx: number, cz: number) => cx * 4096 + cz
  for (const p of pts) { const cx = Math.floor(p[0] / cell), cz = Math.floor(p[1] / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = kunci(cx + i, cz + j), l = map.get(k); if (l) l.push(p); else map.set(k, [p]) } }
  return (x: number, z: number, r: number) => {
    const l = map.get(kunci(Math.floor(x / cell), Math.floor(z / cell))); if (!l) return false
    for (let i = 0; i < l.length; i++) { const dx = l[i][0] - x, dz = l[i][1] - z; if (dx * dx + dz * dz < r * r) return true }
    return false
  }
}
/** pagar mezanin di Gerbang Raja Fahd, dan penyangganya di lantai dasar */
const MEZ_RAILS = [...mezanin(1).rails, ...mezanin(-1).rails], MEZ_POSTS = ([1, -1] as const).flatMap((s) => mezanin(s).posts).concat(tiangAjyad(), tiangJalur().map((t) => t.p), tiangSyub().map((t) => t.p))
const BASE_WALLS = basementWalls(), BELOK = ([1, -1] as const).flatMap((s) => [bordesBelok(s).poly, ...bordesLuar(s).polys]).concat([AJYAD_PEJAL, JALUR_PEJAL, SYUB_PEJAL], BORDES_G1.map((k) => k.poly))
const nearCol = grid(hallColumns()), nearColB = grid([...basementColumns(), ...porticoColumns()]), nearCol2 = grid(floor2Columns()), nearPier = grid(ringPiers()), nearPilaster = grid(relungAtas.pilaster.map((q) => q.p)), nearTutup = grid(relungAtas.tutup.map((t): Pt => [(t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2]))
/** tapak tangga dan ramp, dihitung sekali: di lantai Mataf, di lantai dasar (di bawah ramp orang bisa lewat begitu tingginya cukup), dan yang naik dari lantai atas */
const TAPAK = { turun: DOWN.map((i) => rect(i, 0.08, 1, 0.3)), dasar: INCLINES.filter((i) => i.h0 >= 0).map((i) => rect(i, 0.02, i.kind === 'ramp' ? (HEADROOM + 0.3) / i.h1 : 1, 0.2)), atas: INCLINES.filter((i) => i.h0 === UPPER_H).map((i) => rect(i, 0.02, 1, 0.2)) }
const SOLID = FACILITIES.filter((f) => !f.drawn && f.kind !== 'rest')
function inFacility(x: number, z: number, pad: number, lantai = 0) {
  return SOLID.some((f) => { if ((f.lantai ?? 0) !== lantai) return false; const { w, d } = FACILITY_SIZE[f.kind], dx = x - f.pos[0], dz = z - f.pos[1], lx = dx * Math.cos(f.ry) - dz * Math.sin(f.ry), lz = dx * Math.sin(f.ry) + dz * Math.cos(f.ry); return Math.abs(lx) < w / 2 + pad && Math.abs(lz) < d / 2 + pad })
}
/** jarak bebas orang dari badan menara */
const PAD_MENARA = 0.35
/** tiang, tiang pintu dan menara portal gerbang, dan pilar muka batu (render/haram/Gates.tsx) */
const PORTAL = GATES.map((g) => ({ f: gateFrame(g), c: Math.cos(gateFrame(g).ry), s: Math.sin(gateFrame(g).ry), isi: gateSpec(g).batu ? padatBatu(g) : padatGerbang(gateSpec(g)) })).filter((p) => p.isi.length).map((p) => ({ ...p, /** jangkauan benda terjauhnya dari titik gerbang */ R: Math.max(...p.isi.map(([a, b, hw, hd]) => Math.hypot(Math.abs(a) + hw, Math.abs(b) + hd))) }))
const inPortal = (x: number, z: number, pad: number) => PORTAL.some(({ f, c, s, isi, R }) => {
  const dx = x - f.x, dz = z - f.z
  if (Math.abs(dx) > 26 || Math.abs(dz) > 26 || dx * dx + dz * dz > (R + 2 * pad) ** 2) return false
  const lx = dx * c - dz * s, lz = dx * s + dz * c
  return isi.some(([a, b, hw, hd]) => Math.abs(lx - a) < hw + pad && Math.abs(lz - b) < hd + pad)
})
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
const CARTS: Box[] = zamzamCarts().map(({ p, ry = 0 }) => ({ x: p[0], z: p[2], ry, hw: KERETA.w / 2, hd: KERETA.d / 2 }))
const FENCES: Box[] = brassFences().map(({ p, ry = 0 }) => ({ x: p[0], z: p[2], ry, hw: PAGAR.w / 2, hd: 0.06 }))
/** sekat dan wadah Zamzam Perluasan Raja Abdullah */
const inIsiKa = boxGrid(KA_ISI_SOLIDS), inIsiKa2 = boxGrid(KA_ISI_SOLIDS_ATAS)
/** pilar dinding di tepi Mataf, dari lantai Mataf sampai lantai dasar */
const inPilarMataf = boxGrid(pilarMataf())
/** pilar lebar dan pilar dinding lorong di bawah teras (config/lorongMataf.ts) */
const inPilarLorong = boxGrid([...pilarLorong(), ...pilarDalam()])
/** pilar jembatan, gedung dan teras kompleks utara */
const UTARA = [...padatUtara(), ...padatPelataran()]
const inUtara = (x: number, z: number, pad: number) => z < -100 && Math.hypot(x, z) > 385 && UTARA.some((b) => { const dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(b.ry) - dz * Math.sin(b.ry)) < b.hw + pad && Math.abs(dx * Math.sin(b.ry) + dz * Math.cos(b.ry)) < b.hd + pad })
const inScreen = boxGrid(SCREENS), inPier = boxGrid(PIERS), inCart = boxGrid(CARTS), inFence = boxGrid(FENCES)
/** ruang salat wanita dan titik kereta listrik (data/haramLayanan.ts); yang di atap diperiksa haramLayanan.test.ts */
const inLayanan = boxGrid(LAYANAN_SOLIDS.filter((b) => b.y === 0)), inLayanan2 = boxGrid(LAYANAN_SOLIDS.filter((b) => b.y === UPPER_H))
/** tapak poros lift (dinding di tiga sisi; pintu di sisi timur) */
export const inShaft = (x: number, z: number, y = 0) => MAIN_LIFTS.some((l) => { if (y > l.ys[l.ys.length - 1] + 1 || y < l.ys[0] - 1) return false; const dx = x - l.at[0], dz = z - l.at[1]; return Math.abs(dx * l.door[0] + dz * l.door[1]) < LIFT.half + 0.2 && Math.abs(dz * l.door[0] - dx * l.door[1]) < LIFT.half + 0.2 })
/** bukaan eskalator dalam di pelat lantai atas, di kedua sisi Gerbang Raja Fahd (render/haram/InnerEscalators.tsx), termasuk pagarnya */
export const inEscalatorWell = (x: number, z: number) => inInnerWell(x, z, 0.3)
/** tinggi anak tangga eskalator dalam di titik (x, z), atau null bila bukan di atas eskalator */
export const escalatorHeight = (x: number, z: number): number | null => innerEscHeight(x, z, CLEAR.ride)

/**
 * Alasan titik (x, y, z) TIDAK boleh ditempati NPC, atau null bila boleh. `y` = tinggi pijakan: −4,9 lantai Mataf, 0 lantai dasar, 5,25 mezanin, 10,5 lantai atas;
 * di antaranya hanya sah di atas jalan turun ke Mataf atau eskalator.
 */
export function blockedAt(x: number, y: number, z: number): string | null {
  // di atas Jembatan Ajyad, dari kakinya sampai melewati Pintu 3, di atas jalur timurnya, dan di atas ramp Syubaikah
  const j = layangHeight(x, z)
  if (j !== null && Math.abs(j - y) < 0.5 && (y > 0.5 || j < 0.5)) return layangHeight(x, z, CLEAR.wall) === null ? 'dinding tepi jembatan' : null
  if (y > 0.5 && y < UPPER_Y - 0.5) {
    if (Math.abs(y - MEZ_Y) < 0.3 && inMezanin(x, z)) return MEZ_RAILS.some(([a, b]) => distSeg(x, z, a, b) < CLEAR.rail) ? 'pagar mezanin' : null
    const h = escalatorHeight(x, z)
    return h === null ? 'melayang di luar eskalator' : Math.abs(h - y) > 0.5 ? 'tidak di permukaan eskalator' : null
  }
  if (y < -0.3 && y > MATAF_Y + 0.3) {
    const h = downHeight(x, z)
    return h === null ? 'melayang di luar jalan turun' : Math.abs(h - y) > 0.5 ? 'tidak di permukaan jalan turun' : null
  }
  if (inShaft(x, z, y)) return 'poros lift'
  if (y <= MATAF_Y + 0.3) {
    if (inKaabaOrHijr(x, z, 0.5)) return "Ka'bah atau Hijir Ismail"
    if (inBasemenFahd(x, z)) return basemenBlocked(x, z, CLEAR.wall, CLEAR.col)
    if (!inBasement(x, z)) return 'di luar lorong Mataf'
    if (BASE_WALLS.some(([a, b]) => distSeg(x, z, a, b) < CLEAR.wall)) return 'dinding lorong Mataf'
    if (nearColB(x, z, CLEAR.col)) return 'tiang'
    if (inPilarMataf(x, z, CLEAR.screen)) return 'pilar tepi Mataf'
    if (TAPAK.turun.some((q) => inPoly(x, z, q))) return 'jalan turun'
    return null
  }
  if (y <= 0.5) {
    if (inPoly(x, z, MATAF_POLY)) return 'tidak ada lantai (Mataf di bawahnya)'
    // anak tangga paling atas masih setinggi lantai
    if (inHole(x, z, 0) && Math.abs((downHeight(x, z) ?? 9) - y) > 0.35) return 'lubang jalan turun'
    if (distPoly(x, z, MATAF_POLY) < CLEAR.rail) return 'pagar tepi Mataf'
    if (GROUND_WALLS.some(([a, b]) => distSeg(x, z, a, b) < CLEAR.wall)) return 'dinding luar'
    const utara = kaBlocked(x, z, 0)
    if (utara) return utara
    if (inIsiKa(x, z, CLEAR.screen)) return 'sekat atau wadah Zamzam perluasan utara'
    if (inUtara(x, z, CLEAR.facility)) return 'kompleks utara'
    if (escBlockAt(x, z, 0.4)) return 'bangunan eskalator'
    if (inPortal(x, z, CLEAR.facility)) return 'portal gerbang'
    if (diMenara(x, z, 0, PAD_MENARA)) return 'menara'
    if (diUjungSafa(x, z, CLEAR.facility)) return 'ujung Safa'
    if (diMukaMasaa(x, z, CLEAR.facility)) return "muka luar Mas'a"
    if (nearCol(x, z, CLEAR.col)) return 'tiang'
    if (inPilarMataf(x, z, CLEAR.screen)) return 'pilar tepi Mataf'
    if (inFacility(x, z, CLEAR.facility)) return 'fasilitas'
    if (diTempatMinum(x, z, CLEAR.facility)) return 'tempat minum pelataran'
    if (inPier(x, z, CLEAR.screen)) return 'pilar lengkung lorong'
    if (inPilarLorong(x, z, CLEAR.screen)) return 'pilar lorong Mataf'
    if (inScreen(x, z, CLEAR.screen)) return 'sekat area salat'
    if (inCart(x, z, CLEAR.screen)) return 'kereta wadah Zamzam'
    if (inFence(x, z, CLEAR.screen)) return 'pagar kuningan'
    if (inLayanan(x, z, CLEAR.screen)) return 'sekat, kursi atau kereta layanan'
    // di bawah ramp orang bisa lewat begitu tingginya cukup; kolong tangga tertutup
    if (TAPAK.dasar.some((q) => inPoly(x, z, q)) || BELOK.some((q) => inPoly(x, z, q))) return 'tangga atau ramp'
    if (onEscBody(x, z, 0.1) || nearEscSide(x, z, CLEAR.screen)) return 'badan eskalator'
    if (MEZ_POSTS.some((p) => Math.hypot(p[0] - x, p[1] - z) < CLEAR.col)) return 'tiang mezanin'
    return null
  }
  if (!inPoly(x, z, RING_ROOF) && !inMainHall(x, z)) return kaBlocked(x, z, 1) ?? (inIsiKa2(x, z, CLEAR.screen) ? 'sekat atau wadah Zamzam lantai atas perluasan utara' : inFacility(x, z, CLEAR.facility, 1) ? 'fasilitas' : null)
  if (inHole(x, z)) return 'lubang tangga atau ramp'
  if (inEscalatorWell(x, z) && escalatorHeight(x, z) === null) return 'bukaan eskalator'
  if (TAPAK.atas.some((q) => inPoly(x, z, q))) return 'tangga ke atap'
  if (onEscBody(x, z, 0.1) || nearEscSide(x, z, CLEAR.screen)) return 'badan eskalator ke atap'
  if (UPPER_RAILS.some(([a, b]) => distSeg(x, z, a, b) < CLEAR.rail)) return 'pagar'
  if (nearPier(x, z, CLEAR.pier)) return 'kaki lengkung'
  if (nearPilaster(x, z, RELUNG.pilaster + CLEAR.screen)) return 'pilaster relung'
  if (nearTutup(x, z, 2.5) && relungAtas.tutup.some((t) => distSeg(x, z, t.a, t.b) < CLEAR.wall)) return 'jendela relung'
  if (nearCol2(x, z, CLEAR.col2)) return 'tiang lantai 2'
  if (inLayanan2(x, z, CLEAR.screen)) return 'sekat, kursi atau kereta layanan'
  return null
}

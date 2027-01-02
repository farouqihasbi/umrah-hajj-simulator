import { AISLES, MAIN_OUTER, RING_OUTER, distPoly, distSeg, hallColumns, inMainHall, inPoly, type Pt } from '../config/haram'
import { MEN_ROWS, PRAYER_NOTE, PRAYER_SECTORS, SAF_GAP, SLOT_GAP, STAND_BACK, WOMEN_FROM, qiblaYaw, safPoint, sectorSlots, type PrayerSector } from '../config/haramPrayer'
import { nearFahdClimb } from '../config/fahd'
import { INCLINES, rect } from '../config/haramStairs'
import { MAIN_LIFTS } from '../logic/haramLift'
import { FACILITIES, FACILITY_SIZE } from './haramFacilities'
import { KARPET, carpets, onCarpet, type Carpet } from './haramKarpet'
import { HARAM_NAV } from './haramNav'

/**
 * Tempat berdiri di saf dan siklus gerakan shalat jamaah NPC (master prompt V3 bagian 9).
 * - Hanya NPC yang shalat; pemain tidak. Yang diperagakan adalah shalat sunnah sendiri-sendiri, tanpa imam atau jadwal,
 *   karena waktu di permainan ini hanya pilihan suasana (config/timeOfDay.ts).
 * - Gerakan adalah PERAGAAN EDUKATIF yang disederhanakan, dengan tempo yang dipercepat; urutan turun ke sujud mengikuti klip `Salat` karakter utama.
 *   SIMULASI INI TIDAK MENGGANTIKAN IBADAH NYATA dan bukan tuntunan tata cara shalat; teks dan urutannya belum ditinjau pembimbing manasik.
 * - Saf pria di depan, saf wanita di belakang setelah beberapa saf kosong: penempatan simulasi.
 */
export interface PraySlot { zone: string; row: number; j: number; pos: Pt; ry: number; female: boolean }

const COLS = hallColumns()
const WALKS: [Pt, Pt][] = HARAM_NAV.edges.flatMap((e) => {
  const a = HARAM_NAV.nodes.find((n) => n.id === e.a), b = HARAM_NAV.nodes.find((n) => n.id === e.b)
  return a && b && !(a.floor ?? 0) && !(b.floor ?? 0) ? [[a.pos as Pt, b.pos as Pt] as [Pt, Pt]] : []
})
const PLACED = FACILITIES.filter((f) => !f.drawn)
/** jarak titik ke tapak fasilitas (persegi panjang berputar); 0 bila di dalam */
function footGap(f: (typeof FACILITIES)[number], x: number, z: number) {
  const { w, d } = FACILITY_SIZE[f.kind], dx = x - f.pos[0], dz = z - f.pos[1], lx = dx * Math.cos(f.ry) - dz * Math.sin(f.ry), lz = dx * Math.sin(f.ry) + dz * Math.cos(f.ry)
  return Math.hypot(Math.max(0, Math.abs(lx) - w / 2), Math.max(0, Math.abs(lz) - d / 2))
}
/** jarak bebas yang dijaga sebuah tempat shalat: dari garis tengah lorong, ruas jalan peta, tiang, fasilitas, dinding */
export const PRAY_CLEAR = { aisle: 7.5, walk: 3, col: 1.2, facility: 2, wall: 4, ring: 3, lift: 6 } as const
/** tempat ini boleh dipakai shalat: di ruang shalat, tidak di jalur orang lalu-lalang, tidak menempel tiang, fasilitas, tangga, ramp atau lift */
export function prayOk(x: number, z: number): boolean {
  if (!inMainHall(x, z) || distPoly(x, z, RING_OUTER) < PRAY_CLEAR.ring || distPoly(x, z, MAIN_OUTER) < PRAY_CLEAR.wall) return false
  if (AISLES.some(([a, b]) => distSeg(x, z, a, b) < PRAY_CLEAR.aisle) || WALKS.some(([a, b]) => distSeg(x, z, a, b) < PRAY_CLEAR.walk)) return false
  if (COLS.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < PRAY_CLEAR.col) || PLACED.some((f) => footGap(f, x, z) < PRAY_CLEAR.facility)) return false
  if (INCLINES.some((i) => inPoly(x, z, rect(i, -0.1, 1.1, 3)))) return false
  return !nearFahdClimb(x, z, 3) && MAIN_LIFTS.every((l) => Math.hypot(x - l.stand[0], z - l.stand[1]) >= PRAY_CLEAR.lift)
}

/** bagian lantai yang dipakai badan selama shalat, dari titik berdiri (meter): tumit, dahi saat sujud, dan setengah lebar bahu */
export const PRAY_BODY = { heel: -0.1, head: 0.975, side: 0.25 } as const
/** setengah celah antarlembar dalam satu saf (dianggap karpet); celahnya melebar 2 cm di sisi luar busur */
export const SEAM = KARPET.gap / 2 + 0.015
/** seluruh badan berada di atas karpet, diperiksa tiap 12 cm supaya celah di dekat tiang tidak terlewat */
export const bodyOnCarpet = (s: PrayerSector, row: number, j: number, list: Carpet[] = carpets()) => [PRAY_BODY.heel, PRAY_BODY.head].every((ahead) => [-1, -0.5, 0, 0.5, 1].every((side) => {
  const p = safPoint(s, row + (STAND_BACK - ahead) / SAF_GAP, j + (side * PRAY_BODY.side) / SLOT_GAP)
  return onCarpet(p[0], p[1], SEAM, list)
}))

/**
 * Tempat yang dipakai NPC di satu zona, berurutan: saf terdepan dulu, dari tengah saf ke tepi. Orang shalat sendiri-sendiri
 * berselang satu tempat (1,5 m), jadi `j` selalu genap. Tempat yang tidak lolos `ok` atau karpetnya tidak cukup untuk seluruh badan dilewati.
 */
export function zoneSlots(s: PrayerSector, female: boolean, ok = prayOk, list: Carpet[] = carpets()): PraySlot[] {
  const out: PraySlot[] = [], m = sectorSlots(s), rows = female ? [WOMEN_FROM, s.rows] : [0, MEN_ROWS]
  for (let row = rows[0]; row < rows[1]; row++) for (let k = 0; k <= m; k += 2) for (const j of k ? [k, -k] : [0]) {
    const mat = safPoint(s, row, j), pos = safPoint(s, row + STAND_BACK / SAF_GAP, j)
    if (ok(mat[0], mat[1]) && ok(pos[0], pos[1]) && bodyOnCarpet(s, row, j, list)) out.push({ zone: s.id, row, j, pos, ry: qiblaYaw(pos[0], pos[1]), female })
  }
  return out
}
const SLOTS = PRAYER_SECTORS.map((s) => ({ men: zoneSlots(s, false), women: zoneSlots(s, true) }))
/** jumlah tempat yang tersedia untuk NPC di semua zona */
export const PRAY_CAPACITY = SLOTS.reduce((n, z) => n + z.men.length + z.women.length, 0)
/**
 * Tempat untuk `count` orang: dibagi rata ke semua zona, kira-kira sepertiganya wanita. Urutannya tetap, jadi orang ke-i selalu
 * mendapat tempat yang sama dan tidak ada dua orang di satu tempat.
 */
export function praySlots(count: number): PraySlot[] {
  const out: PraySlot[] = [], used = SLOTS.map(() => ({ men: 0, women: 0 }))
  for (let i = 0; out.length < count && i < count * 4 + PRAYER_SECTORS.length * 2; i++) {
    const z = i % SLOTS.length, turn = Math.floor(i / SLOTS.length), key = turn % 3 === 2 ? 'women' : 'men'
    const slot = SLOTS[z][key][used[z][key]] ?? SLOTS[z][key === 'men' ? 'women' : 'men'][used[z][key === 'men' ? 'women' : 'men']]
    if (!slot) continue
    used[z][slot.female ? 'women' : 'men']++
    out.push(slot)
  }
  return out
}

export type PrayStep = 'qiyam' | 'ruku' | 'itidal' | 'sujud' | 'duduk' | 'tasyahud' | 'jeda'
export const PRAY_STEP_LABEL: Record<PrayStep, string> = { qiyam: 'Berdiri', ruku: "Ruku'", itidal: "I'tidal (berdiri kembali)", sujud: 'Sujud', duduk: 'Duduk di antara dua sujud', tasyahud: 'Duduk tasyahud', jeda: 'Duduk sejenak' }
/**
 * Sikap badan tiap gerakan (peragaan yang disederhanakan): `bend` = badan membungkuk ke depan dari pinggul, `leg` = paha diayun dari pinggul
 * (negatif = ke depan), `knee` = lutut terlipat, `arm` = lengan diayun dari bahu (negatif = ke depan), semuanya radian;
 * `fold` = 1 bila kedua tangan bersedekap di dada.
 */
export interface PrayBody { bend: number; leg: number; arm: number; knee: number; fold: number }
export const PRAY_POSE: Record<PrayStep, PrayBody> = {
  qiyam: { bend: 0, leg: 0, arm: -0.12, knee: 0, fold: 1 }, itidal: { bend: 0, leg: 0, arm: 0, knee: 0, fold: 0 },
  ruku: { bend: 1.4, leg: 0, arm: -0.8, knee: 0, fold: 0 },
  sujud: { bend: 2.265, leg: -0.02, arm: -0.9, knee: 1.78, fold: 0 },
  duduk: { bend: 0.06, leg: -1.24, arm: -0.35, knee: 2.8, fold: 0 }, tasyahud: { bend: 0.06, leg: -1.24, arm: -0.35, knee: 2.8, fold: 0 }, jeda: { bend: 0.1, leg: -1.24, arm: -0.3, knee: 2.8, fold: 0 },
}
/** tambahan saat sujud pada kerumunan (radian, dari sumbu kiri-kanan): siku menekuk ke belakang sebanding dengan condongnya badan (mulai `from`, penuh saat sujud)
 * supaya telapak tangan diam di lantai selama dahi turun, dan leher menengadah supaya dahi yang menempel, bukan ubun-ubun. Ujinya di crowdModel.test.ts */
export const SUJUD_ARM = { elbow: -1.65, neck: -0.35, from: 1.5 }
/** sedekap kerumunan (radian): lengan bawah diputar ke tengah badan, yang kanan lebih ke depan supaya telapak kanan berada di atas tangan kiri; `hand` = tekukan pergelangan supaya telapaknya melintang di dada. PERKIRAAN */
export const FOLD_ARM = { left: 1.3, right: 0.9, hand: 0.45 }
const smooth = (k: number) => k * k * (3 - 2 * k)
const RAKAAT: [PrayStep, number][] = [['qiyam', 9], ['ruku', 3], ['itidal', 2], ['sujud', 3], ['duduk', 2.5], ['sujud', 3]]
/** satu putaran: dua rakaat, duduk tasyahud, lalu duduk sejenak sebelum berdiri lagi (lama tiap gerakan dalam detik, dipercepat) */
export const PRAY_CYCLE: [PrayStep, number][] = [...RAKAAT, ...RAKAAT, ['tasyahud', 8], ['jeda', 7]]
export const PRAY_LEN = PRAY_CYCLE.reduce((n, [, d]) => n + d, 0)
/** lama peralihan antargerakan (detik) */
export const PRAY_BLEND = 1.4
/**
 * Turun ke sujud: badan condong dulu, lalu lutut dan telapak tangan tiba di lantai, dahi paling akhir; bangkit dari sujud kebalikannya.
 * [bagian dari lama peralihan, sikap], dari klip `Salat` karakter utama pada detik 8,7 dan 9,0 (turunnya mulai 8,0 dan selesai 9,4).
 */
const LOWERING: [number, PrayBody][] = [[0.5, { bend: 1.78, leg: -0.5, arm: -1.26, knee: 1.39, fold: 0 }], [0.72, { bend: 1.87, leg: -0.06, arm: -0.79, knee: 1.83, fold: 0 }]]
/** titik-titik yang dilalui tiap peralihan, urut dengan PRAY_CYCLE */
const PATHS = PRAY_CYCLE.map(([step], i): [number, PrayBody][] => {
  const prev = PRAY_CYCLE[(i + PRAY_CYCLE.length - 1) % PRAY_CYCLE.length][0]
  const via: [number, PrayBody][] = step === 'sujud' && prev === 'itidal' ? LOWERING : step === 'qiyam' && prev === 'sujud' ? LOWERING.map(([k, q]): [number, PrayBody] => [1 - k, q]).reverse() : []
  return [[0, PRAY_POSE[prev]], ...via, [1, PRAY_POSE[step]]]
})
/** nilai yang mulus melalui titik-titik `path`: diam di kedua ujung dan tidak pernah melampaui titiknya (kubik monoton) */
function through(path: [number, PrayBody][], key: keyof PrayBody, k: number): number {
  let i = 0
  while (i < path.length - 2 && k > path[i + 1][0]) i++
  const rise = (j: number) => (path[j + 1][1][key] - path[j][1][key]) / (path[j + 1][0] - path[j][0])
  const slope = (j: number) => { if (j < 1 || j > path.length - 2) return 0; const a = rise(j - 1), b = rise(j); return a * b > 0 ? (3 * a * b) / (a + b) : 0 }
  const h = path[i + 1][0] - path[i][0], s = (k - path[i][0]) / h, p = rise(i) * h, a = slope(i) * h, b = slope(i + 1) * h
  return path[i][1][key] + s * (a + s * (3 * p - 2 * a - b + s * (a + b - 2 * p)))
}
/** kaki model karakter (meter): [tinggi, ke depan] dari sendi di atasnya untuk lutut, pergelangan, dan pangkal jari; lalu tinggi ketiganya saat menempel di lantai */
const THIGH = [-0.41, 0.008], SHIN = [-0.39, -0.03], FOOT = [-0.071, 0.14], FLOOR = { knee: 0.065, ankle: 0.085, toe: 0.014 }
/** telapak kaki: tumit terangkat sebesar setengah lipatan kakinya (bertumpu pada pangkal jari); saat duduk punggung kakinya rebah sejauh `turn`, mulai dan selesai pada lipatan lutut ini (radian) */
export const FOOT_LAID = { from: 1.8, to: 2.7, turn: 1.15 }
const height = ([y, z]: number[], a: number) => y * Math.cos(a) - z * Math.sin(a), ahead = ([y, z]: number[], a: number) => y * Math.sin(a) + z * Math.cos(a)
/** turunnya badan supaya lutut atau kaki tepat menyentuh lantai */
export function prayDrop(leg: number, knee: number): number {
  const laid = smooth(Math.min(1, Math.max(0, (knee - FOOT_LAID.from) / (FOOT_LAID.to - FOOT_LAID.from))))
  const foot = FLOOR.ankle * laid + (FLOOR.toe - height(FOOT, (leg + knee) / 2)) * (1 - laid)
  return Math.min(0, Math.max(FLOOR.knee, foot - height(SHIN, leg + knee)) - height(THIGH, leg) + THIGH[0] + SHIN[0] - FLOOR.ankle)
}
/** majunya badan supaya pangkal jari kaki tetap di tempat berdirinya */
export const prayShift = (leg: number, knee: number): number =>
  THIGH[1] + SHIN[1] + FOOT[1] - ahead(THIGH, leg) - ahead(SHIN, leg + knee) - ahead(FOOT, (leg + knee) / 2)

export interface PrayTiming { /** selisih waktu mulai (detik) */ off: number; /** kecepatan relatif */ tempo: number; /** duduk saja (berzikir atau membaca), tidak shalat */ sit: boolean }
export interface PrayPose extends PrayBody { step: PrayStep }
/** sikap badan seorang jamaah pada detik `t`: fungsi murni dari waktu */
export function prayPose(p: PrayTiming, t: number, out: PrayPose): PrayPose {
  let i = PRAY_CYCLE.length - 1, k = 1   // yang hanya duduk: sikap penutup putaran (jeda)
  if (!p.sit) {
    let u = (((t * p.tempo + p.off) % PRAY_LEN) + PRAY_LEN) % PRAY_LEN
    for (i = 0; u >= PRAY_CYCLE[i][1]; i++) u -= PRAY_CYCLE[i][1]
    k = Math.min(1, u / PRAY_BLEND)
  }
  out.step = PRAY_CYCLE[i][0]
  for (const key of ['bend', 'leg', 'arm', 'knee', 'fold'] as const) out[key] = through(PATHS[i], key, k)
  return out
}

/** bagian jamaah yang berada di zona shalat bila waktu tidak diberikan (dunia yang tidak punya pilihan waktu) */
export const PRAY_SHARE = 0.08
export { PRAYER_NOTE }

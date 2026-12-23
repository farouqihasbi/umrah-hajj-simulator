import type { Pt } from '../../config/haram'
import { inPoly } from '../../config/haram'
import { HAJI, HAJI_BOUNDS, type HajiZone } from '../../data/haji'
import { JAMARAT, MINA_DALAM, MINA_LUAR, RAHMAH, type Rect5 } from '../../data/masyairOsm'
import { along, type Mod, type ModSpec } from '../haram/modules'

/** Penataan modul Masyair (public/assets/buildings/masyair.glb, tools/blender/build_tahap5.py). Data murni; tabrakan ada di render/masyair/Masyair.tsx. */
export type MasyairModName = 'tenda' | 'tenda_arafah' | 'jumrah' | 'kolom' | 'tepi' | 'kanopi' | 'tiang_kanopi' | 'eskalator' | 'gunung' | 'jabal_rahmah' | 'lampu_jalan'
  | 'papan_mina' | 'papan_muzdalifah' | 'papan_arafah' | 'pohon' | 'tikar' | 'kerikil' | 'dinding_masjid' | 'menara_masyair' | 'kubah_masyair'
const PAPAN: ModSpec = { lod: [40, 90], r: 5.9, cy: 4 }
export const MASYAIR_MODULES: Record<MasyairModName, ModSpec> = {
  tenda: { lod: [24, 75], r: 6.6, cy: 3 }, tenda_arafah: { lod: [26, 80], r: 8, cy: 2.6 },
  jumrah: { lod: [45, 130], r: 19.6, cy: 5.6 }, kolom: { lod: [26, 80], r: 6.5, cy: 5.6 }, tepi: { lod: [22, 70], r: 4.5, cy: -0.3 },
  kanopi: { lod: [110, 260], r: 5, cy: 9 }, tiang_kanopi: { lod: [40, 110], r: 7.3, cy: 7.2 }, eskalator: { lod: [110, 260], r: 34, cy: 26 },
  gunung: { lod: [190, 420], r: 144, cy: 30 }, jabal_rahmah: { lod: [170, 420], r: 134, cy: 32 }, lampu_jalan: { lod: [20, 60], r: 6.4, cy: 5.9 },
  papan_mina: PAPAN, papan_muzdalifah: PAPAN, papan_arafah: PAPAN,
  pohon: { lod: [24, 70], r: 5.2, cy: 3.6 }, tikar: { lod: [14, 45], r: 1.3, cy: 0.1 }, kerikil: { lod: [7, 20], r: 1.1, cy: 0 },
  dinding_masjid: { lod: [32, 110], r: 5.9, cy: 5 }, menara_masyair: { lod: [90, 240], r: 31, cy: 30 }, kubah_masyair: { lod: [30, 90], r: 1.5, cy: 0.7 },
}

/** satu petak tenda peta diisi modul 8 × 8 m berjajar; ukuran modul disesuaikan sedikit supaya pas dengan petaknya */
export function fillTents(rects: Rect5[], w = 8, d = 8): Mod[] {
  const out: Mod[] = []
  for (const [cx, cz, L, W, ry] of rects) {
    const nx = Math.max(1, Math.round(L / w)), nz = Math.max(1, Math.round(W / d)), sx = L / nx, sz = W / nz, c = Math.cos(ry), s = Math.sin(ry), h = Math.min(1.1, Math.max(0.8, Math.min(sx / w, sz / d)))
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const u = -L / 2 + (i + 0.5) * sx, v = -W / 2 + (j + 0.5) * sz
      out.push({ p: [cx + u * c + v * s, 0, cz - u * s + v * c], ry: ry + (j < nz / 2 && nz > 1 ? Math.PI : 0), s: [sx / w, h, sz / d] })
    }
  }
  return out
}
export const minaTents = () => fillTents(MINA_DALAM)
export const minaFar = () => fillTents(MINA_LUAR)
/** tenda rombongan (tujuan misi): modul tenda Arafah yang diperbesar, muka di z = tujuan − 4,5 */
export const groupTent = ([x, z]: Pt): Mod[] => [{ p: [x, 0, z - 9], s: [16 / 12, 1.25, 9 / 8] }]

// ---------- Arafah
/** letak Jabal Rahmah dan sudut baratdaya Masjid Namirah di permainan; aslinya berjarak sekitar 1,9 km */
export const RAHMAH_AT: Pt = [-140, -120], NAMIRAH_BOX = { x0: 45, x1: 385, z0: -250, z1: -10 }
export const rahmahPoly = (): Pt[] => RAHMAH.map(([x, z]) => [x + RAHMAH_AT[0], z + RAHMAH_AT[1]])
export const rahmahHill = (): Mod[] => [{ p: [RAHMAH_AT[0], 0, RAHMAH_AT[1]] }]
/** blok tenda Arafah: pusat, panjang, lebar. Tata letaknya estimasi */
export const ARAFAH_BLOCKS: Rect5[] = [
  [-190, 40, 144, 24, 0], [-190, 84, 144, 24, 0], [-92, 40, 36, 24, 0], [-92, 84, 36, 24, 0], [-40, 84, 36, 24, 0],
  [150, 52, 144, 24, 0], [150, 92, 144, 24, 0], [262, 52, 48, 24, 0], [262, 92, 48, 24, 0], [46, 78, 36, 24, 0],
  [14, -60, 36, 48, 0], [14, -120, 36, 48, 0], [14, -180, 36, 48, 0], [14, -236, 36, 40, 0],
]
export const ARAFAH_FAR: Rect5[] = [-3, -2, -1, 0, 1, 2, 3].flatMap((i): Rect5[] => [[i * 110, 178, 96, 24, 0], [i * 110, 214, 96, 24, 0], [i * 110, -300, 96, 24, 0], [i * 110, -340, 96, 24, 0]]).concat([-1, 0, 1, 2].flatMap((i): Rect5[] => [[-350, i * 60 - 60, 72, 40, 0], [-440, i * 60 - 60, 72, 40, 0]]))
export const arafahTents = () => fillTents(ARAFAH_BLOCKS, 12, 8)
export const arafahFar = () => fillTents(ARAFAH_FAR, 12, 8)

// ---------- masjid dari petak dinding
export interface Box4 { x0: number; x1: number; z0: number; z1: number }
export const corners = (b: Box4): Pt[] => [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]]
const ring = (p: Pt[]): [Pt, Pt][] => p.map((a, i) => [a, p[(i + 1) % p.length]])
export const mosqueWalls = (b: Box4, h: number): Mod[] => along(ring(corners(b)), 6, 0, h / 10, corners(b))
export const NAMIRAH_H = 13, HARAM_H = 9
/** enam menara 60 m (sudut dan tengah sisi panjang) dan tiga kubah; letaknya estimasi */
export function namirah(): { towers: Mod[]; domes: Mod[] } {
  const b = NAMIRAH_BOX, m = (b.x0 + b.x1) / 2
  return { towers: ([[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1], [m, b.z0], [m, b.z1]] as Pt[]).map(([x, z]) => ({ p: [x, 0, z] })), domes: [-70, 0, 70].map((d) => ({ p: [m + d, NAMIRAH_H, b.z1 - 45], s: [14, 14, 14] })) }
}
/** Masjid Masy'aril Haram 90 × 56 m dengan dua menara 32 m */
export const HARAM_BOX: Box4 = { x0: -135, x1: -45, z0: -110, z1: -54 }
export function haramMosque(): { towers: Mod[]; domes: Mod[] } {
  const b = HARAM_BOX, k = 32 / 60
  return { towers: [b.x0, b.x1].map((x) => ({ p: [x, 0, b.z1], s: [k, k, k] })), domes: [{ p: [(b.x0 + b.x1) / 2, HARAM_H, (b.z0 + b.z1) / 2], s: [9, 9, 9] }] }
}

// ---------- Muzdalifah: tikar rombongan berbaris di tanah lapang dan kerikil di sekitarnya
export const mats = (): Mod[] => [-108, -84, -60, -36, 22, 46, 70, 94].flatMap((x0) => [-30, -14, 2, 34, 50, 66].flatMap((z0) => Array.from({ length: 10 }, (_, i): Mod => ({ p: [x0 + (i % 5) * 2.4, 0, z0 + Math.floor(i / 5) * 1.8], ry: ((i * 7) % 3 - 1) * 0.05 }))))
export const pebbles = (): Mod[] => Array.from({ length: 240 }, (_, i): Mod => ({ p: i < 60 ? [((i * 37) % 23) - 11, 0.02, 20 + ((i * 53) % 19) - 9] : [((i * 53) % 271) - 135, 0.02, ((i * 97) % 231) - 115], ry: i, s: [1.4, 1, 1.4] }))

// ---------- Jamarat
export const STOREY = 12
/** permukaan empat lantai jembatan di atas lantai dasar */
export const DECKS = [1, 2, 3, 4].map((k) => k * STOREY)
const DECK = JAMARAT.jembatan as Pt[]
export const jumrahMods = (): Mod[] => JAMARAT.jumrah.flatMap(([x, z]) => [0, ...DECKS].map((y): Mod => ({ p: [x, y, z] })))
export const deckEdges = (): Mod[] => DECKS.flatMap((y) => along(ring(DECK), 8, y, 1, DECK))
/** titik di dalam garis lantai, 6 m dari tepinya, tiap 24 m. Lantai dibuat bebas kolom di tengah; jalur rute dari halte (x = 0) selalu terbuka */
export function columnPoints(): Pt[] {
  const out: Pt[] = []
  for (const s of [1, -1]) for (let x = -276; x <= 216; x += 24) {
    let edge: number | null = null
    for (let z = 0; Math.abs(z) < 90; z += s) if (!inPoly(x, z, DECK)) { edge = z; break }
    if (edge === null || Math.abs(edge) < 14) continue
    const z = edge - s * 6
    if (inPoly(x, z, DECK) && !JAMARAT.jumrah.some(([jx, jz]) => ((x - jx) / 23) ** 2 + ((z - jz) / 13) ** 2 < 1)) out.push([x, z])
  }
  return out
}
/** tiang di bawah jalan lengkung */
export function armPoints(): Pt[] {
  const out: Pt[] = []
  for (const p of JAMARAT.lengan as Pt[][]) for (let x = -420; x <= 300; x += 28) for (let z = -290; z <= 260; z += 28) if ([[4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => inPoly(x + a, z + b, p)) && !inPoly(x, z, DECK)) out.push([x, z])
  return out
}
export const columns = (): Mod[] => [...columnPoints().flatMap(([x, z]) => [0, 1, 2, 3].map((k): Mod => ({ p: [x, k * STOREY, z] }))), ...armPoints().flatMap(([x, z]) => [0, 1].map((k): Mod => ({ p: [x, k * STOREY, z] })))]
export const canopies = (): Mod[] => JAMARAT.kanopi.map(([x, z, L, W, ry]): Mod => ({ p: [x, DECKS[3], z], ry, s: [L, 1.15, W] }))
export const canopyPoles = (): Mod[] => JAMARAT.kanopi.flatMap(([x, z, L, , ry]) => [-0.27, 0, 0.27].map((k): Mod => ({ p: [x + Math.cos(ry) * k * L, DECKS[3], z - Math.sin(ry) * k * L], s: [1, 1.15, 1] })))
export const towers = (): Mod[] => JAMARAT.eskalator.map(([x, z, r]): Mod => ({ p: [x, 0, z], s: [r / 19.9, 1, r / 19.9] }))
/** jalan lengkung yang naik ke jembatan: digambar datar setinggi lantai kedua */
export const armEdges = (): Mod[] => JAMARAT.lengan.flatMap((p) => along(ring(p as Pt[]), 8, DECKS[1], 1, p as Pt[]))

// ---------- bersama
const G = (list: [number, number, number, number, number][]): Mod[] => list.map(([x, z, ry, sx, sy]) => ({ p: [x, 0, z], ry, s: [sx, sy, sx] }))
export const HILLS = {
  mina: G([[-330, -430, 0.2, 1.3, 1.3], [-60, -470, 3.2, 1.5, 1.6], [230, -450, 0.1, 1.4, 1.4], [480, -330, 0.6, 1.3, 1.5], [-520, -180, 1.4, 1.2, 1.2], [-260, 430, 3.3, 1.3, 1.1], [60, 460, 0.1, 1.4, 1.2], [360, 420, 3, 1.3, 1.3]]),
  arafah: G([[-420, -620, 0.1, 1.6, 0.9], [40, -680, 3.1, 1.9, 1.1], [470, -640, 0.2, 1.7, 1], [720, -200, 1.5, 1.5, 0.8]]),
  muzdalifah: G([[-300, -330, 0.2, 1.4, 1.1], [20, -370, 3.2, 1.6, 1.3], [320, -320, 0.1, 1.4, 1.2], [-380, 60, 1.5, 1.2, 0.9], [390, 90, 1.7, 1.2, 1]]),
  jamarat: G([[-260, -430, 0.1, 1.4, 1.6], [90, -470, 3.1, 1.5, 1.8], [470, -330, 0.5, 1.4, 1.5], [-640, -150, 1.4, 1.3, 1.4], [-120, 440, 3.2, 1.4, 1.4], [330, 420, 0, 1.4, 1.5]]),
}
const lampRow = (xs: number[], zs: number[]): Mod[] => xs.flatMap((x) => zs.map((z): Mod => ({ p: [x, 0, z] })))
export const LAMPS = {
  mina: lampRow([-20, 14], [28, 58, 88]).concat(lampRow([-130, -90, -50, 40, 80, 120], [112])),
  arafah: lampRow([-250, -210, -170, -130, -90, -50, 36, 90, 140, 190, 240], [18, 108]).concat(lampRow([-14], [30, 62])),
  muzdalifah: lampRow([-120, -74, -26, 14, 60, 108], [-44, -4, 26, 82]),
  jamarat: lampRow([-260, -200, -140, -80, -24, 24, 80, 140, 200], [94]).concat(lampRow([-240, -160, -80, 0, 80, 160], [-84])),
}
/** pohon mimba peneduh Arafah; letaknya estimasi */
export const TREES: Pt[] = [[-150, 14], [-60, 20], [22, 40], [40, 24], [120, 28], [200, 28], [-262, 62], [-14, 104], [100, 72], [-70, 104], [-200, 14], [250, 24], [-240, 14], [-118, 62], [70, 72], [230, 72], [-160, 62], [-38, 62], [-262, 20], [165, 24]]
export const trees = (): Mod[] => TREES.map(([x, z], i): Mod => { const k = 0.85 + ((i * 7) % 5) * 0.08; return { p: [x, 0, z], ry: i * 1.9, s: [k, k, k] } })
/** papan batas kawasan di dekat halte */
export const BOARD_AT: Pt = [-34, 104]
export const board = (): Mod[] => [{ p: [BOARD_AT[0], 0, BOARD_AT[1]], ry: 0 }]

/** jamaah diam di tiap kawasan: x, z, arah hadap, langkah shalat (kosong = berdiri) */
export type Stand = [number, number, number, ('duduk' | undefined)?]
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
export function people(zone: keyof typeof HAJI_BOUNDS, count: number): Stand[] {
  const out: Stand[] = [], free = (x: number, z: number) => Math.abs(x) > 2.6 || z < 20
  for (let i = 0; out.length < count && i < count * 6; i++) {
    const a = rnd(i, 1), b = rnd(i, 2), c = rnd(i, 3)
    if (zone === 'jamarat') {                                 // mengelilingi bak, menghadap tugu; sisi selatan di titik tujuan dibiarkan kosong
      const [jx, jz] = JAMARAT.jumrah[i % 3], t = a * 6.283, k = 1.06 + b * 0.35, x = jx + Math.sin(t) * 18.5 * k, z = jz + Math.cos(t) * 9 * k
      if (z > jz && Math.abs(x - jx) < 3.5) continue
      out.push([x, z, Math.atan2(jx - x, jz - z)])
    } else if (zone === 'muzdalifah') { const m = MATS[Math.floor(a * MATS.length)]; out.push([m.p[0] + (b - 0.5) * 0.8, m.p[2], Math.PI + (c - 0.5) * 0.8, 'duduk']) }
    else if (zone === 'arafah') {                             // berdiri dan duduk berdoa di kaki Jabal Rahmah dan di depan tenda
      const near = i % 5 < 3, x = near ? HAJI.rahmah[0] + (a - 0.5) * 76 : HAJI.wukuf[0] + (a - 0.5) * 34, z = near ? HAJI.rahmah[1] + 3 + b * 24 : HAJI.wukuf[1] + 4 + b * 14
      if (Math.hypot(x - HAJI.rahmah[0], z - HAJI.rahmah[1]) < 3 || Math.hypot(x - HAJI.wukuf[0], z - HAJI.wukuf[1]) < 3 || inPoly(x, z - 4, RAHMAH_POLY)) continue
      out.push([x, z, Math.PI + (c - 0.5) * 0.9, i % 3 ? undefined : 'duduk'])
    } else { const x = (a - 0.5) * 44, z = 8 + b * 92; if (free(x, z) && !(x < -14 && z < 40) && !MINA_DALAM.some((r) => Math.hypot(x - r[0], z - r[1]) < Math.max(r[2], r[3]) / 2 + 2)) out.push([x, z, c * 6.283]) }
  }
  return out
}
const MATS = mats(), RAHMAH_POLY = rahmahPoly()

const rectPoly = ([cx, cz, L, W, ry]: Rect5): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Pt[]).map(([a, b]) => { const u = (a * L) / 2, v = (b * W) / 2, c = Math.cos(ry), s = Math.sin(ry); return [cx + u * c + v * s, cz - u * s + v * c] })
/** bentuk bangunan untuk peta kecil */
export function hajiMap(zone: HajiZone): { c: string; p: Pt[] }[] {
  if (zone === 'mina') return MINA_DALAM.map((r) => ({ c: '#f4f1e8', p: rectPoly(r) }))
  if (zone === 'arafah') return [...ARAFAH_BLOCKS.map((r) => ({ c: '#f4f1e8', p: rectPoly(r) })), { c: '#8c6d52', p: RAHMAH_POLY }, { c: '#c2a868', p: corners(NAMIRAH_BOX) }]
  if (zone === 'muzdalifah') return [{ c: '#c2a868', p: corners(HARAM_BOX) }]
  return [{ c: '#e2ddd0', p: DECK }, ...JAMARAT.jumrah.map(([x, z]) => ({ c: '#6d665a', p: Array.from({ length: 16 }, (_, i): Pt => [x + Math.cos((i * Math.PI) / 8) * 18, z + Math.sin((i * Math.PI) / 8) * 9]) }))]
}

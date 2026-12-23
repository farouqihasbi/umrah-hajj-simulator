import { HIJR, KAABA } from '../config/world'
import { KB_BY_ID } from '../data/kb'

/**
 * Mutawwif pendamping di Masjidil Haram (fungsi murni): di mana ia berdiri, bagaimana ia menyusul pemain, dan apa
 * yang ia sampaikan di tiap tahap.
 *
 * - Tawaf yang melewati bagian dalam Hijir Ismail tidak sah. Karena itu pendamping TIDAK PERNAH berada di dalam
 *   Ka'bah atau di dalam area Hijir Ismail (termasuk dindingnya): setiap posisi yang dihasilkan modul ini melewati `safe`.
 * - Semua kalimat pendamping adalah kalimat knowledge base (`data/kb.ts`), tanpa materi baru.
 * - Pendamping tidak punya tabrakan dan tidak mengubah hitungan tawaf, sa'i, atau status ihram.
 */
export type Pt = [number, number]

const cos = Math.cos(KAABA.yaw), sin = Math.sin(KAABA.yaw)
/** titik dunia → koordinat lokal Ka'bah (kebalikan `kaabaToWorld`) */
export const worldToKaaba = (x: number, z: number): Pt => [x * cos - z * sin, x * sin + z * cos]

/** kotak terlarang dalam koordinat lokal Ka'bah: bangunan Ka'bah, dan Hijir Ismail beserta dinding dan celahnya */
const KAABA_BOX = { x: KAABA.sizeX / 2, z0: -KAABA.sizeZ / 2, z1: KAABA.sizeZ / 2 }
const HIJR_BOX = { x: HIJR.halfWidth + HIJR.wallThickness / 2, z0: -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness), z1: -KAABA.sizeZ / 2 }
/** jarak aman tambahan dari dinding (meter) */
export const CLEAR = 0.6
/** di dalam Ka'bah atau Hijir Ismail (termasuk dindingnya), diperluas `margin` meter */
export function forbidden(x: number, z: number, margin = 0): boolean {
  const [lx, lz] = worldToKaaba(x, z)
  const inBox = (b: { x: number; z0: number; z1: number }) => Math.abs(lx) <= b.x + margin && lz >= b.z0 - margin && lz <= b.z1 + margin
  return inBox(KAABA_BOX) || inBox(HIJR_BOX)
}
/** jari-jari dari pusat Ka'bah yang pasti berada di luar kedua kotak terlarang beserta jarak amannya */
export const SAFE_RADIUS = Math.hypot(HIJR_BOX.x + CLEAR, -HIJR_BOX.z0 + CLEAR) + 0.1
/** titik aman terdekat ke arah luar: bila titik berada di area terlarang, ia digeser menjauhi pusat Ka'bah sampai keluar */
export function safe(p: Pt): Pt {
  if (!forbidden(p[0], p[1], CLEAR)) return p
  const r = Math.hypot(p[0], p[1])
  // tepat di pusat tidak punya arah: keluar ke timur (arah Hajar Aswad)
  const ux = r < 1e-6 ? 1 : p[0] / r, uz = r < 1e-6 ? 0 : p[1] / r
  for (let d = Math.max(r, 0.5); d < SAFE_RADIUS; d += 0.25) if (!forbidden(ux * d, uz * d, CLEAR)) return [ux * d, uz * d]
  return [ux * SAFE_RADIUS, uz * SAFE_RADIUS]
}

export const COMPANION = { side: 1.5, back: 1.1, speed: 7.5, snap: 28, arrive: 0.3 } as const
/**
 * Tempat pendamping berdiri: di sisi kanan-belakang pemain menurut arah jalannya (`heading` = atan2(dx, dz)).
 * Saat tawaf (berlawanan arah jarum jam, Ka'bah di kiri) sisi kanan adalah sisi luar, menjauhi Ka'bah.
 */
export function companionTarget(player: Pt, heading: number): Pt {
  const fx = Math.sin(heading), fz = Math.cos(heading)
  return safe([player[0] - Math.cos(heading) * COMPANION.side - fx * COMPANION.back, player[1] + Math.sin(heading) * COMPANION.side - fz * COMPANION.back])
}
/** satu langkah pendamping menuju tempatnya; terlalu jauh (pemain berpindah tempat) → langsung menyusul. Hasilnya selalu aman. */
export function companionStep(pos: Pt, target: Pt, dt: number): { pos: Pt; moving: boolean } {
  const goal = safe(target)
  const dx = goal[0] - pos[0], dz = goal[1] - pos[1], d = Math.hypot(dx, dz)
  if (d > COMPANION.snap) return { pos: goal, moving: false }
  if (d < COMPANION.arrive) return { pos: safe(pos), moving: false }
  const k = Math.min(1, (COMPANION.speed * Math.max(0, dt)) / d)
  return { pos: safe([pos[0] + dx * k, pos[1] + dz * k]), moving: true }
}

/** mode yang punya mutawwif pendamping: umrah dan latihan sa'i di Masjidil Haram (dunia Makkah yang lama) */
export const hasCompanion = (mode: string, role: string): boolean => role === 'jamaah' && (mode === 'umrah' || mode === 'sai' || mode === 'jelajah')

const K = KB_BY_ID
export type CompanionCue = 'toStart' | 'tawaf' | 'maqam' | 'zamzam' | 'toSafa' | 'sai' | 'hijau' | 'tahallul'
/** kalimat pendamping di tiap tahap: semuanya kalimat knowledge base */
export const COMPANION_LINES: Record<CompanionCue, { topic: string; text: string }> = {
  toStart: { topic: 'tawaf', text: K.tawaf.points[0] },
  tawaf: { topic: 'tawaf', text: K.tawaf.summary },
  maqam: { topic: 'tawaf', text: K.tawaf.points[5] },
  zamzam: { topic: 'adabHaram', text: K.adabHaram.summary },
  toSafa: { topic: 'sai', text: K.sai.summary },
  sai: { topic: 'sai', text: K.sai.points[0] },
  hijau: { topic: 'sai', text: K.sai.points[1] },
  tahallul: { topic: 'tahallul', text: K.tahallul.summary },
}
/** kalimat mutawwif saat pemain hendak melintas di depan jamaah yang sedang shalat (topik adab di Masjidil Haram, belum ditinjau) */
export const PRAY_ADAB = { topic: 'adabHaram', text: K.adabHaram.points[4] }
/** isyarat yang berlaku untuk fase permainan; di area lampu hijau saat sa'i dipakai kalimat lampu hijau */
export function companionCue(phase: string, inGreen: boolean): CompanionCue | null {
  if (phase === 'sai') return inGreen ? 'hijau' : 'sai'
  return phase in COMPANION_LINES && phase !== 'hijau' ? (phase as CompanionCue) : null
}

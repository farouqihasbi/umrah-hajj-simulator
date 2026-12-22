/**
 * Sistem role pemain. Role dalam permainan hanya menentukan mode dan fitur permainan yang ditawarkan;
 * role ini TIDAK memberi hak apa pun pada sistem Kloterin.id dan tidak memuat data jamaah sungguhan.
 */
import { MANAGER_TASKS } from './manager'

export type RoleId = 'jamaah' | 'explorer' | 'tourleader' | 'mutawwif' | 'manager'
export interface RoleDef { id: RoleId; name: string; tagline: string; /** sudah bisa dimainkan */ available: boolean; /** mode permainan yang boleh dimulai role ini */ modes: string[] }

export const ROLES: RoleDef[] = [
  { id: 'jamaah', name: 'Jamaah', tagline: 'Menjalani perjalanan umrah dan latihan haji lewat misi berurutan.', available: true,
    modes: ['nabawi', 'hari1', 'tibaJed', 'tibaMed', 'umrah', 'jelajah', 'sai', 'madinah', 'quba', 'belanja', 'interior', 'haji', 'zamzam', 'miqat', 'keMakkah', 'kereta', 'ziarahMk', 'ziarahMd'] },
  { id: 'explorer', name: 'Explorer', tagline: 'Menjelajah Makkah, Madinah, dan kawasan haji tanpa misi wajib.', available: true,
    modes: ['free', 'makkahFree', 'madinahFree'] },
  { id: 'tourleader', name: 'Tour Leader', tagline: 'Memimpin rombongan: briefing, daftar hadir, titik kumpul, dan boarding bus.', available: true, modes: ['tlQuba'] },
  { id: 'mutawwif', name: 'Mutawwif', tagline: 'Membimbing rombongan mengenal titik-titik di sekitar Ka\'bah.', available: true, modes: ['mwHaram'] },
  // Travel Manager bekerja di dasbor, bukan di dunia 3D, jadi tidak memiliki mode permainan
  { id: 'manager', name: 'Travel Manager', tagline: 'Mengelola paket, rooming list, manifest bus, dan penugasan petugas (data contoh).', available: true, modes: [] },
]
export const roleDef = (id: RoleId): RoleDef => ROLES.find((r) => r.id === id) ?? ROLES[0]
/** hak akses: role hanya boleh memulai atau melanjutkan mode miliknya */
export const canPlay = (role: RoleId, mode: string): boolean => { const r = roleDef(role); return r.available && r.modes.includes(mode) }

/** misi role Jamaah, urut seperti perjalanan */
export const JAMAAH_MISSIONS: { mode: string; label: string }[] = [
  { mode: 'tibaJed', label: 'Tiba di Jeddah: bandara → bus → hotel Makkah' },
  { mode: 'interior', label: 'Eksplorasi interior Masjidil Haram: gerbang → eskalator → balkon → Mataf' },
  { mode: 'umrah', label: 'Umrah: tawaf, sa\'i, tahallul' },
  { mode: 'jelajah', label: 'Menjelajahi Masjidil Haram: hotel → gerbang → lorong → tawaf → sa\'i → tahallul → hotel' },
  { mode: 'sai', label: 'Latihan sa\'i saja' },
  { mode: 'zamzam', label: 'Check-in, istirahat dan belanja di Tower Zamzam: lobi → lift → kamar → mal' },
  { mode: 'belanja', label: 'Belanja oleh-oleh sebelum pulang (Abraj Al-Bait Mall)' },
  { mode: 'tibaMed', label: 'Tiba di Madinah: bandara → bus → hotel Madinah' },
  { mode: 'hari1', label: 'Hari pertama di Madinah: kamar → lobi → Tour Leader → bus → Masjid Quba' },
  { mode: 'nabawi', label: "Masjid Nabawi: halaman → Raudhah → salam → pintu Baqi'" },
  { mode: 'madinah', label: 'Ziarah Madinah bersama rombongan: Quba → Qiblatain → Khandaq → Uhud' },
  { mode: 'keMakkah', label: 'Perjalanan bus Bir Ali → Makkah (dalam keadaan berihram)' },
  { mode: 'miqat', label: 'Persiapan miqat di Bir Ali: hotel Madinah → bus → Dzul Hulaifah → niat ihram' },
  { mode: 'ziarahMk', label: 'Ziarah sejarah Makkah: Jabal Nur (Gua Hira) → Jabal Tsur (Gua Tsur)' },
  { mode: 'ziarahMd', label: "Ziarah sejarah Madinah terpandu: Baqi' → Masjid Qiblatain → Khandaq" },
  { mode: 'kereta', label: 'Kereta cepat Haramain: stasiun Makkah → gerbong → stasiun Madinah' },
  { mode: 'quba', label: 'Ziarah Masjid Quba — masjid pertama dalam Islam' },
  { mode: 'haji', label: 'Latihan manasik haji: Mina → Arafah → Muzdalifah → Jamarat' },
]
/** kelompok misi di menu utama: tiap misi Jamaah masuk tepat satu kelompok (diuji di roles.test.ts) */
export const MISSION_GROUPS: { id: string; title: string; hint: string; modes: string[] }[] = [
  { id: 'umrah', title: 'Umrah di Masjidil Haram', hint: "Tawaf, sa'i, tahallul", modes: ['umrah', 'sai', 'jelajah', 'interior'] },
  { id: 'madinah', title: 'Madinah', hint: 'Masjid Nabawi, Quba dan ziarah', modes: ['tibaMed', 'nabawi', 'hari1', 'madinah', 'quba', 'ziarahMd'] },
  { id: 'jalan', title: 'Miqat dan perjalanan', hint: 'Bandara, Bir Ali, bus, kereta', modes: ['tibaJed', 'miqat', 'keMakkah', 'kereta'] },
  { id: 'makkah', title: 'Makkah di luar masjid', hint: 'Hotel, belanja, ziarah sejarah', modes: ['zamzam', 'belanja', 'ziarahMk'] },
  { id: 'haji', title: 'Haji', hint: 'Mina, Arafah, Muzdalifah, Jamarat', modes: ['haji'] },
]
/** misi role Tour Leader */
export const TL_MISSIONS: { mode: string; label: string }[] = [
  { mode: 'tlQuba', label: 'Memimpin rombongan ke Masjid Quba: briefing → daftar hadir → halte → boarding → serah ke mutawwif' },
]
/** sesi role Mutawwif */
export const MW_MISSIONS: { mode: string; label: string }[] = [
  { mode: 'mwHaram', label: 'Sesi bimbingan: mengenal Ka\'bah bersama rombongan (enam titik searah tawaf)' },
]
/** tempat yang bisa dituju langsung oleh role Explorer; `zone` kosong = titik mulai mode itu */
export const EXPLORER_PLACES: { id: string; label: string; mode: 'free' | 'makkahFree' | 'madinahFree'; zone?: string }[] = [
  { id: 'haram', label: 'Masjidil Haram: Mataf, Ka\'bah, Mas\'a, lantai atas', mode: 'free' },
  { id: 'makkah', label: 'Makkah: pelataran, Abraj Al-Bait Mall, hotel', mode: 'makkahFree' },
  { id: 'city', label: 'Madinah: Masjid Nabawi dan sekitarnya', mode: 'madinahFree' },
  { id: 'quba', label: 'Masjid Quba', mode: 'madinahFree', zone: 'quba' },
  { id: 'qiblatain', label: 'Masjid Qiblatain', mode: 'madinahFree', zone: 'qiblatain' },
  { id: 'khandaq', label: 'Kawasan Khandaq (Masjid Tujuh)', mode: 'madinahFree', zone: 'khandaq' },
  { id: 'uhud', label: 'Gunung Uhud', mode: 'madinahFree', zone: 'uhud' },
  { id: 'birali', label: 'Masjid Dzul Hulaifah (Bir Ali), miqat', mode: 'madinahFree', zone: 'birali' },
  { id: 'mina', label: 'Mina', mode: 'madinahFree', zone: 'mina' },
  { id: 'arafah', label: 'Arafah', mode: 'madinahFree', zone: 'arafah' },
  { id: 'muzdalifah', label: 'Muzdalifah', mode: 'madinahFree', zone: 'muzdalifah' },
  { id: 'jamarat', label: 'Jamarat', mode: 'madinahFree', zone: 'jamarat' },
]

/** progres tiap role disimpan terpisah: daftar kunci (misi selesai untuk Jamaah, tempat dikunjungi untuk Explorer) */
export type RoleProgress = Record<RoleId, string[]>
export const emptyProgress = (): RoleProgress => ({ jamaah: [], explorer: [], tourleader: [], mutawwif: [], manager: [] })
const keysOf = (role: RoleId): string[] => (role === 'jamaah' ? JAMAAH_MISSIONS.map((m) => m.mode) : role === 'explorer' ? EXPLORER_PLACES.map((p) => p.id) : role === 'tourleader' ? TL_MISSIONS.map((m) => m.mode) : role === 'mutawwif' ? MW_MISSIONS.map((m) => m.mode) : MANAGER_TASKS.map((t) => t.id))
/** catat satu pencapaian untuk satu role; role lain tidak tersentuh, kunci asing dan ganda diabaikan */
export function mark(p: RoleProgress, role: RoleId, key: string): RoleProgress {
  if (!keysOf(role).includes(key) || p[role].includes(key)) return p
  return { ...p, [role]: [...p[role], key] }
}
/** ringkasan kegiatan yang sudah dijalani (bukan nilai ibadah) */
export const summary = (p: RoleProgress, role: RoleId): { done: number; total: number } => ({ done: p[role].filter((k) => keysOf(role).includes(k)).length, total: keysOf(role).length })

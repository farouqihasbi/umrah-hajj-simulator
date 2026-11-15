import { SAMPLE_PILGRIMS } from './managerSample'

/**
 * NPC penting: satu rombongan fiktif dengan identitas tetap (V12 fase A).
 *
 * - SEMUA IDENTITAS FIKTIF. Sepuluh jamaah di sini adalah sepuluh nama pertama data contoh Travel Manager
 *   (`SAMPLE_PILGRIMS`), supaya dasbor, rombongan Tour Leader dan NPC di dunia memakai orang yang sama.
 *   Tidak ada data jamaah sungguhan dan tidak ada sambungan ke Kloterin.id.
 * - `age` dan `mobility` adalah atribut yang DITETAPKAN untuk simulasi (tampilan dan kecepatan jalan). Keduanya tidak
 *   diturunkan satu dari yang lain dan tidak menyatakan apa pun tentang kesehatan atau sifat seseorang.
 * - NPC penting dipisah dari crowd latar: crowd tidak punya identitas dan tidak disimpan.
 */
export type NpcRole = 'JAMAAH' | 'TOUR_LEADER' | 'MUTAWWIF' | 'PENGEMUDI'
export type Gender = 'pria' | 'wanita'
/** kategori tampilan usia (hanya untuk variasi visual) */
export type AgeGroup = 'dewasaMuda' | 'dewasa' | 'lansia'
/** profil mobilitas yang ditetapkan untuk simulasi: memengaruhi kecepatan jalan dan pilihan rute */
export type Mobility = 'biasa' | 'pelan' | 'kursiRoda'
export const NPC_ROLE_LABEL: Record<NpcRole, string> = { JAMAAH: 'Jamaah', TOUR_LEADER: 'Tour Leader', MUTAWWIF: 'Mutawwif', PENGEMUDI: 'Pengemudi bus' }
export const MOBILITY_LABEL: Record<Mobility, string> = { biasa: 'berjalan biasa', pelan: 'berjalan lebih pelan', kursiRoda: 'memakai kursi roda' }
/** kecepatan jalan (m/detik) tiap profil mobilitas; rombongan bergerak mengikuti anggota yang paling pelan */
export const MOBILITY_SPEED: Record<Mobility, number> = { biasa: 3.0, pelan: 2.2, kursiRoda: 1.6 }

export interface NpcProfile {
  /** id tetap, dipakai di simpanan (mis. `J01`, `TL1`) */
  id: string
  /** nama lengkap fiktif dan sapaan pendek yang tampil di dunia */
  name: string
  short: string
  role: NpcRole
  gender: Gender
  age: AgeGroup
  mobility: Mobility
  /** jamaah yang mendampinginya di perjalanan (wajib untuk `kursiRoda`); harus anggota rombongan yang sama */
  companionId?: string
  /** nomor keluarga dari data contoh; 0 = berangkat sendiri. Dipakai aturan kamar dan kursi */
  family: number
  groupId: string
  /** benih variasi tampilan (busana, warna, aksesori) supaya tiap NPC selalu tampil sama */
  seed: number
  /** bawaan: koper besar masuk bagasi bus, tas kecil dibawa */
  luggage: 'koper' | 'tas'
}

export const GROUP_ID = 'G1'
const sapaan = (name: string, gender: Gender) => `${gender === 'wanita' ? 'Bu' : 'Pak'} ${name.split(' ')[0]}`
/** atribut simulasi tiap jamaah, menurut nomor urut di data contoh (1..10) */
const TRAITS: Record<number, { age: AgeGroup; mobility: Mobility; companion?: number }> = {
  1: { age: 'dewasa', mobility: 'biasa' },
  2: { age: 'dewasa', mobility: 'biasa' },
  3: { age: 'dewasa', mobility: 'biasa' },
  4: { age: 'dewasa', mobility: 'biasa' },
  5: { age: 'dewasaMuda', mobility: 'biasa' },
  6: { age: 'dewasa', mobility: 'biasa' },
  7: { age: 'lansia', mobility: 'pelan', companion: 8 },
  8: { age: 'dewasaMuda', mobility: 'biasa' },
  9: { age: 'lansia', mobility: 'kursiRoda', companion: 10 },
  10: { age: 'dewasa', mobility: 'biasa' },
}
export const JAMAAH_COUNT = 10
const jid = (n: number) => `J${String(n).padStart(2, '0')}`

export const NPC_JAMAAH: NpcProfile[] = SAMPLE_PILGRIMS.slice(0, JAMAAH_COUNT).map((p) => {
  const t = TRAITS[p.id], gender: Gender = p.sex === 'P' ? 'wanita' : 'pria'
  return {
    id: jid(p.id), name: p.name, short: sapaan(p.name, gender), role: 'JAMAAH', gender, age: t.age, mobility: t.mobility,
    ...(t.companion ? { companionId: jid(t.companion) } : {}), family: p.family, groupId: GROUP_ID, seed: 700 + p.id * 23, luggage: 'koper',
  }
})
export const NPC_STAFF: NpcProfile[] = [
  { id: 'TL1', name: 'Farhan Hakim', short: 'TL Farhan', role: 'TOUR_LEADER', gender: 'pria', age: 'dewasa', mobility: 'biasa', family: 0, groupId: GROUP_ID, seed: 11, luggage: 'tas' },
  { id: 'MW1', name: 'Hamid Syukri', short: 'Ust. Hamid', role: 'MUTAWWIF', gender: 'pria', age: 'dewasa', mobility: 'biasa', family: 0, groupId: GROUP_ID, seed: 12, luggage: 'tas' },
  { id: 'DR1', name: 'Pengemudi Bus 2', short: 'Pak Sopir', role: 'PENGEMUDI', gender: 'pria', age: 'dewasa', mobility: 'biasa', family: 0, groupId: GROUP_ID, seed: 13, luggage: 'tas' },
]
export const NPC_PROFILES: NpcProfile[] = [...NPC_JAMAAH, ...NPC_STAFF]
export const NPC_BY_ID: Record<string, NpcProfile> = Object.fromEntries(NPC_PROFILES.map((p) => [p.id, p]))

export interface VehicleDef { id: string; number: number; seats: number }
export interface TravelGroup {
  id: string
  name: string
  tourLeaderId: string
  mutawwifId: string
  driverId: string
  /** id jamaah anggota rombongan (tanpa petugas) */
  members: string[]
  vehicle: VehicleDef
  /** hotel rombongan di tiap kota (kunci `HOTELS`) dan kapasitas kamar bersama */
  hotels: { madinah: 'madinah'; makkah: 'zamzam' }
  roomCapacity: number
}
export const TRAVEL_GROUP: TravelGroup = {
  id: GROUP_ID, name: 'Rombongan Kloterin 1 (contoh)', tourLeaderId: 'TL1', mutawwifId: 'MW1', driverId: 'DR1',
  members: NPC_JAMAAH.map((p) => p.id), vehicle: { id: 'BUS-2', number: 2, seats: 45 }, hotels: { madinah: 'madinah', makkah: 'zamzam' }, roomCapacity: 4,
}
/** sapaan anggota menurut id, dipakai daftar hadir Tour Leader dan sesi mutawwif */
export const shortNames = (ids: string[]): string[] => ids.map((id) => NPC_BY_ID[id].short)
/** enam anggota yang tampil di misi peran Tour Leader dan Mutawwif (subset rombongan yang sama) */
export const LED_MEMBER_IDS = ['J01', 'J02', 'J03', 'J04', 'J06', 'J07']

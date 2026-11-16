import { inIhram, type IhramState } from './ihram'
import { clothingState, type ClothingState, type HairStyle, type HijabStyle } from '../render/people/look'

/**
 * Busana dan status ihram adalah dua hal terpisah.
 * - Status ihram (ritual) mengikuti tahap manasik di permainan: dimulai lewat tahap niat/miqat dan berakhir lewat tahallul.
 * - Busana adalah pilihan pemain di lemari pakaian. Berganti busana TIDAK PERNAH mengubah status ihram.
 * Aturan di bawah hanya mencegah tampilan yang bertentangan dengan status ihram; rincian hukumnya perlu ditinjau pembimbing manasik.
 */
export type Ritual = 'NONE' | 'IHRAM'
/** mode yang status ihramnya ditentukan mesin status ritual (logic/ihram.ts): misi miqat dan check-in hotel Makkah sesudahnya */
const BY_STATE = ['miqat', 'zamzam', 'keMakkah', 'jelajah']
export const ritualOf = (mode: string, phase: string, ihram: IhramState = 'NOT_PREPARED'): Ritual =>
  BY_STATE.includes(mode) ? (inIhram(ihram) ? 'IHRAM' : 'NONE') : clothingState(mode, phase) === 'IHRAM' ? 'IHRAM' : 'NONE'

export interface OutfitRule { /** pria sedang berihram: kain ihram terkunci */ lockIhram: boolean; /** pria belum berihram: boleh mengenakan kain ihram sebagai persiapan */ canPrepIhram: boolean; note: string }
export function outfitRule(female: boolean, ritual: Ritual): OutfitRule {
  if (female) return { lockIhram: false, canPrepIhram: false, note: ritual === 'IHRAM' ? 'Anda sedang berihram. Perempuan berihram dengan busana longgar dan hijab pilihannya; tidak harus putih.' : 'Perempuan memakai busana longgar dan hijab pilihannya, baik saat berihram maupun tidak.' }
  if (ritual === 'IHRAM') return { lockIhram: true, canPrepIhram: false, note: 'Anda sedang berihram: dua lembar kain ihram tetap dipakai sampai tahallul. Pakaian perjalanan bisa dipilih sekarang dan dipakai setelahnya.' }
  return { lockIhram: false, canPrepIhram: true, note: 'Mengenakan kain ihram di sini hanya persiapan. Status ihram dimulai dengan niat di miqat, bukan dengan berganti pakaian.' }
}

/** busana yang tampil: pria memakai kain ihram bila sedang berihram ATAU sedang bersiap (pilihan lemari); selain itu busana tahap perjalanan */
export function visualState(female: boolean, ritual: Ritual, prepIhram: boolean, base: ClothingState): ClothingState {
  if (ritual === 'IHRAM') return 'IHRAM'
  if (!female && prepIhram) return 'IHRAM'
  return base === 'IHRAM' ? 'HOTEL' : base
}

/** satu set busana tersimpan; tidak memuat status ihram */
export interface OutfitPreset { name: string; wear: string; menWear: string; hijab: string; hijabStyle: HijabStyle; hairStyle: HairStyle; sling: boolean; idCard: boolean; prepIhram: boolean }
export const MAX_PRESETS = 3
/** simpan set busana; nama yang sama ditimpa, dan paling banyak MAX_PRESETS set (yang terlama dibuang) */
export function savePreset(list: OutfitPreset[], p: OutfitPreset): OutfitPreset[] {
  const name = p.name.trim().slice(0, 24) || `Set ${list.length + 1}`
  const rest = list.filter((x) => x.name !== name)
  return [...rest, { ...p, name }].slice(-MAX_PRESETS)
}
/** pilihan yang benar-benar diterapkan dari satu set: status ihram tidak disentuh, dan persiapan ihram diabaikan bila tidak berlaku */
export function presetToApply(p: OutfitPreset, female: boolean, ritual: Ritual): OutfitPreset {
  return { ...p, prepIhram: outfitRule(female, ritual).canPrepIhram ? p.prepIhram : false }
}

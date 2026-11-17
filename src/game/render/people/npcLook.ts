import type { NpcProfile } from '../../data/npc'
import { IHRAM, MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook, type Look } from './look'

/**
 * Tampilan NPC penting (V12 fase E), diturunkan dari identitasnya (`data/npc.ts`) dan busana yang sedang dikenakan.
 * Fungsi murni: NPC yang sama selalu tampil sama di lobi, di jalan, dan di Masjidil Haram.
 *
 * - Jenis kelamin dan kelompok usia berasal dari profil, bukan dari angka acak. Sisanya (warna kulit, tinggi, warna busana)
 *   diambil dari `seed` profil, jadi tetap antarsesi.
 * - Kain ihram hanya dipakai jamaah PRIA yang busananya `ihram`. Wanita tetap berbusana longgar berhijab; petugas tidak dimodelkan berihram.
 * - Tampilan tidak menyatakan apa pun tentang orangnya: semua identitas fiktif.
 */
const AGE = { dewasaMuda: 0, dewasa: 1, lansia: 2 } as const
const GREY = '#6b6b6b', DARK = '#1f1611'

export function npcLook(p: NpcProfile, clothing: 'perjalanan' | 'ihram' = 'perjalanan'): Look {
  if (p.role === 'TOUR_LEADER') return TOURLEADER_LOOK
  if (p.role === 'MUTAWWIF') return MUTAWWIF_LOOK
  if (p.role === 'PENGEMUDI') return makeLook(p.seed, 'staff', { female: false, age: AGE[p.age] })
  const female = p.gender === 'wanita', age = AGE[p.age]
  const base = makeLook(p.seed, 'city', { female, age })
  // rambut mengikuti kelompok usia profil (makeLook memilihnya dari usia acaknya sendiri)
  const look: Look = { ...base, hair: age === 2 ? GREY : DARK, beard: female ? 0 : age === 2 ? 2 : base.beard, idCard: true }
  return !female && clothing === 'ihram' ? { ...look, outfit: 'ihram', cloth: IHRAM, sling: false } : look
}

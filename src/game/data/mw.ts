import { BLACK_STONE } from '../config/world'
import type { Pt, Step } from '../logic/mission'
import { HARAM_SPOTS, type InfoSpot } from './haramInfo'
import type { Talk } from './hari1'
import { LED_MEMBER_IDS, shortNames } from './npc'

/**
 * Peran Mutawwif, sesi "Mengenal Ka'bah bersama rombongan": pemain memimpin rombongan dari satu titik edukasi ke titik
 * berikutnya searah tawaf (berlawanan arah jarum jam), menunggu semua berkumpul, lalu menyampaikan penjelasan.
 * ISI PENJELASAN TIDAK DIBUAT DI SINI: tiap kartu memakai teks `HARAM_SPOTS` apa adanya (uji `mw.test.ts` menjaganya).
 * Materi itu sendiri masih perlu ditinjau pembimbing manasik.
 */
export const MW_MEMBERS = shortNames(LED_MEMBER_IDS)
const angle = (p: Pt) => Math.atan2(-p[1], p[0])
const polar = (r: number, a: number): Pt => [Math.cos(a) * r, -Math.sin(a) * r]
/** jari-jari lingkar jalan rombongan di pelataran, di luar Ka'bah, Hijir Ismail dan Maqam Ibrahim */
export const MW_RING = 25
export const MW_START: Pt = [BLACK_STONE[0] * 4, BLACK_STONE[1] * 4]

/** titik edukasi diurutkan searah tawaf mulai dari Hajar Aswad */
const a0 = angle(HARAM_SPOTS.find((s) => s.id === 'hajar')!.pos)
const turn = (s: InfoSpot) => { let d = angle(s.pos) - a0; while (d < -1e-6) d += Math.PI * 2; return d }
export const MW_ORDER: InfoSpot[] = [...HARAM_SPOTS].sort((p, q) => turn(p) - turn(q))

/** jalur dari titik `from` ke titik edukasi `to`: keluar ke lingkar, menyusuri lingkar searah tawaf, lalu masuk ke titik */
export function legTo(from: Pt, to: Pt): Pt[] {
  const s = angle(from)
  let e = angle(to)
  while (e < s - 1e-6) e += Math.PI * 2
  const out: Pt[] = [polar(MW_RING, s)]
  for (let a = s + 0.4; a < e - 0.2; a += 0.4) out.push(polar(MW_RING, a))
  out.push(polar(MW_RING, e), to)
  return out
}

/** langkah yang hanya selesai bila pemain sudah di titik dan seluruh rombongan berkumpul */
export const MW_GROUP_STEPS = MW_ORDER.map((s) => `ke_${s.id}`)

const legs: Step[] = MW_ORDER.flatMap((s, i): Step[] => [
  { id: `ke_${s.id}`, zone: 'makkah', kind: 'task', level: -1, text: `Pimpin rombongan ke titik ${s.label}; tunggu sampai semua berkumpul`, route: legTo(i === 0 ? MW_START : MW_ORDER[i - 1].pos, s.pos) },
  { id: `jl_${s.id}`, zone: 'makkah', kind: 'interact', level: -1, text: `Sampaikan penjelasan: ${s.label}`, route: [s.pos], prompt: `Jelaskan: ${s.label}`, card: { title: s.title, body: s.body, dua: s.dua } },
])
export const MW_STEPS: Step[] = [
  { id: 'mwbuka', zone: 'makkah', kind: 'interact', level: -1, text: 'Kumpulkan rombongan di tepi Mataf dan buka sesi bimbingan', route: [MW_START], prompt: 'Buka sesi bimbingan' },
  ...legs,
  { id: 'mwtutup', zone: 'makkah', kind: 'interact', level: -1, text: 'Tutup sesi bimbingan', route: [MW_ORDER[MW_ORDER.length - 1].pos], prompt: 'Tutup sesi',
    card: { title: 'Sesi selesai', body: 'Rombongan sudah mengenal titik-titik di sekitar Ka\'bah. Penjelasan di simulator ini ringkas dan belum ditinjau pembimbing manasik; materi lengkap dan dalilnya disampaikan oleh pembimbing rombongan yang sebenarnya.' } },
]

export const MW_TALKS: Record<string, Talk> = {
  mwbuka: {
    name: 'Sesi bimbingan', role: 'Anda sebagai mutawwif',
    open: 'Rombongan sudah berkumpul. Sesi ini mengelilingi Ka\'bah searah tawaf dan berhenti di enam titik. Pilih yang ingin Anda sampaikan, lalu mulai.',
    options: [
      { q: 'Sampaikan urutan titik', a: `Anda menyampaikan urutan titik: ${MW_ORDER.map((s) => s.label).join(', ')}.` },
      { q: 'Ingatkan agar tidak berdesakan', a: 'Anda mengingatkan: saat padat, cukup memberi isyarat dari jauh; tidak perlu berdesakan atau menyakiti jamaah lain.' },
      { q: 'Ingatkan agar rombongan tetap dekat', a: 'Anda mengingatkan: berjalanlah bersama rombongan dan berhenti bila ada yang tertinggal.' },
    ],
    close: 'Mulai berkeliling',
  },
}

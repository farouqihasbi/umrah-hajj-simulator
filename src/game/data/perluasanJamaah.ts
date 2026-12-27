import type { Pt } from '../config/haram'
import { diLuarUtara } from '../config/perluasan'
import { KA_LIFT, kutub } from '../config/perluasanDasar'
import { GUARD_VEST, makeLook, rng } from '../render/people/look'
import { pathOf, type CrowdNpc } from './haramCrowd'
import { PRAY_LEN } from './haramPrayer'
import { lewatGerbang } from './perluasan'
import { kaDrinkers, kaSlots } from './perluasanIsi'

/**
 * Jamaah di lantai dasar Perluasan Raja Abdullah: di saf (salat sunnah sendiri-sendiri atau duduk), berjalan di lorong, minum Zamzam, dan petugas.
 * Hanya digambar selama pemain di dekat gedung; di sana jamaah bangunan utama tertutup dinding dan tidak digambar (render/Crowd.tsx). Jumlah dan perannya rancangan permainan.
 */
/** bagian dari jumlah jamaah menurut kualitas grafis dan waktu (config/timeOfDay.ts `crowdFor`) */
export const KA_SHARE = 0.55
export const kaCount = (crowd: number) => (crowd <= 0 ? 0 : Math.max(8, Math.round(crowd * KA_SHARE)))
/** jalur berjalan: sepanjang lorong kehormatan, ke lift, dan melintang di antara area karpet dalam dan luar */
export const KA_PATHS: { pts: Pt[]; /** jarak terjauh ke kanan dari garis jalur */ side: number }[] = [
  { pts: [kutub(380), kutub(218)], side: 3 },
  { pts: [-9, -4.5, 0, 4.5, 9].map((a) => kutub(298, a)), side: 1.8 },
  { pts: [kutub(222), kutub(262), KA_LIFT.stand], side: 0.9 },
]
const GUARDS = ([-1, 1] as const).map((s) => { const p = kutub(374, 0, s * 6.5), q = kutub(400); return { pos: p, ry: Math.atan2(q[0] - p[0], q[1] - p[1]) } })

/** jarak (m) orang di saf masih digambar; lebih jauh dari ini sebagian besar tertutup deret pilar dan tingginya tinggal belasan titik di layar */
export const KA_SEEN = 85
/** yang berjalan di lorong tengah tidak terhalang, jadi digambar sampai tingginya tinggal ±8 titik di layar 720 baris */
export const KA_SEEN_LORONG = 130
/** orang di `p` perlu digambar untuk kamera di (x, y, z) */
export const kaSeen = (x: number, y: number, z: number, p: Pt, saf: boolean) => y > 20 || (Math.hypot(p[0] - x, p[1] - z) < (saf ? KA_SEEN : KA_SEEN_LORONG) && (!diLuarUtara(x, y, z) || lewatGerbang(x, z, p)))

export function buildKa(count: number, pray: number, seed = 11): CrowdNpc[] {
  const r = rng(seed * 977 + count), out: CrowdNpc[] = [], jaga = Math.min(2, Math.floor(count / 8)), minum = Math.min(4, Math.floor(count / 10)), slots = kaSlots()
  // sedikit di atas separuhnya di saf, menurut waktu
  const saf = Math.min(slots.length, Math.round(count * (0.5 + pray)))
  for (let i = 0; i < saf; i++) { const s = slots[i]; out.push({ role: 'shalat', bob: 0, look: makeLook(seed * 419 + i, 'haram', { female: s.female, elder: false, cane: false }), stand: { pos: s.pos, ry: s.ry }, pray: { off: r() * PRAY_LEN, tempo: 0.85 + r() * 0.3, sit: i % 3 === 2 } }) }
  for (let i = 0; i < jaga; i++) out.push({ role: 'keamanan', bob: 0, look: makeLook(seed * 211 + i, 'city', { female: false, age: 1, outfit: 'staff', vest: GUARD_VEST, cloth: '#5b6b4a', cloth2: '#2b2f38', idCard: true, sling: false, beard: 0 }), stand: GUARDS[i] })
  kaDrinkers().slice(0, minum).forEach((stand) => out.push({ role: 'berdoa', bob: 0, stand }))
  for (let i = 0; out.length < count; i++) { const p = KA_PATHS[[0, 1, 0, 2][i % 4]]; out.push({ role: 'gerbang', bob: r() * 6, path: pathOf(p.pts, 0.8 + r() * 0.5, r() * 2, 0.6 + r() * (p.side - 0.6)) }) }
  return out
}

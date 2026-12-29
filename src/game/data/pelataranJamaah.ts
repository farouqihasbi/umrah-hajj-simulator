import type { Pt } from '../config/haram'
import { KIPAS } from '../config/kompleksUtara'
import { LAJUR_A, LAJUR_R, TERAS_R, TOILET_UTARA, depanToilet } from '../config/pelataranUtara'
import { kutub } from '../config/perluasanDasar'
import { GUARD_VEST, makeLook, rng } from '../render/people/look'
import { pathOf, type CrowdNpc } from './haramCrowd'

/**
 * Jamaah di pelataran utara: berjalan dari dan ke Gerbang Raja Abdullah, menyusuri lajur di bawah jembatan, ke toilet, berdiri di depan teras, dan petugas.
 * Hanya digambar selama pemain di pelataran itu; jamaah di dalam gedung dari sana tertutup dinding. Jumlah dan perannya rancangan permainan, bukan data lapangan.
 */
export const UT_SHARE = 0.4
export const utCount = (crowd: number) => (crowd <= 0 ? 0 : Math.max(10, Math.round(crowd * UT_SHARE)))
/** jarak (m) orang masih digambar di pelataran terbuka */
export const UT_SEEN = 130
const lajur = (s: 1 | -1, n: number) => LAJUR_A.slice(0, n).map((a) => kutub(LAJUR_R, s * a))
/** semua jalur jalan kaki; `side` = jarak terjauh ke kanan dari garisnya */
export const UT_PATHS: { pts: Pt[]; side: number }[] = [
  { pts: [kutub(400), kutub(LAJUR_R), kutub(TERAS_R)], side: 2.6 },
  ...([1, -1] as const).flatMap((s) => [{ pts: [kutub(400), ...lajur(s, 6)], side: 1.4 }, { pts: [kutub(TERAS_R, s * 0.8), kutub(TERAS_R, s * 6.5), kutub(TERAS_R, s * 11.2)], side: 2 }]),
  ...TOILET_UTARA.filter((q) => q.pintu < 0 && Math.abs(q.a) < 4).map((q) => ({ pts: [kutub(400), kutub(LAJUR_R), kutub(LAJUR_R + 3, q.a), depanToilet(q, 1.2)], side: 1 })),
]
const hadap = (p: Pt, q: Pt) => Math.atan2(q[0] - p[0], q[1] - p[1])
/** yang berdiri: berkelompok kecil di depan teras, menghadap Ka'bah atau saling berhadapan */
const KELOMPOK: Pt[] = KIPAS.flatMap((k) => [0.3, 0.5, 0.7].map((f) => kutub(488, k.a0 + (k.a1 - k.a0) * f)))
const JAGA = ([[405, -7.6], [405, 7.6], [LAJUR_R + 5, 10], [LAJUR_R + 5, -10]] as const).map(([r, a]) => { const p = kutub(r, a); return { pos: p, ry: hadap(p, kutub(r + 20, a * 0.6)) } })

export function buildPelataran(count: number, seed = 37): CrowdNpc[] {
  const r = rng(seed * 977 + count), out: CrowdNpc[] = [], jaga = Math.min(JAGA.length, Math.floor(count / 12)), diam = Math.round(count * 0.28)
  for (let i = 0; i < jaga; i++) out.push({ role: 'keamanan', bob: 0, look: makeLook(seed * 211 + i, 'city', { female: false, age: 1, outfit: 'staff', vest: GUARD_VEST, cloth: '#5b6b4a', cloth2: '#2b2f38', idCard: true, sling: false, beard: 0 }), stand: JAGA[i] })
  for (let i = 0; i < diam; i++) { const c = KELOMPOK[(i * 4) % KELOMPOK.length], t = (i % 4) * 1.6 + r() * 0.6, d = 0.9 + r() * 0.5, pos: Pt = [c[0] + Math.cos(t) * d, c[1] + Math.sin(t) * d]; out.push({ role: 'berdoa', bob: 0, stand: { pos, ry: i % 3 ? hadap(pos, c) : hadap(pos, [0, 0]) } }) }
  for (let i = 0; out.length < count; i++) { const p = UT_PATHS[i % UT_PATHS.length]; out.push({ role: 'gerbang', bob: r() * 6, path: pathOf(p.pts, 0.8 + r() * 0.5, r() * 2, 0.4 + r() * (p.side - 0.4)) }) }
  return out
}

import { GATES, KA_EXT, distSeg, inPoly, type Pt } from '../../config/haram'
import { gateSpec } from '../../config/haramGates'
import { MENARA } from '../../config/menaraHaram'
import { KA_TOP } from '../../config/perluasan'
import { KA_WALLS } from '../../data/perluasan'
import { isiPetak } from './fasadMasaa'
import { sudutCembung, type Mod, type ModSpec } from './modules'

/**
 * Fasad luar Perluasan Raja Abdullah (modul `ka_*` di public/assets/buildings/fasad_haram.glb, tools/blender/build_fasad_haram.py; sumber bentuknya docs/RISET-FASAD.md).
 * Sisi luar setinggi 35,5 m: lengkung tiap ±10,6 m yang disela gerbang menonjol. Sisi Ka'bah: gerbang, ujung jembatan, dan deret jendela berteras kubah kecil. Di atasnya tingkat berjendela ramping sampai 42 m.
 * Letak pintu dan jembatan dari peta; letak kedua gerbang yang menyela sisi panjang diukur kasar dari foto. Data murni; tabrakannya di render/haram/Perluasan.tsx.
 */
export type KaModName = 'ka_lengkung' | 'ka_gapura' | 'ka_pintu' | 'ka_jembatan' | 'ka_serambi' | 'ka_polos' | 'ka_tembok' | 'ka_atas' | 'ka_atas_polos'
const D: ModSpec = { lod: [44, 125], r: 18.9, cy: 17.75 }, A: ModSpec = { lod: [44, 100], r: 3.8, cy: 38.8 }
export const KA_MODULES: Record<KaModName, ModSpec> = { ka_lengkung: D, ka_gapura: { ...D, r: 19.2 }, ka_pintu: { ...D, r: 19.4 }, ka_jembatan: { ...D, r: 19.4 }, ka_serambi: D, ka_polos: D, ka_tembok: D, ka_atas: A, ka_atas_polos: A }
/** lebar modul (m), sama dengan `KA_LEBAR` dan `KA_SAMBUNG` di skrip pembuatnya */
export const KA_W: Record<KaModName, number> = { ka_lengkung: 10.6, ka_gapura: 13, ka_pintu: 14, ka_jembatan: 14, ka_serambi: 4.4, ka_polos: 1, ka_tembok: 4, ka_atas: 3.4, ka_atas_polos: 1 }
/** petak ditarik atau dirapatkan paling banyak sekian bagian */
export const KA_MELAR = 0.1
/** sejauh ini dari garis dinding luar bidang batunya masih menonjol; tabrakan dindingnya ikut sampai di sini */
export const KA_TONJOL = 1
export type PetakKa = Mod & { m: KaModName }
type Isi = [KaModName, number]

/** sisi yang menghadap Ka'bah: dari pojok timur sampai pojok barat (`KA_EXT` 1 sampai 4) */
const KABAH = new Set([1, 2, 3, 4])
/** sisi panjang timur (0) dan barat (5): susunan dari pojok yang dekat Ka'bah, lebar pilar pojok lalu petaknya. Sisi timur di `KA_EXT` ditulis menuju Ka'bah, jadi dibalik */
const PANJANG = new Map([[0, true], [5, false]])
const SUSUNAN: Isi[] = [['ka_polos', 5], ...(['ka_lengkung', 'ka_lengkung', 'ka_gapura', 'ka_lengkung', 'ka_lengkung', 'ka_lengkung', 'ka_lengkung', 'ka_lengkung', 'ka_gapura', 'ka_lengkung', 'ka_lengkung', 'ka_lengkung', 'ka_lengkung', 'ka_lengkung'] as const).map((m): Isi => [m, KA_W[m]])]
/** setengah lebar dinding polos di balik menara 137 m */
const MENARA_HALF = 5.6

/** dinding polos: lajur ±1 m, atau petak ±4 m bila cukup lebar */
const polos = (len: number, m: KaModName = 'ka_polos'): Isi[] => { if (m === 'ka_polos' && len > 3.2) { const k = Math.max(1, Math.round(len / 4)); return Array.from({ length: k }, () => ['ka_tembok', len / k]) }  const n = Math.max(1, Math.round(len)); return len > 0.02 ? Array.from({ length: n }, () => [m, len / n]) : [] }
/** tingkat atas: jendela berkelompok enam-enam, dengan pilar polos di antaranya */
export function isiAtas(len: number): Isi[] {
  if (len < 6) return polos(len, 'ka_atas_polos')
  const k = Math.max(1, Math.round(len / (6 * KA_W.ka_atas + 2.4))), L = len / k, n = Math.floor((L - 2) / (KA_W.ka_atas * (1 - KA_MELAR))), w = Math.min(KA_W.ka_atas, (L - 2) / n), tepi = polos((L - n * w) / 2, 'ka_atas_polos')
  return Array.from({ length: k }, () => [...tepi, ...Array.from({ length: n }, (): Isi => ['ka_atas', w]), ...tepi]).flat()
}

/** bagian sisi `a`→`b` yang sudah terisi: [awal, akhir, modul]; tanpa modul = tertutup portal gerbang besar */
function terpakai(a: Pt, b: Pt, bawah: boolean): [number, number, KaModName | null][] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = (p: Pt) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len, out: [number, number, KaModName | null][] = []
  const tambah = (c: number, h: number, m: KaModName | null) => { const s = Math.max(0, c - h), e = Math.min(len, c + h); if (e - s > 0.05) out.push([s, e, m]) }
  const g = GATES.find((q) => q.id === 'abdullah')!, spec = gateSpec(g)
  if (distSeg(...g.pos, a, b) < 2) tambah(t(g.pos), spec.half + spec.pier - 0.1, null)
  if (bawah) for (const { o } of KA_WALLS.gaps) if (o.id !== 'gerbang' && distSeg(...o.p, a, b) < 0.5) tambah(t(o.p), 7, o.y0 > 1 ? 'ka_jembatan' : 'ka_pintu')
  for (const m of MENARA) if (m.h > 100 && distSeg(m.x, m.z, a, b) < 8.5) tambah(t([m.x, m.z]), MENARA_HALF, bawah ? 'ka_polos' : 'ka_atas_polos')
  return out.sort((p, q) => p[0] - q[0])
}

/** petak satu sisi; menghadap ke luar `poly` */
function sisi(a: Pt, b: Pt, poly: Pt[], isi: (len: number) => Isi[], bawah: boolean): PetakKa[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, ry0 = -Math.atan2(uz, ux), out: PetakKa[] = []
  const ry = inPoly((a[0] + b[0]) / 2 + Math.sin(ry0) * 0.3, (a[1] + b[1]) / 2 + Math.cos(ry0) * 0.3, poly) ? ry0 + Math.PI : ry0
  let s = 0
  const taruh = (l: Isi[]) => { for (const [m, w] of l) { out.push({ m, p: [a[0] + ux * (s + w / 2), 0, a[1] + uz * (s + w / 2)], ry, s: [w / KA_W[m], 1, 1] }); s += w } }
  for (const [c0, c1, m] of terpakai(a, b, bawah)) {
    if (c1 <= s) continue
    taruh(isi(c0 - s))
    if (m) taruh(m.endsWith('polos') ? polos(c1 - s, m) : [[m, c1 - s]])
    s = c1
  }
  taruh(isi(len - s)); return out
}
const sisiKe = (poly: Pt[], i: number): [Pt, Pt] => [poly[i], poly[(i + 1) % poly.length]]

/** petak dinding luar 35,5 m */
export function petakBawah(): PetakKa[] {
  const L = (len: number) => isiPetak<KaModName>(len, 'ka_lengkung', KA_W.ka_lengkung, 'ka_polos', KA_MELAR), S = (len: number) => isiPetak<KaModName>(len, 'ka_serambi', KA_W.ka_serambi, 'ka_polos', KA_MELAR)
  // sisi panjang: susunan tetap dari pojok dekat Ka'bah, sisanya polos sampai menara
  const P = (balik: boolean) => (len: number): Isi[] => { if (len < 100) return polos(len); const l = SUSUNAN.flatMap(([m, w]) => (m === 'ka_polos' ? polos(w) : [[m, w] as Isi])), all = [...l, ...polos(len - l.reduce((n, [, w]) => n + w, 0))]; return balik ? all.reverse() : all }
  return [
    ...KA_EXT.flatMap((_, i) => { const [a, b] = sisiKe(KA_EXT, i), p = PANJANG.get(i); return sisi(a, b, KA_EXT, p === undefined ? (KABAH.has(i) ? S : L) : P(p), true) }),
    ...sudutCembung(KA_EXT, 1.15).map(({ w, ...m }): PetakKa => ({ ...m, m: 'ka_polos', s: [w, 1, 1] })),
  ]
}
/** petak tingkat atas, 35,5 sampai 42 m */
export const petakAtas = (): PetakKa[] => [...KA_TOP.flatMap((_, i) => sisi(...sisiKe(KA_TOP, i), KA_TOP, isiAtas, false)), ...sudutCembung(KA_TOP, 1.05).map(({ w, ...m }): PetakKa => ({ ...m, m: 'ka_atas_polos', s: [w, 1, 1] }))]
/** semua petak menurut modulnya */
export function fasadAbdullah(): Record<KaModName, Mod[]> {
  const out = Object.fromEntries(Object.keys(KA_MODULES).map((k) => [k, [] as Mod[]])) as Record<KaModName, Mod[]>
  for (const { m, ...mod } of [...petakBawah(), ...petakAtas()]) out[m].push(mod)
  return out
}

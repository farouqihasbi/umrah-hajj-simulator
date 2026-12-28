import { GATES, HH } from '../../config/haram'
import { ANNEX, ANNEXES, annexEnd, annexMouth, annexZ } from '../../config/masaaUpper'
import { MEZ15, PINTU_MASAA, PINTU_TIMUR } from '../../config/pintuMasaa'
import { KUBAH_SAFA, UJUNG } from '../../config/ujungSafa'
import { MASAA, MASAA_MID_X, toMasaa } from '../../config/world'
import type { Mod, ModSpec } from './modules'

/**
 * Fasad luar Mas'a setinggi 30 m (modul `ms_*` di public/assets/buildings/fasad_haram.glb, tools/blender/build_fasad_haram.py; sumber bentuknya docs/RISET-FASAD.md).
 * Dari foto udara dan satelit 2019: dinding timur lurus, lengkung besar tiap ±10 m, dan dua bangunan naik setinggi atap yang menonjol. Letak pintu dan gerbang dari peta.
 * Semua dalam KERANGKA LOKAL Mas'a (config/world.ts). Data murni; tabrakannya di render/Masaa.tsx, MasaaUpper.tsx dan Gates.tsx.
 */
export type MsModName = 'ms_lengkung' | 'ms_pintu' | 'ms_mezanin' | 'ms_gerbang' | 'ms_muka' | 'ms_polos' | 'ms_atas' | 'ms_sudut' | 'ms_safa' | 'ms_kubah'
const D: ModSpec = { lod: [42, 120], r: 16, cy: 15 }
export const MS_MODULES: Record<MsModName, ModSpec> = { ms_lengkung: D, ms_pintu: D, ms_mezanin: D, ms_gerbang: { ...D, r: 17.5 }, ms_muka: { ...D, r: 16.6 }, ms_polos: D, ms_atas: { ...D, r: 7.2, cy: 25.3 }, ms_sudut: { ...D, r: 15.6 }, ms_safa: { lod: [55, 140], r: 28.5, cy: 15 }, ms_kubah: { lod: [32, 110], r: 21.5, cy: 5 } }
/** lebar modul (m), sama dengan `MS_LEBAR` dan `MS_SAMBUNG` di skrip pembuatnya */
export const MS_W: Record<Exclude<MsModName, 'ms_sudut' | 'ms_safa' | 'ms_kubah'>, number> = { ms_lengkung: 9.85, ms_pintu: 4.5, ms_mezanin: 4.5, ms_gerbang: 17, ms_muka: 13, ms_polos: 1, ms_atas: 9.85 }
/** petak lengkung ditarik atau dirapatkan paling banyak sekian bagian */
export const MS_MELAR = 0.1

/** isi satu ruas sepanjang `len`: petak `modul` selebar `W` sebanyak yang muat (melar paling banyak `melar`), sisanya lajur polos ±1 m di kedua ujung */
export function isiPetak<T extends string>(len: number, modul: T, W: number, lajur: T, melar: number): [T, number][] {
  if (len < 0.02) return []
  const pas = Math.max(1, Math.round(len / W)), k = len / (pas * W)
  if (Math.abs(k - 1) <= melar) return Array.from({ length: pas }, () => [modul, len / pas])
  const n = Math.floor(len / (W * (1 - melar))), lebar = n ? Math.min(W, len / n) : 0, sisa = (len - n * lebar) / (n ? 2 : 1)
  const m = Math.max(1, Math.round(sisa)), tepi: [T, number][] = sisa > 0.02 ? Array.from({ length: m }, () => [lajur, sisa / m]) : []
  return n ? [...tepi, ...Array.from({ length: n }, (): [T, number] => [modul, lebar]), ...tepi] : tepi
}
type Isi = [keyof typeof MS_W, number]
export const isiMasaa = (len: number, modul: 'ms_lengkung' | 'ms_atas' = 'ms_lengkung'): Isi[] => isiPetak<keyof typeof MS_W>(len, modul, MS_W[modul], 'ms_polos', MS_MELAR)

/** skala kubah Marwah terhadap kubah Safa (jari-jari 14 dan 14,5 m) */
const KUBAH_MARWAH = 14 / UJUNG.kubah
const X1 = MASAA.x1 + 0.5, X0 = MASAA.x0 - 0.5, ZU = MASAA.marwahZ - 10.5, ZS = MASAA.safaZ + 10.5
/** batas utara bangunan utama; di selatannya sisi barat Mas'a hanya terlihat di atas atap masjid */
const BATAS = -153
export type PetakMs = Mod & { m: MsModName }
/** benda selain petak lengkung di dinding timur: [tengah, setengah lebar, modul]; tanpa modul = tertutup bangunan naik */
export const isiTimur = (): [number, number, MsModName | null][] => ([
  ...GATES.filter((g) => g.on === 'masaa').map((g) => [toMasaa(...g.pos)[1], MS_W.ms_gerbang / 2, 'ms_gerbang']),
  ...PINTU_TIMUR.map((p) => [p.z, PINTU_MASAA.petak, 'ms_pintu']), [MEZ15.z, PINTU_MASAA.petak, 'ms_mezanin'],
  ...ANNEXES.map((k) => { const [a, b] = annexZ(k); return [(a + b) / 2, (b - a) / 2, null] }),
] as [number, number, MsModName | null][]).sort((a, b) => a[0] - b[0])

/** semua petak fasad Mas'a */
export function petakMasaa(): PetakMs[] {
  const out: PetakMs[] = []
  /** deretkan isi mulai dari `s` sepanjang sumbu z (pada x tetap) atau sumbu x (pada z tetap) */
  const taruh = (isi: Isi[], s: number, tetap: number, sumbu: 'x' | 'z', ry: number) => { for (const [m, w] of isi) { const t = s + w / 2; out.push({ m, p: sumbu === 'z' ? [tetap, 0, t] : [t, 0, tetap], ry, s: [w / MS_W[m], 1, 1] }); s += w } }
  let z = ZU
  for (const [c, h, m] of isiTimur()) { taruh(isiMasaa(c - h - z), z, X1, 'z', Math.PI / 2); if (m) out.push({ m, p: [X1, 0, c], ry: Math.PI / 2, s: [1, 1, 1] }); z = c + h }
  taruh(isiMasaa(ZS - z), z, X1, 'z', Math.PI / 2)
  taruh(isiMasaa(X1 - X0), X0, ZU, 'x', Math.PI)
  // ujung Safa membulat (config/ujungSafa.ts), dan kubahnya
  out.push({ m: 'ms_safa', p: [MASAA_MID_X, 0, ZS], ry: 0 }, { m: 'ms_kubah', p: [KUBAH_SAFA[0], UJUNG.h, KUBAH_SAFA[1]], ry: 0 })
  // kubah ujung Marwah: garis tengah ±28 m dari satelit 2019; bentuknya disamakan dengan kubah Safa, seperti di F11 (PERKIRAAN)
  out.push({ m: 'ms_kubah', p: [MASAA_MID_X, HH.masaa, MASAA.marwahZ + 4], ry: 0, s: [KUBAH_MARWAH, KUBAH_MARWAH, KUBAH_MARWAH] })
  taruh(isiMasaa(BATAS - ZU), ZU, X0, 'z', -Math.PI / 2); taruh(isiMasaa(ZS - BATAS, 'ms_atas'), BATAS, X0, 'z', -Math.PI / 2)
  const sudut: [number, number][] = [[X0, ZU], [X1, ZU], [X1, ZS], [X0, ZS]]
  // kedua bangunan naik: muka timur, dinding ujung, dan muka masuk
  for (const k of ANNEXES) {
    const [a, b] = annexZ(k), utara = (q: number) => (q === a ? Math.PI : 0), ujung = annexEnd(k), muka = annexMouth(k)
    taruh(isiMasaa(b - a), a, ANNEX.x1, 'z', Math.PI / 2); taruh(isiMasaa(ANNEX.x1 - ANNEX.x0), ANNEX.x0, ujung, 'x', utara(ujung))
    out.push({ m: 'ms_muka', p: [(ANNEX.x0 + ANNEX.x1) / 2, 0, muka], ry: utara(muka), s: [1, 1, 1] }); sudut.push([ANNEX.x1, a], [ANNEX.x1, b])
  }
  return [...out, ...sudut.map(([x, q]): PetakMs => ({ m: 'ms_sudut', p: [x, 0, q] }))]
}
/** semua petak menurut modulnya */
export function fasadMasaa(): Record<MsModName, Mod[]> {
  const out = Object.fromEntries(Object.keys(MS_MODULES).map((k) => [k, [] as Mod[]])) as Record<MsModName, Mod[]>
  for (const { m, ...mod } of petakMasaa()) out[m].push(mod)
  return out
}

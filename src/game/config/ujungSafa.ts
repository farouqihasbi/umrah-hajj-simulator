import type { Pt } from './haram'
import { MASAA, MASAA_MID_X, fromMasaa, toMasaa } from './world'

/**
 * Ujung selatan Mas'a di belakang bukit Safa: dinding luar yang membulat di antara kedua pojok dinding selatan, dan kubah tembaga berleher jendela di atasnya (docs/RISET-FASAD.md, "Ujung Safa").
 *  - DARI PETA: pusat kubah, garis tengah 29 m, puncak 40 m (OSM way 136524020).
 *  - PERKIRAAN: tonjolan 12 m dan tinggi leher kubahnya.
 * Ruang di dalam Mas'a tidak berubah: dinding dalamnya tetap lurus, dan ruang di balik lengkungnya tertutup. Angkanya sama dengan `SAFA` di tools/blender/build_fasad_haram.py. KERANGKA LOKAL Mas'a.
 */
export const UJUNG = { half: MASAA.x1 + 0.5, tonjol: 12, h: 30, kubah: 14.5, leher: 4.2, puncak: 10, /** tebal hiasan dindingnya di luar busur */ muka: 1 } as const
/** garis dinding selatan, jari-jari busur, dan pusat busurnya di sumbu Mas'a */
export const UJUNG_Z = MASAA.safaZ + 10.5
export const UJUNG_R = (UJUNG.half ** 2 + UJUNG.tonjol ** 2) / (2 * UJUNG.tonjol), UJUNG_PUSAT = UJUNG_Z + UJUNG.tonjol - UJUNG_R
export const KUBAH_SAFA: Pt = [MASAA_MID_X, MASAA.safaZ - 4]
const A = Math.asin(UJUNG.half / UJUNG_R)
/** titik busur (lokal) dari pojok barat ke pojok timur, `luar` meter di luar garisnya */
export const busurSafa = (n = 16, luar = 0): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const a = -A + (2 * A * i) / n; return [MASAA_MID_X + (UJUNG_R + luar) * Math.sin(a), UJUNG_PUSAT + (UJUNG_R + luar) * Math.cos(a)] })
/** titik DUNIA berada di dalam ujung yang membulat, dengan kelonggaran `pad` */
export function diUjungSafa(wx: number, wz: number, pad = 0): boolean {
  const [x, z] = toMasaa(wx, wz)
  return z > UJUNG_Z && Math.hypot(x - MASAA_MID_X, z - UJUNG_PUSAT) < UJUNG_R + UJUNG.muka + pad
}
/** garis luarnya di dunia, untuk denah */
export const DENAH_UJUNG: Pt[] = busurSafa().map(([x, z]) => fromMasaa(x, z))

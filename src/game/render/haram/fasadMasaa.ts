import { GATES, HH, type Pt } from '../../config/haram'
import { ANNEX, ANNEXES, annexEnd, annexMouth, annexZ } from '../../config/masaaUpper'
import { MEZ15, PINTU_MASAA, PINTU_TIMUR } from '../../config/pintuMasaa'
import { KUBAH_MARWAH } from '../../config/ujungMarwah'
import { KUBAH_SAFA, UJUNG, UJUNG_PUSAT, UJUNG_R } from '../../config/ujungSafa'
import { MASAA, MASAA_MID_X, toMasaa } from '../../config/world'
import { GERBANG, L_SEDANG, L_SEMPIT, L_SISI, L_UJUNG, MAJU_KAKI, ML, MUKA, SUDUT, type NamaBentuk } from './masaaLuarGeo'
import type { Mod, ModSpec } from './modules'

/**
 * Penataan muka luar Mas'a setinggi 30 m. Bentuk tiap modul digambar lewat kode (masaaLuarGeo.ts) menurut gambar acuan F12, kecuali kubah Marwah, yang tetap dari
 * public/assets/buildings/fasad_haram.glb. Dari foto udara dan satelit 2019: dinding timur lurus, lengkung besar tiap ±10 m, dan dua bangunan naik setinggi atap yang menonjol.
 * Letak pintu dan gerbang dari peta. Semua dalam KERANGKA LOKAL Mas'a (config/world.ts). Data murni; tabrakan pintu dan gerbangnya di render/Masaa.tsx, MasaaUpper.tsx dan Gates.tsx.
 */
export type MsModName = NamaBentuk | 'ms_kubah' | 'ms_marwah'
const D: ModSpec = { lod: [22, 66], r: 16.5, cy: 15 }
export const MS_MODULES: Record<MsModName, ModSpec> = {
  ms_lengkung: D, ms_kotak: D, ms_sempit: D, ms_ujung: D, ms_ujung_sisi: D, ms_ujung_polos: D, ms_polos: D, ms_tepi: D, ms_atas: { ...D, r: 7.5, cy: 25.5 }, ms_sudut: { ...D, r: 16.2 }, ms_tiang: { lod: [18, 50], r: 7.5, cy: 7.2 },
  ms_pintu: D, ms_mezanin: D, ms_sedang: D, ms_gerbang: { ...D, r: 17.8 }, ms_muka: { ...D, r: 17 }, ms_kubah: { lod: [32, 100], r: 21.5, cy: 5 }, ms_marwah: { lod: [45, 130], r: 27, cy: 8 },
}
/** lebar modul (m) */
export const MS_W = { ms_lengkung: 9.85, ms_kotak: 9.85, ms_sempit: L_SEMPIT, ms_ujung: L_UJUNG, ms_ujung_sisi: L_SISI, ms_ujung_polos: 1, ms_polos: 1, ms_tepi: 1, ms_atas: 9.85, ms_pintu: 2 * PINTU_MASAA.petak, ms_mezanin: 2 * PINTU_MASAA.petak, ms_sedang: L_SEDANG, ms_gerbang: GERBANG.w, ms_muka: MUKA.w } as const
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
/** yang ada di ujung satu ruas: pilar sudut (sudah menutup ujungnya), dinding lain yang menonjol di sudut dalam, atau petak pintu */
type Ujung = 'sudut' | 'dalam' | 'pintu'
/** lajur di antara pilar biru dan petak pertama, dan pilar biru di sudut dalam */
export const TEPI = 0.6, DALAM = 1.3
/** isi satu ruas dinding: pilar biru di ujungnya, lalu petak lengkung bertiang di tiap batasnya. `tiang` = jarak tiap tiang dari awal ruas */
export function isiMasaa(len: number, a: Ujung = 'pintu', b: Ujung = 'pintu'): { isi: Isi[]; mulai: number; tiang: number[] } {
  const buang = (u: Ujung) => (u === 'sudut' ? SUDUT : 0), pasti = (u: Ujung) => (u === 'dalam' ? DALAM : 0), mulai = buang(a), L = len - mulai - buang(b), W = MS_W.ms_lengkung, ruang = L - pasti(a) - pasti(b) - 2 * TEPI
  const polos = (w: number): Isi[] => { const m = Math.max(1, Math.round(w / 1.2)); return w > 0.02 ? Array.from({ length: m }, () => ['ms_polos', w / m]) : [] }
  const n = Math.max(0, Math.floor(ruang / (W * (1 - MS_MELAR)))); if (!n) {
    // ruas pendek: satu petak sempit di tengah pilar biru, atau pilar biru saja
    const S = MS_W.ms_sedang, sisa = L - pasti(a) - pasti(b) - S; if (sisa < 0.8) return { isi: polos(L), mulai, tiang: [] }
    return { isi: [...polos(pasti(a) + sisa / 2), ['ms_sedang', S], ...polos(pasti(b) + sisa / 2)], mulai, tiang: [] }
  }
  const w = Math.min(W * (1 + MS_MELAR), ruang / n), sisa = (ruang - n * w) / 2, p0 = pasti(a) + sisa, p1 = pasti(b) + sisa, s0 = mulai + p0 + TEPI
  return { isi: [...polos(p0), ['ms_tepi', TEPI], ...Array.from({ length: n }, (): Isi => ['ms_lengkung', w]), ['ms_tepi', TEPI], ...polos(p1)], mulai, tiang: Array.from({ length: n + 1 }, (_, i) => s0 + i * w) }
}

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

/** ujung Safa: tujuh bidang datar mengikuti busurnya, tiga lengkung diselingi relung sempit. `luar` = letak muka depannya di luar garis busur */
export const SAFA_LUAR = 0.2
export function bidangSafa(): { m: 'ms_kotak' | 'ms_sempit'; a0: number; a1: number; w: number }[] {
  const R = UJUNG_R + SAFA_LUAR, A = Math.asin(UJUNG.half / UJUNG_R), aL = 2 * Math.asin(MS_W.ms_kotak / 2 / R), aN = (2 * A - 3 * aL) / 4
  let a = -A
  return [0, 1, 0, 1, 0, 1, 0].map((besar) => { const d = besar ? aL : aN, o = { m: besar ? 'ms_kotak' as const : 'ms_sempit' as const, a0: a, a1: a + d, w: 2 * R * Math.sin(d / 2) }; a += d; return o })
}
const diBusur = (a: number, r: number): [number, number, number] => [MASAA_MID_X + r * Math.sin(a), 0, UJUNG_PUSAT + r * Math.cos(a)]
/** garis luar atap ujung Safa, relatif terhadap (MASAA_MID_X, garis dinding selatan) */
export const garisAtapSafa = (): Pt[] => { const b = bidangSafa(), R = UJUNG_R + SAFA_LUAR; return [...b.map((q) => q.a0), b[b.length - 1].a1].map((a): Pt => { const [x, , z] = diBusur(a, R); return [x - MASAA_MID_X, z - ZS] }) }

/** kotak padat [x0, x1, z0, z1] lokal */
export type Padat = [number, number, number, number]
function susun(): { petak: PetakMs[]; padat: Padat[] } {
  const petak: PetakMs[] = [], padat: Padat[] = []
  /** satu ruas dinding dari `s` sepanjang sumbu z (pada x tetap) atau sumbu x (pada z tetap); `luar` = arah keluarnya */
  const ruas = (s: number, e: number, tetap: number, sumbu: 'x' | 'z', luar: 1 | -1, a: Ujung, b: Ujung) => {
    const { isi, mulai, tiang } = isiMasaa(e - s, a, b), ry = sumbu === 'z' ? (luar * Math.PI) / 2 : luar > 0 ? 0 : Math.PI, at = (t: number): [number, number, number] => (sumbu === 'z' ? [tetap, 0, t] : [t, 0, tetap]); let t = s + mulai
    for (const [m, w] of isi) { petak.push({ m, p: at(t + w / 2), ry, s: [w / MS_W[m], 1, 1] }); t += w }
    for (const d of tiang) petak.push({ m: 'ms_tiang', p: at(s + d), ry })
    if (e - s > 0.02) kotak(s, e, tetap, sumbu, luar, MAJU_KAKI)
  }
  const kotak = (s: number, e: number, tetap: number, sumbu: 'x' | 'z', luar: 1 | -1, d: number) => { const [p, q] = luar > 0 ? [tetap, tetap + d] : [tetap - d, tetap]; padat.push(sumbu === 'z' ? [p, q, s, e] : [s, e, p, q]) }
  // dinding timur
  let z = ZU, dari: Ujung = 'sudut'
  for (const [c, h, m] of isiTimur()) {
    const ke: Ujung = m ? 'pintu' : 'dalam'; ruas(z, c - h, X1, 'z', 1, dari, ke)
    if (m) { petak.push({ m, p: [X1, 0, c], ry: Math.PI / 2, s: [1, 1, 1] }); if (m !== 'ms_gerbang') for (const k of [-1, 1]) kotak(Math.min(c + k * 1.9, c + k * h), Math.max(c + k * 1.9, c + k * h), X1, 'z', 1, 0.9) }
    z = c + h; dari = ke
  }
  ruas(z, ZS, X1, 'z', 1, dari, 'sudut')
  // sisi barat: di utara bangunan utama sampai tanah, di selatannya hanya mahkota di atas atap masjid (ditarik ke dalam supaya tidak menonjol ke atap itu)
  ruas(ZU, BATAS, X0, 'z', -1, 'sudut', 'dalam')
  const n = Math.round((ZS - SUDUT - BATAS) / MS_W.ms_atas), w = (ZS - SUDUT - BATAS) / n
  for (let i = 0; i < n; i++) petak.push({ m: 'ms_atas', p: [X0 + 0.7, 0, BATAS + (i + 0.5) * w], ry: -Math.PI / 2, s: [w / MS_W.ms_atas, 1, 1] })
  // ujung Marwah: tiga lengkung bertiang di antara dua pilar biru, dan petak pintu berkanopi di kedua tepinya
  const pilar = (X1 - X0 - 2 * SUDUT - 3 * L_UJUNG - 2 * L_SISI) / 2; let x = X0 + SUDUT
  for (const [m, l] of [['ms_ujung_sisi', L_SISI], ['ms_ujung_polos', pilar], ['ms_ujung', L_UJUNG], ['ms_ujung', L_UJUNG], ['ms_ujung', L_UJUNG], ['ms_ujung_polos', pilar], ['ms_ujung_sisi', L_SISI]] as Isi[]) { petak.push({ m, p: [x + l / 2, 0, ZU], ry: Math.PI, s: [l / MS_W[m], 1, 1] }); x += l }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) petak.push({ m: 'ms_tiang', p: [MASAA_MID_X + i * L_UJUNG - (Math.abs(i) > 1 ? Math.sign(i) * 0.4 : 0), 0, ZU], ry: Math.PI, s: [1, ML.marwah, 1] })
  kotak(X0, X1, ZU, 'x', -1, MAJU_KAKI); petak.push({ m: 'ms_marwah', p: [KUBAH_MARWAH[0], HH.masaa, KUBAH_MARWAH[1]], ry: 0 })
  // ujung Safa membulat (config/ujungSafa.ts), dan kubahnya; padatnya mengikuti busur, di render/Masaa.tsx
  const R = UJUNG_R + SAFA_LUAR, bidang = bidangSafa()
  for (const { m, a0, a1, w: l } of bidang) { const a = (a0 + a1) / 2; petak.push({ m, p: diBusur(a, R * Math.cos((a1 - a0) / 2) - ML.depan), ry: a, s: [l / MS_W[m], 1, 1] }) }
  for (const { a0 } of bidang.slice(1)) petak.push({ m: 'ms_tiang', p: diBusur(a0, R - ML.depan), ry: a0 })
  petak.push({ m: 'ms_kubah', p: [KUBAH_SAFA[0], UJUNG.h, KUBAH_SAFA[1]], ry: 0 })
  const sudut: [number, number][] = [[X0, ZU], [X1, ZU], [X1, ZS], [X0, ZS]]
  // kedua bangunan naik: muka timur, dinding ujung, dan muka masuk
  for (const k of ANNEXES) {
    const [a, b] = annexZ(k), keluar = (q: number): 1 | -1 => (q === a ? -1 : 1), ujung = annexEnd(k), muka = annexMouth(k)
    ruas(a, b, ANNEX.x1, 'z', 1, 'sudut', 'sudut'); ruas(ANNEX.x0, ANNEX.x1, ujung, 'x', keluar(ujung), 'dalam', 'sudut')
    petak.push({ m: 'ms_muka', p: [(ANNEX.x0 + ANNEX.x1) / 2, 0, muka], ry: keluar(muka) > 0 ? 0 : Math.PI, s: [1, 1, 1] }); sudut.push([ANNEX.x1, a], [ANNEX.x1, b])
    kotak(ANNEX.x0, ANNEX.x0 + MUKA.w / 2 - MUKA.half, muka, 'x', keluar(muka), 0.9); kotak(ANNEX.x1 - MUKA.w / 2 + MUKA.half, ANNEX.x1, muka, 'x', keluar(muka), 0.9)
  }
  return { petak: [...petak, ...sudut.map(([p, q]): PetakMs => ({ m: 'ms_sudut', p: [p, 0, q] }))], padat }
}
const SUSUNAN = susun()
/** semua petak muka luar Mas'a */
export const petakMasaa = (): PetakMs[] => SUSUNAN.petak
/** kaki tiang dan alas batunya di luar garis dinding, sebagai kotak padat; pintu dan gerbangnya tetap terbuka */
export const padatMasaa = (): Padat[] => SUSUNAN.padat
/** titik DUNIA berada di dalam kaki muka luar Mas'a, dengan kelonggaran `pad` */
export function diMukaMasaa(wx: number, wz: number, pad = 0): boolean { const [x, z] = toMasaa(wx, wz); return SUSUNAN.padat.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad) }
/** semua petak menurut modulnya */
export function fasadMasaa(): Record<MsModName, Mod[]> {
  const out = Object.fromEntries(Object.keys(MS_MODULES).map((k) => [k, [] as Mod[]])) as Record<MsModName, Mod[]>
  for (const { m, ...mod } of petakMasaa()) out[m].push(mod)
  return out
}

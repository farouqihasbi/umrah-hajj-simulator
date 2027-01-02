import { GATES, MAIN_OUTER, distSeg, inPoly, isMasaaSide, wallRuns, type Pt } from '../../config/haram'
import { ESC, ESC_BLOCKS, ESC_DOORS, MEZ_DOORS, escFootprint } from '../../config/haramEscalators'
import { BADAN_GERBANG, BATU, GERBANG_TIGA, PINTU_ATAS, gateById, gateFrame, gatePoint, gateSpec, petakBatu, rentangBatu } from '../../config/haramGates'
import { MENARA } from '../../config/menaraHaram'
import { PINTU_DINDING, PINTU_SAYAP } from '../../config/pintuFahd'
import { PINTU_G1 } from '../../config/tanggaGerbang1'
import { KA_MODULES, type KaModName } from './fasadAbdullah'
import { MS_MODULES, type MsModName } from './fasadMasaa'
import { SL_W, type SlName } from './sisiLengkungGeo'
import { sudutCembung, type Mod, type ModSpec } from './modules'

/**
 * Fasad luar Masjidil Haram bergaya Perluasan Raja Fahd (public/assets/buildings/fasad_haram.glb, tools/blender/build_fasad_haram.py; bentuknya dari foto: docs/RISET-FASAD.md).
 * Tiap modul setinggi penuh dinding (21 m). Letak pintu dan gerbang dari peta; SUSUNAN jendela di antaranya PERKIRAAN. Data murni; tabrakan ada di Building.tsx, Gates.tsx dan EscalatorBlocks.tsx.
 */
export type FasadModName = 'fs_polos' | 'fs_jendela' | 'fs_masyrabiyah' | 'fs_pintu' | 'fs_mezanin' | 'fs_kanopi' | 'fs_lajur' | 'fs_atas' | 'fs_ajyad' | 'fs_jembatan' | 'fs_gerbang' | 'gb_ukir' | 'sg_serambi' | 'pg_puncak' | 'mn_balkon' | 'fs_kubah' | 'ka_gerbang' | 'menara_hr89' | 'menara_hr137' | 'menara_alas89' | 'menara_alas137' | 'menara_konsol' | MsModName | KaModName | SlName
const DINDING: ModSpec = { lod: [34, 110], r: 12.6, cy: 10.5 }
/** petak batu kelabu muda sisi melengkung, digambar lewat kode (sisiLengkungGeo.ts) */
const SISI: ModSpec = { lod: [18, 60], r: 12.6, cy: 10.5 }, LENGKUNG: ModSpec = { lod: [30, 95], r: 13.4, cy: 10.75 }
export const SL_MODULES: Record<SlName, ModSpec> = { sl_kiri: LENGKUNG, sl_tengah: LENGKUNG, sl_kanan: LENGKUNG, sl_tepi: { ...LENGKUNG, r: 11.5 }, sl_polos: SISI, sl_lajur: SISI, sl_jendela: SISI, sl_jendela3: SISI, sl_jembatan: SISI, sl_ajyad: SISI }
export const FASAD_MODULES: Record<FasadModName, ModSpec> = {
  fs_polos: DINDING, fs_jendela: DINDING, fs_masyrabiyah: DINDING, fs_pintu: DINDING, fs_mezanin: DINDING, fs_lajur: DINDING, fs_atas: DINDING, fs_ajyad: DINDING, fs_jembatan: DINDING,
  fs_kubah: { lod: [32, 90], r: 13.4, cy: 7.3 }, fs_kanopi: { lod: [34, 110], r: 3.8, cy: 10.2 }, fs_gerbang: { lod: [75, 170], r: 23, cy: 15 }, /* ukiran gerbang: dari 75 m sisanya ikut gambar gerbangnya */ gb_ukir: { lod: [28, 75], r: 18, cy: 15.5, far: 260 }, sg_serambi: { lod: [24, 50], r: 15.5, cy: 7.1, far: 90 }, /* digambar lewat kode: puncakGerbangGeo.ts */ pg_puncak: { lod: [60, 150], r: 17, cy: 28 }, mn_balkon: { lod: [60, 130], r: 7.5, cy: 3, far: 360 }, ka_gerbang: { lod: [75, 170], r: 31, cy: 22 },
  menara_hr89: { lod: [50, 112], r: 35, cy: 55 }, menara_hr137: { lod: [65, 130], r: 52, cy: 86.5 }, menara_alas89: { lod: [60, 160], r: 12.4, cy: 10.5 }, menara_alas137: { lod: [60, 160], r: 19, cy: 17.75 }, menara_konsol: { lod: [65, 130], r: 1.3, cy: 0.5 }, ...MS_MODULES, ...KA_MODULES, ...SL_MODULES,
}
/** lebar modul (m), sama dengan `LEBAR` dan `SAMBUNG` di skrip pembuatnya */
export const FS_W = { fs_polos: 3, fs_jendela: 5.6, fs_masyrabiyah: 9, fs_pintu: 4.5, fs_mezanin: 4, fs_kanopi: 5, fs_lajur: 1, fs_atas: 3, fs_ajyad: PINTU_ATAS.lebar, fs_jembatan: 4, ...SL_W } as const
type Dinding = Exclude<FasadModName, MsModName | KaModName | 'sl_kiri' | 'sl_tengah' | 'sl_kanan' | 'sl_tepi' | 'fs_kanopi' | 'fs_gerbang' | 'gb_ukir' | 'sg_serambi' | 'pg_puncak' | 'mn_balkon' | 'fs_kubah' | 'ka_gerbang' | `menara_${string}`>
type Isi = [Dinding, /** lebar terpasang */ number]

const P = 'fs_polos', J = 'fs_jendela', M = 'fs_masyrabiyah'
/** sisi pertama dan terakhir sayap Raja Fahd di `MAIN_OUTER` */
const AWAL_SAYAP = 9, AKHIR_SAYAP = 18
/** susunan setangkup yang dipakai mengisi ruas dinding, dari pendek ke panjang: petak masyrabiyah diapit jendela, seperti di foto */
const SUSUNAN: Dinding[][] = [[P], [J], [M], [J, J], [J, P, J], [J, M, J], [J, P, M, P, J], [J, M, J, M, J], [J, P, M, P, J, P, M, P, J], [J, M, J, M, J, M, J], [J, P, M, J, M, J, M, P, J], [J, P, M, P, J, P, M, P, J, P, M, P, J]]
/** susunan yang sama untuk sisi melengkung: petak lima jendela, disela pilar batu polos (F12) */
const SP = 'sl_polos', SJ = 'sl_jendela', SK = 'sl_jendela3', SUSUNAN_BATU: Dinding[][] = [[SP], [SK], [SP, SP], [SJ], [SP, SP, SP, SP], [SK, SK], [SP, SJ, SP], [SK, SP, SK], [SJ, SJ], [SJ, SP, SJ], [SP, SJ, SP, SJ, SP], [SJ, SK, SJ], [SJ, SJ, SJ], [SJ, SP, SJ, SP, SJ], [SP, SJ, SP, SJ, SP, SJ, SP], [SJ, SP, SJ, SP, SJ, SP, SJ]]
const lebar = (s: Dinding[]) => s.reduce((n, k) => n + FS_W[k], 0)
const LAJUR = { fs: 'fs_lajur', sl: 'sl_lajur' } as const
type Gaya = keyof typeof LAJUR
/** petak melar paling banyak sekian kali, supaya medali dan jendelanya tidak lonjong */
export const MELAR = 1.08
/** isi satu ruas polos sepanjang `len`: susunan terpanjang yang muat, sisanya lajur marmer di kedua ujung */
export function isiRuas(len: number, gaya: Gaya = 'fs'): Isi[] {
  if (len < 0.02) return []
  const s = [...(gaya === 'sl' ? SUSUNAN_BATU : SUSUNAN)].sort((a, b) => lebar(b) - lebar(a)).find((q) => lebar(q) <= len * 1.06), k = s ? Math.min(MELAR, len / lebar(s)) : 0
  const sisa = (len - (s ? lebar(s) * k : 0)) / (s ? 2 : 1), n = Math.max(1, Math.round(sisa)), lajur: Isi[] = sisa > 0.02 ? Array.from({ length: n }, () => [LAJUR[gaya], sisa / n]) : []
  return s ? [...lajur, ...s.map((m): Isi => [m, FS_W[m] * k]), ...lajur] : lajur
}

/** satu sisi dinding dari `a` ke `b`: bukaan di jarak `at` dengan modulnya sendiri, dan ruas polos di antaranya. Menghadap ke luar `poly` */
interface Bukaan { at: number; half: number; /** modul yang mengisi lebar bukaan; kosong = dibiarkan (sudah ada gambarnya) */ isi?: Dinding }
export type Petak = Mod & { m: Dinding }
function sisi(a: Pt, b: Pt, poly: Pt[], bukaan: Bukaan[], gaya: Gaya = 'fs'): Petak[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, ry0 = -Math.atan2(uz, ux)
  const ry = inPoly((a[0] + b[0]) / 2 + Math.sin(ry0) * 1.5, (a[1] + b[1]) / 2 + Math.cos(ry0) * 1.5, poly) ? ry0 + Math.PI : ry0, out: Petak[] = []
  let s = 0
  const taruh = (list: Isi[]) => { for (const [m, w] of list) { out.push({ m, p: [a[0] + ux * (s + w / 2), 0, a[1] + uz * (s + w / 2)], ry, s: [w / FS_W[m], 1, 1] }); s += w } }
  for (const o of [...bukaan].sort((p, q) => p.at - q.at)) {
    taruh(isiRuas(o.at - o.half - s, gaya))
    if (o.isi) { const n = Math.max(1, Math.round((2 * o.half) / FS_W[o.isi])), m = o.isi; taruh(Array.from({ length: n }, () => [m, (2 * o.half) / n])) }
    s = o.at + o.half
  }
  taruh(isiRuas(len - s, gaya)); return out
}
const jarak = (a: Pt, b: Pt, p: Pt) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L }

/** ruas dinding luar di sisi melengkung, dari batu kelabu muda: semuanya selain sayap Raja Fahd (batu biru) dan sisi Mas'a */
export const batuMuda = ([a, b]: [Pt, Pt]): boolean => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, i = MAIN_OUTER.findIndex((p, k) => distSeg(x, z, p, MAIN_OUTER[(k + 1) % MAIN_OUTER.length]) < 0.05); return i < AWAL_SAYAP || i > AKHIR_SAYAP }
/** lajur serong di sudut cembung, menutup celah di antara kedua dinding yang berbelok (pelipit teratas menonjol 0,54 m) */
const sudut = (poly: Pt[], boleh?: (r: [Pt, Pt]) => boolean, gaya: Gaya = 'fs'): Petak[] => sudutCembung(poly, gaya === 'sl' ? 0.38 : 0.54, boleh).map(({ w, ...m }) => ({ ...m, m: LAJUR[gaya], s: [w / FS_W[LAJUR[gaya]], 1, 1] }))
/** dinding luar bangunan utama; ruas di balik menara gerbang dan di balik muka tiga lengkung batu tidak digambar */
export function dindingUtama(): Petak[] {
  const tiga = GATES.filter((g) => gateSpec(g).tiga), atas = GATES.filter((g) => g.atas).map((g) => g.pos), batu = GATES.filter((g) => gateSpec(g).batu).map(rentangBatu)
  const runs = wallRuns(MAIN_OUTER, tiga.map((g) => g.pos), BADAN_GERBANG.sayap - 0.1).filter((r) => !isMasaaSide(r))
  return runs.flatMap(([a, b]) => {
    const gaya: Gaya = batuMuda([a, b]) ? 'sl' : 'fs', jembatan = `${gaya}_jembatan` as const
    // titik gerbang lantai atas di peta sedikit di luar garis dinding; di balik pintu tangga Gerbang 1 dindingnya polos, supaya tidak menumpuk dengan bukaan petak jendela
    const di = (list: Pt[], half: number, isi: Dinding): Bukaan[] => list.filter((p) => distSeg(...p, a, b) < (isi === 'sl_ajyad' ? 2.5 : isi === 'sl_polos' ? 1 : 0.5)).map((p) => ({ at: jarak(a, b, p), half, isi }))
    return sisi(a, b, MAIN_OUTER, [...di(PINTU_DINDING.map((p) => p.at), FS_W.fs_pintu / 2, 'fs_pintu'), ...di(MEZ_DOORS, ESC.door, 'fs_mezanin'), ...di(ESC_DOORS, ESC.door, jembatan), ...di(atas, PINTU_ATAS.lebar / 2, 'sl_ajyad'), ...di([PINTU_G1.at], 3, 'sl_polos'), ...batu.filter((r) => distSeg(...r.at, a, b) < 0.5).map((r) => ({ at: jarak(a, b, r.at), half: r.half }))], gaya)
  }).concat(sudut(MAIN_OUTER, (r) => !isMasaaSide(r) && !batuMuda(r)), sudut(MAIN_OUTER, (r) => !isMasaaSide(r) && batuMuda(r), 'sl'))
}
/** muka tiga lengkung batu kelabu muda: petak lengkungnya dan pilar penutup di kedua ujungnya */
export function gerbangBatuMods(): Record<'sl_kiri' | 'sl_tengah' | 'sl_kanan' | 'sl_tepi', Mod[]> {
  const out: ReturnType<typeof gerbangBatuMods> = { sl_kiri: [], sl_tengah: [], sl_kanan: [], sl_tepi: [] }
  for (const g of GATES.filter((q) => gateSpec(q).batu)) {
    const f = gateFrame(g), P = petakBatu(g), di = (x: number): Mod => { const [a, b] = gatePoint(f, x, 0); return { p: [a, 0, b], ry: f.ry } }
    for (const i of P) out[i < 0 ? 'sl_kiri' : i ? 'sl_kanan' : 'sl_tengah'].push(di(i * BATU.jarak))
    out.sl_tepi.push(di((P[0] - 0.5) * BATU.jarak - BATU.tepi / 2), di((P[P.length - 1] + 0.5) * BATU.jarak + BATU.tepi / 2))
  }
  return out
}
/** kedua bangunan eskalator, sampai 21 m; di atasnya rumah tangga atap yang polos. Pintu masuknya bukaan besar, jadi hanya bagian atasnya yang dilapisi */
export const dindingEskalator = (): Petak[] => ESC_BLOCKS.flatMap((k) => {
  const [a, b, c, d] = escFootprint(k), w = k.width, depan0 = ESC.gallery + 0.15
  return [
    ...sudut([a, b, c, d]), ...sisi(a, b, [a, b, c, d], [{ at: (depan0 + w) / 2, half: (w - depan0) / 2, isi: 'fs_atas' }]), ...sisi(b, c, [a, b, c, d], []),
    ...sisi(d, c, [a, b, c, d], PINTU_SAYAP.filter((p) => p.jenis === 'belakang' && distSeg(...p.at, d, c) < 0.5).map((p) => ({ at: jarak(d, c, p.at), half: w / 6, isi: 'fs_pintu' }))),
    ...sisi(a, d, [a, b, c, d], [{ at: ESC.axis - k.b0, half: ESC.door + 0.4, isi: 'fs_jembatan' }]),
  ]
})
/** semua petak menurut modulnya */
export function fasadMods(): Record<Dinding, Mod[]> {
  const out = Object.fromEntries((Object.keys(FS_W) as (keyof typeof FS_W)[]).filter((k) => k !== 'fs_kanopi').map((k) => [k, [] as Mod[]])) as Record<Dinding, Mod[]>
  for (const { m, ...mod } of [...dindingUtama(), ...dindingEskalator()]) out[m].push(mod)
  return out
}
/** kanopi genting hijau: dua pintu yang berdekatan berbagi satu kanopi, seperti di foto */
export function kanopiFasad(): Mod[] {
  const out: Mod[] = [], dipakai = new Set<string>()
  for (const p of PINTU_DINDING) {
    if (dipakai.has(p.no)) continue
    const q = PINTU_DINDING.find((r) => r !== p && Math.hypot(r.at[0] - p.at[0], r.at[1] - p.at[1]) < 7), d = q ? Math.hypot(q.at[0] - p.at[0], q.at[1] - p.at[1]) : 0
    if (q) dipakai.add(q.no)
    out.push({ p: [q ? (p.at[0] + q.at[0]) / 2 : p.at[0], 0, q ? (p.at[1] + q.at[1]) / 2 : p.at[1]], ry: p.ry, s: [(q ? d + 5 : 6.2) / FS_W.fs_kanopi, 1, 1] })
  }
  return out
}
/** menara (config/menaraHaram.ts): badan dari atap ke atas, dan alas sampai tanah hanya untuk yang menonjol ke luar dinding */
export const menaraMods = (tinggi: 89 | 137): { badan: Mod[]; alas: Mod[] } => {
  const list = MENARA.filter((m) => (m.h > 100 ? 137 : 89) === tinggi), mod = (m: (typeof MENARA)[number]): Mod => ({ p: [m.x, 0, m.z], ry: m.ry })
  return { badan: list.map(mod), alas: list.filter((m) => m.alas).map(mod) }
}
/** alas, tinggi, dan apotema pagar konsol balkon menara; sama dengan `MENARA` di tools/blender/build_fasad_haram.py */
export const KONSOL = { 89: [[34.6, 3.7, 5.35], [66.3, 3.1, 4.4]], 137: [[54.5, 4.2, 5.9], [86, 3.7, 5.1], [113.5, 3.2, 4.4]] } as const
/** konsol muqarnas di bawah semua balkon menara */
export const konsolMods = (): Mod[] => MENARA.flatMap((m) => KONSOL[m.h > 100 ? 137 : 89].map(([y, h, a]): Mod => ({ p: [m.x, y, m.z], ry: m.ry, s: [a, h, a] })))
/** portal tiga lengkung semua gerbang lantai dasar bangunan utama; gerbang yang lebih rendah dipendekkan */
export const gerbangMods = (): Mod[] => GATES.filter((g) => gateSpec(g).tiga).map((g) => { const f = gateFrame(g); return { p: [f.x, 0, f.z], ry: f.ry, s: [1, gateSpec(g).h / GERBANG_TIGA.h, 1] } })
/** muka Gerbang Raja Abdullah */
export const gerbangAbdullah = (): Mod[] => { const f = gateFrame(gateById('abdullah')); return [{ p: [f.x, 0, f.z], ry: f.ry }] }

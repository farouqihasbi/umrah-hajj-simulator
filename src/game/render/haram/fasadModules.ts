import { GATES, MAIN_OUTER, distSeg, inPoly, isMasaaSide, wallRuns, type Pt } from '../../config/haram'
import { ESC, ESC_BLOCKS, ESC_DOORS, MEZ_DOORS, escFootprint } from '../../config/haramEscalators'
import { GERBANG_TIGA, PINTU_ATAS, gateFrame, gateSpec } from '../../config/haramGates'
import { MENARA } from '../../config/menaraHaram'
import { PINTU_DINDING, PINTU_SAYAP } from '../../config/pintuFahd'
import { MS_MODULES, type MsModName } from './fasadMasaa'
import type { Mod, ModSpec } from './modules'

/**
 * Fasad luar Masjidil Haram bergaya Perluasan Raja Fahd (public/assets/buildings/fasad_haram.glb, tools/blender/build_fasad_haram.py; bentuknya dari foto: docs/RISET-FASAD.md).
 * Tiap modul setinggi penuh dinding (21 m). Letak pintu dan gerbang dari peta; SUSUNAN jendela di antaranya PERKIRAAN. Data murni; tabrakan ada di Building.tsx, Gates.tsx dan EscalatorBlocks.tsx.
 */
export type FasadModName = 'fs_polos' | 'fs_jendela' | 'fs_masyrabiyah' | 'fs_pintu' | 'fs_mezanin' | 'fs_kanopi' | 'fs_lajur' | 'fs_atas' | 'fs_ajyad' | 'fs_jembatan' | 'fs_gerbang' | 'menara_hr89' | 'menara_hr137' | 'menara_alas89' | 'menara_alas137' | MsModName
const DINDING: ModSpec = { lod: [34, 110], r: 12.6, cy: 10.5 }
export const FASAD_MODULES: Record<FasadModName, ModSpec> = {
  fs_polos: DINDING, fs_jendela: DINDING, fs_masyrabiyah: DINDING, fs_pintu: DINDING, fs_mezanin: DINDING, fs_lajur: DINDING, fs_atas: DINDING, fs_ajyad: DINDING, fs_jembatan: DINDING,
  fs_kanopi: { lod: [34, 110], r: 3.8, cy: 10.2 }, fs_gerbang: { lod: [75, 170], r: 21, cy: 15 },
  menara_hr89: { lod: [50, 112], r: 35, cy: 55 }, menara_hr137: { lod: [65, 130], r: 52, cy: 86.5 }, menara_alas89: { lod: [60, 160], r: 12.4, cy: 10.5 }, menara_alas137: { lod: [60, 160], r: 19, cy: 17.75 }, ...MS_MODULES,
}
/** lebar modul (m), sama dengan `LEBAR` dan `SAMBUNG` di skrip pembuatnya */
export const FS_W = { fs_polos: 3, fs_jendela: 5.6, fs_masyrabiyah: 9, fs_pintu: 4.5, fs_mezanin: 4, fs_kanopi: 5, fs_lajur: 1, fs_atas: 3, fs_ajyad: PINTU_ATAS.lebar, fs_jembatan: 4 } as const
type Dinding = Exclude<FasadModName, MsModName | 'fs_kanopi' | 'fs_gerbang' | `menara_${string}`>
type Isi = [Dinding, /** lebar terpasang */ number]

const P = 'fs_polos', J = 'fs_jendela', M = 'fs_masyrabiyah'
/** susunan setangkup yang dipakai mengisi ruas dinding, dari pendek ke panjang: petak masyrabiyah diapit jendela, seperti di foto */
const SUSUNAN: Dinding[][] = [[P], [J], [M], [J, J], [J, P, J], [J, M, J], [J, P, M, P, J], [J, M, J, M, J], [J, P, M, P, J, P, M, P, J], [J, M, J, M, J, M, J], [J, P, M, J, M, J, M, P, J], [J, P, M, P, J, P, M, P, J, P, M, P, J]]
const lebar = (s: Dinding[]) => s.reduce((n, k) => n + FS_W[k], 0)
/** petak melar paling banyak sekian kali, supaya medali dan jendelanya tidak lonjong */
export const MELAR = 1.08
/** isi satu ruas polos sepanjang `len`: susunan terpanjang yang muat, sisanya lajur marmer di kedua ujung */
export function isiRuas(len: number): Isi[] {
  if (len < 0.02) return []
  const s = [...SUSUNAN].sort((a, b) => lebar(b) - lebar(a)).find((q) => lebar(q) <= len * 1.06), k = s ? Math.min(MELAR, len / lebar(s)) : 0
  const sisa = (len - (s ? lebar(s) * k : 0)) / (s ? 2 : 1), n = Math.max(1, Math.round(sisa)), lajur: Isi[] = sisa > 0.02 ? Array.from({ length: n }, () => ['fs_lajur', sisa / n]) : []
  return s ? [...lajur, ...s.map((m): Isi => [m, FS_W[m] * k]), ...lajur] : lajur
}

/** satu sisi dinding dari `a` ke `b`: bukaan di jarak `at` dengan modulnya sendiri, dan ruas polos di antaranya. Menghadap ke luar `poly` */
interface Bukaan { at: number; half: number; /** modul yang mengisi lebar bukaan; kosong = dibiarkan (sudah ada gambarnya) */ isi?: Dinding }
export type Petak = Mod & { m: Dinding }
function sisi(a: Pt, b: Pt, poly: Pt[], bukaan: Bukaan[]): Petak[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, ry0 = -Math.atan2(uz, ux)
  const ry = inPoly((a[0] + b[0]) / 2 + Math.sin(ry0) * 1.5, (a[1] + b[1]) / 2 + Math.cos(ry0) * 1.5, poly) ? ry0 + Math.PI : ry0, out: Petak[] = []
  let s = 0
  const taruh = (list: Isi[]) => { for (const [m, w] of list) { out.push({ m, p: [a[0] + ux * (s + w / 2), 0, a[1] + uz * (s + w / 2)], ry, s: [w / FS_W[m], 1, 1] }); s += w } }
  for (const o of [...bukaan].sort((p, q) => p.at - q.at)) {
    taruh(isiRuas(o.at - o.half - s))
    if (o.isi) { const n = Math.max(1, Math.round((2 * o.half) / FS_W[o.isi])), m = o.isi; taruh(Array.from({ length: n }, () => [m, (2 * o.half) / n])) }
    s = o.at + o.half
  }
  taruh(isiRuas(len - s)); return out
}
const jarak = (a: Pt, b: Pt, p: Pt) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L }

/** lajur serong di sudut cembung, menutup celah di antara kedua dinding yang berbelok (pelipit teratas menonjol 0,54 m) */
function sudut(poly: Pt[], boleh: (r: [Pt, Pt]) => boolean = () => true): Petak[] {
  return poly.flatMap((c, i): Petak[] => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length]
    if (!boleh([a, c]) || !boleh([c, b])) return []
    const keluar = ([p, q]: [Pt, Pt]): Pt => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; return inPoly((p[0] + q[0]) / 2 + n[0] * 0.1, (p[1] + q[1]) / 2 + n[1] * 0.1, poly) ? [-n[0], -n[1]] : n }
    const n1 = keluar([a, c]), n2 = keluar([c, b]), L = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]), n: Pt = [(n1[0] + n2[0]) / L, (n1[1] + n2[1]) / L]
    // cekung bila bergerak menjauhi `c` sepanjang dinding pertama berarti menjauhi muka dinding kedua ke arah luar
    if ((c[0] - a[0]) * n2[0] + (c[1] - a[1]) * n2[1] < 0.01) return []
    return [{ m: 'fs_lajur', p: [c[0], 0, c[1]], ry: Math.atan2(n[0], n[1]), s: [(1.08 * Math.sqrt(1 - (L / 2) ** 2) + 0.05) / FS_W.fs_lajur, 1, 1] }]
  })
}
/** dinding luar bangunan utama; ruas di balik menara gerbang tidak digambar */
export function dindingUtama(): Petak[] {
  const tiga = GATES.filter((g) => gateSpec(g).tiga), atas = GATES.filter((g) => g.atas).map((g) => g.pos)
  const runs = wallRuns(MAIN_OUTER, tiga.map((g) => g.pos), gateSpec(tiga[0]).half + gateSpec(tiga[0]).pier - 0.1).filter((r) => !isMasaaSide(r))
  return runs.flatMap(([a, b]) => {
    // titik gerbang lantai atas di peta sedikit di luar garis dinding
    const di = (list: Pt[], half: number, isi: Dinding): Bukaan[] => list.filter((p) => distSeg(...p, a, b) < (isi === 'fs_ajyad' ? 2.5 : 0.5)).map((p) => ({ at: jarak(a, b, p), half, isi }))
    return sisi(a, b, MAIN_OUTER, [...di(PINTU_DINDING.map((p) => p.at), FS_W.fs_pintu / 2, 'fs_pintu'), ...di(MEZ_DOORS, ESC.door, 'fs_mezanin'), ...di(ESC_DOORS, ESC.door, 'fs_jembatan'), ...di(atas, PINTU_ATAS.lebar / 2, 'fs_ajyad')])
  }).concat(sudut(MAIN_OUTER, (r) => !isMasaaSide(r)))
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
/** portal tiga lengkung semua gerbang lantai dasar bangunan utama; gerbang yang lebih rendah dipendekkan */
export const gerbangMods = (): Mod[] => GATES.filter((g) => gateSpec(g).tiga).map((g) => { const f = gateFrame(g); return { p: [f.x, 0, f.z], ry: f.ry, s: [1, gateSpec(g).h / GERBANG_TIGA.h, 1] } })

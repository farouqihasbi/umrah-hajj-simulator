import { CHAMBER, CHAMBER_SHELVES, DAKKA, MIMBAR, MOSQUE_WALLS, MQ, MUKABBARIYAH, OT_BAY, RAUDHAH_SHELVES, RAUDHAH_WOOD_SHELVES, RAWDAH, type Pt } from '../../config/madinah'
import { MIHRABS, PILLARS } from '../../data/nabawiOld'
import type { Mod, ModSpec } from '../haram/modules'
import * as N from './nabawiModules'

/**
 * Interior Masjid Nabawi (public/assets/buildings/nabawi_dalam.glb): bentuk NURBS dari tools/rhino/interior.py jenis 16 sampai 28, dirakit dan
 * diberi cahaya oleh tools/blender/build_nabawi_dalam.py. Letak tiang, lengkung dan petaknya dari nabawiModules.ts. Data murni.
 */
export type NabawiDalamModName = 'nd_tiang' | 'nd_lengkung' | 'nd_plafon' | 'nd_lampu' | 'nd_kubah_geser' | 'nd_tiang_lama' | 'nd_tiang_raudhah' | 'nd_lengkung_lama' | 'nd_kubah_lama' | 'nd_langit_lama' | 'nd_tutup'
  | 'nd_balok' | 'nd_lampu_lama' | 'nd_kisi_selatan' | 'nd_kisi' | 'nd_mihrab_nabawi' | 'nd_mihrab_sulaimani' | 'nd_mihrab_utsmani' | 'nd_mimbar' | 'nd_mukabbariyah' | 'nd_kiblat' | 'nd_pendingin' | 'nd_pintu_lama' | 'nd_dakka' | 'nd_dinding' | 'nd_ruang_kubah' | 'nd_gapura' | 'nd_rak' | 'nd_rak_kayu' | 'nd_kipas'
export const NABAWI_DALAM_MODULES: Record<NabawiDalamModName, ModSpec> = {
  nd_tiang: { lod: [8.5, 22], r: 6, cy: 5.8, far: 150 }, nd_lengkung: { lod: [9, 24], r: 4.9, cy: 9.05, far: 120 }, nd_plafon: { lod: [11, 24], r: 4.4, cy: 12.2, far: 120 }, nd_lampu: { lod: [8, 22], r: 3.8, cy: -2.8, far: 90 }, nd_kubah_geser: { lod: [32, 80], r: 13.1, cy: 1.8, far: 140 },
  nd_tiang_lama: { lod: [6.8, 18], r: 3, cy: 2.8, far: 120 }, nd_tiang_raudhah: { lod: [8.5, 24], r: 3, cy: 2.8, far: 120 }, nd_lengkung_lama: { lod: [10.5, 21.5], r: 3.7, cy: 8, far: 110 }, nd_kubah_lama: { lod: [8.7, 19.5], r: 4.4, cy: 8.7, far: 90 }, nd_langit_lama: { lod: [20, 60], r: 0.8, cy: 0, far: 110 }, nd_tutup: { lod: [30, 80], r: 1.3, cy: 0, far: 160 },
  nd_balok: { lod: [6.5, 17], r: 2.6, cy: 5, far: 60 }, nd_lampu_lama: { lod: [7, 16], r: 2.9, cy: -2.6, far: 80 }, nd_kisi_selatan: { lod: [20, 60], r: 5, cy: 4.3, far: 120 }, nd_kisi: { lod: [18, 50], r: 5, cy: 4.3, far: 120 },
  nd_mihrab_nabawi: { lod: [9.5, 30], r: 4.6, cy: 3.7, far: 120 }, nd_gapura: { lod: [8, 24], r: 3.8, cy: 3, far: 110 }, nd_rak: { lod: [10, 26], r: 2.3, cy: 0.85, far: 80 }, nd_rak_kayu: { lod: [10, 26], r: 2.3, cy: 0.85, far: 80 }, nd_kipas: { lod: [12, 30], r: 1.6, cy: 8.1, far: 60 }, nd_mihrab_sulaimani: { lod: [9.5, 30], r: 3.8, cy: 3.1, far: 120 }, nd_mihrab_utsmani: { lod: [12, 30], r: 5, cy: 4.4, far: 120 },
  nd_mimbar: { lod: [9, 28], r: 5.2, cy: 4, far: 120 }, nd_mukabbariyah: { lod: [10, 30], r: 3.6, cy: 2, far: 120 }, nd_kiblat: { lod: [20, 60], r: 5.9, cy: 5.2, far: 130 }, nd_pendingin: { lod: [12, 30], r: 1.2, cy: 6.25, far: 60 }, nd_pintu_lama: { lod: [12, 30], r: 2.3, cy: 1.8, far: 90 }, nd_dakka: { lod: [13, 34], r: 7.6, cy: 0.7, far: 110 }, nd_dinding: { lod: [12, 30], r: 6.8, cy: 6, far: 160 }, nd_ruang_kubah: { lod: [32, 80], r: 13.1, cy: 0.6, far: 140 },
}
const U = Math.PI, Q = Math.PI / 2
/** tebal badan mihrab (interior.json `tebal`) dan muka dinding kiblat di sisi ruangan */
const TEBAL = { nabawi: 1, sulaimani: 0.95 } as const, WALL_Z = MQ.zQibla - 0.9
/** tiang di petak Raudhah dan di keliling pagar kamar makam, tepinya termasuk: berlapis marmer sampai gelang 2,5 m */
const diRaudhah = ([x, z]: Pt) => x > RAWDAH.x0 - 0.1 && x < CHAMBER.x1 + 0.1 && z > RAWDAH.z0 - 0.1 && z < RAWDAH.z1 + 0.1
const tegak = (p: Pt): Mod => ({ p: [p[0], 0, p[1]] })
/** modul Utsmani dibuat untuk petak 5 × 5 m; ke arah barat-timur diregangkan ke 5,33 m */
const SX = OT_BAY.x / 5

/** dua belas petak pagar kamar makam, menghadap ke luar; sisi selatan (Muwajahah) memakai kisi kuningan */
export function chamberGrilles(): Record<'nd_kisi_selatan' | 'nd_kisi', Mod[]> {
  const k = [0.5, 1.5, 2.5], s: [number, number, number] = [SX, 1, 1]
  return {
    nd_kisi_selatan: k.map((i) => ({ p: [CHAMBER.x0 + i * OT_BAY.x, 0, CHAMBER.z1], s })),
    nd_kisi: [...k.map((i): Mod => ({ p: [CHAMBER.x0 + i * OT_BAY.x, 0, CHAMBER.z0], ry: U, s })), ...k.map((i): Mod => ({ p: [CHAMBER.x1, 0, CHAMBER.z0 + i * OT_BAY.z], ry: Q })), ...k.map((i): Mod => ({ p: [CHAMBER.x0, 0, CHAMBER.z0 + i * OT_BAY.z], ry: -Q }))],
  }
}
/** papan nama mihrab dan tiang: papan mihrab di tiang sebelahnya, supaya mahkota, atap dan mawar di atas mihrabnya tidak tertutup */
export function namePlaques(): { id: string; lines: string[]; p: [number, number, number]; w: number }[] {
  return [
    ...MIHRABS.map((h) => ({ id: h.id, lines: [h.name, h.arab], w: 1.7, p: (h.id === 'nabawi' ? [h.p[0] - OT_BAY.x / 2 - 0.6, 3.4, h.p[1] - 0.42] : h.id === 'utsmani' ? [h.p[0] + OT_BAY.x / 2, 3.4, MQ.zQibla - 3.4 - 0.42] : [h.p[0] - OT_BAY.x / 2, 3.4, h.p[1] - 0.42]) as [number, number, number] })),
    ...PILLARS.map((h) => ({ id: h.id, lines: [h.name, h.arab], w: 1.7, p: [h.p[0] + (h.id === 'mukhallaqah' ? 0.6 : 0), 3.4, h.p[1] - 0.42] as [number, number, number] })),
  ]
}
/** jarak muka lapisan dinding barat dan timur dari garis dindingnya: 2 cm di depan modul gerbang (setengah tebal 1,25 m) */
export const SIDE_FACE = 1.27
/** petak dinding barat dan timur bagian Utsmani yang tidak berpintu, satu petak per jarak tiang; lapisannya sama dengan dinding kiblat */
export function sidePanels(): { barat: Mod[]; timur: Mod[] } {
  const tepi = [...N.OT_ZS, WALL_Z], sisi = (x: number, ke: 1 | -1): Mod[] => {
    const pintu = MOSQUE_WALLS.find((s) => s.a[0] === x && s.b[0] === x)!.gates
    return tepi.slice(1).flatMap((z1, i): Mod[] => { const z0 = tepi[i]; return pintu.some((g) => g > z0 && g < z1) ? [] : [{ p: [x + ke * SIDE_FACE, 0, (z0 + z1) / 2], ry: ke * Q, s: [(z1 - z0) / 5.33, 1, 1] }] })
  }
  return { barat: sisi(MQ.oldX0, 1), timur: sisi(MQ.oldX1, -1) }
}
/** pintu kayu dan jam dinding: di petak di antara Bab as-Salam dan Bab Abu Bakar, seperti gambar acuan pemilik proyek; letak tepatnya PERKIRAAN */
export const OLD_DOOR_Z = CHAMBER.z1 - OT_BAY.z / 2
export function nabawiDalamMods(): Record<NabawiDalamModName, Mod[]> {
  const ot = N.ottomanColumns(), bays = N.ottomanBays(), domed = bays.filter((b) => b.domed), arches = N.ottomanArches(), mih = Object.fromEntries(MIHRABS.map((m) => [m.id, m.p])) as Record<string, Pt>
  const diKamar = (x: number, z: number) => x > CHAMBER.x0 - 0.1 && x < CHAMBER.x1 + 0.1 && z > CHAMBER.z0 - 0.1 && z < CHAMBER.z1 + 0.1, W = (N.OT_XS[17] - N.OT_XS[0]) / 17
  const utsmani = mih.utsmani[0], tepi = bays.filter((b) => Math.abs(b.z + b.d / 2 - MQ.zQibla) < 0.01)
  const kiblat: Mod[] = [...tepi.map((b): Mod => ({ p: [b.x, 0, WALL_Z + 0.02], ry: U, s: [b.w / 5.33, 1, 1] })), ...sidePanels().barat, ...sidePanels().timur]
  return {
    nd_tiang: N.tiangSaudi(), nd_lengkung: N.saudiArches(), nd_plafon: N.saudiCeiling(), nd_lampu: N.nabawiLamps(), nd_kubah_geser: N.slidingDomes().map((m) => ({ p: [m.p[0], MQ.ceil, m.p[2]] })), nd_ruang_kubah: N.slidingDomes().map((m) => ({ p: [m.p[0], MQ.ceil, m.p[2]] })),
    nd_tiang_lama: ot.filter((p) => !diRaudhah(p)).map(tegak), nd_tiang_raudhah: ot.filter(diRaudhah).map(tegak), nd_lengkung_lama: arches,
    nd_kubah_lama: domed.map((b) => ({ p: [b.x, 0, b.z], s: [SX, 1, 1] })), nd_langit_lama: bays.filter((b) => !b.domed && !diKamar(b.x, b.z)).map((b) => ({ p: [b.x, OT_BAY.ceil, b.z], s: [b.w, 1, b.d] })),
    // dinding di atas deret muka bagian Utsmani, menutup selisih tinggi langit-langitnya (10,4 m) dan langit-langit bagian Saudi (12,55 m)
    nd_tutup: bays.filter((b) => Math.abs(b.z - b.d / 2 - MQ.zOttoman) < 0.01).map((b) => ({ p: [b.x, (OT_BAY.ceil + MQ.ceil) / 2, MQ.zOttoman], s: [b.w, 1, 1] })),
    // balok lentera: tidak di pagar kamar makam, tidak di atas Mihrab Nabawi dan Sulaimani
    nd_balok: arches.filter((a) => !diKamar(a.p[0], a.p[2]) && ![mih.nabawi, mih.sulaimani].some((p) => Math.hypot(p[0] - a.p[0], p[1] - a.p[2]) < 1)),
    // satu lampu gantung tiap dua petak kubah, berselang seperti papan catur
    nd_lampu_lama: domed.filter((b) => (Math.round((b.x - N.OT_XS[0]) / W - 0.5) + Math.round((b.z - CHAMBER.z0) / OT_BAY.z - 0.5)) % 2 === 0 && ![MIMBAR, MUKABBARIYAH].some((p) => Math.hypot(p[0] - b.x, p[1] - b.z) < 3)).map((b) => ({ p: [b.x, 11.7, b.z] })),
    ...chamberGrilles(),
    // gapura kuningan di garis kiblat Raudhah, di dua petak sebelah timur Mihrab Nabawi; tiangnya merapat ke tiang marmer
    nd_rak_kayu: RAUDHAH_WOOD_SHELVES.map((r) => ({ p: [(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2] })),
    // kipas angin di petak berkubah yang tidak berlampu gantung, hanya di Raudhah dan satu petak di sekelilingnya
    nd_kipas: domed.filter((b) => (Math.round((b.x - N.OT_XS[0]) / W - 0.5) + Math.round((b.z - CHAMBER.z0) / OT_BAY.z - 0.5)) % 2 !== 0 && b.x > RAWDAH.x0 - OT_BAY.x && b.x < RAWDAH.x1 && b.z > RAWDAH.z0 - OT_BAY.z && b.z < RAWDAH.z1 + 2 * OT_BAY.z && ![MIMBAR, MUKABBARIYAH].some((p) => Math.hypot(p[0] - b.x, p[1] - b.z) < 3)).map((b) => ({ p: [b.x, 0, b.z] })),
    // rak di sisi utara kamar makam lebih tinggi, seperti di gambar acuan 8; mukanya menghadap utara
    nd_rak: [...RAUDHAH_SHELVES.map((r): Mod => ({ p: [(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2] })), ...CHAMBER_SHELVES.map((r): Mod => ({ p: [(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2], ry: U, s: [1, 1.45, 1] }))],
    // dan di kiri kanan Mihrab Sulaimani (gambar acuan 15)
    nd_gapura: [-2.5, -0.5, 2.5, 3.5].map((k) => ({ p: [RAWDAH.x0 + k * OT_BAY.x, 0, RAWDAH.z1] })),
    nd_mihrab_nabawi: [{ p: [mih.nabawi[0], 0, mih.nabawi[1] + TEBAL.nabawi / 2], ry: U }], nd_mihrab_sulaimani: [{ p: [mih.sulaimani[0], 0, mih.sulaimani[1] + TEBAL.sulaimani / 2], ry: U }], nd_mihrab_utsmani: [{ p: [utsmani, 0, WALL_Z], ry: U }],
    // punggung mimbar di sisi kiblat, pintunya menghadap jamaah di utara
    // pelapis dinding dalam perluasan; bangunan Utsmani punya dindingnya sendiri
    nd_dinding: N.nabawiWalls(),
    nd_mimbar: [{ p: [MIMBAR[0], 0, MIMBAR[1]], ry: U }], nd_mukabbariyah: [tegak(MUKABBARIYAH)], nd_dakka: [tegak(DAKKA)],
    nd_kiblat: kiblat,
    // kotak pendingin di tiap jendela, kecuali di petak Mihrab Utsmani yang jendelanya tertutup mawar
    nd_pendingin: kiblat.filter((m) => Math.abs(m.p[0] - utsmani) > 0.5 || m.ry !== U),
    nd_pintu_lama: [{ p: [MQ.oldX0 + SIDE_FACE, 0, OLD_DOOR_Z], ry: Q }],
  }
}
/** empat tiang mukabbariyah (interior.json: tapak 4,2 × 3,4 m, tiang 0,3 m dari tepinya) */
export const mukabbariyahPosts = (): Pt[] => [-1.8, 1.8].flatMap((a) => [-1.4, 1.4].map((b): Pt => [MUKABBARIYAH[0] + a, MUKABBARIYAH[1] + b]))
/** jarak muat: interior baru diunduh saat pemain sedekat ini dari bangunan */
export const DALAM_NEAR = 90
export const nearNabawi = (x: number, z: number, d = DALAM_NEAR) => x > MQ.x0 - d && x < MQ.x1 + d && z > MQ.zNorth - d && z < MQ.zQibla + d

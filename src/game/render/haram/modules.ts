import { FAHD, HH, MAIN_OUTER, MATAF_POLY, RING_OUTER, RING_ROOF, RING, distPoly, arcadeColumns, upperOldCells, upperWingCells, fromFahd, toFahd, inPoly, isMasaaSide, PORTICO_POLY, PORTICO, porticoColumns, porticoPiers, porticoRuns, ringRuns, type Pt } from '../../config/haram'
import { offsetRing } from '../../config/atap'
import { ESC, ESC_BLOCKS, cutRuns, escFootprint, roofWells } from '../../config/haramEscalators'
import { DECOR, hallLamps } from '../../data/haramDecor'
import { hallShafts, ryOf } from '../../data/haramInterior'
import { UPPER_Y } from '../../data/interior'

/**
 * Penataan modul masjid (public/assets/buildings/masjid.glb, tools/blender/build_tahap2.py) di sepanjang poligon OpenStreetMap.
 * Data murni tanpa React, supaya bisa diuji. Tabrakan TIDAK berasal dari sini, tetapi tetap dari config/haram.ts.
 */
export interface Mod { p: [number, number, number]; ry?: number; s?: [number, number, number]; /** kemiringan: tiap meter ke +z modul naik sekian meter (pagar tangga) */ k?: number }
/** jarak kamera (m) mulai memakai tingkat detail 1 dan 2, dan jari-jari pembungkus modul dari titik tengahnya beserta tinggi titik itu */
export interface ModSpec { lod: [number, number]; r: number; cy: number; /** lewat jarak ini tidak digambar */ far?: number }
export type ModName = 'tiang' | 'tiang_kotak' | 'tiang5' | 'tiang5_kotak' | 'tiang2' | 'lengkung' | 'lengkung2' | 'pagar' | 'bola' | 'lentera' | 'fasad' | 'kubah' | 'kubah_putih' | 'fasad_krem' | 'pintu5' | 'kanopi5' | 'mercon' | 'serambi' | 'kubah_serambi' | 'tiang_serambi' | 'pilar_serambi' | 'lampu_atap' | 'ventilasi' | 'atap_kaca'
export const MODULES: Record<ModName, ModSpec> = {
  // tiang lantai dasar: gaya perluasan Saudi pertama, dan gaya sayap Raja Fahd (akhiran 5)
  tiang: { lod: [10, 26], r: 5, cy: 4.95 }, tiang_kotak: { lod: [10, 26], r: 5, cy: 4.95 }, tiang5: { lod: [10, 26], r: 5, cy: 4.95 }, tiang5_kotak: { lod: [10, 26], r: 5, cy: 4.95 }, tiang2: { lod: [13, 34], r: 6, cy: 5.7 },
  lengkung: { lod: [34, 85], r: 5.8, cy: 4.75 }, lengkung2: { lod: [40, 95], r: 9.6, cy: 5.75 },
  pagar: { lod: [22, 60], r: 3.2, cy: 0.8 }, bola: { lod: [18, 50], r: 0.7, cy: 0.5 }, lentera: { lod: [13, 32], r: 1.6, cy: 0.5 },
  fasad: { lod: [30, 100], r: 6, cy: 5.25 },
  pintu5: { lod: [30, 100], r: 6, cy: 5.25 }, kanopi5: { lod: [30, 100], r: 6, cy: 5.25 },
  fasad_krem: { lod: [30, 100], r: 6, cy: 5.25 }, mercon: { lod: [24, 70], r: 2.6, cy: 0.7 }, serambi: { lod: [30, 80], r: 3.7, cy: 7 }, kubah_serambi: { lod: [30, 80], r: 4.8, cy: 8.5 }, tiang_serambi: { lod: [14, 40], r: 2.6, cy: 2.35 }, pilar_serambi: { lod: [30, 80], r: 4.4, cy: 4.25 },
  lampu_atap: { lod: [30, 90], r: 4.2, cy: 3.8 }, ventilasi: { lod: [40, 110], r: 5.2, cy: 0.9 }, atap_kaca: { lod: [70, 200], r: 16, cy: 3.8 },
  kubah: { lod: [6, 16], r: 1.8, cy: 0.8 }, kubah_putih: { lod: [6, 16], r: 1.8, cy: 0.8 },
}
export const BAY = 5.6, FASAD_W = 4.5

/** petak-petak selebar ±`bay` di sepanjang ruas; lebar modul disesuaikan sedikit supaya jumlahnya bulat */
export function along(runs: [Pt, Pt][], bay: number, y: number, sy = 1, outward?: Pt[]): Mod[] {
  const out: Mod[] = []
  for (const [a, b] of runs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / bay)), w = len / n, ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    // +z lokal menghadap (-sin, cos); dibalik bila itu ternyata ke dalam bangunan
    const mx = (a[0] + b[0]) / 2 - Math.sin(ang) * 1.5, mz = (a[1] + b[1]) / 2 + Math.cos(ang) * 1.5
    const ry = -ang + (outward && inPoly(mx, mz, outward) ? Math.PI : 0)
    for (let k = 0; k < n; k++) out.push({ p: [a[0] + Math.cos(ang) * (k + 0.5) * w, y, a[1] + Math.sin(ang) * (k + 0.5) * w], ry, s: [w / bay, sy, 1] })
  }
  return out
}
const loop = (poly: Pt[]): [Pt, Pt][] => poly.map((a, i) => [a, poly[(i + 1) % poly.length]])
const has = (poly: Pt[], p: Pt) => poly.some((q) => q[0] === p[0] && q[1] === p[1])
const notMataf = ([a, b]: [Pt, Pt]) => !(has(MATAF_POLY, a) && has(MATAF_POLY, b))

/** serambi Mataf: lengkung dan lentera yang tergantung di tengahnya */
export const arcade = () => along(loop(MATAF_POLY), BAY, 0)
export const arcadeLamps = (): Mod[] => arcade().map(({ p }) => ({ p: [p[0], 6.2, p[2]] }))
/** pagar tepi teras (di atas serambi) dan tepi atap utama; satu pagar per sisi, tidak bertumpuk */
export const terraceRail = () => along(loop(MATAF_POLY), BAY, HH.ring)
export const roofRail = () => along(loop(RING_OUTER), BAY, HH.main)
/** tepi teras yang tidak berimpit dengan Mataf, dan balkon lantai 2 yang tidak berimpit dengan Mataf */
export const terraceEnds = () => along(loop(RING_ROOF).filter((r) => notMataf(r) && !(has(RING_OUTER, r[0]) && has(RING_OUTER, r[1]))), BAY, UPPER_Y)
export const balconyRail = () => along(ringRuns().balcony.filter(notMataf), BAY, UPPER_Y)
/** lampu bola di atas tiang pagar, tiap dua petak; tiang pagar berada di ujung kiri modul */
export const railLamps = (rail: Mod[]): Mod[] => rail.filter((_, i) => i % 2 === 0).map(({ p, ry = 0, s }) => { const h = (BAY / 2) * (s?.[0] ?? 1); return { p: [p[0] - Math.cos(ry) * h, p[1] + 1.6, p[2] + Math.sin(ry) * h] } })
/** deret lengkung besar lantai atas yang menghadap Mataf: satu lengkung per modul fasad (±15 m) */
export const arcade2 = () => along(loop(RING_OUTER), RING.module, UPPER_Y)

const stand = (pts: Pt[], y: number): Mod[] => pts.map(([x, z]) => ({ p: [x, y, z] }))
/** pilar serambi sudah menjadi bagian modul `lengkung`; tiang bundar hanya digambar di sudut Mataf, menutup celah antara dua petak yang berbelok */
export const cornerColumns = () => arcadeColumns().filter((c) => MATAF_POLY.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.1))
export const roundColumns = (): Mod[] => [...stand(cornerColumns(), 0).map((m): Mod => ({ ...m, s: [1.25, 1, 1.25] })), ...hallShafts().filter((c) => !c.g && !c.kotak)]
export const squareColumns = (): Mod[] => hallShafts().filter((c) => !c.g && c.kotak)
export const wingRound = (): Mod[] => hallShafts().filter((c) => c.g && !c.kotak)
export const wingSquare = (): Mod[] => hallShafts().filter((c) => c.g && c.kotak)
export const groundColumns = (): Mod[] => [...roundColumns(), ...squareColumns(), ...wingRound(), ...wingSquare()]
export const upperColumns = (): Mod[] => upperOldCells().map((c) => ({ p: [c.p[0], UPPER_Y, c.p[1]], ry: ryOf(c, 0) }))
/** setengah lebar umpak tiang lantai atas (tools/rhino/interior.json `tiang_atas`), dipakai tabrakannya */
export const WING_COL2 = 0.48
export const upperWingColumns = (): Mod[] => upperWingCells().map((c) => ({ p: [c.p[0], UPPER_Y, c.p[1]], ry: ryOf(c, 0) }))
export const hallLanterns = () => stand(hallLamps(), DECOR.lampY)

/** mercon rumah tangga atap kedua bangunan eskalator; fasad sampai 21 m ada di fasadModules.ts */
export const escCrest = (): Mod[] => ESC_BLOCKS.flatMap((k) => { const fp = escFootprint(k); return along(loop(fp), FASAD_W, ESC.h + 0.5, 1, fp) })
/** serambi Utsmani di tepi Mataf: lengkung depannya menghadap Ka'bah; di antara tiang marmernya berdiri pilar batu */
export const portico = (): Mod[] => along(porticoRuns(), PORTICO.bay, 0, 1, PORTICO_POLY)
export const porticoPillars = (): Mod[] => porticoPiers().map(({ p, ry }) => ({ p: [p[0], 0, p[1]], ry }))
export const porticoStand = () => { const pier = porticoPiers(); return stand(porticoColumns().filter((c) => !pier.some(({ p }) => p[0] === c[0] && p[1] === c[1])), 0) }

// ---------- perlengkapan atap (letaknya pendekatan menurut foto udara umum dan model rujukan) ----------
/** tiga kubah di atap sayap Raja Fahd (x, z, jari-jari): letak dan garis tengah ±15 m dari peta OSM, dibulatkan ke kisi sayap (config/haram.ts FAHD) */
export const ROOF_DOMES: [number, number, number][] = FAHD.domes.map(([a, b]) => [...fromFahd(a, b), FAHD.domeR])
/** cincin mengikuti bentuk serambi Mataf, diperbesar `f` kali; hanya bagian yang benar-benar di atas atap utama, `pad` meter dari tepinya */
const ring = (f: number) => loop(RING_OUTER.map(([x, z]): Pt => [x * f, z * f]))
const onRoof = (pad: number, dome = 14) => ({ p: [x, , z] }: Mod) => inPoly(x, z, MAIN_OUTER) && distPoly(x, z, MAIN_OUTER) > pad && !inPoly(x, z, RING_OUTER) && ROOF_DOMES.every(([a, b]) => Math.hypot(a - x, b - z) > dome) && roofWells().every((w) => !inPoly(x, z, w) && distPoly(x, z, w) > pad)
/** lampu di kedua sisi jalur keliling: di antara tepi dalam atap dan lajur kereta golf, dan di luar jalur pejalan kaki (config/atap.ts) */
export const roofLamps = (): Mod[] => [8, 40].flatMap((d) => along(loop(offsetRing(d)), 24, HH.main)).filter(onRoof(4)).map(({ p, ry }) => ({ p, ry }))
export const roofVents = (): Mod[] => along(ring(1.62), 26, HH.main).filter(onRoof(9)).map(({ p, ry }) => ({ p, ry }))

/** tempat lajur serong di tiap sudut cembung `poly` untuk modul dinding yang menonjol `tonjol` m; `w` = lebarnya. Hanya di antara dua sisi yang `boleh` */
export function sudutCembung(poly: Pt[], tonjol: number, boleh: (r: [Pt, Pt]) => boolean = () => true): (Mod & { w: number })[] {
  return poly.flatMap((c, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length]
    if (!boleh([a, c]) || !boleh([c, b])) return []
    const keluar = ([p, q]: [Pt, Pt]): Pt => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: Pt = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L]; return inPoly((p[0] + q[0]) / 2 + n[0] * 0.1, (p[1] + q[1]) / 2 + n[1] * 0.1, poly) ? [-n[0], -n[1]] : n }
    const n1 = keluar([a, c]), n2 = keluar([c, b]), L = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]), n: Pt = [(n1[0] + n2[0]) / L, (n1[1] + n2[1]) / L]
    // cekung bila bergerak menjauhi `c` sepanjang dinding pertama berarti menjauhi muka dinding kedua ke arah luar
    if ((c[0] - a[0]) * n2[0] + (c[1] - a[1]) * n2[1] < 0.01) return []
    return [{ p: [c[0], 0, c[1]] as [number, number, number], ry: Math.atan2(n[0], n[1]), w: 2 * tonjol * Math.sqrt(1 - (L / 2) ** 2) + 0.05 }]
  })
}

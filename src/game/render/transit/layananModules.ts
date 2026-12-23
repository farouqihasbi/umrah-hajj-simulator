import { HOME, HOME_DOOR, NAMED, NAMED_SIZE, type Pt } from '../../config/madinah'
import { along, type Mod, type ModSpec } from '../haram/modules'

/** Modul bandara, hotel, bus, mobil dan pohon kurma (public/assets/buildings/layanan.glb, tools/blender/build_tahap6_layanan.py) */
export type LayananModName = 'bus' | 'mobil' | 'hotel_petak' | 'hotel_toko' | 'hotel_mahkota' | 'hotel_pintu' | 'kurma' | 'kolom_palem' | 'fasad_kaca' | 'sabuk' | 'tenda_haji'
export const LAYANAN_MODULES: Record<LayananModName, ModSpec> = {
  bus: { lod: [28, 80], r: 6.9, cy: 1.9 }, mobil: { lod: [18, 55], r: 2.7, cy: 0.7 }, hotel_petak: { lod: [34, 110], r: 5.9, cy: 5.4 }, hotel_toko: { lod: [28, 90], r: 4, cy: 3 }, hotel_mahkota: { lod: [40, 110], r: 2.8, cy: 1.8 }, hotel_pintu: { lod: [35, 110], r: 8.9, cy: 3 },
  kurma: { lod: [22, 60], r: 6.6, cy: 3.8, far: 480 }, kolom_palem: { lod: [45, 110], r: 21.9, cy: 10.4 }, fasad_kaca: { lod: [35, 90], r: 10.4, cy: 10 }, sabuk: { lod: [25, 70], r: 13.2, cy: 2 }, tenda_haji: { lod: [70, 170], r: 41, cy: 22.6 },
}
/** benda satu tingkat detail, hanya dilihat dari dekat di dalam ruangan */
export type PropName = 'bus_dalam' | 'kursi_bus' | 'loket' | 'bangku_tunggu' | 'gerai' | 'troli' | 'prb_ranjang' | 'prb_sofa' | 'prb_kursi' | 'prb_meja' | 'prb_nakas' | 'prb_lampu' | 'prb_tanaman' | 'prb_koper' | 'prb_rak_koper' | 'prb_troli_hotel' | 'prb_lift'
export const PROP_NAMES: PropName[] = ['bus_dalam', 'kursi_bus', 'loket', 'bangku_tunggu', 'gerai', 'troli', 'prb_ranjang', 'prb_sofa', 'prb_kursi', 'prb_meja', 'prb_nakas', 'prb_lampu', 'prb_tanaman', 'prb_koper', 'prb_rak_koper', 'prb_troli_hotel', 'prb_lift']

export const palmMods = (list: Pt[]): Mod[] => list.map(([x, z], i) => { const s = 0.95 + ((i * 7) % 5) * 0.06; return { p: [x, 0, z], ry: i * 2.4, s: [s, s, s] } })

const SHOP_H = 6, FLOOR3 = 10.8, CROWN = 3
interface Tower { x0: number; x1: number; z0: number; z1: number; h: number }
const TOWERS: Tower[] = NAMED.filter((n) => n.kind === 'hotel').map((n) => ({ x0: n.x - NAMED_SIZE.hotel[0] / 2, x1: n.x + NAMED_SIZE.hotel[0] / 2, z0: n.z - NAMED_SIZE.hotel[1] / 2, z1: n.z + NAMED_SIZE.hotel[1] / 2, h: n.h }))
export const HOME_H = 44
const sides = (t: Tower, m: number): [Pt, Pt][] => { const x0 = t.x0 - m, x1 = t.x1 + m, z0 = t.z0 - m, z1 = t.z1 + m; return [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] }
const poly = (t: Tower): Pt[] => [[t.x0, t.z0], [t.x1, t.z0], [t.x1, t.z1], [t.x0, t.z1]]
/** fasad hotel bernama dan hotel pemain: lantai toko, kelompok tiga lantai kamar, dan mahkota. Dipasang 0,4 m di luar balok gedung */
export function hotelFacades(): { petak: Mod[]; toko: Mod[]; mahkota: Mod[] } {
  const petak: Mod[] = [], toko: Mod[] = [], mahkota: Mod[] = []
  const home: Tower = { ...HOME, h: HOME_H }
  for (const t of [...TOWERS, home]) {
    const p = poly(t), run = sides(t, 0.4), body = t.h - SHOP_H, n = Math.max(1, Math.round(body / FLOOR3)), sy = body / n / FLOOR3
    // sisi utara hotel pemain dilubangi portal pintu 12 m
    const ground: [Pt, Pt][] = t === home ? [[[t.x0 - 0.4, t.z0 - 0.4], [HOME_DOOR.x - 6, t.z0 - 0.4]], [[HOME_DOOR.x + 6, t.z0 - 0.4], [t.x1 + 0.4, t.z0 - 0.4]], ...run.slice(1)] : run
    toko.push(...along(ground, 4.2, 0, 1, p))
    for (let k = 0; k < n; k++) petak.push(...along(run, 4.2, SHOP_H + k * sy * FLOOR3, sy, p))
    mahkota.push(...along(run, 4.2, t.h, 1, p))
  }
  return { petak, toko, mahkota }
}
export const homeDoor = (): Mod[] => [{ p: [HOME_DOOR.x, 0, HOME.z0 - 0.4], ry: Math.PI }]
export const HOTEL_TOP = CROWN

// ---------- bandara
/** kolom palem 27 × 27 m; dilebarkan sedikit supaya atap menutup aula selebar 60 m */
export const airportColumns = (city: 'jed' | 'med'): Mod[] => [-15, 15].flatMap((x) => [-36, -9, 18, ...(city === 'med' ? [45] : [])].map((z): Mod => ({ p: [x, 0, z], s: [30 / 27, 1, 1] })))
/** tenda Terminal Haji Jeddah di atas pelataran bus */
export const hajjTents = (): Mod[] => [-45.75, 0, 45.75].map((x) => ({ p: [x, 0, 55] }))
export const hajjMasts = (): Pt[] => [-1.5, -0.5, 0.5, 1.5].flatMap((k) => [-0.5, 0.5].map((s): Pt => [k * 45.75, 55 + s * 45.75]))

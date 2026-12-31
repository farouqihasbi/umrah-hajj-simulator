import { inKa } from '../config/perluasan'
import { inMainHall } from '../config/haram'
import type { NavGraph, NavNode } from '../logic/navgraph'
import { HARAM_NAV } from './haramNav'

/**
 * Akses bertahap per zona (master prompt V2 bagian 4): tidak semua tingkat dibuka dalam satu versi permainan.
 * Zona yang `open: false` belum dimodelkan atau belum punya jalur yang teruji; ia tampil di peta sebagai "belum dibuka",
 * dan setiap ruas navigasi yang menyentuh simpul di zona tertutup dianggap ditutup.
 */
export type ZoneKey = 'mataf' | 'dasar' | 'teras' | 'lantai2' | 'masaa1' | 'lantai3' | 'atap' | 'utara'
export interface AccessZone { id: ZoneKey; name: string; open: boolean; via: string; note?: string }
export const HARAM_ACCESS: AccessZone[] = [
  { id: 'mataf', name: 'Lantai Mataf: pelataran tawaf dan lorong di sekelilingnya', open: true, via: 'tangga, eskalator dan lift dari lantai dasar', note: 'beda tingginya perkiraan; basemen di luar lorong belum dibuat' },
  { id: 'dasar', name: 'Lantai dasar: ruang shalat, Mas\'a', open: true, via: 'gerbang' },
  { id: 'teras', name: 'Lantai atas: teras di atas serambi Mataf', open: true, via: 'lift sisi barat, atau eskalator dan tangga Gerbang Raja Fahd lewat ruang shalat lantai 2' },
  { id: 'lantai2', name: 'Lantai atas: ruang shalat lantai 2', open: true, via: 'eskalator dan tangga Gerbang Raja Fahd, atau dari teras lewat deret lengkung', note: 'tata ruang interpretatif' },
  { id: 'masaa1', name: "Lantai satu Mas'a", open: true, via: 'eskalator dan lift Gerbang 16 Al-Arqam, tangga dan lift Marwah', note: 'bentuk bangunan naiknya dan letak persis liftnya perkiraan' },
  { id: 'lantai3', name: 'Lantai 3', open: false, via: '-', note: 'belum dimodelkan' },
  { id: 'atap', name: 'Atap masjid', open: true, via: 'tangga, eskalator dan lift Gerbang Raja Fahd', note: "letak lajur kereta golf dan loket perkiraan; atap Mas'a belum dibuka" },
  { id: 'utara', name: 'Perluasan Raja Abdullah (utara)', open: true, via: 'Gerbang Raja Abdullah, pintu di sisi Ka\'bah, dan tiga jembatan dari lantai atas', note: 'lantai dasar dan lantai atas; letak halaman, kubah, eskalator dan jembatan dari peta, tiang dan tinggi lantainya perkiraan; lantai di atasnya belum dibuat' },
]
/** zona sebuah simpul navigasi: lantai 0 = dasar; lantai 2 = lantai satu Mas'a; lantai 3 = atap; lantai 4 = Mataf; lantai 1 = ruang shalat lantai 2 bila di luar cincin teras, selain itu teras */
export const zoneOfNode = (n: NavNode): ZoneKey => (inKa(n.pos[0], n.pos[1]) ? 'utara' : n.floor === 4 ? 'mataf' : n.floor === 0 ? 'dasar' : n.floor === 2 ? 'masaa1' : n.floor === 3 ? 'atap' : inMainHall(n.pos[0], n.pos[1]) ? 'lantai2' : 'teras')
/** graf dengan ruas yang menyentuh zona tertutup ditandai `closed`, sehingga rute tidak pernah melewatinya */
export function openGraph(g: NavGraph, zones: AccessZone[] = HARAM_ACCESS): NavGraph {
  const shut = new Set(zones.filter((z) => !z.open).map((z) => z.id)), zone = new Map(g.nodes.map((n) => [n.id, zoneOfNode(n)]))
  if (![...zone.values()].some((z) => shut.has(z))) return g
  return { ...g, edges: g.edges.map((e) => (shut.has(zone.get(e.a)!) || shut.has(zone.get(e.b)!) ? { ...e, closed: true } : e)) }
}
/** graf navigasi yang dipakai permainan: tanpa ruas ke zona yang belum dibuka */
export const HARAM_NAV_OPEN = openGraph(HARAM_NAV)

import { BAY, GOLF, LANE, LOKET, ROOF_Y, laneAt } from '../config/atap'
import { ROOF2_ESC, innerWell } from '../config/haramEscalators'
import { BLOK, LUBANG, POLOS, blokMesin, blokPolos, cungkupAtap, lubangSayap, lubangUtara } from '../config/atapLama'
import { TINGGI_PUNCAK, badanPuncak } from '../config/puncakGerbang'
import { FAHD, HH, type Pt } from '../config/haram'
import { KUBAH_ATAP } from '../config/fahd'
import { INCLINES, holeOf } from '../config/haramStairs'
import { ROOF_DOMES, roofLamps, type Mod } from '../render/haram/modules'

/** Isi lantai atap Masjidil Haram (config/atap.ts): penaungan di atas tangga dan eskalator, kereta golf yang diparkir, loket, dan benda padatnya */

/** penaungan `at_kanopi` (tools/rhino/interior.json): lebar, panjang, tinggi lengkungnya, dan setengah jarak antartiangnya */
export const KANOPI = { w: 5, d: 9, h: 3.9, px: 2.3, pz: 4.1 } as const
/** satu penaungan di tiap puncak tangga dan eskalator; +z modul = arah naik. Bentuknya perkiraan: sumber hanya menyebut jalan naiknya. Di atas eskalator digeser 0,45 m ke dalam supaya tiang luarnya tetap di pelat */
export const canopies = (): Mod[] => [...INCLINES.filter((i) => i.slab === 'atap').map(holeOf), ...ROOF2_ESC.map((g): Pt[] => { const [a, b, c, d] = innerWell({ ...g, b: g.b + 0.45 }); return [a, d, c, b] })].map(([a, b, c, d]) => {
  const at = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], lo = at(a, d), hi = at(b, c), l = Math.hypot(hi[0] - lo[0], hi[1] - lo[1])
  // digeser 0,6 m ke arah puncak supaya orang yang melangkah keluar masih ternaungi
  return { p: [(lo[0] + hi[0]) / 2 + ((hi[0] - lo[0]) / l) * 0.6, ROOF_Y, (lo[1] + hi[1]) / 2 + ((hi[1] - lo[1]) / l) * 0.6], ry: Math.atan2(hi[0] - lo[0], hi[1] - lo[1]) }
})
/** kereta yang menunggu penumpang: berjajar di sisi luar lajur, menghadap lajur */
export const parkedCarts = (): Mod[] => Array.from({ length: GOLF.parked }, (_, i) => { const { p, ry } = laneAt(BAY + (i - (GOLF.parked - 1) / 2) * GOLF.gap, LANE.half + 0.8 + GOLF.d / 2); return { p: [p[0], ROOF_Y, p[1]], ry: ry + Math.PI / 2 } })
/** loket tiket di ujung deret kereta, menghadap jalur pejalan kaki */
export const ticketBooth = (): Mod => { const { p, ry } = laneAt(BAY - (GOLF.parked / 2) * GOLF.gap - 3.5, LANE.half + 3); return { p: [p[0], ROOF_Y, p[1]], ry: ry - Math.PI / 2 } }

/** benda padat di atap: kotak (setengah lebar, setengah panjang) atau tabung (jari-jari), setinggi `h` dari lantai atap */
export interface RoofSolid { x: number; z: number; ry: number; h: number; hw: number; hd: number; r?: number }
export function roofSolids(): RoofSolid[] {
  const box = (hw: number, hd: number, h: number) => ({ p, ry = 0 }: Mod): RoofSolid => ({ x: p[0], z: p[2], ry, h, hw, hd }), pole = (r: number, h: number) => (x: number, z: number): RoofSolid => ({ x, z, ry: 0, h, hw: r, hd: r, r })
  return [
    ...[...lubangSayap(), ...lubangUtara()].map((k): RoofSolid => ({ ...k, h: LUBANG.h })), ...blokMesin().map((k): RoofSolid => ({ ...k, h: BLOK.h })), ...blokPolos().map((k): RoofSolid => ({ ...k, h: POLOS.h })), ...cungkupAtap().map((k): RoofSolid => ({ ...k, h: POLOS.cungkup })), ...badanPuncak().map((k): RoofSolid => ({ ...k, h: TINGGI_PUNCAK })), ...parkedCarts().map(box(GOLF.w / 2, GOLF.d / 2, GOLF.h)), box(LOKET.w / 2, LOKET.d / 2, LOKET.h)(ticketBooth()),
    ...roofLamps().map(({ p }) => pole(0.35, 7)(p[0], p[2])), ...ROOF_DOMES.map(([x, z]) => pole(KUBAH_ATAP.alas - 0.2, KUBAH_ATAP.puncak)(x, z)),
    ...canopies().flatMap(({ p, ry = 0 }) => [-1, 1].flatMap((i) => [-1, 1].map((j) => pole(0.16, 3)(p[0] + Math.cos(ry) * KANOPI.px * i + Math.sin(ry) * KANOPI.pz * j, p[2] - Math.sin(ry) * KANOPI.px * i + Math.cos(ry) * KANOPI.pz * j)))),
  ]
}
/** jarak titik (x, z) ke muka benda padat terdekat (negatif = di dalamnya) */
export const solidGap = (s: RoofSolid, x: number, z: number) => {
  const dx = x - s.x, dz = z - s.z
  if (s.r) return Math.hypot(dx, dz) - s.r
  const u = Math.abs(dx * Math.cos(s.ry) - dz * Math.sin(s.ry)) - s.hw, v = Math.abs(dx * Math.sin(s.ry) + dz * Math.cos(s.ry)) - s.hd
  return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)
}

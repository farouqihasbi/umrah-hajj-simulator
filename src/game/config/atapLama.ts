import { LANE, WALK_OFF, offsetRing } from './atap'
import { FAHD, RING_OUTER, fromFahd, type Pt } from './haram'

/**
 * Perlengkapan atap masjid lama (bangunan utama, 21 m), menggantikan bak ventilasi karangan yang dulu.
 * Letak di sayap Raja Fahd diukur dari citra satelit 2019 (F4) yang dicocokkan dengan delapan titik di peta (galat sampai ±2 m), lalu dibandingkan dengan foto udara F3
 * dan render rujukan pemilik (F11). docs/RISET-FASAD.md. Tingginya, isi hamparan saf, dan susunan di sisi utara PERKIRAAN. Satuan sayap: kerangka `fromFahd` (a, b).
 */
/** lubang cahaya di antara sayap dan cincin Mataf: lima berjajar. Di satelit pusatnya 3,5 m lebih ke selatan; digeser supaya jalur jalan kaki lewat di antaranya */
export const LUBANG = { half: 4, depth: 7.6, b: 124.3, a: [-29, -13.5, 2, 17.5, 33], bibir: 0.35, h: 1.15 } as const
/** tiga lubang lebih kecil di atap sisi utara (F11): letak di sepanjang sisi cincin PERKIRAAN */
const LUBANG_UTARA = { half: 3.4, depth: 5.5, off: 50, t: [0.3, 0.5, 0.7], sisi: 3 } as const
/** dua blok mesin pendingin beratap datar di sayap: [a0, a1, b0, b1] */
export const BLOK = { h: 4.2, kaki: 0.3, isi: [[52, 84, 50.5, 73.5], [-88.5, -66.5, 100, 117]] as [number, number, number, number][] } as const
/** blok polos beratap datar dan dua cungkup bertiang di sekeliling cincin, menurut gambar F11; letaknya digeser ke tempat yang bebas jalur, ukurannya PERKIRAAN. [x, z, setengah lebar, setengah dalam]; memanjang sejajar cincin */
export const POLOS = { h: 4, kotak: [[-206, 52, 7, 5], [68, -136, 6.5, 4.5], [31, 138, 6, 4], [-98, 142, 7.5, 5]] as [number, number, number, number][], /** tinggi cungkup dan dinding rendah di bawahnya */ cungkup: 3.5, tembok: 1.2, naung: [[-138, -78, 6, 4.5], [-34, -154, 6, 4.5]] as [number, number, number, number][] } as const
/** saluran air hujan berkisi di lantai sayap. Dua yang pertama di satelit mulai dari dekat dinding (b 22 sampai 60); di sini digeser karena di sana ada tempat wudu */
export const SALURAN: Pt[][] = [[[-32, 50], [-32, 78]], [[32.5, 50], [32.5, 78]], [[-90, 88], [-60, 91.5], [-50, 95.5]], [[53, 99], [56, 90], [70, 87], [88, 84.5]]]
/** tiang lampu sorot di sayap (a, b) */
export const SOROT: Pt[] = [[-51, 58], [47.5, 57], [-52, 114], [46.5, 111]]
/** tembok tepi atap: tebal, tinggi, dan tinggi penutupnya */
export const TEPI = { tebal: 0.45, h: 1.35, tutup: 0.16 } as const
/** karpet saf: jarak antarsaf, lebar karpetnya, dan jarak bebas dari benda dan jalur */
export const KARPET = { saf: 1.35, lebar: 0.85, bebas: 0.9, jalur: 1.7, lorong: 4 } as const

export interface KotakAtap { x: number; z: number; ry: number; hw: number; hd: number }
const sayap = (a: number, b: number, hw: number, hd: number): KotakAtap => { const [x, z] = fromFahd(a, b); return { x, z, ry: -FAHD.ang, hw, hd } }
export const lubangSayap = (): KotakAtap[] => LUBANG.a.map((a) => sayap(a, LUBANG.b, LUBANG.half, LUBANG.depth))
export const lubangUtara = (): KotakAtap[] => {
  const U = LUBANG_UTARA, i = RING_OUTER.findIndex((p) => p[0] === -83.3), r = offsetRing(U.off), p = r[i], q = r[(i + 1) % r.length], ry = -Math.atan2(q[1] - p[1], q[0] - p[0])
  return U.t.map((t) => ({ x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, ry, hw: U.depth, hd: U.half }))
}
export const blokMesin = (): KotakAtap[] => BLOK.isi.map(([a0, a1, b0, b1]) => sayap((a0 + a1) / 2, (b0 + b1) / 2, (a1 - a0) / 2, (b1 - b0) / 2))
const sejajar = ([x, z, hw, hd]: [number, number, number, number]): KotakAtap => ({ x, z, ry: -Math.atan2(x, -z), hw, hd })
export const blokPolos = (): KotakAtap[] => POLOS.kotak.map(sejajar)
export const cungkupAtap = (): KotakAtap[] => POLOS.naung.map(sejajar)
/** hamparan saf di sayap, [a0, a1, b0, b1]: disela lorong, saluran air dan kubah, seperti di F3 */
export const HAMPARAN: [number, number, number, number][] = [
  [-28, 6, 32, 70], [13, 28.5, 32, 70], [-86, -58, 50, 84], [-54, -36, 34, 84], [36.5, 50, 26, 48], [54, 84, 28, 47], [-62, -33, 99, 113], [-28, 6, 97.5, 112.5], [13, 42, 97.5, 112.5], [60, 88, 92, 115], [36, 49, 62, 94],
]
/** cincin saf di luar jalur pejalan kaki, di bagian atap selain sayap */
export const CINCIN_SAF = { dalam: WALK_OFF + 3, luar: 46, petak: 17, awal: LANE.off } as const

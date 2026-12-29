import type { Pt } from './haram'
import { KA_AXES, inKa } from './perluasan'
import { KA_U, kaRy, kutub, terhadap } from './perluasanDasar'

/**
 * Kompleks bertingkat di utara Perluasan Raja Abdullah: empat jembatan beratap hijau, empat gedung layanan radial, tiga kipas teras berundak dengan poros tangganya, dan serambi
 * di tepi belakang. Semuanya tersusun melingkar berpusat di Ka'bah, segaris dengan poros gedung perluasan, jadi dipakai kerangka kutub yang sama (`kutub`).
 *  - DARI PETA (OpenStreetMap lewat Overture 2026-12-16): letak keempat jembatan, lebarnya ±19 m, r 392 sampai 501, bawahnya terbuka 9,5 m, tingginya 25 m.
 *  - DARI SATELIT 2019 (F4, dicocokkan dengan kubah dan Ka'bah, galat ±5 m): jarak gedung, kepala gedung, letak poros tangga, dan undakan tiap ±20 m. Saat itu bangunannya belum selesai.
 *  - DARI RENDER RUJUKAN PEMILIK (F11): bentuk, warna, jendela, gapura, helipad.
 *  - PERKIRAAN: semua tinggi selain jembatan, dan jumlah undakan. Belum bisa dimasuki; hanya dilihat dari pelataran.
 */
const S = (k: number) => k * KA_U
/** poros jembatan dan gedung layanan (derajat dari poros kehormatan), segaris dengan deret eskalator perluasan */
export const POROS = [-35.1, -15.1, 15.1, 35.1] as const
export const JEMBATAN = { r0: 392.6, r1: 501, half: 9.6, bawah: 9.5, atas: 25, n: 10, pilar: 1.3, tebalPilar: 1.1, bubung: 30 } as const
/** gedung layanan: kepala yang lebih lebar di ujung pelataran, lalu badan memanjang ke utara */
export const GEDUNG = { r0: 501, kepala: 541, r1: 690, half: 14, halfKepala: 22, h: 46, dasar: 17 } as const
/** teras berundak: undakan ke-j mulai di r0 + j·langkah, lantainya setinggi y0 + j·naik */
export const UNDAK = { r0: 503, langkah: 21.5, n: 8, y0: 8.2, naik: 4.9, petak: 5.4 } as const
export const TEPI_UTARA = { r0: 675, r1: 692, h: 52 } as const
/** tiga kipas teras di antara gedung layanan, dan poros tangga di dalamnya */
export const KIPAS = [{ a0: POROS[0], a1: POROS[1], tangga: [-27.7, -22.4] }, { a0: POROS[1], a1: POROS[2], tangga: [-3.1, 3.1] }, { a0: POROS[2], a1: POROS[3], tangga: [22.4, 27.7] }] as const
export const TANGGA_UTARA = { r0: 484, half: 3.6, h: 6.2 } as const
export const HELIPAD = { r: 521, jari: 18.5, y: 52.5, poros: [POROS[1], POROS[2]] } as const
/**
 * Dua menara besar di sisi luar gedung layanan terluar. Sumbernya HANYA gambar rujukan pemilik (F11): letak, lebar dan tingginya diukur dari gambar itu setelah kameranya dicocokkan dengan
 * denah (galat tinggi ±10%). Tidak ada di peta, belum ada di satelit 2019, dan sumber tertulis menghitung 13 menara yang semuanya sudah ada di `MINARETS`; karena itu tidak dimasukkan ke sana.
 * `s` = jarak sumbunya ke luar dari poros gedung, `half` = setengah lebar alas.
 */
export const MENARA_UTARA = { r: 590, s: 14, half: 15, h: 400 } as const
export const menaraUtara = (): { x: number; z: number; a: number; sisi: 1 | -1 }[] => ([[POROS[0], -1], [POROS[3], 1]] as const).map(([a, sisi]) => { const [x, z] = kutub(MENARA_UTARA.r, a, sisi * MENARA_UTARA.s); return { x, z, a, sisi } })

const DEG = 180 / Math.PI
export const undakR = (j: number) => UNDAK.r0 + j * UNDAK.langkah
export const undakY = (j: number) => (j < 0 ? 0 : UNDAK.y0 + j * UNDAK.naik)
/** batas sudut kipas pada jarak `r`: sampai satu meter di dalam dinding gedung layanan di kedua sisinya */
export const batasKipas = (k: { a0: number; a1: number }, r: number): [number, number] => { const g = Math.asin(((r < GEDUNG.kepala ? GEDUNG.halfKepala : GEDUNG.half) - 1) / r) * DEG; return [k.a0 + g, k.a1 - g] }

/** kawasan kompleks beserta pelatarannya; gedung sementara dari peta kota di dalamnya tidak digambar */
export const inKompleksUtara = (x: number, z: number, pad = 0) => { const r = Math.hypot(x, z), { s } = terhadap(0, x, z), a = Math.asin(Math.max(-1, Math.min(1, s / r))) * DEG; return terhadap(0, x, z).r > 0 && r > 380 - pad && r < TEPI_UTARA.r1 + pad && Math.abs(a) < 38.5 }

export interface PadatUtara { x: number; z: number; ry: number; hw: number; hd: number; h: number }
const kotak = (a: number, r: number, s: number, hw: number, hd: number, h: number): PadatUtara => { const [x, z] = kutub(r, a, s); return { x, z, ry: kaRy(a), hw, hd, h } }
/** pilar jembatan: di kedua tepi, satu di tiap batas petak */
export const pilarJembatan = (): PadatUtara[] => POROS.flatMap((a) => Array.from({ length: JEMBATAN.n + 1 }, (_, i) => JEMBATAN.r0 + JEMBATAN.pilar + ((JEMBATAN.r1 - JEMBATAN.r0 - 2 * JEMBATAN.pilar) * i) / JEMBATAN.n)
  .flatMap((r) => [-1, 1].map((k) => kotak(a, r, k * (JEMBATAN.half - JEMBATAN.tebalPilar), JEMBATAN.tebalPilar, JEMBATAN.pilar, JEMBATAN.bawah))).filter((p) => !inKa(p.x, p.z)))
/** benda padat yang bisa disentuh dari pelataran: pilar jembatan, kepala gedung, dinding undakan terdepan dan kaki poros tangga */
export const padatUtara = (): PadatUtara[] => [
  ...pilarJembatan(),
  ...POROS.map((a) => kotak(a, (GEDUNG.r0 + GEDUNG.kepala) / 2, 0, GEDUNG.halfKepala, (GEDUNG.kepala - GEDUNG.r0) / 2, 20)),
  ...KIPAS.flatMap((k) => { const [a, b] = batasKipas(k, UNDAK.r0), n = 8, w = (b - a) / n; return Array.from({ length: n }, (_, i) => kotak(a + (i + 0.5) * w, UNDAK.r0 + 5, 0, (UNDAK.r0 * w) / DEG / 2 + 0.6, 5, 20)) }),
  ...KIPAS.flatMap((k) => k.tangga.map((a) => kotak(a, (TANGGA_UTARA.r0 + UNDAK.r0) / 2, 0, TANGGA_UTARA.half, (UNDAK.r0 - TANGGA_UTARA.r0) / 2, 20))),
]
/** pelataran marmer sampai kaki teras; bagian yang di luar batas dunia hanya dilihat */
export const pelataranUtara = (): Pt[] => { const n = 48, a = 37; return [...Array.from({ length: n + 1 }, (_, i) => kutub(386, -a + (2 * a * i) / n)), ...Array.from({ length: n + 1 }, (_, i) => kutub(UNDAK.r0 + 2, a - (2 * a * i) / n))] }
/** poros lorong gedung perluasan yang segaris dengan jembatan; dipakai uji */
export const POROS_KA = KA_AXES.map(S)

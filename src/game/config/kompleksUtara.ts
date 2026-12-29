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
/** blok menjorok di muka teras: sejauh `maju` m; di antaranya bidang mundur untuk gapura (`celah`) dan di tepi (`tepi`, atau `tangga` di samping poros tangga) */
export const BLOK = { maju: 3.2, celah: 10, tepi: 4.5, tangga: 6.5 } as const
/** dinding tengah di lantai dasar bagian di antara dua poros tangga, menjorok ke pelataran: rumah sakit di kipas tengah, dinding berlengkung buta di kedua kipas samping */
export const DINDING_TENGAH = { maju: 6, half: 6.5, serong: 3 } as const
/** halaman bertangga di kipas tengah: menggantikan undakan ke-`dari` sampai ke-`sampai`, naik sampai teras teratas di depan gapura besar */
export const HALAMAN = { kipas: 1, bagian: 1, dari: 5, sampai: 7 } as const
/**
 * Belokan kedua gedung layanan terluar, diukur dari F11 (galat ±10 m): di belakang lehernya, gedung melebar `dalam` m ke arah dalam (blok melintang r0 sampai r1), lalu memanjang ke belakang
 * sebagai lengan selebar `lengan`. Ruang di antara lengan dan sisi luarnya berbeda di kedua sisi: di timur blok setinggi gedung yang melebar ke luar (`SAYAP`), di barat bangunan beratap rendah.
 */
export const BELOKAN = { r0: 586, r1: 615, dalam: 46, lengan: 14, rendah: 30 } as const
/** sayap gedung terluar timur ke arah luar, di utara menara besar */
export const SAYAP = { r0: 615, r1: 690, lebar: 22 } as const
export const undakR = (j: number) => UNDAK.r0 + j * UNDAK.langkah
export const undakY = (j: number) => (j < 0 ? 0 : UNDAK.y0 + j * UNDAK.naik)
/** batas sudut kipas pada jarak `r`: sampai satu meter di dalam dinding gedung layanan di kedua sisinya. `depan` = pakai dinding di depan belokan gedung terluar, untuk lantai yang berakhir di sana */
export const batasKipas = (k: { a0: number; a1: number }, r: number, depan = false): [number, number] => {
  const g = (a: number) => Math.asin(((r < GEDUNG.kepala ? GEDUNG.halfKepala : r >= BELOKAN.r0 && !depan && Math.abs(a) === POROS[3] ? BELOKAN.dalam : GEDUNG.half) - 1) / r) * DEG; return [k.a0 + g(k.a0), k.a1 - g(k.a1)]
}
/** ketiga bagian kipas pada jarak `r`, dipisahkan kedua poros tangga */
export const bagianKipas = (k: (typeof KIPAS)[number], r: number, depan = false): [number, number][] => { const [a, b] = batasKipas(k, r, depan), L = [a, ...k.tangga, b]; return [0, 1, 2].map((i) => [L[i], L[i + 1]]) }
export interface Ruas { a0: number; a1: number; blok: boolean; /** gapura berdiri di tengah ruas ini */ gapura?: boolean }
/** susunan muka satu undakan di satu bagian kipas: mundur, blok, celah gapura, blok, mundur (derajat). Bagian sempit di samping belokan gedung: celah gapura, blok, mundur */
export function susunanBaris(k: (typeof KIPAS)[number], bagian: number, r: number): Ruas[] {
  const [s0, s1] = bagianKipas(k, r)[bagian], m = DEG / r, e0 = (bagian === 0 ? BLOK.tepi : BLOK.tangga) * m, e1 = (bagian === 2 ? BLOK.tepi : BLOK.tangga) * m, c = (s0 + s1) / 2, h = (BLOK.celah / 2) * m
  if ((s1 - s0) / m < 40 && bagian !== 1) { const q: Ruas[] = bagian === 0 ? [{ a0: s0, a1: s0 + 2 * h, blok: false, gapura: true }, { a0: s0 + 2 * h, a1: s1 - e1, blok: true }, { a0: s1 - e1, a1: s1, blok: false }] : [{ a0: s0, a1: s0 + e0, blok: false }, { a0: s0 + e0, a1: s1 - 2 * h, blok: true }, { a0: s1 - 2 * h, a1: s1, blok: false, gapura: true }]; return q }
  const L = [s0, s0 + e0, c - h, c + h, s1 - e1, s1]; return [0, 1, 2, 3, 4].map((i) => ({ a0: L[i], a1: L[i + 1], blok: i % 2 === 1, gapura: i === 2 }))
}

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
  // blok menjorok di lantai dasar, dan dinding tengah di antara kedua poros tangga
  ...KIPAS.flatMap((k) => [0, 2].flatMap((b) => susunanBaris(k, b, UNDAK.r0).filter((q) => q.blok).flatMap((q) => { const n = 3, w = (q.a1 - q.a0) / n; return Array.from({ length: n }, (_, i) => kotak(q.a0 + (i + 0.5) * w, UNDAK.r0 - BLOK.maju / 2, 0, (UNDAK.r0 * w) / DEG / 2 + 0.2, BLOK.maju / 2 + 0.3, 20)) }))),
  ...KIPAS.map((k) => kotak((k.tangga[0] + k.tangga[1]) / 2, UNDAK.r0 - DINDING_TENGAH.maju / 2, 0, DINDING_TENGAH.half + DINDING_TENGAH.serong / 2, DINDING_TENGAH.maju / 2, 20)),
  ...KIPAS.flatMap((k) => k.tangga.map((a) => kotak(a, (TANGGA_UTARA.r0 + UNDAK.r0) / 2, 0, TANGGA_UTARA.half, (UNDAK.r0 - TANGGA_UTARA.r0) / 2, 20))),
]
/** pelataran marmer sampai kaki teras; bagian yang di luar batas dunia hanya dilihat */
export const pelataranUtara = (): Pt[] => { const n = 48, a = 37; return [...Array.from({ length: n + 1 }, (_, i) => kutub(386, -a + (2 * a * i) / n)), ...Array.from({ length: n + 1 }, (_, i) => kutub(UNDAK.r0 + 2, a - (2 * a * i) / n))] }
/** poros lorong gedung perluasan yang segaris dengan jembatan; dipakai uji */
export const POROS_KA = KA_AXES.map(S)

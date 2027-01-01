// Tamu tanpa nama di lobi hotel Makkah (zona `zlobby`) dan hotel Madinah (gedung HOME di zona `city`), beserta letak perabotnya.
// Tata letak interpretatif, jumlahnya bukan data hotel. Aturannya sama dengan bandara dan dijaga lobiJamaah.test.ts:
// tidak ada yang berdiri di jalan pemain, di tempat rombongan beridentitas, di dalam perabot, atau bertumpuk.
import { HOME, type Pt } from '../config/madinah'
import { acak, hadap, jarakJalan, jumlahDiam, jumlahJalan, LEGA, type Jalur, type Koper, type Orang } from './bandaraJamaah'

/** letak dan arah hadap; 0 = +z */
export type Letak = readonly [x: number, z: number, ry: number]
/** benda padat: pusat x, z, lebar, dalam */
export type Kotak = readonly [x: number, z: number, w: number, d: number]
const T = Math.PI
/** sofa bertiga (model 2,6 × 1 m) dan kursi makan: letak dudukannya terhadap pusat perabot */
const DUDUK_SOFA = [-0.68, 0, 0.68], MAJU_SOFA = 0.12
const kotakSofa = ([x, z, ry]: Letak): Kotak => (Math.abs(Math.sin(ry)) > 0.5 ? [x, z, 1.1, 2.6] : [x, z, 2.6, 1.1])
const lokal = ([x, z, ry]: Letak, kanan: number, maju: number): Pt => [x + kanan * Math.cos(ry) + maju * Math.sin(ry), z - kanan * Math.sin(ry) + maju * Math.cos(ry)]
/** empat kursi di sekeliling meja makan */
export const kursiMeja = ([x, z]: Pt): Letak[] => [[x, z - 0.85, 0], [x, z + 0.85, T], [x - 0.85, z, T / 2], [x + 0.85, z, -T / 2]]

export interface Lobi {
  jalan: Pt[][]
  sofa: Letak[]
  benda: Kotak[]
  batas: { x0: number; x1: number; z0: number; z1: number }
  jalur: Jalur[]
}
const didalam = (l: Lobi, x: number, z: number, sela = 0) => l.benda.some(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + sela && Math.abs(z - cz) < d / 2 + sela)
export const diBendaLobi = didalam

// ---------- lobi hotel Makkah (render/makkah/ZamzamHotel.tsx), ruang 30 × 18 m
export const MEJA_MK: Pt[] = [[8, 1.2], [11, 1.2], [13.6, 1.2], [8, -1.5], [11, -1.5], [13.6, -1.5]]
/** meja tempat pemain makan (data/madinahMission.ts, `table-mk`); kursinya dibiarkan kosong */
export const MEJA_PEMAIN: Pt = [11, 1.2]
const SOFA_MK: Letak[] = [[-8, 6.4, T], [-11.2, 4, T / 2], [-4.6, 8.2, T], [-13.9, -2.9, T / 2]]
/** pemimpin rombongan di lobi Makkah bila rombongan beridentitas tidak sedang digambar */
export const PEMIMPIN_MK: Pt = [-6, 3.2]
/** tempat rombongan beridentitas berbaris (logic/npcWorld.ts, SPOTS.zlobi): selalu dikosongkan dari tamu lain */
export const BARIS_MK = { x0: -8.6, x1: -1.4, z0: -2, z1: 2.9 }
export const LOBI_MK: Lobi = {
  // pintu → resepsionis → lift → restoran, pintu mall, dan penitipan koper
  jalan: [[[0, 7.8], [0, 5], [0, 2], [0, -4.5], [3.4, -5.4]], [[0, -4.5], [6, -3], [11.5, -6], [8.5, -4], [6, -3]], [[0, 2], [-10, 0], [-13.5, 0]], [[0, 2], [6.3, 3.6], [9, 5.5]], [[9, 5.5], [9.5, 3.1], [11, 1.4]]],
  sofa: SOFA_MK,
  benda: [[0, -7, 8.2, 1.5], [-11.5, -7.2, 5, 1.1], [11, 6.5, 6.2, 1.4], [-8, 4, 1.3, 0.9], [-8.4, -5.6, 1.1, 0.6], [4.6, 7.6, 1.1, 0.6], [-11.4, 6.6, 0.4, 0.4], ...MEJA_MK.map(([x, z]): Kotak => [x, z, 1.1, 1.1]), ...SOFA_MK.map(kotakSofa)],
  batas: { x0: -15, x1: 15, z0: -9, z1: 9 },
  jalur: [
    { titik: [[1.7, 8.3], [1.9, 3.4], [3.9, -2.2], [8.4, -7.2], [14.2, -7.2]], koper: 1 },
    { titik: [[13.8, -6.6], [7.4, -5.3], [4.7, -3.6], [2.6, 1.6], [1.6, 8.3]], koper: 0 },
    { titik: [[-14.4, 1.3], [-12.3, 1.2], [-12.2, -4.4], [-13, -5.7]], koper: 1 },
    { titik: [[6.4, 6.9], [6.3, -2], [5, -7.9]], koper: 0 },
  ],
}

// ---------- lobi hotel Madinah (render/madinah/City.tsx, HomeHotel), ruang 50 × 38 m
export const TIANG_MD: Pt[] = [216.5, 228].flatMap((z) => [-38, -29.5, -12.5, -4].map((x): Pt => [x, z]))
/** ruang tamu: dua sofa berhadapan dua sofa, meja rendah di tengah */
const SOFA_MD: Letak[] = [
  [-7.4, 222, T], [-4.6, 222, T], [-7.4, 218, 0], [-4.6, 218, 0],
  [-40, 218.7, T / 2], [-40, 221.3, T / 2], [-35.2, 218.7, -T / 2], [-35.2, 221.3, -T / 2],
  [-44.6, 231, T / 2], [-44.6, 234, T / 2],
  [-22.6, 248.8, T], [-19.6, 248.8, T], [-15, 248.8, T], [-12, 248.8, T],
]
export const MEJA_MD: Kotak[] = [[-6, 220, 1.6, 0.9], [-37.6, 220, 0.9, 1.6], [-21.1, 246.9, 1.4, 0.7], [-13.5, 246.9, 1.4, 0.7]]
export const TANAMAN_MD: Pt[] = [[-44, 214], [-44, 248], [2, 214], [-28.5, 248], [-17.3, 248.6], [-9.6, 248.6], [-26.2, 213.4], [-15.8, 213.4]]
export const MEJA_TERIMA: Kotak = [-34, 241, 8, 1.4]
export const TROLI_MD: Pt[] = [[-1.5, 239.5], [-27, 241.4], [-27, 243.4]]
/** pemimpin rombongan lain yang sedang berkumpul */
export const PEMIMPIN_MD: Pt = [-33.6, 225.2]
/** pintu lift di dinding timur; pemain memakai yang pertama */
export const LIFT_MD = [244, 247.2]
export const LOBI_MD: Lobi = {
  // pintu → resepsionis → lift; pintu ↔ titik temu rombongan; titik temu ↔ lift
  jalan: [[[-21, 206], [-21, 222], [-34, 236], [-31, 239.4]], [[-34, 236], [-5, 242], [-1, 244]], [[-21, 222], [-12, 232], [-10.6, 233.6], [-5, 242]], [[-21, 222], [-21, 226]]],
  sofa: SOFA_MD,
  benda: [MEJA_TERIMA, ...MEJA_MD, ...TIANG_MD.map(([x, z]): Kotak => [x, z, 0.9, 0.9]), ...TANAMAN_MD.map(([x, z]): Kotak => [x, z, 0.9, 0.9]), ...TROLI_MD.map(([x, z]): Kotak => [x, z, 0.7, 1.2]), ...SOFA_MD.map(kotakSofa)],
  batas: { x0: HOME.x0, x1: HOME.x1, z0: HOME.z0, z1: HOME.z1 },
  jalur: [
    // tamu baru: pintu ke lift, dan pintu ke ekor antrean
    { titik: [[-19.2, 209.5], [-19.2, 217], [-9.6, 225.2], [-8.4, 235], [1.7, 239], [1.8, 242.4]], koper: 1 },
    { titik: [[-22.8, 209.5], [-22.8, 218], [-25.4, 227], [-28, 230.4], [-40.3, 230.8]], koper: 1 },
    // tamu keluar: lift ke pintu
    { titik: [[1.6, 246.2], [-4.6, 246], [-9.8, 243.4], [-24, 236.6], [-24.4, 226.4], [-22.6, 218], [-22.6, 209.5]], koper: 0 },
    // selesai check-in menuju lift
    { titik: [[-29.6, 237.6], [-23.6, 238.6], [-23.2, 243.6], [-9, 244.6], [-3, 247.6], [0.4, 248.6]], koper: 1 },
    { titik: [[-43.6, 215.4], [-26, 215.2], [-17, 214.6], [1.6, 214.8]], koper: 0 },
  ],
}

function susun(l: Lobi, r: () => number, grup: Orang[][], jumlah: number, terlarang: (p: Orang) => boolean): Orang[] {
  const bebas = (p: Orang) => jarakJalan(p.x, p.z, l.jalan) >= LEGA && !terlarang(p) && (p.duduk || !didalam(l, p.x, p.z, 0.25))
  const semua: Orang[] = []
  for (let i = 0; grup.some((g) => i < g.length); i++) for (const g of grup) {
    const p = g[i]
    if (!p || !bebas(p) || semua.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.6)) continue
    if (p.koper && (jarakJalan(p.koper.x, p.koper.z, l.jalan) < 0.9 || didalam(l, p.koper.x, p.koper.z, 0.15))) p.koper = undefined
    semua.push(p)
  }
  return semua.slice(0, jumlah)
}
function pembuat(seed: number) {
  const r = acak(seed), goyang = (k: number) => (r() - 0.5) * 2 * k
  const taruh = (g: Orang[], kelompok: Orang['kelompok'], x: number, z: number, ry: number, koper: number) => {
    const k = r() < 0.5 ? 1 : -1, bawa = r() < koper
    const isi: Koper | undefined = bawa ? { x: x + Math.cos(ry) * 0.46 * k, z: z - Math.sin(ry) * 0.46 * k, ry: ry + goyang(0.2), s: 1 } : undefined
    g.push({ x, z, ry, kelompok, koper: isi })
  }
  /** berdua atau bertiga, saling berhadapan */
  const obrolan = (g: Orang[], daftar: readonly (readonly [number, number, number])[]) => {
    for (const [cx, cz, n] of daftar) { const t0 = r() * 6; for (let i = 0; i < n; i++) { const t = t0 + (i * 2 * T) / n, x = cx + Math.sin(t) * 0.62, z = cz + Math.cos(t) * 0.62; taruh(g, 'mengobrol', x, z, hadap(x, z, cx, cz) + goyang(0.15), 0.35) } }
  }
  const sofa = (g: Orang[], daftar: Letak[], isi: number) => {
    // urutan sofa diacak lewat dudukan: satu orang di tiap sofa dulu, baru dipenuhi
    const jenis = daftar.map(() => r() < 0.45)
    for (const d of DUDUK_SOFA) daftar.forEach((s, i) => {
      if (r() > isi) return
      const [x, z] = lokal(s, d, MAJU_SOFA), [kx, kz] = lokal(s, d + 0.3, 0.95)
      g.push({ x, z, ry: s[2], kelompok: 'sofa', duduk: true, wanita: jenis[i], koper: r() < 0.3 ? { x: kx, z: kz, ry: s[2] + goyang(0.5), s: 1 } : undefined })
    })
  }
  return { r, goyang, taruh, obrolan, sofa }
}

/** tamu diam di lobi hotel Makkah; `rombongan` = tampilkan rombongan tanpa nama di titik kumpul */
export function tamuMakkah(jumlah = Infinity, rombongan = true): Orang[] {
  const { r, goyang, taruh, obrolan, sofa } = pembuat(97)
  const antre: Orang[] = [], duduk: Orang[] = [], makan: Orang[] = [], kumpul: Orang[] = [], lift: Orang[] = [], obrol: Orang[] = [], gerai: Orang[] = []
  // antre check-in di sisi barat meja, berbelok sebelum tempat rombongan berbaris
  for (const [x, z, ry] of [[-2.7, -5.4, T], [-2.7, -4.3, T], [-2.8, -3.2, T], [-3.9, -2.8, T / 2], [-5, -2.8, T / 2], [-6.1, -2.9, T / 2], [-7.2, -2.8, T / 2]] as const) taruh(antre, 'antre', x + goyang(0.1), z + goyang(0.08), ry + goyang(0.2), 0.7)
  sofa(duduk, SOFA_MK, 0.75)
  for (const m of MEJA_MK) if (m[0] !== MEJA_PEMAIN[0] || m[1] !== MEJA_PEMAIN[1]) for (const k of kursiMeja(m)) if (r() < 0.62) { const [x, z] = lokal(k, 0, 0.05); makan.push({ x, z, ry: k[2], kelompok: 'makan', duduk: true }) }
  if (rombongan) for (let i = 0; i < 9; i++) { const t = -2.35 + i * 0.36, q = i % 2 ? 2.6 : 1.8, x = PEMIMPIN_MK[0] + Math.sin(t) * q, z = PEMIMPIN_MK[1] + Math.cos(t) * q; taruh(kumpul, 'rombongan', x, z, hadap(x, z, ...PEMIMPIN_MK) + goyang(0.2), 0.4) }
  for (const [x, z, ry] of [[13.4, -3.6, T / 2], [12.9, -8.5, 1.2], [11.6, -8.6, 0.8], [12.5, -3.4, 2], [10.2, -8.5, 1.1]] as const) taruh(lift, 'lift', x, z, ry + goyang(0.3), 0.6)
  obrolan(obrol, [[6.7, -8.1, 3], [4.4, 0.3, 2], [4, 5.4, 2], [-13.4, 7.2, 2]])
  // mengambil makanan di konter restoran, dan menitipkan koper
  for (const x of [10.4, 11.3, 12.2, 13.1]) taruh(gerai, 'gerai', x + goyang(0.08), 5.25 + goyang(0.08), goyang(0.25), 0)
  for (const x of [-13.3, -9.9]) taruh(gerai, 'gerai', x, -6 + goyang(0.1), T + goyang(0.2), 1)
  const baris = (p: Orang) => p.kelompok !== 'rombongan' && !p.duduk && p.x > BARIS_MK.x0 && p.x < BARIS_MK.x1 && p.z > BARIS_MK.z0 && p.z < BARIS_MK.z1
  return susun(LOBI_MK, r, [antre, duduk, makan, kumpul, lift, gerai, obrol], jumlah, (p) => baris(p) || (p.kelompok === 'rombongan' && Math.hypot(p.x - PEMIMPIN_MK[0], p.z - PEMIMPIN_MK[1]) < 1))
}

/** tamu diam di lobi hotel Madinah */
export function tamuMadinah(jumlah = Infinity): Orang[] {
  const { r, goyang, taruh, obrolan, sofa } = pembuat(101)
  const antre: Orang[] = [], duduk: Orang[] = [], kumpul: Orang[] = [], lift: Orang[] = [], obrol: Orang[] = [], gerai: Orang[] = []
  // dua antrean check-in di barat loket pemain
  for (let i = 0; i < 7; i++) for (const x of [-36.3, -37.8]) if (i < 6 || x < -37) taruh(antre, 'antre', x + goyang(0.12), 239.4 - i * 1.15 + goyang(0.08), goyang(0.25), 0.7)
  sofa(duduk, SOFA_MD, 0.72)
  for (let i = 0; i < 14; i++) { const t = -2.5 + (i % 7) * 0.55 + (i > 6 ? 0.27 : 0), q = i > 6 ? 3.3 : 2.1, x = PEMIMPIN_MD[0] + Math.sin(t) * q, z = PEMIMPIN_MD[1] + Math.cos(t) * q; taruh(kumpul, 'rombongan', x, z, hadap(x, z, ...PEMIMPIN_MD) + goyang(0.2), 0.6) }
  for (const [x, z, ry] of [[2.6, 241.2, 0.5], [2.8, 248.7, 2.2], [3.1, 239, 0.3], [2.9, 245.6, T / 2], [-0.2, 247.4, 1.3], [0.2, 240.8, 0.7]] as const) taruh(lift, 'lift', x, z, ry + goyang(0.25), 0.6)
  obrolan(obrol, [[-25.6, 218.4, 3], [-15.6, 218.4, 3], [-27, 233.2, 2], [-5.6, 231.4, 3], [-17.6, 241.9, 3], [-1, 231, 2], [-41.8, 243, 3], [-31.4, 213.8, 2], [-8.6, 239.2, 2], [0.4, 224.6, 3], [-41.6, 214.4, 2], [-28.6, 246.4, 2]])
  // koper rombongan diturunkan di dekat troli
  for (const [x, z, ry] of [[-25.7, 241.8, -T / 2], [-25.6, 243.3, -T / 2], [-28.3, 242.5, T / 2]] as const) taruh(gerai, 'gerai', x, z, ry + goyang(0.3), 1)
  const rombongan = (p: Orang) => TEMPAT_ROMBONGAN.some(([x0, z0, x1, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1)
  return susun(LOBI_MD, r, [antre, duduk, kumpul, obrol, lift, gerai], jumlah, (p) => rombongan(p) || (p.kelompok === 'rombongan' && Math.hypot(p.x - PEMIMPIN_MD[0], p.z - PEMIMPIN_MD[1]) < 1))
}
/** tempat rombongan beridentitas berbaris (logic/npcWorld.ts, SPOTS.lobi) dan mulai berjalan (render/madinah/TourGroup.tsx) */
export const TEMPAT_ROMBONGAN: readonly (readonly [number, number, number, number])[] = [[-19.6, 228.6, -10.4, 235.4]]

/** orang di luar kedua lobi tidak pernah terlihat dari dalam, jadi tamunya hanya digambar bila pemain di dalam atau di depan pintu */
export const dekatLobi = (x: number, z: number, sela = 0) => x > HOME.x0 - 4 - sela && x < HOME.x1 + 4 + sela && z > HOME.z0 - 14 - sela && z < HOME.z1 + 6 + sela
/** lobi Madinah menyatu dengan kota di luarnya, jadi isinya dibatasi supaya satu pandangan tetap di bawah 300 ribu segitiga */
export const jumlahTamuMd = (crowd: number) => Math.min(70, jumlahDiam(crowd))
export const jumlahJalanMd = (crowd: number) => Math.min(15, jumlahJalan(crowd))
/** lobi Makkah kecil: isinya sekitar dua pertiga lobi besar */
export const jumlahTamuMk = (crowd: number) => Math.round(jumlahDiam(crowd) * 0.7)
export const jumlahJalanMk = (crowd: number) => Math.min(12, jumlahJalan(crowd))

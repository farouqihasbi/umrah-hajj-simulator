import { distPoly, inPoly, MATAF_POLY, ringCells, type HallCol, type Pt } from './haram'
import { DOWN, along, runOf } from './haramStairs'
import { BASEMENT, BASEMENT_CEIL, basementColumns, basementWalls, hallHoles, inCorridor } from './lantaiMataf'
import { LIFT_TIMUR, MATAF_Y } from './turunMataf'

/**
 * Tampilan lorong beratap di lantai Mataf: tiang segi delapan beralas hitam, balok di antara tiang, dan langit-langit rendah berkotak kerawang
 * (bentuk dari gambar acuan pemilik proyek, F12; semua ukurannya PERKIRAAN). Ruang, tiang dan tangganya sendiri di config/lantaiMataf.ts.
 */
export const LORONG_BAWAH = {
  /** setengah lebar badan tiang (segi delapan) */ tiang: 0.42,
  /** balok utama di antara dua tiang: setengah lebar dan dalamnya di bawah langit-langit */ balok: [0.38, 0.34] as const,
  /** balok anak yang membagi petak menjadi empat kotak */ anak: [0.16, 0.16] as const,
} as const

export type Petak = [Pt, Pt, Pt, Pt]
const lubang = () => hallHoles().filter((h) => h !== MATAF_POLY)
const kena = (L: Pt[][], x: number, z: number, m = 0) => L.some((h) => inPoly(x, z, h) || (m > 0 && distPoly(x, z, h) < m))
let _rangka: { petak: Petak[]; balok: [Pt, Pt][] } | null = null
/** petak langit-langit (empat tiang di sudutnya) dan balok di antara tiang bertetangga; yang memotong lubang tangga atau lift tidak dibuat */
export function rangkaLorong() {
  if (_rangka) return _rangka
  const L = lubang(), ada = new Set(basementColumns().map(String)), cells = ringCells().filter((c) => ada.has(String(c.p))), di = (c?: HallCol) => (c && ada.has(String(c.p)) ? c : undefined)
  const petak: Petak[] = [], balok: [Pt, Pt][] = [], campur = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  for (const c of cells) {
    const e = di(c.nx?.[0]), s = di(c.nx?.[1]), d = di(e?.nx?.[1]) ?? di(s?.nx?.[0])
    for (const o of [e, s]) if (o && Array.from({ length: 11 }, (_, k) => campur(c.p, o.p, k / 10)).every(([x, z]) => !kena(L, x, z, 0.45))) balok.push([c.p, o.p])
    if (!e || !s || !d || di(e.nx?.[1]) !== d) continue
    const q: Petak = [c.p, e.p, d.p, s.p], n = 6
    let bebas = true
    for (let a = 0; a <= n && bebas; a++) for (let b = 0; b <= n && bebas; b++) { const [x, z] = campur(campur(q[0], q[1], a / n), campur(q[3], q[2], a / n), b / n); if (kena(L, x, z)) bebas = false }
    if (bebas) petak.push(q)
  }
  return (_rangka = { petak, balok })
}

/** titik-titik MATAF_POLY digeser `d` meter ke luar, bersudut tajam */
function geserMataf(d: number): Pt[] {
  const P = MATAF_POLY, N = P.length, luar = P.map((a, i) => { const b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], k = inPoly((a[0] + b[0]) / 2 + n[0], (a[1] + b[1]) / 2 + n[1], P) ? -1 : 1; return [n[0] * k, n[1] * k] as Pt })
  return P.map((p, i) => { const m = luar[(i + N - 1) % N], n = luar[i], c = 1 + m[0] * n[0] + m[1] * n[1]; return [p[0] + ((m[0] + n[0]) * d) / c, p[1] + ((m[1] + n[1]) * d) / c] })
}
/** jalur bebas tiang di sepanjang tepi Mataf: kotak kerawang berderet tanpa balok, dari 0,7 m dari tepinya sampai bertemu balok tiang pertama */
export const TEPI = { dari: 0.7, sampai: 10.7, baris: 5 } as const
export function petakTepi(): Petak[] {
  const L = lubang(), { petak, balok } = rangkaLorong(), out: Petak[] = [], d = (k: number) => TEPI.dari + ((TEPI.sampai - TEPI.dari) * k) / TEPI.baris, campur = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  for (let k = 0; k < TEPI.baris; k++) {
    const A = geserMataf(d(k)), B = geserMataf(d(k + 1)), N = A.length
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, n = Math.max(1, Math.round(Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]) / 2))
      // tidak di bawah balok dan kotak di antara tiang, juga tidak di tiangnya
      const jauh = (x: number, z: number, m: number) => !petak.some((q) => inPoly(x, z, q)) && balok.every(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) > m })
      for (let m = 0; m < n; m++) { const q: Petak = [campur(A[i], A[j], m / n), campur(A[i], A[j], (m + 1) / n), campur(B[i], B[j], (m + 1) / n), campur(B[i], B[j], m / n)]; if (q.every(([x, z]) => !kena(L, x, z, 0.1)) && !kena(L, (q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2) && (k < 2 || q.every(([x, z]) => inCorridor(x, z) && jauh(x, z, LORONG_BAWAH.balok[0])))) out.push(q) }
    }
  }
  return out
}
/** bidang dinding di belakang petak dinding lorong: selalu digambar, supaya dari seberang Mataf yang terlihat dinding, bukan langit. [ujung, ujung] digeser ke luar */
export const BELAKANG = 0.3
export const dindingJauh = (): [Pt, Pt][] => basementWalls().map(([a, b]) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], s = Math.hypot((a[0] + b[0]) / 2 + n[0], (a[1] + b[1]) / 2 + n[1]) > Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ? BELAKANG : -BELAKANG
  return [[a[0] + n[0] * s, a[1] + n[1] * s], [b[0] + n[0] * s, b[1] + n[1] * s]]
})

// ---------- jamaah yang duduk di lorong
export interface Duduk { x: number; z: number; /** menghadap Ka'bah */ ry: number; wanita: boolean }
/** di jalur naik turun: di depan kaki tangga atau eskalator sampai tepi Mataf, atau di sampingnya */
const diJalur = (x: number, z: number) => DOWN.some((i) => { const { t, s } = along(i, x, z), m = t * runOf(i); return m > -9 && m < runOf(i) + 1 && s < i.width / 2 + 1.6 })
const JURING = 12
/** juring ke-berapa dari Ka'bah (0..11), 30 derajat masing-masing; tiap juring ketiga untuk wanita */
export const juringDari = (x: number, z: number) => Math.floor((((Math.atan2(-z, x) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI)) * JURING)
export const juringWanita = (j: number) => j % 3 === 1
/**
 * Jamaah tanpa nama yang duduk menghadap Ka'bah di lorong, berbaris 4 sampai 9 m dari dinding luarnya. Tiap juring seluruhnya pria atau seluruhnya wanita.
 * Jumlah dan letaknya penataan simulasi; dijaga lorongBawah.test.ts.
 */
export function jamaahLorong(jumlah: number): Duduk[] {
  let s = 53
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), cols = basementColumns(), out: Duduk[] = []
  for (let coba = 0; out.length < jumlah && coba < 20000; coba++) {
    // delapan kelompok di sekeliling Mataf, masing-masing selebar ±11 m, supaya terbaca sebagai saf dan bukan titik acak
    const a = ((Math.floor(r() * 8) + 0.38) / 8) * 2 * Math.PI + (r() - 0.5) * 0.14, saf = Math.floor(r() * 5), arah: Pt = [Math.cos(a), -Math.sin(a)]
    let R = 40; while (R < 160 && inPoly(arah[0] * R, arah[1] * R, BASEMENT)) R += 0.5
    const d = R - 4 - saf * 1.25, x = arah[0] * d, z = arah[1] * d
    if (!inCorridor(x, z) || distPoly(x, z, MATAF_POLY) < 4 || distPoly(x, z, BASEMENT) < 2.5 || diJalur(x, z) || Math.hypot(x - LIFT_TIMUR.at[0], z - LIFT_TIMUR.at[1]) < 5 || Math.hypot(x + 90, z - 22.5) < 5) continue
    if (cols.some(([p, q]) => Math.hypot(p - x, q - z) < 1.25) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.95)) continue
    out.push({ x, z, ry: Math.atan2(-x, -z), wanita: juringWanita(juringDari(x, z)) })
  }
  return out
}
export const LANTAI_LORONG = MATAF_Y
export const PLAFON_LORONG = BASEMENT_CEIL

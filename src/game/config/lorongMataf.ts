import { AISLES, MATAF_POLY, RING_ROOF, RING_SIDES, distPoly, distSeg, inPoly, ringDepth, type Pt } from './haram'
import { DINDING, SISI_MATAF, titikSisi } from './dindingMataf'
import { DOWN, holeOf, incline, rect } from './haramStairs'

/**
 * Lorong lantai dasar di belakang dinding Mataf, di bawah teras: lebar 15 sampai 20 m dan bebas tiang, diapit pilar lebar di sisi dalam dan pilar dinding di sisi Mataf,
 * berlangit-langit petak bintang. Bentuknya dari gambar kiriman pemilik (F12, docs/RISET-FASAD.md); letak pilarnya di kaki lengkung lantai atas (tiap ±15 m, RING_SIDES).
 * Semua ukuran PERKIRAAN dari perbandingan di gambar; langit-langitnya disesuaikan dengan tinggi lantai permainan.
 */
export const LORONG_MATAF = {
  /** sisi bawah langit-langit, dan bidang bintang di dalam petaknya */ bawah: 8.6, panel: 9.42,
  /** pilar: setengah lebar, setengah tebal, potongan sudut, tinggi alas hitam, dan awal kepala sarang tawon */ pilar: { hw: 1.1, hd: 0.9, potong: 0.3, alas: 0.5, kepala: 6.5 },
  /** pilar yang menempel di sisi dalam dinding Mataf: setengah lebar, setengah tebal */ dinding: { hw: 1.3, hd: 0.5 },
  /** balok di antara dua petak (setengah lebar), dan sisa di tepi dinding Mataf */ balok: 1.25, tepi: 1.5,
  /** tinggi lantai marmernya di atas lantai ruang salat */ lantai: 0.03,
  /** garis hitam di lantai: jarak dari dinding Mataf dan setengah lebarnya */ garis: { d: [3.4, 11.5], hw: 0.16 },
} as const
const L = LORONG_MATAF
/** titik MATAF_POLY yang menjadi tepi dalam lorong, dari ujung timur laut ke ujung tenggara */
const TEPI = [2, 3, 4, 5, 6, 7] as const

/** satu pilar: pusat, putaran, setengah lebar dan setengah tebal */
export interface PilarLorong { x: number; z: number; ry: number; hw: number; hd: number }
const tengahSudut = (a: number, b: number) => Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b))
let PILAR: PilarLorong[] | null = null
/** pilar lebar di garis kaki lengkung lantai atas; tidak di sisi timur (tanpa lorong), di lorong gerbang, dan di jalan turun ke Mataf */
export function pilarLorong(): PilarLorong[] {
  if (PILAR) return PILAR
  const n = RING_SIDES.length
  return (PILAR = RING_SIDES.flatMap((s) => Array.from({ length: s.bays }, (_, m): PilarLorong => {
    const w = (m * s.len) / s.bays
    return { x: s.a[0] + s.u[0] * w, z: s.a[1] + s.u[1] * w, ry: -(m ? s.ang : tengahSudut(s.ang, RING_SIDES[(s.k + n - 1) % n].ang)), hw: L.pilar.hw, hd: L.pilar.hd }
  })).filter(({ x, z }) => distPoly(x, z, MATAF_POLY) > 10 && AISLES.every(([a, b]) => distSeg(x, z, a, b) > 3.4) && !DOWN.some((i) => inPoly(x, z, rect(i, -0.05, 1.05, 1.9)))))
}
/** pilar yang menempel di sisi dalam dinding Mataf, satu di belakang tiap pilar dinding */
export const pilarDalam = (): PilarLorong[] => TEPI.flatMap((i) => {
  const k = SISI_MATAF[i], d = -(DINDING.tebal + L.dinding.hd - 0.02), sudut = -Math.atan2(k.u[1], k.u[0])
  return k.batas.slice(i === TEPI[0] ? 1 : 0, -1).map((s): PilarLorong => {
    if (s > 0) { const [x, z] = titikSisi(k, s, d); return { x, z, ry: sudut, ...L.dinding } }
    // di titik sudut: menghadap garis bagi kedua sisinya
    const q = SISI_MATAF[i - 1], nx = k.n[0] + q.n[0], nz = k.n[1] + q.n[1], c = (2 * d) / (nx * nx + nz * nz)
    return { x: k.a[0] + nx * c, z: k.a[1] + nz * c, ry: -tengahSudut(Math.atan2(k.u[1], k.u[0]), Math.atan2(q.u[1], q.u[0])), ...L.dinding }
  })
})

/** lubang langit-langit di atas tangga teras: dimulai lebih awal daripada lubang teras karena langit-langitnya lebih rendah */
export const lubangTangga = (): Pt[] => { const i = incline('tangga'); return rect(i, (L.bawah - 2.6) / (i.h1 - i.h0), 1.02, 0.3) }

/** satu petak langit-langit: pusat, putaran, dan setengah ukurannya (sejajar deret pilar, dan ke arah Mataf) */
export interface PetakLangit { x: number; z: number; ry: number; hw: number; hd: number; /** sisi cincinnya */ k: number }
let PETAK: PetakLangit[] | null = null
/** petak persegi terbesar di tiap modul pilar yang tidak keluar dari lorong, tidak menyentuh petak sisi sebelahnya, dan tidak memotong tangga teras */
export function petakLangit(): PetakLangit[] {
  if (PETAK) return PETAK
  const out: PetakLangit[] = [], tangga = lubangTangga()
  for (const s of RING_SIDES) {
    if (s.k >= 5 && s.k <= 7) continue
    const at = (u: number, d: number): Pt => [s.a[0] + s.u[0] * u - s.n[0] * d, s.a[1] + s.u[1] * u - s.n[1] * d]
    const boleh = (u: number, d: number) => {
      const [x, z] = at(u, d)
      return inPoly(x, z, RING_ROOF) && distPoly(x, z, MATAF_POLY) > L.tepi && !(inPoly(x, z, tangga) || distPoly(x, z, tangga) < 0.7) && RING_SIDES.every((q) => q.k === s.k || ringDepth(s.k, x, z) - ringDepth(q.k, x, z) > 0.8)
    }
    for (let m = 0; m < s.bays; m++) {
      const w = s.len / s.bays, a = m * w + L.balok, b = (m + 1) * w - L.balok, d0 = L.balok, n = Math.round((b - a) / 0.5)
      // dalamnya jalur bebas di tiap langkah sepanjang modul
      const dalam = Array.from({ length: n + 1 }, (_, i) => { const u = a + ((b - a) * i) / n; let d = d0; while (d < 22 && boleh(u, d + 0.25)) d += 0.25; return boleh(u, d0) ? d - d0 : 0 })
      let best = { luas: 0, i: 0, j: 0, h: 0 }
      for (let i = 0; i <= n; i++) { let h = Infinity; for (let j = i; j <= n; j++) { h = Math.min(h, dalam[j]); const luas = ((j - i) * (b - a) * h) / n; if (luas > best.luas) best = { luas, i, j, h } } }
      const { i, j, h } = best, p = (b - a) / n, hw = ((j - i) * p) / 2
      if (hw < 2.2 || h < 4.4) continue
      const [x, z] = at(a + ((i + j) / 2) * p, d0 + h / 2)
      out.push({ x, z, ry: -s.ang, hw, hd: h / 2, k: s.k })
    }
  }
  return (PETAK = out)
}
/** titik dunia dari koordinat petak: `u` sejajar deret, `v` tegak lurus */
export const diPetak = ({ x, z, ry }: { x: number; z: number; ry: number }, u: number, v: number): Pt => [x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry)]

const potong = (a: Pt, u: Pt, b: Pt, v: Pt): Pt => { const d = u[0] * v[1] - u[1] * v[0], t = ((b[0] - a[0]) * v[1] - (b[1] - a[1]) * v[0]) / d; return [a[0] + u[0] * t, a[1] + u[1] * t] }
const arah = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
const diMataf = (p: Pt) => MATAF_POLY.some((q) => q[0] === p[0] && q[1] === p[1])
/** sisi RING_ROOF ke-i berbatasan dengan Mataf (bukan dengan ruang salat) */
const tepiMataf = (i: number) => diMataf(RING_ROOF[i]) && diMataf(RING_ROOF[(i + 1) % RING_ROOF.length])
/** garis luar lorong yang digeser: `dalam` m menjauhi Mataf di sisi Mataf, dan `luar` m ke arah ruang salat di sisi lainnya */
export function garisLorong(dalam: number, luar: number): Pt[] {
  const n = RING_ROOF.length, geser = RING_ROOF.map((a, i) => {
    const b = RING_ROOF[(i + 1) % n], u = arah(a, b), d = tepiMataf(i) ? dalam : -luar
    // arah ke dalam lorong
    const t: Pt = [-u[1], u[0]], m: Pt = [(a[0] + b[0]) / 2 + t[0] * 0.05, (a[1] + b[1]) / 2 + t[1] * 0.05], k = inPoly(m[0], m[1], RING_ROOF) ? 1 : -1
    return { a: [a[0] + t[0] * k * d, a[1] + t[1] * k * d] as Pt, u }
  })
  return geser.map((g, i) => { const p = geser[(i + n - 1) % n]; return Math.abs(p.u[0] * g.u[1] - p.u[1] * g.u[0]) < 0.02 ? g.a : potong(p.a, p.u, g.a, g.u) })
}
/** garis luar lantai marmer lorong, dengan takik di tempat jalan turun ke Mataf memotong garis pilar */
export function lantaiLorong(): Pt[] {
  const out: Pt[] = [], n = RING_ROOF.length, wells = DOWN.map(holeOf).filter((h) => h.some(([x, z]) => inPoly(x, z, RING_ROOF)))
  for (let i = 0; i < n; i++) {
    const a = RING_ROOF[i], b = RING_ROOF[(i + 1) % n], u = arah(a, b), s = (p: Pt) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]
    out.push(a)
    if (tepiMataf(i)) continue
    const mid = (h: Pt[]): Pt => [(h[0][0] + h[2][0]) / 2, (h[0][1] + h[2][1]) / 2]
    wells.filter((h) => { const m = mid(h); return distSeg(m[0], m[1], a, b) < 5.5 && RING_ROOF.every((p, j) => tepiMataf(j) || distSeg(m[0], m[1], a, b) <= distSeg(m[0], m[1], p, RING_ROOF[(j + 1) % n])) }).map((h) => {
      // dua sudut di dalam lorong, dan titik potong kedua sisi panjangnya dengan garis pilar
      const [p, q, r, t] = h, masuk = inPoly(p[0], p[1], RING_ROOF) ? [[p, q], [t, r]] : [[q, p], [r, t]]
      return masuk.map(([d, l]) => ({ d, x: potong(a, u, d, arah(d, l)) })).sort((v, w) => s(v.x) - s(w.x))
    }).sort((v, w) => s(v[0].x) - s(w[0].x)).forEach(([v, w]) => out.push(v.x, v.d, w.d, w.x))
  }
  return out
}
/** garis hitam melengkung di lantai: sejajar dinding Mataf pada jarak `d`, sudutnya dihaluskan; terputus di jalan turun dan tangga teras */
export function garisHitam(d: number): Pt[][] {
  const g = TEPI.map((i) => ({ a: titikSisi(SISI_MATAF[i], 0, -d), u: SISI_MATAF[i].u })), akhir = SISI_MATAF[7]
  let p: Pt[] = [titikSisi(SISI_MATAF[2], 1.2, -d), ...g.slice(1).map((q, i) => potong(g[i].a, g[i].u, q.a, q.u)), titikSisi(akhir, akhir.L - 1.2, -d)]
  // sudut hanya dihaluskan dalam 9 m di sekitarnya, supaya garis yang dekat dinding tidak memotong dinding
  p = p.flatMap((b, i): Pt[] => { if (!i || i === p.length - 1) return [b]; const v = arah(b, p[i - 1]), w = arah(b, p[i + 1]); return [[b[0] + v[0] * 9, b[1] + v[1] * 9], b, [b[0] + w[0] * 9, b[1] + w[1] * 9]] })
  // Chaikin: tiap sudut dipotong seperempat, tiga kali
  for (let k = 0; k < 3; k++) p = [p[0], ...p.slice(1).flatMap((b, i): Pt[] => { const a = p[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]] }), p.at(-1)!]
  const halang = [...DOWN.map(holeOf), rect(incline('tangga'), 0, 1, 0.1)], out: Pt[][] = [[]]
  for (let i = 1; i < p.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 1.5))
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const q: Pt = [p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * j) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * j) / n]
      if (!inPoly(q[0], q[1], RING_ROOF) || halang.some((h) => inPoly(q[0], q[1], h) || distPoly(q[0], q[1], h) < 0.5)) { if (out.at(-1)!.length) out.push([]) } else out.at(-1)!.push(q)
    }
  }
  return out.filter((r) => r.length > 1)
}

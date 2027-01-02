import type * as THREE from 'three'
import { KULIT, RELUNG as R, dindingDalam, type RuasDalam } from '../../config/lantaiAtas'
import { MATAF_POLY, RING, RING_OUTER, RING_ROOF, RING_SIDES, inPoly, type Pt } from '../../config/haram'
import { UPPER_H } from '../../config/fahd'
import { offsetRing } from '../../config/atap'
import type { Tingkat } from './kumpul'
import { Rakit, potongUv } from './lorongMatafGeo'
import { segi8 } from './lorongBawahGeo'
import { di, pelapis } from './mezaninGeo'
import { UV_SG as S } from './serambiGerbangGeo'

/**
 * Bentuk lantai atas Masjidil Haram (config/lantaiAtas.ts), digambar sendiri dari bidang dan bilah: deret relung di atas teras menurut gambar F11, pelapis dinding dalam dan punggung gerbang yang senada
 * dengan serambi gerbang di lantai dasar, kepala tiang, dan pilar sudut. UKURANNYA PERKIRAAN. Hanya gambar; tabrakannya di Floor2.tsx.
 */
type V3 = [number, number, number]
type Uv = readonly [number, number, number, number]
const px = (x: number, y: number, w: number, h: number): Uv => [(x + 1.5) / 1024, 1 - (y + h - 1.5) / 1024, (x + w - 1.5) / 1024, 1 - (y + 1.5) / 1024]
/** petak gambar 1024 × 1024 (lantaiAtasTex.ts): [x, y, lebar, tinggi] piksel */
export const PETAK_LA = {
  relung: [0, 0, 384, 512], jendela: [384, 0, 384, 416], pilar: [768, 0, 128, 512], polos: [896, 0, 128, 512], biru: [0, 512, 512, 256], gigi: [512, 512, 512, 96], celah: [512, 608, 512, 96],
  pita: [0, 768, 1024, 64], fris: [0, 832, 256, 128], granit: [256, 832, 200, 64], krem: [456, 832, 200, 64], putih: [656, 832, 200, 64],
} as const
export const UV_LA = Object.fromEntries(Object.entries(PETAK_LA).map(([k, [x, y, w, h]]) => [k, px(x, y, w, h)])) as unknown as Record<keyof typeof PETAK_LA, Uv>
const G = UV_LA

/** tinggi bagian dinding dalam, dari lantai: menyambung rata dari dinding ke deret relung */
const PITA1 = [3.25, 3.6] as const, PITA2 = [8.5, 8.85] as const, FRIS = [8.85, 9.7] as const

/**
 * Satu modul deret relung (lebar `RING.module`, diskalakan ke jarak pilar yang sebenarnya). Kerangka lokal: x sepanjang dinding, y dari lantai atas, +z ke arah Mataf.
 * `l` = tingkat rincian (0 paling rinci).
 */
export function relungModul(l: Tingkat): THREE.BufferGeometry {
  const q = new Rakit(), W = RING.module / 2, w = RING.module / R.petak, T = R.dalam, cekung = T - 0.14
  const muka = (x0: number, x1: number, y0: number, y1: number, z: number, uv: Uv, h: 1 | -1) => q.muka([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], uv, [0, 0, h])
  const samping = (x: number, z0: number, z1: number, y0: number, y1: number, uv: Uv, s: 1 | -1) => q.muka([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], uv, [s, 0, 0])
  const datar = (x0: number, x1: number, z0: number, z1: number, y: number, uv: Uv, s: 1 | -1) => q.muka([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], uv, [0, s, 0])
  const ulang = (n: number, f: (a: number, b: number) => void) => { for (let i = 0; i < n; i++) f(-W + (2 * W * i) / n, -W + (2 * W * (i + 1)) / n) }
  /** batas kiri dan kanan tiap petak, dikurangi pilaster atau pilar sambungannya */
  const petak = Array.from({ length: R.petak }, (_, i) => [-W + i * w + (i ? R.pilaster : R.pilar), -W + (i + 1) * w - (i < R.petak - 1 ? R.pilaster : R.pilar)] as const)
  const tiang = Array.from({ length: R.petak + 1 }, (_, i) => [i ? -W + i * w - R.pilaster : -W, i === R.petak ? W : i ? -W + i * w + R.pilaster : -W + R.pilar] as const)
  tiang[R.petak] = [W - R.pilar, W]
  for (const h of [1, -1] as const) {
    const z = h * T, atas = h > 0 ? R.relung : PITA2[0], bawah = h > 0 ? R.ambang : PITA1[1]
    // pilaster menerus dari lantai sampai mahkota
    for (const [a, b] of tiang) { const sempit = b - a < 0.45; if (l < 2) { muka(a, b, 0, 0.45, z + h * 0.02, G.granit, h); muka(a, b, 0.45, R.buka, z, sempit ? potongUv(G.pilar, 0.1, 0.9) : G.pilar, h) } else muka(a, b, 0, R.buka, z, G.pilar, h); muka(a, b, bawah, atas, z, potongUv(G.pilar, 0.1, 0.9), h) }
    // ambang: batu putih di sisi Mataf, pita hijau emas di sisi ruang salat
    if (h > 0) muka(-W, W, R.buka, R.ambang, z + 0.05, potongUv(G.krem, 0, 1), h); else ulang(l ? 1 : 3, (a, b) => muka(a, b, R.buka, PITA1[1], z - 0.05, G.pita, h))
    // relung lancip berkerawang di tiap petak, sedikit cekung
    for (const [a, b] of petak) { muka(a, b, bawah, atas, h * cekung, G.relung, h); if (!l) { samping(a, h * cekung, z, bawah, atas, G.putih, 1); samping(b, h * cekung, z, bawah, atas, G.putih, -1) } }
  }
  // mahkota bergigi yang menjorok ke arah Mataf, marmer biru, dan bibir puncak bercelah
  const M = T + 0.32
  q.muka([-W, R.relung, T], [W, R.relung, T], [W, R.relung + 0.22, M], [-W, R.relung + 0.22, M], potongUv(G.krem, 0, 1), [0, -1, 1]); ulang(l === 2 ? 1 : 3, (a, b) => muka(a, b, R.relung + 0.22, R.mahkota, M, G.gigi, 1)); datar(-W, W, T, M, R.mahkota, G.krem, 1)
  ulang(l === 2 ? 2 : 3, (a, b) => { muka(a, b, R.mahkota, R.atas - 0.75, T + 0.04, G.biru, 1); muka(a, b, R.atas - 0.75, R.atas, T + 0.16, G.celah, 1) })
  if (l < 2) datar(-W, W, T + 0.04, T + 0.16, R.atas - 0.75, G.krem, -1)
  datar(-W, W, -T, T + 0.16, R.atas, G.krem, 1)
  // sisi ruang salat di atas relung: pita, sarang tawon, dan marmer putih sampai plafon
  ulang(l ? 1 : 3, (a, b) => muka(a, b, ...PITA2, -T - 0.05, G.pita, -1)); ulang(l === 2 ? 2 : l ? 4 : 9, (a, b) => muka(a, b, ...FRIS, -T - 0.03, G.fris, -1)); muka(-W, W, FRIS[1], R.atas, -T, G.putih, -1)
  // sisi bawah ambang dan sisi dalam pilaster di bukaan
  datar(-W, W, -T, T, R.buka, G.krem, -1)
  petak.forEach(([a, b], i) => {
    if (R.tutup.includes(i)) { for (const h of [1, -1] as const) muka(a, b, 0, R.buka, h * 0.3, G.jendela, h); if (l < 2) for (const h of [1, -1] as const) { samping(a, h * 0.3, h * T, 0, R.buka, potongUv(G.pilar, 0.2, 0.6), 1); samping(b, h * 0.3, h * T, 0, R.buka, potongUv(G.pilar, 0.2, 0.6), -1) } }
    else if (l < 2) { samping(a, -T, T, 0, R.buka, G.pilar, 1); samping(b, -T, T, 0, R.buka, G.pilar, -1) }
  })
  return q.geometri()
}

/** pilar segi delapan di tiap sudut cincin, menutup sambungan dua modul yang membelok */
export function pilarSudut(): THREE.BufferGeometry {
  const q = new Rakit(), pindah = (v: V3[], [x, z]: Pt): V3[] => v.map(([a, b, c]) => [a + x, b, c + z])
  for (const c of RING_OUTER) {
    const ruas = (r0: number, y0: number, r1: number, y1: number, uv: Uv, uvDalam: Uv = uv) => { const a = pindah(segi8(r0, UPPER_H + y0), c), b = pindah(segi8(r1, UPPER_H + y1), c); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, m: V3 = [(a[i][0] + a[j][0]) / 2 - c[0], r1 === r0 ? 0 : r1 > r0 ? -0.3 : 0.3, (a[i][2] + a[j][2]) / 2 - c[1]], L = Math.hypot(m[0], m[2]); q.muka(a[i], a[j], b[j], b[i], inPoly(c[0] + (m[0] / L) * 2, c[1] + (m[2] / L) * 2, CINCIN) ? uv : uvDalam, m) } }
    const r = R.sudut
    ruas(r + 0.04, 0, r + 0.04, 0.45, G.granit); ruas(r, 0.45, r, R.buka, G.pilar); ruas(r + 0.05, R.buka, r + 0.05, R.ambang, G.krem, potongUv(G.pita, 0, 0.1875)); ruas(r, R.ambang, r, R.relung, G.pilar)
    ruas(r, R.relung, r + 0.24, R.relung + 0.22, G.krem, G.pilar); ruas(r + 0.24, R.relung + 0.22, r + 0.24, R.mahkota, potongUv(G.gigi, 0, 0.25), G.pilar); ruas(r + 0.24, R.mahkota, r, R.mahkota + 0.12, G.krem); ruas(r, R.mahkota + 0.12, r, R.atas - 0.05, potongUv(G.biru, 0, 0.25), G.putih)
  }
  return q.geometri()
}
/** sisi teras dan Mataf dari garis cincin */
const CINCIN: Pt[] = RING_OUTER

/** pelapis dinding dalam lantai atas, dikelompokkan menurut arah dari tengah bangunan supaya yang di luar pandangan tidak digambar */
export function pelapisDinding(): THREE.BufferGeometry[] {
  const kelompok = new Map<number, Rakit>()
  for (const r of dindingDalam()) {
    const k = Math.floor(((Math.atan2(r.a[1] + r.b[1], r.a[0] + r.b[0]) + Math.PI) / (2 * Math.PI)) * 11.999), q = kelompok.get(k) ?? new Rakit(); kelompok.set(k, q); ruasDinding(q, r)
  }
  return [...kelompok.values()].map((q) => q.geometri())
}
function ruasDinding(q: Rakit, { a, b, n, jenis }: RuasDalam) {
  const Y = UPPER_H, H = KULIT.plafon, { tegak, datar } = pelapis(q, (p) => p), maju = KULIT[jenis], L = Math.hypot(b[0] - a[0], b[1] - a[1])
  /** bidang menonjol `t`, hanya dengan sisi yang terlihat: atas bila di bawah mata, bawah bila di atasnya */
  const baris = (c: Pt, d: Pt, y0: number, y1: number, uv: Uv, t: number, p: number) => {
    const l = Math.hypot(d[0] - c[0], d[1] - c[1]), k = Math.max(1, Math.round(l / p)), g = l < p * 0.75 ? potongUv(uv, 0, l / p) : uv
    for (let j = 0; j < k; j++) tegak(di(c, d, j / k), di(c, d, (j + 1) / k), n, Y + y0, Y + y1, g, maju + t)
    if (t > 0.04) { const e = (o: Pt, m: number): Pt => [o[0] + n[0] * m, o[1] + n[1] * m], bawah = y0 < 1.6; datar(e(c, maju), e(d, maju), e(d, maju + t), e(c, maju + t), Y + (bawah ? y1 : y0), S.putih, bawah ? 1 : -1) }
  }
  baris(a, b, 0, 0.45, potongUv(S.granit, 0.1, 0.9), 0.05, 9)
  baris(a, b, ...PITA1, S.pita, 0.07, 4.7); baris(a, b, ...PITA2, S.pita, 0.07, 4.7); baris(a, b, ...FRIS, S.fris, 0.05, 1.72); baris(a, b, FRIS[1], H, S.putih, 0, 30)
  if (jenis === 'sisi') { baris(a, b, 0.45, PITA1[0], S.panel, 0, 1.9); baris(a, b, PITA1[1], PITA2[0], potongUv(S.panel, 0.2, 0.8), 0, 2); return }
  baris(a, b, 0.45, PITA1[0], S.panel, 0, 1.9)
  // tingkat atas: jendela kerawang berselang dengan bidang berhias; di punggung gerbang lima jendela besar
  const gerbang = jenis === 'gerbang', m = gerbang ? 5 : Math.max(1, Math.round(L / 3.9)), y0 = PITA1[1], y1 = PITA2[0]
  for (let i = 0; i < m; i++) {
    const c = di(a, b, i / m), d = di(a, b, (i + 1) / m), w = L / m, jendela = gerbang || (i % 2 === 1 && w > 3.1 && i < m - 1)
    if (!jendela) { tegak(c, d, n, Y + y0, Y + y1, w > 2.6 ? S.lebar : potongUv(S.panel, 0, 1), maju); continue }
    const s = Math.min(1.85, w / 2 - 0.35), e = di(c, d, 0.5 - s / w), f = di(c, d, 0.5 + s / w), k0 = y0 + 0.14, k1 = Math.min(y1 - 0.1, k0 + s * 2.72)
    tegak(c, e, n, Y + y0, Y + y1, potongUv(S.panel, 0.4, 0.6), maju); tegak(f, d, n, Y + y0, Y + y1, potongUv(S.panel, 0.4, 0.6), maju)
    tegak(e, f, n, Y + y0, Y + k0, S.putih, maju); tegak(e, f, n, Y + k0, Y + k1, S.kaca, maju); if (y1 - k1 > 0.02) tegak(e, f, n, Y + k1, Y + y1, S.putih, maju)
  }
  // di punggung gerbang, pilaster putih bertepi di antara jendela-jendelanya
  if (gerbang) for (let i = 0; i <= m; i++) { const t = i / m, h = 0.24 / L, c = di(a, b, Math.max(0, t - h)), d = di(a, b, Math.min(1, t + h)); tegak(c, d, n, Y + 0.45, Y + PITA1[0], potongUv(S.panel, 0.25, 0.75), maju + 0.16); tegak(c, d, n, Y + y0, Y + y1, potongUv(S.panel, 0.25, 0.75), maju + 0.16); for (const [o, g] of [[c, -1], [d, 1]] as const) { const u: Pt = [((b[0] - a[0]) / L) * g, ((b[1] - a[1]) / L) * g], o2: Pt = [o[0] + n[0] * (maju + 0.16), o[1] + n[1] * (maju + 0.16)], o1: Pt = [o[0] + n[0] * maju, o[1] + n[1] * maju]; tegak(o1, o2, u, Y + 0.45, Y + PITA1[0], S.putih); tegak(o1, o2, u, Y + y0, Y + y1, S.putih) } }
}

/** ukuran kepala tiang lantai atas: mulai dan puncak sarang tawonnya, pita di badan perseginya, dan pelebaran di bawah plafon */
export const KEPALA_LA = { dari: 4.55, tinggi: 0.75, r0: 0.43, r1: 0.76, papan: 0.14, badan: 0.5, pita: [6.0, 6.35], lebar: 9.55 } as const
/** kepala tiang bangunan lama di lantai atas, dipasang di badan modul `tiang2`: tiga susun sarang tawon, pelapis badan perseginya, dan kepala kedua di bawah plafon */
export function kepalaTiangAtas(l: Tingkat): THREE.BufferGeometry {
  const q = new Rakit(), K = KEPALA_LA, H = KULIT.plafon
  const ruas = (a: V3[], b: V3[], uv: Uv, naik = 0.01) => { for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; q.muka(a[i], a[j], b[j], b[i], uv, [(a[i][0] + a[j][0]) / 2, naik, (a[i][2] + a[j][2]) / 2]) } }
  const kotak = (k0: number, y0: number, k1: number, y1: number, uv: Uv) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Pt[]).forEach(([x, z], i, t) => { const [u, v] = t[(i + 1) % 4]; q.muka([x * k0, y0, z * k0], [u * k0, y0, v * k0], [u * k1, y1, v * k1], [x * k1, y1, z * k1], uv, [(x + u) / 2, k1 > k0 ? -0.1 : 0, (z + v) / 2]) })
  const n = l ? 1 : 3, f = (t: number) => K.r0 + (K.r1 - K.r0) * t
  if (!l) ruas(segi8(K.r0 + 0.04, K.dari - 0.16), segi8(K.r0 + 0.04, K.dari), S.emas)
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y0 = K.dari + K.tinggi * a, y1 = K.dari + K.tinggi * (a + (b - a) * 0.72), y2 = K.dari + K.tinggi * b; if (l === 2) kotak(f(a), y0, f(b), y2, potongUv(S.fris, 0, 0.5)); else { ruas(segi8(f(a), y0, a), segi8(f(a) + 0.03, y1, a), potongUv(S.fris, 0, 0.25, 0.1, 0.5)); ruas(segi8(f(a) + 0.03, y1, a), segi8(f(b), y2, b), S.putih, -0.5) } }
  const p = K.dari + K.tinggi, t = p + K.papan; kotak(K.r1 + 0.03, p, K.r1 + 0.03, t, S.putih)
  const r = K.r1 + 0.03; q.muka([-r, t, -r], [r, t, -r], [r, t, r], [-r, t, r], S.putih, [0, 1, 0])
  kotak(K.badan, t, K.badan, K.pita[0], potongUv(S.panel, 0.2, 0.8, 0.55, 1)); kotak(K.badan + 0.05, K.pita[0], K.badan + 0.05, K.pita[1], potongUv(S.pita, 0, 0.1875)); kotak(K.badan, K.pita[1], K.badan, K.lebar, potongUv(S.panel, 0.2, 0.8))
  kotak(K.badan + 0.02, K.lebar, K.badan + 0.5, H - 0.12, potongUv(S.fris, 0, 0.5)); kotak(K.badan + 0.54, H - 0.12, K.badan + 0.54, H, S.emas)
  return q.geometri()
}
/** garis saluran gelap di lantai teras, sejajar deret relung (gambar F11), dipotong di tepi teras */
export const SALURAN = { dari: 3.8, hw: 0.16 } as const
export function saluranTeras(): THREE.BufferGeometry {
  const q = new Rakit(), y = UPPER_H + 0.014, tepi = [SALURAN.dari - SALURAN.hw, SALURAN.dari + SALURAN.hw].map((d) => { const r = offsetRing(d); return inPoly(...r[0], RING_OUTER) ? r : offsetRing(-d) })
  RING_OUTER.forEach((_, i) => {
    const j = (i + 1) % RING_OUTER.length, [a, b, c, d] = [tepi[0][i], tepi[0][j], tepi[1][j], tepi[1][i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5))
    for (let k = 0; k < n; k++) { const p = [di(a, b, k / n), di(a, b, (k + 1) / n), di(d, c, (k + 1) / n), di(d, c, k / n)]; if (p.every((v) => inPoly(...v, RING_ROOF))) q.muka(...(p.map(([x, z]) => [x, y, z]) as [V3, V3, V3, V3]), [0, 0, 1, 1], [0, 1, 0]) }
  })
  return q.geometri()
}
/** arah sisi cincin yang menghadap Mataf, untuk pengujian */
export const arahMataf = () => RING_SIDES.map((s) => { const m: Pt = [(s.a[0] + s.b[0]) / 2 - s.n[0] * 30, (s.a[1] + s.b[1]) / 2 - s.n[1] * 30]; return inPoly(...m, MATAF_POLY) })

import { SAF_GAP, SLOT_GAP } from '../../config/haramPrayer'
import { canvasTexture } from '../textures'
import { LEMBAR_QD, SATUAN_QD, ULANG_QD } from './qubaDalamGeo'

/**
 * Gambar permukaan ruang dalam Masjid Quba, dilukis sendiri mengikuti kesan gambar kiriman pemilik proyek: marmer, kayu ukir, karpet merah, lantai halaman, hiasan dalam kubah.
 * Tidak ada ayat: bidang kaligrafinya kosong bertanda sampai berkasnya diperiksa pemilik proyek.
 */
type G = CanvasRenderingContext2D
const TAU = 2 * Math.PI
const acak = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
const isi = (g: G, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const cakram = (g: G, c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const garis = (g: G, c: string, lebar: number, jalur: () => void) => { g.strokeStyle = c; g.lineWidth = lebar; g.lineCap = g.lineJoin = 'round'; g.beginPath(); jalur(); g.stroke() }
const bunga = (g: G, x: number, y: number, r: number, n: number, c: string, inti: string) => { for (let k = 0; k < n; k++) cakram(g, c, x + 0.62 * r * Math.cos((k / n) * TAU), y + 0.62 * r * Math.sin((k / n) * TAU), r * 0.36); cakram(g, inti, x, y, r * 0.34) }
/** persegi berpusat (x, y), diputar `a` */
const persegi = (g: G, c: string, x: number, y: number, r: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); isi(g, c, -r, -r, 2 * r, 2 * r); g.restore() }

const ULANGAN: Record<keyof typeof ULANG_QD, (g: G, w: number, h: number) => void> = {
  marmer: (g, w, h) => {
    // semburat lembut lalu urat tipis miring; semuanya menyambung di tepi kiri kanan
    isi(g, '#efebe3', 0, 0, w, h)
    for (let i = 0; i < 260; i++) { const r = 14 + 46 * acak(i + 0.3), x = acak(i) * w, y = acak(i + 0.6) * h; for (const X of [x - w, x, x + w]) { const c = g.createRadialGradient(X, y, 0, X, y, r); c.addColorStop(0, i % 2 ? 'rgba(196,186,168,.17)' : 'rgba(255,254,250,.22)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(X - r, y - r, 2 * r, 2 * r) } }
    for (let i = 0; i < 46; i++) { const x = acak(i + 7.1) * w, y = acak(i + 7.4) * h, l = 18 + 34 * acak(i + 7.7); garis(g, 'rgba(158,146,126,.13)', 1.1, () => { g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y - l * 0.2, x + l, y - l * 0.75) }) }
  },
  kayu: (g, w, h) => { isi(g, '#b06a30', 0, 0, w, h); for (let i = 0; i < 260; i++) isi(g, i % 2 ? 'rgba(96,48,16,.22)' : 'rgba(222,150,84,.18)', acak(i) * w, acak(i + 0.5) * h, 60 + 260 * acak(i + 0.7), 1.4) },
}
const kosong = (g: G, w: number, h: number, huruf: number, bulat = false) => {
  isi(g, '#0f4a2a', 0, 0, w, h)
  if (bulat) { garis(g, '#c39a45', 5, () => g.arc(w / 2, h / 2, w * 0.43, 0, TAU)); garis(g, '#c39a45', 2, () => g.arc(w / 2, h / 2, w * 0.39, 0, TAU)) } else { g.strokeStyle = '#c39a45'; g.lineWidth = 4; g.strokeRect(9, 9, w - 18, h - 18) }
  g.fillStyle = 'rgba(214,180,104,.62)'; g.font = `${huruf}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  if (bulat) { g.fillText('perlu aset', w / 2, h / 2 - huruf * 0.65); g.fillText('kaligrafi', w / 2, h / 2 + huruf * 0.65) } else g.fillText('perlu aset kaligrafi', w / 2, h / 2)
}
/** kisi kayu berbintang di dalam sebuah kotak */
function kisi(g: G, x: number, y: number, w: number, h: number, n: number, dasar: string, terang: string) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); isi(g, dasar, x, y, w, h); const s = w / n
  for (let j = 0; j <= h / s + 1; j++) for (let i = 0; i <= n; i++) for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x + i * s, y + j * s); g.rotate(a); g.strokeStyle = terang; g.lineWidth = s * 0.09; g.strokeRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72); g.restore() }
  g.restore(); g.strokeStyle = '#6e3a14'; g.lineWidth = 4; g.strokeRect(x, y, w, h)
}
const kayu = (g: G, w: number, h: number) => { isi(g, '#b8692a', 0, 0, w, h); for (let i = 0; i < 120; i++) isi(g, i % 2 ? 'rgba(90,42,12,.16)' : 'rgba(236,166,96,.16)', acak(i) * w, acak(i + 0.5) * h, 1.6, 40 + 160 * acak(i + 0.3)) }
const LUKIS: Record<keyof typeof SATUAN_QD, (g: G, w: number, h: number) => void> = {
  putih: (g, w, h) => isi(g, '#ffffff', 0, 0, w, h),
  // pita kerawang hitam lampu gantung
  pita: (g, w, h) => { isi(g, '#17130f', 0, 0, w, h); const n = 16, s = w / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * s; garis(g, '#8d7a55', 2.4, () => { g.arc(x, h / 2, s * 0.32, 0, TAU) }); garis(g, '#8d7a55', 2, () => { g.moveTo(x - s / 2, h * 0.2); g.lineTo(x + s / 2, h * 0.8); g.moveTo(x - s / 2, h * 0.8); g.lineTo(x + s / 2, h * 0.2) }) } isi(g, '#a58c5a', 0, 0, w, 5); isi(g, '#a58c5a', 0, h - 5, w, 5) },
  medali: (g, w, h) => kosong(g, w, h, 27, true), medali2: (g, w, h) => kosong(g, w, h, 27, true),
  panjang: (g, w, h) => kosong(g, w, h, 34), panjang2: (g, w, h) => kosong(g, w, h, 32), pendek: (g, w, h) => kosong(g, w, h, 24),
  ukir: (g, w, h) => { isi(g, '#cfc7b8', 0, 0, w, h); const n = 8, s = w / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * s, y = h / 2; for (const [c, d] of [['#a89f8e', 2], ['#f1ece2', 0]] as const) { for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x + d, y + d); g.rotate(a); g.strokeStyle = c; g.lineWidth = 4; g.strokeRect(-h * 0.27, -h * 0.27, h * 0.54, h * 0.54); g.restore() } cakram(g, c, x + d, y + d, h * 0.1) } } isi(g, '#f1ece2', 0, 0, w, 6); isi(g, '#f1ece2', 0, h - 6, w, 6) },
  // lemari tinggi: empat roset, rak terbuka berlengkung berisi mushaf, laci dan pintu
  lemari: (g, w, h) => {
    kayu(g, w, h); g.strokeStyle = '#7a4015'; g.lineWidth = 8; g.strokeRect(18, 14, w - 36, h - 28)
    for (const [x, y] of [[0.32, 0.12], [0.68, 0.12], [0.32, 0.27], [0.68, 0.27]]) { const X = x * w, Y = y * h, r = w * 0.145; cakram(g, '#7a4015', X, Y, r + 6); cakram(g, '#1f1712', X, Y, r); for (let k = 0; k < 8; k++) garis(g, '#b8692a', 4, () => { g.moveTo(X, Y); g.lineTo(X + r * Math.cos((k / 8) * TAU), Y + r * Math.sin((k / 8) * TAU)) }); garis(g, '#b8692a', 4, () => g.arc(X, Y, r * 0.55, 0, TAU)); cakram(g, '#d68a44', X, Y, r * 0.2) }
    const x0 = w * 0.2, x1 = w * 0.8, y0 = h * 0.45, y1 = h * 0.72; g.fillStyle = '#20150d'; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0); g.quadraticCurveTo(x0 + 8, y0 - 46, w / 2, y0 - 52); g.quadraticCurveTo(x1 - 8, y0 - 46, x1, y0); g.lineTo(x1, y1); g.closePath(); g.fill()
    for (const y of [h * 0.575, y1]) { isi(g, '#8e4e1f', x0, y - 6, x1 - x0, 8); for (let i = 0; i < 9; i++) { const t = 38 + 14 * acak(i + y), b = (x1 - x0 - 12) / 9; isi(g, ['#1f5a3a', '#264b7a', '#7a2630', '#c9b98a'][Math.floor(acak(i * 3 + y) * 4)], x0 + 6 + i * b, y - 6 - t, b - 3, t); isi(g, '#c39a45', x0 + 6 + i * b, y - 6 - t * 0.75, b - 3, 3) } }
    for (const i of [0, 1]) { const x = w * (i ? 0.52 : 0.16), y = h * 0.78; isi(g, '#7a4015', x, y, w * 0.32, h * 0.17); isi(g, '#c5762f', x + 7, y + 7, w * 0.32 - 14, h * 0.17 - 14); persegi(g, '#96531f', x + w * 0.16, y + h * 0.085, w * 0.07, Math.PI / 4) }
  },
  // pintu mimbar dari kayu gelap berukir kisi
  pintu: (g, w, h) => { isi(g, '#3a1c0f', 0, 0, w, h); kisi(g, 16, 16, w - 32, h * 0.22, 8, '#26120c', '#5e3322'); kisi(g, 16, h * 0.27, w - 32, h * 0.48, 8, '#26120c', '#663826'); kisi(g, 16, h * 0.78, w - 32, h * 0.19, 8, '#26120c', '#5e3322') },
  balkon: (g, w, h) => { kayu(g, w, h); const n = 5, s = w / n; for (let i = 0; i < n; i++) { g.strokeStyle = '#7a4015'; g.lineWidth = 5; g.strokeRect(i * s + 6, 8, s - 12, h - 16); kisi(g, i * s + 18, 22, s - 36, h - 44, 5, '#7a4015', '#d08a48') } },
  // hiasan dalam kubah: sinar putih di puncak, lalu lingkaran-lingkaran jalinan krem di atas hijau
  kubah: (g, w) => {
    const c = w / 2, R = c - 2, P = (r: number, a: number): [number, number] => [c + r * R * Math.cos(a), c + r * R * Math.sin(a)], krem = '#e6d3c4', putih = '#f7f6f0'
    isi(g, '#8fb070', 0, 0, w, w)
    const simpul = (r0: number, r1: number, n: number, lebar: number, warna: string) => { for (const f of [0, 0.5]) garis(g, warna, lebar, () => { for (let i = 0; i <= n * 8; i++) { const t = i / (n * 8), u = (t * n + f) % 1; g.lineTo(...P(r0 + (r1 - r0) * (0.5 - 0.5 * Math.cos(u * TAU)), t * TAU)) } }) }
    for (let i = 0; i < 48; i++) garis(g, 'rgba(247,246,240,.75)', 2.2, () => { const a = (i / 48) * TAU; g.moveTo(...P(0.1, a)); g.lineTo(...P(1, a)) })
    simpul(0.2, 0.4, 12, 7, krem); simpul(0.36, 0.6, 12, 8, krem); simpul(0.42, 0.56, 24, 3, putih); simpul(0.58, 0.84, 24, 8, krem); simpul(0.64, 0.78, 24, 3, putih); simpul(0.86, 0.97, 48, 5, krem)
    for (const r of [0.2, 0.41, 0.6, 0.85, 0.98]) garis(g, putih, 5, () => g.arc(c, c, r * R, 0, TAU))
    for (const [r, n, s] of [[0.48, 12, 11], [0.71, 24, 10], [0.3, 12, 8]]) for (let i = 0; i < n; i++) { const [x, y] = P(r, ((i + 0.5) / n) * TAU); bunga(g, x, y, s, 6, i % 2 ? '#b4705e' : '#5f6b72', krem) }
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, b = TAU / 210; g.fillStyle = '#fdfdf8'; g.beginPath(); g.moveTo(c, c); g.lineTo(...P(0.2, a - b)); g.lineTo(...P(0.2, a + b)); g.closePath(); g.fill() }
    cakram(g, '#fdfdf8', c, c, R * 0.085)
  },
}
export function qubaDalamTexture() {
  const [L, T] = LEMBAR_QD, H = 192, U = H - 16
  return canvasTexture(L, T, (g) => {
    isi(g, '#ffffff', 0, 0, L, T)
    for (const k of Object.keys(ULANG_QD) as (keyof typeof ULANG_QD)[]) for (const d of [-1, 1, 0]) { const y = ULANG_QD[k] * H; g.save(); g.beginPath(); g.rect(0, y, L, H); g.clip(); g.beginPath(); g.rect(0, y + 8 + d * U, L, U); g.clip(); g.translate(0, y + 8 + d * U); ULANGAN[k](g, L, U); g.restore() }
    for (const k of Object.keys(SATUAN_QD) as (keyof typeof SATUAN_QD)[]) { const [x, y, w, h] = SATUAN_QD[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[k](g, w, h); g.restore() }
  }, true)
}

const MERAH = '#8e1c1f', TUA = '#1d1a33', PASIR = '#c8a878'
/** taburan bunga dan sulur kecil yang menyambung di tepi petak */
function tabur(g: G, w: number, h: number, n: number, m: number, benih: number, warna: string[]) {
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const id = benih + j * 31 + i * 7, x = ((i + 0.5 + (j % 2 ? 0.5 : 0)) * w) / n, y = ((j + 0.5) * h) / m, r = (w / n) * 0.24; for (const X of [x, x - w]) { garis(g, warna[2], 2, () => { g.moveTo(X - r * 1.9, y); g.bezierCurveTo(X - r, y - r * 1.7, X + r, y + r * 1.7, X + r * 1.9, y) }); bunga(g, X, y, r * (0.75 + 0.5 * acak(id)), 6, warna[Math.floor(acak(id + 0.3) * 2)], warna[3]) } }
}
/** karpet merah bersulur; satu petak = 4 tempat × 2 saf, dengan garis saf gelap berbunga tepat di belakang tiap saf seperti karpet sebelumnya */
export function karpetQuba(lebar: number, panjang: number) {
  const t = canvasTexture(1024, 1024, (g, w, h) => {
    isi(g, MERAH, 0, 0, w, h); tabur(g, w, h, 12, 12, 3, ['#b8474a', '#27254a', '#5e0f14', PASIR])
    for (const y of [h / 2, h]) { isi(g, TUA, 0, y - 62, w, 62); isi(g, PASIR, 0, y - 62, w, 4); isi(g, PASIR, 0, y - 6, w, 4); isi(g, '#7c1a1d', 0, y - 56, w, 6); isi(g, '#7c1a1d', 0, y - 14, w, 6); for (let i = 0; i < 24; i++) bunga(g, ((i + 0.5) * w) / 24, y - 32, 13, 6, i % 2 ? '#a83a3d' : PASIR, i % 2 ? PASIR : '#8e1c1f') }
  }, true)
  t.repeat.set(lebar / (4 * SLOT_GAP), panjang / (2 * SAF_GAP)); return t
}
/** jalur tengah karpet: merah terang di sumbu, diapit pita gelap berbunga dan tepi bergaris; lebar satu gambar = lebar jalurnya, panjang satu ulangan 2,8 m */
export const JALUR_TENGAH = 3.5
export function jalurQuba(panjang: number) {
  const t = canvasTexture(1024, 820, (g, w, h) => {
    isi(g, TUA, 0, 0, w, h); const m = w / JALUR_TENGAH
    for (const s of [-1, 1]) {
      const X = (a: number) => w / 2 + s * a * m
      for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = X(0.62 + i * 0.25), y = ((j + 0.5 + (i % 2) * 0.5) * h) / 9, r = 26; for (const Y of [y, y - h]) { garis(g, '#7a5a63', 2.5, () => { g.moveTo(x - r, Y - r); g.quadraticCurveTo(x + r, Y, x - r, Y + r) }); bunga(g, x, Y, r * 0.75, 6, (i + j) % 2 ? '#a5383b' : '#b59a78', (i + j) % 2 ? PASIR : TUA) } }
      for (const a of [0.24, 1.5]) { const x = Math.min(X(a), X(a + 0.24)); isi(g, '#701619', x, 0, 0.24 * m, h); isi(g, PASIR, x, 0, 4, h); isi(g, PASIR, x + 0.24 * m - 4, 0, 4, h); for (let j = 0; j < 14; j++) bunga(g, x + 0.12 * m, ((j + 0.5) * h) / 14, 17, 6, j % 2 ? '#3b3a63' : PASIR, '#b8474a') }
    }
    isi(g, '#c01a20', w / 2 - 0.24 * m, 0, 0.48 * m, h); isi(g, 'rgba(255,190,170,.28)', w / 2 - 2, 0, 4, h)
  }, true)
  t.repeat.set(1, panjang / 2.8); return t
}

/** lantai halaman 29,2 × 29,2 m dalam satu gambar: bingkai hitam putih, sudut bermedali persegi miring, dan bidang putih dengan persegi bersusun di tengahnya. Atas gambar = sisi selatan */
export function halamanQuba() {
  return canvasTexture(2048, 2048, (g, S) => {
    const HITAM = '#24262b', PUTIH = '#f3f2ee', sx = S / 550, sy = S / 665
    isi(g, PUTIH, 0, 0, S, S)
    const k = (c: string, x0: number, y0: number, x1: number, y1: number) => isi(g, c, x0 * sx, y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy)
    /** kotak bergaris tepi tipis; `n` susun */
    const kotak = (x0: number, y0: number, x1: number, y1: number, t = 3, dalam = PUTIH) => { k(HITAM, x0, y0, x1, y1); k(dalam, x0 + t, y0 + t, x1 - t, y1 - t) }
    const cermin = (f: (x0: number, x1: number) => void, x0: number, x1: number) => { f(x0, x1); f(550 - x1, 550 - x0) }
    // lajur tepi: panel gelap, panel berbingkai, dan garis gelap di sela-selanya
    for (const s of [0, 1]) for (const [y0, y1, b] of [[114, 214, 0], [234, 326, 1], [346, 440, 0], [460, 552, 0]]) { const x = s ? 460 : 2; k(HITAM, x, y0, x + 88, y1); if (b) { k(PUTIH, x + 5, y0 + 5, x + 83, y1 - 5); k(HITAM, x + 17, y0 + 19, x + 71, y1 - 19) } }
    for (const y of [106, 222, 334, 448, 558]) for (const x of [2, 460]) k(HITAM, x, y - 2, x + 88, y + 3)
    for (const y of [2, 572]) { cermin((a, b) => k(HITAM, a, y, b, y + 91), 114, 199); k(HITAM, 226, y, 324, y + 91); k(PUTIH, 231, y + 6, 319, y + 85); k(HITAM, 244, y + 20, 306, y + 71); cermin((a, b) => k(HITAM, a, y, b, y + 91), 207, 216) }
    cermin((a, b) => k(HITAM, a, 0, b, 665), 97, 105)
    // sudut: bingkai, persegi miring bersusun
    for (const x of [2, 460]) for (const y of [2, 572]) { kotak(x, y, x + 88, y + 91, 4); kotak(x + 14, y + 16, x + 74, y + 75, 0, HITAM); const cx = (x + 44) * sx, cy = (y + 45.5) * sy, r = 30 * sx; for (const [c, f, a] of [[PUTIH, 0.69, 1], [HITAM, 0.55, 1], [PUTIH, 0.42, 1], [HITAM, 0.2, 1], [PUTIH, 0.08, 0]] as const) persegi(g, c, cx, cy, r * f, a ? Math.PI / 4 : 0) }
    // bidang putih di tengah
    for (const y of [107, 502]) { cermin((a, b) => kotak(a, y, b, y + 61), 116, 173); cermin((a, b) => kotak(a, y, b, y + 61), 180, 246); k(HITAM, 257, y, 293, y + 61) }
    for (const y of [176, 451]) { cermin((a, b) => kotak(a, y, b, y + 42, 2), 116, 206); kotak(217, y, 333, y + 42, 2) }
    cermin((a, b) => kotak(a, 236, b, 436, 2), 116, 155); cermin((a, b) => { kotak(a, 284, b, 388, 2); k(HITAM, a, 309, b, 311); k(HITAM, a, 361, b, 363) }, 167, 205)
    for (const y of [236, 400]) { kotak(217, y, 333, y + 36, 2); k(HITAM, 240, y, 242, y + 36); k(HITAM, 308, y, 310, y + 36) }
    for (const x of [186, 364]) for (const y of [254, 418]) { const X = x * sx, Y = y * sy, r = 19 * sx; persegi(g, HITAM, X, Y, r, 0); persegi(g, PUTIH, X, Y, r * 0.9, 0); persegi(g, HITAM, X, Y, r * 0.66, Math.PI / 4); persegi(g, PUTIH, X, Y, r * 0.56, Math.PI / 4); cakram(g, HITAM, X, Y, r * 0.42) }
    for (const [r, t] of [[43, 4], [31, 3], [17, 2]]) kotak(275 - r, 336 - r * (sx / sy), 275 + r, 336 + r * (sx / sy), t)
    // sambungan lempeng 1,2 m
    g.fillStyle = 'rgba(120,120,124,.28)'; for (let i = 1; i < 24; i++) { g.fillRect((i * S) / 24, 0, 1.5, S); g.fillRect(0, (i * S) / 24, S, 1.5) }
  })
}

import { canvasTexture } from '../textures'
import { JALUR, LEMBAR, PINGGIR, SATUAN, ULANG } from './masaaLuarGeo'

/** Gambar permukaan luar Mas'a, dilukis sendiri. Bidang gelap di bawah ambang memuat bintang saja; tidak ada tulisan */
type G = CanvasRenderingContext2D
const acak = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
const [L] = LEMBAR, H = JALUR
function bintang(g: G, x: number, y: number, r: number, k = 0.72) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * Math.PI, q = i % 2 ? r * k : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) } g.closePath() }
const lengkung = (g: G, x: number, y: number, r: number, kaki: number) => { g.beginPath(); g.moveTo(x - r, kaki); g.lineTo(x - r, y); g.arc(x, y, r, Math.PI, 0); g.lineTo(x + r, kaki); g.closePath() }
/** kisi gelap dengan paku emas di persilangannya */
function kisi(g: G, w: number, h: number, s: number) {
  g.fillStyle = '#15191a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b3331'; g.lineWidth = 2; g.beginPath()
  for (let x = -h; x < w + h; x += s) { g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x, h); g.lineTo(x + h, 0) } for (let x = 0; x <= w; x += s / 2) { g.moveTo(x, 0); g.lineTo(x, h) } g.stroke()
  g.fillStyle = '#b07d25'; for (let r = 0; r < h / (s / 2); r++) for (let c = 0; c <= w / s; c++) g.fillRect((c + (r % 2) / 2) * s - 2.5 + s / 4, (r + 0.5) * (s / 2) - 2.5, 5, 5)
}
/** tinggi satu ulangan jalur; tepinya diisi ulangannya sendiri */
const U = H - 2 * PINGGIR
const JALURNYA: Record<keyof typeof ULANG, (g: G) => void> = {
  // marmer kelabu biru: lempeng 0,8 × 0,88 m berisi keping-keping berurat dengan arah dan terang yang berbeda
  biru: (g) => {
    const s = 44, nc = 46, nr = 4, w = L / nc
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const id = r * 71 + c, v = acak(id), t = 84 + v * 46, x = c * w, y = r * s; g.fillStyle = `rgb(${t | 0},${(t + 5) | 0},${(t + 15) | 0})`; g.fillRect(x, y, w + 1, s)
      g.save(); g.beginPath(); g.rect(x, y, w, s); g.clip(); const arah = acak(id + 0.3) * 6.3
      for (let i = 0; i < 9; i++) { const a = arah + (acak(id + i * 3.1) - 0.5) * 1.1, mx = x + acak(id + i) * w, my = y + acak(id + i * 1.7) * s, l = 10 + 22 * acak(id + i * 2.3); g.fillStyle = i % 3 ? `rgba(196,203,216,${0.16 + 0.24 * acak(id + i * 5)})` : 'rgba(34,38,50,.32)'; g.beginPath(); g.moveTo(mx - l * Math.cos(a), my - l * Math.sin(a)); g.quadraticCurveTo(mx + 6 * Math.sin(a), my - 6 * Math.cos(a), mx + l * Math.cos(a), my + l * Math.sin(a)); g.quadraticCurveTo(mx - 3 * Math.sin(a), my + 3 * Math.cos(a), mx - l * Math.cos(a), my - l * Math.sin(a)); g.fill() }
      g.restore()
    }
    g.fillStyle = 'rgba(30,34,44,.35)'; for (let r = 0; r < 2; r++) { g.fillRect(0, r * 2 * s, L, 1.2); for (let c = 0; c < nc; c += 2) g.fillRect((c + r) * w, r * 2 * s, 1.2, 2 * s) }
  },
  // batu putih berukir: deret bunga kecil yang timbul
  timbul: (g) => {
    g.fillStyle = '#d3d0c8'; g.fillRect(0, 0, L, U); const n = 46, s = L / n, t = U / 4
    for (let r = 0; r < 4; r++) for (let c = 0; c < n; c++) { const x = (c + 0.5) * s, y = (r + 0.5) * t; g.fillStyle = '#a9a599'; bintang(g, x + 1, y + 2, 17); g.fill(); g.fillStyle = '#eceae3'; bintang(g, x - 1, y - 1, 15.5); g.fill(); g.fillStyle = '#c0bcb1'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#f3f1eb'; g.beginPath(); g.arc(x - 1, y - 1, 4, 0, 7); g.fill() }
    g.fillStyle = 'rgba(120,116,104,.35)'; for (let c = 0; c <= n; c++) for (let r = 0; r <= 4; r++) { g.beginPath(); g.arc(c * s, r * t, 3.5, 0, 7); g.fill() }
  },
  kisi: (g) => { g.save(); g.scale(L / 35 / 64, U / 192); kisi(g, 35 * 64, 192, 64); g.restore() },
}
/** batu belang di sekeliling bukaan: mengipas di atas, berselang di kedua sisi */
function kipas(g: G, w: number, y0: number, y1: number, n: number, d: number) { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; g.fillStyle = i % 2 ? '#efede7' : '#17181c'; g.beginPath(); g.moveTo(a * w, y0); g.lineTo(b * w, y0); g.lineTo(d + b * (w - 2 * d), y1); g.lineTo(d + a * (w - 2 * d), y1); g.fill() } }
const LUKIS: Record<keyof typeof SATUAN, (g: G, w: number, h: number) => void> = {
  putih: (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h) },
  // jendela lebar ujung Safa: ambang putih, bingkai belang, puncaknya melengkung landai
  kotak: (g, w, h) => {
    g.fillStyle = '#efede7'; g.fillRect(0, 0, w, h); for (const x of [0, w - 46]) for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#efede7' : '#17181c'; g.fillRect(x, 80 + i * 96, 46, 96) } kipas(g, w, 0, 80, 11, 46)
    g.save(); g.beginPath(); g.moveTo(46, h - 92); g.lineTo(46, 96); g.quadraticCurveTo(w / 2, 48, w - 46, 96); g.lineTo(w - 46, h - 92); g.closePath(); g.clip(); kisi(g, w, h, 48); g.restore()
    g.strokeStyle = '#f7f5ef'; g.lineWidth = 7; g.beginPath(); g.moveTo(46, h - 92); g.lineTo(46, 96); g.quadraticCurveTo(w / 2, 48, w - 46, 96); g.lineTo(w - 46, h - 92); g.closePath(); g.stroke(); g.fillStyle = '#c9c6bc'; g.fillRect(0, h - 6, w, 6)
  },
  // balkon putih ujung Marwah: tiga jendela berpuncak gerigi, lalu dinding balkon berbatu belang
  balkon: (g, w, h) => {
    g.fillStyle = '#eceae4'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5d2c9'; for (let x = 12; x < w; x += 24) for (let y = 10; y < 120; y += 20) g.fillRect(x, y, 5, 5)
    for (const [x, r, y] of [[78, 27, 118], [w / 2, 44, 96], [w - 78, 27, 118]]) {
      g.fillStyle = '#0c0d0f'; for (let i = 0; i < 7; i++) { const a = Math.PI * (1 + i / 6); g.save(); g.translate(x + r * Math.cos(a), y + r * Math.sin(a)); g.rotate(a); g.fillRect(-7, -r * 0.2, r * 0.42, r * 0.4); g.restore() } lengkung(g, x, y, r, 150); g.fill()
      g.fillRect(x - r, 190, 2 * r, 112); g.fillStyle = '#17181c'; for (const s of [-1, 1]) g.fillRect(x + s * (r + 6) - 5, 128, 10, 22); g.fillStyle = '#c4c0b5'; g.fillRect(x - r - 14, 150, 2 * r + 28, 5); g.fillRect(x - r - 14, 184, 2 * r + 28, 5)
    }
    g.fillStyle = '#c9c5b9'; for (const x of [134, w - 146]) g.fillRect(x, 0, 12, 302); kipas(g, w, 302, 392, 9, 26)
    g.fillStyle = '#f4f2ec'; g.beginPath(); g.moveTo(8, h); g.lineTo(8, 404); g.quadraticCurveTo(w / 2, 344, w - 8, 404); g.lineTo(w - 8, h); g.closePath(); g.fill(); g.strokeStyle = '#bdb9ad'; g.lineWidth = 3; g.stroke()
  },
  // tembok atap: panil ukiran sulur di kedua sisi, empat bukaan kecil di tengah
  pagar: (g, w, h) => {
    g.fillStyle = '#dedbd2'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 14, w, 14)
    for (const x of [8, w - 158]) { g.fillStyle = '#bdb9ad'; g.fillRect(x, 20, 150, h - 42); g.strokeStyle = '#f1efe8'; g.lineWidth = 4; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { const cx = x + 19 + c * 37, cy = 42 + r * 45; g.beginPath(); g.arc(cx, cy, 14, c + r, c + r + 5); g.stroke(); g.beginPath(); g.arc(cx + 5, cy, 6, c, c + 5); g.stroke() } g.lineWidth = 5; g.strokeRect(x, 20, 150, h - 42) }
    for (let i = 0; i < 4; i++) { const x = 182 + i * 72; g.fillStyle = '#f4f2ec'; g.fillRect(x - 6, 22, 60, h - 46); g.fillStyle = '#4b5059'; g.fillRect(x, 28, 48, h - 58); g.fillStyle = '#7d828a'; g.fillRect(x, 28, 10, h - 58); g.strokeStyle = 'rgba(225,225,220,.5)'; g.lineWidth = 2; g.strokeRect(x + 16, 34, 26, h - 70) }
  },
  bintang: (g, w, h) => {
    g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9d6cd'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.lineWidth = 5; for (const [a, b] of [[24, w / 2 - 40], [w / 2 + 40, w - 24]]) g.strokeRect(a, 26, b - a, h - 52)
    g.fillStyle = '#17181c'; g.fillRect(w / 2 - 44, 20, 88, h - 40); bintang(g, w / 2, h / 2, 30, 0.68); g.stroke(); bintang(g, w / 2, h / 2, 14, 0.68); g.lineWidth = 3; g.stroke()
  },
  ceruk: (g, w, h) => { g.fillStyle = '#e3e0d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f5f3ed'; g.fillRect(0, 0, w, 14); g.fillStyle = '#b7b3a7'; g.fillRect(0, 14, w, 3); for (let i = 0; i < 12; i++) { const x = (i + 0.5) * (w / 12); lengkung(g, x, 46, 15, h - 8); g.fillStyle = '#aaa699'; g.fill(); lengkung(g, x + 2, 50, 12, h - 8); g.fillStyle = '#d2cfc6'; g.fill() } g.fillStyle = '#c1bdb2'; g.fillRect(0, h - 6, w, 6) },
  belang: (g, w, h) => { g.fillStyle = '#efede7'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.save(); g.translate((k * w) / 3, 0); kipas(g, w / 3, 0, h, 9, 14); g.restore() } },
  gigi: (g, w, h) => { g.fillStyle = '#eeece6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3afa3'; for (let x = 4; x < w; x += 16) g.fillRect(x, 14, 8, h - 22); g.fillStyle = '#cfccc2'; g.fillRect(0, h - 5, w, 5) },
  mawar: (g, w, h) => {
    g.fillStyle = '#d5d2c9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#aaa698'; g.lineWidth = 3; g.strokeRect(9, 28, w - 18, 118); g.fillStyle = '#efede6'; bintang(g, w / 2, 87, 32); g.fill(); g.stroke(); g.fillStyle = '#b9b5a8'; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI; g.beginPath(); g.arc(w / 2 + 15 * Math.cos(a), 87 + 15 * Math.sin(a), 4.5, 0, 7); g.fill() }
    g.fillStyle = '#c0bcb0'; g.fillRect(0, 158, w, 4); g.beginPath(); g.arc(w / 2, 195, 13, 0, 7); g.fill(); g.fillStyle = '#efede6'; g.beginPath(); g.arc(w / 2 - 2, 193, 10, 0, 7); g.fill()
  },
}
export function masaaLuarTexture() {
  return canvasTexture(L, LEMBAR[1], (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, L, LEMBAR[1])
    for (const k of Object.keys(ULANG) as (keyof typeof ULANG)[]) { g.save(); g.beginPath(); g.rect(0, ULANG[k] * H, L, H); g.clip(); for (const d of [-1, 1, 0]) { g.save(); g.beginPath(); g.rect(0, ULANG[k] * H + PINGGIR + d * U, L, U); g.clip(); g.translate(0, ULANG[k] * H + PINGGIR + d * U); JALURNYA[k](g); g.restore() } g.restore() }
    for (const k of Object.keys(SATUAN) as (keyof typeof SATUAN)[]) { const [x, y, w, h] = SATUAN[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[k](g, w, h); g.restore() }
  }, true)
}

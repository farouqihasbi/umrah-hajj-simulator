import { canvasTexture } from '../textures'
import { PETAK } from './qubaLuarGeo'

/** Gambar permukaan luar Masjid Quba, dilukis sendiri. Medali pintu dan ambang sengaja tanpa tulisan: kaligrafi menunggu berkas yang diperiksa pemilik proyek */
type G = CanvasRenderingContext2D
const acak = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }

/** batu kelabu dengan nat terang; satu ulangan = 4,8 × 3,84 m = 8 × 12 batu */
export function qubaBatuTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#bdb9ae'; g.fillRect(0, 0, w, h)
    const bw = w / 8, bh = h / 12
    for (let r = 0; r < 12; r++) for (let c = -1; c < 8; c++) {
      const v = Math.round(122 + acak(r * 9 + ((c + 8) % 8)) * 26), x = (c + (r % 2) / 2) * bw + 1.5, y = r * bh + 1.5
      g.fillStyle = `rgb(${v + 3},${v - 1},${v - 9})`; g.fillRect(x, y, bw - 3, bh - 3)
      g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(x, y, bw - 3, 2); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y + bh - 5, bw - 3, 2)
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; g.fillRect(acak(i) * w, acak(i + 0.5) * h, 1.6, 1.6) }
  }, true)
}

/** bintang bersudut delapan */
function bintang(g: G, x: number, y: number, r: number) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, k = i % 2 ? r * 0.72 : r; g.lineTo(x + k * Math.cos(a), y + k * Math.sin(a)) } g.closePath() }
/** kisi geometris: garis miring dan bintang */
function kisi(g: G, w: number, h: number, s: number, garis: string, t: number) {
  g.strokeStyle = garis; g.lineWidth = t; g.beginPath()
  for (let x = -h; x < w + h; x += s) { g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x, 0); g.lineTo(x - h, h) }
  g.stroke(); for (let y = 0; y <= h + s; y += s) for (let x = s / 2; x < w + s; x += s) { bintang(g, x, y + s / 2, s * 0.3); g.stroke() }
}
const lengkung = (g: G, x0: number, x1: number, y0: number, y1: number, t: number) => { const m = (x0 + x1) / 2; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0 + t); g.quadraticCurveTo(x0, y0 + t * 0.35, m, y0); g.quadraticCurveTo(x1, y0 + t * 0.35, x1, y0 + t); g.lineTo(x1, y1); g.closePath() }

const LUKIS: Record<keyof typeof PETAK, (g: G, w: number, h: number) => void> = {
  putih: (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h) },
  // satu kelopak kubah besar: rusuk tipis di tepi, dan kelopak yang meruncing mulai setengah tinggi
  kubah: (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const m = h * 0.52
    g.fillStyle = '#d9d9d6'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, m); g.quadraticCurveTo(w * 0.12, h * 0.6, w / 2, h * 0.64); g.quadraticCurveTo(w * 0.88, h * 0.6, w, m); g.lineTo(w, 0); g.closePath(); g.fill()
    g.fillStyle = '#f8f8f6'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.1, m); g.quadraticCurveTo(w * 0.2, h * 0.58, w / 2, h * 0.61); g.quadraticCurveTo(w * 0.8, h * 0.58, w * 0.9, m); g.lineTo(w * 0.9, 0); g.closePath(); g.fill()
    g.fillStyle = '#e3e3e0'; g.fillRect(0, h - 14, w, 5)
  },
  jendela: (g, w, h) => { g.fillStyle = '#75756b'; g.fillRect(0, 0, w, h); kisi(g, w, h, 21.4, '#cfccbd', 4); g.strokeStyle = '#f4f4f0'; g.lineWidth = 10; g.strokeRect(0, 0, w, h) },
  cokelat: (g, w, h) => { g.fillStyle = '#4a2f1c'; g.fillRect(0, 0, w, h); kisi(g, w, h, 32, '#9b6a3f', 6); g.strokeStyle = '#a97a4c'; g.lineWidth = 12; g.strokeRect(0, 0, w, h) },
  kayu: (g, w, h) => {
    g.fillStyle = '#b5662a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(90,40,10,.13)' : 'rgba(255,200,130,.10)'; g.fillRect(acak(i) * w, 0, 1.5, h) }
    g.strokeStyle = '#7d4117'; for (const x of [6, w / 2 + 4]) for (const [y, t] of [[8, 70], [88, 90], [188, 60]]) { g.lineWidth = 3; g.strokeRect(x, y, w / 2 - 12, t); g.lineWidth = 1.5; g.strokeRect(x + 7, y + 7, w / 2 - 26, t - 14) }
    g.fillStyle = '#5b2e10'; g.fillRect(w / 2 - 1.5, 0, 3, h); g.fillStyle = '#d9b45a'; for (const k of [-1, 1]) g.fillRect(w / 2 + k * 8 - 2, h * 0.52, 4, 20)
  },
  // pintu besar berdaun dua: kayu berukir dengan satu medali emas besar tanpa tulisan, dan panil emas di atasnya
  ukir: (g, w, h) => {
    g.fillStyle = '#7a4218'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(14, 60, w - 28, h - 74); g.clip(); kisi(g, w, h, 32, '#a9702c', 3); g.restore()
    g.fillStyle = '#a8792f'; g.fillRect(8, 8, w - 16, 40); g.strokeStyle = '#6a4212'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { bintang(g, 26 + i * 34, 28, 13); g.stroke() }
    g.strokeStyle = '#c4933f'; g.lineWidth = 5; for (const x of [10, w / 2 + 5]) g.strokeRect(x, 58, w / 2 - 15, h - 68)
    const cx = w / 2, cy = h * 0.53; for (const [r, c] of [[90, '#d9a93f'], [80, '#8a5a20'], [75, '#dfb250']] as const) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill() }
    g.strokeStyle = '#a5762a'; g.lineWidth = 4; for (const r of [66, 46, 26]) { bintang(g, cx, cy, r); g.stroke() }
    g.fillStyle = '#4a240b'; g.fillRect(w / 2 - 1.5, 52, 3, h - 52)
  },
  ambang: (g, w, h) => { g.fillStyle = '#5b5853'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8b877f'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.strokeStyle = '#77736c'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { bintang(g, 32 + i * 27.4, h / 2, 11); g.stroke() } },
  // layar kisi krem gapura utara, dengan sudut atas berukir cokelat
  kisi: (g, w, h) => {
    g.fillStyle = '#8f8b7c'; g.fillRect(0, 0, w, h); kisi(g, w, h, 32, '#e6e2d2', 6)
    g.strokeStyle = '#ece8d9'; g.lineWidth = 5; for (const y of [h * 0.26, h * 0.62]) { for (const r of [70, 44, 20]) { bintang(g, w / 2, y, r); g.stroke() } }
    g.fillStyle = '#9c8a76'; for (const k of [0, 1]) { g.beginPath(); g.moveTo(k * w, 0); g.lineTo(k ? w * 0.62 : w * 0.38, 0); g.quadraticCurveTo(k ? w * 0.72 : w * 0.28, 60, k ? w * 0.84 : w * 0.16, 66); g.lineTo(k ? w * 0.9 : w * 0.1, 110); g.lineTo(k * w, 110); g.fill() }
    g.strokeStyle = '#e9e5d3'; g.lineWidth = 16; g.strokeRect(0, 0, w, h)
  },
  // bidang krem berukir cokelat di bawah lengkung tiga; pita tulisannya dibiarkan berupa bidang kosong
  timpanum: (g, w, h) => { g.fillStyle = '#d8d0bd'; g.fillRect(0, 0, w, h); kisi(g, w, h, 32, '#c4b89f', 3); g.fillStyle = '#d8d0bd'; g.fillRect(0, h * 0.62, w, 40); g.strokeStyle = '#a5794f'; g.lineWidth = 3; g.strokeRect(-4, h * 0.62, w + 8, 40); g.lineWidth = 4; bintang(g, w / 2, h * 0.34, 34); g.stroke() },
  // ceruk runcing tinggi di badan menara, dengan jendela celah
  ceruk: (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c8c4'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h)
    lengkung(g, 20, w - 20, 28, h - 26, 90); g.fillStyle = '#b9b8b4'; g.fill(); lengkung(g, 27, w - 23, 40, h - 26, 88); g.fillStyle = '#ecebe7'; g.fill()
    for (const y of [150, 330]) { lengkung(g, w / 2 - 9, w / 2 + 9, y, y + 96, 16); g.fillStyle = '#3b3430'; g.fill(); g.strokeStyle = '#a2a19c'; g.lineWidth = 3; g.stroke() }
  },
  panel: (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#bcbbb7'; g.fillRect(18, 18, w - 36, h - 36); g.fillStyle = '#efeeea'; g.fillRect(24, 26, w - 44, h - 46); g.strokeStyle = '#c9c8c4'; g.lineWidth = 3; bintang(g, w / 2, h / 2, 26); g.stroke() },
  // medali kisi cokelat di atas ceruk lengkung
  medali: (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c8c4'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h)
    g.fillStyle = '#d5d4d0'; g.beginPath(); g.arc(w / 2, 58, 42, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(w / 2, 58, 34, 0, 7); g.clip(); g.fillStyle = '#4a2f1c'; g.fillRect(0, 0, w, 100); kisi(g, w, 128, 24, '#9b6a3f', 5); g.restore()
    lengkung(g, 28, w - 28, 118, h - 14, 34); g.fillStyle = '#b9b8b4'; g.fill(); lengkung(g, 34, w - 31, 127, h - 14, 32); g.fillStyle = '#e9e8e4'; g.fill(); lengkung(g, w / 2 - 9, w / 2 + 9, 160, h - 34, 14); g.fillStyle = '#3b3430'; g.fill()
  },
  // jendela tinggi berwarna bata di bawah tutup menara
  lentera: (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); lengkung(g, 24, w - 24, 8, h - 8, 26); g.fillStyle = '#a4532f'; g.fill(); g.strokeStyle = '#7b3a1e'; g.lineWidth = 5; g.stroke(); g.beginPath(); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 8); g.stroke() },
  // sarang tawon: tiga susun ceruk kecil yang berselang
  sarang: (g, w, h) => { g.fillStyle = '#f2f1ee'; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let i = -1; i < 16; i++) { const x = (i + (r % 2) / 2) * 32, y = (r * h) / 3; lengkung(g, x + 3, x + 29, y + 3, y + h / 3, 15); g.fillStyle = r === 1 ? '#a9a8a5' : '#bdbcb9'; g.fill(); lengkung(g, x + 9, x + 23, y + 10, y + h / 3, 11); g.fillStyle = '#8b8a87'; g.fill() } },
  pagar: (g, w, h) => { g.fillStyle = '#a5a4a1'; g.fillRect(0, 0, w, h); kisi(g, w, h, 32, '#ffffff', 6); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8) },
  gigi: (g, w, h) => { g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, w, h); g.fillStyle = '#b98a72'; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, h - 4); g.lineTo(x + 8, 6); g.lineTo(x + 16, h - 4); g.fill() } },
}
/** satu lembar 1024 × 1024 untuk semua hiasan; letak tiap petak: PETAK */
export function qubaLuarTexture() {
  return canvasTexture(1024, 1024, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 1024)
    for (const k of Object.keys(PETAK) as (keyof typeof PETAK)[]) { const [x, y, w, h] = PETAK[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[k](g, w, h); g.restore() }
  })
}

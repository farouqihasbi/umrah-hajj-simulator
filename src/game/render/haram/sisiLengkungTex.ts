import { canvasTexture } from '../textures'
import { JALUR_SL, LEMBAR_SL, PINGGIR_SL, SATUAN_SL, ULANG_SL } from './sisiLengkungGeo'

/** Gambar permukaan sisi melengkung luar Masjidil Haram, dilukis sendiri: lempeng batu kelabu muda, ukiran sulur, pita geometri dan sarang tawon. Tidak ada tulisan */
type G = CanvasRenderingContext2D
const acak = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
const [L] = LEMBAR_SL, H = JALUR_SL, U = H - 2 * PINGGIR_SL
/** garis timbul: bayangan di kanan bawah, lalu batu terang di atasnya */
function timbul(g: G, lebar: number, jalur: () => void) { g.lineCap = 'round'; g.lineJoin = 'round'; for (const [dx, dy, w, c] of [[1.2, 1.6, lebar + 1, '#abaaac'], [0, 0, lebar, '#dfdfe0'], [-0.6, -0.7, lebar * 0.45, '#efefef']] as const) { g.save(); g.translate(dx, dy); g.lineWidth = w; g.strokeStyle = c; g.beginPath(); jalur(); g.stroke(); g.restore() } }
/** satu ulir sulur berdaun, mengisi kotak s × t di sekitar (x, y); `k` arah putarnya */
function ulir(g: G, x: number, y: number, s: number, t: number, k: 1 | -1) {
  const r = Math.min(s, t) * 0.4
  timbul(g, r * 0.16, () => { for (let i = 0; i <= 26; i++) { const a = (i / 26) * 3.4 * Math.PI, q = r * (1 - (i / 26) * 0.78); g.lineTo(x + k * q * Math.cos(a), y + q * Math.sin(a)) } })
  timbul(g, r * 0.14, () => { for (const [a, l] of [[0.7, 0.5], [2.2, 0.55], [3.9, 0.5], [5.4, 0.55]]) { const px = x + k * r * Math.cos(a), py = y + r * Math.sin(a); g.moveTo(px, py); g.quadraticCurveTo(px + k * l * r * Math.cos(a + 0.9), py + l * r * Math.sin(a + 0.9), px + k * l * r * 1.1 * Math.cos(a + 0.2), py + l * r * 1.1 * Math.sin(a + 0.2)) } })
  g.fillStyle = '#ededed'; for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * Math.PI; g.beginPath(); g.arc(x + r * 0.16 * Math.cos(a), y + r * 0.16 * Math.sin(a), r * 0.11, 0, 7); g.fill() }
}
const ULANGAN: Record<keyof typeof ULANG_SL, (g: G) => void> = {
  // lempeng 1,02 × 0,59 m, sambungannya segaris, terangnya berbeda-beda
  batu: (g) => {
    const nc = 20, nr = 3, w = L / nc, h = U / nr
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const id = r * 37 + c, t = 219 + (acak(id) - 0.5) * 12 - (acak(id + 0.7) > 0.84 ? 17 : 0), x = c * w, y = r * h; g.fillStyle = `rgb(${t | 0},${t | 0},${(t + 1) | 0})`; g.fillRect(x, y, w + 1, h + 1)
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(110,110,114,.10)'; g.fillRect(x + acak(id + i * 1.3) * (w - 8), y + acak(id + i * 2.9) * (h - 3), 2 + 9 * acak(id + i), 1.6) }
    }
    g.fillStyle = 'rgba(120,120,124,.6)'; for (let r = 0; r < nr; r++) g.fillRect(0, r * h, L, 1.6); for (let c = 0; c < nc; c++) g.fillRect(c * w, 0, 1.6, U)
  },
  ukir: (g) => { g.fillStyle = '#c6c6c8'; g.fillRect(0, 0, L, U); const n = 36, s = L / n, t = U / 3; for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) ulir(g, (c + 0.5) * s, (r + 0.5) * t, s * 1.08, t * 1.08, (c + r) % 2 ? 1 : -1) },
}
const LUKIS: Record<keyof typeof SATUAN_SL, (g: G, w: number, h: number) => void> = {
  putih: (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h) },
  // pita geometri: bintang delapan yang saling mengait
  geo: (g, w, h) => {
    g.fillStyle = '#c8c8ca'; g.fillRect(0, 0, w, h); const n = 5, s = w / n, y = h / 2, r = h * 0.36
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * s; for (const p of [0, Math.PI / 4]) timbul(g, 5, () => { for (let k = 0; k <= 4; k++) g.lineTo(x + r * Math.cos(p + (k * Math.PI) / 2), y + r * Math.sin(p + (k * Math.PI) / 2)) }); g.fillStyle = '#ededed'; g.beginPath(); g.arc(x, y, r * 0.32, 0, 7); g.fill(); g.fillStyle = '#b4b4b7'; g.beginPath(); g.arc(x, y, r * 0.16, 0, 7); g.fill() }
    for (let i = 0; i <= n; i++) timbul(g, 5, () => { const x = i * s; g.moveTo(x, y - r); g.lineTo(x + s * 0.17, y); g.lineTo(x, y + r); g.lineTo(x - s * 0.17, y); g.closePath() })
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.fillStyle = '#a5a5a8'; g.fillRect(0, 10, w, 2); g.fillRect(0, h - 12, w, 2)
  },
  sulur: (g, w, h) => { g.fillStyle = '#c6c6c8'; g.fillRect(0, 0, w, h); const n = 8, s = w / n, t = (h - 22) / 2; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) ulir(g, (i + 0.5) * s, 11 + (r + 0.5) * t, s * 1.05, t * 1.05, (i + r) % 2 ? 1 : -1); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); g.fillStyle = '#a5a5a8'; g.fillRect(0, 9, w, 2); g.fillRect(0, h - 11, w, 2) },
  // dua deret balok sarang tawon, dilihat dari jauh
  sarang: (g, w, h) => {
    g.fillStyle = '#a09fa2'; g.fillRect(0, 0, w, h); const n = 7, s = w / n, t = (h - 14) / 2
    for (const r of [1, 0]) for (let i = -1; i <= n; i++) { const x = (i + (r ? 0.5 : 1)) * s, y = 14 + r * t, a = s * 0.45, bentuk = (k: number) => { g.beginPath(); g.moveTo(x - a * k, y + t * 0.5 * (1 - k)); g.lineTo(x + a * k, y + t * 0.5 * (1 - k)); g.lineTo(x + a * k, y + t * 0.55); g.quadraticCurveTo(x + a * 0.6 * k, y + t * 0.92, x, y + t * (0.55 + 0.45 * k)); g.quadraticCurveTo(x - a * 0.6 * k, y + t * 0.92, x - a * k, y + t * 0.55); g.closePath(); g.fill() }; g.fillStyle = r ? '#d9d9da' : '#e4e4e4'; bentuk(1); g.fillStyle = r ? '#c4c4c6' : '#d0d0d1'; bentuk(0.62) }
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, 14)
  },
  panil: (g, w, h) => { g.fillStyle = '#c6c6c8'; g.fillRect(0, 0, w, h); ulir(g, w * 0.24, h / 2, h * 0.86, h * 0.86, 1); ulir(g, w * 0.76, h / 2, h * 0.86, h * 0.86, -1); timbul(g, 4, () => { for (let i = 0; i <= 8; i++) { const a = ((i + 0.5) / 8) * 2 * Math.PI; g.lineTo(w / 2 + h * 0.2 * Math.cos(a), h / 2 + h * 0.2 * Math.sin(a)) } }); g.strokeStyle = '#e6e6e6'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.strokeStyle = '#a5a5a8'; g.lineWidth = 2; g.strokeRect(13, 13, w - 26, h - 26) },
  // pintu kaca gelap berbingkai perunggu
  pintu: (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#0d0f11'); c.addColorStop(1, '#20252a'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#5e4822'; g.lineWidth = 9; g.strokeRect(4, 4, w - 8, h - 8); g.lineWidth = 6; for (const y of [0.24, 0.62]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke() } g.beginPath(); g.moveTo(w / 2, h * 0.24); g.lineTo(w / 2, h); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(94,72,34,.75)'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo((i * w) / 8, 0); g.lineTo((i * w) / 8, h * 0.24); g.stroke() } },
}
export function sisiLengkungTexture() {
  return canvasTexture(L, LEMBAR_SL[1], (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, L, LEMBAR_SL[1])
    for (const k of Object.keys(ULANG_SL) as (keyof typeof ULANG_SL)[]) { g.save(); g.beginPath(); g.rect(0, ULANG_SL[k] * H, L, H); g.clip(); for (const d of [-1, 1, 0]) { const y = ULANG_SL[k] * H + PINGGIR_SL + d * U; g.save(); g.beginPath(); g.rect(0, y, L, U); g.clip(); g.translate(0, y); ULANGAN[k](g); g.restore() } g.restore() }
    for (const k of Object.keys(SATUAN_SL) as (keyof typeof SATUAN_SL)[]) { const [x, y, w, h] = SATUAN_SL[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[k](g, w, h); g.restore() }
  }, true)
}

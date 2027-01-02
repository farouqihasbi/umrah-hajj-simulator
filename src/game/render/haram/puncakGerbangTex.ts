import { canvasTexture } from '../textures'
import { marmerBiru } from './lantaiAtasTex'
import { PETAK_PG } from './puncakGerbangGeo'
import { acak, bunga, isi, kerawang, type G } from './serambiGerbangTex'

/** Gambar puncak gerbang, balkon menara dan pagar tepi atap menurut gambar F11, dilukis sendiri. Tanpa tulisan. Petak `pagar` dan `ring` tembus pandang di selanya */
const KREM = '#ece3cd'
const gambar: Record<keyof typeof PETAK_PG, (g: G, w: number, h: number) => void> = {
  // satu bentang pagar menurut foto F6 dan F9: dasar berlis, deret bilah beralur rapat, dan puncak berundak berkepala bulat di tiap bilahnya
  pagar: (g, w, h) => {
    const t = h * 0.3, n = 9, s = w / n; isi(g, '#f5f1e6', 0, t, w, h - t); isi(g, '#cfc6b2', 0, h - 34, w, 4); isi(g, '#ddd5c2', 0, h - 12, w, 3)
    for (let i = 0; i < n; i++) {
      const x = i * s, c = x + s / 2; isi(g, '#8d8167', x, t - 4, 3, h - t - 32); for (const u of [0.27, 0.5, 0.73]) { g.fillStyle = '#b3a684'; g.beginPath(); g.roundRect(x + u * s - 4, t + 10, 8, h - t - 56, 4); g.fill(); isi(g, '#7d7159', x + u * s - 4, t + 16, 2.5, h - t - 68) }
      g.fillStyle = '#f5f1e6'; g.beginPath(); g.arc(c, t + 2, s * 0.42, Math.PI, 0); g.fill(); g.fillRect(c - s * 0.16, t * 0.42, s * 0.32, t * 0.4); g.beginPath(); g.arc(c, t * 0.3, s * 0.2, 0, 2 * Math.PI); g.fill(); g.strokeStyle = '#c2b797'; g.lineWidth = 2; g.beginPath(); g.arc(c, t + 2, s * 0.4, Math.PI, 0); g.stroke()
    }
  },
  // dibuat lebih kelabu supaya senada dengan marmer badan menara di sebelahnya
  biru: (g, w, h) => { marmerBiru(g, w, h); isi(g, 'rgba(150,150,154,.45)', 0, 0, w, h) },
  lantai: (g, w, h) => { isi(g, '#f3ead8', 0, 0, w, h); const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) isi(g, `hsl(33, ${30 + 8 * acak(i * 5 + j)}%, ${74 + 4 * acak(i + j * 7)}%)`, i * s + 4, j * s + 4, s - 8, s - 8) },
  ubin: (g, w, h) => { isi(g, '#e8d8cb', 0, 0, w, h); const nx = 3, ny = 7, a = w / nx, b = h / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) isi(g, `hsl(16, ${20 + 6 * acak(i * 3 + j)}%, ${60 + 5 * acak(i + j * 9)}%)`, i * a + 2, j * b + 2, a - 4, b - 4) },
  pintu: (g, w, h) => { isi(g, '#5f2f16', 0, 0, w, h); for (const x of [6, w / 2 + 3]) { isi(g, '#8a4a22', x, 8, w / 2 - 9, h - 12); for (const [y, t] of [[18, 62], [90, 76], [176, 64]]) { g.strokeStyle = '#c98646'; g.lineWidth = 3; g.strokeRect(x + 7, y, w / 2 - 23, t); bunga(g, x + w / 4 - 5, y + t / 2, 15, 8, '#b06b34', '#5f2f16') } } isi(g, '#e0b45a', w / 2 - 7, h * 0.52, 4, 14); isi(g, '#e0b45a', w / 2 + 3, h * 0.52, 4, 14) },
  alur: (g, w, h) => { isi(g, KREM, 0, 0, w, h); isi(g, '#b8aa8a', 0, 12, w, 4); isi(g, '#b8aa8a', 0, h - 16, w, 4); const n = 12, s = w / n; for (let i = 0; i < n; i++) { isi(g, '#a99a77', i * s + 4, 24, s - 8, h - 48); isi(g, '#d6caa9', i * s + 8, 28, s - 14, h - 56) } },
  roset: (g, w, h) => { isi(g, KREM, 0, 0, w, h); const n = 3, s = w / n; for (let i = 0; i < n; i++) { isi(g, '#b8aa8a', i * s + 8, 16, s - 16, h - 32); isi(g, '#d9cdaf', i * s + 12, 20, s - 24, h - 40); bunga(g, (i + 0.5) * s, h / 2, 30, 8, '#8f8060', '#efe6cf') } },
  kisi: (g, w, h) => { isi(g, '#2a2119', 0, 0, w, h); kerawang(g, 4, 4, w - 8, h * 0.56, 40, '#a98d55', 4); isi(g, '#efe7d4', 0, h * 0.58, w, 6); isi(g, '#3a2c1c', 6, h * 0.62, w - 12, h * 0.36); kerawang(g, 8, h * 0.63, w - 16, h * 0.34, 28, '#8a6c3c', 3) },
  ring: (g, w, h) => { const n = 9, s = w / n; for (let i = 0; i < n; i++) { const x = i * s + 2, a = s - 4, r = a / 2; g.beginPath(); g.moveTo(x, h); g.lineTo(x, 8 + r); g.arc(x + r, 8 + r, r, Math.PI, 0); g.lineTo(x + a, h); g.closePath(); g.fillStyle = '#eef0f5'; g.fill(); g.beginPath(); g.moveTo(x + 6, h); g.lineTo(x + 6, 14 + r); g.arc(x + r, 14 + r, r - 6, Math.PI, 0); g.lineTo(x + a - 6, h); g.closePath(); g.fillStyle = `hsl(226, 25%, ${55 + 7 * acak(i)}%)`; g.fill() } isi(g, '#eef0f5', 0, h - 22, w, 6) },
  tiang: (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#c3cedd'); c.addColorStop(0.5, '#a9b8cc'); c.addColorStop(1, '#bcc8d8'); g.fillStyle = c; g.fillRect(0, 0, w, h); isi(g, KREM, 0, 0, w, 10); isi(g, KREM, 0, h - 10, w, 10) },
  krem: (g, w, h) => isi(g, KREM, 0, 0, w, h), putih: (g, w, h) => isi(g, '#f5f1e6', 0, 0, w, h),
}
export const puncakGerbangTexture = () => canvasTexture(1024, 1024, (g) => { for (const k of Object.keys(PETAK_PG) as (keyof typeof PETAK_PG)[]) { const [x, y, w, h] = PETAK_PG[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); gambar[k](g, w, h); g.restore() } })

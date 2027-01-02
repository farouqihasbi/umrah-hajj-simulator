import { canvasTexture } from '../textures'
import { PETAK_SG } from './serambiGerbangGeo'

/** Gambar permukaan serambi gerbang besar, dilukis sendiri: marmer putih berpanel, pintu hijau berbunga emas, kaca kerawang, ukiran langit-langit, dan bidang hijau berkerawang. Tidak ada tulisan */
export type G = CanvasRenderingContext2D
const P2 = 2 * Math.PI
export const acak = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
export const isi = (g: G, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
/** marmer putih berurat halus */
export function marmer(g: G, x: number, y: number, w: number, h: number, benih = 1) {
  isi(g, '#f1eee8', x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  for (let i = 0; i < 9; i++) { const a = acak(benih + i) * w, b = acak(benih + i * 3.3) * h; g.strokeStyle = `rgba(140,140,146,${0.1 + 0.16 * acak(benih + i * 7)})`; g.lineWidth = 0.8 + 2 * acak(benih + i * 5); g.beginPath(); g.moveTo(x + a, y + b); g.bezierCurveTo(x + a + 30, y + b + 20, x + a + 20, y + b + 60, x + a + 80 * (acak(benih + i * 2) + 0.3), y + b + 90); g.stroke() }
  g.restore()
}
/** bingkai cekung: sisi atas dan kiri teduh, sisi bawah dan kanan terang */
function bingkai(g: G, x: number, y: number, w: number, h: number, t: number) { isi(g, '#b9b3a6', x, y, w, t); isi(g, '#c4beb2', x, y, t, h); isi(g, '#ffffff', x, y + h - t, w, t); isi(g, '#fbf9f5', x + w - t, y, t, h) }
/** bintang segi n berjalin dari dua bujur sangkar */
function bintang(g: G, x: number, y: number, r: number, warna: string, tebal: number) { g.strokeStyle = warna; g.lineWidth = tebal; g.lineJoin = 'round'; for (const p of [0, Math.PI / 4]) { g.beginPath(); for (let i = 0; i <= 4; i++) g.lineTo(x + r * Math.cos(p + (i * Math.PI) / 2), y + r * Math.sin(p + (i * Math.PI) / 2)); g.closePath(); g.stroke() } }
/** kisi bintang yang saling terhubung, mengisi kotaknya */
export function kerawang(g: G, x: number, y: number, w: number, h: number, s: number, warna: string, tebal: number) {
  const nx = Math.max(1, Math.round(w / s)), ny = Math.max(1, Math.round(h / s)), a = w / nx, b = h / ny
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = x + (i + 0.5) * a, cy = y + (j + 0.5) * b, r = Math.min(a, b) * 0.44; bintang(g, cx, cy, r, warna, tebal); g.beginPath(); for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { g.moveTo(cx + dx * r, cy + dy * r); g.lineTo(cx + (dx * a) / 2, cy + (dy * b) / 2) } g.stroke(); g.fillStyle = warna; g.beginPath(); g.arc(cx, cy, r * 0.17, 0, P2); g.fill() }
}
/** bunga berkelopak */
export function bunga(g: G, x: number, y: number, r: number, n: number, kelopak: string, inti: string) { g.fillStyle = kelopak; for (let i = 0; i < n; i++) { const t = (i / n) * P2; g.beginPath(); g.ellipse(x + Math.cos(t) * r * 0.55, y + Math.sin(t) * r * 0.55, r * 0.46, r * 0.19, t, 0, P2); g.fill() } g.fillStyle = inti; g.beginPath(); g.arc(x, y, r * 0.24, 0, P2); g.fill() }
/** garis tepi lengkung bercuping di dalam kotak */
function cuping(g: G, x: number, y: number, w: number, h: number) { const r = w / 2, a = y + r * 0.95, n = 7; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, a); for (let i = 0; i < n; i++) { const t0 = Math.PI - (i / n) * Math.PI, t1 = Math.PI - ((i + 1) / n) * Math.PI, c = (t0 + t1) / 2, q = (t: number, k: number): [number, number] => [x + r + r * k * Math.cos(t), a - r * 0.95 * k * Math.sin(t)]; g.quadraticCurveTo(...q(c, 1.16), ...q(t1, 1)) } g.lineTo(x + w, y + h); g.closePath() }

export const LUKIS: Record<keyof typeof PETAK_SG, (g: G, w: number, h: number) => void> = {
  panel: (g, w, h) => { marmer(g, 0, 0, w, h, 3); bingkai(g, 20, 20, w - 40, h - 40, 4); marmer(g, 32, 32, w - 64, h - 64, 11); bingkai(g, 44, 44, w - 88, h - 88, 3); isi(g, 'rgba(120,114,102,.55)', 0, 0, w, 2); isi(g, 'rgba(120,114,102,.55)', 0, 0, 2, h) },
  lebar: (g, w, h) => {
    marmer(g, 0, 0, w, h, 23); bingkai(g, 14, 14, w - 28, h - 28, 4); bingkai(g, 30, 30, w - 60, h - 60, 3)
    // petaknya 3,7 m × ±4,2 m, jadi hiasannya digambar 1,7 kali lebih lebar supaya tetap bulat di dinding
    g.save(); g.translate(w / 2, h / 2); g.scale(1.7, 1); g.translate(-w / 2, -h / 2)
    for (const [r, c, t] of [[62, '#c9c2b4', 9], [62, '#ffffff', 4], [50, '#b8ab90', 3]] as const) { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.arc(w / 2, h / 2, r, 0, P2); g.stroke() }
    bintang(g, w / 2, h / 2, 44, '#c4a25a', 5); bunga(g, w / 2, h / 2, 26, 8, '#dccfae', '#b88c2c'); for (const sx of [-1, 1]) for (const sy of [-1, 1]) bunga(g, w / 2 + sx * 74, h / 2 + sy * 74, 15, 8, '#d9d2c2', '#c4a25a'); g.restore()
  },
  marmer: (g, w, h) => marmer(g, 0, 0, w, h, 41),
  kaca: (g, w, h) => {
    marmer(g, 0, 0, w, h, 57); const m = 20
    cuping(g, m - 8, m - 6, w - 2 * m + 16, h - m + 6); g.fillStyle = '#c8a24a'; g.fill(); cuping(g, m, m + 4, w - 2 * m, h - m); g.fillStyle = '#0f5b43'; g.fill()
    g.save(); cuping(g, m + 9, m + 14, w - 2 * m - 18, h - m - 12); g.clip(); const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#16302f'); c.addColorStop(1, '#2b4a48'); isi(g, '#16302f', 0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, h)
    kerawang(g, m + 9, m + 14, w - 2 * m - 18, h - m - 22, 55, '#d9b865', 5); isi(g, '#0f5b43', w / 2 - 6, 0, 12, h); isi(g, '#0f5b43', 0, h * 0.44, w, 11); g.restore()
    for (const s of [0.1, 0.9]) bunga(g, w * s, 40, 24, 8, '#cfae60', '#0f5b43')
  },
  pintu: (g, w, h) => {
    const c = g.createLinearGradient(0, 0, w, 0); c.addColorStop(0, '#0c4f3a'); c.addColorStop(0.5, '#15694e'); c.addColorStop(1, '#0c4f3a'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a24a'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10)
    const ruas = [[16, 96], [122, 250], [382, 114]]
    for (const [y, t] of ruas) { g.lineWidth = 2.5; g.strokeStyle = '#d9b865'; g.strokeRect(16, y, w - 32, t); isi(g, '#0a4231', 20, y + 4, w - 40, t - 8) }
    kerawang(g, 20, 20, w - 40, 88, 44, '#cfae60', 3); kerawang(g, 20, 386, w - 40, 106, 44, '#cfae60', 3)
    for (const y of [168, 247, 326]) { bintang(g, w / 2, y, 34, '#cfae60', 3.5); bunga(g, w / 2, y, 22, 8, '#e0c478', '#8a6a24') }
    for (const y of [122, 372]) for (let i = 0; i < 5; i++) { g.fillStyle = '#e6cf8d'; g.beginPath(); g.arc(20 + (i * (w - 40)) / 4, y + (y > 200 ? 4 : -6), 4, 0, P2); g.fill() }
  },
  hijau: (g, w, h) => {
    isi(g, '#0d5a42', 0, 0, w, h); const c = g.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, h * 0.6); c.addColorStop(0, 'rgba(46,140,106,.55)'); c.addColorStop(1, 'rgba(6,48,35,.5)'); g.fillStyle = c; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#cfae60'; g.lineWidth = 7; g.strokeRect(10, 14, w - 20, h - 28); g.lineWidth = 2.5; g.strokeRect(22, 32, w - 44, h - 64)
    // gambarnya dipasang melebar 3,9 × 3,25 m, jadi digambar 1,7 kali lebih tinggi
    g.save(); g.scale(1, 2.35); const H = h / 2.35; kerawang(g, 24, 15, w - 48, H - 30, 52, 'rgba(207,174,96,.62)', 2.6); g.restore()
  },
  plafon: (g, w, h) => {
    isi(g, '#efe2c6', 0, 0, w, h); const x = w / 2, y = h / 2
    g.strokeStyle = '#c8a24a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.strokeStyle = '#b99f70'; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, h - 36)
    for (const [dx, dy] of [[2, 3], [0, 0]]) { const k = dx ? '#b49a6c' : '#fff6e2'; g.save(); g.translate(dx, dy); for (const r of [150, 118]) bintang(g, x, y, r, k, r > 130 ? 9 : 6); for (let i = 0; i < 8; i++) { const t = (i / 8) * P2; g.strokeStyle = k; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 60 * Math.cos(t), y + 60 * Math.sin(t)); g.lineTo(x + 118 * Math.cos(t), y + 118 * Math.sin(t)); g.stroke() } g.restore() }
    for (let i = 0; i < 8; i++) { const t = ((i + 0.5) / 8) * P2; bunga(g, x + 92 * Math.cos(t), y + 92 * Math.sin(t), 19, 6, '#1c7757', '#d2ae58') }
    g.fillStyle = '#0f5b43'; g.beginPath(); g.arc(x, y, 58, 0, P2); g.fill(); g.strokeStyle = '#c8a24a'; g.lineWidth = 6; g.stroke(); bunga(g, x, y, 50, 12, '#e2c67e', '#fff3d4')
    for (const [a, b] of [[54, 54], [w - 54, 54], [54, h - 54], [w - 54, h - 54]]) bunga(g, a, b, 30, 8, '#cdb27a', '#0f5b43')
  },
  belang: (g, w, h) => {
    // lintel datar dari batu berselang yang melebar ke atas, dikunci batu puncak di tengah
    marmer(g, 0, 0, w, h, 71); const n = 9, c = w / 2, a = w * 0.44
    for (let i = 0; i < n; i++) { const u = (k: number, y: number) => c + ((k / n) * 2 - 1) * (a + (y ? 0 : w * 0.05)); g.beginPath(); g.moveTo(u(i, 0), 12); g.lineTo(u(i + 1, 0), 12); g.lineTo(u(i + 1, 1), h - 14); g.lineTo(u(i, 1), h - 14); g.closePath(); g.fillStyle = i % 2 ? '#1d3b34' : '#f4f1ea'; g.fill(); g.strokeStyle = 'rgba(90,84,70,.6)'; g.lineWidth = 1.5; g.stroke() }
    isi(g, '#c8a24a', 0, 4, w, 4); isi(g, '#c8a24a', 0, h - 9, w, 4)
  },
  pita: (g, w, h) => { isi(g, '#c49a3c', 0, 0, w, h); isi(g, '#0f5b43', 0, 9, w, h - 18); const n = 16, s = w / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * s; bintang(g, x, h / 2, 17, '#e2c67e', 3); bunga(g, x, h / 2, 9, 6, '#f2dfae', '#c49a3c'); g.strokeStyle = '#e2c67e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 17, h / 2); g.lineTo(x + s - 17, h / 2); g.stroke() } isi(g, '#eed9a2', 0, 2, w, 2); isi(g, '#7d5f20', 0, h - 4, w, 3) },
  // dua deret relung sarang tawon
  fris: (g, w, h) => { isi(g, '#f3efe6', 0, 0, w, h); const t = (h - 20) / 2; for (const r of [0, 1]) for (let i = -1; i <= 4; i++) { const s = w / 4, x = (i + (r ? 0 : 0.5)) * s, y = 12 + r * t; g.fillStyle = r ? '#a79d88' : '#c2b9a5'; g.beginPath(); g.moveTo(x - s * 0.4 + s / 2, y + t); g.lineTo(x - s * 0.4 + s / 2, y + t * 0.5); g.quadraticCurveTo(x + s / 2 - s * 0.3, y + t * 0.16, x + s / 2, y + 3); g.quadraticCurveTo(x + s / 2 + s * 0.3, y + t * 0.16, x + s * 0.4 + s / 2, y + t * 0.5); g.lineTo(x + s * 0.4 + s / 2, y + t); g.closePath(); g.fill() } isi(g, '#c8a24a', 0, 0, w, 7); isi(g, '#ffffff', 0, h - 9, w, 9) },
  granit: (g, w, h) => { isi(g, '#17181b', 0, 0, w, h); for (let i = 0; i < 200; i++) isi(g, `rgba(200,200,210,${0.05 + 0.12 * acak(i)})`, acak(i * 1.7) * w, acak(i * 2.3) * h, 2, 2) },
  zamrud: (g, w, h) => { isi(g, '#0f5b43', 0, 0, w, h); isi(g, '#c8a24a', 0, 0, w, 4); isi(g, '#c8a24a', 0, h - 4, w, 4) },
  emas: (g, w, h) => isi(g, '#c8a24a', 0, 0, w, h), putih: (g, w, h) => isi(g, '#f5f2ec', 0, 0, w, h), /** marmer cokelat tua, sama dengan kaki tiang Mas'a */
  cokelat: (g, w, h) => { isi(g, '#3a1f17', 0, 0, w, h); for (let i = 0; i < 40; i++) isi(g, `rgba(150,104,84,${0.12 + 0.2 * acak(i)})`, acak(i * 1.7) * w, acak(i * 2.3) * h, 26 * acak(i * 3.1), 1.5) },
}
export function serambiGerbangTexture() {
  return canvasTexture(1024, 1024, (g) => { isi(g, '#f1eee8', 0, 0, 1024, 1024); for (const k of Object.keys(PETAK_SG) as (keyof typeof PETAK_SG)[]) { const [x, y, w, h] = PETAK_SG[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); LUKIS[k](g, w, h); g.restore() } })
}

import { canvasTexture } from '../textures'
import { PETAK_LA } from './lantaiAtasGeo'
import { LUKIS, acak, isi, kerawang, marmer, type G } from './serambiGerbangTex'

/** Gambar deret relung di atas teras menurut gambar F11 (docs/RISET-FASAD.md), dilukis sendiri: relung lancip berkerawang krem, jendela kisi di atas panel cokelat, pilaster putih, dan marmer biru. Tanpa tulisan */
const KREM = '#e7dcc1'
/** garis lengkung lancip di dalam kotak; kakinya di `kaki` bagian dari tinggi */
function lancip(g: G, x: number, y: number, w: number, h: number, kaki = 0.52) { const a = y + h * kaki; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, a); g.bezierCurveTo(x, a - (a - y) * 0.55, x + w * 0.27, y + (a - y) * 0.16, x + w / 2, y); g.bezierCurveTo(x + w * 0.73, y + (a - y) * 0.16, x + w, a - (a - y) * 0.55, x + w, a); g.lineTo(x + w, y + h); g.closePath() }
/** lempeng marmer biru kelabu berurat; dipakai juga puncak gerbang (puncakGerbangTex.ts) */
export function marmerBiru(g: G, w: number, h: number) {
  const nx = 8, ny = 4, a = w / nx, b = h / ny
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const s = i * 7 + j * 13 + 1, t = acak(s); g.save(); g.beginPath(); g.rect(i * a, j * b, a, b); g.clip(); isi(g, `hsl(215, ${9 + 7 * t}%, ${50 + 16 * acak(s * 3)}%)`, i * a, j * b, a, b)
    for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? 'rgba(236,240,246,.5)' : 'rgba(52,62,84,.42)'; g.lineWidth = 1 + 4 * acak(s + k); const y = acak(s * 2 + k * 5) * b * 1.6 - b * 0.3, d = (t > 0.5 ? 1 : -1) * b * 0.9; g.beginPath(); g.moveTo(i * a, j * b + y); g.bezierCurveTo(i * a + a * 0.3, j * b + y + d * 0.5, i * a + a * 0.6, j * b + y - d * 0.1, i * a + a, j * b + y + d); g.stroke() }
    g.restore(); g.strokeStyle = 'rgba(70,78,96,.55)'; g.lineWidth = 1.5; g.strokeRect(i * a, j * b, a, b)
  }
}
const gambar: Record<keyof typeof PETAK_LA, (g: G, w: number, h: number) => void> = {
  relung: (g, w, h) => {
    isi(g, KREM, 0, 0, w, h); g.strokeStyle = '#b9aa87'; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18)
    // sudut di atas lengkung: kerawang halus
    g.save(); g.beginPath(); g.rect(16, 16, w - 32, h - 32); g.clip(); kerawang(g, 16, 16, w - 32, h - 32, 42, '#cdbf9c', 3); g.restore()
    lancip(g, 22, 24, w - 44, h - 30); g.fillStyle = '#f6efdf'; g.fill(); g.strokeStyle = '#a8986f'; g.lineWidth = 3; g.stroke()
    lancip(g, 46, 58, w - 92, h - 64); g.fillStyle = '#d6c8a5'; g.fill(); g.strokeStyle = '#8f7f58'; g.lineWidth = 4; g.stroke()
    g.save(); lancip(g, 52, 66, w - 104, h - 72); g.clip(); kerawang(g, 40, 40, w - 80, h - 50, 50, '#f4ecd6', 5); kerawang(g, 15, 15, w - 30, h, 50, 'rgba(150,132,92,.35)', 2); g.restore()
    isi(g, '#f6efdf', 16, h - 26, w - 32, 12); isi(g, '#b9aa87', 16, h - 14, w - 32, 4)
  },
  jendela: (g, w, h) => {
    isi(g, '#efe9dc', 0, 0, w, h); isi(g, '#c9bfa8', 12, 12, w - 24, h - 12)
    // jendela kisi gelap berbingkai putih kehijauan
    const a = h * 0.6; isi(g, '#1a2321', 20, 20, w - 40, a - 24); g.save(); g.beginPath(); g.rect(20, 20, w - 40, a - 24); g.clip(); kerawang(g, 20, 20, w - 40, a - 24, 38, '#8d8b5e', 3.5); g.restore()
    g.strokeStyle = '#dfe5d4'; g.lineWidth = 7; g.strokeRect(22, 22, w - 44, a - 28); for (const k of [1, 2, 3]) isi(g, '#dfe5d4', 20 + ((w - 40) * k) / 4 - 3, 20, 6, a - 24); isi(g, '#dfe5d4', 20, a * 0.5, w - 40, 6)
    // panel kayu cokelat jingga
    isi(g, '#b2703f', 16, a, w - 32, h - a); for (let i = 0; i < 60; i++) isi(g, `rgba(92,50,24,${0.05 + 0.1 * acak(i)})`, 16, a + acak(i * 1.9) * (h - a), w - 32, 1.5)
    for (const k of [0, 1, 2]) { const x = 30 + (k * (w - 60)) / 3, b = (w - 60) / 3 - 12; g.strokeStyle = '#7d4a26'; g.lineWidth = 4; g.strokeRect(x + 6, a + 18, b, h - a - 36); g.strokeStyle = '#d59a66'; g.lineWidth = 2; g.strokeRect(x + 11, a + 23, b - 10, h - a - 46) }
  },
  pilar: (g, w, h) => { marmer(g, 0, 0, w, h, 83); g.strokeStyle = '#b9b3a6'; g.lineWidth = 4; g.strokeRect(16, 20, w - 32, h - 40); g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.strokeRect(21, 25, w - 42, h - 50); isi(g, 'rgba(120,114,102,.4)', 0, 0, 2, h); isi(g, 'rgba(120,114,102,.4)', w - 2, 0, 2, h) },
  polos: (g, w, h) => marmer(g, 0, 0, w, h, 97),
  biru: marmerBiru,

  gigi: (g, w, h) => { isi(g, KREM, 0, 0, w, h); isi(g, '#f8f2e3', 0, 0, w, 14); isi(g, '#b9aa87', 0, 14, w, 4); const n = 16, s = w / n; for (let i = 0; i < n; i++) { g.save(); g.translate(i * s, 0); lancip(g, 5, 26, s - 10, h - 42, 0.45); g.fillStyle = '#b8a67c'; g.fill(); lancip(g, 9, 34, s - 18, h - 50, 0.45); g.fillStyle = '#8f7f58'; g.fill(); g.restore() } isi(g, '#f8f2e3', 0, h - 14, w, 10) },
  celah: (g, w, h) => { isi(g, '#8f9db6', 0, 0, w, h); isi(g, '#eef0f2', 0, 0, w, 12); const n = 14, s = w / n; for (let i = 0; i < n; i++) { lancip(g, i * s + 4, 18, s - 8, h - 24, 0.5); g.fillStyle = '#6f7fa0'; g.fill(); g.strokeStyle = '#e6eaf0'; g.lineWidth = 3; g.stroke() } isi(g, '#dfe3ea', 0, h - 7, w, 7) },
  pita: LUKIS.pita, fris: LUKIS.fris, granit: LUKIS.granit, putih: LUKIS.putih,
  krem: (g, w, h) => isi(g, '#efe6d0', 0, 0, w, h),
}
export const lantaiAtasTexture = () => canvasTexture(1024, 1024, (g) => { isi(g, KREM, 0, 0, 1024, 1024); for (const k of Object.keys(PETAK_LA) as (keyof typeof PETAK_LA)[]) { const [x, y, w, h] = PETAK_LA[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); gambar[k](g, w, h); g.restore() } })

import { FLOOR_MOTIFS } from './madinah/pelataran'
import * as THREE from 'three'
import { fitCanvas, texAniso } from './hemat'
import { SAF_GAP, SLOT_GAP } from '../config/haramPrayer'

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(fitCanvas(c))
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = texAniso()
  return t
}
function grain(g: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const d = g.getImageData(0, 0, w, h), p = d.data
  for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - 0.5) * amount; p[i] += n; p[i + 1] += n; p[i + 2] += n }
  g.putImageData(d, 0, 0)
}
export const AR = "'Amiri','Traditional Arabic','Scheherazade New',serif"

/** kain kiswah: hitam dengan sabuk kaligrafi emas (hizam) */
export function kiswahTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(255,255,255,.035)'
    for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() }
    g.textAlign = 'center'
    g.fillStyle = 'rgba(255,255,255,.035)'; g.font = `700 70px ${AR}`
    for (let y = 520; y < 960; y += 110) for (let x = 100; x < w; x += 250) g.fillText('الله', x + ((y / 110) % 2 ? 110 : 0), y)
    g.fillStyle = '#d4af37'; g.fillRect(0, 228, w, 9); g.fillRect(0, 392, w, 9)
    g.font = `700 92px ${AR}`
    g.fillText('لَا إِلٰهَ إِلَّا اللهُ مُحَمَّدٌ رَسُولُ اللهِ', w / 2, 345, w - 60)
    g.strokeStyle = '#d4af37'; g.lineWidth = 5; g.font = `700 44px ${AR}`
    for (let i = 0; i < 4; i++) {
      const x = 50 + i * 240
      g.strokeRect(x, 436, 200, 78)
      g.fillText('يَا حَيُّ يَا قَيُّومُ', x + 100, 490, 180)
    }
    g.fillStyle = '#cfc6b0'; g.fillRect(0, h - 26, w, 26)
  })
}

export function doorTexture() {
  return canvasTexture(256, 512, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, w, h)
    l.addColorStop(0, '#f8e089'); l.addColorStop(0.5, '#c9981f'); l.addColorStop(1, '#f1d576')
    g.fillStyle = l; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#7a5a10'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16)
    g.lineWidth = 3; g.strokeRect(28, 28, w - 56, h - 56)
    g.beginPath(); g.moveTo(w / 2, 28); g.lineTo(w / 2, h - 28); g.stroke()
    g.fillStyle = '#7a5a10'; g.font = `700 38px ${AR}`; g.textAlign = 'center'
    for (let y = 100; y < h - 40; y += 76) g.fillText('اللهُ جَلَّ جَلَالُهُ', w / 2, y, 180)
  })
}

/** ubin marmer; satu ubin = satu pengulangan */
export function marbleTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#f3efe6'; g.fillRect(0, 0, w, h)
    grain(g, w, h, 8)
    g.strokeStyle = 'rgba(150,138,115,.25)'; g.lineWidth = 1.2
    for (let i = 0; i < 7; i++) {
      g.beginPath(); g.moveTo(Math.random() * w, 0)
      g.bezierCurveTo(Math.random() * w, h * 0.3, Math.random() * w, h * 0.6, Math.random() * w, h); g.stroke()
    }
    g.strokeStyle = 'rgba(130,115,85,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h)
  }, true)
}

/** lantai mataf: putih dengan lingkar-lingkar konsentris */
export function matafTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const r = g.createRadialGradient(512, 512, 30, 512, 512, 512)
    r.addColorStop(0, '#f3efe5'); r.addColorStop(0.7, '#ebe4d5'); r.addColorStop(1, '#dbd0b8')
    g.fillStyle = r; g.fillRect(0, 0, w, h)
    grain(g, w, h, 7)
    g.strokeStyle = 'rgba(160,140,100,.45)'; g.lineWidth = 3
    for (let k = 1; k < 9; k++) { g.beginPath(); g.arc(512, 512, k * 56, 0, 7); g.stroke() }
    g.strokeStyle = '#cdb26a'; g.lineWidth = 12; g.beginPath(); g.arc(512, 512, 504, 0, 7); g.stroke()
  })
}

/** panel lengkung serambi dengan bukaan tembus pandang (alpha); satu lengkung = satu pengulangan */
export function archCutTexture() {
  return canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#efe9db'; g.fillRect(0, 0, w, h)
    grain(g, w, h, 8)
    g.fillStyle = '#cdb26a'; g.fillRect(0, 0, w, 8)
    g.fillStyle = 'rgba(120,105,80,.25)'; g.fillRect(0, 44, w, 3)
    const path = () => { g.beginPath(); g.moveTo(14, h); g.lineTo(14, 122); g.ellipse(64, 122, 50, 58, 0, Math.PI, 0); g.lineTo(114, h); g.closePath() }
    // batu lengkung berselang warna di sekeliling bukaan
    for (let k = 0; k < 11; k++) { g.fillStyle = k % 2 ? '#b9b3a6' : '#f4f0e6'; g.beginPath(); g.moveTo(64, 122); g.ellipse(64, 122, 60, 68, 0, Math.PI + (k * Math.PI) / 11, Math.PI + ((k + 1) * Math.PI) / 11); g.closePath(); g.fill() }
    g.globalCompositeOperation = 'destination-out'; path(); g.fill()
    g.globalCompositeOperation = 'source-over'
  }, true)
}

/** deret lengkung serambi bergaya balok: dinding putih, pita emas, bukaan bercahaya hangat dengan lentera; satu lengkung = satu pengulangan */
export function arcadeTexture() {
  return canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = '#f8f5ee'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#D4A646'; g.fillRect(0, 0, w, 12)
    g.fillStyle = '#F3D48A'; g.fillRect(0, 58, w, 6)
    const l = g.createLinearGradient(0, 100, 0, h)
    l.addColorStop(0, '#ffe2a0'); l.addColorStop(0.55, '#f0b95c'); l.addColorStop(1, '#a9773a')
    g.fillStyle = l; g.beginPath(); g.moveTo(22, h); g.lineTo(22, 146); g.arc(64, 146, 42, Math.PI, 0); g.lineTo(106, h); g.fill()
    g.strokeStyle = '#D4A646'; g.lineWidth = 7; g.stroke()
    // lentera gantung
    g.fillStyle = '#8a6a1c'; g.fillRect(63, 104, 2, 30)
    g.fillStyle = '#fff6d8'; g.fillRect(56, 134, 16, 20)
    g.strokeStyle = '#b8902a'; g.lineWidth = 3; g.strokeRect(56, 134, 16, 20)
  }, true)
}

/**
 * fasad bertingkat yang menghadap Mataf: batu abu-abu muda dengan lengkung runcing besar berongga gelap, pagar di tiap bukaan,
 * medali bundar di antara lengkung, dan deret jendela kecil krem-cokelat di tingkat atas. Satu pengulangan = satu bentang lengkung.
 * Mengikuti rujukan visual bangunan; susunannya pendekatan bergaya balok, bukan salinan ornamen asli.
 */
export function haramInnerTexture() {
  return canvasTexture(256, 320, (g, w, h) => {
    g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, w, h)
    // sambungan balok batu
    g.strokeStyle = 'rgba(70,74,82,.22)'; g.lineWidth = 1
    for (let y = 0; y < h; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 20) % 2 ? 32 : 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 20); g.stroke() } }
    // tingkat atas: lis krem dan deret jendela kecil
    g.fillStyle = '#efe6c8'; g.fillRect(0, 0, w, 14)
    g.fillStyle = '#e6d9b4'; g.fillRect(0, 14, w, 62)
    for (let k = 0; k < 4; k++) {
      const x = 12 + k * 64
      g.fillStyle = '#b9762c'; g.fillRect(x, 44, 40, 26)
      g.fillStyle = '#2c2218'; g.fillRect(x + 6, 48, 28, 16)
      g.fillStyle = '#efe6c8'; g.beginPath(); g.moveTo(x, 44); g.quadraticCurveTo(x + 20, 18, x + 40, 44); g.fill()
      g.fillStyle = '#c9a45a'; g.beginPath(); g.moveTo(x + 8, 44); g.quadraticCurveTo(x + 20, 28, x + 32, 44); g.fill()
    }
    g.fillStyle = '#efe6c8'; g.fillRect(0, 76, w, 10)
    g.fillStyle = '#8f98a8'; g.fillRect(0, 86, w, 4)
    // lengkung runcing besar: rongga gelap dengan bingkai batu
    const arch = (inset: number) => { g.beginPath(); g.moveTo(30 + inset, h); g.lineTo(30 + inset, 190); g.quadraticCurveTo(34 + inset, 128 + inset, w / 2, 106 + inset); g.quadraticCurveTo(w - 34 - inset, 128 + inset, w - 30 - inset, 190); g.lineTo(w - 30 - inset, h); g.closePath() }
    g.fillStyle = '#c4c0b8'; arch(0); g.fill()
    g.fillStyle = '#17191d'; arch(10); g.fill()
    // lantai-lantai di balik lengkung dan pagar
    g.fillStyle = '#3a3d44'; g.fillRect(40, 214, w - 80, 6)
    g.fillStyle = '#d9d6cf'; g.fillRect(40, 220, w - 80, 22)
    g.strokeStyle = '#8f98a8'; g.lineWidth = 2; g.strokeRect(46, 224, w - 92, 14)
    g.fillStyle = '#c4c0b8'; g.fillRect(40, 300, w - 80, 20)
    // medali di antara lengkung (di sambungan pengulangan)
    for (const x of [0, w]) { g.fillStyle = '#2f7d4f'; g.beginPath(); g.arc(x, 128, 12, 0, 7); g.fill(); g.strokeStyle = '#d2b46a'; g.lineWidth = 3; g.stroke() }
  }, true)
}

/** papan nama: baris pertama latin, baris kedua (opsional) Arab */
export function signTexture(lines: string[], color = '#0A3A33', fg = '#FAFCFB') {
  const h = lines.length > 1 ? 224 : 128
  return canvasTexture(512, h, (g, w) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#D4A646'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10)
    g.textAlign = 'center'; g.textBaseline = 'middle'
    lines.forEach((t, i) => {
      g.fillStyle = i ? '#F3D48A' : fg
      g.font = i ? `700 76px ${AR}` : "800 70px 'Plus Jakarta Sans','Segoe UI',sans-serif"
      g.fillText(t, w / 2, (h * (i + 0.5)) / lines.length + (lines.length > 1 ? (i ? -8 : 8) : 4), w - 50)
    })
  })
}

/**
 * Papan petunjuk tiga bahasa (docs/SPESIFIKASI.md): Arab di atas, lalu Inggris dan Indonesia, dengan panah arah yang digambar (bukan huruf).
 * Perbandingan sisi 768 × 200 mengikuti rangka papan gantung interior (3,44 × 0,9 m).
 */
export function triTexture(t: { ar: string; en: string; id: string; arrow?: 'lurus' | 'kiri' | 'kanan' }) {
  return canvasTexture(768, 200, (g, w, h) => {
    g.fillStyle = '#0A3A33'; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#D4A646'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6)
    const box = t.arrow ? 150 : 0, right = t.arrow === 'kanan', x0 = right ? 0 : box, cx = x0 + (w - box) / 2, max = w - box - 44
    if (t.arrow) {
      // panah putih dalam kotak emas: digambar menghadap atas, lalu diputar
      const ax = right ? w - box / 2 : box / 2
      g.save(); g.translate(ax, h / 2); g.rotate(t.arrow === 'kiri' ? -Math.PI / 2 : t.arrow === 'kanan' ? Math.PI / 2 : 0)
      g.fillStyle = '#D4A646'; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill()
      g.fillStyle = '#0A3A33'; g.beginPath(); g.moveTo(0, -42); g.lineTo(34, -2); g.lineTo(13, -2); g.lineTo(13, 40); g.lineTo(-13, 40); g.lineTo(-13, -2); g.lineTo(-34, -2); g.closePath(); g.fill()
      g.restore()
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#F3D48A'; g.font = `700 58px ${AR}`; g.fillText(t.ar, cx, 46, max)
    g.fillStyle = '#FAFCFB'; g.font = "800 40px 'Plus Jakarta Sans','Segoe UI',sans-serif"; g.fillText(t.en, cx, 108, max)
    g.fillStyle = '#DDEBE5'; g.font = "700 38px 'Plus Jakarta Sans','Segoe UI',sans-serif"; g.fillText(t.id, cx, 158, max)
  })
}

let _papanPolos: THREE.CanvasTexture | null = null
/** punggung papan gantung: hijau berbingkai emas dengan tiga bintang, tanpa tulisan; satu gambar untuk semua papan */
export const papanPolosTexture = () => (_papanPolos ??= canvasTexture(384, 100, (g, w, h) => {
  g.fillStyle = '#0A3A33'; g.fillRect(0, 0, w, h); g.strokeStyle = '#D4A646'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); g.lineWidth = 1.5; g.strokeRect(10, 10, w - 20, h - 20)
  for (const [x, r] of [[w / 2, 27], [w / 2 - 84, 18], [w / 2 + 84, 18]]) { g.lineWidth = 2.5; for (const p of [0, Math.PI / 4]) { g.beginPath(); for (let i = 0; i < 4; i++) g.lineTo(x + r * Math.cos(p + (i * Math.PI) / 2), h / 2 + r * Math.sin(p + (i * Math.PI) / 2)); g.closePath(); g.stroke() } }
}))
/** papan arah: tiap baris berisi tujuan (kiri) dan kata arahnya (kanan, warna emas) */
export function boardTexture(rows: [string, string][]) {
  return canvasTexture(512, 300, (g, w, h) => {
    g.fillStyle = '#0A3A33'; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#D4A646'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8)
    g.textBaseline = 'middle'
    const step = (h - 24) / Math.max(1, rows.length), size = Math.min(40, step * 0.7)
    g.font = `800 ${size}px 'Plus Jakarta Sans','Segoe UI',sans-serif`
    rows.forEach(([label, turn], i) => {
      const y = 12 + step * (i + 0.5)
      g.textAlign = 'left'; g.fillStyle = '#FAFCFB'; g.fillText(label, 26, y, w * 0.58)
      g.textAlign = 'right'; g.fillStyle = '#F3D48A'; g.fillText(turn, w - 26, y, w * 0.34)
    })
  })
}

// ---------- Madinah ----------
/**
 * lantai granit pelataran Masjid Nabawi: satu ubin = 3 × 3 petak payung (78 × 78 m). Petaknya berganti menurut FLOOR_MOTIFS: ketupat merah putus-putus dengan bujur sangkar
 * hitam, granit polos berbingkai, segi enam biru dan merah muda, silang merah. Digambar sendiri; susunannya dilihat dari gambar kiriman pemilik proyek
 */
export function plazaTexture() {
  return canvasTexture(1536, 1536, (g, w) => {
    const P = w / 3, m = w / 78, box = (x: number, y: number, s: number, lw: number, c: string) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(x - s / 2, y - s / 2, s, s) }
    g.fillStyle = '#9aa2a6'; g.fillRect(0, 0, w, w)
    // lempeng granit 1,3 m yang ronanya berbeda tipis
    for (let r = 0; r < 60; r++) for (let c = 0; c < 60; c++) { const t = Math.random(); g.fillStyle = `rgba(${t < 0.5 ? '40,54,66' : '214,224,232'},${(Math.abs(t - 0.5) * 0.16).toFixed(3)})`; g.fillRect((c * w) / 60, (r * w) / 60, w / 60, w / 60) }
    g.strokeStyle = 'rgba(48,60,70,.22)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= 60; k++) { const q = (k * w) / 60; g.moveTo(q, 0); g.lineTo(q, w); g.moveTo(0, q); g.lineTo(w, q) } g.stroke()
    const RED = '#b5474c', BLACK = '#20262c', PINK = '#cf9a98'
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const cx = (i + 0.5) * P, cy = (j + 0.5) * P, k = FLOOR_MOTIFS[j][i]
      box(cx, cy, 21.5 * m, 0.42 * m, BLACK); box(cx, cy, 20.2 * m, 0.2 * m, BLACK)
      if (k === 'K' || k === 'S') {
        g.save(); g.translate(cx, cy); g.setLineDash([0.95 * m, 0.55 * m]); g.strokeStyle = RED; g.lineWidth = 0.75 * m
        if (k === 'K') { g.beginPath(); g.moveTo(0, -8.2 * m); g.lineTo(8.2 * m, 0); g.lineTo(0, 8.2 * m); g.lineTo(-8.2 * m, 0); g.closePath(); g.stroke(); for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { g.save(); g.translate(a * 7.4 * m, b * 7.4 * m); g.rotate(Math.PI / 4); g.strokeRect(-1.3 * m, -1.3 * m, 2.6 * m, 2.6 * m); g.restore() } g.setLineDash([1.5 * m, 0.5 * m]); box(0, 0, 4 * m, 0.95 * m, BLACK) }
        else { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(-8 * m, s * 8 * m); g.lineTo(8 * m, -s * 8 * m) } g.moveTo(0, -5.4 * m); g.lineTo(5.4 * m, 0); g.lineTo(0, 5.4 * m); g.lineTo(-5.4 * m, 0); g.closePath(); g.stroke() }
        g.restore()
      } else if (k === 'H') {
        // segi enam: tiap yang keempat merah muda
        g.save(); g.beginPath(); g.rect(cx - 9.6 * m, cy - 9.6 * m, 19.2 * m, 19.2 * m); g.clip(); const R = 0.95 * m, dx = R * Math.sqrt(3)
        for (let b = -8; b <= 8; b++) for (let a = -7; a <= 7; a++) { const x = cx + a * dx + (b & 1 ? dx / 2 : 0), y = cy + b * R * 1.5; g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(x + Math.sin((q * Math.PI) / 3) * R * 0.92, y + Math.cos((q * Math.PI) / 3) * R * 0.92); g.closePath(); g.fillStyle = b % 2 === 0 && a % 2 === 0 ? PINK : (a + b) % 2 ? '#7387a3' : '#93a3b8'; g.fill() }
        g.restore()
      } else box(cx, cy, 14 * m, 0.24 * m, BLACK)
    }
  }, true)
}
/** atap marmer putih perluasan Nabawi: garis kembar abu-abu tiap 6 m dan belah ketupat di persilangannya; satu ubin = 12 m, garisnya di kisi tiang */
export function roofGridTexture() {
  return canvasTexture(512, 512, (g, w) => {
    const P = w / 2; g.fillStyle = '#eef2f5'; g.fillRect(0, 0, w, w)
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = `rgba(150,172,190,${(Math.random() * 0.1).toFixed(3)})`; g.fillRect(c * 64, r * 64, 64, 64) }
    g.strokeStyle = 'rgba(150,165,180,.3)'; g.lineWidth = 1.5; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, w); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke() }
    g.strokeStyle = '#9aa9b5'; g.lineWidth = 4
    for (let k = 0; k <= 2; k++) for (const o of [-12, 12]) { g.beginPath(); g.moveTo(k * P + o, 0); g.lineTo(k * P + o, w); g.moveTo(0, k * P + o); g.lineTo(w, k * P + o); g.stroke() }
    for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) { g.save(); g.translate(a * P, b * P); g.rotate(Math.PI / 4); g.fillStyle = '#eef2f5'; g.fillRect(-19, -19, 38, 38); g.strokeStyle = '#7f909e'; g.lineWidth = 4; g.strokeRect(-19, -19, 38, 38); g.fillStyle = '#8c9caa'; g.fillRect(-8, -8, 16, 16); g.restore() }
  }, true)
}
/** lempeng marmer berselang rona untuk jalur tepi atap (kebiruan) dan atap bangunan lama (putih); satu ubin = 6 m */
export function roofSlabTexture(rgb: [number, number, number], amount: number) {
  return canvasTexture(256, 256, (g, w, h) => {
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const d = (Math.random() - 0.5) * amount; g.fillStyle = `rgb(${rgb.map((v) => Math.round(v + d)).join(',')})`; g.fillRect((c * w) / 6, (r * h) / 6, w / 6 + 1, h / 6 + 1) }
    g.strokeStyle = 'rgba(110,124,138,.3)'; g.lineWidth = 1.3; g.beginPath(); for (let k = 0; k <= 6; k++) { const q = (k * w) / 6; g.moveTo(q, 0); g.lineTo(q, h); g.moveTo(0, q); g.lineTo(w, q) } g.stroke()
  }, true)
}
/** marmer putih di sekeliling masjid: lempeng 1,5 m bernat tipis; satu ubin = 6 m */
export function marbleGridTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = 238 + Math.round(Math.random() * 9); g.fillStyle = `rgb(${v},${v},${v - 1})`; g.fillRect(c * 64, r * 64, 64, 64) }
    grain(g, w, h, 5); g.strokeStyle = 'rgba(120,130,140,.35)'; g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k <= 4; k++) { g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64) } g.stroke()
  }, true)
}
/** fasad gedung: satu ubin = 4x4 jendela (16 m x 14 m) */
export function facadeTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h)
    grain(g, w, h, 10)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = c * 64 + 14, y = r * 64 + 12, l = g.createLinearGradient(x, y, x + 36, y + 40)
      l.addColorStop(0, '#b9d6ea'); l.addColorStop(0.5, '#7fa6c4'); l.addColorStop(1, '#5a7f9e')
      g.fillStyle = l; g.fillRect(x, y, 36, 40)
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + 40, 36, 4)
    }
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let r = 0; r < 4; r++) g.fillRect(0, r * 64 + 60, w, 3)
  }, true)
}
/** lampu jendela malam hari, sebagian menyala */
export function facadeLights() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = Math.random() < 0.62 ? '#ffdf9a' : '#15130d'; g.fillRect(c * 64 + 14, r * 64 + 12, 36, 40) }
  }, true)
}
/** aspal dengan garis tengah putus-putus; satu ubin = 20 m searah jalan */
export function roadTexture() {
  return canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#3b3e45'; g.fillRect(0, 0, w, h)
    grain(g, w, h, 20)
    g.fillStyle = '#e9e6da'; g.fillRect(0, 6, w, 3); g.fillRect(0, h - 9, w, 3)
    g.fillStyle = '#f1d04a'; g.fillRect(40, h / 2 - 3, 120, 6)
  }, true)
}
export function zebraTexture() {
  return canvasTexture(32, 64, (g, w, h) => {
    g.fillStyle = '#3b3e45'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#f1efe6'; g.fillRect(0, 0, w, h / 2)
  }, true)
}
/** karpet shalat selebar `width` × `depth` meter: satu ulangan = petak satu orang, dengan relung polos dan garis saf di sisi kiblat (v = 0) */
export function carpetTexture(base: string, line: string, width: number, depth: number) {
  const t = canvasTexture(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h)
    grain(g, w, h, 12)
    g.strokeStyle = g.fillStyle = line; g.fillRect(0, h - 9, w, 9)
    g.lineWidth = 3
    g.beginPath(); g.moveTo(18, 18); g.lineTo(18, 170); g.quadraticCurveTo(22, 212, 64, 234); g.quadraticCurveTo(106, 212, 110, 170); g.lineTo(110, 18); g.closePath(); g.stroke()
  }, true)
  t.repeat.set(width / SLOT_GAP, depth / SAF_GAP)
  return t
}

/** karpet bagian Utsmani dan Raudhah: hijau kelabu berbintik sulur rapat, dengan jalur saf gelap bermotif tiap 1,3 m; `dasar` membedakan Raudhah (lebih muda). Motifnya buatan sendiri, mengikuti kesan gambar acuan pemilik proyek */
export function raudhahCarpetTexture(width: number, depth: number, dasar = '#2b5843', titik = 1024) {
  const t = canvasTexture(titik, titik, (g, w0, h0) => {
    // digambar dalam satuan 1024 lalu disesuaikan dengan ukuran kanvasnya; satu petak = 2,6 m
    const w = 1024, h = 1024; g.scale(w0 / w, h0 / h)
    const bulat = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
    const daun = (x: number, y: number, a: number, l: number, b: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -b, l, 0); g.quadraticCurveTo(l * 0.45, b, 0, 0); g.fill(); g.restore() }
    const bunga = (x: number, y: number, r: number, n: number, c: string, inti: string) => { for (let k = 0; k < n; k++) daun(x, y, (k * Math.PI * 2) / n + 0.3, r, r * 0.42, c); bulat(x, y, r * 0.26, inti) }
    const ikal = (x: number, y: number, r: number, a: number, s: number, c: string) => { g.strokeStyle = c; g.lineWidth = 1.7; g.beginPath(); for (let k = 0; k <= 18; k++) { const q = r * (1 - k / 22), f = a + s * k * 0.42; if (k) g.lineTo(x + q * Math.cos(f), y + q * Math.sin(f)); else g.moveTo(x + q * Math.cos(f), y + q * Math.sin(f)) } g.stroke() }
    g.fillStyle = dasar; g.fillRect(0, 0, w, h)
    // sulur halus: mawar kecil, empat ikal dan daun di antaranya, berulang tiap 64 titik (16 cm) sehingga menyambung di tepi petak
    const muda = 'rgba(166,180,152,0.6)', sedang = 'rgba(128,146,120,0.55)', tua = 'rgba(22,34,32,0.6)', hangat = 'rgba(150,112,88,0.55)'
    for (let j = -1; j <= 16; j++) for (let i = -1; i <= 16; i++) {
      const x = i * 64 + (((j % 2) + 2) % 2) * 32, y = j * 64 + 32
      for (let k = 0; k < 8; k++) daun(x, y, k * 0.7854, 15, 3, tua)
      bunga(x, y, 11, 6, muda, (i + j) % 2 ? hangat : tua)
      for (const s of [-1, 1]) for (const v of [-1, 1]) { ikal(x + s * 20, y + v * 13, 7.5, s > 0 ? 2.6 : 0.5, s * v, v > 0 ? muda : sedang); daun(x + s * 27, y + v * 17, s > 0 ? v * 0.5 : Math.PI - v * 0.5, 8, 2.6, sedang); daun(x + s * 13, y + v * 20, v * 1.57 + s * 0.4, 9, 2.6, muda); bulat(x + s * 20, y + v * 13, 1.7, muda) }
      bunga(x + 32, y, 5.5, 5, sedang, tua); bulat(x, y + 27, 2.4, hangat); bulat(x, y - 27, 1.8, muda)
    }
    grain(g, w, h, 16)
    for (const y0 of [0, h / 2]) {
      // jalur saf: pita gelap diapit garis terang dan deret kuncup, berisi mawar, belah ketupat dan sulur yang menyambungnya
      g.fillStyle = '#1e2a2b'; g.fillRect(0, y0, w, 104); g.fillStyle = '#8b9a80'; for (const [y, b] of [[4, 3], [22, 2], [80, 2], [97, 3]]) g.fillRect(0, y0 + y, w, b)
      for (let x = 8; x < w; x += 16) { daun(x - 5, y0 + 14, 0, 10, 2.6, '#6f8571'); daun(x - 5, y0 + 90, 0, 10, 2.6, '#6f8571') }
      for (let x = 32; x < w; x += 64) {
        bunga(x, y0 + 52, 19, 8, '#8f9f8a', '#1e2a2b'); bunga(x, y0 + 52, 11, 6, '#b3bda4', '#7a5244')
        for (const v of [-1, 1]) { ikal(x + 20, y0 + 52 + v * 13, 6, v > 0 ? 4 : 2.2, v, '#7d917c'); ikal(x - 20, y0 + 52 + v * 13, 6, v > 0 ? 5.4 : 0.9, -v, '#7d917c') }
        g.fillStyle = '#5f7a68'; g.beginPath(); g.moveTo(x + 32, y0 + 31); g.lineTo(x + 41, y0 + 52); g.lineTo(x + 32, y0 + 73); g.lineTo(x + 23, y0 + 52); g.fill(); bunga(x + 32, y0 + 52, 7, 4, '#a9b59b', '#7a5244')
      }
    }
  }, true)
  t.repeat.set(width / 2.6, depth / 2.6)
  return t
}

/** granit kelabu berbintik untuk dinding Masjid Quba, 1,6 m per ulangan, bernat tiap setengahnya */
export function graniteTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#9d9b95'; g.fillRect(0, 0, w, h)
    const c = ['#767470', '#b9b6ae', '#5e5d5b', '#cbc7be']
    for (let i = 0; i < 5200; i++) { g.fillStyle = c[i % 4]; const s = 0.8 + Math.random() * 1.5; g.fillRect(Math.random() * w, Math.random() * h, s, s) }
    g.fillStyle = '#6d6b67'; for (const y of [0, h / 2]) g.fillRect(0, y, w, 1.5); g.fillRect(0, 0, 1.5, h / 2); g.fillRect(w / 2, h / 2, 1.5, h / 2)
  }, true)
}

/** pemandangan dari jendela kamar ke arah Masjidil Haram (lukisan sederhana) */
export function haramViewTexture(night: boolean) {
  return canvasTexture(512, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.6)
    sky.addColorStop(0, night ? '#070c26' : '#7fb4e6'); sky.addColorStop(1, night ? '#1a2146' : '#dbe9f3')
    g.fillStyle = sky; g.fillRect(0, 0, w, h)
    g.fillStyle = night ? '#3b3a44' : '#e9e2d0'; g.fillRect(0, h * 0.55, w, h * 0.45)
    g.fillStyle = night ? '#55525c' : '#f6f2e8'; g.beginPath(); g.ellipse(w / 2, h * 0.8, 190, 46, 0, 0, 7); g.fill()
    g.fillStyle = night ? '#4a4852' : '#d8cfb8'; g.fillRect(0, h * 0.5, w, 14)
    for (const x of [40, 130, 380, 470]) { g.fillStyle = night ? '#6a6872' : '#f1ecdf'; g.fillRect(x, h * 0.2, 8, h * 0.34); g.fillStyle = '#D4A646'; g.fillRect(x - 2, h * 0.17, 12, 10) }
    g.fillStyle = '#0a0a0c'; g.fillRect(w / 2 - 22, h * 0.62, 44, 50)
    g.fillStyle = '#d4af37'; g.fillRect(w / 2 - 22, h * 0.67, 44, 5)
  })
}


// ---------- kain karakter ----------
let _towel: THREE.CanvasTexture | null = null, _fold: THREE.CanvasTexture | null = null
/** kain ihram: handuk putih dengan rusuk halus dan beberapa lipatan */
export function towelTexture() {
  return (_towel ??= canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(120,115,100,.10)'; g.fillRect(0, y, w, 1.5) }
    grain(g, w, h, 16)
    g.strokeStyle = 'rgba(110,105,92,.22)'; g.lineWidth = 3
    for (const x of [18, 52, 79, 108]) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.7, x + 3, h); g.stroke() }
  }, true))
}
/** kain busana: lipatan tegak halus; warnanya dari material */
export function foldTexture() {
  return (_fold ??= canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h)
    grain(g, w, h, 8)
    for (let i = 0; i < 9; i++) {
      const x = 6 + i * 14 + (i % 2) * 3
      const l = g.createLinearGradient(x - 5, 0, x + 5, 0)
      l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(0.5, 'rgba(0,0,0,.13)'); l.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = l; g.fillRect(x - 5, 0, 10, h)
    }
  }, true))
}

/**
 * Pola ubin ruang shalat Masjidil Haram: satu pengulangan = satu petak tiang (9 m), sudut gambar = letak tiang.
 * Ubin marmer putih 1,5 m, pita marmer abu-abu di sepanjang deret tiang, tapak gelap di kaki tiang, dan bintang segi delapan di tengah petak.
 * RANCANGAN PERMAINAN, bukan pola lantai yang sebenarnya.
 */
export function hallTileTexture() {
  const t = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#f4f0e7'; g.fillRect(0, 0, w, h)
    grain(g, w, h, 6)
    const m = w / 9
    // sambungan ubin 1,5 m
    g.strokeStyle = 'rgba(150,138,115,.38)'; g.lineWidth = 1.4
    for (let k = 1; k < 6; k++) { const p = k * 1.5 * m; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.moveTo(0, p); g.lineTo(w, p); g.stroke() }
    // pita abu-abu di sepanjang deret tiang (0,45 m di tiap sisi garis tiang) dengan garis tepi krem
    const b = 0.45 * m
    g.fillStyle = '#cfd3d8'
    g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h)
    g.strokeStyle = '#b9a777'; g.lineWidth = 2; g.strokeRect(b, b, w - 2 * b, h - 2 * b)
    // tapak gelap di kaki tiang (1,1 m dari sumbu tiang)
    const c = 1.1 * m
    g.fillStyle = '#9aa3ad'
    for (const [x, y] of [[0, 0], [w - c, 0], [0, h - c], [w - c, h - c]]) g.fillRect(x, y, c, c)
    // bintang segi delapan di tengah petak: dua bujur sangkar bertumpuk
    const r = 1.25 * m
    g.save(); g.translate(w / 2, h / 2)
    g.fillStyle = '#e3d9bf'; g.strokeStyle = '#b9a777'; g.lineWidth = 2.5
    for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); g.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44); g.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44); g.restore() }
    g.fillStyle = '#7f9a8c'; g.beginPath(); g.arc(0, 0, r * 0.3, 0, 7); g.fill(); g.stroke()
    g.restore()
  }, true)
  t.repeat.set(1 / 9, 1 / 9)
  return t
}

/**
 * Plafon berpanel ruang shalat: satu pengulangan = satu petak tiang (9 m). Balok di sepanjang deret tiang, bingkai bertingkat,
 * dan panel lampu di tengah. `glow = true` menghasilkan peta pendar: panel lampu terang, sisanya redup.
 * RANCANGAN PERMAINAN, bukan plafon yang sebenarnya.
 */
export function hallCeilingTexture(glow = false) {
  const t = canvasTexture(256, 256, (g, w, h) => {
    const m = w / 9, beam = 0.7 * m
    g.fillStyle = glow ? '#b4b4b4' : '#efe9da'; g.fillRect(0, 0, w, h)
    if (!glow) grain(g, w, h, 5)
    // balok di sepanjang deret tiang
    g.fillStyle = glow ? '#8f8f8f' : '#dfd4b9'
    g.fillRect(0, 0, w, beam); g.fillRect(0, h - beam, w, beam); g.fillRect(0, 0, beam, h); g.fillRect(w - beam, 0, beam, h)
    g.strokeStyle = glow ? '#a0a0a0' : '#cdb26a'; g.lineWidth = 2; g.strokeRect(beam, beam, w - 2 * beam, h - 2 * beam)
    // bingkai bertingkat (kesan panel yang masuk ke dalam)
    for (const [d, c] of [[1.5, glow ? '#a8a8a8' : '#e6dcc4'], [2.4, glow ? '#b0b0b0' : '#ece4d0']] as const) { g.fillStyle = c; g.fillRect(d * m, d * m, w - 2 * d * m, h - 2 * d * m); g.strokeStyle = glow ? '#989898' : 'rgba(150,130,90,.45)'; g.lineWidth = 1.2; g.strokeRect(d * m, d * m, w - 2 * d * m, h - 2 * d * m) }
    // panel lampu 2 m di tengah
    const p = 1 * m
    g.fillStyle = glow ? '#ffffff' : '#fff8e2'; g.fillRect(w / 2 - p, h / 2 - p, 2 * p, 2 * p)
    g.strokeStyle = glow ? '#d0d0d0' : '#cdb26a'; g.lineWidth = 2; g.strokeRect(w / 2 - p, h / 2 - p, 2 * p, 2 * p)
  }, true)
  t.repeat.set(1 / 9, 1 / 9)
  return t
}

/** tanah kawasan haji: aspal berbintik (Mina, Jamarat) atau pasir berkerikil (Arafah, Muzdalifah); diulang tiap 12 m pada bidang 4000 m */
export function groundTexture(asphalt: boolean): THREE.CanvasTexture {
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N
  const g = cv.getContext('2d')!, d = g.createImageData(N, N)
  let s = 11
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const wave = (x: number, y: number, k: number) => Math.sin((x * k * 6.283) / N + 2.1 * Math.sin((y * (k + 1) * 6.283) / N)) * Math.cos((y * k * 6.283) / N)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = 224 + (rnd() - 0.5) * (asphalt ? 40 : 26) + wave(x, y, 1) * 2 + wave(y, x, 3) * 2, o = (y * N + x) * 4
    d.data[o] = v; d.data[o + 1] = v; d.data[o + 2] = v - (asphalt ? 0 : 5); d.data[o + 3] = 255
  }
  g.putImageData(d, 0, 0)
  if (!asphalt) for (let i = 0; i < 260; i++) { const c = 150 + rnd() * 70; g.fillStyle = `rgb(${c},${c - 6},${c - 14})`; g.beginPath(); g.ellipse(rnd() * N, rnd() * N, 0.8 + rnd() * 1.6, 0.7 + rnd(), rnd() * 3, 0, 7); g.fill() }
  const t = new THREE.CanvasTexture(fitCanvas(cv)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(333, 333); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = texAniso(); return t
}

/** langit-langit dan lantai jembatan Jamarat: panel beton 8 m dengan garis sambungan dan deret lampu */
export function deckTexture(): THREE.CanvasTexture {
  const t = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#c4c0b7'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#b3afa6'; for (let k = 0; k < 4; k++) { g.fillRect(k * 64, 0, 3, h); g.fillRect(0, k * 64, w, 3) }
    g.fillStyle = '#a19d94'; g.fillRect(0, 0, w, 7); g.fillRect(0, 0, 7, h)
    g.fillStyle = '#ffffff'; g.fillRect(52, 124, 152, 9)
  }, true)
  t.repeat.set(1 / 8, 1 / 8); return t
}

/**
 * Kerawang batu dinding sekeliling Mataf (petaknya: `PETAK` di render/haram/dindingMatafGeo.ts): jalinan lingkaran, pagar tembus pandang, kotak langit-langit dan pita bibir atap.
 * Digambar sendiri dari lingkaran dan garis; warnanya dikalikan warna batu di geometri. Tanpa tulisan.
 */
export function matafScreenTexture() {
  return canvasTexture(1024, 1024, (g) => {
    const petak = (x: number, y: number, w: number, h: number, gambar: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); gambar(); g.restore() }
    const garis = (warna: string, tebal: number, isi: () => void) => { g.strokeStyle = warna; g.lineWidth = tebal; g.beginPath(); isi(); g.stroke() }
    const lingkaran = (w: number, h: number, r: number, langkah: number) => { for (let y = 0; y <= h + r; y += langkah) for (let x = 0; x <= w + r; x += langkah) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 2 * Math.PI) } }
    // jalinan lingkaran: tiap lingkaran melewati pusat tetangganya, jadi terbentuk kelopak; bayangan di bawah garisnya
    petak(0, 0, 1024, 512, () => {
      g.fillStyle = '#c3c1bb'; g.fillRect(0, 0, 1024, 512)
      g.save(); g.translate(1.5, 2); garis('#96948e', 5, () => lingkaran(1024, 512, 32, 32)); g.restore()
      garis('#ffffff', 5, () => lingkaran(1024, 512, 32, 32)); garis('#f4f2ec', 3, () => lingkaran(1024, 512, 7, 32))
    })
    // pagar: jalinan segi delapan dan silang; selanya tembus pandang
    petak(0, 512, 1024, 128, () => {
      const n = 16, l = 64
      garis('#ffffff', 11, () => { for (let i = 0; i <= n; i++) for (const y of [32, 96]) { const x = i * l, a = 13, b = 31; g.moveTo(x - a, y - b); g.lineTo(x + a, y - b); g.lineTo(x + b, y - a); g.lineTo(x + b, y + a); g.lineTo(x + a, y + b); g.lineTo(x - a, y + b); g.lineTo(x - b, y + a); g.lineTo(x - b, y - a); g.closePath(); g.moveTo(x - 20, y); g.lineTo(x + 20, y); g.moveTo(x, y - 20); g.lineTo(x, y + 20) } })
      garis('#ffffff', 10, () => { g.moveTo(0, 4); g.lineTo(1024, 4); g.moveTo(0, 124); g.lineTo(1024, 124) })
    })
    // kotak langit-langit: bingkai krem, garis hitam, lalu bidang kerawang yang lebih teduh
    petak(0, 640, 384, 384, () => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 384, 384); g.fillStyle = '#2a2623'; g.fillRect(14, 14, 356, 356); g.fillStyle = '#fbf4e8'; g.fillRect(21, 21, 342, 342); g.fillStyle = '#e8dcc8'; g.fillRect(58, 58, 268, 268); g.fillStyle = '#bcab92'; g.fillRect(68, 68, 248, 248)
      g.beginPath(); g.rect(68, 68, 248, 248); g.clip()
      garis('#fff4e0', 7, () => { for (let i = -8; i < 16; i++) { g.moveTo(68 + i * 36, 68); g.lineTo(68 + i * 36 + 248, 316); g.moveTo(68 + i * 36, 316); g.lineTo(68 + i * 36 + 248, 68) } }); garis('#fff4e0', 5, () => { for (let y = 68; y <= 316; y += 36) for (let x = 68; x <= 316; x += 36) { g.moveTo(x + 11, y); g.arc(x, y, 11, 0, 2 * Math.PI) } })
    })
    // pita bibir atap: sisik kecil berselang di antara dua garis
    petak(384, 640, 640, 128, () => {
      g.fillStyle = '#cbb698'; g.fillRect(0, 0, 640, 128)
      garis('#f6e9d2', 6, () => { for (let i = -4; i < 24; i++) { g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, 128); g.moveTo(i * 32, 128); g.lineTo(i * 32 + 128, 0) } }); garis('#fff6e4', 14, () => { g.rect(0, 0, 640, 128) })
    })
  })
}

/**
 * Gambar lorong di bawah teras (render/haram/lorongMatafGeo.ts `GAMBAR`), digambar sendiri tanpa tulisan: ubin langit-langit bintang biru dan krem, badan dan
 * kepala pilar, isi kubah kecil, dan pita-pita bingkai langit-langitnya.
 */
/** langit-langit lorong lantai Mataf: kotak kerawang berlampu kecil (kiri atas), pita balok, dan krem polos; digambar sendiri menurut bentuk pada gambar acuan (F12) */
export function langitMatafTexture(pancar = false) {
  const t = canvasTexture(512, 512, (g) => {
    const krem = pancar ? '#8a8378' : '#e9dfca', tua = pancar ? '#4a443a' : '#b9a582', P2 = Math.PI * 2
    g.fillStyle = krem; g.fillRect(0, 0, 512, 512)
    // kotak 384 × 384: bingkai bertingkat, lalu kisi bintang segi delapan di atas dasar yang lebih gelap
    g.fillStyle = pancar ? '#6b6458' : '#d8c7a5'; g.fillRect(14, 14, 356, 356); g.fillStyle = krem; g.fillRect(24, 24, 336, 336)
    g.fillStyle = tua; g.fillRect(38, 38, 308, 308)
    g.save(); g.beginPath(); g.rect(38, 38, 308, 308); g.clip()
    const n = 6, d = 308 / n
    for (const [w, c] of [[9, pancar ? '#5c5548' : '#9c8862'], [6, pancar ? '#9b9382' : '#f1e6cc']] as const) {
      g.strokeStyle = c; g.lineWidth = w
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const x = 38 + i * d, y = 38 + j * d
        g.beginPath(); for (let k = 0; k <= 8; k++) { const r = k % 2 ? d * 0.3 : d * 0.46, a = (k / 8) * P2; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)) } g.stroke()
        g.beginPath(); g.moveTo(x + d * 0.46, y); g.lineTo(x + d * 0.54, y); g.moveTo(x, y + d * 0.46); g.lineTo(x, y + d * 0.54); g.stroke()
        g.beginPath(); g.moveTo(x + d * 0.22, y + d * 0.22); g.lineTo(x + d * 0.78, y + d * 0.78); g.moveTo(x + d * 0.78, y + d * 0.22); g.lineTo(x + d * 0.22, y + d * 0.78); g.stroke()
      }
    }
    g.restore()
    // lampu kecil bersegi delapan di tengah kotak, berbingkai emas
    const segi = (r: number) => { g.beginPath(); for (let k = 0; k <= 8; k++) { const a = Math.PI / 8 + (k / 8) * P2; g.lineTo(192 + r * Math.cos(a), 192 + r * Math.sin(a)) } }
    segi(58); g.fillStyle = pancar ? '#7a6a3c' : '#c9a24a'; g.fill(); segi(50); g.fillStyle = pancar ? '#ffffff' : '#fff6dc'; g.fill()
    // pita balok: deret bunga berbingkai (v 0,13 sampai 0,245)
    const y0 = 512 * (1 - 0.245), h = 512 * 0.115; g.fillStyle = pancar ? '#7c7466' : '#dccdae'; g.fillRect(0, y0, 512, h); g.fillStyle = tua; g.fillRect(0, y0 + 5, 512, 2); g.fillRect(0, y0 + h - 7, 512, 2)
    for (let i = 0; i < 16; i++) { const x = 16 + i * 32, y = y0 + h / 2; g.strokeStyle = tua; g.lineWidth = 2.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x, y, 13, 5, (k * Math.PI) / 4, 0, P2); g.stroke() } }
  })
  return t
}
/** dinding lorong lantai Mataf dari jauh: relung lengkung berkisi, pita hijau di atas, alas gelap; berulang mendatar */
export function dindingLorongTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#d9cfb9'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2b211c'; g.fillRect(0, 236, 256, 20); g.fillStyle = '#1f5a3c'; g.fillRect(0, 34, 256, 12); g.fillStyle = '#c9a24a'; g.fillRect(0, 31, 256, 3); g.fillRect(0, 46, 256, 3)
    const relung = (w: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(128 - w, 236); g.lineTo(128 - w, 130); g.quadraticCurveTo(128 - w, 78, 128, 66 + (74 - w) * 0.6); g.quadraticCurveTo(128 + w, 78, 128 + w, 130); g.lineTo(128 + w, 236); g.fill() }
    relung(76, '#c2a571'); relung(66, '#8f856f')
    g.save(); g.clip(); g.strokeStyle = '#d8cdb3'; g.lineWidth = 3; for (let i = -12; i < 30; i++) { g.beginPath(); g.moveTo(i * 16, 50); g.lineTo(i * 16 + 190, 240); g.moveTo(i * 16, 50); g.lineTo(i * 16 - 190, 240); g.stroke() } g.restore()
  }, true)
}
let _lorong: THREE.CanvasTexture | null = null
/** dipakai bersama lorong lantai dasar dan lorong lantai Mataf; dilukis sekali */
export function lorongTexture() {
  return (_lorong ??= lukisLorong())
}
function lukisLorong() {
  return canvasTexture(1024, 1024, (g) => {
    const P2 = 2 * Math.PI, petak = (x: number, y: number, w: number, h: number, gambar: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); gambar(); g.restore() }
    const segi = (x: number, y: number, r: number, n = 8, putar = Math.PI / 8) => { g.beginPath(); for (let i = 0; i <= n; i++) { const t = putar + (i / n) * P2; g.lineTo(x + r * Math.cos(t), y + r * Math.sin(t)) } g.closePath() }
    const biru = '#7089d2', krem = '#f0dfc3', pasir = '#d9c4a2', teduh = '#a48d6c'
    g.fillStyle = krem; g.fillRect(0, 0, 1024, 1024)
    /** bunga garis berkelopak n di dalam segi delapan */
    const bunga = (x: number, y: number, r: number) => {
      segi(x, y, r); g.fillStyle = '#cbb491'; g.fill(); g.strokeStyle = '#f3dfba'; g.lineWidth = 5; g.stroke()
      for (const [geser, warna, tebal] of [[1.5, teduh, 2.5], [0, '#f3dfba', 2.2]] as const) { g.strokeStyle = warna; g.lineWidth = tebal; for (const k of [0.36, 0.62]) for (let i = 0; i < 10; i++) { const t = (i / 10) * P2; g.beginPath(); g.ellipse(x + geser + Math.cos(t) * r * k * 0.62, y + geser + Math.sin(t) * r * k * 0.62, r * k * 0.62, r * k * 0.3, t, 0, P2); g.stroke() } }
      g.fillStyle = '#f3dfba'; g.beginPath(); g.arc(x, y, r * 0.1, 0, P2); g.fill()
    }
    /** kubah kecil yang digambar: cekungan biru berbintang */
    const cekung = (x: number, y: number, r: number) => {
      segi(x, y, r); const a = g.createRadialGradient(x, y - r * 0.2, r * 0.15, x, y, r); a.addColorStop(0, '#b4c1e6'); a.addColorStop(0.5, '#8a9dd4'); a.addColorStop(1, '#566aa6'); g.fillStyle = a; g.fill()
      g.strokeStyle = '#ecd8b2'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const t = (i / 8) * P2; g.beginPath(); g.ellipse(x + Math.cos(t) * r * 0.55, y + Math.sin(t) * r * 0.55, r * 0.3, r * 0.13, t, 0, P2); g.stroke() }
      segi(x, y, r * 0.34, 8, 0); g.fillStyle = biru; g.fill(); g.stroke(); segi(x, y, r); g.strokeStyle = '#f3dfba'; g.lineWidth = 6; g.stroke()
    }
    petak(0, 0, 512, 512, () => {
      g.fillStyle = pasir; g.fillRect(0, 0, 512, 512)
      // ukiran sulur di bidang antara, dengan bayangan di bawah garisnya
      for (const [geser, warna, tebal] of [[1.6, teduh, 4], [0, '#efd9b2', 3]] as const) {
        g.strokeStyle = warna; g.lineWidth = tebal
        for (let y = 0; y <= 512; y += 32) for (let x = 0; x <= 512; x += 32) { const k = ((x + y) / 32) % 2 ? 1 : -1; g.beginPath(); g.arc(x + geser, y + geser, 11, 0, 4.4 * k, k < 0); g.stroke(); g.beginPath(); g.arc(x + 16 + geser, y + 16 + geser, 5, 0, P2); g.stroke() }
      }
      const pusat = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [256 + 162 * Math.cos((i * P2) / 8), 256 + 162 * Math.sin((i * P2) / 8)] as const)
      // jalinan garis biru berbingkai krem yang menyambung ke ubin sebelahnya
      for (const [warna, tebal] of [['#f3dfba', 13], [biru, 6]] as const) {
        g.strokeStyle = warna; g.lineWidth = tebal; segi(256, 256, 118, 8, 0); g.stroke(); segi(256, 256, 214, 8, 0); g.stroke()
        g.beginPath(); for (const [a, b] of [[0, 170], [170, 0], [342, 0], [512, 170], [512, 342], [342, 512], [170, 512], [0, 342]].map((p, i, l) => [p, l[(i + 3) % 8]])) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]) } g.stroke()
      }
      for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) bunga(x, y, 74)
      for (const [x, y] of [[256, 0], [0, 256], [512, 256], [256, 512]]) bunga(x, y, 46)
      for (const [i, [x, y]] of pusat.entries()) if (i % 2) cekung(x, y, 44); else bunga(x, y, 38)
      segi(256, 256, 98); g.fillStyle = '#f3dfba'; g.fill(); g.strokeStyle = biru; g.lineWidth = 7; g.stroke()
    })
    // badan pilar: susunan batu berselang nat, dan bingkai timbul di tengahnya
    petak(512, 0, 256, 512, () => {
      g.fillStyle = '#dedbd3'; g.fillRect(0, 0, 256, 512)
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#e3e0d9' : '#d9d6ce'; g.fillRect(0, i * 57, 256, 57); g.fillStyle = '#8e8b84'; g.fillRect(0, i * 57, 256, 3); g.fillStyle = '#f2f0ea'; g.fillRect(0, i * 57 + 3, 256, 2) }
      g.strokeStyle = '#9c9991'; g.lineWidth = 5; g.strokeRect(74, 78, 108, 372); g.strokeStyle = '#f4f2ec'; g.lineWidth = 3; g.strokeRect(79, 83, 98, 362)
    })
    // kepala sarang tawon: tiga baris relung lancip, baris atas lebih banyak
    petak(768, 0, 256, 256, () => {
      g.fillStyle = '#d3d0c8'; g.fillRect(0, 0, 256, 256)
      for (const [b, n] of [[2, 5], [1, 6], [0, 7]] as const) for (let i = 0; i < n; i++) {
        const w = 256 / n, x = i * w, y = b * 85.3, a = g.createLinearGradient(0, y, 0, y + 85); a.addColorStop(0, '#8b8881'); a.addColorStop(0.7, '#c4c1b9'); a.addColorStop(1, '#e2dfd8')
        g.beginPath(); g.moveTo(x + 4, y + 85); g.lineTo(x + 4, y + 42); g.quadraticCurveTo(x + 6, y + 16, x + w / 2, y + 7); g.quadraticCurveTo(x + w - 6, y + 16, x + w - 4, y + 42); g.lineTo(x + w - 4, y + 85); g.closePath()
        g.fillStyle = a; g.fill(); g.strokeStyle = '#f5f3ee'; g.lineWidth = 4; g.stroke()
      }
    })
    // isi kubah kecil: kelopak biru dan krem berselang, bintang di puncaknya
    petak(768, 256, 256, 256, () => {
      g.fillStyle = '#cdb48c'; g.fillRect(0, 0, 256, 256); g.translate(128, 128)
      for (let i = 0; i < 16; i++) { g.save(); g.rotate((i / 16) * P2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(70, -26, 122, 0); g.quadraticCurveTo(70, 26, 0, 0); g.fillStyle = i % 2 ? '#ecd6ae' : biru; g.fill(); g.strokeStyle = i % 2 ? '#a98a5c' : '#f1dfbb'; g.lineWidth = 2.5; g.stroke(); g.restore() }
      for (const [r, w] of [[108, biru], [60, '#f1dfbb']] as const) { g.strokeStyle = w; g.lineWidth = 6; segi(0, 0, r); g.stroke() }
      for (const k of [0, Math.PI / 4]) { segi(0, 0, 40, 4, k); g.fillStyle = '#6f88cd'; g.fill(); g.strokeStyle = '#f1dfbb'; g.lineWidth = 3; g.stroke() }
    })
    // pita kerawang, pita sulur, celah udara bergaris hitam, dan bidang polos
    petak(0, 512, 1024, 64, () => { g.fillStyle = '#cbb390'; g.fillRect(0, 0, 1024, 64); for (const [d, w] of [[1.5, teduh], [0, '#f0dcb7']] as const) { g.strokeStyle = w; g.lineWidth = 4; g.beginPath(); for (let i = -2; i < 34; i++) { g.moveTo(i * 32 + d, d); g.lineTo(i * 32 + 64 + d, 64 + d); g.moveTo(i * 32 + d, 64 + d); g.lineTo(i * 32 + 64 + d, d); g.moveTo(i * 32 + 26 + d, 32 + d); g.arc(i * 32 + 16 + d, 32 + d, 10, 0, P2) } g.stroke() } g.strokeStyle = krem; g.lineWidth = 8; g.strokeRect(-10, 0, 1044, 64) })
    petak(0, 576, 1024, 64, () => { g.fillStyle = '#bda37c'; g.fillRect(0, 0, 1024, 64); for (const [d, w] of [[1.5, '#8a714c'], [0, '#f0dcb7']] as const) { g.strokeStyle = w; g.lineWidth = 6; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(i * 48 + 24 + d, 32 + d, 15, 0.5, 5.4); g.stroke(); g.beginPath(); g.arc(i * 48 + 48 + d, 32 + d, 7, 0, P2); g.stroke() } } })
    petak(0, 640, 1024, 32, () => { g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, 1024, 32); g.fillStyle = '#26231f'; for (const y of [3, 12, 21]) g.fillRect(0, y, 1024, 7) })
    petak(0, 672, 1024, 112, () => { g.fillStyle = '#ecdcc0'; g.fillRect(0, 0, 1024, 112) })
    petak(0, 784, 1024, 112, () => { g.fillStyle = '#dedbd3'; g.fillRect(0, 0, 1024, 112) })
    petak(0, 896, 1024, 64, () => { g.fillStyle = '#1f1f21'; g.fillRect(0, 0, 1024, 64) })
    // panel pagar: kaca gelap dengan bingkai garis dan hiasan di kedua ujungnya
    petak(0, 960, 512, 64, () => { g.fillStyle = '#4a4a4b'; g.fillRect(0, 0, 512, 64); g.strokeStyle = '#a9a69d'; g.lineWidth = 2; g.strokeRect(12, 6, 488, 52); g.strokeRect(56, 12, 400, 40); for (const x of [34, 478]) for (const r of [16, 9]) { segi(x, 32, r); g.stroke() } })
  })
}

/** marmer pucat berbintik untuk lantai lorong di bawah teras; berulang tiap 3 m */
export function terrazzoTexture() {
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = '#efece6'; g.fillRect(0, 0, 512, 512)
    let s = 7
    const acak = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    // bintik di tepi digambar lagi di seberangnya supaya ulangannya tidak terlihat
    for (let i = 0; i < 2600; i++) {
      const x = acak() * 512, y = acak() * 512, r = 0.8 + acak() * 2.2, t = acak() * 3, k = 150 + acak() * 80; g.fillStyle = `rgba(${k},${k - 5},${k - 12},.55)`
      for (const a of x < 4 ? [0, 512] : [0]) for (const b of y < 4 ? [0, 512] : [0]) { g.beginPath(); g.ellipse(x + a, y + b, r, r * 0.6, t, 0, 7); g.fill() }
    }
  }, true)
}

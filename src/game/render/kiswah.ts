import * as THREE from 'three'

/**
 * Kain kiswah dan hiasan emasnya, digambar oleh kode. Sesuai keputusan proyek TIDAK ADA TULISAN: kaligrafi asli diganti pola geometris,
 * supaya tidak ada lafaz yang salah tulis atau terpotong. Semua pola di berkas ini hanya garis, bintang dan belah ketupat.
 */
function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
const THREAD = ['#8d6a1e', '#d9b04a', '#f3da8c']
/** benang emas: garis tebal gelap, badan emas, dan kilau tipis di atasnya */
function gold(g: CanvasRenderingContext2D, path: () => void, w: number) {
  THREAD.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = w * [1, 0.68, 0.22][i]; path(); g.stroke() })
}
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, n = 8, k = 0.54) {
  g.beginPath()
  for (let i = 0; i <= n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
  g.closePath()
}
function border(g: CanvasRenderingContext2D, y: number, w: number, h: number) {
  g.fillStyle = THREAD[1]; g.fillRect(0, y, w, h)
  g.fillStyle = THREAD[0]; g.fillRect(0, y, w, 3); g.fillRect(0, y + h - 3, w, 3)
  for (let x = h; x < w + h; x += h * 1.6) { g.fillStyle = '#15120c'; g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + h * 0.45, y + h / 2); g.lineTo(x, y + h - 5); g.lineTo(x - h * 0.45, y + h / 2); g.fill() }
}
/** sabuk emas (hizam): jalinan bintang dan pita di atas kain hitam; satu gambar = satu pengulangan */
export function hizamTexture() {
  return canvas(1024, 256, (g) => {
    g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, 1024, 256)
    g.lineJoin = g.lineCap = 'round'
    for (let k = 0; k < 4; k++) {
      const x = 128 + k * 256
      gold(g, () => { g.beginPath(); for (let i = 0; i <= 64; i++) { const t = i / 64; g.lineTo(x - 128 + t * 256, 128 + Math.sin(t * Math.PI * 2) * 58) } }, 15)
      gold(g, () => { g.beginPath(); for (let i = 0; i <= 64; i++) { const t = i / 64; g.lineTo(x - 128 + t * 256, 128 - Math.sin(t * Math.PI * 2) * 58) } }, 15)
      gold(g, () => star(g, x - 64, 128, 34), 7); g.fillStyle = THREAD[1]; star(g, x - 64, 128, 15); g.fill()
      gold(g, () => star(g, x + 64, 128, 34), 7); g.fillStyle = THREAD[1]; star(g, x + 64, 128, 15); g.fill()
      for (const y of [58, 198]) { g.fillStyle = THREAD[2]; star(g, x, y, 13, 4, 0.4); g.fill(); g.fillStyle = THREAD[1]; star(g, x - 128, y, 13, 4, 0.4); g.fill() }
    }
    border(g, 2, 1024, 24); border(g, 230, 1024, 24)
  })
}
/** hiasan di bawah sabuk: bingkai persegi berisi bintang delapan */
export function panelTexture() {
  return canvas(512, 256, (g) => {
    g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, 512, 256); g.lineJoin = 'round'
    gold(g, () => { g.beginPath(); g.rect(14, 14, 484, 228) }, 14); gold(g, () => { g.beginPath(); g.rect(36, 36, 440, 184) }, 5)
    for (const x of [96, 256, 416]) { gold(g, () => star(g, x, 128, 72), 9); gold(g, () => star(g, x, 128, 40, 8, 0.7), 6); g.fillStyle = THREAD[1]; star(g, x, 128, 18); g.fill() }
    for (const x of [176, 336]) gold(g, () => { g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 26, 128); g.lineTo(x, 200); g.lineTo(x - 26, 128); g.closePath() }, 7)
  })
}
/** daun pintu emas berpanel geometris */
export function doorPanelTexture() {
  return canvas(512, 1024, (g) => {
    const l = g.createLinearGradient(0, 0, 512, 1024); l.addColorStop(0, '#e7c25c'); l.addColorStop(0.5, '#c4932b'); l.addColorStop(1, '#dfb750')
    g.fillStyle = l; g.fillRect(0, 0, 512, 1024)
    const rim = (x: number, y: number, w: number, h: number) => { g.strokeStyle = '#7a5714'; g.lineWidth = 9; g.strokeRect(x, y, w, h); g.strokeStyle = '#f9e6a4'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10) }
    rim(14, 14, 484, 996)
    for (const s of [0, 1]) for (const [y, h] of [[44, 190], [262, 330], [620, 190], [838, 142]]) {
      const x = 40 + s * 222; rim(x, y, 210, h)
      g.strokeStyle = '#805c17'; g.lineWidth = 5; star(g, x + 105, y + h / 2, Math.min(82, h / 2 - 18)); g.stroke(); star(g, x + 105, y + h / 2, Math.min(44, h / 4)); g.stroke()
      g.fillStyle = '#f6dd90'; star(g, x + 105, y + h / 2, 17); g.fill()
    }
    g.fillStyle = '#6b4b10'; g.fillRect(252, 14, 8, 996)
  })
}

/**
 * satu sisi kiswah selebar `w` dan setinggi `h`: kain yang jatuh dengan gelombang lembut, makin dalam ke bawah, lalu sedikit melebar di alas.
 * Tepi kiri dan kanan tetap lurus supaya keempat sisi bertemu rapat di sudut. Bidang menghadap +z, dasarnya di y = 0.
 */
export function clothWall(w: number, h: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 84, 36), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + h / 2, u = x / w + 0.5, edge = Math.min(1, Math.min(u, 1 - u) * 14), fall = 1 - y / h
    const wave = Math.sin(x * 5.1 + seed + Math.sin(y * 0.35 + seed) * 0.9) * 0.6 + Math.sin(x * 11.7 + seed * 2.3 + y * 0.22) * 0.4
    p.setXYZ(i, x, y, (wave * (0.010 + 0.040 * fall) * Math.min(1, 0.25 + y / 1.4) + 0.045) * edge + 0.05 * Math.max(0, 1 - y / 1.1) ** 2 * edge)
  }
  g.computeVertexNormals()
  return g
}

/** kain sutra hitam: tenunan bermotif zigzag yang hanya terlihat dari kilapnya, dengan sambungan tegak antarlembar */
export function clothMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#121215', roughness: 0.7, side: THREE.DoubleSide })
  m.userData.noBrick = true
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec2 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vC = position.xy;')
    s.fragmentShader = 'varying vec2 vC;\nfloat motif = 0.;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float px = max(fwidth(vC.x), fwidth(vC.y)), f = 1. - smoothstep(.02, .12, px);
    float zig = abs(fract(vC.x / .9) - .5) * .9, band = fract((vC.y + zig) / .72);
    motif = (smoothstep(.0, .06, band) - smoothstep(.40, .46, band)) * .7;
    float dia = abs(fract(vC.x / .15) - .5) + abs(fract((vC.y + zig) / .15) - .5);
    motif += smoothstep(.34, .26, dia) * .5 * step(.5, band); motif *= f;
    float sj = 1. - smoothstep(.006, .012 + px, abs(fract(vC.x / 1.02 + .5) - .5) * 1.02);
    diffuseColor.rgb = diffuseColor.rgb * (1. + motif * .55) * (1. - .5 * sj * f); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(.80, .46, clamp(motif, 0., 1.));')
  }
  m.customProgramCacheKey = () => 'kiswah'
  return m
}

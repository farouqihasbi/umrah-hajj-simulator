import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { GateSpec } from '../../config/haramGates'

/**
 * Portal gerbang Masjidil Haram dari geometri lengkung: lengkung lancip, batu lengkung berselang terang-gelap, tiang ramping,
 * relung bertingkat di pilar, pelipit bersusun dan mercon di puncak. Digabung per bahan supaya satu gerbang hanya beberapa draw call.
 * Pendekatan bentuk untuk simulasi, bukan replika resmi; tanpa tulisan atau hiasan huruf.
 * Sumbu lokal: x sepanjang dinding, y ke atas, +z ke luar bangunan.
 */
export type GateMat = 'marble' | 'cream' | 'white' | 'dark' | 'shade' | 'gold'
export const GATE_COLOR: Record<GateMat, string> = { marble: '#b9bcc2', cream: '#ece3cb', white: '#f7f4ec', dark: '#565b66', shade: '#8a8478', gold: '#D4A646' }

/** titik lengkung lancip dari kiri ke kanan: setengah lebar r, awal lengkung y0, puncak y1 */
export function archPoints(r: number, y0: number, y1: number, n = 14): THREE.Vector2[] {
  const left = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (Math.PI / 2); return new THREE.Vector2(-r * Math.cos(t) ** 0.92, y0 + (y1 - y0) * (0.86 * Math.sin(t) + 0.14 * (i / n) ** 2.2)) })
  return [...left, ...left.slice(0, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))]
}
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g }
const extrude = (s: THREE.Shape, z: number, depth: number, bevel = 0) => {
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 1 })
  g.translate(0, 0, z + bevel); return g
}
/** relung buta berujung lancip di muka pilar */
function niche(x: number, y: number, w: number, h: number, z: number, d: number) {
  const pts = archPoints(w / 2, h * 0.68, h, 6)
  return extrude(new THREE.Shape([new THREE.Vector2(-w / 2, 0), ...pts, new THREE.Vector2(w / 2, 0)].map((p) => new THREE.Vector2(p.x + x, p.y + y))), z, d)
}

export function gateGeometry(spec: GateSpec): Partial<Record<GateMat, THREE.BufferGeometry>> {
  const { half, pier, h, front, back, clear, spring } = spec, W = half + pier, depth = front + back, zc = (front - back) / 2
  const G: Record<GateMat, THREE.BufferGeometry[]> = { marble: [], cream: [], white: [], dark: [], shade: [], gold: [] }
  // dinding di atas bukaan, dilubangi lengkung lancip
  const arch = archPoints(half, spring, clear), lf = front - 0.55, lb = Math.max(back - 0.5, 0)
  G.cream.push(extrude(new THREE.Shape([new THREE.Vector2(-half, h), new THREE.Vector2(-half, spring), ...arch.slice(1, -1), new THREE.Vector2(half, spring), new THREE.Vector2(half, h)]), -lb, lf + lb))
  // batu lengkung: dua lapis, lapis luar berselang terang dan gelap
  const inner = archPoints(half, spring, clear, 11), mid = archPoints(half + 0.55, spring, clear + 0.6, 11), outer = archPoints(half + 1.5, spring, clear + 1.75, 11)
  for (let i = 0; i < inner.length - 1; i++) {
    const wedge = (a: THREE.Vector2[], b: THREE.Vector2[], z: number, d: number) => extrude(new THREE.Shape([a[i], a[i + 1], b[i + 1], b[i]].map((p) => p.clone())), z, d, 0.02)
    G.white.push(wedge(inner, mid, lf, 0.42))
    G[i % 2 ? 'dark' : 'white'].push(wedge(mid, outer, lf, 0.24))
  }
  // bidang hias di atas lengkung: bingkai dan tiga relung
  const y0 = clear + 2.6 + (half * 1.5 * 224) / 512, y1 = h - 2.4
  if (y1 - y0 > 3) for (const k of [-1, 0, 1]) { G.shade.push(niche(k * half * 0.62, y0, half * 0.46, y1 - y0, lf, 0.06)); G.white.push(box(k * half * 0.62, y0 - 0.15, lf + 0.1, half * 0.56, 0.3, 0.3)) }
  for (const s of [-1, 1]) {
    const x = s * (half + pier / 2)
    // pilar: alas, badan, pelipit tiap tingkat
    G.marble.push(box(x, h / 2, zc, pier, h, depth), box(x, 0.6, zc, pier + 0.4, 1.2, depth + 0.4), box(x, 1.35, zc, pier + 0.2, 0.3, depth + 0.2))
    const levels = Math.max(3, Math.round(h / 8)), step = (h - 3) / levels
    for (let k = 0; k < levels; k++) {
      const y = 2 + k * step
      G.shade.push(niche(x, y + 0.5, pier * 0.42, step - 1.5, front, 0.05))
      G.white.push(box(x, y + step - 0.45, zc, pier + 0.24, 0.28, depth + 0.24), box(x, y + 0.36, front + 0.08, pier * 0.56, 0.24, 0.24))
      G.gold.push(box(x, y + step - 0.72, zc, pier + 0.1, 0.12, depth + 0.1))
    }
    // tiang ramping di sudut pilar dan di sisi bukaan
    for (const cx of [x - pier / 2 + 0.32, x + pier / 2 - 0.32]) {
      const c = new THREE.CylinderGeometry(0.24, 0.24, h - 3.4, 14); c.translate(cx, 1.5 + (h - 3.4) / 2, front + 0.1); G.white.push(c)
      const cap = new THREE.CylinderGeometry(0.44, 0.24, 0.6, 14); cap.translate(cx, h - 2.0, front + 0.1); G.gold.push(cap)
    }
    const c = new THREE.CylinderGeometry(0.3, 0.3, spring - 0.9, 16); c.translate(s * (half + 0.42), (spring - 0.9) / 2 + 0.35, lf + 0.62); G.white.push(c)
    G.gold.push(box(s * (half + 0.42), spring - 0.3, lf + 0.62, 0.9, 0.5, 0.9)); G.marble.push(box(s * (half + 0.42), 0.2, lf + 0.62, 0.95, 0.4, 0.95))
  }
  // pelipit puncak bersusun dan mercon bertingkat
  const full = W * 2
  G.cream.push(box(0, h + 0.2, zc, full + 0.5, 0.4, depth + 0.5), box(0, h + 0.55, zc, full + 1.0, 0.3, depth + 1.0)); G.gold.push(box(0, h - 0.25, zc, full + 0.3, 0.22, depth + 0.3))
  const n = Math.round(full / 1.5), pitch = full / n
  for (let k = 0; k < n; k++) for (const z of [front + 0.1, -back - 0.1]) {
    const x = -full / 2 + (k + 0.5) * pitch, w = pitch * 0.72
    G.white.push(box(x, h + 1.05, z, w, 0.7, 0.45), box(x, h + 1.55, z, w * 0.66, 0.34, 0.42), box(x, h + 1.84, z, w * 0.32, 0.28, 0.38))
  }
  const out: Partial<Record<GateMat, THREE.BufferGeometry>> = {}
  for (const k of Object.keys(G) as GateMat[]) if (G[k].length) out[k] = mergeGeometries(G[k].map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }))!
  return out
}

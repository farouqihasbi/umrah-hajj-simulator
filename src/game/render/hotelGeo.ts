import * as THREE from 'three'
import { HOTELS_NEAR, outward, runsOf, type Run } from '../config/abraj'
import type { Pt } from '../config/haram'

/** satu ubin tekstur fasad = 4 jendela × 4 lantai */
export const TILE = { w: 16, h: 14 } as const

/** penampung segitiga dengan posisi, normal, UV dan warna; digabung menjadi satu geometri per bahan */
class Mesh {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = []
  col = new THREE.Color('#ffffff')
  quad(v: number[][], n: number[], uv: number[][]) {
    const k = this.p.length / 3
    for (let q = 0; q < 4; q++) { this.p.push(...v[q]); this.n.push(...n); this.u.push(...uv[q]); this.c.push(this.col.r, this.col.g, this.col.b) }
    // urutan sudut disesuaikan dengan normal `n`, jadi pemanggil tidak perlu mengingat arah putarannya
    const e = (q: number, j: number) => v[q][j] - v[0][j], x = (a: number, b: number) => e(1, a) * e(2, b) - e(1, b) * e(2, a)
    if (x(1, 2) * n[0] + x(2, 0) * n[1] + x(0, 1) * n[2] >= 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
    else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2)
  }
  tri(v: number[][], uv = [[0, 0], [1, 0], [0, 1]], shade = 1) {
    const [a, b, d] = v.map((q) => new THREE.Vector3(...(q as [number, number, number]))), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), k = this.p.length / 3
    for (let q = 0; q < 3; q++) { this.p.push(...v[q]); this.n.push(n.x, n.y, n.z); this.u.push(...uv[q]); this.c.push(this.col.r * shade, this.col.g * shade, this.col.b * shade) }
    this.i.push(k, k + 1, k + 2)
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i)
    return g
  }
}

/** dinding tegak dari y0 ke ketinggian tiap sudut; UV dalam ubin fasad, jendela dibulatkan supaya utuh di tiap ruas */
function wall(m: Mesh, r: Run, y0: number, ya: number, yb: number) {
  const [a, b] = r, n = outward(r), l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.max(1, Math.round((l / TILE.w) * 4)) / 4
  m.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]]], [n[0], 0, n[1]], [[0, y0 / TILE.h], [w, y0 / TILE.h], [w, yb / TILE.h], [0, ya / TILE.h]])
}
/** tutup atas sebuah garis luar pada ketinggian tiap sudutnya */
function cap(m: Mesh, p: Pt[], y: (i: number) => number, shade = 0.86) {
  for (const t of THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
    const [a, b, c] = t, up = (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[c][0] - p[a][0]) * (p[b][1] - p[a][1]) < 0, o = up ? [a, b, c] : [a, c, b]
    m.tri(o.map((i) => [p[i][0], y(i), p[i][1]]), undefined, shade)
  }
}
/** prisma sebuah bagian: dinding ke `w`, atap ke `r` */
function prism(w: Mesh, r: Mesh, p: Pt[], y0: number, y1: number) {
  for (const s of runsOf(p)) wall(w, s, y0, y1, y1)
  cap(r, p, () => y1)
}
/** pita batu menonjol `d` dari dinding, menutup tepi atas atau batas tingkat */
function band(m: Mesh, p: Pt[], y: number, h: number, d: number) {
  // sudut digeser ke luar sepanjang garis baginya supaya pita menyambung di tiap sudut
  const o = p.map((q, i): Pt => {
    const a = outward([p[(i + p.length - 1) % p.length], q]), b = outward([q, p[(i + 1) % p.length]]), s: Pt = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s)
    if (l < 0.2) return [q[0] + a[0] * d, q[1] + a[1] * d]
    const k = Math.min(1.5, 2 / l) * d; return [q[0] + (s[0] / l) * k, q[1] + (s[1] / l) * k]
  })
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length, r: Run = [o[i], o[j]], n = outward(r)
    m.quad([[o[i][0], y, o[i][1]], [o[j][0], y, o[j][1]], [o[j][0], y + h, o[j][1]], [o[i][0], y + h, o[i][1]]], [n[0], 0, n[1]], [[0, 0], [1, 0], [1, 1], [0, 1]])
    m.quad([[p[j][0], y, p[j][1]], [o[j][0], y, o[j][1]], [o[i][0], y, o[i][1]], [p[i][0], y, p[i][1]]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]])
    m.quad([[o[i][0], y + h, o[i][1]], [o[j][0], y + h, o[j][1]], [p[j][0], y + h, p[j][1]], [p[i][0], y + h, p[i][1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]])
  }
}

/** warna batu hotel, bergantian */
const HOTEL = ['#e9dfca', '#d9cbb0', '#e3d6bd', '#cfc3ae', '#efe8d8', '#d5c5a4', '#c9beab', '#e6dccb']

/** hotel dan bangunan sekitar: satu geometri dinding berjendela dan satu geometri atap */
export function hotelsGeo() {
  const w = new Mesh(), roof = new Mesh()
  HOTELS_NEAR.forEach((b, i) => {
    w.col.set(HOTEL[(i * 5) % HOTEL.length]); roof.col.copy(w.col)
    prism(w, roof, b.p, b.y0, b.y1)
    if (b.y1 - b.y0 > 50) band(roof, b.p, b.y1 - 2, 2.6, 0.6)
  })
  return { wall: w.build(), roof: roof.build() }
}

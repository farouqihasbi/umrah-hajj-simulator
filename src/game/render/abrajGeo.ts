import * as THREE from 'three'
import { ARCADE, CLOCK, HOTELS_NEAR, PORTAL, arcadeRuns, outward, runsOf, type Run } from '../config/abraj'
import { ABRAJ_PARTS, type OsmPart } from '../data/abrajOsm'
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
function cap(m: Mesh, p: Pt[], y: (i: number) => number, shade = 0.86, down = false) {
  for (const t of THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
    const [a, b, c] = t, up = (p[b][0] - p[a][0]) * (p[c][1] - p[a][1]) - (p[c][0] - p[a][0]) * (p[b][1] - p[a][1]) < 0, o = up !== down ? [a, b, c] : [a, c, b]
    m.tri(o.map((i) => [p[i][0], y(i), p[i][1]]), undefined, shade)
  }
}
/** prisma sebuah bagian: dinding ke `w`, atap ke `r` */
function prism(w: Mesh, r: Mesh, p: Pt[], y0: number, y1: number) {
  for (const s of runsOf(p)) wall(w, s, y0, y1, y1)
  cap(r, p, () => y1)
  // tingkat di atas yang lebih lebar daripada tingkat di bawahnya terlihat dari bawah, jadi diberi alas
  if (y0 > 200) cap(r, p, () => y0, 0.7, true)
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

const mid = (p: Pt[]): Pt => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]
/** atap khusus di kepala Menara Jam: kubah, bidang miring ke arah sumbu menara, dan lengkung di atas muka jam */
function special(w: Mesh, r: Mesh, dome: Mesh, s: OsmPart) {
  const rh = s.rh || 0, y = s.y1 - rh
  if (s.roof === 'dome') {
    for (const e of runsOf(s.p)) wall(w, e, s.y0, y, y)
    const c = mid(s.p), N = 5
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI / 2, b = ((k + 1) / N) * Math.PI / 2, ring = (t: number) => s.p.map((q) => [c[0] + (q[0] - c[0]) * Math.cos(t), y + rh * Math.sin(t), c[1] + (q[1] - c[1]) * Math.cos(t)])
      const lo = ring(a), hi = ring(b)
      for (let i = 0; i < s.p.length; i++) { const j = (i + 1) % s.p.length; dome.tri([lo[i], lo[j], hi[j]]); if (k < N - 1) dome.tri([lo[i], hi[j], hi[i]]) }
    }
  } else if (s.roof === 'skillion') {
    // sudut yang paling dekat ke sumbu menara paling tinggi, yang paling jauh paling rendah
    const d = s.p.map((q) => Math.hypot(q[0] - CLOCK.x, q[1] - CLOCK.z)), lo = Math.min(...d), hi = Math.max(...d), top = d.map((v) => s.y1 - (rh * (v - lo)) / (hi - lo || 1))
    s.p.forEach((q, i) => { const j = (i + 1) % s.p.length; wall(w, [q, s.p[j]], s.y0, top[i], top[j]) })
    cap(r, s.p, (i) => top[i], 1)
  } else round(w, r, s.p, s.y0, s.y1, rh)
}
/** balok beratap lengkung: lengkungnya melintang di sepanjang sisi panjang tapaknya */
function round(w: Mesh, r: Mesh, p: Pt[], y0: number, y1: number, rh: number) {
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), alongZ = z1 - z0 > x1 - x0, N = 10
  const L = alongZ ? z1 - z0 : x1 - x0, at = (t: number, side: number): Pt => (alongZ ? [side ? x1 : x0, z0 + t * L] : [x0 + t * L, side ? z1 : z0]), top = (t: number) => y1 - rh + rh * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))
  for (let k = 0; k < N; k++) {
    const a = k / N, b = (k + 1) / N
    // sisi luar di (−dz, dx): sisi x besar ditempuh ke −z, sisi z besar ditempuh ke +x
    for (const side of [0, 1]) { const f = (alongZ ? side === 1 : side === 0) ? [b, a] : [a, b]; wall(w, [at(f[0], side), at(f[1], side)], y0, top(f[0]), top(f[1])) }
    const q = [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], y = [top(a), top(b), top(b), top(a)]
    cap(r, q, (i) => y[i], 1)
  }
}

/** warna batu: podium dan menara krem pasir, kepala menara jam lebih keemasan */
const STONE = { podium: '#e7d9b8', menara: '#e2d2a8', jam: '#dccaa0', kepala: '#dcc48c', puncak: '#e0bd62' }
const HOTEL = ['#e9dfca', '#d9cbb0', '#e3d6bd', '#cfc3ae', '#efe8d8', '#d5c5a4', '#c9beab', '#e6dccb']

/** bentuk seluruh kompleks Abraj Al-Bait: `wall` berjendela, `stone` polos (atap, pita, kepala menara), `gold` puncak dan kubah */
export function abrajGeo() {
  const w = new Mesh(), stone = new Mesh(), gold = new Mesh()
  for (const s of ABRAJ_PARTS) {
    const head = s.y0 >= 356, crown = s.y0 >= 469
    const m = head ? stone : w
    m.col.set(crown ? STONE.kepala : head ? STONE.kepala : s.k === 'jam' ? STONE.jam : s.y0 === 0 ? STONE.podium : STONE.menara)
    stone.col.set(head ? STONE.kepala : s.y0 === 0 ? STONE.podium : STONE.menara); gold.col.set(STONE.puncak)
    if (s.y0 >= 512) { prism(gold, gold, s.p, s.y0, s.y1); continue }
    if (s.roof) special(m, crown && s.roof === 'skillion' ? gold : stone, gold, s); else prism(m, stone, s.p, s.y0, s.y1)
    // pita di puncak podium dan tiap menara, dan di atas deret lengkung
    if (!head && s.y1 - s.y0 > 60) band(stone, s.p, s.y1 - 3, 3.6, 0.9)
  }
  // bidang lengkung di atas muka jam utara dan selatan: di peta hanya sisi timur dan barat yang tergambar (estimasi: bentuk yang sama)
  stone.col.set(STONE.kepala)
  for (const k of [-1, 1]) { const z = CLOCK.z + k * (CLOCK.hz - 4.6), p: Pt[] = [[CLOCK.x - 14, z - 4.6], [CLOCK.x + 14, z - 4.6], [CLOCK.x + 14, z + 4.6], [CLOCK.x - 14, z + 4.6]]; round(stone, stone, p, 469, 493, 10) }
  // badan puncak: segi delapan mengecil dari 512,5 m sampai lantai pengamatan 529 m, lalu tiang bulan sabit
  gold.col.set(STONE.puncak)
  const oct = (r: number, y: number) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [CLOCK.x + Math.cos(a) * r, y, CLOCK.z + Math.sin(a) * r] })
  for (const [r0, y0, r1, y1] of [[10.6, 512.5, 6.6, 529], [6.6, 577, 1.2, 584]]) { const a = oct(r0, y0), b = oct(r1, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; gold.tri([a[j], a[i], b[i]]); gold.tri([a[j], b[i], b[j]]) } }
  return { wall: w.build(), stone: stone.build(), gold: gold.build() }
}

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

/** panel batu dengan satu bukaan lengkung: bidang (t ke kanan bila dilihat dari luar, y ke atas), ditebalkan ke luar */
function archPanel(w: number, h: number, open: number, spring: number, depth: number) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-open / 2, 0); s.lineTo(-open / 2, spring)
  // lengkung sedikit lancip: dua busur bertemu di puncak
  const top = spring + open * 0.62
  s.quadraticCurveTo(-open / 2, spring + open * 0.42, 0, top); s.quadraticCurveTo(open / 2, spring + open * 0.42, open / 2, spring)
  s.lineTo(open / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 5 })
}
/** letakkan panel di tengah ruas: sumbu z panel menghadap keluar */
export const facing = (n: Pt) => Math.atan2(n[0], n[1])

/** deret lengkung di kaki podium dan gapura tengah, beserta kaca gelap di belakang bukaannya */
export function arcadeGeo() {
  const pos: number[] = [], nor: number[] = [], glass = new Mesh(), trim = new Mesh()
  const add = (g: THREE.BufferGeometry, x: number, z: number, ry: number) => {
    const c = g.clone().rotateY(ry).translate(x, 0, z); pos.push(...(c.getAttribute('position').array as Float32Array)); nor.push(...(c.getAttribute('normal').array as Float32Array))
  }
  const cache = new Map<string, THREE.BufferGeometry>()
  const row = (r: Run, bay: number, h: number, open: number, spring: number, depth: number) => {
    const [a, b] = r, n = outward(r), l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / bay)), w = l / k, key = `${w.toFixed(3)}|${h}|${open}|${depth}`
    if (!cache.has(key)) cache.set(key, archPanel(w, h, open, spring, depth))
    for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; add(cache.get(key)!, a[0] + (b[0] - a[0]) * t + n[0] * 0.02, a[1] + (b[1] - a[1]) * t + n[1] * 0.02, facing(n)) }
    const g = 0.06; wall(glass, [[a[0] + n[0] * g, a[1] + n[1] * g], [b[0] + n[0] * g, b[1] + n[1] * g]], 0, h - 0.5, h - 0.5)
    // pita emas di atas deret lengkung
    const d = depth + 0.35, o: Run = [[a[0] + n[0] * d, a[1] + n[1] * d], [b[0] + n[0] * d, b[1] + n[1] * d]]
    wall(trim, o, h - 0.2, h + 0.8, h + 0.8)
    for (const [y, u] of [[h + 0.8, 1], [h - 0.2, -1]]) { const q = [[a[0], y, a[1]], [o[0][0], y, o[0][1]], [o[1][0], y, o[1][1]], [b[0], y, b[1]]]; trim.quad(q, [0, u, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]) }
  }
  for (const r of arcadeRuns()) row(r, ARCADE.bay, ARCADE.h, 5, 9.5, ARCADE.depth)
  // gapura tengah: satu bukaan lengkung besar selebar lantainya, di muka yang menghadap utara
  const north = runsOf(PORTAL.p).filter((r) => outward(r)[1] < -0.9), a = north.reduce((m, r) => [r[0], r[1]].reduce((q, v) => (v[0] > q[0] ? v : q), m), [-1e9, 0] as Pt), b = north.reduce((m, r) => [r[0], r[1]].reduce((q, v) => (v[0] < q[0] ? v : q), m), [1e9, 0] as Pt)
  row([a, b], 40, PORTAL.y1, 21, 27, 1.6)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  return { stone: g, glass: glass.build(), trim: trim.build() }
}

import * as THREE from 'three'
import { DASAR_DINDING, DINDING, SISI_MATAF, type SisiMataf } from '../../config/dindingMataf'

/** Bentuk dinding di sekeliling Mataf (config/dindingMataf.ts), digambar sendiri. Satu geometri berwarna per kelompok sisi, jadi satu panggilan gambar per kelompok */
type V3 = [number, number, number]
const WARNA = { batu: '#bdbab3', terang: '#d6d3cb', nat: '#a29f97', hitam: '#2c2c2e', hijau: '#4d8f7c', medali: '#efe9d6', krem: '#e8d7ba', kerawang: '#cfccc5', pasir: '#e4d2b4', logam: '#949cab', nyala: '#fff3d6' } as const
type Warna = keyof typeof WARNA
/** ruas per setengah lengkung: lengkung besar, dan lengkung kecil di dalamnya */
const RUAS = 10, RUAS_KECIL = 4
/** petak gambar kerawang di `matafScreenTexture` (render/textures.ts): [u0, v0, u1, v1] */
export const PETAK = { kerawang: [0, 0.5, 1, 1], pagar: [0, 0.375, 1, 0.5], kotak: [0, 0, 0.375, 0.375], pita: [0.375, 0.25, 1, 0.375] } as const
type Uv = readonly [number, number, number, number]
/** lengkung lancip dua pusat, diregangkan ke bentang `r` dan tinggi `h`: titik (x, y) dari kaki kiri ke kaki kanan */
export function lengkungLancip(r: number, h: number, ruas = RUAS): [number, number][] {
  const c = 0.3, R = 1 + c, H = Math.sqrt(R * R - c * c), akhir = Math.acos(c / R)
  const kiri = Array.from({ length: ruas + 1 }, (_, i): [number, number] => { const t = (i / ruas) * akhir; return [-(R * Math.cos(t) - c) * r, (R * Math.sin(t) * h) / H] })
  return [...kiri, ...kiri.slice(0, -1).reverse().map(([x, y]): [number, number] => [-x, y])]
}

/** pengumpul segitiga dalam sumbu sisi: s memanjang, y tinggi, d ke arah Mataf */
class Rakit {
  polos = { pos: [] as number[], warna: [] as number[], uv: [] as number[] }; pola = { pos: [] as number[], warna: [] as number[], uv: [] as number[] }; nyala = { pos: [] as number[], warna: [] as number[], uv: [] as number[] }
  private k!: SisiMataf
  /** atap yang menjorok jauh diserongkan sepanjang sisinya, bukan hanya di pilar ujung */
  landai = false
  constructor(/** untuk dilihat dari jauh: lengkungnya bersegi lebih sedikit, hiasan kecilnya ditiadakan; letak dan ukurannya sama */ readonly ringan = false) {}
  sisi(k: SisiMataf) { this.k = k; return this }
  /** ujung sisi dibuat serong supaya dua sisi yang bertemu di sudut menyambung tanpa celah */
  private titik([s, y, d]: V3): V3 {
    const { a, u, n, L, serong } = this.k, w = this.landai ? L : DINDING.pilar, geser = d * (serong[0] * Math.max(0, 1 - s / w) - serong[1] * Math.max(0, 1 - (L - s) / w)), t = s + geser
    return [a[0] + u[0] * t + n[0] * d, y, a[1] + u[1] * t + n[1] * d]
  }
  segitiga(p: V3, q: V3, r: V3, c: Warna, uv?: [number, number][]) {
    const w = new THREE.Color(WARNA[c]), b = uv ? this.pola : c === 'nyala' ? this.nyala : this.polos
    // sumbu (s, y, d) bertangan kiri di dunia, jadi urutannya dibalik
    b.pos.push(...this.titik(p), ...this.titik(r), ...this.titik(q))
    for (let i = 0; i < 3; i++) b.warna.push(w.r, w.g, w.b)
    if (uv) b.uv.push(...uv[0], ...uv[2], ...uv[1])
  }
  /** segi empat; `uv` = petak gambar kerawang yang direntangkan ke seluruh bidangnya */
  muka(p: V3, q: V3, r: V3, t: V3, c: Warna, uv?: Uv) {
    const [a, b, d, e]: [number, number][] = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : [[0, 0], [0, 0], [0, 0], [0, 0]]
    this.segitiga(p, q, r, c, uv && [a, b, d]); this.segitiga(p, r, t, c, uv && [a, d, e])
  }
  /** dinding setebal d0..d1 menurut garis luar dan lubangnya; kedua mukanya berkerawang, tepi lubangnya tertutup */
  pelat(luar: [number, number][], lubang: [number, number][][], d0: number, d1: number, uv: (s: number, y: number) => [number, number]) {
    const v = (l: [number, number][]) => l.map(([x, y]) => new THREE.Vector2(x, y)), semua = [...luar, ...lubang.flat()]
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(v(luar), lubang.map(v))) {
      const [a, b, c] = [semua[i], semua[j], semua[l]], [p, q, r] = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0 ? [a, b, c] : [a, c, b]
      this.segitiga([...p, d1], [...q, d1], [...r, d1], 'kerawang', [uv(...p), uv(...q), uv(...r)]); this.segitiga([...p, d0], [...r, d0], [...q, d0], 'kerawang', [uv(...p), uv(...r), uv(...q)])
    }
    // lubang ditulis dari kaki kiri lewat puncak ke kaki kanan; ambang bawahnya tertutup pagar
    for (const l of lubang) for (let i = 1; i < l.length; i++) this.muka([...l[i], d1], [...l[i - 1], d1], [...l[i - 1], d0], [...l[i], d0], 'terang')
  }
  /** tiang bersisi enam */
  tabung(s: number, d: number, y0: number, y1: number, r0: number, r1: number, c: Warna) {
    const at = (i: number, r: number, y: number): V3 => [s + Math.cos((i * Math.PI) / 3) * r, y, d + Math.sin((i * Math.PI) / 3) * r]
    for (let i = 0; i < 6; i++) this.muka(at(i + 1, r0, y0), at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1), c)
  }
  /** tutup lancip bersisi enam di atas tabung berjari-jari r */
  lancip(s: number, d: number, y0: number, y1: number, r: number, c: Warna) { const at = (i: number): V3 => [s + Math.cos((i * Math.PI) / 3) * r, y0, d + Math.sin((i * Math.PI) / 3) * r]; for (let i = 0; i < 6; i++) this.segitiga(at(i + 1), at(i), [s, y1, d], c) }
  /** balok; `tanpa` = muka yang tidak digambar karena menempel: b belakang, a atas, w bawah, u ujung-ujungnya */
  balok(s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, c: Warna, tanpa = '') {
    this.muka([s0, y0, d1], [s1, y0, d1], [s1, y1, d1], [s0, y1, d1], c)
    if (!tanpa.includes('b')) this.muka([s1, y0, d0], [s0, y0, d0], [s0, y1, d0], [s1, y1, d0], c)
    if (!tanpa.includes('a')) this.muka([s0, y1, d1], [s1, y1, d1], [s1, y1, d0], [s0, y1, d0], c)
    if (!tanpa.includes('w')) this.muka([s0, y0, d0], [s1, y0, d0], [s1, y0, d1], [s0, y0, d1], c)
    if (!tanpa.includes('u')) { this.muka([s1, y0, d1], [s1, y0, d0], [s1, y1, d0], [s1, y1, d1], c); this.muka([s0, y0, d0], [s0, y0, d1], [s0, y1, d1], [s0, y1, d0], c) }
  }
  geometri(b: 'polos' | 'pola' | 'nyala') {
    const { pos, warna, uv } = this[b], g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(warna, 3))
    if (uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals(); g.computeBoundingSphere(); return g
  }
}

function pilar(q: Rakit, k: SisiMataf, s: number) {
  const { pilar: w, tebal: T, awal, medali: M } = DINDING, s0 = Math.max(0, s - w), s1 = Math.min(k.L, s + w), tengah = s > 0 && s < k.L, y0 = DASAR_DINDING
  const pinggir = (e: number): [number, number] => [s0 > 0 ? s0 - e : 0, s1 < k.L ? s1 + e : k.L]
  const [a0, a1] = pinggir(0.12), [b0, b1] = pinggir(0.1)
  q.balok(s0, s1, y0, awal, -T, T, 'batu', 'aw')
  q.balok(a0, a1, y0, y0 + 0.55, -T - 0.1, T + 0.1, 'hitam', 'w') // umpak granit hitam
  q.balok(b0, b1, awal - 0.22, awal + 0.1, -T - 0.08, T + 0.08, 'terang') // pelipit di awal lengkung
  if (!tengah) return
  if (q.ringan) return medali(q, s, T + 0.02, M.r, M.y)
  // bidang timbul di muka pilar, di bawah dan di atas balok lantai dasar
  for (const [lo, hi] of [[y0 + 1.4, DINDING.balok.y0 - 0.3], [DINDING.balok.y1 + 0.35, awal - 0.7]]) q.balok(s - w + 0.35, s + w - 0.35, lo, hi, T, T + 0.05, 'terang', 'b')
  medali(q, s, T + 0.02, M.r, M.y)
}
/** medali bundar kosong bergelang hijau */
function medali(q: Rakit, s: number, d: number, r: number, y: number) {
  const n = q.ringan ? 8 : 20, at = (R: number, i: number, dd: number): V3 => { const t = (i / n) * 2 * Math.PI; return [s + Math.cos(t) * R, y + Math.sin(t) * R, dd] }
  for (let i = 0; i < n; i++) {
    q.muka(at(r * 0.8, i, d + 0.05), at(r, i, d + 0.05), at(r, i + 1, d + 0.05), at(r * 0.8, i + 1, d + 0.05), 'hijau')
    if (!q.ringan) q.muka(at(r, i, d + 0.05), at(r, i, d - 0.02), at(r, i + 1, d - 0.02), at(r, i + 1, d + 0.05), 'hijau')
  }
  for (let i = 0; i < n; i += 2) q.muka([s, y, d + 0.03], at(r * 0.8, i, d + 0.03), at(r * 0.8, i + 1, d + 0.03), at(r * 0.8, i + 2, d + 0.03), 'medali')
}
/** satu bentang di antara dua pilar: badan lengkung, bingkainya, dan balok lantai dasar beserta pegangannya */
function bentang(q: Rakit, a: number, b: number) {
  const { pilar: w, tebal: T, awal, puncak, atas, balok: B } = DINDING, c = (a + b) / 2, r = (b - a) / 2 - w
  const n = q.ringan ? 5 : RUAS, L = lengkungLancip(r, puncak - awal, n).map(([x, y]): [number, number] => [c + x, awal + y]), luar = lengkungLancip(r + 0.5, puncak - awal + 0.5, n).map(([x, y]): [number, number] => [c + x, awal + y])
  for (const [s0, s1] of [[a, a + w], [b - w, b]]) { q.muka([s0, awal, T], [s1, awal, T], [s1, atas, T], [s0, atas, T], 'batu'); q.muka([s1, awal, -T], [s0, awal, -T], [s0, atas, -T], [s1, atas, -T], 'batu') }
  for (let i = 1; i < L.length; i++) {
    const [p, t] = [L[i - 1], L[i]], [P, Q] = [luar[i - 1], luar[i]], e = T + 0.08
    q.muka([p[0], p[1], T], [t[0], t[1], T], [t[0], atas, T], [p[0], atas, T], 'batu')
    q.muka([t[0], t[1], -T], [p[0], p[1], -T], [p[0], atas, -T], [t[0], atas, -T], 'batu')
    q.muka([t[0], t[1], e], [p[0], p[1], e], [p[0], p[1], -T], [t[0], t[1], -T], 'terang')
    q.muka([p[0], p[1], e], [t[0], t[1], e], [Q[0], Q[1], e], [P[0], P[1], e], 'terang')
    if (!q.ringan) q.muka([P[0], P[1], e], [Q[0], Q[1], e], [Q[0], Q[1], T], [P[0], P[1], T], 'terang')
  }
  const s0 = a + w, s1 = b - w
  q.balok(s0, s1, B.y0, B.y1, -B.tebal, B.tebal, 'terang', 'u')
  isi(q, c, r, L)
}
/** pagar batu berkerawang di antara dua tiang kecil: ambang, bidang kerawang yang tembus pandang, dan bibir atas */
function pagar(q: Rakit, s0: number, s1: number, y0: number, h: number, d: number, tiang = true) {
  const m = tiang ? 0.12 : 0, [u0, v0, u1, v1] = PETAK.pagar, u = Math.min(1, (s1 - s0) / 6)
  if (q.ringan) q.muka([s0, y0 + h - 0.1, d + 0.06], [s1, y0 + h - 0.1, d + 0.06], [s1, y0 + h, d + 0.06], [s0, y0 + h, d + 0.06], 'terang')
  else {
  if (tiang) for (const s of [s0, s1 - m]) q.balok(s, s + m, y0, y0 + h + 0.06, d - 0.08, d + 0.08, 'terang', 'w')
  q.balok(s0 + m, s1 - m, y0 + h - 0.1, y0 + h, d - 0.06, d + 0.06, 'terang', 'u')
  }
  q.muka([s0 + m, y0, d], [s1 - m, y0, d], [s1 - m, y0 + h - 0.1, d], [s0 + m, y0 + h - 0.1, d], 'terang', [u0, v0, u0 + (u1 - u0) * u, v1])
}
/** isi lengkung besar: dinding kerawang dengan sepasang lengkung di lantai dasar dan empat jendela di atasnya; `L` = garis lengkung besarnya */
function isi(q: Rakit, c: number, r: number, L: [number, number][]) {
  const { isi: { d0, d1 }, pasang: P, jendela: J, balok: B } = DINDING
  const lubang = (s: number, hw: number, y0: number, awal: number, puncak: number): [number, number][] => [[s - hw, y0], ...lengkungLancip(hw, puncak - awal, q.ringan ? 2 : RUAS_KECIL).map(([x, y]): [number, number] => [s + x, awal + y]), [s + hw, y0]]
  const bukaan = [...[-P.x, P.x].map((x) => lubang(c + x * r, P.hw * r, B.y1 + 0.01, P.awal, P.puncak)), ...J.at.map(([x, awal, puncak]) => lubang(c + x * r, J.hw * r, J.y0, awal, puncak))]
  const [u0, v0, u1, v1] = PETAK.kerawang
  q.pelat([[c - r, B.y1], ...L, [c + r, B.y1]], bukaan, d0, d1, (s, y) => [u0 + ((u1 - u0) * (s - c + 8.2)) / 16.4, v0 + ((v1 - v0) * (y - B.y1)) / 9.2])
  // bingkai batu polos di sekeliling tiap bukaan, di sisi Mataf dan di sisi lorong
  for (const l of bukaan) {
    const m = (l[0][0] + l.at(-1)![0]) / 2, hw = l.at(-1)![0] - m, e = 0.17, y1 = l[1][1], h = Math.max(...l.map((p) => p[1])) - y1
    const tepi = l.map(([x, y]): [number, number] => [m + ((x - m) * (hw + e)) / hw, y <= y1 ? y : y1 + ((y - y1) * (h + e)) / h])
    for (let i = 1; i < l.length; i++) { q.muka([...l[i], d1 + 0.05], [...l[i - 1], d1 + 0.05], [...tepi[i - 1], d1 + 0.05], [...tepi[i], d1 + 0.05], 'terang'); if (!q.ringan) q.muka([...l[i - 1], d0 - 0.05], [...l[i], d0 - 0.05], [...tepi[i], d0 - 0.05], [...tepi[i - 1], d0 - 0.05], 'terang') }
  }
  // lis di antara kedua tingkat; lalu pagar di tiap bukaan
  q.balok(c - r, c + r, J.y0 - 0.55, J.y0 - 0.4, d1, d1 + 0.14, 'terang', 'ub'); q.balok(c - r, c + r, J.y0 - 0.12, J.y0, d1, d1 + 0.14, 'terang', 'ub')
  for (const x of [-P.x, P.x]) pagar(q, c + (x - P.hw) * r, c + (x + P.hw) * r, B.y1, B.pagar, 0)
  for (const [x] of J.at) pagar(q, c + (x - J.hw) * r, c + (x + J.hw) * r, J.y0, 0.72, 0, false)
}
/** atap yang menjorok ke arah Mataf: langit-langit berkotak kerawang, bibir berpita, lantai, pagar tipis dan tiang lampu di atasnya */
function talang(q: Rakit, k: SisiMataf) {
  const { tebal: T, atas, talang: G, tepi: E, lampu: H } = DINDING, P: [number, number][] = [[G.y0, 0], [G.y0, T], [G.y1, G.dalam], [G.y2, G.luar], [atas + 0.02, G.luar], [atas + 0.02, 0]]
  q.landai = true
  for (let i = 1; i < P.length; i++) { const [y0, d0] = P[i - 1], [y1, d1] = P[i]; q.muka([0, y0, d0], [k.L, y0, d0], [k.L, y1, d1], [0, y1, d1], i === 5 ? 'terang' : i === 2 ? 'pasir' : 'krem') }
  const y = (d: number) => G.y0 + ((d - T) / (G.dalam - T)) * (G.y1 - G.y0) - 0.012, n = Math.max(3, Math.round(k.L / 3.1)), p = k.L / n
  for (let i = 0; i < n; i++) { const s0 = i * p + 0.22, s1 = (i + 1) * p - 0.22, d0 = T + 0.2, d1 = G.dalam - 0.15; q.muka([s0, y(d0), d0], [s1, y(d0), d0], [s1, y(d1), d1], [s0, y(d1), d1], 'medali', PETAK.kotak) }
  const m = Math.max(1, Math.round(k.L / 9)), l = k.L / m, f = (t: number): [number, number] => [G.y1 + (G.y2 - G.y1) * t - 0.01, G.dalam + (G.luar - G.dalam) * t + 0.01]
  for (let i = 0; i < m; i++) { const [y0, d0] = f(0.15), [y1, d1] = f(0.85); q.muka([i * l + 0.35, y0, d0], [(i + 1) * l - 0.35, y0, d0], [(i + 1) * l - 0.35, y1, d1], [i * l + 0.35, y1, d1], 'medali', PETAK.pita) }
  // pagar tipis: tiga batang mendatar dan tiang tiap ±2,5 m
  const t = Math.max(2, Math.round(k.L / (q.ringan ? 7.5 : 2.5))); for (const h of [0.35, 0.72, E.h]) q.balok(0, k.L, atas + h - 0.03, atas + h + 0.03, E.d - 0.03, E.d + 0.03, 'medali', q.ringan ? 'uwa' : h === E.h ? 'u' : 'uw')
  for (let i = 0; i <= t; i++) { const s = Math.min(k.L - 0.05, Math.max(0.05, (k.L * i) / t)); q.balok(s - 0.05, s + 0.05, atas, atas + E.h + 0.08, E.d - 0.05, E.d + 0.05, 'medali', 'w') }
  for (const s of k.batas) if (s > 0) lampu(q, Math.min(s, k.L - 1), H.d, atas, H.h)
  q.landai = false
}
/** tiang lampu: alas batu segi delapan (gambar F11), tiang bertingkat, mahkota delapan lengan (F12) dengan kepala lampu di ujungnya, dan pucuk lancip */
function lampu(q: Rakit, s: number, d: number, y: number, h: number) {
  if (q.ringan) { const a = y + h; q.balok(s - 0.09, s + 0.09, y, a + 0.6, d - 0.09, d + 0.09, 'logam', 'aw'); q.balok(s - 1.1, s + 1.1, a - 0.14, a, d - 0.1, d + 0.1, 'logam', 'u'); q.muka([s - 1, a - 0.15, d - 0.15], [s + 1, a - 0.15, d - 0.15], [s + 1, a - 0.15, d + 0.15], [s - 1, a - 0.15, d + 0.15], 'nyala'); return }
  q.tabung(s, d, y, y + 0.46, 0.4, 0.36, 'batu'); q.lancip(s, d, y + 0.46, y + 0.47, 0.36, 'terang'); q.tabung(s, d, y + 0.46, y + h, 0.11, 0.08, 'logam'); q.lancip(s, d, y + h, y + h + 0.85, 0.17, 'logam')
  const a = y + h - 0.12, R = 0.95
  q.balok(s - R, s + R, a, a + 0.07, d - 0.04, d + 0.04, 'logam', 'u'); q.balok(s - 0.04, s + 0.04, a, a + 0.07, d - R, d + R, 'logam', 'b')
  // keempat lengan serong: bilah tipis yang terlihat dari bawah dan dari samping
  const c = Math.SQRT1_2; for (const [x, z] of [[c, c], [c, -c]]) { const k = 0.05, u = -z * k, v = x * k, P = (m: number, g: number, h: number): [number, number, number] => [s + x * R * m + u * g, h, d + z * R * m + v * g]; q.muka(P(-1, -1, a), P(1, -1, a), P(1, 1, a), P(-1, 1, a), 'logam'); q.muka(P(-1, 0, a), P(1, 0, a), P(1, 0, a + 0.07), P(-1, 0, a + 0.07), 'logam') }
  for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1], [c, c], [c, -c], [-c, c], [-c, -c]]) { const S = s + x * R, D = d + z * R; q.balok(S - 0.17, S + 0.17, a - 0.02, a + 0.12, D - 0.17, D + 0.17, 'logam', 'w'); q.muka([S - 0.15, a - 0.025, D - 0.15], [S + 0.15, a - 0.025, D - 0.15], [S + 0.15, a - 0.025, D + 0.15], [S - 0.15, a - 0.025, D + 0.15], 'nyala') }
}

/** sisi-sisi yang digambar bersama: utara, barat, selatan, timur */
export const KELOMPOK_DINDING = [[0, 1, 2, 3], [4, 5], [6, 7, 8, 9], [10]] as const
export const dindingMataf = (sisi: readonly number[], ringan = false) => {
  const q = new Rakit(ringan)
  for (const i of sisi) { const k = SISI_MATAF[i]; q.sisi(k); k.batas.forEach((s, j) => { pilar(q, k, s); if (j) bentang(q, k.batas[j - 1], s) }); talang(q, k) }
  return { polos: q.geometri('polos'), pola: q.geometri('pola'), nyala: q.geometri('nyala') }
}

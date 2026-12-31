import * as THREE from 'three'

/** Alat bersama untuk bangunan yang digambar lewat kode dengan satu bahan dan satu lembar gambar: muka luar Mas'a (masaaLuarGeo.ts) dan sisi melengkung (sisiLengkungGeo.ts) */
export type V2 = [number, number]
export type V3 = [number, number, number]
type Uv = [number, number, number, number]
/** tingkat rincian: 0 dekat, 1 sedang, 2 jauh */
export type Tingkat = 0 | 1 | 2
/**
 * Lembar gambar: jalur-jalur berulang mendatar setinggi `jalur` piksel dari atas (`ppm` piksel per meter; `pinggir` piksel di tepi atas dan bawahnya ulangan, supaya dari jauh jalur sebelahnya tidak merembes),
 * lalu gambar satuan [x, y, lebar, tinggi]. `rata`: warna pengganti pola itu dari jauh. `putih`: gambar satuan yang putih polos
 */
export interface Lembar<U extends string, S extends string, W extends string> { ukuran: readonly [number, number]; jalur: number; pinggir: number; ppm: number; ulang: Record<U, number>; satuan: Record<S, readonly [number, number, number, number]>; warna: Record<W, string>; rata: Partial<Record<U, W>>; putih: S; polos: W }
export const uvSatuan = <U extends string, S extends string, W extends string>({ satuan, ukuran: [L, T] }: Lembar<U, S, W>) => Object.fromEntries((Object.entries(satuan) as [S, readonly number[]][]).map(([k, [x, y, w, h]]) => [k, [(x + 1) / L, 1 - (y + h - 1) / T, (x + w - 1) / L, 1 - (y + 1) / T]])) as unknown as Record<S, Uv>

export class KumpulUmum<U extends string, S extends string, W extends string> {
  pos: number[] = []; uv: number[] = []; nor: number[] = []; col: number[] = []; dx = 0
  readonly polos: V2; private readonly uvs: Record<S, Uv>; private readonly rgb: Record<W, V3>
  /** tinggi satu ulangan jalur (m) */
  private readonly tj: number
  constructor(public r: Tingkat, public readonly L: Lembar<U, S, W>) {
    this.uvs = uvSatuan(L); this.rgb = Object.fromEntries(Object.entries(L.warna).map(([k, v]) => [k, new THREE.Color(v as string).toArray()])) as unknown as Record<W, V3>
    const p = this.uvs[L.putih]; this.polos = [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]; this.tj = (L.jalur - 2 * L.pinggir) / L.ppm
  }
  segitiga(p: V3[], t: V2[], n: V3, w: W = this.L.polos, halus?: V3[]) {
    const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(m[0], m[1], m[2])
    if (l < 1e-9) return
    const balik = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0; m = m.map((k) => ((balik ? -1 : 1) * k) / l)
    for (const i of balik ? [0, 2, 1] : [0, 1, 2]) { this.pos.push(p[i][0] + this.dx, p[i][1], p[i][2]); this.uv.push(...t[i]); this.nor.push(...(halus?.[i] ?? (m as V3))); this.col.push(...this.rgb[w]) }
  }
  empat(p: [V3, V3, V3, V3], n: V3, w: W, uv?: Uv, h?: V3[]) {
    const t: V2[] = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : [this.polos, this.polos, this.polos, this.polos]
    for (const k of [[0, 1, 2], [0, 2, 3]]) this.segitiga(k.map((i) => p[i]), k.map((i) => t[i]), n, w, h && k.map((i) => h[i]))
  }
  /** bidang datar berpola berulang; dipotong tiap batas jalur gambarnya. Tanpa `ke` bidangnya menghadap ke luar pada kedalaman `z`; `ke` meletakkannya di bidang lain yang menghadap `n` */
  pola(g: U, luar: V2[], z: number, w: W = this.L.polos, ke: (x: number, y: number) => V3 = (x, y) => [x, y, z], n: V3 = [0, 0, 1]) {
    // dari jauh ukiran dan kisinya tinggal satu warna rata, jadi tidak perlu dipotong per jalur
    const rata = this.L.rata[g]
    if (this.r === 2 && rata) { for (let i = 2; i < luar.length; i++) this.segitiga([luar[0], luar[i - 1], luar[i]].map(([x, y]) => ke(x, y)), [this.polos, this.polos, this.polos], n, rata); return }
    const ys = luar.map((p) => p[1]), k0 = Math.floor(Math.min(...ys) / this.tj + 1e-6), k1 = Math.ceil(Math.max(...ys) / this.tj - 1e-6)
    const { ulang, jalur, pinggir, ukuran, ppm } = this.L, v0 = 1 - ((ulang[g] + 1) * jalur - pinggir) / ukuran[1], dv = (jalur - 2 * pinggir) / ukuran[1]
    for (let k = k0; k < k1; k++) {
      const a = k * this.tj, b = a + this.tj, s = potong(potong(luar, a, 1), b, -1)
      for (let i = 2; i < s.length; i++) { const t = [s[0], s[i - 1], s[i]]; this.segitiga(t.map(([x, y]) => ke(x, y)), t.map(([x, y]): V2 => [((x + this.dx) * ppm) / ukuran[0], v0 + (dv * (y - a)) / this.tj]), n, w) }
    }
  }
  kotakPola(g: U, x0: number, x1: number, y0: number, y1: number, z: number, w: W = this.L.polos) { if (x1 > x0 && y1 > y0) this.pola(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, w) }
  /** bidang berpola dengan lubang */
  berlubang(g: U, luar: V2[], lubang: V2[][], z: number, w: W = this.L.polos) {
    const v = (l: V2[]) => l.map(([x, y]) => new THREE.Vector2(x, y)), semua = [...luar, ...lubang.flat()]
    for (const t of THREE.ShapeUtils.triangulateShape(v(luar), lubang.map(v))) this.pola(g, t.map((i) => semua[i]), z, w)
  }
  gambar(g: S, x0: number, x1: number, y0: number, y1: number, z: number, n = 1, w: W = this.L.polos) { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; this.empat([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], [0, 0, 1], w, this.uvs[g]) } }
  /** balok menempel di dinding; `muka` = gambar atau pola muka depannya */
  balok(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, w: W, muka?: U | S, n = 1) {
    if (!muka) this.empat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], w)
    else if (muka in this.L.ulang) this.kotakPola(muka as U, x0, x1, y0, y1, z1); else this.gambar(muka as S, x0, x1, y0, y1, z1, n)
    if (this.r === 2 && z1 - z0 < 0.6) return
    this.empat([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], w); if (y0 > 0.01) this.empat([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], w)
    if (this.r === 0) for (const [x, s] of [[x0, -1], [x1, 1]] as const) this.empat([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [s, 0, 0], w)
  }
  geometri() {
    const g = new THREE.BufferGeometry()
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    g.computeBoundingSphere(); return g
  }
}
/** bagian poligon cembung di atas (s = 1) atau di bawah (s = −1) garis mendatar `y` */
function potong(l: V2[], y: number, s: 1 | -1): V2[] {
  const out: V2[] = []
  l.forEach((p, i) => { const q = l[(i + 1) % l.length], a = s * (p[1] - y), b = s * (q[1] - y); if (a >= -1e-9) out.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, y]) } })
  return out
}

/** lengkung lancip berpusat dua dari kaki kanan ke kaki kiri; `bagi` = letak titiknya (0 = kaki, 1 = puncak) */
export const lancip = (r: number, h: number, ys: number, bagi: number[]): V2[] => {
  const c = Math.max(0, (h * h - r * r) / (2 * r)), R = r + c, A = Math.acos(c / R), kanan = bagi.map((t): V2 => [R * Math.cos(A * t) - c, ys + R * Math.sin(A * t)])
  return [...kanan, ...kanan.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])]
}

const kurang = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
/**
 * Balok sarang tawon: deret balok berujung lancip membulat, tiap deret ke atas lebih menonjol (dan bergeser setengah balok bila `geser`). `ke` mengubah (sepanjang, tinggi, tonjolan) menjadi titik;
 * tonjolan deret ke-i `d0 + (i + 1) × dd`. `warna`: muka, ceruk dan samping, sisi bawah
 */
export function sarangTawon<U extends string, S extends string, W extends string>(q: KumpulUmum<U, S, W>, [putih, krem, teduh]: [W, W, W], u0: number, u1: number, v0: number, v1: number, n: number, deret: number, d0: number, dd: number, geser: boolean, ke: (u: number, v: number, d: number) => V3) {
  const du = (u1 - u0) / n, dv = (v1 - v0) / deret, P: V2[] = [q.polos, q.polos, q.polos]
  for (let r = 0; r < deret; r++) for (let i = 0; i < n - (geser && r % 2 ? 1 : 0); i++) {
    const u = u0 + (i + (geser && r % 2 ? 1 : 0.5)) * du, muka = kurang(ke(u, v0, 1), ke(u, v0, 0)), a = du * 0.485, b = v0 + r * dv, t = b + dv * (r === deret - 1 ? 1 : 1.12), d = d0 + (r + 1) * dd, L: V2[] = [[u - a, t], [u + a, t], [u + a, b + dv * 0.38], [u + a * 0.66, b + dv * 0.13], [u, b], [u - a * 0.66, b + dv * 0.13], [u - a, b + dv * 0.38]], c: V2 = [u, b + dv * 0.6]
    for (let k = 2; k < L.length; k++) q.segitiga([L[0], L[k - 1], L[k]].map(([x, y]) => ke(x, y, d)), P, muka, putih)
    // ceruk teduh di mukanya
    const C = L.map(([x, y]): V2 => [c[0] + (x - c[0]) * 0.62, c[1] + (y - c[1]) * 0.62]); for (let k = 2; k < C.length; k++) q.segitiga([C[0], C[k - 1], C[k]].map(([x, y]) => ke(x, y, d + 0.012)), P, muka, krem)
    for (let k = 1; k < L.length; k++) { const [p, s] = [L[k], L[(k + 1) % L.length]], m: V2 = [(p[0] + s[0]) / 2, (p[1] + s[1]) / 2]; q.empat([ke(...p, d0), ke(...s, d0), ke(...s, d), ke(...p, d)], kurang(ke(...m, d), ke(...c, d)), k < 6 ? teduh : krem) }
  }
}

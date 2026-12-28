import * as THREE from 'three'
import type { Pt } from '../../config/haram'
import { sejajar } from '../../config/jalurAjyad'

/** Geometri bersama jalur layang dan ramp luar masjid (JalurAjyad.tsx, RampSyubaikah.tsx) */
/** balok yang mengikuti `sumbu` di antara jarak `a` dan `b` darinya, setebal `y0`..`y1` terhadap permukaan jalan setinggi `tinggi(i)` di titik ke-i */
export function lajur(sumbu: Pt[], tinggi: (i: number) => number, a: number, b: number, y0: number, y1: number): THREE.BufferGeometry {
  const A = sejajar(a, sumbu), B = sejajar(b, sumbu), N = sumbu.length, tri: number[] = [], P = (p: Pt, i: number, y: number) => [p[0], Math.max(0, tinggi(i) + y), p[1]]
  const muka = (p: number[], q: number[], r: number[], s: number[]) => tri.push(...p, ...q, ...r, ...p, ...r, ...s)
  for (let i = 0; i < N - 1; i++) {
    const [a0, a1, b0, b1] = [A[i], A[i + 1], B[i], B[i + 1]], j = i + 1
    muka(P(a0, i, y1), P(b0, i, y1), P(b1, j, y1), P(a1, j, y1)); muka(P(a0, i, y0), P(a1, j, y0), P(b1, j, y0), P(b0, i, y0))
    muka(P(a0, i, y0), P(a0, i, y1), P(a1, j, y1), P(a1, j, y0)); muka(P(b0, i, y0), P(b1, j, y0), P(b1, j, y1), P(b0, i, y1))
  }
  muka(P(A[0], 0, y0), P(B[0], 0, y0), P(B[0], 0, y1), P(A[0], 0, y1)); muka(P(A[N - 1], N - 1, y0), P(A[N - 1], N - 1, y1), P(B[N - 1], N - 1, y1), P(B[N - 1], N - 1, y0))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g
}
export const kotak = (w: number, h: number, d: number, p: Pt, y: number, ry: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.deleteAttribute('uv'); return g.rotateY(ry).translate(p[0], y, p[1]) }
/** bingkai pintu lantai atas di ujung jembatan: dua tiang tepi dan ambang di depan bukaan dinding selebar 2 × `half`, setinggi `h`. `di(maju, samping)` titik di depan garis dinding */
export const BINGKAI = { tebal: 0.7, maju: 0.75, atas: 5.3 } as const
export const bingkaiPintu = (di: (maju: number, samping: number) => Pt, half: number, h: number, y: number, ry: number) => { const B = BINGKAI; return [...[-1, 1].map((k) => kotak(B.tebal, B.atas, B.maju, di(B.maju / 2, k * (half + B.tebal / 2)), y + B.atas / 2, ry)), kotak(2 * half + 2 * B.tebal, B.atas - h + 0.5, B.maju, di(B.maju / 2, 0), y + (B.atas + h - 0.5) / 2 + 0.25, ry)] }
/** pelat datar di atas poligon cembung, di antara ketinggian `y0` dan `y1` */
export function pelat(P: Pt[], y0: number, y1: number): THREE.BufferGeometry {
  const luas = P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1] }, 0), K = luas > 0 ? [...P].reverse() : P, tri: number[] = [], at = (p: Pt, y: number) => [p[0], y, p[1]]
  K.forEach((p, i) => { const q = K[(i + 1) % K.length]; tri.push(...at(p, y0), ...at(q, y0), ...at(q, y1), ...at(p, y0), ...at(q, y1), ...at(p, y1)); if (i > 0 && i < K.length - 1) tri.push(...at(K[0], y1), ...at(p, y1), ...at(q, y1), ...at(K[0], y0), ...at(q, y0), ...at(p, y0)) })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g
}
/** badan tertutup di bawah ujung rendah sebuah ruas miring: `[p, q, r, s]` dari ujung tinggi ke kaki, setinggi `h` di ujung tingginya */
export function badanPejal([p, q, r, s]: Pt[], h: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([[p, h, q, 0, p, 0], [s, h, s, 0, r, 0], [p, h, p, 0, s, 0], [p, h, s, 0, s, h]].flatMap((t) => [0, 2, 4].flatMap((k) => { const [x, z] = t[k] as Pt; return [x, t[k + 1] as number, z] })), 3)); g.computeVertexNormals(); return g
}
/** badan cembung dari poligon datar di antara dua ketinggian, untuk tabrakan */
export const cembung = (P: Pt[], y0: number, y1: number) => new Float32Array(P.flatMap(([x, z]) => [x, y0, z, x, y1, z]))

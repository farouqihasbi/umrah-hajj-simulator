import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Rail } from '../../data/haramVertikal'
import type { Pt } from '../../config/haram'

/**
 * Tembok batu putih tangga luar Masjidil Haram, bentuknya dari foto (docs/RISET-TANGGA.md F1, F2, F5): tembok pejal setinggi pinggang dengan bibir atas dan bawah, pasangan panel persegi
 * cekung yang diselingi motif silang, dan tiang berpuncak silinder pendek beralur. Ukurannya dari foto dengan tinggi orang sebagai penggaris (PERKIRAAN). Sulur di dalam panel tidak dibuat.
 * Dipakai juga, dengan tinggi lain, untuk tembok lubang tangga basemen: di sana gayanya PERKIRAAN, disamakan dengan tangga luar di sebelahnya.
 */
export const TEMBOK = { h: 1.05, tebal: 0.22, bawah: 0.3, petak: 1.5, jarakTiang: 4.6 } as const
export interface Tembok { putih: THREE.BufferGeometry; cekung: THREE.BufferGeometry }

const box = (z0: number, z1: number, y0: number, y1: number, w: number) => new THREE.BoxGeometry(w, y1 - y0, z1 - z0).translate(0, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed()
const V = (x: number, y: number) => new THREE.Vector2(x, y)
/** muka tembok sepanjang `L` dengan `n` pasang panel berlubang, setebal 4 cm, di sisi `s` */
function muka(L: number, n: number, s: number, h: number): THREE.BufferGeometry {
  const y0 = 0.02, y1 = h - 0.12, a = y0 + 0.17, b = y1 - 0.15, m = (a + b) / 2, shape = new THREE.Shape([V(0, y0), V(L, y0), V(L, y1), V(0, y1)])
  if (L / n > 0.9) for (let i = 0; i < n; i++) {
    const c = ((i + 0.5) * L) / n, k = Math.min(1, L / n / TEMBOK.petak), p = (...q: [number, number][]) => shape.holes.push(new THREE.Path(q.map(([x, y]) => V(c + x * k, y))))
    for (const t of [-1, 1]) p([t * 0.2, a], [t * 0.58, a], [t * 0.58, b], [t * 0.2, b])
    p([-0.13, b], [0.13, b], [0, m + 0.07]); p([-0.13, a], [0.13, a], [0, m - 0.07])
  }
  // bidang extrude (x, y) → (z, y); sisi kiri dicerminkan supaya mukanya menghadap ke luar
  const penuh = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }).attributes.position.array, dalam = s > 0 ? 0.04 : 0, isi: number[] = []
  // muka yang menempel di badan tembok tidak pernah terlihat: dibuang
  for (let i = 0; i < penuh.length; i += 9) if ([2, 5, 8].some((k) => Math.abs(penuh[i + k] - dalam) > 1e-6)) for (let k = 0; k < 9; k++) isi.push(penuh[i + k])
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(isi, 3))
  return g.rotateY(-Math.PI / 2).applyMatrix4(new THREE.Matrix4().makeTranslation(s > 0 ? TEMBOK.tebal / 2 + 0.04 : -TEMBOK.tebal / 2, 0, 0))
}
/** satu ruas tembok dari `a` ke `b`; di ruas miring panelnya ikut miring */
function ruas(r: Rail, h: number): { putih: THREE.BufferGeometry[]; cekung: THREE.BufferGeometry[] } {
  const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), k = (r.yb - r.ya) / L, n = Math.max(1, Math.round(L / TEMBOK.petak)), { tebal: t, bawah } = TEMBOK
  const M = new THREE.Matrix4().makeRotationY(Math.atan2(r.b[0] - r.a[0], r.b[1] - r.a[1])).setPosition(r.a[0], r.ya, r.a[1]), miring = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, k, 0, 0, 0, 1, 0, 0, 0, 0, 1)
  const taruh = (g: THREE.BufferGeometry) => { g.deleteAttribute('uv'); g.applyMatrix4(miring).applyMatrix4(M); g.deleteAttribute('normal'); g.computeVertexNormals(); return g }
  return {
    putih: [box(0, L, h - 0.12, h, t + 0.16), box(0, L, h - 0.17, h - 0.12, t + 0.1), box(0, L, -bawah, 0.02, t + 0.12), muka(L, n, 1, h), muka(L, n, -1, h)].map(taruh),
    cekung: [box(0, L, 0, h - 0.13, t)].map(taruh),
  }
}
/** tiang berpuncak silinder beralur */
function tiang([x, z]: Pt, y: number, ry: number, h: number): THREE.BufferGeometry[] {
  const { bawah } = TEMBOK, puncak = (r0: number, r1: number, t: number, at: number, tutup = false, n = 8) => new THREE.CylinderGeometry(r1, r0, t, n, 1, !tutup).translate(0, at + t / 2, 0)
  return [new THREE.BoxGeometry(0.4, h + bawah + 0.06, 0.4).translate(0, (h - bawah + 0.06) / 2, 0), new THREE.BoxGeometry(0.48, 0.08, 0.48).translate(0, h + 0.08, 0), puncak(0.09, 0.09, 0.06, h + 0.12), puncak(0.11, 0.16, 0.2, h + 0.18), puncak(0.16, 0.08, 0.06, h + 0.38, true)]
    .map((g) => { const q = g.toNonIndexed(); q.deleteAttribute('uv'); q.deleteAttribute('normal'); q.rotateY(ry).translate(x, y, z); q.computeVertexNormals(); return q })
}
/** titik tiang: ujung tiap ruas (yang berimpit cukup satu), dan di antaranya pada ruas yang panjang */
export function tiangTembok(list: Rail[]): { p: Pt; y: number; ry: number }[] {
  const out: { p: Pt; y: number; ry: number }[] = []
  for (const r of list) {
    const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), n = Math.max(1, Math.round(L / TEMBOK.jarakTiang))
    for (let i = 0; i <= n; i++) {
      const t = i / n, p: Pt = [r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1] + (r.b[1] - r.a[1]) * t], y = r.ya + (r.yb - r.ya) * t
      if (!out.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 0.45 && Math.abs(q.y - y) < 0.5)) out.push({ p, y, ry: Math.atan2(r.b[0] - r.a[0], r.b[1] - r.a[1]) })
    }
  }
  return out
}
export function tembokBatu(list: Rail[], h: number = TEMBOK.h): Tembok {
  const parts = list.map((r) => ruas(r, h))
  return { putih: mergeGeometries([...parts.flatMap((p) => p.putih), ...tiangTembok(list).flatMap((t) => tiang(t.p, t.y, t.ry, h))])!, cekung: mergeGeometries(parts.flatMap((p) => p.cekung))! }
}
/** pegangan tangan bulat di dinding, `h` di atas garisnya, dengan braket ke dinding di sebelah +x garis itu (a → b = +z) sejauh `masuk` */
export function reling(list: Rail[], h: number, masuk: number): THREE.BufferGeometry {
  return mergeGeometries(list.flatMap((r) => {
    const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), dy = r.yb - r.ya, D = Math.hypot(L, dy), n = Math.max(2, Math.round(L / 1.6))
    const M = new THREE.Matrix4().makeRotationY(Math.atan2(r.b[0] - r.a[0], r.b[1] - r.a[1])).setPosition(r.a[0], r.ya + h, r.a[1])
    const batang = new THREE.CylinderGeometry(0.028, 0.028, D, 8).rotateX(Math.PI / 2 - Math.atan2(dy, L)).translate(0, dy / 2, L / 2)
    // braket pertama dan terakhir di ujung batang, sekaligus menutupnya ke dinding
    const braket = Array.from({ length: n + 1 }, (_, i) => { const t = 0.01 + (0.98 * i) / n; return new THREE.BoxGeometry(masuk, 0.035, 0.05).translate(masuk / 2, dy * t - 0.02, L * t) })
    return [batang, ...braket].map((g) => { const q = g.toNonIndexed(); q.deleteAttribute('uv'); return q.applyMatrix4(M) })
  }))!
}

import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DEPAN_MINUM, LEBAR_MINUM, MINUM, keranMinum } from '../../config/tempatMinum'

/** bintang: jari-jari `r`, setengah lebar pita penghubungnya `b`, tebal garis `g` (meter; PERKIRAAN dari F1) */
export const BINTANG = { r: 0.29, b: 0.085, g: 0.026 } as const
type P = [number, number]
/**
 * Motif di sepanjang `n` pelat, sebagai garis patah (x, y) dengan y = 0 di sumbu motif. Digambar sendiri dari susunan di foto: tiap bintang = satu persegi tegak dan satu persegi miring;
 * sisi persegi miring diteruskan bersilang di kiri-kanan bintang menjadi pita datar ke bintang berikutnya.
 */
export function garisBintang(n: number, petak: number): P[][] {
  const { r, b } = BINTANG, k = r / Math.SQRT2, L = n * petak, out: P[][] = []
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * petak; out.push([[c - k, -k], [c + k, -k], [c + k, k], [c - k, k], [c - k, -k]]) }
  for (const s of [1, -1]) out.push([[0, -s * b], ...Array.from({ length: n }, (_, i): P[] => { const c = (i + 0.5) * petak; return [[c - r - b, -s * b], [c, s * r], [c + r + b, -s * b]] }).flat(), [L, -s * b]])
  return out
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed()
/** garis patah → pita datar menghadap +z; ujung tiap ruas dilebihkan setengah tebal supaya sudutnya tertutup */
function pita(garis: P[][], y: number, z: number): THREE.BufferGeometry {
  const v: number[] = [], w = BINTANG.g / 2
  for (const g of garis) for (let i = 1; i < g.length; i++) {
    const [ax, ay] = g[i - 1], [bx, by] = g[i], l = Math.hypot(bx - ax, by - ay), ux = ((bx - ax) / l) * w, uy = ((by - ay) / l) * w
    const A = [ax - ux + uy, ay - uy - ux], B = [bx + ux + uy, by + uy - ux], C = [bx + ux - uy, by + uy + ux], D = [ax - ux - uy, ay - uy + ux]
    for (const q of [A, B, C, A, C, D]) v.push(q[0] - LEBAR_MINUM / 2, q[1] + y, z)
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals()
  return geo
}
/** tinggi sumbu motif: di tengah muka tembok di atas pijakan */
export const SUMBU_MOTIF = (MINUM.pijak.h + MINUM.h) / 2
/** bagian-bagian tempat minum dalam sumbu lokal (x sepanjang tembok, +z ke arah orang yang minum) */
export function tempatMinum(): Record<'batu' | 'garis' | 'cekung' | 'logam', THREE.BufferGeometry> {
  const { n, petak, tanpaKeran, tebal, pijak, h, sandaran } = MINUM, L = LEBAR_MINUM / 2, d = tebal / 2, x0 = -L + tanpaKeran * petak, dinding = 0.12, belakang = -d + 0.2
  const batu = [
    box(-L, L, 0, pijak.h, -d, DEPAN_MINUM), // pijakan
    box(-L, L, pijak.h, h, d - dinding, d), box(-L, L, pijak.h, h, -d, belakang), // muka depan dan belakang
    box(-L, x0, pijak.h, h, belakang, d - dinding), box(L - dinding, L, pijak.h, h, belakang, d - dinding), // bagian kiri yang tertutup dan ujung kanan
    box(x0, L, h, sandaran, -d, belakang), // sandaran keran
  ]
  // nat pelat: garis tipis yang sedikit lebih gelap, ikut warna cekungan
  const nat = Array.from({ length: n - 1 }, (_, i) => -L + (i + 1) * petak).flatMap((x) => [box(x - 0.006, x + 0.006, pijak.h, h, d, d + 0.003), box(x - 0.006, x + 0.006, 0, pijak.h, DEPAN_MINUM, DEPAN_MINUM + 0.003), ...(x > x0 ? [box(x - 0.006, x + 0.006, h, sandaran, belakang, belakang + 0.003)] : [])])
  const keran = keranMinum().flatMap((x) => [
    box(x - 0.09, x + 0.09, h + 0.13, h + 0.16, belakang, belakang + 0.09), // pelindung
    new THREE.CylinderGeometry(0.018, 0.018, 0.15, 6).rotateX(Math.PI / 2).translate(x, h + 0.09, belakang + 0.075).toNonIndexed(),
    new THREE.CylinderGeometry(0.016, 0.016, 0.07, 6).translate(x, h + 0.055, belakang + 0.14).toNonIndexed(),
  ])
  const muka = pita(garisBintang(n, petak), SUMBU_MOTIF, d + 0.006)
  const alas = new THREE.PlaneGeometry(L * 2, 0.03).toNonIndexed().translate(0, pijak.h + 0.015, d + 0.006)
  return {
    batu: mergeGeometries(batu)!, cekung: mergeGeometries([box(x0, L - dinding, pijak.h, h - 0.16, belakang, d - dinding), ...nat])!, logam: mergeGeometries(keran)!,
    // dengan garis gelap di pertemuan tembok dan pijakan; muka belakang memakai motif yang sama (tidak tampak di foto)
    garis: mergeGeometries([muka, muka.clone().rotateY(Math.PI), alas].map((g) => { g.deleteAttribute('uv'); return g }))!,
  }
}

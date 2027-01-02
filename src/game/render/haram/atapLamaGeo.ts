import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BLOK, KARPET, LUBANG, POLOS, SALURAN, TEPI, blokPolos, cungkupAtap, type KotakAtap } from '../../config/atapLama'
import { ROOF_Y } from '../../config/atap'
import { MAIN_OUTER, fromFahd, inPoly, isMasaaSide, type Pt } from '../../config/haram'
import type { Karpet } from '../../data/atapLama'

/** Bentuk perlengkapan atap masjid lama, digambar sendiri; satu geometri berwarna untuk semua benda, satu untuk karpet */
const WARNA = { batu: '#cfcabd', putih: '#e9e6dd', krem: '#e2d3b8', gelap: '#3f4447', kaca: '#5b676c', mesin: '#b9bcbb', saluran: '#7d7f7e' } as const
const beri = (g: THREE.BufferGeometry, c: string) => { const w = new THREE.Color(c), n = g.attributes.position.count, v = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.set([w.r, w.g, w.b], i * 3); return g.setAttribute('color', new THREE.BufferAttribute(v, 3)) }
type Bagian = [w: number, h: number, d: number, x: number, y: number, z: number, c: keyof typeof WARNA]
/** kumpulan balok dalam sumbu lokal sebuah kotak, lalu ditaruh di atap */
const taruh = (k: KotakAtap, isi: Bagian[]) => isi.map(([w, h, d, x, y, z, c]) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed(); g.deleteAttribute('uv'); return beri(g.rotateY(k.ry).translate(k.x, ROOF_Y, k.z), WARNA[c]) })

/** lubang cahaya: bibir batu berpenutup, kaca gelap sedikit di bawahnya, dan rangka penahannya */
export const lubang = (k: KotakAtap) => {
  const { bibir: t, h } = LUBANG, isi: Bagian[] = []
  for (const s of [-1, 1]) isi.push([k.hw * 2, h, t, 0, 0, s * (k.hd - t / 2), 'batu'], [t, h, (k.hd - t) * 2, s * (k.hw - t / 2), 0, 0, 'batu'])
  isi.push([(k.hw - t) * 2, 0.05, (k.hd - t) * 2, 0, h - 0.45, 0, 'kaca'])
  const p = k.hd > k.hw, L = p ? k.hd : k.hw, n = Math.round(L), l = ((p ? k.hw : k.hd) - t) * 2
  for (let i = 1; i < n; i++) { const s = -L + (2 * L * i) / n; isi.push(p ? [l, 0.14, 0.09, 0, h - 0.4, s, 'gelap'] : [0.09, 0.14, l, s, h - 0.4, 0, 'gelap']) }
  return taruh(k, isi)
}
/** blok mesin: badan putih berpelipit dengan deret kipas pendingin di atapnya */
export const blok = (k: KotakAtap) => {
  const H = BLOK.h, isi: Bagian[] = [[k.hw * 2, H, k.hd * 2, 0, 0, 0, 'putih'], [k.hw * 2 + 0.3, 0.3, k.hd * 2 + 0.3, 0, H - 0.02, 0, 'putih']]
  const nx = Math.floor((k.hw * 2 - 4) / 4.2), nz = Math.min(3, Math.floor((k.hd * 2 - 3) / 4.2))
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -k.hw + 3.5 + i * 4.2, z = -k.hd + 3.2 + j * 4.2; isi.push([2.6, 1.3, 2.6, x, H + 0.28, z, 'mesin'], [1.9, 0.12, 1.9, x, H + 1.56, z, 'gelap']) }
  // pintu dan kisi udara di sisi yang menghadap sumbu sayap
  for (const s of [-1, 1]) { isi.push([1.6, 2.3, 0.08, 0, 0, s * (k.hd + 0.03), 'gelap']); for (const x of [-0.6, 0.6]) isi.push([3, 0.9, 0.08, x * k.hw, H - 1.7, s * (k.hd + 0.03), 'mesin']) }
  return taruh(k, isi)
}
/** blok polos krem berpelipit, dengan pintu kecil di sisi yang menghadap cincin */
const polos = (k: KotakAtap) => taruh(k, [[k.hw * 2, POLOS.h, k.hd * 2, 0, 0, 0, 'putih'], [k.hw * 2 + 0.24, 0.26, k.hd * 2 + 0.24, 0, POLOS.h - 0.02, 0, 'krem'], [1.3, 2.2, 0.08, k.hw * 0.5, 0, k.hd + 0.03, 'gelap'], [1.3, 2.2, 0.08, -k.hw * 0.5, 0, -k.hd - 0.03, 'gelap']])
/** cungkup: pelat datar di atas delapan tiang, menaungi lubang berdinding rendah */
const cungkup = (k: KotakAtap) => {
  const t = 0.3, h = POLOS.tembok, H = POLOS.cungkup, isi: Bagian[] = [[k.hw * 2, 0.35, k.hd * 2, 0, H - 0.35, 0, 'krem'], [k.hw * 2 - 1.4, 0.02, k.hd * 2 - 1.4, 0, 0.02, 0, 'kaca']]
  for (const s of [-1, 1]) { isi.push([k.hw * 2 - 0.6, h, t, 0, 0, s * (k.hd - 0.45), 'batu'], [t, h, k.hd * 2 - 1.2, s * (k.hw - 0.45), 0, 0, 'batu']); for (const x of [-1, -1 / 3, 1 / 3, 1]) isi.push([0.34, H - 0.35 - h, 0.34, x * (k.hw - 0.45), h, s * (k.hd - 0.45), 'krem']) }
  return taruh(k, isi)
}
/** saluran air berkisi, rata dengan lantai */
const saluran = () => SALURAN.flatMap((s) => s.slice(1).map((q, i) => { const a = fromFahd(...s[i]), b = fromFahd(...q), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return taruh({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), hw: 0, hd: 0 }, [[L + 0.3, 0.025, 0.4, 0, 0, 0, 'saluran']]) }).flat())
/** tembok tepi atap di sisi dalam garis dinding; sisi Mas'a sudah berdinding sendiri */
const tepi = () => MAIN_OUTER.map((a, i): [Pt, Pt] => [a, MAIN_OUTER[(i + 1) % MAIN_OUTER.length]]).filter((r) => !isMasaaSide(r)).flatMap(([a, b]) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = inPoly(m[0] - u[1] * 0.2, m[1] + u[0] * 0.2, MAIN_OUTER) ? 1 : -1, { tebal: t, h, tutup } = TEPI
  const k = { x: m[0] - (u[1] * s * t) / 2, z: m[1] + (u[0] * s * t) / 2, ry: -Math.atan2(u[1], u[0]), hw: 0, hd: 0 }
  return taruh(k, [[L + t, h, t, 0, 0, 0, 'batu'], [L + t, tutup, t + 0.12, 0, h, 0, 'krem']])
})
export const bendaAtap = (lubangs: KotakAtap[], bloks: KotakAtap[]) => mergeGeometries([...lubangs.flatMap(lubang), ...bloks.flatMap(blok), ...blokPolos().flatMap(polos), ...cungkupAtap().flatMap(cungkup), ...saluran(), ...tepi()])!

/** karpet: busur datar; terang hijaunya sedikit berbeda di tiap ruas supaya tidak seperti satu cat */
export function karpetGeo(list: Karpet[]): THREE.BufferGeometry {
  const pos: number[] = [], warna: number[] = [], w = new THREE.Color(), y = ROOF_Y + 0.02
  list.forEach(({ r, t0, t1 }, k) => {
    const n = Math.max(1, Math.round(((t1 - t0) * r) / 9)), a = r - KARPET.lebar / 2, b = r + KARPET.lebar / 2, f = 0.88 + ((k * 37) % 11) / 50
    w.set('#4b7d58').multiplyScalar(f)
    for (let i = 0; i < n; i++) { const p = t0 + ((t1 - t0) * i) / n, q = t0 + ((t1 - t0) * (i + 1)) / n, P = (R: number, t: number) => [Math.cos(t) * R, y, Math.sin(t) * R]; pos.push(...P(a, p), ...P(b, q), ...P(b, p), ...P(a, p), ...P(a, q), ...P(b, q)); for (let j = 0; j < 6; j++) warna.push(w.r, w.g, w.b) }
  })
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(warna, 3)); g.computeVertexNormals(); return g
}

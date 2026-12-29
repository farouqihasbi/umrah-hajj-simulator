import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LAMPU_UTARA, TOILET_H, TOILET_UTARA, lampuUtara, type Toilet } from '../../config/pelataranUtara'
import { kaRy, kutub } from '../../config/perluasanDasar'

/** Bangunan toilet dan tiang lampu pelataran utara (config/pelataranUtara.ts), digambar sendiri; satu geometri berwarna */
const WARNA = { batu: '#d9cfb6', lis: '#ebe5d6', gelap: '#2b3234', kaca: '#6f8f9b', logam: '#8c9194', pria: '#2f5f8a', wanita: '#8a3f62', lampu: '#f3ecd6' } as const
type B = [w: number, h: number, d: number, x: number, y: number, z: number, c: keyof typeof WARNA]
/** balok-balok dalam sumbu lokal (+z ke arah pintu) lalu ditaruh di titiknya */
const taruh = (isi: B[], x: number, z: number, ry: number) => isi.map(([w, h, d, a, y, b, c]) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(a, y + h / 2, b).toNonIndexed(); g.deleteAttribute('uv')
  const n = g.attributes.position.count, v = new Float32Array(n * 3), k = new THREE.Color(WARNA[c]); for (let i = 0; i < n; i++) v.set([k.r, k.g, k.b], i * 3)
  return g.setAttribute('color', new THREE.BufferAttribute(v, 3)).rotateY(ry).translate(x, 0, z)
})
/** arah hadap pintunya */
export const ryToilet = (q: Toilet) => kaRy(q.a) + (q.pintu < 0 ? 0 : Math.PI)
/** dinding batu rendah beratap kaca; di ujung berpintu ada relung dengan dua pintu turun, bertanda warna di atasnya */
export function toilet(q: Toilet) {
  const { hw: w, hd: d } = q, H = TOILET_H, m = 2.2, isi: B[] = [
    [w * 2, 1.35, d * 2 - m, 0, 0, -m / 2, 'batu'], [w * 2 + 0.25, 0.14, d * 2 - m + 0.25, 0, 1.35, -m / 2, 'lis'],
    [w * 2 - 0.8, 0.75, d * 2 - m - 0.8, 0, 1.49, -m / 2, 'kaca'], [w * 2 + 0.1, 0.2, d * 2 + 0.1, 0, H - 0.2, 0, 'lis'],
    [0.5, H - 0.2, m, -w + 0.25, 0, d - m / 2, 'batu'], [0.5, H - 0.2, m, w - 0.25, 0, d - m / 2, 'batu'], [0.6, H - 0.2, m, 0, 0, d - m / 2, 'batu'],
    [w * 2 - 0.9, H - 0.3, 0.1, 0, 0, d - m + 0.05, 'gelap'], [w * 2, 0.5, 0.12, 0, H - 0.62, d + 0.02, q.wanita ? 'wanita' : 'pria'],
  ]
  const n = Math.round(d / 1.6); for (let i = 0; i <= n; i++) { const z = -d + 0.3 + ((d * 2 - m - 0.6) * i) / n; for (const s of [-1, 1]) isi.push([0.14, 0.9, 0.14, s * (w - 0.35), 1.45, z, 'logam']) }
  const [x, z] = kutub(q.r, q.a); return taruh(isi, x, z, ryToilet(q))
}
const lampu = ([x, z]: [number, number]) => { const h = LAMPU_UTARA.h; return taruh([[0.9, 0.8, 0.9, 0, 0, 0, 'lis'], [0.28, h, 0.28, 0, 0.8, 0, 'logam'], [3.4, 0.16, 0.16, 0, h + 0.5, 0, 'logam'], [1.2, 0.18, 0.6, -1.3, h + 0.32, 0.1, 'lampu'], [1.2, 0.18, 0.6, 1.3, h + 0.32, 0.1, 'lampu']], x, z, Math.atan2(x, z)) }
export const bendaPelataran = () => mergeGeometries([...TOILET_UTARA.flatMap(toilet), ...lampuUtara().flatMap(lampu)])!

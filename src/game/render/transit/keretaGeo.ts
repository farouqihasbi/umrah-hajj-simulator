import * as THREE from 'three'

/** penampang gerbong (z, y) dari sisi satu ke sisi lain lewat atap, lebar 3 m; bentuk rekaan, bukan tiruan kereta tertentu */
const PENAMPANG: [number, number][] = [[-1.32, 0.35], [-1.5, 0.75], [-1.5, 2.55], [-1.4, 3.05], [-1.12, 3.42], [-0.6, 3.64], [0, 3.7], [0.6, 3.64], [1.12, 3.42], [1.4, 3.05], [1.5, 2.55], [1.5, 0.75], [1.32, 0.35]]
/** hidung kereta: [jarak dari badan (m), sisa tinggi, sisa lebar] */
const HIDUNG: [number, number, number][] = [[0, 1, 1], [0.9, 0.985, 0.99], [1.9, 0.9, 0.95], [2.9, 0.72, 0.86], [3.8, 0.5, 0.72], [4.4, 0.32, 0.52], [4.6, 0.2, 0.3]]
const PUTIH = new THREE.Color('#f3f1ea'), KACA = new THREE.Color('#1b2730')

/** badan kereta sepanjang sumbu x dari `x0` (ujung hidung) sampai `x1`, berpusat di z = 0; kaca depan sudah diwarnai di titiknya */
export function badanKereta(x0: number, x1: number): THREE.BufferGeometry {
  const badan = x0 + HIDUNG[HIDUNG.length - 1][0], pos: number[] = [], col: number[] = [], idx: number[] = [], n = PENAMPANG.length
  const irisan = [...[...HIDUNG].reverse().map(([d, h, w]) => ({ x: badan - d, h, w })), { x: x1, h: 1, w: 1 }]
  irisan.forEach(({ x, h, w }, i) => PENAMPANG.forEach(([z, y], k) => {
    pos.push(x, 0.35 + (y - 0.35) * h, z * w)
    const c = i >= 2 && i <= 4 && k >= 3 && k <= n - 4 ? KACA : PUTIH
    col.push(c.r, c.g, c.b)
  }))
  for (let i = 0; i + 1 < irisan.length; i++) for (let k = 0; k + 1 < n; k++) { const a = i * n + k; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n) }
  // tutup kedua ujung
  for (const [i, balik] of [[0, false], [irisan.length - 1, true]] as const) for (let k = 1; k + 1 < n; k++) { const a = i * n; idx.push(a, a + (balik ? k : k + 1), a + (balik ? k + 1 : k)) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

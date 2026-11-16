import * as THREE from 'three'

/**
 * Salin sebuah atribut titik menjadi larik pecahan tersendiri, apa pun cara penyimpanannya di berkas.
 * Atribut dari GLB bisa berselang-seling dengan atribut lain dalam satu penyangga (InterleavedBufferAttribute);
 * `.array` pada atribut seperti itu adalah seluruh penyangga, bukan data atribut ini, jadi harus dibaca per komponen.
 */
export function floatCopy(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.BufferAttribute {
  const n = a.itemSize, out = new Float32Array(a.count * n)
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = a.getComponent(i, k)
  return new THREE.BufferAttribute(out, n)
}

import * as THREE from 'three'
import { HH } from '../../config/haram'
import { PETA_LANTAI, petaPantulan } from '../../data/pantulanLantai'
import type { Quality } from '../../state/store'

/**
 * Lantai marmer yang dipoles di ruang salat lantai dasar: pantulan lampu plafon dan tiang dihitung di shader lantai dari satu peta kecil
 * (data/pantulanLantai.ts). Sinar pandang dipantulkan di lantai, ditelusuri mendatar melewati tiang, lalu mengenai plafon; adegan tidak digambar dua kali.
 * Orang, karpet, pagar dan lengkungan tidak ikut terpantul.
 */
/** jumlah langkah penelusuran tiang; 0 = hanya lampu plafon, null = tanpa pantulan */
export const KILAP_LANGKAH: Record<Quality, number | null> = { lite: null, low: 0, medium: 12, high: 16, ultra: 16 }
/** lebar peta dalam titik; peta kecil cukup bila tiang tidak ditelusuri */
export const ukuranPeta = (q: Quality) => (KILAP_LANGKAH[q] ? 2048 : 1024)

const peta = new Map<number, THREE.DataTexture>()
function teksturPeta(n: number) {
  let t = peta.get(n)
  if (!t) {
    t = new THREE.DataTexture(petaPantulan(n), n, n, THREE.RGFormat, THREE.UnsignedByteType)
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true
    peta.set(n, t)
  }
  return t
}
/** warna yang dipantulkan: celah lampu, tiang, dan ruang di antara lengkungan yang jauh; siang dan malam */
const warna = (lampu: number[], tiang: number[], jauh: number[]) => { const c = ([a, b, d]: number[]) => new THREE.Color(a, b, d); return { lampu: c(lampu), tiang: c(tiang), jauh: c(jauh) } }
const SIANG = warna([1.35, 1.27, 1.1], [1.05, 1.01, 0.92], [0.62, 0.59, 0.52]), MALAM = warna([1.4, 1.12, 0.72], [0.85, 0.66, 0.4], [0.3, 0.24, 0.16])
/** warna alas tiang setinggi 0,45 m, sebagai bagian dari warna tiangnya: marmer hitam di bangunan lama, marmer putih berlubang hawa di sayap Raja Fahd */
export const ALAS = { lama: 0.08, sayap: 0.6 } as const
const u = { uPeta: { value: null as THREE.Texture | null }, uKotak: { value: new THREE.Vector4(PETA_LANTAI.x, PETA_LANTAI.z, 1 / PETA_LANTAI.size, 1) }, uLampu: { value: SIANG.lampu }, uTiang: { value: SIANG.tiang }, uJauh: { value: SIANG.jauh } }
export function setKilapMalam(malam: boolean) { const c = malam ? MALAM : SIANG; u.uLampu.value = c.lampu; u.uTiang.value = c.tiang; u.uJauh.value = c.jauh }

const fragment = (n: number, alas: number) => `
  {
    vec3 kv = vKilap - cameraPosition; float kd = length(kv), turun = max(-kv.y / kd, .015), datar = length(kv.xz) / kd;
    vec2 arah = kv.xz / max(length(kv.xz), 1e-4), k0 = (vKilap.xz - uKotak.xy) * uKotak.z; float skala = uKotak.z, res = uKotak.w, landai = datar / turun, jarak = ${HH.ceil.toFixed(2)} * landai;
    // di dalam ruangan yang terpantul plafonnya, bukan langit dari peta lingkungan
    outgoingLight -= .85 * reflectedLight.indirectSpecular;
    // teduh di kaki tiang
    outgoingLight *= 1. - .45 * textureLod(uPeta, k0, log2(max(1.2 * res, 1.))).g;
    float tembus = 1.; vec3 pantul = vec3(0.);
    ${n ? `float s = .22, x = .22;
    for (int i = 0; i < ${n}; i++) {
      if (x > jarak) break;
      float a = min(1., textureLod(uPeta, k0 + arah * x * skala, log2(max(s * .3 * res, 1.))).g * 1.25);
      // tinggi titik tiang yang terpantul = x / landai
      pantul += tembus * a * uTiang * mix(${alas.toFixed(2)}, .85 + .15 * min(x / jarak, 1.), smoothstep(.35, .55, x / landai)); tembus *= 1. - a;
      s *= 1.23; x += s;
    }` : ''}
    // lengkungan di antara tiang menutup plafon yang jauh
    float buka = exp(-jarak / 26.), r = textureLod(uPeta, k0 + arah * jarak * skala, log2(max((.10 + .035 * jarak) * res, 1.))).r;
    pantul += tembus * mix(uJauh, uLampu * (r * r * 1.3 + .08), buka);
    // tanpa tiang (Rendah) pantulannya dilemahkan supaya lantai tidak pucat merata
    float licin = ${n ? '1.' : '.55'} * (.24 + .56 * pow(1. - turun, 2.6)) * smoothstep(.75, .25, roughnessFactor);
    outgoingLight = mix(outgoingLight, pantul, licin);
  }
`
/** bahan lantai mengilap dari bahan lantai interior_haram.glb; Sangat ringan memakai bahan aslinya */
export function lantaiKilap(src: THREE.MeshStandardMaterial, q: Quality, alas: number = ALAS.lama): THREE.MeshStandardMaterial {
  const n = KILAP_LANGKAH[q]
  if (n === null) return src
  const m = src.clone(), lebar = ukuranPeta(q)
  m.onBeforeCompile = (sh) => {
    u.uPeta.value = teksturPeta(lebar); u.uKotak.value.w = lebar / PETA_LANTAI.size
    Object.assign(sh.uniforms, u)
    sh.vertexShader = 'varying vec3 vKilap;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vKilap = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = 'varying vec3 vKilap; uniform sampler2D uPeta; uniform vec4 uKotak; uniform vec3 uLampu, uTiang, uJauh;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', fragment(n, alas) + '\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => `kilap:${n}:${alas}`
  return m
}

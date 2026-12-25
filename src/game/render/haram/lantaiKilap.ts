import * as THREE from 'three'
import type { Quality } from '../../state/store'
import { FLOOR_MAP, floorMap } from '../../data/haramLantai'

/**
 * Lantai marmer yang dipoles: pantulan lampu plafon dan tiang dihitung di GPU dari satu peta kecil yang dilihat dari atas (data/haramLantai.ts),
 * tanpa menggambar adegan dua kali. Sinar pandang dipantulkan di lantai, ditelusuri mendatar melewati tiang, lalu mengenai plafon.
 * - Sedang dan Tinggi: pantulan tiang dan lampu; Rendah: pantulan lampu saja; Sangat ringan: tanpa pantulan.
 * Orang, karpet dan pagar tidak ikut terpantul.
 */
export const KILAP_LANGKAH: Record<Quality, number> = { lite: 0, low: 0, medium: 10, high: 14 }
const maps = new Map<number, THREE.DataTexture>()
function mapTexture(n: number) {
  let t = maps.get(n)
  if (!t) {
    t = new THREE.DataTexture(floorMap(n), n, n, THREE.RGFormat, THREE.UnsignedByteType)
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true
    maps.set(n, t)
  }
  return t
}
/** cahaya yang dipantulkan: plafon dan tiang, siang dan malam */
const SIANG = { lampu: new THREE.Color(1.25, 1.18, 1.02), tiang: new THREE.Color(0.50, 0.48, 0.44) }, MALAM = { lampu: new THREE.Color(1.15, 0.98, 0.72), tiang: new THREE.Color(0.34, 0.28, 0.19) }
const u = { uPeta: { value: null as THREE.Texture | null }, uKotak: { value: new THREE.Vector4(FLOOR_MAP.x, FLOOR_MAP.z, 1 / FLOOR_MAP.size, 1) }, uLampu: { value: SIANG.lampu }, uTiang: { value: SIANG.tiang }, uMalam: { value: 0 } }
export function setKilapNight(night: boolean) { const c = night ? MALAM : SIANG; u.uLampu.value = c.lampu; u.uTiang.value = c.tiang; u.uMalam.value = night ? 1 : 0 }

const fragment = (n: number) => `
  {
    vec3 kv = vKilap - cameraPosition; float kd = length(kv), turun = max(-kv.y / kd, .015), datar = length(kv.xz) / kd;
    vec2 arah = kv.xz / max(length(kv.xz), 1e-4), k0 = (vKilap.xz - uKotak.xy) * uKotak.z; float skala = uKotak.z, res = uKotak.w, landai = datar / turun, jarak = 8.8 * landai;
    // teduh di kaki tiang, dan lantai sedikit lebih terang di bawah lampu
    vec2 dekat = textureLod(uPeta, k0, log2(max(1.6 * res, 1.))).rg;
    outgoingLight *= (1. - .55 * dekat.g) * mix(.90 + .30 * dekat.r, .78 + .75 * dekat.r, uMalam);
    float tembus = 1.; vec3 pantul = vec3(0.);
    ${n ? `float s = .32, x = .32;
    for (int i = 0; i < ${n}; i++) {
      if (x > jarak) break;
      float g = textureLod(uPeta, k0 + arah * x * skala, log2(max(s * .7 * res, 1.))).g, a = min(1., g * 1.25);
      pantul += tembus * a * uTiang * (.62 + .5 * min(x / landai / 8.8, 1.)); tembus *= 1. - a;
      s *= 1.28; x += s;
    }` : ''}
    // lengkungan di antara tiang menutup plafon yang jauh
    float buka = exp(-jarak / 26.);
    float r = textureLod(uPeta, k0 + arah * jarak * skala, log2(max((.10 + .035 * jarak) * res, 1.))).r;
    pantul += tembus * mix(uTiang * .8, uLampu * (r * r * 1.25 + .06), buka);
    float licin = .12 + .60 * pow(1. - turun, 4.5);
    outgoingLight = mix(outgoingLight, pantul, licin * smoothstep(.62, .22, roughnessFactor));
  }
`
/** bahan lantai mengilap dari bahan `lantai` di perlengkapan_haram.glb; disusun ulang bila kualitas berganti */
export function polishedFloor(src: THREE.MeshStandardMaterial, q: Quality): THREE.MeshStandardMaterial {
  const m = src.clone(), n = KILAP_LANGKAH[q]
  // pantulan langit dari peta lingkungan hampir dimatikan: di dalam ruang yang terpantul adalah plafonnya
  m.envMapIntensity = 0.15; m.vertexColors = false; m.userData = { noBrick: true }
  if (q === 'lite') return m
  const size = q === 'low' ? 1024 : 2048
  u.uPeta.value = mapTexture(size); u.uKotak.value.w = size / FLOOR_MAP.size
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = 'varying vec3 vKilap;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vKilap = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = 'varying vec3 vKilap; uniform sampler2D uPeta; uniform vec4 uKotak; uniform vec3 uLampu, uTiang; uniform float uMalam;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', fragment(n) + '\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => `kilap:${n}`
  return m
}

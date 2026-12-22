import * as THREE from 'three'

/**
 * Rincian permukaan yang dihitung di shader (tanpa berkas tekstur, tanpa UV): tenunan handuk pada kain ihram, serat halus pada hijab,
 * helai pada rambut, dan rona hangat pada kulit. Pola menempel pada bentuk diam model (`position`), jadi ikut bergerak bersama kain.
 * Rincian memudar menurut jarak supaya tidak berkedip dari jauh.
 */
type Kind = 'cloth' | 'veil' | 'hair' | 'skin'
const KIND: Record<string, Kind> = {
  cloth: 'cloth', vest: 'cloth', pack: 'cloth', flag: 'veil', hijab: 'veil', hair: 'hair', skin: 'skin', torso: 'skin', armU_L: 'skin', armU_R: 'skin', armLo: 'skin', hip: 'skin', leg: 'skin', foot: 'skin',
}
const NOISE = `
varying vec3 vRest;
float fh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float fn3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z);
}
vec3 bumpy(vec3 pos, vec3 n, float h) {
  vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}
`
// h = tinggi permukaan (meter); shade = pengali warna
const BODY: Record<Kind, string> = {
  cloth: `float near_ = 1. - smoothstep(.0008, .0030, px); float big = fn3(vRest * 34.);
    float loop = fn3(vRest * vec3(520., 420., 520.)); h = (loop * .0011 * near_ + big * .0016); shade = 1. - .10 * (1. - loop) * near_ - .05 * (1. - big);`,
  veil: `float near_ = 1. - smoothstep(.0005, .0020, px); float big = fn3(vRest * 26.);
    float weave = sin(vRest.x * 2600. + vRest.z * 2600.) * sin(vRest.y * 2600.); h = weave * .00012 * near_ + big * .0014; shade = 1. - .05 * (1. - big) + .03 * weave * near_;`,
  hair: `float near_ = 1. - smoothstep(.0010, .0040, px); float an = atan(vRest.x, -vRest.z);
    float strand = fn3(vec3(an * 46., vRest.y * 26., length(vRest.xz) * 40.)) * .6 + fn3(vec3(an * 120., vRest.y * 40., 3.)) * .4;
    h = strand * .0024 * near_; shade = .62 + .85 * strand * near_ + .38 * (1. - near_);`,
  skin: `float near_ = 1. - smoothstep(.0008, .0035, px); float big = fn3(vRest * 30.), pore = fn3(vRest * 640.);
    h = pore * .00022 * near_; shade = .95 + .08 * big - .03 * pore * near_;`,
}

/** pasang rincian permukaan menurut nama bahan model; bahan lain (kartu, tali) dibiarkan */
export function dressMaterial(m: THREE.MeshStandardMaterial, name: string) {
  m.userData.noBrick = true
  const kind = KIND[name]
  if (!kind) return m
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position;')
    sh.fragmentShader = NOISE + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n  float h = 0., shade = 1.;\n  { float px = length(fwidth(vRest)); ${BODY[kind]} }\n  diffuseColor.rgb *= shade;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = bumpy(-vViewPosition, normal, h);')
      // cahaya yang menembus kulit di tepi dan sisi teduh; kain tipis juga sedikit meneruskan cahaya
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  { float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.); totalEmissiveRadiance += diffuseColor.rgb * ${kind === 'skin' ? 'vec3(.09, .035, .02) * (1. + 1.5 * rim)' : kind === 'hair' ? 'vec3(.02)' : 'vec3(.05) * (1. + rim)'}; }`)
  }
  m.customProgramCacheKey = () => 'person:' + kind
  return m
}

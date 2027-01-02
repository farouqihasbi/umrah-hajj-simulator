import * as THREE from 'three'
import { assetUrl } from '../../config/build'
import { fitTexture } from '../hemat'
import { drapeOf, swayGlsl } from './sway'

/**
 * Rincian permukaan yang dihitung di shader: anyaman handuk pada kain ihram, serat halus pada hijab, rajutan kopiah, kulit sabuk,
 * helai pada rambut, dan rona hangat pada kulit. Pola menempel pada bentuk diam model (`position`), jadi ikut bergerak bersama kain.
 * Rincian memudar menurut jarak supaya tidak berkedip dari jauh, dan ikut menipis di tempat kainnya terjepit (sujud, rukuk) supaya tidak menjadi bercak gelap.
 */
type Kind = 'cloth' | 'towel' | 'gamis' | 'fringe' | 'knit' | 'leather' | 'veil' | 'hair' | 'skin'
const KIND: Record<string, Kind> = {
  cloth: 'cloth', vest: 'cloth', pack: 'cloth', flag: 'veil', hijab: 'veil', hair: 'hair', skin: 'skin', torso: 'skin', armU_L: 'skin', armU_R: 'skin', armLo: 'skin', hip: 'skin', leg: 'skin', foot: 'skin',
  fringe: 'fringe', kopiah: 'knit', belt: 'leather', sandal: 'leather',
}
/** simpul busana yang lipatan, jahitan dan kerutnya dipanggang ke gambar (tools/blender/build_human.py: bake_folds) */
export const VEIL_NODES = ['hijab_travel', 'hijab_short', 'hijab', 'hijab_square', 'hijab_waist', 'hijab_long'] as const
export const FOLD_NODES = ['izar', 'rida', 'rida_idtiba', 'robe_m', 'robe_f', ...VEIL_NODES] as const
type FoldNode = (typeof FOLD_NODES)[number]
const isFold = (n: string): n is FoldNode => (FOLD_NODES as readonly string[]).includes(n)
export const foldUrl = (node: FoldNode) => assetUrl(`/assets/characters/lipatan_${node}.webp`)
/** satu wadah tekstur per simpul, dipakai bersama semua tokoh. Selama gambarnya belum tiba, isinya gambar polos (tanpa lipatan tambahan) */
const folds = new Map<FoldNode, { value: THREE.Texture }>()
let _flat: THREE.DataTexture | null = null
function foldMap(node: FoldNode) {
  let u = folds.get(node)
  if (u) return u
  if (!_flat) { _flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); _flat.needsUpdate = true }
  folds.set(node, (u = { value: _flat }))
  const box = u
  new THREE.TextureLoader().load(foldUrl(node), (t) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; fitTexture(t); box.value = t }, undefined, () => { /* tanpa gambarnya, lipatan dari bentuknya saja */ })
  return box
}
/** tinggi kancing gamis (m); sama dengan BUTTONS di build_human.py */
const BUTTONS = [1.352, 1.292, 1.232, 1.172]
const NOISE = `
varying vec3 vRest;
float fh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float fn3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// luas segitiga yang sebenarnya, bukan bayangannya searah n: di lipatan sujud keduanya bisa hampir tegak lurus dan reliefnya menjadi garis gelap
vec3 bumpy(vec3 pos, vec3 n, float h) {
  vec3 sx = dFdx(pos), sy = dFdy(pos), area = cross(sx, sy);
  return normalize(length(area) * n - sign(dot(area, n)) * (dFdx(h) * cross(sy, n) + dFdy(h) * cross(n, sx)));
}
`
/** arah permukaan dari gambar lipatan; kerangka singgungnya dihitung dari UV di layar, sama dengan saat memanggang */
const FOLD = `
uniform sampler2D tFold;
vec3 folded(vec3 pos, vec3 n, vec2 uv, vec2 d, float face) {
  vec3 q0 = dFdx(pos), q1 = dFdy(pos); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 a = cross(q1, n), b = cross(n, q0), t = a * s0.x + b * s1.x, u = a * s0.y + b * s1.y;
  float k = max(dot(t, t), dot(u, u)); k = k == 0. ? 0. : face * inversesqrt(k);
  return normalize(t * d.x * k + u * d.y * k + n * sqrt(max(.04, 1. - dot(d, d))));
}
`
/**
 * abaya di balik hijab tidak digambar, mulai 5 cm di atas tepi hijabnya (`hem`, pada pose diam `p`): bahu dan lengannya menembus hijab saat rukuk dan sujud.
 * Tepi hijab panjang naik di samping sampai siku; angkanya mengikuti tepi hijab panjang di tools/rhino/jamaah.py.
 */
export const UNDER_HIJAB = (p: string, hem: string) => `if (${p}.y > ${hem} + .05 + (${hem} < .9 ? .03 + .225 * smoothstep(.115, .205, abs(${p}.x)) : 0.)) discard;`
/**
 * lapisan dalam digambar 5 cm lebih dalam supaya tidak menembus kain luarnya saat pinggul terlipat (rukuk, sujud, duduk). Hanya urutan gambarnya yang berubah,
 * bentuknya di layar tetap. `at` = 0..1 per titik. Dipakai hanya bila di baliknya tidak ada kulit yang ikut digambar.
 */
export const sink = (at: string) => `#include <project_vertex>\n  { vec4 q = projectionMatrix * (mvPosition - vec4(0., 0., .05 * ${at}, 0.)); gl_Position.z = q.z / q.w * gl_Position.w; }`
/** izar di balik rida, dan abaya di balik tepi hijab; lengan abaya tidak ikut, karena di baliknya ada tangan */
const INNER: Partial<Record<FoldNode, string>> = {
  izar: 'smoothstep(.72, .88, position.y)',
  robe_f: 'smoothstep(uHem - .04, uHem + .04, position.y) * (1. - smoothstep(.13, .18, abs(position.x)))',
}
// h = tinggi permukaan (meter); shade = pengali warna
/** buku tengah, buku ujung dan ujung tiap jari kiri [ke luar, atas, ke depan] dalam milimeter dari pergelangan, lalu setengah lebar dan setengah tebal jarinya di kuku; dari tools/rhino/jari.py */
const FINGERS: [number[], number[], number[], number, number][] = [
  [[-1.7, -124.8, 32.1], [-8.3, -146.3, 33.3], [-15.9, -162.6, 34.2], 6.9, 6.2], [[-3.2, -130.6, 10.3], [-12.3, -154.4, 10.4], [-21.8, -170.9, 10.6], 7, 6.3],
  [[-5.3, -124.3, -11.7], [-15.2, -145.5, -12.7], [-25.8, -160.7, -13.3], 6.6, 6], [[-6.4, -108.5, -31.9], [-15, -124.8, -33.7], [-24.6, -136.9, -35.1], 5.7, 5.2],
  [[-7, -52, 39], [-6.5, -79, 51.5], [-6, -101, 58], 8.8, 7.4],
]
/** kuku dan garis buku jari, dilukis di permukaan kulit dari letak titiknya pada pose diam; kiri dan kanan cerminan */
const NAILS = (() => {
  const P = ([x, y, z]: number[]) => new THREE.Vector3(232 + x, 846 + y, 28 + z).multiplyScalar(0.001), v = (a: THREE.Vector3) => `vec3(${a.toArray().map((q) => q.toFixed(5)).join(', ')})`
  return `vec3 hp = vec3(abs(vRest.x), vRest.yz);` + FINGERS.map(([a, b, c, w, t]) => {
    const A = P(a), B = P(b), C = P(c), dir = C.clone().sub(B).normalize(), side = new THREE.Vector3(0, 0, 1).addScaledVector(dir, -dir.z).normalize(), back = side.clone().cross(dir).normalize()
    if (back.x < 0) back.negate()
    const at = B.clone().lerp(C, 0.78).addScaledVector(back, t * 0.001), shaft = B.clone().sub(A).normalize()
    return ` { vec3 q = hp - ${v(at)}; vec2 u = vec2(dot(q, ${v(side)}) / ${(w * 0.00078).toFixed(5)}, dot(q, ${v(dir)}) / .0066); float up = smoothstep(-.0045, -.0025, dot(q, ${v(back)})), e = pow(abs(u.x), 2.6) + pow(abs(u.y), 3.2), aa = px * 260.;
      float nail = up * (1. - smoothstep(1. - aa, 1. + aa, e)), rim = up * exp(-pow((e - 1.08) / .22, 2.)) * near_, free_ = smoothstep(.72, .86, u.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .82 + mix(vec3(.16, .085, .075), vec3(.24, .21, .18), free_), nail * .75); shade *= 1. - .22 * rim; h = mix(h, .0006, nail);
      float j1 = dot(hp - ${v(B)}, ${v(dir)}), j2 = dot(hp - ${v(A)}, ${v(shaft)}), near2 = 1. - smoothstep(.010, .012, length(hp - ${v(B)})), near3 = 1. - smoothstep(.010, .012, length(hp - ${v(A)}));
      shade *= 1. - .16 * near_ * (near2 * exp(-pow(j1 / .0009, 2.)) + near3 * (exp(-pow((j2 - .0016) / .0008, 2.)) + exp(-pow((j2 + .0016) / .0008, 2.)))); }`
  }).join('')
})()

const BODY: Record<Kind, string> = {
  cloth: `float near_ = 1. - smoothstep(.0008, .0030, px); float big = fn3(vRest * 34.);
    float loop = fn3(vRest * vec3(520., 420., 520.)); h = (loop * .0011 * near_ + big * .0016); shade = 1. - .10 * (1. - loop) * near_ - .05 * (1. - big);`,
  // handuk ihram: anyaman keranjang (petak 8 cm berisi empat rusuk, arahnya berselang-seling) yang dipasang serong, ditambah bulu handuk
  towel: `float near_ = 1. - smoothstep(.0008, .0030, px), mid = 1. - smoothstep(.0030, .0085, px);
    float rr = length(vRest.xz), an = atan(vRest.z, -vRest.x); vec2 c = vec2(an * .2, vRest.y - rr * smoothstep(1.08, 1.36, vRest.y) * .9);
    c = vec2(c.x + c.y, c.y - c.x) * .7071 / .080; vec2 b = floor(c), f = c - b;
    bool alt = mod(b.x + b.y, 2.) < 1.; float t = alt ? f.x : f.y, o = alt ? f.y : f.x;
    float rib = pow(.5 - .5 * cos(t * 25.1327), .55) * smoothstep(0., .10, min(o, 1. - o)) * smoothstep(.0, .06, 3.1416 - abs(an));
    float loop = fn3(vRest * vec3(520., 420., 520.)), big = fn3(vRest * 34.);
    h = rib * .0007 * mid + loop * .0007 * near_ + big * .0010; shade = 1. - .05 * (1. - rib) * mid - .07 * (1. - loop) * near_ - .03 * (1. - big);`,
  // gamis pria: kain katun halus dengan empat kancing gelap di belahan dada
  gamis: `float near_ = 1. - smoothstep(.0005, .0020, px); float big = fn3(vRest * 22.), weave = sin(vRest.x * 2400. + vRest.z * 2400.) * sin(vRest.y * 2400.);
    h = weave * .00010 * near_ + big * .0010; shade = 1. - .04 * (1. - big) + .03 * weave * near_;
    if (vRest.z > .05 && abs(vRest.x) < .02) { ${BUTTONS.map((b) => `shade *= 1. - .86 * (1. - smoothstep(.0050 - px, .0050 + px, length(vec2(vRest.x, vRest.y - ${b.toFixed(3)}))));`).join(' ')} }`,
  // rumbai: pita dipotong menjadi untaian benang, makin ke ujung makin jarang
  fringe: `float w = fn3(vec3(floor(vFold.x / .0105) * 7.3, 1., 2.)), sl = abs(fract(vFold.x / .0105 + (w - .5) * .35 * vFold.y) - .5) * 2.;
    if (vFold.y > .12 && (sl > mix(.86, .58, vFold.y) || vFold.y > .78 + .22 * w)) discard;
    h = sin(vFold.y * 90. + w * 20.) * .0004; shade = 1. - .22 * sl * smoothstep(.05, .3, vFold.y) - .08 * w;`,
  // kopiah rajut: pita rapat di bawah, lubang rajutan berbaris di atasnya
  knit: `float mid = 1. - smoothstep(.0016, .0048, px); float an = atan(vRest.x, vRest.z + .004) / 6.2832; float up = smoothstep(1.641, 1.646, vRest.y);
    float row = (vRest.y < 1.67 ? vRest.y : 1.70 - length(vRest.xz) * .55) / .0085; vec2 c = vec2(an * 58. + .5 * mod(floor(row), 2.), row); vec2 f = fract(c) - .5;
    float hole = 1. - smoothstep(.16, .34, length(f * vec2(1., 1.15))); float rib = .5 + .5 * sin(vRest.y * 1100.);
    float gr = exp(-pow((vRest.y - 1.643) / .0016, 2.));
    h = (up * (1. - hole) * .0016 + (1. - up) * rib * .0005 - gr * .001) * mid; shade = 1. - .50 * up * hole * mid - .10 * up * (1. - mid) - .10 * (1. - up) * rib * mid - .25 * gr * mid;`,
  leather: `float near_ = 1. - smoothstep(.0008, .0030, px); float big = fn3(vRest * 40.), g = fn3(vRest * 420.); h = g * .0003 * near_; shade = .84 + .20 * big - .08 * g * near_;`,
  veil: `float near_ = 1. - smoothstep(.0005, .0020, px); float big = fn3(vRest * 26.);
    float weave = sin(vRest.x * 2600. + vRest.z * 2600.) * sin(vRest.y * 2600.); h = weave * .00012 * near_ + big * .0014; shade = 1. - .05 * (1. - big) + .03 * weave * near_;`,
  hair: `float near_ = 1. - smoothstep(.0010, .0040, px); float an = atan(vRest.x, -vRest.z);
    float strand = fn3(vec3(an * 46., vRest.y * 26., length(vRest.xz) * 40.)) * .6 + fn3(vec3(an * 120., vRest.y * 40., 3.)) * .4;
    h = strand * .0024 * near_; shade = .62 + .85 * strand * near_ + .38 * (1. - near_);`,
  skin: `float near_ = 1. - smoothstep(.0008, .0035, px); float big = fn3(vRest * 30.), pore = fn3(vRest * 640.);
    h = pore * .00022 * near_; shade = .95 + .08 * big - .03 * pore * near_;
    if (vRest.y < .80 && vRest.y > .62 && px < .004) { ${NAILS} }`,
}

/**
 * pasang rincian permukaan menurut nama bahan model; bahan lain (kartu, tali) dibiarkan. `node` = nama simpul busananya:
 * kain ihram, gamis pria, abaya dan kerudung memakai gambar lipatannya sendiri. `hem` = tinggi tepi hijab di atas abaya (parts.ts: hijabHem).
 * `sway` = ayunan kain saat itu: sinus dan cosinus fase langkah dikali besar langkahnya (sway.ts), lalu puntiran tepi bawahnya saat berbelok (radian)
 */
export function dressMaterial(m: THREE.MeshStandardMaterial, name: string, node = '', hem = 9, sway?: { value: THREE.Vector3 }) {
  m.userData.noBrick = true
  const veil = name === 'hijab' && isFold(node), fold = (name === 'cloth' || veil) && isFold(node) ? node : null
  const kind: Kind | undefined = veil ? 'veil' : fold ? (fold === 'robe_m' ? 'gamis' : fold === 'robe_f' ? 'cloth' : 'towel') : KIND[name]
  if (!kind) return m
  const uv = !!fold || kind === 'fringe', robe = fold === 'robe_f', inner = fold && INNER[fold]
  if (kind === 'fringe') m.side = THREE.DoubleSide
  const drape = sway && (name === 'cloth' || name === 'hijab' || name === 'fringe') ? drapeOf(node) : null
  m.onBeforeCompile = (sh) => {
    if (fold) sh.uniforms.tFold = foldMap(fold)
    if (robe) sh.uniforms.uHem = { value: hem }
    sh.vertexShader = `varying vec3 vRest;\n${uv ? 'varying vec2 vFold;\n' : ''}` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n  vRest = position;${uv ? ' vFold = uv;' : ''}`)
    if (drape) {
      sh.uniforms.uSway = sway!
      sh.vertexShader = `uniform vec3 uSway;\n${swayGlsl(drape)}` + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n  vec3 swayed = position; swayAt(swayed, objectNormal, uSway.xy);`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n  transformed = swayed;${drape === 'bawah' ? ' { float g = uSway.z * smoothstep(.95, .05, position.y), c = cos(g), s = sin(g); transformed.xz = vec2(c * transformed.x + s * transformed.z, c * transformed.z - s * transformed.x); }' : ''}`)
    }
    if (inner) sh.vertexShader = (robe ? 'uniform float uHem;\n' : '') + sh.vertexShader.replace('#include <project_vertex>', sink(inner))
    sh.fragmentShader = NOISE + (uv ? 'varying vec2 vFold;\n' : '') + (fold ? FOLD : '') + (robe ? 'uniform float uHem;\n' : '') + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n  ${robe ? UNDER_HIJAB('vRest', 'uHem') : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n  float h = 0., shade = 1.;\n  { float px = length(fwidth(vRest)); ${BODY[kind]} h *= min(1., length(fwidth(vViewPosition)) / px); }\n${fold ? '  vec3 fold = texture2D(tFold, vFold).xyz; shade *= mix(' + (kind === 'towel' ? '.70' : '.52') + ', 1., fold.z);\n' : ''}  diffuseColor.rgb *= shade;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fold ? '  normal = folded(-vViewPosition, normal, vFold, fold.xy * 2. - 1., faceDirection);\n' : ''}  normal = bumpy(-vViewPosition, normal, h);`)
      // cahaya yang menembus kulit di tepi dan sisi teduh; kain tipis juga sedikit meneruskan cahaya
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  { float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.); totalEmissiveRadiance += diffuseColor.rgb * ${kind === 'skin' ? 'vec3(.09, .035, .02) * (1. + 1.5 * rim)' : kind === 'hair' || kind === 'leather' ? 'vec3(.02)' : 'vec3(.05) * (1. + rim)'}; }`)
  }
  m.customProgramCacheKey = () => 'person:' + kind + (fold ? ':lipatan' : '') + (inner ? ':' + fold : '') + (drape ? ':' + drape : '')   // kain polos, kain berlipat, abaya, dan izar memakai shader berbeda
  return m
}

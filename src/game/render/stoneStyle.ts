import * as THREE from 'three'

/**
 * Gaya permukaan dunia: batu, marmer dan logam yang mendekati aslinya. Dipasang sekali pada semua MeshStandardMaterial tanpa tekstur:
 * - warna terang dan pudar (dinding, tiang, lantai): marmer berurat halus; dinding berupa panel batu lebar dengan nat tipis,
 *   lantai berupa ubin marmer yang dipoles;
 * - warna lain (tanah, aspal, karpet, kayu): butiran halus tanpa nat;
 * - emas: logam sungguhan bila ada peta lingkungan (render/SkyLight.tsx), dan cat emas pada kualitas rendah.
 * Pola dihitung dari posisi dunia, jadi tidak menambah geometri, tidak butuh UV atau berkas tekstur, dan tidak memengaruhi tabrakan.
 *
 * Aturan per material:
 * - `userData.noBrick = true` : tidak dipakai (karakter, kerumunan, penanda, benda bergerak). Namanya dipertahankan dari gaya lama.
 * - punya `map`               : tidak dipakai, kecuali `userData.brick = true` (tekstur fasad).
 * - transparan atau ber-skin  : tidak dipakai (kaca, karakter).
 */
export const SLAB = { H: 0.9, L: 1.8, TILE: 1.25 }

export function usesStone(m: THREE.MeshStandardMaterial): boolean {
  const u = m.userData ?? {}
  return !(u.noBrick || m.transparent || m.wireframe || (m.map && !u.brick))
}

const DECL = 'varying vec3 vStone;\n'
const VERT = `
  vec4 stoneP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    stoneP = instanceMatrix * stoneP;
  #endif
  vStone = (modelMatrix * stoneP).xyz;
`
const FRAG_DECL = DECL + `
float stoneRough = 0., stoneMetal = 0.;
float sh1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float sn(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(sh1(i), sh1(i + vec3(1,0,0)), f.x), mix(sh1(i + vec3(0,1,0)), sh1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sh1(i + vec3(0,0,1)), sh1(i + vec3(1,0,1)), f.x), mix(sh1(i + vec3(0,1,1)), sh1(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`
const FRAG = `
  {
    vec3 bp = vStone, bn = normalize(cross(dFdx(bp), dFdy(bp))), c = diffuseColor.rgb;
    float px = length(fwidth(bp)), mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, .001);
    float stone = smoothstep(.62, .45, sat) * smoothstep(.16, .34, mx), gold = smoothstep(.70, .84, sat) * step(c.b * 4., c.r) * step(c.b, c.g) * step(.4, c.r);
    float floorish = step(.6, abs(bn.y));
    float near1 = 1. - smoothstep(.02, .14, px);                       // urat dan butiran hilang dari jauh supaya tidak berkedip
    float cloud = sn(bp * .8), fine = near1 > .01 ? sn(bp * 14.) : .5;
    // nat: panel dinding berselang-seling, atau ubin lantai
    vec2 q; vec2 size;
    if (floorish > .5) { size = vec2(${SLAB.TILE.toFixed(3)}); q = bp.xz / size; }
    else { size = vec2(${SLAB.L.toFixed(3)}, ${SLAB.H.toFixed(3)}); q = vec2(abs(bn.x) > abs(bn.z) ? bp.z : bp.x, bp.y) / size; q.x += .5 * mod(floor(q.y), 2.); }
    vec2 d = (.5 - abs(fract(q) - .5)) * size, w = fwidth(q) * size;
    vec2 a = 1. - smoothstep(vec2(.004), vec2(.006) + w * 1.2, d);
    float seam = max(a.x, a.y) * (1. - smoothstep(.10, .5, max(w.x, w.y))) * min(1., .010 / max(max(w.x, w.y), .010) + .25);
    // urat marmer: garis tipis yang berkelok, tiap panel sedikit berbeda warna
    float tone = sh1(vec3(floor(q), floorish * 7. + 1.)), v = 0.;
    if (near1 > .01) { vec3 vp = bp * .9 + tone * 9.; float n = sn(vp + 1.6 * sn(vp * 1.9)); v = pow(1. - abs(n * 2. - 1.), 14.) * near1; }
    vec3 marble = c * (.965 + .05 * tone + .035 * (cloud - .5) + .02 * (fine - .5)) * mix(vec3(1.), vec3(.80, .81, .83), v * .55);
    marble *= mix(vec3(1.), vec3(.66, .64, .60), seam);
    vec3 plain = c * (.93 + .10 * cloud + .08 * (fine - .5) * near1);
    diffuseColor.rgb = mix(mix(plain, marble, stone), c, gold);
    // pangkal dinding sedikit lebih teduh, seperti kotoran dan bayangan yang menumpuk di sudut
    if (floorish < .5) diffuseColor.rgb *= mix(.90, 1., smoothstep(0., .7, abs(bp.y)));
    stoneRough = mix(mix(.86, .97, fine), mix(.42, .22, floorish) + .10 * fine + .35 * seam, stone);
    stoneMetal = gold;
  }
`

/** Sangat ringan: hanya beda warna tiap panel dan natnya, tanpa urat dan butiran (bagian yang paling mahal dihitung per titik gambar) */
const FRAG_PLAIN = `
  {
    vec3 bp = vStone, bn = normalize(cross(dFdx(bp), dFdy(bp))), c = diffuseColor.rgb;
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, .001);
    float stone = smoothstep(.62, .45, sat) * smoothstep(.16, .34, mx), gold = smoothstep(.70, .84, sat) * step(c.b * 4., c.r) * step(c.b, c.g) * step(.4, c.r);
    float floorish = step(.6, abs(bn.y));
    vec2 size = floorish > .5 ? vec2(${SLAB.TILE.toFixed(3)}) : vec2(${SLAB.L.toFixed(3)}, ${SLAB.H.toFixed(3)});
    vec2 q = (floorish > .5 ? bp.xz : vec2(abs(bn.x) > abs(bn.z) ? bp.z : bp.x, bp.y)) / size;
    if (floorish < .5) q.x += .5 * mod(floor(q.y), 2.);
    vec2 d = (.5 - abs(fract(q) - .5)) * size, w = fwidth(q) * size, a = 1. - smoothstep(vec2(.004), vec2(.006) + w * 1.2, d);
    float seam = max(a.x, a.y) * (1. - smoothstep(.10, .5, max(w.x, w.y))) * min(1., .010 / max(max(w.x, w.y), .010) + .25);
    vec3 marble = c * (.965 + .05 * sh1(vec3(floor(q), floorish * 7. + 1.))) * mix(vec3(1.), vec3(.66, .64, .60), seam);
    diffuseColor.rgb = mix(mix(c * .97, marble, stone), c, gold);
    if (floorish < .5) diffuseColor.rgb *= mix(.90, 1., smoothstep(0., .7, abs(bp.y)));
    stoneRough = mix(.92, mix(.47, .27, floorish), stone);
    stoneMetal = gold;
  }
`
let plain = false
/** dipasang sebelum bahan dikompilasi; bahan yang sudah jadi perlu `needsUpdate` (render/hemat.ts) */
export const setStonePlain = (v: boolean) => { plain = v }

let installed = false
/** pasang gaya batu pada semua MeshStandardMaterial (termasuk turunannya). Aman dipanggil berkali-kali. */
export function installStoneStyle() {
  if (installed) return
  installed = true
  const proto = THREE.MeshStandardMaterial.prototype as THREE.MeshStandardMaterial & { onBeforeCompile: THREE.Material['onBeforeCompile'] }
  proto.onBeforeCompile = function (this: THREE.MeshStandardMaterial, shader, _renderer) {
    void _renderer
    const skinned = (shader as unknown as { skinning?: boolean }).skinning === true || /#define USE_SKINNING/.test(shader.vertexShader)
    if (!usesStone(this) || skinned) return
    shader.vertexShader = DECL + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT)
    shader.fragmentShader = FRAG_DECL + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (plain ? FRAG_PLAIN : FRAG))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(stoneRough, .30, stoneMetal);')
      // tanpa peta lingkungan logam tampak hitam, jadi emas digambar sebagai cat mengilap
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  #ifdef USE_ENVMAP\n  metalnessFactor = max(min(metalnessFactor, .9), stoneMetal * .85);\n  #else\n  metalnessFactor = min(metalnessFactor, .08);\n  #endif')
  }
  proto.customProgramCacheKey = function (this: THREE.MeshStandardMaterial) { return 'stone:' + usesStone(this) + (plain ? ':polos' : '') }
}

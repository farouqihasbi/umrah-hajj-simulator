import * as THREE from 'three'
import { SAF } from '../config/saf'

/**
 * Gaya permukaan dunia: batu, marmer dan logam yang mendekati aslinya. Dipasang sekali pada semua MeshStandardMaterial tanpa tekstur:
 * - warna terang dan pudar (dinding, tiang, lantai): marmer berurat halus; dinding berupa panel batu lebar dengan nat tipis,
 *   lantai berupa ubin marmer yang dipoles;
 * - warna lain (tanah, aspal, karpet, kayu): butiran halus tanpa nat;
 * - emas: logam sungguhan bila ada peta lingkungan (render/SkyLight.tsx), dan cat emas pada kualitas rendah.
 * Pola dihitung dari posisi dunia, jadi tidak menambah geometri, tidak butuh UV atau berkas tekstur, dan tidak memengaruhi tabrakan.
 *
 * Aturan per material:
 * - `userData.lantai`         : lantai marmer Masjidil Haram, 'saf' (lembar melingkar menghadap Ka'bah dengan pita saf) atau 'pelataran'
 *   (lembar lurus dengan garis gelap berjarak). Teksturnya, bila ada, diganti pola ini.
 * - `userData.noBrick = true` : tidak dipakai (karakter, kerumunan, penanda, benda bergerak). Namanya dipertahankan dari gaya lama.
 * - punya `map`               : tidak dipakai, kecuali `userData.brick = true` (tekstur fasad).
 * - `userData.sorot` = 0..1   : malam hari ikut disorot lampu (lihat SOROT di bawah), juga untuk bahan yang bertekstur atau `noBrick`.
 * - transparan atau ber-skin  : tidak dipakai (kaca, karakter).
 */
export const SLAB = { H: 0.9, L: 1.8, TILE: 1.25 }

export function usesStone(m: THREE.MeshStandardMaterial): boolean {
  const u = m.userData ?? {}
  return !!u.lantai || !(u.noBrick || m.transparent || m.wireframe || (m.map && !u.brick))
}

/** marmer putih Thassos, tanpa gambar: warna semua lantai marmer Masjidil Haram */
export const FLOOR = { color: '#f7f7f5', roughness: 0.25 }
/** jenis lantai marmer yang polanya digambar per titik gambar (config/saf.ts); kosong = ubin biasa */
export type Lantai = 'saf' | 'pelataran'
const f = (v: number) => v.toFixed(4)
/**
 * Isi blok `lantai`: q = nomor lembar, size = ukuran lembar, w = lebar satu titik gambar di lantai (m) ke dua arah lembar, seam = sambungan,
 * band = pita berwarna. `cov` = bagian titik gambar yang tertutup garis selebar 2h, jadi garis memudar dari jauh dan tidak berkedip.
 */
const POLA: Record<Lantai, string> = {
  // lebar titik gambar dihitung dari posisi, bukan dari sudut: sudut melompat di belakang Ka'bah
  saf: `
      vec2 rel = bp.xz - vec2(${f(SAF.centre[0])}, ${f(SAF.centre[1])}); float r = length(rel); vec2 er = rel / max(r, .001);
      float k = (r - ${f(SAF.first)}) / ${f(SAF.pitch)}, g = floor(k / ${f(SAF.group)});
      float n = ${f(SAF.wide)} * max(1., floor(6.2831853 * (${f(SAF.first)} + (g + .5) * ${f(SAF.group * SAF.pitch)}) / ${f(SAF.wide * SAF.slab)} + .5));
      q = vec2((atan(rel.y, rel.x) / 6.2831853 + .5) * n, k); size = vec2(6.2831853 * r / n, ${f(SAF.pitch)});
      vec2 gx = dFdx(bp.xz), gy = dFdy(bp.xz);
      w = vec2(abs(gx.x * er.y - gx.y * er.x) + abs(gy.x * er.y - gy.y * er.x), abs(dot(gx, er)) + abs(dot(gy, er))) + 1e-4;
      vec2 d = (.5 - abs(fract(q) - .5)) * size; float on = step(${f(SAF.first - SAF.pitch / 2)}, r), far = smoothstep(.35, 1., w.y / ${f(SAF.pitch)});
      seam = max(cov(d.x, mod(floor(q.x + .5), ${f(SAF.wide)}) < .5 ? .008 : .0025, w.x) * (1. - smoothstep(.12, .5, w.x)), cov(abs(d.y - ${f(SAF.strip / 2)} * on), .0025, w.y) * (1. - far));
      band = mix(cov(d.y, ${f(SAF.strip / 2)}, w.y), ${f(SAF.strip / SAF.pitch)}, far) * on;
      // tiap potong pita punya warna sendiri: persik, krem, atau putih berurat abu-abu
      float bit = sh1(vec3(floor(q.x), floor(q.y + .5), 3.)); bandCol = mix(vec3(.78, .50, .31), vec3(.70, .55, .40), smoothstep(.25, .6, bit)); bandCol = mix(bandCol, vec3(.62, .60, .56), step(.72, bit));
      if (w.y < .03) bandCol *= .72 + .5 * sn(vec3(q.x * 9., r * 60., bit * 40.));`,
  pelataran: `
      size = vec2(1.2, .6); q = bp.xz / size; w = fwidth(bp.xz) + 1e-4;
      vec2 d = (.5 - abs(fract(q) - .5)) * size, far = smoothstep(vec2(.12), vec2(.5), w / size);
      seam = max(cov(d.x, .003, w.x) * (1. - far.x), cov(d.y, .003, w.y) * (1. - far.y));
      vec2 e = (.5 - abs(fract(bp.xz / vec2(14.4, 9.6)) - .5)) * vec2(14.4, 9.6); band = max(cov(e.x, .03, w.x), cov(e.y, .03, w.y)); bandCol = vec3(.13, .13, .125);`,
}
/** lembar marmer putih: ganti warna `c` dan kilap; `urat` = dengan urat halus (tidak dipakai di Sangat ringan) */
const lantai = (jenis: Lantai, urat: boolean) => `
  {
    vec3 bp = vStone, c = diffuse, bandCol = vec3(1.); vec2 q, size, w; float seam, band;
    {${POLA[jenis]}
    }
    float tone = sh1(vec3(floor(q), 1.)), px = max(w.x, w.y), v = 0.;
    ${urat ? 'if (px < .12) { vec3 vp = bp * .9 + tone * 9.; float m = sn(vp + 1.6 * sn(vp * 1.9)); v = pow(1. - abs(m * 2. - 1.), 18.) * (1. - smoothstep(.02, .12, px)) * step(.55, fract(tone * 7.)); }' : ''}
    c *= (.955 + .06 * tone) * mix(vec3(1.), vec3(.80, .80, .80), v * .5);
    c = mix(c, bandCol, band); c *= mix(1., .42, seam);
    diffuseColor.rgb = c; stoneRough = .20 + .10 * tone + .35 * seam; stoneMetal = 0.;
  }
`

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
/** bagian selang selebar w di jarak d yang tertutup garis setengah lebar h */
float cov(float d, float h, float w) { return clamp((min(d + w * .5, h) - max(d - w * .5, -h)) / w, 0., 1.); }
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

/**
 * Lampu sorot malam: bahan bertanda `userData.sorot` (0..1) ikut menyala sebesar warnanya sendiri, jadi pola batunya tetap terlihat dan tidak perlu lampu tambahan.
 * Paling terang di kaki dinding dan melembut ke atas, seperti disorot dari pelataran. Nilainya satu untuk semua bahan dan diatur menurut waktu (render/GameCanvas.tsx).
 */
const SOROT = { value: 0 }
export const setSorot = (v: number) => { SOROT.value = v }
/** terang sorot tiap waktu: penuh malam dan Isya, separuh saat langit masih terang, mati saat lampu padam */
export const sorotFor = (lamps: boolean, dusk: boolean) => (lamps ? (dusk ? 0.45 : 1) : 0)
const SOROT_WARNA = 'vec3(1., .90, .74)'

let installed = false
/** pasang gaya batu pada semua MeshStandardMaterial (termasuk turunannya). Aman dipanggil berkali-kali. */
export function installStoneStyle() {
  if (installed) return
  installed = true
  const proto = THREE.MeshStandardMaterial.prototype as THREE.MeshStandardMaterial & { onBeforeCompile: THREE.Material['onBeforeCompile'] }
  proto.onBeforeCompile = function (this: THREE.MeshStandardMaterial, shader, _renderer) {
    void _renderer
    const sorot = Number(this.userData?.sorot) || 0
    if (sorot) {
      shader.uniforms.uSorot = SOROT
      shader.vertexShader = 'varying float vSorotY;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 sp = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    sp = instanceMatrix * sp;
  #endif
    vSorotY = (modelMatrix * sp).y; }`)
      shader.fragmentShader = 'uniform float uSorot;\nvarying float vSorotY;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb * ${SOROT_WARNA} * uSorot * ${sorot.toFixed(3)} * mix(1., .55, smoothstep(2., 34., vSorotY));`)
    }
    const skinned = (shader as unknown as { skinning?: boolean }).skinning === true || /#define USE_SKINNING/.test(shader.vertexShader)
    if (!usesStone(this) || skinned) return
    shader.vertexShader = DECL + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT)
    shader.fragmentShader = FRAG_DECL + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (this.userData.lantai ? lantai(this.userData.lantai, !plain) : plain ? FRAG_PLAIN : FRAG))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(stoneRough, .30, stoneMetal);')
      // tanpa peta lingkungan logam tampak hitam, jadi emas digambar sebagai cat mengilap
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  #ifdef USE_ENVMAP\n  metalnessFactor = max(min(metalnessFactor, .9), stoneMetal * .85);\n  #else\n  metalnessFactor = min(metalnessFactor, .08);\n  #endif')
  }
  proto.customProgramCacheKey = function (this: THREE.MeshStandardMaterial) { return 'stone:' + usesStone(this) + (this.userData?.lantai ?? '') + (plain ? ':polos' : '') + (this.userData?.sorot ? ':sorot' + this.userData.sorot : '') }
}

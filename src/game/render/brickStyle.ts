import * as THREE from 'three'

/**
 * Gaya dunia balok mainan untuk seluruh game, dipasang sekali pada semua MeshStandardMaterial:
 * - dinding dan bidang tegak: lapisan balok berselang-seling (tinggi BH, panjang BL) dengan garis sambungan;
 * - lantai dan bidang datar: ubin halus dengan sambungan (tanpa tonjolan, supaya jalur jalan tetap rata);
 * - bidang datar bertanda `userData.studs`: deretan stud (tonjolan bundar) yang digambar oleh shader, untuk atap dan puncak bangunan;
 * - kilap plastik: kekasaran dibatasi dan sifat logam dimatikan (emas tampil sebagai plastik kuning emas).
 * Pola dihitung dari posisi dunia, jadi tidak menambah geometri, tidak butuh UV, dan tidak memengaruhi tabrakan.
 *
 * Aturan per material:
 * - `userData.noBrick = true`  : tidak dipakai (benda bergerak, kerumunan, penanda).
 * - punya `map`                : tidak dipakai, kecuali `userData.brick = true` (tekstur fasad).
 * - transparan atau ber-skin   : tidak dipakai (kaca, karakter).
 */
export const BRICK = { BH: 0.4, BL: 1.6, TILE: 1.25, STUD: 0.5 }

type Mode = 'off' | 'brick' | 'studs'
function modeOf(m: THREE.MeshStandardMaterial): Mode {
  const u = m.userData ?? {}
  if (u.noBrick || m.transparent || m.wireframe) return 'off'
  if (m.map && !u.brick) return 'off'
  return u.studs ? 'studs' : 'brick'
}

const VERT_DECL = 'varying vec3 vBrickPos;\n'
const VERT_BODY = `
  vec4 brickP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    brickP = instanceMatrix * brickP;
  #endif
  vBrickPos = (modelMatrix * brickP).xyz;
`
const frag = (studs: boolean) => `
  {
    vec3 bp = vBrickPos;
    vec3 bn = normalize(cross(dFdx(bp), dFdy(bp)));
    float seam = 0.0, lift = 0.0;
    if (abs(bn.y) > 0.6) {
      ${studs ? `
      vec2 sq = bp.xz / ${BRICK.STUD.toFixed(3)};
      vec2 sc = fract(sq) - 0.5;
      float sr = length(sc), sw = fwidth(sq.x) + fwidth(sq.y);
      float sfade = 1.0 - smoothstep(0.25, 0.9, sw);
      float disc = 1.0 - smoothstep(0.3, 0.3 + sw, sr);
      float ring = smoothstep(0.3, 0.3 + sw, sr) - smoothstep(0.37, 0.37 + sw, sr);
      seam = ring * 0.75 * sfade;
      lift = disc * sfade * (0.05 + 0.1 * dot(sc / max(sr, 0.001), vec2(-0.7, -0.7)) * smoothstep(0.12, 0.3, sr));
      ` : `
      vec2 tq = bp.xz / ${BRICK.TILE.toFixed(3)};
      vec2 tw = fwidth(tq);
      vec2 td = 0.5 - abs(fract(tq) - 0.5);
      vec2 ta = 1.0 - smoothstep(vec2(0.0), tw * 1.5 + 0.01, td);
      seam = max(ta.x, ta.y) * (1.0 - smoothstep(0.12, 0.45, max(tw.x, tw.y))) * 0.7;
      `}
    } else {
      float u = abs(bn.x) > abs(bn.z) ? bp.z : bp.x;
      float row = bp.y / ${BRICK.BH.toFixed(3)};
      float wr = fwidth(row);
      float fr = fract(row);
      float ar = 1.0 - smoothstep(0.0, wr * 1.5 + 0.035, min(fr, 1.0 - fr));
      float uu = u / ${BRICK.BL.toFixed(3)} + 0.5 * mod(floor(row), 2.0);
      float wu = fwidth(u / ${BRICK.BL.toFixed(3)});
      float fu = fract(uu);
      float au = 1.0 - smoothstep(0.0, wu * 1.5 + 0.009, min(fu, 1.0 - fu));
      seam = max(ar, au) * (1.0 - smoothstep(0.12, 0.45, wr));
      lift = 0.035 * smoothstep(0.75, 0.95, fr) * (1.0 - smoothstep(0.12, 0.45, wr));
    }
    float bl = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
    vec3 seamCol = bl < 0.1 ? diffuseColor.rgb + 0.075 : diffuseColor.rgb * 0.68;
    diffuseColor.rgb = mix(diffuseColor.rgb, seamCol, clamp(seam, 0.0, 1.0) * 0.9) + lift;
  }
`

let installed = false
/** pasang gaya balok pada semua MeshStandardMaterial (termasuk turunannya). Aman dipanggil berkali-kali. */
export function installBrickStyle() {
  if (installed) return
  installed = true
  const proto = THREE.MeshStandardMaterial.prototype as THREE.MeshStandardMaterial & { onBeforeCompile: THREE.Material['onBeforeCompile'] }
  proto.onBeforeCompile = function (this: THREE.MeshStandardMaterial, shader, _renderer) {
    void _renderer
    const mode = modeOf(this), skinned = (shader as unknown as { skinning?: boolean }).skinning === true || /#define USE_SKINNING/.test(shader.vertexShader)
    if (mode === 'off' || skinned) return
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = min(roughnessFactor, 0.55);')
    // plastik mainan, bukan logam: tanpa peta lingkungan, bahan logam tampak gelap di sisi teduh
    shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = min(metalnessFactor, 0.08);')
    shader.vertexShader = VERT_DECL + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_BODY)
    shader.fragmentShader = VERT_DECL + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag(mode === 'studs'))
  }
  proto.customProgramCacheKey = function (this: THREE.MeshStandardMaterial) { return 'brick:' + modeOf(this) }
}

import { expect, test } from 'bun:test'
import * as THREE from 'three'
import { TIMES, timeInfo } from '../config/timeOfDay'
import { CROWD_FAR, crowdSeen } from './people/crowdLod'
import { installStoneStyle, setSorot, sorotFor } from './stoneStyle'

test('lampu sorot mati saat lampu masjid padam, dan tidak pernah lebih terang dari malam', () => {
  for (const t of TIMES) { const v = sorotFor(timeInfo(t).lamps, t === 'magrib' || t === 'subuh'); expect(v > 0).toBe(timeInfo(t).lamps); expect(v).toBeLessThanOrEqual(1) }
  expect(sorotFor(true, true)).toBeLessThan(sorotFor(true, false))
})
test('hanya bahan bertanda sorot yang ikut menyala; polanya tetap dan nilainya satu untuk semua', () => {
  installStoneStyle()
  const make = (userData: object) => {
    const m = new THREE.MeshStandardMaterial(); m.userData = userData
    const sh = { uniforms: {} as Record<string, { value: number }>, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }
    m.onBeforeCompile(sh as never, null as never); return { sh, key: m.customProgramCacheKey() }
  }
  const a = make({ sorot: 0.42 }), b = make({ noBrick: true, sorot: 0.42 }), c = make({})
  for (const { sh } of [a, b]) { expect(sh.fragmentShader).toContain('totalEmissiveRadiance += diffuseColor.rgb'); expect(sh.vertexShader).toContain('vSorotY = ') }
  expect(c.sh.fragmentShader).not.toContain('uSorot'); expect(new Set([a.key, b.key, c.key]).size).toBe(3)
  setSorot(0.7); expect(a.sh.uniforms.uSorot.value).toBe(0.7); expect(b.sh.uniforms.uSorot).toBe(a.sh.uniforms.uSorot); setSorot(0)
})
test('orang yang jauh di kawasan Haram tidak digambar, kecuali dilihat dari udara', () => {
  expect(crowdSeen(100, 2)).toBe(true); expect(crowdSeen(CROWD_FAR.d + 1, 12)).toBe(false); expect(crowdSeen(500, 60)).toBe(true)
})

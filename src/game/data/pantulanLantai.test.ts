import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { MAIN_OUTER, hallCells } from '../config/haram'
import { ALAS, KILAP_LANGKAH, lantaiKilap, ukuranPeta } from '../render/haram/lantaiKilap'
import { DECOR, hallLamps } from './haramDecor'
import { hallCoffers } from './haramInterior'
import { CELAH, PETA_LANTAI, TERANG, bacaPeta, petaPantulan } from './pantulanLantai'

describe('peta pantulan lantai', () => {
  for (const n of [1024, 2048]) test(`${n}: tiang, celah lampu dan lampu gantung ada di tempatnya`, () => {
    const m = petaPantulan(n), lampu = hallLamps()
    for (const c of hallCells()) expect(bacaPeta(m, n, ...c.p)[1], `${c.p}`).toBeGreaterThan(150)
    for (const [x, z] of lampu) expect(bacaPeta(m, n, x, z)).toEqual([TERANG.celah, 0])
    let celah = 0, balok = 0
    const lama = hallCoffers().filter((c) => !c.g)
    for (const c of lama) {
      const w = (DECOR.grid * c.s![0]) / 2, di = (t: number) => bacaPeta(m, n, c.p[0] + Math.cos(c.ry!) * w * t, c.p[2] - Math.sin(c.ry!) * w * t)[0]
      celah += di((CELAH.luar + CELAH.dalam) / 2); balok += di(0.9)
    }
    expect(lama.length).toBeGreaterThan(300); expect(celah).toBeGreaterThan(balok * 3)
    // plafon sayap Raja Fahd tidak bercelah lampu: hanya lampu gantungnya yang terang
    const sayap = hallCoffers().filter((c) => c.g && lampu.every(([x, z]) => Math.hypot(x - c.p[0], z - c.p[2]) > 3))
    expect(sayap.length).toBeGreaterThan(300)
    for (const c of sayap) expect(bacaPeta(m, n, c.p[0], c.p[2])[0]).toBe(TERANG.ukir)
  })
  test('mencakup seluruh bangunan utama', () => {
    for (const [x, z] of MAIN_OUTER) for (const v of [x - PETA_LANTAI.x, z - PETA_LANTAI.z]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(PETA_LANTAI.size) }
  })
})
describe('bahan lantai mengilap', () => {
  const src = new THREE.MeshStandardMaterial()
  test('Sangat ringan memakai bahan asli; Rendah hanya lampu dengan peta kecil', () => {
    expect(lantaiKilap(src, 'lite')).toBe(src)
    expect(KILAP_LANGKAH.low).toBe(0); expect(ukuranPeta('low')).toBeLessThan(ukuranPeta('medium'))
  })
  test('sisipan shader masuk ke tempatnya, dan bahan asli tidak berubah', () => {
    for (const q of ['low', 'medium', 'high'] as const) {
      const m = lantaiKilap(src, q), lib = THREE.ShaderLib.standard
      const sh = { uniforms: {} as Record<string, unknown>, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }
      m.onBeforeCompile(sh as never, null as never)
      expect(m).not.toBe(src); expect(sh.vertexShader).toContain('vKilap = '); expect(sh.fragmentShader).toContain('mix(outgoingLight, pantul'); expect(sh.fragmentShader.includes('for (int i = 0')).toBe(q !== 'low')
      for (const k of ['uPeta', 'uKotak', 'uLampu', 'uTiang', 'uJauh']) expect(sh.uniforms[k]).toBeDefined()
      expect(m.customProgramCacheKey()).toBe(`kilap:${KILAP_LANGKAH[q]}:${ALAS.lama}`)
    }
  })
})

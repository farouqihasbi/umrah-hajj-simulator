import { describe, expect, test } from 'bun:test'
import { MATAF_POLY, inPoly } from '../config/haram'
import { HIJR, KAABA, MAQAM } from '../config/world'
import { HARAM_SPOTS } from './haramInfo'
import { MW_GROUP_STEPS, MW_ORDER, MW_STEPS } from './mw'

describe('sesi bimbingan mutawwif', () => {
  test('penjelasan hanya memakai teks titik informasi yang sudah ada, tanpa materi baru', () => {
    const explain = MW_STEPS.filter((s) => s.id.startsWith('jl_'))
    expect(explain.length).toBe(HARAM_SPOTS.length)
    for (const s of explain) {
      const spot = HARAM_SPOTS.find((x) => `jl_${x.id}` === s.id)!
      expect(s.card).toEqual({ title: spot.title, body: spot.body, dua: spot.dua })
    }
  })
  test('urutan titik searah tawaf, mulai dari Hajar Aswad', () => {
    expect(MW_ORDER[0].id).toBe('hajar')
    const ang = MW_ORDER.map((s) => Math.atan2(-s.pos[1], s.pos[0]))
    const turn = ang.map((a) => { let d = a - ang[0]; while (d < -1e-6) d += Math.PI * 2; return d })
    for (let i = 1; i < turn.length; i++) expect(turn[i]).toBeGreaterThan(turn[i - 1])
  })
  test('tiap titik didahului langkah mengumpulkan rombongan', () => {
    for (const id of MW_GROUP_STEPS) { const i = MW_STEPS.findIndex((s) => s.id === id); expect(MW_STEPS[i].kind).toBe('task'); expect(MW_STEPS[i + 1].id).toBe(id.replace('ke_', 'jl_')) }
  })
  test('jalur rombongan tetap di pelataran dan tidak menembus Ka\'bah, Hijir Ismail, atau Maqam Ibrahim', () => {
    const c = Math.cos(KAABA.yaw), s = Math.sin(KAABA.yaw), bad: string[] = []
    for (const st of MW_STEPS.filter((x) => x.kind === 'task')) {
      for (let i = 1; i < st.route.length; i++) for (let k = 0; k <= 20; k++) {
        const x = st.route[i - 1][0] + ((st.route[i][0] - st.route[i - 1][0]) * k) / 20, z = st.route[i - 1][1] + ((st.route[i][1] - st.route[i - 1][1]) * k) / 20
        const lx = x * c - z * s, lz = x * s + z * c
        const blocked = Math.abs(lx) < KAABA.sizeX / 2 + 1 && lz < KAABA.sizeZ / 2 + 1 && lz > -(KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness + 1)
        if (blocked || Math.hypot(x - MAQAM[0], z - MAQAM[1]) < 1.6 || !inPoly(x, z, MATAF_POLY)) bad.push(`${st.id}#${i}`)
      }
    }
    expect([...new Set(bad)]).toEqual([])
  })
})

import { describe, expect, test } from 'bun:test'
import { NABAWI_REF } from './nabawiRef'
import { SLIDING_DOMES } from '../render/madinah/domes'
import { MQ } from '../config/madinah'
import { HOTSPOTS, MADINAH_STEPS } from './madinahMission'

describe('rujukan Masjid Nabawi', () => {
  test('tiap bagian punya tingkat keyakinan dan catatan; id unik', () => {
    expect(new Set(NABAWI_REF.map((r) => r.id)).size).toBe(NABAWI_REF.length)
    for (const r of NABAWI_REF) { expect(['VERIFIED', 'APPROXIMATED', 'INTERPRETATIVE']).toContain(r.confidence); expect(r.note.length).toBeGreaterThan(20) }
    // hanya denah yang diambil dari data peta yang boleh disebut terverifikasi
    expect(NABAWI_REF.filter((r) => r.confidence === 'VERIFIED').map((r) => r.id)).toEqual(['footprint'])
  })
  test('27 kubah atap berada di dalam batas ruang shalat', () => {
    expect(SLIDING_DOMES.length).toBe(27)
    for (const [x, z] of SLIDING_DOMES) { expect(x - 9).toBeGreaterThan(MQ.x0); expect(x + 9).toBeLessThan(MQ.x1); expect(z - 9).toBeGreaterThan(MQ.zNorth); expect(z + 9).toBeLessThan(MQ.zWing) }
  })
  test('papan Raudhah memakai teks kartu misi yang sudah ada dan menegaskan bukan izin sungguhan', () => {
    const board = HOTSPOTS.find((h) => h.id === 'info-raudhah')
    const body = board && board.action.type === 'info' ? board.action.body : ''
    for (const id of ['izin', 'raudhah']) expect(body).toContain(MADINAH_STEPS.find((s) => s.id === id)!.card!.body)
    expect(body).toContain('bukan izin masuk Raudhah yang sebenarnya')
  })
})

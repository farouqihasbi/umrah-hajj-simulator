import { describe, expect, test } from 'bun:test'
import { RAIL_PT, ST, ST_SOLIDS, ST_TRAIN, TRAIN, segmentHit, type Pt } from '../config/rail'
import { stageOf } from '../logic/ask'
import { JAMAAH_MISSIONS } from '../logic/roles'
import { DUAS } from './duas'
import { HOTSPOTS, ZONES, exitFor, isTransit, stepsFor, type ZoneId } from './madinahMission'
import { RAIL, RAIL_STEPS, stationExit, ticketLine, trainExit } from './rail'

const inHall = ([x, z]: Pt) => Math.abs(x) < ST.hx - 0.5 && z > ST.zPlaza + 0.5 && z < ST.zEdge - 0.3
const inCar = ([x, z]: Pt) => Math.abs(x) < TRAIN.hx - 0.2 && Math.abs(z) < TRAIN.hz - 0.3

describe('Haramain Railway: misi', () => {
  test('terdaftar sebagai misi, dengan zona transit dan tahap perjalanan', () => {
    expect(stepsFor('kereta')).toBe(RAIL_STEPS)
    expect(JAMAAH_MISSIONS.some((m) => m.mode === 'kereta')).toBe(true)
    for (const z of ['stmk', 'stmd', 'kereta'] as ZoneId[]) { expect(isTransit(z)).toBe(true); expect(ZONES[z].name.length).toBeGreaterThan(5); expect(ZONES[z].bus).toBeNull() }
    expect(stageOf('kereta', 'done')).toBe('perjalanan')
  })
  test('urutan zona: stasiun Makkah → gerbong → stasiun Madinah, dan tiap perpindahan punya pintu', () => {
    const zones = RAIL_STEPS.map((s) => s.zone)
    expect([...new Set(zones)]).toEqual(['stmk', 'kereta', 'stmd'])
    expect(exitFor('stmk', 'kereta')).toBe(stationExit); expect(exitFor('kereta', 'stmd')).toBe(trainExit)
    expect(stationExit.action).toMatchObject({ type: 'travel', to: 'kereta' }); expect(trainExit.action).toMatchObject({ type: 'travel', to: 'stmd' })
    expect(exitFor('stmd', 'stmd')).toBeNull()
  })
  test('id langkah unik; langkah menunggu punya lama; doa yang dirujuk ada di buku doa', () => {
    expect(new Set(RAIL_STEPS.map((s) => s.id)).size).toBe(RAIL_STEPS.length)
    for (const s of RAIL_STEPS) {
      if (s.kind === 'wait') expect(s.waitSec).toBeGreaterThan(0)
      if (s.kind === 'interact') expect(s.prompt?.length).toBeGreaterThan(3)
      if (s.card?.dua) expect(DUAS[s.card.dua as keyof typeof DUAS]).toBeDefined()
    }
    expect(RAIL_STEPS.map((s) => s.id)).toContain('perjalanan')
  })
  test('tiket contoh konsisten di teks langkah, papan dan HUD', () => {
    const t = RAIL.ticket, all = RAIL_STEPS.map((s) => `${s.text} ${s.card?.body ?? ''} ${s.card?.title ?? ''}`).join(' ')
    expect(ticketLine()).toContain(`Peron ${t.platform}`); expect(ticketLine()).toContain(`Gerbong ${t.car}`); expect(ticketLine()).toContain(`Kursi ${t.seat}`); expect(ticketLine()).toContain('contoh')
    expect(all).toContain(`peron ${t.platform}`); expect(all).toContain(`kursi ${t.seat}`); expect(all).toContain(`gerbong ${t.car}`)
    expect(RAIL.about).toContain('perkiraan')
  })
})

describe('Haramain Railway: tata ruang', () => {
  test('semua titik misi di stasiun berada di dalam bangunan dan di luar dinding, perabot dan kereta', () => {
    for (const [name, p] of Object.entries(RAIL_PT)) {
      expect(inHall(p)).toBe(true)
      expect(segmentHit(p, p, ST_SOLIDS, 0.35)).toBeNull()
      expect(name.length).toBeGreaterThan(0)
    }
  })
  test('lintasan keberangkatan lurus antar-titik tanpa menembus apa pun, sampai pintu gerbong', () => {
    const pts: Pt[] = [ZONES.stmk.spawn, ...RAIL_STEPS.filter((s) => s.zone === 'stmk').flatMap((s) => s.route), stationExit.pos]
    for (let i = 1; i < pts.length; i++) expect(segmentHit(pts[i - 1], pts[i], ST_SOLIDS)).toBeNull()
  })
  test('lintasan kedatangan dari pintu gerbong sampai pelataran depan tanpa menembus apa pun', () => {
    const pts: Pt[] = [RAIL_PT.alight, ...RAIL_STEPS.filter((s) => s.zone === 'stmd').flatMap((s) => s.route)]
    for (let i = 1; i < pts.length; i++) expect(segmentHit(pts[i - 1], pts[i], ST_SOLIDS)).toBeNull()
    expect(pts[pts.length - 1]).toEqual(RAIL_PT.plaza)
  })
  test('pintu gerbong berada di peron 2, tepat di depan badan kereta', () => {
    const [tx, tz, tw, td] = ST_TRAIN, d = stationExit.pos
    expect(d[0]).toBeGreaterThan(tx - tw / 2); expect(d[0]).toBeLessThan(tx + tw / 2)
    expect(tz - td / 2 - d[1]).toBeGreaterThan(0.3); expect(tz - td / 2 - d[1]).toBeLessThan(2.5)
    expect(d[0]).toBeGreaterThan(0)
  })
  test('gerbong: kursi pemain ada di baris kursi sisi kanan, pintu dan titik masuk di dalam gerbong', () => {
    expect<number[]>([...TRAIN.rows]).toContain(TRAIN.seat[1]); expect(TRAIN.seat[0]).toBeGreaterThan(0)
    for (const p of [TRAIN.seat, TRAIN.door, TRAIN.spawn]) expect(inCar(p)).toBe(true)
    expect(TRAIN.door[1]).toBeGreaterThan(TRAIN.rows[TRAIN.rows.length - 1] + 1)
    expect(trainExit.pos).toEqual(TRAIN.door)
  })
  test('titik interaksi stasiun berada di dalam bangunan', () => {
    const hs = HOTSPOTS.filter((h) => h.zone === 'stmk' || h.zone === 'stmd')
    expect(hs.length).toBe(3)
    for (const h of hs) { expect(inHall(h.pos)).toBe(true); expect(segmentHit(h.pos, h.pos, ST_SOLIDS, 0.2)).toBeNull() }
  })
})

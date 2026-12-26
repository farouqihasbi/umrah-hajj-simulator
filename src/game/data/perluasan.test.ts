import { expect, test } from 'bun:test'
import { KA_EXT, MAIN_OUTER, distPoly, inPoly } from '../config/haram'
import { KA_INCLINES, along } from '../config/haramStairs'
import { KA_BRIDGES, KA_TOP, inKa, inVoid, kaColumns, kaHoles } from '../config/perluasan'
import { KA_LIFT, KA_Y, kutub, nearKaEsc } from '../config/perluasanDasar'
import { blockedAt } from './haramObstacles'
import { KA_WALLS, extFacade, extUpper, raArches, raColumns } from './perluasan'

test('tiang: di dalam gedung, tidak di ruang kosong, lajur eskalator, atau poros lift, dan berjarak cukup', () => {
  const c = kaColumns()
  expect(c.length).toBeGreaterThan(500)
  c.forEach(({ p }, i) => {
    expect(inKa(...p)).toBe(true); expect(inVoid(...p, 0)).toBe(false); expect(nearKaEsc(...p, 0.9, 0.9)).toBe(false)
    expect(Math.hypot(p[0] - KA_LIFT.at[0], p[1] - KA_LIFT.at[1])).toBeGreaterThan(2.5)
    for (let j = i + 1; j < c.length; j++) expect(Math.hypot(p[0] - c[j].p[0], p[1] - c[j].p[1])).toBeGreaterThan(5)
  })
})

test('kedua ujung tiap lengkung bertumpu di tiang', () => {
  const cols = raColumns()
  for (const { p, ry = 0, s } of raArches()) for (const k of [-1, 1]) {
    const x = p[0] + k * Math.cos(ry) * 5 * s![0], z = p[2] - k * Math.sin(ry) * 5 * s![0]
    expect(Math.min(...cols.map((c) => Math.hypot(c.p[0] - x, c.p[2] - z)))).toBeLessThan(0.01)
  }
})

test('lubang pelat berada di dalam gedung dan tidak saling bertumpuk', () => {
  const h = kaHoles()
  h.forEach((a, i) => { for (const p of a) { expect(inPoly(...p, KA_EXT)).toBe(true); expect(distPoly(...p, KA_EXT)).toBeGreaterThan(0.5); h.forEach((b, j) => { if (j !== i) expect(inPoly(...p, b)).toBe(false) }) } })
  for (const p of KA_TOP) expect(inPoly(...p, KA_EXT) || distPoly(...p, KA_EXT) < 0.3).toBe(true)
})

test('semua pintu dan jembatan membuka dindingnya, dan fasad luar tidak menutupinya', () => {
  expect(KA_WALLS.gaps).toHaveLength(11)
  for (const m of [...extFacade(), ...extUpper()]) for (const { o } of KA_WALLS.gaps) if (o.y0 < m.p[1] + 11 && o.y1 > m.p[1] + 1) expect(Math.hypot(m.p[0] - o.p[0], m.p[2] - o.p[1])).toBeGreaterThan(o.half)
})

test('eskalator dari lantai dasar ke lantai atas di dalam gedung; kaki dan puncaknya bisa dipijak', () => {
  expect(KA_INCLINES).toHaveLength(16)
  for (const i of KA_INCLINES) {
    expect([i.h0, i.h1]).toEqual([0, KA_Y.upper]); expect(along(i, ...i.top).t).toBeCloseTo(1)
    const L = Math.hypot(i.top[0] - i.bottom[0], i.top[1] - i.bottom[1]), u = [(i.top[0] - i.bottom[0]) / L, (i.top[1] - i.bottom[1]) / L]
    expect(blockedAt(i.bottom[0] - u[0], 0, i.bottom[1] - u[1])).toBeNull(); expect(blockedAt(i.top[0] + u[0], KA_Y.upper, i.top[1] + u[1])).toBeNull()
  }
})

test('jembatan bisa dilewati dari ujung ke ujung, dan di luar sisinya tidak ada lantai', () => {
  for (const b of KA_BRIDGES) {
    expect(inKa(...kutub(b.r1 + 2, b.a))).toBe(true); expect(inPoly(...kutub(b.r0 - 2, b.a), MAIN_OUTER)).toBe(true)
    for (let r = b.r0 - 4; r <= b.r1 + 4; r += 0.5) expect({ id: b.id, r, halang: blockedAt(...(([x, z]) => [x, KA_Y.upper, z] as [number, number, number])(kutub(r, b.a))) }).toEqual({ id: b.id, r, halang: null })
    const [x, z] = kutub((b.r0 + b.r1) / 2, b.a, 9); expect(blockedAt(x, KA_Y.upper, z)).not.toBeNull()
  }
})

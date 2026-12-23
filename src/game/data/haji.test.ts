import { describe, expect, test } from 'bun:test'
import { newMission, stepMission } from '../logic/mission'
import { HAJI_BOUNDS, HAJI_STEPS, HAJI_ZONES, isHajiZone } from './haji'
import { ZONES, stopsFor } from './madinahMission'

describe('misi manasik haji', () => {
  test('setiap langkah berada di kawasan haji yang punya halte dan rute', () => {
    for (const s of HAJI_STEPS) {
      expect(isHajiZone(s.zone)).toBe(true)
      expect(s.route.length).toBeGreaterThan(0)
      const b = HAJI_BOUNDS[s.zone as 'mina']
      for (const [x, z] of s.route) { expect(x).toBeGreaterThan(b.x0 + 10); expect(x).toBeLessThan(b.x1 - 10); expect(z).toBeGreaterThan(b.z0 + 10); expect(z).toBeLessThan(b.z1 - 10) }
    }
    for (const z of HAJI_ZONES) expect(ZONES[z].bus).not.toBeNull()
  })
  test('urutan kawasan: Mina, Arafah, Muzdalifah, Jamarat, Mina, Jamarat', () => {
    const order = HAJI_STEPS.map((s) => s.zone).filter((z, i, a) => z !== a[i - 1])
    expect(order).toEqual(['mina', 'arafah', 'muzdalifah', 'jamarat', 'mina', 'jamarat'])
  })
  test('misi selesai bila pemain menempuh semua tujuan dan naik bus antar-kawasan', () => {
    let m = newMission(), zone = 'mina', x = 0, z = 112, guard = 0, done = false
    while (!done && guard++ < 2000) {
      const t = stepMission(m, HAJI_STEPS, zone, x, z, 10, true, stopsFor(x, z))
      m = t.state
      if (t.event === 'done') { done = true; break }
      if (t.event) continue
      if (t.viaBus && t.near) { zone = HAJI_STEPS[m.index].zone; [x, z] = ZONES[zone as 'mina'].spawn; continue }
      if (t.goal) [x, z] = t.goal
    }
    expect(done).toBe(true)
  })
})

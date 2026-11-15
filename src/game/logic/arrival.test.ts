import { describe, expect, test } from 'bun:test'
import { AP_SPAWN } from '../config/airport'
import { ARRIVAL_STEPS, type ArrivalCity } from '../data/arrival'
import { ZONES, exitFor, type ZoneId } from '../data/madinahMission'
import { claim, makeBelt, newTag } from './arrival'
import { newMission, stepMission, type Pt } from './mission'

describe('bagasi', () => {
  test('label empat angka', () => {
    for (const r of [0, 0.5, 0.9999]) { const t = newTag(() => r); expect(t).toBeGreaterThanOrEqual(1000); expect(t).toBeLessThan(10000) }
  })
  test('tepat satu koper berlabel sama, semua label berbeda', () => {
    for (const tag of [1000, 1111, 4071, 9999, 1234, 5550]) {
      const belt = makeBelt(tag)
      expect(belt.filter((b) => b.tag === tag).length).toBe(1)
      expect(new Set(belt.map((b) => b.tag)).size).toBe(belt.length)
    }
  })
  test('hanya koper yang labelnya cocok bisa diambil', () => {
    const belt = makeBelt(4071), own = belt.find((b) => b.tag === 4071)!
    expect(claim(belt, own.id, 4071)).toBe('ok')
    for (const b of belt) if (b.id !== own.id) expect(claim(belt, b.id, 4071)).toBe('wrong')
    expect(claim(belt, 99, 4071)).toBe('wrong')
  })
})

/** jalankan misi dengan memindahkan pemain ke tiap titik tujuan dan melewati pintu keluar tiap zona */
function run(city: ArrivalCity) {
  const steps = ARRIVAL_STEPS[city]
  let s = newMission(), zone: ZoneId = city, pos: Pt = AP_SPAWN, luggage = false
  const zones: ZoneId[] = [zone], done: string[] = []
  for (let i = 0; i < 2000 && !s.done; i++) {
    const step = steps[s.index]
    const exit: ReturnType<typeof exitFor> = step.zone !== zone ? exitFor(zone, step.zone as ZoneId) : null
    const t = stepMission(s, steps, zone, pos[0], pos[1], 0.5, true, exit ? { [zone]: exit.pos } : {}, { taskDone: step.kind === 'task' && luggage })
    s = t.state
    if (t.finished) { done.push(t.finished.id); continue }
    if (t.viaBus && t.near && exit?.action.type === 'travel') { zone = exit.action.to; pos = exit.action.arrive ?? ZONES[zone].spawn; zones.push(zone); continue }
    if (step.kind === 'task' && t.near) { luggage = true; continue }
    if (t.goal) pos = t.goal
  }
  return { s, zones, done }
}

describe('misi kedatangan', () => {
  test('Jeddah: bandara → bus → pelataran → lobi → kamar', () => {
    const r = run('jed')
    expect(r.s.done).toBe(true)
    // sejak ada koridor lantai kamar di Tower Zamzam, lift berhenti di koridor sebelum pintu kamar
    expect(r.zones).toEqual(['jed', 'bus', 'makkah', 'zlobby', 'zkor', 'zroom'])
    expect(r.done.length).toBe(12)
  })
  test('Madinah: bandara → bus → kota → koridor → kamar', () => {
    const r = run('med')
    expect(r.s.done).toBe(true)
    // sejak ada koridor lantai kamar, lift berhenti di koridor sebelum pintu kamar
    expect(r.zones).toEqual(['med', 'bus', 'city', 'koridor', 'kamar'])
  })
  test('urutan: imigrasi sebelum bagasi, bagasi sebelum bea cukai, bus sebelum check-in', () => {
    const ids = ARRIVAL_STEPS.jed.map((x) => x.id), at = (id: string) => ids.indexOf(id)
    expect(at('imigrasi')).toBeLessThan(at('klaim'))
    expect(at('klaim')).toBeLessThan(at('beacukai'))
    expect(at('perjalanan')).toBeLessThan(at('checkin'))
  })
  test('koper tidak bisa dilewati: langkah klaim menunggu sampai koper diambil', () => {
    const steps = ARRIVAL_STEPS.jed, i = steps.findIndex((x) => x.id === 'klaim'), g = steps[i].route[0]
    const s = { ...newMission(), index: i, zone: 'jed' }
    expect(stepMission(s, steps, 'jed', g[0], g[1], 0.5, true, {}, { taskDone: false }).event).toBe(null)
    expect(stepMission(s, steps, 'jed', g[0], g[1], 0.5, true, {}, { taskDone: true }).event).toBe('advanced')
  })
})

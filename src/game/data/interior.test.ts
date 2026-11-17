import { describe, expect, test } from 'bun:test'
import { MATAF_POLY, inPoly } from '../config/haram'
import { MATAF } from '../config/world'
import { newMission, stepMission } from '../logic/mission'
import { TAWAF_MAX_R } from './haramCrowd'
import { blockedAt } from './haramObstacles'
import { INTERIOR, INTERIOR_FLOW, INTERIOR_NEXT, INTERIOR_NOTE, INTERIOR_STEPS, UPPER_Y } from './interior'

const ids = INTERIOR_STEPS.map((s) => s.id)

describe('misi Eksplorasi Interior Masjidil Haram (master prompt V3 bagian 11)', () => {
  test('sepuluh butir alur di prompt semuanya punya langkah dan urutannya tidak mundur; butir terakhir adalah pilihan di layar selesai', () => {
    expect(INTERIOR_FLOW.length).toBe(10)
    expect(ids).toEqual(['gerbang', 'papan', 'naik', 'balkon', 'turun', 'mataf', 'mutawwif'])
    let last = 0
    for (const [, id] of INTERIOR_FLOW.slice(0, -1)) { const i = ids.indexOf(id); expect(i, id).toBeGreaterThanOrEqual(last); last = i }
    expect(INTERIOR_FLOW.at(-1)![1]).toBe('selesai')
    expect(INTERIOR_NEXT.map((n) => n.mode)).toEqual(['umrah', 'sai'])
  })

  test('mutawwif berdiri di pelataran Mataf, di luar lingkar tawaf terluar, dan tidak di dalam benda padat', () => {
    const [x, z] = INTERIOR.mutawwif
    expect(inPoly(x, z, MATAF_POLY)).toBe(true)
    expect(Math.hypot(x, z)).toBeGreaterThan(MATAF.outer + 1)
    expect(Math.hypot(x, z)).toBeGreaterThan(TAWAF_MAX_R + 1)
    expect(blockedAt(x, 0, z)).toBe(null)
  })

  test('langkah "temui mutawwif": pemain berdiri di dekat mutawwif tetapi tidak menembusnya, dan penjelasannya ditandai belum ditinjau', () => {
    const st = INTERIOR_STEPS.at(-1)!
    expect(st.id).toBe('mutawwif'); expect(st.kind).toBe('interact'); expect(st.level).toBe(0)
    const [px, pz] = st.route.at(-1)!, d = Math.hypot(px - INTERIOR.mutawwif[0], pz - INTERIOR.mutawwif[1])
    expect(d).toBeGreaterThan(1.2); expect(d).toBeLessThan(st.radius ?? 3)
    expect(blockedAt(px, 0, pz)).toBe(null)
    expect(st.card!.body).toContain(INTERIOR_NOTE)
    expect(st.card!.body).toContain('tawaf'); expect(st.card!.body).toContain("sa'i")
  })

  test('simulasi jalan: mengikuti rute tiap langkah menyelesaikan misi, dan misi belum selesai sebelum mutawwif ditemui', () => {
    let m = newMission('makkah'), done = false
    const [sx, sz] = INTERIOR.start
    let x = sx, z = sz
    for (let guard = 0; guard < 400000 && !done; guard++) {
      const step = INTERIOR_STEPS[m.index], goal = step.route[Math.min(m.wp, step.route.length - 1)]
      const dx = goal[0] - x, dz = goal[1] - z, d = Math.hypot(dx, dz)
      if (d > 0.05) { x += (dx / d) * Math.min(d, 0.25); z += (dz / d) * Math.min(d, 0.25) }
      const tk = stepMission(m, INTERIOR_STEPS, 'makkah', x, z, 0.05, true, {}, { level: step.level })
      if (tk.event === 'done') { expect(step.id).toBe('mutawwif'); done = true }
      m = tk.state
    }
    expect(done).toBe(true)
    expect(Math.hypot(x - INTERIOR.mutawwif[0], z - INTERIOR.mutawwif[1])).toBeLessThan(4)
  })

  test('tanpa menekan tombol, langkah "temui mutawwif" tidak selesai sendiri', () => {
    const st = INTERIOR_STEPS.at(-1)!, [px, pz] = st.route.at(-1)!
    let m = { ...newMission('makkah'), index: INTERIOR_STEPS.length - 1 }
    for (let i = 0; i < 200; i++) m = stepMission(m, INTERIOR_STEPS, 'makkah', px, pz, 0.1, false, {}, { level: 0 }).state
    expect(m.done).toBe(false); expect(m.index).toBe(INTERIOR_STEPS.length - 1)
  })

  test('titik pandang balkon tetap di lantai atas', () => { expect(UPPER_Y).toBe(9.5) })
})

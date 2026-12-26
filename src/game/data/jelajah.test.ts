import { describe, expect, test } from 'bun:test'
import { newMission, stepMission, type MissionState } from '../logic/mission'
import { earned } from '../logic/certificate'
import { JELAJAH_FLOW, JELAJAH_START, JELAJAH_STEPS, JELAJAH_ZONE, isRitualStep, navRoute, ritualStepDone, type RitualView } from './jelajah'
import { HARAM_NAV } from './haramNav'

const ids = JELAJAH_STEPS.map((s) => s.id)

describe('misi Menjelajahi Masjidil Haram', () => {
  test('dua belas butir alur di prompt semuanya punya langkah, dan urutannya tidak mundur', () => {
    expect(JELAJAH_FLOW.length).toBe(12)
    let last = 0
    for (const [, id] of JELAJAH_FLOW) { const i = ids.indexOf(id); expect(i).toBeGreaterThanOrEqual(last); last = i }
    expect(ids).toEqual(['hotel', 'gerbang', 'koridor', 'mataf', 'arahan', 'tawaf', 'sai', 'tahallul', 'keluar', 'pulang'])
  })

  test('mulai di depan hotel dan berakhir di hotel; semua titik rute adalah simpul graf navigasi lantai dasar atau lantai Mataf', () => {
    const hotel = HARAM_NAV.nodes.find((n) => n.id === 'hotel')!.pos
    expect(Math.hypot(JELAJAH_START[0] - hotel[0], JELAJAH_START[1] - hotel[1])).toBeLessThan(5)
    expect(JELAJAH_STEPS[JELAJAH_STEPS.length - 1].route.at(-1)).toEqual(hotel)
    for (const st of JELAJAH_STEPS) {
      expect(st.route.length, st.id).toBeGreaterThan(0)
      for (const p of st.route) expect(HARAM_NAV.nodes.some((n) => (n.floor === 0 || n.floor === 4) && n.pos[0] === p[0] && n.pos[1] === p[1]), `${st.id} ${p}`).toBe(true)
    }
    // rute pulang dari Marwah tidak memakai eskalator atau lift
    expect(navRoute('marwah', 'abdulaziz').length).toBeGreaterThan(2)
  })

  test('langkah ibadah tidak selesai hanya karena pemain berdiri di titiknya', () => {
    const v: RitualView = { phase: 'toStart', tawafDone: false, saiDone: false }
    for (const id of ['tawaf', 'sai', 'tahallul'] as const) expect(ritualStepDone(id, v)).toBe(false)
    // tujuh putaran selesai tetapi layar "tawaf selesai" belum dilanjutkan
    expect(ritualStepDone('tawaf', { phase: 'tawaf', tawafDone: true, saiDone: false })).toBe(false)
    expect(ritualStepDone('tawaf', { phase: 'maqam', tawafDone: true, saiDone: false })).toBe(true)
    // sa'i tidak dianggap selesai tanpa tawaf
    expect(ritualStepDone('sai', { phase: 'tahallul', tawafDone: false, saiDone: true })).toBe(false)
    expect(ritualStepDone('sai', { phase: 'tahallul', tawafDone: true, saiDone: true })).toBe(true)
    // tahallul baru selesai setelah layar tahallul ditutup (kembali ke tahap jalan kaki)
    expect(ritualStepDone('tahallul', { phase: 'tahallul', tawafDone: true, saiDone: true })).toBe(false)
    expect(ritualStepDone('tahallul', { phase: 'explore', tawafDone: true, saiDone: true })).toBe(true)
  })

  test('simulasi: berjalan menyusuri rute menyelesaikan misi; tanpa tawaf dan sa\'i misi berhenti di langkah tawaf', () => {
    const walk = (ritual: boolean) => {
      let s: MissionState = newMission(), x = JELAJAH_START[0], z = JELAJAH_START[1], done = false
      const view: RitualView = { phase: 'explore', tawafDone: false, saiDone: false }
      for (let i = 0; i < 20000 && !done; i++) {
        const step = JELAJAH_STEPS[s.index]
        if (isRitualStep(step.id)) {
          if (!ritual) break
          // tahap ibadah dijalankan sistem lain; di sini hanya hasilnya
          if (step.id === 'tawaf') { view.tawafDone = true; view.phase = 'maqam' } else if (step.id === 'sai') { view.saiDone = true; view.phase = 'tahallul'; [x, z] = step.route[0] } else view.phase = 'explore'
        }
        const tk = stepMission(s, JELAJAH_STEPS, JELAJAH_ZONE, x, z, 0.05, true, {}, { taskDone: isRitualStep(step.id) && ritualStepDone(step.id, view) })
        s = tk.state; done = tk.event === 'done'
        if (tk.goal && tk.dist > 0.5 && !isRitualStep(step.id)) { x += ((tk.goal[0] - x) / tk.dist) * 1; z += ((tk.goal[1] - z) / tk.dist) * 1 }
      }
      return { s, done }
    }
    expect(walk(true).done).toBe(true)
    const stuck = walk(false)
    expect(stuck.done).toBe(false)
    expect(JELAJAH_STEPS[stuck.s.index].id).toBe('tawaf')
  })

  test('sertifikat tetap mensyaratkan tujuh putaran dan tujuh lintasan', () => {
    expect(earned('jelajah', { laps: 7, done: true }, { trips: 7, done: true })).toBe(true)
    expect(earned('jelajah', { laps: 6, done: false }, { trips: 7, done: true })).toBe(false)
  })
})

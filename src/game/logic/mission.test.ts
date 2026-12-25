import { describe, expect, test } from 'bun:test'
import { newMission, stepMission, type MissionState, type Step } from './mission'

const steps: Step[] = [
  { id: 'a', zone: 'city', kind: 'interact', text: 'check-in', route: [[0, 0]] },
  { id: 'b', zone: 'city', kind: 'reach', text: 'jalan', route: [[10, 0], [10, 10]] },
  { id: 'c', zone: 'city', kind: 'wait', text: 'antre', route: [[10, 20]], waitSec: 2 },
  { id: 'd', zone: 'quba', kind: 'reach', text: 'quba', route: [[0, 50]], busRoute: [[30, 20], [40, 20]] },
]
const bus = { city: [40, 20] as [number, number], quba: [5, 5] as [number, number], kamar: null }
const tick = (s: MissionState, zone: string, x: number, z: number, hit = false, dt = 0.1) => stepMission(s, steps, zone, x, z, dt, hit, bus)

describe('misi', () => {
  test('langkah interaksi butuh dekat DAN tombol', () => {
    let r = tick(newMission(), 'city', 0, 1)
    expect(r.near).toBe(true); expect(r.state.index).toBe(0)
    r = tick(r.state, 'city', 50, 50, true) // menekan tombol dari jauh
    expect(r.state.index).toBe(0)
    r = tick(r.state, 'city', 0, 1, true)
    expect(r.event).toBe('advanced'); expect(r.finished?.id).toBe('a'); expect(r.state.index).toBe(1)
  })

  test('rute dilalui titik demi titik', () => {
    let s: MissionState = { ...newMission(), index: 1, zone: 'city' }
    let r = tick(s, 'city', 0, 0)
    expect(r.goal).toEqual([10, 0])
    r = tick(r.state, 'city', 9, 0)
    expect(r.goal).toEqual([10, 10]); expect(r.state.index).toBe(1)
    r = tick(r.state, 'city', 10, 9)
    expect(r.state.index).toBe(2)
    s = r.state
  })

  test('langkah menunggu hanya menghitung saat berada di tempat', () => {
    let s: MissionState = { ...newMission(), index: 2, zone: 'city' }
    for (let i = 0; i < 30; i++) s = tick(s, 'city', 50, 50).state // jauh
    expect(s.index).toBe(2); expect(s.waited).toBe(0)
    for (let i = 0; i < 15; i++) s = tick(s, 'city', 10, 20).state // 1,5 detik
    expect(s.index).toBe(2)
    for (let i = 0; i < 10; i++) s = tick(s, 'city', 10, 20).state
    expect(s.index).toBe(3)
  })

  test('zona berbeda: tujuan adalah halte, dan tiba di halte tidak menyelesaikan langkah', () => {
    const s: MissionState = { ...newMission(), index: 3, zone: 'city' }
    let r = tick(s, 'city', 0, 0)
    expect(r.viaBus).toBe(true); expect(r.goal).toEqual([30, 20])
    r = tick(r.state, 'city', 29, 20)
    expect(r.goal).toEqual([40, 20])
    r = tick(r.state, 'city', 40, 20, true)
    expect(r.near).toBe(true); expect(r.state.index).toBe(3)
    // setelah naik bus, rute dimulai ulang di zona baru
    r = tick(r.state, 'quba', 0, 10)
    expect(r.viaBus).toBe(false); expect(r.goal).toEqual([0, 50]); expect(r.state.wp).toBe(0)
    r = tick(r.state, 'quba', 0, 49)
    expect(r.event).toBe('done'); expect(r.state.done).toBe(true)
  })

  test('rute ke halte diabaikan bila halte terdekat bukan ujung rute itu', () => {
    const r = stepMission({ ...newMission(), index: 3, zone: 'city' }, steps, 'city', 0, 0, 0.1, false, { ...bus, city: [500, 500] })
    expect(r.goal).toEqual([500, 500])
  })

  test('turun dari bus dekat ujung rute: titik-titik yang terlewat dilompati', () => {
    const far: Step[] = [{ id: 'jalan', zone: 'city', kind: 'reach', text: 'jauh', route: [[0, 100], [0, 1000], [0, 2000], [0, 3000]] }]
    let r = stepMission(newMission(), far, 'city', 0, 0, 0.1, false, bus)
    expect(r.goal).toEqual([0, 100])
    r = stepMission(r.state, far, 'city', 40, 2950, 0.1, false, bus) // tiba dengan bus
    expect(r.goal).toEqual([0, 3000])
    r = stepMission(r.state, far, 'city', 0, 2999, 0.1, false, bus)
    expect(r.event).toBe('done')
  })

  test('langkah tugas selesai saat syaratnya terpenuhi, di mana pun pemain berada', () => {
    const t: Step[] = [{ id: 'beli', zone: 'city', kind: 'task', text: 'beli', route: [[0, 0]] }]
    let r = stepMission(newMission(), t, 'city', 0, 0, 0.1, true, bus)
    expect(r.state.done).toBe(false)
    r = stepMission(r.state, t, 'city', 40, 40, 0.1, false, bus, { taskDone: true })
    expect(r.event).toBe('done')
  })

  test('tujuan di lantai atas tidak tercapai dari lantai dasar', () => {
    const t: Step[] = [{ id: 'atas', zone: 'city', kind: 'reach', text: 'naik', route: [[0, 0]], level: 1 }]
    let r = stepMission(newMission(), t, 'city', 0, 0, 0.1, false, bus, { level: 0 })
    expect(r.state.done).toBe(false)
    r = stepMission(r.state, t, 'city', 0, 0, 0.1, false, bus, { level: 1 })
    expect(r.state.done).toBe(true)
  })

  test('zona tanpa halte tidak memberi tujuan', () => {
    const r = tick({ ...newMission(), index: 3, zone: 'kamar' }, 'kamar', 0, 0)
    expect(r.goal).toBe(null)
  })
})

describe('langkah Baqi\' untuk karakter perempuan', () => {
  test('teks dan kartu berbeda menurut gender; langkah lain sama', async () => {
    const { NABAWI_STEPS } = await import('../data/madinahMission')
    const { stepView } = await import('./mission')
    const baqi = NABAWI_STEPS.find((s) => s.id === 'baqi')!
    const pria = stepView(baqi, false), wanita = stepView(baqi, true)
    expect(pria.text).toContain('pintu Pemakaman'); expect(pria.card?.body).toContain('sampai pintunya')
    expect(wanita.text).toContain('pagar luar'); expect(wanita.card?.body).toContain('mendoakan dari luar pagar'); expect(wanita.card?.body).toContain('ikuti arahan pembimbing')
    expect(wanita.card?.dua).toBe(pria.card?.dua)
    // tujuan langkahnya sama untuk keduanya: di simulasi kunjungan memang hanya sampai pintu
    for (const s of NABAWI_STEPS) if (s.id !== 'baqi') expect(stepView(s, true)).toEqual(stepView(s, false))
  })
})

describe('rute ke halte', () => {
  test('bila ada beberapa rute ke halte, dipakai yang berakhir di halte tempat pemain akan naik', async () => {
    const { MADINAH_STEPS, stopsFor } = await import('../data/madinahMission')
    const { ZIARAH } = await import('./journey')
    const { stepMission, newMission } = await import('./mission')
    const st = { ...newMission(), index: ZIARAH.afterQuba }
    expect(MADINAH_STEPS[st.index].id).toBe('qiblatain')
    // dari lobi hotel Madinah: penunjuk arah mengikuti pintu hotel, bukan garis lurus menembus dinding
    const lobi = stepMission(st, MADINAH_STEPS, 'city', -10, 236, 0.1, false, stopsFor(-10, 236))
    expect(lobi.viaBus).toBe(true); expect(lobi.goal).toEqual([-12, 232])
    // dari halaman Masjid Quba: rute ke halte Quba seperti sebelumnya
    const { QUBA_ENTRY } = await import('../config/madinah')
    const quba = stepMission(st, MADINAH_STEPS, 'city', 634, 3074, 0.1, false, stopsFor(634, 3074))
    expect(quba.viaBus).toBe(true); expect(quba.goal).toEqual(QUBA_ENTRY[2])
  })
})

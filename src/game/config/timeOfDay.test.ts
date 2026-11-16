import { describe, expect, test } from 'bun:test'
import { TIMES, TIME_INFO, crowdAt, haramAtmos, timeInfo } from './timeOfDay'

describe('tujuh waktu', () => {
  test('urutan dan nama sesuai master prompt V2 bagian 12', () => {
    expect(TIMES.map((t) => TIME_INFO[t].label)).toEqual(['Subuh', 'Pagi', 'Zuhur', 'Asar', 'Magrib', 'Isya', 'Larut malam'])
    expect(Object.keys(TIME_INFO).sort()).toEqual([...TIMES].sort())
  })
  test('tanpa jam: tidak ada angka di nama waktu (jadwal shalat belum tervalidasi)', () => {
    for (const t of TIMES) expect(/\d/.test(TIME_INFO[t].label)).toBe(false)
  })
  test('lampu masjid menyala dari Magrib sampai Subuh dan padam pada Pagi, Zuhur, Asar', () => {
    expect(TIMES.filter((t) => TIME_INFO[t].lamps)).toEqual(['subuh', 'magrib', 'isya', 'malam'])
    // setiap waktu gelap menyalakan lampu
    for (const t of TIMES) if (TIME_INFO[t].dark) expect(TIME_INFO[t].lamps).toBe(true)
  })
  test('cahaya: Zuhur paling terang, Larut malam paling redup', () => {
    const p = TIMES.map((t) => TIME_INFO[t].power)
    expect(TIME_INFO.siang.power).toBe(Math.max(...p)); expect(TIME_INFO.malam.power).toBe(Math.min(...p))
  })
  test('kepadatan: antara 0 dan 1, paling ramai Magrib dan Isya, paling lengang Larut malam; tidak pernah nol bila ada kerumunan', () => {
    for (const t of TIMES) { expect(TIME_INFO[t].crowd).toBeGreaterThan(0); expect(TIME_INFO[t].crowd).toBeLessThanOrEqual(1) }
    expect(crowdAt(200, 'magrib')).toBe(200); expect(crowdAt(200, 'isya')).toBe(200); expect(crowdAt(200, 'malam')).toBe(90)
    expect(Math.min(...TIMES.map((t) => crowdAt(200, t)))).toBe(crowdAt(200, 'malam'))
    expect(crowdAt(1, 'malam')).toBe(1); expect(crowdAt(0, 'magrib')).toBe(0)
  })
  test('Zuhur di Masjidil Haram sama dengan tampilan sebelum ada pilihan waktu', () => {
    expect(haramAtmos('siang')).toEqual({ bg: '#9ccbf2', fog: '#d3e6f6', sky: [-120, 160, 90], hemi: ['#e6f1ff', '#e9dcc0', 1.5], fill: 0.9, sun: { color: '#fff3dc', power: 2.5, offset: [-60, 90, 45], shadow: true } })
  })
  test('waktu gelap tanpa shader langit siang dan tanpa bayangan matahari; kunci tak dikenal jatuh ke Zuhur', () => {
    for (const t of ['subuh', 'isya', 'malam'] as const) { expect(haramAtmos(t).sky).toBeNull(); expect(haramAtmos(t).sun.shadow).toBe(false) }
    expect(timeInfo('entah' as never).label).toBe('Zuhur')
  })
})

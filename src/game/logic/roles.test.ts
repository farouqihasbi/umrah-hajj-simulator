import { describe, expect, test } from 'bun:test'
import { EXPLORER_PLACES, JAMAAH_MISSIONS, MISSION_GROUPS, ROLES, TL_MISSIONS, canPlay, emptyProgress, mark, roleDef, summary } from './roles'

describe('role pemain', () => {
  test('hak akses: tiap role hanya boleh memainkan modenya sendiri', () => {
    expect(canPlay('jamaah', 'umrah')).toBe(true)
    expect(canPlay('jamaah', 'madinahFree')).toBe(false)
    expect(canPlay('explorer', 'madinahFree')).toBe(true)
    expect(canPlay('explorer', 'umrah')).toBe(false)
    // tidak ada mode yang dimiliki dua role
    const all = ROLES.flatMap((r) => r.modes)
    expect(new Set(all).size).toBe(all.length)
  })
  test('role yang belum tersedia tidak bisa memainkan apa pun', () => {
    for (const r of ROLES.filter((x) => !x.available)) { expect(r.modes).toEqual([]); expect(canPlay(r.id, 'umrah')).toBe(false) }
    // Travel Manager tersedia tetapi hanya bekerja di dasbor: tidak bisa memulai mode permainan apa pun
    expect(roleDef('manager').available).toBe(true)
    for (const m of ROLES.flatMap((r) => r.modes)) expect(canPlay('manager', m)).toBe(false)
  })
  test('daftar misi Jamaah dan tempat Explorer cocok dengan hak aksesnya', () => {
    for (const m of JAMAAH_MISSIONS) expect(canPlay('jamaah', m.mode)).toBe(true)
    expect(JAMAAH_MISSIONS.length).toBe(roleDef('jamaah').modes.length)
    for (const p of EXPLORER_PLACES) expect(canPlay('explorer', p.mode)).toBe(true)
    for (const m of TL_MISSIONS) { expect(canPlay('tourleader', m.mode)).toBe(true); expect(canPlay('jamaah', m.mode)).toBe(false) }
  })
  test('progres tiap role terpisah, tanpa ganda dan tanpa kunci asing', () => {
    let p = emptyProgress()
    p = mark(p, 'jamaah', 'umrah'); p = mark(p, 'jamaah', 'umrah'); p = mark(p, 'explorer', 'uhud')
    expect(p.jamaah).toEqual(['umrah']); expect(p.explorer).toEqual(['uhud'])
    // kunci milik role lain tidak tercatat
    expect(mark(p, 'explorer', 'umrah')).toBe(p)
    expect(mark(p, 'jamaah', 'uhud')).toBe(p)
    expect(mark(p, 'manager', 'umrah')).toBe(p)
    expect(mark(p, 'manager', 'rooming').manager).toEqual(['rooming'])
    expect(mark(p, 'jamaah', 'rooming')).toBe(p)
    expect(summary(p, 'jamaah')).toEqual({ done: 1, total: 18 })
    expect(summary(p, 'explorer')).toEqual({ done: 1, total: 12 })
    expect(summary(p, 'tourleader')).toEqual({ done: 0, total: 1 })
    expect(summary(mark(p, 'tourleader', 'tlQuba'), 'tourleader')).toEqual({ done: 1, total: 1 })
    expect(summary(p, 'mutawwif')).toEqual({ done: 0, total: 1 })
    expect(canPlay('mutawwif', 'mwHaram')).toBe(true)
    expect(canPlay('tourleader', 'mwHaram')).toBe(false)
    expect(summary(p, 'manager')).toEqual({ done: 0, total: 5 })
  })
})

test('menu utama: setiap misi Jamaah ada di tepat satu kelompok', () => {
  expect(MISSION_GROUPS.flatMap((g) => g.modes).sort()).toEqual(JAMAAH_MISSIONS.map((m) => m.mode).sort())
})

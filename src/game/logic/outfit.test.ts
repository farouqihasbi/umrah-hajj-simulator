import { describe, expect, test } from 'bun:test'
import { MAX_PRESETS, outfitRule, presetToApply, ritualOf, savePreset, visualState, type OutfitPreset } from './outfit'

const preset = (name: string, extra: Partial<OutfitPreset> = {}): OutfitPreset => ({ name, wear: 'krem', menWear: 'putih', hijab: '', hijabStyle: 'sedang', hairStyle: 'ikal', sling: true, idCard: true, prepIhram: false, ...extra })

describe('busana terpisah dari status ihram', () => {
  test('status ihram mengikuti tahap manasik, bukan pilihan busana', () => {
    expect(ritualOf('umrah', 'tawaf')).toBe('IHRAM')
    expect(ritualOf('umrah', 'done')).toBe('NONE')
    expect(ritualOf('madinah', 'done')).toBe('NONE')
    expect(ritualOf('tibaJed', 'done')).toBe('IHRAM')
  })
  test('pria yang sedang berihram tetap tampil berihram apa pun pilihan lemari', () => {
    expect(outfitRule(false, 'IHRAM')).toMatchObject({ lockIhram: true, canPrepIhram: false })
    for (const prep of [true, false]) expect(visualState(false, 'IHRAM', prep, 'HOTEL')).toBe('IHRAM')
  })
  test('pria yang belum berihram boleh mengenakan kain ihram sebagai persiapan; itu tidak mengubah status ihram', () => {
    expect(outfitRule(false, 'NONE')).toMatchObject({ lockIhram: false, canPrepIhram: true })
    expect(visualState(false, 'NONE', true, 'ZIARAH')).toBe('IHRAM')
    expect(visualState(false, 'NONE', false, 'ZIARAH')).toBe('ZIARAH')
    // status ihram tetap dihitung dari tahap manasik saja
    expect(ritualOf('madinah', 'done')).toBe('NONE')
  })
  test('perempuan tidak pernah memakai kain ihram pria, juga lewat pilihan persiapan', () => {
    expect(outfitRule(true, 'NONE').canPrepIhram).toBe(false)
    expect(visualState(true, 'NONE', true, 'ZIARAH')).toBe('ZIARAH')
    expect(outfitRule(true, 'IHRAM').lockIhram).toBe(false)
  })
  test('set busana: nama sama ditimpa, jumlah dibatasi, dan penerapan tidak memaksakan persiapan ihram', () => {
    let list: OutfitPreset[] = []
    list = savePreset(list, preset('Harian')); list = savePreset(list, preset('Harian', { menWear: 'koko' }))
    expect(list.length).toBe(1); expect(list[0].menWear).toBe('koko')
    for (const n of ['A', 'B', 'C', 'D']) list = savePreset(list, preset(n))
    expect(list.length).toBe(MAX_PRESETS); expect(list.map((x) => x.name)).toEqual(['B', 'C', 'D'])
    expect(savePreset([], preset('   ')).at(0)?.name).toBe('Set 1')
    expect(presetToApply(preset('X', { prepIhram: true }), false, 'NONE').prepIhram).toBe(true)
    expect(presetToApply(preset('X', { prepIhram: true }), false, 'IHRAM').prepIhram).toBe(false)
    expect(presetToApply(preset('X', { prepIhram: true }), true, 'NONE').prepIhram).toBe(false)
  })
})

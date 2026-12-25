import { describe, expect, test } from 'bun:test'
import { femaleLeaderLook, DEFAULT_AVATAR, HAIR_STYLES, HIJAB_STYLES, IHRAM, hairNodes, hijabNodes, MUTAWWIF_LOOK, TOURLEADER_LOOK, clothingState, makeLook, playerLook, type Avatar } from './look'

const many = (ctx: 'haram' | 'city' | 'staff') => Array.from({ length: 400 }, (_, i) => makeLook(i, ctx))

describe('karakter jamaah', () => {
  test('look tetap untuk seed yang sama', () => { expect(makeLook(7, 'haram')).toEqual(makeLook(7, 'haram')) })
  test('wanita selalu berbusana longgar berhijab dan tidak pernah memakai ihram pria', () => {
    for (const l of [...many('haram'), ...many('city'), ...many('staff')].filter((x) => x.female)) { expect(l.outfit).toBe('abaya'); expect(l.hijab).not.toBe(''); expect(l.beard).toBe(0) }
  })
  test('di Masjidil Haram sebagian besar pria berihram; di kota tidak ada yang berihram', () => {
    const men = many('haram').filter((x) => !x.female)
    expect(men.filter((x) => x.outfit === 'ihram').length / men.length).toBeGreaterThan(0.6)
    expect(many('city').some((x) => x.outfit === 'ihram')).toBe(false)
  })
  test('ada pria dan wanita, tiga kelompok usia, dan beragam warna kulit serta tinggi', () => {
    const all = many('haram')
    expect(all.some((x) => x.female) && all.some((x) => !x.female)).toBe(true)
    expect(new Set(all.map((x) => x.age)).size).toBe(3)
    expect(new Set(all.map((x) => x.skin)).size).toBeGreaterThanOrEqual(6)
    expect(Math.max(...all.map((x) => x.h)) - Math.min(...all.map((x) => x.h))).toBeGreaterThan(0.1)
  })
  test('pemain: pria berihram saat umrah, wanita berhijab di semua konteks', () => {
    expect(playerLook(false, true).outfit).toBe('ihram')
    expect(playerLook(false, false).outfit).toBe('gamis')
    for (const ih of [true, false]) { expect(playerLook(true, ih).outfit).toBe('abaya'); expect(playerLook(true, ih).hijab).not.toBe('') }
  })
  test('status pakaian mengikuti tahap perjalanan, bukan zona', () => {
    expect(clothingState('umrah', 'tawaf')).toBe('IHRAM')
    expect(clothingState('umrah', 'done')).toBe('HOTEL')
    expect(clothingState('tibaJed', 'done')).toBe('IHRAM')
    expect(clothingState('tibaMed', 'done')).toBe('HOTEL')
    expect(clothingState('belanja', 'done')).toBe('SHOPPING')
    expect(clothingState('madinah', 'done')).toBe('ZIARAH')
    expect(clothingState('madinahFree', 'done')).toBe('MADINAH')
  })
  test('ihram hanya untuk pria; wanita berihram tetap berbusana longgar berhijab dan tidak wajib putih', () => {
    expect(playerLook(false, 'IHRAM').outfit).toBe('ihram')
    expect(playerLook(false, 'ZIARAH').outfit).toBe('gamis')
    const w = playerLook(true, 'IHRAM', 'hitam')
    expect(w.outfit).toBe('abaya'); expect(w.hijab).not.toBe(''); expect(w.cloth).toBe('#17171b')
  })
  test('Tour Leader dan Mutawwif adalah dua peran dengan tampilan berbeda; hanya Mutawwif yang berkopiah', () => {
    expect(TOURLEADER_LOOK.outfit).toBe('staff'); expect(MUTAWWIF_LOOK.outfit).toBe('gamis')
    expect([partsFor(TOURLEADER_LOOK, false, true).kopiah, partsFor(MUTAWWIF_LOOK, false, false).kopiah]).toEqual([false, true])
    expect(TOURLEADER_LOOK.female || MUTAWWIF_LOOK.female).toBe(false)
  })
})

const av = (p: Partial<Avatar>): Avatar => ({ ...DEFAULT_AVATAR, ...p })

describe('karakter pemain', () => {
  test('pilihan pemain dipakai: kulit, rambut, badan, busana perjalanan, aksesori', () => {
    const L = playerLook(false, 'HOTEL', 'krem', 1, av({ skin: '#9a6a44', hair: '#8f8f8f', build: 1.14, menWear: 'koko', sling: false }))
    expect(L).toMatchObject({ skin: '#9a6a44', hair: '#8f8f8f', w: 1.14, outfit: 'koko', sling: false, idCard: true })
  })
  test('pria berihram: dua lembar kain putih, tanpa kartu identitas, apa pun busana perjalanannya', () => {
    const L = playerLook(false, 'IHRAM', 'krem', 1, av({ menWear: 'abu' }))
    expect(L).toMatchObject({ outfit: 'ihram', cloth: IHRAM, idCard: false })
  })
  test('wanita selalu berhijab; warna hijab bisa dipilih atau mengikuti busana', () => {
    expect(playerLook(true, 'IHRAM', 'hitam', 1, av({})).hijab).toBe('#17171b')
    const L = playerLook(true, 'HOTEL', 'hitam', 1, av({ hijab: '#1f2a4a' }))
    expect(L).toMatchObject({ hijab: '#1f2a4a', female: true, outfit: 'abaya' })
  })
  test('model rambut pria: tepat satu simpul rambut tampil, atau tidak ada untuk botak', () => {
    expect(hairNodes({ female: false, hairStyle: 'ikal' })).toEqual({ hair: true, hair_short: false, hair_medium: false })
    expect(hairNodes({ female: false, hairStyle: 'pendek' })).toEqual({ hair: false, hair_short: true, hair_medium: false })
    expect(hairNodes({ female: false, hairStyle: 'sedang' })).toEqual({ hair: false, hair_short: false, hair_medium: true })
    expect(hairNodes({ female: false, hairStyle: 'botak' })).toEqual({ hair: false, hair_short: false, hair_medium: false })
    expect(hairNodes({ female: false })).toEqual({ hair: true, hair_short: false, hair_medium: false })
  })
  test('wanita tidak pernah menampilkan simpul rambut, apa pun model yang tersimpan', () => {
    for (const [st] of HAIR_STYLES) expect(Object.values(hairNodes({ female: true, hairStyle: st })).some(Boolean)).toBe(false)
  })
  test('pilihan model rambut pemain dipakai, dan jamaah NPC beragam modelnya', () => {
    expect(playerLook(false, 'IHRAM', 'krem', 1, av({ hairStyle: 'sedang' })).hairStyle).toBe('sedang')
    const styles = new Set(Array.from({ length: 300 }, (_, i) => makeLook(i, 'haram')).filter((l) => !l.female).map((l) => l.hairStyle))
    expect(styles.size).toBe(4)
  })
  test('model hijab: wanita selalu memakai tepat satu model, pria tidak pernah', () => {
    for (const [st] of HIJAB_STYLES) expect(Object.values(hijabNodes({ female: true, hijabStyle: st })).filter(Boolean).length).toBe(1)
    expect(hijabNodes({ female: true })).toMatchObject({ hijab: true, hijab_short: false, hijab_long: false })
    expect(hijabNodes({ female: true, hijabStyle: 'panjang' })).toMatchObject({ hijab: false, hijab_short: false, hijab_long: true })
    for (const [st] of HIJAB_STYLES) expect(Object.values(hijabNodes({ female: false, hijabStyle: st })).some(Boolean)).toBe(false)
  })
  test('pilihan model hijab pemain dipakai, dan jamaah wanita NPC beragam modelnya tetapi selalu berhijab', () => {
    expect(playerLook(true, 'IHRAM', 'krem', 1, av({ hijabStyle: 'panjang' })).hijabStyle).toBe('panjang')
    const women = Array.from({ length: 300 }, (_, i) => makeLook(i, 'haram')).filter((l) => l.female)
    expect(new Set(women.map((l) => l.hijabStyle)).size).toBe(3)
    for (const l of women) expect(Object.values(hijabNodes(l)).filter(Boolean).length).toBe(1)
  })
})

import { partsFor } from './parts'
describe('aksesori di badan dan barang di tangan kiri', () => {
  const L = playerLook(true, 'HOTEL', 'krem', 1, { ...DEFAULT_AVATAR, backpack: true, handbag: true })
  test('ransel dan tas tangan mengikuti pilihan pemain; bawaannya tidak dipakai', () => {
    expect(partsFor(L, false, false)).toMatchObject({ backpack_out: true, handbag: true, shopbag: false, docs: false })
    expect(partsFor(playerLook(false, 'HOTEL'), false, false)).toMatchObject({ backpack: false, handbag: false })
  })
  test('tangan kiri hanya memegang satu barang: tas belanja, lalu dokumen, lalu tas tangan', () => {
    expect(partsFor(L, false, false, { docs: true })).toMatchObject({ docs: true, handbag: false, shopbag: false })
    expect(partsFor(L, false, false, { shop: true, docs: true })).toMatchObject({ shopbag: true, docs: false, handbag: false })
  })
  test('ransel tepat satu simpul: di luar kain untuk hijab yang jatuh di punggung, menempel di punggung untuk pria dan hijab travel', () => {
    for (const [style] of HIJAB_STYLES) {
      const p = partsFor(playerLook(true, 'HOTEL', 'krem', 1, { ...DEFAULT_AVATAR, backpack: true, hijabStyle: style }), false, false)
      expect([p.backpack, p.backpack_out], style).toEqual(style === 'travel' ? [true, false] : [false, true])
    }
    expect(partsFor(playerLook(false, 'HOTEL', 'krem', 1, { ...DEFAULT_AVATAR, backpack: true }), false, false)).toMatchObject({ backpack: true, backpack_out: false })
    expect(partsFor(playerLook(true, 'HOTEL'), false, false)).toMatchObject({ backpack: false, backpack_out: false })
  })
  test('ransel dan tas tangan tetap boleh saat berihram (bukan pakaian)', () => {
    expect(partsFor(playerLook(false, 'IHRAM', 'krem', 1, { ...DEFAULT_AVATAR, backpack: true }), false, false)).toMatchObject({ backpack: true, izar: true })
  })
})

describe('busana tambahan', () => {
  test('enam model hijab, masing-masing menampilkan tepat satu simpul', () => {
    expect(HIJAB_STYLES.length).toBe(6)
    expect(new Set(HIJAB_STYLES.map(([st]) => Object.entries(hijabNodes({ female: true, hijabStyle: st })).find(([, on]) => on)?.[0])).size).toBe(6)
  })
  test('kemeja perjalanan dan seragam rombongan: kemeja dan celana, bukan kain ihram', () => {
    for (const k of ['kemeja', 'seragam']) {
      const L = playerLook(false, 'HOTEL', 'krem', 1, { ...DEFAULT_AVATAR, menWear: k })
      expect(L.outfit).toBe('koko')
      expect(partsFor(L, false, false)).toMatchObject({ izar: false, rida: false, robe_m: false })
    }
    // saat berihram, pilihan busana harian tidak mengubah kain ihram
    expect(playerLook(false, 'IHRAM', 'krem', 1, { ...DEFAULT_AVATAR, menWear: 'seragam' }).outfit).toBe('ihram')
  })
  test('Tour Leader wanita: berhijab, bergamis panjang, berompi dan berkartu identitas; tidak pernah berkain ihram pria', () => {
    const p = partsFor(femaleLeaderLook(1, { ...DEFAULT_AVATAR, hijabStyle: 'travel' }), false, true)
    expect(p).toMatchObject({ hijab_travel: true, robe_f: true, vest: true, idcard: true, flag: true, izar: false, rida: false, hair: false })
  })
})

describe('kopiah dan sabuk', () => {
  const on = { ...DEFAULT_AVATAR, kopiah: true, belt: true }
  test('pria berihram tidak pernah berkopiah, walaupun pilihannya tersimpan', () => {
    for (const idtiba of [false, true]) {
      expect(partsFor(playerLook(false, 'IHRAM', 'krem', 1, on), idtiba, false).kopiah).toBe(false)
      expect(partsFor({ ...playerLook(false, 'IHRAM', 'krem', 1, on), kopiah: true }, idtiba, false).kopiah).toBe(false)
    }
    for (const l of many('haram')) if (l.outfit === 'ihram' || l.female) expect(partsFor(l, false, false).kopiah).toBe(false)
  })
  test('kopiah tampil pada gamis dan koko, dengan rambut pendek di baliknya; bisa dilepas', () => {
    for (const menWear of ['putih', 'abuTua', 'koko']) expect(partsFor(playerLook(false, 'HOTEL', 'krem', 1, { ...on, menWear }), false, false)).toMatchObject({ kopiah: true, hair: false, hair_medium: false, hair_short: true })
    expect(partsFor(playerLook(false, 'HOTEL', 'krem', 1, { ...on, kopiah: false }), false, false)).toMatchObject({ kopiah: false, hair: true })
    expect(partsFor(playerLook(true, 'HOTEL', 'krem', 1, on), false, false).kopiah).toBe(false)
  })
  test('sabuk hanya di atas kain ihram pria, dan bisa dilepas; saat idtiba\' tertutup kain atas', () => {
    expect(partsFor(playerLook(false, 'IHRAM', 'krem', 1, on), false, false).belt).toBe(true)
    expect(partsFor(playerLook(false, 'IHRAM', 'krem', 1, on), true, false).belt).toBe(false)
    expect(partsFor(playerLook(false, 'IHRAM', 'krem', 1, { ...on, belt: false }), false, false).belt).toBe(false)
    expect(partsFor(playerLook(false, 'HOTEL', 'krem', 1, on), false, false).belt).toBe(false)
    expect(partsFor(playerLook(true, 'IHRAM', 'krem', 1, on), false, false).belt).toBe(false)
  })
})

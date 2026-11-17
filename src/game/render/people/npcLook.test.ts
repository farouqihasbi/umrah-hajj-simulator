import { describe, expect, test } from 'bun:test'
import { NPC_BY_ID, NPC_JAMAAH, NPC_PROFILES } from '../../data/npc'
import { IHRAM, MUTAWWIF_LOOK, TOURLEADER_LOOK } from './look'
import { npcLook } from './npcLook'

describe('tampilan NPC penting dari identitasnya', () => {
  test('NPC yang sama selalu tampil sama', () => {
    for (const p of NPC_PROFILES) for (const c of ['perjalanan', 'ihram'] as const) expect(npcLook(p, c)).toEqual(npcLook(p, c))
  })
  test('jenis kelamin dan kelompok usia mengikuti profil', () => {
    for (const p of NPC_JAMAAH) {
      const l = npcLook(p)
      expect(l.female).toBe(p.gender === 'wanita')
      expect(l.age).toBe(p.age === 'lansia' ? 2 : p.age === 'dewasa' ? 1 : 0)
    }
  })
  test('wanita selalu berhijab dengan busana longgar, juga saat rombongan berihram', () => {
    for (const p of NPC_JAMAAH.filter((x) => x.gender === 'wanita')) for (const c of ['perjalanan', 'ihram'] as const) {
      const l = npcLook(p, c)
      expect(l.outfit).toBe('abaya'); expect(l.hijab).not.toBe(''); expect(l.beard).toBe(0)
    }
  })
  test('kain ihram hanya pada jamaah pria yang busananya ihram', () => {
    for (const p of NPC_JAMAAH.filter((x) => x.gender === 'pria')) {
      expect(npcLook(p, 'perjalanan').outfit).not.toBe('ihram')
      const l = npcLook(p, 'ihram')
      expect(l.outfit).toBe('ihram'); expect(l.cloth).toBe(IHRAM)
    }
  })
  test('petugas memakai tampilan petugas dan tidak pernah berihram', () => {
    expect(npcLook(NPC_BY_ID.TL1, 'ihram')).toBe(TOURLEADER_LOOK)
    expect(npcLook(NPC_BY_ID.MW1, 'ihram')).toBe(MUTAWWIF_LOOK)
    expect(npcLook(NPC_BY_ID.DR1, 'ihram').outfit).toBe('staff')
  })
  test('sepuluh jamaah bisa dibedakan satu sama lain', () => {
    const keys = NPC_JAMAAH.map((p) => JSON.stringify(npcLook(p)))
    expect(new Set(keys).size).toBe(NPC_JAMAAH.length)
  })
})

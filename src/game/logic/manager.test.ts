import { describe, expect, test } from 'bun:test'
import { SAMPLE_PILGRIMS } from '../data/managerSample'
import { busManifest, roomingList, roomingProblems, type Pilgrim } from './manager'

describe('Travel Manager: rooming list dan manifest (data contoh)', () => {
  test('rooming list sah untuk kapasitas 2, 3 dan 4: tidak ada campuran bukan keluarga, semua mendapat tepat satu kamar', () => {
    for (const cap of [2, 3, 4]) {
      const rooms = roomingList(SAMPLE_PILGRIMS, cap)
      expect({ cap, problems: roomingProblems(SAMPLE_PILGRIMS, rooms, cap) }).toEqual({ cap, problems: [] })
      expect(rooms.map((r) => r.no)).toEqual(rooms.map((_, i) => i + 1))
    }
  })
  test('pasangan suami istri mendapat kamar keluarga; keluarga yang lebih besar dari kamar dipisah pria dan wanita', () => {
    const fam: Pilgrim[] = [{ id: 1, name: 'A', sex: 'L', family: 1 }, { id: 2, name: 'B', sex: 'P', family: 1 }]
    expect(roomingList(fam, 2)).toEqual([{ no: 1, type: 'Keluarga', members: fam }])
    const big: Pilgrim[] = [1, 2, 3, 4, 5].map((i) => ({ id: i, name: `K${i}`, sex: i % 2 ? 'L' : 'P', family: 9 } as Pilgrim))
    const rooms = roomingList(big, 4)
    expect(rooms.every((r) => r.type !== 'Keluarga')).toBe(true)
    expect(roomingProblems(big, rooms, 4)).toEqual([])
  })
  test('dua orang lain jenis yang bukan sekeluarga tidak pernah sekamar', () => {
    const two: Pilgrim[] = [{ id: 1, name: 'A', sex: 'L', family: 0 }, { id: 2, name: 'B', sex: 'P', family: 0 }]
    expect(roomingList(two, 4).map((r) => r.type).sort()).toEqual(['Pria', 'Wanita'])
  })
  test('pemeriksa menangkap rooming list yang salah', () => {
    const two: Pilgrim[] = [{ id: 1, name: 'A', sex: 'L', family: 0 }, { id: 2, name: 'B', sex: 'P', family: 0 }]
    expect(roomingProblems(two, [{ no: 1, type: 'Keluarga', members: two }], 4).length).toBeGreaterThan(0)
    expect(roomingProblems(two, [{ no: 1, type: 'Pria', members: [two[0]] }], 4)).toEqual(['B belum mendapat kamar'])
  })
  test('manifest bus: keluarga tidak dipisah bila muat; kursi kurang dilaporkan, bukan disembunyikan', () => {
    const m = busManifest(SAMPLE_PILGRIMS, 1, 45)
    expect(m.left).toEqual([]); expect(m.buses[0].members.length).toBe(SAMPLE_PILGRIMS.length)
    const two = busManifest(SAMPLE_PILGRIMS, 2, 20)
    expect(two.buses.every((b) => b.members.length <= 20)).toBe(true)
    expect(two.buses[0].members.length + two.buses[1].members.length + two.left.length).toBe(SAMPLE_PILGRIMS.length)
    for (const f of new Set(SAMPLE_PILGRIMS.filter((p) => p.family).map((p) => p.family))) {
      const busesOf = new Set(two.buses.filter((b) => b.members.some((p) => p.family === f)).map((b) => b.no))
      expect(busesOf.size).toBeLessThanOrEqual(1)
    }
    expect(busManifest(SAMPLE_PILGRIMS, 1, 30).left.length).toBe(SAMPLE_PILGRIMS.length - 30)
    expect(busManifest(SAMPLE_PILGRIMS, 0, 45).left.length).toBe(SAMPLE_PILGRIMS.length)
  })
})

import { describe, expect, test } from 'bun:test'
import { HOTELS } from '../data/hotels'
import { SAMPLE_PILGRIMS } from '../data/managerSample'
import { MW_MEMBERS } from '../data/mw'
import { JAMAAH_COUNT, LED_MEMBER_IDS, MOBILITY_SPEED, NPC_BY_ID, NPC_JAMAAH, NPC_PROFILES, NPC_STAFF, TRAVEL_GROUP, shortNames, type NpcProfile } from '../data/npc'
import { TL_MEMBERS } from '../data/tl'
import { PLAYER_ID, PLAYER_SEAT, assignRooms, assignSeats, groupSpeed, identityProblems, needsAccessibleRoute, roomForPlayer, roomOf, seatOf } from './npc'

const G = TRAVEL_GROUP
const rooms = (hotel: 'madinah' | 'zamzam') => assignRooms(NPC_JAMAAH, hotel, HOTELS[hotel].floor, G.roomCapacity, [HOTELS[hotel].roomNo])
const allRooms = () => [...rooms('madinah'), ...rooms('zamzam')]

describe('identitas NPC penting', () => {
  test('sepuluh jamaah, satu Tour Leader, satu mutawwif, satu pengemudi; id dan nama unik', () => {
    expect(NPC_JAMAAH.length).toBe(JAMAAH_COUNT); expect(JAMAAH_COUNT).toBe(10)
    expect(NPC_STAFF.map((p) => p.role)).toEqual(['TOUR_LEADER', 'MUTAWWIF', 'PENGEMUDI'])
    expect(new Set(NPC_PROFILES.map((p) => p.id)).size).toBe(13)
    expect(new Set(NPC_PROFILES.map((p) => p.name)).size).toBe(13)
    expect(new Set(NPC_PROFILES.map((p) => p.seed)).size).toBe(13)
    for (const p of NPC_PROFILES) { expect(NPC_BY_ID[p.id]).toBe(p); expect(p.groupId).toBe(G.id); expect(p.short.length).toBeGreaterThan(3) }
    expect(G.members).toEqual(NPC_JAMAAH.map((p) => p.id))
  })
  test('jamaah adalah sepuluh nama pertama data contoh Travel Manager: satu daftar untuk dasbor dan dunia', () => {
    NPC_JAMAAH.forEach((p, i) => {
      const s = SAMPLE_PILGRIMS[i]
      expect(p.name).toBe(s.name); expect(p.family).toBe(s.family); expect(p.gender).toBe(s.sex === 'P' ? 'wanita' : 'pria')
      expect(p.short).toBe(`${s.sex === 'P' ? 'Bu' : 'Pak'} ${s.name.split(' ')[0]}`)
    })
  })
  test('daftar anggota di misi Tour Leader dan Mutawwif berasal dari daftar NPC yang sama', () => {
    expect(TL_MEMBERS).toEqual(shortNames(LED_MEMBER_IDS)); expect(MW_MEMBERS).toEqual(shortNames(LED_MEMBER_IDS))
    expect(TL_MEMBERS).toEqual(['Pak Ahmad', 'Bu Siti', 'Pak Budi', 'Bu Aminah', 'Pak Rahmat', 'Bu Fatimah'])
  })
  test('profil mobilitas ditetapkan, tidak diturunkan dari usia; kursi roda selalu punya pendamping di rombongan', () => {
    const wheel = NPC_JAMAAH.filter((p) => p.mobility === 'kursiRoda')
    expect(wheel.length).toBe(1); expect(needsAccessibleRoute(wheel[0])).toBe(true)
    const mate = NPC_BY_ID[wheel[0].companionId!]
    expect(mate.mobility).toBe('biasa'); expect(mate.family).toBe(wheel[0].family); expect(G.members).toContain(mate.id)
    // ada lansia yang berjalan biasa-pelan tanpa kursi roda, dan dewasa muda/dewasa yang berjalan biasa: usia bukan penentu
    expect(NPC_JAMAAH.some((p) => p.age === 'lansia' && p.mobility !== 'kursiRoda')).toBe(true)
    expect(NPC_JAMAAH.filter((p) => !needsAccessibleRoute(p)).length).toBe(9)
    expect(groupSpeed(NPC_JAMAAH)).toBe(MOBILITY_SPEED.kursiRoda)
    expect(groupSpeed(NPC_JAMAAH.filter((p) => p.mobility === 'biasa'))).toBe(MOBILITY_SPEED.biasa)
  })
})

describe('penugasan kamar', () => {
  for (const hotel of ['madinah', 'zamzam'] as const) {
    test(`${hotel}: tiap jamaah tepat satu kamar, kamar dipakai bersama, kapasitas tidak dilampaui, kamar pemain tidak dipakai`, () => {
      const rs = rooms(hotel)
      expect(rs.flatMap((r) => r.occupants).sort()).toEqual([...G.members].sort())
      expect(rs.length).toBeLessThan(JAMAAH_COUNT)
      for (const r of rs) {
        expect(r.occupants.length).toBeGreaterThan(0); expect(r.occupants.length).toBeLessThanOrEqual(G.roomCapacity)
        expect(r.floor).toBe(HOTELS[hotel].floor); expect(r.room).not.toBe(HOTELS[hotel].roomNo); expect(Number(r.room)).toBeGreaterThan(HOTELS[hotel].floor * 100)
        const g = r.occupants.map((id) => NPC_BY_ID[id])
        const mixed = g.some((p) => p.gender === 'pria') && g.some((p) => p.gender === 'wanita')
        // pria dan wanita hanya sekamar bila satu keluarga
        if (mixed) { expect(r.type).toBe('Keluarga'); expect(new Set(g.map((p) => p.family)).size).toBe(1); expect(g[0].family).not.toBe(0) }
        else expect(r.type).toBe(g[0].gender === 'wanita' ? 'Wanita' : 'Pria')
      }
      expect(new Set(rs.map((r) => r.room)).size).toBe(rs.length)
      for (const id of G.members) expect(roomOf(rs, id)).not.toBeNull()
      expect(roomOf(rs, 'TIDAK-ADA')).toBeNull()
    })
  }
  test('keluarga tetap sekamar; pendamping sekamar dengan yang didampingi', () => {
    const rs = rooms('zamzam')
    for (const p of NPC_JAMAAH.filter((x) => x.companionId)) expect(roomOf(rs, p.id)!.occupants).toContain(p.companionId!)
    expect(roomOf(rs, 'J03')!.occupants.sort()).toEqual(['J03', 'J04', 'J05'])
  })
  test('pemain ditempatkan di kamar sesama jenis yang masih kosong, tidak pernah di kamar keluarga', () => {
    const rs = rooms('zamzam'), pria = roomForPlayer(rs, false), wanita = roomForPlayer(rs, true)
    expect(pria?.type).toBe('Pria'); expect(pria!.occupants.every((id) => NPC_BY_ID[id].gender === 'pria')).toBe(true)
    expect(wanita?.type).toBe('Wanita'); expect(wanita!.occupants.every((id) => NPC_BY_ID[id].gender === 'wanita')).toBe(true)
    const penuh = rs.map((r) => ({ ...r, capacity: r.occupants.length }))
    expect(roomForPlayer(penuh, false)).toBeNull()
  })
})

describe('penugasan kursi bus', () => {
  test('tidak ada kursi atau penumpang ganda; Tour Leader, mutawwif, pemain dan sepuluh jamaah mendapat kursi', () => {
    const { seats, left } = assignSeats(G, NPC_JAMAAH)
    expect(left).toEqual([])
    expect(seats.length).toBe(13)
    expect(new Set(seats.map((s) => s.seat)).size).toBe(13); expect(new Set(seats.map((s) => s.npcId)).size).toBe(13)
    expect(seatOf(seats, G.tourLeaderId)).toBe(1); expect(seatOf(seats, G.mutawwifId)).toBe(2); expect(seatOf(seats, PLAYER_ID)).toBe(PLAYER_SEAT)
    expect(seatOf(seats, G.driverId)).toBeNull()
    for (const s of seats) { expect(s.seat).toBeGreaterThanOrEqual(1); expect(s.seat).toBeLessThanOrEqual(G.vehicle.seats); expect(s.vehicleId).toBe(G.vehicle.id) }
    // keluarga duduk berurutan
    const fam = (f: number) => NPC_JAMAAH.filter((p) => p.family === f).map((p) => seatOf(seats, p.id)!).sort((a, b) => a - b)
    for (const f of [1, 2, 3, 4]) { const s = fam(f); expect(s[s.length - 1] - s[0]).toBe(s.length - 1) }
  })
  test('bus yang terlalu kecil: yang tidak mendapat kursi dilaporkan, tidak ada yang berbagi kursi', () => {
    const { seats, left } = assignSeats(G, NPC_JAMAAH, { id: 'MINI', number: 9, seats: 8 })
    expect(seats.length).toBe(8); expect(left.length).toBe(5)
    expect(new Set(seats.map((s) => s.seat)).size).toBe(8)
    expect([...seats.map((s) => s.npcId).filter((id) => id.startsWith('J')), ...left].sort()).toEqual([...G.members].sort())
  })
})

describe('pemeriksaan konsistensi', () => {
  const seats = () => assignSeats(G, NPC_JAMAAH).seats
  test('data rombongan bawaan konsisten', () => {
    expect(identityProblems(G, NPC_PROFILES, allRooms(), seats())).toEqual([])
  })
  test('kesalahan terdeteksi: kursi ganda, kamar campur, kapasitas, pendamping, profil hilang', () => {
    const s = seats()
    expect(identityProblems(G, NPC_PROFILES, allRooms(), [...s.slice(0, -1), { ...s[s.length - 1], seat: 4 }]).join()).toContain('kursi yang dipakai dua penumpang')
    expect(identityProblems(G, NPC_PROFILES, allRooms(), s.filter((x) => x.npcId !== 'J05')).join()).toContain('J05 belum mendapat kursi')
    expect(identityProblems(G, NPC_PROFILES, allRooms(), [...s, { vehicleId: 'BUS-2', seat: 40, npcId: 'DR1' }]).join()).toContain('Pengemudi')
    const campur = rooms('madinah').map((r) => (r.type === 'Pria' ? { ...r, occupants: [...r.occupants, 'J07'] } : r.type === 'Wanita' ? { ...r, occupants: r.occupants.filter((id) => id !== 'J07') } : r))
    expect(identityProblems(G, NPC_PROFILES, campur, s).join()).toContain('mencampur pria dan wanita')
    const sesak = rooms('madinah').map((r) => ({ ...r, capacity: 1 }))
    expect(identityProblems(G, NPC_PROFILES, sesak, s).join()).toContain('melebihi kapasitas')
    const tanpa: NpcProfile[] = NPC_PROFILES.map((p) => (p.id === 'J09' ? { ...p, companionId: undefined } : p))
    expect(identityProblems(G, tanpa, allRooms(), s).join()).toContain('belum punya pendamping')
    expect(identityProblems(G, NPC_PROFILES.filter((p) => p.id !== 'TL1'), allRooms(), s).join()).toContain('TL1 tidak punya profil')
  })
})

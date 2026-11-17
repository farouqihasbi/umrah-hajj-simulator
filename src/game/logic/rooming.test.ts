import { describe, expect, test } from 'bun:test'
import { ARRIVAL_STEPS_FOR_TEST } from './roomingTestUtil'
import { HOTELS } from '../data/hotels'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { ZAMZAM_STEPS } from '../data/zamzam'
import { ROOMS, ROSTER, partyForChapter, roomRegion, roomsOccupied } from './group'
import { ROOM_BEDS, roomingIssues } from './hotel'
import { npcTag, standing, visibleIds } from './npcWorld'
import { ROOMING, checkInRoom, enterLobby, groupRooming, nextRoom, roomingNote, roomingStage, roomingStatus, stayFor, type HotelId } from './rooming'

const HOTEL_IDS: HotelId[] = ['madinah', 'zamzam']
const all = (p: ReturnType<typeof partyForChapter>, hotel: HotelId) => { let q = p; const order: string[][] = []; for (let r = nextRoom(q, hotel); r.length; r = nextRoom(q, hotel)) { order.push(r); q = checkInRoom(q, r) } return { party: q, order } }

describe('rooming list rombongan yang dilihat pemain', () => {
  test('memuat seluruh jamaah rombongan tepat sekali, ditambah pemain di kamarnya', () => {
    for (const hotel of HOTEL_IDS) for (const female of [false, true]) {
      const rows = groupRooming(hotel, 'Fulan', female)
      expect(roomingIssues(rows)).toEqual([])
      expect(rows.flatMap((r) => r.ids).sort()).toEqual([...TRAVEL_GROUP.members].sort())
      const mine = rows.filter((r) => r.mine)
      expect(mine.length).toBe(1)
      expect(mine[0].room).toBe(HOTELS[hotel].roomNo); expect(mine[0].guests[0]).toBe('Fulan'); expect(mine[0].women).toBe(female)
      for (const r of rows) expect(r.guests.length).toBeLessThanOrEqual(ROOM_BEDS[r.type])
      expect(rows.map((r) => r.room)).toEqual([...rows.map((r) => r.room)].sort())
    }
  })
  test('pemain sekamar dengan jamaah sejenis; kamar keluarga tidak pernah ditambahi pemain', () => {
    for (const hotel of HOTEL_IDS) for (const female of [false, true]) {
      const rows = groupRooming(hotel, 'A', female), mine = rows.find((r) => r.mine)!
      expect(mine.ids.every((id) => (NPC_BY_ID[id].gender === 'wanita') === female)).toBe(true)
      for (const r of rows.filter((x) => x.type === 'family')) { expect(r.mine).toBeUndefined(); expect(r.women).toBeNull() }
      for (const r of rows.filter((x) => x.women !== null)) expect(r.ids.every((id) => (NPC_BY_ID[id].gender === 'wanita') === r.women)).toBe(true)
    }
  })
  test('data menginap: kamar pemain, lantai hotel, teman sekamar dari rombongan; nama kosong diterima', () => {
    const s = stayFor('zamzam', '  ', false)
    expect(s).toEqual({ hotel: 'zamzam', room: '1207', floor: 12, type: 'twin', mates: [NPC_BY_ID.J06.short] })
    expect(groupRooming('zamzam', '  ', false).find((r) => r.mine)!.guests[0]).toBe('Jamaah')
    expect(stayFor('madinah', 'A', true)).toEqual({ hotel: 'madinah', room: '512', floor: 5, type: 'triple', mates: [NPC_BY_ID.J07.short, NPC_BY_ID.J08.short] })
  })
})

describe('check-in rombongan di hotel', () => {
  test('tahap mengikuti langkah check-in pemain', () => {
    const ids = ZAMZAM_STEPS.map((s) => s.id), c = ids.indexOf('checkin')
    expect(roomingStage(ids, 0, 'checkin')).toBe('luar')
    expect(roomingStage(ids, c, 'checkin')).toBe('lobi')
    expect(roomingStage(ids, c + 1, 'checkin')).toBe('kamar')
    expect(roomingStage(ids, null, 'checkin')).toBe('kamar')
    for (const [mode, cfg] of Object.entries(ROOMING)) expect((mode === 'zamzam' ? ids : ARRIVAL_STEPS_FOR_TEST).includes(cfg.check)).toBe(true)
  })
  test('Makkah: rombongan masuk dari depan hotel ke lobi lewat pintu, lalu check-in kamar demi kamar', () => {
    const cfg = ROOMING.zamzam, start = partyForChapter('c6')
    expect(visibleIds(start, 'makkah').length).toBe(ROSTER.length)
    expect(roomingNote(start, 'zamzam')).toBeNull()
    let p = enterLobby(start, cfg.hotel, cfg.at)
    expect(enterLobby(p, cfg.hotel, cfg.at)).toBe(p)
    expect(visibleIds(p, 'makkah')).toEqual([]); expect(standing(p, 'zlobby').length).toBe(ROSTER.length)
    expect(roomingNote(p, 'zamzam')).toContain('0 dari 5')
    const first = nextRoom(p, 'zamzam')
    expect(first.some((id) => NPC_BY_ID[id].mobility === 'kursiRoda')).toBe(true)
    p = checkInRoom(p, first)
    for (const id of first) { expect(p.npcs[id].state).toBe('RESTING'); expect(p.npcs[id].checkedIn).toBe('zlobby'); expect(npcTag(p, id)).toContain('beristirahat') }
    expect(standing(p, 'zlobby').length).toBe(ROSTER.length - first.length)
    expect(roomingNote(p, 'zamzam')).toContain('1 dari 5')
    const done = all(p, 'zamzam')
    expect(done.order.flat().length).toBe(TRAVEL_GROUP.members.length - first.length)
    expect(roomingStatus(done.party, 'zamzam')).toMatchObject({ filled: 5, total: 5 })
    expect(roomingNote(done.party, 'zamzam')).toBeNull()
    for (const r of roomsOccupied(done.party, 'zamzam')) expect(r.inside).toEqual(r.expected)
    // petugas tetap di lobi; tidak ada jamaah yang tersisa di lobi
    expect(visibleIds(done.party, 'zlobby').sort()).toEqual([TRAVEL_GROUP.mutawwifId, TRAVEL_GROUP.tourLeaderId].sort())
    expect(enterLobby(done.party, cfg.hotel, cfg.at)).toBe(done.party)
  })
  test('yang lain tidak bergeser saat satu kamar pergi', () => {
    const cfg = ROOMING.zamzam, p = enterLobby(partyForChapter('c6'), cfg.hotel, cfg.at), q = checkInRoom(p, ROOMS.find((r) => r.hotel === 'zamzam' && r.room === '1201')!.occupants)
    const before = new Map(standing(p, 'zlobby').map((n) => [n.id, [n.x, n.z]]))
    for (const n of standing(q, 'zlobby')) expect([n.x, n.z]).toEqual(before.get(n.id)!)
  })
  test('lobi Tower Zamzam: tidak ada yang bertumpuk, semua di dalam lobi dan di luar perabot', () => {
    const cfg = ROOMING.zamzam, list = standing(enterLobby(partyForChapter('c6'), cfg.hotel, cfg.at), 'zlobby')
    // perabot lobi (render/makkah/ZamzamHotel.tsx: ZLobby): [x, z, lebar, dalam]
    const blocks: [number, number, number, number][] = [[0, -7, 8, 1.4], [-11.5, -7.2, 5, 1.1], [11, 6.5, 6, 1.2], [-8, 6.4, 2.6, 1], [-11.2, 4, 1, 2.6], [-8, 4, 1.3, 0.9], [8, 1.2, 1.1, 1.1], [-8.4, -5.6, 1.1, 0.6]]
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) expect(Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z)).toBeGreaterThanOrEqual(0.7)
    for (const n of list) {
      expect(Math.abs(n.x)).toBeLessThan(13); expect(Math.abs(n.z)).toBeLessThan(7.5)
      for (const [bx, bz, w, d] of blocks) expect(Math.abs(n.x - bx) < w / 2 + 0.4 && Math.abs(n.z - bz) < d / 2 + 0.4).toBe(false)
    }
  })
  test('Madinah (bab kedatangan): rombongan berkumpul di lobi untuk check-in, lalu ke kamar', () => {
    const cfg = ROOMING.tibaMed, start = partyForChapter('c1')
    expect(visibleIds(start, 'city')).toEqual([])
    const p = enterLobby(start, cfg.hotel, cfg.at)
    expect(visibleIds(p, 'city')).toEqual(ROSTER)
    const done = all(p, 'madinah').party
    expect(roomingStatus(done, 'madinah').filled).toBe(5)
    for (const id of TRAVEL_GROUP.members) { expect(done.npcs[id].checkedIn).toBe('city'); expect(done.npcs[id].region).toBe(roomRegion('madinah', ROOMS.find((r) => r.hotel === 'madinah' && r.occupants.includes(id))!.room)) }
    expect(visibleIds(done, 'city').length).toBe(2)
  })
})

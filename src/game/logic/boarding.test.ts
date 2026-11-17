import { describe, expect, test } from 'bun:test'
import { HARI1_STEPS } from '../data/hari1'
import { MADINAH_STEPS } from '../data/madinahMission'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { arriveAt, boardAll, boardingNote, departWithPlayer, groupPhase, manifestRows, nextBoarders, notSeatedYet, readyToDepart, reconcile, seat } from './boarding'
import { ROSTER, STOPS, attendance, excursionParty, groupStatus, partyForChapter, rosterOf, type Party } from './group'
import { newJourney } from './journey'
import { PLAYER_ID, PLAYER_SEAT } from './npc'
import { chairPair } from './npcWorld'
import { sanitizeParty } from './partySave'

const TL = TRAVEL_GROUP.tourLeaderId, MW = TRAVEL_GROUP.mutawwifId
const states = (p: Party) => [...new Set(rosterOf(p).map((id) => p.npcs[id].state))]
const to = (p: Party, step: string | null, quba: boolean, arrived = false) => { const g = groupPhase(step, quba, arrived); return reconcile(p, g.phase, g.at, quba ? STOPS.halteQuba : STOPS.halteNabawi) }
/** semua jamaah duduk, kelompok demi kelompok, seperti di dunia */
const seatAll = (p: Party) => { let q = p; const order: string[][] = []; for (let b = nextBoarders(q); b.length; b = nextBoarders(q)) { order.push(b); q = seat(q, b) } return { party: q, order } }

describe('boarding dan manifest: awal misi rombongan', () => {
  test('jamaah dan Tour Leader sudah berkumpul di lobi; mutawwif menunggu di Quba dan tidak dihitung', () => {
    const p = excursionParty()
    expect(rosterOf(p)).not.toContain(MW)
    expect(rosterOf(p).length).toBe(ROSTER.length - 1)
    expect(attendance(p).missing).toEqual([])
    expect(p.group.meeting).toEqual(STOPS.lobi)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP'])
    expect(partyForChapter('c3')).toEqual(p)
  })
  test('langkah misi yang dipakai penerjemah kegiatan memang ada di kedua misi rombongan', () => {
    const ids = [...HARI1_STEPS, ...MADINAH_STEPS].map((s) => s.id)
    for (const id of ['ikut', 'naikbus', 'mutawwif', 'pulangbus', 'hotel', 'qiblatain', 'pulang']) expect(ids).toContain(id)
  })
})

describe('boarding dan manifest: menyesuaikan rombongan dengan langkah misi', () => {
  test('bila keadaan sudah sesuai, Party yang sama dikembalikan (tidak ada perubahan tiap frame)', () => {
    let p = excursionParty()
    for (const [step, quba, arrived] of [['temutl', false, false], ['ikut', false, false], ['ikut', false, true], ['naikbus', false, true]] as const) {
      p = to(p, step, quba, arrived)
      expect(to(p, step, quba, arrived)).toBe(p)
    }
  })
  test('misi Hari Pertama dari lobi sampai kembali ke hotel', () => {
    let p = to(excursionParty(), 'temutl', false)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP'])
    p = to(p, 'ikut', false)
    expect(states(p)).toEqual(['FOLLOWING_LEADER'])
    p = to(p, 'ikut', false, true)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP']); expect(p.group.meeting).toEqual(STOPS.halteNabawi)
    p = to(p, 'naikbus', false, true)
    expect(p.group.boardingOpen).toBe(true); expect(states(p)).toEqual(['BOARDING_BUS'])
    expect(groupStatus(p)).toBe('PREPARING')
    p = seatAll(p).party
    expect(readyToDepart(p)).toBe(true)
    const d = departWithPlayer(p)
    expect(d.ok).toBe(true); p = d.party
    expect(groupStatus(p)).toBe('TRAVELING'); expect(states(p)).toEqual(['RIDING_VEHICLE'])
    // tiba di Quba: turun dan berkumpul di halte
    p = to(p, 'naikbus', true)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP']); expect(p.group.meeting).toEqual(STOPS.halteQuba); expect(p.group.playerBoarded).toBe(false)
    expect(rosterOf(p).every((id) => !p.npcs[id].boarded && p.npcs[id].region === 'city')).toBe(true)
    p = to(p, 'mutawwif', true)
    expect(states(p)).toEqual(['FOLLOWING_LEADER'])
    p = to(p, 'mutawwif', true, true)
    expect(p.group.meeting).toEqual(STOPS.quba)
    p = to(p, 'pulangbus', true)
    expect(states(p)).toEqual(['FOLLOWING_LEADER'])
    p = to(p, 'pulangbus', true, true)
    expect(states(p)).toEqual(['BOARDING_BUS'])
    p = departWithPlayer(seatAll(p).party).party
    p = to(p, 'pulangbus', false)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP']); expect(p.group.meeting).toEqual(STOPS.halteNabawi)
    p = to(p, 'hotel', false)
    expect(states(p)).toEqual(['FOLLOWING_LEADER'])
    p = to(p, null, false)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP']); expect(p.group.meeting).toEqual(STOPS.lobi)
  })
  test('mutawwif tidak pernah tersentuh selama ziarah kota', () => {
    let p = excursionParty()
    const mw = p.npcs[MW]
    p = to(p, 'ikut', false); p = to(p, 'naikbus', false, true); p = departWithPlayer(seatAll(p).party).party; p = to(p, 'naikbus', true)
    expect(p.npcs[MW]).toBe(mw)
  })
  test('simpanan di tengah boarding dilanjutkan: yang sudah duduk tetap duduk', () => {
    let p = to(to(excursionParty(), 'ikut', false), 'naikbus', false, true)
    p = seat(p, nextBoarders(p))
    const again = to(p, 'naikbus', false, true)
    expect(again).toBe(p)
    expect(sanitizeParty(JSON.parse(JSON.stringify(p)), newJourney())).toEqual(p)
  })
})

describe('boarding dan manifest: urutan naik dan keberangkatan', () => {
  const open = () => to(to(excursionParty(), 'ikut', false), 'naikbus', false, true)
  test('jamaah berkursi roda dan pendampingnya naik lebih dulu, bersama-sama; Tour Leader tidak ikut antrean', () => {
    const { order } = seatAll(open()), pair = chairPair(TRAVEL_GROUP.members)!
    expect(order[0]).toEqual([pair.rider, pair.pusher!])
    expect(order.flat()).not.toContain(TL)
    expect(order.flat().sort()).toEqual([...TRAVEL_GROUP.members].sort())
    expect(new Set(order.flat()).size).toBe(order.flat().length)
  })
  test('bus tidak berangkat selama masih ada jamaah yang belum duduk, dan namanya disebut', () => {
    let p = open()
    p = seat(p, nextBoarders(p))
    const left = notSeatedYet(p), r = departWithPlayer(p)
    expect(left.length).toBe(TRAVEL_GROUP.members.length - 2)
    expect(r.ok).toBe(false); expect(r.party).toBe(p)
    for (const id of left) expect(r.notes.join(' ')).toContain(NPC_BY_ID[id].short)
    expect(readyToDepart(p)).toBe(false)
  })
  test('bus tidak berangkat bila rombongan belum berkumpul di halte', () => {
    const r = departWithPlayer(to(excursionParty(), 'ikut', false))
    expect(r.ok).toBe(false); expect(r.notes.join(' ')).toContain('belum berkumpul')
  })
  test('saat berangkat: pemain dan Tour Leader ikut duduk, manifest lengkap', () => {
    const p = departWithPlayer(seatAll(open()).party).party
    expect(p.npcs[TL].boarded).toBe(true); expect(p.group.playerBoarded).toBe(true)
    expect(manifestRows(p).every((r) => r.status === 'duduk')).toBe(true)
  })
  test('manifest: tiap penumpang satu kursi, pemain di kursinya, mutawwif tidak tercantum', () => {
    const p = open(), rows = manifestRows(p)
    expect(rows.length).toBe(rosterOf(p).length + 1)
    expect(new Set(rows.map((r) => r.seat)).size).toBe(rows.length)
    expect(rows.every((r) => r.seat !== null && r.seat >= 1 && r.seat <= TRAVEL_GROUP.vehicle.seats)).toBe(true)
    expect(rows.find((r) => r.id === PLAYER_ID)!.seat).toBe(PLAYER_SEAT)
    expect(rows.some((r) => r.id === MW)).toBe(false)
    expect(rows.map((r) => r.seat)).toEqual([...rows.map((r) => r.seat)].sort((a, b) => a! - b!))
    expect(rows.every((r) => r.status === 'antre')).toBe(true)
  })
  test('keterangan HUD mengikuti jumlah yang sudah duduk', () => {
    let p = open()
    expect(boardingNote(excursionParty())).toBeNull()
    expect(boardingNote(p)).toContain(`0 dari ${TRAVEL_GROUP.members.length}`)
    p = seat(p, nextBoarders(p))
    expect(boardingNote(p)).toContain(`2 dari ${TRAVEL_GROUP.members.length}`)
    expect(boardingNote(seatAll(p).party)).toContain('giliran Anda')
  })
})

describe('boarding dan manifest: tempat ziarah yang rombongannya belum digambar', () => {
  test('tiba, turun, lalu naik lagi seketika; bus bisa berangkat', () => {
    let p = departWithPlayer(seatAll(to(to(excursionParty(), 'ikut', false), 'naikbus', false, true)).party).party
    const site = { region: 'qiblatain', name: 'Masjid Qiblatain' }
    p = arriveAt(p, site)
    expect(states(p)).toEqual(['WAITING_FOR_GROUP']); expect(rosterOf(p).every((id) => p.npcs[id].region === 'qiblatain')).toBe(true)
    p = boardAll(p, site)
    expect(readyToDepart(p)).toBe(true)
    const d = departWithPlayer(p)
    expect(d.ok).toBe(true)
    // kembali ke kota pada langkah pulang: turun di halte lalu berjalan ke hotel
    const q = to(d.party, 'pulang', false)
    expect(states(q)).toEqual(['FOLLOWING_LEADER']); expect(rosterOf(q).every((id) => q.npcs[id].region === 'city')).toBe(true)
  })
})

describe('simpanan: daftar yang tidak ikut', () => {
  test('daftar berisi id yang tidak dikenal ditolak dan diganti keadaan yang koheren', () => {
    const p = excursionParty(), bad = { ...p, group: { ...p.group, away: ['X99'] } }
    expect(sanitizeParty(JSON.parse(JSON.stringify(bad)), newJourney())).not.toEqual(bad)
  })
})

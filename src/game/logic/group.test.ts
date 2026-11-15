import { describe, expect, test } from 'bun:test'
import { HOTELS } from '../data/hotels'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { CHAPTERS, newJourney } from './journey'
import { PLAYER_ID } from './npc'
import { BUS_REGION } from './npcBehavior'
import {
  ESCORTS, LINKS, ROOMS, ROSTER, SEATS, allArrive, allSeated, attendance, boarded, callMeeting, checkInNpc, depart, disembark, groupStatus, ihramSummary, lead, manifestCheck,
  miqatCheck, missingNotice, newParty, notInIhram, npcEvent, openBoarding, partyForChapter, partyForJourney, playerBoards, ritual, roomRegion, roomsOccupied, vehicleArrives, walkTo, walkable, wear, type Party, type Result,
} from './group'

const G = TRAVEL_GROUP
const LOBI = { region: 'city', name: 'lobi hotel Madinah' }
/** lanjutkan hanya bila langkah berhasil */
const ok = (r: Result): Party => { if (!r.ok) throw new Error(r.notes.join(' | ')); return r.party }
/** rombongan lengkap berkumpul di lobi Madinah */
const gathered = (): Party => ok(allArrive(ok(callMeeting(newParty('city'), LOBI))))
/** rombongan lengkap duduk di bus, termasuk pemain */
const seated = (p: Party = gathered()): Party => playerBoards(ok(allSeated(ok(openBoarding(p)))))

describe('GroupDirector: susunan rombongan', () => {
  test('sepuluh jamaah, Tour Leader dan mutawwif dihitung; pengemudi tetap di bus', () => {
    expect(ROSTER.length).toBe(12); expect(ESCORTS).toEqual([G.tourLeaderId, G.mutawwifId])
    const p = newParty('city')
    expect(Object.keys(p.npcs).length).toBe(13)
    expect(p.npcs[G.driverId]).toMatchObject({ state: 'RIDING_VEHICLE', region: BUS_REGION })
    expect(groupStatus(p)).toBe('NOT_READY'); expect(attendance(p).missing.length).toBe(12)
    expect(new Set(SEATS.map((s) => s.seat)).size).toBe(SEATS.length)
  })
  test('sambungan kawasan berasal dari pintu dan lift yang ada; antarkota hanya dengan bus', () => {
    expect(walkable('city', 'koridor')).toBe(true); expect(walkable('makkah', HOTELS.zamzam.lobby)).toBe(true); expect(walkable(HOTELS.zamzam.lobby, HOTELS.zamzam.corridor)).toBe(true)
    for (const r of ROOMS) expect(walkable(roomRegion(r.hotel, r.room), HOTELS[r.hotel as 'madinah' | 'zamzam'].lobby)).toBe(true)
    expect(walkable('city', 'birali')).toBe(false); expect(walkable('city', 'makkah')).toBe(false); expect(walkable('birali', 'makkah')).toBe(false)
    expect(walkable(roomRegion('madinah', ROOMS[0].room), 'makkah')).toBe(false)
    expect(LINKS.length).toBeGreaterThan(6)
  })
})

describe('GroupDirector: titik kumpul dan kehadiran', () => {
  test('dipanggil berkumpul: yang bebas berjalan ke titik kumpul, hadir setelah tiba', () => {
    const called = ok(callMeeting(newParty('city'), LOBI, 'Berangkat ke Bir Ali'))
    expect(ROSTER.every((id) => called.npcs[id].state === 'MOVING_TO_MEETING_POINT')).toBe(true)
    expect(groupStatus(called)).toBe('PREPARING'); expect(attendance(called).present).toEqual([]); expect(called.group.mission).toBe('Berangkat ke Bir Ali')
    const all = ok(allArrive(called))
    expect(attendance(all)).toEqual({ present: ROSTER, missing: [] }); expect(missingNotice(all)).toBeNull()
  })
  test('satu jamaah belum tiba: disebut namanya, rombongan tidak berjalan dan boarding tidak dibuka', () => {
    const p = ok(allArrive(ok(callMeeting(newParty('city'), LOBI)), ['J07']))
    expect(attendance(p).missing).toEqual(['J07']); expect(missingNotice(p)).toBe('Belum hadir di lobi hotel Madinah: Bu Fatimah')
    const jalan = lead(p)
    expect(jalan.ok).toBe(false); expect(jalan.party).toBe(p); expect(jalan.notes.join(' ')).toContain('Bu Fatimah')
    const naik = openBoarding(p)
    expect(naik.ok).toBe(false); expect(naik.party).toBe(p); expect(p.group.boardingOpen).toBe(false)
    expect(ROSTER.filter((id) => id !== 'J07').every((id) => p.npcs[id].state === 'WAITING_FOR_GROUP')).toBe(true)
    // setelah ia tiba, semuanya berjalan
    const lengkap = ok(npcEvent(p, 'J07', 'arrivedMeeting'))
    expect(lead(lengkap).ok).toBe(true)
  })
  test('jamaah yang berada di kota lain tidak bisa dipanggil berjalan kaki, dan dilaporkan', () => {
    const p = newParty('city'), far: Party = { ...p, npcs: { ...p.npcs, J05: { ...p.npcs.J05, region: 'makkah' } } }
    const r = callMeeting(far, LOBI)
    expect(r.ok).toBe(false); expect(r.notes.join(' ')).toContain('Pak Rafi'); expect(r.party.npcs.J05.state).toBe('IDLE'); expect(r.party.npcs.J05.region).toBe('makkah')
  })
  test('terpisah saat berjalan: kehadiran berkurang, menyusul, lalu lengkap lagi', () => {
    const jalan = ok(lead(gathered()))
    const lost = ok(npcEvent(jalan, 'J05', 'lost'))
    expect(lost.npcs.J05.state).toBe('REGROUPING')
    // rombongan tidak bisa pindah kawasan selama ada yang belum berjalan bersama
    expect(walkTo(lost, { region: 'koridor', name: 'koridor lantai kamar' }).ok).toBe(false)
    const back = ok(npcEvent(lost, 'J05', 'regrouped'))
    expect(back.npcs.J05.state).toBe('WAITING_FOR_GROUP')
  })
})

describe('GroupDirector: boarding dan manifest', () => {
  test('boarding ditolak bila bus belum ada di titik kumpul', () => {
    const p = gathered()
    expect(openBoarding({ ...p, group: { ...p.group, vehicleRegion: null } }).notes).toEqual(['Bus belum tiba'])
    expect(openBoarding({ ...p, group: { ...p.group, vehicleRegion: 'birali' } }).notes).toEqual(['Bus tidak berada di titik kumpul'])
  })
  test('semua antre lalu duduk di kursi masing-masing; tidak ada kursi yang dipakai dua orang', () => {
    const q = ok(openBoarding(gathered()))
    expect(ROSTER.every((id) => q.npcs[id].state === 'BOARDING_BUS')).toBe(true); expect(boarded(q)).toEqual([])
    const s = ok(allSeated(q))
    expect(boarded(s)).toEqual(ROSTER); expect(ROSTER.every((id) => s.npcs[id].region === BUS_REGION)).toBe(true)
    const kursi = ROSTER.map((id) => SEATS.find((x) => x.npcId === id)!.seat)
    expect(new Set(kursi).size).toBe(ROSTER.length)
  })
  test('bus tidak berangkat selama ada yang belum duduk, termasuk pemain; manifest menyebut siapa', () => {
    const q = ok(openBoarding(gathered())), kurang = ok(allSeated(q, ['J09']))
    expect(manifestCheck(kurang).notSeated).toEqual(['J09', PLAYER_ID])
    const gagal = depart(playerBoards(kurang))
    expect(gagal.ok).toBe(false); expect(gagal.notes.join(' ')).toContain('Pak Hasan'); expect(gagal.party.group.vehicleRegion).toBe('city')
    const semua = ok(npcEvent(kurang, 'J09', 'seated'))
    expect(groupStatus(semua)).toBe('READY_TO_DEPART')
    const tanpaPemain = depart(semua)
    expect(tanpaPemain.ok).toBe(false); expect(tanpaPemain.notes.join(' ')).toContain('Anda')
    const jalan = ok(depart(playerBoards(semua)))
    expect(groupStatus(jalan)).toBe('TRAVELING'); expect(jalan.group.vehicleRegion).toBeNull(); expect(depart(jalan).ok).toBe(false)
  })
  test('selama bus berjalan tidak ada yang turun; setelah tiba semua turun di tempat bus berhenti', () => {
    const jalan = ok(depart(seated()))
    expect(disembark(jalan, { region: 'birali', name: 'parkir Bir Ali' }).ok).toBe(false)
    expect(npcEvent(jalan, 'J01', 'exitVehicle').ok).toBe(false)
    const tiba = ok(vehicleArrives(jalan, 'birali', 'Bir Ali'))
    expect(groupStatus(tiba)).toBe('ARRIVED'); expect(vehicleArrives(tiba, 'makkah', 'Makkah').ok).toBe(false)
    const turun = ok(disembark(tiba, { region: 'birali', name: 'parkir Bir Ali' }))
    expect(ROSTER.every((id) => turun.npcs[id].region === 'birali' && !turun.npcs[id].boarded && turun.npcs[id].state === 'WAITING_FOR_GROUP')).toBe(true)
    expect(attendance(turun).missing).toEqual([]); expect(turun.group.playerBoarded).toBe(false)
  })
})

describe('GroupDirector: status ihram per NPC', () => {
  const diBirAli = (): Party => ok(disembark(ok(vehicleArrives(ok(depart(seated())), 'birali', 'Bir Ali')), { region: 'birali', name: 'parkir Bir Ali' }))
  test('langkah ritual satu jamaah tidak mengubah jamaah lain, dan memakai kain ihram bukan berihram', () => {
    let p = diBirAli()
    p = wear(p, 'J01', 'ihram')
    expect(p.npcs.J01.clothing).toBe('ihram'); expect(p.npcs.J01.ihram).toBe('NOT_PREPARED')
    for (const e of ['startPrep', 'ready', 'niat'] as const) p = ritual(p, 'J01', e)
    expect(p.npcs.J01.ihram).toBe('IN_IHRAM')
    for (const id of G.members.filter((x) => x !== 'J01')) expect(p.npcs[id].ihram).toBe('NOT_PREPARED')
    expect(ihramSummary(p)).toEqual({ IN_IHRAM: 1, NOT_PREPARED: 9 })
    expect(notInIhram(p).length).toBe(9); expect(miqatCheck(p).ok).toBe(false)
    // status rombongan hanya ringkasan: tetap ARRIVED walau status ihram anggota berbeda-beda
    expect(groupStatus(p)).toBe('ARRIVED')
    expect(ritual(p, 'TIDAK-ADA', 'niat')).toBe(p)
  })
  test('rombongan baru dinyatakan siap melanjutkan dari miqat setelah tiap jamaah menyelesaikan langkahnya sendiri', () => {
    let p = diBirAli()
    for (const id of G.members.filter((x) => x !== 'J08')) for (const e of ['startPrep', 'ready', 'niat'] as const) p = ritual(p, id, e)
    expect(miqatCheck(p)).toEqual({ ok: false, note: 'Belum menyelesaikan langkah ihram: Bu Nur' })
    p = ritual(ritual(p, 'J08', 'startPrep'), 'J08', 'ready')
    expect(miqatCheck(p).ok).toBe(false)
    p = ritual(p, 'J08', 'niat')
    expect(miqatCheck(p).ok).toBe(true); expect(ihramSummary(p)).toEqual({ IN_IHRAM: 10 })
    // petugas tidak dihitung sebagai jamaah yang berihram di simulasi ini
    for (const id of ESCORTS) expect(p.npcs[id].ihram).toBe('NOT_PREPARED')
  })
})

describe('GroupDirector: misi rombongan Madinah → Bir Ali → Makkah (sepuluh jamaah)', () => {
  test('alur lengkap: kumpul, manifest, bus, miqat, bus, tiba, hotel, kamar', () => {
    // 1–4: pengumuman, berkumpul, manifest, naik bus
    let p = ok(callMeeting(newParty('city'), LOBI, 'Rombongan umrah Madinah ke Makkah'))
    p = ok(allArrive(p))
    p = seated(p)
    expect(manifestCheck(p).notSeated).toEqual([])
    // 5–6: ke Bir Ali, turun
    p = ok(vehicleArrives(ok(depart(p)), 'birali', 'Bir Ali'))
    p = ok(disembark(p, { region: 'birali', name: 'parkir Bir Ali' }))
    // 7: arahan miqat
    for (const id of ROSTER) p = ok(npcEvent(p, id, 'startLearning'))
    expect(ROSTER.every((id) => p.npcs[id].state === 'LEARNING_MANASIK')).toBe(true)
    // selama bimbingan berlangsung boarding tidak bisa dibuka
    expect(openBoarding(p).ok).toBe(false)
    for (const id of ROSTER) p = ok(npcEvent(p, id, 'learningDone'))
    // 8: tiap jamaah menyelesaikan langkah persiapannya sendiri
    for (const id of G.members) { if (NPC_BY_ID[id].gender === 'pria') p = wear(p, id, 'ihram'); for (const e of ['startPrep', 'ready', 'niat'] as const) p = ritual(p, id, e) }
    expect(miqatCheck(p).ok).toBe(true)
    // 9–11: kembali ke bus, melanjutkan, tiba di Makkah
    p = seated(p)
    p = ok(vehicleArrives(ok(depart(p)), 'makkah', 'Makkah'))
    expect(G.members.every((id) => p.npcs[id].ihram === 'IN_IHRAM')).toBe(true)
    // 12–13: turun, berjalan bersama ke lobi hotel
    p = ok(disembark(p, { region: 'makkah', name: 'depan hotel Tower Zamzam' }))
    p = ok(lead(p))
    p = ok(walkTo(p, { region: HOTELS.zamzam.lobby, name: 'lobi hotel Tower Zamzam' }))
    expect(ROSTER.every((id) => p.npcs[id].region === HOTELS.zamzam.lobby)).toBe(true)
    // 14–15: rooming list, tiap jamaah ke kamar bersamanya
    for (const id of G.members) p = ok(checkInNpc(p, id))
    const kamar = roomsOccupied(p, 'zamzam')
    for (const k of kamar) expect(k.inside.sort()).toEqual([...k.expected].sort())
    expect(kamar.flatMap((k) => k.inside).length).toBe(10); expect(kamar.length).toBeLessThan(10)
    expect(G.members.every((id) => p.npcs[id].state === 'RESTING' && p.npcs[id].checkedIn === HOTELS.zamzam.lobby)).toBe(true)
    // status ihram tidak berubah karena naik bus, turun, masuk hotel, atau masuk kamar
    expect(ihramSummary(p)).toEqual({ IN_IHRAM: 10 })
    // 16: jadwal berikutnya: dipanggil dari kamar, berjalan ke lobi lewat koridor dan lift
    p = ok(callMeeting(p, { region: HOTELS.zamzam.lobby, name: 'lobi hotel Tower Zamzam' }, 'Menuju Masjidil Haram'))
    expect(G.members.every((id) => p.npcs[id].state === 'MOVING_TO_MEETING_POINT' && p.npcs[id].region.startsWith('room:zamzam:'))).toBe(true)
    expect(attendance(p).present).toEqual(ESCORTS)
    p = ok(allArrive(p))
    expect(attendance(p).missing).toEqual([]); expect(G.members.every((id) => p.npcs[id].region === HOTELS.zamzam.lobby)).toBe(true)
    expect(p.group.mission).toBe('Menuju Masjidil Haram'); expect(ihramSummary(p)).toEqual({ IN_IHRAM: 10 })
  })
  test('check-in ditolak di luar lobi hotel', () => {
    const p = ok(disembark(ok(vehicleArrives(ok(depart(seated())), 'makkah', 'Makkah')), { region: 'makkah', name: 'depan hotel' }))
    const r = checkInNpc(p, 'J01')
    expect(r.ok).toBe(false); expect(r.notes.join(' ')).toContain('Belum berada di lobi hotel')
  })
})

describe('keadaan rombongan di awal tiap bab perjalanan', () => {
  test('kawasan dan status ihram mengikuti cerita: Madinah belum berihram, sesudah miqat berihram, selesai sudah tahallul', () => {
    const at = (mode: string) => partyForChapter(CHAPTERS.find((c) => c.mode === mode)!.id)
    for (const mode of ['tibaMed', 'nabawi', 'madinah', 'miqat']) {
      const p = at(mode)
      expect(G.members.every((id) => p.npcs[id].region === 'city' && p.npcs[id].ihram === 'NOT_PREPARED')).toBe(true)
    }
    expect(at('tibaMed').npcs.J01.checkedIn).toBeNull(); expect(at('nabawi').npcs.J01.checkedIn).toBe('city')
    const bus = at('keMakkah')
    expect(groupStatus(bus)).toBe('TRAVELING'); expect(G.members.every((id) => bus.npcs[id].state === 'RIDING_VEHICLE' && bus.npcs[id].ihram === 'IN_IHRAM' && bus.npcs[id].boarded)).toBe(true)
    for (const mode of ['zamzam', 'interior', 'umrah']) {
      const p = at(mode)
      expect(G.members.every((id) => p.npcs[id].region === 'makkah' && p.npcs[id].ihram === 'IN_IHRAM')).toBe(true)
      expect(p.npcs.J01.checkedIn).toBe(mode === 'zamzam' ? null : HOTELS.zamzam.lobby)
      // pria berihram mengenakan kain ihram; busana wanita tidak berubah
      expect(p.npcs.J01.clothing).toBe('ihram'); expect(p.npcs.J02.clothing).toBe('perjalanan')
    }
    const selesai = partyForChapter(null)
    expect(G.members.every((id) => selesai.npcs[id].ihram === 'TAHALLUL_COMPLETE' && selesai.npcs[id].saiDone)).toBe(true)
    for (const c of CHAPTERS) for (const id of ESCORTS) expect(partyForChapter(c.id).npcs[id].ihram).toBe('NOT_PREPARED')
  })
  test('diturunkan dari progres perjalanan: bab yang sedang dimainkan, atau bab berikutnya', () => {
    expect(partyForJourney(newJourney())).toEqual(partyForChapter('c1'))
    expect(partyForJourney({ active: true, current: 'c6', done: ['c1', 'c2', 'c3', 'c4', 'c5'] })).toEqual(partyForChapter('c6'))
    expect(partyForJourney({ active: false, current: null, done: ['c1', 'c2', 'c3', 'c4'] })).toEqual(partyForChapter('c5'))
    expect(partyForJourney({ active: false, current: null, done: CHAPTERS.map((c) => c.id) })).toEqual(partyForChapter(null))
    // bab terakhir baru saja selesai (masih tercatat sebagai bab yang dimainkan): keadaan akhir, bukan awal bab itu
    expect(partyForJourney({ active: true, current: 'c8', done: CHAPTERS.map((c) => c.id) })).toEqual(partyForChapter(null))
  })
})

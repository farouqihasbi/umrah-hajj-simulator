import { describe, expect, test } from 'bun:test'
import { BEHAVIOR_LABEL, BEHAVIOR_STATES, BUS_REGION, NO_WORLD, SUPER, eventsFrom, isFree, isMoving, newNpcState, npcRitual, npcStep, npcWear, type BehaviorState, type NpcEvent, type NpcState, type World } from './npcBehavior'

const world = (p: Partial<World> = {}): World => ({ ...NO_WORLD, ...p })
const at = (state: BehaviorState, p: Partial<NpcState> = {}): NpcState => ({ ...newNpcState('J01', 'city'), state, ...p })
/** jalankan rangkaian peristiwa; berhenti dan lempar bila ada yang ditolak */
const run = (n: NpcState, w: World, ...events: NpcEvent[]): NpcState => events.reduce((cur, e) => { const r = npcStep(cur, e, w); if (!r.ok) throw new Error(`${e}: ${r.reason}`); return r.npc }, n)

const ALL_EVENTS: NpcEvent[] = ['walk', 'stop', 'callToMeet', 'arrivedMeeting', 'followLeader', 'leaderStopped', 'startBoarding', 'seated', 'exitVehicle', 'exited', 'startCheckIn', 'checkedIn', 'roomReached', 'restOver',
  'startShopping', 'shoppingDone', 'startVisit', 'visitDone', 'startLearning', 'learningDone', 'startTawaf', 'tawafDone', 'startSai', 'saiDone', 'returnHotel', 'arrivedHotel', 'needHelp', 'helped', 'lost', 'regrouped']

describe('mesin perilaku NPC', () => {
  test('sembilan belas state, masing-masing punya kelompok dan label', () => {
    expect(BEHAVIOR_STATES.length).toBe(19); expect(new Set(BEHAVIOR_STATES).size).toBe(19)
    for (const s of BEHAVIOR_STATES) { expect(SUPER[s]).toBeDefined(); expect(BEHAVIOR_LABEL[s].length).toBeGreaterThan(2) }
    expect(isFree('IDLE')).toBe(true); expect(isFree('RIDING_VEHICLE')).toBe(false); expect(isMoving('FOLLOWING_LEADER')).toBe(true); expect(isMoving('WAITING_FOR_GROUP')).toBe(false)
  })
  test('setiap state bisa dicapai dari IDLE dan bisa ditinggalkan (tidak ada jalan buntu)', () => {
    const w = world({ vehicleRegion: 'city', boardingOpen: true, groupComplete: true, hotelLobby: 'city', hasRoom: true, haramRegion: 'city' })
    // penelusuran membedakan NPC yang sudah dan belum selesai tawaf, karena sa'i baru terbuka sesudahnya
    const key = (n: NpcState) => `${n.state}|${n.tawafDone}`
    const seen = new Set<BehaviorState>(['IDLE']), visited = new Set<string>(), queue: NpcState[] = [at('IDLE', { ihram: 'IN_IHRAM' })]
    while (queue.length) {
      const n = queue.shift()!
      for (const e of ALL_EVENTS) {
        // dunia disesuaikan dengan kawasan NPC supaya syarat tempat tidak menghalangi penelusuran
        const r = npcStep(n, e, { ...w, vehicleRegion: n.region === BUS_REGION ? 'city' : n.region, hotelLobby: n.region, haramRegion: n.region })
        if (r.ok && !visited.has(key(r.npc))) { visited.add(key(r.npc)); seen.add(r.npc.state); queue.push(r.npc) }
      }
    }
    expect([...seen].sort()).toEqual([...BEHAVIOR_STATES].sort())
    for (const s of BEHAVIOR_STATES) expect(eventsFrom(s).length).toBeGreaterThan(0)
  })
  test('peristiwa yang tidak berlaku ditolak dan NPC tidak berubah: tidak ada loncatan yang bertentangan', () => {
    const w = world({ vehicleRegion: 'city', boardingOpen: true, groupComplete: true, hotelLobby: 'city', hasRoom: true, haramRegion: 'city' })
    for (const s of BEHAVIOR_STATES) {
      const n = at(s, { ihram: 'IN_IHRAM', tawafDone: true }), allowed = eventsFrom(s)
      for (const e of ALL_EVENTS) {
        const r = npcStep(n, e, w)
        if (!allowed.includes(e)) { expect(r.ok).toBe(false); expect(r.npc).toBe(n); expect(r.reason).toBeTruthy() }
      }
    }
    // contoh yang paling penting: dari dalam bus tidak bisa tawaf, check-in, belanja, atau mengikuti Tour Leader
    const bus = at('RIDING_VEHICLE', { region: BUS_REGION, boarded: true, ihram: 'IN_IHRAM' })
    for (const e of ['startTawaf', 'startSai', 'startCheckIn', 'startShopping', 'followLeader', 'callToMeet', 'roomReached'] as NpcEvent[]) expect(npcStep(bus, e, w).ok).toBe(false)
    // dari kamar tidak bisa langsung naik bus tanpa lewat titik kumpul
    expect(npcStep(at('RESTING'), 'startBoarding', w).ok).toBe(false); expect(npcStep(at('RESTING'), 'seated', w).ok).toBe(false)
  })
  test('bus: tidak naik bila bus belum tiba, bus di kawasan lain, atau boarding belum dibuka', () => {
    const n = at('WAITING_FOR_GROUP')
    expect(npcStep(n, 'startBoarding', world({ vehicleRegion: null, boardingOpen: true })).reason).toBe('Bus belum tiba')
    expect(npcStep(n, 'startBoarding', world({ vehicleRegion: 'birali', boardingOpen: true })).reason).toBe('Bus tidak berada di kawasan ini')
    expect(npcStep(n, 'startBoarding', world({ vehicleRegion: 'city', boardingOpen: false })).reason).toBe('Boarding belum dibuka')
    const q = run(n, world({ vehicleRegion: 'city', boardingOpen: true }), 'startBoarding')
    expect(q.state).toBe('BOARDING_BUS'); expect(q.boarded).toBe(false); expect(q.region).toBe('city')
    // kursi sedang ditempati orang lain, atau bus pergi sebelum ia duduk: tetap antre, belum dianggap naik
    expect(npcStep(q, 'seated', world({ vehicleRegion: 'city', seatFree: false })).reason).toBe('Kursi sudah ditempati')
    expect(npcStep(q, 'seated', world({ vehicleRegion: null })).npc).toBe(q)
    const r = run(q, world({ vehicleRegion: 'city' }), 'seated')
    expect(r).toMatchObject({ state: 'RIDING_VEHICLE', boarded: true, region: BUS_REGION })
  })
  test('bus: tidak turun selama bus berjalan; turun di kawasan tempat bus berhenti, bukan berpindah sendiri', () => {
    const r = at('RIDING_VEHICLE', { region: BUS_REGION, boarded: true })
    expect(npcStep(r, 'exitVehicle', world({ vehicleRegion: null })).reason).toBe('Bus masih berjalan')
    const out = run(r, world({ vehicleRegion: 'birali' }), 'exitVehicle', 'exited')
    expect(out).toMatchObject({ state: 'WAITING_FOR_GROUP', region: 'birali', boarded: false })
    // tidak ada peristiwa lain yang mengubah kawasan
    for (const s of BEHAVIOR_STATES) for (const e of ALL_EVENTS) {
      const n = at(s, { ihram: 'IN_IHRAM', tawafDone: true }), res = npcStep(n, e, world({ vehicleRegion: 'city', boardingOpen: true, groupComplete: true, hotelLobby: 'city', hasRoom: true, haramRegion: 'city' }))
      if (res.ok && res.npc.region !== n.region) expect(['seated', 'exited']).toContain(e)
    }
    // tiba di titik kumpul dan tiba di kamar hanya memindahkan kawasan bila GroupDirector memberikannya
    expect(run(at('MOVING_TO_MEETING_POINT', { region: 'zkor' }), world({ meetingRegion: 'zlobby' }), 'arrivedMeeting').region).toBe('zlobby')
    expect(run(at('MOVING_TO_MEETING_POINT', { region: 'zkor' }), NO_WORLD, 'arrivedMeeting').region).toBe('zkor')
    expect(run(at('GOING_TO_ROOM', { region: 'zlobby' }), world({ roomRegion: 'room:zamzam:1201' }), 'roomReached').region).toBe('room:zamzam:1201')
  })
  test('rombongan belum lengkap: NPC tetap menunggu, tidak mengikuti Tour Leader', () => {
    const n = at('WAITING_FOR_GROUP')
    const no = npcStep(n, 'followLeader', world({ groupComplete: false }))
    expect(no.ok).toBe(false); expect(no.reason).toBe('Rombongan belum lengkap'); expect(no.npc.state).toBe('WAITING_FOR_GROUP')
    expect(npcStep(n, 'followLeader', world({ groupComplete: true })).npc.state).toBe('FOLLOWING_LEADER')
  })
  test('hotel: check-in hanya di lobi dan hanya bila punya kamar; lalu ke kamar dan beristirahat', () => {
    const n = at('WAITING_FOR_GROUP', { region: 'zlobby' })
    expect(npcStep(n, 'startCheckIn', world({ hotelLobby: 'city' })).reason).toBe('Belum berada di lobi hotel')
    const c = run(n, world({ hotelLobby: 'zlobby' }), 'startCheckIn')
    expect(npcStep(c, 'checkedIn', world({ hotelLobby: 'zlobby', hasRoom: false })).reason).toBe('Belum ada penugasan kamar')
    const r = run(c, world({ hotelLobby: 'zlobby', hasRoom: true }), 'checkedIn', 'roomReached')
    expect(r).toMatchObject({ state: 'RESTING', checkedIn: 'zlobby' })
    expect(run(r, NO_WORLD, 'restOver', 'callToMeet', 'arrivedMeeting').state).toBe('WAITING_FOR_GROUP')
  })
  test('tawaf hanya bila sudah berihram dan berada di Masjidil Haram; sa\'i hanya setelah tawaf', () => {
    const w = world({ haramRegion: 'makkah' })
    expect(npcStep(at('WAITING_FOR_GROUP', { region: 'makkah', ihram: 'NOT_PREPARED' }), 'startTawaf', w).reason).toBe('Belum berihram')
    expect(npcStep(at('WAITING_FOR_GROUP', { region: 'zlobby', ihram: 'IN_IHRAM' }), 'startTawaf', w).reason).toBe('Belum berada di Masjidil Haram')
    const n = at('WAITING_FOR_GROUP', { region: 'makkah', ihram: 'IN_IHRAM' })
    expect(npcStep(n, 'startSai', w).reason).toBe('Tawaf belum selesai')
    const t = run(n, w, 'startTawaf')
    expect(t).toMatchObject({ state: 'TAWAF', ihram: 'UMRAH_IN_PROGRESS' })
    const s = run(t, w, 'tawafDone', 'startSai', 'saiDone')
    expect(s).toMatchObject({ state: 'WAITING_FOR_GROUP', tawafDone: true, saiDone: true, ihram: 'UMRAH_IN_PROGRESS' })
  })
  test('interupsi: bantuan dan terpisah menyimpan state semula lalu kembali; tidak berlaku di dalam bus', () => {
    const f = at('FOLLOWING_LEADER')
    const h = run(f, NO_WORLD, 'needHelp')
    expect(h).toMatchObject({ state: 'NEEDS_ASSISTANCE', resume: 'FOLLOWING_LEADER' })
    expect(npcStep(h, 'followLeader', world({ groupComplete: true })).ok).toBe(false)
    expect(run(h, NO_WORLD, 'helped')).toMatchObject({ state: 'FOLLOWING_LEADER', resume: null })
    const l = run(f, NO_WORLD, 'lost')
    expect(l).toMatchObject({ state: 'REGROUPING', resume: 'WAITING_FOR_GROUP' })
    expect(run(l, NO_WORLD, 'regrouped')).toMatchObject({ state: 'WAITING_FOR_GROUP', resume: null })
    const bus = at('RIDING_VEHICLE', { region: BUS_REGION, boarded: true })
    expect(npcStep(bus, 'needHelp').ok).toBe(false); expect(npcStep(bus, 'lost').ok).toBe(false)
    expect(npcStep(at('WAITING_FOR_GROUP'), 'lost').ok).toBe(false); expect(npcStep(at('IDLE'), 'helped').ok).toBe(false)
  })
  test('status ihram per NPC: hanya berubah lewat langkah ritual NPC itu, mengikuti urutan, dan tidak lewat busana', () => {
    const a = at('WAITING_FOR_GROUP', { id: 'J01', region: 'birali' }), b = at('WAITING_FOR_GROUP', { id: 'J02', region: 'birali' })
    const worn = npcWear(a, 'ihram')
    expect(worn.clothing).toBe('ihram'); expect(worn.ihram).toBe('NOT_PREPARED')
    // niat tanpa persiapan diabaikan
    expect(npcRitual(a, 'niat')).toBe(a)
    const done = (['startPrep', 'ready', 'niat'] as const).reduce(npcRitual, worn)
    expect(done.ihram).toBe('IN_IHRAM'); expect(b.ihram).toBe('NOT_PREPARED')
    // berganti ke pakaian perjalanan tidak mengakhiri ihram
    expect(npcWear(done, 'perjalanan').ihram).toBe('IN_IHRAM')
    // tahallul hanya setelah sa'i NPC itu selesai
    const umrah = { ...done, ihram: 'UMRAH_IN_PROGRESS' as const }
    expect(npcRitual(umrah, 'tahallul')).toBe(umrah)
    expect(npcRitual({ ...umrah, tawafDone: true, saiDone: true }, 'tahallul').ihram).toBe('TAHALLUL_COMPLETE')
    // tidak ada peristiwa perilaku yang mengubah status ihram selain memulai tawaf (IN_IHRAM → UMRAH_IN_PROGRESS)
    for (const s of BEHAVIOR_STATES) for (const e of ALL_EVENTS) {
      const n = at(s, { ihram: 'NOT_PREPARED' }), r = npcStep(n, e, world({ vehicleRegion: 'city', boardingOpen: true, groupComplete: true, hotelLobby: 'city', hasRoom: true, haramRegion: 'city' }))
      expect(r.npc.ihram).toBe('NOT_PREPARED')
    }
  })
})

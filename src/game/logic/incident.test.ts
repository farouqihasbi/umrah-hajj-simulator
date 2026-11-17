import { describe, expect, test } from 'bun:test'
import { HARI1_STEPS } from '../data/hari1'
import { MADINAH_STEPS } from '../data/madinahMission'
import { MIQAT_STEPS } from '../data/miqat'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { blockedPath } from './boardingTestUtil'
import { departWithPlayer, joinAll, miqatPhase, groupPhase, nextBoarders, reconcile, seat, stopAt, syncIhram } from './boarding'
import { pathLength } from './follow'
import { STOPS, attendance, excursionParty, miqatParty, rosterOf, type Party } from './group'
import { INCIDENTS, incidentAt, incidentFor, incidentNote, interrupted, openIncident, resolve, resolvedCard, trigger } from './incident'
import { npcTag, walkersOf } from './npcWorld'

const kota = (p: Party, step: string | null, quba: boolean, arrived = false) => { const g = groupPhase(step, quba, arrived); return reconcile(p, g.phase, g.at, quba ? STOPS.halteQuba : STOPS.halteNabawi) }
const miqat = (p: Party, step: string | null, zone: string, arrived = false) => { const w = miqatPhase(step, zone, arrived); return reconcile(syncIhram(w.join ? joinAll(p) : p, step), w.phase, w.at, stopAt(zone, 0)!) }
const seatAll = (p: Party) => { let q = p; for (let b = nextBoarders(q); b.length; b = nextBoarders(q)) q = seat(q, b); return q }
const QUBA = INCIDENTS.find((i) => i.id === 'terpisah-quba')!, BIRALI = INCIDENTS.find((i) => i.id === 'bantuan-birali')!
/** rombongan sudah di Quba dan sedang berjalan kembali ke bus */
const walkingBack = () => { let p = kota(kota(excursionParty(), 'ikut', false), 'naikbus', false, true); p = departWithPlayer(seatAll(p)).party; p = kota(p, 'naikbus', true); return kota(kota(p, 'mutawwif', true, true), 'pulangbus', true) }

describe('jamaah terpisah dan bantuan: data kejadian', () => {
  test('tiap kejadian menunjuk jamaah berjalan kaki, langkah misi yang ada, dan titik di dalam lintasan', () => {
    const steps = [...HARI1_STEPS, ...MADINAH_STEPS, ...MIQAT_STEPS].map((s) => s.id)
    for (const i of INCIDENTS) {
      expect(walkersOf(TRAVEL_GROUP.members)).toContain(i.npc)
      for (const s of i.steps) expect(steps).toContain(s)
      expect(i.s0).toBeGreaterThan(10); expect(i.s0).toBeLessThan(pathLength(i.path) - 10)
      expect(incidentAt(i).every(Number.isFinite)).toBe(true)
    }
    expect(new Set(INCIDENTS.map((i) => i.id)).size).toBe(INCIDENTS.length)
  })
  test('kejadian hanya berlaku di mode, langkah dan sisi yang tepat', () => {
    expect(incidentFor('hari1', 'pulangbus', 'city', 3100)).toBe(QUBA)
    expect(incidentFor('madinah', 'qiblatain', 'city', 3100)).toBe(QUBA)
    expect(incidentFor('hari1', 'pulangbus', 'city', 160)).toBeNull()
    expect(incidentFor('hari1', 'ikut', 'city', 3100)).toBeNull()
    expect(incidentFor('miqat', 'mqbus', 'birali', 0)).toBe(BIRALI)
    expect(incidentFor('miqat', 'mqbus', 'city', 0)).toBeNull()
    expect(incidentFor('nabawi', 'pulangbus', 'city', 3100)).toBeNull()
  })
  test('tempat berhenti di Bir Ali tidak di dalam dinding', () => {
    expect(blockedPath([incidentAt(BIRALI), incidentAt(BIRALI)], 0.4)).toBeNull()
  })
})

describe('jamaah terpisah di Quba', () => {
  test('belum terjadi sebelum Tour Leader melewati titiknya, dan tidak terjadi bila ia tidak sedang berjalan', () => {
    const p = walkingBack()
    expect(trigger(p, QUBA, QUBA.s0 - 1)).toBe(p)
    expect(trigger(excursionParty(), QUBA, 999)).toEqual(excursionParty())
  })
  test('rombongan meneruskan; di halte boarding ditolak dan namanya disebut', () => {
    let p = trigger(walkingBack(), QUBA, QUBA.s0)
    expect(p.npcs[QUBA.npc].state).toBe('REGROUPING'); expect(npcTag(p, QUBA.npc)).toContain('menyusul')
    expect(openIncident(p, 'hari1')).toBe(QUBA); expect(openIncident(p, 'miqat')).toBeNull()
    expect(trigger(p, QUBA, 999)).toBe(p)
    // masih berjalan: yang lain tetap mengikuti Tour Leader
    const walking = kota(p, 'pulangbus', true)
    expect(walking).toBe(p)
    expect(incidentNote(p, QUBA)).toContain('tertinggal')
    // tiba di halte: yang lain berhenti, kehadiran tidak lengkap, boarding tidak dibuka
    p = kota(p, 'pulangbus', true, true)
    expect(attendance(p).missing).toEqual([QUBA.npc])
    expect(p.group.boardingOpen).toBe(false); expect(p.group.meeting).toEqual(STOPS.halteQuba)
    expect(kota(p, 'pulangbus', true, true)).toBe(p)
    expect(incidentNote(p, QUBA)).toContain(`Belum hadir di ${STOPS.halteQuba.name}: ${NPC_BY_ID[QUBA.npc].short}`)
    const d = departWithPlayer(p)
    expect(d.ok).toBe(false); expect(d.party).toBe(p)
  })
  test('setelah diantar kembali: rombongan lengkap, boarding dibuka, bus bisa berangkat', () => {
    let p = kota(trigger(walkingBack(), QUBA, QUBA.s0), 'pulangbus', true, true)
    p = resolve(p, QUBA)
    expect(interrupted(p, QUBA.npc)).toBe(false); expect(openIncident(p, 'hari1')).toBeNull()
    expect(resolve(p, QUBA)).toBe(p)
    p = kota(p, 'pulangbus', true, true)
    expect(p.group.boardingOpen).toBe(true); expect(rosterOf(p).every((id) => p.npcs[id].state === 'BOARDING_BUS')).toBe(true)
    expect(departWithPlayer(seatAll(p)).ok).toBe(true)
  })
  test('diantar kembali saat rombongan masih berjalan: ia ikut berjalan lagi', () => {
    let p = resolve(trigger(walkingBack(), QUBA, QUBA.s0), QUBA)
    p = kota(p, 'pulangbus', true)
    expect(rosterOf(p).every((id) => p.npcs[id].state === 'FOLLOWING_LEADER')).toBe(true)
  })
  test('kartu sesudahnya membedakan diantar pemain dan dijemput Tour Leader', () => {
    expect(resolvedCard(QUBA, true).body).toContain(NPC_BY_ID[QUBA.npc].short)
    expect(resolvedCard(QUBA, true).title).not.toBe(resolvedCard(QUBA, false).title)
  })
})

describe('jamaah perlu ditemani di Bir Ali', () => {
  const atBus = () => {
    let p = miqat(miqat(miqatParty(), 'mqhalte', 'city'), 'mqtiba', 'city', true)
    p = miqat(departWithPlayer(seatAll(p)).party, 'mqtiba', 'birali')
    for (const s of ['mqpapan', 'mqsiap', 'mqmutawwif']) p = miqat(miqat(p, s, 'birali'), s, 'birali', true)
    return miqat(miqat(p, 'mqniat', 'birali', true), 'mqbus', 'birali')
  }
  test('menunggu bantuan: boarding ke Makkah tertahan sampai ia ditemani kembali; status ihramnya tidak berubah', () => {
    let p = trigger(atBus(), BIRALI, BIRALI.s0)
    expect(p.npcs[BIRALI.npc].state).toBe('NEEDS_ASSISTANCE'); expect(p.npcs[BIRALI.npc].ihram).toBe('IN_IHRAM')
    p = miqat(p, 'mqbus', 'birali', true)
    expect(p.group.boardingOpen).toBe(false); expect(attendance(p).missing).toEqual([BIRALI.npc])
    expect(miqat(p, 'mqlanjut', 'birali', true)).toBe(p)
    p = miqat(resolve(p, BIRALI), 'mqlanjut', 'birali', true)
    expect(p.group.boardingOpen).toBe(true); expect(p.npcs[BIRALI.npc].ihram).toBe('IN_IHRAM')
    expect(departWithPlayer(seatAll(p)).ok).toBe(true)
  })
})

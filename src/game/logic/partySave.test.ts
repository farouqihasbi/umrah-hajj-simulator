import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { TRAVEL_GROUP } from '../data/npc'
import { ROSTER, groupStatus, ihramSummary, partyForJourney, ritual, type Party } from './group'
import { SAVE_VERSION, migrateSave, type Journey } from './journey'
import { BUS_REGION } from './npcBehavior'
import { migrateParty, sanitizeParty } from './partySave'

/** simpanan asli versi 1, 2 dan 3; lihat fixtures/README.md */
const ROOT = join(import.meta.dir, 'fixtures')
const FIXTURES = ['saves-v1', 'saves-v2', 'saves-v3'].flatMap((d) => readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.json')).sort().map((f) => `${d}/${f}`))
const load = (f: string): { state: Record<string, unknown>; version?: number } => JSON.parse(readFileSync(join(ROOT, f), 'utf8'))
const full = (f: string) => { const { state, version } = load(f); return migrateParty(migrateSave(state, version ?? 0)) as Record<string, unknown> & { party: Party; journey: Journey; ihram: string; mode: string } }
const G = TRAVEL_GROUP

describe('migrasi ke skema versi 4: data rombongan NPC', () => {
  test('skema versi 4; ada simpanan asli versi 1, 2 dan 3', () => {
    expect(SAVE_VERSION).toBe(4)
    for (const v of [1, 2, 3]) {
      const mine = FIXTURES.filter((f) => f.startsWith(`saves-v${v}/`))
      expect(mine.length).toBeGreaterThanOrEqual(6)
      for (const f of mine) { const d = load(f); expect(d.version).toBe(v); expect('party' in d.state).toBe(false) }
    }
  })
  for (const f of FIXTURES) {
    test(`${f}: field lama tidak berubah, rombongan sesuai progres perjalanan`, () => {
      const { state, version } = load(f)
      const before = migrateSave(state, version ?? 0), out = full(f)
      // versi 4 hanya menambah `party`: semua field hasil migrasi sebelumnya sama persis
      for (const k of Object.keys(before)) expect(out[k]).toEqual(before[k])
      expect(Object.keys(out).sort()).toEqual([...Object.keys(before), 'party'].sort())
      expect(out.party).toEqual(partyForJourney(out.journey))
      // tiga belas NPC, tiap NPC punya state sendiri
      expect(Object.keys(out.party.npcs).sort()).toEqual([...ROSTER, G.driverId].sort())
      // migrasi ulang tidak mengubah apa pun
      expect(migrateParty(migrateSave(out, 4))).toEqual(out)
    })
  }
  test('status ihram rombongan mengikuti cerita simpanan: belum berihram di Madinah, berihram sesudah miqat, tahallul bila selesai', () => {
    const madinah = full('saves-v3/v3-bab3-ziarah.json')
    expect(ihramSummary(madinah.party)).toEqual({ NOT_PREPARED: 10 }); expect(madinah.party.npcs.J01.region).toBe('city')
    const bus = full('saves-v3/v3-bab5-bus-berihram.json')
    expect(bus.ihram).toBe('IN_IHRAM'); expect(ihramSummary(bus.party)).toEqual({ IN_IHRAM: 10 }); expect(groupStatus(bus.party)).toBe('TRAVELING'); expect(bus.party.npcs.J01.region).toBe(BUS_REGION)
    for (const f of ['saves-v3/v3-bab6-hotel-berihram.json', 'saves-v2/v2-bab6-berihram.json', 'saves-v1/perjalanan-bab6-hotel-makkah-berihram.json']) {
      const hotel = full(f)
      expect(hotel.ihram).toBe('IN_IHRAM'); expect(ihramSummary(hotel.party)).toEqual({ IN_IHRAM: 10 }); expect(hotel.party.npcs.J01.region).toBe('makkah')
    }
    const umrah = full('saves-v3/v3-bab8-sai.json')
    expect(ihramSummary(umrah.party)).toEqual({ IN_IHRAM: 10 })
    for (const f of ['saves-v3/v3-perjalanan-selesai.json', 'saves-v1/perjalanan-selesai.json']) expect(ihramSummary(full(f).party)).toEqual({ TAHALLUL_COMPLETE: 10 })
    // simpanan tanpa perjalanan berbab: rombongan di awal perjalanan, tidak terpengaruh status ihram pemain di misi lepas
    const lepas = full('saves-v3/v3-tengah-tawaf.json')
    expect(lepas.ihram).toBe('UMRAH_IN_PROGRESS'); expect(ihramSummary(lepas.party)).toEqual({ NOT_PREPARED: 10 })
  })
  test('data rombongan versi 4 yang sah dipertahankan, termasuk status ihram yang berbeda antarjamaah', () => {
    const base = full('saves-v3/v3-bab3-ziarah.json')
    let party = base.party
    for (const e of ['startPrep', 'ready', 'niat'] as const) party = ritual(party, 'J04', e)
    party = { ...party, group: { ...party.group, meeting: { region: 'birali', name: 'parkir Bir Ali' }, mission: 'Miqat' } }
    const again = migrateParty(migrateSave({ ...base, party }, 4)) as typeof base
    expect(again.party).toEqual(party)
    expect(again.party.npcs.J04.ihram).toBe('IN_IHRAM'); expect(again.party.npcs.J05.ihram).toBe('NOT_PREPARED')
  })
  test('data rombongan yang rusak atau tidak lengkap diganti seluruhnya dengan keadaan yang koheren', () => {
    const j: Journey = { active: true, current: 'c6', done: ['c1', 'c2', 'c3', 'c4', 'c5'] }, good = partyForJourney(j)
    const bad: unknown[] = [
      null, undefined, 'x', {}, { group: good.group }, { npcs: good.npcs },
      { ...good, npcs: { ...good.npcs, J03: undefined } },
      { ...good, npcs: { ...good.npcs, J03: { ...good.npcs.J03, state: 'TERBANG' } } },
      { ...good, npcs: { ...good.npcs, J03: { ...good.npcs.J03, ihram: 'SELESAI' } } },
      { ...good, npcs: { ...good.npcs, J03: { ...good.npcs.J03, id: 'J04' } } },
      { ...good, npcs: { ...good.npcs, J03: { ...good.npcs.J03, boarded: 'ya' } } },
      { ...good, group: { ...good.group, id: 'G9' } },
      { ...good, group: { ...good.group, meeting: { region: 5 } } },
    ]
    for (const b of bad) expect(sanitizeParty(b, j)).toEqual(good)
    // NPC yang tidak dikenal dibuang, sisanya utuh
    const extra = sanitizeParty({ ...good, npcs: { ...good.npcs, HANTU: { ...good.npcs.J01, id: 'HANTU' } } }, j)
    expect(extra).toEqual(good); expect('HANTU' in extra.npcs).toBe(false)
  })
})

import { TRAVEL_GROUP } from '../data/npc'
import { ROSTER, partyForJourney, type GroupState, type Party } from './group'
import { IHRAM_ORDER } from './ihram'
import type { Journey } from './journey'
import { BEHAVIOR_STATES, type NpcState } from './npcBehavior'

/**
 * Skema simpanan versi 4: state rombongan NPC penting (`party`) ikut disimpan. Crowd latar tidak disimpan.
 *
 * Versi 3 → 4 hanya MENAMBAH field `party`; tidak ada field lama yang diubah. Simpanan yang belum punya `party`
 * mendapat keadaan rombongan yang sesuai dengan progres perjalanannya (`partyForJourney`): mis. simpanan di bab hotel
 * Makkah mendapat rombongan yang sudah di Makkah dan sudah berihram, bukan rombongan yang masih di Madinah.
 * `party` yang rusak atau tidak lengkap diganti seluruhnya dengan keadaan yang koheren itu (tidak ditambal sebagian).
 */
const NPC_IDS = [...ROSTER, TRAVEL_GROUP.driverId]
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 80
const bool = (v: unknown): v is boolean => typeof v === 'boolean'

function validNpc(id: string, v: unknown): v is NpcState {
  const n = v as Partial<NpcState> | null
  return !!n && typeof n === 'object' && n.id === id && BEHAVIOR_STATES.includes(n.state as never) && (n.resume === null || BEHAVIOR_STATES.includes(n.resume as never))
    && str(n.region) && IHRAM_ORDER.includes(n.ihram as never) && (n.clothing === 'perjalanan' || n.clothing === 'ihram')
    && bool(n.boarded) && (n.checkedIn === null || str(n.checkedIn)) && bool(n.tawafDone) && bool(n.saiDone)
}
function validGroup(v: unknown): v is GroupState {
  const g = v as Partial<GroupState> | null
  const m = g?.meeting as { region?: unknown; name?: unknown } | null | undefined
  return !!g && typeof g === 'object' && g.id === TRAVEL_GROUP.id && (m === null || (!!m && str(m.region) && str(m.name)))
    && (g.vehicleRegion === null || str(g.vehicleRegion)) && bool(g.boardingOpen) && bool(g.arrived) && bool(g.playerBoarded) && (g.mission === null || str(g.mission))
    && (g.away === undefined || (Array.isArray(g.away) && g.away.every((id) => ROSTER.includes(id as string))))
}
/** `party` dari simpanan bila sah dan lengkap; selain itu keadaan rombongan yang sesuai dengan progres perjalanan */
export function sanitizeParty(raw: unknown, journey: Journey): Party {
  const p = raw as Partial<Party> | null
  const npcs = p?.npcs as Record<string, unknown> | undefined
  if (!p || typeof p !== 'object' || !validGroup(p.group) || !npcs || typeof npcs !== 'object' || !NPC_IDS.every((id) => validNpc(id, npcs[id]))) return partyForJourney(journey)
  // NPC yang tidak dikenal dibuang; urutan kunci mengikuti daftar rombongan
  return { group: p.group, npcs: Object.fromEntries(NPC_IDS.map((id) => [id, npcs[id] as NpcState])) }
}
/** langkah migrasi versi 4; dijalankan setelah `migrateSave`, aman dijalankan berulang */
export function migrateParty(state: Record<string, unknown>): Record<string, unknown> {
  return { ...state, party: sanitizeParty(state.party, state.journey as Journey) }
}

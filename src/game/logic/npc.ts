import { MOBILITY_SPEED, NPC_BY_ID, type NpcProfile, type TravelGroup, type VehicleDef } from '../data/npc'
import { busManifest, roomingList, roomingProblems, type Pilgrim } from './manager'

/**
 * Penugasan kamar dan kursi untuk NPC penting, serta pemeriksaan konsistensi identitas (V12 fase A).
 * Semua fungsi murni. Aturan kamar dan kursi memakai logika Travel Manager yang sudah ada (`logic/manager.ts`):
 * keluarga tidak dipisah bila muat, pria dan wanita bukan sekeluarga tidak pernah sekamar, kapasitas tidak dilampaui.
 */
export interface RoomAssignment { hotel: string; room: string; floor: number; type: 'Keluarga' | 'Pria' | 'Wanita'; occupants: string[]; capacity: number }
export interface SeatAssignment { vehicleId: string; seat: number; npcId: string }
/** kursi yang dicadangkan untuk pemain di bus rombongan */
export const PLAYER_SEAT = 3
export const PLAYER_ID = 'PLAYER'

const num = (id: string) => Number(id.replace(/\D/g, ''))
const asPilgrim = (p: NpcProfile): Pilgrim => ({ id: num(p.id), name: p.name, sex: p.gender === 'wanita' ? 'P' : 'L', family: p.family })

/**
 * Kamar bersama untuk jamaah rombongan di satu hotel. Nomor kamar berurutan di lantai `floor`, melompati `skip`
 * (kamar yang sudah dipakai, mis. kamar pemain). Satu kamar dipakai bersama; NPC tidak mendapat kamar sendiri-sendiri.
 */
export function assignRooms(members: NpcProfile[], hotel: string, floor: number, capacity: number, skip: string[] = []): RoomAssignment[] {
  const byNum = new Map(members.map((p) => [num(p.id), p.id]))
  let next = floor * 100 + 1
  const roomNo = () => { while (skip.includes(String(next))) next++; return String(next++) }
  return roomingList(members.map(asPilgrim), capacity).map((r) => ({ hotel, room: roomNo(), floor, type: r.type, occupants: r.members.map((m) => byNum.get(m.id)!), capacity }))
}
/** kamar tempat seorang NPC menginap; null bila tidak terdaftar */
export const roomOf = (rooms: RoomAssignment[], npcId: string): RoomAssignment | null => rooms.find((r) => r.occupants.includes(npcId)) ?? null
/**
 * Kamar untuk pemain: kamar bersama sesama jenis (bukan kamar keluarga) yang masih punya tempat tidur kosong;
 * null bila tidak ada, artinya pemain mendapat kamar tersendiri.
 */
export function roomForPlayer(rooms: RoomAssignment[], female: boolean): RoomAssignment | null {
  return rooms.find((r) => r.type === (female ? 'Wanita' : 'Pria') && r.occupants.length < r.capacity) ?? null
}

/**
 * Kursi bus: kursi 1 Tour Leader, kursi 2 mutawwif, kursi `PLAYER_SEAT` pemain, lalu jamaah berurutan dengan
 * keluarga berdampingan. Pengemudi tidak memakai kursi penumpang. Yang tidak mendapat kursi dikembalikan di `left`.
 */
export function assignSeats(group: TravelGroup, members: NpcProfile[], vehicle: VehicleDef = group.vehicle): { seats: SeatAssignment[]; left: string[] } {
  const reserved: SeatAssignment[] = [
    { vehicleId: vehicle.id, seat: 1, npcId: group.tourLeaderId },
    { vehicleId: vehicle.id, seat: 2, npcId: group.mutawwifId },
    { vehicleId: vehicle.id, seat: PLAYER_SEAT, npcId: PLAYER_ID },
  ].filter((s) => s.seat <= vehicle.seats)
  const byNum = new Map(members.map((p) => [num(p.id), p.id]))
  const m = busManifest(members.map(asPilgrim), 1, Math.max(0, vehicle.seats - reserved.length))
  const seats = [...reserved, ...(m.buses[0]?.members ?? []).map((p, i) => ({ vehicleId: vehicle.id, seat: reserved.length + 1 + i, npcId: byNum.get(p.id)! }))]
  return { seats, left: m.left.map((p) => byNum.get(p.id)!) }
}
export const seatOf = (seats: SeatAssignment[], npcId: string): number | null => seats.find((s) => s.npcId === npcId)?.seat ?? null

/** kecepatan jalan rombongan: mengikuti anggota yang paling pelan, supaya tidak ada yang tertinggal */
export const groupSpeed = (members: NpcProfile[]): number => Math.min(...members.map((p) => MOBILITY_SPEED[p.mobility]))
/**
 * Kecepatan rombongan saat berjalan bersama Tour Leader: anggota paling pelan yang berjalan kaki. Jamaah berkursi roda yang
 * didorong pendampingnya bergerak secepat pendampingnya; tanpa pendamping ia memakai kecepatannya sendiri.
 */
export function marchSpeed(members: NpcProfile[]): number {
  const by = new Map(members.map((p) => [p.id, p]))
  return Math.min(...members.map((p) => { const c = p.mobility === 'kursiRoda' && p.companionId ? by.get(p.companionId) : undefined; return MOBILITY_SPEED[c ? c.mobility : p.mobility] }))
}
/** NPC yang memerlukan rute tanpa tangga dan eskalator (lift atau jalur rata) */
export const needsAccessibleRoute = (p: NpcProfile): boolean => p.mobility === 'kursiRoda'

/** masalah pada identitas rombongan, kamar dan kursi; daftar kosong = konsisten */
export function identityProblems(group: TravelGroup, profiles: NpcProfile[], rooms: RoomAssignment[], seats: SeatAssignment[]): string[] {
  const bad: string[] = [], ids = profiles.map((p) => p.id)
  if (new Set(ids).size !== ids.length) bad.push('Ada id NPC ganda')
  const members = profiles.filter((p) => group.members.includes(p.id))
  for (const id of [...group.members, group.tourLeaderId, group.mutawwifId, group.driverId]) if (!ids.includes(id)) bad.push(`${id} tidak punya profil`)
  for (const p of members) {
    if (p.role !== 'JAMAAH') bad.push(`${p.id} anggota rombongan tetapi bukan jamaah`)
    if (p.mobility === 'kursiRoda' && !p.companionId) bad.push(`${p.short} memakai kursi roda tetapi belum punya pendamping`)
    if (p.companionId && (!group.members.includes(p.companionId) || p.companionId === p.id)) bad.push(`Pendamping ${p.short} bukan anggota rombongan`)
    if (p.companionId && NPC_BY_ID[p.companionId]?.mobility === 'kursiRoda') bad.push(`Pendamping ${p.short} juga memakai kursi roda`)
  }
  // kamar: tiap jamaah tepat satu kamar per hotel, kapasitas dan aturan pria/wanita dari Travel Manager
  for (const hotel of new Set(rooms.map((r) => r.hotel))) {
    const hr = rooms.filter((r) => r.hotel === hotel), byId = new Map(members.map((p) => [p.id, asPilgrim(p)]))
    const asRooms = hr.map((r, i) => ({ no: i + 1, type: r.type, members: r.occupants.filter((id) => byId.has(id)).map((id) => byId.get(id)!) }))
    for (const m of roomingProblems(members.map(asPilgrim), asRooms, Math.max(...hr.map((r) => r.capacity)))) bad.push(`${hotel}: ${m}`)
    if (new Set(hr.map((r) => r.room)).size !== hr.length) bad.push(`${hotel}: nomor kamar ganda`)
  }
  // kursi: tidak ada kursi atau penumpang ganda, tidak melebihi kapasitas, semua anggota dan petugas mendapat kursi
  const nums = seats.map((s) => s.seat), who = seats.map((s) => s.npcId)
  if (new Set(nums).size !== nums.length) bad.push('Ada kursi yang dipakai dua penumpang')
  if (new Set(who).size !== who.length) bad.push('Ada penumpang yang tercatat di dua kursi')
  if (nums.some((n) => n < 1 || n > group.vehicle.seats)) bad.push('Ada kursi di luar kapasitas bus')
  for (const id of [...group.members, group.tourLeaderId, group.mutawwifId]) if (!who.includes(id)) bad.push(`${id} belum mendapat kursi`)
  if (who.includes(group.driverId)) bad.push('Pengemudi tidak memakai kursi penumpang')
  return bad
}

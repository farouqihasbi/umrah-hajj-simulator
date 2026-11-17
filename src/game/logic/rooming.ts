import { HOTELS } from '../data/hotels'
import { NPC_BY_ID } from '../data/npc'
import { ROOMS, STOPS, allArrive, callMeeting, checkInNpc, lead, roomRegion, rosterOf, walkTo, type MeetingPoint, type Party } from './group'
import type { RoomRow, RoomType, Stay } from './hotel'
import { roomForPlayer, type RoomAssignment } from './npc'
import { isFree } from './npcBehavior'

/**
 * Rooming di hotel (V12 fase H). Fungsi murni.
 *
 * - Rooming list yang dilihat pemain saat check-in adalah kamar rombongan beridentitas yang sama (`ROOMS` di `logic/group.ts`),
 *   bukan daftar contoh terpisah. Pemain menempati kamar bersama sesama jenis yang masih punya tempat tidur kosong; kamar itu
 *   memakai nomor kamar pemain di hotel tersebut. Kamar keluarga tidak pernah ditambahi pemain.
 * - Di misi kedatangan hotel (`tibaMed`, `zamzam`) rombongan masuk lobi bersama pemain; setelah pemain check-in, jamaah
 *   check-in kamar demi kamar lewat GroupDirector (`checkInNpc`) dan berpindah ke kawasan kamarnya. Tour Leader dan mutawwif
 *   tetap di lobi sampai semua jamaah mendapat kamar (kamar petugas tidak dimodelkan).
 * - Nama, nomor kamar dan pembagian kamar fiktif; urutan check-in adalah penempatan simulasi.
 */
export type HotelId = 'madinah' | 'zamzam'
const short = (id: string) => NPC_BY_ID[id]?.short ?? id
const roomsOf = (hotel: HotelId): RoomAssignment[] => ROOMS.filter((r) => r.hotel === hotel)
const typeOf = (kind: string, n: number): RoomType => (kind === 'Keluarga' ? 'family' : n <= 2 ? 'twin' : n === 3 ? 'triple' : 'quad')

export interface GroupRoom extends RoomRow { /** NPC penghuni (tanpa pemain) */ ids: string[]; /** nomor kamar di daftar rombongan (`ROOMS`); berbeda dari `room` hanya untuk kamar pemain */ key: string }
/** rooming list rombongan untuk satu hotel, termasuk pemain; diurutkan menurut nomor kamar */
export function groupRooming(hotel: HotelId, guest: string, female: boolean): GroupRoom[] {
  const h = HOTELS[hotel], rooms = roomsOf(hotel), mine = roomForPlayer(rooms, female), me = guest.trim() || 'Jamaah'
  const rows: GroupRoom[] = rooms.map((r) => {
    const own = r === mine, n = r.occupants.length + (own ? 1 : 0)
    return { room: own ? h.roomNo : r.room, key: r.room, floor: r.floor, type: typeOf(r.type, n), women: r.type === 'Keluarga' ? null : r.type === 'Wanita', ids: r.occupants, guests: [...(own ? [me] : []), ...r.occupants.map(short)], ...(own ? { mine: true } : {}) }
  })
  // tidak ada kamar sejenis yang masih kosong: pemain mendapat kamar tersendiri
  if (!mine) rows.push({ room: h.roomNo, key: h.roomNo, floor: h.floor, type: 'twin', women: female, ids: [], guests: [me], mine: true })
  return rows.sort((a, b) => a.room.localeCompare(b.room))
}
/** data menginap pemain setelah check-in: kamar, lantai, tipe kamar dan teman sekamarnya dari rombongan */
export function stayFor(hotel: HotelId, guest: string, female: boolean): Stay {
  const row = groupRooming(hotel, guest, female).find((r) => r.mine)!
  return { hotel, room: row.room, floor: row.floor, type: row.type, mates: row.guests.slice(1) }
}

/** misi kedatangan hotel: hotelnya, titik kumpul di lobi, dan langkah check-in pemain */
export const ROOMING: Record<string, { hotel: HotelId; at: MeetingPoint; check: string }> = {
  tibaMed: { hotel: 'madinah', at: STOPS.lobi, check: 'checkin' },
  zamzam: { hotel: 'zamzam', at: STOPS.lobiZamzam, check: 'checkin' },
}
export type RoomingStage = 'luar' | 'lobi' | 'kamar'
/** tahap rooming menurut langkah misi: sebelum pemain sampai di resepsionis, saat pemain check-in, sesudahnya. `index` null = misi selesai */
export function roomingStage(stepIds: string[], index: number | null, check: string): RoomingStage {
  const c = stepIds.indexOf(check)
  return index === null || (c >= 0 && index > c) ? 'kamar' : c >= 0 && index === c ? 'lobi' : 'luar'
}
const checkedIn = (p: Party, hotel: HotelId, id: string) => p.npcs[id].checkedIn === HOTELS[hotel].lobby
/** rombongan masuk dan berkumpul di lobi hotel (berjalan lewat pintu yang ada). Bila sudah di sana atau check-in sudah dimulai, `Party` yang sama dikembalikan */
export function enterLobby(p: Party, hotel: HotelId, at: MeetingPoint): Party {
  let q: Party = p.group.away?.length ? { ...p, group: { ...p.group, away: [] } } : p
  const ids = rosterOf(q)
  if (ids.some((id) => checkedIn(q, hotel, id))) return q
  if (ids.every((id) => q.npcs[id].state === 'WAITING_FOR_GROUP' && q.npcs[id].region === at.region)) return q.group.meeting?.name === at.name ? q : { ...q, group: { ...q.group, meeting: at } }
  if (ids.some((id) => isFree(q.npcs[id].state))) q = allArrive(callMeeting(q, at).party).party
  else { const r = lead(q); if (r.ok) q = walkTo(r.party, at).party }
  return q
}
/** penghuni kamar berikutnya yang belum check-in (kamar jamaah berkursi roda lebih dulu, lalu menurut nomor kamar); kosong = semua sudah */
export function nextRoom(p: Party, hotel: HotelId): string[] {
  const left = roomsOf(hotel).filter((r) => r.occupants.some((id) => !checkedIn(p, hotel, id)))
  const r = left.find((x) => x.occupants.some((id) => NPC_BY_ID[id].mobility === 'kursiRoda')) ?? left[0]
  return r ? r.occupants.filter((id) => !checkedIn(p, hotel, id)) : []
}
/** NPC ini check-in di lobi lalu menuju kamarnya; yang ditolak GroupDirector tidak berubah */
export function checkInRoom(p: Party, ids: string[]): Party {
  let q = p
  for (const id of ids) q = checkInNpc(q, id).party
  return q
}
/** kamar rombongan beserta penghuni yang sudah berada di dalamnya */
export function roomingStatus(p: Party, hotel: HotelId): { rooms: { key: string; ids: string[]; inside: string[] }[]; filled: number; total: number } {
  const rooms = roomsOf(hotel).map((r) => ({ key: r.room, ids: r.occupants, inside: r.occupants.filter((id) => p.npcs[id].region === roomRegion(hotel, r.room)) }))
  return { rooms, filled: rooms.filter((r) => r.inside.length === r.ids.length).length, total: rooms.length }
}
/** ringkasan untuk HUD selama check-in rombongan berlangsung; null bila belum dimulai atau sudah selesai */
export function roomingNote(p: Party, hotel: HotelId): string | null {
  const s = roomingStatus(p, hotel)
  if (s.filled === s.total || p.group.meeting?.region !== HOTELS[hotel].lobby || !rosterOf(p).every((id) => p.npcs[id].state === 'WAITING_FOR_GROUP' || checkedIn(p, hotel, id))) return null
  return `Check-in rombongan: ${s.filled} dari ${s.total} kamar sudah terisi`
}

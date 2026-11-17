import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { SEATS, STOPS, allArrive, allSeated, callMeeting, depart, disembark, lead, npcEvent, openBoarding, playerBoards, rosterOf, vehicleArrives, walkTo, type MeetingPoint, type Party, type Result } from './group'
import { PLAYER_ID, PLAYER_SEAT, seatOf } from './npc'
import { isFree } from './npcBehavior'
import { chairPair, walkersOf } from './npcWorld'

/**
 * Boarding dan manifest di dunia (V12 fase F): menggerakkan GroupDirector (`logic/group.ts`) dari jalannya misi rombongan
 * ziarah kota Madinah (`hari1`, `madinah`). Fungsi murni.
 *
 * - `groupPhase` menerjemahkan langkah misi menjadi kegiatan rombongan: berkumpul, berjalan, boarding, atau turun dari bus.
 * - `reconcile` membawa state rombongan ke kegiatan itu HANYA lewat perintah GroupDirector, jadi syaratnya tetap berlaku
 *   (rombongan tidak berjalan atau boarding bila belum lengkap). Bila keadaan sudah sesuai, `Party` yang sama dikembalikan.
 * - Jamaah duduk satu per satu (`nextBoarders`, `seat`): jamaah berkursi roda dan pendampingnya lebih dulu, lalu yang lain.
 *   Tour Leader naik paling akhir, setelah pemain (`departWithPlayer`). Bus tidak berangkat sebelum semua jamaah duduk.
 * - Urutan naik dan letak halte adalah penempatan simulasi, bukan prosedur resmi.
 */
/** catatan untuk uji main: berapa kali bus rombongan berangkat dengan manifest lengkap sejak halaman dimuat */
export const boardingLog = { departs: 0 }
export type GroupPhase = 'kumpul' | 'jalan' | 'boarding' | 'turun'
export const GROUP_MODES = ['hari1', 'madinah']
const TL = TRAVEL_GROUP.tourLeaderId
const short = (id: string) => (id === PLAYER_ID ? 'Anda' : NPC_BY_ID[id]?.short ?? id)

/**
 * Kegiatan rombongan untuk sebuah langkah misi. `quba` = pemain berada di sisi Masjid Quba; `arrived` = Tour Leader sudah
 * sampai di ujung lintasan langkah itu.
 */
export function groupPhase(stepId: string | null, quba: boolean, arrived: boolean): { phase: GroupPhase; at: MeetingPoint } {
  const halte = quba ? STOPS.halteQuba : STOPS.halteNabawi
  switch (stepId) {
    case 'ikut': return arrived ? { phase: 'kumpul', at: STOPS.halteNabawi } : { phase: 'jalan', at: STOPS.halteNabawi }
    case 'naikbus': return quba ? { phase: 'turun', at: halte } : arrived ? { phase: 'boarding', at: halte } : { phase: 'jalan', at: halte }
    case 'mutawwif': return arrived ? { phase: 'kumpul', at: STOPS.quba } : { phase: 'jalan', at: STOPS.quba }
    case 'pulangbus': return !quba ? { phase: 'turun', at: halte } : arrived ? { phase: 'boarding', at: halte } : { phase: 'jalan', at: halte }
    case 'qiblatain': return !quba || arrived ? { phase: 'boarding', at: halte } : { phase: 'jalan', at: halte }
    case 'hotel': case 'pulang': return arrived ? { phase: 'kumpul', at: STOPS.lobi } : { phase: 'jalan', at: STOPS.lobi }
    case null: return { phase: 'kumpul', at: STOPS.lobi }
    default: return { phase: 'kumpul', at: quba ? STOPS.halteQuba : STOPS.lobi }
  }
}

const all = (p: Party, f: (id: string) => boolean) => rosterOf(p).every(f)
const some = (p: Party, f: (id: string) => boolean) => rosterOf(p).some(f)
/** semua anggota menunggu di titik kumpul `at`; yang sedang berjalan berhenti di sana, yang bebas dipanggil, antrean boarding dibubarkan */
function gather(p: Party, at: MeetingPoint): Party {
  let q = p
  if (all(q, (id) => q.npcs[id].state === 'FOLLOWING_LEADER')) q = walkTo(q, at).party
  if (some(q, (id) => q.npcs[id].state === 'BOARDING_BUS')) {
    for (const id of rosterOf(q)) if (q.npcs[id].state === 'BOARDING_BUS') q = npcEvent(q, id, 'leaderStopped').party
    q = { ...q, group: { ...q.group, boardingOpen: false } }
  }
  if (some(q, (id) => isFree(q.npcs[id].state) || q.npcs[id].state === 'MOVING_TO_MEETING_POINT')) q = allArrive(callMeeting(q, at).party).party
  const m = q.group.meeting
  if (all(q, (id) => q.npcs[id].state === 'WAITING_FOR_GROUP') && (!m || m.name !== at.name || m.region !== at.region)) q = { ...q, group: { ...q.group, meeting: at } }
  return q
}
/**
 * Bawa rombongan ke kegiatan `phase` di titik `at`. `halte` = halte tempat bus berhenti di sisi pemain (dipakai bila
 * rombongan masih di dalam bus yang baru tiba). Jangan dipanggil selama layar perjalanan bus masih tampil.
 */
export function reconcile(p: Party, phase: GroupPhase, at: MeetingPoint, halte: MeetingPoint): Party {
  let q = p
  if (q.group.vehicleRegion === null) q = vehicleArrives(q, halte.region, halte.name).party
  if (q.group.arrived && some(q, (id) => q.npcs[id].state === 'RIDING_VEHICLE')) q = disembark(q, halte).party
  if (phase === 'kumpul' || phase === 'turun') return gather(q, at)
  if (phase === 'jalan') {
    if (all(q, (id) => q.npcs[id].state === 'FOLLOWING_LEADER')) return q
    q = gather(q, q.group.meeting ?? at)
    const r = lead(q)
    return r.ok ? r.party : q
  }
  if (q.group.boardingOpen) return q
  q = gather(q, at)
  const r = openBoarding(q)
  return r.ok ? r.party : q
}

/** yang naik berikutnya sebagai satu kelompok (jamaah berkursi roda bersama pendampingnya); Tour Leader tidak termasuk. Kosong = tidak ada yang antre */
export function nextBoarders(p: Party): string[] {
  const queue = rosterOf(p).filter((id) => id !== TL && p.npcs[id].state === 'BOARDING_BUS')
  const pair = chairPair(rosterOf(p))
  if (pair && queue.includes(pair.rider)) return [pair.rider, ...(pair.pusher && queue.includes(pair.pusher) ? [pair.pusher] : [])]
  const first = [...walkersOf(rosterOf(p)), ...(pair?.pusher ? [pair.pusher] : [])].find((id) => queue.includes(id))
  return first ? [first] : []
}
/** NPC ini duduk di kursinya */
export function seat(p: Party, ids: string[]): Party {
  let q = p
  for (const id of ids) q = npcEvent(q, id, 'seated').party
  return q
}
/** jamaah yang belum duduk (Tour Leader tidak dihitung: ia naik terakhir) */
export const notSeatedYet = (p: Party): string[] => rosterOf(p).filter((id) => id !== TL && !p.npcs[id].boarded)
export const readyToDepart = (p: Party): boolean => p.group.boardingOpen && notSeatedYet(p).length === 0
/** pemain naik, Tour Leader naik terakhir, lalu bus berangkat; ditolak bila masih ada jamaah yang belum duduk */
export function departWithPlayer(p: Party): Result {
  const tl = short(TL)
  if (p.group.vehicleRegion === null) return { party: p, ok: true, notes: [] }
  if (!p.group.boardingOpen) return { party: p, ok: false, notes: [`${tl}: "Bus belum berangkat. Rombongan belum berkumpul di halte."`] }
  const left = notSeatedYet(p)
  if (left.length) return { party: p, ok: false, notes: [`${tl}: "Bus belum berangkat."`, `Belum duduk: ${left.map(short).join(', ')}`] }
  return depart(seat(playerBoards(p), [TL]))
}
/** bus tiba dan seluruh rombongan turun di `at` (untuk tempat yang rombongannya belum digambar) */
export function arriveAt(p: Party, at: MeetingPoint): Party {
  const q = p.group.vehicleRegion === null ? vehicleArrives(p, at.region, at.name).party : p
  return disembark(q, at).party
}
/** seluruh rombongan naik seketika di `at` (untuk tempat yang rombongannya belum digambar) */
export function boardAll(p: Party, at: MeetingPoint): Party {
  if (p.group.vehicleRegion === null) return p
  const q = reconcile(p, 'boarding', at, at)
  return allSeated(q, [TL]).party
}

export interface ManifestRow { id: string; name: string; seat: number | null; status: 'duduk' | 'antre' | 'belum' }
/** manifest bus rombongan: tiap penumpang, nomor kursinya, dan apakah sudah duduk; diurutkan menurut nomor kursi */
export function manifestRows(p: Party): ManifestRow[] {
  const rows: ManifestRow[] = rosterOf(p).map((id) => ({ id, name: short(id), seat: seatOf(SEATS, id), status: p.npcs[id].boarded ? 'duduk' : p.npcs[id].state === 'BOARDING_BUS' ? 'antre' : 'belum' }))
  rows.push({ id: PLAYER_ID, name: 'Anda', seat: PLAYER_SEAT, status: p.group.playerBoarded ? 'duduk' : p.group.boardingOpen ? 'antre' : 'belum' })
  return rows.sort((a, b) => (a.seat ?? 99) - (b.seat ?? 99))
}
/** ringkasan boarding untuk HUD; null bila boarding tidak sedang dibuka */
export function boardingNote(p: Party): string | null {
  if (!p.group.boardingOpen) return null
  const total = rosterOf(p).filter((id) => id !== TL).length, left = notSeatedYet(p).length
  return left ? `Boarding Bus ${TRAVEL_GROUP.vehicle.number}: ${total - left} dari ${total} jamaah sudah duduk` : `Boarding Bus ${TRAVEL_GROUP.vehicle.number}: semua jamaah sudah duduk · giliran Anda`
}

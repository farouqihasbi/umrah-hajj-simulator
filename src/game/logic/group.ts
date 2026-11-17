import { HOTELS } from '../data/hotels'
import { HOTSPOTS } from '../data/madinahMission'
import { NPC_BY_ID, NPC_JAMAAH, TRAVEL_GROUP, type TravelGroup } from '../data/npc'
import { inIhram, type IhramEvent, type IhramState } from './ihram'
import { CHAPTERS, nextChapter, type Journey } from './journey'
import { PLAYER_ID, assignRooms, assignSeats, roomOf, type RoomAssignment, type SeatAssignment } from './npc'
import { BUS_REGION, NO_WORLD, isFree, newNpcState, npcRitual, npcStep, npcWear, type NpcEvent, type NpcState, type World } from './npcBehavior'

/**
 * GroupDirector (V12 fase C): mengelola satu rombongan NPC penting. Semua fungsi murni: menerima `Party`, mengembalikan
 * `Party` baru beserta catatan (pengumuman Tour Leader atau alasan penolakan).
 *
 * - Kehadiran dihitung dari state tiap NPC, bukan dari hitungan terpisah, sehingga manifest selalu konsisten.
 * - Rombongan tidak berjalan, tidak boarding, dan bus tidak berangkat selama masih ada anggota yang belum hadir atau
 *   belum duduk; yang belum hadir disebut namanya.
 * - Status rombongan (`groupStatus`) hanyalah RINGKASAN. Status ihram tetap milik tiap NPC (`ritual`), dan langkah ritual
 *   satu NPC tidak mengubah NPC lain.
 * - Perpindahan kawasan: dengan bus (naik, lalu turun di tempat bus berhenti) atau berjalan lewat sambungan kawasan yang
 *   memang ada di permainan (`LINKS`, diturunkan dari pintu dan lift). Tidak ada NPC yang berpindah tanpa transisi.
 */
export type GroupStatus = 'NOT_READY' | 'PREPARING' | 'READY_TO_DEPART' | 'TRAVELING' | 'ARRIVED'
export const GROUP_STATUS_LABEL: Record<GroupStatus, string> = { NOT_READY: 'belum berkumpul', PREPARING: 'sedang bersiap', READY_TO_DEPART: 'siap berangkat', TRAVELING: 'dalam perjalanan', ARRIVED: 'sudah tiba' }
export interface MeetingPoint { region: string; name: string }
/** nama titik kumpul di Makkah; `logic/npcWorld.ts` memakainya untuk menentukan letak rombongan di dunia */
export const MEET = { zamzam: 'depan hotel Tower Zamzam', pelataran: 'pelataran Masjidil Haram' } as const
export interface GroupState {
  id: string
  meeting: MeetingPoint | null
  /** kawasan tempat bus berhenti; null = bus sedang berjalan */
  vehicleRegion: string | null
  boardingOpen: boolean
  /** bus baru saja tiba dan rombongan belum dipanggil berkumpul lagi */
  arrived: boolean
  /** pemain sudah duduk di kursinya */
  playerBoarded: boolean
  /** kegiatan yang sedang dijalani (teks jadwal); null = waktu bebas */
  mission: string | null
  /** anggota daftar yang tidak ikut kegiatan ini (mis. mutawwif yang menunggu di tujuan): tidak dihitung dalam kehadiran dan manifest */
  away?: string[]
}
export interface Party { group: GroupState; npcs: Record<string, NpcState> }
export interface Result { party: Party; ok: boolean; notes: string[] }

const G: TravelGroup = TRAVEL_GROUP
/** petugas yang ikut dihitung saat berkumpul dan boarding (pengemudi tetap di bus) */
export const ESCORTS = [G.tourLeaderId, G.mutawwifId]
export const ROSTER = [...G.members, ...ESCORTS]
export const SEATS: SeatAssignment[] = assignSeats(G, NPC_JAMAAH).seats
export const ROOMS: RoomAssignment[] = (['madinah', 'zamzam'] as const).flatMap((h) => assignRooms(NPC_JAMAAH, h, HOTELS[h].floor, G.roomCapacity, [HOTELS[h].roomNo]))
/** anggota yang ikut dihitung dalam kegiatan rombongan sekarang */
export const rosterOf = (p: Party): string[] => (p.group.away?.length ? ROSTER.filter((id) => !p.group.away!.includes(id)) : ROSTER)
const name = (id: string) => NPC_BY_ID[id]?.short ?? id
const names = (ids: string[]) => ids.map(name).join(', ')

/** kawasan kamar seorang NPC di sebuah hotel (dicatat, tidak digambar) */
export const roomRegion = (hotel: string, room: string) => `room:${hotel}:${room}`
/** sambungan jalan kaki antarkawasan: pintu dan lift yang ada di permainan, ditambah kamar NPC ke koridor hotelnya */
export const LINKS: [string, string][] = (() => {
  const out: [string, string][] = []
  const add = (a: string, b: string) => { if (a !== b && !out.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) out.push([a, b]) }
  for (const h of HOTSPOTS) if (h.action.type === 'travel') add(h.zone, h.action.to)
  for (const r of ROOMS) add(roomRegion(r.hotel, r.room), HOTELS[r.hotel as 'madinah' | 'zamzam'].corridor)
  return out
})()
/** bisa dicapai dengan berjalan kaki lewat sambungan kawasan (tanpa kendaraan) */
export function walkable(from: string, to: string): boolean {
  if (from === to) return true
  const seen = new Set([from]), queue = [from]
  while (queue.length) {
    const cur = queue.shift()!
    for (const [a, b] of LINKS) {
      const nxt = a === cur ? b : b === cur ? a : null
      if (!nxt || seen.has(nxt)) continue
      if (nxt === to) return true
      seen.add(nxt); queue.push(nxt)
    }
  }
  return false
}
/** hotel yang lobinya berada di kawasan ini */
const hotelAt = (region: string) => Object.values(HOTELS).find((h) => h.lobby === region) ?? null

export function newParty(region = 'city'): Party {
  const npcs: Record<string, NpcState> = {}
  for (const id of ROSTER) npcs[id] = newNpcState(id, region)
  npcs[G.driverId] = { ...newNpcState(G.driverId, BUS_REGION), state: 'RIDING_VEHICLE', boarded: true }
  return { group: { id: G.id, meeting: null, vehicleRegion: region, boardingOpen: false, arrived: false, playerBoarded: false, mission: null }, npcs }
}

/** kehadiran di titik kumpul: hadir = menunggu rombongan di kawasan titik kumpul */
export function attendance(p: Party): { present: string[]; missing: string[] } {
  const m = p.group.meeting
  const present = rosterOf(p).filter((id) => !!m && p.npcs[id].state === 'WAITING_FOR_GROUP' && p.npcs[id].region === m.region)
  return { present, missing: rosterOf(p).filter((id) => !present.includes(id)) }
}
export const boarded = (p: Party): string[] => rosterOf(p).filter((id) => p.npcs[id].boarded)
/** ringkasan status rombongan, diturunkan dari state anggota; bukan pengganti status ritual individual */
export function groupStatus(p: Party): GroupStatus {
  if (p.group.vehicleRegion === null) return 'TRAVELING'
  if (p.group.arrived) return 'ARRIVED'
  if (boarded(p).length === rosterOf(p).length) return 'READY_TO_DEPART'
  return p.group.meeting ? 'PREPARING' : 'NOT_READY'
}
/** jumlah anggota (jamaah) per status ihram */
export function ihramSummary(p: Party): Partial<Record<IhramState, number>> {
  const out: Partial<Record<IhramState, number>> = {}
  for (const id of G.members) out[p.npcs[id].ihram] = (out[p.npcs[id].ihram] ?? 0) + 1
  return out
}

/** keadaan dunia untuk satu NPC, disusun dari state rombongan */
export function worldFor(p: Party, id: string): World {
  const n = p.npcs[id], seat = SEATS.find((s) => s.npcId === id)?.seat
  const seatFree = seat !== undefined && !ROSTER.some((o) => o !== id && p.npcs[o].boarded && SEATS.find((s) => s.npcId === o)?.seat === seat)
  const h = hotelAt(n.region), room = h ? roomOf(ROOMS.filter((r) => r.hotel === h.id), id) : null
  const m = p.group.meeting
  return {
    ...NO_WORLD, vehicleRegion: p.group.vehicleRegion, boardingOpen: p.group.boardingOpen, groupComplete: attendance(p).missing.length === 0, seatFree,
    hotelLobby: h?.lobby ?? null, hasRoom: !!room || ESCORTS.includes(id), haramRegion: 'makkah',
    meetingRegion: m && walkable(n.region, m.region) ? m.region : null, roomRegion: h && room ? roomRegion(h.id, room.room) : null,
  }
}
/** `base` = keadaan rombongan yang dipakai untuk menilai syarat (bawaan: keadaan sekarang) */
const apply = (p: Party, id: string, e: NpcEvent, base: Party = p): { party: Party; ok: boolean; reason?: string } => {
  const r = npcStep(p.npcs[id], e, worldFor(base, id))
  return { party: r.ok ? { ...p, npcs: { ...p.npcs, [id]: r.npc } } : p, ok: r.ok, reason: r.reason }
}
/** terapkan satu peristiwa pada beberapa NPC; yang ditolak dicatat, yang lain tetap diproses */
function each(p: Party, ids: string[], events: NpcEvent[], base?: Party): { party: Party; failed: { id: string; reason: string }[] } {
  let party = p
  const failed: { id: string; reason: string }[] = []
  for (const id of ids) for (const e of events) {
    const r = apply(party, id, e, base)
    if (!r.ok) { failed.push({ id, reason: r.reason ?? '' }); break }
    party = r.party
  }
  return { party, failed }
}
/** satu peristiwa untuk satu NPC (mis. tiba di titik kumpul, duduk, selesai check-in) */
export function npcEvent(p: Party, id: string, e: NpcEvent): Result {
  if (!p.npcs[id]) return { party: p, ok: false, notes: [`${id} bukan anggota rombongan`] }
  const r = apply(p, id, e)
  return { party: r.party, ok: r.ok, notes: r.ok ? [] : [`${name(id)}: ${r.reason}`] }
}

/** Tour Leader memanggil rombongan ke titik kumpul. Yang sedang bebas mulai berjalan ke sana; yang tidak bisa datang berjalan kaki dilaporkan. */
export function callMeeting(p: Party, point: MeetingPoint, mission: string | null = p.group.mission): Result {
  let party: Party = { ...p, group: { ...p.group, meeting: point, boardingOpen: false, arrived: false, mission } }
  const notes = [`${name(G.tourLeaderId)}: "Kita berkumpul di ${point.name}."`]
  const cannot: string[] = []
  for (const id of rosterOf(party)) {
    const n = party.npcs[id]
    if (n.state === 'WAITING_FOR_GROUP' && n.region === point.region) continue
    if (!walkable(n.region, point.region)) { cannot.push(id); continue }
    if (isFree(n.state)) party = apply(party, id, 'callToMeet').party
  }
  if (cannot.length) notes.push(`Tidak bisa berjalan kaki ke ${point.name}: ${names(cannot)}`)
  return { party, ok: cannot.length === 0, notes }
}
/** semua yang sedang menuju titik kumpul tiba di sana (dipakai skenario dan uji; di dunia tiap NPC tiba sendiri-sendiri) */
export function allArrive(p: Party, except: string[] = []): Result {
  const r = each(p, rosterOf(p).filter((id) => p.npcs[id].state === 'MOVING_TO_MEETING_POINT' && !except.includes(id)), ['arrivedMeeting'])
  return { party: r.party, ok: r.failed.length === 0, notes: r.failed.map((f) => `${name(f.id)}: ${f.reason}`) }
}
/** pemberitahuan anggota yang belum hadir; null bila lengkap */
export function missingNotice(p: Party): string | null {
  const { missing } = attendance(p)
  return missing.length ? `Belum hadir di ${p.group.meeting?.name ?? 'titik kumpul'}: ${names(missing)}` : null
}
const incomplete = (p: Party, what: string): Result => ({ party: p, ok: false, notes: [`${name(G.tourLeaderId)}: "${what} ditunda, rombongan belum lengkap."`, missingNotice(p) ?? 'Titik kumpul belum ditentukan'] })

/** rombongan mulai berjalan mengikuti Tour Leader; ditolak bila belum lengkap */
export function lead(p: Party): Result {
  if (!p.group.meeting || attendance(p).missing.length) return incomplete(p, 'Keberangkatan jalan kaki')
  // kelengkapan dinilai sekali, sebelum rombongan bergerak: anggota yang sudah mulai berjalan tidak dianggap "belum hadir"
  const r = each(p, rosterOf(p), ['followLeader'], p)
  return { party: r.party, ok: r.failed.length === 0, notes: r.failed.map((f) => `${name(f.id)}: ${f.reason}`) }
}
/** rombongan yang sedang mengikuti Tour Leader masuk ke kawasan yang tersambung (pintu atau lift), lalu berhenti dan menunggu di sana */
export function walkTo(p: Party, point: MeetingPoint): Result {
  const walkers = rosterOf(p).filter((id) => p.npcs[id].state === 'FOLLOWING_LEADER')
  if (walkers.length !== rosterOf(p).length) return { party: p, ok: false, notes: ['Rombongan belum berjalan bersama Tour Leader'] }
  const blocked = walkers.filter((id) => !walkable(p.npcs[id].region, point.region))
  if (blocked.length) return { party: p, ok: false, notes: [`Tidak ada jalan kaki ke ${point.name}; perlu kendaraan`] }
  const npcs = { ...p.npcs }
  for (const id of walkers) npcs[id] = { ...npcStep(npcs[id], 'leaderStopped').npc, region: point.region }
  return { party: { group: { ...p.group, meeting: point, arrived: false, boardingOpen: false }, npcs }, ok: true, notes: [`Rombongan tiba di ${point.name}.`] }
}

/** Tour Leader membuka boarding: hanya bila semua hadir dan bus ada di kawasan titik kumpul */
export function openBoarding(p: Party): Result {
  if (!p.group.meeting || attendance(p).missing.length) return incomplete(p, 'Boarding')
  if (p.group.vehicleRegion !== p.group.meeting.region) return { party: p, ok: false, notes: [p.group.vehicleRegion === null ? 'Bus belum tiba' : 'Bus tidak berada di titik kumpul'] }
  const r = each({ ...p, group: { ...p.group, boardingOpen: true, arrived: false } }, rosterOf(p), ['startBoarding'])
  return { party: r.party, ok: r.failed.length === 0, notes: [`${name(G.tourLeaderId)}: "Silakan naik Bus ${G.vehicle.number} sesuai nomor kursi."`, ...r.failed.map((f) => `${name(f.id)}: ${f.reason}`)] }
}
/** semua yang antre duduk di kursinya, berurutan (dipakai skenario dan uji) */
export function allSeated(p: Party, except: string[] = []): Result {
  const r = each(p, rosterOf(p).filter((id) => p.npcs[id].state === 'BOARDING_BUS' && !except.includes(id)), ['seated'])
  return { party: r.party, ok: r.failed.length === 0, notes: r.failed.map((f) => `${name(f.id)}: ${f.reason}`) }
}
export const playerBoards = (p: Party, on = true): Party => ({ ...p, group: { ...p.group, playerBoarded: on } })
/** pemeriksaan manifest sebelum berangkat: siapa yang belum duduk */
export function manifestCheck(p: Party, withPlayer = true): { seated: string[]; notSeated: string[] } {
  const seated = boarded(p), notSeated = rosterOf(p).filter((id) => !seated.includes(id))
  return { seated: withPlayer && p.group.playerBoarded ? [...seated, PLAYER_ID] : seated, notSeated: withPlayer && !p.group.playerBoarded ? [...notSeated, PLAYER_ID] : notSeated }
}
/** bus berangkat hanya bila manifest lengkap */
export function depart(p: Party, withPlayer = true): Result {
  if (p.group.vehicleRegion === null) return { party: p, ok: false, notes: ['Bus sudah berjalan'] }
  const { notSeated } = manifestCheck(p, withPlayer)
  if (notSeated.length) return { party: p, ok: false, notes: [`${name(G.tourLeaderId)}: "Bus belum berangkat."`, `Belum duduk: ${notSeated.map((id) => (id === PLAYER_ID ? 'Anda' : name(id))).join(', ')}`] }
  return { party: { ...p, group: { ...p.group, vehicleRegion: null, boardingOpen: false, meeting: null, arrived: false } }, ok: true, notes: [`Bus ${G.vehicle.number} berangkat dengan ${rosterOf(p).length} penumpang rombongan${withPlayer ? ' dan Anda' : ''}.`] }
}
/** bus tiba dan berhenti di sebuah kawasan */
export function vehicleArrives(p: Party, region: string, placeName: string): Result {
  if (p.group.vehicleRegion !== null) return { party: p, ok: false, notes: ['Bus tidak sedang berjalan'] }
  return { party: { ...p, group: { ...p.group, vehicleRegion: region, arrived: true } }, ok: true, notes: [`${name(G.tourLeaderId)}: "Kita sudah tiba di ${placeName}."`] }
}
/** seluruh rombongan turun dan berkumpul di tempat bus berhenti */
export function disembark(p: Party, point: MeetingPoint): Result {
  if (p.group.vehicleRegion === null) return { party: p, ok: false, notes: ['Bus masih berjalan'] }
  const r = each(p, rosterOf(p).filter((id) => p.npcs[id].state === 'RIDING_VEHICLE'), ['exitVehicle', 'exited'])
  return { party: { ...r.party, group: { ...r.party.group, meeting: point, playerBoarded: false, boardingOpen: false } }, ok: r.failed.length === 0, notes: r.failed.map((f) => `${name(f.id)}: ${f.reason}`) }
}

/** satu langkah ritual untuk SATU NPC; NPC lain tidak tersentuh */
export function ritual(p: Party, id: string, e: IhramEvent): Party {
  const n = p.npcs[id], next = n ? npcRitual(n, e) : n
  return !n || next === n ? p : { ...p, npcs: { ...p.npcs, [id]: next } }
}
export function wear(p: Party, id: string, clothing: NpcState['clothing']): Party {
  const n = p.npcs[id], next = n ? npcWear(n, clothing) : n
  return !n || next === n ? p : { ...p, npcs: { ...p.npcs, [id]: next } }
}
/** jamaah yang belum berihram; di misi terpandu bus tidak melanjutkan perjalanan dari miqat selama daftar ini belum kosong */
export const notInIhram = (p: Party): string[] => G.members.filter((id) => !inIhram(p.npcs[id].ihram))
/** pengingat belajar urutan (bukan fatwa): rombongan melanjutkan perjalanan dari miqat setelah tiap jamaah menyelesaikan langkah ihramnya */
export function miqatCheck(p: Party): { ok: boolean; note: string } {
  const left = notInIhram(p)
  return left.length ? { ok: false, note: `Belum menyelesaikan langkah ihram: ${names(left)}` } : { ok: true, note: 'Semua jamaah rombongan sudah berihram.' }
}

/** satu NPC check-in di lobi hotel dan menuju kamarnya; kamar dipakai bersama sesuai rooming list */
export function checkInNpc(p: Party, id: string): Result {
  const r = each(p, [id], ['startCheckIn', 'checkedIn', 'roomReached'])
  return { party: r.party, ok: r.failed.length === 0, notes: r.failed.map((f) => `${name(f.id)}: ${f.reason}`) }
}
/** penghuni tiap kamar yang sudah berada di kamarnya */
export function roomsOccupied(p: Party, hotel: string): { room: string; inside: string[]; expected: string[] }[] {
  return ROOMS.filter((r) => r.hotel === hotel).map((r) => ({ room: r.room, expected: r.occupants, inside: r.occupants.filter((id) => p.npcs[id].region === roomRegion(hotel, r.room)) }))
}

/** nama titik kumpul ziarah kota Madinah (misi rombongan); semuanya di kawasan `city` */
export const STOPS = {
  lobi: { region: 'city', name: 'lobi hotel' }, halteNabawi: { region: 'city', name: 'halte bus dekat Masjid Nabawi' },
  halteQuba: { region: 'city', name: 'halte Masjid Quba' }, quba: { region: 'city', name: 'halaman Masjid Quba' },
  lobiZamzam: { region: 'zlobby', name: 'lobi hotel Tower Zamzam' },
  // misi miqat: kawasan Bir Ali
  parkir: { region: 'birali', name: 'parkir bus Bir Ali' }, papan: { region: 'birali', name: 'papan miqat Bir Ali' },
  persiapan: { region: 'birali', name: 'area persiapan ihram' }, halaman: { region: 'birali', name: 'halaman Masjid Dzul Hulaifah' },
} satisfies Record<string, MeetingPoint>
/**
 * Keadaan rombongan di awal misi rombongan ziarah kota Madinah (`hari1`, `madinah`): jamaah dan Tour Leader sudah berkumpul
 * di lobi hotel; mutawwif menunggu di Masjid Quba, jadi tidak dihitung dalam kehadiran dan manifest bus.
 */
export function excursionParty(): Party {
  const base = newParty('city')
  const p: Party = { group: { ...base.group, away: [G.mutawwifId] }, npcs: Object.fromEntries(Object.entries(base.npcs).map(([id, n]) => [id, ROSTER.includes(id) ? { ...n, checkedIn: HOTELS.madinah.lobby } : n])) }
  return allArrive(callMeeting(p, STOPS.lobi, 'Ziarah Madinah bersama rombongan').party).party
}

/**
 * Keadaan rombongan di awal misi miqat: jamaah dan Tour Leader berkumpul di lobi hotel Madinah (sudah check-in); mutawwif
 * sudah menunggu di Bir Ali, jadi belum dihitung sampai ia bergabung saat rombongan naik bus ke Makkah.
 */
export function miqatParty(): Party {
  const base = newParty('city'), mw = G.mutawwifId
  const npcs = Object.fromEntries(Object.entries(base.npcs).map(([id, n]) => [id, id === mw ? { ...n, region: 'birali', state: 'WAITING_FOR_GROUP' as const, checkedIn: HOTELS.madinah.lobby } : ROSTER.includes(id) ? { ...n, checkedIn: HOTELS.madinah.lobby } : n]))
  return allArrive(callMeeting({ group: { ...base.group, away: [mw] }, npcs }, STOPS.lobi, 'Berangkat ke Makkah lewat miqat Bir Ali').party).party
}

/**
 * Keadaan rombongan yang koheren di awal sebuah bab perjalanan. Dipakai untuk simpanan yang belum punya data NPC dan
 * saat sebuah bab dimulai, supaya kawasan dan status ihram tiap NPC sesuai dengan cerita sampai titik itu.
 * Catatan: di tengah bab, state NPC baru digerakkan permainan pada misi rombongan ziarah kota Madinah (fase F, `logic/boarding.ts`); bab lain menunggu fase G.
 */
export function partyForChapter(chapterId: string | null): Party {
  const i = CHAPTERS.findIndex((c) => c.id === chapterId), mode = CHAPTERS[i]?.mode
  const miqat = CHAPTERS.findIndex((c) => c.mode === 'miqat')
  const all = (party: Party, f: (n: NpcState) => NpcState): Party => ({ ...party, npcs: Object.fromEntries(Object.entries(party.npcs).map(([id, n]) => [id, ROSTER.includes(id) ? f(n) : n])) })
  const dress = (n: NpcState): NpcState => ({ ...n, clothing: NPC_BY_ID[n.id].gender === 'pria' && NPC_BY_ID[n.id].role === 'JAMAAH' ? 'ihram' : n.clothing })
  const ihramOf = (id: string, s: IhramState): IhramState => (G.members.includes(id) ? s : 'NOT_PREPARED')
  if (i < 0) {
    // seluruh perjalanan selesai: di Makkah, sudah tahallul
    return all(newParty('makkah'), (n) => ({ ...n, checkedIn: HOTELS.zamzam.lobby, tawafDone: G.members.includes(n.id), saiDone: G.members.includes(n.id), ihram: ihramOf(n.id, 'TAHALLUL_COMPLETE') }))
  }
  if (mode === 'madinah') return excursionParty()
  if (mode === 'miqat') return miqatParty()
  if (i <= miqat) return all(newParty('city'), (n) => ({ ...n, checkedIn: i === 0 ? null : HOTELS.madinah.lobby }))
  const inMakkah = (party: Party, checkedIn: boolean): Party => all(party, (n) => dress({ ...n, state: 'WAITING_FOR_GROUP', checkedIn: checkedIn ? HOTELS.zamzam.lobby : null, ihram: ihramOf(n.id, 'IN_IHRAM') }))
  if (mode === 'keMakkah') {
    const p = all(newParty(BUS_REGION), (n) => dress({ ...n, state: 'RIDING_VEHICLE', boarded: true, checkedIn: null, ihram: ihramOf(n.id, 'IN_IHRAM') }))
    return { ...p, group: { ...p.group, vehicleRegion: null } }
  }
  const p = inMakkah(newParty('makkah'), mode !== 'zamzam')
  return { ...p, group: { ...p.group, arrived: mode === 'zamzam', meeting: { region: 'makkah', name: mode === 'zamzam' ? MEET.zamzam : MEET.pelataran } } }
}
/** keadaan rombongan untuk sebuah perjalanan berbab: bab yang sedang dimainkan dan belum selesai, atau bab pertama yang belum selesai; bila semua selesai, keadaan akhir */
export const partyForJourney = (j: Journey): Party => partyForChapter(j.active && j.current && !j.done.includes(j.current) ? j.current : nextChapter(j)?.id ?? null)

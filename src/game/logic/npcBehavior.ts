import { ihramNext, inIhram, type IhramEvent, type IhramState } from './ihram'

/**
 * Mesin perilaku NPC penting (V12 fase B): state, peristiwa, dan transisi yang sah. Fungsi murni.
 *
 * - Hierarkis: tiap state termasuk satu kelompok (`SUPER`), dan dua state interupsi (NEEDS_ASSISTANCE, REGROUPING)
 *   menyimpan state yang ditinggalkan di `resume` lalu kembali ke sana.
 * - Transisi hanya terjadi lewat tabel `RULES`. Peristiwa yang tidak ada di tabel untuk state sekarang DITOLAK dan
 *   NPC tidak berubah, sehingga tidak ada pergantian state yang saling bertentangan (mis. dari dalam bus langsung tawaf).
 * - Kawasan NPC hanya berubah lewat empat peristiwa: duduk di bus, turun dari bus, tiba di titik kumpul, dan tiba di kamar.
 *   Dua yang terakhir hanya ke kawasan yang diberikan GroupDirector setelah memeriksa bahwa ada jalan kaki ke sana.
 * - Syarat dunia (`World`) dicek di tiap transisi: NPC tidak naik bila bus belum ada di tempatnya atau boarding belum
 *   dibuka, tidak mengikuti Tour Leader bila rombongan belum lengkap, tidak turun bila bus masih berjalan.
 * - Status ihram milik tiap NPC sendiri dan hanya berubah lewat `npcRitual` (mesin `logic/ihram.ts` yang sama dengan
 *   pemain). Berganti busana (`npcWear`) tidak mengubah status ihram.
 */
export const BEHAVIOR_STATES = [
  'IDLE', 'WALKING', 'FOLLOWING_LEADER', 'MOVING_TO_MEETING_POINT', 'WAITING_FOR_GROUP', 'BOARDING_BUS', 'RIDING_VEHICLE', 'EXITING_VEHICLE',
  'HOTEL_CHECK_IN', 'GOING_TO_ROOM', 'RESTING', 'SHOPPING', 'VISITING_LANDMARK', 'LEARNING_MANASIK', 'TAWAF', 'SAI', 'RETURNING_TO_HOTEL',
  'NEEDS_ASSISTANCE', 'REGROUPING',
] as const
export type BehaviorState = (typeof BEHAVIOR_STATES)[number]
export type SuperState = 'DIAM' | 'BERGERAK' | 'KENDARAAN' | 'HOTEL' | 'KEGIATAN' | 'MANASIK' | 'INTERUPSI'
export const SUPER: Record<BehaviorState, SuperState> = {
  IDLE: 'DIAM', WAITING_FOR_GROUP: 'DIAM', RESTING: 'DIAM',
  WALKING: 'BERGERAK', FOLLOWING_LEADER: 'BERGERAK', MOVING_TO_MEETING_POINT: 'BERGERAK', RETURNING_TO_HOTEL: 'BERGERAK',
  BOARDING_BUS: 'KENDARAAN', RIDING_VEHICLE: 'KENDARAAN', EXITING_VEHICLE: 'KENDARAAN',
  HOTEL_CHECK_IN: 'HOTEL', GOING_TO_ROOM: 'HOTEL',
  SHOPPING: 'KEGIATAN', VISITING_LANDMARK: 'KEGIATAN',
  LEARNING_MANASIK: 'MANASIK', TAWAF: 'MANASIK', SAI: 'MANASIK',
  NEEDS_ASSISTANCE: 'INTERUPSI', REGROUPING: 'INTERUPSI',
}
export const BEHAVIOR_LABEL: Record<BehaviorState, string> = {
  IDLE: 'bersantai', WALKING: 'berjalan', FOLLOWING_LEADER: 'mengikuti Tour Leader', MOVING_TO_MEETING_POINT: 'menuju titik kumpul', WAITING_FOR_GROUP: 'menunggu rombongan',
  BOARDING_BUS: 'antre naik bus', RIDING_VEHICLE: 'di dalam bus', EXITING_VEHICLE: 'turun dari bus', HOTEL_CHECK_IN: 'check-in hotel', GOING_TO_ROOM: 'menuju kamar',
  RESTING: 'beristirahat di kamar', SHOPPING: 'berbelanja', VISITING_LANDMARK: 'berziarah', LEARNING_MANASIK: 'mendengar bimbingan manasik', TAWAF: 'tawaf', SAI: "sa'i",
  RETURNING_TO_HOTEL: 'kembali ke hotel', NEEDS_ASSISTANCE: 'menunggu bantuan', REGROUPING: 'menyusul rombongan',
}
/** kawasan "di dalam bus": NPC yang sudah naik berada di sini sampai turun */
export const BUS_REGION = 'bus'

export interface NpcState {
  id: string
  state: BehaviorState
  /** state yang dilanjutkan setelah interupsi selesai; null bila tidak sedang diinterupsi */
  resume: BehaviorState | null
  /** kawasan tempat NPC berada (id zona permainan, atau `BUS_REGION`) */
  region: string
  /** status ihram NPC ini sendiri; terpisah dari busana dan dari status rombongan */
  ihram: IhramState
  /** busana yang dikenakan; tidak menentukan status ihram */
  clothing: 'perjalanan' | 'ihram'
  /** sudah duduk di kursinya di bus */
  boarded: boolean
  /** hotel tempat ia sudah check-in; null = belum */
  checkedIn: string | null
  tawafDone: boolean
  saiDone: boolean
}
export const newNpcState = (id: string, region: string): NpcState => ({ id, state: 'IDLE', resume: null, region, ihram: 'NOT_PREPARED', clothing: 'perjalanan', boarded: false, checkedIn: null, tawafDone: false, saiDone: false })

/** keadaan dunia yang dicek transisi; diisi GroupDirector dari state rombongan */
export interface World {
  /** kawasan tempat bus berhenti; null = bus sedang berjalan atau belum datang */
  vehicleRegion: string | null
  boardingOpen: boolean
  /** semua anggota sudah hadir di titik kumpul */
  groupComplete: boolean
  /** kursi NPC ini kosong (tidak sedang dipakai orang lain) */
  seatFree: boolean
  /** kawasan lobi hotel rombongan di kota ini, dan apakah NPC ini punya kamar di sana */
  hotelLobby: string | null
  hasRoom: boolean
  /** kawasan tempat tawaf dan sa'i dilakukan */
  haramRegion: string
  /** kawasan titik kumpul yang bisa dicapai NPC ini dengan berjalan kaki (sudah diperiksa GroupDirector); null = tetap di kawasannya */
  meetingRegion: string | null
  /** kawasan kamar NPC ini (dicatat, tidak digambar); null = tidak berpindah kawasan */
  roomRegion: string | null
}
export const NO_WORLD: World = { vehicleRegion: null, boardingOpen: false, groupComplete: false, seatFree: true, hotelLobby: null, hasRoom: false, haramRegion: 'makkah', meetingRegion: null, roomRegion: null }

export type NpcEvent =
  | 'walk' | 'stop' | 'callToMeet' | 'arrivedMeeting' | 'followLeader' | 'leaderStopped'
  | 'startBoarding' | 'seated' | 'exitVehicle' | 'exited'
  | 'startCheckIn' | 'checkedIn' | 'roomReached' | 'restOver'
  | 'startShopping' | 'shoppingDone' | 'startVisit' | 'visitDone' | 'startLearning' | 'learningDone'
  | 'startTawaf' | 'tawafDone' | 'startSai' | 'saiDone' | 'returnHotel' | 'arrivedHotel'
  | 'needHelp' | 'helped' | 'lost' | 'regrouped'

interface Rule { to: BehaviorState; /** alasan penolakan, atau null bila syarat terpenuhi */ guard?: (n: NpcState, w: World) => string | null; apply?: (n: NpcState, w: World) => Partial<NpcState> }
const busHere = (n: NpcState, w: World) => (w.vehicleRegion === null ? 'Bus belum tiba' : w.vehicleRegion !== n.region ? 'Bus tidak berada di kawasan ini' : null)
const FREE: BehaviorState[] = ['IDLE', 'WALKING', 'RESTING', 'SHOPPING', 'VISITING_LANDMARK']

const RULES: Partial<Record<BehaviorState, Partial<Record<NpcEvent, Rule>>>> = {
  IDLE: {
    walk: { to: 'WALKING' }, callToMeet: { to: 'MOVING_TO_MEETING_POINT' }, startShopping: { to: 'SHOPPING' }, returnHotel: { to: 'RETURNING_TO_HOTEL' },
    followLeader: { to: 'FOLLOWING_LEADER', guard: (_, w) => (w.groupComplete ? null : 'Rombongan belum lengkap') },
  },
  WALKING: { stop: { to: 'IDLE' }, callToMeet: { to: 'MOVING_TO_MEETING_POINT' } },
  RESTING: { restOver: { to: 'IDLE' }, callToMeet: { to: 'MOVING_TO_MEETING_POINT' } },
  SHOPPING: { shoppingDone: { to: 'IDLE' }, callToMeet: { to: 'MOVING_TO_MEETING_POINT' } },
  VISITING_LANDMARK: { visitDone: { to: 'WAITING_FOR_GROUP' }, callToMeet: { to: 'MOVING_TO_MEETING_POINT' } },
  MOVING_TO_MEETING_POINT: { arrivedMeeting: { to: 'WAITING_FOR_GROUP', apply: (n, w) => ({ region: w.meetingRegion ?? n.region }) } },
  WAITING_FOR_GROUP: {
    followLeader: { to: 'FOLLOWING_LEADER', guard: (_, w) => (w.groupComplete ? null : 'Rombongan belum lengkap') },
    startBoarding: { to: 'BOARDING_BUS', guard: (n, w) => busHere(n, w) ?? (w.boardingOpen ? null : 'Boarding belum dibuka') },
    startCheckIn: { to: 'HOTEL_CHECK_IN', guard: (n, w) => (w.hotelLobby === n.region ? null : 'Belum berada di lobi hotel') },
    startVisit: { to: 'VISITING_LANDMARK' }, startLearning: { to: 'LEARNING_MANASIK' }, returnHotel: { to: 'RETURNING_TO_HOTEL' },
    startTawaf: { to: 'TAWAF', guard: (n, w) => (n.region !== w.haramRegion ? 'Belum berada di Masjidil Haram' : inIhram(n.ihram) ? null : 'Belum berihram'), apply: (n) => ({ ihram: ihramNext(n.ihram, 'startUmrah') }) },
    startSai: { to: 'SAI', guard: (n, w) => (n.region !== w.haramRegion ? 'Belum berada di Masjidil Haram' : n.tawafDone ? null : 'Tawaf belum selesai') },
  },
  FOLLOWING_LEADER: { leaderStopped: { to: 'WAITING_FOR_GROUP' }, startVisit: { to: 'VISITING_LANDMARK' }, returnHotel: { to: 'RETURNING_TO_HOTEL' } },
  BOARDING_BUS: {
    seated: { to: 'RIDING_VEHICLE', guard: (n, w) => busHere(n, w) ?? (w.seatFree ? null : 'Kursi sudah ditempati'), apply: () => ({ boarded: true, region: BUS_REGION }) },
    // boarding dibatalkan (mis. bus belum siap): kembali menunggu
    leaderStopped: { to: 'WAITING_FOR_GROUP' },
  },
  RIDING_VEHICLE: { exitVehicle: { to: 'EXITING_VEHICLE', guard: (_, w) => (w.vehicleRegion === null ? 'Bus masih berjalan' : null) } },
  EXITING_VEHICLE: { exited: { to: 'WAITING_FOR_GROUP', guard: (_, w) => (w.vehicleRegion === null ? 'Bus masih berjalan' : null), apply: (_, w) => ({ boarded: false, region: w.vehicleRegion! }) } },
  HOTEL_CHECK_IN: { checkedIn: { to: 'GOING_TO_ROOM', guard: (_, w) => (w.hasRoom ? null : 'Belum ada penugasan kamar'), apply: (n) => ({ checkedIn: n.region }) } },
  GOING_TO_ROOM: { roomReached: { to: 'RESTING', apply: (n, w) => ({ region: w.roomRegion ?? n.region }) } },
  LEARNING_MANASIK: { learningDone: { to: 'WAITING_FOR_GROUP' } },
  TAWAF: { tawafDone: { to: 'WAITING_FOR_GROUP', apply: () => ({ tawafDone: true }) } },
  SAI: { saiDone: { to: 'WAITING_FOR_GROUP', apply: () => ({ saiDone: true }) } },
  RETURNING_TO_HOTEL: { arrivedHotel: { to: 'IDLE' } },
}
/** state yang boleh diinterupsi permintaan bantuan atau terpisah dari rombongan (bukan saat di dalam bus atau di kamar) */
const CAN_NEED_HELP: BehaviorState[] = ['IDLE', 'WALKING', 'FOLLOWING_LEADER', 'MOVING_TO_MEETING_POINT', 'WAITING_FOR_GROUP', 'VISITING_LANDMARK', 'SHOPPING', 'RETURNING_TO_HOTEL', 'GOING_TO_ROOM', 'TAWAF', 'SAI', 'LEARNING_MANASIK']
const CAN_GET_LOST: BehaviorState[] = ['WALKING', 'FOLLOWING_LEADER', 'MOVING_TO_MEETING_POINT', 'RETURNING_TO_HOTEL']

export interface StepResult { npc: NpcState; ok: boolean; /** alasan bila ditolak */ reason?: string }
const reject = (npc: NpcState, reason: string): StepResult => ({ npc, ok: false, reason })

/** terapkan satu peristiwa pada satu NPC; bila tidak sah, NPC dikembalikan apa adanya beserta alasannya */
export function npcStep(n: NpcState, e: NpcEvent, w: World = NO_WORLD): StepResult {
  // interupsi: simpan state yang ditinggalkan, kembali ke sana setelah selesai
  if (e === 'needHelp') return CAN_NEED_HELP.includes(n.state) ? { ok: true, npc: { ...n, state: 'NEEDS_ASSISTANCE', resume: n.state } } : reject(n, `Tidak bisa meminta bantuan saat ${BEHAVIOR_LABEL[n.state]}`)
  if (e === 'lost') return CAN_GET_LOST.includes(n.state) ? { ok: true, npc: { ...n, state: 'REGROUPING', resume: 'WAITING_FOR_GROUP' } } : reject(n, `Tidak dianggap terpisah saat ${BEHAVIOR_LABEL[n.state]}`)
  if (e === 'helped') return n.state === 'NEEDS_ASSISTANCE' ? { ok: true, npc: { ...n, state: n.resume ?? 'IDLE', resume: null } } : reject(n, 'Tidak sedang menunggu bantuan')
  if (e === 'regrouped') return n.state === 'REGROUPING' ? { ok: true, npc: { ...n, state: n.resume ?? 'WAITING_FOR_GROUP', resume: null } } : reject(n, 'Tidak sedang menyusul rombongan')
  const rule = RULES[n.state]?.[e]
  if (!rule) return reject(n, `Peristiwa ${e} tidak berlaku saat ${BEHAVIOR_LABEL[n.state]}`)
  const why = rule.guard?.(n, w) ?? null
  if (why) return reject(n, why)
  return { ok: true, npc: { ...n, ...(rule.apply?.(n, w) ?? {}), state: rule.to, resume: null } }
}
/** peristiwa yang sah untuk NPC ini sekarang (tanpa memeriksa syarat dunia) */
export function eventsFrom(s: BehaviorState): NpcEvent[] {
  const out = Object.keys(RULES[s] ?? {}) as NpcEvent[]
  if (CAN_NEED_HELP.includes(s)) out.push('needHelp')
  if (CAN_GET_LOST.includes(s)) out.push('lost')
  if (s === 'NEEDS_ASSISTANCE') out.push('helped')
  if (s === 'REGROUPING') out.push('regrouped')
  return out
}
/** NPC sedang bebas (tidak terikat kegiatan rombongan), sehingga bisa dipanggil ke titik kumpul */
export const isFree = (s: BehaviorState): boolean => FREE.includes(s)
export const isMoving = (s: BehaviorState): boolean => SUPER[s] === 'BERGERAK' || s === 'TAWAF' || s === 'SAI' || s === 'GOING_TO_ROOM' || s === 'BOARDING_BUS' || s === 'EXITING_VEHICLE'

/**
 * Langkah ritual untuk SATU NPC, lewat mesin status ihram yang sama dengan pemain. Peristiwa di luar urutan diabaikan.
 * Tahallul hanya berlaku setelah sa'i NPC itu selesai.
 */
export function npcRitual(n: NpcState, e: IhramEvent): NpcState {
  if (e === 'tahallul' && !n.saiDone) return n
  const ihram = ihramNext(n.ihram, e)
  return ihram === n.ihram ? n : { ...n, ihram }
}
/** berganti busana; status ihram tidak ikut berubah */
export const npcWear = (n: NpcState, clothing: NpcState['clothing']): NpcState => (n.clothing === clothing ? n : { ...n, clothing })

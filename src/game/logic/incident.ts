import { H1_FROM_QUBA } from '../data/hari1'
import { MIQAT_PATHS } from '../data/miqat'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { attendance, npcEvent, type Party } from './group'
import type { Pt } from './mission'
import { marchSlot, walkersOf } from './npcWorld'

/**
 * Jamaah terpisah dan bantuan (V12 fase J). Fungsi murni.
 *
 * Di misi rombongan, pada satu ruas jalan kaki, seorang jamaah berhenti dan tertinggal: `terpisah` (mesin perilaku:
 * REGROUPING) atau `bantuan` (NEEDS_ASSISTANCE). Rombongan meneruskan sampai titik kumpul; di sana hitungan kehadiran tidak
 * lengkap, jadi GroupDirector menolak membuka boarding dan menyebut namanya. Kejadian selesai bila pemain mendatangi dan
 * mengantarnya, atau bila Tour Leader menjemputnya setelah `AUTO_AFTER` detik menunggu, jadi misi tidak pernah buntu.
 * Siapa yang tertinggal, di mana, dan sebabnya adalah skenario latihan fiktif, bukan gambaran orang tertentu.
 */
export type IncidentKind = 'terpisah' | 'bantuan'
export interface Incident {
  id: string; kind: IncidentKind; npc: string
  /** mode permainan, langkah misi, dan zona tempat kejadian berlaku; `quba` = hanya di sisi Masjid Quba */
  modes: string[]; steps: string[]; zone: string; quba?: boolean
  /** lintasan ruas itu dan jarak tempuh Tour Leader saat jamaah ini berhenti */
  path: Pt[]; s0: number
  /** apa yang terjadi, dan tulisan tombol pemain */
  what: string; prompt: string
}
export const AUTO_AFTER = 40
export const INCIDENTS: Incident[] = [
  { id: 'terpisah-quba', kind: 'terpisah', npc: 'J07', modes: ['hari1', 'madinah'], steps: ['pulangbus', 'qiblatain'], zone: 'city', quba: true, path: H1_FROM_QUBA, s0: 26,
    what: 'tertinggal di dekat gerbang Masjid Quba saat rombongan kembali ke bus', prompt: 'Antar kembali ke rombongan' },
  { id: 'bantuan-birali', kind: 'bantuan', npc: 'J06', modes: ['miqat'], steps: ['mqbus'], zone: 'birali', path: MIQAT_PATHS.bus, s0: 34,
    what: 'berhenti karena lelah di pelataran Bir Ali dan perlu ditemani', prompt: 'Temani kembali ke rombongan' },
]
const short = (id: string) => NPC_BY_ID[id]?.short ?? id
const WALKERS = walkersOf(TRAVEL_GROUP.members)

/** kejadian yang berlaku untuk mode, langkah dan tempat ini; null bila tidak ada */
export function incidentFor(mode: string, stepId: string | null, zone: string, z: number): Incident | null {
  return INCIDENTS.find((i) => i.modes.includes(mode) && stepId !== null && i.steps.includes(stepId) && i.zone === zone && (i.quba === undefined || i.quba === z > 1600)) ?? null
}
/** tempat jamaah itu berhenti: tempatnya di barisan saat Tour Leader sudah menempuh `s0` */
export function incidentAt(i: Incident): Pt {
  const q = marchSlot(i.path, i.s0, Math.max(0, WALKERS.indexOf(i.npc)))
  return [q.x, q.z]
}
/** NPC ini sedang tertinggal atau menunggu bantuan */
export const interrupted = (p: Party, id: string): boolean => p.npcs[id]?.state === 'REGROUPING' || p.npcs[id]?.state === 'NEEDS_ASSISTANCE'
/** kejadian yang sedang berlangsung di mode ini (jamaahnya masih tertinggal); null bila tidak ada */
export const openIncident = (p: Party, mode: string): Incident | null => INCIDENTS.find((i) => i.modes.includes(mode) && interrupted(p, i.npc)) ?? null
/** jamaah itu berhenti: hanya saat ia sedang berjalan mengikuti Tour Leader dan Tour Leader sudah melewati `s0`; selain itu `Party` yang sama */
export function trigger(p: Party, i: Incident, leaderS: number): Party {
  if (leaderS < i.s0 || p.npcs[i.npc]?.state !== 'FOLLOWING_LEADER') return p
  return npcEvent(p, i.npc, i.kind === 'terpisah' ? 'lost' : 'needHelp').party
}
/** jamaah itu kembali ke rombongan (diantar pemain atau dijemput Tour Leader) */
export function resolve(p: Party, i: Incident): Party {
  return interrupted(p, i.npc) ? npcEvent(p, i.npc, i.kind === 'terpisah' ? 'regrouped' : 'helped').party : p
}
/** keterangan HUD selama kejadian berlangsung; `arrived` = rombongan sudah berhenti di titik kumpul dan menghitung kehadiran */
export function incidentNote(p: Party, i: Incident): string {
  const waiting = !!p.group.meeting && attendance(p).missing.includes(i.npc) && attendance(p).present.length > 0
  return waiting ? `Belum hadir di ${p.group.meeting!.name}: ${short(i.npc)} · datangi dan antar ke rombongan` : `${short(i.npc)} ${i.what}`
}
/** kartu setelah kejadian selesai */
export function resolvedCard(i: Incident, byPlayer: boolean): { title: string; body: string } {
  const n = short(i.npc)
  return byPlayer
    ? { title: 'Rombongan lengkap kembali', body: `${n} kembali ke rombongan bersama Anda. Tour Leader menghitung ulang sebelum boarding. Bila Anda sendiri yang terpisah: berhenti, jangan mencari sendiri, dan kembali ke titik kumpul terakhir.` }
    : { title: 'Tour Leader menjemput', body: `Tour Leader menjemput ${n} dan rombongan lengkap kembali. Lain kali Anda bisa mendatangi dan mengantarnya sendiri.` }
}

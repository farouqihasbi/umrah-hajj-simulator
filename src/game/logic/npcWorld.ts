import { H1 } from '../data/hari1'
import { HOTELS } from '../data/hotels'
import { NPC_BY_ID, TRAVEL_GROUP } from '../data/npc'
import { LEADER, pointAt } from './follow'
import { MEET, ROSTER, STOPS, type Party } from './group'
import type { Pt } from './mission'
import { BEHAVIOR_LABEL } from './npcBehavior'

/**
 * NPC penting di dunia (V12 fase E): di mana tiap anggota rombongan berdiri atau berjalan. Fungsi murni, tanpa mesin 3D.
 *
 * - Yang digambar hanya NPC yang kawasannya (`NpcState.region`) sama dengan zona yang sedang tampil. NPC di dalam bus atau di
 *   kamar tidak digambar. Di Madinah rombongan baru terlihat di lobi setelah check-in (bab "Tiba di Madinah" belum).
 * - Berdiri: Tour Leader di titik kumpul menghadap rombongan, mutawwif di sampingnya, jamaah berbaris menghadap Tour Leader,
 *   jamaah berkursi roda di baris belakang dengan pendampingnya tepat di belakang kursi.
 * - Berjalan: dua lajur di belakang Tour Leader, kursi roda dan pendorongnya paling belakang.
 * - Letak titik kumpul adalah PENEMPATAN SIMULASI. State NPC belum digerakkan permainan di tengah bab (fase F–G).
 */
export interface Spot { zone: string; at: Pt; /** arah dari Tour Leader ke rombongan (vektor satuan) */ toGroup: Pt }
export const SPOTS = {
  /** lobi hotel Madinah: titik Tour Leader di misi rombongan, rombongan di sisi baratnya */
  lobi: { zone: HOTELS.madinah.lobby, at: H1.tl, toGroup: [-1, 0] },
  /** pelataran di depan pintu hotel Tower Zamzam, di timur jalur pemain ke pintu */
  zamzam: { zone: 'makkah', at: [-131, 303], toGroup: [1, 0] },
  /** pelataran barat di luar Gerbang Umrah, di selatan titik mulai bab "Mengenal Masjidil Haram" */
  pelataran: { zone: 'makkah', at: [-184, -27], toGroup: [-1, 0] },
  /** lobi hotel Tower Zamzam: di tengah lobi, di barat jalur pemain dari pintu ke resepsionis (V12 fase H) */
  zlobi: { zone: HOTELS.zamzam.lobby, at: [-2, 0.5], toGroup: [-1, 0] },
} satisfies Record<string, Spot>

/** titik kumpul rombongan di zona ini menurut keadaan rombongan; null bila rombongan tidak berkumpul di zona ini */
export function spotFor(p: Party, zone: string): Spot | null {
  if (zone === SPOTS.lobi.zone) return SPOTS.lobi
  if (zone === SPOTS.zlobi.zone) return SPOTS.zlobi
  if (zone !== 'makkah') return null
  return p.group.meeting?.name === MEET.zamzam ? SPOTS.zamzam : SPOTS.pelataran
}
/** NPC rombongan yang berada di zona ini dan tampil di dunia */
export function visibleIds(p: Party, zone: string): string[] {
  const lobby = HOTELS.madinah.lobby
  // di kota Madinah rombongan terlihat di lobi setelah check-in, atau saat sedang berkumpul di lobi untuk check-in (bab kedatangan)
  const gathering = p.group.meeting?.name === STOPS.lobi.name
  return ROSTER.filter((id) => { const n = p.npcs[id]; return !!n && n.region === zone && (zone !== lobby || n.checkedIn === lobby || (gathering && n.state === 'WAITING_FOR_GROUP')) })
}

export interface Placed {
  id: string; x: number; z: number; ry: number
  /** duduk di kursi roda */
  chair?: boolean
  /** mendorong kursi roda NPC ini (berdiri tepat di belakangnya) */
  pushes?: string
}
export const STAND = { first: 2.4, row: 1.3, col: 1.2, perRow: 4, pusher: 0.75, mutawwif: 1.5 } as const
const chairUser = (id: string) => NPC_BY_ID[id]?.mobility === 'kursiRoda'

/** pasangan kursi roda di antara `ids`: yang duduk dan pendorongnya (bila ikut hadir) */
export function chairPair(ids: string[]): { rider: string; pusher: string | null } | null {
  const rider = ids.find(chairUser)
  if (!rider) return null
  const c = NPC_BY_ID[rider].companionId
  return { rider, pusher: c && ids.includes(c) ? c : null }
}
/** jamaah yang berjalan kaki sendiri (bukan petugas, bukan pasangan kursi roda), urut id */
export function walkersOf(ids: string[]): string[] {
  const pair = chairPair(ids)
  return ids.filter((id) => TRAVEL_GROUP.members.includes(id) && id !== pair?.rider && id !== pair?.pusher)
}

/** rombongan yang berdiri di titik kumpul zona ini */
export function standing(p: Party, zone: string): Placed[] {
  const ids = visibleIds(p, zone), s = spotFor(p, zone)
  if (!s || !ids.length) return []
  const [fx, fz] = s.toGroup, px = -fz, pz = fx
  const toGroup = Math.atan2(fx, fz), toLeader = Math.atan2(-fx, -fz)
  const at = (along: number, side: number): [number, number] => [s.at[0] + fx * along + px * side, s.at[1] + fz * along + pz * side]
  const out: Placed[] = []
  if (ids.includes(TRAVEL_GROUP.tourLeaderId)) out.push({ id: TRAVEL_GROUP.tourLeaderId, x: s.at[0], z: s.at[1], ry: toGroup })
  if (ids.includes(TRAVEL_GROUP.mutawwifId)) { const [x, z] = at(0, STAND.mutawwif); out.push({ id: TRAVEL_GROUP.mutawwifId, x, z, ry: toGroup }) }
  // tempat berdiri tetap per orang (menurut daftar rombongan lengkap), supaya yang lain tidak bergeser saat sebagian pergi ke kamar
  const slots = walkersOf(ROSTER)
  walkersOf(ids).forEach((id) => {
    const k = slots.indexOf(id)
    const [x, z] = at(STAND.first + Math.floor(k / STAND.perRow) * STAND.row, ((k % STAND.perRow) - (STAND.perRow - 1) / 2) * STAND.col)
    out.push({ id, x, z, ry: toLeader })
  })
  const pair = chairPair(ids)
  if (pair) {
    const back = STAND.first + Math.ceil(slots.length / STAND.perRow) * STAND.row
    const [x, z] = at(back, 0)
    out.push({ id: pair.rider, x, z, ry: toLeader, chair: true })
    if (pair.pusher) { const [bx, bz] = at(back + STAND.pusher, 0); out.push({ id: pair.pusher, x: bx, z: bz, ry: toLeader, pushes: pair.rider }) }
  }
  return out
}

export const MARCH = { row: 1.5, side: 0.8, chairGap: 0.6, fan: 0.55, smooth: 4 } as const
/**
 * Titik pada lintasan sejauh `d` meter dari awal, digeser `off` meter ke samping. Arah samping dihitung dari arah lintasan yang
 * dihaluskan (`smooth` meter ke depan dan ke belakang), supaya di tikungan tajam orang di lajur dalam tidak saling bertumpuk.
 */
function lane(path: Pt[], d: number, off: number): { x: number; z: number; heading: number } {
  const p = pointAt(path, d), a = pointAt(path, Math.max(0, d - MARCH.smooth)), b = pointAt(path, d + MARCH.smooth)
  const dx = b.x - a.x, dz = b.z - a.z, heading = Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, dz) : p.heading
  return { x: p.x + Math.cos(heading) * off, z: p.z - Math.sin(heading) * off, heading }
}
/**
 * Posisi di belakang pemimpin yang sudah menempuh `s` meter: `back` meter di belakangnya, bergeser `side` meter ke samping.
 * Selama lintasan di belakang pemimpin belum cukup panjang (rombongan masih di titik awal), kekurangannya diganti dengan
 * bergeser ke samping, supaya tidak ada dua orang yang bertumpuk di titik awal.
 */
export function slotPose(path: Pt[], s: number, back: number, side: number): { x: number; z: number; heading: number } {
  const lack = Math.max(0, back - s)
  return lane(path, Math.max(0, s - back), side + (side < 0 ? -1 : 1) * lack * MARCH.fan)
}
/** jamaah berjalan ke-`k` (0 = terdepan): dua lajur di belakang Tour Leader */
export const marchSlot = (path: Pt[], s: number, k: number) => slotPose(path, s, LEADER.gap + Math.floor(k / 2) * MARCH.row, (k % 2 ? 1 : -1) * MARCH.side)
/**
 * Kursi roda di belakang baris terakhir dari `walkers` jamaah berjalan, di tengah; pendorongnya `STAND.pusher` meter di belakang kursi.
 * Di titik awal ia bergeser ke samping lebih jauh daripada baris terakhir, supaya tidak bertumpuk dengan jamaah di lajur itu.
 */
export function marchChair(path: Pt[], s: number, walkers: number): { x: number; z: number; heading: number } {
  const back = LEADER.gap + Math.ceil(walkers / 2) * MARCH.row + MARCH.chairGap, lack = Math.max(0, back - s)
  return lane(path, Math.max(0, s - back), lack * MARCH.fan + Math.min(lack, 1) * MARCH.side)
}

/** keterangan singkat seorang NPC untuk HUD: sapaan dan kegiatannya sekarang */
export function npcTag(p: Party, id: string): string {
  const prof = NPC_BY_ID[id], n = p.npcs[id]
  if (!prof) return ''
  return n ? `${prof.short} · ${BEHAVIOR_LABEL[n.state]}` : prof.short
}
/** NPC terdekat dari pemain dalam jarak `r` meter; null bila tidak ada */
export function nearestNpc(list: Placed[], x: number, z: number, r = 3): string | null {
  let best: string | null = null, bd = r
  for (const n of list) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n.id } }
  return best
}

import { ESC_BLOCKS, INNER_ESC } from '../config/haramEscalators'
import { findPath, nearestNode, type NavGraph } from '../logic/navgraph'
import type { Pt } from '../logic/mission'
import { HARAM_NAV_OPEN } from './haramAccess'
import { FACILITIES, type Facility, type FacilityCard } from './haramFacilities'

/**
 * Isi papan arah: tujuan, kata arah (lurus, kiri, kanan, balik arah) dan jarak jalan kaki, dihitung dari graf navigasi permainan,
 * jadi papan selalu cocok dengan rute yang ditunjukkan peta. Kata arah dihitung terhadap arah berjalan pembaca (`heading`).
 */
export type Turn = 'lurus' | 'kiri' | 'kanan' | 'balik arah'
export interface BoardRow { label: string; to: string; turn: Turn; dist: number }
const ZAMZAM_NODES = FACILITIES.filter((f) => f.kind === 'zamzam').map((f) => f.node)
const SHOE_NODES = FACILITIES.filter((f) => f.kind === 'shoes').map((f) => f.node)
/** kaki eskalator: dua kelompok eskalator dalam Gerbang Raja Fahd dan pintu masuk dua bangunan eskalator */
const ESC_NODES = [...INNER_ESC.map((g) => `esd_${g.id}_depan`), ...ESC_BLOCKS.map((k) => `esk_${k.id}_depan`)]
/** tujuan di papan: nama, lalu satu simpul atau beberapa simpul sejenis (dipilih yang rutenya terpendek) */
const TARGETS: [string, string[]][] = [['Mataf', ['mataf_w', 'mataf_s', 'mataf_nw']], ["Mas'a (Safa)", ['safa']], ['Air Zamzam', ZAMZAM_NODES], ['Rak sandal', SHOE_NODES], ['Lift', ['lift_0', 'lift_fahd_0']], ['Eskalator', ESC_NODES]]

/** panjang rute dan titik 25 m di depan sepanjang rute (atau ujung rute bila lebih pendek), dari `from` lewat simpul-simpul `ids` */
function along(g: NavGraph, from: Pt, ids: string[]): { dist: number; ahead: Pt } {
  const pts = [from, ...ids.map((id) => g.nodes.find((n) => n.id === id)!.pos)]
  // simpul terdekat bisa berada di belakang arah rute; papan berdiri di lorong bebas tiang, jadi pembaca langsung menuju simpul kedua
  if (pts.length > 2 && (pts[1][0] - pts[0][0]) * (pts[2][0] - pts[1][0]) + (pts[1][1] - pts[0][1]) * (pts[2][1] - pts[1][1]) < 0) pts.splice(1, 1)
  let dist = 0, ahead: Pt | null = null
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (!ahead && dist + seg >= 25) { const t = (25 - dist) / (seg || 1); ahead = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t] }
    dist += seg
  }
  return { dist, ahead: ahead ?? pts[pts.length - 1] }
}
/** kata arah dari `from` ke `to` untuk orang yang berjalan searah `heading` (+X timur, +Z selatan) */
export function turnWord(heading: Pt, from: Pt, to: Pt): Turn {
  const vx = to[0] - from[0], vz = to[1] - from[1]
  const a = Math.atan2(heading[0] * vz - heading[1] * vx, heading[0] * vx + heading[1] * vz)
  return Math.abs(a) < 0.61 ? 'lurus' : Math.abs(a) > 2.53 ? 'balik arah' : a < 0 ? 'kiri' : 'kanan'
}
export function boardRows(f: Facility, g: NavGraph = HARAM_NAV_OPEN): BoardRow[] {
  const start = nearestNode(g, f.stand[0], f.stand[1], 0), heading = f.heading ?? [1, 0]
  if (!start) return []
  const rows: BoardRow[] = []
  for (const [label, nodes] of TARGETS) {
    let best: BoardRow | null = null
    for (const to of nodes) {
      const path = findPath(g, start.id, to)
      if (!path) continue
      const r = along(g, f.stand, path)
      if (!best || r.dist < best.dist) best = { label, to, turn: turnWord(heading, f.stand, r.ahead), dist: r.dist }
    }
    if (best) rows.push(best)
  }
  return rows
}
const round10 = (d: number) => Math.max(10, Math.round(d / 10) * 10)
const ORDER: Turn[] = ['lurus', 'kiri', 'kanan', 'balik arah']
/** baris teks di papan: tujuan dikelompokkan per arah, mis. "LURUS: MATAF · LIFT" */
export function boardLines(f: Facility, g: NavGraph = HARAM_NAV_OPEN): string[] {
  const rows = boardRows(f, g)
  return ORDER.map((t) => ({ t, labels: rows.filter((r) => r.turn === t).map((r) => r.label) })).filter((x) => x.labels.length).map((x) => `${x.t.toUpperCase()}: ${x.labels.join(' · ').toUpperCase()}`)
}
export function boardCard(f: Facility, g: NavGraph = HARAM_NAV_OPEN): FacilityCard {
  const rows = boardRows(f, g)
  return {
    title: f.name,
    body: `${rows.map((r) => `${r.label}: ${r.turn}, sekitar ${round10(r.dist)} m`).join('\n')}\nArah dihitung untuk orang yang berjalan masuk dari gerbang menuju Mataf. Jarak dan letak mengikuti model permainan, bukan denah resmi.`,
    go: rows.map((r) => ({ to: r.to, label: `Tunjukkan jalan: ${r.label}` })),
  }
}

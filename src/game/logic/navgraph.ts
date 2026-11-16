import type { Pt } from './mission'

/** jenis sambungan: jalan kaki, eskalator (searah), lift (dua arah, ramah kursi roda), tangga, atau ramp (bidang landai, tanpa anak tangga) */
export type EdgeKind = 'walk' | 'escalator' | 'lift' | 'stairs' | 'ramp'
export interface NavNode { id: string; pos: Pt; floor: number }
export interface NavEdge { a: string; b: string; kind: EdgeKind; /** hanya bisa dilalui dari a ke b */ oneWay?: boolean; /** ditutup sementara (pengalihan rute) */ closed?: boolean }
export interface NavOptions { /** rute aksesibilitas: tanpa eskalator dan tangga; lift jalur utama, ramp hanya alternatif bila lift tidak bisa dipakai */ accessible?: boolean }
export interface NavGraph { nodes: NavNode[]; edges: NavEdge[] }

/** biaya pindah lantai (meter setara) supaya rute tidak naik-turun tanpa perlu */
const VERTICAL_COST: Record<EdgeKind, number> = { walk: 0, escalator: 12, lift: 20, stairs: 16, ramp: 6 }
/**
 * Rute aksesibilitas (kursi roda): lift adalah jalur utama. Ramp di permainan ini 1:7, lebih curam daripada ramp kursi roda
 * yang lazim, jadi ia hanya alternatif: diberi biaya sangat besar sehingga baru dipakai bila tidak ada rute lewat lift.
 */
export const RAMP_ACCESS_PENALTY = 5000
const dist = (a: NavNode, b: NavNode) => Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])

function neighbours(g: NavGraph, id: string, o: NavOptions): { to: string; kind: EdgeKind }[] {
  const out: { to: string; kind: EdgeKind }[] = []
  for (const e of g.edges) {
    if (e.closed || (o.accessible && (e.kind === 'escalator' || e.kind === 'stairs'))) continue
    if (e.a === id) out.push({ to: e.b, kind: e.kind })
    else if (e.b === id && !e.oneWay) out.push({ to: e.a, kind: e.kind })
  }
  return out
}

/**
 * A*: rute terpendek dari simpul `from` ke `to`. Pindah lantai hanya lewat sambungan eskalator, lift, tangga atau ramp.
 * Mengembalikan daftar id simpul (termasuk awal dan akhir), atau null bila tidak ada rute yang sah.
 */
export function findPath(g: NavGraph, from: string, to: string, o: NavOptions = {}): string[] | null {
  const byId = new Map(g.nodes.map((n) => [n.id, n]))
  const goal = byId.get(to), start = byId.get(from)
  if (!goal || !start) return null
  // heuristik: jarak lurus di denah; tetap tidak melebihi biaya sebenarnya karena pindah lantai hanya menambah biaya
  const h = (n: NavNode) => dist(n, goal)
  const open = new Set([from]), came = new Map<string, string>(), gs = new Map([[from, 0]]), fs = new Map([[from, h(start)]])
  while (open.size) {
    let cur = '', best = Infinity
    for (const id of open) { const f = fs.get(id) ?? Infinity; if (f < best) { best = f; cur = id } }
    if (cur === to) { const path = [cur]; while (came.has(cur)) { cur = came.get(cur)!; path.unshift(cur) } return path }
    open.delete(cur)
    const cn = byId.get(cur)!
    for (const { to: nb, kind } of neighbours(g, cur, o)) {
      const nn = byId.get(nb)
      if (!nn) continue
      const t = (gs.get(cur) ?? Infinity) + dist(cn, nn) + VERTICAL_COST[kind] + (o.accessible && kind === 'ramp' ? RAMP_ACCESS_PENALTY : 0)
      if (t < (gs.get(nb) ?? Infinity)) { came.set(nb, cur); gs.set(nb, t); fs.set(nb, t + h(nn)); open.add(nb) }
    }
  }
  return null
}

/** simpul terdekat di lantai tertentu */
export function nearestNode(g: NavGraph, x: number, z: number, floor: number): NavNode | null {
  let best: NavNode | null = null, bd = Infinity
  for (const n of g.nodes) { if (n.floor !== floor) continue; const d = Math.hypot(n.pos[0] - x, n.pos[1] - z); if (d < bd) { bd = d; best = n } }
  return best
}

export interface Guidance {
  /** simpul berikutnya yang dituju */
  next: NavNode
  /** jenis sambungan menuju simpul berikutnya */
  via: EdgeKind
  /** sisa jarak jalan kaki sampai tujuan (meter, perkiraan di denah) */
  remaining: number
  path: string[]
}
export const REACH_R = 3.2
/**
 * Petunjuk dari posisi pemain: cari rute dari simpul terdekat di lantai pemain, lewati simpul yang sudah dicapai,
 * dan kembalikan simpul berikutnya. `arrived` bila pemain sudah di tujuan (lantai sama, dalam jangkauan).
 */
export function guide(g: NavGraph, x: number, z: number, floor: number, to: string, o: NavOptions = {}): { arrived: true } | { arrived: false; guidance: Guidance } | null {
  const byId = new Map(g.nodes.map((n) => [n.id, n]))
  const goal = byId.get(to), start = nearestNode(g, x, z, floor)
  if (!goal || !start) return null
  if (goal.floor === floor && Math.hypot(goal.pos[0] - x, goal.pos[1] - z) < REACH_R + 1) return { arrived: true }
  const path = findPath(g, start.id, to, o)
  if (!path) return null
  // simpul awal yang sudah dicapai dilewati; eskalator dan lift dimulai dari simpul awalnya
  let i = 0
  if (path.length > 1 && Math.hypot(start.pos[0] - x, start.pos[1] - z) < REACH_R) i = 1
  const next = byId.get(path[i])!
  const prev = i > 0 ? path[i - 1] : null
  const edge = prev ? g.edges.find((e) => (e.a === prev && e.b === next.id) || (e.b === prev && e.a === next.id && !e.oneWay)) : null
  let remaining = Math.hypot(next.pos[0] - x, next.pos[1] - z)
  for (let k = i; k < path.length - 1; k++) remaining += dist(byId.get(path[k])!, byId.get(path[k + 1])!)
  return { arrived: false, guidance: { next, via: edge?.kind ?? 'walk', remaining, path: path.slice(i) } }
}

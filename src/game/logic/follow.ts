import type { Pt } from './mission'

/** panjang lintasan (meter) */
export function pathLength(path: Pt[]): number {
  let L = 0
  for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
  return L
}
/** titik dan arah hadap pada jarak `s` meter dari awal lintasan; di luar rentang dijepit ke ujung */
export function pointAt(path: Pt[], s: number): { x: number; z: number; heading: number } {
  let left = Math.max(0, s), hx = 0, hz = 1
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], d = Math.hypot(bx - ax, bz - az)
    if (d < 1e-6) continue
    hx = (bx - ax) / d; hz = (bz - az) / d
    if (left <= d) return { x: ax + hx * left, z: az + hz * left, heading: Math.atan2(hx, hz) }
    left -= d
  }
  const [ex, ez] = path[path.length - 1]
  return { x: ex, z: ez, heading: Math.atan2(hx, hz) }
}

export const LEADER = { speed: 3.0, waitDist: 11, gap: 2.1 } as const
/** jarak tempuh di sepanjang lintasan pada titik lintasan yang paling dekat dengan `pt` */
export function progressOf(path: Pt[], pt: Pt): number {
  let best = 0, bd = Infinity, acc = 0
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], dx = bx - ax, dz = bz - az, d2 = dx * dx + dz * dz, d = Math.sqrt(d2)
    if (d < 1e-6) continue
    const u = Math.max(0, Math.min(1, ((pt[0] - ax) * dx + (pt[1] - az) * dz) / d2))
    const dist = Math.hypot(ax + dx * u - pt[0], az + dz * u - pt[1])
    if (dist < bd) { bd = dist; best = acc + d * u }
    acc += d
  }
  return best
}
/**
 * Pemimpin rombongan maju di sepanjang lintasan selama pemain berada dalam jarak `waitDist` atau sudah berada lebih depan
 * di lintasan; bila pemain TERTINGGAL di belakang ia berhenti menunggu. Mengembalikan jarak tempuh baru dan apakah ia sedang berjalan.
 */
export function leadStep(path: Pt[], s: number, player: Pt, dt: number, speed: number = LEADER.speed): { s: number; moving: boolean } {
  const L = pathLength(path)
  if (s >= L) return { s: L, moving: false }
  const p = pointAt(path, s)
  if (Math.hypot(p.x - player[0], p.z - player[1]) > LEADER.waitDist && progressOf(path, player) <= s) return { s, moving: false }
  return { s: Math.min(L, s + speed * dt), moving: true }
}
/** posisi anggota rombongan ke-`i` di belakang pemimpin: berbaris dua-dua, bergeser ke samping supaya tidak bertumpuk */
export function followerAt(path: Pt[], s: number, i: number): { x: number; z: number; heading: number } {
  const p = pointAt(path, Math.max(0, s - LEADER.gap * (Math.floor(i / 2) + 1)))
  const side = (i % 2 ? 1 : -1) * (0.75 + 0.35 * Math.floor(i / 2))
  return { x: p.x + Math.cos(p.heading) * side, z: p.z - Math.sin(p.heading) * side, heading: p.heading }
}

// ---------- rombongan mengikuti pemain (peran Tour Leader) ----------
export const GROUP = { speed: 3.4, gap: 1.7, nearDist: 14, crumb: 0.8, maxCrumbs: 160 } as const
/** jejak langkah pemimpin: titik baru ditambahkan tiap ia berpindah sejauh `crumb`; jejak lama dibuang */
export function pushTrail(trail: Pt[], p: Pt): Pt[] {
  const last = trail[trail.length - 1]
  if (last && Math.hypot(last[0] - p[0], last[1] - p[1]) < GROUP.crumb) return trail
  const next = [...trail, p]
  return next.length > GROUP.maxCrumbs ? next.slice(next.length - GROUP.maxCrumbs) : next
}
/** titik pada jejak sejauh `back` meter di belakang ujungnya (posisi pemimpin sekarang); dijepit ke awal jejak */
export function trailPoint(trail: Pt[], back: number): Pt {
  if (!trail.length) return [0, 0]
  let left = Math.max(0, back)
  for (let i = trail.length - 1; i > 0; i--) {
    const [ax, az] = trail[i], [bx, bz] = trail[i - 1], d = Math.hypot(bx - ax, bz - az)
    if (left <= d) return d < 1e-6 ? [ax, az] : [ax + ((bx - ax) * left) / d, az + ((bz - az) * left) / d]
    left -= d
  }
  return trail[0]
}
/** langkah anggota menuju sasarannya, paling jauh `max` meter; mengembalikan posisi baru dan apakah ia bergerak */
export function stepToward(pos: Pt, target: Pt, max: number): { pos: Pt; moving: boolean } {
  const dx = target[0] - pos[0], dz = target[1] - pos[1], d = Math.hypot(dx, dz)
  if (d < 0.35) return { pos, moving: false }
  const k = Math.min(1, max / d)
  return { pos: [pos[0] + dx * k, pos[1] + dz * k], moving: true }
}
/** berapa anggota yang berada dalam jarak dekat dari pemimpin */
export const countNear = (members: Pt[], leader: Pt): number => members.filter((m) => Math.hypot(m[0] - leader[0], m[1] - leader[1]) <= GROUP.nearDist).length

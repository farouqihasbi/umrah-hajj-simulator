// Mesin misi umum (tanpa rendering): daftar langkah berurutan, tiap langkah punya zona dan rute.
// Bila pemain berada di zona lain, tujuannya adalah halte bus zona itu.
export type Pt = [number, number]
/** task = selesai saat syarat di luar mesin terpenuhi (mis. barang sudah dibeli) */
export type StepKind = 'reach' | 'interact' | 'wait' | 'task'
export interface Step {
  id: string
  zone: string
  kind: StepKind
  text: string
  /** titik-titik yang dilalui; titik terakhir adalah tujuan langkah */
  route: Pt[]
  /** rute ke halte bila langkah ini dimulai dari zona `city` */
  busRoute?: Pt[]
  /** rute lain ke halte (mis. dari lobi hotel); dipakai yang titik akhirnya adalah halte tempat pemain akan naik */
  busRoutes?: Pt[][]
  prompt?: string
  waitSec?: number
  radius?: number
  /** lantai tempat tujuan berada (0 = dasar, 1 = atas); kosong = lantai mana pun */
  level?: number
  card?: { title: string; body: string; dua?: string }
  /** teks, rute dan kartu pengganti bila karakter pemain perempuan (mis. langkah Baqi', area shalat wanita) */
  female?: { text?: string; route?: Pt[]; card?: { title: string; body: string; dua?: string } }
}
/** teks dan kartu sebuah langkah untuk karakter pemain: varian `female` dipakai bila ada dan pemainnya perempuan */
export const stepView = (st: Step, female: boolean): { text: string; card: Step['card'] } => ({ text: (female && st.female?.text) || st.text, card: (female && st.female?.card) || st.card })
/** langkah-langkah dengan rute untuk karakter pemain perempuan */
export const femaleSteps = (steps: Step[]): Step[] => steps.map((s) => (s.female?.route ? { ...s, route: s.female.route } : s))
export interface MissionState { index: number; wp: number; waited: number; zone: string; done: boolean }
export const newMission = (): MissionState => ({ index: 0, wp: 0, waited: 0, zone: '', done: false })

export const WAYPOINT_R = 3
export const NEAR_R = 3.5
/** titik rute yang lebih jauh di depan diambil bila jaraknya lebih dekat sebesar ini (mis. setelah naik bus) */
export const SKIP_GAIN = 60

export interface MissionTick {
  state: MissionState
  event: 'advanced' | 'done' | null
  goal: Pt | null
  dist: number
  /** pemain berada di titik tujuan */
  near: boolean
  /** tujuan saat ini adalah halte bus (zona pemain bukan zona langkah) */
  viaBus: boolean
  /** langkah yang baru saja selesai, bila ada */
  finished: Step | null
}

export function stepMission(
  prev: MissionState, steps: Step[], zone: string, x: number, z: number, dt: number, interacted: boolean, busStops: Record<string, Pt | null>,
  extra: { level?: number; taskDone?: boolean } = {},
): MissionTick {
  const idle = (s: MissionState): MissionTick => ({ state: s, event: null, goal: null, dist: -1, near: false, viaBus: false, finished: null })
  if (prev.done || prev.index >= steps.length) return idle(prev)
  let s = prev.zone === zone ? prev : { ...prev, zone, wp: 0, waited: 0 }
  const step = steps[s.index]
  const viaBus = step.zone !== zone
  let route: Pt[]
  if (viaBus) {
    const bus = busStops[zone]
    if (!bus) return idle(s)
    // rute khusus ke halte hanya dipakai bila berakhir di halte terdekat itu
    const br = [step.busRoute, ...(step.busRoutes ?? [])].find((r) => !!r && r[r.length - 1][0] === bus[0] && r[r.length - 1][1] === bus[1])
    route = br ?? [bus]
  } else route = step.route
  let wp = Math.min(s.wp, route.length - 1)
  let goal = route[wp], dist = Math.hypot(goal[0] - x, goal[1] - z)
  for (let j = route.length - 1; j > wp; j--) {
    const dj = Math.hypot(route[j][0] - x, route[j][1] - z)
    if (dj + SKIP_GAIN < dist) { wp = j; goal = route[j]; dist = dj; break }
  }
  while (wp < route.length - 1 && dist < WAYPOINT_R) { wp += 1; goal = route[wp]; dist = Math.hypot(goal[0] - x, goal[1] - z) }
  if (wp !== s.wp) s = { ...s, wp }
  const sameLevel = viaBus || step.level === undefined || step.level === (extra.level ?? 0)
  const near = sameLevel && wp === route.length - 1 && dist < (viaBus ? NEAR_R : step.radius ?? NEAR_R)
  const out: MissionTick = { state: s, event: null, goal, dist, near, viaBus, finished: null }
  if (step.kind === 'task') {
    if (viaBus || !extra.taskDone) return out
  } else if (viaBus || !near) return out

  let complete = false
  if (step.kind === 'reach') complete = true
  else if (step.kind === 'task') complete = true
  else if (step.kind === 'interact') complete = interacted
  else {
    const waited = s.waited + dt
    if (waited >= (step.waitSec ?? 3)) complete = true
    else out.state = { ...s, waited }
  }
  if (!complete) return out
  const index = s.index + 1
  const done = index >= steps.length
  return { ...out, state: { index, wp: 0, waited: 0, zone, done }, event: done ? 'done' : 'advanced', near: false, finished: step }
}

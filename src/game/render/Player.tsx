'use client'
import { spotNear, HARAM_SPOTS } from '../data/haramInfo'
import { FACILITY_TITLES, facilityNear } from '../data/haramFacilities'
import type { Ride } from '../config/mall'
import { levelAt } from '../config/fahd'
import { outOfBuildings } from '../config/abraj'
import { FLOOR_Y, floorAt, saiAimUpper } from '../config/masaaUpper'
import { MAKKAH_RIDES } from '../config/haramEscalators'
import { HARAM_NAV, NAV_PLACES, VIA_HINT } from '../data/haramNav'
import { INTERIOR } from '../data/interior'
import { LIFTS, callLift, inCabin, inDoorway, liftFloor, liftIndicator, liftRigs, liftStart, liftStep, liftTravel, liftY, nearestLift, type LiftId } from '../logic/haramLift'
import { HARAM_NAV_OPEN } from '../data/haramAccess'
import { JELAJAH_STEPS, JELAJAH_ZONE, isRitualStep, ritualStepDone } from '../data/jelajah'
import { stepMission } from '../logic/mission'
import { guide } from '../logic/navgraph'
import { applyBarrier, barrierPush, prayRig } from '../logic/prayBarrier'
import { autoSpeed, PACE, autoTawafVelocity, ritualPace } from '../logic/auto'
import { ritualOf, visualState } from '../logic/outfit'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { photoCam } from './photoCam'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { MAQAM_PRAY, MASAA, MASAA_ANGLE, MATAF, PLAYER, ROUTE_TO_SAFA, SPAWN, START_ANGLE, ZAMZAM_STAND, fromMasaa, toMasaa } from '../config/world'
import { saiGoal, saiSteer } from '../data/saiCrowd'
import { bollardAim } from '../data/haramInterior'
import { camRig, input, moveVector, playerPos } from '../input/input'
import type { SaiState } from '../logic/sai'
import { ritualTick, type RitualLive } from '../state/ritual'
import { useGame, type Phase } from '../state/store'
import { Character, type Act } from './Character'
import { useCamClip } from './camClip'
import { clothingState, playerLook } from './people/look'

/** titik di garis awal yang dituju pemain */
const START_R = 20
export const START_POINT: [number, number] = [Math.cos(START_ANGLE) * START_R, -Math.sin(START_ANGLE) * START_R]
/** mode uji: ?autopilot=1 membuat karakter berjalan sendiri (dipakai pengujian otomatis) */
export const AUTOPILOT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('autopilot')
const INTERACT_R = 3.2
/** alat uji `?autopilot=walk&spawn=x,z&to=x,z;x,z`: berjalan dengan kecepatan jalan biasa menyusuri titik-titik itu (memeriksa tangga dan ramp benar-benar bisa dipijak) */
const WALK_TO: [number, number][] | null = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('to') ? new URLSearchParams(window.location.search).get('to')!.split(';').map((p) => p.split(',').map(Number) as [number, number]) : null

type Pt = [number, number]
/** rute (daftar titik) untuk tiap tahap; titik terakhir adalah tujuan tahap itu */
function routeFor(phase: Phase, sai: SaiState): Pt[] | null {
  switch (phase) {
    case 'toStart': return [START_POINT]
    case 'maqam': return [MAQAM_PRAY]
    case 'zamzam': return [ZAMZAM_STAND]
    case 'toSafa': return ROUTE_TO_SAFA
    case 'sai': return [fromMasaa(...saiGoal(sai.heading))]
    default: return null
  }
}
/** titik rute pertama yang masih relevan bila pemain sudah berada di tengah jalan menuju Safa */
function safaRouteStart(x: number, z: number): number {
  if (toMasaa(x, z)[0] > MASAA.x0 - 2) return ROUTE_TO_SAFA.length - 1
  if (x > 54 && Math.abs(z) < 4) return x > 100 ? 5 : x > 86 ? 4 : x > 69 ? 3 : 2
  return 0
}

/** alat uji: ?minum=1 membuat pemain terus memainkan klip minum saat diam (untuk tangkapan layar) */
const FORCE_DRINK = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('minum')
/** alat uji: ?duduk=1 langsung duduk di bangku istirahat terdekat begitu permainan dimulai (untuk tangkapan layar) */
const FORCE_SIT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('duduk')
/**
 * alat uji: ?lift=a[,b] memanggil lift ke lantai a begitu permainan dimulai; bila b diisi, tombol lantai b ditekan begitu pemain
 * berdiri di dalam kabin yang pintunya terbuka. Dipakai bersama ?autopilot&spawn=…&to=… untuk uji naik turun tanpa tombol.
 */
const LIFT_TEST: number[] | null = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('lift') ? new URLSearchParams(window.location.search).get('lift')!.split(',').map(Number) : null

export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<THREE.Group>(null)
  const speed = useRef(0)
  const heading = useRef(Math.PI)
  // sync dimulai di atas ambang supaya HUD (jarak tujuan, titik informasi) terisi sejak frame pertama
  const timers = useRef({ sync: 1 })
  const snap = useRef(true)
  // eskalator yang sedang dinaiki, dan hitungan tombol interaksi terakhir (untuk lift)
  const ride = useRef<{ r: Ride; t: number } | null>(null)
  const lastTap = useRef(useGame.getState().tap), walkIdx = useRef(0)
  // isyarat tangan saat istilam: sisa detik, dipicu tombol Istilam di HUD
  const gesture = useRef(0), lastGesture = useRef(useGame.getState().gestureN)
  // klip minum: dimainkan sekali (±3,2 detik) tiap hitungan minum bertambah, dan dibatalkan bila pemain berjalan
  const act = useRef<Act | null>(null), drinkLeft = useRef(0), lastDrink = useRef(useGame.getState().drinkN)
  // duduk di bangku istirahat: sejak hitungan duduk bertambah sampai pemain berjalan lagi
  const sitting = useRef(false), lastSit = useRef(useGame.getState().sitN), prayWarned = useRef(0)
  const barefoot = useGame((s) => !!s.shoes)
  const startY = useMemo(() => useGame.getState().savedY, [])
  // kabin lift mulai di lantai tempat pemain mulai, supaya simpanan yang berakhir di dalam kabin lantai atas tidak terkurung
  /** lift yang sedang membawa pemain */
  const liftRide = useRef<LiftId | null>(null)
  useMemo(() => { for (const l of LIFTS) liftRigs[l.id].s = liftStart(liftFloor(l, startY)); if (LIFT_TEST) callLift(LIFT_TEST[0], nearestLift(...(useGame.getState().savedPos ?? SPAWN)).id) }, [startY])
  const nav = useRef<{ phase: Phase | null; wp: number }>({ phase: null, wp: 0 })
  // hitungan ibadah yang hidup tiap frame; disalin ke store 4x per detik atau saat ada kejadian
  const live = useRef<RitualLive>({ tawaf: useGame.getState().tawaf, sai: useGame.getState().sai, atMarwah: false })
  const { camera } = useThree()
  const camClip = useCamClip()
  const tmp = useMemo(() => ({ target: new THREE.Vector3(), look: new THREE.Vector3() }), [])
  const run = useMemo(() => useGame.getState().runId, [])
  const start = useMemo<Pt>(() => outOfBuildings(useGame.getState().savedPos ?? SPAWN), [])
  const cam = useGame((s) => s.cam)
  const female = useGame((s) => s.gender === 'wanita')
  const wear = useGame((s) => s.wear), bodyH = useGame((s) => s.bodyH)
  const cloth = useGame((s) => visualState(s.gender === 'wanita', ritualOf(s.mode, s.phase, s.ihram), s.prepIhram, clothingState(s.mode, s.phase)))
  const tawaf = useGame((s) => s.phase === 'tawaf')
  const avatar = useGame((s) => s.avatar)
  const look = useMemo(() => playerLook(female, cloth, wear, bodyH, avatar), [female, cloth, wear, bodyH, avatar])

  useEffect(() => {
    // arahkan kamera awal ke Ka'bah
    // di dalam Mas'a: pandang sepanjang lintasan ke arah Safa
    camRig.yaw = Math.abs(toMasaa(...start)[0]) < MASAA.x1 && start[1] < 100 ? Math.PI + MASAA_ANGLE : Math.atan2(start[0], start[1])
    // alat uji: ?dist=meter dan ?yaw=derajat mengatur kamera awal
    const q = new URLSearchParams(window.location.search)
    if (q.get('dist')) camRig.dist = Number(q.get('dist'))
    if (q.get('yaw')) camRig.yaw = (Number(q.get('yaw')) * Math.PI) / 180
    if (q.get('pitch')) camRig.pitch = Number(q.get('pitch'))
    playerPos.x = start[0]; playerPos.z = start[1]
  }, [start])

  useFrame((_, rawDt) => {
    const b = body.current
    if (!b) return
    const dt = Math.min(rawDt, 0.05)
    const g = useGame.getState()
    // permainan baru sudah dimulai: komponen lama tidak menulis lagi ke store
    if (g.runId !== run) return
    const pos = b.translation()
    const playing = g.screen === 'playing' && !g.bookOpen && !g.navOpen && !g.mistake && !g.guideOpen && !g.reportOpen && !g.stepsOpen
    // Mode Latihan dan jelajah bebas: tawaf dan sa'i dimulai dan diakhiri oleh pemain sendiri lewat tombol
    const manual = g.mode === 'free' || (g.run.learn === 'latihan' && (g.mode === 'umrah' || g.mode === 'sai'))
    playerPos.x = pos.x; playerPos.z = pos.z; playerPos.y = pos.y
    const level = levelAt(pos.y), floor = floorAt(pos.x, pos.z, pos.y), ritual = g.phase === 'tawaf' || g.phase === 'sai'

    // ---------- tujuan saat ini ----------
    const n = nav.current
    if (n.phase !== g.phase) {
      // hitungan yang dimulai lewat tombol (Latihan, jelajah) dibaca dari store; kartu tahap sebelumnya ditutup supaya doa tampil
      if (n.phase !== null && (g.phase === 'tawaf' || g.phase === 'sai')) { live.current = { tawaf: g.tawaf, sai: g.sai, atMarwah: false }; if (g.card) g.set({ card: null }) }
      n.phase = g.phase; n.wp = g.phase === 'toSafa' ? safaRouteStart(pos.x, pos.z) : 0
    }
    const route = routeFor(g.phase, live.current.sai)
    let goal: Pt | null = route ? route[Math.min(n.wp, route.length - 1)] : null
    let gd = goal ? Math.hypot(goal[0] - pos.x, goal[1] - pos.z) : -1
    if (goal && route && n.wp < route.length - 1 && gd < 3) {
      n.wp += 1; goal = route[n.wp]; gd = Math.hypot(goal[0] - pos.x, goal[1] - pos.z)
    }

    const tapped = g.tap !== lastTap.current
    lastTap.current = g.tap
    // ---------- misi jelajah: langkah jalan kaki memakai mesin misi umum; tawaf, sa'i dan tahallul memakai tahap ibadah di bawah ----------
    let stepNear = false
    if (g.mode === 'jelajah' && !g.mission.done) {
      const step = JELAJAH_STEPS[g.mission.index]
      if (step?.id === 'tawaf' && g.phase === 'explore') g.set({ phase: 'toStart' })
      const taskDone = !!step && isRitualStep(step.id) && ritualStepDone(step.id, { phase: g.phase, tawafDone: g.tawaf.done, saiDone: g.sai.done })
      if (playing && step) {
        const tk = stepMission(g.mission, JELAJAH_STEPS, JELAJAH_ZONE, pos.x, pos.z, dt, tapped && g.near, {}, { taskDone })
        // tiap langkah yang selesai langsung dicatat (checkpoint); simpanan lokal menyimpannya bersama posisi pemain
        if (tk.state !== g.mission) useGame.setState({ mission: tk.state, ...(tk.finished?.card ? { card: tk.finished.card } : {}), ...(tk.finished ? { near: false } : {}) })
        if (tk.event === 'done') g.missionDone()
        else if (g.phase === 'explore' && tk.goal && !isRitualStep(step.id)) { goal = tk.goal; gd = tk.dist; stepNear = tk.near && step.kind === 'interact' }
      }
    }

    // navigasi dari peta Masjidil Haram: selama aktif, tiang cahaya menunjuk simpul rute berikutnya (tidak selama tawaf dan sa'i)
    if (g.hnav && !ritual) {
      const r = guide(HARAM_NAV_OPEN, pos.x, pos.z, floor, g.hnav.to, { accessible: g.navAccess })
      const place = NAV_PLACES.find((p) => p.id === g.hnav!.to)?.name ?? 'tujuan'
      if (!r) useGame.setState({ hnav: null, navHint: '', card: { title: 'Tidak ada rute', body: `Belum ada jalur yang bisa dilalui ke ${place} dari sini dengan pengaturan rute sekarang.` } })
      else if (r.arrived) useGame.setState({ hnav: null, navHint: '', card: { title: 'Tiba di tujuan', body: place } })
      else if (!AUTOPILOT) {
        goal = r.guidance.next.pos; gd = r.guidance.remaining
        const hint = `${place}${r.guidance.via === 'walk' ? '' : ` · ${FLOOR_Y[r.guidance.next.floor] > FLOOR_Y[floor] ? 'naik' : 'turun'} ${VIA_HINT[r.guidance.via]}`}`
        if (g.navHint !== hint) useGame.setState({ navHint: hint })
      }
    }

    // ---------- eskalator dan lift (lantai dasar ⇄ lantai atas ⇄ atap) ----------
    if (playing && !ride.current && !ritual) {
      const r = MAKKAH_RIDES.find((q) => q.level === level && pos.x > q.on[0] && pos.x < q.on[1] && pos.z > q.on[2] && pos.z < q.on[3])
      if (r) ride.current = { r, t: 0 }
    }
    // lift: tombol interaksi di depan pintu memanggil kabin; di dalam kabin memilih lantai lain. Selama kabin bergerak pemain ikut terbawa.
    const lift = nearestLift(pos.x, pos.z), rig = liftRigs[lift.id]
    // yang sudah terbawa kabin tetap dianggap di dalamnya, walau tertinggal tingginya karena bingkai lambat
    const riding = liftRide.current === lift.id
    const inLift = !ritual && inCabin(pos.x, pos.z, lift) && (riding || Math.abs(pos.y - liftY(rig.s, lift.ys)) < 1.2)
    const here = liftFloor(lift, pos.y), atLift = !ritual && !inLift && Math.abs(lift.ys[here] - pos.y) < 2 && Math.hypot(lift.stand[0] - pos.x, lift.stand[1] - pos.z) < 3.5
    if (playing) {
      if (tapped && inLift) callLift((rig.s.floor + 1) % lift.ys.length, lift.id)
      else if (LIFT_TEST && LIFT_TEST.length > 1 && inLift && rig.s.phase === 'open' && rig.s.floor !== LIFT_TEST[1]) callLift(LIFT_TEST[1], lift.id)
      else if (tapped && atLift && !ride.current) callLift(here, lift.id)
      // semua kabin maju tiap frame; hanya lift terdekat yang bisa berisi atau terhalang pemain
      for (const l of LIFTS) { const r = liftRigs[l.id], mine = l === lift; r.s = liftStep(r.s, dt, { inside: mine && inLift, blocking: mine && inDoorway(pos.x, pos.z, l) && Math.abs(pos.y - l.ys[r.s.floor]) < 1.2 }, liftTravel(l, r.s.floor, r.s.target)) }
    }
    const carried = inLift && rig.s.phase === 'moving'
    if (playing) liftRide.current = carried ? lift.id : null
    // bingkai pertama setelah tiba ikut diangkat, supaya kaki tepat di lantai tujuan sebelum pijakan poros muncul lagi
    if (playing && (carried || (riding && inLift))) {
      b.setTranslation({ x: pos.x, y: liftY(rig.s, lift.ys) + 0.05, z: pos.z }, true)
      b.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    // ---------- gerak ----------
    let vx = 0, vz = 0
    if (playing && ride.current) {
      const rd = ride.current, f = rd.r.from, o = rd.r.to
      rd.t = Math.min(1, rd.t + dt / rd.r.seconds)
      b.setTranslation({ x: f[0] + (o[0] - f[0]) * rd.t, y: f[1] + (o[1] - f[1]) * rd.t, z: f[2] + (o[2] - f[2]) * rd.t }, true)
      heading.current = Math.atan2(o[0] - f[0], o[2] - f[2])
      if (rd.t >= 1) ride.current = null
    } else if (playing && carried) {
      // diam di dalam kabin selama lift bergerak
    } else if (playing) {
      // sa'i: langkah otomatis mengikuti lajur yang searah (timur ke Marwah, barat ke Safa) dan menyeberang hanya di ujung lintasan
      let aim = goal, ad = gd
      if (g.phase === 'sai' && goal) { const s = saiSteer(live.current.sai.heading, ...toMasaa(pos.x, pos.z)); aim = fromMasaa(s[0], floor === 2 ? saiAimUpper(s[1]) : s[1]); ad = Math.hypot(aim[0] - pos.x, aim[1] - pos.z) || 1 }
      else if (goal) {
        // di luar sa'i: jalan yang memotong deret tonggak jalur kursi roda dibelokkan lewat celahnya
        const l = toMasaa(pos.x, pos.z), lg = toMasaa(goal[0], goal[1]), b = bollardAim(l[0], l[1], lg[0], lg[1])
        if (b[0] !== lg[0] || b[1] !== lg[1]) { aim = fromMasaa(b[0], b[1]); ad = Math.hypot(aim[0] - pos.x, aim[1] - pos.z) || 1 }
      }
      // uji `?autopilot=auto`: tawaf dan sa'i dijalankan oleh fitur jalan otomatis milik pemain, bukan oleh pengemudi uji
      if (AUTOPILOT && WALK_TO) {
        const w = WALK_TO[Math.min(walkIdx.current, WALK_TO.length - 1)], d = Math.hypot(w[0] - pos.x, w[1] - pos.z)
        if (d < 0.6 && walkIdx.current < WALK_TO.length - 1) walkIdx.current += 1
        // menunggu di kabin sampai lift tiba; tidak berhenti di ambang pintu, karena orang di ambang menahan pintu tetap terbuka
        else if (inLift && rig.s.target !== rig.s.floor && !inDoorway(pos.x, pos.z, lift)) { /* menunggu */ }
        else if (d > 0.3) { vx = ((w[0] - pos.x) / d) * PLAYER.walk; vz = ((w[1] - pos.z) / d) * PLAYER.walk }
      } else if (AUTOPILOT && !(g.autoWalk && ritual)) {
        if (g.phase === 'tawaf') {
          // tangen berlawanan arah jarum jam + koreksi radius
          const r = Math.hypot(pos.x, pos.z) || 1, k = (START_R - r) * 0.5
          vx = (pos.z / r) * 22 + (pos.x / r) * k; vz = (-pos.x / r) * 22 + (pos.z / r) * k
        } else if (goal && aim && gd > 0.4) {
          vx = ((aim[0] - pos.x) / ad) * 20; vz = ((aim[1] - pos.z) / ad) * 20
        }
      } else {
        const [mx, my] = moveVector()
        // lari kecil otomatis (laki-laki): tiga putaran pertama tawaf dan area lampu hijau sa'i
        const pace = ritual ? ritualPace({ phase: g.phase, male: !female, laps: live.current.tawaf.laps, inGreen: g.inGreen, autoJog: g.autoJog }) : 'walk'
        const base = pace === 'jog' ? PACE.jog : PLAYER.walk
        if (Math.hypot(mx, my) < 0.05 && g.autoWalk && ritual) {
          // jalan otomatis: tawaf menyusuri lingkaran berlawanan arah jarum jam; sa'i menuju ujung lintasan berikutnya
          if (g.phase === 'tawaf') [vx, vz] = autoTawafVelocity(pos.x, pos.z, autoSpeed(base, g.fast), undefined, MATAF.outer - 3, dt)
          else if (goal && aim && gd > 0.4) { const sp = autoSpeed(base, g.fast, gd, dt); vx = ((aim[0] - pos.x) / ad) * sp; vz = ((aim[1] - pos.z) / ad) * sp }
        } else {
          const sp = input.sprint ? PLAYER.sprint : base
          const sy = Math.sin(camRig.yaw), cy = Math.cos(camRig.yaw)
          // maju = menjauhi kamera; kanan = kanan layar
          vx = (-sy * my + cy * mx) * sp
          vz = (-cy * my - sy * mx) * sp
        }
      }
    }
    if (g.gestureN !== lastGesture.current) { lastGesture.current = g.gestureN; gesture.current = 2.6 }
    if (gesture.current > 0) gesture.current -= dt
    if (g.drinkN !== lastDrink.current) { lastDrink.current = g.drinkN; drinkLeft.current = 3.2 }
    if (drinkLeft.current > 0) { drinkLeft.current = speed.current > 0.25 ? 0 : drinkLeft.current - dt }
    if (FORCE_SIT && playing && g.sitN === 0) { useGame.setState({ sitN: 1 }); return }
    if (g.sitN !== lastSit.current) {
      lastSit.current = g.sitN
      const bangku = facilityNear(pos.x, pos.z, level)
      if (bangku?.kind === 'rest') { b.setTranslation({ x: bangku.pos[0], y: pos.y, z: bangku.pos[1] }, true); heading.current = bangku.ry; sitting.current = true }
    } else if (sitting.current && (Math.hypot(vx, vz) > 0.25 || ritual)) sitting.current = false
    act.current = drinkLeft.current > 0 || (FORCE_DRINK && speed.current < 0.25) ? 'Drink' : sitting.current ? 'Sit' : null
    // penghalang lembut: pemain tidak menembus jamaah yang sedang shalat dan tidak melintas tepat di depannya; ia didorong pelan untuk memutar
    if (prayWarned.current > 0) prayWarned.current -= dt
    if (level === 0 && prayRig.list.length) {
      const push = barrierPush(pos.x, pos.z, prayRig.list)
      if (push) {
        [vx, vz] = applyBarrier(vx, vz, push)
        if (prayWarned.current <= 0) { prayWarned.current = 20; useGame.setState({ prayWarnN: g.prayWarnN + 1 }) }
      }
    }
    const lv = b.linvel()
    b.setLinvel({ x: vx, y: ride.current ? 0 : lv.y, z: vz }, true)
    const v = Math.hypot(vx, vz)
    // saat dipercepat kaki tetap melangkah wajar
    speed.current += ((g.fast ? Math.min(v, PACE.jog) : v) - speed.current) * Math.min(1, dt * 10)
    if (v > 0.2) {
      const want = Math.atan2(vx, vz)
      let d = want - heading.current
      while (d > Math.PI) d -= Math.PI * 2
      while (d < -Math.PI) d += Math.PI * 2
      heading.current += d * Math.min(1, dt * 10)
    }
    if (visual.current) {
      visual.current.rotation.y = heading.current
      visual.current.visible = cam === 'third'
    }

    // ---------- kamera ----------
    const head = PLAYER.height - 0.15
    if (cam === 'first') {
      camera.position.set(pos.x, pos.y + head, pos.z)
      tmp.look.set(pos.x - Math.sin(camRig.yaw) * 10, pos.y + head + (0.42 - camRig.pitch) * 8, pos.z - Math.cos(camRig.yaw) * 10)
    } else {
      const ch = Math.cos(camRig.pitch) * camRig.dist
      tmp.target.set(pos.x + Math.sin(camRig.yaw) * ch, pos.y + 1.2 + Math.sin(camRig.pitch) * camRig.dist, pos.z + Math.cos(camRig.yaw) * ch)
      tmp.look.set(pos.x, pos.y + 1.35, pos.z)
      // kamera tidak menembus dinding, tiang, Ka'bah atau pelat lantai atas
      camClip(tmp.look, tmp.target, b)
      // frame pertama: langsung di belakang pemain, tanpa terbang dari posisi awal kamera
      if (snap.current) { camera.position.copy(tmp.target); snap.current = false } else camera.position.lerp(tmp.target, Math.min(1, dt * 12))
      tmp.look.set(pos.x, pos.y + 1.35, pos.z)
    }
    camera.lookAt(tmp.look)
    if (photoCam(camera)) snap.current = true

    if (!playing) return

    // ---------- misi ----------
    const t = timers.current
    t.sync += dt
    const tick = t.sync > 0.25
    let near = false
    switch (g.phase) {
      case 'explore':
        near = stepNear
        if (AUTOPILOT && near) { useGame.setState({ near: true }); useGame.getState().interact() }
        break
      case 'toStart':
        if (manual && AUTOPILOT && gd >= 0 && gd < 0.6) { useGame.setState({ mm: [pos.x, pos.z, camRig.yaw] }); g.startHere() }
        break
      case 'maqam':
      case 'zamzam':
        near = gd >= 0 && gd < INTERACT_R
        if (AUTOPILOT && near) { useGame.setState({ near: true }); useGame.getState().interact() }
        break
      case 'toSafa':
        if (manual && AUTOPILOT && gd >= 0 && gd < 1) { useGame.setState({ mm: [pos.x, pos.z, camRig.yaw] }); g.startHere() }
        break
    }
    // tawaf dan sa'i: aturan dan hitungannya ada di state/ritual.ts
    ritualTick(live.current, pos.x, pos.z, dt, manual, tick)
    if (AUTOPILOT && manual && g.mode !== 'free' && ((g.phase === 'tawaf' && live.current.tawaf.done) || (g.phase === 'sai' && live.current.sai.done))) g.finishHere()

    if (tick) {
      t.sync = 0
      // arah tujuan relatif arah pandang kamera, untuk panah di HUD
      let dir = 0
      if (goal) {
        const sy = Math.sin(camRig.yaw), cy = Math.cos(camRig.yaw), dx = goal[0] - pos.x, dz = goal[1] - pos.z
        dir = Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy)
      }
      const cur = useGame.getState()
      const patch: Record<string, unknown> = { goalDist: gd, goalDir: dir, mm: [pos.x, pos.z, camRig.yaw], savedPos: [pos.x, pos.z] }
      if (cur.near !== near) patch.near = near
      // lantai tempat pemain berdiri langsung dicatat supaya label lift dan peta tidak tertinggal
      if (cur.savedY !== FLOOR_Y[floor]) patch.savedY = FLOOR_Y[floor]
      // titik informasi edukatif; tidak ditawarkan selama tawaf dan sa'i supaya tidak mengganggu
      const fac = ritual || near || atLift || inLift ? null : facilityNear(pos.x, pos.z, level)
      const spot = ritual || near ? null : inLift ? 'liftIn' : atLift ? 'lift' : fac ? `f:${fac.id}` : level === -1 ? spotNear(pos.x, pos.z)?.id ?? null : null
      if (cur.spot !== spot) patch.spot = spot
      const liftView = `${rig.s.phase}|${rig.s.floor}|${liftIndicator(rig.s, lift.ys)}|${lift.id}|${here}`
      if (cur.liftView !== liftView) patch.liftView = liftView
      // kartu titik informasi ditutup saat pemain menjauh; kartu lain (mis. tiba di tujuan) dibiarkan
      if (!spot && !near && cur.card && (HARAM_SPOTS.some((x) => x.title === cur.card!.title) || FACILITY_TITLES.has(cur.card.title))) patch.card = null
      if ((cur.goal?.[0] ?? null) !== (goal?.[0] ?? null) || (cur.goal?.[1] ?? null) !== (goal?.[1] ?? null)) patch.goal = goal
      useGame.setState(patch)
    }
  })

  return (
    <RigidBody ref={body} colliders={false} position={[start[0], startY + 0.05, start[1]]} enabledRotations={[false, false, false]} friction={0} linearDamping={0.2} ccd>
      <CapsuleCollider args={[PLAYER.height / 2 - PLAYER.radius, PLAYER.radius]} position={[0, PLAYER.height / 2, 0]} friction={0} />
      <group ref={visual}>
        <Character speed={speed} look={look} hero idtiba={tawaf && !female} gesture={gesture} act={act} barefoot={barefoot} />
      </group>
    </RigidBody>
  )
}

'use client'
import { photoCam } from '../photoCam'
import { HARAM_NAV_OPEN } from '../../data/haramAccess'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type * as THREE from 'three'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { BUS } from '../../config/airport'
import { BUS_STOP, QUBA_BUS, QUBA_PRAY, QUBA_PRAY_F } from '../../config/madinah'
import { applyBarrier, barrierPush, prayRig } from '../../logic/prayBarrier'
import { tempatDi } from '../../data/infoTempat'
import { lantaiKota } from './nabawiTangga'
import { levelAt } from '../../config/fahd'
import { MAKKAH_RIDES } from '../../config/haramEscalators'
import { FLOOR_Y, floorAt } from '../../config/masaaUpper'
import { startHeight } from '../../config/haram'
import { useLift } from '../useLift'
import { RIDES, levelOf, levelY, type Ride } from '../../config/mall'
import { HARAM_NAV, NAV_PLACES, VIA_HINT } from '../../data/haramNav'
import { TL_GROUP_STEPS as TL_ONLY } from '../../data/tl'
import { MW_GROUP_STEPS } from '../../data/mw'

/** langkah Tour Leader dan Mutawwif yang menuntut seluruh rombongan berkumpul */
const TL_GROUP_STEPS = [...TL_ONLY, ...MW_GROUP_STEPS]
import { guide } from '../../logic/navgraph'
import { PLAYER } from '../../config/world'
import { HOTEL_START, HOTSPOTS, exitFor, isMakkahZone, isTransit, stepsFor, stopsFor, type Hotspot, type ZoneId } from '../../data/madinahMission'
import { PRODUCTS, SHOP } from '../../data/shop'
import { hotelOfZone } from '../../data/hotels'
import { IHRAM_ORDER, clothedForIhram, inIhram } from '../../logic/ihram'
import { useCamClip } from '../camClip'
import { camRig, input, moveVector, playerPos } from '../../input/input'
import { stepMission, stepView, type MissionTick, type Pt } from '../../logic/mission'
import { countCat, type Wallet } from '../../logic/shop'
import { useGame } from '../../state/store'
import { Character, type Act } from '../Character'
import { MUTAWWIF_LOOK, TOURLEADER_LOOK, femaleLeaderLook, clothingState, playerLook } from '../people/look'
import { applyMotion, createMotion } from '../motion'
import { AUTOPILOT } from '../Player'
import { GROUP_MODES, boardingLog, departWithPlayer, readyToDepart } from '../../logic/boarding'
import { incidentAt, interrupted, openIncident, resolve, resolvedCard } from '../../logic/incident'
import { npcTalkKey } from '../../logic/npcTalk'
import { TRAIN } from '../../config/rail'
import { hillHeight } from '../../config/makkahSites'
import { isMakkahSite } from '../../data/ziarahMk'
import { NPC_BY_ID } from '../../data/npc'
import { ritualOf, visualState } from '../../logic/outfit'
import { SIT_VALUE as SIT } from '../Character'

/** mode uji `?autopilot=qubabus`: pada langkah berangkat, karakter naik bus alih-alih berjalan */
const AUTOHELP = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('insiden') === 'bantu'
const AUTOBUS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autopilot') === 'qubabus'
const TO_BUS: Pt[] = [[-21, 160], [232, 158], BUS_STOP]
const GIFTS = ['kurma', 'parfum', 'sajadah']
const hasAll = (bag: Record<string, number>) => GIFTS.every((c) => countCat(bag, PRODUCTS, c) > 0)

/** syarat langkah bertipe tugas pada misi belanja */
function taskDone(id: string, w: Wallet, fed: boolean, luggage: boolean): boolean {
  // peran Tour Leader: langkah selesai hanya bila seluruh rombongan sudah di dekat pemain (dan pemain sudah di tujuan; lihat pemanggilnya)
  if (TL_GROUP_STEPS.includes(id)) { const gr = useGame.getState().group; return gr.total > 0 && gr.near === gr.total }
  if (id === 'klaim') return luggage
  // misi miqat: persiapan selesai (siap berniat atau lebih), lalu langkah niat (sudah berihram)
  if (id === 'mqsiap') return IHRAM_ORDER.indexOf(useGame.getState().ihram) >= IHRAM_ORDER.indexOf('READY_FOR_IHRAM')
  if (id === 'mqniat') return inIhram(useGame.getState().ihram)
  if (id === 'beli') return hasAll({ ...w.suitcase, ...w.inventory }) || GIFTS.every((c) => countCat(w.inventory, PRODUCTS, c) + countCat(w.suitcase, PRODUCTS, c) > 0)
  if (id === 'makan') return fed
  if (id === 'koper') return hasAll(w.suitcase)
  // misi Tower Zamzam: cukup kurma yang dibeli, lalu disimpan di koper
  if (id === 'belikurma') return countCat(w.inventory, PRODUCTS, 'kurma') + countCat(w.suitcase, PRODUCTS, 'kurma') > 0
  if (id === 'simpanoleh') return countCat(w.suitcase, PRODUCTS, 'kurma') > 0
  return false
}
/** uji otomatis: kerjakan tugas lewat aksi yang sama dengan yang dipakai layar belanja */
function autoTask(id: string) {
  const g = useGame.getState(), line = (shop: string, product: string) => ({ product, qty: 1, price: SHOP[shop].prices[product] })
  if (id === 'beli') { g.buy('mk-kurma', [line('mk-kurma', 'ajwa')]); g.buy('mk-parfum', [line('mk-parfum', 'parfum'), line('mk-parfum', 'sajadah')]) }
  else if (id === 'makan') { g.buy('mk-food', [line('mk-food', 'mandi'), line('mk-food', 'teh')]); useGame.getState().eat() }
  else if (id === 'klaim') g.set({ luggage: true })
  else if (id === 'mqsiap') { if (!clothedForIhram(g.gender === 'wanita', g.prepIhram)) g.set({ prepIhram: true }); g.ihramDo('startPrep'); g.ihramDo('ready') }
  else if (id === 'mqniat') g.ihramDo('niat')
  else if (id === 'belikurma') g.buy('mk-kurma', [line('mk-kurma', 'ajwa')])
  else if (id === 'koper' || id === 'simpanoleh') for (const [p, q] of Object.entries(g.wallet.inventory)) g.packItem(p, q)
}

export function MadinahPlayer() {
  const body = useRef<RapierRigidBody>(null)
  const visual = useRef<THREE.Group>(null)
  const m = useMemo(createMotion, [])
  const run = useMemo(() => useGame.getState().runId, [])
  const live = useRef(useGame.getState().mission)
  // sync dimulai di atas ambang supaya HUD (tombol interaksi, jarak tujuan) terisi sejak frame pertama
  const t = useRef({ sync: 1, save: 0, tap: useGame.getState().tap, busWp: 0, did: '' })
  const ride = useRef<{ r: Ride; t: number } | null>(null)
  const pray = useRef(-1)
  const { camera } = useThree()
  const camClip = useCamClip()
  const start = useMemo<[number, number]>(() => useGame.getState().savedPos ?? HOTEL_START, [])
  const startY = useMemo(() => { const g = useGame.getState(); return g.zone === 'makkah' ? startHeight(g.savedY, ...start) : g.savedY }, [start])
  const stepLift = useLift(start, startY)
  const cam = useGame((s) => s.cam)
  const zone = useGame((s) => s.zone)
  const bag = useGame((s) => Object.keys(s.wallet.inventory).length > 0)
  const luggage = useGame((s) => s.luggage)
  // di bandara, paspor dan tiket dipegang sampai pemeriksaan imigrasi selesai
  const act = useRef<Act | null>(null), wasSeated = useRef(false), exitT = useRef(0), here = useRef(false)
  const docs = useGame((s) => s.mode.startsWith('tiba') && !s.stamped)
  const female = useGame((s) => s.gender === 'wanita')
  const wear = useGame((s) => s.wear), bodyH = useGame((s) => s.bodyH)
  const cloth = useGame((s) => visualState(s.gender === 'wanita', ritualOf(s.mode, s.phase, s.ihram), s.prepIhram, clothingState(s.mode, s.phase)))
  const avatar = useGame((s) => s.avatar)
  const leader = useGame((s) => s.mode === 'tlQuba'), guide_ = useGame((s) => s.mode === 'mwHaram')
  // peran Tour Leader: pria memakai seragam travel dengan rompi; wanita tetap berbusana pilihannya; keduanya membawa bendera
  // peran Mutawwif: pria bergamis dengan kartu identitas (tidak berihram); wanita tetap berbusana pilihannya
  const look = useMemo(() => (leader && female ? femaleLeaderLook(bodyH, avatar) : leader && !female ? { ...TOURLEADER_LOOK, skin: avatar.skin, hair: avatar.hair, hairStyle: avatar.hairStyle, h: bodyH, w: avatar.build } : guide_ && !female ? { ...MUTAWWIF_LOOK, skin: avatar.skin, hair: avatar.hair, hairStyle: avatar.hairStyle, h: bodyH, w: avatar.build } : playerLook(female, guide_ ? 'HOTEL' : cloth, wear, bodyH, avatar)), [leader, guide_, female, cloth, wear, bodyH, avatar])

  useEffect(() => {
    const room = zone === 'kamar' || zone === 'zroom' || zone === 'koridor' || zone === 'zkor', hall = zone === 'mall' || zone === 'zlobby'
    // di pelataran Makkah menghadap Ka'bah; selain itu menghadap utara (pintu, masjid, lokasi ziarah)
    // di bandara dan bus arah jalan ke selatan
    camRig.yaw = zone === 'makkah' ? Math.atan2(start[0], start[1]) : isTransit(zone) ? Math.PI : 0
    // alat uji: ?yaw=derajat mengatur arah pandang awal
    const yawParam = new URLSearchParams(window.location.search).get('yaw')
    if (yawParam) camRig.yaw = (Number(yawParam) * Math.PI) / 180
    // kamera lebih mendatar daripada di Mataf supaya menara, kubah dan gedung terlihat
    const car = zone === 'bus' || zone === 'kereta'
    camRig.pitch = room || car ? 0.35 : hall ? 0.3 : isTransit(zone) ? 0.26 : 0.2
    camRig.dist = room ? 3 : car ? 2.6 : hall || isTransit(zone) ? 6.5 : 9
    if (new URLSearchParams(window.location.search).get('dist')) camRig.dist = Number(new URLSearchParams(window.location.search).get('dist'))
    playerPos.x = start[0]; playerPos.z = start[1]
    // mini-map dan label lokasi langsung benar sejak frame pertama
    useGame.setState({ mm: [start[0], start[1], 0] })
  }, [start, zone])

  useFrame((_, rawDt) => {
    const b = body.current
    if (!b) return
    const dt = Math.min(rawDt, 0.05)
    const g = useGame.getState()
    // permainan baru sudah dimulai: komponen lama tidak menulis lagi ke store
    if (g.runId !== run) return
    const pos = b.translation()
    const playing = g.screen === 'playing' && !g.bookOpen && !g.travel && !g.busMenu && !g.mapOpen && !g.infoId && !g.shopOpen && !g.suitOpen && !g.wardOpen && !g.bagOpen && !g.claimOpen && !g.checkOpen && !g.liftOpen && !g.miqatOpen && !g.mistake && !g.guideOpen && !g.reportOpen
    playerPos.x = pos.x; playerPos.z = pos.z; playerPos.y = pos.y
    let tapped = g.tap !== t.current.tap
    t.current.tap = g.tap
    const steps = stepsFor(g.mode, g.gender === 'wanita')
    // Masjidil Haram punya empat lantai, mal hanya dua
    const haram = g.zone === 'makkah', level = haram ? levelAt(pos.y) : levelOf(pos.y)

    // ---------- eskalator: pemain dibawa otomatis ----------
    if (playing && ride.current) {
      const rd = ride.current
      rd.t = Math.min(1, rd.t + dt / rd.r.seconds)
      const f = rd.r.from, o = rd.r.to
      b.setTranslation({ x: f[0] + (o[0] - f[0]) * rd.t, y: f[1] + (o[1] - f[1]) * rd.t, z: f[2] + (o[2] - f[2]) * rd.t }, true)
      b.setLinvel({ x: 0, y: 0, z: 0 }, true)
      m.heading = Math.atan2(o[0] - f[0], o[2] - f[2])
      if (rd.t >= 1) ride.current = null
      applyMotion(m, b, visual.current, camera, cam === 'first', 0, 0, dt, camClip, visual.current?.position.y ?? 0)
      return
    }
    if (playing) {
      const r = (haram ? MAKKAH_RIDES : RIDES).find((q) => q.zone === g.zone && Math.abs(pos.y - q.from[1]) < 1.5 && pos.x > q.on[0] && pos.x < q.on[1] && pos.z > q.on[2] && pos.z < q.on[3])
      if (r) { ride.current = { r, t: 0 }; return }
    }
    if (haram) {
      const l = stepLift({ b, dt, playing, tapped })
      if (g.spot !== l.spot || (l.spot && g.liftView !== l.view)) useGame.setState({ spot: l.spot, liftView: l.view })
      if (l.spot) tapped = false
      if (l.carried) { applyMotion(m, b, visual.current, camera, cam === 'first', 0, 0, dt, camClip, visual.current?.position.y ?? 0); return }
    }

    // ---------- misi ----------
    let tick: MissionTick | null = null
    let consumed = false
    let exit: Hotspot | null = null
    const mk = isMakkahZone(g.zone)
    if (playing && steps) {
      const step = steps[live.current.index]
      exit = step && step.zone !== g.zone ? exitFor(g.zone, step.zone as ZoneId) : null
      const stops = exit ? { ...stopsFor(pos.x, pos.z), [g.zone]: exit.pos } : stopsFor(pos.x, pos.z)
      // misi miqat: bus ke Makkah baru berangkat setelah seluruh rombongan duduk (manifest lengkap)
      const hold = step?.id === 'mqlanjut' && !readyToDepart(g.party)
      if (hold && tapped && Math.hypot(step.route[0][0] - pos.x, step.route[0][1] - pos.z) < 5) {
        consumed = true
        g.set({ card: { title: 'Bus belum berangkat', body: departWithPlayer(g.party).notes.join(' ') || 'Rombongan masih naik bus.' } })
      }
      tick = stepMission(live.current, steps, g.zone, pos.x, pos.z, dt, (tapped || AUTOPILOT) && !hold, stops, { level, taskDone: !!step && step.kind === 'task' && taskDone(step.id, g.wallet, g.fed, g.luggage) && (!TL_GROUP_STEPS.includes(step.id) || Math.hypot(step.route[step.route.length - 1][0] - pos.x, step.route[step.route.length - 1][1] - pos.z) < 5) })
      live.current = tick.state
      if (tick.event) {
        consumed = tick.finished?.kind === 'interact'
        const patch: Record<string, unknown> = { mission: tick.state, card: (tick.finished ? stepView(tick.finished, g.gender === 'wanita').card : null) ?? null }
        const fid = tick.finished?.id
        if (fid === 'baca') patch.infoId = 'quba'
        else if (fid === 'temutl' && !AUTOPILOT) patch.talk = 'tl'
        else if ((fid === 'tlbrief' || fid === 'tlabsen' || fid === 'mwbuka') && !AUTOPILOT) patch.talk = fid
        else if (fid === 'mutawwif' && (g.mode === 'hari1' || g.mode === 'madinah') && !AUTOPILOT) patch.talk = 'mutawwif'
        else if (fid === 'mqbrief' && !AUTOPILOT) patch.talk = 'mqtl'
        else if (fid === 'mqmutawwif' && !AUTOPILOT) patch.talk = 'mqmw'
        else if (fid === 'mqlanjut') { const r = departWithPlayer(g.party); if (r.ok && r.party !== g.party) { patch.party = r.party; boardingLog.departs += 1 } }
        else if (fid === 'imigrasi') patch.stamped = true
        else if (fid === 'checkin') { g.checkInAt(g.zone); if (!AUTOPILOT) patch.checkOpen = true }
        else if (fid === 'istirahat') g.rest()
        else if (fid === 'simpan') patch.luggage = false
        useGame.setState(patch)
        if (tick.event === 'done') g.missionDone()
      } else if (AUTOPILOT && step) {
        if (tick.viaBus && tick.near) {
          useGame.setState({ mission: live.current })
          if (exit && exit.action.type === 'travel') g.travelTo(exit.action.to, exit.action.by ?? 'lift', exit.action.arrive)
          else g.busTo(step.zone as ZoneId)
        } else if (step.kind === 'task' && tick.near && t.current.did !== step.id) { t.current.did = step.id; autoTask(step.id) }
      }
    }
    const cur = steps && !live.current.done ? steps[live.current.index] : null
    // selama dijeda sikapnya ditahan (tetap shalat, tetap duduk di bus), bukan berdiri
    if (playing) here.current = !!tick && tick.near && !tick.viaBus
    const praying = cur?.id === 'shalat' && here.current
    // duduk di kursi bus selama perjalanan
    const seated = cur?.id === 'perjalanan' && here.current
    pray.current = praying ? live.current.waited : seated ? SIT : -1
    // klip tindakan: mengikuti panel atau perpindahan yang sedang berlangsung; turun bus dimainkan sebentar setelah bangkit dari kursi
    if (wasSeated.current && !seated) exitT.current = 1
    wasSeated.current = seated; exitT.current = Math.max(0, exitT.current - dt)
    act.current = g.travel?.by === 'door' ? 'OpenDoor' : g.liftOpen || g.travel?.by === 'lift' ? 'UseLift' : g.checkOpen ? 'CheckIn' : g.busMenu || g.travel?.by === 'bus' ? 'BoardBus' : g.shopOpen ? 'Shopping'
      : leader && cur?.id === 'tlabsen' && tick?.near ? 'Manifest' : leader && cur?.id === 'tlbrief' && tick?.near ? 'Brief' : exitT.current > 0 ? 'ExitBus' : null
    if (seated && playing) { const seat = g.zone === 'kereta' ? TRAIN.seat : BUS.seat; b.setTranslation({ x: seat[0], y: 0.05, z: seat[1] - 0.05 }, true); m.heading = 0 }

    // ---------- titik interaksi bebas (pintu, lift, toko, koper, halte) ----------
    // dipilih titik yang TERDEKAT dalam jangkauan, supaya titik yang berdekatan (pintu, saklar, meja di kamar) tidak saling menutupi
    let hot: Hotspot | null = null, hotD = 3.5
    for (const h of HOTSPOTS) {
      if (h.zone !== g.zone || (h.level !== undefined && h.level !== level)) continue
      const hd = Math.hypot(h.pos[0] - pos.x, h.pos[1] - pos.z)
      if (hd < hotD) { hot = h; hotD = hd }
    }
    // pintu keluar misi yang tidak ada di daftar tetap (pintu bus)
    if (exit && isTransit(g.zone) && Math.hypot(exit.pos[0] - pos.x, exit.pos[1] - pos.z) < 3.5) hot = exit
    // jamaah rombongan yang tertinggal atau menunggu bantuan (V12 fase J): pemain bisa mendatangi dan mengantarnya
    const inc = GROUP_MODES.includes(g.mode) ? openIncident(g.party, g.mode) : null
    if (inc && inc.zone === g.zone) {
      const at = incidentAt(inc), d = Math.hypot(at[0] - pos.x, at[1] - pos.z)
      if (d < hotD) { hot = { id: 'incident', zone: g.zone, pos: at, label: `${inc.prompt}: ${NPC_BY_ID[inc.npc].short}`, action: { type: 'incident' } }; hotD = d }
    }
    // jamaah atau petugas rombongan di dekat pemain bisa diajak bicara (V12 fase K), bila tidak ada titik interaksi lain di dekatnya
    if (!hot && g.nearNpc && !interrupted(g.party, g.nearNpc)) hot = { id: 'talk-npc', zone: g.zone, pos: [pos.x, pos.z], label: `Bicara dengan ${NPC_BY_ID[g.nearNpc]?.short ?? 'jamaah'}`, action: { type: 'talk', key: npcTalkKey(g.nearNpc) } }
    // catatan uji main: NPC pertama yang tombol bicaranya sempat tersedia bagi pemain
    if (AUTOPILOT && hot?.id === 'talk-npc' && !boardingLog.talk && hot.action.type === 'talk') boardingLog.talk = hot.action.key
    if (playing && tapped && !consumed && hot) {
      useGame.setState({ mission: live.current, savedPos: [pos.x, pos.z] })
      const a = hot.action
      if (a.type === 'travel') {
        if (a.need === 'keycard' && !g.keycard) g.set({ card: { title: 'Perlu kartu kamar', body: 'Lantai kamar hanya untuk tamu hotel. Check-in dulu di resepsionis untuk mendapat kartu akses.' } })
        // lift hotel: pemain memilih lantai di panel lift
        else if (a.by === 'lift' && hotelOfZone(g.zone)) g.set({ liftOpen: true })
        else g.travelTo(a.to, a.by ?? 'lift', a.arrive)
      } else if (a.type === 'bus') {
        // mode terpandu: bus tidak melanjutkan perjalanan melewati miqat sebelum langkah ihram selesai (pengingat belajar, bukan fatwa)
        if (g.mode === 'miqat' && g.zone === 'birali' && !inIhram(g.ihram)) g.err('miqat')
        else g.set({ busMenu: true, busNote: null })
      } else if (a.type === 'miqat') g.set({ miqatOpen: true })
      else if (a.type === 'talk') g.set({ talk: a.key })
      else if (a.type === 'incident') { if (inc) { useGame.setState({ party: resolve(g.party, inc), card: resolvedCard(inc, true) }); boardingLog.helped += 1 } }
      else if (a.type === 'shop') g.set({ shopOpen: a.id })
      else if (a.type === 'suitcase') g.set({ suitOpen: true })
      else if (a.type === 'wardrobe') g.set({ wardOpen: true })
      else if (a.type === 'claim') g.set(g.luggage || !g.stamped ? { card: { title: 'Sabuk bagasi', body: g.luggage ? 'Koper Anda sudah diambil.' : 'Selesaikan pemeriksaan imigrasi lebih dulu.' } } : { claimOpen: true })
      else if (a.type === 'checkin') { g.checkInAt(g.zone); g.set({ checkOpen: true }) }
      else if (a.type === 'light') g.set({ roomLight: !g.roomLight })
      else if (a.type === 'info') g.set({ card: { title: a.title, body: a.body } })
      else if (a.type === 'warp') { b.setTranslation({ x: hot.pos[0], y: levelY(g.zone, a.level) + 0.05, z: hot.pos[1] }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true) }
      else if (a.type === 'table') {
        if (g.meal) { g.eat(); g.set({ card: { title: 'Selamat makan', body: `Pesanan Anda: ${g.meal.join(', ')}. Bismillah.` } }) }
        else g.set({ card: { title: 'Meja kosong', body: 'Pesan dulu di konter food court, lalu kembali ke meja ini.' } })
      } else { g.rest(); g.set({ card: { title: 'Istirahat', body: 'Waktu dimajukan. Lihat keluar jendela, atau turun ke lobi untuk melihat suasana pada waktu yang baru.' } }) }
    }

    // ---------- tujuan: misi, atau navigasi bebas dari peta ----------
    let goal: Pt | null = tick?.goal ?? null, gd = tick?.dist ?? -1
    // yang dipilih pemain di peta didahulukan dari tujuan misi, sampai ia tiba atau membatalkannya
    if (g.nav && g.zone === 'city') {
      goal = g.nav; gd = Math.hypot(goal[0] - pos.x, goal[1] - pos.z)
      if (gd < 6) { const q = tempatDi(g.nav); useGame.setState({ nav: null, card: { title: q ? `Tiba: ${q.nama}` : 'Tiba di tujuan', body: q ? q.isi : 'Navigasi selesai.' } }); goal = tick?.goal ?? null; gd = tick?.dist ?? -1 }
    }

    // navigasi Masjidil Haram: rute graf dua lantai dari peta (di luar langkah misi)
    if (!goal && g.hnav && g.zone === 'makkah') {
      const r = guide(HARAM_NAV_OPEN, pos.x, pos.z, floorAt(pos.x, pos.z, pos.y), g.hnav.to, { accessible: g.navAccess })
      const place = NAV_PLACES.find((p) => p.id === g.hnav!.to)?.name ?? 'tujuan'
      if (!r) useGame.setState({ hnav: null, navHint: '', card: { title: 'Tidak ada rute', body: `Belum ada jalur yang bisa dilalui ke ${place} dari sini dengan pengaturan rute sekarang.` } })
      else if (r.arrived) useGame.setState({ hnav: null, navHint: '', card: { title: 'Tiba di tujuan', body: place } })
      else {
        goal = r.guidance.next.pos; gd = r.guidance.remaining
        const up = FLOOR_Y[r.guidance.next.floor] > pos.y + 1, hint = `${place}${r.guidance.via === 'walk' ? '' : ` · ${up ? 'naik' : 'turun'} ${VIA_HINT[r.guidance.via]}`}`
        if (g.navHint !== hint) useGame.setState({ navHint: hint })
      }
    }

    // ---------- gerak dan kamera ----------
    let vx = 0, vz = 0
    if (playing && !praying && !seated) {
      if (AUTOPILOT) {
        let ag = goal, ad = gd
        // uji main `&insiden=bantu`: pemain otomatis mendatangi jamaah yang tertinggal dan mengantarnya lewat titik interaksi yang sama dengan pemain
        const help = AUTOHELP && inc && inc.zone === g.zone ? incidentAt(inc) : null
        if (help && hot?.id === 'incident') { useGame.setState({ party: resolve(g.party, inc!), card: resolvedCard(inc!, true) }); boardingLog.helped += 1 }
        if (cur?.id === 'pulangbus' && pos.z > 1600 && Math.hypot(QUBA_BUS[0] - pos.x, QUBA_BUS[1] - pos.z) < 12) {
          // misi hari pertama: naik bus pulang dari halte Quba; menunggu di halte sampai rombongan selesai boarding
          ag = QUBA_BUS; ad = Math.hypot(QUBA_BUS[0] - pos.x, QUBA_BUS[1] - pos.z)
          if (ad < 4) { useGame.setState({ mission: live.current }); g.busTo('city') }
        } else if (cur?.id === 'naikbus' && pos.z < 1000) {
          // misi hari pertama: sudah di halte, pilih Masjid Quba
          ag = BUS_STOP; ad = Math.hypot(BUS_STOP[0] - pos.x, BUS_STOP[1] - pos.z)
          if (ad < 3) { useGame.setState({ mission: live.current }); g.busTo('quba') }
        } else if (AUTOBUS && cur?.id === 'jalan' && pos.z < 1000) {
          // naik bus: jalan ke halte Masjid Nabawi lalu pilih Masjid Quba
          const tb = t.current
          let p = TO_BUS[tb.busWp]
          if (Math.hypot(p[0] - pos.x, p[1] - pos.z) < 3) {
            if (tb.busWp < TO_BUS.length - 1) { tb.busWp += 1; p = TO_BUS[tb.busWp] } else { useGame.setState({ mission: live.current }); g.busTo('quba') }
          }
          ag = p; ad = Math.hypot(p[0] - pos.x, p[1] - pos.z)
        }
        if (help) { ag = help; ad = Math.hypot(help[0] - pos.x, help[1] - pos.z) }
        const sp = g.zone === 'bus' || g.zone === 'kereta' ? 4 : (mk && g.zone !== 'makkah') || isTransit(g.zone) ? 9 : 20
        if (ag && ad > 0.4 && !(tick?.near && !tick.event && ag === goal)) { vx = ((ag[0] - pos.x) / ad) * sp; vz = ((ag[1] - pos.z) / ad) * sp }
      } else {
        const [mx, my] = moveVector()
        const sp = input.sprint ? PLAYER.sprint : PLAYER.walk
        const sy = Math.sin(camRig.yaw), cy = Math.cos(camRig.yaw)
        vx = (-sy * my + cy * mx) * sp
        vz = (-cy * my - sy * mx) * sp
      }
    }
    // pemain tidak menembus jamaah yang duduk di pelataran Masjid Nabawi: ia didorong pelan untuk memutar
    if (!AUTOPILOT && (vx || vz) && g.zone === 'city' && prayRig.list.length) { const push = barrierPush(pos.x, pos.z, prayRig.list); if (push) [vx, vz] = applyBarrier(vx, vz, push) }
    if (praying) {
      m.heading = 0 // menghadap kiblat (selatan)
      const k = Math.min(1, dt * 3), mat = g.gender === 'wanita' ? QUBA_PRAY_F : QUBA_PRAY // bergeser halus ke petak karpetnya
      b.setTranslation({ x: pos.x + (mat[0] - pos.x) * k, y: pos.y, z: pos.z + (mat[1] - pos.z) * k }, true)
    }
    applyMotion(m, b, visual.current, camera, cam === 'first', vx, vz, dt, camClip, visual.current?.position.y ?? 0)
    if (visual.current) { const v = visual.current.position; v.y += ((g.zone === 'city' ? lantaiKota(pos.x, pos.z) : 0) - v.y) * Math.min(1, dt * 10) }
    photoCam(camera)
    if (!playing) return

    // tinggi lantai yang disimpan: lantai bangunan, atau tinggi jalur daki dan teras di bukit sejarah (supaya saat dilanjutkan pemain tidak muncul di dalam bukit)
    const floorY = isMakkahSite(g.zone) ? Math.round(hillHeight(pos.x, pos.z) * 10) / 10 : haram ? FLOOR_Y[floorAt(pos.x, pos.z, pos.y)] : levelY(g.zone, level)
    // ---------- salin ke store 4x per detik ----------
    const tm = t.current
    tm.sync += dt; tm.save += dt
    if (tm.sync > 0.25 || tick?.event) {
      tm.sync = 0
      // lantai tempat pemain berdiri langsung dicatat supaya label HUD dan lift tidak tertinggal
      if (g.savedY !== floorY) useGame.setState({ savedY: floorY })
      let dir = 0
      if (goal) {
        const sy = Math.sin(camRig.yaw), cy = Math.cos(camRig.yaw), dx = goal[0] - pos.x, dz = goal[1] - pos.z
        dir = Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy)
      }
      const prompt = tick && tick.near && !tick.viaBus && cur?.kind === 'interact' ? cur.prompt ?? 'Interaksi' : hot ? hot.label : null
      const st = useGame.getState()
      const patch: Record<string, unknown> = { goalDist: gd, goalDir: dir, mm: [pos.x, pos.z, camRig.yaw] }
      if (st.prompt !== prompt) patch.prompt = prompt
      if (st.viaBus !== !!tick?.viaBus) patch.viaBus = !!tick?.viaBus
      if (st.mission !== live.current) patch.mission = live.current
      if ((st.goal?.[0] ?? null) !== (goal?.[0] ?? null) || (st.goal?.[1] ?? null) !== (goal?.[1] ?? null)) patch.goal = goal
      useGame.setState(patch)
    }
    if (tm.save > 2) { tm.save = 0; useGame.setState({ savedPos: [pos.x, pos.z], savedY: floorY }) }
  })

  return (
    <RigidBody ref={body} colliders={false} position={[start[0], startY + 0.05, start[1]]} enabledRotations={[false, false, false]} friction={0} linearDamping={0.2} ccd>
      <CapsuleCollider args={[PLAYER.height / 2 - PLAYER.radius, PLAYER.radius]} position={[0, PLAYER.height / 2, 0]} friction={0} />
      <group ref={visual}><Character speed={m.speed} outfit={leader ? 'staff' : 'thobe'} pray={pray} bag={bag} luggage={luggage} docs={docs} act={act} look={look} hero pose={leader ? 'RaiseFlag' : guide_ ? 'Talk' : undefined} /></group>
    </RigidBody>
  )
}

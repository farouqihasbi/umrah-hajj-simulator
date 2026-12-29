'use client'
import { LiftUi } from './LiftUi'
import { navFloor } from '../config/masaaUpper'
import { TIME_INFO } from '../config/timeOfDay'
import { FLOOR_NAME } from '../data/haramNav'
import { useEffect, useRef, useState } from 'react'
import { AVENUE, AVENUE_LENGTH, BAQI, BUS_STOP, DOME, HOME, M_WORLD, MQ, PLAZA, PLAZA_RING, QB, QUBA_BUS, QUBA_PLAZA, ROADS, type Rect } from '../config/madinah'
import { LANDMARKS, type Lang } from '../data/landmarks'
import { DUAS } from '../data/duas'
import { HAJI_BOUNDS, isHajiZone } from '../data/haji'
import { hajiMap } from '../render/masyair/modules'
import { BUS_DESTINATIONS, HAJI_DESTINATIONS, MK_DESTINATIONS, WALK_MIN, ZONES, cityStop, exitFor, isMakkahZone, isTransit, stepsFor, type ZoneId } from '../data/madinahMission'
import { input } from '../input/input'
import { AUTOPILOT } from '../render/Player'
import { TIMES, useGame, type TimeOfDay } from '../state/store'
import { speak, stopSpeaking } from './voice'
import { AdzanTanda } from './Adzan'
import { Subtitle } from './Subtitle'
import { StoryChip } from './Journal'
import { askAvailable } from '../logic/ask'
import { floorOfZone, hotelOfZone } from '../data/hotels'
import { liftIndicator } from '../logic/hotel'
import { stepView } from '../logic/mission'
import { IHRAM_LABEL } from '../logic/ihram'
import { npcTag } from '../logic/npcWorld'
import { GROUP_MODES, boardingNote, drawnZone, manifestRows, readyToDepart } from '../logic/boarding'
import type { Party } from '../logic/group'
import { ROOMING, roomingNote } from '../logic/rooming'
import { ticketLine } from '../data/rail'
import { isMakkahSite } from '../data/ziarahMk'
import { incidentNote, openIncident } from '../logic/incident'
import { TRAVEL_GROUP } from '../data/npc'
import { isGuided } from '../state/store'
import { DuaSource } from './Review'
import { useHintTimer } from './Learn'

const TOD_ICON = Object.fromEntries(TIMES.map((t) => [t, TIME_INFO[t].icon])) as Record<TimeOfDay, string>
const SITE: Rect = { x0: -150, x1: 150, z0: -150, z1: 150 }

/** peta kecil: jalan, halaman, masjid, hotel, halte, tujuan dan posisi pemain */
function MiniMap() {
  const zone = useGame((s) => s.zone)
  const mm = useGame((s) => s.mm)
  const goal = useGame((s) => s.goal)
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const g = cv.getContext('2d')
    if (!g) return
    // di kota peta mengikuti pemain (jendela 760 m); di lokasi ziarah seluruh kawasan
    const B = zone === 'city' ? { x0: mm[0] - 380, x1: mm[0] + 380, z0: mm[1] - 380, z1: mm[1] + 380 } : isHajiZone(zone) ? HAJI_BOUNDS[zone] : SITE, N = cv.width
    const s = N / Math.max(B.x1 - B.x0, B.z1 - B.z0), cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2
    const X = (x: number) => (x - cx) * s + N / 2, Z = (z: number) => (z - cz) * s + N / 2
    const rect = (r: Rect, c: string) => { g.fillStyle = c; g.fillRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * s, (r.z1 - r.z0) * s) }
    g.fillStyle = '#cbbf9f'; g.fillRect(0, 0, N, N)
    if (zone === 'city') {
      ROADS.forEach((r) => rect(r.r, '#5a5d64'))
      g.strokeStyle = '#b98e6a'; g.lineWidth = Math.max(4, 16 * s); g.lineJoin = 'round'
      g.beginPath(); AVENUE.forEach(([x, z], k) => (k ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke()
      rect({ ...PLAZA, z0: 126, z1: 180 }, '#e6dfcd'); rect({ x0: 197, x1: PLAZA.x1, z0: -110, z1: 126 }, '#e6dfcd')
      g.fillStyle = '#f1ebdc'; g.beginPath(); PLAZA_RING.forEach(([x, z], k) => (k ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill()
      rect(QUBA_PLAZA, '#f1ebdc')
      rect(BAQI, '#b39f78')
      rect({ x0: MQ.x0, x1: MQ.x1, z0: MQ.zNorth, z1: MQ.zWing }, '#c2a868')
      rect({ x0: MQ.oldX0, x1: MQ.oldX1, z0: MQ.zWing, z1: MQ.zQibla }, '#c2a868')
      rect({ x0: QB.x0, x1: QB.x1, z0: QB.z0, z1: QB.z1 }, '#c2a868')
      g.fillStyle = '#2f9a55'; g.beginPath(); g.arc(X(DOME[0]), Z(DOME[1]), 7, 0, 7); g.fill()
      rect({ x0: HOME.x0, x1: HOME.x1, z0: HOME.z0, z1: HOME.z1 }, '#c9a227')
      g.fillStyle = '#2f6fd0'
      for (const b of [BUS_STOP, QUBA_BUS]) { g.beginPath(); g.arc(X(b[0]), Z(b[1]), 8, 0, 7); g.fill() }
    } else if (isHajiZone(zone)) {
      for (const { c, p } of hajiMap(zone)) { g.fillStyle = c; g.beginPath(); p.forEach(([x, z], k) => (k ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.fill() }
      const b = ZONES[zone].bus as [number, number]
      g.fillStyle = '#2f6fd0'; g.beginPath(); g.arc(X(b[0]), Z(b[1]), 8, 0, 7); g.fill()
    } else {
      rect({ x0: -75, x1: 75, z0: -20, z1: 100 }, '#f1ebdc')
      rect({ x0: -45, x1: 45, z0: -70, z1: 0 }, '#c2a868')
      const b = ZONES[zone].bus
      if (b) { g.fillStyle = '#2f6fd0'; g.beginPath(); g.arc(X(b[0]), Z(b[1]), 8, 0, 7); g.fill() }
    }
    if (goal) {
      // tujuan di luar jendela peta ditempel di tepinya
      const gx = Math.max(12, Math.min(N - 12, X(goal[0]))), gz = Math.max(12, Math.min(N - 12, Z(goal[1])))
      g.strokeStyle = '#18c25a'; g.lineWidth = 5; g.beginPath(); g.arc(gx, gz, 10, 0, 7); g.stroke()
    }
    // pemain: segitiga menghadap arah pandang kamera
    g.save(); g.translate(X(mm[0]), Z(mm[1])); g.rotate(-mm[2])
    g.fillStyle = '#e02b20'; g.strokeStyle = '#fff'; g.lineWidth = 3
    g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore()
  }, [zone, mm, goal])
  if (zone === 'kamar' || zone === 'koridor' || isMakkahZone(zone) || isTransit(zone)) return null
  return <div className="minimap" aria-hidden="true"><canvas ref={ref} width={336} height={336} /><span>U ↑</span></div>
}

export function MadinahHud() {
  const mode = useGame((s) => s.mode)
  const zone = useGame((s) => s.zone)
  const mission = useGame((s) => s.mission)
  const goalDist = useGame((s) => s.goalDist)
  const goalDir = useGame((s) => s.goalDir)
  const viaBus = useGame((s) => s.viaBus)
  const prompt = useGame((s) => s.prompt)
  const card = useGame((s) => s.card)
  const tod = useGame((s) => s.tod)
  const cam = useGame((s) => s.cam)
  const voice = useGame((s) => s.voice)
  const pause = useGame((s) => s.pause)
  const interact = useGame((s) => s.interact), spot = useGame((s) => s.spot)
  const rest = useGame((s) => s.rest)
  const set = useGame((s) => s.set)
  const skipMission = useGame((s) => s.skipMission)

  const mm = useGame((s) => s.mm)
  const nav = useGame((s) => s.nav)
  const group = useGame((s) => s.group)
  const nearNpc = useGame((s) => s.nearNpc), party = useGame((s) => s.party)
  const ihram = useGame((s) => s.ihram)
  const hnav = useGame((s) => s.hnav), navHint = useGame((s) => s.navHint), floorNow = useGame((s) => navFloor(s.savedY))
  const steps = stepsFor(mode)
  const step = steps && !mission.done ? steps[mission.index] : null
  const female = useGame((s) => s.gender === 'wanita')
  const mk = isMakkahZone(zone)
  const balance = useGame((s) => s.wallet.balance)
  const bagCount = useGame((s) => Object.values(s.wallet.inventory).reduce((a, b) => a + b, 0))
  const exit = step && viaBus ? exitFor(zone, step.zone as ZoneId) : null
  useHintTimer()
  // Mode Latihan di miqat: langkah bersiap dan berniat harus diingat sendiri
  const guide = useGame(isGuided), practice = useGame((s) => s.run.learn === 'latihan' && s.mode === 'miqat'), hintOn = useGame((s) => s.hintOn), askHint = useGame((s) => s.askHint)
  const text = !guide ? 'Lakukan yang perlu dilakukan di miqat sebelum berangkat ke Makkah' : exit ? exit.hint ?? `Menuju ${ZONES[step!.zone as ZoneId].name}: ${exit.label.toLowerCase()}` : mk && !step && hnav && zone === 'makkah' ? `Navigasi ke ${navHint || 'tujuan'}` : mk && !step ? 'Jelajah bebas: Masjidil Haram, Abraj Al-Bait Mall dan hotel. Pintu mal dan hotel ada di selatan pelataran.' : !step ? (nav ? 'Mengikuti navigasi ke tujuan yang dipilih di peta' : 'Jelajah bebas Madinah. Buka peta untuk memilih tujuan, atau naik bus di halte.') : viaBus ? `Naik bus ke ${ZONES[step.zone as ZoneId].name}: menuju halte` : stepView(step, female).text
  const where = zone !== 'city' ? ZONES[zone].name : mm[1] > 2900 ? 'Kawasan Masjid Quba' : mm[1] > 300 && mm[0] < 560 ? 'Quba Avenue' : ZONES.city.name
  const dua = card?.dua ? DUAS[card.dua] : null
  const waiting = step?.kind === 'wait' && !viaBus && mission.waited > 0

  useEffect(() => {
    if (voice) speak(text)
    return stopSpeaking
  }, [voice, text])

  /** kartu penjelasan terakhir di misi ini, supaya bisa dibuka lagi */
  const lastCard = useRef(card)
  useEffect(() => { if (card) lastCard.current = card }, [card])
  const repeat = () => { if (lastCard.current) set({ card: lastCard.current }); speak(lastCard.current ? `${text}. ${lastCard.current.title}. ${lastCard.current.body}` : text) }

  return (
    <div className="hud" data-guide={guide ? 1 : 0}>
      <div className="hud-top">
        <div className="card mission">
          <StoryChip />
          <span className="label">{where}{step && steps ? ` · langkah ${mission.index + 1}/${steps.length}` : ''}</span>
          <b>{text}</b>
          {(mode === 'tlQuba' || mode === 'mwHaram') && group.total > 0 && <span className="goal floor">Rombongan: {group.near} dari {group.total} di dekat Anda{group.near < group.total ? ' · tunggu yang tertinggal' : ''}</span>}
          {nearNpc && <span className="goal floor" data-npc={nearNpc}>{npcTag(party, nearNpc)}</span>}
          {GROUP_MODES.includes(mode) && boardingNote(party) && <span className="goal floor" data-boarding>{boardingNote(party)}</span>}
          {GROUP_MODES.includes(mode) && openIncident(party, mode) && <span className="goal floor" data-incident={openIncident(party, mode)!.id}>{incidentNote(party, openIncident(party, mode)!)}</span>}
          {mode === 'kereta' && !mission.done && mission.index > 1 && <span className="goal floor" data-ticket>{ticketLine()}</span>}
          {mode in ROOMING && roomingNote(party, ROOMING[mode].hotel) && <span className="goal floor" data-rooming>{roomingNote(party, ROOMING[mode].hotel)}</span>}
          {(mode === 'miqat' || (mode === 'zamzam' && ihram !== 'NOT_PREPARED')) && <span className="goal floor" data-ihram={ihram}>Status ihram: {IHRAM_LABEL[ihram]}</span>}
          {zone === 'makkah' && <span className="goal floor">{FLOOR_NAME[floorNow]}{hnav && !step && <button className="nav-cancel" onClick={() => set({ hnav: null })}>Batalkan</button>}</span>}
          {guide && goalDist >= 0 && <span className="goal"><i className="arrow" style={{ transform: `rotate(${goalDir}rad)` }}>↑</i>{Math.round(goalDist)} m</span>}
          {practice && (!guide || hintOn)
            ? <button className="mini-btn" disabled={hintOn} onClick={askHint}>{hintOn ? 'Petunjuk sedang tampil' : 'Butuh petunjuk'}</button>
            : step && <button className="mini-btn" onClick={repeat}>Ulangi penjelasan</button>}
          {waiting && <div className="bar"><i style={{ width: `${Math.min(100, (mission.waited / (step?.waitSec ?? 3)) * 100)}%` }} /></div>}
          {/* eksplorasi interior boleh dilewati oleh pemain yang ingin langsung berlatih manasik (master prompt V3 bagian 11) */}
          {mode === 'interior' && step && <button className="nav-cancel" data-skip="interior" onClick={skipMission}>Lewati eksplorasi</button>}
        </div>
        <div className={askAvailable(mode) ? 'hud-buttons seven' : 'hud-buttons six'}>
          {zone === 'makkah' ? null : mk || isTransit(zone) || isHajiZone(zone)
            ? <button className="icon" aria-label="Dompet dan tas belanja" title="Dompet dan tas belanja" onClick={() => set({ bagOpen: true })}>👜</button>
            : <button className="icon" aria-label="Peta Madinah" title="Peta Madinah (M)" onClick={() => set({ mapOpen: true })}>🗺️</button>}
          {zone === 'makkah' && <button className="icon" aria-label="Peta Masjidil Haram" title="Peta Masjidil Haram (M)" onClick={() => set({ navOpen: true })}>🗺️</button>}
          {askAvailable(mode) && <button className="icon" aria-label="Tanya pembimbing" title="Tanya pembimbing (T)" onClick={() => set({ askOpen: true })}>💬</button>}
          <button className="icon" aria-label="Buku doa" title="Buku doa (B)" onClick={() => set({ bookOpen: true })}>📖</button>
          <button className={voice ? 'icon on' : 'icon'} aria-label="Suara pembimbing" aria-pressed={voice} title="Suara pembimbing" onClick={() => set({ voice: !voice })}>{voice ? '🔊' : '🔇'}</button>
          <button className="icon" aria-label={`Waktu: ${TIME_INFO[tod].label}. Ganti waktu`} title={`Waktu: ${TIME_INFO[tod].label} (ganti)`} onClick={rest}>{TOD_ICON[tod]}</button>
          <button className="icon" aria-label="Ganti kamera" title="Ganti kamera (C)" onClick={() => set({ cam: cam === 'third' ? 'first' : 'third' })}>🎥</button>
          <button className="icon" aria-label="Jeda" title="Jeda (Esc)" onClick={pause}>⏸</button>
        </div>
      </div>
      <button className="wallet" onClick={() => set({ bagOpen: true })} aria-label="Buka dompet dan tas belanja">SAR {balance.toLocaleString('id-ID')}{bagCount ? ` · 👜 ${bagCount}` : ''}</button>
      <MiniMap />
      {step?.id === 'perjalanan' && waiting && <div className="banner">Bus sedang berjalan. Waktu tempuh di permainan dipersingkat.</div>}
      {step?.id === 'shalat' && waiting && <div className="subtitle">Ilustrasi gerakan shalat untuk belajar. Ini bukan pengganti shalat yang sesungguhnya.</div>}
      <AdzanTanda />
      <Subtitle />
      <LiftUi />
      {prompt && !spot && <button className="interact" onClick={interact}>{prompt} <kbd>E</kbd></button>}
      {card && (
        <div className="card dua">
          <span className="label">{card.title}</span>
          <div className="meaning">{card.body}</div>
          {dua && (
            <>
              <div className="arabic" dir="rtl" lang="ar">{dua.arabic}</div>
              <div className="latin">{dua.latin}</div>
              <div className="meaning">{dua.meaning}</div>
              <DuaSource d={dua} />
            </>
          )}
          <button className="card-close" aria-label="Tutup keterangan" onClick={() => set({ card: null })}>×</button>
        </div>
      )}
      <button className="sprint" aria-label="Lari" onPointerDown={() => (input.sprint = true)} onPointerUp={() => (input.sprint = false)} onPointerLeave={() => (input.sprint = false)}>🏃</button>
    </div>
  )
}

/** manifest bus rombongan: nomor kursi, sapaan, dan siapa yang sudah duduk. Nama-nama fiktif */
function Manifest({ party, waiting, note, missing }: { party: Party; waiting: boolean; note: string | null; missing: string | null }) {
  const rows = manifestRows(party), open = party.group.boardingOpen
  return (
    <div className="manifest" data-manifest={rows.filter((r) => r.status === 'duduk').length}>
      <p className="eyebrow">Manifest Bus {TRAVEL_GROUP.vehicle.number}</p>
      <p className="lead">{!open ? (missing ?? 'Rombongan belum berkumpul di halte. Ikuti Tour Leader; boarding dibuka setelah semua hadir.') : waiting ? `${boardingNote(party)}. Bus berangkat setelah semua duduk.` : 'Semua sudah duduk. Pilih tujuan untuk naik; Tour Leader naik paling akhir.'}</p>
      {note && waiting && <p className="note" role="status">{note}</p>}
      <ul>
        {rows.map((r) => <li key={r.id} className={r.status}><b>{r.seat}</b> {r.name} <i>{r.status === 'duduk' ? '✓ duduk' : r.status === 'antre' ? 'antre' : 'belum naik'}</i></li>)}
      </ul>
      <p className="note">Nama rombongan fiktif. Urutan naik adalah penempatan simulasi.</p>
    </div>
  )
}

export function BusMenu() {
  const zone = useGame((s) => s.zone)
  const mode = useGame((s) => s.mode)
  const mission = useGame((s) => s.mission)
  const busTo = useGame((s) => s.busTo)
  const set = useGame((s) => s.set)
  const party = useGame((s) => s.party)
  const busNote = useGame((s) => s.busNote)
  const mz = useGame((s) => s.mm[1])
  // misi rombongan: bus hanya berangkat bila manifest lengkap; di kota jamaah naik satu per satu di dunia
  const grouped = GROUP_MODES.includes(mode) && drawnZone(mode, zone), waiting = grouped && party.group.vehicleRegion !== null && !readyToDepart(party)
  const steps = stepsFor(mode)
  const target = steps && !mission.done ? steps[mission.index].zone : null
  const here: ZoneId = zone === 'city' ? cityStop(mz) : zone
  const haji = isHajiZone(zone), mkTrip = zone === 'makkah' || isMakkahSite(zone)
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">{haji ? 'Halte bus rombongan haji' : mkTrip ? 'Halte bus ziarah sejarah Makkah' : 'Halte bus ziarah'}</p>
        <h2>Pilih tujuan</h2>
        {grouped && <Manifest party={party} waiting={waiting} note={busNote} missing={openIncident(party, mode) ? `${incidentNote(party, openIncident(party, mode)!)}. Boarding dibuka setelah rombongan lengkap.` : null} />}
        <div className="menu-list">
          {(haji ? HAJI_DESTINATIONS : mkTrip ? MK_DESTINATIONS : BUS_DESTINATIONS).filter((z) => z !== here).map((z) => (
            <button key={z} className={z === target ? 'btn primary' : 'btn'} disabled={waiting} onClick={() => busTo(z)}>
              {z === 'city' ? 'Masjid Nabawi' : z === 'makkah' ? 'Masjidil Haram (halte depan hotel)' : ZONES[z].name}{z === target && z !== 'city' ? ' · tujuan misi' : ''}
              {ZONES[z].trip && <small> — {haji || mkTrip ? '' : 'dari Masjid Nabawi '}{ZONES[z].trip}</small>}
            </button>
          ))}
          <button className="btn" onClick={() => set({ busMenu: false })}>Batal</button>
        </div>
        <p className="note">Bus mengikuti rute otomatis. Jarak adalah perkiraan, bukan data resmi.</p>
      </div>
    </div>
  )
}

/** penunjuk lantai lift: angka bergerak dari lantai asal ke lantai tujuan, lalu bunyi tiba */
function LiftIndicator({ from, to, ms }: { from: number; to: number; ms: number }) {
  const [t, setT] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    const id = setInterval(() => setT(Math.min(1, (performance.now() - t0) / (ms * 0.8))), 80)
    return () => clearInterval(id)
  }, [ms])
  useEffect(() => {
    if (t < 1 || AUTOPILOT) return
    // bunyi "ting" saat tiba; diabaikan bila peramban menolak audio
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ac = new AC(), o = ac.createOscillator(), g = ac.createGain()
      o.frequency.value = 880; g.gain.setValueAtTime(0.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.5)
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.5)
      setTimeout(() => void ac.close(), 700)
    } catch { /* tanpa suara */ }
  }, [t])
  return <div className="lift-now" aria-live="polite">{to > from ? '▲' : '▼'} {liftIndicator(from, to, t)}</div>
}

export function TravelOverlay() {
  const travel = useGame((s) => s.travel)
  const zone = useGame((s) => s.zone)
  const finish = useGame((s) => s.finishTravel)
  useEffect(() => {
    if (!travel) return
    const id = setTimeout(finish, AUTOPILOT ? 30 : travel.by === 'bus' ? 3200 : travel.by === 'lift' ? 1400 : 600)
    return () => clearTimeout(id)
  }, [travel, finish])
  if (!travel) return null
  const lift = travel.by !== 'bus'
  // lift hotel: lantai asal dan tujuan untuk penunjuk lantai
  const hotel = travel.by === 'lift' ? hotelOfZone(zone) ?? hotelOfZone(travel.to) : null
  const trip = ZONES[travel.to].trip ?? ZONES[zone].trip
  return (
    <div className="overlay travel">
      <div className="panel">
        <p className="eyebrow">{travel.by === 'lift' ? 'Lift hotel' : travel.by === 'door' ? 'Pintu' : 'Perjalanan bus'}</p>
        <h2>{lift ? (travel.to === 'kamar' ? (travel.by === 'door' ? 'Masuk kamar' : 'Naik ke kamar') : travel.to === 'koridor' ? (travel.by === 'door' ? 'Keluar ke koridor' : 'Naik ke lantai kamar') : travel.to === 'city' && travel.by === 'lift' ? 'Turun ke lobi' : travel.to === 'city' ? 'Tiba di depan hotel' : travel.to === 'zroom' ? 'Masuk kamar' : travel.to === 'zlobby' && travel.by === 'lift' ? 'Turun ke lobi' : `Menuju ${ZONES[travel.to].name}`) : `Menuju ${travel.to === 'city' ? 'Masjid Nabawi' : ZONES[travel.to].name}`}</h2>
        {!lift && trip && <p className="lead">{travel.to === 'city' ? 'Kembali ke kawasan Masjid Nabawi' : travel.to === 'makkah' ? 'Kembali ke pelataran depan hotel Tower Zamzam' : isMakkahSite(travel.to) ? `Letaknya ${trip}` : `Dari Masjid Nabawi ${trip}`}.</p>}
        {hotel && <LiftIndicator from={floorOfZone(hotel, zone)} to={floorOfZone(hotel, travel.to)} ms={1400} />}
        <div className="bar travel-bar"><i /></div>
      </div>
    </div>
  )
}

/** perjalanan antarkota setelah umrah selesai */
export function IntercityScreen() {
  const newGame = useGame((s) => s.newGame)
  const toMenu = useGame((s) => s.toMenu)
  const [by, setBy] = useState<'bus' | 'kereta' | null>(null)
  useEffect(() => {
    // kereta: dimainkan sebagai misi (stasiun, gerbong, stasiun tujuan), bukan layar teks
    if (by === 'kereta') { newGame('kereta'); return }
    if (!by) return
    const id = setTimeout(() => newGame('nabawi'), 3600)
    return () => clearTimeout(id)
  }, [by, newGame])
  if (by) {
    return (
      <div className="overlay travel">
        <div className="panel">
          <p className="eyebrow">Makkah → Madinah</p>
          <h2>{by === 'bus' ? 'Perjalanan bus antarkota' : 'Kereta cepat Haramain'}</h2>
          <p className="lead">Madinah berada kira-kira 450 km di utara Makkah. {by === 'bus' ? 'Dengan bus perjalanan memakan sekitar 5–6 jam.' : 'Dengan kereta cepat perjalanan memakan sekitar 2–3 jam.'} Angka ini perkiraan.</p>
          <div className="bar travel-bar"><i /></div>
        </div>
      </div>
    )
  }
  return (
    <div className="overlay">
      <div className="panel">
        <p className="eyebrow">Setelah umrah</p>
        <h2>Perjalanan ke Madinah</h2>
        <p className="lead">Setelah check-out dari hotel Makkah, rombongan berangkat ke Madinah untuk shalat di Masjid Nabawi dan berziarah. Pilih kendaraan:</p>
        <div className="menu-list">
          <button className="btn primary" onClick={() => setBy('bus')}>🚌 Bus rombongan</button>
          <button className="btn" onClick={() => setBy('kereta')}>🚄 Kereta cepat Haramain</button>
          <button className="btn" onClick={toMenu}>Menu utama</button>
        </div>
        <p className="note">Hotel dan check-out di Makkah belum dimodelkan; bagian itu masuk Fase 3.</p>
      </div>
    </div>
  )
}

const CAT_COLOR: Record<string, string> = { Shalat: '#2f9a55', Ziarah: '#c9a227', Akomodasi: '#3f5a72', Transportasi: '#2f6fd0' }

/** Peta Madinah: semua landmark dengan penanda, keterangan, navigasi dan (di mode jelajah) fast travel */
export function MapScreen() {
  const mode = useGame((s) => s.mode)
  const zone = useGame((s) => s.zone)
  const mm = useGame((s) => s.mm)
  const set = useGame((s) => s.set)
  const teleport = useGame((s) => s.teleport)
  const [sel, setSel] = useState('quba')
  const lm = LANDMARKS.find((l) => l.id === sel) ?? LANDMARKS[0]
  const W = M_WORLD, pad = 60, vb = `${W.x0 - pad} ${W.z0 - pad} ${W.x1 - W.x0 + pad * 2} ${W.z1 - W.z0 + pad * 2}`
  const free = mode === 'madinahFree'
  return (
    <div className="overlay book-overlay">
      <div className="panel map-panel">
        <div className="book-head"><h2>Peta Madinah</h2><button className="btn primary" onClick={() => set({ mapOpen: false })}>Tutup</button></div>
        <div className="map-grid">
          <svg viewBox={vb} className="map-svg" role="img" aria-label="Peta kawasan Masjid Nabawi sampai Masjid Quba">
            <rect x={W.x0 - pad} y={W.z0 - pad} width={W.x1 - W.x0 + pad * 2} height={W.z1 - W.z0 + pad * 2} fill="#cbbf9f" />
            {ROADS.map((r) => <rect key={r.name} x={r.r.x0} y={r.r.z0} width={r.r.x1 - r.r.x0} height={r.r.z1 - r.r.z0} fill="#5a5d64" />)}
            <polyline points={AVENUE.map((p) => p.join(',')).join(' ')} fill="none" stroke="#b98e6a" strokeWidth={26} strokeLinejoin="round" />
            <rect x={PLAZA.x0} y={126} width={PLAZA.x1 - PLAZA.x0} height={54} fill="#e6dfcd" /><rect x={197} y={-110} width={PLAZA.x1 - 197} height={236} fill="#e6dfcd" />
            <polygon points={PLAZA_RING.map((p) => p.join(',')).join(' ')} fill="#f1ebdc" />
            <rect x={MQ.x0} y={MQ.zNorth} width={MQ.x1 - MQ.x0} height={MQ.zWing - MQ.zNorth} fill="#c2a868" />
            <rect x={BAQI.x0} y={BAQI.z0} width={BAQI.x1 - BAQI.x0} height={BAQI.z1 - BAQI.z0} fill="#b39f78" />
            <rect x={QUBA_PLAZA.x0} y={QUBA_PLAZA.z0} width={QUBA_PLAZA.x1 - QUBA_PLAZA.x0} height={QUBA_PLAZA.z1 - QUBA_PLAZA.z0} fill="#f1ebdc" />
            <rect x={QB.x0} y={QB.z0} width={QB.x1 - QB.x0} height={QB.z1 - QB.z0} fill="#c2a868" />
            {LANDMARKS.map((l) => (
              <g key={l.id} onClick={() => setSel(l.id)} style={{ cursor: 'pointer' }}>
                <circle cx={l.map[0]} cy={l.map[1]} r={l.id === sel ? 62 : 44} fill={CAT_COLOR[l.category]} stroke="#fff" strokeWidth={12} strokeDasharray={l.offMap ? '24 16' : undefined} />
              </g>
            ))}
            {zone === 'city' && <circle cx={mm[0]} cy={mm[1]} r={34} fill="#e02b20" stroke="#fff" strokeWidth={10} />}
          </svg>
          <div className="map-side">
            <div className="map-list">
              {LANDMARKS.map((l) => (
                <button key={l.id} className={l.id === sel ? 'btn primary' : 'btn'} onClick={() => setSel(l.id)}>
                  <i className="swatch" style={{ background: CAT_COLOR[l.category] }} />{l.name}<small>{l.category}{l.offMap ? ' · di luar peta, naik bus' : ''}</small>
                </button>
              ))}
            </div>
            <div className="card map-detail">
              <span className="label">{lm.category}</span>
              <b>{lm.name}</b>
              <div className="meaning">{lm.desc}</div>
              {lm.id === 'avenue' && <div className="meaning">Panjang jalur di peta ini {AVENUE_LENGTH.toLocaleString('id-ID')} m (dihitung dari garis OpenStreetMap), kira-kira {WALK_MIN} menit berjalan dengan langkah biasa.</div>}
              <div className="map-actions">
                {lm.sections && <button className="btn" onClick={() => set({ infoId: lm.id })}>Sejarah &amp; keutamaan</button>}
                {lm.zone === 'city' && zone === 'city' && <button className="btn" onClick={() => set({ nav: lm.pos, mapOpen: false })}>Navigasi ke sini</button>}
                {free && <button className="btn" onClick={() => teleport(lm.zone, lm.pos)}>Langsung ke sana</button>}
              </div>
              {lm.offMap && <div className="source">Letak penanda bergaris putus-putus hanya menunjukkan arah, bukan jarak.</div>}
              {!free && <div className="source">Pindah seketika hanya tersedia di mode Jelajah Madinah.</div>}
            </div>
          </div>
        </div>
        <p className="note">Titik merah adalah posisi Anda. Garis cokelat adalah Quba Avenue, jalur pedestrian dari Masjid Nabawi ke Masjid Quba.</p>
      </div>
    </div>
  )
}

const LANG_LABEL: Record<Lang, string> = { id: 'Indonesia', ar: 'العربية', en: 'English' }
/** keterangan sejarah landmark dalam tiga bahasa */
export function InfoScreen() {
  const infoId = useGame((s) => s.infoId)
  const set = useGame((s) => s.set)
  const [lang, setLang] = useState<Lang>('id')
  const lm = LANDMARKS.find((l) => l.id === infoId)
  if (!lm?.sections) return null
  return (
    <div className="overlay book-overlay info-overlay">
      <div className="panel book">
        <div className="book-head"><h2>{lm.name}</h2><button className="btn primary" onClick={() => set({ infoId: null })}>Tutup</button></div>
        <div className="seg lang">
          {(Object.keys(LANG_LABEL) as Lang[]).map((l) => <button key={l} className={l === lang ? 'on' : ''} onClick={() => setLang(l)} lang={l}>{LANG_LABEL[l]}</button>)}
        </div>
        <div dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} className={lang === 'ar' ? 'info-ar' : ''}>
          {lm.sections.map((s) => (
            <section key={s.title.id}>
              <h3>{s.title[lang]}</h3>
              <p className="info-body">{s.body[lang]}</p>
            </section>
          ))}
        </div>
        <p className="note">Teks dan rujukan hadits di halaman ini belum ditinjau ahli. Periksa kembali sebelum dipakai mengajar.</p>
      </div>
    </div>
  )
}

export const TOD_LIST = TIMES

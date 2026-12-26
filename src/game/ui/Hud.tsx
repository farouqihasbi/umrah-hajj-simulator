'use client'
import { ARAHAN } from '../data/arahan'
import { JELAJAH_STEPS } from '../data/jelajah'
import { HARAM_SPOTS } from '../data/haramInfo'
import { facilityById, facilityPrompt } from '../data/haramFacilities'
import { useEffect, useState } from 'react'
import { YAMANI, START_ANGLE } from '../config/world'
import { DUAS, type Dua } from '../data/duas'
import { TOTAL_TRIPS, saiProgress, type SaiState } from '../logic/sai'
import { CHECKPOINTS, TOTAL_LAPS, relAngle, tawafProgress } from '../logic/tawaf'
import { input } from '../input/input'
import { isGuided, useGame, type Phase } from '../state/store'
import { MASAA, MATAF, toMasaa } from '../config/world'
import { navFloor } from '../config/masaaUpper'
import { levelAt } from '../config/fahd'
import { FLOOR_NAME } from '../data/haramNav'
import { DuaSource } from './Review'
import { useHintTimer } from './Learn'
import { callLift, liftDef, type LiftId } from '../logic/haramLift'
import { say, speak, stopSpeaking } from './voice'
import { FAST_X, ritualPace } from '../logic/auto'
import { LangkahBar } from './Langkah'
import { Subtitle } from './Subtitle'
import { StoryChip } from './Journal'
import { COMPANION_LINES, PRAY_ADAB, companionCue, hasCompanion, type CompanionCue } from '../logic/companion'

const TWO_PI = Math.PI * 2
/** kalimat pendamping yang sudah disampaikan pada permainan ini (tiap kalimat cukup sekali, walau HUD dipasang ulang) */
const told = { run: -1, cues: new Set<string>() }
const toldAlready = (run: number, cue: string) => told.run === run && told.cues.has(cue)
/** sudut Rukun Yamani diukur dari garis awal, searah tawaf (0..2π) */
const YAMANI_REL = (relAngle(YAMANI[0], YAMANI[1], START_ANGLE) + TWO_PI) % TWO_PI

function tawafDua(lapAngle: number): Dua {
  const a = ((lapAngle % TWO_PI) + TWO_PI) % TWO_PI
  if (a < 0.22 || a > TWO_PI - 0.08) return DUAS.istilam
  if (a >= YAMANI_REL) return DUAS.yamani
  return DUAS.umum
}
function saiDua(sai: SaiState, inGreen: boolean): Dua {
  const t = sai.lastT ?? 0
  if (t < 0.06) return sai.trips === 0 ? DUAS.safa : DUAS.bukit
  if (t > 0.94) return DUAS.bukit
  return inGreen ? DUAS.hijau : DUAS.saiumum
}

function missionText(phase: Phase, sai: SaiState, stepText = ''): string {
  switch (phase) {
    case 'explore': return stepText || 'Ikuti penanda tujuan'
    case 'toStart': return 'Menuju garis Hajar Aswad untuk memulai tawaf'
    case 'tawaf': return "Tawaf: kelilingi Ka'bah berlawanan arah jarum jam, Ka'bah di kiri Anda"
    case 'maqam': return 'Menuju belakang Maqam Ibrahim untuk shalat dua rakaat'
    case 'zamzam': return 'Menuju tempat minum Zamzam'
    case 'toSafa': return "Menuju Bukit Safa: lewat lorong timur di bawah bangunan, masuk Mas'a, lalu ke selatan"
    case 'sai': return sai.heading === 'marwah' ? "Sa'i: berjalan ke Marwah (utara)" : "Sa'i: berjalan kembali ke Safa (selatan)"
    default: return 'Jelajah bebas di kawasan Masjidil Haram'
  }
}

/** Mode Latihan: tugas tahap ini tanpa arah, hitungan, atau penanda */
function practiceText(phase: Phase): string {
  switch (phase) {
    case 'toStart': return 'Mulailah tawaf dari tempat yang benar'
    case 'tawaf': return 'Kerjakan tawaf sampai selesai. Hitung sendiri putaran Anda'
    case 'maqam': return 'Kerjakan shalat dua rakaat setelah tawaf'
    case 'zamzam': return 'Minum air Zamzam, atau langsung menuju tempat sa\'i'
    case 'toSafa': return "Mulailah sa'i dari tempat yang benar"
    case 'sai': return "Kerjakan sa'i sampai selesai. Hitung sendiri lintasan Anda"
    default: return 'Jelajah bebas di kawasan Masjidil Haram'
  }
}

export function Hud() {
  const mode = useGame((s) => s.mode)
  const phase = useGame((s) => s.phase)
  const tawaf = useGame((s) => s.tawaf)
  const sai = useGame((s) => s.sai)
  const goalDist = useGame((s) => s.goalDist)
  const goalDir = useGame((s) => s.goalDir)
  const near = useGame((s) => s.near)
  const wrongWay = useGame((s) => s.wrongWay)
  const outside = useGame((s) => s.outside)
  const inGreen = useGame((s) => s.inGreen)
  const cam = useGame((s) => s.cam)
  const voice = useGame((s) => s.voice)
  const pause = useGame((s) => s.pause)
  const interact = useGame((s) => s.interact)
  const spot = useGame((s) => s.spot)
  const [liftPhase, liftFloor, liftInd, liftId] = useGame((s) => s.liftView).split('|') as [string, string, string, LiftId]
  const fac = spot?.startsWith('f:') ? facilityById(spot.slice(2)) : undefined
  const fast = useGame((s) => s.fast), autoWalk = useGame((s) => s.autoWalk), autoJog = useGame((s) => s.autoJog), duaPin = useGame((s) => s.duaPin), male = useGame((s) => s.gender !== 'wanita')
  const hnav = useGame((s) => s.hnav), navHint = useGame((s) => s.navHint), floorNow = useGame((s) => levelAt(s.savedY)), navFloorNow = useGame((s) => navFloor(s.savedY))
  const card = useGame((s) => s.card)
  const shoes = useGame((s) => s.shoes)
  const set = useGame((s) => s.set)

  const p: Phase = phase
  useHintTimer()
  // petunjuk (arah, hitungan, doa otomatis, kalimat mutawwif) disembunyikan di Mode Latihan kecuali diminta
  const guide = useGame(isGuided), practice = useGame((s) => s.run.learn === 'latihan' && (s.mode === 'umrah' || s.mode === 'sai'))
  const hintOn = useGame((s) => s.hintOn), askHint = useGame((s) => s.askHint), startHere = useGame((s) => s.startHere), finishHere = useGame((s) => s.finishHere)
  // tombol "mulai dari sini": di pelataran tawaf untuk tawaf, di Mas'a untuk sa'i (Mode Latihan, dan sukarela di jelajah bebas)
  const place = useGame((s) => { const [x, z] = s.mm, r = Math.hypot(x, z), [mx, mz] = toMasaa(x, z); const fl = navFloor(s.savedY); return fl === 1 || fl === 3 ? '' : fl === 0 && r > MATAF.inner && r < MATAF.outer - 5 ? 'mataf' : mx > MASAA.x0 && mx < MASAA.x1 && mz < MASAA.safaZ + 6 && mz > MASAA.marwahZ - 6 ? 'masaa' : '' })
  const atLine = useGame((s) => Math.abs(relAngle(s.mm[0], s.mm[1], START_ANGLE)) < 0.11), atSafa = useGame((s) => toMasaa(s.mm[0], s.mm[1])[1] > MASAA.safaZ - 12)
  const free = mode === 'free' && p === 'done'
  const canStart = (practice && p === 'toStart' && place === 'mataf') || (free && place === 'mataf' && atLine) ? 'tawaf' : (practice && (p === 'toSafa' || p === 'zamzam') && place === 'masaa') || (free && place === 'masaa' && atSafa) ? 'sai' : null
  // misi jelajah: teks dan tombol langkah jalan kaki
  const walkStep = useGame((s) => (s.mode === 'jelajah' && s.phase === 'explore' ? JELAJAH_STEPS[s.mission.index] ?? null : null))
  const mission = guide ? missionText(p, sai, walkStep?.text) : practiceText(p)
  const autoDua = !guide ? null : p === 'tawaf' ? tawafDua(tawaf.lapAngle) : p === 'sai' ? saiDua(sai, inGreen) : p === 'maqam' && near ? DUAS.maqam : p === 'zamzam' && near ? DUAS.zamzam : null
  // doa yang dipilih lewat tombol (Istilam atau Doa) tampil menggantikan doa otomatis selama beberapa detik
  const dua = card ? null : (p === 'tawaf' || p === 'sai') && duaPin && DUAS[duaPin] ? DUAS[duaPin] : autoDua
  useEffect(() => {
    if (!duaPin) return
    const id = setTimeout(() => set({ duaPin: null }), 12000)
    return () => clearTimeout(id)
  }, [duaPin, set])
  /** tampilkan satu doa; bila suara pembimbing menyala, judul dan artinya dibacakan (teks Arab tidak dibacakan mesin) */
  const showDua = (id: string) => { set({ duaPin: id }); const d = DUAS[id]; if (voice && d) speak(`${d.title}. ${d.meaning}`) }
  const pace = ritualPace({ phase: p, male, laps: tawaf.laps, inGreen, autoJog })
  const ritualButtons = (
    <div className="ritual-buttons">
      {guide && <button className={autoWalk ? 'chip on' : 'chip'} aria-pressed={autoWalk} onClick={() => set({ autoWalk: !autoWalk, fast: false })}>{autoWalk ? '✓ ' : ''}Jalan otomatis</button>}
      {guide && <button className={fast ? 'chip on' : 'chip'} data-cepat aria-pressed={fast} onClick={() => set(fast ? { fast: false } : { fast: true, autoWalk: true })}>{fast ? '✓ ' : ''}Percepat {FAST_X}×</button>}
      {male && <button className={autoJog ? 'chip on' : 'chip'} aria-pressed={autoJog} onClick={() => set({ autoJog: !autoJog })}>{autoJog ? '✓ ' : ''}Lari kecil</button>}
      {p === 'tawaf' && <button className="chip" onClick={() => { set({ gestureN: useGame.getState().gestureN + 1 }); showDua('istilam') }}>Istilam</button>}
      <button className="chip" onClick={() => showDua(p === 'tawaf' ? (autoDua === DUAS.yamani ? 'yamani' : 'umum') : inGreen ? 'hijau' : 'saiumum')}>Baca doa</button>
      {mode === 'free' && <button className="chip" onClick={() => set({ phase: 'done', autoWalk: false, wrongWay: false, outside: false, inGreen: false })}>Berhenti</button>}
    </div>
  )
  const hasGoal = guide && p !== 'tawaf' && p !== 'done' && goalDist >= 0

  // pembimbing suara: bacakan misi setiap kali berganti
  // mutawwif pendamping: satu kalimat knowledge base tiap tahap, tampil sebentar di HUD dan ikut dibacakan bila suara menyala
  const companion = useGame((s) => hasCompanion(s.mode, s.role) && isGuided(s)), runId = useGame((s) => s.runId)
  const cue = companion ? companionCue(p, inGreen) : null
  const fresh = cue !== null && !toldAlready(runId, cue)
  const [bubble, setBubble] = useState<CompanionCue | null>(null)
  useEffect(() => {
    if (!cue || toldAlready(runId, cue)) return
    if (told.run !== runId) { told.run = runId; told.cues = new Set() }
    told.cues.add(cue)
    setBubble(cue)
    const id = setTimeout(() => setBubble(null), 14000)
    return () => { clearTimeout(id); setBubble(null) }
  }, [cue, runId])

  // penghalang lembut di saf yang sedang shalat: mutawwif menyampaikan satu kalimat adab (knowledge base, belum ditinjau) dan pemain diminta memutar
  const prayWarnN = useGame((s) => s.prayWarnN)
  const [adab, setAdab] = useState(false)
  useEffect(() => {
    if (!prayWarnN) return
    setAdab(true)
    if (voice) say('Mutawwif', PRAY_ADAB.text)
    const id = setTimeout(() => setAdab(false), 9000)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prayWarnN])

  useEffect(() => {
    if (voice) speak(fresh && cue ? `${mission}. ${COMPANION_LINES[cue].text}` : mission)
    return stopSpeaking
    // `fresh` sengaja tidak menjadi pemicu: kalimat pendamping hanya ikut dibacakan saat tujuan berganti
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice, mission])

  /** bacakan lagi misi dan penjelasan tahap ini, walau suara pembimbing sedang mati */
  const repeat = () => {
    const cueNow = companion ? companionCue(p, inGreen) : null
    if (cueNow) { setBubble(cueNow); setTimeout(() => setBubble((b) => (b === cueNow ? null : b)), 14000) }
    speak(cueNow ? `${mission}. ${COMPANION_LINES[cueNow].text}` : mission)
  }

  return (
    <div className="hud" data-guide={guide ? 1 : 0} data-spot={spot ?? ''} data-card={card ? card.title : ''} data-floor={floorNow} data-lift={`${liftPhase}|${liftFloor}`}>
      <div className="hud-top">
        <div className="card mission">
          <StoryChip />
          <span className="label">Pembimbing</span>
          <b>{mission}</b>
          {hnav && p !== 'tawaf' && p !== 'sai' && (
            <span className="goal floor">Navigasi ke {navHint || 'tujuan'} · {FLOOR_NAME[navFloorNow].toLowerCase()}<button className="nav-cancel" onClick={() => set({ hnav: null })}>Batalkan</button></span>
          )}
          {(hasGoal || (hnav && goalDist >= 0 && p !== 'tawaf' && p !== 'sai')) && (
            <span className="goal"><i className="arrow" style={{ transform: `rotate(${goalDir}rad)` }}>↑</i>{Math.round(goalDist)} m</span>
          )}
          {p !== 'done' && (practice
            ? <button className="mini-btn" disabled={hintOn} onClick={askHint}>{hintOn ? 'Petunjuk sedang tampil' : 'Butuh petunjuk'}</button>
            : <button className="mini-btn" onClick={repeat}>Ulangi penjelasan</button>)}
          {guide && !practice && <LangkahBar />}
        </div>
        <div className="hud-buttons six">
          <button className="icon" aria-label="Peta Masjidil Haram" title="Peta Masjidil Haram (M)" onClick={() => set({ navOpen: true })}>🗺️</button>
          <button className="icon" aria-label="Tanya pembimbing" title="Tanya pembimbing (T)" onClick={() => set({ askOpen: true })}>💬</button>
          <button className="icon" aria-label="Buku doa" title="Buku doa (B)" onClick={() => set({ bookOpen: true })}>📖</button>
          <button className={voice ? 'icon on' : 'icon'} aria-label="Suara pembimbing" aria-pressed={voice} title="Suara pembimbing" onClick={() => set({ voice: !voice })}>{voice ? '🔊' : '🔇'}</button>
          <button className="icon" aria-label="Ganti kamera" title="Ganti kamera (C)" onClick={() => set({ cam: cam === 'third' ? 'first' : 'third' })}>🎥</button>
          <button className="icon" aria-label="Jeda" title="Jeda (Esc)" onClick={pause}>⏸</button>
        </div>
      </div>

      {!guide && (p === 'tawaf' || p === 'sai') && (
        <div className="card laps practice-card">
          <div className="cps">{p === 'tawaf' ? 'Tekan tombol di bawah bila tawaf Anda sudah lengkap' : "Tekan tombol di bawah bila sa'i Anda sudah lengkap"}</div>
          <button className="btn primary" data-finish={p} onClick={finishHere}>{p === 'tawaf' ? 'Tawaf saya selesai' : "Sa'i saya selesai"}</button>
          {ritualButtons}
        </div>
      )}
      {guide && p === 'tawaf' && (
        <div className="card laps" role="status">
          <div className="laps-num"><b>{tawaf.laps}</b> / {TOTAL_LAPS} <span>putaran</span></div>
          <div className="bar"><i style={{ width: `${Math.round(tawafProgress(tawaf) * 100)}%` }} /></div>
          <div className="dots">
            {Array.from({ length: TOTAL_LAPS }, (_, i) => (
              <span key={i} className={i < tawaf.laps ? 'dot done' : i === tawaf.laps ? 'dot cur' : 'dot'}>{i + 1}</span>
            ))}
          </div>
          <div className="cps">Putaran ke-{Math.min(tawaf.laps + 1, TOTAL_LAPS)}: {Array.from({ length: CHECKPOINTS }, (_, i) => (
            <span key={i} className={i < tawaf.checkpoint || (i === 0 && tawaf.lapAngle > 0.05) ? 'cp on' : 'cp'} />
          ))}</div>
          {pace === 'jog' && <div className="cps">Putaran 1–3: laki-laki berlari kecil (ramal)</div>}
          {(tawaf.cutAt ?? null) !== null && <div className="cps warn-text">Putaran ini memotong Hijir Ismail, jadi tidak dihitung</div>}
          {ritualButtons}
        </div>
      )}

      {guide && p === 'sai' && (
        <div className="card laps" role="status">
          <div className="laps-num"><b>{sai.trips}</b> / {TOTAL_TRIPS} <span>lintasan</span></div>
          <div className="bar"><i style={{ width: `${Math.round(saiProgress(sai) * 100)}%` }} /></div>
          <div className="dots">
            {Array.from({ length: TOTAL_TRIPS }, (_, i) => (
              <span key={i} className={i < sai.trips ? 'dot done' : i === sai.trips ? 'dot cur' : 'dot'}>{i + 1}</span>
            ))}
          </div>
          <div className="cps">Lintasan ke-{Math.min(sai.trips + 1, TOTAL_TRIPS)}: {sai.heading === 'marwah' ? 'Safa → Marwah' : 'Marwah → Safa'}</div>
          {ritualButtons}
        </div>
      )}

      {adab && (
        <div className="banner guide" data-cue="shalat">
          <b>Mutawwif</b>{PRAY_ADAB.text}
          <span>Memutarlah lewat belakang saf atau lewat lorong.<small>materi belum ditinjau pembimbing manasik</small></span>
        </div>
      )}
      {bubble && !adab && (
        <div className="banner guide" data-cue={bubble}>
          <b>Mutawwif</b>{COMPANION_LINES[bubble].text}
          <span><button className="nav-cancel" onClick={() => set({ askOpen: true })}>Tanya mutawwif</button><small>materi belum ditinjau pembimbing manasik</small></span>
        </div>
      )}
      {wrongWay && p === 'tawaf' && <div className="banner warn">Arah salah. Berbaliklah: Ka&apos;bah harus berada di sebelah kiri Anda.</div>}
      {outside && p === 'tawaf' && <div className="banner">Anda di luar pelataran tawaf. Hitungan dijeda sampai Anda kembali.</div>}
      {wrongWay && p === 'sai' && <div className="banner warn">Anda menjauhi tujuan lintasan ini. Tujuan: {sai.heading === 'marwah' ? 'Marwah (utara)' : 'Safa (selatan)'}.</div>}
      {outside && p === 'sai' && <div className="banner">Anda di luar lintasan Mas&apos;a. Hitungan dijeda sampai Anda kembali.</div>}
      {guide && inGreen && p === 'sai' && !wrongWay && <div className="banner green">{ARAHAN.lampuHijau.body}</div>}

      <Subtitle />
      {canStart && !card && <button className="interact" data-start={canStart} onClick={startHere}>{canStart === 'tawaf' ? (free ? 'Coba tawaf dari sini' : 'Mulai tawaf dari sini') : free ? "Coba sa'i dari sini" : "Mulai sa'i dari sini"}</button>}
      {near && p === 'explore' && walkStep?.kind === 'interact' && <button className="interact" onClick={interact}>{walkStep.prompt ?? 'Lanjut'} <kbd>E</kbd></button>}
      {near && (p === 'maqam' || p === 'zamzam') && !canStart && (
        <button className="interact" onClick={interact}>{p === 'maqam' ? 'Shalat dua rakaat' : 'Minum air Zamzam'} <kbd>E</kbd></button>
      )}

      {spot === 'lift' && !(Number(liftFloor) === floorNow && liftPhase === 'open') && (
        <button className="interact" onClick={interact}>{liftPhase === 'moving' || (Number(liftFloor) !== floorNow && liftPhase !== 'closed') ? `Lift sedang menuju · ${liftInd}` : 'Panggil lift'} <kbd>E</kbd></button>
      )}
      {spot === 'lift' && Number(liftFloor) === floorNow && liftPhase === 'open' && <div className="interact lift-hint" role="status">Pintu lift terbuka. Masuk ke kabin.</div>}
      {spot === 'liftIn' && (
        <div className="lift-panel" role="group" aria-label="Panel lift">
          <span className="lift-ind" aria-live="polite">{liftInd}</span>
          {liftDef(liftId).floors.map((name, f) => (
            <button key={name} className={Number(liftFloor) === f && liftPhase !== 'moving' ? 'on' : ''} disabled={liftPhase === 'moving' || Number(liftFloor) === f} onClick={() => callLift(f, liftId)}>{name}</button>
          ))}
          <small>{liftPhase === 'moving' ? 'Lift bergerak…' : liftPhase === 'closing' ? 'Pintu menutup…' : 'Pilih lantai tujuan'}</small>
        </div>
      )}
      {fac && !card && <button className="interact" onClick={interact}>{facilityPrompt(fac, shoes)} <kbd>E</kbd></button>}
      {spot && spot !== 'lift' && spot !== 'liftIn' && !fac && !card && <button className="interact" onClick={interact}>Baca: {HARAM_SPOTS.find((x) => x.id === spot)?.label} <kbd>E</kbd></button>}
      {card && !dua && (
        <div className="card dua">
          <span className="label">{card.title}</span>
          <div className="meaning" style={{ whiteSpace: 'pre-line' }}>{card.body}</div>
          {card.book && <button className="nav-cancel" onClick={() => set({ card: null, bookOpen: true })}>Buka buku doa</button>}
          {card.go?.map((x) => <button key={x.to + x.label} className="nav-cancel" onClick={() => set({ card: null, hnav: { to: x.to } })}>{x.label}</button>)}
          {card.dua && DUAS[card.dua] && (
            <>
              <div className="arabic" dir="rtl" lang="ar">{DUAS[card.dua].arabic}</div>
              <div className="latin">{DUAS[card.dua].latin}</div>
              <div className="meaning">{DUAS[card.dua].meaning}</div>
              <DuaSource d={DUAS[card.dua]} />
            </>
          )}
          <button className="card-close" aria-label="Tutup keterangan" onClick={() => set({ card: null })}>×</button>
        </div>
      )}

      {dua && (
        <div className="card dua">
          <span className="label">{dua.title}</span>
          <div className="arabic" dir="rtl" lang="ar">{dua.arabic}</div>
          <div className="latin">{dua.latin}</div>
          <div className="meaning">{dua.meaning}</div>
          <DuaSource d={dua} />
        </div>
      )}

      <button className="sprint" aria-label="Lari" onPointerDown={() => (input.sprint = true)} onPointerUp={() => (input.sprint = false)} onPointerLeave={() => (input.sprint = false)}>🏃</button>
    </div>
  )
}

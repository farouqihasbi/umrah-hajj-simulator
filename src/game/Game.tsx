'use client'
import { AdzanLayar, AdzanSuara } from './ui/Adzan'
import { prayRig } from './logic/prayBarrier'
import { Wardrobe } from './ui/Wardrobe'
import { useEffect, useState } from 'react'
import { bindKeyboard, camRig } from './input/input'
import { CreateCharacter } from './ui/CreateCharacter'
import { TalkPanel } from './ui/Talk'
import { RoleSelect } from './ui/RoleSelect'
import { ManagerScreen } from './ui/Manager'
import { HaramNavScreen } from './ui/HaramNav'
import { GameCanvas } from './render/GameCanvas'
import { AUTOPILOT } from './render/Player'
import { MODES, QUALITY, isMadinah, readDevice, useGame, type Mode, type Quality, type TimeOfDay } from './state/store'
import { TOOL_SAVE, isToolLink } from './config/alatUji'
import { BusMenu, InfoScreen, IntercityScreen, MadinahHud, TravelOverlay } from './ui/MadinahUi'
import { MapScreen } from './ui/PetaMadinah'
import { BagScreen, ShopScreen, SuitcaseScreen } from './ui/ShopUi'
import { CheckInScreen, LiftPanel } from './ui/HotelUi'
import { MiqatScreen } from './ui/Miqat'
import { FilmBab } from './ui/FilmBab'
import { JourneyScreen } from './ui/Journey'
import { AskPanel } from './ui/Ask'
import { JournalScreen } from './ui/Journal'
import { PracticeScreen } from './ui/Practice'
import { companionStats } from './render/haram/Companion'
import { partyStats } from './render/people/PartyNpcs'
import { ikutJamSaudi, jamUji, suasanaSaudi } from './logic/suasana'
import { boarded, groupStatus } from './logic/group'
import { GROUP_MODES, boardingLog, placeAt } from './logic/boarding'
import { storyProgress } from './logic/story'
import { askAvailable } from './logic/ask'
import { nextChapter } from './logic/journey'
import { BaggageScreen } from './ui/ArrivalUi'
import { ZONES, isTransit, type ZoneId } from './data/madinahMission'
import { Controls } from './ui/Controls'
import { Hud } from './ui/Hud'
import { CertificateScreen } from './ui/Certificate'
import { CompleteScreen, DuaBook, MainMenu, PauseMenu, TawafDoneScreen } from './ui/Menus'
import { TahallulScreen, tahallulTrail } from './ui/Tahallul'
import { trailText } from './logic/tahallul'
import { ReportScreen } from './ui/Report'
import { SpecScreen, Unsupported } from './ui/Spec'
import { LangkahScreen } from './ui/Langkah'
import { startOffline } from './ui/Offline'
import { HaidScreen, LearnMenu, MistakeScreen, PanduanScreen } from './ui/Learn'

/** zona dari alamat alat uji; yang tidak dikenal diabaikan */
/** posisi tetap, dipakai di luar uji main */
const DIAM: [number, number, number] = [0, 0, 0]
const zoneOf = (z: string | null): ZoneId => (z && Object.keys(ZONES).includes(z) ? (z as ZoneId) : useGame.getState().zone)

/** `tujuan`: tombol yang ditekan di halaman pembuka (ui/beranda) */
export default function Game({ tujuan = 'menu' }: { tujuan?: 'menu' | 'belajar' | 'jelajah' }) {
  const screen = useGame((s) => s.screen)
  const bookOpen = useGame((s) => s.bookOpen)
  const certOpen = useGame((s) => s.certOpen)
  const laps = useGame((s) => s.tawaf.laps)
  const trips = useGame((s) => s.sai.trips)
  const phase = useGame((s) => s.phase)
  const mode = useGame((s) => s.mode)
  const busMenu = useGame((s) => s.busMenu)
  const travel = useGame((s) => s.travel)
  const mStep = useGame((s) => s.mission.index)
  const zone = useGame((s) => s.zone)
  // hanya untuk tulisan uji main: posisi berubah beberapa kali per detik, jadi di luar uji komponen ini tidak ikut digambar ulang karenanya
  const pos = useGame((s) => (AUTOPILOT ? s.mm : DIAM))
  const savedY = useGame((s) => s.savedY)
  const saldo = useGame((s) => s.wallet.balance)
  const mapOpen = useGame((s) => s.mapOpen)
  const infoId = useGame((s) => s.infoId)
  const shopOpen = useGame((s) => s.shopOpen)
  const suitOpen = useGame((s) => s.suitOpen)
  const wardOpen = useGame((s) => s.wardOpen)
  const bagOpen = useGame((s) => s.bagOpen)
  const claimOpen = useGame((s) => s.claimOpen)
  const luggage = useGame((s) => s.luggage)
  const checkOpen = useGame((s) => s.checkOpen), liftOpen = useGame((s) => s.liftOpen), stayRoom = useGame((s) => s.stay?.room ?? '-'), miqatOpen = useGame((s) => s.miqatOpen), ihram = useGame((s) => s.ihram), journeyOpen = useGame((s) => s.journeyOpen), bab = useGame((s) => s.journey.done.length)
  // suasana mengikuti jam Arab Saudi, diperbarui tiap dua menit supaya siang dan malam berganti perlahan; uji main otomatis tetap memakai waktu yang tetap
  const runId = useGame((s) => s.runId), ikut = useGame((s) => s.todAuto) && ikutJamSaudi(mode) && !AUTOPILOT
  useEffect(() => {
    if (!ikut) { useGame.setState({ jam: null }); return }
    const cek = () => { const kini = new Date(), d = jamUji(new URLSearchParams(window.location.search).get('jam'), kini) ?? kini; useGame.setState({ tod: suasanaSaudi(d), jam: d.getTime() }) }
    cek(); const id = setInterval(cek, 120000); return () => clearInterval(id)
  }, [ikut, mode, runId])
  // tunggu state tersimpan dimuat dari localStorage sebelum menggambar
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setReady(true)
    // tautan alat uji memakai simpanan sendiri: catatan dan progres pemain tidak tertimpa
    if (isToolLink(window.location.search)) useGame.persist.setOptions({ name: TOOL_SAVE })
    const st = useGame.getState()
    // selalu buka di menu; sesi sebelumnya dilanjutkan lewat tombol "Lanjutkan"
    st.set({ screen: 'menu', wrongWay: false, outside: false, inGreen: false, near: false, bookOpen: false, certOpen: false, goal: null, goalDist: -1, busMenu: false, travel: null, prompt: null, card: null, mapOpen: false, infoId: null, nav: null, shopOpen: null, suitOpen: false, wardOpen: false, bagOpen: false, claimOpen: false, checkOpen: false, liftOpen: false, sub: null, askOpen: false, journalOpen: false, practiceOpen: false, mistake: null, hintOn: false, guideOpen: null, learnOpen: false, reportOpen: false })
    const auto = new URLSearchParams(window.location.search).get('autopilot')
    // alat uji: ?kualitas=lite|low|medium|high memilih kualitas; ?spek=1 membuka halaman spesifikasi
    const kl = new URLSearchParams(window.location.search).get('kualitas')
    if (kl && kl in QUALITY) useGame.setState({ quality: kl as Quality })
    if (new URLSearchParams(window.location.search).get('spek')) useGame.setState({ specOpen: true })
    if (AUTOPILOT) st.newGame(auto === 'kereta' ? 'kereta' : auto === 'ziarahmk' ? 'ziarahMk' : auto === 'ziarahmd' ? 'ziarahMd' : auto === 'miqat' ? 'miqat' : auto === 'zamzam' ? 'zamzam' : auto === 'mw' ? 'mwHaram' : auto === 'tl' ? 'tlQuba' : auto === 'interior' ? 'interior' : auto === 'jelajah' ? 'jelajah' : auto === 'hari1' ? 'hari1' : auto === 'haji' ? 'haji' : auto === 'sai' ? 'sai' : auto === 'madinah' ? 'madinah' : auto === 'nabawi' ? 'nabawi' : auto === 'quba' || auto === 'qubabus' ? 'quba' : auto === 'belanja' ? 'belanja' : auto === 'jeddah' ? 'tibaJed' : auto === 'medinah' ? 'tibaMed' : 'umrah')
    // uji main `?autopilot=utuh` (Belajar), `utuhlatihan` dan `latihan`: umrah utuh dari miqat, atau umrah saja di Mode Latihan
    if (auto === 'utuh' || auto === 'utuhlatihan') useGame.getState().startUmrah(auto === 'utuh' ? 'belajar' : 'latihan')
    if (auto === 'latihan') useGame.getState().setLearn('latihan')
    // uji main `?autopilot=journey`: delapan bab perjalanan dijalankan berturut-turut dari bab 1
    if (auto === 'journey') { st.resetJourney(); useGame.getState().startChapter('c1') }
    // alat uji: ?tap=1 menekan tombol interaksi sekali setelah dunia dimuat (untuk memeriksa lift, kartu informasi, dialog)
    const tapAt = Number(new URLSearchParams(window.location.search).get('tap'))
    if (tapAt) setTimeout(() => useGame.getState().interact(), tapAt > 1 ? tapAt : 6000)
    // alat uji: ?char=1 membuka layar Buat Karakter (?char=wanita memilih karakter wanita)
    const ch = new URLSearchParams(window.location.search).get('char')
    // alat uji: ?perjalanan=1 membuka daftar bab; ?perjalanan=3 menandai tiga bab pertama selesai
    const pj = Number(new URLSearchParams(window.location.search).get('perjalanan'))
    if (pj) useGame.setState({ journeyOpen: true, journey: { active: false, current: null, done: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'].slice(0, pj > 1 ? pj : 0) } })
    // alat uji: ?role=1 membuka layar pemilihan peran; ?asrole=explorer memilih peran untuk sesi ini
    if (new URLSearchParams(window.location.search).get('role')) useGame.setState({ roleOpen: true })
    const asRole = new URLSearchParams(window.location.search).get('asrole')
    if (asRole === 'manager') useGame.setState({ role: 'manager', mgrOpen: new URLSearchParams(window.location.search).get('dasbor') === '1' })
    if (asRole === 'explorer' || asRole === 'tourleader' || asRole === 'mutawwif') useGame.setState({ role: asRole })
    // alat uji: ?hair=pendek|sedang|botak memilih model rambut pemain
    const hs = new URLSearchParams(window.location.search).get('hair')
    if (hs === 'ikal' || hs === 'pendek' || hs === 'sedang' || hs === 'botak') useGame.setState({ avatar: { ...useGame.getState().avatar, hairStyle: hs } })
    // alat uji: ?hijab=pendek|sedang|panjang memilih model hijab pemain
    const hj = new URLSearchParams(window.location.search).get('hijab')
    if (hj === 'pendek' || hj === 'sedang' || hj === 'panjang') useGame.setState({ avatar: { ...useGame.getState().avatar, hijabStyle: hj } })
    // alat uji: ?acc=ransel,tas memasang ransel dan/atau tas tangan pada karakter pemain
    const acc = new URLSearchParams(window.location.search).get('acc')
    if (acc) useGame.setState({ avatar: { ...useGame.getState().avatar, backpack: acc.includes('ransel'), handbag: acc.includes('tas') } })
    if (ch) useGame.setState({ charOpen: true, ...(ch === 'wanita' ? { gender: 'wanita' as const } : {}) })
    // uji main `?autopilot=auto`: umrah penuh dengan fitur jalan otomatis menyala
    if (auto === 'auto') useGame.setState({ autoWalk: true })
    // alat uji: ?spawn=x,z[&mode=...][&zone=...][&tod=...|&jam=17.45] langsung memulai di titik itu
    const q = new URLSearchParams(window.location.search), sp = q.get('spawn')?.split(',').map(Number)
    if (sp && sp.length === 2 && sp.every(Number.isFinite)) {
      const m = q.get('mode')
      st.newGame(MODES.includes(m as Mode) ? (m as Mode) : 'free')
      useGame.setState({ savedPos: [sp[0], sp[1]], savedY: Number(q.get('y')) || 0, zone: zoneOf(q.get('zone')), tod: (q.get('tod') as TimeOfDay) ?? 'siang', todAuto: q.has('jam'), ...(q.get('prep') ? { prepIhram: true } : {}), ...(q.get('open') === 'bagasi' ? { claimOpen: true } : q.get('open') === 'lemari' ? { wardOpen: true } : q.get('open') === 'checkin' ? { checkOpen: true } : q.get('open') === 'miqat' ? { miqatOpen: true } : q.get('open') === 'lift' ? { liftOpen: true } : q.get('open') ? { shopOpen: q.get('open') } : {}), ...(q.get('gender') === 'wanita' ? { gender: 'wanita' as const } : q.get('gender') === 'pria' ? { gender: 'pria' as const } : {}), ...(q.get('wear') ? { wear: q.get('wear') as string } : {}), ...(q.get('phase') ? { phase: q.get('phase') as 'tawaf' } : {}), ...(q.get('koper') ? { stamped: true, luggage: true } : {}), ...(q.get('nav') ? { hnav: { to: q.get('nav') as string } } : {}), ...(q.get('peta') ? { navOpen: true } : {}) })
    }
    // alat uji: ?bab=7 memulai bab ke-7 perjalanan berbab (bab sebelumnya ditandai selesai); bersama ?spawn=x,z pemain diletakkan di titik itu
    const babNo = Number(q.get('bab')), babIds = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']
    if (babNo >= 1 && babNo <= babIds.length) {
      useGame.setState({ journey: { active: false, current: null, done: babIds.slice(0, babNo - 1) } })
      useGame.getState().startChapter(babIds[babNo - 1])
      if (sp && sp.length === 2 && sp.every(Number.isFinite)) useGame.setState({ savedPos: [sp[0], sp[1]], zone: zoneOf(q.get('zone')) })
    }
    // alat uji: ?film=2 membuka layar film pembuka bab ke-2
    const fl = Number(q.get('film'))
    if (fl >= 1 && fl <= babIds.length) { useGame.setState({ journey: { active: false, current: null, done: babIds.slice(0, fl - 1) } }); useGame.getState().bukaBab(babIds[fl - 1]) }
    // alat uji: ?langkah=5 melompat ke langkah misi ke-5 (mulai dari 0); ?open=bus membuka menu halte
    const lk = Number(q.get('langkah'))
    if (q.get('langkah') && Number.isInteger(lk) && lk >= 0) useGame.setState({ mission: { ...useGame.getState().mission, index: lk }, ...(GROUP_MODES.includes(useGame.getState().mode) ? { party: placeAt(useGame.getState().party, useGame.getState().zone) } : {}) })
    if (q.get('open') === 'bus') useGame.setState({ busMenu: true })
    // alat uji: ?bicara=npc:J07 | sopir | resepsionis:zamzam membuka percakapan itu
    if (q.get('bicara')) useGame.setState({ talk: q.get('bicara') })
    // alat uji: ?open=checkin|lift butuh data menginap, jadi check-in dijalankan dulu di zona itu
    if (q.get('open') === 'checkin' || q.get('stay')) useGame.getState().checkInAt(useGame.getState().zone)
    // alat uji: ?ihram=READY_FOR_IHRAM mengatur status ritual; ?mstep=5 mengatur langkah misi
    if (q.get('layar') === 'tahallul') { st.newGame(q.get('mode') === 'sai' ? 'sai' : 'umrah'); useGame.setState({ screen: 'tahallul', phase: 'tahallul', ...(q.get('gender') === 'wanita' ? { gender: 'wanita' as const } : q.get('gender') === 'pria' ? { gender: 'pria' as const } : {}) }) }
    // alat uji: ?learn=latihan, ?salah=<id kesalahan>, ?panduan=umum|haid, ?utuh=1 (layar pilihan), ?layar=haid, ?layar=tawafDone
    if (q.get('learn') === 'latihan') useGame.getState().setLearn('latihan')
    if (q.get('salah')) useGame.getState().err(q.get('salah')!)
    if (q.get('panduan')) useGame.setState({ guideOpen: q.get('panduan') === 'haid' ? 'haid' : 'umum' })
    if (q.get('utuh')) useGame.setState({ learnOpen: true, ...(q.get('gender') === 'wanita' ? { gender: 'wanita' as const } : {}) })
    if (q.get('layar') === 'haid') useGame.setState({ screen: 'haid', mode: 'keMakkah' })
    if (q.get('layar') === 'tawafDone') useGame.setState({ screen: 'tawafDone' })
    if (q.get('voice')) useGame.setState({ voice: true })
    if (q.get('tanya')) useGame.setState({ askOpen: true })
    if (q.get('latihan')) useGame.setState({ practiceOpen: true, ...(q.get('gender') === 'wanita' ? { gender: 'wanita' as const } : {}) })
    if (q.get('jurnal')) useGame.setState({ journalOpen: true, ...(q.get('jurnal') === 'isi' ? { learned: ['tahallul', 'ihram'], asked: ['miqat-apa', 'tl-kumpul', 'tahallul-apa'], notes: 'Tanya pembimbing: jadwal manasik berikutnya.' } : {}) })
    if (q.get('ihram')) useGame.setState({ ihram: q.get('ihram') as 'IN_IHRAM' })
    if (q.get('mstep')) useGame.setState({ mission: { ...useGame.getState().mission, index: Number(q.get('mstep')) } })
    return bindKeyboard({
      escape: () => { const s = useGame.getState(); if (s.screen === 'film') s.mulaiBab(); else if (s.azanOpen) s.set({ azanOpen: false }); else if (s.mistake) s.set({ mistake: null }); else if (s.specOpen) s.set({ specOpen: false }); else if (s.reportOpen) s.set({ reportOpen: false }); else if (s.stepsOpen) s.set({ stepsOpen: false }); else if (s.guideOpen) s.set({ guideOpen: null }); else if (s.learnOpen) s.set({ learnOpen: false }); else if (s.journalOpen) s.set({ journalOpen: false }); else if (s.bookOpen && s.practiceOpen) s.set({ bookOpen: false }); else if (s.practiceOpen) s.set({ practiceOpen: false }); else if (s.askOpen) s.set({ askOpen: false }); else if (s.journeyOpen) s.set({ journeyOpen: false }); else if (s.checkOpen || s.liftOpen || s.miqatOpen) s.set({ checkOpen: false, liftOpen: false, miqatOpen: false }); else if (s.shopOpen || s.suitOpen || s.wardOpen || s.bagOpen || s.claimOpen) s.set({ shopOpen: null, suitOpen: false, wardOpen: false, bagOpen: false, claimOpen: false }); else if (s.navOpen) s.set({ navOpen: false }); else if (s.talk) s.set({ talk: null }); else if (s.infoId) s.set({ infoId: null }); else if (s.mapOpen) s.set({ mapOpen: false }); else if (s.bookOpen) s.set({ bookOpen: false }); else if (s.certOpen) s.set({ certOpen: false }); else if (s.charOpen) s.set({ charOpen: false }); else if (s.roleOpen) s.set({ roleOpen: false }); else if (s.mgrOpen) s.set({ mgrOpen: false }); else if (s.screen === 'playing') s.pause(); else if (s.screen === 'paused') s.unpause() },
      cam: () => { const s = useGame.getState(); s.set({ cam: s.cam === 'third' ? 'first' : 'third' }) },
      interact: () => useGame.getState().interact(),
      map: () => { const s = useGame.getState(); if (s.screen === 'playing' && (!isMadinah(s.mode) || s.zone === 'makkah') && !s.travel && !s.bookOpen) { s.set({ navOpen: !s.navOpen }); return } if (s.screen === 'playing' && isMadinah(s.mode) && s.mode !== 'haji' && !isTransit(s.zone) && !s.travel && !s.busMenu) s.set({ mapOpen: !s.mapOpen }) },
      book: () => { const s = useGame.getState(); if (s.screen === 'playing' || s.screen === 'menu') s.set({ bookOpen: !s.bookOpen }) },
      // I = tas dan dompet (mode yang punya dompet); J = jadwal, ditampilkan di layar jeda
      bag: () => { const s = useGame.getState(); if (s.screen === 'playing' && isMadinah(s.mode) && !s.travel && !s.busMenu && !s.mapOpen) s.set({ bagOpen: !s.bagOpen }) },
      ask: () => { const s = useGame.getState(); if (s.askOpen) s.set({ askOpen: false }); else if (s.screen === 'playing' && askAvailable(s.mode) && !s.travel && !s.busMenu && !s.mapOpen && !s.navOpen && !s.bookOpen && !s.talk && !s.infoId && !s.shopOpen && !s.suitOpen && !s.wardOpen && !s.bagOpen && !s.claimOpen && !s.checkOpen && !s.liftOpen && !s.miqatOpen && !s.journalOpen) s.set({ askOpen: true }) },
      schedule: () => { const s = useGame.getState(); if (s.screen === 'playing') s.pause(); else if (s.screen === 'paused') s.unpause() },
    })
  }, [])

  const askOpen = useGame((s) => s.askOpen)
  const journalOpen = useGame((s) => s.journalOpen)
  const practiceOpen = useGame((s) => s.practiceOpen)
  const paham = useGame((s) => s.learned.join(',') || '-')
  const cerita = useGame((s) => storyProgress({ journey: s.journey, mode: s.mode, missionIndex: s.mission.index, missionDone: s.mission.done, phase: s.phase, ihram: s.ihram }).done)
  const stepsOpen = useGame((s) => s.stepsOpen), reportOpen = useGame((s) => s.reportOpen), specOpen = useGame((s) => s.specOpen), mistake = useGame((s) => s.mistake), guideOpen = useGame((s) => s.guideOpen), learnOpen = useGame((s) => s.learnOpen), keliru = useGame((s) => Object.keys(s.run.mistakes).join(',') || '-')
  const azanOpen = useGame((s) => s.azanOpen), talk = useGame((s) => s.talk), navOpen = useGame((s) => s.navOpen), roleOpen = useGame((s) => s.roleOpen), mgrOpen = useGame((s) => s.mgrOpen)
  // pengaturan pemain: kepekaan kamera dan ukuran teks
  const sens = useGame((s) => s.sens), textSize = useGame((s) => s.textSize), charOpen = useGame((s) => s.charOpen)
  // sesudah penataan awal di atas, yang selalu kembali ke menu; pemain yang sudah punya progres tidak dipindahkan dari sana
  useEffect(() => { const s = useGame.getState(); if (tujuan === 'belajar') s.set({ learnOpen: true }); else if (tujuan === 'jelajah' && !s.hasSave()) s.explore('haram') }, [tujuan])
  useEffect(() => { startOffline() }, [])
  useEffect(() => { camRig.sens = sens }, [sens])
  useEffect(() => { document.documentElement.style.fontSize = `${Math.round(16 * textSize)}px` }, [textSize])

  // mode uji: lewati layar antar-tahap secara otomatis
  useEffect(() => {
    if (!AUTOPILOT) return
    const s = useGame.getState()
    // layar tahallul ditempuh lewat langkah-langkahnya oleh TahallulScreen sendiri (lihat autoTahallul), tidak dilompati di sini
    if (screen === 'tawafDone') s.continueAfterTawaf()
    if (infoId) s.set({ infoId: null })
    // perjalanan berbab: begitu satu bab selesai, uji main lanjut ke bab berikutnya
    if (screen === 'complete' && s.journey.active) { const n = nextChapter(s.journey); if (n) s.startChapter(n.id) }
  }, [screen, infoId])

  if (!ready) return <div className="loading"><img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} />Memuat…</div>
  // peramban tanpa grafis 3D (`?webgl=tidak` = alat uji)
  if (!readDevice().webgl2 || new URLSearchParams(window.location.search).get('webgl') === 'tidak') return <Unsupported />
  const playing = screen === 'playing' && !azanOpen && !talk && !navOpen && !bookOpen && !busMenu && !travel && !mapOpen && !infoId && !shopOpen && !suitOpen && !wardOpen && !bagOpen && !claimOpen && !checkOpen && !liftOpen && !miqatOpen && !askOpen && !journalOpen && !mistake && !guideOpen && !reportOpen && !stepsOpen
  return (
    <main className="game">
      <GameCanvas />
      <AdzanSuara aktif={!AUTOPILOT} />
      {playing && <Controls />}
      {playing && <div className="brand-chip"><img src="/assets/brand/kloterin-light.svg" alt="kloterin" width={632} height={150} /></div>}
      {playing && (isMadinah(mode) ? <MadinahHud /> : <Hud />)}
      {screen === 'playing' && busMenu && <BusMenu />}
      {screen === 'playing' && <TravelOverlay />}
      {screen === 'intercity' && <IntercityScreen />}
      {screen === 'playing' && mapOpen && isMadinah(mode) && <MapScreen />}
      {infoId && <InfoScreen />}
      {screen === 'playing' && talk && <TalkPanel key={talk} />}
      {screen === 'playing' && navOpen && <HaramNavScreen />}
      {screen === 'playing' && askOpen && <AskPanel />}
      {screen === 'playing' && shopOpen && <ShopScreen key={shopOpen} />}
      {screen === 'playing' && suitOpen && <SuitcaseScreen />}
      {screen === 'playing' && wardOpen && <Wardrobe />}
      {screen === 'playing' && bagOpen && <BagScreen />}
      {screen === 'playing' && claimOpen && <BaggageScreen />}
      {screen === 'playing' && checkOpen && <CheckInScreen />}
      {screen === 'playing' && liftOpen && <LiftPanel />}
      {screen === 'playing' && miqatOpen && <MiqatScreen />}
      {screen === 'menu' && !bookOpen && !certOpen && !charOpen && !roleOpen && !mgrOpen && !journeyOpen && !journalOpen && !practiceOpen && !learnOpen && <MainMenu />}
      {screen === 'menu' && learnOpen && <LearnMenu />}
      {screen === 'menu' && practiceOpen && !journalOpen && <PracticeScreen />}
      {screen === 'menu' && journeyOpen && !journalOpen && <JourneyScreen />}
      {screen === 'menu' && mgrOpen && <ManagerScreen />}
      {screen === 'menu' && roleOpen && <RoleSelect />}
      {screen === 'menu' && charOpen && <CreateCharacter />}
      {screen === 'menu' && certOpen && <CertificateScreen />}
      {screen === 'film' && <FilmBab />}
      {screen === 'paused' && <PauseMenu />}
      {screen === 'tawafDone' && <TawafDoneScreen />}
      {screen === 'tahallul' && <TahallulScreen />}
      {screen === 'haid' && <HaidScreen />}
      {screen === 'complete' && <CompleteScreen />}
      {bookOpen && <DuaBook />}
      {stepsOpen && <LangkahScreen />}
      {reportOpen && <ReportScreen />}
      {specOpen && <SpecScreen />}
      {azanOpen && <AdzanLayar />}
      {guideOpen && <PanduanScreen key={`panduan-${guideOpen}`} />}
      {mistake && <MistakeScreen key={`salah-${mistake}`} />}
      {journalOpen && <JournalScreen />}
      {AUTOPILOT && <div id="autotest" hidden>{`laps=${laps} trips=${trips} phase=${phase} screen=${screen} step=${mStep} zone=${zone} pos=${Math.round(pos[0])},${Math.round(pos[1])} y=${savedY} saldo=${saldo} koper=${luggage ? 1 : 0} kamar=${stayRoom} ihram=${ihram} bab=${bab} keliru=${keliru} cerita=${cerita} pendamping=${!companionStats.seen ? '-' : companionStats.breach ? 'langgar' : 'ok'} tahallul=${trailText(tahallulTrail.current)} paham=${paham} shalat=${useGame.getState().prayWarnN}/${prayRig.list.length} rombongan=${partyStats.shown} npc=${useGame.getState().nearNpc ?? '-'} tl=${partyStats.lead ? `${partyStats.lead[0].toFixed(1)},${partyStats.lead[1].toFixed(1)}` : '-'} duduk=${boarded(useGame.getState().party).length} bus=${groupStatus(useGame.getState().party)} berangkat=${boardingLog.departs} bantu=${boardingLog.helped} bicara=${boardingLog.talk || '-'}`}</div>}
    </main>
  )
}

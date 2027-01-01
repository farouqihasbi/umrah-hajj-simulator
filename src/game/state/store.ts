import { startQuality, type DeviceFacts } from '../logic/device'
import { awalTahap, belumLengkap, bisaPindah, type LangkahId } from '../logic/langkah'
import { arahanCard } from '../data/arahan'
import { SAVE_KEY } from '../config/build'
import { TIMES, type TimeOfDay } from '../config/timeOfDay'
import type { OutfitPreset } from '../logic/outfit'
import { DEFAULT_AVATAR, type Avatar } from '../render/people/look'
import { boardCard } from '../data/haramBoard'
import { facilityAction, facilityById } from '../data/haramFacilities'
import { HARAM_SPOTS } from '../data/haramInfo'
import { JELAJAH_START } from '../data/jelajah'
import { EXPLORER_PLACES, emptyProgress, mark, type RoleId, type RoleProgress } from '../logic/roles'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { MASAA, MASAA_MID_X, fromMasaa, toMasaa } from '../config/world'
import { AP_SPAWN } from '../config/airport'
import { HOTEL_START, ZONES, stepsFor, type ZoneId } from '../data/madinahMission'
import { MIQAT_STEPS } from '../data/miqat'
import { newTag } from '../logic/arrival'
import { HOTELS, hotelOfZone } from '../data/hotels'
import { ZAMZAM_START } from '../data/zamzam'
import { INTERIOR } from '../data/interior'
import { type Stay } from '../logic/hotel'
import { ROOMING, stayFor, type HotelId } from '../logic/rooming'
import { MK_STOP } from '../config/makkahSites'
import { ihramNext, type IhramEvent, type IhramState } from '../logic/ihram'
import type { Azan } from '../logic/adzan'
import { SAVE_VERSION, ZIARAH, ZIARAH_CHAPTER, canStart, carriesWallet, chapterById, completeChapter, ihramForChapter, migrateSave, newJourney, newLearning, type Journey } from '../logic/journey'
import { BUS } from '../config/airport'
import { earned, newCertificate, type Certificate } from '../logic/certificate'
import { GROUP_MODES, arriveAt, boardAll, boardingLog, departWithPlayer, drawnZone, stopAt } from '../logic/boarding'
import { MEET, excursionParty, miqatParty, partyForChapter, partyForJourney, type Party } from '../logic/group'
import { migrateParty } from '../logic/partySave'
import { PRODUCTS, SHOP } from '../data/shop'
import { newMission, type MissionState } from '../logic/mission'
import { checkout, newWallet, pack, type CartLine, type CheckoutResult, type Wallet } from '../logic/shop'
import { newSai, type SaiState } from '../logic/sai'
import { newTawaf, type TawafState } from '../logic/tawaf'
import type { SubLine } from '../logic/subtitle'
import { addMistake, checkpointOf, claimSai, claimStart, claimTawaf, guided, newRun, rewindSai, rewindTawaf, safeRun, type CheckpointId, type LearnMode, type Run } from '../logic/learn'
import { MAQAM_PRAY, SPAWN, START_ANGLE, ZAMZAM_STAND } from '../config/world'
import { relAngle } from '../logic/tawaf'

/** `haid` = latihan mengambil keputusan saat haid, di antara tiba di Makkah dan umrah (hanya bila dipilih di menu) */
export type Screen = 'menu' | 'playing' | 'paused' | 'tawafDone' | 'tahallul' | 'complete' | 'intercity' | 'haid' | 'film'
/** umrah = alur lengkap; sai = latihan sa'i; free = jelajah Makkah; madinah = misi ziarah; madinahFree = jelajah Madinah */
export const MODES = ['umrah', 'sai', 'free', 'madinah', 'madinahFree', 'quba', 'belanja', 'makkahFree', 'tibaJed', 'tibaMed', 'haji', 'hari1', 'interior', 'tlQuba', 'mwHaram', 'zamzam', 'miqat', 'keMakkah', 'kereta', 'ziarahMk', 'ziarahMd', 'nabawi', 'jelajah'] as const
export type Mode = (typeof MODES)[number]
/** `explore` = berjalan kaki mengikuti langkah misi (mode `jelajah`: sebelum tawaf dan setelah tahallul) */
export type Phase = 'explore' | 'toStart' | 'tawaf' | 'maqam' | 'zamzam' | 'toSafa' | 'sai' | 'tahallul' | 'done'
/** `lite` = Sangat ringan, untuk HP yang masih tersendat di Rendah */
export type Quality = 'lite' | 'low' | 'medium' | 'high'
export type CamMode = 'third' | 'first'
export { TIMES, type TimeOfDay } from '../config/timeOfDay'

/** `crowd` = ukuran kerumunan umum (jalan, lobi, bandara); `haram` = jamaah di Masjidil Haram; `nabawi` = jamaah yang duduk dan salat di ruang salat Masjid Nabawi */
export const QUALITY: Record<Quality, { dpr: number; shadows: boolean; crowd: number; haram: number; nabawi: number; label: string }> = {
  lite: { dpr: 0.75, shadows: false, crowd: 60, haram: 110, nabawi: 40, label: 'Sangat ringan' },
  low: { dpr: 1, shadows: false, crowd: 60, haram: 150, nabawi: 70, label: 'Rendah' },
  medium: { dpr: 1.5, shadows: true, crowd: 140, haram: 420, nabawi: 220, label: 'Sedang' },
  high: { dpr: 2, shadows: true, crowd: 260, haram: 700, nabawi: 360, label: 'Tinggi' },
}

export const PHASE_LABEL: Record<Phase, string> = {
  explore: 'berjalan kaki mengikuti penanda', toStart: 'menuju Hajar Aswad', tawaf: 'tawaf', maqam: 'Maqam Ibrahim', zamzam: 'Zamzam',
  toSafa: 'menuju Safa', sai: "sa'i", tahallul: 'tahallul', done: 'selesai',
}
/** misi kedatangan: bandara → bus → hotel */
export const isArrival = (m: Mode) => m === 'tibaJed' || m === 'tibaMed'
/** mode yang memakai dunia berzona (Madinah, serta Makkah dengan mal dan hotel) */
export const isMadinah = (m: Mode) => m === 'nabawi' || m === 'kereta' || m === 'ziarahMk' || m === 'ziarahMd' || m === 'keMakkah' || m === 'miqat' || m === 'zamzam' || m === 'madinah' || m === 'madinahFree' || m === 'quba' || m === 'belanja' || m === 'makkahFree' || m === 'haji' || m === 'hari1' || m === 'interior' || m === 'tlQuba' || m === 'mwHaram' || isArrival(m)
/** mode Madinah yang punya misi berlangkah */
export const hasMission = (m: Mode) => m === 'jelajah' || m === 'kereta' || m === 'ziarahMk' || m === 'ziarahMd' || m === 'nabawi' || m === 'keMakkah' || m === 'miqat' || m === 'zamzam' || m === 'haji' || m === 'hari1' || m === 'interior' || m === 'tlQuba' || m === 'mwHaram' || m === 'madinah' || m === 'quba' || m === 'belanja' || isArrival(m)

/** kartu keterangan; `book` menambah tombol buku doa, `go` menambah tombol navigasi ke simpul peta Masjidil Haram */
export interface Card { title: string; body: string; dua?: string; book?: boolean; go?: { to: string; label: string }[] }
interface GameState {
  screen: Screen
  mode: Mode
  phase: Phase
  tawaf: TawafState
  sai: SaiState
  /** posisi terakhir pemain [x,z] untuk melanjutkan */
  savedPos: [number, number] | null
  /** titik tujuan saat ini (penanda cahaya hijau) */
  goal: [number, number] | null
  /** jarak ke tujuan (m); -1 = tidak ada tujuan */
  goalDist: number
  /** arah tujuan relatif arah kamera (radian, 0 = lurus, + = kanan) */
  goalDir: number
  /** pemain cukup dekat untuk berinteraksi */
  near: boolean
  outside: boolean
  wrongWay: boolean
  inGreen: boolean
  quality: Quality
  /** batasi 30 gambar per detik supaya HP tidak cepat panas dan boros baterai */
  cap30: boolean
  /** pesan "tampilan disederhanakan" untuk HP pas-pasan sudah ditutup */
  specSeen: boolean
  specOpen: boolean
  /** kualitas boleh diturunkan sendiri bila FPS di bawah target; mati bila pemain memilih kualitasnya */
  qualityAuto: boolean
  cam: CamMode
  voice: boolean
  /** karakter pemain */
  gender: 'pria' | 'wanita'
  /** pilihan busana wanita dan skala tinggi badan pemain */
  wear: string
  bodyH: number
  /** pilihan di layar Buat Karakter */
  avatar: Avatar
  charOpen: boolean
  /** peran yang dipilih, progres tiap peran (terpisah), dan layar pemilihan peran */
  role: RoleId
  progress: RoleProgress
  roleOpen: boolean
  /** peran Travel Manager: dasbor terbuka dan pengaturan paket contoh (tersimpan di perangkat) */
  mgrOpen: boolean
  mgr: { pkg: string; cap: number; buses: number; seats: number; assign: Record<number, { tl: string; mw: string }> }
  markTask: (id: string) => void
  /** percakapan NPC yang sedang terbuka (kunci TALKS) */
  talk: string | null
  /** peran Tour Leader: jumlah anggota rombongan yang berada di dekat pemain */
  group: { near: number; total: number }
  /** NPC rombongan beridentitas yang sedang berada di dekat pemain (id di data/npc.ts); null bila tidak ada. Tidak disimpan */
  nearNpc: string | null
  /** alasan bus rombongan belum berangkat (menu halte); null = tidak ada */
  busNote: string | null
  /** kejadian jamaah terpisah/bantuan (V12 fase J) yang sudah terjadi di permainan ini, supaya tidak terulang; tidak disimpan */
  incidentsDone: string[]
  /** titik informasi di sekitar Ka'bah yang sedang berada dalam jangkauan (kunci HARAM_SPOTS), 'lift' (di depan pintu lift), 'liftIn' (di dalam kabin), atau fasilitas ('f:' + id di data/haramFacilities.ts) */
  spot: string | null
  /** keadaan lift Masjidil Haram untuk HUD: 'fase|lantai kabin|tulisan indikator|id lift terdekat' (logic/haramLift.ts) */
  liftView: string
  /** rak tempat sandal dititipkan (id fasilitas) dan hitungan minum Zamzam (memicu klip minum pada pemain) */
  shoes: string | null
  drinkN: number
  /** hitungan duduk di bangku istirahat (memicu klip duduk pada pemain) */
  sitN: number
  /** bertambah tiap kali pemain tertahan penghalang lembut di saf yang sedang shalat (logic/prayBarrier.ts); HUD menampilkan kalimat adab mutawwif */
  prayWarnN: number
  /** misi ditutup lewat tombol lewati, bukan diselesaikan */
  skipped: boolean
  /** jalan otomatis saat tawaf dan sa'i; lari kecil otomatis (laki-laki); doa yang ditampilkan lewat tombol; hitungan isyarat istilam */
  autoWalk: boolean
  /** jalan otomatis dipercepat (logic/auto.ts, FAST_X) */
  fast: boolean
  autoJog: boolean
  duaPin: string | null
  gestureN: number
  /** peta Masjidil Haram terbuka; navigasi aktif (id simpul tujuan); teks petunjuk; pilihan rute tanpa eskalator */
  navOpen: boolean
  hnav: { to: string } | null
  navHint: string
  navAccess: boolean
  /** kepekaan putar kamera (0.6 pelan, 1 sedang, 1.5 cepat) dan skala ukuran teks antarmuka */
  sens: number
  textSize: number
  /** jamaah lain lebih sedikit; sisi layar untuk joystick */
  sepi: boolean
  joySide: 'kiri' | 'kanan'
  bookOpen: boolean
  /** sertifikat latihan manasik terakhir; null = belum pernah menyelesaikan umrah */
  cert: Certificate | null
  certOpen: boolean
  /** bertambah setiap permainan baru agar pemain dipasang ulang */
  runId: number
  // ---------- Madinah ----------
  zone: ZoneId
  mission: MissionState
  tod: TimeOfDay
  /** suasana mengikuti jam Arab Saudi (logic/suasana.ts); mati bila pemain memilih waktu sendiri, menyala lagi di permainan baru */ todAuto: boolean
  /** saat (ms) yang sedang digambar bila mengikuti jam Arab Saudi; null = suasana pilihan pemain atau waktu cerita */ jam: number | null
  /** teks tombol interaksi (misi atau titik interaksi bebas) */
  prompt: string | null
  /** tujuan saat ini adalah halte bus */
  viaBus: boolean
  /** bertambah setiap tombol interaksi ditekan; dibaca pemain Madinah */
  tap: number
  card: Card | null
  busMenu: boolean
  travel: { to: ZoneId; by: 'bus' | 'lift' | 'door'; arrive?: [number, number] } | null
  // ---------- belanja ----------
  wallet: Wallet
  keycard: boolean
  /** data menginap setelah check-in (hotel, kamar, lantai, teman sekamar contoh); layar check-in dan panel lift; lampu kamar */
  stay: Stay | null
  /** status ritual ihram (terpisah dari busana dan dari langkah misi), layar panduan miqat, dan peristiwa manasik */
  ihram: IhramState
  /** perjalanan umrah berbab: bab yang sedang dimainkan dan yang sudah selesai; layar daftar bab */
  journey: Journey
  journeyOpen: boolean
  /** data belajar dan pengaturan suara (skema simpanan versi 2; lihat `Learning` di logic/journey.ts) */
  learned: string[]
  asked: string[]
  notes: string
  subs: boolean
  subSize: number
  voiceVol: number
  azanVol: number
  /** adzan yang sedang berkumandang; null = tidak ada (ui/Adzan.tsx) */
  azan: Azan | null
  /** layar lafaz adzan */ azanOpen: boolean
  /** penggal subtitle yang sedang tampil (teks yang sedang dibacakan suara pembimbing); null = tidak ada */
  sub: SubLine | null
  /** panel tanya pembimbing terbuka */
  askOpen: boolean
  /** jurnal perjalanan terbuka (bisa dari menu utama, layar jeda, atau saat bermain) */
  journalOpen: boolean
  /** layar latihan manasik terbuka (dari menu utama) */
  practiceOpen: boolean
  /** rombongan NPC penting: state tiap NPC dan ringkasan rombongan (skema simpanan versi 4; lihat logic/group.ts) */
  party: Party
  startChapter: (id: string) => void
  /** mulai bab lewat layar film pembukanya; permainannya baru berjalan sesudah `mulaiBab` */
  bukaBab: (id: string) => void
  mulaiBab: () => void
  resetJourney: () => void
  miqatOpen: boolean
  ihramDo: (e: IhramEvent) => void
  /** setelah misi miqat: lanjut ke check-in hotel Makkah dengan status ihram tetap */
  continueToMakkah: () => void
  checkOpen: boolean
  liftOpen: boolean
  roomLight: boolean
  /** check-in di hotel yang memiliki zona itu: kartu kamar dan data menginap */
  checkInAt: (zone: string) => void
  /** toko atau rumah makan yang layarnya sedang terbuka */
  shopOpen: string | null
  suitOpen: boolean
  /** lemari pakaian di kamar hotel: layar terbuka, kain ihram dipakai sebagai persiapan (pria, bukan status ihram), set busana tersimpan */
  wardOpen: boolean
  prepIhram: boolean
  presets: OutfitPreset[]
  bagOpen: boolean
  /** pesanan makanan yang sudah dibayar dan menunggu di meja */
  meal: string[] | null
  fed: boolean
  // ---------- kedatangan ----------
  /** paspor sudah diperiksa di imigrasi */
  stamped: boolean
  /** koper sedang dibawa pemain */
  luggage: boolean
  /** nomor label bagasi pemain */
  tag: number
  claimOpen: boolean
  /** ketinggian lantai pemain saat disimpan */
  savedY: number
  /** posisi dan arah pandang untuk mini-map */
  mm: [number, number, number]
  /** tujuan navigasi bebas yang dipilih dari peta */
  nav: [number, number] | null
  mapOpen: boolean
  /** landmark yang keterangannya sedang dibuka */
  infoId: string | null
  hasSave: () => boolean
  newGame: (mode: Mode) => void
  resume: () => void
  pause: () => void
  unpause: () => void
  toMenu: () => void
  tawafDone: () => void
  continueAfterTawaf: () => void
  interact: () => void
  saiDone: () => void
  doTahallul: () => void
  travelTo: (to: ZoneId, by?: 'bus' | 'lift' | 'door', arrive?: [number, number]) => void
  /** naik bus dari halte. Di misi rombongan bus hanya berangkat bila manifest lengkap; bila belum, alasannya ditaruh di `busNote` dan hasilnya false */
  busTo: (to: ZoneId) => boolean
  buy: (shop: string, lines: CartLine[], paid?: number) => CheckoutResult
  eat: () => void
  packItem: (product: string, qty: number) => void
  finishTravel: () => void
  rest: () => void
  /** pindah seketika (fast travel mode jelajah) */
  teleport: (zone: ZoneId, pos: [number, number]) => void
  missionDone: () => void
  // ---------- cara belajar umrah (logic/learn.ts) ----------
  /** permainan umrah berjalan: mode belajar atau latihan, alur utuh, kesalahan dan petunjuk yang dibuka */
  run: Run
  /** kesalahan yang penjelasannya sedang tampil (id di data/kesalahan.ts) */
  mistake: string | null
  /** Mode Latihan: petunjuk sedang dibuka sementara */
  hintOn: boolean
  /** panduan pria dan wanita terbuka; `haid` langsung ke bagian haid */
  guideOpen: 'umum' | 'haid' | null
  /** layar pilihan "Umrah utuh" (Belajar, Latihan, Jelajah) di menu utama */
  learnOpen: boolean
  /** layar "Lapor masalah" */
  reportOpen: boolean
  /** panel "Langkah umrah" */
  stepsOpen: boolean
  /** Mode Belajar: langsung ke awal satu tahap umrah; tahap yang dilompati dihitung belum dikerjakan */
  pindahTahap: (id: LangkahId) => void
  /** mulai umrah utuh dari miqat sampai tahallul */
  startUmrah: (learn: LearnMode, haid?: boolean) => void
  /** ganti mode belajar/latihan di tengah permainan */
  setLearn: (learn: LearnMode) => void
  /** catat satu kesalahan dan buka penjelasannya bila perlu */
  err: (id: string) => void
  /** Mode Latihan: tampilkan petunjuk sementara (dicatat) */
  askHint: () => void
  /** Mode Latihan dan jelajah: pemain menyatakan mulai tawaf atau sa'i dari tempat ia berdiri */
  startHere: () => void
  /** Mode Latihan dan jelajah: pemain menyatakan tawaf atau sa'inya selesai */
  finishHere: () => void
  /** alur utuh: berpindah dari satu bagian ke bagian berikutnya tanpa layar menu */
  flowNext: () => void
  /** kembali ke titik terakhir tahap ini; putaran, lintasan dan langkah yang sudah selesai tidak hilang */
  backToCheckpoint: () => void
  /** lewati misi: langsung ke layar pilihan lanjutan; progres misi TIDAK dicatat selesai, tetapi bab perjalanan tetap berlanjut */
  skipMission: () => void
  /** peran Explorer: langsung menuju satu tempat (kunci EXPLORER_PLACES) */
  explore: (place: string) => void
  set: (p: Partial<GameState>) => void
}

/** bab selesai: progres bab bertambah dan rombongan NPC berpindah ke keadaan awal bab berikutnya; di luar perjalanan berbab tidak ada yang berubah */
const chapterEnd = (s: { journey: Journey; mode: Mode; party: Party }): { journey: Journey; party: Party } => {
  const journey = completeChapter(s.journey, s.mode)
  // misi rombongan menggerakkan state NPC di tengah misi, jadi sesudahnya rombongan dikembalikan ke keadaan awal bab berikutnya
  return { journey, party: journey === s.journey && !GROUP_MODES.includes(s.mode) && !(s.mode in ROOMING) ? s.party : partyForJourney({ ...journey, active: false }) }
}
const HAJI_TOD: Record<string, TimeOfDay> = { mina: 'sore', arafah: 'siang', muzdalifah: 'malam', jamarat: 'pagi' }
/** di lintasan Mas'a, dan di ujung Safa (kerangka dunia) */
const inMasaa = (x: number, z: number) => { const [mx, mz] = toMasaa(x, z); return mx >= MASAA.x0 && mx <= MASAA.x1 && mz <= MASAA.safaZ + 12 && mz >= MASAA.marwahZ - 12 }
const atSafa = (x: number, z: number) => toMasaa(x, z)[1] >= MASAA.safaZ - 12
/** alur umrah utuh berhenti di antara dua bagian (bagian sebelumnya selesai, berikutnya belum dimulai) */
const betweenParts = (s: { run: Run; mode: Mode; mission: MissionState }) => s.run.flow && s.mission.done && (s.mode === 'miqat' || s.mode === 'keMakkah')
/** kemampuan perangkat yang diberitahukan peramban; hanya dibaca, tidak disimpan atau dikirim */
export function readDevice(): DeviceFacts {
  if (typeof window === 'undefined') return { webgl2: true, phone: false }
  const n = navigator as unknown as { deviceMemory?: number; hardwareConcurrency?: number }
  return { webgl2: hasWebgl2(), phone: window.innerWidth < 820 || 'ontouchstart' in window, memory: n.deviceMemory, cores: n.hardwareConcurrency }
}
let _gl2: boolean | null = null
function hasWebgl2() {
  if (_gl2 === null) try {
    const gl = document.createElement('canvas').getContext('webgl2')
    _gl2 = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext() // konteks percobaan langsung dilepas: jumlahnya di HP terbatas
  } catch { _gl2 = false }
  return _gl2
}
const DEVICE = readDevice()
const transient = {
  goal: null, goalDist: -1, goalDir: 0, near: false, outside: false, wrongWay: false, inGreen: false, bookOpen: false, certOpen: false,
  prompt: null, viaBus: false, card: null, talk: null, group: { near: 0, total: 0 }, nearNpc: null, busNote: null, spot: null, liftView: 'closed|1|D|barat|1', drinkN: 0, sitN: 0, prayWarnN: 0, skipped: false, autoWalk: false, fast: false, duaPin: null, navOpen: false, hnav: null, navHint: '', busMenu: false, travel: null, nav: null, mapOpen: false, infoId: null, shopOpen: null, suitOpen: false, wardOpen: false, bagOpen: false, claimOpen: false, checkOpen: false, liftOpen: false, miqatOpen: false, journeyOpen: false, sub: null, askOpen: false, journalOpen: false, practiceOpen: false,
  mistake: null, hintOn: false, guideOpen: null, learnOpen: false, reportOpen: false, stepsOpen: false, specOpen: false,
}

/** letak titik kembali tiap tahap umrah di dunia */
const CHECKPOINT_POS: Record<CheckpointId, [number, number]> = {
  gerbang: SPAWN, hajar: [Math.cos(START_ANGLE) * 20, -Math.sin(START_ANGLE) * 20], maqam: MAQAM_PRAY, zamzam: ZAMZAM_STAND,
  safa: fromMasaa(MASAA_MID_X, MASAA.safaZ - 3), marwah: fromMasaa(MASAA_MID_X, MASAA.marwahZ + 3),
}
/** tempat berdiri saat pindah tahap: tawaf sedikit sebelum garis Hajar Aswad, selebihnya di titik kembali tahap itu */
const TAHAP_POS: Record<Exclude<LangkahId, 'ihram'>, [number, number]> = {
  tawaf: [Math.cos(START_ANGLE - 0.4) * 24, -Math.sin(START_ANGLE - 0.4) * 24], maqam: CHECKPOINT_POS.hajar, zamzam: CHECKPOINT_POS.maqam, sai: CHECKPOINT_POS.safa, tahallul: CHECKPOINT_POS.marwah,
}
/** petunjuk boleh tampil: selalu di Mode Belajar, dan hanya sementara (tombol "Butuh petunjuk") di Mode Latihan */
export const isGuided = (s: { run: Run; mode: string; hintOn: boolean; mission: MissionState }): boolean => guided(s.run, s.mode, s.hintOn, s.mode === 'miqat' ? MIQAT_STEPS[s.mission.index]?.id : undefined)

/** simpanan rusak tidak boleh mengunci permainan: field yang jenisnya keliru, tempat dan mode yang tidak dikenal kembali ke nilai bawaan */
function safeSave<T extends { mode: Mode; phase: Phase; zone: ZoneId; savedPos: [number, number] | null }>(saved: unknown, now: T, first: T): T {
  const kind = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)
  const base = first as Record<string, unknown>
  const s = { ...now, ...Object.fromEntries(Object.entries(saved ?? {}).filter(([k, v]) => base[k] == null || kind(v) === kind(base[k]))) } as T
  if (!MODES.includes(s.mode)) { s.mode = first.mode; s.phase = first.phase }
  if (!Object.keys(ZONES).includes(s.zone)) { s.zone = first.zone; s.savedPos = null }
  return s
}

/** keadaan bawaan, dicatat saat simpanan pertama kali dimuat */
let defaults: GameState | undefined
export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      screen: 'menu',
      mode: 'umrah',
      phase: 'toStart',
      tawaf: newTawaf(),
      sai: newSai(),
      savedPos: null,
      ...transient,
      quality: startQuality(DEVICE),
      cap30: DEVICE.phone,
      specSeen: false,
      qualityAuto: true,
      cam: 'third',
      voice: false,
      gender: 'pria',
      wear: 'krem',
      bodyH: 1,
      avatar: DEFAULT_AVATAR,
      charOpen: false,
      autoJog: true,
      prepIhram: false,
      presets: [],
      gestureN: 0,
      role: 'jamaah',
      progress: emptyProgress(),
      roleOpen: false,
      mgrOpen: false,
      mgr: { pkg: '', cap: 4, buses: 1, seats: 45, assign: {} },
      markTask: (id) => set((s) => ({ progress: mark(s.progress, 'manager', id) })),
      navAccess: false,
      sens: 1,
      sepi: false,
      joySide: 'kiri',
      textSize: 1,
      cert: null,
      runId: 0,
      zone: 'city',
      mission: newMission(),
      tod: 'siang', todAuto: true, jam: null,
      tap: 0,
      mm: [0, 0, 0],
      wallet: newWallet(),
      keycard: false,
      shoes: null,
      stay: null,
      roomLight: true,
      ihram: 'NOT_PREPARED',
      journey: newJourney(),
      ...newLearning(),
      azan: null, azanOpen: false,
      party: partyForJourney(newJourney()),
      incidentsDone: [],
      run: newRun(),
      startUmrah: (learn, haid = false) => {
        get().newGame('miqat')
        set((s) => ({ run: newRun({ learn, flow: true, haid: haid && s.gender === 'wanita' }) }))
      },
      setLearn: (learn) => set((s) => ({ run: { ...s.run, learn }, hintOn: false })),
      err: (id) => set((s) => { const r = addMistake(s.run, id); return { run: r.run, ...(r.show ? { mistake: id } : {}) } }),
      askHint: () => set((s) => (s.hintOn ? {} : { hintOn: true, run: { ...s.run, hints: s.run.hints + 1 } })),
      startHere: () => {
        const s = get(), [x, z] = s.mm
        if (s.screen !== 'playing') return
        if (s.phase === 'toStart' || (s.mode === 'free' && s.phase === 'done' && !inMasaa(x, z))) {
          if (claimStart(relAngle(x, z, START_ANGLE)) === 'mulai') set({ phase: 'tawaf', tawaf: newTawaf(), wrongWay: false, outside: false })
          else get().err('mulaiTawaf')
        } else if (s.phase === 'toSafa' || s.phase === 'zamzam' || (s.mode === 'free' && s.phase === 'done')) {
          if (!inMasaa(x, z)) return
          if (atSafa(x, z)) set({ phase: 'sai', sai: newSai(), near: false, wrongWay: false, outside: false })
          else get().err('mulaiMarwah')
        }
      },
      finishHere: () => {
        const s = get()
        if (s.phase === 'tawaf') { const c = claimTawaf(s.tawaf); if (c === 'selesai') get().tawafDone(); else get().err(c) }
        else if (s.phase === 'sai') { const c = claimSai(s.sai); if (c === 'selesai') get().saiDone(); else get().err(c) }
      },
      flowNext: () => {
        const { run, mode, ihram, gender, screen } = get()
        const go = (m: Mode, st: IhramState, card: Card) => { get().newGame(m); set({ run, ihram: st, card }) }
        if (mode === 'miqat') go('keMakkah', ihram, { title: 'Di dalam bus ke Makkah', body: 'Anda sudah berihram (simulasi). Perjalanan ke Makkah dilanjutkan bersama rombongan. Cari kursi Anda.' })
        else if (mode === 'keMakkah' && run.haid && gender === 'wanita' && screen !== 'haid') set({ screen: 'haid' })
        else go('umrah', 'UMRAH_IN_PROGRESS', { title: 'Di pelataran Masjidil Haram', body: 'Rombongan sudah masuk Masjidil Haram. Talbiyah dibaca sampai tawaf dimulai. Tawaf dimulai sejajar sudut Hajar Aswad.', dua: 'masuk' })
      },
      backToCheckpoint: () => {
        const s = get(), id = isMadinah(s.mode) ? null : checkpointOf(s.phase, s.sai)
        const base = { ...transient, screen: 'playing' as Screen, savedY: 0, runId: s.runId + 1 }
        if (id) { set({ ...base, savedPos: CHECKPOINT_POS[id], tawaf: s.phase === 'tawaf' ? rewindTawaf(s.tawaf) : s.tawaf, sai: s.phase === 'sai' ? rewindSai(s.sai) : s.sai }); return }
        // misi berlangkah: tujuan langkah sebelumnya bila di tempat yang sama, selain itu titik masuk tempat itu
        const steps = stepsFor(s.mode, s.gender === 'wanita'), prev = steps?.slice(0, s.mission.index).reverse().find((q) => q.zone === s.zone && q.route.length > 0)
        const pos = prev ? prev.route[prev.route.length - 1] : isMadinah(s.mode) ? ZONES[s.zone].spawn : SPAWN
        set({ ...base, mission: { ...s.mission, wp: 0, waited: 0, zone: '' }, savedPos: pos })
      },
      pindahTahap: (id) => {
        const s = get()
        if (id === 'ihram' || !bisaPindah(s.mode, s.run.learn, id)) return
        const a = awalTahap(id, s.tawaf, s.sai)
        set({ ...transient, ...a, screen: id === 'tahallul' ? 'tahallul' : 'playing', savedY: 0, runId: s.runId + 1, savedPos: TAHAP_POS[id] })
      },
      startChapter: (id) => {
        const s = get(), c = chapterById(id)
        if (!c || !canStart(s.journey, id)) return
        // barang bawaan terbawa dari bab sebelumnya; status ihram mengikuti tahap perjalanan, bukan tempat atau pakaian
        const wallet = carriesWallet(s.journey) ? s.wallet : null
        s.newGame(c.mode as Mode)
        // simpanan lama yang sudah menyelesaikan Quba pada urutan lama: bab Ziarah dimulai dari lobi, langsung menuju langkah sesudah Quba
        const skipQuba = id === ZIARAH_CHAPTER && !!s.journey.qubaDone && !s.journey.done.includes(id)
        set({ journey: { ...s.journey, active: true, current: id }, party: partyForChapter(id), ihram: ihramForChapter(id), ...(wallet ? { wallet } : {}), ...(skipQuba ? { zone: 'city' as ZoneId, savedPos: HOTEL_START, mission: { ...newMission(), index: ZIARAH.afterQuba } } : {}) })
      },
      bukaBab: (id) => { const s = get(); if (!canStart(s.journey, id)) return; s.startChapter(id); set({ screen: 'film' }) },
      mulaiBab: () => set((s) => (s.screen === 'film' ? { screen: 'playing' } : {})),
      resetJourney: () => set({ journey: newJourney(), party: partyForJourney(newJourney()) }),
      ihramDo: (e) => set((s) => ({ ihram: ihramNext(s.ihram, e) })),
      continueToMakkah: () => { const keep = get().ihram; get().newGame('zamzam'); set({ ihram: keep }) },
      checkInAt: (zone) => set((s) => { const h = hotelOfZone(zone); return h ? { keycard: true, stay: stayFor(h.id as HotelId, s.avatar.name, s.gender === 'wanita') } : { keycard: true } }),
      meal: null,
      fed: false,
      stamped: false,
      luggage: false,
      tag: 4071,
      savedY: 0,
      hasSave: () => {
        const s = get()
        if (s.savedPos === null) return false
        if (betweenParts(s)) return true
        if (hasMission(s.mode)) return !s.mission.done
        return (s.mode === 'umrah' || s.mode === 'sai') && s.phase !== 'done'
      },
      newGame: (mode) =>
        set((s) => {
          const savedPos: [number, number] | null = mode === 'jelajah' ? JELAJAH_START : mode === 'kereta' ? ZONES.stmk.spawn : mode === 'ziarahMk' ? ZAMZAM_START : mode === 'keMakkah' ? [BUS.spawn[0], BUS.spawn[1]] : mode === 'zamzam' ? ZAMZAM_START : mode === 'mwHaram' ? [34, 4] : mode === 'tlQuba' ? [-13, 229] : mode === 'interior' ? INTERIOR.start : mode === 'hari1' || mode === 'madinah' ? [-1.6, 0.6] : mode === 'haji' ? ZONES.mina.spawn : isArrival(mode) ? AP_SPAWN : mode === 'sai' ? fromMasaa(MASAA_MID_X, MASAA.safaZ - 22) : mode === 'belanja' ? ZONES.zroom.spawn : mode === 'makkahFree' ? ZONES.makkah.spawn : isMadinah(mode) ? HOTEL_START : null
          return {
          ...transient, screen: 'playing', mode, run: newRun(),
          // misi yang dimulai dari daftar misi biasa berada di luar perjalanan berbab (startChapter mengaktifkannya kembali)
          journey: { ...s.journey, active: false },
          phase: mode === 'umrah' ? 'toStart' : mode === 'sai' ? 'toSafa' : mode === 'jelajah' ? 'explore' : 'done',
          tawaf: newTawaf(), sai: newSai(), mission: newMission(), shoes: null, incidentsDone: [],
          // misi rombongan: jamaah dan Tour Leader sudah berkumpul di lobi (logic/boarding.ts menggerakkannya selama misi)
          ...(mode === 'miqat' ? { party: miqatParty() } : GROUP_MODES.includes(mode) ? { party: excursionParty() } : mode === 'keMakkah' ? { party: partyForChapter('c5') } : mode === 'zamzam' ? { party: partyForChapter('c6') } : mode === 'tibaMed' ? { party: partyForChapter('c1') } : {}),
          // status ritual dimulai ulang tiap permainan baru; umrah dan latihan sa'i dimulai dalam keadaan sudah berihram
          ihram: (mode === 'umrah' || mode === 'sai' || mode === 'jelajah' ? 'UMRAH_IN_PROGRESS' : 'NOT_PREPARED') as IhramState,
          zone: mode === 'kereta' ? 'stmk' : mode === 'ziarahMk' ? 'makkah' : mode === 'keMakkah' ? 'bus' : mode === 'interior' || mode === 'mwHaram' || mode === 'zamzam' ? 'makkah' : mode === 'hari1' || mode === 'madinah' ? 'kamar' : mode === 'haji' ? 'mina' : mode === 'belanja' ? 'zroom' : mode === 'makkahFree' ? 'makkah' : mode === 'tibaJed' ? 'jed' : mode === 'tibaMed' ? 'med' : 'city',
          ...(isArrival(mode) ? { wallet: newWallet(), keycard: false, stay: null, stamped: false, luggage: false, tag: newTag(), meal: null, fed: false } : {}),
          // misi Tower Zamzam: baru tiba di depan hotel sambil membawa koper, belum check-in
          ...(mode === 'zamzam' ? { wallet: newWallet(), keycard: false, stay: null, luggage: true, meal: null, fed: false, roomLight: true } : {}),
          ...(mode === 'belanja' ? { wallet: newWallet(), keycard: true, stay: stayFor('zamzam', s.avatar.name, s.gender === 'wanita'), luggage: false, meal: null, fed: false } : {}),
          // nilai awal; Game.tsx menggantinya dengan jam Arab Saudi, kecuali haji dan hari1
          todAuto: true,
          ...(!isMadinah(mode) ? { tod: 'siang' as TimeOfDay } : {}),
          ...(mode === 'haji' ? { tod: 'sore' as TimeOfDay } : {}),
          ...(mode === 'hari1' || mode === 'madinah' || mode === 'tlQuba' || mode === 'miqat' || mode === 'ziarahMd' ? { tod: 'pagi' as TimeOfDay, keycard: true, stay: stayFor('madinah', s.avatar.name, s.gender === 'wanita') } : {}),
          // latihan sa'i mulai di dalam Mas'a dekat Safa; Madinah mulai di lobi hotel
          savedPos,
          savedY: 0,
          runId: s.runId + 1,
        } }),
      resume: () => {
        // alur utuh yang ditutup tepat di antara dua bagian: langsung ke bagian berikutnya
        if (betweenParts(get())) { get().flowNext(); return }
        set((s) => ({
          ...transient,
          screen: s.phase === 'tahallul' ? 'tahallul' : s.phase === 'tawaf' && s.tawaf.done ? 'tawafDone' : 'playing',
          tawaf: { ...s.tawaf, lastAngle: null }, sai: { ...s.sai, lastT: null }, run: safeRun(s.run),
          runId: s.runId + 1,
        }))
      },
      pause: () => set((s) => (s.screen === 'playing' ? { screen: 'paused' } : {})),
      unpause: () => set((s) => (s.screen === 'paused' ? { screen: 'playing' } : {})),
      toMenu: () => set({ screen: 'menu', bookOpen: false, certOpen: false, charOpen: false, roleOpen: false, mgrOpen: false, busMenu: false, travel: null, mapOpen: false, infoId: null, shopOpen: null, suitOpen: false, wardOpen: false, bagOpen: false, claimOpen: false, checkOpen: false, liftOpen: false, miqatOpen: false, journeyOpen: false, askOpen: false, journalOpen: false, practiceOpen: false, mistake: null, hintOn: false, guideOpen: null, learnOpen: false, reportOpen: false, stepsOpen: false }),
    // jelajah bebas: tawaf sukarela selesai tanpa layar antar-tahap
      tawafDone: () => set((s) => (s.mode === 'free' ? { phase: 'done', wrongWay: false, outside: false, autoWalk: false, card: { ...arahanCard('tawafBebas'), dua: 'maqam' } } : { screen: 'tawafDone', wrongWay: false, outside: false })),
      continueAfterTawaf: () => set({ screen: 'playing', phase: 'maqam' }),
      interact: () => {
        const s = get()
        if (s.screen !== 'playing' || s.travel || s.busMenu || s.mapOpen || s.navOpen || s.infoId || s.shopOpen || s.suitOpen || s.wardOpen || s.bagOpen || s.claimOpen || s.checkOpen || s.liftOpen || s.miqatOpen || s.askOpen || s.journalOpen || s.mistake || s.guideOpen || s.reportOpen || s.stepsOpen || s.bookOpen || s.talk) return
        if (isMadinah(s.mode)) { if (s.prompt) set({ tap: s.tap + 1 }); return }
        // misi jelajah: tombol interaksi di titik langkah (mis. arahan mutawwif) dibaca pengendali pemain lewat hitungan `tap`
        if (s.near && s.phase === 'explore') { set({ tap: s.tap + 1 }); return }
        if (!s.near) {
          // lift Masjidil Haram: pengendali pemain yang memindahkan lantai saat hitungan `tap` berubah
          if (s.spot === 'lift' || s.spot === 'liftIn') { set({ tap: s.tap + 1 }); return }
          // fasilitas: minum Zamzam, rak mushaf, simpan/ambil sandal, papan arah
          const fac = s.spot?.startsWith('f:') ? facilityById(s.spot.slice(2)) : undefined
          if (fac) {
            const r = fac.kind === 'board' ? { card: boardCard(fac) } : facilityAction(fac, s.shoes)
            set({ card: r.card, ...('shoes' in r && r.shoes !== undefined ? { shoes: r.shoes } : {}), ...('drink' in r && r.drink ? { drinkN: s.drinkN + 1 } : {}), ...('sit' in r && r.sit ? { sitN: s.sitN + 1 } : {}) })
            return
          }
          // di luar titik misi: tombol interaksi membuka titik informasi terdekat
          const sp = HARAM_SPOTS.find((x) => x.id === s.spot)
          if (sp) set({ card: { title: sp.title, body: sp.body, dua: sp.dua } })
          return
        }
        if (s.phase === 'maqam') set({ phase: 'zamzam', near: false })
        else if (s.phase === 'zamzam') set({ phase: 'toSafa', near: false, drinkN: s.drinkN + 1 })
      },
      saiDone: () => set((s) => s.mode === 'free' ? { phase: 'done', wrongWay: false, outside: false, inGreen: false, autoWalk: false, card: arahanCard('saiBebas') } : { screen: 'tahallul', phase: 'tahallul', wrongWay: false, outside: false, inGreen: false }),
      // sertifikat hanya terbit bila tawaf dan sa'i benar-benar lengkap dalam alur umrah
      // misi jelajah: setelah tahallul permainan berlanjut (berjalan kembali ke hotel); misi ditutup oleh missionDone
      doTahallul: () => set((s) => ({ ...(s.mode === 'jelajah' ? { screen: 'playing' as Screen, phase: 'explore' as Phase } : { screen: 'complete' as Screen, phase: 'done' as Phase, ...chapterEnd(s), ...(s.mode === 'umrah' && belumLengkap(s.tawaf, s.sai).length ? { skipped: true } : { progress: mark(s.progress, 'jamaah', s.mode) }) }), prepIhram: false, ihram: ihramNext(s.ihram, 'tahallul'), ...(earned(s.mode, s.tawaf, s.sai) ? { cert: newCertificate(new Date(), Math.random, s.cert?.name || s.avatar.name) } : {}) })),
      travelTo: (to, by = 'bus', arrive) => set({ travel: { to, by, arrive }, busMenu: false, liftOpen: false, prompt: null }),
      busTo: (to) => {
        const s = get()
        if (GROUP_MODES.includes(s.mode)) {
          // di kota rombongan naik satu per satu di dunia; di tempat ziarah lain rombongan belum digambar, jadi naik seketika
          const drawn = drawnZone(s.mode, s.zone)
          const here = stopAt(s.zone, s.mm[1]) ?? { region: s.zone, name: ZONES[s.zone].name }
          const r = departWithPlayer(drawn ? s.party : boardAll(s.party, here))
          if (!r.ok) { if (s.busNote !== r.notes.join(' ')) set({ busNote: r.notes.join(' ') }); return false }
          set({ party: r.party, busNote: null })
          if (r.party !== s.party) boardingLog.departs += 1
        }
        // bus ziarah Makkah berhenti di halte depan hotel, bukan di titik muncul bawaan zona itu
        get().travelTo(to, 'bus', to === 'makkah' ? MK_STOP.arrive : undefined)
        return true
      },
      buy: (shop, lines, paid) => {
        const resto = SHOP[shop]?.kind === 'resto'
        const r = checkout(get().wallet, shop, lines, { paid, consume: resto })
        if (r.ok) set({ wallet: r.wallet, ...(resto ? { meal: lines.map((l) => PRODUCTS[l.product]?.name ?? l.product) } : {}) })
        return r
      },
      eat: () => set((s) => (s.meal ? { meal: null, fed: true } : {})),
      packItem: (product, qty) => set((s) => ({ wallet: pack(s.wallet, product, qty) })),
      finishTravel: () =>
        set((s) => {
          if (!s.travel) return {}
          const to = s.travel.to
          // turun lift ke lobi: muncul di depan lift, bukan di halte
          const pos: [number, number] = s.travel.arrive ?? (s.travel.by === 'lift' && to === 'city' ? [-5, 242] : ZONES[to].spawn)
          // `quba` adalah halte kedua di peta kota yang sama
          // latihan haji: waktu mengikuti hari manasik (Arafah siang, Muzdalifah malam, Jamarat pagi, Mina sore)
          const tod = s.mode === 'haji' && to in HAJI_TOD ? { tod: HAJI_TOD[to] } : {}
          // peran Explorer: tempat yang didatangi dengan bus ikut tercatat
          const progress = s.role === 'explorer' ? mark(s.progress, 'explorer', to) : s.progress
          // misi rombongan: di tempat ziarah yang rombongannya belum digambar, rombongan dicatat turun di sana (di kota, TourGroup yang mengurusnya)
          // bab perjalanan ke Makkah: rombongan turun dan berkumpul di depan hotel Tower Zamzam
          const party = s.mode === 'keMakkah' && to === 'makkah' ? { party: arriveAt(s.party, { region: 'makkah', name: MEET.zamzam }) }
            : GROUP_MODES.includes(s.mode) && s.travel.by === 'bus' && !drawnZone(s.mode, to === 'quba' ? 'city' : to) ? { party: arriveAt(s.party, { region: to, name: ZONES[to].name }) } : {}
          return { ...transient, ...tod, ...party, progress, zone: to === 'quba' ? 'city' : to, savedPos: pos, savedY: 0, runId: s.runId + 1 }
        }),
      rest: () => set((s) => ({ todAuto: false, tod: TIMES[(TIMES.indexOf(s.tod) + 1) % TIMES.length] })),
      teleport: (zone, pos) => set((s) => ({ ...transient, zone, savedPos: pos, savedY: 0, runId: s.runId + 1 })),
      skipMission: () => set((s) => ({ screen: 'complete', skipped: true, ...chapterEnd(s) })),
      missionDone: () => get().run.flow && (get().mode === 'miqat' || get().mode === 'keMakkah') ? (set((s) => ({ progress: mark(s.progress, 'jamaah', s.mode) })),
        // sesudah frame berjalan selesai, supaya komponen dunia yang lama tidak sempat menulis ke bagian yang baru
        setTimeout(() => { if (betweenParts(get()) && get().screen === 'playing') get().flowNext() }, 0)) : set((s) => ({ screen: 'complete', ...chapterEnd(s), progress: mark(mark(mark(s.progress, 'jamaah', s.mode), 'tourleader', s.mode), 'mutawwif', s.mode) })),
      explore: (place) => {
        const p = EXPLORER_PLACES.find((x) => x.id === place)
        if (!p) return
        get().newGame(p.mode)
        if (p.zone) get().teleport((p.zone === 'quba' ? 'city' : p.zone) as ZoneId, ZONES[p.zone as ZoneId].spawn)
        set((s) => ({ progress: mark(s.progress, 'explorer', place) }))
      },
      set: (p) => set(p),
    }),
    {
      name: SAVE_KEY,
      // skema simpanan berversi: simpanan lama dimigrasikan, bukan dihapus
      version: SAVE_VERSION,
      migrate: (state, from) => migrateParty(migrateSave(state as Record<string, unknown>, from)) as never,
      // `migrate` hanya berjalan bila versinya berbeda, jadi isi yang rusak disaring di sini setiap kali dimuat
      merge: (saved, now) => safeSave(saved, now, (defaults ??= now)),
      // hanya ini yang disimpan ke localStorage
      partialize: (s) => ({ mode: s.mode, phase: s.phase, tawaf: s.tawaf, sai: s.sai, savedPos: s.savedPos, quality: s.quality, qualityAuto: s.qualityAuto, cap30: s.cap30, specSeen: s.specSeen, cam: s.cam, voice: s.voice, gender: s.gender, wear: s.wear, bodyH: s.bodyH, avatar: s.avatar, autoJog: s.autoJog, prepIhram: s.prepIhram, presets: s.presets, role: s.role, progress: s.progress, mgr: s.mgr, navAccess: s.navAccess, sens: s.sens, textSize: s.textSize, sepi: s.sepi, joySide: s.joySide, cert: s.cert, zone: s.zone, mission: s.mission, tod: s.tod, todAuto: s.todAuto, wallet: s.wallet, keycard: s.keycard, shoes: s.shoes, stay: s.stay, ihram: s.ihram, journey: s.journey, run: s.run, learned: s.learned, asked: s.asked, notes: s.notes, subs: s.subs, subSize: s.subSize, voiceVol: s.voiceVol, azanVol: s.azanVol, party: s.party, meal: s.meal, fed: s.fed, savedY: s.savedY, stamped: s.stamped, luggage: s.luggage, tag: s.tag }),
    },
  ),
)

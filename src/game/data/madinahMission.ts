import { AVENUE, AVENUE_LENGTH, BUS_STOP, MUWAJAHAH_Z, QB, QUBA_BUS, QUBA_DOOR_F, QUBA_ENTRY, QUBA_PRAY, QUBA_PRAY_F, otAisleX, otAisleZ, qx } from '../config/madinah'
import { MUWAJAHAH } from './nabawiOld'
import { AP_CLAIM, AP_SPAWN, BUS } from '../config/airport'
import { femaleSteps, type Pt, type Step } from '../logic/mission'
import { ARRIVAL_STEPS, airportExit, busExit } from './arrival'
import { HAJI_STEPS, HAJI_ZONES } from './haji'
import { H1, H1_TO_HOTEL, HARI1_STEPS } from './hari1'
import { HOTELS } from './hotels'
import { ZAMZAM_STEPS } from './zamzam'
import { MIQAT, MIQAT_STEPS } from './miqat'
import { KEMAKKAH_STEPS } from './keMakkah'
import { RAIL, RAIL_STEPS, stationExit, ticketLine, trainExit } from './rail'
import { RAIL_PT, TRAIN } from '../config/rail'
import { ABRAJ_DOOR } from '../config/abraj'
import { HILL, MK_STOP } from '../config/makkahSites'
import { KHA, QIB } from '../config/madinahSites'
import { MD_HISTORY, ziarahMdSteps } from './ziarahMd'
import { MAKKAH_DESTINATIONS, MK_SITES, ZIARAH_MK_STEPS, isMakkahSite } from './ziarahMk'
import { boardCard } from './haramBoard'
import { SALAT_LEN } from './salat'
import { LIFT_TIMUR } from '../config/turunMataf'
import { FACILITIES, facilityAction, facilityLevel, facilityPrompt } from './haramFacilities'
import { HARAM_SPOTS } from './haramInfo'
import { INTERIOR, INTERIOR_STEPS } from './interior'
import { TL_STEPS } from './tl'
import { MW_STEPS } from './mw'

export type ZoneId = 'city' | 'kamar' | 'koridor' | 'quba' | 'birali' | 'qiblatain' | 'khandaq' | 'uhud' | 'makkah' | 'mall' | 'zlobby' | 'zkor' | 'zroom' | 'jed' | 'med' | 'bus' | 'stmk' | 'stmd' | 'kereta' | 'jabalnur' | 'jabaltsur' | 'mina' | 'arafah' | 'muzdalifah' | 'jamarat'
/** zona yang termasuk Makkah (pelataran Masjidil Haram, mal, hotel) */
export const isMakkahZone = (z: ZoneId) => z === 'makkah' || z === 'mall' || z === 'zlobby' || z === 'zkor' || z === 'zroom'
/** zona perjalanan: aula kedatangan bandara dan bus rombongan */
export const isTransit = (z: ZoneId) => z === 'jed' || z === 'med' || z === 'bus' || z === 'stmk' || z === 'stmd' || z === 'kereta'
export interface ZoneInfo {
  name: string
  /** titik muncul setelah tiba dengan bus atau lift */
  spawn: Pt
  bus: Pt | null
  /** keterangan perjalanan dari Masjid Nabawi; jarak adalah PERKIRAAN, bukan data resmi */
  trip?: string
}
export const ZONES: Record<ZoneId, ZoneInfo> = {
  city: { name: 'Kawasan Masjid Nabawi', spawn: [232, 154], bus: BUS_STOP },
  kamar: { name: 'Kamar hotel', spawn: [1.5, 1], bus: null },
  // koridor lantai kamar: di antara lift dan pintu kamar
  koridor: { name: `Koridor lantai ${HOTELS.madinah.floor}`, spawn: [10.5, 0], bus: null },
  // Masjid Quba berada di peta kota yang sama; `quba` hanyalah nama halte kedua di zona `city`
  quba: { name: 'Masjid Quba', spawn: [548, 3140], bus: QUBA_BUS, trip: `sekitar ${(AVENUE_LENGTH / 1000).toFixed(1).replace('.', ',')} km ke selatan lewat Quba Avenue` },
  qiblatain: { name: 'Masjid Qiblatain', spawn: [0, 112], bus: [10, 118], trip: 'sekitar 4 km ke arah barat laut (perkiraan)' },
  khandaq: { name: 'Kawasan Khandaq (Masjid Tujuh)', spawn: [0, 112], bus: [10, 118], trip: 'sekitar 2–3 km ke arah barat laut (perkiraan)' },
  uhud: { name: 'Kawasan Gunung Uhud', spawn: [0, 112], bus: [10, 118], trip: 'sekitar 5 km ke arah utara (perkiraan)' },
  birali: { name: 'Masjid Dzul Hulaifah (Bir Ali)', spawn: [0, 112], bus: [10, 118], trip: 'sekitar 10 km ke arah barat daya, di jalan menuju Makkah (perkiraan)' },
  makkah: { name: 'Masjidil Haram & Abraj Al-Bait', spawn: [14, 40], bus: null },
  mall: { name: 'Abraj Al-Bait Mall', spawn: [0, -14], bus: null },
  zlobby: { name: 'Lobi hotel Tower Zamzam', spawn: [0, 5], bus: null },
  zkor: { name: `Koridor lantai ${HOTELS.zamzam.floor}`, spawn: [10.5, 0], bus: null },
  zroom: { name: 'Kamar hotel', spawn: [1.5, 1], bus: null },
  jed: { name: 'Bandara King Abdulaziz, Jeddah', spawn: AP_SPAWN, bus: null },
  med: { name: 'Bandara Pangeran Mohammad bin Abdulaziz, Madinah', spawn: AP_SPAWN, bus: null },
  bus: { name: 'Bus rombongan', spawn: BUS.spawn, bus: null },
  // lokasi sejarah Makkah (Expansion Pack modul 3): dicapai dengan bus dari halte depan hotel; jarak adalah PERKIRAAN
  jabalnur: { name: `${MK_SITES[0].name} (${MK_SITES[0].cave})`, spawn: [0, 112], bus: [10, 118], trip: MK_SITES[0].trip },
  jabaltsur: { name: `${MK_SITES[1].name} (${MK_SITES[1].cave})`, spawn: [0, 112], bus: [10, 118], trip: MK_SITES[1].trip },
  // Haramain Railway (Expansion Pack modul 2): stasiun keberangkatan, gerbong, stasiun tujuan
  stmk: { name: RAIL.from.name, spawn: RAIL_PT.plaza, bus: null },
  stmd: { name: RAIL.to.name, spawn: RAIL_PT.alight, bus: null },
  kereta: { name: 'Kereta cepat Haramain', spawn: TRAIN.spawn, bus: null },
  // kawasan haji (masya'ir): tiap kawasan dimuat tersendiri dan dihubungkan bus; jarak adalah PERKIRAAN
  mina: { name: 'Mina', spawn: [0, 112], bus: [10, 118], trip: 'sekitar 7 km di timur Masjidil Haram (perkiraan)' },
  arafah: { name: 'Arafah', spawn: [0, 112], bus: [10, 118], trip: 'sekitar 14 km di tenggara Mina (perkiraan)' },
  muzdalifah: { name: 'Muzdalifah', spawn: [0, 112], bus: [10, 118], trip: 'di antara Arafah dan Mina' },
  jamarat: { name: 'Jamarat (Mina)', spawn: [0, 112], bus: [10, 118], trip: 'di ujung barat Mina, arah Makkah' },
}
const BASE_STOPS: Record<string, Pt | null> = Object.fromEntries(Object.entries(ZONES).filter(([k]) => k !== 'quba').map(([k, v]) => [k, v.bus]))
/** halte tiap zona; di kota dipilih yang terdekat dari pemain (Masjid Nabawi atau Masjid Quba) */
export function stopsFor(x: number, z: number): Record<string, Pt | null> {
  const dn = Math.hypot(BUS_STOP[0] - x, BUS_STOP[1] - z), dq = Math.hypot(QUBA_BUS[0] - x, QUBA_BUS[1] - z)
  return { ...BASE_STOPS, city: dq < dn ? QUBA_BUS : BUS_STOP }
}
/** halte kota tempat pemain berada sekarang */
export const cityStop = (z: number): ZoneId => (z > 1600 ? 'quba' : 'city')
/** jalan kaki normal sekitar 80 m per menit */
export const WALK_MIN = Math.round(AVENUE_LENGTH / 80)
/** tujuan bus ziarah sejarah Makkah */
export const MK_DESTINATIONS = MAKKAH_DESTINATIONS as ZoneId[]
export const BUS_DESTINATIONS: ZoneId[] = ['city', 'quba', 'qiblatain', 'khandaq', 'uhud', 'birali']
/** tujuan bus di kawasan haji */
export const HAJI_DESTINATIONS: ZoneId[] = HAJI_ZONES
/** titik mulai permainan: lobi hotel */
export const HOTEL_START: Pt = [-10, 236]

export type HotAction =
  | { type: 'travel'; to: ZoneId; arrive?: Pt; by?: 'lift' | 'door'; need?: 'keycard' }
  | { type: 'bus' } | { type: 'rest' } | { type: 'suitcase' } | { type: 'wardrobe' } | { type: 'checkin' } | { type: 'table' } | { type: 'light' } | { type: 'miqat' } | { type: 'incident' } | { type: 'talk'; key: string }
  | { type: 'shop'; id: string }
  | { type: 'warp'; level: number }
  | { type: 'info'; title: string; body: string }
  | { type: 'claim' }
/** titik interaksi bebas (di luar misi); `level` = lantai (0 dasar, 1 atas) */
export interface Hotspot { id: string; zone: ZoneId; pos: Pt; level?: number; label: string; action: HotAction; /** teks tujuan di HUD bila titik ini pintu keluar misi */ hint?: string }

/** pintu dan lift yang menghubungkan pelataran, mal, lobi dan kamar di Makkah */
const door = (id: string, zone: ZoneId, pos: Pt, label: string, to: ZoneId, arrive: Pt, extra: Partial<Extract<HotAction, { type: 'travel' }>> = {}, level?: number): Hotspot =>
  ({ id, zone, pos, level, label, action: { type: 'travel', to, arrive, by: 'door', ...extra } })
export const MAKKAH_DOORS: Record<string, Hotspot> = {
  mkMall: door('mk-mall', 'makkah', ABRAJ_DOOR.mall.use, 'Masuk Abraj Al-Bait Mall', 'mall', [0, -14]),
  mkHotel: door('mk-hotel', 'makkah', ABRAJ_DOOR.hotel.use, 'Masuk lobi hotel Tower Zamzam', 'zlobby', [0, 5]),
  mallOut: door('mall-out', 'mall', [0, -18.5], 'Keluar ke pelataran Masjidil Haram', 'makkah', ABRAJ_DOOR.mall.out, {}, 0),
  mallHotel: door('mall-hotel', 'mall', [28, 0], 'Ke lobi hotel Tower Zamzam', 'zlobby', [-10, 0], {}, 0),
  lobbyMall: door('lobby-mall', 'zlobby', [-13.5, 0], 'Ke Abraj Al-Bait Mall', 'mall', [23, 0]),
  lobbyOut: door('lobby-out', 'zlobby', [0, 7.8], 'Keluar ke pelataran', 'makkah', ABRAJ_DOOR.hotel.out),
  lobbyLift: door('lobby-lift', 'zlobby', [11.5, -6], 'Lift ke lantai kamar (perlu kartu kamar)', 'zkor', HOTELS.zamzam.corridorArrive, { by: 'lift', need: 'keycard' }),
  korLift: door('zkor-lift', 'zkor', [12.3, 0], 'Lift: turun ke lobi', 'zlobby', HOTELS.zamzam.lobbyArrive, { by: 'lift' }),
  korDoor: door('zkor-door', 'zkor', [-6, -0.8], `Buka pintu kamar ${HOTELS.zamzam.roomNo} dengan kartu kamar`, 'zroom', [3.2, 2], { need: 'keycard' }),
  roomDoor: door('zroom-door', 'zroom', [3.6, 2], 'Keluar kamar ke koridor', 'zkor', [-6, 0.5]),
}
/** pintu yang harus dilewati dari `zone` untuk menuju `target` (dipakai misi dan uji otomatis) */
export function exitFor(zone: ZoneId, target: ZoneId): Hotspot | null {
  const D = MAKKAH_DOORS
  if (zone === 'zroom') return D.roomDoor
  if (zone === 'zkor') return target === 'zroom' ? D.korDoor : D.korLift
  if (zone === 'zlobby') return target === 'zroom' || target === 'zkor' ? D.lobbyLift : target === 'mall' ? D.lobbyMall : D.lobbyOut
  if (zone === 'mall') return target === 'makkah' ? D.mallOut : D.mallHotel
  if (zone === 'makkah') return isMakkahSite(target) ? MK_BUS : target === 'mall' ? D.mkMall : D.mkHotel
  if (zone === 'jed' || zone === 'med') return airportExit(zone)
  if (zone === 'bus') return busExit(target)
  if (zone === 'stmk') return target === 'stmk' ? null : stationExit
  if (zone === 'kereta') return trainExit
  if (zone === 'city' && (target === 'kamar' || target === 'koridor')) return LIFT_UP
  if (zone === 'kamar') return ROOM_DOOR
  if (zone === 'koridor') return target === 'kamar' ? KOR_DOOR : KOR_LIFT
  return null
}

/** halte bus ziarah sejarah di pelataran depan hotel Tower Zamzam */
const MK_BUS: Hotspot = { id: 'bus-makkah', zone: 'makkah', pos: MK_STOP.at, label: 'Naik bus ziarah sejarah Makkah', hint: 'Naik bus ziarah di halte depan hotel', action: { type: 'bus' } }

// hotel Madinah: lobi ⇄ (lift) ⇄ koridor lantai 5 ⇄ (pintu kamar) ⇄ kamar
export const ROOM_NO = HOTELS.madinah.roomNo
const LIFT_UP: Hotspot = { id: 'lift-up', zone: 'city', pos: [-1, 244], label: 'Naik lift ke lantai kamar', action: { type: 'travel', to: 'koridor', by: 'lift' } }
const KOR_LIFT: Hotspot = { id: 'kor-lift', zone: 'koridor', pos: [12.3, 0], label: 'Lift: turun ke lobi', action: { type: 'travel', to: 'city', by: 'lift' } }
const KOR_DOOR: Hotspot = { id: 'kor-door', zone: 'koridor', pos: [-6, -0.8], label: `Buka pintu kamar ${ROOM_NO} dengan kartu kamar`, action: { type: 'travel', to: 'kamar', by: 'door' } }
const ROOM_DOOR: Hotspot = { id: 'room-door', zone: 'kamar', pos: [2.6, 2], label: 'Keluar kamar ke koridor', action: { type: 'travel', to: 'koridor', by: 'door', arrive: [-6, 0.5] } }
const shop = (id: string, zone: ZoneId, pos: Pt, label: string, level?: number): Hotspot => ({ id: `shop-${id}`, zone, pos, level, label, action: { type: 'shop', id } })
const kiosk = (id: string, zone: ZoneId, pos: Pt, label: string, body: string): Hotspot => ({ id: `${id}-${zone}`, zone, pos, label, action: { type: 'info', title: label, body } })
/** teks papan Raudhah: gabungan kartu `izin` dan `raudhah` dari misi ziarah, ditambah penegasan bahwa kunjungan di permainan bukan izin sungguhan */
export const RAUDHAH_INFO = 'Di dunia nyata, masuk Raudhah memerlukan izin dengan jadwal tertentu yang dipesan lewat aplikasi resmi, dan waktu untuk laki-laki dan perempuan dipisah. Ketentuannya bisa berubah; ikuti informasi resmi yang berlaku. Area antara mimbar dan rumah Nabi ﷺ, ditandai karpet hijau. Shalat sunnah dan berdoalah di sini, lalu beri tempat untuk jamaah lain. Kunjungan di permainan ini simulasi untuk belajar alur dan adab, dan bukan izin masuk Raudhah yang sebenarnya.'
export const HOTSPOTS: Hotspot[] = [
  LIFT_UP,
  KOR_LIFT,
  KOR_DOOR,
  ROOM_DOOR,
  // bandara: sabuk bagasi dan gerai di aula kedatangan
  ...(['jed', 'med'] as ZoneId[]).flatMap((z) => [
    { id: `belt-${z}`, zone: z, pos: AP_CLAIM, label: 'Ambil koper dari sabuk bagasi', action: { type: 'claim' as const } },
    kiosk('sim', z, [-23.5, 20], 'Gerai kartu SIM', 'Di aula kedatangan biasanya ada gerai operator seluler untuk kartu SIM dan paket data. Di permainan ini gerai hanya penanda fasilitas.'),
    kiosk('tukar', z, [23.5, 20], 'Penukaran uang', 'Di permainan ini saldo Riyal bersifat simulasi dan sudah ada di dompet, jadi gerai penukaran uang hanya penanda fasilitas. Kurs sebenarnya berubah setiap hari.'),
  ]),
  { id: 'bed', zone: 'kamar', pos: [-2, -0.6], label: 'Istirahat (majukan waktu)', action: { type: 'rest' } },
  { id: 'koper-md', zone: 'kamar', pos: [1, -1.8], label: 'Buka koper', action: { type: 'suitcase' } },
  { id: 'lemari-md', zone: 'kamar', pos: [2.9, -2.4], label: 'Buka lemari pakaian', action: { type: 'wardrobe' } },
  ...(['city', 'quba', 'qiblatain', 'khandaq', 'uhud', 'birali', 'jabalnur', 'jabaltsur'] as ZoneId[]).map((z) => ({ id: `bus-${z}`, zone: (z === 'quba' ? 'city' : z) as ZoneId, pos: ZONES[z].bus as Pt, label: 'Naik bus ziarah', action: { type: 'bus' as const } })),
  ...HAJI_ZONES.map((z) => ({ id: `bus-${z}`, zone: z as ZoneId, pos: ZONES[z].bus as Pt, label: 'Naik bus rombongan', action: { type: 'bus' as const } })),
  // Bir Ali: panduan miqat di area persiapan dan di halaman masjid, papan miqat, tempat wudhu
  { id: 'miqat-prep', zone: 'birali', pos: MIQAT.prep, label: 'Buka panduan persiapan ihram', action: { type: 'miqat' } },
  { id: 'miqat-niat', zone: 'birali', pos: MIQAT.niat, label: 'Buka panduan miqat: niat dan talbiyah', action: { type: 'miqat' } },
  { id: 'miqat-wudhu', zone: 'birali', pos: [44, 28], label: 'Tempat wudhu dan toilet', action: { type: 'info', title: 'Tempat wudhu dan toilet', body: 'Jamaah bersuci dan berganti pakaian di fasilitas ini sebelum berihram. Di simulasi ini bangunannya hanya penanda fasilitas.' } },
  // papan informasi Raudhah: memakai teks kartu misi ziarah yang sudah ada (tidak ada teks keagamaan baru)
  { id: 'info-raudhah', zone: 'city', pos: [otAisleX(-7), otAisleZ(-4)], label: 'Baca: adab dan izin kunjungan Raudhah', action: { type: 'info', title: 'Raudhah: adab dan izin kunjungan', body: RAUDHAH_INFO } },
  // toko dan rumah makan di Madinah (etalase di tepi jalan)
  shop('md-kurma', 'city', [-81, 207], 'Belanja di Toko Kurma'),
  shop('md-mini', 'city', [-128, 207], 'Belanja di Minimarket'),
  shop('md-resto', 'city', [-186, 207], 'Pesan di Rumah Makan Indonesia'),
  shop('md-pasar', 'city', [-232, 207], 'Belanja oleh-oleh dan sajadah (bisa menawar)'),
  shop('qb-suvenir', 'city', [612, 3005], 'Belanja di toko suvenir (bisa menawar)'),
  shop('qb-resto', 'city', [640, 3005], 'Pesan di Restoran Quba'),
  // Makkah: titik informasi di sekitar Ka'bah, pintu, mal, hotel
  ...HARAM_SPOTS.map((s): Hotspot => ({ id: `info-${s.id}`, zone: 'makkah', pos: s.pos, level: -1, label: `Baca: ${s.label}`, action: { type: 'info', title: s.title, body: s.body } })),
  // fasilitas Masjidil Haram: di mesin zona ini hanya keterangan (simpan sandal dan klip minum ada di mode Masjidil Haram)
  ...FACILITIES.map((f): Hotspot => ({ id: `fas-${f.id}`, zone: 'makkah', pos: f.stand, level: facilityLevel(f), label: facilityPrompt(f, 'lain'), action: { type: 'info', title: f.name, body: f.kind === 'board' ? boardCard(f).body : f.kind === 'shoes' ? `Rak sandal nomor ${f.code} (nomor simulasi). Ingat gerbang dan nomor rak tempat Anda menyimpan sandal, karena masjid ini punya banyak pintu.` : facilityAction(f, null).card.body } })),
  ...Object.values(MAKKAH_DOORS),
  { id: 'haram-lift0', zone: 'makkah', pos: INTERIOR.liftDoor, level: 0, label: 'Lift: naik ke lantai atas', action: { type: 'warp', level: 1 } },
  { id: 'haram-lift0b', zone: 'makkah', pos: [INTERIOR.liftDoor[0] + 1.2, INTERIOR.liftDoor[1] + 2], level: 0, label: 'Lift: turun ke lantai Mataf', action: { type: 'warp', level: -1 } },
  { id: 'haram-liftm', zone: 'makkah', pos: INTERIOR.liftDoor, level: -1, label: 'Lift: naik ke lantai dasar', action: { type: 'warp', level: 0 } },
  { id: 'haram-liftt0', zone: 'makkah', pos: LIFT_TIMUR.stand, level: 0, label: 'Lift: turun ke lantai Mataf', action: { type: 'warp', level: -1 } },
  { id: 'haram-lifttm', zone: 'makkah', pos: LIFT_TIMUR.stand, level: -1, label: 'Lift: naik ke lantai dasar', action: { type: 'warp', level: 0 } },
  { id: 'haram-lift1', zone: 'makkah', pos: INTERIOR.liftDoor, level: 1, label: 'Lift: turun ke lantai dasar', action: { type: 'warp', level: 0 } },
  shop('mk-kurma', 'mall', [0, -11.5], 'Belanja di Toko Kurma & Oleh-oleh', 1),
  shop('mk-parfum', 'mall', [0, 11.5], 'Belanja parfum dan perlengkapan ibadah', 1),
  shop('mk-food', 'mall', [0, 15.5], 'Pesan makanan di food court', 0),
  { id: 'table', zone: 'mall', pos: [8, 12], level: 0, label: 'Duduk dan makan', action: { type: 'table' } },
  { id: 'lift-m0', zone: 'mall', pos: [22, -14], level: 0, label: 'Naik lift kaca ke lantai 1', action: { type: 'warp', level: 1 } },
  { id: 'lift-m1', zone: 'mall', pos: [22, -14], level: 1, label: 'Turun lift kaca ke lantai dasar', action: { type: 'warp', level: 0 } },
  { id: 'atm', zone: 'mall', pos: [-27, 3], level: 0, label: 'ATM', action: { type: 'info', title: 'ATM', body: 'Di permainan ini saldo Riyal bersifat simulasi dan sudah ada di dompet, jadi ATM hanya penanda fasilitas.' } },
  { id: 'checkin', zone: 'zlobby', pos: [0, -4.5], label: 'Check-in di resepsionis (ambil kartu kamar)', action: { type: 'checkin' } },
  // percakapan (V12 fase K): resepsionis di kedua hotel dan pengemudi bus rombongan
  { id: 'talk-resepsionis-zamzam', zone: 'zlobby', pos: [3.4, -5.4], label: 'Tanya resepsionis', action: { type: 'talk', key: 'resepsionis:zamzam' } },
  { id: 'talk-resepsionis-madinah', zone: 'city', pos: [-31, 239.4], label: 'Tanya resepsionis', action: { type: 'talk', key: 'resepsionis:madinah' } },
  // ziarah sejarah Makkah: halte di depan hotel, papan sejarah di kaki tiap bukit, dan mulut gua
  MK_BUS,
  ...MK_SITES.flatMap((s): Hotspot[] => [
    { id: `papan-${s.zone}`, zone: s.zone as ZoneId, pos: [HILL.board[0] - 2.2, HILL.board[1]], label: 'Baca papan sejarah', action: { type: 'info', title: s.name, body: `${s.board} (belum ditinjau pembimbing manasik)` } },
  ]),
  // ziarah sejarah Madinah: papan sejarah dan penanda di Qiblatain dan Khandaq (isi belum ditinjau pembimbing)
  { id: 'papan-qiblatain', zone: 'qiblatain', pos: [QIB.board[0] - 2.2, QIB.board[1] - 2.5], label: 'Baca papan sejarah', action: { type: 'info', title: 'Masjid Qiblatain', body: `${MD_HISTORY.qiblatain} (belum ditinjau pembimbing manasik)` } },
  { id: 'kiblat-lama', zone: 'qiblatain', pos: QIB.oldQibla, label: 'Penanda kiblat lama', action: { type: 'info', title: 'Kiblat lama', body: 'Arah Baitul Maqdis, di utara Madinah. Penanda ini alat bantu di permainan.' } },
  { id: 'kiblat-baru', zone: 'qiblatain', pos: QIB.newQibla, label: 'Penanda kiblat sekarang', action: { type: 'info', title: 'Kiblat sekarang', body: "Arah Ka'bah di Makkah, di selatan Madinah. Penanda ini alat bantu di permainan." } },
  { id: 'papan-khandaq', zone: 'khandaq', pos: [KHA.board[0] - 2.2, KHA.board[1] - 2.5], label: 'Baca papan sejarah', action: { type: 'info', title: 'Kawasan Khandaq', body: `${MD_HISTORY.khandaq} ${MD_HISTORY.parit} (belum ditinjau pembimbing manasik)` } },
  // stasiun: papan peron 1 (arah lain) dan gerai informasi
  { id: 'peron1-stmk', zone: 'stmk', pos: RAIL_PT.platform1, label: 'Peron 1', action: { type: 'info', title: 'Peron 1: arah Jeddah', body: `Peron ini untuk kereta arah lain. Tiket Anda: ${ticketLine()}.` } },
  { id: 'info-stmk', zone: 'stmk', pos: [17.4, -24], label: 'Gerai informasi', action: { type: 'info', title: 'Informasi stasiun', body: RAIL.about } },
  { id: 'info-stmd', zone: 'stmd', pos: [17.4, -24], label: 'Gerai informasi', action: { type: 'info', title: 'Informasi stasiun', body: RAIL.about } },
  { id: 'talk-sopir', zone: 'bus', pos: [-0.5, 4], label: 'Bicara dengan pengemudi', action: { type: 'talk', key: 'sopir' } },
  shop('mk-hotel', 'zlobby', [9, 5.5], 'Pesan di restoran hotel'),
  { id: 'koper-mk', zone: 'zroom', pos: [-2, 2.2], label: 'Buka koper', action: { type: 'suitcase' } },
  { id: 'lemari-mk', zone: 'zroom', pos: [3.4, -2.6], label: 'Buka lemari pakaian', action: { type: 'wardrobe' } },
  { id: 'bed-mk', zone: 'zroom', pos: [-2.4, -1.4], label: 'Istirahat (majukan waktu)', action: { type: 'rest' } },
  { id: 'lampu-mk', zone: 'zroom', pos: [4.2, 0.2], label: 'Saklar lampu kamar', action: { type: 'light' } },
  { id: 'jadwal-mk', zone: 'zroom', pos: [1, -2.6], label: 'Meja: periksa jadwal', action: { type: 'info', title: 'Jadwal rombongan (contoh)', body: 'Subuh: shalat berjamaah di Masjidil Haram. Pagi: sarapan di restoran hotel. Siang: istirahat. Sore: belanja oleh-oleh di mal. Malam: berkumpul di lobi bersama Tour Leader. Jadwal ini contoh untuk simulasi; jadwal sebenarnya mengikuti rombongan Anda.' } },
  { id: 'mandi-mk', zone: 'zroom', pos: [2.05, 1.9], label: 'Lihat kamar mandi', action: { type: 'info', title: 'Kamar mandi', body: 'Shower, wastafel dan toilet. Di simulasi ini kamar mandi hanya bisa dilihat. Berwudhu dari kamar sebelum berangkat ke masjid memudahkan Anda saat masjid ramai.' } },
  { id: 'titip-mk', zone: 'zlobby', pos: [-11.5, -4.6], label: 'Penitipan koper', action: { type: 'info', title: 'Penitipan koper', body: 'Petugas bagasi membantu membawa koper rombongan ke kamar dan menyimpannya saat check-out. Di simulasi ini penitipan koper hanya penanda fasilitas; koper Anda dibawa sendiri ke kamar.' } },
  { id: 'table-mk', zone: 'zlobby', pos: [11, 1.4], label: 'Duduk dan makan di restoran hotel', action: { type: 'table' } },
]

/** dari halaman dalam Masjid Quba ke halte bus di barat dayanya */
const QUBA_TO_BUS: Pt[] = [QUBA_ENTRY[2], QUBA_ENTRY[1], [565, 3100], QUBA_BUS]

const site = (id: ZoneId, text: string, goal: Pt, card: Step['card'], busRoute?: Pt[]): Step => ({ id, zone: id, kind: 'reach', text, route: [[0, 60], goal], busRoute, card })

/**
 * Misi "Masjid Nabawi" (mode `nabawi`, bab 2 perjalanan): dari check-in hotel sampai pintu Baqi', lalu kembali ke hotel.
 * Dua belas langkah pertama sama persis dengan dua belas langkah pertama misi Madinah lama (sebelum dipecah), supaya
 * simpanan lama bisa dilanjutkan di langkah yang sama. Rute mengikuti lajur di antara tiang payung.
 */
export const NABAWI_STEPS: Step[] = [
  { id: 'checkin', zone: 'city', kind: 'interact', text: 'Check-in di meja resepsionis hotel', route: [[-34, 236]], prompt: 'Check-in',
    card: { title: 'Check-in selesai', body: 'Kunci kamar sudah diterima. Lift di sisi timur lobi menuju kamar; Anda bisa beristirahat di sana kapan saja.' } },
  { id: 'keluar', zone: 'city', kind: 'reach', text: 'Keluar dari hotel lewat pintu utama', route: [[-21, 222], [-21, 206]] },
  { id: 'halaman', zone: 'city', kind: 'reach', text: 'Menyeberang di zebra cross, lalu masuk halaman Masjid Nabawi', route: [[-21, 176], [-3.4, 150], [-3.4, 116]],
    card: { title: 'Halaman Masjid Nabawi', body: 'Halaman marmer ini mengelilingi masjid. Gerbang halaman bernomor 301–369.', dua: 'nabawi' } },
  { id: 'payung', zone: 'city', kind: 'reach', text: 'Berjalan di bawah payung-payung raksasa', route: [[0, 66]],
    card: { title: 'Payung halaman', body: 'Sekitar 250 payung raksasa membuka di siang hari untuk meneduhi jamaah dan menutup pada malam hari. Ganti waktu dengan tombol matahari untuk melihatnya.' } },
  { id: 'salam', zone: 'city', kind: 'reach', text: 'Menuju Gerbang 1 (Bab As-Salam) di sisi barat bagian lama masjid', route: [[0, 20], [-90, 20], [-90, MUWAJAHAH_Z], [-50, MUWAJAHAH_Z], [-37, MUWAJAHAH_Z]],
    card: { title: 'Bab As-Salam', body: 'Jamaah laki-laki yang hendak mengucap salam kepada Rasulullah ﷺ masuk dari gerbang ini dan keluar lewat Bab Al-Baqi\'. Jamaah perempuan masuk dari pintu khusus wanita di sisi utara, timur dan barat.', dua: 'masuk' } },
  { id: 'izin', zone: 'city', kind: 'interact', text: 'Menuju petugas di jalur Raudhah', route: [[otAisleX(-7) + 1.5, MUWAJAHAH_Z], [otAisleX(-7), otAisleZ(-2)]], prompt: 'Tunjukkan izin Raudhah (simulasi)',
    card: { title: 'Izin Raudhah', body: 'Di dunia nyata, masuk Raudhah memerlukan izin dengan jadwal tertentu yang dipesan lewat aplikasi resmi, dan waktu untuk laki-laki dan perempuan dipisah. Ketentuannya bisa berubah; ikuti informasi resmi yang berlaku.' } },
  { id: 'antre', zone: 'city', kind: 'wait', text: 'Menunggu giliran dengan tertib', route: [[otAisleX(-7), otAisleZ(-2)]], waitSec: 4 },
  { id: 'raudhah', zone: 'city', kind: 'reach', text: 'Masuk ke Raudhah (karpet hijau muda)', route: [[otAisleX(-6), otAisleZ(-2) - 1.2], [otAisleX(-3), otAisleZ(-2)]],
    card: { title: 'Raudhah', body: 'Area antara mimbar dan rumah Nabi ﷺ, ditandai karpet hijau. Shalat sunnah dan berdoalah di sini, lalu beri tempat untuk jamaah lain.', dua: 'raudhah' } },
  { id: 'muwajahah', zone: 'city', kind: 'interact', text: 'Menuju sisi depan makam (Muwajahah) untuk mengucap salam', route: [[otAisleX(-2) + 1.2, otAisleZ(-2)], [otAisleX(-2), MUWAJAHAH_Z + 1.2], [MUWAJAHAH[0], MUWAJAHAH_Z]], prompt: 'Ucapkan salam',
    card: { title: 'Salam kepada Rasulullah ﷺ', body: 'Ucapkan salam dengan suara lirih dan penuh adab, lalu kepada Abu Bakar dan Umar radhiyallahu \'anhuma. Jangan berhenti lama agar tidak menghalangi jamaah lain.', dua: 'ziarahnabi' } },
  { id: 'baqigate', zone: 'city', kind: 'reach', text: "Keluar lewat Gerbang 41 (Bab Al-Baqi')", route: [[otAisleX(3), MUWAJAHAH_Z], [62, MUWAJAHAH_Z]] },
  { id: 'kubah', zone: 'city', kind: 'reach', text: 'Lihat Kubah Hijau dari halaman selatan', route: [[80, -14]],
    card: { title: 'Kubah Hijau', body: 'Kubah di atas kamar tempat Rasulullah ﷺ dimakamkan bersama Abu Bakar dan Umar. Letaknya di sudut tenggara bangunan masjid.' } },
  { id: 'baqi', zone: 'city', kind: 'reach', text: "Keluar halaman lewat Gerbang 359–360, lalu menuju pintu Pemakaman Baqi'", route: [[320, 6], [364, 6]],
    card: { title: "Baqi' Al-Gharqad", body: 'Pemakaman utama Madinah. Banyak sahabat dan keluarga Nabi ﷺ dimakamkan di sini. Ziarah di dalamnya mengikuti jam dan ketentuan yang berlaku; di simulasi ini kunjungan sampai pintunya.', dua: 'baqi' },
    // karakter perempuan: keterangan praktik di lapangan dari pemilik proyek (2026-11-15), BELUM ditinjau pembimbing manasik; bukan fatwa
    female: { text: "Menuju pagar luar Pemakaman Baqi' di timur halaman",
      card: { title: "Baqi' Al-Gharqad: dari luar pagar", body: 'Pemakaman utama Madinah. Banyak sahabat dan keluarga Nabi ﷺ dimakamkan di sini. Mutawwif menjelaskan: di lapangan, jamaah perempuan umumnya tidak masuk ke area pemakaman dan mendoakan dari luar pagar. Ketentuannya mengikuti petugas setempat dan bisa berubah; ikuti arahan pembimbing rombongan Anda.', dua: 'baqi' } } },
  { id: 'pulangnb', zone: 'city', kind: 'reach', text: 'Kembali ke hotel', route: [[320, 6], [240, 6], [240, 116], [240, 150], [-21, 160], [-21, 206], [-21, 226]],
    card: { title: 'Tiba di hotel', body: 'Kunjungan ke Masjid Nabawi selesai. Berikutnya ziarah Madinah bersama rombongan.' } },
]
/** misi ziarah sejarah Madinah terpandu (Expansion Pack modul 4); langkah Baqi'-nya adalah langkah `baqi` misi Masjid Nabawi, bukan salinan */
export const ZIARAH_MD_STEPS: Step[] = ziarahMdSteps(NABAWI_STEPS.find((s) => s.id === 'baqi')!)
/** jumlah langkah misi Madinah lama yang kini menjadi misi Masjid Nabawi (check-in sampai pintu Baqi') */
export const NABAWI_KEPT = NABAWI_STEPS.length - 1

/**
 * Misi "Ziarah Madinah bersama rombongan" (mode `madinah`, bab 3 perjalanan): bagian Quba memakai tujuh langkah pertama
 * misi "Hari Pertama" (kamar → lobi → Tour Leader → bus rombongan → Masjid Quba → mutawwif), lalu Qiblatain, Khandaq,
 * Uhud, dan kembali ke hotel. Tujuh langkah pertama sengaja sama dengan `HARI1_STEPS` supaya simpanan lama yang
 * berhenti di tengah bab Quba bisa dilanjutkan di langkah yang sama.
 */
export const ZIARAH_QUBA_STEPS = 7
export const MADINAH_STEPS: Step[] = [
  { ...HARI1_STEPS[0], card: { title: 'Jadwal hari ini', body: 'Ziarah bersama rombongan: berkumpul di lobi dengan Tour Leader, naik bus ke Masjid Quba, lalu Masjid Qiblatain, kawasan Khandaq dan Gunung Uhud. Tekan J kapan saja untuk melihat jadwal. Pintu kamar ada di sisi timur.' } },
  ...HARI1_STEPS.slice(1, ZIARAH_QUBA_STEPS),
  // Qiblatain dicapai dari halte Quba; rute kedua (lobi hotel → halte kota) dipakai simpanan lama yang memulai bab ini sesudah Quba
  { ...site('qiblatain', 'Kunjungi Masjid Qiblatain', [0, 14], { title: 'Masjid Qiblatain', body: "Masjid dua kiblat. Di sini turun perintah memindahkan kiblat dari Baitul Maqdis ke Ka'bah.", dua: 'qiblatain' }, QUBA_TO_BUS), busRoutes: [[...H1.toBus.slice(0, -1), BUS_STOP]] },
  site('khandaq', 'Kunjungi kawasan Khandaq (Masjid Tujuh)', [0, 14], { title: 'Kawasan Khandaq', body: 'Lokasi Perang Khandaq (Ahzab) tahun 5 H di kaki Jabal Sala\'. Masjid-masjid kecil di sini menandai pos para sahabat, di antaranya Masjid Al-Fath.' }),
  site('uhud', 'Kunjungi makam Syuhada Uhud', [-20, -8], { title: 'Gunung Uhud', body: 'Lokasi Perang Uhud tahun 3 H. Di depan Anda makam para syuhada, termasuk Hamzah bin Abdul Muththalib. Bukit kecil di dekatnya adalah Jabal Rumat, pos pasukan pemanah.', dua: 'uhud' }),
  { id: 'pulang', zone: 'city', kind: 'reach', text: 'Kembali ke hotel bersama rombongan', route: H1_TO_HOTEL.slice(1),
    card: { title: 'Tiba di hotel', body: 'Rangkaian ziarah hari ini selesai.' } },
]

const KM = (AVENUE_LENGTH / 1000).toFixed(1).replace('.', ',')
/** di depan papan informasi halaman dalam */
const QUBA_BOARD: Pt = [qx(11.68), QB.court.z0 + 4.5]
/** melewati celah sekat area wanita: dari halaman ke dalam */
const DOOR_F: Pt[] = [[QUBA_DOOR_F[0] - 1, QUBA_DOOR_F[1] + 5], [QUBA_DOOR_F[0] - 0.5, QUBA_DOOR_F[1] - 1.5], [QUBA_DOOR_F[0] - 0.5, QUBA_PRAY_F[1]]]
/** Misi "Ziarah Masjid Quba — Mengunjungi Masjid Pertama dalam Islam" */
export const QUBA_STEPS: Step[] = [
  { id: 'briefing', zone: 'city', kind: 'interact', text: 'Dengarkan penjelasan pembimbing di lobi hotel', route: [[-12, 232]], prompt: 'Dengarkan penjelasan pembimbing',
    card: { title: 'Pembimbing', body: 'Masjid Quba adalah masjid pertama yang dibangun dalam Islam. Rasulullah ﷺ mendirikannya saat singgah di Quba dalam perjalanan hijrah, sebelum masuk ke Madinah. Letaknya sekitar tiga kilometer di selatan Masjid Nabawi.' } },
  { id: 'siap', zone: 'city', kind: 'interact', text: 'Bersiap sebelum berangkat', route: [[-12, 232]], prompt: 'Bersiap: berwudhu dari penginapan',
    card: { title: 'Berwudhu dari penginapan', body: 'Keutamaan dalam hadits berikut berkaitan dengan bersuci di tempat tinggal sebelum berangkat, jadi berwudhulah di hotel.', dua: 'quba' } },
  { id: 'keluar', zone: 'city', kind: 'reach', text: 'Keluar dari hotel', route: [[-21, 222], [-21, 205]],
    card: { title: 'Pilih cara berangkat', body: `Jalan kaki: ikuti tiang hijau ke barat lalu ke selatan lewat Quba Avenue, sekitar ${KM} km atau kira-kira ${WALK_MIN} menit dengan langkah biasa (di permainan lebih cepat). Kendaraan: menuju halte bus (titik biru di peta, di timur) dan pilih Masjid Quba.` } },
  { id: 'jalan', zone: 'city', kind: 'reach', radius: 6, text: 'Menuju Masjid Quba lewat Quba Avenue, atau naik bus dari halte', route: [[-338, 205], ...AVENUE, QUBA_ENTRY[0]],
    card: { title: 'Alun-alun Masjid Quba', body: 'Anda tiba di alun-alun di sisi barat masjid. Gerbang barat ada di depan.', dua: 'masuk' } },
  { id: 'halaman', zone: 'city', kind: 'reach', text: 'Masuk lewat gerbang barat ke halaman dalam', route: QUBA_ENTRY.slice(1),
    card: { title: 'Halaman dalam', body: 'Ruang shalat utama ada di sisi selatan, arah kiblat. Lepas alas kaki dan simpan di rak dekat gerbang.' },
    female: { card: { title: 'Halaman dalam', body: 'Di simulator ini area shalat wanita ada di sisi utara halaman, di balik sekat kayu. Di lokasi, ikuti papan dan arahan petugas. Lepas alas kaki dan simpan di rak dekat gerbang.' } } },
  { id: 'saf', zone: 'city', kind: 'interact', text: 'Menuju ruang shalat di sisi kiblat', route: [[640, 3090], [640, 3100], QUBA_PRAY], prompt: 'Mulai shalat dua rakaat (simulasi)',
    card: { title: 'Simulasi shalat', body: 'Gerakan berikut hanya ilustrasi untuk belajar dan bukan pengganti shalat yang sesungguhnya.' },
    female: { text: 'Menuju area shalat wanita di utara halaman', route: [...DOOR_F, QUBA_PRAY_F] } },
  { id: 'shalat', zone: 'city', kind: 'wait', text: 'Shalat dua rakaat (simulasi)', route: [QUBA_PRAY], waitSec: SALAT_LEN,
    card: { title: 'Selesai', body: 'Di halaman dalam ada papan informasi tentang sejarah dan keutamaan masjid ini.' }, female: { route: [QUBA_PRAY_F] } },
  { id: 'baca', zone: 'city', kind: 'interact', text: 'Menuju papan informasi di halaman dalam', route: [[640, 3100], [640, 3090], QUBA_BOARD], prompt: 'Baca sejarah dan keutamaan Masjid Quba', female: { route: [...DOOR_F].reverse().concat([QUBA_BOARD]) } },
]
/** rute untuk karakter perempuan: shalat di area wanita */
const QUBA_STEPS_F = femaleSteps(QUBA_STEPS)

/** langkah misi untuk mode permainan; null bila mode itu tanpa misi */
/** Misi "Belanja Oleh-Oleh Sebelum Pulang" di Abraj Al-Bait Mall */
export const BELANJA_STEPS: Step[] = [
  { id: 'bangun', zone: 'zroom', kind: 'interact', text: 'Bersiap di kamar hotel', route: [[0, 1]], prompt: 'Ambil dompet dan kartu kamar',
    card: { title: 'Dompet', body: 'Saldo dan batas anggaran terlihat di kanan atas. Semua uang di permainan ini simulasi. Pintu kamar ada di sisi timur; lift di ujung timur koridor.' } },
  { id: 'kemal', zone: 'mall', kind: 'reach', text: 'Masuk ke Abraj Al-Bait Mall lewat lobi', route: [[20, 0]],
    card: { title: 'Abraj Al-Bait Mall', body: 'Atrium dua lantai. Toko ada di lantai 1; food court di lantai dasar. Naik dengan eskalator di sisi barat atau lift kaca di sisi timur. Tata ruang ini rekonstruksi interpretatif, bukan denah resmi.' } },
  { id: 'eskalator', zone: 'mall', kind: 'reach', level: 1, text: 'Naik eskalator ke lantai 1', route: [[-13, 14], [-13, 10], [-13, -9]] },
  { id: 'toko', zone: 'mall', kind: 'reach', level: 1, text: 'Menuju Toko Kurma & Oleh-oleh', route: [[-13, -12], [0, -12]],
    card: { title: 'Toko Kurma & Oleh-oleh', body: 'Tekan tombol belanja untuk melihat barang. Parfum dan sajadah ada di toko seberang atrium; bandingkan harga kurma di kedua toko.' } },
  { id: 'beli', zone: 'mall', kind: 'task', level: 1, text: 'Beli kurma, parfum dan sajadah', route: [[0, -12]],
    card: { title: 'Belanja selesai', body: 'Ketiga oleh-oleh sudah ada di tas belanja.' } },
  { id: 'turun', zone: 'mall', kind: 'reach', level: 0, text: 'Turun dengan eskalator ke food court', route: [[-16, -12], [-16, -8], [-16, 12]] },
  { id: 'makan', zone: 'mall', kind: 'task', level: 0, text: 'Pesan makanan di food court, lalu makan di meja', route: [[0, 15]],
    card: { title: 'Selesai makan', body: 'Saatnya kembali ke kamar lewat lobi hotel.' } },
  { id: 'kekamar', zone: 'zroom', kind: 'reach', text: 'Kembali ke kamar hotel', route: [[0, 1]] },
  { id: 'koper', zone: 'zroom', kind: 'task', text: 'Buka koper dan masukkan oleh-oleh', route: [[-2, 2.2]] },
]

/** langkah misi untuk mode permainan; null bila mode itu tanpa misi */
export const stepsFor = (mode: string, female = false): Step[] | null =>
  (mode === 'ziarahMd' ? ZIARAH_MD_STEPS : mode === 'ziarahMk' ? ZIARAH_MK_STEPS : mode === 'kereta' ? RAIL_STEPS : mode === 'keMakkah' ? KEMAKKAH_STEPS : mode === 'miqat' ? MIQAT_STEPS : mode === 'zamzam' ? ZAMZAM_STEPS : mode === 'mwHaram' ? MW_STEPS : mode === 'tlQuba' ? TL_STEPS : mode === 'interior' ? INTERIOR_STEPS : mode === 'hari1' ? HARI1_STEPS : mode === 'haji' ? HAJI_STEPS : mode === 'madinah' ? MADINAH_STEPS : mode === 'nabawi' ? NABAWI_STEPS : mode === 'quba' ? (female ? QUBA_STEPS_F : QUBA_STEPS) : mode === 'belanja' ? BELANJA_STEPS : mode === 'tibaJed' ? ARRIVAL_STEPS.jed : mode === 'tibaMed' ? ARRIVAL_STEPS.med : null)

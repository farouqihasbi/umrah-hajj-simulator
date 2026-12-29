import { AISLES, FAHD as FAHD_WING_FRAME, GATES, MATAF_POLY, distPoly, distSeg, fromFahd, groundY, hallColumns, type Pt } from '../config/haram'
import { PRAYER_NOTE, PRAYER_SECTORS } from '../config/haramPrayer'
import { KA_U, kaRy, kutub } from '../config/perluasanDasar'
import { TOILET_UTARA, depanToilet } from '../config/pelataranUtara'
import { UPPER_H } from '../config/fahd'
import { BILIK, TITIK_KERETA, depanBilik, depanKereta, type Bilik } from '../config/layananHaram'
import { MASAA, MASAA_ANGLE, fromMasaa, ZAMZAM, ZAMZAM_STAND } from '../config/world'
import { BERDIRI_MINUM, POS_MINUM, RY_MINUM } from '../config/tempatMinum'
import { INTERIOR } from './interior'

/**
 * Fasilitas interaktif di lantai dasar Masjidil Haram (master prompt V2 bagian 11): tempat minum Zamzam, rak mushaf,
 * rak sandal, dan papan arah. LETAK, BENTUK DAN NOMOR RAK ADALAH PENEMPATAN SIMULASI, bukan lokasi fasilitas yang sebenarnya.
 * Semuanya diletakkan di tepi lorong bebas tiang sebuah gerbang (lihat AISLES di config/haram.ts) supaya tidak menabrak tiang
 * dan tidak menutup jalur; uji haramFacilities.test.ts memeriksa jaraknya ke tiang, dinding, dan ruas navigasi.
 * Teks keterangan ringkas dan BELUM DITINJAU pembimbing manasik.
 */
export type FacilityKind = 'zamzam' | 'quran' | 'shoes' | 'board' | 'rest' | 'wudhu' | 'toilet' | 'pray' | 'info'
export interface Facility {
  id: string; kind: FacilityKind
  /** nama di peta dan di kartu */ name: string
  /** pusat benda dan arah hadapnya (putaran y; sisi depan = +z lokal) */ pos: Pt; ry: number
  /** tempat pemain berdiri untuk memakainya; menjadi simpul navigasi `node` */ stand: Pt
  /** simpul navigasi fasilitas ini, dan lorong tempat ia dirangkai: [simpul gerbang, simpul ujung dalam] (kosong = simpul sudah ada di graf atau tidak perlu) */ node: string; link: string[]
  /** nomor rak sandal (simulasi) */ code?: string
  /** papan arah: arah berjalan orang yang membacanya (vektor satuan); kata "lurus/kiri/kanan" dihitung terhadap arah ini */ heading?: Pt
  /** benda sudah digambar oleh komponen lain (tempat minum di pelataran timur, render/Masaa.tsx) */ drawn?: boolean
  /** berada di dalam Mas'a, bukan di bangunan utama */ masaa?: boolean
  /** berada di Perluasan Raja Abdullah */ utara?: boolean
  /** lantai selain dasar dan Mataf: 1 lantai atas, 2 atap */ lantai?: 1 | 2
  /** titik informasi zona interior: fungsi tempat ini dan adabnya; `dua` = bacaan di buku doa yang ikut ditampilkan */ info?: { fungsi: string; adab: string; dua?: string }
}

const gate = (id: string) => GATES.find((g) => g.id === id)!
/** arah `b` kerangka sayap Raja Fahd (dari gerbang menuju Ka'bah) */
const FAHD_V: Pt = [Math.sin(FAHD_WING_FRAME.ang), -Math.cos(FAHD_WING_FRAME.ang)]
/**
 * kerangka lorong gerbang: `u` searah ruas pertama lorongnya (config/haram.ts AISLES; menuju pusat Mataf, kecuali Gerbang Raja Fahd yang
 * mengikuti sumbu sayapnya), `p` tegak lurus ke kanan orang yang berjalan masuk, `end` ujung ruas itu
 */
function aisle(id: string) {
  const g = gate(id).pos, end = AISLES.find(([a]) => a === g)?.[1] ?? ([g[0] * 0.3, g[1] * 0.3] as Pt)
  const l = Math.hypot(end[0] - g[0], end[1] - g[1]), u: Pt = [(end[0] - g[0]) / l, (end[1] - g[1]) / l], p: Pt = [-u[1], u[0]]
  const at = (d: number, s: number): Pt => [g[0] + u[0] * d + p[0] * s, g[1] + u[1] * d + p[1] * s]
  return { g, u, p, at, end }
}
const yaw = (n: Pt) => Math.atan2(n[0], n[1])
const SIDE = 4.2, STAND = 2
/** benda di tepi lorong, menghadap ke tengah lorong; pemain berdiri di antara benda dan garis tengah lorong */
function beside(id: string, d: number, side: 1 | -1) {
  const a = aisle(id)
  return { pos: a.at(d, side * SIDE), ry: yaw([-side * a.p[0], -side * a.p[1]]), stand: a.at(d, side * STAND) }
}
/** papan arah di tepi lorong, menghadap orang yang baru masuk dari gerbang */
function board(id: string, d: number, side: 1 | -1) {
  const a = aisle(id)
  return { pos: a.at(d, side * SIDE), ry: yaw([-a.u[0], -a.u[1]]), stand: a.at(d - 2.4, side * (SIDE - 0.8)), heading: a.u }
}
/** rak mushaf menempel pada tiang ruang shalat yang paling dekat dengan titik `d` di lorong, di sisi tiang yang menghadap lorong */
const COLS = hallColumns()
function shelf(id: string, d: number, side: 1 | -1) {
  const a = aisle(id), want = a.at(d, side * 7)
  const ok = COLS.filter(([x, z]) => { const off = distSeg(x, z, a.g, a.end); return off >= 5 && off <= 7.7 && ((x - a.g[0]) * a.p[0] + (z - a.g[1]) * a.p[1]) * side > 0 })
  const c = ok.reduce((b, q) => (Math.hypot(q[0] - want[0], q[1] - want[1]) < Math.hypot(b[0] - want[0], b[1] - want[1]) ? q : b))
  const n: Pt = [-side * a.p[0], -side * a.p[1]]
  return { pos: [c[0] + n[0] * 1.15, c[1] + n[1] * 1.15] as Pt, ry: yaw(n), stand: [c[0] + n[0] * 2.9, c[1] + n[1] * 2.9] as Pt }
}

/** bangku istirahat di tepi lorong: pemain duduk di bangkunya, jadi tempat berdiri = letak bangku (bangku tanpa tabrakan) */
function bench(id: string, d: number, side: 1 | -1) {
  const b = beside(id, d, side)
  return { pos: b.pos, ry: b.ry, stand: b.pos }
}
/** ruas pelataran selatan dari depan Gerbang Raja Abdulaziz ke arah hotel (simpul `plaza` dan `plaza_w` di data/haramNav.ts) */
export const PLAZA_PATH: [Pt, Pt] = [[-40, 182], [-120, 280]]
/** benda di tepi ruas pelataran selatan, `t` meter dari depan gerbang, menghadap ke jalur pejalan */
function plazaSide(t: number, side: 1 | -1) {
  const [a, b] = PLAZA_PATH, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p: Pt = [-u[1], u[0]]
  const at = (s: number): Pt => [a[0] + u[0] * t + p[0] * s, a[1] + u[1] * t + p[1] * s]
  return { pos: at(side * 6), ry: yaw([-side * p[0], -side * p[1]]), stand: at(side * 3.6) }
}

/** benda menempel pada sisi timur (1) atau barat (-1) Mas'a (`z` = kerangka lokal Mas'a), di antara dua tiang tepi, menghadap lintasan sa'i */
function masaaSide(z: number, side: 1 | -1) {
  const x = side > 0 ? MASAA.x1 - 0.75 : MASAA.x0 + 0.75
  return { pos: fromMasaa(x, z), ry: yaw([-side, 0]) + MASAA_ANGLE, stand: fromMasaa(x - side * 2.1, z), masaa: true }
}

/** benda di tepi lorong kehormatan Perluasan Raja Abdullah, `r` meter dari Ka'bah, di sisi barat (1) atau timur (-1), di antara dua tiang tepi lorong, menghadap ke tengahnya */
const abdullahSide = (r: number, side: 1 | -1) => ({ pos: kutub(r, 0, side * 10.4), ry: kaRy(0) + (side * Math.PI) / 2, stand: kutub(r, 0, side * 8.2), utara: true })
/** tempat minum lantai atas gedung itu: di antara dua tiang di depan pagar halaman, menghadap Ka'bah dan jalur orang (`kaAtas`) */
const abdullahAtas = (side: 1 | -1) => ({ pos: kutub(271.8, side * 6 * KA_U), ry: kaRy(side * 6 * KA_U), stand: kutub(269.6, side * 6 * KA_U), utara: true, lantai: 1 as const, link: side > 0 ? ['ka_atas_b_saf', 'ka_atas_b_minum'] : ['ka_atas_t_saf', 'ka_atas_t_minum'] })
/** jarak dari gerbang di sepanjang lorongnya ke titik yang tinggal `back` meter dari tepi Mataf */
function nearMataf(id: string, back: number) {
  const a = aisle(id)
  for (let d = 0; d < 400; d += 0.5) { const [x, z] = a.at(d, 0); if (distPoly(x, z, MATAF_POLY) < back) return d }
  throw new Error(`lorong ${id} tidak mencapai Mataf`)
}
const GATE_INFO = (id: string, d: number, side: 1 | -1): Facility => {
  const g = gate(id)
  return { id: `info_gerbang_${id}`, kind: 'info', name: `Pintu masuk: ${g.name} (nomor ${g.no})`, ...beside(id, d, side), node: '', link: [], info: {
    fungsi: `${g.name} adalah salah satu gerbang utama. Dari sini lorong lurus menuju Mataf. Ingat nama dan nomor gerbang tempat Anda masuk, karena masjid ini punya banyak pintu dan rombongan biasanya berkumpul lagi di gerbang yang sama.`,
    adab: 'Masuk dengan tenang tanpa berdesakan, dan beri jalan kepada lansia serta pengguna kursi roda. Banyak pembimbing mengajarkan masuk masjid dengan mendahulukan kaki kanan sambil membaca doa masuk masjid. Sandal disimpan di rak atau dibawa dalam kantong.', dua: 'masuk' } }
}
const RIWAQ_INFO = (id: string, side: 1 | -1): Facility => ({ id: `info_riwaq_${id}`, kind: 'info', name: 'Riwaq (serambi berpilar)', ...beside(id, nearMataf(id, 25), side), node: '', link: [], info: {
  fungsi: "Deretan pilar dan lengkungan yang mengelilingi Mataf. Dari bawah lengkungan inilah Ka'bah pertama kali terlihat oleh jamaah yang datang dari lorong gerbang.",
  adab: "Saat pertama kali melihat Ka'bah, banyak jamaah berhenti sejenak untuk berdoa. Menepilah supaya tidak menghalangi arus orang di belakang, dan jangan memotret sambil berjalan." } })
const MUSALA_INFO = (s: (typeof PRAYER_SECTORS)[number], d: number): Facility => ({ id: `info_musala_${s.id}`, kind: 'info', name: `Ruang salat berkarpet (${s.name.replace('Area shalat ', '')})`, ...beside(s.gate, d, s.side), node: '', link: [], info: {
  fungsi: "Area karpet untuk salat dan duduk berzikir. Tiap saf satu deret karpet; semuanya menghadap Ka'bah. Di permainan ini saf pria di depan dan saf wanita di belakang sekat kisi kayu, masing-masing dengan papan petunjuk tiga bahasa. Di lokasi, area pria dan wanita diatur petugas dan bisa berubah.",
  adab: 'Jangan berjalan tepat di depan orang yang sedang salat; lewatlah di lorong. Jaga suara, senyapkan HP, dan tempati area yang sesuai petunjuk.' } })

/** keterangan ruang salat wanita dan tempat wudu di atap, dibaca di depan bukaannya (config/layananHaram.ts) */
const RUANG: Record<string, { name: string; fungsi: string; adab: string }> = Object.fromEntries([
  ...([['rw88', '88', 'lantai dasar'], ['rw65', '65', 'lantai atas']] as const).map(([id, no, lt]) => [id, { name: `Ruang salat wanita, Pintu ${no} (${lt})`,
    fungsi: `Ruang salat khusus wanita lansia dan penyandang disabilitas di sayap Raja Fahd. Pengelola masjid menyebut isinya: air Zamzam, mushaf (juga mushaf Braille dan mushaf dengan pena pembaca), alat tayamum, tongkat putih, kursi salat, dan penerjemah bahasa isyarat. Yang digambar di sini hanya sebagian: karpet, rak mushaf, wadah Zamzam, dan kursi salat. Musala serupa nomor 15 yang menghadap Mataf belum dibuat karena letaknya belum ditemukan sumbernya.`,
    adab: 'Laki-laki tidak masuk; menunggulah di luar bukaan tanpa menghalangi jalan. Dahulukan lansia dan pengguna kursi roda.' }]),
  ...([['wudu_pria', 'pria', 'wanita'], ['wudu_wanita', 'wanita', 'pria']] as const).map(([id, untuk, lain]) => [id, { name: `Tempat wudu ${untuk}, atap sayap Raja Fahd`,
    fungsi: `Tempat wudu di atap perluasan Raja Fahd, dicapai lewat eskalator dan lift, supaya jamaah yang salat atau tawaf di atap tidak perlu turun ke pelataran. Bagian ini untuk ${untuk}; bagian ${lain} ada di sisi seberang. Tempat wudu di atap Mas'a dekat Marwah belum dibuat karena atap Mas'a belum dibuka di permainan ini.`,
    adab: 'Hemat air, jaga lantai tetap kering, dan beri tempat duduk kepada lansia. Tata cara wudu dijelaskan pembimbing Anda.' }]),
])
const BILIK_INFO = (k: Bilik): Facility => ({ id: k.id, kind: 'info', name: RUANG[k.id].name, pos: depanBilik(k), ry: 0, stand: depanBilik(k), node: `f_${k.id}`, link: [], drawn: true, ...(k.lantai ? { lantai: k.lantai } : {}), info: RUANG[k.id] })
const KERETA_INFO = (t: (typeof TITIK_KERETA)[number]): Facility => ({ id: t.id, kind: 'info', name: `Kereta listrik: ${t.name}`, pos: t.pos, ry: t.ry, stand: depanKereta(t), node: `f_${t.id}`, link: [], drawn: true, info: {
  fungsi: 'Titik kereta listrik untuk lansia, orang sakit, dan penyandang disabilitas. Menurut pengelola masjid, kereta dipesan lewat aplikasi Tanaqol (تنقل) lalu diambil di titik seperti ini. Titiknya ada lima: jembatan dan eskalator Ajyad (Pintu 5), tangga Al-Arqam (16), jembatan Marwah (25), dan jembatan Shubaikah (66). Kursi roda dorong ada di Pintu Salam (19) dan jembatan Ajyad. Di permainan ini keretanya tidak bisa dinaiki.',
  adab: 'Berikan giliran kepada yang benar-benar membutuhkan, jalankan pelan di lajur yang disediakan, dan kembalikan ke titiknya. Tarif dan syaratnya tanyakan kepada petugas.' } })

const PLAZA = ['plaza', 'plaza_w']
const UMRAH = ['umrah', 'umrah_a'], AZIZ = ['abdulaziz', 'abdulaziz_a'], FAHD = ['g_fahd', 'g_fahd_nave']
/** dua ruas lorong kehormatan Perluasan Raja Abdullah, dari sisi Ka'bah ke luar */
const ABDULLAH = ['ka_s0', 'ka_poros'], ABDULLAH_K = ['ka_poros', 'ka_kubah']
const LINK: Record<string, string[]> = { umrah: UMRAH, abdulaziz: AZIZ, fahd: FAHD }
const BOARD_U = aisle('umrah').u
export const FACILITIES: Facility[] = [
  { id: 'zamzam', kind: 'zamzam', name: 'Tempat minum Zamzam (pelataran timur)', pos: ZAMZAM, ry: 0, stand: ZAMZAM_STAND, node: 'zamzam', link: [], drawn: true },
  { id: 'zamzam_umrah', kind: 'zamzam', name: 'Tempat minum Zamzam (lorong Gerbang Umrah)', ...beside('umrah', 24, -1), node: 'f_zamzam_umrah', link: UMRAH },
  { id: 'zamzam_abdulaziz', kind: 'zamzam', name: 'Tempat minum Zamzam (lorong Gerbang Raja Abdulaziz)', ...beside('abdulaziz', 40, 1), node: 'f_zamzam_abdulaziz', link: AZIZ },
  // tembok berkeran bermotif bintang di pelataran barat (config/tempatMinum.ts), digambar render/haram/TempatMinum.tsx
  { id: 'zamzam_fahd', kind: 'zamzam', name: 'Tempat minum (pelataran Gerbang Raja Fahd)', pos: POS_MINUM, ry: RY_MINUM, stand: BERDIRI_MINUM, node: 'f_zamzam_fahd', link: [], drawn: true },
  // titik minum di dalam Mas'a: dekat Safa, di tengah lintasan (kedua sisi), dan dekat Marwah
  { id: 'zamzam_safa', kind: 'zamzam', name: "Tempat minum Zamzam (Mas'a dekat Safa)", ...masaaSide(48, 1), node: 'f_zamzam_safa', link: ['masaa_mid', 'safa'] },
  { id: 'zamzam_masaa_t', kind: 'zamzam', name: "Tempat minum Zamzam (Mas'a tengah, sisi timur)", ...masaaSide(-120, 1), node: 'f_zamzam_masaa_t', link: ['masaa_salam', 'marwah'] },
  { id: 'zamzam_masaa_b', kind: 'zamzam', name: "Tempat minum Zamzam (Mas'a tengah, sisi barat)", ...masaaSide(-168, -1), node: 'f_zamzam_masaa_b', link: ['masaa_salam', 'marwah'] },
  { id: 'zamzam_marwah', kind: 'zamzam', name: "Tempat minum Zamzam (Mas'a dekat Marwah)", ...masaaSide(-272, 1), node: 'f_zamzam_marwah', link: ['masaa_salam', 'marwah'] },
  { id: 'rak_umrah', kind: 'shoes', name: 'Rak sandal Gerbang Umrah', code: '40-A', ...beside('umrah', 11, 1), node: 'f_rak_umrah', link: UMRAH },
  { id: 'rak_abdulaziz', kind: 'shoes', name: 'Rak sandal Gerbang Raja Abdulaziz', code: '1-A', ...beside('abdulaziz', 11, -1), node: 'f_rak_abdulaziz', link: AZIZ },
  { id: 'rak_fahd', kind: 'shoes', name: 'Rak sandal Gerbang Raja Fahd', code: '79-A', ...beside('fahd', 11, 1), node: 'f_rak_fahd', link: FAHD },
  { id: 'mushaf_umrah', kind: 'quran', name: 'Rak mushaf (ruang shalat barat)', ...shelf('umrah', 34, 1), node: 'f_mushaf_umrah', link: UMRAH },
  { id: 'mushaf_abdulaziz', kind: 'quran', name: 'Rak mushaf (ruang shalat selatan)', ...shelf('abdulaziz', 28, -1), node: 'f_mushaf_abdulaziz', link: AZIZ },
  { id: 'mushaf_fahd', kind: 'quran', name: 'Rak mushaf (perluasan Raja Fahd)', ...shelf('fahd', 30, -1), node: 'f_mushaf_fahd', link: FAHD },
  // papan di lorong Gerbang Umrah menghadap selatan; pembacanya berjalan ke timur menuju Mataf
  { id: 'papan_umrah', kind: 'board', name: 'Papan arah lorong Gerbang Umrah', pos: INTERIOR.boardUmrah, ry: 0, stand: [INTERIOR.boardUmrah[0] + 1.5, INTERIOR.boardUmrah[1] + 2.5], heading: BOARD_U, node: '', link: [] },
  { id: 'papan_abdulaziz', kind: 'board', name: 'Papan arah Gerbang Raja Abdulaziz', ...board('abdulaziz', 16, 1), node: '', link: [] },
  // papan di dalam Gerbang Raja Fahd: langkah "papan" misi interior (letak dan tempat berdirinya di data/interior.ts)
  { id: 'papan_fahd', kind: 'board', name: 'Papan arah Gerbang Raja Fahd', ...board('fahd', 16, -1), pos: INTERIOR.board, stand: INTERIOR.boardStand, node: '', link: [] },
  // master prompt V3 bagian 8: tempat istirahat di dalam, tempat wudhu dan toilet di pelataran selatan (di luar ruang shalat)
  { id: 'istirahat_umrah', kind: 'rest', name: 'Bangku istirahat (lorong Gerbang Umrah)', ...bench('umrah', 30, 1), node: 'f_istirahat_umrah', link: UMRAH },
  { id: 'istirahat_abdulaziz', kind: 'rest', name: 'Bangku istirahat (lorong Gerbang Raja Abdulaziz)', ...bench('abdulaziz', 48, -1), node: 'f_istirahat_abdulaziz', link: AZIZ },
  { id: 'wudhu_selatan', kind: 'wudhu', name: 'Tempat wudhu (pelataran selatan)', ...plazaSide(22, 1), node: 'f_wudhu_selatan', link: PLAZA },
  // dua bangunan toilet terdekat dari Gerbang Raja Abdullah; bangunannya digambar PelataranUtara.tsx, simpulnya dirangkai di data/haramNav.ts
  ...TOILET_UTARA.filter((q) => Math.abs(q.a) < 4).map((q): Facility => ({ id: q.wanita ? 'toilet_utara_wanita' : 'toilet_utara_pria', kind: 'toilet', name: `Toilet ${q.wanita ? 'wanita' : 'pria'} (pelataran utara)`, pos: depanToilet(q, 0), ry: kaRy(q.a), stand: depanToilet(q, 1.8), node: q.wanita ? 'f_toilet_utara_w' : 'f_toilet_utara_p', link: [], drawn: true, utara: true })),
  { id: 'toilet_selatan', kind: 'toilet', name: 'Toilet (pelataran selatan)', ...plazaSide(40, 1), node: 'f_toilet_selatan', link: PLAZA },
  // papan "Area shalat" di tepi lorong, di sisi zona shalatnya (config/haramPrayer.ts)
  ...PRAYER_SECTORS.map((s): Facility => ({ id: `shalat_${s.id}`, kind: 'pray', name: s.name, ...beside(s.gate, s.signD, s.side), node: `f_shalat_${s.id}`, link: LINK[s.gate] })),
  // titik informasi tiap zona interior (nama tempat, fungsi, adab); tanpa simpul navigasi
  GATE_INFO('abdulaziz', 8, 1), GATE_INFO('umrah', 8, -1), GATE_INFO('fahd', 8, -1),
  ...PRAYER_SECTORS.map((s) => MUSALA_INFO(s, s.signD + 6)),
  RIWAQ_INFO('abdulaziz', -1), RIWAQ_INFO('umrah', -1), RIWAQ_INFO('fath', 1),
  // di depan kelompok eskalator dalam sisi selatan Gerbang Raja Fahd, menghadap orang yang datang dari gerbang
  { id: 'info_eskalator', kind: 'info', name: 'Eskalator ke lantai atas', pos: fromFahd(5.6, 13.6), ry: yaw([-FAHD_V[0], -FAHD_V[1]]), stand: fromFahd(5.6, 11.6), node: '', link: [], info: {
    fungsi: 'Eskalator, tangga, dan lift menghubungkan lantai dasar dengan lantai atas, tempat salat dan tawaf saat lantai dasar penuh. Dua kelompok eskalator ini berdiri di kiri dan kanan Gerbang Raja Fahd dan berbalik di mezanin, lantai antara yang punya pintu sendiri ke pelataran (78 dan 80); dua bangunan eskalator lain ada di ujung utara dan selatan perluasan. Pengguna kursi roda memakai lift.',
    adab: 'Berdiri tenang dan berpegangan, rapikan kain ihram atau gamis supaya tidak terjepit, dan dahulukan lansia. Jangan berhenti tepat di ujung eskalator.' } },
  { id: 'info_ke_masaa', kind: 'info', name: "Jalan ke Mas'a", pos: [92, -4.3], ry: 0, stand: [92, -2.3], node: '', link: [], info: {
    fungsi: "Lorong timur ini menghubungkan Mataf dengan Mas'a, tempat sa'i. Sa'i dimulai dari Safa, di ujung selatan Mas'a.",
    adab: "Sa'i dikerjakan setelah tawaf. Ikuti papan arah dan arus orang, dan jangan memotong barisan rombongan lain." } },
  { id: 'info_safa', kind: 'info', name: 'Bukit Safa', ...masaaSide(56, 1), node: '', link: [], info: {
    fungsi: "Titik awal sa'i. Batu Bukit Safa yang tersisa kini dilindungi pagar kaca; jamaah tidak perlu memanjat atau menyentuhnya. Perjalanan dari Safa ke Marwah dihitung satu, dan sa'i selesai di Marwah pada hitungan ketujuh.",
    adab: "Di Safa jamaah menghadap Ka'bah, berzikir dan berdoa; bacaannya ada di buku doa. Jangan berhenti lama di tengah arus orang.", dua: 'safa' } },
  { id: 'info_kursi_roda', kind: 'info', name: 'Jalur kursi roda', ...masaaSide(16, -1), node: '', link: [], info: {
    fungsi: "Jalur di tengah Mas'a, dibatasi tonggak, untuk jamaah berkursi roda dan pendorongnya. Lajur timur dipakai berjalan ke Marwah dan lajur barat untuk kembali ke Safa.",
    adab: 'Pejalan kaki tidak berjalan di jalur kursi roda dan tidak berhenti di depannya. Menyeberanglah hanya di bagian yang terbuka.' } },
  { id: 'info_hijau', kind: 'info', name: 'Lampu hijau (tempat lari kecil)', ...masaaSide(-8, 1), node: '', link: [], info: {
    fungsi: 'Di antara dua tanda lampu hijau ini, jamaah laki-laki berlari kecil bila mampu; jamaah perempuan tetap berjalan biasa.',
    adab: 'Berlari kecil secukupnya tanpa mendorong orang lain. Lansia dan yang sedang sakit berjalan biasa.', dua: 'hijau' } },
  { id: 'info_marwah', kind: 'info', name: 'Bukit Marwah', ...masaaSide(-280, -1), node: '', link: [], info: {
    fungsi: "Ujung utara Mas'a. Tiba di Marwah dari Safa dihitung satu perjalanan; perjalanan ketujuh berakhir di sini, lalu jamaah umrah bertahallul dengan mencukur atau memotong rambut.",
    adab: "Berzikir dan berdoa menghadap Ka'bah seperti di Safa. Tahallul dilakukan di tempat yang disediakan, bukan di lintasan sa'i." } },
  // Perluasan Raja Abdullah: di sepanjang lorong kehormatan
  { id: 'zamzam_abdullah_t', kind: 'zamzam', name: 'Tempat minum Zamzam (Perluasan Raja Abdullah, sisi timur)', ...abdullahSide(248, -1), node: 'f_zamzam_abdullah_t', link: ABDULLAH },
  { id: 'zamzam_abdullah_b', kind: 'zamzam', name: 'Tempat minum Zamzam (Perluasan Raja Abdullah, sisi barat)', ...abdullahSide(268, 1), node: 'f_zamzam_abdullah_b', link: ABDULLAH_K },
  { id: 'mushaf_abdullah', kind: 'quran', name: 'Rak mushaf (Perluasan Raja Abdullah)', ...abdullahSide(268, -1), node: 'f_mushaf_abdullah', link: ABDULLAH_K },
  { id: 'info_abdullah', kind: 'info', name: 'Ruang salat Perluasan Raja Abdullah', ...abdullahSide(248, 1), node: '', link: [], info: {
    fungsi: `Gedung utara ini adalah perluasan terbesar Masjidil Haram. Di dalamnya ada banyak ruang salat berkarpet dengan air Zamzam, di beberapa lantai. Di permainan ini delapan area karpet yang diisi: empat di lantai dasar dan empat di lantai atas, dua di tiap sisi lorong tengah. Saf pria di depan, saf wanita di belakang sekat kisi kayu.`,
    adab: "Semua saf menghadap Ka'bah, searah lorong tengah ini. Lewatlah di lorong, jangan di depan orang yang sedang salat, dan ikuti petunjuk petugas tentang area pria dan wanita." } },
  { id: 'zamzam_abdullah_atas_t', kind: 'zamzam', name: 'Tempat minum Zamzam (lantai atas Perluasan Raja Abdullah, sisi timur)', ...abdullahAtas(-1), node: 'f_zamzam_abdullah_atas_t' },
  { id: 'zamzam_abdullah_atas_b', kind: 'zamzam', name: 'Tempat minum Zamzam (lantai atas Perluasan Raja Abdullah, sisi barat)', ...abdullahAtas(1), node: 'f_zamzam_abdullah_atas_b' },
  { id: 'info_abdullah_atas', kind: 'info', name: 'Ruang salat lantai atas Perluasan Raja Abdullah', pos: kutub(248, 8 * KA_U, 4.2), ry: kaRy(8 * KA_U) + Math.PI / 2, stand: kutub(248, 8 * KA_U, 2), utara: true, lantai: 1, node: '', link: [], info: {
    fungsi: `Lantai atas gedung ini juga ruang salat, dan tersambung ke lantai atas masjid lama lewat tiga jembatan. Di permainan ini empat area karpetnya terisi, dua di tiap sisi lorong tengah. Untuk sampai ke sini tersedia eskalator, dan lift bagi pemakai kursi roda.`,
    adab: "Semua saf menghadap Ka'bah walaupun Ka'bah tidak terlihat dari sini. Lewatlah di belakang saf atau di tepi area karpet, jangan di depan orang yang sedang salat, dan jangan bersandar di pagar." } },
  // ruang salat wanita, tempat wudu di atap, dan titik kereta listrik; bendanya digambar render/haram/Layanan.tsx
  ...BILIK.map(BILIK_INFO), ...TITIK_KERETA.map(KERETA_INFO),
]
export const facilityById = (id: string) => FACILITIES.find((f) => f.id === id)

/** ukuran tapak tiap jenis (lebar sepanjang sisi depan, kedalaman, tinggi), dipakai gambar, tabrakan, dan uji jarak */
export const FACILITY_SIZE: Record<FacilityKind, { w: number; d: number; h: number }> = {
  zamzam: { w: 3.4, d: 0.9, h: 1.1 }, quran: { w: 1.5, d: 0.45, h: 1.7 }, shoes: { w: 3.6, d: 0.6, h: 1.6 }, board: { w: 2.6, d: 0.25, h: 3.4 },
  rest: { w: 2.4, d: 0.6, h: 0.45 }, wudhu: { w: 4.2, d: 0.8, h: 1.2 }, toilet: { w: 3, d: 0.3, h: 3.2 }, pray: { w: 3, d: 0.3, h: 3.2 }, info: { w: 0.7, d: 0.3, h: 1.6 },
}

export const FACILITY_R = 2.4
/** lantai sebuah fasilitas: −1 untuk yang di pelataran Mataf (tempat minum Zamzam), selain itu lantai dasar kecuali ditulis lain */
export const facilityLevel = (f: Facility) => f.lantai ?? (groundY(...f.stand) ? -1 : 0)
/** tinggi lantai tempat bendanya berdiri */
export const facilityY = (f: Facility) => (f.lantai === 1 ? UPPER_H : 0)
/** fasilitas terdekat yang bisa dipakai dari posisi pemain, di lantai yang sama */
export function facilityNear(x: number, z: number, level = 0): Facility | null {
  let best: Facility | null = null, bd = FACILITY_R
  for (const f of FACILITIES) { if (facilityLevel(f) !== level) continue; const d = Math.hypot(f.stand[0] - x, f.stand[1] - z); if (d < bd) { bd = d; best = f } }
  return best
}

/** teks tombol interaksi */
export function facilityPrompt(f: Facility, shoes: string | null): string {
  switch (f.kind) {
    case 'zamzam': return 'Minum air Zamzam'
    case 'quran': return 'Lihat rak mushaf'
    case 'board': return 'Baca papan arah'
    case 'shoes': return shoes === f.id ? 'Ambil sandal' : shoes ? 'Periksa rak sandal' : 'Simpan sandal'
    case 'rest': return 'Duduk beristirahat'
    case 'wudhu': return 'Lihat tempat wudhu'
    case 'toilet': return 'Lihat petunjuk toilet'
    case 'pray': return 'Baca papan area shalat'
    case 'info': return `Baca: ${f.name}`
  }
}

export interface FacilityCard { title: string; body: string; dua?: string; book?: boolean; go?: { to: string; label: string }[] }
export interface FacilityResult { card: FacilityCard; /** rak tempat sandal disimpan sesudah tindakan ini (undefined = tidak berubah) */ shoes?: string | null; /** mainkan klip minum */ drink?: boolean; /** pemain duduk di bangku sampai berjalan lagi */ sit?: boolean }
const NOTE = 'Letak dan bentuknya penempatan simulasi; keterangan ini ringkas dan belum ditinjau pembimbing manasik.'

/** hasil memakai fasilitas `f` (papan arah ditangani data/haramBoard.ts karena memerlukan graf navigasi) */
export function facilityAction(f: Facility, shoes: string | null): FacilityResult {
  switch (f.kind) {
    case 'zamzam':
      return { drink: true, card: { title: 'Air Zamzam', dua: 'zamzam', body: `Tempat minum air Zamzam tersedia di banyak titik di dalam masjid. Ambil gelas, minum secukupnya, lalu buang gelas bekas di tempatnya supaya lantai tidak basah. ${NOTE}` } }
    case 'quran':
      return { card: { title: 'Rak mushaf', book: true, body: `Mushaf Al-Qur'an disediakan di rak ruang shalat untuk dibaca di tempat. Setelah selesai, kembalikan ke rak dan jangan diletakkan di lantai. Adab membaca dan memegang mushaf dijelaskan pembimbing Anda. Di permainan ini rak membuka buku doa. ${NOTE}` } }
    case 'shoes': {
      if (!shoes) return { shoes: f.id, card: { title: 'Sandal disimpan', body: `Sandal Anda disimpan di ${f.name}, nomor rak ${f.code}. Ingat gerbang dan nomor raknya, karena masjid ini punya banyak pintu. Sebagian jamaah memilih membawa sandal dalam kantong. Nomor rak ini simulasi; di lokasi, ikuti arahan petugas dan pembimbing.` } }
      if (shoes === f.id) return { shoes: null, card: { title: 'Sandal diambil', body: `Sandal dari rak ${f.code} sudah Anda pakai kembali.` } }
      const mine = facilityById(shoes)
      return { card: { title: 'Bukan rak Anda', body: `Sandal Anda tidak di rak ini. Anda menyimpannya di ${mine?.name ?? 'rak lain'}, nomor rak ${mine?.code ?? '-'}.`, go: mine ? [{ to: mine.node, label: 'Tunjukkan jalan ke rak saya' }] : undefined } }
    }
    case 'board':
      return { card: { title: f.name, body: '' } }
    case 'rest':
      return { sit: true, card: { title: 'Beristirahat', body: `Duduklah sejenak bila lelah, terutama sebelum atau sesudah tawaf dan sa'i. Minum yang cukup dan beri tahu pembimbing bila Anda merasa tidak sehat. Gerakkan tongkat arah untuk berdiri lagi. ${NOTE}` } }
    case 'wudhu':
      return { card: { title: 'Tempat wudhu', body: `Di permainan ini tempat wudhu berada di pelataran, di luar ruang shalat, dengan area terpisah untuk pria dan wanita. Berwudhulah sebelum masuk masjid, dan ingat jalan kembali ke gerbang Anda. Tata cara wudhu dijelaskan pembimbing Anda; permainan ini hanya menunjukkan fasilitasnya. ${NOTE}` } }
    case 'toilet':
      return { card: { title: 'Toilet', body: `Di permainan ini toilet berada di pelataran, di luar ruang shalat, terpisah untuk pria dan wanita. Sebaiknya ke toilet sebelum masuk masjid, karena dari Mataf jaraknya jauh dan jalannya padat. Di lokasi, ikuti papan petunjuk dan arahan petugas. ${NOTE}` } }
    case 'pray':
      return { card: { title: 'Area shalat', body: `Karpet di samping lorong ini adalah area shalat. Tiap saf satu deret karpet: semuanya melengkung menghadap Ka'bah. Jamaah di sini sedang shalat sunnah sendiri-sendiri atau duduk; jangan berjalan tepat di depan orang yang sedang shalat, lewatlah di lorong. Di permainan ini saf pria di depan dan saf wanita di belakang; di lokasi, area shalat pria dan wanita diatur petugas. Gerakan jamaah di sini peragaan yang disederhanakan dan dipercepat, tanpa azan dan tanpa jadwal. ${PRAYER_NOTE} Tanyakan tata caranya kepada pembimbing Anda. ${NOTE}` } }
    case 'info':
      return { card: { title: f.name, dua: f.info!.dua, body: `${f.info!.fungsi}\n\nAdab: ${f.info!.adab}\n\n${NOTE}` } }
  }
}
/** judul kartu yang berasal dari fasilitas: kartu ini ditutup otomatis saat pemain menjauh */
export const FACILITY_TITLES = new Set(['Air Zamzam', 'Rak mushaf', 'Sandal disimpan', 'Sandal diambil', 'Bukan rak Anda', 'Beristirahat', 'Tempat wudhu', 'Toilet', 'Area shalat', ...FACILITIES.filter((f) => f.kind === 'board' || f.kind === 'info').map((f) => f.name)])

import { GATES, type Pt } from '../config/haram'
import { safStand } from '../config/saf'
import { HIJR, KAABA, MATAF } from '../config/world'
import { findPath } from '../logic/navgraph'
import { GUARD_VEST, MUTAWWIF_LOOK, TOURLEADER_LOOK, makeLook, rng, type Look } from '../render/people/look'
import { MATAF_Y } from '../config/turunMataf'
import { FLOOR_Y } from '../config/masaaUpper'
import { HARAM_NAV } from './haramNav'
import { BALCONY_STANDS, UPPER_WALKS, escalatorTrip, tripPose, type Trip, type TripPose } from './haramUpper'
import { UPPER_Y } from './interior'
import { PRAY_LEN, PRAY_SHARE, praySlots, type PrayTiming } from './haramPrayer'

/**
 * Kerumunan Masjidil Haram (master prompt V2 bagian 10, digabung dengan V12 fase I): jamaah tawaf dengan kecepatan beragam,
 * jamaah lanjut usia, rombongan berformasi di belakang Tour Leader atau mutawwif, jamaah yang berdiri berdoa, pengunjung yang
 * keluar-masuk lewat gerbang, petugas keamanan dan petugas kebersihan.
 *
 * Posisi tiap orang adalah FUNGSI MURNI DARI WAKTU (`crowdPose`), tanpa angka acak saat berjalan. Karena itu seluruh jalur bisa
 * diuji: tidak ada satu pun orang yang masuk Ka'bah atau Hijir Ismail (termasuk dindingnya) — tawaf yang memotong Hijir Ismail tidak sah.
 * Kerumunan tidak punya tabrakan fisik, jadi tidak pernah menghalangi pemain; orang yang berjalan hanya menyingkir dari pemain (`sidestep`).
 * Jumlah, peran, warna seragam dan jalur adalah rancangan permainan, bukan data lapangan.
 */
export type CrowdRole = 'tawaf' | 'lansia' | 'rombongan' | 'pemimpin' | 'mutawwif' | 'berdoa' | 'shalat' | 'gerbang' | 'keamanan' | 'kebersihan' | 'eskalator' | 'lantai2' | 'balkon'
export const ROLE_LABEL: Record<CrowdRole, string> = {
  tawaf: 'Jamaah tawaf', lansia: 'Jamaah lanjut usia', rombongan: 'Anggota rombongan', pemimpin: 'Tour Leader', mutawwif: 'Mutawwif',
  berdoa: 'Jamaah berdiri berdoa', shalat: 'Jamaah di zona shalat', gerbang: 'Pengunjung gerbang', keamanan: 'Petugas keamanan', kebersihan: 'Petugas kebersihan',
  eskalator: 'Jamaah naik-turun eskalator', lantai2: 'Jamaah di lantai atas', balkon: 'Jamaah di balkon lantai atas',
}
export interface CrowdNpc {
  role: CrowdRole
  /** tampilan khusus; kosong = tampilan jamaah acak menurut nomor urut (render/people/Figures.tsx) */ look?: Look
  /** selisih fase langkah, supaya tidak semua orang melangkah serempak */ bob: number
  /** mengelilingi Ka'bah berlawanan arah jarum jam: jari-jari, sudut awal, kecepatan sudut (rad/detik, selalu positif) */ ring?: { r: number; a0: number; w: number }
  /** tinggi lantai tempat orang ini berada (kosong = lantai dasar; Mataf = MATAF_Y); perjalanan antarlantai memakai `trip` */ y?: number
  /** perjalanan antarlantai lewat eskalator, fungsi murni dari waktu (data/haramUpper.ts) */ trip?: Trip
  /** berdiri di tempat */ stand?: { pos: Pt; ry: number }
  /** di saf zona shalat (selalu bersama `stand`): irama gerakan shalatnya, lihat data/haramPrayer.ts */ pray?: PrayTiming
  /** bolak-balik di jalur: titik-titik jalur, panjang kumulatif, kecepatan, posisi awal, jarak ke kanan dari garis jalur, dan tinggi tiap titik (kosong = `y`) */ path?: { pts: Pt[]; cum: number[]; len: number; v: number; s0: number; side: number; ys?: number[] }
}

/** titik terjauh Hijir Ismail (sisi luar dindingnya) dari pusat Ka'bah, dan jari-jari tawaf terdekat yang dipakai kerumunan */
export const HIJR_REACH = KAABA.sizeZ / 2 + HIJR.depth + HIJR.wallThickness
export const TAWAF_MIN_R = 17
export const TAWAF_MAX_R = MATAF.outer - 2
/** di dalam Ka'bah atau Hijir Ismail (termasuk dinding), dengan jarak aman `pad` */
export function inKaabaOrHijr(x: number, z: number, pad = 0): boolean {
  const c = Math.cos(KAABA.yaw), s = Math.sin(KAABA.yaw), lx = x * c - z * s, lz = x * s + z * c
  if (Math.abs(lx) < KAABA.sizeX / 2 + pad && Math.abs(lz) < KAABA.sizeZ / 2 + pad) return true
  // Hijir Ismail di sisi -z lokal: setengah lonjong dari dinding Ka'bah sampai sisi luar dindingnya
  const d = -(lz + KAABA.sizeZ / 2)
  if (d < -pad) return false
  const a = HIJR.halfWidth + HIJR.wallThickness + pad, b = HIJR.depth + HIJR.wallThickness + pad
  return (lx * lx) / (a * a) + (Math.max(0, d) * Math.max(0, d)) / (b * b) < 1
}

/**
 * pembagian peran untuk `count` orang; jumlahnya selalu tepat `count`, jadi beban gambar tidak bertambah.
 * `pray` = bagian yang berada di zona shalat (menurut waktu, config/timeOfDay.ts); mereka diambil dari jamaah yang bertawaf.
 */
export function crowdShare(count: number, pray = PRAY_SHARE): Record<CrowdRole, number> {
  const n = Math.max(0, Math.floor(count)), big = n >= 20
  const keamanan = big ? Math.min(10, Math.max(2, Math.round(n * 0.05))) : 0
  const kebersihan = big ? Math.min(4, Math.max(1, Math.round(n * 0.03))) : 0
  const gerbang = big ? Math.min(36, Math.round(n * 0.1)) : 0, berdoa = big ? Math.min(30, Math.round(n * 0.05)) : 0
  const shalat = big ? Math.max(3, Math.round(n * Math.max(0, Math.min(0.15, pray)))) : 0
  const groups = n >= 300 ? 4 : n >= 100 ? 2 : n >= 30 ? 1 : 0
  const pemimpin = Math.ceil(groups / 2), mutawwif = Math.floor(groups / 2), rombongan = groups * GROUP_SIZE
  // lantai atas (V3 fase D): naik-turun eskalator, berjalan di teras dan ruang shalat lantai 2, berdiri di balkon
  const eskalator = !big ? 0 : n >= 100 ? 4 : n >= 40 ? 3 : 1, lantai2 = !big ? 0 : n >= 40 ? Math.min(14, Math.max(2, Math.round(n * 0.04))) : 1, balkon = !big ? 0 : n >= 40 ? Math.min(BALCONY_STANDS.length, Math.max(1, Math.round(n * 0.02))) : 1
  const ring = n - keamanan - kebersihan - gerbang - berdoa - shalat - pemimpin - mutawwif - rombongan - eskalator - lantai2 - balkon
  const lansia = Math.round(ring * 0.12)
  return { tawaf: ring - lansia, lansia, rombongan, pemimpin, mutawwif, berdoa, shalat, gerbang, keamanan, kebersihan, eskalator, lantai2, balkon }
}
export const GROUP_SIZE = 5
/** jari-jari lingkar tiap rombongan; yang ke-1 dan 3 dipimpin Tour Leader, yang ke-2 dan 4 dipimpin mutawwif */
const GROUP_R = [30, 44, 37, 51]
/** jarak antarlajur tawaf (m), dan jarak paling rapat dua orang selajur */
export const LANE = 0.95, LANE_GAP = 1.2
/**
 * Lajur tawaf: lingkaran-lingkaran sepusat yang masing-masing berjalan dengan satu kecepatan, jadi orang selajur tidak pernah saling menembus dan orang di lajur sebelah lewat di sampingnya.
 * Lebih rapat di dekat Ka'bah, makin longgar ke luar, seperti keadaan sebenarnya. Kerapatannya PERKIRAAN dan jauh di bawah keadaan ramai: perangkat biasa tidak sanggup menggambar puluhan ribu orang.
 * Lajur yang dipakai rombongan dikosongkan. `pelan` = lajur jamaah lanjut usia: di lingkar luar, satu dari empat.
 */
function lanes(groups: number, pelan: boolean): { r: number; cap: number; w: number }[] {
  const out: { r: number; cap: number; w: number }[] = []
  for (let k = 0, r = TAWAF_MIN_R + 0.4; r <= TAWAF_MAX_R - 0.2; k++, r += LANE) {
    if (GROUP_R.slice(0, groups).some((g) => Math.abs(g - r) < 1.6)) continue
    if ((r > 38 && k % 4 === 0) !== pelan) continue
    out.push({ r, cap: Math.floor((Math.PI * 2 * r) / LANE_GAP), w: r * (0.22 + 1.5 * Math.exp(-(r - TAWAF_MIN_R) / 11)) })
  }
  return out
}
/** bagi `count` orang ke lajur menurut bobotnya (sisa terbesar didahulukan), paling banyak `cap` per lajur */
function fill(list: { cap: number; w: number }[], count: number): number[] {
  const sum = list.reduce((a, l) => a + l.w, 0) || 1, want = list.map((l) => (l.w / sum) * count), n = list.map((l, i) => Math.min(l.cap, Math.floor(want[i])))
  const order = list.map((_, i) => i).sort((a, b) => want[b] - Math.floor(want[b]) - (want[a] - Math.floor(want[a])) || a - b)
  for (let left = count - n.reduce((a, b) => a + b, 0), turn = 0; left > 0 && turn < 200; turn++) for (const i of order) if (left > 0 && n[i] < list[i].cap) { n[i]++; left-- }
  return n
}

const gate = (id: string) => GATES.find((g) => g.id === id)!
const navNode = (id: string) => HARAM_NAV.nodes.find((n) => n.id === id)!
/** jalur pengunjung: dari luar tiap gerbang, turun lewat tangga lorongnya, sampai tepi Mataf, mengikuti rute peta. Simpul tangganya tepat di kaki dan puncak, jadi tingginya lurus di antaranya */
export const GATE_ROUTES: { pts: Pt[]; ys: number[] }[] = ([['plaza', 'mataf_s'], ['umrah_out', 'mataf_nw'], ['g_fahd', 'mataf_w'], ['ajyad_luar', 'ajyad_ruang'], ['jalur_luar', 'ajyad_ruang'], ['syub_luar', 'syub_lajur']] as [string, string][]).map(([a, b]) => (findPath(HARAM_NAV, a, b) ?? [a, b]).filter((id) => !id.startsWith('f_')).map(navNode)).map((r) => ({ pts: r.map((n) => n.pos), ys: r.map((n) => FLOOR_Y[n.floor]) }))
/** jalur petugas kebersihan: busur di tepi luar pelataran tawaf */
const sweepArc = (a0: number): Pt[] => Array.from({ length: 13 }, (_, k) => { const a = a0 + (k * Math.PI) / 36; return [Math.cos(a) * (MATAF.outer - 2.5), -Math.sin(a) * (MATAF.outer - 2.5)] as Pt })
export function pathOf(pts: Pt[], v: number, s0: number, side: number, ys?: number[]) {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return { pts, cum, len: cum[cum.length - 1], v, s0, side, ys }
}
/** pos jaga petugas keamanan: dua di sisi dalam tiap gerbang yang punya lorong, lalu empat di tepi pelataran tawaf */
export const GUARD_POSTS: { pos: Pt; ry: number; y?: number }[] = [
  ...['abdulaziz', 'umrah', 'fahd'].flatMap((id) => {
    const g = gate(id).pos, l = Math.hypot(g[0], g[1]), u: Pt = [-g[0] / l, -g[1] / l], p: Pt = [-u[1], u[0]]
    // menghadap ke arah gerbang (orang yang masuk)
    return [-1, 1].map((s) => ({ pos: [g[0] + u[0] * 5 + p[0] * s * 3.4, g[1] + u[1] * 5 + p[1] * s * 3.4] as Pt, ry: Math.atan2(-u[0], -u[1]) }))
  }),
  ...[0.5, 2.1, 3.7, 5.2].map((a) => { const x = Math.cos(a) * (MATAF.outer + 1), z = -Math.sin(a) * (MATAF.outer + 1); return { pos: [x, z] as Pt, ry: Math.atan2(-x, -z), y: MATAF_Y } }),
]
const GUARD: Partial<Look> = { female: false, age: 1, outfit: 'staff', vest: GUARD_VEST, cloth: '#5b6b4a', cloth2: '#2b2f38', idCard: true, sling: false, beard: 0 }
const CLEANER: Partial<Look> = { female: false, age: 1, outfit: 'koko', cloth: '#2f8f6b', cloth2: '#2f8f6b', idCard: true, sling: false }

/** susun kerumunan `count` orang; hasilnya tetap untuk `seed` yang sama */
export function buildCrowd(count: number, seed = 7, pray = PRAY_SHARE): CrowdNpc[] {
  const share = crowdShare(count, pray), r = rng(seed * 977 + count), out: CrowdNpc[] = []
  const groups = share.pemimpin + share.mutawwif
  const ringed = (n: number, pelan: boolean, vLo: number, vHi: number, put: (ring: NonNullable<CrowdNpc['ring']>, i: number) => void) => {
    const list = lanes(groups, pelan); let i = 0
    fill(list, n).forEach((k, j) => {
      const { r: rad } = list[j], w = (vLo + r() * (vHi - vLo)) / rad, step = (Math.PI * 2) / Math.max(1, k), from = r() * Math.PI * 2, loose = Math.max(0, step - LANE_GAP / rad)
      for (let q = 0; q < k; q++) put({ r: rad + (r() - 0.5) * 0.16, a0: from + q * step + r() * loose, w }, i++)
    })
  }
  ringed(share.tawaf, false, 0.9, 1.4, (ring) => out.push({ role: 'tawaf', y: MATAF_Y, bob: r() * 6, ring }))
  // lanjut usia: lebih pelan dan di lingkar luar yang lebih lengang
  ringed(share.lansia, true, 0.5, 0.75, (ring, i) => out.push({ role: 'lansia', y: MATAF_Y, bob: r() * 6, look: makeLook(seed * 131 + i, 'haram', { age: 2, hair: '#6b6b6b' }), ring }))
  // rombongan: pemimpin di depan, anggota dua baris di belakangnya dengan kecepatan sudut yang sama
  for (let g = 0; g < groups; g++) {
    const R = GROUP_R[g], a0 = r() * Math.PI * 2, w = 0.8 / R, [role, look]: [CrowdRole, Look] = g % 2 ? ['mutawwif', MUTAWWIF_LOOK] : ['pemimpin', TOURLEADER_LOOK]
    out.push({ role, look, y: MATAF_Y, bob: r() * 6, ring: { r: R, a0, w } })
    for (let k = 0; k < GROUP_SIZE; k++) { const row = 1 + Math.floor(k / 3), col = (k % 3) - 1; out.push({ role: 'rombongan', y: MATAF_Y, bob: r() * 6, ring: { r: R + col * 0.9, a0: a0 - (row * 1.3) / R, w } }) }
  }
  // berdiri berdoa di tepi luar pelataran, di garis saf, menghadap Ka'bah
  for (let i = 0; i < share.berdoa; i++) { const a = r() * Math.PI * 2, rad = MATAF.outer - 4 + r() * 3, [x, z] = safStand(Math.cos(a) * rad, -Math.sin(a) * rad); out.push({ role: 'berdoa', y: MATAF_Y, bob: 0, stand: { pos: [x, z], ry: Math.atan2(-x, -z) } }) }
  // jamaah di zona shalat: tiap orang punya saf dan tempatnya sendiri; pria di saf depan, wanita di saf belakang. Satu dari empat hanya duduk.
  // Bila tempat habis (tidak terjadi pada jumlah yang dipakai permainan), sisanya berdiri berdoa di tepi pelataran.
  const slots = praySlots(share.shalat)
  for (let i = 0; i < share.shalat; i++) {
    const s = slots[i]
    if (s) out.push({ role: 'shalat', bob: 0, look: makeLook(seed * 419 + i, 'haram', { female: s.female, elder: false, cane: false }), stand: { pos: s.pos, ry: s.ry }, pray: { off: r() * PRAY_LEN, tempo: 0.85 + r() * 0.3, sit: i % 4 === 3 } })
    else { const a = r() * Math.PI * 2, rad = MATAF.outer - 4 + r() * 3, [x, z] = safStand(Math.cos(a) * rad, -Math.sin(a) * rad); out.push({ role: 'shalat', y: MATAF_Y, bob: 0, stand: { pos: [x, z], ry: Math.atan2(-x, -z) } }) }
  }
  for (let i = 0; i < share.gerbang; i++) { const { pts, ys } = GATE_ROUTES[i % GATE_ROUTES.length]; out.push({ role: 'gerbang', bob: r() * 6, path: pathOf(pts, 1 + r() * 0.4, r() * 2, 0.7 + r() * 0.4, ys) }) }
  for (let i = 0; i < share.keamanan; i++) out.push({ role: 'keamanan', bob: 0, look: makeLook(seed * 211 + i, 'city', GUARD), y: GUARD_POSTS[i % GUARD_POSTS.length].y, stand: GUARD_POSTS[i % GUARD_POSTS.length] })
  for (let i = 0; i < share.kebersihan; i++) out.push({ role: 'kebersihan', y: MATAF_Y, bob: r() * 6, look: makeLook(seed * 307 + i, 'city', CLEANER), path: pathOf(sweepArc(0.3 + i * 1.57), 0.7, r() * 2, 0) })
  for (let i = 0; i < share.eskalator; i++) { const trip = escalatorTrip(i, 0, 1 + r() * 0.25); trip.off = ((i + r() * 0.5) / share.eskalator) * trip.len; out.push({ role: 'eskalator', bob: r() * 6, trip }) }
  for (let i = 0; i < share.lantai2; i++) out.push({ role: 'lantai2', bob: r() * 6, y: UPPER_Y, path: pathOf(UPPER_WALKS[i % UPPER_WALKS.length], 0.8 + r() * 0.4, r() * 2, 0.5 + r() * 0.3) })
  for (let i = 0; i < share.balkon; i++) out.push({ role: 'balkon', bob: 0, y: UPPER_Y, stand: BALCONY_STANDS[i % BALCONY_STANDS.length] })
  return out
}

/** titik pada garis jalur pada jarak `d` dari awalnya, dan tingginya bila jalurnya berpindah lantai */
function centre(p: NonNullable<CrowdNpc['path']>, d: number): [number, number, number?] {
  const q = Math.max(0, Math.min(p.len, d))
  let i = 1
  while (i < p.cum.length - 1 && p.cum[i] < q) i++
  const a = p.pts[i - 1], b = p.pts[i], k = (q - p.cum[i - 1]) / (p.cum[i] - p.cum[i - 1] || 1)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, p.ys && p.ys[i - 1] + (p.ys[i] - p.ys[i - 1]) * k]
}
/** jamaah yang sedang di saf, untuk penghalang lembut pemain (logic/prayBarrier.ts) */
export const worshippersOf = (list: CrowdNpc[]) => list.filter((n) => n.pray && n.stand).map((n) => ({ x: n.stand!.pos[0], z: n.stand!.pos[1], ry: n.stand!.ry, ...(n.y === UPPER_Y ? { lantai: 1 } : {}) }))
export interface CrowdPose { x: number; z: number; ry: number; moving: boolean; /** tinggi pijakan */ y: number; /** tidak digambar (sedang di dalam lift) */ hidden?: boolean }
const TP = { x: 0, y: 0, z: 0, ry: 0, moving: false, hidden: false } as TripPose
/** posisi dan arah hadap orang `n` pada detik `t` */
export function crowdPose(n: CrowdNpc, t: number, out: CrowdPose): CrowdPose {
  out.y = n.y ?? 0; out.hidden = false
  if (n.trip) {
    const p = tripPose(n.trip, t, TP)
    out.x = p.x; out.y = p.y; out.z = p.z; out.ry = p.ry; out.moving = p.moving; out.hidden = p.hidden
  } else if (n.ring) {
    const a = n.ring.a0 + n.ring.w * t
    out.x = Math.cos(a) * n.ring.r; out.z = -Math.sin(a) * n.ring.r; out.ry = Math.atan2(-Math.sin(a), -Math.cos(a)); out.moving = true
  } else if (n.path) {
    // bolak-balik: berangkat di sisi kanan jalur, kembali di sisi kanan arah sebaliknya; menjelang ujung merapat ke garis jalur lalu berbalik
    const p = n.path, L = p.len, u = (((p.s0 * L + p.v * t) % (2 * L)) + 2 * L) % (2 * L), fwd = u < L, d = fwd ? u : 2 * L - u
    // arah jalan diambil dari dua titik 1,5 m di belakang dan di depan pada garis jalur, supaya belokan jalur dilalui mulus
    const c = centre(p, d), a = centre(p, d - 1.5), b = centre(p, d + 1.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const dx = ((b[0] - a[0]) / l) * (fwd ? 1 : -1), dz = ((b[1] - a[1]) / l) * (fwd ? 1 : -1)
    out.y = c[2] ?? out.y
    const off = p.side * Math.min(1, Math.min(d, L - d) / 2)
    // kanan arah jalan (+X timur, +Z selatan): (-dz, dx)
    out.x = c[0] - dz * off; out.z = c[1] + dx * off; out.ry = Math.atan2(dx, dz); out.moving = true
  } else {
    const s = n.stand!
    out.x = s.pos[0]; out.z = s.pos[1]; out.ry = s.ry; out.moving = false
  }
  return out
}

/** jarak menyingkir dari pemain */
export const SIDESTEP_R = 1.3
/**
 * Orang yang berjalan menyingkir dari pemain supaya tidak berjalan menembusnya. Orang yang sedang tawaf tidak pernah terdorong
 * ke dalam jari-jari tawaf terdekat, jadi menyingkir tidak bisa membawanya ke Hijir Ismail.
 */
export function sidestep(pose: CrowdPose, px: number, pz: number, ring: boolean): void {
  const dx = pose.x - px, dz = pose.z - pz, d = Math.hypot(dx, dz)
  if (d >= SIDESTEP_R) return
  const k = (SIDESTEP_R - d) / (d || 1)
  pose.x += (d ? dx : 1) * k; pose.z += (d ? dz : 0) * k
  if (ring) { const rad = Math.hypot(pose.x, pose.z); if (rad < TAWAF_MIN_R) { const f = TAWAF_MIN_R / (rad || 1); pose.x = rad ? pose.x * f : TAWAF_MIN_R; pose.z *= rad ? f : 0 } }
}
/** tingkat detail animasi: orang yang jauh dari kamera diperbarui lebih jarang (tiap 1, 2 atau 4 frame) dan tanpa ayunan langkah */
export const lodEvery = (dist: number) => (dist > 90 ? 4 : dist > 45 ? 2 : 1)

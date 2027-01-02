import { fromFahd, type Pt } from '../config/haram'
import { MEZ_Y } from '../config/fahd'
import { INNER_ESC, INNER_RIDES } from '../config/haramEscalators'
import { HARAM_NAV } from './haramNav'
import { INTERIOR, UPPER_Y } from './interior'

/**
 * Perjalanan NPC antarlantai di Masjidil Haram (master prompt V3 bagian 10): naik eskalator dalam di samping Gerbang Raja Fahd, berhenti
 * di lorong tengah lantai atas, turun lagi; berjalan-jalan di lantai atas; dan jamaah berkursi roda yang naik-turun lewat lift.
 * Semua posisi adalah FUNGSI MURNI DARI WAKTU (`tripPose`), jadi seluruh jalur bisa diuji terhadap dinding, tiang, pagar dan lubang lantai.
 * Titik-titik jalur memakai simpul graf navigasi (data/haramNav.ts) yang ruasnya sudah diuji bebas tiang.
 * LIFT UNTUK NPC ADALAH SIMULASI SEDERHANA: orangnya menunggu di depan pintu, tidak digambar selama "di dalam lift", lalu muncul di depan
 * pintu lantai tujuan. Kabin lift yang sebenarnya dipanggil bila sedang tidak dipakai pemain, tetapi NPC tidak digambar di dalam kabin.
 */
export type P3 = [number, number, number]
export type LegKind = 'walk' | 'ride' | 'wait' | 'hidden'
export interface TripLeg {
  kind: LegKind; a: P3; b: P3
  /** detik mulai (dalam satu putaran) dan lamanya */ t0: number; dur: number
  /** arah hadap selama diam */ ry: number
  /** leg tunggu di depan pintu lift di lantai ini (nomor lantai lift barat: 0 Mataf, 1 dasar, 2 atas): kabin dipanggil ke sini; leg `hidden` sesudahnya = sedang di dalam lift menuju `to` */ lift?: number; to?: number
}
export interface Trip { legs: TripLeg[]; /** lama satu putaran (detik) */ len: number; /** selisih waktu mulai */ off: number; /** jarak ke kanan dari garis jalur saat berjalan */ side: number }
export interface Stop {
  p: Pt; y: number
  /** berhenti sekian detik setelah tiba, menghadap `face` (bila diisi) */ pause?: number; face?: number
  /** leg MENUJU titik ini adalah eskalator: berdiri diam, lamanya `ride` detik */ ride?: number
  /** setelah tiba dan berhenti: masuk lift di lantai `lift`, tidak digambar `hide` detik, lalu muncul di titik berikutnya */ hide?: number; lift?: number
}

const yaw = (a: P3, b: P3) => Math.atan2(b[0] - a[0], b[2] - a[2])
/** susun perjalanan melingkar dari daftar titik; titik terakhir kembali ke titik pertama */
export function buildTrip(stops: Stop[], v: number, off = 0, side = 0): Trip {
  const legs: TripLeg[] = []
  let t = 0, ry = 0
  const at = (s: Stop): P3 => [s.p[0], s.y, s.p[1]]
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i], n = stops[(i + 1) % stops.length], a = at(s), b = at(n)
    if (s.pause) { legs.push({ kind: 'wait', a, b: a, t0: t, dur: s.pause, ry: s.face ?? ry, lift: s.hide ? s.lift : undefined }); t += s.pause }
    if (s.hide) { legs.push({ kind: 'hidden', a, b, t0: t, dur: s.hide, ry, to: n.y > 3 ? 2 : 1 }); t += s.hide; ry = s.face ?? ry; continue }
    const d = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (d < 1e-6) continue
    ry = yaw(a, b)
    const dur = n.ride ?? d / v
    legs.push({ kind: n.ride ? 'ride' : 'walk', a, b, t0: t, dur, ry }); t += dur
  }
  return { legs, len: t, off, side }
}

export interface TripPose { x: number; y: number; z: number; ry: number; moving: boolean; hidden: boolean; leg: TripLeg }
/** posisi pada detik `t` */
export function tripPose(trip: Trip, t: number, out: TripPose): TripPose {
  const u = (((t + trip.off) % trip.len) + trip.len) % trip.len
  let i = 0
  while (i < trip.legs.length - 1 && u >= trip.legs[i].t0 + trip.legs[i].dur) i++
  const L = trip.legs[i], k = L.dur > 0 ? Math.max(0, Math.min(1, (u - L.t0) / L.dur)) : 0
  out.leg = L; out.ry = L.ry; out.moving = L.kind === 'walk'; out.hidden = L.kind === 'hidden'
  if (L.kind === 'hidden') { out.x = L.a[0]; out.y = L.a[1]; out.z = L.a[2]; return out }
  out.x = L.a[0] + (L.b[0] - L.a[0]) * k; out.y = L.a[1] + (L.b[1] - L.a[1]) * k; out.z = L.a[2] + (L.b[2] - L.a[2]) * k
  if (L.kind === 'walk' && trip.side) {
    // menepi ke kanan arah jalan, kembali ke garis jalur di kedua ujung leg supaya belokan tetap di titik yang diuji
    const d = Math.hypot(L.b[0] - L.a[0], L.b[2] - L.a[2]), off = trip.side * Math.min(1, (Math.min(k, 1 - k) * d) / 1.5)
    out.x += -Math.cos(L.ry) * off; out.z += Math.sin(L.ry) * off
  }
  return out
}

const node = (id: string): Pt => HARAM_NAV.nodes.find((n) => n.id === id)!.pos as Pt
/** arah hadap ke Ka'bah */
const qibla = (p: Pt) => Math.atan2(-p[0], -p[1])
/**
 * Tempat berdiri di balkon teras barat: sejajar pagar yang menghadap Mataf, `d` meter dari titik pandang `balkon` (negatif = ke utara),
 * `east` meter lebih dekat ke pagar. Pagar di sini adalah tepi dalam teras (tepi pelataran Mataf dari (-72,4; -40,6) ke (-80,6; 3,2)).
 */
const RAIL_U: Pt = [-8.2 / Math.hypot(8.2, 43.8), 43.8 / Math.hypot(8.2, 43.8)]
export const balconySpot = (d: number, east = 0): Pt => [INTERIOR.balcony[0] + RAIL_U[0] * d + RAIL_U[1] * east, INTERIOR.balcony[1] + RAIL_U[1] * d - RAIL_U[0] * east]

/**
 * Perjalanan naik-turun eskalator dalam: lorong tengah di dalam Gerbang Raja Fahd → eskalator ke mezanin → eskalator ke lantai atas → lorong tengah lantai atas (berhenti
 * menghadap kiblat) → eskalator turun → kembali. Orang bernomor genap memakai kelompok selatan, yang ganjil kelompok utara.
 */
export function escalatorTrip(k: number, off: number, v: number): Trip {
  const s = INNER_ESC[k % 2], id = `esd_${s.id}`, mz = `mz_${s.id}`, lorong = node('esd_lorong1')
  const lajur = (group: string, up: boolean, y0: number, y1: number): Stop[] => { const r = INNER_RIDES.find((q) => q.group === group && q.up === up)!; return [{ p: [r.from[0], r.from[2]], y: y0 }, { p: [r.to[0], r.to[2]], y: y1, ride: r.seconds }] }
  const rest = fromFahd(s.side * (1.5 + (k % 3)), 35 + (k % 4) * 2.5)
  return buildTrip([
    { p: node('esd_lorong'), y: 0, pause: 3 + (k % 4) * 2 },
    { p: node(`${id}_sisi`), y: 0 },
    { p: node(`${id}_depan`), y: 0 },
    ...lajur(s.id, true, 0, MEZ_Y),
    { p: node(`${mz}_a`), y: MEZ_Y },
    { p: node(`${mz}_b`), y: MEZ_Y },
    ...lajur(`${s.id}2`, true, MEZ_Y, UPPER_Y),
    { p: node(`${id}2_bordes`), y: UPPER_Y },
    { p: node(`${id}2_lajur1`), y: UPPER_Y },
    { p: lorong, y: UPPER_Y },
    { p: rest, y: UPPER_Y, pause: 7 + (k % 3) * 4, face: qibla(rest) },
    { p: lorong, y: UPPER_Y },
    { p: node(`${id}2_lajur1`), y: UPPER_Y },
    { p: node(`${id}2_bordes`), y: UPPER_Y },
    ...lajur(`${s.id}2`, false, UPPER_Y, MEZ_Y),
    { p: node(`${mz}_b`), y: MEZ_Y },
    { p: node(`${mz}_a`), y: MEZ_Y },
    ...lajur(s.id, false, MEZ_Y, 0),
    { p: node(`${id}_depan`), y: 0 },
    { p: node(`${id}_sisi`), y: 0 },
  ], v, off, 0.45)
}
/** jalur jalan-jalan di lantai atas (bolak-balik): teras barat, dan ruang shalat lantai 2 lewat pintu selatan teras */
export const UPPER_WALKS: Pt[][] = [
  ['teras_n', 'teras', 'lift_1', 'teras_s'].map(node),
  ['teras_s', 'pintu_t', 'pintu_s', 'lt2_lengkung', 'lt2_lajur', 'lt2_barat'].map(node),
]
/** tempat berdiri jamaah yang memandang Ka'bah dari balkon: di utara titik pandang, 1,6 m lebih dekat ke pagar */
export const BALCONY_STANDS: { pos: Pt; ry: number }[] = Array.from({ length: 6 }, (_, i) => { const pos = balconySpot(-5.5 - i * 1.6, 1.6); return { pos, ry: qibla(pos) } })

/** lama NPC "di dalam lift": pintu menutup, perjalanan, pintu membuka (detik) */
export const LIFT_RIDE = 9
const WHEEL_SPOT = balconySpot(-3.4)
/**
 * Jamaah berkursi roda dengan pendorongnya: dari lajur lantai dasar ke lift, naik, ke balkon teras, lalu kembali lewat lift.
 * Tidak pernah memakai eskalator, tangga atau ramp.
 */
export const WHEEL_TRIP: Trip = buildTrip([
  { p: node('lane_n'), y: 0, pause: 6 },
  { p: node('lane_s'), y: 0 },
  { p: node('lane_e'), y: 0 },
  { p: node('lift_0'), y: 0, pause: 4, face: -Math.PI / 2, hide: LIFT_RIDE, lift: 1 },
  { p: node('lift_1'), y: UPPER_Y, pause: 1.5, face: Math.PI / 2 },
  { p: node('teras'), y: UPPER_Y },
  { p: node('teras_n'), y: UPPER_Y },
  { p: node('teras_b'), y: UPPER_Y },
  { p: WHEEL_SPOT, y: UPPER_Y, pause: 14, face: qibla(WHEEL_SPOT) },
  { p: node('teras_b'), y: UPPER_Y },
  { p: node('teras_n'), y: UPPER_Y },
  { p: node('teras'), y: UPPER_Y },
  { p: node('lift_1'), y: UPPER_Y, pause: 4, face: -Math.PI / 2, hide: LIFT_RIDE, lift: 2 },
  { p: node('lift_0'), y: 0, pause: 1.5, face: Math.PI / 2 },
  { p: node('lane_e'), y: 0 },
  { p: node('lane_s'), y: 0 },
], 0.8)
/** kursi roda hadir bila kerumunan cukup ramai (dua orang ini di luar hitungan kerumunan, seperti kursi roda di Mas'a) */
export const WHEEL_MIN_CROWD = 40

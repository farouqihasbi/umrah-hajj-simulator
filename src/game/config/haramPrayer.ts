import type { Pt } from './haram'

/**
 * Zona shalat di ruang shalat lantai dasar (master prompt V3 bagian 9). Tiap zona adalah juring cincin yang berpusat di Ka'bah,
 * jadi garis safnya busur yang menghadap Ka'bah dari mana pun. LETAK, LUAS DAN JUMLAH SAF ADALAH PENEMPATAN SIMULASI,
 * bukan denah area shalat yang sebenarnya (letaknya dipilih di luar lingkar jalan turun ke Mataf, config/turunMataf.ts); di lokasi, area shalat pria dan wanita diatur petugas.
 * Berkas ini hanya berisi bentuk zona (tanpa ketergantungan), supaya bisa dipakai data fasilitas dan graf navigasi.
 */
export interface PrayerSector {
  id: string; name: string
  /** lorong gerbang di sebelah zona, sisi lorong tempat zona berada, dan jarak papan "Area shalat" dari gerbang di sepanjang lorong */
  gate: string; side: 1 | -1; signD: number
  /** titik tengah zona: menentukan arah juring dari Ka'bah */ centre: Pt
  /** jari-jari saf terdepan (paling dekat Ka'bah), jumlah saf, dan setengah lebar busur saf terdepan (meter) */
  r0: number; rows: number; half: number
}
/** catatan yang selalu menyertai keterangan zona shalat */
export const PRAYER_NOTE = 'Simulasi ini tidak menggantikan ibadah nyata dan bukan tuntunan tata cara shalat.'
/** jarak antarsaf dan lebar tempat satu orang di saf (meter) */
export const SAF_GAP = 1.4, SLOT_GAP = 0.75
/** titik berdiri di belakang tengah petak karpet (meter), supaya badan dari tumit sampai dahi saat sujud berada di petaknya sendiri. Ujinya di crowdModel.test.ts */
export const STAND_BACK = 0.45
/** saf 0..MEN_ROWS-1 untuk pria; setelah jeda beberapa saf kosong, saf WOMEN_FROM ke belakang untuk wanita */
export const MEN_ROWS = 8, WOMEN_FROM = 10

export const PRAYER_SECTORS: PrayerSector[] = [
  { id: 'selatan', name: 'Area shalat selatan', gate: 'abdulaziz', side: 1, signD: 23, centre: [-12, 143.5], r0: 138.5, rows: 14, half: 12 },
  { id: 'barat', name: 'Area shalat barat', gate: 'umrah', side: 1, signD: 44, centre: [-140, -2.1], r0: 130, rows: 14, half: 13 },
  { id: 'baratdaya', name: 'Area shalat perluasan Raja Fahd', gate: 'fahd', side: 1, signD: 104, centre: [-112, 118], r0: 150, rows: 14, half: 12 },
]
export const sectorAngle = (s: PrayerSector) => Math.atan2(-s.centre[1], s.centre[0])
/** setengah sudut juring (radian) */
export const sectorHalf = (s: PrayerSector) => s.half / s.r0
/** jumlah tempat di kiri dan kanan garis tengah saf */
export const sectorSlots = (s: PrayerSector) => Math.floor(s.half / SLOT_GAP)
/** titik di saf `row`, `j` tempat dari garis tengah (boleh pecahan) */
export function safPoint(s: PrayerSector, row: number, j: number): Pt {
  const r = s.r0 + row * SAF_GAP, a = sectorAngle(s) + (j * SLOT_GAP) / s.r0
  return [Math.cos(a) * r, -Math.sin(a) * r]
}
/** arah hadap ke Ka'bah (putaran y) dari titik (x, z) */
export const qiblaYaw = (x: number, z: number) => Math.atan2(-x, -z)
/**
 * Karpet lurus di Madinah (kiblat ke selatan, +z), petaknya dihitung dari tepi barat `x0` dan tepi selatan `z1`:
 * titik berdiri di petak terdekat dari (x, z). Gambarnya: `carpetTexture` di render/textures.ts.
 */
export function matSpot(x0: number, z1: number, x: number, z: number): Pt {
  const place = Math.floor((x - x0) / SLOT_GAP) + 0.5, row = Math.round((z1 - z - STAND_BACK) / SAF_GAP - 0.5) + 0.5
  return [x0 + place * SLOT_GAP, z1 - row * SAF_GAP - STAND_BACK]
}
/** titik (x, z) berada di dalam juring zona (dengan kelonggaran `pad` meter) */
export function inSector(s: PrayerSector, x: number, z: number, pad = 0): boolean {
  const r = Math.hypot(x, z)
  let d = Math.atan2(-z, x) - sectorAngle(s)
  d = Math.atan2(Math.sin(d), Math.cos(d))
  return r > s.r0 - SAF_GAP / 2 - pad && r < s.r0 + (s.rows - 0.5) * SAF_GAP + pad && Math.abs(d) * r < sectorHalf(s) * r + pad
}

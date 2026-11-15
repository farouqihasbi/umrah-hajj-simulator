import { AP_BUS_DOOR, AP_CLAIM, AP_GUIDE, AP_LANE, AP_LANE_X, AP_QUEUE, BUS } from '../config/airport'
import type { Step } from '../logic/mission'
import type { Hotspot, ZoneId } from './madinahMission'

export type ArrivalCity = 'jed' | 'med'
export interface AirportInfo {
  name: string
  city: string
  /** papan nama: baris Latin dan baris Arab */
  sign: [string, string]
  /** kota tujuan bus */
  dest: string
  destSign: [string, string]
  /** keterangan perjalanan darat; jarak dan waktu adalah PERKIRAAN */
  road: string
  hotel: string
  /** catatan pembimbing soal ihram; BELUM ditinjau pembimbing manasik */
  ihram: string
}
export const AIRPORTS: Record<ArrivalCity, AirportInfo> = {
  jed: {
    name: 'Bandara Internasional King Abdulaziz', city: 'Jeddah', sign: ['JEDDAH · KAIA', 'مطار الملك عبدالعزيز الدولي'],
    dest: 'Makkah', destSign: ['MAKKAH', 'مكة المكرمة'],
    road: 'Dari bandara Jeddah ke Makkah kira-kira 100 km lewat jalan raya, sekitar 1–1,5 jam bila lancar. Angka ini perkiraan.',
    hotel: 'hotel Tower Zamzam di kompleks Abraj Al-Bait',
    ihram: 'Jamaah yang langsung berumrah umumnya sudah berihram sebelum melewati miqat di pesawat. Ketentuan miqat ikuti arahan pembimbing manasik Anda.',
  },
  med: {
    name: 'Bandara Internasional Pangeran Mohammad bin Abdulaziz', city: 'Madinah', sign: ['MADINAH', 'مطار الأمير محمد بن عبدالعزيز الدولي'],
    dest: 'Madinah', destSign: ['AL MADINAH', 'المدينة المنورة'],
    road: 'Dari bandara Madinah ke kawasan Masjid Nabawi kira-kira 15–20 km, sekitar 20–30 menit bila lancar. Angka ini perkiraan.',
    hotel: 'Hotel Jamaah (hotel fiktif) di selatan Masjid Nabawi',
    ihram: 'Jamaah yang ke Madinah lebih dulu umumnya berihram nanti dari miqat Dzulhulaifah (Bir Ali) saat berangkat ke Makkah. Ikuti arahan pembimbing manasik Anda.',
  },
}

/** pintu bus di depan terminal: hanya dipakai sebagai tujuan misi */
export const airportExit = (zone: ArrivalCity): Hotspot => ({
  id: `${zone}-bus`, zone, pos: AP_BUS_DOOR, label: 'Naik bus rombongan',
  hint: 'Keluar terminal dan naik bus rombongan di depan pintu kedatangan',
  action: { type: 'travel', to: 'bus', by: 'door', arrive: BUS.spawn },
})
/** turun dari bus di depan hotel kota tujuan */
export function busExit(target: ZoneId): Hotspot {
  const madinah = target === 'city' || target === 'kamar'
  return {
    id: 'bus-out', zone: 'bus', pos: BUS.door, label: 'Turun dari bus',
    hint: 'Bus sudah tiba. Turun lewat pintu depan',
    action: { type: 'travel', to: madinah ? 'city' : 'makkah', by: 'door', arrive: madinah ? [-21, 204] : [-140, 298] },
  }
}

/** Misi "Tiba di Tanah Suci": dari pintu pesawat sampai koper diletakkan di kamar hotel */
export function arrivalSteps(city: ArrivalCity): Step[] {
  const A = AIRPORTS[city], mk = city === 'jed'
  const lobby: ZoneId = mk ? 'zlobby' : 'city', room: ZoneId = mk ? 'zroom' : 'kamar'
  return [
    { id: 'turun', zone: city, kind: 'reach', text: 'Ikuti lorong kedatangan menuju aula imigrasi', route: [[0, -46], [0, -36]],
      card: { title: `${A.name}, ${A.city}`, body: 'Siapkan paspor dan visa. Ikuti papan petunjuk: imigrasi, pengambilan bagasi, bea cukai, lalu pintu keluar. Aula ini tata ruang generik untuk simulasi, bukan denah terminal yang sebenarnya.' } },
    { id: 'antre', zone: city, kind: 'wait', text: 'Antre dengan tertib di lajur imigrasi', route: [AP_QUEUE], waitSec: 4 },
    { id: 'imigrasi', zone: city, kind: 'interact', text: 'Maju ke loket imigrasi', route: [AP_LANE], prompt: 'Serahkan paspor dan visa (simulasi)',
      card: { title: 'Pemeriksaan imigrasi', body: 'Petugas memeriksa paspor dan visa serta merekam sidik jari dan foto. Palang di samping loket sudah terbuka. Prosedur dan syarat masuk bisa berubah; ikuti informasi resmi dan arahan petugas.' } },
    { id: 'bagasi', zone: city, kind: 'reach', text: 'Menuju sabuk pengambilan bagasi', route: [[AP_LANE_X, -15], AP_CLAIM],
      card: { title: 'Pengambilan bagasi', body: 'Nomor label bagasi Anda tertera di layar ambil koper. Banyak koper yang mirip, jadi cocokkan nomornya, bukan warnanya.' } },
    { id: 'klaim', zone: city, kind: 'task', text: 'Ambil koper Anda dari sabuk bagasi (cocokkan nomor label)', route: [AP_CLAIM],
      card: { title: 'Koper sudah di tangan', body: 'Jalur bea cukai di selatan aula bagasi sekarang terbuka.' } },
    { id: 'beacukai', zone: city, kind: 'reach', text: 'Lewati pemeriksaan bea cukai', route: [[15, -7], [15, 9], [0, 11.5], [0, 17]],
      card: { title: 'Bea cukai', body: 'Barang bawaan dapat diperiksa dengan pemindai. Barang yang dilarang atau wajib dilaporkan diatur oleh otoritas setempat dan bisa berubah; periksa ketentuan resmi sebelum berangkat.' } },
    { id: 'pembimbing', zone: city, kind: 'interact', text: 'Temui pembimbing di titik kumpul rombongan', route: [AP_GUIDE], prompt: 'Lapor ke pembimbing rombongan',
      card: { title: 'Briefing pembimbing', body: `Rombongan dihitung ulang, lalu naik bus bersama menuju ${A.hotel}. ${A.ihram}` } },
    { id: 'duduk', zone: 'bus', kind: 'interact', text: 'Cari kursi Anda di dalam bus', route: [BUS.seat], prompt: 'Duduk di kursi',
      card: { title: `Berangkat ke ${A.dest}`, body: A.road, dua: 'safar' } },
    { id: 'perjalanan', zone: 'bus', kind: 'wait', text: `Perjalanan bus menuju ${A.dest}`, route: [BUS.seat], waitSec: 12,
      card: { title: `Tiba di ${A.dest}`, body: 'Bus berhenti di dekat hotel. Bawa koper Anda dan turun lewat pintu depan.' } },
    mk
      ? { id: 'checkin', zone: lobby, kind: 'interact', text: 'Check-in di resepsionis hotel', route: [[0, -4.5]], prompt: 'Check-in dan ambil kartu kamar',
          card: { title: 'Check-in selesai', body: 'Kartu kamar sudah diterima. Lift kamar ada di sisi timur lobi.' } }
      : { id: 'checkin', zone: lobby, kind: 'interact', text: 'Masuk ke hotel dan check-in di resepsionis', route: [[-21, 222], [-34, 236]], prompt: 'Check-in dan ambil kunci kamar',
          card: { title: 'Check-in selesai', body: 'Kunci kamar sudah diterima. Lift ada di sisi timur lobi.' } },
    { id: 'kamar', zone: room, kind: 'reach', text: 'Naik lift ke lantai kamar, lalu masuk kamar', route: [mk ? [0, 1] : [0, 0.5]] },
    { id: 'simpan', zone: room, kind: 'interact', text: 'Letakkan koper di kamar', route: [mk ? [-2, 2.2] : [1, -1.8]], prompt: 'Letakkan koper dan beristirahat',
      card: { title: 'Tiba di kamar', body: 'Perjalanan kedatangan selesai.' } },
  ]
}
export const ARRIVAL_STEPS: Record<ArrivalCity, Step[]> = { jed: arrivalSteps('jed'), med: arrivalSteps('med') }

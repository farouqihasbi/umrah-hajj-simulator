import { RAIL_PT, TRAIN } from '../config/rail'
import type { Step } from '../logic/mission'
import type { Hotspot } from './madinahMission'

/**
 * Modul Haramain Railway (Expansion Pack modul 2, versi awal): perjalanan kereta cepat Makkah → Madinah setelah umrah.
 * Stasiun Makkah → tiket → gerbang tiket → ruang tunggu → peron → gerbong → perjalanan → stasiun Madinah → pintu keluar.
 *
 * Keterangan umum tentang jalur ini ditulis sebagai PERKIRAAN (jarak, lama perjalanan, letak stasiun) dan bisa berubah; jadwal,
 * harga dan aturan tiket tidak dimodelkan. Tata ruang stasiun dan gerbong adalah rancangan interpretatif. Tiket di bawah adalah contoh.
 */
export const RAIL = {
  from: { name: 'Stasiun Kereta Cepat Makkah', sign: ['MAKKAH', 'محطة مكة المكرمة'] as [string, string] },
  to: { name: 'Stasiun Kereta Cepat Madinah', sign: ['AL MADINAH', 'محطة المدينة المنورة'] as [string, string] },
  /** tiket contoh pemain */
  ticket: { kelas: 'Ekonomi', car: 5, seat: '12A', platform: 2 },
  /** stasiun antara, dari Makkah ke Madinah */
  stops: ['Jeddah', 'Bandara King Abdulaziz', 'King Abdullah Economic City'],
  about: 'Kereta cepat Haramain menghubungkan Makkah dan Madinah lewat Jeddah, bandara King Abdulaziz dan King Abdullah Economic City. Jaraknya kira-kira 450 km dan perjalanan Makkah–Madinah memakan sekitar 2–3 jam. Angka ini perkiraan.',
}
export const ticketLine = (): string => `Peron ${RAIL.ticket.platform} · Gerbong ${RAIL.ticket.car} · Kursi ${RAIL.ticket.seat} · ${RAIL.ticket.kelas} (tiket contoh)`

/** pintu gerbong di peron 2 stasiun keberangkatan: hanya dipakai sebagai tujuan misi */
export const stationExit: Hotspot = {
  id: 'stmk-train', zone: 'stmk', pos: RAIL_PT.trainDoor, label: `Naik gerbong ${RAIL.ticket.car}`,
  hint: `Naik kereta di peron ${RAIL.ticket.platform}`,
  action: { type: 'travel', to: 'kereta', by: 'door', arrive: TRAIN.spawn },
}
/** turun dari gerbong di peron stasiun tujuan */
export const trainExit: Hotspot = {
  id: 'kereta-out', zone: 'kereta', pos: TRAIN.door, label: 'Turun dari kereta',
  hint: 'Kereta sudah tiba. Turun lewat pintu depan gerbong',
  action: { type: 'travel', to: 'stmd', by: 'door', arrive: RAIL_PT.alight },
}

export const RAIL_STEPS: Step[] = [
  { id: 'masuk', zone: 'stmk', kind: 'reach', text: 'Masuk ke aula stasiun kereta cepat Makkah', route: [RAIL_PT.hall],
    card: { title: RAIL.from.name, body: `${RAIL.about} Stasiun Makkah berada beberapa kilometer dari Masjidil Haram, jadi rombongan ke stasiun dengan bus. Aula ini tata ruang generik untuk simulasi, bukan denah stasiun yang sebenarnya.` } },
  { id: 'tiket', zone: 'stmk', kind: 'interact', text: 'Ambil tiket di loket (sisi barat aula)', route: [RAIL_PT.ticket], prompt: 'Tunjukkan paspor dan ambil tiket (simulasi)',
    card: { title: 'Tiket kereta', body: `Tiket Anda: ${ticketLine()}. Nomor peron, gerbong dan kursi tertera di tiket; cocokkan sebelum naik. Di dunia nyata tiket dipesan lebih dulu dan biasanya diurus Tour Leader untuk seluruh rombongan.` } },
  { id: 'gerbang', zone: 'stmk', kind: 'interact', text: 'Pindai tiket di gerbang tiket', route: [RAIL_PT.gate], prompt: 'Pindai tiket',
    card: { title: 'Gerbang tiket', body: 'Tiket dipindai dan gerbang terbuka. Barang bawaan dapat diperiksa dengan pemindai sebelum masuk ruang tunggu; ikuti arahan petugas.' } },
  { id: 'tunggu', zone: 'stmk', kind: 'wait', text: 'Tunggu panggilan naik di ruang tunggu', route: [RAIL_PT.wait], waitSec: 4,
    card: { title: 'Panggilan naik', body: `Penumpang ke Madinah dipersilakan menuju peron ${RAIL.ticket.platform}. Peron 1 untuk arah lain; lihat papan di atas pintu peron.` } },
  { id: 'peron', zone: 'stmk', kind: 'reach', text: `Menuju peron ${RAIL.ticket.platform} lewat pintu peron`, route: [RAIL_PT.toPlatform, RAIL_PT.platform],
    card: { title: `Peron ${RAIL.ticket.platform}`, body: `Kereta ke Madinah sudah di peron. Naik lewat pintu gerbong ${RAIL.ticket.car} dan jangan melewati garis kuning di tepi peron.` } },
  { id: 'duduk', zone: 'kereta', kind: 'interact', text: `Cari kursi ${RAIL.ticket.seat} di dalam gerbong`, route: [TRAIN.seat], prompt: 'Duduk di kursi',
    card: { title: 'Berangkat ke Madinah', body: `Kereta berhenti di ${RAIL.stops.join(', ')} sebelum Madinah. Di permainan ini perjalanan dipersingkat.`, dua: 'safar' } },
  { id: 'perjalanan', zone: 'kereta', kind: 'wait', text: 'Perjalanan kereta menuju Madinah', route: [TRAIN.seat], waitSec: 14,
    card: { title: 'Tiba di Madinah', body: 'Kereta berhenti di stasiun Madinah. Periksa barang bawaan Anda, lalu turun lewat pintu depan gerbong.' } },
  { id: 'tiba', zone: 'stmd', kind: 'reach', text: 'Turun dari kereta di peron stasiun Madinah', route: [RAIL_PT.platform],
    card: { title: RAIL.to.name, body: 'Ikuti papan pintu keluar: lewat pintu peron, ruang tunggu, gerbang tiket, lalu aula depan. Stasiun Madinah berada beberapa kilometer dari Masjid Nabawi; rombongan melanjutkan dengan bus.' } },
  { id: 'keluar', zone: 'stmd', kind: 'reach', text: 'Menuju pintu keluar stasiun', route: [RAIL_PT.toPlatform, RAIL_PT.gate, RAIL_PT.hall, RAIL_PT.plaza],
    card: { title: 'Tiba di Madinah', body: 'Perjalanan kereta selesai. Bus rombongan menunggu di depan stasiun untuk menuju hotel di dekat Masjid Nabawi.' } },
]

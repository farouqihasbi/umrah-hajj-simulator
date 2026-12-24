import type { Step } from '../logic/mission'
import { ABRAJ_DOOR } from '../config/abraj'
import { HOTELS } from './hotels'

const H = HOTELS.zamzam
/** titik mulai misi: pelataran di sudut barat laut podium, di dekat tempat bus berhenti */
export const ZAMZAM_START: [number, number] = [-138, 290]

/**
 * Misi "Check-in, Istirahat dan Belanja di Tower Zamzam":
 * depan hotel → lobi → check-in → lift → koridor → kamar → simpan koper → istirahat →
 * lobi → mal → toko kurma → beli → kembali ke kamar → simpan oleh-oleh di koper.
 * Interior hotel dan mal adalah rancangan interpretatif untuk latihan, bukan denah bangunan yang sebenarnya.
 */
export const ZAMZAM_STEPS: Step[] = [
  { id: 'depan', zone: 'makkah', kind: 'reach', text: 'Menuju pintu masuk hotel di kaki Tower Zamzam', route: [ABRAJ_DOOR.hotel.out],
    card: { title: 'Tower Zamzam', body: 'Hotel jamaah di simulasi ini berada di kompleks Abraj Al-Bait, di selatan pelataran Masjidil Haram. Interior hotel adalah rancangan interpretatif untuk latihan, bukan denah hotel yang sebenarnya.' } },
  { id: 'lobi', zone: 'zlobby', kind: 'reach', text: 'Masuk ke lobi hotel', route: [[0, 2]],
    card: { title: 'Lobi hotel', body: 'Resepsionis ada di depan Anda. Lift kamar di sisi timur, pintu ke mal di sisi barat, restoran di sisi tenggara, penitipan koper di sudut barat laut.' } },
  { id: 'checkin', zone: 'zlobby', kind: 'interact', text: 'Check-in di meja resepsionis', route: [[0, -4.5]], prompt: 'Check-in: tunjukkan paspor (simulasi)' },
  { id: 'lift', zone: 'zkor', kind: 'reach', text: 'Naik lift di sisi timur lobi ke lantai kamar Anda', route: [[8, 0]],
    card: { title: `Lantai ${H.floor}`, body: `Kamar ${H.roomNo} ada di sisi utara koridor, pintu yang berwarna lebih terang. Tempelkan kartu kamar di pintunya.` } },
  { id: 'kamar', zone: 'zroom', kind: 'reach', text: `Buka pintu kamar ${H.roomNo} dengan kartu kamar`, route: [[1.5, 1]],
    card: { title: `Kamar ${H.roomNo}`, body: 'Kamar berisi tempat tidur, lemari pakaian, meja, rak koper dan kamar mandi. Saklar lampu ada di dekat pintu.' } },
  { id: 'simpan', zone: 'zroom', kind: 'interact', text: 'Letakkan koper di rak koper', route: [[-2, 2.2]], prompt: 'Letakkan koper di rak' },
  { id: 'istirahat', zone: 'zroom', kind: 'interact', text: 'Beristirahat sejenak di tempat tidur', route: [[-2.4, -1.4]], prompt: 'Istirahat (majukan waktu)',
    card: { title: 'Istirahat', body: 'Waktu dimajukan. Setelah beristirahat, turun ke lobi untuk membeli oleh-oleh di mal.' } },
  { id: 'turun', zone: 'zlobby', kind: 'reach', text: 'Keluar kamar dan turun dengan lift ke lobi', route: [[6, -3]] },
  { id: 'kemal', zone: 'mall', kind: 'reach', text: 'Menuju Abraj Al-Bait Mall lewat pintu barat lobi', route: [[20, 0]],
    card: { title: 'Abraj Al-Bait Mall', body: 'Toko ada di lantai 1. Naik dengan eskalator di sisi barat atau lift kaca di sisi timur. Tata ruang mal ini rekonstruksi interpretatif, bukan denah resmi.' } },
  { id: 'eskalator', zone: 'mall', kind: 'reach', level: 1, text: 'Naik eskalator ke lantai 1', route: [[-13, 14], [-13, 10], [-13, -9]] },
  { id: 'toko', zone: 'mall', kind: 'reach', level: 1, text: 'Menuju Toko Kurma & Oleh-oleh', route: [[-13, -12], [0, -12]],
    card: { title: 'Toko Kurma & Oleh-oleh', body: 'Tekan tombol belanja, pilih kurma, lalu bayar di kasir. Uang di permainan ini simulasi dan harganya bukan harga pasar.' } },
  { id: 'belikurma', zone: 'mall', kind: 'task', level: 1, text: 'Beli kurma untuk oleh-oleh', route: [[0, -12]],
    card: { title: 'Kurma sudah dibeli', body: 'Barang ada di tas belanja Anda. Bawa kembali ke kamar hotel.' } },
  { id: 'turunmal', zone: 'mall', kind: 'reach', level: 0, text: 'Turun dengan eskalator ke lantai dasar', route: [[-16, -12], [-16, -8], [-16, 12]] },
  { id: 'kekamar', zone: 'zroom', kind: 'reach', text: 'Kembali ke kamar hotel lewat lobi dan lift', route: [[1.5, 1]] },
  { id: 'simpanoleh', zone: 'zroom', kind: 'task', text: 'Buka koper di rak dan masukkan oleh-oleh', route: [[-2, 2.2]] },
]

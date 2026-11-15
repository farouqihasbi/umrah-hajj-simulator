import type { Pilgrim } from '../logic/manager'

/** DATA CONTOH: nama-nama fiktif untuk simulasi peran Travel Manager, bukan data jamaah sungguhan */
const RAW: [string, 'L' | 'P', number][] = [
  ['Ahmad Fauzi', 'L', 1], ['Siti Rahmah', 'P', 1], ['Budi Santoso', 'L', 2], ['Aminah Lestari', 'P', 2], ['Rafi Santoso', 'L', 2],
  ['Rahmat Hidayat', 'L', 0], ['Fatimah Zahra', 'P', 3], ['Nur Aini', 'P', 3], ['Hasan Basri', 'L', 4], ['Khadijah Umar', 'P', 4],
  ['Yusuf Maulana', 'L', 0], ['Zainab Hasanah', 'P', 0], ['Ismail Saleh', 'L', 5], ['Maryam Saleh', 'P', 5], ['Hafsah Saleh', 'P', 5], ['Umar Saleh', 'L', 5],
  ['Abdul Karim', 'L', 0], ['Halimah Yusuf', 'P', 0], ['Salman Arif', 'L', 6], ['Aisyah Arif', 'P', 6], ['Idris Hakim', 'L', 0], ['Ruqayyah Noor', 'P', 0],
  ['Harun Wijaya', 'L', 7], ['Sumayyah Wijaya', 'P', 7], ['Bilal Pratama', 'L', 0], ['Asma Kurnia', 'P', 8], ['Laila Kurnia', 'P', 8],
  ['Zaid Firmansyah', 'L', 0], ['Safiyyah Putri', 'P', 0], ['Hamzah Nugraha', 'L', 9], ['Juwairiyah Nugraha', 'P', 9], ['Anas Nugraha', 'L', 9],
  ['Usman Effendi', 'L', 0], ['Ummu Kultsum', 'P', 0], ['Thalhah Ramadhan', 'L', 0], ['Hindun Sari', 'P', 0],
]
export const SAMPLE_PILGRIMS: Pilgrim[] = RAW.map(([name, sex, family], i) => ({ id: i + 1, name, sex, family }))
export const SAMPLE_TL = ['TL Farhan', 'TL Nadia', 'TL Rizky']
export const SAMPLE_MW = ['Ust. Hamid', 'Ust. Luthfi', 'Ustz. Hana']
/** jadwal contoh: urutan kegiatan yang sudah ada di permainan */
export const SAMPLE_SCHEDULE: [string, string][] = [
  ['Hari 1', 'Tiba di Jeddah, bus ke hotel Makkah, check-in'],
  ['Hari 2', 'Umrah: tawaf, sa\'i, tahallul'],
  ['Hari 3', 'Mengenal Masjidil Haram bersama mutawwif'],
  ['Hari 4', 'Belanja oleh-oleh di Abraj Al-Bait Mall'],
  ['Hari 5', 'Perjalanan ke Madinah, check-in hotel'],
  ['Hari 6', 'Masjid Nabawi dan Raudhah (sesuai izin)'],
  ['Hari 7', 'Ziarah: Quba, Qiblatain, Khandaq, Uhud'],
  ['Hari 8', 'Kepulangan'],
]

import { BUS } from '../config/airport'
import type { Step } from '../logic/mission'

/**
 * Bab "Perjalanan bus ke Makkah": dari Bir Ali ke depan hotel di Makkah dalam keadaan berihram.
 * Perjalanan disimulasikan di dalam bus dan dipersingkat; jalan raya antarkota belum dimodelkan sebagai dunia yang bisa dijelajahi.
 * Teks talbiyah memakai entri buku doa yang sudah ada.
 */
export const KEMAKKAH_STEPS: Step[] = [
  { id: 'duduk', zone: 'bus', kind: 'interact', text: 'Cari kursi Anda di dalam bus rombongan', route: [BUS.seat], prompt: 'Duduk di kursi',
    card: { title: 'Berangkat dari Bir Ali', body: 'Rombongan melanjutkan perjalanan ke Makkah dalam keadaan berihram. Jaraknya beberapa ratus kilometer dan memakan beberapa jam; di permainan waktunya dipersingkat. Talbiyah dibaca selama perjalanan.', dua: 'talbiyah' } },
  { id: 'perjalanan', zone: 'bus', kind: 'wait', text: 'Perjalanan bus menuju Makkah', route: [BUS.seat], waitSec: 14,
    card: { title: 'Tiba di Makkah', body: 'Bus berhenti di dekat hotel. Anda masih berihram: status itu tidak berubah karena turun dari bus atau masuk hotel. Turun lewat pintu depan.' } },
  { id: 'turunmk', zone: 'makkah', kind: 'reach', text: 'Turun dari bus di depan hotel', route: [[-140, 300]],
    card: { title: 'Di depan hotel Tower Zamzam', body: 'Tour Leader mengumpulkan rombongan untuk check-in. Setelah itu rombongan menuju Masjidil Haram untuk umrah.' } },
]

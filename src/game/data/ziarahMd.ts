import { BUS_STOP } from '../config/madinah'
import { KHA, QIB } from '../config/madinahSites'
import type { Pt, Step } from '../logic/mission'
import { REVIEW_LABEL } from './kb'
import { introStep } from './ziarahIntro'

/**
 * Modul Madinah Historical Exploration (Expansion Pack modul 4, versi awal): rute ziarah sejarah terpandu
 * hotel → Baqi' → Masjid Qiblatain → kawasan Khandaq → hotel, dipandu mutawwif.
 *
 * - Baqi' TIDAK dibuat ulang: langkahnya adalah langkah `baqi` misi Masjid Nabawi (lokasi, kartu, dan varian untuk karakter
 *   perempuan yang mendoakan dari luar pagar), disisipkan apa adanya oleh `ziarahMdSteps`.
 * - Semua isi sejarah ringkas, mengikuti yang umum diajarkan, dan BELUM ditinjau pembimbing; tiap kartu sejarah memuat tanda itu.
 * - Papan, penanda kiblat dan garis parit adalah penempatan simulasi. Parit Khandaq yang asli sudah tidak tersisa.
 */
const NOTE = `(${REVIEW_LABEL.BELUM_DITINJAU})`
export const MD_GUIDE: Pt = [-13, 233.6]
/** jalan dari lobi hotel ke timur halaman Masjid Nabawi: kebalikan rute pulang misi Masjid Nabawi (`pulangnb`) */
export const TO_BAQI: Pt[] = [[-21, 222], [-21, 206], [-21, 160], [240, 150], [240, 116], [240, 6]]
export const BAQI_TO_HALTE: Pt[] = [[320, 6], [240, 6], [240, 116], [240, 150]]

export const MD_HISTORY = {
  qiblatain: 'Masjid Qiblatain berarti "masjid dua kiblat". Di sini turun perintah memindahkan kiblat dari Baitul Maqdis ke Ka\'bah. Baitul Maqdis berada di utara Madinah dan Ka\'bah di selatannya, jadi arah shalat berbalik.',
  kiblat: 'Dua penanda di halaman ini menunjukkan kedua arah itu: kiblat lama ke utara dan kiblat sekarang ke selatan. Penanda ini alat bantu di permainan, bukan benda yang ada di masjid sebenarnya.',
  khandaq: 'Lokasi Perang Khandaq (Ahzab) tahun 5 H di kaki Jabal Sala\'. Atas usul Salman Al-Farisi, kaum muslimin menggali parit untuk menahan pasukan gabungan yang mengepung Madinah.',
  parit: 'Parit yang asli sudah tidak tersisa. Garis di tanah ini penanda di permainan untuk membayangkan letak dan arahnya, bukan hasil pengukuran.',
  fath: 'Masjid-masjid kecil di lereng ini menandai pos para sahabat selama pengepungan, di antaranya Masjid Al-Fath di sisi barat.',
}

const site = (zone: string, steps: Omit<Step, 'zone'>[]): Step[] => steps.map((s) => ({ ...s, zone }))
/** langkah misi; `baqi` = langkah Baqi' dari misi Masjid Nabawi */
export function ziarahMdSteps(baqi: Step): Step[] {
  return [
    introStep('city', [MD_GUIDE[0] + 1.6, MD_GUIDE[1] + 1.2]),
    { id: 'kebaqi', zone: 'city', kind: 'reach', text: "Ikuti rute ke timur halaman Masjid Nabawi, menuju Baqi'", route: TO_BAQI },
    baqi,
    { id: 'kehalte', zone: 'city', kind: 'reach', text: 'Menuju halte bus ziarah', route: BAQI_TO_HALTE,
      card: { title: 'Halte bus ziarah', body: 'Tekan tombol interaksi di halte dan pilih Masjid Qiblatain.' } },
    ...site('qiblatain', [
      { id: 'qibpapan', kind: 'interact', text: 'Temui mutawwif di papan sejarah Masjid Qiblatain', route: [[0, 60], QIB.listen], prompt: 'Dengarkan penjelasan mutawwif',
        card: { title: 'Masjid Qiblatain', body: `${MD_HISTORY.qiblatain} ${NOTE}`, dua: 'qiblatain' } },
      { id: 'qibkiblat', kind: 'reach', text: 'Lihat dua penanda arah kiblat di halaman masjid', route: [QIB.view],
        card: { title: 'Dua arah kiblat', body: `${MD_HISTORY.kiblat} ${NOTE}` } },
      { id: 'qibbus', kind: 'reach', text: 'Kembali ke halte: pilih Kawasan Khandaq', route: [[0, 60], [8, 114]] },
    ]),
    ...site('khandaq', [
      { id: 'khapapan', kind: 'interact', text: 'Temui mutawwif di papan sejarah kawasan Khandaq', route: [KHA.listen], prompt: 'Dengarkan penjelasan mutawwif',
        card: { title: 'Kawasan Khandaq', body: `${MD_HISTORY.khandaq} ${NOTE}` } },
      { id: 'khaparit', kind: 'reach', text: 'Lihat penanda garis parit', route: [KHA.trenchView],
        card: { title: 'Garis parit', body: `${MD_HISTORY.parit} ${NOTE}` } },
      { id: 'khafath', kind: 'reach', text: "Lihat masjid-masjid kecil di lereng Jabal Sala'", route: [KHA.fathView],
        card: { title: 'Masjid Tujuh', body: `${MD_HISTORY.fath} ${NOTE}` } },
      { id: 'khabus', kind: 'reach', text: 'Kembali ke halte: pilih Masjid Nabawi', route: [[-8, 60], [8, 114]] },
    ]),
    { id: 'pulangmd', zone: 'city', kind: 'reach', text: 'Kembali ke hotel dari halte', route: [BUS_STOP, [-21, 160], [-21, 206], [-21, 226]],
      card: { title: 'Tiba di hotel', body: 'Ziarah sejarah Madinah selesai.' } },
  ]
}

import type { Dalil } from './kesalahan'
import type { Reviewed } from './review'

/**
 * Panduan umrah untuk pria dan wanita, kedudukan tiap amalan, dan keadaan haid.
 * Semua butir BELUM DITINJAU pembimbing manasik; status hanya diubah pemilik proyek berdasarkan jawaban pembimbing.
 */
export interface PanduanRow extends Reviewed { id: string; tahap: string; pria: string; wanita: string; sumber: string }
const ROWS: Omit<PanduanRow, 'review'>[] = [
  { id: 'pakaian', tahap: 'Pakaian ihram',
    pria: 'Dua lembar kain tanpa jahitan yang membentuk badan. Kepala tidak ditutup, dan alas kaki tidak menutup mata kaki.',
    wanita: 'Busana longgar yang menutup aurat dengan warna apa pun, dan tetap berhijab. Tidak memakai cadar dan sarung tangan selama ihram.',
    sumber: 'HR. Bukhari no. 1542 dan 1838; Muslim no. 1177' },
  { id: 'talbiyah', tahap: 'Talbiyah', pria: 'Dibaca dengan suara keras.', wanita: 'Dibaca lirih, cukup terdengar oleh diri sendiri.',
    sumber: 'HR. Abu Dawud no. 1814; Tirmidzi no. 829 (mengeraskan talbiyah); keterangan untuk wanita dari kitab fikih' },
  { id: 'idhtiba', tahap: 'Bahu kanan saat tawaf (idhtiba)', pria: 'Bahu kanan dibuka selama tawaf umrah, lalu ditutup lagi sebelum shalat.', wanita: 'Tidak ada. Pakaian tetap menutup seluruh aurat.',
    sumber: 'HR. Abu Dawud no. 1884' },
  { id: 'ramal', tahap: 'Tiga putaran pertama', pria: 'Berjalan cepat dengan langkah pendek (ramal) bila tidak padat.', wanita: 'Berjalan biasa pada semua putaran.',
    sumber: 'HR. Bukhari no. 1603; Muslim no. 1261' },
  { id: 'padat', tahap: 'Mendekati Hajar Aswad', pria: 'Tidak perlu berdesakan; beri isyarat dari jauh bila padat.', wanita: 'Tidak berdesakan dengan laki-laki; pilih tempat yang lebih lapang dan beri isyarat dari jauh.',
    sumber: 'HR. Bukhari no. 1612 (isyarat) dan no. 1618 (tawaf para wanita)' },
  { id: 'hijau', tahap: 'Antara dua lampu hijau saat sa\'i', pria: 'Berlari kecil di antara dua lampu hijau.', wanita: 'Berjalan biasa di seluruh lintasan.',
    sumber: 'HR. Muslim no. 1218' },
  { id: 'tahallul', tahap: 'Tahallul', pria: 'Mencukur habis (lebih utama) atau memendekkan rambut secara merata.', wanita: 'Memotong ujung rambut kira-kira satu ruas jari. Tidak mencukur habis.',
    sumber: 'HR. Bukhari no. 1727; Muslim no. 1301; Abu Dawud no. 1985' },
]
export const PANDUAN: PanduanRow[] = ROWS.map((r) => ({ ...r, review: 'BELUM_DITINJAU' }))

/** kedudukan amalan umrah menurut susunan mazhab Syafi'i yang umum dipakai di Indonesia, dengan perbedaan mazhab lain */
export const KEDUDUKAN_UMRAH: Reviewed & { rukun: string[]; wajib: string[]; sunnah: string[]; akibat: string[]; pendapat: string; sumber: string } = {
  rukun: ['Ihram (niat)', 'Tawaf tujuh putaran', 'Sa\'i tujuh lintasan', 'Mencukur atau memotong rambut', 'Tertib (berurutan)'],
  wajib: ['Berihram dari miqat', 'Menjauhi larangan ihram'],
  sunnah: ['Mandi sebelum ihram', 'Talbiyah', 'Idhtiba dan ramal bagi pria', 'Shalat dua rakaat setelah tawaf', 'Minum air Zamzam', 'Berlari kecil di antara lampu hijau bagi pria'],
  akibat: ['Rukun tertinggal: umrah belum selesai. Harus dikerjakan dan tidak bisa diganti dam.', 'Wajib tertinggal: umrah tetap sah, tetapi membayar dam.', 'Sunnah tertinggal: umrah sah tanpa denda, hanya kurang keutamaannya.'],
  pendapat: 'Susunan ini mengikuti mazhab Syafi\'i. Mazhab Maliki dan Hanbali menghitung rukun umrah tiga: ihram, tawaf, dan sa\'i. Dalam mazhab Hanafi rukunnya adalah tawaf, ihram dihitung syarat, sedangkan sa\'i dan memotong rambut wajib.',
  sumber: 'NU Online, "5 Rukun Umrah yang Tidak Boleh Ditinggalkan" dan "4 Perbedaan Haji dan Umrah"; al-Mausu\'ah al-Fiqhiyyah al-Kuwaitiyyah, bahasan umrah',
  review: 'BELUM_DITINJAU',
}

/** keadaan haid dan nifas saat umrah */
export const HAID: Reviewed & { boleh: string[]; tidak: string[]; alur: { bila: string; lakukan: string }[]; dalil: Dalil[]; pendapat: string; tanya: string } = {
  boleh: ['Mandi dan berniat ihram di miqat bersama rombongan', 'Membaca talbiyah, zikir dan doa', 'Tinggal di hotel dan mengikuti perjalanan rombongan'],
  tidak: ['Tawaf, sampai suci dan sudah mandi', 'Shalat, termasuk dua rakaat setelah tawaf', 'Tahallul sebelum tawaf dan sa\'i selesai'],
  alur: [
    { bila: 'Haid datang sebelum miqat', lakukan: 'Tetap mandi dan berniat ihram di miqat. Jangan melewati miqat tanpa ihram.' },
    { bila: 'Haid datang setelah ihram, sebelum tawaf', lakukan: 'Tetap dalam ihram dan jaga larangannya. Tunggu suci, mandi, lalu tawaf, sa\'i dan tahallul.' },
    { bila: 'Haid datang setelah tawaf selesai', lakukan: 'Sa\'i boleh diteruskan, karena suci bukan syarat sa\'i menurut mayoritas ulama. Setelah itu tahallul.' },
    { bila: 'Jadwal pulang sudah dekat dan belum suci', lakukan: 'Segera sampaikan kepada pembimbing atau mutawwif. Keputusannya tidak bisa diberikan oleh simulator ini.' },
  ],
  dalil: [
    { arab: 'فَافْعَلِي مَا يَفْعَلُ الْحَاجُّ غَيْرَ أَنْ لَا تَطُوفِي بِالْبَيْتِ حَتَّى تَطْهُرِي', latin: 'Faf\'ali ma yaf\'alul-hajju ghaira an la tathufi bil-baiti hatta tathhuri', arti: 'Kerjakanlah semua yang dikerjakan orang yang berhaji, hanya saja jangan tawaf di Baitullah sampai engkau suci.', sumber: 'HR. Bukhari no. 305 dan 1650; Muslim no. 1211 (kepada Aisyah)' },
    { arab: 'اغْتَسِلِي وَاسْتَثْفِرِي بِثَوْبٍ وَأَحْرِمِي', latin: 'Ightasili wastatsfiri bitsaubin wa ahrimi', arti: 'Mandilah, balutlah dengan kain, dan berihramlah.', sumber: 'HR. Muslim no. 1218 (kepada Asma\' binti Umais yang nifas di Dzul Hulaifah)' },
  ],
  pendapat: 'Jumhur ulama memandang suci sebagai syarat sah tawaf; dalam mazhab Hanafi dihitung wajib tawaf. Pemakaian obat penunda haid perlu dibicarakan dengan dokter dan pembimbing.',
  tanya: 'Ini penjelasan umum. Keadaan pribadi Anda sebaiknya disampaikan langsung kepada pembimbing manasik.',
  review: 'BELUM_DITINJAU',
}

/** latihan pengambilan keputusan: jamaah wanita haid setelah tiba di Makkah, sebelum tawaf */
export const HAID_CASE = {
  cerita: 'Rombongan sudah tiba di Makkah dan Anda masih berihram. Sebelum berangkat ke Masjidil Haram, jamaah dalam cerita ini mengalami haid. Apa yang sebaiknya dilakukan?',
  pilihan: [
    { id: 'tawaf', teks: 'Tetap berangkat dan tawaf bersama rombongan', benar: false, jawab: '' },
    { id: 'batal', teks: 'Membatalkan ihram: ganti pakaian dan potong rambut', benar: false, jawab: 'Ihram tidak selesai karena haid atau berganti pakaian. Ihram ditutup dengan tahallul setelah tawaf dan sa\'i. Jadi status ihram tetap berlaku dan larangannya tetap dijaga.' },
    { id: 'tunggu', teks: 'Menunggu di hotel sampai suci, tetap dalam ihram', benar: true, jawab: 'Tepat. Tetap berihram, jaga larangannya, perbanyak zikir dan doa. Setelah suci dan mandi, barulah tawaf, sa\'i, dan tahallul.' },
  ],
  lanjut: 'Beberapa hari kemudian jamaah sudah suci dan sudah mandi. Pembimbing mengantarnya ke Masjidil Haram untuk mengerjakan umrah.',
} as const

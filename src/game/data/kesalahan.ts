import type { Reviewed } from './review'

/**
 * Kesalahan yang dijelaskan permainan: apa yang keliru, kedudukannya (syarat, rukun, wajib, sunnah, larangan ihram), dan cara memperbaikinya.
 *
 * ATURAN ISI
 * - Semua butir BELUM DITINJAU pembimbing manasik dan wajib tampil dengan labelnya. `review` hanya diubah pemilik proyek
 *   berdasarkan jawaban pembimbing (isi juga `reviewer`).
 * - Perbedaan pendapat ulama ditulis sebagai perbedaan di `pendapat`, bukan dipilihkan.
 * - Ini penjelasan umum untuk belajar, bukan fatwa untuk keadaan nyata seseorang.
 * Daftar tinjauan untuk pembimbing: docs/TINJAUAN.md (dibuat ulang dengan `bun run tinjauan`).
 */
export type Kedudukan = 'syarat' | 'rukun' | 'wajib' | 'sunnah' | 'larangan'
export const KEDUDUKAN_LABEL: Record<Kedudukan, string> = {
  syarat: 'Syarat sah', rukun: 'Rukun umrah', wajib: 'Wajib umrah', sunnah: 'Sunnah', larangan: 'Larangan ihram',
}
export interface Dalil { arab: string; latin: string; arti: string; sumber: string }
export interface Kesalahan extends Reviewed {
  id: string
  judul: string
  /** apa yang keliru */
  keliru: string
  kedudukan: Kedudukan
  /** arti kedudukan itu untuk kesalahan ini */
  akibat: string
  /** cara memperbaikinya */
  perbaikan: string
  /** perbedaan pendapat ulama, bila ada */
  pendapat?: string
  dalil: Dalil
  /** rujukan penjelasan hukumnya (selain dalil) */
  rujukan: string
}

const MANASIK: Dalil = {
  arab: 'لِتَأْخُذُوا مَنَاسِكَكُمْ', latin: 'Lita\'khudzu manasikakum', arti: 'Hendaklah kalian mengambil (tata cara) manasik kalian dariku.', sumber: 'HR. Muslim no. 1297',
}
const FIQH = 'al-Mausu\'ah al-Fiqhiyyah al-Kuwaitiyyah'

const LIST: Omit<Kesalahan, 'review'>[] = [
  {
    id: 'arah', judul: 'Arah tawaf terbalik',
    keliru: 'Anda berjalan searah jarum jam. Tawaf dilakukan berlawanan arah jarum jam, sehingga Ka\'bah selalu berada di sebelah kiri badan.',
    kedudukan: 'syarat', akibat: 'Bagian yang ditempuh dengan arah terbalik tidak dihitung sebagai putaran.',
    perbaikan: 'Berbaliklah sampai Ka\'bah di sebelah kiri Anda, lalu lanjutkan. Putaran hanya maju bila arahnya benar.',
    pendapat: 'Jumhur (mayoritas) ulama memandang Ka\'bah di sebelah kiri sebagai syarat sah tawaf. Dalam mazhab Hanafi ini wajib tawaf.',
    dalil: MANASIK, rujukan: `HR. Muslim no. 1218 (sifat haji Nabi ﷺ dari Jabir); ${FIQH}, bahasan tawaf`,
  },
  {
    id: 'hijir', judul: 'Tawaf memotong lewat Hijir Ismail',
    keliru: 'Anda masuk dari satu celah Hijir Ismail dan keluar di celah seberangnya. Hijir termasuk bagian Ka\'bah, jadi pada putaran ini Ka\'bah belum dikelilingi seluruhnya.',
    kedudukan: 'syarat', akibat: 'Putaran ini tidak dihitung. Putaran sebelumnya yang sudah lengkap tetap dihitung.',
    perbaikan: 'Kembalilah lewat jalan tadi lalu memutar di luar dinding Hijir, atau teruskan sampai garis Hajar Aswad dan ulangi putaran ini dari sana. Selalu berjalan di luar dinding lengkung.',
    pendapat: 'Menurut jumhur ulama putaran seperti ini tidak sah. Dalam mazhab Hanafi mengelilingi Hijir termasuk wajib tawaf: diulang selama masih di Makkah, dan bila sudah terlanjur pulang diganti dam.',
    dalil: { arab: 'سَأَلْتُ النَّبِيَّ ﷺ عَنِ الْجَدْرِ أَمِنَ الْبَيْتِ هُوَ؟ قَالَ: نَعَمْ', latin: 'Sa\'altun-nabiyya shallallahu \'alaihi wa sallam \'anil-jadri aminal-baiti huwa? Qala: na\'am', arti: 'Aisyah berkata: Aku bertanya kepada Nabi ﷺ tentang dinding (Hijir), apakah ia termasuk Baitullah? Beliau menjawab: Ya.', sumber: 'HR. Bukhari no. 1584; Muslim no. 1333' },
    rujukan: `QS. Al-Hajj: 29; ${FIQH}, bahasan tawaf dan hijr`,
  },
  {
    id: 'mulaiTawaf', judul: 'Tawaf tidak dimulai dari Hajar Aswad',
    keliru: 'Anda memulai tawaf bukan dari garis yang sejajar dengan sudut Hajar Aswad.',
    kedudukan: 'syarat', akibat: 'Langkah sebelum sampai di Hajar Aswad tidak dihitung; putaran pertama baru dimulai dari sana.',
    perbaikan: 'Berjalanlah sampai sejajar dengan sudut Hajar Aswad. Di pelataran ada lampu hijau sebagai penanda. Mulailah tawaf dari situ.',
    pendapat: 'Dalam mazhab Syafi\'i dan Hanbali memulai dari Hajar Aswad adalah syarat; dalam mazhab Hanafi dan Maliki dihitung wajib.',
    dalil: MANASIK, rujukan: `HR. Muslim no. 1218 dan no. 1262; ${FIQH}, bahasan tawaf`,
  },
  {
    id: 'kurangTawaf', judul: 'Putaran tawaf belum tujuh',
    keliru: 'Anda mengakhiri tawaf sebelum tujuh putaran lengkap, yaitu sebelum sampai lagi di garis Hajar Aswad pada putaran ketujuh.',
    kedudukan: 'rukun', akibat: 'Tawaf termasuk rukun umrah. Rukun tidak bisa diganti dengan dam: kekurangannya harus disempurnakan.',
    perbaikan: 'Lanjutkan tawaf sampai tujuh putaran. Bila ragu jumlahnya saat masih tawaf, ambil hitungan yang lebih sedikit lalu tambah kekurangannya.',
    pendapat: 'Menurut jumhur ulama ketujuh putaran harus lengkap. Dalam mazhab Hanafi empat putaran adalah rukun dan tiga sisanya wajib.',
    dalil: { arab: 'وَلْيَطَّوَّفُوا بِالْبَيْتِ الْعَتِيقِ', latin: 'Walyaththawwafu bil-baitil-\'atiq', arti: 'Dan hendaklah mereka melakukan tawaf di sekeliling rumah tua (Baitullah).', sumber: 'QS. Al-Hajj: 29' },
    rujukan: `HR. Muslim no. 1218; ${FIQH}, bahasan tawaf`,
  },
  {
    id: 'lewatMaqam', judul: 'Melewatkan shalat dua rakaat setelah tawaf',
    keliru: 'Anda langsung meninggalkan pelataran tanpa shalat dua rakaat setelah tawaf.',
    kedudukan: 'sunnah', akibat: 'Tawaf Anda tetap sah. Shalat ini bukan rukun umrah, tetapi sangat dianjurkan.',
    perbaikan: 'Shalatlah dua rakaat di belakang Maqam Ibrahim bila lapang. Bila padat, boleh di tempat lain di dalam masjid.',
    pendapat: 'Dalam mazhab Syafi\'i pendapat yang kuat adalah sunnah; dalam mazhab Hanafi hukumnya wajib.',
    dalil: { arab: 'وَاتَّخِذُوا مِنْ مَقَامِ إِبْرَاهِيمَ مُصَلًّى', latin: 'Wattakhidzu mim maqami Ibrahima mushalla', arti: 'Dan jadikanlah sebagian Maqam Ibrahim tempat shalat.', sumber: 'QS. Al-Baqarah: 125' },
    rujukan: `HR. Muslim no. 1218; ${FIQH}, bahasan tawaf`,
  },
  {
    id: 'mulaiMarwah', judul: 'Sa\'i dimulai dari Marwah',
    keliru: 'Anda hendak memulai sa\'i dari Marwah. Sa\'i dimulai dari Safa dan berakhir di Marwah.',
    kedudukan: 'syarat', akibat: 'Lintasan yang dimulai dari Marwah tidak dihitung. Lintasan pertama baru dihitung mulai dari Safa.',
    perbaikan: 'Berjalanlah ke Safa di ujung selatan, lalu mulai sa\'i dari sana.',
    pendapat: 'Jumhur ulama mensyaratkan mulai dari Safa. Dari mazhab Hanafi ada pendapat yang tidak menjadikannya syarat sah, tetapi lintasan itu tetap diminta diulang.',
    dalil: { arab: 'أَبْدَأُ بِمَا بَدَأَ اللَّهُ بِهِ', latin: 'Abda\'u bima bada\'allahu bih', arti: 'Aku memulai dengan yang Allah mulai (menyebutnya lebih dulu, yaitu Safa).', sumber: 'HR. Muslim no. 1218' },
    rujukan: `QS. Al-Baqarah: 158; ${FIQH}, bahasan sa'i`,
  },
  {
    id: 'balikSai', judul: 'Berbalik sebelum sampai di ujung',
    keliru: 'Anda berbalik arah sebelum sampai di bukit tujuan. Satu lintasan sa\'i harus ditempuh penuh dari satu bukit ke bukit lainnya.',
    kedudukan: 'syarat', akibat: 'Lintasan yang terpotong belum dihitung.',
    perbaikan: 'Teruskan berjalan sampai bukit tujuan, baru kembali untuk lintasan berikutnya.',
    dalil: { arab: 'إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللَّهِ', latin: 'Innash-shafa wal-marwata min sya\'a\'irillah', arti: 'Sesungguhnya Safa dan Marwah termasuk syiar-syiar Allah.', sumber: 'QS. Al-Baqarah: 158' },
    rujukan: `HR. Muslim no. 1218; ${FIQH}, bahasan sa'i`,
  },
  {
    id: 'kurangSai', judul: 'Lintasan sa\'i belum tujuh',
    keliru: 'Anda mengakhiri sa\'i sebelum tujuh lintasan. Safa ke Marwah dihitung satu, Marwah ke Safa dihitung satu lagi, dan lintasan ketujuh berakhir di Marwah.',
    kedudukan: 'rukun', akibat: 'Selama sa\'i belum lengkap, umrah belum bisa ditutup dengan tahallul.',
    perbaikan: 'Lanjutkan sampai tujuh lintasan. Cara memeriksanya: bila Anda berhenti di Safa, hitungannya pasti belum tujuh. Bila ragu, ambil hitungan yang lebih sedikit.',
    pendapat: 'Mazhab Syafi\'i, Maliki dan pendapat yang masyhur dalam mazhab Hanbali memandang sa\'i sebagai rukun. Dalam mazhab Hanafi sa\'i adalah wajib.',
    dalil: { arab: 'إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللَّهِ', latin: 'Innash-shafa wal-marwata min sya\'a\'irillah', arti: 'Sesungguhnya Safa dan Marwah termasuk syiar-syiar Allah.', sumber: 'QS. Al-Baqarah: 158' },
    rujukan: `HR. Muslim no. 1218; ${FIQH}, bahasan sa'i`,
  },
  {
    id: 'miqat', judul: 'Melewati miqat tanpa berihram',
    keliru: 'Anda hendak melanjutkan perjalanan ke Makkah untuk umrah, padahal belum berniat ihram. Memakai kain ihram saja belum berarti berihram.',
    kedudukan: 'wajib', akibat: 'Berihram dari miqat termasuk wajib umrah. Meninggalkannya tidak membatalkan umrah, tetapi ada tebusannya.',
    perbaikan: 'Berniatlah umrah di miqat sebelum berangkat. Bila terlanjur lewat, kembali ke miqat lalu berihram dari sana; bila tidak kembali, wajib membayar dam (menyembelih seekor kambing di Tanah Haram).',
    dalil: { arab: 'هُنَّ لَهُنَّ وَلِمَنْ أَتَى عَلَيْهِنَّ مِنْ غَيْرِهِنَّ مِمَّنْ أَرَادَ الْحَجَّ وَالْعُمْرَةَ', latin: 'Hunna lahunna wa liman ata \'alaihinna min ghairihinna mimman aradal-hajja wal-\'umrah', arti: 'Miqat-miqat itu untuk penduduk daerah tersebut dan untuk siapa pun yang melewatinya dari daerah lain, yang hendak haji dan umrah.', sumber: 'HR. Bukhari no. 1524; Muslim no. 1181' },
    rujukan: `${FIQH}, bahasan ihram dan miqat`,
  },
  {
    id: 'urutan', judul: 'Urutan umrah terlompati',
    keliru: 'Anda memilih tahallul sebelum sa\'i. Urutan umrah adalah ihram, tawaf, sa\'i, lalu tahallul.',
    kedudukan: 'larangan', akibat: 'Sebelum sa\'i selesai Anda masih berihram, jadi memotong rambut masih termasuk larangan ihram.',
    perbaikan: 'Selesaikan dulu sa\'i tujuh lintasan, baru potong rambut. Bila di keadaan nyata sudah terlanjur, segera tanyakan kepada pembimbing: ada ketentuan fidyahnya.',
    pendapat: 'Dalam mazhab Syafi\'i mengerjakan rukun secara berurutan (tertib) juga dihitung sebagai rukun umrah.',
    dalil: { arab: 'وَأَتِمُّوا الْحَجَّ وَالْعُمْرَةَ لِلَّهِ', latin: 'Wa atimmul-hajja wal-\'umrata lillah', arti: 'Dan sempurnakanlah ibadah haji dan umrah karena Allah.', sumber: 'QS. Al-Baqarah: 196' },
    rujukan: `HR. Muslim no. 1218; ${FIQH}, bahasan umrah`,
  },
  {
    id: 'haid', judul: 'Tawaf dalam keadaan haid',
    keliru: 'Dalam latihan ini jamaah memilih tetap tawaf padahal sedang haid.',
    kedudukan: 'syarat', akibat: 'Suci dari hadas adalah syarat sah tawaf menurut jumhur ulama, jadi tawaf ini belum sah.',
    perbaikan: 'Tetaplah dalam ihram, jaga larangannya, dan tunggu di hotel sampai suci. Setelah mandi, kerjakan tawaf, sa\'i, lalu tahallul. Beri tahu pembimbing sejak awal, apalagi bila jadwal pulang sudah dekat.',
    pendapat: 'Dalam mazhab Hanafi suci adalah wajib tawaf, bukan syarat sahnya, dan pelanggarannya dikenai dam. Untuk keadaan mendesak ikuti keputusan pembimbing.',
    dalil: { arab: 'فَافْعَلِي مَا يَفْعَلُ الْحَاجُّ غَيْرَ أَنْ لَا تَطُوفِي بِالْبَيْتِ حَتَّى تَطْهُرِي', latin: 'Faf\'ali ma yaf\'alul-hajju ghaira an la tathufi bil-baiti hatta tathhuri', arti: 'Kerjakanlah semua yang dikerjakan orang yang berhaji, hanya saja jangan tawaf di Baitullah sampai engkau suci.', sumber: 'HR. Bukhari no. 305 dan 1650; Muslim no. 1211' },
    rujukan: `${FIQH}, bahasan haid dan tawaf`,
  },
]

export const KESALAHAN: Kesalahan[] = LIST.map((k) => ({ ...k, review: 'BELUM_DITINJAU' }))
export const KESALAHAN_BY_ID: Record<string, Kesalahan> = Object.fromEntries(KESALAHAN.map((k) => [k.id, k]))
/** kalimat yang dibacakan suara pembimbing */
export const kesalahanSpoken = (k: Kesalahan): string => `${k.judul}. ${k.keliru} ${k.akibat} ${k.perbaikan}`

import type { TimeOfDay } from '../config/timeOfDay'

/** gambar halaman pembuka: direkam dari dunia 3D simulator ini sendiri (tools/beranda/README.md). Ganti nama foldernya bila gambarnya diganti, karena disimpan lama oleh peramban */
export const FOLDER = '/assets/beranda/v1'
/** jumlah gambar satu putaran mengelilingi Ka'bah, berlawanan arah jarum jam, mulai dari Hajar Aswad */
export const BINGKAI = 72
/** lebar = layar mendatar, tegak = HP */
export type Ukuran = 'lebar' | 'tegak'
export const bingkaiUrl = (u: Ukuran, i: number) => `${FOLDER}/${u}/${String(i).padStart(2, '0')}.webp`
export const waktuUrl = (t: TimeOfDay) => `${FOLDER}/waktu-${t}.webp`

/** satu babak di pembuka: teks yang tampil saat kamera sampai di sana */
export interface Babak { mulai: number; tempat: string; judul: string; isi: string; doa?: string }
export const BABAK: Babak[] = [
  { mulai: 0, tempat: '', judul: 'Kenali jalannya sebelum Anda sampai di sana', isi: 'Berlatih umrah dan haji di Masjidil Haram 3D, langsung dari HP. Setiap langkah dipandu dan boleh diulang kapan saja.' },
  { mulai: 0.1, tempat: 'Maqam Ibrahim', judul: "Pintu Ka'bah dan Maqam Ibrahim", isi: 'Selesai tujuh putaran, Anda diarahkan ke belakang Maqam Ibrahim untuk shalat dua rakaat.' },
  { mulai: 0.3, tempat: 'Hijir Ismail', judul: 'Berjalan di luar Hijir Ismail', isi: 'Bila Anda memotong lewat dalamnya, simulator berhenti sebentar, menjelaskan yang keliru, lalu menunjukkan cara memperbaikinya.' },
  { mulai: 0.62, tempat: 'Rukun Yamani', judul: 'Dari Rukun Yamani ke Hajar Aswad', isi: 'Doa muncul saat Anda sampai di tempatnya, lengkap dengan tulisan Arab, latin, arti, dan sumbernya.', doa: 'yamani' },
  { mulai: 0.88, tempat: 'Hajar Aswad', judul: 'Itu satu putaran. Tawaf ada tujuh.', isi: 'Hitungannya dibantu simulator, jadi Anda bisa tenang menghafal urutannya.' },
]

export const ADEGAN = {
  miqat: { gambar: 'birali', alt: 'Masjid Dzul Hulaifah di Bir Ali dengan menara dan area parkir bus' },
  tawaf: { gambar: 'tawaf', alt: "Ka'bah dan Hijir Ismail di malam hari, jamaah berjalan mengelilinginya" },
  maqam: { gambar: 'maqam', alt: "Maqam Ibrahim di depan pintu Ka'bah pada malam hari" },
  sai: { gambar: 'masaa', alt: "Lorong sa'i dengan langit-langit berukir dan deretan tiang" },
} as const

/** urutan umrah di simulator. Teksnya menjelaskan isi permainan; hukum dan doanya tetap dari data/duas.ts */
export interface Langkah { judul: string; isi: string; adegan?: keyof typeof ADEGAN; doa: string[] }
export const LANGKAH: Langkah[] = [
  { judul: 'Miqat dan ihram', isi: 'Di Bir Ali Anda menyiapkan diri, mengenakan ihram, lalu berniat dan mulai bertalbiyah.', adegan: 'miqat', doa: ['niat', 'talbiyah'] },
  { judul: 'Tawaf', isi: "Tujuh putaran mengelilingi Ka'bah, dimulai dan diakhiri di garis Hajar Aswad.", adegan: 'tawaf', doa: ['istilam', 'yamani'] },
  { judul: 'Maqam Ibrahim dan Zamzam', isi: 'Shalat dua rakaat sesudah tawaf, lalu minum air Zamzam.', adegan: 'maqam', doa: ['maqam', 'zamzam'] },
  { judul: "Sa'i", isi: 'Tujuh lintasan bolak-balik, mulai dari Safa dan selesai di Marwah, dengan area lampu hijau di tengahnya.', adegan: 'sai', doa: ['safa', 'bukit', 'hijau'] },
  { judul: 'Tahallul', isi: 'Memotong rambut sebagai penutup rangkaian umrah.', doa: [] },
]

export const TEMPAT = [
  { gambar: 'nabawi', nama: 'Masjid Nabawi', isi: 'Pelataran, payung, dan bagian dalam masjid', alt: 'Payung-payung pelataran Masjid Nabawi dengan Kubah Hijau dan menara di belakangnya' },
  { gambar: 'arafah', nama: 'Arafah', isi: 'Jabal Rahmah dan Masjid Namirah', alt: 'Jabal Rahmah, tenda, dan Masjid Namirah di Arafah' },
  { gambar: 'mina', nama: 'Mina', isi: 'Kota tenda di antara bukit', alt: 'Deretan tenda putih Mina di bawah bukit pada sore hari' },
]
export const TEMPAT_LAIN = ['Masjid Quba', 'Masjid Qiblatain', 'Kawasan Khandaq', 'Gunung Uhud', 'Muzdalifah', 'Jamarat', 'Abraj Al-Bait']

export const CARA = [
  { nama: 'Belajar', isi: 'Penanda arah, hitungan putaran, dan suara pembimbing menemani setiap langkah.' },
  { nama: 'Latihan', isi: 'Petunjuk disembunyikan. Anda mengingat sendiri urutannya, dan bisa membuka petunjuk bila lupa.' },
  { nama: 'Jelajah', isi: 'Berjalan bebas tanpa misi untuk mengenali pintu, toilet, tempat wudhu, dan jalan pulang.' },
]

export const TANYA = [
  { t: 'Apakah ini pengganti manasik?', j: 'Bukan. Ini alat belajar untuk mengenali tempat dan urutan. Tetap ikuti manasik dan arahan pembimbing Anda.' },
  { t: 'Apakah doa dan hukumnya sudah diperiksa?', j: 'Setiap doa menampilkan sumbernya. Materinya belum ditinjau pembimbing manasik, dan label itu selalu kami tampilkan sampai peninjauannya selesai.' },
  { t: 'Perlu mendaftar atau memasang aplikasi?', j: 'Tidak. Simulator terbuka di Chrome atau Safari. Bila mau, Anda bisa memasangnya sebagai ikon di layar utama lewat menu permainan.' },
  { t: 'Apakah catatan latihan saya tersimpan?', j: 'Ya, di HP atau komputer yang Anda pakai. Catatan itu tidak ikut pindah ke perangkat lain dan hilang bila data peramban dihapus.' },
  { t: 'Bisakah dipakai orang tua yang jarang bermain game?', j: 'Bisa dicoba. Ada pilihan teks lebih besar, kamera lebih pelan, jalan otomatis, dan suasana sepi. Untuk pertama kali, sebaiknya ditemani.' },
  { t: 'Adakah panduan khusus wanita?', j: 'Ada, termasuk pakaian ihram dan apa yang dilakukan bila haid datang sebelum tawaf.' },
]

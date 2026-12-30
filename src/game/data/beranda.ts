import type { TimeOfDay } from '../config/timeOfDay'

/**
 * Gambar dan film halaman pembuka: dirender di Blender dari model 3D simulator ini sendiri, lalu filmnya dirangkai dengan Remotion
 * (tools/beranda/README.md). Ganti nama foldernya bila isinya diganti, karena disimpan lama oleh peramban.
 */
export const FOLDER = '/assets/beranda/v2'
/** jumlah gambar satu putaran mengelilingi Ka'bah, berlawanan arah jarum jam, mulai dari Hajar Aswad */
export const BINGKAI = 48
/** lebar = layar mendatar, tegak = HP */
export type Ukuran = 'lebar' | 'tegak'
export const bingkaiUrl = (u: Ukuran, i: number) => `${FOLDER}/${u}/${String(i).padStart(2, '0')}.webp`
export const waktuUrl = (t: TimeOfDay) => `${FOLDER}/waktu-${t}.webp`
export const fotoUrl = (nama: string) => `${FOLDER}/${nama}.webp`
/** potongan tegak untuk HP; hanya ada untuk gambar yang memenuhi layar (waktu, langkah, atas) */
export const hpUrl = (nama: string) => `${FOLDER}/hp/${nama}.webp`
export const filmUrl = (u: Ukuran) => `${FOLDER}/pembuka-${u}.mp4`
export const sampulUrl = (u: Ukuran) => `${FOLDER}/sampul-${u}.webp`

export const JUDUL = { judul: 'Kenali jalannya sebelum Anda sampai di sana', isi: 'Berlatih umrah dan haji di Masjidil Haram 3D, langsung dari HP. Setiap langkah dipandu dan boleh diulang kapan saja.' }
/** satu kalimat yang menyala kata demi kata saat digulir */
export const KALIMAT = 'Dari garis Hajar Aswad, ke belakang Maqam Ibrahim, sampai ke bukit Marwah. Lewati dulu jalannya di sini, sepelan yang Anda mau, sebanyak yang Anda perlu.'

/** satu babak putaran tawaf: teks yang tampil saat kamera sampai di sana */
export interface Babak { mulai: number; tempat: string; judul: string; isi: string; doa?: string }
export const BABAK: Babak[] = [
  { mulai: 0, tempat: 'Hajar Aswad', judul: 'Satu putaran dimulai dari sini', isi: "Garis Hajar Aswad menjadi awal dan akhir hitungan. Ka'bah selalu di sebelah kiri Anda." },
  { mulai: 0.12, tempat: 'Maqam Ibrahim', judul: "Pintu Ka'bah dan Maqam Ibrahim", isi: 'Selesai tujuh putaran, Anda diarahkan ke belakang Maqam Ibrahim untuk shalat dua rakaat.' },
  { mulai: 0.3, tempat: 'Hijir Ismail', judul: 'Berjalan di luar Hijir Ismail', isi: 'Bila Anda memotong lewat dalamnya, simulator berhenti sebentar, menjelaskan yang keliru, lalu menunjukkan cara memperbaikinya.' },
  { mulai: 0.62, tempat: 'Rukun Yamani', judul: 'Dari Rukun Yamani ke Hajar Aswad', isi: 'Doa muncul saat Anda sampai di tempatnya, lengkap dengan tulisan Arab, latin, arti, dan sumbernya.', doa: 'yamani' },
  { mulai: 0.88, tempat: 'Hajar Aswad', judul: 'Itu satu putaran. Tawaf ada tujuh.', isi: 'Hitungannya dibantu simulator, jadi Anda bisa tenang menghafal urutannya.' },
]

/** urutan umrah di simulator. Teksnya menjelaskan isi permainan; hukum dan doanya tetap dari data/duas.ts */
export interface Langkah { judul: string; isi: string; gambar: string; alt: string; doa: string[] }
export const LANGKAH: Langkah[] = [
  { judul: 'Miqat dan ihram', isi: 'Di Bir Ali Anda menyiapkan diri, mengenakan ihram, lalu berniat dan mulai bertalbiyah.', gambar: 'birali', alt: 'Halaman Masjid Bir Ali dengan jamaah berihram pada pagi hari', doa: ['niat', 'talbiyah'] },
  { judul: 'Tawaf', isi: "Tujuh putaran mengelilingi Ka'bah, dimulai dan diakhiri di garis Hajar Aswad.", gambar: 'hajar', alt: "Jamaah tawaf di dekat sudut Hajar Aswad dan pintu Ka'bah", doa: ['istilam', 'yamani'] },
  { judul: 'Maqam Ibrahim dan Zamzam', isi: 'Shalat dua rakaat sesudah tawaf, lalu minum air Zamzam.', gambar: 'maqam', alt: "Maqam Ibrahim di depan pintu Ka'bah di tengah jamaah", doa: ['maqam', 'zamzam'] },
  { judul: "Sa'i", isi: 'Tujuh lintasan bolak-balik, mulai dari Safa dan selesai di Marwah, dengan area lampu hijau di tengahnya.', gambar: 'masaa', alt: "Lorong sa'i yang dilalui jamaah, dengan lampu hijau di kejauhan", doa: ['safa', 'bukit', 'hijau'] },
  { judul: 'Tahallul', isi: 'Selesai di Marwah, Anda memotong rambut sebagai penutup rangkaian umrah.', gambar: 'marwah', alt: "Ujung lorong sa'i di sisi Marwah", doa: [] },
]

/** tempat lain untuk dijelajahi, digeser ke samping */
export const TEMPAT = [
  { gambar: 'nabawi', nama: 'Masjid Nabawi', isi: 'Pelataran, payung, dan bagian dalam masjid', alt: 'Payung pelataran Masjid Nabawi dengan Kubah Hijau dan menara di belakangnya' },
  { gambar: 'arafah', nama: 'Arafah', isi: 'Jabal Rahmah dan Masjid Namirah', alt: 'Jamaah berihram di antara tenda di bawah Jabal Rahmah' },
  { gambar: 'mina', nama: 'Mina', isi: 'Kota tenda di antara bukit', alt: 'Jamaah berjalan di antara tenda putih Mina di bawah bukit' },
  { gambar: 'atas', nama: 'Mataf dari atas', isi: 'Arus tawaf dan lengkung Hijir Ismail', alt: "Ka'bah dan arus jamaah tawaf dilihat dari atas" },
  { gambar: 'kiswah', nama: "Dekat dinding Ka'bah", isi: 'Bidang kaligrafinya masih berupa pola, menunggu aset yang diperiksa', alt: "Kain hitam Ka'bah dengan sabuk emas berpola geometris" },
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
  { t: 'Dari mana denah dan gambarnya?', j: 'Denahnya memakai data peta © kontributor OpenStreetMap (openstreetmap.org/copyright). Film dan fotonya dirender dari model 3D simulator ini. Bangunannya pendekatan, bukan replika resmi.' },
]

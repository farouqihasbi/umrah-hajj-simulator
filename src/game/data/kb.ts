import { DUAS } from './duas'

/**
 * Knowledge base manasik: sepuluh topik yang boleh dipakai pembimbing di dalam permainan (mutawwif) untuk menjawab.
 * Sembilan topik manasik, ditambah topik `ziarahSejarah` (2026-11-18) yang dipakai mutawwif di awal misi ziarah sejarah.
 *
 * ATURAN ISI
 * - Teks Arab, cara baca, arti dan rujukan TIDAK ditulis di sini: topik hanya menunjuk entri buku doa (`duas`),
 *   sehingga satu bacaan hanya punya satu sumber teks. Uji `kb.test.ts` menolak huruf Arab di berkas ini.
 * - Tidak ada ayat, hadis atau fatwa baru. Rujukan sebuah topik adalah rujukan entri buku doa yang ditunjuknya.
 * - Penjelasan adalah ringkasan yang umum diajarkan dalam manasik, sebagian besar memakai kalimat yang sudah ada
 *   di misi permainan (miqat, titik informasi Ka'bah, ziarah Madinah).
 *
 * STATUS PENINJAUAN
 * - Semua topik berstatus `BELUM_DITINJAU`. Status HANYA diubah oleh peninjau manusia (pemilik proyek) setelah
 *   memeriksa isi topik itu: ganti `review` menjadi 'DITINJAU', isi `reviewer`, dan perbarui `revised`.
 * - Selama belum ditinjau, materi tidak boleh ditampilkan sebagai rujukan resmi (`isOfficial` bernilai false) dan
 *   antarmuka wajib menampilkan `REVIEW_LABEL` di samping jawaban.
 */
export type ReviewStatus = 'BELUM_DITINJAU' | 'DITINJAU'
export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  BELUM_DITINJAU: 'belum ditinjau pembimbing manasik',
  DITINJAU: 'sudah ditinjau',
}
/** tahap perjalanan tempat sebuah topik relevan */
export type Stage = 'madinah' | 'miqat' | 'perjalanan' | 'makkah' | 'tawaf' | 'sai' | 'tahallul'
export const STAGES: Stage[] = ['madinah', 'miqat', 'perjalanan', 'makkah', 'tawaf', 'sai', 'tahallul']

export interface KbQa { id: string; q: string; a: string }
export interface KbTopic {
  id: string
  topic: string
  /** tahap tempat topik ini ditawarkan lebih dulu */
  stages: Stage[]
  /** kapan dan di mana materi ini dipakai di permainan */
  context: string
  summary: string
  points: string[]
  /** entri buku doa yang memuat teks Arab, cara baca, arti dan rujukan untuk topik ini */
  duas: string[]
  qa: KbQa[]
  /** kata kunci untuk mencocokkan pertanyaan bebas (huruf kecil) */
  keywords: string[]
  review: ReviewStatus
  /** nama peninjau; wajib diisi bila `review` = 'DITINJAU' */
  reviewer?: string
  /** tanggal revisi terakhir isi topik (YYYY-MM-DD) */
  revised: string
}

const REVISED = '2026-11-15'

export const KB: KbTopic[] = [
  {
    id: 'miqat', topic: 'Miqat', stages: ['miqat'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Bab miqat di Bir Ali (Dzul Hulaifah), sebelum bus melanjutkan perjalanan ke Makkah.',
    summary: 'Miqat adalah batas tempat orang yang hendak umrah atau haji mulai berihram. Yang berniat umrah tidak melewatinya menuju Makkah tanpa berihram.',
    points: [
      'Dzul Hulaifah, dikenal jamaah Indonesia sebagai Bir Ali, adalah miqat bagi yang berangkat umrah atau haji dari arah Madinah.',
      'Di miqat jamaah bersiap, lalu berniat masuk ihram sebelum melanjutkan perjalanan.',
      'Tata letak kawasan Bir Ali di permainan adalah rancangan interpretatif, bukan denah masjid yang sebenarnya.',
    ],
    duas: ['niat'],
    keywords: ['miqat', 'bir ali', 'dzul hulaifah', 'zulhulaifah', 'batas'],
    qa: [
      { id: 'miqat-apa', q: 'Apa itu miqat?', a: 'Miqat adalah batas tempat orang yang hendak umrah atau haji mulai berihram. Yang berniat umrah tidak melewatinya menuju Makkah tanpa berihram.' },
      { id: 'miqat-birali', q: 'Mengapa rombongan singgah di Bir Ali?', a: 'Dzul Hulaifah, yang dikenal sebagai Bir Ali, adalah miqat bagi yang berangkat umrah atau haji dari arah Madinah. Di sinilah rombongan berihram sebelum melanjutkan perjalanan ke Makkah.' },
      { id: 'miqat-shalat', q: 'Apakah harus shalat dulu di masjid ini?', a: 'Shalat di masjid ini bukan syarat sahnya ihram. Amalan sunnah sebelum ihram ikuti arahan pembimbing manasik rombongan Anda.' },
    ],
  },
  {
    id: 'ihram', topic: 'Ihram', stages: ['miqat', 'perjalanan', 'makkah'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Dari langkah niat di miqat sampai tahallul. Di permainan status ihram terpisah dari busana.',
    summary: 'Ihram dimulai dengan niat di dalam hati untuk masuk ibadah umrah. Memakai kain ihram saja belum berarti berihram.',
    points: [
      'Laki-laki mengenakan dua lembar kain ihram; perempuan mengenakan busana longgar yang menutup aurat dan berhijab.',
      'Kain ihram boleh dikenakan sejak di hotel atau di miqat. Niat ihramnya dilakukan di miqat, bukan saat berganti pakaian.',
      'Status ihram berlaku sampai tahallul dan tidak berubah karena naik bus, masuk hotel, atau berganti pakaian.',
    ],
    duas: ['niat'],
    keywords: ['ihram', 'niat', 'kain', 'berihram', 'pakaian ihram'],
    qa: [
      { id: 'ihram-cara', q: 'Bagaimana cara masuk ihram?', a: 'Ihram dimulai dengan niat di dalam hati untuk masuk ibadah umrah. Lafaz yang masyhur diucapkan bersama niat itu ada di buku doa. Memakai kain ihram saja belum berarti berihram.' },
      { id: 'ihram-kain', q: 'Kapan saya memakai kain ihram?', a: 'Boleh sejak di hotel, boleh juga nanti di miqat. Yang penting, niat ihramnya dilakukan di miqat, bukan saat berganti pakaian.' },
      { id: 'ihram-sampai', q: 'Sampai kapan saya dalam keadaan ihram?', a: 'Sampai tahallul. Status itu tidak berubah karena naik bus, masuk hotel, atau berganti pakaian.' },
    ],
  },
  {
    id: 'talbiyah', topic: 'Talbiyah', stages: ['miqat', 'perjalanan'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Setelah berihram di miqat dan selama perjalanan bus ke Makkah.',
    summary: 'Talbiyah dibaca setelah berihram dan diulang-ulang selama perjalanan.',
    points: [
      'Teks Arab, cara baca, arti dan rujukannya ada di buku doa.',
      'Audio talbiyah belum tersedia di permainan: menunggu rekaman yang sah dipakai dan sudah ditinjau.',
    ],
    duas: ['talbiyah'],
    keywords: ['talbiyah', 'labbaik', 'labaik'],
    qa: [
      { id: 'talbiyah-apa', q: 'Apa itu talbiyah?', a: 'Talbiyah dibaca setelah berihram dan diulang-ulang selama perjalanan. Teks Arab, cara baca, arti dan rujukannya ada di buku doa.' },
      { id: 'talbiyah-kapan', q: 'Kapan talbiyah dibaca?', a: 'Sejak berihram di miqat dan selama perjalanan. Keterangan pada entri buku doa menyebutkan: dibaca sejak ihram sampai memulai tawaf.' },
    ],
  },
  {
    id: 'larangan', topic: 'Larangan ihram', stages: ['miqat', 'perjalanan', 'makkah'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Selama berihram, dari miqat sampai tahallul.',
    summary: 'Selama berihram ada sejumlah larangan yang berakhir saat tahallul. Daftar di bawah ini ringkasan yang umum diajarkan dalam manasik.',
    points: [
      'Memakai wewangian.',
      'Memotong rambut dan kuku.',
      'Laki-laki: mengenakan pakaian berjahit yang membentuk tubuh dan menutup kepala.',
      'Perempuan: mengenakan cadar dan sarung tangan.',
      'Berburu hewan darat.',
      'Akad nikah dan hubungan suami istri.',
      'Rincian tiap larangan dan apa yang dilakukan bila terlanjur melanggar tidak dibahas di permainan; tanyakan kepada pembimbing manasik Anda.',
    ],
    duas: [],
    keywords: ['larangan', 'dilarang', 'wewangian', 'parfum', 'kuku', 'pantangan'],
    qa: [
      { id: 'larangan-apa', q: 'Apa saja larangan selama ihram?', a: 'Yang umum diajarkan: memakai wewangian; memotong rambut dan kuku; bagi laki-laki mengenakan pakaian berjahit yang membentuk tubuh dan menutup kepala; bagi perempuan mengenakan cadar dan sarung tangan; berburu hewan darat; akad nikah dan hubungan suami istri.' },
      { id: 'larangan-akhir', q: 'Kapan larangan ihram berakhir?', a: 'Setelah tahallul, yaitu mencukur atau memotong rambut sesudah sa\'i selesai.' },
    ],
  },
  {
    id: 'tawaf', topic: 'Tawaf', stages: ['makkah', 'tawaf'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Bab umrah di pelataran Mataf, mulai dari garis sejajar Hajar Aswad.',
    summary: 'Tawaf mengelilingi Ka\'bah tujuh putaran berlawanan arah jarum jam, dengan Ka\'bah di sebelah kiri.',
    points: [
      'Tawaf dimulai dan diakhiri sejajar sudut Hajar Aswad.',
      'Hijr Ismail termasuk bagian Ka\'bah, sehingga tawaf dilakukan di luar dindingnya dan tidak memotong lewat dalam.',
      'Tidak ada bacaan wajib khusus untuk tiap putaran. Perbanyak zikir, doa, dan bacaan Al-Qur\'an.',
      'Saat padat, cukup memberi isyarat ke arah Hajar Aswad dari jauh; tidak perlu berdesakan atau menyakiti jamaah lain.',
      'Laki-laki berlari kecil pada tiga putaran pertama; perempuan berjalan biasa.',
      'Setelah tawaf: shalat dua rakaat di belakang Maqam Ibrahim bila memungkinkan, atau di tempat lain di dalam masjid.',
    ],
    duas: ['istilam', 'yamani', 'umum', 'maqam', 'zamzam'],
    keywords: ['tawaf', 'thawaf', 'putaran', 'kabah', 'ka\'bah', 'hajar aswad', 'hijr', 'yamani', 'maqam', 'mataf', 'zamzam'],
    qa: [
      { id: 'tawaf-cara', q: 'Bagaimana tawaf dilakukan?', a: 'Kelilingi Ka\'bah tujuh putaran berlawanan arah jarum jam, dengan Ka\'bah di sebelah kiri. Tawaf dimulai dan diakhiri sejajar sudut Hajar Aswad.' },
      { id: 'tawaf-hijr', q: 'Mengapa tidak boleh memotong lewat Hijr Ismail?', a: 'Hijr Ismail termasuk bagian Ka\'bah, sehingga tawaf dilakukan di luar dindingnya dan tidak memotong lewat dalam.' },
      { id: 'tawaf-doa', q: 'Doa apa yang dibaca tiap putaran?', a: 'Tidak ada bacaan wajib khusus untuk tiap putaran. Perbanyak zikir, doa, dan bacaan Al-Qur\'an. Bacaan yang bersumber untuk tempat tertentu ada di buku doa.' },
      { id: 'tawaf-padat', q: 'Bagaimana kalau di dekat Hajar Aswad padat?', a: 'Saat padat, cukup memberi isyarat dari jauh; tidak perlu berdesakan atau menyakiti jamaah lain.' },
      { id: 'tawaf-sesudah', q: 'Apa yang dilakukan setelah tujuh putaran?', a: 'Shalat dua rakaat di belakang Maqam Ibrahim bila memungkinkan, atau di tempat lain di dalam masjid; lalu minum air Zamzam dan menuju Bukit Safa untuk sa\'i.' },
    ],
  },
  {
    id: 'sai', topic: 'Sa\'i', stages: ['sai'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Bab umrah di Mas\'a, setelah tawaf, mulai dari Bukit Safa.',
    summary: 'Sa\'i adalah tujuh lintasan antara Safa dan Marwah: dimulai di Safa dan berakhir di Marwah.',
    points: [
      'Safa ke Marwah dihitung satu lintasan; Marwah ke Safa lintasan berikutnya. Lintasan ketujuh berakhir di Marwah.',
      'Di antara dua lampu hijau laki-laki berlari kecil; perempuan berjalan biasa.',
      'Tidak ada bacaan wajib khusus untuk tiap lintasan. Perbanyak zikir dan doa.',
      'Jarak satu lintasan sa\'i di permainan 373 m, mengikuti titik Safa dan Marwah di OpenStreetMap.',
    ],
    duas: ['safa', 'bukit', 'hijau', 'saiumum'],
    keywords: ['sai', 'sa\'i', 'safa', 'shafa', 'marwah', 'lintasan', 'lampu hijau', 'masaa', 'mas\'a'],
    qa: [
      { id: 'sai-hitung', q: 'Bagaimana menghitung lintasan sa\'i?', a: 'Safa ke Marwah dihitung satu lintasan; Marwah ke Safa lintasan berikutnya. Seluruhnya tujuh lintasan: dimulai di Safa dan berakhir di Marwah.' },
      { id: 'sai-hijau', q: 'Apa yang dilakukan di antara dua lampu hijau?', a: 'Di antara dua lampu hijau laki-laki berlari kecil; perempuan berjalan biasa.' },
      { id: 'sai-doa', q: 'Doa apa yang dibaca saat sa\'i?', a: 'Tidak ada bacaan wajib khusus untuk tiap lintasan. Perbanyak zikir dan doa. Bacaan saat mendekati Safa dan zikir di atas Safa dan Marwah ada di buku doa.' },
    ],
  },
  {
    id: 'tahallul', topic: 'Tahallul', stages: ['tahallul'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Di Marwah setelah lintasan sa\'i ketujuh.',
    summary: 'Umrah ditutup dengan tahallul, yaitu mencukur atau memotong rambut. Setelah itu larangan ihram berakhir.',
    points: [
      'Laki-laki: mencukur habis (lebih utama) atau memendekkan rambut secara merata di seluruh kepala.',
      'Perempuan: memotong ujung rambut kira-kira sepanjang satu ruas jari.',
      'Berganti pakaian bukan tahallul; yang mengakhiri ihram adalah mencukur atau memotong rambut.',
      'Rincian fikihnya ikuti arahan pembimbing manasik Anda.',
    ],
    duas: [],
    keywords: ['tahallul', 'tahalul', 'cukur', 'mencukur', 'potong rambut', 'gundul'],
    qa: [
      { id: 'tahallul-apa', q: 'Apa itu tahallul?', a: 'Tahallul adalah mencukur atau memotong rambut setelah sa\'i selesai. Dengan itu umrah ditutup dan larangan ihram berakhir.' },
      { id: 'tahallul-pria', q: 'Bagaimana tahallul untuk laki-laki?', a: 'Mencukur habis (lebih utama) atau memendekkan rambut secara merata di seluruh kepala.' },
      { id: 'tahallul-wanita', q: 'Bagaimana tahallul untuk perempuan?', a: 'Memotong ujung rambut kira-kira sepanjang satu ruas jari.' },
      { id: 'tahallul-pakaian', q: 'Apakah berganti pakaian sudah berarti tahallul?', a: 'Belum. Berganti pakaian bukan tahallul; yang mengakhiri ihram adalah mencukur atau memotong rambut.' },
    ],
  },
  {
    id: 'adabHaram', topic: 'Adab di Masjidil Haram', stages: ['makkah', 'tawaf', 'sai'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Sejak masuk Masjidil Haram sampai selesai umrah.',
    summary: 'Menjaga ketenangan, tidak berdesakan, dan tidak menyakiti jamaah lain.',
    points: [
      'Saat padat, cukup memberi isyarat dari jauh; tidak perlu berdesakan atau menyakiti jamaah lain.',
      'Berjalanlah bersama rombongan dan berhenti bila ada yang tertinggal.',
      'Masuk masjid dengan kaki kanan dan keluar dengan kaki kiri; bacaannya ada di buku doa.',
      'Ikuti arahan petugas masjid dan pembimbing rombongan.',
      'Jangan melintas tepat di depan orang yang sedang shalat; lewatlah di belakangnya atau memutar lewat lorong.',
    ],
    duas: ['masuk', 'keluar'],
    keywords: ['adab', 'masjidil haram', 'haram', 'berdesakan', 'masuk masjid', 'keluar masjid'],
    qa: [
      { id: 'adabharam-apa', q: 'Apa adab di Masjidil Haram?', a: 'Menjaga ketenangan, tidak berdesakan, dan tidak menyakiti jamaah lain. Berjalanlah bersama rombongan dan ikuti arahan petugas masjid.' },
      { id: 'adabharam-masuk', q: 'Apa yang dibaca saat masuk masjid?', a: 'Masuk dengan kaki kanan dan keluar dengan kaki kiri. Bacaan masuk dan keluar masjid beserta rujukannya ada di buku doa.' },
    ],
  },
  {
    id: 'adabNabawi', topic: 'Adab di Masjid Nabawi', stages: ['madinah'], review: 'BELUM_DITINJAU', revised: REVISED,
    context: 'Bab-bab Madinah: halaman Masjid Nabawi, Raudhah, dan salam di depan makam Rasulullah ﷺ.',
    summary: 'Mengucap salam dengan suara lirih dan penuh adab, tidak berhenti lama, dan memberi tempat untuk jamaah lain.',
    points: [
      'Ucapkan salam kepada Rasulullah ﷺ dengan suara lirih, lalu kepada Abu Bakar dan Umar radhiyallahu \'anhuma. Jangan berhenti lama agar tidak menghalangi jamaah lain.',
      'Raudhah adalah area antara mimbar dan rumah Nabi ﷺ. Shalat sunnah dan berdoalah di sana, lalu beri tempat untuk jamaah lain.',
      'Di dunia nyata, masuk Raudhah memerlukan izin dengan jadwal tertentu yang dipesan lewat aplikasi resmi. Ketentuannya bisa berubah; ikuti informasi resmi yang berlaku.',
      'Kunjungan ke Raudhah di permainan bukan izin Raudhah yang sebenarnya.',
    ],
    duas: ['nabawi', 'raudhah', 'ziarahnabi', 'masuk', 'keluar'],
    keywords: ['nabawi', 'raudhah', 'raudah', 'salam', 'makam', 'madinah', 'ziarah'],
    qa: [
      { id: 'adabnabawi-salam', q: 'Bagaimana adab mengucap salam di depan makam Rasulullah ﷺ?', a: 'Ucapkan salam dengan suara lirih dan penuh adab, lalu kepada Abu Bakar dan Umar radhiyallahu \'anhuma. Jangan berhenti lama agar tidak menghalangi jamaah lain.' },
      { id: 'adabnabawi-raudhah', q: 'Bagaimana cara masuk Raudhah?', a: 'Di dunia nyata, masuk Raudhah memerlukan izin dengan jadwal tertentu yang dipesan lewat aplikasi resmi, dan waktu untuk laki-laki dan perempuan dipisah. Ketentuannya bisa berubah; ikuti informasi resmi yang berlaku.' },
    ],
  },
  {
    id: 'ziarahSejarah', topic: 'Ziarah sejarah', stages: ['madinah', 'makkah'], review: 'BELUM_DITINJAU', revised: '2026-11-18',
    context: "Awal misi ziarah sejarah di Makkah (Jabal Nur, Jabal Tsur) dan di Madinah (Baqi', Qiblatain, Khandaq), di luar rangkaian umrah.",
    summary: 'Ziarah ini adalah wisata sejarah untuk mengenal tempat-tempat bersejarah, bukan bagian dari ibadah umrah.',
    points: [
      "Rangkaian umrah adalah ihram, tawaf, sa'i dan tahallul. Ziarah sejarah tidak menambah dan tidak mengurangi umrah.",
      'Di tempat ziarah, dengarkan penjelasan pembimbing, jaga ketenangan, dan ikuti arahan petugas setempat.',
      'Bentuk dan letak tempat ziarah di permainan adalah rancangan interpretatif berskala kecil, bukan keadaan sebenarnya.',
    ],
    duas: [],
    keywords: ['sejarah', 'wisata', 'jabal', 'gua', 'hira', 'tsur', 'qiblatain', 'khandaq'],
    qa: [
      { id: 'ziarahsejarah-umrah', q: 'Apakah ziarah sejarah termasuk bagian dari umrah?', a: "Bukan. Ziarah ini adalah wisata sejarah untuk mengenal tempat-tempat bersejarah. Rangkaian umrah adalah ihram, tawaf, sa'i dan tahallul." },
      { id: 'ziarahsejarah-adab', q: 'Apa yang dilakukan di tempat ziarah sejarah?', a: 'Dengarkan penjelasan pembimbing, jaga ketenangan, dan ikuti arahan petugas setempat.' },
    ],
  },
]

export const KB_BY_ID: Record<string, KbTopic> = Object.fromEntries(KB.map((t) => [t.id, t]))
/** semua pasangan tanya-jawab beserta topiknya */
export const KB_QA: { topic: KbTopic; qa: KbQa }[] = KB.flatMap((topic) => topic.qa.map((qa) => ({ topic, qa })))

/** materi baru boleh disebut rujukan resmi setelah ditinjau dan nama peninjaunya tercatat */
export const isOfficial = (t: KbTopic): boolean => t.review === 'DITINJAU' && !!t.reviewer?.trim()
/** rujukan sebuah topik: rujukan entri buku doa yang ditunjuknya (tanpa ganda); kosong bila topik tidak menunjuk bacaan */
export function topicRefs(t: KbTopic): string[] {
  return [...new Set(t.duas.map((id) => DUAS[id]?.source).filter((s): s is string => !!s && s !== 'Zikir umum'))]
}
/** keterangan sumber yang ditampilkan di bawah jawaban: asal materi, status peninjauan, dan rujukan bila ada */
export function sourceLine(t: KbTopic): string {
  const refs = topicRefs(t)
  return `Materi permainan: ${t.topic} · ${REVIEW_LABEL[t.review]}${isOfficial(t) ? ` oleh ${t.reviewer}` : ''} · revisi ${t.revised}${refs.length ? ` · rujukan bacaan: ${refs.join('; ')}` : ''}`
}
/** topik untuk satu tahap perjalanan, urut seperti di `KB` */
export const topicsForStage = (stage: Stage): KbTopic[] => KB.filter((t) => t.stages.includes(stage))

// Buku doa. Hanya bacaan yang punya sumber jelas, dan sumbernya ditulis apa adanya.
// CATATAN: isi ini BELUM ditinjau pembimbing manasik; tinjau sebelum dipakai mengajar.
import type { Reviewed } from './review'

export type DuaCategory = 'ihram' | 'tawaf' | 'sai' | 'masjid' | 'madinah' | 'safar'
interface DuaEntry {
  id: string
  category: DuaCategory
  title: string
  arabic: string
  latin: string
  meaning: string
  source: string
  /** true = bacaan bersumber khusus untuk tempat/waktu ini; false = zikir atau lafaz umum */
  specific: boolean
}
/** satu bacaan beserta status peninjauannya */
export type Dua = DuaEntry & Reviewed

/**
 * Doa yang sudah ditinjau pembimbing manasik: id doa → nama peninjau. HANYA diisi pemilik proyek berdasarkan jawaban pembimbing.
 * Doa yang tidak tercantum di sini tampil dengan label "belum ditinjau pembimbing manasik".
 */
export const DUA_DITINJAU: Record<string, string> = {}

export const CATEGORIES: { id: DuaCategory; label: string }[] = [
  { id: 'ihram', label: 'Ihram dan talbiyah' },
  { id: 'tawaf', label: 'Tawaf' },
  { id: 'sai', label: "Sa'i di Safa dan Marwah" },
  { id: 'masjid', label: 'Adab di masjid' },
  { id: 'madinah', label: 'Madinah dan ziarah' },
  { id: 'safar', label: 'Perjalanan' },
]

const ENTRIES: DuaEntry[] = [
  {
    id: 'niat', category: 'ihram', title: 'Lafaz ihram umrah',
    arabic: 'لَبَّيْكَ اللَّهُمَّ عُمْرَةً',
    latin: "Labbaikallahumma 'umratan",
    meaning: 'Aku penuhi panggilan-Mu ya Allah, untuk umrah. Diucapkan di miqat saat mulai berihram.',
    source: "Lafaz yang masyhur di buku manasik; bandingkan HR. Muslim no. 1251 dengan lafaz \"labbaika 'umratan wa hajjan\"",
    specific: false,
  },
  {
    id: 'talbiyah', category: 'ihram', title: 'Talbiyah',
    arabic: 'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
    latin: "Labbaikallahumma labbaik, labbaika la syarika laka labbaik, innal-hamda wan-ni'mata laka wal-mulk, la syarika lak",
    meaning: 'Aku penuhi panggilan-Mu ya Allah. Tiada sekutu bagi-Mu. Segala puji, nikmat dan kerajaan adalah milik-Mu, tiada sekutu bagi-Mu. Dibaca sejak ihram sampai memulai tawaf.',
    source: 'HR. Bukhari no. 1549; Muslim no. 1184',
    specific: true,
  },
  {
    id: 'istilam', category: 'tawaf', title: 'Sejajar Hajar Aswad',
    arabic: 'اللهُ أَكْبَرُ',
    latin: 'Allahu akbar',
    meaning: 'Allah Maha Besar. Diucapkan sambil memberi isyarat ke arah Hajar Aswad setiap kali sejajar dengannya.',
    source: 'HR. Bukhari no. 1613',
    specific: true,
  },
  {
    id: 'yamani', category: 'tawaf', title: 'Antara Rukun Yamani dan Hajar Aswad',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    latin: "Rabbana atina fid-dunya hasanah, wa fil-akhirati hasanah, wa qina 'adzaban-nar",
    meaning: 'Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, dan lindungilah kami dari azab neraka.',
    source: 'QS. Al-Baqarah: 201; HR. Abu Dawud no. 1892',
    specific: true,
  },
  {
    id: 'umum', category: 'tawaf', title: 'Selama tawaf',
    arabic: 'سُبْحَانَ اللهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلٰهَ إِلَّا اللهُ وَاللهُ أَكْبَرُ',
    latin: 'Subhanallah, walhamdulillah, wa la ilaha illallah, wallahu akbar',
    meaning: "Tidak ada bacaan wajib khusus untuk tiap putaran. Perbanyak zikir, doa, dan bacaan Al-Qur'an.",
    source: 'Zikir umum',
    specific: false,
  },
  {
    id: 'maqam', category: 'tawaf', title: 'Di belakang Maqam Ibrahim',
    arabic: 'وَاتَّخِذُوا مِنْ مَقَامِ إِبْرَاهِيمَ مُصَلًّى',
    latin: 'Wattakhidzu min maqami Ibrahima mushalla',
    meaning: 'Dan jadikanlah Maqam Ibrahim tempat shalat. Setelah tawaf, shalat dua rakaat: rakaat pertama Al-Kafirun, rakaat kedua Al-Ikhlas.',
    source: 'QS. Al-Baqarah: 125; HR. Muslim no. 1218',
    specific: true,
  },
  {
    id: 'zamzam', category: 'tawaf', title: 'Minum air Zamzam',
    arabic: 'مَاءُ زَمْزَمَ لِمَا شُرِبَ لَهُ',
    latin: "Ma'u zamzama lima syuriba lah",
    meaning: 'Air Zamzam itu sesuai niat orang yang meminumnya. Ini hadits tentang keutamaannya, bukan lafaz doa; berdoalah dengan doa apa saja ketika minum.',
    source: 'HR. Ibnu Majah no. 3062',
    specific: true,
  },
  {
    id: 'safa', category: 'sai', title: 'Mendekati Bukit Safa',
    arabic: 'إِنَّ الصَّفَا وَالْمَرْوَةَ مِنْ شَعَائِرِ اللهِ، أَبْدَأُ بِمَا بَدَأَ اللهُ بِهِ',
    latin: "Innash-shafa wal-marwata min sya'a'irillah, abda'u bima bada'allahu bih",
    meaning: 'Sesungguhnya Safa dan Marwah termasuk syiar Allah. Aku memulai dengan apa yang Allah mulai. Dibaca sekali saat pertama kali mendekati Safa.',
    source: 'QS. Al-Baqarah: 158; HR. Muslim no. 1218',
    specific: true,
  },
  {
    id: 'bukit', category: 'sai', title: 'Zikir di atas Safa dan Marwah',
    arabic: 'لَا إِلٰهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلٰهَ إِلَّا اللهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ',
    latin: "La ilaha illallahu wahdahu la syarika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli syai'in qadir. La ilaha illallahu wahdah, anjaza wa'dah, wa nashara 'abdah, wa hazamal-ahzaba wahdah",
    meaning: "Tiada Tuhan selain Allah Yang Maha Esa, tiada sekutu bagi-Nya. Dia menepati janji-Nya, menolong hamba-Nya, dan mengalahkan golongan musuh sendirian. Menghadap Ka'bah, dibaca tiga kali dan berdoa di antaranya.",
    source: 'HR. Muslim no. 1218',
    specific: true,
  },
  {
    id: 'hijau', category: 'sai', title: 'Di antara dua lampu hijau',
    arabic: 'رَبِّ اغْفِرْ وَارْحَمْ، إِنَّكَ أَنْتَ الْأَعَزُّ الْأَكْرَمُ',
    latin: "Rabbighfir warham, innaka antal-a'azzul-akram",
    meaning: 'Ya Tuhanku, ampunilah dan rahmatilah. Sungguh Engkau Maha Perkasa lagi Maha Mulia. Laki-laki disunnahkan berlari kecil di area ini.',
    source: "Atsar sahabat (Ibnu Mas'ud dan Ibnu Umar), riwayat Ibnu Abi Syaibah; bukan hadits marfu'",
    specific: true,
  },
  {
    id: 'saiumum', category: 'sai', title: "Selama sa'i",
    arabic: 'سُبْحَانَ اللهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلٰهَ إِلَّا اللهُ وَاللهُ أَكْبَرُ',
    latin: 'Subhanallah, walhamdulillah, wa la ilaha illallah, wallahu akbar',
    meaning: "Tidak ada bacaan wajib khusus untuk tiap lintasan. Perbanyak zikir dan doa.",
    source: 'Zikir umum',
    specific: false,
  },
  {
    id: 'masuk', category: 'masjid', title: 'Masuk masjid',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    latin: 'Allahummaftah li abwaba rahmatik',
    meaning: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu. Masuk dengan kaki kanan.',
    source: 'HR. Muslim no. 713',
    specific: true,
  },
  {
    id: 'sesudah-azan', category: 'masjid', title: 'Sesudah adzan',
    arabic: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    latin: "Allahumma rabba hadzihid-da'watit-tammah, wash-shalatil-qa'imah, ati Muhammadanil-wasilata wal-fadhilah, wab'atshu maqamam mahmudanil-ladzi wa'adtah",
    meaning: 'Ya Allah, Tuhan pemilik seruan yang sempurna ini dan shalat yang akan didirikan, berikanlah kepada Muhammad wasilah dan keutamaan, dan bangkitkanlah beliau pada kedudukan terpuji yang telah Engkau janjikan.',
    source: 'HR. Bukhari no. 614',
    specific: true,
  },
  {
    id: 'keluar', category: 'masjid', title: 'Keluar masjid',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    latin: "Allahumma inni as'aluka min fadhlik",
    meaning: 'Ya Allah, aku memohon karunia-Mu. Keluar dengan kaki kiri.',
    source: 'HR. Muslim no. 713',
    specific: true,
  },
  {
    id: 'safar', category: 'safar', title: 'Naik kendaraan',
    arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَىٰ رَبِّنَا لَمُنْقَلِبُونَ',
    latin: 'Subhanalladzi sakhkhara lana hadza wa ma kunna lahu muqrinin, wa inna ila rabbina lamunqalibun',
    meaning: 'Mahasuci Allah yang menundukkan kendaraan ini bagi kami, padahal kami tidak mampu menguasainya, dan kepada Tuhan kamilah kami kembali.',
    source: 'QS. Az-Zukhruf: 13–14; HR. Muslim no. 1342',
    specific: true,
  },
  {
    id: 'nabawi', category: 'madinah', title: 'Keutamaan shalat di Masjid Nabawi',
    arabic: 'صَلَاةٌ فِي مَسْجِدِي هٰذَا خَيْرٌ مِنْ أَلْفِ صَلَاةٍ فِيمَا سِوَاهُ إِلَّا الْمَسْجِدَ الْحَرَامَ',
    latin: 'Shalatun fi masjidi hadza khairun min alfi shalatin fima siwahu illal-masjidal-haram',
    meaning: 'Shalat di masjidku ini lebih baik daripada seribu shalat di masjid lain, kecuali Masjidil Haram. Ini hadits tentang keutamaan, bukan lafaz doa.',
    source: 'HR. Bukhari no. 1190; Muslim no. 1394',
    specific: true,
  },
  {
    id: 'raudhah', category: 'madinah', title: 'Raudhah',
    arabic: 'مَا بَيْنَ بَيْتِي وَمِنْبَرِي رَوْضَةٌ مِنْ رِيَاضِ الْجَنَّةِ',
    latin: 'Ma baina baiti wa minbari raudhatun min riyadhil-jannah',
    meaning: 'Antara rumahku dan mimbarku adalah taman dari taman-taman surga. Ini hadits tentang keutamaan tempat; berdoalah dengan doa apa saja.',
    source: 'HR. Bukhari no. 1196; Muslim no. 1391',
    specific: true,
  },
  {
    id: 'ziarahnabi', category: 'madinah', title: 'Salam di depan makam Rasulullah ﷺ',
    arabic: 'السَّلَامُ عَلَيْكَ يَا رَسُولَ اللهِ، السَّلَامُ عَلَيْكَ يَا أَبَا بَكْرٍ، السَّلَامُ عَلَيْكَ يَا عُمَرُ',
    latin: "Assalamu 'alaika ya Rasulallah, assalamu 'alaika ya Aba Bakr, assalamu 'alaika ya 'Umar",
    meaning: 'Salam sejahtera atasmu wahai Rasulullah, wahai Abu Bakar, wahai Umar. Diucapkan dengan suara lirih.',
    source: "Mengikuti amalan Ibnu Umar radhiyallahu 'anhuma (beliau mengucap 'ya abatah' untuk ayahnya, Umar); riwayat Malik dalam Al-Muwaththa'",
    specific: true,
  },
  {
    id: 'baqi', category: 'madinah', title: "Ziarah Baqi'",
    arabic: 'السَّلَامُ عَلَيْكُمْ دَارَ قَوْمٍ مُؤْمِنِينَ، وَإِنَّا إِنْ شَاءَ اللهُ بِكُمْ لَاحِقُونَ، اللَّهُمَّ اغْفِرْ لِأَهْلِ بَقِيعِ الْغَرْقَدِ',
    latin: "Assalamu 'alaikum dara qaumin mu'minin, wa inna insya Allahu bikum lahiqun. Allahummaghfir li ahli Baqi'il-Gharqad",
    meaning: "Salam atas kalian, penghuni negeri kaum mukmin. Insya Allah kami akan menyusul kalian. Ya Allah, ampunilah penghuni Baqi' Al-Gharqad.",
    source: 'HR. Muslim no. 974',
    specific: true,
  },
  {
    id: 'quba', category: 'madinah', title: 'Keutamaan shalat di Masjid Quba',
    arabic: 'مَنْ تَطَهَّرَ فِي بَيْتِهِ ثُمَّ أَتَى مَسْجِدَ قُبَاءٍ فَصَلَّى فِيهِ صَلَاةً كَانَ لَهُ كَأَجْرِ عُمْرَةٍ',
    latin: "Man tathahhara fi baitihi tsumma ata masjida Quba'in fashalla fihi shalatan kana lahu ka'ajri 'umrah",
    meaning: 'Siapa yang bersuci di rumahnya lalu mendatangi Masjid Quba dan shalat di dalamnya, baginya pahala seperti umrah. Berwudhulah dari penginapan sebelum berangkat.',
    source: 'HR. Ibnu Majah no. 1412',
    specific: true,
  },
  {
    id: 'qiblatain', category: 'madinah', title: 'Perpindahan kiblat',
    arabic: 'فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ',
    latin: 'Fawalli wajhaka syathral-masjidil-haram',
    meaning: 'Maka hadapkanlah wajahmu ke arah Masjidil Haram.',
    source: 'QS. Al-Baqarah: 144',
    specific: true,
  },
  {
    id: 'uhud', category: 'madinah', title: 'Gunung Uhud',
    arabic: 'أُحُدٌ جَبَلٌ يُحِبُّنَا وَنُحِبُّهُ',
    latin: 'Uhudun jabalun yuhibbuna wa nuhibbuh',
    meaning: 'Uhud adalah gunung yang mencintai kita dan kita mencintainya. Ucapkan salam dan doakan para syuhada.',
    source: 'HR. Bukhari no. 4422; Muslim no. 1393',
    specific: true,
  },
]

export const DUA_LIST: Dua[] = ENTRIES.map((d) => (DUA_DITINJAU[d.id] ? { ...d, review: 'DITINJAU', reviewer: DUA_DITINJAU[d.id] } : { ...d, review: 'BELUM_DITINJAU' }))
export const DUAS: Record<string, Dua> = Object.fromEntries(DUA_LIST.map((d) => [d.id, d]))

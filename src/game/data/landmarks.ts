import { BAQI, BUS_STOP, DOME, HOME, QB } from '../config/madinah'
import type { Pt } from '../logic/mission'
import type { ZoneId } from './madinahMission'

export type Lang = 'id' | 'ar' | 'en'
export interface InfoSection { title: Record<Lang, string>; body: Record<Lang, string> }
export interface Landmark {
  id: string
  name: string
  category: 'Shalat' | 'Ziarah' | 'Akomodasi' | 'Transportasi'
  /** zona tempat landmark berada; `city` berarti bisa dicapai dengan berjalan */
  zone: ZoneId
  /** titik tiba di zona itu */
  pos: Pt
  /** letak pada peta dunia; untuk lokasi di luar peta kota ini hanya skema arah, bukan skala */
  map: Pt
  offMap?: boolean
  desc: string
  sections?: InfoSection[]
}

// Catatan: teks sejarah dan rujukan hadits di bawah BELUM ditinjau ahli; periksa sebelum dipakai mengajar.
const QUBA_INFO: InfoSection[] = [
  {
    title: { id: 'Sejarah pembangunan', ar: 'تاريخ البناء', en: 'How it was built' },
    body: {
      id: "Ketika berhijrah dari Makkah, Rasulullah ﷺ tiba di Quba, perkampungan Bani Amr bin Auf di selatan Madinah, pada bulan Rabi'ul Awwal tahun pertama Hijriah (622 M). Beliau tinggal di sana beberapa hari dan mendirikan masjid sebelum melanjutkan perjalanan ke Madinah. (HR. Bukhari no. 3906; riwayat berbeda tentang lama tinggalnya.)",
      ar: 'لمّا هاجر رسول الله ﷺ من مكة نزل بقُباء في بني عمرو بن عوف جنوب المدينة، في شهر ربيع الأول من السنة الأولى للهجرة (622م)، فأقام فيهم أيامًا وأسّس المسجد قبل أن يدخل المدينة. (رواه البخاري 3906، واختلفت الروايات في مدة إقامته.)',
      en: "When the Prophet ﷺ emigrated from Makkah he first stopped at Quba, the village of Banu Amr ibn Awf south of Madinah, in Rabi' al-Awwal of the first Hijri year (622 CE). He stayed some days and founded the mosque before going on to Madinah. (Bukhari 3906; reports differ on the length of the stay.)",
    },
  },
  {
    title: { id: 'Masjid pertama dalam Islam', ar: 'أول مسجد في الإسلام', en: 'The first mosque in Islam' },
    body: {
      id: 'Masjid Quba dikenal sebagai masjid pertama yang dibangun dalam Islam. Banyak ahli tafsir menyebutnya sebagai masjid yang dimaksud dalam QS. At-Taubah: 108, "masjid yang didirikan atas dasar takwa sejak hari pertama"; ada pula riwayat yang menyebut Masjid Nabawi (HR. Muslim no. 1398).',
      ar: 'يُعرف مسجد قباء بأنه أول مسجد بُني في الإسلام. وذهب كثير من المفسرين إلى أنه المراد بقوله تعالى: ﴿لَمَسْجِدٌ أُسِّسَ عَلَى التَّقْوَى مِنْ أَوَّلِ يَوْمٍ﴾ (التوبة: 108)، وورد أيضًا أنه المسجد النبوي (رواه مسلم 1398).',
      en: 'Quba is known as the first mosque built in Islam. Many commentators identify it as the mosque "founded on piety from the first day" in Quran 9:108; another report names the Prophet\'s Mosque (Muslim 1398).',
    },
  },
  {
    title: { id: 'Keutamaan berkunjung dan shalat', ar: 'فضل زيارته والصلاة فيه', en: 'The merit of visiting and praying' },
    body: {
      id: 'Rasulullah ﷺ biasa mendatangi Masjid Quba setiap hari Sabtu, berjalan kaki atau berkendara, lalu shalat dua rakaat (HR. Bukhari no. 1193; Muslim no. 1399). Beliau bersabda bahwa siapa yang bersuci di rumahnya lalu mendatangi Masjid Quba dan shalat di dalamnya, baginya pahala seperti umrah (HR. Ibnu Majah no. 1412).',
      ar: 'كان النبي ﷺ يأتي مسجد قباء كل سبت ماشيًا وراكبًا فيصلي فيه ركعتين (رواه البخاري 1193 ومسلم 1399). وقال ﷺ: «من تطهّر في بيته ثم أتى مسجد قباء فصلى فيه صلاةً كان له كأجر عمرة» (رواه ابن ماجه 1412).',
      en: 'The Prophet ﷺ used to come to Quba every Saturday, walking or riding, and pray two rak\'ahs (Bukhari 1193; Muslim 1399). He said that whoever purifies himself at home, then comes to the mosque of Quba and prays there, has a reward like that of an umrah (Ibn Majah 1412).',
    },
  },
  {
    title: { id: 'Arsitektur dari masa ke masa', ar: 'العمارة عبر العصور', en: 'Architecture over time' },
    body: {
      id: 'Masjid ini berkali-kali diperbaiki dan diperluas sejak masa para khalifah. Bangunan yang ada sekarang selesai pada 1986, berwarna putih dengan empat menara dan deretan kubah, dengan ruang shalat di sisi kiblat dan halaman dalam. Pada 2022 diumumkan proyek perluasan besar. Model di permainan ini mengikuti bentuk umum bangunan 1986 secara sederhana dan tidak menggambarkan perluasan itu.',
      ar: 'جُدِّد المسجد ووُسِّع مرات عديدة منذ عهد الخلفاء. واكتمل البناء الحالي عام 1986م، وهو أبيض اللون بأربع مآذن وقباب متعددة. وأُعلن عام 2022م عن مشروع توسعة كبير. والنموذج في هذه اللعبة مبسّط ولا يمثّل تلك التوسعة.',
      en: 'The mosque has been renovated and enlarged many times since the era of the caliphs. The present building was completed in 1986: white, with four minarets and rows of domes, a prayer hall on the qibla side and an inner courtyard. A major expansion was announced in 2022. The model in this game is a simplified version of the 1986 building and does not show that expansion.',
    },
  },
]

export const LANDMARKS: Landmark[] = [
  { id: 'nabawi', name: 'Masjid Nabawi', category: 'Shalat', zone: 'city', pos: [0, 100], map: [DOME[0], -150], desc: 'Masjid Nabi ﷺ dengan Kubah Hijau dan Raudhah. Pusat kawasan Madinah.' },
  { id: 'hotel', name: 'Hotel pemain', category: 'Akomodasi', zone: 'city', pos: [-21, 204], map: [(HOME.x0 + HOME.x1) / 2, (HOME.z0 + HOME.z1) / 2], desc: 'Hotel Jamaah (fiktif) di deret hotel selatan Masjid Nabawi: lobi, lift dan kamar.' },
  { id: 'baqi', name: "Pemakaman Baqi'", category: 'Ziarah', zone: 'city', pos: [364, 6], map: [(BAQI.x0 + BAQI.x1) / 2, (BAQI.z0 + BAQI.z1) / 2], desc: 'Pemakaman utama Madinah di timur masjid. Dikunjungi sampai pintunya.' },
  { id: 'halte', name: 'Halte bus ziarah', category: 'Transportasi', zone: 'city', pos: [232, 154], map: BUS_STOP, desc: 'Halte di selatan halaman Masjid Nabawi. Bus ke Quba, Qiblatain, Khandaq dan Uhud.' },
  { id: 'avenue', name: 'Quba Avenue', category: 'Ziarah', zone: 'city', pos: [-338, 200], map: [-30, 1654], desc: 'Jalur pedestrian yang menghubungkan kawasan Masjid Nabawi dengan Masjid Quba.' },
  { id: 'quba', name: 'Masjid Quba', category: 'Shalat', zone: 'city', pos: [565, 3070], map: [(QB.x0 + QB.x1) / 2, (QB.z0 + QB.z1) / 2], desc: 'Masjid pertama yang dibangun dalam Islam, sekitar 3 km di selatan Masjid Nabawi.', sections: QUBA_INFO },
  { id: 'qiblatain', name: 'Masjid Qiblatain', category: 'Ziarah', zone: 'qiblatain', pos: [0, 112], map: [-520, -560], offMap: true, desc: 'Masjid dua kiblat di barat laut Madinah. Dicapai dengan bus.' },
  { id: 'khandaq', name: 'Kawasan Khandaq', category: 'Ziarah', zone: 'khandaq', pos: [0, 112], map: [-540, -330], offMap: true, desc: "Lokasi Perang Khandaq di kaki Jabal Sala', barat laut masjid. Dicapai dengan bus." },
  { id: 'uhud', name: 'Jabal Uhud', category: 'Ziarah', zone: 'uhud', pos: [0, 112], map: [60, -600], offMap: true, desc: 'Gunung Uhud dan makam para syuhada di utara Madinah. Dicapai dengan bus.' },
]

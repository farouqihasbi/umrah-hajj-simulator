import { HOTELS } from '../data/hotels'
import type { Talk } from '../data/hari1'
import { NPC_BY_ID, NPC_JAMAAH, TRAVEL_GROUP } from '../data/npc'
import { GROUP_STATUS_LABEL, ROSTER, SEATS, attendance, groupStatus, rosterOf, type Party } from './group'
import type { Stay } from './hotel'
import { IHRAM_LABEL } from './ihram'
import { seatOf } from './npc'
import { BEHAVIOR_LABEL, type BehaviorState } from './npcBehavior'
import { groupRooming, type HotelId } from './rooming'

/**
 * Percakapan dengan NPC penting (V12 fase K). Fungsi murni; TIDAK ada AI generatif: tiap jawaban adalah kalimat tetap yang
 * diisi dari data rombongan yang sama dengan dunia (keadaan NPC, nomor kursi manifest, rooming list, status ihram).
 *
 * - Jamaah menjawab tentang kegiatannya sekarang, kursi busnya, teman sekamarnya, dan keadaannya di perjalanan.
 * - Tour Leader menjawab tentang titik kumpul dan kehadiran; mutawwif mengarahkan pertanyaan manasik ke panel Tanya pembimbing.
 * - Pengemudi dan resepsionis menjawab hal praktis. Tidak ada jawaban hukum fikih di sini.
 * - Semua orang dan isi percakapan fiktif; jam dan angka adalah contoh untuk latihan.
 */
export interface TalkCtx { mode: string; zone: string; female: boolean; stay: Stay | null }
const G = TRAVEL_GROUP
const short = (id: string) => NPC_BY_ID[id]?.short ?? id
const list = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]}`)
/** hotel rombongan di kota tempat zona ini berada */
export const hotelForZone = (zone: string): HotelId => (['makkah', 'mall', 'zlobby', 'zkor', 'zroom'].includes(zone) ? 'zamzam' : 'madinah')

const NOW: Partial<Record<BehaviorState, string>> = {
  IDLE: 'Saya sedang bersantai sambil menunggu pengumuman Tour Leader.',
  WAITING_FOR_GROUP: 'Saya menunggu di titik kumpul sampai rombongan lengkap.',
  FOLLOWING_LEADER: 'Kita ikuti bendera Tour Leader, ya. Jangan sampai terpisah.',
  MOVING_TO_MEETING_POINT: 'Saya sedang menuju titik kumpul.',
  BOARDING_BUS: 'Saya sedang antre naik bus, menunggu giliran.',
  REGROUPING: 'Saya tertinggal dari rombongan. Saya menunggu di sini supaya mudah ditemukan.',
  NEEDS_ASSISTANCE: 'Saya perlu berhenti sebentar. Tolong kabari Tour Leader.',
}
/** kalimat tentang kegiatan NPC sekarang */
export const nowLine = (p: Party, id: string): string => { const n = p.npcs[id]; return n ? NOW[n.state] ?? `Saya sedang ${BEHAVIOR_LABEL[n.state]}.` : '' }
/** kalimat tentang keadaan jamaah ini di perjalanan, dari profil mobilitas dan pendampingnya */
export function travelLine(id: string): string {
  const me = NPC_BY_ID[id], cared = NPC_JAMAAH.find((x) => x.companionId === id)
  if (me.mobility === 'kursiRoda') return `Alhamdulillah. Saya memakai kursi roda dan didorong ${me.companionId ? short(me.companionId) : 'pendamping'}. Kami berjalan paling belakang dan naik bus lebih dulu.`
  if (me.mobility === 'pelan') return `Alhamdulillah. Saya berjalan pelan${me.companionId ? `, jadi ${short(me.companionId)} menemani saya` : ''}. Rombongan berjalan menyesuaikan langkah yang paling pelan.`
  if (cared) return `Alhamdulillah lancar. Saya mendampingi ${cared.short} sepanjang perjalanan. Kalau kami tertinggal, tolong kabari Tour Leader.`
  return me.age === 'dewasaMuda' ? 'Alhamdulillah lancar. Ini perjalanan pertama saya, jadi saya banyak bertanya kepada Tour Leader.' : 'Alhamdulillah lancar. Saya mencatat jadwal dari Tour Leader supaya tidak tertinggal.'
}
/** kalimat tentang kursi bus jamaah ini di manifest */
export function seatLine(id: string): string {
  const seat = seatOf(SEATS, id), fam = NPC_JAMAAH.filter((x) => x.id !== id && NPC_BY_ID[id].family > 0 && x.family === NPC_BY_ID[id].family).map((x) => x.short)
  return `Kursi saya nomor ${seat} di Bus ${G.vehicle.number}.${fam.length ? ` Saya duduk berdekatan dengan ${list(fam)}.` : ''}`
}
/** kalimat tentang kamar jamaah ini di hotel rombongan, sama dengan rooming list di layar check-in */
export function roomLine(id: string, hotel: HotelId, female: boolean): string {
  const row = groupRooming(hotel, 'Anda', female).find((r) => r.ids.includes(id))
  if (!row) return 'Saya belum tahu pembagian kamarnya.'
  const mates = row.guests.filter((g) => g !== short(id))
  return `Di ${hotel === 'zamzam' ? 'hotel Makkah' : 'hotel Madinah'} saya di kamar ${row.room}${mates.length ? ` bersama ${list(mates)}` : ', sendiri'}.`
}

function jamaahTalk(p: Party, id: string, c: TalkCtx): Talk {
  const n = p.npcs[id], me = NPC_BY_ID[id]
  return {
    name: me.short, role: 'Jamaah rombongan (tokoh fiktif)', open: `Wa'alaikumussalam. ${nowLine(p, id)}`,
    options: [
      { q: 'Bagaimana perjalanannya?', a: travelLine(id) },
      { q: 'Kursi bus nomor berapa?', a: seatLine(id) },
      { q: 'Sekamar dengan siapa?', a: roomLine(id, hotelForZone(c.zone), c.female) },
      ...(n && n.ihram !== 'NOT_PREPARED' ? [{ q: 'Sudah sampai mana persiapan ihramnya?', a: `Status saya di simulasi ini: ${IHRAM_LABEL[n.ihram]}. Untuk tata caranya, tanyakan mutawwif lewat tombol Tanya pembimbing.` }] : []),
    ],
    close: 'Sampai nanti',
  }
}
function leaderTalk(p: Party): Talk {
  const { missing } = attendance(p), m = p.group.meeting
  return {
    name: short(G.tourLeaderId), role: 'Tour Leader rombongan (tokoh fiktif)', open: `Wa'alaikumussalam. Rombongan kita ${GROUP_STATUS_LABEL[groupStatus(p)]}.`,
    options: [
      { q: 'Di mana titik kumpul sekarang?', a: m ? `Titik kumpul sekarang di ${m.name}.` : 'Belum ada titik kumpul. Tunggu pengumuman saya, ya.' },
      { q: 'Rombongan sudah lengkap?', a: !m ? 'Kehadiran dihitung setiap kali kita berkumpul dan sebelum bus berangkat.' : missing.length ? `Belum. Yang belum hadir: ${list(missing.map(short))}.` : `Lengkap, ${rosterOf(p).length} orang selain Anda.` },
      { q: 'Bagaimana kalau saya terpisah?', a: 'Berhenti, jangan mencari sendiri, lalu kembali ke titik kumpul terakhir. Saya menghitung ulang di setiap titik kumpul dan tidak berangkat sebelum lengkap.' },
    ],
    close: 'Terima kasih',
  }
}
function mutawwifTalk(p: Party): Talk {
  return {
    name: short(G.mutawwifId), role: 'Mutawwif rombongan (tokoh fiktif)', open: "Wa'alaikumussalam. Ada yang bisa saya bantu?",
    options: [
      { q: 'Boleh bertanya soal manasik?', a: 'Silakan buka Tanya pembimbing (tombol 💬). Jawaban di sana ringkas dan belum ditinjau pembimbing manasik; untuk keadaan pribadi Anda, tanyakan pembimbing rombongan Anda yang sebenarnya.' },
      { q: 'Sedang apa, Ustadz?', a: nowLine(p, G.mutawwifId) },
    ],
    close: 'Terima kasih',
  }
}
function driverTalk(): Talk {
  return {
    name: short(G.driverId), role: `Pengemudi Bus ${G.vehicle.number} (tokoh fiktif)`, open: "Wa'alaikumussalam. Silakan duduk di kursi sesuai nomor di manifest.",
    options: [
      { q: 'Berapa lama perjalanannya?', a: 'Bergantung jarak dan lalu lintas. Di permainan ini perjalanan dipersingkat; angka di layar perjalanan adalah perkiraan.' },
      { q: 'Ada berapa kursi di bus ini?', a: `${G.vehicle.seats} kursi. Rombongan kita ${ROSTER.length + 1} orang termasuk Anda, jadi masih banyak kursi kosong.` },
      { q: 'Kapan bus berangkat?', a: 'Setelah Tour Leader memastikan manifest lengkap: semua jamaah sudah duduk. Saya tidak berangkat sebelum itu.' },
    ],
    close: 'Terima kasih',
  }
}
function receptionTalk(hotel: HotelId, stay: Stay | null): Talk {
  const h = HOTELS[hotel], mk = hotel === 'zamzam', mine = stay && stay.hotel === hotel ? stay : null
  return {
    name: 'Resepsionis', role: h.name, open: 'Selamat datang. Ada yang bisa kami bantu?',
    options: [
      { q: 'Kamar saya nomor berapa?', a: mine ? `Kamar Anda ${mine.room} di lantai ${mine.floor}${mine.mates.length ? `, bersama ${list(mine.mates)}` : ''}.` : 'Anda belum check-in. Tunjukkan paspor di meja ini untuk mendapat kartu kamar (simulasi).' },
      { q: 'Di mana lift ke kamar?', a: 'Lift kamar ada di sisi timur lobi. Lantai kamar hanya terbuka dengan kartu kamar.' },
      { q: 'Jam berapa sarapan?', a: `Sarapan 05.30–09.30${mk ? ' di restoran sisi tenggara lobi' : ''}. Jam ini contoh untuk latihan, bukan jadwal hotel sungguhan.` },
      { q: 'Bagaimana kalau kartu kamar hilang?', a: 'Laporkan ke resepsionis dengan paspor atau kartu identitas rombongan; kartu lama dinonaktifkan dan diganti. Di simulasi ini kartu tidak bisa hilang.' },
      { q: mk ? 'Ke mana arah Masjidil Haram?' : 'Ke mana arah Masjid Nabawi?', a: mk ? 'Keluar lewat pintu utama lobi ke pelataran; Masjidil Haram ada di seberang pelataran. Bila bersama rombongan, ikuti Tour Leader.' : 'Keluar lewat pintu hotel, lalu menyeberang di zebra cross; Masjid Nabawi ada di seberang jalan. Bila bersama rombongan, ikuti Tour Leader.' },
    ],
    close: 'Terima kasih',
  }
}

/** kunci percakapan: `npc:<id>`, `sopir`, `resepsionis:<hotel>` */
export const npcTalkKey = (id: string) => `npc:${id}`
/** percakapan untuk sebuah kunci; null bila kunci bukan percakapan NPC ini (dipakai percakapan misi yang lama) */
export function talkFor(key: string, p: Party, c: TalkCtx): Talk | null {
  if (key === 'sopir') return driverTalk()
  if (key.startsWith('resepsionis:')) { const h = key.slice(12); return h === 'zamzam' || h === 'madinah' ? receptionTalk(h, c.stay) : null }
  if (!key.startsWith('npc:')) return null
  const id = key.slice(4), me = NPC_BY_ID[id]
  if (!me) return null
  return me.role === 'TOUR_LEADER' ? leaderTalk(p) : me.role === 'MUTAWWIF' ? mutawwifTalk(p) : me.role === 'PENGEMUDI' ? driverTalk() : jamaahTalk(p, id, c)
}

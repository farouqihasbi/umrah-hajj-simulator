import { BUS_STOP } from '../config/madinah'
import type { Pt, Step } from '../logic/mission'
import { H1, type Talk } from './hari1'
import { LED_MEMBER_IDS, shortNames } from './npc'

/**
 * Peran Tour Leader, misi "Memimpin rombongan ke Masjid Quba": briefing, periksa kehadiran, menjemput jamaah yang
 * tertinggal, memimpin rombongan ke halte, boarding, lalu memimpin ke halaman Masjid Quba dan menyerahkan sesi
 * kepada mutawwif. Nama anggota rombongan adalah nama contoh, bukan data jamaah sungguhan.
 */
/** enam jamaah dari rombongan NPC yang sama dengan di dunia (`data/npc.ts`) */
export const TL_MEMBERS = shortNames(LED_MEMBER_IDS)
/** anggota terakhir belum bergabung sampai dijemput (langkah `jemput` selesai) */
export const TL_STRAGGLER = TL_MEMBERS.length - 1
export const TL = { start: [-13, 231] as Pt, straggler: [-31, 238.5] as Pt, quba: [630, 3068] as Pt }
/** langkah yang hanya selesai bila seluruh rombongan berada di dekat pemain */
export const TL_GROUP_STEPS = ['kehalte', 'kumpul']
/** indeks langkah `jemput`: setelah langkah ini selesai, anggota yang tertinggal ikut rombongan */
export const TL_JOIN_AFTER = 2

export const TL_STEPS: Step[] = [
  { id: 'tlbrief', zone: 'city', kind: 'interact', text: 'Kumpulkan rombongan di lobi dan mulai briefing', route: [TL.start], prompt: 'Mulai briefing rombongan' },
  { id: 'tlabsen', zone: 'city', kind: 'interact', text: 'Periksa kehadiran rombongan', route: [TL.start], prompt: 'Periksa kehadiran' },
  { id: 'jemput', zone: 'city', kind: 'interact', text: 'Jemput jamaah yang belum bergabung di dekat meja resepsionis', route: [[TL.straggler[0] + 1.6, TL.straggler[1] - 1.4]], prompt: 'Ajak bergabung dengan rombongan',
    card: { title: 'Rombongan lengkap', body: 'Enam jamaah sudah bersama Anda. Mereka berjalan lebih pelan daripada lari; lihat hitungan rombongan di kiri atas dan tunggu bila ada yang tertinggal.' } },
  { id: 'kehalte', zone: 'city', kind: 'task', text: 'Pimpin rombongan ke halte bus; langkah selesai saat semua jamaah sudah berkumpul di halte', route: [TL.start, ...H1.toBus.slice(1)],
    card: { title: 'Tiba di halte', body: 'Seluruh rombongan sudah di halte. Hitung ulang sebelum boarding.' } },
  { id: 'boarding', zone: 'city', kind: 'interact', text: 'Hitung jamaah dan mulai boarding', route: [H1.toBus[H1.toBus.length - 1]], prompt: 'Hitung jamaah dan mulai boarding',
    card: { title: 'Boarding selesai', body: 'Enam dari enam jamaah sudah naik. Pilih Masjid Quba di halte untuk berangkat.' } },
  { id: 'naikbus', zone: 'city', kind: 'reach', radius: 8, text: 'Berangkat: pilih Masjid Quba di halte', route: [BUS_STOP, H1.qubaStop],
    card: { title: 'Tiba di Masjid Quba', body: 'Pimpin rombongan ke halaman dalam. Mutawwif menunggu di sana.' } },
  { id: 'kumpul', zone: 'city', kind: 'task', text: 'Pimpin rombongan ke halaman Masjid Quba; tunggu sampai semua berkumpul', route: H1.toQuba.slice(1) },
  { id: 'serah', zone: 'city', kind: 'interact', text: 'Serahkan sesi penjelasan kepada mutawwif', route: [[H1.mutawwif[0] - 1.6, H1.mutawwif[1] + 1.4]], prompt: 'Serahkan sesi kepada mutawwif',
    card: { title: 'Tugas selesai', body: 'Rombongan lengkap tiba di Masjid Quba dan sesi penjelasan dipegang mutawwif.' } },
]

export const TL_TALKS: Record<string, Talk> = {
  tlbrief: {
    name: 'Briefing rombongan', role: 'Anda sebagai Tour Leader',
    open: 'Rombongan sudah berkumpul di lobi. Pilih hal yang ingin Anda sampaikan, lalu tutup briefing.',
    options: [
      { q: 'Sampaikan jadwal', a: 'Anda menyampaikan: jalan kaki ke halte, naik bus ke Masjid Quba, mendengar penjelasan mutawwif, lalu kembali ke hotel.' },
      { q: 'Sampaikan titik kumpul', a: 'Anda menyampaikan: titik kumpul di lobi hotel dan di halte bus setiap kali turun dari kendaraan. Yang terpisah kembali ke titik kumpul terakhir.' },
      { q: 'Ingatkan perlengkapan', a: 'Anda mengingatkan: bawa kartu identitas rombongan, air minum, dan alas kaki yang nyaman.' },
    ],
    close: 'Tutup briefing',
  },
  tlabsen: {
    name: 'Daftar hadir', role: 'Rombongan contoh · 6 jamaah',
    open: `Hadir di lobi: ${TL_MEMBERS.slice(0, TL_STRAGGLER).join(', ')}. Belum terlihat: ${TL_MEMBERS[TL_STRAGGLER]}.`,
    options: [
      { q: `Tanya rombongan: di mana ${TL_MEMBERS[TL_STRAGGLER]}?`, a: `Seorang jamaah menjawab: tadi ${TL_MEMBERS[TL_STRAGGLER]} masih di dekat meja resepsionis.` },
      { q: 'Lihat daftar nama', a: `${TL_MEMBERS.map((m, i) => `${i + 1}. ${m}${i === TL_STRAGGLER ? ' (belum hadir)' : ' (hadir)'}`).join(' · ')}. Nama-nama ini contoh, bukan data jamaah sungguhan.` },
    ],
    close: 'Jemput yang belum hadir',
  },
}

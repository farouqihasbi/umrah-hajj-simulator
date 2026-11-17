// Lokasi sejarah Madinah yang dimodelkan lebih lengkap (Expansion Pack modul 4): Masjid Qiblatain dan kawasan Khandaq.
// Koordinat lokal tiap kawasan (zona `qiblatain`, `khandaq`): meter, +X timur, +Z selatan; halte di selatan, bangunan di utara.
// Papan, penanda dan letak mutawwif adalah penempatan simulasi; bentuk kawasan rancangan interpretatif.
export type Pt = [number, number]
/** persegi di lantai: pusat (x, z), lebar (searah x) dan dalam (searah z) */
export type Box = [x: number, z: number, w: number, d: number]

/** Masjid Qiblatain: papan sejarah, tempat mutawwif berdiri, dan dua penanda arah kiblat di halaman depan */
export const QIB = {
  board: [15, 44] as Pt, guide: [12, 46.5] as Pt, listen: [10, 45] as Pt,
  /** penanda kiblat lama (arah Baitul Maqdis, utara) dan kiblat sekarang (arah Ka'bah, selatan) */
  oldQibla: [-10, 24] as Pt, newQibla: [10, 24] as Pt,
  /** titik pandang di antara kedua penanda */
  view: [0, 27] as Pt,
  /** bangunan masjid (`ZiarahContent` di render/madinah/Sites.tsx) */
  mosque: [0, -23, 52, 46] as Box,
}
/** Kawasan Khandaq: papan sejarah, mutawwif, penanda garis parit, dan titik pandang ke Masjid Al-Fath di lereng Jabal Sala' */
export const KHA = {
  board: [15, 66] as Pt, guide: [12, 68.5] as Pt, listen: [10, 67] as Pt,
  /** penanda garis parit (rekonstruksi): melintang timur–barat di selatan masjid */
  trench: { z: 46, x0: -70, x1: 70, w: 5 },
  trenchView: [-8, 51] as Pt,
  fathView: [-34, 14] as Pt,
  mosque: [0, -14, 60, 28] as Box,
}
/** benda yang punya tabrakan di tiap kawasan (bangunan masjid dan papan), untuk uji lintasan */
export const QIB_SOLIDS: Box[] = [QIB.mosque, [QIB.board[0], QIB.board[1], 0.4, 4]]
export const KHA_SOLIDS: Box[] = [KHA.mosque, [KHA.board[0], KHA.board[1], 0.4, 4]]

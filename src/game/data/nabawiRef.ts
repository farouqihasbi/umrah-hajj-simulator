/**
 * Tingkat keyakinan tiap bagian model Masjid Nabawi terhadap bangunan aslinya.
 * VERIFIED: posisi atau bentuk diambil dari data peta terbuka. APPROXIMATED: mengikuti foto rujukan, tetapi jumlah, ukuran atau letak rincinya pendekatan.
 * INTERPRETATIVE: rancangan permainan untuk kebutuhan simulasi. Tidak ada ukuran di permainan yang boleh disebut ukuran bangunan sebenarnya.
 */
export type Confidence = 'VERIFIED' | 'APPROXIMATED' | 'INTERPRETATIVE'
export interface RefNote { id: string; name: string; confidence: Confidence; note: string }
export const NABAWI_REF: RefNote[] = [
  { id: 'footprint', name: 'Denah luar bangunan dan halaman', confidence: 'VERIFIED', note: 'Ukuran perluasan Raja Fahd dan bangunan lama dari garis luar OpenStreetMap. Sembilan gerbang besar menonjol 6 m dari dinding (di peta 8 sampai 10 m); lekuk dinding lainnya disederhanakan menjadi garis lurus.' },
  { id: 'gates', name: 'Letak dan nomor gerbang', confidence: 'APPROXIMATED', note: 'Letak gerbang dari tonjolan dan titik pintu di garis luar peta; tujuh gerbang utama berpintu lima dan dua gerbang selatan berpintu tiga dari sumber tertulis. Nama dan nomor dari sumber terbuka; perlu dicocokkan dengan papan gerbang terbaru. Letak Bab Jibril perkiraan.' },
  { id: 'greendome', name: 'Kubah Hijau', confidence: 'APPROXIMATED', note: 'Letak pusatnya dari data peta; bentuk, jumlah rusuk dan jendela tambur mengikuti foto, bukan gambar teknik.' },
  { id: 'olddomes', name: 'Kubah kecil atap bagian Utsmani', confidence: 'APPROXIMATED', note: 'Satu kubah di tiap petak penuh (125 buah, dua di antaranya lebih besar); sumber tertulis menyebut 170 kubah. Garis tengahnya pendekatan.' },
  { id: 'slidingdomes', name: 'Kubah geser atap perluasan (27 buah)', confidence: 'APPROXIMATED', note: 'Jumlah 27, petak 18 × 18 m, jari-jari 7,35 m dan tinggi puncak 16,65 m dari sumber tertulis; letak tiap kubah perkiraan, dan kubah tidak bergeser di permainan.' },
  { id: 'minarets', name: 'Menara (10 buah, dua ragam)', confidence: 'APPROXIMATED', note: 'Letak dan tinggi dari data peta: enam menara 104 m dan empat menara lama 70 m (satu sumber menyebut 72 m). Dua menara sisi kiblat dipaskan ke petak tiang (selisih 1,7 m dan 0,8 m). Balkon dan ornamen pendekatan.' },
  { id: 'umbrellas', name: 'Payung halaman', confidence: 'APPROXIMATED', note: 'Ukuran 26 × 26 m dan tinggi 14–15 m dari sumber terbuka; letak di kisi 26 m pendekatan. Waktu buka-tutup adalah skenario permainan.' },
  { id: 'courtyardfloor', name: 'Pola lantai halaman', confidence: 'INTERPRETATIVE', note: 'Motif geometris bergaya balok, bukan pola lantai asli.' },
  { id: 'roof', name: 'Atap dan dua halaman dalam', confidence: 'APPROXIMATED', note: 'Letak halaman dalam dari data peta, dipaskan ke garis tiang (selisih paling besar 2,4 m); jumlah 12 payung dari sumber tertulis, ukuran payung dan pola langit-langit pendekatan.' },
  { id: 'interior', name: 'Tiang dan karpet ruang shalat', confidence: 'APPROXIMATED', note: 'Perluasan Raja Fahd: jarak tiang 6 m, awal lengkung 5,6 m dan tinggi ruang 12,55 m dari sumber tertulis. Bagian Utsmani: petak tiang 5,33 × 5 m diturunkan dari ukuran pagar kamar makam dan Raudhah di sumber; tinggi langit-langitnya, bentuk tiang, lengkung dan karpet pendekatan.' },
  { id: 'gatedoors', name: 'Daun pintu gerbang', confidence: 'APPROXIMATED', note: 'Daun pintu gerbang besar 3 × 6 m dari sumber tertulis, digambar selalu terbuka; pintu samping di menara pintu digambar tertutup. Ornamen aslinya tidak ditiru; bidang kaligrafi di atas pintu kosong.' },
  { id: 'raudhah', name: 'Raudhah (karpet hijau)', confidence: 'APPROXIMATED', note: 'Di antara mimbar dan kamar makam: 21,3 × 15 m di permainan (sumber: 22 m yang terlihat, 26,5 m sampai kamar, lebar 15 m). Kunjungan di permainan bukan izin kunjungan sungguhan.' },
  { id: 'chamber', name: 'Pagar kamar makam', confidence: 'APPROXIMATED', note: 'Ukuran 16 × 15 m dari sumber tertulis, berpusat di Kubah Hijau pada peta. Hanya sisi luarnya yang dibuat; bagian dalamnya tidak digambarkan.' },
  { id: 'mihrab', name: 'Mihrab dan mimbar', confidence: 'APPROXIMATED', note: 'Urutan dari sumber: Mihrab Sulaimani di barat mimbar, Mihrab Nabawi di timurnya, Mihrab Utsmani di dinding kiblat. Letak tepat, ukuran dan bentuknya pendekatan; bidang kaligrafinya kosong.' },
  { id: 'pillars', name: 'Tiang bernama di Raudhah', confidence: 'APPROXIMATED', note: 'Enam nama dan urutannya dari sumber tertulis; penempatannya di kisi tiang mengikuti uraian sumber itu dan masih pendekatan.' },
  { id: 'fahdgate', name: 'Gerbang Raja Fahd', confidence: 'APPROXIMATED', note: 'Di tengah sisi utara, diapit dua menara, bertujuh kubah (sumber tertulis). Bentuk, ukuran dan susunan ketujuh kubahnya pendekatan.' },
  { id: 'escalators', name: 'Bangunan eskalator', confidence: 'APPROXIMATED', note: 'Empat bangunan di letak dan ukuran peta (sumber tertulis menyebut enam). Bentuknya pendekatan; eskalatornya tidak berjalan dan atap belum bisa didatangi.' },
]

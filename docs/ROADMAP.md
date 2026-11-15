# Roadmap

## Fase 1: prototipe yang bisa dimainkan (selesai di repositori ini)
Menu utama, karakter 3D, kamera orang ketiga dan pertama, kontrol komputer dan sentuh, pelataran Masjidil Haram sederhana, Ka'bah, tabrakan (Rapier), tawaf tujuh putaran dengan checkpoint, HUD, simpan lokal, preset kualitas.

## Fase 2: umrah lengkap (selesai, kecuali yang ditandai)
- Mas'a dengan Safa dan Marwah; `logic/sai.ts` (7 lintasan, berakhir di Marwah, titik tengah wajib, area lampu hijau) beserta 7 ujinya.
- Sistem misi berurutan dengan penanda tujuan dan panah arah: Maqam Ibrahim, Zamzam, Safa, sa'i, tahallul.
- Buku doa (Arab, latin, terjemahan, sumber), 14 entri.
- Suara pembimbing lewat Web Speech API.
- Belum: peninjauan isi doa oleh pembimbing, NPC pembimbing berwujud karakter, animasi shalat/minum/tahallul, audio rekaman.

## Fase 3: kota Makkah
- Gerbang dan menara sesuai letak asli, Abraj Al-Bait dan Menara Jam, Jabal Omar.
- Hotel: lobi, lift, kamar; jalan, bus, taksi dengan rute otomatis.
- Mini-map, siklus siang–malam, pemuatan dunia per bagian (chunk).

## Fase 4: Madinah (inti selesai)
Selesai: kota di sekeliling Masjid Nabawi dari data OpenStreetMap, halaman berpayung, Kubah Hijau, Raudhah dengan simulasi izin dan antre, gerbang bernomor, Baqi', lobi dan kamar hotel, jalan, kendaraan, pejalan kaki, mini-map, siklus waktu, bus ziarah ke Quba, Qiblatain, Khandaq dan Uhud, misi 17 langkah, transisi Makkah–Madinah.
Belum: atap dan interior detail masjid, hotel lengkap (koridor, ruang makan, lift beranimasi), tabrakan kendaraan dan AI penyeberangan, rute jalan nyata menuju lokasi ziarah, suara lingkungan, aset GLB.

## Fase 5: simulator haji
Mina (tenda dengan instancing), Arafah, Muzdalifah, Jamarat; alur Tamattu' sebagai bawaan dengan penjelasan Ifrad dan Qiran; perpindahan antar-zona dengan simulasi perjalanan.

## Fase 6: produksi
Supabase (akun, simpan awan, RLS), PWA, pembimbing AI berbasis pustaka rujukan terkurasi, optimasi HP dengan benchmark di perangkat nyata, uji end-to-end, distribusi.

## Rekonstruksi Masjidil Haram (tahap 1–3 dan 6 selesai versi awal)
Selesai: audit, Ka'bah dan Mataf, massa bangunan utama, tiang, lengkung, 13 menara, gerbang bernomor, Mas'a skala asli, enam pilihan waktu, uji regresi.
Belum: tahap 4 (interior: lantai atas, tangga, eskalator, lift, karpet, fasilitas) dan tahap 5 (jalan, terowongan, hotel dan gedung di sekeliling masjid dari OSM).

## Expansion Pack (dikerjakan per modul, satu per satu)
Tiap modul baru dianggap selesai bila punya gameplay, tabrakan, UI, simpan otomatis dan uji penerimaan.
1. **Airport Simulator dan perjalanan ke hotel — selesai (versi awal).** Lihat README. Sisa: keberangkatan pulang, terminal haji, antrean bergerak.
2. Haramain Railway: stasiun, gerbong, perjalanan antarkota (mengganti layar teks Makkah → Madinah yang sekarang).
3. Makkah Historical Exploration: Jabal Nur dan Gua Hira, Jabal Tsur, papan sejarah.
4. Madinah Historical Exploration: Baqi', Qiblatain, Khandaq sebagai lokasi yang dimodelkan (sekarang masih zona sederhana), rute ziarah terpandu.
5. Daily Life System: jadwal harian, sarapan, istirahat, kegiatan rombongan.
6. Tour Leader AI: pembimbing yang diikuti, titik kumpul, briefing (bibitnya: pembimbing di Quba dan di bandara).
7. Prayer Time System: jadwal salat dari lokasi dan tanggal, terhubung ke siklus waktu.
8. Hajj Camp System: tenda Mina, perlengkapan, alur manasik haji (bergabung dengan Fase 5).
9. Interactive Economy: sebagian besar sudah ada (dompet, toko, restoran, koper); sisanya inventori perlengkapan.
10. Multiplayer Foundation: dokumen arsitektur room dan sinkronisasi, belum ada kode.

## Yang sudah ada di luar repositori ini
`../game-tawaf.html` adalah versi satu-berkas (Three.js) yang sudah memuat tiga peta: Makkah, Madinah, dan Arafah–Mina, dengan tawaf, sa'i, tahallul, ziarah, dan lempar jumrah. Tata letak dan teksnya bisa menjadi bahan untuk Fase 2–5.

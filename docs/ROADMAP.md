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

## V11: Advanced Mission, Manasik Interaktif dan Mutawwif (dikerjakan per fase)
Rencana: fase 0–11, tiap fase satu commit dan diakhiri uji. Selesai: fase 0 (kondisi awal), 1 (knowledge base, semua topik belum ditinjau), 2 (mesin tanya-jawab), 3 (peta cerita 13 bab), 4 (skema simpanan versi 2).
Berikutnya: fase 5 subtitle dan suara, 6 panel tanya pembimbing, 7 latihan tahallul, 8 jurnal dan HUD bab, 9 mode latihan manasik, 10 mutawwif pendamping di Masjidil Haram, 11 uji ujung ke ujung.

### Urutan Madinah (permintaan pemilik proyek, 2026-11-15; SELESAI, lihat README "Urutan Madinah")
Catatan awal sebelum dikerjakan:
**Urutan Madinah diubah menjadi Masjid Nabawi dulu, baru Quba**, mengikuti urutan ziarah yang umum di lapangan. Sekarang bab perjalanan c2 (`hari1`: hari pertama bersama rombongan ke Masjid Quba) dimainkan sebelum c3 (`madinah`: Masjid Nabawi dan ziarah).
Yang terdampak dan perlu diputuskan saat mengerjakannya:
- `logic/journey.ts` `CHAPTERS`: urutan c2 dan c3. Id bab tersimpan di simpanan pemain (`journey.done`, `journey.current`), jadi perlu aturan migrasi untuk simpanan yang sudah menyelesaikan c2 tetapi belum c3.
- Misi `madinah` (c3) sendiri memuat Masjid Nabawi sampai Bab Al-Baqi' lalu ziarah termasuk Quba; perlu diputuskan apakah cukup menukar urutan bab atau memecah misinya.
- `logic/story.ts`: CH03 dan CH04 serta catatan urutan di kepala berkas; uji `story.test.ts` yang sekarang menegaskan urutan Quba lebih dulu.
- Teks `data/hari1.ts` ("hari pertama"), `ihramForChapter`, autopilot `?autopilot=journey`, dan README.

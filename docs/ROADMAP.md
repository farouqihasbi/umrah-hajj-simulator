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
1. **Airport Simulator dan perjalanan ke hotel — selesai (versi awal).** Lihat docs/CATATAN-PENGEMBANGAN.md. Sisa: keberangkatan pulang, terminal haji, antrean bergerak.
2. **Haramain Railway — selesai (versi awal, 2026-11-18).** Misi `kereta`: stasiun Makkah → tiket → gerbang → peron → gerbong → stasiun Madinah; menggantikan layar teks kereta Makkah → Madinah. Lihat README "Expansion Pack modul 2". Sisa: gerak kereta di peron, stasiun antara, arah sebaliknya, rombongan beridentitas ikut naik, bus stasiun–hotel.
3. **Makkah Historical Exploration — selesai (versi awal, 2026-11-18).** Misi `ziarahMk`: bus dari halte depan hotel ke Jabal Nur (Gua Hira) dan Jabal Tsur (Gua Tsur), papan sejarah, jalur daki ke gua. Lihat README "Expansion Pack modul 3". Sisa: bentuk bukit yang berbeda, bagian dalam gua, lokasi sejarah lain, peninjauan isi sejarah.
4. **Madinah Historical Exploration — selesai (versi awal, 2026-11-18).** Misi `ziarahMd`: rute terpandu Baqi' (langkah misi Nabawi yang sama) → Qiblatain (papan sejarah, dua penanda kiblat) → Khandaq (papan sejarah, penanda garis parit), dengan mutawwif pemandu. Pengantar mutawwif dari knowledge base (topik `ziarahSejarah`, belum ditinjau) di awal misi ziarah sejarah modul 3 dan 4. Lihat README "Expansion Pack modul 4". Sisa: interior masjid, bagian dalam Baqi', mutawwif yang berjalan bersama pemain, peninjauan isi sejarah.
5. Daily Life System: jadwal harian, sarapan, istirahat, kegiatan rombongan.
6. Tour Leader AI: pembimbing yang diikuti, titik kumpul, briefing (bibitnya: pembimbing di Quba dan di bandara).
7. Prayer Time System: jadwal salat dari lokasi dan tanggal, terhubung ke siklus waktu.
8. Hajj Camp System: tenda Mina, perlengkapan, alur manasik haji (bergabung dengan Fase 5).
9. Interactive Economy: sebagian besar sudah ada (dompet, toko, restoran, koper); sisanya inventori perlengkapan.
10. Multiplayer Foundation: dokumen arsitektur room dan sinkronisasi, belum ada kode.

## Yang sudah ada di luar repositori ini
`../game-tawaf.html` adalah versi satu-berkas (Three.js) yang sudah memuat tiga peta: Makkah, Madinah, dan Arafah–Mina, dengan tawaf, sa'i, tahallul, ziarah, dan lempar jumrah. Tata letak dan teksnya bisa menjadi bahan untuk Fase 2–5.

## V11: Advanced Mission, Manasik Interaktif dan Mutawwif (dikerjakan per fase)
Rencana: fase 0–11, tiap fase satu commit dan diakhiri uji. **Semua fase selesai (2026-11-16)**: 0 kondisi awal, 1 knowledge base (semua topik belum ditinjau), 2 mesin tanya-jawab, 3 peta cerita 13 bab, 4 skema simpanan versi 2, 5 subtitle dan suara, 6 panel tanya pembimbing, 7 latihan tahallul, 8 jurnal dan penanda bab, 9 mode latihan manasik, 10 mutawwif pendamping di Masjidil Haram, 11 uji ujung ke ujung. Lihat README "V11 fase 5–8" dan "V11 fase 9–11".
Sisa di luar fase: peninjauan sembilan topik knowledge base dan soalnya oleh pembimbing manasik (hanya pemilik proyek yang mengubah status peninjauan), uji suara dan tampilan di HP sungguhan, pendamping di bab "Mengenal Masjidil Haram".

### Urutan Madinah (permintaan pemilik proyek, 2026-11-15; SELESAI, lihat docs/CATATAN-PENGEMBANGAN.md "Urutan Madinah")
Catatan awal sebelum dikerjakan:
**Urutan Madinah diubah menjadi Masjid Nabawi dulu, baru Quba**, mengikuti urutan ziarah yang umum di lapangan. Sekarang bab perjalanan c2 (`hari1`: hari pertama bersama rombongan ke Masjid Quba) dimainkan sebelum c3 (`madinah`: Masjid Nabawi dan ziarah).
Yang terdampak dan perlu diputuskan saat mengerjakannya:
- `logic/journey.ts` `CHAPTERS`: urutan c2 dan c3. Id bab tersimpan di simpanan pemain (`journey.done`, `journey.current`), jadi perlu aturan migrasi untuk simpanan yang sudah menyelesaikan c2 tetapi belum c3.
- Misi `madinah` (c3) sendiri memuat Masjid Nabawi sampai Bab Al-Baqi' lalu ziarah termasuk Quba; perlu diputuskan apakah cukup menukar urutan bab atau memecah misinya.
- `logic/story.ts`: CH03 dan CH04 serta catatan urutan di kepala berkas; uji `story.test.ts` yang sekarang menegaskan urutan Quba lebih dulu.
- Teks `data/hari1.ts` ("hari pertama"), `ihramForChapter`, autopilot `?autopilot=journey`, dan README.

## V12: NPC beridentitas, rombongan dan crowd (dikerjakan per fase, digabung dengan sisa V11)
Disetujui pemilik proyek 2026-11-15. Tiap fase satu commit, diakhiri uji dan laporan.

Urutan gabungan:
1. **V12 A–D — selesai** (data dan logika saja): A identitas NPC · B mesin perilaku · C GroupDirector · D simpanan versi 4.
2. **V11 5–8 — selesai 2026-11-16**: subtitle dan suara · panel tanya pembimbing · latihan tahallul · jurnal dan HUD bab. Berhenti untuk laporan.
3. **V11 9–11 — selesai 2026-11-16**: mode latihan manasik · mutawwif pendamping di Masjidil Haram · uji ujung ke ujung. Berhenti untuk laporan.
4. **Model crowd ringan — selesai 2026-11-16**: kerumunan memakai `minifig_crowd.glb` (sekitar 1,1–1,5 ribu segitiga per orang, sebelumnya sekitar 9 ribu). Mataf di lebar layar HP 931 ribu → 286 ribu segitiga. Lihat README "Model crowd ringan". Berhenti untuk laporan. Sisa: FPS di HP sungguhan belum diukur; jumlah draw call belum dikurangi. Diperbaiki 2026-11-16: bobot tulang kerumunan terbaca acak (duri di kepala dan lengan), lihat docs/CATATAN-PENGEMBANGAN.md "Perbaikan model kerumunan".
5. **V12 E–K** (**E selesai 2026-11-17**: rombongan beridentitas digambar di titik kumpul tiap bab dan berjalan di belakang Tour Leader di misi rombongan; lihat docs/CATATAN-PENGEMBANGAN.md "V12 fase E". **F selesai 2026-11-17**: di misi rombongan ziarah kota jamaah naik bus satu per satu, manifest di menu halte, bus berangkat hanya bila semua duduk; lihat docs/CATATAN-PENGEMBANGAN.md "V12 fase F". **G selesai 2026-11-17**: rombongan berjalan dan naik bus dari lobi Madinah ke Bir Ali, mengikuti langkah miqat (jamaah ikut berihram), naik lagi bersama mutawwif, tampil di bus ke Makkah dan turun di depan hotel; lihat docs/CATATAN-PENGEMBANGAN.md "V12 fase G". **H selesai 2026-11-17**: rooming list di layar check-in memakai rombongan beridentitas, dan jamaah NPC check-in kamar demi kamar di lobi Madinah (bab 1) dan Tower Zamzam (bab 6); lihat docs/CATATAN-PENGEMBANGAN.md "V12 fase H". **J selesai 2026-11-17**: di misi rombongan seorang jamaah tertinggal (Quba) atau perlu ditemani (Bir Ali); boarding tertahan sampai pemain mengantarnya atau Tour Leader menjemput; lihat docs/CATATAN-PENGEMBANGAN.md "V12 fase J". **K selesai 2026-11-17**: jamaah rombongan, Tour Leader, mutawwif, pengemudi dan resepsionis bisa diajak bicara dengan jawaban tetap dari data rombongan; lihat docs/CATATAN-PENGEMBANGAN.md "V12 fase K". **V12 E–K selesai.** I tercakup Haram V2 fase H): E NPC beridentitas di dunia · F boarding dan manifest · G misi rombongan Madinah → Bir Ali → Makkah · H rooming di hotel · I crowd tawaf dan sa'i · J jamaah terpisah dan bantuan · K percakapan dengan jamaah, pengemudi, resepsionis.

Ketentuan:
- NPC penting: 10 jamaah fiktif, satu Tour Leader, satu mutawwif, satu pengemudi. Jumlah baru dinaikkan setelah misi rombongan lulus.
- **Uji wajib fase I (Hijr Ismail)**: tawaf yang melewati bagian dalam Hijr Ismail tidak sah, jadi tidak boleh ada satu pun NPC tawaf yang berjalan di dalam area Hijr Ismail (termasuk dindingnya) atau di dalam Ka'bah. Ini diuji pada seluruh jalur NPC, bukan pada contoh.
- Status ihram tetap per NPC; status rombongan hanya ringkasan.
- Di luar rencana: World Clock berbasis jam, jalan raya antarkota, NPC berjalan lintas kawasan satu per satu, klip animasi baru, audio rekaman, Supabase, pengukuran FPS di perangkat nyata.

## Masjidil Haram V2 (master prompt `docs/prompts/masjidil-haram-v2.md`; disetujui pemilik proyek 2026-11-16)
Tiap fase satu commit, diakhiri uji dan laporan. Keputusan: kiswah V2 pita emas tanpa tulisan; balok sungguhan hanya untuk Ka'bah dan empat gerbang utama; tujuh waktu tanpa jam; kerumunan dan petugas digabung dengan V12 fase I.
- **A — selesai 2026-11-16**: misi "Menjelajahi Masjidil Haram" (mode `jelajah`).
- **B — selesai 2026-11-16**: kamera tidak menembus bangunan.
- **C — selesai 2026-11-16**: tangga, ramp, navigasi lantai 2, akses bertahap per zona. Berhenti untuk laporan.
- **D — selesai 2026-11-16**: Ka'bah V2 dari balok sungguhan (`kaaba.glb`, 14 ribu segitiga, tanpa tulisan), dua tingkat detail dan cadangan prosedural. Berhenti untuk laporan.
- **E — selesai 2026-11-17**: empat gerbang utama dari balok sungguhan (`gate_<id>.glb`, 7–8 ribu segitiga, diunduh saat mendekat), dua tingkat detail; Gerbang Raja Abdullah berpintu tertutup; Bab As-Salam jadi tujuan peta. Jamaah di gerbang masuk fase H. Berhenti untuk laporan.
- **F — selesai 2026-11-17**: fasilitas interaktif di lantai dasar (`data/haramFacilities.ts`): tempat minum Zamzam dengan klip minum (`Drink`, gelas di tangan), rak sandal (simpan/ambil, nomor rak simulasi), rak mushaf (buka buku doa), papan arah yang isinya dihitung dari graf navigasi. Letak dan bentuk penempatan simulasi; teks belum ditinjau pembimbing manasik. Berhenti untuk laporan.
- **G — selesai 2026-11-17**: tujuh waktu sebagai pilihan suasana tanpa jam (`config/timeOfDay.ts`, dipilih dari menu Jeda); Masjidil Haram mengikuti waktu (langit, matahari, lampu masjid dan halaman dari Magrib sampai Subuh); kepadatan jamaah menurut waktu (perkiraan suasana, bukan data). Suara dan aktivitas jamaah belum. Berhenti untuk laporan.
- **H — selesai 2026-11-17**: kerumunan dengan peran (`data/haramCrowd.ts`): tawaf dengan kecepatan beragam, lanjut usia, rombongan di belakang Tour Leader/mutawwif, jamaah berdiri, pengunjung gerbang, petugas keamanan dan kebersihan; posisi fungsi murni dari waktu; **uji wajib Hijr Ismail lulus pada seluruh jalur**; menyingkir dari pemain; tingkat detail animasi. Jumlah orang tidak bertambah. Kerumunan sa'i disamakan sesudahnya (`data/saiCrowd.ts`: bolak-balik Safa–Marwah dari waktu, lajur dua arah, lari kecil pria di lampu hijau, kursi roda di lajurnya, dengan uji), sehingga V12 fase I (crowd tawaf dan sa'i) tercakup.
- **I — selesai 2026-11-17**: 18 autopilot selesai, 475 uji lulus, `?stats=1` diukur di enam titik (docs/CATATAN-PENGEMBANGAN.md "Fase I"), preview Vercel dengan tautan berbagi untuk HP. FPS di HP sungguhan belum diukur; itu menunggu uji pemilik proyek.


## Masjidil Haram Interior V3 (master prompt `docs/prompts/masjidil-haram-v3.md`; rencana disetujui pemilik proyek 2026-11-17)
Tiap fase satu commit, diakhiri uji. Berhenti untuk laporan setelah A–B, C–D, dan E–G. Sebagian besar isi prompt sudah ada dari V2; fase di bawah hanya mengisi yang kurang.
Yang tidak diikuti dari prompt: 12 berkas `Haram_*.glb` (tetap prosedural dengan instancing, sesuai keputusan V2); elevasi "dari referensi aktual" (tidak ada data resmi, lantai atas tetap 9,5 m dan ditandai penempatan simulasi); nama komponen bagian 13; streaming per lantai, baked lighting dan texture atlas baru dikerjakan bila pengukuran fase G menuntut.
- **A — selesai 2026-11-17**: lift sungguhan (`logic/haramLift.ts`, `render/haram/Lift.tsx`): poros berongga, pintu geser otomatis di tiap lantai, kabin yang naik turun membawa pemain tanpa layar muat, panel pilih lantai dan indikator di HUD, tombol panggil di luar. Letak lift penempatan simulasi.
- **B — selesai 2026-11-17**: bangku istirahat di dua lorong (duduk sampai berjalan lagi), tempat wudhu dan toilet di pelataran selatan (kartu keterangan), semuanya jadi tujuan peta; lift ditandai akses kursi roda di peta kedua lantai. Letak penempatan simulasi; teks belum ditinjau pembimbing manasik. Berhenti untuk laporan. Belum: pose duduk belum terlihat jelas di tangkapan layar.
- **C — selesai 2026-11-17**: tiga zona shalat di lantai dasar (`config/haramPrayer.ts`, `data/haramPrayer.ts`): karpet dan garis saf yang melengkung menghadap Ka'bah, papan "Area shalat" di lorong (tujuan peta kategori Ibadah), jamaah NPC yang shalat sunnah sendiri-sendiri atau duduk (saf pria di depan, saf wanita di belakang), bagian jamaah di zona shalat menurut waktu. Hanya NPC yang shalat; tanpa azan, imam atau jadwal. Gerakan peragaan yang disederhanakan; teks dan urutan belum ditinjau pembimbing manasik. Belum: pose hanya dilihat dari belakang di tangkapan layar; zona shalat lantai atas (fase D).
- **Permintaan pemilik proyek 2026-11-17 — selesai 2026-11-17 (digabung dengan fase D)**: pemain tidak boleh berjalan menembus jamaah yang sedang shalat. Penghalang lembut di sekitar tiap jamaah di saf (`logic/prayBarrier.ts`): pemain didorong pelan keluar, tidak bisa lewat di antara dua jamaah yang rapat, dan memutar lewat belakang saf atau ujung saf; mutawwif menyampaikan satu kalimat adab dari knowledge base (topik adab di Masjidil Haram, belum ditinjau). Kalimat itu poin BARU di knowledge base yang ditulis agen; perlu ditinjau pembimbing manasik.
- **D — selesai 2026-11-17**: jamaah di lantai atas (`data/haramUpper.ts`): naik eskalator ke teras, berhenti memandang Ka'bah di balkon, turun lewat eskalator turun; berjalan di teras dan ruang shalat lantai 2; berdiri di balkon; satu jamaah berkursi roda dengan pendorongnya naik-turun lewat lift (simulasi sederhana: tidak digambar selama di dalam lift). **Uji seluruh jalur NPC terhadap dinding, tiang, pagar dan lubang lantai lulus** (`data/haramObstacles.ts`, `haramUpper.test.ts`). Berhenti untuk laporan. Belum: NPC tidak terlihat di dalam kabin lift; belum ada zona shalat di lantai atas.
- **E — selesai 2026-11-17**: plafon berpanel dengan panel lampu berpendar di kedua lantai, lentera gantung di lantai dasar dan lampu gantung besar di lantai 2 (`data/haramDecor.ts`, letak diuji terhadap tiang, tangga, eskalator dan lift), kapital tiang bertingkat, pola ubin yang sejajar kisi tiang (`render/haram/Decor.tsx`). Rancangan permainan, bukan salinan interior sebenarnya. Belum: lengkung antartiang di ruang shalat.
- **F — selesai 2026-11-17**: misi `interior` dilengkapi: langkah "Temui mutawwif" di tepi Mataf, pilihan lanjut tawaf (mode umrah) atau latihan sa'i di layar selesai, tombol "Lewati eksplorasi" yang tidak mencatat progres. Belum: mutawwif di misi ini tidak bisa ditanya; lift dan zona shalat tidak menjadi langkah misi.
- **G — selesai 2026-11-17**: 18 autopilot selesai, 530 uji lulus, lift pemain diuji ulang naik dan turun (uji fase D yang gagal adalah cacat alat uji), `?stats=1` diukur di delapan titik (README "Fase G"): Haram V3 menambah +12% segitiga di Mataf dibanding V2. Preview Vercel dengan tautan berbagi untuk HP. FPS di HP sungguhan belum diukur; streaming per lantai, baked lighting dan texture atlas menunggu hasil uji itu. Berhenti untuk laporan.


## Gaya realistis tanpa wajah (permintaan pemilik proyek 2026-12)
Menggantikan keputusan V2 "balok sungguhan untuk Ka'bah dan empat gerbang utama". Keputusan "kiswah tanpa tulisan" tetap berlaku.
- **Selesai 2026-12-23**: menu utama dirapikan; karakter manusia tanpa wajah; dunia batu dan marmer, Ka'bah berkiswah kain, gerbang berlengkung; video pembuka Blender + Remotion (`video/`).
- **Belum**: FPS di HP sungguhan; tinjauan pembimbing manasik untuk gerakan shalat; perabot hotel, bus dan kereta masih bentuk sederhana.

## Aset 3D bertahap (2026-12-23)
Satu kelompok per tahap; tahap berikutnya menunggu persetujuan pemilik proyek. Batas awal: model utama 30 ribu segitiga, karakter 5 ribu, satu layar 300 ribu (disesuaikan setelah diukur di HP).
- **1. Ka'bah lengkap — disetujui**: `kaaba.glb`. Satu layar di pelataran masih sekitar 555 ribu segitiga, hampir seluruhnya dari bangunan dan kerumunan (tahap 2 dan 4).
- **2. Mataf dan bangunan Masjidil Haram — disetujui**: `masjid.glb`, dua belas modul dengan tingkat detail per benda. Garis cokelat awal tawaf dihapus.
- **3. Mas'a — disetujui**, lalu disesuaikan dengan peta (miring 6,6°, lebar 40 m): `masaa.glb`, lajur dua arah berpanah, lampu hijau, bukit Safa dan Marwah, dan empat titik Zamzam baru.
- 4. Jamaah — disetujui.
- **5. Masyair — disetujui**: `masyair.glb`, empat kawasan haji dengan denah OSM.
- **6. Masjid Nabawi, Bir Ali, bandara, hotel, bus — selesai, menunggu persetujuan**: `nabawi.glb` dan `layanan.glb`.
- **Penyempurnaan Masjidil Haram — menunggu persetujuan**: serambi berkubah, marmer abu-abu, pucuk menara, atap dan perluasan utara menurut model rujukan; ornamen dari kurva Rhino.

## Tahapan paket pengembangan (`prompts/`, 2026-12-23)
- **0. Audit — disetujui**: `docs/AUDIT.md`.
- **1. Aset contoh — disetujui**: satu petak lengkungan dan pilarnya dari Rhino 9/Grasshopper 1 ke Blender ke GLB (`tools/rhino/README.md`). Ka'bah dan mataf memakai model yang sudah disetujui.
- **2. Umrah utuh — disetujui dan tayang 2026-12-23**: aturan Hijir Ismail, Mode Belajar dan Latihan, penjelasan sebelas kesalahan, panduan pria, wanita dan haid (docs/CATATAN-PENGEMBANGAN.md, "Umrah utuh").
- **3. Uji coba jamaah — selesai, menunggu persetujuan**: uji alur umrah, PWA, `docs/TINJAUAN.md`, Lapor masalah, kualitas otomatis, README, pilihan lisensi (README, "Cara kerja bagian Tahap 3"). Ditambah pelajaran dari guide.haramain.com: langkah umrah, percepat 4×, pilihan jempol dan keramaian ([rincian](REFERENSI-HARAMAIN.md)).

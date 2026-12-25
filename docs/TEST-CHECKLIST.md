# Checklist uji Fase 1–2

## Otomatis

- [x] `bun test`: 7 uji logika tawaf (7 putaran selesai, bolak-balik di garis awal, searah jarum jam, mundur-maju, teleport, keluar pelataran).
- [x] `bun test`: 7 uji logika sa'i (berakhir di Marwah, bolak-balik di satu ujung, berbalik sebelum tengah, teleport, di luar lintasan, keluar-masuk).
- [x] `bun --bun run build`: kompilasi dan pemeriksaan tipe TypeScript.
- [x] Uji main otomatis: buka `/?autopilot=1`. Karakter berjalan sendiri lewat fisika melalui semua tahap, dan elemen `#autotest` harus berakhir `laps=7 trips=7 phase=done screen=complete`.

## Manual, komputer (belum dilakukan)

- [ ] Menu utama muncul, tombol "Mulai tawaf" memulai permainan.
- [ ] WASD menggerakkan karakter relatif terhadap arah kamera; Shift mempercepat.
- [ ] Seret mouse memutar kamera, roda mouse zoom, C berpindah orang pertama/ketiga.
- [ ] Karakter tidak menembus Ka'bah, Hijr Ismail, Maqam Ibrahim, serambi, menara.
- [ ] Masuk garis Hajar Aswad memunculkan penghitung 0/7.
- [ ] Satu putaran penuh berlawanan arah jarum jam menambah hitungan satu.
- [ ] Berjalan searah jarum jam memunculkan peringatan arah salah.
- [ ] Keluar pelataran memunculkan peringatan jeda.
- [ ] Putaran ketujuh memunculkan layar selesai.
- [ ] Esc menjeda; "Simpan & ke menu utama" lalu "Lanjutkan tawaf" memulihkan posisi dan hitungan.
- [ ] Muat ulang halaman: tombol "Lanjutkan tawaf (n/7)" tersedia.

## Manual, Fase 2 (belum dilakukan)

- [ ] Setelah tawaf, layar "Tawaf selesai" muncul dan tombolnya membawa ke misi Maqam Ibrahim.
- [ ] Di belakang Maqam Ibrahim muncul tombol "Shalat dua rakaat"; E atau klik melanjutkan ke Zamzam.
- [ ] Di tempat Zamzam muncul tombol "Minum air Zamzam"; setelahnya misi menuju Safa.
- [ ] Panah di kartu pembimbing menunjuk ke arah tujuan saat kamera diputar.
- [ ] Rute ke Safa lewat gerbang timur dan celah dinding Mas'a bisa dilalui; dinding Mas'a tidak bisa ditembus.
- [ ] Tiba di Safa memunculkan penghitung 0/7 lintasan; tiba di Marwah menambah satu.
- [ ] Bolak-balik di Marwah tidak menambah hitungan; keluar dari Mas'a memunculkan peringatan jeda.
- [ ] Di area lampu hijau muncul keterangan lari kecil dan doa terkait.
- [ ] Lintasan ketujuh memunculkan layar Tahallul, lalu layar "Umrah selesai".
- [ ] Buku doa terbuka dari menu dan dari HUD (B), bisa digulir, dan tertutup dengan tombol atau Esc.
- [ ] Tombol suara membacakan misi dalam bahasa Indonesia.
- [ ] Menutup dan membuka lagi di tengah sa'i: "Lanjutkan" memulihkan posisi dan hitungan.

## Madinah

- [x] `bun test`: 5 uji mesin misi (interaksi butuh dekat, rute bertitik, menunggu, lewat halte, zona tanpa halte).
- [x] `/?autopilot=nabawi` berakhir `screen=complete step=13 zone=city`; `/?autopilot=madinah` (Ziarah Madinah bersama rombongan, sejak urutan Madinah diubah) berakhir `screen=complete step=11 zone=city`. Sebelum itu misi `madinah` berisi 17 langkah.
- [ ] Manual: mulai di lobi, check-in dengan E, keluar lewat pintu, menyeberang di zebra cross.
- [ ] Manual: tidak bisa menembus gedung, pagar halaman, dinding masjid, tiang payung, kamar makam.
- [ ] Manual: panah dan mini-map menunjuk tujuan; tiang hijau terlihat.
- [ ] Manual: tombol izin Raudhah, bilah tunggu antre, kartu keterangan dan doa muncul.
- [ ] Manual: halte membuka menu bus; tiap tujuan memuat kawasannya; kembali ke kota.
- [ ] Manual: lift ke kamar dan kembali; "Istirahat" memajukan waktu.
- [ ] Manual: tombol waktu mengubah cahaya; malam menyalakan lampu dan menutup payung.
- [ ] Manual: "Lanjut ke Madinah" setelah umrah memulai misi Madinah.

## Masjid Quba

- [x] `bun test`: 2 uji tambahan mesin misi (rute ke halte terdekat, melompati titik rute setelah naik bus).
- [x] `/?autopilot=quba` dan `/?autopilot=qubabus` berakhir `screen=complete step=8`.
- [ ] Manual: pembimbing mengikuti pemain; kartu penjelasan muncul di lobi.
- [ ] Manual: berjalan sepanjang Quba Avenue; papan jarak menurun; mini-map menunjukkan jalur.
- [ ] Manual: naik bus dari halte ke Masjid Quba, penanda tujuan langsung pindah ke dekat masjid.
- [ ] Manual: masuk gerbang barat, tidak bisa menembus dinding dan pilar.
- [ ] Manual: tombol shalat memutar ilustrasi gerakan; pemain tidak bisa bergerak selama itu.
- [ ] Manual: layar sejarah terbuka, tiga bahasa bisa dipilih, teks Arab tampil kanan-ke-kiri.
- [ ] Manual: Peta Madinah (M): pilih landmark, "Navigasi ke sini", dan "Langsung ke sana" di mode jelajah.

## Belanja

- [x] `bun test`: 8 uji ekonomi (keranjang, bayar, saldo kurang, makanan, anggaran, banding harga, tawar-menawar, koper) dan 2 uji mesin misi (langkah tugas, lantai).
- [x] `/?autopilot=belanja` berakhir `screen=complete step=9 saldo=1313`.
- [ ] Manual: di "Jelajah Makkah", berjalan dari pelataran ke pintu mal dan pintu hotel; tombol masuk muncul.
- [ ] Manual: eskalator naik dan turun membawa pemain; lift kaca berpindah lantai; pagar atrium menahan pemain.
- [ ] Manual: layar toko: lihat barang, tambah/kurangi, bayar, struk; saldo berkurang; barang masuk tas.
- [ ] Manual: banding harga tampil; saldo kurang ditolak; peringatan batas anggaran muncul.
- [ ] Manual: food court: pesan, pesanan muncul di meja, "Duduk dan makan".
- [ ] Manual: lift kamar ditolak tanpa kartu; check-in memberi kartu.
- [ ] Manual: koper: masukkan/keluarkan barang, ganti skenario bagasi, peringatan kelebihan berat.
- [ ] Manual: toko di Madinah dan Quba memakai dompet yang sama; tawar-menawar di toko pasar.

## Bandara dan perjalanan ke hotel

- [x] `bun test`: 3 uji label bagasi dan 4 uji misi kedatangan (kedua kota lintas zona, urutan langkah, koper wajib diambil).
- [x] `/?autopilot=jeddah` berakhir `screen=complete step=12 zone=zroom`; `/?autopilot=medinah` berakhir `screen=complete step=12 zone=kamar`.
- [x] Regresi: umrah, belanja (saldo 1313) dan Madinah 17 langkah masih selesai.
- [ ] Manual: palang imigrasi menahan pemain sebelum paspor diperiksa, lalu terbuka.
- [ ] Manual: layar ambil koper: pilihan salah ditolak, pilihan benar menutup layar dan koper terlihat ditarik.
- [ ] Manual: jalur bea cukai tertutup tanpa koper; dinding, loket dan sabuk bagasi tidak bisa ditembus.
- [ ] Manual: tombol naik bus muncul di samping bus; di dalam bus tombol duduk, pemandangan bergerak, lalu tombol turun.
- [ ] Manual: check-in memberi kartu kamar; lift membawa ke kamar; koper diletakkan dan layar selesai muncul.
- [ ] Manual: keluar ke menu di tengah misi lalu "Lanjutkan" kembali ke zona dan langkah yang sama.

## Masjidil Haram skala asli dan karakter

- [x] `bun test`: 43 uji (5 baru untuk variasi karakter: wanita selalu berhijab dan tidak berihram, pria berihram mayoritas di Masjidil Haram, keragaman usia/kulit/tinggi).
- [x] Uji otomatis setelah perubahan: umrah (7 putaran, 7 lintasan), sa'i, Madinah 17 langkah, Quba bus, tiba Jeddah, tiba Madinah, belanja: semuanya `screen=complete`.
- [ ] Manual: masuk dari Gerbang Raja Abdulaziz ke Mataf tanpa tersangkut; tiang, dinding dan menara tidak bisa ditembus.
- [ ] Manual: kamera di bawah atap tidak terhalang; atap muncul lagi saat keluar ke Mataf atau pelataran.
- [ ] Manual: Hijr Ismail tidak bisa dimasuki; tawaf di luar Hijr tetap terhitung.
- [ ] Manual: sa'i penuh 7 lintasan pada panjang asli; catat lama waktunya dengan berjalan dan berlari.
- [ ] Manual: ganti waktu (enam pilihan) di Jelajah Makkah; periksa tampilan malam.
- [ ] Manual: pilih karakter Wanita lalu Pria di menu; periksa busana di umrah, hotel, bandara.
- [ ] Manual, HP: catat FPS di Mataf dan di ruang shalat bertiang pada preset Rendah.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS interior Masjidil Haram 62 sampai 102 pada 11 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "Interior Masjidil Haram".
- [ ] Manual, HP: FPS dan waktu muat interior Masjidil Haram (ruang salat selatan, pintu Gerbang Raja Abdulaziz, lajur Mas'a) dengan `?stats=1`.
- [x] Otomatis (2026-12-24): ruang Mas'a setinggi 11,75 m; dinding, plafon, lampu hijau dan ambang ke ruang masjid mengikutinya (`render/haram/masaaModel.test.ts`); uji main `sai` dan `latihan` selesai.
- [ ] Manual: di Mas'a, lihat ke barat; ambang di atas bukaan ke ruang masjid rapat, tidak ada celah ke langit atau ke lantai atas.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS Mas'a setinggi 11,75 m, 64 sampai 103 pada 9 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "Masjidil Haram langkah 3".
- [ ] Manual, HP: FPS di lajur Mas'a setelah plafon dinaikkan, dengan `?stats=1`.
- [x] Otomatis (2026-12-24): empat dinding Ka'bah 11,68; 9,90; 12,04; 10,18 dan pintu 1,71 × 3,18 berambang 2,22 (`render/kaabaModel.test.ts`); uji main `latihan`, `mw`, `tl` selesai.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS di sekitar Ka'bah 76 sampai 123 pada 8 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "Masjidil Haram langkah 4".
- [ ] Manual: berjalan mengelilingi Ka'bah menempel syadzarwan; tidak tembus di keempat sudut dan tidak tersangkut.
- [x] Otomatis (2026-12-24): bentuk Ka'bah mengikuti gambar acuan: 41 gelang, celah syadzarwan di bawah pintu, tirai pintu 3,5 m, tiga lentera Hijir, bidang kaligrafi tetap kosong (`render/kaabaModel.test.ts`).
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS di sekitar Ka'bah setelah bentuknya mengikuti gambar acuan, 69 sampai 124 pada 8 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "Ka'bah mengikuti gambar acuan".
- [ ] Manual: lihat Ka'bah dari dekat di keempat sisi; tirai pintu, medali, bukaan sudut Hajar Aswad dan Rukun Yamani tidak berkedip atau saling tembus.
- [ ] Manual, HP: FPS di depan dinding pintu Ka'bah setelah model lebih rinci, dengan `?stats=1`.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS sayap Raja Fahd dengan kisi tiang 5 m, 58 sampai 88 pada 5 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "Sayap Raja Fahd menurut arsitektur aslinya, langkah 1a".
- [ ] Manual, HP: FPS sayap Raja Fahd (lorong tengah dari Gerbang Raja Fahd, ruang salat) dengan `?stats=1`.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS lantai atas sayap Raja Fahd dan kubah dari dalam, 67 sampai 95 pada 4 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "langkah 1b".
- [ ] Manual, HP: naik ramp atau eskalator ke lantai atas, berjalan ke bawah kubah (`?spawn=-138,84&y=10.2&mode=free&stats=1`), catat FPS.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS dua bangunan eskalator Perluasan Raja Fahd, 54 sampai 102 pada 9 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md` bagian "langkah 1c".
- [ ] Manual, HP: dari pelataran selatan masuk bangunan eskalator (`?spawn=-97,193&mode=free&stats=1`), naik, lewat jembatan ke bawah kubah, lalu turun lagi; catat FPS dan apakah ada yang tersangkut.

## Karakter GLB

- [x] Enam karakter dibangun dan diekspor oleh Blender 5.2.1; pratinjau depan, samping, belakang, wajah dan duduk diperiksa lewat gambar render.
- [x] `bun test`: 46 uji (termasuk status pakaian dan peran Tour Leader/Mutawwif).
- [x] Tujuh uji otomatis (umrah, sa'i, Madinah, Quba bus, tiba Jeddah, tiba Madinah, belanja) tetap `screen=complete` dengan GLB terpasang.
- [ ] Manual: animasi jalan, lari, duduk di bus, dan ilustrasi shalat di Quba; periksa kain yang menembus badan.
- [ ] Manual: pria berihram selama umrah, idtiba' hanya saat tawaf, berganti gamis setelah tahallul.
- [ ] Manual: lima pilihan busana wanita dan tiga pilihan tinggi badan.
- [ ] Manual, HP: FPS di bandara dan Mas'a (banyak NPC LOD1).

## Manual, HP (belum dilakukan)

- [ ] Joystick muncul saat menyentuh sisi kiri; karakter bergerak.
- [ ] Geser sisi kanan memutar kamera; cubit untuk zoom.
- [ ] Tombol lari, kamera dan jeda bisa ditekan.
- [ ] UI tidak terpotong pada layar potret dan lanskap.
- [ ] Catat FPS pada preset Rendah dan Sedang di perangkat nyata.

## Kondisi awal sebelum V11 (2026-11-15, commit `d17c4e8`)

Pembanding untuk tiap fase V11. Dijalankan pada build `out/` sebelum ada kode V11, Chrome headless dengan `--virtual-time-budget` dan `--dump-dom`.

- [x] `bun test`: 128 lulus, 0 gagal (22 berkas).
- [x] `/?autopilot=1` berakhir `laps=7 trips=7 phase=done screen=complete ihram=TAHALLUL_COMPLETE`.
- [x] `/?autopilot=sai` berakhir `trips=7 phase=done screen=complete ihram=TAHALLUL_COMPLETE`.
- [x] `/?autopilot=miqat` berakhir `screen=complete step=9 zone=birali ihram=IN_IHRAM`.
- [x] `/?autopilot=journey` berakhir `bab=8 laps=7 trips=7 screen=complete saldo=1440 kamar=1207 ihram=TAHALLUL_COMPLETE`.

Setelah fase 1–3 (knowledge base, mesin tanya-jawab, peta cerita; hanya berkas baru yang belum dipakai permainan): `bun test` 155 lulus, 0 gagal (25 berkas); `tsc --noEmit` bersih. Autopilot tidak dijalankan ulang karena build permainan tidak berubah.

## Setelah V11 fase 4: skema simpanan versi 2 (2026-11-15, commit `e001ee0`)

- [x] `bun test`: 181 lulus, 0 gagal (27 berkas); `tsc --noEmit` bersih; `next build` berhasil.
- [x] Migrasi v1→v2 dengan simpanan asli: sepuluh simpanan yang ditulis build `d17c4e8` (di `src/game/logic/fixtures/saves-v1/`) diuji lewat `migrateSave` (`logic/save.test.ts`) dan lewat store yang sebenarnya (`state/store.migrate.test.ts`). Semua field versi 1 sama persis sesudah migrasi.
- [x] Migrasi di peramban: build baru dibuka dengan sepuluh profil Chrome yang berisi simpanan v1; simpanan tertulis ulang sebagai versi 2 tanpa satu pun field lama berubah.
- [x] Tujuh belas autopilot dijalankan pada build lama (`d17c4e8`) dan build fase 4; baris `#autotest` sama persis, termasuk posisi akhir:
  `1`, `sai`, `auto`, `miqat`, `zamzam`, `mw`, `tl`, `interior`, `hari1`, `haji`, `madinah`, `quba`, `qubabus`, `belanja`, `jeddah`, `medinah`, `journey`.
- [ ] Belum diuji: simpanan dari peramban pemain sungguhan (cara menambahkannya ada di `fixtures/saves-v1/README.md`), dan simpanan dari versi sebelum skema versi 1.

## Setelah urutan Madinah diubah: skema simpanan versi 3 (2026-11-15)

- [x] `bun test`: 213 lulus, 0 gagal (27 berkas); `tsc --noEmit` bersih; `next build` berhasil.
- [x] Migrasi dengan 19 simpanan versi 1 asli (`logic/fixtures/saves-v1/`, sembilan di antaranya keadaan bab Madinah urutan lama) lewat `migrateSave` dan lewat store.
- [x] Migrasi di peramban: 9 simpanan v1 asli dan 8 simpanan v2 asli (ditulis build fase 4) dibuka dengan build baru; semuanya tersimpan ulang sebagai versi 3 dan cocok dengan hasil `migrateSave`.
- [x] Hasil migrasi bisa dimainkan sampai selesai (autopilot dari keadaan itu): Ziarah dari langkah 5, Ziarah langsung dari Qiblatain (kasus "Quba sudah selesai"), Nabawi dari langkah 3, Nabawi dari langkah Baqi'.
- [x] Delapan belas autopilot pada build baru dibandingkan dengan build `d17c4e8`:
  - sama persis: `auto`, `belanja`, `haji`, `hari1`, `interior`, `jeddah`, `journey`, `medinah`, `miqat`, `mw`, `quba`, `qubabus`, `tl`, `zamzam`;
  - `1` dan `sai`: sama kecuali posisi akhir bergeser 2–3 m (karakter masih bergerak setelah misi selesai; pada fase 0 selisih yang sama muncul antar dua kali jalan di build yang sama);
  - `madinah`: sengaja berubah, `step=17` → `step=11`; `nabawi` (baru): `step=13`.
- [x] Tangkapan layar: Tour Leader dan rombongan tampil di lobi pada misi Ziarah; teks langkah Baqi' untuk karakter perempuan.
- [ ] Belum diuji: kartu penjelasan Baqi' untuk karakter perempuan di layar (hanya uji unit), simpanan dari peramban pemain sungguhan, dan langkah lama 14–17 sebagai simpanan asli (diuji dengan nomor langkah).

## Setelah V12 fase A–D: identitas NPC, mesin perilaku, GroupDirector, simpanan versi 4 (2026-11-15)

- [x] `bun test`: 308 lulus, 0 gagal (31 berkas); `tsc --noEmit` bersih; `next build` berhasil.
- [x] Fase A (`logic/npc.test.ts`): 13 NPC beridentitas unik; kamar bersama tanpa melampaui kapasitas dan tanpa mencampur pria dan wanita bukan sekeluarga; kursi bus tanpa ganda.
- [x] Fase B (`logic/npcBehavior.test.ts`): 19 state semuanya terjangkau dan bisa ditinggalkan; peristiwa yang tidak berlaku ditolak; NPC tidak naik bila bus belum tiba atau boarding belum dibuka, tidak turun selama bus berjalan.
- [x] Fase C (`logic/group.test.ts`): rombongan tidak berjalan, boarding tidak dibuka, dan bus tidak berangkat selama ada yang belum hadir atau belum duduk; langkah ritual satu jamaah tidak mengubah jamaah lain; skenario Madinah → Bir Ali → Makkah → hotel → kamar dengan 10 jamaah di tingkat logika.
- [x] Fase D: migrasi ke versi 4 dengan 33 simpanan asli (19 versi 1, 6 versi 2, 8 versi 3) lewat `migrateParty` dan lewat store; di peramban 12 simpanan versi 3 asli tersimpan ulang sebagai versi 4 tanpa field lama berubah, dan rombongan sesuai progres tiap simpanan.
- [x] Delapan belas autopilot dibandingkan dengan build sebelum fase A: 17 sama persis; `sai` sama kecuali posisi akhir bergeser 4 m (selisih antar-jalan yang sudah tercatat sebelumnya).
- [ ] Belum ada di dunia: NPC beridentitas belum digambar dan state mereka belum digerakkan permainan di tengah bab (fase E–G). Layar check-in hotel masih memakai daftar tamu contoh yang lama (fase H).

## Setelah V11 fase 5–8: subtitle dan suara, tanya pembimbing, latihan tahallul, jurnal (2026-11-16)

Pembanding: build commit `d6d4612` (sebelum fase 5). Tiap fase: `bun test`, `tsc --noEmit`, `next build`, lalu 18 autopilot pada build fase itu.

- [x] Fase 5 (`4b2442f`): `bun test` 319 lulus, 0 gagal (32 berkas). 18 autopilot sama persis dengan pembanding. Subtitle tampil di DOM dan di tangkapan layar dengan `?voice=1`, hilang setelah waktu bacanya; tanpa suara tidak ada subtitle.
- [x] Fase 6 (`4231be3`): `bun test` 323 lulus. 18 autopilot sama persis. Tangkapan layar: jawaban knowledge base dengan tanda belum ditinjau (`?tanya=tawaf-hijr`), jawaban Tour Leader dari langkah misi (`?tanya=tl-sekarang`), penjelasan keterbatasan untuk pertanyaan keadaan pribadi, pengalihan ke Tour Leader; tombol tidak ada di mode haji.
- [x] Fase 7 (`fb40339`): `bun test` 336 lulus. 18 autopilot sama persis. Alur lewat tombol (`run.sh click`): urutan benar untuk karakter pria dan wanita berakhir `ihram=TAHALLUL_COMPLETE` dan `learned=['tahallul']`; berhenti sebelum "Lakukan" tetap `UMRAH_IN_PROGRESS`; setelah jawaban salah, tombol lanjut dan "Lakukan" tidak tersedia.
- [x] Fase 8 (`77bc74d`): `bun test` 347 lulus, 0 gagal (34 berkas). 18 autopilot: 17 sama persis selain tambahan `cerita=`; `1` sama kecuali posisi akhir bergeser 2 m (selisih antar-jalan yang sudah tercatat). `journey` berakhir `bab=8 cerita=13`, lainnya `cerita=0`. Jurnal (`?perjalanan=4&jurnal=isi`): 6 dari 13 bab cerita selesai, materi, pertanyaan dan catatan tampil; catatan tersimpan. Penanda "Bab 4/13 · Ziarah Madinah" tampil di HUD saat autopilot perjalanan.
- [ ] Belum diuji: suara terdengar di perangkat nyata; mengetik sungguhan di kolom pertanyaan dan catatan jurnal; tampilan lebar HP; tombol `T` dan Esc lewat papan ketik; subtitle di HUD Masjidil Haram (yang diperiksa HUD Madinah); autopilot yang melewati latihan tahallul lewat tombolnya (fase 11).

## Setelah V11 fase 9–11: latihan manasik, mutawwif pendamping, uji ujung ke ujung (2026-11-16)

Pembanding: hasil 18 autopilot build fase 8 (`77bc74d`). Tiap fase: `bun test`, `tsc --noEmit`, `next build`, lalu 18 autopilot pada build fase itu.

- [x] Fase 9 (`27c4a34`): `bun test` 360 lulus, 0 gagal (35 berkas). 18 autopilot: 17 sama persis; `1` sama kecuali posisi akhir bergeser 2 m (selisih antar-jalan yang sudah tercatat). Alur lewat tombol (`run.sh click`): topik tawaf dijawab tepat → `learned=['tawaf']`; setelah jawaban keliru tombol lanjut tidak tersedia dan tidak ada yang tercatat; dari daftar topik → Sa'i → lulus → "Praktik di dunia 3D" memulai latihan sa'i.
- [x] Fase 10 (`9e7b960`): `bun test` 374 lulus (36 berkas), termasuk uji seluruh jalur pendamping terhadap Hijr Ismail dan Ka'bah. 18 autopilot: sama dengan pembanding selain tambahan `pendamping=` dan pergeseran 2 m pada `1`; `1`, `auto`, `sai`, `journey` melaporkan `pendamping=ok`, lainnya `-`. Tangkapan layar: pendamping di samping pemain, kalimat mutawwif di HUD.
- [x] Fase 11 (`b082e37`): `bun test` 381 lulus, 0 gagal (37 berkas). 18 autopilot: 17 sama persis dengan pembanding selain field baru; `1` posisi akhir bergeser 1 m. `1`, `auto`, `sai`, `journey` berakhir `tahallul=belajar,soal,praktik,selesai/12/3 paham=tahallul` (12 peristiwa lewat layar latihan, 3 jawaban keliru yang diulang) dan `ihram=TAHALLUL_COMPLETE`; `journey` berakhir `bab=8 cerita=13 pendamping=ok`. Panel tanya lewat tombol: dua pertanyaan pilihan tercatat (`asked=['tawaf-cara','tl-kumpul']`), status ihram dan hitungan tawaf tidak berubah.
- [ ] Belum diuji: gerak pendamping ditonton langsung (hanya tangkapan layar diam dan angka `#autotest`); suara di perangkat nyata; mengetik sungguhan di kolom pertanyaan dan catatan jurnal; tampilan lebar HP; latihan tahallul lewat autopilot untuk karakter perempuan (autopilot memakai karakter bawaan pria; jalur perempuan diuji di uji unit, uji store, dan `run.sh click` fase 7).

## Cincin perluasan Saudi pertama, langkah 2 (2026-12-24)

- [x] `bun test` 777 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil (commit `5d95d1b`).
- [x] Aturan baru punya uji: `config/haramRing.test.ts` (9 uji), tiang padat di `data/haramInterior.test.ts`, bentang `lengkung2` di `render/haram/masjidModel.test.ts`.
- [x] Autopilot `interior`, `jelajah`, `sai`, `1`: semuanya `screen=complete`.
- [x] Uji jalan: lorong di antara deret tiang, Gerbang al-Fath dan al-Quds ke Mataf, lantai atas ke teras lewat lengkung besar: sampai. Kaki lengkung besar dan tiang: tertahan di permukaannya. Kasus 1b dan 1c diulang, hasil sama.
- [x] Tangkapan layar depan (Mataf), atas, dan setinggi mata (ruang salat barat laut, garis sudut utara, sisi timur, lantai atas).
- [x] FPS di laptop pemilik proyek (Chrome 159, Intel UHD, 1280 × 720, kualitas sedang): 52 sampai 85 di sepuluh sudut pandang.
- [ ] Belum diuji: HP Android sungguhan; tampilan lebar 360 px untuk tata tiang baru.

## Masjid Nabawi langkah 1: denah dan perluasan Raja Fahd (2026-12-24)

- [x] `bun test` 786 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil (commit `619999f`).
- [x] Aturan baru punya uji: `render/madinah/nabawiPlan.test.ts` (luas, kisi 6 m, jumlah tiang, 27 petak kubah, halaman dalam, pintu, lengkung, atap dan langit-langit, menara).
- [x] Uji lama tetap lulus: rute misi Nabawi dan Quba bebas dari tiang, payung, menara dan kamar makam (`tahap6Model.test.ts`).
- [x] Uji main otomatis `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw`: semuanya `screen=complete`.
- [x] Tangkapan layar depan (selatan dan Gerbang Raja Fahd), atas, dan setinggi mata (lorong sayap barat, bawah kubah geser, pintu bangunan lama, halaman dalam, bagian Utsmani).
- [x] FPS di laptop pemilik proyek (Chrome 159, Intel UHD, 1280 × 720, kualitas sedang): 52 sampai 84 di dua belas sudut pandang.
- [ ] Belum diuji: HP Android sungguhan; lebar layar 360 px; berjalan langsung menembus tiap pintu bangunan lama.

## Masjid Nabawi langkah 2: bangunan lama (2026-12-24)

- [x] `bun test` 792 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil.
- [x] Aturan baru punya uji di `render/madinah/nabawiPlan.test.ts`: pagar kamar makam 16 × 15 m di titik Kubah Hijau; petak 5,33 × 5 m dan ukuran Raudhah terhadap sumber; tiang bagian Utsmani di kisi dan tidak ada di dalam pagar; empat pintu di tengah lorong dan Bab as-Salam segaris lorong Muwajahah; mimbar dan tiga mihrab tidak menimpa tiang; enam tiang bernama adalah tiang sungguhan; satu kubah per petak penuh.
- [x] Uji lama tetap lulus: rute misi Nabawi yang baru bebas dari tiang, menara dan pagar kamar makam (`tahap6Model.test.ts`).
- [x] Uji main otomatis `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw`: semuanya `screen=complete`.
- [x] Tangkapan layar depan, atas dan setinggi mata (dua belas pandangan); segitiga 106.000 sampai 190.000 per layar.
- [x] FPS di laptop pemilik proyek (Chrome 159, Intel UHD, 1280 × 720, kualitas sedang): 68 sampai 93 di dua belas pandangan; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] HP Android sungguhan dan lebar layar 360 px: belum diuji.
- [ ] Berjalan dengan tangan dari Bab as-Salam sampai Bab al-Baqi': belum diuji.

## Masjid Nabawi langkah 3: gerbang dan menara (2026-12-24)

- [x] `bun test` 796 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil.
- [x] Aturan baru punya uji di `render/madinah/nabawiPlan.test.ts`: sembilan gerbang besar di letak peta (tujuh berpintu lima, dua berpintu tiga, Gerbang Raja Fahd di tengah utara diapit dua menara); tiap pintu 3 m bebas dilalui dan pilar di antaranya padat; sepuluh menara di letak dan tinggi peta; empat bangunan eskalator tidak menimpa petak kubah, tiang atau pintu.
- [x] Uji lama disesuaikan: enam pintu bagian Utsmani di tengah lorong (Bab as-Salam dan Bab al-Baqi' berhadapan, Bab ar-Rahmah dan Bab an-Nisa berhadapan); 125 kubah kecil.
- [x] Uji main otomatis `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw`: semuanya `screen=complete`.
- [x] Tangkapan layar depan, atas dan setinggi mata (dua belas pandangan); segitiga 87.000 sampai 163.000 per layar.
- [x] FPS di laptop pemilik proyek (Chrome 159, Intel UHD, 1280 × 720, kualitas sedang): 82 sampai 122 di dua belas pandangan; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] HP Android sungguhan dan lebar layar 360 px: belum diuji.
- [ ] Berjalan dengan tangan melewati tiap pintu gerbang besar: belum diuji.

## Masjid Nabawi langkah 4: pelataran (2026-12-24)

- [x] `bun test` 800 lulus, 0 gagal; `bunx tsc --noEmit` bersih; `bun run build` berhasil.
- [x] Aturan baru punya uji di `render/madinah/nabawiPlan.test.ts`: 27 kubah geser di letak peta; 48 gerbang pagar bernomor 301–369 di garis pagar dengan celah yang bebas; 36 bangunan layanan bernomor 201–236 di dalam pagar; tepat 250 payung di kisi 26 m, di luar bangunan layanan, celah gerbang dan menara pintu.
- [x] Uji rute misi sekarang juga memeriksa pagar, pilar gerbang dan bangunan layanan.
- [x] Uji main otomatis `nabawi`, `madinah`, `hari1`, `quba`, `ziarahmd`, `tl`, `mw`: semuanya `screen=complete`.
- [x] Tangkapan layar depan, atas dan setinggi mata (dua belas pandangan); segitiga 75.000 sampai 192.000 per layar.
- [x] FPS di laptop pemilik proyek (Chrome 159, Intel UHD, 1280 × 720, kualitas sedang): 88 sampai 113 di dua belas pandangan; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] HP Android sungguhan dan lebar layar 360 px: belum diuji.
- [ ] Berjalan dengan tangan melewati tiap gerbang pagar: belum diuji.

## Masjidil Haram: lift dan eskalator menurut sumber, bagian 1 (2026-12-24)

- [x] `bun test` 811 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Uji main otomatis `interior`, `mw`, `latihan`: `screen=complete`.
- [x] Tangkapan layar: dari dalam gerbang (depan), dari atas, setinggi mata di kaki eskalator, bukaan lantai atas, lorong lantai atas, titik pandang teras.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS 47 sampai 75 pada 8 sudut, terendah sesaat 42 di lorong lantai atas; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] Manual: naik eskalator dalam sisi utara dan selatan, lalu turun; tidak tersangkut di pijakan, tidak terperosok di bukaan lantai atas.
- [ ] Manual: jalankan misi "Eksplorasi interior" dari awal sampai mutawwif di HP.
- [ ] HP Android sungguhan dan lebar layar 360 px.

## Masjidil Haram: Mas'a lantai satu (2026-12-24)

- [x] `bun test` 820 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Uji jalan otomatis: naik dan turun eskalator Al-Arqam dan tangga Marwah; sa'i 7 lintasan di lantai satu sampai tahallul.
- [x] Uji main otomatis `latihan`, `mw`, `interior`, `sai`: `screen=complete`.
- [x] Tangkapan layar: depan, atas, setinggi mata; bukit Safa dan Marwah terlihat dari tepi pagar bukaan.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS 53 sampai 95 pada 10 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] Manual: naik lewat Gerbang 16, sa'i di lantai satu, turun lewat tangga Marwah; tidak tersangkut di pintu dan tidak menembus pagar bukaan.
- [ ] Manual: simpan dan buka lagi permainan saat berada di lantai satu; pemain tetap di lantai satu.
- [ ] HP Android sungguhan dan lebar layar 360 px.

## Masjidil Haram: lift ke lantai satu Mas'a (2026-12-24)

- [x] `bun test` 824 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Uji jalan otomatis: naik dan turun di Lift Al-Arqam dan Lift Marwah; lift barat tetap berfungsi.
- [x] Uji main otomatis `latihan`, `mw`, `interior`, `sai`: `screen=complete`.
- [x] Tangkapan layar: depan, atas, setinggi mata; panel lift di lebar layar 360 px.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS 49 sampai 110 pada 7 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] Manual: panggil lift dengan tombol, pilih lantai, keluar; ulangi dengan rute "Tanpa eskalator dan tangga".
- [ ] Manual: tutup dan buka lagi permainan saat berada di dalam kabin.
- [ ] HP Android sungguhan.

## Masjidil Haram langkah 5: Abraj Al-Bait dan hotel sekitar (2026-12-24)

- [x] `bun test` 834 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Uji jalan otomatis: kedua pintu tercapai; dinding podium, sayap barat dan Abraj as-Safwah tidak tembus; simpanan lama di pintu hotel yang dulu muncul di pelataran.
- [x] Uji main otomatis `zamzam`, `ziarahmk`, `latihan`, `mw`, `interior`, `sai`, `jelajah`: `screen=complete`.
- [x] Tangkapan layar: depan, atas, setinggi mata, dari Mataf siang dan malam.
- [x] Laptop (Chrome, Intel UHD, 2026-12-24): FPS 59 sampai 181 pada 8 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] Manual: masuk dan keluar mal dan lobi hotel; berjalan menyusuri dinding podium tanpa tersangkut.
- [ ] HP Android sungguhan dan lebar layar 360 px.

### Abraj Al-Bait dibuat di Blender (2026-12-24)

- [x] `bun test` 840 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Uji jalan otomatis: pintu lobi hotel dan pintu mal tercapai; petak kaki podium, sayap barat dan gapura tidak tembus.
- [x] Uji main otomatis `zamzam`, `ziarahmk`, `latihan`, `mw`, `sai`, `interior`: `screen=complete`.
- [x] Tangkapan layar: depan, atas, setinggi mata, kepala jam, dari Mataf, dan malam.
- [x] Laptop (Chrome, Intel UHD, 2026-12-25): FPS 56 sampai 185 pada 8 sudut; rinciannya di `docs/CATATAN-PENGEMBANGAN.md`.
- [ ] HP Android sungguhan dan lebar layar 360 px.
- [ ] Dimainkan dengan tangan.

## Ringan di HP dan halaman spesifikasi

- [x] Browser tanpa WebGL 2 (ditiru): muncul penjelasan, bukan layar kosong.
- [x] HP pas-pasan (ditiru, RAM 2 GB): mulai dari Sangat ringan, pesan muncul dan bisa ditutup.
- [x] Kualitas turun otomatis dari Rendah ke Sangat ringan bila tersendat.
- [x] Menu, spesifikasi, dan pengaturan di lebar 360 px tidak meluber.
- [ ] FPS di HP Android kelas menengah (RAM 4 GB) lewat `?stats=1`: Mataf, luar tangga Marwah, depan hotel.
- [ ] FPS di iPhone; tombol "Bagikan lewat WhatsApp" di HP sungguhan.
- [ ] Bermain 15 menit di HP: panas dan pemakaian baterai.

## Busana karakter mengikuti gambar acuan

- [x] `bun test` 857 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Kopiah tidak pernah tampil saat berihram; sabuk hanya pada ihram pria dan bisa dilepas.
- [x] Sikap berdiri, jalan, lari kecil, bersedekap, rukuk, sujud, duduk: tidak ada kulit atau sabuk yang menembus kain.
- [x] Layar "Buat karakter" tidak meluber di 360 px dan 1280 px.
- [ ] FPS di HP Android sungguhan.

## Gerakan shalat dan sujud

- [x] `bun test` 871 lulus, 0 gagal; `tsc` bersih; build lulus.
- [x] Uji main otomatis `quba`, `qubabus`: `screen=complete step=8`.
- [x] Quba, pria dan wanita, samping, depan dan atas: siku ke belakang, telapak dan dahi di atas karpet, tidak ada kulit atau tali yang menembus kain.
- [x] Jeda saat sujud: sikapnya ditahan; "Lanjut" meneruskan dari detik yang sama.
- [x] 360 × 740: keterangan "ilustrasi" terbaca, tokohnya tidak tertutup, halaman tidak bisa digeser ke samping.
- [x] Laptop (Intel UHD, 1280 × 720, Sedang): saf Masjidil Haram saat sujud 76 FPS; shalat di Masjid Quba 70 FPS.
- [ ] Urutan dan sikap ditinjau pembimbing manasik.
- [ ] HP Android dan iPhone sungguhan.

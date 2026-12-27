# Riset interior Masjidil Haram (2026-12-26)

Diminta pemilik proyek sebelum interior dibangun lagi: "riset dulu sebelum membuat bagian interior nya, ini sangat penting".
Dokumen ini berisi yang diketahui, yang belum, dan selisihnya dengan permainan. Usulan nomor 1 sudah dibangun (2026-12-26, cabang `claude/dua-gaya-lantai-dasar`); yang lain belum.

Tanda: **kuat** = dua sumber yang tidak saling menyalin; **satu sumber**; **ukuran foto** = dihitung dari foto, galat ±10%; **perkiraan**.

## Sumber

| Kode | Sumber | Cara dibaca |
|---|---|---|
| G1 | Peta gate UmrahCore (data UmrahMap 2026-11-07), PDF dari pemilik proyek, umrahcore.com/id/haram-gates | dibaca seluruhnya: 147 pintu, 138 nomor dan Bab As-Salam. Dipakai untuk mencocokkan saja; isinya tidak disalin ke permainan |
| O1 | OpenStreetMap, © kontributor OpenStreetMap (ODbL), data 2026-12-26 | 145 pintu bernomor: `docs/peta/gerbang-osm.json`, gambarnya `docs/peta/gerbang.svg` |
| N1, N3, N4, S1, J1, A1 | lihat `docs/ARSITEKTUR-HARAM.md` | N4 dibaca ulang hari ini |
| R1 | Makkah News https://www.makkahnews.sa/5334641.html | halaman dibuka langsung |
| R2 | Shafaq https://shafaq-e.sa/320611.html dan Shahd Now https://shahdnow.sa/241006/ | halaman dibuka langsung; keduanya memuat keterangan lembaga pengelola yang sama |
| R3 | Al-Watan https://www.alwatan.com.sa/article/1143806 | halaman dibuka langsung |
| R4 | Shahd Now, tempat wudu https://shahdnow.sa/301847/ | halaman dibuka langsung |
| F2 | Foto `haram-00` (Swerveut) dan `haram-01` (Sajetpa), 2010, CC BY-SA 3.0 | bangunan perluasan pertama: `haram-00` memperlihatkan Mataf di ujung lorong |
| F3 | Foto `haram-03` dan `haram-05` (Md iet), 2011, CC BY-SA 4.0 | sayap Raja Fahd: alas tiang bulat berbukaan udara dan tiang persegi berkisi di puncak, persis yang ditulis N4 |

G1 dan O1 **bukan dua bukti terpisah**: selisih letaknya tetap ±4 m di hampir semua nomor dan tingkatnya sama, jadi kemungkinan besar satu berasal dari yang lain.
Situs resmi alharamain.gov.sa tidak bisa dihubungi dari sini. Denah resmi per lantai tidak ditemukan.

## Temuan 1: ada dua gaya bangunan

Kolom terakhir adalah keadaan **sebelum** kedua gaya dibangun. Yang masih berbeda sesudahnya: bentuk lampu gantung belum dibedakan.

| Hal | Perluasan pertama (cincin) [F2] | Sayap Raja Fahd [F3] | Permainan sebelumnya |
|---|---|---|---|
| Jarak tiang | **±4,7 m**, ukuran foto (skala: tinggi tiang 5 m [N1]) | **5 m, kuat**: kisi 5 m [A1], ukuran foto 4,97 | cincin **7,5** (perkiraan lama), sayap 5 |
| Tinggi tiang sampai atas kapital | 5 m [N1], satu sumber | **4,30, kuat** [N4][J1]; ukuran foto 4,35 | batang 5,0 di keduanya |
| Tiang bulat | krem, alas hitam polos | garis tengah 0,81 [N4]; marmer putih; alas segi delapan berbukaan segitiga dan pelat emas | mirip sayap, dipakai di keduanya |
| Tiang persegi | marmer kelabu tua, alas hitam | sisi 0,93 [N4]; marmer putih, kisi udara di puncak | kelabu di keduanya |
| Lengkung | lancip, bergaris emas, medali kecil | hampir setengah lingkaran, putih, ukiran halus | satu bentuk, dinding kelabu, medali besar |
| Badan di atas kapital | ceruk dengan tiang kecil berpilin, lalu konsol bergerigi | ceruk muqarnas dan konsol | ceruk tidak terlihat dari jauh |
| Plafon | petak dalam yang menyala | petak persegi batu buatan ukir | sama di keduanya |
| Lantai | krem dan kelabu berpola | marmer putih | krem dan kelabu di keduanya |
| Lampu | lampu gantung kuningan bertingkat; kipas | lampu gantung cincin putih berderet di sumbu lorong; kipas | kipas dan lampu ada, bentuknya belum dibedakan |

Cara mengukur foto: garis tengah atau tinggi tiang yang diketahui dipakai sebagai penggaris pada jarak yang sama.
`haram-05`: batang 89 dan 83 piksel = 0,81 m, simpangan samping 2,69 + 2,24 m, beda jarak ±0,6 m, hasilnya 4,97 m.
`haram-00`: tinggi 376 piksel = 5 m, jarak sumbu 355 piksel, hasilnya 4,7 m.
Foto berasal dari 2010 dan 2011; karpet, lampu, dan perabot bisa sudah berubah. Medali di lengkung berisi tulisan, jadi tetap dibiarkan kosong sesuai aturan kaligrafi.

## Temuan 2: pintu

Sebelum tahap pintu, permainan punya 13 pintu bernomor atau bernama yang ada di peta: 1, 3, 5, 14, 30, 35, 39, 40, 78, 79, 80, 100, dan As-Salam. Letaknya cocok dalam 1 sampai 3 m.
Peta `gerbang.svg` menghitung 11 dari 145 karena pintu 5 dan 100 tidak bertanda pintu bernomor di OpenStreetMap.

- **Sayap Raja Fahd: 31 nomor, 64 sampai 94.** Dulu hanya 78, 79, 80. Sekarang semuanya ada.
- **Pintu ke basemen: 75, 76, 77 dan 81, 82, 83, kuat** [O1 `level=-1`][R1]. R1 menyebut lingkaran tahfiz untuk pelajar laki-laki di basemen, masuk lewat keenam pintu ini.
- **Pintu landai: 68, 74, 79, 84, 89, 90, 93, 94** [R2]. Persis sama dengan daftar kursi roda di G1 untuk sayap ini.
- Tangga dan eskalator bernomor di sayap: 65 dan 66 (Shubaikah), 74, 84, 91 dan 92 [R3].
- Perluasan Raja Abdullah: 100 sampai 179; permainan baru punya 100.

## Temuan 3: basemen sayap Raja Fahd

| Hal | Diketahui | Status |
|---|---|---|
| Luas dan tinggi | 18.000 m² [S1]; tinggi 4,30 [S1][N3], 4 [J1] | satu keluarga sumber |
| Pintu | (−233; 96), (−231; 98), (−230; 100) dan (−189; 163), (−188; 165), (−187; 167) | kuat |
| Tangga luar dari pelataran | (−241,4; 104,4) turun ke (−232,8; 99,1), dan (−197,3; 171,2) turun ke (−189,2; 166,2) | satu sumber [O1] |
| Isi | lingkaran tahfiz [R1]; titik air minum [O1]; saluran udara di bawah plafonnya [N4] | satu sumber masing-masing |
| Letak tiang, dinding dalam, tangga dari dalam | tidak ditemukan | kisi 5 m dari lantai di atasnya masuk akal, tetapi **perkiraan** |
| Tersambung ke lantai Mataf (−1) atau tidak | tidak ditemukan | jangan dibuat tersambung tanpa bukti |

Yang dibangun di permainan (`src/game/config/basemenFahd.ts`):

| Hal | Di permainan | Dasar |
|---|---|---|
| Letak pintu | paling jauh 1,1 m dari titik peta | peta; titiknya jatuh ±0,8 m di dalam dinding permainan |
| Tangga luar | u = ±40 m dari sumbu gerbang, turun 4,9 m sepanjang 10,2 m (utara) dan 9,5 m (selatan) | garis peta; lebar 6,6 m **perkiraan** (selebar tiga pintu) |
| Luas | 18.011 m² | sumber; bentuknya garis luar sayap yang dipotong di sisi dalam, **perkiraan** |
| Tiang | 625, menerus dari tiang lantai dasar | **perkiraan**; sumber menulis 492 per lantai untuk dua lantai di atasnya |
| Ukuran pintu | lebar 1,9 m, tinggi 3,0 m, berjarak 2,4 m | jaraknya dari peta, ukurannya **perkiraan** |
| Lingkaran tahfiz | 12 lingkaran karpet dengan rehal kosong | keberadaannya dari sumber; jumlah dan letak **perkiraan** |
| Air minum | satu kereta wadah Zamzam di dekat Pintu 83 | keberadaannya dari peta; letak **perkiraan** |
| Sambungan ke Mataf | tidak ada, terpisah dinding dan tanah | sengaja, sampai ada bukti |

## Temuan 4: tempat salat wanita dan layanan

- **Ruang salat wanita untuk lansia dan difabel** [R2]: pintu 88 lantai dasar, pintu 65 lantai satu (Shubaikah), dan musala 15 yang menghadap Mataf. Musala 74 di lantai satu untuk halaqah pelajar perempuan [R1].
- **Ruang salat pria untuk lansia dan difabel** [R2]: lantai satu di depan pintu 91, lantai satu di depan jembatan Shubaikah, dan lantai dasar pintu 68.
- **Kereta listrik** diambil di pintu 5, 16, 25, 66 [R2].
- **Tempat wudu** sayap Raja Fahd dan Mas'a ada di **atap** [R4], satu sumber.
- Permainan menaruh saf pria di depan dan saf wanita di belakang di tiap zona, dan sudah menandainya sebagai penempatan simulasi. Kenyataannya ruang tersendiri di tempat tertentu.

Yang dibangun di permainan (`src/game/config/layananHaram.ts`):

| Hal | Di permainan | Dasar |
|---|---|---|
| Ruang salat wanita | 15 × 10 m di balik sekat kisi, dekat Pintu 88 (lantai dasar) dan Pintu 65 (lantai atas) | pintu dan lantainya dari sumber [R2]; letak persis, ukuran, sekat **perkiraan** |
| Isinya | karpet, rak mushaf, kereta Zamzam, 4 kursi salat | sumber menyebut semuanya [R2] kecuali karpet; jumlah dan letak **perkiraan** |
| Kereta listrik | 5 titik di dekat pintu 5 (dua titik), 16, 25, 66; masing-masing 3 kereta | pintunya dari sumber [R2]; letak dan jumlah **perkiraan** |
| Tempat wudu atap | satu untuk pria, satu untuk wanita, 12,5 × 10 m, 12 keran | keberadaannya di atap sayap dari sumber [R4]; pembagian, letak dan ukuran **perkiraan** |

Belum dibuat: musala 15 (letak persisnya tidak ditemukan), musala 74, ruang salat pria lansia dan difabel di 91, Shubaikah dan 68, tempat wudu di atap Mas'a (atap itu belum bisa dimasuki), mushaf Braille, pena baca, perlengkapan tayamum, tongkat putih, dan juru bahasa isyarat.

## Usulan urutan

1. **Tiang, lengkung, lantai dan plafon dua gaya di lantai dasar** (sudah dibangun). Paling terlihat, sumbernya paling lengkap, dan sesuai urutan yang diminta pemilik.
   Risiko: jarak 5 m menaikkan tiang cincin dari 761 menjadi sekitar 1.700, sementara batas 300.000 segitiga per layar hampir terpakai (295.000 di lantai atas). Detail jauh harus dibuat lebih ringan dulu.
2. **Pintu sayap Raja Fahd** (sudah dibangun: 22 pintu di lantai dasar; enam pintu basemen di langkah 3).
   Tangga bernomor 74 dan 84 [R3] belum dibuat: peta tidak memuat tangga di sana, hanya titik pintunya.
3. **Basemen sayap** dengan enam pintu dan dua tangga luarnya (sudah dibangun; tata dalam ditandai perkiraan).
4. **Ruang salat wanita di 88 dan 65**, tempat kereta listrik, tempat wudu di atap (sudah dibangun; letak persis dan susunannya perkiraan).
5. **Mezanin dan pintu Mas'a** (sudah dibangun 2026-12-27: enam pintu timur dan mezanin Pintu 15; rinciannya di `docs/ARSITEKTUR-HARAM.md`), lalu interior Perluasan Raja Abdullah.

## Yang masih perlu dari pemilik proyek

- Foto atau video pribadi dari dalam: lantai dasar bangunan lama, basemen lewat pintu 75 sampai 83, dan ruang salat wanita (dari pintu saja, tanpa wajah jamaah).
- Tahun keadaan yang ditiru. Foto berlisensi bebas yang ada kebanyakan dari 2010 sampai 2023.

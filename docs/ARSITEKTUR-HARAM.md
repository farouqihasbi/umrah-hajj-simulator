# Dasar rancangan: Masjidil Haram dan kawasan sekitarnya menurut arsitektur aslinya

Dokumen ini adalah dasar terukur untuk membangun ulang Masjidil Haram di simulator. Isinya: apa yang diketahui dari sumber, apa yang
sekarang ada di permainan, dan apa yang harus diubah. Angka tanpa sumber terukur tetap ditulis "perkiraan" dan tidak dinaikkan statusnya.
Satuan meter. Titik asal permainan = pusat tapak Ka'bah di peta; +X timur, +Z selatan.

Denah perbandingan tata tiang: `referensi/denah/haram-tata-tiang.png`.

## Sumber

| Kode | Sumber | Cara dibaca |
|---|---|---|
| S1 | Saudipedia, "The Second Saudi Expansion of the Grand Mosque" https://saudipedia.com/en/the-second-saudi-expansion-of-the-grand-mosque | halaman dibuka langsung 2026-12-24 |
| S2 | Saudipedia, "Grand Mosque" https://saudipedia.com/en/grand-mosque | halaman dibuka langsung 2026-12-24 |
| S3 | Saudipedia, "What Is the Height of the Minarets at the Grand Mosque?" https://saudipedia.com/en/what-is-the-height-of-the-minarets-at-the-grand-mosque | halaman dibuka langsung 2026-12-24 |
| A1 | Archnet, "Masjid al-Haram" https://www.archnet.org/sites/3792 | **kutipan hasil pencarian** 2026-12-24; situsnya menolak unduhan otomatis (429), jadi kalimat aslinya belum dicocokkan |
| P1 | OpenStreetMap (© kontributor OpenStreetMap, ODbL) lewat Overture Maps rilis 2026-12-16.0 | diunduh 2026-12-24: 2.327 bangunan dan 916 bagian bangunan dalam ±1 km dari Ka'bah |
| C1 | CTBUH (skyscrapercenter.com), menara Abraj Al-Bait | kutipan hasil pencarian 2026-12-24 |
| S4 | Kantor Berita Saudi (SPA), "توسعة وعمارة الحرم المكي الشريف معلما إسلاميا شامخا" https://www.spa.gov.sa/819824 | halaman dibuka langsung 2026-12-24 (situs diizinkan pemilik proyek hari itu) |
| S5 | Kantor Berita Saudi (SPA), dua halaman lanjutan https://www.spa.gov.sa/819823 dan https://www.spa.gov.sa/819825 | halaman dibuka langsung 2026-12-24. Ketentuan situsnya melarang menyalin isinya selain untuk pemakaian pribadi; yang diambil hanya fakta dan angka |
| J1 | Harian Al-Jazirah, 23-09-2001 https://www.al-jazirah.com/2001/20010923/ym60.htm dan 25-09-2008 https://www.al-jazirah.com/2008/20080925/ym1.htm (perluasan Raja Fahd) | halaman dibuka langsung 2026-12-24 |
| W1 | Wikipedia bahasa Arab, "توسعة المسجد الحرام" https://ar.wikipedia.org/wiki/توسعة_المسجد_الحرام (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| M1 | Makkawi, tahap-tahap perluasan Saudi pertama https://makkawi.azurewebsites.net | halaman dibuka langsung 2026-12-24 |
| K1 | kingsaud.org (luas setelah perluasan Raja Saud) https://kingsaud.org | halaman dibuka langsung 2026-12-24 |
| F1 | Foto Wikimedia Commons "Great Mosque of Mecca1.jpg" (pembuat di data berkasnya: Yasser Bakhsh; pandangan dari Menara Jam, sekitar 2019) https://commons.wikimedia.org/wiki/File:Great_Mosque_of_Mecca1.jpg | gambar 3.840 px dibuka 2026-12-24 untuk **menghitung lengkung saja**; tidak disalin ke permainan. Lisensinya belum dicocokkan di halaman berkasnya (Commons membatasi permintaan, kode 429) |

## Yang diketahui tentang bangunannya

- **Urutan bangunan.** Riwaq lama mengelilingi Ka'bah; di luarnya riwaq Saudi (perluasan Saudi pertama, 1955 sampai 1976: tahap pertama Mas'a dua lantai, tahap ketiga menara, tahap keempat pemugaran bagian lama dan tiga gerbang utama). Raja Fahd menambah sayap di barat (batu pertama 1988) di kawasan Pasar Kecil, antara Gerbang Raja Abdulaziz dan Gerbang Umrah [S1][S2].
- **Sayap Raja Fahd**: lantai dasar, lantai atas, dan basemen. Basemen 18.000 m², tinggi **4,30**. Lantai dasar 20.000 m², tinggi **9,80**. Dibagi lima belas unit struktur; semua beratap kecuali ruang di bawah tiga kubah. Gerbang Raja Fahd dan delapan belas pintu masuk lain; dua kompleks berisi 56 eskalator; dua menara; tiga kubah berlapis keramik; **1.453 tiang** berlapis marmer, 1.120 di antaranya beralas dengan lubang pendingin udara [S1].
- **Modul**: ruang salat sayap ini disusun pada **kisi lima meter**; tiga modul di sumbu Gerbang Raja Fahd ke Ka'bah ditutup kubah di atas squinch muqarnas, tamburnya berjendela lengkung 32 buah; dua lantai; lengkung beton bertulang berlapis marmer ukir dan batu buatan [A1].
- **Garis luar sayap di peta**: 21.383 m² (S1 menyebut 20.000), kotak pembungkus 229 × 126, sumbu panjang **55,8°** dari arah timur; sumbu pendeknya 146,6°, hampir berimpit dengan garis Gerbang Raja Fahd ke Ka'bah (147,9°) [P1].
- **Uji silang modul**: kisi 5 m searah sumbu itu memuat 782 titik di dalam garis luar sayap. Dua lantai menjadi ±1.560, dikurangi ruang kubah dan aula gerbang mendekati 1.453 tiang resmi (1.453 : 2 = 726 per lantai). Modul 5 m dan arah sayap jadi saling menguatkan.
- **Ka'bah** (ukuran Pusat Penelitian Haji Universitas Umm al-Qura): sisi berpintu, Rukun Hajar Aswad ke Rukun Syami **11,68**; Rukun Yamani ke Rukun Barat **12,04**; Hajar Aswad ke Rukun Yamani **10,18**; Rukun Syami ke Rukun Barat **9,90**. Pintu 3,18 × 1,71, tebal 0,5, ambangnya 2,22 di atas tanah [S2].
- **Mas'a**: bangunan dua lantai sepanjang **394**, lebar 20, tinggi **11,75**, enam belas pintu (sebelas di timur, lima di barat setelah Bab as-Salam) [S2]. Angka lebar 20 adalah bangunan tahap pertama; setelah diperlebar sumber lain menyebut 40 (lihat `docs/UKURAN.md` [18]). Di peta tapaknya 22.560 m², tiga lantai, tinggi 30 [P1].
- **Menara**: tiga belas sekarang, sembilan belas bila enam yang sedang dibangun selesai; tinggi 89 [S3]. Halaman S1 menulis dua menara sayap Raja Fahd masing-masing 96. Dua halaman dari sumber yang sama ini saling berbeda.
- **Tinggi bangunan utama** 21 dan dua lantai [P1]: cocok dengan lantai dasar 9,80 ditambah satu lantai atas dan pagar atap.
- **Cincin perluasan Saudi pertama di peta** [P1]: bagian bangunan dua lantai setinggi 21 seluas 68.445 m² (termasuk sayap Raja Fahd 21.359 m²), berlubang 24.954 m² di tengah (Mataf dan riwaq lama; bagian riwaq lama 7.384 m², tinggi 9,5). Tepi dalamnya bersisi empat belas. Sisi-sisinya mengikuti **dua sistem siku yang saling berputar 45°** (56,7° dan 146,7°; 11,7° dan 101,5° dari timur), disambung pemotong sudut 22,5°; sisi timur sejajar Mas'a (83,2°). Panjang tiap sisi **kelipatan ±15,1 m**: 1, 2, 3, 5 dan 6 modul (15,2 sampai 90,7 m), seluruhnya 38 modul. Dinding luar sejajar sisi-sisi itu; tebal cincin dari fasad dalam ke dinding luar ±81,5 (barat laut), 72 (utara), 71,5 (selatan), 71,3 (barat), 61,6 (tenggara).
- **Fasad cincin yang menghadap Mataf** [F1]: di lantai atas **satu lengkung besar per modul ±15 m** (terhitung lima di sisi barat laut, satu di tiap pemotong sudut, tiga di utara, dua di timur laut; cocok dengan jumlah modul dari peta). Riwaq lama di depannya berkelompok tiga lengkung kecil per modul (petak ±5 m) dengan kubah-kubah kecil.
- **Tahap perluasan Saudi pertama** [M1][S5]: 1375 sampai 1381 H Mas'a dua lantai (panjang dalam 394,5, lebar 20, tinggi lantai 12 dan 9); 1381 sampai 1389 H bangunan dan Mataf; 1389 sampai 1392 H; 1393 sampai 1396 H pemugaran bangunan lama dan tiga gerbang utama. Tiga tingkat: basemen, lantai dasar, lantai atas; luas atapnya 61.000 m² [S5]; 64 pintu, tujuh menara 89 m [S2]; luas seluruhnya 193.000 m² setelah perluasan Raja Saud [K1].
- **Rincian perluasan Raja Fahd** [J1][W1]: 492 tiang per lantai; tiang bulat garis tengah 0,81, tiang persegi sisi 0,93; tinggi tiang 4,70 (lantai atas) dan 4,30 (lantai dasar); alas persegi 1,02 × 1,02 × 0,54, alas tiang bulat segi enam lebar 0,97 tinggi 0,54; tinggi dalam basemen 4, lantai dasar dan lantai atas masing-masing 10; tiga kubah 15 × 15, tinggi ±13; fasad luar 20,96; dua bangunan eskalator masing-masing 375 m² berisi dua kelompok eskalator (15.000 orang per jam per kelompok), **ditambah dua kelompok eskalator di dalam bangunan, di kedua sisi pintu utama (Gerbang Raja Fahd)**; pondasi dirancang untuk lantai ketiga.
- **Perbedaan antarsumber** yang dicatat apa adanya: jumlah tiang sayap Raja Fahd 1.453 [S1] dan 492 per lantai [J1][W1] (permainan: 714 dan 706 pada kisi 5 m [A1]); tinggi lantai dasar 9,80 [S1] dan 10 [J1]; tinggi lantai Mas'a 11,75 [S2] dan 12 serta 9 [M1]. Jarak antartiang di dalam cincin perluasan pertama **tidak disebut sumber tertulis mana pun yang terbaca**.

## Perbandingan dengan permainan sekarang

| Bagian | Aslinya | Di permainan | Tindakan |
|---|---|---|---|
| Tata tiang sayap Raja Fahd | kisi 5 m, searah sayap (55,8°) [A1][P1] | **sudah diubah**: lantai dasar 714 tiang (langkah 1a), lantai atas 706 tiang di kisi yang sama (langkah 1b); jumlahnya 1.420, sumber menyebut 1.453 | selesai; geseran kisi tetap perkiraan |
| Tinggi lantai dasar | 9,80 [S1]; bangunan lama 10,5 [N1] | **diubah lagi 2026-12-26**: lantai atas dan teras di 10,5; plafon lantai dasar 9,90 (pelat 0,6) | selesai; tebal pelat perkiraan |
| Basemen sayap Raja Fahd | ada, 18.000 m², tinggi 4,30 [S1] | ada, 18.011 m², tinggi 4,30, enam pintu dan dua tangga luar | sesuai; bentuk ruang dan tata dalamnya **perkiraan** |
| Kubah sayap Raja Fahd | tiga, berderet sejajar fasad, yang tengah di sumbu gerbang; garis tengah ±15 (tiga modul), berjarak ±20; alas 21, puncak 33 [P1]; tambur 32 jendela, di atas squinch muqarnas [A1] | letak dan garis tengah mengikuti peta (langkah 1a); **sisi dalam sudah dibangun (langkah 1b)**: petak 15 × 15 bebas tiang, tambur 32 jendela lengkung, puncak 10 m di atas plafon | squinch muqarnas belum (peralihan persegi ke lingkaran masih ceruk polos); tinggi tambur dan bentuk cangkang perkiraan |
| Eskalator | Perluasan Raja Fahd: "satu bangunan eskalator di utara dan satu lagi di sisi selatan, serta dua eskalator di dalam", sehingga seluruh masjid waktu itu punya sembilan eskalator [S4]; sekarang 56 unit [S1]. Blok selatan "tangga listrik" 307 m², 25 m, tiga lantai, pusat (−85, 182); blok utara tampak sebagai tonjolan garis luar sayap [P1] | dua bangunan eskalator di letak peta, masing-masing empat lajur ke lantai atas; sepasang eskalator dalam di sisi barat (penempatan simulasi) | **sesuai letak dan tapak** sejak langkah 1c; susunan di dalam blok perkiraan, letak dua eskalator dalam belum bersumber |
| Tata tiang cincin perluasan Saudi pertama | sisi cincin berarah dua sistem siku berputar 45°, modul fasad ±15,1 m [P1][F1]; jarak tiang di dalam belum bersumber | **sudah diubah (langkah 2)**: 1.649 tiang dalam deret sejajar tiap sisi cincin, tiap sepertiga modul (±5 m; sebelum 2026-12-26 setengah modul), bertemu di tiang sudut pada garis bagi; lantai atas 164 tiang di garis modul dan 38 lengkung besar selebar satu modul | arah dan modul fasad dari sumber; jarak tiang di dalam dari ukuran foto (±4,7 m), tetap "perkiraan" sampai ada denah |
| Ukuran lengkung, kapital, garis tengah tiang, pola lantai | belum ada sumber terukur | perkiraan dari foto | tetap "perkiraan" |
| Dinding Ka'bah | 11,68; 12,04; 10,18; 9,90 [S2] | **sudah diubah (langkah 4)**: segi empat dengan empat sisi itu; model, tabrakan dan peta kecil mengikutinya | selesai; sudut-sudutnya perkiraan (paling mendekati siku) |
| Pintu Ka'bah | 3,18 × 1,71; ambang 2,22 [S2] | **sudah diubah (langkah 4)**: 3,18 × 1,71; ambang 2,22 | selesai; jarak pintu ke sudut Hajar Aswad (2,0) perkiraan |
| Tinggi ruang Mas'a | 11,75 [S2] | **sudah diubah (langkah 3)**: 11,75 dari lantai sampai plafon | selesai; tinggi balok, kepala tiang dan pita dinding perkiraan |
| Lantai Mas'a | dua lantai bangunan awal (lantai pertama tinggi 8,5 [S2]), sekarang lebih [S2][P1] | satu lantai | belum; dicatat sebagai kekurangan |
| Tinggi menara | 89 [S3]; 96 untuk dua menara Raja Fahd [S1] | 89 (sembilan) dan 137,5 (empat, tag peta) | dibiarkan; perbedaan sumber dicatat |
| Podium Abraj Al-Bait | tapak 41.904 m², bagian podium 80 [P1]; sumber lain 115 [kutipan pencarian] | **sudah diubah (langkah 5)**: tapak asli, badan utama 80, blok muka 50, 55 dan 67, sayap barat 30 | selesai; selisih 80 dan 115 belum terjawab; lengkung di kakinya perkiraan |
| Menara Abraj | tapak asli tidak persegi, contoh Zamzam 112 × 41, Hajar 86 × 55; tinggi 232, 232,4, 279; mulai dari 80 (Maqam dan Qibla 51) [P1]; tinggi cocok dengan [C1] | **sudah diubah (langkah 5)**: enam menara dengan tapak dan tinggi itu | selesai; pola jendela dan warna batu perkiraan |
| Menara Jam | badan sampai 356, bertingkat sampai 469, puncak 601 [P1][C1] | **sudah diubah (langkah 5)**: tingkat 356, 372, 389, 403, 416,5, 426, blok jam 426 sampai 469, menara sudut berkubah, puncak 601 | selesai; garis tengah muka jam 40 dan 36 perkiraan dari lebar bidangnya; bidang tulisan dikosongkan |
| Hotel sekitar | Abraj as-Safwah 160 (95 × 52); Dar at-Tauhid 70, 20 lantai (86 × 45); Menara al-Jawar 115; Makkah Millennium 95; Jabal Omar 100, 20 lantai per menara; Istana Safa 50 [P1] | **sudah dibangun (langkah 5)**: 169 bangunan dalam 700 m dari tapak peta; 38 di antaranya tingginya tertulis di peta | selesai sebagai bentuk luar; tinggi 131 bangunan lain perkiraan; belum ada pintu, papan nama atau ruang dalam |

## Langkah 1a: yang dibangun dan dasarnya (2026-12-24)

| Bagian | Angka | Dasar |
|---|---|---|
| Garis luar sayap | 38 titik, 21.385 m²; bagian di dalam bangunan permainan 20.566 m² | [P1], disederhanakan ±1,2; [S1] menyebut lantai dasar 20.000 m² |
| Arah sayap | sumbu panjang 55,84° dari timur; sumbu pendek menuju Ka'bah | kotak pembungkus garis luar [P1] |
| Titik asal kisi | tengah dua menara Gerbang Raja Fahd, (−218,2; 137,4) | letak menara [P1]; gerbang (node peta) 0,5 dari sumbu ini |
| Jarak tiang | 5,0 ke dua arah | [A1] |
| Geseran kisi | tiang di a = ±2,5; ±7,5; … dan b = 78,7 + k·5 | dipilih supaya tiga kubah di peta jatuh di tengah petak tiga kali tiga modul; **perkiraan** (belum ada denah) |
| Jumlah tiang lantai dasar | 714 | hasil kisi; [S1] menyebut 1.453 tiang untuk dua lantai (726 per lantai) |
| Lorong tengah | bebas tiang selebar 15 (tiga modul), dari gerbang sampai batas dalam sayap | **perkiraan**: lebar aslinya belum bersumber |
| Tiga kubah | pusat a = −20, 0, +20; b = 86,2; jari-jari 7,3 | [P1]: tiga bagian atap berbentuk kubah, luas 158 sampai 174 m², alas 21, puncak 33 |
| Tiang di bawah kubah (lantai dasar) | tetap teratur | belum ada sumber tentang ruang bebas tiang di lantai dasar; kubahnya di atas lantai atas |
| Lengkungan dan plafon bentang 5 m | lihat `docs/UKURAN.md` | bentangnya dari [A1]; ukuran lain **perkiraan** |

Catatan tentang kubah: di catatan awal tertulis "tiga modul di sumbu gerbang ke Ka'bah ditutup kubah". Peta menunjukkan tiga kubah berderet
sejajar fasad, bukan berderet ke arah Ka'bah, dan garis tengah tiap kubah ±15 m, yaitu tiga modul. Letak di permainan mengikuti peta.

## Langkah 1b: yang dibangun dan dasarnya (2026-12-24)

Tinggi di bagian ini sudah diganti pada 2026-12-26 (9,80 menjadi 10,5): lihat "Lantai dasar" di akhir berkas.

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Tinggi lantai atas dan teras serambi | 9,80 | [S1]: tinggi lantai dasar sayap Raja Fahd 9,80. Tag peta untuk serambi 9,5; di permainan kedua lantai satu ketinggian |
| Plafon lantai dasar | 9,20 | 9,80 dikurangi pelat 0,6; tebal pelat **perkiraan** |
| Tinggi ruang lantai atas | 11,15 (lantai 9,80 sampai plafon 20,95) | atap 21 dari [P1] |
| Tiang lantai atas sayap | 706, menerus dari tiang lantai dasar | kisi 5 m [A1]; delapan tiang di dalam dua petak kubah samping ditiadakan (petak kubah tengah sudah bebas tiang karena lorong gerbang) |
| Lengkungan lantai atas (`riwaq5a`) | bentang 5,0; awal 6,2; puncak 8,6 | bentang dari kisi; tinggi-tingginya **perkiraan** |
| Petak kubah | 15 × 15 (tiga modul), terbuka ke atas, bertiang dan berlengkung di tepinya | garis tengah kubah ±15 di [P1]; "tiga modul ditutup kubah" di [A1] |
| Sisi dalam kubah | tambur jari-jari 7,1 dan tinggi 3,0 dengan 32 jendela lengkung; ceruk peralihan 0,6; puncak 10,0 di atas plafon (30,95) | 32 jendela dari [A1]; puncak di bawah puncak kubah atap 33 [P1]; ukuran lain **perkiraan** |

Yang belum mengikuti sumber: squinch muqarnas di sudut petak kubah [A1] masih berupa ceruk polos; lampu gantung di bawah kubah belum ada;
karpet lantai atas sayap masih berpola searah mata angin.

## Langkah 1c: yang dibangun dan dasarnya (2026-12-24)

Kalimat sumbernya [S4]: "وتم في هذه التوسعة إنشاء مبنى للسلالم الكهربائية في الشمال وأخر في الجهة الجنوبية وسلمان داخليان، وبذلك أصبح مجموع
السلالم الكهربائية في المسجد الحرام تسعة سلالم هذا عدا السلالم الثابتة" (dalam perluasan ini dibangun satu bangunan eskalator di utara dan satu lagi
di sisi selatan, serta dua eskalator di dalam; dengan itu seluruh eskalator Masjidil Haram menjadi sembilan, di luar tangga tetap).
Sumber yang sama menyebut bangunan perluasan ini "serasi sepenuhnya dalam bentuk umumnya dengan bangunan perluasan pertama".

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Jumlah dan letak | dua bangunan, di luar dinding ujung selatan dan ujung utara sayap | [S4]; tapaknya [P1] |
| Tapak blok selatan | 13,3 × 24,6 (327 m²), pusat (−84,7; 182,7) | [P1]: bagian bangunan "سلالم كهربائية" 307 m² dengan sudut terpotong, pusat (−85,4; 181,6); di permainan kotak pembungkusnya |
| Tapak blok utara | 12,25 × 24,3, pusat (−205,5; 0,0) | [P1]: tonjolan garis luar sayap di ujung utara; dua sudutnya cocok dalam 0,2 m, dua sudut lain di peta terpotong (selisih sampai 2,6 m) |
| Tinggi | 25 (empat meter di atas atap 21) | [P1]: blok selatan tinggi 25, tiga lantai; blok utara disamakan (**perkiraan**). Di permainan hanya dua lantai bangunan ini yang bisa didatangi; atap masjid didatangi lewat Gerbang Raja Fahd |
| Jarak dari dinding sayap dan jembatan | selatan 7,3; utara 5,8; jembatan lantai atas selebar 4,0 (bersih) | [P1]: leher selebar ±6,5 di antara dinding sayap dan blok |
| Sumbu jembatan dan pintu | sumbu deret tiga kubah (`b` = 86,2), tepat di tengah antara dua deret tiang lantai atas | leher di [P1] berada 2,3 m dari sumbu itu; dibulatkan ke sumbu supaya pintu jatuh di tengah petak. **Pembulatan** |
| Fasad | modul fasad bangunan utama, dua tingkat sampai 21, lalu dinding polos sampai 25 | "serasi sepenuhnya" [S4]; rincian fasad blok **perkiraan** |
| Isi blok | empat lajur eskalator lurus (dua naik, dua turun), miring 30°, panjang datar 16,97; bordes 4,6; galeri 4,3 ke jembatan; inti tertutup di sisi dalam | **perkiraan**: sumber tidak menyebut jumlah lajur per bangunan atau susunannya. 30° adalah kemiringan baku eskalator |
| Dua eskalator dalam | waktu langkah 1c belum dibangun di sayap; sejak tahap "Lift dan eskalator" berdiri di kedua sisi Gerbang Raja Fahd (lihat bagian itu) | [S4] menyebut keberadaannya; [W1] menyebut letaknya |

Akibat rancangan: kedua bangunan eskalator, kedua pintu jembatan dan tiga kubah sekarang berada pada satu sumbu melintang di lantai atas sayap.

## Langkah 2: yang dibangun dan dasarnya (2026-12-24)

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Arah deret tiang | sejajar sisi cincin tempat tiang itu berada; wilayah tiap sisi dibatasi garis bagi sudut dengan sisi tetangganya | arah empat belas sisi dari [P1]. Garis cincin di permainan (`RING_OUTER`) sudah mengikuti peta: arah sisinya 101,5; 123,9; 146,6; 169,4; 11,7; 57,4; 83,2; 105,5; 147,1; 167,1; 12,0; 33,4; 56,7; 78,1 derajat |
| Modul fasad | 15,1 m; tiap sisi dibagi rata menjadi 3, 1, 5, 1, 3, 2, 6, 3, 3, 1, 3, 1, 5, 1 modul (38 seluruhnya), lebar modul per sisi 14,8 sampai 15,8 | panjang sisi di [P1] kelipatan ±15,1; satu lengkung besar per modul terhitung di [F1] |
| Jarak tiang sepanjang deret | sepertiga modul: 4,93 sampai 5,26 | **ukuran foto** haram-00: ±4,7 m, galat ±10% (`docs/RISET-INTERIOR-HARAM.md`); sepertiga modul supaya tiap kaki lengkung besar fasad tetap bertumpu pada tiang |
| Jarak antarderet | 5,03 (sepertiga modul), dari sisi Mataf sampai dinding luar | **perkiraan**, disamakan dengan jarak sepanjang deret |
| Tiang sudut | satu per deret, tepat di garis bagi dua sisi, sama jauh dari kedua garis sisi (175 tiang) | akibat geometri: deret dua sisi yang bertetangga bertemu di garis bagi |
| Jumlah tiang lantai dasar bangunan lama | 1.649 (sebelumnya 761 pada setengah modul) | hasil aturan di atas. Kutipan pencarian yang belum dibuka menyebut "530 tiang per lantai" untuk perluasan Raja Saud dan "±1.500 tiang" riwaq Saudi; belum bisa dipakai menguji |
| Lengkungan dan plafon | modul bergaya sendiri berbentang 5,03 (`ih_riwaq`, `ih_plafon`) diregangkan ke jarak tiang: 2.171 lengkungan dan 713 balok datar; 948 plafon berpanel hanya di petak persegi | bentuk dari foto; selang-seling lengkungan dan balok **perkiraan** |
| Lengkung besar lantai atas | 38 buah, satu per modul; bentang antar-as 15,1; kaki 1,05; awal lengkung 3,6 dan puncak 9,6 di atas lantai atas; hampir setengah lingkaran | jumlah dan letak dari [P1][F1]; tinggi awal dan puncak **perkiraan** dari foto |
| Tiang lantai atas bangunan lama | 164, menerus dari tiang lantai dasar, hanya di garis modul (tiap ±15 m ke dua arah) | **perkiraan**: lantai atas diasumsikan berbentang tiga kali lantai dasar |
| Yang dikosongkan dari tiang | lorong gerbang (5 m dari sumbu), tepi Mataf 4,5 m, 3,5 m dari dinding luar, kaki tangga dan eskalator, dua lajur jalan simulasi (lajur ke ramp di barat laut, lajur lantai atas di barat) | **penataan simulasi** supaya jalur orang dan kursi roda tetap lewat |

Temuan yang belum dibangun: dua kelompok eskalator dalam ternyata disebut berada **di kedua sisi pintu utama Gerbang Raja Fahd** [W1]; di permainan
sepasang eskalator dalam waktu itu masih di sisi barat cincin lama (dipindah di tahap "Lift dan eskalator", lihat bagiannya). Ukuran tiang sayap Raja Fahd dari [J1] (bulat 0,81; persegi 0,93) juga belum diterapkan.

## Langkah 3: yang dibangun dan dasarnya (2026-12-24)

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Tinggi ruang Mas'a lantai dasar | 11,75 dari lantai sampai bidang plafon (sebelumnya 9,6) | [S2], halaman dibuka lagi 2026-12-24: "The height of the Masa'a is 11.75 m". [M1] menulis 12 untuk lantai dasar dan 9 untuk lantai atas; [S2] menulis lantai pertama 8,5. Angka [S2] dipakai karena paling rinci |
| Balok plafon | turun 0,6 dari bidang plafon, sisi bawah 11,15; satu balok tiap 8 m | **perkiraan**; sumber hanya memberi tinggi ruang |
| Tiang tepi | badan sampai 9,75, kepala tiang 9,75 sampai 11,15; jarak 8 m, penampang tidak diubah | tinggi mengikuti ruang; bentuk dan jarak tetap **perkiraan** |
| Dinding dalam | panel marmer seperti sebelumnya sampai 9,6; di atasnya jalur polos sampai plafon; pita emas 10,45 sampai 10,90, setinggi kepala tiang | **perkiraan** dari foto |
| Ambang di sisi barat | bidang putih berpita emas dari plafon ruang masjid (9,90) sampai plafon Mas'a (11,75), sepanjang sisi yang terbuka ke ruang masjid | akibat dua angka sumber: lantai dasar masjid 10,5 [N1], ruang Mas'a 11,75 [S2]. Bentuk ambangnya **perkiraan** |
| Lampu hijau dan papan lajur | lampu hijau 0,85 di bawah plafon (10,90); papan lajur tetap 7,4 dari lantai, sekarang bergantung pada dua batang | **penataan simulasi**, supaya papan tetap terbaca dari lantai |
| Yang tidak diubah | panjang 393 (sumber 394), lebar 40, kemiringan 6,6°, lajur, jalur kursi roda, bukit Safa dan Marwah, gerbang, tabrakan | sudah mengikuti peta sejak tahap sebelumnya (`docs/UKURAN.md`, "Tahap 3: Mas'a") |

Yang belum (catatan saat langkah 3; lantai satu sudah dibangun kemudian, lihat "Mas'a lantai satu"): lantai atas Mas'a (8,5 [S2]) dan lantai di atasnya; sebelas pintu timur dan lima pintu barat [S2] (di permainan baru dua gerbang timur dan satu celah barat);
tanjakan ke bukit Safa dan Marwah; balkon bundar dan persegi di ujung lantai atas [S2]. Tinggi lantai atas masjid (10,5) dan lantai atas Mas'a (di atas 11,75) memang berbeda,
jadi sambungan kedua lantai atas itu perlu jembatan atau tangga yang belum bersumber.

## Langkah 4: yang dibangun dan dasarnya (2026-12-24)

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Panjang keempat dinding | dinding pintu 11,68; dinding Hijir 9,90; barat daya 12,04; tenggara 10,18 (selisih dengan sumber di bawah 2 mm) | [S2]: ukuran Pusat Penelitian Haji Universitas Umm al-Qura. Sebelumnya persegi panjang 10,2 × 11,7 |
| Sudut-sudutnya | 90,4° di Hajar Aswad; 91,7° di sudut utara; 89,7° di sudut barat; 88,3° di Rukun Yamani | **perkiraan**. Empat panjang sisi belum menentukan bentuk; sumber tidak menyebut sudut atau diagonal, jadi dipilih segi empat yang paling mendekati siku |
| Letak dan arah | pusat keempat sudut di titik asal; sudut-sudut menghadap empat arah mata angin seperti sebelumnya | arah **perkiraan**, belum diukur dari peta |
| Pintu | daun 1,71 × 3,18; ambang 2,22 di atas lantai Mataf; tepinya 2,0 dari sudut Hajar Aswad | ukuran dan ambang dari [S2]; jarak 2,0 (Multazam) **perkiraan** |
| Model | kain, hizam, tepi atap, syadzarwan, bingkai Hajar Aswad, bukaan Rukun Yamani dan Mizab mengikuti dinding masing-masing | skrip membaca sudut dari `KAABA_CORNERS` |
| Tabrakan | badan cembung dari keempat sudut ditambah 0,5 m (syadzarwan), sebelumnya kotak | mengikuti bentuk |
| Aturan Hijir Ismail, kerumunan tawaf, pendamping | memakai lebar rata-rata 10,04 × 11,86; selisih dengan bentuk sebenarnya paling banyak 0,09 | penyederhanaan; hitungan tawaf dihitung dari sudut terhadap pusat, jadi tidak berubah |
| Awal tawaf | sejajar sudut Hajar Aswad yang baru; arahnya bergeser 0,01° dari sebelumnya, praktis tetap | akibat bentuk |

Yang belum: tebal pintu 0,5 [S2]; tinggi Ka'bah tetap 13,1 dari sumber lama; arah Ka'bah terhadap utara belum diukur; tangga pintu dan bagian dalam Ka'bah tidak dibuat.

## Lift dan eskalator: letak menurut sumber (2026-12-24)

> Diperbarui 2026-12-26: OpenStreetMap ternyata memuat titik lift, tangga dan eskalator (lewat Overpass, bukan Overture). Peta, selisih letak dan daftar terbaru
> ada di `docs/PETA-LIFT-TANGGA.md`. Letak eskalator dalam pada tabel di bawah sudah digantikan.

Permintaan pemilik proyek: letak lift dan eskalator disesuaikan dengan keadaan di lapangan. Yang dicari: peta berkoordinat, lalu teks yang
menyebut gerbang atau sisi bangunan. Hasil pencarian lengkap ada di bawah; **tidak satu pun sumber memberi koordinat lift**, dan peta
[P1] hanya memuat satu bangunan bernama eskalator (blok selatan).

Sumber tambahan untuk bagian ini:

| Kode | Sumber | Cara dibaca |
|---|---|---|
| W2 | Wikipedia bahasa Arab, "المسجد الحرام" https://ar.wikipedia.org/wiki/المسجد_الحرام (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| G1 | UmrahCore, peta gerbang https://www.umrahcore.com/haram-gates (hak cipta dilindungi; hanya dipakai untuk mencocokkan letak, nomor dan tingkat gerbang) | halaman dibuka langsung 2026-12-24; koordinat dihitung dari gambar petanya |
| M2 | Makkawi, artikel 784 (pintu dan lift untuk jamaah berkebutuhan khusus, 2012) https://makkawi.azurewebsites.net/Article/784 | halaman dibuka langsung 2026-12-24 |
| M3 | Makkawi, artikel 1846 (jembatan ke lantai satu, menyalin berita SPA Agustus 2025) https://makkawi.azurewebsites.net/Article/1846 | halaman dibuka langsung 2026-12-24 |
| M4 | Makkawi, artikel 741 (eskalator Safa, enam lift Mataf–Mas'a, jalur kereta) https://makkawi.azurewebsites.net/Article/741 | halaman dibuka langsung 2026-12-24 |

Tidak terbuka dari lingkungan kerja: denah per lantai di hajjmaps.seerab.com (perlu otorisasi, tidak diakali), gph.gov.sa (sambungan
diputus), archnet.org (429).

### Yang dibangun di tahap ini

Eskalator dalam di bagian ini sudah diganti dua ruas lewat mezanin (2026-12-26): lihat "Lantai dasar" di akhir berkas.

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Letak dua kelompok eskalator dalam | di kedua sisi Gerbang Raja Fahd, tepat di dalam pintu utama: satu di selatan dan satu di utara lorong tengah | [W1] dan [W2] (kalimatnya dicocokkan lagi 2026-12-24): "مجموعتين من السلالم المتحركة داخل حدود المبنى على جانبي المدخل الرئيسي للتوسعة" (dua kelompok eskalator di dalam bangunan, di kedua sisi pintu utama perluasan); [S4]: "وسلمان داخليان" (dan dua eskalator dalam) |
| Jarak dari sumbu gerbang dan dari pintu | sumbu kelompok 10,0 dari sumbu gerbang (di petak antara deret tiang 7,5 dan 12,5); kaki eskalator 17,4 m di dalam pintu | **perkiraan**: sumber hanya menyebut "di kedua sisi pintu utama" |
| Isi tiap kelompok | sepasang lajur (naik dan turun) selebar 1,5; miring 30°; panjang datar 16,97; naik 9,80; lajur naik di kanan orang yang berjalan masuk | **perkiraan**; 30° kemiringan baku eskalator, sama dengan bangunan eskalator langkah 1c |
| Bukaan di lantai atas | lubang sungguhan 3,9 × 6,04 di pelat lantai 2 per kelompok, berpagar di tiga sisi, terbuka di sisi puncak | akibat bentuk; tinggi bebas 2,6 di bawah pelat |
| Tiang | 16 tiang lantai dasar dan 16 tiang lantai atas (dalam 3 m dari lajur) ditiadakan; deret tiang di depan kaki eskalator tetap | akibat rancangan |
| Eskalator lama di sisi barat cincin lama | dihapus; tiang-tiang di tempat itu kembali teratur | penempatan simulasi yang ternyata tidak sesuai sumber |
| Misi pengenalan interior | masuk lewat Gerbang Raja Fahd (79), baca papan arah, naik eskalator dalam sisi utara, jalan lurus di lorong tengah lantai atas sampai pagar teras, kembali ke gerbang dan turun lewat eskalator dalam sisi selatan (sejak 2026-12-31; dulu lewat tangga teras yang karangan), lalu lorong tengah ke Mataf | mengikuti letak eskalator yang baru; jumlah dan urutan langkah misi tidak berubah |
| Papan | papan gantung tiga bahasa di depan tiap kelompok, penunjuk "naik" dan "turun" di tiap lajur, baris "Eskalator" di semua papan arah | SPESIFIKASI: Arab, Inggris, Indonesia |

### Temuan yang belum dibangun

| Hal | Di permainan | Menurut sumber | Kenapa belum |
|---|---|---|---|
| Gerbang 3 Bab Ajyad | pintu lantai dasar di (21; 159) | pintu **lantai satu**, ramah kursi roda, di (20,3; 160,9) [G1]; salah satu jembatan ke lantai satu adalah "Jembatan Ajyad" [M3] | perlu jembatan dari tanah yang lebih tinggi; medan permainan masih datar |
| Gerbang 16 Al-Arqam | bangunan eskalator ke lantai satu Mas'a di titik gerbang | "Al-Arqam Escalator Gate", lantai dasar, ramah kursi roda, di (158,6; 2,4) [G1]; lift di tangga Al-Arqam [M2] | **dibangun 2026-12-24**: eskalator dan satu lift (bentuk dan letak persis lift perkiraan) |
| Marwah, Gerbang 25 | tangga ke lantai satu Mas'a, 6 m dari titik gerbang | pintu lantai dasar dan lantai satu di (122,0; −309,4) [G1]; lift di tangga Marwah [M2]; jembatan Marwah [M3] | **sebagian dibangun 2026-12-24**: tangga, satu lift dan pintu lantai satu; pintu lantai dasar dan jembatan belum |
| Dua bangunan eskalator Raja Fahd | berhenti di lantai atas (10,5) | melayani lantai satu **dan atap**; tiga lantai [P1][W1] | atap masjid sudah ada (2026-12-26), tetapi sambungan dari kedua bangunan ini belum dibuat |
| Lift sisi barat | (−90; 22,5) | **tidak ada sumber letaknya** | tetap penempatan simulasi sampai ada denah atau foto lapangan; tangga teras barat dan ramp ruang salat barat yang juga tanpa sumber dihapus 2026-12-31 |
| Lain-lain | belum ada | Jembatan Shubaika dan Raqubah, eskalator Safa, enam lift Mataf–Mas'a, pintu lower level di kiri-kanan Gerbang 79 (pintu mezaninnya, 78 dan 80, sudah dibangun 2026-12-26) [M3][M4][S5][G1] | letak tepatnya belum terbaca, atau perlu tingkat yang belum ada |

## Ka'bah: bentuk mengikuti gambar acuan (2026-12-24)

Pemilik proyek mengirim tangkapan layar dua model berbayar di TurboSquid sebagai acuan bentuk: "Kaaba" (1111981) dan "Masjid Al-Haram Makkah With Expansion" (2465189, berlabel "Editorial Uses Only"). Yang dipakai hanya **bentuknya**, dibangun ulang oleh `tools/blender/build_tahap1.py`. Tidak ada mesh, tekstur atau gambar dari keduanya di repositori; tekstur kaligrafi di gambar acuan tidak dipakai, dan semua bidang kaligrafi tetap kosong bertanda "perlu aset kaligrafi".

| Kode | Sumber | Cara dibaca |
|---|---|---|
| W3 | Wikipedia bahasa Arab, "الكعبة" https://ar.wikipedia.org/wiki/الكعبة (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| W4 | Wikipedia bahasa Arab, "كسوة الكعبة" https://ar.wikipedia.org/wiki/كسوة_الكعبة (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| W5 | Wikipedia bahasa Arab, "حجر إسماعيل" https://ar.wikipedia.org/wiki/حجر_إسماعيل (CC BY-SA) | halaman dibuka langsung 2026-12-24 |

| Hal | Di permainan | Dasar |
|---|---|---|
| Syadzarwan | di tiga sisi; terputus 2,5 m di bawah pintu, batu dindingnya terlihat | [W3]: tiga sisi, tidak ada di bawah dinding pintu. Lebar celah **perkiraan** |
| Gelang pengikat kain | 41 gelang (11, 14, 16) dengan tali pendek dari tepi bawah kain | jumlah dari [W3]; pembagian per sisi **perkiraan** |
| Tirai pintu | 3,5 × 6,37 m, tergantung di depan pintu dari bawah hizam sampai ambang, terbelah di tengah bawah sehingga pintu emas terlihat di celahnya | lebar 3,5 dari sumber lama (UKURAN [5]); [W4] menulis 7,5 × 4 (**sumber berbeda**); bentuk belahan mengikuti gambar acuan |
| Hizam dan bidang di bawahnya | sabuk emas kosong; persegi berisi lingkaran di sudut; medali berbentuk lampu berselang panel panjang; deret empat medali tegak dekat sudut Hajar Aswad | [W4] menyebut lingkaran di dalam persegi dan qanadil; jumlah, ukuran dan deret tegak mengikuti gambar acuan, **belum dicocokkan dengan foto** |
| Sudut Hajar Aswad dan Rukun Yamani | kain terbuka berbentuk lengkung lancip di kedua dinding, berpelipit emas | mengikuti gambar acuan; ukuran **perkiraan** |
| Atap | tepi putih berlekuk, pagar dalam, bilik tangga di sudut utara | mengikuti gambar acuan; ukuran **perkiraan** |
| Dinding Hijir Ismail | tiga lentera: kedua ujung dan puncak lengkung | jumlah dari [W5]; letak **perkiraan** |

Yang tidak diubah: ukuran dinding, pintu, tinggi, Mizab, Maqam Ibrahim, tabrakan dan aturan tawaf. Dari acuan kedua (masjid dengan perluasan) belum ada yang dibangun; gambarnya dipakai nanti untuk mencocokkan bentuk serambi Mataf, gedung perluasan utara dan menaranya, tetap sebagai acuan bentuk saja.

## Mas'a lantai satu (2026-12-24)

Sumber: [S2] (Wikipedia Arab "الصفا والمروة"), [M2], [M3], [M4], [G1]; angka dan statusnya di `docs/UKURAN.md` bagian "Tahap 3: Mas'a".

| Yang dibangun | Dasar |
|---|---|
| Pelat lantai satu yang bisa dipijak di seluruh Mas'a, muka lantai 12,75, ruang setinggi 8,5 | tinggi ruang 8,5 dan lantai dasar 11,75 dari [S2]; tebal struktur 1,0 perkiraan |
| Bukaan bundar berpagar di atas bukit Safa (garis tengah 15) dan di atas Marwah (10) | [S2]: balkon bundar besar di ujung Safa dan yang lebih kecil di ujung Marwah supaya jamaah lantai satu melihat kedua bukit; ukuran perkiraan |
| Tiang, dinding, plafon, lampu hijau dan tanda batas lari kecil di lantai satu | modul lantai dasar yang dipendekkan; area lari kecil sama dengan lantai dasar |
| Bangunan eskalator Gerbang 16 Al-Arqam di luar dinding timur, sepasang lajur dari lantai dasar ke lantai satu | titik gerbang "Al-Arqam Escalator Gate" (158,6; 2,4) dari [G1]; eskalator baru kawasan Safa dari [M4]; bentuk dan ukuran perkiraan |
| Bangunan tangga Marwah di luar dinding timur dekat ujung utara, muka masuk menghadap utara | Gerbang 25 (122,0; −309,4) melayani lantai dasar dan lantai satu [G1]; tangga Marwah [M2]; bentuk dan ukuran perkiraan |
| Pintu lantai satu di dinding timur ke tiap bangunan naik; dinding di atas gerbang timur diberi tabrakan | akibat bangunan |
| Sa'i di lantai satu terhitung sama dengan lantai dasar; jalan otomatis berbalik 1,5 m di depan pagar bukaan Safa | aturan hitungan tidak diubah (hanya x dan z); penyesuaian langkah otomatis rancangan permainan |
| Peta dan navigasi: lantai ketiga "Lantai satu Mas'a", tujuan ujung Safa dan Marwah, Gerbang 16, tangga Marwah, Gerbang An-Nabi | rancangan permainan |

Yang belum, dan alasannya:
- **Lift**: satu lift di tiap bangunan naik (Al-Arqam dan Marwah) dibuat di tahap "lift ke lantai satu" (2026-12-24), jadi lantai satu terjangkau kursi roda. Sumber [M2] menyebut lift itu dalam bentuk jamak tanpa titik, jumlah atau ukuran; satu lift dan letaknya di tepi bordes adalah perkiraan. Enam lift Mataf–Mas'a [M4] belum dibuat karena letaknya tidak disebut.
- **Dari lantai dasar bukaan belum terlihat**: plafon lantai dasar masih utuh; bukaan hanya tampak dari lantai satu (plafon lantai dasar disembunyikan selama pemain di atas).
- **Jamaah lain dan jalur kursi roda** belum ada di lantai satu.
- **Eskalator Al-Arqam berhenti di lantai satu**; aslinya sampai atap [M4]. Mezanin baru ada di Pintu 15 (2026-12-27, lihat "Mezanin dan pintu Mas'a"); lantai dua dan atap Mas'a belum ada; atap bangunan utama sudah (2026-12-26).
- **Tangga Marwah** aslinya bersambung dengan jembatan dari tanah yang lebih tinggi di utara [M3]; di medan datar permainan ia tangga dari tanah. Gerbang 25 di lantai dasar belum dibuat sebagai pintu ke dalam Mas'a.
- **Sambungan ke lantai atas masjid (10,5)** belum ada: kedua lantai atas tidak sebidang dan sambungannya belum bersumber.
- Sebelas pintu timur [S2] sudah dibuat (2026-12-27); lima pintu barat dan tanjakan ke bukit belum.

## Abraj Al-Bait dan hotel sekitar (langkah 5, 2026-12-24)

Sumber bentuknya satu: OpenStreetMap lewat Overture Maps [P1], bagian bangunan (*building parts*) dengan tapak, tinggi dasar dan tinggi puncak masing-masing. Data dibuat `tools/data_abraj.py`.

- **Dari peta**: 73 bagian kompleks Abraj (podium, enam menara, Menara Jam sampai tiang puncaknya) dan 169 bangunan sekitar. Titik (0, 0) di tengah Ka'bah, satuan meter.
- **Perkiraan**: tinggi 131 bangunan sekitar yang tidak bertanda tinggi (jumlah lantai × 3,6 m; tanpa jumlah lantai 25 m, atau 15 m bila tapaknya di bawah 400 m²; menara tanpa tinggi di atas podium Jabal Omar disamakan dengan menara di sebelahnya yang bertanda 100 m); petak lengkung di kaki podium (modul 7,4 m, tinggi 31 m); pembagian gapura tengah; pola jendela; warna batu; muka jam; panel berundak di atas keempat muka jam; tenda atap, landasan helikopter dan jembatan antarmenara.
- **Penempatan simulasi**: pintu mal di tengah gapura dan pintu lobi hotel di sebelah baratnya. Letak pintu yang sebenarnya tidak tercatat di peta.
- **Model Blender**: `tools/blender/build_abraj.py` membaca tapak dan tinggi itu langsung, lalu menambahkan susunan muka bangunan menurut 20 gambar acuan dari pemilik proyek (2026-12-24, acuan bentuk saja). Pola jendela dimodelkan sebagai benda dan dipotret menjadi tekstur, jadi tidak ada foto yang dipakai.
- **Google Earth dan Google Maps tidak dijadikan sumber.** Syarat pakainya (https://www.google.com/help/terms_maps-earth/), menurut cuplikan hasil pencarian 2026-12-24, melarang menyalin isi dan membuat kumpulan data peta darinya. Halaman lengkapnya belum terbaca dari lingkungan kerja. Tapak dan tinggi tetap dari OpenStreetMap.
- **Dibiarkan kosong**: panel putih di atas muka jam, pita di bawahnya, panel pilar sudut, papan hijau di gapura, dan lambang di tengah muka jam ("perlu aset kaligrafi"). Jarum jam tetap di 10.10 dan tidak menunjukkan waktu shalat.
- **Tidak digambar**: lima bangunan kecil tanpa keterangan di pelataran, bangunan toilet, dan delapan bagian peta yang bertumpuk dengan bangunan masjid.

## Urutan pengerjaan

1. Sayap Raja Fahd.
   - **1a (selesai 2026-12-24)**: lantai dasar memakai kisi 5 m searah sayap, modul lengkung dan plafon bentang 5 m (Grasshopper), lorong tengah di sumbu gerbang, tiga kubah atap di letak peta, jalur, fasilitas dan tabrakan disusun ulang.
   - **1b (selesai 2026-12-24)**: tinggi lantai dasar 9,80, lantai atas sayap dengan kisi 5 m dan lengkungannya, tiga kubah dilihat dari dalam (tambur 32 jendela).
   - **1c (selesai 2026-12-24)**: dua bangunan eskalator di letak peta, di luar kedua dinding ujung sayap, dengan jembatan lantai atas di sumbu tiga kubah; jalur, tabrakan dan papan arah tiga bahasa.
   - **Lift dan eskalator (2026-12-24)**: dua kelompok eskalator dalam dipindah ke kedua sisi Gerbang Raja Fahd sesuai sumber tertulis; temuan lain dicatat di bagian "Lift dan eskalator".
2. Cincin perluasan Saudi pertama. **(selesai 2026-12-24)**: deret tiang sejajar tiap sisi cincin dengan modul fasad 15,1 m dari peta, tiang sudut di garis bagi, lengkung besar lantai atas satu per modul, tiang lantai atas di garis modul.
3. Mas'a: tinggi 11,75. **(selesai 2026-12-24)**: ruang lantai dasar 11,75 dari lantai sampai plafon; tiang, dinding dalam, lampu hijau dan ambang ke ruang masjid mengikutinya.
4. Ka'bah: empat sisi terukur dan pintunya. **(selesai 2026-12-24)**: segi empat 11,68; 9,90; 12,04; 10,18 dengan pintu 1,71 × 3,18 dan ambang 2,22.
   - **Bentuk mengikuti gambar acuan (2026-12-24)**: tirai pintu, syadzarwan tiga sisi dengan 41 gelang, bukaan kain di kedua sudut, tepi atap, tiga lentera Hijir; rinciannya di bagian "Ka'bah: bentuk mengikuti gambar acuan".
   - **Lantai satu Mas'a (2026-12-24)**: pelat 12,75 dengan bukaan bundar di atas Safa dan Marwah, eskalator Gerbang 16 Al-Arqam, tangga Marwah; rinciannya di bagian "Mas'a lantai satu".
5. Abraj Al-Bait dan hotel sekitar dari tapak dan tinggi peta; Abraj dibuat di Blender. **(selesai 2026-12-24, menunggu persetujuan)**: rinciannya di bagian "Abraj Al-Bait dan hotel sekitar".

Tiap langkah ditutup dengan test, tangkapan layar (depan, atas, setinggi mata), dan angka FPS beserta perangkatnya.

## Yang masih perlu dari pemilik proyek

Denah atau gambar potongan berskala (dari buku, laporan proyek, atau brosur resmi) untuk: jarak tiang di dalam riwaq Saudi pertama (sekarang sepertiga modul, dari ukuran foto), ukuran lengkung dan
tiang, serta letak tiap pintu sayap Raja Fahd. Tanpa itu bagian-bagian tersebut tetap berstatus perkiraan.

## Lantai Mataf (−1) (2026-12-26)

**Dibangun** di cabang `claude/lantai-mataf` sesudah pemilik proyek menyetujui penurunannya. Dasarnya:

- **Tingkat −1 adalah pelataran Mataf itu sendiri beserta serambi di sekelilingnya**, bukan ruang terpisah di bawah Mataf. Dua jalur data saling mendukung:
  - Rencana perluasan (dibaca langsung): serambi lama diturunkan sampai sejajar pelataran dan disambung dengan basemen, sehingga halaman luar terhubung ke pelataran tanpa memotong jamaah di lantai dasar. Kedalaman bagian dalamnya sampai 27 m. Sumber: Makkah Newspaper, 22 September 2014 (`https://makkahnewspaper.com/article/62399`) dan Al-Watan, 20 November 2012 (`https://www.alwatan.com.sa/article/159795`; tanpa angka 27 m). Keduanya terbit **sebelum proyek selesai**, jadi berisi rencana, bukan hasil ukur.
  - OpenStreetMap: sebagian besar tangga dan eskalator −1 ke 0 berada 33 sampai 48 m dari tepi pelataran, panjang datar 14,3 m. Lima tangga lain (`w948830354` sampai `w948830357`, `w949057311`) lebih dekat, 6 sampai 21 m. Titiknya di `docs/peta/lift-tangga-osm.json`. Urutan titik tidak menjamin ujung mana yang lebih rendah.
- `https://www.alriyadh.com/953486` sudah tidak bisa dibuka (404); jangan dipakai sebagai sumber. `https://argaam.com/ar/article/articledetail/id/1058054` baru dibaca dari ringkasan hasil pencarian.
- **Selisih tinggi pelataran dan lantai dasar dalam meter tidak ditemukan.** Di permainan 4,9 m, **perkiraan**: tinggi basemen sayap Raja Fahd 4,30 m ditambah pelat 0,6 m. Dengan panjang datar tangga di peta (14,3 m), kemiringannya 19°, wajar untuk tangga umum. Mengubah satu angka (`MATAF_DROP` di `config/turunMataf.ts`) menggeser semuanya.

Yang dibangun:

| Bagian | Di permainan | Keyakinan |
|---|---|---|
| Pelataran, Ka'bah, Hijir Ismail, Maqam Ibrahim, serambi Utsmani, garis saf | turun bersama ke y = −4,9; bentuk dan ukurannya tidak berubah | tingkatnya bersumber; angkanya **perkiraan** |
| Lorong beratap di sekeliling pelataran | dari tepi Mataf sampai 18 m di luar garis serambi, tinggi bersih 4,3 m, terbuka ke pelataran lewat bukaan dinding lengkung besar (`config/dindingMataf.ts`) | keberadaannya bersumber; batas luar **perkiraan** (basemen aslinya menerus lebih jauh) |
| Tiang lorong | menerus dari tiang ruang salat di atasnya | **perkiraan** |
| Dinding berelung, ragam hias | modul `lm_*` | **rancangan simulasi**, bukan salinan foto |
| Jalan turun | lihat `docs/PETA-LIFT-TANGGA.md` nomor 8 | letak dari peta, kecuali sisi timur |

Akibat di permainan: gerbang masuk tetap di lantai dasar, lalu jamaah turun; dari tawaf ke sa'i naik lewat lorong timur. Kursi roda hanya bisa ke Mataf dengan lift (barat dan timur), karena tidak ada ramp yang bersumber. Dua sektor salat di lantai dasar (barat dan selatan) digeser supaya tidak menutup jalan turun.

## Lantai dasar: tinggi, tiang dan mezanin (2026-12-26)

Riset lanjutan (jarak dan gaya tiang tiap bangunan, pintu, basemen): `docs/RISET-INTERIOR-HARAM.md`.

Diminta pemilik proyek: "Saya merasa tinggi lantai 1 nya kok rendah ya". Keputusannya: lantai dasar 10,5 m, dan mezanin mengikuti peta.

| Kode | Sumber | Cara dibaca |
|---|---|---|
| N1 | Dunia al-Watan, 12-12-2008 https://www.alwatanvoice.com/arabic/news/2008/12/12/133780.html | halaman dibuka langsung 2026-12-26. Bangunan perluasan Saudi pertama: lantai dasar 10,5 m, lantai atas 9 m, basemen 3,5 m, tiang 5 m |
| N2 | kingsaud.org https://kingsaud.org/?p=817 | halaman dibuka langsung 2026-12-26: "sekitar dua belas meter" untuk bangunan yang sama |
| N3 | Darul Uloom Deoband https://darululoom-deoband.com/arabicarticles/archives/414 | halaman dibuka langsung 2026-12-26. Sayap Raja Fahd: basemen 4,30, lantai dasar 9,80, lantai atas 9,64 m |
| N4 | Al-Eqtisadiah, 23-09-2014 https://www.aleqt.com/2014/09/23/article_889669.html | halaman dibuka langsung 2026-12-26. Tiang sayap: bulat 81 cm, persegi 93 cm; sampai atas kapital 4,30 m (dasar) dan 4,70 m (atas); 530 per lantai |

| Hal | Nilai di permainan | Dasar |
|---|---|---|
| Tinggi lantai dasar | 10,5; plafon 9,9 | bangunan lama 10,5 [N1]. Sayap Raja Fahd aslinya 9,80 [N3]: di permainan disamakan supaya lantai atas satu ketinggian |
| Tiang | batang sampai 5,0; kapital dua tingkat sampai 7,3; awal lengkung 5,9 | tinggi tiang 5 m [N1]; tingkat kedua (badan berceruk dan konsol) dari foto rujukan. Tiang sayap aslinya 4,30 [N4], jadi di sayap lebih tinggi 0,7 m daripada sumber |
| Mezanin bawah | 5,25, di kiri dan kanan Gerbang 79 | OpenStreetMap `level=0.5`: letak dan tepinya dari peta. **Tingginya perkiraan** (setengah lantai) |
| Mezanin atas | 15,75, di tempat yang sama | OpenStreetMap `level=1.5`; tinggi perkiraan |
| Pintu 78 (utara) dan 80 (selatan) | di mezanin, dicapai lewat tangga luar | node 8783651802 dan 6286957781, keduanya `level=0.5`; penunjuk di peta: "سلم الملك فهد رقم 80" |
| Tangga dan eskalator | dari lantai dasar ke mezanin, berbalik, lalu ke lantai atas; sama dari lantai atas ke atap | arah dan sumbunya dari peta. Kaki eskalator 44 m dari sumbu gerbang, di peta 50 m |

Basemen sayap Raja Fahd (4,30 m [N3]) sudah dibuat (`docs/RISET-INTERIOR-HARAM.md`, temuan 3); basemen bangunan lama (3,5 m [N1]) **belum**. Mezanin Mas'a baru ada di Pintu 15; mezanin Perluasan Raja Abdullah belum.
Kursi roda tidak bisa ke mezanin: di peta hanya ada tangga dan eskalator di sana.
Hiasan mezanin (panel dinding, pita, langit-langit, bentuk tiang, daun pintu; 2027-01-01) **rancangan simulasi**: belum ada foto acuannya.

## Mezanin dan pintu Mas'a (2026-12-27)

Data: `src/game/config/pintuMasaa.ts`. Letak dan tingkat dari OpenStreetMap (`docs/peta/gerbang-osm.json`, `docs/peta/lift-tangga-osm.json`). z = letak sepanjang Mas'a dalam kerangkanya sendiri, positif ke arah Safa.

| Pintu | z di peta | z di permainan | Tingkat di peta | Catatan |
|---|---|---|---|---|
| 13 | 64,6 | 64,6 | tidak ditulis | setinggi pelataran, **perkiraan** |
| 15 | 19,0 | 16 | 0,5 (mezanin) | digeser 3 m supaya jatuh di antara dua tiang |
| 16 Al-Arqam | 3,6 | muka masuk di 6 | 0 | bangunannya digeser 16 m ke utara; dulu muka masuknya di 22 |
| 17 Bab Ali | −48,3 | −48,3 | −1 | setinggi pelataran, seperti Pintu 14 dan Bab As-Salam, karena pelataran permainan rata |
| 20 | −172,3 | −172,3 | tidak ditulis | satu tiang dilepas di depannya; di peta 7,4 m di luar dinding permainan |
| 21 Jembatan Bani Syaibah | −216,8 | −216,8 | tidak ditulis | jembatan dan tangganya belum dibuat |
| 22 Bab Bani Syaibah | −242,0 | −241 | tidak ditulis | digeser 1 m dari tiang; tangganya di peta belum dibuat |
| 23 | −255,6 | −255,6 | tidak ditulis | di peta 8,3 m di luar dinding permainan |

- **Mezanin Pintu 15**: lantai 5,25 m, sama dengan Pintu 78 dan 80 yang di peta juga bertingkat 0,5 (**tingginya perkiraan**). Tangga luarnya dari peta (way 945831623); kakinya 1,4 m dari kaki di peta.
  Ukuran mezanin (18 × 4,9 m), bentuknya sebagai balkon di atas tepi timur lintasan, pagar, dan konsolnya **perkiraan**: peta hanya memuat pintu dan tangganya.
- **Tidak disambungkan** ke lantai lain dari dalam, karena sambungannya tidak ditemukan. Kursi roda tidak bisa ke sana.
- **Bangunan Al-Arqam digeser** karena menutupi letak Pintu 15. Muka masuknya sekarang kurang dari 3 m dari kedua titik Gerbang 16 (dulu 16 sampai 18 m), dan eskalatornya lebih dekat ke garis peta (way 949646368). Liftnya justru menjauh: sekarang ±16 m di utara titik lift di peta.
- **Mezanin untuk kereta sa'i**: ringkasan hasil pencarian (ajel.sa, alyaum.com) menyebut "دور الميزانين" untuk sa'i dengan kereta. Halamannya **belum bisa dibuka** dari lingkungan kerja, dan belum jelas apakah itu tingkat yang sama dengan Pintu 15, jadi lantai penuh sepanjang Mas'a **tidak dibangun**.
- **Belum dibuat**: Pintu 24 (lantai dua), 26, 27, 28 (di peta 24 m di utara ujung Mas'a permainan, di balik batu Marwah), pintu barat 35, 36, 38, 41 (di peta 8 sampai 14 m di luar dinding permainan), Pintu 25 sebagai pintu lantai dasar tersendiri, dan musala 15.

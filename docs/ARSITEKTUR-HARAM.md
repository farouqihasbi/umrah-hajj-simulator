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

## Perbandingan dengan permainan sekarang

| Bagian | Aslinya | Di permainan | Tindakan |
|---|---|---|---|
| Tata tiang sayap Raja Fahd | kisi 5 m, searah sayap (55,8°) [A1][P1] | **sudah diubah**: lantai dasar 714 tiang (langkah 1a), lantai atas 706 tiang di kisi yang sama (langkah 1b); jumlahnya 1.420, sumber menyebut 1.453 | selesai; geseran kisi tetap perkiraan |
| Tinggi lantai dasar | 9,80 [S1] | **sudah diubah (langkah 1b)**: lantai atas dan teras di 9,80; plafon lantai dasar 9,20 (pelat 0,6) | selesai; tebal pelat perkiraan |
| Basemen sayap Raja Fahd | ada, tinggi 4,30 [S1] | tidak ada | belum; dicatat sebagai kekurangan |
| Kubah sayap Raja Fahd | tiga, berderet sejajar fasad, yang tengah di sumbu gerbang; garis tengah ±15 (tiga modul), berjarak ±20; alas 21, puncak 33 [P1]; tambur 32 jendela, di atas squinch muqarnas [A1] | letak dan garis tengah mengikuti peta (langkah 1a); **sisi dalam sudah dibangun (langkah 1b)**: petak 15 × 15 bebas tiang, tambur 32 jendela lengkung, puncak 10 m di atas plafon | squinch muqarnas belum (peralihan persegi ke lingkaran masih ceruk polos); tinggi tambur dan bentuk cangkang perkiraan |
| Eskalator | Perluasan Raja Fahd: "satu bangunan eskalator di utara dan satu lagi di sisi selatan, serta dua eskalator di dalam", sehingga seluruh masjid waktu itu punya sembilan eskalator [S4]; sekarang 56 unit [S1]. Blok selatan "tangga listrik" 307 m², 25 m, tiga lantai, pusat (−85, 182); blok utara tampak sebagai tonjolan garis luar sayap [P1] | dua bangunan eskalator di letak peta, masing-masing empat lajur ke lantai atas; sepasang eskalator dalam di sisi barat (penempatan simulasi) | **sesuai letak dan tapak** sejak langkah 1c; susunan di dalam blok perkiraan, letak dua eskalator dalam belum bersumber |
| Tata tiang cincin perluasan Saudi pertama | belum ada sumber terukur | kisi 9 m searah mata angin | **diubah** menjadi searah tiap sisi cincin; jarak tiang tetap "perkiraan" sampai ada denah |
| Ukuran lengkung, kapital, garis tengah tiang, pola lantai | belum ada sumber terukur | perkiraan dari foto | tetap "perkiraan" |
| Dinding Ka'bah | 11,68; 12,04; 10,18; 9,90 [S2] | persegi panjang 11,7 × 10,2 | **diubah** menjadi segi empat dengan empat sisi itu (tabrakan dan hitungan tawaf ikut) |
| Pintu Ka'bah | 3,18 × 1,71; ambang 2,22 [S2] | 3,1 × 1,9; 2,25 | **diubah** |
| Tinggi ruang Mas'a | 11,75 [S2] | 9,6 | **diubah** |
| Lantai Mas'a | dua lantai bangunan awal, sekarang lebih [S2][P1] | satu lantai | belum; dicatat sebagai kekurangan |
| Tinggi menara | 89 [S3]; 96 untuk dua menara Raja Fahd [S1] | 89 (sembilan) dan 137,5 (empat, tag peta) | dibiarkan; perbedaan sumber dicatat |
| Podium Abraj Al-Bait | tapak 41.904 m², bagian podium 80 [P1]; sumber lain 115 [kutipan pencarian] | kotak 350 × 190, tinggi 55 | **diubah**: tapak dan tinggi dari peta |
| Menara Abraj | tapak asli tidak persegi, contoh Zamzam 112 × 41, Hajar 86 × 55; tinggi 232, 232,4, 279; mulai dari 80 (Maqam dan Qibla 51) [P1]; tinggi cocok dengan [C1] | bujur sangkar 46 dan 50, tinggi sama | **diubah**: tapak asli |
| Menara Jam | badan sampai 356, bertingkat sampai 469, puncak 601 [P1][C1] | badan 400, puncak ±601 | **diubah**: tingkatannya mengikuti bagian peta |
| Hotel sekitar | Abraj as-Safwah 160 (95 × 52); Dar at-Tauhid 70, 20 lantai (86 × 45); Menara al-Jawar 115; Makkah Millennium 95; Jabal Omar 100, 20 lantai per menara; Istana Safa 50 [P1] | tidak digambar, atau bangunan generik | **dibangun** dari tapak dan tinggi peta; 56 dari 170 bangunan besar punya tag tinggi, sisanya "perkiraan" dari jumlah lantai atau lingkungannya |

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
| Tinggi | 25 (empat meter di atas atap 21) | [P1]: blok selatan tinggi 25, tiga lantai; blok utara disamakan (**perkiraan**). Di permainan hanya dua lantai yang bisa didatangi; lantai atap belum |
| Jarak dari dinding sayap dan jembatan | selatan 7,3; utara 5,8; jembatan lantai atas selebar 4,0 (bersih) | [P1]: leher selebar ±6,5 di antara dinding sayap dan blok |
| Sumbu jembatan dan pintu | sumbu deret tiga kubah (`b` = 86,2), tepat di tengah antara dua deret tiang lantai atas | leher di [P1] berada 2,3 m dari sumbu itu; dibulatkan ke sumbu supaya pintu jatuh di tengah petak. **Pembulatan** |
| Fasad | modul fasad bangunan utama, dua tingkat sampai 21, lalu dinding polos sampai 25 | "serasi sepenuhnya" [S4]; rincian fasad blok **perkiraan** |
| Isi blok | empat lajur eskalator lurus (dua naik, dua turun), miring 30°, panjang datar 16,97; bordes 4,6; galeri 4,3 ke jembatan; inti tertutup di sisi dalam | **perkiraan**: sumber tidak menyebut jumlah lajur per bangunan atau susunannya. 30° adalah kemiringan baku eskalator |
| Dua eskalator dalam | belum dibangun di sayap; sepasang eskalator lama di sisi barat tetap (penempatan simulasi) | [S4] menyebut keberadaannya, letaknya belum bersumber |

Akibat rancangan: kedua bangunan eskalator, kedua pintu jembatan dan tiga kubah sekarang berada pada satu sumbu melintang di lantai atas sayap.

## Urutan pengerjaan

1. Sayap Raja Fahd.
   - **1a (selesai 2026-12-24)**: lantai dasar memakai kisi 5 m searah sayap, modul lengkung dan plafon bentang 5 m (Grasshopper), lorong tengah di sumbu gerbang, tiga kubah atap di letak peta, jalur, fasilitas dan tabrakan disusun ulang.
   - **1b (selesai 2026-12-24)**: tinggi lantai dasar 9,80, lantai atas sayap dengan kisi 5 m dan lengkungannya, tiga kubah dilihat dari dalam (tambur 32 jendela).
   - **1c (selesai 2026-12-24)**: dua bangunan eskalator di letak peta, di luar kedua dinding ujung sayap, dengan jembatan lantai atas di sumbu tiga kubah; jalur, tabrakan dan papan arah tiga bahasa. Letak dua eskalator dalam belum bersumber.
2. Cincin perluasan Saudi pertama: deret tiang searah tiap sisi cincin.
3. Mas'a: tinggi 11,75.
4. Ka'bah: empat sisi terukur dan pintunya.
5. Abraj Al-Bait dan hotel sekitar dari tapak dan tinggi peta.

Tiap langkah ditutup dengan test, tangkapan layar (depan, atas, setinggi mata), dan angka FPS beserta perangkatnya.

## Yang masih perlu dari pemilik proyek

Denah atau gambar potongan berskala (dari buku, laporan proyek, atau brosur resmi) untuk: jarak tiang riwaq Saudi pertama, ukuran lengkung dan
tiang, serta letak tiap pintu sayap Raja Fahd. Tanpa itu bagian-bagian tersebut tetap berstatus perkiraan.

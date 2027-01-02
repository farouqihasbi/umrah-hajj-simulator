# Sumber ukuran model 3D

Satuan meter. Tanda:

- **terverifikasi**: angkanya disebut oleh sumber bernama. Sampai 2026-12-23 sumber dibaca lewat **kutipan hasil pencarian**; halaman aslinya belum dibuka karena jaringan sesi pembuatan tidak mengizinkan situsnya. Cocokkan sekali lagi sebelum dipakai untuk materi resmi.
- **estimasi**: tidak ada sumber, sumbernya saling berbeda, atau angka di model tidak sama dengan sumber.

Folder `referensi/` belum berisi denah atau data BIM; baru ada foto rujukan interior (`referensi/interior/`), yang tidak memberi ukuran. Bila nanti denah diisi, angkanya didahulukan dari tabel ini.

## Tahap 1: Ka'bah, Hijr Ismail, Maqam Ibrahim, lampu awal tawaf

Skrip: `tools/blender/build_tahap1.py`. Ukuran induk ada di `src/game/config/world.ts` (tabrakan dan hitungan tawaf memakainya).

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Tinggi Ka'bah, termasuk tepi atap | 13,1 | terverifikasi | Wikipedia "Kaaba" [1]. Sebelumnya tepi atap menambah tinggi menjadi 13,8; sudah dibetulkan |
| Panjang keempat dinding | dinding pintu (Hajar Aswad ke sudut utara) 11,68; dinding Hijir (sudut utara ke sudut barat) 9,90; barat daya (sudut barat ke Rukun Yamani) 12,04; tenggara (Rukun Yamani ke Hajar Aswad) 10,18 | terverifikasi | Ukuran Pusat Penelitian Haji Universitas Umm al-Qura menurut Saudipedia [15]. Saudipedia menamai sudut utara "Shami" dan sudut barat "Western". Sumber lain: 11,03 × 12,86 [1]; 10,5 × 12 [2]; 10,22 × 11,58. Sebelumnya persegi panjang 10,2 × 11,7 |
| Sudut-sudut Ka'bah | 90,4° (Hajar Aswad); 91,7° (utara); 89,7° (barat); 88,3° (Yamani) | estimasi | Empat panjang sisi belum menentukan bentuk; sumber tidak menyebut sudut atau diagonal. Dipilih segi empat yang paling mendekati siku (`KAABA_CORNERS` di `src/game/config/world.ts`) |
| Arah Ka'bah | sudut-sudutnya menghadap empat arah mata angin (diputar 45°) | estimasi | Belum diukur dari peta |
| Lebar rata-rata untuk aturan | 10,04 × 11,86 | akibat ukuran | Dipakai aturan Hijir Ismail, kerumunan dan pendamping; selisihnya dengan bentuk sebenarnya paling banyak 0,09 |
| Pintu | 1,71 × 3,18 | terverifikasi | Saudipedia [15] (3,18 × 1,71, tebal 0,5) dan Saudi Gazette [4]. Al Jazeera [3] menyebut 1,9 × 3,1; itu yang dipakai sebelumnya |
| Tinggi ambang pintu dari lantai mataf | 2,22 | terverifikasi | Saudipedia [15]. Al Jazeera [3] 2,25; sumber lain 2,13 |
| Jarak pintu ke sudut Hajar Aswad | 2,0 | estimasi | |
| Lebar hizam | 0,95 | terverifikasi | Wikipedia "Kiswa" [5] |
| Hizam: 4 lembar per sisi, 16 seluruhnya | 16 | terverifikasi | TRC Leiden / Wikipedia (kutipan pencarian) [5] |
| Letak hizam | alas 8,73 | terverifikasi | "sekitar dua pertiga tinggi dinding", Al Jazeera [3] |
| Panel persegi di tiap sudut bawah hizam | 0,90 × 0,90, berisi lingkaran | estimasi | Keberadaannya disebut [5]; [58] menyebut lingkaran di dalam persegi; ukuran tidak disebut. Di dinding pintu hanya ada di sudut utara, karena sisi satunya ditempati tirai |
| Panel panjang di bawah hizam | 1,90 × 0,65; dua per sisi, satu di dinding pintu | estimasi | Jumlah berubah menurut masa |
| Medali berbentuk lampu di bawah hizam | 0,55 × 0,80; tiga per sisi berselang dengan panel panjang, dua ditambah satu di kiri tirai pada dinding pintu | estimasi | Keberadaannya ("qanadil") disebut [58]; jumlah dan ukuran mengikuti gambar acuan bentuk dari pemilik proyek, belum dicocokkan dengan foto |
| Deret medali tegak dekat sudut Hajar Aswad | empat medali di dinding tenggara, 0,75 dari sudut | estimasi | Mengikuti gambar acuan bentuk; belum dicocokkan dengan foto |
| Sitarah (tirai pintu) | 3,5 × 6,37; tergantung dari 8,71 sampai 2,34, menonjol 0,40 di depan pintu | terverifikasi (lebar), estimasi (lainnya) | "sekitar 6,5 × 3,5" (kutipan pencarian) [5]; contoh lain 5,75 × 3,5. **Sumber berbeda**: [58] menulis tinggi 7,5 dan lebar 4. Dipakai 3,5 karena tinggi 6,5 cocok dengan jarak alas hizam ke ambang pintu di model |
| Belahan tirai pintu | setengah lebar 0,55 di tepi bawah, puncak setinggi atas pintu (5,40) | estimasi | Mengikuti gambar acuan bentuk; pintu emas terlihat di celahnya |
| Tinggi Hajar Aswad dari lantai | 1,5 | terverifikasi | Arab News [6], Saudipedia [7]. Wikipedia menulis 1,12 |
| Bingkai perak Hajar Aswad | tinggi ±1,0, bukaan ±0,4 | estimasi | |
| Bukaan kain di sudut Hajar Aswad | separuh lengkung lancip di tiap dinding: lebar 0,55, tegak sampai 1,55, puncak 2,45 di sudut | estimasi | Mengikuti gambar acuan bentuk; batu dinding terlihat di dalamnya |
| Bukaan kain di Rukun Yamani | separuh lengkung lancip di tiap dinding: lebar 0,38, dari 0,42 sampai puncak 2,05 | estimasi | Sebelumnya persegi setinggi 1,6 |
| Mizab | panjang 2,53, lebar 0,26, bibir 0,23 | terverifikasi | Saudipedia [8] |
| Mizab yang keluar dari dinding | 1,95 | estimasi | Sumber [8] menyebut 0,58, tetapi bagian mana yang dimaksud tidak jelas |
| Syadzarwan | lebar 0,55, tinggi 0,42 | estimasi | Sisi Hijr dibuat ambang rendah 0,16; [57] menyebut syadzarwan ada di tiga sisi saja |
| Syadzarwan di bawah pintu | tidak ada, celah 2,5 | terverifikasi (tidak ada), estimasi (lebar celah) | [57]: di bawah dinding pintu tidak ada syadzarwan. Di model celahnya hanya di bawah pintu, dan batu dindingnya terlihat |
| Gelang pengikat kain di syadzarwan | 41: dinding pintu 11, tenggara 14, barat daya 16 | terverifikasi (jumlah), estimasi (pembagian) | [57] |
| Tepi atap | lapisan putih berlekuk selebar 0,38; pagar dalam setinggi 0,36 | estimasi | Mengikuti gambar acuan bentuk |
| Bilik tangga atap | 1,5 × 2,2, tinggi 0,85 dari lantai atap, di sudut utara | estimasi | Mengikuti gambar acuan bentuk; letak di sudut utara mengikuti letak tangga dalam |
| Tinggi dinding Hijr Ismail | 1,3 | terverifikasi | WikiShia 1,31 [9], Wikipedia 1,33 [10] |
| Tebal dinding Hijr Ismail | 1,5 | terverifikasi | 1,52 di atas dan 1,44 di bawah, Rifaat Pasha 1901 [9]. Wikipedia menulis 0,90 |
| Celah masuk Hijr Ismail | 2,3 di kedua ujung | terverifikasi | 2,30 (timur) dan 2,23 (barat) [9]; di model keduanya sama |
| Jarak dinding Ka'bah ke dinding Hijr | 8,44 | terverifikasi | WikiShia [9]; diukur ke bagian tengah lengkungan |
| Setengah lebar Hijr Ismail | 5,0 | estimasi | |
| Lentera di dinding Hijr Ismail | 3: di kedua ujung dan di puncak lengkung | terverifikasi (jumlah), estimasi (letak) | [59] |
| Lampu di ujung dinding Hijr | 2 buah, 1,66 | estimasi | |
| Kap kristal Maqam Ibrahim | tinggi 1,30, garis tengah 0,80 | terverifikasi | Saudipedia [11] |
| Batu maqam | sisi ±0,5 | terverifikasi | Saudipedia [11] |
| Alas marmer dan kurungan kuningan Maqam | garis tengah 2,24, tinggi 3,36 | estimasi | Alas marmer berpelipit granit hijau disebut [11] |
| Letak Maqam | 14,2 dari pusat Ka'bah | estimasi | Sumber hanya menulis "lebih dari 10 m" [11] |
| Garis cokelat awal tawaf | tidak dibuat | terverifikasi | Garis ini sudah dihapus dari lantai mataf yang asli (Saudi Gazette [12], Saudipedia [13]); keputusan pemilik proyek 2026-12-23: ikuti kondisi asli |
| Lampu hijau penanda | tiang 4,6 di tepi mataf | estimasi | Lampu aslinya di dinding seberang Hajar Aswad [14] |

## Tahap 2: Mataf dan bangunan Masjidil Haram

Skrip: `tools/blender/build_tahap2.py`. Letak dan garis luar bangunan dari `src/game/config/haram.ts`.

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Garis luar pelataran Mataf, serambi, bangunan utama, perluasan Raja Abdullah | poligon | terverifikasi | OpenStreetMap, diunduh 2026-11-14; disederhanakan ±2,5 m (perluasan utara ±7 m) |
| Tinggi bangunan utama 21, perluasan utara 35,5 | sama | terverifikasi | Tag tinggi OpenStreetMap |
| Tinggi lantai atas dan teras serambi | 10,5 | dari sumber | Tinggi lantai dasar bangunan lama 10,5 [66]; sayap Raja Fahd 9,80 [41][67]. Di permainan seluruhnya satu ketinggian, dipilih 10,5 (keputusan pemilik proyek 2026-12-26; sebelumnya 9,80) |
| Plafon lantai dasar | 9,90 | perkiraan | 10,5 dikurangi pelat 0,6; tebal pelat belum bersumber |
| Jumlah menara | 13 | terverifikasi | Saudipedia [15]; enam menara lagi disebut masih dibangun |
| Tinggi menara | 89 (9 buah) dan 137,5 (4 buah) | estimasi | Tag OpenStreetMap. Saudipedia [15] menyebut 89 untuk semuanya, Wikipedia 139 |
| Lantai Mataf: marmer putih | sama | terverifikasi | Marmer Thassos, Arab News [16] |
| Ukuran lembar marmer Mataf | ±1,2 × 0,67, melingkar | estimasi | Sumber hanya menyebut tebal 5 cm [16] |
| Tinggi plafon lantai dasar | 9,0 | estimasi | |
| Tiang: jarak, garis tengah 1,0 sampai 1,1, bentuk kapital | kisi 9 dan 18; serambi 5,6 | estimasi | Tata tiang asli belum direkonstruksi |
| Lengkung serambi dan pilarnya | bentang 5,6, awal 5,7, puncak 7,95, pilar 1,5 × 1,3, kapital muqarnas 3 tingkat | estimasi | `tools/rhino/lengkungan.json`. Ukuran resmi dicari 2026-12-23 dan tidak ditemukan; perlu denah atau foto berskala |
| Lengkung lantai 2 | bentang 9,0, puncak 9,9 | estimasi | |
| Petak dinding luar, pagar, lentera | 4,5 × 10,5; tinggi 1,0; 2,6 | estimasi | |
| Kubah: tiga di barat, satu di ujung Safa, satu di utara | jari-jari 8, 12, 26 | estimasi | |

## Gerbang: pencocokan dengan peta UmrahCore

Dibandingkan 2026-12-23 dengan peta gerbang UmrahCore [22] (data mereka bertanggal 2026-11-07). Hak cipta situs itu dilindungi, jadi datanya hanya dipakai untuk memeriksa, tidak disalin ke permainan. Posisi mereka mungkin juga berasal dari OpenStreetMap, jadi ini bukan bukti yang sepenuhnya terpisah.

| Gerbang | Selisih posisi | Catatan |
|---|---|---|
| 1, 3, 5, 30, 35, 39, 40, 79, 100 | 2 sampai 3 m | nomor dan nama sama |
| 14 (An-Nabi) | 24 m, dihitung sebelum Mas'a dimiringkan | nomor dan nama sama; gerbang sekarang di (150,2; 30,5), lebih ke timur. Selisih barunya belum dihitung ulang |
| Bab As-Salam | 13 m, dihitung sebelum Mas'a dimiringkan | gerbang sekarang di (139,6; −60,9); di sana juga tanpa nomor. Selisih barunya belum dihitung ulang |

Peta itu juga menunjukkan sisi timur Mas'a yang miring: sekitar 150 m di timur Ka'bah di dekat Safa, menyempit ke sekitar 120 m di dekat Marwah. Sejak Mas'a dimiringkan, sisi itu di permainan 155 m di Safa dan 113 m di Marwah.

## Abraj Al-Bait dan hotel sekitar

Sumber: OpenStreetMap lewat Overture Maps rilis 2026-12-16.0 (© kontributor OpenStreetMap, ODbL), kecuali yang bertanda perkiraan.

| Bagian | Ukuran di permainan (m) | Status |
|---|---|---|
| Podium utama | tinggi 80, tapak dari peta | peta |
| Blok muka utara, gapura tengah, tingkat di belakangnya, sayap barat | tinggi 50; 55; 67; 30 | peta |
| Menara Safa dan Marwah | 80 sampai 232 | peta |
| Menara Zamzam dan Hajar | 80 sampai 279 | peta |
| Menara Qibla dan Maqam | 51 sampai 232,4 | peta |
| Menara Jam | badan sampai 356; blok jam 426 sampai 469; puncak 601 | peta |
| Muka jam | panel persegi 41,8 (utara, selatan) dan 37,8 (timur, barat); piringannya ±95% dari panel | perkiraan dari lebar bidang di peta. Guinness World Records menyebut garis tengah 43 (https://www.guinnessworldrecords.com/world-records/105132-largest-clock-face); angka itu lebih lebar daripada bidang di peta, jadi belum dipakai |
| Petak kaki podium (Blender) | selebar 7,4 (dibulatkan per ruas dinding); tinggi 31; lengkung bawah selebar 3,6 dengan puncak 16,9 | perkiraan dari gambar acuan |
| Gapura tengah (Blender) | 32,7 × 55 dari peta; lengkung besar selebar 10,4 dengan puncak 26,6; relung sedalam 4,2 | lebar dan tinggi dari peta; pembagian di dalamnya perkiraan |
| Permata kaca, tiang puncak, bulan sabit | 501 sampai 529; 529 sampai 578; 584 sampai 601 | batas tinggi dari peta; bentuknya perkiraan |
| Tenda atap, landasan helikopter, jembatan antarmenara | tinggi tenda 9 dan 15; garis tengah landasan 30; jembatan setinggi 3,4 | perkiraan dari gambar acuan |
| Pintu mal dan pintu lobi hotel | (−63,4; 315,9) dan (−97,45; 319,6) | penempatan simulasi |
| Abraj as-Safwah; Menara al-Jawar; Dar at-Tauhid; Istana Safa | tinggi 160; 115; 70; 50 | peta |
| 131 bangunan sekitar lain | jumlah lantai × 3,6, atau 25, atau 15; menara Jabal Omar 100 seperti menara di sebelahnya | perkiraan |

## Tahap 3: Mas'a

Skrip: `tools/blender/build_tahap3.py`; pilar, dinding, plafon, lampu, batu, gelang Safa dan dinding Marwah berasal dari `tools/rhino/interior.py` (modul `masaa_*`). Letak dan panjang lintasan dari `MASAA` di `src/game/config/world.ts`.

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Jarak titik Safa ke Marwah | 373 | terverifikasi | Titik OpenStreetMap. Saudipedia menyebut 375 [17] dan 394 [18]; bedanya cara mengukur, dan tujuh kali jalan 2.761,5 m memakai angka 394 |
| Lebar Mas'a | 40 | terverifikasi | [18]. Garis luar bangunan di OpenStreetMap 44 sampai 45, termasuk dinding [23] |
| Lantai Mas'a | dua lantai yang bisa dimasuki: lantai dasar dan lantai satu | berbeda dari aslinya | Aslinya empat lantai dan atap [18]; bangunan awalnya dua lantai [15] |
| Arah dan letak lintasan | miring 6,6° terhadap utara; sumbunya 126,5 di timur Ka'bah | terverifikasi | Garis luar "المسعى" (relasi OSM 12790673): sisi barat 6,2° sampai 6,6°, sisi timur 7,0°; sumbunya melewati pusat kubah Safa dan Marwah [23]. Garis antara titik Safa dan Marwah sendiri 4,9° |
| Kubah Marwah | segi delapan, jari-jari 19,1 sampai sudut, cucuran 39, puncak 44 | terverifikasi (denah, tinggi), estimasi (lengkung); letaknya digeser ±16 ke selatan | way OSM 136524024 [23]; `docs/RISET-FASAD.md` |
| Kubah Safa | garis tengah 29, puncak 40; leher terbuka bertiang 4,2 | terverifikasi (garis tengah, puncak), estimasi (leher) | way OSM 136524020 [23]; bentuknya `docs/RISET-FASAD.md` |
| Ujung selatan Mas'a | membulat, menonjol 12 dari dinding selatan, tinggi 30 | estimasi | Bentuk bundarnya terlihat di foto udara dan satelit 2019 (`docs/RISET-FASAD.md`) |
| Batas lampu hijau | 75 sampai 130 dari titik Safa | estimasi | Tidak ditemukan sumber yang menyebut jaraknya |
| Lampu hijau dan tiang hijau di batasnya | empat batang lampu memanjang pada rangka cokelat selebar 16, 10 ruas 5,5 yang bersambung tepat dari batas ke batas | bentuk dari foto [38] (haram-19), ukuran estimasi | Lampu hijau penanda lari kecil disebut sumber umum |
| Jalur kursi roda | 4,2 di tengah, rata dengan lantai | estimasi | Jalur kursi roda memang ada [19]; letak dan lebarnya rancangan permainan |
| Tinggi ruang Mas'a (lantai dasar) | 11,75 dari lantai sampai plafon | terverifikasi | Saudipedia: "The height of the Masa'a is 11.75 m" [15]; sumber lain membulatkan menjadi 12 (lihat `docs/ARSITEKTUR-HARAM.md`, langkah 3). Sebelumnya 9,6 |
| Balok plafon dan pilar | balok turun 0,6 (sisi bawah 11,15); pilar persegi 1,16 dengan tatahan batu kuning berbingkai hitam, setinggi 11,15 | estimasi | Sumber hanya memberi tinggi ruang; bentuk dari foto [38] (haram-18) |
| Plafon Mas'a | kaset persegi 5 per lebar, berukir, warna krem dan merah bata | bentuk dari foto [38] (haram-18, haram-19), ukuran estimasi | Plafon batu buatan berwarna disebut di [60] |
| Dinding timur berjendela | tiap petak 8: jendela lancip selebar 5,2, puncak 8,7, kisi geometris, bingkai batu kuning 0,52, lambri marmer gelap 0,8 | bentuk dari foto [38] (haram-18), ukuran estimasi | 75 petak; batas petak jatuh di as pilar |
| Lampu gantung Mas'a | 136 buah, tergantung 1,7 di bawah plafon | estimasi | Lampu gantung kecil terlihat di foto [38]; jumlah dan jaraknya penataan simulasi |
| Gelang di atas batu Safa | garis tengah luar 12,4; sisi bawah 8,7, sisi atas 11,7; empat tiang bulat 1,2; dua deret pelengkung mengapit pita kosong | bentuk dari foto [38] (haram-14), ukuran estimasi | Pita itu aslinya bertulisan ayat: dibiarkan kosong bertanda "perlu aset kaligrafi" |
| Dinding di belakang batu Marwah | 24,6 lebar; tiga pintu (yang tengah 3,4 × 4), jendela setengah lingkaran, panel batu kuning bertingkat | bentuk dari foto [38] (haram-15), ukuran estimasi | Pintunya hiasan, tidak bisa dibuka |
| Ambang di atas bukaan ke ruang masjid | dari plafon ruang masjid 9,90 sampai plafon Mas'a 11,75 | akibat ukuran | Lantai dasar masjid 10,5 [66] lebih rendah daripada ruang Mas'a 11,75 [15] |
| Jarak tiang Mas'a | 8,0 | estimasi | |
| Lantai satu Mas'a: tinggi ruang | 8,5 dari lantai sampai plafon | terverifikasi | Saudipedia [15] dan Wikipedia Arab [60]: lantai di atas lantai dasar 8,5 |
| Lantai satu Mas'a: muka lantai | 12,75 di atas lantai dasar | estimasi | Plafon lantai dasar 11,75 [15] ditambah 1,0 struktur (perkiraan; tebal sebenarnya tidak bersumber). Lantai atas masjid 10,5 [66], jadi kedua lantai atas tidak sebidang |
| Bukaan bundar di atas Safa | garis tengah 15,0; pusat 2,5 di belakang titik Safa; pagar kaca 1,1 | terverifikasi (ada, bundar, besar), estimasi (ukuran dan letak) | [60]: balkon bundar besar di ujung Safa supaya jamaah lantai satu melihat bukit |
| Bukaan di atas Marwah | bundar, garis tengah 10,0; pusat 4,0 di belakang titik Marwah | terverifikasi (ada, lebih kecil), estimasi (bentuk, ukuran, letak) | [60]: "yang lain, lebih kecil" di ujung Marwah; bentuknya tidak disebut |
| Tiang, dinding, plafon, lampu hijau lantai satu | modul lantai dasar dipendekkan ke tinggi ruang 8,5; tiang segaris tiang lantai dasar tiap 8,0 | estimasi | Lapis marmer dan plafon berhias lantai satu disebut di [60]; rupa persisnya belum bersumber |
| Eskalator Gerbang 16 Al-Arqam | bangunan 13,0 × 36,1 di luar dinding timur; sepasang lajur 1,5; miring 30°, panjang datar 22,1; bordes 9,0; pintu ke lantai satu 4,0 × 4,2 | terverifikasi (letak gerbang, ada eskalator), estimasi (bentuk dan semua ukuran) | Titik gerbang (158,6; 2,4) dari [22], berada kurang dari 3 m dari muka masuk (sejak 2026-12-27; sebelumnya di tengah tapak). Eskalator baru di kawasan Safa yang menghubungkan pelataran, lantai satu dan atap [61]. Di permainan berhenti di lantai satu |
| Tangga Marwah | bangunan 13,0 × 36,1 di luar dinding timur dekat ujung Marwah; tangga 30° selebar 4,3; muka masuk menghadap utara | terverifikasi (ada tangga dan pintu lantai satu di Marwah), estimasi (letak persis, bentuk, ukuran) | Gerbang 25 di (122,0; −309,4) melayani lantai dasar dan lantai satu [22], 6 m dari muka masuk tangga; tangga dan lift Marwah [62]. Aslinya pintu lantai satu dicapai lewat jembatan dari tanah yang lebih tinggi [62]; medan permainan datar |
| Lift Al-Arqam dan Lift Marwah (ke lantai satu Mas'a) | poros 3,0 × 3,0 di tepi bordes, sisi timur bidang miring; kabin dalam 2,6 × 2,6; pintu 1,7 × 2,3; naik 12,75 dalam 5,9 detik | terverifikasi (ada lift di kedua tangga), estimasi (jumlah, letak persis, ukuran, kecepatan) | Sumber menyebut "مصاعد" (lift, jamak) di tangga Al-Arqam dan Marwah [62] tanpa titik, jumlah, atau ukuran; di sini satu lift per bangunan. Enam lift Mataf–Mas'a [61] belum dibuat: letaknya tidak disebut |
| Pintu 15 dan mezanin Mas'a | mezanin 18 × 4,9 di 5,25; pintu 2,8 × 3,6; tangga luar lebar 2,6, bordes 2, ruas 10,5 (26,6°) | terverifikasi dari peta (letak ±3 m, tingkat 0,5, ada tangga luar), estimasi (tinggi, bentuk dan semua ukuran) | OpenStreetMap, `docs/peta/`; sambungan mezanin ke lantai lain tidak ditemukan |
| Pintu timur Mas'a 13, 17, 20, 21, 22, 23 | bukaan 2,8 × 4,2 | terverifikasi dari peta (nomor, letak sepanjang dinding ±1 m), estimasi (bentuk dan ukuran) | OpenStreetMap, `docs/peta/gerbang-osm.json`; Pintu 20 dan 23 di peta 7 sampai 8 m di luar dinding permainan |
| Batu Safa dan Marwah | tapak 38 × 7; puncak 5,3 dan 1,7 | bentuk dari foto [38] (haram-14, haram-15), ukuran estimasi | Bongkah NURBS bersisi patah, bukan pindaian: Safa tinggi dan cokelat, Marwah rendah dan basah. Aslinya ada tanjakan menuju bukit, di permainan lantainya datar |
| Meja Zamzam | 3,4 × 0,9 × 1,1 | estimasi | Titik minum marmer di Mas'a terverifikasi [20]; bentuk dan letaknya penempatan simulasi |
| Wadah Zamzam | tinggi 0,77, garis tengah 0,5 | estimasi | Berita menyebut wadah 40 liter [21]; ukuran luarnya perkiraan |

## Tahap 4: Jamaah

Skrip: `tools/blender/build_human.py` (orang) dan `tools/blender/build_tahap4.py` (kursi roda). Tidak ada ukuran di tahap ini yang diambil dari sumber terukur; semuanya perkiraan proporsi umum.

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Tinggi orang | 1,68; di game 0,89 sampai 1,06 kalinya | estimasi | Lansia 3 cm lebih pendek |
| Lebar badan | 0,97 sampai 1,02 kali | estimasi | |
| Sikap lansia | condong 0,22 radian (sekitar 13°) bila bertongkat, 0,13 bila tidak | estimasi | |
| Tongkat | panjang sekitar 0,8, garis tengah 2,3 cm | estimasi | Mengikuti tinggi genggaman tangan pada sikap itu |
| Kecepatan jalan | dewasa 0,9 sampai 1,7 m/detik; lansia 0,5 sampai 1,05; lari kecil 1,8 kali jalan | estimasi | Rancangan permainan |
| Kursi roda | lebar 0,64, tinggi 0,95, panjang 0,94; gagang setebal 2,9 cm di 0,91-0,94, menurun ke pendorong; dudukan 0,49; roda besar garis tengah 0,60 | estimasi | Ukuran kursi roda manual pada umumnya |
| Rompi kuning petugas | warna | estimasi | Rancangan permainan supaya mudah dikenali, bukan seragam resmi |

## Tahap 5: Masyair (Mina, Arafah, Muzdalifah, Jamarat)

Denah: `tools/data_masyair.py` (OpenStreetMap lewat Overture) → `src/game/data/masyairOsm.ts`. Model: `tools/blender/build_tahap5.py` → `masyair.glb`. "Terverifikasi" berarti ada di sumber yang disebut, bukan diukur di lapangan.

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Tenda Mina | modul 8 × 8 | terverifikasi | [24]. Kain berlapis PTFE. Tinggi dinding 2,7 dan puncak 5,6 estimasi |
| Letak petak tenda Mina | 152 petak di kawasan jalan, 599 di luarnya | terverifikasi | [23]. Jendela 300 m di Mina yang jalannya paling cocok dengan rute permainan, diputar 330°. Petak di jalur rute dihapus. Isi petak (jumlah modul, letak pintu) estimasi |
| Tenda Arafah | 12 × 8, letak dan jumlahnya | estimasi | Penataan sendiri |
| Jabal Rahmah: tinggi, tugu | 65; tugu 7 | terverifikasi | [25]. Sumber lain berbeda: Wikipedia sekitar 70, WikiShia tugu 4 |
| Jabal Rahmah: garis kaki | sekitar 200 × 176 | terverifikasi | [23]; cocok dengan 200 × 170 di [25] |
| Jabal Rahmah: tembok puncak | 0,57 | terverifikasi | [25]. Bentuk lereng, tangga selebar 4 dan pelataran puncak estimasi |
| Masjid Namirah | 340 × 240, enam menara 60, tiga kubah | terverifikasi | [26]. Tinggi dinding 13, letak menara dan kubah, dan ragam dinding estimasi |
| Jarak Namirah ke Jabal Rahmah | sekitar 200 | **tidak sesuai aslinya** | Aslinya sekitar 1,9 km [23]; didekatkan supaya keduanya bisa dilihat dalam satu kawasan |
| Masjid Masy'aril Haram | 90 × 56, dua menara 32 | terverifikasi | [27]. Tinggi dinding 9, kubah, dan ragam dinding estimasi |
| Jembatan Jamarat: denah | garis lantai, empat kanopi, 11 menara eskalator, jalan lengkung | terverifikasi | [23], diputar 29,9° supaya deret jumrah sejajar sumbu x |
| Jembatan Jamarat: tingkat | lima tingkat, 12 per tingkat | terverifikasi | [28]. Lantai digambar datar; tanjakannya tidak dimodelkan |
| Jarak antarjumrah | Ula–Wustha 152,7; Wustha–Aqabah 230,3 | estimasi | Diambil dari pusat tiga kanopi terbesar di peta, karena letak tugu tidak tercatat di sana. Sumber yang ditemukan menyebut 135 dan 225; sumber lain untuk susunan lama 156 dan 117 |
| Tugu jumrah dan bak | tugu 26 × 3,4 × 12; bak 35 × 16 | estimasi | Bentuk dinding lonjong umum disebut, ukurannya tidak ditemukan di sumber terukur |
| Kolom jembatan | dua deret tepi tiap 24 | estimasi | |
| Papan batas: warna | Mina biru, Muzdalifah ungu, Arafah kuning | estimasi | Perlu dicocokkan dengan foto lapangan |
| Lampu jalan 12, pohon mimba 7, tikar 2 × 1,2, gunung latar | | estimasi | |
| Kerikil | beberapa sentimeter | estimasi | Hiasan, bukan panduan ukuran kerikil |

## Tahap 6: Masjid Nabawi, Bir Ali, bandara, hotel, bus

Model: `tools/blender/build_tahap6_nabawi.py` → `nabawi.glb`, `tools/blender/build_nabawi_luar.py` → `nabawi_luar.glb` (dinding, gerbang dan menara Masjid Nabawi), `tools/blender/build_tahap6_layanan.py` → `layanan.glb`. Halaman sumber [29]–[36] tidak bisa dibuka dari lingkungan kerja ini; angkanya dibaca dari cuplikan hasil pencarian, jadi sebaiknya dicek ulang ke halamannya.

| Bagian | Ukuran di model (m) | Status | Catatan |
|---|---|---|---|
| Masjid Nabawi: perluasan Raja Fahd | 414 × 222 (69 × 37 petak 6 m) mengelilingi bangunan lama; luas 80.643 m² | terverifikasi | [23] garis luar peta (81.489 m²), [48] 82.000 m². Tonjolan gerbang dan lekuk dinding diluruskan; selisih luas 1,7% |
| Masjid Nabawi: bangunan lama | 94,9 × 175,4; batas perluasan Saudi pertama 128 m dari dinding utaranya | terverifikasi | [23]; panjang 128 dari [49]. Lebar di [49] 91, di peta 94,9: dipakai peta |
| Masjid Nabawi: pagar kamar makam | 16 (barat-timur) × 15 (utara-selatan), tinggi 7; berpusat di Kubah Hijau (35,1; −40,5) | ukuran terverifikasi, tinggi estimasi | [52] 16 m dan 15 m; pusat dari [23] |
| Masjid Nabawi: petak tiang bagian Utsmani | 5,33 × 5,00 | diturunkan | pagar [52] dibagi tiga petak; cocok dengan Raudhah 26,5 m [51] dan 22 × 15 m [53] |
| Masjid Nabawi: Raudhah | 21,3 × 15 (empat petak kali tiga petak) | terverifikasi dalam 0,7 m | [53] 22 m yang terlihat, lebar 15 m; [51] 26,5 m sampai kamar |
| Masjid Nabawi: tiang bagian Utsmani | garis tengah 0,6; gelang kuningan di 2,5; awal lengkung 5,6 | estimasi, gelang terverifikasi | [53] pagar tembaga 2,5 m pada tiang Raudhah |
| Masjid Nabawi: langit-langit bagian Utsmani | 10,4; kubah dangkal setinggi 1,9 di atasnya | estimasi | dari foto; belum ada angka bersumber |
| Masjid Nabawi: kubah kecil atap bagian Utsmani | 125 buah, garis tengah 4 (dua buah 6,2) | estimasi | [49] dan [50] menyebut 170 kubah |
| Masjid Nabawi: mihrab dan mimbar | lihat bagian "Interior Masjid Nabawi" | estimasi | urutan letak dari [54] dan [55]; ukuran dari foto |
| Masjid Nabawi: gerbang utama | tujuh buah berpintu lima; muka 30 × 14, menonjol 6; menara pintu 6 × 9,75 × 16,5 | jumlah dan letak terverifikasi, ukuran estimasi | [48] tujuh gerbang utama berpintu lima ditambah dua pintu samping; letak dari tonjolan di [23] (menonjol 8 sampai 10, muka 34 sampai 43) |
| Masjid Nabawi: gerbang selatan perluasan | dua buah berpintu tiga; muka 18 × 14 | jumlah dan letak terverifikasi, ukuran estimasi | [48]; [23] |
| Masjid Nabawi: daun pintu gerbang | 3 × 6 | terverifikasi | [49] |
| Masjid Nabawi: Gerbang Raja Fahd | tengah sisi utara (x 5,8), diapit dua menara 104; tujuh kubah, jari-jari 2,2 (tengah 2,75; menara pintu 2,3) | letak dan jumlah kubah terverifikasi, ukuran kubah estimasi | [48]; [23] |
| Masjid Nabawi: menara lama | empat buah, 70; dua di sisi kiblat berkaki 4,7 di (−34,2; −25,5) dan (45,8; −25,5) | terverifikasi | [23] tinggi 70 dan letak (−34,6; −23,8), (45,3; −24,9); [29]. [49] menyebut 72 |
| Masjid Nabawi: dinding luar | tinggi 13 (alas granit 2,1; pita pelipit mulai 9 dari 12, diregangkan ke 13); jendela 1,44 × 2,8; setengah lingkar jari-jari 1,6 | estimasi | bentuk dari gambar T1 di `docs/ARSITEKTUR-NABAWI.md`, langkah 5 |
| Masjid Nabawi: serambi depan gerbang besar | menonjol 1,4 lagi dari muka gerbang; bukaan 3,9; tiang berpasangan berjarak 1; kanopi di 10; angka nomor pintu setinggi 0,85 | estimasi | sama |
| Masjid Nabawi: bangunan eskalator | empat buah: 15 × 9 di (−189,4; −180,2) dan (201,3; −177,9); 22 × 8 di (−170,5; −77,7) dan (178; −75,7) | letak dan tapak terverifikasi, tinggi dan bentuk estimasi | [23]; [48] menyebut enam |
| Masjid Nabawi: nomor gerbang 3, 4, 39, 40, 41 | ar-Rahmah, al-Hijrah, an-Nisa, Jibril, al-Baqi' | terverifikasi dari satu sumber | [56] |
| Masjid Nabawi: pagar halaman | x −330 sampai 328, z −418 sampai 126; lekuk utara 52 × 26,6; di tenggara berbelok ke x 197 | terverifikasi | [23] garis pagar 71 titik, disederhanakan menjadi 13 |
| Masjid Nabawi: gerbang pagar | 48 celah bernomor 301–369 (tanpa 306); lebar celah 10, 16 atau 22 | nomor dan letak terverifikasi, lebar estimasi | [23] |
| Masjid Nabawi: bangunan layanan | 36 buah bernomor 201–236, tapak 12,5–17,8 × 11–16,8, tinggi 7 | nomor, letak dan tapak terverifikasi, tinggi estimasi | [23] |
| Tinggi ruang, awal lengkung, permukaan atap | 12,55; 5,6; 13,1 | terverifikasi | [48] tinggi lantai dasar 12,55; [49] awal lengkung 5,6 dan puncak kubah 16,65 di atas lantai, 3,55 di atas atap (jadi atap 13,1). Puncak dinding luar 13 dari [23] |
| Jarak tiang perluasan Raja Fahd | 6 | terverifikasi | [48] "6 m atau 18 m". 1.998 tiang di model; [48] 2.028, [49] 2.104 |
| Tiang perluasan: garis tengah badan 0,78, alas 1,4 | | estimasi | dari foto; belum ada sumber tertulis |
| Lengkung perluasan: bukaan 4,8, puncak 8,5, dinding di atasnya sampai 12,5 | | estimasi | awal lengkung 5,6 bersumber; tinggi puncak dari foto |
| Menara perluasan kedua (6) | tinggi 103,6 | terverifikasi | [29] menyebut 104; halaman lain di sumber yang sama 105 |
| Menara perluasan pertama (2) | tinggi 69,6 | terverifikasi | [29] menyebut 70; sumber lain "33 m lebih rendah" dari yang baru |
| Menara sisi kiblat (2) | tinggi 70, pembagian tingkat dari gambar | tinggi terverifikasi, bentuk estimasi | Sumber sejarah menyebut 120 hasta untuk menara tenggara. Letaknya digeser beberapa meter ke luar supaya jalur Gerbang 41 bebas |
| Kubah geser | 27 buah, petak 18 × 18, jari-jari 7,35; sumber menyebut puncak 3,55 di atas atap, **di model 4,7** mengikuti gambar pemilik proyek | terverifikasi kecuali tingginya | [30], [48], [49]. Letak dari 27 petak di [23], dipaskan ke kisi tiang 6 (selisih paling besar 5,4); hiasannya estimasi; tidak bergeser di permainan |
| Payung halaman | 250 buah; 26 × 26, tepi 14,04 dan 15,03, tertutup 21,07 | jumlah dan ukuran terverifikasi, letak estimasi | [31], [32]. Kisi 26 yang simetris terhadap sumbu Gerbang Raja Fahd; [23] tidak memuat payung |
| Dua halaman dalam | 54 × 36,6 masing-masing | terverifikasi | [23]: 53,8 × 37,1 dan 51,8 × 37,5; dipaskan ke garis tiang bangunan lama, selisih paling besar 2,4. Dua belas payung dari [49]; ukuran payungnya estimasi |
| Tiang bangunan lama (perluasan Saudi pertama) | 16 garis berjarak 6, 21 baris berjarak 6,1; 246 tiang lepas | estimasi | [49] dan [50] menyebut 232 tiang lepas; jarak tiangnya belum bersumber |
| Tiang bagian Utsmani | jarak 12 × 11,85 | sementara | hanya penumpu langit-langit sampai langkah bangunan lama dikerjakan |
| Kubah Hijau | alas 18, garis tengah 16,4, tinggi 19 di atas atap | estimasi | Peta mencatat tapak 16 × 17; tinggi mengikuti foto |
| Kamar makam 22 × 26 × 7, mimbar, rak, dispenser zamzam | | estimasi | |
| Bir Ali: denah luar | 80 × 80 | terverifikasi | [23]: 79 × 80 (6.281 m²), sesuai luas ± 6.400 m² di [33] |
| Bir Ali: menara utama 64, lima menara, 13 kubah | | terverifikasi | [33] untuk tinggi dan jumlah. Tinggi empat menara sudut (26), letak dan ukuran kubah estimasi |
| Bir Ali: petak lengkung 8,9 × 8, puncak atap 16, halaman 44 × 24, peneduh, tempat wudhu, kolam | | estimasi | Rancangan interpretatif |
| Bandara Madinah: kolom palem | jarak 27, tinggi bersih 18 | terverifikasi | [34]. Di model jarak melintang dilebarkan menjadi 30. Tata ruang aula interpretatif, dipakai juga untuk Jeddah |
| Terminal Haji Jeddah: tenda | petak 45,75 × 45,75, tiang 45 | terverifikasi | [35]. Tinggi tepi (20) dan cincin (33,5) estimasi; hanya tiga dari 210 petak yang digambar |
| Bus | 12,3 × 2,55 × 3,68 | terverifikasi | [36], ukuran umum bus pariwisata; bentuk dan warna buatan sendiri, tanpa merek |
| Hotel: petak 4,2 × 3,6 per lantai, toko 6, mahkota 3; mobil 4,5 × 1,8 × 1,45; pohon kurma 7–9; semua perabot | | estimasi | Tidak meniru hotel tertentu |

## Penyempurnaan Masjidil Haram menurut model rujukan

Rujukan bentuk dari pemilik proyek: [37]. Hanya dilihat (gambar pratinjau), tidak disalin atau diukur; semua ukuran di bawah ini estimasi.

| Bagian | Ukuran di model (m) | Status | Catatan |
|---|---|---|---|
| Serambi berkubah di tepi Mataf | lebar 4,6, atap 7,2, petak ± 5,6, kubah garis tengah 3,5 | estimasi | Enam sisi; petak di jalan masuk 6,6 supaya jalur bebas tiang |
| Marmer abu-abu dinding luar dan alas menara, mercon 1,5 | | estimasi | Jendela dinding luar 2,2 × 7,3 |
| Pucuk menara: kubah bawang berusuk 16 | | estimasi | Tinggi menara tidak berubah |
| Perluasan utara: dua lantai atas krem berjendela hijau, bangunan atap berkaca 26 × 14 × 7,6 | | estimasi | Jumlah dan letaknya pendekatan |
| Atap: tiang lampu 7,5, bak ventilasi 9 × 4, cincin mercon | | estimasi | |

## Interior Masjidil Haram

Skrip: `tools/rhino/interior.py` (bentuk, lewat Grasshopper di Rhino 9; ukurannya di `tools/rhino/interior.json`), `tools/blender/build_interior_haram.py`
(tekstur, bake cahaya, GLB), penataan di `src/game/data/haramInterior.ts`. Foto rujukan dan lisensinya: `referensi/interior/SUMBER.md`.
Foto tidak memberi ukuran, jadi hampir semua angka di bawah ini **perkiraan** (sama artinya dengan "estimasi" di bagian lain): diambil dari
perbandingan dengan tinggi orang di foto, lalu disesuaikan dengan jarak tiang (±5 m di kedua bangunan). Sejak 2026-12-26 lantai dasar memakai **dua gaya**: perluasan Saudi pertama (cincin) dan sayap Raja Fahd; dasarnya `docs/RISET-INTERIOR-HARAM.md`.

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Lengkungan cincin (`ih_riwaq`) | modul berbentang 5,03, diregangkan ke jarak tiangnya (2,5 sampai 7,6); lancip; awal lengkung 5,9; puncak 8,15; tebal dinding 0,8; plafon 9,9 | perkiraan | Krem bergaris emas tua, dari foto [38] (haram-00, haram-01); 2.171 lengkungan |
| Balok datar cincin (`ih_balok`) | cokelat, selebar 1,4, setinggi 0,5 di bawah plafon; 713 buah | bentuk dari foto [38]; letak perkiraan | Di foto sebagian petak ke arah Ka'bah tidak berlengkung. Petak mana yang berbalok tidak diketahui; di permainan berselang-seling |
| Tiang ruang salat: batang | cincin: bulat garis tengah 0,66, persegi 0,70, tinggi sampai kapital 5,0. Sayap Raja Fahd: bulat 0,82, persegi 0,92, tinggi 4,30 (lantai atas 4,70) | sayap dari sumber, dibulatkan; tebal tiang cincin perkiraan | Sayap: bulat 0,81, persegi 0,93, tinggi 4,30 dan 4,70 [46]. Cincin: tinggi 5 m [66]; tebalnya dibandingkan dengan tinggi itu di foto [38] |
| Tiang ruang salat: alas | cincin: alas hitam persegi 1,0. Sayap: segi delapan selebar 1,34 setinggi 0,37 (pita tegak 0,17 berpelat emas, panel miring berbukaan segitiga), lalu satu gelung sampai 0,56; tiang persegi berkisi udara di puncaknya | bentuk dari foto dan sumber, ukuran perkiraan | [38] (haram-01, haram-05); [46]; saluran hawa dingin di kaki tiang [43] |
| Pintu bernomor sayap Raja Fahd: nomor dan letak | 22 pintu: 64 sampai 74, 84 sampai 94; selisih dari titik peta: 18 pintu dinding paling besar 0,8 m, kecuali Pintu 64 1,5 m (digeser dari sudut bangunan); 65, 66, 91 dan 92 di bangunan eskalator 2,0 sampai 5,2 m, karena letaknya mengikuti bukaan bangunan di permainan | nomor terverifikasi (peta terbuka), letak empat pintu eskalator **perkiraan** | docs/peta/gerbang-osm.json |
| Pintu bernomor sayap Raja Fahd: ukuran | bukaan 2,8 × 4,2; puncak lengkung 6,75; kanopi mulai 7,5, menonjol 1,6; satu petak dinding 4,5 | bentuk dari foto haram-26 dan haram-23, ukuran **perkiraan** | [38] |
| Lorong dari Pintu 65 dan 92 ke kaki eskalator | lebar 4,4, tinggi 4,6 | letak pintu dari peta, lorongnya **perkiraan** | docs/peta/gerbang-osm.json |
| Tiang bulat atau persegi | cincin: 969 bulat krem dan 680 persegi marmer kelabu; sayap: 537 bulat dan 154 persegi, semuanya putih; persegi di tepi susunan (kurang dari empat lengkungan) | penataan simulasi | Kedua jenis berdiri berdampingan di foto [38] dan disebut sumber [46], tetapi denahnya tidak ditemukan. Lantai atas semuanya bulat |
| Kepala tiang (`ih_kepala`, `ih_kepala5`) | cincin: kepala tiang 4,30 sampai 5,0, ceruk muqarnas 5,0 sampai 5,40, lalu ceruk kelabu tinggi dengan tiang kecil. Sayap: kepala tiang 3,49 sampai 4,30 bergaris emas, ceruk muqarnas 4,30 sampai 5,27. Keduanya: dua tingkat muqarnas di leher, pita zigzag, lima lengkung kecil tiap muka, ceruk tiga tingkat diapit gerigi; badan dan konsol sampai plafon 9,9 | tinggi awal dari sumber, sisanya perkiraan | [46][66]; bentuk dari foto [38] (haram-01, haram-03) |
| Kapital lantai atas (`ih_kapital`) | persegi, marmer putih; papan atas 1,4 × 1,4; muqarnas, zigzag, lima lengkung kecil dan ceruk tiga tingkat seperti lantai dasar; empat tiang kecil terpilin | perkiraan | Bentuk dari foto [38] (haram-03) |
| Plafon berpanel cincin | bukaan 3,59 × 3,59 di antara balok selebar 1,4; dalam 0,5; celah lampu di sekelilingnya | perkiraan | Celah lampu terlihat di foto [38] (haram-00) |
| Lengkung besar lorong gerbang | bentang antar-as pilar 12,4; pilar 1,2 × 1,1; awal 4,6; puncak 7,1; tiap ±18 m, mulai 14 m dari gerbang | perkiraan | 39 lengkung di lorong bebas tiang; dilewati bila pilarnya terlalu dekat tiang, fasilitas, tangga, atau tepi Mataf |
| Tiang ruang salat sayap Raja Fahd (lantai dasar) | 714 tiang pada kisi 5,0 yang searah sayap (sumbu panjang 55,84° dari timur); titik asal di tengah dua menara Gerbang Raja Fahd | modul dan arah dari sumber; geseran kisi perkiraan | Kisi lima meter [43]; arah dan garis luar sayap dari peta [42]; 1.453 tiang untuk dua lantai [41], jadi ±726 per lantai. Rinciannya di `docs/ARSITEKTUR-HARAM.md` |
| Modul fasad cincin bangunan lama | 15,1; empat belas sisi dibagi 3, 1, 5, 1, 3, 2, 6, 3, 3, 1, 3, 1, 5, 1 modul (38), lebar modul per sisi 14,8 sampai 15,8 | dari peta dan foto | Panjang sisi di peta kelipatan ±15,1 [42]; satu lengkung besar per modul terhitung di foto [45] |
| Tiang ruang salat bangunan lama | 1.649 tiang menurut aturan (175 di antaranya tiang sudut); lorong di balik dinding Mataf memakai pilar lebar, jadi di lantai dasar berdiri 1.433 dalam deret sejajar tiap sisi cincin; sepertiga modul fasad: sepanjang deret 4,93 sampai 5,26, antarderet 5,03; berhenti 3 m sebelum batas sayap | arah dari peta; jarak dari ukuran foto | Foto haram-00 memberi ±4,7 m (galat ±10%). Sebelumnya setengah modul, 761 tiang. Rincian di `docs/ARSITEKTUR-HARAM.md` "Langkah 2" |
| Lengkung besar lantai atas yang menghadap Mataf (`lengkung2`) | 38 buah; bentang antar-as 15,1; kaki 1,05 × 1,4; awal lengkung 3,6 dan puncak 9,6 di atas lantai atas; tinggi modul 11,2 | jumlah dan bentang dari peta dan foto; tinggi perkiraan | [42][45]. Sebelumnya bentang 9,0 |
| Tiang lantai atas bangunan lama | 164 tiang, menerus dari tiang lantai dasar, hanya di garis modul (tiap ±15 m ke dua arah) | perkiraan | Lantai atas diasumsikan berbentang tiga kali lantai dasar; belum bersumber |
| Lengkungan sayap Raja Fahd (`ih_riwaq5`) | bentang 5,0; hampir setengah lingkaran; awal lengkung 5,9; puncak 7,95; tebal dinding 0,84; plafon 9,9; 1.276 lengkungan | bentang dari sumber, sisanya perkiraan | Bentang dari [43]; bentuk dan warna putih dari foto [38] (haram-05) |
| Plafon berpanel sayap | bukaan 3,56 × 3,56 di antara balok selebar 1,4; dalam 0,5; berukir, tanpa celah lampu | perkiraan | Foto [38] (haram-03) |
| Pantulan lantai marmer ruang salat | celah lampu pada 0,60 sampai 0,70 setengah lebar petak; jari-jari tiang di peta 0,45 (cincin) dan 0,55 (sayap); alas tiang 0,45 | perkiraan | Kuat pantulan disetel dengan mata, bukan diukur; celah lampu mengikuti bukaan plafon 3,59 di atas |
| Lorong tengah sayap Raja Fahd | bebas tiang selebar 15 (tiga modul) di sumbu gerbang, sepanjang ±121; lampu gantung besar tiap 15 | perkiraan | Lebar aslinya belum bersumber |
| Lentera di sayap Raja Fahd | di tengah petak, tiap 15 (tiga petak) | penataan simulasi | |
| Tiga kubah atap sayap Raja Fahd | berderet sejajar fasad, berjarak 20; jari-jari 7,3; yang tengah di sumbu gerbang, 86,2 dari gerbang | dari peta, dibulatkan ke kisi (selisih paling besar 2,1) | Tiga bagian atap berbentuk kubah di peta: luas 158 sampai 174 m², alas 21, puncak 33 [42] |
| Bentuk luar tiga kubah itu | leher jari-jari 7,0 dengan 24 lengkung; alas segi delapan jari-jari 8,4; puncak 12 di atas atap (33) | puncak dari peta, jumlah lengkung dihitung dari foto udara 2019 (F3) | Ukuran leher, alas dan pita hiasnya **perkiraan** dari render F11 (`config/fahd.ts` `KUBAH_ATAP`) |
| Tiang lantai atas sayap Raja Fahd | 706 tiang, menerus dari kisi 5,0 lantai dasar; garis tengah 0,80; tinggi 11,15 | kisi dan ukuran batang dari sumber | Kisi lima meter [43]; delapan tiang di dalam dua petak kubah samping ditiadakan. Dua lantai 1.420 tiang; sumber menyebut 1.453 [41] |
| Lengkungan lantai atas sayap (`riwaq5a`) | bentang 5,0; awal lengkung 5,3; puncak 8,2; plafon 11,15 di atas lantai atas | bentang dari sumber; awal lengkung = tinggi tiang 4,70 [46] ditambah kapital 0,6; sisanya perkiraan | 1.280 lengkungan, plafon berpanel bentang 5 m |
| Petak kubah sayap Raja Fahd | tiga petak 15 × 15 (tiga modul) yang terbuka ke atas, bertiang dan berlengkung di tepinya | dari peta dan sumber | Garis tengah kubah ±15 di peta [42]; tiga modul ditutup kubah [43] |
| Sisi dalam kubah | tambur jari-jari 7,1, tinggi 3,0, dengan 32 jendela lengkung; peralihan bermuqarnas empat tingkat setinggi 1,9; puncak 10,0 di atas plafon lantai atas | jumlah jendela dari sumber, sisanya perkiraan | Tambur 32 jendela dan peralihan bermuqarnas [43]. Petak 15 × 15 dan tinggi kubah ±13 [46]. Motif bintang di cangkangnya karangan sendiri: foto berlisensi bebas dari bawah kubah tidak ditemukan |
| Eskalator dalam: letak | dua sisi Gerbang Raja Fahd, tiap sisi dua ruas lewat mezanin. Tepi mezanin 35 m dari sumbu gerbang; sumbu ruas pertama 15,1 (selatan) dan 16,5 (utara), ruas kedua 10,8 dan 12,4 m di dalam garis asal sayap | letak dari peta | OpenStreetMap way 948830322 sampai 948830338. Kakinya 44 m dari sumbu gerbang; di peta 50 m, karena kemiringan di permainan 30° |
| Eskalator dalam: isi | tiap ruas sepasang lajur selebar 1,3 (naik di kanan), sumbu lajur berjarak 1,6; miring 30°, panjang datar 9,1, naik 5,25; 4,5 detik | jumlah lajur dari peta, sisanya perkiraan | `lanes=2` di peta; 30° kemiringan baku eskalator |
| Eskalator dalam: bukaan lantai atas | 3,5 × 6,0 di atas ruas kedua, mulai dari titik tinggi bebas di bawah pelat tinggal 2,6; pagar setinggi 1,1 di tiga sisi | perkiraan | mengikuti bentuk eskalatornya; tiang dalam 1,35 m dari sumbu lajur ditiadakan |
| Mezanin Gerbang Raja Fahd | dua buah, di 5,25 dan 15,75; dari 27,1 sampai 35 m dari sumbu gerbang, dari dinding luar sampai 16,8 (selatan) dan 18,15 (utara) | letak dan tepi dari peta, tinggi **perkiraan** | `level=0.5` dan `1.5` di peta; tidak ada sumber yang menyebut tingginya, jadi dipakai tepat setengah lantai |
| Pintu 78 dan 80, tangga luarnya | pintu 4,0 × 3,6 di mezanin, 29,8 m dari sumbu gerbang; tangga siku selebar 2,6 m, miring 30°; bordes belok 1,05 (selatan) dan 2,1 (utara), bordes atas sampai 35,4 dan 35,6 m dari sumbu; badan pejal marmer abu-abu; tembok batu setinggi 1,05 | letak pintu dan denah siku dari peta; badan, tembok dan motif panelnya dari foto; lebar, kemiringan dan ukuran temboknya **perkiraan**. Tinggi bordes aslinya sekitar 3 m menurut foto; di sini 5,25 supaya sama dengan mezanin | node 6286957781 dan 8783651802; way 671342218 dan 948830408; foto F1 dan F2 di `RISET-TANGGA.md`. Sumbunya digeser ke luar 1,3 m (selatan) dan 4,3 m (utara) karena dinding sayap memotong garis peta |
| Tangga kiri Gerbang Raja Abdulaziz | tiga ruas selebar 2,0, miring 30°; bordes 0,9, 1,5 dan 2,9; pintu 1,9 × 2,7 di bordes atas (tertutup) | keberadaan, susunan ruas dan gayanya dari foto; tinggi bordes atas kira-kira 3 m dari foto; ukuran lain dan letak persis di dinding itu **perkiraan** | F5 dan F6 di `RISET-TANGGA.md`; `config/tanggaGerbang1.ts` |
| Fasad luar bangunan utama | dinding 21; petak jendela 5,6, masyrabiyah 9,0, pintu 4,5; pita 2,45–3,4, fris 14,4–16,0 | bentuk dari foto, ukuran dan susunan **perkiraan** | `docs/RISET-FASAD.md` |
| Portal gerbang tiga lengkung | 24 × 30; tiga pintu 3,7 × 5,2; tiang di ±2,35 dan ±7,05; puncak lengkung 12,8; bidang berlengkung selebar 17,7; pilar menonjol 3,5, bahunya 25; badan bawah menara sampai ±16,7, tinggi 24,4 | bentuk dari foto Gerbang 1 dan 79 (F6, F9, F10), ukuran **perkiraan**; Gerbang Umrah dan Al-Fath meniru bentuk itu | `docs/RISET-FASAD.md` |
| Gerbang batu kelabu muda (Al-Quds, Al-Hudaybiyah, Ajyad) | tinggi 21,5, menonjol 3,2; jarak lengkung 15,07; jari-jari 4,75, puncak 14,9; pintu tengah 9 × 5,3, pintu samping 4,2 × 5,3 | bentuk dari gambar F12, ukuran **perkiraan** | `docs/RISET-FASAD.md`, `config/haramGates.ts` (`BATU`) |
| Fasad Mas'a | tinggi 30; petak lengkung 9,85, lengkungnya selebar 7,1 setinggi 19,5; gerbang 17 dengan bukaan 10 × 8,6; bangunan naik 13 × 36,1 × 30 | jarak lengkung dan tata letak dari foto udara dan satelit 2019; hiasan dan ukuran lainnya **perkiraan** | `docs/RISET-FASAD.md` |
| Muka luar Mas'a: pembagian tinggi | alas 1,1; tiang garis tengah 1,04 (kaki 1,52) sampai 14,4; blok berbunga sampai 17,1; puncak lengkung 24; pita biru 24,8–26,4; tembok atap 26,9–29,2; menonjol 1,2 (tiang 1,8) dari garis dinding | dihitung dari gambar F12 dengan pembanding tinggi 30, **perkiraan** | `docs/RISET-FASAD.md`, `render/haram/masaaLuarGeo.ts` |
| Bab Ajyad (Pintu 3) | tiga pintu 3,4 × 3,7 di 10,5; dinding menerus 21; tritisan menonjol 2,2 | tanpa portal menurut foto udara 2019; pintunya **perkiraan** | `docs/RISET-FASAD.md` |
| Menara 89 m: pembagian tinggi | badan persegi 8,8 sampai 31; balkon 34,6 dan 66,3; kubah 78,4–83,2 | dihitung dari foto F5, galat beberapa persen; empat menara 137,5 m **perkiraan** | `docs/RISET-MENARA.md` |
| Jembatan Ajyad | 88 × 12 m, dari pelataran selatan ke Pintu 3 di 10,5; bagian mendatar 14 m di puncak, sisanya 1:7 (8,1°); dinding tepi 1,2; tiga baris tiang, bagian bawah pejal | panjang, lebar dan tujuannya dari dua berita 2015; pintunya di lantai satu menurut peta; bentuk dari foto udara 2019; arah persis (±15 m), dinding tepi, tiang dan ukuran pintunya **perkiraan** | B1, B2, F3, F4, P1 di `RISET-TANGGA.md`; `config/jembatanAjyad.ts` |
| Jalur timur Jembatan Ajyad | lebar 10, panjang ±281; melayang di 10,5, lalu turun 105 m (1:10) ke pelataran timur; tiang tiap ±15 | jalur, belokan dan lebarnya dari foto udara dan satelit 2019; tinggi, tempat turun dan tiang **perkiraan** | F3, F4 di `RISET-TANGGA.md`; `config/jalurAjyad.ts` |
| Ramp Syubaikah | lebar 6, panjang ±167; dua ruas miring 63 m (1:12), bordes di 5,25; mengitari bangunan eskalator utara ke pintu 4 m di 10,5 | denah, panjang dan lebarnya dari satelit 2019; ketinggian, tiang dan pintu **perkiraan** | F4 di `RISET-TANGGA.md`; `config/rampSyubaikah.ts` |
| Bangunan eskalator selatan | tapak 13,3 × 24,6 di luar dinding ujung selatan sayap, pusat (−84,7; 182,7); tinggi 25 | dari peta | Bagian bangunan "tangga listrik" 307 m², 25 m, tiga lantai [42]; di permainan kotak pembungkusnya (327 m²) |
| Bangunan eskalator utara | tapak 12,25 × 24,3 di luar dinding ujung utara sayap, pusat (−205,5; 0,0); tinggi 25 | dari peta | Tonjolan garis luar sayap di ujung utara [42]; "satu bangunan eskalator di utara dan satu di selatan" [44] |
| Jembatan bangunan eskalator | di lantai atas (10,5), panjang 7,3 (selatan) dan 5,8 (utara), lebar bersih 4,0, pintu 4,0 × 4,6 di sumbu tiga kubah | letak dari peta, dibulatkan | Leher ±6,5 m di peta [42], 2,3 m dari sumbu kubah; dibulatkan ke sumbu |
| Isi bangunan eskalator | empat lajur selebar 1,5 (dua naik, dua turun), miring 30°, panjang datar 18,2, naik 10,5; bordes 3,7; galeri 4,3 | perkiraan | Jumlah lajur dan susunannya tidak disebut sumber; 30° kemiringan baku eskalator. Aslinya tiga lantai (sampai atap) |
| Lantai cincin | papan catur ±1,68 (tiga bidang per jarak tiang): bidang krem berisi 3 × 3 ubin, selang-seling dengan marmer putih berurat berbingkai kelabu kehijauan dan bujur sangkar kecil di tengahnya | perkiraan | Susunan dan warna dari foto [38] (haram-00); ukuran petaknya ±1,7 m, ukuran foto |
| Lantai sayap Raja Fahd | marmer putih berurat tipis, lempeng 1 m searah kisi sayap | perkiraan | Foto [38] (haram-03, haram-05) |
| Karpet | lembar 4 × 1,2 dan 3 × 1,2, tebal 0,016; satu deret per saf, celah antarsaf 0,2 | ukuran lembar bersumber [63]; susunan dari foto 38 (haram-05), motif perkiraan | Akrilik 100%, tinggi bulu 14 mm, tebal 16 mm [39]. Warna: merah 1402–1434 H, hijau sejak 1434 H [39][40][64]. Model memakai hijau |
| Jarak saf dan lebar tempat salat | 1,4 dan 0,75 | perkiraan | Sudah dipakai sejak penataan area salat |
| Sekat area salat pria dan wanita | kisi kayu 2,4 × 1,65 × 0,1, celah 0,12; di saf kosong antara saf pria terakhir (ke-8) dan saf wanita pertama (ke-11) | penataan simulasi | Pembatas rendah dan kisi terlihat di foto [38]. Di lokasi area pria dan wanita diatur petugas dan bisa berubah; letak di permainan bukan denah resmi |
| Papan arah gantung | 3,6 × 1,0; tengahnya 4,3 dari lantai (Mas'a 4,9); tiga baris: Arab, Inggris, Indonesia; hijau tua bertulisan putih dan emas | perkiraan | Papan hijau bernomor pintu dan papan arah dua bahasa terlihat di foto [38]; isi papan ditulis ulang, bukan disalin |
| Nomor pintu | 1 (Raja Abdulaziz), 40 (Umrah), 79 (Raja Fahd) dan gerbang lain | lihat bagian Gerbang | Nomor dari pencocokan peta di bagian "Gerbang" di atas |
| Titik informasi | tiang papan 0,7 × 0,3 × 1,6; lima belas titik | penataan simulasi | Isinya (nama, fungsi, adab) belum ditinjau pembimbing; daftar ada di `docs/TINJAUAN.md` kode `F-info_…` |
| Pagar kaca Safa dan Marwah | panel 2,07 × 1,25; 1,6 di belakang titik Safa dan Marwah | perkiraan | Pagar kaca bertiang baja di depan batu Safa terlihat di foto [38] |
| Jalur kursi roda | tonggak tinggi 0,95, garis tengah ±0,24, tiap 6 m, 2,05 dari garis tengah; 18 m terakhir di tiap ujung dan tiap tempat menyeberang tanpa tonggak | berbeda dari aslinya | Di lokasi jalur kursi roda berpagar menerus [38]; tonggak dipakai supaya jamaah bisa menyeberang ke tempat minum dan gerbang. Jalan otomatis menyeberang tegak lurus lewat tengah celah (`bollardAim`), 0,9 dari deret tonggak |
| Lajur pejalan kaki | timur menuju Marwah, barat kembali ke Safa; lajur jalan otomatis pemain 5 dari garis tengah | penataan simulasi | Papan "Ke Marwah" dan arah satu jalur terlihat di foto [38]; pembagian sisi di permainan adalah rancangan |
| Zona muat interior | dipasang pada jarak 70, dilepas pada 90; berkas baru diunduh bila pemain kurang dari 45 dari bangunan | rancangan permainan | Lima zona: selatan, barat, utara, timur, Mas'a (`src/game/config/haramZones.ts`) |
| Lampu gantung cincin | cincin berjari-jari 1,5; lentera terluar 1,86; tinggi 2,72 dari plafon (lantai atas 1,3 kali) | taksiran dari foto 38 (haram-03, haram-11) | Tidak ada sumber ukuran. Enam belas lentera: di foto haram-11 terlihat empat belas, sepasang di tiap sambungan, dan pasangan di tepi atas terpotong. Jumlah dan letak lampu rancangan permainan |
| Kipas plafon | jari-jari 1,05; batang 1,9 dari plafon 9,2 | taksiran dari foto 38 (haram-01, haram-05) | Tidak ada sumber ukuran; letaknya di petak plafon yang tidak berlampu |
| Rak mushaf di tiang | lebar 0,62; tinggi 1,04–2,03 | taksiran dari foto 38 (haram-01) | Jumlah dan letak rancangan permainan |
| Kereta wadah air Zamzam | 2,54 × 0,66 × 1,02, lima wadah | taksiran dari foto 38 (haram-05) | Jumlah dan letak rancangan permainan |
| Pagar kuningan | panel 1,85 × 1,35, dua panel sederet | taksiran dari foto 38 (haram-05) | Jumlah dan letak rancangan permainan |

### Sumber

1. https://en.wikipedia.org/wiki/Kaaba (arsip 2016: https://webarchive.library.unt.edu/web/20161119121319/https://en.wikipedia.org/wiki/Kaaba)
2. https://www.newworldencyclopedia.org/entry/Kaabah
3. https://www.aljazeera.com/features/2026/5/25/whats-inside-the-kaaba-and-what-covers-it-the-story-of-the-kiswah
4. https://www.saudigazette.com.sa/article/623860
5. https://en.wikipedia.org/wiki/Kiswa, https://en.wikipedia.org/wiki/Sitara_(textile), https://trc-leiden.nl/trc-needles/individual-textiles-and-textile-types/religious-vestments-and-other-textiles/kiswa
6. https://www.arabnews.com/node/1897446/amp
7. https://saudipedia.com/en/the-black-stone
8. https://saudipedia.com/en/mizab-al-kaaba
9. https://en.wikishia.net/view/Hijr_Ismail_(a)
10. https://en.wikipedia.org/wiki/Hijr_Ismail
11. https://saudipedia.com/en/maqam-ibrahim, https://saudipedia.com/en/what-are-the-contents-of-maqam-ibrahim-pbuh
12. https://saudigazette.com.sa/article/167274
13. https://saudipedia.com/en/mataf-of-the-grand-mosque
14. https://houseofsaud.com/travel/masjid-al-haram-guide/
15. https://saudipedia.com/en/what-is-the-height-of-the-minarets-at-the-grand-mosque, https://saudipedia.com/en/grand-mosque
16. https://www.arabnews.com/node/2286491/amp
17. https://saudipedia.com/%D9%83%D9%85-%D9%8A%D8%A8%D9%84%D8%BA-%D8%B7%D9%88%D9%84-%D8%A7%D9%84%D9%85%D8%B3%D8%B9%D9%89%D8%9F
18. https://saudipedia.com/en/what-is-the-length-of-al-masa%22a, https://pep.gov.sa/en/news/555
19. https://archive-1446.islamqa.info/en/answers/109178
20. https://gulfnews.com/world/gulf/saudi/saudi-arabia-zamzam-water-containers-return-to-grand-mosque-in-mecca-1.82911120
21. https://www.arabnews.pk/node/2123431
22. https://www.umrahcore.com/id/haram-gates
23. OpenStreetMap (© kontributor OpenStreetMap, ODbL) lewat Overture Maps, rilis 2026-12-16.0: https://overturemaps.org
24. https://www.tensinet.com/index.php/projects-database/projects/4127, https://arabnews.com/node/1896291
25. https://saudipedia.com/en/jabal-al-rahmah
26. https://saudipedia.com/en/nimrah-mosque
27. https://saudipedia.com/en/al-mash%22ar-al-haram-mosque
28. https://saudipedia.com/en/timeline-of-the-development-stages-of-al-jamarat-bridge, https://bernama.com/en/news.php?id=2431557, https://www.worldhighways.com/wh1/feature/bridge-design-using-flow-modelling-techniques
29. https://saudipedia.com (menara Masjid Nabawi), https://www.al-jazirah.com (2020)
30. https://saudigazette.com.sa/article/641433
31. https://www.arabnews.com/node/1356691
32. https://www.tensinet.com/index.php/projects-database/projects/3761
33. https://en.wikipedia.org/wiki/Dhu_al-Hulayfah_Mosque
34. https://www.scottbrownrigg.com (Contrasting landscapes, Bandara Madinah)
35. https://www.tensinet.com/index.php/projects-database/projects/3859, https://www.som.com
36. https://www.daimlertruck.com (Mercedes-Benz Tourismo 15 RHD: 12.295 × 2.550 × 3.680 mm)
37. https://sketchfab.com/3d-models/masjid-al-haram-makkah-7d84e450db6240bd9add035640ba2005 (nuralam018; tidak bisa diunduh, tanpa lisensi terbuka, dijual di TurboSquid)
38. `referensi/interior/SUMBER.md`: foto Wikimedia Commons (CC BY dan CC BY-SA), dibuka 2026-12-23; dipakai sebagai rujukan bentuk dan warna saja
39. https://www.arabnews.pk/node/2062116 (karpet Dua Masjid Suci: akrilik 100%, tinggi bulu 14 mm, tebal 16 mm, merah lalu hijau); dibaca lewat kutipan hasil pencarian 2026-12-24
40. https://saudigazette.com.sa/article/525462 (30.000 karpet hijau Masjidil Haram); dibaca lewat kutipan hasil pencarian 2026-12-24
41. https://saudipedia.com/en/the-second-saudi-expansion-of-the-grand-mosque (1.453 tiang berlapis marmer, 56 eskalator); dibaca lewat kutipan hasil pencarian 2026-12-24
42. OpenStreetMap lewat Overture Maps rilis 2026-12-16.0 (bagian bangunan "توسعة الملك فهد", tiga bagian atap berbentuk kubah, menara); © kontributor OpenStreetMap, ODbL; diambil 2026-12-24
43. https://www.archnet.org/sites/3792 (halaman Masjid al-Haram: ruang salat perluasan Raja Fahd pada kisi lima meter); kisi hawa dingin di kaki tiang, peralihan kubah bermuqarnas, 32 jendela tambur; halaman dibuka 2026-12-26
44. https://www.spa.gov.sa/819824 (Kantor Berita Saudi: perluasan Raja Fahd punya satu bangunan eskalator di utara, satu di selatan, dan dua eskalator dalam; seluruhnya sembilan eskalator waktu itu; bangunannya serasi dengan perluasan pertama); halaman dibuka langsung 2026-12-24
45. Foto Wikimedia Commons "Great Mosque of Mecca1.jpg" (pembuat di data berkas: Yasser Bakhsh; dari Menara Jam, sekitar 2019), https://commons.wikimedia.org/wiki/File:Great_Mosque_of_Mecca1.jpg; dibuka 2026-12-24 hanya untuk menghitung lengkung fasad; lisensi belum dicocokkan di halaman berkasnya
46. https://www.al-jazirah.com/2001/20010923/ym60.htm dan https://www.al-jazirah.com/2008/20080925/ym1.htm (perluasan Raja Fahd: 492 tiang per lantai, tiang bulat 0,81 dan persegi 0,93, tinggi lantai 10, tiga kubah 15 × 15, fasad 20,96); halaman dibuka 2026-12-24
47. https://ar.wikipedia.org/wiki/توسعة_المسجد_الحرام (dua bangunan eskalator 375 m², dua kelompok eskalator dalam di kedua sisi pintu utama); halaman dibuka 2026-12-24
48. https://saudipedia.com/en/the-second-saudi-expansion-of-the-prophet%22s-mosque (perluasan Saudi kedua: 82.000 m², tinggi lantai dasar 12,55, 2.028 tiang berjarak 6 atau 18 m, 27 kubah geser bergaris tengah 18 m); halaman dibuka langsung 2026-12-24
49. https://ar.wikipedia.org/wiki/المسجد_النبوي (CC BY-SA; perluasan Saudi pertama 128 × 91 dengan 232 tiang; perluasan kedua: 2.104 tiang, awal lengkung 5,6, 27 petak 324 m², jari-jari kubah 7,35, puncak 3,55 di atas atap dan 16,65 di atas lantai, 12 payung halaman dalam); halaman dibuka langsung 2026-12-24
50. https://saudipedia.com/en/article/416/religion/the-prophet039s-mosque/the-first-saudi-expansion-of-the-prophets-mosque (perluasan Saudi pertama: 706 tiang, 232 di antaranya bermahkota kuningan, dua halaman); halaman dibuka langsung 2026-12-24
51. https://ar.wikipedia.org/wiki/الروضة_الشريفة (CC BY-SA; dari mimbar sampai kamar 53 hasta, sekitar 26,5 m); halaman dibuka 2026-12-24
52. https://ar.wikipedia.org/wiki/الحجرة_النبوية (CC BY-SA; pagar kuningan 16 m di utara dan selatan, 15 m di timur dan barat); halaman dibuka 2026-12-24
53. https://saudipedia.com/en/article/407/religion/the-prophet039s-mosque/the-prophets-mosque (Raudhah 26,5 m, 22 m yang terlihat, lebar 15 m; tiang berlapis marmer putih dengan pagar tembaga 2,5 m); halaman dibuka 2026-12-24
54. https://saudipedia.com/en/article/1584/religion/the-prophet039s-mosque/pillars-of-the-prophets-mosque (nama dan urutan tiang di Raudhah); halaman dibuka 2026-12-24
55. https://saudipedia.com/en/mihrab-of-the-prophet%E2%80%99s-mosque (letak Mihrab Nabawi, Sulaimani dan Utsmani); halaman dibuka 2026-12-24
56. https://madainproject.com/gates_of_masjid_an_nabawi dan halaman tiap gerbangnya (nomor gerbang; Bab al-Hijrah di dinding selatan perluasan kedua); dibaca lewat ringkasan hasil pencarian 2026-12-24, belum dibuka langsung
57. https://ar.wikipedia.org/wiki/الكعبة (CC BY-SA; syadzarwan dari marmer di tiga sisi dengan 41 gelang pengikat kain, tidak ada di bawah dinding pintu); halaman dibuka 2026-12-24
58. https://ar.wikipedia.org/wiki/كسوة_الكعبة (CC BY-SA; hizam 95 cm dalam 16 lembar, lingkaran di dalam persegi di sudut, qanadil, tirai pintu 7,5 × 4); halaman dibuka 2026-12-24
59. https://ar.wikipedia.org/wiki/حجر_إسماعيل (CC BY-SA; tiga lentera di atas dinding Hijr); halaman dibuka 2026-12-24
60. https://ar.wikipedia.org/wiki/الصفا_والمروة (CC BY-SA; tinggi lantai dasar Mas'a 11,75 dan lantai di atasnya 8,5; balkon bundar besar di ujung Safa dan yang lebih kecil di ujung Marwah; tiga pintu lantai satu di Marwah); halaman dibuka 2026-12-24
61. https://makkawi.azurewebsites.net/Article/741 (eskalator baru di kawasan Safa yang menghubungkan pelataran, lantai satu dan atap; enam lift Mataf–Mas'a; jembatan di Marwah pada lantai satu dan dua); halaman dibuka 2026-12-24
62. https://makkawi.azurewebsites.net/Article/784 dan https://makkawi.azurewebsites.net/Article/1846 (lift di tangga Al-Arqam dan Marwah; jembatan ke lantai satu); halaman dibuka 2026-12-24
63. https://sabq.org/article/-VVDKx4 (33.000 karpet buatan Saudi di Masjidil Haram; lembar 1,2 × 4 m dan 1,2 × 3 m, tebal 1,6 cm); dibaca lewat kutipan hasil pencarian 2026-12-25
64. https://www.almowaten.net/2017/07/ (berita 2017 berisi keterangan kepala bagian kebersihan dan karpet Masjidil Haram: empat tahap karpet merah 1402–1434 H, tahap kelima hijau sejak 1434 H); dibaca lewat kutipan hasil pencarian 2026-12-25
65. https://aawsat.com/node/4407911 (lengkung lancip berpusat dua, jarak tiang 5 m); halaman dibuka 2026-12-26. Jarak tiang bangunan lama di permainan sejak 2026-12-26 ±5,03: sumbernya tidak menyebut bagian bangunan yang mana
66. https://www.alwatanvoice.com/arabic/news/2008/12/12/133780.html (perluasan Saudi pertama: lantai dasar 10,5 m, lantai atas 9 m, basemen 3,5 m, tiang 5 m); halaman dibuka 2026-12-26
67. https://darululoom-deoband.com/arabicarticles/archives/414 (sayap Raja Fahd: basemen 4,30, lantai dasar 9,80, lantai atas 9,64 m); halaman dibuka 2026-12-26

## Interior Masjid Quba (dibaca 2026-12-26)

Bangunan 1986, arsitek Abdel-Wahed El-Wakil. Semua sumber di bawah sumber kedua (bukan gambar kerja arsitek); yang berbeda ditulis sebagai perbedaan. Angka dipakai di `src/game/config/quba.ts` dan `tools/rhino/interior.json` (modul `qb_*`).

| Benda | Ukuran atau bentuk | Keyakinan | Sumber |
|---|---|---|---|
| Sekat area shalat Quba dan Nabawi | kisi kayu 2,4 × 1,65, puncak 1,9 m; lorong utara Quba selebar 7,2 m | penataan simulasi | Area wanita Quba di utara, dikelilingi sekat, terbagi dua oleh lorong dari pintu utara ke halaman [Q1][Q2][Q3]; bahan dan ukuran sekat tidak disebut |
| Tapak | 53,4 × 92,6 m; halaman 29,2 × 29,2 m | peta dan gambar denah | OpenStreetMap [Q4]: sekitar 53 × 94 m (4.987 m²), halaman sekitar 31 × 31 m. Luas tertulis: 5.035 m² [Q5], 5.860 m² [Q1] |
| Kisi tiang | 5,84 m, sembilan petak; ruang shalat berkelompok empat tiang | dibaca dari gambar denah, ketelitian sekitar 0,2 m | [Q6] |
| Kubah besar | 6 (satu di depan mihrab lebih tinggi) | sumber sepakat | [Q1][Q5]; garis tengah 12 m [Q5] |
| Kubah kecil | 56, garis tengah 5,0 m | jumlah bersumber; garis tengah diskala dari gambar | 56 berdiameter 6 m [Q5], dan 56 pada gambar kiriman pemilik proyek [Q9]; 54 kubah seluruhnya [Q2]. Letak: 8 di sisi ruang kubah besar, 16 di sisi halaman, 32 di utara [Q9] |
| Tinggi | tembok 12,0; kubah kecil 14,6; kubah besar 20,1; kubah utama 26,1; menara 48 m | dibaca dari gambar tampak | [Q6]; menara 47 m [Q5]; kubah utama sekitar 25 m, lima lainnya sekitar 20 m [Q7] |
| Muka luar | batu kelabu sampai 6,3 m, putih sampai 10,95 m, mahkota tembok berlubang wajik 1,4 m; gerbang lengkung tiga, gapura utara maju 1,05 m, penopang mihrab maju 1,8 m; menara beralas 5,5 m di atas sudut bangunan | bentuk dan susunan dari gambar, ukuran perkiraan | [Q9], diskala dengan kisi tiang; dipakai di `src/game/config/qubaLuar.ts` |
| Halaman | marmer putih dan hitam dalam satu susunan 29,2 × 29,2 m: sudut bermedali persegi miring, panel gelap di tepi, persegi bersusun di tengah; kawat peneduh di atasnya, tendanya tidak digambar | susunan dari gambar, ukuran perkiraan | [Q10]. Perbedaan: [Q1][Q5] dan foto [Q8] menyebut marmer merah juga dan tenda kain peneduh; gambar pemilik tidak memperlihatkannya |
| Ruang shalat | tiang dan alas dinding granit kelabu, lengkung plester putih, pendentif dan kubah hijau dengan jalinan krem, pita hijau emas | bentuk dan warna dari foto dan gambar; ukuran perkiraan | [Q8][Q10] |
| Tepi selatan halaman | satu lengkung besar 10,9 m di tengah, puncak 11,1 m, diapit pasangan tiang di x ±5,93 dan ±8,45 m; tembok polos di atasnya sampai 13,6 m | susunan dari gambar, ukuran mengikuti kelompok tiang ruang shalat | [Q10] |
| Dinding kiblat | mihrab berbingkai marmer bertingkat 4,7 × 6,8 m, relung selebar 1,9 m dan setinggi 4,95 m; dua relung buta di kiri kanannya; sembilan bidang kaligrafi hijau emas di lengkung tengah, masih kosong | susunan dari gambar, ukuran perkiraan | [Q10] |
| Muqarnas mihrab | empat tingkat, tujuh sel, dari 3,30 sampai 4,55 m, tudung beralur sampai 4,90 m, tangkai gantung turun ke 2,83 m | susunan bertingkat dan tangkainya dari gambar; jumlah sel, tingkat dan ukuran perkiraan | [Q10]; angkanya di `UKUR` pada `tools/rhino/ukiran_quba.py` |
| Muqarnas gerbang dan balkon menara | gerbang: empat tingkat di atas ambang 6,3 m, tudung 14 alur sampai puncak lengkung tiga; balkon: konsol segi delapan tiga tingkat, setinggi 1,5 dan 1,2 m | susunan bertingkat, tangkai gantung dan tudung beralur dari gambar; jumlah sel dan ukuran perkiraan | [Q9][Q10]; angkanya di `UKUR` pada `tools/rhino/ukiran_lain.py` |
| Kepala tiang granit | tiga tingkat muqarnas, lima sel tiap muka, 4,02 sampai 4,74 m | bentuk dari gambar; di gambar selnya lebih kecil dan lebih banyak, disederhanakan supaya ringan | [Q10] |
| Mimbar | marmer putih, 1,5 × 3,5 m, lantai atas 3,1 m, atap di empat tiang 5,2 m, kubah bawang; di kanan (barat) mihrab | susunan dari gambar, ukuran perkiraan | [Q10] |
| Lampu gantung | dua lingkaran berpita kerawang hitam, garis tengah 2,4 dan 3,7 m, tabung kaca 0,72 m, kipas tiga bilah di tengah | bentuk dari gambar, ukuran perkiraan | [Q10]; foto [Q8] memperlihatkan lampu tiga cincin, dipakai sebelum 2026-12-31 |
| Lemari kayu tinggi | 1,52 × 3,3 × 0,46 m di sela pasangan tiang, 20 buah | letak di muka halaman dari gambar, sisanya perkiraan | [Q10] |
| Balkon kayu di utara | lantai 5,3 m, pagar 1,25 m, satu petak di belakang tepi halaman; hanya dilihat, tangganya belum ada | keberadaannya dari gambar, ukuran dan kedalamannya perkiraan | [Q10] |
| Karpet | merah bersulur dengan garis saf biru gelap, jalur tengah 3,5 m di sumbu mihrab | warna dan jalur dari gambar, motif buatan sendiri | [Q10]. Perbedaan: foto [Q8] memperlihatkan karpet krem berelung |
| Lebar tiang 0,96 m; pangkal lengkung 4,9 m; puncak lengkung 7,9 dan 11,1 m; ukuran lampu, jendela dan perabot | | perkiraan | diskala dari foto [Q8] |

- [Q1] Wikipedia, "Quba Mosque": https://en.wikipedia.org/wiki/Quba_Mosque
- [Q2] Madain Project, "Quba Mosque": https://madainproject.com/quba_mosque
- [Q3] Dunya Camileri, "Qubbah Mosque": https://dunyacamileri.blogspot.com/2012/01/qubbah-mosque-medina-saudi-arabia.html
- [Q4] OpenStreetMap, relasi 18051738 (© kontributor OpenStreetMap, ODbL): https://www.openstreetmap.org/relation/18051738
- [Q5] Saudipedia, "مسجد قباء": https://saudipedia.com/مسجد-قباء; angka yang sama di SPA: https://www.spa.gov.sa/N2064006
- [Q6] Denah, potongan dan tampak oleh Faisal Al-Abdullah, CC BY-SA 3.0 (hanya rujukan ukuran, gambarnya tidak dimuat permainan): https://commons.wikimedia.org/wiki/File:%D9%85%D8%B3%D8%AC%D8%AF_%D9%82%D8%A8%D8%A7%D8%A1_%D9%85%D9%82%D8%B7%D8%B901.jpg
- [Q7] Marefa, "مسجد قباء": https://www.marefa.org/مسجد_قباء
- [Q9] Gambar model 3D Masjid Quba kiriman pemilik proyek, 31 gambar (2026-12-31); dilihat saja, tidak disimpan
- [Q10] Gambar model 3D ruang dalam, halaman dan denah Masjid Quba kiriman pemilik proyek, 17 gambar (2026-12-31); dilihat saja, tidak disimpan. Ini gambar model, bukan foto, jadi yang berbeda dari foto [Q8] ditulis di atas
- [Q8] Foto di Wikimedia Commons, kategori Quba Mosque (dilihat saja, tidak disalin): https://commons.wikimedia.org/wiki/Category:Quba_Mosque

## Interior Masjid Nabawi (dibaca 2026-12-26)

Tidak ada gambar kerja arsitek yang terbaca. Yang bersumber ditulis sebagai bersumber; ukuran lain diskala dari foto dan **bukan ukuran bangunan sebenarnya**. Angka dipakai di `tools/rhino/interior.json` (modul `nd_*`) dan `src/game/config/madinah.ts`.

| Benda | Ukuran atau bentuk di model | Keyakinan | Sumber |
|---|---|---|---|
| Tiang perluasan Raja Fahd | bulat, garis tengah 0,8; awal lengkung 5,6 m; mahkota tumbuhan keemasan; kisi udara sejuk di umpak | awal lengkung, mahkota dan kisi bersumber; garis tengah dan umpak perkiraan | [M1]; jumlah tiang dan jarak 6 dan 18 m [M8] |
| Lengkung perluasan | batu belang biru sangat tua dan putih, 21 batu tiap lengkung, puncak 9 m | warna mengikuti gambar kiriman pemilik proyek (di foto terbaca hitam); jumlah dan puncak perkiraan | [M9] |
| Kubah geser dari dalam | 27 buah, petak 18 × 18 m; kayu berukir bergaris emas dan batu biru toska, di atas deret jendela kisi | jumlah dan petak bersumber; **bahan berbeda antar sumber** | lapis kayu maple, cedar Maroko dan amazonit [M3]; cedar utuh dengan pirus [M4]. Pola bintang 16 perkiraan |
| Lampu | lampu di kepala tiang dan lampu gantung bertingkat | keberadaan bersumber, jumlah di model berbeda | 307 lampu gantung dan 8.000 lampu tiang [M5]; di model 241 lampu gantung: 179 di perluasan, 62 di bagian Utsmani |
| Tiang bagian Utsmani | garis tengah 0,56; gelang kuningan di 2,5 m; tiang Raudhah berlapis marmer | gelang dan marmer bersumber; garis tengah perkiraan | [M1] |
| Kubah bagian Utsmani | 125 kubah, satu di tiap petak penuh, bukaan 4,4 m | **berbeda** | sumber menyebut 170 kubah [M6] |
| Pagar kamar makam | 16 × 15 m, dua belas petak; sisi kiblat berlubang bulat, sisi lain berkisi hijau | ukuran bersumber; pola, tinggi dan lubang perkiraan | [M2]: tembaga di sisi kiblat, besi berlapis tembaga di sisi lain. Beda bahan itu hanya digambar sebagai beda warna |
| Mimbar | 1,2 m lebar, 7,9 m tinggi; dua belas anak tangga, tiga di luar pintu dan sembilan di dalam; kubah kerucut di atas empat tiang | anak tangga, tiang dan pintu bersumber; ukuran perkiraan | [M7]. **Tahunnya berbeda**: 998 H [M13], 997 H di prasastinya menurut [M7] |
| Mihrab Nabawi, Sulaimani, Utsmani | 3,4 × 4,6; 3,6 × 3,8; panel 3,4 × 2,3 m di atas ceruk 2,7 m | perkiraan dari foto | letak [54][55]; bentuk [M9][M10] |
| Mukabbariyah | lantai 4,2 × 3,4 m setinggi 2,4 m di atas tiang | keberadaan dan ruang di bawahnya bersumber; ukuran perkiraan | [M11] |
| Dakkat al-Aghawat | 14,4 × 3,8 m, tinggi 0,5 m | tinggi bersumber; panjang dan lebar perkiraan | [M12] |
| Dinding kiblat | alas marmer, pita kaligrafi kosong, ubin biru | perkiraan dari foto | [M9] |

- [M1] Wikipedia bahasa Arab, "الروضة الشريفة": https://ar.wikipedia.org/wiki/الروضة_الشريفة
- [M2] Wikipedia bahasa Arab, "الحجرة النبوية": https://ar.wikipedia.org/wiki/الحجرة_النبوية
- [M3] SL Rasch, kubah geser: https://www.sl-rasch.com/?p=548
- [M4] Arab News: https://www.arabnews.pk/saudi-arabia/domes-of-prophets-mosque-unite-islamic-artistry-and-modern-engineering-3009050
- [M5] Okaz: https://www.okaz.com.sa/news/local/2200205
- [M6] Ensiklopedia Al Jazeera, "المسجد النبوي": https://www.ajnet.me/encyclopedia/2015/7/1/المسجد-النبوي
- [M7] IslamOnline, mimbar Nabawi: https://islamonline.net/123510
- [M8] Saudipedia, tiang Masjid Nabawi: https://saudipedia.com/en/article/1584/religion/the-prophet039s-mosque/pillars-of-the-prophets-mosque
- [M9] Foto di Wikimedia Commons (dilihat saja, tidak disalin): https://commons.wikimedia.org/wiki/Category:Al-Masjid_an-Nabawi
- [M10] Madain Project, mihrab: https://madainproject.com/mehrabs_of_masjid_al_nabawi
- [M11] Al-Watan, mukabbariyah: https://www.alwatan.com.sa/article/1105127
- [M12] Sabq, Dakkat al-Aghawat: https://sabq.org/article/9dvonPu
- [M13] Madain Project, mimbar: https://madainproject.com/minbar_of_the_prophet_%28masjid_al_nabawi%29

## Ka'bah, pelataran dan serambi Utsmani (2026-12-26)

Diukur dari foto di Wikimedia Commons (dilihat saja, tidak disalin); **bukan ukuran bangunan sebenarnya**. Ketelitian serambi sekitar 10 persen.

| Benda | Ukuran di model | Keyakinan |
|---|---|---|
| Garis saf pelataran | jarak 1,24 m, sekitar 34 lingkaran dari jari-jari 10,1 sampai 50,6 m, pusat (-0,15; -1,45) | diukur dari foto |
| Papan lantai pelataran | 0,54 sampai 0,58 × 1,24 m; pita saf 4,5 sampai 5 cm; nat lebar tiap enam papan | diukur dari foto |
| Tirai pintu Ka'bah | lebar 3,2 m | diukur dari foto; **sumber tertulis berbeda**: 3,5 dan 4 m |
| Serambi Utsmani | petak rata-rata 4,9 m, tiang 4,7 m, dinding 8,5 m, puncak mahkota 9,4 m, dalam 4,6 m | diukur dari foto; atap serambi lama 9,5 m di OpenStreetMap; dalamnya perkiraan |
| Pilar serambi | satu tiap tiga lengkung, tiga garis hitam | dari foto |

- Foto: "Courtyard of the Great Mosque of Mecca, Saudi Arabia (1)", "Kaaba Door", "The Door of the Holy Kaaba", "Kaaba at night in 2024", dan lainnya di https://commons.wikimedia.org/wiki/Category:Kaaba

## Lift, tangga dan eskalator Masjidil Haram (2026-12-26)

Letak dan selisihnya terhadap OpenStreetMap ada di `docs/PETA-LIFT-TANGGA.md`.

| Benda | Ukuran di model | Keyakinan |
|---|---|---|
| Tangga Gerbang Raja Fahd | dua ruas 11,7 m datar, naik 5,25 m per ruas, lebar 3,2 m, berbalik di mezanin | panjang dan letak dari peta; lebar, jumlah anak tangga dan tinggi mezanin perkiraan |
| Eskalator | miring 30°, lajur 1,5 m antar-as (dalam Gerbang Raja Fahd 1,6) | kemiringan baku; lainnya perkiraan |
| Lift | poros 3 × 3 m, pintu dua daun setinggi 2,3 m, kabin 2,5 × 2,5 × 2,7 m | perkiraan |

## Lantai atap Masjidil Haram (2026-12-26)

Tidak ditemukan denah atau luas atap yang bisa dirujuk. Yang bersumber hanya keberadaan layanan dan jalan naiknya.

| Benda | Ukuran di model | Keyakinan |
|---|---|---|
| Tinggi atap | 21 m | [P1] di `docs/ARSITEKTUR-HARAM.md` |
| Lajur kereta golf | lebar 7 m, sumbunya 14 m dari tepi dalam atap, satu putaran mengikuti bentuk tepi itu | keberadaan layanan bersumber; letak dan lebar **perkiraan** |
| Kereta golf | 1,5 × 5,2 × 2,05 m, lima baris bangku | kapasitas 10 orang bersumber; ukuran dan bentuk **perkiraan** |
| Loket tiket | 3 × 2,4 × 2,9 m, di ujung parkir kereta sisi selatan | tiket dijual di atap menurut sumber; letak dan bentuk **perkiraan** |
| Penaungan di atas tangga dan eskalator | 5 × 9 m, puncak 3,9 m | **rancangan simulasi** |
| Garis awal putaran | searah Hajar Aswad dari Ka'bah | arahnya dihitung dari letak Hajar Aswad; penanda di atap **rancangan simulasi** |

- Kereta golf tawaf di atap (50 kereta, 10 orang per kereta, pukul 16.00 sampai 04.00, tiket di atap): https://www.saudigazette.com.sa/article/641504 dan https://www.okaz.com.sa/ampArticle/2158099, dibuka 2026-12-26
- Atap disiapkan untuk jamaah dengan eskalator dan lift: https://saudigazette.com.sa/article/619456, dibuka 2026-12-26

## Lantai Mataf Masjidil Haram (2026-12-26)

Tingkat dan hubungannya bersumber (`docs/ARSITEKTUR-HARAM.md`, bagian "Lantai Mataf"); **tidak ada sumber yang menyebut tingginya dalam meter**.

| Benda | Ukuran di model | Keyakinan |
|---|---|---|
| Basemen sayap Raja Fahd | 18.011 m², tinggi 4,30 m; tangga luar lebar 6,6 m; pintu 1,9 × 3,0 m | luas dan tinggi dari Saudipedia; letak pintu dan tangga dari peta; ukuran lain **perkiraan** (`config/basemenFahd.ts`). Tembok batu setinggi 1,05 m di tiga sisi lubang tangganya **perkiraan**: gayanya mengikuti tangga Pintu 80 di sebelahnya, belum ada foto dekatnya |
| Jembatan pendek jalur Ajyad | panjang ±13 m, lebar 5,2 m, pintu 4 × 4,6 m, setinggi lantai atas | letak dari foto udara 2019; ukurannya **perkiraan** (`config/jembatanPendek.ts`) |
| Tempat minum pelataran barat | panjang 9,1 m, dalam 1,1 m, bibir 1,12 m, sandaran keran 1,5 m, pijakan 0,28 m; 7 bintang, keran tiap ±0,59 m | **perkiraan** dari satu foto (F1 di `docs/RISET-TANGGA.md`) dengan tinggi orang sebagai penggaris (`config/tempatMinum.ts`) |
| Beda tinggi pelataran dan lantai dasar | 4,9 m (`MATAF_DROP`) | **perkiraan**: basemen sayap Raja Fahd 4,30 m ditambah pelat 0,6 m |
| Lorong di sekeliling pelataran | tinggi bersih 4,3 m, batas luar 18 m di luar garis serambi | **perkiraan** |
| Tangga lorong gerbang | lebar 5 m, naik 4,9 m, panjang datar 13,7 sampai 14,6 m | panjang dan letak dari peta; lebar **perkiraan** |
| Tangga dan eskalator lingkar luar | tangga 3,2 m; eskalator 30° | letak dari peta; lebar, kemiringan dan arah eskalator **perkiraan** |
| Tiang `lm_tiang` | 0,84 m persegi, umpak 1,1 m, tinggi 4,3 m | **perkiraan** |
| Dinding lengkung tepi Mataf (`config/dindingMataf.ts`) | petak ±15,1 (10–18,3); pilar 3,0 × 1,5; awal lengkung 3,4 dan puncak 9,15 di atas lantai dasar; balok −0,9 sampai 0,95; talang menjorok 1,9 | jarak dari foto udara 2019 (F3); sisanya **perkiraan** dari F11 |
| Toilet pelataran utara (`config/pelataranUtara.ts`) | sebelas bangunan, 10,8–13,6 × 18–22, tinggi 2,5 | peta; bentuknya **perkiraan** |
| Dinding `lm_dinding` | petak 4,9 m, relung 2,9 × 3,2 m | **rancangan simulasi** |

## Layanan lansia, difabel dan wanita di Masjidil Haram (2026-12-27)

Sumber hanya menyebut keberadaan dan pintunya (`docs/RISET-INTERIOR-HARAM.md`, temuan 4). Semua ukuran di bawah **perkiraan**.

| Benda | Ukuran di model |
|---|---|
| Ruang salat wanita | 15 × 10 m, sekat kisi per panel 2,5 m |
| Tempat wudu atap | 12,5 × 10 m; deret keran `at_wudu` 7,2 × 2,45 × 1,15 m, 6 keran per muka |
| Kereta listrik `at_listrik` | 0,74 × 1,4 × 1,08 m |
| Kursi salat `at_kursi` | 0,46 × 0,52 × 0,84 m |

## Isi ruang Perluasan Raja Abdullah (2026-12-27)

Halaman sumbernya tidak bisa dibuka dari mesin kerja; keempatnya **dibaca lewat ringkasan hasil pencarian, belum dibuka**. Yang dipakai hanya keterangan bahwa benda-benda ini ada di gedung utara. Letaknya **penataan simulasi**.

| Benda | Ukuran di model | Keyakinan |
|---|---|---|
| Area karpet | empat area, lebar ±38 m, 14 saf berjarak 1,4 m | **rancangan simulasi** |
| Area karpet lantai atas | empat area, lebar ±24 m, 14 saf berjarak 1,4 m | **rancangan simulasi** |
| Lembar karpet | sama dengan bangunan utama: 4 × 1,2 m dan 3 × 1,2 m | bersumber [63] |
| Sekat, rak mushaf, wadah Zamzam, papan | modul yang sama dengan bangunan utama | **perkiraan** |

- Sekitar 25.000 karpet, 17.000 wadah Zamzam, 120 ruang salat dan 28 lift di gedung ini (2025): https://slaati.com/2025/03/05/p2648054.html dan https://www.okaz.com.sa/ampArticle/2108777
- Karpet, mushaf, wadah Zamzam dan kereta listrik disiapkan pengelola: https://www.al-madina.com/article/891931/ dan https://saudigazette.com.sa/article/614119

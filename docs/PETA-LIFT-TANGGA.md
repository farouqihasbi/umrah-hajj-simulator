# Peta lift, tangga dan eskalator Masjidil Haram

Tahap "Lift dan tangga" (2026-12-26), cabang `claude/lift-tangga`; tingkat atap ditambahkan di cabang `claude/lantai-atap`, jalan turun ke Mataf di cabang `claude/lantai-mataf`.

![Peta](peta/lift-tangga.svg)

Gambar dibuat dari angka, bukan digambar tangan: `bun tools/peta/lift_tangga.ts` membaca tata letak permainan (`src/game/config/`) dan
titik OpenStreetMap di `docs/peta/lift-tangga-osm.json`. Jalankan lagi sesudah tata letak berubah.

**Alat belajar**, bukan peta evakuasi atau petunjuk resmi pengelola masjid.

## Sumber

| Sumber | Isi | Cara dibaca |
|---|---|---|
| © kontributor OpenStreetMap, ODbL 1.0, https://www.openstreetmap.org/copyright | 10 lift, 69 ruas tangga, 44 lajur eskalator di masjid dan sekitarnya | diunduh lewat Overpass 2026-12-26; hanya letak, jenis, nama dan tingkat yang disimpan |
| Sumber letak gerbang dan bangunan | lihat `docs/ARSITEKTUR-HARAM.md`, bagian "Lift dan eskalator" | dibaca 2026-12-24 |

OpenStreetMap diisi sukarelawan. Titiknya **belum dicocokkan dengan denah resmi atau foto lapangan**, dan tidak ada titik lift di dalam bangunan utama.

## Yang dibangun

Koordinat dalam meter dari Ka'bah (x ke timur, z ke selatan). "Selisih" = jarak titik tengah benda di permainan ke titik tengah pasangannya di OpenStreetMap.

| No. | Tempat | Isi di permainan | Letak | Selisih | Keyakinan |
|---|---|---|---|---|---|
| 1 | Gerbang Raja Fahd, tangga selatan dan utara | dua ruas berbalik di mezanin (5,25 m, perkiraan), lantai dasar ke lantai atas | (−198; 149) dan (−222; 114) | 0,4 sampai 0,8 | letak dari peta; lebar 3,2 m **perkiraan** |
| 1 | Gerbang Raja Fahd, eskalator dalam selatan dan utara | dua ruas per sisi lewat mezanin, tiap ruas sepasang lajur naik dan turun | (−183; 166) dan (−231; 93) | ujung di mezanin di bawah 1,1; kaki 6 | sumbu, arah dan jumlah ruas dari peta; di peta kakinya 50 m dari sumbu gerbang, di permainan 44 m |
| 1 | Pintu 78 dan 80 dengan tangga luarnya | satu tangga siku di tiap sisi: ruas pendek, bordes belok, ruas panjang sejajar dinding, dari pelataran ke mezanin | 30 m di utara dan selatan sumbu gerbang | pintu di bawah 2; ujung atas tangga 1,2 (selatan) dan 1,7 (utara) sepanjang fasad; sumbunya 1,3 dan 4,3 ke luar | denah dari peta, badan pejal dan tembok batunya dari foto (`RISET-TANGGA.md`); digeser ke luar karena dinding sayap; lebar dan kemiringan **perkiraan** |
| 1 | Jembatan Ajyad | ramp 88 × 12 m dari pelataran selatan ke Pintu 3 di lantai atas | (21; 159) sampai (29; 247) | pintu 1 | ukuran dari berita, pintu dari peta, arah dari satelit **±15 m** |
| 1 | Gerbang Raja Fahd, tangga dan eskalator ke atap | bertumpuk di atas yang di bawahnya, dari lantai atas (10,5 m) ke atap (21 m) | sama dengan dua baris di atas | sama | peta mencatat ruas tingkat 1 ke 2 di tempat yang sama; tinggi mezanin atas 15,75 m **perkiraan** |
| 1 | Gerbang Raja Fahd, lift | satu lift, lantai dasar, lantai atas dan atap | (−195; 134) | tidak ada titik | **perkiraan**: ditaruh dekat tangga supaya kursi roda punya jalan naik di gerbang yang sama |
| 2 | Bangunan eskalator selatan dan utara | empat lajur per bangunan | (−85; 185) dan (−208; −1) | selatan 0,6 sampai 3,7; utara tanpa titik eskalator | tapak bangunan dari peta |
| 3 | Lift barat | satu lift (lantai Mataf, dasar, atas) | (−90; 23) | tidak ada pasangan | **penempatan simulasi**, dipertahankan karena ini jalan kursi roda ke Mataf |
| 4 | Gerbang 16 Al-Arqam | sepasang eskalator dan satu lift ke lantai satu Mas'a | eskalator (152; −13), lift (155; −23) | muka masuk di bawah 3; lift ±16 (sejak 2026-12-27 bangunannya digeser 16 m ke utara, lihat `docs/ARSITEKTUR-HARAM.md`) | titik gerbang dari sumber gerbang |
| 5 | Marwah, Gerbang 25 | tangga dan satu lift ke lantai satu Mas'a | tangga (120; −290), lift (126; −281) | lift 19,5 | sumber **berbeda**, lihat bawah |
| 8 | Lima lorong gerbang (Umrah, Al-Quds, Al-Fath, Raja Fahd, Raja Abdulaziz), tangga ke lantai Mataf | satu tangga lurus per lorong, selebar 5 m | di sumbu tiap lorong, 6 sampai 20 m dari tepi Mataf | 0 (garisnya disalin dari peta) | letak dan panjang dari peta; tinggi 4,9 m dan lebar **perkiraan** |
| 8 | Lingkar luar Mataf | 16 tangga dan 8 eskalator ke lantai Mataf | kakinya 13 m di luar garis serambi | 0 untuk tangga; eskalator dipusatkan di garis peta | letak dari peta; arah jalan eskalator dan kemiringan 30° **perkiraan** |
| 8 | Lorong timur ke arah Mas'a | satu tangga, dua eskalator, satu lift | (77; 0) dan (75; 13) | tidak ada titik | **penempatan simulasi**: peta tidak menggambar apa pun di sisi ini |

**Dihapus 2026-12-31** atas permintaan pemilik: "Tangga teras barat" (−76,5; 20,5→37,5) dan "Ramp ruang salat barat" (−166,5→−93; 31,5). Keduanya karangan sejak awal: di OpenStreetMap (Overpass 2026-12-26, dan garis tangganya diperiksa lagi di Overture rilis 2026-12-16) tidak ada apa pun dalam 14 m dari tangga itu. Yang turun dari teras memakai eskalator atau tangga Gerbang Raja Fahd; kursi roda memakai lift.

Pemeriksaan semua ruas pada tanggal yang sama: 82 dari 99 tangga, ramp dan lajur eskalator cocok dengan peta (selisih di bawah 8 m), 12 dari foto, berita atau perkiraan, 5 karangan (dua yang dihapus ini, dan satu tangga serta dua eskalator di lorong timur). Peta interaktif resmi (explorer.gph.gov.sa, alharamain.gov.sa) tidak bisa dibuka dari lingkungan kerja, jadi belum dibandingkan.

## Yang ada di peta tetapi belum dibangun

| No. | Tempat | Kenapa belum |
|---|---|---|
| 6 | Delapan lift di halaman luar sisi barat dan utara | menuju tingkat bawah tanah atau jembatan yang belum ada di permainan |
| 7 | Eskalator dan tangga di dalam Perluasan Raja Abdullah | bagian dalam gedung itu masih tertutup di permainan |
| tanpa nomor | Sepuluh ruas −1 ke 0 lain: dua di gerbang Raja Fahd (`w948830311`, `w948830313`; **sudah dibuat** bersama basemen sayapnya), tiga di luar lingkar Mataf (`w949057281`, `w949057283`, `w949057303`), lima di halaman luar dan timur Mas'a (`w671032959`, `w671032960`, `w671033503`, `w671033504`, `w671039892`) | turun ke basemen di luar lorong lantai Mataf; bagian basemen itu belum dibuat |
| tanpa nomor | Lift, tangga dan eskalator lain di sisi timur Mas'a, jembatan, dan ruas ke lantai dua serta atap Mas'a | tingkat tujuannya belum ada |
| tanpa nomor | Jalan naik ke atap dari Ajyad, Gerbang Raja Abdulaziz dan Gerbang Umrah | disebut sumber berita, tetapi letak tepatnya belum ditemukan |

## Perbedaan sumber: Marwah

Titik lift Marwah di OpenStreetMap berada 19,5 m di selatan lift permainan. Bangunannya sempat digeser mengikuti titik itu, tetapi pintunya jadi terpotong
tiang dan titik Gerbang 25 dari sumber gerbang tertinggal jauh di luar pintu masuk. Bangunan dikembalikan ke letak semula. Foto lapangan atau denah resmi
diperlukan untuk memutuskan.

## Bentuk

Dua belas modul NURBS dihitung Rhino 9 lewat Grasshopper (`tools/rhino/interior.py`, jenis 46 sampai 56, angka di `interior.json` dengan awalan `vt_`), dirakit
`tools/blender/build_vertikal_haram.py` menjadi `vertikal_haram.glb` (188 KB, tiga tingkat detail). `src/game/data/haramVertikal.ts` menata modulnya.

| Ukuran | Nilai | Dasar |
|---|---|---|
| Anak tangga | pijakan 0,30 sampai 0,39; tinggi 0,16 sampai 0,20 | tinggi dibagi rata dari 10,5 m; **perkiraan** ukuran lazim |
| Eskalator | miring 30°, lajur 1,5 m antar-as, pegangan karet setinggi 1 m | kemiringan baku; ukuran lain **perkiraan** |
| Poros lift | 3,0 × 3,0 m, pintu geser dua daun setinggi 2,3 m | **perkiraan** |
| Ragam hias pintu lift, pagar kuningan, tiang marmer | bintang delapan, baluster puntir, bola kuningan | **rancangan simulasi**, bukan salinan foto |

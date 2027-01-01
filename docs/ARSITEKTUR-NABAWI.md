# Arsitektur Masjid Nabawi: telaah sumber dan rencana pembangunan ulang

Dokumen ini mencatat apa yang diketahui tentang bangunan Masjid Nabawi dari sumber yang bisa dibuka, perbandingannya dengan model di
permainan, dan urutan pembangunan ulangnya. Satuan meter; +X timur, +Z selatan; titik acuan peta 24,4672 LU, 39,6111 BT (sama dengan
`src/game/config/madinah.ts`). Angka tanpa sumber ditandai **perkiraan**. Kawasan makam hanya dilihat dari luar (aturan pemilik proyek).

Ditulis 2026-12-24 di cabang `claude/nabawi-arsitektur-asli`.

## Sumber

| Kode | Sumber | Cara dibaca |
|---|---|---|
| P1 | OpenStreetMap (© kontributor OpenStreetMap, ODbL) lewat Overture Maps rilis 2026-12-16.0 | diunduh 2026-12-23: 843 benda di sekitar masjid; garis luar bangunan 118 titik, dua halaman dalam, Raudhah, kamar makam, Kubah Hijau, sepuluh menara, empat bangunan eskalator, gerbang halaman, tiga belas bangunan layanan bernomor |
| N1 | Saudipedia, "The Second Saudi Expansion of the Prophet's Mosque" https://saudipedia.com/en/the-second-saudi-expansion-of-the-prophet%22s-mosque | halaman dibuka langsung 2026-12-24 |
| N2 | Saudipedia, "The First Saudi Expansion of the Prophet's Mosque" https://saudipedia.com/en/article/416/religion/the-prophet039s-mosque/the-first-saudi-expansion-of-the-prophets-mosque | halaman dibuka langsung 2026-12-24 |
| N3 | Saudipedia, "The Minarets of the Prophet's Mosque" https://saudipedia.com/en/article/2568/religion/the-prophet039s-mosque/the-minarets-of-the-prophets-mosque | halaman dibuka langsung 2026-12-24 |
| N4 | Saudipedia, "Courtyards of the Prophet's Mosque" https://saudipedia.com/en/article/1641/religion/the-prophet039s-mosque/courtyards-of-the-prophets-mosque | halaman dibuka langsung 2026-12-24 |
| N5 | Saudipedia, "The Prophet's Mosque" https://saudipedia.com/en/article/407/religion/the-prophet039s-mosque/the-prophets-mosque | halaman dibuka langsung 2026-12-24 |
| W2 | Wikipedia bahasa Arab, "المسجد النبوي" https://ar.wikipedia.org/wiki/المسجد_النبوي (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| N6 | Saudipedia, "Pillars of the Prophet's Mosque" https://saudipedia.com/en/article/1584/religion/the-prophet039s-mosque/pillars-of-the-prophets-mosque | halaman dibuka langsung 2026-12-24 |
| N7 | Saudipedia, "Mihrab of the Prophet's Mosque" https://saudipedia.com/en/mihrab-of-the-prophet%E2%80%99s-mosque | halaman dibuka langsung 2026-12-24 |
| N8 | Saudipedia, "The Pulpit of Prophet Muhammad (PBUH)" https://saudipedia.com/en/the-pulpit-of-prophet-muhammed-pbuh | dibaca lewat ringkasan hasil pencarian 2026-12-24; tidak ada ukuran yang diambil darinya |
| W3 | Wikipedia bahasa Arab, "الروضة الشريفة" https://ar.wikipedia.org/wiki/الروضة_الشريفة (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| W4 | Wikipedia bahasa Arab, "الحجرة النبوية" https://ar.wikipedia.org/wiki/الحجرة_النبوية (CC BY-SA) | halaman dibuka langsung 2026-12-24 |
| M1 | Madain Project, "Gates of Masjid an-Nabawi" https://madainproject.com/gates_of_masjid_an_nabawi dan halaman tiap gerbang | dibaca lewat ringkasan hasil pencarian 2026-12-24 (nomor gerbang 3, 4, 39, 40, 41); belum dibuka langsung |
| T2 | Enam model 3D berbayar di TurboSquid, tautan dari pemilik proyek 2026-12-24: Masjid Nabawi (2285285), payung (2380022), menara (2352555), Raudhah (1516818), Ka'bah (1111981), Abraj Al-Bait (1080484) | **belum terbaca** (halaman menolak pembukaan otomatis); pemilik proyek memilih memakainya sebagai acuan bentuk saja, lewat tangkapan layar yang menyusul |
| J2 | Harian Al-Jazirah, 25-09-2008 https://www.al-jazirah.com/2008/20080925/ym1.htm | halaman dibuka langsung 2026-12-24 |
| T1 | Model 3D berbayar "Masjid Nabawi" di TurboSquid (nomor 717820), tautan dari pemilik proyek https://www.turbosquid.com/3d-models/masjid-nabawi-717820 | **belum terbaca**: situsnya sudah diizinkan pemilik proyek 2026-12-24, tetapi halamannya menolak pembukaan otomatis (pemeriksaan "bukan robot"), jadi isinya belum terlihat. Statusnya sama dengan model Sketchfab di `docs/LISENSI-ASET.md`: acuan bentuk saja; mesh, tekstur dan gambarnya tidak disalin |

Sumber lama `docs/UKURAN.md` [29] sampai [32] (menara, kubah geser, payung) tetap berlaku; yang berbeda dicatat di bawah.

## Yang diketahui tentang bangunannya

- **Tiga lapis bangunan.** Di selatan, bangunan Utsmani (pemugaran Sultan Abdul Majid, 1849 sampai 1860): yang tersisa bagian kiblat, beratap kubah-kubah berlapis timah; yang tertinggi Kubah Hijau, lalu kubah mihrab Utsmani, lalu kubah Bab as-Salam [W2]. Di utaranya **perluasan Saudi pertama** (1951 sampai 1955): bangunan persegi panjang **128 × 91**, plafon berpetak setinggi **12,55**, lengkung lancip, warna putih dengan sedikit merah dan hitam; 706 tiang bulat, 232 di antaranya berkapital kuningan; 44 jendela; empat belas riwaq dan **dua halaman terbuka**; dua menara di sudut timur laut dan barat laut [W2][N2]. Di sekelilingnya, di timur, barat dan utara, **perluasan Saudi kedua** (Raja Fahd, 1985 sampai 1994) [N1][W2].
- **Luas.** Bangunan lama 16.326 atau 16.327 m²; perluasan kedua 82.000 m²; seluruhnya 98.326 m² [N1][N2]. **Di peta**: garis luar 98.094 m²; bagian tengah-selatan selebar 94,9 (x −44,3 sampai 50,6) dan sepanjang 175,4 (z −190 sampai −14,6) seluas 16.605 m²; sisanya 81.489 m² [P1]. Ketiganya cocok dengan sumber dalam 2%.
- **Perluasan kedua, lantai dasar**: tinggi **12,55**; basemen layanan setinggi 4 seluas lantai dasar; tiang berlapis marmer putih, tinggi sampai awal lengkung **5,6**, berkapital tembaga berisi pengeras suara, beralas marmer dengan kisi pendingin udara; **jarak tiang 6 m atau 18 m** [N1][W2]. Jumlah tiang **2.028** [N1] atau **2.104** [W2]. Dinding ganda, masing-masing 0,30, dengan rongga di antaranya; dinding luar berlapis granit [W2].
- **Kubah geser**: 27 halaman terbuka, masing-masing **18 × 18** (324 m²), ditutup kubah yang bergeser di rel atap; jari-jari dalam **7,35**; puncak **3,55** di atas atap dan **16,65** di atas lantai dasar; 80 ton [W2][N1].
- **Uji silang kisi**: titik kisi 6 m di dalam garis luar sayap (1 m dari dinding) berjumlah 2.220 sampai 2.234. Dikurangi empat titik di tengah tiap petak kubah (27 × 4) menjadi ±2.120; sumber menyebut 2.104 dan 2.028. Kisi 6 m dan petak kubah 18 m jadi saling menguatkan.
- **Pintu perluasan kedua**: tujuh gerbang utama di utara, timur dan barat, masing-masing lima pintu berjajar ditambah dua pintu samping; dua gerbang utama di sisi selatan perluasan, masing-masing tiga pintu; sepuluh pintu samping; dua belas pintu eskalator ke atap; 18 tangga; enam bangunan eskalator berisi 24 eskalator [N1]. Seluruhnya 41 jalan masuk dan 85 daun pintu; daun pintu kayu berlapis perunggu selebar 3 dan setinggi 6 [W2]. **Gerbang Raja Fahd** di tengah sisi utara, di bawah tujuh kubah, diapit dua menara [N1].
- **Menara**: sepuluh. Enam dari perluasan kedua setinggi 104 (103,89 dengan bulan sabit [W2]; "±105" [N1]): empat di sudut perluasan, dua mengapit Gerbang Raja Fahd; lima tingkat (alas persegi 5 m, segi delapan, silinder garis tengah 5 setinggi 18, leher garis tengah 4,5 setinggi 15, tingkat atas 15, bulan sabit 6) [N3]. Empat menara lama setinggi 70 [N3] atau 72 [W2][J2]; N5 menyebut menara tenggara 60. Peta menandai keempatnya 70 [P1].
- **Halaman dalam dan payungnya**: di halaman persegi panjang di utara bangunan Utsmani terpasang **12 payung** [W2]. Di peta dua halaman itu 53,8 × 37,1 dan 51,8 × 37,5 [P1].
- **Pelataran luar**: 235.000 m² di utara, barat dan selatan; pagar sepanjang 2.270; 151 tiang lampu berlapis granit; pelataran timur 37.000 m² ditambahkan kemudian [W2][N4]. 250 payung (182 ditambah 68 di timur); tinggi 14,40 dan 15,30, tertutup 21,70 [W2]. Lima belas bangunan layanan empat lantai menghubungkan parkir bawah tanah dengan pelataran lewat eskalator [W2]; di peta terlihat tiga belas bangunan layanan bernomor 211 sampai 235 [P1].
- **Kubah Hijau**: tinggi 8,88 [W2]; tapak 16,7 × 16,4 di peta, berpusat di (35,1; −40,5) [P1]. Persegi di bawah, segi delapan di atas [N5].
- **Bangunan eskalator di peta**: empat, menempel di sisi dalam dinding barat dan timur: (−170,5; −77,7), (−189,4; −180,0), (178,0; −75,6), (201,3; −177,7) [P1]. Sumber menyebut enam [N1].

### Perbedaan antarsumber (dicatat apa adanya)

| Hal | Sumber A | Sumber B |
|---|---|---|
| Jumlah tiang perluasan kedua | 2.028 [N1] | 2.104 [W2] |
| "170 kubah" | kubah datar perluasan Saudi pertama [N2] | kubah berlapis timah di seluruh atap bangunan Abdul Majid [W2] |
| Tinggi menara perluasan pertama | 70 [N3][P1] | 72 [W2][J2] |
| Tinggi menara perluasan kedua | 104 [N3][P1] | 103,89 dengan bulan sabit [W2]; ±105 [N1] |
| Tinggi payung pelataran | 14,40; 15,30; tertutup 21,70 [W2] | 14,04; 15,03; 21,07 (`docs/UKURAN.md` [31][32], data perancang) |
| Luas pelataran | 235.000 m² [W2][N4] | "23.000" dan "135.000" di halaman [N1] yang sama |

## Perbandingan dengan permainan sekarang

Tabel ini memotret keadaan sebelum langkah 1; yang sudah dikerjakan ada di bagian "Langkah 1" di bawah.

| Bagian | Aslinya | Di permainan | Tindakan |
|---|---|---|---|
| Garis luar bangunan | 98.094 m², 118 titik, kotak pembungkus 417,5 × 290,9; sisi-sisinya bergerigi oleh tonjolan gerbang [P1] | persegi panjang 400 × 235 ditambah bagian lama 94 × 40 | **diubah**: garis luar mengikuti peta (tonjolan gerbang disederhanakan) |
| Bangunan lama | 94,9 × 175,4, dari dinding kiblat (z −14,6) sampai z −190, memuat kedua halaman dalam [P1]; 128 × 91 di antaranya perluasan Saudi pertama [W2] | hanya 94 × 40 di selatan; sisanya dianggap bagian dari sayap | **diubah**: bangunan lama menjadi badan tersendiri sepanjang 175 dengan dua halamannya; sayap Raja Fahd mengelilinginya |
| Tepi selatan sayap | z −61 sampai −73 [P1] | z −60 | disesuaikan |
| Kisi tiang perluasan kedua | 6 m, dan 18 m di petak kubah; 2.028 atau 2.104 tiang [N1][W2] | kisi 18 m, ±290 tiang | **diubah**: kisi 6 m dengan 27 petak 18 × 18 bebas tiang |
| Tinggi ruang | 12,55 [N1][W2] | dinding 12, plafon ±12 | **diubah** menjadi 12,55 |
| Awal lengkung | 5,6 di atas lantai [W2] | tiang 6,2 | **diubah** |
| Kubah geser | 27; petak 18 × 18; jari-jari dalam 7,35; puncak 3,55 di atas atap [W2] | 27; alas 18 × 18; garis tengah 15; letak tiga baris sembilan lajur (estimasi) | ukuran disesuaikan; **letak tetap perkiraan** sampai ada foto udara atau denah |
| Tiang dan riwaq perluasan pertama | 706 tiang bulat, empat belas riwaq, dua halaman, lengkung lancip [N2][W2] | tidak dibedakan dari sayap | **dibangun**: kisi lebih rapat; jarak tiang perkiraan dari 128 × 91 dan jumlah tiang |
| Bagian Utsmani | ruang salat berkubah-kubah kecil, tiang bernama di Raudhah [W2][N5] | lima × dua petak plafon, kubah kecil keperakan (estimasi) | diperinci; kawasan makam tetap hanya dari luar |
| Menara | 6 × 104 dan 4 × 70 (atau 72) [N3][W2][P1] | 6 × 103,6; 2 × 69,6; 2 × 59,6; dua menara kiblat digeser | tinggi dua menara kiblat **diubah** ke 70; letak dikembalikan ke peta bila jalur Gerbang 41 tetap bebas |
| Gerbang | 41 jalan masuk; tujuh gerbang utama lima pintu, dua gerbang selatan tiga pintu; daun pintu 3 × 6 [N1][W2] | 18 bukaan bernomor | **disusun ulang** menurut tonjolan gerbang di garis luar peta; nomor pintu yang belum bersumber ditandai |
| Gerbang Raja Fahd | tengah sisi utara, tujuh kubah, diapit dua menara [N1] | bukaan biasa | **dibangun** |
| Bangunan eskalator | empat di peta [P1]; enam menurut [N1] | tidak ada | **dibangun** empat di letak peta; atap belum bisa didatangi |
| Halaman dalam | dua, 53,8 × 37,1 dan 51,8 × 37,5 [P1]; 12 payung [W2] | dua, 54 × 36, dipaskan ke kisi 18 m; 12 payung | letak dan ukuran mengikuti peta |
| Payung pelataran | 250 [W2][N4] | 244 di kisi 26 m (letak estimasi) | belum; dicatat |
| Basemen, atap untuk salat | ada [N1] | tidak ada | belum; dicatat sebagai kekurangan |

## Urutan pengerjaan

1. **Denah dan sayap Raja Fahd.** Garis luar dari peta; bangunan lama sebagai badan tersendiri; kisi 6 m dengan 27 petak kubah 18 × 18; tinggi 12,55 dan awal lengkung 5,6; modul lengkung dan plafon bentang 6 m (Grasshopper lalu Blender); jalur, tabrakan dan titik informasi disusun ulang.
2. **Bangunan lama**: perluasan Saudi pertama (riwaq, dua halaman dengan payungnya) dan ruang salat Utsmani dengan kubah-kubahnya; Raudhah, mihrab dan mimbar; kawasan makam dari luar.
3. **Gerbang dan menara**: Gerbang Raja Fahd dengan tujuh kubahnya, gerbang lima pintu dan tiga pintu, daun pintu 3 × 6, empat bangunan eskalator, tinggi dan letak menara.
4. **Pelataran**: 250 payung, bangunan layanan bernomor, pagar dan gerbang halaman dari peta.

Tiap langkah ditutup dengan test, tangkapan layar (depan, atas, setinggi mata), dan angka FPS beserta perangkatnya.

## Langkah 1: denah dan perluasan Raja Fahd (2026-12-24)

Yang dibangun:

- **Denah.** Perluasan Raja Fahd 414 × 222 m (69 × 37 petak 6 m) mengelilingi bangunan lama di barat, utara dan timur. Bangunan lama menjadi badan tersendiri 94,9 × 175,4 m dengan dindingnya sendiri di dalam perluasan dan lima pintu (tiga di utara, satu di barat, satu di timur). Luas perluasan 80.643 m² (sumber 82.000, peta 81.489), seluruh bangunan 97.289 m² (sumber 98.326, peta 98.094).
- **Kisi tiang 6 m** dengan 1.998 tiang (sumber 2.028 dan 2.104). Tiang di depan tiap pintu dan di kaki menara ditiadakan.
- **27 petak kubah geser 18 × 18 m** yang bebas tiang di tengahnya; kubahnya dibuat ulang menurut sumber: jari-jari 7,35 m, puncak 3,55 m di atas atap dan 16,65 m di atas lantai.
- **Tinggi.** Ruang 12,55 m, awal lengkung 5,6 m, atap 13,1 m, puncak dinding luar 13 m.
- **Modul baru di `nabawi.glb`**: tiang (awal lengkung 5,6 m), lengkung lancip bentang 6 m, petak langit-langit 6 × 6 m, kubah geser. Semuanya tiga tingkat detail.
- **Bangunan lama, sementara.** Bagian perluasan Saudi pertama memakai garis tiang ±6 m pada sumbunya sendiri (246 tiang; sumber 232 tiang lepas) dan kedua halaman dalam di letak peta (selisih paling besar 2,4 m) dengan 12 payung. Bagian Utsmani hanya diberi tiang penumpu berjarak 12 m. Keduanya dikerjakan sungguh-sungguh di langkah 2.

Yang masih perkiraan atau disederhanakan:

- Letak 27 kubah geser: tiga lajur kali empat baris di tiap sayap dengan jarak antarpusat 54 m, simetris terhadap sumbu Gerbang Raja Fahd, dan tiga di antara gerbang itu dan bangunan lama. Belum ada foto udara atau denah yang terbaca.
- Garis luar diluruskan: tonjolan gerbang dan lekuk dinding selatan sayap (di peta z −61 sampai −73) dijadikan satu garis di −71,3.
- Letak pintu bangunan lama di sepanjang dindingnya; garis tengah tiang (0,78 m) dan tinggi puncak lengkung (8,5 m).
- Menara belum dipindah ke letak peta (langkah 3); dua menara sisi kiblat masih di letak lama.
- Lengkung dan plafon dibuat dengan skrip Blender seperti modul Nabawi lainnya, belum lewat Grasshopper.

## Langkah 2: bangunan lama (2026-12-24)

Angka dari sumber yang dipakai:

- Pagar kamar makam (maqsurah) dari kuningan: 16 m di sisi utara dan selatan, 15 m di sisi timur dan barat [W4].
- Raudhah: 26,5 m dari mimbar sampai kamar makam [W3], 22 m yang terlihat sesudah bagian yang tertutup pagar, lebar sekitar 15 m [N5].
- Mihrab: Mihrab Nabawi di Raudhah di sebelah kiri mimbar; Mihrab Sulaimani (Hanafi) di barat mimbar; Mihrab Utsmani di dinding kiblat, dipakai imam sekarang [N7].
- Tiang bernama: Mukhallaqah di samping Mihrab Nabawi; Aisyah tiang ketiga dari mimbar, dari kamar dan dari kiblat; Taubah keempat dari mimbar, kedua dari kamar, ketiga dari kiblat; Sarir di timur Taubah menempel jendela ke Raudhah; Mahras di depan pintu kecil; Wufud di utara Mahras [N6].
- Tiang Raudhah berlapis marmer putih dengan pagar tembaga setinggi 2,5 m [N5].
- Letak pusat Kubah Hijau dari peta: (35,1; −40,5) [OpenStreetMap].

Cara menurunkan jarak tiang bagian Utsmani (tidak ada sumber yang menyebutnya langsung):

- Pagar 16 × 15 m berdiri di antara tiang, tiga petak ke tiap arah: petak barat-timur 16 / 3 = 5,33 m, petak utara-selatan 15 / 3 = 5,00 m.
- Pemeriksaan silang: lima petak 5,33 = 26,7 m (sumber 26,5 m dari mimbar sampai kamar); empat petak = 21,3 m (sumber 22 m yang terlihat); tiga petak 5 m = 15 m (lebar Raudhah). Ketiganya cocok dalam 0,7 m.
- Urutan tiang bernama di [N6] cocok dengan kisi ini: Taubah satu petak di barat Sarir, Aisyah satu petak di barat Taubah.

Yang dibangun:

- **Kisi tiang Utsmani** 5,33 × 5 m: 18 garis utara-selatan dan 10 baris (satu deret muka di batas perluasan Saudi pertama, sembilan baris sampai 3,4 m dari dinding kiblat), 157 tiang. Tiang lebih ramping (garis tengah 0,6 m), berumpak persegi, bergelang kuningan di 2,5 m.
- **Langit-langit berkubah**: 127 petak penuh masing-masing berkubah dangkal; di atap ada 127 kubah kecil berlapis timah, dua di antaranya lebih besar (di depan Mihrab Utsmani dan di balik Bab as-Salam).
- **Pagar kamar makam** 16 × 15 m setinggi 7 m, berpusat di titik Kubah Hijau pada peta. Hanya sisi luarnya; bagian dalam tidak digambarkan. Bidang kaligrafinya kosong ("perlu aset kaligrafi").
- **Raudhah** 21,3 × 15 m berkarpet hijau di barat pagar; **mimbar** di ujung baratnya; tiga **mihrab** dengan bidang kaligrafi kosong; papan nama Arab dan latin untuk tiga mihrab dan enam tiang bernama.
- **Lorong Muwajahah**: Bab as-Salam (Gerbang 1) segaris dengan lorong di depan sisi selatan pagar, lurus sampai Bab al-Baqi' (Gerbang 41) di sisi timur. Empat pintu bagian Utsmani digeser paling banyak 1,5 m dari letak peta ke tengah lorong.
- **Perluasan Saudi pertama**: 16 garis kali 20 baris tiang, 230 tiang (sumber 232 tiang lepas), dua halaman dalam dengan 12 payung (dari langkah 1).
- **Rute misi** Nabawi dipindah ke tengah lorong: antre di barat Raudhah, masuk Raudhah, keluar ke lorong Muwajahah, salam di tengah sisi selatan pagar, keluar lewat Bab al-Baqi'.

Yang masih perkiraan atau belum dibuat:

- Tinggi langit-langit bagian Utsmani (10,4 m), garis tengah tiangnya, bentuk mahkota tiang dan ukuran kubah kecil: dari foto, tanpa angka bersumber.
- Jumlah kubah: 127 di permainan, sumber menyebut 170 [N2, W2]. Selisihnya belum bisa dijelaskan tanpa denah.
- Letak tepat tiang bernama, mimbar dan mihrab di kisi: mengikuti uraian [N6] dan [N7], belum dari denah berukuran.
- Bentuk mimbar dan mihrab disederhanakan; hiasan dan kaligrafi aslinya tidak digambar.
- Dakkat al-Aghawat (pelataran tinggi di utara kamar makam) dan Mihrab Tahajjud belum dibuat: tidak ada ukuran bersumber.
- Dua tiang bernama lain (Marba'at al-Qabr dan Tahajjud) berada di balik pagar, jadi tidak diberi papan nama.
- Tidak ada lampu gantung di bagian Utsmani.
- Dinding dalam, riwaq dan pintu perluasan Saudi pertama masih memakai modul yang sama dengan perluasan Raja Fahd.

## Langkah 3: gerbang dan menara (2026-12-24)

Yang dibaca dari garis luar peta [P1]:

- **Tonjolan gerbang.** Sisi utara tiga balok gerbang (tengahnya x 130,7; 3,6; −118), sisi barat dan timur masing-masing dua (z −117,9 dan −252,5), sisi selatan perluasan dua (x −120,3 dan 139,7). Tiap balok menonjol 8 sampai 10 m dan diapit dua menara pintu. Jumlahnya tujuh di utara, barat dan timur, dan dua di selatan: sama dengan sumber [N1] (tujuh gerbang utama berpintu lima, dua gerbang selatan berpintu tiga).
- **Titik pintu** di ruas dinding yang lurus: utara x 66,2 dan −56,9; selatan perluasan x 69,8 dan −54,7; dinding barat bangunan lama z −26,6; −40,7; −60,7; dinding timurnya z −27,7 dan −59,7.
- **Menara**: sepuluh titik dengan tingginya (enam 104 m, empat 70 m). Dua menara sisi kiblat berdiri di dalam bangunan, di (−34,6; −23,8) dan (45,3; −24,9), tepat di selatan garis Bab as-Salam dan Bab al-Baqi'.
- **Bangunan eskalator**: empat, 15 × 10 m di barat dan timur (z sekitar −180) dan 22 × 8 m di barat daya dan tenggara, menempel sisi dalam dinding.

Yang dibangun:

- **Tujuh gerbang utama berpintu lima** (tiga di utara, dua di barat, dua di timur) dan **dua gerbang berpintu tiga** di selatan perluasan (Quba dan Makkah). Muka gerbang menonjol 6 m dari dinding, setinggi 14 m, diapit dua menara pintu setinggi 16,5 m. Pintunya satu tiap petak 6 m, jadi orang yang masuk berjalan di antara dua deret tiang.
- **Daun pintu 3 × 6 m** [W2], digambar terbuka; pintu samping di tiap menara pintu digambar tertutup. Bidang kaligrafi di atas pintu tengah kosong.
- **Gerbang Raja Fahd** di tengah sisi utara, diapit dua menara 104 m, dengan tujuh kubah: satu di atas tiap petak pintu dan tiap menara pintu, yang tengah lebih besar.
- **Garis dinding lama** di balik tiap gerbang menjadi deret lengkung bertiang, sehingga serambi gerbang menyatu dengan ruang salat.
- **Pintu lain di letak peta**: Gerbang Umar dipindah ke x −120,2; pintu samping selatan di x −54,2 (4 al-Hijrah) dan 65,8 (38 Bilal); Bab ar-Rahmah (3) dan Bab an-Nisa (39) ditambahkan berhadapan di z −60; Bab al-Baqi' (41) dipindah berhadapan dengan Bab as-Salam (1) di ujung lorong Muwajahah. Nomor gerbang dari [M1].
- **Menara**: keempat menara lama 70 m (sebelumnya dua di antaranya 60 m). Dua menara sisi kiblat dipindah ke letak peta, dipaskan ke satu petak tiang tepat di selatan lorong Muwajahah (selisih dari peta 1,7 m dan 0,8 m), berkaki 4,7 m menurut tapaknya di peta.
- **Empat bangunan eskalator** di letak dan ukuran peta, dengan papan nama tiga bahasa.

Yang masih perkiraan atau disederhanakan:

- Tonjolan gerbang 6 m (peta 8 sampai 10 m) dan lebar muka gerbang 30 m (peta 34 sampai 43 m); menara pintu 6 m (peta 10 sampai 19 m).
- Tinggi muka gerbang dan menara pintu, hiasan, serta bentuk dan susunan tujuh kubah Gerbang Raja Fahd: dari uraian tertulis, belum dari foto atau gambar.
- Pintu bagian Utsmani dipaskan ke tengah lorong: Bab as-Salam 3,9 m dan Bab al-Baqi' 2,8 m di utara titiknya di peta, yang lain paling banyak 0,7 m. Bab Jibril tidak punya titik di peta; letaknya perkiraan.
- Bab al-Hijrah menurut [M1] berlengkung ganda; di permainan masih portal tunggal. Portal tunggal lainnya masih berbukaan 7,2 m.
- Bangunan eskalator: bentuk muka dan eskalatornya perkiraan, tidak berjalan, dan atap belum bisa didatangi. Sumber [N1] menyebut enam bangunan; peta hanya memuat empat.
- Tinggi menara lama: peta dan [N3] 70 m, [W2] dan [J2] 72 m; dipakai 70 m.
- Jumlah kubah kecil bagian Utsmani menjadi 125 (dua petak ditempati kaki menara).

## Langkah 4: pelataran (2026-12-24)

Yang dibaca dari peta [P1]:

- **Garis pagar halaman**: 71 titik. Sisi barat di x −330, utara di z −418, timur di x 328, selatan di z 126. Di utara pagar menjorok 26,6 m ke dalam selebar 52 m, tepat di depan Jl. Raja Fahd. Di tenggara pagar tidak lurus: dari z −119 ia berbelok ke barat daya, lewat 1,2 m dari sudut tenggara perluasan, lalu turun di x 197. Di timurnya jalan pejalan kaki menuju Baqi', bukan halaman masjid.
- **Gerbang pagar**: 59 titik bernomor 301 sampai 369 (nomor 306 tidak ada), berurutan mengelilingi halaman searah jarum jam dari selatan.
- **Bangunan layanan**: 36 bangunan bernomor 201 sampai 236 bertanda toilet, tapak 12,5 sampai 17,8 m: sepuluh di selatan (dua baris), sebelas di barat, sebelas di utara, empat di timur.
- **Petak kubah geser**: 27 persegi sekitar 19 × 19 m di atap: tiga lajur kali empat baris di sayap barat dan timur, tiga di belakang Gerbang Raja Fahd. Lajur berjarak sekitar 25 m, jadi hanya satu petak 6 m di antara dua petak kubah.
- Juga tercatat tetapi belum dibangun: 13 pintu parkir bawah tanah bernomor, enam loker bagasi, pos "petunjuk bagi yang tersesat" dan "pembagian buku panduan", serta dua kawasan wanita berpagar di barat laut dan timur laut.

Yang dibangun:

- **Pagar halaman** mengikuti garis peta (disederhanakan menjadi 13 titik), termasuk lekuk utara dan belokan tenggara. Kawasan di timur x 197 sekarang pelataran terbuka menuju Baqi', tanpa payung.
- **48 gerbang pagar** di letak peta dengan pilar batu di kedua tepinya dan papan nomor tiga bahasa (gerbang kembar dan tiga serangkai dijadikan satu celah).
- **36 bangunan layanan** di letak dan tapak peta, berpapan nomor dan tulisan toilet serta tempat wudu.
- **250 payung** (jumlah dari sumber): kisi 26 m yang simetris terhadap sumbu Gerbang Raja Fahd, di dalam pagar, 14 m dari dinding masjid, di luar bangunan layanan dan depan gerbang.
- **27 kubah geser dipindah ke letak peta**, dipaskan ke kisi tiang 6 m. Petak tengah tiap kelompok tepat di sumbu gerbang utamanya. Tiang, lengkung, langit-langit dan lampu di bawahnya ikut menyesuaikan.
- **Rute misi** disesuaikan: masuk halaman lewat tengah Gerbang 369, menuju Bab as-Salam tanpa menembus bangunan 205, dan ke Baqi' lewat Gerbang 359–360.

Yang masih perkiraan atau disederhanakan:

- Letak tiap payung. Peta tidak memuat payung; jarak 26 m diambil dari ukuran payungnya. Jarak bangunan layanan di peta (sekitar 100 m) memberi kesan kisi 25 m, tetapi itu belum cukup untuk memastikan.
- Lebar celah gerbang pagar (10 m; 16 m untuk gerbang kembar; 22 m untuk tiga serangkai), bentuk pilar dan pagar.
- Tinggi (7 m) dan bentuk bangunan layanan. Bagian dalam dan eskalator turunnya tidak dibuat.
- Kubah geser: selisih dari peta paling besar 5,4 m (kelompok timur), karena letaknya dijaga simetris dan dipaskan ke kisi 6 m.
- Lima gerbang 332–336 di lekuk utara: dua yang di ujung digeser 5 m dari sudut lekuk.
- Pemakaman Baqi' di permainan masih di timur jalan (x 372 ke timur). Di peta tepi baratnya di x 242, menempel jalan pejalan kaki. Ini belum dibetulkan.
- Pintu parkir bawah tanah, loker bagasi, pos petunjuk dan pagar kawasan wanita belum dibangun.

## Yang masih perlu dari pemilik proyek

- Foto udara halaman yang memperlihatkan letak tiang payung, untuk membetulkan kisi 26 m yang sekarang perkiraan. (Letak 27 kubah geser dan gerbang bernomor sudah didapat dari peta.)
- Tangkapan layar gambar pratinjau model TurboSquid [T1] (tampak atas dan tampak depan), karena halamannya tidak bisa dibuka dari lingkungan kerja. Wikimedia Commons juga sedang membatasi permintaan (kode 429), jadi foto udara dari sana belum terambil.
- Keputusan tentang model TurboSquid [T1]: dipakai sebagai acuan bentuk saja (seperti model Sketchfab), atau dibeli. Bila dibeli, ketentuan lisensinya harus dibaca dulu, karena berkas model di permainan web bisa diunduh siapa pun.

## Interior NURBS (2026-12-26)

Menggantikan bagian dalam sederhana dari langkah 1 dan 2. Denah, kisi tiang dan pintu tidak berubah.

- **Dua puluh modul** `nd_*` (505 permukaan NURBS di detail penuh) dari Rhino 9 lewat Grasshopper 1, dirakit dan diberi cahaya di Blender menjadi `nabawi_dalam.glb`. `nabawi.glb` kini hanya bagian luar.
- **Perluasan Raja Fahd**: tiang bermahkota, lengkung belang, plafon petak, lampu tiang, sisi dalam 27 kubah geser.
- **Bagian Utsmani**: tiang bergelang, lengkung dan kubah berhias, balok dengan lampu, dinding kiblat, tiga mihrab, mimbar, mukabbariyah, Dakkat al-Aghawat.
- **Kamar makam**: dua belas petak pagar, hanya sisi luar. Bagian dalamnya tidak digambarkan.
- **Belum dibuat**: tangga mukabbariyah, pagar rendah kuningan Raudhah. (Medali pendentif dibuat di langkah 11.)

Sumber, perbedaan antar sumber dan semua perkiraan: `docs/UKURAN.md`, "Interior Masjid Nabawi".

## Langkah 5: bentuk luar menurut gambar pemilik proyek (2026-12-29)

Pemilik proyek mengirim sepuluh gambar model berbayar T1 (TurboSquid 717820). Bangunannya sudah ada, jadi gambar itu dipakai untuk melihat bentuk dan
warna bangunan yang sebenarnya; mesh, tekstur dan gambarnya tidak disalin dan tidak disimpan di repo. Modul: `tools/blender/build_nabawi_luar.py` →
`nabawi_luar.glb`. Denah, letak pintu, ukuran pintu dan tinggi menara tidak berubah.

| Bagian | Bentuk sekarang | Status |
|---|---|---|
| Dinding perluasan | alas granit cokelat 2,1; granit krem kemerahan; jendela berterali; setengah lingkar berbatu belang; pita pelipit putih berjendela lima di antara medali kosong | bentuk dari gambar, ukuran perkiraan |
| Gerbang besar | serambi lengkung lancip dua pusat, belang biru-putih, di atas tiang marmer berpasangan, mahkota emas, kanopi bergenting hijau; menara pintu berceruk ukiran putih dan pintu perunggu | bentuk dari gambar, ukuran perkiraan |
| Nomor pintu | angka emas Latin dan Arab di kedua sisi ceruk menara pintu; nomor kecil di kanan bila dilihat dari luar | urutan dari nomor gerbang di peta, dicocokkan dengan nomor 35 dan 34 di gambar |
| Gerbang Raja Fahd | tujuh kubah putih bertambur biru | bentuk dari gambar, ukuran perkiraan |
| Dinding Utsmani | granit merah muda, setengah lingkar putih berlubang, jendela kecil berbingkai putih, gerigi | bentuk dari gambar, ukuran perkiraan |
| Menara perluasan (104) | alas persegi, segi delapan berceruk, batang berpita zigzag biru keabuan, dua galeri, tiga balkon bermuqarnas, lentera | tinggi terverifikasi, pembagian tingkat perkiraan |
| Menara tenggara (70) | putih, batang berzigzag merah | bentuk dari gambar, pembagian tingkat perkiraan |
| Menara barat daya (70) | putih, puncak kerucut hijau | bentuk dari gambar, pembagian tingkat perkiraan |

**Sengaja berbeda dari gambar**: bidang di atas pintu dan medali di daun pintu aslinya bertulisan; di sini kosong. Bukaan pintu Utsmani tetap 7,2 m
(aslinya lebih sempit dan persegi) supaya jalur misi tidak berubah. Anak tangga di depan gerbang belum ada karena lantai permainan datar.

## Langkah 6: pelataran, payung, pagar dan bangunan layanan (2026-12-29)

Acuan: gambar T1 di atas, dan halaman beserta dua puluh gambar model berbayar "Masjid Al Nabawi Umbrella" (TurboSquid 2380022) yang dikirim pemilik proyek.
Keduanya hanya dilihat; motif kain, ukiran dan mesh digambar sendiri di `tools/blender/build_nabawi_luar.py`.

| Bagian | Bentuk sekarang | Status |
|---|---|---|
| Payung terbuka | 26 × 26, tepi kain 14,04; enam lengkungan tiap sisi, sudut runcing; motif kelopak berbelah ketupat biru, leher biru; empat lengan lebar ke sudut, empat sempit, enam belas jari; kerucut tengah dan mustaka sampai 15,9 | ukuran 26 dan 14,04 bersumber; sisanya perkiraan dari gambar |
| Payung terlipat | delapan bilah krem bergaris emas-hijau, puncak 21,07 | tinggi bersumber, bentuk dari gambar |
| Tiang payung | umpak persegi, segi delapan granit merah muda, mahkota berpahat, pita tiga bintang, empat lampu berbingkai emas. Dua belas payung halaman dalam: marmer putih bermahkota emas | bentuk dari gambar, ukuran perkiraan |
| Lantai | granit abu-abu berpetak 26 m dengan empat motif merah, hitam dan biru; marmer putih 16 m di sekeliling bangunan dan di dua halaman samping bangunan Utsmani (`pelataran.ts`) | susunan motif dan lebar marmer perkiraan |
| Pagar | jeruji hijau tua di atas alas granit, setinggi 2; pilar granit membulat 5,2 | bentuk dari gambar, ukuran perkiraan |
| Bangunan layanan | granit abu-abu, gapura lengkung putih, atap hijau | bentuk dari gambar, ukuran perkiraan |

**Sengaja berbeda**: warna hijau zigzag dan kain krem mengikuti gambar payung (2380022); di gambar T1 kainnya putih dan pitanya biru. Kedua gambar tidak sama,
dan yang khusus payung lebih rinci. Daun pintu pagar tidak digambar supaya gerbangnya selalu terbuka.

## Langkah 7: atap dan sisi Utsmani (2026-12-29)

Acuan: gambar T1. Nilai kemiripannya di `docs/KEMIRIPAN-NABAWI.md`.

- **Atap** (`roofZones`): marmer putih bergaris kembar tiap 6 m, jalur tepi kebiruan 10 m, langkan putih, atap bergelombang 8 m di tepi bangunan lama, dan atap timbal bagian Utsmani. Lebar jalurnya perkiraan.
- **Kubah geser**: kotak berjendela kisi, bingkai biru, segitiga kuning, bunga biru. Puncaknya semula 3,55 di atas atap; lihat koreksi kubah di langkah 9.
- **Kubah Hijau**: tambur dan kubahnya hijau seluruhnya, berjendela kecil dua baris. Kubah kecil Utsmani berwarna timbal tua.
- **Pintu Utsmani**: persegi 4 × 4,6 dengan bingkai marmer dan dua pita hijau kosong; tabrakannya ikut menyempit dari 7,2 menjadi 4 m (`OTTOMAN_DOOR`). Ukurannya perkiraan.

## Langkah 8: ruang dalam perluasan (2026-12-29)

Acuan: gambar T1 bagian dalam, dilihat bentuk dan warnanya saja. Skrip: `tools/blender/build_nabawi_dalam.py`. Semua ukurannya perkiraan dari gambar.

- **Tiang**: di atas kepala kuningan ada balok kelabu berukir, pilar krem dengan empat lampu kotak kuningan, lalu pilar sempit berpanel putih sampai plafon.
- **Lengkung**: batu biru sangat tua dan putih. Foto lama di `docs/UKURAN.md` membacanya hitam; gambar T1 biru tua. Bentuk dan tingginya tidak berubah.
- **Plafon**: sembilan petak dalam tiap 6 m, berdasar kisi atau permata biru, dengan balok bergerigi daun di tepinya.
- **Ruang kubah geser**: deret jendela kisi setinggi 1,2 m di dalam kotak kubah luar, lempeng kayu, dan kubah rendah bermotif mawar enam belas kelopak. Medali yang aslinya bertulisan diganti ukiran tanpa huruf.
- **Lampu gantung**: cincin 3,9 m, dua belas lengan, tabung kaca di tengah.
- **Dinding dalam** (`nd_dinding`): panel berlengkung, jendela tinggi, dan relung berjendela bintang. Bangunan Utsmani tidak berubah.
- **Sengaja berbeda**: gambar T1 berlantai marmer kosong; karpet merah tetap dipasang karena ruang shalatnya berkarpet.

## Langkah 9: kelengkapan luar dari permukaan NURBS (2026-12-29)

Acuan: gambar T1. Bentuk lengkungnya dibuat sebagai permukaan NURBS di Blender (`permukaan_nurbs` di `tools/blender/asetlib.py`), lalu diubah menjadi mesh untuk
GLB. Semua ukurannya perkiraan dari gambar. Bagian yang sudah jadi tidak dibuat ulang.

- **NURBS**: siku kanopi gerbang, kubah ceruk menara pintu, mahkota jendela Utsmani, muqarnas balkon menara, dan kubah beralur menara utama.
- **Bidang datar biasa**: tembok rendah 9,6 × 2,5 m di antara dua pintu timur (`LOW_WALL`, ikut menahan pemain) dan rel kubah geser 36 m.
- **Kubah timbal**: lima ukuran berselang, jari-jari 1,4 sampai 2 m; dua kubah besar tetap.

### Tambahan langkah 9: payung melipat, pagar, lantai, menara dan kubah kecil

- **Payung melipat** (`foldUmbrella`): lengannya terangkat ke atas lalu merapat ke tiang selama 7 detik. Lintasannya perkiraan; jadwalnya tetap skenario permainan.
- **Pagar**: dua daun terbuka ke dalam di tiap gerbang (`fenceLeaves`, ikut menahan pemain), gagang dan ikal emas, lampu di pilar. Daunnya selalu terbuka.
- **Lantai**: urutan motif menurut `FLOOR_MOTIFS`, berulang tiap 78 m.
- **Menara**: bingkai jendela segi delapan timbul; puncak menara perluasan berbentuk botol dengan cincin emas (NURBS).
- **Pita putih**: tiang kecil, lengkung, medali dan gigi daun timbul pada jarak dekat.
- **Kubah timbal**: kubah kecil di sela petak, sebagian lonjong (`smallDomes`), dan satu ragam bertambur berjendela.
- **Bangunan layanan**: gapura menonjol, lorong berteralis, sudut berjendela kembar, langkan putih.

### Tambahan langkah 9: kubah geser terbuka, sayap toilet, jeruji, plafon bersilang

- **Kubah geser** (`useSlidingDomes`): 27 kubah bergeser 18 m ke utara selama 20 detik. Terbuka pada sore dan malam, tertutup pada pagi dan siang; jadwal dan lamanya skenario permainan. Dinding jendelanya (`kubah_bingkai`, `nd_ruang_kubah`) tetap di tempat. Cahaya ruangan tidak berubah saat terbuka.
- **Bangunan layanan**: dua sayap gapura berlorong terbuka, badan rendah beratap hijau, halaman samping berlangkan. Tabrakannya tetap satu kotak.
- **Pagar**: pita bintang, anyaman lengkung, dan pelat pejal di kaki.
- **Plafon**: dua balok bersilang bermedali bintang biru di tiap petak, dengan enam belas petak dalam.
- **Belum**: anak tangga gerbang (lantai permainan datar), dan tiang berkelompok dengan bentang lebar (kisi tiangnya mengikuti jumlah tiang dari sumber tertulis).

### Koreksi kubah (2026-12-29, permintaan pemilik proyek: "kubahnya masih belum mirip")

- **Kubah Hijau**: dua tambur bertingkat berjendela buta, pelipit, kubah berpanel berujung lancip (NURBS), hijau lebih lembut.
- **Kubah geser**: lebih tinggi (4,7 m di atas atap; sumber tertulis 3,55), roset dan segitiga sudut digambar ulang, celah di sudut lempengnya ditutup.
- **Kubah timbal**: abu-abu halus tanpa garis dan tanpa mustaka emas; dua ragam terbesar bertambur dengan jendela putih.
- **Motif dalam kubah geser**: digambar seperempat lalu dicerminkan supaya dua kali lebih tajam; kelopak panjang bergaris kembar, pita bersulur bermedali.

## Langkah 10: pintu agung dan warna motif kubah (2026-12-29)

Acuan: enam gambar pintu dan satu foto kubah kiriman pemilik proyek, dilihat bentuk dan warnanya saja. Ukuran daunnya perkiraan dari gambar.

- **Pintu** (`separuh_pintu`): kayu merah kecokelatan, kisi emas menyilang berpaku, bata kayu bersusun, bingkai rantai, medali bundar berkuncup, pelat emas di kaki dan di atas. Dipakai di semua gerbang dan pintu menara. Pada jarak dekat cembungan medalinya timbul (NURBS).
- **Kaligrafi medali**: dibiarkan polos. Perlu aset kaligrafi yang sudah diperiksa pemilik proyek.
- **Motif dalam kubah geser**: krem muda, garis cokelat karamel, emas, dan biru toska muda menurut foto.
- **Perbaikan**: bibir atap gerbang melebar menjadi blok putih yang menutup bukaan pintu pada jarak dekat; cacat ini sempat tayang. Penjaganya `nabawiMuka.test.ts`.

## Langkah 11: Raudhah menurut gambar pemilik proyek (2026-12-29)

Acuan: enam belas gambar model Raudhah kiriman pemilik proyek, dilihat bentuk dan warnanya saja. Ukurannya perkiraan dari gambar. Skrip: `tools/blender/build_nabawi_dalam.py`; rangkanya tetap dari Rhino dan permukaannya diubah lewat `ubah_rhino`.

- **Kubah kecil** (`nd_kubah_lama`): putih berlukis karangan bunga dalam bingkai hijau, pita biru tua di kakinya; pendentif bermedali hijau.
- **Tiang Raudhah**: lapis marmer lebih gemuk (garis tengah 1,1 m) berpanel hijau, emas, dan batu kemerahan.
- **Balok**: dua kotak lampu panjang di bawah tiap balok kuningan.
- **Mihrab Nabawi**: pelipit marmer, mahkota daun emas, dan atap limas bermuka merah.
- **Gapura kuningan** (`nd_gapura`): dua buah di garis kiblat Raudhah, bertiang ulir dan berpapan hijau. Tidak menahan pemain.
- **Karpet**: seluruh bagian Utsmani hijau tua bermotif, Raudhah hijau lebih muda (`raudhahCarpetTexture`). Sebelumnya merah.
- **Rak mushaf kuningan** (`nd_rak`, `RAUDHAH_SHELVES`): satu di barat mimbar, satu di bawah gapura timur. Menahan pemain; rute misi diuji tidak terpotong.
- **Alas dinding kiblat**: panel ubin putih bersulur biru berbingkai biru dan hijau.
- **Mimbar**: sisinya marmer dengan segitiga kisi emas dan medali lonjong.
- **Pintu pagar kamar makam sisi kiblat**: dua daun berkisi dengan lengkung lancip berkuncup, kisi gelap di atasnya, alas kuningan polos.
- **Tiang di keliling pagar kamar makam** ikut berlapis marmer seperti tiang Raudhah.
- **Lampu**: lentera di balok dan di lengan lampu gantung menjadi porselen putih bergaris biru; lingkar lampu gantung diperbesar 1,6 kali.
- **Rak mushaf kayu** (`nd_rak_kayu`, `RAUDHAH_WOOD_SHELVES`): dua buah di baris tiang selatan Raudhah. Menahan pemain.
- **Kipas angin gantung** (`nd_kipas`) di petak tanpa lampu gantung di sekitar Raudhah; diam. Mangkuk porselen lampu gantung diperbesar.
- **Mihrab Utsmani**: mawar besar bertepi lekuk di dinding di atasnya. **Mihrab Nabawi**: dua bilah kisi kuningan bersandar di kiri dan kanannya.
- **Bidang tipis** (bilah kipas, siku gapura, bilah kisi) dibuat dua muka berjarak 8 mm (`dua`), karena muka rangkap dihapus saat mesh dirapikan.
- **Dakkat al-Aghawat**: karpetnya ikut hijau.
- **Perbandingan ulang dengan gambar**: badan Mihrab Nabawi (ceruk marmer beralur, dua bilah batu hitam berbingkai emas), bingkai pita hijau di sekeliling Mihrab Utsmani, ubin dinding biru-putih yang lebih halus, pita dinding hijau dan merah yang lebih cerah, panel tiang Raudhah bergaris tipis dengan lonjong hitam bercincin emas.
- **Muka atas ketiga mihrab** (petak `arabes`): tatahan marmer hitam di atas putih, tepi bergerigi, sulur berpilin, titik jingga. **Medali gapura** bermahkota sinar emas.
- **Tanpa huruf**: medali, papan, dan pita yang aslinya bertulisan dibiarkan polos atau bertanda "perlu aset kaligrafi".
- **Atlas kedua** (`atlas_raudhah`, 1024 × 1024, bahan `raudhah`): corak Raudhah digambar dua kali lebih tajam. Berkas interiornya 1,9 MB (batas uji 2 MB).
- **Dinding barat dan timur** (`sidePanels`): petak yang tidak berpintu dilapisi seperti dinding kiblat, 1,27 m dari garis dinding supaya di depan modul gerbang. Menahan pemain.
- **Pintu kayu dan jam** (`nd_pintu_lama`): di antara Bab as-Salam dan Bab Abu Bakar; letaknya PERKIRAAN. Jarum jamnya diam.
- **Dinding kiblat** (`nd_kiblat`): jalur ubin bunga di antara pita, papan dan medali merah berselang-seling, ubin biru rapat, jendela lengkung berkaca warna.
- **Mihrab Nabawi**: kubah ceruk emas, konsol kecil, mahkota ukir di tepi atap, dua bilah kayu bersulur kuningan. **Tiang Raudhah**: gelang daun emas kecil.
- **Tanda "perlu aset kaligrafi"** dulu tidak tergambar di papan dalam ruangan; sekarang tampil dan terbaca dari kedua sisi.
- **Putaran kedua**: kisi bersilang di atas pagar kamar makam (`nd_kisi_apa`, dipotong menurut lengkung bingkainya), empat panel ubin bersulur rapat tiap petak, jendela berkaca bunga, tiang krem berselubung putih dan berkisi pendingin, rak kuningan berkerawang, siku gapura dari bilah lengkung, pintu tapal kuda, mawar batu Mihrab Utsmani.
- **Penilaian kemiripan**: `docs/KEMIRIPAN-RAUDHAH.md`.
- **Model jarak sedang dipakai lebih dekat** untuk tiang, lengkung, kubah, dan lampu bagian Utsmani, supaya jumlah segitiga tetap di bawah batas.
- **Putaran ketiga** (12 ciri yang masih setengah nilai):
  - Bentuk timbul dan tembus: ikal dan daun kepala tiang (`kepala_timbul`), mahkota dan sulur atap Mihrab Nabawi, bilah bersandar, pagar tangga mimbar, dan bintang di pintu mimbar. Semuanya hanya di detail penuh.
  - Medali pendentif digambar lewat `bengkok`, yang membalik lengkung permukaannya supaya bulat di ruangan (perbandingan lebarnya 1,03; sebelumnya 1,12).
  - Tatahan muka mihrab diisi `isi_sela` sampai rapat. Pita mihrab emas berbidang kaligrafi kosong. Kotak lampu dua deret. Rantai lampu bermata dan tabung kacanya beralur.
  - Papan merah di sisi Mihrab Utsmani dan dua deret kotak lampu adalah TAFSIRAN dari catatan, belum dicocokkan dengan gambar.
  - Papan nama Mihrab Nabawi dan Utsmani pindah ke tiang sebelahnya (`namePlaques`, diuji), supaya mawar dan atapnya tidak tertutup.
  - Karpet digambar 1024 titik di Raudhah, 512 titik di bagian Utsmani lain.
  - Berkasnya 1,78 MB (sebelumnya 1,93): peta kasar dan logam setengah ukuran, kompres memakai `--ringkas`.
- **Putaran keempat** (2027-01-01, dijajarkan langsung dengan gambar 8 sampai 15 dari sudut yang sama):
  - Mihrab Sulaimani kini bersusunan sama dengan Mihrab Nabawi lewat dua fungsi bersama, `mahkota_mihrab` dan `badan_mihrab`, dengan ceruk lempeng marmer polos dan kubah zigzag. Badannya dilebarkan 1,12 kali dan dipendekkan 0,86 kali. Gapura berdiri di kedua sisinya.
  - Mihrab Utsmani: bingkai emas dan papan merah panjang yang dulu ditebak dibuang. Gantinya panel tatahan bergaris hitam, empat keping di tiap sisi di atas ubin bunga, pita hijau yang menyambung dengan pita dinding, ceruk lempeng marmer berpita papan merah, dan panel batu di kiri kanan mawar.
  - Lampu gantung bertabung kristal, bermangkuk porselen, dan delapan lentera. Lampu balok berupa papan kaca susu di atas tabung menyala, di kedua sisi balok.
  - Dakkatul Aghwat bertonggak persegi dan berjeruji lengkung (`nd_dakka`). Dinding barat: tiga panel ubin di kiri, pintu di kanan, jam di antaranya.
  - Panel tiang Raudhah, ubin dinding, deret papan merah, pita mihrab, dan sisi mimbar digambar ulang. Kotak pendingin kayu di ambang jendela. Tiga rak mushaf di sisi utara kamar makam (`CHAMBER_SHELVES`, menahan pemain, rute misi diuji tidak terpotong).
  - Emas diterangkan dengan menurunkan kadar logamnya (`LG`): permainan tidak punya pantulan lingkungan di dalam ruangan, jadi logam penuh tampak cokelat.
  - Semua bidang yang aslinya bertulisan tetap kosong atau berisi ornamen tanpa huruf.

## Langkah 12: tangga gerbang dan ruang lega bertiang kelompok (2027-01-01)

Acuan: gambar T1 yang sama. Dua ciri ini yang masih bernilai 0 di `docs/KEMIRIPAN-NABAWI.md`.

- **Lantai masjid** (`nabawiTangga.ts`) kini 0,45 m di atas pelataran. Isi bangunan dan gerbangnya dinaikkan dan dimampatkan 3,6 persen supaya tetap bertemu atap; dinding luar, menara, dan atap tidak bergeser.
- **Tangga granit**: tiga anak tangga di depan 9 gerbang besar dan 12 pintu tunggal. Tinggi 15 cm dan pijakan 38 cm adalah PERKIRAAN.
- **Jalur landai** 1 banding 12 berpagar emas di satu sisi tiap gerbang besar. Letaknya PERKIRAAN.
- **Tanah pemain tetap datar**: orang digambar setinggi lantainya (`lantaiKota`), seperti di Masjid Quba. Rute misi tidak berubah; kamera dan tiang cahaya tujuan ikut naik.
- **Ruang lega** (`LEGA_NB`): sembilan ruang 18 × 18 m berplafon datar dengan satu lampu besar, tanpa tiang di dalamnya. Letaknya PERKIRAAN.
- **Tiang berkelompok** (`simpulKelompok`): empat tiang ramping di sudut ruang lega dan di sudut dua halaman dalam. Jumlah tiang perluasan menjadi 2.067, di antara dua angka sumber (2.028 dan 2.104).
- **Selisih kecil**: pita granit cokelat di pintu Utsmani sekarang sedikit lebih tinggi daripada pita di dinding sebelahnya.

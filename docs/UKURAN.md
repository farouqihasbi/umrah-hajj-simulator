# Sumber ukuran model 3D

Satuan meter. Tanda:

- **terverifikasi**: angkanya disebut oleh sumber bernama. Sampai 2026-12-23 sumber dibaca lewat **kutipan hasil pencarian**; halaman aslinya belum dibuka karena jaringan sesi pembuatan tidak mengizinkan situsnya. Cocokkan sekali lagi sebelum dipakai untuk materi resmi.
- **estimasi**: tidak ada sumber, sumbernya saling berbeda, atau angka di model tidak sama dengan sumber.

Folder `referensi/` (denah atau data BIM) belum ada. Bila nanti diisi, angkanya didahulukan dari tabel ini.

## Tahap 1: Ka'bah, Hijr Ismail, Maqam Ibrahim, lampu awal tawaf

Skrip: `tools/blender/build_tahap1.py`. Ukuran induk ada di `src/game/config/world.ts` (tabrakan dan hitungan tawaf memakainya).

| Bagian | Di model | Tanda | Sumber dan catatan |
|---|---|---|---|
| Tinggi Ka'bah, termasuk tepi atap | 13,1 | terverifikasi | Wikipedia "Kaaba" [1]. Sebelumnya tepi atap menambah tinggi menjadi 13,8; sudah dibetulkan |
| Panjang dinding | 10,2 × 11,7 | estimasi | Sumber berbeda-beda: 11,03 × 12,86 [1]; 10,5 × 12 [2]; 10,22 × 11,58 (sumber lain di hasil pencarian). Keempat dinding aslinya tidak sama panjang; model memakai persegi panjang |
| Pintu | 1,9 × 3,1 | terverifikasi | Al Jazeera [3]. Saudi Gazette [4] menyebut 1,71 × 3,18 |
| Tinggi pintu dari lantai mataf | 2,25 | terverifikasi | Al Jazeera [3]; sumber lain 2,13 |
| Jarak pintu ke sudut Hajar Aswad | 2,0 | estimasi | |
| Lebar hizam | 0,95 | terverifikasi | Wikipedia "Kiswa" [5] |
| Hizam: 4 lembar per sisi, 16 seluruhnya | 16 | terverifikasi | TRC Leiden / Wikipedia (kutipan pencarian) [5] |
| Letak hizam | alas 8,73 | terverifikasi | "sekitar dua pertiga tinggi dinding", Al Jazeera [3] |
| Panel persegi di tiap sudut bawah hizam | 0,90 × 0,90 | estimasi | Keberadaannya disebut [5]; ukuran tidak |
| Panel panjang di bawah hizam | 1,90 × 0,65, dua per sisi | estimasi | Jumlah berubah menurut masa |
| Sitarah (tirai pintu) | 3,5 × 6,45 | terverifikasi | "sekitar 6,5 × 3,5" (kutipan pencarian) [5]; contoh lain 5,75 × 3,5 |
| Tinggi Hajar Aswad dari lantai | 1,5 | terverifikasi | Arab News [6], Saudipedia [7]. Wikipedia menulis 1,12 |
| Bingkai perak Hajar Aswad | tinggi ±1,0, bukaan ±0,4 | estimasi | |
| Bukaan Rukun Yamani | tinggi 1,6 | estimasi | |
| Mizab | panjang 2,53, lebar 0,26, bibir 0,23 | terverifikasi | Saudipedia [8] |
| Mizab yang keluar dari dinding | 1,95 | estimasi | Sumber [8] menyebut 0,58, tetapi bagian mana yang dimaksud tidak jelas |
| Syadzarwan | lebar 0,55, tinggi 0,42 | estimasi | Sisi Hijr dibuat ambang rendah 0,16 |
| Tinggi dinding Hijr Ismail | 1,3 | terverifikasi | WikiShia 1,31 [9], Wikipedia 1,33 [10] |
| Tebal dinding Hijr Ismail | 1,5 | terverifikasi | 1,52 di atas dan 1,44 di bawah, Rifaat Pasha 1901 [9]. Wikipedia menulis 0,90 |
| Celah masuk Hijr Ismail | 2,3 di kedua ujung | terverifikasi | 2,30 (timur) dan 2,23 (barat) [9]; di model keduanya sama |
| Jarak dinding Ka'bah ke dinding Hijr | 8,44 | terverifikasi | WikiShia [9]; diukur ke bagian tengah lengkungan |
| Setengah lebar Hijr Ismail | 5,0 | estimasi | |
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
| Tinggi serambi 9,5, bangunan utama 21, perluasan utara 35,5 | sama | terverifikasi | Tag tinggi OpenStreetMap |
| Jumlah menara | 13 | terverifikasi | Saudipedia [15]; enam menara lagi disebut masih dibangun |
| Tinggi menara | 89 (9 buah) dan 137,5 (4 buah) | estimasi | Tag OpenStreetMap. Saudipedia [15] menyebut 89 untuk semuanya, Wikipedia 139 |
| Lantai Mataf: marmer putih | sama | terverifikasi | Marmer Thassos, Arab News [16] |
| Ukuran lembar marmer Mataf | ±1,2 × 0,67, melingkar | estimasi | Sumber hanya menyebut tebal 5 cm [16] |
| Tinggi plafon lantai dasar | 9,0 | estimasi | |
| Tiang: jarak, garis tengah 1,0 sampai 1,1, bentuk kapital | kisi 9 dan 18; serambi 5,6 | estimasi | Tata tiang asli belum direkonstruksi |
| Lengkung serambi | bentang 5,6, puncak 7,95 | estimasi | |
| Lengkung lantai 2 | bentang 9,0, puncak 9,9 | estimasi | |
| Petak dinding luar, pagar, lentera | 4,5 × 10,5; tinggi 1,0; 2,6 | estimasi | |
| Kubah: tiga di barat, satu di ujung Safa, satu di utara | jari-jari 8, 12, 26 | estimasi | |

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

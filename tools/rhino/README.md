# Aset dari Rhino 9 dan Grasshopper

| Berkas | Isi |
|---|---|
| `lengkungan.json` | Semua ukuran lengkungan (meter). Ini satu-satunya tempat mengubah angka |
| `lengkungan.py` | Bentuknya, Python 3 dengan RhinoCommon. Isinya sama dengan komponen di `lengkungan.gh` |
| `jalankan_lengkungan.py` | Menyusun definisi Grasshopper 1, menghitung, lalu menulis `out/` |
| `lengkungan.gh` | Hasil susunan itu: sembilan slider dan satu komponen Python 3. Bisa dibuka dan digeser |
| `out/*.json`, `out/*.3dm` | Kisi titik untuk Blender, dan permukaan NURBS untuk dilihat di Rhino |
| `ornamen.*` | Kurva ornamen terdahulu, dibuat dengan rhino3dm tanpa Rhino |
| `ukiran_quba.py`, `out/ukir_*` | Muqarnas mihrab dan kepala tiang, tritisan dan mahkota daun mimbar Masjid Quba: permukaan NURBS dan jaring kendali SubD. Dibuat dengan rhino3dm tanpa Rhino (`pip install rhino3dm && python tools/rhino/ukiran_quba.py`); ukurannya di `UKUR` dalam berkas itu, lalu `build_quba.py` |
| `ukiran_lain.py`, `out/ukir_{gerbang,balkon,pendentif}.*` | Muqarnas relung gerbang dan konsol balkon menara Masjid Quba (konsolnya dipakai juga di menara Masjidil Haram), serta pendentif kubah sayap Raja Fahd. Alat dan syaratnya sama dengan `ukiran_quba.py`; jalankan ulang, lalu bangun ulang `build_quba.py`, `build_interior_haram.py` dan `build_fasad_haram.py` di Blender. Dijaga `src/game/render/ukiranLain.test.ts` |
| `ukiran_tiang.py`, `out/ukir_tiang_{c,f,a}.*` | Muqarnas kepala tiang Masjidil Haram: perluasan Saudi pertama, sayap Raja Fahd lantai dasar, dan lantai atasnya. Alat dan syaratnya sama dengan `ukiran_quba.py`; sesudahnya jalankan ulang `tools/blender/build_interior_haram.py`. `ukiranTiang.test.ts` menjaga ukurannya terhadap `interior.json` |
| `ukiran_gerbang.py`, `out/ukir_gb_*` | Ukiran empat gerbang besar Masjidil Haram: kepala tiang bergulung, konsol muqarnas, roset, relung berkipas, konsol, lis bergulung, daun kipas dan papan jendela bercuping. Alat dan syaratnya sama dengan `ukiran_quba.py`; sesudahnya jalankan ulang `tools/blender/build_fasad_haram.py` (coba cepat: `--hanya fs_gerbang,gb_ukir`). `ukiranGerbang.test.ts` menjaga ukurannya |
| `interior.json`, `interior.py`, `jalankan_interior.py`, `interior.gh` | Modul interior Masjidil Haram (lengkungan riwaq, lengkung lorong, kapital, plafon, lampu gantung): ukuran, bentuk, penyusun definisi, dan hasilnya (tujuh belas slider, satu komponen Python 3) |
| `jamaah.py` | Enam model kerudung tokoh sebagai SubD dan permukaan NURBS, ditulis dengan `rhino3dm`. Tanpa Grasshopper |
| `ihram.py` | Kain ihram pria (izar, rida, rida idtiba') sebagai tiga lembar terbuka: SubD setebal 4 mm dan permukaan NURBS, ditulis dengan `rhino3dm`. Tanpa Grasshopper |
| `jari.py` | Lima jari tangan sebagai SubD dan permukaan NURBS, ditulis dengan `rhino3dm`. Tanpa Grasshopper. Menggantikan jari dari `tangan_kaki.py` untuk pemain dan kerumunan dekat |
| `tubuh.py` | Kepala polos (tanpa wajah) dan lengan berotot tokoh sebagai permukaan NURBS, ditulis dengan `rhino3dm`. Tanpa Grasshopper. Lengannya berangkat dari `tangan_kaki.py` |
| `tangan_kaki.json`, `tangan_kaki.py` | Lengan, tangan dan telapak kaki tokoh: ukuran (milimeter) dan bentuknya sebagai permukaan NURBS. Tanpa Grasshopper |

## Mengubah lengkungan

1. Ubah angka di `lengkungan.json`. Angka yang mustahil (misalnya puncak terlalu rendah) ditolak dengan pesan galat.
2. Buka Rhino 9 di Windows dan jalankan perintah `StartScriptServer` di Rhino (atau buka Rhino dengan `/runscript="_StartScriptServer"`), lalu di PowerShell:
   `& "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<folder repo>\tools\rhino\jalankan_lengkungan.py"`
3. Lihat `out/laporan.txt`: baris terakhir harus `SELESAI`. Pertama kali bisa sekitar satu menit karena Rhino menyiapkan Python.
4. Blender: `python tools/blender/build_tahap2.py <folder kerja>` lalu salin `masjid.glb` ke `public/assets/buildings/`.
5. `bun tools/assets/compress_minifig.mjs buildings/masjid.glb`, kemudian `bun test`. Test gagal bila `out/` belum dibuat ulang setelah angka diubah.

`bentang` modul `lengkungan` harus sama dengan `BAY` di `src/game/render/haram/modules.ts` (5,6 m), dan `tinggi` sama dengan lantai teras (9,5 m).
`lengkungan_uji` hanya pembanding berukuran lain; tidak masuk ke GLB (lihat dengan `build_tahap2.py <folder> --uji`).

Diuji pada Rhino 9.2.26342, Grasshopper 1, 2026-12-23. Grasshopper 2 belum dicoba.

## Mengubah modul interior Masjidil Haram

1. Ubah angka di `interior.json`. Tiap modul punya `jenis` (1 lengkungan, 2 plafon, 3 lampu gantung, 4 kapital, 5 kubah, 6 sekat, 7 tiang batu, 8 lengkung polos, 9 kubah berpendentif, 10 kubah luar, 11 mihrab, 12 mimbar, 13 lampu cincin, 14 mahkota tembok, 15 tenda, 46 sampai 56 lift, tangga dan eskalator dengan awalan `vt_`, 57 sampai 59 atap Masjidil Haram dengan awalan `at_`, 66 kepala tiang, 67 balok datar) dan, untuk lantai dasar Masjidil Haram, `gaya` (1 perluasan Saudi pertama, 2 sayap Raja Fahd); ukuran yang tidak ditulis dianggap 0.
   Angka yang mustahil (lengkung menabrak pelipit, panel plafon terlalu kecil) ditolak dengan pesan galat.
2. Buka Rhino 9 di Windows dan jalankan perintah `StartScriptServer` di Rhino (atau buka Rhino dengan `/runscript="_StartScriptServer"`), lalu di PowerShell:
   `& "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<folder repo>\tools\rhino\jalankan_interior.py"`
3. Lihat `out/laporan_interior.txt`: baris terakhir harus `SELESAI`. Hasilnya `out/interior_<modul>.json` (kisi titik tiga tingkat detail untuk Blender),
   `out/interior_<modul>.3dm` (permukaan NURBS untuk dilihat), dan `interior.gh`.
4. Blender: `python tools/blender/build_interior_haram.py <folder kerja>` (tambahkan `--cepat` untuk mencoba; tanpa itu bake cahaya memakai sampel penuh),
   lalu salin `interior_haram.glb` ke `public/assets/buildings/`.
5. `bun tools/assets/compress_minifig.mjs buildings/interior_haram.glb --ringkas`, kemudian `bun test`. Test `interiorModel.test.ts` gagal bila `out/` belum
   dibuat ulang setelah angka diubah, atau bila ukuran modul tidak lagi cocok dengan kisi tiang (9 m dan 5 m) dan `LORONG` di `src/game/data/haramInterior.ts`.

`bentang` modul `riwaq` dan `plafon` harus sama dengan kisi tiang bangunan lama (9 m), `bentang` modul `riwaq5` dan `plafon5` sama dengan
kisi tiang sayap Raja Fahd (5 m, `FAHD.step` di `src/game/config/haram.ts`), dan `tinggi` semuanya sama dengan tinggi plafon lantai dasar (9,2 m, `HH.ceil`).
`awal` modul `riwaq5` harus sama dengan `awal` modul `kapital`, karena kapitalnya dipakai bersama.

Lantai atas sayap Raja Fahd: `riwaq5a` adalah lengkungan bentang 5 m setinggi ruang lantai atas (`tinggi` = 11,15 = plafon lantai atas dikurangi tinggi
lantai atas; `awal` = `ATAS.spring` di `src/game/data/haramInterior.ts`). Kapital dan plafon lantai atas memakai modul lantai dasar yang digeser ke atas.
`kubah` (jenis 5) adalah sisi dalam kubah: `bentang` sisi bukaan persegi di plafon (tiga modul, 15 m), `sayap` selisih setengah sisi dan jari-jari tambur,
`dalam` tinggi ceruk peralihan, `awal` tinggi tambur, `puncak` tinggi puncak dari plafon, `lengan` jumlah jendela tambur (kelipatan empat; aslinya 32).

`sekat` (jenis 6) dirakit ke `nabawi.glb` oleh `tools/blender/build_tahap6_nabawi.py` (`nb_sekat`), dipakai di Masjid Quba dan Masjid Nabawi; `bentang`, `tinggi` dan
`puncak` harus sama dengan `SEKAT_NB` di `src/game/config/madinah.ts`. Titik profil tiang bubut dibuat berjarak sama, karena permukaan NURBS yang melewati titik berjarak tidak rata melonjak di antaranya.

Modul `tiang`, `tiang_kotak` dan `tiang_atas` (jenis 29) dirakit ke `masjid.glb` oleh `tools/blender/build_tahap2.py`. Modul `masaa_*` (jenis 30 sampai 38: dinding berjendela, pilar, plafon,
lampu gantung, rangka lampu hijau, batu bukit, gelang Safa, dinding Marwah, balok barat) dirakit ke `masaa.glb` oleh `tools/blender/build_tahap3.py`; `bentang` dan `tinggi`-nya harus cocok dengan
`BAY_Z` dan `CEIL_H` di `src/game/render/haram/masaaModules.ts`. `lengan` pada `masaa_safa` dan `masaa_marwah` adalah benih acak bentuk batunya.

Modul `pintu5` (jenis 68) dan `kanopi5` (jenis 69) adalah pintu bernomor sayap Raja Fahd dan kanopinya, juga dirakit ke `masjid.glb`. `bentang` pintu = `FASAD_W`, `dalam` = tonjolan `fasad`

Modul `bf_pintu` (jenis 70, deret tiga pintu), `bf_saluran` (71, saluran udara) dan `bf_rehal` (72) adalah isi basemen sayap Raja Fahd, dirakit ke `lantai_mataf.glb` bersama `lm_*`. Ukuran `bf_pintu` harus sama dengan `BASEMEN` di `src/game/config/fahd.ts` (dijaga `basemenFahd.test.ts`). Tiang dan dindingnya memakai `lm_tiang` dan `lm_dinding`.
di `build_tahap2.py`, `garis` dan `awal` = `PINTU` di `src/game/config/pintuFahd.ts`; `haramPintu.test.ts` gagal bila `bentang`, `garis` atau `awal` berbeda; `dalam` belum dijaga test.

Modul `qb_*` (jenis 7 sampai 15) adalah Masjid Quba, dirakit `tools/blender/build_quba.py`. `bentang`, `kaki` dan `awal`-nya harus cocok dengan `src/game/config/quba.ts`
(kisi 5,84 m, setengah tiang 0,48 m); `qubaModel.test.ts` gagal bila tidak. `jalankan_interior.py` menolak angka di luar rentang slider Grasshopper (`BATAS`),
karena slider memotong angka seperti itu tanpa memberi tahu, dan melewati modul yang angkanya tidak berubah.

Modul `nd_*` adalah bagian dalam Masjid Nabawi (jenis 16 sampai 28, ditambah jenis 8 dan 9), dirakit `tools/blender/build_nabawi_dalam.py`. `bentang`, `awal` dan `tinggi`-nya harus cocok
dengan `NB_BAY`, `OT_BAY` dan `MQ` di `src/game/config/madinah.ts`; `nabawiDalam.test.ts` gagal bila tidak. Modul bagian Utsmani dibuat 5 m dan diregangkan ke 5,33 m di arah barat-timur.

Diuji pada Rhino 9.2.26342, Grasshopper 1, 2026-12-26: dua puluh modul Masjid Nabawi, 505 permukaan; 23 modul Masjidil Haram, 594 permukaan; tujuh belas modul Masjid Quba, 184 permukaan (keluaran detail penuh). Grasshopper 2 belum dicoba.

## Mengubah kerudung tokoh

1. Ubah angka di `jamaah.py`: `CINCIN` (lingkar wajah sampai leher), `BADAN` (lebar bahu dan dada) atau `MODEL` (tinggi tepi, jumlah lipatan, ujung lancip tiap model). Tinggi tepi harus sama dengan `hij(...)` di `tools/blender/build_human.py` dan `HIJAB_HEM` di permainan; skrip dan ujinya menolak bila berbeda.
2. Jalankan `python3 tools/rhino/jamaah.py` (paket `rhino3dm`; Rhino tidak perlu terpasang). Hasilnya `out/kerudung.3dm` (enam model, tiap model sebagai SubD dan NURBS berdampingan, bisa dibuka dan digeser titiknya di Rhino) dan `out/kerudung.json` (titik kendali untuk Blender).
3. Bangun ulang tokohnya: `build_human.py <folder> tokoh` dan `build_human.py <folder> kerumunan`, salin GLB dan `lipatan_*.webp` ke `public/assets/characters/`, lalu `bun tools/assets/compress_minifig.mjs characters/minifig.glb` dan `characters/minifig_crowd.glb`.

Titik yang digeser di Rhino tidak terbaca kembali oleh skrip; perubahan tetap harus ditulis di `jamaah.py`.

## Mengubah kain ihram

1. Ubah angka di `ihram.py`: `PINGGUL`, `TEPI_IZAR`, `JATUH` (izar); `LEHER`, `BAWAH`, `SAMPIR`, `BADAN`, `KETIAK` (kain atas).
2. Jalankan `python3 tools/rhino/ihram.py` (paket `rhino3dm`, `numpy`, `scipy`) sampai selesai. Hasilnya `out/ihram.3dm` dan `out/ihram.json`.
3. Bangun ulang tokohnya seperti langkah 3 pada kerudung. Periksa dengan `?barisan=1`: berdiri, jalan, lari, rukuk, sujud, duduk, dan idtiba'.

Jarak dari badan, kerut halus dan rumbainya diatur kelas `LembarBuka` di `tools/blender/build_human.py`.

## Mengubah kepala dan lengan

1. Ubah angka di `tubuh.py`: `KEPALA` (lapisan dari dagu ke ubun-ubun, milimeter) atau `OTOT` (pengali tebal lengan dari bahu ke pergelangan). Jangan menambah wajah.
2. Jalankan `python3 tools/rhino/tubuh.py`, sesudah `tangan_kaki.py` bila lengannya ikut diubah. Hasilnya `out/tubuh.3dm` dan `out/tubuh.json`.
3. Bangun ulang tokohnya seperti langkah 3 pada kerudung, dan salin juga gambar `lipatan_*.webp`-nya.

## Mengubah jari tangan

1. Ubah angka di `jari.py`: `JARI` (pangkal, panjang ruas, tekuk, renggang, lebar, tebal) atau `JEMPOL`.
2. Jalankan `python3 tools/rhino/jari.py` (paket `rhino3dm`, `numpy`). Hasilnya `out/jari.3dm` dan `out/jari.json`.
3. Bangun ulang tokohnya seperti langkah 3 pada kerudung. Kerapatan jaringnya di `JALA_TANGAN` (`tools/blender/build_human.py`).

Telapak dan lengannya tetap dari `tangan_kaki.py`; kerumunan jarak sedang dan jauh tetap memakai jari yang lama.

## Mengubah lengan, tangan dan telapak kaki tokoh

1. Ubah angka di `tangan_kaki.json` (milimeter). `sendi` harus sama dengan rangka di `tools/blender/build_human.py`; skrip Blender menolak bila berbeda.
2. Buka Rhino 9 dengan server skripnya seperti di atas, lalu di PowerShell:
   `& "C:\Program Files\Rhino 9\System\RhinoCode.exe" script "<folder repo>\tools\rhino\tangan_kaki.py"`
3. Lihat `out/laporan_tangan_kaki.txt`: baris terakhir harus `SELESAI`. Hasilnya `out/tangan_kaki.json` (titik kendali dan knot untuk Blender) dan
   `out/tangan_kaki.3dm` (permukaan dan penampangnya, untuk dilihat di Rhino).
4. Buat ulang tokohnya: `tools/blender/README.md`, bagian `build_human.py`. Test `crowdModel.test.ts` gagal bila `out/` belum dibuat ulang setelah angka diubah.

Diuji pada Rhino 9.2.26342, 2026-12-25: 12 permukaan (lengan sampai pangkal jari, telapak kaki, sepuluh jari). Hanya sisi kiri; sisi kanan dicerminkan di Blender.

Modul `ka_*` (jenis 39 sampai 41: Maqam Ibrahim, lentera dan gerbang) dirakit ke `kaaba.glb` oleh `tools/blender/build_tahap1.py`. Modul `ut_*` (jenis 42 sampai 45: serambi Utsmani, kubah, tiang dan pilarnya) dirakit ke `masjid.glb` oleh `build_tahap2.py`; ukurannya harus cocok dengan `PORTICO` di `src/game/config/haram.ts`.

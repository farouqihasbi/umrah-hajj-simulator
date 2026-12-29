# Lisensi aset

Aturan: hanya aset buatan sendiri atau berlisensi bebas. Tambahkan baris di sini pada commit yang sama dengan asetnya.

| Aset | Asal | Lisensi |
|---|---|---|
| `public/assets/buildings/kaaba.glb` beserta teksturnya | dibuat `tools/blender/build_tahap1.py`; tekstur digambar oleh skrip, tanpa foto atau berkas luar | milik proyek |
| `public/assets/buildings/masjid.glb` beserta teksturnya | dibuat `tools/blender/build_tahap2.py`, tiang ruang salat, pintu bernomor sayap Raja Fahd dan kanopinya dari keluaran Rhino di bawah; tekstur digambar oleh skrip | milik proyek; lantai Mataf memakai poligon OpenStreetMap (ODbL) |
| `tools/rhino/ornamen.3dm`, `ornamen.json` (pola bintang, medali, profil lengkung dan kubah) | dihitung `tools/rhino/ornamen.py` dengan rhino3dm (MIT) | milik proyek |
| `tools/rhino/lengkungan.*`, `tools/rhino/out/*` | dihitung `lengkungan.py` lewat Grasshopper 1 di Rhino 9 milik pemilik proyek | milik proyek |
| `tools/rhino/interior.*`, `tools/rhino/out/interior_*` (lengkungan, kepala tiang, tiang dan plafon dua gaya lantai dasar, balok datar, lengkungan dan kapital lantai atas sayap Raja Fahd, lengkung lorong, sisi dalam kubah, tiang, lampu gantung, sepuluh modul Mas'a, sekat area shalat, dan 17 modul Masjid Quba `qb_*`) | dihitung `interior.py` lewat Grasshopper 1 di Rhino 9 milik pemilik proyek | milik proyek |
| `public/assets/buildings/interior_haram.glb` beserta teksturnya (atlas ornamen, karpet, lantai) | dibuat `tools/blender/build_interior_haram.py` dari keluaran Rhino di atas; tekstur digambar oleh skrip, tanpa foto, tanpa tulisan ayat | milik proyek |
| `public/assets/buildings/perlengkapan_haram.glb` beserta teksturnya (lampu gantung, kipas, rak mushaf, kereta wadah Zamzam, pagar, karpet) | dibuat `tools/blender/build_perlengkapan_haram.py`; tekstur digambar oleh skrip, tanpa foto, merek atau tulisan | milik proyek |
| Garis luar sayap Raja Fahd dan letak tiga kubahnya (`FAHD_WING`, `FAHD_HALL`, `FAHD` di `src/game/config/haram.ts`) | OpenStreetMap lewat Overture Maps rilis 2026-12-16.0, disederhanakan | © kontributor OpenStreetMap, ODbL |
| Tapak dan tinggi Abraj Al-Bait serta bangunan sekitar (`src/game/data/abrajOsm.ts`, dari `tools/data_abraj.py`) | OpenStreetMap lewat Overture Maps rilis 2026-12-16.0, disederhanakan | © kontributor OpenStreetMap, ODbL |
| Letak dan tinggi empat jembatan pelataran utara (`src/game/config/kompleksUtara.ts`) | OpenStreetMap lewat Overture Maps rilis 2026-12-16.0, disederhanakan; bentuk bangunannya digambar sendiri | © kontributor OpenStreetMap, ODbL |
| `public/assets/buildings/abraj.glb` beserta teksturnya | dibuat `tools/blender/build_abraj.py`; tekstur dipotret dari benda yang dimodelkan skrip itu, tanpa foto dan tanpa tulisan | milik proyek; tapak dan tinggi dari OpenStreetMap (ODbL) |
| `referensi/interior/haram/*.jpg` | foto Wikimedia Commons, diperkecil; daftar pembuat dan lisensi di `referensi/interior/SUMBER.md` | CC BY 2.0, CC BY 4.0, CC BY-SA 3.0, CC BY-SA 4.0 (per berkas); hanya rujukan, tidak dimuat permainan |
| `public/assets/buildings/masaa.glb` beserta teksturnya | dibuat `tools/blender/build_tahap3.py` dari keluaran Rhino di atas (modul `masaa_*`); tekstur digambar oleh skrip, tanpa foto, tanpa tulisan ayat | milik proyek |
| `public/assets/buildings/masyair.glb` beserta teksturnya | dibuat `tools/blender/build_tahap5.py`; tekstur digambar oleh skrip | milik proyek; garis kaki Jabal Rahmah dari OpenStreetMap (ODbL) |
| `public/assets/buildings/nabawi.glb` beserta teksturnya | dibuat `tools/blender/build_tahap6_nabawi.py`; tekstur digambar oleh skrip | milik proyek; letak menara, halaman dalam dan ukuran denah dari OpenStreetMap (ODbL); ukuran tinggi ruang, jarak tiang dan kubah geser dari sumber tertulis di `docs/UKURAN.md` [48]–[50] (hanya angka, tanpa teks atau gambar yang disalin) |
| `public/assets/buildings/nabawi_luar.glb` beserta teksturnya | dibuat `tools/blender/build_nabawi_luar.py`; tekstur digambar oleh skrip, tanpa foto, tanpa tulisan ayat | milik proyek; bentuk dan warna dilihat dari gambar kiriman pemilik proyek (TurboSquid 717820, tidak disalin) |
| `public/assets/buildings/nabawi_dalam.glb` beserta teksturnya | dibuat `tools/blender/build_nabawi_dalam.py` dari keluaran Rhino di atas; tekstur digambar oleh skrip, tanpa foto, tanpa tulisan ayat | milik proyek; ukuran dari sumber tertulis dan perkiraan dari foto (hanya dilihat), lihat `docs/UKURAN.md` |
| `public/assets/buildings/quba.glb` beserta teksturnya | dibuat `tools/blender/build_quba.py` dari keluaran Rhino di atas; tekstur digambar oleh skrip, tanpa foto, tanpa tulisan ayat | milik proyek; tapak dari OpenStreetMap (ODbL); ukuran kisi dan tinggi dibaca dari gambar Faisal Al-Abdullah (CC BY-SA 3.0, hanya rujukan), lihat `docs/UKURAN.md` |
| `public/assets/buildings/layanan.glb` beserta teksturnya | dibuat `tools/blender/build_tahap6_layanan.py`; tekstur digambar oleh skrip, tanpa merek atau logo | milik proyek |
| `src/game/data/masyairOsm.ts` (tenda Mina, jembatan Jamarat, Jabal Rahmah) dan lebar serta kemiringan Mas'a | OpenStreetMap lewat Overture Maps, rilis 2026-12-16.0 | ODbL, © kontributor OpenStreetMap |
| Tulisan "perlu aset kaligrafi" di tekstur itu | fon bawaan Pillow (Aileron) | CC0 |
| `public/assets/characters/minifig.glb`, `minifig_crowd.glb`, `lipatan_*.webp` (peta lipatan kain) | dibuat `tools/blender/build_human.py` | milik proyek |
| Klip `Salat` di `minifig.glb` dan `tools/blender/gerak_salat.json` (letak sendi per waktu) | gerakan dari "MUSLIM PRAYER ISLAM SALAH" karya sameka, https://sketchfab.com/3d-models/muslim-prayer-islam-salah-eb0f80a7278243b4988b159fc957bbd5, diambil `tools/blender/ambil_gerak_salat.py`. Diubah: diskala, disederhanakan, dipindahkan ke rangka proyek, sikap siku dan telapak disusun ulang. Bentuk, wajah dan tekstur tokohnya tidak dipakai; berkas aslinya tidak disimpan di repo | CC BY 4.0, https://creativecommons.org/licenses/by/4.0/; kreditnya tampil di halaman awal game |
| `tools/rhino/tangan_kaki.*`, `tools/rhino/out/tangan_kaki.*` (lengan, tangan dan telapak kaki NURBS) | dibuat `tangan_kaki.py` di Rhino 9 milik pemilik proyek, dari ukuran di `tangan_kaki.json` | milik proyek |
| `public/assets/characters/kursi_roda.glb` | dibuat `tools/blender/build_tahap4.py`; tanpa tekstur | milik proyek |
| `public/assets/brand/*`, `public/icons/*` | logo Kloterin; ikon aplikasi digambar dari `app/icon.svg` | milik pemilik proyek |
| Huruf Amiri, Fraunces, Plus Jakarta Sans | paket `@fontsource/*`, disimpan di situs sendiri | SIL OFL 1.1 |
| Denah Masjidil Haram dan sekitarnya di `src/game/config/` | OpenStreetMap | ODbL, © kontributor OpenStreetMap |
| `video/public/*.mp4`, `video/tekstur/*` | dirender dari model proyek ini | milik proyek |

## Menunggu aset dari pemilik proyek

Kaligrafi kiswah: hizam, panel di bawah hizam, sitarah, dan plat pintu. Bidangnya kosong bertanda "perlu aset kaligrafi", memakai bahan `kaligrafi` di `kaaba.glb`. Berkasnya harus sudah diperiksa; catat pemeriksa dan lisensinya di tabel di atas.

## Rujukan yang hanya dilihat

Model "Masjid Al-Haram Makkah" oleh nuralam018 di Sketchfab adalah karya berbayar tanpa lisensi terbuka. Dipakai sebagai acuan bentuk saja; mesh, tekstur dan gambarnya tidak ada di repositori ini.

Foto Wikimedia Commons "Great Mosque of Mecca1.jpg" (pembuat di data berkas: Yasser Bakhsh) dipakai untuk menghitung jumlah lengkung fasad cincin bangunan lama (langkah 2). Gambarnya tidak ada di repositori ini dan tidak tampil di permainan; lisensinya belum dicocokkan di halaman berkasnya.

`masjid.glb` dibangun ulang 2026-12-24 dengan `tools/blender/build_tahap2.py`: modul `lengkung2` sekarang berbentang 15,1 m. Semua bentuknya buatan sendiri, tanpa aset pihak lain.

Bagian Utsmani Masjid Nabawi (langkah 2, 2026-12-24): modul `nb_tiang_lama`, `nb_plafon_kubah`, `nb_mihrab` dan `nb_hujrah` dibuat skrip proyek sendiri. Ukuran pagar kamar makam dan Raudhah diambil sebagai fakta dari Wikipedia bahasa Arab (CC BY-SA) dan Saudipedia; tidak ada teks, gambar atau model dari kedua situs itu yang disalin. Bidang kaligrafi dibiarkan kosong.

Gerbang, menara dan bangunan eskalator Masjid Nabawi (langkah 3, 2026-12-24): modul `nb_gerbang5`, `nb_gerbang3`, `nb_gerbang_fahd` dan `nb_eskalator` dibuat skrip proyek sendiri. Letak gerbang, menara dan bangunan eskalator dari OpenStreetMap (ODbL); jumlah pintu dan ukuran daun pintu sebagai fakta dari Saudipedia dan Wikipedia bahasa Arab.

Pelataran Masjid Nabawi (langkah 4, 2026-12-24): modul `nb_layanan` dan `nb_pilar` dibuat skrip proyek sendiri. Garis pagar, nomor gerbang, letak bangunan layanan dan letak kubah geser dari OpenStreetMap (ODbL).

Enam model TurboSquid lain yang tautannya dikirim pemilik proyek 2026-12-24 (Masjid Nabawi 2285285, payung 2380022, menara 2352555, Raudhah 1516818, Ka'bah 1111981, Abraj Al-Bait 1080484): model berbayar, halamannya belum terbaca dari lingkungan kerja. Pemilik proyek memilih memakainya sebagai acuan bentuk saja; tidak ada mesh, tekstur atau gambar darinya di repositori ini.

Abraj Al-Bait mengikuti gambar acuan (2026-12-24): pemilik proyek mengirim 20 gambar (gapura, menara, Menara Jam, maket masjid, atlas tekstur). Semuanya acuan bentuk saja; tidak ada mesh, tekstur, kaligrafi atau gambar darinya di repositori, dan gambarnya tidak disimpan di sini.

Ka'bah mengikuti gambar acuan (2026-12-24): pemilik proyek mengirim tangkapan layar model TurboSquid "Kaaba" (1111981) dan halaman beserta gambar model "Masjid Al-Haram Makkah With Expansion" (2465189; berbayar, berlabel "Editorial Uses Only"). Keduanya dipakai sebagai acuan bentuk saja. `kaaba.glb` tetap dibuat seluruhnya oleh `tools/blender/build_tahap1.py`; tidak ada mesh, tekstur atau gambar dari kedua model itu di repositori, dan tangkapan layarnya tidak disimpan di sini. Gambar acuan memuat tekstur kaligrafi kiswah; tekstur itu tidak dipakai.

Model "Masjid Nabawi" di TurboSquid (nomor 717820), tautan dari pemilik proyek 2026-12-24: model berbayar. Pada 2026-12-29 pemilik proyek mengirim halamannya (berlabel "Editorial Uses Only") dan sepuluh gambarnya; dipakai untuk melihat bentuk dan warna saja (`docs/ARSITEKTUR-NABAWI.md`, langkah 5). Tidak ada mesh, tekstur atau gambar darinya di repositori ini; `nabawi_luar.glb` dibuat seluruhnya oleh `tools/blender/build_nabawi_luar.py`. Bila nanti dipakai, hanya sebagai acuan bentuk, kecuali pemilik proyek membelinya dan lisensinya mengizinkan pemakaian di permainan web.
- Halaman dan dua puluh gambar model payung Masjid Nabawi (TurboSquid 2380022, berbayar) kiriman pemilik proyek 2026-12-29: hanya acuan bentuk dan warna. Mesh, tekstur dan gambarnya tidak disalin dan tidak disimpan di repo; motif kain dan ukirannya digambar ulang dengan pola sendiri.
- Empat belas gambar model pria bergamis dan berihram kiriman pemilik proyek (2026-12-25; tampak seperti model berbayar): hanya acuan bentuk busana. Tidak ada mesh, tekstur, atau gambar yang disalin, dan gambarnya tidak disimpan di repo. Wajah pada acuan tidak ditiru.

Kaligrafi kiswah (2026-12-26): huruf **Layla Thuluth** oleh Mohammed Isam, SIL Open Font License 1.1 (fontlibrary.org; `tools/kaligrafi/LaylaThuluth.ttf`, keterangan di `FONTLOG.txt`). Teks ayat dari **Tanzil** (tanzil.net, CC BY 3.0, tidak diubah), diambil lewat api.alquran.cloud dan dicocokkan huruf demi huruf dengan api.quran.com. Letak tulisan diambil sebagai fakta dari Wikipedia bahasa Arab (كسوة الكعبة), sotor.com, reading.nouracademy.online dan victoriancollections.net.au. Status: **belum diperiksa pemilik proyek**, jadi tidak tampil.

Ka'bah, lantai dan serambi Utsmani (2026-12-26): modul `ka_*` dan `ut_*`, kain, sulaman dan pola lantai dibuat skrip proyek sendiri. Foto Wikimedia Commons hanya dilihat sebagai acuan; tidak ada gambar yang disimpan di repositori.

Lift, tangga dan eskalator (2026-12-26): modul `vt_*` dan `vertikal_haram.glb` dibuat skrip proyek sendiri. `docs/peta/lift-tangga-osm.json` adalah kutipan data OpenStreetMap (ODbL 1.0, © kontributor OpenStreetMap); berkas itu dan peta `docs/peta/lift-tangga.svg` yang dibuat darinya wajib mencantumkan sumbernya.

Fasad luar dan menara Masjidil Haram (2026-12-27): modul `fs_*`, `menara_hr*`, `menara_alas*` dan `fasad_haram.glb` beserta semua gambarnya dibuat skrip proyek sendiri (`tools/blender/build_fasad_haram.py`). Foto (`docs/RISET-FASAD.md`) hanya dilihat untuk bentuk dan warna.

Lantai atap Masjidil Haram (2026-12-26): modul `at_*` dan `atap_haram.glb` (penaungan, kereta golf, loket; sejak 2026-12-27 juga deret wudu, kereta listrik, kursi salat) dibuat skrip proyek sendiri, tanpa merek dan tanpa menyalin model kereta tertentu.

Lantai Mataf Masjidil Haram (2026-12-26): modul `lm_*` dan `lantai_mataf.glb` (tiang, lengkung tepi, dinding berelung) dibuat skrip proyek sendiri, tanpa tulisan dan tanpa menyalin foto. Modul `bf_*` di berkas yang sama (deret pintu, saluran udara, dan rehal kosong untuk basemen sayap Raja Fahd) juga buatan sendiri.

Pintu dan motif kubah Masjid Nabawi (2026-12-29): enam gambar pintu dan satu foto kubah kiriman pemilik proyek hanya dilihat untuk bentuk dan warna. Polanya digambar ulang oleh skrip proyek sendiri; gambar dan kaligrafinya tidak disalin dan tidak disimpan di repositori.

## Suara adzan (2026-12-29)

Rekaman muadzin sungguhan, bukan suara buatan mesin. Lafaznya tidak diubah; hanya volume yang diratakan dan berkasnya diperkecil.

| Berkas | Muadzin | Sumber | Lisensi | Perubahan |
|---|---|---|---|---|
| `adzan.mp3` (3.16) | Asim Javed, direkam 2024-05-17; ia juga pengunggahnya | archive.org, `icr-friday-prayer-1st-adhan-17th-may-2024-9th-dhul-qadah-1445-by-asim-javed` | CC0 1.0 | Ucapan sesudah adzan (mulai detik 196) dipotong |
| `adzan_subuh.mp3` (2.17) | Fouad Adan, diunggah atas namanya sendiri | archive.org, `AdanAlfajrFouadAdan` | Public Domain Mark 1.0 | Tidak ada |

**Penayangannya disetujui pemilik proyek 2026-12-29; belum ditinjau pembimbing.** Yang diperiksa baru pola jeda kalimatnya: 12 bagian untuk adzan biasa dan 13 untuk Subuh. Jumlah 13 menandakan takbir pembuka dua kali, sedangkan di Masjidil Haram dan Masjid Nabawi empat kali. Keduanya bukan rekaman dari kedua masjid itu.

Raudhah (2026-12-29): enam belas gambar model Raudhah kiriman pemilik proyek (tampak seperti model berbayar) hanya dilihat untuk bentuk dan warna. Lukisan kubah, panel tiang, dan motif karpet digambar ulang oleh skrip proyek sendiri; mesh, tekstur, dan kaligrafinya tidak disalin dan gambarnya tidak disimpan di repositori.
